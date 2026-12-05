// PNG mínimo (8 bits, RGB ou RGBA, sem entrelaçamento) para as ferramentas de marcas.
// Escrita determinística: filtro Sub em todas as linhas e zlib nível 9, sem blocos de data/hora.
import { deflateSync, inflateSync } from 'node:zlib';

const TABELA = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABELA[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii');
  const out = Buffer.alloc(12 + dados.length);
  out.writeUInt32BE(dados.length, 0);
  t.copy(out, 4);
  Buffer.from(dados).copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([t, Buffer.from(dados)])), 8 + dados.length);
  return out;
}

/** dados: Uint8Array/Uint8ClampedArray com `canais` (3 ou 4) bytes por pixel, linha 0 = topo. */
export function escreverPNG(largura, altura, dados, canais = 4) {
  const linha = largura * canais;
  const bruto = Buffer.alloc((linha + 1) * altura);
  for (let y = 0; y < altura; y++) {
    const o = y * (linha + 1), s = y * linha;
    bruto[o] = 1; // Sub
    for (let i = 0; i < linha; i++) bruto[o + 1 + i] = (dados[s + i] - (i >= canais ? dados[s + i - canais] : 0)) & 0xff;
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largura, 0); ihdr.writeUInt32BE(altura, 4);
  ihdr[8] = 8; ihdr[9] = canais === 4 ? 6 : 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr), bloco('IDAT', deflateSync(bruto, { level: 9 })), bloco('IEND', Buffer.alloc(0)),
  ]);
}

/** Devolve {width, height, data: Uint8ClampedArray RGBA}, como ImageData. */
export function lerPNG(buf) {
  let p = 8, w = 0, h = 0, tipo = 0;
  const idat = [];
  while (p < buf.length) {
    const n = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4); tipo = d[9];
      if (d[8] !== 8 || (tipo !== 2 && tipo !== 6) || d[12] !== 0) throw new Error('PNG não suportado (só RGB/RGBA 8 bits sem entrelaçamento)');
    } else if (t === 'IDAT') idat.push(d);
    p += 12 + n;
  }
  const c = tipo === 6 ? 4 : 3, linha = w * c, z = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(linha * h);
  for (let y = 0; y < h; y++) {
    const f = z[y * (linha + 1)], o = y * (linha + 1) + 1, s = y * linha;
    for (let i = 0; i < linha; i++) {
      const a = i >= c ? px[s + i - c] : 0, b = y ? px[s - linha + i] : 0, cc = y && i >= c ? px[s - linha + i - c] : 0;
      let v = z[o + i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const q = a + b - cc, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - cc); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : cc; }
      px[s + i] = v & 0xff;
    }
  }
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = px[i * c]; data[i * 4 + 1] = px[i * c + 1]; data[i * 4 + 2] = px[i * c + 2];
    data[i * 4 + 3] = c === 4 ? px[i * c + 3] : 255;
  }
  return { width: w, height: h, data };
}
