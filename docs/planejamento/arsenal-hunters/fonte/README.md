# Fontes dos esboços do arsenal

Gerador das imagens em [`../img/`](../img/). Produz **esboços conceituais**: armas de geometria facetada procedural, renderizadas sobre os GLBs reais do Hunter e da carroça. **Não gera GLB de arma** nem modelo de produção.

## Arquivos

| Arquivo | Função |
|---|---|
| `armas.js` | Construtores das seis armas em three.js: `espadao()`, `katana()`, `espadaTorvardo()`, `escudoTorvardo()`, `arco()`, `flecha()`, `aljava()`, `besta()`, `canhao()`. Todas usam o referencial da espada PvP12: empunhadura na origem, ponta em +Z, largura em X e espessura em Y. Cada material tem nome e cor, que viram a paleta das pranchas. |
| `arsenal.html` | Cenas de render: `perfil` (régua ortográfica a 540 px/m e vista 3/4), `poses` (em uso, guardada, agachado e sentado na carroça), `camera` (câmera do cliente V04.2 a 22 m ou 50 m) e `silhuetas`. Parâmetros por query: `arma`, `cena`, `w`, `h`, `d`. |
| `shot.cjs` | Abre a página num servidor local com Playwright e Chromium (WebGL por SwiftShader) e salva o PNG. A cena `perfil` também imprime as medidas em JSON. |
| `compose.py` | Monta as pranchas das fichas, a escala comum, a leitura na câmera e as silhuetas, com Pillow, usando os recortes dos renders reais das criaturas. |
| `gerar.sh` | Faz tudo: copia os GLBs, instala o three.js, renderiza e compõe. |
| `package.json` | Fixa `three` 0.170.0. |

## Como regenerar

Na raiz do repositório:

```bash
bash docs/planejamento/arsenal-hunters/fonte/gerar.sh [pasta-de-trabalho]
```

O script grava as imagens diretamente em `docs/planejamento/arsenal-hunters/img/`. Leva cerca de 20 s.

Requisitos:
- Node 18 ou superior, com o pacote `playwright` e um Chromium acessíveis;
- Python 3 com Pillow e as fontes DejaVu (`/usr/share/fonts/truetype/dejavu/`);
- git, para ler a carroça de uma branch.

GLBs usados (não são copiados para esta pasta):
- Hunter: `labs/hunters/assets/hunter-pve-v01/hunter_pve_v01.glb`, o mesmo arquivo que o servidor V04.2 entrega em `/glb/hunter.glb`.
- Carroça: `game/build-real-v02/assets/models/carroca/carroca_v02.glb`, que existe nas branches do Build Real e não na `main`. A branch é lida de `CARROCA_REF`, com padrão `origin/feat/build-real-v04-2-segunda-varredura`.

## Reprodutibilidade

Duas execuções seguidas no mesmo ambiente geraram imagens idênticas byte a byte na maioria dos casos. Algumas pranchas podem variar alguns bytes entre execuções, sem diferença visível, por causa da rasterização por software e da quantização de cores.

## Limites dos esboços

- Geometria, proporções e cores são **propostas para aprovação artística**, não medidas de produção.
- O posicionamento das mãos usa IK de dois ossos do próprio esboço, só para conferir encaixe e conflitos. Não é animação.
- As posições guardadas foram presas a ossos (`Spine02`, `Hips`) porque os sockets `Sheath_Back`, `Sheath_Hip_L` e `Shield_ForeArm_L` não existem no GLB do jogo.
