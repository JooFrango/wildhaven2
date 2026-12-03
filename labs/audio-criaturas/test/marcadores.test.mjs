// node --test labs/audio-criaturas/test/
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cruzados, Rastreador } from "../src/marcadores.js";

const M = [{ t: 0 }, { t: 0.25 }, { t: 0.5 }, { t: 0.75 }];
const ts = r => r.map(m => m.t);

/** Simula a reprodução de um clipe em loop por `seg` segundos com passo dt e velocidade v. */
function tocar(r, clipe, dur, seg, dt, v, marc = M, loop = true) {
  let t = 0, n = 0; const ouvidos = [];
  for (let s = 0; s < seg - dt / 2; s += dt) { // para meio quadro antes do fim: não começa a volta seguinte
    const av = dt * v; t = loop ? (t + av) % dur : Math.min(dur, t + av);
    for (const m of r.passo(clipe, t, av, dur, loop, marc)) ouvidos.push(m.t), n++;
  }
  return ouvidos;
}

test("loop: cada marcador uma vez por volta, inclusive o de t=0 na emenda", () => {
  const r = new Rastreador();
  const o = tocar(r, "walk", 1, 2.9, 1 / 60, 1); // 2,9 s: três voltas sem começar a quarta
  assert.equal(o.length, 12); // 3 voltas × 4
  assert.deepEqual(o.slice(0, 4), [0, 0.25, 0.5, 0.75]);
});

test("emenda último→primeiro quadro não duplica passada", () => {
  assert.deepEqual(ts(cruzados(0.99, 0.01, 0.02, 1, true, M)), [0]);
  assert.deepEqual(ts(cruzados(0.74, 0.76, 0.02, 1, true, M)), [0.75]);
});

test("mudança de velocidade mantém uma batida por marcador", () => {
  for (const v of [0.25, 0.5, 1.7, 2]) {
    const o = tocar(new Rastreador(), "walk", 1, 4 / v, 1 / 60, v);
    assert.equal(o.length, 16, "velocidade " + v);
  }
});

test("pausa e ré não disparam", () => {
  assert.deepEqual(cruzados(0.2, 0.2, 0, 1, true, M), []);
  assert.deepEqual(cruzados(0.3, 0.2, -0.1, 1, true, M), []);
});

test("quadro mais longo que o clipe toca cada som uma vez", () => {
  assert.equal(cruzados(0.1, 0.2, 2.1, 1, true, M).length, 4);
});

test("interrupção: troca de clipe não redispara nem perde o primeiro marcador", () => {
  const r = new Rastreador();
  tocar(r, "pounce", 1.3, 0.5, 1 / 60, 1, [{ t: 0.7 }], false); // interrompe antes do 0,7
  const o = [];
  for (const m of r.passo("idle", 1 / 60, 1 / 60, 3, true, [{ t: 0 }])) o.push(m.t);
  assert.deepEqual(o, [0]);
});

test("sem loop: chega ao fim e para; reinício não dispara sozinho", () => {
  const r = new Rastreador();
  const o = tocar(r, "bite", 1, 2, 1 / 60, 1, [{ t: 0.35 }, { t: 0.38 }], false);
  assert.deepEqual(o, [0.35, 0.38]);
  assert.deepEqual(cruzados(1, 0, 1 / 60, 1, false, [{ t: 0.35 }]), []);
});

test("troca de LOD: posicionar mantém o tempo e não repete a passada", () => {
  const r = new Rastreador();
  const o = tocar(r, "walk", 1, 0.6, 1 / 60, 1);
  r.posicionar(0.6);
  for (const m of r.passo("walk", 0.62, 0.02, 1, true, M)) o.push(m.t);
  assert.deepEqual(o, [0, 0.25, 0.5]);
});

test("manifestos: marcadores dentro de [0,dur), ordenados, e todo som existe no kit", () => {
  const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const kit = JSON.parse(fs.readFileSync(path.join(raiz, "manifest/kit.json"), "utf8"));
  const dir = path.join(raiz, "manifest/especies");
  let clipes = 0;
  for (const f of fs.readdirSync(dir)) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    for (const [nome, c] of Object.entries(d.clipes)) {
      clipes++;
      let ant = -1;
      for (const m of c.marcadores) {
        assert.ok(m.t >= 0 && m.t < c.dur, `${d.id}/${nome} t=${m.t} dur=${c.dur}`);
        assert.ok(m.t >= ant, `${d.id}/${nome} fora de ordem`); ant = m.t;
        if (m.som.startsWith("voz_")) assert.ok(kit.especies[d.id].sons[m.som], `${d.id} sem ${m.som}`);
        else if (m.som === "passo") assert.ok(kit.compartilhado["passo_" + d.perfil.pe], `${d.id} pé ${d.perfil.pe}`);
        else if (m.som === "impacto") assert.ok(kit.compartilhado["impacto_" + m.tipo], `impacto_${m.tipo}`);
        else if (m.som === "passo_agua") assert.ok(kit.compartilhado.solo_agua);
        else assert.ok(kit.compartilhado[m.som], `${d.id}/${nome} som ${m.som}`);
      }
      assert.equal(c.classe, c.marcadores.length ? (c.marcadores.some(m => m.som.startsWith("voz_")) ? "proprio" : "compartilhado") : "silencio");
    }
  }
  assert.equal(clipes, 715);
  for (const s of [...Object.values(kit.compartilhado), ...Object.values(kit.especies).flatMap(e => Object.values(e.sons))])
    for (const v of s.variantes) assert.ok(fs.existsSync(path.join(raiz, v.arquivo)), v.arquivo);
});
