# 06 — Especificações por versão

Instruções de implementação de cada versão. Leia antes `03` (arquitetura), `04` (contratos) e `05` (ordem e *gates*). Os cenários `C01`–`C22` e os testes técnicos `T-*` estão definidos em `07_TESTES_E_BENCHMARKS.md`. Riscos detalhados e rollback, em `08`.

**Convenções deste documento**

- `BR/` = pasta da Build Real em que a mega atualização trabalha. Proposta: `game/build-real-v05/`, criada na V01 como cópia de `game/build-real-v04-2/` no commit-base [DECISÃO-DIRETOR, `05` §6].
- `CORE/` = `BR/server/crates/wh-core/src/`; `SRV/` = `BR/server/crates/wh-server/src/`; `CLI/` = `BR/client/src/`.
- "Oráculo" = código de laboratório usado só como referência de comportamento em teste de paridade; **não** é copiado para produção sem porte.
- Toda versão termina com os *gates* G1–G10 (`05` §5).

---

## V01 — Fundação: tempo, identidade, persistência e eventos

**Objetivo.** Tornar a simulação **contínua e auditável**. O mundo sobrevive a reinícios sem perder criaturas nem tempo, todo acontecimento relevante vira evento estruturado e a instância congela de forma explícita.

**Dependências.** nenhuma.

**Alterações nos contratos de dados.** `world-state.v2`; `eventos_v1` opcional no snapshot.

**Escopo — inclui**

- criar `BR/` (se aprovado) e ajustar caminhos de *build*;
- persistir `TempoSim` e restaurar no `World::new`;
- persistir criaturas com id estável (contador persistido);
- carcaça para abates de Hunters (BUG-03);
- `EventoSim` estruturado + tradutor para o `Event` atual;
- estado `Congelada` explícito;
- *schema* `world-state.v2` com migração a partir da v1;
- *digest* de trilha em `wh-sim-check`;
- medir a **linha de base** de desempenho.

**Não inclui:** mudança de IA, de níveis ou de *spawn* (o *spawn* atual continua, mas o que ele gera passa a persistir).

**Sistemas reaproveitados.** Todo o servidor V04.2.1; `persist.rs`; `wh-sim-check`; `XorShift32`.

**Arquivos existentes relevantes.** `CORE/sim.rs` (`World::new` :53, passo :62-72), `CORE/game.rs` (campos `#[serde(skip)]` :115-130, `event` :339, `hunter_strike` :986-1030, retenção de carcaças :657), `SRV/main.rs` (carga :156-178, `sim_thread`, salvamento), `SRV/persist.rs`, `CORE/hunter.rs` (tempos persistidos), `CORE/climate.rs` (`next_front_s`, `last_update_s`), `BR/server/crates/wh-sim-check/`, `CLI/contracts.ts`.

**Arquivos a criar**

- `CORE/tempo.rs`: `TempoSim`, `DiaEcologico`, `EstadoInstancia`;
- `CORE/eventos.rs`: `EventoSim`, `CorpoEvento`, tradutor `kind/text`, *digest*;
- `SRV/migracoes/v1_para_v2.rs`;
- `BR/server/crates/wh-core/tests/fundacao_v01.rs`;
- `BR/RELATORIO-V01.md`.

**Arquivos a modificar**

- `CORE/sim.rs` (receber tempo restaurado);
- `CORE/game.rs`:
  - criaturas serializadas;
  - id persistente;
  - `hunter_strike` define `carcass_since_s`;
  - emitir `EventoSim`;
- `SRV/main.rs` (restaurar `TempoSim`; congelar ao ficar sem clientes, configurável);
- `SRV/persist.rs` (v2 + cópia v1);
- `CLI/contracts.ts` (`eventos_v1?` opcional);
- `wh-sim-check` (*digest*, cenários `T-V01-*`).

**Interfaces.** `04` §3, §11, §15.

**Algoritmos**

1. **Tempo:** `sim_time_s = tick × STEP_SECONDS`, com `tick` persistido. Migração v1: `tick = ceil(max(t_persistidos) / 0,2)`.
2. **Ids:** `next_creature_id` persistido; nunca reutilizar.
3. **Carcaça do Hunter:** no `Killed`, `carcass_since_s = Some(now)`. `looted = true` passa a significar "itens do Hunter retirados", sem remover a carne. A remoção segue o filtro existente.
4. **Congelamento:**
   - zero clientes por `WH_CONGELAR_APOS_S` (padrão 5 s) → termina o passo, salva e para de passar o tempo;
   - um cliente → retoma;
   - o relógio universal continua (o céu é calculado pelo relógio de parede).
5. **Digest:** FNV-1a 64 sobre os `EventoSim` serializados de forma canônica (ordem por `seq`).

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Tamanho do estado cresce com as criaturas | medir; se passar de 2 MB, salvar só criaturas de N1/N2 até a V03 (as demais são regeradas como hoje, registrado como dívida) |
| Migração v1 corrompe dados | cópia v1 intacta e teste de ida e volta |

**Testes unitários**

- serialização de `Criatura` e `TempoSim`;
- tradutor de eventos;
- carcaça após abate de Hunter;
- id monotônico após recarga.

**Testes de integração**

- `T-V01-RECARGA`: 30 min simulados, salvar, recarregar e continuar. As criaturas e o tempo coincidem, e os prazos dos Hunters continuam válidos.
- `T-V01-CARCACA-HUNTER`: o abate vira carcaça, que é removida após `carcacaDuracaoS`.
- `C19` (parcial).
- `C18` (*digest* igual com clientes 3D, Econômico e segundo plano).

**Testes visuais.** Abrir o cliente, abater uma criatura com um Hunter e ver a carcaça permanecer e sumir no tempo certo.

**Benchmarks.** Linha de base (`07` §4): passo p50/p99/pior, CPU, RAM, bytes/s por modo, tamanho e tempo de salvamento do estado, todos medidos com o mesmo cenário em V04.2.1 e em V01.

**Critérios objetivos de aprovação**

- 23/23 testes antigos e todos os novos passam;
- `T-V01-RECARGA`: 0 criaturas perdidas e 0 prazos de Hunter "no futuro";
- *digest* igual em duas execuções e após recarga no meio;
- `C18` com *digest* igual nos 3 modos;
- G4 e G5 dentro de 1,10× a V04.2.1.

**Rollback.** *Flag* `WH_MEGA_V01=0` desliga a persistência de criaturas, voltando a regerá-las. O *schema* v2 continua legível. A cópia v1 permite voltar o binário V04.2.1.

**Entregáveis.** Código; testes; `RELATORIO-V01.md` com a linha de base; nota de migração.

**Instruções ao implementador**

- Comece pela **linha de base**, medida antes de mudar qualquer coisa.
- Não altere regras de gameplay.
- Preserve o `Event` atual byte a byte para os consumidores existentes (HUD, diário).
- Se a pasta `BR/` nova for aprovada, o primeiro commit é a cópia pura, para o diff das versões seguintes ser legível.

---

## V02 — Dados e mundo: perfis compilados e Provedor de Mundo

**Objetivo.** Uma fonte única de dados de espécie, com proveniência, e uma interface de mundo que tira a simulação da dependência dos hexágonos.

**Dependências.** V01.

**Alterações nos contratos de dados.** perfis `especies-v05` (novo arquivo de dados); `ProvedorMundo`; nenhuma mudança no snapshot.

**Escopo — inclui**

- compilador de perfis;
- `especies-v05`;
- classe de porte com proposta para o responsável;
- `ProvedorMundo` com adaptadores `Mapa272` e `Sintetico`;
- grade ecológica (1 km);
- camada pré-computada de baixa resolução por célula (bioma dominante, fração de água, biomassa-base, abrigos);
- `nos_clima` pelo Provedor (o clima continua como hoje);
- relatório de orçamento de triângulos (sem trocar assets).

**Não inclui:** mudança de comportamento. Com os perfis compilados, o servidor deve produzir **o mesmo *digest*** da V01 (paridade de dados).

**Sistemas reaproveitados**

- `data.rs` (estruturas atuais);
- `climate.rs` (`BiomeClass`);
- `terrain.rs`/`whp.rs`;
- fichas de `creatures/species`, do laboratório e do dossiê;
- `matriz.json`;
- manifestos `lab-v01`;
- `docs/migracao/auditoria-glb.json`.

**Arquivos a criar**

- `BR/tools/compilar-perfis/` (Node 22): `index.mjs`, `regras-precedencia.json`, `schema-especie-v1.json`, testes;
- `BR/data/especies-v05/*.json` + `indice.json` + `RELATORIO-PERFIS.md` (campos por proveniência, conflitos);
- `CORE/perfis.rs` (carregar, validar, derivar capacidades);
- `CORE/mundo/mod.rs` (trait), `CORE/mundo/mapa272.rs`, `CORE/mundo/sintetico.rs`, `CORE/mundo/grade_eco.rs`;
- `BR/tools/mundo-eco/` (gera `BR/data/mundo/mapa272-eco.bin` a partir dos pacotes WHP1 e do manifesto);
- `BR/tools/orcamento-glb/` (relatório de triângulos por espécie × porte);
- `RELATORIO-V02.md`.

**Arquivos a modificar**

- `CORE/data.rs` (carregar perfis; manter `gameplay-provisorio-v04.json` como fonte de economia, carroças, Hunters etc.);
- `CORE/game.rs` (`climate_tiles` → `provedor.nos_clima()`);
- *spawn* e IA continuam lendo os mesmos campos, agora vindos do perfil.

**Interfaces.** `04` §4 e §5.

**Algoritmos**

1. **Precedência por campo:**
   - para campos de gameplay **em uso hoje**, vence `gameplay-provisorio-v04.json` (garante o *digest* igual);
   - campos ausentes vêm da ficha do laboratório; depois da ficha de design; depois do dossiê ("proposto");
   - conflito → registrado no relatório, nunca resolvido em silêncio.
2. **Classe de porte (proposta):**
   - pequeno se `massa ≤ 30 kg` e `comprimento ≤ 1,5 m`;
   - grande se `massa ≥ 300 kg` ou `comprimento ≥ 4 m`;
   - médio, no restante.
   - Gera uma tabela para aprovação. Até lá é só aviso.
3. **Camada eco:** para cada célula de 1 km, amostrar o WHP1 em grade de 50 m: fração de água, fração bloqueada, cobertura média, bioma dominante pelo manifesto.
4. **Sintético:** ruído de valor determinístico, com biomas por limiares de altura e umidade, rios por fluxo descendente simples; 870 km² (ex.: 29,5 × 29,5 km).

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Fichas com nomes ou ids divergentes (ex.: `pica_termita` vs `pica-termita`) | tabela de aliases versionada |
| Teste do dossiê falha por fonte inexistente (BUG-11) | o compilador marca o campo como "sem fonte" |

**Testes unitários**

- precedência;
- validação de *schema*;
- aliases;
- `Sintetico` determinístico;
- `Mapa272` responde igual ao `TerrainStore` em 1.000 pontos aleatórios por semente.

**Testes de integração**

- `T-V02-PARIDADE-DADOS`: *digest* da V01 = *digest* da V02 nos cenários da V01.
- `T-V02-MUNDO-SINTETICO`: o servidor inicia e roda 10 min simulados no mundo sintético de 870 km² sem nenhuma referência a hex.

**Testes visuais.** Nenhum obrigatório. Opcional: mapa PNG da camada eco.

**Benchmarks.** Tempo de carga dos perfis; RAM da camada eco (meta ≤ 4 MB para 4.400 células); G4.

**Critérios objetivos de aprovação**

- 34/34 espécies da Build Real compiladas sem campo obrigatório faltando;
- relatório de conflitos gerado;
- `T-V02-PARIDADE-DADOS` com *digest* idêntico;
- `T-V02-MUNDO-SINTETICO` passa;
- relatório de orçamento entregue ao responsável.

**Rollback.** `WH_MEGA_V02=0` carrega os dados pelo caminho antigo.

**Entregáveis.** Compilador; perfis; Provedor; ferramentas; relatórios de perfis e de orçamento.

**Instruções ao implementador**

- **Não invente valores.** Um campo sem fonte fica ausente ou "proposto", nunca preenchido com número plausível.
- Não altere as fichas de origem: o compilador só lê.
- O relatório de orçamento **não** troca nenhum GLB.

---

## V03 — Níveis de simulação e continuidade

**Objetivo.** O ecossistema existe e passa o tempo em todo o mundo enquanto a instância está ativa, com custo proporcional à relevância e sem quebra de continuidade.

**Dependências.** V01, V02.

**Alterações nos contratos de dados.** `world-state.v2` ganha `compactas`, `populacoes`, `razao`; `Criatura.nivel` e `carimbo`.

**Escopo — inclui**

- níveis N1/N2a/N2b/N3 com histerese;
- agenda por nível (fases por `id % n` para espalhar carga);
- livro-razão;
- integração preguiçosa de necessidades;
- `CriaturaCompacta` e `PopulacaoCelula`;
- povoamento inicial;
- materialização e compactação;
- remoção do *spawn* por proximidade (sob *flag*) e do congelamento além de 4.500 m;
- passo N3 fatiado (reprodução e mortalidade **simples** só para manter populações estáveis até a V06: nascimentos e mortes pela taxa média da espécie);
- correção dos três defeitos do laboratório no porte.

**Não inclui:** ciclo de vida completo (V06), saúde por região (V04; aqui a integração cobre o HP atual).

**Sistemas reaproveitados**

- Oráculo `labs/ia-criaturas/src/eco/niveis.js` (`atribuirNiveis`, `passoNivel2`, `passoNivel3`, livro-razão, `derivarSemente`, `integrarNecessidades`), **sem** os defeitos em `niveis.js:53,57,147,242`.
- Agenda e níveis de relevância atuais de `creature.rs`.
- `FlatGrid`.

**Arquivos a criar**

- `CORE/niveis.rs`, `CORE/razao.rs`, `CORE/populacao.rs`, `CORE/materializar.rs`;
- `CORE/fisiologia.rs` (integração de necessidades);
- `BR/server/crates/wh-core/tests/continuidade_v03.rs`;
- `RELATORIO-V03.md`.

**Arquivos a modificar**

- `CORE/game.rs`:
  - `step` (ordem de `03` §5.4);
  - `spawn_near_actors` atrás de `WH_SPAWN_LEGADO=1`;
  - retenção de carcaças;
- `CORE/creature.rs` (nível e agenda; leitura de necessidades pelo integrador);
- `CORE/data.rs` (`relevancia` com histerese);
- `SRV/persist.rs` (compactas, populações, razão).

**Interfaces.** `04` §2, §6, §15.

**Algoritmos**

1. **Focos:** Hunters vivos fora da vila, carroças em viagem, acampamentos ocupados. Nível = função da menor distância a um foco, com histerese de +15 % para descer.
2. **Prisões de nível:**
   - participantes de encontro ficam no nível do mais detalhado;
   - perseguidor e presa são promovidos juntos;
   - alvo de rastreio ativo de um Hunter fica no mínimo em N2a.
3. **Integração preguiçosa:**
   - `fisio(t) = fisio(carimbo) + taxa × (t − carimbo)`, com saturação;
   - em N3, alimentar e beber seguem a disponibilidade da célula (equilíbrio: se há recurso, a necessidade não passa do limiar médio da espécie; sem recurso, sobe e pode matar, com causa registrada).
4. **Materialização** (N3 → N2): ver `03` §5.3; posição sorteada por `derivar_semente(mundo, id, Posicao, epoca_materializacao)` dentro de área de vida ∩ disco alcançável ∩ célula caminhável.
5. **Compactação** (N2 → N3): só elegíveis (`04` §6); condição quantizada para baixo.
6. **Passo N3:** a cada hora simulada, processar 1/K das células por passo (K = número de passos por hora ÷ margem). Predação agregada por vítimas determinísticas (lógica do laboratório), registrada no livro-razão.
7. **N2:** encontros só entre participantes que não estão em N1. Usa o resolvedor atual simplificado até a V09.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Explosão de criaturas completas | teto configurável por instância + alarme; compactação agressiva para os elegíveis |
| Picos na materialização | camada eco pré-computada (V02), materialização fatiada por passo (máx. N por passo), sem leitura síncrona de disco fora da janela física |

**Testes unitários**

- histerese;
- livro-razão (reaplicar = nada);
- integração em forma fechada igual à soma de passos pequenos (tolerância 1e-6);
- compactação nunca melhora a condição.

**Testes de integração**

- `C17` (continuidade fora de tela);
- `C19` (reconexão);
- `C21` (CPU e RAM);
- `T-V03-SEM-TELEPORTE` (distância entre a última posição conhecida e a materialização ≤ `v_cruzeiro × Δt` para 100 % dos casos);
- `T-V03-SEM-CURA` (HP e ferimentos nunca melhoram numa transição);
- `T-V03-ENCONTRO-PRESO` (encontro iniciado em N1 com os Hunters se afastando termina com resultado normal, sem `fora_de_foco`).

**Testes visuais.** Hunter se afasta 6 km e volta; a fauna local é a mesma (ids, ferimentos visíveis e filhotes iguais, posições plausíveis).

**Benchmarks**

- passo p99 com população de mundo cheio (mapa 272 + sintético de 870 km²);
- custo por indivíduo compacto (meta ~0 entre passos ecológicos);
- pior passo durante materialização (≤ 50 ms);
- RAM por 10.000 compactas (meta ≤ 0,5 MB).

**Critérios objetivos de aprovação**

- 0 violações de invariantes em 24 h simuladas, com aceleração de tempo, no mapa 272 e no sintético;
- `T-V03-*` passam;
- população total por espécie estável ±20 % em 7 dias ecológicos sem Hunters (taxas simples desta versão);
- G4 sem *spawn* legado.

**Rollback.** `WH_SPAWN_LEGADO=1` + `WH_MEGA_V03=0`: volta ao *spawn* por proximidade e ao congelamento distante. Os dados v2 continuam carregáveis; compactas e populações são ignoradas.

**Entregáveis.** Módulos; testes; relatório com o custo por nível.

**Instruções ao implementador**

- Escreva primeiro os testes `T-V03-SEM-TELEPORTE`, `SEM-CURA` e `ENCONTRO-PRESO`, rodando contra o porte.
- Compare com o laboratório só em **resultados discretos**.
- Nunca copie os três defeitos.
- Se algum número de `07` não for atingível, pare e relate com medições, em vez de afrouxar a invariante.

---

## V04 — Saúde e ferimentos

**Objetivo.** Ferimentos por região com consequências físicas e de decisão, para criaturas e Hunters, a custo quase nulo para quem está saudável.

**Dependências.** V02, V03.

**Alterações nos contratos de dados.** `Saude` substitui o HP escalar (criaturas e Hunters, com migração); snapshot `mob?`, `ferido?`.

**Escopo — inclui**

- porte de `saude.js`: regiões por plano corporal, `ferir`, sangramento, fratura, dano muscular, dor, atordoamento, infecção, contágio de doença, `fatorMobilidade`, `processarSaudeDia`;
- veneno só onde a ficha declara (`veneno.js`, experimental → atrás de *flag*);
- integração por carimbo;
- Hunters no mesmo módulo, mantendo derrubada e resgate;
- ataques atuais (distância) passam a ferir uma região preferida do ataque até a V09/V10;
- `mob` e `ferido` no snapshot.

**Não inclui:** IA reagindo à dor (V05), contato geométrico (V09).

**Sistemas reaproveitados**

- Oráculo `labs/ia-criaturas/src/eco/saude.js`, `veneno.js`;
- `labs/hunters/config/hunter.json` (regiões humanas);
- cenários 11 e 12 do hunters-codex (perna ferida reduz mobilidade; sangramento persiste e a estabilização é explícita) como especificação;
- regras de resgate (`game.rs:1487-1840`).

**Arquivos a criar.** `CORE/saude.rs`, `CORE/saude/regioes.rs`, `CORE/saude/doencas.rs`, `tests/saude_v04.rs`, `RELATORIO-V04.md`.

**Arquivos a modificar**

- `CORE/game.rs` (`resolve_creature_attack` e `hunter_strike` chamam `ferir`; derrubada usa `Saude`);
- `CORE/hunter.rs` (HP → `Saude`, com migração);
- `CORE/mover.rs` (velocidade × mobilidade);
- `CLI/contracts.ts` (`mob?`, `ferido?`);
- `CLI/actors.ts` (só leitura: pode reduzir `timeScale` com `mob`; manquejar real na V07).

**Interfaces.** `04` §7.

**Algoritmos**

- Sangramento integrado: `hp(t) = hp0 − Σ s_i × (t − t_i)`, com `s_i` decrescendo pela coagulação da espécie (forma fechada exponencial).
- Morte quando `hp ≤ 0`, com a causa registrada.
- Fratura: multiplicador de mobilidade por região até a cicatrização (dias ecológicos).
- Dor: soma ponderada da gravidade.
- Infecção: chance diária por ferimento aberto.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Mudar o HP do Hunter quebra o balanceamento e o teste de Desvio | manter a fórmula de dano atual como energia do ferimento e validar os 7 testes de `gameplay_rules` |

**Testes unitários**

- `ferir` por região e proteção;
- integração fechada = passos pequenos;
- mobilidade;
- infecção determinística por chave.

**Testes de integração**

- `C12` (ferimentos influenciando a movimentação; parte mecânica);
- `T-V04-SANGRA-E-MORRE-EM-N3` (uma criatura sangrando, compactada não, longe de tudo, morre no instante previsto pela fórmula, ±1 passo);
- `T-V04-HUNTER-RESGATE` (os 7 testes atuais + derrubada por ferimento grave aciona o resgate como antes).

**Testes visuais.** Criatura com pata ferida anda mais devagar (antes dos clipes de manquejar).

**Benchmarks.** Custo por criatura ferida por passo (meta < 1 µs amortizado); zero custo para saudáveis (verificar por contagem de chamadas).

**Critérios objetivos de aprovação**

- 7/7 `gameplay_rules`;
- `T-V04-*` passam;
- nenhuma operação zera sangramento fora de tratamento ou cicatrização integrada (busca no código + teste);
- G4.

**Entregáveis.** `saude.rs` e submódulos; testes; migração do Hunter; `RELATORIO-V04.md`.

**Rollback.** `WH_MEGA_V04=0` usa HP escalar (a `Saude` fica com uma região "corpo"). Os dados persistidos guardam os dois campos durante a transição.

**Instruções ao implementador.** Porte primeiro as tabelas de regiões e os testes do laboratório; depois o código. Não balanceie números: use os do laboratório e da ficha, marcados como provisórios.

---

## V05 — IA individual, percepção e estímulos

**Objetivo.** Cada espécie decide de forma própria a partir da ficha. A percepção é comum a criaturas e Hunters, e o som existe como **informação lógica** para a IA.

**Dependências.** V02, V03, V04.

**Alterações nos contratos de dados.** `Criatura.memoria`, `Criatura.compromisso`; `Estimulo` (efêmero, não persistido); eventos `Vocalizacao`, `Fuga`, `DesistirCaca`.

**Escopo — inclui**

- `ia` em camadas (`03` §4.3) mantendo o contrato de intenção;
- utilidade com curvas do perfil, histerese e registro de motivo;
- reflexos (ameaça, dor, atordoamento);
- compromissos (perseguição, fuga, consumo, migração) persistidos;
- barramento de estímulos (passos, vocalizações, alarme, dor, cheiro de sangue e de carcaça, vibração);
- percepção criatura × criatura e criatura × Hunter pela mesma rotina;
- memória (água, abrigo, perigo, indivíduos) com decaimento;
- contágio de alarme (laboratório);
- capacidades portadas: voo, subsolo, dunas (já existem parcialmente em `meio.rs`), vibração;
- abrigo como objetivo (ferido, clima severo).

**Não inclui:** caça cooperativa e hierarquia (V11), contato (V09), áudio audível (V08).

**Sistemas reaproveitados**

- `creature.rs` (estrutura de passo, `detects`, meios);
- oráculo `cerebro.js` (`decidir`, temperamento, alarme, tolerância), `percepcao.js`, `vibracoes.js`, `capacidades.js`, `tatica.js` (só observáveis);
- grupos de distância do kit de áudio para atenuação;
- coesão de bando atual (preservada).

**Arquivos a criar**

- `CORE/ia/mod.rs`, `CORE/ia/camadas.rs`, `CORE/ia/utilidade.rs`, `CORE/ia/compromisso.rs`;
- `CORE/percepcao.rs`, `CORE/estimulos.rs`, `CORE/memoria.rs`;
- `tests/ia_v05.rs`;
- `BR/tools/depurar-ia/` (exporta a trilha de decisões e pontuações por criatura para inspeção);
- `RELATORIO-V05.md`.

**Arquivos a modificar**

- `CORE/creature.rs` (`step_creature` chama `ia::decidir`; `decide_needs` vira o provedor das utilidades de necessidade);
- `CORE/game.rs` (`perceive` usa a percepção comum; estímulos de Hunters: passos e grito);
- `CORE/meio.rs` (capacidades).

**Interfaces.** `04` §10; `Intencao` do laboratório.

**Algoritmos**

- **Utilidade:** `U_i = peso_i × curva_i(x_i)`; escolhe `argmax(U_i + inercia × [i == atual])`.
- **Frequência de decisão:**
  - N1: 2 Hz, ou imediata em reflexo;
  - N2a: 0,5 Hz;
  - N2b: 0,1 Hz;
  - N3: sem decisão individual.
- **Estímulos** em `FlatGrid` própria com célula de 64 m; consulta por sentido limitada a K estímulos mais fortes.
- **Atenuação:** `04` §10.
- **Oclusão lógica:** linha de visada amostrada (como `detects`) só para estímulos acima do limiar.
- **Memória:** mapa esparso por célula de 64 m com valência (água +, perigo −) e meia-vida.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Regressão de comportamento conhecido (predador faminto mata presa; voo; subsolo) | os testes V02/V04 de `gameplay_rules` continuam obrigatórios |
| Oscilação | inércia + tempo mínimo por objetivo |
| CPU de estímulos | limite de emissão por marcha (passos 1 por passada, não por quadro) |

**Testes unitários**

- curvas;
- histerese (sem trocar de objetivo duas vezes em 2 s com entradas constantes);
- atenuação;
- memória com decaimento.

**Testes de integração**

- `C01` (predador caçando presa; versão sem contato);
- `C05` (manada fugindo; alarme + coesão atual);
- `C08` (rugidos: resposta lógica);
- `C11` (animal ferido procura abrigo);
- `T-V05-SEM-ONISCIENCIA` (nenhuma decisão usa dado não percebido: auditoria por instrumentação de acessos, como o teste 03 do hunters-codex);
- paridade de tendências com o laboratório em 3 cenários do IA Base V1 (savana, dunas, voo): distribuição dos estados finais dentro de ±15 pontos percentuais.

**Testes visuais.** Gravação de 3 min em N1 com rótulo de objetivo e motivo (modo depuração), para revisão do responsável.

**Benchmarks.** Custo de decisão por criatura (meta ≤ 20 µs); estímulos ativos e consultas por passo; G4 com 200 em N1.

**Critérios objetivos de aprovação**

- `C01`, `C05`, `C08` e `C11` nos critérios de `07`;
- 0 acessos a dados não percebidos;
- paridade de tendências;
- G4.

**Entregáveis.** Módulos de IA, percepção, estímulos e memória; ferramenta `depurar-ia`; gravação de 3 min; `RELATORIO-V05.md`.

**Rollback.** `WH_MEGA_V05=0` volta à cascata atual (o código antigo fica no módulo `legado`).

**Instruções ao implementador.** A ficha é o contrato: se a espécie não declara o bloco, o comportamento não existe. Não crie grupo para solitários. Registre motivo e pontuações para toda decisão em modo depuração.

---

## V06 — Ecossistema vivo

**Objetivo.** Populações se sustentam sozinhas: nascem, crescem, comem, são comidas, adoecem, envelhecem e morrem. Carcaças alimentam necrófagos e decompõem, e o mundo reage às caçadas. Nada disso depende de *respawn*.

**Dependências.** V03, V04, V05.

**Alterações nos contratos de dados.** `Criatura.vida`; `recursos` por célula; `carcacas` com estágio e consumo; eventos `Nascimento`, `Morte{causa}`, `Consumo`, `Decomposicao`, `Migracao`, `ExtincaoLocal`; snapshot `idade?`, `sexo?`, `carcaca?`.

**Escopo — inclui**

- `vida`: `processarDia` com idade, crescimento, maturidade, estação reprodutiva, condição, densidade local, gestação/ovos, nascimento, ninhada, dispersão, senescência, mortalidade juvenil, morte por fome/sede/velhice;
- sexo e parceiros simples (acasalamento por proximidade e condição; casais e famílias ficam na V11);
- recursos por célula (vegetação com rebrota logística, água sazonal simples até a V12);
- cadeia alimentar por `dieta` (matriz predador–presa por massa e preferência);
- carcaças com decomposição, consumo por animais e insetos (`carcaca.js`) e cheiro;
- necrófagos (espécies com `carnica`; detritívoros);
- doenças (contágio, suscetibilidade, limites);
- migração de grupos por qualidade de recurso (`mundo.js:598`) e como fluxo em N3;
- disputa por água, alimento e carcaça **resolvida pelo encontro atual simplificado** (o contato vem na V09);
- controles de equilíbrio e sentinela de extinção;
- consequências das caçadas (memória de perigo por área, efeito no Bestiário).

**Sistemas reaproveitados.** Oráculo `vida.js`, `carcaca.js`, `cupins.js` (só se o responsável quiser cupinzeiros; padrão: não), `populacao.js`, `mundo.js` (migração), `saude.js` (contágio); dados de densidade e grupos de `gameplay-provisorio-v04.json`.

**Arquivos a criar.** `CORE/vida.rs`, `CORE/recursos.rs`, `CORE/carcaca.rs`, `CORE/cadeia.rs`, `CORE/migracao.rs`, `CORE/equilibrio.rs`, `tests/ecossistema_v06.rs`, `BR/tools/relatorio-populacao/` (série temporal por espécie e célula → CSV/PNG), `RELATORIO-V06.md`.

**Arquivos a modificar.** `CORE/populacao.rs` (as taxas simples da V03 dão lugar à `vida`), `CORE/game.rs` (carcaças e remoção), `CORE/ia/utilidade.rs` (reproduzir, migrar), `CORE/bestiary.rs` (avistamentos de filhotes e carcaças, se o responsável quiser).

**Algoritmos**

1. **Dia ecológico:** `processarDia` por indivíduo completo e por classe nos agregados. O processamento é fatiado.
2. **Fertilidade dependente da densidade:** `p = p0 × condicao × max(0, 1 − densidade_local / K_celula)`. `K` vem da biomassa-base × estação × fração consumida.
3. **Recursos:** `V(t+1) = V + r × V × (1 − V/Vmax) − consumo`.
4. **Carcaça:** massa inicial = massa do animal; três saídas contabilizadas (animais, insetos, apodrecimento); estágios com cheiro decrescente; abates de Hunters entram igual.
5. **Migração:** líder avalia células vizinhas pela utilidade de recurso − risco; em N3, fluxo proporcional ao gradiente de qualidade.
6. **Sentinela:** população regional < limiar → evento `ExtincaoLocal`, **sem reposição**.
7. **Memória de perigo:** cada morte por Hunter aumenta o "medo" da célula para a espécie (decai em dias), o que entra na utilidade de forrageio.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Ciclos explosivos ou extinções | `C13` com 3 sementes × 365 dias ecológicos acelerados antes de liberar; parâmetros só nos dados |
| Doença que extermina | teto de prevalência por doença em `07`; morte por doença com chance limitada |

**Testes unitários**

- `processarDia` com paridade de resultados discretos com o laboratório numa população fixa (mesmas sementes);
- recursos;
- carcaça com conservação de massa (entrada = soma das saídas ± 1e-6).

**Testes de integração**

- `C13` (equilíbrio prolongado);
- `C14` (escassez);
- `C15` (migração);
- `C16` (reprodução);
- `C03` (disputa por carcaça; simplificada);
- `C01` completo;
- `T-V06-SEM-RESPAWN` (contador de criações fora de nascimento, povoamento inicial e materialização = 0).

**Testes visuais.** Relatório de população (gráficos) por 365 dias; gravação de necrófagos numa carcaça.

**Benchmarks.** Custo do dia ecológico fatiado (pior passo ≤ 50 ms); RAM com populações de 1 ano.

**Critérios objetivos de aprovação**

- `C13`: nenhuma espécie com tendência de extinção nem de crescimento > 3× em 365 dias em 3 de 3 sementes, sem Hunters;
- com caça moderada (cenário), queda local e recuperação documentadas;
- conservação de massa em 100 % das carcaças;
- `T-V06-SEM-RESPAWN` = 0;
- G4.

**Entregáveis.** Módulos de vida, recursos, carcaça, cadeia, migração e equilíbrio; relatório de população (365 dias, 3 sementes); `RELATORIO-V06.md`.

**Rollback.** `WH_MEGA_V06=0` volta às taxas simples da V03 (populações estáveis por taxa média).

**Instruções ao implementador.** Calibre só por dados (`especies-v05`) e documente cada mudança de parâmetro no relatório com o antes e depois de `C13`. Não adicione reposição "temporária".

---

## V07 — Locomoção, animação e orçamento visual

**Objetivo.** O movimento transmite peso e naturalidade, sem patas deslizando, sem rotação instantânea e sem corpos sobrepostos. O servidor e o cliente compartilham o contrato de animação, o combate ganha as trilhas de contato e o cliente sustenta 200 criaturas visíveis.

**Dependências.** V02, V05.

**Alterações nos contratos de dados.** perfil ganha `movimento.marchas` e `giroMaxRadS`; arquivos `trilhas/*.bin`; snapshot `anim?`.

**Escopo — inclui**

- **Servidor**
  - marchas por espécie com velocidades medidas da passada dos clipes;
  - aceleração e frenagem por porte;
  - taxa máxima de giro por marcha; giro parado e curva andando por clipes, com histerese (piloto de luta);
  - separação de corpos em N1: caixas orientadas dos troncos + cápsulas; separação para quem avançou;
  - contrato `anim` no snapshot;
  - movimentação de animal ferido (mobilidade escolhe marcha e clipe).
- **Ferramentas**
  - `trilhas-contato` (GLB → `.bin`);
  - `passada` (GLB → velocidades por clipe);
  - `orcamento-glb` como *gate* de assets **novos**.
- **Cliente**
  - `timeScale` por velocidade;
  - inercialização entre clipes (porte de `labs/hunters`, RUNTIME-E3);
  - âncora dos pés de apoio na troca;
  - IK de dois ossos nos pés no LOD0 com adaptação ao terreno;
  - fusão de malhas por GLB (porte de `labs/criaturas-v01/cena/fundir.js`);
  - *pooling* de atores;
  - revisão de LOD de animação;
  - culling de faces traseiras auditado nos materiais.
- **Escala:** atingir as metas de cliente de `07` §3 com 200 criaturas visíveis.

**Não inclui:** troca de GLB aprovado; clipes novos (trilha artística); combate (V09).

**Sistemas reaproveitados**

- `labs/criaturas-v01/movimento/` (`passada.mjs`, `repertorio.mjs`, `executor.mjs`);
- `labs/criaturas-v01/cena/luta.js` (giro por clipes, âncora dos pés, separação) e `colisao.mjs`;
- `labs/criaturas-v01/cena/fundir.js` (fusão);
- `labs/hunters/docs/RUNTIME-E3.md` (inercialização, `footContacts`);
- marcadores de passo do laboratório de áudio;
- `CLI/actors.ts` (LOD 28/75 m, pré-carga, mixer por distância);
- `visual.ts` (oclusão).

**Arquivos a criar**

- `CORE/marchas.rs`, `CORE/separacao.rs`, `CORE/anim.rs`;
- `BR/tools/passada/`, `BR/tools/trilhas-contato/`;
- `BR/data/trilhas/*.bin` (só para os clipes de ataque das espécies-piloto: arumbar, sirocauro, varrisco);
- `CLI/anim/inercia.ts`, `CLI/anim/ik-pes.ts`, `CLI/anim/fusao.ts`, `CLI/anim/pool.ts`;
- `tests/locomocao_v07.rs`;
- `RELATORIO-V07.md`.

**Arquivos a modificar.** `CORE/mover.rs` (aceleração, giro), `CORE/creature.rs` (escolha de marcha e clipe lógico), `CLI/actors.ts` (contrato `anim`), `CLI/contracts.ts`, `SRV/main.rs` (serialização `anim`).

**Interfaces.** `04` §9, §12, §13.

**Algoritmos**

- **Marcha:** dada a velocidade desejada `v*`, escolher a marcha cuja faixa `[0,8·v_clipe; 1,25·v_clipe]` contém `v*`; senão, saturar na marcha mais próxima.
- **Giro:** `dψ/dt ≤ giroMax(marcha)`. Acima disso desacelera e usa o clipe de curva; parado usa giro parado. Histerese de 10° para entrar e sair.
- **Separação:**
  - SAT para caixas orientadas;
  - segmento-segmento para cápsulas;
  - correção aplicada a quem teve deslocamento no passo, proporcional ao inverso da massa só entre dois que avançam;
  - limite por passo para não criar picos.
- **IK:** dois ossos (coxa–canela ou úmero–rádio) com alvo na altura do terreno sob o pé em apoio; só LOD0; desliga em salto e voo.
- **Fusão:** agrupar malhas do mesmo material e esqueleto numa única `SkinnedMesh` por LOD.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Clipes faltando (curva, giro, manquejar) em muitas espécies | o repertório do `lab-v01` tem 30 clipes novos no Varrisco; para as demais, usar fallback com taxa de giro baixa + andar e registrar a pendência como trilha artística |
| Fusão quebra materiais | fundir só com material compatível e comparar captura antes/depois |
| IK caro | só LOD0 e orçamento por quadro |

**Testes unitários**

- escolha de marcha;
- limite de giro;
- SAT e cápsulas;
- leitura e validação de trilhas (SHA do GLB).

**Testes de integração**

- `C12` (completo, com clipes disponíveis);
- `C20` (parte visual);
- `T-V07-PES` (deslize de pé de apoio);
- `T-V07-GIRO` (nenhum giro acima de 1,05 × giroMax);
- `T-V07-SOBREPOSICAO` (troncos ≤ 0,05 m; cápsulas ≤ 0,10 m no p99).

**Testes visuais**

- Gravação lado a lado antes/depois: andar → correr → frear → curva → giro parado, em 3 espécies (pequena, média, grande).
- Rebanho de 30 cruzando terreno irregular.
- Responsável aprova.

**Benchmarks**

- Cliente com 200 criaturas visíveis em Iris Xe (ou máquina equivalente declarada):
  - quadro p95/p99;
  - *draw calls*;
  - ms de `mixer.update`;
  - ms de IK;
  - memória de GPU estimada pelos *buffers*.
- Servidor: custo da separação por par.

**Critérios objetivos de aprovação**

- `T-V07-PES`: p95 do pé de apoio ≤ 0,3 m/s e pico ≤ 2 m/s fora de impactos (o piloto mediu p95 0,2–1,2 m/s, com picos de 39 m/s);
- `T-V07-GIRO` e `T-V07-SOBREPOSICAO` passam;
- cliente: p95 do quadro ≤ 16,7 ms com 200 criaturas no cenário de referência;
- *draw calls* de criaturas ≤ 1 por criatura por LOD após a fusão;
- relatório de orçamento de triângulos atualizado;
- G4–G6.

**Entregáveis.** Módulos de marchas, separação e animação; ferramentas `passada`, `trilhas-contato`, `orcamento-glb`; trilhas das espécies-piloto; módulos de cliente; gravações antes/depois; roteiro de benchmark para Iris Xe; `RELATORIO-V07.md`.

**Rollback.** *Flags* de cliente (`?anim=legado`) e de servidor (`WH_MEGA_V07=0`) voltam à locomoção atual. As trilhas ficam sem uso.

**Instruções ao implementador.** Não edite GLBs. Toda medida de deslize e giro sai de instrumento (como o piloto faz em `porCausa`), não de impressão visual. Se a meta de FPS não for atingida, relate com medições e proponha a próxima técnica (VAT ou impostores para LOD2) como [HIPÓTESE], sem adotá-la sem teste.

---

## V08 — Áudio do jogador

**Objetivo.** O jogador ouve o mundo de forma espacial e coerente com o que a IA "ouve": rugidos, chamados, alarmes, dor, ameaça, filhotes, passos, impactos, água e vegetação. Com controle de custo e sem afetar a simulação.

**Dependências.** V01, V05, V07 (sons de combate entram na V09 pelos mesmos eventos).

**Alterações nos contratos de dados.** nenhum no servidor (salvo evento faltante); manifesto de banco de sons no cliente.

**Escopo — inclui**

- porte de `MotorAudio` e dos marcadores para TypeScript no cliente;
- banco de sons por espécie a partir dos manifestos;
- eventos do servidor (`Vocalizacao`, `Contato`, `Morte`, `Ferimento`) → sons;
- passos, respiração e foley pelos marcadores dos clipes, com variação por superfície (Provedor: água, vegetação, areia, neve, rocha);
- oclusão (relevo) com passa-baixa;
- ambiente por classe de bioma (reverberação simples);
- virtualização;
- carga sob demanda;
- prioridades;
- configurações (volume e desligar);
- Modo Econômico e segundo plano com áudio opcional;
- reconciliação de pipelines: masters em `assets/audio/creatures/<espécie>/vNN/`, kit como camada provisória;
- licença CC0 preservada.

**Não inclui:** sons novos (trilha artística); música.

**Sistemas reaproveitados**

- `labs/audio-criaturas/src/audio.js`, `src/marcadores.js`, `manifest/kit.json`, `manifest/especies/*.json`;
- `labs/criaturas-v01/som` (60 espécies);
- rugido do Varrisco v01 (`ccr-34ad9db8-fk6cxc`), só se aprovado;
- `visual.ts` `rayBlocked` para oclusão.

**Arquivos a criar**

- `CLI/audio/motor.ts`, `CLI/audio/marcadores.ts`, `CLI/audio/banco.ts`, `CLI/audio/oclusao.ts`, `CLI/audio/ambiente.ts`;
- `BR/tools/audio-pacote/` (gera o pacote de áudio do cliente a partir dos manifestos; valida formatos, níveis RMS e SHA);
- `BR/client/public/audio/` (gerado, não versionar binários duplicados sem necessidade: decidir com o responsável se o pacote entra no repositório ou no portátil);
- `RELATORIO-V08.md`.

**Arquivos a modificar.** `CLI/scene3d.ts` (ouvinte na câmera), `CLI/actors.ts` (marcadores por ator), `CLI/economic.ts` (áudio opcional), `CLI/settings.ts`, `CLI/contracts.ts` (eventos), servidor só se faltar algum evento.

**Interfaces.** `04` §10, §14.

**Algoritmos**

- **Prioridade por voz:** `prioridade_categoria × ganho_estimado(dist)`; acima do limite, rouba a voz de menor prioridade (laboratório).
- **Virtualização:** fontes fora do raio ou abaixo de −60 dB não criam nó; reentram pelo tempo decorrido do clipe.
- **Oclusão:** 3 raios por fonte relevante com orçamento por quadro e resultado em cache (como a oclusão visual); oclusão → corte do passa-baixa em 800 Hz e −6 dB.
- **Ambiente:** um `ConvolverNode` por classe (aberto, floresta, caverna) com IR procedural curta, por envio.
- **Sincronização:** o som do contato sai **do evento do servidor** no `t` do contato, com o ponto do contato; passos saem do marcador no quadro em que a fase cruza (intervalo semiaberto, como no laboratório).

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Política de *autoplay* dos navegadores | iniciar o `AudioContext` no primeiro gesto do jogador |
| Memória de áudio decodificado | carga por proximidade + descarte com contagem de referências |
| Dois pipelines incompatíveis | o pacote converte para um formato único (OGG/Opus 48 kHz ou 22,05 kHz conforme o responsável); master nunca é sobrescrito |

**Testes unitários**

- port de `test/marcadores.test.mjs` (9/9 no laboratório) para o cliente;
- roubo de voz;
- virtualização;
- cálculo de oclusão.

**Testes de integração**

- `C08` (versão audível);
- `T-V08-SINCRONIA`: desvio entre o instante do evento de contato e o início do som ≤ 1 quadro (16,7 ms) em 95 % dos casos, medido por instrumento;
- `T-V08-SEM-EFEITO-NA-SIM`: *digest* igual com o áudio ligado e desligado.

**Testes visuais e auditivos.** Gravação com som de 3 situações (alarme de manada, rugido territorial, passos na água) para **escuta do responsável**. Até a escuta, a aprovação artística fica "pendente".

**Benchmarks.** ms de áudio por quadro (meta ≤ 1 ms no *thread* principal); vozes ativas e virtuais; memória decodificada (meta ≤ 64 MB); carga de rede de áudio por minuto de jogo.

**Critérios objetivos de aprovação**

- `T-V08-*` passam;
- limite de vozes nunca excedido;
- sem som de contato fora do `Acerto` (regra do contrato);
- G5/G6;
- **aprovação artística separada** pelo responsável.

**Entregáveis.** Módulos de áudio do cliente; ferramenta `audio-pacote`; gravações para escuta; `RELATORIO-V08.md`.

**Rollback.** O áudio é uma camada do cliente: `?audio=0` ou configuração. O servidor não muda.

**Instruções ao implementador.** Não diga que um som está bom: diga que foi verificado por instrumento e aguarda escuta. Não sobrescreva masters. Siga a convenção de pastas do `assets/audio/README.md`.

---

## V09 — Combate entre criaturas

**Objetivo.** Confrontos orgânicos, legíveis e anatômicos entre animais, que nem sempre terminam em morte, com o mesmo resolvedor que Hunters usarão.

**Dependências.** V04, V05, V06, V07 (V08 para o som).

**Alterações nos contratos de dados.** `Encontro` persistido; eventos `EncontroFase`, `Contato`, `Ceder`; `calibracao-n2/*.json`; `Requisicao`/`Saida` inalterados.

**Escopo — inclui**

- `encontros`: porte do `encontros-rs` para o workspace (crate `wh-encontros` ou módulo `CORE/encontros/`), com fases dos clipes compiladas no perfil;
- `contato` (N1) por trilhas × cápsulas com armadura, raspão, desvio, erro com folga e linha sólida;
- resolvedor de fases (N2) calibrado por varredura de N1;
- agregado (N3);
- **comportamentos:**
  - avaliação do adversário (força relativa = f(massa, saúde, fôlego, experiência, armas));
  - intimidação, ameaça e rugido (ataque `ritual` + estímulo);
  - aproximação cautelosa, circulação, controle de distância;
  - investida, ataques, esquiva, recuo, contra-ataque, perseguição;
  - defesa de filhotes (mãe e pai; a defesa coletiva fica na V11);
  - disputa por carcaça, fuga, ceder ou desistir;
- desequilíbrio e queda por impulso (só investidas);
- elemental/veneno onde a ficha declarar;
- eventos `EncontroFase` e `Contato` → animação, som e VFX no cliente (sangue e marca no ponto do contato);
- anti-padrões de `03` §6.4 medidos.

**Não inclui:** Hunters (V10), grupos (V11).

**Sistemas reaproveitados**

- `labs/criaturas-v01/encontros-rs` (**6/6 e 505/505 verificados**), `encontros/matriz.json`;
- `cena/luta.js` (estilos, decisão por folga e ângulo, fôlego, reação, esquiva, ceder);
- `cena/colisao.mjs`;
- vídeos e medições do piloto como referência;
- `eco/combate.js` (regiões e cápsulas) e `eco/tatica.js`.

**Arquivos a criar**

- `CORE/encontros/{mod,fases,resolver_n2,agregado_n3}.rs`, `CORE/contato.rs`, `CORE/ia/luta.rs` (compromisso de luta);
- `BR/data/trilhas/*.bin` para as espécies liberadas;
- `BR/data/calibracao-n2/*.json` (gerado pela varredura de N1);
- `tests/combate_v09.rs`;
- `BR/tools/varredura-luta/` (roda N sementes em N1 no servidor e exporta as métricas do piloto);
- `CLI/vfx/contato.ts`;
- `RELATORIO-V09.md`.

**Arquivos a modificar.** `CORE/game.rs` (`resolve_creature_attack` para criaturas × criaturas via encontros; predação passa a usar encontros), `CORE/ia/*`, `CLI/actors.ts` (fases), `CLI/audio/*` (sons de contato).

**Algoritmos**

1. **Contato:**
   - para cada encontro em `Janela`, varrer as amostras da arma entre `t−dt` e `t` em S subpassos (S = ceil(velocidade × dt / raio_min));
   - testar contra as cápsulas do alvo na pose interpolada;
   - o primeiro contato decide; armadura → `Desvio`;
   - `vn ≥ vn_min` → `Acerto`, senão `Raspao`;
   - `linha_livre` falsa → `Erro`.
2. **Dano:** `dano_base × f(vn) × fator_regiao × (1 − protecao)`, limitado ao teto do ataque (piloto).
3. **Calibração N2:**
   - para cada par de espécies e contexto liberados, rodar 40 sementes em N1;
   - registrar a distribuição de resultados por reação;
   - gravar a tabela usada pelo `resolver_n2` (que mantém o contrato `Requisicao`/`Saida`).
4. **Ceder ou desistir:**
   - limiar de vida por espécie (perfil), tempo máximo de disputa, utilidade de fuga > utilidade de luta;
   - o vencedor ameaça uma vez e não persegue no contexto `territorio`.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Precisão das trilhas a 30 Hz | paridade com o `luta.js` ≥ 95 %; aumentar a taxa nos clipes rápidos |
| Desequilíbrio (o arumbar vence 26/40) | parâmetros nos dados; aprovação do responsável |
| Liberar para o catálogo cedo demais | liberar só espécies com trilhas validadas e vídeo aprovado |

**Testes unitários**

- varredura de amostras;
- SAT;
- dano por região;
- `resolver_n2` com a matriz (505/505);
- ledger de fase (sem resolver duas vezes).

**Testes de integração**

- `C01`–`C04` com contato;
- `C20` (grandes confrontos: 10 encontros simultâneos em N1);
- `T-V09-PARIDADE-LUTA` (sementes 29, 32 e 1–40);
- `T-V09-SEM-DANO-SEM-CONTATO`;
- `T-V09-ANTI-PADROES` (métricas de `03` §6.4).

**Testes visuais.** Regravar no cliente da Build Real as duas lutas do piloto (s29, s32) e uma disputa por carcaça. O responsável compara com os vídeos do laboratório.

**Benchmarks.** Custo por encontro ativo em N1 (meta ≤ 50 µs por passo); 10 encontros simultâneos dentro de G4.

**Critérios objetivos de aprovação**

- 0 dano sem contato em todas as sementes;
- troncos ≤ 0,05 m; cápsulas ≤ 0,10 m no p99;
- paridade ≥ 95 % com o piloto;
- nenhum ataque sem `sinal + antecipacao` ≥ mínimo do porte (proposta: 0,25 s pequeno, 0,4 s médio, 0,6 s grande);
- repetição: o mesmo ataque, 3 vezes seguidas, em < 5 % das sequências;
- ≥ 30 % dos confrontos territoriais terminam sem morte (pedido: "nem toda luta termina em morte"; valor proposto);
- G4.

**Entregáveis.** `encontros` e `contato` no servidor; trilhas e tabelas de calibração; ferramenta `varredura-luta`; VFX de contato; regravações s29/s32; `RELATORIO-V09.md`.

**Rollback.** `WH_MEGA_V09=0` volta à predação simples (V06). Os encontros pendentes são cancelados com evento explícito (não silencioso).

**Instruções ao implementador.** Comece pelo par-piloto. Só amplie com aprovação. O contrato `Requisicao`/`Saida` não muda de semântica. O som de contato só no `Acerto`.

---

## V10 — Hunter × criatura

**Objetivo.** Caçadas com a leitura, o peso e a tensão de Monster Hunter, com Hunters autônomos que decidem bem. Preservando morte permanente e resgate.

**Dependências.** V09 (e V04 para a saúde do Hunter).

**Alterações nos contratos de dados.** repertório de armas por nível nos dados; eventos de Hunter (`HunterCaido` etc.) estruturados; `combat::strike` vira legado.

**Escopo — inclui**

- **Repertório do Hunter por arma × nível:** golpes leves e pesados, bloqueio (arma ou escudo), esquiva com deslocamento, contra-ataque na recuperação da criatura, fadiga e fôlego.
- **Combate:**
  - ataques a partes do corpo: escolha de região guiada pelo Conhecimento de Monstros, sem onisciência;
  - ferimentos progressivos, sangramento, fraturas, atordoamento e quedas (V04);
  - armadilhas existentes integradas aos encontros (imobilização abre janela);
  - ataques furtivos: aproximação agachada não detectada dá bônus de abertura;
  - perseguições; combate cooperativo.
- **IA tática do Hunter** (utilidade sobre observáveis):
  - escolher o alvo;
  - avaliar o risco (dano esperado × vida, conhecimento da espécie, fôlego, ferimentos);
  - procurar oportunidades (fase de recuperação, criatura presa ou ferida);
  - defender-se; proteger aliados (atrair a atenção, interpor); recuar;
  - ajudar feridos (Primeiros socorros);
  - coordenar (papéis por expedição: atacante, flanqueador, armadilheiro);
  - usar a estratégia da arma (lança mantém distância; espadão pune a recuperação);
  - abandonar caçadas inviáveis.
- **Substituição de `combat::strike`** atrás de *flag*, com teste de paridade de regressão.

**Não inclui:**

- **montaria** (subir nas costas da criatura) e **laço**: inexistentes em código e em clipes. Propor como extensão após a V13 [DECISÃO-DIRETOR];
- PvP (V13).

**Esboço para montaria e laço** (extensões pós-V13; só com aprovação [DECISÃO-DIRETOR]):

- **Laço:** ação do Hunter com alcance e trilha própria (corda como segmento); o contato com o pescoço ou um membro cria um encontro de **contenção**, uma disputa de fôlego entre a massa da criatura e a força somada dos Hunters que seguram; o sucesso abre uma janela de imobilização (como as armadilhas atuais).
- **Montaria:** flag `montavel` no perfil (porte grande, cápsula dorsal acessível); o Hunter salta de um ponto elevado ou durante uma queda da criatura; o estado `Montado` prende o Hunter à cápsula dorsal; a criatura usa clipes de "sacudir" (compromisso de defesa) e o Hunter ataca a região dorsal com fôlego decrescente.
- **Ambos exigem clipes novos** (trilha artística) e cenários próprios. Não implementar antes da aprovação.

**Sistemas reaproveitados**

- Build Real: `hunter.rs`, `game.rs` (`maybe_engage`, `step_hunter`, armadilhas, resgate, mortes, conhecimento);
- `labs/hunters` (PVE D1–D5 aprovadas, `modoCacada`, rig v13, inercialização);
- `labs/hunters-codex` (bloqueio, esquiva, fadiga, rendição, aliados sem fogo amigo, persistência no meio do conflito: os 24 cenários como especificação);
- `eco/tatica.js`;
- V09 (encontros e contato).

**Arquivos a criar**

- `CORE/hunter_ia/{mod,tatica,papeis,risco}.rs`, `CORE/armas.rs` (repertório por arma e nível a partir dos dados);
- `BR/data/trilhas/hunter-*.bin` (clipes de ataque do GLB do Hunter em uso);
- `tests/hunter_v10.rs` (port dos cenários relevantes do hunters-codex);
- `RELATORIO-V10.md`.

**Arquivos a modificar.** `CORE/game.rs` (engajamento pelos encontros; `hunter_strike` → encontro), `CORE/combat.rs` (legado atrás de *flag*), `CORE/data.rs` (armas), `CLI/actors.ts` (clipes do Hunter por fase).

**Algoritmos**

- **Utilidade tática:** ações {atacar(região), bloquear, esquivar, reposicionar, recuar, ajudar(aliado), armar armadilha, gritar/atrair, abandonar}.
- **Pontuação** = benefício esperado − risco × aversão (personalidade).
- **Observáveis:** fase do ataque da criatura (sinal/antecipação visíveis), distância, ferimentos visíveis, conhecimento.
- **Coordenação:** um plano por expedição com papéis e posições angulares em volta do alvo (sem sobreposição; separação V07).
- **Abandono:** risco acumulado > limiar **ou** nenhum dano efetivo em T segundos **ou** fôlego e vida baixos → recuar e reagrupar; persistindo, abortar a caçada (evento).
- **Resgate:** a lógica atual é preservada, e a derrubada sai da `Saude`.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Clipes do Hunter insuficientes (o GLB em uso tem 105 clipes; o rig v13 tem 12 no laboratório) | mapear o repertório para os clipes existentes; lacunas viram pendência artística |
| Mudança de balanceamento | os 7 testes de `gameplay_rules` e a paridade com a Alpha atrás de *flag* até aprovação |

**Testes unitários.** Utilidade tática; escolha de região; abandono; papéis.

**Testes de integração**

- `C09` (Hunter × criatura);
- `C10` (grupo × criatura grande);
- `T-V10-RESGATE-PERMADEATH` (regras atuais intactas);
- `T-V10-SEM-FOGO-AMIGO` (port do cenário 14 do codex);
- `T-V10-PERSISTE-NO-MEIO` (port do cenário 17).

**Testes visuais.** 3 caçadas gravadas (Varrisco, uma criatura grande, uma com armadilha), com rótulo das decisões do Hunter, para o responsável.

**Benchmarks.** Custo de decisão tática por Hunter (meta ≤ 50 µs); 8 Hunters + 1 criatura grande + 4 menores em N1 dentro de G4.

**Critérios objetivos de aprovação**

- 0 dano sem contato;
- Hunters não atacam durante a própria recuperação;
- ≥ 80 % das esquivas do Hunter iniciadas **depois** do sinal (leitura, não onisciência) e **antes** do contato;
- abandono ocorre em 100 % dos casos do cenário inviável;
- resgate e morte permanente idênticos à regra atual;
- G4.

**Entregáveis.** IA tática do Hunter; repertório de armas; trilhas do Hunter; ports dos cenários do codex; 3 caçadas gravadas; lista de lacunas de clipes; `RELATORIO-V10.md`.

**Rollback.** `WH_MEGA_V10=0` volta ao `combat::strike`.

**Instruções ao implementador.** O jogador não controla golpes (R7). Toda decisão do Hunter usa só o que ele percebeu e o conhecimento do Bestiário.

---

## V11 — IA social

**Objetivo.** Comportamentos coletivos plausíveis, **só** em espécies cujas fichas os declaram.

**Dependências.** V05, V06, V09.

**Alterações nos contratos de dados.** `Criatura.social` (grupo, papel, rank) e relações; `PopulacaoCelula`/compactas guardam o grupo.

**Escopo — inclui**

- grupos: manadas, bandos, matilhas, casais, famílias, colônias;
- liderança por dominância, hierarquia (rank), sentinela em rodízio (`social.js`);
- comunicação: chamados de contato, alarme e reunião (estímulos);
- proteção de filhotes e defesa coletiva;
- caça cooperativa (papéis perseguidor, flanqueador e emboscador, só onde a ficha declarar);
- fuga coletiva;
- dispersão de jovens (`vida.js` `dispersar`) e reagrupamento;
- competição entre indivíduos (acasalamento e rank por encontros ritualizados);
- relações individuais (`relacoes.js`: família, parceiros, rivais, conhecidos).

**Sistemas reaproveitados.** `eco/social.js`, `eco/relacoes.js`, coesão de bando atual da Build Real (substituída pelo líder real), V09 (encontros).

**Arquivos a criar.** `CORE/social.rs`, `CORE/relacoes.rs`, `CORE/ia/social.rs`, `tests/social_v11.rs`, `RELATORIO-V11.md`.

**Arquivos a modificar.** `CORE/ia/*`, `CORE/vida.rs` (dispersão e famílias), `CORE/populacao.rs` (grupo em compactas).

**Algoritmos**

- O grupo guarda **só** papéis e composição, **nunca** informação de ameaça; a ameaça circula por estímulos (regra do `social.js`).
- **Caça cooperativa:** atribuição de papéis por posição relativa à presa e ao vento; cerco por setores angulares.
- **Fuga coletiva:** direção = média ponderada das fugas percebidas + coesão.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Solitários agrupando | teste que falha se uma espécie sem bloco `social` tiver vínculo |
| Custo de coesão | vizinhos limitados a K pela grade espacial |

**Testes unitários.** Eleição de líder por dominância; rodízio de sentinela; atribuição de papéis na caça; vínculo só com bloco `social`.

**Testes de integração.** `C05`, `C06`, `C07` completos; `T-V11-SOLITARIO-NUNCA-AGRUPA`.

**Testes visuais.** Manada em fuga; matilha cercando; defesa de filhote.

**Benchmarks.** Custo social por grupo e por membro; 10 grupos de 20 em N1 dentro de G4.

**Critérios objetivos de aprovação**

- `T-V11-SOLITARIO-NUNCA-AGRUPA` = 0 violações;
- `C05`: ≥ 90 % do grupo foge em ≤ 3 s após o alarme da sentinela;
- `C06`: taxa de sucesso cooperativa > solitária na mesma espécie e cenário (40 sementes);
- `C07`: defesa iniciada em ≥ 80 % das ameaças percebidas ao filhote;
- G4.

**Entregáveis.** Módulos social e de relações; gravações; `RELATORIO-V11.md`.

**Rollback.** `WH_MEGA_V11=0` volta à coesão simples.

**Instruções ao implementador.** A ficha manda. Na dúvida sobre o comportamento social de uma espécie, pergunte ao responsável, não invente.

---

## V12 — Ambiente dinâmico e novo continente

**Objetivo.** Clima, estações, água, vegetação, abrigos e relevo moldam o comportamento. O clima é universal, e a arquitetura é provada no novo continente.

**Dependências.** V02, V05, V06; dependência externa: dados físicos publicados do novo continente.

**Alterações nos contratos de dados.** `climate` sai do `world-state` (migração); meio `agua`; `ProvedorMundo` ganha `NovoContinente`.

**Escopo — inclui**

- clima como função determinística do relógio universal + semente global (corrige BUG-05; cumpre R4); estações;
- recursos sazonais (seca, cheia, neve) nas células;
- neblina, temperatura (custo de energia, busca de sombra ou abrigo);
- tempestades de areia e nevascas (`Effects` existentes) nas decisões;
- abrigo e cavernas como objetivos e covis;
- rios e lagos como barreira ou meio;
- meio `agua` (natação) para espécies com o bloco `aquatico`;
- `weatherfx.ts` consumindo o clima universal;
- adaptador `NovoContinente` **quando** houver dados físicos publicados pela produção; até lá, prova no `Sintetico` de 870 km².

**Não inclui:** produzir dados do continente; editar `New Word/`.

**Sistemas reaproveitados.** `climate.rs` (algoritmo de nós, interpolação, efeitos), `clock.rs`, `meio.rs`, `weatherfx.ts`, Provedor (V02).

**Arquivos a criar.** `CORE/ambiente/clima_universal.rs`, `CORE/ambiente/estacoes.rs`, `CORE/mundo/novo_continente.rs` (quando houver dados), `CORE/meio_agua.rs`, `tests/ambiente_v12.rs`, `RELATORIO-V12.md`.

**Arquivos a modificar.** `CORE/climate.rs` (frentes por janela de tempo, sem estado por instância), `CORE/game.rs` (o clima sai do `GameState`, com migração), `CORE/recursos.rs`, `CORE/ia/utilidade.rs` (abrigo e sombra), `CLI/weatherfx.ts`.

**Algoritmos**

- **Frentes:**
  - a janela `k = floor(t_universal / Δ)` gera frentes com `XorShift32(semente_global ^ k)`;
  - posição = origem + vento × (t − t_k);
  - umidade perdida ao cruzar montanhas pela integral ao longo da reta no mapa de relevo de baixa resolução (pré-computado no Provedor).
- **Estado no instante t:** só depende de `t` e da semente. Qualquer instância calcula o mesmo céu.

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Custo de recalcular o clima | cache por célula e por minuto universal |
| Sem dados do novo continente | o critério de aceite usa o sintético; o adaptador real é uma subtarefa condicionada à dependência externa |

**Testes unitários.** Frente por janela de tempo é função pura de (t, semente); estações; rebrota sazonal; meio `agua` (entrar/sair, velocidade).

**Testes de integração**

- `C14` (escassez sazonal);
- `C15` (migração sazonal);
- `C11` (abrigo em tempestade);
- `T-V12-CLIMA-UNIVERSAL` (duas instâncias com tempos simulados diferentes veem o mesmo clima no mesmo instante universal; instância congelada por 3 h volta ao clima atual);
- `T-V12-SEM-HEX` (todos os cenários rodam no sintético).

**Testes visuais.** Ciclo de tempestade com fauna buscando abrigo; travessia de rio.

**Benchmarks.** Custo do clima por consulta (com cache); G4.

**Critérios objetivos de aprovação**

- `T-V12-*` passam;
- nenhum símbolo do mapa de hexágonos referenciado fora do adaptador `Mapa272` (verificação estática por busca);
- G4.

**Entregáveis.** Clima universal, estações, meio aquático, adaptador (ou interface + pendência) do novo continente; `RELATORIO-V12.md`.

**Rollback.** `WH_MEGA_V12=0` volta ao clima por instância (o estado antigo é preservado na migração).

**Instruções ao implementador.** Não toque nos arquivos do novo continente. Se não houver dados físicos publicados, entregue o adaptador como interface + testes no sintético e registre a pendência.

---

## V13 — Hunter × Hunter (PvP) e consolidação

**Objetivo.** O núcleo de combate entre Hunters com a referência de Kenshi, reaproveitando o resolvedor comum. Mais a consolidação de estabilidade e de capacidade da mega atualização.

**Dependências.** V10 (V12 para a consolidação).

**Alterações nos contratos de dados.** eventos `Aparo`, `Bloqueio` (como resultados de `Contato`); ordens de treino/duelo.

**Escopo — inclui**

- **PvP:**
  - aparo entre lâminas (segmento × segmento, `PVP-APARO-LAMINA.md`);
  - bloqueio, iniciativa (*slot* de ataque), contra-ataque;
  - *hitstop* como atraso de fase determinístico (0,10 s no laboratório);
  - movimentação, posicionamento e distância de combate;
  - animações (clipes do Hunter);
  - ferimentos (V04) e fadiga;
  - duelos e confrontos **dentro da instância** (treino entre Hunters do jogador; Hunters rivais controlados pela IA, se o responsável aprovar) — PvP entre contas fica pronto só no núcleo [DECISÃO-DIRETOR].
- **Consolidação:**
  - `C21` e `C22` (8 h e 24 h);
  - relatório de capacidade com medições por instância e projeção (marcada como estimativa) para 1.000 jogadores com a proposta de *shard*;
  - regressão completa `C01`–`C22`.

**Sistemas reaproveitados.** `labs/hunters` (aparo, *hitstop*, iniciativa, 127/127), `labs/hunters-codex` (duelo, rendição, retirada por fadiga, equipes), V09/V10.

**Arquivos a criar.** `CORE/pvp/{aparo,iniciativa}.rs`, `tests/pvp_v13.rs`, `BR/tools/soak/` (execução longa com coleta de métricas), `RELATORIO-V13.md`, `RELATORIO-CAPACIDADE.md`.

**Arquivos a modificar.** `CORE/contato.rs` (teste lâmina × lâmina), `CORE/hunter_ia/*` (duelo), `CORE/game.rs` (ordens de treino/duelo).

**Riscos e mitigação**

| risco | mitigação |
|---|---|
| Expectativa de PvP entre contas | declarar fora do escopo e registrar a dependência |
| Testes de 24 h no ambiente do implementador | aceleração de tempo + uma execução real de 8 h |

**Testes unitários.** Interseção segmento × segmento da lâmina; *slot* de iniciativa; *hitstop* como atraso de fase.

**Testes de integração**

- `T-V13-APARO`, `T-V13-INICIATIVA`, `T-V13-HITSTOP-DETERMINISTICO`;
- ports dos cenários 07, 08, 10, 13, 20 e 21 do hunters-codex;
- `C21`, `C22`.

**Testes visuais.** 3 duelos gravados (espada × espada, lança × espada, espadão × espada).

**Benchmarks.** B6 (longa duração), B8 (capacidade), B1/B2 finais comparados com a linha de base da V01.

**Critérios objetivos de aprovação**

- aparo só com contato real entre segmentos;
- *hitstop* não altera o *digest* entre execuções;
- `C22`: 8 h sem crescimento de RAM > 5 % após a primeira hora, sem vazamento de ids e sem violação de invariantes;
- regressão `C01`–`C22` verde;
- G4–G8.

**Entregáveis.** Módulos de PvP; ferramenta `soak`; 3 duelos gravados; `RELATORIO-V13.md`; `RELATORIO-CAPACIDADE.md`.

**Rollback.** `WH_MEGA_V13=0` desliga os duelos; o resto permanece.

**Instruções ao implementador.** Não substitua o aparo aprovado no laboratório sem demonstrar necessidade técnica (pedido §12). O relatório de capacidade separa medido de estimado em colunas distintas.
