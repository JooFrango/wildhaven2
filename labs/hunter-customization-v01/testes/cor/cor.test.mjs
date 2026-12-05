// Testes do sistema de cor e da biblioteca de materiais (agente 04/06D). Uso: node --test testes/cor/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as cor from '../../src/aparencia/cor.js';
import { dados } from '../../ferramentas/node/cor_dados.mjs';
import { lerPng } from '../../ferramentas/node/cor_png.mjs';
import { costura, leitura } from '../../ferramentas/node/cor_texturas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = (rel) => JSON.parse(fs.readFileSync(path.join(RAIZ, rel), 'utf8'));
const lch = (rgb) => cor.srgbParaOklch(rgb.map(Math.round));

const todasAsBases = () => [
  ...cor.TINTURAS.map((t) => ['tintura ' + t.id, cor.corTintura(t.id), 'tecido']),
  ...Array.from({ length: 64 }, (_, i) => ['pele ' + i, cor.corPele(i >> 2, i & 3).srgb, 'pele']),
  ...Object.entries(cor.PIGMENTO_CABELO.presets).map(([k, p]) => ['cabelo ' + k, cor.pigmentoCabelo(p), 'cabelo']),
  ...cor.OLHOS.map((o) => ['olho ' + o.id, cor.corOlho(o.id), 'olho']),
];

test('conversões sRGB <-> linear <-> OKLab <-> OKLCH', () => {
  const v = cor.srgbParaOklab([255, 0, 0]);
  [0.62796, 0.22486, 0.12585].forEach((x, i) => assert.ok(Math.abs(v[i] - x) < 1e-3));
  assert.ok(Math.abs(cor.srgbParaOklab([255, 255, 255])[0] - 1) < 1e-4);
  for (let r = 0; r < 256; r += 17) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 15) {
    assert.deepEqual(cor.oklchParaSrgb(cor.srgbParaOklch([r, g, b])), [r, g, b]);
  }
  assert.equal(cor.srgbParaHex(cor.hexParaSrgb('#a1b2c3')), '#a1b2c3');
});

test('rampa: 32 tons, tom médio = base, L crescente, sem cinza no escuro, luzes menos saturadas', () => {
  for (const [nome, base, tipo] of todasAsBases()) {
    const r = cor.rampa(base, { tipo });
    assert.equal(r.length, 128);
    assert.ok(cor.deltaE(cor.amostrarRampa(r, 0.5), base) < 0.012, `${nome}: tom médio`);
    const t = Array.from({ length: 32 }, (_, i) => lch([r[i * 4], r[i * 4 + 1], r[i * 4 + 2]]));
    for (let i = 1; i < 32; i++) assert.ok(t[i][0] >= t[i - 1][0] - 2e-3, `${nome}: L monótono em ${i}`);
    const [Lb, Cb] = cor.srgbParaOklch(base);
    assert.ok(t[0][0] < Lb - 0.05, `${nome}: sombra mais escura`);
    if (Cb > 0.03) {
      assert.ok(t[0][1] / t[0][0] >= 0.95 * (Cb / Lb), `${nome}: sombra cinza (${(t[0][1] / t[0][0]).toFixed(3)} < ${(Cb / Lb).toFixed(3)})`);
      assert.ok(t[31][1] / t[31][0] < Cb / Lb, `${nome}: luz mais saturada que a base`);
    }
  }
});

test('rampa de pele: sombras mais quentes (matiz em direção a 35°) e mais saturadas', () => {
  const base = cor.corPele(8, 'oliva').srgb, r = cor.rampa(base, { tipo: 'pele' });
  const h0 = lch([r[0], r[1], r[2]])[2], hb = cor.srgbParaOklch(base)[2];
  assert.ok(h0 < hb - 3, `matiz da sombra ${h0} vs base ${hb}`);
});

test('pele: 16 tons x 4 subtons dentro do gamut, do claro ao escuro, subtom contínuo', () => {
  for (let s = 0; s < 4; s++) {
    let Lant = 2;
    for (let tom = 0; tom < 16; tom++) {
      const c = cor.corPele(tom, s), [L, C, h] = cor.srgbParaOklch(c.srgb);
      assert.ok(L < Lant, 'L decresce com o tom'); Lant = L;
      assert.ok(C > 0.02 && C < 0.11 && h > 20 && h < 90, `tom ${tom} subtom ${s}: ${[L, C, h]}`);
    }
  }
  assert.ok(cor.corPele(0, 0).oklch[0] > 0.9 && cor.corPele(15, 1).oklch[0] < 0.4);
  const meio = cor.corPele(7, 1.5).oklch[2], a = cor.corPele(7, 1).oklch[2], b = cor.corPele(7, 2).oklch[2];
  assert.ok(meio > a && meio < b);
  assert.deepEqual(cor.corPele(3, 'quente'), cor.corPele(3, 2));
});

test('pigmento do cabelo: preto, castanhos, loiro, ruivo, grisalho e branco', () => {
  const P = cor.PIGMENTO_CABELO.presets, L = (k) => lch(cor.pigmentoCabelo(P[k]));
  assert.ok(L('preto')[0] < L('castanho_escuro')[0] && L('castanho_escuro')[0] < L('castanho')[0] && L('castanho')[0] < L('loiro')[0]);
  assert.ok(L('preto')[0] < 0.3 && L('loiro_claro')[0] > 0.8);
  assert.ok(L('ruivo')[1] > 0.09 && L('ruivo')[2] > 40 && L('ruivo')[2] < 75, 'ruivo saturado e alaranjado');
  assert.ok(L('branco')[0] > 0.85 && L('branco')[1] < 0.02 && L('grisalho')[1] < 0.02);
  // intermediários: mais eumelanina escurece sempre
  let ant = 2;
  for (let e = 0; e <= 1; e += 0.1) { const l = lch(cor.pigmentoCabelo({ eumelanina: e, feomelanina: 0.2 }))[0]; assert.ok(l < ant); ant = l; }
});

test('olhos e tinturas', () => {
  assert.equal(cor.OLHOS.length, 12);
  for (const a of cor.OLHOS) for (const b of cor.OLHOS) if (a !== b) assert.ok(cor.deltaE(cor.corOlho(a.id), cor.corOlho(b.id)) > 0.03, `${a.id}~${b.id}`);
  assert.ok(cor.HETEROCROMIA.probabilidade > 0 && cor.HETEROCROMIA.probabilidade < 0.01);
  assert.equal(cor.TINTURAS.length, 28);
  assert.equal(new Set(cor.TINTURAS.map((t) => t.id)).size, 28);
  for (const id of ['indigo_profundo', 'garanca', 'urucum', 'nogueira', 'curcuma', 'ferrugem', 'carvao', 'cinza_lenha', 'musgo']) cor.corTintura(id);
  for (const t of cor.TINTURAS) assert.ok(t.oklch[1] <= 0.13 && lch(cor.corTintura(t.id))[1] <= 0.131, `${t.id} néon`);
  assert.throws(() => cor.corTintura('neon'));
});

test('paleta 32x24 no formato de contratos/cor.json', () => {
  const contrato = json('contratos/cor.json');
  assert.deepEqual(cor.LINHAS, contrato.linhas);
  assert.deepEqual(cor.CANAIS_POR_SLOT, contrato.canaisPorSlot);
  const p = cor.montarPaleta({
    pele: { cor: cor.corPele(5, 1).srgb },
    cabelo: { cor: cor.pigmentoCabelo(cor.PIGMENTO_CABELO.presets.ruivo) },
    camisa: [{ cor: cor.corTintura('cru'), desgaste: 0.5 }, { cor: cor.corTintura('garanca') }, { cor: '#334455' }],
    23: cor.rampa('#808080'),
  });
  assert.equal(p.length, 32 * 24 * 4);
  const px = (x, y) => Array.from(p.slice((y * 32 + x) * 4, (y * 32 + x) * 4 + 4));
  assert.equal(px(0, 7)[3], 128); assert.equal(px(31, 8)[3], 0);
  assert.deepEqual(px(5, 0).slice(0, 3), Array.from(cor.rampa(cor.corPele(5, 1).srgb, { tipo: 'pele' }).slice(20, 23)));
  assert.ok(px(16, 9)[2] > px(16, 9)[0], 'terceiro canal da camisa azulado');
  assert.deepEqual(px(3, 11), [0, 0, 0, 0], 'linha vazia');
  assert.throws(() => cor.montarPaleta({ chapeu: { cor: '#fff' } }));
  assert.throws(() => cor.montarPaleta({ botas: [{ cor: '#fff' }, { cor: '#fff' }, { cor: '#fff' }] }));
});

test('dados JSON gerados a partir de cor.js estão atualizados', () => {
  for (const [rel, obj] of Object.entries(dados())) assert.deepEqual(json(rel), JSON.parse(JSON.stringify(obj)), rel);
  assert.equal(json('pele/tons.json').tons.length, 16);
});

test('biblioteca: arquivos, SHA-256, formato, repetição sem costura e leitura distinta', () => {
  const bib = json('materiais/biblioteca.json');
  const familias = ['couro_curtido', 'couro_cru', 'couro_escuro', 'couro_rustico', 'linho', 'la', 'algodao_grosso', 'feltro', 'canhamo', 'acolchoado',
    'pelagem_curta', 'pelagem_longa', 'pelagem_malhada', 'cabelo_liso', 'cabelo_ondulado', 'cabelo_cacheado', 'cabelo_crespo', 'barba',
    'costura', 'remendo', 'desgaste', 'sujeira', 'puido', 'bordado', 'listras', 'xadrez', 'losangos', 'pontos', 'faixas_borda', 'zigue_zague',
    'escamas', 'folhas', 'espinha_de_peixe', 'tear', 'metal_fosco'];
  for (const f of familias) assert.ok(bib.familias[f] >= 0, f);
  assert.equal(bib.familias.pele_corpo, -1);
  assert.equal(bib.camadas.length, 35);
  const leit = {};
  for (const c of bib.camadas) {
    const buf = fs.readFileSync(path.join(RAIZ, c.arquivo));
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), c.sha256, c.familia);
    assert.equal(buf.length, c.bytes);
    const { w, h, rgba } = lerPng(buf);
    assert.equal(w, 512); assert.equal(h, 512);
    const canal = (k) => Float32Array.from({ length: w * h }, (_, i) => rgba[i * 4 + k] / 255);
    const principal = canal(c.tipo === 'estampa' ? 2 : 0), alfa = canal(3);
    for (const C of [principal, alfa]) {
      assert.ok(costura(C, 'x').ok, `${c.familia}: costura em u`);
      if (c.tipo !== 'cabelo') assert.ok(costura(C, 'y').ok, `${c.familia}: costura em v`);
    }
    if (c.tipo === 'base' || c.tipo === 'cabelo') assert.ok(canal(2).every((v) => v === 0), `${c.familia}: B = 0`);
    if (['couro_curtido', 'couro_cru', 'couro_escuro', 'couro_rustico', 'linho', 'canhamo', 'pelagem_curta', 'pelagem_longa', 'pelagem_malhada'].includes(c.familia)) leit[c.familia] = leitura(principal);
  }
  for (const f of ['pelagem_curta', 'pelagem_longa', 'pelagem_malhada']) assert.ok(leit[f].anisotropia > 2.5, `${f} direcional`);
  for (const f of ['couro_curtido', 'couro_cru', 'couro_escuro', 'couro_rustico', 'linho', 'canhamo']) assert.ok(leit[f].anisotropia < 1.3, `${f} isotrópico`);
  for (const f of ['linho', 'canhamo']) assert.ok(leit[f].periodicidade > 0.3, `${f} tem trama periódica`);
  for (const f of ['couro_curtido', 'couro_cru', 'couro_escuro', 'couro_rustico']) assert.ok(leit[f].periodicidade < 0.2, `${f} sem trama`);
});
