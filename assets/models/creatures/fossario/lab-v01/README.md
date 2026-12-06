# fossario — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 32 clipes funcionais (28 novos, 5 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `fossario-lab-v01-lod0.glb` | — | 0 | 1602 | 26 | 44 | 4475688 | `186dfd7d5124b677f69d2d31793d848e09f8b87b68db08af6220e6157e8586b2` |

## Ações e ataques por contexto

- Hunter: lab_abrigar
- território: atk_empurrao_ombro

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_empurrao_ombro_erro: deriva 0.3818, erro 0.382`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/fossario.json`.
- **Biologia:** `labs/criaturas-v01/biologia/fossario.json`.
