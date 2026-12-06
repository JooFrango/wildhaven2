// F1 · Cada espécie do inventário tem dossiê completo, biomas válidos e fonte declarada em cada dimensão.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const LAB = "labs/criaturas-v01";
const inv = JSON.parse(fs.readFileSync(`${LAB}/manifest/inventario.json`, "utf8")).especies;
const DIM = ["habitat", "dieta", "agua", "sentidos", "abrigo", "rotina", "sociabilidade", "clima", "relacoes", "sinais", "rastros"];
test("dossiê de biologia completo para as 60 espécies", () => {
  assert.equal(inv.length, 60);
  for (const e of inv) {
    const d = JSON.parse(fs.readFileSync(`${LAB}/biologia/${e.id}.json`, "utf8"));
    assert.ok(d.biomasMapa.length, e.id + " sem bioma");
    for (const k of DIM) {
      assert.ok(d.dimensoes[k]?.texto?.length > 3, `${e.id}.${k} vazio`);
      assert.ok(d.dimensoes[k].fonte === "proposto" || d.dimensoes[k].fonte.every(f => fs.existsSync(f)), `${e.id}.${k} fonte inexistente`);
    }
    assert.ok(d.encontros.hunter, e.id + " sem reação ao Hunter");
    // ecologia: herbívoro não caça
    if (d.papel === "presa" && !/carniç|oportun|insetos|cupins|peixes/.test(d.dimensoes.dieta.texto)) assert.equal(d.encontros.presa, null, e.id + ": presa com comportamento de caça");
  }
});
