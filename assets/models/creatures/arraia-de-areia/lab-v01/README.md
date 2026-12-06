# arraia_de_areia — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 44 clipes funcionais (22 novos, 22 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `arraia_de_areia-lab-v01-lod0.glb` | — | 0 | 6576 | 23 | 44 | 5935712 | `fd2e1b47b934a0c4d10f94233f44c913084c3d9c544ab8ca0cc31e4ce9c24ba4` |

## Ações e ataques por contexto

- Hunter: lab_abrigar, atk_cauda
- território: lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/arraia_de_areia.json`.
- **Biologia:** `labs/criaturas-v01/biologia/arraia_de_areia.json`.
