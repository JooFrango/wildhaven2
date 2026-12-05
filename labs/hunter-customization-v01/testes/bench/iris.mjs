// F9: roda o bench de multidão (src/bench/bench.js) num Chrome com a GPU real da máquina (ANGLE D3D11), sem vsync e
// sem limite de quadros, para medir o custo real por quadro (FPS acima de 60 = folga). Recusa SwiftShader.
// Uso (da raiz do laboratório): node testes/bench/iris.mjs <saida.json> [query do bench] [headful]
//   ex.: node testes/bench/iris.mjs relatorios/tecnico/F9-bench-iris.json "ns=1,10,25,50,100,200&modos=fundido,multi&aquecer=3&medir=10"
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir, cpus, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [saida, query = 'ns=1,10,25,50,100,200&modos=fundido,multi&aquecer=3&medir=10', modo = 'headless'] = process.argv.slice(2);
if (!saida) throw new Error('uso: iris.mjs <saida.json> [query] [headless|headful]');
const RAIZ = new URL('../../', import.meta.url);
const PORTA = 8728, DEPURACAO = 9343, URL_ = `http://127.0.0.1:${PORTA}/hunter-customization-v01/index.html?bench=1&${query}`;
const nav = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const servidor = spawn(process.execPath, [fileURLToPath(new URL('testes/montagem/servir.mjs', RAIZ)), String(PORTA)], { stdio: 'ignore' });
const perfil = await mkdtemp(join(tmpdir(), 'wh-bench-'));
const flags = [`--remote-debugging-port=${DEPURACAO}`, `--user-data-dir=${perfil}`, '--window-size=1366,768', '--window-position=0,0',
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--enable-precise-memory-info', '--no-first-run', 'about:blank'];
const chrome = spawn(nav, modo === 'headful' ? flags : ['--headless=new', ...flags], { stdio: 'ignore' });
const resumo = { navegador: nav, modo, flags, url: URL_, maquina: { cpu: cpus()[0].model, threads: cpus().length, ramGB: +(totalmem() / 2 ** 30).toFixed(1) }, inicio: new Date().toISOString(), excecoes: [] };
try {
  let alvo;
  for (let i = 0; i < 50 && !alvo; i++) { await espera(200); alvo = await fetch(`http://127.0.0.1:${DEPURACAO}/json/list`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') resumo.excecoes.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  });
  const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const avaliar = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: URL_ });
  for (let i = 0; ; i++) {
    await espera(2000);
    const e = await avaliar(`globalThis.__bench ? { estado: __bench.estado, gpu: __bench.ambiente.gpu, n: __bench.resultados.length } : null`);
    if (e?.gpu && /swiftshader/i.test(e.gpu)) throw new Error(`GPU por software (${e.gpu}): a medida não vale para a Iris Xe`);
    if (e?.estado === 'pronto' || e?.estado === 'erro' || i > 1800) break;
  }
  resumo.bench = await avaliar('globalThis.__bench');
} finally {
  resumo.fim = new Date().toISOString();
  await writeFile(saida, JSON.stringify(resumo, null, 1) + '\n');
  chrome.kill(); servidor.kill();
}
const b = resumo.bench;
console.log('GPU', b?.ambiente?.gpu, 'estado', b?.estado, b?.erro ?? '');
for (const r of b?.resultados ?? []) console.log(r.modo, r.n, 'fps', r.fpsMedio, 'p95', r.msQuadroP95, 'cpu', r.msCpuMedio, 'gpu', r.msGpuMedio, 'calls', r.drawCalls, 'tri', r.triangulos, 'lod', r.hunterPorLod.join('/'), 'mont/h', r.msMontagemPorHunter);
