"""Agente 10: medidas de apoio à revisão artística das roupas F4 (GLBs exportados, corpo m atlético).
folga: distância assinada vértice da peça -> pele (base inteira) no bind (mm: p10, mediana, p90).
atravessa: fração (gt5mm/gt10mm: dos vértices sobre pele visível; gt5mmTotal: de todos os vértices da peça) dos vértices da peça (sobre pele visível: o ponto mais próximo não está em região oculta) mais de 5/10 mm dentro da pele, em clipes do V05.
Uso: blender -b --factory-startup -P revisao10_medir.py -- <saida.json>"""
import os, sys, json, glob
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils.bvhtree import BVHTree
import wh

POSES = [('repouso', None), ('hunter_walk', 10), ('hunter_run', 0.5), ('sword_heavy', 0.5), ('combat_dodge', 0.5),
         ('greatsword_heavy_high', 0.5), ('combat_knockdown', 0.6)]
saida = wh.args()[0]
wh.limpar()
for o in wh.importar(wh.V05): bpy.data.objects.remove(o)
for ac in bpy.data.actions: ac.use_fake_user = True
malha = lambda os_: [o for o in os_ if o.type == 'MESH' and o.data.materials]
sc = bpy.context.scene

def bvh(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(o.matrix_world); bm.normal_update()
    t = BVHTree.FromBMesh(bm); o.evaluated_get(dg).to_mesh_clear(); return t, bm

def verts(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh()
    v = [o.matrix_world @ x.co for x in me.vertices]; o.evaluated_get(dg).to_mesh_clear(); return v

def dist(t, pts, reg=None, oc=()):
    out = []
    for p in pts:
        loc, nor, i, d = t.find_nearest(p, 0.3)
        if loc is None or (reg is not None and reg[i] in oc): continue  # pele oculta pela peça não aparece
        out.append(d if (p - loc).dot(nor) >= 0 else -d)
    return np.array(out)

def regioes(bm):
    lay = bm.loops.layers.uv[1]; bm.faces.ensure_lookup_table()
    return [round(f.loops[0][lay].uv[0]) for f in bm.faces]

res = {}
for g in sorted(glob.glob(os.path.join(wh.LAB, 'roupas', '*', '*_lod0.glb'))):
    pid = os.path.basename(os.path.dirname(g))
    man = json.load(open(os.path.join(os.path.dirname(g), 'manifest.json'), encoding='utf-8'))
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    novos = wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb'))
    arm = [o for o in novos if o.type == 'ARMATURE'][0]; base = malha(novos)[0]
    ps = wh.importar(g); p = malha(ps)[0]
    for o in ps:
        if o.type == 'ARMATURE':
            for c in o.children:
                for md in c.modifiers:
                    if md.type == 'ARMATURE': md.object = arm
                mw = c.matrix_world.copy(); c.parent = arm; c.matrix_world = mw
            bpy.data.objects.remove(o)
    arm.data.pose_position = 'REST'; sc.frame_set(0)
    t, bm = bvh(base); d = dist(t, verts(p)) * 1000; bm.free()
    r = {'folgaMm': {'p10': round(float(np.percentile(d, 10)), 1), 'mediana': round(float(np.median(d)), 1),
                      'p90': round(float(np.percentile(d, 90)), 1)}, 'atravessa': {}}
    oc = set(man['regioesOcultas'])
    ad = arm.animation_data_create()
    for clipe, q in POSES:
        if clipe == 'repouso':
            arm.data.pose_position = 'REST'; sc.frame_set(0)
        else:
            ac = bpy.data.actions[clipe]; ad.action = ac
            if hasattr(ad, 'action_slot') and ac.slots: ad.action_slot = ac.slots[0]
            arm.data.pose_position = 'POSE'
            f = q if isinstance(q, int) else round(ac.frame_range[0] + q * (ac.frame_range[1] - ac.frame_range[0]))
            sc.frame_set(f)
        t, bm = bvh(base); d = dist(t, verts(p), regioes(bm), oc); bm.free()
        n = max(len(d), 1)
        r['atravessa'][clipe] = {'gt5mm': round(float((d < -0.005).sum()) / n, 4), 'gt10mm': round(float((d < -0.010).sum()) / n, 4),
                                 'gt5mmTotal': round(float((d < -0.005).sum()) / len(p.data.vertices), 4)}  # F10: sobre todos os vértices da peça
    res[pid] = r
    print('MED', pid, r['folgaMm'], {k: v['gt5mm'] for k, v in r['atravessa'].items()})
wh.salvar_json(saida, res)
print('OK', saida)
