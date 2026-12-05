// F8 (avaliação artística global): gera N Hunters pelo gerador procedural real (gerarLote + catálogo real), monta cada um
// pelo caminho do visualizador (remontar, com decalques) numa GPU real (ANGLE D3D11) e compõe lâminas de contato em renders/f8/.
// Uso (da raiz do laboratório):
//   node testes/ui/f8-galeria.mjs                      -> lâminas 4×25 + renders/f8/identidades.json
//   node testes/ui/f8-galeria.mjs 3,17,22,40,55,61,78,90 -> vistas próximas desses índices (0-based) em renders/f8/proximas-*.png
// env: F8_SEED (padrão WH-F8-0001), F8_N (padrão 100). Porta 8738, depuração 9353.
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = new URL('../../', import.meta.url);
const SAIDA = new URL('renders/f8/', RAIZ);
const PORTA = 8738, DEPURACAO = 9353, BASE = `http://127.0.0.1:${PORTA}/hunter-customization-v01/index.html`;
const SEED = process.env.F8_SEED || 'WH-F8-0001', N = Number(process.env.F8_N || 100);
const escolha = process.argv[2]?.split(',').map(Number);
const nav = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const servidor = spawn(process.execPath, [fileURLToPath(new URL('testes/montagem/servir.mjs', RAIZ)), String(PORTA)], { stdio: 'ignore' });
const perfil = await mkdtemp(join(tmpdir(), 'wh-f8-'));
const chrome = spawn(nav, ['--headless=new', `--remote-debugging-port=${DEPURACAO}`, `--user-data-dir=${perfil}`, '--window-size=1800,1100',
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const excecoes = [];
try {
  let alvo;
  for (let i = 0; i < 50 && !alvo; i++) { await espera(200); alvo = await fetch(`http://127.0.0.1:${DEPURACAO}/json/list`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') excecoes.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  });
  const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const avaliar = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  await mkdir(SAIDA, { recursive: true });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1800, height: 1100, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: BASE });
  for (let i = 0; i < 600 && !(await avaliar('globalThis.__lab?.pronto === true').catch(() => false)); i++) await espera(200);
  const gpu = await avaliar(`(() => { const gl = __lab.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })()`);
  if (/swiftshader/i.test(gpu)) throw new Error(`GPU por software (${gpu})`);

  // funções da página: foto(cam, w, h) desenha a cena no canto do canvas e copia (mesma tarefa, sem preserveDrawingBuffer)
  await avaliar(`(async () => {
    const THREE = await import('three'), G = await import('./src/procedural/gerador.js'), E = await import('./src/ui/estado.js'), M = await import('./src/montagem/montador.js');
    const L = __lab, r = L.renderer;
    const foto = (cam, w, h) => { const pr = r.getPixelRatio(), H = r.domElement.height;
      r.setScissorTest(true); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(L.cena, cam);
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(r.domElement, 0, H - h * pr, w * pr, h * pr, 0, 0, w, h); return c; };
    const camera = (fov, w, h, pos, alvo) => { const c = new THREE.PerspectiveCamera(fov, w / h, 0.05, 200); c.position.set(...pos); c.lookAt(...alvo); c.updateMatrixWorld(); return c; };
    const cabeca = () => { L.atual.mesh.updateMatrixWorld(true); return L.atual.mesh.skeleton.getBoneByName('Head').getWorldPosition(new THREE.Vector3()); };
    // câmera de jogo do app (vista 'jogo': [0,9,9] -> alvo y 0.9, fov 32 numa tela de 768 px): recorte em escala nativa
    const jogo = (w, h) => camera(2 * Math.atan(Math.tan(16 * Math.PI / 180) * h / 768) * 180 / Math.PI, w, h, [0, 9, 9], [0, 0.9, 0]);
    const pose = (clipe, t) => { const h = L.atual; h.mixer.stopAllAction(); const c = L.R.clipes.find((x) => x.name === clipe); if (c) { const a = h.mixer.clipAction(c).play(); a.time = t; } M.atualizar(h, 0); };
    globalThis.__f8 = { THREE, G, E, M, foto, camera, cabeca, jogo, pose,
      ids: G.gerarLote(${N}, '${SEED}', L.R.catalogo),
      async abrir(i) { E.substituir(L.estado, this.ids[i]); await L.remontar(); const h = L.atual;
        return { i, seed: this.ids[i].seed, validacao: E.validar(this.ids[i], L.R.catalogo), pendentes: h.pendentes, foraDoAtlas: h.foraDoAtlas, pecas: h.pecas }; } };
    L.luz('neutra');
  })()`);
  const ids = await avaliar('__f8.ids');
  const resumo = (x) => { const n = x.natural, c = x.cosmetico; return `${n.sexo[0]} ${n.idade}a ${n.corpo.tipo} ${n.altura_m}m · ${n.pele.tom}/${n.pele.subtom}`; };

  if (!escolha) {
    const montagem = [];
    for (let lam = 0; lam < Math.ceil(N / 25); lam++) {
      const info = await avaliar(`(async () => {
        const F = __f8, L = __lab, TW = 380, TH = 362, COLS = 5, CAB = 44, info = [];
        const folha = Object.assign(document.createElement('canvas'), { width: TW * COLS, height: CAB + TH * 5 }), g = folha.getContext('2d');
        g.fillStyle = '#202326'; g.fillRect(0, 0, folha.width, folha.height);
        g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText('F8 · lote ${SEED} · Hunters ' + (${lam} * 25 + 1) + '–' + Math.min(${N}, ${lam} * 25 + 25) + ' de ${N} · 3/4 andando (Walking t=0,5, luz neutra) · rosto (pose neutra, luz dia) · câmera de jogo em escala nativa', 10, 29);
        for (let k = 0; k < 25 && ${lam} * 25 + k < F.ids.length; k++) {
          const i = ${lam} * 25 + k, x = (k % COLS) * TW, y = CAB + Math.floor(k / COLS) * TH;
          info.push(await F.abrir(i)); F.pose('Walking', 0.5);
          L.luz('neutra');
          const corpo = F.foto(F.camera(26, 200, 330, [1.9, 1.25, 4.0], [0, 0.9, 0]), 200, 330);
          L.luz('dia'); F.pose('', 0); const p = F.cabeca(); p.y += 0.1;
          const rosto = F.foto(F.camera(24, 170, 150, [p.x + 0.4, p.y + 0.03, p.z + 1.05], [p.x, p.y, p.z]), 170, 150);
          F.pose('Walking', 0.5);
          const jogo = F.foto(F.jogo(170, 178), 170, 178);
          L.luz('neutra');
          g.drawImage(corpo, x + 4, y + 2); g.drawImage(rosto, x + 206, y + 2); g.drawImage(jogo, x + 206, y + 154);
          g.strokeStyle = '#555'; g.strokeRect(x + 0.5, y + 0.5, TW - 1, TH - 1);
          const id = F.ids[i], n = id.natural;
          g.fillStyle = '#ffd24a'; g.font = 'bold 15px monospace'; g.fillText('#' + String(i + 1).padStart(3, '0') + ' ' + id.seed, x + 6, y + 352);
          g.fillStyle = '#ddd'; g.font = '12px monospace';
          g.fillText(n.sexo[0] + ' ' + n.idade + 'a ' + n.corpo.tipo, x + 210, y + 344);
          g.fillText(n.pele.tom, x + 210, y + 357);
        }
        __f8.folha = folha.toDataURL('image/png');
        return info;
      })()`);
      const nome = `lamina-${String(lam + 1).padStart(2, '0')}.png`;
      await writeFile(new URL(nome, SAIDA), Buffer.from((await avaliar('__f8.folha')).split(',')[1], 'base64'));
      montagem.push(...info);
      console.log(nome, info.length);
    }
    await writeFile(new URL('identidades.json', SAIDA), JSON.stringify({ seedLote: SEED, n: N, gerador: 'src/procedural/gerador.js gerarLote', catalogo: await avaliar('__lab.R.indice'), gpu,
      hunters: ids.map((x, i) => ({ indice: i + 1, resumo: resumo(x), montagem: montagem[i], identidade: x })) }, null, 1) + '\n');
  } else {
    // vistas próximas: corpo de frente e costas em andar, rosto grande, câmera de jogo nativa, lado a lado
    await avaliar(`(async () => {
      const F = __f8, L = __lab, esc = ${JSON.stringify(escolha)}, TW = 330, TH = 760, CAB = 44;
      const folhas = {};
      for (const tipo of ['corpo', 'rosto']) {
        const folha = Object.assign(document.createElement('canvas'), { width: TW * esc.length, height: CAB + (tipo === 'corpo' ? TH : 380) }), g = folha.getContext('2d');
        g.fillStyle = '#202326'; g.fillRect(0, 0, folha.width, folha.height);
        g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif';
        g.fillText('F8 · lote ${SEED} · ' + (tipo === 'corpo' ? 'frente/costas andando (Walking t=0,5, luz dia) + câmera de jogo nativa ×2' : 'close de rosto (pose neutra, luz dia e entardecer)'), 10, 29);
        for (const [k, i] of esc.entries()) {
          await F.abrir(i); const x = k * TW, id = F.ids[i], n = id.natural;
          if (tipo === 'corpo') {
            L.luz('dia'); F.pose('Walking', 0.5);
            g.drawImage(F.foto(F.camera(24, 320, 440, [0, 1.0, 4.6], [0, 0.92, 0]), 320, 440), x + 5, CAB);
            g.drawImage(F.foto(F.camera(24, 158, 220, [0, 1.0, -4.6], [0, 0.92, 0]), 158, 220), x + 5, CAB + 444);
            const j = F.foto(F.jogo(80, 110), 80, 110); g.imageSmoothingEnabled = false; g.drawImage(j, x + 166, CAB + 444, 160, 220); g.imageSmoothingEnabled = true;
          } else {
            F.pose('', 0); const p = F.cabeca(); p.y += 0.1;
            L.luz('dia'); g.drawImage(F.foto(F.camera(22, 320, 300, [p.x + 0.15, p.y + 0.02, p.z + 1.25], [p.x, p.y, p.z]), 320, 300), x + 5, CAB);
            L.luz('entardecer'); g.drawImage(F.foto(F.camera(22, 106, 70, [p.x + 0.5, p.y + 0.05, p.z + 0.7], [p.x, p.y, p.z]), 106, 70), x + 5, CAB + 302);
            L.luz('dia'); g.drawImage(F.foto(F.camera(22, 106, 70, [p.x - 0.8, p.y + 0.02, p.z + 0.05], [p.x, p.y, p.z]), 106, 70), x + 113, CAB + 302);
          }
          g.fillStyle = '#ffd24a'; g.font = 'bold 15px monospace'; g.fillText('#' + String(i + 1).padStart(3, '0') + ' ' + id.seed, x + 8, folha.height - 18);
          g.fillStyle = '#ddd'; g.font = '12px monospace'; g.fillText(n.sexo[0] + ' ' + n.idade + 'a ' + n.corpo.tipo + ' ' + n.pele.tom, x + 8, folha.height - 4);
        }
        L.luz('neutra'); folhas[tipo] = folha.toDataURL('image/png');
      }
      __f8.folhas = folhas;
    })()`);
    const f = await avaliar('__f8.folhas');
    for (const [k, v] of Object.entries(f)) await writeFile(new URL(`proximas-${k}${process.env.F8_SUFIXO || ""}.png`, SAIDA), Buffer.from(v.split(',')[1], 'base64'));
    console.log('proximas-corpo.png, proximas-rosto.png', escolha);
  }
  console.log('GPU', gpu, 'exceções', excecoes.length, excecoes.slice(0, 3));
  ws.close();
} finally {
  chrome.kill(); servidor.kill();
}
