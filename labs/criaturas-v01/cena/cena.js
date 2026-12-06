// Cena de teste do laboratório de criaturas nos setores R1 reais (sessão "mapas", só leitura, SHA conferido no navegador).
// Multidão por bioma, encontros simultâneos resolvidos por encontros/resolver.mjs (espelho do crate encontros-rs),
// marcas de garra que seguem a pele (espaço de pose de ligação), sangue instanciado com poças, LOD + corte de animação,
// som sincronizado (MotorAudio do laboratório de áudio) e métricas em window.__metricas.
// Parâmetros: ?setor=savana&fonte=lab|base&n=24&enc=4&efeitos=1&audio=1&vel=1&semente=1&raio=40&centro=x,z
//             &especies=a,b&cam=alto|chao|perto&fundir=1&cobertura=1&bench=1&repetir=auto|<s>&gravar=<nome>&dur=20
// cobertura=1: os encontros percorrem em fila todos os ataques (espécie × contexto) do setor; a 1ª volta é toda de
// acerto (contato com som), as seguintes alternam erro, esquiva, fuga e interrupção.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { clone as clonarEsqueleto } from "three/addons/utils/SkeletonUtils.js";
import { MotorAudio } from "../../audio-criaturas/src/audio.js";
import { resolver, cenarios, XorShift32 } from "../encontros/resolver.mjs";
import { fundir } from "./fundir.js";
import { caixaDoCorpo, bordaFrontal, separar } from "./colisao.mjs";

const $ = id => document.getElementById(id);
const RAIZ = new URL("../../../", location.href).href;
const qs = new URLSearchParams(location.search);
const P = {
  setor: qs.get("setor") ?? "savana", fonte: qs.get("fonte") ?? "lab", n: +(qs.get("n") ?? 24), enc: +(qs.get("enc") ?? 4),
  efeitos: qs.get("efeitos") !== "0", audio: qs.get("audio") !== "0", vel: +(qs.get("vel") ?? 1), semente: +(qs.get("semente") ?? 1),
  raio: +(qs.get("raio") ?? 40), centro: qs.get("centro")?.split(",").map(Number), especies: qs.get("especies")?.split(","),
  cam: qs.get("cam") ?? "alto", fundir: qs.get("fundir") !== "0", cobertura: qs.get("cobertura") !== "0", mistura: qs.get("mistura") === "1", bench: qs.get("bench"), gravar: qs.get("gravar"), dur: +(qs.get("dur") ?? 20),
  // luta-piloto: ?luta=arumbar,sirocauro&semente=7&caixas=1&replay=acerto|erroContra&varrer=1-40
  luta: qs.get("luta")?.split(","), caixas: qs.get("caixas") === "1", replay: qs.get("replay"), varrer: qs.get("varrer"),
};
if (P.luta) Object.assign(P, { especies: P.luta, n: 0, enc: 0, fundir: true, cam: qs.get("cam") ?? "luta" });
const rng = new XorShift32(P.semente || 1), rnd = () => rng.nextF64(), escolher = l => l[Math.floor(rnd() * l.length)];
const SOLO = { savana: "terra", planicies: "terra", temperada: "terra", cordilheira: "terra", caverna: "terra", deserto: "areia", megadunas: "areia", bosque: "vegetacao", vertical: "vegetacao", aguas: "agua", manguezal: "agua" }[P.setor] ?? "terra";
const estado = { criaturas: true, encontros: P.fonte === "lab", efeitos: P.efeitos, audio: P.audio };
const M = window.__metricas = { parametros: P, maquina: {}, mapa: null, cena: {}, carga: {}, fases: [], verificacao: { encontros: [] }, faltando: [], pronto: false };

// ---------- máquina ----------
{
  const gl = document.createElement("canvas").getContext("webgl2"), dbg = gl?.getExtension("WEBGL_debug_renderer_info");
  M.maquina = { ua: navigator.userAgent, nucleos: navigator.hardwareConcurrency, memoriaGB: navigator.deviceMemory ?? null,
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null, tela: [screen.width, screen.height, devicePixelRatio] };
}

// ---------- renderizador ----------
const vista = $("vista"), renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(1); vista.prepend(renderer.domElement); renderer.info.autoReset = true;
const cena = new THREE.Scene(); cena.background = new THREE.Color(0x9fb4c4); cena.fog = new THREE.Fog(0x9fb4c4, 300, 2500);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 6000), ctl = new OrbitControls(camera, renderer.domElement);
cena.add(new THREE.HemisphereLight(0xdde6ee, 0x4a4030, 1.6));
const sol = new THREE.DirectionalLight(0xfff1d6, 2.4); sol.position.set(300, 600, 200); cena.add(sol);
const redim = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener("resize", redim); redim();
const loader = new GLTFLoader();
const hud = t => ($("hud").textContent = t);

// ---------- mapa real + grade de altura ----------
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const indice = await (await fetch("indice.json", { cache: "no-store" })).json();
const infoMapa = indice.mapas.find(m => m.bioma === P.setor);
if (!infoMapa) throw new Error("setor sem mapa R1: " + P.setor);
hud(`baixando ${infoMapa.url} (${(infoMapa.bytes / 1e6).toFixed(0)} MB)…`);
let t0 = performance.now();
const bufMapa = await (await fetch(infoMapa.url)).arrayBuffer();
const shaMapa = hex(await crypto.subtle.digest("SHA-256", bufMapa));
M.mapa = { bioma: P.setor, url: infoMapa.url, bytes: bufMapa.byteLength, sha256: shaMapa, esperado: infoMapa.sha256, confere: shaMapa === infoMapa.sha256 };
if (!M.mapa.confere) { hud("SHA do mapa NÃO confere — cena interrompida"); throw new Error("SHA do mapa não confere"); }
const gMapa = await loader.parseAsync(bufMapa, "");
cena.add(gMapa.scene); gMapa.scene.updateMatrixWorld(true);
M.carga.mapa_ms = Math.round(performance.now() - t0);

const terreno = []; gMapa.scene.traverse(o => o.isMesh && /terreno/i.test(o.name + " " + (o.parent?.name ?? "")) && terreno.push(o));
const malhasChao = terreno.length ? terreno : (() => { const l = []; gMapa.scene.traverse(o => o.isMesh && l.push(o)); return l; })();
const modoChao = P.setor === "caverna" ? "min" : "max"; // caverna: o chão é a superfície mais baixa (o teto também é malha)
let centro;
if (P.centro) centro = new THREE.Vector3(P.centro[0], 0, P.centro[1]);
else { // ladrilho de terreno mais próximo do centro do conjunto
  const caixa = new THREE.Box3(); malhasChao.forEach(m => caixa.expandByObject(m));
  const c = caixa.getCenter(new THREE.Vector3());
  const melhor = malhasChao.map(m => new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3())).sort((a, b) => a.distanceToSquared(c) - b.distanceToSquared(c))[0];
  centro = new THREE.Vector3(melhor.x, 0, melhor.z);
}
const R = P.raio, RES = 0.5, N = Math.ceil((2 * R) / RES) + 1, x0 = centro.x - R, z0 = centro.z - R;
const alturas = new Float32Array(N * N).fill(NaN);
{
  t0 = performance.now();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of malhasChao) {
    const caixa = new THREE.Box3().setFromObject(m);
    if (caixa.max.x < x0 || caixa.min.x > x0 + 2 * R || caixa.max.z < z0 || caixa.min.z > z0 + 2 * R) continue;
    const pos = m.geometry.attributes.position, idx = m.geometry.index, nt = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < nt; t++) {
      const i0 = idx ? idx.getX(3 * t) : 3 * t, i1 = idx ? idx.getX(3 * t + 1) : 3 * t + 1, i2 = idx ? idx.getX(3 * t + 2) : 3 * t + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, i1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, i2).applyMatrix4(m.matrixWorld);
      const gx0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - x0) / RES)), gx1 = Math.min(N - 1, Math.floor((Math.max(a.x, b.x, c.x) - x0) / RES));
      const gz0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - z0) / RES)), gz1 = Math.min(N - 1, Math.floor((Math.max(a.z, b.z, c.z) - z0) / RES));
      if (gx0 > gx1 || gz0 > gz1) continue;
      const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(det) < 1e-9) continue;
      for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
        const px = x0 + gx * RES, pz = z0 + gz * RES;
        const l1 = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / det, l2 = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / det, l3 = 1 - l1 - l2;
        if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
        const y = l1 * a.y + l2 * b.y + l3 * c.y, k = gz * N + gx, h = alturas[k];
        if (Number.isNaN(h) || (modoChao === "max" ? y > h : y < h)) alturas[k] = y;
      }
    }
  }
  let soma = 0, n = 0; for (const h of alturas) if (!Number.isNaN(h)) { soma += h; n++; }
  M.cena.coberturaGrade = +(n / alturas.length).toFixed(3);
  const media = n ? soma / n : 0; for (let k = 0; k < alturas.length; k++) if (Number.isNaN(alturas[k])) alturas[k] = media;
  M.carga.grade_ms = Math.round(performance.now() - t0);
}
const alturaEm = (x, z) => {
  const fx = Math.min(N - 1.001, Math.max(0, (x - x0) / RES)), fz = Math.min(N - 1.001, Math.max(0, (z - z0) / RES));
  const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, k = iz * N + ix;
  return (alturas[k] * (1 - u) + alturas[k + 1] * u) * (1 - v) + (alturas[k + N] * (1 - u) + alturas[k + N + 1] * u) * v;
};
const normalEm = (x, z, alvo = new THREE.Vector3()) => alvo.set(alturaEm(x - 0.5, z) - alturaEm(x + 0.5, z), 1, alturaEm(x, z - 0.5) - alturaEm(x, z + 0.5)).normalize();
centro.y = alturaEm(centro.x, centro.z);
M.cena = { ...M.cena, setor: P.setor, centro: [+centro.x.toFixed(1), +centro.y.toFixed(1), +centro.z.toFixed(1)], raio: R, malhasTerreno: terreno.length, modoChao, solo: SOLO };

// ---------- recursos das espécies ----------
const docsSom = new Map();
let motor = null;
const cacheGLB = new Map();
function lerGLB(url, especie) {
  if (!cacheGLB.has(url)) cacheGLB.set(url, (async () => {
    const b = await (await fetch(RAIZ + url)).arrayBuffer();
    const n = new DataView(b).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n)));
    const ex = new Map(); for (const a of j.animations ?? []) if (a.extras?.lab) ex.set(a.name, a.extras.lab);
    const g = await loader.parseAsync(b, RAIZ + url.replace(/[^/]*$/, ""));
    const orientacao = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...especie.cima), THREE.Object3D.DEFAULT_UP);
    const caixa = new THREE.Box3(), ponto = new THREE.Vector3(), xs = [], zs = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse(m => {
      if (!m.isMesh) return;
      const n = m.geometry.attributes.position.count, passo = Math.max(1, Math.floor(n / 2400));
      for (let i = 0; i < n; i += passo) {
        m.getVertexPosition(i, ponto).applyMatrix4(m.matrixWorld).applyQuaternion(orientacao);
        caixa.expandByPoint(ponto); xs.push(ponto.x); zs.push(ponto.z);
      }
    });
    const frente = new THREE.Vector3(...especie.frente).applyQuaternion(orientacao);
    const tam = caixa.getSize(new THREE.Vector3()), corpo = caixaDoCorpo(xs, zs, frente);
    if (P.fundir) (M.carga.fusao ??= {})[url.split("/").pop()] = fundir(g.scene, g.animations);
    return { g, ex, corpo, orientacao, frente: especie.frente, chao: caixa.min.y, alt: Math.max(0.15, tam.y), comp: Math.max(tam.x, tam.z, 0.2), bytes: b.byteLength, clipes: new Map(g.animations.map(c => [c.name, c])) };
  })());
  return cacheGLB.get(url);
}
const urlsDe = (id, variante) => { const v = indice.especies[id].variantes[variante]; return (P.fonte === "base" ? v.base : v.lab).filter(Boolean); };

// ---------- marcas de garra: seguem a pele porque são calculadas na posição de pose de ligação do vértice ----------
const MAX_MARCAS = 6;
function prepararMarcas(objetos) {
  const u = { uMC: { value: Array.from({ length: MAX_MARCAS }, () => new THREE.Vector4()) }, uMD: { value: Array.from({ length: MAX_MARCAS }, () => new THREE.Vector4()) }, uMN: { value: Array.from({ length: MAX_MARCAS }, () => new THREE.Vector4()) }, prox: 0 };
  for (const o of objetos) o.traverse(m => {
    if (!m.isSkinnedMesh && !m.isMesh) return;
    const muda = mat => {
      const c = mat.clone();
      c.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uMC: u.uMC, uMD: u.uMD, uMN: u.uMN });
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBind;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBind = position;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBind;\nuniform vec4 uMC[${MAX_MARCAS}];\nuniform vec4 uMD[${MAX_MARCAS}];\nuniform vec4 uMN[${MAX_MARCAS}];`)
          .replace("#include <color_fragment>", `#include <color_fragment>
  for (int i = 0; i < ${MAX_MARCAS}; i++) {
    vec4 c = uMC[i]; if (c.w <= 0.0) continue;
    vec3 d = vBind - c.xyz, dir = uMD[i].xyz, n = uMN[i].xyz; float w = uMN[i].w, sp = uMD[i].w;
    float al = dot(d, dir), dn = dot(d, n), s = dot(d, normalize(cross(n, dir)));
    float k = clamp(floor(s / sp + 0.5), -1.0, 1.0), off = abs(s - k * sp - al * 0.12 * k), taper = 1.0 - abs(al) / c.w;
    float m = step(abs(dn), c.w * 0.6) * step(0.0, taper) * (1.0 - smoothstep(w * taper * 0.5, w * taper + 1e-5, off));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.025, 0.025), m * 0.9);
  }`);
      };
      c.customProgramCacheKey = () => "wh-marcas-v01";
      return c;
    };
    m.material = Array.isArray(m.material) ? m.material.map(muda) : muda(m.material);
  });
  return u;
}

// vértice (pose atual) mais próximo do ponto de contato; a marca vive na pose de ligação desse vértice.
// escala (opcional): tamanho da marca em metros (a luta usa o tamanho da arma); sem ela, uma fração da malha.
function marcarEm(quem, alvoP, escala) {
  const malha = []; quem.lods[quem.lod].traverse(o => o.isSkinnedMesh && malha.push(o)); if (!malha.length || !quem.marcas) return null;
  let melhor = null, dmin = Infinity; const v = new THREE.Vector3();
  for (const m of malha) {
    const n = m.geometry.attributes.position.count, passo = Math.max(1, Math.floor(n / 600));
    for (let i = 0; i < n; i += passo) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); const d = v.distanceToSquared(alvoP); if (d < dmin) { dmin = d; melhor = [m, i]; } }
  }
  const [m, i] = melhor, g = m.geometry, c = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i), nrm = g.attributes.normal ? new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i).normalize() : new THREE.Vector3(0, 1, 0);
  g.computeBoundingSphere(); const raio = escala ? escala / 0.14 : g.boundingSphere.radius;
  const aleat = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), dir = aleat.cross(nrm).normalize();
  const u = quem.marcas, k = u.prox; u.prox = (k + 1) % MAX_MARCAS;
  u.uMC.value[k].set(c.x, c.y, c.z, raio * 0.14); u.uMD.value[k].set(dir.x, dir.y, dir.z, raio * 0.035); u.uMN.value[k].set(nrm.x, nrm.y, nrm.z, raio * 0.009);
  return { vertice: i, malha: m.name, raioMalha: +raio.toFixed(3), distancia: +Math.sqrt(dmin).toFixed(3) };
}

// ---------- sangue instanciado + poças ----------
class Sangue {
  constructor(max = 384, maxPocas = 96) {
    this.max = max; this.maxPocas = maxPocas; this.prox = 0; this.proxPoca = 0;
    this.gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x6a0b0b }), max);
    this.pocas = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3e0505, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), maxPocas);
    for (const im of [this.gotas, this.pocas]) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(im); }
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.vida = new Float32Array(max); this.tam = new Float32Array(max);
    this.pc = new Float32Array(maxPocas * 3); this.pr = new Float32Array(maxPocas); this.pIdade = new Float32Array(maxPocas).fill(1e9); this.pq = Array.from({ length: maxPocas }, () => new THREE.Quaternion());
    const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < max; i++) this.gotas.setMatrixAt(i, zero); for (let i = 0; i < maxPocas; i++) this.pocas.setMatrixAt(i, zero);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.x = new THREE.Vector3(); this.nrm = new THREE.Vector3(); this.cima = new THREE.Vector3(0, 1, 0);
    this.ativos = 0; this.jorros = 0; this.pocasCriadas = 0;
  }
  jorrar(p, dir, n, escala) {
    this.jorros++;
    for (let k = 0; k < n; k++) {
      const i = this.prox; this.prox = (this.prox + 1) % this.max;
      this.p.set([p.x, p.y, p.z], 3 * i);
      const sp = (0.6 + rnd() * 1.6) * Math.sqrt(escala);
      this.v.set([dir.x * sp + (rnd() - 0.5) * 1.2 * Math.sqrt(escala), 0.8 + rnd() * 1.8 * Math.sqrt(escala), dir.z * sp + (rnd() - 0.5) * 1.2 * Math.sqrt(escala)], 3 * i);
      this.vida[i] = 3; this.tam[i] = (0.018 + rnd() * 0.03) * Math.min(3, Math.max(0.4, escala));
    }
  }
  poca(x, z, r) {
    for (let j = 0; j < this.maxPocas; j++) // junta com poça próxima em vez de criar outra (custo constante)
      if (this.pIdade[j] < 18 && Math.hypot(this.pc[3 * j] - x, this.pc[3 * j + 2] - z) < this.pr[j] * 0.9) { this.pr[j] = Math.min(this.pr[j] + r * 0.35, 1.2); return; }
    const j = this.proxPoca; this.proxPoca = (this.proxPoca + 1) % this.maxPocas; this.pocasCriadas++;
    this.pc.set([x, alturaEm(x, z) + 0.02, z], 3 * j); this.pr[j] = r; this.pIdade[j] = 0;
    this.pq[j].setFromUnitVectors(this.cima, normalEm(x, z, this.nrm));
  }
  atualizar(dt) {
    let ativos = 0;
    for (let i = 0; i < this.max; i++) {
      if (this.vida[i] <= 0) continue;
      this.vida[i] -= dt; this.v[3 * i + 1] -= 9.8 * dt;
      const x = (this.p[3 * i] += this.v[3 * i] * dt), y = (this.p[3 * i + 1] += this.v[3 * i + 1] * dt), z = (this.p[3 * i + 2] += this.v[3 * i + 2] * dt);
      if (y <= alturaEm(x, z) || this.vida[i] <= 0) { this.vida[i] = 0; this.gotas.setMatrixAt(i, this.m.makeScale(0, 0, 0)); if (y <= alturaEm(x, z) + 0.05) this.poca(x, z, this.tam[i] * 4); continue; }
      ativos++; const t = this.tam[i]; this.gotas.setMatrixAt(i, this.m.compose(this.x.set(x, y, z), this.q.identity(), this.s.set(t, t * 1.6, t)));
    }
    this.gotas.instanceMatrix.needsUpdate = true;
    let pocas = 0;
    for (let j = 0; j < this.maxPocas; j++) {
      if (this.pIdade[j] > 22) continue;
      this.pIdade[j] += dt; const a = this.pIdade[j];
      const r = this.pr[j] * Math.min(1, a / 0.6) * (a > 20 ? Math.max(0, 1 - (a - 20) / 2) : 1);
      this.pocas.setMatrixAt(j, this.m.compose(this.x.fromArray(this.pc, 3 * j), this.pq[j], this.s.set(r, 1, r * 0.8))); pocas++;
    }
    this.pocas.instanceMatrix.needsUpdate = true;
    this.ativos = ativos; this.pocasAtivas = pocas;
  }
  set visivel(v) { this.gotas.visible = this.pocas.visible = v; }
  limpar() {
    const zero = this.m.makeScale(0, 0, 0);
    this.vida.fill(0); this.pIdade.fill(1e9); this.prox = this.proxPoca = 0;
    for (let i = 0; i < this.max; i++) this.gotas.setMatrixAt(i, zero);
    for (let j = 0; j < this.maxPocas; j++) this.pocas.setMatrixAt(j, zero);
    this.gotas.instanceMatrix.needsUpdate = this.pocas.instanceMatrix.needsUpdate = true;
  }
}
const sangue = new Sangue();

// ---------- instâncias ----------
const ROTINA = ["lab_andar", "lab_andar", "lab_cauteloso", "lab_curva_esq", "lab_curva_dir", "lab_farejar", "lab_trote", "lab_sacudir", "lab_chamado", "lab_parar"];
const ROTINA_BASE = /walk|idle|graze|andar|trot|rest|alert/i;
const ang = v => Math.atan2(-v.z, v.x);
const instancias = new Set();
const inst_ehAtacante = (enc, inst) => enc.atacante === inst;
class Instancia {
  constructor(id, variante, recs) {
    this.id = id; this.recs = recs; this.r0 = recs[0]; this.alt = this.r0.alt; this.comp = this.r0.comp;
    this.raiz = new THREE.Group(); this.lods = recs.map((r, i) => { const o = clonarEsqueleto(r.g.scene); o.visible = i === 0; this.raiz.add(o); return o; });
    this.corpo = this.r0.corpo;
    const modelo = new THREE.Group();
    modelo.quaternion.copy(this.r0.orientacao); modelo.position.y = -this.r0.chao;
    this.raiz.add(modelo); modelo.add(...this.lods);
    this.mixers = this.lods.map(o => new THREE.AnimationMixer(o)); this.acoes = []; this.lod = 0;
    this.rumo = 0; this.clipe = null; this.tempo = 0; this.tc = 0; this.dur = 1; this.loop = true; this.acerto = true; this.encontro = null;
    this.frente = new THREE.Vector3(1, 0, 0); this.doc = docsSom.get(id) ?? null; this.passeio = true; this.fila = 0;
    cena.add(this.raiz); instancias.add(this);
    if (this.doc && motor) motor.reter(this.doc);
  }
  tem(nome) { const cob = indice.especies[this.id].cobertos?.[nome?.replace(/^lab_/, "")]; return this.r0.clipes.has(nome) || (!!cob && this.r0.clipes.has(cob)); }
  // misturar (s): o clipe anterior segue no tempo dele e sai aos poucos (pose e deslocamento), sem estalo na troca
  tocar(nome, { loop, misturar = 0 } = {}) {
    if (!this.r0.clipes.size) { this.clipe = null; this.dur = 1; this.loop = true; this.tempo = 0; this.tc = 0; this.acoes = []; this.ex = null; return; } // GLB base estático
    const cob = indice.especies[this.id].cobertos?.[nome?.replace(/^lab_/, "")];
    if (!this.r0.clipes.has(nome) && cob && this.r0.clipes.has(cob)) nome = cob; // núcleo coberto por clipe existente (manifesto)
    if (!this.tem(nome)) { M.faltando.push(`${this.id}:${nome}`); nome = [...this.r0.clipes.keys()].find(n => /idle|lab_farejar/.test(n)) ?? [...this.r0.clipes.keys()][0]; }
    const c = this.r0.clipes.get(nome), ex = this.r0.ex.get(nome);
    if (this.antes) for (const a of this.antes.acoes) a.stop();
    this.antes = misturar > 0 && this.acoes.length && nome !== this.clipe ? { acoes: this.acoes, ex: this.ex, clipe: this.clipe, tempo: this.tempo, dur: this.dur, loop: this.loop, tc: this.tc, t: 0, T: misturar, w: 0 } : null;
    this.clipe = nome; this.dur = c.duration; this.loop = loop ?? (ex?.loop ?? /andar|trote|corrida|idle|walk|cauteloso|curva/.test(nome)); this.tempo = 0; this.tc = -1e-6;
    this.ex = ex; this.frente.fromArray(ex?.frente ?? this.r0.frente).applyQuaternion(this.r0.orientacao);
    this.acoes = this.mixers.map((mx, i) => { if (!this.antes) mx.stopAllAction(); const cl = this.recs[i].clipes.get(nome) ?? c; const a = mx.clipAction(cl); a.enabled = true; a.setEffectiveWeight(this.antes ? 0 : 1); a.play(); a.paused = true; return a; });
  }
  // deslocamento do clipe neste instante (extras.lab.mov), misturado com o clipe que está saindo: [V, W, Vl]
  mov() {
    const am = (ex, tc) => { const mv = ex?.mov; if (!mv) return [0, 0, 0]; const k = Math.max(0, Math.floor(tc * (mv.fps ?? 30))), val = x => (Array.isArray(x) ? x[Math.min(x.length - 1, k)] ?? 0 : x ?? 0); return [val(mv.V), val(mv.W), val(mv.Vl)]; };
    const m = am(this.ex, Math.max(0, this.tc));
    if (!this.antes) return m;
    const w = this.antes.w, n = am(this.antes.ex, this.antes.tc);
    return m.map((x, i) => w * x + (1 - w) * n[i]);
  }
  get pos() { return this.raiz.position; }
  olharPara(x, z) { this.rumo = ang(new THREE.Vector3(x - this.pos.x, 0, z - this.pos.z)) - ang(this.frente); }
  atualizar(dt, frustum, camPos, esfera) {
    const anterior = this.tc;
    this.tempo += dt;
    const tc = this.loop ? this.tempo % this.dur : Math.min(this.tempo, this.dur);
    // deslocamento do clipe (extras.lab.mov: V, W escalares ou por quadro)
    const mv = this.ex?.mov;
    if (mv && this.movivel !== false) {
      const k = Math.max(0, Math.floor(tc * (mv.fps ?? 30))), val = x => (Array.isArray(x) ? x[Math.min(x.length - 1, k)] ?? 0 : x ?? 0);
      let V = val(mv.V), W = val(mv.W);
      if (this.passeio) { // mantém a multidão dentro do recorte do mapa
        const dx = centro.x - this.pos.x, dz = centro.z - this.pos.z;
        if (Math.hypot(dx, dz) > R * 0.75) { let d = ang(new THREE.Vector3(dx, 0, dz)) - (this.rumo + ang(this.frente)); d = Math.atan2(Math.sin(d), Math.cos(d)); W += Math.sign(d) * Math.min(1.2, Math.abs(d) * 2); }
      }
      this.rumo += W * dt;
      const f = this.frente.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.rumo);
      this.pos.addScaledVector(f, V * dt);
    }
    this.raiz.rotation.y = this.rumo;
    this.pos.y = alturaEm(this.pos.x, this.pos.z) + (this.elevar ?? 0);
    // LOD por distância relativa ao tamanho; além do limite some e não anima
    const d = camPos.distanceTo(this.pos), esc = Math.max(this.alt, this.comp * 0.5);
    const lod = this.sempreAnima ? 0 : Math.min(this.lods.length - 1, d < esc * 22 ? 0 : d < esc * 55 ? 1 : 2);
    const longe = !this.sempreAnima && d > esc * 140 + 40;
    this.raiz.visible = !longe;
    if (lod !== this.lod) { this.lods[this.lod].visible = false; this.lods[lod].visible = true; this.lod = lod; }
    esfera.center.copy(this.pos).y += this.alt * 0.5; esfera.radius = esc;
    this.animou = this.sempreAnima || (!longe && frustum.intersectsSphere(esfera)); // luta: a pose decide o contato, então anima sempre
    if (this.antes) { // clipe que sai: segue no tempo dele com peso decrescente
      const b = this.antes; b.t += dt; b.tempo += dt; b.w = Math.min(1, b.t / b.T); b.tc = b.loop ? b.tempo % b.dur : Math.min(b.tempo, b.dur);
      if (b.w >= 1) { for (const a of b.acoes) a.stop(); this.antes = null; }
      else { const a = b.acoes[this.lod]; if (a) { a.time = b.tc; a.setEffectiveWeight(1 - b.w); } }
    }
    if (this.acoes[this.lod]) this.acoes[this.lod].setEffectiveWeight(this.antes ? this.antes.w : 1);
    if (this.animou && this.acoes[this.lod]) { const a = this.acoes[this.lod]; a.time = tc; this.mixers[this.lod].update(0); }
    // marcadores de som atravessados neste quadro (tempo do clipe)
    this.tc = tc;
    if (this.doc) this.marcadores(anterior, tc);
    return this.loop ? false : this.tempo >= this.dur;
  }
  marcadores(t0, t1) {
    const c = this.clipe && this.doc.clipes[this.clipe]; if (!c) return;
    const enc = this.encontro, emJanela = (a, b, t) => t > a && t <= b;
    for (const m of c.marcadores) {
      const passou = t1 >= t0 ? emJanela(t0, t1, m.t) : emJanela(t0, this.dur, m.t) || emJanela(-1, t1, m.t);
      if (!passou || (this.filtroMarcador && !this.filtroMarcador(m))) continue;
      if (enc) enc.registrarMarcador(this, m);
      if (!estado.audio || !motor || motor.ctx.state !== "running") {
        if (enc && m.contato && this.acerto && enc.atacante === this) { enc.v.contatosSemAudio++; enc.v.motivoSemAudio = !estado.audio ? "audio desligado" : !motor ? "sem motor" : "ctx " + motor.ctx.state; }
        continue;
      }
      if (!this.raiz.visible) { if (enc && m.contato && this.acerto && inst_ehAtacante(enc, this)) enc.v.contatosCortadosLod++; continue; } // fora do alcance de LOD: não soa
      const a0 = performance.now(), dist0 = motor.stats.cortadosDistancia, lim0 = motor.stats.cortadosLimite;
      const ids = motor.tocar(this.doc, m, { pos: this.pos, ouvinte: camera.position, acerto: this.acerto, solo: SOLO, dono: this });
      tempoAudio += performance.now() - a0;
      if (enc) enc.registrarSom(this, m, ids, motor.stats.cortadosDistancia > dist0, motor.stats.cortadosLimite > lim0);
    }
  }
  liberar() {
    cena.remove(this.raiz); instancias.delete(this); if (this.doc && motor) motor.liberar(this.doc);
    if (this.chave) { if (!pool.has(this.chave)) pool.set(this.chave, []); pool.get(this.chave).push(this); }
  }
  reativar() {
    cena.add(this.raiz); instancias.add(this); if (this.doc && motor) motor.reter(this.doc);
    Object.assign(this, { passeio: true, movivel: undefined, encontro: null, acerto: true, rumo: 0 });
    if (this.marcas) { for (const c of this.marcas.uMC.value) c.w = 0; this.marcas.prox = 0; }
  }
}

// ---------- seleção das espécies do setor ----------
const doSetor = Object.entries(indice.especies).filter(([id, e]) => (P.especies ? P.especies.includes(id) : e.biomas.includes(P.setor)));
if (!doSetor.length) throw new Error("nenhuma espécie com GLB para o setor " + P.setor);
M.cena.especies = doSetor.map(([id]) => id);
t0 = performance.now();
hud(`carregando ${doSetor.length} espécies…`);
const recursos = new Map(); // id:variante → recs[]
for (const [id, e] of doSetor) {
  if (e.som) docsSom.set(id, await (await fetch(RAIZ + e.som)).json());
  for (const v of Object.keys(e.variantes)) {
    const urls = urlsDe(id, v); if (!urls.length) continue;
    try { recursos.set(`${id}:${v}`, await Promise.all(urls.map(url => lerGLB(url, e)))); } catch (err) { M.faltando.push(`${id}:${v} ${err.message}`); }
  }
}
M.carga.especies_ms = Math.round(performance.now() - t0);
M.carga.glbs = [...cacheGLB.keys()].length;
M.carga.glbBytes = (await Promise.all([...cacheGLB.values()])).reduce((s, r) => s + r.bytes, 0);
const chaves = [...recursos.keys()];
const variantesDe = id => chaves.filter(k => k.startsWith(id + ":"));
const pool = new Map(); // reuso: instância liberada volta para a fila da espécie:variante
const nova = id => {
  const k = escolher(variantesDe(id)), fila = pool.get(k);
  if (fila?.length) { const i = fila.pop(); i.reativar(); return i; }
  const i = new Instancia(id, k.split(":")[1], recursos.get(k)); i.chave = k; M.cena.instanciasCriadas = (M.cena.instanciasCriadas ?? 0) + 1; return i;
};

// ---------- luta-piloto ----------
let luta = null;
if (P.luta) {
  const { Luta } = await import("./luta.js");
  luta = new Luta({ cena, camera, centro, alturaEm, nova, sangue, estado, motor: () => motor, marcarEm, prepararMarcas, M, P, SOLO, semear: s => (rng.state = s >>> 0), hud });
}

// ---------- multidão ----------
const multidao = [];
const idsSetor = [...new Set(chaves.map(k => k.split(":")[0]))];
function rotinaDe(inst) {
  const nomes = P.fonte === "base" ? [...inst.r0.clipes.keys()].filter(n => ROTINA_BASE.test(n)) : ROTINA.filter(n => inst.tem(n));
  return nomes.length ? nomes : [...inst.r0.clipes.keys()].slice(0, 1);
}
for (let i = 0; i < P.n; i++) {
  const inst = nova(idsSetor[i % idsSetor.length]);
  const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * R * 0.7;
  inst.pos.set(centro.x + Math.cos(a) * r, 0, centro.z + Math.sin(a) * r); inst.rumo = rnd() * Math.PI * 2;
  inst.rotina = rotinaDe(inst); inst.tocar(escolher(inst.rotina)); inst.tempo = rnd() * inst.dur; inst.voltas = 1 + Math.floor(rnd() * 2);
  multidao.push(inst);
}

// ---------- Hunter (procurador visual: o servidor só conhece posição, força e arma) ----------
const GEO_HUNTER = new THREE.CapsuleGeometry(0.28, 1.2, 4, 8).translate(0, 0.88, 0), MAT_HUNTER = new THREE.MeshLambertMaterial({ color: 0x2f5d8a }); // compartilhados: nada a descartar por encontro
class Hunter {
  constructor() {
    this.corpo = { x: 0, z: 0, rx: 0.28, rz: 0.28, alcance: Math.SQRT2 * 0.28 };
    this.raiz = new THREE.Mesh(GEO_HUNTER, MAT_HUNTER); cena.add(this.raiz); this.alt = 1.8; this.comp = 0.6; this.id = "hunter";
  }
  get pos() { return this.raiz.position; }
  liberar() { cena.remove(this.raiz); }
}

// ---------- encontros simultâneos ----------
const papel = id => indice.especies[id]?.papel ?? "";
let filaK = 0;
const itensCobertura = () => idsSetor.filter(id => recursos.has(variantesDe(id)[0])).flatMap(id => indice.especies[id].ataques.map(e => [id, e]));
class Encontro {
  constructor(slot, local) { this.slot = slot; this.local = local; this.n = 0; }
  iniciar() {
    const itens = itensCobertura();
    if (!itens.length) { this.inativo = true; return; }
    let id, e, req, esperado;
    if (P.cobertura) {
      const k = filaK++;[id, e] = itens[k % itens.length];
      const vs = cenarios(id, e.contexto, e.ataque, e.hp);[req, esperado] = vs[(P.mistura ? k : Math.floor(k / itens.length)) % vs.length]; // mistura: resultados alternados já na 1ª volta (vídeos)
    } else { [id, e] = escolher(itens); [req, esperado] = escolher(cenarios(id, e.contexto, e.ataque, e.hp)); }
    req.semente = 1 + Math.floor(rnd() * 1e6); req.ruido = 0;
    const res = resolver(req);
    this.req = req; this.res = res; this.esperado = esperado; this.t = 0; this.fim = Math.max(req.ataque.fases.dur, 0) + 1.6; this.n++;
    this.atacante = nova(id); this.atacante.passeio = false; this.atacante.encontro = this; this.atacante.acerto = res.resultado === "Acerto";
    this.atacante.marcas ??= null;
    const alvoId = e.contexto === "hunter" ? null
      : e.contexto === "territorio" ? id
      : e.contexto === "presa" ? (idsSetor.filter(x => x !== id && papel(x) === "presa")[0] ?? idsSetor.find(x => x !== id) ?? id)
      : (idsSetor.filter(x => x !== id && /predador|carn/.test(papel(x)))[0] ?? idsSetor.find(x => x !== id) ?? id);
    this.alvo = alvoId ? nova(alvoId) : new Hunter();
    this.alvo.encontro = this;
    if (this.alvo instanceof Instancia) { this.alvo.passeio = false; this.alvo.encontro = this; this.alvo.marcas ??= prepararMarcas(this.alvo.lods); this.alvo.movivel = false; }
    // posições: atacante no local, alvo à distância do pedido, na frente dele
    const dirAng = rnd() * Math.PI * 2, dir = new THREE.Vector3(Math.cos(dirAng), 0, Math.sin(dirAng));
    this.dir = dir; this.lado = new THREE.Vector3(-dir.z, 0, dir.x);
    this.atacante.pos.copy(this.local); this.atacante.tocar(res.clipe.replace(/^lab_lab_/, "lab_"), { loop: false });
    this.atacante.rumo = ang(dir) - ang(this.atacante.frente);
    this.alvoBase = this.local.clone().addScaledVector(dir, req.distancia);
    this.alvo.pos.copy(this.alvoBase);
    if (this.alvo instanceof Instancia) { this.alvo.tocar(this.alvo.tem("lab_farejar") ? "lab_farejar" : "idle", { loop: true }); this.alvo.olharPara(this.local.x, this.local.z); }
    else this.alvo.raiz.rotation.y = ang(dir.clone().negate()) - Math.PI / 2;
    const ateAlvo = bordaFrontal(this.alvo, dir.clone().negate());
    const distancia = Math.max(req.distancia, bordaFrontal(this.atacante, dir)) + ateAlvo;
    this.alvoBase.copy(this.local).addScaledVector(dir, distancia);
    this.alvo.pos.copy(this.alvoBase);
    this.reagiu = false; this.contatoFeito = false; this.interrompidoEm = null; this.tocados = new Set(); this.quadroSom = undefined; this.quadroContato = undefined;
    this.v = { especie: id, contexto: e.contexto, alvo: alvoId ?? "hunter", reacao: req.reacao.tipo, resultado: res.resultado, esperado, clipe: this.atacante.clipe,
      contatoT: req.ataque.fases.contato, contatosEsperados: res.resultado === "Acerto" ? (this.atacante.doc?.clipes[this.atacante.clipe]?.marcadores.filter(m => m.contato).length ?? 1) : 0,
      contatoMarcadores: 0, contatosDespachados: 0, contatosCortadosLod: 0, contatosSemAudio: 0, contatosCortadosDistancia: 0, contatosCortadosLimite: 0, contatosSemSom: 0, contatosTocados: 0, contatosDuplicados: 0, contatosBloqueados: 0,
      impactosSemContato: 0, marcadoresAposInterrupcao: 0, sonsAposInterrupcao: 0, erroContato_ms: null, sangueNoQuadroDoContato: null, audioLigado: estado.audio && motor?.ctx.state === "running" };
  }
  registrarMarcador(inst, m) {
    if (inst !== this.atacante) return;
    if (this.interrompidoEm !== null && inst.clipe === this.v.clipe) this.v.marcadoresAposInterrupcao++;
    if (m.contato) {
      this.v.contatoMarcadores++;
      if (!m.pulso && this.v.erroContato_ms === null) this.v.erroContato_ms = Math.round((m.t - this.req.ataque.fases.contato) * 1000);
      if (!inst.acerto) this.v.contatosBloqueados++;
    }
  }
  registrarSom(inst, m, ids, corteDistancia, corteLimite) {
    if (inst !== this.atacante) return;
    if (m.contato && inst.acerto) { this.v.contatosDespachados++; if (!ids.length) corteDistancia ? this.v.contatosCortadosDistancia++ : corteLimite ? this.v.contatosCortadosLimite++ : this.v.contatosSemSom++; }
    const imp = ids.filter(i => i.startsWith("impacto_"));
    if (m.contato && ids.length) {
      this.v.contatosTocados++;
      if (this.tocados.has(m.t)) this.v.contatosDuplicados++; this.tocados.add(m.t);
      if (!m.pulso) this.quadroSom = quadroN;
    }
    if (!m.contato && imp.length) this.v.impactosSemContato++;
    if (this.interrompidoEm !== null) this.v.sonsAposInterrupcao += ids.length && inst.clipe === this.v.clipe ? 1 : 0;
  }
  atualizar(dt) {
    if (this.inativo) return;
    this.t += dt;
    const f = this.req.ataque.fases, r = this.req.reacao, t = this.t;
    // reação do alvo (mesmas fórmulas do resolvedor)
    let off = 0, lat = 0;
    if ((r.tipo === "recuo" || r.tipo === "fuga") && t >= r.t) off = r.vel * (t - r.t);
    if (r.tipo === "esquiva" && t >= r.t && t <= r.t + r.dur) lat = r.desloc * Math.sqrt(Math.max(0, Math.sin(((t - r.t) / Math.max(1e-6, r.dur)) * Math.PI)));
    this.alvo.pos.copy(this.alvoBase).addScaledVector(this.dir, off).addScaledVector(this.lado, lat);
    this.alvo.pos.y = alturaEm(this.alvo.pos.x, this.alvo.pos.z);
    if (this.alvo instanceof Instancia) {
      if (!this.reagiu && r.tipo !== "nada" && r.tipo !== "golpe" && t >= r.t) {
        this.reagiu = true;
        const nome = r.tipo === "esquiva" ? "lab_esquiva_esq" : r.tipo === "recuo" ? (this.alvo.tem("lab_re") ? "lab_re" : "lab_andar") : (this.alvo.tem("lab_fuga_zigue") ? "lab_fuga_zigue" : "lab_corrida");
        this.alvo.tocar(nome, { loop: r.tipo !== "esquiva" });
        if (r.tipo === "fuga") this.alvo.olharPara(this.alvo.pos.x + this.dir.x, this.alvo.pos.z + this.dir.z);
      }
    } else {
      if (r.tipo === "golpe" && t >= r.t && t < r.t + 0.25) this.alvo.pos.addScaledVector(this.dir, -0.4 * Math.sin(((t - r.t) / 0.25) * Math.PI));
    }
    separar(this.atacante, this.alvo, 1);
    this.atacante.pos.y = alturaEm(this.atacante.pos.x, this.atacante.pos.z);
    // interrupção pelo Hunter: o ataque para, nada mais dele soa
    if (this.res.resultado === "Interrompido" && this.interrompidoEm === null) {
      const ti = this.res.eventos.find(e => e.tipo === "interrompido")?.t;
      if (ti !== undefined && t >= ti) {
        this.interrompidoEm = ti; motor?.pararDono(this.atacante); this.atacante.tocar(this.res.clipe_reacao, { loop: false }); this.atacante.acerto = false;
        if (estado.efeitos) this.sangrar(this.atacante, this.alvo, 0.6);
      }
    }
    // contato
    if (!this.contatoFeito && this.interrompidoEm === null && t >= f.contato) {
      this.contatoFeito = true;
      if (this.res.resultado === "Acerto") {
        this.quadroContato = quadroN;
        if (estado.efeitos) { this.sangrar(this.alvo, this.atacante, this.req.ataque.ritual ? 0.25 : 1); if (this.alvo.marcas) this.marcar(this.alvo, this.atacante); }
        if (this.alvo instanceof Instancia && this.alvo.tem("lab_golpe_frente")) { this.alvo.tocar("lab_golpe_frente", { loop: false }); this.alvo.olharPara(this.atacante.pos.x, this.atacante.pos.z); }
      }
    }
    if (this.alvo instanceof Instancia && !this.alvo.loop && this.alvo.tempo >= this.alvo.dur && this.alvo.clipe !== "lab_farejar") this.alvo.tocar(this.alvo.tem("lab_farejar") ? "lab_farejar" : this.alvo.clipe, { loop: true });
    if (t >= Math.max(this.fim, this.atacante.dur + 1)) this.terminar();
  }
  sangrar(quem, de, escala) {
    const p = quem.pos.clone(); p.y += quem.alt * 0.55;
    const dir = quem.pos.clone().sub(de.pos).setY(0).normalize();
    p.addScaledVector(dir, -Math.min(quem.comp, 1.5) * 0.25);
    sangue.jorrar(p, dir, Math.round(10 + 14 * escala), Math.max(0.5, quem.alt) * escala);
  }
  marcar(quem, de) {
    const alvoP = quem.pos.clone(); alvoP.y += quem.alt * 0.55; alvoP.addScaledVector(de.pos.clone().sub(quem.pos).setY(0).normalize(), quem.comp * 0.3);
    const r = marcarEm(quem, alvoP); if (r) this.v.marca = r;
  }
  terminar() {
    if (this.quadroSom !== undefined) this.v.sangueNoQuadroDoContato = this.quadroSom === this.quadroContato;
    M.verificacao.encontros.push(this.v);
    if (M.verificacao.encontros.length > 600) M.verificacao.encontros.shift();
    this.atacante.liberar(); this.alvo.liberar(); this.iniciar();
  }
  set visivel(v) { this.atacante.raiz.visible = v; this.alvo.raiz.visible = v; }
}
const encontros = [];
if (P.fonte === "lab") for (let k = 0; k < P.enc; k++) {
  const a = (k / Math.max(1, P.enc)) * Math.PI * 2, local = new THREE.Vector3(centro.x + Math.cos(a) * R * 0.3, 0, centro.z + Math.sin(a) * R * 0.3);
  const e = new Encontro(k, local); e.iniciar(); encontros.push(e);
}
M.cena.instanciasMultidao = multidao.length; M.cena.encontrosSimultaneos = encontros.length;

// ---------- áudio ----------
async function ligarAudio() {
  if (motor) { await motor.ctx.resume(); return; }
  const kit = await (await fetch(RAIZ + "labs/criaturas-v01/som/kit.json")).json();
  motor = new MotorAudio(kit, RAIZ + "labs/audio-criaturas/");
  motor.docs = docsSom;
  for (const inst of instancias) if (inst.doc) await motor.reter(inst.doc);
  await motor.ctx.resume();
  M.audio = { estado: motor.ctx.state, latenciaBase_ms: Math.round(motor.ctx.baseLatency * 1000), latenciaSaida_ms: Math.round((motor.ctx.outputLatency ?? 0) * 1000), taxa: motor.ctx.sampleRate };
}
$("iniciar").onclick = async () => { await ligarAudio(); $("iniciar").textContent = "áudio: " + motor.ctx.state; };

// ---------- câmeras fixas (mesmas em todas as fases e fontes) ----------
const CAMS = {
  luta: () => luta ? [luta.cam.pos, luta.cam.alvo] : CAMS.alto(),
  lateral: () => {
    const e = encontros.find(e => !e.inativo), a = e?.atacante ?? multidao[0];
    if (!a) return CAMS.alto();
    const b = e?.alvo ?? a, foco = a.pos.clone().lerp(b.pos, 0.5);
    foco.y += Math.max(a.alt, b.alt) * 0.48;
    const dir = e?.dir ?? a.frente.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, a.rumo);
    const dist = Math.max(a.alt, b.alt, (a.comp + b.comp) * 0.45 + a.pos.distanceTo(b.pos) * 0.5, 1) * 1.7;
    const p = foco.clone().add(new THREE.Vector3(-dir.z, 0.34, dir.x).multiplyScalar(dist));
    p.y = Math.max(p.y, alturaEm(p.x, p.z) + 0.8);
    return [p, foco];
  },
  alto: () => [centro.clone().add(new THREE.Vector3(R * 0.9, R * 0.75, R * 0.9)), centro.clone()],
  chao: () => [centro.clone().add(new THREE.Vector3(R * 0.55, 0, R * 0.15)).setY(alturaEm(centro.x + R * 0.55, centro.z + R * 0.15) + 1.7), centro.clone().setY(centro.y + 1)],
  perto: () => { const l = encontros[0]?.local ?? centro; const y = alturaEm(l.x, l.z); return [new THREE.Vector3(l.x + 7, y + 3, l.z + 7), new THREE.Vector3(l.x, y + 0.8, l.z)]; },
};
let camAtual = P.cam;
const porCamera = nome => { camAtual = nome; const [p, a] = CAMS[nome](); camera.position.copy(p); ctl.target.copy(a); camera.lookAt(a); ctl.update(); };
porCamera(camAtual);

// ---------- laço + métricas ----------
let quadroN = 0, ultimo = performance.now(), tempoAudio = 0, janela = null;
const frustum = new THREE.Frustum(), mpv = new THREE.Matrix4(), esfera = new THREE.Sphere();
const heap = () => (performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null);
M.heap = [];
let ultimoHeap = 0;
function quadro(agora) {
  const dtReal = Math.min(0.1, (agora - ultimo) / 1000); ultimo = agora; quadroN++;
  const dt = dtReal * P.vel;
  camera.updateMatrixWorld(); mpv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(mpv);
  tempoAudio = 0;
  const a0 = performance.now();
  let animadas = 0;
  for (const inst of multidao) {
    inst.raiz.visible = estado.criaturas;
    if (!estado.criaturas) continue;
    if (inst.atualizar(dt, frustum, camera.position, esfera) || (inst.loop && inst.tempo >= inst.dur * inst.voltas)) { inst.tocar(escolher(inst.rotina)); inst.voltas = 1 + Math.floor(rnd() * 2); }
    animadas += inst.animou ? 1 : 0;
  }
  if (luta) luta.avancar(dt);
  for (const e of encontros) {
    e.visivel = estado.encontros;
    if (!estado.encontros || e.inativo) continue;
    for (const inst of [e.atacante, e.alvo]) if (inst instanceof Instancia) { inst.atualizar(dt, frustum, camera.position, esfera); animadas += inst.animou ? 1 : 0; }
    e.atualizar(dt);
  }
  const atores = estado.encontros ? encontros.filter(e => !e.inativo).flatMap(e => [e.atacante, e.alvo]) : [];
  if (estado.criaturas) atores.push(...multidao);
  for (let rodada = 0; rodada < 6; rodada++) {
    let ajustou = false;
    for (let i = 0; i < atores.length; i++) for (let j = i + 1; j < atores.length; j++) {
      const a = atores[i], b = atores[j];
      let pesoA = 0.5;
      if (a.encontro && a.encontro === b.encontro) pesoA = a === a.encontro.atacante ? 1 : 0;
      else if (!!a.passeio !== !!b.passeio) pesoA = a.passeio ? 1 : 0;
      if (separar(a, b, pesoA)) {
        a.pos.y = alturaEm(a.pos.x, a.pos.z); b.pos.y = alturaEm(b.pos.x, b.pos.z);
        ajustou = true;
      }
    }
    if (!ajustou) break;
  }
  const a1 = performance.now();
  sangue.visivel = estado.efeitos;
  if (estado.efeitos) sangue.atualizar(dt);
  const a2 = performance.now();
  if (motor && estado.audio) { const fr = new THREE.Vector3(); camera.getWorldDirection(fr); const b0 = performance.now(); motor.ouvinte(camera.position, fr, camera.up); tempoAudio += performance.now() - b0; }
  if (!P.bench && !P.gravar) ctl.update();
  const a3 = performance.now();
  if (camAtual === "lateral" || camAtual === "luta") porCamera(camAtual);
  renderer.render(cena, camera);
  const a4 = performance.now();
  if (janela) {
    janela.quadros.push(dtReal * 1000); janela.cpuCriaturas += a1 - a0 - tempoAudio; janela.cpuEfeitos += a2 - a1; janela.cpuAudio += tempoAudio; janela.cpuRender += a4 - a3;
    janela.calls = Math.max(janela.calls, renderer.info.render.calls); janela.tris = Math.max(janela.tris, renderer.info.render.triangles); janela.animadas += animadas;
  }
  if (agora - ultimoHeap > 1000) { ultimoHeap = agora; M.heap.push([Math.round(agora / 1000), heap(), renderer.info.memory.geometries, renderer.info.memory.textures, motor?.carregados() ?? 0, motor?.vozes.length ?? 0]); if (M.heap.length > 900) M.heap.shift(); }
  if (luta) luta.desenhar();
  if (quadroN % 15 === 0 && luta) luta.mostrar();
  else if (quadroN % 15 === 0) {
    const ultimos = M.verificacao.encontros.slice(-4).map(v => `${v.especie}/${v.contexto}→${v.resultado}`).join("  ");
    hud(`${P.setor} R1 (SHA ok) · ${P.fonte} · ${camAtual} · ${(1000 / Math.max(1, dtReal * 1000)).toFixed(0)} fps · calls ${renderer.info.render.calls} · tris ${(renderer.info.render.triangles / 1e6).toFixed(2)} M\n` +
      `multidão ${multidao.length} · encontros ${encontros.length} (${M.verificacao.encontros.length} concluídos) · animadas ${animadas} · gotas ${sangue.ativos} poças ${sangue.pocasAtivas ?? 0} · vozes ${motor?.vozes.length ?? 0}\n${ultimos}`);
  }
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
M.carga.total_ms = Math.round(performance.now());

// ---------- medição ----------
const espera = ms => new Promise(r => setTimeout(r, ms));
const pct = (l, p) => { const s = [...l].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
async function medir(nome, cam, seg = 4) {
  porCamera(cam); await espera(1000);
  janela = { quadros: [], cpuCriaturas: 0, cpuEfeitos: 0, cpuAudio: 0, cpuRender: 0, calls: 0, tris: 0, animadas: 0 };
  const h0 = heap(); await espera(seg * 1000); const j = janela; janela = null;
  const n = j.quadros.length, media = j.quadros.reduce((s, x) => s + x, 0) / n;
  const r = { fase: nome, fonte: P.fonte, camera: cam, quadros: n, fps: +(1000 / media).toFixed(1), quadro_ms: { media: +media.toFixed(2), p50: pct(j.quadros, 0.5), p95: pct(j.quadros, 0.95), p99: pct(j.quadros, 0.99), max: +Math.max(...j.quadros).toFixed(2) },
    cpu_ms_por_quadro: { criaturas: +(j.cpuCriaturas / n).toFixed(3), efeitos: +(j.cpuEfeitos / n).toFixed(3), audio: +(j.cpuAudio / n).toFixed(3), render: +(j.cpuRender / n).toFixed(3) },
    drawCalls: j.calls, triangulos: j.tris, instanciasAnimadasMedia: +(j.animadas / n).toFixed(1), heapMB: [h0, heap()], estado: { ...estado } };
  M.fases.push(r); return r;
}
async function bench() {
  const cams = ["alto", "chao", "perto"];
  const fases = P.fonte === "base"
    ? [["mapa", { criaturas: false, encontros: false, efeitos: false, audio: false }], ["multidao", { criaturas: true, encontros: false, efeitos: false, audio: false }]]
    : [["mapa", { criaturas: false, encontros: false, efeitos: false, audio: false }], ["multidao", { criaturas: true, encontros: false, efeitos: false, audio: false }],
       ["encontros", { criaturas: true, encontros: true, efeitos: false, audio: false }], ["efeitos", { criaturas: true, encontros: true, efeitos: true, audio: false }],
       ["efeitos+audio", { criaturas: true, encontros: true, efeitos: true, audio: true }]];
  for (const [nome, est] of fases) { Object.assign(estado, est); for (const c of cams) await medir(nome, c); }
  if (P.fonte === "lab") { // encontros repetidos com tudo ligado: estabilidade de memória
    Object.assign(estado, { criaturas: true, encontros: true, efeitos: true, audio: true }); porCamera("chao");
    const i0 = M.heap.length, n0 = M.verificacao.encontros.length, rq = qs.get("repetir") ?? "auto";
    const seg = rq === "auto" ? Math.max(30, Math.ceil((itensCobertura().length * 2 * 4.5) / Math.max(1, encontros.length))) : +rq; // ~2 voltas da fila
    await espera(seg * 1000);
    const hs = M.heap.slice(i0).filter(h => h[1] !== null);
    M.repetidos = { segundos: seg, encontrosConcluidos: M.verificacao.encontros.length - n0, heapMB: { inicio: hs[0]?.[1], fim: hs.at(-1)?.[1], max: Math.max(...hs.map(h => h[1])), min: Math.min(...hs.map(h => h[1])) },
      geometrias: [hs[0]?.[2], hs.at(-1)?.[2]], texturas: [hs[0]?.[3], hs.at(-1)?.[3]], buffersAudio: [hs[0]?.[4], hs.at(-1)?.[4]], instancias: instancias.size };
  }
  M.pronto = true; hud($("hud").textContent + "\nBENCH CONCLUÍDO");
}
// ---------- gravação de vídeo com áudio (canvas + saída do MotorAudio) ----------
async function gravar() {
  porCamera(P.cam);
  const fluxo = renderer.domElement.captureStream(30);
  if (motor) for (const tr of motor.gravacao.stream.getAudioTracks()) fluxo.addTrack(tr);
  const rec = new MediaRecorder(fluxo, { mimeType: "video/webm;codecs=vp9,opus", videoBitsPerSecond: 1_800_000, audioBitsPerSecond: 96_000 }), partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const fim = new Promise(r => (rec.onstop = r));
  rec.start(1000); await espera(P.dur * 1000); rec.stop(); await fim;
  const blob = new Blob(partes, { type: "video/webm" });
  const r = await fetch(RAIZ + `labs/criaturas-v01/videos/${P.gravar}.webm`, { method: "PUT", body: blob });
  M.video = { nome: P.gravar, bytes: blob.size, status: r.status, audio: !!motor && motor.ctx.state === "running", vel: P.vel, segundos: P.dur };
  M.pronto = true; hud($("hud").textContent + `\nVÍDEO SALVO ${P.gravar} (${(blob.size / 1e6).toFixed(1)} MB)`);
}
// luta: a luta inteira em velocidade normal com som e, em seguida, o replay 0,25× do momento decisivo
async function gravarLuta() {
  const fluxo = renderer.domElement.captureStream(30);
  if (motor) for (const tr of motor.gravacao.stream.getAudioTracks()) fluxo.addTrack(tr);
  const rec = new MediaRecorder(fluxo, { mimeType: "video/webm;codecs=vp9,opus", videoBitsPerSecond: 3_000_000, audioBitsPerSecond: 128_000 }), partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const fim = new Promise(r => (rec.onstop = r));
  luta.gravarFita = true; luta.reiniciar(P.semente); await luta.prepararSons();
  rec.start(1000);
  const limite = performance.now() + P.dur * 1000;
  // termina no fim da luta ou, com replay pedido, alguns segundos depois do momento decisivo (vídeo curto)
  const passou = () => { const m = P.replay && luta.momento(P.replay); return m && luta.t >= m.t1 + 4; };
  while (!(luta.fim && luta.t >= luta.fim.t + 2) && !passou() && performance.now() < limite) await espera(100);
  const m = luta.momento(P.replay);
  if (m) { await luta.reproduzir(m.t0, m.t1, 0.25, m.lentos); while (luta.reproducao) await espera(100); await espera(600); }
  rec.stop(); await fim;
  const blob = new Blob(partes, { type: "video/webm" });
  const r = await fetch(RAIZ + `labs/criaturas-v01/videos/${P.gravar}.webm`, { method: "PUT", body: blob });
  M.video = { nome: P.gravar, bytes: blob.size, status: r.status, audio: !!motor && motor.ctx.state === "running", semente: P.semente, replay: m ?? null, segundosLuta: +luta.t.toFixed(2) };
  M.luta = luta.resumo(); M.pronto = true; hud(`VÍDEO SALVO ${P.gravar} (${(blob.size / 1e6).toFixed(1)} MB)`);
}
window.__cena = { estado, porCamera, medir, ligarAudio, encontros, multidao, sangue, motor: () => motor, luta };
if (P.bench || P.gravar) {
  hud("pronto — clique em 'iniciar áudio' para começar");
  $("iniciar").onclick = async () => { $("iniciar").remove(); if (P.audio) await ligarAudio(); if (P.bench) bench(); else if (luta) gravarLuta(); else gravar(); };
}
if (luta && P.varrer) { // varredura de sementes sem desenhar: resumo de cada luta em __metricas.varredura
  const [a, b] = P.varrer.split("-").map(Number); M.varredura = [];
  for (let s = a; s <= (b ?? a); s++) { M.varredura.push(luta.simular(s)); hud(`varrendo semente ${s}`); await espera(0); }
  M.pronto = true;
} else if (luta && !P.gravar) {
  luta.reiniciar(P.semente);
  $("iniciar").onclick = async () => { await ligarAudio(); await luta.prepararSons(); $("iniciar").textContent = "áudio: " + motor.ctx.state; };
}
