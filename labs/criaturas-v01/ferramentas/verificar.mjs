// Fidelidade do gravador: relê o GLB gravado, amostra cada clipe novo nos tempos dos quadros e compara com as
// rotações/translações produzidas pelo resolvedor (erro máximo deve ficar na tolerância da redução de chaves).
// Uso: node labs/criaturas-v01/ferramentas/verificar.mjs <ids...>  (grava em .tmp/<id>/)
import fs from "node:fs";
import path from "node:path";
import { readGlb, prepareClip } from "../../audio-criaturas/tools/gltf.mjs";
import { sintetizarEspecie } from "./sintetizar.mjs";
import { q } from "../movimento/mat.mjs";
const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const RAIZ = path.resolve(LAB, "../..");
const inv = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8"));
let pior = { rot: 0, pos: 0 };
for (const id of process.argv.slice(2)) {
  const e = inv.especies.find(x => x.id === id), res = sintetizarEspecie(e, { gravar: true, saida: ".tmp" });
  for (const lod of res.lods) {
    const g = readGlb(path.join(RAIZ, lod.arquivo)), porNome = new Map(g.json.nodes.map((n, i) => [n.name, i]));
    let eRot = 0, ePos = 0, n = 0;
    for (const c of res.clipes) {
      const anim = g.json.animations.find(a => a.name === c.nome); if (!anim) throw new Error(`${id}: ${c.nome} ausente em ${lod.arquivo}`);
      const S = prepareClip(g, anim);
      c.quadros.forEach((mapa, k) => {
        const amostra = S.sample(k / c.fps);
        for (const [nome, trs] of mapa) {
          const no = porNome.get(nome), x = amostra.get(no); if (no === undefined) continue;
          if (trs.rotation) eRot = Math.max(eRot, q.angulo(q.norm(x?.rotation ?? g.json.nodes[no].rotation ?? [0, 0, 0, 1]), trs.rotation));
          if (trs.translation) { const t = x?.translation ?? g.json.nodes[no].translation ?? [0, 0, 0]; ePos = Math.max(ePos, Math.hypot(...t.map((v, i) => v - trs.translation[i]))); }
          n++;
        }
      });
    }
    console.log(`${id} ${path.basename(lod.arquivo)}: ${res.clipes.length} clipes, ${n} amostras, erro rot máx ${eRot.toFixed(5)} rad, pos máx ${ePos.toFixed(5)}`);
    pior = { rot: Math.max(pior.rot, eRot), pos: Math.max(pior.pos, ePos) };
  }
}
// tolerâncias da redução de chaves (gravar.mjs) + folga de float32
const ok = pior.rot <= 0.0015 + 1e-3 && pior.pos <= 0.0005 + 1e-4;
console.log(ok ? "OK" : "FALHA", JSON.stringify(pior)); process.exitCode = ok ? 0 : 1;
