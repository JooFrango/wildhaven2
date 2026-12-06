# lobrapedra — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 34 clipes funcionais (30 novos, 6 existentes úteis), 2 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `lobrapedra-lab-v01-lod0.glb` | — | 0 | 1246 | 22 | 46 | 733224 | `d8af3cfabb2207ab6a01bc67a04719ff2e0c3e0d275782e6f43c077568894929` |
| `lobrapedra-lab-v01-lod1.glb` | — | 1 | 746 | 22 | 46 | 705708 | `daf55bdb4cb78e303583dc874b39a6c235a51528cdecd5d835c5655d4f667def` |
| `lobrapedra-lab-v01-lod2.glb` | — | 2 | 373 | 22 | 46 | 687020 | `b8a106ca88d0604e03e0e92f5729b375dfbcffeac5bce0e7380d7b546e464844` |

## Ações e ataques por contexto

- Hunter: lab_curva_esq, atk_mordida
- presa: lab_corrida, atk_mordida_investida
- território: lab_rugido, lab_exibicao
- outro carnívoro: growl

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_mordida_investida: salto 0.4101`
- `lab_atk_mordida_investida_erro: salto 2.5162`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/lobrapedra.json`.
- **Biologia:** `labs/criaturas-v01/biologia/lobrapedra.json`.
