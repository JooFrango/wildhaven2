import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerar, gerarLote, validar } from '../../src/procedural/gerador.js';
import { catalogoSimulado } from './util.mjs';

const ler = (o, c) => c.split('.').reduce((v, k) => v?.[k], o);

test('travas preservam os traços travados e regeram o resto', async () => {
  const cat = await catalogoSimulado();
  const bases = gerarLote(300, 'TRAVAS-BASE', cat), seeds = gerarLote(300, 'TRAVAS-NOVAS', cat).map((h) => h.seed);
  const conjuntos = [
    ['natural.pele', 'cosmetico.penteado'],
    ['natural.rosto', 'natural.cabelo.textura'],
    ['cosmetico.roupas.camisa', 'cosmetico.barba'],
    ['natural'],
    ['cosmetico.roupas', 'adquirido.cicatrizes'],
  ];
  let diferentes = 0;
  bases.forEach((base, i) => {
    const travas = conjuntos[i % conjuntos.length];
    const h = gerar(seeds[i], cat, { travas, base });
    for (const t of travas) assert.deepEqual(ler(h, t), ler(base, t), `${seeds[i]} ${t}`);
    assert.deepEqual(h.travas, travas);
    const v = validar(h, cat);
    assert.ok(v.valido, `${seeds[i]} ${travas}: ${v.erros.join('; ')}`);
    if (JSON.stringify(h.cosmetico.sobrancelha) !== JSON.stringify(base.cosmetico.sobrancelha) || h.natural.idade !== base.natural.idade) diferentes++;
  });
  assert.ok(diferentes > 200, 'o resto deveria ser regerado');
  assert.throws(() => gerar('WH-0000-0001', cat, { travas: ['natural.pele'] }), /travas exigem base/);
});
