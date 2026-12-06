# garruva — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 40 clipes funcionais (32 novos, 8 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `garruva-lab-v01-lod0.glb` | — | 0 | 2167 | 17 | 45 | 858944 | `213d1e0a2207e908615a8f825a42082cf39c63e0c275be6ae74079856fe446c0` |
| `garruva-lab-v01-lod1.glb` | — | 1 | 1475 | 17 | 45 | 836460 | `8ddb1dc76c626bb4f83fc6e49b4b16b4782362be458401d64b1c32969d08b32a` |
| `garruva-lab-v01-lod2.glb` | — | 2 | 847 | 17 | 45 | 828152 | `9758261eb661a7cd76d5b7142f84acff3aba5035acfcbe89e55c2ac7333acf3c` |

## Ações e ataques por contexto

- Hunter: lab_rugido, atk_cauda, lab_recuo
- presa: atk_mordida
- território: lab_rugido, atk_mordida_investida
- outro carnívoro: threat, atk_mordida

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/garruva.json`.
- **Biologia:** `labs/criaturas-v01/biologia/garruva.json`.
