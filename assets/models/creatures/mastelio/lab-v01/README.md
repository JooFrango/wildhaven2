# mastelio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 36 clipes funcionais (29 novos, 8 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `mastelio-lab-v01-lod0.glb` | — | 0 | 1554 | 19 | 41 | 775396 | `683d2b0d1df89fdf318459fa7d396f215ccbabb0eadd7d02f77462f91f967900` |
| `mastelio-lab-v01-lod1.glb` | — | 1 | 1086 | 19 | 41 | 759872 | `1a7ecc90755f441507a6a910c1c3304279f862d762f931cb4bd4c2849a195642` |
| `mastelio-lab-v01-lod2.glb` | — | 2 | 806 | 19 | 41 | 756776 | `1badb28024e71145fd3b142ae4fdb53caea446619a88b9c5bf5cb5bad66aeafb` |

## Ações e ataques por contexto

- Hunter: lab_ameaca, atk_carga_tromba
- território: atk_empurrao_testa
- outro carnívoro: atk_carga_tromba

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_carga_tromba: salto 0.6051`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/mastelio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/mastelio.json`.
