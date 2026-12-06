# fulgaronte — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 34 clipes funcionais (34 novos, 4 existentes úteis), 4 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `fulgaronte-lab-v01-lod0.glb` | — | 0 | 2688 | 36 | 58 | 3684656 | `863aeabcb5e6433fd6c176dc29fff4657e8423268429e8c05a48dada98ea0369` |

## Ações e ataques por contexto

- Hunter: atk_descarga, atk_mordida_investida, atk_cauda
- presa: atk_mordida_investida
- território: lab_rugido, atk_descarga
- outro carnívoro: atk_mordida_investida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_curva_dir: deriva 0.0355`
- `lab_girar_esq: emenda 0.1791`
- `lab_atk_mordida_investida: deriva 0.2155, erro 0.215, penetra 0.094, salto 1.8916`
- `lab_atk_mordida_investida_erro: deriva 0.4623, erro 0.462, salto 1.0239`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/fulgaronte.json`.
- **Biologia:** `labs/criaturas-v01/biologia/fulgaronte.json`.
