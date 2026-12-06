// Confere a publicação: baixa cada GLB (e vídeo) do GitHub no commit publicado (gh api, conteúdo bruto) e compara
// bytes e SHA-256 com o manifesto. Saída: labs/criaturas-v01/publicacao/verificacao-remota.json
// Uso: node labs/criaturas-v01/ferramentas/verificar-remoto.mjs <commit> [dono/repo]
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const RAIZ = path.resolve(LAB, "../..");
const [commit, repo = "JooFrango/wildhaven2"] = process.argv.slice(2);
if (!commit) throw new Error("uso: verificar-remoto.mjs <commit>");
const itens = [];
for (const d of fs.readdirSync(path.join(RAIZ, "assets/models/creatures"))) {
  const dir = path.join(RAIZ, "assets/models/creatures", d, "lab-v01"); if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".manifest.json"))) for (const l of JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).lods) itens.push({ arquivo: l.arquivo, bytes: l.bytes, sha256: l.sha256 });
}
for (const f of fs.readdirSync(path.join(LAB, "videos"))) { const b = fs.readFileSync(path.join(LAB, "videos", f)); itens.push({ arquivo: `labs/criaturas-v01/videos/${f}`, bytes: b.length, sha256: crypto.createHash("sha256").update(b).digest("hex") }); }
const res = []; let ok = 0;
for (const it of itens) {
  let r;
  try {
    const b = execFileSync("gh", ["api", `repos/${repo}/contents/${it.arquivo.split("/").map(encodeURIComponent).join("/")}?ref=${commit}`, "-H", "Accept: application/vnd.github.raw"], { maxBuffer: 200e6 });
    const sha = crypto.createHash("sha256").update(b).digest("hex");
    r = { ...it, bytesRemoto: b.length, sha256Remoto: sha, confere: b.length === it.bytes && sha === it.sha256 };
  } catch (e) { r = { ...it, erro: String(e.message).slice(0, 200), confere: false }; }
  res.push(r); if (r.confere) ok++; else console.log("NÃO CONFERE", it.arquivo, r.erro ?? "");
}
fs.mkdirSync(path.join(LAB, "publicacao"), { recursive: true });
fs.writeFileSync(path.join(LAB, "publicacao/verificacao-remota.json"), JSON.stringify({ repo, commit, verificadoEm: new Date().toISOString(), metodo: "gh api repos/<repo>/contents/<arquivo>?ref=<commit> (raw), SHA-256 local × remoto", total: itens.length, conferem: ok, arquivos: res }, null, 1));
console.log(`${ok}/${itens.length} conferem (bytes + SHA-256) em ${repo}@${commit}`);
