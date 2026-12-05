"""Lâminas do spike S1: para cada pose extrema, uma linha por variante (de cima para baixo: base, pesosAxiais,
axialTorcao2, axialMisto4) e uma coluna por vista, com as posições calculadas pela matemática do runtime (poses.mjs). As malhas são exportadas
em GLB, reimportadas e só então renderizadas (Workbench, textura do GLB da base).
Uso: blender -b --factory-startup -P spikes/s1/laminas.py -- <poses.json> <pasta_renders> <pasta_tmp>"""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ferramentas', 'bpy'))
import bpy
import wh
import numpy as np

entrada, saida, tmp = wh.args()[:3]
D = json.load(open(entrada, encoding='utf-8'))
tri = [tuple(D['indices'][i:i + 3]) for i in range(0, len(D['indices']), 3)]
uv = D['uv']
BASE = os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb')

for P in D['poses']:
    wh.limpar()
    mat = next(o for o in wh.importar(BASE) if o.type == 'MESH').data.materials[0]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    objs = []
    for i, vn in enumerate(D['variantes']):
        c = P['variantes'][vn]
        vs = [(c[k], c[k + 1], c[k + 2]) for k in range(0, len(c), 3)]
        me = bpy.data.meshes.new(vn)
        me.from_pydata(vs, [], tri)
        lay = me.uv_layers.new(name='UV')
        for poly in me.polygons:
            for li in poly.loop_indices:
                v = me.loops[li].vertex_index
                lay.data[li].uv = (uv[v * 2], 1 - uv[v * 2 + 1])
        me.materials.append(mat)
        for poly in me.polygons:
            poly.use_smooth = True
        o = bpy.data.objects.new(vn, me)
        bpy.context.scene.collection.objects.link(o)
        objs.append(o)
    glb = os.path.join(tmp, f"s1_{P['id']}.glb")
    wh.exportar(glb, objs, animacoes=False, morphs=False)
    wh.limpar()
    wh.importar(glb)
    rec = tuple(P['recorte']) if P.get('recorte') else None

    def folha(nome, rec):
        linhas = []
        for vn in D['variantes']:
            for o in bpy.data.objects:
                if o.type == 'MESH':
                    o.hide_render = o.hide_viewport = o.name.split('.')[0] != vn
            arq = wh.lamina(os.path.join(tmp, f"s1_{P['id']}_{vn}.png"), vistas=tuple(P['vistas']), lado=420, recorte=rec)
            img = bpy.data.images.load(arq)
            linhas.append(np.array(img.pixels[:], dtype=np.float32).reshape(img.size[1], img.size[0], 4))
            bpy.data.images.remove(img)
        f = np.concatenate(linhas[::-1], axis=0)  # pixels do Blender começam embaixo: inverte para a base ficar no topo
        out = bpy.data.images.new('folha', f.shape[1], f.shape[0], alpha=False)
        out.pixels = f.ravel()
        out.filepath_raw = os.path.join(saida, nome)
        out.file_format = 'PNG'
        out.save()

    folha(f"s1_{P['id']}_{P['corpo']}.png", rec)
    print('LAMINA', P['id'])
