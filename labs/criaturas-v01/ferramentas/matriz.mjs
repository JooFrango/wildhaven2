// Matriz de encontros: espécie × contexto (Hunter, presa, território, outro carnívoro) a partir de ENCONTROS
// (repertorio.mjs, derivado de biologia/<id>.json → encontros) e dos clipes de ataque gerados.
// Alcance e investida são medidos no próprio clipe: extremo da arma no quadro de contato (relativo à raiz no
// início) e deslocamento integrado de extras.lab.mov até o contato.
// Saídas: encontros/matriz.json (entrada do crate Rust wh-encontros-lab) e encontros/MATRIZ.md.
// Uso: node labs/criaturas-v01/ferramentas/matriz.mjs [ids...]
import fs from "node:fs";
import path from "node:path";
import { carregarRig } from "../movimento/rig.mjs";
import { contexto, gerar } from "../movimento/executor.mjs";
import { definicaoAtaque, definicao, ENCONTROS } from "../movimento/repertorio.mjs";
import { resolver, posAnimada } from "../movimento/sintese.mjs";
import { v } from "../movimento/mat.mjs";

const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const RAIZ = path.resolve(LAB, "../..");
const inv = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8"));
const ids = process.argv.slice(2);
const CTX = { h: "hunter", p: "presa", t: "territorio", k: "carnivoro" };
const r3 = x => +x.toFixed(3);
const TRASEIRAS = /cauda|coice|ferrao/;

function medir(ctx, def, clipe) {
  const { r } = ctx, F = def.fases, k = Math.min(clipe._poses.length - 1, Math.round(F.contato * clipe.fps));
  const pose = clipe._poses[k], { Rw } = resolver(r, ctx.cache, pose);
  const atras = TRASEIRAS.test(def.nome);
  const raiz = r.P[r.papeis.tronco[0] ?? ctx.cache.ordem[0]];
  let ext = 0;
  for (const j of r.juntas) { const d = v.dot(v.sub(posAnimada(r, Rw, pose, j), raiz), r.frente) * (atras ? -1 : 1); ext = Math.max(ext, d); }
  // deslocamento até o contato (clipe no lugar; o movimento vem de mov)
  const mov = clipe.extras.lab.mov ?? {}, V = mov.V ?? 0;
  const inv = Array.isArray(V) ? V.slice(0, k).reduce((s, x) => s + x, 0) / (mov.fps ?? clipe.fps) : V * F.contato;
  return { alcance: r3(ext + 0.08 * ctx.Lm), investida: r3(Math.max(0, inv)) }; // margem: malha além da última junta
}

const itens = [], linhas = [], pendentes = [];
for (const e of inv.especies) {
  if (ids.length && !ids.includes(e.id)) continue;
  const rigNovo = path.join(LAB, `.tmp/rigs/${e.id}.glb`);
  const arq = e.rig === "sem_rig" ? (fs.existsSync(rigNovo) ? rigNovo : null) : path.join(RAIZ, e.lods[0]);
  const bio = JSON.parse(fs.readFileSync(path.join(LAB, `biologia/${e.id}.json`), "utf8"));
  const enc = ENCONTROS[e.id] ?? {};
  if (!arq) { pendentes.push(e.id); continue; }
  const r = carregarRig(arq, e.id), ctx = contexto(r, bio);
  const hp = bio.numeros?.hp ?? 30, danoBase = bio.numeros?.dano > 0 ? bio.numeros.dano : Math.max(2, Math.round(0.6 * Math.sqrt(bio.massaKg ?? 20)));
  for (const [c, nomeCtx] of Object.entries(CTX)) {
    const acoes = enc[c] ?? [];
    const intencao = bio.encontros?.[nomeCtx] ?? null;
    const ataques = [], outras = [];
    for (const a of acoes) {
      if (!a.startsWith("atk:")) { if (definicao(ctx, a)) outras.push(`lab_${a}`); continue; }
      const d = definicaoAtaque(ctx, a); if (!d) continue;
      const clipe = gerar(ctx, d.acerto, d.acerto.nome), med = medir(ctx, d.acerto, clipe), F = d.acerto.fases;
      const fases = { sinal: F.sinal.map(r3), antecipacao: F.antecipacao.map(r3), janela: F.janela.map(r3), contato: r3(F.contato), recuperacao: F.recuperacao.map(r3), dur: r3(F.dur) };
      const ataque = { clipe: d.acerto.nome, arma: d.acerto.arma, fases, ...med, dano: d.acerto.ritual ? 0 : danoBase, ritual: d.acerto.ritual };
      itens.push({ especie: e.id, contexto: nomeCtx, ataque, hp });
      ataques.push({ ...ataque, erro: d.erro.nome, durErro: r3(d.erro.dur) });
    }
    linhas.push({ especie: e.id, contexto: nomeCtx, intencao, acoes, ataques, outras });
  }
  console.error(e.id, "ok");
}
fs.writeFileSync(path.join(LAB, "encontros/matriz.json"), JSON.stringify(itens, null, 1));
fs.writeFileSync(path.join(LAB, "encontros/matriz-completa.json"), JSON.stringify({ linhas, pendentes }, null, 1));

// MATRIZ.md: uma linha por espécie × contexto
const md = ["# Matriz de encontros (lab criaturas-v01)", "",
  "Gerada por `ferramentas/matriz.mjs`. Intenção = texto da biologia; ações = `ENCONTROS` em `movimento/repertorio.mjs`.",
  "Tempos em segundos a partir do início do clipe de ataque. Distância de engajamento = alcance + investida (m), medidos no clipe.",
  "Esquiva/fuga do alvo e interrupção pelo Hunter são resolvidas pelo crate `encontros-rs` (ver `INTEGRACAO-SERVIDOR.md`).", "",
  "| Espécie | Contexto | Intenção | Sinais / ações | Ataque | Distância (m) | Antecipação | Janela (contato) | Acerto | Erro | Recuperação |",
  "|---|---|---|---|---|---|---|---|---|---|---|"];
for (const l of linhas) {
  const sinais = [...l.outras.map(x => "`" + x + "`")].join(", ") || "—";
  if (!l.ataques.length) { md.push(`| ${l.especie} | ${l.contexto} | ${l.intencao ?? "—"} | ${sinais} | — | — | — | — | — | — | — |`); continue; }
  for (const a of l.ataques) {
    const F = a.fases;
    md.push(`| ${l.especie} | ${l.contexto} | ${l.intencao ?? "—"} | ${sinais} | ${a.arma}${a.ritual ? " (ritual)" : ""} | ${r3(a.alcance + a.investida)} | ${F.antecipacao[0]}–${F.antecipacao[1]} | ${F.janela[0]}–${F.janela[1]} (${F.contato}) | \`lab_${a.clipe}\` | \`lab_${a.erro}\` | ${F.recuperacao[0]}–${F.recuperacao[1]} (erro até ${a.durErro}) |`);
  }
}
if (pendentes.length) md.push("", `Pendentes (sem rig ainda): ${pendentes.join(", ")}.`);
md.push("", "Esquiva e fuga de cada espécie usam os clipes `lab_esquiva_esq`, `lab_esquiva_dir`, `lab_fuga_zigue`, `lab_fuga_saltos`, `lab_corrida` ou `lab_abrigar` conforme o repertório; interrupção toca `lab_golpe_frente`.");
fs.writeFileSync(path.join(LAB, "encontros/MATRIZ.md"), md.join("\n") + "\n");
console.log(`itens de ataque: ${itens.length}, linhas: ${linhas.length}, pendentes: ${pendentes.length}`);
