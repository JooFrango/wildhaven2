// PNG RGBA8 mínimo (gravação e leitura) e uma fonte bitmap 5x7 para as lâminas. Sem dependências.
import zlib from 'node:zlib';
import fs from 'node:fs';
import crypto from 'node:crypto';

const TAB = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = TAB[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
  return Buffer.concat([len, t, dados, crc]);
}

/** Codifica RGBA8 (Uint8Array w*h*4) em PNG. Filtro fixo Sub e zlib nível 9: saída determinística. */
export function codificarPng(w, h, rgba) {
  const linha = w * 4 + 1, raw = Buffer.alloc(linha * h);
  for (let y = 0; y < h; y++) {
    raw[y * linha] = 1;
    for (let x = 0; x < w * 4; x++) {
      const v = rgba[y * w * 4 + x], esq = x >= 4 ? rgba[y * w * 4 + x - 4] : 0;
      raw[y * linha + 1 + x] = (v - esq) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr),
    bloco('IDAT', zlib.deflateSync(raw, { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
}

/** Lê PNG RGBA8 ou RGB8 não entrelaçado (todos os 5 filtros). Devolve {w, h, rgba}. */
export function lerPng(buf) {
  let p = 8, w, h, tipo, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); tipo = d[9]; if (d[8] !== 8 || d[12]) throw new Error('PNG não suportado'); }
    if (t === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = tipo === 6 ? 4 : tipo === 2 ? 3 : 0;
  if (!bpp) throw new Error('PNG: só RGB/RGBA 8 bits');
  const raw = zlib.inflateSync(Buffer.concat(idat)), L = w * bpp, px = new Uint8Array(L * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (L + 1)];
    for (let x = 0; x < L; x++) {
      const v = raw[y * (L + 1) + 1 + x], a = x >= bpp ? px[y * L + x - bpp] : 0, b = y ? px[(y - 1) * L + x] : 0;
      const c = x >= bpp && y ? px[(y - 1) * L + x - bpp] : 0;
      let r = v;
      if (f === 1) r = v + a; else if (f === 2) r = v + b; else if (f === 3) r = v + ((a + b) >> 1);
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[y * L + x] = r & 255;
    }
  }
  if (bpp === 4) return { w, h, rgba: px };
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) rgba.set([px[i * 3], px[i * 3 + 1], px[i * 3 + 2], 255], i * 4);
  return { w, h, rgba };
}

export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export function gravar(caminho, buf) { fs.writeFileSync(caminho, buf); return { sha256: sha256(buf), bytes: buf.length }; }

// ---------- tela simples para lâminas ----------
export class Tela {
  constructor(w, h, fundo = [30, 30, 32]) {
    this.w = w; this.h = h; this.px = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) this.px.set([...fundo, 255], i * 4);
  }
  ponto(x, y, rgb) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.px[i] = rgb[0]; this.px[i + 1] = rgb[1]; this.px[i + 2] = rgb[2]; this.px[i + 3] = 255;
  }
  ret(x, y, w, h, rgb) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.ponto(x + i, y + j, rgb); }
  texto(x, y, s, rgb = [235, 235, 235], esc = 2) {
    for (const ch of s.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')) {
      const g = FONTE[ch] || FONTE['?'];
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++)
        if ((g[j] >> (4 - i)) & 1) this.ret(x + i * esc, y + j * esc, esc, esc, rgb);
      x += 6 * esc;
    }
  }
  png() { return codificarPng(this.w, this.h, this.px); }
}

// Fonte 5x7: cada número é uma linha de 5 bits.
const FONTE = {
  ' ': [0, 0, 0, 0, 0, 0, 0], '?': [14, 17, 1, 2, 4, 0, 4], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8],
  ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0], '_': [0, 0, 0, 0, 0, 0, 31], '/': [1, 1, 2, 4, 8, 16, 16],
  '=': [0, 0, 31, 0, 31, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8],
  '>': [8, 4, 2, 1, 2, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2], '+': [0, 4, 4, 31, 4, 4, 0], 'X': [17, 17, 10, 4, 10, 17, 17],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [31, 2, 4, 2, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14], '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 2, 12],
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [28, 18, 17, 17, 17, 18, 28],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
};
