// Verificação da interface num Chrome/Edge headless via DevTools Protocol (sem dependência: WebSocket do Node 24).
// Sobe o servidor do 08A, abre index.html, exercita galeria/comparação/visualizador/diagnóstico e o bench de 10 Hunters
// nos dois modos S2; grava capturas em renders/ui/ e o resumo em renders/ui/navegador.json.
// Uso (da raiz do laboratório): node testes/ui/navegador.mjs [caminho do chrome.exe ou msedge.exe]  (env BENCH_Q = parâmetros do bench)
// Saída: renders/ui/navegador.json (sobrescrito a cada execução; use SAIDA_JSON=<nome> para outro arquivo)
// Os números do headless (SwiftShader) NÃO valem como desempenho: só provam que funciona.
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = new URL('../../', import.meta.url);
const SAIDA = new URL('renders/ui/', RAIZ);
const PORTA = 8718, DEPURACAO = 9333, BASE = `http://127.0.0.1:${PORTA}/hunter-customization-v01/index.html`;
const NAVS = [process.argv[2], 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
const nav = NAVS.find((c) => c && existsSync(c));
if (!nav) throw new Error('Chrome/Edge não encontrado');
const BENCH_Q = process.env.BENCH_Q || 'ns=10&modos=fundido,multi&aquecer=1&medir=3'; // ex.: BENCH_Q='ns=200&modos=multi&medir=2'
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const servidor = spawn(process.execPath, [fileURLToPath(new URL('testes/montagem/servir.mjs', RAIZ)), String(PORTA)], { stdio: 'ignore' });
const perfil = await mkdtemp(join(tmpdir(), 'wh-ui-'));
const chrome = spawn(nav, ['--headless=new', `--remote-debugging-port=${DEPURACAO}`, `--user-data-dir=${perfil}`, '--window-size=1366,768',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const resumo = { navegador: nav, url: BASE, console: [], excecoes: [], rede: [], passos: {} };
try {
  let alvo;
  for (let i = 0; i < 50 && !alvo; i++) { await espera(200); alvo = await fetch(`http://127.0.0.1:${DEPURACAO}/json/list`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) resumo.console.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown') resumo.excecoes.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') resumo.rede.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
  });
  const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const avaliar = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`${expr}: ${r.result.exceptionDetails.exception?.description}`);
    return r.result?.result?.value;
  };
  const aguardar = async (expr, s = 120) => { for (let i = 0; i < s * 5; i++) { if (await avaliar(expr).catch(() => false)) return true; await espera(200); } throw new Error(`tempo esgotado: ${expr}`); };
  const captura = async (nome) => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); await writeFile(new URL(nome, SAIDA), Buffer.from(r.result.data, 'base64')); return `renders/ui/${nome}`; };
  await mkdir(SAIDA, { recursive: true });
  await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });

  await cdp('Page.navigate', { url: BASE });
  await aguardar('globalThis.__lab?.pronto === true');
  await espera(1500);
  // 1 draw call por Hunter no LOD0: desenha só o grupo dos Hunters (sem o chão)
  const contar = `(() => { const L = __lab, r = L.renderer; r.info.reset(); r.render(L.grupo, L.cam);
    return { calls: r.info.render.calls, hunters: L.grupo.children.length, lod: L.diagOpcoes.lod, tri: r.info.render.triangles }; })()`;
  resumo.passos.lod0 = await avaliar(contar);
  resumo.passos.capturaManual = await captura('01-manual.png');
  // modo manual pelo DOM: arrastar o 1º slider (idade), soltar, desfazer e refazer pelos botões
  resumo.passos.manualDesfazer = await avaliar(`(async () => { const r = document.querySelector('#conteudo input[type=range]'), antes = __lab.estado.atual.natural.idade;
    r.value = 66; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); const depois = __lab.estado.atual.natural.idade;
    document.querySelector('#desfazer').click(); const desfeito = __lab.estado.atual.natural.idade;
    document.querySelector('#refazer').click(); const refeito = __lab.estado.atual.natural.idade;
    document.querySelector('#desfazer').click(); await __lab.remontar(); return { antes, depois, desfeito, refeito }; })()`);

  await avaliar(`(async () => { __lab.aba('procedural'); await __lab.gerarGaleria(8, 'WH-LOTE-0001'); })()`);
  resumo.passos.galeria = await avaliar(`({ n: __lab.galeria.length, pngs: __lab.galeria.filter((g) => g.url.startsWith('data:image/png') && g.url.length > 2000).length, seeds: __lab.galeria.map((g) => g.id.seed) })`);
  resumo.passos.capturaGaleria = await captura('02-galeria-8.png');

  await avaliar(`(async () => { await __lab.comparar(__lab.galeria.slice(0, 3).map((g) => g.id)); __lab.trocarClipe('Running'); __lab.vista('frente'); })()`);
  await espera(1500);
  resumo.passos.comparacao = await avaliar(`(() => { const L = __lab; L.comp.forEach((h) => { h.mesh.visible = true; }); const r = L.renderer; r.info.reset(); r.render(L.grupo, L.cam); return { hunters: L.comp.length, calls: r.info.render.calls, clipe: L.comp.map((h) => h.mixer._actions.filter((a) => a.isRunning()).map((a) => a.getClip().name)) }; })()`);
  resumo.passos.capturaComparacao = await captura('03-comparacao-3-running.png');

  await avaliar(`(async () => { await __lab.comparar([]); __lab.aba('visualizador'); __lab.luz('entardecer'); __lab.trocarClipe('hunter_walk'); __lab.vista('tresQuartos'); })()`);
  await espera(1200);
  resumo.passos.capturaVisualizador = await captura('04-visualizador-entardecer.png');
  await avaliar(`(() => { __lab.vista('rosto'); __lab.luz('dia'); __lab.trocarClipe(''); })()`);
  await espera(800);
  resumo.passos.capturaRosto = await captura('05-rosto-dia.png');

  await avaliar(`(() => { __lab.luz('neutra'); __lab.vista('tresQuartos'); __lab.diagOpcoes.regioes = true; __lab.aba('diagnostico'); return __lab.remontar(); })()`);
  await espera(2500);
  resumo.passos.diagnostico = await avaliar('__lab.diag');
  resumo.passos.capturaDiagnostico = await captura('06-diagnostico-regioes.png');

  await cdp('Page.navigate', { url: `${BASE}?bench=1&${BENCH_Q}` });
  await aguardar(`(document.querySelector('#status').textContent.match(/multi × [0-9]+: medindo/) !== null)`, 600);
  await espera(1000);
  resumo.passos.capturaMultidao = await captura('07-bench-10-multi.png');
  await aguardar(`globalThis.__bench?.estado === 'pronto' || globalThis.__bench?.estado === 'erro'`, 1200);
  await espera(500);
  resumo.passos.bench = await avaliar('globalThis.__bench');
  resumo.passos.capturaBench = await captura('08-bench-resultado.png');
  resumo.passos.diagnostico.msDecalques = await avaliar('__lab.atual?.msDecalques');
  ws.close();
} catch (e) {
  resumo.erro = String(e?.stack || e);
} finally {
  chrome.kill(); servidor.kill();
}
await writeFile(new URL(process.env.SAIDA_JSON || 'navegador.json', SAIDA), JSON.stringify(resumo, null, 2) + '\n');
console.log(JSON.stringify(resumo, null, 1));
