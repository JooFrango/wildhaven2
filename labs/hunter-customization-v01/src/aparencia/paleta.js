// Paleta por Hunter (contratos/cor.json): DataTexture RGBA8 de 32×24, uma linha por slot, uma rampa de 32 tons
// por linha (sRGB) e o desgaste da peça no alfa. As rampas vêm de src/aparencia/cor.js.
import { DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping, SRGBColorSpace } from 'three';
import { montarPaleta, rampa, corPele, corOlho, pigmentoCabelo, corTintura, oklchParaSrgb, PALETA } from './cor.js';
import { pigmentos } from '../procedural/gerador.js';
import { buscar } from '../core/catalogo.js';

const ESCLERA = [236, 228, 214]; // branco levemente quente nos 4 tons mais altos da linha de olhos
// shortcut: memória sem limite (cores contínuas de cabelo crescem o mapa); pôr teto se passar de alguns milhares
const RAMPAS = new Map();
const ALIAS_OLHO = { castanho_claro: 'mel' };
const TINTA_TATUAGEM = 'indigo_profundo', TINTA_PINTURA = 'urucum', ROUPA_INTIMA = 'cru';

const corCatalogo = (cat, id) => { const o = id && buscar(cat, id)?.item.oklch; return o ? oklchParaSrgb(o) : null; };
const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function corDoOlho(id) {
  const nome = String(id || '').replace(/^olho_/, '');
  try { return corOlho(ALIAS_OLHO[nome] ?? nome); } catch { return corOlho('castanho'); }
}

/** Entradas de montarPaleta para a identidade. cat: catálogo (src/core/catalogo.js). */
export function linhasPaleta(identidade, cat) {
  const N = identidade.natural, C = identidade.cosmetico || {};
  const tom = Number(/(\d+)$/.exec(N.pele?.tom || '')?.[1] ?? 8) - 1;
  const pele = corPele(tom, N.pele?.subtom ?? 'neutro');
  const [L, Ch, h] = pele.oklch;
  const pig = pigmentos(identidade);
  let cabelo = pigmentoCabelo(pig.cabelo);
  const tint = C.tintura && corCatalogo(cat, C.tintura.id);
  if (tint) cabelo = mistura(cabelo, tint, C.tintura.intensidade ?? 1);
  const linhas = {
    pele: { cor: pele.srgb, tipo: 'pele' },
    olhos: { cor: corDoOlho(N.olhos), tipo: 'olho' },
    olho_direito: { cor: corDoOlho(N.olhoDireito ?? N.olhos), tipo: 'olho' }, // heterocromia; sem ela, igual a olhos
    labios: { cor: oklchParaSrgb([L - 0.1, Ch + 0.035, 25]), tipo: 'pele' },
    cabelo: { cor: cabelo, tipo: 'cabelo' },
    barba: { cor: pigmentoCabelo(pig.barba), tipo: 'cabelo' },
    sobrancelha: { cor: pigmentoCabelo(pig.sobrancelha), tipo: 'cabelo' },
    roupa_intima: { cor: corTintura(ROUPA_INTIMA) },
    tatuagem: { cor: corTintura(TINTA_TATUAGEM) },
    pintura: { cor: corTintura(TINTA_PINTURA) },
    cicatriz: { cor: oklchParaSrgb([Math.min(0.95, L + 0.06), Ch * 0.8 + 0.02, (h + 345) % 360]), tipo: 'pele' },
  };
  for (const [slot, peca] of Object.entries({ ...(C.roupas || {}), ...(C.armaduras || {}) })) {
    const alvo = slot in linhas || ['camisa', 'calca', 'botas', 'luvas'].includes(slot) ? slot : 'armadura';
    const canais = ['A', 'B', 'C'].map((k) => corCatalogo(cat, peca?.cores?.[k])).filter(Boolean);
    if (!canais.length) continue;
    linhas[alvo] = canais.slice(0, alvo === 'botas' || alvo === 'luvas' ? 2 : 3).map((cor) => ({ cor, desgaste: peca.desgaste ?? 0 }));
  }
  return linhas;
}

/** Paleta RGBA8 32×24 (Uint8Array) da identidade. */
export function dadosPaleta(identidade, cat) {
  // rampas memorizadas por (tipo, cor): a rampa OKLCH custa ~0,2 ms por linha e as cores se repetem entre Hunters
  const linhas = {};
  for (const [slot, v] of Object.entries(linhasPaleta(identidade, cat)))
    linhas[slot] = (Array.isArray(v) ? v : [v]).map((e) => {
      const ch = `${e.tipo || 'tecido'}|${e.cor.join(',')}`;
      let r = RAMPAS.get(ch);
      if (!r) RAMPAS.set(ch, (r = rampa(e.cor, { tipo: e.tipo || 'tecido' })));
      if (!e.desgaste) return r;
      const c = Uint8Array.from(r), a = Math.round(Math.min(1, Math.max(0, e.desgaste)) * 255);
      for (let i = 3; i < c.length; i += 4) c[i] = a;
      return c;
    });
  const dados = montarPaleta(linhas);
  const W = PALETA.largura;
  for (const y of [1, 23]) for (let x = W - 4; x < W; x++) dados.set(ESCLERA, (y * W + x) * 4);
  return dados;
}

/** DataTexture da paleta (sRGB, filtro linear: o shader amostra no centro da linha, então as linhas não se misturam). */
export function texturaPaleta(identidade, cat, dados = dadosPaleta(identidade, cat)) {
  const t = new DataTexture(dados, PALETA.largura, PALETA.altura, RGBAFormat, UnsignedByteType);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
