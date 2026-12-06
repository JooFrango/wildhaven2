# cascarrumo — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 20 clipes funcionais (30 novos, 4 existentes úteis), 14 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `cascarrumo-lab-v01-lod0.glb` | — | 0 | 6476 | 37 | 37 | 1659192 | `0eb5a35668e4f6db2080b3367287b20e53ece73af8c38c25f36e2f85b5896170` |
| `cascarrumo-lab-v01-lod1.glb` | — | 1 | 3170 | 37 | 37 | 1586484 | `d17610965210d9120aefb2fa8454794eca2c92082e9263cff123bd322651890e` |
| `cascarrumo-lab-v01-lod2.glb` | — | 2 | 1296 | 37 | 37 | 1543420 | `a1eb695a3c9762626ac51733396a658aab0eff4c391dd3f476341ce4ff7bad0f` |

## Ações e ataques por contexto

- Hunter: lab_abrigar

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_curva_esq: deriva 0.3041, erro 0.255`
- `lab_curva_dir: deriva 0.2954, erro 0.242`
- `lab_arrancar: deriva 0.0939`
- `lab_girar_esq: deriva 0.2347`
- `lab_girar_dir: deriva 0.234`
- `lab_deitar: erro 0.180`
- `lab_descanso: erro 0.181`
- `lab_levantar: erro 0.193`
- `lab_comer: deriva 0.1026`
- `lab_beber: deriva 0.1652, erro 0.165`
- `lab_sacudir: deriva 0.1389`
- `lab_tropeco: deriva 0.2866, erro 0.340`
- `lab_golpe_frente: deriva 0.1627, erro 0.163`
- `lab_golpe_lado: deriva 0.1952, erro 0.317`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/cascarrumo.json`.
- **Biologia:** `labs/criaturas-v01/biologia/cascarrumo.json`.
