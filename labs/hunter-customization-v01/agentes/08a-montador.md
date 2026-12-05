# Agente 08A: montador, HunterMaterial e runtime (F3, depois F5)

Leia antes `agentes/00-preambulo.md`, as seções 2 (toda), 10, 11 e 14 do plano e **todos** os arquivos de `contratos/` (`contrato-v1.md`, `regioes.json`, `morphs.json`, `cor.json`, `orcamentos.json`, `uv-zonas.json` e os dois schemas).

## Pastas suas
`src/montagem/`, `src/aparencia/material.js`, `src/aparencia/paleta.js`, `testes/montagem/` (sem apagar `referencia_blender.json`) e `relatorios/tecnico/08a-*`.

## O que já existe (não altere; leia e use)
- **Base**: `base/base-parametrica_v01_lod{0,1,2}.glb`. É um SkinnedMesh com os 19 ossos do V05 e as mesmas `inverseBindMatrices`. LOD0 tem 37 morphs; LOD1 e LOD2 têm menos, porque os morphs abaixo de 0,5 mm foram omitidos. `TEXCOORD_0` é a UV do corpo (512²); `TEXCOORD_1` = (região, canal). `mesh.extras.jointDeltas` traz o deslocamento das juntas de membros por morph, em **coordenadas do Blender (Z para cima)**: converta para glTF com (x, z, −y). A textura embutida é só uma **prévia**: o runtime usa `texturas/corpo/corpo_dados_v01.png` (R = luminância, G = variação, B = sub-slot em quartos, conforme `cor.json`).
- **Clipes**: os 83 do V05 original, `../hunters/assets/hunter-v05/hunter_combat_v05.glb`. Nunca os reexporte.
- **Gerador** (agente 07): `src/procedural/gerador.js`, `src/core/*` e o catálogo simulado em `catalogos/simulado/`. Os ids de rosto são `m01`…`f20`. Os pigmentos de sobrancelha e barba vêm de `pigmentos(identidade)` no gerador.
- **Decalques** (agente 05): `src/aparencia/decalques.js` e `marcas/atlas_decalques.{png,json}`. Saída RGBA de 512² para `CanvasTexture` com `flipY = false`. Está sendo adaptado à UV real agora; use a API dele.
- **Cor** (agente 04, ainda em produção): `src/aparencia/cor.js`, com `rampa`, `montarPaleta`, `pigmentoCabelo`, `corPele`, `corOlho` e `corTintura`, mais `materiais/biblioteca.json` e `texturas/materiais/*.png` (camadas 512² do `DataArrayTexture`). Se ainda não estiverem prontos quando você precisar, escreva contra essa API e deixe um stub mínimo marcado `// provisório até cor.js`; o diretor integra depois.
- **Peças** (roupas, cabelos, barbas, armaduras) virão no mesmo contrato, em `cabelos/`, `barbas/`, `roupas/` e `armaduras-teste/`. Por enquanto não existem. Para testar culling e fusão, crie nos testes uma peça sintética, por exemplo uma casca da base deslocada 6 mm nas regiões do tronco.

## Entregar
1. **Núcleo sem three.js** (`src/montagem/nucleo.js`): opera sobre arrays tipados, roda no Node, no navegador e em Worker.
   - `resolverPesos(identidade, catalogos)` → pesos de morph. Corpo: sexo, tipo, massa e gordura; morphs `corpo_f_*` só valem com sexo feminino. Rosto: pesos do preset + ajustes. Idade: `idade_madura` em rampa de 35 a 55 anos e `idade_idosa` de 55 a 70.
   - `bakeMorphs(geom, pesos)`.
   - `adaptarEsqueleto(bindV05, jointDeltas, pesos, identidade)`: altura (escala uniforme = altura / 1,70), `proporcoes.pernas/bracos/ombros` (escala das translações locais das cadeias) e `cabeca` (escala uniforme de Head, ±4%). Devolve as matrizes de bind novas.
   - `rebind(geom, bindAntigo, bindNovo)`: LBS com `M_j = Bnovo_j · Bantigo_j⁻¹`, mais as IBMs novas.
   - `regioesOcultas(itens)` → máscara de 31 bits, com a regra de camada do contrato; `cortarTriangulos(geom, mascara, camada)`.
   - `fundir(partes)` → uma geometria com `position`, `normal` (recalculada com posições soldadas, sem costuras), `uv`, `uv1`, `aSlot` (linha da paleta = linha base do slot + canal), `aCamada` (camada do atlas: −1 = corpo) e `skinIndex/skinWeight`.
   - `filtrarClipe(clip)`: remove `.position` (menos Hips) e `.scale`. `fatorHips(identidade)` = perna do Hunter / perna do V05.
2. **Adaptador three.js** (`src/montagem/montador.js`): `carregarRecursos()` (base, LODs, clipes do V05, texturas, catálogo) e `montarHunter(identidade, {lod})` → `{ mesh: SkinnedMesh (1 malha, 1 material), mixer, clipes, k, stats: {ms, triangulos, drawCalls} }`. Cache em memória por SHA-256 do JSON canônico da identidade + versão do catálogo. Depois de `mixer.update`, multiplique a posição de `Hips` por `k`; documente isso na API (`atualizar(hunter, dt)`).
3. **HunterMaterial** (`src/aparencia/material.js`): `MeshStandardMaterial` estendido por `onBeforeCompile` (sem shader próprio do zero), conforme `cor.json`:
   - a cor é `paleta(linha, R)`;
   - no corpo, os sub-slots vêm de B (lábios, olhos com esclera nos tons > 0,9, roupa íntima, faixa só com `uFeminino`);
   - as peças amostram o `DataArrayTexture` de materiais pela `aCamada`, com estampa (B → canal + 1) e desgaste (A × alfa da linha);
   - os decalques entram como `CanvasTexture` opcional, para os 16 mais próximos.
   `src/aparencia/paleta.js` monta a `DataTexture` de 32×24 a partir da identidade.
4. **Testes** `node --test testes/montagem/`:
   - o preset âncora (todos os pesos 0, altura 1,70, proporções 1) reproduz as posições da base com erro < 0,1 mm;
   - com os pesos de `testes/montagem/referencia_blender.json`, as posições batem com o Blender a ≤ 1 mm (compare como conjunto, pelo vizinho mais próximo);
   - o rebind preserva a pose de bind (os vértices transformados pelo skin no bind novo coincidem com a geometria adaptada);
   - o culling remove só as regiões declaradas;
   - fundir dá 1 geometria, com os atributos e as contagens certos;
   - o filtro de clipes mantém 83 clipes, só com rotações mais a posição de Hips;
   - mesma identidade, mesmo hash de geometria.
5. **Medida**: `relatorios/tecnico/08a-montagem.json`, com ms por montagem no Node (média e p95 de 100 identidades do gerador sobre o catálogo simulado), triângulos e bytes de memória por Hunter. Se passar de 4 ms, proponha o Worker; não o implemente sem medir.

## Portões
1 draw call por Hunter no LOD0; montagem ≤ 4 ms; ≤ 1 mm contra o Blender; testes verdes duas vezes; sem importar código da Build Real.

## Relatório final (JSON)
`{"agente":"08a","estado":"produzido","arquivos":[...],"testes":{...},"medidas":{"msMontagem":{...},"erroBlender_mm":...},"pendencias":[...]}`
