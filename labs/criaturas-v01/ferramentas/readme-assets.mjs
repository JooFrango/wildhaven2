// README de cada pasta assets/models/creatures/<pasta>/lab-v01 a partir do manifesto (documentação ao lado dos GLBs).
// Uso: node labs/criaturas-v01/ferramentas/readme-assets.mjs
import fs from "node:fs";
import path from "node:path";
import { dirLabAssets } from "./pastas.mjs";
const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const RAIZ = path.resolve(LAB, "../..");
const inv = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8")).especies;
let n = 0;
for (const e of inv) {
  const dir = dirLabAssets(RAIZ, e.id), mf = path.join(dir, `${e.id}-lab-v01.manifest.json`);
  if (!fs.existsSync(mf)) continue;
  const m = JSON.parse(fs.readFileSync(mf, "utf8")), c = m.contagem;
  const ataques = Object.entries(m.contextos ?? {}).map(([k, v]) => `${{ h: "Hunter", p: "presa", t: "território", k: "outro carnívoro" }[k] ?? k}: ${v.filter(x => !x.endsWith("_erro")).join(", ") || "—"}`);
  const md = `# ${e.id} — laboratório de criaturas v01

GLBs gerados por \`labs/criaturas-v01/ferramentas/sintetizar.mjs\`. Os clipes originais vêm **copiados** dos arquivos-base (\`base\` no manifesto) e os novos \`lab_*\` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | ${m.estado.validacaoTecnica}: ${c.funcionais} clipes funcionais (${c.novos} novos, ${c.existentesUteis} existentes úteis), ${m.falhas.length} clipe(s) com falha marcados |
| aprovação artística | ${m.estado.aprovacaoArtistica} |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | ${m.estado.integracaoJogo} |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
${m.lods.map(l => `| \`${path.basename(l.arquivo)}\` | ${l.variante ?? "—"} | ${l.lod ?? 0} | ${l.triangulos} | ${l.ossos} | ${l.clipes} | ${l.bytes} | \`${l.sha256}\` |`).join("\n")}

## Ações e ataques por contexto

${ataques.map(a => "- " + a).join("\n") || "- nenhum ataque (só reações: ver `labs/criaturas-v01/encontros/MATRIZ.md`)"}

Cada ataque (\`lab_atk_*\`) tem a versão \`_erro\`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em \`extras.lab.fases\` de cada animação.

${m.falhas.length ? `## Clipes com falha (no GLB, marcados em \`extras.lab.problemas\`)\n\n${m.falhas.map(f => `- \`${f.nome ?? f}\`${f.problemas ? ": " + f.problemas.join("; ") : ""}`).join("\n")}\n` : ""}
## Fontes editáveis

- **Gerador:** \`labs/criaturas-v01/movimento/\` e \`labs/criaturas-v01/ferramentas/sintetizar.mjs\`.
${e.rig === "sem_rig" ? "- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.\n" : ""}- **Som:** \`labs/criaturas-v01/som/especies/${e.id}.json\`.
- **Biologia:** \`labs/criaturas-v01/biologia/${e.id}.json\`.
`;
  fs.writeFileSync(path.join(dir, "README.md"), md); n++;
}
console.log(n, "READMEs");
