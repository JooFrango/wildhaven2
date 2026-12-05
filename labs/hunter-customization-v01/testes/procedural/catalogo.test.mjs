import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarSchema } from '../../src/core/schema.js';
import { gerarLote, validar } from '../../src/procedural/gerador.js';
import { catalogoSimulado, lerJson } from './util.mjs';

test('catálogo simulado: contagens do cartão e formato de catalogo.schema.json', async () => {
  const schema = lerJson('contratos/catalogo.schema.json');
  const indice = lerJson('catalogos/simulado/indice.json');
  const esperado = { rostos: 40, penteados: 40, barbas: 15, sobrancelhas: 10, camisas: 10, calcas: 10, botas: 10, luvas: 10, peles: 16, olhos: 12, tinturas: 28, marcas_naturais: 22, cicatrizes: 20, tatuagens: 15, pinturas: 15 };
  assert.deepEqual(Object.keys(indice.categorias).sort(), Object.keys(esperado).sort());
  for (const [c, n] of Object.entries(esperado)) {
    const dados = lerJson(`catalogos/simulado/${indice.categorias[c]}`);
    assert.deepEqual(validarSchema(dados, schema), [], c);
    assert.equal(dados.itens.length, n, c);
  }
  const cat = await catalogoSimulado();
  assert.equal(cat.categorias.tinturas.itens.every((t) => t.oklch.length === 3), true);
  assert.equal(cat.categorias.rostos.itens.filter((r) => r.sexo === 'm').length, 20);
});

test('validar reprova identidades incoerentes', async () => {
  const cat = await catalogoSimulado();
  const h = gerarLote(50, 'VALIDAR-V01', cat).find((x) => x.natural.sexo === 'feminino');
  assert.ok(validar(h, cat).valido);
  const ruim = (f) => { const c = JSON.parse(JSON.stringify(h)); f(c); return validar(c, cat); };
  assert.ok(!ruim((c) => { c.cosmetico.barba = 'bar_longa_v01'; }).valido, 'barba no feminino');
  assert.ok(!ruim((c) => { c.natural.rosto.preset = 'm02'; }).valido, 'rosto de outro sexo');
  assert.ok(!ruim((c) => { c.natural.idade = 12; }).valido, 'schema: idade');
  assert.ok(!ruim((c) => { c.cosmetico.penteado = 'cab_f_crespo_volume_v01'; c.natural.cabelo.textura = 'liso'; }).valido, 'textura');
  assert.ok(!ruim((c) => { c.natural.rosto.ajustes = { nariz_largura: 1, nariz_ponta: 1, macas: 1, arcada: 1 }; }).valido, 'raio');
  assert.ok(!ruim((c) => { c.cosmetico.pinturas = ['pin_ocre_mascara_olhos', 'pin_carvao_mascara_olhos', 'pin_carvao_camuflagem_rosto', 'pin_indigo_pontos_testa'].map((id) => ({ id, zona: id.includes('testa') ? 'testa' : 'rosto', uv: [0.5, 0.5], rot: 0 })); }).valido, 'marcas no rosto');
  assert.ok(!ruim((c) => { c.cosmetico.roupas.botas.id = 'bot_montaria_v01'; c.cosmetico.roupas.calca.id = 'cal_linho_larga_v01'; }).valido, 'regra requer');
  assert.ok(!ruim((c) => { for (const p of Object.values(c.cosmetico.roupas)) p.cores.A = 'tin_urucum'; }).valido, 'acentos e contraste');
});
