"""Utilitários comuns do laboratório para o Blender 5.3 em segundo plano (blender -b -P script.py -- args)."""
import json, math, os, sys, hashlib
import bpy
import numpy as np
from mathutils import Vector

LAB = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
V05 = os.path.abspath(os.path.join(LAB, '..', 'hunters', 'assets', 'hunter-v05', 'hunter_combat_v05.glb'))


def args():
    return sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def importar(caminho):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=caminho)
    novos = [o for o in bpy.data.objects if o not in antes]
    for o in novos:  # o importador deixa slider_min = 0 e prende pesos negativos (morphs de rosto são -1..1)
        if o.type == 'MESH' and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                k.slider_min = -1.0
    return novos


def exportar(caminho, objetos=None, animacoes=False, morphs=True, extras=False):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    if objetos is not None:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objetos:
            o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=caminho, export_format='GLB', use_selection=objetos is not None,
        export_animations=animacoes, export_animation_mode='ACTIONS',
        export_morph=morphs, export_morph_normal=False, export_apply=False,
        export_yup=True, export_texcoords=True, export_normals=True,
        export_skins=True, export_all_influences=False, export_def_bones=False,
        export_extras=extras, export_cameras=False, export_lights=False)
    return sha256(caminho)


def sha256(caminho):
    with open(caminho, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def salvar_json(caminho, dados):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'w', encoding='utf-8') as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)


def pose_repouso():
    for o in bpy.data.objects:
        if o.type == 'ARMATURE':
            o.data.pose_position = 'REST'
            o.animation_data_clear() if o.animation_data else None


def _bbox(objs, faixa=None):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        me = o.evaluated_get(dg).to_mesh()
        pts += [o.matrix_world @ v.co for v in me.vertices]
        o.evaluated_get(dg).to_mesh_clear()
    if faixa:
        pts = [p for p in pts if faixa[0] <= p.z <= faixa[1]]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def lamina(saida, vistas=(0, 90, 180, 45), alvo=None, lado=480, fundo=(0.62, 0.64, 0.66), recorte=None, cor='TEXTURE'):
    """Renderiza o conteúdo da cena (Workbench, textura) em vistas lado a lado. Ângulos em graus em torno de Z;
    0 = frente (câmera em -Y olhando +Y). recorte=(zmin, zmax) enquadra só uma faixa de altura (ex.: cabeça)."""
    saida = os.path.abspath(saida)
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_WORKBENCH'
    except TypeError:
        pass
    sh = sc.display.shading
    sh.light = 'STUDIO'
    sh.color_type = cor
    sh.show_cavity = False
    sh.show_object_outline = False
    sc.render.film_transparent = False
    if sc.world is None:
        sc.world = bpy.data.worlds.new('W')
    sc.world.color = fundo
    malhas = [o for o in sc.objects if o.type == 'MESH' and o.visible_get()]
    lo, hi = _bbox(malhas, recorte)
    centro = (lo + hi) / 2
    altura = (hi.z - lo.z) * 1.08
    largura = max(hi.x - lo.x, hi.y - lo.y) * 1.08
    esc = max(altura, largura)
    cam_d = bpy.data.cameras.new('cam')
    cam_d.type = 'ORTHO'
    cam_d.ortho_scale = esc
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x = lado
    sc.render.resolution_y = lado
    sc.render.image_settings.file_format = 'PNG'
    tiras = []
    tmp = saida + '.tmp.png'
    for ang in vistas:
        a = math.radians(ang)
        # gira a câmera em torno do personagem: ângulo 90 mostra o lado esquerdo do personagem.
        d = 10.0
        cam.location = centro + Vector((-math.sin(a) * d, -math.cos(a) * d, 0))
        cam.rotation_euler = (math.radians(90), 0, -a)
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(tmp)
        px = np.array(img.pixels[:], dtype=np.float32).reshape(lado, lado, 4)
        tiras.append(px)
        bpy.data.images.remove(img)
    os.remove(tmp)
    folha = np.concatenate(tiras, axis=1)
    h, w = folha.shape[:2]
    out = bpy.data.images.new('lamina', w, h, alpha=False)
    out.pixels = folha.ravel()
    out.filepath_raw = saida
    out.file_format = 'WEBP' if saida.lower().endswith('.webp') else 'PNG'
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    out.save()
    bpy.data.objects.remove(cam)
    return saida


def previa_sexo(feminino):
    """Troca a textura de prévia do corpo (faixa peitoral só no feminino). Só afeta renders do .blend."""
    nome = 'corpo_previa_f' if feminino else 'corpo_previa'
    img = bpy.data.images.get(nome)
    if img is None:
        arq = os.path.join(LAB, 'texturas', 'corpo', nome + '_v01.png')
        if not os.path.exists(arq):
            return
        img = bpy.data.images.load(arq); img.name = nome
    for m in bpy.data.materials:
        if m.name.startswith('mat:pele_corpo') and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE':
                    n.image = img
