// Escolha ponderada por hashing de rendezvous (Hunters V01).
// score = w / -ln(u(seed, traço, item.id)); vence o maior. P(item) = w / Σw, e um item novo só
// "rouba" as seeds em que ele mesmo vence: as demais não mudam quando o catálogo cresce.

import { ln, uItem } from '../core/hash.js';

/**
 * itens: array (qualquer ordem; é ordenada por id). peso(item) -> número >= 0 (padrão: item.peso).
 * Devolve o item vencedor ou null se nenhum tiver peso > 0.
 */
export function escolher(seed, traco, versaoMaior, itens, peso = (it) => it.peso) {
  const ordenados = itens.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let melhor = null, melhorScore = -1;
  for (const it of ordenados) {
    const w = peso(it);
    if (!(w > 0)) continue;
    const score = w / -ln(uItem(seed, traco, it.id, versaoMaior));
    if (score > melhorScore) { melhorScore = score; melhor = it; }
  }
  return melhor;
}

/** Escolha entre rótulos com pesos { rotulo: peso }, pelo mesmo método. */
export function escolherRotulo(seed, traco, versaoMaior, pesos) {
  const it = escolher(seed, traco, versaoMaior, Object.keys(pesos).map((id) => ({ id, peso: pesos[id] })));
  return it ? it.id : null;
}
