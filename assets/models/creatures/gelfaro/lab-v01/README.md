# gelfaro — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 32 clipes funcionais (35 novos, 0 existentes úteis), 3 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `gelfaro-lab-v01-lod0.glb` | — | 0 | 1376 | 17 | 35 | 1984852 | `554dc34df48e73a739f84fffc49e4f026675a1aa372804be270a62f5e16cad28` |

## Ações e ataques por contexto

- Hunter: lab_cauteloso, atk_mordida_investida
- presa: lab_cauteloso, atk_bote_mordida
- território: lab_chamado, lab_exibicao
- outro carnívoro: lab_recuo

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_mordida_investida_erro: salto 0.4379`
- `lab_atk_bote_mordida: salto 0.399`
- `lab_atk_bote_mordida_erro: salto 0.4771`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Rig gerado:** `labs/criaturas-v01/rig-estaticas/rigar.mjs` + `config.json`.
- **Som:** `labs/criaturas-v01/som/especies/gelfaro.json`.
- **Biologia:** `labs/criaturas-v01/biologia/gelfaro.json`.
