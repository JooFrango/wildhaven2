"""Biblioteca de construção de peças de roupa sobre a Base Paramétrica (agentes 06A/06B/06C).
Uma peça = casca da superfície do corpo nas regiões que cobre, cortada em planos, afastada pela folga da camada,
com caimento (folga variável), dobras de baixa frequência, bainhas com espessura, golas/punhos/faixas e extras
(bolsos, cordões, remendos, pelagem, cravos). Depois: UV em metros (projeção cilíndrica por membro),
transferência de pesos, morphs de corpo e região, e canal de cor por face (A/B/C = material 0/1/2)."""
import math, os, sys, json
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(__file__))
import wh, transferir

REG = json.load(open(os.path.join(wh.LAB, 'contratos', 'regioes.json'), encoding='utf-8'))
NOMES = REG['regioes']
MORPHS = json.load(open(os.path.join(wh.LAB, 'contratos', 'morphs.json'), encoding='utf-8'))
BIB = json.load(open(os.path.join(wh.LAB, 'materiais', 'biblioteca.json'), encoding='utf-8'))
FAMILIAS = {c['familia'] for c in BIB['camadas']}
FONTE_BLEND = os.path.join(wh.LAB, 'base', 'base-parametrica_v01_fonte.blend')


def rid(nomes):
    out = []
    for n in nomes:
        if n.endswith('_*'):
            out += [NOMES.index(n[:-2] + '_e'), NOMES.index(n[:-2] + '_d')]
        else:
            out.append(NOMES.index(n))
    return sorted(set(out))


class Corpo:
    """Base em repouso: malha, normais suaves, BVH, armadura e Fonte de transferência."""
    def __init__(self):
        bpy.ops.wm.open_mainfile(filepath=FONTE_BLEND)
        self.arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
        self.obj = bpy.data.objects['HunterBase']
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and o is not self.obj:
                bpy.data.objects.remove(o)
        self.obj.hide_set(False)
        self.fonte = transferir.Fonte(self.obj)
        me = self.obj.data
        self.reg = np.array([me.attributes['regiao'].data[i].value for i in range(len(me.polygons))])
        self.P = self.fonte.P
        self.N = np.array([v.normal[:] for v in me.vertices])
        self.faces = [list(f.vertices) for f in me.polygons]
        self.bvh = BVHTree.FromPolygons([Vector(p) for p in self.P], self.faces)
        self.J = {b.name: np.array((self.arm.matrix_world @ b.head_local)[:]) for b in self.arm.data.bones}

    def normal_em(self, p):
        loc, n, fi, d = self.bvh.find_nearest(Vector(p))
        ids = self.faces[fi]
        w = np.array([1.0 / (np.linalg.norm(self.P[i] - p) + 1e-4) for i in ids])
        nn = (self.N[ids] * w[:, None]).sum(0)
        return nn / np.linalg.norm(nn), np.array(loc[:]), fi


# ---------------- construção da casca ----------------
def casca(C, regioes_sel, cortes, nome='peca'):
    """Faces do corpo nas regiões selecionadas, cortadas em planos. cortes: [(eixo, 'max'|'min', valor)],
    eixo 'x','y','z' ou 'ax' (|x|, simétrico). Devolve bmesh com as posições do corpo (sem folga)."""
    sel = set(rid(regioes_sel))
    bm = bmesh.new()
    vmap = {}
    for fi, f in enumerate(C.faces):
        if C.reg[fi] not in sel:
            continue
        vs = []
        for i in f:
            if i not in vmap:
                vmap[i] = bm.verts.new(C.P[i])
            vs.append(vmap[i])
        try:
            bm.faces.new(vs)
        except ValueError:
            pass
    bm.verts.ensure_lookup_table()
    for corte in cortes:
        # corta as arestas no plano e apaga os vértices do lado removido (bisect com clear_* não serve para |x|)
        for co, no in _planos(corte):
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=co, plane_no=no)
        fora = [v for v in bm.verts if _remove(corte, v.co)]
        bmesh.ops.delete(bm, geom=fora, context='VERTS')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    # remove fragmentos soltos (ilhas com menos de 6 faces)
    ilhas = _ilhas(bm)
    for ilha in ilhas:
        if len(ilha) < 6:
            bmesh.ops.delete(bm, geom=list(ilha), context='FACES')
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return bm


def _planos(corte):
    eixo, a, b = corte
    if eixo == 'ax':
        return [((b, 0, 0), (1, 0, 0)), ((-b, 0, 0), (1, 0, 0))]
    if eixo == 'v':  # decote em V: ('v', (z0, k), ymax)
        z0, k = a
        return [((0, 0, z0), (-k, 0, 1)), ((0, 0, z0), (k, 0, 1))]
    if eixo in ('p', 'pm'):
        out = [(tuple(a), tuple(b))]
        if eixo == 'pm':
            out.append(((-a[0], a[1], a[2]), (-b[0], b[1], b[2])))
        return out
    k = 'xyz'.index(eixo); co = [0, 0, 0]; no = [0, 0, 0]; co[k] = b; no[k] = 1
    return [(tuple(co), tuple(no))]


def _remove(corte, p, eps=1e-5):
    """Cortes: ('z'|'x'|'y', 'max'|'min', valor) mantém <= ou >= valor; ('ax', ...) idem para |x|;
    ('p', co, no) remove o lado para onde a normal aponta; ('pm', co, no) idem e o espelho em X."""
    eixo, a, b = corte
    if eixo == 'v':
        return p[2] > a[0] + a[1] * abs(p[0]) + eps and p[1] < b
    if eixo in ('p', 'pm'):
        fora = (Vector(p) - Vector(a)).dot(Vector(b)) > eps
        if eixo == 'pm':
            fora = fora or (Vector(p) - Vector((-a[0], a[1], a[2]))).dot(Vector((-b[0], b[1], b[2]))) > eps
        return fora
    x = abs(p[0]) if eixo == 'ax' else p['xyz'.index(eixo)]
    return x > b + eps if a == 'max' else x < b - eps


def canonizar(bm):
    """Ordem canônica de vértices e faces (e início do laço de cada triângulo). Operadores do BMesh usam hash por
    ponteiro e a lista livre do mempool, então a ordem dos elementos varia entre execuções com a mesma geometria."""
    r = lambda v: tuple(round(c, 5) for c in v)
    chave = lambda v: (r(v.co), tuple(sorted(r(e.other_vert(v).co) for e in v.link_edges)),
                       tuple(sorted((f.material_index, r(f.calc_center_median())) for f in v.link_faces)))
    ordem = sorted(bm.verts, key=chave)
    pos = {v: i for i, v in enumerate(ordem)}
    bm.verts.sort(key=lambda v: pos[v])  # sort() do BMesh só aceita chave numérica
    bm.verts.index_update()
    for f in list(bm.faces):  # triângulo começando pelo menor índice, sem mudar a orientação
        vs = [v.index for v in f.verts]
        k = vs.index(min(vs))
        if k:
            camadas = bm.loops.layers.uv.values()
            uvs = [[l[u].uv.copy() for u in camadas] for l in f.loops]
            novos_v, mat, liso = [f.verts[(k + i) % 3] for i in range(3)], f.material_index, f.smooth
            bm.faces.remove(f)
            novo = bm.faces.new(novos_v)
            novo.material_index, novo.smooth = mat, liso
            for i, l in enumerate(novo.loops):
                for u, lay in enumerate(camadas):
                    l[lay].uv = uvs[(k + i) % 3][u]
    ordem = sorted(bm.faces, key=lambda f: (f.material_index, tuple(v.index for v in f.verts)))
    pos = {f: i for i, f in enumerate(ordem)}
    bm.faces.sort(key=lambda f: pos[f])
    bm.faces.index_update()


def _ilhas(bm):
    # listas em ordem de índice: set de BMFace itera por endereço de memória, e apagar nessa ordem muda a ordem
    # das faces criadas depois (lista livre do mempool) -> SHA-256 diferente a cada execução
    bm.faces.index_update()
    vistos, out = set(), []
    for f in bm.faces:
        if f in vistos:
            continue
        pilha, ilha = [f], set()
        while pilha:
            g = pilha.pop()
            if g in ilha:
                continue
            ilha.add(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in ilha:
                        pilha.append(h)
        vistos |= ilha
        out.append(sorted(ilha, key=lambda f: f.index))
    return out


def afastar(C, bm, folga_fn):
    """Move cada vértice ao longo da normal suave do corpo: folga_fn(p, n) em metros (caimento variável)."""
    for v in bm.verts:
        p = np.array(v.co[:])
        n, loc, _ = C.normal_em(p)
        v.co = Vector(loc + n * folga_fn(p, n))


def dobras(bm, C, amp, escala=0.09, semente=0.0, mascara=None):
    """Dobras de baixa frequência ao longo da normal (determinístico, função da posição).
    mascara(p) -> 0..1 desliga as dobras onde outra peça encosta (cintura sob a camisa, cano da bota)."""
    for v in bm.verts:
        p0 = np.array(v.co[:])
        k = mascara(p0) if mascara else 1.0
        if k <= 0:
            continue
        p = p0 / escala + semente
        r = (math.sin(p[0] * 1.7 + p[2] * 2.3) + math.sin(p[1] * 2.9 - p[2] * 1.3 + 1.1) + 0.6 * math.sin(p[2] * 4.1 + p[0] * 0.7)) / 2.6
        n, _, _ = C.normal_em(p0)
        v.co += Vector(n * amp * r * k)


def bordas(bm):
    """Laços de borda (arestas com uma face), ordenados."""
    # ordem canônica (coordenadas): a ordem de bm.edges varia entre execuções e, em vértices com 3+ arestas livres,
    # a escolha da próxima aresta mudaria a partição dos laços
    ck = lambda e: tuple(sorted(tuple(round(c, 5) for c in v.co) for v in e.verts))
    livres = sorted((e for e in bm.edges if len(e.link_faces) == 1), key=ck)
    laços, usados = [], set()
    for e0 in livres:
        if e0 in usados:
            continue
        laço = [e0]; usados.add(e0)
        v = max(e0.verts, key=lambda x: tuple(round(c, 5) for c in x.co))
        while True:
            prox = sorted((e for e in v.link_edges if len(e.link_faces) == 1 and e not in usados), key=ck)
            if not prox:
                break
            e = prox[0]; usados.add(e); laço.append(e)
            v = e.other_vert(v)
        laços.append(laço)
    return laços


def centro_laço(laço):
    vs = list(dict.fromkeys(v for e in laço for v in e.verts))  # ordem do laço: soma em ponto flutuante reprodutível
    return sum((v.co for v in vs), Vector()) / len(vs), vs


def bainha(bm, C, larg=0.012, esp=0.004, mat=0, filtro=None, para_fora=0.0):
    """Espessura na borda: dobra a borda para dentro (aba interna) e, opcionalmente, uma faixa externa (punho/barra).
    filtro(centro) -> bool escolhe quais bordas recebem a bainha. mat: material das faces novas."""
    novas = []
    for laço in bordas(bm):
        c, vs = centro_laço(laço)
        if filtro and not filtro(np.array(c[:])):
            continue
        ext = bmesh.ops.extrude_edge_only(bm, edges=laço)
        nv = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]
        nf = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMFace)]
        for v in nv:
            n, _, _ = C.normal_em(np.array(v.co[:]))
            v.co -= Vector(n * esp)
        for f in nf:
            f.material_index = mat
        novas += nf
        if para_fora:
            # faixa externa: anel deslocado para fora logo acima da borda (punho, barra, gola)
            for v in vs:
                n, _, _ = C.normal_em(np.array(v.co[:]))
                v.co += Vector(n * para_fora)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return novas


def faixa_em_anel(bm_dest, C, eixo, centro, raio_fn, z0, z1, segs=10, aneis=2, mat=1, folga=0.0, alcance=0.12):
    """Anel/faixa em torno de um membro (perneira enrolada, faixa, braçadeira, manga enrolada).
    eixo: vetor unitário do membro; centro: ponto no eixo em t=0; t de z0 a z1 (m) ao longo do eixo.
    Raio = distância do eixo à pele (raio lançado de fora, até 'alcance') + folga + raio_fn(t) (volume extra)."""
    eixo = np.asarray(eixo, float); eixo /= np.linalg.norm(eixo)
    a = np.cross(eixo, [0, 0, 1] if abs(eixo[2]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a)
    b = np.cross(eixo, a)
    linhas = []
    for k in range(aneis):
        t = z0 + (z1 - z0) * k / (aneis - 1)
        anel = []
        for s in range(segs):
            ang = 2 * math.pi * s / segs
            d = math.cos(ang) * a + math.sin(ang) * b
            p0 = np.asarray(centro) + eixo * t
            # raio = distância até a superfície do corpo nessa direção + folga
            hit = C.bvh.ray_cast(Vector(p0 + d * alcance), Vector(-d), alcance)
            r = (alcance - hit[3]) if hit[0] else 0.05
            anel.append(bm_dest.verts.new(p0 + d * (r + folga + raio_fn(t))))
        linhas.append(anel)
    for k in range(aneis - 1):
        for s in range(segs):
            a0, a1 = linhas[k][s], linhas[k][(s + 1) % segs]
            b0, b1 = linhas[k + 1][s], linhas[k + 1][(s + 1) % segs]
            f = bm_dest.faces.new((a0, a1, b1, b0)); f.material_index = mat
    return linhas


def caixa(bm, centro, eixos, meias, mat=1):
    """Caixa orientada (bolsos, fivelas, placas). eixos: 3 vetores; meias: meias-dimensões."""
    c = np.asarray(centro, float)
    vs = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                vs.append(bm.verts.new(c + sx * meias[0] * np.asarray(eixos[0]) + sy * meias[1] * np.asarray(eixos[1]) + sz * meias[2] * np.asarray(eixos[2])))
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        f = bm.faces.new([vs[i] for i in q]); f.material_index = mat
    return vs


def cravos(bm, C, pontos, alt=0.012, raio=0.006, mat=2):
    """Pirâmides pequenas apontando para fora da superfície (cravos, presilhas)."""
    for p in pontos:
        n, loc, _ = C.normal_em(np.asarray(p, float))
        a = np.cross(n, [0, 0, 1] if abs(n[2]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(n, a)
        base = [bm.verts.new(loc + n * 0.002 + raio * (math.cos(t) * a + math.sin(t) * b)) for t in (0, 2.09, 4.19)]
        topo = bm.verts.new(loc + n * (alt + 0.002))
        for i in range(3):
            f = bm.faces.new((base[i], base[(i + 1) % 3], topo)); f.material_index = mat


def pelagem(bm, C, laço_filtro, comp=0.02, mat=1):
    """Franja de pelo nas bordas escolhidas: dentes triangulares para fora/baixo."""
    for laço in bordas(bm):
        c, vs = centro_laço(laço)
        if not laço_filtro(np.array(c[:])):
            continue
        for e in laço:
            a, b = e.verts
            m = (a.co + b.co) / 2
            n, _, _ = C.normal_em(np.array(m[:]))
            ponta = bm.verts.new(m + Vector(n * comp * 0.6) + Vector((0, 0, -comp * 0.5)))
            f = bm.faces.new((a, b, ponta)); f.material_index = mat


# ---------------- UV em metros ----------------
def uv_metros(C, obj, classe=None):
    """UV 'UV' proporcional a metros (1,0 = 2 m, como o corpo; o shader multiplica por escalaUV): tronco e pernas -> (ângulo * raio, z); braços -> (ângulo * raio, |x|); pés -> (x, y).
    Costura da projeção cilíndrica nas costas/face interna; faces que cruzam a costura são corrigidas."""
    me = obj.data
    uv = me.uv_layers.get('UV') or me.uv_layers.new(name='UV')
    me.uv_layers.active = uv
    yc = lambda z: float(np.interp(z, [0.7, 1.0, 1.3, 1.45], [0.0, 0.01, 0.02, 0.02]))
    for f in me.polygons:
        c = np.array(f.center[:])
        tipo = 'tronco'
        if abs(c[0]) > 0.22 and c[2] > 1.05:
            tipo = 'braco'
        elif c[2] < 0.78 and abs(c[0]) > 0.02:
            tipo = 'pe' if c[2] < 0.10 and f.normal.z < -0.5 else 'perna'
        if classe:
            tipo = classe(c, f.normal) or tipo
        coords = []
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            if tipo == 'braco':
                ang = math.atan2(p.z - 1.28, p.y - 0.06); coords.append([ang * 0.05, abs(p.x)])
            elif tipo == 'perna':
                cx = 0.13 if p.x > 0 else -0.13
                ang = math.atan2(p.x - cx, -(p.y - 0.02)); coords.append([ang * 0.075, p.z])
            elif tipo == 'pe':
                coords.append([p.x, p.y])
            else:
                ang = math.atan2(p.x, -(p.y - yc(p.z))); coords.append([ang * 0.15, p.z])
        if tipo in ('braco', 'perna', 'tronco'):
            per = 2 * math.pi * {'braco': 0.05, 'perna': 0.075, 'tronco': 0.15}[tipo]
            us = [q[0] for q in coords]
            if max(us) - min(us) > per / 2:
                coords = [[q[0] + (per if q[0] < 0 else 0), q[1]] for q in coords]
        for li, q in zip(f.loop_indices, coords):
            uv.data[li].uv = (q[0] * 0.5, q[1] * 0.5)  # convenção da biblioteca: UV 1,0 = 2 m (256 px/m em 512)


# ---------------- finalização ----------------
def materiais(obj, familias):
    me = obj.data
    me.materials.clear()
    for fam in familias:
        assert fam in FAMILIAS, fam
        m = bpy.data.materials.get('mat:' + fam) or bpy.data.materials.new('mat:' + fam)
        m.use_backface_culling = True
        m.diffuse_color = (0.6, 0.55, 0.5, 1)
        me.materials.append(m)


def canais(obj):
    """TEXCOORD_1.y = canal de cor = índice do material (0 A, 1 B, 2 C)."""
    me = obj.data
    uvr = me.uv_layers['REGIAO']
    for f in me.polygons:
        for li in f.loop_indices:
            uvr.data[li].uv = (uvr.data[li].uv[0], 1.0 - float(min(f.material_index, 2)))  # glTF grava 1 - v
    me.uv_layers.active = me.uv_layers['UV']
    me.uv_layers['UV'].active_render = True


def para_objeto(C, bm, nome, familias):
    me = bpy.data.meshes.new(nome)
    obj = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = C.arm
    materiais(obj, familias)  # antes do to_mesh: materials.clear() zera material_index
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # normais para fora, por ilha (casca, anéis, remendos e caixas são ilhas separadas): voto contra a normal do corpo
    for ilha in _ilhas(bm):
        voto = sum(Vector(C.normal_em(np.array(f.calc_center_median()[:]))[0]).dot(f.normal) * f.calc_area() for f in ilha)
        if voto < 0:
            bmesh.ops.reverse_faces(bm, faces=list(ilha))
    canonizar(bm)
    bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return obj


def finalizar(C, obj, suavizar=2, ossos_fixos=None, classe=None):
    uv_metros(C, obj, classe)
    criados = transferir.transferir(C.fonte, obj, morphs=MORPHS['corpo'], pesos=True, regiao=True,
                                    suavizar=suavizar, ossos_fixos=ossos_fixos)
    corrigir_morphs(C, obj)
    canais(obj)
    mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = C.arm
    return criados


def lod1(C, obj, fracao=0.5, suavizar=2, ossos_fixos=None):
    o = obj.copy(); o.data = obj.data.copy(); o.name = obj.name + '_lod1'
    bpy.context.scene.collection.objects.link(o)
    o.shape_key_clear(); o.modifiers.clear()
    o.vertex_groups.clear()  # transferir refaz os pesos
    _decimar_limpo(o, fracao)
    transferir.transferir(C.fonte, o, morphs=MORPHS['corpo'], pesos=True, regiao=True, suavizar=suavizar, ossos_fixos=ossos_fixos)
    garantir_folga(C, o, 0.003)
    corrigir_morphs(C, o)
    canais(o)
    m = o.modifiers.new('Armature', 'ARMATURE'); m.object = C.arm
    return o


def cobertura(C, obj, regioes_ocultas, alcance=0.05):
    """Fração de vértices do corpo nas regiões ocultas que NÃO ficam cobertos: raio ao longo da normal
    do corpo que não encontra a peça até 'alcance'. Peça em repouso, morphs zerados."""
    me = obj.data
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [list(f.vertices) for f in me.polygons])
    ocultas = set(regioes_ocultas)
    vs = sorted({i for fi, f in enumerate(C.faces) if C.reg[fi] in ocultas for i in f})
    falhas = []
    for i in vs:
        p = C.P[i]; n = C.N[i]
        hit = bvh.ray_cast(Vector(p - n * 0.001), Vector(n), alcance)
        if hit[0] is None:
            falhas.append(i)
    return {'verticesTestados': len(vs), 'descobertos': len(falhas),
            'fracaoDescoberta': round(len(falhas) / max(len(vs), 1), 4),
            'exemplos': [[round(float(c), 3) for c in C.P[i]] for i in falhas[:5]]}


def exportar_item(C, obj, o1, pasta, id_):
    os.makedirs(pasta, exist_ok=True)
    out = {}
    for nivel, o in ((0, obj), (1, o1)):
        for x in bpy.context.scene.objects:
            x.select_set(False)
        cam = os.path.join(pasta, f'{id_}_lod{nivel}.glb')
        wh.exportar(cam, objetos=[C.arm, o], morphs=True, extras=False)
        out[f'lod{nivel}'] = {'arquivo': os.path.basename(cam), 'sha256': wh.sha256(cam), 'bytes': os.path.getsize(cam),
                              'triangulos': len(o.data.polygons),
                              'morphs': [k.name for k in o.data.shape_keys.key_blocks[1:]] if o.data.shape_keys else []}
    return out


def estender(bm, C, filtro, direcao, passos, dl, cresc=0.0, folga=0.008, alcance=0.4, mat=None, eixo_c=None):
    """Prolonga as bordas escolhidas (filtro(centro) -> bool) na direção dada: 'passos' anéis a cada dl metros,
    abrindo cresc metros por metro a partir do eixo do laço. Nunca entra no corpo: o raio mínimo é a pele
    (raio lançado de fora até o eixo) + folga. Saias, mangas largas, canos de bota e punhos.
    eixo_c(centro) opcional devolve o ponto do eixo (ex.: centro do quadril para saias)."""
    dirv = np.asarray(direcao, float); dirv /= np.linalg.norm(dirv)
    for laço in bordas(bm):
        c, vs = centro_laço(laço)
        c = np.array(c[:])
        if not filtro(c):
            continue
        atual = laço
        eixo = np.asarray(eixo_c(c), float) if eixo_c else c
        for k in range(passos):
            ext = bmesh.ops.extrude_edge_only(bm, edges=atual)
            nv = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]
            for v in nv:
                p = np.array(v.co[:]) + dirv * dl
                rad = p - eixo; rad -= dirv * rad.dot(dirv)
                r = np.linalg.norm(rad); rh = rad / max(r, 1e-6)
                r += cresc * dl
                base = eixo + dirv * (p - eixo).dot(dirv)
                hit = C.bvh.ray_cast(Vector(base + rh * alcance), Vector(-rh), alcance)
                if hit[0] is not None:
                    r = max(r, alcance - hit[3] + folga)
                v.co = Vector(base + rh * r)
            if mat is not None:
                for g in ext['geom']:
                    if isinstance(g, bmesh.types.BMFace):
                        g.material_index = mat
            atual = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMEdge) and all(x in nv for x in g.verts)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


def decimar(obj, alvo):
    """Decimação simétrica até ~alvo triângulos (antes da UV e da transferência)."""
    n = len(obj.data.polygons)
    if n <= alvo:
        return
    bpy.context.view_layer.objects.active = obj
    for x in bpy.context.scene.objects:
        x.select_set(x == obj)
    _decimar_limpo(obj, alvo / n)


def malha_limpa(obj):
    """Recria a malha só com posição, faces, material, suavização e UVs. O DECIMATE (COLLAPSE) do Blender 5.3
    dá resultados diferentes entre processos sobre a malha vinda do bm.to_mesh (mesma geometria e ordem),
    e é estável sobre a malha recriada: medido em 5 execuções (F10, determinismo)."""
    velho = obj.data
    novo = bpy.data.meshes.new(velho.name)
    novo.from_pydata([v.co[:] for v in velho.vertices], [], [p.vertices[:] for p in velho.polygons])
    for m in velho.materials:
        novo.materials.append(m)
    novo.polygons.foreach_set('material_index', [p.material_index for p in velho.polygons])
    novo.polygons.foreach_set('use_smooth', [p.use_smooth for p in velho.polygons])
    for uv in velho.uv_layers:
        dest = novo.uv_layers.new(name=uv.name)
        dest.data.foreach_set('uv', [c for l in uv.data for c in l.uv])
    obj.data = novo; bpy.data.meshes.remove(velho); novo.name = obj.name


def _decimar_limpo(obj, razao):
    malha_limpa(obj)
    bpy.context.view_layer.objects.active = obj
    for x in bpy.context.scene.objects:
        x.select_set(x == obj)
    d = obj.modifiers.new('dec', 'DECIMATE'); d.decimate_type = 'COLLAPSE'; d.ratio = razao
    d.use_symmetry = True; d.symmetry_axis = 'X'
    bpy.ops.object.modifier_apply(modifier='dec')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')


def remendo(bm, C, centro, raio, esp=0.003, mat=1):
    """Remendo, bolso ou reforço conforme: copia as faces da peça perto de 'centro' e afasta 'esp' para fora."""
    c = Vector(centro)
    fs = [f for f in bm.faces if (f.calc_center_median() - c).length < raio]
    if not fs:
        return []
    dup = bmesh.ops.duplicate(bm, geom=fs)
    nv = [g for g in dup['geom'] if isinstance(g, bmesh.types.BMVert)]
    nf = [g for g in dup['geom'] if isinstance(g, bmesh.types.BMFace)]
    for v in nv:
        n, _, _ = C.normal_em(np.array(v.co[:]))
        v.co += Vector(n * esp)
    for f in nf:
        f.material_index = mat
    return nf


def anel(bm, C, j0, j1, s0, s1, extra=0.0, folga=0.006, mat=1, segs=10, alcance=0.12):
    """Faixa em volta de um membro entre as frações s0..s1 do segmento j0->j1 (nomes de osso ou pontos)."""
    a = C.J[j0] if isinstance(j0, str) else np.asarray(j0, float)
    b = C.J[j1] if isinstance(j1, str) else np.asarray(j1, float)
    L = np.linalg.norm(b - a)
    return faixa_em_anel(bm, C, b - a, a, lambda t: extra, s0 * L, s1 * L, segs=segs, aneis=2, mat=mat,
                         folga=folga, alcance=alcance)


def ponto_sup(C, x, z, frente=True, y=None, lado=None):
    """Ponto da pele visto de frente/costas (raio em y) ou do lado (raio em x, lado = +1/-1 a partir de y)."""
    if lado is None:
        o = Vector((x, -0.6 if frente else 0.6, z)); d = Vector((0, 1 if frente else -1, 0))
    else:
        o = Vector((lado * 0.6, y, z)); d = Vector((-lado, 0, 0))
    hit = C.bvh.ray_cast(o, d, 1.2)
    assert hit[0] is not None, (x, z, frente, y, lado)
    return np.array(hit[0][:])


def garantir_folga(C, obj, minimo=0.003):
    """Depois da decimação e das abas internas: nenhum vértice a menos de 'minimo' da pele (lado de fora)."""
    for v in obj.data.vertices:
        p = np.array(v.co[:])
        q, n, _, _ = C.bvh.find_nearest(Vector(p))
        n = np.array(n[:]); s = (p - np.array(q[:])) @ n
        if s < minimo:
            v.co = Vector(p + n * (minimo - s))


def corrigir_morphs(C, obj, minimo=0.003):
    """A transferência copia o delta do ponto mais próximo; em cintura e axila isso deixa a peça entrar no corpo
    nos extremos. Para cada morph de corpo (e sexo + tipo feminino juntos) empurra o shape key da peça para ficar
    a 'minimo' fora do corpo deformado. Só o lado +1 (o lado -1 de massa/gordura afina o corpo junto)."""
    kb = obj.data.shape_keys.key_blocks if obj.data.shape_keys else None
    if not kb:
        return 0
    base = np.array([v.co[:] for v in kb['Basis'].data])
    D = {k.name: np.array([v.co[:] for v in k.data]) - base for k in kb[1:]}
    Fb = C.fonte.morphs
    ajustes = 0
    for nome in D:
        if nome not in Fb:
            continue
        extra_b = Fb['corpo_sexo_feminino'] if nome.startswith('corpo_f_') else 0
        extra_g = D.get('corpo_sexo_feminino', 0) if nome.startswith('corpo_f_') else 0
        Pb = C.P + Fb[nome] + extra_b
        bvh = BVHTree.FromPolygons([Vector(p) for p in Pb], C.faces)
        G = base + D[nome] + extra_g
        for i, g in enumerate(G):
            q, n, _, _ = bvh.find_nearest(Vector(g))
            n = np.array(n[:]); s = (g - np.array(q[:])) @ n
            if s < minimo:
                D[nome][i] += n * (minimo - s); ajustes += 1
        kb[nome].data.foreach_set('co', (base + D[nome]).astype(np.float32).ravel())
    return ajustes
