# tufrilo — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 30 clipes funcionais (28 novos, 7 existentes úteis), 5 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `tufrilo-lab-v01-lod0.glb` | — | 0 | 8286 | 20 | 53 | 856388 | `e6f9851fbae5113b3e950a5b7b370a3d14acb52e8b45845c45bb9d305b46a5d1` |
| `tufrilo-lab-v01-lod1.glb` | — | 1 | 5191 | 20 | 53 | 761960 | `1fbca95b65646d66793c545eca4c14cb7360cc0f6d8642bf1bbf0127f0d8432c` |
| `tufrilo-lab-v01-lod2.glb` | — | 2 | 1988 | 20 | 53 | 665224 | `a9eaa38649558e04958a3322af784e6b60c21820050971293825d0b735f840f7` |

## Ações e ataques por contexto

- Hunter: lab_corrida, lab_abrigar
- território: atk_boxe

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_andar: salto 0.5056`
- `lab_corrida: salto 0.4011`
- `lab_curva_esq: salto 0.5048`
- `lab_curva_dir: salto 0.4887`
- `lab_tropeco: salto 0.5665`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/tufrilo.json`.
- **Biologia:** `labs/criaturas-v01/biologia/tufrilo.json`.
