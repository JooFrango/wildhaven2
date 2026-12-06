# torvalho — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 37 clipes funcionais (24 novos, 14 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `torvalho-lab-v01-lod0.glb` | — | 0 | 24968 | 23 | 51 | 1433828 | `eddbfccf2e523d887764a8d18b396d09b67d1c6170f97eadec2cd73e1dcb39b5` |
| `torvalho-lab-v01-lod1.glb` | — | 1 | 11977 | 23 | 51 | 1035616 | `944c8ebb0340276e65278545005f58bf7fe99d81ee7a23a020c0d4f904f3e0cc` |
| `torvalho-lab-v01-lod2.glb` | — | 2 | 4977 | 23 | 51 | 817412 | `38cb3e370f4bb2b26a23164a497339b4f189d48a5a72ea97139232f3d572790f` |

## Ações e ataques por contexto

- Hunter: lab_raspar, atk_carga_chifres
- território: atk_empurrao_chifre
- outro carnívoro: atk_carga_chifres

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_carga_chifres: salto 0.5005`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/torvalho.json`.
- **Biologia:** `labs/criaturas-v01/biologia/torvalho.json`.
