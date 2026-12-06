# brejaveo — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 35 clipes funcionais (35 novos, 0 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `brejaveo-lab-v01-lod0.glb` | — | 0 | 5164 | 20 | 35 | 1392208 | `c9bdb4c3e48bd611165ef965fc929c2ce537c08a2b24733bce9acc04134846a7` |

## Ações e ataques por contexto

- Hunter: lab_salto_fuga
- presa: atk_lingua
- território: lab_inflar, atk_empurrao_asas
- outro carnívoro: lab_salto_fuga

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/brejaveo.json`.
- **Biologia:** `labs/criaturas-v01/biologia/brejaveo.json`.
