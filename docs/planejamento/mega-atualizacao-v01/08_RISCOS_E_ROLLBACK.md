# 08 — Riscos e rollback

Riscos técnicos, incompatibilidades e estratégias de recuperação. Probabilidade (P) e impacto (I) em Baixa/Média/Alta, como **estimativa de planejamento**.

---

## 1. Estratégia geral de rollback

1. **Pasta nova da Build Real** (`game/build-real-v05/`, se aprovada): a V04.2 continua intacta e jogável. Rollback total = voltar ao portátil V04.2 publicado.
2. **Uma branch e um PR em rascunho por versão.** Nada é mesclado sem o responsável.
3. **Feature flags por versão** no servidor (`WH_MEGA_V01` … `WH_MEGA_V13`) e no cliente (parâmetros de URL/configuração: `?anim=legado`, `?audio=0`).
   - Desligar a *flag* da versão N **não** desliga as anteriores.
   - Cada versão documenta o comportamento com a *flag* desligada e o testa (G7).
4. **Dados versionados e reversíveis:**
   - `world-state.v2` é gravado ao lado de uma cópia v1 (até a V03);
   - cada mudança posterior do estado acrescenta campos opcionais com valor padrão;
   - campo novo nunca é obrigatório para carregar.
5. **Código legado mantido em módulo `legado`** até a aprovação da versão seguinte: cascata de IA, `combat::strike`, *spawn* por proximidade, clima por instância.
6. **Rollback testado:** o relatório de cada versão traz o teste de "*flag* desligada → cenários da versão anterior passam com o mesmo *digest* da versão anterior".

## 2. Registro de riscos

| id | risco | P | I | gatilho de detecção | mitigação | rollback |
|---|---|---|---|---|---|---|
| RK-01 | O estado persistido com criaturas fica grande e o salvamento trava o passo | M | A | B5: estado > 2 MB ou serialização > 20 ms no *thread* | compactas (24–32 B), serializar fora do passo (como hoje), salvar só o que mudou se medido necessário | `WH_MEGA_V01=0` (não persiste criaturas) |
| RK-02 | Migração v1→v2 produz tempos incoerentes (prazos no futuro) | M | A | `T-V01-RECARGA` | `sim_time_s` = maior tempo persistido; teste com estados reais da V04.2 | cópia v1 + binário V04.2.1 |
| RK-03 | Materialização gera picos de passo (repetindo a lição dos picos de *spawn* de 105–454 ms) | A | A | pior passo > 50 ms em B1 | camada eco pré-computada; materialização fatiada; nenhuma leitura síncrona de disco fora da janela | `WH_SPAWN_LEGADO=1` |
| RK-04 | Violação de continuidade escondida (cura, teletransporte) | M | A | invariantes (`04` §6) | invariantes em todo cenário; testes dedicados `T-V03-*` | `WH_MEGA_V03=0` |
| RK-05 | Paridade JS ↔ Rust impossível bit a bit | A | B | divergência numérica | paridade só em resultados discretos (prática de `encontros-rs`, 505/505) | — |
| RK-06 | Ecossistema instável (explosão, extinção, doença que extermina) | A | A | `C13` | parâmetros só em dados; 3 sementes × 365 dias antes de liberar; teto de prevalência; sentinela | `WH_MEGA_V06=0` (taxas simples da V03) |
| RK-07 | Utilidade produz comportamento oscilante ou "estranho" | M | M | histerese violada; revisão visual | inércia + tempo mínimo; registro de motivo e pontuação; ferramenta `depurar-ia` | `WH_MEGA_V05=0` (cascata) |
| RK-08 | Trilhas de contato a 30 Hz imprecisas | M | M | `T-V09-PARIDADE-LUTA` < 95 % | taxa maior nos clipes rápidos; cápsulas por quadro só onde há movimento | `WH_MEGA_V09=0` |
| RK-09 | Clipes ausentes (curvas, giro, manquejar, ataques do Hunter) | A | M | relatório de repertório | *fallback* com taxa de giro baixa; pendência para a trilha artística; **sem** editar GLBs aprovados | — |
| RK-10 | Orçamento de triângulos: 27/34 espécies acima de 3.000 | A (fato) | M | relatório da V02 | não trocar asset sem aprovação; usar o LOD existente mais leve a partir de distância média; trilha artística com versões reduzidas já em revisão | — |
| RK-11 | FPS em Iris Xe não atingido com 200 criaturas | M | A | B3 | fusão de malhas (1.007 → 52 *draw calls* no laboratório [FATO-D]); LOD de animação; *pooling*; [HIPÓTESE] VAT/impostores para LOD2 | `?anim=legado`; reduzir o limite de criaturas desenhadas (não o simulado) |
| RK-12 | Medição em Iris Xe indisponível ao implementador | A | M | ausência de hardware | roteiro de benchmark para o responsável; número oficial "pendente" | — |
| RK-13 | Áudio: *autoplay*, memória, dois pipelines | M | M | B7 | `AudioContext` após gesto; carga por proximidade; pacote único gerado | `?audio=0` |
| RK-14 | Sons não aprovados artisticamente | A | B | escuta do responsável | estado "pendente"; camada provisória marcada | trocar o banco para "desligado" |
| RK-15 | Clima universal sem estado fica caro ou diferente do atual | M | M | `T-V12-*`, B1 | cache por célula/minuto; comparar distribuições de tipos de clima com o atual | `WH_MEGA_V12=0` |
| RK-16 | Dados do novo continente não publicados a tempo | A | B | dependência externa | adaptador como interface + sintético de 870 km² | — |
| RK-17 | Mudança de balanceamento do Hunter quebra regras aprovadas | M | A | `gameplay_rules` 7/7; `T-V10-RESGATE-PERMADEATH` | *flag*; paridade com a Alpha mantida no legado | `WH_MEGA_V10=0` |
| RK-18 | Expectativa de PvP entre contas | M | M | — | escopo explícito; núcleo pronto para instância compartilhada futura | — |
| RK-19 | Base escolhida (V04.2.1 em rascunho) é rejeitada | B | M | decisão do responsável | o código da V04.2.1 muda só 9 arquivos sobre `ed4997d`; refazer a cópia da pasta sobre `ed4997d` é mecânico | recriar a branch V01 sobre `ed4997d` |
| RK-20 | Laboratórios (PRs #12–#14) mudam durante a implementação | M | B | novos commits nos PRs | portar citando o commit de origem; os oráculos são fixados por commit no teste de paridade | — |
| RK-21 | Custo por instância cresce e inviabiliza os 1.000 jogadores | M | A | G4 | orçamento cumulativo por versão; N3 preguiçoso; relatório de capacidade (V13) | *flags* da versão que estourou |
| RK-22 | Testes longos inviáveis no ambiente do implementador | M | M | — | 24 h acelerado + 8 h reais; registrar a limitação | — |
| RK-23 | Conflito com o trabalho paralelo de assets/continente (edição dos mesmos arquivos) | B | M | diff fora do escopo da versão | regra: a versão só toca `BR/`, `tools/` próprios e `docs/`; nada em `assets/` aprovados nem em `New Word/` | reverter o commit fora do escopo |
| RK-24 | Dados de espécie com valores inventados por "falta de fonte" | M | A | relatório de proveniência | o compilador recusa número sem proveniência | — |
| RK-25 | O cliente antigo quebra com campos novos | B | M | G7 | todos os campos novos opcionais; teste com o cliente da versão anterior | — |

## 3. Incompatibilidades conhecidas e como tratar

| incompatibilidade | onde | tratamento |
|---|---|---|
| Laboratório de IA usa níveis por **câmera/observação**; a Build Real usa **atores** (Hunters) | `niveis.js` `atribuirNiveis` vs. `relevancia` | adotar atores (regra da Build Real: "níveis por proximidade e interação dos Hunters, não da câmera", `build real/README.md`) |
| Tempo do laboratório é contínuo por cenário; o da Build Real é passo fixo de 0,2 s | todos | integrar em forma fechada; contato com subpassos dentro do passo |
| `luta.js` usa esqueleto animado a 60 Hz no navegador | piloto | trilhas pré-calculadas no servidor |
| `encontros` usa `DT = 1/60` | `encontros-rs` | o resolvedor N2 é por fases (não depende do DT do passo); N1 usa trilhas |
| Kit de áudio 22,05 kHz vs. master 48 kHz | `labs/audio-criaturas`, `assets/audio` | pacote de cliente gerado a partir dos masters quando aprovados |
| Clima por instância (código) vs. universal (decisão) | `climate.rs` | V12 |
| IDs de espécie com hífen e com sublinhado | dados e fichas | tabela de aliases (V02) |
| Hunter com HP escalar vs. regiões humanas do laboratório | `hunter.rs` vs. `labs/hunters` | V04 com migração e *flag* |

## 4. Procedimento de recuperação quando um *gate* falha

1. **Não afrouxe o critério.** Registre o valor medido e o limite.
2. Identifique a seção do passo responsável (B1/B2 por seção).
3. Tente a mitigação listada no risco correspondente.
4. Se em 2 tentativas não resolver:
   - desligue a *flag* da parte problemática;
   - entregue o resto;
   - abra uma pendência no relatório com dados;
   - peça decisão ao responsável.
5. Nunca declare "publicado" ou "aprovado" sem a verificação correspondente (`AGENTS.md`).
