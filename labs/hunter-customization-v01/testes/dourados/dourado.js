// Cálculo do teste dourado, comum ao Node e ao navegador: 1.000 seeds do lote DOURADO-V01 no índice real do catálogo,
// SHA-256 do JSON canônico de cada identidade e um agregado (SHA-256 das linhas "seed hash").
import { gerarLote, GERADOR_VERSAO } from '../../src/procedural/gerador.js';
import { canonico, sha256hex } from '../../src/core/canonico.js';

export const SEMENTE_LOTE = 'DOURADO-V01';
export const INDICE = 'catalogos/indice.json';

export async function calcularDourado(cat, n = 1000) {
  const hashes = [];
  for (const h of gerarLote(n, SEMENTE_LOTE, cat)) hashes.push([h.seed, await sha256hex(canonico(h))]);
  return {
    descricao: 'Teste dourado do gerador procedural: SHA-256 do JSON canônico (chaves ordenadas) de cada identidade.',
    sementeLote: SEMENTE_LOTE, n, catalogo: INDICE,
    catalogVersion: cat.versao, generatorVersion: GERADOR_VERSAO,
    agregado: await sha256hex(hashes.map((x) => x.join(' ')).join('\n')),
    hashes,
  };
}
