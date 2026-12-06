// Rig das criaturas estáticas (blockouts sem esqueleto): esqueleto a partir de marcos por espécie
// (rig-estaticas/config.json, em coordenadas da criatura: f = frente, s = direita, h = altura acima do chão),
// pesos por distância ao segmento de cada osso (4 influências, bloqueio de lado, regras por peça ou região)
// e GLB com skin em labs/criaturas-v01/.tmp/rigs/<id>.glb, lido pelo sintetizador no lugar do original.
// Malhas, materiais e UVs ficam intactos: só POSITION/NORMAL são reescritos em espaço de mundo (o nó da malha com
// skin fica na identidade, como pede o glTF) e entram JOINTS_0/WEIGHTS_0. Juntas sem rotação (só translação).
// Uso: node labs/criaturas-v01/rig-estaticas/rigar.mjs [ids...]
import fs from "node:fs";
import path from "node:path";
import { readGlb, readAccessor, worldMatrices } from "../../audio-criaturas/tools/gltf.mjs";
import { montarGlb } from "../movimento/gravar.mjs";
import { carregarRig, resumoRig } from "../movimento/rig.mjs";

const RAIZ = path.resolve(new URL("../../../", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const LAB = path.join(RAIZ, "labs/criaturas-v01");
const CFG = JSON.parse(fs.readFileSync(new URL("./config.json", import.meta.url), "utf8"));
const inv = JSON.parse(fs.readFileSync(path.join(LAB, "manifest/inventario.json"), "utf8"));

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const tf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const eixo = t => { const e = [0, 0, 0]; e["XYZ".indexOf(t[1])] = t[0] === "-" ? -1 : 1; return e; };
const pad4 = n => (n + 3) & ~3;
const LADOS = [["L", -1], ["R", 1]]; // L = lado negativo (rig.mjs: lado = frente × cima = direita)

/** Malhas do original: por nó, a matriz de mundo e os vértices de mundo de cada primitiva. */
function malhas(g) {
  const W = worldMatrices(g, null), out = [];
  g.json.nodes.forEach((n, i) => {
    if (n.mesh === undefined) return;
    const prims = g.json.meshes[n.mesh].primitives.map(p => {
      const a = readAccessor(g, p.attributes.POSITION), V = [];
      for (let k = 0; k < a.length; k += 3) V.push(tf(W[i], [a[k], a[k + 1], a[k + 2]]));
      const ix = p.indices !== undefined ? Array.from(readAccessor(g, p.indices)) : V.map((_, k) => k);
      return { p, V, ix };
    });
    out.push({ no: i, nome: n.name ?? `#${i}`, M: W[i], prims });
  });
  return out;
}

/** Pontos na superfície (densidade por área): os blockouts têm triângulos grandes e poucos vértices. */
function superficie(ms, N = 40000) {
  const T = [];
  for (const m of ms) for (const { V, ix } of m.prims) for (let t = 0; t + 2 < ix.length; t += 3) T.push([V[ix[t]], V[ix[t + 1]], V[ix[t + 2]]]);
  const area = T.map(([a, b, c]) => 0.5 * len(cross(sub(b, a), sub(c, a)))), tot = area.reduce((s, x) => s + x, 0) || 1;
  let semente = 1; const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  const out = [];
  T.forEach(([a, b, c], k) => { const n = Math.max(1, Math.round((area[k] / tot) * N)); for (let j = 0; j < n; j++) { let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } out.push(add(a, add(mul(sub(b, a), r1), mul(sub(c, a), r2)))); } });
  return out;
}

/** Esqueleto da espécie em mundo: [{nome, pai, p, fim, lado}] (fim = ponta do segmento usado nos pesos). */
function esqueleto(id, cfg, ms) {
  const U = eixo(cfg.cima), F = eixo(cfg.frente), S = cross(F, U);
  const todos = ms.flatMap(m => m.prims.flatMap(x => x.V));
  const h0 = Math.min(...todos.map(p => dot(p, U)));
  const loc = p => [dot(p, F), dot(p, S), dot(p, U) - h0];
  const mundo = ([f, s, h]) => add(add(mul(F, f), mul(S, s)), mul(U, h + h0));
  const amostra = superficie(ms).map(loc);
  const fs_ = amostra.map(p => p[0]), compr = Math.max(...fs_) - Math.min(...fs_);
  // h omitido (null): meio da extensão vertical da fatia central do corpo nesse f
  const centro = (f, kS = cfg.kS ?? 0.06 * compr) => {
    const hs = amostra.filter(p => Math.abs(p[0] - f) < 0.015 * compr && Math.abs(p[1]) < kS).map(p => p[2]);
    if (!hs.length) throw new Error(`${id}: fatia central vazia em f=${f}`);
    return (Math.min(...hs) + Math.max(...hs)) / 2;
  };
  const eixoPt = ([f, h]) => mundo([f, 0, h ?? centro(f)]);
  const J = [], porNome = new Map();
  const junta = (nome, pai, p, lado = 0, continua = true) => {
    const j = { nome, pai, p, lado, fim: null }; J.push(j); porNome.set(nome, j);
    const jp = pai && porNome.get(pai); if (jp && continua && !jp.fim) jp.fim = p; // segmento do pai aponta para o filho da cadeia
    return nome;
  };
  const [pel, esp, pei] = cfg.coluna.map(eixoPt);
  junta(`${id}_pelvis`, null, pel); junta(`${id}_spine`, `${id}_pelvis`, esp); junta(`${id}_chest`, `${id}_spine`, pei);
  let pai = `${id}_chest`;
  (cfg.pescoco ?? []).forEach((pt, k) => (pai = junta(`${id}_neck_${k}`, pai, eixoPt(pt))));
  const cab = junta(`${id}_head`, pai, eixoPt(cfg.cabeca)); porNome.get(cab).fim = eixoPt(cfg.cabecaFim);
  if (cfg.mandibula) { const m = junta(`${id}_jaw`, cab, eixoPt(cfg.mandibula[0]), 0, false); porNome.get(m).fim = eixoPt(cfg.mandibula[1]); }
  if (cfg.cauda) {
    let p = `${id}_pelvis`; const pts = cfg.cauda.map(eixoPt);
    pts.slice(0, -1).forEach((x, k) => (p = junta(`${id}_tail_${k}`, p, x, 0, k > 0)));
    porNome.get(p).fim = pts.at(-1);
  }
  const membro = (tipo, def, nomes) => {
    for (const [L, sg] of LADOS) {
      const pts = def.pontos.map(([f, s, h]) => mundo([f, s * sg, h]));
      let p = `${id}_${def.pai ?? "chest"}`;
      nomes.forEach((n, k) => (p = junta(`${id}_${tipo}${def.nome ? "_" + def.nome : ""}_${L}_${n}`, p, pts[k], sg, k > 0)));
      porNome.get(p).fim = pts[nomes.length] ?? (() => { const [f, s] = def.pontos[nomes.length - 1]; return mundo([f, s * sg, 0]); })();
    }
  };
  for (const d of cfg.pernas ?? []) membro("leg", d, ["upper", "lower", "foot"]);
  for (const d of cfg.asas ? [cfg.asas] : []) membro("wing", d, ["upper", "middle", "tip"]);
  for (const d of cfg.bracos ? [cfg.bracos] : []) membro("arm", d, d.nomes ?? ["upper", "lower", "hand"]);
  for (const d of cfg.membros ?? []) membro(d.tipo, d, d.nomes);
  // peito com um filho só: o rig.mjs engoliria peito e espinha no pescoço; junta auxiliar sem peso abre o galho
  if (J.filter(j => j.pai === `${id}_chest`).length === 1) junta(`${id}_esterno`, `${id}_chest`, add(pei, mul(U, -0.05 * compr)), 0, false);
  for (const j of J) if (!j.fim && !/_esterno$/.test(j.nome)) throw new Error(`${id}: junta sem segmento ${j.nome}`);
  return { J, loc, compr, U, F, S, h0 };
}

function distSeg(p, a, b) {
  const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return len(sub(p, add(a, mul(ab, t))));
}

/** Pesos de um vértice: [[junta, peso] ×≤4]. */
function pesar(p, parte, esq, cfg) {
  const { J, loc, compr } = esq, [f, s, h] = loc(p);
  const regra = (cfg.regras ?? []).find(r => {
    if (r.partes && !new RegExp(r.partes).test(parte)) return false;
    const g = r.regiao; if (g && !["f", "s", "h"].every((k, i) => !g[k] || ([f, s, h][i] >= g[k][0] && [f, s, h][i] <= g[k][1]))) return false;
    return true;
  });
  if (regra?.osso) { // rígido por nome de peça (modelo com $1… do regex de partes)
    const nome = parte.replace(new RegExp(regra.partes), regra.osso), k = J.findIndex(j => j.nome === nome);
    if (k < 0) throw new Error(`regra ${regra.partes} → osso inexistente ${nome}`);
    return [[k, 1]];
  }
  const tol = cfg.tolLado ?? 0.01 * compr, filtro = regra?.ossos ? new RegExp(regra.ossos) : null;
  const cand = [];
  J.forEach((j, k) => {
    if (!j.fim) return;
    if ((s < -tol && j.lado > 0) || (s > tol && j.lado < 0)) return;
    if (filtro && !filtro.test(j.nome)) return;
    cand.push([k, distSeg(p, j.p, j.fim)]);
  });
  if (!cand.length) throw new Error(`sem osso candidato para vértice da peça ${parte}`);
  cand.sort((a, b) => a[1] - b[1]);
  if (regra?.rigido) return [[cand[0][0], 1]];
  const eps = 0.01 * compr, top = cand.slice(0, 4).map(([k, d]) => [k, (eps / (d + eps)) ** 4]);
  const soma = top.reduce((x, [, w]) => x + w, 0), fortes = top.map(([k, w]) => [k, w / soma]).filter(([, w]) => w >= 0.02);
  const s2 = fortes.reduce((x, [, w]) => x + w, 0);
  return fortes.map(([k, w]) => [k, w / s2]);
}

export function rigar(id) {
  const e = inv.especies.find(x => x.id === id), cfg = CFG[id];
  if (!e || !cfg) throw new Error(`${id}: sem inventário ou config`);
  const arq = path.join(RAIZ, cfg.arquivo ?? e.lods[0]), g = readGlb(arq), ms = malhas(g);
  const esq = esqueleto(id, cfg, ms), { J: ossos } = esq;
  const J = structuredClone(g.json);
  if (J.buffers.length !== 1 || J.buffers[0].uri) throw new Error(`${id}: esperado um buffer embutido`);
  if (J.skins?.length) throw new Error(`${id}: já tem skin`);
  const usos = new Map(); ms.forEach(m => usos.set(J.nodes[m.no].mesh, (usos.get(J.nodes[m.no].mesh) ?? 0) + 1));
  // shortcut: malha instanciada em mais de um nó não é suportada (nenhum blockout atual usa), duplicar se aparecer
  for (const [m, n] of usos) if (n > 1) throw new Error(`${id}: malha ${m} usada por ${n} nós`);
  const partes = [g.bin.subarray(0, J.buffers[0].byteLength)];
  let off = J.buffers[0].byteLength;
  const novaView = (buf, target) => {
    const p0 = pad4(off) - off; if (p0) { partes.push(Buffer.alloc(p0)); off += p0; }
    const bv = { buffer: 0, byteOffset: off, byteLength: buf.length }; if (target) bv.target = target;
    partes.push(buf); off += buf.length; return J.bufferViews.push(bv) - 1;
  };
  const acc = (arr, Tipo, ct, type, extra = {}) => J.accessors.push({ bufferView: novaView(Buffer.from(new Tipo(arr).buffer), extra.target), componentType: ct, count: arr.length / { VEC3: 3, VEC4: 4, MAT4: 16 }[type], type, ...(extra.min ? { min: extra.min, max: extra.max } : {}) }) - 1;

  // juntas: nós novos (só translação local), raiz na cena
  const base = J.nodes.length, idx = new Map(ossos.map((j, k) => [j.nome, base + k]));
  ossos.forEach(j => {
    const pp = j.pai ? ossos.find(x => x.nome === j.pai).p : [0, 0, 0];
    J.nodes.push({ name: j.nome, translation: sub(j.p, pp).map(x => +x.toFixed(6)) });
  });
  ossos.forEach(j => { if (j.pai) (J.nodes[idx.get(j.pai)].children ??= []).push(idx.get(j.nome)); });
  // as translações foram arredondadas: a pose de ligação vale com as posições efetivas
  const efet = new Map(); ossos.forEach(j => { const t = J.nodes[idx.get(j.nome)].translation; efet.set(j.nome, j.pai ? add(efet.get(j.pai), t) : t); });
  const cena = J.scenes[J.scene ?? 0];
  cena.nodes.push(idx.get(ossos[0].nome));
  const ibm = ossos.flatMap(j => { const t = efet.get(j.nome); return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -t[0], -t[1], -t[2], 1]; });
  J.skins = [{ name: `${id}_rig_estatico`, joints: ossos.map(j => idx.get(j.nome)), skeleton: idx.get(ossos[0].nome), inverseBindMatrices: acc(ibm, Float32Array, 5126, "MAT4"), extras: { gerador: "labs/criaturas-v01/rig-estaticas/rigar.mjs" } }];

  // malhas: posições/normais em mundo, nó na identidade e na raiz da cena, pesos
  const estat = { vertices: 0, rigidos: 0, influencias: 0 };
  for (const m of ms) {
    const no = J.nodes[m.no];
    for (const k of ["translation", "rotation", "scale", "matrix"]) delete no[k];
    J.nodes.forEach(n => { if (n.children) n.children = n.children.filter(c => c !== m.no); if (n.children && !n.children.length) delete n.children; });
    if (!cena.nodes.includes(m.no)) cena.nodes.push(m.no);
    no.skin = 0;
    const mesh = J.meshes[no.mesh];
    m.prims.forEach(({ p, V }, n) => {
      const pr = mesh.primitives[n], pos = V.flat();
      const mn = [0, 1, 2].map(c => Math.min(...V.map(x => x[c]))), mx = [0, 1, 2].map(c => Math.max(...V.map(x => x[c])));
      pr.attributes.POSITION = acc(pos, Float32Array, 5126, "VEC3", { min: mn, max: mx, target: 34962 });
      if (p.attributes.NORMAL !== undefined) {
        const a = readAccessor(g, p.attributes.NORMAL), M = m.M, out = [];
        // matriz normal = inversa-transposta da parte linear; com escala uniforme/rotação basta normalizar M·n
        for (let k = 0; k < a.length; k += 3) { const v = [M[0] * a[k] + M[4] * a[k + 1] + M[8] * a[k + 2], M[1] * a[k] + M[5] * a[k + 1] + M[9] * a[k + 2], M[2] * a[k] + M[6] * a[k + 1] + M[10] * a[k + 2]], l = len(v) || 1; out.push(v[0] / l, v[1] / l, v[2] / l); }
        pr.attributes.NORMAL = acc(out, Float32Array, 5126, "VEC3", { target: 34962 });
      }
      const jn = [], wt = [];
      for (const x of V) {
        const pw = pesar(x, m.nome, esq, cfg);
        estat.vertices++; if (pw.length === 1) estat.rigidos++; estat.influencias += pw.length;
        for (let c = 0; c < 4; c++) { jn.push(pw[c]?.[0] ?? 0); wt.push(pw[c]?.[1] ?? 0); }
      }
      pr.attributes.JOINTS_0 = acc(jn, Uint16Array, 5123, "VEC4", { target: 34962 });
      pr.attributes.WEIGHTS_0 = acc(wt, Float32Array, 5126, "VEC4", { target: 34962 });
    });
  }
  const bin = Buffer.concat(partes);
  J.buffers[0].byteLength = bin.length;
  const glb = montarGlb(J, bin);
  const dest = path.join(LAB, ".tmp/rigs", `${id}.glb`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, glb);
  return { dest, ossos: ossos.length, bytes: glb.length, estat, verif: verificar(dest, ms) };
}

/** Autoverificação: soma dos pesos, IBM × mundo da junta = identidade, pose de repouso skinada = mundo original. */
export function verificar(dest, msOrig) {
  const g = readGlb(dest), J = g.json, W = worldMatrices(g, null), sk = J.skins[0];
  const ibm = readAccessor(g, sk.inverseBindMatrices);
  let erroIbm = 0;
  const M = sk.joints.map((j, k) => {
    const B = Array.from(ibm.subarray(16 * k, 16 * k + 16)), P = mul4(W[j], B);
    P.forEach((x, i) => (erroIbm = Math.max(erroIbm, Math.abs(x - (i % 5 === 0 ? 1 : 0)))));
    return P;
  });
  let erroSoma = 0, erroPos = 0, n = 0;
  for (const m of msOrig) {
    const no = J.nodes[m.no];
    if (no.skin !== 0 || no.translation || no.rotation || no.scale || no.matrix) throw new Error(`nó de malha ${m.nome} sem skin ou fora da identidade`);
    J.meshes[no.mesh].primitives.forEach((pr, i) => {
      const pos = readAccessor(g, pr.attributes.POSITION), jn = readAccessor(g, pr.attributes.JOINTS_0), wt = readAccessor(g, pr.attributes.WEIGHTS_0);
      m.prims[i].V.forEach((orig, k) => {
        let s = 0, acc = [0, 0, 0];
        for (let c = 0; c < 4; c++) { const w = wt[4 * k + c]; if (!w) continue; if (jn[4 * k + c] >= sk.joints.length) throw new Error("índice de junta fora da skin"); s += w; acc = add(acc, mul(tf(M[jn[4 * k + c]], [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]]), w)); }
        erroSoma = Math.max(erroSoma, Math.abs(s - 1)); erroPos = Math.max(erroPos, len(sub(acc, orig))); n++;
      });
    });
  }
  if (erroSoma > 1e-5 || erroIbm > 1e-5 || erroPos > 1e-4) throw new Error(`autoverificação falhou: soma ${erroSoma} ibm ${erroIbm} pos ${erroPos}`);
  return { vertices: n, erroSoma, erroIbm, erroPos };
}
function mul4(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }

if (process.argv[1]?.endsWith("rigar.mjs")) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CFG).filter(k => !k.startsWith("_"));
  for (const id of ids) {
    try {
      const r = rigar(id), s = resumoRig(carregarRig(r.dest, id));
      console.log(`${id.padEnd(16)} ossos ${r.ossos} | ${(r.bytes / 1e6).toFixed(2)} MB | vért ${r.verif.vertices} rígidos ${r.estat.rigidos} infl/vért ${(r.estat.influencias / r.estat.vertices).toFixed(2)} | erro pos ${r.verif.erroPos.toExponential(1)} soma ${r.verif.erroSoma.toExponential(1)} ibm ${r.verif.erroIbm.toExponential(1)}`);
      console.log(`   cima ${s.cima} frente ${s.frente} H ${s.altura} | tronco ${s.tronco.join(",")} | pescoço ${s.pescoco.join(",")} | cabeça ${s.cabeca} mand ${s.mandibula} | cauda ${s.cauda.length} | asas ${s.asas.length} braços ${s.bracos.length} extras ${s.extras}`);
      console.log(`   pernas(${s.pernas.length}): ${s.pernas.join("  ")}`);
    } catch (err) { console.log(id, "ERRO", err.stack.split("\n").slice(0, 3).join(" | ")); process.exitCode = 1; }
  }
}
