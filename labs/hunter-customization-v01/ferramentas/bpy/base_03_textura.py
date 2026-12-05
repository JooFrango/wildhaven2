"""F2 / Base Paramétrica V01, passo 3: converte o bake do V05 na textura de dados do corpo (contrato cor.json).
R = luminância relativa à pele (0,5 = tom médio da rampa), G = variação, B = sub-slot (0 pele, 0,25 lábios, 0,5 olhos, 0,75 roupa íntima, 1 faixa peitoral).
Sobrancelhas do V05 saem da pele: viram decalque com a cor do pelo (preset 'sob_v05').
Também gera a prévia colorida no tom âncora do V05, usada no GLB e nos renders.
Uso: blender -b -P base_03_textura.py -- <pasta_rascunho> <saida_dados.png> <saida_previa.png> <relatorio.json>"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import wh

rasc, out_dados, out_previa, out_rel = wh.args()[:4]
REG = json.load(open(os.path.join(wh.LAB, 'contratos', 'regioes.json'), encoding='utf-8'))
N = REG['regioes']
TAM = 512

img = bpy.data.images.load(os.path.join(rasc, 'bake_v05.png'))
rgb = np.array(img.pixels[:], np.float32).reshape(TAM, TAM, 4)[..., :3]  # linha 0 = v=0 (baixo)
mp = np.load(os.path.join(rasc, 'mapas_texel.npz'))
pos, reg = mp['pos'], mp['reg']
valido = reg >= 0

lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
Y = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
r = lambda nome: reg == N.index(nome)

def dilatar(m, n=1):
    for _ in range(n):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m

# roupa íntima: escura e marrom, só na pelve e no alto das coxas
zona_sunga = r('pelve') | r('coxa_alta_e') | r('coxa_alta_d')
pele_ref = np.median(Y[valido & ~zona_sunga])
sunga = zona_sunga & (Y < 0.45 * pele_ref)
sunga = dilatar(sunga, 1) & zona_sunga & (Y < 0.7 * pele_ref)

# rosto: olhos (esclera clara ou íris com azul relativo alto), lábios (avermelhados) e sobrancelhas (escuras acima dos olhos)
rosto = r('rosto')
z = pos[..., 2]
sat = rgb.max(-1) - rgb.min(-1)
pele_rgb = np.median(rgb[valido & ~zona_sunga & ~rosto], 0)
dif = np.linalg.norm(rgb - pele_rgb, axis=-1)
banda_olho = rosto & (z > 1.52) & (z < 1.575)
esclera = banda_olho & (Y > 1.15 * pele_ref) & (sat < 0.25)
iris = banda_olho & (rgb[..., 2] > rgb[..., 0] * 0.8) & (dif > 0.15)
olho = dilatar(esclera | iris, 1) & banda_olho & ((dif > 0.12) | esclera)
sobr = rosto & (z >= 1.565) & (z < 1.62) & (Y < 0.72 * pele_ref) & ~olho
banda_boca = rosto & (z > 1.445) & (z < 1.49) & (np.abs(pos[..., 0]) < 0.03)
labio_cor = banda_boca & (rgb[..., 0] - rgb[..., 1] > (pele_rgb[0] - pele_rgb[1]) + 0.03)
labio = dilatar(labio_cor, 2) & banda_boca

# R: luminância relativa (0,5 = pele média).
R = np.clip(0.5 * Y / pele_ref, 0, 1)
x = pos[..., 0]
# limpa traços originais do rosto (olhos, sobrancelhas, boca) com a pele média local, para repintar em resolução própria
limpar = dilatar(sobr, 2) | dilatar(olho, 2) | (banda_boca & (Y < 0.9 * pele_ref))
limpar &= rosto
pele_rosto = np.median(R[rosto & ~limpar])
R[limpar] = pele_rosto
R[sunga] = np.clip(0.5 * Y[sunga] / np.median(Y[sunga]), 0, 1)
B = np.zeros_like(R)
B[sunga] = 0.75
PT = REG['uv']['pinturaRosto']
marcos = {}
# olhos: amêndoa de esclera, íris com aro escuro, pupila e linha da pálpebra
for s_, lado in ((1, 'e'), (-1, 'd')):
    m = (esclera | iris) & (np.sign(x) == s_)
    cx, cz = float(pos[m][:, 0].mean()), float(pos[m][:, 2].mean())
    marcos['olho_' + lado] = [cx, cz]
    dx = (x - cx) / PT['olhoMeiaLargura']; dz = (z - cz) / PT['olhoMeiaAltura']
    amendoa = rosto & (dx ** 2 + (dz / (1 - 0.35 * dx ** 2 + 1e-6)) ** 2 < 1)
    ri = np.sqrt((x - cx) ** 2 + (z - cz) ** 2)
    iris_m = amendoa & (ri < PT['irisRaio'])
    pal = rosto & (np.abs(dx) < 1.08) & (dz > 0.75 * (1 - 0.4 * dx ** 2)) & (dz < 1.35 * (1 - 0.3 * dx ** 2))
    R[pal] = R[pal] * 0.45
    R[amendoa] = 0.97; B[amendoa] = 0.5
    R[iris_m] = 0.30 + 0.30 * (1 - ri[iris_m] / PT['irisRaio'])
    R[iris_m & (ri > 0.82 * PT['irisRaio'])] = 0.22
    R[iris_m & (ri < PT['pupilaRaio'])] = 0.04
# boca: lábios superior e inferior, linha da boca
mb = banda_boca & (Y < 0.85 * pele_ref)
mx, mz = 0.0, float(pos[mb][:, 2].mean()) if mb.any() else 1.465
marcos['boca'] = [mx, mz]
dx = (x - mx) / PT['bocaMeiaLargura']; dz = (z - mz) / PT['labioAltura']
forma = 1 - dx ** 2
sup = rosto & (dz >= 0) & (dz < 1.0 * forma) & (np.abs(dx) < 1)
inf = rosto & (dz < 0) & (dz > -1.4 * forma) & (np.abs(dx) < 1)
R[sup] = pele_rosto * 0.86; R[inf] = pele_rosto * (0.95 + 0.1 * (1 + dz[inf] / 1.4))
B[sup | inf] = 0.25
linha = rosto & (np.abs(dz) < 0.22) & (np.abs(dx) < 1.02)
R[linha] = pele_rosto * 0.42
# G: variação de alta frequência da pele (detalhe do V05), centrada em 0,5
from_blur = R.copy()
for _ in range(3):
    from_blur = (from_blur + np.roll(from_blur, 1, 0) + np.roll(from_blur, -1, 0) + np.roll(from_blur, 1, 1) + np.roll(from_blur, -1, 1)) / 5
G = np.clip(0.5 + 2.0 * (R - from_blur), 0, 1)

# preenchimento das margens (fora das ilhas) com o vizinho válido, para não sangrar no mipmap
def preencher(c, m, n=6):
    c = c.copy(); m = m.copy()
    for _ in range(n):
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            vz = np.roll(np.roll(m, dy, 0), dx, 1) & ~m
            c[vz] = np.roll(np.roll(c, dy, 0), dx, 1)[vz]
            m = m | vz
    return c
mask_bake = valido | (rgb.sum(-1) > 0.01)
R, G, B = (preencher(c, valido) for c in (R, G, B))
B = np.round(B * 4) / 4  # sub-slot é discreto (quartos)

def salvar(arr, caminho):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(os.path.basename(caminho), w, h, alpha=True)
    rgba = np.concatenate([arr, np.ones((h, w, 1), np.float32)], -1) if arr.shape[-1] == 3 else arr
    im.pixels = rgba.ravel()
    im.filepath_raw = caminho; im.file_format = 'PNG'
    im.save()

# B = 1,0: faixa peitoral (o shader só a pinta como roupa íntima no sexo feminino; senão é pele)
FX = REG['uv']['faixaPeitoral']
tronco_sup = r('peito') | r('costas_alta') | r('abdomen') | r('costas_baixa')
faixa = tronco_sup & (z > FX['zmin']) & (z < FX['zmax'])
B[faixa & (B == 0)] = 1.0
salvar(np.stack([R, G, B], -1), out_dados)

# prévia: rampa simples ancorada na cor média de pele do V05 (só para visualização, a rampa oficial é a de cor.js)
def rampa(cor, l):
    cor = np.asarray(cor, np.float32)
    return np.clip(cor * (l[..., None] / 0.5) ** 1.0, 0, 1)
pele_lin = np.median(lin[valido & ~zona_sunga & ~rosto], 0)
sunga_lin = np.median(lin[sunga], 0)
prev = rampa(pele_lin, R)
prev[sunga] = rampa(sunga_lin, R[sunga])
olhoB = np.abs(B - 0.5) < 0.01
prev[olhoB] = rampa(np.array([0.10, 0.16, 0.10]), R[olhoB])
prev[olhoB & (R > 0.9)] = 0.80
labB = np.abs(B - 0.25) < 0.01
prev[labB] = rampa(pele_lin * np.array([1.08, 0.80, 0.78]), R[labB])
prev = preencher(prev, valido)
prev = np.where(prev <= 0.0031308, prev * 12.92, 1.055 * np.power(np.clip(prev, 0, 1), 1 / 2.4) - 0.055)
salvar(prev.astype(np.float32), out_previa)
# prévia feminina: a faixa peitoral com a cor da roupa íntima (só para renders e GLB de prévia)
prev_f = prev.copy()
fx = preencher(faixa.astype(np.float32), valido) > 0.5
cor_f = rampa(sunga_lin, np.clip(R[fx] * 0 + 0.5 + (G[fx] - 0.5) * 0.5, 0, 1))
prev_f[fx] = np.where(cor_f <= 0.0031308, cor_f * 12.92, 1.055 * np.power(np.clip(cor_f, 0, 1), 1 / 2.4) - 0.055)
salvar(prev_f.astype(np.float32), out_previa.replace('.png', '_f.png'))

# correlação com o detalhe do V05 na pele (portão do agente 04: >= 0,9)
pele_m = valido & ~zona_sunga & ~rosto
corr = float(np.corrcoef(R[pele_m], Y[pele_m])[0, 1])
rel = {'peleReferenciaY': float(pele_ref), 'corPeleV05_sRGB': [round(float(c), 4) for c in pele_rgb],
       'texels': {'sunga': int(sunga.sum()), 'esclera': int(esclera.sum()), 'iris': int((iris & ~esclera).sum()),
                  'labio': int(labio.sum()), 'sobrancelhaRemovida': int(sobr.sum())}, 'marcosRosto': marcos,
       'correlacaoLuminanciaV05': round(corr, 4)}
wh.salvar_json(out_rel, rel)
print('BASE03', json.dumps(rel))
