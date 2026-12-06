# rambrel — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 35 clipes funcionais (29 novos, 6 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `rambrel-lab-v01-lod0.glb` | — | 0 | 22426 | 17 | 40 | 1407552 | `59bc3e40b10b53641885cda436b9a9cf339c52ba51f31c56fca8d3561b889912` |
| `rambrel-lab-v01-lod1.glb` | — | 1 | 10143 | 17 | 40 | 1040904 | `4a9ad089d49061c9196878b194307b734989a8086bcf66d8e4a30e8f960eb5be` |
| `rambrel-lab-v01-lod2.glb` | — | 2 | 7410 | 17 | 40 | 955268 | `31a6d38d7e1a379a1b500f7bfd557dc8c68b954f9234ad8960eddb4e593744f0` |

## Ações e ataques por contexto

- Hunter: lab_fuga_saltos
- território: atk_duelo_chifres

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/rambrel.json`.
- **Biologia:** `labs/criaturas-v01/biologia/rambrel.json`.
