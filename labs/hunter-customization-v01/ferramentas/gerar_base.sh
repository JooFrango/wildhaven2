#!/usr/bin/env bash
# Gera a Base Paramétrica V01 do zero a partir do V05 (passos 01..05). Uso: ferramentas/gerar_base.sh <rascunho> [saida]
set -euo pipefail
LAB="$(cd "$(dirname "$0")/.." && pwd)"
R="$1"; OUT="${2:-$LAB/base}"
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
mkdir -p "$R" "$OUT" "$LAB/texturas/corpo"
run() { "$B" -b --factory-startup -P "$LAB/ferramentas/bpy/$1" -- "${@:2}" 2>&1 | grep -E "^BASE|Error|Traceback" || true; }
run base_01_derivar.py "$R/base_01.blend" "$R/base_01.json"
run base_02_uv.py "$R/base_01.blend" "$R/base_02.blend" "$R"
run base_03_textura.py "$R" "$LAB/texturas/corpo/corpo_dados_v01.png" "$R/corpo_previa.png" "$R/base_03.json"
cp "$R/corpo_previa.png" "$LAB/texturas/corpo/corpo_previa_v01.png"; cp "$R/corpo_previa_f.png" "$LAB/texturas/corpo/corpo_previa_f_v01.png"
run base_04_rig_morphs.py "$R/base_02.blend" "$R/base_04.blend" "$R/corpo_previa.png" "$R/base_04.json"
run base_05_exportar.py "$R/base_04.blend" "$OUT" "$OUT/base-parametrica_v01_fonte.blend"
