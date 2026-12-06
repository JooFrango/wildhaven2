# quedravo — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 37 clipes funcionais (38 novos, 0 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `quedravo-lab-v01-lod0.glb` | — | 0 | 2000 | 19 | 38 | 2157480 | `9c0b8f1d39d507d11e3ff12f59ac15a3f241f2a89f033dee0c6b32209ca606a7` |

## Ações e ataques por contexto

- Hunter: atk_mergulho_aereo_garras
- presa: atk_mergulho_aereo_agarrar
- território: lab_exibicao
- outro carnívoro: lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_pousar: salto 0.4079`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/quedravo.json`.
- **Biologia:** `labs/criaturas-v01/biologia/quedravo.json`.
