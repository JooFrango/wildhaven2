# talvero — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 29 clipes funcionais (30 novos, 3 existentes úteis), 4 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `talvero-lab-v01-lod0.glb` | — | 0 | 25247 | 17 | 40 | 1343336 | `69effc552f8491601b11873395f5ce3d181655b68cc9e7038e047ef760bb78b1` |
| `talvero-lab-v01-lod1.glb` | — | 1 | 9929 | 17 | 40 | 967804 | `737773e34192ab25ab3608ec0929ea01f2d847413145344e4c2d21602be26fdf` |
| `talvero-lab-v01-lod2.glb` | — | 2 | 5571 | 17 | 40 | 852428 | `097a405ceaad9d3d42f8d739633983a60e3e85b8684656aa56e541b695f0e344` |

## Ações e ataques por contexto

- Hunter: lab_corrida, atk_coice
- território: atk_coice_ritual

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_coice: salto 0.7197`
- `lab_atk_coice_erro: salto 1.4553`
- `lab_atk_coice_ritual: salto 0.7282`
- `lab_atk_coice_ritual_erro: salto 1.4539`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/talvero.json`.
- **Biologia:** `labs/criaturas-v01/biologia/talvero.json`.
