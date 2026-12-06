# nivelio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 23 clipes funcionais (29 novos, 6 existentes úteis), 12 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `nivelio-lab-v01-lod0.glb` | — | 0 | 2394 | 12 | 36 | 558456 | `81f31e12c7a217136a8429e6358b2f3b5e8f08579d1ac64d4df8f2f7233b8c92` |
| `nivelio-lab-v01-lod1.glb` | — | 1 | 1186 | 12 | 36 | 531896 | `3cf38620004704e278aecd621aba3fdb27db86826a0677db62522d3e2d06c2eb` |
| `nivelio-lab-v01-lod2.glb` | — | 2 | 477 | 12 | 36 | 516328 | `85be3f754f8e4a973fb60bbb187af206b4a3875e6d57d20594dab144f577a5d0` |

## Ações e ataques por contexto

- Hunter: lab_salto_fuga

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_curva_esq: deriva 0.1515, erro 0.151`
- `lab_curva_dir: deriva 0.1283, erro 0.156`
- `lab_girar_esq: deriva 0.1305`
- `lab_girar_dir: deriva 0.1298`
- `lab_deitar: erro 0.168`
- `lab_descanso: erro 0.169`
- `lab_levantar: erro 0.179`
- `lab_beber: deriva 0.1109`
- `lab_sacudir: deriva 0.1283`
- `lab_tropeco: deriva 0.1146, erro 0.189`
- `lab_golpe_lado: deriva 0.1769, erro 0.305`
- `lab_salto_fuga: salto 0.5062`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/nivelio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/nivelio.json`.
