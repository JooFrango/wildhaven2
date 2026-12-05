// Gera o atlas de decalques (cicatrizes, tatuagens, pinturas, marcas naturais, sobrancelhas e sombras de barba),
// o JSON do atlas e os catálogos. Determinístico: sem relógio, sem Math.random.
// Uso: node ferramentas/node/marcas_gerar.mjs [--saida <pasta raiz do laboratório>]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escreverPNG } from './marcas_png.mjs';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const iSaida = process.argv.indexOf('--saida');
const SAIDA = iSaida > 0 ? resolve(process.argv[iSaida + 1]) : LAB;

const ATLAS = 2048, CEL = 204, COLS = 10, MAXPX = 200, MAXPXCM = 48;

// ---------- utilitários determinísticos ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function hash32(s) { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193); } return h >>> 0; }
function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function ruido(seed) {
  const hh = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + seed) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (t) => t * t * (3 - 2 * t);
  const n = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
    const a = hh(i, j), b = hh(i + 1, j), c = hh(i, j + 1), d = hh(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return (x, y, oct = 3) => { let s = 0, amp = 0.5, f = 1, tot = 0; for (let o = 0; o < oct; o++) { s += amp * n(x * f + o * 17.3, y * f - o * 9.1); tot += amp; amp *= 0.5; f *= 2; } return s / tot; };
}
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const grau = Math.PI / 180;
/** Bézier cúbica amostrada em n+1 pontos. */
function bezier(p0, p1, p2, p3, n = 24) {
  const r = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    r.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return r;
}
/** Curva de a até b com flecha `curv` (fração do comprimento) para a esquerda. */
function curva(a, b, curv = 0, n = 20) {
  const dx = b[0] - a[0], dy = b[1] - a[1], m = [(a[0] + b[0]) / 2 - dy * curv * 2, (a[1] + b[1]) / 2 + dx * curv * 2];
  const r = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; r.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]); }
  return r;
}
function sdPoli(pts, x, y) {
  let d = Infinity, s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), dx = wx - ex * t, dy = wy - ey * t;
    d = Math.min(d, dx * dx + dy * dy);
    const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}

// ---------- tela de um carimbo, em cm, origem no centro, y para cima ----------
class Tela {
  constructor(wcm, hcm, s, semente) {
    this.wcm = wcm; this.hcm = hcm; this.s = s;
    this.w = Math.round(wcm * s); this.h = Math.round(hcm * s);
    this.R = new Float32Array(this.w * this.h); this.G = new Float32Array(this.w * this.h);
    this.r = prng(semente); this.n = ruido(semente ^ 0x5bd1e995);
  }
  /** Rasteriza um campo de distância (cm) com borda suave de `suave` px. modo: max | sub. g: posto do fio (canal G). */
  campo(bb, sdf, k = 1, suave = 1.2, modo = 'max', g = null) {
    const s = this.s, m = (suave + 2) / s;
    const i0 = Math.max(0, Math.floor(this.w / 2 + (bb[0] - m) * s)), i1 = Math.min(this.w - 1, Math.ceil(this.w / 2 + (bb[2] + m) * s));
    const j0 = Math.max(0, Math.floor(this.h / 2 - (bb[3] + m) * s)), j1 = Math.min(this.h - 1, Math.ceil(this.h / 2 - (bb[1] - m) * s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + 0.5 - this.w / 2) / s, y = (this.h / 2 - (j + 0.5)) / s;
      const cov = clamp(0.5 - (sdf(x, y) * s) / suave, 0, 1);
      if (cov <= 0) continue;
      const v = cov * (typeof k === 'function' ? k(x, y) : k), idx = j * this.w + i;
      if (modo === 'sub') this.R[idx] *= 1 - v;
      else if (v > this.R[idx]) { this.R[idx] = v; if (g !== null) this.G[idx] = g; }
    }
  }
  seg(a, b, r0, r1 = r0, k = 1, suave = 1.2, modo = 'max', g = null) {
    const ex = b[0] - a[0], ey = b[1] - a[1], l2 = ex * ex + ey * ey || 1e-9, R = Math.max(r0, r1);
    this.campo([Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R], (x, y) => {
      const t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / l2, 0, 1);
      return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t) - (r0 + (r1 - r0) * t);
    }, k, suave, modo, g);
  }
  /** Polilinha com raio r(u), u de 0 a 1 ao longo do comprimento. */
  traco(pts, rf, k = 1, suave = 1.2, modo = 'max', g = null) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = L[L.length - 1] || 1, f = typeof rf === 'function' ? rf : () => rf;
    for (let i = 1; i < pts.length; i++) this.seg(pts[i - 1], pts[i], f(L[i - 1] / tot), f(L[i] / tot), k, suave, modo, g);
  }
  disco(c, r, k = 1, suave = 1.2, modo = 'max', g = null) {
    this.campo([c[0] - r, c[1] - r, c[0] + r, c[1] + r], (x, y) => Math.hypot(x - c[0], y - c[1]) - r, k, suave, modo, g);
  }
  elipse(c, rx, ry, ang = 0, k = 1, suave = 1.2, contorno = 0, modo = 'max') {
    const R = Math.max(rx, ry), ca = Math.cos(-ang), sa = Math.sin(-ang);
    this.campo([c[0] - R, c[1] - R, c[0] + R, c[1] + R], (x, y) => {
      const dx = x - c[0], dy = y - c[1], u = dx * ca - dy * sa, v = dx * sa + dy * ca;
      const d = (Math.hypot(u / rx, v / ry) - 1) * Math.min(rx, ry);
      return contorno ? Math.abs(d) - contorno : d;
    }, k, suave, modo);
  }
  /** Mancha irregular: raio modulado por harmônicos de fase aleatória. */
  mancha(c, r, irr = 0.25, k = 1, suave = 2, modo = 'max', esticar = [1, 1]) {
    const h = [2, 3, 4, 5, 7].map((n) => [n, this.r() * Math.PI * 2, (0.5 + this.r()) / n]);
    const soma = h.reduce((a, [, , w]) => a + w, 0), R = r * (1 + irr) * Math.max(...esticar);
    this.campo([c[0] - R, c[1] - R, c[0] + R, c[1] + R], (x, y) => {
      const dx = (x - c[0]) / esticar[0], dy = (y - c[1]) / esticar[1], th = Math.atan2(dy, dx);
      let q = 0; for (const [n, f, w] of h) q += w * Math.sin(n * th + f);
      return (Math.hypot(dx, dy) - r * (1 + (irr * q) / soma)) * Math.min(...esticar);
    }, k, suave, modo);
  }
  poli(pts, k = 1, suave = 1.2, modo = 'max') {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    this.campo([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (x, y) => sdPoli(pts, x, y), k, suave, modo);
  }
  /** Preenche tudo com k(x, y) (lavagem de tom). */
  lavar(k, g = null) { this.campo([-this.wcm, -this.hcm, this.wcm, this.hcm], () => -1, k, 1, 'max', g); }
  /** Zera as margens: 2 px nulos e rampa de 3 px. Garante que nenhum carimbo deixa costura na zona. */
  janela() {
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
      const f = clamp((Math.min(i, j, this.w - 1 - i, this.h - 1 - j) - 2) / 3, 0, 1), idx = j * this.w + i;
      this.R[idx] *= f; if (f === 0) this.G[idx] = 0;
    }
  }
}

// ---------- receitas ----------
function linhaCicatriz(t, pts, larg, { halo = 0.32, irr = 0.4, k = 0.95 } = {}) {
  const f = t.r() * 50;
  t.traco(pts, (u) => larg * 2.3 * (0.35 + 0.65 * Math.sin(Math.PI * u)), halo, 4);
  t.traco(pts, (u) => larg * (0.2 + 0.8 * Math.sin(Math.PI * u) ** 0.6) * (1 - irr / 2 + irr * t.n(u * 7 + f, f)), k, 1.6);
}
function garra(t, comp, sp, larg, ang = -32 * grau) {
  for (let k = -1; k <= 1; k++) {
    const len = comp * (0.88 + 0.12 * t.r()) - Math.abs(k) * 0.12 * comp, ox = (t.r() - 0.5) * 0.08 * comp + k * 0.05 * comp;
    const pts = curva([-len / 2 + ox, k * sp], [len / 2 + ox, k * sp + (t.r() - 0.5) * sp * 0.35], 0.05 + 0.03 * t.r()).map((p) => rot(p, ang));
    linhaCicatriz(t, pts, larg * (1 - Math.abs(k) * 0.15));
  }
}
function mordida(t, w, h) {
  const arco = (cy, a0, a1, sinal) => {
    for (let i = 0; i < 7; i++) {
      const a = (a0 + ((a1 - a0) * i) / 6) * grau, c = [0.36 * w * Math.cos(a), cy + 0.28 * h * Math.sin(a) * sinal];
      const canino = i === 1 || i === 5, r = (canino ? 0.045 : 0.03) * w;
      t.elipse(c, r * 1.5, r * 0.9, a + Math.PI / 2, 0.92, 1.6);
      t.disco(c, r * 2.2, 0.3, 4);
    }
  };
  arco(-0.12 * h, 18, 162, 1);
  arco(0.12 * h, 18, 162, -1);
}
function queimadura(t, w, h) {
  const m = Math.min(w, h), f = t.r() * 40;
  const k = (x, y) => 0.5 + 0.45 * t.n(x * 1.8 / m * 6 + f, y * 1.8 / m * 6);
  t.mancha([0, 0], 0.33 * m, 0.35, k, 4, 'max', [w / m, h / m]);
  for (let i = 0; i < 4; i++) t.mancha([(t.r() - 0.5) * 0.5 * w, (t.r() - 0.5) * 0.5 * h], (0.1 + 0.08 * t.r()) * m, 0.4, k, 3);
  for (let i = 0; i < 4; i++) {
    const a = t.r() * Math.PI, c = [(t.r() - 0.5) * 0.4 * w, (t.r() - 0.5) * 0.4 * h], d = rot([0.18 * m, 0], a);
    t.traco(curva([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], 0.15), (u) => 0.018 * m * Math.sin(Math.PI * u), 1, 1.4);
  }
}
function perfuracao(t, w, saida = false) {
  t.disco([0, 0], 0.3 * w, 0.22, 5);
  t.mancha([0, 0], 0.13 * w, 0.35, 0.95, 1.8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + t.r(), p0 = rot([0.1 * w, 0], a), p1 = rot([(0.25 + 0.1 * t.r()) * w, 0], a);
    t.seg(p0, p1, 0.03 * w, 0.008 * w, 0.75, 1.4);
  }
  if (saida) linhaCicatriz(t, curva([0.12 * w, -0.05 * w], [0.4 * w, -0.3 * w], 0.1), 0.035 * w);
}
function sutura(t, pts, larg, n) {
  linhaCicatriz(t, pts, larg);
  for (let i = 1; i < n; i++) {
    const p = pts[Math.round((i / n) * (pts.length - 1))], q = pts[Math.min(pts.length - 1, Math.round((i / n) * (pts.length - 1)) + 1)];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / L) * larg * 3.2, ny = ((q[0] - p[0]) / L) * larg * 3.2;
    t.seg([p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny], larg * 0.45, larg * 0.45, 0.85, 1.4);
    t.disco([p[0] - nx, p[1] - ny], larg * 0.55, 0.9); t.disco([p[0] + nx, p[1] + ny], larg * 0.55, 0.9);
  }
}
function raspao(t, w, h, n) {
  t.mancha([0, 0], 0.3 * Math.min(w, h), 0.3, 0.22, 6, 'max', [w / Math.min(w, h) * 1.1, h / Math.min(w, h)]);
  for (let i = 0; i < n; i++) {
    const c = [(t.r() - 0.5) * 0.72 * w, (t.r() - 0.5) * 0.6 * h], borda = 1 - Math.hypot(c[0] / (0.36 * w), c[1] / (0.3 * h));
    if (borda <= 0) continue;
    const len = (0.12 + 0.3 * t.r()) * w, d = rot([len / 2, 0], (8 + 6 * t.r()) * grau);
    t.seg([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], 0.006 * w + 0.01 * w * t.r(), 0.004 * w, (0.35 + 0.45 * t.r()) * sstep(0, 0.4, borda), 1.4);
  }
}
const tinta = (t, pts, r) => t.traco(pts, r, 1, 1.1);
function pincel(t, pts, rf, k = 0.88) {
  const f = t.r() * 60, F = typeof rf === 'function' ? rf : () => rf;
  t.traco(pts, (u) => F(u) * (0.8 + 0.4 * t.n(u * 5 + f, f)), (x, y) => k * (0.72 + 0.28 * t.n(x * 2.5 + f, y * 2.5)), 3.5);
}
function pintar(t, c, r, irr = 0.3, k = 0.86, esticar = [1, 1]) {
  const f = t.r() * 60;
  t.mancha(c, r, irr, (x, y) => k * (0.7 + 0.3 * t.n(x * 2.2 + f, y * 2.2)), 3.5, 'max', esticar);
}
function sardas(t, n, dens, rmin = 0.06, rmax = 0.15) {
  let feitas = 0, tent = 0;
  while (feitas < n && tent < n * 200) {
    tent++;
    const p = [(t.r() - 0.5) * t.wcm * 0.92, (t.r() - 0.5) * t.hcm * 0.92];
    if (t.r() > dens(p[0], p[1])) continue;
    t.disco(p, rmin + (rmax - rmin) * t.r() ** 2, 0.35 + 0.6 * t.r(), 1.6);
    feitas++;
  }
}
const gauss = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2) / 2);
/** Linha de expressão fina e suave. */
const ruga = (t, pts, r0, k) => { const r = r0 * 1.6; // fina, mas com pelo menos ~1 px no atlas (10 px/cm)
  t.traco(pts, (u) => r * 2.2 * Math.sin(Math.PI * u) ** 0.5, k * 0.35, 3); t.traco(pts, (u) => r * Math.sin(Math.PI * u) ** 0.7, k, 1.8); };
function idade(t, nivel) { // coordenadas locais do rosto (cm), a partir dos marcos reais (MR)
  const k = [0, 0.55, 0.72, 0.9][nivel], ox = MR.olhoX, oy = MR.olhoT, b = MR.bocaT;
  for (const s of [-1, 1]) {
    const pes = nivel === 3 ? [-30, -12, 8, 26] : nivel === 2 ? [-22, 0, 22] : [-15, 12];
    for (const a of pes) { const d = rot([s * 0.6, 0], s * a * grau); ruga(t, [[s * (ox + 0.9), oy], [s * (ox + 0.9) + d[0], oy + d[1]]], 0.06, k); }
    if (nivel >= 2) { ruga(t, bezier([s * 1.5, b + 2.5], [s * 2.4, b + 1.8], [s * 2.6, b + 0.8], [s * 2.5, b - 0.6], 16), 0.08, k); ruga(t, [[s * 0.45, MR.sobT - 1.1], [s * 0.35, MR.sobT - 0.1]], 0.05, k * 0.8); }
    if (nivel === 3) { ruga(t, curva([s * (ox - 1.3), oy - 1.0], [s * (ox + 0.9), oy - 0.9], s * 0.08), 0.06, k * 0.8); ruga(t, curva([s * 2.3, b - 0.5], [s * 2.6, b - 2.4], 0), 0.06, k * 0.8); }
  }
  const testa = nivel === 1 ? [6.6] : nivel === 2 ? [5.9, 6.8, 7.6] : [5.7, 6.4, 7.1, 7.8];
  for (const y of testa) {
    const quebra = (t.r() - 0.5) * 2;
    ruga(t, curva([-4.2, y - 0.2], [quebra - 0.3, y + 0.15], -0.03), 0.06, k * 0.85);
    ruga(t, curva([quebra + 0.3, y + 0.15], [4.2, y - 0.2], -0.03), 0.06, k * 0.85);
  }
}
const FORMAS_SOB = {
  sob_reta: { y: (t) => -0.1 * t, th: (t) => 0.85 - 0.5 * t },
  sob_arco_suave: { y: (t) => 0.45 * Math.sin(Math.PI * t * 0.9), th: (t) => 0.85 - 0.55 * t },
  sob_arco_alto: { y: (t) => 0.95 * Math.sin(Math.PI * t * 0.8) - 0.25 * t, th: (t) => 0.8 - 0.55 * t },
  sob_angular: { y: (t) => (t < 0.65 ? 0.85 * (t / 0.65) : 0.85 - 0.75 * ((t - 0.65) / 0.35)), th: (t) => 0.9 - 0.6 * t },
  sob_grossa_reta: { y: (t) => 0.1 * t, th: (t) => 1.3 - 0.55 * t },
  sob_fina: { y: (t) => 0.5 * Math.sin(Math.PI * t * 0.85), th: (t) => 0.42 - 0.22 * t },
  sob_cerrada: { y: (t) => 0.25 * Math.sin(Math.PI * t), th: (t) => 1.35 - 0.45 * t, extra: 1.6, bagunca: 1 },
  sob_descendente: { y: (t) => 0.35 * Math.sin(Math.PI * t * 0.6) - 0.65 * t, th: (t) => 0.85 - 0.5 * t },
  sob_ascendente: { y: (t) => 0.75 * t, th: (t) => 0.8 - 0.5 * t },
  sob_falhada: { y: (t) => 0.45 * Math.sin(Math.PI * t * 0.9), th: (t) => 0.85 - 0.55 * t, falha: [0.52, 0.62] },
};
function sobrancelha(t, f) {
  t.lavar((x, y) => {
    const tt = (Math.abs(x) - 1.1) / 4.8;
    if (tt < 0 || tt > 1) return 0;
    const d = Math.abs(y - (f.y(tt) - 0.35)) / (f.th(tt) / 2);
    return 0.16 * (1 - sstep(0.6, 1.1, d)) * (f.falha && tt > f.falha[0] && tt < f.falha[1] ? 0.2 : 1);
  }, 0.05);
  const n = Math.round(420 * (f.extra || 1));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const tt = t.r() ** 1.15;
    if (f.falha && tt > f.falha[0] && tt < f.falha[1]) { t.r(); t.r(); t.r(); t.r(); continue; }
    const o = (t.r() + t.r() - 1) * 0.5 * f.th(tt), yc = f.y(tt) - 0.35;
    const dt = 0.01, tang = Math.atan2(f.y(Math.min(1, tt + dt)) - f.y(tt), 4.8 * dt);
    let ang = tt < 0.22 ? (78 - 120 * tt) * grau : tang + (o > 0 ? -14 : 12) * grau;
    ang += ((t.r() - 0.5) * 22 * (1 + (f.bagunca || 0)) * grau);
    const len = (0.32 + 0.28 * t.r()) * (f.extra ? 1.2 : 1), p = [s * (1.1 + 4.8 * tt), yc + o]; // cabeça a 1,1 cm do centro, cauda a 5,9 cm (olhos a ±4,7 cm)
    const d = [s * Math.cos(ang) * len, Math.sin(ang) * len];
    t.seg([p[0] - d[0] * 0.3, p[1] - d[1] * 0.3], [p[0] + d[0] * 0.7, p[1] + d[1] * 0.7], 0.034, 0.014, 0.72 + 0.28 * t.r(), 1.2, 'max', 0.05 + 0.9 * t.r());
  }
}
function mascaraBarba(x, y) { // maxilar, queixo e buço; fy em cm locais do rosto (marcos reais)
  const fy = y + BARBA_T, ax = Math.abs(x), b = MR.bocaT;
  const queixo = 1 - sstep(0.82, 1.0, (x / 6.7) ** 2 + ((fy - b - 2.5) / 7.4) ** 2);
  const topo = ax < 2.2 ? b + 1.9 : b + 0.5 + 1.07 * (ax - 2.2); // buço sob o nariz; linha da bochecha sobe do canto da boca à costeleta
  const sob = 1 - sstep(topo - 0.7, topo + 0.3, fy);
  const boca = sstep(0.8, 1.5, (x / 2.1) ** 2 + ((fy - b) / 0.55) ** 2);
  return queixo * sob * boca;
}
function barba(t, tipo) {
  const p = { bsb_por_fazer: [0.2, 3800, 0, 0.035, 0.7], bsb_sombra_rala: [0.1, 1150, 0.16, 0.03, 0.8], bsb_sombra_cerrada: [0.36, 3300, 0.24, 0.032, 0.92] }[tipo];
  t.lavar((x, y) => p[0] * mascaraBarba(x, y), 0.05);
  let feitos = 0, tent = 0;
  while (feitos < p[1] && tent < p[1] * 20) {
    tent++;
    const c = [(t.r() - 0.5) * t.wcm, (t.r() - 0.5) * t.hcm], m = mascaraBarba(c[0], c[1]), a = (-90 + (t.r() - 0.5) * 80) * grau, g = 0.05 + 0.9 * t.r(), k = p[4] * (0.6 + 0.4 * t.r());
    if (t.r() > m) continue;
    feitos++;
    if (p[2] === 0) t.disco(c, p[3], k, 1.2, 'max', g);
    else { const d = rot([p[2] * (0.6 + 0.6 * t.r()) / 2, 0], a); t.seg([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], p[3], p[3] * 0.5, k, 1.2, 'max', g); }
  }
}

// ---------- definição dos itens ----------
// Zonas e marcos reais (contratos/uv-zonas.json; marcos 3D do rosto em metros, Blender: X = esquerda do personagem, Z = cima).
const ZONA_ROSTO = { ancoraX: 0, ancoraZ: 1.53, meiaL: 6.5, meiaA: 8.5 }; // cm
const MARCOS = { olho_e: [4.79, 155.32], olho_d: [-4.69, 155.34], boca: 148.9, testa: 161.0, queixo: 144.2, sobrancelha: 157.5 }; // X e Z em cm
const tR = (zcm) => zcm - ZONA_ROSTO.ancoraZ * 100; // Z -> t local do rosto (cm)
/** Marcos no sistema local do rosto, em cm (x = esquerda do personagem, y = cima), relativos à âncora da zona. */
const MR = { olhoX: (MARCOS.olho_e[0] - MARCOS.olho_d[0]) / 2, olhoT: tR((MARCOS.olho_e[1] + MARCOS.olho_d[1]) / 2), bocaT: tR(MARCOS.boca), testaT: tR(MARCOS.testa), queixoT: tR(MARCOS.queixo), sobT: tR(MARCOS.sobrancelha) };
/** cm locais -> uv 0..1 da zona rosto. */
const BARBA_T = -ZONA_ROSTO.meiaA + 5; // carimbo de barba (10 cm) encostado no fim da zona do rosto
const uvR = (x, y) => [+(0.5 + x / (2 * ZONA_ROSTO.meiaL)).toFixed(4), +(0.5 + y / (2 * ZONA_ROSTO.meiaA)).toFixed(4)];
const Z = {
  rosto: ['rosto', 'testa', 'bochecha_e', 'bochecha_d'],
  bracos: ['ombro_e', 'ombro_d', 'braco_e', 'braco_d', 'antebraco_e', 'antebraco_d'],
  // braco_e passa da borda de baixo da textura no canto (s < 0, t < 0): as posições padrão nela usam uv local >= 0,6
  maos: ['mao_e', 'mao_d'],
  pernas: ['coxa_e', 'coxa_d', 'canela_e', 'canela_d'],
  tronco: ['peito', 'abdomen', 'costas', 'costas_baixa'],
};
const P = (zona, uv, rotacao = 0) => ({ zona, uv, rot: rotacao });
const C = []; // [id, categoria, nome, cm, zonas, padrao, desenho, extras]
const add = (id, cat, nome, cm, zonas, padrao, desenho, extras = {}) => C.push({ id, cat, nome, cm, zonas, padrao, desenho, ...extras });
// Nos braços a largura da zona (eixoU) corre ao longo do membro e a altura (eixoV, ~6-7 cm) contorna a frente do braço:
// desenhos "ao longo do membro" usam rot 90 nas zonas de braço; faixas que contornam o braço também.

// cicatrizes: rosto 6, pescoço 1, peito 3, costas 3, braços 3, mãos 2, pernas 2
const cic = (id, nome, regiao, cm, zonas, padrao, d, tipo) => add(id, 'cicatriz', nome, cm, zonas, padrao, d, { regiao, tipo });
cic('cic_corte_01', 'Corte na sobrancelha', 'rosto', [3, 1.2], Z.rosto, P('rosto', uvR(4.4, MR.sobT + 0.1), 70), (t) => linhaCicatriz(t, curva([-1.2, -0.25], [1.2, 0.25], 0.08), 0.09), 'corte');
cic('cic_corte_02', 'Corte na bochecha', 'rosto', [4.2, 1.4], Z.rosto, P('bochecha_e', [0.5, 0.5], -20), (t) => linhaCicatriz(t, curva([-1.75, -0.33], [1.75, 0.33], -0.1), 0.1), 'corte');
cic('cic_garra_01', 'Garra no rosto', 'rosto', [6, 5], Z.rosto, P('rosto', uvR(-3.0, -1.0)), (t) => garra(t, 5.0, 0.65, 0.12), 'garra');
cic('cic_perfuracao_01', 'Perfuração pequena no rosto', 'rosto', [1.2, 1.2], Z.rosto, P('bochecha_d', [0.5, 0.4]), (t) => perfuracao(t, 1.2), 'perfuracao');
cic('cic_sutura_01', 'Sutura na testa', 'rosto', [5, 1.6], Z.rosto, P('testa', [0.55, 0.5], 8), (t) => sutura(t, curva([-2, -0.15], [2, 0.15], 0.04), 0.1, 7), 'sutura');
cic('cic_raspao_01', 'Raspão no queixo', 'rosto', [4, 2.5], Z.rosto, P('rosto', uvR(0, MR.queixoT + 1.2)), (t) => raspao(t, 4, 2.5, 45), 'raspao');
cic('cic_corte_03', 'Corte no pescoço', 'pescoco', [7.5, 1.8], ['pescoco'], P('pescoco', [0.5, 0.5], -6), (t) => linhaCicatriz(t, curva([-3.3, 0.18], [3.3, -0.1], 0.06), 0.12), 'corte');
cic('cic_garra_02', 'Garra larga no peito', 'peito', [18, 14], ['peito', 'abdomen'], P('peito', [0.5, 0.5]), (t) => garra(t, 16, 2.2, 0.35), 'garra');
cic('cic_queimadura_01', 'Queimadura no peito', 'peito', [12, 10], Z.tronco, P('peito', [0.35, 0.6]), (t) => queimadura(t, 12, 10), 'queimadura');
cic('cic_sutura_02', 'Sutura longa no peito', 'peito', [14, 4], Z.tronco, P('peito', [0.6, 0.35], -15), (t) => sutura(t, curva([-6, -0.6], [6, 0.6], 0.05), 0.16, 14), 'sutura');
cic('cic_corte_04', 'Corte longo nas costas', 'costas', [26, 3.2], ['costas'], P('costas', [0.5, 0.5], 35), (t) => linhaCicatriz(t, curva([-12, -0.6], [12, 0.8], 0.04, 30), 0.22), 'corte');
cic('cic_garra_04', 'Garra nas costas', 'costas', [22, 16], ['costas'], P('costas', [0.5, 0.55]), (t) => garra(t, 18, 2.6, 0.4), 'garra');
cic('cic_perfuracao_02', 'Perfuração de flecha', 'costas', [3, 3], [...Z.tronco, 'coxa_e', 'coxa_d', 'ombro_e', 'ombro_d'], P('costas', [0.3, 0.7]), (t) => perfuracao(t, 3), 'perfuracao');
cic('cic_mordida_01', 'Mordida no braço', 'bracos', [7, 5], Z.bracos, P('braco_e', [0.6, 0.6]), (t) => mordida(t, 7, 5), 'mordida');
cic('cic_garra_03', 'Garra no antebraço', 'bracos', [8, 6], Z.bracos, P('antebraco_e', [0.5, 0.5]), (t) => garra(t, 6.6, 0.9, 0.16), 'garra');
cic('cic_raspao_03', 'Raspão no cotovelo', 'bracos', [8, 5], Z.bracos, P('antebraco_d', [0.2, 0.5]), (t) => raspao(t, 8, 5, 70), 'raspao');
cic('cic_queimadura_02', 'Queimadura na mão', 'maos', [6, 5], Z.maos, P('mao_d', [0.5, 0.5]), (t) => queimadura(t, 6, 5), 'queimadura');
cic('cic_raspao_02', 'Raspão nos nós dos dedos', 'maos', [5, 3.5], Z.maos, P('mao_e', [0.5, 0.5]), (t) => raspao(t, 5, 3.5, 55), 'raspao');
cic('cic_mordida_02', 'Mordida na canela', 'pernas', [9, 6], Z.pernas, P('canela_d', [0.5, 0.6], 90), (t) => mordida(t, 9, 6), 'mordida');
cic('cic_perfuracao_03', 'Perfuração com rasgo de saída', 'pernas', [3, 3], Z.pernas, P('coxa_e', [0.5, 0.55]), (t) => perfuracao(t, 3, true), 'perfuracao');

// tatuagens: motivos originais de fauna e flora, faixas, constelações e marcas de expedição
const tat = (id, nome, tipo, cm, zonas, padrao, d) => add(id, 'tatuagem', nome, cm, zonas, padrao, d, { tipo });
tat('tat_samambaia_01', 'Fronde de samambaia', 'flora', [6, 14], [...Z.bracos, ...Z.tronco, ...Z.pernas], P('antebraco_d', [0.5, 0.5], 90), (t) => {
  const caule = bezier([0, -6.3], [-0.9, -2], [-0.6, 3], [0.6, 6.3], 40);
  tinta(t, caule, (u) => 0.12 - 0.07 * u);
  for (let i = 0; i < 14; i++) {
    const u = 0.06 + 0.065 * i, idx = Math.round(u * 40), p = caule[idx], q = caule[Math.min(40, idx + 1)];
    const ta = Math.atan2(q[1] - p[1], q[0] - p[0]), L = 2.5 * (1 - u) ** 0.8 + 0.3;
    for (const s of [-1, 1]) { const a = ta + s * 62 * grau, c = [p[0] + Math.cos(a) * L / 2, p[1] + Math.sin(a) * L / 2]; t.elipse(c, L / 2, 0.17 * L + 0.04, a, 1, 1.1); }
  }
});
tat('tat_pena_01', 'Pena de ave', 'fauna', [4, 13], [...Z.bracos, ...Z.tronco, ...Z.pernas, 'pescoco'], P('braco_d', [0.5, 0.5], 90), (t) => {
  const eixo = (y) => 0.25 * Math.sin((y + 6) / 12 * Math.PI);
  tinta(t, Array.from({ length: 25 }, (_, i) => [eixo(-6 + i / 2), -6 + i / 2]), (u) => 0.12 - 0.08 * u);
  for (let y = -4.2; y < 5.6; y += 0.34) {
    if (t.r() < 0.08) continue;
    const w = 1.5 * Math.sin(((y + 4.6) / 10.4) * Math.PI) ** 0.7 + 0.1;
    for (const s of [-1, 1]) tinta(t, [[eixo(y), y], [eixo(y) + s * w, y + 0.55 * w + 0.2]], 0.045);
  }
});
tat('tat_peixe_01', 'Peixe de rio', 'fauna', [12, 6], [...Z.bracos, ...Z.tronco, ...Z.pernas], P('antebraco_e', [0.5, 0.5]), (t) => {
  tinta(t, bezier([-5, 0], [-2.5, 3.4], [1.5, 2.2], [3.2, 0]), 0.1);
  tinta(t, bezier([-5, 0], [-2.5, -3.0], [1.5, -2.0], [3.2, 0]), 0.1);
  tinta(t, [[3.2, 0], [5.5, 1.8], [5.0, 0], [5.5, -1.8], [3.2, 0]], 0.1);
  t.disco([-3.6, 0.45], 0.3); tinta(t, curva([-2.5, 1.35], [-2.5, -1.2], 0.25), 0.08);
  tinta(t, [[-0.8, 1.85], [0.4, 2.7], [1.3, 1.55]], 0.08);
  for (let x = -1.6; x < 2.6; x += 0.9) for (let y = -0.8; y <= 0.9; y += 0.85) tinta(t, curva([x, y + 0.35], [x, y - 0.35], -0.35, 8), 0.05);
});
tat('tat_pegadas_01', 'Rastro de pegadas', 'fauna', [6, 14], [...Z.bracos, ...Z.tronco, ...Z.pernas], P('canela_e', [0.5, 0.5]), (t) => {
  [[-1.2, -4.6], [1.2, -0.2], [-1.2, 4.2]].forEach(([x, y]) => {
    t.elipse([x, y - 0.45], 0.95, 0.75, 0);
    [[-0.95, 0.5], [-0.35, 1.05], [0.35, 1.05], [0.95, 0.5]].forEach(([dx, dy]) => { t.elipse([x + dx, y + dy], 0.27, 0.36, dx * 0.4); t.seg([x + dx * 1.15, y + dy + 0.4], [x + dx * 1.3, y + dy + 0.75], 0.07, 0.02); });
  });
});
tat('tat_galhada_01', 'Galhada de cervo', 'fauna', [12, 10], [...Z.tronco, ...Z.bracos, ...Z.pernas], P('peito', [0.5, 0.5]), (t) => {
  for (const s of [-1, 1]) {
    const viga = bezier([s * 0.8, -4.2], [s * 4.8, -3.0], [s * 3.6, 1.0], [s * 5.2, 3.9], 32);
    tinta(t, viga, (u) => 0.24 - 0.15 * u);
    t.disco([s * 0.8, -4.2], 0.38);
    [[0.35, 2.0], [0.55, 2.3], [0.75, 1.7]].forEach(([u, L]) => { const p = viga[Math.round(u * 32)]; tinta(t, curva(p, [p[0] - s * 0.7, p[1] + L], s * -0.12, 10), (v) => 0.15 - 0.11 * v); });
  }
});
tat('tat_ramo_bagas_01', 'Ramo com bagas', 'flora', [10, 8], [...Z.bracos, ...Z.tronco, ...Z.pernas, 'pescoco'], P('ombro_e', [0.5, 0.5]), (t) => {
  const ramo = bezier([-4.3, -2.8], [-1.5, -2.8], [0.5, 2.8], [4.2, 2.6], 30);
  tinta(t, ramo, (u) => 0.13 - 0.07 * u);
  for (let i = 1; i < 9; i++) {
    const p = ramo[i * 3], s = i % 2 ? 1 : -1, a = s * 1.1 + (i % 3) * 0.1, L = 0.9;
    t.elipse([p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L], L, 0.3, a);
  }
  [[-2.2, -2.0], [0.8, 0.6], [3.3, 2.8]].forEach(([x, y]) => {
    for (let k = 0; k < 4; k++) { const c = [x + (k % 2) * 0.62 - 0.3, y - 0.6 - Math.floor(k / 2) * 0.58 + (k === 3 ? 0.1 : 0)]; t.disco(c, 0.36); t.disco([c[0] + 0.1, c[1] + 0.1], 0.09, 1, 1, 'sub'); }
  });
});
tat('tat_cogumelos_01', 'Cogumelos do bosque', 'flora', [7, 7], [...Z.bracos, ...Z.pernas, ...Z.tronco], P('coxa_e', [0.5, 0.5]), (t) => {
  const cog = (cx, cy, s) => {
    tinta(t, Array.from({ length: 21 }, (_, i) => [cx + 2.2 * s * Math.cos((i / 20) * Math.PI), cy + 1.7 * s * Math.sin((i / 20) * Math.PI)]), 0.1);
    tinta(t, [[cx - 2.2 * s, cy], [cx + 2.2 * s, cy]], 0.09);
    [[-0.9, 0.75, 0.32], [0.55, 1.05, 0.26], [1.3, 0.4, 0.2]].forEach(([dx, dy, r]) => t.disco([cx + dx * s, cy + dy * s], r * s));
    tinta(t, [[cx - 0.55 * s, cy], [cx - 0.65 * s, cy - 2.3 * s]], 0.09); tinta(t, [[cx + 0.55 * s, cy], [cx + 0.65 * s, cy - 2.3 * s]], 0.09);
  };
  cog(-0.8, 0.9, 1); cog(2.0, -1.3, 0.55);
  tinta(t, curva([-3.2, -2.9], [3.2, -2.9], 0.02), 0.08);
});
tat('tat_libelula_01', 'Libélula', 'fauna', [10, 8], [...Z.bracos, ...Z.tronco, 'pescoco', ...Z.maos], P('ombro_d', [0.5, 0.5]), (t) => {
  tinta(t, [[0, 1.0], [0, -3.4]], (u) => 0.16 - 0.08 * u);
  for (let y = 0.4; y > -3.2; y -= 0.5) tinta(t, [[-0.2, y], [0.2, y]], 0.04);
  t.elipse([0, 1.4], 0.35, 0.55); t.disco([0, 2.25], 0.36);
  for (const s of [-1, 1]) {
    for (const [cx, cy, rx, ry, a] of [[2.4, 1.95, 2.3, 0.55, 12], [2.2, 0.9, 2.0, 0.5, -10]]) {
      t.elipse([s * cx, cy], rx, ry, s * a * grau, 1, 1.1, 0.06);
      const d = rot([rx * 0.8, 0], s * a * grau); tinta(t, [[s * cx - d[0], cy - d[1]], [s * cx + d[0], cy + d[1]]], 0.035);
    }
  }
});
// faixas: 7 cm, o que cabe na frente do braço (a zona não dá a volta no membro); as pontas somem na janela
const faixa = (t, desenho) => { const L = t.wcm / 2 + 0.3; tinta(t, [[-L, -1.0], [L, -1.0]], 0.09); tinta(t, [[-L, 1.0], [L, 1.0]], 0.09); desenho(L); };
tat('tat_faixa_espinhos_01', 'Faixa de espinhos', 'faixa', [7, 2.6], [...Z.bracos, ...Z.pernas, 'pescoco'], P('braco_d', [0.85, 0.5], 90), (t) => faixa(t, (L) => {
  for (let x = -L; x < L; x += 0.9) { t.poli([[x, -0.9], [x + 0.7, -0.9], [x + 0.35, 0.7]]); t.poli([[x + 0.3, 0.9], [x + 0.75, 0.9], [x + 0.52, 0.32]]); }
}));
tat('tat_faixa_ondas_01', 'Faixa de ondas do rio', 'faixa', [7, 2.6], [...Z.bracos, ...Z.pernas, 'pescoco'], P('antebraco_e', [0.85, 0.5], 90), (t) => faixa(t, (L) => {
  tinta(t, Array.from({ length: 61 }, (_, i) => { const x = -L + (i * 2 * L) / 60; return [x, 0.45 * Math.sin((x / 2.2) * Math.PI * 2)]; }), 0.1);
  for (let x = -L + 0.5; x < L; x += 1.1) t.disco([x, Math.sin((x / 2.2) * Math.PI * 2) > 0 ? -0.55 : 0.55], 0.12);
}));
tat('tat_faixa_divisas_01', 'Faixa de divisas', 'faixa', [7, 2.6], [...Z.bracos, ...Z.pernas, 'pescoco'], P('coxa_d', [0.5, 0.8]), (t) => faixa(t, (L) => {
  for (let x = -L; x < L; x += 0.85) tinta(t, [[x, -0.72], [x + 0.5, 0], [x, 0.72]], 0.09);
}));
const constelacao = (t, n, w, h, orbita) => {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push([(t.r() - 0.5) * 0.78 * w, (t.r() - 0.5) * 0.72 * h]);
  pts.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < n; i++) tinta(t, [pts[i - 1], pts[i]], 0.035);
  tinta(t, [pts[2], pts[n - 2]], 0.035);
  for (const p of pts) { t.disco(p, 0.38, 1, 1, 'sub'); const r = 0.14 + 0.12 * t.r(); t.disco(p, r); t.seg([p[0] - r * 2.6, p[1]], [p[0] + r * 2.6, p[1]], 0.035, 0.035); t.seg([p[0], p[1] - r * 2.6], [p[0], p[1] + r * 2.6], 0.035, 0.035); }
  if (orbita) for (let a = 200; a < 340; a += 6) t.disco([Math.cos(a * grau) * 0.44 * w, 0.2 * h + Math.sin(a * grau) * 0.62 * h], 0.06);
};
tat('tat_constelacao_01', 'Constelação do caçador errante', 'constelacao', [10, 8], [...Z.tronco, ...Z.bracos, 'pescoco'], P('costas', [0.5, 0.75]), (t) => constelacao(t, 7, 10, 8, false));
tat('tat_constelacao_02', 'Constelação com órbita', 'constelacao', [12, 10], [...Z.tronco, ...Z.bracos], P('peito', [0.7, 0.6]), (t) => constelacao(t, 9, 12, 10, true));
tat('tat_exp_montanhas_01', 'Marca de expedição: serras', 'expedicao', [12, 5], [...Z.bracos, ...Z.tronco, ...Z.pernas], P('antebraco_d', [0.5, 0.5]), (t) => {
  tinta(t, [[-5.5, -1.6], [-3.6, 0.6], [-2.6, -0.4], [-0.6, 2.0], [1.0, 0.2], [2.4, 1.2], [4.0, -0.6], [5.5, -1.6]], 0.11);
  tinta(t, [[-1.2, 1.3], [-0.6, 2.0], [0.0, 1.35]], 0.06); tinta(t, [[-4.0, 0.15], [-3.6, 0.6], [-3.2, 0.15]], 0.06);
  tinta(t, [[-5.5, -1.6], [5.5, -1.6]], 0.07);
  for (let x = -5.2; x < 5.2; x += 0.8) tinta(t, [[x, -2.1], [x + 0.4, -2.1]], 0.06);
  t.elipse([3.6, 1.7], 0.45, 0.45, 0, 1, 1.1, 0.06);
});
tat('tat_exp_contagem_01', 'Marca de expedição: contagem de caçadas', 'expedicao', [10, 4], [...Z.bracos, ...Z.tronco, ...Z.maos, ...Z.pernas], P('antebraco_e', [0.5, 0.5]), (t) => {
  tinta(t, [[-4.4, 1.4], [4.6, 1.4]], 0.07); tinta(t, [[-4.4, -1.4], [4.6, -1.4]], 0.07);
  t.poli([[-4.7, 0.7], [-3.7, 0], [-4.7, -0.7]]);
  for (let g = 0; g < 3; g++) {
    const x0 = -2.9 + g * 2.5, n = g === 2 ? 2 : 4;
    for (let i = 0; i < n; i++) tinta(t, [[x0 + i * 0.42, -0.9], [x0 + i * 0.42 + 0.05, 0.9]], 0.07);
    if (n === 4) tinta(t, [[x0 - 0.3, -0.7], [x0 + 1.55, 0.7]], 0.07);
  }
});

// pinturas: pigmentos sugeridos ocre, carvão, argila e índigo (a cor final vem da linha 21 da paleta)
const pin = (id, nome, tipo, pigmento, cm, zonas, padrao, d) => add(id, 'pintura', nome, cm, zonas, padrao, d, { tipo, pigmento });
const ox = MR.olhoX;
pin('pin_mascara_olhos', 'Máscara dos olhos', 'mascara', 'carvao', [13, 4.5], ['rosto'], P('rosto', uvR(0, MR.olhoT)), (t) => pincel(t, curva([-6.1, 0.2], [6.1, 0.2], -0.02), (u) => 1.55 * (0.4 + 0.6 * Math.sin(Math.PI * u) ** 0.35)));
pin('pin_listras_rosto', 'Listras nas bochechas', 'listras', 'ocre', [13, 6], ['rosto'], P('rosto', uvR(0, MR.olhoT - 3.1)), (t) => { for (const s of [-1, 1]) for (const x of [ox - 1.3, ox - 0.45, ox + 0.4]) pincel(t, curva([s * x, 2.0], [s * (x - 0.2), -2.3], 0.02), (u) => 0.26 * (1 - 0.4 * u)); });
pin('pin_pontos_rosto', 'Pontos nas maçãs do rosto', 'pontos', 'argila', [13, 3], ['rosto'], P('rosto', uvR(0, MR.olhoT - 2.0)), (t) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let r = 0; r < 2; r++) pintar(t, [s * (2.6 + i * 0.7 + r * 0.35), 0.5 - r * 0.7 - i * 0.12], 0.2, 0.2); });
pin('pin_queixo', 'Queixo tingido', 'mascara', 'carvao', [7, 5], ['rosto'], P('rosto', uvR(0, MR.queixoT + 2.6)), (t) => { pintar(t, [0, 0.5], 1.9, 0.18, 0.86, [1.25, 0.8]); for (const x of [-1.2, 0, 1.2]) pincel(t, [[x, -0.5], [x + 0.05, -2.1]], (u) => 0.3 * (1 - 0.7 * u)); });
pin('pin_faixa_testa', 'Faixa na testa', 'listras', 'indigo', [9.6, 2.6], ['testa', 'rosto'], P('testa', [0.5, 0.5]), (t) => pincel(t, curva([-4.4, 0], [4.4, 0], -0.02), (u) => 0.7 * (0.6 + 0.4 * Math.sin(Math.PI * u) ** 0.3)));
pin('pin_olheiras', 'Traços sob os olhos', 'mascara', 'carvao', [13, 2.5], ['rosto'], P('rosto', uvR(0, MR.olhoT - 1.6)), (t) => { for (const s of [-1, 1]) pincel(t, curva([s * (ox - 1.5), 0.2], [s * (ox + 1.3), 0.3], s * -0.05), (u) => 0.5 * (0.5 + 0.5 * Math.sin(Math.PI * u))); });
pin('pin_mao_espalmada', 'Marca de mão espalmada', 'maos', 'ocre', [10, 12], [...Z.tronco, ...Z.pernas], P('peito', [0.3, 0.5]), (t) => {
  pintar(t, [0, -2.3], 2.4, 0.12, 0.88, [1, 1.15]);
  [[-1.85, 2.7], [-0.62, 4.2], [0.62, 4.0], [1.85, 3.0]].forEach(([x, y]) => pincel(t, [[x * 0.8, -0.5], [x, y]], 0.55, 0.9));
  pincel(t, [[2.0, -2.5], [3.9, 0.3]], 0.6, 0.9);
});
pin('pin_dedos_riscos', 'Riscos de dedos', 'listras', 'argila', [9, 18], [...Z.tronco, ...Z.pernas], P('costas', [0.5, 0.5]), (t) => {
  for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.6, f = t.r() * 9; pincel(t, Array.from({ length: 21 }, (_, j) => [x + 0.35 * Math.sin(j * 0.6 + f), 7.4 - j * 0.74 - (i % 2) * 0.4]), (u) => 0.5 * (1 - 0.55 * u), 0.9); }
});
pin('pin_camuflagem_manchas', 'Camuflagem em manchas', 'camuflagem', 'carvao', [20, 20], [...Z.tronco, ...Z.pernas], P('costas', [0.5, 0.5]), (t) => { for (let i = 0; i < 10; i++) pintar(t, [(t.r() - 0.5) * 13, (t.r() - 0.5) * 13], 1.4 + 1.6 * t.r(), 0.4, 0.82, [1 + 0.4 * t.r(), 1]); });
pin('pin_camuflagem_listras', 'Camuflagem em listras partidas', 'camuflagem', 'indigo', [20, 20], [...Z.tronco, ...Z.pernas], P('costas', [0.5, 0.5]), (t) => {
  for (let i = 0; i < 6; i++) {
    const y0 = -7.5 + i * 3, partes = 2 + (i % 2);
    for (let p = 0; p < partes; p++) { const x0 = -8 + p * (16 / partes) + t.r(), x1 = x0 + 16 / partes - 1.4; pincel(t, curva(rot([x0, y0], 30 * grau), rot([x1, y0 + 0.6], 30 * grau), 0.04), (u) => (0.7 + 0.4 * t.r()) * Math.sin(Math.PI * u) ** 0.4); }
  }
});
pin('pin_pontos_braco', 'Fileira de pontos', 'pontos', 'argila', [4, 13], [...Z.bracos, ...Z.pernas, 'peito'], P('braco_e', [0.6, 0.6], 90), (t) => { for (let i = 0; i < 7; i++) pintar(t, [(i % 2 ? 0.55 : -0.55), -5.4 + i * 1.8], 0.48, 0.18); });
pin('pin_faixas_braco', 'Três faixas', 'listras', 'ocre', [7, 10], [...Z.bracos, ...Z.pernas], P('braco_d', [0.4, 0.5], 90), (t) => { for (const y of [-3, 0, 3]) pincel(t, curva([-3.8, y], [3.8, y + 0.15], 0.01), 0.8); });
pin('pin_arco_peito', 'Arcos no peito', 'listras', 'ocre', [25, 10], ['peito', 'costas'], P('peito', [0.5, 0.55]), (t) => {
  for (const [r, xm] of [[17, 11.2], [15.2, 10]]) pincel(t, Array.from({ length: 31 }, (_, i) => { const x = -xm + (2 * xm * i) / 30; return [x, -14 + Math.sqrt(r * r - x * x)]; }), (u) => 0.65 * (0.4 + 0.6 * Math.sin(Math.PI * u) ** 0.3));
});
pin('pin_borrao_argila', 'Borrão de argila', 'mascara', 'argila', [14, 8], [...Z.tronco, ...Z.pernas, ...Z.bracos], P('coxa_e', [0.5, 0.45], 70), (t) => {
  pincel(t, curva([-5, -1.5], [5, 1.5], 0.05), (u) => 1.8 * (0.5 + 0.5 * Math.sin(Math.PI * u) ** 0.5), 0.72);
  for (let i = 0; i < 9; i++) { const o = (t.r() - 0.5) * 3.2; pincel(t, curva([-5.5 + t.r(), -1.4 + o], [5.5 - t.r(), 1.6 + o], 0.05), 0.08, 0.85); }
});
pin('pin_maos_tingidas', 'Dorso da mão tingido', 'maos', 'indigo', [7, 6], Z.maos, P('mao_e', [0.5, 0.5]), (t) => {
  const f = t.r() * 20;
  t.campo([-3.5, -3, 3.5, 3], (x, y) => Math.max(Math.abs(x) - 2.9, Math.abs(y) - 2.4) - 0.35 * t.n(x * 1.4 + f, y * 1.4), (x, y) => 0.86 * (0.75 + 0.25 * t.n(x * 2 + f, y * 2)), 3);
});

// marcas naturais: derivam da pele (linha 0)
const nat = (id, nome, tipo, cm, zonas, padrao, d, mistura = 'escurecer', tom = 16, opacidade = 1) => add(id, 'natural', nome, cm, zonas, padrao, d, { tipo, mistura, tom, opacidade });
const SARDAS_T = 0.3; // centro do carimbo de sardas no rosto (cm, local): ponte do nariz entre os olhos, bochechas abaixo
const ROSTO_SARDAS = (sx, sy) => (x, y) => clamp(gauss(x, y, 0, MR.olhoT - 1.0 - SARDAS_T, 1.1 * sx, 0.8 * sy) + gauss(x, y, -(ox - 1.0), MR.olhoT - 3.4 - SARDAS_T, 1.6 * sx, 1.1 * sy) + gauss(x, y, ox - 1.0, MR.olhoT - 3.4 - SARDAS_T, 1.6 * sx, 1.1 * sy), 0, 1);
nat('sardas_01', 'Sardas leves no nariz e bochechas', 'sardas', [13, 6], ['rosto'], P('rosto', uvR(0, SARDAS_T)), (t) => sardas(t, 70, ROSTO_SARDAS(1, 1)), 'escurecer', 16, 0.7);
nat('sardas_02', 'Sardas densas no rosto', 'sardas', [13, 7], ['rosto'], P('rosto', uvR(0, SARDAS_T)), (t) => sardas(t, 190, ROSTO_SARDAS(1.5, 1.4)), 'escurecer', 16, 0.75);
nat('sardas_03', 'Sardas nos ombros', 'sardas', [27, 16], Z.tronco, P('costas', [0.5, 0.75]), (t) => sardas(t, 300, (x, y) => clamp(gauss(x, y, -8, 2, 5, 4) + gauss(x, y, 8, 2, 5, 4) + 0.3 * gauss(x, y, 0, 3, 6, 3), 0, 1), 0.08, 0.2), 'escurecer', 16, 0.7);
nat('sardas_04', 'Sardas nos braços', 'sardas', [6, 14], Z.bracos, P('braco_e', [0.6, 0.6], 90), (t) => sardas(t, 110, (x, y) => 0.25 + 0.6 * sstep(-7, 6, y), 0.07, 0.17), 'escurecer', 16, 0.65);
const pintas = [
  ['pinta_01', 'Pinta redonda', [1.2, 1.2], (t) => t.disco([0, 0], 0.17, 0.95, 2)],
  ['pinta_02', 'Pinta saliente', [1.6, 1.6], (t) => { t.disco([0, 0], 0.45, 0.25, 6); t.disco([0, 0], 0.28, 0.9, 2.4); }],
  ['pinta_03', 'Pinta oval', [1.2, 1.2], (t) => t.elipse([0, 0], 0.3, 0.19, 0.5, 0.9, 2)],
  ['pinta_04', 'Pinta irregular', [1.2, 1.2], (t) => t.mancha([0, 0], 0.25, 0.35, 0.88, 2)],
  ['pinta_05', 'Par de pintas', [1.6, 1.2], (t) => { t.disco([-0.3, 0.1], 0.15, 0.92, 2); t.disco([0.35, -0.12], 0.11, 0.85, 2); }],
  ['pinta_06', 'Pinta plana clara', [1.6, 1.6], (t) => t.mancha([0, 0], 0.42, 0.2, 0.45, 4)],
  ['pinta_07', 'Pinta pequena escura', [1.2, 1.2], (t) => t.disco([0, 0], 0.1, 1, 1.6)],
  ['pinta_08', 'Trio de pintas', [1.6, 1.6], (t) => { t.disco([-0.4, -0.2], 0.12, 0.9, 2); t.disco([0.1, 0.35], 0.1, 0.85, 2); t.disco([0.45, -0.25], 0.14, 0.9, 2); }],
];
const todas = [...Z.rosto, 'pescoco', ...Z.tronco, ...Z.bracos, ...Z.maos, ...Z.pernas];
pintas.forEach(([id, nome, cm, d], i) => nat(id, nome, 'pinta', cm, todas, P(['bochecha_e', 'pescoco', 'peito', 'rosto', 'costas', 'antebraco_d', 'bochecha_d', 'coxa_e'][i], [0.5, 0.5]), d, 'escurecer', 16 - (i % 3) * 2, 1));
nat('mancha_nasc_01', 'Mancha café com leite', 'mancha_nascenca', [5, 4], todas.filter((z) => z !== 'rosto'), P('peito', [0.7, 0.4]), (t) => t.mancha([0, 0], 1.5, 0.25, 0.55, 5, 'max', [1.2, 1]), 'escurecer', 18, 0.8);
nat('mancha_nasc_02', 'Mancha de nascença recortada', 'mancha_nascenca', [8, 6], [...Z.tronco, ...Z.pernas, ...Z.bracos], P('costas', [0.3, 0.3]), (t) => { for (let i = 0; i < 4; i++) t.mancha([(t.r() - 0.5) * 3.5, (t.r() - 0.5) * 2.4], 1.0 + 0.5 * t.r(), 0.35, 0.5, 4); }, 'escurecer', 18, 0.8);
nat('mancha_nasc_03', 'Grupo de manchas pequenas', 'mancha_nascenca', [4, 4], todas, P('pescoco', [0.3, 0.5]), (t) => { for (let i = 0; i < 6; i++) t.mancha([(t.r() - 0.5) * 2.4, (t.r() - 0.5) * 2.4], 0.22 + 0.25 * t.r(), 0.3, 0.55, 3); }, 'escurecer', 18, 0.8);
nat('mancha_nasc_04', 'Mancha ampla e tênue', 'mancha_nascenca', [12, 9], [...Z.tronco, ...Z.pernas], P('coxa_d', [0.5, 0.6]), (t) => t.mancha([0, 0], 3.4, 0.3, 0.42, 8, 'max', [1.25, 1]), 'escurecer', 20, 0.8);
const vitiligo = (t, n, w, h, rmin, rmax) => { for (let i = 0; i < n; i++) t.mancha([(t.r() - 0.5) * 0.6 * w, (t.r() - 0.5) * 0.6 * h], rmin + (rmax - rmin) * t.r(), 0.45, 0.95, 2.5); };
nat('vitiligo_01', 'Vitiligo nas mãos', 'vitiligo', [7, 6], [...Z.maos, ...Z.bracos], P('mao_d', [0.5, 0.5]), (t) => vitiligo(t, 4, 7, 6, 0.6, 1.2), 'clarear', 23, 0.9);
const VIT_T = -0.9; // centro do carimbo de vitiligo do rosto (cm, local)
nat('vitiligo_02', 'Vitiligo ao redor dos olhos e da boca', 'vitiligo', [13, 14], ['rosto'], P('rosto', uvR(0, VIT_T)), (t) => {
  for (const s of [-1, 1]) t.mancha([s * ox, MR.olhoT - VIT_T], 1.3, 0.4, 0.95, 2.5, 'max', [1.3, 1]);
  t.mancha([0, MR.bocaT - VIT_T], 1.5, 0.4, 0.95, 2.5, 'max', [1.4, 0.9]);
}, 'clarear', 23, 0.9);
nat('vitiligo_03', 'Vitiligo no corpo', 'vitiligo', [24, 17], [...Z.tronco, ...Z.pernas], P('peito', [0.5, 0.5]), (t) => vitiligo(t, 7, 24, 17, 1.4, 3.2), 'clarear', 23, 0.9);
for (const n of [1, 2, 3]) nat(`idade_linhas_0${n}`, `Linhas de idade, nível ${n}`, 'idade', [13, 17], ['rosto'], P('rosto', uvR(0, 0)), (t) => idade(t, n), 'escurecer', 14, 0.9);

// sobrancelhas: par, sobre a zona do rosto, logo acima dos olhos; G = posto do fio (densidade contínua)
const NOMES_SOB = { sob_reta: 'Reta', sob_arco_suave: 'Arco suave', sob_arco_alto: 'Arco alto', sob_angular: 'Angular', sob_grossa_reta: 'Grossa e reta', sob_fina: 'Fina', sob_cerrada: 'Cerrada', sob_descendente: 'Descendente', sob_ascendente: 'Ascendente', sob_falhada: 'Com falha' };
for (const [id, f] of Object.entries(FORMAS_SOB)) add(id, 'sobrancelha', NOMES_SOB[id], [12.8, 3.6], ['rosto'], P('rosto', uvR(0, MR.sobT)), (t) => sobrancelha(t, f), { mistura: 'tinta', tom: 12, opacidade: 1, densidade: true });
// sombras de barba: maxilar, queixo e buço, na zona do rosto (o queixo real, z = 1,442, fica 3 mm abaixo da zona)
for (const [id, nome] of [['bsb_por_fazer', 'Barba por fazer'], ['bsb_sombra_rala', 'Sombra de barba rala'], ['bsb_sombra_cerrada', 'Sombra de barba cerrada']])
  add(id, 'sombra_barba', nome, [13, 10], ['rosto'], P('rosto', uvR(0, BARBA_T)), (t) => barba(t, id), { mistura: 'tinta', tom: 12, opacidade: 1, densidade: true });

// ---------- parâmetros de cor por categoria ----------
const COR = {
  cicatriz: { linhaCor: 22, mistura: 'clarear', tom: 16, opacidade: 0.9 },
  tatuagem: { linhaCor: 20, mistura: 'tinta', tom: 16, opacidade: 0.92 },
  pintura: { linhaCor: 21, mistura: 'tinta', tom: 16, opacidade: 0.9 },
  natural: { linhaCor: 0 },
  sobrancelha: { linhaCor: 5 },
  sombra_barba: { linhaCor: 4 },
};
const MISTURA_CIC = { queimadura: 'escurecer', perfuracao: 'escurecer', mordida: 'escurecer' };

// ---------- geração ----------
const atlas = new Uint8Array(ATLAS * ATLAS * 3);
const itensAtlas = {};
C.forEach((it, i) => {
  const s = Math.min(MAXPX / Math.max(...it.cm), MAXPXCM), t = new Tela(it.cm[0], it.cm[1], s, hash32(it.id));
  it.desenho(t);
  t.janela();
  const x0 = (i % COLS) * CEL + Math.floor((CEL - t.w) / 2), y0 = Math.floor(i / COLS) * CEL + Math.floor((CEL - t.h) / 2);
  for (let j = 0; j < t.h; j++) for (let k = 0; k < t.w; k++) {
    const o = ((y0 + j) * ATLAS + x0 + k) * 3, idx = j * t.w + k;
    atlas[o] = Math.round(clamp(t.R[idx], 0, 1) * 255);
    atlas[o + 1] = it.densidade && atlas[o] > 0 ? Math.round(t.G[idx] * 255) : 0;
  }
  const cor = { ...COR[it.cat], ...(it.cat === 'cicatriz' && MISTURA_CIC[it.tipo] ? { mistura: MISTURA_CIC[it.tipo] } : {}) };
  for (const k of ['mistura', 'tom', 'opacidade']) if (it[k] !== undefined) cor[k] = it[k];
  it.cor = cor;
  itensAtlas[it.id] = { categoria: it.cat, rect: [x0, y0, t.w, t.h], cm: it.cm, zonas: it.zonas, ...cor, densidade: !!it.densidade, padrao: it.padrao };
});

const jsonAtlas = {
  versao: '1.0.0', imagem: 'atlas_decalques.png', tamanho: ATLAS,
  canais: { R: 'intensidade (alfa do carimbo)', G: 'posto do fio 0..1 (só sobrancelhas e sombras de barba; o fio aparece se G < densidade)', B: 'não usado' },
  convencao: 'rect = [x, y, largura, altura] em px, origem no topo esquerdo; cm = [largura, altura] físicas do carimbo; o topo do retângulo é o "para cima" do carimbo. As margens (2 px) têm R = 0.',
  cor: 'cor = paleta[linhaCor][coluna], coluna = tom (tinta), tom - 8 (escurecer) ou tom + 8 (clarear), limitada a 0..31. Natural: linha 0 (pele).',
  itens: itensAtlas,
};
const PIG = { ocre: { hex: '#b5742e' }, carvao: { hex: '#2b2724' }, argila: { hex: '#d6ccba' }, indigo: { hex: '#2d3f73' } };
const itemCatalogo = (it) => ({
  id: it.id, nome: it.nome, peso: 1, sexo: 'u', slot: it.cat,
  tags: [it.cat, it.tipo, it.regiao, it.pigmento].filter(Boolean),
  zonas: it.zonas, linhaCor: it.cor.linhaCor, mistura: it.cor.mistura, posicaoPadrao: it.padrao,
  ...(it.cat === 'cicatriz' ? { regiao: it.regiao, tipo: it.tipo } : {}),
  ...(it.pigmento ? { pigmentoSugerido: it.pigmento } : {}),
});
const catMarcas = {
  categoria: 'marcas', versao: '1.0.0', atlas: 'marcas/atlas_decalques.json',
  notas: 'Decalques sobre a UV do corpo. linhaCor: linha da paleta de cor.json; marcas naturais usam a linha 0 (pele). Pinturas: um pigmento por Hunter (linha 21); pigmentosSugeridos orienta o gerador. Ids estáveis: o catálogo só cresce.',
  pigmentosSugeridos: PIG,
  marcosRosto: { // uv local 0..1 da zona rosto, calculado dos marcos 3D reais e da âncora/meias medidas da zona (não da UV)
    olho_e: uvR(MARCOS.olho_e[0], MR.olhoT), olho_d: uvR(MARCOS.olho_d[0], MR.olhoT), boca: uvR(0, MR.bocaT), sobrancelhas: uvR(0, MR.sobT),
    buco: uvR(0, MR.bocaT + 1.2), queixo: uvR(0, Math.max(MR.queixoT, -ZONA_ROSTO.meiaA)), testa: uvR(0, Math.min(MR.testaT, ZONA_ROSTO.meiaA)),
  },
  itens: C.filter((it) => it.cat !== 'sobrancelha').map(itemCatalogo),
};
const catSob = {
  categoria: 'sobrancelhas', versao: '1.0.0', atlas: 'marcas/atlas_decalques.json',
  notas: 'Par de sobrancelhas em decalque sobre a zona rosto, cor da linha 5 (pigmento do cabelo, um pouco mais escuro). Densidade contínua de 0 a 1 em cosmetico.sobrancelhaDensidade (padrão 1).',
  itens: C.filter((it) => it.cat === 'sobrancelha').map(itemCatalogo),
};

const grava = (rel, dados) => { const p = join(SAIDA, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, dados); };
grava('marcas/atlas_decalques.png', escreverPNG(ATLAS, ATLAS, atlas, 3));
grava('marcas/atlas_decalques.json', JSON.stringify(jsonAtlas, null, 1) + '\n');
grava('catalogos/marcas.json', JSON.stringify(catMarcas, null, 1) + '\n');
grava('catalogos/sobrancelhas.json', JSON.stringify(catSob, null, 1) + '\n');
const cont = {};
for (const it of C) cont[it.cat] = (cont[it.cat] || 0) + 1;
console.log(JSON.stringify(cont));
