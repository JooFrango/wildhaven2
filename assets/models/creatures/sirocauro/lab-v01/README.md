# sirocauro — laboratório de criaturas v01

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
| `sirocauro-lab-v01-lod0.glb` | — | 0 | 3510 | 20 | 36 | 1655140 | `cb1ee8048d72b0e1cd1c3d18f43e10d475f1d1e8865c768b2338dc1d441b1846` |

## Ações e ataques por contexto

- Hunter: atk_mordida_investida
- presa: lab_corrida, atk_mordida
- território: lab_rugido, atk_duelo_cabeca
- outro carnívoro: lab_ameaca, atk_mordida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/sirocauro.json`.
- **Biologia:** `labs/criaturas-v01/biologia/sirocauro.json`.
