// Spike S1 (ossos auxiliares): mede a deformação com a mesma matemática do runtime (src/montagem/nucleo.js:
// bakeMorphs + adaptarEsqueleto + rebind + LBS de 4 influências; clipes filtrados: só .quaternion e Hips.position × k).
// Uso: node spikes/s1/medir.mjs <saida.json> [variante ...]    (sem variante: todas)
// Também exporta poseHunter() para gerar as malhas das lâminas (poses.mjs).
import * as N from '../../src/montagem/nucleo.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LAB = fileURLToPath(new URL('../../', import.meta.url));
const E = N.ESQUELETO, J = Object.fromEntries(E.map((n, i) => [n, i]));
const base = N.lerGlb(readFileSync(LAB + 'base/base-parametrica_v01_lod0.glb'));
const v05 = N.lerGlb(readFileSync(LAB + '../hunters/assets/hunter-v05/hunter_combat_v05.glb'));
const clipes = N.lerAnimacoes(v05);
const FPS = 30;

export const CORPOS = {
  v05_referencia: null, // malha e pesos do próprio V05 (calibração: modelo aprovado com os mesmos clipes)
  atletico_m: {},
  pesado_m: { corpo_m_pesado: 1 },
  magro_f: { corpo_sexo_feminino: 1, corpo_f_magro: 1 },
  pesado_f: { corpo_sexo_feminino: 1, corpo_f_pesado: 1 },
};
// Anel de cada junta: posições de repouso (vértices de costura de UV contam uma vez) com coordenada axial s (m, ao longo do
// osso C a partir da sua cabeça) dentro da faixa, no lado certo (sinal de x), com peso P + C >= 0,5 e a menos de rmax da polilinha.
// tipo 'poli': distância à polilinha cabeça de P -> cabeça de C -> fim de C; 'linha': distância ao segmento de C.
// (Os laços de corte de regioes.json são serrilhados nesta malha low-poly, por isso a faixa axial.)
export const JUNTAS = [
  { id: 'ombro', P: 'Shoulder', C: 'Arm', faixa: [-0.03, 0.04], rmax: 0.14, tipo: 'poli', limiar: 0.75 },
  { id: 'dobraCotovelo', P: 'Arm', C: 'ForeArm', faixa: [-0.04, 0.04], rmax: 0.10, tipo: 'poli', limiar: 0.70 },
  { id: 'antebracoPertoCotovelo', P: 'Arm', C: 'ForeArm', faixa: [0.03, 0.09], rmax: 0.10, tipo: 'linha', limiar: 0.80 },
  { id: 'punho', P: 'ForeArm', C: 'Hand', faixa: [-0.03, 0.03], rmax: 0.08, tipo: 'poli', limiar: null },
  { id: 'joelho', P: 'UpLeg', C: 'Leg', faixa: [-0.06, 0.06], rmax: 0.12, tipo: 'poli', limiar: 0.65 },
  { id: 'quadril', P: 'Hips', C: 'UpLeg', faixa: [-0.06, 0.04], rmax: 0.18, tipo: 'poli', limiar: null },
];
const LIMIAR_TORCAO = 15;
const FILHO = { Shoulder: 'Arm', Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' };
const LOCOMOCAO = ['Walking', 'Running', 'hunter_walk', 'hunter_jog', 'hunter_run', 'combat_step_forward', 'combat_step_back', 'combat_step_left', 'combat_step_right'];
const LADOS = ['Left', 'Right'];
const osso = (lado, b) => (b === 'Hips' ? 'Hips' : lado + b);

// ------------------------------------------------------------------ matemática
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const pos = (m) => [m[12], m[13], m[14]];
const pt = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
function slerp(a, b, u) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
  if (d < 0) { d = -d; s = -1; }
  let k0 = 1 - u, k1 = u * s;
  if (d < 0.9995) { const th = Math.acos(d), sn = Math.sin(th); k0 = Math.sin((1 - u) * th) / sn; k1 = s * Math.sin(u * th) / sn; }
  const q = [0, 1, 2, 3].map((i) => k0 * a[i] + k1 * b[i]), m = Math.hypot(...q);
  return q.map((x) => x / m);
}
/** Torção (graus) do delta local q_bind⁻¹·q_pose em torno do eixo Y do osso (eixo do osso no glTF exportado pelo Blender). */
export function torcaoY(qPose, qBind) {
  const d = qmul(qinv(qBind), qPose);
  let th = 2 * Math.atan2(d[1], d[3]) * 180 / Math.PI;
  if (th > 180) th -= 360; if (th < -180) th += 360;
  return th;
}
function distSeg(p, a, b) {
  const ab = sub(b, a), u = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
  return Math.hypot(p[0] - a[0] - u * ab[0], p[1] - a[1] - u * ab[1], p[2] - a[2] - u * ab[2]);
}
const p3 = (a, v) => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]];

// ------------------------------------------------------------------ clipes (filtro do runtime)
function amostrar(tr, t, n) {
  const T = tr.times, V = tr.values;
  let i = 0;
  while (i < T.length - 1 && T[i + 1] <= t) i++;
  const a = Array.from(V.slice(i * n, i * n + n));
  if (i >= T.length - 1 || tr.interpolacao === 'STEP' || t <= T[0]) return a;
  const b = Array.from(V.slice((i + 1) * n, (i + 2) * n)), u = (t - T[i]) / (T[i + 1] - T[i]);
  return n === 4 ? slerp(a, b, u) : a.map((x, c) => x + u * (b[c] - x));
}
export const filtrados = clipes.map((c) => ({ name: c.name,
  tracks: c.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'Hips.position'),
  dur: Math.max(...c.tracks.map((t) => t.times[t.times.length - 1])) }));
const quadros = [];
for (const c of filtrados) for (let f = 0; f <= Math.round(c.dur * FPS); f++) quadros.push({ clipe: c, t: Math.min(f / FPS, c.dur) });

// ------------------------------------------------------------------ auxiliares (helpers)
// Cada auxiliar tem bind igual ao do osso C (mesma matriz de mundo), logo ibm_aux = ibm_C e o rebind não muda.
// 'meia': filho de P, rotação local = slerp(r_bind_C, r_pose_C, 0,5)  (meia dobra; o runtime faria 1 slerp por quadro)
// 'torcao': filho de C, rotação local = Ry(-alfa·θ), θ = torcaoY(r_pose_C, r_bind_C)  (desfaz parte da torção perto da junta)
export const VARIANTES = {
  base: { auxiliares: [] },
  pesos: { suavizar: 4, auxiliares: [] },
  pesosOmbro: { suavizar: 4, so: ['ombro'], auxiliares: [] },
  pesosAxiais: { axial: { ForeArm: 0.03, Leg: 0.04 }, auxiliares: [] },
  pesosAxiais5: { axial: { ForeArm: 0.05, Leg: 0.05 }, auxiliares: [] },
  pesosAxiais7: { axial: { ForeArm: 0.07, Leg: 0.06 }, auxiliares: [] },
  torcaoAntebraco2: { auxiliares: [['torcao', 'ForeArm', 0.5]] },
  torcaoAntebraco2a75: { auxiliares: [['torcao', 'ForeArm', 0.75]] },
  meiaDobra4: { auxiliares: [['meia', 'ForeArm'], ['meia', 'Leg']] },
  torcao4: { auxiliares: [['torcao', 'ForeArm', 0.5], ['torcao', 'Arm', 0.5]] },
  misto4: { auxiliares: [['meia', 'ForeArm'], ['torcao', 'ForeArm', 0.5]] },
  misto4a75: { auxiliares: [['meia', 'ForeArm'], ['torcao', 'ForeArm', 0.75]] },
  axialTorcao2: { axial: { ForeArm: 0.03, Leg: 0.04 }, auxiliares: [['torcao', 'ForeArm', 0.75]] },
  axialMisto4: { axial: { ForeArm: 0.03, Leg: 0.04 }, auxiliares: [['meia', 'ForeArm'], ['torcao', 'ForeArm', 0.75]] },
};
function definirAux(cfg) {
  const aux = [];
  for (const lado of LADOS) for (const [tipo, c, alfa] of cfg.auxiliares) {
    const C = lado + c, P = E[base.bind.pais[J[C]]];
    aux.push({ nome: `${C}${tipo === 'meia' ? 'Meia' : 'Twist'}`, tipo, C, P, alfa, id: E.length + aux.length });
  }
  return aux;
}
// Pesos dos auxiliares (procedurais, a partir dos pesos de 19 ossos):
//  meia: m = 2·min(wP, wC) vai para o auxiliar; o excedente fica no osso dominante (P -> aux -> C por partes).
//  torcao: o auxiliar recebe a fração (1 - u) do peso de C, u = s / comprimento de C (0 na junta, 1 no fim do osso).
function pesosAux(H, aux) {
  const n = H.geom.n, si = H.geom.skinIndex, sw = H.geom.skinWeight, W = [];
  for (let v = 0; v < n; v++) { const m = new Map(); for (let k = 0; k < 4; k++) if (sw[v * 4 + k]) m.set(si[v * 4 + k], (m.get(si[v * 4 + k]) || 0) + sw[v * 4 + k]); W.push(m); }
  for (const a of aux) {
    const jc = J[a.C], jp = J[a.P], Wb = H.esq.novo, cab = pos(Wb[jc]);
    const fim = pos(Wb[J[filhoDe(a.C)]]);
    const L = Math.hypot(...sub(fim, cab)), u = nrm(sub(fim, cab));
    for (let v = 0; v < n; v++) {
      const m = W[v], wc = m.get(jc) || 0;
      if (!wc) continue;
      if (a.tipo === 'meia') {
        const wp = m.get(jp) || 0, mm = 2 * Math.min(wp, wc);
        if (!mm) continue;
        m.set(a.id, (m.get(a.id) || 0) + mm);
        if (wp > wc) { m.set(jp, wp - wc); m.delete(jc); } else { m.set(jc, wc - wp); m.delete(jp); }
      } else {
        const s = dot(sub(p3(H.rest, v), cab), u) / L, f = Math.max(0, Math.min(1, 1 - s));
        if (!f) continue;
        m.set(a.id, (m.get(a.id) || 0) + wc * f); m.set(jc, wc * (1 - f));
      }
    }
  }
  return limitar(W, n);
}
const filhoDe = (C) => C.replace(/(Arm|ForeArm|UpLeg|Leg|Shoulder)$/, (b) => FILHO[b]);
function limitar(W, n) {
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const top = [...W[v].entries()].filter(([, w]) => w >= 0.01).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4);
    const s = top.reduce((a, [, w]) => a + w, 0);
    top.forEach(([j, w], k) => { si[v * 4 + k] = j; sw[v * 4 + k] = w / s; });
  }
  return { si, sw };
}
// (a) ajuste de pesos sem ossos novos: suavização laplaciana da partição P/C só nos vértices das faixas, mantendo P+C.
function vizinhos(g) {
  const viz = Array.from({ length: g.n }, () => new Set()), ix = g.index;
  for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { viz[ix[i + k]].add(ix[i + (k + 1) % 3]); viz[ix[i + k]].add(ix[i + (k + 2) % 3]); }
  const chave = new Map(); // costuras de UV: mesma posição de repouso = mesmo ponto
  for (let v = 0; v < g.n; v++) { const k = [0, 1, 2].map((c) => Math.round(g.position[v * 3 + c] * 1e5)).join(); (chave.get(k) || chave.set(k, []).get(k)).push(v); }
  for (const gr of chave.values()) for (const a of gr) for (const b of gr) if (a !== b) for (const x of viz[b]) viz[a].add(x);
  return viz.map((s) => [...s]);
}
function suavizarPesos(H, fx, it) {
  const g = H.geom, n = g.n, viz = vizinhos(g), W = [];
  for (let v = 0; v < n; v++) { const m = new Map(); for (let k = 0; k < 4; k++) if (g.skinWeight[v * 4 + k]) m.set(g.skinIndex[v * 4 + k], g.skinWeight[v * 4 + k]); W.push(m); }
  for (const { P, C, vs } of fx) {
    const jp = J[P], jc = J[C], alvo = new Set(vs);
    let fr = W.map((m) => { const s = (m.get(jp) || 0) + (m.get(jc) || 0); return s > 0 ? (m.get(jc) || 0) / s : null; });
    for (let i = 0; i < it; i++) fr = fr.map((f, v) => {
      if (!alvo.has(v) || f === null) return f;
      const ns = viz[v].map((u) => fr[u]).filter((x) => x !== null);
      return (f + ns.reduce((a, b) => a + b, 0)) / (1 + ns.length);
    });
    for (const v of alvo) { const m = W[v], s = (m.get(jp) || 0) + (m.get(jc) || 0); m.set(jp, s * (1 - fr[v])); m.set(jc, s * fr[v]); }
  }
  return limitar(W, n);
}

// (a') pesos axiais: na junta P/C, a partição C/(P+C) vira smoothstep(-h, h, s) (s = posição axial ao longo de C):
// faixa de mistura estreita e centrada na junta, mantendo P + C.
function pesosAxiais(H, axial) {
  const g = H.geom, n = g.n, W = [];
  for (let v = 0; v < n; v++) { const m = new Map(); for (let k = 0; k < 4; k++) if (g.skinWeight[v * 4 + k]) m.set(g.skinIndex[v * 4 + k], g.skinWeight[v * 4 + k]); W.push(m); }
  for (const lado of LADOS) for (const [c, h] of Object.entries(axial)) {
    const C = lado + c, jc = J[C], jp = H.bind.pais[jc], cab = pos(H.esq.novo[jc]), u = nrm(sub(pos(H.esq.novo[J[filhoDe(C)]]), cab));
    for (let v = 0; v < n; v++) {
      const m = W[v], wsum = (m.get(jp) || 0) + (m.get(jc) || 0);
      if (!m.has(jc) || !wsum) continue;
      const x = Math.max(0, Math.min(1, (dot(sub(p3(H.rest, v), cab), u) + h) / (2 * h))), f = x * x * (3 - 2 * x);
      m.set(jp, wsum * (1 - f)); m.set(jc, wsum * f);
    }
  }
  return limitar(W, n);
}

// ------------------------------------------------------------------ Hunter, pose e skin
export function hunter(nomeCorpo, variante = 'base') {
  const pesos = CORPOS[nomeCorpo];
  const src = pesos === null ? v05 : base, g0 = src.primitivas[0];
  const esq = N.adaptarEsqueleto(src.bind, src.jointDeltas, pesos || {}, { natural: {} });
  const H = { nome: nomeCorpo, esq, bind: src.bind, geom: { ...g0 }, aux: [] };
  H.rest = N.rebind(H.geom, esq.antigo, esq.novo, N.bakeMorphs(g0, pesos || {}));
  H.fx = faixas(H); // vértices escolhidos com os pesos originais; os mesmos em todas as variantes
  const cfg = VARIANTES[variante];
  if (cfg.suavizar) { const { si, sw } = suavizarPesos(H, H.fx.filter((f) => !cfg.so || cfg.so.includes(f.id)), cfg.suavizar); H.geom = { ...H.geom, skinIndex: si, skinWeight: sw }; }
  if (cfg.axial) { const { si, sw } = pesosAxiais(H, cfg.axial); H.geom = { ...H.geom, skinIndex: si, skinWeight: sw }; }
  H.aux = definirAux(cfg);
  if (H.aux.length) { const { si, sw } = pesosAux(H, H.aux); H.geom = { ...H.geom, skinIndex: si, skinWeight: sw }; }
  return H;
}
export function pose(H, q) {
  const r = H.esq.local.r.map((x) => Array.from(x)), t = H.esq.local.t.map((x) => Float64Array.from(x));
  for (const tr of q.clipe.tracks) {
    const [o, canal] = tr.name.split('.');
    if (!(o in J)) continue;
    if (canal === 'quaternion') r[J[o]] = amostrar(tr, q.t, 4);
    else t[J.Hips] = Float64Array.from(amostrar(tr, q.t, 3).map((x) => x * H.esq.k));
  }
  const W = N.mundo({ pais: H.bind.pais, r }, t, H.esq.local.s);
  for (const a of H.aux) { // drivers dos auxiliares
    const jc = J[a.C], rb = Array.from(H.bind.r[jc]);
    if (a.tipo === 'meia') W[a.id] = N.mul(W[J[a.P]], N.compor(t[jc], slerp(rb, r[jc], 0.5), H.esq.local.s[jc]));
    else { const th = -a.alfa * torcaoY(r[jc], rb) * Math.PI / 360; W[a.id] = N.mul(W[jc], N.compor([0, 0, 0], [0, Math.sin(th), 0, Math.cos(th)], [1, 1, 1])); }
  }
  return { r, W };
}
export function skin(H, W) {
  const M = W.map((m, j) => N.mul(m, H.esq.ibm[j < E.length ? j : J[H.aux.find((a) => a.id === j).C]]));
  const p = H.rest, si = H.geom.skinIndex, sw = H.geom.skinWeight, out = new Float64Array(p.length);
  for (let v = 0; v < p.length / 3; v++) {
    const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
    for (let k = 0; k < 4; k++) {
      const w = sw[v * 4 + k];
      if (!w) continue;
      const m = M[si[v * 4 + k]];
      out[v * 3] += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      out[v * 3 + 1] += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      out[v * 3 + 2] += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
  }
  return out;
}
export const quadro = (clipe, t) => ({ clipe: filtrados.find((c) => c.name === clipe), t });

// ------------------------------------------------------------------ métricas
function polilinha(W, P, C) {
  const F = FILHO[C.replace(/^(Left|Right)/, '')];
  const fim = F ? pos(W[J[C.replace(/(Arm|ForeArm|UpLeg|Leg|Shoulder)$/, F)]]) : pt(W[J[C]], 0, 0.08, 0);
  return [pos(W[J[P]]), pos(W[J[C]]), fim];
}
const chaveP = (P, v) => [0, 1, 2].map((c) => Math.round(P[v * 3 + c] * 1e4)).join();
function faixas(H) {
  const W = H.esq.novo, out = [], g = H.geom;
  for (const lado of LADOS) for (const ju of JUNTAS) {
    const P = osso(lado, ju.P), C = osso(lado, ju.C), [a, b, c] = polilinha(W, P, C), u = nrm(sub(c, b)), sx = Math.sign(b[0]), vs = [], visto = new Set();
    for (let v = 0; v < g.n; v++) {
      const p = p3(H.rest, v), s = dot(sub(p, b), u), k = chaveP(g.position, v);
      if (s < ju.faixa[0] || s > ju.faixa[1] || p[0] * sx <= 0 || visto.has(k)) continue;
      let w = 0;
      for (let q = 0; q < 4; q++) { const j = g.skinIndex[v * 4 + q]; if (j === J[P] || j === J[C]) w += g.skinWeight[v * 4 + q]; }
      if (w >= 0.5 && Math.min(distSeg(p, a, b), distSeg(p, b, c)) < ju.rmax) { vs.push(v); visto.add(k); }
    }
    out.push({ ...ju, lado, P, C, vs });
  }
  return out;
}
function distJunta(p, [a, b, c], tipo) { return tipo === 'linha' ? distSeg(p, b, c) : Math.min(distSeg(p, a, b), distSeg(p, b, c)); }
function razao(Wp, posed, H, f) {
  const lp = polilinha(Wp, f.P, f.C), lr = polilinha(H.esq.novo, f.P, f.C);
  let sp = 0, sr = 0;
  for (const v of f.vs) { sp += distJunta(p3(posed, v), lp, f.tipo); sr += distJunta(p3(H.rest, v), lr, f.tipo); }
  const d1 = nrm(sub(lp[1], lp[0])), d2 = nrm(sub(lp[2], lp[1]));
  return { r: sp / sr, dobra: Math.acos(Math.max(-1, Math.min(1, dot(d1, d2)))) * 180 / Math.PI };
}
// Torção da superfície no anel do antebraço perto do cotovelo, em relação ao braço:
// θ_C (torção do antebraço em relação ao bind) + média circular da variação do ângulo dos vértices do anel em torno do eixo Y
// do antebraço, medidos no referencial do antebraço (pose) contra o repouso. Vértice 100% no antebraço -> θ; 100% no braço -> ~0.
function torcaoSuperficie(Wp, r, posed, H, f) {
  const jc = J[f.C], iP = N.inv(Wp[jc]), iR = N.inv(H.esq.novo[jc]);
  let sx = 0, sy = 0;
  for (const v of f.vs) {
    const a = pt(iP, ...p3(posed, v)), b = pt(iR, ...p3(H.rest, v));
    const d = Math.atan2(a[0], a[2]) - Math.atan2(b[0], b[2]);
    sx += Math.cos(d); sy += Math.sin(d);
  }
  let th = torcaoY(r[jc], Array.from(H.bind.r[jc])) + Math.atan2(sy, sx) * 180 / Math.PI;
  if (th > 180) th -= 360; if (th < -180) th += 360;
  return th;
}
const pct = (xs, f) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(f * (s.length - 1))]; };
export function medir(H) {
  const res = H.fx.map((f) => ({ id: f.id, lado: f.lado, nVert: f.vs.length, rs: [], min: Infinity }));
  const tor = LADOS.map((lado) => ({ lado, f: H.fx.find((f) => f.lado === lado && f.id === 'antebracoPertoCotovelo'), vals: [], max: 0 }));
  const torClip = Object.fromEntries(LADOS.flatMap((l) => ['Arm', 'ForeArm', 'Hand'].map((b) => [l + b, []])));
  for (const q of quadros) {
    const { r, W } = pose(H, q), posed = skin(H, W), qn = `${q.clipe.name}@${q.t.toFixed(3)}`;
    H.fx.forEach((f, i) => { const m = razao(W, posed, H, f), o = res[i]; o.rs.push(m.r); if (m.r < o.min) Object.assign(o, { min: m.r, quadro: qn, dobra: m.dobra }); });
    for (const T of tor) { const th = Math.abs(torcaoSuperficie(W, r, posed, H, T.f)); T.vals.push(th); if (th > T.max) Object.assign(T, { max: th, quadro: qn }); }
    for (const b in torClip) torClip[b].push(Math.abs(torcaoY(r[J[b]], Array.from(H.bind.r[J[b]]))));
  }
  const juntas = res.map(({ rs, ...o }) => {
    const lim = JUNTAS.find((j) => j.id === o.id).limiar;
    return { ...o, min: +o.min.toFixed(3), p01: +pct(rs, 0.01).toFixed(3), p05: +pct(rs, 0.05).toFixed(3), dobra: +o.dobra.toFixed(1),
      limiar: lim, fracaoAbaixo: lim === null ? null : +(rs.filter((x) => x < lim).length / rs.length).toFixed(4), passaMin: lim === null ? null : o.min >= lim, passaP01: lim === null ? null : pct(rs, 0.01) >= lim };
  });
  const torcao = Object.fromEntries(tor.map((T) => [T.lado, { maxGraus: +T.max.toFixed(1), p99: +pct(T.vals, 0.99).toFixed(1), p95: +pct(T.vals, 0.95).toFixed(1),
    quadro: T.quadro, limiar: LIMIAR_TORCAO, fracaoAcima: +(T.vals.filter((x) => x > LIMIAR_TORCAO).length / T.vals.length).toFixed(4), passaMax: T.max <= LIMIAR_TORCAO, passaP99: pct(T.vals, 0.99) <= LIMIAR_TORCAO }]));
  const torcaoClipes = Object.fromEntries(Object.entries(torClip).map(([b, xs]) => [b, { max: +Math.max(...xs).toFixed(1), p95: +pct(xs, 0.95).toFixed(1) }]));
  return { juntas, torcaoSuperficie: torcao, torcaoNosClipes: torcaoClipes };
}
// Escorregamento do pé (cm): os clipes são no lugar e o jogo move a entidade na velocidade do V05. Janelas de contato tiradas
// do esqueleto do V05 (junta do pé até 2 cm acima do seu mínimo no clipe); em cada janela, deslocamento horizontal do pé desde o
// início da janela no Hunter menos o mesmo deslocamento no V05; vale o maior módulo por clipe (os dois pés).
// Os auxiliares não mexem nas juntas, então esta medida só depende do corpo (deltas de juntas e Hips × k).
export function escorregamento(H, Href) {
  const out = {};
  for (const nome of LOCOMOCAO) {
    const c = filtrados.find((x) => x.name === nome), nf = Math.round(c.dur * 60);
    let max = 0;
    for (const pe of ['LeftFoot', 'RightFoot']) {
      const tr = (X) => Array.from({ length: nf + 1 }, (_, f) => pos(pose(X, { clipe: c, t: Math.min(f / 60, c.dur) }).W[J[pe]]));
      const ph = tr(H), pr = tr(Href), ymin = Math.min(...pr.map((p) => p[1]));
      let i0 = -1;
      for (let i = 0; i <= nf; i++) {
        if (pr[i][1] > ymin + 0.02) { i0 = -1; continue; }
        if (i0 < 0) i0 = i;
        max = Math.max(max, Math.hypot(ph[i][0] - ph[i0][0] - (pr[i][0] - pr[i0][0]), ph[i][2] - ph[i0][2] - (pr[i][2] - pr[i0][2])));
      }
    }
    out[nome] = +(max * 100).toFixed(2);
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const saida = process.argv[2], vars = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(VARIANTES);
  const r = { quadros: quadros.length, fps: FPS, clipes: filtrados.length, variantes: {} };
  for (const vn of vars) {
    r.variantes[vn] = {};
    for (const cn of Object.keys(CORPOS)) {
      if (cn === 'v05_referencia' && vn !== 'base') continue;
      const t0 = performance.now(), H = hunter(cn, vn), m = medir(H);
      if (vn === 'base') m.peEscorregamentoExtraCm = escorregamento(H, hunter('v05_referencia'));
      r.variantes[vn][cn] = m;
      const pior = (id) => Math.min(...m.juntas.filter((j) => j.id === id).map((j) => j.min));
      const p01 = (id) => Math.min(...m.juntas.filter((j) => j.id === id).map((j) => j.p01));
      console.log(vn.padEnd(11), cn.padEnd(15), JUNTAS.map((j) => `${j.id.slice(0, 10)}=${pior(j.id).toFixed(2)}/${p01(j.id).toFixed(2)}`).join(' '),
        'abaixo%=' + JUNTAS.filter((j) => j.limiar).map((j) => (100 * Math.max(...m.juntas.filter((x) => x.id === j.id).map((x) => x.fracaoAbaixo))).toFixed(1)).join(','),
        'torc=' + LADOS.map((l) => m.torcaoSuperficie[l].maxGraus + '/' + m.torcaoSuperficie[l].p99 + '/' + (100 * m.torcaoSuperficie[l].fracaoAcima).toFixed(1) + '%').join(','), `${((performance.now() - t0) / 1000).toFixed(1)}s`);
    }
  }
  for (const [cn, c] of Object.entries(r.variantes.base || {})) console.log('pé extra cm', cn, JSON.stringify(c.peEscorregamentoExtraCm));
  writeFileSync(saida, JSON.stringify(r, null, 2));
}
