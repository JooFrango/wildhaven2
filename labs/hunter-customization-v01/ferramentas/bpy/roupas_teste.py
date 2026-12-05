"""Portão de encaixe das roupas (GLBs exportados e reimportados), nos extremos do espaço de morphs de corpo:
1) atravessamento do corpo: vértice da peça mais de 2 mm dentro da pele (região não oculta pela própria peça);
2) ordem entre peças de mesma camada ou camadas vizinhas (calça sob camisa, manga sob luva, calça sob bota):
   vértice da peça de dentro que fica fora da peça de fora (onde a de fora cobre e o triângulo não é ocultado).
Uso: blender -b -P roupas_teste.py -- <relatorio.json>"""
import os, sys, json, glob, itertools
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import wh

rel = wh.args()[0]
ORC = json.load(open(os.path.join(wh.LAB, 'contratos', 'orcamentos.json'), encoding='utf-8'))['clipping']['locomocao']
PROF = ORC['profundidadeMm'] / 1000; FMAX = ORC['fracaoMax']
wh.limpar()
malha = lambda os_: [o for o in os_ if o.type == 'MESH' and o.data.materials]
base = malha(wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb')))[0]
P = {}
for g in sorted(glob.glob(os.path.join(wh.LAB, 'roupas', '*', '*_lod0.glb'))):
    man = json.load(open(os.path.join(os.path.dirname(g), 'manifest.json'), encoding='utf-8'))
    P[man['id']] = (malha(wh.importar(g))[0], man)
wh.pose_repouso()

CORPOS = [('m', None), ('m', 'magro'), ('m', 'pesado'), ('m', 'musculoso'), ('f', None), ('f', 'magro'), ('f', 'pesado'), ('f', 'robusto')]
EXTRA = [{}, {'corpo_massa': 1.0, 'corpo_gordura': 1.0}, {'corpo_massa': -1.0, 'corpo_gordura': -1.0}]

def ajustar(o, sexo, tipo, extra):
    kb = o.data.shape_keys.key_blocks if o.data.shape_keys else None
    if not kb:
        return
    for k in kb[1:]:
        k.value = 0.0
    if sexo == 'f':
        kb['corpo_sexo_feminino'].value = 1.0
    if tipo:
        kb[f'corpo_{sexo}_{tipo}'].value = 1.0
    for n, w in extra.items():
        if n in kb:
            kb[n].slider_min = -1.0; kb[n].value = w

def geo(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = o.evaluated_get(dg).to_mesh()
    V = np.array([v.co[:] for v in me.vertices]); F = [list(f.vertices) for f in me.polygons]
    lay = me.uv_layers[1].data
    R = np.array([round(lay[f.loop_indices[0]].uv[0]) for f in me.polygons])
    N = np.array([f.normal[:] for f in me.polygons])
    o.evaluated_get(dg).to_mesh_clear()
    return V, F, R, N

DIR = Vector((0.31, 0.17, 0.935)).normalized()
def dentro_do_corpo(bvh, p):
    # paridade de interseções num raio fixo (o corpo é fechado); robusto a dobras locais do morph
    k, o = 0, p
    for _ in range(64):
        h = bvh.ray_cast(o, DIR, 10.0)
        if h[0] is None:
            break
        k += 1; o = h[0] + DIR * 1e-5
    return k % 2 == 1


PARES = [('calca', 'camisa'), ('camisa', 'luvas'), ('calca', 'botas')]
res = {'atravessamento': {}, 'pares': {}, 'combinacoes': len(CORPOS) * len(EXTRA)}
pior_atr = {k: 0.0 for k in P}
pior_par = {}
EX = {}
EXP = {}
for (sx, tp), ex in itertools.product(CORPOS, EXTRA):
    for o in [base] + [p[0] for p in P.values()]:
        ajustar(o, sx, tp, ex)
    Vb, Fb, Rb, Nb = geo(base)
    bvh_b = BVHTree.FromPolygons([Vector(v) for v in Vb], Fb)
    G = {k: geo(o) for k, (o, m) in P.items()}
    for k, (o, man) in P.items():
        V, F, R, N = G[k]
        ocultas = set(man['regioesOcultas'])
        dentro = 0
        for iv, v in enumerate(V):
            q, n, fi, d = bvh_b.find_nearest(Vector(v))
            if Rb[fi] in ocultas or d < PROF:
                continue  # a pele embaixo some, ou não chega à profundidade do portão
            if dentro_do_corpo(bvh_b, Vector(v)):
                dentro += 1
                if dentro <= 3:
                    EX.setdefault(k, []).append([f'{sx}-{tp}-{list(ex.values())}', [round(float(c), 3) for c in G[k][0][iv]], round((Vector(v) - q).dot(n) * 1000, 1)])
        pior_atr[k] = max(pior_atr[k], dentro / len(V))
    for cin, cout in PARES:
        for ki, (oi, mi) in P.items():
            if mi['categoria'] != cin:
                continue
            sobre = 'luva:sobre-manga' in mi['tags']
            Vi, Fi, Ri, Ni = G[ki]
            for ko, (oo, mo) in P.items():
                if mo['categoria'] != cout:
                    continue
                if set(mi['tags']) & set(mo['conflitos']) or set(mo['tags']) & set(mi['conflitos']):
                    continue  # o catálogo não deixa o gerador combinar
                if cin == 'camisa' and cout == 'luvas':  # luva de punho curto fica sob a manga: inverte o par
                    if 'luva:sobre-manga' not in mo['tags']:
                        (ki2, Vi2, Fi2, Ri2, mi2), (ko2, mo2) = (ko, G[ko][0], G[ko][1], G[ko][2], mo), (ki, mi)
                    else:
                        (ki2, Vi2, Fi2, Ri2, mi2), (ko2, mo2) = (ki, Vi, Fi, Ri, mi), (ko, mo)
                elif cout == 'botas' and 'sob-calca' in mo['tags']:  # sapato baixo fica sob a barra da calça
                    (ki2, Vi2, Fi2, Ri2, mi2), (ko2, mo2) = (ko, G[ko][0], G[ko][1], G[ko][2], mo), (ki, mi)
                else:
                    (ki2, Vi2, Fi2, Ri2, mi2), (ko2, mo2) = (ki, Vi, Fi, Ri, mi), (ko, mo)
                Vo, Fo, Ro, No = G[ko2]
                bvh_o = BVHTree.FromPolygons([Vector(v) for v in Vo], Fo)
                cull = set(mo2['regioesOcultas']) if mo2['camada'] > mi2['camada'] else set()
                # vértices da peça de dentro em triângulos não ocultados
                vis = sorted({i for f, r in zip(Fi2, Ri2) if r not in cull for i in f})
                Vi_ = Vi2
                fora = 0; perto = 0
                for i in vis:
                    v = Vector(Vi_[i])
                    qb, nb, _, db = bvh_b.find_nearest(v)  # pele embaixo do vértice
                    para_dentro = (qb - v)
                    if para_dentro.length < 1e-6:
                        continue
                    hit_out = bvh_o.ray_cast(v, -para_dentro.normalized(), 0.03)[0]
                    hit_in = bvh_o.ray_cast(v + para_dentro.normalized() * 0.0005, para_dentro.normalized(), max(para_dentro.length - 0.0005, 0))[0]
                    if hit_out is None and hit_in is None:
                        continue  # a peça de fora não passa por aqui
                    perto += 1
                    if hit_in is not None:  # a peça de fora passa entre este vértice e a pele: cruzamento
                        fora += 1
                        if fora <= 2:
                            EXP.setdefault(f'{ki2}|{ko2}', []).append([f'{sx}-{tp}-{list(ex.values())}', [round(c, 3) for c in v], [round(c, 3) for c in hit_in]])
                chave = f'{ki2}|{ko2}'
                pior_par[chave] = max(pior_par.get(chave, 0.0), fora / max(len(vis), 1))
res['atravessamento'] = {k: round(v, 4) for k, v in sorted(pior_atr.items())}
res['exemplosAtravessamento'] = EX
falhas_par = {k: round(v, 4) for k, v in sorted(pior_par.items()) if v > FMAX}
res['pares'] = {'testados': len(pior_par), 'acimaDe1pct': falhas_par, 'exemplos': {k: EXP[k][:4] for k in falhas_par if k in EXP}}
res['limites'] = {'atravessamento': f'(paridade de raio, corpo fechado) fração de vértices a mais de {ORC["profundidadeMm"]} mm dentro da pele visível (orcamentos.clipping.locomocao); portão <= {FMAX}',
                  'pares': 'fração dos vértices visíveis da peça de dentro que a peça de fora cruza (fica entre o vértice e a pele); portão <= ' + str(FMAX)}
wh.salvar_json(rel, res)
print('TESTE', json.dumps({'atrMax': max(pior_atr.values()), 'atrFalhas': [k for k, v in pior_atr.items() if v > FMAX],
                          'pares': len(pior_par), 'paresFalhos': len(falhas_par)}))

# conflitos medidos: pares que cruzam acima do portão viram conflito no catálogo (o gerador não combina)
CATS = {'camisa': 'camisas', 'calca': 'calcas', 'botas': 'botas', 'luvas': 'luvas'}
confl = {}
for chave in falhas_par:
    a, b = chave.split('|')
    confl.setdefault(a, set()).add('id:' + b); confl.setdefault(b, set()).add('id:' + a)
for nome in CATS.values():
    arq = os.path.join(wh.LAB, 'catalogos', nome + '.json')
    cat = json.load(open(arq, encoding='utf-8'))
    for it in cat['itens']:
        it['tags'] = [t for t in it['tags'] if not t.startswith('id:')] + ['id:' + it['id']]
        it['conflitos'] = [c for c in it['conflitos'] if not c.startswith('id:')] + sorted(confl.get(it['id'], ()))
    cat['notas'] = cat['notas'].split(' Conflitos id:')[0] + ' Conflitos id:* medidos por ferramentas/bpy/roupas_teste.py (relatorios/tecnico/06-encaixe.json).'
    wh.salvar_json(arq, cat)
res['conflitosMedidos'] = len(falhas_par)
wh.salvar_json(rel, res)
