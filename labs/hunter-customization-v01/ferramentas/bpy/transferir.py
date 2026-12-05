"""Transferência de forma, pesos e região da Base Paramétrica para outra malha (LODs, roupas, cabelos, barbas).
Para cada vértice do alvo: ponto mais próximo da fonte em repouso -> pesos e deltas de morph interpolados
por coordenadas baricêntricas. A espessura da camada é preservada porque o delta é o mesmo da superfície.
Uso como módulo dentro do Blender: import transferir; transferir.transferir(fonte, alvo, ...)."""
import json
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


class Fonte:
    def __init__(self, obj):
        me = obj.data
        me.calc_loop_triangles()
        self.obj = obj
        kb = me.shape_keys.key_blocks if me.shape_keys else None
        n = len(me.vertices)
        self.P = np.array([(kb['Basis'].data[i].co if kb else me.vertices[i].co)[:] for i in range(n)])
        self.tris = np.array([t.vertices[:] for t in me.loop_triangles])
        self.tri_face = np.array([t.polygon_index for t in me.loop_triangles])
        self.bvh = BVHTree.FromPolygons([Vector(p) for p in self.P], [tuple(t) for t in self.tris])
        self.grupos = [g.name for g in obj.vertex_groups]
        self.W = np.zeros((n, len(self.grupos)))
        for v in me.vertices:
            for g in v.groups:
                self.W[v.index, g.group] = g.weight
        self.morphs = {}
        if kb:
            for k in kb:
                if k.name != 'Basis':
                    self.morphs[k.name] = np.array([d.co[:] for d in k.data]) - self.P
        self.regiao = None
        if 'regiao' in me.attributes:
            a = me.attributes['regiao']
            self.regiao = np.array([a.data[i].value for i in range(len(me.polygons))])

    def amostrar(self, p):
        loc, nrm, ti, d = self.bvh.find_nearest(Vector(p))
        i0, i1, i2 = self.tris[ti]
        a, b, c = self.P[i0], self.P[i1], self.P[i2]
        v0, v1, v2 = b - a, c - a, np.array(loc[:]) - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
        den = d00 * d11 - d01 * d01 or 1e-12
        l1 = (d11 * d20 - d01 * d21) / den; l2 = (d00 * d21 - d01 * d20) / den
        l = np.clip(np.array([1 - l1 - l2, l1, l2]), 0, 1); l /= l.sum()
        return (i0, i1, i2), l, int(self.tri_face[ti]), d


def _vizinhos(me):
    viz = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        viz[a].append(b); viz[b].append(a)
    return viz


def transferir(fonte, alvo, morphs=None, pesos=True, regiao=True, suavizar=0, limite=4, minimo_mm=0.5,
               ossos_fixos=None, canal=0.0):
    """fonte: objeto da base (ou instância Fonte). alvo: objeto sem shape keys.
    morphs: lista de nomes (None = todos). ossos_fixos: {nome_osso: 1.0} para peças rígidas em um osso.
    canal: valor de TEXCOORD_1.y (canal de cor da peça) quando a UV 'REGIAO' é criada aqui."""
    F = fonte if isinstance(fonte, Fonte) else Fonte(fonte)
    me = alvo.data
    n = len(me.vertices)
    P = np.array([v.co[:] for v in me.vertices])
    amos = [F.amostrar(p) for p in P]
    # pesos
    if pesos:
        if ossos_fixos:
            W = np.zeros((n, len(F.grupos)))
            for nome, w in ossos_fixos.items():
                W[:, F.grupos.index(nome)] = w
        else:
            W = np.array([(F.W[list(ix)] * l[:, None]).sum(0) for ix, l, _, _ in amos])
            if suavizar:
                viz = _vizinhos(me)
                for _ in range(suavizar):
                    W = np.array([(W[i] + W[viz[i]].sum(0)) / (1 + len(viz[i])) if viz[i] else W[i] for i in range(n)])
            ordem = np.argsort(-W, axis=1)
            for i in range(n):
                W[i, ordem[i, limite:]] = 0
            W = np.where(W < 0.01, 0, W)
        W /= np.maximum(W.sum(1, keepdims=True), 1e-12)
        for g in list(alvo.vertex_groups):
            alvo.vertex_groups.remove(g)
        for j, nome in enumerate(F.grupos):
            g = alvo.vertex_groups.new(name=nome)
            for i in np.nonzero(W[:, j])[0]:
                g.add([int(i)], float(W[i, j]), 'REPLACE')
    # morphs
    criados = []
    nomes = list(F.morphs) if morphs is None else [m for m in morphs if m in F.morphs]
    if nomes:
        if me.shape_keys is None:
            alvo.shape_key_add(name='Basis', from_mix=False)
        for nome in nomes:
            D = np.array([(F.morphs[nome][list(ix)] * l[:, None]).sum(0) for ix, l, _, _ in amos])
            if np.linalg.norm(D, axis=1).max() * 1000 < minimo_mm:
                continue
            sk = alvo.shape_key_add(name=nome, from_mix=False)
            sk.data.foreach_set('co', (P + D).astype(np.float32).ravel())
            sk.slider_min = -1.0
            criados.append(nome)
    # região por face (TEXCOORD_1.x) a partir da face mais próxima da fonte
    if regiao and F.regiao is not None:
        if 'regiao' in me.attributes:
            me.attributes.remove(me.attributes['regiao'])
        attr = me.attributes.new('regiao', 'INT', 'FACE')
        uvr = me.uv_layers.get('REGIAO') or me.uv_layers.new(name='REGIAO')
        for f in me.polygons:
            r = int(F.regiao[F.amostrar(f.center[:])[2]])
            attr.data[f.index].value = r
            for li in f.loop_indices:
                uvr.data[li].uv = (float(r), 1.0 - canal)  # o exportador glTF grava v como 1 - v
        if 'UV' in me.uv_layers:
            me.uv_layers.active = me.uv_layers['UV']
            me.uv_layers['UV'].active_render = True
    return criados
