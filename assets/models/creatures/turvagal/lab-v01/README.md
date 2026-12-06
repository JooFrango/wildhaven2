# turvagal — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 31 clipes funcionais (29 novos, 5 existentes úteis), 3 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `turvagal-lab-v01-lod0.glb` | — | 0 | 21909 | 17 | 40 | 1359668 | `c826ed42adbc23b5a760226f37d1fe9cb71305bc31aad9896fed85f3e0311d4b` |
| `turvagal-lab-v01-lod1.glb` | — | 1 | 9041 | 17 | 40 | 965104 | `4e926b000c86bb9174473d7522ecfa715f9db83cd6ac5eabef54fb5e44675415` |
| `turvagal-lab-v01-lod2.glb` | — | 2 | 5169 | 17 | 40 | 843164 | `ba2028c4a074ce02bbacc51126608026532e4bdfa85cf06bd054c5f7544d547e` |

## Ações e ataques por contexto

- Hunter: threat, atk_carga_massa
- território: threat, atk_empurrao_testa
- outro carnívoro: atk_carga_massa

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_corrida: salto 0.5033`
- `lab_atk_carga_massa: salto 0.569`
- `lab_atk_carga_massa_erro: salto 0.5495`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/turvagal.json`.
- **Biologia:** `labs/criaturas-v01/biologia/turvagal.json`.
