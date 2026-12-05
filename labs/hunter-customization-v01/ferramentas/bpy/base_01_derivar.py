"""F2 / Base Paramétrica V01, passo 1: deriva do V05 uma malha simétrica, com laços de corte e regiões.
Uso: blender -b -P base_01_derivar.py -- <saida.blend> <relatorio.json>
Determinístico: a mesma entrada gera a mesma saída."""
import os, sys, math, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
import wh

saida_blend, saida_rel = wh.args()[:2]
REG = json.load(open(os.path.join(wh.LAB, 'contratos', 'regioes.json'), encoding='utf-8'))

wh.limpar()
objs = wh.importar(wh.V05)
arm = next(o for o in objs if o.type == 'ARMATURE')
v05 = next(o for o in objs if o.type == 'MESH')
v05.name = 'V05_referencia'
for o in objs:
    if o.animation_data:
        o.animation_data.action = None
arm.data.pose_position = 'REST'

# superfície de referência do V05 (posições únicas, malha fechada)
bm_ref = bmesh.new()
bm_ref.from_mesh(v05.data)
bmesh.ops.remove_doubles(bm_ref, verts=bm_ref.verts, dist=1e-5)
bvh_ref = BVHTree.FromBMesh(bm_ref)

# 1) cópia de trabalho sem UV/normais divididas
bm = bm_ref.copy()
# 2) simetria topológica: o lado +X (esquerda do personagem) é espelhado para -X
bmesh.ops.symmetrize(bm, input=bm.verts[:] + bm.edges[:] + bm.faces[:], direction='X', dist=1e-4)
bm.verts.ensure_lookup_table()

# 3) posição = média dos dois lados do V05 (projeção no ponto mais próximo de cada lado)
kd = KDTree(len(bm.verts))
for v in bm.verts:
    kd.insert(v.co, v.index)
kd.balance()
espelho = lambda p: Vector((-p.x, p.y, p.z))
novas = {}
for v in bm.verts:
    if v.co.x < -1e-6:
        continue
    p = bvh_ref.find_nearest(v.co)[0]
    q = bvh_ref.find_nearest(espelho(v.co))[0]
    m = (p + espelho(q)) / 2
    if abs(v.co.x) <= 1e-6:
        m.x = 0.0
    novas[v.index] = m
for v in bm.verts:
    if v.co.x < -1e-6:
        par = kd.find(espelho(v.co))[1]
        v.co = espelho(novas[par])
    else:
        v.co = novas[v.index]

# 4) topologia: mãos reduzidas (decimação simétrica) e peito/abdômen/costas subdivididos para forma
bmesh.ops.triangulate(bm, faces=bm.faces[:])
me = bpy.data.meshes.new('HunterBase')
bm.to_mesh(me)
base = bpy.data.objects.new('HunterBase', me)
bpy.context.scene.collection.objects.link(base)
base.parent = arm
L = REG['limites']
g = base.vertex_groups.new(name='_maos')
g.add([v.index for v in me.vertices if abs(v.co.x) > L['braco_x'][-1] - 0.01 and v.co.z > L['braco_zmin']], 1.0, 'REPLACE')
mod = base.modifiers.new('dec', 'DECIMATE')
mod.decimate_type = 'COLLAPSE'; mod.vertex_group = '_maos'; mod.use_symmetry = True; mod.symmetry_axis = 'X'
mod.ratio = REG['topologia']['razaoDecimacaoTotal']
bpy.context.view_layer.objects.active = base
bpy.ops.object.modifier_apply(modifier='dec')
[base.vertex_groups.remove(x) for x in list(base.vertex_groups)]
bm = bmesh.new(); bm.from_mesh(me)
T = REG['topologia']
faces = [f for f in bm.faces if T['subdividirZ'][0] < f.calc_center_median().z < T['subdividirZ'][1]
         and abs(f.calc_center_median().x) < L['ombro_x'] and f.normal.y < T['subdividirNormalYMax']]
arestas = list({e for f in faces for e in f.edges})
bmesh.ops.subdivide_edges(bm, edges=arestas, cuts=1, use_grid_fill=True)
bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='FIXED', ngon_method='EAR_CLIP')
bmesh.ops.symmetrize(bm, input=bm.verts[:] + bm.edges[:] + bm.faces[:], direction='X', dist=1e-4)
bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='FIXED', ngon_method='EAR_CLIP')
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4)
# os vértices novos ficam na superfície média do V05 (não planos)
for v in bm.verts:
    p = bvh_ref.find_nearest(v.co)[0]; q = bvh_ref.find_nearest(espelho(v.co))[0]
    m = (p + espelho(q)) / 2
    v.co = Vector((0.0 if abs(v.co.x) < 1e-6 else m.x, m.y, m.z))
bm.to_mesh(me)

# 5) regiões por centroide do triângulo (contrato regioes.json), atributo de face 'regiao'
NOMES = REG['regioes']
def regiao(c, n):
    lado = 'e' if c.x >= 0 else 'd'; ax = abs(c.x)
    if c.z < L['coxa_alta'] and ax < 0.35:
        for nome in ('pe', 'canela_baixa', 'canela_alta', 'coxa_baixa', 'coxa_alta'):
            if c.z < L[nome]:
                return f'{nome}_{lado}'
    if ax >= L['braco_x'][0] and c.z > L['braco_zmin']:
        for nome, x in zip(('braco_alto', 'braco_baixo', 'antebraco_alto', 'antebraco_baixo'), L['braco_x'][1:]):
            if ax < x:
                return f'{nome}_{lado}'
        return f'mao_{lado}'
    if ax >= L['ombro_x'] and c.z > L['ombro_zmin']:
        return f'ombro_{lado}'
    if c.z < L['pelve']:
        return 'pelve'
    if c.z < L['abdomen']:
        return 'abdomen' if n.y < 0 else 'costas_baixa'
    if c.z < L['peito']:
        return 'peito' if n.y < 0 else 'costas_alta'
    if c.z < L['pescoco']:
        return 'pescoco'
    o = L['orelha']
    if ax > o['xmin'] and o['zmin'] < c.z < o['zmax'] and abs(n.x) > 0.4:
        return 'orelhas'
    if c.z > L['couro_cabeludo_z'] or n.y > 0.15:
        return 'couro_cabeludo'
    return 'rosto'

attr = me.attributes.new('regiao', 'INT', 'FACE')
contagem = {}
for f in me.polygons:
    r = regiao(f.center, f.normal)
    attr.data[f.index].value = NOMES.index(r)
    contagem[r] = contagem.get(r, 0) + 1

# 6) desvio em relação ao V05 (silhueta): V05 -> base e base -> V05
bm_b = bmesh.new(); bm_b.from_mesh(me)
bvh_b = BVHTree.FromBMesh(bm_b)
d1 = [(v.co - bvh_b.find_nearest(v.co)[0]).length for v in bm_ref.verts]
d2 = [(v.co - bvh_ref.find_nearest(v.co)[0]).length for v in bm_b.verts]
# simetria
kd2 = KDTree(len(bm_b.verts))
for v in bm_b.verts:
    kd2.insert(v.co, v.index)
kd2.balance()
erro_sim = max(kd2.find(espelho(v.co))[2] for v in bm_b.verts)
manifold = all(e.is_manifold for e in bm_b.edges)

rel = {
    'triangulos': len(bm_b.faces), 'vertices': len(bm_b.verts), 'fechada': manifold,
    'erroSimetria_m': erro_sim, 'regioes': contagem,
    'desvioV05paraBase_m': {'medio': sum(d1) / len(d1), 'max': max(d1)},
    'desvioBaseParaV05_m': {'medio': sum(d2) / len(d2), 'max': max(d2)},
}
wh.salvar_json(saida_rel, rel)
bpy.ops.wm.save_as_mainfile(filepath=saida_blend)
print('BASE01', json.dumps(rel))
