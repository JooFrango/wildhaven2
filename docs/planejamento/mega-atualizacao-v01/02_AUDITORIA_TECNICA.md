# 02 — Auditoria técnica

Estado real dos sistemas do Wildhaven em **2026-12-06**. Legenda de evidência: `00_LEIA_PRIMEIRO.md` §3. Caminhos relativos à raiz do repositório `JooFrango/wildhaven2`.

> **Regra de leitura:** "existe documento" ≠ "existe código" ≠ "código passa nos testes" ≠ "está na Build Real". Esta auditoria separa os quatro.

---

## 1. Método

| item | detalhe |
|---|---|
| Repositório | `JooFrango/wildhaven2` clonado; `git fetch` de todas as branches remotas; PRs listados pela API do GitHub. |
| Inacessíveis | `carioca1111/wildhaven-new` e `carioca1111/wildhaven` (a anexação foi recusada por falta de acesso). Sem invenção: só o que foi migrado. |
| Árvore de trabalho auditada | `feat/luta-piloto-v01` @ `f7bb54d` (ponta da linhagem; contém Build Real V04.2.1 + laboratórios de áudio, criaturas e luta) e `main` @ `d80c8b0` para o que só existe nela (`New Word/`). |
| Ambiente | Linux, Node 22.23.5, cargo 1.97 (Rust), Python 3.13. Sem GPU, sem Windows. |
| Execuções | Testes Rust da Build Real, crate de encontros (testes + matriz), testes dos laboratórios de IA, Hunters, hunters-codex, áudio e biologia. Contagem de triângulos a partir de `docs/migracao/auditoria-glb.json` e dos manifestos `lab-v01`. |
| Não executado | Cliente no navegador com GPU, servidor com PostgreSQL, testes longos (8 h/24 h), escuta de sons. |

### 1.1 Resultados de testes executados nesta auditoria [FATO-V]

| alvo | comando | resultado |
|---|---|---|
| Build Real `wh-core` (V04.2.1) | `cargo test -p wh-core --release` em `game/build-real-v04-2/server` | **23/23** (11 unitários, `contract_v1` 1, `gameplay_rules` 7, `parity_alpha01` 4) |
| Crate de encontros | `cargo test` em `labs/criaturas-v01/encontros-rs` | **6/6** (primeira compilação registrada; o README dizia "não compilado") |
| Matriz de encontros (Rust) | `cargo run -- --matriz ../encontros/matriz.json` | **505/505**; Acerto 116, Erro 116, Esquiva 116, Fuga 116, Interrompido 41 — **idêntico** ao espelho JS (`encontros/resultado-matriz.json`) |
| Laboratório de IA | `node --test test/*.test.mjs` em `labs/ia-criaturas` | **193/195**. Falha 1: `catalogo-criaturas.mjs:46` (`(m.animated_clips ?? ...).map is not a function`: um manifesto novo tem campo de clipes que não é lista). Falha 2: `varrisco-v03-asset.test.mjs` morto por SIGKILL após 19,5 s (ambiente; inconclusivo). |
| Laboratório de Hunters | `node --test test/*.test.mjs` em `labs/hunters` | **127/127** |
| hunters-codex | `node test/scenarios.test.mjs` em `labs/hunters-codex` | **24/24** (obs.: `node --test test/` com diretório falha por forma de invocação; `npm test` usa o glob correto) |
| Laboratório de áudio | `node --test test/*.test.mjs` em `labs/audio-criaturas` | **9/9** |
| Biologia (criaturas-v01) | `node --test labs/criaturas-v01/test/biologia.test.mjs` (da raiz) | **0/1**: `arumbar.habitat fonte inexistente` (o dossiê cita uma fonte que não existe na árvore). Rodado de dentro da pasta, falha por caminho relativo. |

## 2. Repositórios, branches e linhagem

```
main (d80c8b0) ─┬─ ... ─ feat/build-real-jogavel-v01 (PR #8, rascunho) ─ preview v02 ─ feat/build-real-v04-mundo-completo (a2b11e7)
                │        ─ V04.1 (c79e071) ─ V04.2 (ed4997d; doc da5b124)
                │              └─ fix/v04-2-1-critical-stability (27d3f12, PR #10 rascunho)
                │                    └─ feat/audio-criaturas-lab-v01 (270b181, PR #12)
                │                          └─ feat/criaturas-completo-v01 (681f7e5, PR #13)
                │                                └─ feat/luta-piloto-v01 (f7bb54d, PR #14)  ← ponta
                ├─ ccr-34ad9db8-fk6cxc (3847afc)      rugido do Varrisco v01
                ├─ feat/hunter-customization-v01 (3e659f3)  229 GLBs
                ├─ claude/wildhaven-hunters-arsenal-kbhn36 (bce63de, PR #11)  plano do arsenal
                └─ feat/fauna-* e *-review (PRs #2–#7)  fauna com orçamento de triângulos, em revisão
```

- **Nenhum PR está mesclado** (14 abertos; #1–#10 em rascunho) [FATO-V].
- `feat/luta-piloto-v01` está 102 commits à frente da `main` e 5 atrás (novo continente em LFS, render do Hunter V05, reposição de terrenos) [FATO-V].
- O código de `game/build-real-v04-2` é **idêntico** em `27d3f12` e `f7bb54d` [FATO-V]. A V04.2.1 altera 9 arquivos sobre `ed4997d` (pré-aquecimento do spawn e do anel de água, restauração de WebGL, janelas de pico) [FATO-V].
- A migração dos repositórios `carioca1111` (122 branches cada) está documentada em `docs/MIGRACAO-BUILD-REAL.md` e `docs/migracao/RELATORIO-MIGRACAO.md` [FATO-D].

## 3. Tabela-mestra de classificação

Classes: **A** implementada e validada na Build Real · **B** implementada parcialmente · **C** funcional apenas em laboratório · **D** protótipo experimental · **E** documentada, não implementada · **F** inexistente · **G** obsoleta ou incompatível · **H** não verificável por falta de acesso.

"Validada" (A) significa: presente no código da V04.2/V04.2.1 e coberta por teste automatizado que passa ou por relatório de execução da Build Real. **Não** significa aprovação de jogabilidade pelo responsável, que não foi verificada.

| # | sistema | classe | onde |
|---|---|---|---|
| 1 | Laço de simulação autoritativo (passo 0,2 s, thread dedicada, orçamento) | A | `server/crates/wh-core/src/sim.rs`, `wh-server/src/main.rs` |
| 2 | Snapshot `wildhaven.snapshot.v1` com diferenças e taxas por modo | A | `wh-core/src/wire.rs`, `wh-server/src/main.rs` |
| 3 | Persistência (PostgreSQL, JSON `wildhaven.world-state.v1`) | **B** | `wh-server/src/persist.rs`; **criaturas e tempo simulado não persistem** |
| 4 | Relógio universal (dia 2 h, noite 40 min) | A | `wh-core/src/clock.rs` |
| 5 | Clima dinâmico (272 nós, frentes, efeitos sensoriais) | **B** | `wh-core/src/climate.rs`; por instância e no tempo simulado, contrariando a decisão de clima universal |
| 6 | Terreno WHP1 com *streaming* por Hunter e LRU | A | `wh-core/src/terrain.rs`, `whp.rs` |
| 7 | Navegação A* com orçamento por passo | A | `wh-core/src/nav.rs`, `creature.rs` |
| 8 | Meios de locomoção (voo, subsolo em areia) | B | `wh-core/src/meio.rs` (porte simplificado do laboratório) |
| 9 | IA de criaturas (cascata de prioridades + necessidades) | B | `wh-core/src/creature.rs` |
| 10 | Percepção de criaturas (visão, audição, olfato com vento, ponto cego, linha de visada) | B | `creature.rs:152` `detects` |
| 11 | Níveis de relevância (450/1.500/4.500 m) | B | `creature.rs`, `game.rs`; congela além de 4.500 m |
| 12 | Grade espacial `FlatGrid` (células de 128 m) | A | `game.rs:263-300` |
| 13 | *Spawn* por proximidade dos atores | A (como mecanismo) / **G** (como modelo de ecossistema) | `game.rs:687` |
| 14 | Predação simples, carcaça e consumo | B | `game.rs:600-660` |
| 15 | Território (encarar) e coesão de bando | B | `creature.rs` `decide_needs` |
| 16 | Combate Hunter × criatura | B | `wh-core/src/combat.rs` ("primeira fatia portada"), `game.rs:923,986` |
| 17 | Hunters autônomos (atividades, rastreio, aproximação, armadilha + grito) | A | `wh-core/src/hunter.rs`, `game.rs:1096` |
| 18 | Rastros (pegadas, água e chuva apagam) | A | `wh-core/src/tracks.rs` |
| 19 | Armadilhas | A | `game.rs:1060` |
| 20 | Resgate e morte permanente | A | `game.rs:1487,1759,1820`; teste `dodge_level_5_waits_three_seconds_and_death_is_permanent_after_save` |
| 21 | Bestiário e conhecimento | A | `wh-core/src/bestiary.rs` |
| 22 | Eventos | **B** | `game.rs:339`; `kind` é texto livre, sem estrutura |
| 23 | Cliente 3D: LODs por distância, animação por distância, culling de frustum e de oclusão por relevo | A (sem FPS de GPU medido) | `client/src/actors.ts`, `visual.ts:316` |
| 24 | Modo Econômico | A | `client/src/economic.ts`; doc `build real/10-modo-economico-pixel-art.md` |
| 25 | Áudio no cliente da Build Real | **F** | nenhum `AudioContext` no cliente |
| 26 | Ciclo de vida (idade, gestação/ovos, nascimento, dispersão, senescência, mortalidade) | C | `labs/ia-criaturas/src/eco/vida.js` |
| 27 | Saúde por região (sangramento, fratura, dor, atordoamento, infecção, mobilidade) | C | `labs/ia-criaturas/src/eco/saude.js` |
| 28 | Doenças e contágio | C | `saude.js` `contagio`, `config/eco/doencas` |
| 29 | Veneno | D | `eco/veneno.js` ("V7, experimental") |
| 30 | Carcaça com decomposição e consumo por insetos | D | `eco/carcaca.js` ("V7, experimental") |
| 31 | Cupinzeiros | D | `eco/cupins.js` |
| 32 | Níveis N1/N2/N3 com livro-razão | C (com 3 defeitos) | `eco/niveis.js` |
| 33 | Grupos sociais (líder por dominância, sentinela, reagrupamento) | C | `eco/social.js` |
| 34 | Relações individuais (família, parceiros, rivais, atos sociais) | C | `eco/relacoes.js` |
| 35 | Migração de grupos por qualidade de recurso | C | `eco/mundo.js:598` |
| 36 | Política tática compartilhada (só observáveis) | C | `eco/tatica.js` |
| 37 | Vibrações do substrato | C | `eco/vibracoes.js` |
| 38 | Termorrecepção, camuflagem ativa, engolir inteiro, serpente | D | `eco/termo.js`, `camuflagem.js`, `engolir.js`, `serpente.js` |
| 39 | Combate do laboratório de IA (cápsulas, regiões) | C | `eco/combate.js` |
| 40 | Laboratório de Hunters: PvP com aparo entre lâminas, hitstop, inercialização, IK de contato dos pés, rig v13 | C | `labs/hunters` |
| 41 | hunters-codex (Hunter × Hunter e × Varrisco, bloqueio, esquiva, fadiga, rendição) | C | `labs/hunters-codex` |
| 42 | Laboratório de áudio (motor WebAudio + marcadores) | C | `labs/audio-criaturas` |
| 43 | Sons das 60 espécies (extensão do kit) | C | `labs/criaturas-v01/som` |
| 44 | Rugido do Varrisco v01 (master 48 kHz) | D (asset; aprovação pendente) | `assets/audio/creatures/varrisco/v01` @ `ccr-34ad9db8-fk6cxc` |
| 45 | Encontros por fases (JS e Rust) | C | `labs/criaturas-v01/encontros`, `encontros-rs` |
| 46 | Piloto de luta arumbar × sirocauro | D | `labs/criaturas-v01/cena/luta.js` |
| 47 | Movimento (repertório, passada, síntese de clipes) | C | `labs/criaturas-v01/movimento` |
| 48 | Dossiê de biologia (60 espécies) | C/E (67 % "proposto"; teste falha) | `labs/criaturas-v01/biologia` |
| 49 | Caça cooperativa, hierarquia de matilha, defesa de filhotes | E/F | só conceitos parciais em `social.js`/`relacoes.js`; sem implementação de caça cooperativa |
| 50 | IK de patas em tempo de execução para criaturas | F | inexistente (piloto de luta registra como próximo passo) |
| 51 | *Root motion* nos GLBs de criaturas | F (maioria) | `labs/ia-criaturas/docs/PENDENCIAS-IA-FUTURAS.md` |
| 52 | Montaria (subir nas costas da criatura), laço | F | nada encontrado em código |
| 53 | PvP entre contas | F | uma instância = um jogador |
| 54 | Multi-instância (*shard*) para 1.000 jogadores | E | `build real/integracao/RELATORIO-OTIMIZACAO-V04.2.md` §2.4 |
| 55 | Áudio com oclusão e reverberação | F | nem o laboratório tem |
| 56 | Clima no novo continente / Provedor de Mundo | F | clima recebe lista de tiles do mapa atual |
| 57 | `labs/combate-tatico` | **H/F** | citado pelos READMEs do `labs/hunters-codex`, mas a pasta **não existe** nesta árvore; provavelmente ficou em `carioca1111/wildhaven-new` (PR #22 de lá) |

## 4. Auditoria por sistema

Formato: **Onde** (repo/branch/caminhos/versão/commit) · **Arquitetura** · **Dependências** · **Funciona de verdade** · **Problemas** · **Testes** · **Reaproveitamento** · **Para integrar**.

### 4.1 Núcleo da Build Real (servidor)

- **Onde:** `wildhaven2`, `fix/v04-2-1-critical-stability` @ `27d3f12` (= ponta `f7bb54d`); `game/build-real-v04-2/server/` (workspace Rust: `wh-core`, `wh-server`, `wh-sim-check`). V04.2 com portátil Windows publicado (SHA `f505640d…f2d8`, commit `ed4997d`) [FATO-D].
- **Arquitetura:** `wh-core` (5.533 linhas: `game.rs` 2.011, `creature.rs` 613, `terrain.rs` 425, `data.rs` 360, `climate.rs` 356 …) [FATO-V]. `World::step` em passo fixo `STEP_SECONDS = 0,2` numa thread `wh-sim`, com limite de dívida e diagnóstico de atraso (`wh-server/src/main.rs`). `axum` + WebSocket + `tokio`; publicação por cliente conforme modo (3D a cada passo, Econômico 400 ms, segundo plano 5 s). Persistência `tokio-postgres`, salva a cada 10 s ou sob demanda.
- **Ordem do passo** (`game.rs:538`): `spawn_near_actors` → visões → clima → grade espacial → criaturas por nível → resolução de ataques de presa → remoção de carcaças vencidas → ataques de criaturas → armadilhas → Hunters → carroças → percepção (a cada 5 passos) → resgate → mortes → expedições.
- **Dependências:** dados `data/gameplay-provisorio-v04.json`; pacotes físicos WHP1; GLB do Hunter `labs/hunters/assets/hunter-pve-v01/hunter_pve_v01.glb` (`config.rs`).
- **Funciona:** simulação determinística por semente (`XorShift32` salvo no estado); `wh-sim-check demo` com *digest* `ca74bf9f89216c13` [FATO-D].
- **Problemas:**
  1. **Tempo simulado reinicia em 0 ao carregar** (`sim.rs:53`: `tick: 0, sim_time_s: 0.0`; `main.rs:165-178` restaura o `GameState` mas cria o `World` com tempo zero). Campos em segundos simulados persistidos (`downed_since_s`, `busy_until_s`, `climate.next_front_s`, `hunt_started_s`) ficam no futuro ou no passado errado [FATO-L, não reproduzido].
  2. **Sem congelamento explícito:** o "congelar" é o processo parado; não há estado "pausado" nem teste [FATO-L].
  3. Picos de 105–160 ms (até 454 ms) na geração de criaturas por leituras síncronas de chunks [FATO-D]; V04.2.1 tenta pré-aquecer, sem validação registrada.
- **Testes:** 23/23 [FATO-V]; `wh-sim-check` com cenários (`demo`, `exploracao-longa`).
- **Reaproveitamento:** total. É a base.
- **Para integrar:** persistir tempo e criaturas (V01), eventos estruturados (V01), módulos novos ao lado dos atuais.

### 4.2 IA de criaturas na Build Real

- **Onde:** `wh-core/src/creature.rs` (`step_creature` :242, `decide_needs` :442, `detects` :152).
- **Arquitetura:** cascata de prioridades escrita à mão (uma FSM implícita): ameaça percebida → fugir (presa) ou perseguir/atacar (predador) → atração por grito de Hunter → `decide_needs`: descansar; sede (busca em anel de água 150/300 m); fome (carniça primeiro, depois presa até 1,5× a própria massa); encarar em território; coesão de bando (segue o membro de menor id); vagar. Estado em `Cow<str>`, clipe por estado.
- **Níveis de relevância:** perto ≤ 450 m todo passo; médio ≤ 1.500 m a cada 3; longe ≤ 4.500 m a cada 15 (só necessidades, sem rota detalhada); além disso **congelado**. A* limitado a 14 por passo [FATO-L, `relevancia` nos dados].
- **Necessidades:** fome cheia 2.400 s, sede 1.500 s, energia 3.600 s, carcaça 1.500 s (todos provisórios) [FATO-L].
- **Funciona:** teste `hungry_predator_kills_prey_leaving_carcass_v02`; voo e subsolo testados [FATO-V].
- **Problemas:** sem memória, sem saúde por região, sem idade/sexo/reprodução, sem temperamento, bando sem liderança real, sem disputa por carcaça, sem desistência de caça calibrada; limiar fixo (oscilação possível entre necessidades próximas do limiar) [FATO-L].
- **Reaproveitamento:** a estrutura de passo, os níveis, o orçamento de A*, a percepção e os meios são mantidos; a decisão evolui (ver `03` §4).

### 4.3 Percepção na Build Real

- **Onde:** `creature.rs:152` `detects`.
- **Funciona:** audição se o Hunter se move e não está agachado; olfato a favor do vento (componente > 0,6); visão diferente para alvo parado ou em movimento, com redução por agachar; ponto cego traseiro; probabilidade por segundo; linha de visada amostrada a cada 4 m; fatores de clima (`Effects`: visão, audição, olfato, locomoção, apagar rastros) [FATO-L].
- **Problemas:** só percebe **Hunters** (`HunterView`); criaturas percebem outras criaturas por proximidade nas regras de predação, não por um sistema sensorial comum. Não há estímulo sonoro de criatura para criatura (rugido, alarme). Vibração só no meio "areia".
- **Para integrar:** barramento de estímulos (V06) que trata Hunter e criatura igualmente.

### 4.4 População e *spawn*

- **Onde:** `game.rs:687` `spawn_near_actors`.
- **Arquitetura:** quando um ator (Hunter, carroça) se aproxima, cada hex próximo vira um `SpawnJob`; 40 candidatos por grupo; espaçamento de territórios de predadores; presas perto de água (anel 150/300 m). Distribuição por classe de bioma (`data/biomas-v04.json`).
- **Problemas:** é **respawn artificial por proximidade**: a população não existe fora da presença dos atores, não é persistida (`game.rs:126-127`: `#[serde(skip)] pub creatures`), e um reinício recria tudo. Picos de tempo na geração [FATO-D].
- **Classificação:** mecanismo funcional (A), mas **incompatível** com o objetivo de ecossistema contínuo (G).

### 4.5 Predação, carcaça e consumo

- **Onde:** `game.rs:600-660`.
- **Funciona:** predador faminto ataca presa até 1,5× sua massa; a presa morta vira carcaça (`carcass_since_s = Some(now)`, `game.rs:635`); carcaças são removidas após `carcacaDuracaoS` (`game.rs:657`).
- **Defeito:** **abate por Hunter não vira carcaça** (`game.rs:1018-1024`: `alive = false`, `looted = true`, sem `carcass_since_s`). Como o filtro de remoção usa `unwrap_or(true)`, a criatura morta **nunca é removida** e **não é comida** por necrófagos [FATO-L].
- **Faltam:** decomposição, insetos, disputa por carcaça, consequências ecológicas da caçada.

### 4.6 Combate na Build Real

- **Onde:** `wh-core/src/combat.rs` (59 linhas), `game.rs:923` `resolve_creature_attack`, `game.rs:986` `hunter_strike`.
- **Funciona:** porte da regra da Alpha com teste de paridade: dano do Hunter `3 + força × 0,65 + ataque da arma`; alcance 2,6 m; recarga 1,2 s. Ataque da criatura: chance de Desvio `0,05 × nível` (teto 0,95); HP; derrubada → resgate. Armas provisórias: espada, lança, espadão [FATO-L].
- **Problemas:** golpe decidido por **distância**, não por contato; sem fases visíveis, sem regiões do corpo, sem ferimentos, sem bloqueio/aparo; o próprio arquivo diz "não é o sistema de combate da Build Real; é a primeira fatia portada".
- **Reaproveitamento:** a interface `strike` e a paridade com a Alpha servem de regressão até V10 substituí-las (com *flag*).

### 4.7 Hunters

- **Onde:** `wh-core/src/hunter.rs` (223 linhas), `game.rs:889` `maybe_engage`, `:1096` `step_hunter`, `:1487` `step_rescuer`, `:1759` `check_rescue`, `:1820` `check_deaths`.
- **Funciona:** atividades `NaVila, Patrulhando, Embarcado, Conduzindo, Viajando, Procurando, Rastreando, Aproximando, ArmandoArmadilha, Aguardando, Combatendo, Caido, Morto, Carregado, RetornandoAoAcampamento…`; habilidades 1–20 com prática; armadilha + grito decidido por conhecimento e habilidade (`game.rs:900`); resgate com socorrista que pode cair; morte permanente persistida [FATO-L, FATO-V pelos testes].
- **Problemas:** decisão tática de combate mínima (aproxima e golpeia); sem escolha de alvo por risco, sem recuo tático, sem cobertura entre aliados.

### 4.8 Clima e relógio

- **Onde:** `wh-core/src/clock.rs` (114 linhas), `climate.rs` (356 linhas).
- **Relógio:** dia 7.200 s + noite 2.400 s derivados de época e relógio de parede; "contas offline não congelam o céu" [FATO-L].
- **Clima:** porte do `labs/ia-criaturas/src/eco/clima.js`; campo de nós (um por tile), frentes com vento dominante e sombra de chuva, tipos por temperatura × precipitação × vento × bioma, megatempestades, lua, auroras; interpolação pelos 3 nós mais próximos (sem fronteira hexagonal); `Effects` por posição [FATO-L].
- **Problemas:** (1) atualizado com `ctx.now = sim_time_s` e guardado no estado da instância: **não é universal** (contraria a decisão do diretor); (2) os nós vêm da lista de tiles do mapa atual (`climate_tiles`, `game.rs:2009`): a fonte é trocável, mas hoje está presa ao mapa de hexágonos.
- **Reaproveitamento:** alto. O algoritmo por nós e a interpolação já são independentes da geometria; basta alimentar com uma grade regular do Provedor de Mundo (V12).

### 4.9 Terreno, navegação e meios

- **Onde:** `terrain.rs` (WHP1, LRU, janela por Hunter, pré-carga em thread), `nav.rs`, `mover.rs`, `portals.rs`, `meio.rs`.
- **Célula WHP1:** altura, água opcional, bloqueado, cobertura (`whp.rs:27`) [FATO-L].
- **Meios:** voo (decola por distância, cruzeiro acima do relevo, linha reta, pouso em célula caminhável); subsolo em areia (submerso, percebe por vibração, emerge para atacar) [FATO-L, testes V04 passam].
- **Faltam:** água como meio (natação), cavernas como abrigo, custo de terreno por superfície.

### 4.10 Cliente da Build Real

- **Onde:** `game/build-real-v04-2/client/src/` (4.440 linhas TypeScript; Three.js; Vite).
- **Funciona:** `actors.ts` cria um `SkinnedMesh` + `AnimationMixer` por criatura; LODs reais por espécie com troca a 28 m e 75 m (histerese de 15 %); pré-carga preditiva; mixers distantes atualizam com menos frequência; frustum culling; oclusão por relevo com fila e orçamento de raios (`visual.ts:316`); pegadas e sombras por `InstancedMesh`; `weatherfx.ts` para chuva/neve/areia [FATO-L].
- **Problemas:** **nenhum áudio**; nenhum FPS de GPU medido; GLBs com muitas malhas por modelo (ex.: Arbélio v01 com 17 malhas) multiplicam *draw calls*; sem IK; sem sincronização de fases de ataque.

### 4.11 Laboratório de IA de criaturas (núcleo `eco`)

- **Onde:** `labs/ia-criaturas` (presente na `main` e na ponta). Checkpoint **IA Base V1**: origem `carioca1111/wildhaven-new`, branch `release/laboratorio-ia-base-v1`, commit `d179794` (base `126d629`); 18 fichas, 25 cenários, *fingerprint* `94df59e1` [FATO-D, `IA-BASE-V1-CHECKPOINT.md`].
- **Arquitetura:** JS determinístico (matemática própria, sem `Math.sin`); a **ficha da espécie é o contrato**; blocos de capacidade por espécie (`capacidades.js`); `decidir()` (`cerebro.js`, 760 linhas) devolve uma **intenção** `{estado, codigo, motivo, alvo, destino, ritmo, acao, olharPara}` e despacha para conflito, dunas, voo, fuga, herbívoro ou carnívoro. 38 módulos `eco`, 6.449 linhas [FATO-V].
- **Módulos-chave:** `niveis.js` (N1/N2/N3, livro-razão com RNG por chave `derivarSemente`, `integrarNecessidades` por carimbo de tempo); `vida.js` (`processarDia`: idade, crescimento, gestação/ovos, nascimento, dispersão, senescência, mortalidade juvenil, morte por fome/sede, fertilidade limitada por densidade local); `saude.js` (regiões `REGIOES`, `ferir`, sangramento, fratura, dano muscular, dor, atordoamento, infecção, `fatorMobilidade`, contágio); `social.js`, `relacoes.js`, `carcaca.js`, `veneno.js`, `vibracoes.js`, `tatica.js`, `invariantes.js`, `persistencia.js`.
- **Desempenho medido pelo laboratório:** savana p50 1,8–2,4 ms com 23 animais; limite da grade ~2.400 animais em tempo real (benchmark hex 5 km) [FATO-D].
- **Defeitos conhecidos (não portar):** `sairDoNivel1` encerra conflitos e perseguições como `fora_de_foco` (`niveis.js:53,57`) — sair de foco **não** pode encerrar luta; `encontroN2` filtra `p.nivel !== 3` (`niveis.js:147`) e pode resolver presas que estão em N1; o passo de N3 zera sangramento (`niveis.js:242`) — **cura indevida** [FATO-L; os três estão também listados em `build real/14`].
- **Pendências do próprio laboratório:** colisão de serpente, asas de voadores, custo A* subterrâneo, *root motion* ausente, camuflagem contra grupos, sem cenário dedicado de reprodução, sem integração com a Alpha (`docs/PENDENCIAS-IA-FUTURAS.md`) [FATO-D].
- **Testes:** 193/195 (ver §1.1).
- **Reaproveitamento:** **porte para Rust** de `niveis`, `vida`, `saude`, `social`, `relacoes`, `carcaca`, `vibracoes`, `tatica`; o JS vira **oráculo** de paridade.

### 4.12 Laboratório de Hunters (`labs/hunters`)

- **Arquitetura:** o Hunter é uma "espécie" do núcleo `eco` (`config/hunter.json`), com regiões humanas (tórax, abdômen, braços), `nivelFixo`, modos treino/letal; 4 alterações aditivas no núcleo; *fingerprint* do núcleo preservada (`94df59e1`) [FATO-D].
- **PvP com aparo entre lâminas** (`docs/PVP-APARO-LAMINA.md`): contato segmento × segmento entre lâminas, *hitstop* de 0,10 s, *slot* de ataque (iniciativa) [FATO-D].
- **Runtime E3** (`docs/RUNTIME-E3.md`): inercialização (λ 30/s, 0,20 s), IK por `footContacts`, correção do osso Neck [FATO-D].
- **PvE** (`docs/PLANO-EVOLUCAO-PVE.md`, D1–D5 aprovadas em 2026-11-19 [FATO-D]): diagnóstico A–G (IK de marionete, clipe único com salto, malha do Varrisco, Varrisco tímido porque a caçada é tratada como "território" 82 % do tempo); propostas: rig v13 no Blender, grafo de execução, 23 clipes P0, Varrisco v06, máquina `modoCacada`. `docs/PVE2-E7-LAB.md`: 12 clipes do rig v13 ligados atrás de `pve1=1&pve2=1`.
- **Testes:** 127/127 [FATO-V].
- **Reaproveitamento:** aparo, *hitstop*, *slot* de iniciativa, inercialização e IK de contato são reaproveitáveis (V07, V10, V13).

### 4.13 hunters-codex (`labs/hunters-codex`)

- **Arquitetura:** simulação local a 50 ms (`DT = .05`) reusando o núcleo `eco` (`mundo`, `persistencia`, `saude`, `veneno`, `tatica`, `combate`); Hunter v02 (1.000 tri, 19 ossos); recorte 100 × 100 m do hex 52; navegação em grade de 50 cm; duelo, Hunter × Varrisco, equipes, todos contra todos [FATO-L].
- **Funciona:** alcance/direção de arma, preparo/recuperação, energia, bloqueio frontal, escudo, esquiva com deslocamento, atordoamento, ferimentos localizados, veneno, rendição, retirada por fadiga, paridade Node × Chromium [FATO-D]; **24/24 testes** [FATO-V] cobrindo "trocar câmera não muda eventos", "remoto e retorno preservam golpe pendente e ferimentos", "persistência retoma no meio do conflito sem recalcular impactos".
- **Problemas:** README cita `labs/combate-tatico`, ausente; sem servidor; números experimentais.
- **Reaproveitamento:** os **testes** são especificações valiosas para V04, V10 e V13 (reescrever os cenários em Rust).

### 4.14 Laboratório de áudio (`labs/audio-criaturas`, PR #12, `270b181`)

- **Arquitetura:** `src/audio.js` (`MotorAudio`): WebAudio, `PannerNode` *equalpower*, distância inversa; **24 vozes no total, 8 por espécie, 4 de passos por espécie**; roubo de voz por prioridade; carga por proximidade (raio 160 m) com contagem de referências. `src/marcadores.js`: marcadores derivados da análise dos GLBs, disparados por intervalo semiaberto (`cruzados`, `Rastreador`) [FATO-L].
- **Kit:** 301 WAV, PCM 16 bits mono 22,05 kHz, 8,3 MB, CC0, síntese procedural original; 38 espécies, 715 clipes, 1.183 marcadores; grupos de distância (passo 1,5→25 m, rugido 12→350 m…) e níveis RMS por categoria [FATO-D].
- **Extensão** `labs/criaturas-v01/som`: versão `kit-audio-criaturas-v01+lab-criaturas-v01`, 60 espécies, 308 arquivos, 11 MB [FATO-V].
- **Faltam:** oclusão, reverberação/ambiente, emissão para a IA (é só cosmético), integração no cliente. **Nenhum som foi ouvido nesta auditoria.**
- **Testes:** 9/9 [FATO-V].
- **Reaproveitamento:** motor e marcadores quase diretos no cliente (V08); grupos de distância viram parâmetros dos estímulos lógicos (V06).

### 4.15 Rugido do Varrisco v01

- **Onde:** `ccr-34ad9db8-fk6cxc` @ `3847afc`; `assets/audio/creatures/varrisco/v01/` (WAV master 48 kHz, OGG, gerador `gerar_rugido_v01.py`, validador, manifesto); convenção `assets/audio/creatures/<espécie>/vNN/` em `assets/audio/README.md` [FATO-L].
- **Estado:** sincronizado ao clipe `roar`; aprovação artística pendente; não integrado.
- **Problema:** pipeline diferente do kit (48 kHz master vs 22,05 kHz). Reconciliação na V08.

### 4.16 Laboratório de criaturas v01 (`labs/criaturas-v01`, PR #13 `681f7e5`)

- **Encontros:** contrato `Requisicao`/`Saida` (ver `04` §8); fases do clipe `extras.lab.fases`; `DT = 1/60`; matriz 60 espécies × 4 contextos, 116 ataques; 505/505 em JS e em Rust [FATO-V].
- **Movimento:** `movimento/repertorio.mjs` (864 linhas), executor, passada, rig, síntese.
- **Biologia:** 660 campos, 442 "proposto" (67 %); teste falha [FATO-V].
- **Desempenho medido** (`desempenho/RELATORIO.md`): Intel Iris Xe real, Chrome 158 sem cabeça: 24–60 criaturas + 4–8 encontros a ~57–60 fps; fusão de malhas reduz a savana de 1.007 para 52 *draw calls* [FATO-D].
- **Mapas:** lê R1 de caminho local do responsável (`manifest/mapas.json`) [DESCONHECIDO aqui].
- **Rigs `lab-v01`:** 66 manifestos (ex.: Varrisco 3.044 tri, 22 ossos, 85 clipes, 30 novos; estado: validação técnica "com ressalvas", aprovação pendente, não integrado) [FATO-V].

### 4.17 Piloto de luta (`labs/criaturas-v01/cena/luta.js`, PR #14 `f7bb54d`)

- **Par:** arumbar (carga, 3,5 t) × sirocauro (flanco, 2,4 t), savana. Não deve ser multiplicado pelo catálogo antes da aprovação do responsável [FATO-D].
- **Funciona:**
  - decisão por folga entre corpos e ângulos; fôlego por clipe (ataques custam 0,10–0,32);
  - investida só se a folga prevista cabe na corrida (~5 m);
  - tempo de reação próprio que cresce quando de costas ou girando;
  - esquiva que espera o compromisso da investida;
  - **giro só por clipes** (curvas andando, giro parado, histerese; correção ≤ 0,2 m/s só andando);
  - ninguém gira encostado.
- **Contato decide:** amostras da arma varridas (4 subpassos) contra cápsulas por osso ajustadas por PCA (raio no percentil 75); armadura → desvio; vulnerável com velocidade normal ≥ mínima → acerto; abaixo → raspão; nada → erro com folga registrada. Dano por velocidade normal × região (flanco 1, pescoço 0,9, perna 0,6, braço 0,55, cauda 0,3), com teto por ataque.
- **Corpos e ceder:**
  - troncos se separam por caixas orientadas (`colisao.mjs`, 49 linhas);
  - a separação vai para **quem avançou**;
  - a raiz acompanha os pés de apoio durante a troca de clipe;
  - ceder território abaixo de um limiar de vida (0,3/0,4) ou após 95 s.
- **Medido em 40 sementes:**
  - 0 dano sem contato e 0 m de sobreposição de troncos;
  - sobreposição de cápsulas até 1,0 m em 5 sementes;
  - pé de apoio p95 0,2–1,2 m/s;
  - picos de deslize com mediana de 12,5/11,6 m/s e máximo de 39 m/s, no quadro do impacto;
  - investida acerta 49 % (89/183);
  - mordida bate na armadura da cabeça 73 % (98/135);
  - arumbar vence 26/40, sirocauro 0, empate em 14 [FATO-D].
- **Problemas:** sem IK de pé; equilíbrio desfavorável; câmera; **som verificado só por instrumento**; aprovação artística pendente; `luta.js` roda no navegador com esqueleto animado (não é código de servidor).
- **Reaproveitamento:** o **modelo** (contato por amostras × cápsulas, separação para quem avança, giro por clipes, ceder) é a base da V09. O código precisa ser **portado para Rust com trilhas pré-calculadas** (ver `03` §6), porque o servidor não anima esqueletos.

### 4.18 Assets GLB e orçamento de triângulos

Limites do responsável: **pequenas 1.500, médias 2.000, grandes 3.000** triângulos.

**LOD0 usado pela Build Real** (`gameplay-provisorio-v04.json` → `auditoria-glb.json`) [FATO-V]:

| faixa de LOD0 | espécies |
|---|---|
| ≤ 1.500 (2) | Lobrapedra 1.246, Cervalume 1.492 |
| 1.501–2.000 (1) | Mastélio 1.554 |
| 2.001–3.000 (4) | Torvardo 2.013, Arenoceto 2.052, Raizauro 2.159, Garruva 2.167 |
| > 3.000 (27) | Varrisco 3.044, Escarvão 3.487, Serracórion 4.815, Sevilho 5.006, Arbélio 5.012, Frutavil 5.724, Arraia-de-areia 6.576, Cromátil 7.283, Pica-termita 7.953, Serpaduna 8.198, Tufrilo 8.286, Ferrunco 8.952, Dunlíngua 11.957, Folhisco 12.486, Carniroca 12.984, Boscaranha 13.482, Silvarano 13.983, Nharuk 15.966, Velsari 17.972, Cavoru 18.472, Turvagal 21.909, Tarruco 21.982, Rambrél 22.426, Torvalho 24.968, Talvero 25.247, Arumbar 37.935, Rocantraz 41.961 |

- **Classe de porte por espécie não está definida formalmente** em nenhum arquivo encontrado. Ex.: Garruva (350 kg, 2.167 tri) cabe como grande, mas não como média [DECISÃO-DIRETOR].
- **Exceções aprovadas:** nenhuma registrada por escrito. O Folhisco v02 tem "visual aprovado em 2026-11-06" com 12.486 tri (aprovação visual, não exceção de orçamento) [FATO-L].
- **Versões reduzidas em revisão artística (não integradas)** [FATO-V, manifestos nas branches]:

  | espécie | versão | triângulos | limite |
  |---|---|---|---|
  | Talvero | V07 | 1.650 | 2.000 |
  | Rambrél | V05 | 1.822 | 2.000 |
  | Frutavil | V04 | 1.394 | 1.500 |
  | Cromátil | V04 | 1.492 | 1.500 |
  | Arbélio | V04 (LOD0/1/2) | 1.420 / 892 / 604 | 1.500 / 900 / 650 |

  Brejáveo v04: 5.188, experimental. Os blockouts `snow-fauna-v01` têm limite de 2.000 e os `snow-fauna-v02` de 3.000.
- **Rigs `lab-v01` (66 manifestos):** 7 ≤ 1.500; 7 em 1.501–2.000; 10 em 2.001–3.000; 42 > 3.000 [FATO-V].
- ***Root motion*:** ausente na maioria dos GLBs [FATO-D].
- **Hunter:** a Build Real usa `hunter_pve_v01.glb`; existem rig v13 (laboratório), Hunter v02 (1.000 tri, hunters-codex), V05 (render na `main`) e 229 GLBs de customização (`feat/hunter-customization-v01`).

### 4.19 Novo continente (`New Word/`, só na `main`)

- 9 setores de bioma (ver `01` §4), Floresta Temperada V09 com 347 MB e 9,1 M triângulos [FATO-L, manifesto]. Em Git LFS; nesta cópia são ponteiros de 133 bytes. Sem pacote físico WHP1 [FATO-V].
- **Implicação:** a fauna não pode depender do formato do mapa; o Provedor de Mundo (V02) terá um adaptador para o novo continente **quando** houver dados físicos derivados, produzidos pela equipe do continente, não por esta atualização.

### 4.20 Fichas e documentos de design

- `creatures/species/*.json` (41) + `schema.json` v0.1; ex.: `garruva.json` com flags de integração gameplay/spawn/ai = false [FATO-L].
- `gameplay/SENTIDOS-E-IA-DE-CRIATURAS.md`: princípios (sem onisciência, alarmes por som) [FATO-L].
- `build real/14-ia-adaptativa-otimizacao-servidor.md`: contrato N1/N2/N3, regras de transição, frequências, proposta Rust/SoA, laboratório de estresse, P0–P4 [FATO-D; propostas, não medições].
- **Três fontes de dados de espécie divergentes** (fichas de design, fichas do laboratório, dados da Build Real) sem compilação comum [FATO-L]. V02 resolve.

## 5. Defeitos e riscos encontrados por leitura de código

| id | defeito | local | severidade | versão que corrige |
|---|---|---|---|---|
| BUG-01 | Criaturas não persistidas | `game.rs:126-127` | crítica | V01 |
| BUG-02 | Tempo simulado reinicia em 0 ao carregar; tempos persistidos ficam inconsistentes | `sim.rs:53`, `main.rs:165-178` | crítica | V01 |
| BUG-03 | Abate por Hunter não vira carcaça e nunca é removido | `game.rs:1018-1024`, `:657` | alta | V01 |
| BUG-04 | Eventos em texto livre (sem tipo estruturado) | `game.rs:339` | alta (bloqueia áudio, IA e testes) | V01 |
| BUG-05 | Clima por instância e no tempo simulado | `game.rs:560`, `sim.rs:62` | média | V12 |
| BUG-06 | Congelamento além de 4.500 m (tempo não passa) | `creature.rs` e dados `relevancia` | alta | V03 |
| BUG-07 | Lab: fim de conflito `fora_de_foco` | `niveis.js:53,57` | não portar | V03 |
| BUG-08 | Lab: N2 resolve presa de N1 | `niveis.js:147` | não portar | V03 |
| BUG-09 | Lab: N3 zera sangramento | `niveis.js:242` | não portar | V03/V04 |
| BUG-10 | Catálogo de criaturas quebra com manifesto `lab-v01` | `labs/ia-criaturas/scripts/catalogo-criaturas.mjs:46` | baixa (laboratório) | fora do escopo; registrar |
| BUG-11 | Dossiê de biologia cita fonte inexistente | `labs/criaturas-v01/biologia` (arumbar.habitat) | baixa | V02 (ao compilar perfis) |

## 6. O que não pôde ser verificado

- Conteúdo exclusivo dos repositórios `carioca1111` (incluindo `labs/combate-tatico` e o PR #22 de `wildhaven-new`).
- Mapas R1 e GLBs do `New Word/` (LFS).
- FPS de GPU da Build Real; comportamento real em Iris Xe da Build Real.
- Qualidade audível dos sons.
- Aprovação de jogabilidade da V04.2 pelo responsável.
- Comportamento do servidor com PostgreSQL real nesta sessão (os testes usam estado em memória).
