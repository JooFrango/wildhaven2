# raizauro — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 38 clipes funcionais (31 novos, 7 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `raizauro-lab-v01-lod0.glb` | — | 0 | 2159 | 17 | 43 | 808468 | `2b7d86d3a4a02d8a927501d28f7f07e9286e2de92253a3c55814b8643b01a0fa` |
| `raizauro-lab-v01-lod1.glb` | — | 1 | 1495 | 17 | 43 | 786848 | `ccbb5ba820764ae1c47d93b5f172fe0de7fa0b95064a13d75bae6a2cbf8bb062` |
| `raizauro-lab-v01-lod2.glb` | — | 2 | 891 | 17 | 43 | 778824 | `0bc73cee6a0f27dbe6d3c5208bc2a90579e16df5758b2683f64bb1b5b5f4eae3` |

## Ações e ataques por contexto

- Hunter: atk_cauda, lab_recuo
- território: atk_empurrao_flanco
- outro carnívoro: atk_cauda

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/raizauro.json`.
- **Biologia:** `labs/criaturas-v01/biologia/raizauro.json`.
