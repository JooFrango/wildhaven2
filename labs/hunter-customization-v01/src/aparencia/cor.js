// Sistema de cor dos Hunters V01 (agente 04/06D). Módulo ES sem dependências: navegador e Node.
// Convenções: sRGB em bytes 0-255; OKLab/OKLCH com L em 0-1 e matiz em graus.
// Os dados (tons, olhos, tinturas, pigmento) vivem aqui; pele/*.json e materiais/tinturas.json
// são gerados a partir deles por ferramentas/node/cor_dados.mjs (fonte única).

// ---------- conversões ----------
export const srgbParaLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linearParaSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function linearParaOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabParaLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function oklabParaOklch([L, a, b]) {
  const h = (Math.atan2(b, a) * 180) / Math.PI;
  return [L, Math.hypot(a, b), h < 0 ? h + 360 : h];
}

export function oklchParaOklab([L, C, h]) {
  const r = (h * Math.PI) / 180;
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

export const srgbParaOklab = (rgb) => linearParaOklab(rgb.map((c) => srgbParaLinear(c / 255)));
export const srgbParaOklch = (rgb) => oklabParaOklch(srgbParaOklab(rgb));

const dentro = (lin) => lin.every((c) => c >= -1e-6 && c <= 1 + 1e-6);

/** OKLCH -> OKLCH dentro do gamut sRGB, reduzindo só o croma (L e matiz preservados). */
export function noGamut([L, C, h]) {
  L = Math.min(1, Math.max(0, L));
  if (dentro(oklabParaLinear(oklchParaOklab([L, C, h])))) return [L, C, h];
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (dentro(oklabParaLinear(oklchParaOklab([L, m, h])))) lo = m; else hi = m;
  }
  return [L, lo, h];
}

/** OKLCH -> sRGB em bytes (com mapeamento de gamut por croma). */
export function oklchParaSrgb(lch) {
  const lin = oklabParaLinear(oklchParaOklab(noGamut(lch)));
  return lin.map((c) => Math.round(Math.min(1, Math.max(0, linearParaSrgb(Math.min(1, Math.max(0, c))))) * 255));
}

export const hexParaSrgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const srgbParaHex = (rgb) => '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');

/** Distância euclidiana em OKLab entre duas cores sRGB (bytes). */
export function deltaE(a, b) {
  const p = srgbParaOklab(a), q = srgbParaOklab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

function paraOklch(cor) {
  if (typeof cor === 'string') return srgbParaOklch(hexParaSrgb(cor));
  if (Array.isArray(cor) || ArrayBuffer.isView(cor)) return srgbParaOklch(Array.from(cor).slice(0, 3));
  if (cor && cor.oklch) return cor.oklch.slice();
  if (cor && cor.srgb) return srgbParaOklch(cor.srgb);
  throw new TypeError('cor: use "#rrggbb", [r,g,b] 0-255, {oklch:[L,C,h]} ou {srgb:[r,g,b]}');
}

// ---------- rampa ----------
export const TONS_RAMPA = 32;

// amplitude: ΔL total entre o tom 0 e o 31. pesoLuz: quanto do espaço livre acima de L é usado.
// satSombra: ganho de saturação (C/L) no tom 0. dessatLuz: perda de croma no tom 31.
// quenteSombra: graus máximos de giro do matiz em direção a matizQuente nas sombras.
export const PERFIS_RAMPA = {
  pele:   { amplitude: 0.34, pesoLuz: 0.45, satSombra: 0.3, dessatLuz: 0.4, quenteSombra: 10, matizQuente: 35 },
  cabelo: { amplitude: 0.42, pesoLuz: 0.5, satSombra: 0.2, dessatLuz: 0.45, quenteSombra: 0, matizQuente: 35 },
  tecido: { amplitude: 0.4, pesoLuz: 0.5, satSombra: 0.2, dessatLuz: 0.35, quenteSombra: 0, matizQuente: 35 },
  olho:   { amplitude: 0.3, pesoLuz: 0.5, satSombra: 0.2, dessatLuz: 0.3, quenteSombra: 0, matizQuente: 35 },
};
const L_MIN = 0.03, L_MAX = 0.985;

/** Tom OKLCH da rampa na posição t (0 = sombra, 0,5 = cor base, 1 = luz). */
export function tomRampa(corBase, t, opcoes = {}) {
  const p = { ...PERFIS_RAMPA[opcoes.tipo || 'tecido'], ...opcoes };
  const [Lb, Cb, hb] = paraOklch(corBase);
  const folgaBaixo = Math.max(0, Lb - L_MIN), folgaAlto = Math.max(0, L_MAX - Lb);
  const soma = p.pesoLuz * folgaAlto + folgaBaixo || 1;
  const desce = Math.min(folgaBaixo, (p.amplitude * folgaBaixo) / soma);
  const sobe = Math.min(folgaAlto, (p.amplitude * p.pesoLuz * folgaAlto) / soma);
  const satBase = Cb / Math.max(Lb, 0.05);
  if (t <= 0.5) {
    const a = (0.5 - t) / 0.5;
    const L = Lb - desce * a;
    let h = hb;
    if (p.quenteSombra && Cb > 0.01) {
      const d = ((p.matizQuente - hb + 540) % 360) - 180;
      h = hb + Math.max(-p.quenteSombra, Math.min(p.quenteSombra, d)) * a;
    }
    return [L, satBase * (1 + p.satSombra * a) * L, (h + 360) % 360];
  }
  const b = (t - 0.5) / 0.5;
  return [Lb + sobe * b, Cb * (1 - p.dessatLuz * b), hb];
}

/**
 * Rampa de 32 tons (gradient map) para uma linha da paleta: Uint8Array(32*4) RGBA.
 * O texel i representa a luminância t = (i + 0,5) / 32; o tom médio (t = 0,5, entre os texels 15 e 16) é a cor base.
 * opcoes: { tipo: 'pele'|'cabelo'|'tecido'|'olho', desgaste: 0-1 (vai no alfa), e qualquer campo de PERFIS_RAMPA }.
 */
export function rampa(corBase, opcoes = {}) {
  const out = new Uint8Array(TONS_RAMPA * 4);
  const alfa = Math.round(Math.min(1, Math.max(0, opcoes.desgaste ?? 0)) * 255);
  for (let i = 0; i < TONS_RAMPA; i++) {
    const rgb = oklchParaSrgb(tomRampa(corBase, (i + 0.5) / TONS_RAMPA, opcoes));
    out.set([...rgb, alfa], i * 4);
  }
  return out;
}

/** Amostra a rampa como o shader (filtro linear, u = lum, borda presa). Devolve sRGB float 0-255. */
export function amostrarRampa(r, lum) {
  const x = Math.min(TONS_RAMPA - 1, Math.max(0, lum * TONS_RAMPA - 0.5));
  const i = Math.floor(x), f = x - i, j = Math.min(TONS_RAMPA - 1, i + 1);
  return [0, 1, 2].map((c) => r[i * 4 + c] * (1 - f) + r[j * 4 + c] * f);
}

// ---------- pigmento do cabelo ----------
// Modelo de absorção: refletância linear por canal = fibra × exp(-(eu·σeu + feo·σfeo)); o grisalho mistura
// (em linear, como fios misturados) com a fibra sem pigmento.
export const PIGMENTO_CABELO = {
  versao: 1,
  modelo: 'refletancia_linear = fibra * exp(-(eumelanina*sigmaEumelanina + feomelanina*sigmaFeomelanina)); final = (1-grisalho)*pigmentado + grisalho*fibraBranca',
  fibra: [0.8, 0.72, 0.55],
  fibraBranca: [0.72, 0.72, 0.69],
  sigmaEumelanina: [3.8, 4.1, 4.4],
  sigmaFeomelanina: [0.5, 2.0, 4.5],
  presets: {
    preto:            { eumelanina: 0.95, feomelanina: 0.08, grisalho: 0 },
    castanho_escuro:  { eumelanina: 0.7, feomelanina: 0.12, grisalho: 0 },
    castanho:         { eumelanina: 0.5, feomelanina: 0.16, grisalho: 0 },
    castanho_claro:   { eumelanina: 0.32, feomelanina: 0.16, grisalho: 0 },
    loiro_escuro:     { eumelanina: 0.18, feomelanina: 0.14, grisalho: 0 },
    loiro:            { eumelanina: 0.08, feomelanina: 0.1, grisalho: 0 },
    loiro_claro:      { eumelanina: 0.03, feomelanina: 0.06, grisalho: 0 },
    ruivo_morango:    { eumelanina: 0.05, feomelanina: 0.4, grisalho: 0 },
    ruivo:            { eumelanina: 0.1, feomelanina: 0.7, grisalho: 0 },
    acobreado_escuro: { eumelanina: 0.28, feomelanina: 0.65, grisalho: 0 },
    grisalho:         { eumelanina: 0.7, feomelanina: 0.1, grisalho: 0.55 },
    branco:           { eumelanina: 0.3, feomelanina: 0.05, grisalho: 1 },
  },
};

export function pigmentoCabelo({ eumelanina = 0.5, feomelanina = 0.1, grisalho = 0 } = {}) {
  const P = PIGMENTO_CABELO;
  const cl = (v) => Math.min(1, Math.max(0, v));
  const eu = cl(eumelanina), fe = cl(feomelanina), g = cl(grisalho);
  return [0, 1, 2].map((c) => {
    const pig = P.fibra[c] * Math.exp(-(eu * P.sigmaEumelanina[c] + fe * P.sigmaFeomelanina[c]));
    return Math.round(linearParaSrgb((1 - g) * pig + g * P.fibraBranca[c]) * 255);
  });
}

// ---------- pele ----------
export const SUBTONS = ['frio', 'neutro', 'quente', 'oliva'];
// dh: giro de matiz (graus); c: multiplicador de croma; dl: ajuste de L.
const AJUSTE_SUBTOM = [
  { dh: -16, c: 0.88, dl: 0.004 },
  { dh: 0, c: 1, dl: 0 },
  { dh: 9, c: 1.1, dl: 0 },
  { dh: 18, c: 0.85, dl: -0.01 },
];

/** Tom de pele. tom: 0 (muito claro) a 15 (muito escuro), contínuo. subtom: 0-3 contínuo ou id ('frio'...). */
export function corPele(tom, subtom = 1) {
  const s = typeof subtom === 'string' ? SUBTONS.indexOf(subtom) : subtom;
  if (!(s >= 0 && s <= 3)) throw new RangeError('subtom fora de 0-3');
  const x = Math.min(1, Math.max(0, tom / 15));
  const i = Math.min(2, Math.floor(s)), f = s - i, A = AJUSTE_SUBTOM[i], B = AJUSTE_SUBTOM[i + 1];
  const aj = { dh: A.dh + (B.dh - A.dh) * f, c: A.c + (B.c - A.c) * f, dl: A.dl + (B.dl - A.dl) * f };
  const L = 0.925 - 0.56 * x + aj.dl;
  const C = (x < 0.55 ? 0.036 + 0.052 * (x / 0.55) : 0.088 - 0.03 * ((x - 0.55) / 0.45)) * aj.c;
  const h = 58 - 10 * x + aj.dh;
  const oklch = noGamut([L, C, h]);
  return { oklch, srgb: oklchParaSrgb(oklch) };
}

// ---------- olhos ----------
export const OLHOS = [
  { id: 'quase_preto', nome: 'Quase preto', oklch: [0.26, 0.025, 50] },
  { id: 'castanho_escuro', nome: 'Castanho-escuro', oklch: [0.34, 0.05, 55] },
  { id: 'castanho', nome: 'Castanho', oklch: [0.43, 0.075, 60] },
  { id: 'mel', nome: 'Mel', oklch: [0.55, 0.1, 70] },
  { id: 'ambar', nome: 'Âmbar', oklch: [0.62, 0.12, 78] },
  { id: 'avela', nome: 'Avelã', oklch: [0.52, 0.075, 95] },
  { id: 'verde', nome: 'Verde', oklch: [0.56, 0.085, 140] },
  { id: 'verde_acinzentado', nome: 'Verde-acinzentado', oklch: [0.6, 0.045, 165] },
  { id: 'azul', nome: 'Azul', oklch: [0.6, 0.09, 245] },
  { id: 'azul_claro', nome: 'Azul-claro', oklch: [0.72, 0.065, 235] },
  { id: 'azul_acinzentado', nome: 'Azul-acinzentado', oklch: [0.6, 0.04, 232] },
  { id: 'cinza', nome: 'Cinza', oklch: [0.67, 0.01, 250] },
];
export const HETEROCROMIA = {
  probabilidade: 0.006,
  tipos: { completa: 0.7, setorial: 0.3 },
  distanciaMinimaOklab: 0.1,
  regra: 'Sorteio em fluxo próprio. Com a probabilidade indicada, o segundo olho (completa) ou um setor da íris (setorial) recebe outra cor da lista, sorteada entre as que distam pelo menos distanciaMinimaOklab da primeira.',
};

export function corOlho(id) {
  const o = OLHOS.find((x) => x.id === id);
  if (!o) throw new RangeError(`olho desconhecido: ${id}`);
  return oklchParaSrgb(o.oklch);
}

// ---------- tinturas naturais (sem néon: croma <= 0,13) ----------
export const TINTURAS = [
  { id: 'cru', nome: 'Cru (sem tingir)', fonte: 'fibra natural', oklch: [0.86, 0.03, 85] },
  { id: 'alvejado_sol', nome: 'Alvejado ao sol', fonte: 'sol e cinza', oklch: [0.92, 0.015, 95] },
  { id: 'indigo_profundo', nome: 'Índigo profundo', fonte: 'índigo', oklch: [0.32, 0.075, 262] },
  { id: 'indigo_lavado', nome: 'Índigo lavado', fonte: 'índigo', oklch: [0.58, 0.06, 250] },
  { id: 'pastel_isatis', nome: 'Pastel-dos-tintureiros', fonte: 'ísatis', oklch: [0.68, 0.045, 235] },
  { id: 'garanca', nome: 'Garança', fonte: 'raiz de garança', oklch: [0.47, 0.12, 28] },
  { id: 'garanca_rosada', nome: 'Garança rosada', fonte: 'garança e alúmen', oklch: [0.66, 0.08, 20] },
  { id: 'cochonilha_fosca', nome: 'Carmim fosco', fonte: 'cochonilha', oklch: [0.42, 0.11, 10] },
  { id: 'urucum', nome: 'Urucum', fonte: 'sementes de urucum', oklch: [0.66, 0.13, 55] },
  { id: 'curcuma', nome: 'Cúrcuma', fonte: 'rizoma de cúrcuma', oklch: [0.78, 0.12, 88] },
  { id: 'reseda', nome: 'Gualda', fonte: 'reseda', oklch: [0.82, 0.1, 100] },
  { id: 'casca_cebola', nome: 'Casca de cebola', fonte: 'casca de cebola', oklch: [0.6, 0.1, 60] },
  { id: 'nogueira', nome: 'Nogueira', fonte: 'casca de noz', oklch: [0.4, 0.045, 60] },
  { id: 'casca_carvalho', nome: 'Casca de carvalho', fonte: 'tanino de carvalho', oklch: [0.55, 0.05, 75] },
  { id: 'castanha', nome: 'Castanha', fonte: 'ouriço de castanha', oklch: [0.46, 0.06, 50] },
  { id: 'ferrugem', nome: 'Ferrugem', fonte: 'óxido de ferro', oklch: [0.52, 0.1, 45] },
  { id: 'ocre', nome: 'Ocre', fonte: 'argila ocre', oklch: [0.68, 0.1, 75] },
  { id: 'argila_vermelha', nome: 'Argila vermelha', fonte: 'argila', oklch: [0.53, 0.08, 38] },
  { id: 'hena', nome: 'Hena', fonte: 'folhas de hena', oklch: [0.56, 0.1, 50] },
  { id: 'carvao', nome: 'Carvão', fonte: 'fuligem e ferro', oklch: [0.27, 0.008, 260] },
  { id: 'cinza_lenha', nome: 'Cinza de lenha', fonte: 'lixívia de cinzas', oklch: [0.62, 0.008, 80] },
  { id: 'musgo', nome: 'Musgo', fonte: 'musgo e ferro', oklch: [0.5, 0.07, 125] },
  { id: 'urtiga', nome: 'Urtiga', fonte: 'folhas de urtiga', oklch: [0.6, 0.06, 115] },
  { id: 'liquen', nome: 'Líquen', fonte: 'orcina de líquen', oklch: [0.5, 0.07, 340] },
  { id: 'sabugueiro', nome: 'Sabugueiro', fonte: 'bagas de sabugueiro', oklch: [0.42, 0.06, 310] },
  { id: 'indigo_garanca', nome: 'Ameixa (índigo e garança)', fonte: 'sobretingimento', oklch: [0.36, 0.08, 330] },
  { id: 'indigo_gualda', nome: 'Verde-floresta (índigo e gualda)', fonte: 'sobretingimento', oklch: [0.42, 0.08, 155] },
  { id: 'ferro_tanino', nome: 'Cinza-ferro', fonte: 'tanino e ferro', oklch: [0.4, 0.02, 230] },
];

export function corTintura(id) {
  const t = TINTURAS.find((x) => x.id === id);
  if (!t) throw new RangeError(`tintura desconhecida: ${id}`);
  return oklchParaSrgb(t.oklch);
}

// ---------- paleta 32x24 (contratos/cor.json) ----------
export const PALETA = { largura: 32, altura: 24 };
export const LINHAS = { pele: 0, olhos: 1, labios: 2, cabelo: 3, barba: 4, sobrancelha: 5, roupa_intima: 6,
  camisa: 7, calca: 10, botas: 13, luvas: 15, armadura: 17, tatuagem: 20, pintura: 21, cicatriz: 22, olho_direito: 23 };
export const CANAIS_POR_SLOT = { camisa: 3, calca: 3, botas: 2, luvas: 2, armadura: 3, cabelo: 1, barba: 1 };
const TIPO_POR_SLOT = { pele: 'pele', labios: 'pele', cicatriz: 'pele', olhos: 'olho', olho_direito: 'olho', cabelo: 'cabelo', barba: 'cabelo', sobrancelha: 'cabelo' };

/**
 * Monta a paleta RGBA8 32x24 (linha y = slot, coluna = tom; alfa = desgaste da linha).
 * linhas: { slot: entrada | [entrada, ...] } com slot de cor.json (ou índice numérico de linha).
 * entrada: { cor, tipo?, desgaste?, ...opções de rampa } ou uma rampa Uint8Array(128) pronta.
 * Uma lista preenche os canais A, B, C do slot em linhas consecutivas. Linhas vazias ficam zeradas.
 */
export function montarPaleta(linhas) {
  const { largura: W, altura: H } = PALETA;
  const out = new Uint8Array(W * H * 4);
  for (const [slot, valor] of Object.entries(linhas)) {
    const y0 = /^\d+$/.test(slot) ? Number(slot) : LINHAS[slot];
    if (y0 === undefined) throw new RangeError(`slot desconhecido: ${slot}`);
    const lista = Array.isArray(valor) ? valor : [valor];
    const max = CANAIS_POR_SLOT[slot] ?? 1;
    if (lista.length > max) throw new RangeError(`${slot} aceita ${max} canal(is)`);
    lista.forEach((e, k) => {
      const y = y0 + k;
      if (y >= H) throw new RangeError('linha fora da paleta');
      const r = ArrayBuffer.isView(e) ? e : rampa(e.cor, { tipo: TIPO_POR_SLOT[slot] || 'tecido', ...e });
      if (r.length !== W * 4) throw new RangeError('rampa deve ter 128 bytes');
      out.set(r, y * W * 4);
      if (!ArrayBuffer.isView(e)) {
        const a = Math.round(Math.min(1, Math.max(0, e.desgaste ?? 0)) * 255);
        for (let x = 0; x < W; x++) out[(y * W + x) * 4 + 3] = a;
      }
    });
  }
  return out;
}
