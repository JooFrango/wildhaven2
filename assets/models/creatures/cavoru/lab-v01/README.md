# cavoru — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 37 clipes funcionais (26 novos, 12 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `cavoru-forest-lab-v01-lod0.glb` | forest | 0 | 18472 | 24 | 53 | 1250380 | `4c684231b2fbca7312b482033f5447ad8906d4c32421897dc717b184de079f68` |
| `cavoru-forest-lab-v01-lod1.glb` | forest | 1 | 8978 | 24 | 53 | 962744 | `523f1336e997d7187bcf688a7e53959cd05106eb9d8927d7007ad7d1b90046db` |
| `cavoru-forest-lab-v01-lod2.glb` | forest | 2 | 3487 | 24 | 53 | 792060 | `8d063dd974df7967f423df37ce3fdee8d4c1ede5336a6c3593c6f8ee76ab5447` |
| `cavoru-plains-lab-v01-lod0.glb` | plains | 0 | 16473 | 24 | 53 | 1177792 | `dfa9207d9515a15f7039ac40702c223c088b821bf0d912432087274a6027d92b` |
| `cavoru-plains-lab-v01-lod1.glb` | plains | 1 | 7980 | 24 | 53 | 920164 | `97f178a9392e57d8e05fa98342cbf9a54ce153018a7543b693d8627eef7d62f2` |
| `cavoru-plains-lab-v01-lod2.glb` | plains | 2 | 3185 | 24 | 53 | 774140 | `7a2ea35fc2ba2f393cfe9d2f1e442cd314ff5b60826603d69a76a4f1ed469c1b` |

## Ações e ataques por contexto

- Hunter: lab_corrida, atk_mordida_investida
- território: atk_empurrao_ombro
- outro carnívoro: lab_corrida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_mordida_investida_erro: salto 0.5102`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/cavoru.json`.
- **Biologia:** `labs/criaturas-v01/biologia/cavoru.json`.
