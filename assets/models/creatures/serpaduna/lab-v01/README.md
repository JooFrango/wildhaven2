# serpaduna — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 40 clipes funcionais (28 novos, 13 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `serpaduna-lab-v01-lod0.glb` | — | 0 | 8198 | 72 | 41 | 2895140 | `f60369df075fc7867beb04356e7adf913d3f13dcc8b07a04eb93d965fafd0466` |

## Ações e ataques por contexto

- Hunter: lab_rugido, atk_mordida, lab_constricao
- presa: atk_mordida, lab_constricao
- território: lab_rugido
- outro carnívoro: lab_rugido, lab_recuo

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_mordida_erro: salto 0.4742`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/serpaduna.json`.
- **Biologia:** `labs/criaturas-v01/biologia/serpaduna.json`.
