// Decalques por Hunter: compõe cicatrizes, tatuagens, pinturas, marcas naturais, sobrancelha e sombra de barba
// numa textura RGBA (512² por padrão) sobre a UV do corpo. Módulo ES puro; roda no navegador e no Node.
//
// Convenções
// - Zonas (contratos/uv-zonas.json): UV 0..1 com v para cima. Pixel: x = u·N, y = (1 − v)·N (linha 0 = topo).
//   Em three.js, com a UV glTF (t = 1 − v), use a CanvasTexture com flipY = false.
// - Posição de um decalque: `uv` local da zona, 0..1 (0,0 = canto inferior esquerdo da zona, no sistema eixoU/eixoV);
//   `rot` em graus, anti-horário; `escala` (padrão 1) multiplica o tamanho físico do carimbo (cm do atlas).
// - Tamanho físico da zona: meiaLarguraCm/meiaAlturaCm; sem eles, zonasUV.pxPorCm (texels de N por cm).
// - Saída: RGBA não pré-multiplicado; RGB = cor do decalque, A = cobertura. O shader faz mix(pele, rgb, a).

const OFFSET_MISTURA = { tinta: 0, escurecer: -8, clarear: 8 };
const MAX_SUPER = 4;

/** Lista ordenada dos decalques de uma identidade (de baixo para cima). */
export function listarDecalques(identidade, atlasJson) {
  const itens = atlasJson.itens, nat = identidade.natural || {}, adq = identidade.adquirido || {}, cos = identidade.cosmetico || {};
  const comPadrao = (id, d = {}) => {
    const it = itens[id];
    if (!it) throw new Error(`decalque desconhecido: ${id}`);
    const p = it.padrao || {};
    return { id, zona: d.zona ?? p.zona, uv: d.uv ?? p.uv ?? [0.5, 0.5], rot: d.rot ?? p.rot ?? 0, escala: d.escala ?? 1, intensidade: d.intensidade ?? 1, densidade: d.densidade ?? 1 };
  };
  const lista = [];
  for (const m of nat.marcas || []) lista.push(comPadrao(m.tipo, m));
  const idBarba = cos.sombraBarbaId ?? (typeof cos.barba === 'string' && cos.barba.startsWith('bsb_') ? cos.barba : null) ?? (cos.sombraBarba > 0 ? 'bsb_sombra_rala' : null);
  if (idBarba) { const s = cos.sombraBarba ?? 1; if (s > 0) lista.push(comPadrao(idBarba, { intensidade: Math.min(1, 0.4 + s), densidade: s })); }
  if (cos.sobrancelha) lista.push(comPadrao(cos.sobrancelha, { densidade: cos.sobrancelhaDensidade ?? 1 }));
  for (const d of adq.tatuagens || []) lista.push(comPadrao(d.id, d));
  for (const d of adq.cicatrizes || []) lista.push(comPadrao(d.id, d));
  for (const d of cos.pinturas || []) lista.push(comPadrao(d.id, d));
  return lista;
}

function corDaPaleta(paleta, linha, coluna) {
  const dados = paleta.data ?? paleta, w = paleta.width ?? 32, o = (linha * w + coluna) * 4;
  return [dados[o], dados[o + 1], dados[o + 2]];
}

function amostrar(img, x, y) { // bilinear em R e G; fora da imagem = 0
  const w = img.width, h = img.height, d = img.data;
  const fx = x - 0.5, fy = y - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  let r = 0, g = 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const xi = x0 + i, yj = y0 + j;
    if (xi < 0 || yj < 0 || xi >= w || yj >= h) continue;
    const p = (i ? tx : 1 - tx) * (j ? ty : 1 - ty), o = (yj * w + xi) * 4;
    r += d[o] * p; g += d[o + 1] * p;
  }
  return [r / 255, g / 255];
}

/**
 * Compõe os decalques. atlasImg: {width, height, data RGBA} (ImageData). paletaRGBA: ImageData 32×24 ou Uint8Array.
 * Devolve Uint8ClampedArray RGBA de N×N (N = zonasUV.tamanho, padrão 512).
 */
export function comporDecalques(identidade, atlasImg, atlasJson, zonasUV, paletaRGBA) {
  const N = zonasUV.tamanho ?? 512;
  const acc = new Float32Array(N * N * 4); // RGB pré-multiplicado + A
  for (const d of listarDecalques(identidade, atlasJson)) carimbar(acc, N, d, atlasJson.itens[d.id], atlasImg, zonasUV, paletaRGBA);
  const out = new Uint8ClampedArray(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const a = acc[i * 4 + 3];
    if (a <= 0) continue;
    out[i * 4] = Math.round(acc[i * 4] / a); out[i * 4 + 1] = Math.round(acc[i * 4 + 1] / a); out[i * 4 + 2] = Math.round(acc[i * 4 + 2] / a);
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return out;
}

function carimbar(acc, N, d, it, atlas, zonasUV, paleta) {
  const z = zonasUV.zonas[d.zona];
  if (!z) throw new Error(`zona desconhecida: ${d.zona} (${d.id})`);
  const nu = Math.hypot(z.eixoU[0], z.eixoU[1]), nv = Math.hypot(z.eixoV[0], z.eixoV[1]);
  const eU = [z.eixoU[0] / nu, z.eixoU[1] / nu], eV = [z.eixoV[0] / nv, z.eixoV[1] / nv];
  const cmW = z.meiaLarguraCm ?? (z.meiaLargura * N) / zonasUV.pxPorCm, cmH = z.meiaAlturaCm ?? (z.meiaAltura * N) / zonasUV.pxPorCm;
  if (!(cmW > 0 && cmH > 0)) throw new Error(`zona ${d.zona} sem tamanho físico (meiaLarguraCm/meiaAlturaCm ou pxPorCm)`);
  const th = (d.rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
  let sw = it.cm[0] * d.escala, sh = it.cm[1] * d.escala;
  // o carimbo girado cabe inteiro na zona: reduz se for maior e prende o centro (nada é cortado na borda)
  let ex = (Math.abs(c) * sw + Math.abs(s) * sh) / 2, ey = (Math.abs(s) * sw + Math.abs(c) * sh) / 2;
  const red = Math.min(1, cmW / ex, cmH / ey);
  sw *= red; sh *= red; ex *= red; ey *= red;
  const cx = Math.min(Math.max((d.uv[0] - 0.5) * 2 * cmW, -cmW + ex), cmW - ex);
  const cy = Math.min(Math.max((d.uv[1] - 0.5) * 2 * cmH, -cmH + ey), cmH - ey);
  // UV por cm ao longo de cada eixo da zona
  const ku = z.meiaLargura / cmW, kv = z.meiaAltura / cmH;
  const cantos = [[-ex, -ey], [ex, -ey], [ex, ey], [-ex, ey]].map(([x, y]) => {
    const lx = cx + x, ly = cy + y;
    const u = z.centro[0] + eU[0] * lx * ku + eV[0] * ly * kv, v = z.centro[1] + eU[1] * lx * ku + eV[1] * ly * kv;
    return [u * N, (1 - v) * N];
  });
  const x0 = Math.max(0, Math.floor(Math.min(...cantos.map((p) => p[0])))), x1 = Math.min(N - 1, Math.ceil(Math.max(...cantos.map((p) => p[0]))));
  const y0 = Math.max(0, Math.floor(Math.min(...cantos.map((p) => p[1])))), y1 = Math.min(N - 1, Math.ceil(Math.max(...cantos.map((p) => p[1]))));
  const [rx, ry, rw, rh] = it.rect;
  const pxOutPorCm = Math.min(z.meiaLargura / cmW, z.meiaAltura / cmH) * N;
  const k = Math.max(1, Math.min(MAX_SUPER, Math.ceil(rw / sw / pxOutPorCm)));
  const coluna = Math.min(31, Math.max(0, (it.tom ?? 16) + (OFFSET_MISTURA[it.mistura] ?? 0)));
  const [cr, cg, cb] = corDaPaleta(paleta, it.linhaCor, coluna);
  const forca = (it.opacidade ?? 1) * d.intensidade, dens = d.densidade;
  for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
    let a = 0;
    for (let sj = 0; sj < k; sj++) for (let si = 0; si < k; si++) {
      const u = (px + (si + 0.5) / k) / N, v = 1 - (py + (sj + 0.5) / k) / N;
      const du = u - z.centro[0], dv = v - z.centro[1];
      const lx = (du * eU[0] + dv * eU[1]) / ku, ly = (du * eV[0] + dv * eV[1]) / kv;
      if (Math.abs(lx) > cmW || Math.abs(ly) > cmH) continue;
      const qx = lx - cx, qy = ly - cy, sx = qx * c + qy * s, sy = -qx * s + qy * c;
      const tu = sx / sw + 0.5, tv = 0.5 - sy / sh;
      if (tu < 0 || tu > 1 || tv < 0 || tv > 1) continue;
      let [r, g] = amostrar(atlas, rx + tu * rw, ry + tv * rh);
      if (it.densidade) r *= Math.min(1, Math.max(0, (dens - g) * 20 + 0.5));
      a += r;
    }
    a = (a / (k * k)) * forca;
    if (a <= 0) continue;
    const o = (py * N + px) * 4, f = 1 - a;
    acc[o] = cr * a + acc[o] * f; acc[o + 1] = cg * a + acc[o + 1] * f; acc[o + 2] = cb * a + acc[o + 2] * f; acc[o + 3] = a + acc[o + 3] * f;
  }
}

/** Nova identidade com a cicatriz acrescentada ao fim de adquirido.cicatrizes (lista só de acréscimo). */
export function adicionarCicatriz(identidade, { id, zona, uv, rot = 0, escala, intensidade } = {}) {
  if (typeof id !== 'string' || !/^cic_[a-z0-9_]+$/.test(id)) throw new Error('id de cicatriz inválido');
  if (typeof zona !== 'string' || !zona) throw new Error('zona inválida');
  if (!Array.isArray(uv) || uv.length !== 2 || uv.some((x) => typeof x !== 'number' || !(x >= 0 && x <= 1))) throw new Error('uv deve ser [u, v] em 0..1');
  if (typeof rot !== 'number' || !Number.isFinite(rot)) throw new Error('rot inválida');
  const nova = { id, zona, uv: [uv[0], uv[1]], rot };
  if (escala !== undefined) nova.escala = escala;
  if (intensidade !== undefined) nova.intensidade = intensidade;
  const adq = identidade.adquirido || { cicatrizes: [], tatuagens: [] };
  return { ...identidade, adquirido: { ...adq, cicatrizes: [...(adq.cicatrizes || []), nova] } };
}

// ---------- navegador ----------
function criarCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
/** HTMLImageElement/ImageBitmap -> ImageData (para atlas e paleta). */
export function imagemParaRGBA(img) {
  const c = criarCanvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height);
}
/** RGBA N×N -> canvas para `new THREE.CanvasTexture(canvas)` (flipY = false com UV glTF). */
export function paraCanvas(rgba, N = 512) {
  const c = criarCanvas(N, N);
  c.getContext('2d').putImageData(new ImageData(rgba, N, N), 0, 0);
  return c;
}
