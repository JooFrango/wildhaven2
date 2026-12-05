"""F3 / agentes 03A e 03B: gera cabelos e barbas (LOD0 e LOD1), skinned em Head, com morphs transferidos da base.
Uso: blender -b --factory-startup -P cabelo_gerar.py -- cabelos|barbas [id ...] [--previa pasta]
  sem ids = todos. --previa: só renderiza prévias (sem exportar) para iterar a forma.
Saída por item: <cabelos|barbas>/<id>/<id>_lod0.glb, <id>_lod1.glb, manifest.json e <id>_fonte.json (parâmetros)."""
import os, sys, json, math, zlib
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import wh
import transferir as tr
import cabelo_geo as G

MORPHS = json.load(open(os.path.join(wh.LAB, 'contratos', 'morphs.json'), encoding='utf-8'))
LISTA_MORPHS = MORPHS['rosto'] + MORPHS['cranio'] + MORPHS['idade'] + ['corpo_sexo_feminino']
BIB = json.load(open(os.path.join(wh.LAB, 'materiais', 'biblioteca.json'), encoding='utf-8'))
REP = {c['familia']: c['metrosPorRepeticao'] for c in BIB['camadas']}
ORC = json.load(open(os.path.join(wh.LAB, 'contratos', 'orcamentos.json'), encoding='utf-8'))['triangulos']
UV_METROS = 2.0  # biblioteca.json: UV 1,0 = 2 m; o runtime multiplica u por escalaUV (só u nas camadas de cabelo)
C_CABECA = (0.0, 0.005, 1.555)
C_ROSTO = (0.0, 0.0, 1.50)
SUB = G.SUBREGIOES  # barbas trocam por barba_estilos.SUBREGIOES / classificar
CLASSIF = G.classificar


class Ctx:
    def __init__(self, base):
        me = base.data
        kb = me.shape_keys.key_blocks
        P = np.array([kb['Basis'].data[i].co[:] for i in range(len(me.vertices))])
        self.P = P
        self.faces = [tuple(f.vertices) for f in me.polygons]
        self.corpo = G.Corpo(P, self.faces)
        self.cab = G.Campo(self.corpo, C_CABECA, th_min=-58.0)
        self.rosto = G.Campo(self.corpo, C_ROSTO, th_min=-75.0)
        self.regiao = np.array([d.value for d in me.attributes['regiao'].data])
        N = np.zeros_like(P)
        for f in self.faces:  # normal de vértice ponderada pela área
            a, b, c = P[f[0]], P[f[1]], P[f[2]]
            n = np.cross(b - a, c - a) if len(f) == 3 else np.cross(P[f[2]] - P[f[0]], P[f[3]] - P[f[1]])
            for i in f:
                N[i] += n
        self.N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def malha_blender(nome, V, T, UV, sub, material, angulo=38):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(v) for v in V], [], [tuple(t) for t in T])
    me.validate(clean_customdata=False)
    uv = me.uv_layers.new(name='UV')
    for f, cantos in zip(me.polygons, UV):
        for li, c in zip(f.loop_indices, cantos):
            uv.data[li].uv = c
    a = me.attributes.new('subregiao', 'INT', 'FACE')
    for f, s in zip(me.polygons, sub):
        a.data[f.index].value = s
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(angulo))
    me.materials.append(material)
    ob = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(familia):
    nome = 'mat:' + familia
    m = bpy.data.materials.get(nome)
    if m is None:
        m = bpy.data.materials.new(nome)
        m.use_backface_culling = True
        m.diffuse_color = (0.30, 0.22, 0.14, 1)
        m.use_nodes = True
        bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Base Color'].default_value = (0.30, 0.22, 0.14, 1)
        bsdf.inputs['Roughness'].default_value = 0.55
    return m


def ordenar(V, T, UV, tags, C):
    """Rotula cada triângulo (explícito ou pela posição) e ordena pela sequência de SUB."""
    V = np.array(V)
    sub = []
    for t, tg in zip(T, tags):
        sub.append(SUB.index(tg if tg else CLASSIF(V[list(t)].mean(0), np.array(C))))
    ordem = sorted(range(len(T)), key=lambda i: (sub[i], i))
    return V, [T[i] for i in ordem], [UV[i] for i in ordem], [sub[i] for i in ordem]


def faixas(sub):
    out, i = {}, 0
    for k, nome in enumerate(SUB):
        n = sum(1 for s in sub if s == k)
        if n:
            out[nome] = [i, n]
        i += n
    return out


def ler_malha(ob):
    me = ob.data
    me.calc_loop_triangles()
    V = [v.co[:] for v in me.vertices]
    uv = me.uv_layers['UV'].data
    sa = me.attributes['subregiao'].data
    T, UV, S = [], [], []
    for t in me.loop_triangles:
        T.append(tuple(t.vertices)); UV.append(tuple(tuple(uv[l].uv) for l in t.loops)); S.append(sa[t.polygon_index].value)
    return V, T, UV, S


class _Malha:
    def __init__(self, V, T):
        self.V, self.T = V, T


def lod1(ob0, nome, material_, angulo=38, corpo=None, hmin=0.002):
    mod = ob0.modifiers.new('dec', 'DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = 0.5
    mod.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get()
    tmp = bpy.data.meshes.new_from_object(ob0.evaluated_get(dg))
    ob0.modifiers.remove(mod)
    obt = bpy.data.objects.new('tmp', tmp)
    V, T, UV, S = ler_malha(obt)
    bpy.data.objects.remove(obt); bpy.data.meshes.remove(tmp)
    if corpo is not None:  # o decimate achata as faces sobre o crânio facetado: devolve a folga mínima
        m = _Malha(V, T); G.inflar(m, corpo, hmin=hmin); V = m.V
    ordem = sorted(range(len(T)), key=lambda i: (S[i], i))
    return malha_blender(nome, V, [T[i] for i in ordem], [UV[i] for i in ordem], [S[i] for i in ordem], material_, angulo)


def preparar(ob, arm, fonte, regiao):
    me = ob.data
    uvr = me.uv_layers.new(name='REGIAO')
    for l in uvr.data:
        l.uv = (float(regiao), 1.0)  # o exportador glTF grava v como 1 - v: TEXCOORD_1.y = canal 0
    me.uv_layers.active = me.uv_layers['UV']
    me.uv_layers['UV'].active_render = True
    criados = tr.transferir(fonte, ob, morphs=LISTA_MORPHS, pesos=True, regiao=False, ossos_fixos={'Head': 1.0})
    ob.parent = arm
    md = ob.modifiers.new('Armature', 'ARMATURE')
    md.object = arm
    return criados


def configs_base(cat, base):
    """Pares (BVH da base deformada, pesos) das configurações do teste de encaixe (cabelo_encaixe.py)."""
    import cabelo_encaixe as ENC
    rostos = json.load(open(os.path.join(wh.LAB, 'catalogos', 'rostos.json'), encoding='utf-8'))['itens']
    cfgs = ENC.configuracoes_cabelo(rostos) if cat == 'cabelos' else ENC.configuracoes_barba(rostos)
    BB, BD, _ = ENC.chaves(base)
    BF = [tuple(f.vertices) for f in base.data.polygons]
    return [(ENC.bvh_de(ENC.deformar(BB, BD, p), BF), p) for _, p in cfgs]


def folgar(ob, cfgs, hmin=0.0006, iters=6, alcance=0.02):
    """Depois da transferência: em cada configuração de morphs (base e peça deformadas com os mesmos pesos), onde
    uma amostra da peça (vértice, centroide ou meio de aresta) fica a menos de hmin da pele, empurra os vértices do
    triângulo pela normal da pele. O deslocamento vai para a Basis e para todas as shape keys (os deltas ficam)."""
    me = ob.data
    kb = me.shape_keys.key_blocks
    n = len(me.vertices)

    def ler(k):
        a = np.zeros(n * 3); k.data.foreach_get('co', a); return a.reshape(n, 3)
    B = ler(kb[0]); D = {k.name: ler(k) - B for k in kb[1:]}
    me.calc_loop_triangles()
    T = np.array([tuple(t.vertices) for t in me.loop_triangles])
    bc = np.array([[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1]])
    total = np.zeros((n, 3))
    for it in range(iters):
        push = np.zeros((n, 3)); mx = np.zeros(n)
        for bvh, pesos in cfgs:
            V = B + total
            for k, w in pesos.items():
                if w and k in D:
                    V = V + D[k] * w
            for t in T:
                P3 = V[t]
                for w in bc:
                    s, loc, nrm = G.sd_bvh(bvh, w @ P3)
                    if -alcance < s < hmin:
                        d = hmin - s
                        for j, vi in enumerate(t):
                            if w[j] > 0 and d > mx[vi]:
                                mx[vi] = d; push[vi] = nrm * d * 1.15
        if not mx.any():
            break
        total += push
    if total.any():
        flat = total.reshape(-1)
        for k in kb:
            a = np.zeros(n * 3); k.data.foreach_get('co', a); k.data.foreach_set('co', a + flat)
        a = np.zeros(n * 3); me.vertices.foreach_get('co', a); me.vertices.foreach_set('co', a + flat)
        me.update()
    return float(np.linalg.norm(total, axis=1).max()), it + 1


def main():
    a = wh.args()
    cat = a[0]
    previa = None
    if '--previa' in a:
        i = a.index('--previa'); previa = a[i + 1]; a = a[:i] + a[i + 2:]
    ids = a[1:]
    if cat == 'cabelos':
        import cabelo_estilos as EST
    else:
        import barba_estilos as EST
        global SUB, CLASSIF
        SUB, CLASSIF = EST.SUBREGIOES, EST.classificar
    estilos = EST.ESTILOS
    if ids:
        estilos = [e for e in estilos if e['id'] in ids]
    bpy.ops.wm.open_mainfile(filepath=os.path.join(wh.LAB, 'base', 'base-parametrica_v01_fonte.blend'))
    base = bpy.data.objects['HunterBase']
    arm = bpy.data.objects['Hunter_Humanoid_19']
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o is not base:
            bpy.data.objects.remove(o)
    ctx = Ctx(base)
    fonte = tr.Fonte(base)
    cfgs = None if previa else configs_base(cat, base)
    resumo = []
    for est in estilos:
        rng = np.random.default_rng(zlib.crc32(est['id'].encode()))
        M = G.Malha()
        familia = est['familia']
        ctx.rep = UV_METROS
        info = est['fn'](ctx, M, rng, UV_METROS) or {}
        G.inflar(M, ctx.corpo, hmin=est.get('hmin', 0.002))
        if est.get('pos'):
            est['pos'](ctx, M)
        C = C_CABECA if cat == 'cabelos' else C_ROSTO
        V, T, UV, sub = ordenar(M.V, M.T, M.UV, M.tag, C)
        mat = material(familia)
        ob0 = malha_blender(est['id'] + '_lod0', V, T, UV, sub, mat, est.get('angulo', 38))
        ntri = len(T)
        orc = ORC[est['orcamento']]
        teto = orc['teto']
        print(f"[{est['id']}] {ntri} tri (teto {teto})", flush=True)
        if previa:
            previa_render(ctx, base, ob0, est, os.path.join(previa, est['id'] + '.png'))
            bpy.data.objects.remove(ob0)
            resumo.append({'id': est['id'], 'tri': ntri})
            continue
        ob1 = lod1(ob0, est['id'] + '_lod1', mat, est.get('angulo', 38), ctx.corpo, est.get('hmin', 0.002))
        regiao = 1 if cat == 'cabelos' else 0
        pasta = os.path.join(wh.LAB, cat, est['id'])
        os.makedirs(pasta, exist_ok=True)
        man = {'id': est['id'], 'categoria': cat, 'orcamento': est['orcamento'], 'material': mat.name,
               'familia': familia, 'texturaCapilar': f'texturas/materiais/{familia}.png',
               'metrosPorRepeticao': REP[familia], 'uv': 'TEXCOORD_0: u = metros / 2 em torno da mecha (o runtime multiplica u por escalaUV); v = 0 na raiz -> 1 na ponta, sem escala', 'escalaUV': round(2.0 / REP[familia], 4),
               'regiao': {'TEXCOORD_1.x': regiao, 'TEXCOORD_1.y': 0}, 'ossos': {'Head': 1.0},
               'gerador': 'ferramentas/bpy/cabelo_gerar.py + cabelo_geo.py + ' + ('cabelo_estilos.py' if cat == 'cabelos' else 'barba_estilos.py'),
               'fonte': f'{est["id"]}_fonte.json', 'lods': {}}
        for k, ob in ((0, ob0), (1, ob1)):
            ob.data['subregioes'] = json.dumps(faixas([d.value for d in ob.data.attributes['subregiao'].data]))
            criados = preparar(ob, arm, fonte, regiao)
            empurrao, voltas = folgar(ob, cfgs)
            print(f"  lod{k}: folga multi-config {empurrao * 1000:.2f} mm em {voltas} volta(s)", flush=True)
            man.setdefault('folgaMorphs_mm', {})[f'lod{k}'] = round(empurrao * 1000, 2)
            arq = os.path.join(pasta, f"{est['id']}_lod{k}.glb")
            sha = wh.exportar(arq, objetos=[arm, ob], morphs=True, extras=True)
            ob.data.calc_loop_triangles()
            man['lods'][f'lod{k}'] = {'arquivo': os.path.basename(arq), 'sha256': sha, 'bytes': os.path.getsize(arq),
                                      'triangulos': len(ob.data.loop_triangles), 'vertices': len(ob.data.vertices),
                                      'ossos': 19, 'influencias': 1, 'morphs': criados,
                                      'subregioes': faixas([d.value for d in ob.data.attributes['subregiao'].data])}
        man['triangulos'] = {'lod0': man['lods']['lod0']['triangulos'], 'lod1': man['lods']['lod1']['triangulos']}
        man.update({k: v for k, v in est.items() if not callable(v)})
        man.update(info)
        wh.salvar_json(os.path.join(pasta, 'manifest.json'), man)
        wh.salvar_json(os.path.join(pasta, f"{est['id']}_fonte.json"),
                       {'id': est['id'], 'semente': zlib.crc32(est['id'].encode()), 'parametros': est.get('parametros', {}),
                        'nota': 'A forma é gerada pela função do estilo em ' + man['gerador'] + ' com esta semente.'})
        resumo.append({'id': est['id'], 'tri': man['triangulos']})
        for ob in (ob0, ob1):
            bpy.data.objects.remove(ob)
    print('RESUMO', json.dumps(resumo), flush=True)


def previa_render(ctx, base, ob, est, saida):
    import cabelo_render as CR
    kb = base.data.shape_keys.key_blocks
    for k in kb:
        k.value = 0.0
    kb['corpo_sexo_feminino'].value = 1.0 if est.get('sexo') == 'f' else 0.0
    wh.pose_repouso()
    wh.previa_sexo(est.get('sexo') == 'f')
    CR.cena()
    cor = next(c for c in CR.cores() if c['id'] == 'castanho_claro')
    CR.escala_u(ob, 2.0 / REP[est['familia']])
    CR.aplicar(ob, CR.textura_colorida(est['familia'], cor))
    zc, esc = est.get('enquadrar', (1.57, 0.42))
    tiras = CR.vistas((0, 90, 180, 35), zc, esc, 300)
    CR.salvar(np.concatenate(tiras, 1), saida)


if __name__ == '__main__':
    main()
