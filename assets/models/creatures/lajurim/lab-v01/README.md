# lajurim — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 27 clipes funcionais (28 novos, 4 existentes úteis), 5 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `lajurim-lab-v01-lod0.glb` | — | 0 | 1588 | 26 | 44 | 4493456 | `3096e5c76ee80e0ee59825d28a1f259431c0e92932d6adacdd0fde531a708943` |

## Ações e ataques por contexto

- Hunter: lab_abrigar
- território: atk_empurrao_flanco

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_sacudir: deriva 0.2382, erro 0.238`
- `lab_golpe_lado: deriva 0.2961, erro 0.296`
- `lab_abrigar: deriva 0.7249, erro 0.725`
- `lab_atk_empurrao_flanco: deriva 0.4275, erro 0.427`
- `lab_atk_empurrao_flanco_erro: deriva 0.4854, erro 0.485`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/lajurim.json`.
- **Biologia:** `labs/criaturas-v01/biologia/lajurim.json`.
