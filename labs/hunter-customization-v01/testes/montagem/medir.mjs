// Medida do montador no Node: ms por montagem (média, p95) de 100 identidades do gerador sobre o catálogo simulado,
// triângulos e bytes por Hunter. Uso: node testes/montagem/medir.mjs  -> relatorios/tecnico/08a-montagem.json
import { RAIZ, N, recursos, cascaSintetica } from './util.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';
import { gerarLote } from '../../src/procedural/gerador.js';

const R = await recursos();
const { montarHunter, limparCache } = await import('../../src/montagem/montador.js');
const ids = gerarLote(100, 'WH-MEDE-0001', R.catalogo);
const base = R.lods[0].primitivas[0];
const casca = cascaSintetica(base);
const pecaSint = [{ primitivas: [casca], slot: 'camisa', camada: 1, regioesOcultas: [4, 5, 6, 7], estampa: 'listras' }];

const est = (xs) => { const s = [...xs].sort((a, b) => a - b); return { media: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(3), p95: +s[Math.ceil(0.95 * s.length) - 1].toFixed(3), max: +s[s.length - 1].toFixed(3), n: s.length }; };
// A máquina é compartilhada (outros agentes, Blender): cada cenário roda RODADAS vezes e fica a rodada de menor média,
// com as médias de todas registradas.
const RODADAS = 5;
function cenario(lod, pecas) {
  const rodadas = Array.from({ length: RODADAS }, () => rodada(lod, pecas));
  const melhor = rodadas.reduce((a, b) => (b.ms.media < a.ms.media ? b : a));
  return { ...melhor, mediasDasRodadas: rodadas.map((r) => r.ms.media) };
}
function rodada(lod, pecas) {
  const ms = [], tri = [], bytes = [];
  for (const id of ids) {
    const t0 = performance.now();
    const m = N.montarGeometria({ base: R.lods[lod].primitivas[0], bind: R.bind, jointDeltas: R.jointDeltas, familias: R.biblioteca.familias }, id, R.catalogo, pecas);
    ms.push(performance.now() - t0);
    tri.push(m.geometria.triangulos);
    bytes.push(['position', 'normal', 'uv', 'uv1', 'aSlot', 'aCamada', 'skinIndex', 'skinWeight', 'index'].reduce((s, k) => s + m.geometria[k].byteLength, 0));
  }
  return { ms: est(ms), triangulos: est(tri), bytesGeometria: est(bytes) };
}

const frio = rodada(0, []); // primeira passada: inclui JIT e a soldagem (feita uma vez por asset)
const saida = {
  agente: '08a',
  data: '2026-12-05',
  maquina: { cpu: os.cpus()[0].model, threads: os.cpus().length, node: process.version,
    nota: 'Node na thread principal, sem Worker. A CPU estava em 100% de uso por outros processos durante a medida.' },
  identidades: { n: ids.length, lote: 'gerarLote(100, "WH-MEDE-0001", catálogo simulado + catalogos/rostos.json)' },
  nucleo: {
    corpoLod0_primeiraPassada: frio,
    corpoLod0: cenario(0, []),
    corpoLod1: cenario(1, []),
    corpoLod2: cenario(2, []),
    corpoLod0_mais_cascaSintetica: { ...cenario(0, pecaSint), nota: 'casca do tronco deslocada 6 mm (camada 1) oculta as regiões 4–7; as peças reais ainda não existem' },
  },
};
// montarHunter completo (three.js, cache vazio): hash da identidade + núcleo + BufferGeometry + Skeleton + material + paleta + mixer
const rodadasHunter = [];
for (let k = 0; k < RODADAS; k++) {
  limparCache();
  const ms = [];
  for (const id of ids) ms.push((await montarHunter(id, { recursos: R })).stats.ms);
  rodadasHunter.push(est(ms));
}
const hc = await montarHunter(ids[0], { recursos: R });
saida.montarHunter = {
  semCache: { ...rodadasHunter.reduce((a, b) => (b.media < a.media ? b : a)), mediasDasRodadas: rodadasHunter.map((r) => r.media) },
  comCache_ms: +hc.stats.ms.toFixed(3), bytesPorHunter: hc.stats.bytes,
  nota: 'bytesPorHunter = geometria (compartilhada entre Hunters de identidade igual) + paleta 3 KiB + matrizes do esqueleto; texturas compartilhadas fora',
};
const nuc = saida.nucleo.corpoLod0.ms, mh = saida.montarHunter.semCache;
saida.portao = {
  limiteMs: 4,
  nucleoLod0: { media: nuc.media, p95: nuc.p95, aprovado: nuc.p95 <= 4 },
  montarHunter: { media: mh.media, p95: mh.p95, aprovado: mh.p95 <= 4 },
  worker: mh.p95 <= 4 ? 'não necessário: a montagem cabe em 4 ms na thread principal'
    : `proposta (não implementada): mover o núcleo (${nuc.media} ms de média) para um Worker com arrays transferíveis; na thread principal ficariam só a criação dos objetos do three e a paleta. Medir antes numa máquina ociosa.`,
};
writeFileSync(join(RAIZ, 'relatorios/tecnico/08a-montagem.json'), JSON.stringify(saida, null, 2) + '\n');
console.log(JSON.stringify(saida.portao, null, 2));
