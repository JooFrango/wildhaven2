// Gravação: acrescenta animações novas a uma cópia do GLB original. O JSON e o BIN originais ficam intactos;
// só crescem buffers[0], bufferViews, accessors e animations. Os LODs recebem os mesmos clipes pelo nome do nó.
import fs from "node:fs";
import { readGlb } from "../../audio-criaturas/tools/gltf.mjs";
import { q } from "./mat.mjs";

const pad4 = n => (n + 3) & ~3;

/** Reduz quadros-chave colineares (tolerância em radianos / unidades) mantendo o primeiro e o último. */
function reduzir(times, vals, k, tol) {
  const keep = [0];
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const pega = i => vals.slice(i * k, i * k + k);
  let a = 0;
  for (let i = 1; i < times.length - 1; i++) {
    const b = i + 1, A = pega(a), B = pega(b);
    let ok = true;
    for (let j = a + 1; j <= i && ok; j++) {
      const t = (times[j] - times[a]) / (times[b] - times[a]);
      const m = lerp(A, B, t), real = pega(j);
      const err = k === 4 ? q.angulo(q.norm(m), real) : Math.hypot(...m.map((x, n) => x - real[n]));
      if (err > tol) ok = false;
    }
    if (!ok) { keep.push(i); a = i; }
  }
  keep.push(times.length - 1);
  return { times: keep.map(i => times[i]), vals: keep.flatMap(i => pega(i)) };
}

/**
 * clipes: [{nome, fps, quadros: [Map(nomeDoNó → {rotation?, translation?})]}] — tempos = índice / fps.
 * Devolve o GLB novo (Buffer) e estatísticas.
 */
export function gravarGlb(arquivoOriginal, clipes, { tolRot = 0.0015, tolPos = 0.0005 } = {}) {
  const g = readGlb(arquivoOriginal);
  const J = structuredClone(g.json);
  const porNome = new Map(); J.nodes.forEach((n, i) => n.name && !porNome.has(n.name) && porNome.set(n.name, i));
  const existentes = new Set((J.animations ?? []).map(a => a.name));
  const partes = [g.bin.subarray(0, J.buffers[0].byteLength)];
  let off = pad4(J.buffers[0].byteLength);
  if (off > J.buffers[0].byteLength) partes.push(Buffer.alloc(off - J.buffers[0].byteLength));
  J.bufferViews ??= []; J.accessors ??= []; J.animations ??= [];
  const novaView = buf => {
    const bv = J.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: buf.length }) - 1;
    partes.push(buf); const p = pad4(buf.length) - buf.length; if (p) partes.push(Buffer.alloc(p));
    off += pad4(buf.length); return bv;
  };
  const novoAcc = (arr, tipo, minmax) => {
    const f = Buffer.from(new Float32Array(arr).buffer);
    const a = { bufferView: novaView(f), componentType: 5126, count: arr.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[tipo], type: tipo };
    if (minmax) { a.min = [Math.min(...arr)]; a.max = [Math.max(...arr)]; }
    return J.accessors.push(a) - 1;
  };
  const stats = { clipes: 0, canais: 0, quadrosChave: 0, ignorados: [] };
  for (const c of clipes) {
    if (existentes.has(c.nome)) throw new Error(`clipe já existe no original: ${c.nome}`);
    const nos = new Set(); c.quadros.forEach(m => m.forEach((_, k) => nos.add(k)));
    const times = c.quadros.map((_, i) => +(i / c.fps).toFixed(6));
    const anim = { name: c.nome, samplers: [], channels: [] };
    if (c.extras) anim.extras = c.extras;
    const cacheT = new Map();
    for (const nomeNo of [...nos].sort()) {
      const node = porNome.get(nomeNo);
      if (node === undefined) { stats.ignorados.push(nomeNo); continue; }
      for (const [path, k, tol] of [["rotation", 4, tolRot], ["translation", 3, tolPos]]) {
        if (!c.quadros.some(m => m.get(nomeNo)?.[path])) continue;
        const rest = path === "rotation" ? J.nodes[node].rotation ?? [0, 0, 0, 1] : J.nodes[node].translation ?? [0, 0, 0];
        let prev = null;
        const vals = c.quadros.flatMap(m => {
          let x = m.get(nomeNo)?.[path] ?? rest;
          if (k === 4) { x = q.continuo(x, prev ?? x); prev = x; }
          return x;
        });
        const red = reduzir(times, vals, k, tol);
        // canal constante igual ao repouso não precisa ser gravado
        if (red.times.length === 2 && path === "translation" && rest.every((x, n) => Math.abs(x - red.vals[n]) < tol && Math.abs(x - red.vals[k + n]) < tol)) continue;
        const chave = red.times.join(",");
        let inp = cacheT.get(chave); if (inp === undefined) cacheT.set(chave, (inp = novoAcc(red.times, "SCALAR", true)));
        const out = novoAcc(red.vals, k === 4 ? "VEC4" : "VEC3");
        const s = anim.samplers.push({ input: inp, output: out, interpolation: "LINEAR" }) - 1;
        anim.channels.push({ sampler: s, target: { node, path } });
        stats.canais++; stats.quadrosChave += red.times.length;
      }
    }
    J.animations.push(anim); stats.clipes++;
  }
  const bin = Buffer.concat(partes);
  J.buffers[0].byteLength = bin.length;
  delete J.buffers[0].uri;
  return { glb: montarGlb(J, bin), stats };
}

export function montarGlb(json, bin) {
  let js = Buffer.from(JSON.stringify(json), "utf8");
  const jp = pad4(js.length); if (jp > js.length) js = Buffer.concat([js, Buffer.alloc(jp - js.length, 0x20)]);
  const bp = pad4(bin.length), b = bp > bin.length ? Buffer.concat([bin, Buffer.alloc(bp - bin.length)]) : bin;
  const total = 12 + 8 + js.length + 8 + b.length;
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(total, 8);
  const cj = Buffer.alloc(8); cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4e4f534a, 4);
  const cb = Buffer.alloc(8); cb.writeUInt32LE(b.length, 0); cb.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, cj, js, cb, b]);
}

export const gravarArquivo = (dest, glb) => { fs.writeFileSync(dest, glb); return glb.length; };
