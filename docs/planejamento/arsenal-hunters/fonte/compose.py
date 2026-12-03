# Compõe as pranchas das fichas do arsenal a partir dos renders (out/) e das referências reais das criaturas.
# Uso: python3 compose.py <raiz-do-repo> <pasta-de-saída>
import json, sys, os
from PIL import Image, ImageDraw, ImageFont

RAIZ, SAIDA = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(SAIDA, exist_ok=True)
F = "/usr/share/fonts/truetype/dejavu/"
def fn(sz, b=False): return ImageFont.truetype(F + ("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf"), sz)
INK, SUB, ACC, PAPER, PANEL = (38, 44, 36), (88, 92, 80), (196, 64, 38), (236, 232, 221), (227, 223, 211)
AVISO = "ESBOÇO CONCEITUAL — geometria procedural facetada, não é modelo de produção nem GLB aprovado"

FICHAS = {
  "espadao": dict(n="01", nome="Placarraiz — espadão de placas do Raizauro", cat="Espada grande de duas mãos", cria="Raizauro",
    ref="assets/models/creatures/raizauro-v03-pilot/previews/Raizauro_v03_Preview_GLb_Real_3_Angulos.png", crop=(24, 143, 1228, 881),
    refnota="Render real do GLB piloto v03 (forma). Build Real V04.2 usa raizauro-savanna-animated-v02, com as mesmas placas, espinhos e bico.",
    marcas=[((328, 325, 905, 485), "placas e espinhos dorsais → lâmina sobreposta e serra do dorso"), ((1040, 470, 1156, 590), "bico córneo → pomo em gancho"), ((430, 481, 640, 580), "pele oliva → empunhadura (Pele de Raizauro, item provisório)")],
    poses=["Em uso — 3/4", "Em uso — lado direito", "Guardada — costas (Walking)", "Aproximação agachada", "Embarcado — carroça v02"],
    notas=["guard_greatsword + IK de esboço", "mesma pose", "clipe real Walking, 30%", "Walking + camada aditiva agachar (cliente)", "pose provisória sentar do cliente"]),
  "katana": dict(n="02", nome="Foiçarra — katana da garra-foice do Varrisco", cat="Katana de duas mãos", cria="Varrisco",
    ref="assets/models/creatures/varrisco/referencias/varrisco-arte-conceitual.webp", crop=(0, 0, 1536, 1024),
    refnota="Arte conceitual de referência do Varrisco (arteConceitual no gameplay V04.2). Modelo varrisco v11: asset em revisão, não integrado.",
    marcas=[((1185, 340, 1450, 590), "garra-foice → ponta (kissaki) curva"), ((120, 140, 390, 270), "crista de espinhos → tsuba radial"), ((560, 440, 1115, 775), "cauda listrada → couro da tsuka e da saya")],
    poses=["Em uso — 3/4", "Em uso — lado direito", "Guardada — saya no quadril", "Aproximação agachada", "Embarcado — carroça v02"],
    notas=["guard_greatsword + IK de esboço", "mesma pose", "clipe real Walking, 30%", "Walking + camada aditiva agachar (cliente)", "pose provisória sentar do cliente"]),
  "espada_escudo": dict(n="03", nome="Guarda-Torva — espada e escudo do Torvardo", cat="Espada e escudo", cria="Torvardo",
    ref="assets/models/creatures/torvardo-v03-pilot/previews/Torvardo_v03_Preview_GLb_Real_3_Angulos.png", crop=(41, 132, 1142, 926),
    refnota="Render real do GLB piloto v03, referência principal de forma. Build Real V04.2 usa torvardo-savanna-animated-v02, com chifres, bossa e crina.",
    marcas=[((645, 320, 912, 522), "bossa frontal e chifres → umbo, borda do escudo e guarda da espada"), ((270, 405, 545, 560), "couro → revestimento do escudo e cabo (Pele de Torvardo, item provisório)"), ((660, 548, 835, 642), "franja da crina → franja do escudo"), ((565, 736, 684, 800), "casco fendido → pomo")],
    poses=["Em uso — 3/4 (guarda PvE)", "Em uso — lado direito", "Guardada — escudo nas costas", "Aproximação agachada", "Embarcado — carroça v02"],
    notas=["clipe real pve1_b_sword_guard + socket real", "espada no WeaponSocket_Right_PvP12", "clipe real Walking, 30%", "Walking + camada aditiva agachar (cliente)", "pose provisória sentar do cliente"]),
  "arco": dict(n="04", nome="Mantarco — arco do manto da Arraia-de-Areia", cat="Arco e flecha", cria="Arraia-de-Areia",
    ref="assets/models/creatures/arraia-de-areia/v03/previews/arraia-de-areia-v03-tres-vistas-animadas-GLB-real.png", crop=(0, 120, 1040, 330),
    refnota="Render real do GLB animado v03 (usado no Build Real V04.2). Penas da flecha: Folhisco (Penas de Folhisco, item provisório confirmado).",
    marcas=[((598, 190, 962, 290), "manto (asa) → corpo do arco e aba central"), ((716, 243, 844, 290), "presas cefálicas → descanso da flecha e pontas"), ((62, 168, 338, 248), "espinhos da cauda → pontas de flecha e espinhos do dorso")],
    inset=("assets/models/creatures/folhisco/folhisco-optimized-v02-real-3d-three-quarter.png", (300, 160, 870, 720), "Folhisco → penas da flecha"),
    poses=["Em uso — puxada (frente)", "Em uso — lado do alvo", "Guardado — arco e aljava", "Aproximação agachada", "Embarcado — carroça v02"],
    notas=["combat_guard + IK de esboço", "mesma pose", "clipe real Walking, 30%", "Walking + camada aditiva agachar (cliente)", "pose provisória sentar do cliente"]),
  "besta": dict(n="05", nome="Escarvesta — besta da cauda do Escarvão", cat="Arma de longa distância (proposta: besta pesada)", cria="Escarvão",
    ref="assets/models/creatures/escarvao/v02/previews/escarvao_v02_cobre_walk_side_GLTF_REAL.png", crop=(120, 150, 840, 545),
    refnota="Render real do GLB v02 cobre (animado; Build Real V04.2 usa escarvao_cobre_rig_anim_v02). Conceito v01 aprovado.",
    marcas=[((150, 175, 330, 430), "cauda segmentada → braços do arco (prod)"), ((252, 175, 324, 255), "ferrão → ponta do virote"), ((628, 332, 808, 508), "pinça → estribo de armar")],
    poses=["Em uso — mira ao ombro", "Em uso — lado direito", "Guardada — costas, arco para cima", "Aproximação agachada", "Embarcado — carroça v02"],
    notas=["combat_guard + IK de esboço", "mesma pose", "clipe real Walking, 30%", "Walking + camada aditiva agachar (cliente)", "pose provisória sentar do cliente"]),
  "canhao": dict(n="06", nome="Bocarruva — canhão do crânio da Garruva", cat="Canhão", cria="Garruva",
    ref="assets/models/creatures/garruva-v03-pilot/previews/Garruva_v03_Preview_GLb_Real_3_Angulos.png", crop=(41, 132, 1142, 926),
    refnota="Render real do GLB piloto v03 (exemplo de forma indicado pelo diretor). Build Real V04.2 usa garruva-savanna-animated-v02, com crânio, dentes, placas e faixa vermelha.",
    marcas=[((728, 468, 958, 614), "crânio, mandíbula e dentes → boca do cano"), ((452, 398, 775, 492), "placas dorsais → escudos e aros do cano"), ((432, 618, 545, 672), "garras → pés do bipé")],
    poses=["Em uso — apoiado no bipé", "Em uso — lado direito", "Guardado — costas, boca para cima", "Aproximação agachada", "Embarcado — carroça v02"],
    notas=["pose provisória agachar + IK de esboço", "mesma pose", "clipe real Walking, 30%", "Walking + camada aditiva agachar (cliente)", "pose provisória sentar do cliente"]),
}

def fit(im, w, h):
    s = min(w / im.width, h / im.height); return im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS), s

def wrap(d, txt, font, w):
    out, line = [], ""
    for word in txt.split():
        t = (line + " " + word).strip()
        if d.textlength(t, font=font) > w and line: out.append(line); line = word
        else: line = t
    if line: out.append(line)
    return out

def referencia(f, w, h):
    im = Image.open(os.path.join(RAIZ, f["ref"])).convert("RGB")
    d = ImageDraw.Draw(im); x0, y0 = f["crop"][0], f["crop"][1]
    sc = im.width / 1100
    for i, (bx, _) in enumerate(f["marcas"]):
        d.rectangle(bx, outline=ACC, width=max(3, int(4 * sc)))
        r = max(14, int(18 * sc)); cx, cy = bx[0] + r, bx[1] - r - 2 if bx[1] - r - 2 > y0 + r else bx[1] + r + 2
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ACC); t = str(i + 1); fo = fn(int(r * 1.3), True)
        d.text((cx - d.textlength(t, font=fo) / 2, cy - r * 0.72), t, fill="white", font=fo)
    im = im.crop(f["crop"]); im, _ = fit(im, w, h)
    if "inset" in f:
        p, c, rot = f["inset"]; ins = Image.open(os.path.join(RAIZ, p)).convert("RGB").crop(c)
        livre = h - im.height - 10
        if livre > 160:
            ins, _ = fit(ins, w, livre); can = Image.new("RGB", (w, im.height + 10 + ins.height), PANEL); can.paste(im, ((w - im.width) // 2, 0))
            ImageDraw.Draw(ins).rectangle((0, 0, ins.width - 1, ins.height - 1), outline=ACC, width=3); can.paste(ins, (0, im.height + 10))
            dd = ImageDraw.Draw(can); dd.text((ins.width + 16, im.height + 20), "Folhisco — render real 3D v02", fill=SUB, font=fn(16)); dd.text((ins.width + 16, im.height + 42), p, fill=SUB, font=fn(13))
            im = can
        else:
            ins, _ = fit(ins, int(w * 0.24), int(h * 0.42)); ImageDraw.Draw(ins).rectangle((0, 0, ins.width - 1, ins.height - 1), outline=ACC, width=3)
            im.paste(ins, (im.width - ins.width - 6, im.height - ins.height - 6))
    return im

def perfil(arma):
    im = Image.open(os.path.join(OUT, f"perfil-{arma}.png")).convert("RGB"); js = json.load(open(os.path.join(OUT, f"perfil-{arma}.json")))
    r = js["regua"]; d = ImageDraw.Draw(im); pxm = r["pxm"]; x0 = r["x0px"]; y = r["ybasepx"] + 10
    L = r["comprimento"]; n = int(L * 10 + 0.999)
    d.line((x0, y, x0 + n * pxm / 10, y), fill=INK, width=2)
    for k in range(n + 1):
        xx = x0 + k * pxm / 10; big = k % 5 == 0
        d.line((xx, y, xx, y + (14 if big else 7)), fill=INK, width=2)
        if big: t = f"{k / 10:.1f}".replace(".", ",") + " m"; d.text((xx - d.textlength(t, font=fn(18)) / 2, y + 16), t, fill=INK, font=fn(18))
    d.text((x0, y + 40), f"comprimento total {L:.2f} m".replace(".", ","), fill=SUB, font=fn(18))
    for c in r["caixas"]:
        d.text((c["px"][0], c["px"][1] - 26), c["rot"], fill=SUB, font=fn(18))
    xs = [c["px"][0] for c in r["caixas"]] + [x0]; xe = [c["px"][2] for c in r["caixas"]] + [x0 + n * pxm / 10]
    ys = [c["px"][1] - 30 for c in r["caixas"]]; ye = y + 66
    orto = im.crop((max(0, min(xs) - 30), max(0, min(ys) - 10), min(1180, max(xe) + 40), min(im.height, ye)))
    tres = im.crop((1180, 0, 1800, im.height))
    from PIL import ImageChops
    bgc = Image.new('RGB', tres.size, tres.getpixel((2, 2))); bb = ImageChops.difference(tres, bgc).convert('L').point(lambda v: 255 if v > 12 else 0).getbbox()
    if bb: tres = tres.crop((max(0, bb[0] - 20), max(0, bb[1] - 20), min(tres.width, bb[2] + 20), min(tres.height, bb[3] + 20)))
    return orto, tres, js

def ficha(arma, f):
    W = 2300; Hh = 118; R1 = 650; PH = 760; LB = 64; FOOT = 250
    H = Hh + R1 + 20 + LB + PH + FOOT
    sh = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(sh)
    d.text((40, 22), f"Ficha {f['n']} · {f['nome']}", fill=INK, font=fn(44, True))
    d.text((40, 78), f"{f['cat']}  ·  criatura de origem: {f['cria']}  ·  {AVISO}", fill=SUB, font=fn(22))
    # referência
    rw, rh = 900, 470; ref = referencia(f, rw, rh); y1 = Hh
    d.rectangle((30, y1, 30 + rw + 20, y1 + R1), fill=PANEL); sh.paste(ref, (40 + (rw - ref.width) // 2, y1 + 10))
    ty = y1 + 10 + ref.height + 8
    for i, (_, t) in enumerate(f["marcas"]):
        d.text((44, ty), f"{i + 1}  {t}", fill=INK, font=fn(17)); ty += 22
    if "inset" in f: d.text((44, ty), "detalhe: " + f["inset"][2], fill=INK, font=fn(17)); ty += 22
    for line in wrap(d, f["ref"], fn(15), rw): d.text((44, ty), line, fill=SUB, font=fn(15)); ty += 18
    for line in wrap(d, f["refnota"], fn(15), rw): d.text((44, ty), line, fill=SUB, font=fn(15)); ty += 18
    # perfil e 3/4
    orto, tres, js = perfil(arma); x2 = 30 + rw + 40; aw = W - x2 - 30
    d.rectangle((x2, y1, W - 30, y1 + R1), fill=PANEL)
    t3, _ = fit(tres, 380, R1 - 60); o2, s = fit(orto, aw - t3.width - 40, R1 - 50)
    sh.paste(o2, (x2 + 10, y1 + 40 + (R1 - 50 - o2.height) // 2)); sh.paste(t3, (W - 40 - t3.width, y1 + 40))
    d.text((x2 + 14, y1 + 8), "Perfil em escala (régua em 10 cm)" + ("" if s > 0.99 else f" — reduzido a {s * 100:.0f}%"), fill=INK, font=fn(20, True))
    d.text((W - 40 - t3.width, y1 + 8), "Vista 3/4", fill=INK, font=fn(20, True))
    # poses
    y2 = Hh + R1 + 20; d.text((40, y2 + 8), "No Hunter real (GLB hunter_pve_v01, 1,75 m, sem armadura) — uso, guardada, furtividade e carroça", fill=INK, font=fn(24, True))
    po = Image.open(os.path.join(OUT, f"poses-{arma}.png")).convert("RGB"); sh.paste(po, (0, y2 + LB))
    for i, (t, n) in enumerate(zip(f["poses"], f["notas"])):
        x = i * 460 + 14; d.rectangle((x - 6, y2 + LB + 8, x + d.textlength(t, font=fn(21, True)) + 8, y2 + LB + 38), fill=PAPER)
        d.text((x, y2 + LB + 10), t, fill=INK, font=fn(21, True))
        d.rectangle((x - 6, y2 + LB + PH - 36, x + d.textlength(n, font=fn(17)) + 8, y2 + LB + PH - 8), fill=PAPER)
        d.text((x, y2 + LB + PH - 33), n, fill=SUB, font=fn(17))
    for i in range(1, 5): d.line((i * 460, y2 + LB, i * 460, y2 + LB + PH), fill=PAPER, width=4)
    # paleta
    y3 = y2 + LB + PH + 16; d.text((40, y3), "Paleta tirada das referências da criatura (amostrada nos renders reais)", fill=INK, font=fn(22, True))
    pal = js["paleta"]; x = 40; yy = y3 + 40
    for p in pal:
        tw = d.textlength(p["nome"], font=fn(16)) + 56
        if x + tw > W - 40: x = 40; yy += 40
        d.rectangle((x, yy, x + 30, yy + 30), fill=p["hex"], outline=INK); d.text((x + 38, yy + 6), p["nome"], fill=INK, font=fn(16)); x += tw + 14
    d.text((40, yy + 56), "Gerado por docs/planejamento/arsenal-hunters/fonte/ (three.js + Playwright, GLBs reais do repositório). Dano, alcance, peso, tempos e custos: PENDENTES de aprovação.", fill=SUB, font=fn(17))
    sh = sh.crop((0, 0, W, min(H, yy + 100)))
    return sh

def salvar(im, nome):
    p = os.path.join(SAIDA, nome); im.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(p, optimize=True)
    print(nome, im.size, os.path.getsize(p))

ordem = ["espadao", "katana", "espada_escudo", "arco", "besta", "canhao"]
nomes = {"espadao": "01-placarraiz-espadao-raizauro", "katana": "02-foicarra-katana-varrisco", "espada_escudo": "03-guarda-torva-espada-escudo-torvardo", "arco": "04-mantarco-arco-arraia", "besta": "05-escarvesta-besta-escarvao", "canhao": "06-bocarruva-canhao-garruva"}
for a in ordem: salvar(ficha(a, FICHAS[a]), f"prancha-{nomes[a]}.png")

# ---- escala comum (todos os perfis a 270 px/m)
lin = []
for a in ordem:
    im = Image.open(os.path.join(OUT, f"perfil-{a}.png")).convert("RGB"); js = json.load(open(os.path.join(OUT, f"perfil-{a}.json")))
    c = js["regua"]["caixas"][0]["px"]; lin.append((a, im.crop((c[0] - 6, c[1] - 6, c[2] + 6, c[3] + 6)), js["regua"]["caixas"][0]))
    if a == "espada_escudo":
        c2 = js["regua"]["caixas"][1]["px"]; lin.append(("escudo", im.crop((c2[0] - 6, c2[1] - 6, c2[2] + 6, c2[3] + 6)), js["regua"]["caixas"][1]))
rot = {"espadao": ("Placarraiz", "espadão"), "katana": ("Foiçarra", "katana"), "espada_escudo": ("Guarda-Torva", "espada"), "escudo": ("Guarda-Torva", "escudo, de frente"),
       "arco": ("Mantarco", "arco"), "besta": ("Escarvesta", "besta, lateral"), "canhao": ("Bocarruva", "canhão, lateral")}
def medida(a, c):
    L = c["max"][0] - c["min"][0]; H = c["max"][1] - c["min"][1]
    t = f"{L:.2f} × {H:.2f} m" if a == "escudo" else f"{L:.2f} m"
    return t.replace(".", ",")
Wc = 1500; s = 0.5; Hc = 90 + sum(max(int(im.height * s), 84) + 46 for _, im, _ in lin) + 70
sh = Image.new("RGB", (Wc, Hc), PAPER); d = ImageDraw.Draw(sh)
d.text((30, 20), "As seis armas na mesma escala (270 px por metro) — esboço conceitual", fill=INK, font=fn(30, True))
y = 90; x0 = 330
for a, im, c in lin:
    im2 = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    d.text((30, y + 6), rot[a][0], fill=INK, font=fn(20, True)); d.text((30, y + 32), rot[a][1], fill=INK, font=fn(18)); d.text((30, y + 56), medida(a, c), fill=SUB, font=fn(18))
    sh.paste(im2, (x0, y)); y += max(im2.height, 84) + 46
d.line((x0, y, x0 + 270 * 1.5, y), fill=INK, width=2)
for k in range(16):
    xx = x0 + k * 27; d.line((xx, y, xx, y + (12 if k % 5 == 0 else 6)), fill=INK, width=2)
    if k % 5 == 0: d.text((xx - 14, y + 14), f"{k / 10:.1f}".replace(".", ","), fill=INK, font=fn(16))
d.text((x0 + 430, y + 2), "m — Hunter PvE v01: 1,75 m", fill=SUB, font=fn(16))
salvar(sh, "escala-comum-seis-armas.png")

# ---- leitura na câmera real
c22 = Image.open(os.path.join(OUT, "camera-22.png")).convert("RGB").crop((520, 440, 1400, 640))
c50 = Image.open(os.path.join(OUT, "camera-50.png")).convert("RGB").crop((760, 495, 1160, 585))
z22 = c22.resize((c22.width * 2, c22.height * 2), Image.NEAREST)
Wc = 1840; Hc = 120 + c22.height + 70 + c50.height + 70 + z22.height + 80
sh = Image.new("RGB", (Wc, Hc), PAPER); d = ImageDraw.Draw(sh)
d.text((30, 18), "Leitura na câmera do cliente V04.2 — FOV 50°, yaw π/4, pitch 0,5 rad, mira 1,2 m acima do alvo, 1920×1080", fill=INK, font=fn(26, True))
d.text((30, 58), "Recortes em pixels nativos. Ordem: espadão · katana · espada e escudo · arco · besta · canhão. Terreno e luz simplificados; Hunter sem armadura.", fill=SUB, font=fn(19))
y = 110; d.text((30, y), "Distância padrão 22 m (Hunter ≈ 84 px de altura)", fill=INK, font=fn(20, True)); sh.paste(c22, (30, y + 32)); y += 32 + c22.height + 28
d.text((30, y), "50 m — enquadramento de combate a ~25 m da criatura (25 × 1,6 + 10), Hunter ≈ 36 px", fill=INK, font=fn(20, True)); sh.paste(c50, (30, y + 32)); y += 32 + c50.height + 28
d.text((30, y), "22 m ampliado 2× (vizinho mais próximo, sem suavização)", fill=INK, font=fn(20, True)); sh.paste(z22, (30, y + 32))
salvar(sh, "leitura-camera-jogo.png")

# ---- silhuetas
si = Image.open(os.path.join(OUT, "silhuetas.png")).convert("RGB"); Wc = si.width; sh = Image.new("RGB", (Wc, si.height + 150), "white"); d = ImageDraw.Draw(sh)
d.text((30, 18), "Silhuetas no ângulo da câmera do jogo (ortográfica, yaw π/4, pitch 0,5)", fill=INK, font=fn(28, True))
sh.paste(si, (0, 70)); d.text((30, 80), "Em uso", fill=SUB, font=fn(22, True)); d.text((30, 70 + si.height // 2 + 6), "Guardadas, caminhando", fill=SUB, font=fn(22, True))
labs = ["espadão", "katana", "espada e escudo", "arco", "besta", "canhão"]
for i, t in enumerate(labs):
    x = int(Wc / 2 + (i - 2.5) * 2.3 * (Wc / (2 * 2.3 * 3.0))); d.text((x - d.textlength(t, font=fn(22)) / 2, si.height + 90), t, fill=INK, font=fn(22))
salvar(sh, "silhuetas-camera-jogo.png")
