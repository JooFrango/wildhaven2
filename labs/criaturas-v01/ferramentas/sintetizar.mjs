// Sintetiza o repertório de cada espécie e grava GLBs novos versionados (lab-v01) com os clipes originais intactos.
// Uso: node labs/criaturas-v01/ferramentas/sintetizar.mjs [ids...] [--saida=.tmp|assets] [--sem-gravar]
// Saída em assets: assets/models/creatures/<id>/lab-v01/<id>-lab-v01-lod<n>.glb + <id>-lab-v01.manifest.json
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { readGlb, prepareClip, worldMatrices } from "../../audio-criaturas/tools/gltf.mjs";
import { carregarRig } from "../movimento/rig.mjs";
import { contexto, gerar, FPS } from "../movimento/executor.mjs";
import { definicao, definicaoAtaque, NOMES_NUCLEO, NOMES_VOO, EQUIV, ENCONTROS } from "../movimento/repertorio.mjs";
import { gravarGlb } from "../movimento/gravar.mjs";
import { v, q, qDeMat, posDeMat } from "../movimento/mat.mjs";

const RAIZ = path.resolve(new URL("../../../", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const LAB = path.join(RAIZ, "labs/criaturas-v01");
const args = process.argv.slice(2), opc = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, x] = a.slice(2).split("="); return [k, x ?? true]; }));
const inv = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8"));
const ids = args.filter(a => !a.startsWith("--"));
const alvo = inv.especies.filter(e => e.rig !== "sem_rig" || fs.existsSync(path.join(LAB, `.tmp/rigs/${e.id}.glb`))).filter(e => !ids.length || ids.includes(e.id));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const LOCO = new Set(["andar", "cauteloso", "trote", "corrida", "curva_esq", "curva_dir", "re", "girar_esq", "girar_dir"]);
export const LIMITES = { relDeriva: 0.03, relErro: 0.04, relPenetra: 0.03, emenda: 0.1, saltoMax: 0.35 };
// rigs de nós rígidos com pernas de um pivô: o pé só gira em torno do quadril, o raio não muda (erro radial inerente)
export const LIMITES_RIGIDAS = { ...LIMITES, relDeriva: 0.08, relErro: 0.15 };

function triangulos(g) {
  let t = 0; for (const m of g.json.meshes ?? []) for (const p of m.primitives) { const a = p.indices !== undefined ? g.json.accessors[p.indices].count : g.json.accessors[p.attributes.POSITION].count; t += (p.mode ?? 4) === 4 ? a / 3 : 0; }
  return Math.round(t);
}

/** Auditoria dos clipes existentes: deslize no contato, penetração, emenda (loop). */
function auditarExistentes(r, ctx, g) {
  const L = r.papeis.pernas, W0 = worldMatrices(g, null), esc = mm => Math.hypot(mm[0], mm[1], mm[2]);
  const pontas = L.map(l => { const f = l.cadeia.at(-1); return { f, off: v.mul(q.rot(q.inv(qDeMat(W0[f])), v.sub(l.ponta, posDeMat(W0[f]))), 1 / esc(W0[f])) }; });
  const out = {};
  for (const anim of g.json.animations ?? []) {
    const c = prepareClip(g, anim), n = Math.max(2, Math.round(c.dur * FPS));
    const slot = Object.entries(EQUIV).find(([, rx]) => rx.test(anim.name))?.[0] ?? null;
    let pen = 0, desl = 0, emenda = 0; const vels = [];
    const ant = L.map(() => null), pts = L.map(() => []);
    let primeiro = null, ultimo = null;
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * c.dur, pose = c.sample(t), W = worldMatrices(g, pose);
      if (k === 0) primeiro = pose; if (k === n) ultimo = pose;
      pontas.forEach((p, i) => {
        const tip = v.add(posDeMat(W[p.f]), v.mul(q.rot(qDeMat(W[p.f]), p.off), esc(W[p.f])));
        const alt = v.dot(tip, r.cima) - r.chao; pen = Math.max(pen, -alt);
        if (alt < 0.05 * ctx.Lm) pts[i].push({ t, tip }); else if (pts[i].length) { avaliar(pts[i]); pts[i] = []; }
      });
    }
    pts.forEach(avaliar);
    function avaliar(seg) {
      if (seg.length < 3) return;
      const d = v.sub(seg.at(-1).tip, seg[0].tip), dt = seg.at(-1).t - seg[0].t, vel = v.mul(d, 1 / dt);
      vels.push(-v.dot(vel, r.frente));
      for (const s of seg) { const pred = v.add(seg[0].tip, v.mul(vel, s.t - seg[0].t)); desl = Math.max(desl, v.len(v.sub(s.tip, pred))); }
      if (!LOCO.has(slot)) desl = Math.max(desl, v.len(d)); // parado: o pé não deve andar
    }
    if (primeiro && ultimo) for (const [i, x] of primeiro) if (x.rotation && ultimo.get(i)?.rotation) emenda = Math.max(emenda, q.angulo(x.rotation, ultimo.get(i).rotation));
    const Vest = vels.length ? vels.sort((a, b) => a - b)[vels.length >> 1] : 0;
    const util = !L.length || (pen <= 0.06 * ctx.Lm && desl <= 0.06 * ctx.Lm);
    out[anim.name] = { slot, dur: +c.dur.toFixed(3), penetracao: +pen.toFixed(4), deslize: +desl.toFixed(4), relDeslize: +(desl / ctx.Lm).toFixed(3), emenda: +emenda.toFixed(4), Vestimada: +Vest.toFixed(3), util };
  }
  return out;
}

/** Assinatura temporal normalizada (24 amostras) para comparar clipes: cópias e mudanças de velocidade coincidem. */
function assinaturaDeQuadros(r, quadros) {
  const n = quadros.length, js = r.juntas.map(i => r.nome(i));
  return Array.from({ length: 24 }, (_, k) => { const f = quadros[Math.round((k / 23) * (n - 1))]; return js.map(nm => f.get(nm)?.rotation ?? null); });
}
function assinaturaExistente(r, g, anim) {
  const c = prepareClip(g, anim), js = r.juntas;
  return Array.from({ length: 24 }, (_, k) => { const p = c.sample((k / 23) * c.dur); return js.map(i => p.get(i)?.rotation ?? null); });
}
function distancia(A, B, r) {
  let s = 0, n = 0;
  for (let k = 0; k < 24; k++) for (let j = 0; j < A[k].length; j++) { const a = A[k][j] ?? r.restLocal[r.juntas[j]].r, b = B[k][j] ?? r.restLocal[r.juntas[j]].r; s += q.angulo(a, b) ** 2; n++; }
  return Math.sqrt(s / Math.max(1, n));
}

export function repertorio(ctx, existentes) {
  const lista = [];
  const cobertos = {};
  for (const [nome, a] of Object.entries(existentes)) if (a.slot && a.util && !cobertos[a.slot]) cobertos[a.slot] = nome;
  for (const nome of [...NOMES_NUCLEO, ...(ctx.voa ? NOMES_VOO : [])]) {
    if (cobertos[nome]) continue;
    const d = definicao(ctx, nome); if (d) lista.push({ nome, def: d, origem: "nucleo" });
  }
  const enc = ENCONTROS[ctx.id] ?? {}, feitos = new Set(lista.map(x => x.nome));
  const contextos = {};
  for (const [cx, acoes] of Object.entries(enc)) {
    contextos[cx] = [];
    for (const a of acoes) {
      if (a.startsWith("atk:")) {
        const par = definicaoAtaque(ctx, a); if (!par) continue;
        for (const d of [par.acerto, par.erro]) if (!feitos.has(d.nome)) { lista.push({ nome: d.nome, def: d, origem: "encontro" }); feitos.add(d.nome); }
        contextos[cx].push(par.acerto.nome, par.erro.nome);
      } else {
        const nm = a === "decolar_fuga" ? "decolar" : a;
        if (cobertos[nm]) { contextos[cx].push(cobertos[nm]); continue; }
        if (!feitos.has(nm)) { const d = definicao(ctx, a); if (!d) continue; lista.push({ nome: nm, def: d, origem: "encontro" }); feitos.add(nm); }
        contextos[cx].push("lab_" + nm);
      }
    }
  }
  return { lista, cobertos, contextos };
}

const VARIANTES = {
  nharuk: { base: "temperate-plains", outras: ["tropical"] }, silvarano: { base: "temperate", outras: ["tropical"] },
  cavoru: { base: "forest", outras: ["plains"] }, rocantraz: { base: "desert", outras: ["forest"] }, escarvao: { base: "cobre", outras: ["oliva", "rubro"] },
};

export function sintetizarEspecie(e, { gravar = true, saida = "assets" } = {}) {
  const bio = JSON.parse(fs.readFileSync(path.join(LAB, `biologia/${e.id}.json`), "utf8"));
  const base = fs.existsSync(path.join(LAB, `.tmp/rigs/${e.id}.glb`)) ? [path.join(LAB, `.tmp/rigs/${e.id}.glb`)] : e.lods.map(x => path.join(RAIZ, x));
  const r = carregarRig(base[0], e.id), ctx = contexto(r, bio), g0 = readGlb(base[0]);
  const existentes = auditarExistentes(r, ctx, g0);
  const { lista, cobertos, contextos } = repertorio(ctx, existentes);
  const clipes = [], falhas = [];
  for (const item of lista) {
    const c = gerar(ctx, item.def, item.nome);
    c.origem = item.origem;
    const M = c.metricas, Lm = ctx.Lm, LIM = ctx.pernasRigidas ? LIMITES_RIGIDAS : LIMITES;
    const prob = [];
    if (ctx.temPernas && !item.def.semAlcance) { if (M.relDeriva > LIM.relDeriva) prob.push(`deriva ${M.relDeriva}`); if (M.erroApoio / Lm > LIM.relErro) prob.push(`erro ${(M.erroApoio / Lm).toFixed(3)}`); }
    if (ctx.temPernas && M.penetracao / Lm > LIMITES.relPenetra) prob.push(`penetra ${(M.penetracao / Lm).toFixed(3)}`);
    if (item.def.loop && M.emenda > LIMITES.emenda) prob.push(`emenda ${M.emenda}`);
    if (M.saltoMax > LIMITES.saltoMax) prob.push(`salto ${M.saltoMax}`);
    c.problemas = prob; c.extras.lab.problemas = prob.length ? prob : undefined; // o GLB carrega a ressalva para o consumidor filtrar
    if (prob.length) falhas.push(`${c.nome}: ${prob.join(", ")}`);
    clipes.push(c);
  }
  // distinção: contra todos os outros clipes (novos e existentes), tempo normalizado
  const sig = new Map(clipes.map(c => [c.nome, assinaturaDeQuadros(r, c.quadros)]));
  for (const a of g0.json.animations ?? []) sig.set(a.name, assinaturaExistente(r, g0, a));
  for (const c of clipes) {
    let min = Infinity, viz = null;
    for (const [nm, s] of sig) if (nm !== c.nome) { const d = distancia(sig.get(c.nome), s, r); if (d < min) { min = d; viz = nm; } }
    c.distincao = { maisProximo: viz, distanciaRad: +min.toFixed(4) };
    if (min < 0.015) { c.problemas.push(`quase cópia de ${viz}`); c.extras.lab.problemas = c.problemas; falhas.push(`${c.nome}: quase cópia de ${viz} (${min.toFixed(4)})`); }
  }
  const res = { id: e.id, limites: ctx.pernasRigidas ? LIMITES_RIGIDAS : LIMITES, ctx: resumoCtx(ctx), existentes, cobertos, contextos, clipes, falhas, lods: [] };
  if (!gravar) return res;
  const dirOut = saida === "assets" ? path.join(RAIZ, `assets/models/creatures/${e.id}/lab-v01`) : path.join(LAB, ".tmp", e.id);
  fs.mkdirSync(dirOut, { recursive: true });
  // skins acordadas (diario F0): mesma malha e rig, textura por variante → os mesmos clipes em cada arquivo-irmão
  const vr = VARIANTES[e.id], conjuntos = [{ variante: vr?.base ?? null, arquivos: base }];
  for (const o of vr?.outras ?? []) conjuntos.push({ variante: o, arquivos: base.map(f => f.replace(vr.base, o)) });
  for (const { variante, arquivos } of conjuntos) arquivos.forEach((arq, n) => {
    if (!fs.existsSync(arq)) throw new Error(`${e.id}: variante ${variante} sem arquivo ${arq}`);
    const { glb, stats } = gravarGlb(arq, clipes.map(c => ({ nome: c.nome, fps: c.fps, quadros: c.quadros, extras: c.extras })));
    const nomeArq = `${e.id}${vr ? "-" + variante : ""}-lab-v01-lod${n}.glb`, dest = path.join(dirOut, nomeArq);
    fs.writeFileSync(dest, glb);
    const g = readGlb(dest);
    res.lods.push({ arquivo: path.relative(RAIZ, dest).replaceAll("\\", "/"), variante: variante ?? undefined, lod: n, base: path.relative(RAIZ, arq).replaceAll("\\", "/"), baseSha256: sha(fs.readFileSync(arq)), bytes: glb.length, sha256: sha(glb),
      triangulos: triangulos(g), ossos: (g.json.skins ?? []).reduce((s, k) => s + k.joints.length, 0) || r.juntas.length, clipes: g.json.animations.length, clipesNovos: stats.clipes, canais: stats.canais, nosIgnorados: [...new Set(stats.ignorados)] });
  });
  return res;
}
function resumoCtx(c) {
  const p = c.par.passo ? { V: +c.par.passo.V.toFixed(3), T: +c.par.passo.T.toFixed(3), passo: +c.par.passo.lambda.toFixed(3) } : null;
  return { anatomia: c.an, pernas: c.nPernas, Lm: +c.Lm.toFixed(3), H: +c.H.toFixed(3), comprimento: +c.comprimento.toFixed(3), esc: +c.esc.toFixed(3), passo: p, rapida: c.andRapida, voa: c.voa, axial: c.axial, voz: c.familiaVoz, dieta: c.dieta };
}

export function manifesto(res, e) {
  const clip = c => ({ nome: c.nome, origem: c.origem, categoria: c.extras.lab.categoria, loop: c.extras.lab.loop, dur: +(c.quadros.length - 1) / c.fps, fps: +c.fps.toFixed(4), quadros: c.quadros.length,
    fases: c.extras.lab.fases, arma: c.extras.lab.arma, ritual: c.extras.lab.ritual, eventos: c.eventos, metricas: c.metricas, distincao: c.distincao, problemas: c.problemas, mov: c.extras.lab.mov, nota: c.extras.lab.nota });
  const uteis = Object.entries(res.existentes).filter(([, a]) => a.util).map(([n]) => n);
  return {
    especie: res.id, versao: "lab-v01", gerador: "labs/criaturas-v01/ferramentas/sintetizar.mjs", data: new Date().toISOString().slice(0, 10),
    estado: { validacaoTecnica: res.falhas.length ? "com ressalvas" : "aprovada", aprovacaoArtistica: "pendente", publicacao: "pendente", integracaoJogo: "não integrado" },
    contexto: res.ctx, limitesValidacao: res.limites, lods: res.lods,
    contagem: { existentes: Object.keys(res.existentes).length, existentesUteis: uteis.length, novos: res.clipes.length, novosNucleo: res.clipes.filter(c => c.origem === "nucleo").length,
      novosEncontro: res.clipes.filter(c => c.origem === "encontro").length, ataques: res.clipes.filter(c => /^lab_atk_/.test(c.nome) && !/_erro$/.test(c.nome)).length,
      funcionais: uteis.length + res.clipes.filter(c => !c.problemas.length).length },
    nucleoCobertoPorExistente: res.cobertos, contextos: res.contextos, existentes: res.existentes, clipes: res.clipes.map(clip), falhas: res.falhas,
  };
}

if (import.meta.url === new URL(process.argv[1], "file:").href || process.argv[1]?.endsWith("sintetizar.mjs")) {
  const resumo = [];
  for (const e of alvo) {
    const t0 = Date.now();
    try {
      const res = sintetizarEspecie(e, { gravar: !opc["sem-gravar"], saida: opc.saida ?? ".tmp" });
      const man = manifesto(res, e);
      const dir = opc.saida === "assets" ? path.join(RAIZ, `assets/models/creatures/${e.id}/lab-v01`) : path.join(LAB, ".tmp", e.id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${e.id}-lab-v01.manifest.json`), JSON.stringify(man, null, 1) + "\n");
      console.log(`${e.id.padEnd(17)} novos ${String(man.contagem.novos).padStart(2)} (atk ${man.contagem.ataques}) úteis ${man.contagem.existentesUteis}/${man.contagem.existentes} funcionais ${man.contagem.funcionais} | ${((Date.now() - t0) / 1000).toFixed(1)} s | ${res.lods.map(l => (l.bytes / 1e6).toFixed(2) + "MB").join(" ")}${res.falhas.length ? "\n   falhas: " + res.falhas.join("; ") : ""}`);
      resumo.push({ id: e.id, ...man.contagem, falhas: res.falhas.length, bytes: res.lods.reduce((s, l) => s + l.bytes, 0) });
    } catch (err) { console.log(e.id, "ERRO", err.stack.split("\n").slice(0, 4).join(" | ")); resumo.push({ id: e.id, erro: err.message }); }
  }
  if (opc.resumo) fs.writeFileSync(path.join(LAB, opc.resumo), JSON.stringify(resumo, null, 1));
}
