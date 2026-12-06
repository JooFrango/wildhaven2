// Executor: contexto da espécie (escala, andaduras, papéis, voz) e geração dos quadros de um clipe com IK, alcance
// garantido para os pés em apoio, eventos (passos, contato, voz) e métricas de validação (deriva, erro, emenda).
import fs from "node:fs";
import { v, q, clamp } from "./mat.mjs";
import { prepararRig, resolver, poseNeutra, posAnimada } from "./sintese.mjs";
import { simularPasso, parametros, padrao } from "./passada.mjs";
import { ABRIGO } from "./repertorio.mjs";

export const FPS = 30;
const PERFIS = JSON.parse(fs.readFileSync(new URL("../../audio-criaturas/manifest/perfis.json", import.meta.url), "utf8")).especies;
const VOZ_ANAT = { quad_casco: "bovino", quad_pata: "canideo", quad_garra: "reptil_sibilo", bipede_raptor: "raptor", bipede_grande: "rugido_grande", ave_terrestre: "ave_grande", ave_voadora: "ave_grande", aracnideo8: "artropode", escorpiao8: "artropode", hexapode: "artropode", miriapode: "artropode", serpente: "reptil_sibilo", nadador_areia: "baleia_areia", raia: "raia", wyvern: "rugido_grande", anfibio_alado: "fungador", octopode_quela: "artropode" };

export function contexto(r, bio) {
  const cache = prepararRig(r);
  const L = r.papeis.pernas, nP = L.length, idx = L.map((_, i) => i);
  const ord = [...idx].sort((a, b) => (L[b].x ?? 0) - (L[a].x ?? 0));
  const frente = ord.filter(i => L[i].dianteira), tras = ord.filter(i => !L[i].dianteira);
  const dianteiras = (frente.length ? frente : tras).slice(0, 2);
  const Lm = nP ? Math.max(0.03, L.reduce((s, l) => s + v.dot(v.sub(r.P[l.cadeia[0]], l.neutro), r.cima), 0) / nP) : 0.25 * r.H;
  // comprimento do corpo ao longo da frente (vértices da malha)
  const proj = r.juntas.map(i => v.dot(r.P[i], r.frente));
  const comprimento = Math.max(0.2, Math.max(...proj) - Math.min(...proj), 0.5 * r.H);
  const an = bio.anatomia, axial = nP === 0, voa = ["ave_voadora", "wyvern"].includes(an) && r.papeis.asas.length > 0;
  const par = {};
  if (nP) for (const a of ["lento", "passo", "trote", "corrida", "galope", "pulo"]) par[a] = parametros(r, bio, a);
  const andRapida = nP === 4 && !/garra/.test(an) ? "galope" : "corrida";
  if (nP) par.rapido = par[andRapida];
  const dieta = /carn|presa|carcaça|carniç|peixe|ovos|cavoru|cervalume|caça/i.test(bio.dimensoes.dieta.texto) && bio.papel !== "presa" ? "carnivoro" : /inset|cupim|formig|larva|besouro/i.test(bio.dimensoes.dieta.texto) ? "insetivoro" : "herbivoro";
  const familia = PERFIS[bio.id]?.voz ?? VOZ_ANAT[an] ?? "fungador";
  if (axial && !r.papeis.axial?.length) r.papeis.axial = [...r.papeis.tronco.slice(1), ...r.papeis.cauda];
  if (axial && r.papeis.pescoco.length > 6) r.papeis.pescoco = r.papeis.pescoco.slice(-6);
  const nAx = r.papeis.axial?.length ?? 1, ondas = an === "serpente" ? 1.4 : 0.6;
  const Tonda = 1.1 * Math.sqrt(Math.max(0.3, comprimento) / 2);
  const ctx = {
    r, cache, bio, id: bio.id, an, H: r.H, Lm, comprimento, nPernas: nP, temPernas: nP > 0, pernas: idx, dianteiras, traseiras: tras.length ? tras : ord.slice(-2),
    ladoDe: i => L[i]?.lado ?? 1, esc: clamp(Math.sqrt(Lm / 0.8), 0.75, 1.7), fResp: clamp(0.45 / Math.sqrt(Math.max(0.2, Lm)), 0.15, 1.2),
    par, andRapida, predador: bio.papel === "predador" || /bote|caça|espreita/.test(bio.encontros?.presa ?? ""), dieta, voa, temAsas: r.papeis.asas.length > 0,
    axial, eixoOnda: an === "serpente" ? "yaw" : "pitch", ondas, Tonda, Vonda: 0.3 * comprimento / Tonda, ampOnda: Math.min(0.25, (2.2 * ondas) / Math.max(1, nAx)),
    alturaQuadril: nP ? Lm : 0.15 * r.H, alcanceCabeca: nP >= 4 ? 1 : 0.6, bob: r.papeis.pernas.some(l => l.par >= 0) ? 1 : 0.3,
    voz: familia + ":chamado", vozAmeaca: familia + ":ameaca", vozDor: familia + ":dor", familiaVoz: familia,
    cauda: r.papeis.cauda.length > 0, armaCabeca: (bio.armas ?? []).some(a => /chifr|galhad|testa|tromba|presa/.test(a)), abrigo: ABRIGO[bio.id] ?? "enterrar",
    fBate: clamp(3.2 / Math.sqrt(Math.max(0.3, r.H)), 1.2, 6), semRe: false,
    pernasRigidas: nP > 0 && L.every(l => l.par < 0), // pernas de um pivô (nós rígidos): o corpo mexe pouco para o pé não deslizar
    raioPes: Math.max(0.05, ...L.map(l => { const d = v.sub(l.neutro, r.centro); return Math.hypot(v.dot(d, r.frente), v.dot(d, r.lado)); })),
  };
  // amostragem: o balanço mais curto precisa de >= 7 quadros (bichos pequenos e rápidos pedem 40–60 qps)
  const balanco = nP ? Math.min(...Object.values(par).map(p => p.T * (1 - p.beta))) : 1;
  // descida máxima ao deitar (fração da altura do quadril): a perna não dobra abaixo de |L1−L2| + segmentos finais
  ctx.descidaMax = clamp(Math.min(1, ...L.filter(l => l.par >= 0).map(l => { const h = v.dot(v.sub(r.P[l.cadeia[0]], l.neutro), r.cima), s = l.seg;
    const minimo = Math.abs(v.len(s[l.par]) - v.len(s[l.par + 1])) + s.slice(l.par + 2).reduce((a, w) => a + v.len(w), 0) + s.slice(0, l.par).reduce((a, w) => a + v.len(w), 0) * 0.3;
    return h > 1e-6 ? 1 - (1.15 * minimo) / h : 1; })), 0.2, 0.72);
  ctx.fps = clamp(Math.ceil(7 / balanco / 10) * 10, FPS, 60);
  return ctx;
}

const ROT0 = q.id();
/** Gera um clipe: devolve {nome, fps, quadros: [Map nome→TRS], eventos, extras, metricas}. */
export function gerar(ctx, def, nome) {
  const { r, cache } = ctx, L = r.papeis.pernas, H = r.H;
  const dur = def.dur, n = Math.max(2, Math.round(dur * (ctx.fps ?? FPS))), fps = n / dur;
  let sim = null, P = null;
  if (ctx.temPernas && (def.locom || def.voo)) {
    const lc = def.locom ?? { andadura: "passo", V: () => 0 };
    P = ctx.par[lc.andadura ?? "passo"];
    sim = simularPasso(r, { padrao: padrao(r, lc.andadura ?? "passo"), T: lc.T ?? P.T, V: lc.V, Vl: lc.Vl, W: lc.W, dur, loop: def.loop, lift: lc.lift ?? P.lift, voo: def.voo, sempreAnda: lc.sempreAnda, assentar: lc.assentar });
  }
  const passosPor = new Map(); for (const s of def.passos ?? []) { if (!passosPor.has(s.perna)) passosPor.set(s.perna, []); passosPor.get(s.perna).push(s); }
  for (const lst of passosPor.values()) lst.sort((a, b) => a.t0 - b.t0);
  const raiz = r.papeis.tronco[0] ?? cache.ordem[0];
  const poses = [], apoios = [], bases = [];
  for (let k = 0; k <= n; k++) {
    if (def.loop && k === n) { poses.push(poses[0]); apoios.push(apoios[0]); bases.push(bases[0]); break; }
    const t = k / fps, a = sim ? sim.amostrar(Math.min(t, dur)) : null;
    const pose = poseNeutra();
    if (def.locom && P) pose.corpo.u = -P.baixa / H;
    def.pose(pose, t, { ciclo: a ? a.ciclo : t / dur, dur, k, base: a });
    if (ctx.pernasRigidas) { const c = pose.corpo; for (const k2 of ["f", "u", "s", "pitch", "roll"]) c[k2] *= 0.35; pose.coluna.pitch *= 0.35; pose.coluna.roll *= 0.35; if (def.locom && P) c.u = -P.baixa / H; }
    let pes = a ? a.pes.map(x => [...x]) : L.map(l => [...l.neutro]);
    const apoio = a ? [...a.apoio] : L.map(() => true);
    // passos discretos sobrepostos (unidades de Lm: [frente, cima, lado])
    for (const [i, lst] of passosPor) {
      let cur = [0, 0, 0], noAr = false;
      for (const s of lst) {
        if (t >= s.t1) { cur = s.d; continue; }
        if (t > s.t0) { const sw = (t - s.t0) / (s.t1 - s.t0), e = sw * sw * (3 - 2 * sw); cur = cur.map((x, j) => x + (s.d[j] - x) * e); cur = [cur[0], cur[1] + s.alt * Math.sin(Math.PI * sw), cur[2]]; noAr = true; }
        break;
      }
      const off = v.add(v.add(v.mul(r.frente, cur[0] * ctx.Lm), v.mul(r.cima, cur[1] * ctx.Lm)), v.mul(r.lado, cur[2] * ctx.Lm));
      pes[i] = v.add(pes[i], off);
      if (noAr || cur[1] > 0.02) apoio[i] = false;
    }
    // deitar/levantar: os pés deslizam para baixo do corpo enquanto as pernas dobram (não contam como apoio na transição)
    if (def.dobra) {
      const w = def.dobra(t);
      const ws = clamp((w - 0.25) / 0.72, 0, 1);
      pes = pes.map((p, i) => v.add(p, v.mul(r.frente, -Math.sign(L[i].x ?? 0) * 0.22 * ctx.Lm * ws)));
      if (w > 0.25 && w < 0.97) apoio.fill(false);
    }
    if (def.semApoio?.(t)) apoio.fill(false); // pernas que não sustentam (morte): só contam para penetração
    // pés soltos (voo, mergulho): acompanham o corpo, recolhidos para junto do quadril
    if (def.pesSoltos?.(t)) {
      const rec = def.recolher?.(t) ?? 0.5, desl = v.add(v.add(v.mul(r.frente, pose.corpo.f * H), v.mul(r.cima, pose.corpo.u * H)), v.mul(r.lado, pose.corpo.s * H));
      pes = L.map((l, i) => { const quad = r.P[l.cadeia[0]]; return v.add(v.lerp(l.neutro, v.lerp(quad, l.neutro, 0.45), rec), desl); });
      apoio.fill(false);
    }
    // pernas que "soltam" (morte, queda): os alvos migram para a posição de repouso presa ao corpo (com rotação)
    const sol = def.soltar?.(t) ?? 0;
    if (sol > 0 && ctx.temPernas) {
      const c = pose.corpo, Q = q.mul(q.mul(q.eixo(r.cima, c.yaw), q.eixo(r.lado, c.pitch)), q.eixo(r.frente, c.roll));
      const desl = v.add(v.add(v.mul(r.frente, c.f * H), v.mul(r.cima, c.u * H)), v.mul(r.lado, c.s * H)), raiz = r.P[r.papeis.tronco[0] ?? cache.ordem[0]];
      // pernas soltas dobram um pouco (40% em direção ao quadril): alcançáveis e sem atravessar o chão
      pes = pes.map((p, i) => { const solta = v.lerp(L[i].neutro, r.P[L[i].cadeia[0]], 0.4), x = v.lerp(p, v.add(v.add(raiz, q.rot(Q, v.sub(solta, raiz))), desl), sol); return v.add(x, v.mul(r.cima, Math.max(0, r.chao + 0.02 * ctx.Lm - v.dot(x, r.cima)))); });
      apoio.fill(false);
    }
    pose.pes = ctx.temPernas ? pes : null;
    poses.push(pose); apoios.push(apoio); bases.push(a);
  }
  // alcance: desce o corpo o necessário para os pés em apoio (com inclinação entre frente e trás)
  if (ctx.temPernas && !def.semAlcance) garantirAlcance(ctx, poses, apoios, def.loop);
  // segunda passada: déficit medido no próprio IK (inclui coluna, abdução e pantógrafo) vira descida suave do corpo
  if (ctx.temPernas && !def.semAlcance) {
    const def2 = poses.map(p => { p._deficit = L.map(() => 0); resolver(r, cache, p); const d = p._deficit; delete p._deficit; return d; });
    const N = poses.length, J = 4;
    const xs = L.map(l => v.dot(r.P[l.cadeia[0]], r.frente)), braco = Math.max(1e-3, Math.max(...xs) - Math.min(...xs));
    const bruto = def2.map(d => { let f = 0, t = 0; d.forEach((x, i) => { if (L[i].dianteira || L.length < 4) f = Math.max(f, x); if (!L[i].dianteira || L.length < 4) t = Math.max(t, x); }); return [f * 1.15, t * 1.15]; });
    poses.forEach((p, k) => {
      if (def.loop && k === N - 1) return; // mesmo objeto do quadro 0
      let f = 0, t = 0;
      for (let j = -J; j <= J; j++) { let m = k + j; m = def.loop ? ((m % (N - 1)) + (N - 1)) % (N - 1) : clamp(m, 0, N - 1); const w = 1 - Math.abs(j) / (J + 1); f = Math.max(f, bruto[m][0] * w); t = Math.max(t, bruto[m][1] * w); }
      // teto: pé além do alcance horizontal não se resolve descendo o corpo (evita mergulho de 1 rad)
      f = Math.min(f, 0.3 * ctx.Lm); t = Math.min(t, 0.3 * ctx.Lm);
      p.corpo.u -= (f + t) / 2 / H; p.corpo.pitch += clamp((t - f) / braco, -0.3, 0.3);
    });
  }
  // terceira passada: ângulo do toe-off (pantógrafo) gravado por quadro e suavizado com envelope de taxa limitada
  if (ctx.temPernas && L.some(l => l.par >= 0 && l.par + 2 < l.seg.length)) {
    const A = poses.map(p => { p._aOut = L.map(() => 0); resolver(r, cache, p); const x = p._aOut; delete p._aOut; return x; });
    const N = poses.length, J = 5;
    poses.forEach((p, k) => {
      p._aFixo = L.map((_, i) => {
        let best = 0;
        for (let j = -J; j <= J; j++) { let m = k + j; m = def.loop ? ((m % (N - 1)) + (N - 1)) % (N - 1) : clamp(m, 0, N - 1); const w = 1 - Math.abs(j) / (J + 1), x = A[m][i] * w; if (Math.abs(x) > Math.abs(best)) best = x; }
        return best;
      });
    });
  }

  // resolve, mede e monta os quadros
  const quadros = [], eventos = [...(def.eventos ?? [])].map(e => ({ ...e }));
  const ponta = L.map(l => v.sub(l.ponta, r.P[l.cadeia.at(-1)]));
  const met = { derivaApoio: 0, erroApoio: 0, penetracao: 0, emenda: 0, saltoMax: 0, quadros: n + 1 };
  const ancora = L.map(() => null);
  let anterior = null, primeiro = null;
  for (let k = 0; k <= n; k++) {
    const t = k / fps, pose = poses[k], { local, Rw } = resolver(r, cache, pose);
    const mapa = new Map();
    for (const [i, x] of local) mapa.set(r.nome(i), x);
    quadros.push(mapa);
    // pés: posição animada da ponta, no mundo do corpo simulado
    const a = bases[k], X = a?.X ?? [0, 0, 0], psi = a?.psi ?? 0;
    if (def.loop && k === n) continue; // cópia do primeiro quadro: medido na emenda
    L.forEach((l, i) => {
      const folha = l.cadeia.at(-1);
      const tip = v.add(posAnimada(r, Rw, pose, folha), q.rot(Rw.get(folha) ?? ROT0, ponta[i]));
      const alt = v.dot(tip, r.cima) - r.chao;
      if (!apoios[k][i]) { met.penetracao = Math.max(met.penetracao, -alt - 0.01 * ctx.Lm); ancora[i] = null; return; }
      met.erroApoio = Math.max(met.erroApoio, v.len(v.sub(tip, pose.pes[i])));
      const mundo = v.add(X, q.rot(q.eixo(r.cima, psi), tip));
      if (!ancora[i]) ancora[i] = mundo; else met.derivaApoio = Math.max(met.derivaApoio, v.len(v.sub(mundo, ancora[i])));
      // evento de passo: o pé acabou de pousar
      if (k > 0 && !apoios[k - 1][i]) eventos.push({ t, tipo: "passo", perna: i, dianteira: !!l.dianteira, forca: +clamp((a?.Vt ?? 0) / Math.max(0.3, ctx.par.passo?.V ?? 1), 0.3, 3).toFixed(2) });
    });
  }
  // estalo = pico isolado de velocidade angular (passo menos a média dos vizinhos); emenda = o mesmo no fecho do loop
  met.saltoMax = 0; met.emenda = 0;
  for (const nm of quadros[0].keys()) {
    const st = []; for (let k = 1; k < quadros.length; k++) st.push(q.angulo(quadros[k - 1].get(nm).rotation, quadros[k].get(nm).rotation));
    const N = st.length;
    for (let k = 1; k < N - 1; k++) met.saltoMax = Math.max(met.saltoMax, st[k] - 0.5 * (st[k - 1] + st[k + 1]));
    if (def.loop && N > 2) met.emenda = Math.max(met.emenda, st[N - 1] - 0.5 * (st[N - 2] + st[0]), st[0] - 0.5 * (st[N - 1] + st[1]));
  }
  // a emenda só é defeito se o pico no fecho for maior que o maior pico interno do próprio clipe
  if (def.loop) met.emenda = Math.max(0, met.emenda - met.saltoMax);
  for (const k of ["derivaApoio", "erroApoio", "penetracao"]) met[k] = +Math.max(0, met[k]).toFixed(4);
  met.emenda = +met.emenda.toFixed(4); met.saltoMax = +met.saltoMax.toFixed(4);
  met.relDeriva = +(met.derivaApoio / ctx.Lm).toFixed(4);
  // deslocamento no mundo para o jogo/visualizador (o clipe é no lugar)
  const mov = movimento(ctx, def, bases, n, fps);
  eventos.sort((x, y) => x.t - y.t);
  for (const e of eventos) e.t = +e.t.toFixed(3);
  return {
    _poses: poses, _apoios: apoios, nome: "lab_" + (nome ?? def.nome), fps, quadros, eventos, metricas: met,
    extras: { lab: { versao: "criaturas-v01", categoria: def.categoria, loop: !!def.loop, frente: r.frente, mov, fases: def.fases ? arred(def.fases) : undefined, arma: def.arma, ritual: def.ritual || undefined, nota: def.nota } },
  };
}
const arred = o => JSON.parse(JSON.stringify(o, (k, x) => (typeof x === "number" ? +x.toFixed(3) : x)));
function movimento(ctx, def, bases, n, fps) {
  const amostra = f => { const a = Array.from({ length: n + 1 }, (_, k) => +f(k).toFixed(3)); return a.every(x => x === a[0]) ? a[0] : a; };
  if (bases[0]) {
    const lc = def.locom ?? {};
    return { fps: +fps.toFixed(4), V: amostra(k => bases[k].Vt), W: amostra(k => bases[k].Wt), Vl: lc.Vl ? amostra(k => lc.Vl(k / fps)) : 0 };
  }
  const m = def.mov ?? {};
  return { fps: +fps.toFixed(4), V: m.Vk ? amostra(k => m.Vk(k / fps)) : m.V ?? 0, W: m.W ?? 0, Vl: m.Vl ? amostra(k => m.Vl(k / fps)) : 0 };
}

function garantirAlcance(ctx, poses, apoios, loop) {
  const { r } = ctx, L = r.papeis.pernas, H = r.H;
  const raiz = r.papeis.tronco[0] ?? ctx.cache.ordem[0];
  const info = L.map(l => l.par < 0 ? null : ({ hip: r.P[l.cadeia[l.par]], Lm: 0.935 * Math.min(l.alcance ?? Infinity, (v.len(l.seg[l.par]) + v.len(l.seg[l.par + 1])) * 0.985) /* abaixo do lim 0.96 do IK suave */, rabo: l.seg.slice(l.par + 2).reduce(v.add, [0, 0, 0]), d: !!l.dianteira }));
  const xs = L.map(l => v.dot(r.P[l.cadeia[0]], r.frente)), braco = Math.max(1e-3, Math.max(...xs) - Math.min(...xs));
  const bruto = poses.map((p, k) => {
    const c = p.corpo, Q = q.mul(q.mul(q.eixo(r.cima, c.yaw), q.eixo(r.lado, c.pitch)), q.eixo(r.frente, c.roll));
    const desl = v.add(v.add(v.mul(r.frente, c.f * H), v.mul(r.cima, c.u * H)), v.mul(r.lado, c.s * H));
    let dF = 0, dT = 0;
    L.forEach((l, i) => {
      if (!info[i]) return; // pernas em voo também contam: no fim do apoio o pé ainda está longe do quadril
      const hip = v.add(v.add(r.P[raiz], q.rot(Q, v.sub(info[i].hip, r.P[raiz]))), desl);
      const D = v.sub(v.sub(p.pes[i], info[i].rabo), hip);
      const hv = -v.dot(D, r.cima), hz = v.dot(D, r.frente), hl = v.dot(D, r.lado);
      const h2 = info[i].Lm ** 2 - hz * hz - hl * hl, need = h2 <= 0 ? Math.max(0, hv) : Math.max(0, hv - Math.sqrt(h2));
      const bi = L.length < 4; if (info[i].d || bi) dF = Math.max(dF, need); if (!info[i].d || bi) dT = Math.max(dT, need);
    });
    return [dF, dT];
  });
  // envelope com rampa: nunca menos que o necessário e sem saltos (taxa limitada a 1/(J+1) por quadro)
  const n = poses.length, J = 4;
  poses.forEach((p, k) => {
    if (loop && k === n - 1) return; // em loop o último quadro é o mesmo objeto do primeiro
    let f = 0, t = 0;
    for (let j = -J; j <= J; j++) { let m = k + j; m = loop ? ((m % (n - 1)) + (n - 1)) % (n - 1) : clamp(m, 0, n - 1); const w = 1 - Math.abs(j) / (J + 1); f = Math.max(f, bruto[m][0] * w); t = Math.max(t, bruto[m][1] * w); }
    // teto: pé além do alcance horizontal não se resolve descendo o corpo (evita mergulho de 1 rad)
    f = Math.min(f, 0.3 * ctx.Lm); t = Math.min(t, 0.3 * ctx.Lm);
    p.corpo.u -= (f + t) / 2 / H; p.corpo.pitch += clamp((t - f) / braco, -0.3, 0.3);
  });
}
