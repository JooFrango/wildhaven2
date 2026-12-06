# 12 — Revisão final do planejamento

Revisão do próprio pacote (`00` a `11`), feita antes da entrega e pedida no §24 do pedido. A revisão diz o que foi conferido, o que foi corrigido, o que continua em aberto e o que é fato, proposta, hipótese ou desconhecido.

Data: 2026-12-06. As etiquetas seguem a legenda de `00` §3.

---

## 1. Método da revisão

1. **Referências cruzadas conferidas por script** em todos os arquivos do pacote:
   - todo teste `T-VNN-*` citado em `05`, `06`, `10` e `11` existe em `07` (28 testes nomeados; as menções `T-V03-*` são famílias);
   - todo cenário `C01`–`C22` citado existe em `07`, com semente própria;
   - todo defeito `BUG-01`–`BUG-11` citado está definido em `02` §5;
   - os *gates* G1–G10 e os *benchmarks* B1–B8 citados estão definidos em `05` §5 e `07` §4;
   - as dependências de cada versão em `06` são as mesmas da tabela e do grafo de `05`.
2. **Números repetidos entre documentos** conferidos um a um: 23/23, 6/6, 505/505, 193/195, 127/127, 24/24, 9/9, 27 das 34 espécies acima de 3.000 triângulos, 4.500 m, 9.600 s, 870 km², 200 criaturas, 1.000 jogadores, p99 ≤ 20 ms.
3. **Espécies dos cenários** conferidas contra `data/gameplay-provisorio-v04.json` da Build Real (34 espécies): todas as usadas em `07` existem nela, exceto o sirocauro, já tratado em `07` §2.
4. **Os 57 sistemas** de `02` §3 conferidos contra `06` e `09`: cada um tem versão de destino, modo de reaproveitamento ou motivo de exclusão (§6 abaixo).
5. **Os requisitos do pedido** (§§3–24) conferidos contra o índice dos documentos (§2 abaixo).

## 2. Checklist do pedido (§24)

| item pedido | resultado | onde está | o que falta |
|---|---|---|---|
| Contradições | 1 contradição interna corrigida; 9 contradições entre código, laboratórios e decisões registradas com tratamento | §3 | — |
| Dependências não resolvidas | 11 decisões do responsável com proposta padrão; 7 dependências externas sem dono no plano | §4 | Respostas do responsável |
| Duplicações | 9 duplicações no código atual, cada uma com fonte única escolhida | §5 | — |
| Sistemas ignorados | Nenhum sistema auditado ficou sem destino; 12 ficaram fora do escopo **de propósito**, com motivo | §6 | Decisão sobre montaria, laço e PvP entre contas |
| Compatibilidade com a Build Real | Toda versão integra na Build Real; migração do estado; campos novos opcionais; *flags* | §7 | Pipeline do portátil Windows não verificado |
| Compatibilidade com o novo continente | Nenhuma versão depende dos hexágonos; mundo sintético de 870 km² desde a V02 | §8 | Dados físicos publicados do continente |
| Uso do laboratório de som | 11 partes mapeadas para V05, V07 e V08 | §9.1 | Escuta e aprovação dos sons |
| Uso do protótipo de luta | 10 partes mapeadas para V07, V09 e V10 | §9.2 | Aprovação dos vídeos do piloto |
| Otimização | Orçamentos por versão (G4–G6), 8 *benchmarks*, técnicas por camada | §10 | Medição em Intel Iris Xe |
| Critérios objetivos | Toda versão tem critérios numéricos; os critérios artísticos têm rubrica e registro | §11 | — |
| Autossuficiência | Prompt, commits, caminhos, comandos e contagens esperadas no pacote | §12 | Arquivos fora do repositório (§12) |

## 3. Contradições

### 3.1 Contradição interna do pacote (corrigida nesta revisão)

| onde | contradição | correção |
|---|---|---|
| `03` §5, tabela dos níveis | Dizia "dia ecológico a cada 24 h simuladas". `04` §3 e `05` §6 propõem um dia ecológico de 9.600 s, igual ao ciclo universal | `03` passou a remeter à decisão do responsável e à proposta de 9.600 s de `04` §3 |

Nenhuma outra contradição interna foi encontrada nas verificações do §1. Isso **não prova** a ausência de outras: o pacote tem cerca de 270 KB de texto.

### 3.2 Contradições entre o código, os laboratórios e as decisões do responsável

| # | contradição | evidência | tratamento no plano |
|---|---|---|---|
| 1 | O clima é por instância e roda no tempo simulado, mas a decisão do responsável é **clima universal** | `climate.rs` [FATO-L]; `01` T1 | V12: clima como função pura do tempo universal e de uma semente global; o clima sai do estado salvo, com migração |
| 2 | O tempo simulado reinicia em 0 a cada carga, mas Hunters e clima guardam prazos no relógio antigo | `sim.rs:53`, `main.rs:156-178` [FATO-L]; BUG-02 | V01: `TempoSim` persistido |
| 3 | O pedido exige continuidade fora de tela, mas as criaturas além de 4.500 m ficam congeladas e não são persistidas | `game.rs:126-127` [FATO-L]; BUG-01, BUG-06 | V01 persiste; V03 cria N3 com integração preguiçosa |
| 4 | O pedido exige ecossistema sem *respawn* artificial, mas o *spawn* da Build Real repõe fauna perto dos atores | `game.rs:687` [FATO-L] | V03: populações persistentes; *spawn* legado só sob *flag* |
| 5 | O laboratório de IA decide os níveis pela **câmera**; a Build Real decide pelos **atores** | `niveis.js` vs. `build real/README.md` [FATO-L] | Adotar atores (regra da Build Real) |
| 6 | O pedido quer o golpe decidido pelo contato real, mas o servidor não anima esqueleto | `luta.js` roda a 60 Hz no navegador [FATO-L] | Trilhas de contato pré-calculadas a partir dos GLBs (V07/V09) [PROPOSTA] |
| 7 | Limites de triângulos (1.500/2.000/3.000) contra assets aprovados acima deles (Folhisco, 12.486 tri, "visual aprovado em 2026-11-06") | `02` §4.18 [FATO-V/FATO-L] | Nenhum asset aprovado é trocado; relatório e *gate* só para assets **novos**; sem exceção escrita, a decisão é do responsável |
| 8 | Dois pipelines de áudio: kit a 22,05 kHz e master a 48 kHz | `labs/audio-criaturas` vs. `assets/audio` [FATO-L] | V08: pacote do cliente gerado a partir dos masters aprovados; masters intactos |
| 9 | A ordem sugerida no pedido põe a simulação fora de tela na V10; as dependências exigem que venha antes de saúde, IA, ecossistema e combate | `05` P1 | V03, com justificativa em `05` §1 e §4 |

## 4. Dependências não resolvidas

### 4.1 Decisões do responsável [DECISÃO-DIRETOR]

Todas têm uma **proposta padrão** que o implementador usa e registra enquanto não houver resposta (`05` §6).

| quando | decisão | proposta padrão | bloqueia? |
|---|---|---|---|
| antes da V01 | Base `27d3f12` ou `ed4997d` | `27d3f12` | sim, até haver resposta ou o uso registrado da proposta |
| antes da V01 | Pasta nova `game/build-real-v05/` | pasta nova | idem |
| V01 | Duração do dia ecológico | 9.600 s | não |
| V02 | Classe de porte por espécie | tabela automática enviada para aprovação | não (só aviso) |
| V03 | Imigração pelas bordas | não | não |
| V06 | Densidades-alvo | `gameplay-provisorio-v04.json` | não |
| V06 | Cupinzeiros | não | não |
| V07 | Trocar LOD0 por versões reduzidas | não trocar | não |
| V09 | Combate além do par-piloto | só com trilhas validadas e vídeos aprovados | sim, para outras espécies |
| V10 | Aparo contra chifres e garras; montaria; laço | não; fora do escopo | não |
| V13 | PvP entre contas | fora do escopo | não |

### 4.2 Dependências externas (fora do controle do implementador)

| dependência | afeta | situação | o que o plano faz |
|---|---|---|---|
| Dados físicos publicados do novo continente | V12 | `New Word/` em Git LFS (ponteiros nesta cópia); mapas R1 só no disco do responsável | Interface `ProvedorMundo` + mundo sintético; o adaptador real só com dados publicados |
| Clipes novos (giro, manquejar, ataques do Hunter por arma) | V07, V10 | Não existem para a maioria das espécies | *Fallback* com giro lento; lista de lacunas para a trilha artística |
| Sons aprovados | V08 | Nenhum som foi ouvido nesta auditoria; o rugido do Varrisco aguarda aprovação | Estado "pendente" na aprovação artística |
| Hardware Intel Iris Xe | V07, V13 | Indisponível aqui; talvez indisponível ao implementador | Roteiro de medição para o responsável |
| Pipeline do portátil Windows | todas | Não verificado aqui | Pendência registrada; nunca declarar "publicado" sem SHA |
| Repositórios `carioca1111` | auditoria | Sem acesso | Só o que foi migrado para `wildhaven2` |
| `labs/combate-tatico` | V10, V13 | Citado nos READMEs, ausente da árvore | Ignorado; `hunters-codex` e `labs/hunters` cobrem o mesmo assunto |

## 5. Duplicações e fonte única escolhida

| assunto | implementações existentes | fonte única proposta | versão |
|---|---|---|---|
| Dados de espécie | `gameplay-provisorio-v04.json`, matriz de 60 espécies do laboratório, fichas e dossiê de biologia | perfil compilado `wildhaven.especie.v1`, com precedência e proveniência | V02 |
| Combate | `combat.rs`, `eco/combate.js`, `luta.js`, `encontros`/`encontros-rs`, `hunters-codex`, PvP de `labs/hunters` | um resolvedor com três resoluções (N1 por contato, N2 por fases, N3 agregado) e componentes compartilhados (`03` §6) | V09, V10, V13 |
| Saúde | HP escalar dos Hunters; HP das criaturas; `saude.js` por região | módulo `saude` único para criaturas e Hunters | V04 |
| Níveis de simulação | relevância 450/1.500/4.500 m; N1/N2/N3 do laboratório | N1/N2a/N2b/N3 por atores | V03 |
| Percepção | `detects` da Build Real; percepção do laboratório; percepção dos Hunters | um módulo de percepção para criatura e Hunter, com barramento de estímulos | V05 |
| Grupos | coesão de bando na Build Real; `social.js`; `relacoes.js` | módulo social com os comportamentos atuais preservados desde a V05 | V05, V11 |
| Eventos | `Event.kind` em texto livre | `EventoSim` estruturado, com tradutor para o formato atual | V01 |
| Áudio | kit 22,05 kHz; masters 48 kHz; extensão do kit para 60 espécies | pacote do cliente gerado a partir dos masters | V08 |
| Clima | clima por instância | clima universal | V12 |

O plano não cria duplicatas novas. Os módulos de JavaScript continuam no repositório **como oráculos de teste**, não como segunda implementação de produção (`04` §1, `09`).

## 6. Sistemas fora do escopo por decisão (nenhum foi esquecido)

Os 57 sistemas de `02` §3 têm destino. Os itens abaixo ficaram **fora** de propósito.

| sistema | motivo | onde está registrado |
|---|---|---|
| Montaria e laço (`02` #52) | Não existem em código e exigem clipes novos | Esboço em `06` V10; item no `10` V10 |
| PvP entre contas (#53) | Uma instância = um jogador | `05` P11 |
| Multi-instância (*shard*) (#54) | Infraestrutura própria | `05` §7.3; o orçamento por instância a protege |
| Cupinzeiros (#31) | Recurso só de laboratório | `09` |
| Serpente, engolir, camuflagem, termorrecepção (#38) | Experimentais (V7) | `09`: pós-V13, sob pedido |
| `labs/combate-tatico` (#57) | Ausente da árvore | `09` |
| *Root motion* nos GLBs (#51) | Não é usado: a posição é do servidor, e o cliente casa a passada pela velocidade | `03` §11 |
| IK de patas além do LOD0 | Custo de cliente | `06` V07 |
| Aparo contra chifres e garras | Decisão padrão: só lâmina × lâmina | `05` §6 |
| Imigração pelas bordas | Decisão padrão: não | `05` §6 |
| Veneno | Só para espécies com veneno declarado, sob *flag* | `06` V04 |
| 229 GLBs de customização de Hunters | Visual; não afeta a simulação | `09` |

## 7. Compatibilidade com a Build Real

| requisito | como o plano garante | verificação |
|---|---|---|
| Integrar na Build Real, não em laboratório | Toda versão entrega código em `BR/` | `10`, checklist de cada versão |
| Não quebrar a V04.2 | Pasta nova `game/build-real-v05/` (proposta) | `08` §1 |
| Estado antigo carrega | `world-state.v2` com migração v1 e cópia v1; campos novos opcionais | G7; `T-V01-RECARGA` |
| Cliente antigo conecta | Campos novos opcionais no snapshot | G7 |
| Regras aprovadas intactas | `gameplay_rules` 7/7; `parity_alpha01` 4/4; `T-V10-RESGATE-PERMADEATH` | G1 |
| Modo Econômico = mesma simulação | Mesmo *digest* com clientes 3D, Econômico e segundo plano | G8; C18 |
| Congelamento ao desconectar | Estado `Congelada` explícito, sem passo de recuperação | V01; C19 |
| Hunters autônomos | O jogador continua sem controlar golpes; a IA tática é do servidor | V10 |
| Rollback | *Flag* por versão, código legado mantido até a versão seguinte ser aprovada | G7; `08` §1 |

**Ponto fraco:** o plano supõe que o implementador consegue gerar os dados físicos e rodar servidor e cliente (README da Build Real). Isso não foi testado ponta a ponta nesta auditoria: só os testes do `wh-core` rodaram [FATO-V]. O `10` §0 manda registrar o bloqueio se não der.

## 8. Compatibilidade com o novo continente

- **Nenhuma versão depende dos hexágonos.** Toda consulta de mundo passa pelo `ProvedorMundo` desde a V02. `T-V12-SEM-HEX` procura símbolos de hexágono fora do `Mapa272`.
- **Mundo sintético de 870 km²** (9 biomas, com a mesma área do New Word) existe desde a V02, para testar escala, migração e níveis sem os dados reais.
- **Grade ecológica de 1 km** e camada ecológica pré-computada: não dependem da forma do mapa [PROPOSTA].
- **Clima** como função de (tempo universal, semente, nós de clima do provedor) [PROPOSTA].
- **O plano não edita `New Word/` nem os mapas R1.** Só consome dados publicados.
- **[DESCONHECIDO]:** os formatos reais do novo continente (relevo, água, abrigo, cavernas). Os GLBs de `New Word/` não foram abertos (LFS) e os mapas R1 estão fora do repositório. Por isso o adaptador `NovoContinente` pode exigir uma camada de conversão que o plano não detalha.

## 9. Uso dos laboratórios pedidos

### 9.1 Laboratório de som (`labs/audio-criaturas` + `labs/criaturas-v01/som`)

| parte | modo (`09`) | versão |
|---|---|---|
| `MotorAudio` (espacialização, 24/8/4 vozes, roubo por prioridade) | PORTAR para TypeScript | V08 |
| Carga por proximidade (160 m) | PORTAR | V08 |
| Marcadores sincronizados aos clipes | PORTAR; contrato `anim` | V07, V08 |
| Testes 9/9 | PORTAR | V08 |
| Sons das 60 espécies | USAR como provisórios, marcados "pendente" | V08 |
| Rugido master do Varrisco (48 kHz) | USAR depois da aprovação | V08 |
| Pipeline do kit (22,05 kHz) | ADAPTAR: gerar o pacote a partir dos masters | V08 |
| Vocalização como sinal para a IA | Barramento de estímulos (som lógico) | V05 |
| Oclusão e ambiente | NOVO (nem o laboratório tem) | V08 |
| Som de contato só no acerto | Eventos `Contato` | V09 |
| Passos por superfície | Provedor de Mundo + eventos de passada | V08 |

### 9.2 Protótipo de luta (`labs/criaturas-v01/cena/luta.js`, `encontros`, `encontros-rs`)

| parte | modo | versão |
|---|---|---|
| Contrato de fases (`Requisicao`/`Saida`) | USAR (Rust, 6/6, 505/505) | V09 |
| Amostras da arma × cápsulas por osso | ADAPTAR para trilhas de contato pré-calculadas | V07, V09 |
| Separação dos troncos por caixas orientadas | PORTAR | V07 |
| Giro só por clipes | PORTAR, com histerese | V07 |
| "Sem contato, sem dano" (0 em 40 sementes) | Teste `T-V09-SEM-DANO-SEM-CONTATO` | V09 |
| Métricas de anti-padrões | `T-V09-ANTI-PADROES` | V09 |
| Varredura de 40 sementes | Calibração do resolvedor N2 | V09 |
| Lutas s29 e s32 | Regravadas no cliente da Build Real para comparação | V09 |
| Deslize de pé (pico mediano de 12 m/s) | Problema a resolver: `T-V07-PES` | V07 |
| Par arumbar × sirocauro | Único par liberado até a aprovação | V09 |

## 10. Otimização

- **O servidor já é Rust e o cliente já é TypeScript/Three.js.** O plano não propõe trocar de linguagem nem usar WASM como solução: os ganhos vêm de algoritmo, nível de detalhe e dados compactos.
- **Orçamentos por versão** [PROPOSTA]: p99 do passo ≤ 20 ms, pior passo ≤ 50 ms, CPU ≤ 1,25× a linha de base, RAM fora do cache ≤ linha de base + 20 MB, rede ≤ 1,2×. No cliente, com 200 criaturas visíveis em Iris Xe: p95 ≤ 16,7 ms e p99 ≤ 25 ms.
- **1.000 jogadores** é uma meta de **capacidade**, não de uma instância. Hoje: uma instância por jogador, cerca de 4,85 % de um núcleo e 62–65 MB [FATO-D]. A estimativa do próprio relatório é de cerca de 50 núcleos e 190 GB para 1.000 jogadores [FATO-D, estimativa]. O plano protege o custo por instância e entrega o relatório de capacidade na V13. **Não promete** que 1.000 jogadores caibam numa máquina.
- **Iris Xe:** nenhum FPS da Build Real foi medido. O único FPS em Iris Xe real é o do laboratório de criaturas [FATO-D]. Toda meta de cliente fica "pendente de medição" até alguém rodar o roteiro da V07 nesse hardware.
- **Técnicas** (`03` §15): integração preguiçosa, compactas de 24–32 B, N3 fatiado, grade espacial, orçamento de A*, fusão de malhas, *pooling*, LOD de animação e de áudio. [HIPÓTESE]: VAT ou impostores para o LOD2.

## 11. Critérios objetivos

- Cada versão de `06` tem uma seção "Critérios objetivos de aprovação" com números: contagens de testes, violações = 0, *digest* idêntico, limites de G4–G6.
- Os critérios que dependem de olhar ou ouvir (naturalidade, som) usam:
  - uma rubrica de 8 itens (`07` §2.1);
  - gravações com semente fixa;
  - o registro da **aprovação artística como estado separado**, nunca deduzido da validação técnica (`AGENTS.md`).
- **Nenhum critério de aprovação depende só da opinião do implementador.**
- **Ponto fraco:** os limites de equilíbrio do ecossistema (`C13`: nenhuma extinção, nenhuma espécie acima de 3× a população inicial) são uma **proposta** sem medição anterior. Podem exigir ajuste com dados, sempre com antes e depois registrados.

## 12. Autossuficiência

O pacote foi escrito para um implementador que **não viu esta conversa**. Ele traz:

- um prompt de partida (`11`);
- a ordem de leitura (`00` §2);
- os commits a conferir e as contagens de teste esperadas;
- os caminhos exatos e as linhas de código citadas;
- os comandos de teste;
- os contratos (`04`);
- os cenários com sementes (`07`);
- um checklist marcável (`10`);
- o que reaproveitar e de onde (`09`).

**Ele ainda depende de:**

1. documentos do próprio repositório que o pacote manda ler e não copia (`AGENTS.md`, `build real/README.md`, `build real/14-…`, `RELATORIO-OTIMIZACAO-V04.2.md`). Estão no repositório, nas branches citadas;
2. arquivos fora do repositório: os mapas R1 no disco do responsável e os binários LFS do New Word;
3. decisões do responsável (§4.1), que têm proposta padrão.

Se as branches citadas mudarem, `11` §2 manda conferir as pontas e registrar a diferença antes de começar.

## 13. Fatos, propostas, hipóteses e desconhecidos (consolidado)

### 13.1 Fatos verificados nesta auditoria [FATO-V / FATO-L]

- Testes: `wh-core` 23/23; `encontros-rs` 6/6 e matriz 505/505, idêntica ao JS; IA 193/195 (1 defeito de catálogo, 1 SIGKILL do ambiente); Hunters 127/127; codex 24/24; áudio 9/9.
- O código da Build Real em `f7bb54d` é idêntico ao de `27d3f12`. Nenhum PR foi mesclado. A `main` não contém a Build Real V04.x.
- Criaturas não persistidas; tempo reinicia em 0; abate de Hunter sem carcaça; criaturas congeladas além de 4.500 m; clima por instância; eventos em texto livre.
- O cliente da Build Real não tem áudio e já tem *culling* por oclusão de relevo.
- 27 das 34 espécies da Build Real têm LOD0 acima de 3.000 triângulos. Nenhuma exceção aprovada por escrito.
- Três defeitos em `niveis.js` (linhas 53/57, 147, 242).

### 13.2 Fatos documentados, não reexecutados [FATO-D]

- Custo por instância (4,85 % de um núcleo, 62–65 MB), estimativa para 1.000 jogadores.
- Resultados do piloto de luta (0 dano sem contato em 40 sementes; 26/40 vitórias do arumbar; deslize de pé).
- FPS do laboratório de criaturas em Iris Xe; fusão de malhas de 1.007 para 52 chamadas de desenho.
- Inexistência de testes de 8 h e 24 h na V04.2.

### 13.3 Propostas [PROPOSTA]

- Ordem e conteúdo das 13 versões.
- A arquitetura de `03`: autoridade única, IA em camadas, níveis N1/N2a/N2b/N3, trilhas de contato, barramento de estímulos, `ProvedorMundo`, clima universal, `EventoSim`, `world-state.v2`.
- Todos os limites de *gate* e de cenário. Os contratos de `04`.

### 13.4 Hipóteses a confirmar por teste [HIPÓTESE]

- Trilhas de contato a 30 Hz bastam para ≥ 95 % de paridade com `luta.js` (RK-08).
- Compactas de 24–32 bytes por indivíduo.
- Uma grade ecológica de 1 km equilibra custo e fidelidade.
- O resolvedor N2 calibrado por varredura de N1 reproduz as distribuições de resultado.
- VAT ou impostores no LOD2 viabilizam 200 criaturas em Iris Xe.
- O clima universal sem estado custa pouco com cache por célula e minuto (RK-15).

### 13.5 Desconhecidos [DESCONHECIDO]

- O conteúdo dos repositórios `carioca1111`.
- Os mapas R1 e os dados do New Word.
- O FPS da Build Real em qualquer GPU.
- A qualidade dos sons.
- Se o pipeline do portátil Windows funciona no ambiente do implementador.
- Se o implementador terá Iris Xe.
- A classe de porte oficial de cada espécie.

## 14. Conclusão

O plano está pronto para começar a V01 assim que o responsável:

1. confirmar a base (`27d3f12`);
2. confirmar a pasta nova (`game/build-real-v05/`);
3. confirmar a duração do dia ecológico.

Se não houver resposta, o implementador usa as propostas padrão e registra que as usou.

Os maiores riscos do plano são:

- **ecossistema instável** (RK-06);
- **picos na materialização** (RK-03);
- **metas de cliente sem hardware de medição** (RK-11, RK-12);
- **clipes ausentes** (RK-09).

Todos têm mitigação e rollback em `08`.
