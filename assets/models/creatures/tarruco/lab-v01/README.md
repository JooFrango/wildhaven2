# tarruco — laboratório de criaturas v01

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
| `tarruco-lab-v01-lod0.glb` | — | 0 | 21982 | 20 | 39 | 1815720 | `c1f95cfc8c1acdc48fceeee56edccd6a6afbe1163b78132a134a7f04ea733d5f` |
| `tarruco-lab-v01-lod1.glb` | — | 1 | 9969 | 20 | 39 | 1575800 | `ec42d1b62fd2b4aea7a19e4f40b1f7da42b1962fbbc8305e17d55a351d3e7e55` |
| `tarruco-lab-v01-lod2.glb` | — | 2 | 3956 | 20 | 39 | 1455672 | `25cfbe982b73bb2c910d760619341756e66bdcd71e64c990eaebb80084149a3d` |

## Ações e ataques por contexto

- Hunter: lab_corrida, atk_carga_presas
- território: atk_empurrao_focinho

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_carga_presas: salto 0.4056`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/tarruco.json`.
- **Biologia:** `labs/criaturas-v01/biologia/tarruco.json`.
