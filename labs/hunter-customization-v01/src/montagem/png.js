// Decodificador PNG mínimo (RGB/RGBA 8 bits, sem entrelaçamento) para texturas de DADOS.
// Não passa por canvas: o canvas pré-multiplica o alfa e perde o RGB onde A é baixo (atlas de materiais).
// Usa DecompressionStream('deflate') (navegador, Worker e Node 18+).

async function inflar(bytes) {
  const ds = new DecompressionStream('deflate');
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}

/** PNG (ArrayBuffer/Uint8Array) -> { w, h, rgba: Uint8Array } sem pré-multiplicar. */
export async function decodificarPng(dados) {
  const u8 = dados instanceof Uint8Array ? dados : new Uint8Array(dados);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 8, w, h, tipo;
  const idat = [];
  while (p < u8.length) {
    const len = dv.getUint32(p), t = String.fromCharCode(...u8.subarray(p + 4, p + 8));
    if (t === 'IHDR') {
      w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); tipo = u8[p + 17];
      if (u8[p + 16] !== 8 || u8[p + 20]) throw new Error('PNG não suportado (só 8 bits, sem entrelaçamento)');
    }
    if (t === 'IDAT') idat.push(u8.subarray(p + 8, p + 8 + len));
    if (t === 'IEND') break;
    p += 12 + len;
  }
  const bpp = tipo === 6 ? 4 : tipo === 2 ? 3 : 0;
  if (!bpp) throw new Error('PNG: só RGB/RGBA 8 bits');
  const total = idat.reduce((s, d) => s + d.length, 0), z = new Uint8Array(total);
  let o = 0;
  for (const d of idat) { z.set(d, o); o += d.length; }
  const raw = await inflar(z), L = w * bpp, px = new Uint8Array(L * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (L + 1)], lin = y * (L + 1) + 1, at = y * L, ant = at - L;
    for (let x = 0; x < L; x++) {
      const v = raw[lin + x], a = x >= bpp ? px[at + x - bpp] : 0, b = y ? px[ant + x] : 0, c = x >= bpp && y ? px[ant + x - bpp] : 0;
      let r = v;
      if (f === 1) r = v + a; else if (f === 2) r = v + b; else if (f === 3) r = v + ((a + b) >> 1);
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[at + x] = r;
    }
  }
  if (bpp === 4) return { w, h, rgba: px };
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = px[i * 3]; rgba[i * 4 + 1] = px[i * 3 + 1]; rgba[i * 4 + 2] = px[i * 3 + 2]; rgba[i * 4 + 3] = 255; }
  return { w, h, rgba };
}
