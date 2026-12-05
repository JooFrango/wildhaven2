"""F4 / agentes 06A-06C: 40 peças de roupa (10 camisas, 10 calças, 10 pares de botas, 10 pares de luvas).
Cada peça nasce da superfície da Base Paramétrica (casca nas regiões, cortes em planos), recebe folga de camada
e caimento próprios, dobras, bainhas com espessura e detalhes (golas, punhos, faixas, remendos, bolsos, cravos,
pelagem). Depois: decimação simétrica até o alvo, UV em metros, pesos suavizados e morphs de corpo transferidos,
canal de cor por material, LOD1, regiões ocultas medidas (não declaradas) e exportação.
Uso: blender -b --factory-startup -P roupas_gerar.py -- [id ...]   (sem ids = todas)"""
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector
import wh
import roupas_lib as L

SO = set(wh.args())
C = L.Corpo()
OUT = os.path.join(wh.LAB, 'roupas')

BRACO = ['ombro_*', 'braco_alto_*', 'braco_baixo_*', 'antebraco_alto_*', 'antebraco_baixo_*', 'mao_*']
TORSO = ['peito', 'abdomen', 'costas_alta', 'costas_baixa', 'pelve', 'pescoco']
PERNA = ['pelve', 'coxa_alta_*', 'coxa_baixa_*', 'canela_alta_*', 'canela_baixa_*', 'pe_*']
PE = ['canela_alta_*', 'canela_baixa_*', 'pe_*']
MAO = ['antebraco_alto_*', 'antebraco_baixo_*', 'mao_*']
LADOS = (('Left', 1), ('Right', -1))


def suave(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


# ---------- folgas (caimento) ----------
def folga_camisa(base, sobre_calca=0.014, larga=0.0, punho=0.009):
    # mais folga embaixo (cai sobre a cintura da calça) e, nas largas, no tronco e nas mangas;
    # punho: a manga longa abre no pulso para a luva curta caber por baixo (F10)
    return lambda p, n: (base + sobre_calca * (1 - suave(1.04, 1.12, p[2])) + larga * (0.5 + 0.5 * suave(0.3, 0.6, abs(p[0])))
                         + punho * suave(0.58, 0.63, abs(p[0])))


def folga_calca(base, larga=0.0, bombacha=0.0):
    def f(p, n):
        lado = 0.45 + 0.55 * max(0.0, n[0] * math.copysign(1, p[0]) + 0.3 - abs(n[1]) * 0.2)  # menos folga na parte interna
        z = p[2]
        g = base + larga * lado * suave(0.25, 0.75, z) * (1 - suave(0.74, 0.84, z))  # justa no quadril, sob a barra da camisa (F10)
        if bombacha:
            g += bombacha * lado * math.sin(math.pi * min(max((z - 0.16) / (0.88 - 0.16), 0), 1))
        g += 0.004 * suave(0.84, 0.92, z)  # F10 r2: cós afastado (abdômen/lombar dobram em walk/run)
        if not bombacha:  # embaixo de botas (camada 2 a 13 mm, dobras de até 5 mm); sobe suave até o joelho (F10 r2)
            g = min(g, 0.006) + max(g - 0.006, 0.0) * suave(0.48, 0.62, z)
        return g
    return f


def folga_bota(base):
    return lambda p, n: base + 0.004 * suave(0.10, 0.0, p[2])


def folga_luva(base, punho=0.0, x_fim=0.70):
    # punho > 0: o punho passa por cima da manga até x_fim (fim da manga longa); senão a luva fica sob a manga
    return lambda p, n: base + punho * (1 - suave(x_fim, x_fim + 0.03, abs(p[0])))


# ---------- detalhes reutilizados ----------
def saia(bm, ate, cresc=0.10, folga=0.046, passos=None, mat=None):  # folga > calça mais larga (bombacha ~4 cm, F10)
    """Prolonga a barra do tronco para baixo como saia (túnicas e gibões)."""
    alt = 0.865 - ate
    passos = passos or max(1, round(alt / 0.06))
    L.estender(bm, C, lambda c: abs(c[0]) < 0.12 and c[2] < 1.0, (0, 0, -1), passos, alt / passos, cresc=cresc,
               folga=folga, eixo_c=lambda c: (0.0, 0.012, c[2]), mat=mat)


def manga_aberta(bm, x_min, passos=2, dl=0.025, cresc=0.35, folga=0.010):
    for s in (1, -1):
        L.estender(bm, C, lambda c, s=s: s * c[0] > x_min, (s, 0, -0.12), passos, dl, cresc=cresc, folga=folga, alcance=0.14)


def gola(bm, alt=0.02, cresc=0.10, mat=None):
    L.estender(bm, C, lambda c: c[2] > 1.36 and abs(c[0]) < 0.05, (0, 0.15, 1), 1, alt, cresc=cresc, folga=0.010,
               alcance=0.2, mat=mat)


def punhos(bm, x_ini, x_fim, extra=0.004, folga=0.008, mat=1):
    for lado, s in LADOS:
        a, b = C.J[lado + 'Arm'], C.J[lado + 'Hand']
        L.anel(bm, C, a, b, (x_ini - abs(a[0])) / abs(b[0] - a[0]), (x_fim - abs(a[0])) / abs(b[0] - a[0]),
               extra=extra, folga=folga, mat=mat)


def faixas_canela(bm, zs, larg=0.035, extra=0.003, folga=0.010, mat=1):
    for lado, s in LADOS:
        a, b = C.J[lado + 'Leg'], C.J[lado + 'Foot']
        for z in zs:
            s0 = (a[2] - z) / (a[2] - b[2])
            L.anel(bm, C, a, b, s0 - larg / 2 / (a[2] - b[2]), s0 + larg / 2 / (a[2] - b[2]), extra=extra, folga=folga,
                   mat=mat, segs=10)


def cintura(bm, z, larg=0.035, folga=0.014, mat=1, segs=18):
    L.anel(bm, C, (0, 0.012, z + larg / 2), (0, 0.012, z - larg / 2), 0, 1, folga=folga, mat=mat, segs=segs, alcance=0.4)


def bainhas(bm, esp=0.004, mat=0, filtro=None):
    L.bainha(bm, C, esp=esp, mat=mat, filtro=filtro)


def remendos_espelhados(bm, pontos, raio, esp=0.003, mat=1):
    for p in pontos:
        for s in (1, -1):
            L.remendo(bm, C, (p[0] * s, p[1], p[2]), raio, esp=esp, mat=mat)


def sup(x, z, frente=True):
    return L.ponto_sup(C, x, z, frente)


def cordao(bm, pontos, mat=2, larg=0.004):
    """Cordão/laço: pequenas caixas presas na frente da peça."""
    for p in pontos:
        L.caixa(bm, p, [(1, 0, 0), (0, 1, 0), (0, 0, 1)], (larg * 2.5, larg, larg), mat=mat)


def laco_frontal(bm, x, zs, folga, mat=2):
    for z in zs:
        for s in (1, -1):
            q = sup(s * x, z); q[1] -= folga + 0.004
            cordao(bm, [q], mat=mat)


def pelos(bm, filtro, comp=0.022, mat=1):
    L.pelagem(bm, C, filtro, comp=comp, mat=mat)


MASC_CALCA = lambda p: suave(0.42, 0.52, p[2]) * (1 - suave(0.90, 0.97, p[2]))
MASC_CAMISA = lambda p: 1.0


def sola_chao(bm):
    for v in bm.verts:
        if v.co.z < 0.0:
            v.co.z = 0.0


# ---------- definições (id, categoria, nome, famílias A/B/C, tags, conflitos, construtor) ----------
PECAS = []


def peca(id_, cat, nome, familias, tags, conflitos=(), alvo=None, sexo='u'):
    def reg(fn):
        PECAS.append(dict(id=id_, cat=cat, nome=nome, familias=familias, tags=list(tags), conflitos=list(conflitos),
                          alvo=alvo, sexo=sexo, fn=fn))
        return fn
    return reg


GOLA_REDONDA = ('z', 'max', 1.425)


# ===== camisas (camada 1) =====
@peca('cam_tunica_linho_v01', 'camisa', 'Túnica de linho', ['linho', 'costura'], ['manga:longa', 'barra:quadril', 'gola:redonda'])
def _(bm=None):
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('ax', 'max', 0.69)])
    L.afastar(C, bm, folga_camisa(0.006, larga=0.002)); L.dobras(bm, C, 0.002)
    saia(bm, 0.70, cresc=0.12)
    bainhas(bm, mat=1)
    return bm


@peca('cam_manga_longa_la_v01', 'camisa', 'Manga longa de lã', ['la', 'tear'], ['manga:longa', 'barra:cintura', 'gola:redonda'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('ax', 'max', 0.69)])
    L.afastar(C, bm, folga_camisa(0.007)); L.dobras(bm, C, 0.0025, escala=0.07)
    bainhas(bm)
    punhos(bm, 0.64, 0.69, extra=0.003, folga=0.007)
    cintura(bm, 0.885, larg=0.04, folga=0.014)
    gola(bm, 0.018, 0.0, mat=1)
    return bm


@peca('cam_bata_cordao_v01', 'camisa', 'Bata com cordão', ['algodao_grosso', 'costura', 'canhamo'], ['manga:longa', 'manga:larga', 'barra:quadril', 'gola:aberta'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('v', (1.30, 1.6), -0.02), ('ax', 'max', 0.60)])
    L.afastar(C, bm, folga_camisa(0.008, larga=0.006)); L.dobras(bm, C, 0.004, escala=0.08, semente=1.3)
    manga_aberta(bm, 0.55, passos=2, dl=0.03, cresc=0.45)
    saia(bm, 0.78, cresc=0.15)
    bainhas(bm, mat=1)
    laco_frontal(bm, 0.018, [1.31, 1.34, 1.37], 0.010, mat=2)
    cordao(bm, [sup(0.02, 1.29) - [0, 0.014, 0], sup(-0.02, 1.27) - [0, 0.014, 0]], mat=2, larg=0.005)
    return bm


@peca('cam_regata_couro_v01', 'camisa', 'Regata de couro', ['couro_curtido', 'costura', 'metal_fosco'], ['manga:sem', 'barra:cintura', 'gola:redonda'])
def _():
    bm = L.casca(C, TORSO + ['ombro_*'], [('z', 'min', 0.865), ('z', 'max', 1.415), ('ax', 'max', 0.205)])
    L.afastar(C, bm, folga_camisa(0.007)); L.dobras(bm, C, 0.0015)
    bainhas(bm, esp=0.005, mat=1)
    laco_frontal(bm, 0.03, [1.0, 1.08, 1.16, 1.24], 0.009, mat=2)
    return bm


@peca('cam_gibao_leve_v01', 'camisa', 'Gibão leve', ['acolchoado', 'linho', 'couro_curtido'], ['manga:longa', 'barra:quadril', 'gola:alta', 'volume:acolchoado'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('ax', 'max', 0.69)])
    L.afastar(C, bm, folga_camisa(0.011, larga=0.003)); L.dobras(bm, C, 0.004, escala=0.035, semente=2.1)
    saia(bm, 0.76, cresc=0.10, folga=0.050)
    gola(bm, 0.025, 0.05, mat=1)
    bainhas(bm, esp=0.006, mat=1)
    laco_frontal(bm, 0.012, [0.95, 1.05, 1.15, 1.25, 1.35], 0.016, mat=2)
    return bm


@peca('cam_couro_laco_v01', 'camisa', 'Camisa de couro com laço', ['couro_escuro', 'costura', 'canhamo'], ['manga:longa', 'barra:cintura', 'gola:aberta'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('v', (1.22, 2.2), -0.02), ('ax', 'max', 0.69)])
    L.afastar(C, bm, folga_camisa(0.007)); L.dobras(bm, C, 0.002, semente=0.7, mascara=lambda p: 1 - suave(0.55, 0.60, abs(p[0])))
    bainhas(bm, esp=0.005, mat=1)
    punhos(bm, 0.64, 0.69, extra=0.003, folga=0.007, mat=1)  # F10: como a manga longa de lã; dobras no pulso cruzavam todas as luvas
    for i, z in enumerate((1.25, 1.29, 1.33, 1.37)):
        q = sup(0.0, z); q[1] -= 0.009  # F10 (F8): mais rente ao decote, lia como solto a 12 mm
        L.caixa(bm, q, [(1, 0, 0), (0, 1, 0), (0, 0, 1)], (0.028 + 0.012 * i, 0.003, 0.003), mat=2)
    return bm


@peca('cam_pelagem_curta_v01', 'camisa', 'Camisa de pelagem curta', ['pelagem_curta', 'couro_cru'], ['manga:curta', 'barra:quadril', 'gola:redonda', 'volume:pelagem'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('ax', 'max', 0.36)])
    L.afastar(C, bm, folga_camisa(0.010, larga=0.002)); L.dobras(bm, C, 0.004, escala=0.05, semente=3.3)
    saia(bm, 0.80, cresc=0.08, folga=0.048)
    bainhas(bm, mat=1)
    pelos(bm, lambda c: True, comp=0.024, mat=0)
    return bm


@peca('cam_tunica_longa_v01', 'camisa', 'Túnica longa', ['la', 'couro_curtido', 'faixas_borda'], ['manga:longa', 'barra:joelho', 'gola:redonda'], conflitos=['bota:montaria'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('ax', 'max', 0.69)])
    L.afastar(C, bm, folga_camisa(0.007, sobre_calca=0.020, larga=0.002)); L.dobras(bm, C, 0.0025)
    saia(bm, 0.50, cresc=0.16)
    bainhas(bm, mat=2)
    cintura(bm, 0.95, larg=0.04, folga=0.028, mat=1)  # F10: túnica e cinto por fora do cós de todas as calças
    return bm


@peca('cam_mangas_enroladas_v01', 'camisa', 'Camisa de mangas enroladas', ['algodao_grosso', 'costura'], ['manga:enrolada', 'barra:cintura', 'gola:aberta'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('v', (1.30, 1.4), -0.02), ('ax', 'max', 0.465)])
    L.afastar(C, bm, folga_camisa(0.008, larga=0.003)); L.dobras(bm, C, 0.003, semente=4.4)
    bainhas(bm)
    punhos(bm, 0.425, 0.465, extra=0.009, folga=0.010, mat=0)
    gola(bm, 0.02, 0.25, mat=1)
    return bm


@peca('cam_canhamo_v01', 'camisa', 'Camisa de cânhamo', ['canhamo', 'remendo'], ['manga:tres-quartos', 'barra:quadril', 'gola:redonda'])
def _():
    bm = L.casca(C, TORSO + BRACO, [('z', 'min', 0.865), GOLA_REDONDA, ('ax', 'max', 0.53)])
    L.afastar(C, bm, folga_camisa(0.008, larga=0.004)); L.dobras(bm, C, 0.0035, escala=0.07, semente=5.5)
    saia(bm, 0.81, cresc=0.10)
    bainhas(bm)
    L.remendo(bm, C, (0.17, 0.0, 1.33), 0.05, esp=0.003, mat=1)
    L.remendo(bm, C, (-0.06, -0.12, 1.02), 0.04, esp=0.003, mat=1)
    return bm


# ===== calças (camada 1) =====
PERNA_CAL = PERNA  # F10 r2: cós horizontal (pelve + abdômen + lombar, corte em 1,02) testado e revertido: camisa x calça 9 -> 33 pares no corpo pesado
CALCA_CORTES = [('z', 'max', 1.035), ('z', 'min', 0.085), ('p', (0, -0.05, 0.17), (0, -0.7071, -0.7071))]


@peca('cal_linho_larga_v01', 'calca', 'Calça larga de linho', ['linho', 'costura'], ['perna:longa', 'volume:largo'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.006, larga=0.045)); L.dobras(bm, C, 0.004, escala=0.07, mascara=MASC_CALCA)  # F10 (agente 10, B2): larga de verdade
    bainhas(bm, mat=1)
    return bm


@peca('cal_couro_justa_v01', 'calca', 'Calça justa de couro', ['couro_escuro', 'costura', 'canhamo'], ['perna:longa', 'volume:justo'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.004)); L.dobras(bm, C, 0.0012, mascara=MASC_CALCA)
    bainhas(bm, esp=0.005, mat=1)
    remendos_espelhados(bm, [(0.13, -0.07, 0.49)], 0.045, mat=1)  # joelheiras
    laco_frontal(bm, 0.012, [0.86, 0.90, 0.94], 0.004, mat=2)  # F10: laço rente, sob a barra das camisas
    return bm


@peca('cal_bombacha_v01', 'calca', 'Bombacha', ['algodao_grosso', 'faixas_borda'], ['perna:longa', 'volume:bombacha', 'barra:presa'], conflitos=['cano:alto', 'cano:medio'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.005, bombacha=0.055)); L.dobras(bm, C, 0.004, escala=0.06, semente=1.7, mascara=MASC_CALCA)
    bainhas(bm, mat=1)
    faixas_canela(bm, [0.12], larg=0.045, extra=0.002, folga=0.007, mat=1)
    return bm


@peca('cal_remendos_v01', 'calca', 'Calça com remendos', ['canhamo', 'remendo', 'costura'], ['perna:longa', 'volume:medio', 'desgaste:alto'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.006, larga=0.006)); L.dobras(bm, C, 0.003, semente=2.9, mascara=MASC_CALCA)
    bainhas(bm)
    L.remendo(bm, C, (0.13, -0.07, 0.50), 0.05, mat=1)
    L.remendo(bm, C, (-0.15, -0.06, 0.66), 0.04, mat=1)
    L.remendo(bm, C, (0.09, 0.12, 0.82), 0.05, mat=1)
    L.remendo(bm, C, (-0.16, 0.06, 0.30), 0.035, mat=2)
    return bm


@peca('cal_la_grossa_v01', 'calca', 'Calça de lã grossa', ['la', 'tear'], ['perna:longa', 'volume:medio'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.008, larga=0.024)); L.dobras(bm, C, 0.0035, escala=0.05, semente=3.1, mascara=MASC_CALCA)
    bainhas(bm, esp=0.006, mat=1)
    return bm


@peca('cal_curta_expedicao_v01', 'calca', 'Calça curta de expedição', ['algodao_grosso', 'couro_curtido'], ['perna:curta', 'volume:medio'])
def _():
    bm = L.casca(C, PERNA_CAL, [('z', 'max', 1.035), ('z', 'min', 0.42)])
    L.afastar(C, bm, folga_calca(0.011, larga=0.010)); L.dobras(bm, C, 0.003, semente=0.4, mascara=MASC_CALCA)
    bainhas(bm)
    faixas_canela(bm, [0.44], larg=0.035, extra=0.006, folga=0.012, mat=0)  # barra dobrada
    for s in (1, -1):  # bolsos laterais
        L.remendo(bm, C, (s * 0.205, 0.0, 0.66), 0.045, esp=0.005, mat=1)
    return bm


@peca('cal_perneiras_v01', 'calca', 'Calça com perneiras enroladas', ['linho', 'faixas_borda'], ['perna:longa', 'volume:justo', 'barra:enrolada'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.006, larga=0.004)); L.dobras(bm, C, 0.0025, semente=6.2, mascara=MASC_CALCA)
    bainhas(bm)
    faixas_canela(bm, [0.14, 0.19, 0.24, 0.29, 0.34, 0.39], larg=0.04, extra=0.002, folga=0.009, mat=1)
    return bm


@peca('cal_pele_v01', 'calca', 'Calça de pele', ['pelagem_longa', 'couro_cru'], ['perna:longa', 'volume:pelagem'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.008, larga=0.006)); L.dobras(bm, C, 0.004, escala=0.045, semente=7.7, mascara=MASC_CALCA)
    bainhas(bm, mat=1)
    pelos(bm, lambda c: c[2] < 0.3, comp=0.022, mat=0)
    return bm


@peca('cal_trabalho_bolsos_v01', 'calca', 'Calça de trabalho com bolsos', ['algodao_grosso', 'couro_curtido', 'metal_fosco'], ['perna:longa', 'volume:medio'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.007, larga=0.005)); L.dobras(bm, C, 0.0025, semente=8.1, mascara=MASC_CALCA)
    bainhas(bm, esp=0.005)
    for s in (1, -1):
        L.remendo(bm, C, (s * 0.205, -0.01, 0.62), 0.07, esp=0.008, mat=0)   # bolso cargo (F10: maior)
        L.remendo(bm, C, (s * 0.13, -0.075, 0.48), 0.04, esp=0.004, mat=1)   # reforço do joelho
        q = L.ponto_sup(C, 0, 0.64, y=-0.01, lado=s); q[0] += s * 0.016
        L.caixa(bm, q, [(0, 1, 0), (1, 0, 0), (0, 0, 1)], (0.008, 0.003, 0.006), mat=2)
    return bm


@peca('cal_canhamo_reforcada_v01', 'calca', 'Calça de cânhamo reforçada', ['canhamo', 'couro_rustico'], ['perna:longa', 'volume:medio'])
def _():
    bm = L.casca(C, PERNA_CAL, CALCA_CORTES)
    L.afastar(C, bm, folga_calca(0.007, larga=0.004)); L.dobras(bm, C, 0.003, semente=9.2, mascara=MASC_CALCA)
    bainhas(bm, mat=1)
    remendos_espelhados(bm, [(0.13, -0.07, 0.49), (0.10, 0.11, 0.86)], 0.055, esp=0.004, mat=1)
    return bm


# ===== botas (camada 2), pares =====
def cano(topo):
    return L.casca(C, PE, [('z', 'max', topo)])


@peca('bot_couro_alta_v01', 'botas', 'Bota alta de couro', ['couro_curtido', 'couro_escuro'], ['cano:alto'])
def _():
    bm = cano(0.47)
    L.afastar(C, bm, folga_bota(0.013)); L.dobras(bm, C, 0.002, escala=0.05); sola_chao(bm)
    L.estender(bm, C, lambda c: c[2] > 0.4, (0, 0, 1), 1, 0.025, cresc=0.5, folga=0.016, alcance=0.14, mat=1)
    bainhas(bm, esp=0.005, mat=1)
    return bm


@peca('bot_cano_curto_v01', 'botas', 'Bota de cano curto', ['couro_escuro', 'costura', 'canhamo'], ['cano:baixo'])
def _():
    bm = cano(0.215)
    L.afastar(C, bm, folga_bota(0.012)); sola_chao(bm)
    bainhas(bm, esp=0.005, mat=1)
    for s in (1, -1):
        for z in (0.10, 0.135, 0.17, 0.20):
            q = L.ponto_sup(C, s * 0.17, z); q[1] -= 0.016
            L.caixa(bm, q, [(1, 0, 0), (0, 1, 0), (0, 0, 1)], (0.012, 0.003, 0.003), mat=2)
    return bm


@peca('bot_sandalia_tiras_v01', 'botas', 'Sandália de tiras', ['couro_cru', 'couro_curtido'], ['cano:baixo', 'pe:exposto', 'sob-calca'])
def _():
    bm = L.casca(C, ['pe_*'], [('z', 'max', 0.028)])
    L.afastar(C, bm, lambda p, n: 0.006); sola_chao(bm)
    bainhas(bm, esp=0.008)
    for lado, s in LADOS:
        f = C.J[lado + 'Foot']
        calc = np.array([f[0], 0.11, 0.05]); ponta = np.array([f[0] + s * 0.02, -0.15, 0.03])
        for t in (0.45, 0.70):  # sem tira no tornozelo: ela cruzaria a barra das calças longas
            L.anel(bm, C, calc, ponta, t - 0.03, t + 0.03, folga=0.004, mat=1, segs=10)
    return bm


@peca('bot_mocassim_v01', 'botas', 'Mocassim', ['couro_rustico', 'costura', 'canhamo'], ['cano:baixo', 'sob-calca'])
def _():
    bm = cano(0.11)
    L.afastar(C, bm, lambda p, n: 0.0035 + 0.0015 * suave(0.10, 0.0, p[2]))  # sob a barra da calça (6 mm); F10: era 7 mm no chão; L.dobras(bm, C, 0.002, escala=0.04); sola_chao(bm)
    bainhas(bm, mat=1)
    # F10: sem pelagem no cano (ficava sob a barra das calças e cruzava todas)
    for s in (1, -1):
        L.remendo(bm, C, (s * 0.19, -0.10, 0.07), 0.035, esp=0.003, mat=1)
    return bm


@peca('bot_pele_v01', 'botas', 'Bota de pele', ['pelagem_longa', 'couro_cru'], ['cano:medio', 'volume:pelagem'])
def _():
    bm = cano(0.37)
    L.afastar(C, bm, folga_bota(0.016)); L.dobras(bm, C, 0.004, escala=0.04, semente=1.1); sola_chao(bm)
    bainhas(bm, mat=1)
    pelos(bm, lambda c: c[2] > 0.3, comp=0.03, mat=0)
    faixas_canela(bm, [0.20], larg=0.025, extra=0.004, folga=0.020, mat=1)
    return bm


@peca('bot_perneira_v01', 'botas', 'Bota com perneira', ['couro_curtido', 'linho', 'canhamo'], ['cano:alto', 'barra:enrolada'])
def _():
    bm = cano(0.20)
    L.afastar(C, bm, folga_bota(0.012)); sola_chao(bm)
    bainhas(bm, esp=0.005)
    faixas_canela(bm, [0.23, 0.275, 0.32, 0.365], larg=0.04, extra=0.003, folga=0.018, mat=1)  # F10: abaixo da dobra do joelho (0,43 cruzava as calças)
    return bm


@peca('bot_montaria_v01', 'botas', 'Bota de montaria', ['couro_escuro', 'couro_curtido', 'metal_fosco'], ['cano:alto', 'bota:montaria'])
def _():
    bm = L.casca(C, PE + ['coxa_baixa_*'], [('z', 'max', 0.52), ('p', (0, 0.0, 0.47), (0, 0.6, 0.8))])
    L.afastar(C, bm, folga_bota(0.013)); L.dobras(bm, C, 0.0015); sola_chao(bm)
    bainhas(bm, esp=0.006, mat=1)
    for lado, s in LADOS:
        f = C.J[lado + 'Foot']
        L.caixa(bm, (f[0], 0.12, 0.022), [(1, 0, 0), (0, 1, 0), (0, 0, 1)], (0.03, 0.025, 0.022), mat=1)  # salto
        q = L.ponto_sup(C, 0, 0.30, y=0.04, lado=s); q[0] += s * 0.017
        L.caixa(bm, q, [(0, 1, 0), (1, 0, 0), (0, 0, 1)], (0.012, 0.003, 0.009), mat=2)  # fivela
    return bm


@peca('bot_couro_cru_v01', 'botas', 'Bota de couro cru', ['couro_cru', 'canhamo'], ['cano:medio'])
def _():
    bm = cano(0.33)
    L.afastar(C, bm, folga_bota(0.014)); L.dobras(bm, C, 0.005, escala=0.035, semente=2.2); sola_chao(bm)
    bainhas(bm, esp=0.006)
    faixas_canela(bm, [0.30], larg=0.02, extra=0.002, folga=0.021, mat=1)
    return bm


@peca('bot_deserto_faixa_v01', 'botas', 'Bota do deserto com faixa', ['feltro', 'faixas_borda', 'couro_curtido'], ['cano:medio'])
def _():
    bm = cano(0.36)
    L.afastar(C, bm, folga_bota(0.016)); L.dobras(bm, C, 0.004, escala=0.06, semente=3.6); sola_chao(bm)
    L.estender(bm, C, lambda c: c[2] > 0.3, (0, 0, 1), 1, 0.02, cresc=0.6, folga=0.02, alcance=0.14)
    bainhas(bm, mat=2)
    faixas_canela(bm, [0.17, 0.24], larg=0.03, extra=0.003, folga=0.020, mat=1)
    return bm


@peca('bot_cravos_v01', 'botas', 'Bota com cravos', ['couro_escuro', 'couro_curtido', 'metal_fosco'], ['cano:medio', 'detalhe:cravos'])
def _():
    bm = cano(0.30)
    L.afastar(C, bm, folga_bota(0.013)); L.dobras(bm, C, 0.0015); sola_chao(bm)
    bainhas(bm, esp=0.006, mat=1)
    for lado, s in LADOS:
        f = C.J[lado + 'Foot']
        pts = [(f[0] + s * 0.065 * math.cos(a), f[1] - 0.06 + 0.11 * math.sin(a), 0.03) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]
        L.cravos(bm, C, pts, alt=0.016, raio=0.008, mat=2)  # F10: legível na câmera de jogo
        L.cravos(bm, C, [(f[0] + s * 0.06, f[1] + 0.03, 0.26), (f[0] + s * 0.055, f[1] - 0.02, 0.20)], alt=0.01, mat=2)
    return bm


# ===== luvas (camada 1, punho por cima da manga), pares =====
MASC_LUVA = lambda p: suave(0.70, 0.73, abs(p[0]))  # sem dobras sob a manga


def luva(x_punho, x_dedos=None, base=0.003, punho=0.0):
    cortes = [('ax', 'min', x_punho)] + ([('ax', 'max', x_dedos)] if x_dedos else [])
    bm = L.casca(C, MAO, cortes)
    L.afastar(C, bm, folga_luva(base, punho))
    return bm


@peca('luv_couro_curta_v01', 'luvas', 'Luva curta de couro', ['couro_curtido', 'costura'], ['punho:curto', 'dedos:cobertos'])
def _():
    bm = luva(0.625); L.dobras(bm, C, 0.0012, escala=0.03, mascara=MASC_LUVA)
    bainhas(bm, mat=1)
    return bm


@peca('luv_sem_dedos_v01', 'luvas', 'Luva sem dedos', ['couro_escuro', 'costura'], ['punho:curto', 'dedos:expostos'])
def _():
    bm = luva(0.625, x_dedos=0.765)
    bainhas(bm, mat=1)
    return bm


@peca('luv_arqueiro_v01', 'luvas', 'Luva de arqueiro', ['couro_curtido', 'couro_escuro', 'canhamo'], ['punho:longo', 'dedos:expostos', 'bracadeira'], conflitos=['manga:longa', 'manga:larga', 'manga:tres-quartos', 'manga:enrolada'])
def _():
    bm = luva(0.62, x_dedos=0.80)
    bainhas(bm, mat=1)
    punhos(bm, 0.47, 0.60, extra=0.004, folga=0.012, mat=1)
    punhos(bm, 0.50, 0.51, extra=0.006, folga=0.012, mat=2)
    punhos(bm, 0.57, 0.58, extra=0.006, folga=0.012, mat=2)
    return bm


@peca('luv_manopla_couro_v01', 'luvas', 'Manopla de couro', ['couro_escuro', 'couro_curtido'], ['punho:longo', 'dedos:cobertos', 'luva:sobre-manga'], conflitos=['manga:larga', 'volume:acolchoado', 'manga:enrolada'])
def _():
    bm = luva(0.47, base=0.004, punho=0.020)  # punho por cima da manga
    L.dobras(bm, C, 0.0015, escala=0.04)
    for s in (1, -1):
        L.estender(bm, C, lambda c, s=s: s * c[0] > 0 and abs(c[0]) < 0.5, (-s, 0, 0.05), 1, 0.03, cresc=0.5, folga=0.016, alcance=0.14, mat=1)
    bainhas(bm, esp=0.005, mat=1)
    return bm


@peca('luv_faixas_v01', 'luvas', 'Faixas de mão', ['linho', 'faixas_borda'], ['punho:curto', 'dedos:expostos'])
def _():
    bm = bmesh.new()
    for i, x in enumerate((0.60, 0.635, 0.67, 0.705, 0.74)):
        punhos(bm, x, x + 0.03, extra=0.002, folga=0.003, mat=i % 2)
    return bm


@peca('luv_pele_v01', 'luvas', 'Luva de pele', ['pelagem_longa', 'couro_cru'], ['punho:longo', 'dedos:cobertos', 'volume:pelagem', 'luva:sobre-manga'], conflitos=['manga:larga', 'volume:acolchoado', 'manga:enrolada'])
def _():
    bm = luva(0.60, base=0.004, punho=0.021)  # punho por cima da manga
    L.dobras(bm, C, 0.003, escala=0.03, semente=4.1)
    bainhas(bm, mat=1)
    pelos(bm, lambda c: True, comp=0.02, mat=0)
    return bm


@peca('luv_trabalho_v01', 'luvas', 'Luva de trabalho', ['algodao_grosso', 'couro_curtido'], ['punho:curto', 'dedos:cobertos'])
def _():
    bm = luva(0.615)
    L.dobras(bm, C, 0.002, escala=0.03, semente=5.3, mascara=MASC_LUVA)
    bainhas(bm, esp=0.006, mat=1)
    for s in (1, -1):
        L.remendo(bm, C, (s * 0.72, 0.0, 1.20), 0.04, esp=0.003, mat=1)  # palma reforçada
    return bm


@peca('luv_bracadeira_v01', 'luvas', 'Luva com braçadeira', ['couro_curtido', 'couro_escuro', 'metal_fosco'], ['punho:longo', 'dedos:cobertos', 'bracadeira'], conflitos=['manga:longa', 'manga:larga', 'manga:tres-quartos', 'manga:enrolada'])
def _():
    bm = luva(0.625)
    bainhas(bm, mat=1)
    punhos(bm, 0.46, 0.615, extra=0.005, folga=0.013, mat=1)
    for lado, s in LADOS:
        a, b = C.J[lado + 'ForeArm'], C.J[lado + 'Hand']
        pts = [a + (b - a) * t + np.array([0, -0.045, 0.0]) for t in (0.25, 0.5, 0.75)]
        L.cravos(bm, C, pts, alt=0.008, raio=0.005, mat=2)
    return bm


@peca('luv_punho_dobrado_v01', 'luvas', 'Luva de punho dobrado', ['couro_curtido', 'couro_rustico'], ['punho:largo', 'dedos:cobertos'], conflitos=['manga:longa', 'manga:larga', 'manga:tres-quartos', 'manga:enrolada'])
def _():
    bm = luva(0.60)
    bainhas(bm)
    punhos(bm, 0.565, 0.615, extra=0.010, folga=0.010, mat=1)
    return bm


@peca('luv_mitene_la_v01', 'luvas', 'Mitene de lã', ['la', 'tear'], ['punho:curto', 'dedos:cobertos', 'volume:grosso'])
def _():
    bm = luva(0.61)
    L.dobras(bm, C, 0.003, escala=0.025, semente=6.6, mascara=MASC_LUVA)
    bainhas(bm, mat=1)
    return bm


# ---------- produção ----------
CAMADA = {'camisa': 1, 'calca': 1, 'botas': 2, 'luvas': 1}
# decimar cria cordas que entram no corpo; só acima do teto do orçamento (a casca já tem a resolução do corpo)
ALVO = {'camisa': 690, 'calca': 640, 'botas': 350, 'luvas': 295}
CLASSE = {
    'camisa': lambda c, n: 'braco' if abs(c[0]) > 0.22 and c[2] > 1.05 else 'tronco',
    'calca': lambda c, n: 'perna' if c[2] < 0.80 and abs(c[0]) > 0.015 else 'tronco',
    'botas': lambda c, n: 'pe' if c[2] < 0.025 and n.z < -0.5 else 'perna',
    'luvas': lambda c, n: 'braco',
}
CAT_ARQ = {'camisa': 'camisas', 'calca': 'calcas', 'botas': 'botas', 'luvas': 'luvas'}


def ocultas_medidas(obj, alcance=0.08):
    """Uma região do corpo é ocultada só se TODOS os vértices dos seus triângulos ficam embaixo da peça
    (raio na normal do corpo acerta a peça). A sobreposição de 2 cm vem dos cortes; o teste é o portão."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    me = obj.data
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [list(f.vertices) for f in me.polygons])
    coberto = {}
    out, parcial = [], {}
    for r in range(len(L.NOMES)):
        vs = sorted({i for fi, f in enumerate(C.faces) if C.reg[fi] == r for i in f})
        if not vs:
            continue
        ok = 0
        for i in vs:
            if i not in coberto:
                p, n = C.P[i], C.N[i]
                hit = bvh.ray_cast(Vector(p - n * 0.001), Vector(n), alcance)[0] is not None
                if not hit:  # raio rasante (pontas, virilha): a peça mais próxima a até 2 cm, do lado de fora
                    q, _, _, dist = bvh.find_nearest(Vector(p))
                    hit = q is not None and dist < 0.02 and (np.array(q[:]) - p) @ n > -0.002
                if not hit:  # vértice interno do corpo (fechado por outra parte a < 2 cm): não aparece
                    hit = C.bvh.ray_cast(Vector(p + n * 0.002), Vector(n), 0.02)[0] is not None
                if not hit:  # lasca interna (normal sem sentido, ex. base do pescoço): fechado por corpo/peça em 26 direções
                    hit = all(C.bvh.ray_cast(Vector(p + d * 0.001), Vector(d), 1.0)[0] is not None
                              or bvh.ray_cast(Vector(p + d * 0.001), Vector(d), 1.0)[0] is not None for d in DIRS26)
                coberto[i] = hit
            ok += coberto[i]
        if ok == len(vs):
            out.append(r)
        elif ok:
            parcial[L.NOMES[r]] = {'fracao': round(ok / len(vs), 3),
                                   'faltam': [[round(float(c), 3) for c in C.P[i]] for i in vs if not coberto[i]][:4]}
    return out, parcial


DIRS26 = [Vector((a, b, c)).normalized() for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) if (a, b, c) != (0, 0, 0)]
catalogos = {k: [] for k in CAT_ARQ.values()}
relatorio = []
for d in PECAS:
    if SO and d['id'] not in SO:
        continue
    bm = d['fn']()
    obj = L.para_objeto(C, bm, d['id'], d['familias'])
    tri_bruto = len(obj.data.polygons)
    L.decimar(obj, d['alvo'] or ALVO[d['cat']])
    L.garantir_folga(C, obj, 0.003)
    L.finalizar(C, obj, suavizar=2, classe=CLASSE[d['cat']])
    o1 = L.lod1(C, obj, 0.5, suavizar=2)
    ocultas, parcial = ocultas_medidas(obj)
    pasta = os.path.join(OUT, d['id'])
    arqs = L.exportar_item(C, obj, o1, pasta, d['id'])
    canais = ['A', 'B', 'C'][:len(d['familias'])]
    man = {'id': d['id'], 'nome': d['nome'], 'categoria': d['cat'], 'camada': CAMADA[d['cat']], 'versao': 'v01',
           'gerador': 'ferramentas/bpy/roupas_gerar.py', 'base': 'base/base-parametrica_v01_lod0.glb',
           'ossos': 19, 'uv': 'TEXCOORD_0 em unidades de 2 m (1,0 = 2 m); shader multiplica por escalaUV da camada',
           'materiais': {'mat:' + f: f for f in d['familias']}, 'canaisCor': canais,
           'regioesOcultas': ocultas, 'regioesOcultasNomes': [L.NOMES[r] for r in ocultas], 'coberturaParcial': parcial,
           'tags': d['tags'], 'conflitos': d['conflitos'], **arqs}
    wh.salvar_json(os.path.join(pasta, 'manifest.json'), man)
    catalogos[CAT_ARQ[d['cat']]].append({
        'id': d['id'], 'nome': d['nome'], 'peso': 1, 'sexo': d['sexo'], 'slot': d['cat'], 'camada': CAMADA[d['cat']],
        'lod0': f"roupas/{d['id']}/{arqs['lod0']['arquivo']}", 'lod1': f"roupas/{d['id']}/{arqs['lod1']['arquivo']}",
        'sha256': {'lod0': arqs['lod0']['sha256'], 'lod1': arqs['lod1']['sha256']},
        'triangulos': {'lod0': arqs['lod0']['triangulos'], 'lod1': arqs['lod1']['triangulos']},
        'regioesOcultas': ocultas, 'materiais': man['materiais'], 'canaisCor': canais,
        'tags': d['tags'], 'conflitos': d['conflitos']})
    relatorio.append({'id': d['id'], 'tri': [arqs['lod0']['triangulos'], arqs['lod1']['triangulos']],
                      'ocultas': man['regioesOcultasNomes'], 'parcial': parcial})
    print('ROUPA', d['id'], tri_bruto, arqs['lod0']['triangulos'], arqs['lod1']['triangulos'], man['regioesOcultasNomes'])
    for o in (obj, o1):
        me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)

if not SO:
    for nome, itens in catalogos.items():
        wh.salvar_json(os.path.join(wh.LAB, 'catalogos', nome + '.json'),
                       {'categoria': nome, 'versao': '1.0.0', 'notas': 'Gerado por ferramentas/bpy/roupas_gerar.py. '
                        'regioesOcultas medidas: todos os vértices da região ficam sob a peça na pose de bind.',
                        'itens': itens})
    wh.salvar_json(os.path.join(wh.LAB, 'relatorios', 'tecnico', '06-roupas.json'), relatorio)
