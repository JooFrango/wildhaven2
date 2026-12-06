# arumbar — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 32 clipes funcionais (29 novos, 4 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `arumbar-lab-v01-lod0.glb` | — | 0 | 37935 | 70 | 37 | 4530000 | `02a7eeea8c0f98455d1665eabbbd6222ee57c82cc64b788c3acb48293cb8734f` |
| `arumbar-lab-v01-lod1.glb` | — | 1 | 15937 | 70 | 37 | 4097708 | `58ef06c4a1671ac14f4ea212fcf5a2de2a05ac70a771d5bfbe23994046fe834f` |
| `arumbar-lab-v01-lod2.glb` | — | 2 | 6453 | 70 | 37 | 3911408 | `7c517d51e503e43b3d2f5421d7badf63d9e1a8b8505497ee1a2620b1a8923234` |

## Ações e ataques por contexto

- Hunter: lab_ameaca, atk_carga_chifres
- território: atk_empurrao_testa
- outro carnívoro: atk_carga_chifres

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_carga_chifres: salto 0.4693`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/arumbar.json`.
- **Biologia:** `labs/criaturas-v01/biologia/arumbar.json`.
