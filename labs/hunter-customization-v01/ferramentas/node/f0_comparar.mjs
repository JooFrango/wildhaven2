// G0: compara o V05 original com a reexportação do Blender 5.3 no nível glTF.
// Uso: node f0_comparar.mjs <v05.glb> <reexport.glb> <saida.json>
import { writeFileSync } from 'node:fs';
import { lerGlb, accessor, metricas } from './glb.mjs';
import validator from 'gltf-validator';
import { readFileSync } from 'node:fs';

const [fa, fb, saida] = process.argv.slice(2);
const a = lerGlb(fa), b = lerGlb(fb);
const ma = metricas(a), mb = metricas(b);

const ibm = (g) => { const s = g.json.skins[0]; const m = accessor(g, s.inverseBindMatrices); const o = {}; s.joints.forEach((j, i) => (o[g.json.nodes[j].name] = m.slice(i * 16, i * 16 + 16))); return o; };
const trs = (g) => Object.fromEntries(g.json.nodes.map((n) => [n.name, [...(n.translation || [0, 0, 0]), ...(n.rotation || [0, 0, 0, 1]), ...(n.scale || [1, 1, 1])]]));
const posicoes = (g) => { const p = accessor(g, g.json.meshes[0].primitives[0].attributes.POSITION); const o = []; for (let i = 0; i < p.length; i += 3) o.push([p[i], p[i + 1], p[i + 2]]); return o; };

const ia = ibm(a), ib = ibm(b), ta = trs(a), tb = trs(b);
let dIbm = 0, dTrs = 0;
for (const n of ma.ossos) for (let i = 0; i < 16; i++) dIbm = Math.max(dIbm, Math.abs(ia[n][i] - ib[n][i]));
for (const n of ma.ossos) for (let i = 0; i < 10; i++) dTrs = Math.max(dTrs, Math.abs(ta[n][i] - tb[n][i]));
// distância máxima de cada posição do V05 à posição mais próxima da reexportação
const pa = posicoes(a), pb = posicoes(b);
let dPos = 0;
for (const p of pa) { let m = Infinity; for (const q of pb) m = Math.min(m, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); dPos = Math.max(dPos, Math.sqrt(m)); }

const val = async (g) => { const r = await validator.validateBytes(new Uint8Array(g.buf)); return { erros: r.issues.numErrors, avisos: r.issues.numWarnings }; };

const rel = {
  v05: { arquivo: fa, ...ma, clipes: ma.clipes.length, validador: await val(a) },
  reexport: { arquivo: fb, ...mb, clipes: mb.clipes.length, validador: await val(b) },
  diferencas: {
    triangulos: ma.triangulos === mb.triangulos,
    mesmosOssos: [...ma.ossos].sort().join() === [...mb.ossos].sort().join(),
    mesmosClipes: [...ma.clipes].sort().join() === [...mb.clipes].sort().join(),
    maxDifInverseBind: dIbm, maxDifTrsDosOssos: dTrs, maxDistPosicao_m: dPos,
  },
  nota: 'O Blender reamostra as animações na exportação (canais e chaves diferentes). Por isso os clipes nunca são reexportados: o runtime usa os clipes do arquivo V05 original.',
};
rel.G0 = rel.diferencas.triangulos && rel.diferencas.mesmosOssos && rel.diferencas.mesmosClipes && dIbm < 1e-4 && dTrs < 1e-4 && dPos < 1e-4 && rel.reexport.validador.erros === 0;
writeFileSync(saida, JSON.stringify(rel, null, 2));
console.log(JSON.stringify({ G0: rel.G0, ...rel.diferencas, validadorV05: rel.v05.validador, validadorReexport: rel.reexport.validador }));
