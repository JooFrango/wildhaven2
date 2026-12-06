# dunebrio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 25 clipes funcionais (30 novos, 2 existentes úteis), 7 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `dunebrio-lab-v01-lod0.glb` | — | 0 | 2988 | 11 | 37 | 554228 | `207d282e629ebfcca1d18d36dd616c20344c72d3870f4598289b21e7a62d0ce5` |
| `dunebrio-lab-v01-lod1.glb` | — | 1 | 1480 | 11 | 37 | 521016 | `8a91ae43584c6a04088a1e7dddeada5c4c1378f241fe9bf681626135cc8e5651` |
| `dunebrio-lab-v01-lod2.glb` | — | 2 | 580 | 11 | 37 | 499552 | `ea9b5e81410397e1243ba027be7fdef480a4b2e85a6ef16acfb1ecf07b3de89f` |

## Ações e ataques por contexto

- Hunter: lab_abrigar

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_curva_esq: deriva 0.1326`
- `lab_curva_dir: deriva 0.135`
- `lab_girar_esq: deriva 0.1652`
- `lab_girar_dir: deriva 0.1652`
- `lab_beber: deriva 0.0836`
- `lab_sacudir: deriva 0.0933`
- `lab_golpe_lado: deriva 0.1209, erro 0.265`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/dunebrio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/dunebrio.json`.
