// Utilitários dos testes e da medida do montador (Node).
import './three-node.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import * as N from '../../src/montagem/nucleo.js';

export const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
export const lerBin = async (c) => { const b = readFileSync(new URL(c, new URL('../../', import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
export const json = (c) => JSON.parse(readFileSync(new URL(c, new URL('../../', import.meta.url)), 'utf8'));
export { N };

let rec = null;
/** Recursos do montador (sem texturas, salvo pedido). */
export async function recursos({ texturas = false } = {}) {
  if (rec && !texturas) return rec;
  const { carregarRecursos } = await import('../../src/montagem/montador.js');
  const r = await carregarRecursos({ ler: lerBin, texturas });
  if (!texturas) rec = r;
  return r;
}

/** Identidade âncora: Masculino Atlético, todos os pesos 0, 1,70 m, proporções 1. */
export function ancora() {
  return {
    schema: 'wildhaven.hunter.visual-identity/1', seed: 'WH-ANCR-0001', catalogVersion: '1.0.0', generatorVersion: '1.0.0',
    natural: { sexo: 'masculino', idade: 30, corpo: { tipo: 'atletico', massa: 0, gordura: 0 }, altura_m: 1.7,
      proporcoes: { pernas: 1, bracos: 1, ombros: 1, cabeca: 1 }, rosto: { preset: 'm01', ajustes: {} },
      pele: { tom: 'pele_08', subtom: 'neutro' }, olhos: 'olho_castanho', cabelo: { textura: 'liso', eumelanina: 0.6, feomelanina: 0.1, grisalho: 0 }, marcas: [] },
    adquirido: { cicatrizes: [], tatuagens: [] },
    cosmetico: { penteado: null, barba: null, sobrancelha: 'sob_reta', pinturas: [], tintura: null, roupas: {} },
    travas: [],
  };
}

/** Peça sintética: casca da base deslocada 6 mm pela normal nas regiões dadas (padrão: tronco 4–7), material linho. */
export function cascaSintetica(base, regioes = [4, 5, 6, 7], folga = 0.006) {
  const position = Float32Array.from(base.position);
  for (let v = 0; v < base.n; v++) for (let c = 0; c < 3; c++) position[v * 3 + c] += base.normal[v * 3 + c] * folga;
  const uv1 = Float32Array.from(base.uv1);
  for (let v = 0; v < base.n; v++) uv1[v * 2 + 1] = 0;
  const idx = [];
  for (let i = 0; i < base.index.length; i += 3) if (regioes.includes(Math.round(base.uv1[base.index[i] * 2]))) idx.push(base.index[i], base.index[i + 1], base.index[i + 2]);
  return { ...base, position, uv1, index: Uint32Array.from(idx), material: 'linho', _soldas: undefined };
}

/** SHA-256 dos arrays de uma geometria fundida. */
export function hashGeometria(g) {
  const h = createHash('sha256');
  for (const k of ['position', 'normal', 'uv', 'uv1', 'aSlot', 'aCamada', 'skinIndex', 'skinWeight', 'index']) h.update(new Uint8Array(g[k].buffer, g[k].byteOffset, g[k].byteLength));
  return h.digest('hex');
}
