// Interface do laboratório de personalização dos Hunters V01: modo manual, modo procedural (galeria, travas, comparação),
// visualizador, diagnóstico e multidão. Os modos só leem e escrevem a identidade (estado.js); um único montador desenha.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { montarHunter, atualizar } from '../montagem/montador.js';
import { CANAIS_POR_SLOT } from '../montagem/nucleo.js';
import { ativos, buscar } from '../core/catalogo.js';
import { definirDecalques } from '../aparencia/material.js';
import { comporDecalques, imagemParaRGBA, paraCanvas } from '../aparencia/decalques.js';
import { rodarBench, parametrosDaURL, PADRAO } from '../bench/bench.js';
import { carregar, grupos } from './recursos.js';
import * as E from './estado.js';
import MORPHS from '../../contratos/morphs.json' with { type: 'json' };
import REGIOES from '../../contratos/regioes.json' with { type: 'json' };
import D from '../../config/procedural/distribuicoes.json' with { type: 'json' };

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const status = (t, erro = false) => { const s = $('#status'); s.textContent = t; s.className = erro ? 'erro' : ''; };
const baixar = (nome, url) => el('a', { href: url, download: nome }).click();
const baixarJSON = (nome, obj) => baixar(nome, URL.createObjectURL(new Blob([typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2)], { type: 'application/json' })));

status('carregando base, clipes, catálogo e texturas…');
const R = await carregar();
const cat = R.catalogo;
const st = E.criarEstado(E.gerar('WH-LAB0-0001', cat));
const SLOTS = Object.keys(D.roupas.slots);
const AJUSTES = D.rosto.grupos.flatMap((g) => MORPHS[g]);
const PREFERIDOS = ['Walking', 'Running', 'hunter_walk', 'hunter_jog', 'hunter_run', 'jog', 'run'];

// ------------------------------------------------------------------ cena e visualizador
const canvas = $('#vista');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.info.autoReset = false; // a comparação desenha até 4 vezes por quadro
renderer.debug.onShaderError = (gl, prog) => console.error('shader:', gl.getProgramInfoLog(prog));
const cena = new THREE.Scene();
const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight();
const chao = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a5f58, roughness: 1 }));
const grupoHunters = new THREE.Group();
cena.add(hemi, sol, chao, grupoHunters);
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
const orb = new OrbitControls(cam, canvas);
const LUZES = {
  neutra: { fundo: 0x3a3d42, hemi: [0xffffff, 0x50504c, 1.5], sol: [0xffffff, 1.6, [2, 4, 3]] },
  dia: { fundo: 0x9cc3e6, hemi: [0xcfe6ff, 0x6b5a3a, 1.1], sol: [0xfff1d6, 3.0, [4, 8, 3]] },
  entardecer: { fundo: 0x4e3f58, hemi: [0x8a7aa8, 0x3a2418, 0.7], sol: [0xff9a55, 2.6, [-5, 1.2, 2]] },
};
let luzAtual = 'neutra';
function luz(nome) {
  const L = LUZES[(luzAtual = nome)];
  cena.background = new THREE.Color(L.fundo);
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sol.color.set(L.sol[0]); sol.intensity = L.sol[1]; sol.position.set(...L.sol[2]);
}
luz('neutra');
// frente do Hunter = +Z (glTF). "jogo" = câmera alta e distante, aproximação da câmera da Build (sem contrato; ajustar quando houver)
const VISTAS = { frente: [0, 1.0, 4.4], perfil: [4.4, 1.0, 0], costas: [0, 1.0, -4.4], tresQuartos: [3.1, 1.3, 3.1], jogo: [0, 9, 9] };
function vista(nome) {
  if (nome === 'rosto') {
    const p = atual ? atual.mesh.skeleton.getBoneByName('Head').getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 1.6, 0);
    p.y += 0.08; orb.target.copy(p); cam.position.set(p.x, p.y + 0.02, p.z + 1.3);
  } else { orb.target.set(0, nome === 'jogo' ? 0.9 : 0.95, 0); cam.position.set(...VISTAS[nome]); }
  orb.update();
}
vista('tresQuartos');

// ------------------------------------------------------------------ Hunters montados
let atual = null, comp = [], seq = 0, msMontagem = 0;
const diag = { wireframe: false, regioes: false, lod: 0 };
const anim = { clipe: '', vel: 1, pausado: false, tempo: 0 };
const matRegioes = new THREE.MeshBasicMaterial({ vertexColors: true });

function descartar(h) {
  h.mat.userData.uniforms.uPaleta.value.dispose();
  h.decalques?.dispose();
  h.mat.dispose();
}
function corRegioes(geo) { // cor por região (TEXCOORD_1.x), ângulo áureo para regiões vizinhas contrastarem
  if (geo.attributes.color) return;
  const u = geo.attributes.uv1.array, c = new Float32Array((u.length / 2) * 3), cor = new THREE.Color();
  for (let v = 0; v < u.length / 2; v++) cor.setHSL(((Math.round(u[v * 2]) * 0.618) % 1), 0.65, 0.55).toArray(c, v * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
function aplicarDiag(h) {
  h.mat.wireframe = matRegioes.wireframe = diag.wireframe;
  if (diag.regioes) corRegioes(h.mesh.geometry);
  h.mesh.material = diag.regioes ? matRegioes : h.mat;
}
function aplicarClipe(h) {
  h.mixer.stopAllAction();
  const c = R.clipes.find((x) => x.name === anim.clipe);
  if (c) { const a = h.mixer.clipAction(c).play(); a.time = anim.tempo % c.duration; }
  atualizar(h, 0);
}
async function montar(id, lod = diag.lod) {
  const h = await montarHunter(id, { lod });
  h.mat = h.mesh.material;
  h.pecas = [...grupos(h.mesh.geometry)].map(([k, v]) => [k, v.length / 3]);
  aplicarDiag(h);
  aplicarClipe(h);
  return h;
}

// decalques (só o Hunter do visualizador; a galeria fica sem): ids fora do atlas são listados, não quebram
let atlas = null;
async function carregarAtlas() {
  const [json, zonas] = await Promise.all(['marcas/atlas_decalques.json', 'contratos/uv-zonas.json'].map((c) => fetch(c).then((r) => r.json())));
  const im = new Image(); im.src = 'marcas/' + json.imagem; await im.decode();
  atlas = { img: imagemParaRGBA(im), json, zonas };
}
function aplicarDecalques(h, id) {
  if (!atlas) return;
  const limpo = structuredClone(id), fora = [], tem = (x) => (atlas.json.itens[x] ? true : (fora.push(x), false));
  limpo.natural.marcas = limpo.natural.marcas.filter((d) => tem(d.tipo));
  for (const k of ['cicatrizes', 'tatuagens']) limpo.adquirido[k] = limpo.adquirido[k].filter((d) => tem(d.id));
  limpo.cosmetico.pinturas = limpo.cosmetico.pinturas.filter((d) => tem(d.id));
  if (limpo.cosmetico.sobrancelha && !tem(limpo.cosmetico.sobrancelha)) limpo.cosmetico.sobrancelha = null;
  h.foraDoAtlas = fora;
  const t0 = performance.now();
  try {
    const N = atlas.zonas.tamanho ?? 512;
    const tex = new THREE.CanvasTexture(paraCanvas(comporDecalques(limpo, atlas.img, atlas.json, atlas.zonas, h.mat.userData.uniforms.uPaleta.value.image), N));
    tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace;
    definirDecalques(h.mat, tex); h.decalques = tex;
  } catch (e) { h.foraDoAtlas.push(`erro: ${e.message}`); }
  h.msDecalques = performance.now() - t0;
}

async function remontar() {
  const id = st.atual, meu = ++seq;
  try {
    const v = E.validar(id, cat), t0 = performance.now();
    const h = await montar(id);
    if (meu !== seq) return descartar(h);
    if (st.ultimo === null) aplicarDecalques(h, id); // arrastando um slider: sem decalques (~10–80 ms); compõe ao soltar
    msMontagem = performance.now() - t0;
    if (atual) { grupoHunters.remove(atual.mesh); descartar(atual); }
    atual = h;
    if (!comp.length) grupoHunters.add(h.mesh);
    status(`${id.seed} · ${v.valido ? 'válida' : 'INVÁLIDA: ' + v.erros.join('; ')}${v.avisos.length ? ' · ' + v.avisos.join('; ') : ''}` +
      (h.pendentes.length ? ` · sem GLB: ${h.pendentes.join(', ')}` : ''), !v.valido);
  } catch (e) { status(`falha ao montar: ${e.message}`, true); console.warn(e); }
  $('#seed').value = st.atual.seed;
}

// ------------------------------------------------------------------ edição (manual) e painéis
function editar(caminho, valor, fechar = true) {
  E.aplicar(st, caminho, valor);
  if (fechar) { E.fechar(st); paineis(); }
  remontar();
}
const campo = (rotulo, ...entradas) => el('label', { className: 'campo' }, el('span', { textContent: rotulo }), ...entradas);
function seletor(caminho, opcoes, { mostrar = (v) => v, conv = (v) => v } = {}) {
  const atualV = mostrar(E.ler(st.atual, caminho)) ?? '';
  const s = el('select');
  for (const [v, t] of opcoes) s.append(el('option', { value: v ?? '', textContent: t, selected: (v ?? '') === atualV }));
  s.onchange = () => editar(caminho, conv(s.value === '' ? null : s.value));
  return s;
}
function slider(caminho, min, max, passo, padrao = 0) {
  const v = E.ler(st.atual, caminho) ?? padrao;
  const out = el('output', { value: v });
  const r = el('input', { type: 'range', min, max, step: passo, value: v });
  r.oninput = () => { out.value = r.value; editar(caminho, Number(r.value), false); };
  r.onchange = () => { E.fechar(st); paineis(); remontar(); };
  return [r, out];
}
const opcoesCat = (categoria, filtro = () => true) => ativos(cat, categoria).filter(filtro).map((it) => [it.id, it.nome || it.id]);
const nulo = (t = '— nenhum —') => [[null, t]];
function secao(titulo, trava, ...filhos) {
  const t = trava && el('input', { type: 'checkbox', checked: (st.atual.travas || []).includes(trava), title: `travar ${trava}` });
  if (t) t.onchange = () => { E.alternarTrava(st, trava); E.fechar(st); paineis(); };
  return el('fieldset', {}, el('legend', {}, titulo, ...(t ? [' ', el('label', { className: 'trava' }, t, '🔒')] : [])), ...filhos);
}

function painelManual() {
  const N = st.atual.natural, C = st.atual.cosmetico, sx = N.sexo === 'masculino' ? 'm' : 'f';
  const sexoOk = (it) => !it.sexo || it.sexo === 'u' || it.sexo === sx;
  const tinturas = opcoesCat('tinturas');
  const roupa = (slot) => {
    const p = C.roupas?.[slot], base = `cosmetico.roupas.${slot}`;
    const peca = el('select');
    for (const [v, t] of [...nulo('— sem peça —'), ...opcoesCat(D.roupas.slots[slot], sexoOk)]) peca.append(el('option', { value: v ?? '', textContent: t, selected: (v ?? '') === (p?.id ?? '') }));
    peca.onchange = () => editar(base, !peca.value ? undefined
      : p ? { ...p, id: peca.value } : { id: peca.value, cores: Object.fromEntries('ABC'.slice(0, CANAIS_POR_SLOT[slot]).split('').map((c, i) => [c, tinturas[i][0]])), estampa: null, desgaste: 0.2 });
    if (!p) return secao(slot, base, campo('peça', peca));
    return secao(slot, base, campo('peça', peca),
      ...'ABC'.slice(0, CANAIS_POR_SLOT[slot]).split('').map((c) => campo(`cor ${c}`, seletor(`${base}.cores.${c}`, tinturas))),
      campo('estampa', seletor(`${base}.estampa`, [...nulo(), ...D.roupas.estampa.ids.map((e) => [e, e])])),
      campo('desgaste', ...slider(`${base}.desgaste`, 0, 1, 0.01)));
  };
  const marcas = el('div', {}, ...N.marcas.map((m, i) => el('div', { className: 'linha' }, `${m.tipo} (${m.intensidade})`,
    el('button', { textContent: '×', title: 'remover', onclick: () => editar('natural.marcas', N.marcas.filter((_, j) => j !== i)) }))));
  const nova = seletor('_novaMarca', [[null, '+ marca natural…'], ...opcoesCat('marcas_naturais')], { conv: (v) => v });
  nova.onchange = () => nova.value && editar('natural.marcas', [...N.marcas, { tipo: nova.value, intensidade: 0.6 }]);
  const adq = [...st.atual.adquirido.cicatrizes, ...st.atual.adquirido.tatuagens, ...C.pinturas].map((d) => `${d.id} @ ${d.zona}`);
  const armaduras = opcoesCat('armaduras');
  return [
    secao('Corpo', null,
      campo('sexo', seletor('natural.sexo', [['masculino', 'masculino'], ['feminino', 'feminino']])),
      campo('idade', ...slider('natural.idade', 18, 70, 1)),
      campo('tipo', seletor('natural.corpo.tipo', ['magro', 'atletico', 'musculoso', 'robusto', 'pesado'].map((t) => [t, t]))),
      campo('massa', ...slider('natural.corpo.massa', -1, 1, 0.01)), campo('gordura', ...slider('natural.corpo.gordura', -1, 1, 0.01)),
      campo('altura (m)', ...slider('natural.altura_m', 1.45, 1.95, 0.005)),
      ...['pernas', 'bracos', 'ombros', 'cabeca'].map((p) => campo(p, ...slider(`natural.proporcoes.${p}`, 0.9, 1.1, 0.005, 1)))),
    secao('Rosto', 'natural.rosto', campo('preset', seletor('natural.rosto.preset', opcoesCat('rostos', sexoOk))),
      ...AJUSTES.map((m) => campo(m, ...slider(`natural.rosto.ajustes.${m}`, -1, 1, 0.01)))),
    secao('Pele e olhos', 'natural.pele', campo('tom', seletor('natural.pele.tom', opcoesCat('peles'))),
      campo('subtom', seletor('natural.pele.subtom', ['frio', 'neutro', 'quente', 'oliva'].map((t) => [t, t]))),
      campo('olhos', seletor('natural.olhos', opcoesCat('olhos'))),
      campo('olho direito', seletor('natural.olhoDireito', [...nulo('— igual —'), ...opcoesCat('olhos')], { conv: (v) => v ?? undefined }))),
    secao('Cabelo, barba e sobrancelha', 'natural.cabelo',
      campo('textura', seletor('natural.cabelo.textura', ['liso', 'ondulado', 'cacheado', 'crespo'].map((t) => [t, t]))),
      ...['eumelanina', 'feomelanina', 'grisalho'].map((p) => campo(p, ...slider(`natural.cabelo.${p}`, 0, 1, 0.01))),
      campo('penteado', seletor('cosmetico.penteado', [...nulo(), ...opcoesCat('penteados', sexoOk)])),
      campo('tintura', seletor('cosmetico.tintura', [...nulo(), ...tinturas], { mostrar: (v) => v?.id, conv: (v) => (v ? { id: v, intensidade: 1 } : null) })),
      campo('barba', seletor('cosmetico.barba', [...nulo(), ...opcoesCat('barbas', sexoOk)])),
      campo('sombra de barba', ...slider('cosmetico.sombraBarba', 0, 1, 0.01)),
      campo('sobrancelha', seletor('cosmetico.sobrancelha', opcoesCat('sobrancelhas')))),
    secao('Marcas', 'natural.marcas', marcas, nova, el('small', { textContent: adq.length ? `adquiridas/pinturas (só acréscimo): ${adq.join(', ')}` : 'sem cicatrizes, tatuagens ou pinturas' })),
    ...SLOTS.map(roupa),
    secao('Armaduras de teste', null, campo('peça', seletor('cosmetico.armaduras.teste', [...nulo(armaduras.length ? '— nenhuma —' : '(catálogo sem armaduras de teste)'), ...armaduras], { conv: (v) => v ?? undefined }))),
  ];
}

// ------------------------------------------------------------------ procedural: galeria, travas, comparação
const gal = [];
async function retrato(id, w = 128, hh = 160) { // reutiliza o renderer da página: desenha no canto e copia no mesmo tarefa
  const h = await montar(id, 0);
  h.mixer.stopAllAction(); atualizar(h, 0); // retrato sempre na pose neutra
  const c2 = el('canvas', { width: w, height: hh }), pr = renderer.getPixelRatio(), H = renderer.domElement.height;
  const antes = grupoHunters.children.slice();
  grupoHunters.clear(); grupoHunters.add(h.mesh);
  const camR = new THREE.PerspectiveCamera(28, w / hh, 0.1, 20); camR.position.set(1.7, 1.3, 3.6); camR.lookAt(0, 0.93, 0);
  renderer.setScissorTest(true); renderer.setViewport(0, 0, w, hh); renderer.setScissor(0, 0, w, hh);
  renderer.render(cena, camR);
  c2.getContext('2d').drawImage(renderer.domElement, 0, H - hh * pr, w * pr, hh * pr, 0, 0, w, hh);
  grupoHunters.clear(); grupoHunters.add(...antes);
  descartar(h);
  return c2.toDataURL('image/png');
}
async function gerarGaleria(n, semente) {
  gal.length = 0;
  for (const id of E.gerarGaleria(n, semente, cat, st.atual.travas?.length ? st.atual : null)) gal.push({ id, url: await retrato(id), sel: false });
  paineis();
}
async function comparar(ids) {
  for (const h of comp) descartar(h);
  comp = [];
  for (const id of ids.slice(0, 4)) comp.push(await montar(id));
  grupoHunters.clear(); grupoHunters.add(...(comp.length ? comp : [atual]).map((h) => h.mesh));
  paineis();
}

function painelProcedural() {
  const sem = el('input', { value: $('#procSemente')?.value || 'WH-LOTE-0001', id: 'procSemente', size: 14 });
  const n = el('input', { type: 'number', min: 1, max: 64, value: $('#procN')?.value || 8, id: 'procN' });
  const seed = el('input', { value: st.atual.seed, size: 14 });
  const travas = E.TRACOS.map((t) => el('label', { className: 'trava' }, el('input', { type: 'checkbox', checked: (st.atual.travas || []).includes(t),
    onchange: () => { E.alternarTrava(st, t); E.fechar(st); paineis(); } }), t.replace(/^(natural|cosmetico)\./, '')));
  const sel = gal.filter((g) => g.sel);
  return [
    secao('Gerar', null, campo('semente do lote', sem), campo('quantos (1–64)', n),
      el('button', { textContent: 'Gerar galeria', onclick: () => gerarGaleria(Number(n.value), sem.value) }),
      campo('seed', seed), el('button', { textContent: 'Reproduzir seed', onclick: () => {
        try { E.substituir(st, E.gerar(seed.value.trim().toUpperCase(), cat)); paineis(); remontar(); } catch (e) { status(e.message, true); } } }),
      el('button', { textContent: 'Regerar o resto (mantém travas)', onclick: () => { E.substituir(st, E.regerarResto(st.atual, cat)); paineis(); remontar(); } })),
    secao('Travas por traço', null, el('div', { className: 'travas' }, ...travas)),
    secao(`Galeria (${gal.length})`, null,
      el('div', { className: 'botoes' },
        el('button', { textContent: `Comparar ${sel.length} (2–4)`, disabled: sel.length < 2 || sel.length > 4, onclick: () => comparar(sel.map((g) => g.id)) }),
        el('button', { textContent: 'Sair da comparação', disabled: !comp.length, onclick: () => comparar([]) }),
        el('button', { textContent: 'Exportar lote JSON', disabled: !gal.length, onclick: () => baixarJSON('lote.json', gal.map((g) => g.id)) })),
      el('div', { className: 'galeria' }, ...gal.map((g) => el('figure', {},
        el('img', { src: g.url, title: 'abrir no visualizador', onclick: () => { E.substituir(st, g.id); paineis(); remontar(); } }),
        el('figcaption', {}, el('input', { type: 'checkbox', checked: g.sel, onchange: (e) => { g.sel = e.target.checked; paineis(); } }), g.id.seed),
        el('a', { textContent: 'PNG', href: g.url, download: `${g.id.seed}.png` }))))),
  ];
}

function trocarClipe(nome) { anim.clipe = nome; anim.tempo = 0; anim.pausado = false; for (const h of [atual, ...comp]) h && aplicarClipe(h); paineis(); }
function painelVisualizador() {
  const clipe = el('select');
  clipe.append(el('option', { value: '', textContent: 'pose neutra' }));
  const pref = R.clipes.filter((c) => PREFERIDOS.includes(c.name)), resto = R.clipes.filter((c) => !PREFERIDOS.includes(c.name));
  for (const [rot, lista] of [['locomoção', pref], [`todos (${R.clipes.length})`, resto]]) clipe.append(el('optgroup', { label: rot }, ...lista.map((c) => el('option', { value: c.name, textContent: c.name, selected: c.name === anim.clipe }))));
  const trocar = trocarClipe;
  clipe.onchange = () => trocar(clipe.value);
  const dur = R.clipes.find((c) => c.name === anim.clipe)?.duration || 0;
  const linha = el('input', { type: 'range', min: 0, max: dur, step: 0.001, value: anim.tempo, id: 'linhaTempo', disabled: !dur });
  linha.oninput = () => { anim.pausado = true; anim.tempo = Number(linha.value); for (const h of [atual, ...comp]) if (h) { const a = h.mixer.existingAction(anim.clipe); if (a) a.time = anim.tempo; atualizar(h, 0); } };
  const vel = el('input', { type: 'range', min: 0, max: 2, step: 0.05, value: anim.vel });
  const velOut = el('output', { value: anim.vel });
  vel.oninput = () => { anim.vel = velOut.value = Number(vel.value); };
  const luzSel = el('select', { onchange: (e) => luz(e.target.value) }, ...Object.keys(LUZES).map((k) => el('option', { value: k, textContent: k, selected: k === luzAtual })));
  return [
    secao('Câmera', null, el('div', { className: 'botoes' }, ...[['frente', 'Frente'], ['perfil', 'Perfil'], ['costas', 'Costas'], ['tresQuartos', '3/4'], ['rosto', 'Rosto'], ['jogo', 'Câmera de jogo']]
      .map(([k, t]) => el('button', { textContent: t, onclick: () => vista(k) })))),
    secao('Iluminação', null, campo('luz', luzSel)),
    secao('Animação', null, el('div', { className: 'botoes' }, el('button', { textContent: 'Pose neutra', onclick: () => trocar('') }),
      ...pref.map((c) => el('button', { textContent: c.name, onclick: () => trocar(c.name) }))),
      campo('clipe', clipe), campo('velocidade', vel, velOut),
      el('button', { textContent: anim.pausado ? '▶ continuar' : '❚❚ pausar', onclick: () => { anim.pausado = !anim.pausado; paineis(); } }),
      campo('tempo', linha, el('output', { id: 'tempoOut', value: `${anim.tempo.toFixed(2)} / ${dur.toFixed(2)} s` }))),
  ];
}

function painelDiagnostico() {
  const chk = (k, t) => el('label', { className: 'trava' }, el('input', { type: 'checkbox', checked: diag[k], onchange: (e) => { diag[k] = e.target.checked; for (const h of [atual, ...comp]) h && aplicarDiag(h); } }), t);
  const lod = el('select', { onchange: (e) => { diag.lod = Number(e.target.value); remontar(); } }, ...[0, 1, 2].map((l) => el('option', { value: l, textContent: `LOD${l}`, selected: diag.lod === l })));
  return [secao('Diagnóstico', null, chk('wireframe', 'wireframe'), chk('regioes', 'regiões (cor por região)'), campo('LOD', lod), el('pre', { id: 'diag' }))];
}

let bench = null, benchP = PADRAO;
function painelMultidao() {
  const ns = el('input', { value: benchP.ns.join(','), size: 18 }), aq = el('input', { type: 'number', value: benchP.aquecer, min: 0 }), me = el('input', { type: 'number', value: benchP.medir, min: 1 });
  const lod = el('select', {}, ...['auto', '0', '1', '2'].map((l) => el('option', { value: l, textContent: l, selected: l === benchP.lod })));
  const modos = ['fundido', 'multi'].map((m) => el('input', { type: 'checkbox', checked: benchP.modos.includes(m), value: m }));
  return [secao('Multidão (bench)', null, campo('Hunters', ns), campo('aquecer (s)', aq), campo('medir (s)', me), campo('LOD', lod),
    el('div', {}, ...modos.map((m) => el('label', { className: 'trava' }, m, m.value === 'multi' ? 'multi-malha (S2)' : 'fundido'))),
    el('button', { textContent: 'Rodar bench', onclick: () => rodar({ ns: ns.value.split(',').map(Number).filter((x) => x > 0), aquecer: Number(aq.value), medir: Number(me.value), lod: lod.value, modos: modos.filter((m) => m.checked).map((m) => m.value) }) }),
    el('button', { textContent: 'Exportar resultado JSON', disabled: !bench, onclick: () => baixarJSON('bench-hunters.json', bench) }),
    el('p', { className: 'nota', textContent: 'Os números valem só para a máquina e o navegador em que rodaram (ver "gpu" no JSON). Headless/SwiftShader não mede a GPU real.' }),
    el('pre', { id: 'benchOut', textContent: bench ? tabelaBench(bench) : '' }))];
}
const tabelaBench = (b) => ['modo     n   fps   p95ms cpu ms  calls     tri ms/H', ...b.resultados.map((r) =>
  `${r.modo.padEnd(8)} ${String(r.n).padStart(3)} ${String(r.fpsMedio).padStart(5)} ${String(r.msQuadroP95).padStart(6)} ${String(r.msCpuMedio).padStart(6)} ${String(r.drawCalls).padStart(6)} ${String(r.triangulos).padStart(7)} ${r.msMontagemPorHunter}`)].join('\n');
let benchRodando = false;
async function rodar(P) {
  benchRodando = true; benchP = { ...PADRAO, ...P };
  aba('multidao');
  try { bench = await rodarBench(renderer, R, P, (t) => { $('#benchOut').textContent = t; status(`bench: ${t}`); }); status('bench pronto (window.__bench)'); }
  catch (e) { status(`bench falhou: ${e.message}`, true); console.error(e); }
  benchRodando = false;
  paineis(); remontar();
}

// ------------------------------------------------------------------ abas, barra e laço
const ABAS = { manual: ['Manual', painelManual], procedural: ['Procedural', painelProcedural], visualizador: ['Visualizador', painelVisualizador],
  diagnostico: ['Diagnóstico', painelDiagnostico], multidao: ['Multidão', painelMultidao] };
let abaAtual = 'manual';
function aba(k) { abaAtual = k; paineis(); }
function paineis() {
  $('#abas').replaceChildren(...Object.entries(ABAS).map(([k, [t]]) => el('button', { textContent: t, className: k === abaAtual ? 'ativa' : '', onclick: () => aba(k) })));
  const rolagem = $('#conteudo').scrollTop;
  $('#conteudo').replaceChildren(...ABAS[abaAtual][1]());
  $('#conteudo').scrollTop = rolagem;
  $('#desfazer').disabled = !st.passado.length; $('#refazer').disabled = !st.futuro.length;
}
const desfazerRefazer = (f) => { if (f(st)) { paineis(); remontar(); } };
$('#desfazer').onclick = () => desfazerRefazer(E.desfazer);
$('#refazer').onclick = () => desfazerRefazer(E.refazer);
addEventListener('keydown', (e) => {
  if (!e.ctrlKey || e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if (e.key === 'z') { e.preventDefault(); desfazerRefazer(E.desfazer); } else if (e.key === 'y') { e.preventDefault(); desfazerRefazer(E.refazer); }
});
$('#copiar').onclick = () => navigator.clipboard.writeText(st.atual.seed).then(() => status(`seed ${st.atual.seed} copiada`), () => $('#seed').select());
$('#exportar').onclick = () => baixarJSON(`${st.atual.seed}.json`, E.exportarJSON(st.atual));
$('#png').onclick = async () => baixar(`${st.atual.seed}.png`, await retrato(st.atual, 384, 480));
$('#importar').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { E.substituir(st, E.importarJSON(await f.text(), cat)); paineis(); remontar(); } catch (err) { status(err.message, true); }
};

function ajustar() {
  const r = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
}
addEventListener('resize', ajustar);
ajustar();

const medida = { quadros: 0, t0: performance.now(), cpu: 0, fps: 0, ms: 0, msCpu: 0 };
let antes = performance.now();
function desenhar() {
  const tam = renderer.getSize(new THREE.Vector2()), lista = comp.length ? comp : atual ? [atual] : [];
  renderer.info.reset();
  renderer.setScissorTest(true);
  const vw = tam.x / Math.max(1, lista.length);
  (lista.length ? lista : [null]).forEach((h, i) => { // comparação: mesma câmera, mesmo clipe, uma fatia da tela para cada um
    for (const x of lista) x.mesh.visible = x === h;
    renderer.setViewport(i * vw, 0, vw, tam.y); renderer.setScissor(i * vw, 0, vw, tam.y);
    cam.aspect = vw / tam.y; cam.updateProjectionMatrix();
    renderer.render(cena, cam);
  });
}
function laco(t) {
  requestAnimationFrame(laco);
  if (benchRodando) return;
  const dt = Math.min(0.1, (t - antes) / 1000); antes = t;
  const c0 = performance.now();
  orb.update();
  if (!anim.pausado && anim.clipe) {
    for (const h of comp.length ? comp : atual ? [atual] : []) atualizar(h, dt * anim.vel);
    const a = (comp[0] || atual)?.mixer.existingAction(anim.clipe);
    if (a) { anim.tempo = a.time; const l = $('#linhaTempo'); if (l) { l.value = a.time; $('#tempoOut').value = `${a.time.toFixed(2)} / ${a.getClip().duration.toFixed(2)} s`; } }
  }
  desenhar();
  medida.cpu += performance.now() - c0; medida.quadros++;
  if (t - medida.t0 >= 1000) {
    Object.assign(medida, { fps: (medida.quadros * 1000) / (t - medida.t0), ms: (t - medida.t0) / medida.quadros, msCpu: medida.cpu / medida.quadros, quadros: 0, cpu: 0, t0: t });
    mostrarDiag();
  }
}
function mostrarDiag() {
  const d = $('#diag');
  globalThis.__lab.diag = { fps: medida.fps, ms: medida.ms, msCpu: medida.msCpu, calls: renderer.info.render.calls, triangulos: renderer.info.render.triangles,
    hunters: (comp.length ? comp : [atual]).length, pecas: atual?.pecas };
  if (!d || !atual) return;
  const ocultas = [...new Set(Object.values(st.atual.cosmetico.roupas || {}).flatMap((p) => buscar(cat, p.id)?.item.regioesOcultas || []))].sort((a, b) => a - b);
  const mem = performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} MiB` : 'n/d (só Chromium)';
  d.textContent = [`FPS ${medida.fps.toFixed(1)} · ${medida.ms.toFixed(2)} ms/quadro · CPU ${medida.msCpu.toFixed(2)} ms`,
    `draw calls ${renderer.info.render.calls} · triângulos ${renderer.info.render.triangles} · programas ${renderer.info.programs.length}`,
    `geometrias ${renderer.info.memory.geometries} · texturas ${renderer.info.memory.textures} · memória JS ${mem}`,
    `montagem ${msMontagem.toFixed(1)} ms (decalques ${atual.msDecalques?.toFixed(1) ?? '–'}) · LOD${diag.lod} · ${atual.stats.vertices} vértices · ${(atual.stats.bytes / 1024).toFixed(0)} KiB`,
    'triângulos por peça:', ...atual.pecas.map(([k, n]) => `  ${k.padEnd(12)} ${n}`),
    `regiões ocultas: ${ocultas.length ? ocultas.map((r) => REGIOES.regioes[r] ?? r).join(', ') : 'nenhuma'}`,
    `sem GLB (pendentes): ${atual.pendentes.join(', ') || 'nenhum'}`,
    `decalques fora do atlas: ${atual.foraDoAtlas?.join(', ') || 'nenhum'}`,
    `catálogo: ${R.indice}`].join('\n');
}

globalThis.__lab = { estado: st, R, renderer, cena, cam, grupo: grupoHunters, diagOpcoes: diag, gerarGaleria, comparar, aba, vista, luz, remontar, trocarClipe, paineis, galeria: gal, get atual() { return atual; }, get comp() { return comp; } };
paineis();
await carregarAtlas().catch((e) => console.warn('atlas de decalques indisponível:', e.message));
await remontar();
requestAnimationFrame(laco);
globalThis.__lab.pronto = true;
if (new URLSearchParams(location.search).get('bench') === '1') rodar(parametrosDaURL());
