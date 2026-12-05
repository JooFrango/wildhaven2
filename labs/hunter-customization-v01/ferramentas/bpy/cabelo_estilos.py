"""Definições dos 40 penteados e das variantes sob capacete (agente 03A). Cada estilo é uma função
fn(ctx, M, rng, rep) que preenche a Malha M com cabelo_geo. rep = metros por unidade de u (2,0: convenção da
biblioteca, UV 1,0 = 2 m; o runtime multiplica só u por escalaUV = 2 / metrosPorRepeticao)."""
import math
import numpy as np
import cabelo_geo as G


def espelhar(d):
    pts = dict(d)
    pts.update({(360 - k) % 360: v for k, v in d.items()})
    return G.interp_periodico(pts)


LINHAS = {
    'natural': espelhar({0: 30, 30: 27, 50: 21, 66: 12, 80: -6, 92: 10, 104: 15, 118: 4, 130: -28, 150: -45, 180: -50}),
    'baixa': espelhar({0: 25, 30: 22, 50: 16, 66: 6, 80: -10, 92: 8, 104: 14, 118: 2, 130: -30, 150: -47, 180: -52}),
    'entradas': espelhar({0: 38, 18: 46, 32: 54, 46: 40, 62: 14, 80: -6, 92: 10, 104: 15, 118: 4, 130: -28, 150: -45, 180: -50}),
    'nuca_alta': espelhar({0: 30, 30: 27, 50: 21, 66: 12, 80: -2, 92: 12, 104: 16, 118: 8, 130: -18, 150: -32, 180: -36}),
}


def W(ctx, phi, th, r=0.13):
    return ctx.cab.C + G.direcao(phi, th) * r


def redemoinho(ctx, phi0=170, th0=64, baixo=0.0, tras=0.0):
    """Fluxo que nasce no redemoinho da coroa (penteado natural) com viés opcional para baixo/trás."""
    Wp = W(ctx, phi0, th0)

    def f(p, s):
        return G.unit(G.unit(p - Wp) + np.array([0, tras, -baixo]))
    return f


def raizes(rng, linha, fracs, ns, topo=88.0, jit=(5.0, 3.0), faixa=None, fase=0.0):
    out = []
    for r, (f, n) in enumerate(zip(fracs, ns)):
        for i in range(n):
            if faixa:
                a, b = faixa
                ph = a + (b - a) * (i + 0.5) / n
            else:
                ph = 360.0 * (i + 0.5 * (r % 2)) / n + fase
            ph = (ph + rng.uniform(-jit[0], jit[0])) % 360
            lo = linha(ph)
            out.append((ph, lo + (topo - lo) * f + rng.uniform(-jit[1], jit[1])))
    return out


def mechas(ctx, M, rng, rep, rz, comp, alvo, larg, esp, n=3, var=0.18, onda=None, tag=None, trilha_kw=None, **kw):
    """Uma mecha por raiz. comp/larg podem ser funções (phi, th) -> valor."""
    tk = dict(trilha_kw or {})
    tk.setdefault('nz_solta', -0.95)  # mecha curta não se solta da cabeça
    for ph, th in rz:
        L = comp(ph, th) if callable(comp) else comp
        L *= 1 + rng.uniform(-var, var)
        w = (larg(ph, th) if callable(larg) else larg) * (1 + rng.uniform(-var, var))
        e = esp * (1 + rng.uniform(-var, var))
        pts, ups = G.trilha(ctx.cab, ctx.corpo, L, alvo, phi=ph, th=th, n=n, **tk)
        od = None
        if onda:
            od = (onda[0] * (1 + rng.uniform(-0.3, 0.3)), onda[1], rng.uniform(0, 2 * math.pi))
        G.mecha(M, pts, ups, w, e, rep=rep, u0=float(rng.uniform(0, 1)), tag=tag, onda=od, corpo=ctx.corpo, margem=0.003, **kw)


def calota(ctx, M, linha='natural', h=0.005, passo=24.0, linhas=3, serrilha=0.0, **kw):
    lf = LINHAS[linha] if isinstance(linha, str) else linha
    hf = h if callable(h) else (lambda ph, th, f: h)
    return G.casca(M, ctx.cab, ctx.corpo, lf, hf, passo_phi=passo, linhas=linhas, serrilha=serrilha, rep=ctx.rep, **kw)




def casca_pele(ctx, M, linha='natural', h=0.003, raio_u=0.11, tag=None):
    """Casca rente que copia as faces do couro cabeludo (região 1 da base) acima da linha, deslocadas pela normal
    de vértice: acompanha o crânio facetado sem 'barriga' entre amostras (folga = h em todo lugar) e cada vértice
    recebe o delta de morph do seu próprio vértice de pele."""
    lf = LINHAS[linha] if isinstance(linha, str) else linha
    hf = h if callable(h) else (lambda ph, th, f: h)
    C = ctx.cab.C
    k = 1.0 / ctx.rep * G.DEG * raio_u
    ids = {}

    def vert(i):
        if i not in ids:
            ph, th, _ = G.angulos(ctx.P[i] - C)
            lo = lf(ph)
            f = min(1.0, max(0.0, (th - lo) / (90.0 - lo)))
            ids[i] = (M.v(ctx.P[i] + ctx.N[i] * hf(ph, th, f)), ph * k, f)
        return ids[i]
    per = 360.0 * k
    for fi, face in enumerate(ctx.faces):
        if ctx.regiao[fi] != 1:
            continue
        ph, th, _ = G.angulos(ctx.P[list(face)].mean(0) - C)
        if th < lf(ph):
            continue
        for j in range(1, len(face) - 1):
            a, b, c = vert(face[0]), vert(face[j]), vert(face[j + 1])
            us = [a[1], b[1], c[1]]
            if max(us) - min(us) > per / 2:  # costura em phi = 0
                us = [u + per if u < per / 2 else u for u in us]
            M.tri(a[0], b[0], c[0], (us[0], a[2]), (us[1], b[2]), (us[2], c[2]), C, tag)


# ---------------------------------------------------------------- blocos compostos
def caida(parte_x=0.0, tras=0.25, lateral=1.0, ate=0.3):
    """Cabelo solto que sai da risca para o lado e depois cai (lateral some depois de s = ate)."""
    def f(p, s):
        sx = 1.0 if p[0] >= parte_x else -1.0
        k = lateral * max(0.0, 1 - s / ate)
        return G.unit(np.array([sx * k, tras, -1.0]))
    return f


def para(T):
    """Rumo ao prendedor T. Na metade da frente a mecha não desce (contorna a cabeça em vez de cruzar o rosto)."""
    T = np.array(T, float)

    def f(p, s):
        a = T - p
        if a[2] < 0:
            a[2] *= min(1.0, max(0.0, (p[1] + 0.03) / 0.08))
        return G.unit(a)
    return f


def amarrar(ctx, M, rng, rep, T, rz, larg=0.045, esp=0.01, h=0.007, n=3, tag=None, extra=1.08):
    """Mechas puxadas da raiz até o ponto T (cabelo preso): a ponta some sob o prendedor."""
    for ph, th in rz:
        p0 = ctx.cab.ponto(ph, th, h)
        L = float(np.linalg.norm(np.array(T) - p0)) * extra
        pts, ups = G.trilha(ctx.cab, ctx.corpo, L, para(T), phi=ph, th=th, n=n, h=h, h_fim=h + 0.004)
        G.mecha(M, pts, ups, larg * (1 + rng.uniform(-0.15, 0.15)), esp, rep=rep, u0=float(rng.uniform(0, 1)), tag=tag,
                corpo=ctx.corpo, margem=0.003)


def rabo(ctx, M, rng, rep, T, v0, comp, nm=3, larg=0.045, esp=0.018, n=5, grav=3.0, onda=None, abre=0.012,
         anel_r=0.017, tag='caimento', lados=4, anel=True, margem=0.012):
    T = np.array(T, float); v0 = G.unit(np.array(v0, float))
    a = G.unit(np.cross(v0, [0, 0, 1.0])) if abs(v0[2]) < 0.95 else np.array([1.0, 0, 0])
    b = np.cross(v0, a)
    for i in range(nm):
        ang = 2 * math.pi * i / nm + 0.4
        off = (a * math.cos(ang) + b * math.sin(ang)) * abre
        d = G.unit(v0 + off * 20)
        cai = (lambda p, s, d=d: G.unit(d * max(0.0, 1 - s * 4) + G.unit(np.array([d[0] * 0.3, d[1] * 0.25 + 0.05, -1.0])) * min(1.0, s * 4)))
        pts, ups = G.trilha(ctx.cab, ctx.corpo, comp * (1 + rng.uniform(-0.1, 0.1)), cai,
                            p0=T + off * 0.4, v0=d, n=n, grav=grav, margem=margem, inercia=0.3)
        od = (onda[0], onda[1], float(rng.uniform(0, 6.28))) if onda else None
        G.mecha(M, pts, ups, larg * (1 + rng.uniform(-0.12, 0.12)), esp, fechada=True, lados=lados, rep=rep,
                u0=float(rng.uniform(0, 1)), tag=tag, onda=od, corpo=ctx.corpo, margem=0.004, larg_raiz=0.6)
    if anel:
        G.anel(M, T + v0 * 0.004, v0, anel_r, 0.016, lados=6, rep=rep, tag=tag)


def tranca(ctx, M, rng, rep, p0, v0, comp, larg=0.04, esp=0.024, gomos=8, grav=2.0, tag='caimento', tufo=0.05,
           margem=0.014, lados=4, anel=True):
    d0 = G.unit(np.array(v0, float))
    cai = (lambda p, s, d=d0: G.unit(d * max(0.0, 1 - s * 5) + G.unit(np.array([d[0] * 0.2, d[1] * 0.2, -1.0])) * min(1.0, s * 5)))
    pts, ups = G.trilha(ctx.cab, ctx.corpo, comp, cai, p0=p0, v0=d0, n=gomos, grav=grav, margem=margem)
    G.mecha(M, pts, ups, larg, esp, fechada=True, lados=lados, rep=rep, u0=float(rng.uniform(0, 1)), tag=tag,
            trancada=1, perfil=lambda s: 1.0 - 0.35 * s, ponta='reta', corpo=ctx.corpo, margem=0.004)
    fim, t = pts[-1], G.unit(pts[-1] - pts[-2])
    if tufo:
        p2, u2 = G.trilha(ctx.cab, ctx.corpo, tufo, (lambda p, s, d=t: d), p0=fim - t * 0.004, v0=t, n=2, grav=0.5, margem=margem)
        G.mecha(M, p2, u2, larg * 0.9, esp * 0.8, fechada=True, lados=3, rep=rep, u0=0.3, tag=tag,
                perfil=lambda s: 0.7 + 0.5 * s if s < 0.6 else (1 - s) * 2.5)
    if anel:
        G.anel(M, fim, t, larg * 0.42, 0.012, lados=5, rep=rep, tag=tag)
    return pts


def fileira(ctx, M, rng, rep, ph, th0, comp, alvo, larg=0.028, esp=0.012, gomos=8, h=0.003, tag=None):
    """Trança rente (nagô): segue o couro cabeludo."""
    pts, ups = G.trilha(ctx.cab, ctx.corpo, comp, alvo, phi=ph, th=th0, n=gomos, h=h, nz_solta=-0.75)
    G.mecha(M, pts, ups, larg, esp, rep=rep, u0=float(rng.uniform(0, 1)), tag=tag, trancada=1,
            perfil=lambda s: 0.85 + 0.15 * math.sin(math.pi * s), ponta='reta', corpo=ctx.corpo, margem=0.002)
    return pts


def no_bantu(ctx, M, rng, rep, ph, th, r=0.017, alt=0.03, h=0.002, lados=5):
    """Nó bantu: cone torcido fechado na pele."""
    cab = ctx.cab
    base = cab.ponto(ph, th, h); n = cab.normal(ph, th)
    a = G.unit(np.cross(n, [0.13, 0.27, 0.95])); b = np.cross(n, a)
    gir = float(rng.uniform(0, 6.28))
    aneis = []
    for rr, hh, rot in [(r, 0.0, 0.0), (r * 0.95, alt * 0.4, 0.6), (r * 0.6, alt * 0.75, 1.2)]:
        aneis.append([M.v(base + n * hh + (a * math.cos(gir + rot + 2 * math.pi * i / lados) +
                                          b * math.sin(gir + rot + 2 * math.pi * i / lados)) * rr) for i in range(lados)])
    topo = M.v(base + n * alt)
    ref = base + n * alt * 0.35
    k_u = 2 * math.pi * r / lados / rep
    for k in range(2):
        A, B = aneis[k], aneis[k + 1]
        for i in range(lados):
            j = (i + 1) % lados
            M.quad(A[i], A[j], B[j], B[i], (i * k_u, 1 - k / 3), ((i + 1) * k_u, 1 - k / 3), ((i + 1) * k_u, 1 - (k + 1) / 3), (i * k_u, 1 - (k + 1) / 3), ref)
    for i in range(lados):
        j = (i + 1) % lados
        M.tri(aneis[2][i], aneis[2][j], topo, (i * k_u, 0.33), ((i + 1) * k_u, 0.33), ((i + 0.5) * k_u, 0.0), ref)


def locs(ctx, M, rng, rep, rz, comp, larg=0.02, esp=0.02, n=3, grav=1.0, h=0.006, trancada=0, alvo=(0, 0.3, -1), margem=0.012):
    """Locs/tranças soltas: tubo de seção quadrada (losango simétrico), pontas retas, leve torção."""
    for ph, th in rz:
        L = (comp(ph, th) if callable(comp) else comp) * (1 + rng.uniform(-0.12, 0.12))
        pts, ups = G.trilha(ctx.cab, ctx.corpo, L, alvo, phi=ph, th=th, n=n, h=h, grav=grav, nz_solta=0.2, margem=margem)
        w = larg * (1 + rng.uniform(-0.12, 0.12))
        G.mecha(M, pts, ups, w, esp * w / larg * 0.5, fechada=True, lados=4, esp_baixo=1.0, rep=rep,
                u0=float(rng.uniform(0, 1)), perfil=lambda s: 1.0 - 0.2 * s, ponta='reta', trancada=trancada,
                torcao=lambda s: 45 * s, corpo=ctx.corpo, margem=0.003)


def afro(ctx, M, rng, rep, alto, lado, nuca, linha='natural', passo=20.0, linhas=5, ruido=0.004, n_puffs=22,
         r_puff=(0.026, 0.038), forma=None, fechar=True, casca=0.72):
    """Volume crespo: calota fechada menor (casca x volume) coberta por tufos arredondados (puffs) que formam a
    silhueta em nuvem. Sem puffs, a calota recebe o volume inteiro."""
    lf = LINHAS[linha] if isinstance(linha, str) else linha

    def vol(ph, th):
        lat = lado + (alto - lado) * max(0.0, (th - 10) / 70.0)
        if 110 < ph < 250:
            q = (1 - abs(ph - 180) / 70.0) * max(0.0, (10 - th) / 60.0)
            lat = lat * (1 - q) + nuca * q
        return lat * (forma(ph, th) if forma else 1.0)
    k = casca if n_puffs else 1.0

    def h(ph, th, f):
        return 0.004 + (vol(ph, th) * k - 0.004) * min(1.0, f * 3.0) ** 0.6
    calota(ctx, M, linha=lf, h=h, passo=passo, linhas=linhas, gama=0.75, fechar=fechar,
           ruido=(lambda: float(rng.uniform(-ruido, ruido))), serrilha=3.0)
    # puffs numa espiral de Fibonacci sobre a área do cabelo
    ouro = math.pi * (3 - math.sqrt(5))
    tot = n_puffs * 3
    feitos = 0
    for i in range(tot):
        if feitos >= n_puffs:
            break
        z = 1 - (i + 0.5) / tot * 1.75
        th = math.degrees(math.asin(max(-1, min(1, z))))
        ph = math.degrees(i * ouro) % 360
        lo = lf(ph)
        if th < lo + 14:
            continue
        f = (th - lo) / max(1e-3, 90 - lo)
        r = float(rng.uniform(*r_puff)) * min(1.0, 0.6 + f)
        c = ctx.cab.ponto(ph, th, h(ph, th, f) + r * 0.15)
        G.coque(M, c, (r, r * 0.95, r * 0.8), eixo=ctx.cab.normal(ph, th), n_lon=6, n_lat=2, torcao=0.1, rep=rep)
        feitos += 1


def coque_preso(ctx, M, rng, rep, T, raios, eixo, linha='natural', fracs=(0.08, 0.4, 0.72), ns=(9, 7, 4), n_lon=8, n_lat=3,
                tag='coroa', h_cal=0.004, larg=0.045):
    calota(ctx, M, linha=linha, h=h_cal)
    rz = raizes(rng, LINHAS[linha] if isinstance(linha, str) else linha, list(fracs), list(ns))
    amarrar(ctx, M, rng, rep, T, rz, larg=larg)
    G.coque(M, np.array(T) + G.unit(np.array(eixo, float)) * raios[2] * 0.75, raios, eixo=eixo, n_lon=n_lon, n_lat=n_lat, rep=rep, tag=tag)


def caminho_fileira(ctx, psi0, g0, g1, n, h=0.004, conv=0.4):
    """Fileira rente da testa à nuca: ângulo gama no plano sagital (30 = testa, 90 = topo, 220 = nuca) inclinado
    lateralmente por psi (converge para a nuca em 'conv')."""
    pts, ups = [], []
    for t in np.linspace(0, 1, n + 1):
        g = math.radians(g0 + (g1 - g0) * t)
        psi = math.radians(psi0 * (1 - conv * t))
        v = np.array([0.0, -math.cos(g), math.sin(g)])
        d = G.unit(v * math.cos(psi) + np.array([1.0, 0, 0]) * math.sin(psi))
        ph, th, _ = G.angulos(d)
        pts.append(ctx.cab.ponto(ph, th, h)); ups.append(ctx.cab.normal(ph, th))
    return np.array(pts), np.array(ups)


def fileiras_nago(ctx, M, rng, rep, pendentes=False, n_fil=7):
    """Trançado nagô sem calota (o couro aparece entre as fileiras): fileiras paralelas da testa à nuca no topo e
    duas por lado, acima das orelhas. Com pendentes, cada fileira continua como trança solta para as costas."""
    fins = []
    psis = list(np.linspace(-34, 34, n_fil)) + [-50, -64, 50, 64]
    for psi in psis:
        lateral = abs(psi) > 40
        g0 = 62 if lateral else 30 + abs(psi) * 0.15
        pts, ups = caminho_fileira(ctx, float(psi), g0, 222 if not lateral else 205, 8, conv=0.35 if not lateral else 0.15)
        G.mecha(M, pts, ups, 0.026, 0.016, rep=rep, u0=float(rng.uniform(0, 1)), trancada=1,
                perfil=lambda s: 0.9 + 0.1 * math.sin(math.pi * s), ponta='reta', corpo=ctx.corpo, margem=0.002)
        fins.append(pts)
    if pendentes:
        for pts in fins:
            t = G.unit(pts[-1] - pts[-2])
            tranca(ctx, M, rng, rep, pts[-1], G.unit(t + np.array([0, 0.2, -1])), 0.20 + 0.04 * float(rng.uniform(-1, 1)),
                   larg=0.024, esp=0.02, gomos=6, tufo=0.0, anel=False, lados=3)


# ---------------------------------------------------------------- estilos (u)
def raspado(ctx, M, rng, rep):
    casca_pele(ctx, M, h=0.0028)


def curto_simples(ctx, M, rng, rep):
    casca_pele(ctx, M, h=lambda ph, th, f: 0.004 + 0.003 * min(1.0, f * 1.6))
    rz = raizes(rng, LINHAS['natural'], [0.35, 0.62, 0.86], [7, 5, 3], jit=(6, 4))
    mechas(ctx, M, rng, rep, rz, 0.085, redemoinho(ctx, phi0=175, th0=58, baixo=0.15), 0.05, 0.012, n=3,
           trilha_kw=dict(h=0.007, h_fim=0.004), larg_raiz=0.8)
    rz = [(ph, 62.0) for ph in (330, 350, 10, 30)]
    mechas(ctx, M, rng, rep, rz, 0.075, (-0.35, -1, 0.15), 0.045, 0.011, n=3, trilha_kw=dict(h=0.008, h_fim=0.006, lift=0.12))


def rabo_baixo(ctx, M, rng, rep):
    calota(ctx, M, h=0.006, passo=24.0)
    T = ctx.cab.ponto(180, -38, 0.02)
    rz = raizes(rng, LINHAS['natural'], [0.05, 0.4, 0.75], [10, 7, 4], jit=(5, 3))
    amarrar(ctx, M, rng, rep, T, rz, larg=0.05, esp=0.011)
    rabo(ctx, M, rng, rep, T, (0, 0.35, -1), 0.26, nm=3, larg=0.05, esp=0.018, n=5)


def coque_alto(ctx, M, rng, rep):
    T = ctx.cab.ponto(175, 72, 0.012)
    e = G.unit(T - ctx.cab.C)
    coque_preso(ctx, M, rng, rep, T, (0.042, 0.04, 0.036), e, ns=(9, 7, 3))
    G.anel(M, T + e * 0.004, e, 0.02, 0.014, lados=6, rep=rep, tag='coroa')


def trancas_raiz(ctx, M, rng, rep):
    fileiras_nago(ctx, M, rng, rep, pendentes=True)


def dreads_medios(ctx, M, rng, rep):
    calota(ctx, M, h=0.004, passo=24.0)
    rz = raizes(rng, LINHAS['natural'], [0.04, 0.3, 0.58, 0.85], [9, 7, 5, 2], jit=(6, 3))
    comp = lambda ph, th: 0.22 if (ph < 60 or ph > 300) else 0.30
    locs(ctx, M, rng, rep, rz, comp, larg=0.024, esp=0.024, n=3, grav=0.8, alvo=(0, 0.35, -1))


def meio_preso(ctx, M, rng, rep):
    calota(ctx, M, h=0.006, passo=24.0)
    T = ctx.cab.ponto(180, 30, 0.015)
    rz = raizes(rng, LINHAS['natural'], [0.45, 0.75], [7, 4], jit=(5, 3), faixa=(-80, 80))
    amarrar(ctx, M, rng, rep, T, rz, larg=0.05)
    rz2 = raizes(rng, LINHAS['natural'], [0.42], [6], faixa=(110, 250))
    amarrar(ctx, M, rng, rep, T, rz2, larg=0.05)
    rabo(ctx, M, rng, rep, T, (0, 0.5, -1), 0.16, nm=2, larg=0.04, esp=0.016, n=4)
    rz3 = raizes(rng, LINHAS['natural'], [0.12], [8], faixa=(100, 260))
    mechas(ctx, M, rng, rep, rz3, 0.28, caida(tras=0.35, lateral=0.0), 0.06, 0.012, n=4, fechada=True, var=0.1,
           trilha_kw=dict(h=0.008, grav=1.0, nz_solta=-0.05, margem=0.012))


def black_power(ctx, M, rng, rep):
    afro(ctx, M, rng, rep, alto=0.078, lado=0.07, nuca=0.035, passo=24.0, linhas=5, n_puffs=26, r_puff=(0.028, 0.038))


# ---------------------------------------------------------------- estilos (m)
def militar(ctx, M, rng, rep):
    h = lambda ph, th, f: 0.0025 + 0.0045 * min(1.0, max(0.0, (f - 0.3) * 2.5))
    casca_pele(ctx, M, linha='nuca_alta', h=h)
    rz = raizes(rng, LINHAS['nuca_alta'], [0.62, 0.8, 0.95], [8, 6, 3], jit=(6, 3))
    mechas(ctx, M, rng, rep, rz, 0.04, redemoinho(ctx, phi0=180, th0=70), 0.035, 0.010, n=2,
           trilha_kw=dict(h=0.006, lift=0.35))


def topete(ctx, M, rng, rep):
    h = lambda ph, th, f: 0.004 + 0.006 * min(1.0, f * 1.5)
    calota(ctx, M, h=h, passo=24.0, serrilha=5.0)

    def alvo(p, s):
        return G.unit(np.array([0, -0.35, 1.0])) if s < 0.3 else G.unit(np.array([0, 1.0, 0.1 - 0.6 * s]))
    rz = [(ph, th) for ph in (342, 0, 18) for th in (36, 48)] + [(326, 42), (34, 42)]
    mechas(ctx, M, rng, rep, rz, 0.15, alvo, 0.06, 0.018, n=4, fechada=True, lados=3,
           trilha_kw=dict(h=0.008, lift=0.3, inercia=0.7))
    rz = raizes(rng, LINHAS['natural'], [0.15, 0.55], [8, 5], jit=(6, 3), faixa=(60, 300))
    mechas(ctx, M, rng, rep, rz, 0.08, (0, 1, -0.5), 0.045, 0.01, n=3, trilha_kw=dict(h=0.007, h_fim=0.005))


def lateral_raspada(ctx, M, rng, rep):
    calota(ctx, M, h=0.0028, passo=20.0, linhas=4, margem=0.0025)
    rz = raizes(rng, espelhar({0: 40, 60: 45, 120: 48, 180: 38}), [0.0, 0.4, 0.8], [8, 6, 3], jit=(6, 3))
    mechas(ctx, M, rng, rep, rz, 0.16, (-1.0, 0.35, -0.05), 0.05, 0.013, n=4, fechada=True, lados=3,
           trilha_kw=dict(h=0.010, h_fim=0.012, grav=0.4, nz_solta=-0.2))


def ondas_curtas(ctx, M, rng, rep):
    calota(ctx, M, h=0.008, passo=24.0, serrilha=6.0)
    rz = raizes(rng, LINHAS['natural'], [0.1, 0.42, 0.72, 0.92], [9, 7, 5, 2], jit=(6, 4))
    mechas(ctx, M, rng, rep, rz, 0.10, redemoinho(ctx, baixo=0.3), 0.05, 0.013, n=4, onda=(0.010, 1.2),
           trilha_kw=dict(h=0.010, h_fim=0.008))


def cachos_curtos(ctx, M, rng, rep):
    calota(ctx, M, h=lambda ph, th, f: 0.006 + 0.010 * min(1.0, f * 2), passo=24.0, serrilha=4.0,
           ruido=lambda: float(rng.uniform(-0.003, 0.004)))
    rz = raizes(rng, LINHAS['natural'], [0.12, 0.38, 0.62, 0.85], [10, 8, 6, 3], jit=(7, 4))
    mechas(ctx, M, rng, rep, rz, 0.06, redemoinho(ctx, baixo=0.4), 0.035, 0.014, n=3, onda=(0.014, 0.9),
           fechada=True, lados=3, trilha_kw=dict(h=0.014, lift=0.25))


def crespo_baixo(ctx, M, rng, rep):
    """Crespo curto: calota de 1,5-2 cm com contorno marcado e tufos baixos (pirâmides duplas) na silhueta."""
    afro(ctx, M, rng, rep, alto=0.02, lado=0.015, nuca=0.010, passo=24.0, linhas=4, ruido=0.002, n_puffs=0)
    lf = LINHAS['natural']
    for ph, th in raizes(rng, lf, [0.3, 0.55, 0.8], [8, 5, 2], jit=(8, 4)):
        f = (th - lf(ph)) / (90 - lf(ph))
        hh = 0.004 + (0.015 + 0.005 * f - 0.004)
        G.coque(M, ctx.cab.ponto(ph, th, hh), (0.016, 0.015, 0.011), eixo=ctx.cab.normal(ph, th), n_lon=5, n_lat=1, rep=rep)


def longo_solto_m(ctx, M, rng, rep):
    calota(ctx, M, h=0.006, passo=30.0, linhas=3)
    rz = []
    for th in (42, 56, 70, 84):
        rz += [(12.0, th), (348.0, th)]
    for th in (78, 62):
        rz += [(168.0, th), (192.0, th)]
    mechas(ctx, M, rng, rep, rz, 0.30, caida(tras=0.3, ate=0.45), 0.08, 0.014, n=4, var=0.12, fechada=True,
           trilha_kw=dict(h=0.009, h_fim=0.013, grav=0.8, nz_solta=-0.05, margem=0.012))
    rz2 = raizes(rng, LINHAS['natural'], [0.15], [5], faixa=(120, 240))
    mechas(ctx, M, rng, rep, rz2, 0.22, (0, 0.25, -1), 0.075, 0.013, n=4, var=0.1, fechada=True,
           trilha_kw=dict(h=0.007, grav=1.0, nz_solta=-0.05, margem=0.012))


def rabo_guerreiro(ctx, M, rng, rep):
    calota(ctx, M, h=0.0028, passo=20.0, linhas=4, margem=0.0025)
    T = ctx.cab.ponto(180, 48, 0.02)
    rz = raizes(rng, espelhar({0: 42, 60: 46, 120: 40, 180: 20}), [0.0, 0.35, 0.7], [9, 6, 3], jit=(5, 3))
    amarrar(ctx, M, rng, rep, T, rz, larg=0.05, esp=0.011, h=0.008)
    rabo(ctx, M, rng, rep, T, (0, 0.7, -0.6), 0.34, nm=3, larg=0.05, esp=0.02, n=6)
    G.anel(M, T + G.unit(np.array([0, 0.7, -0.6])) * 0.05, (0, 0.6, -0.8), 0.016, 0.014, lados=6, rep=rep, tag='caimento')


def moicano_curto(ctx, M, rng, rep):
    calota(ctx, M, h=0.0028, passo=20.0, linhas=4, margem=0.0025)
    pontos = [(0, 34), (0, 48), (0, 62), (0, 76), (0, 88), (180, 76), (180, 62), (180, 46), (180, 28)]
    for k, (ph, th) in enumerate(pontos):
        alvo = G.unit(G.direcao(ph, th) + np.array([0, 0.9, 0.2]))
        pts, ups = G.trilha(ctx.cab, ctx.corpo, 0.07 + 0.02 * math.sin(k / 8 * math.pi), alvo, phi=ph, th=th, n=3,
                            h=0.004, lift=0.9, inercia=0.6)
        G.mecha(M, pts, ups, 0.045, 0.02, fechada=True, lados=3, rep=rep, u0=float(rng.uniform(0, 1)), tag='coroa',
                perfil=lambda s: (1 - s ** 1.4) ** 0.8, corpo=ctx.corpo, margem=0.002)


def calvicie_coroa(ctx, M, rng, rep):
    sup = espelhar({60: 14, 90: 22, 120: 30, 150: 34, 180: 36})
    calota(ctx, M, h=0.006, passo=20.0, linhas=2, linha_sup=sup, faixa_phi=(62, 298), serrilha=5.0)
    rz = [(ph + float(rng.uniform(-4, 4)), sup(ph) - 6) for ph in np.linspace(70, 290, 12)]
    mechas(ctx, M, rng, rep, rz, 0.05, (0, 0.2, -1), 0.04, 0.009, n=2, trilha_kw=dict(h=0.007, h_fim=0.005))


def entradas(ctx, M, rng, rep):
    casca_pele(ctx, M, linha='entradas', h=0.005)
    rz = raizes(rng, LINHAS['entradas'], [0.2, 0.5, 0.8], [8, 6, 3], jit=(5, 3))
    mechas(ctx, M, rng, rep, rz, 0.08, (0, 1, -0.35), 0.045, 0.011, n=3, trilha_kw=dict(h=0.008, h_fim=0.006))


def franja_reta_m(ctx, M, rng, rep):
    calota(ctx, M, h=0.009, passo=24.0)
    corte = 1.606
    for ph in (316, 333, 350, 7, 24, 41):
        p0 = ctx.cab.ponto(ph, 70.0, 0.011)
        L = 0.04 + max(0.02, (p0[2] - corte)) * 1.35
        pts, ups = G.trilha(ctx.cab, ctx.corpo, L, (0, -0.25, -1), phi=ph, th=70.0, n=3, h=0.011, h_fim=0.009)
        G.mecha(M, pts, ups, 0.05, 0.012, rep=rep, u0=float(rng.uniform(0, 1)), ponta='reta', corpo=ctx.corpo, margem=0.003)
    rz2 = raizes(rng, LINHAS['natural'], [0.25, 0.65], [9, 6], faixa=(55, 305))
    mechas(ctx, M, rng, rep, rz2, 0.11, (0, 0.15, -1), 0.05, 0.012, n=3, ponta='reta',
           trilha_kw=dict(h=0.011, h_fim=0.010, nz_solta=-0.6))


def trancas_nagou(ctx, M, rng, rep):
    fileiras_nago(ctx, M, rng, rep, pendentes=False, n_fil=8)


def cachos_medios(ctx, M, rng, rep):
    calota(ctx, M, h=lambda ph, th, f: 0.012 + 0.016 * min(1.0, f * 2), passo=24.0, serrilha=5.0,
           ruido=lambda: float(rng.uniform(-0.004, 0.005)))
    rz = raizes(rng, LINHAS['natural'], [0.1, 0.4, 0.7], [9, 7, 4], jit=(7, 4))
    comp = lambda ph, th: 0.075 if (ph < 45 or ph > 315) else 0.13
    mechas(ctx, M, rng, rep, rz, comp, redemoinho(ctx, baixo=0.45), 0.042, 0.017, n=4, onda=(0.016, 1.3),
           fechada=True, lados=3, trilha_kw=dict(h=0.020, h_fim=0.014, grav=0.5, nz_solta=-0.1, margem=0.01))


def desgrenhado(ctx, M, rng, rep):
    calota(ctx, M, h=0.009, passo=24.0, serrilha=6.0)
    rz = raizes(rng, LINHAS['natural'], [0.1, 0.35, 0.6, 0.85], [10, 9, 6, 3], jit=(8, 5))
    base = redemoinho(ctx, baixo=0.35)
    for ph, th in rz:
        d = G.unit(base(ctx.cab.ponto(ph, th, 0.01), 0) + np.array(rng.uniform(-0.6, 0.6, 3)))
        pts, ups = G.trilha(ctx.cab, ctx.corpo, 0.11 * (1 + rng.uniform(-0.25, 0.25)), d, phi=ph, th=th, n=3,
                            h=0.011, lift=float(rng.uniform(0, 0.3)), inercia=0.6, grav=0.3)
        G.mecha(M, pts, ups, 0.045 * (1 + rng.uniform(-0.2, 0.2)), 0.013, rep=rep, u0=float(rng.uniform(0, 1)),
                corpo=ctx.corpo, margem=0.003)


def nos_bantu_m(ctx, M, rng, rep):
    calota(ctx, M, h=0.0025, passo=24.0, linhas=3)
    for ph, th in [(0, 48), (45, 38), (315, 38), (95, 32), (265, 32), (145, 22), (215, 22), (180, 4), (0, 80), (120, 62), (240, 62)]:
        no_bantu(ctx, M, rng, rep, ph, th, r=0.025, alt=0.042)


# ---------------------------------------------------------------- estilos (f)
def longo_liso(ctx, M, rng, rep):
    calota(ctx, M, h=0.006, passo=30.0, linhas=3)
    rz = []
    for th in (38, 50, 62, 74, 85):
        rz += [(14.0, th), (346.0, th)]
    for th in (74, 60):
        rz += [(166.0, th), (194.0, th)]
    mechas(ctx, M, rng, rep, rz, 0.50, caida(tras=0.3, ate=0.32), 0.088, 0.015, n=5, var=0.08, fechada=True,
           trilha_kw=dict(h=0.009, h_fim=0.013, grav=0.9, nz_solta=-0.05, margem=0.013))
    rz2 = raizes(rng, LINHAS['natural'], [0.1], [5], faixa=(125, 235))
    mechas(ctx, M, rng, rep, rz2, 0.44, (0, 0.2, -1), 0.08, 0.014, n=5, var=0.08, fechada=True,
           trilha_kw=dict(h=0.006, grav=1.0, nz_solta=-0.05, margem=0.013))


def longo_ondulado(ctx, M, rng, rep):
    calota(ctx, M, h=0.007, passo=30.0, linhas=3)
    rz = []
    for th in (46, 58, 70, 82):
        rz += [(30.0, th), (356.0, th)]
    for th in (82, 72, 60):
        rz += [(166.0, th), (194.0, th)]
    mechas(ctx, M, rng, rep, rz, 0.46, caida(parte_x=0.03, tras=0.4, ate=0.4), 0.085, 0.015, n=6, var=0.1, fechada=True,
           onda=(0.016, 2.2), trilha_kw=dict(h=0.010, h_fim=0.016, grav=0.9, nz_solta=-0.05, margem=0.016))
    rz2 = raizes(rng, LINHAS['natural'], [0.1], [3], faixa=(140, 220))
    mechas(ctx, M, rng, rep, rz2, 0.40, (0, 0.2, -1), 0.08, 0.013, n=5, var=0.08, fechada=True, onda=(0.015, 2.0),
           trilha_kw=dict(h=0.006, grav=1.0, nz_solta=-0.05, margem=0.016))


def trancas_longas(ctx, M, rng, rep):
    calota(ctx, M, h=0.005, passo=24.0)
    for sx in (1, -1):
        T = ctx.cab.ponto((180 - sx * 62) % 360, -28, 0.02)
        rz = raizes(rng, LINHAS['natural'], [0.05, 0.4, 0.75], [5, 4, 2], faixa=((0, 180) if sx > 0 else (180, 360)), jit=(4, 3))
        amarrar(ctx, M, rng, rep, T, rz, larg=0.05)
        tranca(ctx, M, rng, rep, T, (sx * 0.1, 0.3, -1), 0.40, larg=0.045, esp=0.026, gomos=9)


def coque_baixo(ctx, M, rng, rep):
    T = ctx.cab.ponto(180, -28, 0.016)
    coque_preso(ctx, M, rng, rep, T, (0.046, 0.042, 0.036), (0, 1, -0.25), ns=(10, 8, 4), tag='nuca', n_lon=9)


def curto_pixie(ctx, M, rng, rep):
    h = lambda ph, th, f: 0.004 + 0.007 * min(1.0, f * 1.5)
    calota(ctx, M, linha='nuca_alta', h=h, passo=24.0, serrilha=7.0)
    rz = raizes(rng, LINHAS['nuca_alta'], [0.35, 0.65, 0.9], [6, 4, 3], jit=(6, 3), faixa=(60, 300))
    mechas(ctx, M, rng, rep, rz, 0.07, redemoinho(ctx, baixo=0.3), 0.05, 0.012, n=3, trilha_kw=dict(h=0.008))
    rz = [(310, 74), (330, 66), (350, 60), (10, 58), (30, 60), (50, 66)]
    mechas(ctx, M, rng, rep, rz, 0.13, (-0.9, -0.6, -0.35), 0.05, 0.013, n=4, trilha_kw=dict(h=0.010, h_fim=0.008))


def rabo_alto(ctx, M, rng, rep):
    calota(ctx, M, h=0.005, passo=24.0)
    T = ctx.cab.ponto(180, 62, 0.018)
    rz = raizes(rng, LINHAS['natural'], [0.05, 0.38, 0.7], [11, 8, 4], jit=(5, 3))
    amarrar(ctx, M, rng, rep, T, rz, larg=0.05, esp=0.011)
    rabo(ctx, M, rng, rep, T, (0, 0.8, 0.3), 0.42, nm=4, larg=0.055, esp=0.02, n=6)


def cachos_volumosos(ctx, M, rng, rep):
    afro(ctx, M, rng, rep, alto=0.035, lado=0.03, nuca=0.026, passo=24.0, linhas=4, n_puffs=0)
    rz = raizes(rng, LINHAS['natural'], [0.05, 0.3, 0.55], [10, 7, 3], jit=(6, 4), faixa=(40, 320))
    mechas(ctx, M, rng, rep, rz, 0.30, caida(tras=0.4, lateral=0.0), 0.055, 0.022, n=5, onda=(0.022, 2.4),
           fechada=True, lados=3, trilha_kw=dict(h=0.028, h_fim=0.02, grav=0.9, nz_solta=-0.05, margem=0.016))


def crespo_volume(ctx, M, rng, rep):
    forma = lambda ph, th: 1.0 + 0.4 * max(0.0, (20 - th) / 60.0)
    afro(ctx, M, rng, rep, alto=0.065, lado=0.085, nuca=0.07, passo=24.0, linhas=5, n_puffs=26, r_puff=(0.03, 0.044),
         forma=forma)


def trancas_coroa(ctx, M, rng, rep):
    calota(ctx, M, h=0.005, passo=24.0)
    rz = raizes(rng, LINHAS['natural'], [0.05, 0.4], [10, 6], jit=(4, 3))
    mechas(ctx, M, rng, rep, rz, 0.07, (0, 0, 1), 0.045, 0.010, n=2, trilha_kw=dict(h=0.007))
    thc = espelhar({0: 46, 60: 36, 100: 24, 140: 22, 180: 24})
    phs = np.linspace(200, 200 + 360, 19)
    pts = np.array([ctx.cab.ponto(ph % 360, thc(ph % 360), 0.012) for ph in phs])
    ups = np.array([ctx.cab.normal(ph % 360, thc(ph % 360)) for ph in phs])
    G.mecha(M, pts, ups, 0.04, 0.02, rep=rep, u0=0.2, trancada=1, perfil=lambda s: 1.0, ponta='reta', tag='coroa',
            corpo=ctx.corpo, margem=0.003)


def chanel(ctx, M, rng, rep):
    calota(ctx, M, h=0.008, passo=24.0)
    corte = 1.604
    for ph in (322, 338, 354, 10, 26):
        p0 = ctx.cab.ponto(ph, 68, 0.010)
        L = 0.03 + (p0[2] - corte) * 1.4
        pts, ups = G.trilha(ctx.cab, ctx.corpo, L, (0, -0.3, -1), phi=ph, th=68, n=3, h=0.010)
        G.mecha(M, pts, ups, 0.05, 0.012, rep=rep, u0=float(rng.uniform(0, 1)), ponta='reta', corpo=ctx.corpo, margem=0.003)
    rz = raizes(rng, LINHAS['natural'], [0.35], [15], faixa=(50, 310), jit=(3, 2))
    nivel = 1.455
    for ph, th in rz:
        p0 = ctx.cab.ponto(ph, th, 0.012)
        L = (p0[2] - nivel) * 1.25 + 0.02
        pts, ups = G.trilha(ctx.cab, ctx.corpo, L, (0, 0.05, -1), phi=ph, th=th, n=3, h=0.012, h_fim=0.018,
                            nz_solta=-0.15, margem=0.012)
        G.mecha(M, pts, ups, 0.06, 0.013, fechada=True, lados=3, rep=rep, u0=float(rng.uniform(0, 1)), ponta='reta',
                perfil=lambda s: 1.0 + 0.1 * s, corpo=ctx.corpo, margem=0.004)


def lateral_trancada(ctx, M, rng, rep):
    calota(ctx, M, h=0.005, passo=24.0)
    T = ctx.cab.ponto(112, -30, 0.022)
    rz = raizes(rng, LINHAS['natural'], [0.05, 0.4, 0.75], [10, 7, 3], jit=(5, 3))
    amarrar(ctx, M, rng, rep, T, rz, larg=0.05)
    tranca(ctx, M, rng, rep, T, (0.05, -0.9, -1), 0.40, larg=0.045, esp=0.026, gomos=9, margem=0.02)


def dois_coques(ctx, M, rng, rep):
    calota(ctx, M, h=0.005, passo=24.0)
    for sx in (1, -1):
        T = ctx.cab.ponto(55 if sx > 0 else 305, 62, 0.012)
        faixa = (0, 180) if sx > 0 else (180, 360)
        rz = raizes(rng, LINHAS['natural'], [0.08, 0.45], [6, 4], faixa=faixa, jit=(5, 3))
        amarrar(ctx, M, rng, rep, T, rz, larg=0.05)
        e = G.unit(T - ctx.cab.C)
        G.coque(M, T + e * 0.03, (0.042, 0.04, 0.036), eixo=e, n_lon=8, n_lat=3, rep=rep, tag='coroa')
        G.anel(M, T + e * 0.004, e, 0.022, 0.012, lados=6, rep=rep, tag='coroa')


def ondas_soltas(ctx, M, rng, rep):
    calota(ctx, M, h=0.008, passo=30.0, linhas=3)
    rz = []
    for th in (42, 54, 66, 80):
        rz += [(18.0, th), (342.0, th)]
    for th in (76, 60):
        rz += [(166.0, th), (194.0, th)]
    mechas(ctx, M, rng, rep, rz, 0.32, caida(tras=0.35, ate=0.45), 0.08, 0.017, n=5, var=0.12, fechada=True,
           onda=(0.018, 1.7), trilha_kw=dict(h=0.012, h_fim=0.022, grav=0.8, nz_solta=-0.05, margem=0.014))
    rz2 = raizes(rng, LINHAS['natural'], [0.12], [5], faixa=(120, 240))
    mechas(ctx, M, rng, rep, rz2, 0.26, (0, 0.25, -1), 0.075, 0.015, n=4, var=0.1, fechada=True, onda=(0.016, 1.5),
           trilha_kw=dict(h=0.008, grav=1.0, nz_solta=-0.05, margem=0.014))


def nos_bantu_f(ctx, M, rng, rep):
    calota(ctx, M, h=0.0025, passo=24.0, linhas=3)
    pts = [(0, 44), (40, 36), (320, 36), (85, 26), (275, 26), (128, 14), (232, 14), (180, -8),
           (0, 72), (70, 56), (290, 56), (135, 48), (225, 48), (180, 30), (180, 76)]
    for ph, th in pts:
        no_bantu(ctx, M, rng, rep, ph, th, r=0.023, alt=0.04)


def franja_longa(ctx, M, rng, rep):
    calota(ctx, M, h=0.006, passo=30.0, linhas=3)
    for ph in (322, 338, 354, 10, 26):
        pts, ups = G.trilha(ctx.cab, ctx.corpo, 0.15, (0.9, -0.45, -0.7), phi=ph, th=62.0, n=4, h=0.011, h_fim=0.012,
                            nz_solta=-0.95)
        G.mecha(M, pts, ups, 0.055, 0.013, rep=rep, u0=float(rng.uniform(0, 1)), corpo=ctx.corpo, margem=0.003)
    rz = []
    for th in (70, 82):
        rz += [(24.0, th), (336.0, th)]
    for th in (82, 68, 54):
        rz += [(160.0, th), (200.0, th)]
    mechas(ctx, M, rng, rep, rz, 0.46, caida(tras=0.3, ate=0.32), 0.088, 0.014, n=5, var=0.08, fechada=True,
           trilha_kw=dict(h=0.010, h_fim=0.014, grav=0.9, nz_solta=-0.05, margem=0.013))
    rz2 = raizes(rng, LINHAS['natural'], [0.1], [5], faixa=(70, 290))
    mechas(ctx, M, rng, rep, rz2, 0.40, (0, 0.25, -1), 0.08, 0.013, n=4, var=0.08, fechada=True,
           trilha_kw=dict(h=0.007, grav=1.0, nz_solta=-0.05, margem=0.013))


def trancas_finas(ctx, M, rng, rep):
    calota(ctx, M, h=0.004, passo=24.0)
    rz = raizes(rng, LINHAS['natural'], [0.05, 0.35, 0.65], [8, 5, 3], jit=(5, 3))
    locs(ctx, M, rng, rep, rz, 0.40, larg=0.022, esp=0.022, n=5, grav=0.9, trancada=1, alvo=(0, 0.35, -1))


# ---------------------------------------------------------------- sob capacete
def sob_capacete(fn, casca=0.012, livre=0.006, z_nuca=1.47):
    """Comprime coroa e laterais para dentro da casca (<= 12 mm sobre a pele; o limite do contrato é 18 mm).
    Abaixo da nuca (rabo, tranças, caimento) a peça fica como está; há uma transição de 3 cm."""
    def f(ctx, M, rng, rep):
        info = fn(ctx, M, rng, rep)
        G.inflar(M, ctx.corpo, hmin=0.002)  # folga das faces antes de comprimir: depois o inflar do gerador quase não mexe
        V = np.array(M.V)
        sd = np.array([ctx.corpo.sd(v)[0] for v in V])
        cima = np.clip((V[:, 2] - (z_nuca - 0.03)) / 0.03, 0, 1)
        mx = max(sd[cima > 0].max() if (cima > 0).any() else livre, livre + 1e-6)
        k = (casca - livre) / max(mx - livre, 1e-6)
        out = []
        for v, s, w in zip(V, sd, cima):
            if w > 0 and s > livre:
                _, loc, nrm = ctx.corpo.sd(v)
                v = v * (1 - w) + (loc + nrm * (livre + (s - livre) * k)) * w
            out.append(tuple(v))
        M.V = out
        return info
    return f


def limitar_casca(z_nuca=1.47, casca=0.012):
    """Passo final das variantes sob capacete (depois do inflar do gerador): nenhum vértice acima da nuca fica a
    mais de 'casca' da pele (inclui os que a transição de 3 cm trouxe de baixo). 12 mm deixam margem para o
    empurrão multi-configuração depois da transferência (até ~5 mm) sem passar do limite de 18 mm do contrato."""
    def pos(ctx, M):
        out = []
        for v in M.V:
            v = np.array(v)
            if v[2] > z_nuca:
                s, loc, nrm = ctx.corpo.sd(v)
                if s > casca:
                    v = loc + nrm * casca
            out.append(tuple(v))
        M.V = out
    return pos


E = dict
_TODAS = ['liso', 'ondulado', 'cacheado', 'crespo']
ESTILOS = [
    E(id='cab_u_raspado_v01', nome='Raspado', sexo='u', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='pequeno', fn=raspado, rente=True),
    E(id='cab_u_curto_simples_v01', nome='Curto simples', sexo='u', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='pequeno', fn=curto_simples, rente=True),
    E(id='cab_u_rabo_baixo_v01', nome='Rabo baixo', sexo='u', orcamento='cabelo_medio', familia='cabelo_liso', texturas=['liso', 'ondulado', 'cacheado'], volume='medio', fn=rabo_baixo, enquadrar=(1.48, 0.6)),
    E(id='cab_u_coque_alto_v01', nome='Coque alto', sexo='u', orcamento='cabelo_medio', familia='cabelo_liso', texturas=_TODAS, volume='grande', fn=coque_alto, enquadrar=(1.6, 0.46)),
    E(id='cab_u_trancas_raiz_v01', nome='Tranças raiz', sexo='u', orcamento='cabelo_longo', familia='cabelo_crespo', texturas=['cacheado', 'crespo'], volume='medio', fn=trancas_raiz, enquadrar=(1.48, 0.6)),
    E(id='cab_u_dreads_medios_v01', nome='Dreads médios', sexo='u', orcamento='cabelo_longo', familia='cabelo_crespo', texturas=['ondulado', 'cacheado', 'crespo'], volume='grande', angulo=80, fn=dreads_medios, enquadrar=(1.48, 0.6)),
    E(id='cab_u_meio_preso_v01', nome='Meio preso', sexo='u', orcamento='cabelo_longo', familia='cabelo_ondulado', texturas=['liso', 'ondulado', 'cacheado'], volume='medio', fn=meio_preso, enquadrar=(1.48, 0.6)),
    E(id='cab_u_black_power_v01', nome='Black power', sexo='u', orcamento='cabelo_longo', familia='cabelo_crespo', texturas=['crespo', 'cacheado'], volume='grande', fn=black_power, enquadrar=(1.58, 0.5)),
    E(id='cab_m_militar_v01', nome='Militar', sexo='m', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='pequeno', fn=militar, rente=True),
    E(id='cab_m_topete_v01', nome='Topete', sexo='m', orcamento='cabelo_medio', familia='cabelo_liso', texturas=['liso', 'ondulado'], volume='grande', fn=topete),
    E(id='cab_m_lateral_raspada_v01', nome='Lateral raspada', sexo='m', orcamento='cabelo_medio', familia='cabelo_liso', texturas=_TODAS, volume='medio', fn=lateral_raspada),
    E(id='cab_m_ondas_curtas_v01', nome='Ondas curtas', sexo='m', orcamento='cabelo_medio', familia='cabelo_ondulado', texturas=['ondulado', 'cacheado'], volume='medio', fn=ondas_curtas),
    E(id='cab_m_cachos_curtos_v01', nome='Cachos curtos', sexo='m', orcamento='cabelo_medio', familia='cabelo_cacheado', texturas=['cacheado', 'crespo'], volume='grande', fn=cachos_curtos),
    E(id='cab_m_crespo_baixo_v01', nome='Crespo baixo', sexo='m', orcamento='cabelo_curto', familia='cabelo_crespo', texturas=['crespo'], volume='pequeno', fn=crespo_baixo),
    E(id='cab_m_longo_solto_v01', nome='Longo solto', sexo='m', orcamento='cabelo_longo', familia='cabelo_liso', texturas=['liso', 'ondulado'], volume='medio', fn=longo_solto_m, enquadrar=(1.5, 0.6)),
    E(id='cab_m_rabo_guerreiro_v01', nome='Rabo guerreiro', sexo='m', orcamento='cabelo_medio', familia='cabelo_liso', texturas=['liso', 'ondulado', 'cacheado'], volume='medio', fn=rabo_guerreiro, enquadrar=(1.5, 0.6)),
    E(id='cab_m_moicano_curto_v01', nome='Moicano curto', sexo='m', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='grande', fn=moicano_curto, enquadrar=(1.6, 0.46)),
    E(id='cab_m_calvicie_coroa_v01', nome='Calvície na coroa', sexo='m', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='pequeno', fn=calvicie_coroa),
    E(id='cab_m_entradas_v01', nome='Entradas', sexo='m', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='pequeno', fn=entradas, rente=True),
    E(id='cab_m_franja_reta_v01', nome='Franja reta', sexo='m', orcamento='cabelo_medio', familia='cabelo_liso', texturas=['liso'], volume='medio', fn=franja_reta_m),
    E(id='cab_m_trancas_nagou_v01', nome='Tranças nagô', sexo='m', orcamento='cabelo_medio', familia='cabelo_crespo', texturas=['cacheado', 'crespo'], volume='pequeno', fn=trancas_nagou),
    E(id='cab_m_cachos_medios_v01', nome='Cachos médios', sexo='m', orcamento='cabelo_medio', familia='cabelo_cacheado', texturas=['cacheado'], volume='grande', fn=cachos_medios),
    E(id='cab_m_desgrenhado_v01', nome='Desgrenhado', sexo='m', orcamento='cabelo_medio', familia='cabelo_ondulado', texturas=['liso', 'ondulado', 'cacheado'], volume='grande', fn=desgrenhado),
    E(id='cab_m_nos_bantu_v01', nome='Nós bantu', sexo='m', orcamento='cabelo_medio', familia='cabelo_crespo', texturas=['crespo'], volume='medio', fn=nos_bantu_m),
    E(id='cab_f_longo_liso_v01', nome='Longo liso', sexo='f', orcamento='cabelo_longo', familia='cabelo_liso', texturas=['liso'], volume='medio', fn=longo_liso, enquadrar=(1.42, 0.8)),
    E(id='cab_f_longo_ondulado_v01', nome='Longo ondulado', sexo='f', orcamento='cabelo_longo', familia='cabelo_ondulado', texturas=['ondulado'], volume='grande', fn=longo_ondulado, enquadrar=(1.42, 0.8)),
    E(id='cab_f_trancas_longas_v01', nome='Tranças longas', sexo='f', orcamento='cabelo_longo', familia='cabelo_ondulado', texturas=['ondulado', 'cacheado', 'crespo'], volume='medio', fn=trancas_longas, enquadrar=(1.42, 0.8)),
    E(id='cab_f_coque_baixo_v01', nome='Coque baixo', sexo='f', orcamento='cabelo_medio', familia='cabelo_liso', texturas=_TODAS, volume='medio', fn=coque_baixo),
    E(id='cab_f_curto_pixie_v01', nome='Pixie', sexo='f', orcamento='cabelo_curto', familia='cabelo_liso', texturas=_TODAS, volume='pequeno', fn=curto_pixie),
    E(id='cab_f_rabo_alto_v01', nome='Rabo alto', sexo='f', orcamento='cabelo_longo', familia='cabelo_liso', texturas=['liso', 'ondulado', 'cacheado'], volume='grande', fn=rabo_alto, enquadrar=(1.48, 0.66)),
    E(id='cab_f_cachos_volumosos_v01', nome='Cachos volumosos', sexo='f', orcamento='cabelo_longo', familia='cabelo_cacheado', texturas=['cacheado'], volume='grande', fn=cachos_volumosos, enquadrar=(1.48, 0.66)),
    E(id='cab_f_crespo_volume_v01', nome='Crespo volume', sexo='f', orcamento='cabelo_longo', familia='cabelo_crespo', texturas=['crespo'], volume='grande', fn=crespo_volume, enquadrar=(1.56, 0.56)),
    E(id='cab_f_trancas_coroa_v01', nome='Tranças em coroa', sexo='f', orcamento='cabelo_medio', familia='cabelo_ondulado', texturas=_TODAS, volume='medio', fn=trancas_coroa),
    E(id='cab_f_chanel_v01', nome='Chanel', sexo='f', orcamento='cabelo_medio', familia='cabelo_liso', texturas=['liso', 'ondulado'], volume='medio', fn=chanel),
    E(id='cab_f_lateral_trancada_v01', nome='Lateral trançada', sexo='f', orcamento='cabelo_longo', familia='cabelo_ondulado', texturas=_TODAS, volume='medio', fn=lateral_trancada, enquadrar=(1.45, 0.7)),
    E(id='cab_f_dois_coques_v01', nome='Dois coques', sexo='f', orcamento='cabelo_medio', familia='cabelo_liso', texturas=_TODAS, volume='grande', fn=dois_coques, enquadrar=(1.6, 0.46)),
    E(id='cab_f_ondas_soltas_v01', nome='Ondas soltas', sexo='f', orcamento='cabelo_longo', familia='cabelo_ondulado', texturas=['ondulado', 'cacheado'], volume='grande', fn=ondas_soltas, enquadrar=(1.48, 0.66)),
    E(id='cab_f_nos_bantu_v01', nome='Nós bantu', sexo='f', orcamento='cabelo_medio', familia='cabelo_crespo', texturas=['crespo', 'cacheado'], volume='medio', fn=nos_bantu_f),
    E(id='cab_f_franja_longa_v01', nome='Franja longa', sexo='f', orcamento='cabelo_longo', familia='cabelo_liso', texturas=['liso', 'ondulado'], volume='medio', fn=franja_longa, enquadrar=(1.42, 0.8)),
    E(id='cab_f_trancas_finas_v01', nome='Tranças finas', sexo='f', orcamento='cabelo_longo', familia='cabelo_crespo', texturas=['cacheado', 'crespo'], volume='grande', angulo=80, fn=trancas_finas, enquadrar=(1.42, 0.8)),
]

_SC = ['cab_u_black_power_v01', 'cab_u_dreads_medios_v01', 'cab_m_topete_v01', 'cab_m_cachos_curtos_v01', 'cab_m_moicano_curto_v01',
       'cab_m_cachos_medios_v01', 'cab_m_desgrenhado_v01', 'cab_f_cachos_volumosos_v01', 'cab_f_crespo_volume_v01', 'cab_f_ondas_soltas_v01']
for _e in list(ESTILOS):
    if _e['id'] in _SC:
        _v = dict(_e)
        _v.update(id=_e['id'].replace('_v01', '_sob_capacete_v01'), nome=_e['nome'] + ' (sob capacete)', fn=sob_capacete(_e['fn']),
                  base=_e['id'], sobCapacete=True, peso=0, pos=limitar_casca())
        ESTILOS.append(_v)
        _e['varianteSobCapacete'] = _v['id']
