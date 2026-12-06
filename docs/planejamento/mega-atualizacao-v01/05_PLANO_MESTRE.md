# 05 — Plano mestre

Ordem definitiva das versões da mega atualização, derivada das **dependências técnicas reais** encontradas na auditoria. Cada versão termina **integrada na Build Real**, testada e com rollback possível. Não existe "versão de integração final" separada: integrar é parte de toda versão.

---

## 1. Decisões estruturais do plano

| # | decisão | justificativa |
|---|---|---|
| P1 | **Simulação fora de tela vem cedo (V03)**, não em V10 como na sugestão inicial | Persistência, identidade e continuidade entre níveis afetam **todos** os módulos. Se vierem tarde, cada módulo feito antes (saúde, IA, ecossistema, combate) teria de ser refeito para integrar por carimbo de tempo e respeitar o livro-razão. A auditoria mostrou que hoje as criaturas nem persistem (BUG-01) nem passam o tempo longe (BUG-06). |
| P2 | **Correções de fundação primeiro (V01)** | Sem tempo persistido (BUG-02), criaturas persistidas (BUG-01), carcaça de abate (BUG-03) e eventos estruturados (BUG-04), nada acima é testável de forma contínua e determinística. |
| P3 | **Dados e Provedor de Mundo em V02** | Três fontes de espécie divergentes e a dependência do mapa de 272 hexágonos bloqueiam IA, ecossistema e novo continente. |
| P4 | **Saúde antes da IA nova (V04 → V05)** | A IA usa dor, mobilidade e ferimentos nas decisões. Combate e ecossistema dependem de `ferir`/`integrar`. |
| P5 | **IA e percepção antes do ecossistema (V05 → V06)** | O equilíbrio populacional depende do sucesso de caça e fuga. Calibrar o ecossistema antes de a IA mudar obrigaria a recalibrar. |
| P6 | **Animação e locomoção (V07) antes do combate (V09)** | O combate decidido por contato precisa de trilhas de contato, giro por clipes, separação de corpos e contrato de animação. |
| P7 | **Áudio (V08) depois do contrato de animação e dos eventos, antes do combate** | O som precisa de eventos estruturados (V01), vocalizações (V05) e marcadores sincronizados (V07). Os sons de combate entram nas versões de combate pelos mesmos eventos, então o combate já nasce com som. |
| P8 | **Hunter × criatura (V10) reaproveita o combate entre criaturas (V09)** | Mesmo resolvedor, mesmas trilhas. Só muda o repertório e a IA tática. |
| P9 | **Social (V11) depois do combate** | Caça cooperativa, defesa coletiva e proteção de filhotes exigem encontros. Os comportamentos de grupo simples que já existem (coesão, fuga) são **preservados** desde a V05. |
| P10 | **Ambiente dinâmico e novo continente (V12) tarde, mas com a interface desde V02** | O Provedor de Mundo e um mundo sintético de 870 km² existem desde a V02. Por isso nenhuma versão depende dos hexágonos. A V12 só liga o clima universal e o adaptador real, quando houver dados publicados pela produção do continente (dependência externa). |
| P11 | **PvP (V13) por último** | Depende de V10. O PvP **entre contas** depende de uma arquitetura de instância compartilhada que não existe e está fora do escopo [DECISÃO-DIRETOR]. A V13 entrega o núcleo Hunter × Hunter dentro da instância e a consolidação (testes longos, relatório de capacidade). |
| P12 | **Desempenho é *gate* em todas as versões**, não uma versão isolada | Os orçamentos (§5) são verificados ao fim de cada versão. A V07 concentra a renderização em escala (200 criaturas visíveis), e a V13 consolida os testes longos. |

## 2. As treze versões

| versão | nome | objetivo resumido | depende de |
|---|---|---|---|
| **V01** | Fundação | tempo simulado persistido; criaturas persistidas com id estável; abate do Hunter vira carcaça; eventos estruturados; congelamento explícito; *harness* determinístico | — |
| **V02** | Dados e mundo | perfis de espécie compilados com proveniência e porte; Provedor de Mundo (mapa 272 + sintético 870 km²); grade ecológica | V01 |
| **V03** | Níveis e continuidade | N1/N2/N3 com histerese, livro-razão, integração preguiçosa, materialização/compactação, populações persistentes; fim do *respawn* por proximidade e do congelamento além de 4.500 m | V01, V02 |
| **V04** | Saúde e ferimentos | regiões, sangramento, fratura, dor, atordoamento, infecção, doença, veneno (se declarado); mobilidade; Hunters no mesmo módulo; integração por carimbo | V02, V03 |
| **V05** | IA individual e percepção | camadas reflexo/compromisso/utilidade; perfis pela ficha; barramento de estímulos (som lógico, vibração, cheiro, visão); memória; alarme; criatura percebe criatura | V02, V03, V04 |
| **V06** | Ecossistema vivo | ciclo de vida, reprodução, gestação/ovos, crescimento, envelhecimento, morte natural; cadeia alimentar por dieta; recursos por célula; carcaças com decomposição e necrófagos; doenças; migração; equilíbrio sem *respawn*; consequências das caçadas | V03, V04, V05 |
| **V07** | Locomoção, animação e orçamento visual | marchas pela passada; aceleração/frenagem; giro por clipes; separação de corpos; contrato de animação; inercialização e IK de pés no cliente; ferramenta de trilhas de contato; *gate* de triângulos; renderização para 200 criaturas | V02, V05 |
| **V08** | Áudio do jogador | `MotorAudio` no cliente; banco de sons por espécie; oclusão, ambiente, virtualização, carga sob demanda; sincronização com marcadores e eventos; reconciliação dos pipelines de áudio | V01, V05, V07 |
| **V09** | Combate entre criaturas | encontros por fases + contato por trilhas (N1) + resolvedor de fases (N2) + agregado (N3); ameaça, ritual, circulação, investida, esquiva, recuo, contra-ataque, perseguição, disputa por carcaça, ceder, desistir | V04, V05, V06, V07 (V08 para som) |
| **V10** | Hunter × criatura | repertório por arma e nível; bloqueio, esquiva, contra-ataque, fadiga, partes do corpo, quedas, armadilhas, ataques furtivos; IA tática do Hunter (alvo, risco, oportunidade, proteção, recuo, ajuda, coordenação, abandono); resgate e morte permanente preservados | V09 |
| **V11** | IA social | manadas, bandos, matilhas, casais, famílias, colônias; liderança, hierarquia, comunicação; proteção de filhotes, defesa coletiva, caça cooperativa, fuga coletiva, dispersão, reagrupamento, competição; só para espécies compatíveis | V05, V06, V09 |
| **V12** | Ambiente dinâmico e novo continente | clima universal determinístico; estações; recursos sazonais; abrigo, cavernas, rios e lagos no comportamento; meio aquático; adaptador do novo continente (quando houver dados) | V02, V05, V06 (externo: dados do continente) |
| **V13** | Hunter × Hunter e consolidação | aparo entre lâminas, bloqueio, iniciativa, contra-ataque, *hitstop*, distância e posicionamento; duelos dentro da instância; testes de 8 h e 24 h; relatório de capacidade para 1.000 jogadores | V10 (V12 para a consolidação) |

## 3. Grafo de dependências

```mermaid
flowchart LR
  V01[V01 Fundação] --> V02[V02 Dados e mundo]
  V01 --> V03[V03 Níveis e continuidade]
  V02 --> V03
  V02 --> V04[V04 Saúde]
  V03 --> V04
  V02 --> V05[V05 IA e percepção]
  V03 --> V05
  V04 --> V05
  V03 --> V06[V06 Ecossistema]
  V04 --> V06
  V05 --> V06
  V02 --> V07[V07 Locomoção e animação]
  V05 --> V07
  V01 --> V08[V08 Áudio]
  V05 --> V08
  V07 --> V08
  V04 --> V09[V09 Combate criaturas]
  V05 --> V09
  V06 --> V09
  V07 --> V09
  V08 -.som.-> V09
  V09 --> V10[V10 Hunter × criatura]
  V05 --> V11[V11 Social]
  V06 --> V11
  V09 --> V11
  V02 --> V12[V12 Ambiente e continente]
  V05 --> V12
  V06 --> V12
  EXT[(dados físicos do<br/>novo continente)] -.externo.-> V12
  V10 --> V13[V13 PvP e consolidação]
  V12 -.consolidação.-> V13
```

**Caminho crítico:** V01 → V02 → V03 → V04 → V05 → V07 → V09 → V10 → V13. Com um único implementador, a ordem é a da tabela. Com mais de um, V06 ∥ V07 e V11 ∥ V12 podem andar em paralelo, em branches separadas.

## 4. Correspondência com a sugestão inicial do pedido

| sugestão | onde ficou | por quê |
|---|---|---|
| V01 Auditoria, fundação e arquitetura | Auditoria e arquitetura: **este pacote**. Fundação: **V01** | A auditoria já foi feita; a V01 implementa as correções que ela revelou. |
| V02 Integração da IA existente | **V05** | Precisa de dados (V02), níveis (V03) e saúde (V04) antes. |
| V03 Ecossistema e sobrevivência | **V06** | Depende da IA (V05). |
| V04 Percepção, sons e comunicação | Percepção e som **lógico**: **V05**. Som do jogador: **V08** | A IA precisa do som lógico antes; o áudio audível precisa do contrato de animação. |
| V05 Combate entre criaturas | **V09** | Precisa de animação/locomoção (V07). |
| V06 Animações, movimentação e ferimentos | Ferimentos: **V04**. Animação e movimentação: **V07** | Ferimentos são base da IA; animação é base do combate. |
| V07 Combate Hunter × criaturas | **V10** | — |
| V08 Combate entre Hunters | **V13** | Depende de V10 e de decisão sobre instâncias. |
| V09 Comportamento social e reprodução | Reprodução: **V06**. Social: **V11** | A reprodução é necessária para o equilíbrio sem *respawn*. |
| V10 Simulação fora de tela | **V03** | P1. |
| V11 Integração ambiental | **V12** (interface na V02) | P10. |
| V12 Otimização e escalabilidade | *Gate* em todas; renderização em escala na **V07**; testes longos na **V13** | P12. |
| V13 Integração final | Cada versão integra; consolidação na **V13** | Evita meses de código nunca testado em conjunto (pedido §20). |

## 5. *Gates* comuns a todas as versões

Uma versão só é concluída quando **todos** os itens abaixo passam. Valores são **metas propostas** [PROPOSTA]. Na V01 mede-se a linha de base na máquina de referência do implementador, e os limites passam a ser relativos a ela.

| *gate* | critério |
|---|---|
| G1 Testes | `cargo test --release` do workspace inteiro passa; testes novos da versão passam; laboratórios usados como oráculo continuam passando no que não foi tocado. |
| G2 Determinismo | os cenários da versão (`07`) com semente fixa produzem o mesmo *digest* em duas execuções e após salvar/carregar no meio do cenário. |
| G3 Continuidade | invariantes de `04` §6 sem violação em todos os cenários; nenhum evento de cura, ressurreição ou teletransporte por transição. |
| G4 Servidor | p99 do passo ≤ 20 ms e pior passo ≤ 50 ms no cenário de carga da versão; CPU média ≤ 1,25× a linha de base V01; RAM fora do cache ≤ linha de base + 20 MB (acumulado até a versão). |
| G5 Rede | bytes/s por modo (3D, Econômico, segundo plano) ≤ 1,2× a linha de base V01. |
| G6 Cliente | sem regressão de FPS > 5 % no cenário de referência (a partir da V07: metas absolutas de `07` §3). |
| G7 Compatibilidade | cliente da versão anterior conecta e joga (campos novos são opcionais); estado da versão anterior carrega (migração testada). |
| G8 Modo Econômico | a mesma semente produz o mesmo *digest* com clientes em 3D, Econômico e segundo plano (R2). |
| G9 Assets | nenhum asset aprovado alterado; GLBs novos publicados conforme o `AGENTS.md`; quatro estados registrados. |
| G10 Relatório | `RELATORIO-VNN.md` na pasta da versão, com medições (máquina, comando, data), estimativas marcadas como tal, desvios do plano justificados. |

## 6. Decisões do responsável necessárias, por versão

| quando | decisão [DECISÃO-DIRETOR] | proposta padrão se não houver resposta |
|---|---|---|
| antes da V01 | Base: `fix/v04-2-1-critical-stability` (`27d3f12`, V04.2.1 em rascunho) ou `ed4997d` (V04.2 publicada) | `27d3f12`, que é o código sobre o qual os laboratórios recentes foram feitos e é idêntico ao da ponta `f7bb54d` |
| antes da V01 | Pasta nova `game/build-real-v05/` (cópia da v04-2) ou edição de `game/build-real-v04-2/` | **pasta nova**, como nas versões anteriores (v04, v04-1, v04-2 são cópias), preservando a V04.2 intacta |
| V01 | Duração do dia ecológico | igual ao ciclo universal (9.600 s) |
| V02 | Classe de porte (pequeno/médio/grande) de cada espécie | proposta automática por massa e comprimento, enviada ao responsável como tabela para aprovação; até lá, só aviso, sem bloqueio |
| V03 | Imigração natural pelas bordas do mapa | **não**; só a sentinela de extinção, que registra e não repõe |
| V06 | Densidades-alvo por espécie e bioma | as do `gameplay-provisorio-v04.json` (provisórias) |
| V07 | Trocar LOD0 acima do orçamento por versões reduzidas já existentes (Talvero V07, Rambrél V05 etc.) | **não trocar** sem aprovação artística; usar o LOD existente mais próximo do orçamento para distâncias médias |
| V09 | Ampliar o combate além do par-piloto arumbar × sirocauro | só espécies com trilhas validadas e aprovação dos vídeos do piloto |
| V10 | Aparo contra chifres/garras de criaturas | não (aparo só lâmina × lâmina) |
| V12 | Estações do ano: no relógio universal ou no tempo da instância | relógio universal (o clima é universal) |
| V13 | PvP entre contas | fora do escopo; o núcleo fica pronto para uma instância compartilhada futura |

## 7. Trilhas paralelas fora do escopo (não bloqueiam, mas são acompanhadas)

1. **Produção do novo continente:** independente. Esta atualização **não** edita `New Word/` nem os mapas R1. Ela só **consome** dados publicados.
2. **Trilha artística de criaturas:** redução de triângulos, clipes novos e sons masters seguem o fluxo do `AGENTS.md`, com aprovação do responsável. As versões V07–V11 consomem o que estiver aprovado.
3. **Infraestrutura multi-instância** (*shard*, relevo compartilhado): proposta existente (`RELATORIO-OTIMIZACAO-V04.2.md` §2.4). Esta atualização mantém o custo por instância dentro do orçamento para não inviabilizá-la.
4. **Arsenal dos Hunters** (PR #11): o repertório de ataques por arma da V10 consome o que for aprovado. Hoje só a "espada" existe no servidor.

## 8. Ritmo de entrega e branches

- **Uma branch por versão**, a partir da anterior: `mega/v01-fundacao`, `mega/v02-dados-mundo`, `mega/v03-niveis`, … (ou o padrão `claude/<tema>-<id>` exigido pelo ambiente do implementador).
- **PR em rascunho por versão**, com o `RELATORIO-VNN.md`. **Sem merge automático.** O responsável aprova.
- **Feature flags** por versão no servidor (`WH_MEGA_VNN=0/1`) enquanto a versão seguinte não estiver aprovada. Desligar a *flag* volta ao comportamento anterior sem perder dados (ver `08`).
- Cada versão termina com um **pacote jogável** pelo mesmo processo da V04.2: portátil Windows com SHA conferido, se o pipeline de *build* estiver disponível para o implementador. Caso contrário, isso é registrado como pendência e **não** se declara publicado.
