#!/usr/bin/env bash
# Regera as imagens de docs/planejamento/arsenal-hunters/img a partir dos GLBs reais do repositório.
# Requisitos: Node 18+, Python 3 + Pillow, Chromium com o pacote "playwright" acessível ao Node, git.
# Uso (na raiz do repositório): bash docs/planejamento/arsenal-hunters/fonte/gerar.sh [pasta-de-trabalho]
set -euo pipefail
RAIZ="$(git rev-parse --show-toplevel)"
FONTE="$RAIZ/docs/planejamento/arsenal-hunters/fonte"
TRAB="${1:-$(mktemp -d)}"
mkdir -p "$TRAB/assets" "$TRAB/out"
cp "$FONTE"/{armas.js,arsenal.html,shot.cjs,compose.py,package.json} "$TRAB/"
# Hunter: o mesmo GLB que o servidor V04.2 entrega em /glb/hunter.glb (sha256 9c94bcdb…5e09)
cp "$RAIZ/labs/hunters/assets/hunter-pve-v01/hunter_pve_v01.glb" "$TRAB/assets/"
# Carroça: GLB usado pelo cliente V04.2 (sha256 5c50bd81…7198); está nas branches do Build Real, não na main
REF="${CARROCA_REF:-origin/feat/build-real-v04-2-segunda-varredura}"
git -C "$RAIZ" show "$REF:game/build-real-v02/assets/models/carroca/carroca_v02.glb" > "$TRAB/assets/carroca_v02.glb"
cd "$TRAB" && npm install --silent
for a in espadao katana espada_escudo arco besta canhao; do
  node shot.cjs "arsenal.html?arma=$a&cena=perfil&w=1800&h=840" "out/perfil-$a.png" 1800 840 | grep '^{' > "out/perfil-$a.json"
  node shot.cjs "arsenal.html?arma=$a&cena=poses&w=2300&h=760" "out/poses-$a.png" 2300 760 > /dev/null
done
for d in 22 50; do node shot.cjs "arsenal.html?cena=camera&d=$d&w=1920&h=1080" "out/camera-$d.png" 1920 1080 > /dev/null; done
node shot.cjs "arsenal.html?cena=silhuetas&w=2100&h=900" out/silhuetas.png 2100 900 > /dev/null
python3 compose.py "$RAIZ" "$RAIZ/docs/planejamento/arsenal-hunters/img"
echo "Imagens regeneradas em docs/planejamento/arsenal-hunters/img (trabalho: $TRAB)"
