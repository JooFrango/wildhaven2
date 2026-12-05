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
const zonas = lerJSON('contratos/uv-zonas.json'); // zonas reais do diretor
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
    const [ux, uy] = z.eixoU, [vx, vy] = z.eixoV, det = ux * vy - vx * uy, du = u - z.centro[0], dv = v - z.centro[1];
    const s = (du * vy - dv * vx) / det, t = (ux * dv - uy * du) / det, tol = 1.5 / N / Math.min(Math.hypot(ux, uy), Math.hypot(vx, vy));
    return Math.abs(s) <= z.meiaLargura + tol && Math.abs(t) <= z.meiaAltura + tol;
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

test('rotação e zona orientada: um corte longo segue rot, eixoU e eixoV', () => {
  const orient = (rgba) => { // ângulo do eixo principal no canvas (y para baixo), em graus
    let s = 0, mx = 0, my = 0; const P = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = rgba[(y * N + x) * 4 + 3]; if (a) { P.push([x, y, a]); s += a; mx += a * x; my += a * y; } }
    mx /= s; my /= s; let xx = 0, yy = 0, xy = 0;
    for (const [x, y, a] of P) { xx += a * (x - mx) ** 2; yy += a * (y - my) ** 2; xy += a * (x - mx) * (y - my); }
    return (Math.atan2(2 * xy, xx - yy) / 2) * 180 / Math.PI;
  };
  const esperado = ([x, y]) => (Math.atan2(-y, x) * 180) / Math.PI; // direção da UV no canvas
  const difAng = (a, b) => { const d = (((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); };
  const caso = (zona, rot, eixo) => {
    const r = orient(comporDecalques(so({ id: 'cic_corte_03', zona, uv: [0.5, 0.5], rot }), atlas, atlasJson, zonas, PAL));
    assert.ok(difAng(r, esperado(zonas.zonas[zona][eixo])) < 10, `${zona} rot ${rot}: ${r} vs ${esperado(zonas.zonas[zona][eixo])}`);
  };
  caso('costas', 0, 'eixoU'); caso('costas', 90, 'eixoV'); caso('pescoco', 0, 'eixoU'); caso('pescoco', 90, 'eixoV'); caso('antebraco_d', 0, 'eixoU');
});

test('rosto no contrato real: sobrancelhas sobre os olhos e barba sobre a boca medidos na textura', () => {
  // íris (B = 0,5) e lábios (B = 0,25) medidos em texturas/corpo/corpo_dados_v01.png
  const dados = lerPNG(readFileSync(join(LAB, 'texturas/corpo/corpo_dados_v01.png')));
  const media = (f) => { let n = 0, sx = 0, sy = 0; for (let i = 0; i < N * N; i++) if (f(i)) { n++; sx += (i % N) + 0.5; sy += Math.floor(i / N) + 0.5; } return [sx / n, sy / n]; };
  const B = (i) => dados.data[i * 4 + 2], boca = media((i) => B(i) === 64);
  const oe = media((i) => B(i) === 128 && i % N >= boca[0]), od = media((i) => B(i) === 128 && i % N < boca[0]);
  const centro = (extra) => {
    const i = base(); Object.assign(i.cosmetico, extra);
    const d = comporDecalques(i, atlas, atlasJson, zonas, PAL); let s = 0, mx = 0, my = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = d[(y * N + x) * 4 + 3]; s += a; mx += a * (x + 0.5); my += a * (y + 0.5); }
    return [mx / s, my / s];
  };
  const sob = centro({ sobrancelha: 'sob_reta' });
  assert.ok(Math.abs(sob[0] - (oe[0] + od[0]) / 2) < 3, `sobrancelha x ${sob[0]}`);
  const acima = (oe[1] + od[1]) / 2 - sob[1];
  assert.ok(acima > 8 && acima < 25, `sobrancelha ${acima} px acima dos olhos`);
  const bar = centro({ sombraBarba: 1, sombraBarbaId: 'bsb_sombra_cerrada' });
  assert.ok(Math.abs(bar[0] - boca[0]) < 3 && Math.abs(bar[1] - boca[1]) < 20, `barba ${bar} vs boca ${boca}`);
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
    for (const rel of ['marcas/atlas_decalques.png', 'marcas/atlas_decalques.json', 'catalogos/marcas.json', 'catalogos/sobrancelhas.json'])
      assert.equal(sha(readFileSync(join(tmp, rel))), sha(readFileSync(join(LAB, rel))), rel);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
