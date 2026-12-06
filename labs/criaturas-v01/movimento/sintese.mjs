// Núcleo do sintetizador: transforma uma pose descrita nos eixos da criatura (frente, cima, lado) em rotações
// locais das juntas, com IK analítico das pernas para manter os pés nos alvos (chão).
// Convenções: ângulos em radianos; "pitch" gira em torno do eixo lado (+ levanta a frente), "yaw" em torno de cima
// (+ vira para a esquerda vista de cima), "roll" em torno de frente. Deslocamentos em fração da altura H.
import { v, q, clamp } from "./mat.mjs";

/** Prepara caches do rig: segmentos de cada perna, juntas em ordem hierárquica, eixos. */
export function prepararRig(r) {
  const ordem = [];
  const visit = i => { if (r.juntas.includes(i)) ordem.push(i); for (const c of r.N[i].children ?? []) visit(c); };
  const raizesCena = r.g.json.scenes[r.g.json.scene ?? 0].nodes; raizesCena.forEach(visit);
  const alt = p => v.dot(p, r.cima);
  for (const l of r.papeis.pernas) {
    const pts = l.cadeia.map(i => r.P[i]);
    let seg = pts.slice(1).map((p, k) => v.sub(p, pts[k]));
    const ultimo = v.sub(l.ponta, pts.at(-1));
    if (v.len(ultimo) > 0.01 * r.H || seg.length === 0) seg.push(ultimo); else l.pontaNaJunta = true;
    l.seg = seg; // seg[k] sai da junta k
    const n = seg.length;
    // par do IK de 2 barras e segmentos fixos (pantógrafo) depois dele
    if (n >= 3) { const curto = v.len(seg[0]) < 0.35 * v.len(seg[1]); l.par = curto || (l.espraiada && n >= 4) ? 1 : 0; }
    else l.par = n === 2 ? 0 : -1; // -1 = mirar (um segmento só)
    const lado = Math.sign(v.dot(v.sub(pts[0], r.centro), r.lado)) || 1;
    l.lado = l.lado ?? lado;
    l.alturaApoio = r.chao + clamp(alt(l.ponta) - r.chao, 0, 0.03 * r.H);
    // pivô único: raio fixo; se o chão está fora do alcance, apoio na altura do repouso
    if (n < 2) l.alturaApoio = Math.max(l.alturaApoio, alt(l.ponta));
    l.neutro = v.add(l.ponta, v.mul(r.cima, l.alturaApoio - alt(l.ponta)));
    // lado da dobra do joelho no repouso (no plano da perna)
    if (l.par >= 0) {
      const n0 = normalPerna(r, l, l.neutro, pts[l.par], q.id());
      const e1 = v.norm(v.cross(r.cima, n0));
      const a = seg[l.par], b = v.add(seg[l.par], seg[l.par + 1]);
      const fim = l.par + 2 < seg.length ? v.sub(v.sub(l.neutro, pts[l.par]), seg.slice(l.par + 2).reduce(v.add, [0, 0, 0])) : b;
      const t2 = [v.dot(fim, e1), v.dot(fim, r.cima)], k2 = [v.dot(a, e1), v.dot(a, r.cima)];
      l.dobra = Math.sign(t2[0] * k2[1] - t2[1] * k2[0]) || 1;
      // alcance real do IK: comprimentos no plano da perna + desvio fixo para fora do plano
      const up0 = v.norm(v.sub(r.cima, v.mul(n0, v.dot(r.cima, n0)))), e0 = v.norm(v.cross(up0, n0));
      const pl = w => Math.hypot(v.dot(w, e0), v.dot(w, up0));
      const off = v.dot(v.add(seg[l.par], seg[l.par + 1]), n0);
      l.alcance = Math.hypot(0.985 * (pl(seg[l.par]) + pl(seg[l.par + 1])), off);
      // sentido do toe-off fixado no repouso (recalcular por quadro inverte o sinal em pés quase simétricos)
      const rab = ang => seg.slice(l.par + 2).reduce((t, w) => v.add(t, q.rot(q.eixo(n0, ang), w)), [0, 0, 0]);
      l.sgPonta = v.dot(rab(0.2), r.cima) <= v.dot(rab(-0.2), r.cima) ? 1 : -1;
    }
  }
  return { ordem };
}
function normalPerna(r, l, alvo, quadril, Rpre) {
  if (!l.espraiada) return q.rot(Rpre, r.lado);
  const up = q.rot(Rpre, r.cima);
  let d = v.sub(alvo, quadril); d = v.sub(d, v.mul(up, v.dot(d, up)));
  if (v.len(d) < 1e-6) return q.rot(Rpre, r.lado);
  return v.norm(v.cross(v.norm(d), up));
}

/** Pose vazia: todos os canais neutros. */
export function poseNeutra() {
  return { corpo: { f: 0, u: 0, s: 0, pitch: 0, yaw: 0, roll: 0 }, coluna: { pitch: 0, yaw: 0, roll: 0 }, pescoco: { pitch: 0, yaw: 0, roll: 0 }, cabeca: { pitch: 0, yaw: 0, roll: 0 },
    mandibula: 0, cauda: { pitch: 0, yaw: 0, ondaAmp: 0, ondaFase: 0 }, asas: { abre: 0, bate: 0, dobra: 0 }, bracos: { alcance: 0, ergue: 0, abre: 0, lado: 0 },
    pes: null, extras: 0, axial: null, antenas: 0, placas: 0, furcula: 0, juntas: null };
}

/**
 * Resolve a pose em rotações locais (Map nó → {rotation, translation?}).
 * pose.pes: array (uma entrada por perna) de alvos no espaço de mundo do repouso (ou null = acompanha o corpo).
 */
export function resolver(r, cache, pose) {
  const out = new Map(), Rw = new Map(); // Rw: rotação-delta de mundo acumulada de cada junta
  const P = papel(r);
  const eixoQ = (pitch, yaw, roll) => q.mul(q.mul(q.eixo(r.cima, yaw), q.eixo(r.lado, pitch)), q.eixo(r.frente, roll));
  const local = new Map(); // delta local (nos eixos de mundo do repouso) por junta
  const somar = (i, d) => local.set(i, local.has(i) ? q.mul(d, local.get(i)) : d);
  const c = pose.corpo, tr = r.papeis.tronco;
  if (tr.length) somar(tr[0], eixoQ(c.pitch, c.yaw, c.roll));
  const col = tr.slice(1); col.forEach(i => somar(i, eixoQ(pose.coluna.pitch / col.length, pose.coluna.yaw / col.length, pose.coluna.roll / col.length)));
  const pc = r.papeis.pescoco; pc.forEach(i => somar(i, eixoQ(pose.pescoco.pitch / pc.length, pose.pescoco.yaw / pc.length, pose.pescoco.roll / pc.length)));
  if (r.papeis.cabeca >= 0) somar(r.papeis.cabeca, eixoQ(pose.cabeca.pitch, pose.cabeca.yaw, pose.cabeca.roll));
  for (const m of r.papeis.mandibula) somar(m, q.eixo(r.lado, -pose.mandibula));
  const cd = r.papeis.cauda, k = pose.cauda;
  cd.forEach((i, n) => somar(i, eixoQ(k.pitch / cd.length, k.yaw / cd.length + k.ondaAmp * Math.sin(k.ondaFase - n * 0.7) / Math.sqrt(cd.length), 0)));
  for (const a of r.papeis.asas) {
    const lado = Math.sign(v.dot(v.sub(r.P[a.cadeia.at(-1)], r.P[a.cadeia[0]]), r.lado)) || 1;
    a.cadeia.forEach((i, n) => {
      const ang = n === 0 ? pose.asas.abre * 0.6 + pose.asas.bate : (pose.asas.bate * 0.5 - pose.asas.dobra * 0.8) / n;
      somar(i, q.eixo(r.frente, -lado * ang));
    });
  }
  for (const b of r.papeis.bracos) {
    const lado = Math.sign(v.dot(v.sub(r.P[b.cadeia[0]], r.centro), r.lado)) || 1;
    const br = pose.bracos;
    b.cadeia.forEach((i, n) => {
      if (n === 0) somar(i, q.mul(q.eixo(r.lado, br.alcance * 0.8 + br.ergue), q.eixo(r.cima, -lado * br.lado)));
      else if (n === b.cadeia.length - 1 && /finger|chela|lower_chela|claw/i.test(r.nome(i))) somar(i, q.eixo(r.lado, br.abre));
      else somar(i, q.eixo(r.lado, n === 1 ? -br.alcance * 0.6 : br.alcance * 0.3));
    });
  }
  for (const i of r.papeis.extras) somar(i, q.eixo(r.frente, pose.extras * Math.sin(i * 1.7)));
  for (const i of r.papeis.antenas ?? []) somar(i, q.eixo(r.lado, pose.antenas * (1 + 0.3 * Math.sin(i))));
  for (const i of r.papeis.placas ?? []) somar(i, q.eixo(r.lado, pose.placas));
  for (const i of r.papeis.furcula ?? []) somar(i, q.eixo(r.lado, pose.furcula));
  if (pose.axial) { const ax = r.papeis.axial; ax.forEach((i, n) => { const a = pose.axial(n / Math.max(1, ax.length - 1)); somar(i, eixoQ(a.pitch ?? 0, a.yaw ?? 0, a.roll ?? 0)); }); }
  if (pose.juntas) for (const [i, d] of pose.juntas) somar(i, d);

  // propaga: delta de mundo de cada junta = delta do pai × delta local (eixos de repouso)
  const delta = i => Rw.get(i) ?? q.id();
  const pernaDe = new Map(); r.papeis.pernas.forEach((l, n) => l.cadeia.forEach(i => pernaDe.set(i, n)));
  const feitas = new Set();
  for (const i of cache.ordem) {
    const p = r.paiJ(i), Rp = p >= 0 ? delta(p) : q.id();
    const n = pernaDe.get(i);
    if (n !== undefined && pose.pes && pose.pes[n] && !feitas.has(n)) { resolverPerna(r, r.papeis.pernas[n], Rp, pose.pes[n], Rw, pose); feitas.add(n); }
    if (!Rw.has(i)) Rw.set(i, q.mul(Rp, local.get(i) ?? q.id()));
  }
  // translação do corpo (na raiz do tronco)
  const raizT = tr[0] ?? cache.ordem[0];
  // rotações locais glTF: local_anim = inv(QWpai_anim) * (Rw_i * QW_i)
  for (const i of cache.ordem) {
    const p = r.pai[i];
    const QWi = q.mul(Rw.get(i), r.QW[i]);
    const QWp = p >= 0 ? q.mul(paiDelta(r, Rw, p), r.QW[p]) : q.id();
    const rot = q.norm(q.mul(q.inv(QWp), QWi));
    const e = { rotation: q.continuo(rot, r.restLocal[i].r) };
    if (i === raizT && (c.f || c.u || c.s)) {
      const desl = v.add(v.add(v.mul(r.frente, c.f * r.H), v.mul(r.cima, c.u * r.H)), v.mul(r.lado, c.s * r.H));
      const dl = q.rot(q.inv(p >= 0 ? q.mul(paiDelta(r, Rw, p), r.QW[p]) : q.id()), desl);
      const base = r.restLocal[i].t;
      // escala do pai: converte deslocamento de mundo para unidades locais
      const esc = escalaMundo(r, p);
      e.translation = v.add(base, v.mul(dl, 1 / esc));
    }
    out.set(i, e);
  }
  return { local: out, Rw, P };
}
function paiDelta(r, Rw, p) { while (p >= 0 && !Rw.has(p)) p = r.pai[p]; return p >= 0 ? Rw.get(p) : q.id(); }
const escCache = new WeakMap();
function escalaMundo(r, p) {
  if (p < 0) return 1;
  let m = escCache.get(r); if (!m) escCache.set(r, (m = new Map()));
  if (!m.has(p)) { let s = 1, k = p; while (k >= 0) { const n = r.N[k]; s *= n.scale ? (Math.abs(n.scale[0]) + Math.abs(n.scale[1]) + Math.abs(n.scale[2])) / 3 : 1; k = r.pai[k]; } m.set(p, s); }
  return m.get(p);
}
function papel(r) { return r.papeis; }

/** Posição de mundo animada de uma junta: segue a cadeia de deltas a partir da raiz do tronco. */
export function posAnimada(r, Rw, pose, i) {
  // cadeia de ancestrais-junta
  const cadeia = []; let k = i; while (k >= 0) { cadeia.unshift(k); k = r.paiJ(k); }
  const raiz = cadeia[0], c = pose.corpo;
  let p = v.add(r.P[raiz], v.add(v.add(v.mul(r.frente, c.f * r.H), v.mul(r.cima, c.u * r.H)), v.mul(r.lado, c.s * r.H)));
  for (let n = 1; n < cadeia.length; n++) {
    const a = cadeia[n - 1], b = cadeia[n];
    p = v.add(p, q.rot(Rw.get(a) ?? q.id(), v.sub(r.P[b], r.P[a])));
  }
  return p;
}

function resolverPerna(r, l, Rbase, alvo, Rw, pose) {
  const c = l.cadeia, s = l.seg, n = s.length;
  // posição animada da primeira junta da perna (o pai já está em Rw)
  const pai = r.paiJ(c[0]);
  const X0 = pai >= 0 ? v.add(posAnimada(r, Rw, pose, pai), q.rot(Rbase, v.sub(r.P[c[0]], r.P[pai]))) : r.P[c[0]];
  // guinada da perna espraiada / heading: mantém o pé "em pé" (só yaw do corpo)
  const yawCorpo = q.eixo(r.cima, pose.corpo.yaw);
  if (l.par < 0) { // um segmento: mira; o pé fica na esfera do raio, na altura do alvo
    const Rr = v.len(s[0]), D = v.sub(alvo, X0), dv = v.dot(D, r.cima), Dh = v.sub(D, v.mul(r.cima, dv));
    if (Math.abs(dv) < Rr && v.len(Dh) > 1e-6) alvo = v.add(X0, v.add(v.mul(v.norm(Dh), Math.sqrt(Rr * Rr - dv * dv)), v.mul(r.cima, dv)));
    const d0 = q.rot(Rbase, s[0]);
    const R = q.mul(q.entre(d0, v.sub(alvo, X0)), Rbase);
    Rw.set(c[0], R); return;
  }
  let nrm;
  // segmentos antes do par seguem a base (com guinada para espraiadas)
  let Rpre = Rbase, yawP = yawCorpo;
  if (l.espraiada) {
    const restH = horiz(r, q.rot(Rbase, v.sub(l.neutro, r.P[c[0]]))), agoraH = horiz(r, v.sub(alvo, X0));
    if (v.len(restH) > 1e-6 && v.len(agoraH) > 1e-6) {
      // guinada com sinal em torno de cima, atenuada quando o alvo passa perto do quadril (senão vira 180° num quadro)
      const w = clamp(v.len(agoraH) / (0.4 * v.len(restH)), 0, 1), ang = Math.atan2(v.dot(v.cross(restH, agoraH), r.cima), v.dot(restH, agoraH));
      const y = q.eixo(r.cima, clamp(ang * w, -1.4, 1.4)); Rpre = q.mul(y, Rbase); yawP = q.mul(y, yawCorpo); }
  }
  { let Xp = X0; for (let k = 0; k < l.par; k++) Xp = v.add(Xp, q.rot(Rpre, s[k])); nrm = normalPerna(r, l, alvo, Xp, Rpre); }
  const inc0 = pose._ponta?.[r.papeis.pernas.indexOf(l)] ?? 0;
  const raboCom = (ang, nr) => { const R = q.mul(q.eixo(nr, ang), q.mul(q.eixo(r.lado, inc0), yawP)); let t = [0, 0, 0]; for (let k = l.par + 2; k < n; k++) t = v.add(t, q.rot(R, s[k])); return { R, t }; };
  // abdução: gira a perna inteira para que o plano do joelho contenha o alvo (rolagem do corpo, alvos fora do plano)
  // (o par não é exatamente plano: o desvio para fora do plano, a+b·n, é preservado)
  const xDe = R => { let X = X0; for (let k = 0; k < l.par; k++) X = v.add(X, q.rot(R, s[k])); return X; };
  for (let it = 0; it < 3; it++) {
    const Xi = xDe(Rpre), D = v.sub(v.sub(alvo, raboCom(0, nrm).t), Xi), dl = v.len(D);
    if (dl < 1e-9) break;
    const d = v.mul(D, 1 / dl), off = v.dot(v.add(q.rot(Rpre, l.seg[l.par]), q.rot(Rpre, l.seg[l.par + 1])), nrm);
    const sn = clamp(off / dl, -0.95, 0.95), cc = sn / Math.sqrt(1 - sn * sn);
    const np = v.norm(v.sub(nrm, v.mul(d, v.dot(nrm, d))));
    const n2 = v.norm(v.add(np, v.mul(d, cc)));
    Rpre = q.mul(q.entre(nrm, n2), Rpre); nrm = n2;
  }
  let X = X0;
  for (let k = 0; k < l.par; k++) { Rw.set(c[k], Rpre); X = v.add(X, q.rot(Rpre, s[k])); }
  // base ortonormal do plano da perna
  const up = v.norm(v.sub(r.cima, v.mul(nrm, v.dot(r.cima, nrm)))), e1 = v.norm(v.cross(up, nrm));
  const a = q.rot(Rpre, s[l.par]), b = q.rot(Rpre, s[l.par + 1]);
  const p2 = w => [v.dot(w, e1), v.dot(w, up)];
  const A = p2(a), B = p2(b), L1 = Math.hypot(...A), L2 = Math.hypot(...B);
  // pantógrafo: segmentos depois do par mantêm a orientação do repouso (só yaw do corpo). Sem alcance, o segmento
  // final dobra (calcanhar sobe / toe-off) o mínimo necessário, como no apoio real
  let fim = raboCom(0, nrm);
  // IK suave: perto da extensão total acos tem derivada infinita (estalo do joelho); acima de 96% o alcance
  // satura exponencialmente e o déficit/toe-off passam a mirar esse limite
  const lim = (L1 + L2) * 0.96, dist = f => Math.hypot(...p2(v.sub(v.sub(alvo, f.t), X)));
  const iPerna = r.papeis.pernas.indexOf(l), aFixo = pose._aFixo?.[iPerna];
  if (l.par + 2 < n && aFixo !== undefined) fim = raboCom(aFixo, nrm); // ângulo já suavizado no tempo pelo executor
  else if (l.par + 2 < n && dist(fim) > lim) {
    // Newton a partir de zero: ângulo contínuo no tempo
    // sentido anatômico: o que levanta a junta do pantógrafo (calcanhar/boleto sobe), igual em todo quadro
    const f = a => dist(raboCom(a, nrm)), h = 1e-3, sg = l.sgPonta;
    let a = 0;
    for (let it = 0; it < 8; it++) {
      const fa = f(a * sg) - lim; if (fa <= 1e-5) break;
      const der = (f((a + h) * sg) - f((a - h) * sg)) / (2 * h); if (der >= -1e-6) break;
      a = clamp(a - fa / der, 0, 1.1);
    }
    fim = raboCom(a * sg, nrm);
    if (pose._aOut) pose._aOut[iPerna] = a * sg;
  }
  const Rfim = fim.R, rabo = fim.t;
  const efet = v.sub(alvo, rabo);
  const T = p2(v.sub(efet, X));
  if (pose._deficit) pose._deficit[r.papeis.pernas.indexOf(l)] = Math.max(0, Math.hypot(...T) - lim);
  const Lmax = (L1 + L2) * 0.9995, dt0 = Math.hypot(...T);
  const d = clamp(dt0 > lim ? lim + (Lmax - lim) * (1 - Math.exp(-(dt0 - lim) / (Lmax - lim))) : dt0, Math.abs(L1 - L2) + 1e-6, Lmax);
  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const beta = Math.atan2(T[1], T[0]), th1 = beta + l.dobra * Math.acos(cosA);
  const K = [L1 * Math.cos(th1), L1 * Math.sin(th1)], Tc = [d * Math.cos(beta), d * Math.sin(beta)];
  const th2 = Math.atan2(Tc[1] - K[1], Tc[0] - K[0]);
  const R1 = q.mul(q.eixo(nrm, th1 - Math.atan2(A[1], A[0])), Rpre);
  const R2 = q.mul(q.eixo(nrm, th2 - Math.atan2(B[1], B[0])), Rpre);
  Rw.set(c[l.par], R1);
  if (l.par + 1 < c.length) Rw.set(c[l.par + 1], R2);
  for (let k = l.par + 2; k < c.length; k++) Rw.set(c[k], Rfim);
}
const horiz = (r, w) => v.sub(w, v.mul(r.cima, v.dot(w, r.cima)));
