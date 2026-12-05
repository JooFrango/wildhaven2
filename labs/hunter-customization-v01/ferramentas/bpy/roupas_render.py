"""Lâminas de peças a partir dos GLBs EXPORTADOS e reimportados sobre a base (agentes 06/10).
Uso: blender -b -P roupas_render.py -- <saida.png> <modo> <glb ...>
  modo 'vistas': frente, perfil, costas e 3/4 no corpo atlético M e F (2 linhas).
  modo 'corpos': os 10 corpos (M/F x 5 tipos), frente e perfil, com todas as peças dadas.
  modo 'itens': cada peça sozinha no atlético M (frente, 3/4, costas), 2 peças por linha.
O culling do runtime é reproduzido: some o triângulo de camada c e região r se uma peça visível de camada > c oculta r.
Cor de prévia: camada real da biblioteca (R = luminância) tingida por família; a UV é escalada por escalaUV."""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import wh

saida, modo, *glbs = wh.args()
BIB = json.load(open(os.path.join(wh.LAB, 'materiais', 'biblioteca.json'), encoding='utf-8'))
CAMADA = {c['familia']: c for c in BIB['camadas']}
TINTA = {'couro_curtido': (0.45, 0.28, 0.16), 'couro_cru': (0.62, 0.48, 0.32), 'couro_escuro': (0.22, 0.14, 0.10),
         'couro_rustico': (0.40, 0.30, 0.20), 'linho': (0.80, 0.74, 0.60), 'la': (0.42, 0.45, 0.52),
         'algodao_grosso': (0.55, 0.52, 0.44), 'feltro': (0.50, 0.20, 0.16), 'canhamo': (0.52, 0.50, 0.34),
         'acolchoado': (0.66, 0.60, 0.48), 'pelagem_curta': (0.55, 0.42, 0.28), 'pelagem_longa': (0.70, 0.62, 0.50),
         'pelagem_malhada': (0.60, 0.50, 0.40), 'metal_fosco': (0.55, 0.56, 0.58), 'costura': (0.30, 0.24, 0.18),
         'remendo': (0.35, 0.40, 0.30), 'faixas_borda': (0.60, 0.25, 0.20), 'tear': (0.35, 0.30, 0.45)}

wh.limpar()
malha = lambda os_: [o for o in os_ if o.type == 'MESH' and o.data.materials]  # o importador cria Icosphere (forma de osso)
base = malha(wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb')))[0]
pecas, INFO = [], {}
for g in glbs:
    novos = malha(wh.importar(g))
    man = json.load(open(os.path.join(os.path.dirname(os.path.abspath(g)), 'manifest.json'), encoding='utf-8'))
    for o in novos:
        INFO[o.name] = (man['camada'], set(man['regioesOcultas']))
    pecas += novos
INFO[base.name] = (0, set())
wh.pose_repouso()
for o in bpy.data.objects:
    if o.type == 'MESH' and not o.data.materials:
        o.hide_render = True; o.hide_set(True)

imgs = {}
def textura(fam):
    if fam not in imgs:
        c = CAMADA[fam]
        im = bpy.data.images.load(os.path.join(wh.LAB, c['arquivo']))
        px = np.array(im.pixels[:], np.float32).reshape(-1, 4)
        t = np.array(TINTA.get(fam, (0.6, 0.6, 0.6)), np.float32)
        lum = px[:, 0:1] if c['tipo'] != 'estampa' else (0.55 + 0.45 * px[:, 2:3])
        rgb = np.clip(lum * 1.6 * t, 0, 1)
        out = bpy.data.images.new('t_' + fam, im.size[0], im.size[1])
        out.pixels = np.concatenate([rgb, np.ones_like(lum)], 1).ravel()
        bpy.data.images.remove(im)
        imgs[fam] = out
    return imgs[fam]

for o in pecas:
    me = o.data
    uv = me.uv_layers[0]
    for f in me.polygons:  # UV da peça (1,0 = 2 m) x escalaUV, como no shader
        fam = me.materials[f.material_index].name[4:].split('.')[0]
        k = CAMADA[fam]['escalaUV']
        for li in f.loop_indices:
            if CAMADA[fam]['tipo'] == 'cabelo':
                uv.data[li].uv = (uv.data[li].uv[0] * k, uv.data[li].uv[1])
            else:
                uv.data[li].uv = (uv.data[li].uv[0] * k, uv.data[li].uv[1] * k)
    me.uv_layers.active = uv
    for m in me.materials:
        m.use_nodes = True
        nt = m.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = textura(m.name[4:].split('.')[0])
        nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
        nt.nodes.active = tx

malhas = [base] + pecas
import bmesh
ORIG = {o.name: o.data for o in malhas}
CACHE = {}
def mostrar(visiveis):
    """Mostra a base e as peças dadas, com o culling por camada e região."""
    for o in malhas:
        vis = o is base or o in visiveis
        o.hide_render = not vis; o.hide_set(not vis)
        if not vis:
            continue
        cam = INFO[o.name][0]
        ocultas = frozenset(r for p in visiveis if INFO[p.name][0] > cam for r in INFO[p.name][1])
        chave = (o.name, ocultas)
        if chave not in CACHE:
            me = ORIG[o.name].copy()
            if ocultas:
                bm = bmesh.new(); bm.from_mesh(me)
                lay = bm.loops.layers.uv[1]
                fora = [f for f in bm.faces if round(f.loops[0][lay].uv[0]) in ocultas]
                bmesh.ops.delete(bm, geom=fora, context='FACES_ONLY')
                bm.to_mesh(me); bm.free()
            CACHE[chave] = me
        o.data = CACHE[chave]

def corpo(sexo, tipo):
    for o in malhas:
        if not o.data.shape_keys:
            continue
        kb = o.data.shape_keys.key_blocks
        for k in kb[1:]:
            k.value = 0.0
        if sexo == 'f' and 'corpo_sexo_feminino' in kb:
            kb['corpo_sexo_feminino'].value = 1.0
        n = f'corpo_{sexo}_{tipo}'
        if tipo != 'atletico' and n in kb:
            kb[n].value = 1.0
    wh.previa_sexo(sexo == 'f')

tmp = os.path.abspath(saida) + '.t.png'
def tira(vistas, lado):
    wh.lamina(tmp, vistas=vistas, lado=lado)
    im = bpy.data.images.load(tmp)
    a = np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], 4); bpy.data.images.remove(im)
    return a

linhas = []
if modo == 'itens':
    corpo('m', 'atletico')
    tiles = []
    for p in pecas:
        mostrar([p]); tiles.append(tira((0, 35, 180), 220))
    branco = np.ones_like(tiles[0]) * np.array([0.62, 0.64, 0.66, 1.0], np.float32)
    if len(tiles) % 2:
        tiles.append(branco)
    linhas = [np.concatenate(tiles[i:i + 2], 1) for i in range(0, len(tiles), 2)]
elif modo == 'vistas':
    for sx in ('m', 'f'):
        mostrar(pecas); corpo(sx, 'atletico'); linhas.append(tira((0, 90, 180, 35), 360))
else:
    for sx in ('m', 'f'):
        fx = []
        mostrar(pecas)
        for t in ('magro', 'atletico', 'musculoso', 'robusto', 'pesado'):
            corpo(sx, t); fx.append(tira((0, 90), 260))
        linhas.append(np.concatenate(fx, 1))
os.remove(tmp)
folha = np.concatenate(linhas[::-1], 0)
o = bpy.data.images.new('lam', folha.shape[1], folha.shape[0]); o.pixels = folha.ravel()
o.filepath_raw = os.path.abspath(saida); o.file_format = 'WEBP' if saida.endswith('.webp') else 'PNG'
os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True); o.save()
print('LAMINA', saida)
