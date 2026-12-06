# escarvao — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | aprovada: 39 clipes funcionais (33 novos, 6 existentes úteis), 0 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `escarvao-cobre-lab-v01-lod0.glb` | cobre | 0 | 3487 | 51 | 51 | 3181812 | `f02c836dad591c2796fc6145a76a24d1ae1881ba8d39a2f5d1c094650c60a6c1` |
| `escarvao-oliva-lab-v01-lod0.glb` | oliva | 0 | 3487 | 51 | 51 | 3181508 | `9236ec9adabf21efbb80b7ed686e2526627aceb6f0bf77e51f1f8554eaafe3bb` |
| `escarvao-rubro-lab-v01-lod0.glb` | rubro | 0 | 3487 | 51 | 51 | 3177656 | `9caaabfeb0fceabea63d52026049bf94b70a198a95c2b1c4e6c0ca895c595cf9` |

## Ações e ataques por contexto

- Hunter: threat_display, atk_ferrao
- presa: atk_pinca_emboscada
- território: atk_duelo_pincas
- outro carnívoro: lab_corrida, lab_abrigar

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.


## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/escarvao.json`.
- **Biologia:** `labs/criaturas-v01/biologia/escarvao.json`.
