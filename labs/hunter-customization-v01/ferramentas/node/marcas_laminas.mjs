// Lâminas das marcas: renders/marcas/atlas.png (atlas com ids) e renders/marcas/veterano_uv_real.png
// (Hunter veterano sobre a UV real e a prévia do corpo). Determinístico.
// Uso: node ferramentas/node/marcas_laminas.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escreverPNG, lerPNG } from './marcas_png.mjs';
import { comporDecalques } from '../../src/aparencia/decalques.js';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lerJSON = (rel) => JSON.parse(readFileSync(join(LAB, rel), 'utf8'));

// fonte 5×7 (maiúsculas, dígitos e alguns sinais)
const FONTE = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010',
  G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11111915131111', O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211',
  S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E',
  4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C',
  _: '0000000000001F', '-': '0000001F000000', '.': '00000000000C0C', ':': '000C0C000C0C00', ' ': '00000000000000', '(': '02040808080402',
  ')': '08040202020408', '/': '01010204081010', ',': '000000000C0408', '=': '00001F001F0000', '+': '0004041F040400', '%': '18190204081303',
  '[': '0E08080808080E', ']': '0E02020202020E',
};
class Img {
  constructor(w, h, cor) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 3); for (let i = 0; i < w * h; i++) this.d.set(cor, i * 3); }
  px(x, y, cor, a = 1) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 3;
    for (let k = 0; k < 3; k++) this.d[o + k] = Math.round(this.d[o + k] * (1 - a) + cor[k] * a);
  }
  ret(x, y, w, h, cor) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, cor); }
  borda(x, y, w, h, cor) { this.ret(x, y, w, 1, cor); this.ret(x, y + h - 1, w, 1, cor); this.ret(x, y, 1, h, cor); this.ret(x + w - 1, y, 1, h, cor); }
  texto(x, y, s, esc, cor) {
    const t = s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
    for (const ch of t) {
      const g = FONTE[ch] ?? FONTE[' '];
      for (let r = 0; r < 7; r++) { const b = parseInt(g.slice(r * 2, r * 2 + 2), 16); for (let c = 0; c < 5; c++) if (b & (16 >> c)) this.ret(x + c * esc, y + r * esc, esc, esc, cor); }
      x += 6 * esc;
    }
  }
  png() { return escreverPNG(this.w, this.h, this.d, 3); }
}
const grava = (rel, buf) => { const p = join(LAB, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, buf); };

const atlasJson = lerJSON('marcas/atlas_decalques.json');
const atlas = lerPNG(readFileSync(join(LAB, 'marcas/atlas_decalques.png')));
const zonas = lerJSON('contratos/uv-zonas.json');

// ---------- lâmina do atlas ----------
const CORES_CAT = { cicatriz: [176, 70, 60], tatuagem: [40, 90, 110], pintura: [190, 120, 40], natural: [120, 90, 70], sobrancelha: [80, 60, 50], sombra_barba: [60, 60, 60] };
{
  const ids = Object.keys(atlasJson.itens), COLS = 10, TW = 272, TH = 252, TOPO = 64;
  const L = new Img(COLS * TW, TOPO + Math.ceil(ids.length / COLS) * TH, [228, 224, 216]);
  L.texto(16, 14, 'WILDHAVEN HUNTERS V01 - ATLAS DE DECALQUES (85 CARIMBOS, R = INTENSIDADE)', 3, [30, 30, 30]);
  L.texto(16, 44, 'CICATRIZ  TATUAGEM  PINTURA  NATURAL  SOBRANCELHA  SOMBRA DE BARBA   (COR DA FAIXA = CATEGORIA; MEDIDA EM CM)', 2, [60, 60, 60]);
  ids.forEach((id, i) => {
    const it = atlasJson.itens[id], [rx, ry, rw, rh] = it.rect, x0 = (i % COLS) * TW, y0 = TOPO + Math.floor(i / COLS) * TH;
    L.ret(x0 + 4, y0 + 4, TW - 8, TH - 8, [246, 243, 236]);
    const ox = x0 + Math.floor((TW - rw) / 2), oy = y0 + 8 + Math.floor((204 - rh) / 2), tinta = it.densidade ? [70, 45, 30] : [20, 20, 24];
    for (let j = 0; j < rh; j++) for (let k = 0; k < rw; k++) { const r = atlas.data[((ry + j) * atlas.width + rx + k) * 4] / 255; if (r > 0) L.px(ox + k, oy + j, tinta, r); }
    L.borda(ox - 1, oy - 1, rw + 2, rh + 2, [200, 196, 188]);
    L.ret(x0 + 4, y0 + 214, TW - 8, 4, CORES_CAT[it.categoria]);
    L.texto(x0 + 6, y0 + 222, id, 2, [20, 20, 20]);
    L.texto(x0 + TW - 6 - 6 * `${it.cm[0]}X${it.cm[1]}`.length, y0 + 8, `${it.cm[0]}X${it.cm[1]}`, 1, [110, 110, 110]);
  });
  grava('renders/marcas/atlas.png', L.png());
}

// ---------- veterano sobre a UV real ----------
function rampa(base) {
  const out = [];
  for (let c = 0; c < 32; c++) {
    const t = c / 16, w = (c - 16) / 15;
    out.push(base.map((b) => Math.round(c <= 16 ? b * (0.28 + 0.72 * t) : b + (242 - b) * 0.6 * w)));
  }
  return out;
}
const paleta = new Uint8Array(32 * 24 * 4).fill(255);
for (const [linha, hex] of [[0, '#e0a878'], [4, '#3a2a20'], [5, '#2e221b'], [20, '#1f3a3a'], [21, '#2b2724'], [22, '#c99a86']]) {
  const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  rampa(base).forEach((c, col) => paleta.set([...c, 255], (linha * 32 + col) * 4));
}
const PAL = { width: 32, height: 24, data: paleta };
const previa = lerPNG(readFileSync(join(LAB, 'texturas/corpo/corpo_previa_v01.png')));
const dados = lerPNG(readFileSync(join(LAB, 'texturas/corpo/corpo_dados_v01.png')));
const N = zonas.tamanho;

// marcos medidos na textura (B: 0,25 lábios, 0,5 íris), só para conferência visual
const grupos = { labios: [], iris: [] };
for (let i = 0; i < N * N; i++) { const b = dados.data[i * 4 + 2]; if (b === 64) grupos.labios.push(i); else if (b === 128) grupos.iris.push(i); }
const media = (idx) => [idx.reduce((a, i) => a + (i % N) + 0.5, 0) / idx.length, idx.reduce((a, i) => a + Math.floor(i / N) + 0.5, 0) / idx.length];
const boca = media(grupos.labios), meio = boca[0];
const olhoE = media(grupos.iris.filter((i) => i % N >= meio)), olhoD = media(grupos.iris.filter((i) => i % N < meio)); // X+ (esquerda do personagem) fica em u maior

const veterano = lerJSON('marcas/exemplo_veterano.json');
const decBruto = comporDecalques(veterano, atlas, atlasJson, zonas, PAL);
const cor = (dec, x, y) => { const o = y * N + x, a = dec[o * 4 + 3] / 255; return [0, 1, 2].map((k) => Math.round(previa.data[o * 4 + k] * (1 - a) + dec[o * 4 + k] * a)); };
const cantosZona = (z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [
  (z.centro[0] + a * z.meiaLargura * z.eixoU[0] + b * z.meiaAltura * z.eixoV[0]) * N, (1 - (z.centro[1] + a * z.meiaLargura * z.eixoU[1] + b * z.meiaAltura * z.eixoV[1])) * N]);
function linha(img, ox, oy, esc, p, q, c) {
  const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * esc);
  for (let i = 0; i <= n; i++) img.px(Math.round(ox + (p[0] + ((q[0] - p[0]) * i) / n) * esc), Math.round(oy + (p[1] + ((q[1] - p[1]) * i) / n) * esc), c);
}
const contorno = (img, ox, oy, esc, z, c) => { const k = cantosZona(z); for (let i = 0; i < 4; i++) linha(img, ox, oy, esc, k[i], k[(i + 1) % 4], c); };
const cruz = (img, ox, oy, esc, [x, y], c) => { linha(img, ox, oy, esc, [x - 3, y], [x + 3, y], c); linha(img, ox, oy, esc, [x, y - 3], [x, y + 3], c); };

const ESC = 2, ZOOM = 3, FX = 296, FY = 90, FW = 160, FH = 160, TOPO = 64;
const V = new Img(16 + N * ESC + 32 + FW * ZOOM + 16, TOPO + N * ESC + 40, [24, 24, 26]);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) V.ret(16 + x * ESC, TOPO + y * ESC, ESC, ESC, cor(decBruto, x, y));
for (const [nome, z] of Object.entries(zonas.zonas)) {
  contorno(V, 16, TOPO, ESC, z, nome === 'rosto' ? [255, 80, 80] : [90, 200, 255]);
  const k = cantosZona(z), lx = Math.min(...k.map((p) => p[0])), ly = Math.min(...k.map((p) => p[1])); // rótulo acima da caixa
  V.texto(16 + Math.round(lx * ESC), TOPO + Math.max(0, Math.round(ly * ESC) - 9), nome, 1, [255, 255, 255]);
}
const painel = (dec, zs, oy, titulo) => {
  const ox = 16 + N * ESC + 32;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) V.ret(ox + x * ZOOM, oy + y * ZOOM, ZOOM, ZOOM, cor(dec, FX + x, FY + y));
  for (const nome of ['rosto', 'testa', 'bochecha_e', 'bochecha_d']) contorno(V, ox - FX * ZOOM, oy - FY * ZOOM, ZOOM, zs.zonas[nome], nome === 'rosto' ? [255, 80, 80] : [90, 200, 255]);
  for (const p of [olhoE, olhoD, boca]) cruz(V, ox - FX * ZOOM, oy - FY * ZOOM, ZOOM, p, [0, 255, 160]);
  V.texto(ox, oy - 14, titulo, 2, [220, 220, 220]);
};
painel(decBruto, zonas, TOPO + 16, 'ROSTO 3X (CONTRATO ' + zonas.versao + ')');
V.texto(16, 12, 'HUNTER VETERANO - DECALQUES NA UV REAL (CORPO_PREVIA_V01, 512 AMPLIADA 2X)', 3, [235, 235, 235]);
V.texto(16, 40, 'ZONAS DE CONTRATOS/UV-ZONAS.JSON V' + zonas.versao + ' (VERMELHO = ROSTO).  CRUZES VERDES = IRIS E LABIOS MEDIDOS NO CANAL B.', 2, [190, 190, 190]);
grava('renders/marcas/veterano_uv_real.png', V.png());
console.log(JSON.stringify({ olhoE, olhoD, boca }));
