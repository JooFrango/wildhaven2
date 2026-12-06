# nharuk — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 35 clipes funcionais (30 novos, 11 existentes úteis), 6 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `nharuk-temperate-plains-lab-v01-lod0.glb` | temperate-plains | 0 | 15966 | 24 | 57 | 1209204 | `da2abc09cd614452e94157894b72417e20f8d673ec4f13f8dd3756b0b266082d` |
| `nharuk-temperate-plains-lab-v01-lod1.glb` | temperate-plains | 1 | 7983 | 24 | 57 | 969780 | `15561188a7f9fd7566c60a3261085446ba91d659ddae4f148b70b6496bf4d7d6` |
| `nharuk-temperate-plains-lab-v01-lod2.glb` | temperate-plains | 2 | 3186 | 24 | 57 | 821344 | `0b9bdef469a30170c1f325e8a31ec738f8dbccfe467c031f21eb2c3a85d227a7` |
| `nharuk-tropical-lab-v01-lod0.glb` | tropical | 0 | 15966 | 24 | 57 | 1209620 | `bc8409741ad6b64d9c92e9352260f34e67a1e5a65aa61ffc08e78535ffd4cf43` |
| `nharuk-tropical-lab-v01-lod1.glb` | tropical | 1 | 7984 | 24 | 57 | 970236 | `178004c8155e53500e78185ad774689f816ff5b4f07ffbc88cf40c4151029b7c` |
| `nharuk-tropical-lab-v01-lod2.glb` | tropical | 2 | 3183 | 24 | 57 | 821596 | `9abb4b5c1e923673dc7d872ee19778d376326b5136d4850e43e3aa2d0b740e4f` |

## Ações e ataques por contexto

- Hunter: lab_cauteloso, growl, atk_bote_garra
- presa: lab_cauteloso, atk_bote_mordida
- território: lab_rugido, lab_exibicao
- outro carnívoro: growl, atk_garra

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_atk_bote_garra: salto 0.3836`
- `lab_atk_bote_garra_erro: salto 0.3682`
- `lab_atk_bote_mordida: salto 0.4906`
- `lab_atk_bote_mordida_erro: salto 0.5276`
- `lab_atk_garra: salto 0.4303`
- `lab_atk_garra_erro: salto 0.4211`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/nharuk.json`.
- **Biologia:** `labs/criaturas-v01/biologia/nharuk.json`.
