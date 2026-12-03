// Leitor mínimo de GLB + avaliador de animação (TRS linear/step/cubic) em Node puro, sem dependências.
// Só leitura: os GLBs originais nunca são modificados.
import fs from "node:fs";

export function readGlb(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error("não é GLB: " + file);
  let off = 12, json, bin;
  while (off < b.length) {
    const len = b.readUInt32LE(off), type = b.readUInt32LE(off + 4);
    const chunk = b.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString("utf8"));
    else if (type === 0x004e4942) bin = chunk;
    off += 8 + len;
  }
  return { json, bin, bytes: b.length };
}

const COMP = { 5120: [1, "getInt8", 127], 5121: [1, "getUint8", 255], 5122: [2, "getInt16", 32767], 5123: [2, "getUint16", 65535], 5125: [4, "getUint32", 0], 5126: [4, "getFloat32", 0] };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export function readAccessor(g, i) {
  const a = g.json.accessors[i], bv = g.json.bufferViews[a.bufferView];
  const [size, getter, norm] = COMP[a.componentType], n = NCOMP[a.type];
  const stride = bv.byteStride || size * n;
  const dv = new DataView(g.bin.buffer, g.bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0));
  const out = new Float32Array(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
    let v = dv[getter](k * stride + c * size, true);
    if (a.normalized && norm) v = Math.max(v / norm, -1);
    out[k * n + c] = v;
  }
  return out;
}

// ---- matemática (mat4 coluna-maior, quaternion xyzw)
export function compose(t, q, s) {
  const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0, (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0, (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1];
}
export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function slerp(a, b, t) {
  let [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  let d = ax * bx + ay * by + az * bz + aw * bw;
  if (d < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; d = -d; }
  let k0 = 1 - t, k1 = t;
  if (d < 0.9995) { const th = Math.acos(d), s = Math.sin(th); k0 = Math.sin((1 - t) * th) / s; k1 = Math.sin(t * th) / s; }
  const o = [ax * k0 + bx * k1, ay * k0 + by * k1, az * k0 + bz * k1, aw * k0 + bw * k1], l = Math.hypot(...o) || 1;
  return o.map(v => v / l);
}
/** Ângulo (rad) entre dois quaternions. */
export function qAngle(a, b) { const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]); return 2 * Math.acos(Math.min(1, d)); }

/** Prepara as amostras de um clipe: devolve sample(t) → Map(nó → {t,r,s}) e a duração real (lida dos dados). */
export function prepareClip(g, anim) {
  const ch = anim.channels.map(c => {
    const s = anim.samplers[c.sampler];
    return { node: c.target.node, path: c.target.path, times: readAccessor(g, s.input), vals: readAccessor(g, s.output), interp: s.interpolation || "LINEAR" };
  }).filter(c => c.node !== undefined && c.path !== "weights");
  let dur = 0; for (const c of ch) dur = Math.max(dur, c.times[c.times.length - 1] ?? 0);
  function sample(t) {
    const out = new Map();
    for (const c of ch) {
      const n = c.path === "rotation" ? 4 : 3, T = c.times, cubic = c.interp === "CUBICSPLINE";
      const at = k => { const base = cubic ? (k * 3 + 1) * n : k * n; return Array.from(c.vals.subarray(base, base + n)); };
      let v;
      if (t <= T[0]) v = at(0);
      else if (t >= T[T.length - 1]) v = at(T.length - 1);
      else {
        let k = 0; while (T[k + 1] < t) k++;
        const f = (t - T[k]) / (T[k + 1] - T[k] || 1);
        const a = at(k), b = at(k + 1);
        v = c.interp === "STEP" ? a : n === 4 ? slerp(a, b, f) : a.map((x, i) => x + (b[i] - x) * f);
      }
      let e = out.get(c.node); if (!e) out.set(c.node, e = {}); e[c.path] = v;
    }
    return out;
  }
  return { dur, sample, channels: ch };
}

export function restTRS(node) {
  return { t: node.translation ?? [0, 0, 0], r: node.rotation ?? [0, 0, 0, 1], s: node.scale ?? [1, 1, 1], m: node.matrix };
}

/** Matrizes de mundo de todos os nós para uma pose (Map nó → {translation,rotation,scale}). */
export function worldMatrices(g, pose) {
  const nodes = g.json.nodes, W = new Array(nodes.length);
  const roots = g.json.scenes?.[g.json.scene ?? 0]?.nodes ?? nodes.map((_, i) => i);
  const visit = (i, parent) => {
    const n = nodes[i], r = restTRS(n), p = pose?.get(i) ?? {};
    const local = r.m && !pose?.has(i) ? r.m : compose(p.translation ?? r.t, p.rotation ?? r.r, p.scale ?? r.s);
    W[i] = parent ? mul(parent, local) : local;
    for (const c of n.children ?? []) visit(c, W[i]);
  };
  for (const r of roots) visit(r, null);
  return W;
}
