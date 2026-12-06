//! `wh-encontros-lab` — JSON por stdin/stdout.
//! - sem argumentos: lê `[Requisicao]` e escreve `[Saida]`;
//! - `--matriz <matriz.json>`: roda os cenários-padrão de cada espécie × contexto × ataque e escreve o relatório.
use std::io::Read;
use wh_encontros_lab::{cenarios, resolver, Ataque, Contexto, Requisicao};

#[derive(serde::Deserialize)]
struct Item {
    especie: String,
    contexto: Contexto,
    ataque: Ataque,
    hp: f64,
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if let Some(i) = args.iter().position(|a| a == "--matriz") {
        let txt = std::fs::read_to_string(&args[i + 1]).expect("matriz.json");
        let itens: Vec<Item> = serde_json::from_str(&txt).expect("matriz inválida");
        let (mut ok, mut total) = (0, 0);
        let mut linhas = vec![];
        for it in &itens {
            for (req, esperado) in cenarios(&it.especie, it.contexto, &it.ataque, it.hp) {
                let s = resolver(&req);
                total += 1;
                let passou = s.resultado == esperado;
                ok += usize::from(passou);
                linhas.push(serde_json::json!({
                    "especie": s.especie, "contexto": s.contexto, "clipe": it.ataque.clipe, "reacao": req.reacao,
                    "esperado": esperado, "resultado": s.resultado, "passou": passou, "clipeTocado": s.clipe,
                    "clipeReacao": s.clipe_reacao, "eventos": s.eventos, "distanciaContato": s.distancia_contato,
                }));
            }
        }
        println!("{}", serde_json::to_string_pretty(&serde_json::json!({ "cenarios": total, "passaram": ok, "linhas": linhas })).unwrap());
        if ok != total {
            std::process::exit(1);
        }
        return;
    }
    let mut txt = String::new();
    std::io::stdin().read_to_string(&mut txt).unwrap();
    let reqs: Vec<Requisicao> = serde_json::from_str(&txt).expect("[Requisicao] inválido");
    let saidas: Vec<_> = reqs.iter().map(resolver).collect();
    println!("{}", serde_json::to_string_pretty(&saidas).unwrap());
}
