# carniroca — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 50 clipes funcionais (34 novos, 16 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `carniroca-lab-v01-lod0.glb` | — | 0 | 12984 | 18 | 59 | 993016 | `c9e0ff0aee6853161448abeecc32f20cc6d7c7eab40b2a625686b9fec1042539` |
| `carniroca-lab-v01-lod1.glb` | — | 1 | 6488 | 18 | 59 | 792284 | `0ef90b35a56dec88f16c85593200a87b1611220079e0e46704404a843fb1a81e` |
| `carniroca-lab-v01-lod2.glb` | — | 2 | 2593 | 18 | 59 | 670176 | `9c421c27e8f1dec28f82f65421ded3ced86fc88b6956b77bff2afd72975cb539` |

## Ações e ataques por contexto

- Hunter: lab_decolar, lab_exibicao, atk_bicada
- presa: atk_mergulho_aereo_garras
- território: atk_golpe_asa
- outro carnívoro: lab_recuo

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/carniroca.json`.
- **Biologia:** `labs/criaturas-v01/biologia/carniroca.json`.
