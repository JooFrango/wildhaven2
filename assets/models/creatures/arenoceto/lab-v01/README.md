# arenoceto — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 40 clipes funcionais (20 novos, 20 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `arenoceto-lab-v01-lod0.glb` | — | 0 | 2052 | 16 | 40 | 1861456 | `4b6eee09f5cc3e36924427e7955619d1be258a446cb8f9888972a3939c405391` |

## Ações e ataques por contexto

- Hunter: atk_nadadeira, lab_abrigar
- outro carnívoro: lab_abrigar

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/arenoceto.json`.
- **Biologia:** `labs/criaturas-v01/biologia/arenoceto.json`.
