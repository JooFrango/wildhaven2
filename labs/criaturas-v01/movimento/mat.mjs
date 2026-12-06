// Matemática mínima do sintetizador: vetores [x,y,z], quaternions [x,y,z,w], matrizes coluna-maior (glTF).
export const v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
export const q = {
  id: () => [0, 0, 0, 1],
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ],
  inv: a => [-a[0], -a[1], -a[2], a[3]],
  eixo: (ax, ang) => { const s = Math.sin(ang / 2), n = v.norm(ax); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(ang / 2)]; },
  rot: (a, p) => { const t = q.mul(q.mul(a, [p[0], p[1], p[2], 0]), q.inv(a)); return [t[0], t[1], t[2]]; },
  norm: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); },
  angulo: (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))),
  /** Rotação mínima que leva a direção a para b. */
  entre: (a, b) => {
    const A = v.norm(a), B = v.norm(b), d = v.dot(A, B);
    if (d > 0.999999) return [0, 0, 0, 1];
    if (d < -0.999999) { let ax = v.cross([1, 0, 0], A); if (v.len(ax) < 1e-6) ax = v.cross([0, 1, 0], A); return q.eixo(ax, Math.PI); }
    const c = v.cross(A, B); return q.norm([c[0], c[1], c[2], 1 + d]);
  },
  /** Mantém o mesmo hemisfério de r (evita saltos de sinal nas curvas). */
  continuo: (a, r) => (a[0] * r[0] + a[1] * r[1] + a[2] * r[2] + a[3] * r[3] < 0 ? a.map(x => -x) : a),
};
/** Quaternion de uma matriz 3×3 (colunas já normalizadas) tirada de uma mat4 coluna-maior. */
export function qDeMat(m) {
  const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
  const a = m[0] / sx, b = m[4] / sy, c = m[8] / sz, d = m[1] / sx, e = m[5] / sy, f = m[9] / sz, g = m[2] / sx, h = m[6] / sy, i = m[10] / sz;
  const tr = a + e + i; let x, y, z, w;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (h - f) / s; y = (c - g) / s; z = (d - b) / s; }
  else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; w = (h - f) / s; x = s / 4; y = (b + d) / s; z = (c + g) / s; }
  else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; w = (c - g) / s; x = (b + d) / s; y = s / 4; z = (f + h) / s; }
  else { const s = Math.sqrt(1 + i - a - e) * 2; w = (d - b) / s; x = (c + g) / s; y = (f + h) / s; z = s / 4; }
  return q.norm([x, y, z, w]);
}
export const posDeMat = m => [m[12], m[13], m[14]];
export const transf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
/** Suavizações usadas nas poses-chave. */
export const ease = {
  lin: t => t,
  io: t => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)),
  out: t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 2,
  in: t => Math.min(1, Math.max(0, t)) ** 2,
};
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** Gerador pseudoaleatório determinístico (mulberry32). */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function semente(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
