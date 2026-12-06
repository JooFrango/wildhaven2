// Biblioteca de clipes do laboratório. Cada modelo devolve uma definição {nome, categoria, dur, loop, locom?, voo?,
// pose(p, t, s), passos?, eventos, fases?} que o executor (executor.mjs) transforma em quadros com IK.
// Unidades: metros e segundos; ctx.Lm = comprimento de perna (ou escala equivalente), ctx.esc = escala de tempo.
import { clamp, ease } from "./mat.mjs";

const TAU = Math.PI * 2;
/** Interpola pares [t, valor] com suavização io; fora do intervalo segura as pontas. */
export function chave(t, ...pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * ease.io((t - a) / (b - a || 1)); }
  return pts.at(-1)[1];
}
/** Envelope trapezoidal: sobe em [a,b], segura, desce em [c,d]. */
export const env = (t, a, b, c, d) => (t <= a || t >= d ? 0 : t < b ? ease.io((t - a) / (b - a)) : t <= c ? 1 : 1 - ease.io((t - c) / (d - c)));
const m = (ctx, x) => x / ctx.r.H; // metros → fração de H (canais corpo.f/u/s)
/** Arco de salto com velocidade nula na decolagem e no pouso (sem estalo nas juntas). */
const arco = x => (1 - Math.cos(TAU * x)) / 2;

// ------------------------------------------------------------------ motivos de pose reutilizados
function respirar(p, ctx, t, amp = 1, f) {
  const fr = f ?? ctx.fResp;
  p.corpo.u += m(ctx, 0.008 * ctx.Lm * amp * Math.sin(TAU * fr * t));
  p.coluna.pitch += 0.012 * amp * Math.sin(TAU * fr * t);
}
function olhar(p, yaw, pitch = 0, roll = 0) {
  p.pescoco.yaw += yaw * 0.6; p.cabeca.yaw += yaw * 0.4; p.pescoco.pitch += pitch * 0.55; p.cabeca.pitch += pitch * 0.45; p.cabeca.roll += roll;
}
function caudaViva(p, t, amp, f, fase = 0) { p.cauda.ondaAmp += amp; p.cauda.ondaFase += TAU * f * t + fase; }
/** Onda axial (serpente, nadador): yaw ou pitch ao longo da cadeia, viajando da cabeça para a cauda. */
function ondaAxial(p, ctx, t, { amp, ondas = 1.4, T, eixo = "yaw", cabeca = 0.35, fase = 0 }) {
  const prev = p.axial;
  p.axial = s => {
    const base = prev ? prev(s) : {};
    const a = amp * (cabeca + (1 - cabeca) * (1 - s)) * Math.sin(TAU * (s * ondas + t / T) + fase);
    return { ...base, [eixo]: (base[eixo] ?? 0) + a };
  };
}
const passoUnico = (perna, t0, t1, d, alt = 0.15) => ({ perna, t0, t1, d, alt });

// ------------------------------------------------------------------ núcleo (todas as espécies)
const NUCLEO = {
  andar: ctx => ctx.temPernas ? {
    categoria: "locomocao", loop: true, dur: 2 * ctx.par.passo.T, locom: { andadura: "passo", V: () => ctx.par.passo.V },
    pose(p, t, s) { const ph = TAU * s.ciclo; p.cabeca.pitch += -0.05 * ctx.bob * Math.sin(2 * ph); p.corpo.roll += 0.02 * ctx.bob * Math.sin(ph); caudaViva(p, t, 0.12, 1 / ctx.par.passo.T); },
  } : axialLocom(ctx, "andar", 1),
  cauteloso: ctx => ctx.temPernas ? {
    categoria: "locomocao", loop: true, dur: 2 * ctx.par.lento.T, locom: { andadura: "lento", V: () => ctx.par.lento.V * 0.8 },
    pose(p, t, s) {
      const pred = ctx.predador; p.corpo.u += m(ctx, -(pred ? 0.14 : 0.04) * ctx.Lm);
      olhar(p, pred ? 0 : 0.25 * Math.sin(TAU * t / s.dur), pred ? -0.25 : 0.12);
      p.cauda.pitch += pred ? -0.15 : 0.1; caudaViva(p, t, 0.05, 1 / ctx.par.lento.T);
    },
  } : axialLocom(ctx, "cauteloso", 0.5),
  trote: ctx => ctx.temPernas ? {
    categoria: "locomocao", loop: true, dur: 3 * ctx.par.trote.T, locom: { andadura: "trote", V: () => ctx.par.trote.V },
    pose(p, t, s) { const ph = TAU * s.ciclo; p.cabeca.pitch += -0.06 * ctx.bob * Math.sin(2 * ph + 0.6); p.pescoco.pitch -= 0.05; caudaViva(p, t, 0.15, 2 / ctx.par.trote.T); },
  } : axialLocom(ctx, "trote", 1.7),
  corrida: ctx => ctx.temPernas ? {
    categoria: "locomocao", loop: true, dur: 3 * ctx.par.rapido.T, locom: { andadura: ctx.andRapida, V: () => ctx.par.rapido.V },
    pose(p, t, s) {
      const ph = TAU * s.ciclo; p.corpo.pitch += -0.06; p.coluna.pitch += 0.08 * ctx.bob * Math.sin(ph); p.pescoco.pitch += -0.18;
      p.cabeca.pitch += 0.08 * ctx.bob * Math.sin(ph + 1); p.cauda.pitch += 0.1; caudaViva(p, t, 0.1, 1 / ctx.par.rapido.T);
      if (ctx.voa) p.asas.dobra += 0.4;
    },
  } : axialLocom(ctx, "corrida", 2.6),
  curva_esq: ctx => curva(ctx, 1),
  curva_dir: ctx => curva(ctx, -1),
  arrancar: ctx => ctx.temPernas ? {
    categoria: "transicao", loop: false, dur: 1.8 * ctx.esc,
    locom: { andadura: "trote", V: t => ctx.par.trote.V * ease.in(clamp((t - 0.35 * ctx.esc) / (1.0 * ctx.esc), 0, 1)) },
    pose(p, t) {
      const e = ctx.esc, carga = env(t, 0, 0.25 * e, 0.3 * e, 0.5 * e);
      p.corpo.u += m(ctx, -0.08 * ctx.Lm * carga); p.corpo.pitch += -0.08 * carga + chave(t, [0.4 * e, 0], [0.7 * e, -0.05], [1.8 * e, -0.02]);
      p.pescoco.pitch += -0.15 * carga; olhar(p, 0, chave(t, [0, 0], [0.5 * e, -0.1], [1.8 * e, -0.04]));
    },
    eventos: [{ t: 0.35 * ctx.esc, tipo: "impulso" }],
  } : axialTransicao(ctx, "arrancar"),
  parar: ctx => ctx.temPernas ? {
    categoria: "transicao", loop: false, dur: 1.9 * ctx.esc,
    locom: { andadura: "trote", V: t => ctx.par.trote.V * (1 - ease.out(clamp(t / (0.8 * ctx.esc), 0, 1))), assentar: 0.85 * ctx.esc },
    pose(p, t) {
      const e = ctx.esc, freio = env(t, 0.1 * e, 0.45 * e, 0.7 * e, 1.2 * e);
      p.corpo.pitch += 0.07 * freio; p.corpo.u += m(ctx, -0.05 * ctx.Lm * freio); olhar(p, 0, 0.12 * freio);
      p.cauda.pitch += 0.12 * freio;
    },
    eventos: [{ t: 0.4 * ctx.esc, tipo: "frear" }],
  } : axialTransicao(ctx, "parar"),
  re: ctx => ctx.temPernas && !ctx.semRe ? {
    categoria: "locomocao", loop: true, dur: 2 * ctx.par.lento.T, locom: { andadura: "lento", V: () => -0.45 * ctx.par.lento.V },
    pose(p, t) { p.corpo.u += m(ctx, -0.06 * ctx.Lm); olhar(p, 0, -0.18); p.mandibula += ctx.predador ? 0.15 : 0; p.cauda.pitch -= 0.1; },
  } : null,
  girar_esq: ctx => ctx.temPernas ? girar(ctx, 1) : axialGirar(ctx, 1),
  girar_dir: ctx => ctx.temPernas ? girar(ctx, -1) : axialGirar(ctx, -1),
  ocioso: ctx => ({
    categoria: "repouso", loop: true, dur: 4 / ctx.fResp,
    pose(p, t, s) {
      respirar(p, ctx, t, 1.4);
      const ciclo = t / s.dur; // um deslocamento de peso e um olhar por loop
      p.corpo.s += m(ctx, 0.025 * ctx.Lm * Math.sin(TAU * ciclo)); p.corpo.roll += 0.015 * Math.sin(TAU * ciclo);
      olhar(p, 0.35 * Math.sin(TAU * ciclo) * env(ciclo, 0.1, 0.25, 0.6, 0.8), 0.05 * Math.sin(TAU * 2 * ciclo));
      caudaViva(p, t, 0.08, 1 / s.dur * 2);
    },
  }),
  deitar: ctx => ({
    categoria: "repouso", loop: false, dur: 2.4 * ctx.esc,
    dobra: t => chave(t, [0.2 * ctx.esc, 0], [0.9 * ctx.esc, 0.45], [1.3 * ctx.esc, 0.4], [2.0 * ctx.esc, 1]),
    pose(p, t) { const e = ctx.esc, b = chave(t, [0.2 * e, 0], [0.9 * e, 0.45], [1.3 * e, 0.4], [2.0 * e, 1]); deitado(p, ctx, b); olhar(p, 0, chave(t, [0, 0], [1.6 * e, -0.15], [2.4 * e, 0])); },
    eventos: [{ t: 2.0 * ctx.esc, tipo: "corpo_chao" }],
  }),
  descanso: ctx => ({
    categoria: "repouso", loop: true, dur: 8 / ctx.fResp, dobra: () => 1,
    pose(p, t, s) { deitado(p, ctx, 1); respirar(p, ctx, t, 0.8, 4 / s.dur); olhar(p, 0.4 * env(t / s.dur, 0.35, 0.45, 0.6, 0.72), 0); },
  }),
  levantar: ctx => ({
    categoria: "repouso", loop: false, dur: 2.1 * ctx.esc, dobra: t => Math.min(1, chave(t, [0, 1], [0.35 * ctx.esc, 1.05], [0.9 * ctx.esc, 0.55], [1.3 * ctx.esc, 0.5], [1.8 * ctx.esc, 0])),
    pose(p, t) {
      const e = ctx.esc, b = chave(t, [0, 1], [0.35 * e, 1.05], [0.9 * e, 0.55], [1.3 * e, 0.5], [1.8 * e, 0]);
      deitado(p, ctx, b);
      // levanta a frente primeiro (balanço de cabeça para trás no impulso)
      p.corpo.pitch += 0.12 * env(t, 0.3 * e, 0.8 * e, 1.0 * e, 1.6 * e); olhar(p, 0, chave(t, [0, 0], [0.4 * e, -0.2], [0.8 * e, 0.15], [2.1 * e, 0]));
      if (ctx.temPernas) { p.corpo.s += m(ctx, 0.02 * ctx.Lm * Math.sin(TAU * t / (2.1 * e))); }
    },
    eventos: [{ t: 0.4 * ctx.esc, tipo: "impulso" }],
  }),
  comer: ctx => {
    const tipo = ctx.dieta; const e = ctx.esc;
    return {
      categoria: "alimentacao", loop: true, dur: 3.2 * e,
      pose(p, t, s) {
        const u = t / s.dur, desce = env(u, 0.0, 0.15, 0.85, 1.0);
        olhar(p, 0, -1.0 * desce * ctx.alcanceCabeca); p.corpo.pitch += -0.08 * desce; p.corpo.u += m(ctx, -0.03 * ctx.Lm * desce);
        if (tipo === "carnivoro") { // rasga: puxa para trás e sacode
          const puxa = env(u, 0.3, 0.42, 0.5, 0.62); p.pescoco.pitch += 0.25 * puxa; p.corpo.f += m(ctx, -0.05 * ctx.Lm * puxa); p.cabeca.roll += 0.25 * Math.sin(TAU * 6 * u) * puxa;
          p.mandibula += 0.35 * env(u, 0.18, 0.25, 0.3, 0.35) + 0.2 * Math.max(0, Math.sin(TAU * 5 * u)) * env(u, 0.6, 0.65, 0.8, 0.85);
        } else if (tipo === "insetivoro") { // bicadas/lambidas rápidas
          p.cabeca.pitch += -0.15 * Math.max(0, Math.sin(TAU * 6 * u)) * desce; p.mandibula += 0.2 * Math.max(0, Math.sin(TAU * 6 * u + 1)) * desce;
        } else { // pasta: arranca e mastiga
          const arranca = env(u, 0.25, 0.3, 0.33, 0.4) + env(u, 0.55, 0.6, 0.63, 0.7); p.pescoco.yaw += 0.15 * arranca; p.cabeca.pitch += 0.1 * arranca;
          p.mandibula += 0.12 * Math.max(0, Math.sin(TAU * 8 * u)) * desce;
        }
      },
      eventos: tipo === "carnivoro" ? [{ t: 0.33 * 3.2 * e, tipo: "rasgar" }] : [{ t: 0.3 * 3.2 * e, tipo: "arrancar_planta" }, { t: 0.6 * 3.2 * e, tipo: "arrancar_planta" }],
    };
  },
  beber: ctx => ({
    categoria: "alimentacao", loop: false, dur: 4 * ctx.esc,
    pose(p, t, s) {
      const e = ctx.esc, d = chave(t, [0.2 * e, 0], [1.0 * e, 1], [3.1 * e, 1], [3.8 * e, 0]);
      p.corpo.u += m(ctx, -0.12 * ctx.Lm * d); p.corpo.pitch += -0.12 * d; olhar(p, 0, -1.1 * d * ctx.alcanceCabeca);
      if (ctx.temPernas && ctx.nPernas >= 4) p.corpo.f += m(ctx, 0.04 * ctx.Lm * d);
      p.mandibula += 0.1 * Math.max(0, Math.sin(TAU * 3 * t)) * env(t, 1.0 * e, 1.2 * e, 3.0 * e, 3.1 * e);
      olhar(p, 0.2 * env(t, 1.8 * e, 2.0 * e, 2.2 * e, 2.4 * e), 0.25 * env(t, 1.8 * e, 2.0 * e, 2.2 * e, 2.4 * e)); // checa o entorno
    },
    eventos: [{ t: 1.1 * ctx.esc, tipo: "lamber_agua" }, { t: 1.8 * ctx.esc, tipo: "lamber_agua" }, { t: 2.6 * ctx.esc, tipo: "lamber_agua" }],
  }),
  farejar: ctx => ({
    categoria: "percepcao", loop: false, dur: 3 * ctx.esc,
    pose(p, t, s) {
      const e = ctx.esc, d = env(t, 0.1 * e, 0.6 * e, 2.4 * e, 2.9 * e);
      olhar(p, 0.5 * Math.sin(TAU * t / (1.6 * e)) * d, -0.6 * d * ctx.alcanceCabeca);
      p.cabeca.pitch += 0.04 * Math.sin(TAU * 7 * t) * d; p.corpo.f += m(ctx, 0.04 * ctx.Lm * d); p.antenas += 0.3 * Math.sin(TAU * 3 * t) * d;
    },
    eventos: [0.7, 1.2, 1.8, 2.3].map(x => ({ t: x * ctx.esc, tipo: "fungar" })),
  }),
  alerta: ctx => ({
    categoria: "percepcao", loop: false, dur: 2.8 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, sobe = chave(t, [0, 0], [0.18 * e, 1], [2.3 * e, 1], [2.8 * e, 0.2]);
      p.corpo.u += m(ctx, 0.03 * ctx.Lm * sobe); olhar(p, chave(t, [0.5 * e, 0], [0.8 * e, 0.6], [1.4 * e, 0.6], [1.7 * e, -0.5], [2.3 * e, -0.5], [2.6 * e, 0]), 0.3 * sobe);
      p.cauda.pitch += 0.2 * sobe; p.antenas += 0.4 * sobe; p.placas += 0.15 * sobe;
    },
    eventos: [{ t: 0.15 * ctx.esc, tipo: "sobressalto" }],
  }),
  chamado: ctx => ({
    categoria: "comunicacao", loop: false, dur: 2.6 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, ar = env(t, 0.1 * e, 0.5 * e, 0.6 * e, 0.8 * e), voz = env(t, 0.8 * e, 0.95 * e, 1.8 * e, 2.2 * e);
      p.corpo.u += m(ctx, 0.02 * ctx.Lm * ar); p.coluna.pitch += 0.05 * ar;
      olhar(p, 0, 0.45 * voz - 0.1 * ar); p.mandibula += 0.45 * voz; p.corpo.pitch += 0.05 * voz; p.asas.abre += ctx.voa ? 0.3 * voz : 0;
      p.coluna.pitch += -0.04 * voz;
    },
    eventos: [{ t: 0.85 * ctx.esc, tipo: "voz", som: ctx.voz }],
  }),
  ameaca: ctx => ({
    categoria: "comunicacao", loop: false, dur: 3 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, d = env(t, 0.1 * e, 0.5 * e, 2.4 * e, 2.9 * e), bal = Math.sin(TAU * t / (0.9 * e));
      p.corpo.u += m(ctx, (ctx.predador ? -0.08 : 0.04) * ctx.Lm * d); p.corpo.f += m(ctx, 0.05 * ctx.Lm * bal * d);
      olhar(p, 0, (ctx.armaCabeca ? -0.45 : -0.15) * d); p.mandibula += (ctx.predador ? 0.5 : 0.25) * env(t, 0.6 * e, 0.8 * e, 1.6 * e, 1.9 * e);
      p.cauda.pitch += 0.3 * d; p.asas.abre += ctx.voa ? 0.9 * d : 0; p.placas += 0.4 * d; p.bracos.ergue += 0.4 * d; p.bracos.abre += 0.5 * d; p.extras += 0.3 * d;
      if (ctx.cauda) caudaViva(p, t, 0.25 * d, 2.5);
    },
    passos: ctx.nPernas === 4 ? [passoUnico(ctx.dianteiras[0], 1.9 * ctx.esc, 2.15 * ctx.esc, [0, 0, 0], 0.2)] : [],
    eventos: [{ t: 0.7 * ctx.esc, tipo: "voz", som: ctx.vozAmeaca }, ...(ctx.nPernas === 4 ? [{ t: 2.15 * ctx.esc, tipo: "batida_pe" }] : [])],
  }),
  raspar: ctx => {
    const e = ctx.esc;
    if (!ctx.temPernas) return { categoria: "habitat", loop: false, dur: 2.6 * e, pose(p, t) { const d = env(t, 0.2 * e, 0.6 * e, 2.0 * e, 2.5 * e); ondaAxial(p, ctx, t, { amp: 0.12 * d, T: 0.35, eixo: ctx.eixoOnda }); p.corpo.u += m(ctx, -0.1 * ctx.Lm * d); }, eventos: [0.7, 1.1, 1.5, 1.9].map(x => ({ t: x * e, tipo: "cavar" })) };
    const pe = ctx.nPernas === 2 ? ctx.traseiras[0] : ctx.dianteiras[0];
    const traz = ctx.nPernas === 2 ? -0.35 : -0.3; // raspa puxando para trás
    const golpes = [0.5, 1.0, 1.5].map(x => x * e);
    return {
      categoria: "habitat", loop: false, dur: 2.4 * e,
      pose(p, t) { const d = env(t, 0.1 * e, 0.4 * e, 1.9 * e, 2.3 * e); olhar(p, 0, -0.35 * d); p.corpo.u += m(ctx, -0.03 * ctx.Lm * d); p.corpo.s += m(ctx, (ctx.ladoDe(pe) * -0.03) * ctx.Lm * d); },
      passos: golpes.flatMap(g => [passoUnico(pe, g - 0.22 * e, g, [0.25, 0, 0], 0.2), passoUnico(pe, g, g + 0.18 * e, [traz + 0.25, 0, 0], 0.02)]).concat([passoUnico(pe, 1.75 * e, 2.0 * e, [0, 0, 0], 0.1)]),
      eventos: golpes.map(g => ({ t: g + 0.09 * e, tipo: "raspar" })),
    };
  },
  sacudir: ctx => ({
    categoria: "habitat", loop: false, dur: 1.8 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, d = env(t, 0.15 * e, 0.3 * e, 1.1 * e, 1.5 * e), w = Math.sin(TAU * 4.5 * t / e);
      p.corpo.roll += 0.12 * w * d; p.coluna.roll += 0.1 * w * d; p.pescoco.roll += 0.25 * Math.sin(TAU * 4.5 * t / e - 0.8) * d;
      p.cabeca.roll += 0.3 * Math.sin(TAU * 4.5 * t / e - 1.4) * d; p.corpo.u += m(ctx, -0.03 * ctx.Lm * d); caudaViva(p, t, 0.3 * d, 4.5 / e);
      p.asas.bate += ctx.voa ? 0.25 * w * d : 0;
    },
    eventos: [{ t: 0.3 * ctx.esc, tipo: "sacudir" }],
  }),
  tropeco: ctx => ctx.temPernas ? {
    categoria: "recuperacao", loop: false, dur: 2.2 * ctx.esc,
    // anda, uma dianteira pousa curta (tropeço), o corpo mergulha e se recupera com um passo extra
    locom: { andadura: "passo", V: t => ctx.par.passo.V * (t < 0.9 * ctx.esc ? 1 : 1 - ease.out(clamp((t - 0.9 * ctx.esc) / (0.6 * ctx.esc), 0, 1)) * 0.6) }, // segue andando mais devagar (sem assentar: com V > 0 o passo de ajuste brigava com a passada)
    pose(p, t) {
      const e = ctx.esc, queda = env(t, 0.75 * e, 0.9 * e, 1.0 * e, 1.5 * e);
      p.corpo.pitch += -0.16 * queda; p.corpo.u += m(ctx, -0.07 * ctx.Lm * queda); p.corpo.roll += 0.08 * queda;
      olhar(p, 0, chave(t, [0.8 * e, 0], [0.95 * e, 0.3], [1.6 * e, 0])); p.cauda.pitch += 0.3 * queda;
    },
    eventos: [{ t: 0.85 * ctx.esc, tipo: "tropeco" }, { t: 1.2 * ctx.esc, tipo: "recuperar" }],
  } : null,
  golpe_frente: ctx => reacao(ctx, 1),
  golpe_lado: ctx => reacao(ctx, 0),
  esquiva_esq: ctx => esquiva(ctx, 1),
  esquiva_dir: ctx => esquiva(ctx, -1),
  // morte: cambaleio, colapso esternal (pernas dobram como no deitar, IK bem condicionado) e tombo lateral curto;
  // sem pernas: o corpo rola de lado e a onda axial morre
  morte: ctx => (ctx.temPernas ? {
    categoria: "reacao", loop: false, dur: 2.6 * ctx.esc,
    dobra: t => chave(t, [0.45 * ctx.esc, 0], [1.25 * ctx.esc, 0.85], [1.6 * ctx.esc, 1]),
    semApoio: t => t > 0.45 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, b = chave(t, [0.45 * e, 0], [1.25 * e, 0.85], [1.6 * e, 1]), tomba = chave(t, [1.2 * e, 0], [1.9 * e, 1]);
      deitado(p, ctx, b);
      p.corpo.s += m(ctx, 0.04 * ctx.Lm * Math.sin(TAU * t / (0.5 * e)) * env(t, 0, 0.1 * e, 0.35 * e, 0.6 * e)); // cambaleio
      p.corpo.roll += (ctx.nPernas >= 6 ? 0.06 : 0.15) * tomba;
      olhar(p, 0, chave(t, [0, 0], [0.4 * e, 0.3], [1.5 * e, -0.3], [2.2 * e, -0.55])); p.mandibula += 0.3 * b;
      p.cauda.pitch += -0.3 * b; p.asas.abre += ctx.voa ? 0.5 * tomba : 0; p.bracos.ergue += -0.3 * b;
    },
    eventos: [{ t: 0.3 * ctx.esc, tipo: "voz", som: ctx.vozDor }, { t: 1.6 * ctx.esc, tipo: "corpo_chao" }],
  } : {
    categoria: "reacao", loop: false, dur: 2.6 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, cai = chave(t, [0.3 * e, 0], [1.3 * e, 0.6], [1.6 * e, 1]);
      p.corpo.roll += 1.25 * cai; p.corpo.u += m(ctx, -ctx.alturaQuadril * 0.5 * cai);
      olhar(p, 0, chave(t, [0, 0], [0.4 * e, 0.3], [1.5 * e, -0.3], [2.2 * e, -0.5])); p.mandibula += 0.3 * cai;
      p.cauda.pitch += -0.3 * cai; p.asas.abre += ctx.voa ? 0.6 * cai : 0;
      if (ctx.axial) ondaAxial(p, ctx, t, { amp: 0.3 * (1 - cai), T: 0.5, eixo: ctx.eixoOnda });
    },
    eventos: [{ t: 0.3 * ctx.esc, tipo: "voz", som: ctx.vozDor }, { t: 1.6 * ctx.esc, tipo: "corpo_chao" }],
    semAlcance: true,
  }),
};

// ------------------------------------------------------------------ voo (aves, wyvern, anfíbio planador)
const VOO = {
  decolar: ctx => ({
    categoria: "voo", loop: false, dur: 1.6 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, ag = env(t, 0, 0.25 * e, 0.3 * e, 0.45 * e), sobe = ease.in(clamp((t - 0.4 * e) / (1.1 * e), 0, 1));
      p.corpo.u += m(ctx, -0.15 * ctx.Lm * ag + 1.2 * ctx.Lm * sobe); p.corpo.pitch += 0.2 * sobe;
      p.asas.abre += chave(t, [0, 0], [0.3 * e, 1]); p.asas.bate += 0.9 * Math.sin(TAU * ctx.fBate * t) * clamp((t - 0.3 * e) / (0.2 * e), 0, 1);
      olhar(p, 0, 0.2 * sobe);
    },
    pesSoltos: t => t > 0.45 * ctx.esc, recolher: t => clamp((t - 0.5 * ctx.esc) / (0.5 * ctx.esc), 0, 1),
    eventos: [{ t: 0.42 * ctx.esc, tipo: "impulso" }, ...[0, 1, 2, 3].map(k => ({ t: 0.45 * ctx.esc + k / ctx.fBate, tipo: "batida_asa" })).filter(e => e.t < 1.6 * ctx.esc)],
    semAlcance: true,
  }),
  voo: ctx => ({
    categoria: "voo", loop: true, dur: 4 / ctx.fBate,
    pose(p, t) { p.corpo.u += m(ctx, 1.2 * ctx.Lm); p.asas.abre += 1; p.asas.bate += 0.9 * Math.sin(TAU * ctx.fBate * t); p.asas.dobra += 0.3 * Math.max(0, -Math.sin(TAU * ctx.fBate * t)); p.corpo.u += m(ctx, 0.05 * ctx.Lm * Math.sin(TAU * ctx.fBate * t + 1.5)); p.cauda.pitch += 0.05; },
    pesSoltos: () => true, recolher: () => 1,
    eventos: [0, 1, 2, 3].map(k => ({ t: k / ctx.fBate, tipo: "batida_asa" })), semAlcance: true,
  }),
  planar: ctx => ({
    categoria: "voo", loop: true, dur: 4,
    pose(p, t) { p.corpo.u += m(ctx, 1.2 * ctx.Lm); p.asas.abre += 1; p.asas.bate += 0.06 * Math.sin(TAU * t / 2); p.corpo.roll += 0.12 * Math.sin(TAU * t / 4); olhar(p, 0.2 * Math.sin(TAU * t / 4), 0.05); },
    pesSoltos: () => true, recolher: () => 1, eventos: [], semAlcance: true,
  }),
  pousar: ctx => ({
    categoria: "voo", loop: false, dur: 1.6 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, desce = 1 - ease.out(clamp(t / (1.0 * e), 0, 1)), amort = env(t, 0.95 * e, 1.05 * e, 1.15 * e, 1.5 * e);
      p.corpo.u += m(ctx, 1.2 * ctx.Lm * desce - 0.12 * ctx.Lm * amort); p.corpo.pitch += 0.3 * env(t, 0.4 * e, 0.8 * e, 1.0 * e, 1.3 * e);
      p.asas.abre += chave(t, [0, 1], [1.1 * e, 1], [1.6 * e, 0]); p.asas.bate += 0.7 * Math.sin(TAU * ctx.fBate * 1.3 * t) * env(t, 0.4 * e, 0.6 * e, 0.9 * e, 1.1 * e);
    },
    pesSoltos: t => t < 1.0 * ctx.esc, recolher: t => 1 - clamp((t - 0.3 * ctx.esc) / (0.5 * ctx.esc), 0, 1),
    eventos: [{ t: 1.0 * ctx.esc, tipo: "pouso" }], semAlcance: true,
  }),
};

// ------------------------------------------------------------------ ações de encontro (sem golpe)
const ACOES = {
  congelar: ctx => ({
    categoria: "encontro", loop: false, dur: 2.5 * ctx.esc,
    pose(p, t) { const e = ctx.esc, d = chave(t, [0, 0], [0.12 * e, 1], [2.2 * e, 1], [2.5 * e, 0]); p.corpo.u += m(ctx, -0.06 * ctx.Lm * d); olhar(p, 0.25, 0.15 * d); p.cauda.pitch += -0.1 * d; p.antenas += -0.3 * d; },
    eventos: [], nota: "imobilidade: respiração suspensa, cabeça fixa no Hunter",
  }),
  fuga_zigue: ctx => ctx.temPernas ? {
    categoria: "encontro", loop: false, dur: 3 * ctx.par.rapido.T * 2,
    locom: { andadura: ctx.andRapida, V: t => ctx.par.rapido.V * ease.out(clamp(t / 0.3, 0, 1)), W: t => 2.2 * Math.sign(Math.sin(TAU * t / (2.2 * ctx.par.rapido.T))) * ease.out(clamp(t / 0.3, 0, 1)) },
    pose(p, t, s) { p.corpo.pitch += -0.05; p.corpo.roll += 0.12 * Math.sign(Math.sin(TAU * t / (2.2 * ctx.par.rapido.T))); olhar(p, 0, -0.1); },
    eventos: [],
  } : null,
  fuga_saltos: ctx => ctx.temPernas ? {
    categoria: "encontro", loop: true, dur: 3 * ctx.par.pulo.T, locom: { andadura: "pulo", V: () => ctx.par.pulo.V, lift: 0.45 },
    pose(p, t, s) { const ph = TAU * s.ciclo; p.corpo.u += m(ctx, 0.25 * ctx.Lm * Math.max(0, Math.sin(ph))); p.corpo.pitch += 0.12 * Math.sin(ph + 0.5); olhar(p, 0, 0.15); p.cauda.pitch += 0.4; },
    semAlcance: true, eventos: [], nota: "saltos de fuga (pronking): voo das quatro pernas em sincronia parcial",
  } : null,
  recuo: ctx => ctx.temPernas ? {
    categoria: "encontro", loop: false, dur: 2.4 * ctx.esc, locom: { andadura: "lento", V: t => -0.6 * ctx.par.lento.V * env(t, 0.2 * ctx.esc, 0.5 * ctx.esc, 1.6 * ctx.esc, 2.0 * ctx.esc), assentar: 2.0 * ctx.esc },
    pose(p, t) { const d = env(t, 0, 0.3 * ctx.esc, 2.0 * ctx.esc, 2.4 * ctx.esc); p.corpo.u += m(ctx, -0.08 * ctx.Lm * d); olhar(p, 0, -0.2 * d); p.mandibula += ctx.predador ? 0.3 * d : 0; p.bracos.ergue += 0.3 * d; },
    eventos: [],
  } : axialRecuo(ctx),
  erguer: ctx => ctx.temPernas ? {
    categoria: "encontro", loop: false, dur: 2.8 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, d = chave(t, [0.1 * e, 0], [0.8 * e, 1], [2.1 * e, 1], [2.7 * e, 0]);
      p.corpo.pitch += (ctx.nPernas === 4 ? 0.75 : ctx.nPernas > 4 ? 0.35 : 0.15) * d; p.corpo.u += m(ctx, (ctx.nPernas === 4 ? 0.1 : 0.05) * ctx.Lm * d);
      olhar(p, 0, -0.4 * d); p.mandibula += 0.35 * env(t, 0.8 * e, 1.0 * e, 1.8 * e, 2.0 * e); p.bracos.ergue += 0.8 * d; p.bracos.abre += 0.6 * d;
    },
    passos: ctx.nPernas >= 4 ? ctx.dianteiras.flatMap(i => [passoUnico(i, 0.3 * ctx.esc, 0.8 * ctx.esc, [0.15, ctx.nPernas === 4 ? 0.55 : 0.35, 0], 0.1), passoUnico(i, 2.1 * ctx.esc, 2.6 * ctx.esc, [0, 0, 0], 0.05)]) : [],
    eventos: [{ t: 1.0 * ctx.esc, tipo: "voz", som: ctx.vozAmeaca }, { t: 2.6 * ctx.esc, tipo: "batida_pe" }],
    nota: "fica em pé / ergue as patas dianteiras",
  } : axialErguer(ctx),
  exibicao: ctx => ({
    categoria: "encontro", loop: false, dur: 3.4 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, d = env(t, 0.2 * e, 0.7 * e, 2.6 * e, 3.2 * e), bal = Math.sin(TAU * t / (1.1 * e));
      p.corpo.u += m(ctx, 0.05 * ctx.Lm * d); p.corpo.roll += 0.1 * bal * d; p.coluna.pitch += 0.06 * d; olhar(p, 0.35 * bal * d, 0.3 * d);
      p.asas.abre += ctx.voa || ctx.temAsas ? 1.0 * d : 0; p.placas += 0.6 * d; p.extras += 0.5 * d; p.cauda.pitch += 0.4 * d; p.bracos.ergue += 0.5 * d; p.bracos.abre += 0.6 * d; p.furcula += 0.3 * d;
      if (ctx.axial) ondaAxial(p, ctx, t, { amp: 0.15 * d, T: 1.1 * e, eixo: ctx.eixoOnda });
    },
    eventos: [{ t: 0.7 * ctx.esc, tipo: "exibir" }], nota: "exibição lateral: crista, asas, placas ou patas, sem contato",
  }),
  rugido: ctx => ({
    categoria: "comunicacao", loop: false, dur: 2.8 * ctx.esc,
    pose(p, t) {
      const e = ctx.esc, ar = env(t, 0.1 * e, 0.6 * e, 0.7 * e, 0.9 * e), r = env(t, 0.85 * e, 1.0 * e, 2.0 * e, 2.5 * e);
      p.corpo.u += m(ctx, -0.05 * ctx.Lm * ar); p.coluna.pitch += 0.08 * ar; olhar(p, 0, -0.25 * ar + 0.1 * r);
      p.corpo.f += m(ctx, 0.06 * ctx.Lm * r); p.mandibula += 0.75 * r; p.cabeca.roll += 0.05 * Math.sin(TAU * 5 * t) * r; p.asas.abre += ctx.voa || ctx.temAsas ? 0.8 * r : 0;
    },
    eventos: [{ t: 0.9 * ctx.esc, tipo: "voz", som: ctx.vozAmeaca }], nota: "rugido / silvo / uivo conforme a voz da espécie",
  }),
  abrigar: ctx => {
    const modo = ctx.abrigo; const e = ctx.esc;
    return {
      categoria: "encontro", loop: false, dur: 2.6 * e,
      pose(p, t) {
        const d = chave(t, [0.2 * e, 0], [2.2 * e, 1]);
        if (modo === "enrolar") { p.corpo.pitch += -0.5 * d; p.coluna.pitch += -1.4 * d; olhar(p, 0, -1.0 * d); p.cauda.pitch += 1.0 * d; p.antenas += -0.6 * d; p.corpo.u += m(ctx, -0.6 * ctx.alturaQuadril * d); }
        else if (modo === "entocar") { p.corpo.u += m(ctx, -0.35 * ctx.alturaQuadril * d); p.corpo.pitch += -0.25 * d; p.corpo.f += m(ctx, 0.3 * ctx.Lm * d); olhar(p, 0, -0.5 * d); }
        else if (modo === "entalar") { p.corpo.u += m(ctx, -0.25 * ctx.alturaQuadril * d); p.corpo.roll += 0.35 * d; p.coluna.yaw += 0.3 * d; p.placas += 0.5 * d; }
        else { // enterrar / mergulhar: sacode e afunda
          p.corpo.u += m(ctx, -0.8 * ctx.alturaQuadril * d); p.corpo.roll += 0.18 * Math.sin(TAU * 5 * t) * d; p.corpo.pitch += -0.15 * d;
          if (ctx.axial) ondaAxial(p, ctx, t, { amp: 0.2 * (1 - d * 0.5), T: 0.3, eixo: ctx.eixoOnda });
        }
      },
      passos: modo === "enterrar" && ctx.temPernas ? ctx.dianteiras.flatMap(i => [0.5, 1.0, 1.5].map(g => passoUnico(i, g * e, (g + 0.25) * e, [0, 0, 0], 0.15))) : [],
      eventos: [0.6, 1.2, 1.8].map(x => ({ t: x * e, tipo: modo === "enrolar" ? "carapaca" : "cavar" })), semAlcance: modo !== "entalar",
      nota: `abrigo: ${modo}`,
    };
  },
  decolar_fuga: ctx => (ctx.voa ? VOO.decolar(ctx) : null),
  salto_fuga: ctx => ctx.temPernas ? {
    categoria: "encontro", loop: false, dur: 1.4 * ctx.esc,
    locom: { andadura: "pulo", V: t => 3 * ctx.par.pulo.V * env(t, 0.3 * ctx.esc, 0.4 * ctx.esc, 0.8 * ctx.esc, 1.0 * ctx.esc) },
    voo: (i, t) => { const a = 0.35 * ctx.esc, b = 0.95 * ctx.esc; return t > a && t < b ? { sw: (t - a) / (b - a), t1: b } : null; },
    pose(p, t) { const e = ctx.esc, ag = env(t, 0, 0.25 * e, 0.3 * e, 0.38 * e), ar = arco(clamp((t - 0.35 * e) / (0.6 * e), 0, 1)); p.corpo.u += m(ctx, -0.15 * ctx.Lm * ag + 0.8 * ctx.Lm * ar - 0.1 * ctx.Lm * env(t, 0.95 * e, 1.0 * e, 1.05 * e, 1.3 * e)); p.corpo.pitch += 0.2 * ar - 0.1 * ag; p.furcula += 1.2 * env(t, 0.3 * e, 0.35 * e, 0.4 * e, 0.6 * e); p.asas.abre += ctx.temAsas ? 0.8 * ar : 0; },
    eventos: [{ t: 0.35 * ctx.esc, tipo: "impulso" }, { t: 0.95 * ctx.esc, tipo: "pouso" }], semAlcance: true,
  } : null,
  finta: ctx => ctx.temPernas ? {
    categoria: "encontro", loop: false, dur: 1.8 * ctx.esc,
    pose(p, t) { const e = ctx.esc, f = env(t, 0.2 * e, 0.45 * e, 0.55 * e, 0.8 * e), lado = env(t, 0.7 * e, 0.95 * e, 1.3 * e, 1.7 * e); p.corpo.f += m(ctx, 0.2 * ctx.Lm * f); p.corpo.u += m(ctx, -0.08 * ctx.Lm * (f + lado)); p.corpo.s += m(ctx, 0.15 * ctx.Lm * lado); olhar(p, -0.3 * lado, -0.15 * f); p.mandibula += 0.3 * f; },
    passos: ctx.pernas.slice(0, 2).map(i => passoUnico(i, 0.75 * ctx.esc, 1.05 * ctx.esc, [0, 0, 0.12], 0.12)).concat(ctx.pernas.slice(0, 2).map(i => passoUnico(i, 1.35 * ctx.esc, 1.65 * ctx.esc, [0, 0, 0], 0.1))),
    eventos: [{ t: 0.45 * ctx.esc, tipo: "finta" }], nota: "finta de bote seguida de deslocamento lateral",
  } : null,
  inflar: ctx => ({
    categoria: "encontro", loop: false, dur: 2.6 * ctx.esc,
    pose(p, t) { const e = ctx.esc, d = env(t, 0.2 * e, 0.9 * e, 1.8 * e, 2.4 * e); p.corpo.u += m(ctx, 0.06 * ctx.Lm * d); p.coluna.pitch += 0.1 * d; p.coluna.roll += 0.04 * Math.sin(TAU * 3 * t) * d; olhar(p, 0, 0.2 * d); p.mandibula += 0.2 * env(t, 1.0 * e, 1.1 * e, 1.6 * e, 1.8 * e); p.placas += 0.5 * d; p.extras += 0.4 * d; },
    eventos: [{ t: 1.0 * ctx.esc, tipo: "voz", som: ctx.vozAmeaca }],
  }),
  tamborilar: ctx => ({
    categoria: "comunicacao", loop: false, dur: 2.2 * ctx.esc,
    pose(p, t) { const e = ctx.esc, d = env(t, 0.2 * e, 0.4 * e, 1.6 * e, 1.9 * e); olhar(p, 0, -0.3 * d); p.cabeca.pitch += -0.35 * Math.max(0, Math.sin(TAU * 12 * t)) * d; p.cauda.pitch += 0.2 * d; },
    eventos: Array.from({ length: 14 }, (_, k) => ({ t: (0.45 + k / 12) * ctx.esc, tipo: "tamborilar" })),
  }),
  constricao: ctx => ctx.axial ? {
    categoria: "encontro", loop: false, dur: 3.2,
    pose(p, t) {
      const d = chave(t, [0.1, 0], [1.0, 1], [2.7, 1], [3.2, 0.6]), aperta = 0.15 * Math.max(0, Math.sin(TAU * 1.5 * t)) * env(t, 1.0, 1.2, 2.6, 2.8);
      const prev = p.axial; p.axial = s => ({ ...(prev ? prev(s) : {}), yaw: (2.2 + aperta * 4) * d * Math.sin(Math.PI * s) * (s < 0.85 ? 1 : 0.2), pitch: 0.2 * d * Math.sin(TAU * s) });
      olhar(p, 0.2 * d, -0.3 * d); p.mandibula += 0.2 * d;
    },
    eventos: [1.2, 1.9, 2.5].map(x => ({ t: x, tipo: "apertar" })), nota: "constrição: o corpo enrola e aperta em pulsos",
  } : null,
};

// ------------------------------------------------------------------ ataques (todos com fases e variante de erro)
// fases em segundos, escala ctx.esc: sinal → antecipação → janela (contato possível) → recuperação
function fasesPadrao(e, { sinal = 0.35, antecip = 0.4, janela = 0.25, contato = 0.1, rec = 0.8 } = {}) {
  // golpe legível: o trecho até o contato dura pelo menos 0,1 s (3 quadros) e a janela pelo menos 0,15 s
  const a = sinal * e, b = a + antecip * e, ct = Math.max(contato * e, 0.1), c = b + Math.max(janela * e, ct + 0.06);
  return { sinal: [0, a], antecipacao: [a, b], janela: [b, c], contato: b + ct, recuperacao: [c, c + rec * e], dur: c + rec * e };
}
const ATAQUES = {
  mordida: (ctx, v) => {
    const e = ctx.esc * (v === "ritual" ? 1.1 : 1), F = fasesPadrao(e, { sinal: v === "investida" ? 0.2 : 0.35, antecip: v === "investida" ? 0.25 : 0.35, janela: 0.22, contato: 0.08, rec: 0.75 });
    const alc = (v === "ritual" ? 0.15 : v === "investida" ? 0.4 : 0.3) * (ctx.nPernas >= 6 ? 0.5 : 1); // pernas espraiadas alcançam pouco à frente
    return {
      arma: "mordida", F,
      locom: v === "investida" ? { andadura: ctx.andRapida, V: t => ctx.par.rapido.V * 0.7 * env(t, F.sinal[1], F.antecipacao[1], F.janela[1], F.janela[1] + 0.3 * e), assentar: F.recuperacao[0] + 0.2 * e } : null,
      pose(p, t, s, erro) {
        const ant = env(t, F.sinal[1], F.antecipacao[1] - 0.05 * e, F.antecipacao[1], F.antecipacao[1] + 0.05 * e);
        const lun = env(t, F.antecipacao[1] - 0.04 * e, F.contato, erro ? F.janela[1] + 0.1 * e : F.janela[1], F.recuperacao[0] + 0.35 * e);
        const sinal = env(t, 0, 0.15 * e, F.sinal[1], F.antecipacao[1]);
        p.corpo.u += m(ctx, -0.1 * ctx.Lm * ant - 0.05 * ctx.Lm * lun * (erro ? 1.6 : 1)); p.corpo.f += m(ctx, -0.08 * ctx.Lm * ant + alc * ctx.Lm * lun * (erro ? 1.35 : 1));
        p.corpo.pitch += -0.06 * lun * (erro ? 1.8 : 1); olhar(p, 0, -0.2 * ant + 0.25 * lun); p.pescoco.pitch += -0.15 * ant;
        p.mandibula += 0.15 * sinal + 0.7 * env(t, F.antecipacao[1] - 0.1 * e, F.antecipacao[1], F.contato - 0.02 * e, F.contato + 0.03 * e);
        if (!erro) { const sac = env(t, F.contato, F.contato + 0.05 * e, F.janela[1], F.recuperacao[0] + 0.15 * e); p.cabeca.roll += 0.25 * Math.sin(TAU * 7 * t) * sac * (v === "ritual" ? 0.3 : 1); p.cabeca.yaw += 0.15 * Math.sin(TAU * 7 * t + 1) * sac; }
        else { const des = env(t, F.janela[1], F.janela[1] + 0.1 * e, F.recuperacao[0] + 0.2 * e, F.recuperacao[1]); p.corpo.roll += 0.12 * des; olhar(p, 0.3 * des, -0.1 * des); }
        p.cauda.pitch += 0.25 * sinal;
      },
      passosErro: ctx.dianteiras.slice(0, 1).map(i => passoUnico(i, F.janela[1], F.janela[1] + 0.25 * e, [0.22, 0, 0], 0.12)).concat(ctx.dianteiras.slice(0, 1).map(i => passoUnico(i, F.recuperacao[0] + 0.3 * e, F.recuperacao[0] + 0.6 * e, [0, 0, 0], 0.1))),
      voz: v === "ritual" ? ctx.vozAmeaca : null,
    };
  },
  bote: (ctx, v) => { // salto: garra, mordida, foice
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.4, antecip: 0.45, janela: 0.3, contato: 0.22, rec: 0.9 });
    const voo0 = F.antecipacao[1], voo1 = F.contato;
    return {
      arma: v, F,
      locom: { andadura: "pulo", V: t => 2.6 * ctx.par.pulo.V * env(t, voo0 - 0.03 * e, voo0 + 0.05 * e, voo1 - 0.05 * e, voo1 + 0.08 * e), assentar: F.recuperacao[0] + 0.25 * e },
      voo: (i, t, erro) => { const fim = erro ? voo1 + 0.12 * e : voo1; return ctx.temPernas && t > voo0 && t < fim ? { sw: (t - voo0) / (fim - voo0), t1: fim } : null; },
      pose(p, t, s, erro) {
        const ag = env(t, F.sinal[1], voo0 - 0.05 * e, voo0, voo0 + 0.04 * e), fim = erro ? voo1 + 0.12 * e : voo1;
        const ar = arco(clamp((t - voo0) / (fim - voo0), 0, 1)), imp = env(t, fim - 0.02 * e, fim + 0.03 * e, fim + 0.08 * e, fim + 0.35 * e);
        const sinal = env(t, 0, 0.2 * e, F.sinal[1], voo0);
        p.corpo.u += m(ctx, -0.18 * ctx.Lm * ag + 0.35 * ctx.Lm * ar - 0.12 * ctx.Lm * imp * (erro ? 1.5 : 1)); p.corpo.pitch += -0.1 * ag + 0.18 * ar - 0.12 * imp;
        p.corpo.s += m(ctx, 0.02 * ctx.Lm * Math.sin(TAU * 2.5 * t) * sinal); // balanço do quadril antes do bote
        olhar(p, 0, -0.25 * ag + 0.15 * ar); p.mandibula += v === "mordida" ? 0.7 * env(t, voo0, fim - 0.08 * e, fim, fim + 0.05 * e) : 0.2 * ar;
        p.bracos.alcance += v === "garra" ? 0.9 * ar : 0; p.bracos.abre += v === "garra" ? 0.6 * ar : 0; p.cauda.pitch += 0.3 * ar - 0.2 * ag;
        if (v === "foice") { const chute = env(t, voo1, voo1 + 0.12 * e, voo1 + 0.3 * e, F.recuperacao[0] + 0.2 * e); p.corpo.pitch += 0.25 * chute; p.cauda.pitch += -0.4 * chute; p.corpo.roll += 0.08 * chute; }
        if (erro) { const rola = env(t, fim, fim + 0.15 * e, F.recuperacao[0] + 0.3 * e, F.recuperacao[1]); p.corpo.roll += 0.2 * rola; olhar(p, 0.4 * rola, 0); }
      },
      passosFn: erro => v === "foice" && ctx.nPernas === 2 ? [passoUnico(ctx.traseiras[0], voo1 + 0.02 * e, voo1 + 0.16 * e, [0.45, 0.55, 0], 0.05), passoUnico(ctx.traseiras[0], voo1 + 0.16 * e, voo1 + (erro ? 0.32 : 0.26) * e, [erro ? 0.7 : 0.55, 0.35, 0], 0.02), passoUnico(ctx.traseiras[0], F.recuperacao[0] + 0.1 * e, F.recuperacao[0] + 0.4 * e, [0, 0, 0], 0.1)] : [],
      pesBote: v,
      voz: ctx.vozAmeaca,
    };
  },
  garra: (ctx, v) => { // golpe de pata dianteira (quadrúpede) ou de perna (bípede) ou de braço
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.35, antecip: 0.35, janela: 0.2, contato: 0.1, rec: 0.75 });
    const pe = ctx.nPernas === 2 ? ctx.traseiras[0] : ctx.dianteiras[0];
    return {
      arma: "garra", F,
      pose(p, t, s, erro) {
        const ant = env(t, F.sinal[1], F.antecipacao[1] - 0.03 * e, F.antecipacao[1], F.contato), gol = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.3 * e);
        const lado = ctx.ladoDe(pe);
        p.corpo.roll += -0.12 * lado * ant + 0.18 * lado * gol * (erro ? 1.5 : 1); p.corpo.u += m(ctx, -0.06 * ctx.Lm * (ant + gol)); p.corpo.f += m(ctx, 0.08 * ctx.Lm * gol);
        p.corpo.s += m(ctx, -0.06 * ctx.Lm * lado * ant); olhar(p, 0.2 * lado * gol, -0.1 * ant); p.mandibula += 0.3 * ant;
        p.bracos.alcance += 1.0 * gol; p.bracos.ergue += 0.6 * ant; p.bracos.lado += 0.5 * gol;
        if (erro) p.corpo.yaw += 0.25 * lado * env(t, F.janela[1], F.janela[1] + 0.1 * e, F.recuperacao[0] + 0.2 * e, F.recuperacao[1]);
      },
      passosFn: erro => ctx.temPernas ? [passoUnico(pe, F.sinal[1], F.antecipacao[1], [-0.1, 0.45, 0], 0.05), passoUnico(pe, F.antecipacao[1], F.contato, [0.45, 0.2, -ctx.ladoDe(pe) * 0.25], 0.05),
        passoUnico(pe, F.contato, F.janela[1] + (erro ? 0.12 : 0) * e, [erro ? 0.55 : 0.4, 0.0, -ctx.ladoDe(pe) * (erro ? 0.45 : 0.3)], 0.02), passoUnico(pe, F.recuperacao[0] + 0.2 * e, F.recuperacao[0] + 0.5 * e, [0, 0, 0], 0.12)] : [],
      voz: ctx.vozAmeaca,
    };
  },
  carga: (ctx, v) => { // investida de cabeça/chifres/tromba/presas
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.6, antecip: 0.8, janela: 0.25, contato: 0.12, rec: 1.0 });
    return {
      arma: v ?? "chifres", F,
      locom: { andadura: ctx.andRapida, V: t => ctx.par.rapido.V * 0.85 * env(t, F.sinal[1], F.antecipacao[1], F.contato, F.contato + 0.35 * e), assentar: F.recuperacao[0] + 0.3 * e },
      pose(p, t, s, erro) {
        const sinal = env(t, 0, 0.2 * e, F.sinal[1], F.sinal[1] + 0.2 * e), baixa = env(t, F.sinal[1] * 0.7, F.antecipacao[1] - 0.2 * e, F.janela[1], F.recuperacao[0] + 0.4 * e);
        const choque = erro ? 0 : env(t, F.contato - 0.01 * e, F.contato + 0.02 * e, F.contato + 0.06 * e, F.contato + 0.3 * e);
        olhar(p, 0, -0.55 * baixa + 0.3 * choque); p.corpo.pitch += -0.1 * baixa + 0.12 * choque; p.corpo.u += m(ctx, -0.05 * ctx.Lm * baixa); p.corpo.f += m(ctx, -0.1 * ctx.Lm * choque);
        p.cabeca.yaw += 0.25 * Math.sin(TAU * 3 * t) * sinal; // sacode os chifres no aviso
        if (erro) { const passa = env(t, F.janela[1], F.janela[1] + 0.15 * e, F.recuperacao[0] + 0.3 * e, F.recuperacao[1]); p.corpo.yaw += 0.3 * passa; p.corpo.roll += 0.1 * passa; }
        p.cauda.pitch += 0.4 * baixa;
      },
      passosFn: () => ctx.nPernas === 4 ? [0.15, 0.45].map(x => passoUnico(ctx.dianteiras[0], x * e, (x + 0.15) * e, [0, 0, 0], 0.18)) : [],
      eventosExtra: ctx.nPernas === 4 ? [{ t: 0.3 * e, tipo: "batida_pe" }, { t: 0.6 * e, tipo: "batida_pe" }] : [],
      voz: ctx.vozAmeaca,
    };
  },
  empurrao: (ctx, v) => { // empurrão ritual sustentado (testa, chifre, focinho, ombro, flanco, peito, braços, asas)
    const e = ctx.esc * 1.1, F = fasesPadrao(e, { sinal: 0.5, antecip: 0.4, janela: 1.2, contato: 0.05, rec: 0.7 });
    const lateral = /ombro|flanco|peito/.test(v ?? "");
    return {
      arma: v ?? "testa", F, ritual: true,
      pose(p, t, s, erro) {
        const enc = env(t, F.antecipacao[0], F.antecipacao[1], F.janela[1], F.recuperacao[0] + 0.3 * e), pulso = erro ? 0 : Math.sin(TAU * 1.6 * (t - F.contato)) * env(t, F.contato, F.contato + 0.1 * e, F.janela[1] - 0.1 * e, F.janela[1]);
        p.corpo.u += m(ctx, -0.08 * ctx.Lm * enc); p.corpo.f += m(ctx, (lateral ? 0.04 : 0.12) * ctx.Lm * enc + 0.05 * ctx.Lm * pulso); p.corpo.pitch += -0.05 * enc;
        if (lateral) { p.corpo.s += m(ctx, 0.12 * ctx.Lm * enc); p.corpo.roll += 0.12 * enc; } else olhar(p, 0, -0.45 * enc);
        p.bracos.alcance += /bracos/.test(v ?? "") ? 0.8 * enc : 0; p.asas.abre += /asas/.test(v ?? "") ? 0.9 * enc : 0; p.asas.bate += /asas/.test(v ?? "") ? 0.4 * Math.sin(TAU * 4 * t) * enc : 0;
        if (erro) { const des = env(t, F.contato, F.contato + 0.12 * e, F.contato + 0.4 * e, F.janela[1] + 0.2 * e); p.corpo.f += m(ctx, 0.12 * ctx.Lm * des); p.corpo.pitch += -0.1 * des; }
      },
      passosFn: erro => ctx.temPernas ? ctx.traseiras.slice(0, 1).map(i => passoUnico(i, F.contato + 0.2 * e, F.contato + 0.45 * e, [-0.1, 0, 0], 0.08)).concat(erro ? ctx.dianteiras.slice(0, 1).map(i => passoUnico(i, F.contato + 0.15 * e, F.contato + 0.4 * e, [0.2, 0, 0], 0.1)) : []) : [],
      pulsos: erro => (erro ? [] : [0.35, 0.95].map(x => F.contato + x * e)),
    };
  },
  duelo: (ctx, v) => { // choque de chifres/galhadas ou duelo de pinças: choque + torção
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.5, antecip: 0.45, janela: 0.9, contato: 0.06, rec: 0.8 });
    const pincas = /pin/.test(v ?? "");
    return {
      arma: v ?? "chifres", F, ritual: true,
      pose(p, t, s, erro) {
        const ant = env(t, F.sinal[1], F.antecipacao[1] - 0.05 * e, F.antecipacao[1], F.contato + 0.05 * e), trav = env(t, F.contato, F.contato + 0.1 * e, F.janela[1], F.recuperacao[0] + 0.3 * e);
        const tor = Math.sin(TAU * 1.3 * (t - F.contato)) * trav * (erro ? 0 : 1);
        if (pincas) { p.bracos.ergue += 0.7 * (ant + trav); p.bracos.abre += 0.8 * ant - 0.6 * trav; p.bracos.alcance += 0.6 * trav; p.corpo.u += m(ctx, 0.05 * ctx.Lm * ant); p.corpo.yaw += 0.12 * tor; p.cauda.pitch += 0.5 * (ant + trav); }
        else { p.corpo.pitch += 0.1 * ant - 0.08 * trav; olhar(p, 0.25 * tor, -0.6 * trav + 0.2 * ant, 0.3 * tor); p.corpo.f += m(ctx, -0.08 * ctx.Lm * ant + 0.12 * ctx.Lm * trav); p.corpo.u += m(ctx, -0.06 * ctx.Lm * trav); }
        if (erro) { const passa = env(t, F.contato, F.contato + 0.15 * e, F.contato + 0.4 * e, F.janela[1] + 0.3 * e); p.corpo.f += m(ctx, 0.15 * ctx.Lm * passa); p.corpo.roll += 0.12 * passa; }
      },
      passosFn: () => ctx.nPernas === 4 && !pincas ? ctx.dianteiras.slice(0, 1).map(i => passoUnico(i, 0.2 * e, 0.45 * e, [0, 0, 0], 0.15)) : [],
      pulsos: erro => (erro ? [] : [0.3, 0.7].map(x => F.contato + x * e)),
      voz: ctx.vozAmeaca,
    };
  },
  cauda: (ctx, v) => {
    const ritual = v === "ritual", e = ctx.esc * (ritual ? 1.15 : 1), F = fasesPadrao(e, { sinal: 0.4, antecip: 0.35, janela: 0.25, contato: 0.12, rec: 0.8 });
    return {
      arma: "cauda", F, ritual,
      pose(p, t, s, erro) {
        const ant = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.02 * e, F.contato), gol = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.35 * e);
        const amp = (ritual ? 0.7 : 1.1) * (erro ? 1.3 : 1);
        p.cauda.yaw += 0.6 * ant - amp * gol; p.corpo.yaw += -0.18 * ant + 0.3 * gol; p.coluna.yaw += 0.2 * ant - 0.25 * gol; p.corpo.u += m(ctx, -0.05 * ctx.Lm * (ant + gol));
        olhar(p, -0.4 * gol, -0.05); caudaViva(p, t, 0.15 * env(t, 0, 0.1 * e, F.sinal[1], F.antecipacao[1]), 3);
        if (ctx.axial) ondaAxial(p, ctx, t, { amp: 0.35 * gol, T: 0.6, eixo: ctx.eixoOnda });
        if (erro) p.corpo.roll += 0.12 * env(t, F.janela[1], F.janela[1] + 0.1 * e, F.recuperacao[0] + 0.2 * e, F.recuperacao[1]);
      },
      passosFn: erro => ctx.nPernas === 4 ? ctx.traseiras.slice(0, 1).map(i => passoUnico(i, F.contato, F.contato + 0.3 * e, [0, 0, erro ? 0.22 : 0.12], 0.1)).concat(ctx.traseiras.slice(0, 1).map(i => passoUnico(i, F.recuperacao[0] + 0.3 * e, F.recuperacao[0] + 0.6 * e, [0, 0, 0], 0.1))) : [],
    };
  },
  ferrao: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.45, antecip: 0.35, janela: 0.18, contato: 0.09, rec: 0.7 });
    return {
      arma: "ferrao", F,
      pose(p, t, s, erro) {
        const arma = env(t, 0, F.sinal[1], F.janela[1], F.recuperacao[1]), ant = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.01 * e, F.contato), pic = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.3 * e);
        p.cauda.pitch += 0.9 * arma + 0.3 * ant - 0.9 * pic * (erro ? 1.3 : 1); p.corpo.pitch += -0.08 * pic; p.corpo.f += m(ctx, 0.08 * ctx.Lm * pic);
        p.bracos.ergue += 0.5 * arma; p.bracos.abre += 0.5 * arma; caudaViva(p, t, 0.08 * ant, 6);
        if (erro) { const ret = env(t, F.janela[1], F.janela[1] + 0.12 * e, F.recuperacao[0] + 0.2 * e, F.recuperacao[1]); p.cauda.yaw += 0.3 * ret; p.corpo.roll += 0.08 * ret; }
      },
    };
  },
  pinca: (ctx, v) => {
    const emb = v === "emboscada", e = ctx.esc, F = fasesPadrao(e, { sinal: emb ? 0.15 : 0.4, antecip: emb ? 0.6 : 0.3, janela: 0.2, contato: 0.07, rec: 0.8 });
    return {
      arma: "pincas", F,
      pose(p, t, s, erro) {
        const esc = emb ? env(t, 0, 0.1 * e, F.antecipacao[1] - 0.05 * e, F.antecipacao[1]) : 0;
        const abre = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.02 * e, F.contato), fecha = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.4 * e);
        p.corpo.u += m(ctx, -0.3 * ctx.alturaQuadril * esc + 0.03 * ctx.Lm * abre); p.bracos.ergue += 0.6 * abre + 0.2 * fecha; p.bracos.abre += 0.9 * abre - 0.5 * fecha;
        p.bracos.alcance += 0.9 * fecha * (erro ? 1.25 : 1); p.corpo.f += m(ctx, 0.1 * ctx.Lm * fecha); p.cauda.pitch += 0.5 * (abre + fecha);
        if (!erro) p.corpo.f += m(ctx, -0.12 * ctx.Lm * env(t, F.contato, F.janela[1], F.recuperacao[0], F.recuperacao[0] + 0.4 * e)); // puxa a presa
        else p.corpo.roll += 0.08 * env(t, F.janela[1], F.janela[1] + 0.1 * e, F.recuperacao[0] + 0.2 * e, F.recuperacao[1]);
      },
    };
  },
  coice: (ctx, v) => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.4, antecip: 0.3, janela: 0.18, contato: 0.09, rec: 0.8 });
    const empina = v === "ritual";
    return {
      arma: "cascos", F, ritual: empina,
      pose(p, t, s, erro) {
        const ant = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.01 * e, F.contato), gol = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.3 * e);
        if (empina) { p.corpo.pitch += 0.55 * env(t, 0.1 * e, F.sinal[1], F.sinal[1] + 0.1 * e, F.antecipacao[1]); }
        p.corpo.pitch += -0.3 * gol * (erro ? 1.2 : 1); p.corpo.u += m(ctx, -0.05 * ctx.Lm * ant); olhar(p, 0.3, -0.3 * gol); p.cauda.pitch += 0.5 * gol;
      },
      passosFn: erro => ctx.nPernas === 4 ? ctx.traseiras.flatMap(i => [passoUnico(i, F.antecipacao[0] + 0.15 * e, F.antecipacao[1], [0.1, 0.25, 0], 0.05), passoUnico(i, F.antecipacao[1], F.contato, [erro ? -0.75 : -0.6, 0.55, 0], 0.05), passoUnico(i, F.janela[1], F.recuperacao[0] + 0.3 * e, [0, 0, 0], 0.1)])
        .concat(empina ? ctx.dianteiras.flatMap(i => [passoUnico(i, 0.1 * e, F.sinal[1], [0.1, 0.5, 0], 0.05), passoUnico(i, F.sinal[1] + 0.1 * e, F.antecipacao[1], [0, 0, 0], 0.05)]) : []) : [],
    };
  },
  bicada: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.3, antecip: 0.22, janela: 0.12, contato: 0.06, rec: 0.5 });
    return {
      arma: "bico", F,
      pose(p, t, s, erro) {
        const ant = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.01 * e, F.contato), bic = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.2 * e);
        p.pescoco.pitch += 0.4 * ant - 0.9 * bic * (erro ? 1.25 : 1); p.cabeca.pitch += -0.3 * bic; p.corpo.pitch += -0.12 * bic; p.corpo.f += m(ctx, 0.08 * ctx.Lm * bic);
        p.asas.abre += ctx.voa || ctx.temAsas ? 0.7 * env(t, 0, F.sinal[1], F.janela[1], F.recuperacao[1]) : 0; p.mandibula += 0.4 * ant;
        if (erro) olhar(p, 0.35 * env(t, F.janela[1], F.janela[1] + 0.1 * e, F.recuperacao[0] + 0.1 * e, F.recuperacao[1]), 0);
      },
      voz: ctx.vozAmeaca,
    };
  },
  golpe_asa: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.35, antecip: 0.3, janela: 0.2, contato: 0.1, rec: 0.7 });
    return {
      arma: "asas", F,
      pose(p, t, s, erro) {
        const abre = env(t, 0, F.sinal[1], F.janela[1], F.recuperacao[1]), ant = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.01 * e, F.contato), gol = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.2 * e);
        p.asas.abre += 1.0 * abre; p.asas.bate += 0.8 * ant - 1.0 * gol * (erro ? 1.2 : 1); p.corpo.u += m(ctx, 0.08 * ctx.Lm * ant); p.corpo.f += m(ctx, 0.06 * ctx.Lm * gol); p.corpo.yaw += 0.15 * gol;
        olhar(p, 0, 0.2 * abre); p.mandibula += 0.4 * abre;
      },
      voz: ctx.vozAmeaca,
    };
  },
  mergulho_aereo: (ctx, v) => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.5, antecip: 0.5, janela: 0.25, contato: 0.12, rec: 0.9 });
    return {
      arma: v ?? "garras", F, aereo: true,
      pose(p, t, s, erro) {
        const alt = 1 - env(t, F.sinal[1], F.contato, erro ? F.janela[1] : F.contato + 0.05 * e, F.recuperacao[1]), mer = env(t, F.sinal[1], F.antecipacao[1], F.janela[1], F.recuperacao[0] + 0.3 * e);
        p.corpo.u += m(ctx, 1.2 * ctx.Lm * alt + 0.15 * ctx.Lm); p.corpo.pitch += -0.45 * mer; p.asas.abre += 1 - 0.6 * mer; p.asas.dobra += 0.8 * mer;
        p.asas.bate += 0.8 * Math.sin(TAU * ctx.fBate * t) * (1 - mer); olhar(p, 0, -0.3 * mer); p.mandibula += v === "mordida" ? 0.6 * env(t, F.antecipacao[1], F.contato - 0.02 * e, F.contato, F.contato + 0.06 * e) : 0;
        if (erro) p.asas.bate += 1.0 * Math.sin(TAU * ctx.fBate * 1.3 * t) * env(t, F.janela[1], F.janela[1] + 0.1 * e, F.recuperacao[0] + 0.3 * e, F.recuperacao[1]);
        // agarrar: segura a presa e tenta erguê-la com batidas fortes; garras: golpe de passagem e sobe solto
        if (v === "agarrar" && !erro) { const ergue = env(t, F.contato, F.janela[1], F.recuperacao[0] + 0.25 * e, F.recuperacao[1]); p.corpo.u += m(ctx, 0.35 * ctx.Lm * ergue); p.asas.bate += 1.1 * Math.sin(TAU * ctx.fBate * 1.6 * t) * ergue; p.corpo.pitch += 0.25 * ergue; }
        if (v === "agarrar" && erro) { const tateia = env(t, F.contato, F.janela[1], F.recuperacao[0], F.recuperacao[1]); p.corpo.roll += 0.2 * Math.sin(TAU * 2.2 * t) * tateia; p.corpo.yaw += 0.25 * tateia; olhar(p, 0.4 * Math.sin(TAU * 1.5 * t) * tateia, -0.2 * tateia); }
      },
      pesSoltos: () => true, recolher: (t, F, erro) => 1 - env(t, F.antecipacao[1] - 0.1 * ctx.esc, F.contato - 0.03 * ctx.esc, F.janela[1], F.recuperacao[0] + 0.2 * ctx.esc) * 0.9,
      semAlcance: true, voz: ctx.vozAmeaca,
    };
  },
  gas: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.5, antecip: 0.5, janela: 0.6, contato: 0.1, rec: 0.7 });
    return {
      arma: "gas", F, area: true,
      pose(p, t, s, erro) { const enche = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.02 * e, F.janela[1]), sopra = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.3 * e);
        p.corpo.u += m(ctx, 0.05 * ctx.Lm * enche - 0.05 * ctx.Lm * sopra); p.coluna.pitch += 0.1 * enche; olhar(p, 0, 0.1 * enche - 0.15 * sopra); p.mandibula += 0.6 * sopra; p.placas += 0.5 * enche; p.extras += 0.5 * (enche + sopra); p.corpo.f += m(ctx, -0.04 * ctx.Lm * sopra); },
      nota: "o contato é a nuvem: a janela é o tempo em que o gás sai",
    };
  },
  descarga: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.6, antecip: 0.4, janela: 0.35, contato: 0.05, rec: 0.7 });
    return {
      arma: "descarga", F, area: true,
      pose(p, t, s, erro) { const ten = env(t, 0.1 * e, F.sinal[1], F.janela[1], F.recuperacao[0] + 0.2 * e), dis = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.1 * e);
        p.corpo.roll += 0.04 * Math.sin(TAU * 18 * t) * ten; p.coluna.pitch += 0.04 * Math.sin(TAU * 15 * t) * ten; p.corpo.u += m(ctx, -0.04 * ctx.Lm * ten + 0.03 * ctx.Lm * dis);
        p.mandibula += 0.5 * dis; olhar(p, 0, 0.25 * dis); p.extras += 0.6 * ten; p.asas.abre += ctx.temAsas ? 0.8 * ten : 0; p.cauda.pitch += 0.4 * ten; },
      nota: "aviso elétrico: tremor do corpo, depois a descarga",
    };
  },
  boxe: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.6, antecip: 0.3, janela: 0.9, contato: 0.08, rec: 0.7 });
    return {
      arma: "patas", F, ritual: true,
      pose(p, t, s, erro) { const em = env(t, 0.1 * e, F.sinal[1], F.janela[1], F.recuperacao[1] - 0.1 * e); p.corpo.pitch += 0.75 * em; p.corpo.u += m(ctx, 0.1 * ctx.Lm * em); olhar(p, 0, -0.5 * em); p.bracos.ergue += 0.8 * em; },
      passosFn: erro => ctx.nPernas === 4 ? ctx.dianteiras.flatMap((i, k) => [passoUnico(i, 0.15 * e, F.sinal[1], [0.15, 0.6, 0], 0.05),
        ...[0, 1, 2].map(n => passoUnico(i, F.antecipacao[1] + (n * 0.3 + k * 0.15) * e, F.antecipacao[1] + (n * 0.3 + k * 0.15 + 0.12) * e, [n % 2 ? 0.15 : (erro ? 0.5 : 0.4), 0.65, 0], 0.03)),
        passoUnico(i, F.recuperacao[0] + 0.1 * e, F.recuperacao[1] - 0.15 * e, [0, 0, 0], 0.05)]) : [],
    };
  },
  lingua: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.6, antecip: 0.15, janela: 0.12, contato: 0.06, rec: 0.5 });
    return { arma: "lingua", F, pose(p, t, s, erro) { const mira = env(t, 0, F.sinal[1], F.antecipacao[1], F.janela[1]), lan = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.15 * e);
      p.corpo.u += m(ctx, -0.05 * ctx.Lm * mira); olhar(p, 0, -0.1 * mira + 0.15 * lan); p.mandibula += 0.8 * lan; p.corpo.f += m(ctx, 0.08 * ctx.Lm * lan * (erro ? 1.3 : 1)); }, };
  },
  nadadeira: ctx => {
    const e = ctx.esc, F = fasesPadrao(e, { sinal: 0.6, antecip: 0.5, janela: 0.3, contato: 0.15, rec: 1.0 });
    return { arma: "nadadeira", F, pose(p, t, s, erro) { const ant = env(t, F.sinal[1], F.antecipacao[1], F.antecipacao[1] + 0.01 * e, F.contato), gol = env(t, F.antecipacao[1], F.contato, F.janela[1], F.recuperacao[0] + 0.4 * e);
      p.corpo.roll += 0.35 * ant - 0.25 * gol; p.asas.bate += 0.9 * ant - 1.1 * gol * (erro ? 1.2 : 1); p.corpo.u += m(ctx, 0.1 * ctx.Lm * ant); ondaAxial(p, ctx, t, { amp: 0.1, T: 1.2, eixo: ctx.eixoOnda }); }, };
  },
};

// ------------------------------------------------------------------ auxiliares de locomoção por anatomia
function curva(ctx, lado) {
  if (!ctx.temPernas) return axialLocom(ctx, lado > 0 ? "curva_esq" : "curva_dir", 1, 0.6 * lado);
  const P = ctx.par.passo, R = 2.2 * ctx.Lm + 0.5 * ctx.comprimento, W = lado * P.V / R, voltas = 2 * P.T;
  return {
    categoria: "locomocao", loop: true, dur: voltas, locom: { andadura: "passo", V: () => P.V, W: () => W },
    pose(p, t, s) { p.corpo.roll += -0.06 * lado; p.coluna.yaw += 0.12 * lado; olhar(p, 0.3 * lado, 0); p.cauda.yaw += -0.15 * lado; caudaViva(p, t, 0.08, 1 / P.T); },
    nota: `raio ${R.toFixed(2)} m`,
  };
}
function girar(ctx, lado) {
  // o arco do pé em apoio não pode passar do passo lento: w ≤ V_lento / raio do pé mais distante
  const P = ctx.par.lento, w = lado * Math.min(clamp(1.4 / Math.sqrt(ctx.Lm), 0.6, 2.5), (0.9 * P.V) / ctx.raioPes);
  return { categoria: "locomocao", loop: true, dur: 2 * P.T, locom: { andadura: "lento", V: () => 0, W: () => w, sempreAnda: true }, pose(p) { olhar(p, 0.4 * lado, 0); p.coluna.yaw += 0.12 * lado; p.cauda.yaw += -0.2 * lado; }, nota: `giro no lugar ${w.toFixed(2)} rad/s` };
}
function deitado(p, ctx, b) {
  if (ctx.axial) { // enrola em espiral
    const prev = p.axial; p.axial = s => ({ ...(prev ? prev(s) : {}), yaw: (prev ? prev(s).yaw ?? 0 : 0) + 1.5 * b * Math.sin(Math.PI * s) });
    p.corpo.u += m(ctx, -0.05 * ctx.Lm * b); return;
  }
  const baixo = Math.min(ctx.nPernas >= 6 ? 0.55 : ctx.nPernas === 2 ? 0.55 : 0.72, ctx.descidaMax ?? 1);
  p.corpo.u += m(ctx, -ctx.alturaQuadril * baixo * b); p.corpo.pitch += (ctx.nPernas === 2 ? 0.1 : -0.03) * b; olhar(p, 0, -0.15 * b);
  p.asas.abre += 0; p.cauda.yaw += 0.35 * b; p.antenas += -0.3 * b; p.bracos.ergue += -0.3 * b;
}
function reacao(ctx, frente) {
  const e = ctx.esc;
  return {
    categoria: "reacao", loop: false, dur: 1.5 * e,
    pose(p, t) {
      const g = chave(t, [0, 0], [0.08 * e, 1], [0.35 * e, 0.7], [1.2 * e, 0]);
      if (frente) { p.corpo.pitch += 0.12 * g; p.corpo.f += m(ctx, -0.12 * ctx.Lm * g); olhar(p, 0, 0.35 * g); }
      else { p.corpo.roll += 0.2 * g; p.corpo.s += m(ctx, -0.12 * ctx.Lm * g); olhar(p, -0.45 * g, 0.1 * g, 0.2 * g); p.coluna.yaw += 0.15 * g; }
      p.corpo.u += m(ctx, -0.06 * ctx.Lm * g); p.mandibula += 0.35 * env(t, 0.02 * e, 0.1 * e, 0.3 * e, 0.6 * e); p.cauda.pitch += 0.3 * g; p.asas.abre += ctx.voa ? 0.5 * g : 0;
      if (ctx.axial) ondaAxial(p, ctx, t, { amp: 0.25 * g, T: 0.4, eixo: ctx.eixoOnda });
    },
    passos: ctx.temPernas ? (frente ? ctx.dianteiras : ctx.pernas.filter(i => ctx.ladoDe(i) > 0)).slice(0, 2).flatMap((i, k) => [passoUnico(i, (0.12 + 0.1 * k) * e, (0.4 + 0.1 * k) * e, frente ? [-0.18, 0, 0] : [0, 0, -0.18], 0.1), passoUnico(i, (0.8 + 0.12 * k) * e, (1.1 + 0.12 * k) * e, [0, 0, 0], 0.08)]) : [],
    eventos: [{ t: 0, tipo: "impacto_recebido" }, { t: 0.05 * e, tipo: "voz", som: ctx.vozDor }],
  };
}
function esquiva(ctx, lado) {
  if (!ctx.temPernas) return axialEsquiva(ctx, lado);
  const e = ctx.esc, Vs = lado * 2.2 * ctx.Lm / (0.45 * e);
  return {
    categoria: "reacao", loop: false, dur: 1.5 * e,
    locom: { andadura: "pulo", V: () => 0, Vl: t => -Vs * env(t, 0.18 * e, 0.24 * e, 0.5 * e, 0.6 * e), assentar: 0.75 * e, lift: 0.3 },
    voo: (i, t) => { const a = 0.18 * e, b = 0.6 * e; return t > a && t < b ? { sw: (t - a) / (b - a), t1: b } : null; },
    pose(p, t) { const ag = env(t, 0, 0.14 * e, 0.18 * e, 0.24 * e), ar = arco(clamp((t - 0.18 * e) / (0.42 * e), 0, 1)), at = env(t, 0.58 * e, 0.63 * e, 0.7 * e, 1.0 * e);
      p.corpo.u += m(ctx, -0.12 * ctx.Lm * ag + 0.15 * ctx.Lm * ar - 0.1 * ctx.Lm * at); p.corpo.roll += 0.2 * lado * ar - 0.1 * lado * ag; olhar(p, -0.3 * lado * ar, 0.1); },
    eventos: [{ t: 0.18 * e, tipo: "impulso" }, { t: 0.6 * e, tipo: "pouso" }], semAlcance: true, nota: "salto lateral; o jogo aplica o deslocamento (extras.lab.mov)",
  };
}
// variantes axiais (serpente, nadador de areia, raia)
function axialLocom(ctx, nome, rapidez, curvaLado = 0) {
  const T = ctx.Tonda / rapidez, ciclos = Math.max(2, Math.round(2 * rapidez));
  return {
    categoria: "locomocao", loop: true, dur: ciclos * T, mov: { V: ctx.Vonda * rapidez, W: curvaLado ? curvaLado * ctx.Vonda * rapidez / (2 * ctx.comprimento) : 0 },
    pose(p, t) {
      const caut = nome === "cauteloso", pausa = caut ? 0.55 + 0.45 * Math.cos(TAU * t / (ciclos * T)) : 1;
      ondaAxial(p, ctx, t, { amp: ctx.ampOnda * (rapidez > 2 ? 1.25 : caut ? 0.6 * pausa : 1), T, eixo: ctx.eixoOnda, ondas: ctx.ondas + (caut ? 0.6 : 0), cabeca: caut ? 0.15 : 0.35 });
      if (caut) { olhar(p, 0.25 * Math.sin(TAU * t / (ciclos * T) * 2), 0.35); p.mandibula += 0.08 * Math.max(0, Math.sin(TAU * 6 * t)); }
      if (curvaLado) { const prev = p.axial; p.axial = s => ({ ...prev(s), yaw: (prev(s).yaw ?? 0) + 0.25 * curvaLado * (1 - s) }); }
      p.asas.bate += ctx.temAsas ? 0.6 * Math.sin(TAU * t / T) : 0; p.asas.abre += ctx.temAsas ? 0.2 : 0;
    },
  };
}
function axialTransicao(ctx, nome) {
  const ini = nome === "arrancar", dur = 2.2;
  return { categoria: "transicao", loop: false, dur, mov: { Vk: t => ctx.Vonda * (ini ? ease.in(clamp(t / 1.5, 0, 1)) : 1 - ease.out(clamp(t / 1.5, 0, 1))) },
    pose(p, t) { const a = ini ? clamp(t / 1.2, 0, 1) : 1 - clamp(t / 1.6, 0, 1); ondaAxial(p, ctx, t, { amp: ctx.ampOnda * a, T: ctx.Tonda, eixo: ctx.eixoOnda, ondas: ctx.ondas });
      if (ini) { olhar(p, 0, -0.15 * (1 - a)); p.corpo.u += m(ctx, -0.02 * ctx.Lm * (1 - a)); }
      else { const s = 1 - a; const prev = p.axial; p.axial = x => ({ ...prev(x), yaw: (prev(x).yaw ?? 0) + 0.6 * s * Math.sin(TAU * x * 0.8) * (x > 0.5 ? 1 : 0.3), pitch: (x > 0.8 ? 0.5 * s : 0) }); olhar(p, 0.2 * s, 0.4 * s); } } };
}
function axialGirar(ctx, lado) {
  return { categoria: "locomocao", loop: true, dur: 2 * ctx.Tonda, mov: { V: 0.3 * ctx.Vonda, W: lado * 0.9 },
    pose(p, t) { ondaAxial(p, ctx, t, { amp: ctx.ampOnda * 0.8, T: ctx.Tonda, eixo: ctx.eixoOnda, ondas: ctx.ondas }); const prev = p.axial; p.axial = s => ({ ...prev(s), yaw: (prev(s).yaw ?? 0) + 0.5 * lado * (1 - s) }); olhar(p, 0.4 * lado, 0); } };
}
function axialRecuo(ctx) {
  return { categoria: "encontro", loop: false, dur: 2.4, mov: { Vk: t => -0.3 * ctx.Vonda * env(t, 0.2, 0.5, 1.8, 2.2) },
    pose(p, t) { const d = env(t, 0, 0.3, 2.0, 2.4); ondaAxial(p, ctx, t, { amp: ctx.ampOnda * 0.6 * d, T: ctx.Tonda * 0.8, eixo: ctx.eixoOnda, ondas: ctx.ondas, fase: Math.PI }); olhar(p, 0, 0.3 * d); p.mandibula += 0.3 * d; }, eventos: [] };
}
function axialErguer(ctx) {
  return { categoria: "encontro", loop: false, dur: 2.8,
    pose(p, t) { const d = chave(t, [0.1, 0], [0.8, 1], [2.1, 1], [2.7, 0]); const prev = p.axial; p.axial = s => ({ ...(prev ? prev(s) : {}), pitch: (s > 0.6 ? 0.9 : 0) * d * (s - 0.6) * 4, yaw: 0.4 * d * Math.sin(TAU * s * 1.5) }); olhar(p, 0, -0.5 * d); p.mandibula += 0.5 * env(t, 0.8, 1.0, 1.8, 2.0); },
    eventos: [{ t: 1.0, tipo: "voz", som: ctx.vozAmeaca }], nota: "ergue o terço dianteiro em S" };
}
function axialEsquiva(ctx, lado) {
  return { categoria: "reacao", loop: false, dur: 1.3, mov: { Vl: t => -lado * 2.5 * ctx.Vonda * env(t, 0.1, 0.18, 0.4, 0.55) },
    pose(p, t) { const d = env(t, 0.05, 0.15, 0.45, 0.9); const prev = p.axial; p.axial = s => ({ ...(prev ? prev(s) : {}), yaw: 0.9 * lado * d * Math.sin(Math.PI * s) }); olhar(p, -0.3 * lado * d, 0.1); }, eventos: [{ t: 0.1, tipo: "impulso" }] };
}

// ------------------------------------------------------------------ montagem do repertório
export const NOMES_NUCLEO = Object.keys(NUCLEO);
export const NOMES_VOO = Object.keys(VOO);
/** Equivalência de clipes existentes (nomes dos GLBs originais) com os papéis do núcleo. */
export const EQUIV = {
  andar: /^(walk|walk_cycle|locomotion_walk|andar|walk_loop)$/i, cauteloso: /stalk|sneak|cautious|creep/i, trote: /^(trot|jog)/i, corrida: /^(run|gallop|sprint|flee|run_cycle|galope)/i,
  curva_esq: /turn_?left|curve_?left/i, curva_dir: /turn_?right|curve_?right/i, ocioso: /^(idle|breath|breathing|idle_loop|idle_breath)/i, descanso: /^(rest|sleep|lie|lying)/i,
  deitar: /lie_?down|sit_?down/i, levantar: /get_?up|stand_?up|rise/i, comer: /graze|feed|(^|_)eat|meat|forage|browse|peck_ground/i, beber: /drink/i, farejar: /sniff|smell/i,
  alerta: /alert|listen|look/i, chamado: /call|howl|bellow|song|chirp|vocal/i, ameaca: /threat|intimid|warn|display_threat|growl|hiss/i, raspar: /dig|scrape|paw/i,
  sacudir: /shake|groom/i, golpe_frente: /hurt|hit|damage|flinch/i, morte: /death|die/i, voo: /^fly|flap/i, planar: /glide|soar/i, decolar: /take_?off/i, pousar: /land/i,
};

/** Ações de encontro por espécie e contexto (derivadas de biologia/<id>.json → encontros; ver encontros/ACOES.md). */
export const ENCONTROS = {
  arbelio: { h: ["congelar", "fuga_zigue"], t: ["atk:empurrao:testa"] },
  arenoceto: { h: ["atk:nadadeira", "abrigar"], k: ["abrigar"] },
  arraia_de_areia: { h: ["abrigar", "atk:cauda"], t: ["exibicao"] },
  arumbar: { h: ["ameaca", "atk:carga:chifres"], t: ["atk:empurrao:testa"], k: ["atk:carga:chifres"] },
  boscaranha: { h: ["recuo", "erguer", "atk:mordida"], p: ["atk:bote:mordida"], t: ["erguer", "recuo"], k: ["recuo"] },
  branquelope: { h: ["fuga_saltos"], t: ["atk:duelo:chifres"] },
  brejaveo: { h: ["salto_fuga"], p: ["atk:lingua"], t: ["inflar", "atk:empurrao:asas"], k: ["salto_fuga"] },
  brotarro: { h: ["corrida", "abrigar"], t: ["atk:empurrao:focinho"] },
  carniroca: { h: ["decolar_fuga", "exibicao", "atk:bicada"], p: ["atk:mergulho_aereo:garras"], t: ["atk:golpe_asa"], k: ["recuo"] },
  cascarrumo: { h: ["abrigar"] },
  casquim: { h: ["chamado", "abrigar"], t: ["atk:empurrao:bracos"] },
  caudraco: { h: ["atk:cauda", "abrigar"], t: ["atk:cauda:ritual"], k: ["abrigar"] },
  cavoru: { h: ["corrida", "atk:mordida:investida"], t: ["atk:empurrao:ombro"], k: ["corrida"] },
  cervalume: { h: ["fuga_saltos"], t: ["atk:duelo:galhada"] },
  cipria: { h: ["fuga_saltos"], t: ["atk:empurrao:testa"] },
  clavascarnio: { h: ["abrigar", "atk:pinca"], p: ["atk:pinca:emboscada"], t: ["atk:duelo:pincas"], k: ["ameaca", "atk:pinca"] },
  cornevio: { h: ["inflar", "exibicao", "corrida"], t: ["exibicao"] },
  cromatil: { h: ["congelar", "corrida"], t: ["exibicao"] },
  dodarro: { h: ["exibicao", "atk:bicada", "corrida"], t: ["atk:empurrao:peito"], k: ["recuo"] },
  dunebrio: { h: ["abrigar"] },
  dunlingua: { h: ["erguer", "atk:garra"], t: ["atk:empurrao:bracos", "farejar"], k: ["erguer", "exibicao"] },
  escarvao: { h: ["ameaca", "atk:ferrao"], p: ["atk:pinca:emboscada"], t: ["atk:duelo:pincas"], k: ["corrida", "abrigar"] },
  ferrunco: { h: ["erguer", "atk:garra"], t: ["erguer"], k: ["erguer", "atk:garra"] },
  folhisco: { h: ["congelar", "farejar", "chamado", "corrida"], t: ["fuga_zigue"] },
  fossario: { h: ["abrigar"], t: ["atk:empurrao:ombro"] },
  frutavil: { h: ["decolar_fuga"], t: ["atk:golpe_asa"] },
  fulgaronte: { h: ["atk:descarga", "atk:mordida:investida", "atk:cauda"], p: ["atk:mordida:investida"], t: ["rugido", "atk:descarga"], k: ["atk:mordida:investida"] },
  garruva: { h: ["rugido", "atk:cauda", "recuo"], p: ["atk:mordida"], t: ["rugido", "atk:mordida:investida"], k: ["ameaca", "atk:mordida"] },
  gelfaro: { h: ["cauteloso", "atk:mordida:investida"], p: ["cauteloso", "atk:bote:mordida"], t: ["chamado", "exibicao"], k: ["recuo"] },
  gravarto: { h: ["ameaca", "atk:mordida:investida", "atk:cauda"], p: ["cauteloso", "arrancar", "atk:mordida"], t: ["ameaca", "atk:cauda:ritual"], k: ["ameaca", "atk:mordida"] },
  lagarto_papagaio: { h: ["atk:gas", "recuo"], p: ["atk:bicada"], t: ["exibicao"], k: ["atk:gas"] },
  lajurim: { h: ["abrigar"], t: ["atk:empurrao:flanco"] },
  lobrapedra: { h: ["curva_esq", "atk:mordida"], p: ["corrida", "atk:mordida:investida"], t: ["rugido", "exibicao"], k: ["ameaca"] },
  mastelio: { h: ["ameaca", "atk:carga:tromba"], t: ["atk:empurrao:testa"], k: ["atk:carga:tromba"] },
  nevisco: { h: ["fuga_saltos"], t: ["atk:empurrao:chifre"] },
  nharuk: { h: ["cauteloso", "ameaca", "atk:bote:garra"], p: ["cauteloso", "atk:bote:mordida"], t: ["rugido", "exibicao"], k: ["ameaca", "atk:garra"] },
  nivelio: { h: ["salto_fuga"] },
  pica_termita: { h: ["decolar_fuga"], t: ["tamborilar", "decolar_fuga"] },
  quedravo: { h: ["atk:mergulho_aereo:garras"], p: ["atk:mergulho_aereo:agarrar"], t: ["exibicao"], k: ["exibicao"] },
  raizauro: { h: ["atk:cauda", "recuo"], t: ["atk:empurrao:flanco"], k: ["atk:cauda"] },
  rambrel: { h: ["fuga_saltos"], t: ["atk:duelo:chifres"] },
  rambrel_chapadas: { h: ["fuga_saltos"], t: ["atk:duelo:chifres"] },
  rocantraz: { h: ["rugido", "atk:carga:cabeca", "atk:garra"], p: ["atk:mordida:investida"], t: ["rugido", "atk:mordida:ritual"], k: ["atk:garra"] },
  serpaduna: { h: ["rugido", "atk:mordida", "constricao"], p: ["atk:mordida", "constricao"], t: ["rugido"], k: ["rugido", "recuo"] },
  serracorion: { h: ["atk:pinca", "atk:ferrao"], p: ["atk:pinca:emboscada"], t: ["atk:duelo:pincas"], k: ["atk:pinca"] },
  sevilho: { h: ["corrida", "abrigar"], t: ["atk:empurrao:ombro"] },
  silvarano: { h: ["corrida", "atk:cauda"], t: ["exibicao"] },
  sirocauro: { h: ["atk:mordida:investida"], p: ["corrida", "atk:mordida"], t: ["rugido", "atk:duelo:cabeca"], k: ["ameaca", "atk:mordida"] },
  talvero: { h: ["corrida", "atk:coice"], t: ["atk:coice:ritual"] },
  tarruco: { h: ["corrida", "atk:carga:presas"], t: ["atk:empurrao:focinho"] },
  torvalho: { h: ["raspar", "atk:carga:chifres"], t: ["atk:empurrao:chifre"], k: ["atk:carga:chifres"] },
  torvardo: { h: ["atk:carga:chifres"], t: ["atk:empurrao:testa"], k: ["atk:carga:chifres"] },
  tufrilo: { h: ["corrida", "abrigar"], t: ["atk:boxe"] },
  tufrino: { h: ["corrida", "decolar_fuga"], t: ["exibicao"] },
  tumbira: { h: ["corrida", "atk:carga:focinho"], t: ["atk:empurrao:focinho"] },
  turvagal: { h: ["ameaca", "atk:carga:massa"], t: ["ameaca", "atk:empurrao:testa"], k: ["atk:carga:massa"] },
  varrisco: { h: ["cauteloso", "finta", "atk:bote:foice"], p: ["cauteloso", "atk:bote:garra"], t: ["rugido", "atk:mordida:ritual"], k: ["corrida"] },
  velsari: { h: ["fuga_saltos"], t: ["atk:empurrao:chifre"] },
  velufim: { h: ["decolar_fuga"], t: ["fuga_zigue"] },
  wyvern_montanha: { h: ["rugido", "atk:mordida:investida", "atk:golpe_asa"], p: ["atk:mergulho_aereo:mordida"], t: ["rugido", "exibicao"], k: ["atk:mordida:investida"] },
};
/** Abrigo usado pela ação "abrigar". */
export const ABRIGO = { arenoceto: "mergulhar", arraia_de_areia: "enterrar", brotarro: "entocar", cascarrumo: "enrolar", casquim: "entocar", caudraco: "entocar", clavascarnio: "enterrar", dunebrio: "enterrar", escarvao: "enterrar", fossario: "enterrar", lajurim: "entalar", sevilho: "entocar", tufrilo: "entocar" };

export function definicao(ctx, nome) {
  if (NUCLEO[nome]) return NUCLEO[nome](ctx);
  if (VOO[nome]) return ctx.voa ? VOO[nome](ctx) : null;
  if (ACOES[nome]) return ACOES[nome](ctx);
  return null;
}
/** Ataque "atk:<tipo>[:<variante>]" → par {acerto, erro} com fases. */
export function definicaoAtaque(ctx, chaveAtk) {
  const [, tipo, variante] = chaveAtk.split(":");
  const A = ATAQUES[tipo]?.(ctx, variante); if (!A) return null;
  const nomeBase = `atk_${tipo}${variante ? "_" + variante : ""}`;
  const mk = erro => {
    const F = A.F;
    const ev = [
      { t: F.sinal[0], tipo: "fase_sinal" }, { t: F.antecipacao[0], tipo: "fase_antecipacao" }, { t: F.janela[0], tipo: "fase_janela" },
      ...(erro ? [{ t: F.contato, tipo: "golpe_vazio", arma: A.arma }] : [{ t: F.contato, tipo: "contato", arma: A.arma, ritual: !!A.ritual }]),
      ...((typeof A.pulsos === "function" ? A.pulsos(erro) : A.pulsos ?? []).map(t => ({ t, tipo: "contato", arma: A.arma, ritual: true, pulso: true }))),
      { t: F.janela[1], tipo: "fase_recuperacao" }, ...(A.voz ? [{ t: F.sinal[0] + 0.1, tipo: "voz", som: A.voz }] : []), ...(A.eventosExtra ?? []),
    ];
    return {
      nome: nomeBase + (erro ? "_erro" : ""), categoria: erro ? "ataque_erro" : "ataque", loop: false, dur: F.dur + (erro ? 0.25 * ctx.esc : 0),
      locom: A.locom, voo: A.voo ? (i, t) => A.voo(i, t, erro) : undefined,
      pose: (p, t, s) => A.pose(p, t, s, erro),
      passos: [...(A.passosFn?.(erro) ?? []), ...(erro ? A.passosErro ?? [] : [])],
      pesSoltos: A.pesSoltos, recolher: A.recolher ? t => A.recolher(t, F, erro) : undefined,
      eventos: ev, fases: F, arma: A.arma, ritual: !!A.ritual, area: !!A.area, semAlcance: A.semAlcance || A.aereo, nota: A.nota,
      bote: A.pesBote ? { arma: A.pesBote } : null,
    };
  };
  return { acerto: mk(false), erro: mk(true) };
}
