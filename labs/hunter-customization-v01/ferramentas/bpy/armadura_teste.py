"""Portão de encaixe das armaduras de teste (agente 09), sobre os GLBs EXPORTADOS e reimportados, nos extremos de morph:
1) atravessamento do corpo: paridade de raio (como roupas_teste.py), vértice > 5 mm dentro da pele não oculta; portão <= 1 %;
2) placa não dobra: em cada ilha de metal (vértices soldados), razão d/d0 das distâncias entre pares (d0 > 1 cm) num extremo
   contra o repouso; descontada a escala uniforme declarada (mediana das razões), o desvio máximo tem de ficar < 1 %;
3) armadura x 40 roupas: fração dos vértices visíveis da roupa (triângulos não ocultados pela armadura) que a armadura cruza
   (passa entre o vértice e a pele); acima de 1 % vira conflito id:<roupa> no catálogo e no manifesto da armadura;
4) capacetes x cabelos/barbas: política do capacete (ocultar_tudo/ocultar barba = oculto; ocultar_coroa desconta os triângulos
   da sub-região "coroa" do catálogo; variante_sob_capacete usa varianteSobCapacete); variantes sob-capacete não são testadas
   sozinhas; mede a fração de vértices visíveis do cabelo/barba que o capacete cruza. Sem catalogos/cabelos.json o teste roda
   nos manifestos das pastas e fica marcado como pendente (coroa não descontada).
Uso: blender -b --factory-startup -P armadura_teste.py -- <relatorio.json>"""
import os, sys, json, glob, itertools
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import wh

rel = wh.args()[0]
ORC = json.load(open(os.path.join(wh.LAB, 'contratos', 'orcamentos.json'), encoding='utf-8'))['clipping']['locomocao']
MORPHS = json.load(open(os.path.join(wh.LAB, 'contratos', 'morphs.json'), encoding='utf-8'))
PROF = ORC['profundidadeMm'] / 1000; FMAX = ORC['fracaoMax']
lerj = lambda p: json.load(open(p, encoding='utf-8'))
wh.limpar()
malha = lambda os_: [o for o in os_ if o.type == 'MESH' and o.data.materials][0]
base = malha(wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb')))
def carregar(padrao):
    out = {}
    for g in sorted(glob.glob(os.path.join(wh.LAB, padrao))):
        man = lerj(os.path.join(os.path.dirname(g), 'manifest.json'))
        out[man['id']] = (malha(wh.importar(g)), man)
    return out
A = carregar('armaduras-teste/*/*_lod0.glb')
R = carregar('roupas/*/*_lod0.glb')
cat_cab = os.path.join(wh.LAB, 'catalogos', 'cabelos.json')
cab_pendente = not (os.path.exists(cat_cab) and os.path.exists(os.path.join(wh.LAB, 'catalogos', 'barbas.json')))
H = {**carregar('cabelos/*/*_lod0.glb'), **carregar('barbas/*/*_lod0.glb')}
if not cab_pendente:  # catálogos publicados: varianteSobCapacete vem do catálogo
    for c in ('cabelos', 'barbas'):
        for it in lerj(os.path.join(wh.LAB, 'catalogos', c + '.json'))['itens']:
            if it['id'] in H:
                H[it['id']][1].update({k: it[k] for k in ('varianteSobCapacete', 'subregioes', 'tags', 'sexo') if k in it})
wh.pose_repouso()

CORPOS = [('m', None), ('m', 'magro'), ('m', 'pesado'), ('m', 'musculoso'), ('f', None), ('f', 'magro'), ('f', 'pesado'), ('f', 'robusto')]
EXTRA = [{}, {'corpo_massa': 1.0, 'corpo_gordura': 1.0}, {'corpo_massa': -1.0, 'corpo_gordura': -1.0}]
CAB = [{}] + [{n: w for n in MORPHS[g]} for g in ('cranio', 'rosto') for w in (1.0, -1.0)]
COMBOS = [(s, t, e) for (s, t), e in itertools.product(CORPOS, EXTRA)] + [(s, None, e) for s in ('m', 'f') for e in CAB[1:]]
COMBOS_CAB = [(s, None, e) for s in ('m', 'f') for e in CAB]


def ajustar(o, sexo, tipo, extra):
    kb = o.data.shape_keys.key_blocks if o.data.shape_keys else None
    if not kb:
        return
    for k in kb[1:]:
        k.value = 0.0
    if sexo == 'f' and 'corpo_sexo_feminino' in kb:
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
    R_ = np.array([round(lay[f.loop_indices[0]].uv[0]) for f in me.polygons])
    o.evaluated_get(dg).to_mesh_clear()
    return V, F, R_


DIR = Vector((0.31, 0.17, 0.935)).normalized()
def dentro_do_corpo(bvh, p):
    k, o = 0, p
    for _ in range(64):
        h = bvh.ray_cast(o, DIR, 10.0)
        if h[0] is None:
            break
        k += 1; o = h[0] + DIR * 1e-5
    return k % 2 == 1


def cruzados(Vi, idx, bvh_o, bvh_b, lo, hi):
    """Vértices idx da peça de dentro com a peça de fora entre eles e a pele (só dentro da caixa da peça de fora)."""
    out = []
    for i in idx:
        v = Vi[i]
        if (v < lo).any() or (v > hi).any():
            continue
        v = Vector(v)
        qb, _, _, _ = bvh_b.find_nearest(v)
        d = qb - v
        if d.length > 1e-6 and bvh_o.ray_cast(v + d.normalized() * 0.0005, d.normalized(), max(d.length - 0.0005, 0))[0] is not None:
            out.append([round(c, 3) for c in v])
    return out


def ilhas_metal(o):
    """Ilhas de faces de metal com vértices soldados por posição (o exportador duplica vértices nas costuras)."""
    me = o.data
    chave = {}
    sold = [chave.setdefault(tuple(np.round(v.co[:], 5)), len(chave)) for v in me.vertices]
    pai = list(range(len(chave)))
    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]; i = pai[i]
        return i
    vs = set()
    for f in me.polygons:
        if 'metal' in me.materials[f.material_index].name:
            for a in f.vertices:
                pai[raiz(sold[a])] = raiz(sold[f.vertices[0]]); vs.add(a)
    g = {}
    for a in sorted(vs):
        g.setdefault(raiz(sold[a]), []).append(a)
    return [np.array(I) for I in g.values() if len(I) >= 3]


def pares(P, I):
    d = np.linalg.norm(P[I][:, None] - P[I][None], axis=2)
    return np.triu(d, 1)


todos = [base] + [p[0] for p in A.values()] + [p[0] for p in R.values()] + [p[0] for p in H.values()]
for o in todos:
    ajustar(o, 'm', None, {})
G0 = {k: geo(o) for k, (o, m) in A.items()}
ILHAS = {k: ilhas_metal(o) for k, (o, m) in A.items()}
D0 = {k: [pares(G0[k][0], I) for I in ILHAS[k]] for k in A}

atr = {k: 0.0 for k in A}; EX = {}
rig = {k: {'desvioMax': 0.0, 'escalaMin': 1.0, 'escalaMax': 1.0, 'ilhas': len(ILHAS[k])} for k in A}
par = {}; EXP = {}
for sx, tp, ex in COMBOS:
    nome_c = f'{sx}-{tp}-{json.dumps(ex)[:40]}'
    corpo_combo = (sx, tp, ex) in [(s, t, e) for (s, t), e in itertools.product(CORPOS, EXTRA)]
    for o in [base] + [p[0] for p in A.values()] + [p[0] for p in R.values()]:
        ajustar(o, sx, tp, ex)
    Vb, Fb, Rb = geo(base)
    bvh_b = BVHTree.FromPolygons([Vector(v) for v in Vb], Fb)
    GA = {k: geo(o) for k, (o, m) in A.items()}
    for k, (o, man) in A.items():
        if not corpo_combo and man['slot'] != 'capacete':
            continue  # extremos de cabeça só mexem nos capacetes
        V, F, _ = GA[k]
        ocultas = set(man['regioesOcultas'])
        dentro = 0
        for iv, v in enumerate(V):
            q, n, fi, d = bvh_b.find_nearest(Vector(v))
            if Rb[fi] in ocultas or d < PROF:
                continue
            if dentro_do_corpo(bvh_b, Vector(v)):
                dentro += 1
                if dentro <= 2:
                    EX.setdefault(k, []).append([nome_c, [round(float(c), 3) for c in v]])
        atr[k] = max(atr[k], dentro / len(V))
        for I, d0 in zip(ILHAS[k], D0[k]):
            m = d0 > 0.01
            r = pares(V, I)[m] / d0[m]
            s = float(np.median(r))
            rig[k]['desvioMax'] = max(rig[k]['desvioMax'], float(np.abs(r / s - 1).max()))
            rig[k]['escalaMin'] = min(rig[k]['escalaMin'], s); rig[k]['escalaMax'] = max(rig[k]['escalaMax'], s)
    if not corpo_combo:
        continue
    GR = {k: geo(o) for k, (o, m) in R.items()}
    for ka, (oa, ma) in A.items():
        Va, Fa, _ = GA[ka]
        bvh_a = BVHTree.FromPolygons([Vector(v) for v in Va], Fa)
        lo, hi = Va.min(0) - 0.05, Va.max(0) + 0.05
        cull = set(ma['regioesOcultas'])
        for kr, (orr, mr) in R.items():
            Vi, Fi, Ri = GR[kr]
            vis = sorted({i for f, r in zip(Fi, Ri) if r not in cull for i in f})
            xs = cruzados(Vi, vis, bvh_a, bvh_b, lo, hi); n = len(xs)
            ch = f'{ka}|{kr}'
            par[ch] = max(par.get(ch, 0.0), n / max(len(vis), 1))
            if n and n / max(len(vis), 1) > FMAX:
                EXP.setdefault(ch, [nome_c, xs[:3]])
    print('COMBO', nome_c, flush=True)

# capacetes x cabelos e barbas
cab = {}
VIS = {}  # vértices visíveis sob ocultar_coroa: os de triângulos fora da faixa [início, início + n) da coroa
for k, (o, m) in H.items():
    if 'coroa' in m.get('subregioes', {}):
        V0, F0, _ = geo(o)
        a, n = m['subregioes']['coroa']
        assert len(F0) == sum(c for _, c in m['subregioes'].values()), k  # ordem dos triângulos = ordem do GLB
        VIS[k] = sorted({v for f in F0[:a] + F0[a + n:] for v in f})
        assert V0[[v for f in F0[a:a + n] for v in f], 2].mean() > V0[VIS[k], 2].mean(), k  # coroa fica no alto
caps = {k: v for k, v in A.items() if v[1]['slot'] == 'capacete'}
for sx, tp, ex in COMBOS_CAB:
    for o in [base] + [p[0] for p in caps.values()] + [p[0] for p in H.values()]:
        ajustar(o, sx, tp, ex)
    Vb, Fb, _ = geo(base)
    bvh_b = BVHTree.FromPolygons([Vector(v) for v in Vb], Fb)
    GH = {k: geo(o)[0] for k, (o, m) in H.items()}
    for kc, (oc, mc) in caps.items():
        Vc, Fc, _ = geo(oc)
        bvh_c = BVHTree.FromPolygons([Vector(v) for v in Vc], Fc)
        lo, hi = Vc.min(0) - 0.05, Vc.max(0) + 0.05
        for kh, (oh, mh) in H.items():
            if mh.get('sobCapacete') or 'sob-capacete' in mh.get('tags', ()) or (mh.get('sexo') not in (None, 'u', sx)):
                continue
            barba = mh['categoria'] == 'barbas'
            pol = mc['politicaBarba'] if barba else mc['politicaCabelo']
            if pol in ('ocultar', 'ocultar_tudo'):
                cab.setdefault(f'{kc}|{kh}', {'politica': pol, 'fracao': None, 'usado': None})
                continue
            usado = mh.get('varianteSobCapacete', kh) if pol == 'variante_sob_capacete' else kh
            if usado not in GH:
                usado = kh
            V = GH[usado]
            idx = VIS[kh] if pol == 'ocultar_coroa' and kh in VIS else range(len(V))
            f = len(cruzados(V, idx, bvh_c, bvh_b, lo, hi)) / len(idx)
            e = cab.setdefault(f'{kc}|{kh}', {'politica': pol, 'fracao': 0.0, 'usado': usado})
            rot = f"{sx}:{('neutro', 'cranio+1', 'cranio-1', 'rosto+1', 'rosto-1')[CAB.index(ex)]}"
            e.setdefault('porCombo', {})[rot] = round(f, 4)
            if f > e['fracao']:
                e['fracao'], e['pior'] = round(f, 4), rot
            vs = mh.get('varianteSobCapacete')
            if pol == 'ocultar_coroa' and vs in GH:  # informativo: como ficaria com a política variante_sob_capacete
                fv = len(cruzados(GH[vs], range(len(GH[vs])), bvh_c, bvh_b, lo, hi)) / len(GH[vs])
                e['fracaoVarianteSobCapacete'] = round(max(e.get('fracaoVarianteSobCapacete', 0.0), fv), 4)

falhas = {k: round(v, 4) for k, v in sorted(par.items()) if v > FMAX}
falhas_cab = {k: v['fracao'] for k, v in sorted(cab.items()) if v['fracao'] is not None and v['fracao'] > FMAX}
res = {
    'combinacoes': {'corpo': len(CORPOS) * len(EXTRA), 'cabeca': len(COMBOS) - len(CORPOS) * len(EXTRA), 'cabelos': len(COMBOS_CAB)},
    'atravessamento': {k: round(v, 4) for k, v in sorted(atr.items())},
    'atravessamentoAprovado': all(v <= FMAX for v in atr.values()),
    'exemplosAtravessamento': EX,
    'placaNaoDobra': {k: {**v, 'desvioMax': round(v['desvioMax'], 5), 'escalaMin': round(v['escalaMin'], 4),
                          'escalaMax': round(v['escalaMax'], 4), 'aprovado': v['desvioMax'] < 0.01} for k, v in sorted(rig.items())},
    'matrizRoupas': {'pares': len(par), 'acimaDe1pct': falhas, 'primeiroExtremoQueFalhaEExemplos': {k: EXP[k] for k in falhas if k in EXP},
                     'todos': {k: round(v, 4) for k, v in sorted(par.items())}},
    'capacetesCabelos': {'estado': 'pendente (catalogos/cabelos.json e barbas.json ainda não publicados; rodado nas pastas em produção, '
                                   'coroa não descontada)' if cab_pendente else 'testado',
                         'itensCabeloBarba': len(H), 'pares': len(cab), 'acimaDe1pct': falhas_cab, 'todos': dict(sorted(cab.items()))},
    'limites': {'atravessamento': f'fração de vértices a mais de {ORC["profundidadeMm"]} mm dentro da pele visível (paridade de raio); portão <= {FMAX}',
                'placaNaoDobra': 'max |(d/d0) / mediana(d/d0) - 1| por ilha de metal, pares com d0 > 1 cm; portão < 0,01',
                'pares': f'fração dos vértices visíveis da peça de dentro cruzados pela armadura; portão <= {FMAX}'},
}

# conflitos medidos -> catálogo e manifestos (o gerador não combina esses pares)
confl = {}
for ch in list(falhas) + ([] if cab_pendente else list(falhas_cab)):
    a, b = ch.split('|'); confl.setdefault(a, set()).add('id:' + b)
arq = os.path.join(wh.LAB, 'catalogos', 'armaduras.json')
cat = lerj(arq)
for it in cat['itens']:
    it['conflitos'] = [c for c in it['conflitos'] if not c.startswith('id:')] + sorted(confl.get(it['id'], ()))
    pm = os.path.join(wh.LAB, 'armaduras-teste', it['id'], 'manifest.json')
    man = lerj(pm); man['conflitos'] = it['conflitos']; wh.salvar_json(pm, man)
wh.salvar_json(arq, cat)
res['conflitosMedidos'] = {k: len(v) for k, v in sorted(confl.items())}
wh.salvar_json(rel, res)
print('TESTE', json.dumps({'atr': res['atravessamento'], 'rig': {k: v['desvioMax'] for k, v in res['placaNaoDobra'].items()},
                          'paresFalhos': len(falhas), 'cabFalhos': len(falhas_cab)}))
