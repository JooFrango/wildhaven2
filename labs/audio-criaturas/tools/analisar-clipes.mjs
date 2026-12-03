// Lê os GLBs (somente leitura) e gera manifest/especies/<id>.json com classe e marcadores de cada clipe.
// Uso: node labs/audio-criaturas/tools/analisar-clipes.mjs [especie...]   (rodar na raiz do repositório)
// Marcadores saem do movimento real: pé tocando o chão, asa descendo, mandíbula abrindo/fechando,
// pico de velocidade do golpe, corpo atingindo o ponto mais baixo. Tempos ficam em [0, dur): o quadro
// final de um clipe em loop é o mesmo instante do primeiro, então nunca há marcador duplicado na emenda.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { readGlb, prepareClip, worldMatrices, qAngle, restTRS } from "./gltf.mjs";

const ROOT = process.cwd();
const LAB = "labs/audio-criaturas";
const GAMEPLAY = "game/build-real-v04-2/data/gameplay-provisorio-v04.json";
const FPS = 60;

// ---------------------------------------------------------------- classificação pelo nome do clipe
// [regex, categoria]; a primeira que casar vence. Categoria decide quais detectores rodam.
const RULES = [
  [/^(death|die)$/, "morte"],
  [/^(hurt|hurt_head|hurt_leg|hit_.*)$/, "dor"],
  [/^stagger$/, "dor_passos"],
  [/^fall$/, "queda"],
  [/^get_up$/, "levantar"],
  [/^(exhausted|breathing|charge_windup)$/, "respiracao"],
  [/^(idle|rest|sleep|head_tilt|head_sweep|look_around|scan|scan_head|listen|watch|lookout|freeze|bask|sun_bask|thermoregulate|alert|vigilance|sense_vibrations|perch|hide|crouch|ambush|tongue_out|tongue_in|tongue_flick|nest_guard|herd_guard|grip|balance|tail_balance|defensive_idle|injured_idle|tongue_taste)$/, "silencio"],
  [/^(call|alarm_call|warning_call|alert_call|alarm_bellow|bellow|social_greet)$/, "chamado"],
  [/^(roar)$/, "rugido"],
  [/^(growl|threat|threaten|threat_display|crest_display|social_display|defend|coil_defend|guard_carcass|wing_display)$/, "ameaca"],
  [/^(bite|bite_heavy|bite_turn_[lr]|jaw_snap|venom_bite|ambush_strike|peck_defense)$/, "ataque_mordida"],
  [/^(claw_.*|double_claw|claw_sweep|swipe)$/, "ataque_garra"],
  [/^(sting|tail_sting)$/, "ataque_ferrao"],
  [/^(pincer_grab|pincer_crush|pincer_slam)$/, "ataque_pinca"],
  [/^(pounce|pounce_chain|sickle_kick|kick|hind_kick|headbutt|antler_push|push_defense|horn_sweep|head_toss|charge|short_charge|stomp|tail_sweep|tail_slam|tail_whip|body_slam|grab_start|fin_slap|tail_defense)$/, "ataque_golpe"],
  [/^feint$/, "finta"],
  [/^(grab_hold|drag_prey)$/, "agarrar"],
  [/^grab_release$/, "soltar"],
  [/^silk_wrap$/, "seda"],
  [/^(fly|glide|flap_hard|bank_left|bank_right|short_flight|wing_flap|jump_flap|flap)$/, "voo"],
  [/^(takeoff|land|jump_takeoff|jump_land|leap|jump|hop|bound|dodge_hop)$/, "salto"],
  [/^(swim_sand|swim_fast|glide_shallow|fin_sweep|sand_swim)$/, "areia_nado"],
  [/^(dive|surface|burrow|emerge|breach|sand_dig)$/, "areia_mergulho"],
  [/^(swim)$/, "agua_nado"],
  [/^(wade)$/, "agua_passos"],
  [/^(slither|fast_slither|coil_enter|coil_exit)$/, "rastejo"],
  [/^(drink)$/, "beber"],
  [/^(dig|dig_shallow|scratch)$/, "cavar"],
  [/^(sniff|sniff_ground|sniff_air|scent|inspect|search_lost_prey|social_sniff)$/, "farejar"],
  [/^(graze|browse|eat_fruit|forage|nibble|peck|peck_carrion|tear_meat|tear_flesh|carcass_feed|feed|feed_roots|filter_feed|sift_sediment|scavenge|chew|ruminate|swallow|swallow_whole|pluck_fruit|root_pull|pull_tuber|collect_seed|store_seed|stash_seed|curl_trunk)$/, "comer"],
  [/^(groom|preen|dust_roll|dust_bath|tail_swish|shake|nest|wing_fold|wing_spread|wing_guard|root_nudge|tail_curl)$/, "corpo"],
  [/^(walk|walking|trot|run|gallop|sprint|short_sprint|scurry|scuttle|scuttle_side|prowl|stalk|chase|flee|flee_start|retreat|backstep|backstep_tail|strafe_left|strafe_right|dodge|dodge_left|dodge_right|evade|crawl|limp|juvenile_follow|cub_follow|calf_follow|follow_herd|regroup|approach_carcass|turn_left|turn_right|climb|limp_walk|dash|sidestep_left|sidestep_right)$/, "locomocao"],
];
// passada mais baixa em movimentos furtivos ou lentos
const STEP_GAIN = { stalk: 0.35, prowl: 0.5, crawl: 0.6, turn_left: 0.5, turn_right: 0.5, backstep: 0.7, approach_carcass: 0.6, limp: 0.8, climb: 0.6 };
const LOOP_CATS = new Set(["silencio", "locomocao", "voo", "areia_nado", "agua_nado", "agua_passos", "rastejo", "comer", "farejar", "beber", "cavar", "corpo", "respiracao", "agarrar"]);

function classify(name) {
  const base = name.toLowerCase().replace(/_v4$/, "");
  for (const [re, cat] of RULES) if (re.test(base)) return { base, cat };
  return { base, cat: "desconhecido" };
}

// ---------------------------------------------------------------- utilidades de sinal
/** Cruzamentos de um nível (para baixo ou para cima), com tempo interpolado; circular quando loop. */
function crossings(ys, level, dir, loop) {
  const out = [], n = ys.length;
  for (let k = loop ? 0 : 1; k < n; k++) {
    const a = ys[(k - 1 + n) % n], b = ys[k];
    const hit = dir < 0 ? a > level && b <= level : a < level && b >= level;
    if (hit) { const f = (a - level) / (a - b || 1); out.push(((k - 1 + f + n) % n) / FPS); }
  }
  return out;
}
/** Contatos do pé com histerese: toca ao descer abaixo de 25% da amplitude e só rearma acima de 60%. */
function contacts(y, lo, hi, loop) {
  const n = y.length, th = lo + 0.25 * (hi - lo), rearm = lo + 0.6 * (hi - lo), out = [];
  const k0 = loop ? y.indexOf(hi) : 0; let armed = loop || y[0] > th;
  for (let j = 1; j <= (loop ? n : n - 1); j++) {
    const k = (k0 + j) % n, a = y[(k - 1 + n) % n], b = y[k];
    if (armed && b <= th && a > th) { out.push(((k - 1 + (a - th) / (a - b || 1) + n) % n) / FPS); armed = false; }
    else if (b >= rearm) armed = true;
  }
  return out.sort((p, q) => p - q);
}
const range = a => { let lo = Infinity, hi = -Infinity; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };

// ---------------------------------------------------------------- análise de um GLB
const EXCL_FOOT = /tail|cauda|wing|asa|fin|jaw|head|tongue|beak|antler|horn|ear|crest|chel|pedipalp|palm|spinneret|abdomen|neck|trunk|tusk|rake|mantle|breath|plate|horn|crown/i;

function analyzeModel(file, perfil) {
  const g = readGlb(file), nodes = g.json.nodes;
  const animated = new Set(); for (const a of g.json.animations ?? []) for (const c of a.channels) animated.add(c.target.node);
  const rig = new Set([...(g.json.skins ?? []).flatMap(s => s.joints), ...animated]);
  const parent = new Map(); nodes.forEach((n, i) => (n.children ?? []).forEach(c => parent.set(c, i)));
  const isAnc = (a, d) => { for (let p = parent.get(d); p !== undefined; p = parent.get(p)) if (p === a) return true; return false; };
  const W0 = worldMatrices(g, null), pos = (W, i) => [W[i][12], W[i][13], W[i][14]];
  const rigArr = [...rig];
  const nameOf = i => nodes[i].name ?? "";
  const find = re => rigArr.filter(i => re.test(nameOf(i)));
  const desc = i => rigArr.filter(j => isAnc(i, j)).length;
  const body = rigArr.slice().sort((a, b) => desc(b) - desc(a))[0];
  // eixo vertical: do corpo para a média dos pés nomeados (alguns rigs do laboratório têm Z para cima)
  const up = { c: 1, s: 1 };
  const named = find(/foot|paw|hoof|toe|ankle|tarsus|fetlock|leg.*tip|shank/i);
  let trunk = find(/spine|body|pelvis|hip|torso|thorax|chest|hump/i).filter(i => !named.includes(i));
  if (!trunk.length) trunk = find(/neck|head/i);
  if (named.length && trunk.length) {
    const avg = (L, c) => L.reduce((acc, i) => acc + pos(W0, i)[c], 0) / L.length;
    const d = [0, 1, 2].map(c => avg(named, c) - avg(trunk, c));
    const mx = Math.max(...d.map(Math.abs));
    up.c = Math.abs(d[1]) >= 0.3 * mx ? 1 : d.map(Math.abs).indexOf(mx); up.s = up.c === 1 || d[up.c] < 0 ? 1 : -1; // +Y (padrão glTF), salvo rig deitado; pivôs de nós rígidos não definem o sinal
  }
  const hgt = p => up.s * p[up.c];
  const ys = rigArr.map(i => hgt(pos(W0, i))); const [minY, maxY] = range(ys); const H = Math.max(maxY - minY, 0.05);

  let feet = [];
  if (perfil.pe !== "nenhum") {
    // pés = folhas do rig (sem nó de rig abaixo) mais próximas do chão em repouso
    const leaves = rigArr.filter(i => !EXCL_FOOT.test(nameOf(i)) && !rigArr.some(j => j !== i && isAnc(i, j)));
    const lowY = Math.min(...leaves.map(i => hgt(pos(W0, i))));
    feet = leaves.filter(i => hgt(pos(W0, i)) < lowY + 0.22 * H);
  }
  const wings = perfil.anatomia === "ave" ? find(/wing|asa/i).filter(i => !rigArr.some(j => j !== i && isAnc(i, j) && /wing|asa/i.test(nameOf(j)))) : [];
  const jaw = find(/jaw|mandib|lowerbeak|lower_beak|beak|bico|chelicera/i)[0];
  const head = find(/head|skull|cabeca/i)[0];
  const tailTip = find(/tail.*(tip|end|distal|d$|0?3$)|tail_?c$|axis_00/i)[0] ?? find(/tail|cauda/i).pop();
  const finTip = find(/(fin|wing).*(tip|outer)/i)[0];
  const spineMid = find(/axis_(3\d)|spine|body_mid|mantle_center/i)[0];

  const clips = {};
  for (const anim of g.json.animations ?? []) {
    const { dur, sample } = prepareClip(g, anim);
    let { base, cat } = classify(anim.name);
    if (perfil.anatomia === "nadador_areia" && cat === "locomocao") cat = "areia_nado"; // sem pernas: locomoção é deslize na areia
    const loop = LOOP_CATS.has(cat);
    const n = Math.max(2, Math.round(dur * FPS));
    const P = new Map(), Q = new Map(); // trajetórias de mundo e rotações locais
    const track = [...new Set([...feet, ...wings, jaw, head, tailTip, finTip, spineMid, body, ...rigArr].filter(v => v !== undefined))];
    for (const i of track) P.set(i, []);
    if (jaw !== undefined) Q.set(jaw, []);
    for (let k = 0; k < n; k++) {
      const pose = sample(k / FPS);
      const W = worldMatrices(g, pose);
      for (const i of track) P.get(i).push(pos(W, i));
      if (jaw !== undefined) Q.get(jaw).push(qAngle(pose.get(jaw)?.rotation ?? restTRS(nodes[jaw]).r, restTRS(nodes[jaw]).r));
    }
    const Y = i => P.get(i).map(hgt);
    const M = [];
    const add = (t, som, extra = {}) => M.push({ t: +Math.min(Math.max(t, 0), Math.max(dur - 1 / FPS, 0)).toFixed(3), som, ...extra });

    const steps = (gain = 1, som = "passo") => {
      for (const f of feet) {
        const y = Y(f), [lo, hi] = range(y);
        if (hi - lo < Math.max(0.004, 0.012 * H)) continue; // pé que não levanta: sem passada
        for (const t of contacts(y, lo, hi, loop)) add(t, som, gain !== 1 ? { ganho: gain } : {});
      }
    };
    const cyclic = (i, som, gain = 1) => {
      if (i === undefined) return false;
      const p = P.get(i); const ax = [0, 1, 2].map(c => range(p.map(v => v[c]))).map(([a, b]) => b - a);
      const c = ax.indexOf(Math.max(...ax)); if (ax[c] < 0.05 * H) return false;
      const s = p.map(v => v[c]), [lo, hi] = range(s);
      const ts = crossings(s, (lo + hi) / 2, -1, loop); ts.forEach(t => add(t, som, gain !== 1 ? { ganho: gain } : {}));
      return ts.length > 0;
    };
    const jawOpen = () => { if (jaw === undefined) return []; const a = Q.get(jaw), [, mx] = range(a); return mx < 0.08 ? [] : crossings(a, mx * 0.5, +1, loop); };
    const jawClose = () => { if (jaw === undefined) return []; const a = Q.get(jaw), [, mx] = range(a); return mx < 0.08 ? [] : crossings(a, mx * 0.5, -1, loop); };
    const lowest = i => { if (i === undefined) return []; const y = Y(i), [lo, hi] = range(y); return hi - lo < 0.03 * H ? [] : crossings(y, lo + 0.2 * (hi - lo), -1, loop); };
    const swing = prefer => {
      // pico de velocidade do efetor: o nó preferido, ou o mais rápido fora do corpo
      const speed = i => { const p = P.get(i); return p.map((v, k) => k ? Math.hypot(v[0] - p[k - 1][0], v[1] - p[k - 1][1], v[2] - p[k - 1][2]) * FPS : 0); };
      let best, bs = 0;
      for (const i of (prefer?.length ? prefer : rigArr)) { if (i === body) continue; const s = speed(i), m = Math.max(...s); if (m > bs) { bs = m; best = s; } }
      if (!best || bs < 0.2 * H) return null;
      const kPk = best.indexOf(bs);
      let k0 = kPk; while (k0 > 0 && best[k0 - 1] > 0.6 * bs) k0--;
      let k1 = kPk; while (k1 < best.length - 1 && best[k1 + 1] > 0.4 * bs) k1++;
      return { start: k0 / FPS, end: k1 / FPS };
    };
    const thud = () => { const y = Y(body), [lo, hi] = range(y); if (hi - lo < 0.15 * H) return null; return y.indexOf(lo) / FPS; };
    const voiceAt = () => jawOpen()[0] ?? dur * 0.1;

    let nota;
    switch (cat) {
      case "silencio": nota = "silêncio intencional: repouso/observação"; break;
      case "respiracao": add(dur * 0.05, "respiracao", { ganho: base === "exhausted" ? 1 : 0.6 }); if (base === "exhausted") add(dur * 0.55, "respiracao"); break;
      case "locomocao": steps(STEP_GAIN[base] ?? 1); if (!M.length) nota = /turn_/.test(base) ? "giro no lugar sem pé erguido: silêncio" : "pernas sem elevação neste clipe: sem passada (revisar animação)"; if (base === "search_lost_prey") add(dur * 0.3, "farejar"); break;
      case "agua_passos": steps(1, "passo_agua"); break;
      case "salto": steps(); if (wings.length) wings.forEach(w => crossings(Y(w), (range(Y(w))[0] + range(Y(w))[1]) / 2, -1, false).forEach(t => add(t, "asa"))); { const s = swing(); if (s && /takeoff|leap|jump$|bound/.test(base)) add(s.start, "sopro", { ganho: 0.5 }); } break;
      case "voo": for (const w of wings) { const y = Y(w), [lo, hi] = range(y); if (hi - lo > 0.03 * H) crossings(y, (lo + hi) / 2, -1, loop).forEach(t => add(t, "asa")); } if (!M.length && /glide|bank/.test(base)) add(0, "vento", { ganho: 0.5 }); if (!M.length) { nota = "planeio sem batida detectável"; } break;
      case "areia_nado": if (!cyclic(finTip ?? tailTip ?? body, "areia_deslize")) for (let t = 0; t < dur; t += 0.8) add(t, "areia_deslize"); break;
      case "areia_mergulho": { const s = swing([body, head].filter(v => v !== undefined)); add(s ? s.start : dur * 0.2, "areia_mergulho"); if (base === "breach") { const t = thud(); if (t !== null) add(t, "queda"); } } break;
      case "agua_nado": if (!cyclic(feet[0] ?? tailTip ?? body, "nado")) for (let t = 0; t < dur; t += 0.7) add(t, "nado"); break;
      case "rastejo": if (!cyclic(spineMid ?? tailTip ?? body, "escamas")) for (let t = 0; t < dur; t += 0.9) add(t, "escamas"); break;
      case "beber": { const ts = lowest(head); (ts.length ? ts : [dur * 0.35, dur * 0.7]).forEach(t => add(t, "beber")); } break;
      case "cavar": steps(0.6, "cavar"); if (!M.length) [0.25, 0.6].forEach(f => add(dur * f, "cavar")); break;
      case "farejar": [0.2, 0.55].forEach(f => add(dur * f, "farejar")); steps(0.5); break;
      case "comer": {
        const ts = jawClose(); const src = ts.length ? ts : lowest(head);
        const som = /peck|pluck/.test(base) ? "bicada" : /drink/.test(base) ? "beber" : /root_pull|pull_tuber|dig/.test(base) ? "cavar" : /curl_trunk/.test(base) ? "farfalhar" : "mastigar";
        let last = -1; for (const t of (src.length ? src : [dur * 0.5])) if (t - last > 0.25) { add(t, som); last = t; }
        steps(0.5);
      } break;
      case "corpo": { const s = swing(); add(s ? s.start : dur * 0.3, /dust/.test(base) ? "areia_mergulho" : /wing|preen/.test(base) ? "penas" : "farfalhar", { ganho: 0.6 }); } break;
      case "chamado": add(voiceAt(), "voz_chamado"); break;
      case "ameaca": add(voiceAt(), "voz_ameaca", perfil.pe === "quitina" || base === "defend" ? { ganho: 0.7 } : {}); steps(0.6); break;
      case "rugido": add(voiceAt(), "voz_rugido"); break;
      case "ataque_mordida": case "ataque_garra": case "ataque_ferrao": case "ataque_pinca": case "ataque_golpe": case "finta": {
        const prefer = cat === "ataque_mordida" ? [jaw, head] : cat === "ataque_ferrao" ? [tailTip] : cat === "ataque_pinca" ? find(/chela|pincer|palm|finger/i) : /tail/.test(base) ? [tailTip] : null;
        const s = swing(prefer?.filter(v => v !== undefined));
        const start = s?.start ?? dur * 0.25, end = s?.end ?? dur * 0.45;
        add(start, "sopro", { ganho: perfil.voz === "rugido_grande" ? 1 : 0.8 }); // som do movimento: toca sempre
        if (cat === "ataque_mordida" || cat === "ataque_pinca") { const c = jawClose().find(t => t >= start) ?? end; add(c, "estalo"); if (cat !== "finta") add(c, "impacto", { tipo: cat === "ataque_mordida" ? "mordida" : "pinca", contato: true }); }
        else if (cat !== "finta") add(end, "impacto", { tipo: cat === "ataque_garra" ? "garra" : cat === "ataque_ferrao" ? "ferrao" : "golpe", contato: true });
        if (/charge|stomp|pounce|body_slam/.test(base)) steps(1);
      } break;
      case "agarrar": add(dur * 0.2, "farfalhar"); add(dur * 0.6, "farfalhar", { ganho: 0.7 }); steps(0.5); break;
      case "soltar": { const s = swing(); add(s ? s.start : dur * 0.2, "sopro", { ganho: 0.5 }); } break;
      case "seda": for (let t = dur * 0.15; t < dur * 0.9; t += 0.45) add(t, "seda"); break;
      case "dor": add(voiceAt(), "voz_dor"); break;
      case "dor_passos": add(voiceAt(), "voz_dor", { ganho: 0.6 }); steps(); break;
      case "queda": { const t = thud(); add(t ?? dur * 0.6, "queda"); } break;
      case "levantar": add(dur * 0.15, "farfalhar"); steps(0.7); break;
      case "morte": { add(voiceAt(), "voz_morte"); const t = thud(); add(t ?? dur * 0.7, "queda"); } break;
      default: steps(); nota = "nome não classificado: só passadas detectadas";
    }
    // dedup: mesmo som dentro de 50 ms vira um só (pés simultâneos)
    M.sort((a, b) => a.t - b.t);
    const out = []; for (const m of M) { const p = out.findLast(o => o.som === m.som); if (p && m.t - p.t < 0.05 && !m.contato) continue; out.push(m); }
    const proprio = out.some(m => m.som.startsWith("voz_"));
    clips[anim.name] = { dur: +dur.toFixed(3), categoria: cat, classe: out.length ? (proprio ? "proprio" : "compartilhado") : "silencio", loop, marcadores: out, ...(nota || !out.length ? { nota: nota ?? "nenhum evento detectado no movimento" } : {}) };
  }
  return { clips, bytes: g.bytes, sha256: crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"), altura: +H.toFixed(3), eixoVertical: (up.s < 0 ? "-" : "+") + "XYZ"[up.c], pes: feet.map(nameOf), asas: wings.map(nameOf), mandibula: jaw !== undefined ? nameOf(jaw) : null };
}

function clipNames(file) { return (readGlb(file).json.animations ?? []).map(a => a.name); }

// ---------------------------------------------------------------- principal
const perfis = JSON.parse(fs.readFileSync(path.join(ROOT, LAB, "manifest/perfis.json"), "utf8")).especies;
const gp = JSON.parse(fs.readFileSync(path.join(ROOT, GAMEPLAY), "utf8")).especies;
const only = process.argv.slice(2);
const outDir = path.join(ROOT, LAB, "manifest/especies"); fs.mkdirSync(outDir, { recursive: true });
const indice = [];
for (const [id, perfil] of Object.entries(perfis)) {
  if (only.length && !only.includes(id)) { const f = path.join(outDir, id + ".json"); if (fs.existsSync(f)) indice.push(JSON.parse(fs.readFileSync(f, "utf8")).resumo); continue; }
  const sp = gp[id];
  const lods = sp ? (sp.lods ?? [sp.asset]).filter(Boolean) : [perfil.laboratorio];
  const a = analyzeModel(path.join(ROOT, lods[0]), perfil);
  const names0 = Object.keys(a.clips);
  const lodsIguais = lods.slice(1).every(l => JSON.stringify(clipNames(path.join(ROOT, l))) === JSON.stringify(names0));
  // altura → massa só onde a ficha não tem massa (laboratório); PROVISÓRIO
  const massaKg = sp?.massaKg ?? Math.round(40 * a.altura ** 3);
  const taxa = +Math.min(1.8, Math.max(0.4, (70 / massaKg) ** (1 / 6))).toFixed(3);
  const ganho = +Math.min(1.2, Math.max(0.35, 0.35 + 0.18 * Math.log10(massaKg))).toFixed(3);
  const cls = Object.values(a.clips);
  const resumo = { id, nome: sp?.nome ?? id, origem: sp ? "build-real" : "laboratorio", clipes: cls.length, proprio: cls.filter(c => c.classe === "proprio").length, compartilhado: cls.filter(c => c.classe === "compartilhado").length, silencio: cls.filter(c => c.classe === "silencio").length, marcadores: cls.reduce((s, c) => s + c.marcadores.length, 0), desconhecidos: cls.filter(c => c.categoria === "desconhecido").length };
  const doc = {
    id, nome: resumo.nome, origem: resumo.origem,
    modelo: { lods, lod0: { bytes: a.bytes, sha256: a.sha256 }, lodsMesmosClipes: lodsIguais, alturaRig: a.altura, eixoVertical: a.eixoVertical, pes: a.pes, asas: a.asas, mandibula: a.mandibula },
    perfil: { massaKg, massaEstimada: !sp, anatomia: perfil.anatomia, pe: perfil.pe, voz: perfil.voz, taxa, ganho, justificativa: perfil.justificativa },
    resumo, clipes: a.clips,
  };
  fs.writeFileSync(path.join(outDir, id + ".json"), JSON.stringify(doc, null, 1) + "\n");
  indice.push(resumo);
  console.log(`${id.padEnd(16)} clipes ${String(resumo.clipes).padStart(3)}  próprio ${resumo.proprio}  compart ${resumo.compartilhado}  silêncio ${resumo.silencio}  marc ${resumo.marcadores}  ?${resumo.desconhecidos}  lods=${lodsIguais ? "iguais" : "DIFERENTES"}  pés=${a.pes.length}`);
}
fs.writeFileSync(path.join(ROOT, LAB, "manifest/indice.json"), JSON.stringify({ versao: "audio-criaturas-v01", fonteCatalogo: GAMEPLAY, especies: indice }, null, 1) + "\n");
console.log("total espécies", indice.length, "clipes", indice.reduce((s, r) => s + r.clipes, 0), "marcadores", indice.reduce((s, r) => s + r.marcadores, 0));
