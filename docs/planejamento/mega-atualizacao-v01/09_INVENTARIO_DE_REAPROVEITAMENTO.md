# 09 — Inventário de reaproveitamento

Laboratórios, código, dados, modelos, animações, sons e documentos que **devem** ser usados, e como. Antes de escrever qualquer coisa nova, procure aqui.

**Modos de uso**

| modo | significado |
|---|---|
| **USAR** | entra como está, eventualmente com ajustes de caminho |
| **PORTAR** | reescrever em Rust ou TypeScript de produção preservando o comportamento, com teste de paridade contra o original |
| **ADAPTAR** | aproveitar a estrutura e mudar uma parte declarada |
| **ORÁCULO** | não entra em produção; serve de referência executável em teste |
| **REFERÊNCIA** | documento ou mídia que orienta decisões |
| **NÃO USAR** | obsoleto, incompatível ou com defeito conhecido; o motivo é citado |

Commits citados: Build Real `27d3f12` (V04.2.1; código idêntico em `f7bb54d`); laboratórios na ponta `f7bb54d`, salvo indicação.

---

## 1. Build Real (base de produção)

| componente | caminho | modo | versão | observação |
|---|---|---|---|---|
| Laço de simulação, passo 0,2 s | `game/build-real-v04-2/server/crates/wh-core/src/sim.rs`, `wh-server/src/main.rs` | USAR | V01 | + tempo persistido |
| Estado do jogo e passo | `wh-core/src/game.rs` | ADAPTAR | V01→ | ponto de integração de tudo |
| IA atual de criaturas | `wh-core/src/creature.rs` | ADAPTAR | V05 | camadas 1–2 preservadas; `decide_needs` → utilidade; legado sob *flag* |
| Percepção `detects` | `creature.rs:152` | ADAPTAR | V05 | vira caso particular da percepção comum |
| Meios voo/subsolo | `wh-core/src/meio.rs` | USAR | V05/V12 | + meio `agua` |
| Clima | `wh-core/src/climate.rs` | ADAPTAR | V02/V12 | nós pelo Provedor; frentes universais |
| Relógio universal | `wh-core/src/clock.rs` | USAR | — | — |
| Terreno WHP1, LRU, pré-carga | `wh-core/src/terrain.rs`, `whp.rs` | USAR | V02 | por trás do `Mapa272` |
| A* e portais | `nav.rs`, `portals.rs`, `mover.rs` | USAR / ADAPTAR | V07 | aceleração e giro no `Mover` |
| Grade espacial | `FlatGrid` (`game.rs:263`) | USAR | todas | também para estímulos |
| Rastros | `tracks.rs` | USAR | — | estímulo visual para os Hunters (V10) |
| Bestiário | `bestiary.rs` | USAR | V06/V10 | conhecimento entra na IA do Hunter |
| Combate portado da Alpha | `combat.rs` | USAR (legado) | V10 | regressão de paridade até a substituição |
| Hunters, resgate, mortes | `hunter.rs`, `game.rs:1096-1840` | USAR | V04/V10 | regras preservadas |
| Testes | `wh-core/tests/*` (23) | USAR | todas | obrigatórios em G1 |
| `wh-sim-check` | `server/crates/wh-sim-check` | ADAPTAR | V01 | cenários C/T + *digest* |
| Cliente: atores, LOD, oclusão | `client/src/actors.ts`, `visual.ts` | ADAPTAR | V07/V08 | contrato `anim`, fusão, IK, áudio |
| Clima no cliente | `client/src/weatherfx.ts` | USAR | V12 | consome o clima universal |
| Modo Econômico | `client/src/economic.ts` | USAR | todas | regressão C18 |
| Medição de desempenho | `client/src/perf.ts`, `recorder.ts` | ADAPTAR | V07 | roteiro de câmera fixo |
| Dados provisórios | `data/gameplay-provisorio-v04.json` | USAR | V02 | fonte de precedência para campos em uso |
| Estabilidade V04.2.1 | `wh-server/src/spikes.rs`, pré-aquecimento | USAR | V01 | se a base for `27d3f12` |

## 2. Laboratório de IA (`labs/ia-criaturas`, IA Base V1 `d179794`/`94df59e1`)

| módulo | modo | versão | observação |
|---|---|---|---|
| `src/eco/niveis.js` | PORTAR | V03 | **sem** `fora_de_foco` (:53,57), **sem** N2 sobre N1 (:147), **sem** zerar sangramento (:242) |
| livro-razão, `derivarSemente` | PORTAR | V03 | — |
| `integrarNecessidades` | PORTAR | V03 | forma fechada |
| `src/eco/vida.js` | PORTAR | V06 | `processarDia`, reprodução, gestação, nascimento, dispersão |
| `src/eco/saude.js` | PORTAR | V04 | regiões, `ferir`, mobilidade, contágio |
| `src/eco/veneno.js` | PORTAR (sob *flag*) | V04/V09 | experimental (V7); só espécies que declaram |
| `src/eco/carcaca.js` | PORTAR | V06 | três saídas contabilizadas |
| `src/eco/cerebro.js` | ORÁCULO + ADAPTAR | V05 | contrato de intenção; temperamento; alarme; tolerância |
| `src/eco/percepcao.js`, `vibracoes.js` | PORTAR | V05 | estímulo com erro de posição |
| `src/eco/capacidades.js` | ADAPTAR | V02/V05 | blocos de capacidade no compilador de perfis |
| `src/eco/tatica.js` | PORTAR | V09/V10 | só observáveis |
| `src/eco/social.js`, `relacoes.js` | PORTAR | V11 | o grupo nunca guarda ameaça |
| `src/eco/mundo.js` (migração :598) | PORTAR (trecho) | V06 | — |
| `src/eco/populacao.js` | ADAPTAR | V03 | povoamento inicial |
| `src/eco/combate.js` | ORÁCULO | V09 | regiões e cápsulas; o modelo do piloto prevalece no contato |
| `src/eco/invariantes.js` | ADAPTAR | V03 | invariantes do servidor |
| `src/eco/persistencia.js` | REFERÊNCIA | V01 | formato do laboratório; o servidor usa o seu |
| `src/eco/cerebro-voo.js`, `voo.js`, `cerebro-dunas.js`, `subsolo.js` | REFERÊNCIA | V05 | já parcialmente portados em `meio.rs` |
| `src/eco/serpente.js`, `engolir.js`, `camuflagem.js`, `termo.js` | REFERÊNCIA | pós-V13 | experimentais (V7); só se o responsável pedir |
| `src/eco/cupins.js` | NÃO USAR (padrão) | — | recurso só de laboratório; [DECISÃO-DIRETOR] |
| `src/eco/clima.js` | REFERÊNCIA | — | já portado em `climate.rs` |
| Fichas `config/eco/especies/*.json` (18) | USAR (como fonte) | V02 | compilador |
| Testes (195; 193 passam) | ORÁCULO | todas | os 2 que falham não bloqueiam (ver `02` §1.1) |
| `docs/PENDENCIAS-IA-FUTURAS.md` | REFERÊNCIA | — | lista de lacunas reais |

## 3. Laboratório de Hunters (`labs/hunters`, 127/127)

| componente | modo | versão | observação |
|---|---|---|---|
| `docs/PVP-APARO-LAMINA.md` + código de aparo | PORTAR | V13 | segmento × segmento, *hitstop* 0,10 s, *slot* de ataque |
| `docs/RUNTIME-E3.md` (inercialização, `footContacts`) | PORTAR | V07 | cliente |
| `docs/PLANO-EVOLUCAO-PVE.md` (D1–D5 aprovadas em 2026-11-19) | REFERÊNCIA | V10 | `modoCacada`, diagnóstico A–G |
| `docs/PVE2-E7-LAB.md` (12 clipes do rig v13) | REFERÊNCIA | V10 | repertório |
| `config/hunter.json` | USAR (como fonte) | V02/V04 | perfil e regiões humanas |
| Testes (`aparo`, `duelo`, `inercia`, `monstro-mh`, `pve*`, `pvp12`, `ritmo`, `trajetoria`…) | ORÁCULO | V10/V13 | — |
| `assets/hunter-pve-v01/hunter_pve_v01.glb` | USAR | — | GLB em uso pela Build Real (`config.rs`) |

## 4. hunters-codex (`labs/hunters-codex`, 24/24)

| componente | modo | versão | observação |
|---|---|---|---|
| 24 cenários (`test/scenarios.test.mjs`) | ORÁCULO / especificação | V04, V10, V13 | portar como testes Rust: 11, 12 (V04); 14, 16, 17, 19 (V10); 07, 08, 10, 13, 20, 21 (V13) |
| `src/ai.js`, `combat.js` | REFERÊNCIA | V10/V13 | bloqueio, esquiva, fadiga, rendição |
| `docs/ANIMATION-CONTRACT.md` | REFERÊNCIA | V07/V10 | — |
| `labs/combate-tatico` | NÃO DISPONÍVEL | — | citado, ausente (`02` §3 #57) |

## 5. Laboratório de áudio e sons

| componente | origem | modo | versão | observação |
|---|---|---|---|---|
| `MotorAudio` | `labs/audio-criaturas/src/audio.js` (`270b181`) | PORTAR (TS) | V08 | 24/8/4 vozes, roubo por prioridade, carga a 160 m |
| Marcadores | `labs/audio-criaturas/src/marcadores.js` | PORTAR (TS) | V07/V08 | também servem ao IK (pés em apoio) |
| `manifest/kit.json` (distâncias, níveis RMS) | idem | USAR | V05/V08 | mesma tabela para estímulo lógico e volume |
| `manifest/especies/*.json` (38) | idem | USAR | V08 | — |
| Kit 301 WAV (22,05 kHz, CC0) | `labs/audio-criaturas/kit` | USAR (provisório) | V08 | marcado `provisorio: true` |
| Extensão 60 espécies (308 arquivos) | `labs/criaturas-v01/som` (`681f7e5`) | USAR (provisório) | V08 | — |
| Rugido do Varrisco v01 (48 kHz master + OGG) | `assets/audio/creatures/varrisco/v01` @ `ccr-34ad9db8-fk6cxc` (`3847afc`) | USAR **se aprovado** | V08 | aprovação artística pendente |
| Convenção de pastas | `assets/audio/README.md` (mesma branch) | USAR | V08 | — |
| Testes (9) | `labs/audio-criaturas/test` | ORÁCULO | V08 | — |

## 6. Laboratório de criaturas e piloto de luta

| componente | origem | modo | versão | observação |
|---|---|---|---|---|
| `encontros-rs` (crate) | `labs/criaturas-v01/encontros-rs` | USAR / PORTAR para o workspace | V09 | **6/6 e 505/505 nesta auditoria** |
| `encontros/resolver.mjs` | idem | ORÁCULO | V09 | espelho JS |
| `encontros/matriz.json` (60 × 4, 116 ataques) | idem | USAR | V02/V09 | ataques por espécie |
| `encontros/INTEGRACAO-SERVIDOR.md` | idem | REFERÊNCIA | V09 | contrato preservado |
| `cena/luta.js` (842 linhas) | `labs/criaturas-v01/cena` (`f7bb54d`) | PORTAR (modelo) | V07/V09 | contato, separação, giro por clipes, ceder |
| `cena/colisao.mjs` | idem | PORTAR | V07 | caixas orientadas |
| `cena/fundir.js` | idem | PORTAR | V07 | fusão de malhas |
| `luta/LUTA-PILOTO.md`, medições `luta-*.json`, `varredura-s1-40.json`, vídeos | idem | REFERÊNCIA / ORÁCULO | V09 | paridade e comparação visual |
| `movimento/passada.mjs`, `repertorio.mjs`, `executor.mjs`, `sintese.mjs` | idem | PORTAR (ferramentas) | V07 | marchas e repertório |
| `biologia/*.json` (60) | idem | USAR (como fonte "proposta") | V02 | 67 % "proposto"; teste falha (BUG-11) |
| `desempenho/RELATORIO.md` (Iris Xe) | idem | REFERÊNCIA | V07 | única medição real em Iris Xe |
| `manifest/mapas.json` (R1 locais) | idem | REFERÊNCIA | V12 | dados não acessíveis aqui |
| Rigs e GLBs `assets/models/creatures/*/lab-v01/` (66) | idem | USAR (técnico) | V07/V09 | validação "com ressalvas", aprovação pendente; **não substituem** LODs da Build Real sem aprovação |

## 7. Modelos e animações

| item | caminho | modo | observação |
|---|---|---|---|
| LODs atuais das 34 espécies | `assets/models/creatures/...` (lista em `gameplay-provisorio-v04.json`) | USAR | 27 acima de 3.000 tri no LOD0 |
| Versões reduzidas em revisão | branches `feat/fauna-*` (Talvero V07, Rambrél V05, Frutavil V04, Cromátil V04, Arbélio V04) | USAR **se aprovadas** | trilha artística |
| Varrisco v11 + `lab-v01` (85 clipes, 30 novos) | `assets/models/creatures/varrisco/` | USAR | espécie-piloto de Hunter × criatura |
| Arumbar e sirocauro `lab-v01` | idem | USAR (piloto) | trilhas de contato da V09 |
| Hunter: `hunter_pve_v01.glb` (em uso), rig v13 (laboratório), v02 (codex), V05 (render na `main`), customização (229 GLBs, `feat/hunter-customization-v01`) | vários | USAR conforme aprovação | repertório da V10 |
| Auditoria de GLBs | `docs/migracao/auditoria-glb.json` (281 entradas) | USAR | relatório de orçamento (V02) |

## 8. Documentos de referência obrigatória

| documento | por quê |
|---|---|
| `AGENTS.md` | regras de publicação de GLB, estados separados, fluxo de criaturas |
| `build real/README.md` | decisões do diretor |
| `build real/03-resgate-hunters.md` | resgate e morte permanente |
| `build real/10-modo-economico-pixel-art.md` | mesma simulação em todos os modos |
| `build real/14-ia-adaptativa-otimizacao-servidor.md` | contrato N1/N2/N3 original, defeitos a evitar, congelamento |
| `build real/integracao/RELATORIO-OTIMIZACAO-V04.2.md` | números medidos, 1.000 jogadores, picos |
| `build real/integracao/PENDENCIAS-V04.2.md` | pendências abertas |
| `gameplay/SENTIDOS-E-IA-DE-CRIATURAS.md` | princípios de percepção |
| `docs/prompts/prompt-mestre-criaturas.md`, `docs/prompts/CRIATURAS.md` | direção artística (para qualquer asset novo) |
| `labs/ia-criaturas/IA-BASE-V1-CHECKPOINT.md` | estado do núcleo `eco` |

## 9. O que **não** reaproveitar

| item | motivo |
|---|---|
| Os três trechos defeituosos de `niveis.js` (:53,57; :147; :242) | quebram continuidade (`02` §5) |
| *Spawn* por proximidade como modelo de população | *respawn* artificial (G); mantido só como legado sob *flag* |
| Níveis por câmera do laboratório | a Build Real decide por Hunters (decisão do diretor) |
| Clima por instância no tempo simulado | contraria o clima universal |
| Golpe decidido por distância (`combat::strike`) como sistema final | o próprio arquivo o declara provisório; substituído na V10 |
| `labs/ia-criaturas/scripts/catalogo-criaturas.mjs` sem correção | quebra com manifestos `lab-v01` (BUG-10); fora do escopo |
