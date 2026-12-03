#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Varrisco — rugido v01: síntese procedural fonte-filtro, sem amostras gravadas.

Gera, na pasta de saída:
  varrisco-rugido-v01.wav  PCM 16 bits, 48 kHz, mono (mestre)
  varrisco-rugido-v01.ogg  Ogg Vorbis q6, mono (versão leve para navegador; requer ffmpeg)

O tempo 0 do arquivo coincide com o início do clipe `roar` (2,0 s) do Varrisco v11. O trato
vocal é guiado pela abertura da mandíbula desse clipe (tabela MANDIBULA_GRAUS, extraída do GLB)
e a explosão do rugido cai no início da janela ativa do Hunter Lab
(`labs/hunters/src/monstro-varrisco.js`, AJUSTE.rugido = {dur: 2.0, ativo: [0.6, 1.6]}).

Estrutura (segundos do clipe):
  0,00–0,33  rosnado baixo de boca fechada (o corpo agacha)
  0,27–0,545 inspiração áspera, cortada em seco antes da explosão (aviso sonoro do atordoamento)
  0,555      explosão: mandíbula abre de 9° para 56°; golpe de peito grave
  0,56–1,55  rugido aberto: voz principal em coro irregular (3 vozes), sub-harmônicos, caos,
             segunda voz independente (bifonação, como uma siringe de dois lados), sopro;
             vibrato e trêmulo seguem o tremor de ~15 Hz da mandíbula
  1,53–1,70  mandíbula fecha: a voz cai de altura e vira rosnado
  1,60–2,15  chocalho de garganta (pulsos de 30 → 13 Hz) e expiração
  até 2,80   cauda de reverberação externa curta

Uso:
  pip install numpy scipy
  python gerar_rugido_v01.py [--saida PASTA] [--semente N] [--seco] [--sem-ogg]
"""
import argparse
import os
import subprocess
import wave

import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter1d

FS = 48000            # taxa final
SOBRE = 4             # sobreamostragem das fontes pulsadas
FS_S = FS * SOBRE
DURACAO = 2.8         # s (clipe de 2,0 s + cauda)
SEMENTE = 20261203
NOME = "varrisco-rugido-v01"

# Abertura da mandíbula (graus a partir do repouso) no clipe `roar` de
# assets/models/creatures/varrisco/v11/varrisco-animated-v11-LOD0.glb
# (junta `jaw`, 61 quadros-chave lineares a 30 qps, 0–2,0 s). validar_rugido_v01.py confere com o GLB.
MANDIBULA_GRAUS = np.array([
    0.0, 0.8, 1.5, 2.1, 2.6, 3.0, 3.3, 3.6, 3.7, 3.9, 3.9, 4.0, 4.0, 4.0, 4.0, 5.2,
    9.5, 20.5, 34.4, 56.1, 48.8, 54.9, 51.8, 52.0, 55.7, 49.6, 57.9, 49.5, 57.3, 52.3,
    54.4, 56.5, 51.3, 59.6, 49.9, 58.3, 51.2, 54.5, 54.1, 50.2, 56.2, 47.7, 55.7, 48.2,
    52.6, 50.6, 48.5, 43.1, 25.3, 18.7, 12.6, 10.7, 10.0, 10.0, 9.4, 7.9, 5.6, 3.2,
    1.2, 0.2, 0.0])
MANDIBULA_T = np.arange(len(MANDIBULA_GRAUS)) / 30.0
ABERTURA_TOTAL_GRAUS = 54.0   # abertura considerada "boca toda aberta" (o = 1)

# Janelas (s) — registradas no manifesto pelo validador.
EVENTOS = {
    "rosnado": [0.0, 0.33],
    "inspiracao": [0.27, 0.545],
    "explosao": 0.555,
    "rugido_aberto": [0.56, 1.55],
    "fechamento": [1.53, 1.70],
    "chocalho": [1.60, 2.15],
    "expiracao": [1.80, 2.35],
}


# ----------------------------------------------------------------------------- utilidades

def curva(pontos, suave=0.0, passo=0.0005):
    """Controle por pontos (t, valor) interpolados linearmente, suavizados (gaussiana, s)."""
    x = np.array([p[0] for p in pontos], dtype=float)
    y = np.array([p[1] for p in pontos], dtype=float)
    grade = np.arange(0.0, DURACAO + passo, passo)
    v = np.interp(grade, x, y)
    if suave > 0:
        v = gaussian_filter1d(v, suave / passo, mode="nearest")
    return lambda t: np.interp(t, grade, v)


def abertura(t):
    """Abertura normalizada da mandíbula (0 = fechada, ~1 = aberta) a partir da tabela do GLB."""
    return np.clip(np.interp(t, MANDIBULA_T, MANDIBULA_GRAUS) / ABERTURA_TOTAL_GRAUS, 0.0, 1.12)


def ruido_lento(rng, n, fs, corte):
    """Ruído gaussiano passa-baixa (desvio ~1) para microvariações."""
    r = rng.standard_normal(n + 2048)
    sos = signal.butter(2, corte, fs=fs, output="sos")
    r = signal.sosfiltfilt(sos, r)[1024:1024 + n]
    return r / (np.std(r) + 1e-12)


def biquad_variavel(x, coef, bloco=32):
    """Filtro biquad variável no tempo, forma direta I por blocos (estado = histórico x/y)."""
    y = np.empty_like(x)
    xh = np.zeros(2)
    yh = np.zeros(2)
    for i in range(0, len(x), bloco):
        b, a = coef(i)
        seg = x[i:i + bloco]
        zi = signal.lfiltic(b, a, y=yh, x=xh)
        out, _ = signal.lfilter(b, a, seg, zi=zi)
        y[i:i + len(seg)] = out
        xx = np.concatenate([xh[::-1], seg])
        yy = np.concatenate([yh[::-1], out])
        xh = xx[-1:-3:-1].copy()
        yh = yy[-1:-3:-1].copy()
    return y


def coef_ressonador(f, bw, fs):
    """Ressonador de Klatt (ganho unitário em DC)."""
    c = -np.exp(-2 * np.pi * bw / fs)
    b = 2 * np.exp(-np.pi * bw / fs) * np.cos(2 * np.pi * f / fs)
    return np.array([1 - b - c, 0.0, 0.0]), np.array([1.0, -b, -c])


def coef_passa_baixa(fc, fs, q=0.707):
    w = 2 * np.pi * fc / fs
    al = np.sin(w) / (2 * q)
    cw = np.cos(w)
    b = np.array([(1 - cw) / 2, 1 - cw, (1 - cw) / 2])
    a = np.array([1 + al, -2 * cw, 1 - al])
    return b / a[0], a / a[0]


def coef_passa_faixa(fc, fs, q):
    w = 2 * np.pi * fc / fs
    al = np.sin(w) / (2 * q)
    b = np.array([al, 0.0, -al])
    a = np.array([1 + al, -2 * np.cos(w), 1 - al])
    return b / a[0], a / a[0]


def eq_pico(x, fc, ganho_db, q, fs):
    A = 10 ** (ganho_db / 40)
    w = 2 * np.pi * fc / fs
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A])
    a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A])
    return signal.lfilter(b / a[0], a / a[0], x)


# ----------------------------------------------------------------------------- fontes

def fonte_pulsada(rng, t0, t1, f0, amp, aq, sub, caos, desafino=1.0, jitter=0.006):
    """Trem de pulsos glotais de Rosenberg, ciclo a ciclo, na taxa sobreamostrada.

    f0, amp, aq (quociente de abertura), sub (dobra de período 0–1) e caos (0–1) são funções de t.
    Devolve (derivada do fluxo, fluxo), ambos com FS_S amostras/s.
    """
    n = int(DURACAO * FS_S)
    dfluxo = np.zeros(n)
    fluxo = np.zeros(n)
    t = t0
    k = 0
    while t < t1:
        c = float(caos(t))
        T = 1.0 / (float(f0(t)) * desafino * np.exp(rng.normal(0.0, jitter + 0.035 * c)))
        d = float(sub(t))
        T *= 1.0 + 0.07 * d * (1 if k % 2 == 0 else -1)          # alternância de período
        a = float(amp(t)) * np.exp(rng.normal(0.0, 0.05 + 0.25 * c))  # shimmer
        if k % 2:
            a *= 1.0 - 0.75 * d                                     # alternância de amplitude
        if a > 1e-5:
            q = float(aq(t))
            tp, tn = 0.62 * q * T, 0.38 * q * T
            i0 = int(np.ceil(t * FS_S))
            i1 = min(n, int(np.ceil((t + tp + tn) * FS_S)))
            if i0 < i1:
                tau = np.arange(i0, i1) / FS_S - t
                ab = tau < tp
                g = np.where(ab, 0.5 * (1 - np.cos(np.pi * tau / tp)),
                             np.cos(np.pi * (tau - tp) / (2 * tn)))
                dg = np.where(ab, 0.5 * np.pi / tp * np.sin(np.pi * tau / tp),
                              -np.pi / (2 * tn) * np.sin(np.pi * (tau - tp) / (2 * tn)))
                fluxo[i0:i1] += a * g
                dfluxo[i0:i1] += a * dg * T / np.pi
        t += T
        k += 1
    return dfluxo, fluxo


def para_fs(x):
    """Reduz da taxa sobreamostrada para FS com filtro anti-aliasing."""
    return signal.resample_poly(x, 1, SOBRE)


# ----------------------------------------------------------------------------- trato vocal

def trato_vocal(x, t, rng):
    """Cascata de 5 formantes + boca (passa-baixa) guiados pela abertura da mandíbula."""
    o = gaussian_filter1d(abertura(t), 0.006 * FS, mode="nearest")
    var = 1.0 + 0.025 * ruido_lento(rng, len(t), FS, 6.0)   # microvariação dos formantes
    fechado = np.array([260.0, 640.0, 1100.0, 1650.0, 2450.0])
    aberto = np.array([640.0, 1150.0, 1900.0, 2650.0, 3500.0])
    bw_f = np.array([70.0, 90.0, 130.0, 180.0, 260.0])
    bw_a = np.array([150.0, 140.0, 170.0, 220.0, 300.0])
    # Ao longo do rugido a língua/laringe recua: F2–F3 descem até 12% ("aaa-ou").
    recuo = np.interp(t, [0.70, 1.55], [1.0, 0.88])
    y = x
    for j in range(5):
        F = (fechado[j] + (aberto[j] - fechado[j]) * o) * var
        if j in (1, 2):
            F = F * recuo
        B = bw_f[j] + (bw_a[j] - bw_f[j]) * o
        y = biquad_variavel(y, lambda i, F=F, B=B: coef_ressonador(F[i], B[i], FS))
    corte = 700.0 * (7000.0 / 700.0) ** np.clip(o, 0.0, 1.0)   # boca fechada → aberta
    y = biquad_variavel(y, lambda i: coef_passa_baixa(corte[i], FS))
    return y, o


# ----------------------------------------------------------------------------- camadas

def gerar(semente=SEMENTE, seco=False):
    sementes = np.random.SeedSequence(semente).spawn(16)
    R = [np.random.default_rng(s) for s in sementes]
    n = int(DURACAO * FS)
    t = np.arange(n) / FS

    # Tremor da mandíbula (desvio da abertura em relação à média móvel) → vibrato e trêmulo.
    o_bruto = abertura(t)
    tremor = (o_bruto - gaussian_filter1d(o_bruto, 0.045 * FS, mode="nearest")) / 0.06
    tremor = np.clip(gaussian_filter1d(tremor, 0.004 * FS), -1.5, 1.5)
    o_suave = gaussian_filter1d(o_bruto, 0.004 * FS)
    tremor_f = lambda tt: np.interp(tt, t, tremor)
    abert_f = lambda tt: np.interp(tt, t, o_suave)

    # --- voz principal (rugido) — coro irregular de 3 vozes
    f0_base = curva([(0.50, 78), (0.555, 92), (0.60, 126), (0.68, 148), (0.80, 154),
                     (1.00, 147), (1.25, 136), (1.45, 123), (1.55, 109), (1.63, 88),
                     (1.72, 72), (1.90, 61)], suave=0.012)
    deriva = 0.018 * ruido_lento(R[15], n, FS, 7.0)              # deriva lenta de altura (±2%)
    f0_rug = lambda tt: f0_base(tt) * (1 + 0.032 * tremor_f(tt) + np.interp(tt, t, deriva))
    amp_rug = curva([(0.553, 0.0), (0.566, 0.55), (0.60, 0.92), (0.66, 1.0), (1.20, 0.92),
                     (1.45, 0.82), (1.56, 0.62), (1.64, 0.36), (1.74, 0.16), (1.90, 0.05),
                     (2.00, 0.0)], suave=0.004)
    amp_rug_m = lambda tt: amp_rug(tt) * (0.62 + 0.38 * np.clip(abert_f(tt), 0, 1.1)) \
        * (1 + 0.10 * tremor_f(tt))
    aq_rug = curva([(0.55, 0.60), (0.62, 0.42), (1.30, 0.47), (1.60, 0.60), (1.90, 0.66)], 0.01)
    sub_rug = curva([(0.55, 0.85), (0.63, 0.60), (0.80, 0.32), (1.20, 0.30), (1.45, 0.42),
                     (1.60, 0.70), (1.75, 0.90)], 0.015)
    caos_rug = curva([(0.55, 0.60), (0.62, 0.95), (0.74, 0.60), (0.92, 0.28), (1.30, 0.25),
                      (1.52, 0.50), (1.68, 0.75)], 0.015)
    fonte = np.zeros(int(DURACAO * FS_S))
    fluxo_total = np.zeros_like(fonte)
    for (desaf, peso), rr in zip([(1.0, 1.0), (0.987, 0.42), (1.012, 0.34)], R[0:3]):
        d, g = fonte_pulsada(rr, 0.553, 1.95, f0_rug, lambda tt, p=peso: p * amp_rug_m(tt),
                             aq_rug, sub_rug, caos_rug, desafino=desaf)
        fonte += d
        fluxo_total += g

    # --- segunda voz independente (bifonação), mais aguda e áspera
    f0_2 = curva([(0.58, 340), (0.66, 470), (0.85, 516), (1.10, 498), (1.35, 466),
                  (1.50, 425), (1.60, 360)], 0.015)
    amp_2 = curva([(0.585, 0.0), (0.65, 0.34), (0.82, 0.30), (1.10, 0.19), (1.40, 0.11),
                   (1.58, 0.0)], 0.01)
    d2, g2 = fonte_pulsada(R[3], 0.585, 1.60, lambda tt: f0_2(tt) * (1 + 0.05 * tremor_f(tt)),
                           amp_2, lambda tt: 0.50, lambda tt: 0.0, lambda tt: 0.38, jitter=0.010)
    fonte += d2
    fluxo_total += g2

    # --- rosnado de boca fechada antes da inspiração
    f0_ros = curva([(0.0, 54), (0.20, 62), (0.33, 58)], 0.02)
    amp_ros = curva([(0.0, 0.0), (0.05, 0.30), (0.18, 0.46), (0.27, 0.34), (0.33, 0.0)], 0.012)
    d3, g3 = fonte_pulsada(R[4], 0.0, 0.34, f0_ros, amp_ros, lambda tt: 0.55,
                           lambda tt: 0.60, lambda tt: 0.55)
    fonte += d3
    fluxo_total += g3

    # --- chocalho de garganta (fritura vocal lenta) e rosnado final
    f0_choc = curva([(1.58, 30), (1.80, 22), (2.00, 16), (2.15, 13)], 0.02)
    amp_choc = curva([(1.58, 0.0), (1.66, 0.55), (1.85, 0.48), (2.02, 0.22), (2.16, 0.0)], 0.012)
    d4, g4 = fonte_pulsada(R[5], 1.58, 2.17, f0_choc, amp_choc, lambda tt: 0.30,
                           lambda tt: 0.30, lambda tt: 0.60, jitter=0.03)
    fonte += d4
    fluxo_total += g4

    # --- ruído de aspiração pulsado (turbulência com a glote aberta)
    asp = R[6].standard_normal(len(fonte)) * fluxo_total
    asp = signal.sosfilt(signal.butter(2, 650, "highpass", fs=FS_S, output="sos"), asp)
    nivel_asp = curva([(0.0, 0.25), (0.55, 0.30), (0.64, 0.62), (1.00, 0.38), (1.50, 0.44),
                       (1.70, 0.60), (2.2, 0.5)], 0.01)
    tt_s = np.arange(len(fonte)) / FS_S
    fonte = fonte + 0.55 * asp * nivel_asp(tt_s)

    fonte = para_fs(fonte)[:n]
    fonte = signal.lfilter(*signal.butter(1, 5200, fs=FS), fonte)   # inclinação espectral suave
    voz, o = trato_vocal(fonte, t, R[7])

    # Saturação 2× sobreamostrada: densidade de rosnado.
    voz = voz / (np.max(np.abs(voz)) + 1e-12)
    v2 = signal.resample_poly(voz, 2, 1)
    v2 = np.tanh(1.8 * v2 + 0.08 * v2 ** 2) / np.tanh(1.8)
    voz = signal.resample_poly(v2, 1, 2)[:n]
    voz -= signal.sosfilt(signal.butter(2, 20, fs=FS, output="sos"), voz)  # remove DC da saturação

    # --- inspiração áspera (ingressiva), cortada antes da explosão
    env_insp = curva([(0.27, 0.0), (0.36, 0.30), (0.47, 0.66), (0.52, 0.58), (0.538, 0.30),
                      (0.545, 0.0)], 0.003)(t)
    r = R[8].standard_normal(n)
    fc_insp = np.interp(t, [0.27, 0.545], [650.0, 1300.0])
    insp = biquad_variavel(r, lambda i: coef_passa_faixa(fc_insp[i], FS, 1.0))
    insp += 0.22 * biquad_variavel(r, lambda i: coef_passa_faixa(2200.0, FS, 2.5))
    insp += 0.30 * signal.lfilter(*signal.butter(2, [180, 600], "bandpass", fs=FS), R[9].standard_normal(n))
    insp = signal.lfilter(*signal.butter(2, 4500, fs=FS), insp)
    insp *= env_insp / (np.std(insp[(t > 0.40) & (t < 0.52)]) + 1e-12)

    # --- golpe de peito na explosão
    tg = np.clip(t - 0.556, 0, None)
    fase = 2 * np.pi * np.cumsum(42 + (95 - 42) * np.exp(-tg / 0.08)) / FS
    golpe = np.sin(fase) * np.exp(-tg / 0.14) * (1 - np.exp(-tg / 0.004)) * (t >= 0.556)
    baque = signal.lfilter(*signal.butter(2, 240, fs=FS), R[10].standard_normal(n))
    baque *= np.exp(-tg / 0.045) * (t >= 0.556) / (np.std(baque) + 1e-12)
    peito = golpe + 0.35 * baque

    # --- sopro agudo de boca aberta
    sopro = signal.lfilter(*signal.butter(2, [2000, 6000], "bandpass", fs=FS), R[11].standard_normal(n))
    sopro /= np.std(sopro) + 1e-12
    sopro *= amp_rug(t) * np.clip(o, 0, 1.1) * (1 + 0.15 * tremor)

    # --- expiração final pelas narinas
    exp_env = curva([(1.80, 0.0), (1.95, 0.20), (2.12, 0.15), (2.35, 0.0)], 0.02)(t)
    expir = signal.lfilter(*signal.butter(2, [300, 1400], "bandpass", fs=FS), R[12].standard_normal(n))
    expir *= exp_env / (np.std(expir) + 1e-12)

    seco_mix = 1.00 * voz + 0.16 * insp + 0.30 * peito + 0.030 * sopro + 0.05 * expir

    # --- reverberação externa curta (reflexo do chão + cauda difusa)
    if seco:
        mix = seco_mix
    else:
        mix = seco_mix + 0.20 * reverberacao(seco_mix, R[13])

    # --- master: passa-alta, presença, limitador suave, pico −1 dBTP, fades, pontilhamento
    mix = signal.sosfilt(signal.butter(2, 28, "highpass", fs=FS, output="sos"), mix)
    mix = eq_pico(mix, 2200, 3.0, 0.8, FS)
    mix = signal.sosfilt(signal.butter(2, 10000, fs=FS, output="sos"), mix)
    mix /= np.max(np.abs(mix)) + 1e-12
    mix = np.tanh(1.5 * mix) / np.tanh(1.5)
    mix *= 10 ** (-1.0 / 20) / pico_verdadeiro(mix)
    mix *= np.clip(t / 0.003, 0, 1)
    fim = t > DURACAO - 0.20
    mix[fim] *= 0.5 * (1 + np.cos(np.pi * (t[fim] - (DURACAO - 0.20)) / 0.20))
    return mix, R[14]


def reverberacao(x, rng):
    """Resposta ao impulso sintética: chão (7 ms), reflexos esparsos e cauda por bandas."""
    n_ir = int(1.3 * FS)
    ti = np.arange(n_ir) / FS
    ir = np.zeros(n_ir)
    pre = int(0.012 * FS)
    for atraso, ganho in [(0.007, 0.55), (0.023, 0.30), (0.031, 0.22), (0.047, 0.18),
                          (0.066, 0.13), (0.089, 0.10), (0.121, 0.07)]:
        ir[int(atraso * FS)] += ganho * (1 if rng.random() > 0.3 else -1)
    cauda = np.zeros(n_ir)
    for faixa, rt60 in [((None, 500), 0.95), ((500, 3000), 0.70), ((3000, None), 0.38)]:
        r = rng.standard_normal(n_ir)
        if faixa[0] is None:
            r = signal.lfilter(*signal.butter(2, faixa[1], fs=FS), r)
        elif faixa[1] is None:
            r = signal.lfilter(*signal.butter(2, faixa[0], "highpass", fs=FS), r)
        else:
            r = signal.lfilter(*signal.butter(2, list(faixa), "bandpass", fs=FS), r)
        cauda += r * np.exp(-6.91 * ti / rt60)
    cauda *= np.clip((ti - 0.02) / 0.03, 0, 1)
    ir += 0.012 * cauda
    ir = np.concatenate([np.zeros(pre), ir])
    ir = signal.lfilter(*signal.butter(1, 6000, fs=FS), ir)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-12
    return signal.fftconvolve(x, ir)[:len(x)]


def pico_verdadeiro(x):
    return float(np.max(np.abs(signal.resample_poly(x, 4, 1))))


# ----------------------------------------------------------------------------- saída

def salvar_wav(caminho, x, rng):
    lsb = 1.0 / 32768
    tpdf = (rng.random(len(x)) - rng.random(len(x))) * lsb
    q = np.clip(np.round((x + tpdf) * 32767), -32768, 32767).astype("<i2")
    with wave.open(caminho, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(FS)
        w.writeframes(q.tobytes())


def salvar_ogg(wav, ogg):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-fflags", "+bitexact",
                    "-i", wav, "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", "6",
                    "-flags:a", "+bitexact", "-fflags", "+bitexact", ogg], check=True)


def main():
    aqui = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--saida", default=os.path.dirname(aqui))
    ap.add_argument("--semente", type=int, default=SEMENTE)
    ap.add_argument("--seco", action="store_true", help="sem reverberação embutida")
    ap.add_argument("--sem-ogg", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.saida, exist_ok=True)
    nome = NOME + ("-seco" if a.seco else "")
    mix, rng = gerar(a.semente, a.seco)
    wav = os.path.join(a.saida, nome + ".wav")
    salvar_wav(wav, mix, rng)
    print("WAV", wav)
    if not a.sem_ogg:
        ogg = os.path.join(a.saida, nome + ".ogg")
        salvar_ogg(wav, ogg)
        print("OGG", ogg)


if __name__ == "__main__":
    main()
