// Matriz final por espécie: clipes, ataques por contexto, peles, sons, marcas, mapas e evidência.
// Junta manifestos do lab, encontros/matriz-completa.json, som/ e desempenho/*.json (o que rodou de verdade na cena).
// Uso: node labs/criaturas-v01/ferramentas/matriz-especies.mjs [--saida=.tmp|assets]
import fs from "node:fs";
import path from "node:path";
import { dirLabAssets } from "./pastas.mjs";

const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const RAIZ = path.resolve(LAB, "../..");
const saida = process.argv.find(a => a.startsWith("--saida="))?.slice(8) ?? ".tmp";
const ler = p => JSON.parse(fs.readFileSync(p, "utf8"));
const inv = ler(path.join(LAB, "manifest/inventario.json")).especies;
const completa = ler(path.join(LAB, "encontros/matriz-completa.json")).linhas;
const somRel = ler(path.join(LAB, "som/RELATORIO.json"));
const dirDes = path.join(LAB, "desempenho");
const benches = fs.existsSync(dirDes) ? fs.readdirSync(dirDes).filter(f => f.endsWith(".json")).map(f => ({ arquivo: `desempenho/${f}`, ...ler(path.join(dirDes, f)) })) : [];
const CTX = ["hunter", "presa", "territorio", "carnivoro"];
const linhas = [];
for (const e of inv) {
  const id = e.id;
  const man = saida === "assets" ? path.join(dirLabAssets(RAIZ, id), `${id}-lab-v01.manifest.json`) : path.join(LAB, `.tmp/${id}/${id}-lab-v01.manifest.json`);
  const m = fs.existsSync(man) ? ler(man) : null;
  const som = fs.existsSync(path.join(LAB, `som/especies/${id}.json`)) ? ler(path.join(LAB, `som/especies/${id}.json`)) : null;
  const marc = som ? Object.values(som.clipes).flatMap(c => c.marcadores) : [];
  const enc = Object.fromEntries(CTX.map(c => { const l = completa.find(x => x.especie === id && x.contexto === c); return [c, l ? { intencao: l.intencao, ataques: l.ataques.map(a => `${a.clipe} (${a.arma}${a.ritual ? ", ritual" : ""})`), outras: l.outras } : null]; }));
  // evidência de cena: onde a espécie esteve e o que os encontros dela fizeram
  const mapas = [], porResultado = {}, contextosRodados = new Set(); let encontros = 0, comAudio = 0, contatosOk = 0, falhasAudio = 0, marcas = 0;
  for (const b of benches) {
    if (!b.cena?.especies?.includes(id) || !b.mapa?.confere) continue;
    mapas.push(`${b.mapa.bioma} (${b.arquivo})`);
    for (const v of b.verificacao.encontros) {
      if (v.alvo === id && v.marca) marcas++;
      if (v.especie !== id) continue;
      encontros++; contextosRodados.add(v.contexto); porResultado[v.resultado] = (porResultado[v.resultado] ?? 0) + 1;
      if (v.audioLigado) {
        comAudio++;
        // despachado ao motor = esperado; o motor pode cortar por distância/limite de vozes (regra de mixagem, não erro)
        const ok = (v.contatosDespachados + (v.contatosCortadosLod ?? 0) + (v.contatosSemAudio ?? 0)) === v.contatosEsperados && v.contatosSemSom === 0 && v.contatosDuplicados === 0 && v.impactosSemContato === 0 && v.sonsAposInterrupcao === 0 && v.marcadoresAposInterrupcao === 0;
        ok ? contatosOk++ : falhasAudio++;
      }
    }
  }
  linhas.push({
    id, nome: e.nome ?? id, rig: e.rig === "sem_rig" ? "gerado no lab (rig-estaticas)" : "existente",
    clipes: m ? { funcionais: m.contagem.funcionais, novos: m.contagem.novos, existentesUteis: m.contagem.existentesUteis, ataques: m.contagem.ataques, falhas: m.falhas.length, falhasLista: m.falhas.map(f => f.nome ?? f).slice(0, 12) } : null,
    peles: m ? [...new Set(m.lods.map(l => l.variante ?? "padrao"))] : [],
    lods: m ? m.lods.filter(l => !l.variante || l.variante === m.lods[0].variante).map(l => ({ lod: l.lod ?? 0, triangulos: l.triangulos, ossos: l.ossos, bytes: l.bytes })) : [],
    encontros: enc,
    som: som ? { clipesComMarcadores: Object.keys(som.clipes).length, marcadores: marc.length, contatos: marc.filter(x => x.contato).length, vozesNovas: somRel.especies[id]?.vozesNovas ?? [], perfil: som.perfil.pe + " / " + som.perfil.voz } : null,
    marcas: { suportadas: true, aplicadasNaCena: marcas },
    mapas: [...new Set(mapas)],
    cena: { encontrosComoAtacante: encontros, contextosRodados: [...contextosRodados], porResultado, comAudio, audioOk: contatosOk, audioFalhas: falhasAudio },
  });
}
fs.writeFileSync(path.join(LAB, "matriz-especies.json"), JSON.stringify({ geradoEm: new Date().toISOString(), saida, benches: benches.map(b => b.arquivo), especies: linhas }, null, 1));
const sim = x => (x && x.length ? x.join(", ") : "—");
let md = `# Matriz por espécie — laboratório criaturas v01\n\nGerada por \`ferramentas/matriz-especies.mjs\` a partir dos manifestos, de \`encontros/\`, de \`som/\` e das medições em \`desempenho/\` (só conta o que rodou num mapa R1 com SHA conferido).\n\n`;
md += `Contextos: H = Hunter, P = presa, T = território, K = outro carnívoro. Ataque "—" = a espécie não ataca nesse contexto (as ações estão em \`encontros/MATRIZ.md\`).\n`;
md += `Marcas de garra e sangue valem para todas as espécies (shader na pose de ligação + instâncias); a coluna conta marcas aplicadas a ela como alvo nas cenas medidas.\n\n"Áudio conferido" conta os encontros com áudio ligado (ok/total). Um encontro está ok quando todos os contatos de acerto foram despachados ao motor sem duplicata, nenhum impacto soou fora de contato e nada soou após uma interrupção. Cortes da mixagem por distância ou limite de vozes são regra do motor, não falha; ver \`desempenho/RELATORIO.md\`.\n\n`;
md += `| espécie | rig | clipes funcionais (novos / existentes úteis) | falhas | ataques H / P / T / K | peles | sons (marcadores / contatos / vozes novas) | marcas na cena | mapas R1 testados | encontros na cena (resultado) | áudio conferido |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const l of linhas) {
  const at = CTX.map(c => l.encontros[c]?.ataques.length ? l.encontros[c].ataques.map(a => a.split(" ")[0].replace(/^atk_/, "")).join("+") : "—").join(" / ");
  md += `| ${l.id} | ${l.rig} | ${l.clipes ? `${l.clipes.funcionais} (${l.clipes.novos} / ${l.clipes.existentesUteis})` : "sem GLB"} | ${l.clipes?.falhas ?? "—"} | ${at} | ${sim(l.peles)} | ${l.som ? `${l.som.marcadores} / ${l.som.contatos} / ${l.som.vozesNovas.length}` : "—"} | ${l.marcas.aplicadasNaCena} | ${[...new Set(l.mapas.map(x => x.split(" ")[0]))].join(", ") || "—"} | ${l.cena.encontrosComoAtacante ? `${l.cena.encontrosComoAtacante}: ${Object.entries(l.cena.porResultado).map(([k, v]) => `${k} ${v}`).join(", ")}` : "—"} | ${l.cena.comAudio ? `${l.cena.audioOk}/${l.cena.comAudio}` : "—"} |\n`;
}
fs.writeFileSync(path.join(LAB, "MATRIZ-ESPECIES.md"), md);
console.log(linhas.length, "espécies;", linhas.filter(l => l.mapas.length).length, "em mapa;", linhas.filter(l => l.cena.encontrosComoAtacante).length, "atacaram em cena");
