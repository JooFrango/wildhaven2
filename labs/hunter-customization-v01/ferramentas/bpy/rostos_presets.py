"""F3 / agente 02: 40 presets de rosto (m01..m20, f01..f20) sobre os morphs faciais da base, com teste de distinção
e lâmina renderizada a partir do GLB reimportado.
Uso: blender -b -P rostos_presets.py -- <base_lod0.glb> <catalogo_saida.json> <lamina.png> <relatorio.json>"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import wh

glb, out_cat, out_lam, out_rel = wh.args()[:4]
MORPHS = json.load(open(os.path.join(wh.LAB, 'contratos', 'morphs.json'), encoding='utf-8'))
ROSTO = MORPHS['rosto']
SOBR = ['sob_reta', 'sob_arco_suave', 'sob_arco_alto', 'sob_angular', 'sob_grossa_reta', 'sob_fina', 'sob_cerrada',
        'sob_descendente', 'sob_ascendente', 'sob_falhada']
RAIO = 2.2          # plausibilidade: soma dos quadrados dos pesos <= RAIO
MIN_DIST_MM = 3.5   # distinção: RMS mínimo entre dois presets nos vértices da cabeça

wh.limpar(); wh.importar(glb); wh.pose_repouso()
m = next(o for o in bpy.data.objects if o.type == 'MESH')
kb = m.data.shape_keys.key_blocks
base = np.array([v.co[:] for v in kb['Basis'].data])
D = {n: np.array([v.co[:] for v in kb[n].data]) - base for n in ROSTO + ['corpo_sexo_feminino']}
cab = np.linalg.norm(sum(np.abs(D[n]) for n in ROSTO), axis=1) > 1e-5  # vértices afetados por algum morph facial

def forma(p, fem):
    X = base + (D['corpo_sexo_feminino'] if fem else 0)
    for n, w in p.items():
        X = X + D[n] * w
    return X[cab]

rng = np.random.default_rng(20261205)
presets, formas = [], []
for sexo in ('m', 'f'):
    for i in range(20):
        if sexo == 'm' and i == 0:
            p = {}  # m01 = rosto do V05
        else:
            for _ in range(2000):
                k = int(rng.integers(5, 10))
                nomes = sorted(rng.choice(ROSTO, k, replace=False).tolist())
                w = rng.uniform(-0.85, 0.85, k)
                if (w ** 2).sum() > RAIO:
                    w *= np.sqrt(RAIO / (w ** 2).sum())
                p = {n: round(float(x), 3) for n, x in zip(nomes, w)}
                f = forma(p, sexo == 'f')
                mesmos = [g for (s2, g) in formas if s2 == sexo]
                if all(np.sqrt(((f - g) ** 2).sum(1).mean()) * 1000 >= MIN_DIST_MM for g in mesmos):
                    break
        formas.append((sexo, forma(p, sexo == 'f')))
        presets.append({'id': f'{sexo}{i + 1:02d}', 'nome': f'{sexo.upper()}{i + 1:02d}', 'peso': 1, 'sexo': sexo,
                        'tags': ['rosto'] + (['ancora_v05'] if not p else []), 'pesosMorph': p,
                        'sobrancelhaPadrao': SOBR[(i * 3 + (sexo == 'f')) % len(SOBR)]})
# distância mínima medida entre pares do mesmo sexo
dmin = {}
for s in 'mf':
    F = [g for (s2, g) in formas if s2 == s]
    dmin[s] = round(min(np.sqrt(((F[a] - F[b]) ** 2).sum(1).mean()) * 1000 for a in range(len(F)) for b in range(a + 1, len(F))), 2)
wh.salvar_json(out_cat, {'categoria': 'rostos', 'versao': '1.0.0',
                         'notas': 'Presets = pesos dos 21 morphs faciais (ajustes somam). m01 = rosto do V05. f* assumem corpo_sexo_feminino = 1.',
                         'raioPlausibilidade': RAIO, 'itens': presets})

# lâmina: cabeças de frente e a três-quartos, 5 por linha
wh.previa_sexo(False)
tmp = os.path.abspath(out_lam) + '.t.png'
tiles = []
for p in presets:
    for k in kb:
        k.value = 0.0
    kb['corpo_sexo_feminino'].value = 1.0 if p['sexo'] == 'f' else 0.0
    for n, w in p['pesosMorph'].items():
        kb[n].value = w
    wh.lamina(tmp, vistas=(0, 35), recorte=(1.40, 1.72), lado=180)
    im = bpy.data.images.load(tmp)
    tiles.append(np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], 4)); bpy.data.images.remove(im)
os.remove(tmp)
linhas = [np.concatenate(tiles[i:i + 5], 1) for i in range(0, len(tiles), 5)]
folha = np.concatenate(linhas[::-1], 0)
o = bpy.data.images.new('rostos', folha.shape[1], folha.shape[0]); o.pixels = folha.ravel()
o.filepath_raw = out_lam; o.file_format = 'WEBP' if out_lam.endswith('.webp') else 'PNG'; o.save()
wh.salvar_json(out_rel, {'presets': len(presets), 'distanciaMinimaParMesmoSexo_mm': dmin, 'limiar_mm': MIN_DIST_MM,
                         'raioPlausibilidade': RAIO, 'glb': os.path.basename(glb), 'glbSha256': wh.sha256(glb)})
print('ROSTOS', dmin)
