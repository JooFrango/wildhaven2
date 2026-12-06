// F0 · Inventário canônico das criaturas: uma versão-base por espécie, a partir dos arquivos reais (só leitura).
// Uso (raiz do repositório): node labs/criaturas-v01/ferramentas/inventario.mjs
// Regras (registradas no diário): catálogo da Build Real v04-2 > laboratório IA v4 > GLB animado com mais clipes
// (versão mais nova no empate) > blockout estático mais novo. Pilotos v03 e pares de lote não viram espécie.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { readGlb } from "../../audio-criaturas/tools/gltf.mjs";

const LAB = "labs/criaturas-v01";
const ler = f => JSON.parse(fs.readFileSync(f, "utf8"));
const aud = ler("docs/migracao/auditoria-glb.json").resultados;
const cat = ler("game/build-real-v04-2/data/gameplay-provisorio-v04.json").especies;
const perfisAudio = ler("labs/audio-criaturas/manifest/perfis.json").especies;
const n = s => s.replace(/-/g, "_");

// duplicatas e lotes, com o motivo (vai para o diário)
const FORA = {
  "garruva-v03-pilot": "piloto facetado v03 (referência estática de forma) da mesma espécie garruva",
  "mastelio-v03-pilot": "piloto facetado v03 da mesma espécie mastelio",
  "raizauro-v03-pilot": "piloto facetado v03 da mesma espécie raizauro",
  "torvardo-v03-pilot": "piloto facetado v03 da mesma espécie torvardo",
  "temperate-wildlife-pair-v01": "lote com cópias v01 de carniroca e tufrilo (já canônicos)",
};
// versão animada reprovada pelo diretor: a base passa a ser o blockout novo (sem rig), conforme o README da pasta
const REPROVADO = {
  brejaveo: ["assets/models/creatures/brejaveo/v03/brejaveo-v03-anatomia-blockout.glb", "brejaveo/v03/README.md: forma v01 e rig v02 rejeitados; v03 é a proposta atual"],
  sirocauro: ["assets/models/creatures/sirocauro/v05/sirocauro-v05-blockout.glb", "sirocauro/v05/README.md: v04 reprovada; não reutilizar animação da v04 sem novo skinning"],
};
// lotes com mais de uma espécie: prefixo do arquivo → id
const LOTES = { detritivoros: ["cascarrumo", "dunebrio", "nivelio"] };
// variantes acordadas (fichas/GLBs): id → {variante: arquivo-ou-paleta}
const SKINS = {
  nharuk: { fonte: "creatures/species/nharuk.md §2 (pelagem por ecótipo) + GLBs por ecótipo", variantes: ["temperado_planicies", "tropical"] },
  silvarano: { fonte: "creatures/species/silvarano.md §3 (mesma malha-base e rig)", variantes: ["temperado", "tropical"] },
  cavoru: { fonte: "creatures/species/cavoru.md + GLBs forest/plains", variantes: ["floresta", "planicies"] },
  rocantraz: { fonte: "creatures/species/rocantraz-v04.json variants + GLBs forest/desert", variantes: ["deserto", "floresta"] },
  escarvao: { fonte: "assets/models/creatures/escarvao/v02/README.md (uma malha, textura por variante)", variantes: ["cobre", "oliva", "rubro"] },
};

const porDir = {};
for (const r of aud) (porDir[r.criatura] ??= []).push(r);
const versao = f => +((f.match(/v(\d+)/gi) ?? ["v0"]).pop().slice(1));
const lodsDe = arq => {
  const m = arq.match(/^(.*)LOD0(\.glb)$/);
  if (!m) return [arq];
  return [0, 1, 2, 3].map(i => `${m[1]}LOD${i}${m[2]}`).filter(f => fs.existsSync(f));
};
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

const especies = [];
const add = (id, origem, lods, extra = {}) => {
  const f = lods[0];
  if (!fs.existsSync(f)) { especies.push({ id, origem, lods, erro: "arquivo ausente no checkout" }); return; }
  const g = readGlb(f), j = g.json;
  const anims = (j.animations ?? []).map(a => a.name);
  especies.push({
    id, origem, lods,
    lod0: { bytes: g.bytes, sha256: sha(f) },
    clipes: anims.length, nomesClipes: anims,
    skins: (j.skins ?? []).length, juntas: j.skins?.[0]?.joints.length ?? 0, nos: j.nodes.length, malhas: (j.meshes ?? []).length,
    rig: (j.skins ?? []).length ? "skin" : anims.length ? "nos_rigidos" : "sem_rig",
    ...extra,
  });
};

const feitos = new Set();
for (const [id, e] of Object.entries(cat)) { add(id, "build-real-v04-2", e.lods, { papel: e.papel, locomocao: e.locomocao, massaKg: e.massaKg, catalogo: true }); feitos.add(id); }
for (const [id, p] of Object.entries(perfisAudio)) if (p.laboratorio && !feitos.has(id)) { add(id, "laboratorio-ia-v4", [p.laboratorio]); feitos.add(id); }

const foraLista = [];
for (const [dir, rs] of Object.entries(porDir)) {
  const id = n(dir);
  if (FORA[dir]) { foraLista.push({ id: dir, motivo: FORA[dir] }); continue; }
  if (feitos.has(id)) continue;
  if (REPROVADO[id]) { add(id, "assets-estatico", [REPROVADO[id][0]], { motivoBase: REPROVADO[id][1] }); feitos.add(id); continue; }
  const grupos = LOTES[dir] ? LOTES[dir].map(p => [p, rs.filter(r => path.basename(r.arquivo).startsWith(p))]) : [[id, rs]];
  for (const [eid, lista] of grupos) {
    const anim = lista.filter(r => r.animacoes?.length).sort((a, b) => b.animacoes.length - a.animacoes.length || versao(b.arquivo) - versao(a.arquivo));
    if (anim.length) {
      // o mesmo nome em LOD0 com LODs irmãos vence um GLB avulso com o mesmo nº de clipes
      const max = anim[0].animacoes.length;
      const cands = anim.filter(r => r.animacoes.length === max).sort((a, b) => lodsDe(b.arquivo).length - lodsDe(a.arquivo).length || versao(b.arquivo) - versao(a.arquivo));
      add(eid, LOTES[dir] ? `lote:${dir}` : "assets-animado", lodsDe(cands[0].arquivo));
    } else {
      const est = lista.filter(r => /selvagem|macho_selvagem|blockout|v0\d/.test(r.arquivo)).sort((a, b) => versao(b.arquivo) - versao(a.arquivo));
      const pref = est.find(r => /macho_selvagem/.test(r.arquivo)) ?? est.find(r => /selvagem/.test(r.arquivo)) ?? est[0] ?? lista[0];
      add(eid, "assets-estatico", [pref.arquivo], { variantesEstaticas: lista.map(r => r.arquivo).filter(a => a !== pref.arquivo) });
    }
    feitos.add(eid);
  }
}
for (const e of especies) if (SKINS[e.id]) e.skinsAcordadas = SKINS[e.id];
especies.sort((a, b) => a.id.localeCompare(b.id));

const resumo = {
  especies: especies.length,
  porOrigem: especies.reduce((o, e) => ((o[e.origem.split(":")[0]] = (o[e.origem.split(":")[0]] ?? 0) + 1), o), {}),
  porRig: especies.reduce((o, e) => ((o[e.rig] = (o[e.rig] ?? 0) + 1), o), {}),
  abaixoDe20: especies.filter(e => e.clipes < 20).map(e => `${e.id}:${e.clipes}`),
  clipesExistentes: especies.reduce((s, e) => s + (e.clipes ?? 0), 0),
};
fs.mkdirSync(path.join(LAB, "manifest"), { recursive: true });
fs.writeFileSync(path.join(LAB, "manifest/inventario.json"), JSON.stringify({ gerado: "ferramentas/inventario.mjs", fonteAuditoria: "docs/migracao/auditoria-glb.json", resumo, foraDaContagem: foraLista, especies }, null, 1));
console.log(JSON.stringify(resumo, null, 1));
for (const e of especies) console.log(e.id.padEnd(18), e.origem.padEnd(22), e.rig.padEnd(12), String(e.clipes).padStart(3), e.lods.length + "LOD", e.lods[0].replace("assets/models/creatures/", ""), e.erro ?? "");
