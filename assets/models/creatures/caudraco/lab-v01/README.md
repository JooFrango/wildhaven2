# caudraco — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 30 clipes funcionais (29 novos, 6 existentes úteis), 5 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `caudraco-lab-v01-lod0.glb` | — | 0 | 1888 | 26 | 45 | 4536980 | `40e265d9139b6dcc552d8981fd6108c6585edca9c7de3b9c13738bf950addeaf` |

## Ações e ataques por contexto

- Hunter: atk_cauda, lab_abrigar
- território: atk_cauda_ritual
- outro carnívoro: lab_abrigar

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_andar: salto 0.465`
- `lab_curva_esq: salto 0.4995`
- `lab_curva_dir: salto 0.491`
- `lab_girar_esq: salto 0.3796`
- `lab_tropeco: salto 0.4819`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/caudraco.json`.
- **Biologia:** `labs/criaturas-v01/biologia/caudraco.json`.
