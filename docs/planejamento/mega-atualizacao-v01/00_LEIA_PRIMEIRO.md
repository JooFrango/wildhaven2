# 00 — LEIA PRIMEIRO

**Wildhaven — Planejamento da Mega Atualização V01: Ecossistema Vivo, Inteligência Artificial, Combate e Áudio**

| campo | valor |
|---|---|
| Data da auditoria e do planejamento | 2026-12-06 |
| Natureza | **Somente planejamento.** Nenhuma funcionalidade foi implementada e nenhum código, laboratório, asset ou Build Real foi alterado. |
| Pasta deste pacote | `docs/planejamento/mega-atualizacao-v01/` (repositório `JooFrango/wildhaven2`, branch `claude/wildhaven-v01-planning-p8x22k`) |
| Público | O agente (Claude) que fará a implementação em outra conta, **sem acesso à conversa que gerou este pacote** |
| Idioma | Português do Brasil |

---

## 1. Para que serve este pacote

Wildhaven já tem muitos sistemas: uma Build Real com servidor Rust autoritativo, laboratórios JavaScript de IA de criaturas, laboratórios de Hunters, um laboratório de sons, um piloto de luta entre criaturas, centenas de GLBs e fichas de espécie. Eles estão espalhados em branches diferentes, em estados diferentes e **quase nada dos laboratórios chegou à Build Real**.

Este pacote:

1. registra o **estado real** desses sistemas, verificado nesta auditoria (`02_AUDITORIA_TECNICA.md`);
2. propõe uma **arquitetura única** em que cada dado tem uma fonte oficial (`03`, `04`);
3. ordena a integração em **13 versões guiadas por dependências reais**, cada uma integrada e testada na Build Real antes da próxima (`05`, `06`);
4. define **testes determinísticos, benchmarks e critérios objetivos** de aprovação (`07`);
5. lista **riscos e rollback** (`08`), **o que reaproveitar** (`09`), um **checklist** executável (`10`) e o **prompt inicial** do implementador (`11`);
6. traz uma **revisão final** do próprio plano (`12_REVISAO_FINAL.md`) e um **relatório HTML navegável** (`relatorio-mega-atualizacao-v01.html`).

## 2. Ordem de leitura

| ordem | arquivo | quando ler |
|---|---|---|
| 1 | `00_LEIA_PRIMEIRO.md` | agora |
| 2 | `01_CONTEXTO_WILDHAVEN.md` | antes de tudo: regras do jogo que não podem ser quebradas |
| 3 | `02_AUDITORIA_TECNICA.md` | antes de tocar em qualquer arquivo |
| 4 | `03_ARQUITETURA_PROPOSTA.md` | antes da V01 |
| 5 | `04_CONTRATOS_TECNICOS.md` | ao implementar cada interface |
| 6 | `05_PLANO_MESTRE.md` | para saber a ordem e as dependências |
| 7 | `06_ESPECIFICACOES_POR_VERSAO.md` | a seção da versão em curso, inteira |
| 8 | `07_TESTES_E_BENCHMARKS.md` | antes de declarar qualquer versão pronta |
| 9 | `08_RISCOS_E_ROLLBACK.md` | antes de cada versão e quando algo falhar |
| 10 | `09_INVENTARIO_DE_REAPROVEITAMENTO.md` | antes de escrever código novo: talvez ele já exista |
| 11 | `10_CHECKLIST_IMPLEMENTACAO.md` | durante a execução |
| 12 | `11_PROMPT_MESTRE_IMPLEMENTADOR.md` | é o prompt de partida; releia ao começar cada versão |
| 13 | `12_REVISAO_FINAL.md` | para conhecer as lacunas conhecidas do plano |

## 3. Legenda de evidência (usada em todos os documentos)

Cada afirmação importante traz uma etiqueta. **Não trate uma proposta como fato, nem um documento como código funcional.**

| etiqueta | significado |
|---|---|
| **[FATO-V]** | Verificado nesta auditoria por execução: teste rodado, binário compilado, número medido nesta sessão. |
| **[FATO-L]** | Verificado por leitura de código ou de arquivo de dados (não executado). Para código, cita `arquivo:linha`. |
| **[FATO-D]** | Afirmado por um documento do repositório (relatório, README) e não reexecutado aqui. Vale o que o documento vale. |
| **[PROPOSTA]** | Decisão técnica proposta por este planejamento. Pode ser revista com justificativa. |
| **[HIPÓTESE]** | Suposição plausível que precisa ser confirmada por teste antes de virar base de decisão. |
| **[DESCONHECIDO]** | Não foi possível verificar (sem acesso, sem hardware, sem dado). |
| **[DECISÃO-DIRETOR]** | Escolha que cabe ao responsável pelo Wildhaven. O implementador **pergunta**, não decide. |

## 4. Fotografia do que foi auditado

### 4.1 Repositórios

| repositório | acesso | observação |
|---|---|---|
| `JooFrango/wildhaven2` | **acessível** (clonado; todas as branches remotas buscadas) | Contém a migração seletiva dos dois repositórios `carioca1111` (ver `docs/migracao/RELATORIO-MIGRACAO.md`: 2.034 arquivos, 301 GLBs, 94 criaturas inventariadas, migrados por SHA de blob). |
| `carioca1111/wildhaven-new` | **sem acesso** nesta sessão (a ferramenta de anexar repositório recusou) | Conhecido apenas pelo que foi migrado para `wildhaven2` e pelas referências de origem nos documentos de migração. **Não foi inventado nada sobre ele.** |
| `carioca1111/wildhaven` | **sem acesso** nesta sessão | Idem. |

### 4.2 Branches que importam (no `wildhaven2`)

`main` **não** é a versão mais avançada. A Build Real e os laboratórios recentes vivem em branches de PRs abertos e **nenhum PR foi mesclado** [FATO-V, API do GitHub em 2026-12-06].

| branch | commit | PR | conteúdo |
|---|---|---|---|
| `main` | `d80c8b0` | — | Migração, laboratórios antigos (`labs/ia-criaturas`, `labs/hunters`, `labs/hunters-codex`), Alpha (`game/alpha01`), novo continente `New Word/` (Git LFS). **Não contém a Build Real V04.x.** |
| `feat/build-real-v04-2-segunda-varredura` | `da5b124` (código em `ed4997d`) | — | Build Real **V04.2**, última versão com pacote portátil publicado e SHA conferido [FATO-D]. |
| `fix/v04-2-1-critical-stability` | `27d3f12` | #10 (rascunho) | V04.2.1 experimental: pré-aquecimento do spawn, recuperação de WebGL, diagnóstico de picos. 9 arquivos alterados sobre `ed4997d`. |
| `feat/audio-criaturas-lab-v01` | `270b181` | #12 | Laboratório de áudio das criaturas (sobre a V04.2.1). |
| `feat/criaturas-completo-v01` | `681f7e5` | #13 | Laboratório de criaturas v01: 60 espécies, encontros, som, movimento (sobre #12). |
| `feat/luta-piloto-v01` | `f7bb54d` | #14 | Piloto de luta arumbar × sirocauro (sobre #13). **É a ponta mais avançada da linhagem** e contém V04.2.1 + áudio + criaturas + luta. O código da Build Real nela é **idêntico** ao de `27d3f12` [FATO-V, `git diff` vazio em `game/build-real-v04-2`]. Faltam nela 5 commits da `main` (novo continente em LFS, render do Hunter V05). |
| `ccr-34ad9db8-fk6cxc` | `3847afc` | — | Rugido do Varrisco v01 (WAV 48 kHz + OGG), sobre a `main`. |
| `claude/wildhaven-hunters-arsenal-kbhn36` | `bce63de` | #11 | Plano do arsenal (documentação). |
| `feat/hunter-customization-v01` | `3e659f3` | — | 229 GLBs de customização de Hunters (sobre a `main`). |
| `feat/fauna-*`, `feat/*-review` | vários | #2–#7 (rascunho) | Versões de fauna com orçamento de triângulos (ex.: Talvero V07 1.650 tri, Rambrél V05 1.822, Frutavil V04 1.394, Cromátil V04 1.492, Arbélio V04 1.420) **em revisão artística, não integradas**. |

## 5. Limitações desta auditoria (leia antes de confiar em qualquer número)

1. **Repositórios `carioca1111` inacessíveis.** Tudo o que se sabe deles vem da migração para `wildhaven2`.
2. **Mapas R1 do novo continente** usados pelo laboratório de criaturas estão no disco local do responsável (`C:/Users/jfran/wildhaven-continente-novo`), conferidos por SHA em `labs/criaturas-v01/manifest/mapas.json`. Não estão acessíveis aqui [DESCONHECIDO].
3. **`New Word/`** (9 setores de bioma do novo continente) está em Git LFS; nesta cópia os arquivos são ponteiros de 133 bytes. Os GLBs não foram abertos.
4. **Nenhum FPS de GPU da Build Real foi medido** (nem aqui, nem nos relatórios; `build real/integracao/PENDENCIAS-V04.2.md`). Só o laboratório de criaturas tem FPS medido em Intel Iris Xe real [FATO-D].
5. **Nenhum som foi ouvido.** A qualidade sonora não foi avaliada; só formatos, níveis e metadados.
6. **Hardware desta sessão:** contêiner Linux sem GPU. Testes que dependem de navegador com GPU ou de Windows não foram rodados.
7. O teste `labs/ia-criaturas/test/varrisco-v03-asset.test.mjs` foi morto pelo sistema (SIGKILL, 19,5 s) neste contêiner: **inconclusivo**, provável limite de memória do ambiente.
8. Os testes de 8 h e 24 h da V04.2 **não existem** [FATO-D].

## 6. As dez conclusões mais importantes

1. **A Build Real (V04.2/V04.2.1) é a única base jogável** e é a autoridade da simulação: servidor Rust (`wh-core`, `wh-server`), passo fixo de 0,2 s, estado em PostgreSQL. Tudo deve entrar **nela**, não em laboratórios novos. Testes: 23/23 passam [FATO-V].
2. **A IA de criaturas da Build Real é uma cascata de prioridades** (ameaça → fuga/perseguição → necessidades) com níveis de relevância por distância. Funciona, mas é **mais pobre** que a do laboratório de IA (JS), que tem ciclo de vida, saúde por região, níveis N1/N2/N3 com livro-razão, relações e muitos módulos experimentais [FATO-L].
3. **As criaturas da Build Real não são persistidas** (`#[serde(skip)]` em `game.rs:126-127`): reiniciar o servidor regenera a fauna. **O tempo simulado reinicia em 0** a cada carga (`sim.rs:53`), enquanto campos de Hunters e do clima guardam tempos no relógio antigo. Esses dois defeitos impedem qualquer ecossistema contínuo e são a **primeira coisa a corrigir (V01)** [FATO-L].
4. **Abates feitos por Hunters nunca viram carcaça** (`game.rs:1018-1024` marca `alive=false` e `looted=true`, mas não `carcass_since_s`): ficam na memória para sempre e são invisíveis aos necrófagos [FATO-L].
5. **Além de 4.500 m as criaturas ficam congeladas**, sem passar o tempo. Isso viola a continuidade pedida. O laboratório de IA já tem o modelo certo (integração por carimbo de tempo + passo ecológico horário), **com três defeitos conhecidos** a não portar: encerrar conflitos como `fora_de_foco` (`niveis.js:53,57`), encontro de N2 atingindo presas de N1 (`niveis.js:147`), e o N3 zerando sangramento (`niveis.js:242`) [FATO-L].
6. **O piloto de luta** (`labs/criaturas-v01/cena/luta.js`, arumbar × sirocauro) resolve o golpe **pelo contato real** (amostras da arma varridas contra cápsulas por osso), separa troncos por caixas orientadas, gira só por clipes e não causa dano sem contato (0 em 40 sementes) [FATO-D]. Ainda tem deslize de pé nos impactos (picos medianos de 12 m/s) e não tem IK. É a base do combate entre criaturas.
7. **O contrato de encontros** (fases sinal → antecipação → janela → contato → recuperação) existe em JS e em Rust (`labs/criaturas-v01/encontros-rs`). O crate Rust **nunca tinha sido compilado**; aqui compilou e passou 6/6 testes, e a matriz deu **505/505**, com distribuição idêntica ao espelho JS [FATO-V]. É reaproveitável quase diretamente.
8. **O laboratório de som** (`labs/audio-criaturas` + extensão em `labs/criaturas-v01/som`) tem um motor WebAudio com espacialização, limite de vozes, roubo por prioridade e carga por proximidade, mais marcadores sincronizados aos clipes. Testes 9/9 [FATO-V]. **Não tem oclusão, não alimenta a IA e o cliente da Build Real não tem áudio nenhum** [FATO-L]. Há dois pipelines de áudio incompatíveis (kit de 22,05 kHz e rugido master de 48 kHz) a reconciliar.
9. **Orçamento de triângulos:** das 34 espécies da Build Real, **27 têm LOD0 acima de 3.000 triângulos** (Rocantraz 41.961; Arumbar 37.935). Só 7 ficam em até 3.000; quantas cabem no limite do **próprio** porte (1.500/2.000/3.000) depende da classe de porte, que **não está definida formalmente por espécie** [FATO-V, contagem do `docs/migracao/auditoria-glb.json`]. O Folhisco (12.486 tri) tem "visual aprovado em 2026-11-06". **Não foi encontrada nenhuma exceção aprovada por escrito.** Já existem versões reduzidas em revisão artística (Talvero V07, Rambrél V05 etc.), mas trocar asset exige aprovação.
10. **Uma instância de servidor = um jogador e seus 8 Hunters** [FATO-D]. Medido: 4,85 % de um núcleo em média (V04.1, 2 h), 62–65 MB de RAM fora do cache, 0 de CPU congelada. Para 1.000 jogadores, como está, ~50 núcleos e ~190 GB [FATO-D, estimativa do relatório]. **O PvP entre contas exige uma instância compartilhada que não existe** [DESCONHECIDO / DECISÃO-DIRETOR].

## 7. Regras de ouro para o implementador

1. **Uma versão por vez, integrada na Build Real e testada antes da próxima.** Nada de meses de laboratório sem integração.
2. **O servidor (`wh-core`) é a fonte oficial** de todo estado de simulação. Cliente e laboratórios nunca decidem resultado.
3. **Portar, não reescrever.** Antes de escrever um módulo, procure-o em `09_INVENTARIO_DE_REAPROVEITAMENTO.md`. O laboratório JS é o **oráculo** do porte: mesma semente, mesmos resultados discretos.
4. **Determinismo.** Mesma semente e mesmos comandos dão a mesma trilha de eventos. Sem `rand` global, sem tempo de parede dentro da simulação.
5. **Continuidade.** Mudar de nível nunca cura, ressuscita, teletransporta ou reinicia uma criatura. Instância desconectada fica congelada, sem recuperação de tempo perdido.
6. **Assets aprovados não são modificados.** Versões novas, branch própria, aprovação do responsável. Validação técnica, aprovação artística, publicação e integração são **quatro estados separados** (regra do `AGENTS.md`).
7. **GLBs publicados de verdade.** Se uma versão gerar GLB, siga o `AGENTS.md`: arquivo real no repositório, manifesto com SHA-256, verificação remota de bytes antes de dizer "publicado".
8. **Não mesclar PRs** nem alterar mapas, o novo continente ou o gameplay fora do escopo da versão.
9. **Estimativa não é medição.** Todo número de desempenho no relatório da versão diz se foi medido (máquina, comando, data) ou estimado.
10. **Na dúvida sobre uma decisão do responsável, pergunte.** As perguntas pendentes estão marcadas como [DECISÃO-DIRETOR].

## 8. Glossário mínimo

| termo | significado |
|---|---|
| **Build Real** | A versão jogável integrada: `game/build-real-v04-2/` (servidor Rust + cliente TypeScript/Three.js) e documentos em `build real/`. |
| **Alpha** | Versão anterior jogável (`game/alpha01`). Algumas regras foram portadas dela com teste de paridade. |
| **Laboratório** | Projeto isolado em `labs/` para pesquisar um sistema. Não é jogo. |
| **Hunter** | Personagem do jogador, controlado por IA, com atributos e habilidades individuais. Morte permanente. |
| **Instância** | Mundo de uma conta. Um processo `wh-server` hoje. |
| **N1 / N2 / N3** | Níveis de simulação: detalhado, simplificado, ecológico (seção 17 do pedido; `build real/14-ia-adaptativa-otimizacao-servidor.md`). |
| **Níveis de relevância** | Implementação atual na Build Real: perto ≤ 450 m (todo passo), médio ≤ 1.500 m (a cada 3), longe ≤ 4.500 m (a cada 15, só necessidades), além disso congelado. |
| **Livro-razão (ledger)** | Registro de efeitos já aplicados, com chave determinística, para nunca aplicar duas vezes (laboratório de IA). |
| **Encontro / fases** | Contrato de ataque: sinal → antecipação → janela → contato → recuperação; tempos vêm do clipe do GLB (`extras.lab.fases`). |
| **Trilha de contato** | [PROPOSTA] Amostras da arma e cápsulas pré-calculadas de cada clipe, em espaço local, para o servidor decidir contato sem animar esqueleto. |
| **Estímulo** | [PROPOSTA] Evento lógico (som, vibração, cheiro, visão) que a IA consome; independe de tocar áudio. |
| **Provedor de Mundo** | [PROPOSTA] Interface que responde "qual bioma/altura/água/abrigo há neste ponto", isolando a simulação da geometria do mapa. |
| **Modo Econômico** | Modo de visualização simplificado (pixel-art) que mostra **a mesma simulação**. |
