// Roda a cena (cena/index.html) no Chrome sem cabeça via CDP: rAF não é estrangulado e o áudio liga sem gesto.
// Espera window.__metricas.pronto (bench ou gravação) e salva as métricas.
// Uso (servidor ferramentas/servir.mjs no ar): node labs/criaturas-v01/ferramentas/medir-cena.mjs "<query>" <saida.json> [limite_s=600]
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [query, saida, limite = "600"] = process.argv.slice(2);
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(fs.existsSync);
const PORTA = 9300 + Math.floor(Math.random() * 600), perfil = fs.mkdtempSync(path.join(os.tmpdir(), "wh-cena-"));
const url = `http://127.0.0.1:${process.env.PORTA_LAB ?? 8097}/labs/criaturas-v01/cena/?${query}`;
const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, "--window-size=1280,720",
  "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info", "--ignore-gpu-blocklist", "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
const espera = ms => new Promise(r => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 150 && !alvo; i++) { await espera(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json()).find(t => t.type === "page"); } catch {} }
if (!alvo) { proc.kill(); throw new Error("Chrome sem CDP"); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const pend = new Map(), logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") logs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logs.push(m.params.args.map(a => a.value ?? a.description).join(" ")); };
const cdp = (method, params = {}) => new Promise(r => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
const avaliar = async expr => (await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await cdp("Runtime.enable"); await cdp("Page.enable");
await cdp("Page.navigate", { url });
const t0 = Date.now();
try {
  while (!(await avaliar("!!(window.__cena && document.getElementById('iniciar'))"))) {
    if (Date.now() - t0 > 180e3 || logs.length) throw new Error("cena não carregou: " + logs.join(" | "));
    await espera(500);
  }
  await avaliar("document.getElementById('iniciar').click()");
  while (!(await avaliar("window.__metricas.pronto"))) {
    if (Date.now() - t0 > +limite * 1000) throw new Error("tempo esgotado");
    if (logs.length) throw new Error(logs.join(" | "));
    await espera(1000);
  }
  const M = await avaliar("JSON.stringify(window.__metricas)");
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, JSON.stringify({ ...JSON.parse(M), navegador: path.basename(CHROME), url, medidoEm: new Date().toISOString() }, null, 1));
  console.log("ok", saida, ((Date.now() - t0) / 1000).toFixed(0) + " s");
} finally {
  ws.close(); proc.kill(); await espera(1500);
  try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (e) { console.log("aviso: perfil temporário não removido:", e.code); }
}
