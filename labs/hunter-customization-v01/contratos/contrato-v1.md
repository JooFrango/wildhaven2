# Contrato modular v1: Hunters V01

Versão 1.0, F1, 2026-12-05. Vale para todo asset, código e relatório do laboratório. Qualquer mudança pede uma nova versão deste arquivo e o registro em `progresso/diario.md`. Os dados de máquina estão nos JSON desta pasta.

## 1. Esqueleto (`esqueleto`)

- São os 19 ossos do V05, com os mesmos nomes, a mesma hierarquia, os mesmos eixos e a mesma pose de bind: `Hips, Spine02, Spine, neck, Head, LeftShoulder, LeftArm, LeftForeArm, LeftHand, RightShoulder, RightArm, RightForeArm, RightHand, LeftUpLeg, LeftLeg, LeftFoot, RightUpLeg, RightLeg, RightFoot`.
- Todo GLB skinned do laboratório usa exatamente esse skin, com as mesmas `inverseBindMatrices` do V05 (tolerância de 1e-4). Peças “rígidas” são skinned com peso 1 em um único osso. Não existe outro modo de anexar.
- Os clipes nunca são reexportados. O runtime carrega os 83 clipes do V05 original e, para cada Hunter:
  1. descarta as trilhas `.position` (exceto a de `Hips`) e todas as trilhas `.scale`;
  2. multiplica a trilha `.position` de `Hips` por `k = alturaPerna(Hunter) / alturaPerna(V05)`.
- As proporções de cada Hunter vêm da escala das translações locais dos ossos (pernas, tronco, braços, pescoço, clavículas, escala uniforme). A cabeça tem escala uniforme própria de ±4% em `Head`. A malha é rebindada na nova pose de repouso.
- Os morphs de corpo trazem deslocamentos de juntas em `extras.jointDeltas` (metros, por osso, no espaço do bind). O montador soma `Σ peso × delta` à posição de repouso das juntas antes do rebind.
- Os auxiliares procedurais (S1) só entram se forem aprovados com números. Se entrarem, nenhum clipe ganha canais novos.

## 2. Topologia, regiões e cortes (`regioes.json`)

- A Base Paramétrica é uma malha fechada, simétrica em X (tolerância de 0,1 mm) e de face única, com teto de 1.400 triângulos.
- Os laços de corte ficam em planos fixos (em `regioes.json`, em metros, no espaço do bind): base do pescoço, peito, cintura, virilha, meia coxa, joelho, meia canela, tornozelo, ombro, meia manga, cotovelo, meio antebraço e punho.
- **Região** de um triângulo: um inteiro de 0 a 30 (31 regiões de `regioes.json`) em `TEXCOORD_1.x`, que é constante nos 3 vértices. Peças também levam região, para serem ocultadas por camadas superiores.
- Toda peça declara `regioesOcultas` (ids) e cobre cada linha de corte que esconde com sobreposição de pelo menos 2 cm.

## 3. Atributos de vértice

| Atributo | Uso |
|---|---|
| `TEXCOORD_0` | corpo: UV da textura 512² (sem escala). Peças: UV em unidades de 2 m (1,0 = 2 m, 256 px/m); o shader multiplica por `escalaUV` da camada (`materiais/biblioteca.json`); em camadas `cabelo`, só u é multiplicado e v vai de 0 (raiz) a 1 (ponta) |
| `TEXCOORD_1.x` | região (0–30) |
| `TEXCOORD_1.y` | canal de cor da peça: 0 = A, 1 = B, 2 = C (no GLB; no Blender grava-se 1 − canal, porque o exportador glTF inverte v). Corpo: 0 |
| `JOINTS_0`/`WEIGHTS_0` | no máximo 4 influências normalizadas, ossos do contrato |
| morph targets | só nomes de `morphs.json`. O exportador omite morphs com delta < 0,5 mm na peça |

O material glTF de cada primitiva tem o nome `mat:<familia>` (ex.: `mat:linho`, `mat:couro_curtido`, `mat:pele_corpo`, `mat:cabelo_liso`). O montador traduz a família na camada do atlas pela `materiais/biblioteca.json`.

## 4. Morphs (`morphs.json`)

- Os 11 morphs de corpo são transferidos para roupas, botas, luvas e armaduras.
- Os 21 de rosto, 3 de crânio e 2 de idade são transferidos para cabelos, barbas e capacetes.
- A transferência é feita pela ferramenta `ferramentas/bpy/transferir.py`: ponto mais próximo da base em repouso, delta interpolado por coordenadas baricêntricas. Ela é a mesma para LODs, roupas, cabelos e barbas.
- Os tipos corporais são relativos ao Atlético do respectivo sexo. Os morphs `corpo_f_*` só valem com `corpo_sexo_feminino = 1`, e os `corpo_m_*` com sexo 0. O montador garante isso.
- Teste “não é escala”: cada morph de tipo deixa um resíduo RMS de pelo menos 4 mm depois do melhor ajuste de similaridade (escala, rotação e translação) contra o Atlético.

## 5. Camadas e slots

| Camada | Folga | Slots |
|---|---|---|
| 0 | 0 | corpo |
| 1 | 4–8 mm | camisa, calca, luvas |
| 2 | 10–18 mm | botas |
| 3 | 18–35 mm | armaduras de teste: capacete, peitoral, ombreiras, bracadeiras, manoplas, grevas, saiote |
| cabeça | — | cabelo, barba (malha); sobrancelha, sombra de barba (decalque) |

Regra de culling: um triângulo de camada `c` e região `r` some se alguma peça de camada `> c` oculta `r`.

## 6. Cor (`cor.json`)

- Material único `HunterMaterial` (extensão de `MeshStandardMaterial` por `onBeforeCompile`).
- A paleta por Hunter é uma `DataTexture` RGBA8 de 32×24: cada linha é um slot de cor e cada coluna, um tom (rampa de luminância). O alfa da linha guarda o desgaste da peça (0–1).
- A cor final é `rampa[linha](R da textura)`. Linha = `cor.json.linhas[slot] + TEXCOORD_1.y`.
- Pele: a textura do corpo (512², UV nova) traz R = luminância, G = variação e B = sub-slot em quartos (0 pele, 0,25 lábios, 0,5 olhos — esclera onde R > 0,9 —, 0,75 roupa íntima, 1,0 faixa peitoral, que só vale como roupa íntima no feminino). Ver `cor.json`.
- Decalques por Hunter: uma `CanvasTexture` de 512² sobre a UV do corpo, só para os 16 Hunters mais próximos.

## 7. Orçamentos (`orcamentos.json`)

São os da seção 10 do plano, verificados pelo portão técnico `ferramentas/node/portao.mjs`.

## 8. Identidade e catálogo

`identidade.schema.json` e `catalogo.schema.json`. O catálogo só cresce: os ids são estáveis e itens obsoletos são marcados, nunca apagados.

## 9. Rubrica artística

São os critérios de 1 a 5 da seção 13 do plano: identidade com o V05, silhueta na câmera de jogo, anatomia, proporção, textura, variedade, naturalidade, deformação e encaixe. Para aprovar: nenhum critério abaixo de 3, média ≥ 3,8 e nenhum bloqueante. A avaliação usa sempre renders do GLB exportado e reimportado.

## 10. Nomes e pastas

- `<categoria>/<id>/<id>_lod0.glb`, `<id>_lod1.glb`, `manifest.json`. Os ids são versionados (`cam_tunica_linho_v01`).
- Toda geração é determinística: a mesma fonte e a mesma semente produzem os mesmos SHA-256 (verificado em duas execuções no portão G1).

## 9. Revisões do contrato (registro)

- 2026-12-05: zonas de decalque `uv-zonas.json` v1.1 (ajuste afim por mínimos quadrados na ilha da âncora; o rosto é ajustado exatamente pelos marcos dos olhos e da boca; zonas mal condicionadas usam o jacobiano do triângulo). Gerado por `ferramentas/bpy/zonas.py`.
- 2026-12-05: canal em `TEXCOORD_1.y` corrigido na origem (o exportador grava 1 − v); regiões 0–30; UV das peças em unidades de 2 m.
- 2026-12-05: `regioesOcultas` das peças são **medidas** (todos os vértices da região sob a peça na pose de bind), não declaradas; pares de peças que se cruzam nos extremos de morph viram `conflitos` por tag `id:<id>` (`relatorios/tecnico/06-encaixe.json`).
- 2026-12-05: a linha 23 da paleta (`reservado`) passou a ser `olho_direito`. Ela recebe a cor de `natural.olhoDireito` (heterocromia), ou a de `olhos` quando não há heterocromia, com esclera nos 4 tons mais altos. O shader usa essa linha no sub-slot de olhos quando o x de bind é < 0 (lado direito do Hunter).
