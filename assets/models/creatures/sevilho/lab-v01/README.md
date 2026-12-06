# sevilho — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 31 clipes funcionais (28 novos, 4 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `sevilho-lab-v01-lod0.glb` | — | 0 | 5006 | 19 | 39 | 1069384 | `4aebc68ff061d7217360ebd308c5a1e45c625e2c0238de371a0f51a1d22849fe` |
| `sevilho-lab-v01-lod1.glb` | — | 1 | 3524 | 19 | 39 | 944884 | `3760fce4a97fdcf22c2ef765a2fe247ccc0cfbf31e75b5c2cdfde9d1fb64619e` |
| `sevilho-lab-v01-lod2.glb` | — | 2 | 2480 | 19 | 39 | 857160 | `0972f6866b3164d2b194c43f8ead34d478ab8ebb95c948b45c4fe12deb2b4891` |

## Ações e ataques por contexto

- Hunter: lab_corrida, lab_abrigar
- território: atk_empurrao_ombro

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_curva_esq: salto 0.358`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/sevilho.json`.
- **Biologia:** `labs/criaturas-v01/biologia/sevilho.json`.
