# Revisão artística — roupas F10, rodada 2 (agente 10)

Data: 2026-12-05. Este é um parecer. A aprovação final cabe ao responsável humano.

**Veredito sugerido: reprovado.** A média subiu de 2,47 para 2,58. O mínimo exigido é 3,8.

- B1 foi resolvido em parte.
- B2, B3 e B4 continuam abertos.
- A melhora veio sobretudo das texturas e do fim dos buracos no peito em 7 camisas.
- A forma das calças, a saia da túnica longa e as luvas quase não mudaram.

Dados completos em `10-roupas-r2.json`. As medidas estão em `10-roupas-r2-medidas.json`. Elas foram feitas com `revisao10_medir.py` sem alteração, e o resultado da rodada 1 está em `10-roupas-medidas.json`.

## Notas (1–5), rodada 1 → rodada 2

| Critério | Camisas | Calças | Botas | Luvas | Geral |
|---|---|---|---|---|---|
| Identidade com o V05 | 3 → 3 | 3 → 3 | 3 → 3 | 3 → 3 | 3,00 → 3,00 |
| Silhueta na câmera de jogo | 3 → 3 | 2 → 2 | 3 → 3 | 2 → 2 | 2,50 → 2,50 |
| Anatomia | 3 → 3 | 3 → 3 | 3 → 3 | 2 → 2 | 2,75 → 2,75 |
| Proporção | 3 → 3 | 2 → 2 | 3 → 3 | 2 → 2 | 2,50 → 2,50 |
| Textura | 2 → **3** | 2 → **3** | 2 → **3** | 2 → 2 | 2,00 → **2,75** |
| Variedade | 2 → 2 | 2 → 2 | 3 → 3 | 2 → 2 | 2,25 → 2,25 |
| Naturalidade | 2 → 2 | 2 → 2 | 3 → 3 | 3 → 3 | 2,50 → 2,50 |
| Deformação | 1 → **2** | 2 → 2 | 3 → 3 | 3 → 3 | 2,25 → **2,50** |
| Encaixe | 2 → 2 | 2 → 2 | 3 → 3 | 3 → 3 | 2,50 → 2,50 |
| **Média** | 2,33 → 2,56 | 2,22 → 2,33 | 2,89 → 3,00 | 2,44 → 2,44 | **2,47 → 2,58** |

Só subiram as notas com evidência nas lâminas ou nas medidas:

- **Textura das camisas, calças e botas (2 → 3).**
  - A lã deixou de ler como cota de malha. Agora é um mosqueado de lã.
  - O cânhamo virou trama diagonal, não mais escama.
  - O `couro_rustico` do mocassim perdeu o mosaico de pedra.
  - A `cam_pelagem_curta` lê como pelo em fios.
  - As faixas da `bot_perneira` ficaram espaçadas e legíveis.
- **Textura das luvas (fica em 2).**
  - A `luv_pele` ainda lê como madeira ou mármore.
  - A `luv_mitene_la` some sobre a camisa de lã, porque tem a mesma tinta.
- **Deformação das camisas (1 → 2).**
  - Sumiram os buracos grandes no peito em `close_combate_greatsword` (túnica longa, gibão) e em `close_combate_knockdown` (túnica de linho, manga longa de lã).
  - Continuam os buracos da `cam_couro_laco` e as farpas da `cam_regata_couro`.
  - A medida em pose sobre pele visível não mudou: walk 2,0–9,2%, combate até 10,1%.

## Bloqueantes

| # | Status | Evidência |
|---|---|---|
| B1 — pele atravessa camisas em pose | **Parcial** | Peito limpo em walk e combate nas camisas que ocultam `peito`. Continua na `cam_couro_laco`, que não oculta nem `peito` (4) nem `costas_alta` (6): há buracos grandes no peito em greatsword. Só **7 de 10** camisas ocultam as duas regiões, e não 8. A `bata_cordao` oculta só `costas_alta`. A `couro_laco` e a `mangas_enroladas` não ocultam nenhuma das duas. A medida sobre pele visível ficou igual à da rodada 1: o atravessamento restante está fora do peito (gola, ombro, barra). |
| B2 — calças largas pintadas no corpo | **Aberto** | Folga mediana no bind: `linho_larga` 5,9 → 5,9 mm, `bombacha` 5,6 → 6,4 mm, `la_grossa` 5,9 → 6,0 mm. Só o p90 subiu: 11,9 → 17,3, 14,6 → 20,6 e 11,0 → 13,0 mm. No gerador, `folga_calca` só aplica `larga` entre z 0,25 e 0,84 e pondera pela normal lateral. Para as que não são bombacha, limita a folga a 6 mm abaixo de z 0,48. Por isso a perna abaixo do joelho continua justa. Nas lâminas `close_botas1_walk` (linhas 3–5) e `close_calcas_cintura`, as três ainda leem como legging. |
| B3 — calça atravessa a saia da `tunica_longa` | **Aberto** | A calça cinza aparece pela saia na vista de costas em `close_tunicas_walk`, `jogo_A_costas_walk` e `close_combate_greatsword`. O catálogo declara 8 conflitos para a peça. |
| B4 — calças em locomoção acima do portão (≤ 1%) | **Aberto** | Nenhuma das 10 calças passa. Em walk ficam entre 1,4 e 5,9%, e em run entre 1,4 e 6,8%. Algumas pioraram em run: `canhamo_reforcada` 5,2 → 6,8, `linho_larga` 4,2 → 5,8 e `perneiras` 4,1 → 5,5. |

## Pontos em aberto informados

Todos foram confirmados.

- **Luvas sem polegar.** As 5 luvas de dedos cobertos continuam sendo pás: `couro_curta`, `trabalho`, `mitene_la`, `pele` e `manopla_couro`.
- **Cós em V.** O cós ainda mergulha até o púbis nas três calças de `close_calcas_cintura`.
- **Mesma malha base.** As 10 camisas usam a mesma casca, de 689–690 triângulos.
- **Cores padrão de prévia.**
  - A `bot_deserto_faixa` continua vinho.
  - A `luv_mitene_la` continua azul.
  - A gola da `manga_longa_la` continua roxa.
  - A `tunica_linho` com a `linho_larga` lê como macacão, porque as duas têm a mesma tinta.

## Novos achados

- **Melhoraram:**
  - a pelagem da camisa;
  - o punho da `luv_punho_dobrado`, que agora tem evasê visível;
  - as faixas da `bot_perneira`;
  - o mocassim, agora sem pelo e sem mosaico;
  - a manopla e a luva de pele, que atravessam menos em walk (`luv_manopla_couro` 14,0 → 11,2%, `luv_pele` 4,8 → 2,7%).
- **A pelagem da `cal_pele` e da `bot_pele` virou chevron de pena ou folha.** Já não parece madeira, mas também não parece pelo. A peça ainda não tem franja no contorno.
- **Os cravos continuam invisíveis.** Em close aparecem como pontas de 2–3 mm na sola, e a 5 m não aparecem. A `bot_cravos` ainda lê como `cano_curto`.
- **Os bolsos da `cal_trabalho_bolsos` continuam pequenos.** São um quadrado de cerca de 5 cm na lateral da coxa e não leem na câmera de jogo.
- **Não mudaram:**
  - a `bot_couro_alta`, com 13,2% em walk na dobra do joelho e 14,9% em combate;
  - o reforço triangular escuro no joelho da `cal_canhamo_reforcada`;
  - a barra da `tunica_linho` e do `gibao_leve`, que ainda contorna as nádegas.
- **Melhorou em parte:** as faixas da `cal_perneiras` ainda tocam a boca da `bot_cano_curto` na vista frontal, mas menos que na rodada 1.

## Correções priorizadas

Ordem pelo ganho esperado na nota:

1. **Calças (B2 + B4).**
   - Na `linho_larga` e na `la_grossa`, tirar o teto de 6 mm abaixo do joelho e aplicar a folga em 360°, não só na lateral. A meta é mediana ≥ 20 mm na `linho_larga` e ≥ 12 mm na `la_grossa`.
   - Na `bombacha`, aplicar +40–60 mm de volume real, com punho preso acima do tornozelo.
   - Nas 10 calças, revisar folga e pesos no quadril e na virilha até walk e run ficarem ≤ 1%.
2. **`cam_tunica_longa` (B3).**
   - Fazer a saia em painéis com fenda lateral e traseira.
   - Pôr 70% dos pesos da saia no Hips.
   - Dar 40–60 mm de folga.
   - Ocultar `coxa_alta` da calça sob a saia.
3. **B1 residual.**
   - Ocultar o peito abaixo do decote na `cam_couro_laco`, dividindo a região, ou fechar o decote.
   - Fazer o mesmo na `cam_bata_cordao` e na `cam_mangas_enroladas`.
   - Medir de novo em `greatsword_heavy_high`.
4. **Luvas.**
   - Polegar separado nas 5 luvas de dedos cobertos.
   - Refazer a textura da `luv_pele`.
   - `luv_mitene_la` em creme.
5. **Cintura e barra.**
   - Cós horizontal, 2–3 cm abaixo do umbigo, nas 10 calças.
   - Barra reta afastada 25–35 mm na `tunica_linho` e no `gibao_leve`.
6. **Detalhes legíveis a 5 m.**
   - `bot_cravos`: 6–8 cravos de 12–15 mm.
   - `cal_trabalho_bolsos`: bolsos 3D de 14×18 cm.
   - `bot_deserto_faixa` em areia.
   - Gola da `manga_longa_la` sem roxo.
7. **`bot_couro_alta`:** recorte posterior de 3–4 cm no joelho.
8. **Variedade das camisas:** criar 2–3 malhas base, como regata justa, túnica com saia e gibão acolchoado em relevo.

## Lâminas

Ficam em `renders/revisao/10r2/` e vêm todas dos GLBs atuais. Foram feitas com `revisao10_jogo.py` sem alteração.

- `jogo_{A,B}_{frente,costas}_walk.png`: os mesmos lotes da rodada 1.
- Close-ups:
  - `close_tunicas_walk.png`
  - `close_calcas_cintura.png`
  - `close_botas{1,2}_walk.png`
  - `close_luvas{1,2}_walk.png`
  - `close_combate_greatsword.png`
  - `close_combate_knockdown.png`

Os parâmetros dos close-ups (faixa z, vistas, conjuntos) não foram registrados na rodada 1. Eles foram reconstruídos pela grade das lâminas e cobrem as mesmas peças. Alguns conjuntos trocam a calça ou a bota de fundo, e estão registrados no JSON.

O `controle_v05_walk10.png` não foi refeito, porque o V05 não mudou.

## Ressalvas

- As cores são as tintas de prévia de `roupas_render.py`.
- Só o LOD0 foi revisado, e as medidas usam só o corpo masculino atlético.
- O atravessamento é uma métrica indicativa. Nas camisas, ele não isola o peito: inclui gola, ombro e barra, e conta a pelve como visível mesmo quando há calça.
- Os números do portão técnico em bind (44/263 pares falhando, 62,1% de combinações válidas) vêm do agente técnico. Esta revisão não os mediu de novo.
