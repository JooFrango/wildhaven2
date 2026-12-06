// Roteiro de medição da cena (Chrome sem cabeça, mesmas câmeras e sementes): antes/depois na savana, multidão
// pesada e um bench por setor R1 com espécies. Saídas em labs/criaturas-v01/desempenho/<nome>.json.
// Uso (servidor ferramentas/servir.mjs no ar, na raiz do repositório): node labs/criaturas-v01/ferramentas/bench.mjs [nomes...]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const LAB = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const comum = "n=24&enc=4&semente=7&bench=1&repetir=auto";
const RODADAS = {
  "savana-antes-base": `setor=savana&fonte=base&fundir=0&${comum}`,
  "savana-depois-sem-fusao": `setor=savana&fonte=lab&fundir=0&${comum}`,
  "savana-depois": `setor=savana&fonte=lab&fundir=1&${comum}`,
  // repetições do trio antes/depois para medir a variação da máquina (mesmas câmeras e semente)
  ...Object.fromEntries([2, 3].flatMap(k => [[`savana-antes-base-r${k}`, `setor=savana&fonte=base&fundir=0&${comum}`], [`savana-depois-sem-fusao-r${k}`, `setor=savana&fonte=lab&fundir=0&${comum}`], [`savana-depois-r${k}`, `setor=savana&fonte=lab&fundir=1&${comum}`]])),
  "savana-estabilidade-300": `setor=savana&fonte=lab&fundir=1&n=24&enc=4&semente=7&bench=1&repetir=300`,
  "savana-multidao-60": `setor=savana&fonte=lab&fundir=1&n=60&enc=8&semente=7&bench=1&repetir=60`,
  ...Object.fromEntries(["planicies", "temperada", "bosque", "cordilheira", "deserto", "megadunas", "manguezal", "aguas", "vertical"]
    .map(s => [`${s}-depois`, `setor=${s}&fonte=lab&fundir=1&${comum}`])),
  // vídeos com áudio (câmera perto de um encontro em fila de cobertura): velocidade normal e 0,25×
  ...Object.fromEntries(["savana", "deserto", "temperada"].flatMap(s => [
    [`video-${s}-normal`, `setor=${s}&n=16&enc=1&cam=perto&semente=7&mistura=1&gravar=${s}-normal&dur=40`],
    [`video-${s}-lento`, `setor=${s}&n=16&enc=1&cam=perto&semente=7&mistura=1&vel=0.25&gravar=${s}-lento&dur=40`],
  ])),
};
const pedidos = process.argv.slice(2);
for (const [nome, q] of Object.entries(RODADAS)) {
  if (pedidos.length && !pedidos.includes(nome)) continue;
  const saida = path.join(LAB, "desempenho", nome + ".json");
  console.log("==", nome);
  for (let tentativa = 1; tentativa <= 2; tentativa++) { // o Chrome às vezes não abre o CDP a tempo: uma nova tentativa
    try { execFileSync(process.execPath, [path.join(LAB, "ferramentas/medir-cena.mjs"), q, saida, "900"], { stdio: "inherit" }); break; }
    catch { console.log(tentativa === 2 ? "FALHOU " + nome : "repetindo " + nome); }
  }
}
