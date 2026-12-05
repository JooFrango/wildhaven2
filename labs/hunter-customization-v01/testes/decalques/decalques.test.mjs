// node --test testes/decalques/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerPNG } from '../../ferramentas/node/marcas_png.mjs';
import { adicionarCicatriz, comporDecalques, listarDecalques } from '../../src/aparencia/decalques.js';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lerJSON = (rel) => JSON.parse(readFileSync(join(LAB, rel), 'utf8'));
const atlasJson = lerJSON('marcas/atlas_decalques.json');
const atlas = lerPNG(readFileSync(join(LAB, 'marcas/atlas_decalques.png')));
const zonas = lerJSON('marcas/uv-zonas-simulada.json');
const veterano = lerJSON('marcas/exemplo_veterano.json');
const catMarcas = lerJSON('catalogos/marcas.json'), catSob = lerJSON('catalogos/sobrancelhas.json');
const N = zonas.tamanho;
const sha = (b) => createHash('sha256').update(b).digest('hex');

// paleta de teste: cada linha com cor distinta e rampa linear
const paleta = new Uint8Array(32 * 24 * 4);
for (let l = 0; l < 24; l++) for (let c = 0; c < 32; c++) paleta.set([(l * 37) % 256, 40 + c * 6, 200 - l * 5, 255], (l * 32 + c) * 4);
const PAL = { width: 32, height: 24, data: paleta };
const base = () => ({ natural: { marcas: [] }, adquirido: { cicatrizes: [], tatuagens: [] }, cosmetico: { pinturas: [] } });
const so = (d) => { const i = base(); i.adquirido.cicatrizes.push(d); return i; };
const alfa = (rgba) => { let s = 0; for (let i = 3; i < rgba.length; i += 4) s += rgba[i]; return s; };
function dentroDeZona(px, py) {
  const u = (px + 0.5) / N, v = 1 - (py + 0.5) / N;
  return Object.values(zonas.zonas).some((z) => {
    const du = u - z.centro[0], dv = v - z.centro[1];
    return Math.abs(du * z.eixoU[0] + dv * z.eixoU[1]) <= z.meiaLargura + 1 / N && Math.abs(du * z.eixoV[0] + dv * z.eixoV[1]) <= z.meiaAltura + 1 / N;
  });
}

test('contagens do atlas e dos catálogos', () => {
  const cont = {};
  for (const it of Object.values(atlasJson.itens)) cont[it.categoria] = (cont[it.categoria] || 0) + 1;
  assert.deepEqual(cont, { cicatriz: 20, tatuagem: 15, pintura: 15, natural: 22, sobrancelha: 10, sombra_barba: 3 });
  const tipos = {};
  for (const it of catMarcas.itens.filter((i) => i.slot === 'natural')) tipos[it.tags[1]] = (tipos[it.tags[1]] || 0) + 1;
  assert.deepEqual(tipos, { sardas: 4, pinta: 8, mancha_nascenca: 4, vitiligo: 3, idade: 3 });
  const reg = {};
  for (const it of catMarcas.itens.filter((i) => i.slot === 'cicatriz')) reg[it.regiao] = (reg[it.regiao] || 0) + 1;
  assert.deepEqual(reg, { rosto: 6, pescoco: 1, peito: 3, costas: 3, bracos: 3, maos: 2, pernas: 2 });
  assert.equal(new Set(catMarcas.itens.filter((i) => i.slot === 'cicatriz').map((i) => i.tipo)).size, 7);
});

test('catálogos no formato do schema, com zonas, linhaCor e mistura', () => {
  const LINHA = { tatuagem: 20, pintura: 21, cicatriz: 22, sobrancelha: 5, sombra_barba: 4, natural: 0 };
  const ids = new Set();
  for (const cat of [catMarcas, catSob]) {
    assert.ok(cat.categoria && cat.versao && Array.isArray(cat.itens));
    for (const it of cat.itens) {
      assert.match(it.id, /^[a-z0-9_]+$/); assert.ok(it.nome); assert.ok(it.peso >= 0);
      assert.ok(!ids.has(it.id), `id repetido ${it.id}`); ids.add(it.id);
      assert.ok(atlasJson.itens[it.id], `fora do atlas: ${it.id}`);
      assert.equal(it.linhaCor, LINHA[it.slot], it.id);
      assert.ok(['escurecer', 'clarear', 'tinta'].includes(it.mistura));
      assert.ok(it.zonas.length > 0 && it.zonas.every((z) => zonas.zonas[z]), `zona inválida em ${it.id}`);
      assert.ok(it.zonas.includes(it.posicaoPadrao.zona));
    }
  }
  assert.equal(ids.size, 85);
});

test('atlas: retângulos sem sobreposição, margens nulas e conteúdo legível', () => {
  const rects = Object.entries(atlasJson.itens).map(([id, it]) => [id, it.rect]);
  for (const [id, [x, y, w, h]] of rects) {
    assert.ok(x >= 0 && y >= 0 && x + w <= atlas.width && y + h <= atlas.height, id);
    let max = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const r = atlas.data[((y + j) * atlas.width + x + i) * 4];
      if (i < 2 || j < 2 || i >= w - 2 || j >= h - 2) assert.equal(r, 0, `margem não nula em ${id}`);
      max = Math.max(max, r);
    }
    assert.ok(max >= 100, `carimbo fraco demais: ${id} (${max})`);
  }
  for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) {
    const [, [ax, ay, aw, ah]] = rects[a], [, [bx, by, bw, bh]] = rects[b];
    assert.ok(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay, `${rects[a][0]} x ${rects[b][0]}`);
  }
});

test('composição do veterano: determinística e só dentro das zonas', () => {
  const a = comporDecalques(veterano, atlas, atlasJson, zonas, PAL), b = comporDecalques(veterano, atlas, atlasJson, zonas, PAL);
  assert.equal(a.length, N * N * 4);
  assert.equal(sha(a), sha(b));
  let fora = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (a[(y * N + x) * 4 + 3] > 0 && !dentroDeZona(x, y)) fora++;
  assert.equal(fora, 0);
  assert.ok(alfa(a) > 0);
  assert.equal(listarDecalques(veterano, atlasJson).length, 3 + 1 + 1 + 5 + 9 + 1);
});

test('posição, cor e borda: carimbo preso dentro da zona, sem corte', () => {
  const z = zonas.zonas.peito;
  const meio = comporDecalques(so({ id: 'cic_perfuracao_02', zona: 'peito', uv: [0.5, 0.5], rot: 0 }), atlas, atlasJson, zonas, PAL);
  let sx = 0, sy = 0, s = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = meio[(y * N + x) * 4 + 3]; sx += a * (x + 0.5); sy += a * (y + 0.5); s += a; }
  assert.ok(Math.abs(sx / s - z.centro[0] * N) < 1 && Math.abs(sy / s - (1 - z.centro[1]) * N) < 1, 'centróide fora do centro da zona');
  // cor: perfuração escurece -> linha 22, coluna 16 - 8
  const o = (Math.round((1 - z.centro[1]) * N) * N + Math.round(z.centro[0] * N)) * 4;
  assert.deepEqual([...meio.slice(o, o + 3)], [...paleta.slice((22 * 32 + 8) * 4, (22 * 32 + 8) * 4 + 3)]);
  // canto: o carimbo inteiro continua visível (mesma soma de alfa, a menos de reamostragem)
  const canto = comporDecalques(so({ id: 'cic_perfuracao_02', zona: 'peito', uv: [0, 0], rot: 0 }), atlas, atlasJson, zonas, PAL);
  assert.ok(Math.abs(alfa(canto) / alfa(meio) - 1) < 0.05);
  // maior que a zona: reduzido para caber
  const grande = comporDecalques(so({ id: 'cic_corte_04', zona: 'pescoco', uv: [0.5, 0.5], rot: 0 }), atlas, atlasJson, zonas, PAL);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (grande[(y * N + x) * 4 + 3]) assert.ok(dentroDeZona(x, y));
  assert.ok(alfa(grande) > 0);
});

test('rotação e zona orientada: um corte longo segue rot e eixoU', () => {
  const orient = (rgba) => { // ângulo do eixo principal em px, y para baixo
    let s = 0, mx = 0, my = 0; const P = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = rgba[(y * N + x) * 4 + 3]; if (a) { P.push([x, y, a]); s += a; mx += a * x; my += a * y; } }
    mx /= s; my /= s; let xx = 0, yy = 0, xy = 0;
    for (const [x, y, a] of P) { xx += a * (x - mx) ** 2; yy += a * (y - my) ** 2; xy += a * (x - mx) * (y - my); }
    return (Math.atan2(2 * xy, xx - yy) / 2) * 180 / Math.PI;
  };
  const r0 = orient(comporDecalques(so({ id: 'cic_corte_03', zona: 'costas', uv: [0.5, 0.5], rot: 0 }), atlas, atlasJson, zonas, PAL));
  const r90 = orient(comporDecalques(so({ id: 'cic_corte_03', zona: 'costas', uv: [0.5, 0.5], rot: 90 }), atlas, atlasJson, zonas, PAL));
  const rz = orient(comporDecalques(so({ id: 'cic_corte_03', zona: 'antebraco_d', uv: [0.5, 0.5], rot: 0 }), atlas, atlasJson, zonas, PAL));
  assert.ok(Math.abs(r0) < 10, `rot 0 deu ${r0}`);
  assert.ok(Math.abs(Math.abs(r90) - 90) < 10, `rot 90 deu ${r90}`);
  assert.ok(Math.abs(Math.abs(rz) - 90) < 10, `zona girada deu ${rz}`); // antebraco_d tem eixoU = [0, 1]
});

test('densidade de fios da sobrancelha e da sombra de barba é contínua', () => {
  const com = (d) => { const i = base(); i.cosmetico.sobrancelha = 'sob_cerrada'; i.cosmetico.sobrancelhaDensidade = d; return alfa(comporDecalques(i, atlas, atlasJson, zonas, PAL)); };
  const [a0, a3, a7, a1] = [0, 0.3, 0.7, 1].map(com);
  assert.ok(a0 < a3 && a3 < a7 && a7 < a1, `${a0} ${a3} ${a7} ${a1}`);
  const barba = (s) => { const i = base(); i.cosmetico.sombraBarba = s; i.cosmetico.sombraBarbaId = 'bsb_sombra_cerrada'; return alfa(comporDecalques(i, atlas, atlasJson, zonas, PAL)); };
  assert.ok(barba(0) === 0 && barba(0.3) < barba(0.9));
});

test('adicionarCicatriz: nova identidade, só acrescenta, valida', () => {
  const orig = structuredClone(veterano);
  const nova = adicionarCicatriz(veterano, { id: 'cic_garra_03', zona: 'antebraco_d', uv: [0.4, 0.6], rot: 12 });
  assert.deepEqual(veterano, orig, 'a identidade original mudou');
  assert.equal(nova.adquirido.cicatrizes.length, orig.adquirido.cicatrizes.length + 1);
  assert.deepEqual(nova.adquirido.cicatrizes.slice(0, -1), orig.adquirido.cicatrizes);
  assert.deepEqual(nova.adquirido.cicatrizes.at(-1), { id: 'cic_garra_03', zona: 'antebraco_d', uv: [0.4, 0.6], rot: 12 });
  assert.deepEqual(nova.adquirido.tatuagens, orig.adquirido.tatuagens);
  assert.throws(() => adicionarCicatriz(veterano, { id: 'tat_pena_01', zona: 'peito', uv: [0.5, 0.5], rot: 0 }));
  assert.throws(() => adicionarCicatriz(veterano, { id: 'cic_corte_01', zona: 'peito', uv: [1.5, 0.5], rot: 0 }));
  assert.throws(() => comporDecalques(so({ id: 'cic_corte_01', zona: 'orelha', uv: [0.5, 0.5], rot: 0 }), atlas, atlasJson, zonas, PAL), /zona desconhecida/);
  assert.throws(() => comporDecalques(so({ id: 'cic_nao_existe', zona: 'peito', uv: [0.5, 0.5], rot: 0 }), atlas, atlasJson, zonas, PAL), /desconhecido/);
});

test('gerador determinístico: segunda execução reproduz os arquivos publicados', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'marcas-'));
  try {
    execFileSync(process.execPath, [join(LAB, 'ferramentas/node/marcas_gerar.mjs'), '--saida', tmp]);
    for (const rel of ['marcas/atlas_decalques.png', 'marcas/atlas_decalques.json', 'marcas/uv-zonas-simulada.json', 'catalogos/marcas.json', 'catalogos/sobrancelhas.json'])
      assert.equal(sha(readFileSync(join(tmp, rel))), sha(readFileSync(join(LAB, rel))), rel);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
