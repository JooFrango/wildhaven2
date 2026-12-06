// Silhuetas ASCII (lado e planta da faixa baixa) dos blockouts estáticos, para posicionar marcos do esqueleto
import fs from "node:fs";
import path from "node:path";
import { vertices } from "./analisar.mjs";
const RAIZ = path.resolve(new URL("../../../", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const inv = JSON.parse(fs.readFileSync(path.join(RAIZ, "labs/criaturas-v01/manifest/inventario.json"), "utf8"));
const [id, up = "1", comp = "0"] = process.argv.slice(2);
const e = inv.especies.find(x => x.id === id), V = vertices(path.join(RAIZ, e.lods[0]));
const u = +up, c = +comp, w = 3 - u - c;
const mn = j => Math.min(...V.map(p => p[j])), mx = j => Math.max(...V.map(p => p[j]));
const grade = (a, b, W, H, filtro = () => true) => {
  const G = Array.from({ length: H }, () => new Array(W).fill(" "));
  for (const p of V) if (filtro(p)) { const x = Math.floor(((p[a] - mn(a)) / (mx(a) - mn(a) + 1e-9)) * (W - 1)), y = Math.floor(((p[b] - mn(b)) / (mx(b) - mn(b) + 1e-9)) * (H - 1)); G[H - 1 - y][x] = "#"; }
  return G.map(r => r.join("")).join("\n");
};
console.log(id, "eixos up", u, "comp", c, "larg", w, "| comp", mn(c).toFixed(2), "..", mx(c).toFixed(2), "up", mn(u).toFixed(2), "..", mx(u).toFixed(2), "larg", mn(w).toFixed(2), "..", mx(w).toFixed(2));
console.log("LADO (horizontal = comp, de min a max)\n" + grade(c, u, 60, 12));
const H = mx(u) - mn(u);
console.log("PLANTA faixa baixa 15% (horizontal = comp, vertical = larg)\n" + grade(c, w, 60, 9, p => p[u] < mn(u) + 0.15 * H));
