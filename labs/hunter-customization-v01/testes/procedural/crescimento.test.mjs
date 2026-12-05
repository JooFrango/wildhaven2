import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarLote } from '../../src/procedural/gerador.js';
import { catalogoSimulado, catalogoAlterado } from './util.mjs';
import { canonico } from '../../src/core/canonico.js';

// Acrescenta 5 penteados unissex compatíveis com todas as texturas (peso 1). Uma seed só pode mudar de penteado
// se um item novo vencer, com probabilidade (peso novo / peso total dos candidatos dela).
test('acrescentar 5 itens muda no máximo a fração esperada, e só no traço afetado', async () => {
  const cat = await catalogoSimulado();
  const novos = Array.from({ length: 5 }, (_, i) => ({ id: `cab_u_teste_novo_${i}_v01`, nome: 'novo', peso: 1, sexo: 'u', texturas: ['liso', 'ondulado', 'cacheado', 'crespo'] }));
  const cat2 = catalogoAlterado((indice, cats) => { indice.versao = '1.1.0'; cats.penteados.itens.push(...novos); });
  const n = 4000, a = gerarLote(n, 'CRESCIMENTO-V01', cat), b = gerarLote(n, 'CRESCIMENTO-V01', cat2);
  let mudou = 0, esperado = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i], y = b[i], sx = x.natural.sexo === 'masculino' ? 'm' : 'f';
    const W = cat.categorias.penteados.ativos.filter((p) => (p.sexo === sx || p.sexo === 'u') && p.texturas.includes(x.natural.cabelo.textura)).reduce((s, p) => s + p.peso, 0);
    esperado += 5 / (W + 5);
    if (x.cosmetico.penteado !== y.cosmetico.penteado) {
      mudou++;
      assert.ok(novos.some((p) => p.id === y.cosmetico.penteado), `${x.seed}: trocou para um item antigo`);
    }
    const semPenteado = (h) => canonico({ ...h, catalogVersion: '', cosmetico: { ...h.cosmetico, penteado: '' } });
    assert.equal(semPenteado(x), semPenteado(y), `${x.seed}: mudou fora do penteado`);
  }
  const p = esperado / n, folga = 3 * Math.sqrt((p * (1 - p)) / n);
  assert.ok(mudou / n <= p + folga, `mudou ${mudou / n}, esperado ${p} + ${folga}`);
  assert.ok(mudou / n >= p - folga, `mudou ${mudou / n}, esperado ${p} - ${folga} (rendezvous deveria dar a fração esperada)`);
});
