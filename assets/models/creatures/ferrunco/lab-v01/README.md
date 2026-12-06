# ferrunco — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 35 clipes funcionais (28 novos, 7 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `ferrunco-lab-v01-lod0.glb` | — | 0 | 8952 | 19 | 44 | 1904368 | `38927fb1d5c0e28627cd3f23d5f5af201b2e67c32dc1e032f37ebe0de128a730` |
| `ferrunco-lab-v01-lod1.glb` | — | 1 | 4456 | 19 | 44 | 1790284 | `17139f5883f7164529c89aa146e6293964944453d5c7e9bc08fe53c9d31bd5fe` |
| `ferrunco-lab-v01-lod2.glb` | — | 2 | 1753 | 19 | 44 | 1730236 | `083928f55abbc69ce967048d40fd6fa14668ff41ca4a71758352fe7de010adb5` |

## Ações e ataques por contexto

- Hunter: lab_erguer, atk_garra
- território: lab_erguer
- outro carnívoro: lab_erguer, atk_garra

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/ferrunco.json`.
- **Biologia:** `labs/criaturas-v01/biologia/ferrunco.json`.
