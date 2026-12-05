import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarLote } from '../../src/procedural/gerador.js';
import { catalogoSimulado, medir } from './util.mjs';

test('10.000 seeds: sexo, faixa etária, tipo corporal e barba a ±2 pp do alvo, 0 inválidas', async () => {
  const cat = await catalogoSimulado();
  const r = medir(gerarLote(10000, 'DISTRIBUICAO-V01', cat), cat);
  assert.equal(r.invalidas, 0, JSON.stringify(r.exemplosInvalidos));
  for (const [traco, ks] of Object.entries(r.comparacao)) for (const [k, v] of Object.entries(ks)) {
    assert.ok(Math.abs(v.desvioPP) <= 2, `${traco}.${k}: medido ${v.medido}, alvo ${v.alvo}`);
  }
  assert.ok(r.outros.maxMarcasNoRosto.medido <= r.outros.maxMarcasNoRosto.limite);
});
