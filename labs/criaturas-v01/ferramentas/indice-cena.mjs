// Gera cena/indice.json: o que a cena de teste precisa saber de cada espécie (biomas, papel, GLBs do lab e base,
// documento de som, ataques por contexto) e os mapas R1 com SHA. Uso: node labs/criaturas-v01/ferramentas/indice-cena.mjs [--saida=.tmp|assets]
import fs from "node:fs";
import path from "node:path";
import { dirLabAssets } from "./pastas.mjs";
import { carregarRig } from "../movimento/rig.mjs";
const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const RAIZ = path.resolve(LAB, "../..");
const saida = process.argv.find(a => a.startsWith("--saida="))?.slice(8) ?? ".tmp";
const ler = p => JSON.parse(fs.readFileSync(p, "utf8"));
const matriz = fs.existsSync(path.join(LAB, "encontros/matriz.json")) ? ler(path.join(LAB, "encontros/matriz.json")) : [];
const especies = {};
for (const f of fs.readdirSync(path.join(LAB, "biologia")).filter(f => f.endsWith(".json"))) {
  const b = ler(path.join(LAB, "biologia", f)), id = b.id;
  const man = saida === "assets" ? path.join(dirLabAssets(RAIZ, id), `${id}-lab-v01.manifest.json`) : path.join(LAB, `.tmp/${id}/${id}-lab-v01.manifest.json`);
  if (!fs.existsSync(man)) continue;
  const m = ler(man), variantes = {};
  for (const l of m.lods) {
    if (!fs.existsSync(path.join(RAIZ, l.arquivo))) continue;
    const v = l.variante ?? "padrao";
    (variantes[v] ??= { lab: [], base: [] }).lab[l.lod ?? Number(/lod(\d)/.exec(l.arquivo)?.[1] ?? 0)] = l.arquivo;
    variantes[v].base[l.lod ?? Number(/lod(\d)/.exec(l.arquivo)?.[1] ?? 0)] = l.base;
  }
  if (!Object.keys(variantes).length) continue;
  const rig = carregarRig(path.join(RAIZ, m.lods[0].arquivo), id);
  especies[id] = {
    cima: rig.cima, frente: rig.frente,
    nome: b.nome, papel: b.papel, cobertos: m.nucleoCobertoPorExistente ?? {}, massaKg: b.massaKg, biomas: b.biomasMapa ?? [], variantes,
    som: fs.existsSync(path.join(LAB, `som/especies/${id}.json`)) ? `labs/criaturas-v01/som/especies/${id}.json` : null,
    ataques: matriz.filter(x => x.especie === id && x.ataque).map(x => ({ contexto: x.contexto, ataque: x.ataque, hp: x.hp })),
  };
}
const mapas = ler(path.join(LAB, "manifest/mapas.json")).arquivos.filter(a => a.cena === "depois-R1")
  .map(a => ({ bioma: a.bioma, url: "/mapas/" + a.arquivo.replaceAll("\\", "/"), bytes: a.bytes, sha256: a.sha256 }));
fs.mkdirSync(path.join(LAB, "cena"), { recursive: true });
fs.writeFileSync(path.join(LAB, "cena/indice.json"), JSON.stringify({ geradoEm: new Date().toISOString(), saida, mapas, especies }, null, 1));
const porBioma = {}; for (const [id, e] of Object.entries(especies)) for (const b of e.biomas) (porBioma[b] ??= []).push(id);
console.log(Object.keys(especies).length, "espécies com GLB;", Object.entries(porBioma).map(([b, l]) => `${b}:${l.length}`).join(" "));
