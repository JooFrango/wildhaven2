# dodarro — laboratório de criaturas v01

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
| `dodarro-lab-v01-lod0.glb` | — | 0 | 3955 | 18 | 35 | 1603448 | `b7245242fbba581ae8546adf3cfe9e52f7d400100ac79e4d5de9f94c8e4e2201` |

## Ações e ataques por contexto

- Hunter: lab_exibicao, atk_bicada, lab_corrida
- território: atk_empurrao_peito
- outro carnívoro: lab_recuo

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/dodarro.json`.
- **Biologia:** `labs/criaturas-v01/biologia/dodarro.json`.
