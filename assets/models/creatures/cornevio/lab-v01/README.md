# cornevio — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 31 clipes funcionais (27 novos, 5 existentes úteis), 1 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `cornevio-lab-v01-lod0.glb` | — | 0 | 1536 | 26 | 43 | 4468996 | `118e7919ea7e6aa1e890732fef0b9f0ca615610bacde3924220f8c9534ddf574` |

## Ações e ataques por contexto

- Hunter: lab_inflar, lab_exibicao, lab_corrida
- território: lab_exibicao

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_girar_esq: deriva 0.1906, erro 0.191, salto 0.5405`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/cornevio.json`.
- **Biologia:** `labs/criaturas-v01/biologia/cornevio.json`.
