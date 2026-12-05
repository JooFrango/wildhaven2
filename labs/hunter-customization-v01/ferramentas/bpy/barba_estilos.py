"""F3 / agente 03B: as 15 barbas (ids de catalogos/simulado/barbas.json). Cada função monta a forma em G.Malha
sobre o campo radial do rosto (ctx.rosto, centro C_ROSTO = (0, 0, 1.50)): calota rente na máscara da barba
(cabelo_geo.casca), bigode em mechas fechadas sobre o lábio superior e, nas longas, mechas, tranças e anéis
pendentes do queixo. A boca fica sempre livre (linha superior da calota abaixo do lábio inferior).
Ângulos: phi 0 = frente, 90 = lado +X; th = elevação vista de C_ROSTO (lábio superior ~ -4, queixo ~ -32)."""
import math
import numpy as np
import cabelo_geo as G

SUBREGIOES = ['bigode', 'queixo', 'bochechas', 'costeletas', 'caimento']


def classificar(c, C):
    ph, th, r = G.angulos(np.array(c) - C)
    a = min(ph, 360.0 - ph)
    if r > 0.165:
        return 'caimento'
    if th > -14 and a < 32:
        return 'bigode'
    if a > 66 and th > 4:
        return 'costeletas'
    if a > 34:
        return 'bochechas'
    return 'queixo'


def sim(pontos):
    """Linha simétrica: {|phi|: th} interpolada linearmente; recebe phi em [0, 360)."""
    ks = sorted(pontos)
    xs = np.array(ks, float); ys = np.array([pontos[k] for k in ks], float)

    def f(ph):
        a = ph % 360.0
        a = min(a, 360.0 - a)
        return float(np.interp(a, xs, ys))
    return f


def wrap(a):
    return a % 360.0


# máscaras (linha superior / inferior da calota em th, por |phi|)
SUP_CHEIA = sim({0: -17, 14: -17, 24: -12, 34: -1, 46: 9, 60: 14, 74: 22, 86: 34})
INF_CHEIA = sim({0: -60, 40: -56, 70: -48, 86: -40})
SUP_QUEIXO = sim({0: -17, 14: -17, 24: -13, 30: -10})
INF_QUEIXO = sim({0: -52, 30: -48})


def calota(ctx, M, rng, rep, sup, inf, h, faixa=86.0, passo=14.0, linhas=3, serrilha=0.0, gama=1.0, tag=None,
           fechar=True, centro=0.0):
    """Calota da barba entre inf(phi) e sup(phi) no arco [centro - faixa, centro + faixa]."""
    a = 360.0 + centro - faixa
    return G.casca(M, ctx.rosto, ctx.corpo, inf, h, passo_phi=passo, linhas=linhas, linha_sup=sup,
                   faixa_phi=(a, a + 2 * faixa), rep=rep, margem=0.003, serrilha=serrilha, gama=gama, tag=tag,
                   raio_u=0.10, fechar=fechar)


def h_barba(base, queixo=0.0, bochecha=0.0, topo=0.0):
    """Altura da calota: base + volume extra no queixo (|phi| pequeno, embaixo) e nas bochechas; afina no topo."""
    def h(ph, th, f):
        a = min(ph, 360.0 - ph)
        q = max(0.0, 1 - a / 50.0) * max(0.0, 1 - f * 1.3)
        b = max(0.0, 1 - abs(a - 60.0) / 35.0)
        return base + queixo * q + bochecha * b * (1 - f * 0.5) + topo * f
    return h


def caminho(ctx, pontos, h):
    """Pontos (phi, th) sobre a pele à altura h (constante ou lista) e as normais do campo."""
    hs = h if isinstance(h, (list, tuple)) else [h] * len(pontos)
    pts = np.array([ctx.rosto.ponto(ph, th, hh) for (ph, th), hh in zip(pontos, hs)])
    ups = np.array([ctx.rosto.normal(ph, th) for ph, th in pontos])
    return pts, ups


def bigode(ctx, M, rng, rep, forma='simples', larg=0.016, esp=0.007, h=0.005, lados=3):
    """Duas mechas fechadas do filtro (centro, sob o nariz) para os cantos da boca, por cima do lábio superior.
    forma: simples (termina no canto), grosso (mais largo, desce um pouco), ferradura (desce até a mandíbula),
    curvo (pontas viradas para cima, Van Dyke)."""
    for sg in (1, -1):
        if forma == 'ferradura':
            pp = [(2, -1), (10, -3), (17, -7), (20, -16), (21, -27), (21, -38)]
            hh = [h, h, h + 0.001, h + 0.002, h + 0.002, h + 0.002]
            perfil = lambda s: 0.85 + 0.25 * math.sin(math.pi * min(1.0, s * 1.4))
            ponta = 'reta'
        elif forma == 'grosso':
            pp = [(2, -1), (9, -2), (16, -5), (22, -11)]
            hh = h
            perfil = lambda s: 0.8 + 0.5 * math.sin(math.pi * min(1.0, s * 1.15))
            ponta = 'aguda'
        elif forma == 'curvo':
            pp = [(2, -1), (9, -3), (16, -5), (22, -3), (25, 2)]
            hh = [h, h, h + 0.001, h + 0.003, h + 0.006]
            perfil = lambda s: (1 - s ** 1.6) ** 0.6
            ponta = 'aguda'
        else:
            pp = [(2, -1), (9, -3), (16, -6), (21, -9)]
            hh = h
            perfil = lambda s: 0.75 + 0.45 * math.sin(math.pi * min(1.0, s * 1.2))
            ponta = 'aguda'
        pts, ups = caminho(ctx, [(wrap(sg * ph), th) for ph, th in pp], hh)
        G.mecha(M, pts, ups, larg, esp, fechada=True, lados=lados, rep=rep, u0=float(rng.uniform(0, 1)), tag='bigode',
                perfil=perfil, ponta=ponta, esp_baixo=0.3, corpo=ctx.corpo, margem=0.002)


def pendentes(ctx, M, rng, rep, raizes, comp, larg=0.03, esp=0.014, n=4, frente=0.25, lados=4, onda=None,
              converge=None, tag='caimento', margem=0.008, var=0.15, perfil=None, abre=1.5):
    """Mechas soltas que caem do queixo/mandíbula. raizes: [(phi, th, h)]. converge: ponto (x, z) para onde
    as pontas se juntam (barba bifurcada / pontuda)."""
    fins = []
    for ph, th, h in raizes:
        p0 = ctx.rosto.ponto(ph, th, h)
        L = comp * (1 + float(rng.uniform(-var, var)))
        if converge is not None:
            alvo_p = np.array([converge[0], p0[1] - 0.01, converge[1]])
            d0 = G.unit(alvo_p - p0)
            al = (lambda p, s, A=alvo_p: G.unit(A - p) if np.linalg.norm(A - p) > 0.01 else np.array([0, -0.2, -1.0]))
            grav = 0.0
        else:
            d0 = G.unit(np.array([p0[0] * abre, -frente, -1.0]))
            al = (lambda p, s, d=d0: d)
            grav = 0.6
        pts, ups = G.trilha(ctx.rosto, ctx.corpo, L, al, p0=p0, v0=d0, n=n, grav=grav, margem=margem, inercia=0.4)
        od = (onda[0], onda[1], float(rng.uniform(0, 6.28))) if onda else None
        G.mecha(M, pts, ups, larg * (1 + float(rng.uniform(-0.12, 0.12))), esp, fechada=True, lados=lados, rep=rep,
                u0=float(rng.uniform(0, 1)), tag=tag, onda=od, perfil=perfil, corpo=ctx.corpo, margem=0.004,
                larg_raiz=0.75)
        fins.append(pts)
    return fins


def leque(n, a, th, h, th_lados=None):
    """n raízes em leque de -a a +a graus (th sobe nas pontas para seguir a mandíbula)."""
    out = []
    for i in range(n):
        ph = -a + 2 * a * i / max(1, n - 1)
        t = th if th_lados is None else th + (th_lados - th) * abs(ph) / max(a, 1e-6)
        out.append((wrap(ph), t, h))
    return out


# ---------------------------------------------------------------- barbas curtas (teto 220)
def bigode_simples(ctx, M, rng, rep):
    bigode(ctx, M, rng, rep, 'simples', larg=0.014, esp=0.006)


def bigode_grosso(ctx, M, rng, rep):
    bigode(ctx, M, rng, rep, 'grosso', larg=0.02, esp=0.011, h=0.006, lados=4)


def bigode_ferradura(ctx, M, rng, rep):
    bigode(ctx, M, rng, rep, 'ferradura', larg=0.016, esp=0.009, h=0.005, lados=4)


def cavanhaque(ctx, M, rng, rep):
    """Cavanhaque fechado: bigode ligado ao queixo pelos cantos da boca."""
    bigode(ctx, M, rng, rep, 'simples', larg=0.014, esp=0.006)
    calota(ctx, M, rng, rep, sim({0: -17, 14: -17, 22: -9, 30: -14}), sim({0: -50, 30: -44}), h_barba(0.005, 0.004),
           faixa=30.0, passo=10.0, linhas=3, serrilha=4.0)


def queixo(ctx, M, rng, rep):
    """Barba só no queixo, em tufo apontado para baixo."""
    calota(ctx, M, rng, rep, sim({0: -19, 20: -22, 28: -28}), sim({0: -46, 28: -40}), h_barba(0.005, 0.005),
           faixa=28.0, passo=9.5, linhas=2)
    pendentes(ctx, M, rng, rep, leque(3, 14, -38, 0.008), 0.045, larg=0.022, esp=0.012, n=3, frente=0.5, lados=3)


def van_dyke(ctx, M, rng, rep):
    """Van Dyke: bigode de pontas viradas, separado da barbicha pontuda do queixo."""
    bigode(ctx, M, rng, rep, 'curvo', larg=0.013, esp=0.006)
    calota(ctx, M, rng, rep, sim({0: -19, 12: -20, 22: -26}), sim({0: -44, 22: -38}), h_barba(0.004, 0.003),
           faixa=22.0, passo=11.0, linhas=2)
    pendentes(ctx, M, rng, rep, leque(3, 12, -36, 0.007), 0.06, larg=0.02, esp=0.012, n=3, lados=3,
              converge=(0.0, 1.375), var=0.05)


def curta(ctx, M, rng, rep):
    """Barba curta cheia (mandíbula, bochechas, queixo e bigode ligados), borda inferior serrilhada."""
    bigode(ctx, M, rng, rep, 'simples', larg=0.015, esp=0.006)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.005, 0.003, 0.001), passo=14.4, linhas=3, serrilha=4.0)


def curta_bigode_separado(ctx, M, rng, rep):
    """Barba curta na mandíbula e no queixo, com o bigode separado (pele livre nos cantos da boca)."""
    bigode(ctx, M, rng, rep, 'simples', larg=0.014, esp=0.006)
    sup = sim({0: -18, 16: -19, 26: -20, 36: -4, 46: 8, 60: 13, 74: 21, 86: 32})
    calota(ctx, M, rng, rep, sup, INF_CHEIA, h_barba(0.005, 0.003), passo=14.4, linhas=3, serrilha=3.0)


def costeletas_largas(ctx, M, rng, rep):
    """Costeletas largas (suíças): descem das têmporas e se abrem sobre as bochechas até a mandíbula; queixo
    e boca livres."""
    a0, a1 = 44.0, 88.0
    for sg in (1, -1):
        centro = sg * (a0 + a1) / 2
        def inf_f(ph, sg=sg):
            a = min(ph % 360, 360 - ph % 360)
            return float(np.interp(a, [44, 60, 88], [-36, -44, -42]))
        def sup_f(ph, sg=sg):
            a = min(ph % 360, 360 - ph % 360)
            return float(np.interp(a, [44, 58, 74, 88], [-4, 10, 22, 36]))
        calota(ctx, M, rng, rep, sup_f, inf_f, h_barba(0.005, 0.0, 0.004), faixa=(a1 - a0) / 2, centro=centro,
               passo=11.0, linhas=4, serrilha=4.0, gama=0.9)


# ---------------------------------------------------------------- barbas longas (teto 450)
def cheia_media(ctx, M, rng, rep):
    bigode(ctx, M, rng, rep, 'grosso', larg=0.018, esp=0.009, h=0.006, lados=4)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.006, 0.012, 0.004), passo=14.4, linhas=3, serrilha=5.0)
    pendentes(ctx, M, rng, rep, leque(6, 38, -46, 0.014, th_lados=-38), 0.055, larg=0.044, esp=0.018, n=3, lados=3,
              abre=0.6, frente=0.4, var=0.1)


def longa(ctx, M, rng, rep):
    bigode(ctx, M, rng, rep, 'grosso', larg=0.018, esp=0.009, h=0.006, lados=4)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.006, 0.012, 0.004), passo=14.4, linhas=3, serrilha=5.0)
    pendentes(ctx, M, rng, rep, leque(6, 38, -46, 0.014, th_lados=-36), 0.12, larg=0.044, esp=0.018, n=4,
              onda=(0.005, 1.0, 0.0), abre=0.35, var=0.1)
    pendentes(ctx, M, rng, rep, leque(3, 16, -52, 0.022), 0.14, larg=0.036, esp=0.016, n=4, abre=0.2, var=0.08)


def bifurcada(ctx, M, rng, rep):
    """Barba longa partida em duas pontas."""
    bigode(ctx, M, rng, rep, 'grosso', larg=0.018, esp=0.009, h=0.006, lados=4)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.006, 0.01, 0.004), passo=14.4, linhas=3, serrilha=4.0)
    for sg in (1, -1):
        rz = [(wrap(sg * a), th, 0.014) for a, th in ((6, -48), (22, -44), (38, -38))]
        pendentes(ctx, M, rng, rep, rz, 0.12, larg=0.03, esp=0.016, n=4, lados=3, converge=(sg * 0.028, 1.33),
                  var=0.04)


def trancada(ctx, M, rng, rep):
    """Barba cheia com uma trança central longa presa por anel."""
    bigode(ctx, M, rng, rep, 'grosso', larg=0.018, esp=0.009, h=0.006, lados=4)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.006, 0.01, 0.004), passo=14.4, linhas=3, serrilha=4.0)
    pendentes(ctx, M, rng, rep, leque(4, 30, -46, 0.012, th_lados=-38), 0.05, larg=0.03, esp=0.014, n=2, lados=3,
              converge=(0.0, 1.40), var=0.05)
    p0 = ctx.rosto.ponto(0, -50, 0.016)
    d0 = np.array([0, -0.25, -1.0])
    cai = lambda p, s: G.unit(np.array([0, -0.2, -1.0]))
    pts, ups = G.trilha(ctx.rosto, ctx.corpo, 0.13, cai, p0=p0, v0=d0, n=6, margem=0.012)
    G.mecha(M, pts, ups, 0.03, 0.02, fechada=True, lados=4, rep=rep, u0=0.2, tag='caimento', trancada=1,
            perfil=lambda s: 1.0 - 0.3 * s, ponta='reta', corpo=ctx.corpo, margem=0.004)
    fim, t = pts[-1], G.unit(pts[-1] - pts[-2])
    G.anel(M, fim - t * 0.004, t, 0.013, 0.012, lados=6, rep=rep, tag='caimento')
    p2, u2 = G.trilha(ctx.rosto, ctx.corpo, 0.035, (lambda p, s, d=t: d), p0=fim, v0=t, n=2, margem=0.012)
    G.mecha(M, p2, u2, 0.03, 0.018, fechada=True, lados=3, rep=rep, u0=0.5, tag='caimento',
            perfil=lambda s: 0.8 + 0.4 * s if s < 0.5 else (1 - s) * 2.0)


def lenhador(ctx, M, rng, rep):
    """Lenhador: cheia, volumosa e desgrenhada, larga na mandíbula."""
    bigode(ctx, M, rng, rep, 'grosso', larg=0.022, esp=0.012, h=0.007, lados=4)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.008, 0.016, 0.008), passo=14.4, linhas=3, serrilha=6.0)
    pendentes(ctx, M, rng, rep, leque(7, 56, -44, 0.02, th_lados=-28), 0.085, larg=0.046, esp=0.022, n=3, lados=3,
              frente=0.5, var=0.25, abre=0.9)


def longa_aneis(ctx, M, rng, rep):
    """Longa presa em duas mechas grossas com anéis."""
    bigode(ctx, M, rng, rep, 'grosso', larg=0.018, esp=0.009, h=0.006, lados=4)
    calota(ctx, M, rng, rep, SUP_CHEIA, INF_CHEIA, h_barba(0.006, 0.01, 0.004), passo=14.4, linhas=3, serrilha=4.0)
    pendentes(ctx, M, rng, rep, leque(4, 40, -42, 0.014, th_lados=-34), 0.05, larg=0.03, esp=0.014, n=2, lados=3)
    for sg in (1, -1):
        p0 = ctx.rosto.ponto(wrap(sg * 14), -50, 0.016)
        pts, ups = G.trilha(ctx.rosto, ctx.corpo, 0.15, (lambda p, s: G.unit(np.array([0, -0.15, -1.0]))), p0=p0,
                            v0=(sg * 0.1, -0.3, -1.0), n=5, margem=0.012)
        G.mecha(M, pts, ups, 0.028, 0.02, fechada=True, lados=4, rep=rep, u0=0.1 + 0.4 * (sg > 0), tag='caimento',
                perfil=lambda s: 1.0 - 0.45 * s ** 2, ponta='aguda', corpo=ctx.corpo, margem=0.004)
        for s in (0.35, 0.65):
            k = s * (len(pts) - 1); i = int(k); f = k - i
            c = pts[i] * (1 - f) + pts[i + 1] * f
            t = G.unit(pts[i + 1] - pts[i])
            G.anel(M, c, t, 0.0115 * (1 - 0.3 * s), 0.01, lados=6, rep=rep, tag='caimento')


E = (1.47, 0.30)
EL = (1.42, 0.40)
ESTILOS = [
    dict(id='bar_cavanhaque_v01', nome='cavanhaque', fn=cavanhaque, orcamento='barba_curta'),
    dict(id='bar_bigode_simples_v01', nome='bigode simples', fn=bigode_simples, orcamento='barba_curta'),
    dict(id='bar_bigode_grosso_v01', nome='bigode grosso', fn=bigode_grosso, orcamento='barba_curta'),
    dict(id='bar_bigode_ferradura_v01', nome='bigode ferradura', fn=bigode_ferradura, orcamento='barba_curta'),
    dict(id='bar_curta_v01', nome='curta', fn=curta, orcamento='barba_curta'),
    dict(id='bar_cheia_media_v01', nome='cheia média', fn=cheia_media, orcamento='barba_longa', enquadrar=EL),
    dict(id='bar_longa_v01', nome='longa', fn=longa, orcamento='barba_longa', enquadrar=EL),
    dict(id='bar_bifurcada_v01', nome='bifurcada', fn=bifurcada, orcamento='barba_longa', enquadrar=EL),
    dict(id='bar_trancada_v01', nome='trançada', fn=trancada, orcamento='barba_longa', enquadrar=EL),
    dict(id='bar_costeletas_largas_v01', nome='costeletas largas', fn=costeletas_largas, orcamento='barba_curta'),
    dict(id='bar_queixo_v01', nome='queixo', fn=queixo, orcamento='barba_curta'),
    dict(id='bar_lenhador_v01', nome='lenhador', fn=lenhador, orcamento='barba_longa', enquadrar=EL),
    dict(id='bar_van_dyke_v01', nome='Van Dyke', fn=van_dyke, orcamento='barba_curta'),
    dict(id='bar_curta_bigode_separado_v01', nome='curta com bigode separado', fn=curta_bigode_separado,
         orcamento='barba_curta'),
    dict(id='bar_longa_aneis_v01', nome='longa com anéis', fn=longa_aneis, orcamento='barba_longa', enquadrar=EL),
]
for _e in ESTILOS:
    _e.update(sexo='m', familia='barba', texturas=['barba'], hmin=0.002)
    _e.setdefault('enquadrar', E)
    _e['comprimento'] = 'longa' if _e['orcamento'] == 'barba_longa' else 'curta'
