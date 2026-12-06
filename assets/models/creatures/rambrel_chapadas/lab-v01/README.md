# rambrel_chapadas — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 34 clipes funcionais (29 novos, 6 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `rambrel_chapadas-lab-v01-lod0.glb` | — | 0 | 24627 | 17 | 40 | 1493532 | `c57a0d00e73985e78f5ccd5b44e29125334875278008b040b8d8edef44258a4d` |
| `rambrel_chapadas-lab-v01-lod1.glb` | — | 1 | 10758 | 17 | 40 | 1073596 | `8c4b63d293f3b4056c63b5bcc1cb816e81966136c7650e8c14d774c14eba65d1` |
| `rambrel_chapadas-lab-v01-lod2.glb` | — | 2 | 7758 | 17 | 40 | 979280 | `35ea322fc85816c5cdd3ed56a0aed2e000203694d13524a87ec46d6fb4ee9858` |

## Ações e ataques por contexto

- Hunter: lab_fuga_saltos
- território: atk_duelo_chifres

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_fuga_saltos: salto 0.3508`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/rambrel_chapadas.json`.
- **Biologia:** `labs/criaturas-v01/biologia/rambrel_chapadas.json`.
