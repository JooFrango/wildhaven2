# frutavil — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 37 clipes funcionais (31 novos, 6 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `frutavil-lab-v01-lod0.glb` | — | 0 | 5724 | 11 | 42 | 548692 | `f597d812a3122a9ac07772cf5ce2ab11396bf4da4a74d3cdc097df40113817b8` |
| `frutavil-lab-v01-lod1.glb` | — | 1 | 3514 | 11 | 42 | 485564 | `95cbde1c365b43fb161fa9985e875319f7dee1e7b88fcea52b08442aab148ef8` |
| `frutavil-lab-v01-lod2.glb` | — | 2 | 2118 | 11 | 42 | 440940 | `4546bf26f9da4920ca4e14b8c26a3f478f792caf60c08bdb4a4ac280ee03559b` |

## Ações e ataques por contexto

- Hunter: lab_decolar
- território: atk_golpe_asa

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/frutavil.json`.
- **Biologia:** `labs/criaturas-v01/biologia/frutavil.json`.
