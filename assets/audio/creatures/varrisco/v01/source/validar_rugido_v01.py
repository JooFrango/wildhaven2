#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Valida o rugido v01 do Varrisco e escreve manifest.json e a prévia do espectrograma.

Verifica: formato e integridade do WAV; decodificação do OGG (ffmpeg) e no Chromium (Web Audio);
curva da mandíbula embutida no gerador contra o clipe `roar` do GLB v11; janela do rugido do Hunter Lab;
sincronia medida (início da explosão, correlação envelope × mandíbula); pico verdadeiro e loudness
(ITU-R BS.1770-4); reprodutibilidade (regera em pasta temporária e compara SHA-256).

Uso: python validar_rugido_v01.py [--pasta PASTA] [--sem-navegador] [--sem-reproduzir]
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import wave

import numpy as np
from scipy import signal

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import gerar_rugido_v01 as G  # noqa: E402

RAIZ = os.path.abspath(os.path.join(AQUI, *[".."] * 6))
GLB = "assets/models/creatures/varrisco/v11/varrisco-animated-v11-LOD0.glb"
LAB = "labs/hunters/src/monstro-varrisco.js"
VISUAL = "labs/hunters/src/visual-monstro.js"


def rel(p):
    return os.path.relpath(p, RAIZ).replace(os.sep, "/")


def sha256(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def git_blob_sha1(p):
    dados = open(p, "rb").read()
    return hashlib.sha1(b"blob %d\0" % len(dados) + dados).hexdigest()


def ler_wav(p):
    with wave.open(p) as w:
        info = {"canais": w.getnchannels(), "bits": 8 * w.getsampwidth(), "taxa_hz": w.getframerate(),
                "amostras": w.getnframes(), "compressao": w.getcomptype()}
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64)
    return info, x


def decodificar(p):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", p, "-f", "f32le",
                          "-ac", "1", "-ar", str(G.FS), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(out, "<f4").astype(np.float64)


def loudness_lufs(x, fs):
    """Loudness integrada ITU-R BS.1770-4 (mono), filtros K para 48 kHz."""
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    y = signal.lfilter(b2, a2, signal.lfilter(b1, a1, x))
    n, passo = int(0.4 * fs), int(0.1 * fs)
    z = np.array([np.mean(y[i:i + n] ** 2) for i in range(0, len(y) - n + 1, passo)])
    l = -0.691 + 10 * np.log10(z + 1e-20)
    z = z[l > -70]
    rel_ = -0.691 + 10 * np.log10(np.mean(z)) - 10
    z = z[-0.691 + 10 * np.log10(z) > rel_]
    return float(-0.691 + 10 * np.log10(np.mean(z)))


def envelope_db(x, fs, janela=0.02, passo=0.005):
    n, h = int(janela * fs), int(passo * fs)
    r = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, h)])
    t = (np.arange(len(r)) * h + n / 2) / fs
    return t, 20 * np.log10(r + 1e-9)


def mandibula_glb(caminho):
    """Ângulo (graus) da junta `jaw` no clipe `roar`, por quadro-chave."""
    f = open(caminho, "rb").read()
    off, blocos = 12, []
    while off < len(f):
        n, _ = struct.unpack("<II", f[off:off + 8])
        blocos.append(f[off + 8:off + 8 + n])
        off += 8 + n
    J, B = json.loads(blocos[0]), blocos[1]

    def acc(i):
        a = J["accessors"][i]
        bv = J["bufferViews"][a["bufferView"]]
        k = {"SCALAR": 1, "VEC4": 4}[a["type"]]
        return np.frombuffer(B, "<f4", a["count"] * k, bv.get("byteOffset", 0) + a.get("byteOffset", 0)) \
            .reshape(a["count"], k)

    anim = next(a for a in J["animations"] if a["name"] == "roar")
    jaw = next(i for i, nd in enumerate(J["nodes"]) if nd.get("name") == "jaw")
    repouso = np.array(J["nodes"][jaw].get("rotation", [0, 0, 0, 1]), dtype=float)
    for c in anim["channels"]:
        if c["target"]["node"] == jaw and c["target"]["path"] == "rotation":
            s = anim["samplers"][c["sampler"]]
            t = acc(s["input"])[:, 0].astype(float)
            q = acc(s["output"]).astype(float)
            q /= np.linalg.norm(q, axis=1, keepdims=True)
            ang = 2 * np.degrees(np.arccos(np.clip(np.abs(q @ repouso), 0, 1)))
            return t, ang, s.get("interpolation", "LINEAR")
    raise RuntimeError("canal de rotação da mandíbula não encontrado no clipe roar")


def ajuste_lab():
    txt = open(os.path.join(RAIZ, LAB), encoding="utf-8").read()
    m = re.search(r"rugido:\s*\{raio:\s*([\d.]+),\s*atordoa:\s*([\d.]+),\s*dur:\s*([\d.]+),\s*"
                  r"ativo:\s*\[\s*([\d.]+),\s*([\d.]+)\s*\]\}", txt)
    if not m:
        return None
    v = [float(g) for g in m.groups()]
    clipe = re.search(r"estado === 'rugindo'\) return \{nome: '(\w+)'",
                      open(os.path.join(RAIZ, VISUAL), encoding="utf-8").read())
    return {"fonte": LAB, "raio_m": v[0], "atordoa_s": v[1], "dur_s": v[2], "ativo_s": [v[3], v[4]],
            "clipe_tocado": clipe.group(1) if clipe else None, "clipe_fonte": VISUAL}


def preview(x, fs, jaw_t, jaw_g, lab, saida):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    t = np.arange(len(x)) / fs
    te, edb = envelope_db(x, fs)
    ativo = lab["ativo_s"] if lab else [0.6, 1.6]
    fig, ax = plt.subplots(3, 1, figsize=(12, 8.6), sharex=True,
                           gridspec_kw={"height_ratios": [1, 2.4, 1.2]})
    fig.suptitle("Varrisco — rugido v01 (síntese procedural) × clipe roar do GLB v11", fontsize=13)
    ax[0].plot(t, x, lw=0.35, color="#5a3b1e")
    ax[0].set_ylim(-1, 1)
    ax[0].set_ylabel("amplitude")
    f, ts, S = signal.spectrogram(x, fs, nperseg=2048, noverlap=2048 - 240, window="hann")
    SdB = 10 * np.log10(S + 1e-14)
    ax[1].pcolormesh(ts, f, SdB, vmin=SdB.max() - 80, vmax=SdB.max(), shading="auto", cmap="magma")
    ax[1].set_ylim(0, 6000)
    ax[1].set_ylabel("frequência (Hz)")
    ax[2].plot(te, edb, color="#5a3b1e", label="RMS 20 ms (dBFS)")
    ax[2].set_ylim(-70, 0)
    ax[2].set_ylabel("dBFS")
    ax[2].set_xlabel("tempo desde o início do clipe roar (s)")
    a2 = ax[2].twinx()
    a2.plot(jaw_t, jaw_g, color="#2a6f97", lw=1.6, label="abertura da mandíbula (°)")
    a2.set_ylabel("graus")
    h1, l1 = ax[2].get_legend_handles_labels()
    h2, l2 = a2.get_legend_handles_labels()
    ax[2].legend(h1 + h2, l1 + l2, loc="upper right", fontsize=8)
    for a in ax:
        a.axvspan(ativo[0], ativo[1], color="#c0502822", lw=0)
        a.axvline(2.0, color="#888", lw=0.8, ls="--")
    ev = G.EVENTOS
    marcas = [(ev["rosnado"][0] + 0.02, 5700, "rosnado"), (ev["inspiracao"][0] + 0.02, 5250, "inspiração"),
              (ev["explosao"] + 0.01, 5700, "explosão"), (0.95, 5250, "rugido aberto"),
              (ev["chocalho"][0] + 0.03, 5700, "fechamento + chocalho"), (2.03, 5250, "fim do clipe → cauda")]
    for xx, yy, txt in marcas:
        ax[1].text(xx, yy, txt, color="white", fontsize=8.5, va="top")
    ax[0].set_title("faixa rosada: janela de atordoamento do Hunter Lab (%.1f–%.1f s); tracejado: fim do clipe"
                    % tuple(ativo), fontsize=9, loc="left", color="#8a3b1c")
    plt.tight_layout()
    plt.savefig(saida, dpi=110)
    plt.close(fig)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pasta", default=os.path.dirname(AQUI))
    ap.add_argument("--sem-navegador", action="store_true")
    ap.add_argument("--sem-reproduzir", action="store_true")
    a = ap.parse_args()
    pasta = os.path.abspath(a.pasta)
    wav_p = os.path.join(pasta, G.NOME + ".wav")
    ogg_p = os.path.join(pasta, G.NOME + ".ogg")
    erros = []

    # --- WAV
    info, xi = ler_wav(wav_p)
    x = xi / 32768.0
    fs = info["taxa_hz"]
    if (info["canais"], info["bits"], fs, info["compressao"]) != (1, 16, 48000, "NONE"):
        erros.append("formato WAV inesperado: %r" % info)
    if not np.all(np.isfinite(x)):
        erros.append("WAV com valores não finitos")
    pico = float(np.max(np.abs(x)))
    tp = float(np.max(np.abs(signal.resample_poly(x, 4, 1))))
    satur = int(np.sum(np.abs(xi) >= 32767))
    if satur:
        erros.append("%d amostras saturadas" % satur)
    if 20 * np.log10(tp) > -0.5:
        erros.append("pico verdadeiro acima de −0,5 dBTP")
    t = np.arange(len(x)) / fs

    # --- OGG (ffmpeg)
    y = decodificar(ogg_p)
    n = min(len(x), len(y))
    _, ex = envelope_db(x[:n], fs)
    _, ey = envelope_db(y[:n], fs)
    corr_ogg = float(np.corrcoef(ex, ey)[0, 1])
    if abs(len(y) - len(x)) > 0.01 * fs:
        erros.append("OGG com duração diferente do WAV")
    if corr_ogg < 0.99:
        erros.append("envelope do OGG diverge do WAV (r=%.3f)" % corr_ogg)

    # --- sincronia com o GLB e o Hunter Lab
    jt, jg, interp = mandibula_glb(os.path.join(RAIZ, GLB))
    tabela_ok = len(jg) == len(G.MANDIBULA_GRAUS) and float(np.max(np.abs(jg - G.MANDIBULA_GRAUS))) < 0.06
    if not tabela_ok:
        erros.append("curva da mandíbula do gerador difere do GLB")
    lab = ajuste_lab()
    if not lab or lab["dur_s"] != float(jt[-1]) or lab["clipe_tocado"] != "roar":
        erros.append("janela do rugido no Hunter Lab não confere com o clipe roar")
    te, edb = envelope_db(x, fs)
    i_on = int(np.argmax((te > 0.45) & (edb > edb.max() - 10)))
    jaw_i = np.interp(te, jt, jg)
    m = (te > 0.4) & (te < 1.9)
    corr_jaw = float(np.corrcoef(edb[m], jaw_i[m])[0, 1])
    ativo = lab["ativo_s"] if lab else [0.6, 1.6]
    dentro = (t >= ativo[0]) & (t < ativo[1])
    antes = (t >= 0.0) & (t < ativo[0] - 0.06)
    rms = lambda v: float(20 * np.log10(np.sqrt(np.mean(v ** 2)) + 1e-12))
    t_abre = float(np.interp(28.0, jg[15:20], jt[15:20]))   # mandíbula passa de 28° (metade da abertura)
    if not (ativo[0] - 0.06 <= te[i_on] <= ativo[0] + 0.02):
        erros.append("explosão fora da janela esperada (%.3f s)" % te[i_on])
    if corr_jaw < 0.8:
        erros.append("envelope pouco correlacionado com a mandíbula (r=%.3f)" % corr_jaw)

    # --- navegador
    navegador = {"executado": False}
    if not a.sem_navegador and shutil.which("node"):
        try:
            out = subprocess.run(["node", os.path.join(AQUI, "validar_navegador.cjs"), wav_p, ogg_p],
                                 check=True, capture_output=True, text=True, timeout=180).stdout
            navegador = {"executado": True, **json.loads(out.strip().splitlines()[-1])}
            for r in navegador["resultados"]:
                if not r.get("ok") or abs(r["duracao_s"] - len(x) / fs) > 0.01:
                    erros.append("Chromium não decodificou %s corretamente" % r["arquivo"])
        except Exception as e:  # registra, não interrompe
            navegador = {"executado": False, "erro": str(e)[:300]}
            erros.append("teste no navegador falhou")

    # --- reprodutibilidade
    reproducao = {"executado": False}
    if not a.sem_reproduzir:
        tmp = tempfile.mkdtemp()
        try:
            subprocess.run([sys.executable, os.path.join(AQUI, "gerar_rugido_v01.py"), "--saida", tmp],
                           check=True, capture_output=True)
            reproducao = {"executado": True,
                          "wav_identico": sha256(os.path.join(tmp, G.NOME + ".wav")) == sha256(wav_p),
                          "ogg_identico": sha256(os.path.join(tmp, G.NOME + ".ogg")) == sha256(ogg_p)}
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    # --- prévia
    os.makedirs(os.path.join(pasta, "previews"), exist_ok=True)
    prev_p = os.path.join(pasta, "previews", G.NOME + "-espectrograma.png")
    preview(x, fs, jt, jg, lab, prev_p)

    def ficha(p, extra):
        return {"path": rel(p), "bytes": os.path.getsize(p), "sha256": sha256(p),
                "git_blob_sha1": git_blob_sha1(p), **extra}

    secoes = {}
    for nome, (i0, i1) in {"rosnado": (0.0, 0.33), "inspiracao": (0.30, 0.545), "explosao": (0.556, 0.70),
                           "rugido_aberto": (0.70, 1.50), "fechamento": (1.60, 1.90),
                           "chocalho_expiracao": (1.90, 2.20), "cauda": (2.20, len(x) / fs)}.items():
        secoes[nome] = {"inicio_s": i0, "fim_s": round(i1, 3), "rms_dbfs": round(rms(x[(t >= i0) & (t < i1)]), 1)}

    manifesto = {
        "species": "varrisco",
        "asset": "rugido",
        "version": "v01",
        "stage": "som_sintetizado_exportado_revisao_artistica_pendente",
        "descricao": "Rugido do Varrisco por síntese procedural fonte-filtro (sem amostras gravadas), "
                     "alinhado ao clipe roar do GLB v11 e à janela do rugido do Hunter Lab.",
        "files": [
            ficha(wav_p, {"formato": "WAV PCM 16 bits (pontilhamento TPDF)", "uso": "mestre; toca em qualquer navegador",
                          "taxa_hz": fs, "canais": info["canais"], "amostras": len(x),
                          "duracao_s": round(len(x) / fs, 4), "pico_dbfs": round(20 * np.log10(pico), 2),
                          "pico_verdadeiro_dbtp": round(20 * np.log10(tp), 2),
                          "loudness_integrada_lufs": round(loudness_lufs(x, fs), 1),
                          "rms_dbfs": round(rms(x), 1), "dc_offset": float(f"{np.mean(x):.2e}"),
                          "amostras_saturadas": satur}),
            ficha(ogg_p, {"formato": "Ogg Vorbis q6 (libvorbis, ffmpeg bitexact)", "uso": "versão leve para Web Audio",
                          "taxa_hz": fs, "canais": 1, "amostras_decodificadas": len(y),
                          "duracao_s": round(len(y) / fs, 4),
                          "correlacao_envelope_com_wav": round(corr_ogg, 4)}),
            ficha(prev_p, {"formato": "PNG", "uso": "prévia: forma de onda, espectrograma, RMS × mandíbula"}),
        ],
        "sincronia": {
            "clipe": "roar",
            "inicio_do_arquivo": "t = 0 do arquivo = início do clipe roar (tocar junto com o clipe, sem atraso)",
            "glb_referencia": {"path": GLB, "sha256": sha256(os.path.join(RAIZ, GLB)),
                               "junta": "jaw", "quadros_chave": len(jt), "interpolacao": interp,
                               "duracao_clipe_s": round(float(jt[-1]), 4),
                               "abertura_max_graus": round(float(jg.max()), 1),
                               "tabela_do_gerador_confere": tabela_ok},
            "hunter_lab": lab,
            "eventos_s": G.EVENTOS,
            "medido": {
                "inicio_explosao_s": round(float(te[i_on]), 3),
                "criterio_inicio": "primeira janela RMS de 20 ms após 0,45 s a até 10 dB do pico",
                "mandibula_passa_28_graus_s": round(t_abre, 3),
                "pico_rms_s": round(float(te[int(np.argmax(edb))]), 3),
                "correlacao_rms_db_x_mandibula_0_4_a_1_9_s": round(corr_jaw, 3),
                "rms_janela_ativa_dbfs": round(rms(x[dentro]), 1),
                "rms_antes_da_janela_dbfs": round(rms(x[antes]), 1),
                "secoes": secoes,
            },
        },
        "source": {
            "gerador": ficha(os.path.join(AQUI, "gerar_rugido_v01.py"), {}),
            "validador": ficha(os.path.abspath(__file__), {}),
            "teste_navegador": ficha(os.path.join(AQUI, "validar_navegador.cjs"), {}),
            "semente": G.SEMENTE,
            "dependencias": {"python": sys.version.split()[0], "numpy": np.__version__,
                             "scipy": __import__("scipy").__version__,
                             "ffmpeg": subprocess.run(["ffmpeg", "-version"], capture_output=True, text=True)
                             .stdout.split("\n")[0]},
            "comando": "python assets/audio/creatures/varrisco/v01/source/gerar_rugido_v01.py && "
                       "python assets/audio/creatures/varrisco/v01/source/validar_rugido_v01.py",
            "variante_seca": "gerar_rugido_v01.py --seco gera varrisco-rugido-v01-seco.* sem reverberação (não publicada)",
        },
        "qa": {
            "erros": erros,
            "navegador": navegador,
            "reproducao": reproducao,
            "escuta": "não verificada por quem gerou: avaliação feita por espectrograma, envelope e medições",
        },
        "status": {
            "validacao_tecnica": "aprovada" if not erros else "com erros",
            "aprovacao_artistica": "pendente",
            "integracao": "não integrado ao Hunter Lab, à Alpha ou ao gameplay",
        },
    }
    with open(os.path.join(pasta, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifesto, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(json.dumps({"erros": erros, "navegador": navegador.get("executado"), "reproducao": reproducao,
                      "medido": manifesto["sincronia"]["medido"]}, ensure_ascii=False, indent=1))
    return 1 if erros else 0


if __name__ == "__main__":
    sys.exit(main())
