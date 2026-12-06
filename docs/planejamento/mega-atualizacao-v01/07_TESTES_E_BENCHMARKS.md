# 07 — Testes e benchmarks

Cenários, procedimentos, métricas e critérios de aprovação. **Todos os limites numéricos são [PROPOSTA]**: metas para aprovação, não medições. Valores de calibração de comportamento (taxas de sucesso etc.) devem ser revistos pelo responsável. A V01 mede a **linha de base** e os limites de desempenho passam a ser relativos a ela.

---

## 1. Infraestrutura de teste

| camada | ferramenta | existe? | o que a mega atualização acrescenta |
|---|---|---|---|
| Unitários Rust | `cargo test --release` (workspace `BR/server`) | sim (23/23) | um arquivo `tests/<tema>_vNN.rs` por versão |
| Cenários de simulação | `wh-sim-check` (`demo`, `exploracao-longa`) | sim | cenários nomeados `C01`–`C22` e `T-*`, com semente, duração, aceleração de tempo, *digest* e métricas em JSON |
| Oráculos JS | `node --test` nos laboratórios | sim (IA 193/195, Hunters 127/127, codex 24/24, áudio 9/9) | *scripts* de paridade que rodam o laboratório e o servidor com a mesma semente e comparam resultados discretos |
| Varredura de luta | `labs/criaturas-v01/ferramentas/medir-cena.mjs`, `varrer=1-40` | sim (laboratório) | `BR/tools/varredura-luta/` no servidor |
| Cliente | `client/src/perf.ts`, `recorder.ts` | sim | roteiro de câmera fixo e exportação de métricas por quadro (JSON) |
| Longa duração | teste de 2 h da V04.2 e de 420 min da V04.1 [FATO-D] | parcial | `BR/tools/soak/` (8 h real + 24 h acelerado) |

### 1.1 Formato de saída de cenário (obrigatório)

```json
{ "cenario": "C01", "versao": "V09", "commit": "<sha>", "semente": 1001, "sim_s": 600, "aceleracao": 1,
  "digest": "<fnv64>", "eventos": 1234, "invariantes": { "violacoes": 0 },
  "metricas": { "...": 0 }, "maquina": { "cpu": "...", "ram_gb": 16, "so": "...", "gpu": "..." }, "data": "AAAA-MM-DD" }
```

### 1.2 Regras de determinismo

- Cada cenário roda **duas vezes** e compara o *digest*.
- Cada cenário roda **uma terceira vez com salvar/carregar no meio** (no instante `sim_s/2`) e compara o *digest* final.
- Cenários estatísticos usam **varredura de sementes 1–40** (como o piloto de luta), além da semente principal.
- O *digest* tem de ser idêntico com clientes em 3D, Econômico e segundo plano (`C18`).

## 2. Cenários do pedido (C01–C22)

Espécies escolhidas entre as 34 da Build Real, salvo indicação. O par do piloto (arumbar × sirocauro) exige o perfil do sirocauro, que existe na matriz de 60 espécies e nos rigs `lab-v01`, mas não nos dados da Build Real. A V02 compila os 60 perfis e habilita para *spawn* só os 34 atuais. O sirocauro fica habilitado apenas em cenários de teste até aprovação.

Coluna **V** = versão em que o cenário entra (e depois vira regressão obrigatória).

| id | cenário | V | semente(s) | montagem | critérios quantitativos [PROPOSTA] | critérios qualitativos (revisão do responsável) |
|---|---|---|---|---|---|---|
| **C01** | Predador caçando presa | V05 (sem contato), V06, V09 (com contato) | 1001; 1–40 | Varrisco faminto (fome 0,8) a 120 m de grupo de Velsari (6), savana, dia, vento lateral | caça iniciada em ≤ 60 s em ≥ 90 % das sementes; 0 dano sem contato; sucesso em 10–60 % (faixa a calibrar); presa morta vira carcaça e é consumida | aproximação usa cobertura/vento; perseguição com acelerações plausíveis; presa foge do lado certo |
| **C02** | Predador desistindo da caça | V05, V09 | 1002; 1–40 | Varrisco com energia 0,3 perseguindo Velsari saudável em campo aberto | desistência (`DesistirCaca`) em ≥ 80 % das sementes antes de energia < 0,1; nenhum Varrisco morre de exaustão na perseguição | desistência legível (desacelera, observa, se afasta) |
| **C03** | Dois predadores disputando uma carcaça | V06 (simplificado), V09 | 1003; 1–40 | carcaça de Talvero; Varrisco comendo; Garruva chega | ≥ 70 % termina sem morte; o mais fraco (força relativa) cede em ≥ 75 % das sementes; carne contabilizada (conservação de massa) | ameaça antes do ataque; quem cede se afasta encarando |
| **C04** | Criatura expulsando um invasor | V09 | 29, 32 (piloto); 1–40 | arumbar × sirocauro, savana (piloto) | 0 dano sem contato; troncos ≤ 0,05 m; paridade de resultado por golpe ≥ 95 % com `luta.js`; ≥ 30 % das disputas terminam sem morte | comparação lado a lado com os vídeos do piloto aprovada |
| **C05** | Manada fugindo coletivamente | V05 (alarme), V11 (completo) | 1005; 1–40 | grupo de 10 Velsari; Varrisco surge a 60 m do lado da sentinela | ≥ 90 % do grupo em fuga ≤ 3 s após o primeiro alarme; dispersão máxima do grupo durante a fuga ≤ 3× a de repouso; 0 colisões de tronco | direção de fuga coerente; sem "manada robótica" (variação individual visível) |
| **C06** | Matilha realizando caça cooperativa | V11 | 1006; 1–40 | 3 Lobrapedra × Silvarano (140 kg; > 1,5× a massa de um Lobrapedra), floresta temperada | sucesso cooperativo > solitário na mesma configuração; papéis distintos atribuídos em ≥ 80 % das caçadas; nenhum Lobrapedra ataca sozinho presa acima do próprio limite | cerco legível; comunicação audível |
| **C07** | Animais protegendo filhotes | V09 (pais), V11 (grupo) | 1007; 1–40 | Mastélio mãe + filhote; Garruva se aproxima | defesa iniciada em ≥ 80 % das ameaças percebidas ao filhote; o filhote sobrevive mais que no controle sem defesa | posição da mãe entre ameaça e filhote |
| **C08** | Comunicação através de rugidos | V05 (lógico), V08 (audível) | 1008 | 2 Varriscos em territórios vizinhos; um ruge; Velsari a 200 m | o vizinho responde (rugido/aproximação/evita) em ≤ 10 s em ≥ 90 %; Velsari reage ao rugido (alerta/fuga) conforme distância; mesmo resultado com áudio desligado (*digest* igual) | rugido audível na direção correta (V08) |
| **C09** | Hunter enfrentando uma criatura | V10 | 1009; 1–40 | 1 Hunter (espada, nível 5) × Varrisco | 0 dano sem contato; ≥ 80 % das esquivas do Hunter entre o sinal e o contato; Hunter não ataca na própria recuperação; derrubada → resgate conforme a regra | leitura visual dos ataques; peso dos golpes |
| **C10** | Grupo de Hunters enfrentando uma criatura grande | V10 | 1010; 1–40 | 4 Hunters (espada, lança, espadão, armadilheiro) × Arumbar | papéis distintos; sem fogo amigo; sem sobreposição de corpos; abandono quando o risco excede o limiar (variante inviável: 100 %) | coordenação legível; ninguém "empilha" |
| **C11** | Animal ferido procurando abrigo | V05, V12 (clima) | 1011 | Cervalume com ferimento grave na perna; abrigo a 200 m | objetivo "abrigar-se" em ≤ 20 s em ≥ 90 %; chega ao abrigo em ≥ 70 % sem ataque; velocidade ≤ mobilidade × v_max | manqueira visível (V07) |
| **C12** | Ferimentos influenciando a movimentação | V04 (mecânico), V07 (visual) | 1012 | Velsari com fratura de pata vs. controle saudável | velocidade máxima ≤ fator de mobilidade × controle (±5 %); salto indisponível acima do limiar; nenhum giro acima de 1,05 × giroMax | marcha diferente (clipe/escala) |
| **C13** | Equilíbrio populacional prolongado | V06 | 1013, 1113, 1213 | comunidade de savana (Velsari, Talvero, Rambrél, Cromátil, Tarruco, Mastélio, Torvardo, Varrisco, Garruva) + floresta (Folhisco, Cervalume, Silvarano, Lobrapedra) por 365 dias ecológicos acelerados, sem Hunters | nenhuma espécie extinta nem > 3× a população inicial em 3/3 sementes; oscilações predador–presa amortecidas (amplitude do último trimestre ≤ do primeiro); `T-V06-SEM-RESPAWN` = 0 | gráficos revisados |
| **C14** | Escassez de recursos | V06, V12 | 1014 | seca: água e pasto da célula caem 70 % em 10 dias | aumento de deslocamento médio; disputas por água registradas; mortalidade concentrada em fracos/idosos/filhotes; recuperação após o fim da seca | — |
| **C15** | Migração | V06, V12 | 1015 | pasto esgotado numa região com melhor região a 8 km | ≥ 1 grupo migra em ≤ 5 dias; posição contínua (sem teletransporte, verificado em N3); chegada registrada | — |
| **C16** | Reprodução | V06 | 1016; 1–40 | 20 Velsari adultos (10 machos, 10 fêmeas) em condição boa, densidade abaixo de K | nascimentos dentro da janela de gestação da ficha (±1 dia); ninhada na faixa da ficha; mortalidade juvenil na faixa da ficha; 0 nascimento fora da estação (se a ficha tiver estação) | filhotes visíveis seguindo a mãe |
| **C17** | Continuidade da simulação fora de tela | V03 | 1017 | Varrisco sangrando + Velsari grávida + carcaça; Hunter se afasta 6 km por 2 h simuladas e volta | 0 curas por transição; 0 ressurreições; 0 teletransportes; Varrisco morre ou sobrevive conforme a fórmula integrada (±1 passo); parto no dia previsto; carcaça no estágio previsto; os mesmos ids | — |
| **C18** | Entrada e saída do Modo Econômico | V01 | 1018 | caçada C09 com o cliente alternando 3D ↔ Econômico ↔ segundo plano a cada 60 s | *digest* idêntico ao da execução só em 3D; sem perda de eventos no cliente (sequência contínua) | transições sem "salto" visível no estado |
| **C19** | Reconexão do jogador | V01, V03 | 1019 | desconectar no meio de um encontro; esperar 2 h de parede; reconectar | `sim_time_s` igual ao do desconectar (congelado); encontro retoma na mesma fase; céu/clima do horário atual de parede; nenhuma criatura nova sem nascimento | — |
| **C20** | Grandes confrontos | V07 (render), V09 | 1020 | 200 criaturas visíveis + 10 encontros simultâneos em N1 | servidor G4; cliente p95 ≤ 16,7 ms (Iris Xe); vozes de áudio ≤ limite; 0 dano sem contato | legibilidade dos encontros |
| **C21** | Consumo de CPU e RAM | V01 (base), todas | 1021 | B1 e B2 (§4) | dentro de G4 por versão; relatório com série temporal | — |
| **C22** | Estabilidade em sessões prolongadas | V13 (e parcial a cada versão: 1 h) | 1022 | 8 h reais + 24 h aceleradas, 8 Hunters em expedições contínuas | RAM sem crescimento > 5 % após a 1ª hora; 0 violações; 0 pânico; contadores de id coerentes; tamanho do estado estável | — |

### 2.1 Rubrica qualitativa (comum a cenários com revisão visual)

Cada item é respondido **sim/não** pelo responsável sobre a gravação. A aprovação exige "sim" em todos os itens aplicáveis.

1. O ataque tem preparação visível antes do contato?
2. O impacto parece ter peso (reação do alvo coerente com a massa do atacante)?
3. As patas parecem plantadas no chão (sem patinar) fora dos impactos?
4. As mudanças de direção parecem físicas (sem giro instantâneo)?
5. Os corpos nunca se atravessam de forma visível?
6. O comportamento parece de **animal** desta espécie (não genérico)?
7. O desfecho é variado entre sementes (nem sempre igual, nem sempre morte)?
8. O som acompanha a ação (V08+)?

## 3. Metas de cliente (a partir da V07)

| métrica | meta [PROPOSTA] | condição |
|---|---|---|
| Tempo de quadro p95 | ≤ 16,7 ms | Intel Iris Xe, 1080p, qualidade padrão, 200 criaturas visíveis, cenário C20, roteiro de câmera fixo de 120 s |
| Tempo de quadro p99 | ≤ 25 ms | idem |
| *Draw calls* de criaturas | ≤ 1 por criatura (LOD atual) | após a fusão de malhas |
| `mixer.update` | ≤ 3 ms por quadro (p95) | idem |
| IK de pés | ≤ 1 ms por quadro (p95) | só LOD0 |
| Áudio | ≤ 1 ms por quadro no *thread* principal | V08 |
| Memória JS | sem crescimento > 10 % em 30 min | — |

**Medição em Iris Xe:** o implementador pode não ter esse hardware. Nesse caso:

- entrega o roteiro (`BR/tools/bench-cliente/`) e mede numa máquina declarada;
- o número oficial em Iris Xe fica **pendente** até o responsável executar o roteiro.

O relatório nunca apresenta número de outra máquina como se fosse de Iris Xe. Referência existente: o laboratório de criaturas mediu 24–60 criaturas + 4–8 encontros a ~57–60 fps em Iris Xe real [FATO-D]. **A Build Real nunca teve FPS de GPU medido.**

## 4. Benchmarks

| id | nome | procedimento | métricas |
|---|---|---|---|
| **B1** | Servidor — mundo cheio | `wh-sim-check` com mapa 272 (ou sintético 870 km²) populado, 8 Hunters espalhados em 4 expedições, 1 h simulada, sem limitação de tempo real | passo p50/p95/p99/pior; ms por seção (níveis, IA, locomoção, encontros, saúde, N3, eventos, persistência); criaturas por nível; RAM (RSS e fora do cache); tamanho do estado |
| **B2** | Servidor — N1 denso | 200 criaturas em N1 + 10 encontros + 8 Hunters, 10 min | idem + custo por encontro e por decisão |
| **B3** | Cliente — 200 visíveis | ver §3 | ver §3 |
| **B4** | Rede | 3 clientes (3D, Econômico, segundo plano) em B2 | bytes/s por modo, tamanho médio de diferença, eventos por segundo |
| **B5** | Persistência | salvar e carregar em B1 a cada 10 s | bytes do estado; ms de serialização no *thread* de simulação; ms de escrita |
| **B6** | Longa duração | `C22` | séries de RAM, CPU, pior passo, ids, tamanho do estado |
| **B7** | Áudio | C20 com áudio | vozes ativas/virtuais, roubos, ms por quadro, MB decodificados |
| **B8** | Capacidade | N instâncias congeladas e ativas no mesmo host (como processos, como hoje) | CPU e RAM por instância ativa e congelada; projeção para 1.000 (**marcada como estimativa**) |

**Linha de base (V01):** B1, B2, B4, B5 e B8 rodados na V04.2.1 e na V01 na **mesma máquina**. Os resultados viram a referência dos *gates* G4 e G5. Referências históricas, que não substituem a medição local [FATO-D]:

- passo de exploração 2,20 ms (*digest* `ca74bf9f89216c13`);
- 5k/10k/20k criaturas → 1,59/2,79/6,79 ms por passo;
- 4,85 % de um núcleo em 2 h com cliente Econômico (V04.1);
- 62–65 MB de RAM fora do cache;
- 13,8/8,2/2,5 KB/s por modo.

## 5. Testes técnicos por versão (T-*)

| id | versão | verifica |
|---|---|---|
| T-V01-RECARGA | V01 | criaturas, tempo e prazos sobrevivem a salvar/carregar |
| T-V01-CARCACA-HUNTER | V01 | abate de Hunter vira carcaça e é removido no prazo |
| T-V02-PARIDADE-DADOS | V02 | *digest* da V01 = *digest* da V02 |
| T-V02-MUNDO-SINTETICO | V02 | servidor roda em mundo sintético sem hexágonos |
| T-V03-SEM-TELEPORTE | V03 | distância de rematerialização ≤ alcance |
| T-V03-SEM-CURA | V03 | nenhuma melhora de saúde em transição |
| T-V03-ENCONTRO-PRESO | V03 | encontro não termina por sair de foco |
| T-V04-SANGRA-E-MORRE-EM-N3 | V04 | morte no instante da fórmula |
| T-V04-HUNTER-RESGATE | V04 | regras de derrubada e resgate intactas |
| T-V05-SEM-ONISCIENCIA | V05 | decisões só com dados percebidos |
| T-V06-SEM-RESPAWN | V06 | nenhuma criação fora de nascimento, povoamento inicial e materialização |
| T-V07-PES | V07 | p95 do pé de apoio ≤ 0,3 m/s; pico ≤ 2 m/s fora de impactos |
| T-V07-GIRO | V07 | giro ≤ 1,05 × giroMax |
| T-V07-SOBREPOSICAO | V07 | troncos ≤ 0,05 m; cápsulas p99 ≤ 0,10 m |
| T-V08-SINCRONIA | V08 | som do contato ≤ 1 quadro do evento (p95) |
| T-V08-SEM-EFEITO-NA-SIM | V08 | *digest* com áudio ligado = desligado |
| T-V09-PARIDADE-LUTA | V09 | ≥ 95 % de resultados por golpe iguais ao piloto |
| T-V09-SEM-DANO-SEM-CONTATO | V09 | 0 dano sem contato |
| T-V09-ANTI-PADROES | V09 | métricas de `03` §6.4 |
| T-V10-RESGATE-PERMADEATH | V10 | regras atuais intactas |
| T-V10-SEM-FOGO-AMIGO | V10 | port do cenário 14 do hunters-codex |
| T-V10-PERSISTE-NO-MEIO | V10 | port do cenário 17 do hunters-codex |
| T-V11-SOLITARIO-NUNCA-AGRUPA | V11 | 0 vínculos sociais em espécies sem bloco `social` |
| T-V12-CLIMA-UNIVERSAL | V12 | mesmo céu em instâncias diferentes; congelada volta ao clima atual |
| T-V12-SEM-HEX | V12 | cenários no sintético; nenhum símbolo de hex fora do adaptador |
| T-V13-APARO | V13 | aparo só por contato lâmina × lâmina |
| T-V13-INICIATIVA | V13 | *slot* de ataque respeitado |
| T-V13-HITSTOP-DETERMINISTICO | V13 | *hitstop* não altera o *digest* entre execuções |

## 6. Métricas de anti-padrões de combate (T-V09-ANTI-PADROES)

| anti-padrão | métrica | limite [PROPOSTA] |
|---|---|---|
| parados trocando golpes | fração de ataques iniciados com ambos de velocidade < 0,2 m/s nos 2 s anteriores | ≤ 20 % |
| ataques repetitivos | mesmo ataque 3× seguidas pelo mesmo indivíduo | ≤ 5 % das sequências |
| deslizamento das patas | p95 do pé de apoio (fora do quadro de impacto) | ≤ 0,3 m/s |
| lateral artificial | deslocamento lateral > 0,3 m/s sem clipe lateral | 0 |
| sobreposição | troncos máx.; cápsulas p99 | ≤ 0,05 m; ≤ 0,10 m |
| fora de alcance | dano sem contato | 0 |
| através de obstáculos | contato com `linha_livre = falso` | 0 |
| rotação instantânea | giro > 1,05 × giroMax | 0 |
| sem preparação | `sinal + antecipacao` abaixo do mínimo do porte | 0 |

## 7. Modelo de relatório de versão (`RELATORIO-VNN.md`)

```
# Relatório VNN — <nome>
Base: <branch>@<sha>  ·  Entrega: <branch>@<sha>  ·  Data
## Estados: validação técnica | aprovação artística | publicação | integração
## O que foi feito (com caminhos)
## Testes: tabela comando → resultado (n/n)
## Cenários: tabela id → semente → digest → critérios (passou/falhou + valor medido)
## Benchmarks: tabela métrica → linha de base → medido → limite → máquina
## Estimativas (separadas das medições)
## Desvios do plano e justificativa
## Pendências e decisões necessárias do responsável
## Rollback verificado (como foi testado)
```
