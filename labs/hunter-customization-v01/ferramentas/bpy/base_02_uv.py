"""F2 / Base Paramétrica V01, passo 2: UV nova em ilhas por região, bake da cor do V05 e zonas de decalque.
Uso: blender -b -P base_02_uv.py -- <base_01.blend> <saida.blend> <pasta_rascunho>"""
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector
import wh

entrada, saida, rasc = wh.args()[:3]
REG = json.load(open(os.path.join(wh.LAB, 'contratos', 'regioes.json'), encoding='utf-8'))
NOMES = REG['regioes']
TAM = 512

bpy.ops.wm.open_mainfile(filepath=entrada)
base = bpy.data.objects['HunterBase']
v05 = bpy.data.objects['V05_referencia']
me = base.data


def ilha(nome_reg, n):
    """Ilha de UV de um triângulo: grupo da região + metade (frente/trás ou cima/baixo)."""
    if nome_reg == 'rosto':
        return 'rosto'
    if nome_reg == 'orelhas':
        return 'orelha_' + ('e' if n.x > 0 else 'd')
    if nome_reg == 'couro_cabeludo':
        return 'cranio_' + ('e' if n.x > 0 else 'd')
    if nome_reg == 'pescoco':
        return 'pescoco_' + ('f' if n.y < 0 else 't')
    if nome_reg in ('peito', 'abdomen', 'pelve', 'costas_alta', 'costas_baixa'):
        return 'tronco_' + ('f' if n.y < 0 else 't')
    base_, lado = nome_reg.rsplit('_', 1)
    if base_ in ('ombro', 'braco_alto', 'braco_baixo', 'antebraco_alto', 'antebraco_baixo'):
        return f'braco_{lado}_' + ('c' if n.z > 0 else 'b')
    if base_ == 'mao':
        return f'mao_{lado}_' + ('c' if n.z > 0 else 'b')
    if base_ == 'pe':
        return f'pe_{lado}'
    return f'perna_{lado}_' + ('f' if n.y < 0 else 't')


# 1) costuras = arestas entre ilhas diferentes
reg_attr = me.attributes['regiao']
chave = [ilha(NOMES[reg_attr.data[f.index].value], f.normal) for f in me.polygons]
bm = bmesh.new(); bm.from_mesh(me)
bm.faces.ensure_lookup_table()
for e in bm.edges:
    fs = e.link_faces
    e.seam = len(fs) == 2 and chave[fs[0].index] != chave[fs[1].index]
bm.to_mesh(me); bm.free()
while me.uv_layers:
    me.uv_layers.remove(me.uv_layers[0])
me.uv_layers.new(name='UV')

bpy.context.view_layer.objects.active = base
for o in bpy.context.scene.objects:
    o.select_set(o == base)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0.0)
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')

# 2) rosto com densidade 3x (orelhas 1,5x): escala a ilha antes do empacotamento
uv = me.uv_layers['UV'].data
reg_attr = me.attributes['regiao']
fator = {'rosto': REG['uv']['fatorRosto'], 'orelha_e': 1.5, 'orelha_d': 1.5}
for k, s in fator.items():
    loops = [li for f in me.polygons if chave[f.index] == k for li in f.loop_indices]
    c = sum((uv[li].uv for li in loops), Vector((0, 0))) / len(loops)
    for li in loops:
        uv[li].uv = c + (uv[li].uv - c) * s
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin=REG['uv']['margem'], shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
uv = me.uv_layers['UV'].data
reg_attr = me.attributes['regiao']

# 3) densidade medida (px/m) por ilha
def area3(f):
    return f.area
def area_uv(f):
    p = [uv[li].uv for li in f.loop_indices]
    return abs((p[1] - p[0]).cross(p[2] - p[0])) / 2
dens = {}
for k in sorted(set(chave)):
    fs = [f for f in me.polygons if chave[f.index] == k]
    a3 = sum(area3(f) for f in fs); au = sum(area_uv(f) for f in fs)
    dens[k] = round(TAM * math.sqrt(au / a3), 1)
ocupacao = sum(area_uv(f) for f in me.polygons)

# 4) bake da cor do V05 para a UV nova (Cycles, cor difusa, seleção para ativo)
img = bpy.data.images.new('bake_v05', TAM, TAM, alpha=False)
mat = bpy.data.materials.new('mat:pele_corpo')
mat.use_nodes = True
nt = mat.node_tree
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
nt.nodes.active = tex
me.materials.clear(); me.materials.append(mat)
sc = bpy.context.scene
try:
    sc.render.engine = 'CYCLES'
except TypeError:
    pass
sc.cycles.device = 'CPU'
sc.cycles.samples = 16
for o in sc.objects:
    o.select_set(o in (base, v05))
bpy.context.view_layer.objects.active = base
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True,
                    cage_extrusion=0.03, max_ray_distance=0.08, margin=6, margin_type='EXTEND')
img.filepath_raw = os.path.join(rasc, 'bake_v05.png'); img.file_format = 'PNG'; img.save()

# 5) mapas por texel: posição 3D, normal, região (rasterização da UV)
pos = np.zeros((TAM, TAM, 3), np.float32); nor = np.zeros((TAM, TAM, 3), np.float32)
regm = np.full((TAM, TAM), -1, np.int16); ilm = np.full((TAM, TAM), -1, np.int16)
ilhas = sorted(set(chave))
for f in me.polygons:
    li = list(f.loop_indices)
    P = np.array([uv[i].uv[:] for i in li]) * TAM - 0.5
    V = np.array([me.vertices[me.loops[i].vertex_index].co[:] for i in li])
    N = np.array([me.vertices[me.loops[i].vertex_index].normal[:] for i in li])
    x0, y0 = np.floor(P.min(0)).astype(int); x1, y1 = np.ceil(P.max(0)).astype(int)
    xs, ys = np.meshgrid(np.arange(max(x0, 0), min(x1, TAM - 1) + 1), np.arange(max(y0, 0), min(y1, TAM - 1) + 1))
    d = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
    if abs(d) < 1e-12:
        continue
    l0 = ((P[1, 1] - P[2, 1]) * (xs - P[2, 0]) + (P[2, 0] - P[1, 0]) * (ys - P[2, 1])) / d
    l1 = ((P[2, 1] - P[0, 1]) * (xs - P[2, 0]) + (P[0, 0] - P[2, 0]) * (ys - P[2, 1])) / d
    l2 = 1 - l0 - l1
    m = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
    L = np.stack([l0, l1, l2], -1)[m]
    yy, xx = ys[m], xs[m]
    pos[yy, xx] = L @ V; nor[yy, xx] = L @ N
    regm[yy, xx] = reg_attr.data[f.index].value
    ilm[yy, xx] = ilhas.index(chave[f.index])
np.savez_compressed(os.path.join(rasc, 'mapas_texel.npz'), pos=pos, nor=nor, reg=regm, ilha=ilm)

# 6) zonas de decalque: retângulo orientado em torno de uma âncora 3D, em UV por metro
ZONAS = REG['uv']['zonasDecalque']
from mathutils.bvhtree import BVHTree
bmz = bmesh.new(); bmz.from_mesh(me); bmz.faces.ensure_lookup_table()
bvh = BVHTree.FromBMesh(bmz)
zonas = {}
for nome, z in ZONAS.items():
    a = Vector(z['ancora'])
    loc, n, fi, _ = bvh.find_nearest(a)
    f = me.polygons[fi]
    li = list(f.loop_indices)
    P = [Vector(me.vertices[me.loops[i].vertex_index].co) for i in li]
    U = [uv[i].uv.copy() for i in li]
    # jacobiano 3D->UV no plano do triângulo
    e1, e2 = P[1] - P[0], P[2] - P[0]
    g1, g2 = U[1] - U[0], U[2] - U[0]
    G = np.array([[e1.dot(e1), e1.dot(e2)], [e1.dot(e2), e2.dot(e2)]])
    def uv_de(d3):
        ab = np.linalg.solve(G, [d3.dot(e1), d3.dot(e2)])
        return g1 * ab[0] + g2 * ab[1]
    # baricêntrica da âncora projetada
    ab = np.linalg.solve(G, [(loc - P[0]).dot(e1), (loc - P[0]).dot(e2)])
    centro = U[0] + g1 * ab[0] + g2 * ab[1]
    dirU = Vector(z['direita']); dirV = Vector(z['cima'])
    dirU = (dirU - n * dirU.dot(n)).normalized(); dirV = (dirV - n * dirV.dot(n)).normalized()
    zonas[nome] = {'centro': [round(centro.x, 5), round(centro.y, 5)],
                   'eixoU': [round(c, 5) for c in uv_de(dirU)], 'eixoV': [round(c, 5) for c in uv_de(dirV)],
                   'meiaLargura': z['meia'][0], 'meiaAltura': z['meia'][1], 'ancora3D': z['ancora'],
                   'regiao': NOMES[reg_attr.data[fi].value]}
wh.salvar_json(os.path.join(wh.LAB, 'contratos', 'uv-zonas.json'), {
    'versao': '1.0', 'tamanho': TAM,
    'convencao': 'UV glTF (0..1, origem no canto inferior esquerdo como no Blender; o canvas usa y = (1 - v) * tamanho). '
                 'eixoU/eixoV: deslocamento em UV por METRO na superfície (direita/cima físicas do carimbo). '
                 'meiaLargura/meiaAltura em metros. Ponto local (s, t) em metros -> uv = centro + s*eixoU + t*eixoV.',
    'zonas': zonas})

bpy.ops.wm.save_as_mainfile(filepath=saida)
wh.salvar_json(os.path.join(rasc, 'base_02.json'), {'densidadePxM': dens, 'ocupacaoUV': round(ocupacao, 3), 'ilhas': len(ilhas)})
print('BASE02', json.dumps({'densidadePxM': dens, 'ocupacaoUV': round(ocupacao, 3)}))
