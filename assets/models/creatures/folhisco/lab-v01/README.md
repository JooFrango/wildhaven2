# folhisco — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 30 clipes funcionais (27 novos, 8 existentes úteis), 5 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `folhisco-lab-v01-lod0.glb` | — | 0 | 12486 | 11 | 42 | 690688 | `33a947f274175ae8c311c21d4cd6b128db29f44199f4ac233fd5a09e63791cdc` |
| `folhisco-lab-v01-lod1.glb` | — | 1 | 5486 | 11 | 42 | 473660 | `2e50d3ba273ed80fca51aedc893e221c2751fbe7305bee6e3a948fce2d797f41` |
| `folhisco-lab-v01-lod2.glb` | — | 2 | 2194 | 11 | 42 | 372664 | `826337f91ece5d1839d01dc2d1fe011de95ec234c4a2ef4cdc38a2d48fdd65d9` |

## Ações e ataques por contexto

- Hunter: lab_congelar, lab_farejar, alarm_call, run
- território: lab_fuga_zigue

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_andar: salto 0.4222`
- `lab_curva_esq: salto 0.432`
- `lab_curva_dir: salto 0.3979`
- `lab_tropeco: salto 0.4747`
- `lab_fuga_zigue: salto 0.7144`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/folhisco.json`.
- **Biologia:** `labs/criaturas-v01/biologia/folhisco.json`.
