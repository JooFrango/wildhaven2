// Lâminas de amostras em render próprio (esferas com mip trilinear, Lambert + especular leve), usando a rampa real de cor.js.
// Saídas: renders/materiais/biblioteca.png e renders/materiais/tons-pele.png. Uso: node ferramentas/node/cor_laminas.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cor from '../../src/aparencia/cor.js';
import { lerPng, Tela } from './cor_png.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const bib = JSON.parse(fs.readFileSync(path.join(RAIZ, 'materiais/biblioteca.json'), 'utf8'));
const lin = (c) => cor.srgbParaLinear(c / 255);
const srgb = (v) => Math.round(Math.min(1, Math.max(0, cor.linearParaSrgb(Math.max(0, v)))) * 255);

// ---------- texturas com mip ----------
export function carregar(familia, arquivo) {
  const c = bib.camadas.find((x) => x.familia === familia);
  const { w, rgba } = lerPng(fs.readFileSync(arquivo || path.join(RAIZ, c.arquivo)));
  const niveis = [];
  let n = w, canais = [0, 1, 2, 3].map((k) => Float32Array.from({ length: n * n }, (_, i) => rgba[i * 4 + k] / 255));
  niveis.push({ n, canais });
  while (n > 1) {
    const m = n / 2, ant = canais;
    canais = ant.map((C) => Float32Array.from({ length: m * m }, (_, i) => {
      const x = (i % m) * 2, y = Math.floor(i / m) * 2;
      return (C[y * n + x] + C[y * n + x + 1] + C[(y + 1) * n + x] + C[(y + 1) * n + x + 1]) / 4;
    }));
    n = m; niveis.push({ n, canais });
  }
  return { ...c, niveis };
}
function bilinear({ n, canais }, k, u, v) {
  const x = u * n - 0.5, y = v * n - 0.5, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const m = (a) => ((a % n) + n) % n, C = canais[k];
  const g = (i, j) => C[m(j) * n + m(i)];
  return (g(ix, iy) * (1 - fx) + g(ix + 1, iy) * fx) * (1 - fy) + (g(ix, iy + 1) * (1 - fx) + g(ix + 1, iy + 1) * fx) * fy;
}
function amostrar(t, k, u, v, lod) {
  const l = Math.min(t.niveis.length - 1, Math.max(0, lod)), a = Math.floor(l), f = l - a;
  const s0 = bilinear(t.niveis[a], k, u, v);
  return f > 0 && a + 1 < t.niveis.length ? s0 * (1 - f) + bilinear(t.niveis[a + 1], k, u, v) * f : s0;
}

// ---------- iluminação ----------
export const LUZES = {
  neutra:     { dir: [-0.45, 0.55, 0.7], cor: [1, 1, 1], int: 1.0, amb: [0.28, 0.28, 0.28] },
  dia:        { dir: [-0.35, 0.75, 0.55], cor: [1, 0.96, 0.88], int: 1.15, amb: [0.2, 0.25, 0.34] },
  entardecer: { dir: [-0.85, 0.2, 0.5], cor: [1, 0.6, 0.33], int: 1.05, amb: [0.16, 0.17, 0.27] },
};
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };

/**
 * Esfera de diâmetro `diam` metros desenhada com `px` pixels. albedo(u, v, lod) -> RGB linear, u e v em metros.
 * pintado(n) opcional: sombreamento pintado que modula a luminância (para a pele).
 */
export function esfera(tela, x0, y0, px, diam, albedo, luz = LUZES.neutra, rough = 0.8, metal = 0) {
  const L = norm(luz.dir), H = norm([L[0], L[1], L[2] + 1]), ss = 2, P = px * ss;
  const mPorSub = (Math.PI * diam) / 2 / P; // metros por subpixel no centro
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    let acc = [0, 0, 0], cob = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const nx = ((x * ss + sx + 0.5) / P) * 2 - 1, ny = -(((y * ss + sy + 0.5) / P) * 2 - 1), r2 = nx * nx + ny * ny;
      if (r2 >= 1) continue;
      const nz = Math.sqrt(1 - r2);
      const u = (Math.atan2(nx, nz) / (2 * Math.PI) + 0.5) * Math.PI * diam, v = (Math.acos(ny) / Math.PI) * (Math.PI * diam) / 2;
      const estica = 1 / Math.max(0.15, nz); // a pegada cresce na borda
      const a = albedo(u, v, mPorSub * estica, [nx, ny, nz]);
      const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const e = (1 - rough) ** 2 * 0.6 * Math.max(0, nx * H[0] + ny * H[1] + nz * H[2]) ** (8 + 60 * (1 - rough));
      for (let c = 0; c < 3; c++) acc[c] += a[c] * (luz.amb[c] + luz.int * luz.cor[c] * d) + e * luz.int * luz.cor[c] * (metal ? a[c] * 2 : 1);
      cob++;
    }
    if (!cob) continue;
    const fundo = tela.px.subarray(((y0 + y) * tela.w + x0 + x) * 4);
    const f = cob / (ss * ss);
    tela.ponto(x0 + x, y0 + y, acc.map((v, c) => Math.round(srgb(v / cob) * f + fundo[c] * (1 - f))));
  }
}

/** Albedo de uma camada de material: rampa da tintura sobre R, com lod pela pegada em texels. */
export function albedoMaterial(t, ramp) {
  const k = 512 / t.metrosPorRepeticao; // texels por metro
  return (u, v, mPorSub) => {
    const lod = Math.log2(Math.max(1e-6, mPorSub * k));
    const R = amostrar(t, 0, u / t.metrosPorRepeticao, v / t.metrosPorRepeticao, lod);
    return cor.amostrarRampa(ramp, R).map(lin);
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) principal();

function principal() {
// ---------- biblioteca.png ----------
const TINTAS = ['cru', 'garanca', 'indigo_profundo'];
const bases = bib.camadas.filter((c) => c.tipo === 'base');
const cabelos = bib.camadas.filter((c) => c.tipo === 'cabelo');
const extras = bib.camadas.filter((c) => c.tipo === 'sobreposicao' || c.tipo === 'estampa');
const S = 132, ROW = S + 12, X1 = 200;
const W = X1 + 4 * (S + 14) + 10;
const H = 70 + bases.length * ROW + 40 + cabelos.length * ROW + 40 + Math.ceil(extras.length / 4) * (S + 34) + 10;
const tela = new Tela(W, H);
tela.texto(10, 10, 'BIBLIOTECA DE MATERIAIS V01  (ESFERA 0,5 M, MIP TRILINEAR)', [240, 240, 240], 2);
tela.texto(10, 34, 'COL 1: LADRILHO 2X2 (R)   COL 2-4: TINTURAS ' + TINTAS.join(', '), [180, 180, 180], 1);
tela.texto(10, 46, 'R VIA RAMPA DE COR.JS, LUZ NEUTRA', [180, 180, 180], 1);
let y = 64;
const ladrilho = (t, x0, y0, k, f) => {
  // 2 x 2 repetições reduzidas para S px, para inspecionar a costura do ladrilho
  const lod = Math.log2((2 * 512) / S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) tela.ponto(x0 + i, y0 + j, f(amostrar(t, k, (2 * (i + 0.5)) / S, (2 * (j + 0.5)) / S, lod), i, j));
};
for (const c of bases) {
  const t = carregar(c.familia);
  tela.texto(10, y + 8, c.familia, [235, 235, 235], 2);
  tela.texto(10, y + 30, `${c.metrosPorRepeticao} M/REP  R ${c.propriedades.roughness}`, [170, 170, 170], 1);
  ladrilho(t, X1, y, 0, (v) => [v * 255, v * 255, v * 255].map(Math.round));
  TINTAS.forEach((id, k) => {
    const ramp = cor.rampa(cor.corTintura(id), { tipo: 'tecido' });
    esfera(tela, X1 + (k + 1) * (S + 14), y, S, 0.5, albedoMaterial(t, ramp), LUZES.neutra, c.propriedades.roughness, c.propriedades.metalness || 0);
  });
  y += ROW;
}
y += 10;
tela.texto(10, y, 'CABELO E BARBA (PLANO 0,25 M, RAIZ EM CIMA)  PIGMENTOS: CASTANHO, LOIRO, RUIVO', [240, 240, 240], 1);
y += 24;
const PIGS = ['castanho', 'loiro', 'ruivo'];
for (const c of cabelos) {
  const t = carregar(c.familia);
  tela.texto(10, y + 8, c.familia, [235, 235, 235], 2);
  ladrilho(t, X1, y, 0, (v) => [v * 255, v * 255, v * 255].map(Math.round));
  PIGS.forEach((p, k) => {
    const ramp = cor.rampa(cor.pigmentoCabelo(cor.PIGMENTO_CABELO.presets[p]), { tipo: 'cabelo' });
    const lod = Math.log2((0.25 / c.metrosPorRepeticao) * 512 / S);
    const x0 = X1 + (k + 1) * (S + 14);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const R = amostrar(t, 0, ((i + 0.5) / S) * 0.25 / c.metrosPorRepeticao, ((j + 0.5) / S) * 0.25 / c.metrosPorRepeticao, lod);
      tela.ponto(x0 + i, y + j, cor.amostrarRampa(ramp, R).map(Math.round));
    }
  });
  y += ROW;
}
y += 10;
tela.texto(10, y, 'SOBREPOSICOES SOBRE LINHO CRU (A) E ESTAMPAS EM LINHO (B: INDIGO LAVADO X CRU)', [240, 240, 240], 1);
y += 22;
{
  const linho = carregar('linho');
  const rBase = cor.rampa(cor.corTintura('cru')), rOver = cor.rampa(cor.corTintura('nogueira')), rEst = cor.rampa(cor.corTintura('indigo_lavado'));
  const lod = Math.log2(512 / S);
  extras.forEach((c, n) => {
    const t = carregar(c.familia), x0 = 10 + (n % 4) * (S + 40), y0 = y + Math.floor(n / 4) * (S + 34);
    tela.texto(x0, y0, c.familia, [220, 220, 220], 1);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = (i + 0.5) / S, v = (j + 0.5) / S, Rl = amostrar(linho, 0, u * 1.25, v * 1.25, lod + 0.3);
      let rgb;
      if (c.tipo === 'estampa') {
        const B = amostrar(t, 2, u, v, lod), a = cor.amostrarRampa(rEst, Rl), b = cor.amostrarRampa(rBase, Rl);
        rgb = a.map((x, q) => x * (1 - B) + b[q] * B);
      } else {
        const A = amostrar(t, 3, u, v, lod), R = amostrar(t, 0, u, v, lod), a = cor.amostrarRampa(rBase, Rl), b = cor.amostrarRampa(rOver, R);
        rgb = a.map((x, q) => x * (1 - A) + b[q] * A);
      }
      tela.ponto(x0 + i, y0 + 12 + j, rgb.map(Math.round));
    }
  });
}
fs.mkdirSync(path.join(RAIZ, 'renders/materiais'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'renders/materiais/biblioteca.png'), tela.png());

// ---------- tons-pele.png ----------
{
  const D = 46, PX = D + 6, X0 = 110, TIT = 26;
  const BLOCO = TIT + 4 * (PX + 10) + 8;
  const t2 = new Tela(X0 + 16 * PX + 10, 40 + 3 * BLOCO);
  t2.texto(10, 10, 'TONS DE PELE: 16 TONS X 4 SUBTONS, RAMPA REAL DE COR.JS, 3 LUZES', [240, 240, 240], 2);
  const feltro = carregar('feltro');
  Object.entries(LUZES).forEach(([nome, luz], b) => {
    const yb = 40 + b * BLOCO;
    t2.texto(10, yb, 'LUZ ' + nome, [255, 220, 160], 2);
    for (let tom = 0; tom < 16; tom++) t2.texto(X0 + tom * PX + 18, yb + 17, String(tom), [150, 150, 150], 1);
    cor.SUBTONS.forEach((s, k) => {
      const ys = yb + TIT + k * (PX + 10);
      t2.texto(10, ys + 18, s, [220, 220, 220], 2);
      for (let tom = 0; tom < 16; tom++) {
        const ramp = cor.rampa(cor.corPele(tom, k).srgb, { tipo: 'pele' }), x0 = X0 + tom * PX;
        // luminância "pintada" como na textura do corpo: forma assada (centro claro, borda escura) + poros finos
        const alb = (u, v, m, n) => {
          const poro = amostrar(feltro, 0, u * 4, v * 4, Math.log2(Math.max(1e-6, m * 2048))) - 0.5;
          return cor.amostrarRampa(ramp, 0.5 + 0.28 * (n[2] - 0.62) + 0.35 * poro).map(lin);
        };
        esfera(t2, x0, ys, D, 0.2, alb, luz, 0.6);
        if (b === 0) for (let i = 0; i < D; i++) t2.ret(x0 + i, ys + D + 2, 1, 6, Array.from(ramp.slice(Math.floor((i * 32) / D) * 4, Math.floor((i * 32) / D) * 4 + 3)));
      }
    });
  });
  fs.writeFileSync(path.join(RAIZ, 'renders/materiais/tons-pele.png'), t2.png());
}
console.log('lâminas gravadas');
}
