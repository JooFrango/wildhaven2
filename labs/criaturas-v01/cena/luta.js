// Luta-piloto criatura × criatura (?luta=arumbar,sirocauro). O contato decide o golpe:
// - a IA de cada animal escolhe aproximar, ameaçar, flanquear, investir/morder, esquivar, recuperar o fôlego ou ceder;
// - na janela ativa do ataque, as amostras da arma (chifres e testa; focinho e mandíbula) são varridas de um passo para
//   o seguinte contra as regiões do outro corpo (cápsulas presas aos ossos, vulneráveis ou de armadura);
// - só há dano quando a arma alcança uma região vulnerável; na armadura ela desvia; sem toque é erro, mesmo rente;
// - som, sangue, marca e reação partem do ponto de contato; os troncos continuam separados (colisao.mjs).
// O corpo só anda o que o clipe anda (extras.lab.mov). Virar sem andar só com os clipes de giro (passos); andando,
// uma curva limitada pelo raio mínimo do corpo. Passo fixo de 1/60 s e semente própria: a mesma semente dá a mesma luta.
import * as THREE from "three";
import { XorShift32 } from "../encontros/resolver.mjs";
import { separar, penetracao, bordaFrontal } from "./colisao.mjs";

export const PASSO = 1 / 60;
const DESLIZE = 0.2; // m/s: o máximo que a direção pode arrastar o pé em apoio mais distante da raiz
const UP = new THREE.Vector3(0, 1, 0);
const ang = v => Math.atan2(-v.z, v.x);
const dif = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const env = (t, a, b, c, d) => (t <= a || t >= d ? 0 : t < b ? (t - a) / (b - a) : t <= c ? 1 : (d - t) / (d - c));
const ARMADURA = /head|skull|jaw|horn|scute|hinge|shield|armor|plate|boss/i;
const PESO_REGIAO = { flanco: 1, tronco: 1, "pescoço": 0.9, perna: 0.6, "braço": 0.55, cauda: 0.3 }; // o mesmo golpe pesa menos numa extremidade
const PASSIVO = /^(freio|parado|ameaca|aviso|reacao|folego|impacto|vitoria|desequilibrio)$/;
const PASSADA = /^lab_(andar|curva_esq|curva_dir)$/;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

// O que cada espécie sabe fazer no piloto. Distâncias em m (folga = espaço livre entre os troncos), tempos em s,
// fôlego e vida em fração. vmin: velocidade de aproximação da arma (m/s) abaixo da qual o toque vira raspão.
const ESTILOS = {
  arumbar: {
    estilo: "carga", massa: 3500, arma: "chifres", cabeca: /_Head$/, ombroBlindado: 0.6, ceder: 0.3,
    investida: { nome: "investida", clipe: "lab_atk_carga_chifres_erro", custo: 0.32, vmin: 2.0, dano: 0.16, porVn: 0.05, max: 0.45, empurra: true, folga: [1.8, 4.2], espera: 2.2 },
  },
  sirocauro: {
    estilo: "flanco", massa: 2400, arma: "mordida", cabeca: /_head$/, pescoco: /_neck_0$/, dorsoBlindado: 0.72, ceder: 0.4,
    bote: { nome: "bote", clipe: "lab_atk_mordida_investida", custo: 0.18, vmin: 1.2, dano: 0.07, porVn: 0.025, max: 0.16, alcance: [1.6, 3.8], espera: 1.4 },
    mordida: { nome: "mordida", clipe: "lab_atk_mordida", custo: 0.1, vmin: 0.8, dano: 0.06, porVn: 0.025, max: 0.14, alcance: [0, 1.6], espera: 1.2 },
  },
};

// ---------- geometria ----------
function pontoNoSegmento(p, a, b, out) {
  _s1.subVectors(b, a); const t = clamp(_s2.subVectors(p, a).dot(_s1) / Math.max(1e-9, _s1.lengthSq()), 0, 1);
  return out.copy(a).addScaledVector(_s1, t);
}
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3();
// pontos mais próximos entre dois segmentos (Ericson, Real-Time Collision Detection 5.1.9); devolve a distância
function segSeg(p1, q1, p2, q2, c1, c2) {
  const d1 = _t1.subVectors(q1, p1), d2 = _t2.subVectors(q2, p2), r = _t3.subVectors(p1, p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s = 0, t = 0;
  if (a > 1e-9 || e > 1e-9) {
    if (a <= 1e-9) t = clamp(f / e, 0, 1);
    else {
      const c = d1.dot(r);
      if (e <= 1e-9) s = clamp(-c / a, 0, 1);
      else {
        const b = d1.dot(d2), den = a * e - b * b;
        s = den > 1e-12 ? clamp((b * f - c * e) / den, 0, 1) : 0; t = (b * s + f) / e;
        if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
      }
    }
  }
  c1.copy(p1).addScaledVector(d1, s); c2.copy(p2).addScaledVector(d2, t);
  return c1.distanceTo(c2);
}
function ajustarCapsula(pts) { // PCA: eixo de maior espalhamento, comprimento por quantis, raio pelo 75º percentil
  const c = new THREE.Vector3(); for (const p of pts) c.add(p); c.divideScalar(pts.length);
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (const p of pts) { const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  const e = new THREE.Vector3(1, 0.31, 0.17).normalize();
  for (let k = 0; k < 24; k++) { e.set(xx * e.x + xy * e.y + xz * e.z, xy * e.x + yy * e.y + yz * e.z, xz * e.x + yz * e.y + zz * e.z); const L = e.length(); if (L < 1e-12) { e.set(1, 0, 0); break; } e.divideScalar(L); }
  const ts = [], ds = [];
  for (const p of pts) { _a.subVectors(p, c); const t = _a.dot(e); ts.push(t); ds.push(_a.addScaledVector(e, -t).length()); }
  ts.sort((a, b) => a - b); ds.sort((a, b) => a - b);
  const q = (l, f) => l[Math.floor((l.length - 1) * f)];
  const r = Math.max(0.05, q(ds, 0.75)), t0 = q(ts, 0.03), t1 = q(ts, 0.97), m = (t0 + t1) / 2;
  return { a: c.clone().addScaledVector(e, Math.min(t0 + r, m)), b: c.clone().addScaledVector(e, Math.max(t1 - r, m)), r };
}

// Pontos da malha em repouso por osso dominante (espaço da raiz da instância, com rumo 0 na origem).
function osteologia(inst) {
  inst.raiz.position.set(0, 0, 0); inst.raiz.rotation.set(0, 0, 0); inst.raiz.updateMatrixWorld(true);
  const frente = new THREE.Vector3(...inst.r0.frente).applyQuaternion(inst.r0.orientacao).setY(0).normalize();
  const lado = new THREE.Vector3(-frente.z, 0, frente.x); // direita
  const porOsso = new Map(), p = new THREE.Vector3();
  inst.lods[0].traverse(m => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, sk = m.skeleton;
    const passo = Math.max(1, Math.floor(P.count / 5000));
    for (let i = 0; i < P.count; i += passo) {
      let j = 0, mw = -1; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w > mw) { mw = w; j = SI.getComponent(i, c); } }
      const osso = sk.bones[j];
      p.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix).applyMatrix4(sk.boneInverses[j]).applyMatrix4(osso.matrixWorld);
      let l = porOsso.get(osso); if (!l) porOsso.set(osso, (l = [])); l.push(p.clone());
    }
  });
  return { frente, lado, porOsso, F: v => v.dot(frente), L: v => v.dot(lado) };
}
const paraOsso = (osso, w) => w.clone().applyMatrix4(new THREE.Matrix4().copy(osso.matrixWorld).invert());
function nomeRegiao(n) {
  return /head|skull/i.test(n) ? "cabeça" : /jaw/i.test(n) ? "mandíbula" : /neck|mane|ruff/i.test(n) ? "pescoço" : /tail|tassel/i.test(n) ? "cauda"
    : /scute|hinge|plate/i.test(n) ? "placas do dorso" : /arm|hand/i.test(n) ? "braço" : /leg|knee|ankle|hip|foot|shoulder|thigh|upper|lower/i.test(n) ? "perna" : "tronco";
}
// Regiões: uma cápsula por osso com malha (armadura por nome); o tronco de quem tem ombro blindado se divide em ombro (armadura) e flanco.
function regioes(ost, est) {
  const out = [], add = (osso, pts, tipo, nome) => {
    if (pts.length < 6) return; // pontas de cauda low-poly têm poucos vértices e também precisam de cápsula
    const c = ajustarCapsula(pts), eixo = _t1.subVectors(c.b, c.a), len = eixo.length() + 2 * c.r;
    const n = nome === "cauda" && len > 3 * c.r ? Math.min(4, Math.floor(pts.length / 6), Math.ceil(len / (2 * c.r))) : 1;
    if (n > 1) { // cauda afinando: uma cápsula só deixaria a ponta de fora; corta ao longo do eixo e ajusta cada trecho
      eixo.normalize(); const ord = [...pts].sort((p, q) => p.dot(eixo) - q.dot(eixo)), k = Math.ceil(ord.length / n);
      for (let i = 0; i < n; i++) add2(osso, ord.slice(i * k, (i + 1) * k), tipo, nome);
    } else add2(osso, pts, tipo, nome, c);
  }, add2 = (osso, pts, tipo, nome, c = pts.length >= 6 && ajustarCapsula(pts)) => { if (c) out.push({ osso, nome, tipo, a: paraOsso(osso, c.a), b: paraOsso(osso, c.b), r: c.r, A: new THREE.Vector3(), B: new THREE.Vector3() }); };
  for (const [osso, pts] of ost.porOsso) {
    const nome = nomeRegiao(osso.name), arm = ARMADURA.test(osso.name);
    const tronco = nome === "tronco" && /body|pelvis|spine|chest|torso/i.test(osso.name);
    if (tronco && est.ombroBlindado) { // frente do tronco blindada (escudos do ombro)
      const fs = pts.map(ost.F).sort((a, b) => a - b), corte = fs[Math.floor((fs.length - 1) * est.ombroBlindado)];
      add(osso, pts.filter(p => ost.F(p) >= corte), "armadura", "ombro blindado");
      add(osso, pts.filter(p => ost.F(p) < corte), "vulneravel", "flanco");
    } else if (tronco && est.dorsoBlindado) { // placas no alto do dorso
      const us = pts.map(p => p.y).sort((a, b) => a - b), corte = us[Math.floor((us.length - 1) * est.dorsoBlindado)];
      add(osso, pts.filter(p => p.y >= corte), "armadura", "placas do dorso");
      add(osso, pts.filter(p => p.y < corte), "vulneravel", "flanco");
    } else add(osso, pts, arm ? "armadura" : "vulneravel", nome === "tronco" ? "flanco" : nome);
  }
  return out;
}
// Amostras da arma presas ao osso da cabeça: pontas e meio dos chifres + testa, ou ponta do focinho + meio da mandíbula.
function armas(ost, est, inst) {
  const cab = [...ost.porOsso.keys()].find(o => est.cabeca.test(o.name)); if (!cab) throw new Error(inst.id + ": osso da cabeça não achado");
  const pts = ost.porOsso.get(cab), F = ost.F, L = ost.L, U = p => p.y, out = [];
  const add = (w, r, nome) => out.push({ osso: cab, local: paraOsso(cab, w), r, nome, ant: new THREE.Vector3(), cur: new THREE.Vector3() });
  if (est.arma === "chifres") {
    const maxL = Math.max(...pts.map(p => Math.abs(L(p)))), origem = new THREE.Vector3().setFromMatrixPosition(cab.matrixWorld);
    const bosses = []; inst.lods[0].traverse(o => /hornboss/i.test(o.name) && bosses.push(o.getWorldPosition(new THREE.Vector3())));
    for (const s of [-1, 1]) {
      const lado = pts.filter(p => L(p) * s > 0.35 * maxL); if (!lado.length) continue;
      const nota = p => L(p) * s + 0.7 * U(p) + 0.2 * F(p), ponta = lado.reduce((m, p) => (nota(p) > nota(m) ? p : m));
      const base = bosses.length ? bosses.reduce((m, b) => (b.distanceTo(ponta) < m.distanceTo(ponta) ? b : m)) : origem.clone().lerp(ponta, 0.45);
      add(base, 0.16, "chifre base"); add(base.clone().lerp(ponta, 0.55), 0.13, "chifre meio"); add(ponta, 0.09, "ponta do chifre");
    }
    add(pts.reduce((m, p) => (F(p) + 0.2 * U(p) > F(m) + 0.2 * U(m) ? p : m)), 0.22, "testa");
  } else {
    const ponta = pts.reduce((m, p) => (F(p) > F(m) ? p : m)), f0 = Math.min(...pts.map(F));
    const frente = pts.filter(p => F(p) > F(ponta) - 0.3 * (F(ponta) - f0)), meio = new THREE.Vector3();
    frente.forEach(p => meio.add(p)); meio.divideScalar(frente.length);
    const ls = frente.map(L), r = clamp((Math.max(...ls) - Math.min(...ls)) * 0.4, 0.08, 0.6);
    add(ponta, r * 0.8, "focinho"); add(meio, r, "mandíbula");
  }
  return { osso: cab, amostras: out };
}
// Sola de cada pé (vértice mais baixo do osso do tornozelo/pé), para medir deslize no apoio.
function pes(ost) {
  const out = [];
  for (const [osso, pts] of ost.porOsso) if (/(ankle|foot)$/i.test(osso.name)) {
    const sola = pts.reduce((m, p) => (p.y < m.y ? p : m)); out.push({ osso, local: paraOsso(osso, sola), raio: Math.hypot(sola.x, sola.z), ant: new THREE.Vector3(), cur: new THREE.Vector3() });
  }
  return out;
}

// ---------- lutador ----------
class Lutador {
  constructor(luta, inst) {
    this.luta = luta; this.inst = inst; this.id = inst.id; this.est = ESTILOS[inst.id];
    if (!this.est) throw new Error("espécie sem estilo de luta no piloto: " + inst.id);
    inst.passeio = false; inst.movivel = false; inst.sempreAnima = true;
    inst.filtroMarcador = m => !m.contato; // o som de contato sai do contato real, não do relógio do clipe
    this.ost = osteologia(inst); this.regioes = regioes(this.ost, this.est);
    // separação física: comprimento da caixa só do tronco ao pescoço; a do laboratório alcança a cabeça e parava a investida antes dos chifres
    // (cabeça e cauda ficam com as cápsulas; a largura não muda). As decisões (folga) seguem com a caixa do laboratório.
    this.caixa = inst.corpo;
    const fx = Math.abs(this.ost.frente.x) > 0.5, eixo = this.ost.frente, ts = [];
    for (const [o, pts] of this.ost.porOsso) if (/^(flanco|pescoço)$/.test(nomeRegiao(o.name) === "tronco" ? "flanco" : nomeRegiao(o.name))) for (const v of pts) ts.push(v.x * eixo.x + v.z * eixo.z);
    if (ts.length > 20) {
      ts.sort((a, b) => a - b); const a = ts[Math.floor(ts.length * 0.02)], b = ts[Math.floor(ts.length * 0.98)], c = (a + b) / 2 * Math.sign(fx ? eixo.x : eixo.z), h = (b - a) / 2;
      const k = { ...inst.corpo, [fx ? "x" : "z"]: c, [fx ? "rx" : "rz"]: h }; k.alcance = Math.hypot(Math.abs(k.x) + k.rx, Math.abs(k.z) + k.rz); this.caixa = k;
    } this.arma = armas(this.ost, this.est, inst); this.pes = pes(this.ost);
    inst.marcas ??= luta.ctx.prepararMarcas(inst.lods);
    this.cabeca = this.arma.osso; this.pescoco = this.est.pescoco ? [...this.ost.porOsso.keys()].find(o => this.est.pescoco.test(o.name)) : null;
    this.meiaLargura = Math.abs(this.ost.frente.x) > 0.5 ? inst.corpo.rz : inst.corpo.rx; // meia largura do tronco (eixo lateral da caixa)
    this.posAnt = new THREE.Vector3(); this.roll = 0; this.raioPes = Math.max(1, ...this.pes.map(p => p.raio));
  }
  get pos() { return this.inst.pos; }
  get tronco() { return { pos: this.inst.pos, rumo: this.inst.rumo, corpo: this.caixa }; }
  frente(out = new THREE.Vector3()) { return out.copy(this.inst.frente).applyAxisAngle(UP, this.inst.rumo).setY(0).normalize(); }
  direita(out = new THREE.Vector3()) { const f = this.frente(out); return out.set(-f.z, 0, f.x); }
  reiniciar(pos, rumoAng) {
    const i = this.inst;
    if (i.antes) { for (const a of i.antes.acoes) a.stop(); i.antes = null; }
    i.clipe = null; i.acoes = [];
    Object.assign(this, { vida: 1, folego: 1, deseq: 0, espera: 0, cedendo: false, venceu: false, acao: null, raspou: false, rugiu: false, recuarAte: 0, esquivouDe: -1, mira: null, roll: 0, mirada: null });
    i.pos.copy(pos); this.fazer("parado", "lab_ocioso", { loop: true, dur: 0.6, misturar: 0 });
    i.rumo = rumoAng - ang(i.frente); i.raiz.rotation.set(0, i.rumo, 0);
    if (i.marcas) { for (const c of i.marcas.uMC.value) c.w = 0; i.marcas.prox = 0; }
    this.posAnt.copy(pos); this.amostrasAnt = false;
  }
  // nova ação; um clipe em loop que continua não recomeça
  fazer(tipo, clipe, o = {}) {
    const i = this.inst, loop = !!o.loop, mesmo = loop && this.acao?.loop && this.acao.clipe === clipe;
    if (!mesmo) {
      const fase = loop && this.acao?.loop && PASSADA.test(clipe) && PASSADA.test(this.acao.clipe) ? i.tc : null;
      i.tocar(clipe, { loop, misturar: o.misturar ?? 0.22 });
      if (fase !== null) i.tempo = fase % i.dur; // andar ↔ curvas: mesma passada, sem pé trocado na mistura
    }
    this.acao = { tipo, clipe, loop, t: 0, dur: o.dur ?? (loop ? 0.5 : i.dur), ...o };
    return this.acao;
  }
  // regiões, armas e pés no mundo depois da pose; novoPasso=false só refaz a posição atual (correção no mesmo passo)
  atualizarMundo(novoPasso = true) {
    for (const r of this.regioes) { r.A.copy(r.a).applyMatrix4(r.osso.matrixWorld); r.B.copy(r.b).applyMatrix4(r.osso.matrixWorld); }
    for (const x of [...this.arma.amostras, ...this.pes]) {
      if (novoPasso && this.amostrasAnt) x.ant.copy(x.cur);
      x.cur.copy(x.local).applyMatrix4(x.osso.matrixWorld);
      if (!this.amostrasAnt) x.ant.copy(x.cur);
    }
    this.amostrasAnt = true;
  }
}

// ---------- luta ----------
export class Luta {
  constructor(ctx) {
    this.ctx = ctx; const { P } = ctx;
    this.lutadores = P.luta.map(id => new Lutador(this, ctx.nova(id)));
    if (this.lutadores.length !== 2) throw new Error("a luta-piloto pede duas espécies");
    this.esfera = new THREE.Sphere(); this.frustum = new THREE.Frustum();
    this.cam = { pos: new THREE.Vector3(), alvo: new THREE.Vector3(), s: 0 };
    this.depurar = P.caixas ? new Depuracao(ctx.cena, this) : null;
    this.rotulo = criarRotulo(ctx.camera, "REPLAY · 0,25×"); this.rotulo1 = criarRotulo(ctx.camera, "REPLAY · 1×"); ctx.cena.add(ctx.camera);
    this.acc = 0; this.t = 0; this.fim = null; this.reproducao = null;
  }
  reiniciar(semente) {
    const { ctx } = this; this.semente = semente; this.rng = new XorShift32((semente * 2654435761) >>> 0 || 1); ctx.semear(semente);
    const rnd = () => this.rng.nextF64();
    this.t = 0; this.acc = 0; this.fim = null; this.eventos = []; this.fita = []; this.serie = []; this.ataqueId = 0;
    this.verif = { passos: 0, troncoSobreposicaoMax: 0, correcaoPenetracao: 0, correcaoMax: 0, pes: {}, danoSemContato: 0 };
    ctx.sangue.limpar();
    // arumbar no centro; o sirocauro chega de lado, a 18-26 m, de frente para ele
    const [A, B] = this.lutadores, c = ctx.centro.clone(), ra = rnd() * Math.PI * 2;
    A.reiniciar(c, ra);
    const lado = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 1.1), dist = 18 + rnd() * 8, dirB = ra + lado;
    const pb = c.clone().add(new THREE.Vector3(Math.cos(dirB), 0, -Math.sin(dirB)).multiplyScalar(dist));
    B.reiniciar(pb, dirB + Math.PI + (rnd() - 0.5) * 0.5);
    for (const L of this.lutadores) { L.reacao = 0.3 + rnd() * 0.8; L.pos.y = ctx.alturaEm(L.pos.x, L.pos.z); }
    this.posarTudo(PASSO);
    this.enquadrar(PASSO, true);
  }
  async prepararSons() { // sons do contato que os clipes destas espécies não pedem (carregados uma vez)
    const m = this.ctx.motor(); if (!m) return;
    const ids = ["impacto_chifres", "impacto_golpe", "impacto_mordida", "estalo", "escamas", "rasgar"];
    await Promise.all(ids.flatMap(id => (m.kit.compartilhado[id]?.variantes ?? []).map(v => m.buffer(v.arquivo))));
  }
  avancar(dt) {
    if (this.reproducao) return this.passoReplay(dt);
    if (!this.eventos || this.pausada) return;
    this.acc += dt;
    while (this.acc >= PASSO) { this.acc -= PASSO; this.passo(PASSO); }
  }
  ir(t, semente = this.semente) { // inspeção: para o relógio e simula até o instante t (sem som)
    const { estado } = this.ctx, audio = estado.audio; estado.audio = false; this.pausada = true;
    if (semente !== this.semente || t < this.t) this.reiniciar(semente);
    while (this.t < t - 1e-9) this.passo(PASSO);
    estado.audio = audio; this.desenhar(); return this.t;
  }
  simular(semente, limite = 110) { // sem desenhar e sem som: resumo da luta (varredura de sementes)
    const { estado } = this.ctx, antes = { ...estado }; Object.assign(estado, { audio: false, efeitos: false });
    this.reiniciar(semente);
    while (!(this.fim && this.t >= this.fim.t + 1) && this.t < limite) this.passo(PASSO);
    Object.assign(estado, antes);
    return this.resumo();
  }

  // ---------- um passo da simulação ----------
  passo(dt) {
    const { ctx } = this, [A, B] = this.lutadores;
    this.t += dt; this.verif.passos++;
    for (const L of this.lutadores) { L.posAnt.copy(L.pos); this.pensar(L, L === A ? B : A, dt); }
    for (const L of this.lutadores) this.mover(L, L === A ? B : A, dt);
    // troncos: o mais pesado cede menos
    // o mais pesado cede menos; quem está parado (freando, ameaçando, se recuperando) não é arrastado por quem se move
    // quem avançou sobre o outro neste passo absorve a separação; sem avanço claro, decide a massa (e quem está parado não é arrastado)
    _d.subVectors(B.pos, A.pos).setY(0).normalize();
    const avA = Math.max(0, _a.subVectors(A.pos, A.posAnt).dot(_d)), avB = Math.max(0, -_a.subVectors(B.pos, B.posAnt).dot(_d));
    const pa = PASSIVO.test(A.acao.tipo), pb = PASSIVO.test(B.acao.tipo);
    const pesoA = this.pesoA = avA + avB > 0.002 ? avA / (avA + avB) : pa === pb ? B.est.massa / (A.est.massa + B.est.massa) : pa ? 0 : 1;
    for (const L of this.lutadores) (L._ult ??= new THREE.Vector3()).copy(L.pos);
    for (let k = 0; k < 3 && separar(A.tronco, B.tronco, pesoA); k++);
    for (const L of this.lutadores) { L.etapa ??= {}; L.etapa.tronco = Math.hypot(L.pos.x - L._ult.x, L.pos.z - L._ult.z); L._ult.copy(L.pos); }
    for (const L of this.lutadores) L.pos.y = ctx.alturaEm(L.pos.x, L.pos.z);
    const p = penetracao(A.tronco, B.tronco); this.verif.troncoSobreposicaoMax = Math.max(this.verif.troncoSobreposicaoMax, p?.menor ?? 0);
    this.posarTudo(dt);
    for (const L of this.lutadores) { L.etapa ??= {}; L.etapa.ancora = Math.hypot(L.pos.x - L._ult.x, L.pos.z - L._ult.z); L._ult.copy(L.pos); }
    for (const L of this.lutadores) this.contato(L, L === A ? B : A, dt);
    for (const L of this.lutadores) { L.etapa ??= {}; L.etapa.arma = Math.hypot(L.pos.x - L._ult.x, L.pos.z - L._ult.z); L._ult.copy(L.pos); }
    this.separarCorpos(A, B, pesoA);
    for (const L of this.lutadores) { L.etapa ??= {}; L.etapa.corpos = Math.hypot(L.pos.x - L._ult.x, L.pos.z - L._ult.z); L._ult.copy(L.pos); }
    for (const L of this.lutadores) this.medirPes(L, dt);
    this.enquadrar(dt);
    if (this.gravarFita) this.gravarPasso();
    if (this.verif.passos % 30 === 0) this.serie.push([+this.t.toFixed(2), ...this.lutadores.flatMap(L => [+L.vida.toFixed(3), +L.folego.toFixed(3), L.acao.tipo])]);
    this.verificarFim();
  }
  posarTudo(dt) {
    for (const L of this.lutadores) {
      const i = L.inst;
      i.atualizar(dt, this.frustum, this.cam.pos, this.esfera);
      i.raiz.quaternion.setFromAxisAngle(UP, i.rumo);
      if (L.roll) i.raiz.quaternion.premultiply(_q.setFromAxisAngle(L.frente(_c), L.roll));
      i.raiz.updateMatrixWorld(true);
      this.mirarCabeca(L);
      L.atualizarMundo();
      if (i.antes && L.amostrasAnt) this.ancorarPes(L);
    }
  }
  // durante a mistura entre dois clipes a pose muda sob os pés: a raiz acompanha para os pés de apoio ficarem no chão
  ancorarPes(L) {
    const h = p => p.ant.y - this.ctx.alturaEm(p.ant.x, p.ant.z);
    const P = L.pes.filter(p => h(p) < 0.15 && Math.abs(p.cur.y - p.ant.y) / PASSO < 0.3);
    if (!P.length) return;
    let ax = 0, az = 0, cx = 0, cz = 0;
    for (const p of P) { ax += p.ant.x; az += p.ant.z; cx += p.cur.x; cz += p.cur.z; }
    ax /= P.length; az /= P.length; cx /= P.length; cz /= P.length;
    let fi = 0; // giro em torno de Y que leva os apoios de antes para agora (ajuste rígido 2D)
    if (P.length > 1) { let num = 0, den = 0; for (const p of P) { const ux = p.ant.x - ax, uz = p.ant.z - az, vx = p.cur.x - cx, vz = p.cur.z - cz; num += ux * vz - uz * vx; den += ux * vx + uz * vz; } fi = -Math.atan2(num, den); }
    fi = clamp(fi, -0.03, 0.03);
    const i = L.inst, c = Math.cos(-fi), sn = Math.sin(-fi), rx = L.pos.x - cx, rz = L.pos.z - cz;
    let tx = cx + rx * c + rz * sn - (cx - ax) - L.pos.x, tz = cz - rx * sn + rz * c - (cz - az) - L.pos.z;
    const m = Math.hypot(tx, tz); if (m > 0.05) { tx *= 0.05 / m; tz *= 0.05 / m; }
    L.pos.x += tx; L.pos.z += tz; L.pos.y = this.ctx.alturaEm(L.pos.x, L.pos.z); i.rumo -= fi;
    i.raiz.quaternion.setFromAxisAngle(UP, i.rumo);
    if (L.roll) i.raiz.quaternion.premultiply(_q.setFromAxisAngle(L.frente(_c), L.roll));
    i.raiz.updateMatrixWorld(true); L.atualizarMundo(false);
  }
  // cabeça e pescoço do mordedor descem/sobem até a altura do ponto mirado (camada sobre o clipe)
  mirarCabeca(L) {
    const a = L.acao; L.mirada = null;
    if (!L.pescoco || a?.tipo !== "ataque" || !a.alvoPonto) return;
    const f = L.inst.ex?.fases; if (!f) return;
    const tc = L.inst.tc, peso = env(tc, f.sinal[1] * 0.5, f.antecipacao[1], f.janela[1], f.recuperacao[0] + 0.5 * (f.recuperacao[1] - f.recuperacao[0]));
    if (peso <= 0) return;
    const focinho = L.arma.amostras[0], piv = _b.setFromMatrixPosition(L.pescoco.matrixWorld);
    const tip = _a.copy(focinho.local).applyMatrix4(focinho.osso.matrixWorld);
    const r = tip.distanceTo(piv); if (r < 1e-3) return;
    const elevAtual = Math.asin(clamp((tip.y - piv.y) / r, -1, 1)), elevAlvo = Math.asin(clamp((a.alvoPonto.y - piv.y) / r, -1, 1));
    const theta = clamp(elevAlvo - elevAtual, -0.9, 0.5) * peso, eixo = L.direita(_c); // + em torno da direita ergue a frente
    const giro = [];
    for (const [osso, parte] of [[L.pescoco, 0.6], [L.cabeca, 0.4]]) {
      _q.setFromAxisAngle(eixo, theta * parte);
      osso.getWorldQuaternion(_q2); _q2.premultiply(_q);
      const pai = osso.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      osso.quaternion.copy(pai.multiply(_q2)); osso.updateMatrixWorld(true);
      giro.push(osso.quaternion.toArray());
    }
    L.mirada = giro;
  }

  // ---------- deslocamento: só o que o clipe anda; curva só andando ----------
  mover(L, op, dt) {
    const i = L.inst, a = L.acao, [V, W, Vl] = i.mov();
    let Wx = 0;
    const alvo = a.mira?.isVector3 ? a.mira : null;
    const rumoDesejado = alvo ? ang(_a.subVectors(alvo, L.pos)) : a.rumoDesejado;
    if (rumoDesejado !== undefined && Math.abs(V) > 0.3) { // andando: correção pequena, limitada ao deslize tolerado no pé mais distante da raiz
      const maxW = (DESLIZE / L.raioPes) * (a.virar ?? 1);
      Wx = clamp(2.2 * dif(rumoDesejado - ang(L.frente(_b))), -maxW, maxW);
    }
    i.rumo += (W + Wx + (a.giro && Math.abs(Vl) > 1 ? a.giro : 0)) * dt; // giro só no ar (pés fora do chão)
    const f = L.frente(_b), r = a.giro ? (a.lado ??= _c.set(-f.z, 0, f.x).clone()) : _c.set(-f.z, 0, f.x); // no salto, o rumo do voo fica o da decolagem
    i.pos.addScaledVector(f, V * dt).addScaledVector(r, Vl * (a.escalaVl ?? 1) * dt);
    L.wx = Wx; (L.posMovido ??= new THREE.Vector3()).copy(i.pos); // para atribuir o deslize: o que veio depois do clipe é empurrão
    // inclinação do desequilíbrio: o corpo tomba para o lado do empurrão enquanto está no ar e volta ao pousar
    L.roll = a.rolar ? a.rolar * 0.17 * env(a.t / Math.max(0.1, a.dur), 0.08, 0.2, 0.32, 0.5) : 0;
  }

  // ---------- decisões ----------
  rel(eu, op) {
    const d = _d.subVectors(op.pos, eu.pos).setY(0), dist = d.length(), dir = d.clone().divideScalar(Math.max(1e-6, dist));
    const fe = eu.frente(new THREE.Vector3()), fo = op.frente(new THREE.Vector3()), ro = new THREE.Vector3(-fo.z, 0, fo.x);
    const folga = dist - bordaFrontal(eu.inst, dir) - bordaFrontal(op.inst, dir.clone().negate());
    return { dist, dir, folga, fe, fo, ro, angPara: dif(ang(dir) - ang(fe)), angDe: dif(ang(dir.clone().negate()) - ang(fo)), latOp: -d.dot(ro), fwdOp: -d.dot(fo) };
  }
  pensar(L, op, dt) {
    const a = L.acao; a.t += dt;
    L.espera = Math.max(0, L.espera - dt); L.deseq = Math.max(0, L.deseq - dt);
    const gasto = { trote: 0.03, corrida: 0.08, andar: -0.025, cauteloso: -0.04, lab_re: -0.025, ocioso: -0.07, idle: -0.07, ameaca: -0.06, raspar: -0.05, girar: -0.05, rugido: -0.05, chamado: -0.05, parar: -0.02, golpe: -0.03 };
    const k = Object.keys(gasto).find(k => a.clipe.includes(k));
    L.folego = clamp(L.folego - (k ? gasto[k] : 0) * dt, 0, 1);
    // ataque: janela de contato e o que vem depois do erro
    if (a.tipo === "ataque") return this.seguirAtaque(L, op);
    if (L.est.estilo === "flanco" && this.perigo(L, op)) return;
    if (a.tipo === "embalo" && a.t >= a.dur) return L.fazer("freio", "lab_parar", { misturar: 0.3 });
    if (a.t < a.dur) return;
    if (this.fim) return this.depoisDoFim(L, op);
    const r = this.rel(L, op);
    if (L.cedendo) return this.recuar(L, op, r);
    if (L.deseq > 0) return L.fazer("parado", "lab_ocioso", { loop: true, dur: 0.3 });
    if (op.cedendo) return this.vigiar(L, op, r);
    return L.est.estilo === "carga" ? this.decidirCarga(L, op, r) : this.decidirFlanco(L, op, r);
  }
  // anda para um rumo: reto, em curva (clipe) ou para e gira no lugar (clipe de giro, com histerese)
  irPara(L, tipo, rumo, { rapido = false, limiarGiro = 0.9, dur = 0.4, mira } = {}) {
    const err = dif(rumo - ang(L.frente(_b)));
    if (this.girar(L, err, limiarGiro, tipo === "aproxima" || tipo === "circula" ? "gira" : tipo)) return;
    const clipe = rapido ? "lab_trote" : Math.abs(err) > 0.1 ? (err > 0 ? "lab_curva_esq" : "lab_curva_dir") : "lab_andar";
    L.fazer(tipo, clipe, { loop: true, dur, rumoDesejado: rumo, mira });
  }
  // abrir distância: de ré só quem está de frente para o outro; de costas, anda para longe (ré levaria para dentro dele)
  afastar(L, op, tipo = "recuo", dur = 0.5) {
    const r = this.rel(L, op);
    if (Math.abs(r.angPara) < 1.3) return L.fazer(tipo, "lab_re", { loop: true, dur });
    const rumo = ang(_a.copy(r.dir).negate()), err = dif(rumo - ang(L.frente(_b)));
    return L.fazer(tipo, Math.abs(err) > 0.1 ? (err > 0 ? "lab_curva_esq" : "lab_curva_dir") : "lab_andar", { loop: true, dur, rumoDesejado: rumo });
  }
  girar(L, err, limiar, tipo = "gira") { // gira até quase alinhar; só começa acima do limiar
    const op = this.lutadores.find(x => x !== L);
    if (Math.abs(err) > 0.06 && this.maiorSobreposicao(L, op, null, 0.6) > 0) { this.afastar(L, op, "abre", 0.4); return true; } // encostado: abre espaço antes de girar (cauda e cabeça varreriam o outro)
    const girando = L.acao?.tipo === tipo && /girar/.test(L.acao.clipe), lado = L.acao?.clipe === "lab_girar_esq" ? 1 : -1;
    if (girando ? Math.abs(err) > 0.06 && Math.sign(err) === lado : Math.abs(err) > limiar) {
      L.fazer(tipo, err > 0 ? "lab_girar_esq" : "lab_girar_dir", { loop: true, dur: 0.2 });
      return true;
    }
    return false;
  }
  decidirCarga(L, op, r) {
    const E = L.est.investida, rnd = () => this.rng.nextF64();
    if (L.folego < 0.2) return r.folga < 5 ? this.afastar(L, op, "recuo", 0.8) : L.fazer("folego", "lab_ocioso", { loop: true, dur: 0.8 });
    const alvo = this.pontoFlanco(op, L), rumo = ang(_a.subVectors(alvo, L.pos)), angA = dif(rumo - ang(r.fe));
    if (r.folga > E.folga[1]) return this.irPara(L, "aproxima", rumo, { rapido: r.folga > 18 && L.folego > 0.5 && Math.abs(angA) < 0.15, limiarGiro: 0.6, mira: alvo });
    if (this.girar(L, angA, 0.14)) return; // de frente para o alvo antes de investir
    if (r.folga < E.folga[0]) return this.afastar(L, op, "recuo", 0.7);
    if (L.espera > 0 || L.folego < E.custo + 0.08) return L.fazer("ameaca", "lab_ameaca", {});
    // a corrida cobre ~5 m até o contato: alvo que se afasta sai do alcance; de frente e atento, melhor pressionar
    const afasta = Math.max(0, _c.subVectors(op.pos, op.posAnt).divideScalar(PASSO).dot(r.dir)) * 2.3;
    const exposto = Math.abs(r.angDe) > 0.7 || ["ataque", "reacao", "desequilibrio", "folego", "gira", "mira"].includes(op.acao?.tipo);
    if (r.folga + afasta > E.folga[1] || (!exposto && rnd() < 0.6)) return r.folga > E.folga[0] + 1 ? this.irPara(L, "pressiona", rumo, { limiarGiro: 0.6, mira: alvo }) : L.fazer("ameaca", "lab_ameaca", {});
    if (!L.raspou && rnd() < 0.5) { L.raspou = true; return L.fazer("aviso", "lab_raspar", {}); }
    L.raspou = false;
    return this.atacar(L, op, E, alvo);
  }
  // ponto do flanco do outro (centro da região vulnerável de tronco mais próxima de mim, na superfície voltada para mim)
  pontoFlanco(op, eu) {
    let melhor = null, dmin = Infinity;
    for (const g of op.regioes) {
      if (g.tipo !== "vulneravel" || g.nome !== "flanco") continue;
      const c = _a.copy(g.A).add(g.B).multiplyScalar(0.5), d = c.distanceToSquared(eu.pos);
      if (d < dmin) { dmin = d; melhor = { c: c.clone(), r: g.r }; }
    }
    if (!melhor) return op.pos.clone();
    const para = _b.subVectors(eu.pos, melhor.c).setY(0).normalize();
    return melhor.c.addScaledVector(para, melhor.r * 0.8);
  }
  decidirFlanco(L, op, r) {
    const rnd = () => this.rng.nextF64(), oa = op.acao?.tipo;
    if (this.t < L.recuarAte) return this.afastar(L, op, "recuo", 0.4);
    const virado = ["embalo", "freio", "gira", "folego", "reacao", "desequilibrio", "impacto"].includes(oa) || Math.abs(r.angDe) > 1.0;
    if (virado && L.folego > 0.28 && L.espera <= 0) {
      const alvo = this.pontoFlanco(op, L), boca = L.arma.amostras[0].cur;
      const fl = Math.hypot(alvo.x - boca.x, alvo.z - boca.z), angF = dif(ang(_a.subVectors(alvo, L.pos)) - ang(r.fe));
      const B = L.est.bote, Mo = L.est.mordida;
      if (Math.abs(angF) < 0.3 && fl <= Mo.alcance[1]) return this.atacar(L, op, Mo, alvo);
      if (Math.abs(angF) < 0.3 && fl >= B.alcance[0] && fl <= B.alcance[1]) return this.atacar(L, op, B, alvo);
      // posição de ataque: a alguns metros do flanco, para chegar de frente para ele
      const fora = _b.subVectors(alvo, op.pos).setY(0).normalize();
      const pos = alvo.clone().addScaledVector(fora, 4.5);
      const perto = Math.hypot(pos.x - L.pos.x, pos.z - L.pos.z) < 3;
      if (perto || fl < B.alcance[1] + 1.5) { if (this.girar(L, angF, 0.25, "mira")) return; } // chegou: vira para o flanco
      const m = perto ? alvo : pos;
      return this.irPara(L, "flanqueia", ang(_a.subVectors(m, L.pos)), { rapido: fl > 14 && L.folego > 0.45, limiarGiro: 0.8, dur: 0.3, mira: m });
    }
    // o arumbar encara: mantém distância e circula para o lado dele
    if (r.folga < 4 && Math.abs(r.angDe) < 0.7) return this.afastar(L, op, "recuo", 0.5);
    if (!L.rugiu && r.folga > 8 && Math.abs(r.angPara) < 0.6 && rnd() < 0.7) { L.rugiu = true; return L.fazer("ameaca", "lab_rugido", {}); }
    const radial = _a.subVectors(L.pos, op.pos).setY(0).normalize(), tang = new THREE.Vector3(-radial.z, 0, radial.x);
    if (tang.dot(r.fo) > 0) tang.negate(); // para as costas dele
    const Rd = 11, dir = tang.addScaledVector(radial, clamp((Rd - r.dist) * 0.25, -0.8, 0.8)).normalize();
    return this.irPara(L, "circula", ang(dir), { limiarGiro: 1.0, dur: 0.35 });
  }
  // sair da linha da investida: só quem percebeu (tempo de reação próprio) e está livre para agir
  perigo(L, op) {
    const a = op.acao; if (a?.tipo !== "ataque" || a.ataque.nome !== "investida" || a.resultado || L.esquivouDe === a.id) return false;
    const f = op.inst.ex?.fases; if (!f || op.inst.tc > f.contato || op.inst.tc < L.reacao) return false;
    if (f.contato - op.inst.tc > 1.05) return false; // percebeu cedo: espera a corrida se comprometer; o salto (0,4 s de impulso) pousa logo antes do contato
    if (!["parado", "circula", "flanqueia", "recuo", "folego", "aproxima", "gira", "mira", "abre"].includes(L.acao.tipo) || L.deseq > 0 || L.folego < 0.1) return false;
    const r = this.rel(L, op);
    if (r.fwdOp < 0 || r.fwdOp > 18 || Math.abs(r.latOp) > op.meiaLargura + L.meiaLargura + 1.2) return false;
    L.esquivouDe = a.id;
    const D = r.ro.clone().multiplyScalar(Math.sign(r.latOp) || (this.rng.nextF64() < 0.5 ? -1 : 1)); // para fora da linha
    const minha = L.direita(new THREE.Vector3());
    this.log({ tipo: "percebeu", quem: L.id, ataque: a.id, latOp: +r.latOp.toFixed(2), fwdOp: +r.fwdOp.toFixed(2), tc: +op.inst.tc.toFixed(2) });
    if (Math.abs(r.fe.dot(r.ro)) > 0.7 && r.fe.dot(D) > 0 && L.folego > 0.15) { L.folego -= 0.05; L.fazer("foge", "lab_corrida", { loop: true, dur: 1.1, rumoDesejado: ang(D), misturar: 0.15 }); }
    else { // salto para fora da linha girando no ar para o caminho do outro: pousa de frente para o flanco que vai passar
      const dir = D.dot(minha) > 0; L.folego -= 0.12;
      L.fazer("esquiva", dir ? "lab_esquiva_dir" : "lab_esquiva_esq", { misturar: 0.12, escalaVl: 0.65, giro: dir ? 1.2 : -1.2, dur: 1.25 });
    }
    return true;
  }
  atacar(L, op, E, alvoPonto) {
    L.folego -= E.custo; L.espera = E.espera; const id = ++this.ataqueId;
    if (E.nome === "investida") { // tempo até o outro perceber a investida (tempo do clipe); de costas ou ocupado, percebe tarde
      const r = this.rel(op, L), distraido = Math.abs(r.angPara) > 1.2 || ["gira", "mira", "flanqueia"].includes(op.acao?.tipo);
      op.reacao = 0.25 + this.rng.nextF64() * 0.95 + (distraido ? 1.0 + this.rng.nextF64() * 0.8 : 0);
    }
    const a = L.fazer("ataque", E.clipe, { misturar: 0.15, ataque: E, id, alvo: op, inicio: this.t, alvoPonto, menorFolga: Infinity });
    a.mira = alvoPonto; a.virar = 0; // sinal parado: não gira; a corrida acompanha pouco
    this.log({ tipo: "ataque", quem: L.id, ataque: E.nome, id, folego: +L.folego.toFixed(2) });
  }
  seguirAtaque(L, op) {
    const a = L.acao, f = L.inst.ex?.fases, tc = L.inst.tc;
    if (!f) return;
    // acompanha o alvo só na corrida, até pouco antes do contato; depois o golpe está comprometido
    a.virar = tc > f.antecipacao[0] && tc < f.contato - 0.25 ? 0.45 : 0;
    if (a.alvoPonto && tc < f.contato - 0.15) { const p = this.pontoFlanco(op, L); a.alvoPonto.copy(p); }
    if (!a.resultado && tc > f.janela[1]) this.resolver(L, op, null);
    if (a.resultado && a.resultado !== "acerto" && L.est.estilo === "carga" && !a.embalou) { // o peso leva adiante
      a.embalou = true; L.fazer("embalo", "lab_trote", { loop: true, dur: 0.55, misturar: 0.25 });
      return;
    }
    if (a.t >= a.dur) {
      if (L.est.estilo === "flanco") L.recuarAte = this.t + 1.2 + this.rng.nextF64(); // morde e sai
      L.fazer("parado", "lab_ocioso", { loop: true, dur: 0.1 });
    }
  }

  // ---------- corpos: nenhuma cápsula de um entra na do outro (cabeça, pescoço, pernas, cauda, tronco) ----------
  maiorSobreposicao(A, B, dir, margem = 0) {
    let maior = 0;
    for (const ga of A.regioes) {
      if (ga.livre) continue;
      const ra = ga.r + 0.5 * ga.A.distanceTo(ga.B); _d.addVectors(ga.A, ga.B).multiplyScalar(0.5);
      for (const gb of B.regioes) {
        if (gb.livre) continue;
        const rb = gb.r + 0.5 * gb.A.distanceTo(gb.B);
        if (_c.addVectors(gb.A, gb.B).multiplyScalar(0.5).distanceTo(_d) > ra + rb + margem) continue;
        const pen = ga.r + gb.r + margem - segSeg(ga.A, ga.B, gb.A, gb.B, _p1, _p2);
        if (pen > maior) { maior = pen; this._par = ga.nome + "|" + gb.nome; if (dir) { dir.subVectors(_p2, _p1).setY(0); if (dir.lengthSq() < 1e-8) dir.subVectors(B.pos, A.pos).setY(0); dir.normalize(); } }
      }
    }
    return maior;
  }
  separarCorpos(A, B, pesoA) {
    const dir = new THREE.Vector3();
    for (let k = 0; k < 4; k++) {
      const pen = this.maiorSobreposicao(A, B, dir); if (pen < 0.01) break;
      for (const [L, w] of [[A, -pesoA], [B, 1 - pesoA]]) { // translada a pose já calculada junto com a raiz
        const d = _a.copy(dir).multiplyScalar(w * pen);
        L.pos.add(d); for (const g of L.regioes) { g.A.add(d); g.B.add(d); } for (const x of [...L.arma.amostras, ...L.pes]) x.cur.add(d);
      }
      this.verif.separacaoCorpos = (this.verif.separacaoCorpos ?? 0) + pen;
      const chave = this._par + " " + A.acao.tipo + "/" + B.acao.tipo; (this.verif.pares ??= {})[chave] = (this.verif.pares[chave] ?? 0) + 1;
    }
    for (const L of this.lutadores) { L.pos.y = this.ctx.alturaEm(L.pos.x, L.pos.z); L.inst.raiz.position.copy(L.pos); }
    this.verif.corpoSobreposicaoMax = Math.max(this.verif.corpoSobreposicaoMax ?? 0, this.maiorSobreposicao(A, B));
  }

  // ---------- contato: a arma varrida entre dois passos contra as regiões do outro ----------
  contato(L, op, dt) {
    const a = L.acao, f = L.inst.ex?.fases;
    // correção de penetração (a arma nunca fica dentro do outro corpo, em ataque ou não)
    let corr = 0;
    for (const s of L.arma.amostras) for (const g of op.regioes) {
      const q = pontoNoSegmento(s.cur, g.A, g.B, _c), d = s.cur.distanceTo(q) - g.r - s.r;
      if (d < -corr) { corr = -d; _d.subVectors(s.cur, q).setY(0).normalize(); }
    }
    const janela = a.tipo === "ataque" && f && !a.resultado && L.inst.tc >= f.janela[0] && L.inst.tc <= f.janela[1];
    // na janela, a cabeça que leva a arma não é empurrada pela separação dos corpos: quem decide o contato são os chifres/dentes
    for (const g of L.regioes) g.livre = janela && (g.nome === "cabeça" || g.nome === "mandíbula");
    if (janela) {
      let hit = null, gapMin = Infinity;
      for (let k = 1; k <= 4 && !hit; k++) {
        for (const s of L.arma.amostras) {
          const p = _a.lerpVectors(s.ant, s.cur, k / 4);
          for (const g of op.regioes) {
            const q = pontoNoSegmento(p, g.A, g.B, _b), d = p.distanceTo(q) - g.r - s.r;
            gapMin = Math.min(gapMin, d);
            if (d < 0 && (!hit || d < hit.d)) hit = { d, s, g, p: p.clone(), q: q.clone() };
          }
        }
      }
      // a cabeça que leva a arma também bate: entrar no corpo do outro é contato (pela amostra mais próxima), não atravessar
      if (!hit) for (const ga of L.regioes) if (ga.livre) for (const g of op.regioes) {
        const d = segSeg(ga.A, ga.B, g.A, g.B, _s1, _s2) - ga.r - g.r;
        if (d < 0 && (!hit || d < hit.d)) hit = { d, g, p: _s1.clone(), q: _s2.clone(), s: L.arma.amostras.reduce((m, x) => x.cur.distanceToSquared(_s1) < m.cur.distanceToSquared(_s1) ? x : m) };
      }
      a.menorFolga = Math.min(a.menorFolga, gapMin);
      if (hit) this.resolver(L, op, hit, dt);
    }
    if (corr > 0.005) { // como nos corpos: quem avançou sobre o outro neste passo absorve; quem recua não é arrastado pela arma do outro
      const c = Math.min(corr, 0.5), w = L === this.lutadores[0] ? this.pesoA : 1 - this.pesoA;
      for (const [X, k] of [[L, c * w], [op, -c * (1 - w)]]) {
        if (Math.abs(k) < 1e-5) continue;
        X.pos.addScaledVector(_d, k); X.pos.y = this.ctx.alturaEm(X.pos.x, X.pos.z); // _d aponta da região para a arma
        X.inst.raiz.updateMatrixWorld(true); X.atualizarMundo(false);
      }
      this.verif.correcaoPenetracao += corr; this.verif.correcaoMax = Math.max(this.verif.correcaoMax, corr);
    }
  }
  resolver(L, op, hit, dt = PASSO) {
    const a = L.acao, E = a.ataque, { ctx } = this;
    if (!hit) {
      a.resultado = "erro";
      return this.log({ tipo: "resultado", quem: L.id, alvo: op.id, ataque: E.nome, id: a.id, resultado: "erro", inicio: a.inicio, folgaMin_m: +a.menorFolga.toFixed(2) });
    }
    const { s, g } = hit, n = _a.subVectors(hit.p, hit.q).normalize(), ponto = hit.q.clone().addScaledVector(n, g.r);
    const vArma = _b.subVectors(s.cur, s.ant).divideScalar(dt), vAlvo = _c.subVectors(op.pos, op.posAnt).divideScalar(dt);
    const vrel = vArma.clone().sub(vAlvo), vn = -vrel.dot(n);
    const tipo = g.tipo === "armadura" ? "desvio" : vn >= E.vmin ? "acerto" : "raspao";
    const dano = tipo === "acerto" ? Math.min(E.max, E.dano + E.porVn * vn) * (PESO_REGIAO[g.nome] ?? 1) : tipo === "raspao" ? 0.025 : 0;
    a.resultado = tipo; op.vida = Math.max(0, op.vida - dano);
    if (dano > 0 && hit.d > 0) this.verif.danoSemContato++;
    const ev = this.log({ tipo: "resultado", quem: L.id, alvo: op.id, ataque: E.nome, id: a.id, resultado: tipo, inicio: a.inicio, regiao: g.nome, regiaoTipo: g.tipo, arma: s.nome,
      ponto: ponto.toArray().map(x => +x.toFixed(3)), dir: vrel.clone().setY(0).normalize().toArray().map(x => +x.toFixed(3)), vn: +vn.toFixed(2), penetracao_m: +(-hit.d).toFixed(3), dano: +dano.toFixed(3), vidaAlvo: +op.vida.toFixed(3) });
    this.efeitos(ev, L, op);
    // reação do alvo: o empurrão depende da massa e do lado do impacto
    const d = vrel.setY(0).normalize(), fo = op.frente(new THREE.Vector3()), lado = d.dot(new THREE.Vector3(-fo.z, 0, fo.x)), frente = d.dot(fo);
    const k = (L.est.massa * Math.max(0, vn)) / (op.est.massa * 3);
    if (tipo === "acerto" && E.empurra && k > 1.2 && !op.cedendo) { // só a investida tem peso para derrubar
      if (Math.abs(lado) >= 0.6 * Math.abs(frente)) { op.fazer("desequilibrio", lado > 0 ? "lab_esquiva_dir" : "lab_esquiva_esq", { misturar: 0.06, escalaVl: clamp(0.25 * k, 0.4, 1), rolar: Math.sign(lado) }); op.deseq = 1.8; }
      else if (frente > 0) { op.fazer("reacao", "lab_tropeco", { misturar: 0.08 }); op.deseq = 1.3; }
      else { op.fazer("reacao", "lab_golpe_frente", { misturar: 0.06 }); op.deseq = 0.9; }
    } else if (tipo !== "desvio" && op.acao.tipo !== "ataque") { op.fazer("reacao", "lab_golpe_frente", { misturar: 0.08 }); op.deseq = 0.4; }
    if (op.acao.tipo === "desequilibrio" || op.acao.tipo === "reacao") this.log({ tipo: "reacao", quem: op.id, id: a.id, acao: op.acao.tipo, clipe: op.acao.clipe, lado: +lado.toFixed(2), frente: +frente.toFixed(2), k: +k.toFixed(2) });
    if (tipo === "acerto" && L.est.estilo === "carga") L.fazer("impacto", "lab_golpe_frente", { misturar: 0.12, resultado: tipo, ataque: E }); // o choque devolve o tranco
    // derrota parcial: quem leva a pior perde a coragem antes de morrer
    if (op.vida < op.est.ceder && !op.cedendo && !this.fim) { op.cedendo = true; this.log({ tipo: "cede", quem: op.id, vida: +op.vida.toFixed(3) }); }
  }
  efeitos(ev, L, op, replay = false) {
    const { ctx } = this, motor = ctx.motor(), p = new THREE.Vector3(...ev.ponto), dir = new THREE.Vector3(...ev.dir);
    if (ctx.estado.efeitos && ev.resultado !== "desvio") {
      const esc = ev.resultado === "acerto" ? 0.4 + 1.6 * ev.dano : 0.15;
      ctx.sangue.jorrar(p, dir, ev.resultado === "acerto" ? 18 : 5, Math.max(0.5, op.inst.alt * 0.5) * esc);
      ctx.marcarEm(op.inst, p, ev.arma.includes("chifre") || ev.arma === "testa" ? 0.5 : 0.35);
    }
    if (ctx.estado.audio && motor?.ctx.state === "running") {
      const sons = ev.resultado === "acerto" ? (L.est.arma === "chifres" ? [{ som: "impacto", tipo: "chifres" }, { som: "impacto", tipo: "golpe", ganho: 0.8 }] : [{ som: "impacto", tipo: "mordida" }, { som: "rasgar", ganho: 0.8 }])
        : ev.resultado === "raspao" ? [{ som: "escamas" }, { som: "rasgar", ganho: 0.4 }] : [{ som: "estalo" }, { som: "escamas", ganho: 0.6 }];
      for (const m of sons) motor.tocar(L.inst.doc, { t: 0, contato: true, ...m }, { pos: p, ouvinte: ctx.camera.position, acerto: true, solo: ctx.SOLO, dono: L.inst });
      if (ev.resultado === "acerto" && op.inst.doc) motor.tocar(op.inst.doc, { t: 0, som: "voz_dor" }, { pos: p, ouvinte: ctx.camera.position, solo: ctx.SOLO, dono: op.inst });
    }
    this.depurar?.contato(ev);
  }
  vigiar(L, op, r) { // o outro cedeu: não persegue; ameaça uma vez e acompanha com o olhar
    if (!L.ameacouFinal) { L.ameacouFinal = true; return L.fazer("ameaca", L.inst.tem("lab_rugido") ? "lab_rugido" : "lab_ameaca", {}); }
    if (this.girar(L, r.angPara, 0.4)) return;
    return L.fazer("parado", "lab_ocioso", { loop: true, dur: 0.5 });
  }
  recuar(L, op, r) { // ceder o território: recua encarando e depois vira e vai embora
    if (r.folga < 7) return this.afastar(L, op, "recuo", 0.5);
    const fora = ang(_a.subVectors(L.pos, op.pos)), err = dif(fora - ang(r.fe));
    if (this.girar(L, err, 0.5)) return;
    return this.irPara(L, "vai", fora, { rapido: L.folego > 0.3 && Math.abs(err) < 0.15, limiarGiro: 0.5, dur: 0.5 });
  }
  depoisDoFim(L, op) {
    if (L.venceu && !L.comemorou) { L.comemorou = true; return L.fazer("vitoria", L.inst.tem("lab_rugido") ? "lab_rugido" : "lab_chamado", {}); }
    if (L.cedendo) return this.recuar(L, op, this.rel(L, op));
    return L.fazer("parado", "lab_ocioso", { loop: true, dur: 0.5 });
  }
  verificarFim() {
    if (this.fim) return;
    const ced = this.lutadores.find(L => L.cedendo);
    if (ced) {
      const outro = this.lutadores.find(L => L !== ced);
      if (ced.pos.distanceTo(outro.pos) > 24) { outro.venceu = true; this.fim = { t: this.t, vencedor: outro.id, cedeu: ced.id, motivo: "cedeu o território" }; this.log({ tipo: "fim", ...this.fim }); }
    } else if (this.t > 95) { // ninguém cede: quem está pior desiste
      const pior = this.lutadores.reduce((m, L) => (L.vida < m.vida ? L : m)); pior.cedendo = true; this.log({ tipo: "cede", quem: pior.id, vida: +pior.vida.toFixed(3), motivo: "cansaço" });
    }
  }
  log(e) { const ev = { t: +this.t.toFixed(3), ...e }; this.eventos.push(ev); ev.passo = this.verif.passos; return ev; }
  medirPes(L, dt) { // deslize da sola em apoio (perto do chão), por clipe
    const v = (this.verif.pes[L.id] ??= { amostras: 0, acima25: 0, max: 0, hist: new Array(12).fill(0), porClipe: {} });
    for (const p of L.pes) {
      const h = p.cur.y - this.ctx.alturaEm(p.cur.x, p.cur.z), vy = (p.cur.y - p.ant.y) / dt;
      if (h > 0.15 || Math.abs(vy) > 0.15) continue; // apoio: sola baixa e parada na vertical (em balanço não conta)
      const vel = Math.hypot(p.cur.x - p.ant.x, p.cur.z - p.ant.z) / dt;
      v.amostras++; v.hist[Math.min(11, Math.floor(vel / 0.1))]++; if (vel > 0.25) {
        v.acima25++; v.porClipe[L.inst.clipe] = (v.porClipe[L.inst.clipe] ?? 0) + 1;
        const et = Object.entries(L.etapa).sort((a, b) => b[1] - a[1])[0];
        const causa = et[1] / dt > 0.1 ? "empurrao:" + et[0] : L.inst.antes ? "mistura" : L.wx ? "giroExtra" : L.roll ? "desequilibrio" : "clipe";
        const c = ((v.porCausa ??= {})[causa] ??= { n: 0, soma: 0, max: 0, acoes: {} }); c.n++; c.soma += vel; c.max = Math.max(c.max, vel);
        const ac = causa === "mistura" ? L.inst.antes.clipe + ">" + L.inst.clipe : L.acao.tipo + "/" + (L === this.lutadores[0] ? this.lutadores[1] : this.lutadores[0]).acao.tipo; c.acoes[ac] = (c.acoes[ac] ?? 0) + 1;
      }
      v.max = Math.max(v.max, vel);
    }
  }

  // ---------- câmera: os dois corpos e as patas no quadro, de lado para a linha entre eles ----------
  enquadrar(dt, salto = false) {
    const { ctx } = this, [A, B] = this.lutadores, cam = ctx.camera;
    const mid = _a.addVectors(A.pos, B.pos).multiplyScalar(0.5), dir = _b.subVectors(B.pos, A.pos).setY(0);
    const L = dir.length(); if (L < 0.1) dir.set(1, 0, 0); else dir.divideScalar(L);
    const perp = _c.set(-dir.z, 0, dir.x);
    const s = salto || !this.cam.s ? (this.cam.s || 1) : Math.sign(perp.dot(_d.subVectors(this.cam.pos, mid))) || this.cam.s; this.cam.s = s;
    const alt = Math.max(A.inst.alt, B.inst.alt), g = ctx.alturaEm(mid.x, mid.z);
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), th = tv * cam.aspect;
    const meia = L / 2 + Math.max(A.inst.comp, B.inst.comp) * 0.6, dist = Math.max(meia / th, (alt * 0.85) / tv) * 1.15 + 2, el = 0.27;
    const alvo = new THREE.Vector3(mid.x, g + alt * 0.42, mid.z);
    // investida em curso: a câmera gira para trás do atacante, a linha da carga fica diagonal na tela e a saída lateral do outro aparece
    const atk = this.lutadores.find(x => (x.acao.tipo === "ataque" && x.acao.ataque.nome === "investida") || x.acao.tipo === "embalo");
    let thAlvo = 0;
    if (atk) { const tras = atk.frente(new THREE.Vector3()).negate(), v1 = perp.clone().multiplyScalar(s).applyAxisAngle(UP, 0.9); thAlvo = v1.dot(tras) > perp.clone().multiplyScalar(s).applyAxisAngle(UP, -0.9).dot(tras) ? 0.6 : -0.6; }
    this.cam.th = salto ? thAlvo : (this.cam.th ?? 0) + (thAlvo - (this.cam.th ?? 0)) * (1 - Math.exp(-dt / 0.5));
    const vista = perp.clone().multiplyScalar(s).applyAxisAngle(UP, this.cam.th);
    const e = el + 0.5 * Math.abs(this.cam.th); // e mais alta: de cima, a linha da carga e o passo lateral aparecem juntos
    const p = alvo.clone().addScaledVector(vista, dist * Math.cos(e)); p.y += dist * Math.sin(e);
    for (let k = 0; k <= 10; k++) { // o terreno não pode tapar a vista
      const q = alvo.clone().lerp(p, k / 10), h = ctx.alturaEm(q.x, q.z) + 1.2; if (q.y < h) p.y += (h - q.y) / Math.max(0.1, k / 10);
    }
    if (salto) { this.cam.pos.copy(p); this.cam.alvo.copy(alvo); return; }
    this.cam.pos.lerp(p, 1 - Math.exp(-dt / 0.6)); this.cam.alvo.lerp(alvo, 1 - Math.exp(-dt / 0.35));
  }

  // ---------- fita e replay ----------
  gravarPasso() {
    this.fita.push({ cam: [...this.cam.pos.toArray(), ...this.cam.alvo.toArray()], l: this.lutadores.map(L => { const i = L.inst; return { clipe: i.clipe, loop: i.loop, tempo: i.tempo, antes: i.antes ? { clipe: i.antes.clipe, tc: i.antes.tc, w: i.antes.w } : null, pos: i.pos.toArray(), rumo: i.rumo, roll: L.roll, mirada: L.mirada }; }) });
  }
  momento(tipo) { // janela do momento decisivo, em tempo de luta
    const res = this.eventos.filter(e => e.tipo === "resultado"), inv = res.filter(e => e.ataque === "investida");
    const acerto = inv.find(e => e.resultado === "acerto");
    const contraDe = e => res.find(c => c.quem !== e.quem && c.t > e.t && c.t < e.t + 8 && c.resultado === "acerto"); // o erro abriu espaço para um acerto
    const erro = inv.find(e => e.resultado === "erro" && contraDe(e)), contra = erro && contraDe(erro);
    // replay curto: câmera lenta só em volta de cada golpe; entre eles, velocidade normal
    const m = { acerto: acerto && { tipo: "acerto", t0: Math.max(0, acerto.inicio - 0.8), t1: acerto.t + 2.4, lentos: [[acerto.t - 1.4, acerto.t + 1.2]] },
      erroContra: contra && { tipo: "erroContra", t0: Math.max(0, erro.inicio - 0.5), t1: contra.t + 1.6, lentos: [[erro.t - 1.0, erro.t + 0.8], [contra.t - 1.4, contra.t + 1.0]] } };
    return tipo ? m[tipo] : m.acerto ?? m.erroContra ?? null;
  }
  async reproduzir(t0, t1, vel, lentos = [[t0, t1]]) {
    const { ctx } = this;
    ctx.sangue.limpar();
    const ini = Math.floor(t0 / PASSO);
    for (const L of this.lutadores) if (L.inst.marcas) { for (const c of L.inst.marcas.uMC.value) c.w = 0; L.inst.marcas.prox = 0; }
    for (const ev of this.eventos) if (ev.tipo === "resultado" && ev.ponto && ev.t < t0 && ev.resultado !== "desvio") { const op = this.lutadores.find(L => L.id === ev.alvo); ctx.marcarEm(op.inst, new THREE.Vector3(...ev.ponto), ev.arma.includes("chifre") || ev.arma === "testa" ? 0.5 : 0.35); }
    this.reproducao = { k: ini, f: 0, fim: Math.min(this.fita.length - 1, Math.ceil(t1 / PASSO)), velAntes: ctx.P.vel, vel, lentos };
    this.velReplay(ini * PASSO); // a cena inteira desacelera (clipes, sangue); o som toca na altura normal
    this.aplicarFita(ini, 0, true);
  }
  velReplay(t) {
    const R = this.reproducao, lento = R.lentos.some(([a, b]) => t >= a && t <= b);
    this.ctx.P.vel = lento ? R.vel : 1; this.rotulo.visible = lento; this.rotulo1.visible = !lento;
  }
  passoReplay(dt) { // dt já é o tempo de luta deste quadro (P.vel aplicado pela cena)
    const R = this.reproducao, k0 = R.k;
    R.f += dt / PASSO;
    while (R.f >= 1 && R.k < R.fim) { R.k++; R.f -= 1; }
    // eventos atravessados: som, sangue, marca e depuração no mesmo ponto da luta (passo do evento = índice da fita + 1)
    for (const ev of this.eventos) if (ev.tipo === "resultado" && ev.ponto && ev.passo - 1 > k0 && ev.passo - 1 <= R.k) this.efeitos(ev, this.lutadores.find(L => L.id === ev.quem), this.lutadores.find(L => L.id === ev.alvo), true);
    this.aplicarFita(R.k, Math.min(1, R.f));
    if (R.k >= R.fim) { this.ctx.P.vel = R.velAntes; this.reproducao = null; this.rotulo.visible = this.rotulo1.visible = false; } else this.velReplay(R.k * PASSO);
  }
  aplicarFita(k, f, primeiro = false) {
    const s0 = this.fita[k], s1 = this.fita[Math.min(this.fita.length - 1, k + 1)];
    this.cam.pos.fromArray(s0.cam, 0).lerp(_a.fromArray(s1.cam, 0), f); this.cam.alvo.fromArray(s0.cam, 3).lerp(_a.fromArray(s1.cam, 3), f);
    this.lutadores.forEach((L, j) => {
      const a = s0.l[j], b = s1.l[j], i = L.inst, mx = i.mixers[0];
      const mesmo = a.clipe === b.clipe, tempo = mesmo ? a.tempo + (b.tempo - a.tempo) * f : a.tempo + f * PASSO;
      if (i.clipe !== a.clipe || primeiro) { i.tocar(a.clipe, { loop: a.loop }); }
      const anterior = i.tc;
      i.tempo = tempo; const tc = i.loop ? tempo % i.dur : Math.min(tempo, i.dur);
      const usados = new Set();
      const ac = mx.clipAction(i.r0.clipes.get(a.clipe)); ac.enabled = true; ac.play(); ac.paused = true; ac.time = tc; usados.add(ac);
      let w = 1;
      if (a.antes) { const c = i.r0.clipes.get(a.antes.clipe); if (c) { const ab = mx.clipAction(c); ab.enabled = true; ab.play(); ab.paused = true; ab.time = a.antes.tc; w = a.antes.w; ab.setEffectiveWeight(1 - w); usados.add(ab); } }
      ac.setEffectiveWeight(w);
      for (const x of mx._actions) if (!usados.has(x) && x.isRunning()) x.stop();
      mx.update(0);
      i.tc = tc; if (i.doc && !primeiro) i.marcadores(anterior, tc);
      i.pos.fromArray(a.pos).lerp(_a.fromArray(b.pos), f);
      i.rumo = a.rumo + dif(b.rumo - a.rumo) * f;
      i.raiz.quaternion.setFromAxisAngle(UP, i.rumo);
      const roll = a.roll + (b.roll - a.roll) * f; L.roll = roll;
      if (roll) i.raiz.quaternion.premultiply(_q.setFromAxisAngle(L.frente(_c), roll));
      i.raiz.updateMatrixWorld(true);
      if (a.mirada) [L.pescoco, L.cabeca].forEach((o, n) => { _q.fromArray(a.mirada[n]); if (b.mirada) _q.slerp(_q2.fromArray(b.mirada[n]), f); o.quaternion.copy(_q); o.updateMatrixWorld(true); });
      L.atualizarMundo();
    });
  }

  // ---------- saída ----------
  resumo() {
    const pes = Object.fromEntries(Object.entries(this.verif.pes).map(([id, v]) => {
      const tot = v.amostras || 1, acc = []; let s = 0; for (const h of v.hist) { s += h; acc.push(s / tot); }
      const p = q => (acc.findIndex(x => x >= q) + 1) * 0.1;
      return [id, { amostrasApoio: v.amostras, p50_ms: +p(0.5).toFixed(2), p95_ms: +p(0.95).toFixed(2), max_ms: +v.max.toFixed(2), acima_025: +(v.acima25 / tot).toFixed(4), porClipe: v.porClipe, porCausa: v.porCausa }];
    }));
    return { semente: this.semente, duracao: +this.t.toFixed(2), fim: this.fim, eventos: this.eventos, momentos: { acerto: this.momento("acerto") ?? null, erroContra: this.momento("erroContra") ?? null },
      vida: Object.fromEntries(this.lutadores.map(L => [L.id, +L.vida.toFixed(3)])), serie: this.serie,
      verificacao: { ...this.verif, pes, troncoSobreposicaoMax: +this.verif.troncoSobreposicaoMax.toFixed(4), correcaoPenetracao: +this.verif.correcaoPenetracao.toFixed(3), correcaoMax: +this.verif.correcaoMax.toFixed(3) },
      regioes: Object.fromEntries(this.lutadores.map(L => [L.id, L.regioes.map(g => ({ nome: g.nome, tipo: g.tipo, osso: g.osso.name, r: +g.r.toFixed(2), comp: +g.a.distanceTo(g.b).toFixed(2) }))])),
      armas: Object.fromEntries(this.lutadores.map(L => [L.id, L.arma.amostras.map(s => ({ nome: s.nome, r: s.r }))])) };
  }
  mostrar() {
    if (!this.eventos) return; // gravação: a luta só começa no clique
    const [A, B] = this.lutadores, ult = this.eventos?.filter(e => e.tipo === "resultado" || e.tipo === "cede" || e.tipo === "fim").slice(-3).map(e => `${e.t.toFixed(1)} ${e.quem ?? ""} ${e.ataque ?? e.tipo} ${e.resultado ?? ""} ${e.regiao ?? ""}`).join("\n") ?? "";
    this.ctx.hud(`semente ${this.semente} · t ${this.t.toFixed(1)} s${this.reproducao ? " · REPLAY" : ""}\n` +
      this.lutadores.map(L => `${L.id}: vida ${L.vida.toFixed(2)} fôlego ${L.folego.toFixed(2)} ${L.acao?.tipo} (${L.inst.clipe})`).join("\n") + "\n" + ult);
  }
  desenhar() { this.depurar?.atualizar(); }
}

// ---------- rótulo do replay (desenhado no quadro, para aparecer no vídeo) ----------
function criarRotulo(camera, texto) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96;
  const g = cv.getContext("2d"); g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 0, 512, 96); g.fillStyle = "#fff"; g.font = "bold 52px system-ui, sans-serif"; g.fillText(texto, 24, 66);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
  sp.renderOrder = 999; sp.visible = false;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1; sp.scale.set(h * 0.32, h * 0.06, 1); sp.position.set(-h * camera.aspect * 0.5 + h * 0.2, h * 0.5 - h * 0.06, -1);
  camera.add(sp); return sp;
}

// ---------- depuração: cápsulas (vermelho vulnerável, azul armadura), amostras da arma, troncos e pontos de impacto ----------
class Depuracao {
  constructor(cena, luta) {
    this.luta = luta; this.grupo = new THREE.Group(); cena.add(this.grupo); this.malhas = []; this.impactos = [];
    const mat = { vulneravel: new THREE.MeshBasicMaterial({ color: 0xff3030, wireframe: true, depthTest: false, transparent: true, opacity: 0.55 }), armadura: new THREE.MeshBasicMaterial({ color: 0x3d8bff, wireframe: true, depthTest: false, transparent: true, opacity: 0.6 }) };
    const matArma = new THREE.MeshBasicMaterial({ color: 0xffe14a, wireframe: true, depthTest: false });
    for (const L of luta.lutadores) {
      for (const g of L.regioes) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(g.r, Math.max(1e-3, g.a.distanceTo(g.b)), 3, 8), mat[g.tipo]); m.renderOrder = 998; this.grupo.add(m); this.malhas.push([m, g]); }
      for (const s of L.arma.amostras) { const m = new THREE.Mesh(new THREE.SphereGeometry(s.r, 8, 6), matArma); m.renderOrder = 998; this.grupo.add(m); this.malhas.push([m, s]); }
      const caixa = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3].map(() => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false }));
      caixa.renderOrder = 998; this.grupo.add(caixa); this.malhas.push([caixa, L]);
    }
  }
  contato(ev) {
    const cor = { acerto: 0xff0000, raspao: 0xff9a00, desvio: 0x00e5ff }[ev.resultado];
    const p = new THREE.Vector3(...ev.ponto), m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: cor, depthTest: false }));
    const seta = new THREE.ArrowHelper(new THREE.Vector3(...ev.dir), p, 1.6, cor); m.position.copy(p); m.renderOrder = seta.renderOrder = 999;
    seta.line.material.depthTest = seta.cone.material.depthTest = false;
    this.grupo.add(m, seta); this.impactos.push([m, seta, this.luta.t]);
  }
  atualizar() {
    for (const [m, x] of this.malhas) {
      if (x.osso && x.A) { m.position.addVectors(x.A, x.B).multiplyScalar(0.5); const d = _a.subVectors(x.B, x.A); if (d.lengthSq() > 1e-8) m.quaternion.setFromUnitVectors(UP, d.normalize()); }
      else if (x.cur) m.position.copy(x.cur);
      else if (x.inst) { // tronco: caixa orientada do separador
        const i = x.inst, b = x.caixa ?? i.corpo, c = Math.cos(i.rumo), s = Math.sin(i.rumo), y = i.pos.y + 0.05, pos = m.geometry.attributes.position;
        [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([u, v], k) => { const lx = b.x + u * b.rx, lz = b.z + v * b.rz; pos.setXYZ(k, i.pos.x + c * lx + s * lz, y, i.pos.z - s * lx + c * lz); });
        pos.needsUpdate = true;
      }
    }
    const t = this.luta.t; this.impactos = this.impactos.filter(([m, s, t0]) => { if (t - t0 > 4 && !this.luta.reproducao) { this.grupo.remove(m, s); return false; } return true; });
  }
}
