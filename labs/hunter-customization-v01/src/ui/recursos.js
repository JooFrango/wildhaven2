// Ponto único de configuração do catálogo da interface e do bench, mais a divisão da malha fundida por peça.
import { BufferGeometry, BufferAttribute, SkinnedMesh } from 'three';
import { carregarRecursos } from '../montagem/montador.js';
import { LINHAS } from '../montagem/nucleo.js';
import { carregarCatalogo } from '../core/catalogo.js';

// Ordem de preferência: o primeiro índice que existir vence (real do agente 07; o simulado é o fallback).
export const INDICES = ['catalogos/indice.json', 'catalogos/simulado/indice.json'];
const RAIZ = new URL('../../', import.meta.url);

/**
 * carregarRecursos do montador (base, clipes, texturas) e o catálogo do primeiro índice de INDICES que existir.
 * O índice real tem entradas com adaptador (src/core/catalogo.js) que o leitor interno do montador não entende,
 * então o montador carrega com o simulado e o catálogo é trocado aqui pelo carregarCatalogo do núcleo.
 */
export async function carregar() {
  let indice = INDICES[INDICES.length - 1];
  for (const c of INDICES) if ((await fetch(new URL(c, RAIZ), { method: 'HEAD' })).ok) { indice = c; break; }
  const R = await carregarRecursos({ catalogo: INDICES[INDICES.length - 1] });
  if (indice !== INDICES[INDICES.length - 1]) {
    R.catalogo = await carregarCatalogo(new URL(indice, RAIZ).href);
    R.versaoCatalogo = `${R.catalogo.versao}|${indice}`; // chave do cache de geometrias do montador
  }
  R.indice = indice;
  return R;
}

const SLOTS = Object.entries(LINHAS).sort((a, b) => b[1] - a[1]); // da maior linha para a menor

/** Triângulos da geometria fundida agrupados por peça: Map(nome -> Uint32Array de índices). corpo = aCamada.x < 0. */
export function grupos(geo) {
  const idx = geo.index.array, slot = geo.attributes.aSlot.array, cam = geo.attributes.aCamada.array, por = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const v = idx[i];
    const nome = cam[v * 2] < 0 ? 'corpo' : SLOTS.find(([, l]) => l <= slot[v])[0];
    if (!por.has(nome)) por.set(nome, []);
    por.get(nome).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  return new Map([...por].map(([k, v]) => [k, Uint32Array.from(v)]));
}

/**
 * Spike S2, "multi-malha": uma SkinnedMesh por peça (corpo, camisa, calça…) com os MESMOS atributos (mesmos buffers na GPU),
 * o mesmo material e o mesmo Skeleton do Hunter fundido; só o índice muda. Devolve as malhas (o chamador as põe no grupo).
 */
export function dividir(mesh) {
  return [...grupos(mesh.geometry)].map(([nome, index]) => {
    const g = new BufferGeometry();
    for (const [k, a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(k, a);
    g.setIndex(new BufferAttribute(index, 1));
    g.boundingSphere = mesh.geometry.boundingSphere;
    const m = new SkinnedMesh(g, mesh.material);
    m.name = nome;
    m.bind(mesh.skeleton, mesh.bindMatrix);
    return m;
  });
}
