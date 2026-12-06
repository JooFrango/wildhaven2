# tumbira — laboratório de criaturas v01

GLBs gerados por `labs/criaturas-v01/ferramentas/sintetizar.mjs`. Os clipes originais vêm **copiados** dos arquivos-base (`base` no manifesto) e os novos `lab_*` são **acrescentados**. Os assets aprovados não foram alterados.

| estado | |
|---|---|
| validação técnica | com ressalvas: 26 clipes funcionais (23 novos, 24 existentes úteis), 21 clipe(s) com falha marcados |
| aprovação artística | pendente |
| publicação | ver o PR do laboratório (SHA remoto conferido no relatório) |
| integração ao jogo | não integrado |

## Arquivos

| arquivo | pele | LOD | triângulos | ossos | clipes | bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| `tumbira-lab-v01-lod0.glb` | — | 0 | 1308 | 22 | 55 | 1331468 | `3dee97aa2eb34cb22bf481fd277d4122f65ce301e9b60e52090895b52b736ab5` |

## Ações e ataques por contexto

- Hunter: flee, atk_carga_focinho
- território: atk_empurrao_focinho

Cada ataque (`lab_atk_*`) tem a versão `_erro`. As fases (sinal, antecipação, janela, contato, recuperação) ficam em `extras.lab.fases` de cada animação.

## Clipes com falha (no GLB, marcados em `extras.lab.problemas`)

- `lab_andar: erro 0.103`
- `lab_cauteloso: erro 0.092`
- `lab_trote: erro 0.096`
- `lab_arrancar: erro 0.108`
- `lab_parar: deriva 0.0332, erro 0.096`
- `lab_re: erro 0.087`
- `lab_girar_esq: erro 0.125`
- `lab_girar_dir: erro 0.133`
- `lab_deitar: deriva 0.0393, erro 0.101`
- `lab_descanso: erro 0.083`
- `lab_levantar: deriva 0.0399, erro 0.101`
- `lab_ameaca: deriva 0.0648, erro 0.154`
- `lab_raspar: erro 0.148, salto 0.4506`
- `lab_sacudir: deriva 0.068, erro 0.158`
- `lab_tropeco: deriva 0.0693, erro 0.149`
- `lab_golpe_lado: deriva 0.046, erro 0.116`
- `lab_morte: erro 0.106, penetra 0.118`
- `lab_atk_carga_focinho: deriva 0.0929, erro 0.095, salto 0.7135`
- `lab_atk_carga_focinho_erro: deriva 0.159, erro 0.225`
- `lab_atk_empurrao_focinho: deriva 0.1925, erro 0.279`
- `lab_atk_empurrao_focinho_erro: deriva 0.2797, erro 0.361`

## Fontes editáveis

- **Gerador:** `labs/criaturas-v01/movimento/` e `labs/criaturas-v01/ferramentas/sintetizar.mjs`.
- **Som:** `labs/criaturas-v01/som/especies/tumbira.json`.
- **Biologia:** `labs/criaturas-v01/biologia/tumbira.json`.
