// Síntese procedural ORIGINAL do kit de áudio (sem amostras de terceiros). Determinística (sementes fixas).
// Uso: node labs/audio-criaturas/tools/sintetizar.mjs   (rodar na raiz do repositório, depois de analisar-clipes.mjs)
// Saída: labs/audio-criaturas/kit/compartilhado/*.wav, kit/especies/<id>/*.wav e manifest/kit.json.
// shortcut: WAV PCM 16-bit mono 22,05 kHz porque não há codificador OGG nesta máquina; converter para OGG/Opus
// quando o kit for para o cliente jogável (o manifesto só guarda caminhos, então a troca não muda o resto).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const SR = 22050;
const LAB = "labs/audio-criaturas";
const OUT = path.join(process.cwd(), LAB, "kit");

// ---------------------------------------------------------------- primitivas
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = s => parseInt(crypto.createHash("md5").update(s).digest("hex").slice(0, 8), 16);
const buf = sec => new Float32Array(Math.max(1, Math.round(sec * SR)));
function biquad(x, type, f, q = 0.707) {
  const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
  else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
  else { b0 = al; b1 = 0; b2 = -al; } // passa-banda, ganho 0 dB no pico
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const noise = (sec, r) => { const b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = r() * 2 - 1; return b; };
const env = (b, fn) => { for (let i = 0; i < b.length; i++) b[i] *= fn(i / SR, i / b.length); return b; };
const decay = tau => (t) => Math.exp(-t / tau);
const bell = (atk, rel) => (t, u) => Math.min(1, t / atk) * Math.pow(1 - u, rel);
function mix(len, ...parts) { const o = buf(len); for (const [p, at = 0, g = 1] of parts) { const s = Math.round(at * SR); for (let i = 0; i < p.length && s + i < o.length; i++) o[s + i] += p[i] * g; } return o; }
function tone(sec, f, r = null, shape = "sin") { // f: número ou função(t,u)
  const b = buf(sec); let ph = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR, fr = typeof f === "function" ? f(t, i / b.length) : f; ph += 2 * Math.PI * fr / SR; b[i] = shape === "sin" ? Math.sin(ph) : Math.sin(ph) + 0.3 * Math.sin(2 * ph); }
  return b;
}
function grains(sec, n, r, fLo, fHi, gl = 0.003) { const o = buf(sec); for (let k = 0; k < n; k++) { const g = env(noise(gl, r), decay(gl / 3)); const bp = biquad(g, "bp", fLo + r() * (fHi - fLo), 2); const at = Math.round(r() * (o.length - bp.length)); for (let i = 0; i < bp.length; i++) o[at + i] += bp[i] * (0.5 + r()); } return o; }
const click = (r, f, len = 0.004) => biquad(env(noise(len, r), decay(len / 4)), "bp", f, 3);
const rms = b => Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length) || 1e-9;
function normalize(b, dbfs) { // RMS alvo, depois limita o pico a −1 dBFS; fades de 2 ms contra estalos
  const g = Math.pow(10, dbfs / 20) / rms(b); let pk = 0; for (const v of b) pk = Math.max(pk, Math.abs(v * g));
  const lim = Math.min(g, g * 0.891 / (pk || 1)), f = Math.round(0.002 * SR);
  for (let i = 0; i < b.length; i++) b[i] *= lim * Math.min(1, i / f, (b.length - 1 - i) / f);
  return b;
}
function wav(b) {
  const o = Buffer.alloc(44 + b.length * 2);
  o.write("RIFF", 0); o.writeUInt32LE(36 + b.length * 2, 4); o.write("WAVEfmt ", 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22);
  o.writeUInt32LE(SR, 24); o.writeUInt32LE(SR * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(b.length * 2, 40);
  for (let i = 0; i < b.length; i++) o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b[i])) * 32767), 44 + i * 2);
  return o;
}

// ---------------------------------------------------------------- foley compartilhado (receitas)
const F = {
  passo_casco: r => mix(0.16, [env(tone(0.12, (t) => 95 - 160 * t), decay(0.03)), 0, 0.9], [click(r, 2200 + r() * 600, 0.006), 0, 0.6], [click(r, 1600 + r() * 500, 0.005), 0.012 + r() * 0.01, 0.4]),
  passo_pata: r => mix(0.14, [env(biquad(noise(0.12, r), "lp", 420 + r() * 200), decay(0.035)), 0, 1], [env(tone(0.09, 62 + r() * 10), decay(0.025)), 0, 0.6]),
  passo_garra: r => mix(0.15, [env(biquad(noise(0.1, r), "lp", 500), decay(0.03)), 0, 0.8], [click(r, 4200 + r() * 1500), 0.01, 0.5], [click(r, 5000 + r() * 1500), 0.025 + r() * 0.015, 0.4]),
  passo_ave: r => mix(0.1, [env(tone(0.04, 210), decay(0.01)), 0, 0.4], [env(biquad(noise(0.06, r), "bp", 3800 + r() * 900, 1.2), bell(0.004, 2)), 0.004, 0.7]),
  passo_quitina: r => { const n = 2 + Math.floor(r() * 3); const parts = []; for (let k = 0; k < n; k++) parts.push([click(r, 3000 + r() * 3500, 0.003), k * (0.006 + r() * 0.018), 0.6 + r() * 0.4]); return mix(0.1, ...parts); },
  solo_terra: r => biquad(grains(0.09, 10, r, 600, 2400, 0.003), "lp", 2600),
  solo_areia: r => mix(0.16, [env(biquad(noise(0.15, r), "bp", 2400 + r() * 800, 0.8), bell(0.01, 2)), 0, 0.6], [grains(0.12, 14, r, 1500, 4500, 0.002), 0.01, 0.5]),
  solo_vegetacao: r => env(biquad(biquad(noise(0.24, r), "hp", 2200), "lp", 7000), (t, u) => bell(0.02, 1.5)(t, u) * (0.5 + 0.5 * Math.abs(Math.sin(t * 90 + r()))) ),
  solo_agua: r => { const parts = [[env(biquad(noise(0.15, r), "bp", 1400, 0.7), decay(0.04)), 0, 0.9]]; for (let k = 0; k < 4; k++) { const f0 = 450 + r() * 700; parts.push([env(tone(0.025, (t) => f0 + 9000 * t), decay(0.008)), 0.02 + r() * 0.12, 0.3]); } return mix(0.2, ...parts); },
  sopro: r => { const d = 0.22 + r() * 0.08; return env(biquad(noise(d, r), "bp", 500 + r() * 400, 1.2), bell(d * 0.45, 2.2)); },
  estalo: r => mix(0.08, [click(r, 2600 + r() * 600, 0.005), 0, 1], [env(tone(0.04, 160 + r() * 40), decay(0.01)), 0.002, 0.7]),
  impacto_mordida: r => mix(0.2, [env(biquad(noise(0.15, r), "lp", 900), decay(0.04)), 0, 1], [env(tone(0.1, 90), decay(0.03)), 0, 0.8], [grains(0.08, 8, r, 1200, 3500, 0.004), 0.01, 0.6]),
  impacto_garra: r => { const parts = []; for (let k = 0; k < 3; k++) parts.push([env(biquad(noise(0.05, r), "bp", 1500 + r() * 2500, 1.5), bell(0.004, 1.5)), k * (0.025 + r() * 0.015), 0.9]); parts.push([env(tone(0.08, 85), decay(0.025)), 0, 0.5]); return mix(0.18, ...parts); },
  impacto_golpe: r => mix(0.3, [env(tone(0.25, (t) => 70 - 60 * t), decay(0.06)), 0, 1], [env(biquad(noise(0.2, r), "lp", 450), decay(0.05)), 0, 0.9]),
  impacto_ferrao: r => mix(0.12, [click(r, 3500, 0.004), 0, 1], [env(biquad(noise(0.06, r), "bp", 1200, 2), decay(0.015)), 0.004, 0.7]),
  impacto_pinca: r => mix(0.16, [click(r, 2000, 0.006), 0, 1], [grains(0.1, 10, r, 800, 2600, 0.004), 0.008, 0.8], [env(tone(0.06, 120), decay(0.02)), 0, 0.5]),
  queda: r => mix(0.5, [env(tone(0.35, (t) => 55 - 40 * t), decay(0.09)), 0, 1], [env(biquad(noise(0.3, r), "lp", 600), decay(0.08)), 0, 0.9], [biquad(grains(0.3, 20, r, 500, 2000, 0.004), "lp", 2200), 0.03, 0.6]),
  asa: r => { const d = 0.13 + r() * 0.04; return env(biquad(noise(d, r), "lp", 900 + r() * 300), (t, u) => bell(0.012, 2)(t, u) * (0.7 + 0.3 * Math.sin(t * 2 * Math.PI * 38))); },
  vento: r => env(biquad(noise(1.2, r), "bp", 600, 0.6), (t, u) => Math.sin(Math.PI * u)),
  penas: r => env(biquad(noise(0.26, r), "hp", 3000), (t, u) => bell(0.03, 1.4)(t, u) * (0.6 + 0.4 * Math.abs(Math.sin(t * 70)))),
  mastigar: r => biquad(grains(0.16, 9, r, 900, 3000, 0.006), "lp", 3500),
  bicada: r => mix(0.06, [click(r, 1800 + r() * 400, 0.008), 0, 1], [env(tone(0.03, 620), decay(0.006)), 0, 0.6]),
  beber: r => { const parts = []; for (let k = 0; k < 3; k++) { const f0 = 550 + r() * 200; parts.push([env(tone(0.02, (t) => f0 + 25000 * t), decay(0.006)), k * 0.07 + r() * 0.02, 0.7], [env(biquad(noise(0.02, r), "bp", 1200, 1), decay(0.005)), k * 0.07, 0.3]); } return mix(0.24, ...parts); },
  cavar: r => mix(0.24, [env(biquad(noise(0.22, r), "lp", 1400), bell(0.01, 1.6)), 0, 0.8], [grains(0.2, 16, r, 500, 2000, 0.004), 0.01, 0.8]),
  farejar: r => { const parts = []; const n = 2 + Math.floor(r() * 2); for (let k = 0; k < n; k++) parts.push([env(biquad(noise(0.07, r), "bp", 1800 + r() * 800, 1.2), bell(0.01, 1.5)), k * 0.1, 0.9]); return mix(0.35, ...parts); },
  farfalhar: r => env(biquad(biquad(noise(0.3, r), "hp", 1400), "lp", 5000), (t, u) => bell(0.03, 1.3)(t, u) * (0.5 + 0.5 * Math.abs(Math.sin(t * 55 + r() * 3)))),
  respiracao: r => mix(1.1, [env(biquad(noise(0.45, r), "bp", 900, 0.8), (t, u) => Math.sin(Math.PI * u)), 0, 0.6], [env(biquad(noise(0.55, r), "lp", 1100), (t, u) => Math.sin(Math.PI * u) ** 1.5), 0.5, 1]),
  areia_deslize: r => mix(0.7, [env(biquad(noise(0.65, r), "bp", 1500, 0.6), (t, u) => Math.sin(Math.PI * u)), 0, 0.8], [grains(0.6, 40, r, 1200, 4000, 0.002), 0.03, 0.4]),
  areia_mergulho: r => mix(0.8, [env(biquad(noise(0.7, r), "lp", 1200), bell(0.04, 1.8)), 0, 1], [grains(0.6, 50, r, 600, 3000, 0.003), 0.02, 0.7], [env(tone(0.4, 50), decay(0.1)), 0, 0.5]),
  nado: r => mix(0.4, [env(biquad(noise(0.3, r), "bp", 900, 0.7), bell(0.05, 1.4)), 0, 0.9], [F.solo_agua(r), 0.05, 0.4]),
  escamas: r => env(biquad(noise(0.5, r), "bp", 3500, 0.9), (t, u) => Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.abs(Math.sin(t * 130)))),
  seda: r => env(biquad(noise(0.3, r), "hp", 5500), (t, u) => Math.sin(Math.PI * u) * 0.8),
};
// nível (RMS dBFS) por grupo: passada próxima < chamado < rugido
const LEVEL = { passo: -27, solo: -31, sopro: -25, estalo: -22, impacto: -18, queda: -19, asa: -25, vento: -32, foley: -28, voz_chamado: -18, voz_ameaca: -16, voz_dor: -18, voz_morte: -19, voz_rugido: -12 };
const group = id => id.startsWith("passo") ? "passo" : id.startsWith("solo") ? "solo" : id.startsWith("impacto") ? "impacto" : LEVEL[id] !== undefined ? id : "foley";
const VARIANTS = id => /^passo|^solo/.test(id) ? 6 : /^(mastigar|asa|sopro|impacto)/.test(id) ? 4 : 3;
// distâncias de audição no laboratório (m): referência e máximo
const DIST = { passo: [1.5, 25], solo: [1.5, 20], sopro: [2, 30], estalo: [2, 30], impacto: [3, 50], queda: [3, 60], asa: [2, 40], vento: [2, 30], foley: [1, 15], voz_chamado: [5, 150], voz_ameaca: [4, 100], voz_dor: [4, 100], voz_morte: [4, 80], voz_rugido: [12, 350] };

// ---------------------------------------------------------------- vozes (fonte-filtro)
function voice(spec, r) {
  const { dur, f0, rough = 0, roughHz = 30, jitter = 0.01, vib = 0, vibHz = 6, formants, breath = 0.1, sub = 0, nh = 40, atk = 0.03, rel = 1.5 } = spec;
  const b = buf(dur); let ph = 0, jit = 0;
  const maxH = Math.max(1, Math.min(nh, Math.floor(SR * 0.45 / Math.max(20, typeof f0 === "function" ? f0(0, 0) : f0))));
  for (let i = 0; i < b.length; i++) {
    const t = i / SR, u = i / b.length;
    if (i % 64 === 0) jit = (r() * 2 - 1) * jitter;
    const f = (typeof f0 === "function" ? f0(t, u) : f0) * (1 + jit + vib * Math.sin(2 * Math.PI * vibHz * t));
    ph += 2 * Math.PI * f / SR;
    let s = 0; for (let h = 1; h <= maxH; h++) s += Math.sin(h * ph) / Math.pow(h, 1.1);
    if (sub) s += sub * Math.sin(ph / 2);
    b[i] = s * (1 - rough + rough * (0.5 + 0.5 * Math.sin(2 * Math.PI * roughHz * t)));
  }
  const n = noise(dur, r); for (let i = 0; i < b.length; i++) b[i] = b[i] * 0.3 + n[i] * breath;
  const out = buf(dur);
  for (const [ff, q, g] of formants) { const y = biquad(b, "bp", ff, q); for (let i = 0; i < out.length; i++) out[i] += y[i] * g; }
  return env(out, bell(atk, rel));
}
const hiss = (dur, f, r, rel = 1.4) => env(biquad(biquad(noise(dur, r), "bp", f, 0.9), "hp", f * 0.5), bell(0.02, rel));
const chirp = (dur, f0, f1, r, harm = 0.25) => env(tone(dur, (t, u) => f0 + (f1 - f0) * u + 40 * Math.sin(t * 2 * Math.PI * 30)).map((v, i, a) => v + harm * Math.sin(2 * Math.asin(Math.max(-1, Math.min(1, v))))), bell(0.005, 1.6));
function stridulate(dur, rate, f, r) { const parts = []; for (let t = 0; t < dur - 0.01; t += 1 / rate * (0.8 + r() * 0.4)) parts.push([click(r, f * (0.8 + r() * 0.4), 0.004), t, 0.6 + r() * 0.4]); return env(mix(dur, ...parts), bell(0.02, 0.8)); }
const seq = (dur, ...items) => mix(dur, ...items.map(([b, at, g]) => [b, at, g ?? 1]));

// presets: cada tipo → função (k, p, r) onde k = fator de altura pela massa (1 = massa nominal), p = variação 0..1
const VOZ = {
  ave_pequena: { m: 3, chamado: (k, p, r) => seq(0.5, [chirp(0.09, 2600 * k, 4200 * k, r), 0], [chirp(0.08, 2800 * k, 4400 * k, r), 0.14 + p * 0.05], [chirp(0.12, 3000 * k, 3600 * k, r), 0.3]), ameaca: (k, p, r) => env(biquad(noise(0.35, r), "bp", 3200 * k, 2), (t, u) => bell(0.01, 1)(t, u) * (0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 45))), dor: (k, p, r) => chirp(0.14, 4200 * k, 2600 * k, r, 0.5), morte: (k, p, r) => env(chirp(0.5, 3400 * k, 1400 * k, r), bell(0.01, 3)) },
  ave_grande: { m: 6, chamado: (k, p, r) => voice({ dur: 0.45, f0: 190 * k, rough: 0.5, roughHz: 40, breath: 0.6, formants: [[700, 4, 1], [1500, 5, 0.7], [2600, 6, 0.4]] }, r), ameaca: (k, p, r) => hiss(0.7, 3000 * k, r), dor: (k, p, r) => voice({ dur: 0.3, f0: (t, u) => 420 * k - 150 * u, rough: 0.4, breath: 0.5, formants: [[900, 4, 1], [1900, 5, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 0.7, f0: (t, u) => 200 * k - 90 * u, rough: 0.6, breath: 0.7, formants: [[650, 4, 1], [1400, 5, 0.5]], rel: 2.5 }, r) },
  roedor: { m: 4, chamado: (k, p, r) => seq(0.32, [env(tone(0.09, (t, u) => (2800 + 600 * Math.sin(u * Math.PI)) * k), bell(0.005, 1.4)), 0], [env(tone(0.09, (t, u) => (3000 + 500 * Math.sin(u * Math.PI)) * k), bell(0.005, 1.4)), 0.15]), ameaca: (k, p, r) => stridulate(0.4, 28, 3000 * k, r), dor: (k, p, r) => env(tone(0.18, (t, u) => (3600 - 900 * u) * k, r, "h"), bell(0.005, 1.2)), morte: (k, p, r) => env(tone(0.4, (t, u) => (3000 - 1600 * u) * k, r, "h"), bell(0.01, 3)) },
  roedor_grande: { m: 80, chamado: (k, p, r) => seq(0.5, [env(tone(0.22, (t, u) => (1250 + 250 * Math.sin(u * Math.PI)) * k), bell(0.01, 1.2)), 0, 0.8], [hiss(0.12, 1400 * k, r), 0.02, 0.3]), ameaca: (k, p, r) => seq(0.6, [stridulate(0.35, 22, 2200 * k, r), 0], [voice({ dur: 0.35, f0: 95 * k, rough: 0.6, breath: 0.4, formants: [[500, 4, 1], [1200, 5, 0.4]] }, r), 0.2]), dor: (k, p, r) => voice({ dur: 0.3, f0: (t, u) => 900 * k - 300 * u, breath: 0.3, formants: [[1200, 4, 1], [2400, 5, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 0.8, f0: (t, u) => 500 * k - 250 * u, breath: 0.6, formants: [[900, 4, 1], [2000, 5, 0.4]], rel: 2.5 }, r) },
  canideo: { m: 55, chamado: (k, p, r) => seq(0.6, [voice({ dur: 0.16, f0: 380 * k, rough: 0.2, breath: 0.3, formants: [[650, 5, 1], [1450, 6, 0.7], [2500, 6, 0.3]] }, r), 0], [voice({ dur: 0.18, f0: 360 * k, rough: 0.2, breath: 0.3, formants: [[650, 5, 1], [1450, 6, 0.7]] }, r), 0.3]), ameaca: (k, p, r) => voice({ dur: 1.3, f0: (t) => 85 * k + 8 * Math.sin(t * 9), rough: 0.75, roughHz: 28, sub: 0.4, breath: 0.35, formants: [[420, 3, 1], [1000, 4, 0.6], [2200, 5, 0.25]], atk: 0.15, rel: 0.8 }, r), dor: (k, p, r) => voice({ dur: 0.35, f0: (t, u) => 800 * k - 350 * u, breath: 0.2, formants: [[900, 4, 1], [2000, 5, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 0.9, f0: (t, u) => 450 * k - 200 * u, vib: 0.03, breath: 0.5, formants: [[700, 4, 1], [1600, 5, 0.4]], rel: 2.2 }, r) },
  felino: { m: 80, chamado: (k, p, r) => seq(0.7, [voice({ dur: 0.25, f0: 120 * k, rough: 0.5, breath: 0.6, formants: [[500, 3, 1], [1100, 4, 0.5]] }, r), 0], [voice({ dur: 0.25, f0: 115 * k, rough: 0.5, breath: 0.6, formants: [[500, 3, 1], [1100, 4, 0.5]] }, r), 0.35]), ameaca: (k, p, r) => mix(1.4, [voice({ dur: 1.3, f0: (t) => 70 * k + 6 * Math.sin(t * 7), rough: 0.8, roughHz: 24, sub: 0.5, breath: 0.4, formants: [[380, 3, 1], [900, 4, 0.6], [2000, 5, 0.25]], atk: 0.2, rel: 0.9 }, r), 0, 1], [hiss(0.5, 2600, r), 0.85, 0.5]), dor: (k, p, r) => voice({ dur: 0.45, f0: (t, u) => 520 * k - 200 * u, rough: 0.3, breath: 0.4, formants: [[800, 4, 1], [1700, 5, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 1, f0: (t, u) => 260 * k - 140 * u, rough: 0.4, breath: 0.6, formants: [[600, 4, 1], [1300, 5, 0.4]], rel: 2.5 }, r) },
  carnivoro: { m: 350, chamado: (k, p, r) => voice({ dur: 0.9, f0: (t, u) => (280 + 320 * Math.sin(u * Math.PI * 0.9)) * k, breath: 0.25, formants: [[600, 4, 1], [1300, 5, 0.6], [2400, 6, 0.3]] }, r), ameaca: (k, p, r) => voice({ dur: 1.5, f0: (t) => 58 * k + 5 * Math.sin(t * 6), rough: 0.8, roughHz: 22, sub: 0.6, breath: 0.35, formants: [[320, 3, 1], [800, 4, 0.6], [1800, 5, 0.25]], atk: 0.2, rel: 0.8 }, r), dor: (k, p, r) => voice({ dur: 0.5, f0: (t, u) => 520 * k - 260 * u, rough: 0.2, breath: 0.3, formants: [[750, 4, 1], [1600, 5, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 1.2, f0: (t, u) => 240 * k - 130 * u, rough: 0.5, breath: 0.5, formants: [[550, 4, 1], [1200, 5, 0.4]], rel: 2.5 }, r) },
  cervideo: { m: 40, chamado: (k, p, r) => voice({ dur: 0.35, f0: (t, u) => 520 * k + 120 * Math.sin(u * Math.PI), breath: 0.35, formants: [[900, 5, 1], [2100, 6, 0.6], [3200, 6, 0.3]] }, r), ameaca: (k, p, r) => env(biquad(noise(0.3, r), "lp", 1500 * k), (t, u) => bell(0.01, 1.2)(t, u) * (0.7 + 0.3 * Math.sin(t * 2 * Math.PI * 35))), dor: (k, p, r) => voice({ dur: 0.4, f0: (t, u) => 750 * k - 180 * u, vib: 0.04, vibHz: 9, breath: 0.3, formants: [[1000, 5, 1], [2300, 6, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 0.9, f0: (t, u) => 380 * k - 160 * u, breath: 0.6, formants: [[750, 4, 1], [1800, 5, 0.4]], rel: 2.5 }, r) },
  bovino: { m: 650, chamado: (k, p, r) => voice({ dur: 1.3, f0: (t, u) => (105 + 40 * Math.sin(u * Math.PI)) * k, rough: 0.15, breath: 0.25, formants: [[480, 4, 1], [1050, 5, 0.6], [2300, 6, 0.25]], atk: 0.12, rel: 1.2 }, r), ameaca: (k, p, r) => mix(1, [env(biquad(noise(0.35, r), "lp", 900), bell(0.01, 1.4)), 0, 0.9], [voice({ dur: 0.8, f0: 60 * k, rough: 0.6, sub: 0.5, breath: 0.3, formants: [[300, 3, 1], [700, 4, 0.5]], atk: 0.1, rel: 1 }, r), 0.15, 0.9]), dor: (k, p, r) => voice({ dur: 0.7, f0: (t, u) => (210 - 60 * u) * k, rough: 0.3, breath: 0.3, formants: [[600, 4, 1], [1300, 5, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 1.6, f0: (t, u) => (120 - 60 * u) * k, rough: 0.5, breath: 0.5, formants: [[420, 4, 1], [950, 5, 0.4]], rel: 2.5 }, r) },
  caprino: { m: 250, chamado: (k, p, r) => voice({ dur: 0.7, f0: 330 * k, vib: 0.08, vibHz: 7, breath: 0.2, formants: [[750, 5, 1], [1750, 6, 0.6], [2700, 6, 0.3]] }, r), ameaca: (k, p, r) => env(biquad(noise(0.3, r), "lp", 1100), (t, u) => bell(0.01, 1.3)(t, u) * (0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 30))), dor: (k, p, r) => voice({ dur: 0.5, f0: 480 * k, vib: 0.1, vibHz: 9, breath: 0.25, formants: [[850, 5, 1], [1900, 6, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 1, f0: (t, u) => 300 * k - 120 * u, vib: 0.06, breath: 0.5, formants: [[700, 4, 1], [1600, 5, 0.4]], rel: 2.5 }, r) },
  equino: { m: 210, chamado: (k, p, r) => voice({ dur: 1.1, f0: (t, u) => (900 - 450 * u) * k, vib: 0.06, vibHz: 11, breath: 0.2, formants: [[900, 5, 1], [2000, 6, 0.6], [3000, 6, 0.3]] }, r), ameaca: (k, p, r) => env(biquad(noise(0.5, r), "bp", 900, 0.8), (t, u) => bell(0.01, 1.2)(t, u) * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 28))), dor: (k, p, r) => voice({ dur: 0.45, f0: (t, u) => 1000 * k - 300 * u, breath: 0.25, formants: [[1100, 5, 1], [2400, 6, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 1.2, f0: (t, u) => 300 * k - 150 * u, rough: 0.3, breath: 0.6, formants: [[600, 4, 1], [1300, 5, 0.4]], rel: 2.5 }, r) },
  suino: { m: 12, chamado: (k, p, r) => seq(0.6, ...[0, 0.18, 0.36].map(at => [voice({ dur: 0.12, f0: 140 * k, rough: 0.6, roughHz: 35, breath: 0.4, formants: [[450, 3, 1], [1100, 4, 0.5]] }, r), at])), ameaca: (k, p, r) => voice({ dur: 0.6, f0: 110 * k, rough: 0.8, sub: 0.3, breath: 0.5, formants: [[420, 3, 1], [1000, 4, 0.5]] }, r), dor: (k, p, r) => voice({ dur: 0.45, f0: (t, u) => 1100 * k - 200 * u, rough: 0.2, breath: 0.3, formants: [[1400, 4, 1], [2600, 5, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 0.9, f0: (t, u) => 600 * k - 400 * u, rough: 0.4, breath: 0.5, formants: [[1000, 4, 1], [2000, 5, 0.4]], rel: 2.5 }, r) },
  hipopotamo: { m: 320, chamado: (k, p, r) => seq(1.2, ...[0, 0.22, 0.44, 0.66].map((at, i) => [voice({ dur: 0.18, f0: (170 - i * 15) * k, rough: 0.5, breath: 0.4, formants: [[380, 3, 1], [900, 4, 0.6]] }, r), at])), ameaca: (k, p, r) => voice({ dur: 1, f0: 62 * k, rough: 0.7, sub: 0.6, breath: 0.4, formants: [[280, 3, 1], [650, 4, 0.5]], atk: 0.08 }, r), dor: (k, p, r) => voice({ dur: 0.6, f0: (t, u) => 280 * k - 80 * u, rough: 0.4, breath: 0.3, formants: [[500, 4, 1], [1100, 5, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 1.4, f0: (t, u) => 140 * k - 70 * u, rough: 0.6, breath: 0.5, formants: [[350, 4, 1], [800, 5, 0.4]], rel: 2.5 }, r) },
  tromba: { m: 975, chamado: (k, p, r) => voice({ dur: 1.3, f0: (t, u) => (420 + 120 * Math.sin(u * Math.PI)) * k, rough: 0.35, roughHz: 45, breath: 0.15, nh: 60, formants: [[1000, 4, 1], [2500, 5, 0.8], [3600, 6, 0.4]], atk: 0.05 }, r), ameaca: (k, p, r) => voice({ dur: 1.6, f0: 38 * k, rough: 0.4, sub: 0.6, breath: 0.2, formants: [[180, 2, 1], [420, 3, 0.5]], atk: 0.3, rel: 1 }, r), dor: (k, p, r) => voice({ dur: 0.8, f0: (t, u) => 600 * k - 100 * u, rough: 0.5, breath: 0.2, nh: 60, formants: [[1200, 4, 1], [2700, 5, 0.6]] }, r), morte: (k, p, r) => voice({ dur: 1.8, f0: (t, u) => 300 * k - 180 * u, rough: 0.5, breath: 0.4, formants: [[800, 4, 1], [2000, 5, 0.5]], rel: 2.5 }, r) },
  fungador: { m: 100, chamado: (k, p, r) => seq(0.6, [env(biquad(noise(0.12, r), "bp", 1300 * k, 1.5), bell(0.01, 1.3)), 0], [env(biquad(noise(0.12, r), "bp", 1100 * k, 1.5), bell(0.01, 1.3)), 0.17], [voice({ dur: 0.2, f0: 120 * k, rough: 0.5, breath: 0.5, formants: [[450, 3, 1], [1000, 4, 0.4]] }, r), 0.36, 0.8]), ameaca: (k, p, r) => mix(0.8, [hiss(0.6, 1800 * k, r), 0, 0.8], [voice({ dur: 0.5, f0: 90 * k, rough: 0.7, breath: 0.5, formants: [[380, 3, 1], [900, 4, 0.4]] }, r), 0.1, 0.7]), dor: (k, p, r) => voice({ dur: 0.4, f0: (t, u) => 600 * k - 200 * u, rough: 0.3, breath: 0.4, formants: [[900, 4, 1], [1900, 5, 0.5]] }, r), morte: (k, p, r) => mix(1.2, [voice({ dur: 0.8, f0: (t, u) => 220 * k - 110 * u, rough: 0.4, breath: 0.6, formants: [[500, 4, 1], [1100, 5, 0.4]], rel: 2.5 }, r), 0, 1], [env(biquad(noise(0.5, r), "lp", 900), (t, u) => Math.sin(Math.PI * u)), 0.6, 0.5]) },
  reptil_sibilo: { m: 50, chamado: (k, p, r) => hiss(0.35, 3200 * k, r), ameaca: (k, p, r) => env(hiss(1.2, 2600 * k, r, 1), (t, u) => 0.8 + 0.2 * Math.sin(t * 2 * Math.PI * 4)), dor: (k, p, r) => mix(0.3, [hiss(0.25, 3600 * k, r), 0, 1], [click(r, 2500, 0.006), 0, 0.8]), morte: (k, p, r) => env(hiss(1, 2200 * k, r), (t, u) => (1 - u) ** 2) },
  reptil_grave: { m: 825, chamado: (k, p, r) => voice({ dur: 0.9, f0: 70 * k, rough: 0.7, roughHz: 18, breath: 0.6, formants: [[300, 3, 1], [700, 4, 0.4]], atk: 0.1 }, r), ameaca: (k, p, r) => mix(1.5, [hiss(1.4, 1600 * k, r, 1), 0, 0.8], [voice({ dur: 1.2, f0: 48 * k, rough: 0.6, sub: 0.5, breath: 0.4, formants: [[220, 3, 1], [520, 4, 0.4]], atk: 0.2 }, r), 0.1, 0.8]), dor: (k, p, r) => mix(0.6, [hiss(0.5, 2000 * k, r), 0, 0.8], [voice({ dur: 0.4, f0: 110 * k, rough: 0.6, breath: 0.4, formants: [[400, 3, 1], [900, 4, 0.4]] }, r), 0, 0.7]), morte: (k, p, r) => mix(1.6, [hiss(1.4, 1400 * k, r, 2.5), 0, 0.7], [voice({ dur: 1.2, f0: (t, u) => 70 * k - 30 * u, rough: 0.6, breath: 0.5, formants: [[260, 3, 1], [600, 4, 0.4]], rel: 2.5 }, r), 0.1, 0.8]) },
  raptor: { m: 70, chamado: (k, p, r) => voice({ dur: 0.5, f0: (t, u) => (850 + 350 * Math.sin(u * Math.PI)) * k, rough: 0.35, roughHz: 55, breath: 0.25, formants: [[1100, 5, 1], [2400, 6, 0.6], [3600, 6, 0.3]] }, r), ameaca: (k, p, r) => mix(1.2, [hiss(1.1, 2800 * k, r, 1), 0, 0.7], [voice({ dur: 1, f0: (t) => 130 * k + 10 * Math.sin(t * 11), rough: 0.85, roughHz: 34, breath: 0.45, formants: [[500, 3, 1], [1200, 4, 0.5], [2600, 5, 0.25]], atk: 0.12, rel: 0.9 }, r), 0.05, 0.9]), dor: (k, p, r) => voice({ dur: 0.35, f0: (t, u) => 1400 * k - 500 * u, rough: 0.4, roughHz: 60, breath: 0.3, formants: [[1500, 5, 1], [3000, 6, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 1.1, f0: (t, u) => 700 * k - 450 * u, rough: 0.6, roughHz: 40, breath: 0.5, formants: [[900, 4, 1], [2000, 5, 0.4]], rel: 2.5 }, r), rugido: (k, p, r) => voice({ dur: 1.8, f0: (t, u) => (180 + 120 * Math.sin(u * Math.PI)) * k, rough: 0.8, roughHz: 32, sub: 0.4, breath: 0.6, formants: [[600, 3, 1], [1400, 4, 0.7], [2800, 5, 0.3]], atk: 0.08, rel: 1.4 }, r) },
  rugido_grande: { m: 4000, chamado: (k, p, r) => voice({ dur: 1.2, f0: 55 * k, rough: 0.6, sub: 0.5, breath: 0.5, formants: [[250, 3, 1], [600, 4, 0.6], [1400, 5, 0.3]], atk: 0.1 }, r), ameaca: (k, p, r) => mix(1.6, [voice({ dur: 1.5, f0: (t) => 42 * k + 4 * Math.sin(t * 5), rough: 0.7, roughHz: 20, sub: 0.7, breath: 0.4, formants: [[200, 3, 1], [480, 4, 0.6], [1100, 5, 0.3]], atk: 0.25, rel: 0.9 }, r), 0, 1], [hiss(0.8, 1600, r), 0.5, 0.4]), dor: (k, p, r) => voice({ dur: 0.9, f0: (t, u) => 160 * k - 60 * u, rough: 0.7, sub: 0.3, breath: 0.5, formants: [[350, 3, 1], [900, 4, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 2.2, f0: (t, u) => 80 * k - 45 * u, rough: 0.7, sub: 0.5, breath: 0.6, formants: [[240, 3, 1], [600, 4, 0.4]], rel: 2.5 }, r), rugido: (k, p, r) => voice({ dur: 2.4, f0: (t, u) => (60 + 45 * Math.sin(u * Math.PI)) * k, rough: 0.85, roughHz: 24, sub: 0.7, breath: 0.7, nh: 60, formants: [[260, 3, 1], [700, 3, 0.8], [1600, 4, 0.4], [2800, 5, 0.15]], atk: 0.15, rel: 1.3 }, r) },
  artropode: { m: 90, chamado: (k, p, r) => stridulate(0.5, 45 / Math.sqrt(1 / k), 4200 * k, r), ameaca: (k, p, r) => mix(0.9, [hiss(0.8, 3000 * k, r), 0, 0.7], [stridulate(0.8, 60, 3800 * k, r), 0, 0.8]), dor: (k, p, r) => stridulate(0.25, 90, 4500 * k, r), morte: (k, p, r) => env(stridulate(1, 30, 3500 * k, r), (t, u) => (1 - u) ** 1.5) },
  baleia_areia: { m: 20000, chamado: (k, p, r) => voice({ dur: 3, f0: (t, u) => (34 + 22 * Math.sin(u * Math.PI)) * k, rough: 0.25, sub: 0.5, breath: 0.2, nh: 60, formants: [[160, 2, 1], [420, 3, 0.6], [900, 4, 0.2]], atk: 0.4, rel: 1.2 }, r), ameaca: (k, p, r) => mix(2.6, [voice({ dur: 2.4, f0: 30 * k, rough: 0.6, sub: 0.7, breath: 0.4, nh: 60, formants: [[130, 2, 1], [350, 3, 0.6], [800, 4, 0.2]], atk: 0.3 }, r), 0, 1], [biquad(noise(2, r), "lp", 300), 0.2, 0.3]), dor: (k, p, r) => voice({ dur: 1.5, f0: (t, u) => 70 * k - 25 * u, rough: 0.5, sub: 0.4, breath: 0.3, nh: 60, formants: [[200, 2, 1], [500, 3, 0.5]] }, r), morte: (k, p, r) => voice({ dur: 3.5, f0: (t, u) => 45 * k - 22 * u, rough: 0.4, sub: 0.6, breath: 0.4, nh: 60, formants: [[150, 2, 1], [380, 3, 0.4]], rel: 2.5 }, r) },
  raia: { m: 440, chamado: (k, p, r) => seq(0.7, [voice({ dur: 0.22, f0: 85 * k, rough: 0.5, breath: 0.4, formants: [[300, 3, 1], [700, 4, 0.4]] }, r), 0], [voice({ dur: 0.22, f0: 78 * k, rough: 0.5, breath: 0.4, formants: [[300, 3, 1], [700, 4, 0.4]] }, r), 0.32]), ameaca: (k, p, r) => mix(1.2, [voice({ dur: 1, f0: 55 * k, rough: 0.7, sub: 0.5, breath: 0.3, formants: [[220, 3, 1], [550, 4, 0.4]] }, r), 0, 1], [hiss(0.7, 1800, r), 0.3, 0.4]), dor: (k, p, r) => voice({ dur: 0.5, f0: (t, u) => 140 * k - 40 * u, rough: 0.5, breath: 0.4, formants: [[350, 3, 1], [800, 4, 0.4]] }, r), morte: (k, p, r) => voice({ dur: 1.4, f0: (t, u) => 80 * k - 40 * u, rough: 0.5, breath: 0.5, formants: [[260, 3, 1], [600, 4, 0.4]], rel: 2.5 }, r) },
};
VOZ.bovino_grave = { ...VOZ.bovino, m: 450 }; // mesmas receitas do bovino, uma oitava abaixo para 1,4–3,5 t
const VOICE_VARIANTS = { voz_chamado: 3, voz_ameaca: 2, voz_dor: 2, voz_morte: 1, voz_rugido: 2 };

// reaproveitado pelo laboratório de criaturas (labs/criaturas-v01/som/sintetizar.mjs)
export { SR, rng, seedOf, buf, biquad, noise, env, decay, bell, mix, tone, grains, click, normalize, wav, voice, hiss, chirp, stridulate, seq, F, LEVEL, DIST, VOZ, VOICE_VARIANTS };

// ---------------------------------------------------------------- principal (só quando executado diretamente)
if (process.argv[1]?.replaceAll("\\", "/").includes("audio-criaturas/tools/sintetizar")) {
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const kit = { versao: "kit-audio-criaturas-v01", formato: { tipo: "audio/wav", pcm: "16-bit", canais: 1, taxaHz: SR }, origem: "síntese procedural original (tools/sintetizar.mjs), sem amostras de terceiros", licenca: "CC0-1.0 (ver LICENCA-AUDIO.md)", niveisRmsDbfs: LEVEL, distancias: DIST, compartilhado: {}, especies: {} };
fs.rmSync(OUT, { recursive: true, force: true });
const write = (rel, b) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); const w = wav(b); fs.writeFileSync(f, w); return { arquivo: "kit/" + rel.replace(/\\/g, "/"), bytes: w.length, dur: +(b.length / SR).toFixed(3), sha256: sha(w) }; };

for (const [id, fn] of Object.entries(F)) {
  const files = [];
  for (let v = 1; v <= VARIANTS(id); v++) files.push(write(`compartilhado/${id}-${v}.wav`, normalize(fn(rng(seedOf(id + v))), LEVEL[group(id)])));
  kit.compartilhado[id] = { grupo: group(id), variantes: files };
}
const espDir = path.join(process.cwd(), LAB, "manifest/especies");
for (const f of fs.readdirSync(espDir).sort()) {
  const doc = JSON.parse(fs.readFileSync(path.join(espDir, f), "utf8"));
  const preset = VOZ[doc.perfil.voz]; if (!preset) throw new Error("preset de voz ausente: " + doc.perfil.voz);
  const used = new Set(); for (const c of Object.values(doc.clipes)) for (const m of c.marcadores) if (m.som.startsWith("voz_")) used.add(m.som);
  // altura da voz pela massa relativa ao porte nominal do preset; semente da espécie varia formantes/ritmo
  const k = Math.min(1.6, Math.max(0.6, Math.pow(preset.m / doc.perfil.massaKg, 0.18)));
  kit.especies[doc.id] = { voz: doc.perfil.voz, fatorAltura: +k.toFixed(3), sons: {} };
  for (const som of [...used].sort()) {
    const kind = som.slice(4), make = preset[kind] ?? preset.ameaca;
    const files = [];
    for (let v = 1; v <= VOICE_VARIANTS[som]; v++) { const r = rng(seedOf(doc.id + som + v)); files.push(write(`especies/${doc.id}/${som}-${v}.wav`, normalize(make(k * (0.96 + r() * 0.08), v / 3, r), LEVEL[som]))); }
    kit.especies[doc.id].sons[som] = { grupo: som, variantes: files };
  }
}
fs.writeFileSync(path.join(process.cwd(), LAB, "manifest/kit.json"), JSON.stringify(kit, null, 1) + "\n");
const all = [...Object.values(kit.compartilhado), ...Object.values(kit.especies).flatMap(e => Object.values(e.sons))].flatMap(s => s.variantes);
console.log("arquivos", all.length, "bytes", all.reduce((s, f) => s + f.bytes, 0), "compartilhados", Object.keys(kit.compartilhado).length, "espécies", Object.keys(kit.especies).length);
}
