//! Encontros do laboratório de criaturas sobre o `wh-core` da Build Real v04-2 (lido por `path`, sem edição).
//!
//! O `wh-core` só tem `combat::strike` (alcance 2,6 m, recarga 1,2 s) e dano direto. Aqui um ataque de criatura
//! passa por fases com tempos vindos do clipe GLB (`extras.lab.fases`): sinal → antecipação → janela (com o
//! instante de contato) → recuperação. O alvo pode não reagir, recuar, esquivar, golpear (Hunter, pelo
//! `wh_core::combat::strike`) ou fugir. Resultados: Acerto, Erro, Esquiva, Interrompido, Fuga.
//! Regras de som: `contato` (com som de impacto) só existe no Acerto; nada é emitido depois de uma interrupção.
use serde::{Deserialize, Serialize};
use wh_core::combat::{distance, strike, StrikeCreature, StrikeHunter, StrikeOutcome};
use wh_core::rng::XorShift32;

pub const DT: f64 = 1.0 / 60.0;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct Fases {
    pub sinal: (f64, f64),
    pub antecipacao: (f64, f64),
    pub janela: (f64, f64),
    pub contato: f64,
    pub recuperacao: (f64, f64),
    pub dur: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Ataque {
    /// nome do clipe de acerto (`atk_<tipo>[_variante]`); o de erro é o mesmo com `_erro`
    pub clipe: String,
    pub arma: String,
    pub fases: Fases,
    /// alcance (m) medido a partir da posição do atacante no instante do contato
    pub alcance: f64,
    /// avanço do atacante (m) entre o fim do sinal e o contato (investida, bote)
    #[serde(default)]
    pub investida: f64,
    pub dano: f64,
    /// ritual (território): o contato encosta mas não fere
    #[serde(default)]
    pub ritual: bool,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Contexto {
    Hunter,
    Presa,
    Territorio,
    Carnivoro,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(tag = "tipo", rename_all = "snake_case")]
pub enum Reacao {
    Nada,
    /// recua em linha reta a `vel` m/s a partir de `t`
    Recuo { t: f64, vel: f64 },
    /// desvio lateral de `desloc` m, ativo entre `t` e `t + dur`
    Esquiva { t: f64, desloc: f64, dur: f64 },
    /// golpe do Hunter em `t` (regra `wh_core::combat::strike`)
    Golpe { t: f64, forca: f64, arma: f64 },
    /// fuga a `vel` m/s a partir de `t` (sai do encontro)
    Fuga { t: f64, vel: f64 },
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Requisicao {
    pub especie: String,
    pub contexto: Contexto,
    pub ataque: Ataque,
    /// distância inicial entre atacante e alvo (m), ao longo da frente do atacante
    pub distancia: f64,
    pub atacante_hp: f64,
    #[serde(default)]
    pub atacante_comida: f64,
    pub reacao: Reacao,
    /// semente: desvio de tempo de reação ±`ruido` s (0 = determinístico sem ruído)
    #[serde(default)]
    pub semente: u32,
    #[serde(default)]
    pub ruido: f64,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum Resultado {
    Acerto,
    Erro,
    Esquiva,
    Interrompido,
    Fuga,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Evento {
    pub t: f64,
    pub tipo: String,
    /// som associado (o cliente toca pelo kit de áudio); None = silêncio
    #[serde(skip_serializing_if = "Option::is_none")]
    pub som: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Saida {
    pub especie: String,
    pub contexto: Contexto,
    pub resultado: Resultado,
    /// clipe que o cliente deve tocar no atacante a partir do início
    pub clipe: String,
    /// clipe de reação do atacante após uma interrupção (`lab_golpe_frente`)
    #[serde(skip_serializing_if = "Option::is_none")]
    pub clipe_reacao: Option<String>,
    pub eventos: Vec<Evento>,
    pub dano_no_alvo: f64,
    pub atacante_hp: f64,
    /// distância efetiva no instante do contato (None se interrompido antes)
    pub distancia_contato: Option<f64>,
}

fn ev(t: f64, tipo: &str, som: Option<String>) -> Evento {
    Evento { t: (t * 1000.0).round() / 1000.0, tipo: tipo.into(), som }
}

/// Resolve um ataque em passos fixos de `DT`. Determinístico para a mesma requisição.
pub fn resolver(req: &Requisicao) -> Saida {
    let a = &req.ataque;
    let f = a.fases;
    let mut rng = XorShift32::new(req.semente.max(1));
    let desvio = if req.ruido > 0.0 && req.semente != 0 { (rng.next_f64() * 2.0 - 1.0) * req.ruido } else { 0.0 };
    let mut reacao = req.reacao;
    match &mut reacao {
        Reacao::Recuo { t, .. } | Reacao::Esquiva { t, .. } | Reacao::Golpe { t, .. } | Reacao::Fuga { t, .. } => *t = (*t + desvio).max(0.0),
        Reacao::Nada => {}
    }

    // atacante em x=0 avançando ao longo de +x; alvo em (distancia, 0)
    let mut ax = 0.0;
    let (mut tx, mut tz) = (req.distancia, 0.0);
    let mut eventos = vec![];
    let mut hunter = StrikeHunter { x: tx, z: tz, cooldown: 0.0, forca: 0.0, equipped_attack: 0.0, kills: 0, haul: 0.0 };
    let mut criatura = StrikeCreature { x: ax, z: 0.0, hp: req.atacante_hp, food: req.atacante_comida };
    let fases = [("fase_sinal", f.sinal.0), ("fase_antecipacao", f.antecipacao.0), ("fase_janela", f.janela.0), ("fase_recuperacao", f.recuperacao.0)];
    let mut prox_fase = 0;
    let mut resultado = None;
    let mut dist_contato = None;
    let mut dano = 0.0;
    let mut golpe_feito = false;
    let mut t = 0.0;
    let fim = f.dur.max(f.recuperacao.1);
    while t <= fim + 1e-9 {
        while prox_fase < fases.len() && fases[prox_fase].1 <= t + 1e-9 {
            eventos.push(ev(fases[prox_fase].1, fases[prox_fase].0, None));
            prox_fase += 1;
        }
        // investida: o atacante avança do fim do sinal até o contato (suave)
        let u = ((t - f.sinal.1) / (f.contato - f.sinal.1).max(1e-6)).clamp(0.0, 1.0);
        ax = a.investida * u * u * (3.0 - 2.0 * u);
        criatura.x = ax;
        // reação do alvo
        let mut lateral = 0.0;
        match reacao {
            Reacao::Recuo { t: t0, vel } | Reacao::Fuga { t: t0, vel } if t >= t0 => tx += vel * DT,
            Reacao::Esquiva { t: t0, desloc, dur } if t >= t0 && t <= t0 + dur => {
                let s = ((t - t0) / dur.max(1e-6) * std::f64::consts::PI).sin();
                lateral = desloc * s.max(0.0).sqrt();
            }
            Reacao::Golpe { t: t0, forca, arma } if !golpe_feito && t >= t0 => {
                golpe_feito = true;
                hunter.x = tx;
                hunter.z = tz;
                hunter.forca = forca;
                hunter.equipped_attack = arma;
                let r = strike(&mut hunter, &mut criatura);
                // só interrompe se acertar antes do contato (durante sinal/antecipação/início da janela)
                if matches!(r, StrikeOutcome::Hit | StrikeOutcome::Killed) && t < f.contato {
                    eventos.push(ev(t, "interrompido", Some("impacto_no_atacante".into())));
                    resultado = Some(Resultado::Interrompido);
                    break;
                }
            }
            _ => {}
        }
        tz = lateral;
        if dist_contato.is_none() && t + 1e-9 >= f.contato {
            let d = distance(ax, 0.0, tx, tz);
            dist_contato = Some((d * 1000.0).round() / 1000.0);
            let fugiu = matches!(reacao, Reacao::Fuga { .. });
            let esquivando = matches!(reacao, Reacao::Esquiva { t: t0, dur, .. } if t >= t0 && t <= t0 + dur);
            let r = if d <= a.alcance {
                Resultado::Acerto
            } else if esquivando && distance(ax, 0.0, tx, 0.0) <= a.alcance {
                Resultado::Esquiva
            } else if fugiu {
                Resultado::Fuga
            } else {
                Resultado::Erro
            };
            if r == Resultado::Acerto {
                dano = if a.ritual { 0.0 } else { a.dano };
                eventos.push(ev(f.contato, "contato", Some(format!("{}:impacto", a.arma))));
            } else {
                eventos.push(ev(f.contato, "golpe_vazio", Some(format!("{}:vazio", a.arma))));
            }
            resultado = Some(r);
        }
        t += DT;
    }
    let resultado = resultado.unwrap_or(Resultado::Erro);
    let interrompido = resultado == Resultado::Interrompido;
    let clipe = if resultado == Resultado::Acerto || interrompido { format!("lab_{}", a.clipe) } else { format!("lab_{}_erro", a.clipe) };
    Saida {
        especie: req.especie.clone(),
        contexto: req.contexto,
        resultado,
        clipe,
        clipe_reacao: interrompido.then(|| "lab_golpe_frente".to_string()),
        eventos,
        dano_no_alvo: dano,
        atacante_hp: criatura.hp,
        distancia_contato: if interrompido { None } else { dist_contato },
    }
}

/// Cenários-padrão de teste para um ataque: o que cada reação deve produzir.
pub fn cenarios(especie: &str, contexto: Contexto, ataque: &Ataque, hp: f64) -> Vec<(Requisicao, Resultado)> {
    let f = ataque.fases;
    let perto = (ataque.alcance + ataque.investida) * 0.8;
    let base = |reacao: Reacao| Requisicao {
        especie: especie.into(),
        contexto,
        ataque: ataque.clone(),
        distancia: perto,
        atacante_hp: hp,
        atacante_comida: 0.0,
        reacao,
        semente: 0,
        ruido: 0.0,
    };
    // folga para sair do alcance até o contato
    let janela_fuga = (f.contato - f.antecipacao.0).max(0.2);
    let vel = (ataque.alcance * 1.2 + 0.3) / janela_fuga;
    let desloc = ataque.alcance * 1.6 + 0.5;
    let mut v = vec![
        (base(Reacao::Nada), Resultado::Acerto),
        (base(Reacao::Recuo { t: f.antecipacao.0, vel }), Resultado::Erro),
        (base(Reacao::Esquiva { t: f.contato - 0.15, desloc, dur: 0.4 }), Resultado::Esquiva),
        (base(Reacao::Fuga { t: f.sinal.0, vel: vel * 1.2 }), Resultado::Fuga),
    ];
    if contexto == Contexto::Hunter {
        // golpe do Hunter durante a antecipação: precisa estar a ≤ 2,6 m (regra do wh-core)
        let mut r = base(Reacao::Golpe { t: (f.antecipacao.0 + f.antecipacao.1) / 2.0, forca: 4.0, arma: 6.0 });
        r.distancia = r.distancia.min(2.4);
        v.push((r, Resultado::Interrompido));
    }
    v
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mordida() -> Ataque {
        Ataque {
            clipe: "atk_mordida".into(),
            arma: "mordida".into(),
            fases: Fases { sinal: (0.0, 0.5), antecipacao: (0.5, 1.0), janela: (1.0, 1.3), contato: 1.1, recuperacao: (1.3, 2.4), dur: 2.4 },
            alcance: 1.4,
            investida: 0.6,
            dano: 9.0,
            ritual: false,
        }
    }

    #[test]
    fn cenarios_padrao_dao_o_resultado_esperado() {
        for ctx in [Contexto::Hunter, Contexto::Presa, Contexto::Territorio, Contexto::Carnivoro] {
            for (req, esperado) in cenarios("teste", ctx, &mordida(), 30.0) {
                let s = resolver(&req);
                assert_eq!(s.resultado, esperado, "{:?} {:?}", ctx, req.reacao);
            }
        }
    }

    #[test]
    fn contato_com_som_so_no_acerto() {
        for (req, esperado) in cenarios("teste", Contexto::Hunter, &mordida(), 30.0) {
            let s = resolver(&req);
            let contatos = s.eventos.iter().filter(|e| e.tipo == "contato").count();
            assert_eq!(contatos, usize::from(esperado == Resultado::Acerto));
            if esperado == Resultado::Acerto {
                assert!(s.dano_no_alvo > 0.0);
                assert_eq!(s.clipe, "lab_atk_mordida");
            } else if esperado != Resultado::Interrompido {
                assert_eq!(s.clipe, "lab_atk_mordida_erro");
            }
        }
    }

    #[test]
    fn nada_depois_da_interrupcao() {
        let (req, _) = cenarios("teste", Contexto::Hunter, &mordida(), 30.0).into_iter().find(|(_, r)| *r == Resultado::Interrompido).unwrap();
        let s = resolver(&req);
        let ti = s.eventos.iter().find(|e| e.tipo == "interrompido").unwrap().t;
        assert!(s.eventos.iter().all(|e| e.t <= ti), "{:?}", s.eventos);
        assert!(s.eventos.last().unwrap().tipo == "interrompido");
        assert_eq!(s.clipe_reacao.as_deref(), Some("lab_golpe_frente"));
        assert!(s.atacante_hp < 30.0, "o golpe usa a regra de dano do wh-core");
        assert!(s.distancia_contato.is_none());
    }

    #[test]
    fn golpe_fora_do_alcance_do_wh_core_nao_interrompe() {
        let mut a = mordida();
        a.alcance = 3.5;
        let req = Requisicao {
            especie: "teste".into(),
            contexto: Contexto::Hunter,
            ataque: a,
            distancia: 3.0, // > 2,6 m do strike
            atacante_hp: 30.0,
            atacante_comida: 0.0,
            reacao: Reacao::Golpe { t: 0.7, forca: 4.0, arma: 6.0 },
            semente: 0,
            ruido: 0.0,
        };
        assert_eq!(resolver(&req).resultado, Resultado::Acerto);
    }

    #[test]
    fn ritual_encosta_sem_dano() {
        let mut a = mordida();
        a.ritual = true;
        let (req, _) = cenarios("teste", Contexto::Territorio, &a, 30.0).remove(0);
        let s = resolver(&req);
        assert_eq!(s.resultado, Resultado::Acerto);
        assert_eq!(s.dano_no_alvo, 0.0);
    }

    #[test]
    fn mesma_semente_mesmo_resultado() {
        let (mut req, _) = cenarios("teste", Contexto::Hunter, &mordida(), 30.0).remove(2);
        req.semente = 1234;
        req.ruido = 0.12;
        let a = serde_json::to_string(&resolver(&req)).unwrap();
        let b = serde_json::to_string(&resolver(&req)).unwrap();
        assert_eq!(a, b);
        req.semente = 99;
        let c = serde_json::to_string(&resolver(&req)).unwrap();
        assert_ne!(a, c, "semente diferente muda o tempo de reação");
    }
}
