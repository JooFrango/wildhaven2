# gravarto — laboratório de criaturas v01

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
| `gravarto-lab-v01-lod0.glb` | — | 0 | 4888 | 27 | 48 | 6159092 | `3ac219becf7d7d032e7c3663b9364b69048bdb2d0988bcc74580d06e544bc474` |

## Ações e ataques por contexto

- Hunter: threaten, atk_mordida_investida, atk_cauda
- presa: lab_cauteloso, lab_arrancar, atk_mordida
- território: threaten, atk_cauda_ritual
- outro carnívoro: threaten, atk_mordida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/gravarto.json`.
- **Biologia:** `labs/criaturas-v01/biologia/gravarto.json`.
