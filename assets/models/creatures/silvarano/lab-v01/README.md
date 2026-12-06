# silvarano — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 40 clipes funcionais (25 novos, 15 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `silvarano-temperate-lab-v01-lod0.glb` | temperate | 0 | 13983 | 21 | 53 | 1056372 | `fffb95fea72e924fb2b0f96fdda1d9bae7d8c070812c0cf0395215d67c0e3272` |
| `silvarano-temperate-lab-v01-lod1.glb` | temperate | 1 | 6482 | 21 | 53 | 811184 | `5ca99c8eaae9d52b4f9b0ab947bbb1b44234a0815fdbc83b3de8a2ac0ac021eb` |
| `silvarano-temperate-lab-v01-lod2.glb` | temperate | 2 | 2490 | 21 | 53 | 684220 | `946c522bd32069df4cd8e25b52114faa60c864674c3c2e501af3f5d930f7d430` |
| `silvarano-tropical-lab-v01-lod0.glb` | tropical | 0 | 13983 | 21 | 53 | 1056356 | `b8e4601cc7d8400cc916e876276962ca423cdc28a44b575433b6f3d45ac694fc` |
| `silvarano-tropical-lab-v01-lod1.glb` | tropical | 1 | 6482 | 21 | 53 | 811172 | `d786457eea15ac060e73657524500cd88502cf6dc47b8178867c2e3ed2b6ad42` |
| `silvarano-tropical-lab-v01-lod2.glb` | tropical | 2 | 2490 | 21 | 53 | 684204 | `be35e52a2374f31b19d9a1a6718d2a899f3a536d4e0ea3de6449296b1d466646` |

## Ações e ataques por contexto

- Hunter: sprint, atk_cauda
- território: lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/silvarano.json`.
- **Biologia:** `labs/criaturas-v01/biologia/silvarano.json`.
