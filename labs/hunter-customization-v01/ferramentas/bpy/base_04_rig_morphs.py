"""F2 / Base Paramétrica V01, passo 4: pesos (transferidos do V05 e espelhados), material, UV de região e morphs.
Uso: blender -b -P base_04_rig_morphs.py -- <base_02.blend> <saida.blend> <previa.png> <relatorio.json>"""
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
import wh
import morfologia as MF

entrada, saida, previa, out_rel = wh.args()[:4]
REG = json.load(open(os.path.join(wh.LAB, 'contratos', 'regioes.json'), encoding='utf-8'))
MORPHS = json.load(open(os.path.join(wh.LAB, 'contratos', 'morphs.json'), encoding='utf-8'))
bpy.ops.wm.open_mainfile(filepath=entrada)
base = bpy.data.objects['HunterBase']; v05 = bpy.data.objects['V05_referencia']
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
me = base.data
OSSOS = [b.name for b in arm.data.bones]
espelho_nome = lambda n: n.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')

# 1) pesos: ponto mais próximo no V05 (baricêntrico), média com o lado espelhado, máx. 4 influências
src = v05.data
src.calc_loop_triangles()
gi = {g.index: g.name for g in v05.vertex_groups}
Wsrc = np.zeros((len(src.vertices), len(OSSOS)))
for v in src.vertices:
    for g in v.groups:
        Wsrc[v.index, OSSOS.index(gi[g.group])] = g.weight
tris = [tuple(t.vertices) for t in src.loop_triangles]
bvh = BVHTree.FromPolygons([v.co for v in src.vertices], tris)
def peso_em(p):
    loc, n, ti, d = bvh.find_nearest(p)
    a, b, c = (Vector(src.vertices[i].co) for i in tris[ti])
    v0, v1, v2 = b - a, c - a, loc - a
    d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
    den = d00 * d11 - d01 * d01
    l1 = (d11 * d20 - d01 * d21) / den; l2 = (d00 * d21 - d01 * d20) / den; l0 = 1 - l1 - l2
    i0, i1, i2 = tris[ti]
    return l0 * Wsrc[i0] + l1 * Wsrc[i1] + l2 * Wsrc[i2]
perm = [OSSOS.index(espelho_nome(n)) for n in OSSOS]
P = np.array([v.co[:] for v in me.vertices])
W = np.zeros((len(P), len(OSSOS)))
for i, p in enumerate(P):
    w1 = peso_em(Vector(p)); w2 = peso_em(Vector((-p[0], p[1], p[2])))[perm]
    W[i] = (w1 + w2) / 2
ordem = np.argsort(-W, axis=1)
for i in range(len(W)):
    W[i, ordem[i, 4:]] = 0
W = np.where(W < 0.01, 0, W)
W /= W.sum(1, keepdims=True)
for g in list(base.vertex_groups):
    base.vertex_groups.remove(g)
for j, n in enumerate(OSSOS):
    g = base.vertex_groups.new(name=n)
    for i in np.nonzero(W[:, j])[0]:
        g.add([int(i)], float(W[i, j]), 'REPLACE')
mod = base.modifiers.new('Armature', 'ARMATURE'); mod.object = arm

# 2) material de prévia (tom âncora do V05) e UV de região (TEXCOORD_1 = (região, canal 0))
img = bpy.data.images.load(previa); img.pack(); img.name = 'corpo_previa'
img_f = bpy.data.images.load(previa.replace('.png', '_f.png')); img_f.pack(); img_f.name = 'corpo_previa_f'; img_f.use_fake_user = True
mat = me.materials[0]
nt = mat.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
out = nt.nodes.new('ShaderNodeOutputMaterial'); bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color']); nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
bsdf.inputs['Roughness'].default_value = 0.82; bsdf.inputs['Metallic'].default_value = 0.0
mat.use_backface_culling = True
uvr = me.uv_layers.new(name='REGIAO')
reg = me.attributes['regiao']
for f in me.polygons:
    for li in f.loop_indices:
        uvr.data[li].uv = (float(reg.data[f.index].value), 1.0)  # canal 0 no GLB: o exportador grava 1 - v
me.uv_layers.active = me.uv_layers['UV']
me.uv_layers['UV'].active_render = True

# 3) morphs
juntas = {b.name: np.array((arm.matrix_world @ b.head_local)[:]) for b in arm.data.bones}
caudas = {b.name: np.array((arm.matrix_world @ b.tail_local)[:]) for b in arm.data.bones}
marcos = json.load(open(os.path.join(os.path.dirname(out_rel), 'base_03.json'), encoding='utf-8'))['marcosRosto']
ctx = MF.Contexto(P, W, OSSOS, juntas, caudas, marcos, [list(f.vertices) for f in me.polygons])
deltas = MF.todos(ctx, MORPHS)
base.shape_key_add(name='Basis', from_mix=False)
for nome in MORPHS['corpo'] + MORPHS['rosto'] + MORPHS['cranio'] + MORPHS['idade']:
    sk = base.shape_key_add(name=nome, from_mix=False)
    D = deltas[nome]
    sk.data.foreach_set('co', (P + D).astype(np.float32).ravel())
    sk.slider_min = -1.0 if MORPHS['faixas'].get(nome, None) is None and not nome.startswith(('corpo_m_', 'corpo_f_', 'idade_', 'corpo_sexo')) else 0.0

# 4) deslocamentos de juntas por morph (extras.jointDeltas)
jd = MF.deltas_juntas(ctx, deltas, MORPHS['corpo'] + MORPHS['idade'])
me['jointDeltas'] = json.dumps(jd, separators=(',', ':'))
me['contrato'] = 'wildhaven.hunter.base/1'

# 5) medidas: simetria dos morphs, “não é escala”, circunferências por tipo
rel = MF.relatorio(ctx, deltas, MORPHS)
rel['pesos'] = {'maxInfluencias': int((W > 0).sum(1).max()), 'erroSoma': float(abs(W.sum(1) - 1).max())}
bpy.ops.wm.save_as_mainfile(filepath=saida)
wh.salvar_json(out_rel, rel)
print('BASE04', json.dumps({k: rel[k] for k in ('pesos', 'naoEscala')}))
