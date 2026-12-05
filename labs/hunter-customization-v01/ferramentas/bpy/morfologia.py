"""Morphs anatômicos da Base Paramétrica V01 (numpy puro, sem bpy).
Cada morph é um campo de deslocamento composto de primitivas anatômicas: escala radial em torno do eixo
de cada osso (com perfil ao longo do osso), largura/profundidade do tronco por altura, volumes localizados
(seios, barriga, glúteos, deltoides) e deslocamento rígido de cadeias (ombros e quadris).
Coordenadas do Blender: Z para cima, frente = -Y, +X = esquerda do personagem."""
import numpy as np

FILHO = {'LeftArm': 'LeftForeArm', 'LeftForeArm': 'LeftHand', 'RightArm': 'RightForeArm', 'RightForeArm': 'RightHand',
         'LeftUpLeg': 'LeftLeg', 'LeftLeg': 'LeftFoot', 'RightUpLeg': 'RightLeg', 'RightLeg': 'RightFoot',
         'neck': 'Head', 'LeftShoulder': 'LeftArm', 'RightShoulder': 'RightArm'}
LADOS = (('Left', 1.0), ('Right', -1.0))


def suave(d, r):
    """Queda suave (1-(d/r)^2)^2, zero fora do raio."""
    q = np.clip(1 - (d / r) ** 2, 0, 1)
    return q * q


def gauss(z, c, h):
    return np.exp(-((z - c) / h) ** 2)


class Contexto:
    def __init__(self, P, W, ossos, juntas, caudas, marcos, faces):
        self.P0 = P.astype(np.float64); self.W = W; self.ossos = ossos
        self.J = juntas; self.T = caudas; self.marcos = marcos; self.faces = faces
        self.n = len(P)
        w = lambda *ns: sum(W[:, ossos.index(n)] for n in ns)
        self.w = w
        self.tronco = w('Hips', 'Spine02', 'Spine') + 0.5 * w('neck', 'LeftShoulder', 'RightShoulder')
        self.cabeca = w('Head')
        hm = self.cabeca > 0.9
        self.cab_c = P[hm].mean(0)
        # linha central do tronco: y médio por faixa de altura
        tm = (self.tronco > 0.5) & (np.abs(P[:, 0]) < 0.2)
        zs = np.arange(0.70, 1.46, 0.04)
        ys = [P[tm & (np.abs(P[:, 2] - z) < 0.03), 1].mean() if (tm & (np.abs(P[:, 2] - z) < 0.03)).any() else np.nan for z in zs]
        ys = np.array(ys); ok = ~np.isnan(ys)
        self._zs, self._ys = zs[ok], ys[ok]
        self.marco = self._marcos_cabeca(P)

    def yc(self, z):
        return np.interp(z, self._zs, self._ys)

    def _frente(self, P, x, z, raio=0.015):
        # a cabeça tem poucos vértices: alarga a janela até achar pele (antes caía num ponto fora do rosto)
        for r in (raio, raio * 1.5, raio * 2.2, raio * 3.2):
            m = (self.cabeca > 0.5) & (np.abs(P[:, 0] - x) < r) & (np.abs(P[:, 2] - z) < r)
            if m.any():
                return P[m, 1].min()
        raise ValueError(f'sem pele perto de x={x} z={z}')

    def _marcos_cabeca(self, P):
        M = {}
        h = self.cabeca > 0.5
        for lado, s in (('e', 1), ('d', -1)):
            ox, oz = self.marcos['olho_' + lado]
            M['olho_' + lado] = np.array([ox, self._frente(P, ox, oz), oz])
        meio = h & (np.abs(P[:, 0]) < 0.01)
        nz = meio & (P[:, 2] > 1.48) & (P[:, 2] < 1.55)
        M['nariz'] = P[nz][np.argmin(P[nz, 1])]
        bz = float(self.marcos['boca'][1])
        M['boca'] = np.array([0.0, self._frente(P, 0.0, bz, 0.01), bz])
        fr = meio & (P[:, 1] < self.cab_c[1] - 0.04)
        M['queixo'] = P[fr][np.argmin(P[fr, 2])]
        for lado, s in (('e', 1), ('d', -1)):
            mj = h & (P[:, 2] > 1.42) & (P[:, 2] < 1.49) & (s * P[:, 0] > 0)
            M['mandibula_' + lado] = P[mj][np.argmax(s * P[mj, 0])]
            M['maca_' + lado] = np.array([s * 0.05, self._frente(P, s * 0.05, 1.525, 0.02), 1.525])
            ore = h & (s * P[:, 0] > 0.068) & (P[:, 2] > 1.46) & (P[:, 2] < 1.60)
            ore &= (P[:, 1] > -0.03) & (P[:, 1] < 0.05)
            M['orelha_' + lado] = P[ore].mean(0)
            M['orelha_raiz_' + lado] = M['orelha_' + lado] * np.array([0.075 / abs(M['orelha_' + lado][0]), 1, 1])
        M['testa'] = np.array([0.0, self._frente(P, 0.0, 1.61, 0.02), 1.61])
        M['arcada'] = np.array([0.0, self._frente(P, 0.0, 1.575, 0.02), 1.575])
        return M


# ---------- primitivas de corpo ----------
def eixo_osso(ctx, nome):
    A = ctx.J[nome]
    if nome in FILHO:
        B = ctx.J[FILHO[nome]]
    elif 'Hand' in nome:
        B = A + np.array([0.17 * (1 if nome.startswith('Left') else -1), 0, 0])
    elif 'Foot' in nome:
        B = np.array([A[0], -0.17, 0.03])
    elif nome == 'Head':
        B = A + np.array([0, 0, 0.25])
    else:
        B = ctx.T[nome]
    return A, B


def radial(ctx, P, nome, perfil):
    """Escala radial em torno do eixo do osso: r' = r * (1 + perfil(t)), ponderado pelo peso do osso."""
    A, B = eixo_osso(ctx, nome)
    ax = B - A; L2 = ax @ ax
    t = np.clip(((P - A) @ ax) / L2, 0, 1)
    rv = P - (A + t[:, None] * ax)
    return rv * (perfil(t) * ctx.W[:, ctx.ossos.index(nome)])[:, None]


def escala_em(ctx, P, nome, s):
    """Escala uniforme em torno da junta (mãos e pés)."""
    A = ctx.J[nome]
    return (P - A) * (s * ctx.W[:, ctx.ossos.index(nome)])[:, None]


def tronco(ctx, P, largura, profundidade_f, profundidade_t):
    """largura/profundidade: funções de z (fração). Só onde o peso é do tronco."""
    z = P[:, 2]; yc = ctx.yc(z)
    frente = P[:, 1] < yc
    d = np.zeros_like(P)
    d[:, 0] = P[:, 0] * largura(z)
    dy = (P[:, 1] - yc)
    d[:, 1] = np.where(frente, dy * profundidade_f(z), dy * profundidade_t(z))
    return d * np.clip(ctx.tronco, 0, 1)[:, None]


def cadeia(ctx, lado, membro, vetor):
    """Desloca rigidamente braço ou perna inteiros (ombro/quadril mais largos), com transição pelo peso."""
    nomes = {'braco': ['Arm', 'ForeArm', 'Hand'], 'perna': ['UpLeg', 'Leg', 'Foot']}[membro]
    w = sum(ctx.W[:, ctx.ossos.index(lado + n)] for n in nomes)
    if membro == 'braco':
        w = w + 0.5 * ctx.W[:, ctx.ossos.index(lado + 'Shoulder')]
    return np.outer(np.clip(w, 0, 1), vetor)


def volume(P, centro, raios, vetor, mascara=None):
    """Volume localizado: deslocamento ao longo de 'vetor' com queda elipsoidal."""
    q = (((P - centro) / raios) ** 2).sum(1)
    f = np.clip(1 - q, 0, 1) ** 2
    if mascara is not None:
        f = f * mascara
    return np.outer(f, vetor)


def corpo(ctx, P, k):
    """Morph de corpo parametrizado. k: dicionário de coeficientes (ausente = 0)."""
    g = lambda n: k.get(n, 0.0)
    z = P[:, 2]
    D = np.zeros_like(P)
    larg = lambda zz: (g('ombros') * gauss(zz, 1.30, 0.06) + g('peito') * gauss(zz, 1.20, 0.07)
                       + g('cintura') * gauss(zz, 1.02, 0.07) + g('quadril') * gauss(zz, 0.86, 0.07))
    prof_f = lambda zz: (g('peito_prof') * gauss(zz, 1.20, 0.08) + g('barriga_prof') * gauss(zz, 1.00, 0.09)
                         + g('quadril_prof') * gauss(zz, 0.86, 0.06))
    prof_t = lambda zz: (g('costas_prof') * gauss(zz, 1.18, 0.10) + g('lombar_prof') * gauss(zz, 1.00, 0.07)
                         + g('gluteo') * gauss(zz, 0.84, 0.06))
    D += tronco(ctx, P, larg, prof_f, prof_t)
    yc = ctx.yc(z)
    frente = (P[:, 1] < yc).astype(float)
    tm = np.clip(ctx.tronco, 0, 1)
    if g('seio'):
        for s in (1, -1):
            c = np.array([s * 0.085, ctx.yc(1.19) - 0.10, 1.19])
            D += volume(P, c, np.array([0.075, 0.13, 0.068]), np.array([s * 0.12, -1.0, -0.30]) * g('seio'), frente * tm)
    if g('barriga'):
        c = np.array([0.0, ctx.yc(1.0) - 0.11, 1.0])
        D += volume(P, c, np.array([0.16, 0.14, 0.13]), np.array([0, -1.0, -0.15]) * g('barriga'), frente * tm)
    if g('flancos'):
        for s in (1, -1):
            c = np.array([s * 0.15, ctx.yc(0.97), 0.97])
            D += volume(P, c, np.array([0.06, 0.10, 0.07]), np.array([s, 0, -0.1]) * g('flancos'), tm)
    if g('peitoral'):
        for s in (1, -1):
            c = np.array([s * 0.075, ctx.yc(1.25) - 0.10, 1.25])
            D += volume(P, c, np.array([0.09, 0.10, 0.06]), np.array([s * 0.1, -1.0, 0.1]) * g('peitoral'), frente * tm)
    if g('dorsal'):
        for s in (1, -1):
            c = np.array([s * 0.13, ctx.yc(1.18) + 0.03, 1.18])
            D += volume(P, c, np.array([0.08, 0.12, 0.10]), np.array([s, 0.3, 0]) * g('dorsal'), tm)
    if g('trapezio'):
        for s in (1, -1):
            c = np.array([s * 0.08, ctx.yc(1.36) + 0.02, 1.37])
            D += volume(P, c, np.array([0.07, 0.08, 0.05]), np.array([s * 0.2, 0.3, 1.0]) * g('trapezio'), None)
    for lado, s in LADOS:
        if g('ombro_x'):
            D += cadeia(ctx, lado, 'braco', np.array([s * g('ombro_x'), 0, 0]))
        if g('quadril_x'):
            D += cadeia(ctx, lado, 'perna', np.array([s * g('quadril_x'), 0, 0]))
        if g('deltoide'):
            D += radial(ctx, P, lado + 'Arm', lambda t: g('deltoide') * gauss(t, 0.1, 0.25))
            D += radial(ctx, P, lado + 'Shoulder', lambda t: g('deltoide') * 0.6 * gauss(t, 1.0, 0.35))
        D += radial(ctx, P, lado + 'Arm', lambda t: g('braco') + g('biceps') * gauss(t, 0.55, 0.22))
        D += radial(ctx, P, lado + 'ForeArm', lambda t: g('antebraco') * (1 - 0.5 * t))
        D += radial(ctx, P, lado + 'UpLeg', lambda t: g('coxa') + g('quadriceps') * gauss(t, 0.45, 0.25) + g('coxa_alta') * gauss(t, 0.05, 0.25))
        D += radial(ctx, P, lado + 'Leg', lambda t: g('canela') + g('panturrilha') * gauss(t, 0.3, 0.2))
        if g('mao'):
            D += escala_em(ctx, P, lado + 'Hand', g('mao'))
        if g('pe'):
            D += escala_em(ctx, P, lado + 'Foot', g('pe'))
    if g('pescoco'):
        D += radial(ctx, P, 'neck', lambda t: g('pescoco') * np.ones_like(t))
    if g('rosto'):
        for nome, a in g('rosto').items():
            D += ROSTO[nome](ctx, P) * a
    return D


# ---------- primitivas de rosto (amplitudes para peso 1) ----------
def _f(ctx, P, centro, r, vetor, espelhar=False):
    h = np.clip(ctx.cabeca, 0, 1)
    if not espelhar:
        return np.outer(suave(np.linalg.norm(P - centro, axis=1), r) * h, vetor)
    D = np.zeros_like(P)
    for s in (1, -1):
        c = centro * np.array([s, 1, 1]); v = vetor * np.array([s, 1, 1])
        D += np.outer(suave(np.linalg.norm(P - c, axis=1), r) * h * (np.sign(P[:, 0]) == s), v)
    return D


def _escala_local(ctx, P, centro, r, s, eixos=(1, 1, 1), espelhar=False):
    h = np.clip(ctx.cabeca, 0, 1)
    D = np.zeros_like(P)
    for sx in ((1, -1) if espelhar else (1,)):
        c = centro * np.array([sx, 1, 1])
        m = suave(np.linalg.norm(P - c, axis=1), r) * h * ((np.sign(P[:, 0]) == sx) if espelhar else 1)
        D += (P - c) * np.array(eixos) * (s * m)[:, None]
    return D


def _cranio(ctx, P, eixo, s):
    h = np.clip(ctx.cabeca, 0, 1)
    c = ctx.cab_c
    acima = np.clip((P[:, 2] - 1.50) / 0.06, 0, 1)  # só a calota acima das orelhas
    e = np.zeros(3); e[eixo] = 1
    return (P - c) * e * (s * h * acima)[:, None]


def M(ctx):
    return ctx.marco


ROSTO = {
    'nariz_largura': lambda c, P: _escala_local(c, P, M(c)['nariz'] + [0, 0.012, -0.008], 0.024, 0.35, (1, 0, 0)),
    'nariz_comprimento': lambda c, P: _f(c, P, M(c)['nariz'], 0.022, np.array([0, -0.004, -0.006])),
    'nariz_dorso': lambda c, P: _f(c, P, M(c)['nariz'] + [0, 0.01, 0.022], 0.02, np.array([0, -0.006, 0])),
    'nariz_ponta': lambda c, P: _f(c, P, M(c)['nariz'], 0.014, np.array([0, -0.006, 0.003])),
    'mandibula_largura': lambda c, P: _f(c, P, M(c)['mandibula_e'], 0.04, np.array([0.011, 0, 0]), True),
    'mandibula_angulo': lambda c, P: _f(c, P, M(c)['mandibula_e'], 0.035, np.array([0.003, 0.005, -0.009]), True),
    'queixo_comprimento': lambda c, P: _f(c, P, M(c)['queixo'], 0.035, np.array([0, 0, -0.011])),
    'queixo_projecao': lambda c, P: _f(c, P, M(c)['queixo'], 0.03, np.array([0, -0.009, 0])),
    'testa_altura': lambda c, P: _f(c, P, M(c)['testa'] + [0, 0.02, 0.02], 0.06, np.array([0, 0, 0.010])),
    'testa_inclinacao': lambda c, P: _f(c, P, M(c)['testa'] + [0, 0, 0.015], 0.045, np.array([0, 0.010, 0])),
    'macas': lambda c, P: _f(c, P, M(c)['maca_e'], 0.036, np.array([0.006, -0.006, 0.001]), True),
    'arcada': lambda c, P: _f(c, P, M(c)['arcada'], 0.05, np.array([0, -0.006, 0.001])),
    'labios_volume': lambda c, P: _f(c, P, M(c)['boca'], 0.018, np.array([0, -0.004, 0])),
    'boca_largura': lambda c, P: _f(c, P, M(c)['boca'] + [0.022, 0, 0], 0.016, np.array([0.006, 0.001, 0]), True),
    'olhos_tamanho': lambda c, P: _escala_local(c, P, M(c)['olho_e'], 0.022, 0.18, (1, 0.3, 1), True),
    'olhos_distancia': lambda c, P: _f(c, P, M(c)['olho_e'], 0.024, np.array([0.006, 0, 0]), True),
    'olhos_inclinacao': lambda c, P: _f(c, P, M(c)['olho_e'] + [0.012, 0, 0], 0.016, np.array([0, 0, 0.004]), True),
    'orelhas_tamanho': lambda c, P: _escala_local(c, P, M(c)['orelha_raiz_e'], 0.045, 0.25, (1, 1, 1), True),
    'orelhas_abertura': lambda c, P: _f(c, P, M(c)['orelha_e'] + [0.01, 0.01, 0], 0.03, np.array([0.009, 0.002, 0]), True),
    'rosto_largura': lambda c, P: (P - c.cab_c) * np.array([0.08, 0, 0]) * (np.clip(c.cabeca, 0, 1) * gauss(P[:, 2], 1.50, 0.06))[:, None],
    'rosto_comprimento': lambda c, P: np.outer(np.clip(c.cabeca, 0, 1) * np.clip((1.53 - P[:, 2]) / 0.08, 0, 1) * (P[:, 1] < c.cab_c[1]), [0, 0, -0.012]),
    'cranio_largura': lambda c, P: _cranio(c, P, 0, 0.08),
    'cranio_comprimento': lambda c, P: _cranio(c, P, 1, 0.08),
    'cranio_altura': lambda c, P: _cranio(c, P, 2, 0.10),
}


def idade(ctx, P, f):
    """f = 1 (madura) ou 2 (idosa): queda de bochechas e mandíbula, nariz e orelhas maiores, olhos fundos."""
    D = np.zeros_like(P)
    D += _f(ctx, P, M(ctx)['mandibula_e'] + [-0.012, -0.02, 0], 0.035, np.array([0.001, -0.001, -0.004 * f]), True)
    D += _f(ctx, P, M(ctx)['maca_e'], 0.028, np.array([-0.0015 * f, 0.0015 * f, -0.002 * f]), True)
    D += ROSTO['nariz_comprimento'](ctx, P) * 0.35 * f
    D += ROSTO['orelhas_tamanho'](ctx, P) * 0.22 * f
    D += _f(ctx, P, M(ctx)['olho_e'], 0.02, np.array([0, 0.0012 * f, 0]), True)
    D += ROSTO['labios_volume'](ctx, P) * -0.3 * f
    if f > 1:
        D += corpo(ctx, P, {'peito_prof': -0.04, 'braco': -0.04, 'barriga': 0.008, 'pescoco': 0.03})
        z = P[:, 2]; frente = P[:, 1] < ctx.yc(z)
        D += np.outer(np.clip(ctx.tronco, 0, 1) * frente * gauss(z, 1.19, 0.06), [0, 0, -0.008])
    return D


# coeficientes dos tipos (relativos ao Atlético do mesmo sexo)
TIPOS_M = {
    'magro': {'ombros': -0.06, 'peito': -0.10, 'cintura': -0.10, 'quadril': -0.07, 'peito_prof': -0.15, 'barriga_prof': -0.18,
              'costas_prof': -0.10, 'gluteo': -0.12, 'braco': -0.16, 'antebraco': -0.12, 'coxa': -0.16, 'canela': -0.12,
              'panturrilha': -0.08, 'pescoco': -0.15, 'deltoide': -0.10, 'ombro_x': -0.008,
              'rosto': {'macas': -0.6, 'rosto_largura': -0.5, 'mandibula_largura': -0.4}},
    'musculoso': {'ombros': 0.08, 'peito': 0.07, 'cintura': -0.02, 'peito_prof': 0.12, 'costas_prof': 0.10, 'peitoral': 0.022,
                  'dorsal': 0.022, 'trapezio': 0.020, 'deltoide': 0.30, 'braco': 0.12, 'biceps': 0.22, 'antebraco': 0.16,
                  'coxa': 0.10, 'quadriceps': 0.16, 'canela': 0.05, 'panturrilha': 0.18, 'pescoco': 0.20, 'gluteo': 0.08,
                  'ombro_x': 0.014, 'rosto': {'mandibula_largura': 0.5}},
    'robusto': {'ombros': 0.10, 'peito': 0.13, 'cintura': 0.16, 'quadril': 0.10, 'peito_prof': 0.18, 'barriga_prof': 0.18,
                'costas_prof': 0.16, 'lombar_prof': 0.10, 'barriga': 0.025, 'trapezio': 0.022, 'deltoide': 0.15, 'braco': 0.18,
                'antebraco': 0.16, 'coxa': 0.16, 'canela': 0.10, 'panturrilha': 0.10, 'pescoco': 0.25, 'gluteo': 0.10,
                'ombro_x': 0.018, 'quadril_x': 0.008, 'mao': 0.05, 'rosto': {'rosto_largura': 0.6, 'mandibula_largura': 0.7}},
    'pesado': {'ombros': 0.06, 'peito': 0.14, 'cintura': 0.30, 'quadril': 0.20, 'peito_prof': 0.22, 'barriga_prof': 0.35,
               'costas_prof': 0.12, 'lombar_prof': 0.18, 'barriga': 0.075, 'flancos': 0.030, 'braco': 0.22, 'antebraco': 0.14,
               'coxa': 0.24, 'coxa_alta': 0.10, 'canela': 0.12, 'pescoco': 0.30, 'gluteo': 0.20, 'ombro_x': 0.012, 'quadril_x': 0.020,
               'rosto': {'rosto_largura': 0.9, 'macas': 0.4, 'queixo_projecao': -0.4, 'mandibula_angulo': 0.5}},
}
TIPOS_F = {
    'magro': {'ombros': -0.05, 'peito': -0.08, 'cintura': -0.08, 'quadril': -0.08, 'peito_prof': -0.12, 'barriga_prof': -0.15,
              'gluteo': -0.12, 'seio': -0.012, 'braco': -0.14, 'antebraco': -0.10, 'coxa': -0.15, 'canela': -0.10, 'pescoco': -0.12,
              'rosto': {'macas': -0.5, 'rosto_largura': -0.4}},
    'musculoso': {'ombros': 0.06, 'peito': 0.04, 'cintura': -0.01, 'peito_prof': 0.06, 'costas_prof': 0.08, 'dorsal': 0.015,
                  'trapezio': 0.012, 'deltoide': 0.22, 'braco': 0.08, 'biceps': 0.16, 'antebraco': 0.12, 'coxa': 0.08, 'quadriceps': 0.14,
                  'panturrilha': 0.15, 'pescoco': 0.12, 'gluteo': 0.10, 'ombro_x': 0.010},
    'robusto': {'ombros': 0.08, 'peito': 0.12, 'cintura': 0.15, 'quadril': 0.12, 'peito_prof': 0.14, 'barriga_prof': 0.16,
                'costas_prof': 0.12, 'barriga': 0.018, 'seio': 0.012, 'deltoide': 0.10, 'braco': 0.16, 'antebraco': 0.14, 'coxa': 0.16,
                'canela': 0.10, 'pescoco': 0.18, 'gluteo': 0.12, 'ombro_x': 0.012, 'quadril_x': 0.008,
                'rosto': {'rosto_largura': 0.5, 'mandibula_largura': 0.4}},
    'pesado': {'ombros': 0.04, 'peito': 0.14, 'cintura': 0.26, 'quadril': 0.26, 'peito_prof': 0.16, 'barriga_prof': 0.30,
               'lombar_prof': 0.15, 'barriga': 0.060, 'flancos': 0.028, 'seio': 0.025, 'braco': 0.24, 'antebraco': 0.12, 'coxa': 0.28,
               'coxa_alta': 0.12, 'canela': 0.12, 'pescoco': 0.22, 'gluteo': 0.26, 'quadril_x': 0.022,
               'rosto': {'rosto_largura': 0.8, 'macas': 0.4, 'queixo_projecao': -0.3}},
}
SEXO_F = {'ombros': -0.07, 'peito': -0.06, 'cintura': -0.14, 'quadril': 0.10, 'quadril_prof': 0.04, 'peito_prof': -0.05,
          'costas_prof': -0.06, 'gluteo': 0.14, 'seio': 0.052, 'ombro_x': -0.020, 'quadril_x': 0.010, 'deltoide': -0.18,
          'trapezio': -0.012, 'braco': -0.12, 'antebraco': -0.12, 'coxa_alta': 0.06, 'canela': -0.04, 'panturrilha': -0.04,
          'pescoco': -0.16, 'mao': -0.08, 'pe': -0.07,
          'rosto': {'mandibula_largura': -0.7, 'arcada': -0.7, 'queixo_projecao': -0.3, 'nariz_largura': -0.4,
                    'labios_volume': 0.4, 'testa_inclinacao': -0.5, 'macas': 0.2, 'mandibula_angulo': -0.3}}
MASSA = {'ombros': 0.03, 'peito_prof': 0.06, 'costas_prof': 0.05, 'deltoide': 0.12, 'braco': 0.06, 'biceps': 0.10,
         'antebraco': 0.08, 'coxa': 0.05, 'quadriceps': 0.08, 'panturrilha': 0.08, 'pescoco': 0.08, 'trapezio': 0.008}
GORDURA = {'cintura': 0.12, 'quadril': 0.06, 'barriga_prof': 0.14, 'barriga': 0.025, 'flancos': 0.012, 'braco': 0.07,
           'coxa': 0.08, 'pescoco': 0.10, 'gluteo': 0.06, 'rosto': {'rosto_largura': 0.4}}


AMP_ROSTO = 1.8  # amplitude dos morphs faciais em peso 1 (presets distintos em retrato)


def todos(ctx, MORPHS):
    P = ctx.P0
    D = {}
    D['corpo_sexo_feminino'] = corpo(ctx, P, SEXO_F)
    Pf = P + D['corpo_sexo_feminino']
    for t in ('magro', 'musculoso', 'robusto', 'pesado'):
        D['corpo_m_' + t] = corpo(ctx, P, TIPOS_M[t])
        D['corpo_f_' + t] = corpo(ctx, Pf, TIPOS_F[t])
    D['corpo_massa'] = corpo(ctx, P, MASSA)
    D['corpo_gordura'] = corpo(ctx, P, GORDURA)
    for n in MORPHS['rosto']:
        D[n] = ROSTO[n](ctx, P) * AMP_ROSTO
    for n in MORPHS['cranio']:
        D[n] = ROSTO[n](ctx, P)
    D['idade_madura'] = idade(ctx, P, 1.0)
    D['idade_idosa'] = idade(ctx, P, 2.0)
    par = _par(P)
    return {k: simetrizar(v, par) for k, v in D.items()}


def simetrizar(D, par):
    """Garante simetria exata: média do delta com o delta espelhado do vértice-par."""
    return (D + D[par] * np.array([-1, 1, 1])) / 2


def _par(P):
    Q = P * np.array([-1, 1, 1])
    idx = np.empty(len(P), int)
    for i, q in enumerate(Q):
        idx[i] = np.argmin(((P - q) ** 2).sum(1))
    return idx


def deltas_juntas(ctx, deltas, nomes):
    """Translação de cada junta de membro por morph: média dos deltas ponderada pelo peso do osso perto da junta."""
    membros = [b for b in ctx.ossos if any(k in b for k in ('Shoulder', 'Arm', 'Hand', 'UpLeg', 'Leg', 'Foot'))]
    out = {}
    for n in nomes:
        D = deltas[n]; jd = {}
        for b in membros:
            J = ctx.J[b]
            w = ctx.W[:, ctx.ossos.index(b)] * suave(np.linalg.norm(ctx.P0 - J, axis=1), 0.12)
            if w.sum() < 1e-6:
                continue
            v = (D * w[:, None]).sum(0) / w.sum()
            if np.abs(v).max() > 5e-4:
                jd[b] = [round(float(c), 5) for c in v]
        if jd:
            out[n] = jd
    return out


def _similaridade(A, B):
    """Resíduo RMS de B depois do melhor ajuste de similaridade A->B (Umeyama)."""
    ma, mb = A.mean(0), B.mean(0)
    A0, B0 = A - ma, B - mb
    U, S, Vt = np.linalg.svd(B0.T @ A0)
    d = np.sign(np.linalg.det(U @ Vt))
    Dm = np.diag([1, 1, d])
    R = U @ Dm @ Vt
    s = (S * np.diag(Dm)).sum() / (A0 ** 2).sum()
    return float(np.sqrt(((s * A0 @ R.T - B0) ** 2).sum(1).mean()))


def _perimetro(P, faces, eixo, valor, filtro):
    pts = []
    for f in faces:
        for a, b in zip(f, f[1:] + f[:1]):
            pa, pb = P[a], P[b]
            da, db = pa[eixo] - valor, pb[eixo] - valor
            if da * db < 0:
                p = pa + (pb - pa) * (da / (da - db))
                if filtro(p):
                    pts.append(p)
    if len(pts) < 3:
        return 0.0
    Q = np.array(pts)[:, [i for i in range(3) if i != eixo]]
    # envoltória convexa (cadeia monótona)
    Q = np.unique(np.round(Q, 6), axis=0)
    Q = Q[np.lexsort((Q[:, 1], Q[:, 0]))]
    def cruz(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    inf, sup = [], []
    for p in Q:
        while len(inf) >= 2 and cruz(inf[-2], inf[-1], p) <= 0: inf.pop()
        inf.append(p)
    for p in Q[::-1]:
        while len(sup) >= 2 and cruz(sup[-2], sup[-1], p) <= 0: sup.pop()
        sup.append(p)
    H = np.array(inf[:-1] + sup[:-1])
    return float(np.linalg.norm(H - np.roll(H, -1, 0), axis=1).sum())


MEDIDAS = {
    'peito': (2, 1.20, lambda p: abs(p[0]) < 0.22),
    'cintura': (2, 1.02, lambda p: abs(p[0]) < 0.25),
    'quadril': (2, 0.86, lambda p: abs(p[0]) < 0.30),
    'coxa': (2, 0.62, lambda p: p[0] > 0),
    'braco': (0, 0.33, lambda p: p[2] > 1.1),
    'pescoco': (2, 1.40, lambda p: abs(p[0]) < 0.1),
}


def relatorio(ctx, deltas, MORPHS):
    P = ctx.P0
    rel = {'naoEscala': {}, 'circunferencias_m': {}, 'vizinhos': {}, 'amplitudeMax_m': {}}
    Pf = P + deltas['corpo_sexo_feminino']
    corpos = {}
    for sx, base_, pref in (('m', P, 'corpo_m_'), ('f', Pf, 'corpo_f_')):
        for t in ('magro', 'atletico', 'musculoso', 'robusto', 'pesado'):
            Q = base_ if t == 'atletico' else base_ + deltas[pref + t]
            corpos[f'{sx}_{t}'] = Q
            if t != 'atletico':
                rel['naoEscala'][pref + t] = round(_similaridade(base_, Q) * 1000, 2)
    for k, Q in corpos.items():
        rel['circunferencias_m'][k] = {m: round(_perimetro(Q, ctx.faces, *v), 4) for m, v in MEDIDAS.items()}
    ordem = ('magro', 'atletico', 'musculoso', 'robusto', 'pesado')
    for sx in 'mf':
        for a, b in zip(ordem, ordem[1:]):
            ca, cb = rel['circunferencias_m'][f'{sx}_{a}'], rel['circunferencias_m'][f'{sx}_{b}']
            rel['vizinhos'][f'{sx}_{a}->{b}'] = round(max(abs(cb[m] / ca[m] - 1) for m in ca if ca[m]) * 100, 1)
    for k, D in deltas.items():
        rel['amplitudeMax_m'][k] = round(float(np.linalg.norm(D, axis=1).max()), 4)
    rel['marcosCabeca'] = {k: [round(float(c), 4) for c in v] for k, v in ctx.marco.items()}
    return rel
