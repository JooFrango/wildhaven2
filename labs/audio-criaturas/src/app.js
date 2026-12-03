// Visualizador: animal → animação → tocar com som. Repetição, velocidade, interrupção, acerto/erro,
// manada com troca de LOD e descarga. Modo demonstração roteirizado: ?demo=1 (grava com ?gravar=1).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { clone as cloneSkel } from "three/addons/utils/SkeletonUtils.js";
import { MotorAudio } from "./audio.js";
import { Rastreador } from "./marcadores.js";

const $ = id => document.getElementById(id);
const RAIZ = new URL("../../", location.href).href; // raiz do repositório (GLBs ficam fora do laboratório)
const LOD_DIST = [28, 75];   // mesmas distâncias de troca da Build Real
const RAIO_AUDIO = 160;      // instâncias além disto não retêm a espécie (carga por proximidade)
const CORES = { passo: "#d9c48c", voz: "#e2836a", sopro: "#8fb8de", impacto: "#e05050", estalo: "#c8a0e8", outro: "#7fcf8a" };
const cor = s => s.startsWith("voz_") ? CORES.voz : s.startsWith("passo") ? CORES.passo : CORES[s] ?? CORES.outro;

// ------------------------------------------------------------------ cena
const vista = $("vista");
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); vista.prepend(renderer.domElement);
const cena = new THREE.Scene(); cena.background = new THREE.Color(0x1b2024); cena.fog = new THREE.Fog(0x1b2024, 120, 420);
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 1200);
const controles = new OrbitControls(camera, renderer.domElement); controles.enableDamping = true;
cena.add(new THREE.HemisphereLight(0xdde6ee, 0x3a3326, 1.6));
const sol = new THREE.DirectionalLight(0xfff1d6, 2.2); sol.position.set(6, 12, 8); cena.add(sol);
const chao = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ color: 0x4b5137, roughness: 1 }));
chao.rotation.x = -Math.PI / 2; cena.add(chao);
cena.add(new THREE.GridHelper(400, 80, 0x6b6f55, 0x585c45));
function redimensionar() { const r = vista.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
addEventListener("resize", redimensionar);

// ------------------------------------------------------------------ dados
const indice = await (await fetch("./manifest/indice.json")).json();
const kit = await (await fetch("./manifest/kit.json")).json();
const docs = new Map();
const doc = async id => { if (!docs.has(id)) docs.set(id, await (await fetch(`./manifest/especies/${id}.json`)).json()); return docs.get(id); };
const motor = new MotorAudio(kit, "./"); motor.docs = docs;
const loader = new GLTFLoader();
const modelos = new Map();
const modelo = url => { if (!modelos.has(url)) modelos.set(url, loader.loadAsync(url)); return modelos.get(url); };

// ------------------------------------------------------------------ instâncias
let seq = 0;
const instancias = [];
const estado = { especie: null, clipe: null, lodFixo: 0, pausado: true, repetir: true, vel: 1, acerto: "acerto", solo: "terra", contatos: 0 };

class Instancia {
  constructor(d, pos, lod) { this.id = ++seq; this.doc = d; this.pos = pos; this.lod = lod; this.grupo = new THREE.Group(); this.grupo.position.copy(pos); cena.add(this.grupo); this.rast = new Rastreador(); this.retida = false; this.disparos = []; }
  async montar(lod) {
    const gltf = await modelo(RAIZ + this.doc.modelo.lods[lod]);
    if (this.removida) return;
    const obj = cloneSkel(gltf.scene), mixer = new THREE.AnimationMixer(obj);
    const acoes = new Map(gltf.animations.map(c => [c.name, mixer.clipAction(c)]));
    const antigo = this.obj, t = this.acao?.time ?? 0, nome = this.clipe;
    this.obj = obj; this.mixer = mixer; this.acoes = acoes; this.lod = lod; this.grupo.add(obj);
    if (antigo) this.grupo.remove(antigo);
    if (nome) { this.tocarClipe(nome, 0); this.acao.time = t; this.rast.clipe = nome; this.rast.posicionar(t); } // troca de LOD: mesmo clipe, mesmo tempo, sem redisparo
    return this;
  }
  tocarClipe(nome, fade = 0.25) {
    const nova = this.acoes.get(nome); if (!nova) return;
    nova.reset(); nova.setLoop(estado.repetir ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); nova.clampWhenFinished = true; nova.timeScale = estado.vel;
    nova.enabled = true; nova.setEffectiveWeight(1);
    if (this.acao && this.acao !== nova && fade > 0) { nova.play(); this.acao.crossFadeTo(nova, fade, false); }
    else { this.mixer.stopAllAction(); nova.play(); }
    this.acao = nova; this.clipe = nome; this.rast.clipe = null; // reinício: rastreador começa do zero
  }
  remover() { this.removida = true; cena.remove(this.grupo); if (this.retida) motor.liberar(this.doc); this.retida = false; motor.pararDono(this); this.mixer?.stopAllAction(); }
}

// ------------------------------------------------------------------ interface
for (const origem of ["build-real", "laboratorio"]) {
  const g = document.createElement("optgroup"); g.label = origem === "build-real" ? "Build Real (catálogo de gameplay v04)" : "Só no laboratório (v4, protótipo)";
  for (const e of indice.especies.filter(e => e.origem === origem)) g.append(new Option(`${e.nome} — ${e.clipes} clipes`, e.id));
  $("especie").append(g);
}
const fmt = n => n.toFixed(2).replace(".", ",");
async function escolherEspecie(id, clipe) {
  for (const i of instancias.splice(0)) i.remover();
  const d = await doc(id); estado.especie = d;
  $("lod").replaceChildren(...d.modelo.lods.map((u, i) => new Option(`LOD${i} · ${u.split("/").pop()}`, i)));
  const opts = Object.entries(d.clipes).map(([n, c]) => new Option(`${n} · ${c.classe}${c.marcadores.length ? " (" + c.marcadores.length + ")" : ""}`, n));
  $("clipe").replaceChildren(...opts); $("interromperCom").replaceChildren(...opts.map(o => new Option(o.value, o.value)));
  const p = d.perfil;
  $("perfil").innerHTML = `<b>${d.nome}</b> · ${p.massaKg} kg${p.massaEstimada ? " (estimada)" : ""} · ${p.anatomia}<br>pé <b>${p.pe}</b> · voz <b>${p.voz}</b> · altura ×${fmt(p.taxa)} · ganho ${fmt(p.ganho)}<br>${p.justificativa}<br>LODs com os mesmos clipes: <b>${d.modelo.lodsMesmosClipes ? "sim (áudio compartilhado)" : "NÃO"}</b>`;
  const principal = new Instancia(d, new THREE.Vector3(0, 0, 0), 0); instancias.push(principal);
  await principal.montar(0);
  enquadrar(principal);
  const inicial = clipe ?? (d.clipes.walk ? "walk" : Object.keys(d.clipes)[0]);
  $("clipe").value = inicial; $("interromperCom").value = d.clipes.idle ? "idle" : inicial;
  escolherClipe(inicial);
}
function enquadrar(inst) {
  const caixa = new THREE.Box3().setFromObject(inst.obj), tam = caixa.getSize(new THREE.Vector3()), r = Math.max(tam.x, tam.y, tam.z, 0.3);
  controles.target.set(0, tam.y * 0.45, 0); camera.position.set(r * 1.5, r * 0.9, r * 1.9); controles.update();
}
/** jaTrocou: a interrupção já fez o cross-fade; só atualiza painel e linha do tempo. */
function escolherClipe(nome, jaTrocou = false) {
  estado.clipe = nome; const c = estado.especie.clipes[nome];
  if (!jaTrocou) for (const i of instancias) if (i.acoes) i.tocarClipe(nome, 0);
  $("clipeInfo").innerHTML = `${fmt(c.dur)} s · <b>${c.classe}</b> · ${c.categoria}${c.loop ? " · loop" : ""}${c.nota ? "<br>" + c.nota : ""}`;
  $("marcadores").replaceChildren(...c.marcadores.map((m, k) => { const li = document.createElement("li"); li.id = "m" + k; li.textContent = `${m.t.toFixed(3)} s  ${m.som}${m.tipo ? "/" + m.tipo : ""}${m.contato ? "  [contato]" : ""}${m.ganho ? "  ×" + m.ganho : ""}`; return li; }));
  if (!c.marcadores.length) $("marcadores").innerHTML = `<li>silêncio intencional</li>`;
}
$("especie").onchange = e => escolherEspecie(e.target.value);
$("clipe").onchange = e => escolherClipe(e.target.value);
$("lod").onchange = async e => { estado.lodFixo = +e.target.value; await instancias[0]?.montar(estado.lodFixo); };
$("tocar").onclick = async () => { await motor.ctx.resume(); estado.pausado = false; };
$("pausar").onclick = () => { estado.pausado = true; };
$("repetir").onclick = e => { estado.repetir = !estado.repetir; e.target.setAttribute("aria-pressed", estado.repetir); for (const i of instancias) i.acao?.setLoop(estado.repetir ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); };
$("reiniciar").onclick = () => { for (const i of instancias) if (i.acao) { i.tocarClipe(estado.clipe, 0); i.rast.clipe = null; } };
$("velocidade").oninput = e => { estado.vel = +e.target.value; $("velTxt").textContent = fmt(estado.vel) + "×"; for (const i of instancias) if (i.acao) i.acao.timeScale = estado.vel; };
$("interromper").onclick = () => { const alvo = $("interromperCom").value; for (const i of instancias) i.acoes && i.tocarClipe(alvo, 0.25); estado.clipe = alvo; $("clipe").value = alvo; escolherClipe(alvo, true); };
$("acerto").onchange = e => { estado.acerto = e.target.value; };
$("solo").onchange = e => { estado.solo = e.target.value; };
$("volume").oninput = e => { motor.volume = +e.target.value; };
$("mudo").onclick = e => { const m = e.target.getAttribute("aria-pressed") !== "true"; e.target.setAttribute("aria-pressed", m); motor.master.gain.value = m ? 0 : +$("volume").value; };
$("qtd").oninput = e => { $("qtdTxt").textContent = e.target.value; };
$("manada").onclick = () => manada(+$("qtd").value);
$("aproximar").onclick = () => { estado.vaivem = estado.vaivem ? null : performance.now(); };
$("descarregar").onclick = () => { for (const i of instancias.splice(0)) i.remover(); };
$("linhaTempo").onclick = e => { const i = instancias[0]; if (!i?.acao) return; const r = e.target.getBoundingClientRect(); const t = (e.clientX - r.left) / r.width * i.acao.getClip().duration; i.acao.time = t; for (const x of instancias) { if (x.acao) x.acao.time = t; x.rast.posicionar(t); } };

async function manada(n) {
  const d = estado.especie; const principal = instancias[0];
  for (const i of instancias.splice(1)) i.remover();
  for (let k = 0; k < n; k++) {
    const dist = 6 + k * k * 1.6, ang = k * 2.39996;
    const inst = new Instancia(d, new THREE.Vector3(Math.cos(ang) * dist, 0, Math.sin(ang) * dist), 0); instancias.push(inst);
    await inst.montar(lodPara(inst, null));
    inst.tocarClipe(estado.clipe, 0); inst.acao.time = Math.random() * inst.acao.getClip().duration; // fora de fase, como um grupo real
  }
  controles.target.set(0, 1, 0); camera.position.set(0, 18, 46); controles.update();
  if (principal) { principal.acao.time = 0; principal.rast.posicionar(0); } // recomeça sem redisparar o que ficou para trás
}
function lodPara(inst, atual) {
  const n = inst.doc.modelo.lods.length; if (n < 2) return 0;
  const d = camera.position.distanceTo(inst.grupo.position), h = x => x * 1.15;
  const lod = d < (atual === 0 ? h(LOD_DIST[0]) : LOD_DIST[0]) ? 0 : d < (atual === 1 ? h(LOD_DIST[1]) : LOD_DIST[1]) ? 1 : 2;
  return Math.min(lod, n - 1);
}

// ------------------------------------------------------------------ laço
const relogio = new THREE.Clock();
const vtmp = new THREE.Vector3(), frente = new THREE.Vector3();
const lt = $("linhaTempo"), ltx = lt.getContext("2d");
let flashContato = 0;
function quadro() {
  const dt = Math.min(relogio.getDelta(), 0.1);
  controles.update();
  if (estado.vaivem) { const s = (performance.now() - estado.vaivem) / 1000; const r = 14 + 76 * (0.5 - 0.5 * Math.cos(s * 0.45)); /* 14 → 90 m em ~14 s: cruza as trocas de LOD (28/75 m) */ camera.position.set(0, 4 + r * 0.25, r); controles.target.set(0, 1, 0); }
  camera.getWorldDirection(frente); motor.ouvinte(camera.position, frente, camera.up);
  for (const inst of instancias) {
    if (!inst.acao) continue;
    const d = camera.position.distanceTo(inst.grupo.position);
    // carga por proximidade (com histerese): retém a espécie perto, libera longe
    if (!inst.retida && d < RAIO_AUDIO) { inst.retida = true; motor.reter(inst.doc); }
    else if (inst.retida && d > RAIO_AUDIO * 1.15) { inst.retida = false; motor.liberar(inst.doc); motor.pararDono(inst); }
    if (inst !== instancias[0] && !inst.trocando) { const want = lodPara(inst, inst.lod); if (want !== inst.lod) { inst.trocando = true; inst.montar(want).then(() => { inst.trocando = false; estatisticas.trocasLod++; }); } }
    const avanco = estado.pausado ? 0 : dt * inst.acao.timeScale;
    if (avanco) inst.mixer.update(dt);
    const c = inst.doc.clipes[inst.clipe]; if (!c) continue;
    const fim = !estado.repetir && inst.acao.time >= c.dur - 1e-4;
    for (const m of inst.rast.passo(inst.clipe, inst.acao.time, fim ? 0 : avanco, inst.acao.getClip().duration, estado.repetir, c.marcadores)) {
      let acerto = estado.acerto === "acerto";
      if (m.contato && estado.acerto === "alternar") acerto = estado.contatos++ % 2 === 0;
      if (inst.retida) motor.tocar(inst.doc, m, { pos: inst.grupo.getWorldPosition(vtmp).setY(0.5), ouvinte: camera.position, acerto, solo: estado.solo, dono: inst });
      if (inst === instancias[0]) {
        const k = c.marcadores.indexOf(m); $("m" + k)?.classList.add("tocou"); setTimeout(() => $("m" + k)?.classList.remove("tocou"), 250);
        inst.disparos.push({ t: m.t, quando: performance.now(), m });
        if (m.contato) { flashContato = performance.now(); const el = $("contato"); el.textContent = acerto ? "ACERTO · impacto" : "ERRO · só movimento"; el.style.background = acerto ? "#7a2a22" : "#2c3a46"; el.style.opacity = 1; setTimeout(() => (el.style.opacity = 0), 600); }
      }
    }
  }
  renderer.render(cena, camera);
  desenharLinha();
  if (gravando) compor();
  atualizarStats();
  requestAnimationFrame(quadro);
}
const estatisticas = { trocasLod: 0 };
function desenharLinha() {
  const w = lt.clientWidth * devicePixelRatio, h = lt.clientHeight * devicePixelRatio; if (lt.width !== w) { lt.width = w; lt.height = h; }
  ltx.clearRect(0, 0, w, h); const inst = instancias[0]; if (!inst?.acao || !estado.especie) return;
  const c = estado.especie.clipes[inst.clipe]; const dur = c.dur || 1, X = t => 10 + (w - 20) * t / dur, s = devicePixelRatio;
  ltx.fillStyle = "#2a3035"; ltx.fillRect(10, h * 0.55, w - 20, 4 * s);
  ltx.font = `${11 * s}px system-ui`; ltx.fillStyle = "#9aa3a8";
  for (let t = 0; t <= dur + 1e-6; t += dur > 3 ? 0.5 : 0.1) { ltx.fillRect(X(t), h * 0.55 + 6 * s, 1, 6 * s); if (Math.abs((t * 10) % (dur > 3 ? 10 : 5)) < 1e-6 || dur <= 1.2) ltx.fillText(t.toFixed(1), X(t) - 6 * s, h - 4 * s); }
  const agora = performance.now();
  c.marcadores.forEach((m, k) => {
    const x = X(m.t), aceso = inst.disparos.some(d => d.m === m && agora - d.quando < 220);
    ltx.strokeStyle = ltx.fillStyle = cor(m.som); ltx.lineWidth = (aceso ? 4 : 2) * s;
    ltx.beginPath(); ltx.moveTo(x, h * 0.18 + (k % 3) * 8 * s); ltx.lineTo(x, h * 0.55 + 4 * s); ltx.stroke();
    if (m.contato) { ltx.beginPath(); ltx.arc(x, h * 0.16 + (k % 3) * 8 * s, 5 * s, 0, 7); estado.acerto === "erro" ? ltx.stroke() : ltx.fill(); }
    ltx.fillText(m.som.replace("voz_", "♪") + (m.contato ? "*" : ""), x + 3 * s, h * 0.18 + (k % 3) * 8 * s + 4 * s);
  });
  ltx.fillStyle = "#fff"; ltx.fillRect(X(inst.acao.time % dur) - s, 2, 2 * s, h - 4);
  inst.disparos = inst.disparos.filter(d => agora - d.quando < 400);
}
function atualizarStats() {
  if ((atualizarStats.n = (atualizarStats.n ?? 0) + 1) % 15) return;
  const lods = [0, 0, 0]; for (const i of instancias) lods[i.lod]++;
  $("stats").textContent = `instâncias ${instancias.length} · LOD0/1/2 ${lods.join("/")} · trocas LOD ${estatisticas.trocasLod}
vozes ativas ${motor.vozes.length} · buffers ${motor.carregados()} · espécies retidas ${motor.refs.size}
tocados ${motor.stats.tocados} · cortes distância ${motor.stats.cortadosDistancia} · limite ${motor.stats.cortadosLimite}
liberados ${motor.stats.buffersLiberados} · áudio ${motor.ctx.state}`;
}

// ------------------------------------------------------------------ gravação (WebM com som) e demonstração
let gravando = null; const comp = document.createElement("canvas"), cx = comp.getContext("2d");
function compor() {
  const W = 1280, H = 720; if (comp.width !== W) { comp.width = W; comp.height = H; }
  cx.drawImage(renderer.domElement, 0, 0, W, H - 110);
  cx.fillStyle = "#1d2226"; cx.fillRect(0, H - 110, W, 110); cx.drawImage(lt, 0, H - 104, W, 96);
  cx.fillStyle = "#000a"; cx.fillRect(12, 10, Math.min(W - 24, 18 + cx.measureText($("legenda").textContent).width * 1.6), 34);
  cx.font = "20px system-ui"; cx.fillStyle = "#e6e2d6"; cx.fillText($("legenda").textContent, 22, 34);
  if (performance.now() - flashContato < 600) { cx.font = "bold 24px system-ui"; cx.fillStyle = $("contato").textContent.startsWith("ACERTO") ? "#ff8a7a" : "#9cc8ea"; cx.fillText($("contato").textContent, W - 320, 36); }
}
function iniciarGravacao() {
  compor();
  const fluxo = new MediaStream([...comp.captureStream(30).getVideoTracks(), ...motor.gravacao.stream.getAudioTracks()]);
  const partes = []; const rec = new MediaRecorder(fluxo, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm", videoBitsPerSecond: 2_500_000 });
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  gravando = rec; rec.start(1000);
  return () => new Promise(ok => { rec.onstop = () => ok(new Blob(partes, { type: "video/webm" })); rec.stop(); gravando = null; });
}
async function salvar(blob, nome) {
  // servidor local do laboratório aceita PUT só em demo/*.webm; sem ele, oferece download
  const r = await fetch(`./demo/${nome}`, { method: "PUT", body: blob }).catch(() => null);
  if (r?.ok) return `demo/${nome}`;
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: nome }); a.click(); return "download";
}
$("gravar").onclick = async e => {
  await motor.ctx.resume();
  if (!gravando) { e.target.textContent = "⏹ Parar e salvar"; estado.parar = iniciarGravacao(); return; }
  e.target.textContent = "⏺ Gravar demo"; const b = await estado.parar(); $("legenda").textContent = "gravação salva em " + await salvar(b, `gravacao-${Date.now()}.webm`);
};

const espera = s => new Promise(r => setTimeout(r, s * 1000));
async function passoDemo(txt, fn, seg) { $("legenda").textContent = txt; window.__demo = txt; await fn?.(); await espera(seg); }
async function demonstracao(gravar) {
  await motor.ctx.resume(); estado.pausado = false;
  const vol = motor.volume; motor.volume = 1.6; // demo: +4 dB para ouvir em alto-falante comum; proporção entre sons não muda
  const t0 = performance.now(), fim = gravar ? iniciarGravacao() : null;
  const clip = (n, v = 1) => { $("clipe").value = n; escolherClipe(n); estado.vel = v; $("velocidade").value = v; $("velTxt").textContent = fmt(v) + "×"; for (const i of instancias) if (i.acao) i.acao.timeScale = v; };
  await escolherEspecie("varrisco", "walk");
  await passoDemo("Varrisco · walk em loop: uma passada por toque de pé, sem duplicar na emenda", () => clip("walk"), 4);
  await passoDemo("Varrisco · walk a 1,7×: os marcadores acompanham a velocidade", () => clip("walk", 1.7), 3);
  await passoDemo("Varrisco · run em areia", () => { clip("run"); estado.solo = "areia"; }, 2.5);
  estado.solo = "terra";
  await passoDemo("Varrisco · bite com ACERTO: movimento + mandíbula + impacto", () => { estado.acerto = "acerto"; clip("bite"); }, 3);
  await passoDemo("Varrisco · bite com ERRO: a mandíbula fecha, sem impacto", () => { estado.acerto = "erro"; clip("bite"); }, 3);
  await passoDemo("Varrisco · claw_slash alternando acerto e erro", () => { estado.acerto = "alternar"; clip("claw_slash"); }, 4);
  estado.acerto = "acerto";
  await passoDemo("Varrisco · pounce interrompido aos 0,5 s por idle: o resto do bote não toca", async () => { clip("pounce"); await espera(0.5); const i = instancias[0]; i.tocarClipe("idle", 0.25); escolherClipe("idle", true); }, 2.5);
  await passoDemo("Varrisco · roar: voz própria, a mais alta do kit", () => clip("roar"), 2.8);
  await passoDemo("Varrisco · idle e alert: silêncio intencional", () => clip("alert"), 2);
  await escolherEspecie("torvalho", "walk");
  await passoDemo("Torvalho · manada de 10 com câmera indo e voltando: LOD troca e a passada segue", async () => { clip("walk"); await manada(10); estado.vaivem = performance.now(); }, 14);
  estado.vaivem = null;
  await passoDemo("Descarregar: instâncias removidas, buffers de áudio liberados", () => { for (const i of instancias.splice(0)) i.remover(); }, 2);
  if (fim) { const b = await fim(); window.__demoSegundos = (performance.now() - t0) / 1000; window.__demoSalvo = await salvar(b, "demo-audio-criaturas-v01.webm"); }
  motor.volume = vol;
  $("legenda").textContent = "demonstração concluída"; window.__demoFim = true;
}

redimensionar(); quadro();
const q = new URLSearchParams(location.search);
await escolherEspecie(q.get("especie") ?? "varrisco", q.get("clipe") ?? undefined);
$("especie").value = estado.especie.id;
$("legenda").textContent = "Escolha animal e animação; ▶ Tocar com som (o navegador exige um clique antes do áudio).";
if (q.has("demo")) { $("legenda").textContent = "Clique em qualquer lugar para iniciar a demonstração"; addEventListener("pointerdown", () => demonstracao(q.has("gravar")), { once: true }); }
window.__lab = { motor, instancias, estado, demonstracao, camera, controles, escolherEspecie, escolherClipe, manada }; // ganchos para conferência e testes no navegador
