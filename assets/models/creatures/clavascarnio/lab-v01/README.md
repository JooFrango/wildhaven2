# clavascarnio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 36 clipes funcionais (36 novos, 0 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `clavascarnio-lab-v01-lod0.glb` | — | 0 | 6152 | 37 | 36 | 3677632 | `c61176d999865638cd8c37868c46c08ea0bbbf5b322f83f0912bc35694ddd619` |

## Ações e ataques por contexto

- Hunter: lab_abrigar, atk_pinca
- presa: atk_pinca_emboscada
- território: atk_duelo_pincas
- outro carnívoro: lab_ameaca, atk_pinca

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/clavascarnio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/clavascarnio.json`.
