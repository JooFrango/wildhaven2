"""F2 / Base Paramétrica V01, passo 5: exporta LOD0/LOD1/LOD2 (GLB) com morphs, skin, região e jointDeltas.
LOD1/LOD2: decimação simétrica da malha de repouso + transferência de pesos, morphs e região do LOD0.
Uso: blender -b -P base_05_exportar.py -- <base_04.blend> <pasta_saida> <fonte_saida.blend>"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import wh, transferir

entrada, pasta, fonte_blend = wh.args()[:3]
ORC = json.load(open(os.path.join(wh.LAB, 'contratos', 'orcamentos.json'), encoding='utf-8'))['triangulos']['corpo']
bpy.ops.wm.open_mainfile(filepath=entrada)
for o in list(bpy.data.objects):
    if o.name.startswith('V05'):
        bpy.data.objects.remove(o)
wh.pose_repouso()
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
arm.name = 'Hunter_Humanoid_19'
base = bpy.data.objects['HunterBase']
F = transferir.Fonte(base)


def lod(nivel, alvo_tri):
    o = base.copy(); o.data = base.data.copy(); o.name = f'HunterBase_LOD{nivel}'
    bpy.context.scene.collection.objects.link(o)
    o.shape_key_clear()
    o.modifiers.clear()
    bpy.context.view_layer.objects.active = o
    dec = o.modifiers.new('dec', 'DECIMATE'); dec.decimate_type = 'COLLAPSE'
    dec.use_symmetry = True; dec.symmetry_axis = 'X'
    dec.ratio = alvo_tri / len(o.data.polygons)
    bpy.ops.object.modifier_apply(modifier='dec')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    criados = transferir.transferir(F, o, morphs=None, pesos=True, regiao=True)
    m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm
    o.data['jointDeltas'] = base.data['jointDeltas']; o.data['contrato'] = base.data['contrato']
    return o, criados


saidas = {}
lods = [(0, base)]
for nivel, alvo in ((1, ORC['lod1']), (2, ORC['lod2'])):
    o, _ = lod(nivel, alvo)
    lods.append((nivel, o))
os.makedirs(pasta, exist_ok=True)
for nivel, o in lods:
    for x in bpy.data.objects:
        x.hide_set(False)
    caminho = os.path.join(pasta, f'base-parametrica_v01_lod{nivel}.glb')
    o.name_full
    nome_orig = o.name
    o.name = 'HunterBase'  if nivel else o.name
    wh.exportar(caminho, objetos=[arm, o], morphs=True, extras=True)
    saidas[nivel] = {'arquivo': os.path.basename(caminho), 'sha256': wh.sha256(caminho), 'bytes': os.path.getsize(caminho),
                     'triangulos': len(o.data.polygons), 'morphs': len(o.data.shape_keys.key_blocks) - 1}
    if nivel:
        o.name = nome_orig
bpy.ops.wm.save_as_mainfile(filepath=fonte_blend, compress=True)
print('BASE05', json.dumps(saidas))
