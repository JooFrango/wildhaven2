import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularDourado } from '../dourados/dourado.js';
import { catalogoReal, lerJson, hashesFontes } from './util.mjs';
import { gerar } from '../../src/procedural/gerador.js';
import { canonico } from '../../src/core/canonico.js';
import { ln, cos, fluxo } from '../../src/core/hash.js';

test('dourado: 1.000 seeds dão os SHA-256 gravados em testes/dourados/procedural-1000.json', async () => {
  const esperado = lerJson('testes/dourados/procedural-1000.json');
  const mudaram = Object.entries(hashesFontes()).filter(([a, h]) => esperado.fontes[a] !== h).map(([a]) => a);
  assert.deepEqual(mudaram, [], 'fontes mudaram desde o dourado; se for intencional, rode testes/dourados/gerar-dourado.mjs e registre');
  const obtido = await calcularDourado(await catalogoReal(), esperado.n);
  const diferentes = obtido.hashes.filter(([s, h], i) => esperado.hashes[i][0] !== s || esperado.hashes[i][1] !== h);
  assert.equal(diferentes.length, 0, `seeds divergentes: ${diferentes.slice(0, 5).map((x) => x[0]).join(', ')}`);
  assert.equal(obtido.agregado, esperado.agregado);
});

test('mesma seed e mesma versão dão a mesma identidade', async () => {
  const cat = await catalogoReal();
  for (const s of ['WH-0000-0000', 'WH-4F7K-92QX', 'WH-ZZZZ-ZZZZ']) assert.equal(canonico(gerar(s, cat)), canonico(gerar(s, cat)));
  assert.throws(() => gerar('wh-1', cat), /seed inválida/);
});

test('ln e cos próprios batem com Math em 1e-12 (Math só no teste)', () => {
  for (let x = 1e-9; x < 1; x = x * 1.37 + 1e-6) assert.ok(Math.abs(ln(x) - Math.log(x)) < 1e-12 * Math.max(1, Math.abs(Math.log(x))), `ln(${x})`);
  for (let x = -20; x < 20; x += 0.173) assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-12, `cos(${x})`);
});

test('fluxo: u em [0,1), int em [0,n), normal com média ~0 e dp ~1', () => {
  const g = fluxo('WH-AAAA-BBBB', 'teste', '1');
  let s = 0, s2 = 0;
  for (let i = 0; i < 20000; i++) {
    const u = g.u(); assert.ok(u >= 0 && u < 1);
    const k = g.int(7); assert.ok(Number.isInteger(k) && k >= 0 && k < 7);
    const z = g.normal(); s += z; s2 += z * z;
  }
  assert.ok(Math.abs(s / 20000) < 0.03 && Math.abs(s2 / 20000 - 1) < 0.05);
});
