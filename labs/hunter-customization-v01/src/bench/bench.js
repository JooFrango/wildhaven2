// Modo multidão: N Hunters gerados por seed fixa, todos animando com os clipes compartilhados, LOD por distância,
// medindo FPS médio, p95/p99 de ms por quadro, draw calls, triângulos, memória JS e tempo de montagem.
// Spike S2: "fundido" (1 SkinnedMesh por Hunter, padrão do montador) × "multi-malha" (corpo e cada peça separados,
// mesmo esqueleto). Só registra o que a página mede; não declara desempenho de hardware.
import * as THREE from 'three';
import { montarHunter, atualizar, limparCache } from '../montagem/montador.js';
import { gerarLote } from '../procedural/gerador.js';
import { dividir } from '../ui/recursos.js';

export const PADRAO = { ns: [1, 10, 25, 50, 100, 200], modos: ['fundido', 'multi'], aquecer: 3, medir: 10, lod: 'auto', seed: 'WH-BENC-0001' };
const DIST_LOD = [10, 25]; // m: < 10 → LOD0, < 25 → LOD1, senão LOD2
const CLIPES = ['Walking', 'Running', 'hunter_walk', 'hunter_jog', 'hunter_run', 'combat_guard']; // variados, todos do V05

const quadro = () => new Promise((r) => requestAnimationFrame(r));
const pct = (ord, p) => ord[Math.min(ord.length - 1, Math.floor(p * ord.length))];
const r2 = (x) => Math.round(x * 100) / 100;

function descartar(h) {
  h.mesh.material.userData.uniforms.uPaleta.value.dispose();
  h.mesh.material.dispose();
}

/** Monta n Hunters em grade; cada um com LOD 0–2 (1 só esqueleto e 1 mixer por Hunter) no modo pedido. */
async function montarMultidao(n, modo, lod, R, seed) {
  const ids = gerarLote(n, seed, R.catalogo), lado = Math.ceil(Math.sqrt(n)), hunters = [];
  const nomes = CLIPES.map((c) => R.clipes.find((x) => x.name === c)).filter(Boolean);
  let ms = 0;
  for (const [i, id] of ids.entries()) {
    const t0 = performance.now();
    const niveis = [];
    for (const l of lod === 'auto' ? [0, 1, 2] : [Number(lod)]) niveis.push(await montarHunter(id, { lod: l }));
    const h = niveis[0], grupo = new THREE.Group();
    grupo.add(h.mesh); // os ossos ficam sob a malha do LOD mais alto, que continua atualizando mesmo invisível
    const nivelObj = niveis.map((x, l) => {
      if (l) x.mesh.bind(h.mesh.skeleton, x.mesh.bindMatrix); // mesmo esqueleto adaptado (bind do LOD0)
      if (modo !== 'multi') { if (l) grupo.add(x.mesh); return [x.mesh]; }
      const partes = dividir(x.mesh);
      grupo.add(...partes);
      return partes;
    });
    if (modo === 'multi') h.mesh.visible = false; // fica só como dono dos ossos; quem desenha são as partes
    ms += performance.now() - t0;
    grupo.position.set((i % lado - (lado - 1) / 2) * 1.5, 0, (Math.floor(i / lado) - (lado - 1) / 2) * 1.5);
    const clipe = nomes[i % nomes.length] || R.clipes[i % R.clipes.length];
    h.mixer.clipAction(clipe).play().time = (i * 0.37) % clipe.duration;
    hunters.push({ h, niveis, nivelObj, grupo, nivel: -1 });
  }
  return { hunters, ms, lado };
}

function escolherLod(hs, cam, modo) {
  const p = new THREE.Vector3();
  for (const x of hs) {
    const d = x.grupo.getWorldPosition(p).distanceTo(cam.position);
    const l = Math.min(x.nivelObj.length - 1, d < DIST_LOD[0] ? 0 : d < DIST_LOD[1] ? 1 : 2);
    if (l === x.nivel) continue;
    x.nivel = l;
    x.nivelObj.forEach((ms, k) => ms.forEach((m) => { m.visible = k === l; }));
    if (modo === 'multi') x.h.mesh.visible = false;
  }
}

/**
 * Roda os cenários e devolve { parametros, ambiente, resultados[] }. Atualiza window.__bench durante a execução.
 * renderer: WebGLRenderer da página (o mesmo da interface). aoProgresso(texto) opcional.
 */
export async function rodarBench(renderer, R, opcoes = {}, aoProgresso = () => {}) {
  const P = { ...PADRAO, ...opcoes };
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); // tempo de GPU do render (F9); ausente => msGpu* = null
  const ambiente = { userAgent: navigator.userAgent, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), timerGpu: !!tq,
    pixelRatio: renderer.getPixelRatio(), tamanho: renderer.getSize(new THREE.Vector2()).toArray(), indiceCatalogo: R.indice };
  const saida = { estado: 'rodando', parametros: P, ambiente, resultados: [] };
  globalThis.__bench = saida;
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x30343a);
  cena.add(new THREE.HemisphereLight(0xdde6ff, 0x3a3020, 1.2));
  const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(3, 6, 4); cena.add(sol);
  const [w, hgt] = ambiente.tamanho;
  const cam = new THREE.PerspectiveCamera(40, w / hgt, 0.1, 300);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, hgt); // a interface pode ter deixado uma fatia (comparação)
  const autoReset = renderer.info.autoReset;
  renderer.info.autoReset = true;
  try {
    aoProgresso('lendo as peças (fora da medida)');
    const pre = await montarMultidao(Math.max(...P.ns), 'fundido', P.lod, R, P.seed); // GLBs das peças lidos antes: o 1º cenário não paga a leitura
    for (const x of pre.hunters) x.niveis.forEach(descartar);
    for (const modo of P.modos) for (const n of P.ns) {
      aoProgresso(`${modo} × ${n}: montando`);
      limparCache(); // tempo de montagem sem cache, igual nos dois modos
      const { hunters, ms, lado } = await montarMultidao(n, modo, P.lod, R, P.seed);
      for (const x of hunters) cena.add(x.grupo);
      const raio = Math.max(2, lado * 0.75 + 1.5); // câmera fixa enquadrando a grade
      cam.position.set(0, raio * 0.9 + 1, raio * 2.2); cam.lookAt(0, 0.9, 0);
      const amostras = [], cpu = [], gpu = [], gpuPend = [];
      const colherGpu = () => {
        while (gpuPend.length && gl.getQueryParameter(gpuPend[0], gl.QUERY_RESULT_AVAILABLE)) {
          const q = gpuPend.shift();
          if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(q);
        }
      };
      let ant = await quadro(), inicio = ant, medindo = false, quadros = 0;
      for (;;) {
        const t = await quadro(), dt = t - ant; ant = t;
        if (!medindo && t - inicio >= P.aquecer * 1000) { medindo = true; inicio = t; aoProgresso(`${modo} × ${n}: medindo`); }
        else if (medindo) { amostras.push(dt); quadros++; }
        const c0 = performance.now();
        escolherLod(hunters, cam, modo);
        for (const x of hunters) atualizar(x.h, dt / 1000);
        const q = tq && medindo ? gl.createQuery() : null;
        if (q) gl.beginQuery(tq.TIME_ELAPSED_EXT, q);
        renderer.render(cena, cam);
        if (q) { gl.endQuery(tq.TIME_ELAPSED_EXT); gpuPend.push(q); }
        if (medindo) cpu.push(performance.now() - c0);
        if (tq) colherGpu();
        if (medindo && t - inicio >= P.medir * 1000) break;
      }
      for (let i = 0; i < 30 && gpuPend.length; i++) { await quadro(); colherGpu(); }
      const ordG = gpu.slice().sort((a, b) => a - b);
      const ord = amostras.slice().sort((a, b) => a - b), soma = amostras.reduce((s, x) => s + x, 0);
      const niveis = [0, 0, 0]; for (const x of hunters) niveis[x.nivel]++;
      saida.resultados.push({ modo, n, lod: P.lod, quadros, segundos: r2(soma / 1000), fpsMedio: r2((quadros * 1000) / soma),
        msQuadroMedio: r2(soma / quadros), msQuadroP95: r2(pct(ord, 0.95)), msQuadroP99: r2(pct(ord, 0.99)),
        msCpuMedio: r2(cpu.reduce((s, x) => s + x, 0) / cpu.length), // atualizar + render (envio à GPU), sem a espera do quadro
        msCpuP95: r2(pct(cpu.slice().sort((a, b) => a - b), 0.95)),
        msGpuMedio: gpu.length ? r2(gpu.reduce((s, x) => s + x, 0) / gpu.length) : null, msGpuP95: gpu.length ? r2(pct(ordG, 0.95)) : null, amostrasGpu: gpu.length,
        drawCalls: renderer.info.render.calls, triangulos: renderer.info.render.triangles, hunterPorLod: niveis,
        geometriasGPU: renderer.info.memory.geometries, memoriaJS: performance.memory?.usedJSHeapSize ?? null,
        msMontagemTotal: r2(ms), msMontagemPorHunter: r2(ms / n) });
      for (const x of hunters) { cena.remove(x.grupo); x.niveis.forEach(descartar); x.h.mixer.stopAllAction(); }
    }
    saida.estado = 'pronto';
  } catch (e) {
    saida.estado = 'erro'; saida.erro = String(e?.stack || e);
    throw e;
  } finally {
    renderer.info.autoReset = autoReset;
    limparCache();
  }
  return saida;
}

/** Parâmetros do bench a partir da URL: ?bench=1&ns=1,10&modos=fundido,multi&aquecer=3&medir=10&lod=auto|0|1|2&seed=WH-… */
export function parametrosDaURL(busca = location.search) {
  const q = new URLSearchParams(busca), P = {};
  if (q.get('ns')) P.ns = q.get('ns').split(',').map(Number).filter((x) => x > 0 && x <= 1000);
  if (q.get('modos')) P.modos = q.get('modos').split(',').filter((m) => m === 'fundido' || m === 'multi');
  for (const k of ['aquecer', 'medir']) if (q.get(k)) P[k] = Math.max(0, Number(q.get(k)) || 0);
  if (/^(auto|[012])$/.test(q.get('lod') || '')) P.lod = q.get('lod');
  if (/^WH-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(q.get('seed') || '')) P.seed = q.get('seed');
  return P;
}
