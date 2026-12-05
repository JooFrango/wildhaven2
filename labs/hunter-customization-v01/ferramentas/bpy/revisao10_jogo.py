"""Agente 10 (revisão artística das roupas F4): lâminas na câmera de jogo e close-ups em pose, a partir dos GLBs
exportados de roupas/*/ sobre base/base-parametrica_v01_lod0.glb, com o culling por camada/região de roupas_render.py
e clipes do V05 aplicados ao esqueleto (mesmos 19 ossos).
Uso: blender -b --factory-startup -P revisao10_jogo.py -- <saida.png> jogo <A|B> <frente|costas> <clipe> <quadro>
     blender ... -- <saida.png> close <clipe> <quadro> <zmin> <zmax> <vistas,sep,virg> <conjunto> [<conjunto> ...]
Conjunto = cam,cal,bot,luv,sexo,tipo (ids sem _v01; '-' omite). Saída determinística (Workbench, sem aleatório)."""
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector
import wh

LOTES = {
    'A': ['tunica_longa,bombacha,mocassim,faixas,m,atletico', 'gibao_leve,couro_justa,couro_alta,couro_curta,f,atletico',
          'regata_couro,remendos,perneira,bracadeira,m,musculoso', 'pelagem_curta,pele,pele,pele,f,robusto',
          'tunica_linho,linho_larga,sandalia_tiras,sem_dedos,m,magro'],
    'B': ['manga_longa_la,la_grossa,montaria,mitene_la,f,magro', 'couro_laco,trabalho_bolsos,cravos,manopla_couro,m,pesado',
          'mangas_enroladas,curta_expedicao,deserto_faixa,arqueiro,f,musculoso', 'canhamo,canhamo_reforcada,couro_cru,trabalho,m,robusto',
          'bata_cordao,perneiras,cano_curto,punho_dobrado,f,pesado'],
}
PREF = ('cam_', 'cal_', 'bot_', 'luv_')
BIB = json.load(open(os.path.join(wh.LAB, 'materiais', 'biblioteca.json'), encoding='utf-8'))
CAMADA = {c['familia']: c for c in BIB['camadas']}
# mesma tinta de prévia de roupas_render.py (cor por família)
TINTA = {'couro_curtido': (0.45, 0.28, 0.16), 'couro_cru': (0.62, 0.48, 0.32), 'couro_escuro': (0.22, 0.14, 0.10),
         'couro_rustico': (0.40, 0.30, 0.20), 'linho': (0.80, 0.74, 0.60), 'la': (0.42, 0.45, 0.52),
         'algodao_grosso': (0.55, 0.52, 0.44), 'feltro': (0.50, 0.20, 0.16), 'canhamo': (0.52, 0.50, 0.34),
         'acolchoado': (0.66, 0.60, 0.48), 'pelagem_curta': (0.55, 0.42, 0.28), 'pelagem_longa': (0.70, 0.62, 0.50),
         'pelagem_malhada': (0.60, 0.50, 0.40), 'metal_fosco': (0.55, 0.56, 0.58), 'costura': (0.30, 0.24, 0.18),
         'remendo': (0.35, 0.40, 0.30), 'faixas_borda': (0.60, 0.25, 0.20), 'tear': (0.35, 0.30, 0.45)}
imgs = {}
def textura(fam):
    if fam not in imgs:
        c = CAMADA[fam]
        im = bpy.data.images.load(os.path.join(wh.LAB, c['arquivo']))
        px = np.array(im.pixels[:], np.float32).reshape(-1, 4)
        t = np.array(TINTA.get(fam, (0.6, 0.6, 0.6)), np.float32)
        lum = px[:, 0:1] if c['tipo'] != 'estampa' else (0.55 + 0.45 * px[:, 2:3])
        out = bpy.data.images.new('t_' + fam, im.size[0], im.size[1])
        out.pixels = np.concatenate([np.clip(lum * 1.6 * t, 0, 1), np.ones_like(lum)], 1).ravel()
        bpy.data.images.remove(im); imgs[fam] = out
    return imgs[fam]

def preparar_peca(o):
    me = o.data; uv = me.uv_layers[0]
    for f in me.polygons:
        fam = me.materials[f.material_index].name[4:].split('.')[0]
        k = CAMADA[fam]['escalaUV']
        for li in f.loop_indices:
            u, v = uv.data[li].uv
            uv.data[li].uv = (u * k, v) if CAMADA[fam]['tipo'] == 'cabelo' else (u * k, v * k)
    me.uv_layers.active = uv
    for m in me.materials:
        m.use_nodes = True; nt = m.node_tree
        for n in list(nt.nodes): nt.nodes.remove(n)
        out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = textura(m.name[4:].split('.')[0])
        nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
        nt.nodes.active = tx

malha = lambda os_: [o for o in os_ if o.type == 'MESH' and o.data.materials]

def montar(spec, x, acao, quadro):
    cam, cal, bot, luv, sexo, tipo = spec.split(',')
    novos = wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb'))
    arm = [o for o in novos if o.type == 'ARMATURE'][0]; base = malha(novos)[0]
    for o in novos:
        if o.type == 'MESH' and not o.data.materials: o.hide_render = True
    itens = [(base, 0, set())]
    for pre, nome in zip(PREF, (cam, cal, bot, luv)):
        if nome == '-': continue
        pid = pre + nome + '_v01'
        g = os.path.join(wh.LAB, 'roupas', pid, pid + '_lod0.glb')
        man = json.load(open(os.path.join(wh.LAB, 'roupas', pid, 'manifest.json'), encoding='utf-8'))
        ps = wh.importar(g); p = malha(ps)[0]
        for o in ps:
            if o.type == 'MESH' and not o.data.materials: o.hide_render = True
            if o.type == 'ARMATURE':  # religa a peça ao esqueleto do conjunto
                for c in o.children:
                    for md in c.modifiers:
                        if md.type == 'ARMATURE': md.object = arm
                    mw = c.matrix_world.copy(); c.parent = arm; c.matrix_world = mw
                bpy.data.objects.remove(o)
        preparar_peca(p); itens.append((p, man['camada'], set(man['regioesOcultas'])))
    for o, c, _ in itens:  # culling do runtime
        ocultas = {r for _, c2, rs in itens if c2 > c for r in rs}
        if ocultas:
            bm = bmesh.new(); bm.from_mesh(o.data); lay = bm.loops.layers.uv[1]
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if round(f.loops[0][lay].uv[0]) in ocultas], context='FACES_ONLY')
            bm.to_mesh(o.data); bm.free()
        if o.data.shape_keys:
            kb = o.data.shape_keys.key_blocks
            for k in kb[1:]: k.value = 0.0
            if sexo == 'f' and 'corpo_sexo_feminino' in kb: kb['corpo_sexo_feminino'].value = 1.0
            n = f'corpo_{sexo}_{tipo}'
            if tipo != 'atletico' and n in kb: kb[n].value = 1.0
    arm.location.x += x
    arm.data.pose_position = 'POSE'
    if acao:
        ad = arm.animation_data_create(); ad.action = acao
        if hasattr(ad, 'action_slot') and getattr(acao, 'slots', None): ad.action_slot = acao.slots[0]
    return [o for o, _, _ in itens]

wh.limpar()
a = wh.args(); saida, modo = a[0], a[1]
v05 = wh.importar(wh.V05)
for o in v05: bpy.data.objects.remove(o)
for ac in bpy.data.actions: ac.use_fake_user = True
sc = bpy.context.scene
try: sc.render.engine = 'BLENDER_WORKBENCH'
except TypeError: pass
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_cavity = False
sc.world = bpy.data.worlds.new('W'); sc.world.color = (0.62, 0.64, 0.66)

if modo == 'jogo':
    lote, vista, clipe, quadro = a[2], a[3], a[4], int(a[5])
    acao = bpy.data.actions.get(clipe) if clipe != 'repouso' else None
    for i, s in enumerate(LOTES[lote]): montar(s, (i - 2) * 1.25, acao, quadro)
    sc.frame_set(quadro)
    cd = bpy.data.cameras.new('c'); cd.sensor_fit = 'VERTICAL'; cd.angle = math.radians(50)
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    sinal = -1 if vista == 'frente' else 1  # personagens olham para -Y
    cam.location = Vector((1.2, sinal * 5.0, 2.4)); alvo = Vector((0, 0, 1.0))
    cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    sc.render.filepath = os.path.abspath(saida); sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
else:
    clipe, zmin, zmax, vistas = a[2], float(a[4]), float(a[5]), tuple(int(v) for v in a[6].split(','))
    acao = bpy.data.actions.get(clipe) if clipe != 'repouso' else None
    quadro = int(a[3]) if '.' not in a[3] else round(acao.frame_range[0] + float(a[3]) * (acao.frame_range[1] - acao.frame_range[0]))
    linhas, tmp = [], os.path.abspath(saida) + '.c.png'
    for s in a[7:]:
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        montar(s, 0.0, acao, quadro); sc.frame_set(quadro)
        wh.lamina(tmp, vistas=vistas, lado=420, recorte=(zmin, zmax))
        im = bpy.data.images.load(tmp)
        linhas.append(np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], 4)); bpy.data.images.remove(im)
    os.remove(tmp)
    folha = np.concatenate(linhas[::-1], 0)
    o = bpy.data.images.new('lam', folha.shape[1], folha.shape[0]); o.pixels = folha.ravel()
    o.filepath_raw = os.path.abspath(saida); o.file_format = 'PNG'; o.save()
print('LAMINA', saida)
