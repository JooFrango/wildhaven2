# cromatil — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 33 clipes funcionais (29 novos, 5 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `cromatil-lab-v01-lod0.glb` | — | 0 | 7283 | 17 | 40 | 797984 | `ffb22171c42b4b0fc3ebbe13fcf2be70ba3f548c71550ea0bba96a788bade7f0` |
| `cromatil-lab-v01-lod1.glb` | — | 1 | 3780 | 17 | 40 | 699540 | `c06e8dc9876779714cc808c70c7353f2e21b11c9a2e571d898faaaf264602de0` |
| `cromatil-lab-v01-lod2.glb` | — | 2 | 2632 | 17 | 40 | 662336 | `1309e73777929b7bd9c5eec352a8d59ee29db2d7a6decfb95aac6149a96f8c4a` |

## Ações e ataques por contexto

- Hunter: lab_congelar, lab_corrida
- território: lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_corrida: salto 0.4147`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/cromatil.json`.
- **Biologia:** `labs/criaturas-v01/biologia/cromatil.json`.
