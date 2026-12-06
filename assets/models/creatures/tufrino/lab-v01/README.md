# tufrino — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 30 clipes funcionais (30 novos, 0 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `tufrino-lab-v01-lod0.glb` | — | 0 | 2014 | 18 | 30 | 2098420 | `afa589b16d9bd11f39fbdea0ec7bf92437abac64d4d1270f5ee779829342b5b3` |

## Ações e ataques por contexto

- Hunter: lab_corrida
- território: lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/tufrino.json`.
- **Biologia:** `labs/criaturas-v01/biologia/tufrino.json`.
