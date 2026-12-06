// Registra a versão dos mapas usados nos testes (só leitura dos arquivos da sessão "mapas").
// Uso: node labs/criaturas-v01/ferramentas/mapas.mjs   → labs/criaturas-v01/manifest/mapas.json
// Os GLBs de mapa NÃO são copiados nem publicados: ficam em C:\Users\jfran\wildhaven-continente-novo.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const RAIZ_MAPAS = process.env.WH_MAPAS ?? "C:/Users/jfran/wildhaven-continente-novo";
const sha = f => new Promise((ok, erro) => { const h = crypto.createHash("sha256"); fs.createReadStream(f).on("data", d => h.update(d)).on("end", () => ok(h.digest("hex"))).on("error", erro); });

const arquivos = [];
for (const d of fs.readdirSync(path.join(RAIZ_MAPAS, "setores"))) {
  const p = path.join(RAIZ_MAPAS, "setores", d);
  if (!fs.statSync(p).isDirectory()) continue;
  for (const f of fs.readdirSync(p)) if (f.endsWith(".glb")) arquivos.push({ cena: "depois-R1", bioma: d, arquivo: path.join("setores", d, f) });
}
const nw = path.join(RAIZ_MAPAS, "originais/New Word");
for (const d of fs.readdirSync(nw)) {
  const p = path.join(nw, d);
  if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) if (f.endsWith(".glb")) arquivos.push({ cena: "new-word-original", bioma: d, arquivo: path.join("originais/New Word", d, f) });
}
for (const a of arquivos) {
  const f = path.join(RAIZ_MAPAS, a.arquivo);
  a.bytes = fs.statSync(f).size; a.sha256 = await sha(f); a.modificado = fs.statSync(f).mtime.toISOString();
}
const progresso = fs.readFileSync(path.join(RAIZ_MAPAS, "PROGRESSO.md"), "utf8");
const out = {
  fonte: "sessão Claude \"mapas\" (local_10a33185…), pasta " + RAIZ_MAPAS + " — produção local, não publicada",
  registradoEm: new Date().toISOString(),
  nota: "V2 (v2/) sem terreno aprovado: não usada. Testes valem só para os SHA-256 abaixo.",
  progressoSha256: crypto.createHash("sha256").update(progresso).digest("hex"),
  arquivos,
};
fs.writeFileSync("labs/criaturas-v01/manifest/mapas.json", JSON.stringify(out, null, 1));
console.log(arquivos.map(a => `${a.cena} ${a.bioma} ${(a.bytes / 1e6).toFixed(1)}MB ${a.sha256.slice(0, 12)}`).join("\n"));
