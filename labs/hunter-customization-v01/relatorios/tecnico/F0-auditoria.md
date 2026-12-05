# F0: auditoria do V05 e das ferramentas

Data: 2026-12-05. Revisão-base: `origin/main` `d80c8b0`. Worktree esparsa isolada: `feat/hunter-customization-v01`.

## V05 (somente leitura)

| Item | Medido |
|---|---|
| Arquivo | `labs/hunters/assets/hunter-v05/hunter_combat_v05.glb`, 1.557.564 bytes |
| SHA-256 | `1824a6c4085f6492857a7d2e81cdbd008a24e5c065ac488ef485a322f1177ab3`: confere com o plano e com o blob de `origin/main` |
| Estrutura | 1 malha, 1 primitiva, 1 skin, 1 material, 1 imagem, 1.000 triângulos, 711 vértices, `doubleSided: true` |
| Ossos (19) | Hips, Spine02, Spine, neck, Head, Left/RightShoulder, Left/RightArm, Left/RightForeArm, Left/RightHand, Left/RightUpLeg, Left/RightLeg, Left/RightFoot |
| Clipes | 83 |
| Pesos | no máximo 4 influências, somas normalizadas (erro 0) |
| glTF Validator 2.0.0-dev.3.10 | 0 erros, 0 avisos |

## Ferramentas fixadas

| Ferramenta | Versão | Observação |
|---|---|---|
| Blender | 5.3.0 (hash 02f0899d78e3) | instalado na máquina, usado em segundo plano (`blender -b`) |
| Node / npm | 24.21.0 / 11.19.0 | |
| gltf-validator | 2.0.0-dev.3.10 | `ferramentas/node/package.json` |
| three | 0.170.0 | npm para os testes; CDN jsDelivr no navegador, como nos labs atuais |
| Python | 3.14 (`py`) | só utilitários; o `numpy` vem do Python embutido no Blender |

## G0: a cadeia de ferramentas reproduz o V05

`ferramentas/bpy/f0_auditoria.py` importa o V05 no Blender 5.3 e o reexporta. `ferramentas/node/f0_comparar.mjs` compara os dois arquivos no nível glTF (`relatorios/tecnico/f0-g0.json`):

- triângulos, os 19 ossos e os 83 nomes de clipe são idênticos;
- diferença máxima nas `inverseBindMatrices`: 7,1e-6; no TRS dos ossos: 5,3e-6; na posição de vértices: 4,3e-6 m;
- a reexportação tem 0 erros no validador e 1 aviso.

**G0 aprovado.** Achado: o Blender **reamostra** as animações na exportação: são 4.731 canais contra os 1.734 originais. Por isso, nenhuma peça nova carrega clipes. O runtime usa os 83 clipes do arquivo V05 original, filtrados na carga, como o plano previa.

## Linha de base

- **Deformação**: dados da Rig v13 sobre esta mesma malha (`labs/hunters/docs/RIG-V13-E0.md`). Torção da superfície perto do cotovelo de 30–38° e raio relativo de 0,67–0,68 sob pronação de 70–85°.
- **Custo estrutural** por Hunter V05: 1.000 triângulos, 1 draw call, 1 textura 512² e 1,56 MB, dos quais cerca de 0,9 MB são animações.
- **Render de referência**: `renders/v05/v05_referencia_bind.png` (frente, perfil, costas e três-quartos). Workbench, a partir do arquivo original.
