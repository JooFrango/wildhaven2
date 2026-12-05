// Núcleo do montador dos Hunters V01: só arrays tipados, sem three.js. Roda no Node, no navegador e em Worker.
// Matrizes 4×4 em Float64Array(16), coluna-major (mesma ordem do glTF e do three.js).
// Espaço: glTF (Y para cima, frente +Z), metros, pose de bind do V05.

/** Os 19 ossos do contrato, na ordem canônica (a do skin do V05). skinIndex usa esta ordem. */
export const ESQUELETO = ['Hips', 'Spine02', 'Spine', 'neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
const J = Object.fromEntries(ESQUELETO.map((n, i) => [n, i]));

/** Linhas da paleta (contratos/cor.json). */
export const LINHAS = { pele: 0, olhos: 1, labios: 2, cabelo: 3, barba: 4, sobrancelha: 5, roupa_intima: 6,
  camisa: 7, calca: 10, botas: 13, luvas: 15, armadura: 17, tatuagem: 20, pintura: 21, cicatriz: 22, olho_direito: 23 };
export const CANAIS_POR_SLOT = { camisa: 3, calca: 3, botas: 2, luvas: 2, armadura: 3, cabelo: 1, barba: 1 };

// Cadeias das proporções: o osso cuja translação local é escalada.
const CADEIAS = {
  pernas: ['LeftLeg', 'LeftFoot', 'RightLeg', 'RightFoot'],
  bracos: ['LeftForeArm', 'LeftHand', 'RightForeArm', 'RightHand'],
  ombros: ['LeftArm', 'RightArm'],
};
const ALTURA_BASE = 1.70;
const CABECA_MAX = 0.04;

// ------------------------------------------------------------------ matrizes

export function compor(t, q, s) {
  const [x, y, z, w] = q, [sx, sy, sz] = s;
  const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return Float64Array.of(
    (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
    (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
    (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
    t[0], t[1], t[2], 1);
}

export function mul(a, b) {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}

export function inv(m) {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  return Float64Array.of(
    (a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d,
    (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
    (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d,
    (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d);
}

const ponto = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

/** Cinemática direta: matrizes de mundo (espaço da armadura) a partir dos TRS locais. Pais vêm antes dos filhos. */
export function mundo(bind, t = bind.t, s = bind.s) {
  const W = [];
  for (let j = 0; j < ESQUELETO.length; j++) {
    const L = compor(t[j], bind.r[j], s[j]);
    W[j] = bind.pais[j] < 0 ? L : mul(W[bind.pais[j]], L);
  }
  return W;
}

// ------------------------------------------------------------------ GLB

const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TIPOS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

// Lê count elementos de n componentes de uma bufferView (bin é uma cópia alinhada, byteOffset 0).
function lerView(json, bin, bvi, offset, tipo, count, n, div = 1) {
  const T = TIPOS[tipo], bv = json.bufferViews[bvi];
  const base = (bv.byteOffset || 0) + (offset || 0), stride = bv.byteStride || n * T.BYTES_PER_ELEMENT;
  if (stride === n * T.BYTES_PER_ELEMENT && base % T.BYTES_PER_ELEMENT === 0 && div === 1) return new T(bin.buffer, base, count * n);
  const out = new Float64Array(count * n), dv = new DataView(bin.buffer);
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[tipo];
  for (let k = 0; k < count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](base + k * stride + c * T.BYTES_PER_ELEMENT, true) / div;
  return out;
}

/** Accessor como array do tipo Saida (normalizado se for Float32Array), com suporte a sparse (o exportador do Blender usa nos morphs). */
function accessor(json, bin, i, Saida) {
  const a = json.accessors[i], n = COMP[a.type];
  const div = a.normalized && Saida === Float32Array ? NORM[a.componentType] : 1;
  const out = new (Saida || TIPOS[a.componentType])(a.count * n);
  if (a.bufferView !== undefined) out.set(lerView(json, bin, a.bufferView, a.byteOffset, a.componentType, a.count, n, div));
  if (a.sparse) {
    const s = a.sparse;
    const idx = lerView(json, bin, s.indices.bufferView, s.indices.byteOffset, s.indices.componentType, s.count, 1);
    const val = lerView(json, bin, s.values.bufferView, s.values.byteOffset, a.componentType, s.count, n, div);
    for (let k = 0; k < s.count; k++) for (let c = 0; c < n; c++) out[idx[k] * n + c] = val[k * n + c];
  }
  return out;
}

/**
 * Lê um GLB skinned do contrato (ArrayBuffer ou view). Devolve
 * { json, primitivas: [geom], bind: {nomes, pais, t, r, s}, ibm: [Float64Array(16)], jointDeltas }.
 * geom = { n, position, normal, uv, uv1, skinIndex (ordem ESQUELETO), skinWeight, index: Uint32Array,
 *          morphs: [{ nome, delta }], material: '<familia>' }.
 */
export function lerGlb(dados) {
  const u8 = dados instanceof ArrayBuffer ? new Uint8Array(dados) : new Uint8Array(dados.buffer, dados.byteOffset, dados.byteLength);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('não é GLB');
  const lenJson = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + lenJson)));
  // cópia alinhada do bloco binário
  const binLen = dv.getUint32(20 + lenJson, true);
  const bin = new Uint8Array(binLen); bin.set(u8.subarray(28 + lenJson, 28 + lenJson + binLen));

  const skin = json.skins?.[0];
  if (!skin) throw new Error('GLB sem skin');
  const nomesSkin = skin.joints.map((i) => json.nodes[i].name);
  const remap = nomesSkin.map((n) => { if (!(n in J)) throw new Error(`osso fora do contrato: ${n}`); return J[n]; });

  // bind local na ordem canônica
  const noPorNome = Object.fromEntries(json.nodes.map((n, i) => [n.name, i]));
  const paiDe = new Map();
  json.nodes.forEach((n, i) => (n.children || []).forEach((c) => paiDe.set(c, i)));
  const bind = { nomes: ESQUELETO, pais: [], t: [], r: [], s: [] };
  for (const nome of ESQUELETO) {
    const no = json.nodes[noPorNome[nome]];
    const p = paiDe.get(noPorNome[nome]);
    bind.pais.push(p !== undefined && json.nodes[p].name in J ? J[json.nodes[p].name] : -1);
    bind.t.push(Float64Array.from(no.translation || [0, 0, 0]));
    bind.r.push(Float64Array.from(no.rotation || [0, 0, 0, 1]));
    bind.s.push(Float64Array.from(no.scale || [1, 1, 1]));
  }
  const ibmBruto = accessor(json, bin, skin.inverseBindMatrices, Float64Array);
  const ibm = [];
  remap.forEach((c, k) => { ibm[c] = ibmBruto.slice(k * 16, k * 16 + 16); });

  const primitivas = [];
  for (const m of json.meshes) {
    const nomesMorph = m.extras?.targetNames || [];
    for (const p of m.primitives) {
      const A = p.attributes;
      const n = json.accessors[A.POSITION].count;
      const ji = accessor(json, bin, A.JOINTS_0, Uint16Array);
      for (let k = 0; k < ji.length; k++) ji[k] = remap[ji[k]];
      const matNome = p.material !== undefined ? json.materials[p.material].name || '' : '';
      primitivas.push({
        n,
        position: accessor(json, bin, A.POSITION, Float32Array),
        normal: A.NORMAL !== undefined ? accessor(json, bin, A.NORMAL, Float32Array) : null,
        uv: A.TEXCOORD_0 !== undefined ? accessor(json, bin, A.TEXCOORD_0, Float32Array) : new Float32Array(n * 2),
        uv1: A.TEXCOORD_1 !== undefined ? accessor(json, bin, A.TEXCOORD_1, Float32Array) : new Float32Array(n * 2),
        skinIndex: ji,
        skinWeight: accessor(json, bin, A.WEIGHTS_0, Float32Array),
        index: p.indices !== undefined ? accessor(json, bin, p.indices, Uint32Array) : Uint32Array.from({ length: n }, (_, i) => i),
        morphs: (p.targets || []).map((t, k) => ({ nome: nomesMorph[k], delta: accessor(json, bin, t.POSITION, Float32Array) })),
        material: matNome.startsWith('mat:') ? matNome.slice(4) : matNome,
      });
    }
  }
  let jd = json.meshes[0]?.extras?.jointDeltas ?? null;
  if (typeof jd === 'string') jd = JSON.parse(jd);
  return { json, bin, primitivas, bind, ibm, jointDeltas: jd };
}

const CAMINHO = { translation: 'position', rotation: 'quaternion', scale: 'scale' };

/** Animações de um GLB (de lerGlb) como objetos simples: [{ name, tracks: [{ name: 'Osso.quaternion', times, values, interpolacao }] }]. */
export function lerAnimacoes({ json, bin }) {
  return (json.animations || []).map((a) => ({
    name: a.name,
    tracks: a.channels.map((c) => {
      const sm = a.samplers[c.sampler];
      if (sm.interpolation === 'CUBICSPLINE') throw new Error(`CUBICSPLINE não suportado: ${a.name}`);
      return { name: `${json.nodes[c.target.node].name}.${CAMINHO[c.target.path]}`, times: accessor(json, bin, sm.input, Float32Array),
        values: accessor(json, bin, sm.output, Float32Array), interpolacao: sm.interpolation || 'LINEAR' };
    }),
  }));
}

// ------------------------------------------------------------------ pesos de morph

const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const rampaIdade = (x, a, b) => lim((x - a) / (b - a), 0, 1);

/**
 * Pesos de morph da identidade: { nome: peso }. Corpo (sexo, tipo, massa, gordura), rosto (preset + ajustes,
 * presos em [-1, 1]) e idade (madura: rampa 35–55 anos; idosa: 55–70). Os corpo_f_* só valem com sexo feminino
 * e os corpo_m_* só com masculino. catalogos: catálogo de src/core/catalogo.js (usa porId) ou { rostos: json }.
 */
export function resolverPesos(identidade, catalogos) {
  const N = identidade.natural, pesos = {};
  const fem = N.sexo === 'feminino', s = fem ? 'f' : 'm';
  if (fem) pesos.corpo_sexo_feminino = 1;
  if (N.corpo.tipo !== 'atletico') pesos[`corpo_${s}_${N.corpo.tipo}`] = 1;
  if (N.corpo.massa) pesos.corpo_massa = lim(N.corpo.massa, -1, 1);
  if (N.corpo.gordura) pesos.corpo_gordura = lim(N.corpo.gordura, -1, 1);
  const id = String(N.rosto?.preset || '').toLowerCase();
  const preset = catalogos?.porId?.get(id)?.item ?? catalogos?.rostos?.itens?.find((it) => it.id === id);
  if (N.rosto?.preset && !preset) throw new Error(`rosto desconhecido: ${N.rosto.preset}`);
  const pm = preset?.pesosMorph || {}, aj = N.rosto?.ajustes || {};
  for (const m of new Set([...Object.keys(pm), ...Object.keys(aj)])) {
    if (m.startsWith('corpo_') || m.startsWith('idade_')) continue; // rosto não mexe em corpo nem idade
    const v = lim((pm[m] || 0) + (aj[m] || 0), -1, 1);
    if (v) pesos[m] = v;
  }
  const madura = rampaIdade(N.idade, 35, 55), idosa = rampaIdade(N.idade, 55, 70);
  if (madura) pesos.idade_madura = madura;
  if (idosa) pesos.idade_idosa = idosa;
  return pesos;
}

/** Posições com os morphs assados: base + Σ peso × delta. Morphs ausentes na geometria (LOD) são ignorados. */
export function bakeMorphs(geom, pesos) {
  const out = Float32Array.from(geom.position);
  for (const { nome, delta } of geom.morphs) {
    const w = pesos[nome];
    if (!w) continue;
    for (let i = 0; i < out.length; i++) out[i] += w * delta[i];
  }
  return out;
}

// ------------------------------------------------------------------ esqueleto e rebind

/**
 * Adapta o esqueleto do V05 ao Hunter.
 * 1. Soma Σ peso × jointDeltas (Blender: (x, y, z) -> glTF (x, z, -y)) às posições de mundo das juntas -> bind "morfado".
 * 2. Proporções: escala as translações locais de pernas/braços/ombros; altura = escala uniforme altura/1,70 em Hips;
 *    cabeça = escala uniforme de Head, presa em ±4%. Hips sobe/desce para os pés continuarem no chão.
 * Devolve { local: {t, r, s}, novo, antigo, ibm, k }:
 *   novo = matrizes de bind finais; ibm = inversas de novo;
 *   antigo = bind morfado com o alongamento dos segmentos embutido (rebind usa M = novo · antigo⁻¹);
 *   k = altura de Hips no bind novo / no bind do V05 (fator da trilha .position de Hips).
 */
export function adaptarEsqueleto(bind, jointDeltas, pesos, identidade) {
  const n = ESQUELETO.length, W0 = mundo(bind);
  // 1. deltas de juntas (espaço de mundo do bind)
  const P = W0.map((m) => [m[12], m[13], m[14]]);
  if (jointDeltas) for (const [morph, ossos] of Object.entries(jointDeltas)) {
    const w = pesos[morph];
    if (!w) continue;
    for (const [osso, [x, y, z]] of Object.entries(ossos)) {
      const p = P[J[osso]];
      if (!p) continue;
      p[0] += w * x; p[1] += w * z; p[2] -= w * y;
    }
  }
  const t1 = [], W1 = [];
  for (let j = 0; j < n; j++) {
    const pai = bind.pais[j];
    t1[j] = pai < 0 ? Float64Array.from(P[j]) : Float64Array.from(ponto(inv(W1[pai]), ...P[j]));
    const L = compor(t1[j], bind.r[j], bind.s[j]);
    W1[j] = pai < 0 ? L : mul(W1[pai], L);
  }
  // 2. proporções, altura e cabeça
  const N = identidade.natural, pr = N.proporcoes || {};
  const f = (N.altura_m ?? ALTURA_BASE) / ALTURA_BASE;
  const t2 = t1.map((t) => Float64Array.from(t)), s2 = bind.s.map((s) => Float64Array.from(s));
  const esticar = new Map(); // osso pai -> fator do segmento até o filho
  for (const [chave, ossos] of Object.entries(CADEIAS)) {
    const p = pr[chave] ?? 1;
    if (p === 1) continue;
    for (const nome of ossos) {
      const j = J[nome];
      for (let c = 0; c < 3; c++) t2[j][c] *= p;
      esticar.set(bind.pais[j], { p, filho: j });
    }
  }
  const h = J.Hips, c = 1 + lim((pr.cabeca ?? 1) - 1, -CABECA_MAX, CABECA_MAX);
  for (let i = 0; i < 3; i++) { t2[h][i] *= f; s2[h][i] *= f; s2[J.Head][i] *= c; }
  const W2 = mundo(bind, t2, s2);
  // pés no chão: a junta do pé fica na altura f × altura no bind morfado
  const pe = (W) => (W[J.LeftFoot][13] + W[J.RightFoot][13]) / 2;
  const dy = f * pe(W1) - pe(W2);
  t2[h][1] += dy;
  for (const m of W2) m[13] += dy; // o pai de Hips é a identidade: subir Hips sobe todo o mundo
  // alongamento ao longo do segmento: S = I + (p − 1) d dᵀ no espaço local do osso pai; antigo = W1 · S⁻¹
  const antigo = W1.map((m, j) => {
    const e = esticar.get(j);
    if (!e) return m;
    const d = t1[e.filho], len = Math.hypot(d[0], d[1], d[2]), u = [d[0] / len, d[1] / len, d[2] / len];
    const a = 1 / e.p - 1, Si = new Float64Array(16);
    for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) Si[col * 4 + row] = (col === row ? 1 : 0) + a * u[row] * u[col];
    Si[15] = 1;
    return mul(m, Si);
  });
  return { local: { t: t2, r: bind.r, s: s2 }, novo: W2, antigo, ibm: W2.map(inv), k: W2[h][13] / W0[h][13] };
}

/** Fator k da trilha .position de Hips (perna do Hunter / perna do V05). Precisa do bind do V05 (ou da base). */
export const fatorHips = (identidade, bind, jointDeltas = null, pesos = {}) => adaptarEsqueleto(bind, jointDeltas, pesos, identidade).k;

/** LBS: posições' = Σ w_j (novo_j · antigo_j⁻¹) · posição. Devolve Float32Array nova. */
export function rebind(geom, bindAntigo, bindNovo, posicoes = geom.position) {
  const M = bindNovo.map((m, j) => mul(m, inv(bindAntigo[j])));
  const out = new Float32Array(posicoes.length), si = geom.skinIndex, sw = geom.skinWeight;
  for (let v = 0, n = posicoes.length / 3; v < n; v++) {
    const x = posicoes[v * 3], y = posicoes[v * 3 + 1], z = posicoes[v * 3 + 2];
    let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < 4; k++) {
      const w = sw[v * 4 + k];
      if (!w) continue;
      const m = M[si[v * 4 + k]];
      ox += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      oy += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      oz += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    out[v * 3] = ox; out[v * 3 + 1] = oy; out[v * 3 + 2] = oz;
  }
  return out;
}

// ------------------------------------------------------------------ culling por regiões

/**
 * Máscara (31 bits, bit r = região r de regioes.json) das regiões ocultas para uma camada:
 * um triângulo de camada c some se alguma peça de camada > c oculta a região. itens: [{ camada, regioesOcultas }].
 */
/** Penteado e barba efetivos sob as armaduras (politicaCabelo/politicaBarba do catálogo). item(id) -> item do catálogo.
 * shortcut: 'ocultar_coroa' e 'manter_inferior' mantêm a peça inteira (nenhuma armadura da V01 as usa); cortar por sub-região quando usar. */
export function cabecaSobArmadura(penteado, barba, armaduras, item) {
  const pol = armaduras.map(item).filter(Boolean);
  if (pol.some((a) => a.politicaCabelo === 'ocultar_tudo')) penteado = null;
  else if (penteado && pol.some((a) => a.politicaCabelo === 'variante_sob_capacete')) penteado = item(penteado)?.varianteSobCapacete ?? penteado;
  if (pol.some((a) => a.politicaBarba === 'ocultar')) barba = null;
  return { penteado: penteado ?? null, barba: barba ?? null };
}

export function regioesOcultas(itens, camada = 0) {
  let m = 0;
  for (const it of itens) if ((it.camada ?? 0) > camada) for (const r of it.regioesOcultas || []) m |= 1 << r;
  return m >>> 0;
}

/** Índices sem os triângulos cuja região (TEXCOORD_1.x do 1º vértice) está na máscara. */
export function cortarTriangulos(geom, mascara, index = geom.index) {
  if (!mascara) return index;
  const out = new Uint32Array(index.length);
  let k = 0;
  for (let i = 0; i < index.length; i += 3) {
    const r = Math.round(geom.uv1[index[i] * 2]);
    if ((mascara >>> r) & 1) continue;
    out[k++] = index[i]; out[k++] = index[i + 1]; out[k++] = index[i + 2];
  }
  return out.slice(0, k);
}

// ------------------------------------------------------------------ fusão

/** Representante por posição de repouso idêntica (soldagem de costuras de UV). Guardado na geometria. */
function soldas(geom) {
  if (geom._soldas) return geom._soldas;
  const rep = new Int32Array(geom.n), mapa = new Map(), p = geom.position;
  for (let v = 0; v < geom.n; v++) {
    const ch = `${Math.round(p[v * 3] * 1e5)},${Math.round(p[v * 3 + 1] * 1e5)},${Math.round(p[v * 3 + 2] * 1e5)}`;
    let r = mapa.get(ch);
    if (r === undefined) { r = v; mapa.set(ch, v); }
    rep[v] = r;
  }
  return (geom._soldas = rep);
}

/**
 * Funde as partes em uma geometria. parte = { geom, position, index, linha, canais, camada, estampa }:
 *   linha = linha base do slot na paleta; canais = canais do slot; camada = camada do atlas (−1 = corpo);
 *   estampa = camada do atlas da estampa ou −1.
 * Saída: { position, normal, uv, uv1, aSlot, aCamada (vec2: material, estampa), skinIndex, skinWeight, index, vertices, triangulos }.
 * Só entram os vértices usados; a normal é recalculada por área com as costuras soldadas.
 */
export function fundir(partes) {
  let nv = 0, ni = 0;
  const mapas = partes.map((pt) => {
    const mapa = new Int32Array(pt.geom.n).fill(-1);
    for (const i of pt.index) if (mapa[i] < 0) mapa[i] = nv++;
    ni += pt.index.length;
    return mapa;
  });
  const g = {
    position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), uv1: new Float32Array(nv * 2),
    aSlot: new Float32Array(nv), aCamada: new Float32Array(nv * 2), skinIndex: new Uint16Array(nv * 4), skinWeight: new Float32Array(nv * 4),
    index: nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), vertices: nv, triangulos: ni / 3,
  };
  let io = 0;
  partes.forEach((pt, k) => {
    const { geom, position } = pt, mapa = mapas[k], rep = soldas(geom);
    // normais por área, acumuladas no representante soldado
    const acc = new Float64Array(geom.n * 3);
    for (let i = 0; i < pt.index.length; i += 3) {
      const a = pt.index[i] * 3, b = pt.index[i + 1] * 3, c = pt.index[i + 2] * 3;
      const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
      const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (let q = 0; q < 3; q++) { const r = rep[pt.index[i + q]] * 3; acc[r] += nx; acc[r + 1] += ny; acc[r + 2] += nz; }
      g.index[io++] = mapa[pt.index[i]]; g.index[io++] = mapa[pt.index[i + 1]]; g.index[io++] = mapa[pt.index[i + 2]];
    }
    for (let v = 0; v < geom.n; v++) {
      const o = mapa[v];
      if (o < 0) continue;
      const r = rep[v] * 3, l = Math.hypot(acc[r], acc[r + 1], acc[r + 2]) || 1;
      g.normal[o * 3] = acc[r] / l; g.normal[o * 3 + 1] = acc[r + 1] / l; g.normal[o * 3 + 2] = acc[r + 2] / l;
      g.position[o * 3] = position[v * 3]; g.position[o * 3 + 1] = position[v * 3 + 1]; g.position[o * 3 + 2] = position[v * 3 + 2];
      g.uv[o * 2] = geom.uv[v * 2]; g.uv[o * 2 + 1] = geom.uv[v * 2 + 1];
      g.uv1[o * 2] = geom.uv1[v * 2]; g.uv1[o * 2 + 1] = geom.uv1[v * 2 + 1];
      const canal = Math.max(0, Math.min(Math.round(geom.uv1[v * 2 + 1]), (pt.canais ?? 1) - 1));
      g.aSlot[o] = pt.linha + canal;
      g.aCamada[o * 2] = pt.camada;
      // estampa: B troca o canal pelo seguinte, então só vale se existir canal + 1 no slot
      g.aCamada[o * 2 + 1] = pt.estampa >= 0 && canal + 1 < (pt.canais ?? 1) ? pt.estampa : -1;
      for (let c = 0; c < 4; c++) { g.skinIndex[o * 4 + c] = geom.skinIndex[v * 4 + c]; g.skinWeight[o * 4 + c] = geom.skinWeight[v * 4 + c]; }
    }
  });
  return g;
}

// ------------------------------------------------------------------ clipes

/** Remove as trilhas .position (menos a de Hips) e todas as .scale. Aceita AnimationClip do three ou objeto simples. */
export function filtrarClipe(clip) {
  const tracks = clip.tracks.filter((t) => !t.name.endsWith('.scale') && (!t.name.endsWith('.position') || t.name === 'Hips.position'));
  return clip.constructor === Object ? { ...clip, tracks } : new clip.constructor(clip.name, clip.duration, tracks, clip.blendMode);
}

// ------------------------------------------------------------------ montagem completa (sem three)

/**
 * Monta a geometria de um Hunter.
 * base: primitiva da base do LOD (de lerGlb); bind/jointDeltas: do LOD0; pecas: [{ primitivas, slot, camada, regioesOcultas, estampa }];
 * familias: materiais/biblioteca.json .familias (família -> camada do atlas).
 * Devolve { geometria (de fundir), esqueleto (de adaptarEsqueleto), pesos }.
 */
export function montarGeometria({ base, bind, jointDeltas, familias = {} }, identidade, catalogos, pecas = []) {
  const pesos = resolverPesos(identidade, catalogos);
  const esq = adaptarEsqueleto(bind, jointDeltas, pesos, identidade);
  const camadaDe = (fam) => familias[fam] ?? -1;
  const fontes = [{ primitivas: [base], slot: 'pele', camada: 0, estampa: null }, ...pecas];
  const partes = [];
  for (const pc of fontes) {
    const mascara = regioesOcultas(pecas, pc.camada ?? 0);
    for (const geom of pc.primitivas) {
      const index = cortarTriangulos(geom, mascara);
      if (!index.length) continue;
      partes.push({
        geom, index,
        position: rebind(geom, esq.antigo, esq.novo, bakeMorphs(geom, pesos)),
        linha: LINHAS[pc.slot] ?? 0, canais: CANAIS_POR_SLOT[pc.slot] ?? 1,
        camada: pc.slot === 'pele' ? -1 : camadaDe(geom.material),
        estampa: pc.estampa ? camadaDe(pc.estampa) : -1,
      });
    }
  }
  return { geometria: fundir(partes), esqueleto: esq, pesos };
}
