# 01 — Contexto do Wildhaven

Este documento descreve o jogo e as **regras que a mega atualização não pode quebrar**. Quando uma regra vem de uma decisão registrada do responsável, a fonte é citada. Legenda de evidência: ver `00_LEIA_PRIMEIRO.md`, seção 3.

---

## 1. O jogo em uma página

Wildhaven é um jogo de mundo aberto **jogado no navegador**, inspirado em **Monster Hunter** (leitura visual, peso e comportamento das criaturas; caçadas PvE) e em **Kenshi** (combate PvP, autonomia e consequências). Características definidas pelo responsável (pedido desta atualização e `build real/README.md`):

- **Hunters únicos e autônomos.** Cada Hunter tem atributos e habilidades individuais. O jogador **não controla diretamente** o movimento nem os golpes: comanda a expedição, escolhe Hunters, dá ordens, administra equipamentos, logística, acampamentos, caçadas e perdas [FATO-D, `build real/README.md`].
- **Sem nível geral.** Habilidades individuais de 1 a 20: combate por arma, Desvio, Velocidade, Agilidade, Armadilhas, Mineração, e mais cinco aprovadas — Escalada, Primeiros socorros, Rodeio, Furtividade e Rastreamento. Cada nível de combate desbloqueia um ataque distinto [FATO-D].
- **Morte permanente com resgate não garantido.** Em situação desesperadora (pelo menos 1/3 dos Hunters da caçada derrubados e os demais sem chance realista) ou com um Hunter sozinho caído, Chad ou Nailon podem correr ao resgate. O socorrista enfrenta o monstro e pode fracassar. Sem resgate possível ou a tempo: morte permanente [FATO-D].
- **Equipamentos fabricados com partes de criaturas** (arsenal em planejamento: PR #11).
- **Ecossistema independente do jogador.** As criaturas vivem, comem, caçam, reproduzem e morrem com ou sem Hunters por perto.
- **Criaturas com anatomia, comportamento e habilidades próprias.** Há fichas de espécie com corpo, percepção, dieta, combate, saúde e vida.
- **Mundo organizado em regiões e hexágonos.** Mapa atual: 272 hexágonos *pointy-top* de 5.000 m de ponta a ponta (raio 2.500 m; 4.330 m de face a face) [FATO-L, `wh-core/src/hex.rs`], ~16,2 km² cada, ~4.400 km² no total.
- **Instância de mundo por conta.** Hoje um processo de servidor é uma instância: um jogador e seus 8 Hunters [FATO-D, `build real/integracao/RELATORIO-OTIMIZACAO-V04.2.md` §2.4].
- **Congelamento quando o jogador está desconectado.** "Contas offline congelam ecossistema e Hunters; sem *catch-up*" [FATO-D, `build real/14-ia-adaptativa-otimizacao-servidor.md`]. Uma instância congelada custa 0 de CPU [FATO-D].
- **Simulação fora da área visível** enquanto a instância está ativa.
- **Modo Econômico:** muda **só a apresentação** (pixel art, estilo ilustrado). Simulação, IA, física, combate e resultados **continuam exatamente os mesmos** [FATO-D, decisão do diretor]. Há também o modo de segundo plano (aba sem 3D).
- **Relógio e clima universais:** dia de 2 h e noite de 40 min reais; "uma simulação meteorológica compartilhada, independente do congelamento das contas offline" [FATO-D, decisão posterior ao documento 13]. Veja a seção 6: **o código atual não implementa o clima compartilhado**.

## 2. Ciclo de jogo da Build Real (como existe hoje)

1. Vila com duas carroças (Chad e Nailon), puxadas por dodos, até 6 Hunters cada.
2. O jogador abre o **Bestiário**, escolhe a criatura e clica **Caçar**: seleciona Hunters, viagem a pé ou de carroça (carroça custa dinheiro).
3. Carroças param em terreno limpo e montam **acampamento**: troca de equipamento, depósito de itens, descanso com recuperação de vida mais rápida.
4. No habitat, o Hunter **não recebe a posição** do animal: procura **pegadas** que brilham em azul depois de descobertas. **Água interrompe o rastro.**
5. Ao avistar, o Hunter escolhe a própria estratégia: aproximação agachada e ataque, ou armadilha e grito para atrair, aproveitando segundos de imobilização. Sucesso não é garantido.
6. Abate gera itens (drops provisórios), atualiza o Bestiário. Ferimentos podem derrubar o Hunter e acionar o resgate.

O **Conhecimento de Monstros** só aparece no Bestiário, **mas tem efeito real nas decisões da IA dos Hunters** e não pode conceder onisciência [FATO-D].

## 3. Regras invioláveis para esta atualização

| # | regra | fonte |
|---|---|---|
| R1 | O servidor é **autoritativo**. O cliente só apresenta. | Arquitetura da Build Real |
| R2 | Modo Econômico e 3D mostram **a mesma simulação**. Nenhuma regra pode depender do modo de apresentação. | Decisão do diretor |
| R3 | Instância desconectada **congela**; ao voltar, **não** há recuperação do tempo perdido. | `build real/14` |
| R4 | Céu (dia/noite) e clima são **universais**, não congelam. | Decisão do diretor |
| R5 | Mudar de nível de simulação **nunca** cura, ressuscita, teletransporta indevidamente ou reinicia uma criatura. | Pedido desta atualização |
| R6 | Morte permanente e resgate seguem as regras da seção 1. | `build real/README.md`, `build real/03-resgate-hunters.md` |
| R7 | Hunters são autônomos; o jogador não controla golpes. | `build real/README.md` |
| R8 | Sem onisciência: criaturas e Hunters só sabem o que perceberam. | `gameplay/SENTIDOS-E-IA-DE-CRIATURAS.md`, `build real/README.md` |
| R9 | Culling de frustum, oclusão e faces traseiras é obrigatório na Build Real, sem degradar a qualidade visual. | Decisão do diretor de 25/11/2026 |
| R10 | Assets visualmente aprovados não são modificados sem pedido. Versões novas, quatro estados separados (validação técnica, aprovação artística, publicação, integração). | `AGENTS.md` |
| R11 | O novo continente é produzido **em paralelo e de forma independente**. Esta atualização não pode editar seus arquivos nem exigir mudanças nele. | Pedido desta atualização |
| R12 | A arquitetura funciona **no mapa atual e no novo continente** (~870 km²). | Pedido desta atualização |
| R13 | Todos os números de gameplay atuais são **provisórios** (`data/gameplay-provisorio-v04.json`, campo `provisorio: true`). Não há balanceamento aprovado. | Arquivo de dados |

## 4. Mapa atual e novo continente

| | mapa atual (Build Real) | novo continente (`New Word/`) |
|---|---|---|
| Geometria | 272 hexágonos, raio 2.500 m | 9 setores de bioma em GLB (Floresta Vertical V07, Deserto Árido V08, Megadunas V04, Planícies do Sul V07, Savana Úmida V06, Manguezal V02.1, Floresta Temperada V09, Bosque Bioluminescente V03, Caverna do Silêncio V03) [FATO-L, `New Word/manifest.json`] |
| Área | ~4.400 km² (272 × 16,24 km²) | objetivo de ~870 km² (pedido) |
| Física na Build Real | pacotes WHP1 por hexágono, *streaming* por Hunter, LRU limitado em bytes [FATO-L, `terrain.rs`] | sem pacote físico ainda; GLBs em Git LFS (ponteiros nesta cópia) |
| Estado | jogável (V04.2) | em produção independente; mapas "R1" locais do responsável usados pelo laboratório de criaturas |

**Consequência de arquitetura:** a simulação não pode depender de "hexágono" como unidade ecológica. O hexágono continua válido para *streaming* físico do mapa atual, mas a ecologia, o clima e as populações devem usar uma **grade ecológica própria** sobre um **Provedor de Mundo** (ver `03_ARQUITETURA_PROPOSTA.md`).

## 5. Criaturas, dados e assets

- **Fichas de espécie:** `creatures/species/*.json` (41 arquivos, `schema.json` v0.1: corpo, percepção por visão, audição, olfato e vibração) [FATO-L]. São a fonte original de design.
- **Fichas do laboratório de IA:** `labs/ia-criaturas/config/eco/especies/*.json` (18 espécies no checkpoint IA Base V1), com corpo, movimento, percepção, furtividade, necessidades, dieta, teme, competidores, temperamento, social, combate (proteção por região, ataques com preparo/recarga/clipe), saúde, vida e modelo [FATO-L].
- **Dados da Build Real:** `game/build-real-v04-2/data/gameplay-provisorio-v04.json`: 34 espécies, todas com valores provisórios, papel (presa/predador), HP, dano, massa, velocidades, visão, audição, grupo, grupos por hexágono, raio de forrageio, ponto cego, itens, biomas, LODs [FATO-L].
- **Dossiê de biologia do laboratório de criaturas:** `labs/criaturas-v01/biologia/` — 60 espécies, 660 campos, 442 deles (67 %) marcados como "proposto" [FATO-D].
- **GLBs:** 301 GLBs migrados; 66 rigs do laboratório de criaturas `lab-v01` (85 clipes no Varrisco). Orçamento de triângulos do responsável: pequenas até 1.500, médias até 2.000, grandes até 3.000. Ver a auditoria completa em `02_AUDITORIA_TECNICA.md` §4.18.
- **Direção artística:** low/mid-poly facetado; Torvardo é a referência principal; Mastélio e Garruva também foram citados como exemplos perfeitos (`AGENTS.md`, `docs/prompts/prompt-mestre-criaturas.md`).
- **Fluxo de criaturas novas** (`AGENTS.md`): conceito aprovado → blockout GLB reimportado e três renders reais → aprovação da forma → refinamento → rig/animação → LODs. Lotes de até duas espécies. PRs em revisão artística não são mesclados automaticamente.

## 6. Tensões e contradições encontradas entre decisões e código

| # | decisão | o que o código faz | consequência para o plano |
|---|---|---|---|
| T1 | Clima universal, "independente do congelamento das contas" | `Climate` vive dentro do `GameState` de cada instância e é atualizado com `ctx.now = sim_time_s` (`sim.rs:62`, `game.rs:560`), ou seja, **por instância e no tempo simulado** [FATO-L] | V12 move o clima para o relógio universal (determinístico por época + semente global), mantendo a leitura pela simulação. |
| T2 | Instância congelada sem *catch-up* | Não há código explícito de congelamento: o "congelar" é o processo parado. **O tempo simulado reinicia em 0 a cada carga** (`sim.rs:53`), mas `downed_since_s`, `busy_until_s` e o clima ficam salvos no tempo antigo [FATO-L] | V01 persiste o tempo simulado acumulado e migra os campos. |
| T3 | Ecossistema contínuo | Criaturas não são persistidas (`game.rs:126-127`); o *spawn* por proximidade recria a fauna [FATO-L] | V01 persiste criaturas; V03/V05 substituem o *spawn* por populações persistentes. |
| T4 | Simulação fora de tela | Além de 4.500 m as criaturas congelam (`data.rs`, `relevancia.longeM`) [FATO-L] | V03 introduz N3 com integração preguiçosa por carimbo de tempo. |
| T5 | PvP (Kenshi) | Um processo = uma instância = um jogador [FATO-D]. Não há mundo compartilhado | O núcleo Hunter × Hunter (V13) é implementável dentro da instância (duelos de treino, Hunters rivais controlados pela IA); PvP **entre contas** depende de uma decisão de arquitetura de instâncias que está fora do escopo [DECISÃO-DIRETOR]. |
| T6 | Orçamento de 1.500/2.000/3.000 triângulos | 27 de 34 espécies da Build Real excedem 3.000 no LOD0 [FATO-V] | V07 cria um *gate* de orçamento e uma trilha de assets paralela; nenhuma troca de asset sem aprovação artística. |

## 7. Vocabulário de estados (obrigatório em todos os relatórios)

| estado | valores usuais | quem decide |
|---|---|---|
| Validação técnica | pendente / com ressalvas / validado | Testes e instrumentos |
| Aprovação artística | pendente / em revisão / aprovado / reprovado | Responsável |
| Publicação | pendente / em revisão na branch / publicado (com verificação remota) | Processo do `AGENTS.md` |
| Integração ao jogo | não integrado / integrado atrás de *flag* / integrado | Teste na Build Real |

Um sistema "funcional em laboratório" **não** está integrado. Um documento que descreve um sistema **não** é o sistema.
