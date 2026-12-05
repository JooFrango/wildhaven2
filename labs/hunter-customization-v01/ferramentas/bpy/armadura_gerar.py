"""F7 / agente 09: 8 armaduras de teste NEUTRAS (não oficiais, sem facção), camada 3 (folga 18-35 mm), modo "rígido com ajuste".
Placa = casca do corpo (roupas_lib.casca) subdividida, afastada pela folga, alisada (não copia músculo) e com borda de espessura;
material 0 (metal). Tiras de couro (material 1) são skinned com a transferência comum.
Rígido com ajuste (sem mudar o runtime): cada ilha de faces de metal recebe peso 1 num único osso e, para cada morph,
o shape key da placa é só translação + escala uniforme, ajustados (mínimos quadrados) ao delta do corpo sob ela:
  D_i = delta transferido do ponto do corpo mais próximo do vértice i (a "região coberta");
  c = média(P_i); X_i = P_i - c; t = média(D_i); s = 1 + Σ X_i·(D_i - t) / Σ |X_i|²;  D'_i = t + (s - 1) X_i;
  depois (corpo_f_* somado a corpo_sexo_feminino), enquanto algum vértice ficar perto demais do corpo deformado no lado +1
  (alvo por vértice = min(12 mm, folga dele no bind - 2 mm); 18 mm + margem da peça em massa/gordura, que também incham a roupa de baixo;
  margem: peitoral 20 mm, ou seja, mantém toda a folga do bind, também nos morphs de um lado; demais 0),
  a placa aberta inteira anda 2 mm para fora, na direção (c - b)/|c - b|, b = média dos pontos do corpo sob a placa
  (máx. 4 cm). Casca fechada (|c - b| < 1 cm: capacete, braçadeira) fica só com o ajuste. Nos morphs de -1..1 (massa,
  gordura, rosto, crânio) o empurrão para antes de o lado -1 (D' negado) ficar a menos de 12 mm (18 mm nas peças com margem).
Combinações lineares desses deltas continuam sendo translação + escala uniforme, então a placa nunca dobra.
Uso: blender -b --factory-startup -P armadura_gerar.py -- [id ...]   (sem ids = todas, e grava catalogos/armaduras.json)"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import wh, transferir
import roupas_lib as L

SO = set(wh.args())
C = L.Corpo()
OUT = os.path.join(wh.LAB, 'armaduras-teste')
CABECA = L.MORPHS['rosto'] + L.MORPHS['cranio'] + L.MORPHS['idade']
CAMADA3 = 0.018  # folga mínima da camada 3 no bind (contrato, seção 5)
EMPURRAO = 0.04  # máximo que uma placa aberta anda para fora num morph
MINIMO = 0.012  # folga mínima de qualquer vértice de placa (inclusive a aba interna) no corpo deformado
FORMULA = __doc__.split('Rígido com ajuste')[1].split('Uso:')[0].strip()


def juntar(*partes):
    bm = bmesh.new(); me = bpy.data.meshes.new('_j')
    for p in partes:
        p.to_mesh(me); bm.from_mesh(me); p.free()
    bpy.data.meshes.remove(me)
    return bm


def placa(regs, cortes, folga, esp=0.005, sub=1, suav=12, rente=None):
    """Placa de metal (material 0).
    rente: folga mínima depois de alisar (padrão folga - 3 mm); menor = casco mais liso (capacete não copia nariz e queixo)."""
    rente = folga - 0.003 if rente is None else rente
    bm = L.casca(C, regs, cortes)
    if sub:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    L.afastar(C, bm, lambda p, n: folga)
    # alisa: miolo pelos vizinhos, borda só ao longo da borda (corte reto, sem serrilhado); depois volta à folga mínima
    borda = {v for e in bm.edges if len(e.link_faces) == 1 for v in e.verts}
    viz = {v: [e.other_vert(v) for e in v.link_edges if v not in borda or len(e.link_faces) == 1] for v in bm.verts}
    for _ in range(suav):
        novo = {v: (v.co + sum((u.co for u in viz[v]), Vector()) / len(viz[v])) / 2 for v in bm.verts if viz[v]}
        for v, co in novo.items():
            v.co = co
    for v in bm.verts:
        q, n, _, _ = C.bvh.find_nearest(v.co)
        s = (v.co - q).dot(n)
        if s < rente:
            v.co += n * (rente - s)
    L.bainha(bm, C, esp=esp, mat=0, para_fora=0.003)
    for f in bm.faces:
        f.material_index = 0
    return bm


def casco(z0, z1, folga, visor, segs=16, rente=0.018):
    """Elmo fechado que não copia o rosto: anéis elípticos em z com semieixos = extremos da cabeça no anel + folga
    (frente e nuca separadas), cúpula elipsoidal no topo e fenda do visor entre visor=(za, zb) na frente. Material 0."""
    H = C.P[sorted({i for fi, f in enumerate(C.faces) if C.reg[fi] in L.rid(['rosto', 'couro_cabeludo', 'orelhas']) for i in f})]
    zs = sorted(set(np.round(np.linspace(z0, z1, 9), 4)) | set(visor))
    ext = []
    for z in zs:
        S = H[np.abs(H[:, 2] - z) < 0.025]
        ext.append(np.array([np.abs(S[:, 0]).max(), -S[:, 1].min(), S[:, 1].max()]) + folga)
    topo = H[:, 2].max() + folga
    aneis = list(zip(zs, ext))
    for k in (1, 2, 3):  # cúpula
        fi = np.pi / 2 * k / 4
        aneis.append((zs[-1] + (topo - zs[-1]) * np.sin(fi), ext[-1] * np.cos(fi)))
    bm = bmesh.new()
    vs = []
    for z, (a, yf, yb) in aneis:
        ts = -np.pi / 2 + 2 * np.pi * np.arange(segs) / segs
        vs.append([bm.verts.new((a * np.cos(t), (yf if np.sin(t) < 0 else yb) * np.sin(t), z)) for t in ts])
    for r in range(len(vs) - 1):
        for k in range(segs):
            q = (vs[r][k], vs[r][(k + 1) % segs], vs[r + 1][(k + 1) % segs], vs[r + 1][k])
            c = sum((v.co for v in q), Vector()) / 4
            if not (visor[0] < c.z < visor[1] and c.y < -0.04 and abs(c.x) < 0.08):
                bm.faces.new(q)
    apice = bm.verts.new((0, 0, topo))
    for k in range(segs):
        bm.faces.new((vs[-1][k], vs[-1][(k + 1) % segs], apice))
    for v in bm.verts:  # nada da cabeça a menos de 'rente' (bochechas e mandíbula entre os extremos)
        q, n, _, _ = C.bvh.find_nearest(v.co)
        s = (v.co - q).dot(n)
        if s < rente:
            v.co += n * (rente - s)
    L.bainha(bm, C, esp=0.005, mat=0, para_fora=0.003)
    for f in bm.faces:
        f.material_index = 0
    return bm


def tira(regs, cortes, folga=0.016):
    """Tira de couro (material 1), skinned."""
    bm = L.casca(C, regs, cortes)
    L.afastar(C, bm, lambda p, n: folga)
    L.bainha(bm, C, esp=0.003, mat=1)
    for f in bm.faces:
        f.material_index = 1
    return bm


def aneis(*specs):
    """Correias em volta do membro (material 1, skinned): (j0, j1, s0, s1, folga)."""
    bm = bmesh.new()
    for j0, j1, s0, s1, folga, *alc in specs:  # alcance curto nos membros: o raio de fora não pode acertar o outro membro
        alc = (alc or [0.12])[0]  # cinto (alcance longo) com 24 lados: a corda de 12 lados entra ~6 mm na cintura
        L.anel(bm, C, j0, j1, s0, s1, folga=folga, mat=1, segs=24 if alc > 0.2 else 12, alcance=alc)
    return bm


def folgas(bvh, G):
    """Distância com sinal de cada ponto à superfície (normal da face mais próxima)."""
    return np.array([(g - np.array(q[:])) @ np.array(n[:]) for g in G for q, n, _, _ in [bvh.find_nearest(Vector(g))]])


def rigidas(obj, osso, margem=0.0):
    """Ilhas de metal: peso 1 em osso(centro) e shape keys = translação + escala uniforme (fórmula no cabeçalho)."""
    me = obj.data; kb = me.shape_keys.key_blocks
    B = np.array([v.co[:] for v in me.vertices])
    pai = list(range(len(B)))
    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]; i = pai[i]
        return i
    metal = [f for f in me.polygons if f.material_index == 0]
    for f in metal:
        for a in f.vertices[1:]:
            pai[raiz(a)] = raiz(f.vertices[0])
    ilhas = {}
    for i in sorted({i for f in metal for i in f.vertices}):
        ilhas.setdefault(raiz(i), []).append(i)
    ilhas = [np.array(I) for I in ilhas.values()]
    placas = []
    for I in ilhas:
        c = B[I].mean(0); b = osso(c)
        for g in obj.vertex_groups:
            g.remove(I.tolist())
        obj.vertex_groups[b].add(I.tolist(), 1.0, 'REPLACE')
        placas.append({'I': I, 'c': c, 'X': B[I] - c,
                       'info': {'osso': b, 'vertices': len(I), 'centro': [round(float(x), 4) for x in c], 'morphs': {}}})
    D = {k.name: np.array([d.co[:] for d in k.data]) - B for k in kb[1:]}
    Fb = C.fonte.morphs
    for pl in placas:
        pl['b'] = np.mean([C.bvh.find_nearest(Vector(p))[0][:] for p in B[pl['I']]], 0)
        pl['f0'] = folgas(C.bvh, B[pl['I']]) - 0.002  # um vértice já perto no bind (ou medido contra a face errada, ex. axila) não exige mais que isso
    for nome in D:  # corpo_sexo_feminino vem antes dos corpo_f_* (ordem de morphs.json)
        fem = nome.startswith('corpo_f_')
        um_lado = nome.startswith(('corpo_sexo', 'corpo_m_', 'corpo_f_', 'idade_'))
        bvh = BVHTree.FromPolygons([Vector(p) for p in C.P + Fb[nome] + (Fb['corpo_sexo_feminino'] if fem else 0)], C.faces)
        bvh_n = not um_lado and BVHTree.FromPolygons([Vector(p) for p in C.P - Fb[nome]], C.faces)
        for pl in placas:
            I, X = pl['I'], pl['X']
            d = D[nome][I]; t = d.mean(0)
            s = 1 + float((X * (d - t)).sum() / (X * X).sum())
            extra = D['corpo_sexo_feminino'][I] if fem else 0
            e = 0.0
            alvo = np.minimum((MINIMO if um_lado and not margem else CAMADA3) + margem, pl['f0'])
            u = pl['c'] - pl['b']; u = u / np.linalg.norm(u) if np.linalg.norm(u) > 0.01 else None  # None: casca fechada
            while u is not None and e < EMPURRAO:
                if (folgas(bvh, B[I] + t + (s - 1) * X + extra) >= alvo).all():
                    break
                t2 = t + 0.002 * u
                if not um_lado and (folgas(bvh_n, B[I] - t2 - (s - 1) * X) < np.minimum(CAMADA3 if margem else MINIMO, pl['f0'])).any():
                    break  # morph de -1..1: empurrar mais o lado +1 puxaria a placa para dentro do corpo no lado -1
                t, e = t2, e + 0.002
            D[nome][I] = t + (s - 1) * X
            pl['info']['morphs'][nome] = {'t_mm': [round(float(x) * 1000, 2) for x in t], 'escala': round(s, 5), 'empurraoMm': round(e * 1000)}
    for k in kb[1:]:
        k.data.foreach_set('co', (B + D[k.name]).astype(np.float32).ravel())
    return [p['info'] for p in placas]


def ocultas_medidas(obj, alcance=0.08):
    """Cópia de roupas_gerar.ocultas_medidas: região oculta só se TODOS os vértices dela ficam sob a peça no bind."""
    me = obj.data
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [list(f.vertices) for f in me.polygons])
    coberto, out, parcial = {}, [], {}
    for r in range(len(L.NOMES)):
        vs = sorted({i for fi, f in enumerate(C.faces) if C.reg[fi] == r for i in f})
        if not vs:
            continue
        ok = 0
        for i in vs:
            if i not in coberto:
                p, n = C.P[i], C.N[i]
                hit = bvh.ray_cast(Vector(p - n * 0.001), Vector(n), alcance)[0] is not None
                if not hit:
                    q, _, _, dist = bvh.find_nearest(Vector(p))
                    hit = q is not None and dist < 0.04 and (np.array(q[:]) - p) @ n > -0.002
                if not hit:
                    hit = C.bvh.ray_cast(Vector(p + n * 0.002), Vector(n), 0.02)[0] is not None
                coberto[i] = hit
            ok += coberto[i]
        if ok == len(vs):
            out.append(r)
        elif ok:
            parcial[L.NOMES[r]] = round(ok / len(vs), 3)
    return out, parcial


LADO = lambda e, d: (lambda c: e if c[0] > 0 else d)
# corte inclinado do capacete aberto: mantém acima da reta (y=-0.12, z=1.59) -> (y=0.12, z=1.47)
ABA = ('p', (0, -0.12, 1.59), (0, -0.447, -0.894))
TORSO = ['peito', 'abdomen', 'costas_alta', 'costas_baixa', 'ombro_*', 'pescoco', 'pelve']

PECAS = [
    dict(id='arm_capacete_aberto_v01', slot='capacete', nome='Capacete aberto de teste', alvo=480,
         politicaCabelo='ocultar_tudo', politicaBarba='manter', osso=lambda c: 'Head',
         fn=lambda: placa(['couro_cabeludo', 'orelhas', 'rosto'], [ABA], 0.024, esp=0.005, suav=16, rente=0.018)),
    dict(id='arm_capacete_fechado_v01', slot='capacete', nome='Capacete fechado de teste', alvo=480,
         politicaCabelo='ocultar_tudo', politicaBarba='ocultar', osso=lambda c: 'Head',
         fn=lambda: casco(1.45, 1.66, 0.024, (1.535, 1.565))),
    dict(id='arm_peitoral_v01', slot='peitoral', nome='Peitoral de teste', alvo=690, margem=0.020,
         osso=lambda c: 'Spine' if c[2] > 1.09 else 'Spine02',
         fn=lambda: juntar(
             placa(TORSO, [('z', 'min', 1.10), ('z', 'max', 1.37), ('y', 'max', -0.005), ('ax', 'max', 0.165)], 0.035),
             placa(TORSO, [('z', 'min', 0.93), ('z', 'max', 1.12), ('y', 'max', -0.01), ('ax', 'max', 0.14)], 0.035),
             placa(TORSO, [('z', 'min', 1.04), ('z', 'max', 1.36), ('y', 'min', 0.03), ('ax', 'max', 0.14)], 0.035),
             tira(TORSO, [('z', 'min', 1.03), ('z', 'max', 1.065), ('ax', 'min', 0.11)], 0.027),
             tira(TORSO, [('z', 'min', 1.28), ('ax', 'min', 0.085), ('ax', 'max', 0.125)], 0.024))),
    dict(id='arm_ombreiras_v01', slot='ombreiras', nome='Ombreiras de teste (par)', alvo=600, osso=LADO('LeftArm', 'RightArm'),
         fn=lambda: juntar(
             placa(['ombro_*', 'braco_alto_*'], [('ax', 'min', 0.15), ('ax', 'max', 0.29), ('z', 'min', 1.25)], 0.032),
             placa(['ombro_*', 'braco_alto_*', 'braco_baixo_*'], [('ax', 'min', 0.27), ('ax', 'max', 0.33), ('z', 'min', 1.24)], 0.035),
             aneis(('LeftArm', 'LeftForeArm', 0.50, 0.57, 0.025), ('RightArm', 'RightForeArm', 0.50, 0.57, 0.025)))),
    dict(id='arm_bracadeiras_v01', slot='bracadeiras', nome='Braçadeiras de teste (par)', alvo=500, osso=LADO('LeftForeArm', 'RightForeArm'),
         fn=lambda: placa(['braco_baixo_*', 'antebraco_alto_*', 'antebraco_baixo_*'], [('ax', 'min', 0.47), ('ax', 'max', 0.62)], 0.030)),
    dict(id='arm_manoplas_v01', slot='manoplas', nome='Manoplas de teste (par)', alvo=500, osso=LADO('LeftHand', 'RightHand'),
         fn=lambda: juntar(
             placa(['mao_*', 'antebraco_baixo_*'], [('ax', 'min', 0.66), ('ax', 'max', 0.80), ('z', 'min', 1.232)], 0.030),
             placa(['antebraco_baixo_*', 'mao_*'], [('ax', 'min', 0.625), ('ax', 'max', 0.672)], 0.033))),
    dict(id='arm_grevas_v01', slot='grevas', nome='Grevas de teste (par)', alvo=600, osso=LADO('LeftLeg', 'RightLeg'),
         fn=lambda: juntar(
             placa(['coxa_baixa_*', 'canela_alta_*', 'canela_baixa_*'], [('z', 'min', 0.17), ('z', 'max', 0.50), ('y', 'max', 0.035)], 0.032),
             aneis(('LeftLeg', 'LeftFoot', 0.22, 0.28, 0.024), ('RightLeg', 'RightFoot', 0.22, 0.28, 0.024),
                   ('LeftLeg', 'LeftFoot', 0.62, 0.68, 0.024), ('RightLeg', 'RightFoot', 0.62, 0.68, 0.024)))),
    dict(id='arm_escarcelas_v01', slot='saiote', nome='Escarcelas de teste (par)', alvo=600, osso=LADO('LeftUpLeg', 'RightUpLeg'),
         fn=lambda: juntar(
             placa(['pelve', 'coxa_alta_*'], [('z', 'min', 0.60), ('z', 'max', 0.82), ('y', 'max', -0.02), ('ax', 'min', 0.035), ('ax', 'max', 0.17)], 0.030),
             aneis(((0, 0.012, 0.905), (0, 0.012, 0.865), 0, 1, 0.035, 0.4)),
             tira(['pelve'], [('z', 'min', 0.80), ('z', 'max', 0.89), ('ax', 'min', 0.075), ('ax', 'max', 0.10), ('y', 'max', 0.0)], 0.027))),
]
FAMILIAS = ['metal_fosco', 'couro_escuro']

catalogo, rel = [], []
for d in PECAS:
    if SO and d['id'] not in SO:
        continue
    cabeca = d['slot'] == 'capacete'
    obj = L.para_objeto(C, d['fn'](), d['id'], FAMILIAS)
    bruto = len(obj.data.polygons)
    L.decimar(obj, d['alvo'])
    L.garantir_folga(C, obj, CAMADA3)  # a decimação corta cordas para dentro: volta tudo à folga mínima da camada 3
    L.finalizar(C, obj, suavizar=2)
    if cabeca:
        transferir.transferir(C.fonte, obj, morphs=CABECA, pesos=False, regiao=False)
    placas = rigidas(obj, d['osso'], d.get('margem', 0.0))
    o1 = L.lod1(C, obj, 0.5, suavizar=2)
    if cabeca:
        transferir.transferir(C.fonte, o1, morphs=CABECA, pesos=False, regiao=False)
    rigidas(o1, d['osso'], d.get('margem', 0.0))
    ocultas, parcial = ocultas_medidas(obj)
    pasta = os.path.join(OUT, d['id'])
    arqs = L.exportar_item(C, obj, o1, pasta, d['id'])
    usados = sorted({obj.data.materials[f.material_index].name for f in obj.data.polygons})
    mats = {m: m[4:] for m in usados}
    canais = ['A', 'B'][:len(usados)]
    tags = ['armadura:teste', 'neutra', 'slot:' + d['slot'], 'modo:rigido-com-ajuste', 'id:' + d['id']]
    pol = {k: d[k] for k in ('politicaCabelo', 'politicaBarba') if k in d}
    ossos = sorted({p['osso'] for p in placas})
    man = {'id': d['id'], 'nome': d['nome'], 'categoria': 'armadura', 'slot': d['slot'], 'camada': 3, 'versao': 'v01',
           'oficial': False, 'nota': 'Peça neutra de validação técnica, sem identidade de facção.',
           'gerador': 'ferramentas/bpy/armadura_gerar.py', 'base': 'base/base-parametrica_v01_lod0.glb', 'ossos': 19,
           'ossosPlacas': ossos, 'uv': 'TEXCOORD_0 em unidades de 2 m (1,0 = 2 m); shader multiplica por escalaUV da camada',
           'materiais': mats, 'canaisCor': canais, 'regioesOcultas': ocultas, 'regioesOcultasNomes': [L.NOMES[r] for r in ocultas],
           'coberturaParcial': parcial, 'tags': tags, 'conflitos': [], **pol,
           'ajusteRigido': {'modo': 'rígido com ajuste', 'formula': FORMULA, 'minimoMm': MINIMO * 1000, 'margemMm': d.get('margem', 0.0) * 1000,
                            'tiras': 'material couro_escuro: skinned com ferramentas/bpy/transferir.py (pesos suavizados, morphs transferidos e corrigidos para fora do corpo)',
                            'lod1': 'mesmo ajuste recalculado nas ilhas do LOD1', 'placasLod0': placas}, **arqs}
    wh.salvar_json(os.path.join(pasta, 'manifest.json'), man)
    catalogo.append({'id': d['id'], 'nome': d['nome'], 'peso': 1, 'sexo': 'u', 'slot': d['slot'], 'camada': 3,
                     'lod0': f"armaduras-teste/{d['id']}/{arqs['lod0']['arquivo']}", 'lod1': f"armaduras-teste/{d['id']}/{arqs['lod1']['arquivo']}",
                     'sha256': {k: arqs[k]['sha256'] for k in ('lod0', 'lod1')}, 'triangulos': {k: arqs[k]['triangulos'] for k in ('lod0', 'lod1')},
                     'regioesOcultas': ocultas, 'materiais': mats, 'canaisCor': canais, 'tags': tags, 'conflitos': [], **pol})
    rel.append({'id': d['id'], 'bruto': bruto, 'tri': [arqs['lod0']['triangulos'], arqs['lod1']['triangulos']], 'placas': len(placas), 'ossos': ossos,
                'ocultas': man['regioesOcultasNomes'], 'parcial': parcial})
    print('ARMADURA', rel[-1])
    for o in (obj, o1):
        me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)

if not SO:
    wh.salvar_json(os.path.join(wh.LAB, 'catalogos', 'armaduras.json'),
                   {'categoria': 'armaduras', 'versao': '1.0.0', 'notas': 'Armaduras de TESTE, neutras e não oficiais (F7, agente 09). '
                    'Gerado por ferramentas/bpy/armadura_gerar.py; regioesOcultas medidas no bind. Conflitos id:* medidos por ferramentas/bpy/armadura_teste.py.',
                    'itens': catalogo})
    wh.salvar_json(os.path.join(wh.LAB, 'relatorios', 'tecnico', '09-geracao.json'), rel)
