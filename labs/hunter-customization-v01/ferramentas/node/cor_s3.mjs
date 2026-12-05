// Spike S3: rampa (gradient map) contra multiplicação sobre a luminância real de cabelo_liso.png.
// Saídas: renders/materiais/S3.png, relatorios/tecnico/S3-rampa-vs-multiplicacao.md e S3-medidas.json.
// Uso: node ferramentas/node/cor_s3.mjs (depois de cor_texturas.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cor from '../../src/aparencia/cor.js';
import { lerPng, Tela } from './cor_png.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tex = lerPng(fs.readFileSync(path.join(RAIZ, 'texturas/materiais/cabelo_liso.png')));
const N = tex.w;
const lum = new Float64Array(N * N).map((_, i) => tex.rgba[i * 4] / 255);
const ord = Array.from(lum).sort((a, b) => a - b);
const pct = (p) => ord[Math.floor(p * (ord.length - 1))];
const ESCURA = pct(0.1), CLARA = pct(0.9);

const CORES = ['preto', 'castanho', 'loiro', 'ruivo', 'grisalho', 'branco'];
const metodos = {
  rampa: (base) => { const r = cor.rampa(base, { tipo: 'cabelo' }); return (l) => ({ rgb: cor.amostrarRampa(r, l), cortado: false }); },
  // multiplicação normalizada (lum 0,5 -> cor base), em linear, como base × textura no shader
  multiplicacao: (base) => {
    const bl = base.map((c) => cor.srgbParaLinear(c / 255)), k = 1 / cor.srgbParaLinear(0.5);
    return (l) => {
      const f = cor.srgbParaLinear(l) * k, v = bl.map((c) => c * f);
      return { rgb: v.map((c) => cor.linearParaSrgb(Math.min(1, c)) * 255), cortado: v.some((c) => c > 1) };
    };
  },
};

const lab = (rgb) => cor.srgbParaOklab(rgb.map((c) => Math.round(c)));
const sat = (rgb) => { const [L, a, b] = lab(rgb); return Math.hypot(a, b) / Math.max(L, 1e-3); };

const medidas = {};
for (const nome of CORES) {
  const base = cor.pigmentoCabelo(cor.PIGMENTO_CABELO.presets[nome]);
  const [Lb, ab, bb] = cor.srgbParaOklab(base), Cb = Math.hypot(ab, bb);
  medidas[nome] = { base: cor.srgbParaHex(base), oklchBase: cor.srgbParaOklch(base).map((v) => +v.toFixed(4)) };
  for (const [m, fab] of Object.entries(metodos)) {
    const f = fab(base);
    const e = f(ESCURA), c = f(CLARA), le = lab(e.rgb), lc = lab(c.rgb);
    let cortados = 0, sL = 0, sL2 = 0;
    for (let i = 0; i < lum.length; i += 3) { const r = f(lum[i]); if (r.cortado) cortados++; const L = lab(r.rgb)[0]; sL += L; sL2 += L * L; }
    const n = Math.ceil(lum.length / 3), dp = Math.sqrt(sL2 / n - (sL / n) ** 2);
    medidas[nome][m] = {
      deltaL: +(lc[0] - le[0]).toFixed(4),
      deltaE: +Math.hypot(lc[0] - le[0], lc[1] - le[1], lc[2] - le[2]).toFixed(4),
      desvioL: +dp.toFixed(4),
      LEscura: +le[0].toFixed(4), LClara: +lc[0].toFixed(4),
      satSombraRelativa: Cb > 0.02 ? +(sat(e.rgb) / (Cb / Lb)).toFixed(3) : null,
      fracaoCortada: +(cortados / n).toFixed(4),
    };
  }
}

const resumo = {};
for (const m of Object.keys(metodos)) {
  const dl = CORES.map((c) => medidas[c][m].deltaL), ss = CORES.map((c) => medidas[c][m].satSombraRelativa).filter((v) => v !== null);
  resumo[m] = {
    deltaLMin: Math.min(...dl), deltaLMax: Math.max(...dl), dispersaoDeltaL: +(Math.max(...dl) / Math.min(...dl)).toFixed(2),
    satSombraMin: Math.min(...ss), fracaoCortadaMax: Math.max(...CORES.map((c) => medidas[c][m].fracaoCortada)),
  };
}
// Regra declarada antes da medição: vence quem tiver ΔL mínimo maior, dispersão de ΔL menor,
// saturação relativa na sombra >= 0,95 nas cores cromáticas e nenhum pixel cortado. Empate -> rampa (o contrato).
const pontos = { rampa: 0, multiplicacao: 0 };
const R = resumo.rampa, M = resumo.multiplicacao;
pontos[R.deltaLMin >= M.deltaLMin ? 'rampa' : 'multiplicacao']++;
pontos[R.dispersaoDeltaL <= M.dispersaoDeltaL ? 'rampa' : 'multiplicacao']++;
if (R.satSombraMin >= 0.95) pontos.rampa++; if (M.satSombraMin >= 0.95) pontos.multiplicacao++;
if (R.fracaoCortadaMax === 0) pontos.rampa++; if (M.fracaoCortadaMax === 0) pontos.multiplicacao++;
const decisao = pontos.rampa >= pontos.multiplicacao ? 'rampa' : 'multiplicacao';
const saida = { textura: 'texturas/materiais/cabelo_liso.png', mechaEscura: ESCURA, mechaClara: CLARA, medidas, resumo, pontos, decisao };
fs.writeFileSync(path.join(RAIZ, 'relatorios/tecnico/S3-medidas.json'), JSON.stringify(saida, null, 2) + '\n');

// ---------- imagem ----------
const CW = 224, CH = 112, X0 = 150, Y0 = 56, LH = CH + 26;
const tela = new Tela(X0 + 2 * (CW + 24) + 10, Y0 + CORES.length * LH + 10);
tela.texto(10, 10, 'S3  RAMPA  X  MULTIPLICACAO   CABELO_LISO  P10/P90', [235, 235, 235], 2);
tela.texto(X0, 36, 'RAMPA', [200, 220, 255], 2); tela.texto(X0 + CW + 24, 36, 'MULTIPLICACAO', [255, 220, 200], 2);
CORES.forEach((nome, k) => {
  const y = Y0 + k * LH, base = cor.pigmentoCabelo(cor.PIGMENTO_CABELO.presets[nome]);
  tela.texto(10, y + 4, nome, [235, 235, 235], 2);
  tela.ret(10, y + 26, 60, 40, base);
  Object.keys(metodos).forEach((m, j) => {
    const f = metodos[m](base), x0 = X0 + j * (CW + 24);
    for (let yy = 0; yy < CH; yy++) for (let xx = 0; xx < CW; xx++) {
      // recorte 2:1 do ladrilho (fios na vertical, raiz em cima)
      tela.ponto(x0 + xx, y + yy, f(lum[(yy * 2) * N + xx * 2]).rgb.map(Math.round));
    }
    const md = medidas[nome][m];
    tela.texto(x0, y + CH + 6, `DL ${md.deltaL.toFixed(3)} SAT ${md.satSombraRelativa ?? '-'} CORTE ${(md.fracaoCortada * 100).toFixed(0)}%`, [210, 210, 210], 1);
  });
});
fs.writeFileSync(path.join(RAIZ, 'renders/materiais/S3.png'), tela.png());
console.log(JSON.stringify({ resumo, pontos, decisao }, null, 1));
