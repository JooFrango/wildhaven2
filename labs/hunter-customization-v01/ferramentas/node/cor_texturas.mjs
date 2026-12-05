// Gera a biblioteca de materiais (texturas/materiais/*.png, 512² RGBA, repetíveis) e materiais/biblioteca.json.
// Determinístico: hash inteiro, sem Math.random nem relógio. Uso: node ferramentas/node/cor_texturas.mjs
// Canais (contratos/cor.json): R = luminância, G = variação, B = máscara de estampa, A = desgaste/sujeira.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { codificarPng, gravar } from './cor_png.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const N = 512, DENSIDADE = 256;

// ---------- primitivas periódicas (período = N em x e y) ----------
function h32(a, b, c) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mod = (a, n) => ((a % n) + n) % n;
const suave = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cl = (v) => Math.min(1, Math.max(0, v));

/** Ruído de valor com px x py células por ladrilho (anisotrópico se px != py). */
function ruido(x, y, px, py, s) {
  const fx = (x * px) / N, fy = (y * py) / N, ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = suave(fx - ix), ty = suave(fy - iy);
  const g = (i, j) => h32(mod(i, px), mod(j, py), s);
  return lerp(lerp(g(ix, iy), g(ix + 1, iy), tx), lerp(g(ix, iy + 1), g(ix + 1, iy + 1), tx), ty);
}
function fbm(x, y, px, py, oit, s) {
  let t = 0, n = 0, a = 1;
  for (let o = 0; o < oit; o++) { t += a * ruido(x, y, px << o, py << o, s + o * 101); n += a; a *= 0.5; }
  return t / n;
}
/** Worley periódico com n x n células: [F1, F2] em unidades de célula e id da célula mais próxima. */
function worley(x, y, n, s) {
  const c = N / n, cx = Math.floor(x / c), cy = Math.floor(y / c);
  let f1 = 9, f2 = 9, id = 0;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const i = cx + di, j = cy + dj, wi = mod(i, n), wj = mod(j, n);
    const d = Math.hypot(x / c - (i + h32(wi, wj, s)), y / c - (j + h32(wi, wj, s + 1)));
    if (d < f1) { f2 = f1; f1 = d; id = h32(wi, wj, s + 2); } else if (d < f2) f2 = d;
  }
  return [f1, f2, id];
}
/** Distância periódica (com volta) entre coordenadas em pixels. */
const dper = (a, b) => { const d = mod(a - b + N / 2, N) - N / 2; return d; };

/** Tecido: fios de largura w (px, divisor de N). padrao(i, j) -> true se o fio vertical (urdume) está por cima. */
function tecido(x, y, w, padrao, s, irregular) {
  const i = Math.floor(x / w), j = Math.floor(y / w), fx = (x % w) / w, fy = (y % w) / w;
  const urdume = padrao(mod(i, N / w), mod(j, N / w));
  const perfil = urdume ? Math.sin(Math.PI * fx) * (0.55 + 0.45 * Math.sin(Math.PI * fy)) : Math.sin(Math.PI * fy) * (0.55 + 0.45 * Math.sin(Math.PI * fx));
  // irregularidade por fio ao longo do comprimento (nós e falhas)
  const var_ = urdume ? ruido(x, y, N / w, 12, s) : ruido(x, y, 12, N / w, s + 7);
  return { perfil, var_: (var_ - 0.5) * irregular, urdume };
}

// ---------- normalização: média 0,5 e desvio-alvo na luminância ----------
function normalizar(R, desvio) {
  let m = 0; for (const v of R) m += v; m /= R.length;
  let q = 0; for (const v of R) q += (v - m) ** 2; const sd = Math.sqrt(q / R.length) || 1;
  for (let i = 0; i < R.length; i++) R[i] = cl(0.5 + ((R[i] - m) / sd) * desvio);
}

/** Executa f(x, y) -> [R, G, B, A] em cada pixel (com ss x ss subamostras) e devolve canais Float32. */
function campo(f, ss = 1) {
  const C = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const v = f(x + (sx + 0.5) / ss, y + (sy + 0.5) / ss);
      r += v[0]; g += v[1]; b += v[2]; a += v[3];
    }
    const k = y * N + x, q = ss * ss;
    C[0][k] = r / q; C[1][k] = g / q; C[2][k] = b / q; C[3][k] = a / q;
  }
  return C;
}

const PROP = (x, y, s) => 0.05 + 0.95 * sstep(0.3, 0.75, fbm(x, y, 4, 4, 5, s)); // propensão ao desgaste das bases

// ---------- definições ----------
// tipo, metros por repetição, propriedades, desvio da luminância (null = sem normalizar), subamostragem, função.
const DEF = {};
const def = (id, tipo, metros, props, desvio, f, ss = 1) => { DEF[id] = { tipo, metros, props, desvio, f, ss }; };

// couros
def('couro_curtido', 'base', 0.6, { roughness: 0.55 }, 0.085, (x, y) => {
  const [f1, f2, id] = worley(x, y, 64, 11);
  const grao = sstep(0, 0.35, f2 - f1);
  const ruga = 1 - sstep(0, 0.05, Math.abs(fbm(x, y, 4, 4, 4, 15) - 0.5));
  return [0.35 * grao + 0.5 * fbm(x, y, 6, 6, 4, 12) + 0.08 * id - 0.3 * ruga, fbm(x, y, 4, 4, 3, 13), 0, PROP(x, y, 14) * (0.7 + 0.3 * grao)];
});
def('couro_cru', 'base', 0.6, { roughness: 0.65 }, 0.075, (x, y) => {
  const veia = 1 - sstep(0, 0.06, Math.abs(fbm(x, y, 6, 6, 4, 21) - 0.5));
  return [0.75 * fbm(x, y, 3, 3, 5, 22) + 0.15 * veia + 0.1 * ruido(x, y, 128, 128, 23), fbm(x, y, 5, 5, 3, 24), 0, PROP(x, y, 25)];
});
def('couro_escuro', 'base', 0.6, { roughness: 0.5 }, 0.07, (x, y) => {
  const [f1, f2] = worley(x, y, 96, 31);
  const ruga = 1 - sstep(0, 0.08, Math.abs(fbm(x, y, 3, 12, 3, 32) - 0.5));
  return [0.45 * sstep(0, 0.3, f2 - f1) + 0.35 * fbm(x, y, 6, 6, 4, 33) - 0.35 * ruga, fbm(x, y, 4, 4, 3, 34), 0, cl(PROP(x, y, 35) + 0.4 * ruga)];
});
def('couro_rustico', 'base', 0.8, { roughness: 0.75 }, 0.1, (x, y) => {
  // F10: sem padrão celular. Variação suave + rugas finas + manchas escuras + arranhões claros.
  const ruga = 1 - sstep(0, 0.03, Math.abs(fbm(x, y, 9, 12, 3, 41) - 0.5));
  const ruga2 = 1 - sstep(0, 0.02, Math.abs(fbm(x, y, 10, 10, 3, 42) - 0.5));
  const mancha = sstep(0.58, 0.75, fbm(x, y, 3, 3, 5, 48));
  const arranhao = (1 - sstep(0, 0.02, Math.abs(fbm(x, y, 12, 12, 3, 43) - 0.5))) * sstep(0.55, 0.65, fbm(x, y, 4, 4, 2, 47));
  return [0.6 * fbm(x, y, 4, 4, 5, 44) + 0.12 * fbm(x, y, 64, 64, 2, 49) - 0.14 * ruga - 0.08 * ruga2 - 0.2 * mancha + 0.12 * arranhao,
    fbm(x, y, 6, 6, 3, 45), 0, cl(PROP(x, y, 46) + 0.35 * ruga + 0.3 * arranhao)];
});

// tecidos
const tafeta = (i, j) => (i + j) % 2 === 0;
const sarja = (i, j) => mod(i - j, 4) < 2;
const cesto = (i, j) => (Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0;
def('linho', 'base', 0.4, { roughness: 0.85 }, 0.1, (x, y) => {
  const t = tecido(x, y, 4, tafeta, 51, 1.6);
  return [0.5 * t.perfil + t.var_ * 0.8 + 0.15 * fbm(x, y, 4, 4, 3, 52), 0.5 + t.var_, 0, PROP(x, y, 53)];
});
def('la', 'base', 1.0, { roughness: 0.95 }, 0.065, (x, y) => {
  // F10: ponto 2x maior (1,0 m/rep -> escalaUV 2) e menos contraste; a felpa domina a trama
  const t = tecido(x, y, 8, sarja, 61, 0.4);
  const felpa = fbm(x, y, 96, 96, 3, 62);
  return [0.12 * t.perfil + 0.5 * felpa + 0.35 * fbm(x, y, 6, 6, 3, 63) + t.var_ * 0.15, felpa, 0, PROP(x, y, 64)];
});
def('algodao_grosso', 'base', 0.4, { roughness: 0.9 }, 0.09, (x, y) => {
  const t = tecido(x, y, 4, cesto, 71, 0.7);
  return [0.6 * t.perfil + t.var_ * 0.35 + 0.12 * fbm(x, y, 5, 5, 3, 72), 0.5 + t.var_, 0, PROP(x, y, 73)];
});
def('feltro', 'base', 0.6, { roughness: 0.97 }, 0.06, (x, y) => {
  return [0.5 * fbm(x, y, 64, 64, 3, 81) + 0.5 * fbm(x, y, 8, 8, 4, 82), fbm(x, y, 4, 4, 3, 83), 0, PROP(x, y, 84)];
});
def('canhamo', 'base', 0.5, { roughness: 0.9 }, 0.11, (x, y) => {
  // F10: sarja grossa 2/2 (diagonal), fios de 8 px com nós e falhas
  const t = tecido(x, y, 8, sarja, 91, 0.8);
  const nervura = Math.cos((2 * Math.PI * (x - y)) / 32); // diagonal da sarja (período 32 px em x - y)
  return [0.45 * t.perfil + 0.12 * nervura + t.var_ * 0.45 + 0.15 * fbm(x, y, 8, 8, 3, 92), 0.5 + t.var_, 0, PROP(x, y, 93)];
});
def('acolchoado', 'base', 0.8, { roughness: 0.88 }, 0.12, (x, y) => {
  const a = mod(x + y, 64), b = mod(x - y, 64);
  const da = Math.min(a, 64 - a) / 32, db = Math.min(b, 64 - b) / 32;
  const fofo = Math.sqrt(Math.min(da, db));
  const t = tecido(x, y, 4, tafeta, 101, 0.3);
  const ponto = Math.min(da, db) < 0.06 && mod(Math.floor((x - y) / 8), 2) === 0 ? 0.15 : 0;
  return [0.75 * fofo + 0.12 * t.perfil + ponto, 0.5 + t.var_, 0, cl(PROP(x, y, 102) * (0.4 + 0.6 * fofo))];
});

const fiosPelo = (x, y, px, py, s) => 0.6 * ruido(x, y, px, py, s) + 0.4 * ruido(x, y, px * 2, py * 2, s + 1);

// pelagens (F10): tufos em gota com fios que convergem para a ponta, sobrepostos em fileiras
// (a de baixo cobre a de cima) e subpelo escuro entre eles. Direção dos fios ao longo de v.
// nx x ny tufos por ladrilho; comp = comprimento relativo à altura da célula; giro em radianos; onda em px.
function tufos(x, y, nx, ny, comp, giro, onda, s) {
  const cw = N / nx, ch = N / ny, cx = Math.floor(x / cw), cy = Math.floor(y / ch);
  const L = comp * ch, W = 0.85 * cw;
  let melhor = null;
  for (let j = cy - Math.ceil(comp) - 1; j <= cy + 1; j++) for (let i = cx - 2; i <= cx + 2; i++) {
    const wi = mod(i, nx), wj = mod(j, ny);
    const rx = (i + h32(wi, wj, s)) * cw, ry = (j + 0.5 * h32(wi, wj, s + 1)) * ch;
    const a = giro * (h32(wi, wj, s + 2) - 0.5) * 2, ca = Math.cos(a), sa = Math.sin(a);
    const dx = x - rx, dy = y - ry, v = dx * sa + dy * ca, t = v / L;
    if (t < 0 || t > 1) continue;
    const u = dx * ca - dy * sa + onda * Math.sin(Math.PI * 2 * t + 6.283 * h32(wi, wj, s + 3)) * t;
    const hw = (W / 2) * (1 - t) * (0.45 + 0.55 * Math.min(1, t * 4));
    if (Math.abs(u) >= hw) continue;
    if (!melhor || ry > melhor.ry) melhor = { ry, t, sN: u / hw, id: h32(wi, wj, s + 4), wi, wj };
  }
  if (!melhor) return { lum: 0.22 + 0.1 * ruido(x, y, 128, 32, s + 5), id: 0, raiz: [x, y] };
  const { t, sN, id } = melhor;
  // fios: ruído na coordenada transversal normalizada (convergem na ponta)
  const k = (sN + 1) * 7 + id * 50, f0 = Math.floor(k), fr = suave(k - f0);
  const fio = lerp(h32(f0, melhor.wi, s + 6), h32(f0 + 1, melhor.wi, s + 6), fr);
  const lum = 0.42 + 0.18 * (id - 0.5) + 0.22 * Math.min(1, t * 3) * (1 - 0.6 * t) + 0.16 * (fio - 0.5) - 0.22 * sN * sN - 0.12 * (t < 0.08 ? 1 - t / 0.08 : 0);
  return { lum, id, raiz: [(mod(melhor.wi, nx) + 0.5) * cw, (mod(melhor.wj, ny) + 0.5) * ch] };
}
def('pelagem_curta', 'base', 0.5, { roughness: 0.92 }, 0.1, (x, y) => {
  const p = tufos(x, y, 32, 20, 2.2, 0.25, 1.5, 112);
  return [p.lum + 0.08 * fbm(x, y, 4, 4, 3, 111), p.id, 0, PROP(x, y, 114)];
});
def('pelagem_longa', 'base', 0.5, { roughness: 0.92 }, 0.12, (x, y) => {
  const p = tufos(x, y, 16, 8, 2.4, 0.35, 5, 122);
  return [p.lum + 0.08 * fbm(x, y, 4, 4, 3, 121), p.id, 0, PROP(x, y, 125)];
});
def('pelagem_malhada', 'base', 0.5, { roughness: 0.92 }, 0.13, (x, y) => {
  const p = tufos(x, y, 32, 20, 2.2, 0.25, 1.5, 134);
  // a mancha é decidida na raiz do tufo, então o contorno segue os tufos
  const [m1] = worley(p.raiz[0], p.raiz[1], 6, 132);
  const mancha = 1 - sstep(0.3, 0.42, m1 + 0.25 * (fbm(p.raiz[0], p.raiz[1], 12, 12, 3, 133) - 0.5));
  return [p.lum - 0.3 * mancha, mancha, 0, PROP(x, y, 135)];
});

def('metal_fosco', 'base', 0.6, { roughness: 0.55, metalness: 0.6 }, 0.07, (x, y) => {
  const [f1] = worley(x, y, 20, 141);
  const escovado = ruido(x, y, 8, 256, 142);
  const risco = sstep(0.7, 0.74, ruido(x, y, 64, 3, 143)) * sstep(0.5, 0.6, fbm(x, y, 8, 8, 2, 144));
  return [0.55 * (1 - f1 * f1) + 0.2 * escovado + 0.12 * risco + 0.15 * fbm(x, y, 4, 4, 3, 145), fbm(x, y, 4, 4, 3, 146), 0, cl(PROP(x, y, 147) + risco)];
});

// cabelo e barba: v (linha y) vai da raiz (y = 0, topo da imagem, convenção glTF) à ponta. Repetem em u.
// A = 1 (sem desgaste); isso também evita perda de RGB por pré-multiplicação de alfa no navegador.
function cabeloBase(x, y, s) {
  const mecha = 0.6 * ruido(x, y, 16, 1, s) + 0.4 * ruido(x, y, 6, 1, s + 1);
  const fio = 0.65 * ruido(x, y, 256, 2, s + 2) + 0.35 * ruido(x, y, 128, 3, s + 3);
  const v = y / N, raiz = 0.8 + 0.2 * sstep(0, 0.18, v);
  return [(0.5 * mecha + 0.5 * fio) * raiz + 0.06 * sstep(0.85, 1, v) * fio, mecha];
}
def('cabelo_liso', 'cabelo', 0.5, { roughness: 0.5 }, 0.15, (x, y) => [...cabeloBase(x, y, 151), 0, 1]);
def('cabelo_ondulado', 'cabelo', 0.5, { roughness: 0.5 }, 0.15, (x, y) => {
  const xd = x + 10 * Math.sin(2 * Math.PI * ((3 * y) / N + ruido(x, y, 4, 1, 161)));
  return [...cabeloBase(xd, y, 162), 0, 1];
});
def('cabelo_cacheado', 'cabelo', 0.5, { roughness: 0.55 }, 0.16, (x, y) => {
  // cachos: cada mecha (32 px) tem fase própria, misturada com a vizinha na borda (sem degrau);
  // anéis claros em espiral e sulco escuro entre mechas
  const m = mod(Math.floor(x / 32), 16), fx = mod(x, 32) / 32, w = sstep(0.7, 1, fx);
  const fase = h32(m, 0, 171) * (1 - w) + h32(mod(m + 1, 16), 0, 171) * w;
  const ang = 2 * Math.PI * ((10 * y) / N + fase);
  const [r, g] = cabeloBase(x + 6 * Math.sin(ang), y, 172);
  const anel = Math.max(0, Math.sin(ang + Math.PI * fx)) * Math.sin(Math.PI * fx);
  return [r + 0.3 * anel * anel - 0.25 * (1 - Math.sin(Math.PI * fx)) ** 3, fase, 0, 1];
});
def('cabelo_crespo', 'cabelo', 0.4, { roughness: 0.65 }, 0.13, (x, y) => {
  const xd = x + 4 * Math.sin(2 * Math.PI * ((32 * y) / N + ruido(x, y, 32, 8, 181)));
  const yd = y + 4 * Math.sin(2 * Math.PI * ((32 * x) / N + ruido(x, y, 8, 32, 182)));
  const tufo = fbm(x, y, 8, 8, 3, 183);
  return [0.45 * fbm(xd, yd, 64, 64, 3, 184) + 0.35 * tufo + 0.2 * ruido(xd, y, 256, 16, 185), tufo, 0, 1];
});
def('barba', 'cabelo', 0.25, { roughness: 0.6 }, 0.15, (x, y) => {
  const falha = sstep(0.35, 0.6, fbm(x, y, 32, 32, 2, 191));
  return [0.7 * fiosPelo(x, y, 128, 32, 192) + 0.3 * falha, falha, 0, 1];
});

// sobreposições: A = cobertura da sobreposição; R = luminância dela; B = 0.
def('costura', 'sobreposicao', 0.5, {}, null, (x, y) => {
  const yy = mod(y, 128), dx = mod(x, 16);
  const linha = Math.abs(yy - 64) < 2.2 && dx < 10;
  const furo = Math.abs(yy - 64) < 1.6 && (dx < 1 || (dx > 9 && dx < 11));
  const vinco = Math.abs(yy - 57) < 1.2;
  const R = furo ? 0.15 : linha ? 0.65 + 0.2 * Math.sin((Math.PI * dx) / 10) : vinco ? 0.3 : 0.5;
  return [R, 0.5, 0, linha || vinco || furo ? 1 : 0];
}, 4);
const REMENDOS = [0, 1, 2].map((k) => ({ x: 512 * h32(k, 1, 201), y: 512 * h32(k, 2, 201), w: 90 + 70 * h32(k, 3, 201), h: 80 + 70 * h32(k, 4, 201) }));
def('remendo', 'sobreposicao', 1.0, {}, null, (x, y) => {
  for (const r of REMENDOS) {
    const dx = dper(x, r.x), dy = dper(y, r.y), bx = r.w / 2 - Math.abs(dx), by = r.h / 2 - Math.abs(dy), borda = Math.min(bx, by);
    if (borda < 0) continue;
    const t = tecido(x, y, 4, cesto, 202, 0.5);
    const ponto = borda > 4 && borda < 6.5 && mod(Math.floor((bx < by ? y : x) / 8), 2) === 0;
    const R = borda < 1.5 ? 0.22 : ponto ? 0.78 : 0.42 + 0.3 * t.perfil + 0.15 * t.var_;
    return [R, 0.5 + t.var_, 0, 1];
  }
  return [0.5, 0.5, 0, 0];
}, 2);
def('desgaste', 'sobreposicao', 1.0, {}, null, (x, y) => {
  const risco = sstep(0.72, 0.76, ruido(x, y, 96, 4, 211));
  const m = cl(sstep(0.45, 0.72, fbm(x, y, 6, 6, 5, 212)) + 0.6 * risco * sstep(0.4, 0.5, fbm(x, y, 6, 6, 3, 213)));
  return [0.62 + 0.15 * fbm(x, y, 128, 128, 2, 214) + 0.1 * risco, 0.5, 0, m];
});
def('sujeira', 'sobreposicao', 1.0, {}, null, (x, y) => {
  const respingo = h32(mod(Math.floor(x), N), mod(Math.floor(y), N), 221) > 0.992 ? 0.8 : 0;
  const m = cl(sstep(0.5, 0.78, fbm(x, y, 4, 4, 5, 222)) + respingo * fbm(x, y, 8, 8, 2, 223));
  return [0.25 + 0.15 * fbm(x, y, 32, 32, 3, 224), 0.5, 0, m];
});
def('puido', 'sobreposicao', 0.6, {}, null, (x, y) => {
  const m = sstep(0.55, 0.68, fbm(x, y, 5, 5, 4, 231));
  const fio = Math.sin((Math.PI * mod(x, 4)) / 4);
  const falha = ruido(x, y, 128, 24, 232) > 0.45;
  return [falha ? 0.12 : 0.35 + 0.4 * fio, 0.5, 0, m];
}, 2);
def('bordado', 'sobreposicao', 0.5, {}, null, (x, y) => {
  y = mod(y, N);
  const yc = 256 + 26 * Math.sin((2 * Math.PI * x) / 128);
  const ramo = Math.abs(y - yc) < 3;
  // folhas alternadas presas ao ramo
  const k = Math.floor((x + 32) / 64), cx = k * 64, lado = k % 2 ? 1 : -1;
  const cy = 256 + 26 * Math.sin((2 * Math.PI * cx) / 128) + lado * 18;
  const u = (dper(x, cx) * 0.8 + (y - cy) * 0.6 * lado), v = (-dper(x, cx) * 0.6 * lado + (y - cy) * 0.8);
  const folha = (u / 16) ** 2 + (v / 7) ** 2 < 1;
  const borda = Math.abs(y - 196) < 2.5 || Math.abs(y - 316) < 2.5;
  const correntinha = borda && mod(x, 8) < 6;
  const cetim = 0.6 + 0.3 * Math.abs(Math.sin((Math.PI * (x + 2 * y)) / 4));
  const on = ramo || folha || correntinha;
  return [on ? (folha ? cetim : 0.72) : 0.5, 0.5, 0, on ? 1 : 0];
}, 4);

// estampas: B = máscara (0 = cor A do slot, 1 = cor da estampa). R = G = 0,5 neutros. A = 1 (sem uso; evita pré-multiplicação).
const est = (id, metros, f) => def(id, 'estampa', metros, {}, null, (x, y) => [0.5, 0.5, f(x, y) ? 1 : 0, 1], 4);
est('listras', 1.0, (x, y) => mod(y, 64) < 22 || Math.abs(mod(y, 64) - 36) < 3);
def('xadrez', 'estampa', 1.0, {}, null, (x, y) => {
  const fx = mod(x, 128) < 40 || Math.abs(mod(x, 128) - 80) < 4, fy = mod(y, 128) < 40 || Math.abs(mod(y, 128) - 80) < 4;
  return [0.5, 0.5, 0.5 * fx + 0.5 * fy, 1];
}, 4);
est('losangos', 0.8, (x, y) => { const d = Math.abs(mod(x, 64) - 32) + Math.abs(mod(y, 64) - 32); return d < 20 || Math.abs(d - 27) < 1.5; });
est('pontos', 0.6, (x, y) => {
  const lin = Math.floor(y / 32), ox = (lin % 2) * 16;
  return Math.hypot(mod(x - ox, 32) - 16, mod(y, 32) - 16) < 7;
});
est('faixas_borda', 1.0, (x, y) => {
  y = mod(y, N);
  const dente = y > 22 && y < 42 && Math.abs(mod(x, 32) - 16) < ((y - 22) / 20) * 10; // triângulos vazados na faixa principal
  return (y >= 16 && y < 48 && !dente) || (y >= 56 && y < 62);
});
est('zigue_zague', 0.8, (x, y) => Math.abs(mod(y + Math.abs(mod(x, 64) - 32), 64) - 32) < 7);
est('escamas', 0.6, (x, y) => {
  // escamas em fileiras deslocadas; a fileira de baixo cobre a de cima
  let melhor = null;
  for (let r = Math.floor(y / 32) - 1; r <= Math.floor(y / 32) + 1; r++) {
    const ox = mod(r, 2) * 16, cx = Math.round((x - ox) / 32) * 32 + ox;
    for (const c of [cx - 32, cx, cx + 32]) {
      const d = Math.hypot(x - c, y - r * 32);
      if (d < 26 && (!melhor || r > melhor.r)) melhor = { r, d };
    }
  }
  return melhor && melhor.d > 21;
});
est('folhas', 0.8, (x, y) => {
  const cx = Math.floor(x / 64), cy = Math.floor(y / 64);
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const i = mod(cx + di, 8), j = mod(cy + dj, 8);
    const px = (cx + di) * 64 + 16 + 32 * h32(i, j, 241), py = (cy + dj) * 64 + 16 + 32 * h32(i, j, 242), ang = 2 * Math.PI * h32(i, j, 243);
    const dx = x - px, dy = y - py, u = dx * Math.cos(ang) + dy * Math.sin(ang), v = -dx * Math.sin(ang) + dy * Math.cos(ang);
    const larg = 9 * Math.sqrt(Math.max(0, 1 - (u / 22) ** 2));
    if (Math.abs(u) < 22 && Math.abs(v) < larg) return !(Math.abs(v) < 0.9 && u > -18);
    if (u < -20 && u > -28 && Math.abs(v) < 1.2) return true; // pecíolo
  }
  return false;
});
est('espinha_de_peixe', 0.6, (x, y) => (Math.floor(x / 32) % 2 ? mod(x + y, 16) : mod(x - y, 16)) < 8);
est('tear', 1.0, (x, y) => {
  const bx = Math.floor(x / 8), by = Math.floor(y / 8);
  const d = Math.abs(mod(bx, 16) - 7.5) + Math.abs(mod(by, 16) - 7.5);
  return d < 8 && Math.floor(d) % 3 === 0;
});

export const DEFINICOES = DEF;

// ---------- métricas ----------
/**
 * Costura do ladrilho: |borda direita - esquerda| comparada com cada par de colunas vizinhas internas.
 * percentil = fração dos pares internos com diferença média menor que a da costura (empates contam meio).
 * Uma costura invisível é indistinguível dos pares internos: percentil <= 0,995 e máximo <= máximo interno.
 */
export function costura(C, eixo = 'x') {
  const p = (a, b) => (eixo === 'x' ? C[a * N + b] : C[b * N + a]);
  const medias = new Float64Array(N);
  let smax = 0, imax = 0;
  for (let b = 0; b < N; b++) {
    let s = 0;
    for (let a = 0; a < N; a++) { const d = Math.abs(p(a, (b + 1) % N) - p(a, b)); s += d; if (b === N - 1) smax = Math.max(smax, d); else imax = Math.max(imax, d); }
    medias[b] = s / N;
  }
  const sm = medias[N - 1];
  let menor = 0, im = 0;
  for (let b = 0; b < N - 1; b++) { im += medias[b]; menor += medias[b] < sm - 1e-12 ? 1 : Math.abs(medias[b] - sm) <= 1e-12 ? 0.5 : 0; }
  const percentil = menor / (N - 1);
  return { costuraMedia: sm, internaMedia: im / (N - 1), percentil, costuraMax: smax, internaMax: imax, ok: percentil <= 0.995 && smax <= imax + 1e-9 };
}
/** Anisotropia (|dR/dx| / |dR/dy|) e periodicidade (proeminência do pico de autocorrelação em x até 48 px). */
export function leitura(R) {
  let gx = 0, gy = 0, m = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = R[y * N + x]; m += v;
    gx += Math.abs(R[y * N + ((x + 1) % N)] - v); gy += Math.abs(R[((y + 1) % N) * N + x] - v);
  }
  m /= N * N;
  let v0 = 0; for (const v of R) v0 += (v - m) ** 2;
  // periodicidade = proeminência do maior pico da autocorrelação (c(l) menos o mínimo anterior); queda monótona dá 0
  let per = 0, lag = 0, minimo = 1;
  for (let l = 1; l <= 48; l++) {
    let c = 0; for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x++) c += (R[y * N + x] - m) * (R[y * N + ((x + l) % N)] - m);
    c /= v0 / 2; minimo = Math.min(minimo, c); if (c - minimo > per) { per = c - minimo; lag = l; }
  }
  return { anisotropia: gx / gy, periodicidade: per, defasagemPx: lag };
}

// ---------- execução ----------
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dirTex = path.join(RAIZ, 'texturas/materiais');
  fs.mkdirSync(dirTex, { recursive: true });
  fs.mkdirSync(path.join(RAIZ, 'materiais'), { recursive: true });
  const camadas = [], metricas = {};
  let indice = 0;
  for (const [id, d] of Object.entries(DEF)) {
    const C = campo(d.f, d.ss);
    if (d.desvio) normalizar(C[0], d.desvio);
    const px = new Uint8Array(N * N * 4);
    for (let k = 0; k < N * N; k++) for (let c = 0; c < 4; c++) px[k * 4 + c] = Math.round(cl(C[c][k]) * 255);
    const arquivo = `texturas/materiais/${id}.png`;
    const { sha256, bytes } = gravar(path.join(RAIZ, arquivo), codificarPng(N, N, px));
    const canalPrincipal = d.tipo === 'estampa' ? 2 : 0;
    const q = (C2) => Array.from(C2, (v) => Math.round(cl(v) * 255) / 255);
    const principal = q(C[canalPrincipal]);
    const cx = costura(principal, 'x'), cy = costura(principal, 'y'), ca = costura(q(C[3]), 'x'), cay = costura(q(C[3]), 'y');
    const ok = (c) => c.ok;
    // prova analítica: f(x + N, y) == f(x, y) (e em y, exceto cabelo) numa grade 64 x 64
    let desvioPeriodo = 0;
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
      const x = i * 8 + 0.37, y = j * 8 + 0.61, a = d.f(x, y), b = d.f(x + N, y), c = d.tipo === 'cabelo' ? a : d.f(x, y + N);
      for (let k = 0; k < 4; k++) desvioPeriodo = Math.max(desvioPeriodo, Math.abs(a[k] - b[k]), Math.abs(a[k] - c[k]));
    }
    metricas[id] = { desvioPeriodo,
      canal: 'RGBA'[canalPrincipal], costuraX: cx, costuraY: cy, costuraAlfaX: ca, costuraAlfaY: cay,
      repeteU: ok(cx) && ok(ca) && desvioPeriodo < 1e-9, repeteV: d.tipo === 'cabelo' ? 'n/a (raiz -> ponta)' : ok(cy) && ok(cay) && desvioPeriodo < 1e-9,
      ...(['couro_curtido', 'couro_cru', 'couro_escuro', 'couro_rustico', 'linho', 'la', 'algodao_grosso', 'canhamo', 'pelagem_curta', 'pelagem_longa', 'pelagem_malhada', 'feltro'].includes(id) ? { leitura: leitura(principal) } : {}),
    };
    camadas.push({ indice: indice++, familia: id, tipo: d.tipo, arquivo, sha256, bytes, metrosPorRepeticao: d.metros,
      escalaUV: +((N / DENSIDADE) / d.metros).toFixed(4), propriedades: d.props });
    console.log(id, sha256.slice(0, 12), metricas[id].repeteU, metricas[id].repeteV);
  }
  const familias = Object.fromEntries(camadas.map((c) => [c.familia, c.indice]));
  familias.pele_corpo = -1;
  const biblioteca = {
    versao: '1.0',
    gerador: 'ferramentas/node/cor_texturas.mjs',
    tamanho: N, formato: 'PNG RGBA8, sRGB não; dados lineares (carregar como dados, sem conversão de cor)',
    densidadeReferenciaPxM: DENSIDADE,
    escalaUV: 'multiplicador de UV sugerido para uma malha com UV a 256 px/m (UV 1,0 = 2 m em 512 px): escalaUV = 2 / metrosPorRepeticao',
    canais: {
      base: 'R luminância (entra na rampa), G variação de fio/fibra, B 0 (sem estampa), A propensão ao desgaste (0,05-1)',
      cabelo: 'R luminância com fios e mechas, G mecha (baixa frequência), B 0, A 1. v = raiz (linha 0, topo da imagem) -> ponta; repete só em u',
      sobreposicao: 'R luminância da sobreposição, G 0,5, B 0, A cobertura (0 fora)',
      estampa: 'R 0,5, G 0,5, B máscara (xadrez usa 0, 0,5 e 1), A 1',
    },
    familias,
    camadas,
    especiais: {
      pele_corpo: { camada: -1, textura: 'textura do corpo (contratos/cor.json texturaCorpo, 512², UV nova)', propriedades: { roughness: 0.6 } },
    },
  };
  const bib = path.join(RAIZ, 'materiais/biblioteca.json');
  fs.writeFileSync(bib, JSON.stringify(biblioteca, null, 2) + '\n');
  fs.writeFileSync(path.join(RAIZ, 'relatorios/tecnico/04-06d-metricas-texturas.json'), JSON.stringify(metricas, null, 2) + '\n');
  console.log('camadas:', camadas.length);
}
