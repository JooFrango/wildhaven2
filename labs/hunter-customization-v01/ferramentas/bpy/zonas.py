"""Zonas de decalque (contratos/uv-zonas.json): retângulo orientado em torno de uma âncora 3D, em UV por metro.
O mapa 3D->UV é um ajuste afim por mínimos quadrados sobre os vértices da ilha da âncora dentro da zona
(um triângulo só dá o jacobiano local, que no nariz ou na orelha distorce a zona inteira).
Uso: importado por base_02_uv.py, ou sozinho: blender -b <base.blend> -P zonas.py"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import wh

REG = json.load(open(os.path.join(wh.LAB, 'contratos', 'regioes.json'), encoding='utf-8'))


def _ilha(me, uv, fi0):
    """Faces conectadas por arestas sem costura de UV (mesma ilha) a partir de fi0."""
    chave = {}
    for f in me.polygons:
        for li in f.loop_indices:
            v = me.loops[li].vertex_index
            chave.setdefault(v, []).append((f.index, tuple(round(c, 6) for c in uv[li].uv)))
    viz = {}
    for f in me.polygons:
        for li in f.loop_indices:
            v = me.loops[li].vertex_index
            u = tuple(round(c, 6) for c in uv[li].uv)
            for g, u2 in chave[v]:
                if g != f.index and u2 == u:
                    viz.setdefault(f.index, set()).add(g)
    vistos, pilha = {fi0}, [fi0]
    while pilha:
        for g in viz.get(pilha.pop(), ()):
            if g not in vistos:
                vistos.add(g); pilha.append(g)
    return vistos


def _degenerado(X, ref=256 / 512):
    u, v = X[1], X[2]
    nu, nv = np.linalg.norm(u), np.linalg.norm(v)
    cos = abs(u @ v) / max(nu * nv, 1e-12)
    return cos > 0.5 or not (ref * 0.4 < nu < ref * 4 and ref * 0.4 < nv < ref * 4)


def _jacobiano_triangulo(me, uv, co, fi, loc, dirU, dirV):
    f = me.polygons[fi]; li = list(f.loop_indices)
    P = [co(me.loops[i].vertex_index) for i in li]; U = [Vector(uv[i].uv) for i in li]
    e1, e2 = P[1] - P[0], P[2] - P[0]; g1, g2 = U[1] - U[0], U[2] - U[0]
    G = np.array([[e1.dot(e1), e1.dot(e2)], [e1.dot(e2), e2.dot(e2)]])
    def uv_de(d3):
        ab = np.linalg.solve(G, [d3.dot(e1), d3.dot(e2)])
        return np.array((g1 * ab[0] + g2 * ab[1])[:])
    return np.array([np.array(U[0][:]) + uv_de(loc - P[0]), uv_de(dirU), uv_de(dirV)])


def calcular(obj, uv_nome='UV'):
    me = obj.data
    uv = me.uv_layers[uv_nome].data
    kb = me.shape_keys.key_blocks['Basis'].data if me.shape_keys else None
    co = lambda i: Vector((kb[i].co if kb else me.vertices[i].co)[:])
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    if kb:
        for v in bm.verts:
            v.co = co(v.index)
    bvh = BVHTree.FromBMesh(bm)
    reg = me.attributes['regiao']
    zonas = {}
    for nome, z in REG['uv']['zonasDecalque'].items():
        a = Vector(z['ancora'])
        loc, n, fi, _ = bvh.find_nearest(a)
        dirU = Vector(z['direita']); dirV = Vector(z['cima'])
        dirU = (dirU - n * dirU.dot(n)).normalized(); dirV = (dirV - n * dirV.dot(n)).normalized()
        ilha = _ilha(me, uv, fi)
        R = max(max(z['meia']) * 1.1, 0.06)  # vértices da base ficam a 3-4 cm
        if 'marcos' in z:  # rosto: superfície curva demais para um plano; ajuste exato pelos marcos (olhos, boca)
            A, B, W = [], [], []
            for m in z['marcos']:
                l2, _, f2, _ = bvh.find_nearest(Vector(m))
                f2 = me.polygons[f2]; lis = list(f2.loop_indices)[:3]
                P3 = [co(me.loops[i].vertex_index) for i in lis]; U3 = [Vector(uv[i].uv) for i in lis]
                e1, e2, q = P3[1] - P3[0], P3[2] - P3[0], l2 - P3[0]
                G = np.array([[e1.dot(e1), e1.dot(e2)], [e1.dot(e2), e2.dot(e2)]])
                ab = np.linalg.solve(G, [q.dot(e1), q.dot(e2)])
                d = Vector(m) - a  # os consumidores medem a partir de ancora3D
                A.append([1.0, d.dot(Vector(z['direita'])), d.dot(Vector(z['cima']))]); B.append((U3[0] + (U3[1] - U3[0]) * ab[0] + (U3[2] - U3[0]) * ab[1])[:]); W.append(1.0)
            ilha = ()
        while ilha:  # cresce o raio até ter amostras suficientes na ilha
            A, B, W = [], [], []
            for f in (me.polygons[i] for i in ilha):
                for li in f.loop_indices:
                    vi = me.loops[li].vertex_index
                    p = co(vi) - loc
                    if p.length > R or me.vertices[vi].normal.dot(n) < 0.6:  # só o lado da âncora (membros são cilindros)
                        continue
                    A.append([1.0, p.dot(dirU), p.dot(dirV)]); B.append(uv[li].uv[:])
                    W.append(1.0 / (0.01 + p.length))
            if len(A) >= 8 or R > 0.3:
                break
            R *= 1.4
        A, B, W = np.array(A), np.array(B), np.sqrt(np.array(W))[:, None]
        assert len(A) >= 3, (nome, len(A))
        X = np.linalg.lstsq(A * W, B * W, rcond=None)[0]  # linhas: centro, eixoU, eixoV
        if 'marcos' not in z and _degenerado(X):  # poucas amostras quase colineares: jacobiano do triângulo (v1.0)
            X = _jacobiano_triangulo(me, uv, co, fi, loc, dirU, dirV)
        zonas[nome] = {'centro': [round(float(c), 5) for c in X[0]],
                       'eixoU': [round(float(c), 5) for c in X[1]], 'eixoV': [round(float(c), 5) for c in X[2]],
                       'meiaLargura': z['meia'][0], 'meiaAltura': z['meia'][1], 'ancora3D': z['ancora'],
                       'regiao': REG['regioes'][reg.data[fi].value], 'amostras': len(A)}
    bm.free()
    return zonas


def salvar(zonas, tam=512):
    wh.salvar_json(os.path.join(wh.LAB, 'contratos', 'uv-zonas.json'), {
        'versao': '1.1', 'tamanho': tam,
        'convencao': 'UV glTF (0..1, origem no canto inferior esquerdo como no Blender; o canvas usa y = (1 - v) * tamanho). '
                     'eixoU/eixoV: deslocamento em UV por METRO na superfície (direita/cima físicas do carimbo). '
                     'meiaLargura/meiaAltura em metros. Ponto local (s, t) em metros -> uv = centro + s*eixoU + t*eixoV. '
                     'v1.1: ajuste afim por mínimos quadrados na ilha da âncora (v1.0 usava o triângulo da âncora e distorcia o rosto).',
        'zonas': zonas})


if __name__ == '__main__':
    obj = bpy.data.objects['HunterBase']
    zs = calcular(obj)
    salvar(zs)
    import math
    for k, v in zs.items():
        u, w = np.array(v['eixoU']) * 512, np.array(v['eixoV']) * 512
        ang = math.degrees(math.acos(abs(u @ w) / (np.linalg.norm(u) * np.linalg.norm(w))))
        print('ZONA', k, 'pxm', round(float(np.linalg.norm(u))), round(float(np.linalg.norm(w))), 'angulo', round(90 - ang, 1), 'amostras', v['amostras'])
