// Adaptador three.js do montador dos Hunters V01. A geometria sai do núcleo (nucleo.js); aqui ela vira
// 1 SkinnedMesh com 1 HunterMaterial, um Skeleton próprio e um AnimationMixer com os clipes do V05 filtrados.
//
// Uso:
//   await carregarRecursos();                       // base + LODs, clipes do V05, texturas, catálogo
//   const h = await montarHunter(identidade, { lod: 0 });
//   cena.add(h.mesh); h.mixer.clipAction(h.clipes.find((c) => c.name === 'Running')).play();
//   a cada quadro: atualizar(h, dt)                 // NÃO chame h.mixer.update direto: o Hips precisa de × k
import { BufferGeometry, BufferAttribute, SkinnedMesh, Skeleton, Bone, Matrix4, AnimationMixer, AnimationClip,
  QuaternionKeyframeTrack, VectorKeyframeTrack, InterpolateDiscrete, InterpolateLinear } from 'three';
import * as N from './nucleo.js';
import { decodificarPng } from './png.js';
import { criarCatalogo, buscar } from '../core/catalogo.js';
import { canonico, sha256hex } from '../core/canonico.js';
import { texturaPaleta, dadosPaleta } from '../aparencia/paleta.js';
import { criarHunterMaterial, texturaCorpo, texturaMateriais } from '../aparencia/material.js';

const RAIZ = new URL('../../', import.meta.url);
const V05 = '../hunters/assets/hunter-v05/hunter_combat_v05.glb';
const agora = () => globalThis.performance.now();
let recursosAtuais = null;
// shortcut: cache só em memória e sem limite; trocar por LRU (ou IndexedDB) quando a galeria passar de centenas de Hunters
const cache = new Map();

/** AnimationClip do three a partir do clipe simples do núcleo. */
function clipeThree(c) {
  const tracks = c.tracks.map((t) => {
    const T = t.name.endsWith('.quaternion') ? QuaternionKeyframeTrack : VectorKeyframeTrack;
    return new T(t.name, t.times, t.values, t.interpolacao === 'STEP' ? InterpolateDiscrete : InterpolateLinear);
  });
  return new AnimationClip(c.name, -1, tracks);
}

/**
 * Carrega base (LOD 0–2), clipes do V05 (filtrados uma vez, compartilhados), catálogo e texturas.
 * opcoes: { raiz (URL da raiz do laboratório), ler(caminhoRelativo) -> ArrayBuffer (padrão: fetch), texturas (padrão true),
 *           v05, catalogo (índice), rostos (catálogo real de rostos, substitui o simulado) }.
 */
export async function carregarRecursos({ raiz = RAIZ, ler, texturas = true, v05 = V05,
  catalogo = 'catalogos/simulado/indice.json', rostos = 'catalogos/rostos.json' } = {}) {
  const lerBin = ler || (async (c) => { const r = await fetch(new URL(c, raiz)); if (!r.ok) throw new Error(`${c}: HTTP ${r.status}`); return r.arrayBuffer(); });
  const lerJson = async (c) => JSON.parse(new TextDecoder().decode(await lerBin(c)));
  const lods = await Promise.all([0, 1, 2].map(async (l) => N.lerGlb(await lerBin(`base/base-parametrica_v01_lod${l}.glb`))));
  const clipes = N.lerAnimacoes(N.lerGlb(await lerBin(v05))).map(clipeThree).map(N.filtrarClipe);
  const indice = await lerJson(catalogo), dirCat = catalogo.slice(0, catalogo.lastIndexOf('/') + 1), cats = {};
  for (const [nome, arq] of Object.entries(indice.categorias)) cats[nome] = await lerJson(dirCat + arq);
  if (rostos) cats.rostos = await lerJson(rostos);
  const biblioteca = await lerJson('materiais/biblioteca.json');
  const r = {
    lods, bind: lods[0].bind, jointDeltas: lods[0].jointDeltas, clipes, biblioteca,
    catalogo: criarCatalogo(indice, cats), versaoCatalogo: `${indice.versao}+rostos:${cats.rostos.versao}`,
    lerBin, glbs: new Map(), texturas: {},
    // UV das peças em unidades de 2 m; nas camadas de cabelo só u repete (v vai da raiz, 0, à ponta, 1)
    escalasUV: biblioteca.camadas.reduce((e, c) => { e[c.indice] = [c.escalaUV ?? 1, c.tipo === 'cabelo' ? 1 : c.escalaUV ?? 1]; return e; }, []),
  };
  if (texturas) {
    r.texturas.corpo = texturaCorpo(await decodificarPng(await lerBin('texturas/corpo/corpo_dados_v01.png')));
    const camadas = [];
    for (const c of biblioteca.camadas) camadas[c.indice] = await decodificarPng(await lerBin(c.arquivo));
    r.texturas.materiais = texturaMateriais(camadas, biblioteca.tamanho);
  }
  return (recursosAtuais = r);
}

/** Peças da identidade que têm GLB no catálogo; as sem arquivo vão para `pendentes`. */
async function resolverPecas(identidade, R, lod) {
  const C = identidade.cosmetico || {}, pecas = [], pendentes = [];
  const armaduras = Object.values(C.armaduras || {}).map((p) => p.id ?? p);
  const cab = N.cabecaSobArmadura(C.penteado, C.barba, armaduras, (id) => buscar(R.catalogo, id)?.item);
  const pedidos = [
    ...Object.entries(C.roupas || {}).map(([slot, p]) => [slot, p.id, p.estampa]),
    ...armaduras.map((id) => ['armadura', id, null]),
    ['cabelo', cab.penteado, null], ['barba', cab.barba, null],
  ];
  for (const [slot, id, estampa] of pedidos) {
    if (!id) continue;
    const item = buscar(R.catalogo, id)?.item;
    const arq = item && (item[`lod${lod}`] ?? item.lod1 ?? item.lod0);
    if (!arq) { pendentes.push(id); continue; }
    if (!R.glbs.has(arq)) R.glbs.set(arq, N.lerGlb(await R.lerBin(arq)));
    pecas.push({ primitivas: R.glbs.get(arq).primitivas, slot, estampa, camada: item.camada ?? 1, regioesOcultas: item.regioesOcultas || [] });
  }
  return { pecas, pendentes };
}

function criarGeometria(g) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(g.position, 3));
  geo.setAttribute('normal', new BufferAttribute(g.normal, 3));
  geo.setAttribute('uv', new BufferAttribute(g.uv, 2));
  geo.setAttribute('uv1', new BufferAttribute(g.uv1, 2));
  geo.setAttribute('aSlot', new BufferAttribute(g.aSlot, 1));
  geo.setAttribute('aCamada', new BufferAttribute(g.aCamada, 2));
  geo.setAttribute('skinIndex', new BufferAttribute(g.skinIndex, 4));
  geo.setAttribute('skinWeight', new BufferAttribute(g.skinWeight, 4));
  geo.setIndex(new BufferAttribute(g.index, 1));
  geo.computeBoundingSphere();
  return geo;
}

const bytesGeometria = (g) => ['position', 'normal', 'uv', 'uv1', 'aSlot', 'aCamada', 'skinIndex', 'skinWeight', 'index'].reduce((s, k) => s + g[k].byteLength, 0);

/**
 * Monta um Hunter: { mesh (SkinnedMesh, 1 material), mixer, clipes (compartilhados), k, hips, pendentes,
 * stats: { ms, triangulos, vertices, drawCalls, bytes, cache } }.
 * Cache em memória por SHA-256 do JSON canônico da identidade + versão do catálogo + LOD (a geometria é compartilhada;
 * esqueleto, material e mixer são de cada Hunter).
 * opcoes: { lod (0–2), recursos (padrão: os do último carregarRecursos), decalques (CanvasTexture opcional),
 *           pecasExtras: peças já lidas [{ primitivas, slot, camada, regioesOcultas, estampa }] (testes/editor; sem cache) }.
 */
export async function montarHunter(identidade, { lod = 0, recursos = recursosAtuais, decalques = null, pecasExtras = [] } = {}) {
  const R = recursos;
  if (!R) throw new Error('chame carregarRecursos() antes de montarHunter()');
  const t0 = agora();
  const chave = `${await sha256hex(canonico(identidade))}|${R.versaoCatalogo}|${lod}`;
  let e = pecasExtras.length ? null : cache.get(chave), acerto = true;
  if (!e) {
    acerto = false;
    const { pecas, pendentes } = await resolverPecas(identidade, R, lod);
    const m = N.montarGeometria({ base: R.lods[lod].primitivas[0], bind: R.bind, jointDeltas: R.jointDeltas, familias: R.biblioteca.familias },
      identidade, R.catalogo, [...pecas, ...pecasExtras]);
    e = { ...m, geometry: criarGeometria(m.geometria), paleta: dadosPaleta(identidade, R.catalogo), pendentes, bytes: bytesGeometria(m.geometria) };
    if (!pecasExtras.length) cache.set(chave, e);
  }
  const { local, ibm, k } = e.esqueleto;
  const ossos = N.ESQUELETO.map((nome, j) => {
    const b = new Bone();
    b.name = nome;
    b.position.fromArray(local.t[j]); b.quaternion.fromArray(local.r[j]); b.scale.fromArray(local.s[j]);
    return b;
  });
  ossos.forEach((b, j) => { const p = R.bind.pais[j]; if (p >= 0) ossos[p].add(b); });
  const material = criarHunterMaterial({ paleta: texturaPaleta(identidade, R.catalogo, e.paleta), corpo: R.texturas.corpo,
    materiais: R.texturas.materiais, escalasUV: R.escalasUV, decalques, feminino: identidade.natural.sexo === 'feminino' });
  const mesh = new SkinnedMesh(e.geometry, material);
  mesh.name = `Hunter ${identidade.seed}`;
  mesh.add(ossos[0]);
  mesh.bind(new Skeleton(ossos, ibm.map((m) => new Matrix4().fromArray(m))), new Matrix4());
  const hips = ossos[0];
  const hunter = {
    mesh, mixer: new AnimationMixer(mesh), clipes: R.clipes, k, hips, hipsRepouso: hips.position.clone(), pendentes: e.pendentes,
    stats: { ms: 0, triangulos: e.geometria.triangulos, vertices: e.geometria.vertices, drawCalls: 1,
      bytes: e.bytes + 32 * 24 * 4 + ossos.length * 64 * 2, cache: acerto },
  };
  hunter.stats.ms = agora() - t0;
  return hunter;
}

/**
 * Avança a animação: mixer.update(dt) e depois posição de Hips × k (clipes do V05 compartilhados, sem cópia por Hunter).
 * Antes do update o Hips volta a repouso / k, para que, sem trilha ativa de Hips, o resultado continue sendo o repouso.
 * Limite: ações com peso < 1 misturam com o estado capturado na ativação (o repouso), não com repouso / k.
 */
export function atualizar(hunter, dt) {
  hunter.hips.position.copy(hunter.hipsRepouso).divideScalar(hunter.k);
  hunter.mixer.update(dt);
  hunter.hips.position.multiplyScalar(hunter.k);
}

/** Esvazia o cache de geometrias montadas (libera a memória da GPU das geometrias em cache). */
export function limparCache() {
  for (const e of cache.values()) e.geometry.dispose();
  cache.clear();
}
