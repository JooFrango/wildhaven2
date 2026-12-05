// Testes do montador (agente 08A). Uso: node --test testes/montagem/
import { RAIZ, N, json, recursos, ancora, cascaSintetica, hashGeometria } from './util.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const R = await recursos();
const base = R.lods[0].primitivas[0];
const nucleo = (id, pecas = [], lod = 0) => N.montarGeometria({ base: R.lods[lod].primitivas[0], bind: R.bind, jointDeltas: R.jointDeltas, familias: R.biblioteca.familias }, id, R.catalogo, pecas);
const maxDist = (a, b) => { let m = 0; for (let i = 0; i < a.length; i += 3) m = Math.max(m, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2])); return m; };

function variada() {
  const id = ancora();
  Object.assign(id.natural, { sexo: 'feminino', idade: 60, altura_m: 1.86, corpo: { tipo: 'pesado', massa: 0.4, gordura: 0.5 },
    proporcoes: { pernas: 1.08, bracos: 0.93, ombros: 1.05, cabeca: 1.1 }, rosto: { preset: 'f07', ajustes: { nariz_largura: 0.5 } } });
  return id;
}

test('preset âncora reproduz a base (< 0,1 mm) e k = 1', () => {
  const id = ancora(), pesos = N.resolverPesos(id, R.catalogo);
  const nz = Object.entries(pesos).filter(([, w]) => w);
  assert.deepEqual(nz, []);
  const esq = N.adaptarEsqueleto(R.bind, R.jointDeltas, pesos, id);
  const p = N.rebind(base, esq.antigo, esq.novo, N.bakeMorphs(base, pesos));
  assert.ok(maxDist(p, base.position) < 1e-4, `erro ${maxDist(p, base.position)} m`);
  assert.ok(Math.abs(esq.k - 1) < 1e-9);
  // o bind do GLB é coerente com as IBMs do contrato
  N.mundo(R.bind).forEach((m, j) => { const I = N.mul(m, R.lods[0].ibm[j]); I.forEach((v, i) => assert.ok(Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-4)); });
});

test('pesos de referencia_blender.json batem com o Blender (≤ 1 mm, vizinho mais próximo)', () => {
  const ref = json('testes/montagem/referencia_blender.json');
  // pesos declarados, inclusive negativos (wh.importar põe slider_min = −1 antes de o Blender avaliar)
  const pesos = ref.pesos;
  assert.ok(Object.values(pesos).some((w) => w < 0), 'a referência deve exercitar um peso negativo');
  const p = N.bakeMorphs(base, pesos);
  const P = ref.posicoes;
  const nn = (x, y, z, arr, n) => { let b = Infinity; for (let j = 0; j < n; j++) { const d = (x - arr(j, 0)) ** 2 + (y - arr(j, 1)) ** 2 + (z - arr(j, 2)) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
  let erro = 0;
  for (const q of P) erro = Math.max(erro, nn(q[0], q[1], q[2], (j, c) => p[j * 3 + c], base.n));
  for (let i = 0; i < base.n; i++) erro = Math.max(erro, nn(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], (j, c) => P[j][c], P.length));
  assert.equal(P.length, base.n);
  assert.ok(erro <= 1e-3, `erro ${(erro * 1000).toFixed(3)} mm`);
});

test('rebind preserva a pose de bind (FK dos TRS locais = bind novo; skin no bind = geometria adaptada)', async () => {
  const id = variada();
  const m = nucleo(id), esq = m.esqueleto;
  N.mundo(R.bind, esq.local.t, esq.local.s).forEach((W, j) => W.forEach((v, i) => assert.ok(Math.abs(v - esq.novo[j][i]) < 1e-9)));
  // pela SkinnedMesh do three: applyBoneTransform na pose de repouso devolve a própria geometria
  const { montarHunter } = await import('../../src/montagem/montador.js');
  const h = await montarHunter(id, { recursos: R });
  h.mesh.position.set(3, 0, -2); h.mesh.updateMatrixWorld(true);
  const { Vector3 } = await import('three');
  const pos = h.mesh.geometry.attributes.position, v = new Vector3();
  let erro = 0;
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); h.mesh.applyBoneTransform(i, v); erro = Math.max(erro, v.distanceTo(new Vector3().fromBufferAttribute(pos, i))); }
  assert.ok(erro < 1e-5, `erro ${erro}`);
  // pés no chão, altura e cabeça presa em ±4%
  const g = m.geometria;
  let ymin = Infinity, ymax = -Infinity;
  for (let i = 1; i < g.position.length; i += 3) { ymin = Math.min(ymin, g.position[i]); ymax = Math.max(ymax, g.position[i]); }
  assert.ok(Math.abs(ymin) < 0.01, `ymin ${ymin}`);
  assert.ok(ymax > 1.7 && ymax < 2.05, `ymax ${ymax}`);
  assert.ok(Math.abs(esq.local.s[N.ESQUELETO.indexOf('Head')][0] - 1.04) < 1e-6);
  assert.ok(esq.k > 1.05, `k ${esq.k}`);
  // fatorHips coerente com o esqueleto
  assert.ok(Math.abs(N.fatorHips(id, R.bind, R.jointDeltas, m.pesos) - esq.k) < 1e-12);
});

test('resolverPesos: sexo, tipo, idade e travas corpo_f_*/corpo_m_*', () => {
  const id = variada();
  const p = N.resolverPesos(id, R.catalogo);
  assert.equal(p.corpo_sexo_feminino, 1);
  assert.equal(p.corpo_f_pesado, 1);
  assert.ok(!Object.keys(p).some((k) => k.startsWith('corpo_m_')));
  assert.equal(p.idade_madura, 1);
  assert.ok(Math.abs(p.idade_idosa - 1 / 3) < 1e-12);
  id.natural.sexo = 'masculino';
  const q = N.resolverPesos(id, R.catalogo);
  assert.equal(q.corpo_m_pesado, 1);
  assert.ok(!('corpo_sexo_feminino' in q) && !Object.keys(q).some((k) => k.startsWith('corpo_f_')));
  for (const w of Object.values(q)) assert.ok(w >= -1 && w <= 1);
});

test('culling remove só as regiões declaradas', () => {
  const casca = cascaSintetica(base);
  const itens = [{ camada: 1, regioesOcultas: [4, 5, 6, 7] }];
  const m0 = N.regioesOcultas(itens, 0), m1 = N.regioesOcultas(itens, 1);
  assert.equal(m0, 0b11110000);
  assert.equal(m1, 0);
  const idx = N.cortarTriangulos(base, m0);
  const regiao = (i) => Math.round(base.uv1[i * 2]);
  const contagem = (ix) => { const c = new Map(); for (let i = 0; i < ix.length; i += 3) c.set(regiao(ix[i]), (c.get(regiao(ix[i])) || 0) + 1); return c; };
  const antes = contagem(base.index), depois = contagem(idx);
  for (const [r, n] of antes) assert.equal(depois.get(r) || 0, [4, 5, 6, 7].includes(r) ? 0 : n, `região ${r}`);
  assert.equal(N.cortarTriangulos(casca, m1).length, casca.index.length); // a peça não se corta
  assert.equal(N.regioesOcultas([{ camada: 3, regioesOcultas: [30] }], 0), 2 ** 30); // bit 30 (última região) sem sinal
});

test('fundir: 1 geometria com atributos e contagens certos', () => {
  const casca = cascaSintetica(base);
  const id = ancora();
  id.cosmetico.roupas = { camisa: { id: 'cam_tunica_linho_v01', cores: { A: 'tin_indigo' }, estampa: 'listras', desgaste: 0.3 } };
  const pecas = [{ primitivas: [casca], slot: 'camisa', camada: 1, regioesOcultas: [4, 5, 6, 7], estampa: 'listras' }];
  const g = nucleo(id, pecas).geometria;
  const corpoTri = N.cortarTriangulos(base, 0b11110000).length / 3, cascaTri = casca.index.length / 3;
  assert.equal(g.triangulos, corpoTri + cascaTri);
  assert.equal(g.index.length, g.triangulos * 3);
  const usados = new Set(N.cortarTriangulos(base, 0b11110000)).size + new Set(casca.index).size;
  assert.equal(g.vertices, usados);
  const n = g.vertices;
  for (const [k, c] of Object.entries({ position: 3, normal: 3, uv: 2, uv1: 2, aSlot: 1, aCamada: 2, skinIndex: 4, skinWeight: 4 })) assert.equal(g[k].length, n * c, k);
  assert.ok(Math.max(...g.index) === n - 1);
  const linho = R.biblioteca.familias.linho, listras = R.biblioteca.familias.listras;
  let corpo = 0, peca = 0;
  for (let v = 0; v < n; v++) {
    assert.ok(Math.abs(Math.hypot(g.normal[v * 3], g.normal[v * 3 + 1], g.normal[v * 3 + 2]) - 1) < 1e-5);
    if (g.aCamada[v * 2] === -1) { corpo++; assert.equal(g.aSlot[v], 0); assert.equal(g.aCamada[v * 2 + 1], -1); }
    else { peca++; assert.equal(g.aCamada[v * 2], linho); assert.equal(g.aSlot[v], 7); assert.equal(g.aCamada[v * 2 + 1], listras); }
  }
  assert.equal(corpo + peca, n);
  assert.equal(peca, new Set(casca.index).size);
  // costuras soldadas: vértices na mesma posição têm a mesma normal
  const porPos = new Map();
  for (let v = 0; v < n; v++) {
    if (g.aCamada[v * 2] !== -1) continue;
    const ch = [0, 1, 2].map((c) => Math.round(g.position[v * 3 + c] * 1e5)).join(',');
    const o = porPos.get(ch);
    if (o === undefined) porPos.set(ch, v);
    else for (let c = 0; c < 3; c++) assert.ok(Math.abs(g.normal[v * 3 + c] - g.normal[o * 3 + c]) < 1e-6);
  }
});

test('LODs montam com o mesmo esqueleto', () => {
  const id = variada();
  const [a, b, c] = [0, 1, 2].map((l) => nucleo(id, [], l));
  assert.equal(a.geometria.triangulos, base.index.length / 3);
  assert.equal(b.geometria.triangulos, 600);
  assert.equal(c.geometria.triangulos, 300);
  assert.deepEqual(b.esqueleto.ibm, a.esqueleto.ibm);
  assert.deepEqual(c.esqueleto.ibm, a.esqueleto.ibm);
});

test('filtro de clipes: 83 clipes, só rotações e a posição de Hips', () => {
  assert.equal(R.clipes.length, 83);
  for (const c of R.clipes) {
    assert.ok(c.tracks.length > 0);
    for (const t of c.tracks) assert.ok(t.name.endsWith('.quaternion') || t.name === 'Hips.position', `${c.name}: ${t.name}`);
    assert.ok(c.tracks.some((t) => t.name === 'Hips.position'), c.name);
  }
  // objeto simples também
  const f = N.filtrarClipe({ name: 'x', tracks: [{ name: 'Hips.position' }, { name: 'Spine.position' }, { name: 'Hips.scale' }, { name: 'Head.quaternion' }] });
  assert.deepEqual(f.tracks.map((t) => t.name), ['Hips.position', 'Head.quaternion']);
});

test('mesma identidade, mesmo hash de geometria; identidades diferentes, hashes diferentes', () => {
  const a = hashGeometria(nucleo(variada()).geometria);
  const b = hashGeometria(nucleo(variada()).geometria);
  const c = hashGeometria(nucleo(ancora()).geometria);
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('montarHunter: 1 malha, 1 material, cache e atualizar com Hips × k', async () => {
  const { montarHunter, atualizar } = await import('../../src/montagem/montador.js');
  const id = variada();
  id.seed = 'WH-CACH-0001';
  const h1 = await montarHunter(id, { recursos: R });
  const h2 = await montarHunter(id, { recursos: R });
  assert.equal(h1.stats.cache, false);
  assert.equal(h2.stats.cache, true);
  assert.equal(h1.mesh.geometry, h2.mesh.geometry);
  assert.notEqual(h1.mesh.skeleton, h2.mesh.skeleton);
  assert.equal(h1.mesh.isSkinnedMesh, true);
  assert.ok(!Array.isArray(h1.mesh.material));
  assert.equal(h1.stats.drawCalls, 1);
  // sem ação ativa, o Hips fica no repouso
  const repouso = h1.hips.position.clone();
  for (let i = 0; i < 5; i++) atualizar(h1, 1 / 60);
  assert.ok(h1.hips.position.distanceTo(repouso) < 1e-9);
  // com ação: posição de Hips = valor do clipe × k
  const clipe = h1.clipes.find((c) => c.name === 'Running') || h1.clipes[0];
  h1.mixer.clipAction(clipe).play();
  atualizar(h1, 0);
  const tr = clipe.tracks.find((t) => t.name === 'Hips.position');
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(h1.hips.position.getComponent(c) - tr.values[c] * h1.k) < 1e-6);
});

test('decodificador PNG próprio = lerPng (zlib) nas texturas de dados', async () => {
  const { decodificarPng } = await import('../../src/montagem/png.js');
  const { lerPng } = await import('../../ferramentas/node/cor_png.mjs');
  for (const c of ['texturas/corpo/corpo_dados_v01.png', 'texturas/materiais/costura.png', 'texturas/materiais/linho.png']) {
    const buf = readFileSync(join(RAIZ, c));
    const a = await decodificarPng(buf), b = lerPng(buf);
    assert.equal(a.w, b.w); assert.equal(a.h, b.h);
    assert.ok(Buffer.from(a.rgba).equals(Buffer.from(b.rgba)), c);
  }
});

test('paleta 32×24: linhas do contrato, esclera e desgaste no alfa', async () => {
  const { dadosPaleta } = await import('../../src/aparencia/paleta.js');
  const id = ancora();
  id.cosmetico.roupas = { camisa: { id: 'cam_tunica_linho_v01', cores: { A: 'tin_indigo', B: 'tin_ocre' }, desgaste: 0.4 } };
  const p = dadosPaleta(id, R.catalogo);
  assert.equal(p.length, 32 * 24 * 4);
  const px = (y, x) => [...p.subarray((y * 32 + x) * 4, (y * 32 + x) * 4 + 4)];
  assert.ok(px(0, 16)[3] === 0 && px(0, 16)[0] > 0);       // pele
  assert.deepEqual(px(1, 31).slice(0, 3), [236, 228, 214]); // esclera
  assert.equal(px(7, 0)[3], Math.round(0.4 * 255));          // camisa A com desgaste
  assert.equal(px(8, 0)[3], Math.round(0.4 * 255));          // camisa B
  assert.deepEqual(px(9, 0), [0, 0, 0, 0]);                  // camisa C ausente
  assert.deepEqual(px(23, 16), px(1, 16));                   // sem heterocromia: olho direito = olhos
});

test('heterocromia: linha 23 (olho_direito) com a cor de olhoDireito e esclera; shader escolhe pelo lado x < 0', async () => {
  const { dadosPaleta } = await import('../../src/aparencia/paleta.js');
  const id = ancora();
  const outro = R.catalogo.categorias.olhos.itens.find((o) => o.id !== id.natural.olhos).id;
  id.natural.olhoDireito = outro;
  const p = dadosPaleta(id, R.catalogo);
  const px = (y, x) => [...p.subarray((y * 32 + x) * 4, (y * 32 + x) * 4 + 4)];
  assert.notDeepEqual(px(23, 16), px(1, 16));
  assert.deepEqual(px(23, 31).slice(0, 3), [236, 228, 214]);
  const src = readFileSync(join(RAIZ, 'src/aparencia/material.js'), 'utf8');
  assert.match(src, /vHX < 0\.0 \? 23\.0 : 1\.0/);
});

test('capacete: ocultar_tudo tira o penteado, ocultar tira a barba, variante_sob_capacete troca o penteado', () => {
  const cat = { aberto: { politicaCabelo: 'ocultar_tudo', politicaBarba: 'manter' }, fechado: { politicaCabelo: 'ocultar_tudo', politicaBarba: 'ocultar' },
    sob: { politicaCabelo: 'variante_sob_capacete', politicaBarba: 'manter' }, cab: { varianteSobCapacete: 'cab_sob' }, peitoral: {} };
  const item = (id) => cat[id];
  assert.deepEqual(N.cabecaSobArmadura('cab', 'bar', [], item), { penteado: 'cab', barba: 'bar' });
  assert.deepEqual(N.cabecaSobArmadura('cab', 'bar', ['peitoral'], item), { penteado: 'cab', barba: 'bar' });
  assert.deepEqual(N.cabecaSobArmadura('cab', 'bar', ['aberto'], item), { penteado: null, barba: 'bar' });
  assert.deepEqual(N.cabecaSobArmadura('cab', 'bar', ['fechado'], item), { penteado: null, barba: null });
  assert.deepEqual(N.cabecaSobArmadura('cab', null, ['sob'], item), { penteado: 'cab_sob', barba: null });
});
