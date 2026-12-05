"""Agente 10: sonda (ossos da base, clipes do V05). Só leitura."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, wh
wh.limpar()
b = wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb'))
arm = [o for o in b if o.type == 'ARMATURE'][0]
print('BASE_OSSOS', [x.name for x in arm.data.bones])
print('BASE_ACOES', [a.name for a in bpy.data.actions])
v = wh.importar(wh.V05)
arm2 = [o for o in v if o.type == 'ARMATURE'][0]
print('V05_OSSOS', [x.name for x in arm2.data.bones])
print('V05_ACOES', [a.name for a in bpy.data.actions])
