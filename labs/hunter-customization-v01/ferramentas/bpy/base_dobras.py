"""Faces da base que invertem (normal . normal do Basis < 0) nas combinações de corpo alcançáveis
(sexo x tipo x massa x gordura x idade idosa, todos nos extremos). Mede quantas e qual área (no Basis).
Uso: blender -b --factory-startup -P base_dobras.py -- <relatorio.json>"""
import os, sys, itertools, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
import wh

rel = wh.args()[0]
wh.limpar()
base = [o for o in wh.importar(os.path.join(wh.LAB, 'base', 'base-parametrica_v01_lod0.glb')) if o.type == 'MESH' and o.data.materials][0]
kb = base.data.shape_keys.key_blocks
F = np.array([list(f.vertices) for f in base.data.polygons])
assert F.shape[1] == 3


def normais(V):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    a = np.linalg.norm(n, axis=1)
    return n / np.maximum(a, 1e-12)[:, None], a / 2


V0 = np.array([v.co[:] for v in kb['Basis'].data]); N0, A0 = normais(V0)
D = {k.name: np.array([v.co[:] for v in k.data]) - V0 for k in kb[1:]}
mm2 = lambda a: round(float(a) * 1e6, 1)
casos = []
for sx, tp, m, g, i in itertools.product('mf', (None, 'magro', 'musculoso', 'robusto', 'pesado'), (-1, 0, 1), (-1, 0, 1), (0, 1)):
    W = {'corpo_massa': m, 'corpo_gordura': g, 'idade_idosa': i}
    if sx == 'f':
        W['corpo_sexo_feminino'] = 1
    if tp:
        W[f'corpo_{sx}_{tp}'] = 1
    V = V0 + sum(D[k] * w for k, w in W.items() if w)
    inv = np.where((normais(V)[0] * N0).sum(1) < 0)[0]
    if len(inv):
        j = inv[np.argmax(A0[inv])]
        casos.append({'corpo': f'{sx}-{tp or "atletico"}', 'massa': m, 'gordura': g, 'idosa': i, 'faces': len(inv),
                      'areaMm2': mm2(A0[inv].sum()), 'maiorMm2': mm2(A0[j]), 'maiorEm': np.round(V0[F[j]].mean(0), 3).tolist()})
reais = [c for c in casos if c['maiorMm2'] >= 60]
res = {'combinacoes': 180, 'comInversao': len(casos), 'comInversaoAcimaDe60mm2': len(reais),
       'basis': {'faces': len(F), 'medianaMm2': mm2(np.median(A0)), 'abaixoDe1mm2': int((A0 * 1e6 < 1).sum()), 'abaixoDe60mm2': int((A0 * 1e6 < 60).sum())},
       'piorAreaMm2': max((c['areaMm2'] for c in casos), default=0), 'piores': sorted(casos, key=lambda c: -c['maiorMm2'])[:12],
       'nota': 'Faces abaixo de 60 mm2 são lascas do Basis (a mediana é ~1.360 mm2): a inversão delas não aparece na tela. '
               'As inversões reais ficam em dobras côncavas (axila, virilha, topo do ombro) só nos extremos de massa/gordura.'}
wh.salvar_json(rel, res)
print('DOBRAS', json.dumps({k: res[k] for k in ('comInversao', 'comInversaoAcimaDe60mm2', 'piorAreaMm2')}))
