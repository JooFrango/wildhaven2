"""Geometria procedural de cabelos e barbas (agentes 03A/03B). Biblioteca usada por cabelo_gerar.py.
Tudo em coordenadas do Blender (Z para cima, frente = -Y), na pose de bind da Base Paramétrica V01.
Blocos: Campo (distância radial da cabeça a partir de um centro), Corpo (distância com sinal e empurrão para fora),
Malha (acumula triângulos com UV e sub-região), casca (calota por grade), trilha (caminho de uma mecha que acompanha
o couro cabeludo e depois cai com a gravidade), mecha (mecha facetada aberta ou fechada), coque, anel.
Determinístico: nada de relógio nem aleatório global; quem chama passa um numpy Generator com semente fixa."""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

DEG = math.pi / 180.0
SUBREGIOES = ['coroa', 'franja', 'laterais', 'nuca', 'caimento']


def unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else v


def direcao(phi, th):
    """phi: 0 = frente (-Y), 90 = lado esquerdo do personagem (+X), 180 = costas. th: elevação."""
    a, t = phi * DEG, th * DEG
    return np.array([math.sin(a) * math.cos(t), -math.cos(a) * math.cos(t), math.sin(t)])


def angulos(v):
    r = float(np.linalg.norm(v))
    d = v / max(r, 1e-12)
    return (math.degrees(math.atan2(d[0], -d[1])) % 360.0, math.degrees(math.asin(max(-1.0, min(1.0, d[2])))), r)


def sd_bvh(bvh, p):
    """Distância com sinal até a superfície (positiva = fora). Quando o ponto mais próximo cai numa aresta ou num
    vértice, o sinal vem da pseudo-normal (soma das normais das faces empatadas): a normal de uma só face erra o
    sinal perto de arestas côncavas (orelhas, mandíbula) e marcava pontos de fora como 'dentro'."""
    p = np.asarray(p, float)
    loc, nrm, _, d = bvh.find_nearest(Vector(p))
    loc = np.array(loc[:]); nrm = np.array(nrm[:])
    s = float(np.dot(p - loc, nrm))
    if s < 0 and d > 1e-9:
        pn = np.zeros(3)
        for _, n, _, _ in bvh.find_nearest_range(Vector(p), d * (1 + 1e-4) + 1e-7):
            pn += np.array(n[:])
        if np.linalg.norm(pn) > 1e-9:
            nrm = unit(pn)
            s = float(np.dot(p - loc, nrm))
    return (d if s >= 0 else -d), loc, nrm


class Corpo:
    """Superfície da base em repouso (todas as faces)."""

    def __init__(self, P, faces):
        self.P = P
        self.bvh = BVHTree.FromPolygons([Vector(p) for p in P], [tuple(f) for f in faces])

    def sd(self, p):
        return sd_bvh(self.bvh, p)

    def empurrar(self, p, margem):
        s, loc, nrm = self.sd(p)
        if s < margem:
            return loc + nrm * margem
        return p


class Campo:
    """R(phi, th): distância do centro até a pele, por raio a partir do centro (grade de 2 graus, bilinear)."""

    def __init__(self, corpo, centro, th_min=-60.0, passo=2.0, rmax=0.30):
        self.C = np.array(centro, float)
        self.passo = passo
        self.th_min = th_min
        self.phis = np.arange(0.0, 360.0, passo)
        self.ths = np.arange(th_min, 90.0 + 1e-9, passo)
        G = np.full((len(self.phis), len(self.ths)), np.nan)
        for i, ph in enumerate(self.phis):
            for j, th in enumerate(self.ths):
                hit = corpo.bvh.ray_cast(Vector(self.C), Vector(direcao(ph, th)))
                if hit[0] is not None and hit[3] < rmax:
                    G[i, j] = hit[3]
            # buracos (raio escapou pelo pescoço): copia o valor válido mais acima
            col = G[i]
            for j in range(len(col) - 2, -1, -1):
                if np.isnan(col[j]):
                    col[j] = col[j + 1]
        self.G = G

    def R(self, phi, th):
        th = min(90.0, max(self.th_min, th))
        x = (phi % 360.0) / self.passo
        y = (th - self.th_min) / self.passo
        i0 = int(math.floor(x)); fx = x - i0
        j0 = min(int(math.floor(y)), len(self.ths) - 2); fy = y - j0
        n = len(self.phis)
        a, b = self.G[i0 % n, j0], self.G[(i0 + 1) % n, j0]
        c, d = self.G[i0 % n, j0 + 1], self.G[(i0 + 1) % n, j0 + 1]
        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

    def ponto(self, phi, th, h):
        return self.C + direcao(phi, th) * (self.R(phi, th) + h)

    def normal(self, phi, th):
        if th > 84:
            return direcao(phi, th)
        e = 2.0
        dphi = self.ponto(phi + e, th, 0) - self.ponto(phi - e, th, 0)
        dth = self.ponto(phi, th + e, 0) - self.ponto(phi, th - e, 0)
        n = unit(np.cross(dphi, dth))
        if np.dot(n, direcao(phi, th)) < 0:
            n = -n
        return n


class Malha:
    """Triângulos com UV por canto e sub-região (rótulo explícito ou None = classificar pela posição)."""

    def __init__(self):
        self.V, self.T, self.UV, self.tag = [], [], [], []

    def v(self, p):
        self.V.append(tuple(float(x) for x in p))
        return len(self.V) - 1

    def tri(self, a, b, c, uva, uvb, uvc, ref, tag=None):
        """ref: ponto interno; o triângulo é orientado para longe dele."""
        A, B, Cc = (np.array(self.V[i]) for i in (a, b, c))
        n = np.cross(B - A, Cc - A)
        if np.linalg.norm(n) < 1e-14:
            return
        if np.dot(n, (A + B + Cc) / 3 - ref) < 0:
            b, c = c, b; uvb, uvc = uvc, uvb
        self.T.append((a, b, c)); self.UV.append((uva, uvb, uvc)); self.tag.append(tag)

    def quad(self, a, b, c, d, ua, ub, uc, ud, ref, tag=None):
        self.tri(a, b, c, ua, ub, uc, ref, tag)
        self.tri(a, c, d, ua, uc, ud, ref, tag)

    @property
    def ntri(self):
        return len(self.T)


def classificar(c, C):
    """Sub-região de um triângulo pelo centroide."""
    phi, th, r = angulos(np.array(c) - C)
    if c[2] < 1.445 or r > 0.215:
        return 'caimento'
    if th > 52:
        return 'coroa'
    if phi < 50 or phi > 310:
        return 'franja'
    if 130 < phi < 230:
        return 'nuca'
    return 'laterais'


# ---------------------------------------------------------------- calota por grade
def casca(M, cab, corpo, linha_inf, h, passo_phi=20.0, linhas=4, linha_sup=None, faixa_phi=None, rep=0.5,
          margem=0.003, serrilha=0.0, gama=1.0, tag=None, raio_u=0.11, fechar=False, ruido=None):
    """Calota entre linha_inf(phi) e linha_sup(phi) (None = polo). h(phi, th, f) = altura sobre a pele (m),
    f = 0 na borda inferior, 1 no topo. serrilha: graus que as colunas alternadas descem (pontas na borda).
    faixa_phi=(a, b): só esse arco (graus, a<b, pode passar de 360), sem fechar a volta."""
    if faixa_phi:
        a, b = faixa_phi
        ncol = max(1, int(round((b - a) / passo_phi)))
        phis = [a + (b - a) * i / ncol for i in range(ncol + 1)]
        fechado = False
    else:
        ncol = int(round(360 / passo_phi))
        phis = [360.0 * i / ncol for i in range(ncol)]
        fechado = True
    grade = []
    for ci, ph in enumerate(phis):
        lo = linha_inf(ph % 360) - (serrilha if ci % 2 else 0.0)
        hi = linha_sup(ph % 360) if linha_sup else 90.0
        col = []
        nl = linhas if linha_sup else linhas
        for j in range(nl + (1 if linha_sup else 0)):
            f = (j / nl) ** gama
            th = lo + (hi - lo) * f
            hh = h(ph % 360, th, f)
            if ruido is not None and 0 < j:
                hh += ruido()
            p = cab.ponto(ph, th, hh)
            p = corpo.empurrar(p, margem)
            col.append((M.v(p), ph, f))
        grade.append(col)
    if fechar:
        for ci, col in enumerate(grade):
            ph = phis[ci]
            th0 = linha_inf(ph % 360) - (serrilha if ci % 2 else 0.0)
            p = corpo.empurrar(cab.ponto(ph, th0 + 1.0, 0.0025), 0.0025)
            col.insert(0, (M.v(p), ph, -0.05))
    polo = None
    if not linha_sup:
        p = cab.ponto(0, 90, h(0, 90, 1.0))
        polo = M.v(p)
    ref = cab.C
    k = 1.0 / rep * DEG * raio_u
    rng_cols = range(len(grade) if fechado else len(grade) - 1)
    for ci in rng_cols:
        c0, c1 = grade[ci], grade[(ci + 1) % len(grade)]
        ph0 = phis[ci]; ph1 = phis[ci + 1] if ci + 1 < len(phis) else 360.0
        u0, u1 = ph0 * k, ph1 * k
        for j in range(len(c0) - 1):
            a, b = c0[j], c0[j + 1]; c, d = c1[j + 1], c1[j]
            uv = lambda u, f: (u, f)  # v Blender = f (topo = 1 = raiz) -> glTF v = 1 - f
            M.quad(a[0], b[0], c[0], d[0], uv(u0, a[2]), uv(u0, b[2]), uv(u1, c[2]), uv(u1, d[2]), ref, tag)
        if polo is not None:
            a, b = c0[-1], c1[-1]
            M.tri(a[0], b[0], polo, (u0, a[2]), (u1, b[2]), ((u0 + u1) / 2, 1.0), ref, tag)
    return grade


# ---------------------------------------------------------------- caminho de mecha
def _eixo_up(p, C):
    """Vetor 'para fora': radial da cabeça em cima, horizontal a partir do eixo do tronco embaixo."""
    rad = unit(p - C)
    hz = np.array([p[0], p[1] - 0.03, 0.0])
    hz = unit(hz) if np.linalg.norm(hz) > 1e-6 else np.array([0, 1.0, 0])
    w = min(1.0, max(0.0, (p[2] - 1.40) / 0.08))
    return unit(rad * w + hz * (1 - w))


def trilha(cab, corpo, comp, alvo, phi=None, th=None, p0=None, v0=None, h=0.008, h_fim=None, n=4, lift=0.0,
           grav=0.0, nz_solta=-0.3, margem=0.005, fino=40, inercia=0.5, solto=False, rigidez=0.0):
    """Caminho de uma mecha. Começa em (phi, th) sobre a pele à altura h, ou em p0 (já solta, direção v0).
    alvo: vetor ou função (p, s) -> vetor. Enquanto aderida, anda no plano tangente (a altura vai de h a h_fim);
    solta quando a normal aponta para baixo (nz < nz_solta) e o alvo desce. lift: subida para fora (espetado).
    rigidez: fração do comprimento em que a gravidade ainda não age (topete). Devolve (pontos n+1, ups n+1)."""
    C = cab.C
    h_fim = h if h_fim is None else h_fim
    if p0 is None:
        p = cab.ponto(phi, th, h)
    else:
        p = np.array(p0, float); solto = True
    ds = comp / fino
    pts = [p.copy()]
    v = None if v0 is None else unit(np.array(v0, float))
    for k in range(fino):
        s = (k + 0.5) / fino
        ph, t, r = angulos(p - C)
        a = alvo(p, s) if callable(alvo) else np.array(alvo, float)
        g = grav * max(0.0, s - rigidez) / max(1e-6, 1 - rigidez)
        a = unit(unit(a) + np.array([0, 0, -1.0]) * g)
        if not solto:
            nrm = cab.normal(ph, t) if t > cab.th_min + 2 else unit(p - C)
            tan = a - np.dot(a, nrm) * nrm
            if np.linalg.norm(tan) < 1e-6:
                tan = np.array([0, 0, -1.0]) - nrm[2] * nrm
            d = unit(unit(tan) + nrm * lift)
            if nrm[2] < nz_solta and a[2] < 0 and lift == 0:
                solto = True
        else:
            d = a
        v = d if v is None else unit(v * inercia + d * (1 - inercia))
        p = p + v * ds
        ph, t, r = angulos(p - C)
        if t >= cab.th_min:
            rmin = cab.R(ph, t) + h + (h_fim - h) * s
            if (not solto and lift == 0) or r < rmin:  # aderida: cola na altura; solta/espetada: só não entra
                p = C + direcao(ph, t) * rmin
        p = corpo.empurrar(p, margem)
        pts.append(p.copy())
    pts = np.array(pts)
    # reamostra por comprimento de arco
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    acc = np.concatenate([[0], np.cumsum(seg)])
    alvo_s = np.linspace(0, acc[-1], n + 1)
    out = np.array([[np.interp(x, acc, pts[:, c]) for c in range(3)] for x in alvo_s])
    ups = np.array([_eixo_up(q, C) for q in out])
    return out, ups


# ---------------------------------------------------------------- mecha facetada
def mecha(M, pts, ups, larg, esp, fechada=False, rep=0.5, u0=0.0, tag=None, perfil=None, onda=None, torcao=None,
          ponta='aguda', lados=None, esp_baixo=0.5, trancada=0, larg_raiz=None, corpo=None, margem=0.0):
    """Mecha ao longo de pts. Seção aberta (L, topo, R: assenta sobre a calota) ou fechada (losango ou triângulo).
    perfil(s) -> fator de largura (padrão: afina até a ponta). onda=(amp_m, ciclos, fase): ondulação lateral.
    torcao(s) -> graus de giro da seção. trancada=k: k gomos de trança (largura alterna e a seção gira).
    ponta: 'aguda' (converge num ponto) ou 'reta' (corte reto, fecha com tampa)."""
    n = len(pts) - 1
    s_arr = np.linspace(0, 1, n + 1)
    if perfil is None:
        perfil = (lambda s: (1 - s ** 1.8) ** 0.7) if ponta == 'aguda' else (lambda s: 1.0 - 0.15 * s)
    C_list, U, B = [], [], []
    for k in range(n + 1):
        t = unit(pts[min(k + 1, n)] - pts[max(k - 1, 0)])
        u = ups[k] - np.dot(ups[k], t) * t
        if np.linalg.norm(u) < 0.25:  # mecha apontando para fora (espetada): usa um eixo lateral estável
            ref = np.array([0, -1.0, 0]) if abs(t[1]) < 0.9 else np.array([1.0, 0, 0])
            u = ref - np.dot(ref, t) * t
        u = unit(u)
        b = unit(np.cross(t, u))
        ang = 0.0
        if torcao:
            ang += torcao(s_arr[k])
        if trancada:
            ang += 28.0 * (1 if k % 2 else -1)
        if ang:
            a = ang * DEG
            u, b = unit(u * math.cos(a) + b * math.sin(a)), unit(b * math.cos(a) - u * math.sin(a))
        c = pts[k].copy()
        if onda:
            amp, ciclos, fase = onda
            c = c + b * amp * math.sin(2 * math.pi * ciclos * s_arr[k] + fase) * min(1.0, s_arr[k] * 3)
        if trancada:
            c = c + b * larg * 0.18 * (1 if k % 2 else -1) * (0 < k < n)
        C_list.append(c); U.append(u); B.append(b)
    secoes = []
    lados = lados or (4 if fechada else 3)
    for k in range(n + 1):
        s = s_arr[k]
        f = perfil(s)
        if trancada:
            f *= 1.0 if k % 2 else 0.72
        if larg_raiz is not None and s < 0.34:
            f *= larg_raiz + (1 - larg_raiz) * s / 0.34
        w, e = larg * f, esp * f
        c, u, b = C_list[k], U[k], B[k]
        if ponta == 'aguda' and k == n:
            secoes.append([c]); continue
        if not fechada:
            pts_s = [c - b * w / 2, c + u * e, c + b * w / 2]
        elif lados == 3:
            pts_s = [c - b * w / 2 - u * e * 0.3, c + u * e, c + b * w / 2 - u * e * 0.3]
        else:
            pts_s = [c - b * w / 2, c + u * e, c + b * w / 2, c - u * e * esp_baixo]
        if corpo is not None and margem > 0:
            pts_s = [corpo.empurrar(q, margem) for q in pts_s]
        secoes.append(pts_s)
    ids = [[M.v(q) for q in sec] for sec in secoes]
    W = larg / rep
    m = len(ids[0])
    us = [u0 + W * i / 2 for i in range(m + 1)]  # bordas consecutivas; a última fecha a volta (fechada)
    for k in range(n):
        ref = (C_list[k] + C_list[k + 1]) / 2
        a, b = ids[k], ids[k + 1]
        v0, v1 = 1 - s_arr[k], 1 - s_arr[k + 1]  # v Blender = 1 - s (glTF v = s: raiz 0, ponta 1)
        npar = m if fechada else m - 1
        for i in range(npar):
            j = (i + 1) % m
            if len(b) == 1:
                M.tri(a[i], a[j], b[0], (us[i], v0), (us[i + 1], v0), ((us[i] + us[i + 1]) / 2, v1), ref, tag)
            else:
                M.quad(a[i], a[j], b[j], b[i], (us[i], v0), (us[i + 1], v0), (us[i + 1], v1), (us[i], v1), ref, tag)
    if ponta == 'reta':
        last = ids[-1]
        ref = C_list[-2]
        for i in range(1, len(last) - 1):
            M.tri(last[0], last[i], last[i + 1], (us[0], 0.0), (us[i], 0.0), (us[i + 1], 0.0), ref, tag)
    return C_list


def inflar(M, corpo, hmin=0.002, iters=6, alcance=0.03):
    """Garante folga mínima das FACES (não só dos vértices): amostra centroide e meios de aresta de cada triângulo;
    onde a amostra fica a menos de hmin da pele (e a menos de 'alcance' dentro dela), empurra os 3 vértices pela
    normal da pele. Necessário porque as faces grandes de uma calota baixa 'cortam' a cabeça facetada."""
    V = np.array(M.V)
    T = np.array(M.T)
    bc = np.array([[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1]])
    for _ in range(iters):
        push = np.zeros_like(V)
        mx = np.zeros(len(V))
        for t in T:
            P3 = V[t]
            for w in bc:
                q = w @ P3
                s, loc, nrm = corpo.sd(q)
                if -alcance < s < hmin:
                    d = hmin - s
                    for k, vi in enumerate(t):
                        if w[k] > 0 and d > mx[vi]:
                            mx[vi] = d; push[vi] = nrm * d * 1.15
        if not mx.any():
            break
        V = V + push
    M.V = [tuple(v) for v in V]
    return float(mx.max())


def coque(M, centro, raios, eixo=(0, 0, 1), n_lon=8, n_lat=4, torcao=0.14, rep=0.5, tag=None, frente=(0, -1, 0)):
    """Coque elipsoidal fechado com gomos em espiral (cabelo enrolado). raios = (rx, ry, rz) no referencial do eixo."""
    c = np.array(centro, float)
    z = unit(np.array(eixo, float))
    x = unit(np.cross(np.array(frente, float), z)) if abs(np.dot(frente, z)) < 0.99 else np.array([1.0, 0, 0])
    y = np.cross(z, x)
    rx, ry, rz = raios
    aneis = []
    for j in range(1, n_lat + 1):
        lat = -90 + 180 * j / (n_lat + 1)
        anel = []
        for i in range(n_lon):
            lon = 360 * i / n_lon + lat * 0.9
            bump = 1 + torcao * math.cos((lon * 2 + lat * 3) * DEG)
            cl, sl = math.cos(lat * DEG), math.sin(lat * DEG)
            p = c + (x * rx * cl * math.cos(lon * DEG) + y * ry * cl * math.sin(lon * DEG)) * bump + z * rz * sl
            anel.append(M.v(p))
        aneis.append(anel)
    sul, norte = M.v(c - z * rz), M.v(c + z * rz * 1.02)
    k = 2 * math.pi * max(rx, ry) / rep
    for j in range(n_lat - 1):
        a, b = aneis[j], aneis[j + 1]
        for i in range(n_lon):
            i2 = (i + 1) % n_lon
            ua, ub = k * i / n_lon, k * (i + 1) / n_lon
            M.quad(a[i], a[i2], b[i2], b[i], (ua, j / n_lat), (ub, j / n_lat), (ub, (j + 1) / n_lat), (ua, (j + 1) / n_lat), c, tag)
    for i in range(n_lon):
        i2 = (i + 1) % n_lon
        ua, ub = k * i / n_lon, k * (i + 1) / n_lon
        M.tri(aneis[0][i], aneis[0][i2], sul, (ua, 0.1), (ub, 0.1), ((ua + ub) / 2, 0.0), c, tag)
        M.tri(aneis[-1][i], aneis[-1][i2], norte, (ua, 0.9), (ub, 0.9), ((ua + ub) / 2, 1.0), c, tag)


def anel(M, centro, eixo, raio, altura, lados=6, rep=0.5, tag=None):
    """Prendedor (amarra) cilíndrico aberto nas pontas: 2 x lados triângulos."""
    c = np.array(centro, float); z = unit(np.array(eixo, float))
    x = unit(np.cross(z, [0.31, 0.53, 0.79])); y = np.cross(z, x)
    a = [M.v(c + (x * math.cos(2 * math.pi * i / lados) + y * math.sin(2 * math.pi * i / lados)) * raio - z * altura / 2) for i in range(lados)]
    b = [M.v(c + (x * math.cos(2 * math.pi * i / lados) + y * math.sin(2 * math.pi * i / lados)) * raio + z * altura / 2) for i in range(lados)]
    for i in range(lados):
        j = (i + 1) % lados
        M.quad(a[i], a[j], b[j], b[i], (i / lados, 0.95), ((i + 1) / lados, 0.95), ((i + 1) / lados, 1.0), (i / lados, 1.0), c, tag)


def interp_periodico(pontos):
    """pontos: {phi: valor}; interpolação linear periódica em phi (graus)."""
    ks = sorted(pontos)
    xs = np.array(ks + [ks[0] + 360.0]); ys = np.array([pontos[k] for k in ks] + [pontos[ks[0]]])

    def f(phi):
        p = phi % 360.0
        if p < xs[0]:
            p += 360.0
        return float(np.interp(p, xs, ys))
    return f
