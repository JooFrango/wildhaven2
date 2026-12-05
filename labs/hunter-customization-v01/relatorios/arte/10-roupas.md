# Revisão artística — F4 roupas (agente 10)

Data: 2026-12-05. Este é um parecer. A aprovação final cabe ao responsável humano.

**Veredito sugerido: reprovado, com retrabalho.** Média 2,47 (mínimo exigido: 3,8). O critério mais baixo tem nota 1 (deformação das camisas). Há 4 bloqueantes.

Dados completos em `10-roupas.json`. As medidas estão em `10-roupas-medidas.json`.

## Notas (1–5)

| Critério | Camisas | Calças | Botas | Luvas | Geral |
|---|---|---|---|---|---|
| Identidade com o V05 | 3 | 3 | 3 | 3 | 3,00 |
| Silhueta na câmera de jogo | 3 | 2 | 3 | 2 | 2,50 |
| Anatomia | 3 | 3 | 3 | 2 | 2,75 |
| Proporção | 3 | 2 | 3 | 2 | 2,50 |
| Textura | 2 | 2 | 2 | 2 | 2,00 |
| Variedade | 2 | 2 | 3 | 2 | 2,25 |
| Naturalidade | 2 | 2 | 3 | 3 | 2,50 |
| Deformação | 1 | 2 | 3 | 3 | 2,25 |
| Encaixe | 2 | 2 | 3 | 3 | 2,50 |
| **Média** | 2,33 | 2,22 | 2,89 | 2,44 | **2,47** |

## Lâminas

As lâminas existentes estão em `renders/roupas/`:

- `itens_{cam,cal,bot,luv}.png`
- `corpos_conjunto{1,2,3}.png`

As lâminas novas estão em `renders/revisao/10/`. Todas saem dos GLBs exportados e reimportados sobre a base, com o culling do runtime:

- `jogo_{A,B}_{costas,frente}_walk.png`: câmera de jogo em perspectiva, a cerca de 5 m e 2,4 m de altura, com FOV vertical de 50° e 1920×1080. Cada lâmina mostra 5 conjuntos em `hunter_walk`. As 40 peças aparecem uma vez cada.
- `controle_v05_walk10.png`: o V05 no mesmo quadro. Mostra que os braços à frente e a mão em forma de pá vêm do clipe e do V05, não das roupas.
- `close_tunicas_walk.png`, `close_calcas_cintura.png`, `close_botas{1,2}_walk.png`, `close_luvas{1,2}_walk.png`: close-ups.
- `close_combate_greatsword.png`, `close_combate_knockdown.png`: poses extremas de combate.

## Bloqueantes

1. **B1 — Todas as camisas: a pele atravessa o peito e o abdômen em pose.**
   - Em caminhada aparecem manchas de pele (`close_luvas1/2_walk`). No extremo de combate abrem buracos grandes no peito (`close_combate_greatsword`).
   - Causa: `peito` e `costas_alta` ficam fora de `regioesOcultas`, porque a cobertura medida é 0,965–0,988. Faltam 1–2 vértices na gola.
   - O portão técnico 06 só mediu a pose de bind.
2. **B2 — `cal_linho_larga`, `cal_bombacha`, `cal_la_grossa`: roupa que parece pintada no corpo.**
   - A folga mediana é de 5,6–5,9 mm, com a mesma silhueta da `cal_couro_justa`.
3. **B3 — `cam_tunica_longa`: a calça atravessa a saia ao caminhar.**
   - A saia abre junto com a coxa.
   - A peça tem 13 conflitos declarados.
4. **B4 — Calças em locomoção acima do portão.**
   - Em walk e run, 1,4–6,5% dos vértices ficam mais de 5 mm dentro da pele visível. O portão permite ≤ 1%.
   - A medida é indicativa e precisa ser confirmada pelo agente técnico.

## Achados principais

- **Câmera de jogo.**
  - Leem bem: comprimento de manga, regata, túnica longa, cano das botas, manopla e braçadeira.
  - Não leem: os cravos, as faixas da luva, as tiras da sandália, os bolsos e o acolchoado do gibão (que existe só na textura).
  - Também não lê a pelagem, porque o contorno da peça fica liso.
  - 8 das 10 calças têm a mesma silhueta de legging.
- **Texturas.**
  - A pelagem lê como veio de madeira.
  - A lã azul lê como cota de malha.
  - O cânhamo lê como escama de réptil.
  - O `couro_rustico` do mocassim lê como calçamento de pedra.
  - A bota "do deserto" é de feltro vermelho-vinho.
- **Luvas.** As 5 luvas de dedos cobertos são pás sem polegar e leem como luvas de boxe.
- **Variedade e encaixe.**
  - As 10 camisas usam a mesma casca de 688–690 triângulos.
  - Só 38,9% das 10.000 combinações são válidas pelos conflitos declarados. Os piores casos são `tunica_longa` (13), `tunica_linho` (11), mocassim e perneira (9 cada).
- **Naturalidade.**
  - As barras da `tunica_linho` e do `gibao_leve` contornam as nádegas.
  - O cós das calças desce em V até o púbis.
- **Deformação fora das camisas.**
  - `bot_couro_alta`: 13% dos vértices atravessam em walk, na dobra do joelho.
  - `luv_manopla_couro`: 14% em walk, no cotovelo.
  - `cal_perneiras`: as faixas atravessam o cano da `bot_cano_curto`.
  - `cal_bombacha`: o punho atravessa o mocassim.

## Top 10 correções

1. Nas camisas, ocultar `peito` e `costas_alta`: dividir a região na linha da gola ou aceitar cobertura ≥ 95% quando a gola sela o pescoço. Aumentar a folga do peito em 12–15 mm e medir de novo em pose.
2. Rodar o `roupas_teste.py` também em `hunter_walk`, `hunter_run` e em 4 extremos de combate.
3. Dar folga real às calças largas:
   - `linho_larga`: +25–35 mm;
   - `bombacha`: +40–60 mm, com punho preso;
   - `la_grossa`: +10–15 mm.
4. Corrigir as saias:
   - `tunica_longa`: saia em painéis com fenda, pesos 70% no Hips, folga de 40–60 mm e calça oculta na coxa alta;
   - `tunica_linho` e `gibao_leve`: barra reta afastada 25–35 mm.
5. Pôr a barra da camisa em camada acima do cós da calça, ou recolher o cós 5–8 mm. A meta é ≥ 80% de combinações válidas.
6. Fazer o cós horizontal, 2–3 cm abaixo do umbigo, com faixa de 3–4 cm.
7. Refazer as texturas problemáticas:
   - pelagem sem veio de madeira, com franja geométrica de 3–5 cm;
   - lã com `escalaUV` de 1,5–2 e menos contraste;
   - cânhamo com trama diagonal;
   - `couro_rustico` sem o mosaico.
8. Luvas: polegar separado, dedos com dobra e espessura de 2 mm. Diferenciar os punhos:
   - `punho_dobrado`: evasê de 3 cm;
   - `trabalho`: punho reto de 5 cm;
   - `mitene`: punho canelado.
9. Tornar os detalhes legíveis a 5 m:
   - cravos de 12–15 mm, 6–8 por bota;
   - faixas da luva com 15–20 mm;
   - tiras da sandália com ≥ 12 mm, em cor escura;
   - bolsos 3D de 14×18 cm;
   - cordão da bata com 8–10 mm.
10. Ajustar cores padrão e formas:
    - `bot_deserto_faixa` em areia;
    - mitene creme;
    - manopla em `couro_curtido`, 4–5 cm mais curta;
    - gola da `manga_longa_la` sem roxo;
    - `bot_couro_alta` com recorte posterior de 3–4 cm.

## Ressalvas

- As cores são as tintas de prévia por família definidas em `roupas_render.py`, não a paleta final.
- Só o LOD0 foi revisado.
- As medidas usam só o corpo masculino atlético.
- A métrica de atravessamento é indicativa. Nas camisas ela já dá 5–9% no bind, por causa de ombros e axilas, então ali vale o aumento em pose junto com as lâminas.
