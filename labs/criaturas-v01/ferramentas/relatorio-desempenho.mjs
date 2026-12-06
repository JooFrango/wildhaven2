// Relatório de desempenho a partir de desempenho/*.json (saídas de ferramentas/bench.mjs).
// Uso: node labs/criaturas-v01/ferramentas/relatorio-desempenho.mjs  → labs/criaturas-v01/desempenho/RELATORIO.md
import fs from "node:fs";
import path from "node:path";

const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const DIR = path.join(LAB, "desempenho");
const runs = fs.readdirSync(DIR).filter(f => f.endsWith(".json")).sort().map(f => ({ nome: f.replace(/\.json$/, ""), ...JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) }));
if (!runs.length) throw new Error("sem medições em desempenho/");
const m0 = runs[0].maquina;
let md = `# Desempenho — cena de criaturas nos mapas R1\n\nGerado por \`ferramentas/relatorio-desempenho.mjs\` a partir de \`desempenho/*.json\` (\`ferramentas/bench.mjs\`).\n\n`;
md += `## Máquina e método\n\n- **GPU** ${m0.gpu}\n- **CPU** ${m0.nucleos} núcleos lógicos; ${m0.memoriaGB} GB informados ao navegador.\n- **Navegador** ${runs[0].navegador}, ${m0.ua.match(/HeadlessChrome\/[\d.]+|Chrome\/[\d.]+/)?.[0]}, sem cabeça, 1280×720, \`devicePixelRatio\` 1.\n`;
md += `- **Mesmas câmeras em todas as rodadas** (\`alto\`, \`chao\`, \`perto\`, fixas em relação ao centro do recorte) e mesma semente (7). Cada célula: 1 s de aquecimento e 4 s medidos.\n`;
md += `- **Quadro:** intervalo entre \`requestAnimationFrame\`, que inclui a espera da GPU e trava no vsync (60 Hz). Os ms de CPU são tempo de JavaScript por quadro: criaturas = mixers + deslocamento + lógica dos encontros; efeitos = sangue e poças; áudio = disparo de sons + ouvinte; render = \`renderer.render\`, a submissão.\n`;
md += `- **Áudio:** WebAudio com saída real do Chrome sem cabeça (\`autoplay-policy=no-user-gesture-required\`). A verificação de sincronia é **instrumental**: marcadores despachados, contados e comparados com o resolvedor. Ninguém ouviu.\n- **Heap:** \`performance.memory\` com \`--enable-precise-memory-info\`.\n\n`;
md += `## Rodadas\n\n| rodada | mapa (SHA confere) | espécies | multidão | encontros simult. | carga mapa / espécies (ms) | MB de GLB | malhas por espécie (fusão) |\n|---|---|---|---|---|---|---|---|\n`;
for (const r of runs) {
  const fus = r.carga.fusao ? Object.values(r.carga.fusao) : null;
  md += `| ${r.nome} | ${r.mapa.bioma} ${r.mapa.confere ? "sim" : "NÃO"} \`${r.mapa.sha256.slice(0, 12)}\` | ${r.cena.especies.length} | ${r.cena.instanciasMultidao} | ${r.cena.encontrosSimultaneos} | ${r.carga.mapa_ms} / ${r.carga.especies_ms} | ${(r.carga.glbBytes / 1e6).toFixed(1)} | ${fus ? `${(fus.reduce((s, x) => s + x.antes, 0) / fus.length).toFixed(1)} → ${(fus.reduce((s, x) => s + x.depois, 0) / fus.length).toFixed(1)}` : "sem fusão"} |\n`;
}
md += `\n## Medições por fase e câmera\n\nfps médio · quadro p50/p95/p99 (ms) · CPU por quadro em ms (criaturas / efeitos / áudio / render) · draw calls · triângulos · instâncias animadas (média)\n\n`;
for (const r of runs) {
  md += `### ${r.nome}\n\n| fase | câmera | fps | quadro p50/p95/p99 | CPU criat./efeitos/áudio/render | calls | tris | animadas |\n|---|---|---|---|---|---|---|---|\n`;
  for (const f of r.fases) md += `| ${f.fase} | ${f.camera} | ${f.fps} | ${f.quadro_ms.p50}/${f.quadro_ms.p95}/${f.quadro_ms.p99} | ${f.cpu_ms_por_quadro.criaturas}/${f.cpu_ms_por_quadro.efeitos}/${f.cpu_ms_por_quadro.audio}/${f.cpu_ms_por_quadro.render} | ${f.drawCalls} | ${(f.triangulos / 1e3).toFixed(0)} k | ${f.instanciasAnimadasMedia} |\n`;
  if (r.repetidos) { const x = r.repetidos; md += `\nEncontros repetidos, tudo ligado, câmera \`chao\`: ${x.segundos} s, ${x.encontrosConcluidos} encontros. Heap ${x.heapMB.inicio} → ${x.heapMB.fim} MB (mín. ${x.heapMB.min}, máx. ${x.heapMB.max}). Geometrias ${x.geometrias.join(" → ")}, texturas ${x.texturas.join(" → ")}, buffers de áudio ${x.buffersAudio.join(" → ")}. Instâncias vivas: ${x.instancias}.\n`; }
  md += "\n";
}
// antes × depois (mesmas câmeras)
const by = n => runs.find(r => r.nome === n);
const A = by("savana-antes-base"), S = by("savana-depois-sem-fusao"), D = by("savana-depois");
if (A && D) {
  md += `## Antes × depois na savana (mesmas câmeras, mesma multidão de 24)\n\n- **antes** = GLBs aprovados atuais, com os clipes originais, sem encontros e sem efeitos.\n- **depois sem fusão** = GLBs do lab.\n- **depois** = GLBs do lab com fusão de malhas no carregamento.\n\n| câmera | fase | antes fps · render ms · calls | depois sem fusão | depois |\n|---|---|---|---|---|\n`;
  const cel = (r, fase, cam) => { const f = r?.fases.find(x => x.fase === fase && x.camera === cam); return f ? `${f.fps} · ${f.cpu_ms_por_quadro.render} · ${f.drawCalls}` : "—"; };
  for (const fase of ["multidao", "efeitos+audio"]) for (const cam of ["alto", "chao", "perto"]) md += `| ${cam} | ${fase} | ${cel(A, fase === "efeitos+audio" ? "multidao" : fase, cam)} | ${cel(S, fase, cam)} | ${cel(D, fase, cam)} |\n`;
  md += `\nNa linha \`efeitos+audio\`, a coluna "antes" repete a multidão: os GLBs aprovados não têm clipes de encontro.\n\n`;
}
// verificação de som nos encontros
let tot = 0, aud = 0, esp = 0, desp = 0, toc = 0, dist = 0, lim = 0, sem = 0, dup = 0, falsos = 0, apos = 0, interr = 0, erroMax = 0, mesmoQuadro = 0, quadroTot = 0;
const res = {};
for (const r of runs) for (const v of r.verificacao.encontros) {
  tot++; res[v.resultado] = (res[v.resultado] ?? 0) + 1; if (v.resultado === "Interrompido") interr++;
  if (v.erroContato_ms !== null) erroMax = Math.max(erroMax, Math.abs(v.erroContato_ms));
  if (!v.audioLigado) continue;
  aud++; esp += v.contatosEsperados; desp += v.contatosDespachados ?? 0; toc += v.contatosTocados; dist += v.contatosCortadosDistancia ?? 0; lim += v.contatosCortadosLimite ?? 0; sem += v.contatosSemSom ?? 0;
  dup += v.contatosDuplicados; falsos += v.impactosSemContato; apos += v.sonsAposInterrupcao + v.marcadoresAposInterrupcao;
  if (v.sangueNoQuadroDoContato !== null) { quadroTot++; mesmoQuadro += v.sangueNoQuadroDoContato ? 1 : 0; }
}
md += `## Encontros e som (instrumental)\n\n- **Encontros concluídos em todas as rodadas:** ${tot}, por resultado: ${Object.entries(res).map(([k, v]) => `${k} ${v}`).join(", ")}.\n`;
md += `- **Com áudio ligado:** ${aud} encontros.\n  - Contatos esperados: ${esp}. Despachados ao motor: ${desp}. Tocados: ${toc}.\n  - Cortados pela mixagem: ${dist} por distância, ${lim} pelo limite de vozes. Sem som e sem motivo: **${sem}**.\n`;
md += `- **Duplicados:** ${dup}. **Impacto fora de contato** (som falso): ${falsos}. **Som ou marcador do ataque após interrupção:** ${apos}, em ${interr} interrupções.\n`;
md += `- **Tempo:** maior diferença entre o marcador de contato do clipe e o contato do resolvedor: ${erroMax} ms. Sangue e som de contato no mesmo quadro: ${mesmoQuadro}/${quadroTot}.\n`;
md += `- **O que é só instrumental:** a sincronia é contada em tempo de clipe e no quadro do disparo. A latência de saída do WebAudio (${runs.find(r => r.audio)?.audio?.latenciaSaida_ms ?? "?"} ms informados pelo Chrome) não foi medida acusticamente, e ninguém ouviu as cenas.\n`;
fs.writeFileSync(path.join(DIR, "RELATORIO.md"), md);
console.log("ok", path.join(DIR, "RELATORIO.md"), runs.length, "rodadas");
