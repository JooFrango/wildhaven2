// Motor de passada: simula o corpo andando num "mundo" plano (posição X(t), rumo ψ(t)) e cada pé com apoio fixo no
// chão e voo em arco até o próximo apoio previsto. A saída fica no lugar (in-place): o pé em apoio anda para trás
// exatamente na velocidade do chão, então o deslize é zero por construção. Velocidade variável cobre arrancada e parada.
import { v, q, clamp, ease } from "./mat.mjs";

/** Padrões de fase por anatomia/andadura: devolve a fase (0–1) de cada perna e o fator de apoio β. */
export function padrao(r, andadura) {
  const L = r.papeis.pernas, n = L.length;
  const ord = L.map((l, i) => ({ i, x: l.x, lado: l.lado })).sort((a, b) => b.x - a.x);
  const pos = new Map(); // índice ao longo do corpo (0 = frente), por lado
  for (const lado of [-1, 1]) ord.filter(o => o.lado === lado).forEach((o, k) => pos.set(o.i, k));
  const fases = new Array(n).fill(0); let beta = 0.6;
  if (n === 2) {
    const hop = andadura === "pulo";
    L.forEach((l, i) => (fases[i] = hop ? 0 : l.lado > 0 ? 0.5 : 0));
    beta = { passo: 0.62, lento: 0.7, trote: 0.42, corrida: 0.34, galope: 0.3, pulo: 0.35 }[andadura] ?? 0.6;
  } else if (n === 4) {
    const D = i => L[i].dianteira, E = i => L[i].lado < 0;
    const tab = {
      lento: [0.0, 0.25, 0.5, 0.75], passo: [0.0, 0.25, 0.5, 0.75], // TE, DE, TD, DD (sequência lateral)
      trote: [0.0, 0.5, 0.5, 0.0], corrida: [0.0, 0.1, 0.5, 0.6], galope: [0.0, 0.12, 0.55, 0.65], pulo: [0, 0, 0.5, 0.5],
    }[andadura] ?? [0, 0.25, 0.5, 0.75];
    L.forEach((l, i) => { const k = (D(i) ? 1 : 0) + (E(i) ? 0 : 2); fases[i] = tab[k]; });
    beta = { lento: 0.75, passo: 0.65, trote: 0.45, corrida: 0.36, galope: 0.32, pulo: 0.3 }[andadura] ?? 0.62;
  } else {
    // hexápodes/octópodes/miriápodes: tripé/tetrápode alternado (rápido) ou onda metacronal (lento)
    const onda = andadura === "lento" || n > 8;
    L.forEach((l, i) => { const k = pos.get(i) ?? 0; fases[i] = onda ? ((k * (n > 8 ? 0.083 : 0.17)) + (l.lado > 0 ? 0.5 : 0)) % 1 : ((k % 2) * 0.5 + (l.lado > 0 ? 0.5 : 0)) % 1; });
    beta = onda ? 0.7 : 0.52;
  }
  return { fases, beta };
}

/**
 * Locomoção. op: {andadura | padrao, V(t) velocidade para a frente (m/s), Vl(t) lateral (m/s, + = lado), W(t) guinada
 * (rad/s), T período (s), dur, aquecimento (s), loop, lift (fração da perna), voo(i, t) → null | {sw, t1}
 * (janelas de voo explícitas, para passos discretos; sem isso o padrão periódico decide), sempreAnda}.
 * Pés em apoio ficam fixos no mundo; o pé em voo segue um arco até o neutro previsto para o meio do próximo apoio
 * (periódico) ou para o instante do pouso (discreto). A saída é no lugar (referencial do corpo).
 */
export function simularPasso(r, op) {
  const L = r.papeis.pernas, { fases, beta } = op.padrao ?? padrao(r, op.andadura ?? "passo");
  const T = op.T ?? 1, dt = T / Math.max(24, Math.round(T * 120));
  // aquecimento: loops e clipes que já começam em movimento (senão um pé pula a 1ª passada e fica para trás)
  const emMov = !op.voo && [op.V, op.Vl, op.W].some(f => f && Math.abs(f(0)) > 1e-4);
  const aq = Math.ceil((op.aquecimento ?? (op.loop || emMov ? 3 * T : 0)) / dt - 1e-9) * dt;
  // velocidades no tempo do clipe (t − aq); no aquecimento valem o valor inicial
  const noClipe = f => (f ? tt => f(Math.max(0, tt - aq)) : () => 0);
  const Vf = noClipe(op.V), Vl = noClipe(op.Vl), Wf = noClipe(op.W);
  const comp = L.map(l => Math.max(0.05 * r.H, v.dot(v.sub(r.P[l.cadeia[0]], l.neutro), r.cima)));
  let X = [0, 0, 0], psi = 0;
  const paraMundo = (local, c) => v.add(c.X, q.rot(q.eixo(r.cima, c.psi), local));
  const paraCorpo = (mundo, c) => q.rot(q.eixo(r.cima, -c.psi), v.sub(mundo, c.X));
  const passo = (Xp, ps, tt, d) => { ps += Wf(tt) * d; return [v.add(Xp, q.rot(q.eixo(r.cima, ps), v.add(v.mul(r.frente, Vf(tt) * d), v.mul(r.lado, Vl(tt) * d)))), ps]; };
  const prever = (c, t, h) => {
    let Xp = c.X, ps = c.psi; const n = Math.max(1, Math.ceil(h / dt)), d = h / n;
    for (let k = 0; k < n; k++) [Xp, ps] = passo(Xp, ps, t + k * d, d);
    return { X: Xp, psi: ps };
  };
  const periodico = (i, t) => {
    const mov = Math.abs(Vf(t)) > 1e-4 || Math.abs(Vl(t)) > 1e-4 || Math.abs(Wf(t)) > 1e-4 || op.sempreAnda;
    if (!mov) return null;
    const u = (((t / T + fases[i]) % 1) + 1) % 1;
    return u < beta ? null : { sw: (u - beta) / (1 - beta), t1: t + (1 - u) * T, meio: (beta * T) / 2 };
  };
  const voo = op.voo ? (i, t) => op.voo(i, t - aq) && { ...op.voo(i, t - aq), t1: op.voo(i, t - aq).t1 + aq, meio: op.voo(i, t - aq).meio ?? 0 } : periodico;
  const pe = L.map(l => ({ mundo: paraMundo(l.neutro, { X, psi }), deslig: null, alvo: null, voando: false }));
  const quadros = [], total = aq + op.dur;
  let assent = null; const ordemAssent = L.map((l, i) => i).sort((x, y) => (L[y].x ?? 0) - (L[x].x ?? 0));
  for (let t = 0, k = 0; t <= total + 1e-9; t = ++k * dt) {
    const c = { X, psi }, tc = t - aq;
    const amostra = { pes: [], apoio: [], sw: [] };
    if (op.assentar !== undefined && tc > op.assentar && !L.some((_, i) => pe[i].voando) && (!assent || t > assent.t1)) {
      assent = null;
      for (const i of ordemAssent) {
        const alvo = paraMundo(L[i].neutro, c);
        if (v.len(v.sub(pe[i].mundo, alvo)) > 0.12 * comp[i]) { assent = { i, t0: t, t1: t + (op.tAssentar ?? 0.35 * T) }; break; }
      }
    }
    L.forEach((l, i) => {
      const s = pe[i];
      let w = voo(i, t);
      if (assent && assent.i === i && t <= assent.t1) w = { sw: (t - assent.t0) / (assent.t1 - assent.t0), t1: assent.t1, meio: 0 };
      // pé que já voava termina o voo mesmo se a janela sumir (parada no meio do passo)
      if (!w && s.voando && t < s.fim) w = { sw: (t - s.inicio) / (s.fim - s.inicio), t1: s.fim, meio: 0 };
      // não decola no meio da fase (arrancada com o padrão já andando): espera a próxima janela
      if (w && !s.voando && w.sw > 0.12) w = null;
      if (!w) {
        if (s.voando) { s.mundo = s.alvo; s.voando = false; }
        amostra.pes.push(paraCorpo(s.mundo, c)); amostra.apoio.push(true); amostra.sw.push(-1);
        return;
      }
      const alvoAgora = paraMundo(l.neutro, prever(c, t, Math.max(0, w.t1 - t) + w.meio));
      if (!s.voando) { s.voando = true; s.deslig = s.mundo; s.alvo = alvoAgora; s.inicio = t - w.sw * (w.t1 - t) / Math.max(1e-6, 1 - w.sw); s.fim = w.t1; }
      else { s.fim = w.t1; s.alvo = v.lerp(s.alvo, alvoAgora, 0.15); } // reprevisão contínua (velocidade variável)
      const e = ease.io(w.sw), base = v.lerp(s.deslig, s.alvo, e);
      const alt = (op.lift ?? 0.12) * comp[i] * (1 - Math.cos(2 * Math.PI * w.sw)) / 2 * (op.liftPorPerna?.[i] ?? 1);
      s.mundo = v.add(base, v.mul(r.cima, alt));
      amostra.pes.push(paraCorpo(s.mundo, c)); amostra.apoio.push(false); amostra.sw.push(w.sw);
    });
    amostra.X = X; amostra.psi = psi; amostra.Vt = Vf(t); amostra.Wt = Wf(t); amostra.ciclo = ((t / T) % 1 + 1) % 1;
    if (tc >= -1e-9) quadros.push({ t: tc, ...amostra });
    [X, psi] = passo(X, psi, t, dt);
  }
  // interpolação linear entre amostras do simulador (a grade dt não coincide com 1/fps do clipe)
  const amostrar = tt => {
    const x = clamp(tt / dt, 0, quadros.length - 1), i = Math.floor(x), f = x - i, A = quadros[i], B = quadros[Math.min(i + 1, quadros.length - 1)];
    if (f < 1e-9 || A === B) return A;
    const P = f < 0.5 ? A : B;
    return { ...P, pes: A.pes.map((p, k) => v.lerp(p, B.pes[k], f)), X: v.lerp(A.X, B.X, f), psi: A.psi + (B.psi - A.psi) * f };
  };
  return { amostrar, fases, beta, T };
}

/**
 * Folga de alcance: meia-varredura horizontal máxima (m) que todas as pernas cobrem com o corpo abaixado "baixa" (m).
 * Usa o par do IK de 2 barras (o pantógrafo mantém a orientação do repouso).
 */
export function alcance(r, baixa) {
  let min = Infinity;
  for (const l of r.papeis.pernas) {
    if (l.par < 0) { // perna de um pivô (rígida): o raio não muda, então o passo fica curto (erro radial ≤ 2%)
      const R = v.len(l.seg[0]), d = v.sub(v.sub(l.neutro, v.mul(r.cima, baixa)), r.P[l.cadeia[0]]);
      const hz = v.dot(d, r.frente), resto = v.len(d) ** 2 - hz * hz, erro = s => Math.abs(Math.sqrt((hz + s) ** 2 + resto) - R);
      const e0 = erro(0) + 0.03 * R; let s = 0; while (s < R && erro(s + 0.005 * R) <= e0 && erro(-s - 0.005 * R) <= e0) s += 0.005 * R;
      min = Math.min(min, s); continue;
    }
    const L = (v.len(l.seg[l.par]) + v.len(l.seg[l.par + 1])) * 0.97;
    const rabo = l.seg.slice(l.par + 2).reduce(v.add, [0, 0, 0]);
    const d = v.sub(v.sub(l.neutro, rabo), r.P[l.cadeia[l.par]]);
    const hv = -v.dot(d, r.cima) - baixa, hz = v.dot(d, r.frente), hl = v.dot(d, r.lado);
    const s2 = L * L - hv * hv - hl * hl;
    min = Math.min(min, s2 <= 0 ? 0 : Math.max(0, Math.sqrt(s2) - Math.abs(hz)));
  }
  return min;
}

/**
 * Parâmetros naturais pela escala (número de Froude) e pela velocidade do catálogo quando houver. O passo é
 * limitado pelo alcance das pernas; quando falta alcance o corpo abaixa (até "baixaMax" da perna) e só então o
 * comprimento do passo encolhe (a cadência sobe para manter a velocidade).
 */
export function parametros(r, bio, andadura) {
  const L = r.papeis.pernas;
  const pernaM = L.length ? L.reduce((s, l) => s + v.dot(v.sub(r.P[l.cadeia[0]], l.neutro), r.cima), 0) / L.length : 0.3 * r.H;
  const g = 9.81, Lm = Math.max(0.03, pernaM);
  const fr = { lento: 0.06, passo: 0.18, trote: 0.7, corrida: 1.6, galope: 2.6, pulo: 1.2 }[andadura] ?? 0.2;
  let V = Math.sqrt(fr * g * Lm);
  if (andadura === "passo" && bio?.numeros?.andarMps) V = clamp(bio.numeros.andarMps, 0.6 * V, 1.6 * V);
  const razao = { lento: 0.9, passo: 1.25, trote: 1.9, corrida: 2.6, galope: 3.2, pulo: 2.4 }[andadura] ?? 1.3;
  const muitas = L.length > 4;
  let lambda = razao * Lm * (muitas ? 0.6 : 1);
  const { beta } = padrao(r, andadura);
  const quer = (beta * lambda) / 2;
  // flexão de base pequena (animais andam com a perna quase reta); o resto vem do "vault" quadro a quadro
  const baixa = ({ lento: 0.02, passo: 0.025, trote: 0.045, corrida: 0.06, galope: 0.07, pulo: 0.08 }[andadura] ?? 0.03) * Lm;
  const vaultMax = 0.07 * Lm;
  const s = alcance(r, baixa + vaultMax);
  if (s < quer) lambda = (2 * s) / beta;
  const T = clamp(lambda / V, 0.18, 3.2);
  V = lambda / T;
  const lift = { lento: 0.1, passo: 0.14, trote: 0.2, corrida: 0.26, galope: 0.3, pulo: 0.35 }[andadura] ?? 0.14;
  return { V, T, lift, pernaM: Lm, baixa, lambda, beta, vaultMax };
}

/**
 * "Vault": quanto o corpo precisa descer (u, m) e inclinar (pitch, rad) em cada quadro para que todas as pernas
 * alcancem os pés com folga. Média circular (loop) ou simples para suavizar. Devolve arrays por quadro.
 */
export function vault(r, quadros, { loop = true, janela = 5, max = Infinity } = {}) {
  const L = r.papeis.pernas.filter(l => l.par >= 0);
  if (!L.length) return { u: quadros.map(() => 0), pitch: quadros.map(() => 0) };
  const idx = L.map(l => r.papeis.pernas.indexOf(l));
  const info = L.map(l => ({ base: r.P[l.cadeia[l.par]], Lm: (v.len(l.seg[l.par]) + v.len(l.seg[l.par + 1])) * 0.985, rabo: l.seg.slice(l.par + 2).reduce(v.add, [0, 0, 0]), d: l.dianteira }));
  const xs = L.map(l => v.dot(r.P[l.cadeia[l.par]], r.frente));
  const xF = Math.max(...xs), xT = Math.min(...xs), braco = Math.max(1e-3, xF - xT);
  const bruto = quadros.map(fq => {
    let dF = 0, dT = 0;
    L.forEach((l, n) => {
      const alvo = fq.pes[idx[n]]; if (!alvo) return;
      const D = v.sub(v.sub(alvo, info[n].rabo), info[n].base);
      const hv = -v.dot(D, r.cima), hz = v.dot(D, r.frente), hl = v.dot(D, r.lado);
      const h2 = info[n].Lm ** 2 - hz * hz - hl * hl, need = h2 <= 0 ? hv : Math.max(0, hv - Math.sqrt(h2));
      if (info[n].d || L.length < 4) dF = Math.max(dF, need); if (!info[n].d || L.length < 4) dT = Math.max(dT, need);
    });
    return [Math.min(dF, max), Math.min(dT, max)];
  });
  const n = quadros.length, suav = k => {
    let a = 0, b = 0, c = 0;
    for (let j = -janela; j <= janela; j++) { let m = k + j; if (loop) m = ((m % (n - 1)) + (n - 1)) % (n - 1); else m = clamp(m, 0, n - 1); a += bruto[m][0]; b += bruto[m][1]; c++; }
    // a suavização não pode deixar a descida abaixo do necessário: usa o máximo entre média e o próprio valor
    return [Math.max(a / c, bruto[k][0]), Math.max(b / c, bruto[k][1])];
  };
  const sv = quadros.map((_, k) => suav(k));
  return { u: sv.map(([f, t]) => -(f + t) / 2), pitch: sv.map(([f, t]) => (t - f) / braco), bruto };
}
