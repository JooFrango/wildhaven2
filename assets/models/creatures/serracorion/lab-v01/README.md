# serracorion — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 40 clipes funcionais (33 novos, 7 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `serracorion-lab-v01-lod0.glb` | — | 0 | 4815 | 43 | 53 | 4823032 | `5ac1f7de924b5962f9d8412e93a2a0d2a3ae785d72634690c00a21c6dab97334` |

## Ações e ataques por contexto

- Hunter: atk_pinca, atk_ferrao
- presa: atk_pinca_emboscada
- território: atk_duelo_pincas
- outro carnívoro: atk_pinca

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/serracorion.json`.
- **Biologia:** `labs/criaturas-v01/biologia/serracorion.json`.
