// Disparo de marcadores a partir do tempo do clipe. Função pura: usada pelo visualizador e pelos testes.
// Intervalo semiaberto (anterior, atual]: um marcador em t=0 toca na volta do loop, nunca duas vezes na emenda.

/**
 * @param {number} prev    tempo do clipe no quadro anterior (s)
 * @param {number} cur     tempo do clipe agora (s)
 * @param {number} avanco  quanto o clipe avançou neste quadro (dt × timeScale); 0 = pausado
 * @param {number} dur     duração do clipe (s)
 * @param {boolean} loop   clipe em repetição
 * @param {{t:number}[]} marcadores ordenados por t
 * @returns {{t:number}[]} marcadores cruzados, em ordem de disparo
 */
export function cruzados(prev, cur, avanco, dur, loop, marcadores) {
  if (!(avanco > 0) || !marcadores.length || !(dur > 0)) return []; // pausa, ré ou clipe vazio: nada toca
  const entre = (a, b) => marcadores.filter(m => m.t > a && m.t <= b);
  if (loop && avanco >= dur) return marcadores.slice(); // quadro mais longo que o clipe: cada som uma vez
  if (loop && cur < prev) return [...entre(prev, dur), ...entre(-1, cur)]; // deu a volta
  if (cur < prev) return []; // sem loop, tempo voltou: foi um reinício, quem chama zera o estado
  return entre(prev, cur);
}

/** Estado por instância: lembra clipe e tempo anteriores; troca de clipe (interrupção/transição) não dispara nada. */
export class Rastreador {
  constructor() { this.clipe = null; this.t = 0; }
  /** Chamado a cada quadro com o clipe ativo; devolve os marcadores a tocar. */
  passo(clipe, t, avanco, dur, loop, marcadores) {
    // clipe novo: começa de onde estava antes deste quadro (um marcador em t=0 ainda toca)
    if (clipe !== this.clipe) { this.clipe = clipe; this.t = t - avanco > 0 ? t - avanco : -1e-6; }
    const out = cruzados(this.t, t, avanco, dur, loop, marcadores);
    this.t = t;
    return out;
  }
  /** Reinício manual (botão Repetir) ou troca de LOD: o tempo segue do ponto dado sem redisparar. */
  posicionar(t) { this.t = t; }
}
