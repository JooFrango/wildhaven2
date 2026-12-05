// Leitura mínima de GLB (glTF 2.0 binário) e métricas usadas pelo portão técnico.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const TIPOS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

export function lerGlb(caminho) {
  const buf = readFileSync(caminho);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`não é GLB: ${caminho}`);
  const lenJson = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + lenJson).toString('utf8'));
  let bin = null;
  const off = 20 + lenJson;
  if (off < buf.length) bin = buf.subarray(off + 8, off + 8 + buf.readUInt32LE(off));
  return { buf, json, bin, sha256: createHash('sha256').update(buf).digest('hex'), bytes: buf.length };
}

/** Devolve o accessor como Float64Array plano (normalizado quando aplicável). */
export function accessor({ json, bin }, i) {
  const a = json.accessors[i];
  const n = COMP[a.type], T = TIPOS[a.componentType];
  const out = new Float64Array(a.count * n);
  const dv = new DataView(bin.buffer, bin.byteOffset);
  const LER = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
  const ler = LER[a.componentType];
  const div = a.normalized ? NORM[a.componentType] : 1;
  if (a.bufferView !== undefined) {
    const bv = json.bufferViews[a.bufferView];
    const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
    const stride = bv.byteStride || n * T.BYTES_PER_ELEMENT;
    for (let k = 0; k < a.count; k++)
      for (let c = 0; c < n; c++)
        out[k * n + c] = dv[ler](base + k * stride + c * T.BYTES_PER_ELEMENT, true) / div;
  }
  if (a.sparse) { // o exportador do Blender grava a maioria dos morphs como sparse
    const s = a.sparse, ix = s.indices, va = s.values;
    const bi = json.bufferViews[ix.bufferView], bvv = json.bufferViews[va.bufferView];
    const oi = (bi.byteOffset || 0) + (ix.byteOffset || 0), ov = (bvv.byteOffset || 0) + (va.byteOffset || 0);
    const TI = TIPOS[ix.componentType];
    for (let k = 0; k < s.count; k++) {
      const j = dv[LER[ix.componentType]](oi + k * TI.BYTES_PER_ELEMENT, true);
      for (let c = 0; c < n; c++) out[j * n + c] = dv[ler](ov + (k * n + c) * T.BYTES_PER_ELEMENT, true) / div;
    }
  }
  return out;
}

export function metricas(glb) {
  const { json } = glb;
  let tri = 0, vert = 0, maxInf = 0, erroSoma = 0, prims = 0;
  const morphs = new Set();
  const bbox = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const m of json.meshes || []) {
    (m.extras?.targetNames || []).forEach((t) => morphs.add(t));
    for (const p of m.primitives) {
      prims++;
      const pos = json.accessors[p.attributes.POSITION];
      vert += pos.count;
      tri += (p.indices !== undefined ? json.accessors[p.indices].count : pos.count) / 3;
      for (let c = 0; c < 3; c++) { bbox[c] = Math.min(bbox[c], pos.min[c]); bbox[c + 3] = Math.max(bbox[c + 3], pos.max[c]); }
      if (p.attributes.WEIGHTS_0 !== undefined) {
        if (p.attributes.WEIGHTS_1 !== undefined) maxInf = Math.max(maxInf, 8);
        const w = accessor(glb, p.attributes.WEIGHTS_0);
        for (let k = 0; k < w.length; k += 4) {
          let s = 0, nz = 0;
          for (let c = 0; c < 4; c++) { s += w[k + c]; if (w[k + c] > 1e-6) nz++; }
          maxInf = Math.max(maxInf, nz);
          erroSoma = Math.max(erroSoma, Math.abs(1 - s));
        }
      }
    }
  }
  const skin = json.skins?.[0];
  return {
    bytes: glb.bytes, sha256: glb.sha256,
    gerador: json.asset?.generator,
    malhas: (json.meshes || []).length, primitivas: prims,
    triangulos: tri, vertices: vert,
    materiais: (json.materials || []).length, imagens: (json.images || []).length,
    skins: (json.skins || []).length,
    ossos: skin ? skin.joints.map((j) => json.nodes[j].name) : [],
    maxInfluencias: maxInf, erroSomaPesos: +erroSoma.toFixed(5),
    morphs: [...morphs],
    clipes: (json.animations || []).map((a) => a.name),
    doubleSided: (json.materials || []).some((m) => m.doubleSided),
    bbox: bbox.map((v) => +v.toFixed(4)),
  };
}
