// Analisa a malha dos blockouts estáticos para posicionar o esqueleto: caixa, eixo da frente, aglomerados de pés
// (k-médias na faixa baixa) e extremos de cabeça e cauda. Saída: rig-estaticas/analise/<id>.json
import fs from "node:fs";
import path from "node:path";
import { readGlb, readAccessor, worldMatrices } from "../../audio-criaturas/tools/gltf.mjs";
const RAIZ = path.resolve(new URL("../../../", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const inv = JSON.parse(fs.readFileSync(path.join(RAIZ, "labs/criaturas-v01/manifest/inventario.json"), "utf8"));
const tf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export function vertices(arq) {
  const g = readGlb(arq), W = worldMatrices(g, null), V = [];
  g.json.nodes.forEach((n, i) => { if (n.mesh === undefined) return; for (const p of g.json.meshes[n.mesh].primitives) { const a = readAccessor(g, p.attributes.POSITION); for (let k = 0; k < a.length; k += 3) V.push(tf(W[i], [a[k], a[k + 1], a[k + 2]])); } });
  return V;
}
function kmedias(P, k, it = 30) {
  let C = P.filter((_, i) => i % Math.max(1, Math.floor(P.length / k)) === 0).slice(0, k).map(p => [...p]);
  for (let n = 0; n < it; n++) {
    const S = C.map(() => [0, 0, 0]);
    for (const p of P) { let b = 0, bd = Infinity; C.forEach((c, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (d < bd) { bd = d; b = j; } }); S[b][0] += p[0]; S[b][1] += p[1]; S[b][2]++; }
    C = S.map((s, j) => (s[2] ? [s[0] / s[2], s[1] / s[2]] : C[j]));
  }
  return C;
}
if (process.argv[1]?.endsWith("analisar.mjs")) main();
function main() {
const ids = process.argv.slice(2);
fs.mkdirSync(path.join(RAIZ, "labs/criaturas-v01/rig-estaticas/analise"), { recursive: true });
for (const e of inv.especies.filter(e => e.rig === "sem_rig" && (!ids.length || ids.includes(e.id)))) {
  const V = vertices(path.join(RAIZ, e.lods[0]));
  const min = [0, 1, 2].map(j => Math.min(...V.map(p => p[j]))), max = [0, 1, 2].map(j => Math.max(...V.map(p => p[j])));
  const H = max[1] - min[1];
  // frente: eixo horizontal mais longo (X ou Z); o sinal vem do lado onde a massa alta (cabeça) se concentra
  const ex = max[0] - min[0] >= max[2] - min[2] ? 0 : 2, ez = 2 - ex;
  const baixa = V.filter(p => p[1] < min[1] + 0.12 * H).map(p => [p[ex], p[ez]]);
  const faixa = (lo, hi) => V.filter(p => p[1] >= min[1] + lo * H && p[1] < min[1] + hi * H);
  const histo = (pts, eixo, nb = 20) => { const h = new Array(nb).fill(0), a = min[eixo], b = max[eixo]; for (const p of pts) h[Math.min(nb - 1, Math.floor(((p[eixo] - a) / (b - a)) * nb))]++; return h; };
  const out = { id: e.id, arquivo: e.lods[0], vertices: V.length, min, max, H, eixoComprido: ex === 0 ? "X" : "Z",
    pes2: kmedias(baixa, 2), pes4: kmedias(baixa, 4), pes8: kmedias(baixa, 8),
    alto: histo(faixa(0.75, 1.01), ex), meio: histo(faixa(0.35, 0.75), ex), baixo: histo(faixa(0, 0.35), ex),
    larguraMeio: histo(faixa(0.35, 0.75), ez) };
  fs.writeFileSync(path.join(RAIZ, `labs/criaturas-v01/rig-estaticas/analise/${e.id}.json`), JSON.stringify(out, (k, x) => (typeof x === "number" ? +x.toFixed(3) : x)));
  console.log(e.id, "H", H.toFixed(2), "min", min.map(x => x.toFixed(2)).join(","), "max", max.map(x => x.toFixed(2)).join(","), "eixo", out.eixoComprido);
  console.log("  pes4", out.pes4.map(c => c.map(x => x.toFixed(2)).join("/")).join("  "), "| pes2", out.pes2.map(c => c.map(x => x.toFixed(2)).join("/")).join("  "));
  console.log("  alto ", out.alto.join(" "), "\n  meio ", out.meio.join(" "), "\n  baixo", out.baixo.join(" "));
}
}
