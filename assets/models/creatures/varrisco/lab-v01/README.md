# varrisco — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 49 clipes funcionais (30 novos, 22 existentes úteis), 3 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `varrisco-lab-v01-lod0.glb` | — | 0 | 3044 | 22 | 85 | 1643680 | `730104fa6b26b22559c73a5e3035fa2fdb07b9490fa5b5a0705b9388512952ae` |

## Ações e ataques por contexto

- Hunter: lab_cauteloso, lab_finta, atk_bote_foice
- presa: lab_cauteloso, atk_bote_garra
- território: lab_rugido, atk_mordida_ritual
- outro carnívoro: lab_corrida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_bote_foice: salto 0.6165`
- `lab_atk_bote_foice_erro: salto 0.7177`
- `lab_atk_mordida_ritual: salto 0.372`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/varrisco.json`.
- **Biologia:** `labs/criaturas-v01/biologia/varrisco.json`.
