// Lógica da interface sem DOM: desfazer/refazer, travas, exportar/importar JSON, seed reproduzível, galeria.
// Rodar da raiz do laboratório: node --test "testes/ui/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { carregarCatalogo } from '../../src/core/catalogo.js';
import { canonico } from '../../src/core/canonico.js';
import * as E from '../../src/ui/estado.js';

const raiz = new URL('../../', import.meta.url);
const cat = await carregarCatalogo('catalogos/simulado/indice.json', async (c) => JSON.parse(await readFile(new URL(c, raiz), 'utf8')));
const base = E.gerar('WH-TEST-0001', cat);
const fotoBase = canonico(base);

test('aplicar, desfazer e refazer; arrastar o mesmo slider é um passo só', () => {
  const st = E.criarEstado(base);
  E.aplicar(st, 'natural.idade', 40);
  E.aplicar(st, 'natural.altura_m', 1.8);
  E.aplicar(st, 'natural.altura_m', 1.81); // mesmo caminho: funde
  assert.equal(st.passado.length, 2);
  E.fechar(st);
  E.aplicar(st, 'natural.altura_m', 1.82);
  assert.equal(st.passado.length, 3);
  assert.ok(E.desfazer(st)); assert.equal(st.atual.natural.altura_m, 1.81);
  assert.ok(E.desfazer(st)); assert.equal(st.atual.natural.altura_m, base.natural.altura_m);
  assert.ok(E.refazer(st)); assert.equal(st.atual.natural.altura_m, 1.81);
  E.aplicar(st, 'cosmetico.barba', null); // nova edição apaga o futuro
  assert.equal(E.refazer(st), false);
  while (E.desfazer(st));
  assert.equal(canonico(st.atual), canonico(base));
  assert.equal(canonico(base), fotoBase); // a base nunca é mutada
  assert.equal(E.desfazer(st), false);
});

test('aplicar com undefined apaga a chave (ex.: tirar a luva)', () => {
  const st = E.criarEstado(base);
  E.aplicar(st, 'cosmetico.roupas.luvas', undefined);
  assert.equal(st.atual.cosmetico.roupas.luvas, undefined);
  assert.ok(base.cosmetico.roupas.luvas);
});

test('travas: alternar e regerar o resto preserva os traços travados', () => {
  const st = E.criarEstado(base);
  E.alternarTrava(st, 'natural.pele');
  E.alternarTrava(st, 'cosmetico.roupas.camisa');
  E.alternarTrava(st, 'natural.sexo'); E.alternarTrava(st, 'natural.sexo'); // liga e desliga
  assert.deepEqual(st.atual.travas, ['cosmetico.roupas.camisa', 'natural.pele']);
  const nova = E.regerarResto(st.atual, cat);
  assert.notEqual(nova.seed, base.seed);
  assert.deepEqual(nova.natural.pele, base.natural.pele);
  assert.deepEqual(nova.cosmetico.roupas.camisa, base.cosmetico.roupas.camisa);
  assert.ok(E.validar(nova, cat).valido);
  // reproduzível: mesma entrada, mesmo resultado; n diferente, seed diferente
  assert.equal(canonico(E.regerarResto(st.atual, cat)), canonico(nova));
  assert.notEqual(E.seedDerivada(base.seed, cat, 1), nova.seed);
});

test('exportar e importar JSON (ida e volta); importar recusa JSON quebrado e identidade inválida', () => {
  const txt = E.exportarJSON(base);
  assert.equal(canonico(E.importarJSON(txt, cat)), canonico(base));
  assert.throws(() => E.importarJSON('{', cat), /JSON inválido/);
  const ruim = JSON.parse(txt); ruim.natural.olhos = 'olho_inexistente';
  assert.throws(() => E.importarJSON(JSON.stringify(ruim), cat), /identidade inválida/);
  const ruim2 = JSON.parse(txt); delete ruim2.natural;
  assert.throws(() => E.importarJSON(JSON.stringify(ruim2), cat), /identidade inválida/);
});

test('seed reproduzível e galeria de N (limitada a 1–64)', () => {
  assert.equal(canonico(E.gerar(base.seed, cat)), canonico(base));
  const a = E.gerarGaleria(8, 'WH-LOTE-0001', cat), b = E.gerarGaleria(8, 'WH-LOTE-0001', cat);
  assert.equal(a.length, 8);
  assert.equal(canonico(a), canonico(b));
  assert.equal(new Set(a.map((h) => h.seed)).size, 8);
  for (const h of a) assert.equal(canonico(E.gerar(h.seed, cat)), canonico(h)); // cada seed da galeria reproduz o Hunter
  assert.equal(E.gerarGaleria(500, 'WH-LOTE-0001', cat).length, 64);
  assert.equal(E.gerarGaleria(0, 'WH-LOTE-0001', cat).length, 1);
  // galeria com travas da base
  const comTrava = E.gerarGaleria(4, 'WH-LOTE-0002', cat, { ...base, travas: ['natural.olhos'] });
  for (const h of comTrava) assert.equal(h.natural.olhos, base.natural.olhos);
});
