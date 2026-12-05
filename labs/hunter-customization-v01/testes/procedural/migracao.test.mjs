import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarLote, migrar, validar } from '../../src/procedural/gerador.js';
import { catalogoSimulado, catalogoAlterado } from './util.mjs';

test('migração troca itens obsoletos pelo fallbackVariant (em cadeia) e o gerador não os escolhe', async () => {
  const cat = await catalogoSimulado();
  const lote = gerarLote(2000, 'MIGRACAO-V01', cat);
  const alvo = lote.find((h) => h.cosmetico.roupas.camisa.id === 'cam_tunica_linho_v01' && h.cosmetico.sobrancelha);
  const sob = alvo.cosmetico.sobrancelha;
  const outraSob = sob === 'sob_reta_v01' ? 'sob_grossa_v01' : 'sob_reta_v01';
  const cat2 = catalogoAlterado((indice, cats) => {
    indice.versao = '1.2.0';
    const it = (c, id) => cats[c].itens.find((x) => x.id === id);
    Object.assign(it('camisas', 'cam_tunica_linho_v01'), { obsoleto: true, fallbackVariant: 'cam_tunica_linho_v02' });
    cats.camisas.itens.push({ ...it('camisas', 'cam_tunica_linho_v01'), id: 'cam_tunica_linho_v02', obsoleto: true, fallbackVariant: 'cam_bata_cordao_v01' });
    Object.assign(it('sobrancelhas', sob), { obsoleto: true, fallbackVariant: outraSob });
  });
  assert.ok(validar(alvo, cat2).avisos.some((a) => a.includes('obsoleto')));
  const m = migrar(alvo, cat2);
  assert.equal(m.cosmetico.roupas.camisa.id, 'cam_bata_cordao_v01');
  assert.equal(m.cosmetico.sobrancelha, outraSob);
  assert.equal(m.catalogVersion, '1.2.0');
  assert.equal(alvo.cosmetico.roupas.camisa.id, 'cam_tunica_linho_v01', 'migrar não altera a original');
  assert.deepEqual(validar(m, cat2).avisos, []);
  for (const h of gerarLote(500, 'MIGRACAO-NOVAS', cat2)) {
    assert.notEqual(h.cosmetico.roupas.camisa.id, 'cam_tunica_linho_v01');
    assert.notEqual(h.cosmetico.sobrancelha, sob);
  }
});
