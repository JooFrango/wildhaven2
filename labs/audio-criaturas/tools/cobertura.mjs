// Gera labs/audio-criaturas/COBERTURA.md a partir dos manifestos (e do inventário de migração, só leitura).
// Uso: node labs/audio-criaturas/tools/cobertura.mjs   (raiz do repositório)
import fs from "node:fs";
import path from "node:path";

const LAB = "labs/audio-criaturas";
const ler = f => JSON.parse(fs.readFileSync(f, "utf8"));
const indice = ler(path.join(LAB, "manifest/indice.json"));
const docs = indice.especies.map(e => ler(path.join(LAB, "manifest/especies", e.id + ".json")));
const L = [];
const tot = k => docs.reduce((s, d) => s + d.resumo[k], 0);
const br = docs.filter(d => d.origem === "build-real"), lab = docs.filter(d => d.origem === "laboratorio");
const soma = (ds, k) => ds.reduce((s, d) => s + d.resumo[k], 0);

L.push("# Cobertura de áudio das criaturas", "", "Gerado por `tools/cobertura.mjs` a partir de `manifest/`. Não editar à mão.", "");
L.push("| | espécies | clipes | som próprio | compartilhado | silêncio intencional | marcadores |", "|---|---:|---:|---:|---:|---:|---:|");
L.push(`| Build Real (catálogo de gameplay v04) | ${br.length} | ${soma(br, "clipes")} | ${soma(br, "proprio")} | ${soma(br, "compartilhado")} | ${soma(br, "silencio")} | ${soma(br, "marcadores")} |`);
L.push(`| Só no laboratório (IA v4, protótipo) | ${lab.length} | ${soma(lab, "clipes")} | ${soma(lab, "proprio")} | ${soma(lab, "compartilhado")} | ${soma(lab, "silencio")} | ${soma(lab, "marcadores")} |`);
L.push(`| **Total** | **${docs.length}** | **${tot("clipes")}** | **${tot("proprio")}** | **${tot("compartilhado")}** | **${tot("silencio")}** | **${tot("marcadores")}** |`, "");
L.push("**Som próprio** = o clipe usa a voz da espécie. **Compartilhado** = só camadas comuns (passada, solo, golpe, foley), na altura e no peso da espécie. **Silêncio** = nenhum evento audível, de propósito (repouso, observação, giro) ou porque a animação não move o que soaria (ver nota).", "");

L.push("## Por espécie", "", "| espécie | origem | modelo lido (LOD0) | LODs | mesmos clipes nos LODs | integração atual | massa | pé · voz | clipes | próprio/compart./silêncio | marcadores |", "|---|---|---|---:|---|---|---:|---|---:|---|---:|");
for (const d of docs) {
  const r = d.resumo, p = d.perfil;
  const integra = d.origem === "build-real" ? "cliente Build Real v04-2 (sem áudio)" : "só laboratório IA v4";
  L.push(`| ${d.nome} | ${d.origem} | \`${d.modelo.lods[0].split("/").slice(3).join("/")}\` | ${d.modelo.lods.length} | ${d.modelo.lodsMesmosClipes ? "sim" : "**não**"} | ${integra} | ${p.massaKg}${p.massaEstimada ? " (est.)" : ""} | ${p.pe} · ${p.voz} | ${r.clipes} | ${r.proprio}/${r.compartilhado}/${r.silencio} | ${r.marcadores} |`);
}

// criaturas fora da cobertura, do inventário de migração (só leitura)
const invF = "docs/migracao/inventario-criaturas.json", audF = "docs/migracao/auditoria-glb.json";
if (fs.existsSync(invF) && fs.existsSync(audF)) {
  const inv = ler(invF).criaturas, aud = ler(audF).resultados, n = s => s.replace(/-/g, "_");
  const cobertos = new Set(docs.map(d => d.id)), porC = {};
  for (const r of aud) (porC[n(r.criatura ?? "")] ??= []).push(r);
  const anim = [], estat = [];
  for (const id of Object.keys(inv).map(n)) {
    if (cobertos.has(id)) continue;
    const rs = porC[id] ?? []; const a = rs.filter(r => r.animacoes?.length).sort((x, y) => y.animacoes.length - x.animacoes.length);
    if (a.length) anim.push(`| ${id} | ${a[0].animacoes.length} | \`${a[0].arquivo.split("/").slice(3).join("/")}\` |`);
    else if (rs.length) estat.push(id);
  }
  L.push("", "## Fora desta entrega", "", "Animadas, mas fora do catálogo da Build Real e do laboratório de IA (versão aprovada não definida; algumas são cópias históricas ou variantes). O analisador cobre qualquer uma com um perfil em `manifest/perfis.json`.", "", "| criatura | clipes (maior GLB) | GLB |", "|---|---:|---|", ...anim);
  L.push("", `Só modelo estático (sem clipes, nada a sonorizar): ${estat.join(", ")}.`);
}

L.push("", "## Clipes", "");
for (const d of docs) {
  L.push(`<details><summary><b>${d.nome}</b> — ${d.resumo.clipes} clipes</summary>`, "", "| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |", "|---|---:|---|---|---|---|");
  for (const [nome, c] of Object.entries(d.clipes)) L.push(`| ${nome} | ${c.dur} | ${c.categoria} | ${c.classe} | ${c.marcadores.map(m => `${m.t} ${m.som}${m.tipo ? "/" + m.tipo : ""}${m.contato ? "*" : ""}`).join(", ")} | ${c.nota ?? ""} |`);
  L.push("", "</details>", "");
}
L.push("`*` = som de contato: só toca quando o acerto é confirmado.");
fs.writeFileSync(path.join(LAB, "COBERTURA.md"), L.join("\n") + "\n");
console.log("COBERTURA.md:", docs.length, "espécies,", tot("clipes"), "clipes");
