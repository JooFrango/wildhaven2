# velsari — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 33 clipes funcionais (28 novos, 5 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `velsari-lab-v01-lod0.glb` | — | 0 | 17972 | 19 | 38 | 1711368 | `fba4cad4ed102559c2b0ff0edfa297dc61b4098cc056f4398a10780e4e2e4f28` |
| `velsari-lab-v01-lod1.glb` | — | 1 | 7965 | 19 | 38 | 1512892 | `dd4abb9a369209bd1c33a8ff059013e0c5be7c27715154814de4f4a51350857c` |
| `velsari-lab-v01-lod2.glb` | — | 2 | 2972 | 19 | 38 | 1413700 | `baa7445fe01ba06b9c639206932d84ddb891e65982317a6f3bd5e4bc05f3ccec` |

## Ações e ataques por contexto

- Hunter: lab_fuga_saltos
- território: atk_empurrao_chifre

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/velsari.json`.
- **Biologia:** `labs/criaturas-v01/biologia/velsari.json`.
