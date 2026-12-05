"""F3 / agentes 03A e 03B: testes de encaixe dos GLBs exportados (reimportados) sobre a base deformada.
Uso: blender -b --factory-startup -P cabelo_encaixe.py -- [cabelos|barbas|todos]
Saída: relatorios/tecnico/03-encaixe.json.

Para cada configuração de morphs, deforma a base (.blend fonte) e a peça (shape keys do GLB) com os mesmos pesos
e mede a distância com sinal (positiva = fora da pele) de cada vértice e de 4 amostras por triângulo (centroide e
meios de aresta) até a superfície da base inteira (cabeça, pescoço, ombros e costas). Nada pode ficar negativo.
- cabelos: 16 combinações de cranio_largura/comprimento/altura e testa_altura em ±1, nos dois sexos, mais os
  neutros, as idades e os 40 rostos de catalogos/rostos.json (sexo do preset);
- barbas: neutro e os 40 rostos com sexo masculino;
- estilos rentes: folga na coroa (pele -> primeira superfície do cabelo pela normal) <= 8 mm;
- variantes sob capacete: na pose neutra do sexo do estilo, tudo acima da nuca (z > 1,47 m) a <= 18 mm da pele;
- cobertura da região 1 (couro cabeludo): raio do centro da cabeça por cada vértice/centroide da região; se
  tudo for coberto, regioesOcultas = [1]."""
import os, sys, json, math, itertools
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import wh
import cabelo_geo as G

C_CABECA = np.array((0.0, 0.005, 1.555))
CRANIO = ['cranio_largura', 'cranio_comprimento', 'cranio_altura', 'testa_altura']
AMOSTRAS = np.array([[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]])


def chaves(ob):
    """Basis (local -> mundo) e deltas das shape keys como arrays."""
    me = ob.data
    n = len(me.vertices)
    M = np.array(ob.matrix_world)
    R, t = M[:3, :3], M[:3, 3]
    kb = me.shape_keys.key_blocks if me.shape_keys else []

    def arr(k):
        a = np.zeros(n * 3, np.float64); k.data.foreach_get('co', a); return a.reshape(n, 3) @ R.T + t
    if kb:
        B = arr(kb[0])
        D = {k.name: arr(k) - B for k in kb[1:]}
    else:
        a = np.zeros(n * 3); me.vertices.foreach_get('co', a); B = a.reshape(n, 3) @ R.T + t; D = {}
    me.calc_loop_triangles()
    T = np.array([tuple(t.vertices) for t in me.loop_triangles], np.int64)
    return B, D, T


def deformar(B, D, pesos):
    V = B.copy()
    for k, w in pesos.items():
        if w and k in D:
            V += D[k] * w
    return V


def configuracoes_cabelo(rostos):
    cfg = []
    for sx in (0.0, 1.0):
        cfg.append((f'neutro_s{int(sx)}', {'corpo_sexo_feminino': sx}))
        for sinais in itertools.product((-1.0, 1.0), repeat=4):
            p = dict(zip(CRANIO, sinais)); p['corpo_sexo_feminino'] = sx
            cfg.append(('cranio_' + ''.join('+' if s > 0 else '-' for s in sinais) + f'_s{int(sx)}', p))
        for k in CRANIO:
            for s in (-1.0, 1.0):
                cfg.append((f'{k}{"+" if s > 0 else "-"}_s{int(sx)}', {k: s, 'corpo_sexo_feminino': sx}))
        cfg.append((f'idade_idosa_s{int(sx)}', {'idade_idosa': 1.0, 'corpo_sexo_feminino': sx}))
    for r in rostos:
        p = dict(r['pesosMorph']); p['corpo_sexo_feminino'] = 1.0 if r['sexo'] == 'f' else 0.0
        cfg.append(('rosto_' + r['id'], p))
    return cfg


def configuracoes_barba(rostos):
    cfg = [('neutro_s0', {'corpo_sexo_feminino': 0.0}), ('idade_idosa_s0', {'idade_idosa': 1.0})]
    for r in rostos:
        cfg.append(('rosto_' + r['id'] + '_masc', dict(r['pesosMorph'])))
    for sinais in itertools.product((-1.0, 1.0), repeat=4):
        cfg.append(('cranio_' + ''.join('+' if s > 0 else '-' for s in sinais), dict(zip(CRANIO, sinais))))
    return cfg


def pontos(V, T):
    P3 = V[T]  # (nt, 3, 3)
    S = np.einsum('sk,tkc->tsc', AMOSTRAS, P3).reshape(-1, 3)
    return np.concatenate([V, S])


def min_sd(bvh, P):
    m, arg = 1e9, None
    for p in P:
        s = G.sd_bvh(bvh, p)[0]
        if s < m:
            m, arg = s, p
    return m, arg


def contar_negativos(bvh, P, tol=0.0):
    return sum(1 for p in P if G.sd_bvh(bvh, p)[0] < -tol)


def bvh_de(V, T):
    return BVHTree.FromPolygons([Vector(v) for v in V], [tuple(int(i) for i in t) for t in T])


def main():
    alvo = (wh.args() or ['todos'])[0]
    rostos = json.load(open(os.path.join(wh.LAB, 'catalogos', 'rostos.json'), encoding='utf-8'))['itens']
    bpy.ops.wm.open_mainfile(filepath=os.path.join(wh.LAB, 'base', 'base-parametrica_v01_fonte.blend'))
    base = bpy.data.objects['HunterBase']
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o is not base:
            bpy.data.objects.remove(o)
    BB, BD, _ = chaves(base)
    BF = [tuple(f.vertices) for f in base.data.polygons]
    reg = np.array([d.value for d in base.data.attributes['regiao'].data])
    # região 1: vértices e centroides das faces do couro cabeludo (neutro)
    faces_r1 = [f for f, r in zip(BF, reg) if r == 1]
    v_r1 = sorted({i for f in faces_r1 for i in f})
    saida = os.path.join(wh.LAB, 'relatorios', 'tecnico', '03-encaixe.json')
    rel = json.load(open(saida, encoding='utf-8')) if os.path.exists(saida) else {}
    cache_bvh = {}

    def base_bvh(nome, pesos):
        if nome not in cache_bvh:
            V = deformar(BB, BD, pesos)
            cache_bvh[nome] = (bvh_de(V, BF), V)
        return cache_bvh[nome]

    for cat in (['cabelos', 'barbas'] if alvo == 'todos' else [alvo]):
        cfgs = configuracoes_cabelo(rostos) if cat == 'cabelos' else configuracoes_barba(rostos)
        pasta = os.path.join(wh.LAB, cat)
        ids = sorted(d for d in os.listdir(pasta) if os.path.isfile(os.path.join(pasta, d, 'manifest.json')))
        res = {}
        for id_ in ids:
            man = json.load(open(os.path.join(pasta, id_, 'manifest.json'), encoding='utf-8'))
            item = {}
            for lod in ('lod0', 'lod1'):
                novos = wh.importar(os.path.join(pasta, id_, f'{id_}_{lod}.glb'))
                ob = next(o for o in novos if o.type == 'MESH')
                HB, HD, HT = chaves(ob)
                for o in novos:
                    bpy.data.objects.remove(o)
                pior, pior_cfg, neg_cfgs = 1e9, None, []
                folga, casca = 0.0, 0.0
                for nome, pesos in cfgs:
                    bvh, BV = base_bvh(nome, pesos)
                    HV = deformar(HB, HD, pesos)
                    P = pontos(HV, HT)
                    m, _ = min_sd(bvh, P)
                    if m < pior:
                        pior, pior_cfg = m, nome
                    if m < 0:
                        neg_cfgs.append({'config': nome, 'min_mm': round(m * 1000, 2), 'amostras': contar_negativos(bvh, P)})
                    if lod == 'lod0' and (man.get('rente') or man.get('sobCapacete')):
                        hb = bvh_de(HV, HT)
                        if man.get('rente'):
                            # folga na coroa: da pele (vértices da região 1 com elevação > 52°) até o cabelo pela normal
                            for i in v_r1:
                                p = BV[i]; d = p - C_CABECA
                                if math.degrees(math.asin(max(-1, min(1, d[2] / np.linalg.norm(d))))) <= 52:
                                    continue
                                _, nrm, _, _ = bvh.find_nearest(Vector(p))
                                hit = hb.ray_cast(Vector(p + np.array(nrm) * 1e-4), Vector(nrm), 0.05)
                                if hit[0] is not None:
                                    folga = max(folga, hit[3])
                        if man.get('sobCapacete') and nome == f"neutro_s{1 if man['sexo'] == 'f' else 0}":
                            for p in HV[HV[:, 2] > 1.47]:
                                loc, nrm, _, d = bvh.find_nearest(Vector(p))
                                casca = max(casca, d)
                item[lod] = {'minDistancia_mm': round(pior * 1000, 2), 'piorConfig': pior_cfg,
                             'configsComAtravessamento': neg_cfgs, 'aprovado': pior >= 0}
                if lod == 'lod0' and man.get('rente'):
                    item['folgaCoroa_mm'] = round(folga * 1000, 2)
                    item['folgaCoroaAprovada'] = folga <= 0.008
                if lod == 'lod0' and man.get('sobCapacete'):
                    item['cascaSobCapacete_mm'] = round(casca * 1000, 2)
                    item['cascaAprovada'] = casca <= 0.018
                if lod == 'lod0' and cat == 'cabelos':
                    cob = {}
                    for sx in (0.0, 1.0):
                        bvh, BV = base_bvh(f'neutro_s{int(sx)}', {'corpo_sexo_feminino': sx})
                        HV = deformar(HB, HD, {'corpo_sexo_feminino': sx})
                        hb = bvh_de(HV, HT)
                        alvos = [BV[i] for i in v_r1] + [BV[list(f)].mean(0) for f in faces_r1]
                        ok = 0
                        for p in alvos:
                            d = p - C_CABECA; n = np.linalg.norm(d); d = d / n
                            hit = hb.ray_cast(Vector(C_CABECA), Vector(d), 0.5)
                            ok += hit[0] is not None and hit[3] >= n - 0.002
                        cob[f's{int(sx)}'] = ok / len(alvos)
                    item['coberturaRegiao1'] = {k: round(v, 4) for k, v in cob.items()}
                    item['regioesOcultas'] = [1] if min(cob.values()) >= 0.999 else []
            if cat == 'barbas':
                item['regioesOcultas'] = []
            res[id_] = item
            print(f"[{id_}] lod0 {item['lod0']['minDistancia_mm']} mm ({item['lod0']['piorConfig']}) lod1 "
                  f"{item['lod1']['minDistancia_mm']} mm" + (f" folga {item.get('folgaCoroa_mm')}" if 'folgaCoroa_mm' in item else '')
                  + (f" casca {item.get('cascaSobCapacete_mm')}" if 'cascaSobCapacete_mm' in item else '')
                  + (f" cob {item.get('coberturaRegiao1')}" if 'coberturaRegiao1' in item else ''), flush=True)
        rel[cat] = {'configuracoes': [n for n, _ in cfgs], 'itens': res,
                    'resumo': {'itens': len(res),
                               'semAtravessamento': sum(1 for r in res.values() if r['lod0']['aprovado'] and r['lod1']['aprovado']),
                               'piorDistancia_mm': min(min(r['lod0']['minDistancia_mm'], r['lod1']['minDistancia_mm']) for r in res.values())}}
    rel['metodo'] = __doc__.split('\n', 2)[2].strip()
    wh.salvar_json(saida, rel)
    print('OK', saida)


if __name__ == '__main__':
    main()
