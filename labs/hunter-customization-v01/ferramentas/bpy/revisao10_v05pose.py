"""Agente 10: controle — V05 original no mesmo clipe/quadro, para separar pose do clipe de defeito das roupas."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, wh
saida, clipe, quadro = wh.args()
wh.limpar(); ob = wh.importar(wh.V05)
arm = [o for o in ob if o.type == 'ARMATURE'][0]
ad = arm.animation_data_create(); ad.action = bpy.data.actions[clipe]
if hasattr(ad, 'action_slot') and ad.action.slots: ad.action_slot = ad.action.slots[0]
for o in ob:
    if o.type == 'MESH' and not o.data.materials: o.hide_render = True
bpy.context.scene.frame_set(int(quadro))
wh.lamina(saida, vistas=(0, 90, 180), lado=360)
print('LAMINA', saida)
