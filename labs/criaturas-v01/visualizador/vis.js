// Visualizador mínimo dos GLBs do laboratório: toca um clipe e, se o clipe trouxer extras.lab {V, W}, desloca a
// criatura no mundo para conferir o deslize dos pés contra a grade. ?glb=<caminho>&clipe=<nome>&vel=0.25&cam=lado
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const $ = id => document.getElementById(id);
const RAIZ = new URL("../../../", location.href).href;
const qs = new URLSearchParams(location.search);
const vista = $("vista"), renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); vista.prepend(renderer.domElement);
const cena = new THREE.Scene(); cena.background = new THREE.Color(0x1b2024);
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 2000), ctl = new OrbitControls(camera, renderer.domElement);
cena.add(new THREE.HemisphereLight(0xdde6ee, 0x3a3326, 1.7));
const sol = new THREE.DirectionalLight(0xfff1d6, 2.2); sol.position.set(6, 12, 8); cena.add(sol);
const chao = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x4b5137, roughness: 1 }));
chao.rotation.x = -Math.PI / 2; cena.add(chao);
const grade = new THREE.GridHelper(400, 400, 0x8a8f70, 0x63684f); grade.position.y = 0.002; cena.add(grade);
const redim = () => { const r = vista.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); };
addEventListener("resize", redim); redim();
let obj, mixer, acao, clips = [], lab = null, alt = 1, helper, rumo = 0, cam = qs.get("cam") ?? "3/4";
const relogio = new THREE.Clock();
async function carregar(caminho) {
  if (obj) { cena.remove(obj); if (helper) cena.remove(helper); }
  const g = await new GLTFLoader().loadAsync(RAIZ + caminho);
  obj = g.scene; cena.add(obj); clips = g.animations; mixer = new THREE.AnimationMixer(obj);
  const caixa = new THREE.Box3().setFromObject(obj); alt = Math.max(0.3, caixa.getSize(new THREE.Vector3()).y);
  helper = new THREE.SkeletonHelper(obj); helper.visible = $("esqueleto").checked; cena.add(helper);
  $("clipe").replaceChildren(...clips.map(c => new Option(`${c.name} · ${c.duration.toFixed(2)} s`, c.name)));
  const ini = qs.get("clipe") ?? clips.find(c => c.name.startsWith("lab_"))?.name ?? clips[0]?.name;
  $("clipe").value = ini; tocar(ini);
  $("info").textContent = `${clips.length} clipes · altura ${alt.toFixed(2)} m`;
}
function tocar(nome) {
  const c = clips.find(x => x.name === nome); if (!c) return;
  mixer.stopAllAction(); acao = mixer.clipAction(c); acao.play();
  lab = c.userData?.lab ?? null; obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); rumo = 0;
}
$("clipe").onchange = e => tocar(e.target.value);
$("esqueleto").onchange = e => helper && (helper.visible = e.target.checked);
for (const [b, n] of [["cam1", "lado"], ["cam2", "frente"], ["cam3", "3/4"]]) $(b).onclick = () => (cam = n);
// GLTFLoader põe extras da animação em clip.userData? Não: só nós/materiais. Lemos o JSON nós mesmos.
const extras = new Map();
async function lerExtras(caminho) {
  const b = await (await fetch(RAIZ + caminho)).arrayBuffer(), d = new DataView(b), n = d.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n)));
  for (const a of j.animations ?? []) if (a.extras?.lab) extras.set(a.name, a.extras.lab);
}
function quadro() {
  const dt = Math.min(0.05, relogio.getDelta()) * +$("vel").value;
  if (mixer) mixer.update(dt);
  const ex = acao && extras.get(acao.getClip().name);
  if (obj && ex && $("desloca").checked) {
    const t = acao.time;
    // mov: {fps, V, W} com V/W escalares ou amostrados por quadro (arranques, paradas, curvas)
    const m = ex.mov ?? {}, k = Math.max(0, Math.floor(t * (m.fps ?? 30)));
    const val = x => (Array.isArray(x) ? x[Math.min(x.length - 1, k)] ?? 0 : x ?? 0), V = val(m.V), W = val(m.W);
    rumo += W * dt; obj.rotation.y = rumo;
    const f = new THREE.Vector3(...(ex.frente ?? [1, 0, 0])).applyAxisAngle(new THREE.Vector3(0, 1, 0), rumo);
    obj.position.add(f.multiplyScalar(V * dt));
    $("hud").textContent = `${acao.getClip().name}  t=${t.toFixed(2)}  V=${V.toFixed(2)} m/s  W=${W.toFixed(2)} rad/s`;
  } else if (acao) $("hud").textContent = `${acao.getClip().name}  t=${acao.time.toFixed(2)}`;
  if (obj) {
    const p = obj.position, d = alt * 2.6;
    const off = { lado: [0, alt * 0.5, d], frente: [d, alt * 0.5, 0], "3/4": [d * 0.7, alt * 0.8, d * 0.8] }[cam];
    camera.position.set(p.x + off[0], off[1], p.z + off[2]); ctl.target.set(p.x, alt * 0.4, p.z); camera.lookAt(ctl.target);
  }
  renderer.render(cena, camera); requestAnimationFrame(quadro);
}
const caminho = qs.get("glb"); $("glb").value = caminho ?? "";
$("glb").onchange = async e => { await lerExtras(e.target.value); await carregar(e.target.value); };
if (qs.get("vel")) $("vel").value = qs.get("vel");
if (caminho) { await lerExtras(caminho); await carregar(caminho); }
quadro();
