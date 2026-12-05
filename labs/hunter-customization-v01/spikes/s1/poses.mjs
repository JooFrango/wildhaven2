// Gera as malhas posadas (matemática do runtime, via medir.mjs) para as lâminas do S1.
// Uso: node spikes/s1/poses.mjs <saida.json>   -> lido por spikes/s1/laminas.py no Blender.
// Saída: { indices, uv, poses: [{ id, corpo, quadro, variantes: { nome: [x, y, z, ...] (eixos do Blender: Z para cima) } }] }
import { hunter, pose, skin, quadro } from './medir.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as N from '../../src/montagem/nucleo.js';

const LAB = fileURLToPath(new URL('../../', import.meta.url));
export const VARIANTES = ['base', 'pesosAxiais', 'axialTorcao2', 'axialMisto4'];
export const POSES = [
  { id: 'torcao_antebraco_d', corpo: 'pesado_f', quadro: ['hunter_run', 0.533], recorte: [0.9, 1.5], vistas: [0, 270, 180] },
  { id: 'dobra_cotovelo_e', corpo: 'pesado_f', quadro: ['greatsword_follow_low', 0.1], recorte: [0.8, 1.5], vistas: [0, 90, 180] },
  { id: 'ombro_d', corpo: 'pesado_f', quadro: ['unarmed_follow_low', 0.133], recorte: [0.9, 1.5], vistas: [0, 270, 180] },
  { id: 'joelho', corpo: 'pesado_f', quadro: ['Running', 0.2], recorte: [0.0, 0.8], vistas: [0, 90, 270] },
];
const g = N.lerGlb(readFileSync(LAB + 'base/base-parametrica_v01_lod0.glb')).primitivas[0];
const z = (p) => Array.from({ length: p.length / 3 }, (_, v) => [p[v * 3], -p[v * 3 + 2], p[v * 3 + 1]]).flat().map((x) => +x.toFixed(5));
const out = { indices: Array.from(g.index), uv: Array.from(g.uv).map((x) => +x.toFixed(5)), variantes: VARIANTES, poses: [] };
for (const P of POSES) {
  const vs = {};
  for (const vn of VARIANTES) { const H = hunter(P.corpo, vn), { W } = pose(H, quadro(...P.quadro)); vs[vn] = z(skin(H, W)); }
  out.poses.push({ ...P, variantes: vs });
}
writeFileSync(process.argv[2], JSON.stringify(out));
