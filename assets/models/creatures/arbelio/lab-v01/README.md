# arbelio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 29 clipes funcionais (30 novos, 5 existentes úteis), 6 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `arbelio-lab-v01-lod0.glb` | — | 0 | 5012 | 17 | 41 | 1025816 | `5f00ec894e8e4b45e67a7db9585fe437f06c63c556a7531e77872eb0d4089231` |
| `arbelio-lab-v01-lod1.glb` | — | 1 | 3532 | 17 | 41 | 901452 | `4d41735c82b3f33a1591a9c9748c84d6ae7f11ddc6c1154e3e293cfa56364899` |
| `arbelio-lab-v01-lod2.glb` | — | 2 | 2680 | 17 | 41 | 829872 | `db43aa09df9dd6818aca8a116ce7790c07a4c826374703b666c6e000bf0b09e9` |

## Ações e ataques por contexto

- Hunter: lab_congelar, lab_fuga_zigue
- território: atk_empurrao_testa

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_andar: salto 0.3671`
- `lab_curva_esq: salto 0.413`
- `lab_girar_esq: salto 0.3561`
- `lab_girar_dir: salto 0.3561`
- `lab_tropeco: salto 0.4034`
- `lab_fuga_zigue: salto 0.5901`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/arbelio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/arbelio.json`.
