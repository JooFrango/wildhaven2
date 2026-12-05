# F8 — Avaliação artística global da população procedural

Data: 2026-12-05. Avaliador independente. Este documento é um parecer: a aprovação final cabe ao responsável humano.

**Veredito sugerido: reprovado.** A média é 2,71. O plano exige média ≥ 3,8 e nenhum critério abaixo de 3. Três critérios ficaram abaixo de 3: silhueta, naturalidade e defeitos.

Dados completos em `F8-global.json`.

## Como foi avaliado

- Lote de 100 Hunters gerado com a seed `WH-F8-0001` por `gerarLote` (`src/procedural/gerador.js`), com o catálogo real `catalogos/indice.json`. As armaduras de teste ficam fora.
- Cada Hunter foi montado pelo mesmo caminho do visualizador (`remontar`, com decalques). A GPU era real: ANGLE D3D11, Intel Iris Xe.
- Script: `testes/ui/f8-galeria.mjs`. Ele grava as identidades em `renders/f8/identidades.json`.
- Cada célula das lâminas tem três vistas:
  - corpo em 3/4 andando (`Walking`, t = 0,5), luz neutra;
  - rosto em pose neutra, luz dia;
  - recorte da câmera de jogo do app (`[0, 9, 9]`, FOV 32), em escala nativa para uma tela de 768 px.
- Vistas próximas de 8 Hunters (#002, #011, #019, #024, #055, #072, #075, #089) mostram:
  - frente e costas andando, mais a câmera de jogo ampliada 2×;
  - rosto em close, com luz dia e entardecer.
- Referência de identidade: `labs/hunters/assets/hunter-v05/hunter_combat_v05_render.png`.
- Não houve medição automática de interpenetração. A contagem de defeitos é visual, nas lâminas, cruzada com as peças de cada identidade.

## Notas (1–5)

| Critério | Nota | Justificativa e evidência |
|---|---|---|
| Identidade com o V05 | 3 | O corpo, o rig e as proporções vêm do V05 e a família facetada se reconhece. Mas todas as roupas usam textura de tricô de alta frequência e estampas, longe das cores chapadas do V05. Os rostos são mais angulosos que o V05, com nariz em cunha (lâminas 1–4). |
| Silhueta na câmera de jogo | 2 | Na escala nativa, cerca de 66 dos 100 Hunters têm a mesma silhueta: manga longa, coxa em balão ou legging, luva e bota. Só a túnica longa (7), a regata (11) e o cabelo mudam o contorno. Homens e mulheres quase não se distinguem pelo corpo. As mãos leem como garras claras. |
| Variedade real | 3 | As 100 combinações são distintas e nenhum Hunter parece cópia de outro. Há 34 penteados e 16 tons de pele. Mesmo assim, os rostos leem como o mesmo crânio, as camisas compartilham a malha e 100/100 usam as 4 peças. A variação percebida vem sobretudo da cor. |
| Coerência de conjunto | 3 | A paleta de tinturas naturais e os arquétipos dão unidade à maioria. Há conjuntos berrantes: #001 (camisa de pelagem com espinha de peixe rosa, calça de folhas, mocassim roxo), #055 (estampa de girafa), #075 (escamas brancas), #044 (zigue-zague), #056 e #071 (rosa com roxo). Todos usam luvas, inclusive com sandálias. |
| Naturalidade de pele, cabelo e olhos | 2 | A pele é boa, com 16 tons em luz dia e entardecer, e os olhos leem bem no close. O cabelo puxa a nota para baixo. 19 de 73 Hunters com menos de 45 anos estão visivelmente grisalhos (ex.: #001, 32 anos, grisalho 0,15). O crespo volumoso parece pedra cinza. Barbas longas em cones. Sobrancelhas quase invisíveis em 4 das 8 vistas próximas. |
| Distribuição de sexo, corpo, idade e pele | 4 | Sexo: 54 homens e 46 mulheres. Idade: 23 de 18–29, 50 de 30–44, 17 de 45–59 e 10 com 60 ou mais. Há 16 tons de pele, 30% escuros (pele_11 a pele_16). Corpo: atlético 32, musculoso 26, robusto 21, magro 13, pesado 8, com viés para corpos fortes. Magro e pesado se distinguem. |
| Defeitos visíveis | 2 | 40 dos 100 têm ao menos um defeito de forma ou geometria visível (tabela abaixo), além das luvas sem polegar em todos. |
| **Média** | **2,71** | |

## Defeitos por tipo

| Tipo | N | Seeds (índice no lote) |
|---|---|---|
| Remendo em triângulo chapado na camisa `cam_canhamo_v01` (11 de 11) | 11 | #011 WH-DTWE-EV87, #018 WH-LVTS-V21Y, #019 WH-U409-TW48, #030 WH-GUH9-2CBG, #032 WH-A45J-2BZB, #037 WH-EHIM-5SV2, #040 WH-J3PT-03F3, #083 WH-3G72-V2M7, #087 WH-34VI-EARK, #099 WH-T3SW-TA3V, #100 WH-SOI4-AZ0Q |
| Remendo, reforço ou rasgo em triângulo chapado nas calças | 15 | #003, #005, #020, #024, #042, #043, #057, #061, #071, #073, #080, #087, #091, #096, #098 |
| Laço do `cam_couro_laco_v01` solto à frente do peito | 7 (+#028 provável) | #013, #022, #026, #042, #060, #079, #098 |
| Gola do `cam_gibao_leve_v01` lida como anel separado | 4 | #004, #031, #049, #090 |
| Luva em forma de garra, sem polegar | 100 usam luvas; 8/8 nos closes | #002, #011, #019, #024, #055, #072, #075, #089 |
| Cabelo flutuando (tufo da calvície na têmpora) | 1 (+#100 a verificar) | #075 WH-799N-ANYG |
| Crespo volumoso que parece pedra | 7 | #024, #039, #049, #051, #071, #087, #099 |
| Barba em cones ou contas que lembram dentes ou colar | 8 | #011, #014, #040, #051, #072, #088, #091, #096 |
| Grisalho precoce (< 45 anos, grisalho ≥ 0,15) | 19 | #001, #010, #018, #023, #025, #031, #034, #037, #039, #044, #047, #048, #051, #056, #061, #070, #081, #083, #096 |
| Sobrancelha quase invisível (amostra de 8) | 4 | #002, #024, #055, #075 |
| Pele atravessando roupa | 0 | nenhum caso confirmado na escala das lâminas |
| Cabelo atravessando roupa | 0 | nenhum caso confirmado; não dá para verificar em miniatura |
| Cores estouradas | 0 | — |
| Peça faltando | 0 | 0 peças sem GLB, 0 decalques fora do atlas, 100/100 válidas |

As seeds completas estão em `F8-global.json` e em `renders/f8/identidades.json`.

## Os 5 problemas que mais pesam

1. **Silhueta única.** As 10 camisas usam a mesma malha. As calças ficam em legging ou balão. Luvas e botas aparecem em 100% dos Hunters. Na câmera de jogo, só a cor e o cabelo distinguem um Hunter do outro.
   - Sugestão: criar 3–4 malhas-base de camisa (justa, solta, túnica, colete sem manga).
   - Sugestão: dar à calça volume real do joelho para baixo.
   - Sugestão: tornar a luva opcional (peso de ~50%), com mãos nuas por arquétipo.
2. **Remendos em triângulo chapado e laço solto.** Aparecem em 11 de 11 camisas `cam_canhamo` e em 15 calças confirmadas. O laço do `cam_couro_laco` fica solto em 7. Tudo isso lê como polígono quebrado.
   - Sugestão: fazer o remendo como recorte retangular, com costura, na textura da peça, ou como geometria com espessura colada ao tecido.
   - Sugestão: fazer o laço com ilhós e encostado ao tecido.
3. **Rostos repetidos.** Todos têm o mesmo crânio facetado e o mesmo nariz em cunha. Rosto masculino e feminino quase não se diferenciam (#055, mulher de 35 anos, lê como homem). As sobrancelhas quase somem.
   - Sugestão: ampliar os morphs de mandíbula, maçã e nariz por preset.
   - Sugestão: fazer presets femininos menores e menos angulosos.
   - Sugestão: dar mais contraste e espessura ao decalque de sobrancelha.
4. **Cabelo.** Há grisalho precoce em 19 Hunters. O crespo volumoso parece pedra cinza. As barbas longas parecem cones ou dentes.
   - Sugestão: no grisalho, aplicar uma curva no shader (g²) ou levar o início médio para 45 anos ou mais.
   - Sugestão: modelar o crespo como massa contínua com recortes, com a cor seguindo a eumelanina.
   - Sugestão: modelar a barba como massa única.
5. **Textura e estampa fora do estilo V05.** O tricô de alta frequência em todas as roupas faz ruído na câmera de jogo. Estampas berrantes como girafa (#055), escamas brancas (#075) e zigue-zague (#044) se afastam do V05 chapado.
   - Sugestão: usar blocos de cor com 2–3 tons e ruído leve, como no V05.
   - Sugestão: limitar estampas a no máximo 10%, só em peças e arquétipos compatíveis.
   - Sugestão: usar paleta por arquétipo, com no máximo 1 cor saturada.

## O que funciona bem

- Parte técnica:
  - 100/100 identidades válidas;
  - 0 peças sem GLB, 0 decalques fora do atlas e 0 exceções na GPU real;
  - cada Hunter é reproduzível pela seed.
- Distribuição equilibrada de sexo, idade e tom de pele. Os 16 tons de pele são naturais, 30% deles escuros, e nenhuma cor estoura.
- Os 34 penteados dão silhueta de cabeça legível na câmera de jogo: coques, tranças, moicano e volume.
- Os olhos têm 12 cores, legíveis no close. A pele lê bem na luz dia e no entardecer.
- Magro, atlético e pesado se distinguem. A base e o rig do V05 animam sem quebra no `Walking`.
- Nenhuma combinação se repete entre os 100.

## Arquivos

- Lâminas: `renders/f8/lamina-01.png` a `lamina-04.png` (25 Hunters cada, com o rótulo da seed).
- Vistas próximas: `renders/f8/proximas-corpo-a.png`, `proximas-rosto-a.png`, `proximas-corpo-b.png`, `proximas-rosto-b.png`.
- Identidades: `renders/f8/identidades.json`.
- Script: `testes/ui/f8-galeria.mjs`. Para refazer as lâminas, rode `node testes/ui/f8-galeria.mjs`. Para as vistas próximas, rode `F8_SUFIXO=-a node testes/ui/f8-galeria.mjs 1,10,18,23`, com índices a partir de 0.
