# cipria — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 25 clipes funcionais (30 novos, 4 existentes úteis), 9 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `cipria-lab-v01-lod0.glb` | — | 0 | 1546 | 22 | 61 | 1411212 | `5db86a41be98a3b3f4e5669ae5deceeefdbc36daab33d29bb1a22a860f549714` |

## Ações e ataques por contexto

- Hunter: lab_fuga_saltos
- território: atk_empurrao_testa

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_andar: salto 0.4534`
- `lab_cauteloso: salto 0.8462`
- `lab_curva_esq: salto 0.453`
- `lab_curva_dir: salto 0.4451`
- `lab_re: deriva 0.2801, erro 0.300, emenda 0.5558, salto 0.6648`
- `lab_girar_esq: deriva 0.2161, erro 0.216, salto 1.0685`
- `lab_girar_dir: deriva 0.2056, erro 0.249, emenda 0.4915, salto 0.6291`
- `lab_tropeco: salto 0.4746`
- `lab_fuga_saltos: salto 1.1351`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/cipria.json`.
- **Biologia:** `labs/criaturas-v01/biologia/cipria.json`.
