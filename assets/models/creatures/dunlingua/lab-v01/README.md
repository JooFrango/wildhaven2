# dunlingua — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 39 clipes funcionais (32 novos, 7 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `dunlingua-lab-v01-lod0.glb` | — | 0 | 11957 | 20 | 48 | 2142724 | `c735444e801f35d8e9be42d05c62f67fb263342de6658725218a8e2a98a80775` |
| `dunlingua-lab-v01-lod1.glb` | — | 1 | 5964 | 20 | 48 | 1999128 | `cbf66b34ba865e4ddd7535f3974c00877ab99ff65a76a01a7dfdaf10e0415f86` |
| `dunlingua-lab-v01-lod2.glb` | — | 2 | 2447 | 20 | 48 | 1921384 | `3af1e3f3020e41ecc7c6bb33b0fa13c05e6d9fc8a21e6b84146032e810249a53` |

## Ações e ataques por contexto

- Hunter: lab_erguer, atk_garra
- território: atk_empurrao_bracos, lab_farejar
- outro carnívoro: lab_erguer, lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/dunlingua.json`.
- **Biologia:** `labs/criaturas-v01/biologia/dunlingua.json`.
