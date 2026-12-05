"""Lâmina dos 10 corpos (M/F x 5 tipos), frente e perfil, a partir de um .blend ou GLB reimportado.
Uso: blender -b -P render_corpos.py -- <arquivo .blend|.glb> <saida.png> [lado]"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import wh

arq, saida = wh.args()[:2]
lado = int(wh.args()[2]) if len(wh.args()) > 2 else 300
if arq.endswith('.blend'):
    bpy.ops.wm.open_mainfile(filepath=arq)
    for o in list(bpy.data.objects):
        if o.name.startswith('V05'):
            bpy.data.objects.remove(o)
else:
    wh.limpar(); wh.importar(arq)
wh.pose_repouso()
m = next(o for o in bpy.data.objects if o.type == 'MESH' and o.data.shape_keys)
kb = m.data.shape_keys.key_blocks
TIPOS = ('magro', 'atletico', 'musculoso', 'robusto', 'pesado')
linhas = []
tmp = saida + '.faixa.png'
for sx in ('m', 'f'):
    faixas = []
    for t in TIPOS:
        for k in kb:
            k.value = 0.0
        if sx == 'f':
            kb['corpo_sexo_feminino'].value = 1.0
        if t != 'atletico':
            kb[f'corpo_{sx}_{t}'].value = 1.0
        wh.previa_sexo(sx == 'f')
        wh.lamina(tmp, vistas=(0, 90), lado=lado)
        im = bpy.data.images.load(tmp)
        faixas.append(np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], 4))
        bpy.data.images.remove(im)
    linhas.append(np.concatenate(faixas, 1))
os.remove(tmp)
folha = np.concatenate(linhas[::-1], 0)  # pixels de baixo para cima: M fica em cima
out = bpy.data.images.new('corpos', folha.shape[1], folha.shape[0])
out.pixels = folha.ravel(); out.filepath_raw = saida
out.file_format = 'WEBP' if saida.endswith('.webp') else 'PNG'; out.save()
