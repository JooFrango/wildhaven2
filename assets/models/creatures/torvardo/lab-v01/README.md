# torvardo — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 34 clipes funcionais (28 novos, 6 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `torvardo-lab-v01-lod0.glb` | — | 0 | 2013 | 17 | 40 | 742944 | `536b55156b9731ade28ef44787e17749378d7227cd1bc4b3100c9dadc05c9c26` |
| `torvardo-lab-v01-lod1.glb` | — | 1 | 1389 | 17 | 40 | 722428 | `32da2bcae49aba34b561bd591c873caf5195579bf69b61d43d66ceacf44a0e38` |
| `torvardo-lab-v01-lod2.glb` | — | 2 | 959 | 17 | 40 | 717436 | `5020c13e8123cf6134e9c731e9a25ab38137b8c5e24827e9fcc0bb936b976e1b` |

## Ações e ataques por contexto

- Hunter: atk_carga_chifres
- território: atk_empurrao_testa
- outro carnívoro: atk_carga_chifres

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/torvardo.json`.
- **Biologia:** `labs/criaturas-v01/biologia/torvardo.json`.
