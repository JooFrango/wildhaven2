// Quadros da luta em instantes escolhidos (Chrome sem cabeça; a luta é determinística: simula até t e fotografa).
// Uso: node labs/criaturas-v01/ferramentas/quadros-luta.mjs "<query>" <pasta> t1 t2 ...   → <pasta>/t<t>.png + resumo.json
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [query, pasta, ...tempos] = process.argv.slice(2);
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(fs.existsSync);
const PORTA = 9300 + Math.floor(Math.random() * 600), perfil = fs.mkdtempSync(path.join(os.tmpdir(), "wh-cena-"));
const url = `http://127.0.0.1:${process.env.PORTA_LAB ?? 8097}/labs/criaturas-v01/cena/?${query}`;
const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, "--window-size=1280,720", "--ignore-gpu-blocklist", "about:blank"], { stdio: "ignore" });
const espera = ms => new Promise(r => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 150 && !alvo; i++) { await espera(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json()).find(t => t.type === "page"); } catch {} }
if (!alvo) { proc.kill(); throw new Error("Chrome sem CDP"); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const pend = new Map(), logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") logs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise(r => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
const avaliar = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
await cdp("Runtime.enable"); await cdp("Page.enable");
await cdp("Page.navigate", { url });
const t0 = Date.now();
try {
  while (!(await avaliar("!!(window.__cena && window.__cena.luta && window.__cena.luta.eventos)"))) {
    if (Date.now() - t0 > 180e3 || logs.length) throw new Error("cena não carregou: " + logs.join(" | "));
    await espera(500);
  }
  fs.mkdirSync(pasta, { recursive: true });
  if (process.env.EXPR) console.log(await avaliar(process.env.EXPR)); // inspeção pontual (JSON)
  for (const t of tempos) {
    await avaliar(`window.__cena.luta.ir(${+t})`);
    await avaliar("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))");
    const img = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(pasta, `t${(+t).toFixed(2).padStart(6, "0")}.png`), Buffer.from(img.result.data, "base64"));
  }
  fs.writeFileSync(path.join(pasta, "resumo.json"), await avaliar("JSON.stringify(window.__cena.luta.resumo(), null, 1)"));
  if (logs.length) console.log("erros:", logs.join(" | "));
  console.log("ok", pasta, tempos.length, "quadros");
} finally {
  ws.close(); proc.kill(); await espera(1500);
  try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch {}
}
