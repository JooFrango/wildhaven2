// Utilitários dos testes do gerador procedural (Node).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { carregarCatalogo, criarCatalogo } from '../../src/core/catalogo.js';
import { validar } from '../../src/procedural/gerador.js';

export const RAIZ = new URL('../../', import.meta.url);
export const lerJson = (rel) => JSON.parse(readFileSync(new URL(rel, RAIZ), 'utf8'));
export const INDICE_REAL = 'catalogos/indice.json', INDICE_SIMULADO = 'catalogos/simulado/indice.json';
export const catalogoSimulado = () => carregarCatalogo(INDICE_SIMULADO, async (c) => lerJson(c));
export const catalogoReal = () => carregarCatalogo(INDICE_REAL, async (c) => lerJson(c));

/** Cópia de um catálogo com uma alteração aplicada aos JSON crus (cópias independentes): alterar(indice, categorias). */
export function catalogoAlterado(alterar, caminhoIndice = INDICE_REAL) {
  const base = caminhoIndice.slice(0, caminhoIndice.lastIndexOf('/') + 1), indice = lerJson(caminhoIndice);
  const categorias = Object.fromEntries(Object.entries(indice.categorias).map(([k, e]) => [k, lerJson(base + (typeof e === 'string' ? e : e.arquivo))]));
  alterar(indice, categorias);
  return criarCatalogo(indice, categorias);
}

const D = lerJson('config/procedural/distribuicoes.json');
export const ALVOS = {
  sexo: D.sexo,
  faixaEtaria: Object.fromEntries(D.faixasEtarias.map((f) => [f.id, f.p])),
  tipoCorporal: D.tipoCorporal,
  barbaMasculino: D.barba.probs,
};

const freq = (contagem, n) => Object.fromEntries(Object.entries(contagem).map(([k, v]) => [k, v / n]));
const conta = (o, k) => { o[k] = (o[k] || 0) + 1; };

/** Mede frequências de um lote de identidades e conta as inválidas. */
export function medir(lote, cat) {
  const c = { sexo: {}, faixaEtaria: {}, tipoCorporal: {}, barbaMasculino: {} };
  const cicFaixa = {}, nFaixa = {};
  let masc = 0, invalidas = 0, tat = 0, pin = 0, hetero = 0, tint = 0, rostoMax = 0;
  const exemplosInvalidos = [];
  for (const h of lote) {
    const v = validar(h, cat);
    if (!v.valido) { invalidas++; if (exemplosInvalidos.length < 3) exemplosInvalidos.push({ seed: h.seed, erros: v.erros }); }
    const N = h.natural, C = h.cosmetico;
    conta(c.sexo, N.sexo);
    const fx = D.faixasEtarias.find((f) => N.idade >= f.min && N.idade <= f.max).id;
    conta(c.faixaEtaria, fx); conta(nFaixa, fx);
    if (h.adquirido.cicatrizes.length) conta(cicFaixa, fx);
    conta(c.tipoCorporal, N.corpo.tipo);
    if (N.sexo === 'masculino') { masc++; conta(c.barbaMasculino, C.barba ? 'modelo' : C.sombraBarba > 0 ? 'sombra' : 'sem'); }
    if (h.adquirido.tatuagens.length) tat++;
    if (C.pinturas.length) pin++;
    if (N.olhoDireito) hetero++;
    if (C.tintura) tint++;
    const zr = D.marcas.zonasRosto;
    rostoMax = Math.max(rostoMax, [...h.adquirido.cicatrizes, ...h.adquirido.tatuagens, ...C.pinturas].filter((d) => zr.includes(d.zona)).length);
  }
  const n = lote.length;
  const medido = { sexo: freq(c.sexo, n), faixaEtaria: freq(c.faixaEtaria, n), tipoCorporal: freq(c.tipoCorporal, n), barbaMasculino: freq(c.barbaMasculino, masc) };
  const comparacao = {};
  let maiorDesvioPP = 0;
  for (const [traco, alvo] of Object.entries(ALVOS)) {
    comparacao[traco] = Object.fromEntries(Object.entries(alvo).map(([k, p]) => {
      const m = medido[traco][k] || 0, dpp = Math.round((m - p) * 10000) / 100;
      maiorDesvioPP = Math.max(maiorDesvioPP, Math.abs(dpp));
      return [k, { alvo: p, medido: Math.round(m * 10000) / 10000, desvioPP: dpp }];
    }));
  }
  const pct = (x, d) => Math.round((x / d) * 10000) / 10000;
  return {
    n, invalidas, exemplosInvalidos, maiorDesvioPP, comparacao,
    outros: {
      cicatrizPorFaixa: Object.fromEntries(D.faixasEtarias.map((f, i) => [f.id, { alvo: D.marcas.cicatrizPorFaixa[i], medido: pct(cicFaixa[f.id] || 0, nFaixa[f.id]) }])),
      tatuagem: { alvo: D.marcas.tatuagem, medido: pct(tat, n) },
      pintura: { alvo: D.marcas.pintura, medido: pct(pin, n) },
      heterocromia: { alvo: cat.categorias.olhos?.meta?.heterocromia?.probabilidade ?? D.heterocromia.probabilidade, medido: pct(hetero, n) },
      tinturaCabelo: { alvo: D.tinturaCabelo, medido: pct(tint, n) },
      maxMarcasNoRosto: { limite: D.marcas.rostoMax, medido: rostoMax },
    },
  };
}

/** SHA-256 dos arquivos de que a saída do gerador depende (índice, fontes, config e contratos), em ordem de caminho. */
export function hashesFontes(caminhoIndice = INDICE_REAL) {
  const base = caminhoIndice.slice(0, caminhoIndice.lastIndexOf('/') + 1), indice = lerJson(caminhoIndice);
  const arquivos = new Set([caminhoIndice, 'config/procedural/distribuicoes.json', 'config/procedural/regras.json', 'config/procedural/perfis.json',
    'config/procedural/arquetipos.json', 'contratos/morphs.json', 'contratos/identidade.schema.json']);
  for (const e of Object.values(indice.categorias)) arquivos.add(new URL(base + (typeof e === 'string' ? e : e.arquivo), RAIZ).href.slice(RAIZ.href.length));
  return Object.fromEntries([...arquivos].sort().map((a) => [a, createHash('sha256').update(readFileSync(new URL(a, RAIZ))).digest('hex')]));
}
