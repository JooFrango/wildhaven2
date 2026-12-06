# brotarro — laboratório de criaturas v01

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
| `brotarro-lab-v01-lod0.glb` | — | 0 | 1444 | 21 | 59 | 1489364 | `22399de052ea5aea3a1f339457c19539edd41c673e7a45b71230fb4036052d7d` |

## Ações e ataques por contexto

- Hunter: flee, lab_abrigar
- território: atk_empurrao_focinho

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/brotarro.json`.
- **Biologia:** `labs/criaturas-v01/biologia/brotarro.json`.
