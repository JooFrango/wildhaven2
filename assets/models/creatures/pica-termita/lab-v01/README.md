# pica_termita — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 41 clipes funcionais (28 novos, 13 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `pica_termita-lab-v01-lod0.glb` | — | 0 | 7953 | 16 | 46 | 1509452 | `1d8ccc740169a54adc1f8d529096c6bd8d5978386112bdae24e73a831dfa3871` |
| `pica_termita-lab-v01-lod1.glb` | — | 1 | 3964 | 16 | 46 | 1420968 | `1cda08d57433bf1852d48804df6d110803398ae87ca22ecdecbe69be7e7b67dc` |
| `pica_termita-lab-v01-lod2.glb` | — | 2 | 1567 | 16 | 46 | 1369652 | `04ca94dc2048887328dd41d52de766eeedcb6198bbad3f0e1cbd5dfe25040f83` |

## Ações e ataques por contexto

- Hunter: lab_decolar
- território: lab_tamborilar, lab_decolar

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/pica_termita.json`.
- **Biologia:** `labs/criaturas-v01/biologia/pica_termita.json`.
