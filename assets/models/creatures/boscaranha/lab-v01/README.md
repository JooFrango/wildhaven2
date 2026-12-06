# boscaranha — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 35 clipes funcionais (32 novos, 7 existentes úteis), 4 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `boscaranha-lab-v01-lod0.glb` | — | 0 | 13482 | 33 | 54 | 1476700 | `ffd328cc223f9404f4e8a974270f722bd84e2691ec09bc1d14aaf2e14223fba6` |
| `boscaranha-lab-v01-lod1.glb` | — | 1 | 6778 | 33 | 54 | 1274996 | `0bec69a46b5206c8382d9ba09d16638410df5358e629ff44a2f24a881bacde8e` |
| `boscaranha-lab-v01-lod2.glb` | — | 2 | 2685 | 33 | 54 | 1147252 | `63d5505b040b85f6c0068699ecea15f988a86edc81ea65af7fdd85350aae2d7a` |

## Ações e ataques por contexto

- Hunter: lab_recuo, lab_erguer, atk_mordida
- presa: atk_bote_mordida
- território: lab_erguer, lab_recuo
- outro carnívoro: lab_recuo

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_tropeco: deriva 0.0309`
- `lab_golpe_lado: deriva 0.0678, erro 0.068`
- `lab_atk_mordida_erro: deriva 0.0735, erro 0.079`
- `lab_atk_bote_mordida_erro: deriva 0.1159, erro 0.116`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/boscaranha.json`.
- **Biologia:** `labs/criaturas-v01/biologia/boscaranha.json`.
