# Integração dos encontros com o servidor Rust

Estado: **laboratório**. Nada aqui foi integrado ao servidor da Build Real nem à Alpha jogável.

## O que existe

| Peça | Caminho | Estado verificado |
|---|---|---|
| Crate `wh-encontros-lab` | `labs/criaturas-v01/encontros-rs/` | **Não compilado nesta máquina.** Falta o linker MSVC (`link.exe`) e o Windows SDK; o Rust 1.100 só tem o alvo MSVC. Código e 6 testes (`cargo test`) escritos, não executados. |
| Espelho JS do crate | `encontros/resolver.mjs` | Mesma lógica e nomes; `XorShift32` e `combat::strike` portados do `wh-core`. |
| Matriz de ataques | `encontros/matriz.json` (gerada por `ferramentas/matriz.mjs`) | 60 espécies × 4 contextos = 240 linhas, 116 itens de ataque, 0 pendentes. |
| Teste da matriz | `encontros/testar-matriz.mjs` → `encontros/resultado-matriz.json` | **505/505 cenários passaram** no espelho JS (Acerto 116, Erro 116, Esquiva 116, Fuga 116, Interrompido 41). |
| Cena nos mapas R1 | `cena/` | Usa o mesmo `resolver.mjs` para encontros simultâneos e verifica contato/som por instrumento. |

O `wh-core` (`game/build-real-v04-2/server/crates/wh-core`) é lido por `path` e **não foi editado**. O crate tem `[workspace]` próprio e não entra no workspace do servidor.

## Contrato

Entrada (`Requisicao`): `especie`, `contexto` (`hunter|presa|territorio|carnivoro`), `ataque` (`clipe`, `arma`, `fases {sinal, antecipacao, janela, contato, recuperacao, dur}`, `alcance`, `investida`, `dano`, `ritual`), `distancia`, `atacante_hp`, `reacao` (`nada|recuo|esquiva|fuga|golpe`), `semente`, `ruido`.

Saída (`Saida`): `resultado` (`Acerto|Erro|Esquiva|Interrompido|Fuga`), `clipe` (`lab_<ataque>` ou `lab_<ataque>_erro`), `clipe_reacao` (`lab_golpe_frente` na interrupção), `eventos` (`fase_*`, `contato` com som `<arma>:impacto` **só no Acerto**, `golpe_vazio`, `interrompido`), `dano_no_alvo`, `distancia_contato`.

Regras:

- O tempo das fases vem do clipe (`extras.lab.fases` no GLB), não de constantes do servidor.
- O passo é fixo (`DT = 1/60`), e a mesma semente dá o mesmo resultado.
- Contra o Hunter vale `wh_core::combat::strike`: 2,6 m de alcance e 1,2 s de recarga. Um golpe do Hunter antes do contato interrompe o ataque. Depois da interrupção não há contato, evento nem som do ataque.
- O ritual de território (`ritual: true`) encosta, mas não causa dano.

## Para integrar de verdade (não feito)

1. Instalar o VS Build Tools com a carga C++ (`link.exe` + Windows SDK). Depois rodar `cargo test` e `cargo run -- --matriz ../encontros/matriz.json` em `encontros-rs/`, e conferir com `resultado-matriz.json` do espelho JS.
2. Decidir com o responsável onde as fases entram no servidor, por exemplo um módulo `encounter` ao lado de `combat`. Decidir também se `extras.lab.fases` vira dado de gameplay (JSON por espécie) em vez de vir do GLB.
3. Validar no cliente da Alpha: os clipes `lab_*` tocados pelo `clipe` da saída, e o som de contato disparado pelo evento `contato` do servidor, não pelo marcador local.
