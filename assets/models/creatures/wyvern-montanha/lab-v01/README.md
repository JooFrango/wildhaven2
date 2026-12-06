# wyvern_montanha — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 40 clipes funcionais (41 novos, 0 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `wyvern_montanha-lab-v01-lod0.glb` | — | 0 | 3690 | 21 | 41 | 1607500 | `8c94cba7dd5444efbe9206d5af65339f7f920854735934ffae72c2cccd1cd1c1` |

## Ações e ataques por contexto

- Hunter: lab_rugido, atk_mordida_investida, atk_golpe_asa
- presa: atk_mergulho_aereo_mordida
- território: lab_rugido, lab_exibicao
- outro carnívoro: atk_mordida_investida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_mordida_investida_erro: salto 0.3749`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/wyvern_montanha.json`.
- **Biologia:** `labs/criaturas-v01/biologia/wyvern_montanha.json`.
