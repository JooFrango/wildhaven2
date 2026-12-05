"""Referência do Blender para o teste do montador: posições de repouso do GLB reimportado com uma mistura de morphs.
Coordenadas glTF (Y para cima): (x, z, -y) do Blender. Uso: blender -b -P referencia_montagem.py -- <glb> <saida.json>"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import wh
glb, saida = wh.args()[:2]
PESOS = {'corpo_sexo_feminino': 1.0, 'corpo_f_pesado': 1.0, 'corpo_gordura': 0.3, 'nariz_largura': 0.6,
         'mandibula_largura': -0.5, 'olhos_tamanho': 0.4, 'idade_madura': 0.5, 'cranio_altura': 0.3}
wh.limpar(); wh.importar(glb); wh.pose_repouso()
m = next(o for o in bpy.data.objects if o.type == 'MESH')
for k in m.data.shape_keys.key_blocks:
    k.value = PESOS.get(k.name, 0.0)
dg = bpy.context.evaluated_depsgraph_get()
me = m.evaluated_get(dg).to_mesh()
pos = [[round(v.co.x, 6), round(v.co.z, 6), round(-v.co.y, 6)] for v in me.vertices]
wh.salvar_json(saida, {'glb': os.path.basename(glb), 'sha256': wh.sha256(glb), 'pesos': PESOS,
                       'nota': 'Posições únicas avaliadas pelo Blender 5.3 (shape keys, pose de repouso), sem proporções de esqueleto. '
                               'A ordem dos vértices do Blender difere da do GLB: compare como conjunto (vizinho mais próximo).',
                       'posicoes': pos})
print('REF', len(pos))
