# cervalume — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 33 clipes funcionais (27 novos, 7 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `cervalume-lab-v01-lod0.glb` | — | 0 | 1492 | 23 | 41 | 604316 | `9e940c301a5a4b2ab4fcb732f5b8de5eab34530d3407e408fa7c7c043ea79077` |
| `cervalume-lab-v01-lod1.glb` | — | 1 | 896 | 23 | 41 | 579480 | `192cfcbd8d116be1fbe5293cec3ddd2fc18d50ac1a8d46288fd592049680f837` |
| `cervalume-lab-v01-lod2.glb` | — | 2 | 447 | 23 | 41 | 558264 | `ea0e8c07b886bd624b0e04a5ea615fc8847c958d27fce4720222f0273d62a811` |

## Ações e ataques por contexto

- Hunter: lab_fuga_saltos
- território: atk_duelo_galhada

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_fuga_saltos: salto 0.5851`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/cervalume.json`.
- **Biologia:** `labs/criaturas-v01/biologia/cervalume.json`.
