// F1 · Gera biologia/<id>.json e biologia/BIOLOGIA.md juntando as fontes reais com o texto de trabalho (biologia/propostas.mjs).
// Uso (raiz): node labs/criaturas-v01/ferramentas/biologia.mjs
// Para cada dimensão: "fonte" lista os arquivos que a cobrem; sem nenhum, a dimensão fica marcada "proposto".
import fs from "node:fs";
import path from "node:path";
import P from "../biologia/propostas.mjs";

const LAB = "labs/criaturas-v01";
const ler = f => JSON.parse(fs.readFileSync(f, "utf8"));
const inv = ler(path.join(LAB, "manifest/inventario.json")).especies;
const cat = ler("game/build-real-v04-2/data/gameplay-provisorio-v04.json").especies;
const mig = ler("docs/migracao/inventario-criaturas.json").criaturas;
const achar = (...ps) => ps.filter(Boolean).find(p => fs.existsSync(p));
const ficha = id => { const f = achar(`creatures/species/${id}.json`, `creatures/species/${id.replace(/_/g, "-")}.json`, id === "rocantraz" && "creatures/species/rocantraz-v04.json"); return f ? [f, ler(f)] : [null, null]; };
const eco = id => { const f = achar(`labs/ia-criaturas/config/eco/especies/${id}.json`, `labs/ia-criaturas/config/eco/especies/${id.replace(/_/g, "-")}.json`); return f ? [f, ler(f)] : [null, null]; };
const readme = e => { const d = path.dirname(e.lods[0]); return achar(path.join(d, "README.md"), path.join(path.dirname(d), "README.md")); };
const nl = v => v !== undefined && v !== null && v !== "nao localizado" && !(Array.isArray(v) && !v.length);

export const DIMENSOES = ["habitat", "dieta", "agua", "sentidos", "abrigo", "rotina", "sociabilidade", "clima", "relacoes", "sinais", "rastros"];
const BIOMAS = new Set(["temperada", "vertical", "bosque", "savana", "planicies", "deserto", "megadunas", "manguezal", "cordilheira", "caverna", "aguas"]);

const saida = [];
for (const e of inv) {
  const p = P[e.id];
  if (!p) throw new Error("sem proposta de biologia: " + e.id);
  const [ff, f] = ficha(e.id), [fe, ec] = eco(e.id), c = cat[e.id], m = mig[e.id] ?? mig[e.id.replace(/_/g, "-")], rd = readme(e);
  const fc = "game/build-real-v04-2/data/gameplay-provisorio-v04.json", fm = "docs/migracao/inventario-criaturas.json";
  // quem cobre cada dimensão (só conta campo com valor real)
  const cobre = {
    habitat: [nl(f?.habitats) && ff, nl(c?.biomas) && fc, nl(m?.bioma) && fm],
    dieta: [nl(f?.diet) && ff, nl(ec?.dieta) && fe, nl(c?.ficha?.dieta) && fc, nl(m?.alimentacao) && fm],
    agua: [nl(ec?.necessidades?.sedePorDia) && fe],
    sentidos: [nl(f?.perception) && ff, nl(ec?.percepcao) && fe, nl(c?.visaoMovimentoM) && fc],
    abrigo: [nl(ec?.social?.refugio) && fe],
    rotina: [nl(ec?.atividade) && fe],
    sociabilidade: [nl(f?.social) && ff, nl(ec?.social) && fe, nl(c?.grupo) && fc],
    clima: [],
    relacoes: [nl(f?.ecologicalRelationships) && ff, (nl(ec?.teme) || nl(ec?.competidores) || nl(ec?.dieta?.presas)) && fe],
    sinais: [(f?.behaviors ?? []).some(b => /call|alarm|display|roar|warn/.test(b)) && ff],
    rastros: [],
  };
  if (rd) for (const k of ["habitat", "dieta"]) if (/bioma|habitat|dieta|herbív|carnív|alimenta/i.test(fs.readFileSync(rd, "utf8"))) cobre[k].push(rd);
  const texto = { habitat: p.b.join(", "), dieta: p.d, agua: p.a, sentidos: null, abrigo: p.ab, rotina: p.r, sociabilidade: p.s, clima: p.c, relacoes: p.rel, sinais: p.si, rastros: p.ra };
  // sentidos: números das fontes quando existem
  const vis = f?.perception?.vision ?? null, ouv = f?.perception?.hearing ?? null, olf = f?.perception?.smell ?? null, pe = ec?.percepcao;
  texto.sentidos = pe ? `visão ${pe.visao?.alcance ?? "?"} m em ${pe.visao?.anguloGraus ?? "?"}°, audição ${pe.audicao?.alcance ?? "?"} m, olfato ${pe.olfato?.alcance ?? "?"} m`
    : vis ? `visão ${vis.detectMovingTargetM ?? "?"} m em movimento / ${vis.detectStillTargetM ?? "?"} m parado (${vis.horizontalFovDeg ?? "?"}°), audição ${ouv?.detectionRangeM ?? "?"} m, olfato ${olf?.detectionRangeM ?? "?"} m`
    : c ? `visão ${c.visaoMovimentoM} m em movimento / ${c.visaoParadoM} m parado, audição ${c.audicaoM} m`
    : proporSentidos(p);
  const dims = {};
  for (const k of DIMENSOES) { const fontes = cobre[k].filter(Boolean); dims[k] = { texto: texto[k], fonte: fontes.length ? fontes : "proposto" }; }
  for (const bio of p.b) if (!BIOMAS.has(bio)) throw new Error(`${e.id}: bioma desconhecido ${bio}`);
  const doc = {
    id: e.id, nome: f?.name ?? f?.nome ?? ec?.nome ?? c?.nome ?? m?.nome ?? e.id, origemModelo: e.origem,
    papel: c?.papel ?? ec?.papel ?? (p.p ? "predador" : "presa"), massaKg: c?.massaKg ?? (Array.isArray(ec?.corpo?.massaKg) ? ec.corpo.massaKg : null),
    biomasMapa: p.b, dimensoes: dims, temperamento: p.te, anatomia: p.an, armas: p.ar,
    encontros: { hunter: p.h, presa: p.p, territorio: p.t, carnivoro: p.k },
    fontesBrutas: { ficha: ff, ecoIA: fe, catalogo: c ? fc : null, migracao: m ? fm : null, readme: rd ?? null },
    numeros: { andarMps: c?.andarMps ?? ec?.movimento?.andar ?? f?.locomotion?.walkMps ?? null, correrMps: c?.correrMps ?? ec?.movimento?.corrida ?? f?.locomotion?.sprintMps ?? null, hp: c?.hp ?? ec?.saude?.max ?? null, dano: c?.dano ?? null, ataquesIA: ec?.combate?.ataques ?? null },
  };
  fs.mkdirSync(path.join(LAB, "biologia"), { recursive: true });
  fs.writeFileSync(path.join(LAB, "biologia", e.id + ".json"), JSON.stringify(doc, null, 1));
  saida.push(doc);
}
function proporSentidos(p) {
  const pred = !!p.p;
  return pred ? "proposto: visão binocular de caça, audição boa, olfato forte para carniça e rastro" : "proposto: visão panorâmica, audição alta para passos, olfato moderado";
}

// BIOLOGIA.md
const L = ["# Biologia e ecologia das criaturas", "", "Gerado por `ferramentas/biologia.mjs`. Texto em `biologia/propostas.mjs`; fontes brutas em cada `biologia/<id>.json`.", "Uma dimensão marcada **proposto** não tem cobertura em nenhuma ficha, catálogo, config de IA ou README: é dedução ecológica do laboratório.", ""];
const prop = saida.reduce((s, d) => s + Object.values(d.dimensoes).filter(x => x.fonte === "proposto").length, 0);
L.push(`${saida.length} espécies × ${DIMENSOES.length} dimensões = ${saida.length * DIMENSOES.length} campos; ${prop} propostos (${(100 * prop / (saida.length * DIMENSOES.length)).toFixed(0)}%).`, "");
L.push("| espécie | papel | biomas no mapa | rotina | sociabilidade | Hunter | presa | território | outro carnívoro |", "|---|---|---|---|---|---|---|---|---|");
for (const d of saida) L.push(`| ${d.nome} | ${d.papel} | ${d.biomasMapa.join(", ")} | ${d.dimensoes.rotina.texto} | ${d.dimensoes.sociabilidade.texto} | ${d.encontros.hunter ?? "—"} | ${d.encontros.presa ?? "—"} | ${d.encontros.territorio ?? "—"} | ${d.encontros.carnivoro ?? "—"} |`);
for (const d of saida) {
  L.push("", `## ${d.nome} (\`${d.id}\`)`, "", `Papel: ${d.papel} · anatomia: ${d.anatomia} · armas e defesas: ${d.armas.join(", ")} · temperamento: ${d.temperamento}`, "");
  for (const k of DIMENSOES) { const x = d.dimensoes[k]; L.push(`- **${k}**: ${x.texto}${x.fonte === "proposto" ? " *(proposto)*" : ""}`); }
}
fs.writeFileSync(path.join(LAB, "biologia/BIOLOGIA.md"), L.join("\n") + "\n");
console.log(saida.length, "espécies;", prop, "campos propostos de", saida.length * DIMENSOES.length);
