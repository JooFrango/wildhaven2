// Esboços conceituais das armas do arsenal dos Hunters — geometria facetada procedural.
// NÃO são modelos de produção: servem para silhueta, escala, paleta, pontos de fixação e conflitos.
// Referencial comum (o mesmo da espada PvP12 embutida no Hunter PvE v01):
//   origem = centro da empunhadura principal, +Z = direção da ponta / do disparo, X = largura (fio), Y = espessura.
// Escudo: face para +Z, alto em +Y. Arco: eixo longo em Z, frente (alvo) em +X.
import * as THREE from "three";

export const PAL = [];
const mats = {};
export function C(nome, hex, o = {}) {
  const k = nome + hex;
  if (!mats[k]) {
    mats[k] = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: o.r ?? 0.82, metalness: o.m ?? 0, flatShading: true, side: THREE.DoubleSide });
    if (!PAL.find(p => p.hex === hex)) PAL.push({ nome, hex });
  }
  return mats[k];
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(g, m) { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; return me; }
function tris(pos, m) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return mesh(g, m); }
export function loft(rings, m, caps = true) {
  const pos = [], P = v => pos.push(v.x, v.y, v.z), n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) { const a = rings[i], b = rings[i + 1]; for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; P(a[k]); P(b[k]); P(b[k2]); P(a[k]); P(b[k2]); P(a[k2]); } }
  if (caps) for (const r of [rings[0], rings[rings.length - 1]]) { const c = V(0, 0, 0); r.forEach(v => c.add(v)); c.multiplyScalar(1 / n); for (let k = 0; k < n; k++) { P(c); P(r[k]); P(r[(k + 1) % n]); } }
  return tris(pos, m);
}
// lâmina de um fio: [z, xDorso, xFio, espessura, xAresta?]
const ring5 = ([z, xL, xR, t, xm]) => { xm = xm ?? xL * 0.4 + xR * 0.6; return [V(xL, t / 2, z), V(xm, t / 2, z), V(xR, 0, z), V(xm, -t / 2, z), V(xL, -t / 2, z)]; };
// lâmina de dois fios (losango)
const ring4 = ([z, xL, xR, t]) => { const xm = (xL + xR) / 2; return [V(xL, 0, z), V(xm, t / 2, z), V(xR, 0, z), V(xm, -t / 2, z)]; };
export function slab(pts, t, m, bevel = 0) { // contorno [[x,z]] no plano XZ, espessura em Y
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -t / 2); g.rotateX(Math.PI / 2); return mesh(g, m);
}
export function slabXY(pts, t, m, bevel = 0) { // contorno [[x,y]] no plano XY, espessura em Z
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -t / 2); return mesh(g, m);
}
export function rod(r0, r1, z0, z1, m, seg = 6) { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg); g.translate(0, (z0 + z1) / 2, 0); g.rotateX(Math.PI / 2); return mesh(g, m); }
export function between(a, b, r0, r1, m, seg = 5) {
  const d = b.clone().sub(a), L = d.length(); const g = new THREE.CylinderGeometry(r1, r0, L, seg); g.translate(0, L / 2, 0);
  const me = mesh(g, m); me.position.copy(a); me.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return me;
}
export function tube(pts, rad, m, seg = 5, up = V(0, 1, 0)) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    const t = (i === 0 ? pts[1].clone().sub(pts[0]) : i === pts.length - 1 ? pts[i].clone().sub(pts[i - 1]) : pts[i + 1].clone().sub(pts[i - 1])).normalize();
    let n = up.clone().sub(t.clone().multiplyScalar(up.dot(t))); if (n.lengthSq() < 1e-6) n = V(1, 0, 0); n.normalize();
    const b = t.clone().cross(n).normalize(); const [ra, rb] = Array.isArray(rad[i]) ? rad[i] : [rad[i], rad[i]];
    const ring = []; for (let k = 0; k < seg; k++) { const a = (k / seg) * Math.PI * 2; ring.push(pts[i].clone().addScaledVector(n, Math.cos(a) * ra).addScaledVector(b, Math.sin(a) * rb)); }
    rings.push(ring);
  }
  return loft(rings, m);
}
export const box = (sx, sy, sz, m, x = 0, y = 0, z = 0) => { const me = mesh(new THREE.BoxGeometry(sx, sy, sz), m); me.position.set(x, y, z); return me; };
const G = (...c) => { const g = new THREE.Group(); c.forEach(o => g.add(o)); return g; };

// ======================================================================= 1. Espadão de Placas do Raizauro
export function espadao() {
  const couro = C("Pele de Raizauro (empunhadura)", "#7f7b57"), tira = C("Tira escura", "#463b2a"), boch = C("Faixa ocre (bochecha)", "#b16c48");
  const placaA = C("Placa dorsal (lâmina)", "#dbb77c"), placaB = C("Placa dorsal, face gasta", "#c4a775");
  const esp = C("Espinho dorsal", "#3a3124"), espC = C("Espinho dorsal claro", "#97815e"), nucleo = C("Núcleo de ferro", "#5b5850", { m: 0.35, r: 0.55 }), bico = C("Bico córneo (pomo)", "#c8b087"), bicoE = C("Bico, ponta", "#a08b68");
  const g = new THREE.Group(); g.name = "espadao_raizauro";
  g.add(rod(0.019, 0.019, -0.30, 0.06, couro, 7));
  for (const z of [-0.27, -0.17, -0.07, 0.02]) g.add(rod(0.0215, 0.0215, z, z + 0.014, tira, 7));
  g.add(rod(0.022, 0.022, -0.125, -0.105, boch, 7));
  g.add(tube([V(0, 0, -0.29), V(0.004, 0, -0.335), V(0.018, 0, -0.378), V(0.042, 0, -0.402), V(0.064, 0, -0.392)], [0.033, 0.035, 0.027, 0.015, 0.002], bico, 6));
  g.add(tube([V(0.042, 0, -0.402), V(0.064, 0, -0.392)], [0.015, 0.002], bicoE, 6));
  // guarda: placas de ombro
  g.add(box(0.09, 0.06, 0.07, nucleo, 0, 0, 0.09));
  for (const s of [-1, 1]) {
    g.add(slab([[0.035 * s, 0.055], [0.205 * s, 0.03], [0.195 * s, 0.10], [0.03 * s, 0.135]], 0.05, placaA, 0.006));
    g.add(between(V(0.185 * s, 0, 0.095), V(0.235 * s, 0, 0.215), 0.02, 0.001, esp, 4));
  }
  // núcleo do dorso
  g.add(loft([[0.10, -0.078, -0.046, 0.032, -0.062], [1.00, -0.072, -0.046, 0.026, -0.060], [1.06, -0.05, -0.035, 0.012, -0.045]].map(ring5), nucleo));
  // lâmina: quatro placas sobrepostas (base espessa cobre a ponta fina da anterior)
  const ed = z => 0.070 + 0.018 * Math.min(1, (z - 0.12) / 0.75);
  const segs = [[0.12, 0.42], [0.37, 0.66], [0.61, 0.90], [0.85, 1.10]];
  segs.forEach(([z0, z1], i) => {
    const m = i % 2 ? placaB : placaA, last = i === segs.length - 1;
    const st = last ? [[z0, -0.052, ed(z0), 0.030], [0.93, -0.052, ed(0.93), 0.024], [1.03, -0.045, 0.04, 0.014], [1.10, -0.03, -0.02, 0.004]]
      : [[z0, -0.052, ed(z0), 0.030], [z1, -0.052, ed(z1), 0.016]];
    g.add(loft(st.map(ring5), m));
  });
  // espinhos dorsais no dorso (serra para rasgar couro e placas)
  [0.16, 0.30, 0.44, 0.58, 0.72, 0.86].forEach((z, i) => g.add(slab([[-0.07, z], [-0.145, z + 0.045], [-0.07, z + 0.085]], 0.016, i % 2 ? espC : esp)));
  return { arma: g, comprimento: 1.50 };
}

// ======================================================================= 2. Katana da Garra-Foice do Varrisco
export function katana() {
  const tsukaA = C("Couro listrado de Varrisco (tsuka)", "#af6e39"), tsukaB = C("Listra escura", "#433631"), crA = C("Penas da crista (tsuba)", "#9a502b"), crB = C("Crista, base", "#6f3724");
  const tsuba = C("Tsuba de couro curtido", "#543526"), aco = C("Aço", "#a9adb0", { m: 0.55, r: 0.35 }), garM = C("Garra-foice, base", "#796551"), garE = C("Garra-foice, ponta", "#36241f"), habaki = C("Amarração", "#433631");
  const g = new THREE.Group(); g.name = "katana_varrisco";
  for (let i = 0; i < 10; i++) g.add(rod(0.0175, 0.0175, -0.27 + i * 0.026, -0.27 + (i + 1) * 0.026, i % 2 ? tsukaB : tsukaA, 7));
  g.add(rod(0.019, 0.017, -0.288, -0.27, tsukaB, 7));
  g.add(rod(0.046, 0.046, -0.009, 0.0, tsuba, 9));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; g.add(between(V(Math.cos(a) * 0.036, Math.sin(a) * 0.036, -0.004), V(Math.cos(a) * 0.082, Math.sin(a) * 0.082, 0.028), 0.0075, 0.0005, i % 2 ? crB : crA, 4)); }
  g.add(box(0.036, 0.012, 0.03, habaki, -0.002, 0, 0.015));
  const xs = z => -0.045 * Math.pow(Math.max(0, z - 0.02) / 0.70, 2), w = z => 0.032 - 0.006 * (z - 0.02) / 0.55;
  const st = []; for (let z = 0.02; z <= 0.561; z += 0.054) st.push([z, xs(z), xs(z) + w(z), 0.0075 - 0.002 * (z / 0.56)]);
  g.add(loft(st.map(ring5), aco));
  const xc = z => xs(z) - 0.022 * Math.pow(Math.max(0, z - 0.56) / 0.16, 2);
  const cl = [[0.545, 0.032, 0.014], [0.60, 0.030, 0.013], [0.64, 0.024, 0.011]], cl2 = [[0.64, 0.024, 0.011], [0.68, 0.016, 0.008], [0.705, 0.009, 0.005], [0.725, 0.001, 0.002]];
  g.add(loft(cl.map(([z, ww, t]) => ring5([z, xc(z), xc(z) + ww, t])), garM));
  g.add(loft(cl2.map(([z, ww, t]) => ring5([z, xc(z), xc(z) + ww, t])), garE));
  const lash = box(0.038, 0.017, 0.016, habaki, xs(0.55) + 0.016, 0, 0.55); g.add(lash);
  // saya (bainha) listrada, no mesmo referencial
  const saya = new THREE.Group(); saya.name = "saya";
  const pts = []; for (let z = 0.0; z <= 0.76; z += 0.076) pts.push(z);
  for (let i = 0; i < pts.length - 1; i++) { const z0 = pts[i], z1 = pts[i + 1]; saya.add(tube([V(xs(z0) + 0.016, 0, z0), V(xs(z1) + 0.016, 0, z1)], [[0.011, 0.024], [0.011, 0.024]], i % 2 ? tsukaB : tsukaA, 6)); }
  return { arma: g, saya, comprimento: 1.01 };
}

// ======================================================================= 3. Espada e Escudo do Torvardo
export function espadaTorvardo() {
  const couro = C("Couro de Torvardo (cabo)", "#6a4029"), casco = C("Casco fendido (pomo)", "#4b4338"), chB = C("Chifre, base", "#635c4b"), chM = C("Chifre, meio", "#a69c80"), chP = C("Chifre, ponta", "#c3b795");
  const bossa = C("Bossa córnea frontal", "#e1c69e"), aco = C("Aço", "#a9adb0", { m: 0.55, r: 0.35 });
  const g = new THREE.Group(); g.name = "espada_torvardo";
  g.add(rod(0.016, 0.017, -0.10, 0.115, couro, 7));
  for (const s of [-1, 1]) g.add(loft([[-0.10, 0.013, 0.02], [-0.125, 0.019, 0.025], [-0.148, 0.015, 0.018]].map(([z, x, r]) => [V(s * 0.002, -r, z), V(s * x, -r * 0.7, z), V(s * x, r * 0.7, z), V(s * 0.002, r, z)]), casco));
  g.add(box(0.05, 0.034, 0.04, chB, 0, 0, 0.125));
  for (const s of [-1, 1]) {
    g.add(tube([V(0.02 * s, 0, 0.125), V(0.055 * s, 0, 0.118), V(0.088 * s, 0, 0.135)], [0.019, 0.016, 0.013], chM, 6));
    g.add(tube([V(0.088 * s, 0, 0.135), V(0.108 * s, 0, 0.17), V(0.112 * s, 0, 0.215)], [0.013, 0.008, 0.001], chP, 6));
  }
  g.add(loft([[0.14, -0.024, 0.024, 0.008], [0.70, -0.021, 0.021, 0.007], [0.86, -0.012, 0.012, 0.005], [0.935, 0, 0, 0.002]].map(ring4), aco));
  g.add(slab([[-0.034, 0.14], [0.034, 0.14], [0.026, 0.25], [0, 0.275], [-0.026, 0.25]], 0.017, bossa, 0.002));
  // bainha (guardada): couro com ponteira de chifre
  const bainha = G(tube([V(0, 0, 0.13), V(0, 0, 0.80)], [[0.012, 0.03], [0.011, 0.026]], couro, 6), tube([V(0, 0, 0.80), V(0, 0, 0.90), V(0, 0, 0.96)], [[0.011, 0.026], [0.009, 0.018], [0.002, 0.004]], chP, 6));
  return { arma: g, bainha, comprimento: 1.08 };
}
export function escudoTorvardo() {
  const couro = C("Couro de Torvardo sobre madeira", "#9b5e3c"), borda = C("Couro escuro (borda)", "#6a4029"), bossa = C("Bossa córnea frontal", "#e1c69e"), chM = C("Chifre, meio", "#a69c80"), chP = C("Chifre, ponta", "#c3b795"), chB = C("Chifre, base", "#635c4b");
  const crina = C("Crina (franja)", "#4a3229"), alca = C("Alças de couro", "#4e3228");
  const g = new THREE.Group(); g.name = "escudo_torvardo";
  const contorno = [[-0.31, 0.30], [-0.30, 0.05], [-0.22, -0.26], [0, -0.40], [0.22, -0.26], [0.30, 0.05], [0.31, 0.30], [0, 0.36]];
  const b = slabXY(contorno.map(([x, y]) => [x * 1.05, y * 1.05 - 0.003]), 0.03, borda); b.position.z = -0.006; g.add(b);
  g.add(slabXY(contorno, 0.036, couro));
  const bo = slabXY([[-0.17, 0.20], [0.17, 0.20], [0.145, 0.02], [0.05, -0.05], [-0.05, -0.05], [-0.145, 0.02]], 0.05, bossa, 0.01); bo.position.z = 0.035; g.add(bo);
  for (const s of [-1, 1]) {
    g.add(tube([V(0.13 * s, 0.16, 0.06), V(0.24 * s, 0.20, 0.07), V(0.32 * s, 0.27, 0.06)], [0.042, 0.036, 0.028], chB, 6, V(0, 0, 1)));
    g.add(tube([V(0.32 * s, 0.27, 0.06), V(0.365 * s, 0.35, 0.045), V(0.365 * s, 0.44, 0.02)], [0.028, 0.017, 0.002], chP, 6, V(0, 0, 1)));
    g.add(tube([V(0.24 * s, 0.20, 0.07), V(0.32 * s, 0.27, 0.06)], [0.037, 0.029], chM, 6, V(0, 0, 1)));
  }
  for (let i = 0; i < 9; i++) { const x = -0.20 + i * 0.05, y = -0.26 - (0.14 * (1 - Math.abs(x) / 0.22)) + 0.02; g.add(between(V(x, y + 0.03, 0.0), V(x * 1.04, y - 0.075, -0.012), 0.012, 0.001, crina, 4)); }
  for (const x of [-0.09, 0.09]) g.add(box(0.045, 0.24, 0.018, alca, x, 0.02, -0.03));
  g.add(between(V(-0.05, -0.12, -0.035), V(0.05, -0.12, -0.035), 0.012, 0.012, alca, 5));
  return { arma: g, largura: 0.62, altura: 0.80 };
}

// ======================================================================= 4. Arco do Manto da Arraia-de-Areia
export function arco() {
  const dorso = C("Cartilagem do manto (dorso)", "#4e3325"), ventre = C("Ventre do manto", "#8f8074"), presa = C("Presas cefálicas", "#a88a5a"), madeira = C("Empunhadura (madeira e couro)", "#6b4a2e");
  const corda = C("Corda de tendão", "#d8cdb0"), espinho = C("Espinho da cauda", "#2e221a");
  const g = new THREE.Group(); g.name = "arco_arraia";
  const L = 0.71, x = s => -0.10 * Math.pow(s, 1.6) + (s > 0.84 ? 0.075 * Math.pow((s - 0.84) / 0.16, 2) : 0);
  for (const sg of [-1, 1]) {
    const pts = [], rad = [], pv = [], rv = [];
    for (let i = 0; i <= 10; i++) { const s = i / 10, z = sg * (0.09 + s * (L - 0.09)); pts.push(V(x(s), 0, z)); rad.push([0.026 - 0.016 * s, 0.019 - 0.011 * s]); pv.push(V(x(s) - (0.019 - 0.011 * s) * 0.8, 0, z)); rv.push([0.020 - 0.012 * s, 0.006 - 0.003 * s]); }
    g.add(tube(pts, rad, dorso, 6)); g.add(tube(pv, rv, ventre, 5));
    for (const s of [0.12, 0.24, 0.36, 0.48]) { const z = sg * (0.09 + s * (L - 0.09)); g.add(between(V(x(s) + 0.012, 0, z), V(x(s) + 0.045, 0, z + sg * 0.025), 0.007, 0.0005, espinho, 4)); }
    const zt = sg * L; g.add(between(V(x(1), 0, zt), V(x(1) + 0.03, 0, zt + sg * 0.035), 0.008, 0.0005, presa, 4));
  }
  g.add(tube([V(0, 0, -0.11), V(0, 0, 0.11)], [[0.019, 0.023], [0.019, 0.023]], madeira, 6));
  g.add(slab([[0.0, -0.30], [0.045, -0.13], [0.07, 0.0], [0.045, 0.13], [0.0, 0.30], [0.01, 0.12], [0.012, 0], [0.01, -0.12]].map(([a, b]) => [a + 0.012, b]), 0.022, dorso, 0.003));
  g.add(slab([[0.03, -0.20], [0.058, -0.08], [0.064, 0.0], [0.058, 0.08], [0.03, 0.20], [0.045, 0]].map(([a, b]) => [a + 0.012, b]), 0.026, ventre));
  for (const s of [-1, 1]) g.add(tube([V(0.012, s * 0.012, 0.085), V(0.05, s * 0.022, 0.078), V(0.085, s * 0.03, 0.06)], [0.012, 0.008, 0.001], presa, 5));
  const topo = V(x(1) + 0.004, 0, L), base = V(x(1) + 0.004, 0, -L);
  const cordaRepouso = between(base, topo, 0.0028, 0.0028, corda, 4); cordaRepouso.name = "corda_repouso"; g.add(cordaRepouso);
  return { arma: g, topo, base, corda, comprimento: 1.46 };
}
export function flecha() {
  const haste = C("Haste de madeira", "#8a6a45"), espinho = C("Espinho da cauda (ponta)", "#2e221a"), penaA = C("Pena de Folhisco", "#7e3117"), penaB = C("Pena de Folhisco, ponta", "#94886c");
  const g = new THREE.Group(); g.name = "flecha";
  g.add(rod(0.0055, 0.0055, 0, 0.70, haste, 5));
  g.add(tube([V(0, 0, 0.69), V(0, 0.003, 0.73), V(0, 0.008, 0.775)], [[0.004, 0.013], [0.003, 0.009], [0.0005, 0.001]], espinho, 4));
  for (let k = 0; k < 3; k++) { const f = slab([[0.004, 0.025], [0.026, 0.06], [0.022, 0.125], [0.004, 0.13]], 0.002, k ? penaA : penaB); f.rotation.z = (k / 3) * Math.PI * 2; g.add(f); }
  return g;
}
export function aljava(n = 7) {
  const pele = C("Pele do manto (aljava)", "#4e3325"), borda = C("Ventre do manto", "#8f8074");
  const g = new THREE.Group(); g.name = "aljava";
  g.add(tube([V(0, 0, 0), V(0, 0, 0.56)], [[0.06, 0.045], [0.065, 0.05]], pele, 7));
  g.add(rod(0.068, 0.068, 0.54, 0.575, borda, 7));
  for (let i = 0; i < n; i++) { const f = flecha(); f.position.set(Math.cos(i * 2.4) * 0.03, Math.sin(i * 2.4) * 0.022, 0.78 + (i % 3) * 0.02); f.rotation.x = Math.PI; g.add(f); }
  return g;
}

// ======================================================================= 5. Arma de longa distância — Besta da Cauda do Escarvão
export function besta() {
  const mad = C("Madeira (coronha)", "#7a5a3a"), qA = C("Quitina da cauda", "#4b3a2d"), qB = C("Quitina, segmento claro", "#5c4432"), junta = C("Junta (placa ventral)", "#b9ad95"), pin = C("Pinça (estribo)", "#5c4432"), pinE = C("Pinça, ponta", "#3f2f22");
  const ferrao = C("Ferrão (ponta do virote)", "#463323"), corda = C("Corda de tendão", "#d8cdb0"), ferro = C("Ferragens", "#5b5850", { m: 0.35, r: 0.55 }), espinho = C("Espinho do segmento", "#323130"), haste = C("Haste de madeira", "#8a6a45");
  const g = new THREE.Group(); g.name = "besta_escarvao";
  const hex = ([z, w, yT, yB]) => [V(-w / 2, yT - 0.008, z), V(-w * 0.3, yT, z), V(w * 0.3, yT, z), V(w / 2, yT - 0.008, z), V(w / 2, yB, z), V(-w / 2, yB, z)];
  g.add(loft([[-0.40, 0.042, 0.035, -0.105], [-0.30, 0.044, 0.032, -0.085], [-0.14, 0.036, 0.025, -0.035], [0.0, 0.046, 0.022, -0.04], [0.40, 0.046, 0.022, -0.035], [0.47, 0.04, 0.018, -0.03]].map(hex), mad));
  g.add(tube([V(0, -0.03, -0.06), V(0, -0.10, -0.085), V(0, -0.155, -0.115)], [[0.024, 0.018], [0.022, 0.017], [0.024, 0.019]], mad, 6));
  g.add(box(0.012, 0.035, 0.02, ferro, 0, -0.05, -0.02));
  g.add(box(0.03, 0.02, 0.03, ferro, 0, 0.03, 0.02));
  g.add(box(0.08, 0.06, 0.08, ferro, 0, 0, 0.42));
  const n = 6, P = (s, u) => V(s * 0.40 * u, 0.0, 0.42 - 0.13 * u * u), R = u => 0.03 - 0.013 * u;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const u0 = i / n + 0.012, u1 = (i + 1) / n - 0.012, um = (u0 + u1) / 2;
    g.add(tube([P(s, u0), P(s, um), P(s, u1)], [R(u0) * 0.85, R(um) * 1.08, R(u1) * 0.8], i % 2 ? qB : qA, 6));
    g.add(tube([P(s, u1), P(s, Math.min(1, (i + 1) / n + 0.012))], [R(u1) * 0.65, R(u1) * 0.65], junta, 6));
    const mpos = P(s, um); g.add(between(mpos.clone().add(V(0, R(um) * 0.8, 0)), mpos.clone().add(V(s * 0.01, R(um) + 0.035, -0.012)), 0.008, 0.0005, espinho, 4));
  }
  for (const s of [-1, 1]) {
    g.add(tube([V(0.03 * s, -0.01, 0.46), V(0.07 * s, -0.02, 0.53), V(0.06 * s, -0.025, 0.60)], [0.017, 0.019, 0.014], pin, 6));
    g.add(tube([V(0.06 * s, -0.025, 0.60), V(0.03 * s, -0.025, 0.645), V(0.006 * s, -0.025, 0.65)], [0.014, 0.009, 0.002], pinE, 5));
  }
  const ponta = s => P(s, 1).add(V(0, 0, -0.005)), noz = V(0, 0.03, 0.03);
  for (const s of [-1, 1]) g.add(between(ponta(s), noz, 0.0025, 0.0025, corda, 4));
  // virote com ponta de ferrão
  const v = new THREE.Group(); v.name = "virote";
  v.add(rod(0.006, 0.006, 0.03, 0.48, haste, 5));
  v.add(tube([V(0, 0, 0.47), V(0, 0.006, 0.52), V(0, 0.02, 0.565), V(0, 0.032, 0.585)], [0.014, 0.011, 0.006, 0.0005], ferrao, 5));
  v.position.y = 0.032; g.add(v);
  return { arma: g, maoDireita: V(0, -0.115, -0.09), maoEsquerda: V(0, -0.045, 0.25), coronha: V(0, -0.035, -0.40), comprimento: 1.05 };
}

// ======================================================================= 6. Canhão do Crânio da Garruva
export function canhao(bipeAltura = 0.85, dobrado = false) {
  const esc = C("Escamas (revestimento)", "#626353"), aro = C("Aros de placa", "#968d72"), escudo = C("Escudos dorsais", "#424c44"), verm = C("Faixa vermelha (garganta)", "#b5523e");
  const cranio = C("Crânio (boca do cano)", "#787462"), mand = C("Mandíbula", "#433a2f"), dente = C("Dentes", "#e8dcb0"), olho = C("Olhos", "#d9a531"), osso = C("Osso (empunhaduras)", "#c4a775"), garra = C("Garras (pés do bipé)", "#3b3932"), ferro = C("Ferro (culatra e alma)", "#3e3c38", { m: 0.35, r: 0.55 });
  const g = new THREE.Group(); g.name = "canhao_garruva";
  g.add(rod(0.085, 0.085, -0.40, 0.80, esc, 8));
  for (const z of [-0.30, 0.0, 0.30, 0.62]) g.add(rod(0.097, 0.097, z, z + 0.04, aro, 8));
  g.add(rod(0.093, 0.093, -0.40, -0.31, verm, 8));
  g.add(rod(0.03, 0.075, -0.47, -0.40, ferro, 8));
  [-0.24, -0.10, 0.06, 0.20, 0.36, 0.50].forEach((z, i) => { const f = slab([[0, z], [0.07, z + 0.075], [0, z + 0.10]], 0.022, i % 2 ? aro : escudo); f.rotation.z = Math.PI / 2; f.position.y = 0.075; g.add(f); });
  const oct = (z, rx, ry, yc) => { const r = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; r.push(V(Math.cos(a) * rx, yc + Math.sin(a) * ry, z)); } return r; };
  g.add(loft([oct(0.76, 0.10, 0.10, 0.0), oct(0.86, 0.135, 0.105, 0.03), oct(0.95, 0.115, 0.075, 0.045), oct(1.01, 0.085, 0.05, 0.045)], cranio));
  g.add(loft([oct(0.79, 0.095, 0.04, -0.07), oct(0.90, 0.11, 0.035, -0.085), oct(1.0, 0.08, 0.028, -0.095)], mand));
  g.add(rod(0.05, 0.05, 0.95, 1.012, ferro, 8));
  for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4, xx = Math.sin(a) * 0.075, zz = 0.97 + Math.cos(a) * 0.025; g.add(between(V(xx, 0.0, zz), V(xx, -0.045, zz), 0.01, 0.0005, dente, 4)); g.add(between(V(xx * 0.9, -0.07, zz - 0.01), V(xx * 0.9, -0.03, zz - 0.01), 0.009, 0.0005, dente, 4)); }
  for (const s of [-1, 1]) g.add(box(0.03, 0.018, 0.03, olho, s * 0.085, 0.10, 0.87));
  g.add(tube([V(0, -0.08, -0.20), V(0, -0.15, -0.23), V(0, -0.22, -0.27)], [0.022, 0.023, 0.027], osso, 6));
  g.add(tube([V(0, 0.08, 0.04), V(0, 0.15, 0.10), V(0, 0.155, 0.16), V(0, 0.09, 0.24)], [0.016, 0.016, 0.016, 0.016], osso, 5));
  const top = V(0, -0.09, 0.64);
  for (const s of [-1, 1]) {
    const pe = dobrado ? V(s * 0.05, -0.10, 0.10) : V(s * 0.24, -bipeAltura, 0.78);
    g.add(between(top.clone().add(V(s * 0.04, 0, 0)), pe, 0.016, 0.012, aro, 5));
    for (const d of [-0.035, 0, 0.035]) g.add(between(pe, pe.clone().add(dobrado ? V(d, 0.0, -0.05) : V(d + s * 0.01, -0.005, 0.06)), 0.009, 0.0005, garra, 4));
  }
  return { arma: g, maoDireita: V(0, -0.20, -0.255), maoEsquerda: V(0, 0.155, 0.13), comprimento: 1.48 };
}
