# casquim — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 30 clipes funcionais (32 novos, 0 existentes úteis), 2 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `casquim-lab-v01-lod0.glb` | — | 0 | 2966 | 19 | 32 | 2487280 | `0b04ef0e3c9db784e7717607bd0bb32f6d5c97a869dff633a75625633ae00855` |

## Ações e ataques por contexto

- Hunter: lab_chamado, lab_abrigar
- território: atk_empurrao_bracos

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_sacudir: salto 0.5356`
- `lab_abrigar: salto 0.3977`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/casquim.json`.
- **Biologia:** `labs/criaturas-v01/biologia/casquim.json`.
