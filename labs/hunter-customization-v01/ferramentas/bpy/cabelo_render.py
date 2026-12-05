"""Renderização das lâminas de cabelos e barbas (Workbench, textura). A cor do cabelo é a rampa real de
src/aparencia/cor.js (renders/cabelos/cores_9.json, gerado por node) aplicada à luminância (R) da textura capilar,
exatamente como o shader: cor = rampa(R), amostrada com filtro linear e borda presa."""
import os, math, json
import bpy
import numpy as np
import wh

CORES = os.path.join(wh.LAB, 'renders', 'cabelos', 'cores_9.json')


def cores():
    return json.load(open(CORES, encoding='utf-8'))['cores']


def textura_colorida(familia, cor):
    nome = f'{familia}:{cor["id"]}'
    img = bpy.data.images.get(nome)
    if img:
        return img
    src = bpy.data.images.get('src:' + familia)
    if src is None:
        src = bpy.data.images.load(os.path.join(wh.LAB, 'texturas', 'materiais', familia + '.png'))
        src.name = 'src:' + familia
        src.colorspace_settings.name = 'Non-Color'
    w, h = src.size
    R = np.array(src.pixels[:], np.float32).reshape(h, w, 4)[:, :, 0]
    r = np.array(cor['rampa'], np.float32).reshape(32, 4)[:, :3] / 255.0
    x = np.clip(R * 32 - 0.5, 0, 31)
    i = np.floor(x).astype(int); f = (x - i)[..., None]; j = np.minimum(i + 1, 31)
    rgb = r[i] * (1 - f) + r[j] * f
    px = np.concatenate([rgb, np.ones((h, w, 1), np.float32)], 2)
    img = bpy.data.images.new(nome, w, h, alpha=False)
    img.pixels = px.ravel()
    return img


def escala_u(ob, k):
    """Aplica escalaUV a u (como o runtime faz nas camadas de cabelo); só na cópia renderizada."""
    uv = ob.data.uv_layers[0]
    a = np.zeros(len(uv.data) * 2, np.float32); uv.data.foreach_get('uv', a)
    a[0::2] *= k; uv.data.foreach_set('uv', a)
    for i, l in enumerate(ob.data.uv_layers):
        l.active_render = (i == 0)
    ob.data.uv_layers.active_index = 0


def aplicar(ob, img):
    """Material de prévia com a textura colorida (Workbench mostra o nó de imagem ativo)."""
    m = bpy.data.materials.new('prev:' + img.name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
    nt.links.new(tx.outputs['Color'], bsdf.inputs['Base Color'])
    nt.nodes.active = tx
    m.use_backface_culling = True
    ob.data.materials.clear()
    ob.data.materials.append(m)
    return m


def cena(fundo=(0.62, 0.64, 0.66)):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_cavity = False
    sh.show_backface_culling = True; sh.show_object_outline = False
    if sc.world is None:
        sc.world = bpy.data.worlds.new('W')
    sc.world.color = fundo
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    return sc


def vistas(angulos, zc, esc, lado, xc=0.0):
    """Renderiza vistas ortográficas centradas em (xc, 0, zc); devolve arrays (lado, lado, 4)."""
    sc = bpy.context.scene
    cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = esc
    cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.resolution_x = lado; sc.render.resolution_y = lado
    tmp = os.path.join(wh.LAB, 'renders', '_tmp_cab.png')
    out = []
    for ang in angulos:
        r = math.radians(ang)
        cam.location = (xc - math.sin(r) * 3, -math.cos(r) * 3, zc)
        cam.rotation_euler = (math.radians(90), 0, -r)
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(tmp)
        out.append(np.array(im.pixels[:], np.float32).reshape(lado, lado, 4)); bpy.data.images.remove(im)
    os.remove(tmp)
    bpy.data.objects.remove(cam); bpy.data.cameras.remove(cam_d)
    return out


def salvar(folha, saida):
    o = bpy.data.images.new('folha', folha.shape[1], folha.shape[0], alpha=False)
    o.pixels = np.ascontiguousarray(folha).ravel()
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    o.filepath_raw = saida; o.file_format = 'PNG'; o.save()
    bpy.data.images.remove(o)


def faixa(cor_rgb, altura, largura):
    return np.tile(np.array(list(cor_rgb) + [1.0], np.float32), (altura, largura, 1))
