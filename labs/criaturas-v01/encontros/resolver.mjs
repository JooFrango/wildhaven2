// Espelho JS de encontros-rs/src/lib.rs (mesma lógica, mesmos nomes), para rodar a matriz e os testes no navegador
// enquanto o crate Rust não pode ser compilado nesta máquina (sem linker MSVC). Regras do wh-core portadas:
// combat::strike (alcance 2,6 m, recarga 1,2 s, dano 3 + força·0,65 + arma, hp ≥ 0) e rng::XorShift32.
export const DT = 1 / 60;

export class XorShift32 { // wh_core::rng::XorShift32
  constructor(seed) { this.state = seed >>> 0; }
  nextF64() { let x = this.state | 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.state = x >>> 0; return this.state / 4294967296; }
}
const distance = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const hunterDamage = (forca, arma) => 3 + forca * 0.65 + arma;
function strike(h, c) { // wh_core::combat::strike
  if (h.cooldown > 0) return "NotReady";
  if (distance(h.x, h.z, c.x, c.z) > 2.6) return "OutOfRange";
  h.cooldown = 1.2; c.hp = Math.max(0, c.hp - hunterDamage(h.forca, h.equipped_attack));
  if (c.hp === 0) { h.kills++; h.haul += c.food; return "Killed"; }
  return "Hit";
}
const ev = (t, tipo, som) => ({ t: Math.round(t * 1000) / 1000, tipo, ...(som ? { som } : {}) });

export function resolver(req) {
  const a = req.ataque, f = a.fases;
  const rng = new XorShift32(Math.max(1, req.semente ?? 0));
  const desvio = (req.ruido ?? 0) > 0 && (req.semente ?? 0) !== 0 ? (rng.nextF64() * 2 - 1) * req.ruido : 0;
  const reacao = { ...req.reacao };
  if (reacao.tipo !== "nada") reacao.t = Math.max(0, reacao.t + desvio);
  let ax = 0, tx = req.distancia, tz = 0;
  const eventos = [];
  const hunter = { x: tx, z: tz, cooldown: 0, forca: 0, equipped_attack: 0, kills: 0, haul: 0 };
  const criatura = { x: ax, z: 0, hp: req.atacante_hp, food: req.atacante_comida ?? 0 };
  const fases = [["fase_sinal", f.sinal[0]], ["fase_antecipacao", f.antecipacao[0]], ["fase_janela", f.janela[0]], ["fase_recuperacao", f.recuperacao[0]]];
  let prox = 0, resultado = null, distContato = null, dano = 0, golpeFeito = false;
  const fim = Math.max(f.dur, f.recuperacao[1]);
  // mesma acumulação de tempo do Rust (t += DT em f64)
  for (let t = 0; t <= fim + 1e-9; t += DT) {
    while (prox < fases.length && fases[prox][1] <= t + 1e-9) { eventos.push(ev(fases[prox][1], fases[prox][0])); prox++; }
    const u = Math.min(1, Math.max(0, (t - f.sinal[1]) / Math.max(1e-6, f.contato - f.sinal[1])));
    ax = (a.investida ?? 0) * u * u * (3 - 2 * u); criatura.x = ax;
    let lateral = 0;
    if ((reacao.tipo === "recuo" || reacao.tipo === "fuga") && t >= reacao.t) tx += reacao.vel * DT;
    else if (reacao.tipo === "esquiva" && t >= reacao.t && t <= reacao.t + reacao.dur) lateral = reacao.desloc * Math.sqrt(Math.max(0, Math.sin(((t - reacao.t) / Math.max(1e-6, reacao.dur)) * Math.PI)));
    else if (reacao.tipo === "golpe" && !golpeFeito && t >= reacao.t) {
      golpeFeito = true; hunter.x = tx; hunter.z = tz; hunter.forca = reacao.forca; hunter.equipped_attack = reacao.arma;
      const r = strike(hunter, criatura);
      if ((r === "Hit" || r === "Killed") && t < f.contato) { eventos.push(ev(t, "interrompido", "impacto_no_atacante")); resultado = "Interrompido"; break; }
    }
    tz = lateral;
    if (distContato === null && t + 1e-9 >= f.contato) {
      const d = distance(ax, 0, tx, tz); distContato = Math.round(d * 1000) / 1000;
      const fugiu = reacao.tipo === "fuga", esquivando = reacao.tipo === "esquiva" && t >= reacao.t && t <= reacao.t + reacao.dur;
      const r = d <= a.alcance ? "Acerto" : esquivando && distance(ax, 0, tx, 0) <= a.alcance ? "Esquiva" : fugiu ? "Fuga" : "Erro";
      if (r === "Acerto") { dano = a.ritual ? 0 : a.dano; eventos.push(ev(f.contato, "contato", `${a.arma}:impacto`)); }
      else eventos.push(ev(f.contato, "golpe_vazio", `${a.arma}:vazio`));
      resultado = r;
    }
  }
  resultado ??= "Erro";
  const interrompido = resultado === "Interrompido";
  return {
    especie: req.especie, contexto: req.contexto, resultado,
    clipe: resultado === "Acerto" || interrompido ? `lab_${a.clipe}` : `lab_${a.clipe}_erro`,
    ...(interrompido ? { clipe_reacao: "lab_golpe_frente" } : {}),
    eventos, dano_no_alvo: dano, atacante_hp: criatura.hp, distancia_contato: interrompido ? null : distContato,
  };
}

export function cenarios(especie, contexto, ataque, hp) {
  const f = ataque.fases, perto = (ataque.alcance + (ataque.investida ?? 0)) * 0.8;
  const base = reacao => ({ especie, contexto, ataque, distancia: perto, atacante_hp: hp, atacante_comida: 0, reacao, semente: 0, ruido: 0 });
  const janelaFuga = Math.max(0.2, f.contato - f.antecipacao[0]), vel = (ataque.alcance * 1.2 + 0.3) / janelaFuga, desloc = ataque.alcance * 1.6 + 0.5;
  const v = [
    [base({ tipo: "nada" }), "Acerto"],
    [base({ tipo: "recuo", t: f.antecipacao[0], vel }), "Erro"],
    [base({ tipo: "esquiva", t: f.contato - 0.15, desloc, dur: 0.4 }), "Esquiva"],
    [base({ tipo: "fuga", t: f.sinal[0], vel: vel * 1.2 }), "Fuga"],
  ];
  if (contexto === "hunter") { const r = base({ tipo: "golpe", t: (f.antecipacao[0] + f.antecipacao[1]) / 2, forca: 4, arma: 6 }); r.distancia = Math.min(r.distancia, 2.4); v.push([r, "Interrompido"]); }
  return v;
}
