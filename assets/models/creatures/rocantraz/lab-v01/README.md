# rocantraz — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 40 clipes funcionais (35 novos, 5 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `rocantraz-desert-lab-v01-lod0.glb` | desert | 0 | 41961 | 33 | 47 | 3269284 | `96e0542e334405e66bdaf6f1253a3e066d30b9be65a884323048c7d7166b191e` |
| `rocantraz-desert-lab-v01-lod1.glb` | desert | 1 | 17927 | 33 | 47 | 2798828 | `6255abb06949a2149892dacb5ec5c15ec1a91e2d561829a08f3c229df407ff71` |
| `rocantraz-desert-lab-v01-lod2.glb` | desert | 2 | 6914 | 33 | 47 | 2583164 | `55c704d09d9242a24af1317b494bcac4647a5b002784f00e68d4a8b9d520bcba` |
| `rocantraz-forest-lab-v01-lod0.glb` | forest | 0 | 41923 | 33 | 47 | 3275584 | `04b454430b1aa75d6ef6141763276a7c015bf6d4357e758c5de0f225403a8ce8` |
| `rocantraz-forest-lab-v01-lod1.glb` | forest | 1 | 17945 | 33 | 47 | 2805400 | `53bb3014f8ed182fc50693ac80fd9cefc1e05c347491ffc72709c975b3ee73b3` |
| `rocantraz-forest-lab-v01-lod2.glb` | forest | 2 | 6916 | 33 | 47 | 2589204 | `34f3bfc98341a3ba28169a4a0922242de8c9fda936551f41a4eb067737527d5f` |

## Ações e ataques por contexto

- Hunter: lab_rugido, atk_carga_cabeca, atk_garra
- presa: atk_mordida_investida
- território: lab_rugido, atk_mordida_ritual
- outro carnívoro: atk_garra

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/rocantraz.json`.
- **Biologia:** `labs/criaturas-v01/biologia/rocantraz.json`.
