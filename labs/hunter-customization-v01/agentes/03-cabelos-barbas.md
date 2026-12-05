# Agentes 03A e 03B: cabelos e barbas (F3), com variantes “sob capacete”

Leia antes `agentes/00-preambulo.md`, as seções 2.4, 2.6, 5 (cartões 03A e 03B), 9, 10, 11 e 13 do plano, `contratos/contrato-v1.md`, `contratos/morphs.json`, `contratos/orcamentos.json` e `contratos/cor.json`.

## Pastas suas
`cabelos/`, `barbas/`, `catalogos/cabelos.json`, `catalogos/barbas.json`, `renders/cabelos/`, `renders/barbas/`, `ferramentas/bpy/cabelo_*.py`, `ferramentas/bpy/barba_*.py`, `relatorios/tecnico/03-*`.

## Base e ferramentas (só leitura)
- `base/base-parametrica_v01_fonte.blend`: objeto `HunterBase` (37 shape keys, atributo de face `regiao` com os índices de `contratos/regioes.json`, UV `UV` e `REGIAO`) e armadura `Hunter_Humanoid_19`. Coordenadas do Blender: Z para cima, frente = −Y. A cabeça vai de z ≈ 1,40 a 1,70; os olhos ficam em (±0,048; −0,115; 1,553), a boca em z ≈ 1,489, o queixo em (0; −0,11; 1,442) e a mandíbula em (±0,073; −0,05; 1,452).
- `ferramentas/bpy/transferir.py`: `Fonte(base)` e `transferir(fonte, alvo, morphs, pesos, regiao, ossos_fixos={'Head': 1.0}, canal)`. Copia os morphs de rosto, crânio, idade e sexo (delta baricêntrico do ponto mais próximo) e escreve a UV `REGIAO` (região, canal). Cabelos e barbas são skinned com peso 1 em `Head` (`ossos_fixos`). A transferência de morph é o que impede o cabelo de flutuar ou afundar nos crânios extremos.
- `ferramentas/bpy/wh.py`: `exportar(caminho, objetos=[armadura, malha], morphs=True, extras=True)`, `lamina(...)` e `sha256`.
- `ferramentas/node/portao.mjs`: o portão técnico. Rode `node ferramentas/node/portao.mjs cabelo_curto|cabelo_medio|cabelo_longo|barba_curta|barba_longa <glb...>`. Todo GLB tem de passar: material `mat:<familia>` (por exemplo `mat:cabelo_liso`, `mat:cabelo_cacheado` ou `mat:barba`, que já existem em `materiais/biblioteca.json`); `TEXCOORD_1` presente (região 1 `couro_cabeludo` para cabelo, região 0 `rosto` para barba; canal 0); sem `doubleSided`; até 4 influências.
- A cor vem de `src/aparencia/cor.js` (`pigmentoCabelo`, `rampa`) e de `pele/cabelo.json` (agente 04). A UV `UV` deve correr **ao longo do fio** (v de 0 na raiz a 1 na ponta) e em metros / repetição, conforme a biblioteca. As mechas vêm da textura repetível de luminância.

## Entregar
1. **40 penteados** (20 M e 20 F; até 8 unissex) com geometria própria e silhueta legível: raspado (casca fina mais textura), curtos, ondulados, cacheados, crespo e black power, tranças, locs, rabos de cavalo, coques, longos soltos, entradas e calvície parcial. Nada de “capacete liso”: mechas, franjas e volumes têm de aparecer na silhueta. Os triângulos ficam divididos em sub-regiões nomeadas no manifesto (coroa, laterais, nuca, franja, caimento). Faça o cabelo longo descer até os ombros e as costas **sem atravessar o corpo** na pose de bind; use peso em Head (o caimento rígido é aceito no V01: registre a limitação).
2. **~10 variantes “sob capacete”** dos volumosos: o volume da coroa e das laterais fica comprimido dentro de uma casca de 18 mm acima do couro cabeludo, e o rabo, as tranças e o caimento abaixo da nuca são mantidos. Cada item do catálogo aponta para a sua variante em `varianteSobCapacete`.
3. **15 barbas e bigodes** (lista na seção 9 do plano), skinned em Head, com os morphs de mandíbula, queixo, boca e rosto transferidos.
4. **LOD1** de cada item, com cerca de 50% dos triângulos: decimação mais nova transferência dos morphs.
5. Para cada item: `cabelos/<id>/<id>_lod0.glb`, `<id>_lod1.glb` e `manifest.json` (sha256, bytes, triângulos, ossos, morphs, sub-regiões, `regioesOcultas`, material e textura capilar). Os ids são versionados, como `cab_m_curto_lateral_v01` e `bar_cavanhaque_v01`.
6. **Catálogos** `catalogos/cabelos.json` e `catalogos/barbas.json`, no formato de `contratos/catalogo.schema.json`, com `sexo`, `texturas` compatíveis (liso, ondulado, cacheado, crespo), `tags` (`volume-cabelo:grande` etc.), `regioesOcultas` (o cabelo que cobre a calota oculta a região 1; o raspado não oculta nada), `varianteSobCapacete`, `lod0`, `lod1`, `sha256` e `triangulos`.
7. **Testes de encaixe** (`relatorios/tecnico/03-encaixe.json`):
   - cabelo: com os morphs de crânio em ±1 e `testa_altura` em ±1, a distância com sinal entre a superfície interna do cabelo e o couro cabeludo nunca é negativa (nada atravessa) e a folga na coroa é ≤ 8 mm nos estilos rentes;
   - barba: nos 40 presets de `catalogos/rostos.json` (com sexo masculino), a pele nunca atravessa a barba.
8. **Lâminas** feitas a partir do GLB **exportado e reimportado**, sobre a base:
   - por estilo, `renders/cabelos/<id>.png` com frente, perfil, costas e três-quartos, mais uma fileira com **9 cores** (preto, castanho escuro, castanho, loiro, ruivo, grisalho, branco e 2 intermediários) calculadas com o `cor.js` real;
   - lâminas gerais `renders/cabelos/todos_m.png`, `todos_f.png` e `renders/barbas/todas.png` (barbas sobre 6 rostos extremos de `rostos.json`).
   Confira as lâminas com o Read e refaça o que parecer “capacete” ou massinha.

## Orçamentos (`orcamentos.json`)
Cabelo curto ≤ 300, médio ≤ 500 e longo ≤ 800 (900 com justificativa). Barba curta ≤ 220 e longa ≤ 450. LOD1 ≈ 50%.

## Portões
O portão técnico passa em todos os GLBs; o encaixe dá 0 atravessamentos; a coloração preserva as mechas nas 9 cores; os arquivos são determinísticos (o mesmo SHA em duas execuções; confira num subconjunto). Sem física, sem ossos extras e sem transparência.

## Relatório final (JSON)
`{"agente":"03","estado":"produzido","contagens":{"cabelos":40,"sobCapacete":N,"barbas":15},"arquivos":[...],"portao":{"aprovados":N,"reprovados":N},"encaixe":{...},"pendencias":[...]}`
