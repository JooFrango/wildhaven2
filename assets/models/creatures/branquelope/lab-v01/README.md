# branquelope — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 31 clipes funcionais (32 novos, 0 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `branquelope-lab-v01-lod0.glb` | — | 0 | 1332 | 18 | 32 | 2159492 | `d84e2468e802b8fecee822b07cc3ee23f3339d5261c1d731468e5a9dc7642586` |

## Ações e ataques por contexto

- Hunter: lab_fuga_saltos
- território: atk_duelo_chifres

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_fuga_saltos: salto 0.564`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/branquelope.json`.
- **Biologia:** `labs/criaturas-v01/biologia/branquelope.json`.
