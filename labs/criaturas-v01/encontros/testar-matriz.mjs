// Roda os cenários-padrão (nada/recuo/esquiva/fuga/golpe do Hunter) para cada ataque da matriz com o espelho JS
// do crate e confere: resultado esperado, som de contato só no acerto, nada depois de interrupção, determinismo.
// Uso: node labs/criaturas-v01/encontros/testar-matriz.mjs  → encontros/resultado-matriz.json
import fs from "node:fs";
import { resolver, cenarios } from "./resolver.mjs";
const dir = new URL(".", import.meta.url);
const itens = JSON.parse(fs.readFileSync(new URL("matriz.json", dir), "utf8"));
let total = 0, ok = 0; const falhas = [], porResultado = {};
for (const it of itens) for (const [req, esperado] of cenarios(it.especie, it.contexto, it.ataque, it.hp)) {
  const s = resolver(req), s2 = resolver(req); total++;
  const contatos = s.eventos.filter(e => e.tipo === "contato").length;
  const iInt = s.eventos.findIndex(e => e.tipo === "interrompido");
  const regras = [
    [s.resultado === esperado, `resultado ${s.resultado} ≠ ${esperado}`],
    [contatos === (esperado === "Acerto" ? 1 : 0), "som de contato fora do acerto"],
    [iInt < 0 || iInt === s.eventos.length - 1, "evento depois da interrupção"],
    [JSON.stringify(s) === JSON.stringify(s2), "não determinístico"],
  ].filter(([c]) => !c).map(([, m]) => m);
  porResultado[s.resultado] = (porResultado[s.resultado] ?? 0) + 1;
  if (regras.length) falhas.push({ especie: it.especie, contexto: it.contexto, clipe: it.ataque.clipe, reacao: req.reacao.tipo, problemas: regras });
  else ok++;
}
const out = { cenarios: total, passaram: ok, porResultado, falhas };
fs.writeFileSync(new URL("resultado-matriz.json", dir), JSON.stringify(out, null, 1));
console.log(`cenários ${total}, passaram ${ok}`, porResultado); if (falhas.length) console.log(falhas.slice(0, 10));
process.exitCode = falhas.length ? 1 : 0;
