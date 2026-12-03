# Cobertura de áudio das criaturas

Gerado por `tools/cobertura.mjs` a partir de `manifest/`. Não editar à mão.

| | espécies | clipes | som próprio | compartilhado | silêncio intencional | marcadores |
|---|---:|---:|---:|---:|---:|---:|
| Build Real (catálogo de gameplay v04) | 34 | 589 | 95 | 342 | 152 | 1038 |
| Só no laboratório (IA v4, protótipo) | 4 | 126 | 28 | 58 | 40 | 145 |
| **Total** | **38** | **715** | **123** | **400** | **192** | **1183** |

**Som próprio** = o clipe usa a voz da espécie. **Compartilhado** = só camadas comuns (passada, solo, golpe, foley), na altura e no peso da espécie. **Silêncio** = nenhum evento audível, de propósito (repouso, observação, giro) ou porque a animação não move o que soaria (ver nota).

## Por espécie

| espécie | origem | modelo lido (LOD0) | LODs | mesmos clipes nos LODs | integração atual | massa | pé · voz | clipes | próprio/compart./silêncio | marcadores |
|---|---|---|---:|---|---|---:|---|---:|---|---:|
| Folhisco | build-real | `folhisco/folhisco-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 2.5 | ave · ave_pequena | 15 | 3/7/5 | 16 |
| Lobrapedra | build-real | `lobrapedra/v02/lobrapedra-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 55 | pata · canideo | 16 | 3/9/4 | 26 |
| Silvarano | build-real | `silvarano/silvarano-temperate-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 140 | casco · cervideo | 28 | 4/13/11 | 42 |
| Cavoru | build-real | `cavoru/cavoru-forest-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 83 | pata · roedor_grande | 27 | 3/17/7 | 42 |
| Torvalho | build-real | `torvalho/torvalho-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 650 | casco · bovino | 27 | 3/16/8 | 46 |
| Tufrilo | build-real | `tufrilo/tufrilo-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 4 | pata · roedor | 25 | 3/14/8 | 45 |
| Nharuk | build-real | `nharuk/v02/nharuk-temperate-plains-optimized-v03-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 80 | pata · felino | 27 | 4/14/9 | 42 |
| Boscaranha | build-real | `boscaranha/boscaranha-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 19 | quitina · artropode | 22 | 3/12/7 | 37 |
| Arbélio | build-real | `arbelio/arbelio-savanna-faceted-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 5 | garra · roedor | 11 | 1/5/5 | 20 |
| Arenoceto | build-real | `arenoceto/v02/arenoceto-v02-skinned-animated-LOD0.glb` | 1 | sim | cliente Build Real v04-2 (sem áudio) | 20000 | nenhum · baleia_areia | 20 | 4/13/3 | 23 |
| Arraia-de-Areia | build-real | `arraia-de-areia/v03/arraia-de-areia-v03-rig-animated-LOD0.glb` | 1 | sim | cliente Build Real v04-2 (sem áudio) | 440 | nenhum · raia | 22 | 3/16/3 | 27 |
| Arumbar | build-real | `arumbar/arumbar-savanna-optimized-v04-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 3500 | casco · bovino_grave | 8 | 1/5/2 | 25 |
| Carniroca | build-real | `carniroca/carniroca-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 6 | ave · ave_grande | 25 | 4/16/5 | 38 |
| Cervalume | build-real | `cervalume/v02/cervalume-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 20 | casco · cervideo | 14 | 3/7/4 | 18 |
| Cromátil | build-real | `cromatil/cromatil-savanna-animated-v01-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 4 | garra · reptil_sibilo | 11 | 2/5/4 | 21 |
| Dunlíngua | build-real | `dunlingua/dunlingua-optimized-v03-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 100 | garra · fungador | 16 | 3/7/6 | 33 |
| Escarvão | build-real | `escarvao/v02/escarvao_cobre_rig_anim_v02.glb` | 1 | sim | cliente Build Real v04-2 (sem áudio) | 90 | quitina · artropode | 18 | 3/12/3 | 40 |
| Ferrunco | build-real | `ferrunco/ferrunco-optimized-v03-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 220 | garra · fungador | 16 | 3/7/6 | 35 |
| Frutavil | build-real | `frutavil/frutavil-savanna-animated-v01-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 3 | ave · ave_pequena | 11 | 1/6/4 | 16 |
| Garruva | build-real | `garruva/garruva-savanna-animated-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 350 | pata · carnivoro | 13 | 2/8/3 | 30 |
| Mastélio | build-real | `mastelio/mastelio-savanna-animated-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 975 | casco · tromba | 12 | 2/7/3 | 18 |
| Pica-Termita de Crista | build-real | `pica-termita/pica-termita-optimized-v03-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 2 | ave · ave_pequena | 18 | 3/9/6 | 36 |
| Raizauro | build-real | `raizauro/raizauro-savanna-animated-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 825 | garra · reptil_grave | 12 | 2/6/4 | 21 |
| Rambrél | build-real | `rambrel/rambrel-savanna-animated-v03-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 250 | casco · caprino | 11 | 2/6/3 | 20 |
| Rocantraz | build-real | `rocantraz/rocantraz-desert-biped-optimized-v05-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 4000 | garra · rugido_grande | 12 | 3/7/2 | 23 |
| Serpáduna | build-real | `serpaduna/v03/serpaduna_v03_uncoiled_rigged.glb` | 1 | sim | cliente Build Real v04-2 (sem áudio) | 900 | nenhum · reptil_sibilo | 13 | 2/7/4 | 20 |
| Serracórion | build-real | `serracorion/v03/serracorion-v03-rig-animado-LOD0.glb` | 1 | sim | cliente Build Real v04-2 (sem áudio) | 1200 | quitina · artropode | 20 | 3/14/3 | 58 |
| Sevilho | build-real | `sevilho/sevilho-savanna-faceted-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 3 | pata · roedor | 11 | 1/7/3 | 21 |
| Talvero | build-real | `talvero/talvero-savanna-animated-v05-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 210 | casco · equino | 10 | 1/6/3 | 19 |
| Tarruco | build-real | `tarruco/tarruco-savanna-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 12 | pata · suino | 10 | 1/6/3 | 22 |
| Torvardo | build-real | `torvardo/torvardo-savanna-animated-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 1400 | casco · bovino_grave | 12 | 2/7/3 | 20 |
| Turvagal | build-real | `turvagal/turvagal-savanna-animated-v03-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 320 | casco · hipopotamo | 11 | 2/7/2 | 20 |
| Varrisco | build-real | `varrisco/v11/varrisco-animated-v11-LOD0.glb` | 1 | sim | cliente Build Real v04-2 (sem áudio) | 70 | garra · raptor | 55 | 13/39/3 | 100 |
| Velsari | build-real | `velsari/velsari-savanna-optimized-v02-LOD0.glb` | 3 | sim | cliente Build Real v04-2 (sem áudio) | 22 | casco · cervideo | 10 | 2/5/3 | 18 |
| brotarro | laboratorio | `v4/brotarro/v02/brotarro-v02-skinned-animated-LOD0-anim-v4.glb` | 1 | sim | só laboratório IA v4 | 1 (est.) | casco · fungador | 31 | 7/18/6 | 43 |
| cipria | laboratorio | `v4/cipria/v02/cipria-v02-skinned-animated-LOD0-anim-v4.glb` | 1 | sim | só laboratório IA v4 | 2 (est.) | casco · cervideo | 31 | 7/16/8 | 36 |
| tumbira | laboratorio | `v4/tumbira/v02/tumbira-v02-skinned-animated-LOD0-anim-v4.glb` | 1 | sim | só laboratório IA v4 | 7 (est.) | pata · suino | 32 | 8/10/14 | 33 |
| velufim | laboratorio | `v4/velufim/v02/velufim-v02-skinned-animated-LOD0-anim-v4.glb` | 1 | sim | só laboratório IA v4 | 1 (est.) | ave · ave_pequena | 32 | 6/14/12 | 33 |

## Fora desta entrega

Animadas, mas fora do catálogo da Build Real e do laboratório de IA (versão aprovada não definida; algumas são cópias históricas ou variantes). O analisador cobre qualquer uma com um perfil em `manifest/perfis.json`.

| criatura | clipes (maior GLB) | GLB |
|---|---:|---|
| brejaveo | 24 | `brejaveo/v02/brejaveo-v02-skinned-animated-LOD0.glb` |
| caudraco | 16 | `caudraco/v02/caudraco-v02-animated-LOD0.glb` |
| cornevio | 16 | `cornevio/v02/cornevio-v02-animated-LOD0.glb` |
| detritivoros | 7 | `detritivoros/cascarrumo-animated.glb` |
| fossario | 16 | `fossario/v02/fossario-v02-animated-LOD0.glb` |
| fulgaronte | 24 | `fulgaronte/v07/fulgaronte_v07_cinematic_claude36.glb` |
| gravarto | 17 | `gravarto/v02/gravarto-v02-animated-LOD0.glb` |
| lagarto_papagaio | 24 | `lagarto-papagaio/v03/lagarto-papagaio-v03-animado.glb` |
| lajurim | 16 | `lajurim/v02/lajurim-v02-animated-LOD0.glb` |
| rambrel_chapadas | 11 | `rambrel_chapadas/rambrel_chapadas-savanna-animated-v01.glb` |
| sirocauro | 41 | `sirocauro/v02/sirocauro-v02-rig41-LOD0.glb` |
| temperate_wildlife_pair_v01 | 25 | `temperate-wildlife-pair-v01/carniroca_animated_v01.glb` |

Só modelo estático (sem clipes, nada a sonorizar): branquelope, casquim, clavascarnio, dodarro, garruva_v03_pilot, gelfaro, mastelio_v03_pilot, nevisco, quedravo, raizauro_v03_pilot, torvardo_v03_pilot, tufrino, wyvern_montanha.

## Clipes

<details><summary><b>Folhisco</b> — 15 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1 | locomocao | compartilhado | 0.318 passo, 0.818 passo |  |
| run | 0.6 | locomocao | compartilhado | 0.191 passo, 0.491 passo |  |
| peck | 1.25 | comer | compartilhado | 0.268 bicada, 0.3 passo, 0.733 bicada |  |
| scratch | 1.6 | cavar | compartilhado | 0.622 cavar, 1.153 cavar |  |
| scan_head | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert | 1.6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alarm_call | 1.9 | chamado | proprio | 0.123 voz_chamado |  |
| jump_flap | 1.2 | voo | compartilhado | 0.863 asa |  |
| hide | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.8 | dor | proprio | 0.08 voz_dor |  |
| death | 2.4 | morte | proprio | 0.24 voz_morte, 1.717 queda |  |
| drink | 1.6 | beber | compartilhado | 0.286 beber |  |
| preen | 2.2 | corpo | compartilhado | 0.017 penas |  |
| sleep | 3.5 | silencio | silencio |  | silêncio intencional: repouso/observação |

</details>

<details><summary><b>Lobrapedra</b> — 16 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| walk | 1.45 | locomocao | compartilhado | 0.49 passo, 0.57 passo, 1.216 passo, 1.295 passo |  |
| trot | 0.82 | locomocao | compartilhado | 0.066 passo, 0.221 passo, 0.476 passo, 0.633 passo |  |
| run | 0.6 | locomocao | compartilhado | 0.436 passo |  |
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| stalk | 2.4 | locomocao | compartilhado | 0.41 passo, 1.61 passo |  |
| chase | 0.6 | locomocao | compartilhado | 0.439 passo |  |
| pounce | 1.25 | ataque_golpe | compartilhado | 0.267 sopro, 0.483 impacto/golpe*, 1.041 passo |  |
| bite | 1.1 | ataque_mordida | compartilhado | 0.267 sopro, 0.455 estalo, 0.455 impacto/mordida* |  |
| growl | 2 | ameaca | proprio | 0.36 voz_ameaca |  |
| feed | 2.6 | comer | compartilhado | 0.85 mastigar, 1.49 mastigar, 2.319 mastigar |  |
| alert | 1.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| retreat | 1.1 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| drink | 2.7 | beber | compartilhado | 2.57 beber |  |
| rest | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.9 | dor | proprio | 0.09 voz_dor |  |
| death | 2.8 | morte | proprio | 0.28 voz_morte, 1.96 queda |  |

</details>

<details><summary><b>Silvarano</b> — 28 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| walk | 1.55 | locomocao | compartilhado | 0.333 passo, 0.568 passo, 0.973 passo, 1.335 passo |  |
| trot | 0.9 | locomocao | compartilhado | 0.108 passo, 0.274 passo, 0.567 passo, 0.746 passo |  |
| run | 0.64 | locomocao | compartilhado | 0.068 passo, 0.2 passo, 0.396 passo, 0.542 passo |  |
| sprint | 0.49 | locomocao | compartilhado | 0.045 passo, 0.154 passo, 0.297 passo, 0.416 passo |  |
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| turn_left | 1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| browse | 2.4 | comer | compartilhado | 1.2 mastigar, 1.63 mastigar |  |
| chew | 1.15 | comer | compartilhado | 0.269 mastigar, 0.664 mastigar |  |
| drink | 2.8 | beber | compartilhado | 0.545 beber |  |
| rest | 3.6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| thermoregulate | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| scan | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| freeze | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alarm_call | 1.9 | chamado | proprio | 0.138 voz_chamado |  |
| flee_start | 0.95 | locomocao | compartilhado | 0.933 passo |  |
| jump | 1.3 | salto | compartilhado | 0.317 sopro, 1.058 passo, 1.176 passo |  |
| land | 0.55 | salto | compartilhado | 0.163 passo |  |
| regroup | 2.2 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| social_display | 3 | ameaca | proprio | 0.3 voz_ameaca |  |
| head_sweep | 1.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hind_kick | 1 | ataque_golpe | compartilhado | 0.433 sopro, 0.433 impacto/golpe* |  |
| short_charge | 1.1 | ataque_golpe | compartilhado | 0.183 passo, 0.317 sopro, 0.383 passo, 0.934 passo, 1.083 impacto/golpe* |  |
| hurt | 0.8 | dor | proprio | 0.08 voz_dor |  |
| death | 2.8 | morte | proprio | 0.28 voz_morte, 1.96 queda |  |
| nest_guard | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| juvenile_follow | 1.2 | locomocao | compartilhado | 0.049 passo, 0.376 passo, 0.649 passo, 0.976 passo |  |

</details>

<details><summary><b>Cavoru</b> — 27 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| walk | 1.57 | locomocao | compartilhado | 0.514 passo, 0.588 passo, 1.245 passo, 1.359 passo |  |
| trot | 0.92 | locomocao | compartilhado | 0.278 passo, 0.337 passo, 0.719 passo, 0.79 passo |  |
| short_sprint | 0.67 | locomocao | compartilhado | 0.516 passo |  |
| juvenile_follow | 1.24 | locomocao | compartilhado | 0.374 passo, 0.444 passo, 0.97 passo, 1.057 passo |  |
| idle | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| breathing | 2.6 | respiracao | compartilhado | 0.13 respiracao |  |
| graze | 3.1 | comer | compartilhado | 1.225 mastigar, 2.481 mastigar |  |
| sniff_ground | 2.4 | farejar | compartilhado | 0.48 farejar, 1.32 farejar |  |
| dig_shallow | 3.5 | cavar | compartilhado | 0.444 cavar, 0.646 cavar, 1.146 cavar, 1.362 cavar, 1.675 cavar, 2.27 cavar, 2.6 cavar |  |
| pull_tuber | 2 | comer | compartilhado | 1.228 cavar |  |
| chew | 2.2 | comer | compartilhado | 0.563 mastigar, 1.317 mastigar, 1.964 mastigar |  |
| drink | 2.9 | beber | compartilhado | 0.492 beber |  |
| lookout | 2.7 | silencio | silencio |  | silêncio intencional: repouso/observação |
| freeze | 1.35 | silencio | silencio |  | silêncio intencional: repouso/observação |
| warning_call | 1.9 | chamado | proprio | 0.208 voz_chamado |  |
| regroup | 1.95 | locomocao | compartilhado | 0.95 passo |  |
| flee_start | 1.1 | locomocao | compartilhado | 0.032 passo, 1.074 passo |  |
| dodge | 1 | locomocao | compartilhado | 0.875 passo |  |
| push_defense | 1.45 | ataque_golpe | compartilhado | 0.35 sopro, 0.65 impacto/golpe* |  |
| dust_roll | 2.8 | corpo | compartilhado | 2.117 areia_mergulho |  |
| groom | 3 | corpo | compartilhado | 0.017 farfalhar |  |
| rest | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.85 | dor | proprio | 0.085 voz_dor |  |
| death | 2.9 | morte | proprio | 0.29 voz_morte, 2.03 queda |  |
| turn_left | 1.15 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1.15 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |

</details>

<details><summary><b>Torvalho</b> — 27 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| walk | 1.75 | locomocao | compartilhado | 0.475 passo, 0.644 passo, 1.191 passo, 1.513 passo |  |
| trot | 1.05 | locomocao | compartilhado | 0.176 passo, 0.318 passo, 0.687 passo, 0.837 passo |  |
| run | 0.77 | locomocao | compartilhado | 0.123 passo, 0.237 passo |  |
| calf_follow | 1.25 | locomocao | compartilhado | 0.217 passo, 0.375 passo, 0.831 passo, 0.992 passo |  |
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| graze | 3 | comer | compartilhado | 1.28 mastigar, 1.825 mastigar, 2.32 mastigar |  |
| chew | 1.2 | comer | compartilhado | 0.302 mastigar, 0.727 mastigar, 1.102 mastigar |  |
| ruminate | 3.2 | comer | compartilhado | 0.378 mastigar, 0.967 mastigar, 1.589 mastigar, 2.177 mastigar, 2.691 mastigar |  |
| sniff_air | 2.4 | farejar | compartilhado | 0.48 farejar, 1.32 farejar |  |
| watch | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert | 1.9 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alarm_bellow | 2.15 | chamado | proprio | 0.219 voz_chamado |  |
| herd_guard | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| stomp | 1.3 | ataque_golpe | compartilhado | 0.6 sopro, 0.682 passo, 0.75 impacto/golpe* |  |
| charge_windup | 1.1 | respiracao | compartilhado | 0.055 respiracao |  |
| charge | 0.73 | ataque_golpe | compartilhado | 0.031 passo, 0.383 sopro, 0.445 passo, 0.567 impacto/golpe* |  |
| horn_sweep | 1.4 | ataque_golpe | compartilhado | 0.3 sopro, 0.65 impacto/golpe* |  |
| head_toss | 1.4 | ataque_golpe | compartilhado | 0.317 sopro, 0.633 impacto/golpe* |  |
| drink | 3 | beber | compartilhado | 2.869 beber |  |
| rest | 4.1 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| dust_bath | 3 | corpo | compartilhado | 0.567 areia_mergulho |  |
| tail_swish | 2 | corpo | compartilhado | 0.417 farfalhar |  |
| turn_left | 1.1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1.1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| hurt | 0.9 | dor | proprio | 0.09 voz_dor |  |
| death | 3.4 | morte | proprio | 0.34 voz_morte, 2.38 queda |  |

</details>

<details><summary><b>Tufrilo</b> — 25 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| breathing | 3 | respiracao | compartilhado | 0.15 respiracao |  |
| walk | 1.05 | locomocao | compartilhado | 0.416 passo, 0.532 passo, 0.974 passo |  |
| hop | 0.82 | salto | compartilhado | 0.358 passo |  |
| bound | 0.7 | salto | compartilhado | 0.017 sopro, 0.281 passo, 0.335 passo |  |
| sprint | 0.52 | locomocao | compartilhado | 0.2 passo, 0.472 passo |  |
| turn_left | 1.4 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1.4 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| sniff | 1.6 | farejar | compartilhado | 0.32 farejar, 0.88 farejar |  |
| forage | 1.9 | comer | compartilhado | 0.664 mastigar |  |
| nibble | 1.25 | comer | compartilhado | 0.211 mastigar, 0.628 mastigar, 1.044 mastigar |  |
| collect_seed | 1.55 | comer | compartilhado | 0.594 mastigar, 0.95 mastigar, 1.208 passo, 1.25 mastigar |  |
| stash_seed | 1.9 | comer | compartilhado | 0.29 passo, 0.58 passo, 0.728 mastigar, 0.923 passo, 1.164 mastigar, 1.213 passo, 1.531 mastigar, 1.557 passo, 1.846 passo |  |
| dig | 1.7 | cavar | compartilhado | 0.186 cavar, 0.41 cavar, 0.6 cavar, 0.829 cavar, 1.038 cavar, 1.242 cavar, 1.471 cavar, 1.663 cavar |  |
| look_around | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert_call | 1.6 | chamado | proprio | 0.264 voz_chamado |  |
| freeze | 1.25 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.63 | locomocao | compartilhado | 0.247 passo, 0.568 passo |  |
| hide | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| groom | 2.4 | corpo | compartilhado | 0.017 farfalhar |  |
| drink | 1.6 | beber | compartilhado | 0.559 beber |  |
| rest | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.78 | dor | proprio | 0.078 voz_dor |  |
| death | 2.2 | morte | proprio | 0.22 voz_morte, 1.483 queda |  |

</details>

<details><summary><b>Nharuk</b> — 27 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| walk | 1.6 | locomocao | compartilhado | 0.064 passo, 0.47 passo, 1.003 passo, 1.294 passo |  |
| trot | 0.92 | locomocao | compartilhado | 0.023 passo, 0.239 passo, 0.538 passo, 0.707 passo |  |
| run | 0.66 | locomocao | compartilhado | 0.027 passo, 0.18 passo |  |
| cub_follow | 1.3 | locomocao | compartilhado | 0.08 passo, 0.357 passo, 0.824 passo, 1.025 passo |  |
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| breathing | 2.7 | respiracao | compartilhado | 0.135 respiracao |  |
| stalk | 2.4 | locomocao | compartilhado | 0.236 passo, 0.355 passo, 0.45 passo, 1.436 passo, 1.555 passo, 1.65 passo |  |
| crouch | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| ambush | 1.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| pounce | 1.3 | ataque_golpe | compartilhado | 0.017 sopro, 0.467 impacto/golpe* |  |
| bite | 1.15 | ataque_mordida | compartilhado | 0.233 sopro, 0.493 estalo, 0.493 impacto/mordida* |  |
| claw_sweep | 1.3 | ataque_garra | compartilhado | 0.35 sopro, 0.75 impacto/garra* |  |
| drag_prey | 2.1 | agarrar | compartilhado | 0.42 farfalhar, 1.26 farfalhar |  |
| feed | 2.7 | comer | compartilhado | 0.79 mastigar, 1.372 mastigar, 2.225 mastigar |  |
| drink | 2.8 | beber | compartilhado | 2.643 beber |  |
| sniff | 2 | farejar | compartilhado | 0.4 farejar, 1.1 farejar |  |
| listen | 2.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| growl | 2.1 | ameaca | proprio | 0.487 voz_ameaca |  |
| threat_display | 2.4 | ameaca | proprio | 0.275 voz_ameaca |  |
| groom | 3.1 | corpo | compartilhado | 0.017 farfalhar |  |
| rest | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.84 | dor | proprio | 0.084 voz_dor |  |
| death | 2.8 | morte | proprio | 0.8 voz_morte, 1.96 queda |  |
| turn_left | 1.1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1.1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |

</details>

<details><summary><b>Boscaranha</b> — 22 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.6 | locomocao | compartilhado | 0.696 passo, 1.496 passo |  |
| scuttle | 0.9 | locomocao | compartilhado | 0.393 passo, 0.843 passo |  |
| sprint | 0.56 | locomocao | compartilhado | 0.245 passo, 0.524 passo |  |
| stalk | 2.4 | locomocao | compartilhado | 0.375 passo, 0.946 passo |  |
| ambush | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sense_vibrations | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| vigilance | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| pounce | 1.28 | ataque_golpe | compartilhado | 0.062 passo, 0.3 sopro, 0.85 impacto/golpe* |  |
| bite | 0.92 | ataque_mordida | compartilhado | 0.017 sopro, 0.318 estalo, 0.318 impacto/mordida* |  |
| silk_wrap | 2.4 | seda | compartilhado | 0.36 seda, 0.81 seda, 1.26 seda, 1.71 seda, 2.16 seda |  |
| feed | 3.1 | comer | compartilhado | 1.133 mastigar, 2.55 mastigar |  |
| climb | 1.4 | locomocao | compartilhado | 0.184 passo, 0.271 passo, 0.518 passo, 0.597 passo, 1.28 passo |  |
| threat_display | 2 | ameaca | proprio | 0.25 voz_ameaca, 0.384 passo, 0.444 passo, 1.893 passo |  |
| retreat | 1.15 | locomocao | compartilhado | 0.501 passo, 1.076 passo |  |
| turn_left | 1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| groom | 2.8 | corpo | compartilhado | 0.84 farfalhar |  |
| nest | 3.4 | corpo | compartilhado | 0.017 farfalhar |  |
| rest | 4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.76 | dor | proprio | 0.076 voz_dor |  |
| death | 2.7 | morte | proprio | 0.27 voz_morte, 1.89 queda |  |

</details>

<details><summary><b>Arbélio</b> — 11 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.2 | locomocao | compartilhado | 0.298 passo, 0.395 passo, 0.869 passo, 0.961 passo, 1.073 passo |  |
| climb | 1.7 | locomocao | compartilhado | 0.305 passo, 0.434 passo, 1.099 passo, 1.234 passo |  |
| leap | 1.2 | salto | compartilhado | 0.95 passo, 1.017 sopro, 1.09 passo |  |
| grip | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| forage | 2.8 | comer | compartilhado | 1.4 mastigar, 1.618 passo |  |
| balance | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert | 1.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.72 | locomocao | compartilhado | 0.135 passo, 0.217 passo, 0.484 passo, 0.594 passo |  |
| rest | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2 | morte | proprio | 0.2 voz_morte, 1.4 queda |  |

</details>

<details><summary><b>Arenoceto</b> — 20 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| swim_sand | 4 | areia_nado | compartilhado | 1.154 areia_deslize |  |
| swim_fast | 2.7 | areia_nado | compartilhado | 0.745 areia_deslize |  |
| turn_left | 3.5 | areia_nado | compartilhado | 3.483 areia_deslize |  |
| turn_right | 3.5 | areia_nado | compartilhado | 1.027 areia_deslize |  |
| dive | 4 | areia_mergulho | compartilhado | 3.267 areia_mergulho |  |
| surface | 4 | areia_mergulho | compartilhado | 0.017 areia_mergulho |  |
| burrow | 4.6 | areia_mergulho | compartilhado | 1.167 areia_mergulho |  |
| breach | 5 | areia_mergulho | compartilhado | 0 queda, 3.017 areia_mergulho |  |
| filter_feed | 5 | comer | compartilhado | 3.067 mastigar |  |
| sift_sediment | 5 | comer | compartilhado | 1.086 mastigar, 2.756 mastigar, 4.424 mastigar |  |
| alert | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| threat_display | 4.5 | ameaca | proprio | 0.45 voz_ameaca |  |
| bellow | 4 | chamado | proprio | 1 voz_chamado |  |
| charge | 2.7 | ataque_golpe | compartilhado | 2.633 sopro, 2.683 impacto/golpe* |  |
| fin_sweep | 4 | areia_nado | compartilhado | 3.96 areia_deslize |  |
| tail_slam | 3.3 | ataque_golpe | compartilhado | 0.825 sopro, 1.485 impacto/golpe* |  |
| hurt | 2.5 | dor | proprio | 0.25 voz_dor |  |
| rest | 6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 6 | morte | proprio | 3.09 voz_morte, 5.7 queda |  |

</details>

<details><summary><b>Arraia-de-Areia</b> — 22 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| swim_sand | 3.6 | areia_nado | compartilhado | 0.49 areia_deslize |  |
| swim_fast | 2.4 | areia_nado | compartilhado | 0.213 areia_deslize, 1.805 areia_deslize |  |
| glide_shallow | 4.8 | areia_nado | compartilhado | 0.532 areia_deslize |  |
| dive | 4 | areia_mergulho | compartilhado | 0.267 areia_mergulho |  |
| surface | 3.8 | areia_mergulho | compartilhado | 0.017 areia_mergulho |  |
| burrow | 4.5 | areia_mergulho | compartilhado | 0.767 areia_mergulho |  |
| turn_left | 3.2 | areia_nado | compartilhado | 3.183 areia_deslize |  |
| turn_right | 3.2 | areia_nado | compartilhado | 1.356 areia_deslize |  |
| feed_roots | 5.2 | comer | compartilhado | 1.49 mastigar, 4.09 mastigar |  |
| filter_feed | 4.5 | comer | compartilhado | 2.895 mastigar |  |
| scavenge | 5 | comer | compartilhado | 1.253 mastigar, 3.753 mastigar |  |
| alert | 2.9 | silencio | silencio |  | silêncio intencional: repouso/observação |
| threat_display | 4.2 | ameaca | proprio | 0 voz_ameaca |  |
| fin_slap | 2.9 | ataque_golpe | compartilhado | 0.483 sopro, 1.267 impacto/golpe* |  |
| tail_sweep | 3.2 | ataque_golpe | compartilhado | 1.883 sopro, 2.767 impacto/golpe* |  |
| charge | 2.7 | ataque_golpe | compartilhado | 2.65 sopro, 2.683 impacto/golpe* |  |
| evade | 3.4 | areia_nado | compartilhado | 2.518 areia_deslize |  |
| hurt | 2.2 | dor | proprio | 0.22 voz_dor |  |
| rest | 6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 5.3 | morte | proprio | 2.623 voz_morte, 5.05 queda |  |
| breach | 4.8 | areia_mergulho | compartilhado | 0 queda, 2.9 areia_mergulho |  |

</details>

<details><summary><b>Arumbar</b> — 8 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.45 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.75 | locomocao | compartilhado | 0.349 passo, 1.198 passo, 1.381 passo, 1.718 passo |  |
| run | 0.85 | locomocao | compartilhado | 0.302 passo, 0.372 passo, 0.718 passo, 0.798 passo |  |
| graze | 3.1 | comer | compartilhado | 0.285 mastigar, 0.393 passo, 0.464 passo, 0.82 mastigar, 1.216 mastigar, 1.809 mastigar, 2.365 mastigar, 3.011 mastigar |  |
| drink | 3 | beber | compartilhado | 0.529 beber |  |
| alert | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| charge | 0.85 | ataque_golpe | compartilhado | 0.302 passo, 0.367 sopro, 0.372 passo, 0.583 impacto/golpe*, 0.718 passo, 0.798 passo |  |
| death | 1.65 | morte | proprio | 0.67 voz_morte, 1.633 queda |  |

</details>

<details><summary><b>Carniroca</b> — 25 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| breathing | 3.2 | respiracao | compartilhado | 0.16 respiracao |  |
| walk | 1.4 | locomocao | compartilhado | 0.611 passo, 1.263 passo |  |
| hop | 0.8 | salto | compartilhado | 0.331 asa, 0.356 passo |  |
| takeoff | 1.6 | salto | compartilhado | 0.52 asa, 0.9 sopro |  |
| fly | 1.45 | voo | compartilhado | 0.369 asa, 1.091 asa |  |
| glide | 2.7 | voo | compartilhado | 0.004 asa |  |
| flap_hard | 0.72 | voo | compartilhado | 0.123 asa, 0.361 asa, 0.599 asa |  |
| bank_left | 2.1 | voo | compartilhado | 0.25 asa, 1.865 asa |  |
| bank_right | 2.1 | voo | compartilhado | 0.25 asa, 1.865 asa |  |
| land | 1.7 | salto | compartilhado | 0.582 asa, 1.492 passo, 1.676 asa |  |
| wing_fold | 1.5 | corpo | compartilhado | 1.183 penas |  |
| perch | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| scan | 2.7 | silencio | silencio |  | silêncio intencional: repouso/observação |
| approach_carcass | 1.8 | locomocao | compartilhado | 0.763 passo, 1.654 passo |  |
| peck_carrion | 1.55 | comer | compartilhado | 0.433 bicada, 0.95 bicada, 1.467 bicada |  |
| tear_meat | 1.9 | comer | compartilhado | 0.531 mastigar, 1.164 mastigar, 1.797 mastigar |  |
| swallow | 1.1 | comer | compartilhado | 0.186 mastigar, 0.553 mastigar, 0.919 mastigar |  |
| threaten | 1.3 | ameaca | proprio | 0.069 voz_ameaca |  |
| call | 1.7 | chamado | proprio | 0.281 voz_chamado |  |
| preen | 2.9 | corpo | compartilhado | 2.267 penas |  |
| rest | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 3.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.85 | dor | proprio | 0.085 voz_dor |  |
| death | 2.8 | morte | proprio | 0.28 voz_morte, 2.183 queda |  |

</details>

<details><summary><b>Cervalume</b> — 14 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| walk | 1.6 | locomocao | compartilhado | 0.554 passo, 1.354 passo |  |
| trot | 0.92 | locomocao | compartilhado | 0.137 passo, 0.297 passo, 0.601 passo, 0.76 passo |  |
| run | 0.66 | locomocao | compartilhado | 0.445 passo, 0.545 passo |  |
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| graze | 3.2 | comer | compartilhado | 3.084 mastigar |  |
| alert | 1.45 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.66 | locomocao | compartilhado | 0.461 passo |  |
| defend | 1.8 | ameaca | proprio | 0.18 voz_ameaca, 0.262 passo |  |
| antler_push | 1.5 | ataque_golpe | compartilhado | 0.333 sopro, 0.717 impacto/golpe* |  |
| follow_herd | 1.35 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| drink | 2.8 | beber | compartilhado | 2.685 beber |  |
| rest | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 0.9 | dor | proprio | 0.09 voz_dor |  |
| death | 2.8 | morte | proprio | 0.28 voz_morte, 1.96 queda |  |

</details>

<details><summary><b>Cromátil</b> — 11 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.2 | locomocao | compartilhado | 0.329 passo, 0.903 passo, 0.959 passo, 1.04 passo |  |
| scurry | 0.75 | locomocao | compartilhado | 0.211 passo, 0.587 passo, 0.664 passo |  |
| bask | 3.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| forage | 2.8 | comer | compartilhado | 0.13 passo, 1.604 passo, 1.699 mastigar |  |
| head_tilt | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tail_whip | 1.3 | ataque_golpe | compartilhado | 0.35 sopro, 0.65 impacto/golpe* |  |
| threat | 1.4 | ameaca | proprio | 0.14 voz_ameaca, 0.322 passo, 1.253 passo |  |
| retreat | 1.35 | locomocao | compartilhado | 0.37 passo, 1.013 passo, 1.079 passo, 1.17 passo |  |
| rest | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2 | morte | proprio | 0.2 voz_morte, 1.4 queda |  |

</details>

<details><summary><b>Dunlíngua</b> — 16 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.25 | locomocao | compartilhado | 0.115 passo, 0.531 passo, 0.948 passo |  |
| run | 0.75 | locomocao | compartilhado | 0.013 passo, 0.205 passo, 0.397 passo, 0.591 passo |  |
| scent | 2.3 | farejar | compartilhado | 0.46 farejar, 1.265 farejar, 1.466 passo |  |
| inspect | 2.3 | farejar | compartilhado | 0.46 farejar, 1.265 farejar, 1.466 passo |  |
| dig | 2.3 | cavar | compartilhado | 0.314 cavar, 0.626 cavar, 0.931 cavar, 1.236 cavar, 1.466 cavar, 1.54 cavar, 1.861 cavar |  |
| feed | 1.6 | comer | compartilhado | 0.333 mastigar, 0.832 mastigar, 1.333 mastigar, 1.377 passo |  |
| tongue_out | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tongue_in | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sun_bask | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| defend | 2.3 | ameaca | proprio | 0.23 voz_ameaca, 1.466 passo |  |
| flee | 0.75 | locomocao | compartilhado | 0.013 passo, 0.205 passo, 0.397 passo, 0.591 passo |  |
| rest | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 2.3 | dor | proprio | 0.23 voz_dor |  |
| death | 1.45 | morte | proprio | 0.675 voz_morte, 1.383 queda |  |

</details>

<details><summary><b>Escarvão</b> — 18 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.35 | locomocao | compartilhado | 0.578 passo, 0.644 passo, 1.218 passo, 1.281 passo, 1.333 passo |  |
| run | 0.76 | locomocao | compartilhado | 0.166 passo, 0.345 passo, 0.546 passo, 0.725 passo |  |
| scuttle_side | 1.2 | locomocao | compartilhado | 0.051 passo, 0.108 passo, 0.589 passo, 0.667 passo, 0.733 passo |  |
| turn_left | 1.35 | locomocao | compartilhado | 0.049 passo, 0.622 passo, 0.716 passo, 0.783 passo |  |
| turn_right | 1.35 | locomocao | compartilhado | 0.072 passo, 0.625 passo, 0.768 passo |  |
| alert | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| threat_display | 2.3 | ameaca | proprio | 0.23 voz_ameaca, 0.374 passo, 1.524 passo |  |
| pincer_grab | 1.05 | ataque_pinca | compartilhado | 0.817 sopro, 1 estalo, 1 impacto/pinca* |  |
| pincer_crush | 1.3 | ataque_pinca | compartilhado | 1.15 sopro, 1.283 estalo, 1.283 impacto/pinca* |  |
| sting | 1.1 | ataque_ferrao | compartilhado | 0.167 sopro, 0.417 impacto/ferrao* |  |
| tail_sweep | 1.35 | ataque_golpe | compartilhado | 0.338 sopro, 0.608 impacto/golpe* |  |
| burrow | 2.25 | areia_mergulho | compartilhado | 0.45 areia_mergulho |  |
| emerge | 1.8 | areia_mergulho | compartilhado | 0.36 areia_mergulho |  |
| feed | 2.15 | comer | compartilhado | 1.075 mastigar |  |
| hurt | 0.75 | dor | proprio | 0.075 voz_dor |  |
| rest | 3.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.6 | morte | proprio | 0.26 voz_morte, 1.82 queda |  |

</details>

<details><summary><b>Ferrunco</b> — 16 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.25 | locomocao | compartilhado | 0.11 passo, 0.526 passo, 0.944 passo |  |
| trot | 1 | locomocao | compartilhado | 0.002 passo, 0.252 passo, 0.502 passo, 0.752 passo |  |
| sniff | 2.3 | farejar | compartilhado | 0.46 farejar, 1.265 farejar, 1.466 passo |  |
| inspect | 2.3 | farejar | compartilhado | 0.46 farejar, 1.265 farejar, 1.466 passo |  |
| dig | 2.3 | cavar | compartilhado | 0.274 cavar, 0.546 cavar, 0.816 cavar, 1.083 cavar, 1.351 cavar, 1.466 cavar, 1.62 cavar, 1.889 cavar, 2.16 cavar |  |
| feed | 1.6 | comer | compartilhado | 0.309 mastigar, 0.764 mastigar, 1.22 mastigar, 1.377 passo |  |
| tongue_out | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tongue_in | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| alert | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| defend | 2.3 | ameaca | proprio | 0.23 voz_ameaca, 1.466 passo |  |
| flee | 0.75 | locomocao | compartilhado | 0.002 passo, 0.192 passo, 0.384 passo, 0.577 passo |  |
| rest | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 2.3 | dor | proprio | 0.23 voz_dor |  |
| death | 1.45 | morte | proprio | 0.675 voz_morte, 1.383 queda |  |

</details>

<details><summary><b>Frutavil</b> — 11 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.2 | locomocao | compartilhado | 0.327 passo, 0.392 passo, 0.933 passo, 1.038 passo |  |
| hop | 1 | salto | compartilhado | 0.209 asa, 0.225 passo, 0.707 asa, 0.726 passo |  |
| perch | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| peck | 1.15 | comer | compartilhado | 0.575 bicada |  |
| eat_fruit | 2.4 | comer | compartilhado | 1.2 mastigar |  |
| wing_flap | 0.78 | voo | compartilhado | 0.197 asa, 0.583 asa |  |
| short_flight | 1.1 | voo | compartilhado | 0.278 asa, 0.822 asa |  |
| alert | 1.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| rest | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2 | morte | proprio | 0.2 voz_morte, 1.4 queda |  |

</details>

<details><summary><b>Garruva</b> — 13 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.7 | locomocao | compartilhado | 0.564 passo, 0.981 passo, 1.453 passo |  |
| prowl | 1.9 | locomocao | compartilhado | 0.612 passo, 1.134 passo, 1.617 passo |  |
| run | 0.95 | locomocao | compartilhado | 0.388 passo, 0.456 passo, 0.846 passo |  |
| sniff | 2.3 | farejar | compartilhado | 0.46 farejar, 1.265 farejar, 1.342 passo |  |
| carcass_feed | 3.1 | comer | compartilhado | 0.518 mastigar, 1.552 mastigar, 1.808 passo, 2.585 mastigar |  |
| tear_flesh | 2.1 | comer | compartilhado | 0.437 mastigar, 0.962 mastigar, 1.225 passo, 1.487 mastigar, 2.012 mastigar |  |
| jaw_snap | 0.9 | ataque_mordida | compartilhado | 0.683 sopro, 0.883 estalo, 0.883 impacto/mordida* |  |
| threat | 2.2 | ameaca | proprio | 0.22 voz_ameaca, 1.283 passo |  |
| tail_sweep | 1.5 | ataque_golpe | compartilhado | 0.375 sopro, 0.675 impacto/golpe* |  |
| rest | 3.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.5 | morte | proprio | 0.25 voz_morte, 2.483 queda |  |
| alert | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |

</details>

<details><summary><b>Mastélio</b> — 12 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.7 | locomocao | compartilhado | 0.787 passo, 1.514 passo |  |
| trot | 1 | locomocao | compartilhado | 0.444 passo, 0.9 passo |  |
| forage | 3.1 | comer | compartilhado | 0.518 mastigar, 1.552 mastigar, 2.585 mastigar |  |
| pluck_fruit | 2.8 | comer | compartilhado | 0.467 bicada, 1.4 bicada, 2.333 bicada |  |
| curl_trunk | 2.7 | comer | compartilhado | 1.35 farfalhar |  |
| chew | 2.3 | comer | compartilhado | 0.385 mastigar, 1.152 mastigar, 1.918 mastigar |  |
| drink | 3.4 | beber | compartilhado | 1.313 beber |  |
| alert | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| defend | 1.7 | ameaca | proprio | 0.17 voz_ameaca |  |
| rest | 3.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.5 | morte | proprio | 0.25 voz_morte, 2.483 queda |  |

</details>

<details><summary><b>Pica-Termita de Crista</b> — 18 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.25 | locomocao | compartilhado | 0.389 passo, 0.806 passo, 1.223 passo |  |
| hop | 2.3 | salto | compartilhado | 0.24 asa, 0.257 passo, 0.527 passo, 0.812 asa, 0.831 passo, 1.099 passo, 1.384 asa, 1.404 passo, 1.67 passo, 1.954 asa, 1.977 passo, 2.241 passo |  |
| fly | 2.3 | voo | compartilhado | 0.205 asa, 0.587 asa, 0.97 asa, 1.361 asa, 1.746 asa, 2.124 asa |  |
| land | 2.3 | salto | compartilhado | 0.644 asa, 0.826 passo |  |
| lookout | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| inspect | 2.3 | farejar | compartilhado | 0.46 farejar, 1.265 farejar |  |
| peck | 1.6 | comer | compartilhado | 1.583 bicada |  |
| feed | 1.6 | comer | compartilhado | 1.583 mastigar |  |
| tongue_out | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tongue_in | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| crest_display | 2.3 | ameaca | proprio | 0.23 voz_ameaca |  |
| wing_spread | 2.3 | corpo | compartilhado | 1.4 penas |  |
| alert | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.75 | locomocao | compartilhado | 0.18 passo, 0.372 passo, 0.565 passo, 0.733 passo |  |
| rest | 2.3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 2.3 | dor | proprio | 0.23 voz_dor |  |
| death | 1.45 | morte | proprio | 0.145 voz_morte, 1.383 queda |  |

</details>

<details><summary><b>Raizauro</b> — 12 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.7 | locomocao | compartilhado | 0.589 passo, 1.006 passo, 1.441 passo |  |
| crawl | 2.5 | locomocao | compartilhado | 0.771 passo, 1.636 passo, 2.085 passo |  |
| dig | 2.6 | cavar | compartilhado | 0.655 cavar, 1.517 cavar, 1.926 cavar |  |
| root_pull | 2.8 | comer | compartilhado | 0.942 cavar, 1.633 passo |  |
| chew | 2.3 | comer | compartilhado | 0.385 mastigar, 1.152 mastigar, 1.342 passo, 1.918 mastigar |  |
| bask | 4.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tail_sweep | 1.5 | ataque_golpe | compartilhado | 0.375 sopro, 0.675 impacto/golpe* |  |
| threat | 2.2 | ameaca | proprio | 0.22 voz_ameaca, 1.283 passo |  |
| alert | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| rest | 3.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.5 | morte | proprio | 0.25 voz_morte, 2.483 queda |  |

</details>

<details><summary><b>Rambrél</b> — 11 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.55 | locomocao | compartilhado | 0.713 passo, 1.356 passo |  |
| trot | 1.05 | locomocao | compartilhado | 0.467 passo, 0.934 passo |  |
| run | 0.75 | locomocao | compartilhado | 0.33 passo, 0.674 passo |  |
| browse | 4.2 | comer | compartilhado | 0.701 mastigar, 2.1 mastigar, 2.452 passo, 3.499 mastigar |  |
| chew | 2.2 | comer | compartilhado | 0.367 mastigar, 1.1 mastigar, 1.284 passo, 1.833 mastigar |  |
| alert | 2.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| headbutt | 1.25 | ataque_golpe | compartilhado | 0.967 sopro, 1.233 impacto/golpe* |  |
| defend | 1.8 | ameaca | proprio | 0.18 voz_ameaca, 1.051 passo |  |
| rest | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.6 | morte | proprio | 0.26 voz_morte, 1.82 queda |  |

</details>

<details><summary><b>Rocantraz</b> — 12 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.4 | locomocao | compartilhado | 0.643 passo, 1.343 passo |  |
| stalk | 2.5 | locomocao | compartilhado | 1.149 passo, 2.399 passo |  |
| run | 0.73 | locomocao | compartilhado | 0.335 passo, 0.7 passo |  |
| charge | 0.73 | ataque_golpe | compartilhado | 0.017 sopro, 0.333 passo, 0.35 impacto/golpe*, 0.698 passo |  |
| bite | 1.4 | ataque_mordida | compartilhado | 0.067 sopro, 0.467 estalo, 0.467 impacto/mordida* |  |
| swipe | 1.6 | ataque_garra | compartilhado | 0.067 sopro, 0.267 impacto/garra* |  |
| roar | 2.36 | rugido | proprio | 0.225 voz_rugido |  |
| feed | 2.8 | comer | compartilhado | 0.877 mastigar, 1.447 mastigar, 2.019 mastigar, 2.519 mastigar |  |
| defend | 2 | ameaca | proprio | 0.2 voz_ameaca |  |
| rest | 2.1 | silencio | silencio |  | silêncio intencional: repouso/observação |
| die | 1.55 | morte | proprio | 0.775 voz_morte, 1.533 queda |  |

</details>

<details><summary><b>Serpáduna</b> — 13 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| slither | 4 | rastejo | compartilhado | 0 escamas, 0.9 escamas, 1.8 escamas, 2.7 escamas, 3.6 escamas |  |
| fast_slither | 2.4 | rastejo | compartilhado | 0 escamas, 0.9 escamas, 1.8 escamas |  |
| coil_enter | 6 | rastejo | compartilhado | 3 escamas |  |
| coil_defend | 5 | ameaca | proprio | 1.25 voz_ameaca |  |
| coil_exit | 6 | rastejo | compartilhado | 5.983 escamas |  |
| alert | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tongue_flick | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| ambush_strike | 2.2 | ataque_mordida | compartilhado | 0.617 sopro, 1.562 estalo, 1.562 impacto/mordida* |  |
| venom_bite | 1.8 | ataque_mordida | compartilhado | 0.3 sopro, 1.368 estalo, 1.368 impacto/mordida* |  |
| swallow_whole | 7 | comer | compartilhado | 3.255 mastigar |  |
| rest | 7 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 4 | morte | proprio | 0.96 voz_morte, 2.8 queda |  |

</details>

<details><summary><b>Serracórion</b> — 20 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 3 | locomocao | compartilhado | 0.748 passo, 0.897 passo, 0.959 passo, 2.248 passo, 2.397 passo, 2.459 passo |  |
| run | 1.8 | locomocao | compartilhado | 0.327 passo, 0.399 passo, 0.931 passo, 1.06 passo, 1.514 passo, 1.575 passo, 1.657 passo |  |
| turn_left | 2.4 | locomocao | compartilhado | 0.551 passo, 0.693 passo, 0.813 passo, 1.751 passo, 1.893 passo, 2.013 passo |  |
| turn_right | 2.4 | locomocao | compartilhado | 0.551 passo, 0.693 passo, 0.813 passo, 1.751 passo, 1.893 passo, 2.013 passo |  |
| burrow | 4.2 | areia_mergulho | compartilhado | 0.84 areia_mergulho |  |
| emerge | 3.9 | areia_mergulho | compartilhado | 0.78 areia_mergulho |  |
| alert | 2.6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| threat_display | 3.8 | ameaca | proprio | 0.38 voz_ameaca, 0.58 passo, 2.48 passo |  |
| pincer_grab | 2.5 | ataque_pinca | compartilhado | 0.625 sopro, 1.125 estalo, 1.125 impacto/pinca* |  |
| pincer_slam | 2.2 | ataque_pinca | compartilhado | 0.55 sopro, 0.99 estalo, 0.99 impacto/pinca* |  |
| bite | 1.8 | ataque_mordida | compartilhado | 0.45 sopro, 0.81 estalo, 0.81 impacto/mordida* |  |
| tail_sting | 2.3 | ataque_ferrao | compartilhado | 0.575 sopro, 1.035 impacto/ferrao* |  |
| tail_sweep | 2.7 | ataque_golpe | compartilhado | 0.675 sopro, 1.215 impacto/golpe* |  |
| charge | 2.1 | ataque_golpe | compartilhado | 0.067 sopro, 0.357 passo, 0.449 passo, 0.75 impacto/golpe*, 1.02 passo, 1.198 passo, 1.658 passo, 1.718 passo, 1.794 passo, 1.867 passo |  |
| hurt | 1.5 | dor | proprio | 0.15 voz_dor |  |
| death | 4.7 | morte | proprio | 0.47 voz_morte, 3.29 queda |  |
| rest | 5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| feed | 3.6 | comer | compartilhado | 1.8 mastigar |  |
| sand_dig | 3.2 | areia_mergulho | compartilhado | 0.64 areia_mergulho |  |

</details>

<details><summary><b>Sevilho</b> — 11 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.2 | locomocao | compartilhado | 0.312 passo, 0.448 passo, 0.923 passo |  |
| scurry | 0.75 | locomocao | compartilhado | 0.202 passo, 0.301 passo, 0.591 passo |  |
| hop | 1 | salto | compartilhado | 0.221 passo, 0.725 passo, 0.864 passo |  |
| forage | 2.8 | comer | compartilhado | 1.4 mastigar, 1.581 passo |  |
| store_seed | 2.6 | comer | compartilhado | 0.861 passo, 1.3 mastigar, 1.979 passo |  |
| sniff | 2.4 | farejar | compartilhado | 0.48 farejar, 1.32 farejar |  |
| alert | 1.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.72 | locomocao | compartilhado | 0.195 passo, 0.286 passo, 0.567 passo |  |
| rest | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2 | morte | proprio | 0.2 voz_morte, 1.4 queda |  |

</details>

<details><summary><b>Talvero</b> — 10 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.55 | locomocao | compartilhado | 0.722 passo, 1.365 passo |  |
| trot | 1.05 | locomocao | compartilhado | 0.47 passo, 0.937 passo |  |
| gallop | 0.75 | locomocao | compartilhado | 0.197 passo, 0.276 passo, 0.329 passo, 0.609 passo, 0.676 passo |  |
| graze | 3.6 | comer | compartilhado | 0.6 mastigar, 1.8 mastigar, 2.101 passo, 3 mastigar |  |
| alert | 2.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.78 | locomocao | compartilhado | 0.341 passo, 0.704 passo |  |
| kick | 1.45 | ataque_golpe | compartilhado | 0.017 sopro, 0.55 impacto/golpe* |  |
| rest | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.6 | morte | proprio | 0.26 voz_morte, 1.82 queda |  |

</details>

<details><summary><b>Tarruco</b> — 10 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.45 | locomocao | compartilhado | 0.123 passo, 0.279 passo, 0.76 passo, 0.918 passo, 1.401 passo |  |
| trot | 0.73 | locomocao | compartilhado | 0.054 passo, 0.382 passo |  |
| dig | 1.45 | cavar | compartilhado | 0.092 cavar, 0.536 cavar, 0.797 cavar, 1.06 cavar, 1.321 cavar, 1.433 cavar |  |
| forage | 2.85 | comer | compartilhado | 0.363 mastigar, 1.179 mastigar, 1.964 mastigar |  |
| alert | 1.9 | silencio | silencio |  | silêncio intencional: repouso/observação |
| flee | 0.65 | locomocao | compartilhado | 0.054 passo, 0.385 passo |  |
| sniff | 1.7 | farejar | compartilhado | 0.34 farejar, 0.935 farejar |  |
| rest | 1.6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 1.45 | morte | proprio | 0.725 voz_morte, 1.433 queda |  |

</details>

<details><summary><b>Torvardo</b> — 12 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.7 | locomocao | compartilhado | 0.783 passo, 1.506 passo |  |
| trot | 1 | locomocao | compartilhado | 0.444 passo, 0.898 passo |  |
| charge | 0.9 | ataque_golpe | compartilhado | 0.35 sopro, 0.393 passo, 0.6 impacto/golpe*, 0.815 passo |  |
| graze | 3.7 | comer | compartilhado | 0.618 mastigar, 1.852 mastigar, 3.085 mastigar |  |
| stomp | 1.4 | ataque_golpe | compartilhado | 1 sopro, 1.083 passo, 1.383 impacto/golpe* |  |
| headbutt | 1.3 | ataque_golpe | compartilhado | 0.95 sopro, 1.283 impacto/golpe* |  |
| alert | 2.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| threat | 2.2 | ameaca | proprio | 0.22 voz_ameaca |  |
| rest | 3.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.5 | morte | proprio | 0.25 voz_morte, 1.75 queda |  |
| drink | 3.4 | beber | compartilhado | 1.328 beber |  |

</details>

<details><summary><b>Turvagal</b> — 11 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.55 | locomocao | compartilhado | 0.464 passo, 1.088 passo, 1.285 passo |  |
| trot | 1.05 | locomocao | compartilhado | 0.367 passo, 0.489 passo, 0.9 passo |  |
| graze | 3.6 | comer | compartilhado | 0.6 mastigar, 1.8 mastigar, 2.101 passo, 3 mastigar |  |
| drink | 3.5 | beber | compartilhado | 1.327 beber |  |
| wade | 2.1 | agua_passos | compartilhado | 0.601 passo_agua, 1.493 passo_agua, 1.729 passo_agua |  |
| swim | 1.6 | agua_nado | compartilhado | 0.79 nado |  |
| emerge | 2.4 | areia_mergulho | compartilhado | 0.48 areia_mergulho |  |
| threat | 1.8 | ameaca | proprio | 0.18 voz_ameaca, 1.051 passo |  |
| rest | 3 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 2.6 | morte | proprio | 0.26 voz_morte, 1.82 queda |  |

</details>

<details><summary><b>Varrisco</b> — 55 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 3.6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1 | locomocao | compartilhado | 0.468 passo, 0.968 passo |  |
| run | 0.46 | locomocao | compartilhado | 0.22 passo, 0.443 passo |  |
| stalk | 2.35 | locomocao | compartilhado | 1.035 passo, 2.21 passo |  |
| turn_left | 1.15 | locomocao | compartilhado | 0.341 passo, 0.919 passo |  |
| turn_right | 1.15 | locomocao | compartilhado | 0.341 passo, 0.919 passo |  |
| alert | 1.55 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sniff | 1.9 | farejar | compartilhado | 0.316 passo, 0.38 farejar, 1.045 farejar, 1.266 passo |  |
| bite | 1 | ataque_mordida | compartilhado | 0.35 sopro, 0.382 estalo, 0.382 impacto/mordida* |  |
| claw_slash | 1 | ataque_garra | compartilhado | 0.383 sopro, 0.417 impacto/garra* |  |
| pounce | 1.3 | ataque_golpe | compartilhado | 0.7 sopro, 0.721 passo, 0.733 impacto/golpe* |  |
| feed | 2.3 | comer | compartilhado | 0.575 mastigar, 1.342 mastigar, 2.108 mastigar |  |
| drink | 2.2 | beber | compartilhado | 1.868 beber |  |
| threat_display | 2.1 | ameaca | proprio | 0.525 voz_ameaca |  |
| rest | 3.25 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 1.05 | dor | proprio | 0.105 voz_dor |  |
| death | 2.6 | morte | proprio | 1.3 voz_morte, 2.583 queda |  |
| sprint | 0.54 | locomocao | compartilhado | 0.237 passo, 0.508 passo |  |
| backstep | 1.1 | locomocao | compartilhado | 0.25 passo, 0.802 passo |  |
| strafe_left | 1.05 | locomocao | compartilhado | 0.486 passo, 1.011 passo |  |
| strafe_right | 1.05 | locomocao | compartilhado | 0.459 passo, 0.982 passo |  |
| dodge_left | 0.72 | locomocao | compartilhado | 0.172 passo |  |
| dodge_right | 0.72 | locomocao | compartilhado | 0.172 passo |  |
| jump_takeoff | 0.56 | salto | compartilhado | 0.062 passo, 0.2 sopro |  |
| jump_land | 0.7 | salto | compartilhado | 0.114 passo |  |
| bite_heavy | 1.6 | ataque_mordida | compartilhado | 0.817 sopro, 0.871 estalo, 0.871 impacto/mordida* |  |
| claw_right | 1 | ataque_garra | compartilhado | 0.383 sopro, 0.417 impacto/garra* |  |
| double_claw | 1.2 | ataque_garra | compartilhado | 0.483 sopro, 0.5 impacto/garra* |  |
| feint | 0.95 | finta | compartilhado | 0.4 sopro |  |
| body_slam | 1.46 | ataque_golpe | compartilhado | 0.683 sopro, 0.686 passo, 0.7 impacto/golpe*, 1.383 passo |  |
| grab_start | 1.12 | ataque_golpe | compartilhado | 0.45 sopro, 0.683 impacto/golpe* |  |
| grab_hold | 1.6 | agarrar | compartilhado | 0.32 farfalhar, 0.96 farfalhar, 1.333 passo |  |
| grab_release | 1.05 | soltar | compartilhado | 0.333 sopro |  |
| hurt_head | 0.86 | dor | proprio | 0.082 voz_dor |  |
| hurt_leg | 1.12 | dor | proprio | 0.112 voz_dor |  |
| stagger | 1.12 | dor_passos | proprio | 0.112 voz_dor, 0.184 passo |  |
| fall | 1.32 | queda | compartilhado | 1.1 queda |  |
| get_up | 1.8 | levantar | compartilhado | 0.27 farfalhar |  |
| exhausted | 2.6 | respiracao | compartilhado | 0.13 respiracao, 1.43 respiracao |  |
| guard_carcass | 2.2 | ameaca | proprio | 0.275 voz_ameaca, 1.834 passo |  |
| search_lost_prey | 3 | farejar | compartilhado | 0.6 farejar, 1 passo, 1.65 farejar |  |
| roar | 2 | rugido | proprio | 0.589 voz_rugido |  |
| tail_sweep | 1.4 | ataque_golpe | compartilhado | 0.45 sopro, 0.833 impacto/golpe* |  |
| limp | 1.1 | locomocao | compartilhado | 0.403 passo, 1.043 passo |  |
| sickle_kick | 1.2 | ataque_golpe | compartilhado | 0.517 sopro, 0.567 impacto/golpe* |  |
| bite_turn_l | 1 | ataque_mordida | compartilhado | 0.317 sopro, 0.356 estalo, 0.356 impacto/mordida* |  |
| bite_turn_r | 1 | ataque_mordida | compartilhado | 0.317 sopro, 0.356 estalo, 0.356 impacto/mordida* |  |
| pounce_chain | 2.6 | ataque_golpe | compartilhado | 0.772 passo, 1.274 passo, 1.45 sopro, 1.533 impacto/golpe*, 1.789 passo |  |
| backstep_tail | 1.1 | locomocao | compartilhado | 0.513 passo |  |
| hit_side_l | 0.55 | dor | proprio | 0.017 voz_dor |  |
| hit_side_r | 0.55 | dor | proprio | 0.017 voz_dor |  |
| hit_heavy_l | 1.1 | dor | proprio | 0.019 voz_dor |  |
| hit_heavy_r | 1.1 | dor | proprio | 0.019 voz_dor |  |
| hit_head | 0.6 | dor | proprio | 0.017 voz_dor |  |
| trot | 0.62 | locomocao | compartilhado | 0.285 passo, 0.601 passo |  |

</details>

<details><summary><b>Velsari</b> — 10 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1.45 | locomocao | compartilhado | 0.187 passo, 0.489 passo, 0.635 passo, 0.847 passo, 1.149 passo, 1.295 passo |  |
| run | 0.68 | locomocao | compartilhado | 0.231 passo, 0.529 passo |  |
| leap | 1.07 | salto | compartilhado | 0.017 sopro, 0.965 passo |  |
| graze | 2.65 | comer | compartilhado | 0.857 mastigar, 1.428 mastigar, 2 mastigar |  |
| alert | 1.9 | silencio | silencio |  | silêncio intencional: repouso/observação |
| call | 1.5 | chamado | proprio | 0.493 voz_chamado |  |
| flee | 0.65 | locomocao | compartilhado | 0.231 passo, 0.529 passo |  |
| rest | 1.6 | silencio | silencio |  | silêncio intencional: repouso/observação |
| death | 1.45 | morte | proprio | 0.725 voz_morte, 1.433 queda |  |

</details>

<details><summary><b>brotarro</b> — 31 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1 | locomocao | compartilhado | 0.407 passo, 0.882 passo |  |
| flee | 0.62 | locomocao | compartilhado | 0.249 passo, 0.55 passo |  |
| turn_left | 1.5 | locomocao | compartilhado | 0.863 passo |  |
| turn_right | 1.5 | locomocao | compartilhado | 0.863 passo |  |
| alert | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| forage | 2 | comer | compartilhado | 0.67 passo, 0.863 passo, 1.276 mastigar |  |
| feed | 1.5 | comer | compartilhado | 0.209 mastigar, 0.503 passo, 0.699 mastigar, 0.722 passo, 1.222 mastigar |  |
| drink | 2 | beber | compartilhado | 1.462 beber |  |
| rest | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 1.5 | dor | proprio | 0.15 voz_dor |  |
| death | 2.7 | morte | proprio | 0.27 voz_morte, 2.317 queda |  |
| trot | 0.62 | locomocao | compartilhado | 0.249 passo, 0.549 passo |  |
| sniff | 1.5 | farejar | compartilhado | 0.3 farejar, 0.825 farejar, 0.863 passo |  |
| dig | 1.5 | cavar | compartilhado | 0.363 cavar, 0.438 cavar, 0.659 cavar, 1.029 cavar, 1.188 cavar |  |
| root_nudge | 1.5 | corpo | compartilhado | 0.55 farfalhar |  |
| shake | 1.5 | corpo | compartilhado | 0.133 farfalhar |  |
| defensive_idle_v4 | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| dodge_left_v4 | 1 | locomocao | compartilhado | 0.826 passo |  |
| dodge_right_v4 | 1 | locomocao | compartilhado | 0.318 passo |  |
| backstep_v4 | 1 | locomocao | compartilhado | 0.318 passo |  |
| tail_defense_v4 | 1 | ataque_golpe | compartilhado | 0.367 sopro, 0.683 impacto/golpe* |  |
| hit_front_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| hit_left_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| hit_right_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| stagger_v4 | 1.1 | dor_passos | proprio | 0.11 voz_dor |  |
| limp_walk_v4 | 1.4 | locomocao | compartilhado | 0.445 passo |  |
| injured_idle_v4 | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| social_sniff_v4 | 1.8 | farejar | compartilhado | 0.36 farejar, 0.99 farejar |  |
| social_greet_v4 | 1.7 | chamado | proprio | 0.17 voz_chamado |  |

</details>

<details><summary><b>cipria</b> — 31 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1 | locomocao | compartilhado | 0.443 passo, 0.918 passo |  |
| flee | 0.62 | locomocao | compartilhado | 0.27 passo, 0.573 passo |  |
| turn_left | 1.5 | locomocao | compartilhado | 0.866 passo |  |
| turn_right | 1.5 | locomocao | compartilhado | 0.866 passo |  |
| alert | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| forage | 2 | comer | compartilhado | 0.67 passo, 0.911 passo, 1.295 mastigar |  |
| feed | 1.5 | comer | compartilhado | 0.209 mastigar, 0.503 passo, 0.699 mastigar, 0.752 passo, 1.222 mastigar |  |
| drink | 2 | beber | compartilhado | 1.474 beber |  |
| rest | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 1.5 | dor | proprio | 0.15 voz_dor |  |
| death | 2.7 | morte | proprio | 0.27 voz_morte, 2.317 queda |  |
| climb | 1 | locomocao | compartilhado | 0.436 passo, 0.921 passo |  |
| grip | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| tail_curl | 2 | corpo | compartilhado | 0.3 farfalhar |  |
| tongue_taste | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| dash | 0.62 | locomocao | compartilhado | 0.271 passo, 0.572 passo |  |
| defensive_idle_v4 | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| dodge_left_v4 | 1 | locomocao | compartilhado | 0.83 passo |  |
| dodge_right_v4 | 1 | locomocao | compartilhado | 0.33 passo |  |
| backstep_v4 | 1 | locomocao | compartilhado | 0.33 passo |  |
| tail_defense_v4 | 1 | ataque_golpe | compartilhado | 0.367 sopro, 0.683 impacto/golpe* |  |
| hit_front_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| hit_left_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| hit_right_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| stagger_v4 | 1.1 | dor_passos | proprio | 0.11 voz_dor |  |
| limp_walk_v4 | 1.4 | locomocao | compartilhado | 0.462 passo |  |
| injured_idle_v4 | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| social_sniff_v4 | 1.8 | farejar | compartilhado | 0.36 farejar, 0.99 farejar |  |
| social_greet_v4 | 1.7 | chamado | proprio | 0.17 voz_chamado |  |

</details>

<details><summary><b>tumbira</b> — 32 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1 | locomocao | compartilhado | 0.403 passo, 0.903 passo |  |
| flee | 0.62 | locomocao | compartilhado | 0.248 passo, 0.559 passo |  |
| turn_left | 1.5 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1.5 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| alert | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| forage | 2 | comer | compartilhado | 0.67 passo, 1.364 mastigar |  |
| feed | 1.5 | comer | compartilhado | 0.209 mastigar, 0.503 passo, 0.699 mastigar, 1.222 mastigar |  |
| drink | 2 | beber | compartilhado | 1.517 beber |  |
| rest | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 1.5 | dor | proprio | 0.15 voz_dor |  |
| death | 2.7 | morte | proprio | 0.27 voz_morte, 2.317 queda |  |
| run | 0.62 | locomocao | compartilhado | 0.248 passo, 0.559 passo |  |
| hop | 1 | salto | compartilhado | 0.889 passo |  |
| browse | 2 | comer | compartilhado | 0.235 mastigar, 0.624 mastigar, 0.931 mastigar, 1.235 mastigar, 1.624 mastigar, 1.931 mastigar |  |
| tail_balance | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| call | 1.5 | chamado | proprio | 0.375 voz_chamado |  |
| look_around | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| defensive_idle_v4 | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| dodge_left_v4 | 1 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| dodge_right_v4 | 1 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| backstep_v4 | 1 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| tail_defense_v4 | 1 | ataque_golpe | compartilhado | 0.367 sopro, 0.683 impacto/golpe* |  |
| hit_front_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| hit_left_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| hit_right_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| stagger_v4 | 1.1 | dor_passos | proprio | 0.11 voz_dor |  |
| limp_walk_v4 | 1.4 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| injured_idle_v4 | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| social_sniff_v4 | 1.8 | farejar | compartilhado | 0.36 farejar, 0.99 farejar |  |
| social_greet_v4 | 1.7 | chamado | proprio | 0.17 voz_chamado |  |

</details>

<details><summary><b>velufim</b> — 32 clipes</summary>

| clipe | dur (s) | categoria | classe | marcadores (s · som) | nota |
|---|---:|---|---|---|---|
| idle | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| walk | 1 | locomocao | compartilhado | 0.403 passo, 0.903 passo |  |
| flee | 0.62 | locomocao | compartilhado | 0.248 passo, 0.559 passo |  |
| turn_left | 1.5 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| turn_right | 1.5 | locomocao | silencio |  | giro no lugar sem pé erguido: silêncio |
| alert | 1.5 | silencio | silencio |  | silêncio intencional: repouso/observação |
| forage | 2 | comer | compartilhado | 0.67 passo, 0.826 mastigar |  |
| feed | 1.5 | comer | compartilhado | 0.209 mastigar, 0.503 passo, 0.699 mastigar, 1.222 mastigar |  |
| drink | 2 | beber | compartilhado | 0.7 beber, 1.4 beber |  |
| rest | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sleep | 2 | silencio | silencio |  | silêncio intencional: repouso/observação |
| hurt | 1.5 | dor | proprio | 0.15 voz_dor |  |
| death | 2.7 | morte | proprio | 0.27 voz_morte, 2.317 queda |  |
| hop | 1 | salto | compartilhado | 0.837 asa, 0.894 passo |  |
| flap | 1 | voo | compartilhado | 0.365 asa |  |
| takeoff | 1.5 | salto | compartilhado | 0.017 sopro |  |
| glide | 1.5 | voo | compartilhado | 0 vento |  |
| land | 1.5 | salto | compartilhado | 0.716 asa, 1.137 passo |  |
| preen | 2 | corpo | compartilhado | 1.15 penas |  |
| peck | 1.5 | comer | compartilhado | 0.282 bicada, 1.032 bicada |  |
| defensive_idle_v4 | 2.4 | silencio | silencio |  | silêncio intencional: repouso/observação |
| sidestep_left_v4 | 1 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| sidestep_right_v4 | 1 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| dodge_hop_v4 | 1 | salto | silencio |  | nenhum evento detectado no movimento |
| wing_guard_v4 | 1 | corpo | compartilhado | 0.133 penas |  |
| peck_defense_v4 | 1 | ataque_mordida | compartilhado | 0.633 sopro, 0.8 estalo, 0.8 impacto/mordida* |  |
| hit_front_v4 | 1 | dor | proprio | 0.1 voz_dor |  |
| stagger_v4 | 1.1 | dor_passos | proprio | 0.11 voz_dor |  |
| limp_walk_v4 | 1.4 | locomocao | silencio |  | pernas sem elevação neste clipe: sem passada (revisar animação) |
| injured_idle_v4 | 2.8 | silencio | silencio |  | silêncio intencional: repouso/observação |
| social_greet_v4 | 1.7 | chamado | proprio | 0.17 voz_chamado |  |
| wing_display_v4 | 1.8 | ameaca | proprio | 0.18 voz_ameaca |  |

</details>

`*` = som de contato: só toca quando o acerto é confirmado.
