# lagarto_papagaio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 44 clipes funcionais (26 novos, 18 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `lagarto_papagaio-lab-v01-lod0.glb` | — | 0 | 4946 | 24 | 50 | 4051344 | `5c75f449ac789b5a32620658aa69ea69ae939869889b859057991d2206848f6a` |

## Ações e ataques por contexto

- Hunter: atk_gas, lab_recuo
- presa: atk_bicada
- território: lab_exibicao
- outro carnívoro: atk_gas

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/lagarto_papagaio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/lagarto_papagaio.json`.
