# velufim — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 43 clipes funcionais (26 novos, 19 existentes úteis), 2 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `velufim-lab-v01-lod0.glb` | — | 0 | 1356 | 21 | 58 | 1299540 | `4bc5356bc60b9ea26053bb5d94d3dea2ccfeca2b33181928c4155803f07f4c11` |

## Ações e ataques por contexto

- Hunter: lab_decolar
- território: lab_fuga_zigue

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_tropeco: salto 0.4933`
- `lab_fuga_zigue: salto 0.7721`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/velufim.json`.
- **Biologia:** `labs/criaturas-v01/biologia/velufim.json`.
