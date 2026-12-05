"""F3 / agentes 03A e 03B: lâminas dos cabelos e barbas a partir dos GLBs exportados e reimportados (wh.importar),
sobre a base (.blend fonte, mesma geometria do base-parametrica_v01_lod0.glb, com a textura de prévia do corpo).
Uso: blender -b --factory-startup -P cabelo_laminas.py -- [estilos|todos|barbas|tudo] [ids...]
- renders/cabelos/<id>.png: frente, perfil, costas e três-quartos (castanho claro) e, embaixo, a fileira das 9
  cores de renders/cabelos/cores_9.json (rampa de src/aparencia/cor.js sobre a luminância da textura capilar),
  cada uma com a faixa da cor média da rampa;
- renders/cabelos/todos_m.png e todos_f.png: todos os penteados do sexo (mais os unissex), três-quartos e costas;
- renders/barbas/todas.png: linha 0 sem barba, depois as 15 barbas sobre 6 rostos extremos de rostos.json (sexo
  masculino); ordem em renders/barbas/todas_ordem.json."""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import wh
import cabelo_render as CR

FAIXA_COR = 14


def carregar_base():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(wh.LAB, 'base', 'base-parametrica_v01_fonte.blend'))
    base = bpy.data.objects['HunterBase']
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o is not base:
            bpy.data.objects.remove(o)
    wh.pose_repouso()
    CR.cena()
    return base


def pesos(base, ob, p, feminino):
    p = dict(p); p['corpo_sexo_feminino'] = 1.0 if feminino else 0.0
    for alvo in (base, ob):
        if alvo is None or not alvo.data.shape_keys:
            continue
        for k in alvo.data.shape_keys.key_blocks[1:]:
            k.value = float(p.get(k.name, 0.0))
    wh.previa_sexo(feminino)


def importar(cat, id_, lod='lod0'):
    novos = wh.importar(os.path.join(wh.LAB, cat, id_, f'{id_}_{lod}.glb'))
    wh.pose_repouso()
    ob = next(o for o in novos if o.type == 'MESH')
    return ob, novos


def remover(novos):
    for o in novos:
        bpy.data.objects.remove(o)


def manifesto(cat, id_):
    return json.load(open(os.path.join(wh.LAB, cat, id_, 'manifest.json'), encoding='utf-8'))


def lamina_estilo(base, id_, cores):
    man = manifesto('cabelos', id_)
    ob, novos = importar('cabelos', id_)
    pesos(base, ob, {}, man['sexo'] == 'f')
    CR.escala_u(ob, man['escalaUV'])
    zc, esc = man.get('enquadrar', (1.57, 0.42))
    claro = next(c for c in cores if c['id'] == 'castanho_claro')
    CR.aplicar(ob, CR.textura_colorida(man['familia'], claro))
    topo = np.concatenate(CR.vistas((0, 90, 180, 35), zc, esc, 360), 1)
    tiles = []
    for c in cores:
        CR.aplicar(ob, CR.textura_colorida(man['familia'], c))
        t = CR.vistas((35,), zc, esc, 160)[0]
        r = np.array(c['rampa'], np.float32).reshape(32, 4)[16, :3] / 255.0
        tiles.append(np.concatenate([CR.faixa(r, FAIXA_COR, 160), t], 0))  # PNG de 8 bits: valores sRGB crus
    baixo = np.concatenate(tiles, 1)
    CR.salvar(np.concatenate([baixo, topo], 0), os.path.join(wh.LAB, 'renders', 'cabelos', id_ + '.png'))
    remover(novos)


def lamina_todos(base, sexo, ids, cores):
    claro = next(c for c in cores if c['id'] == 'castanho_claro')
    tiles = []
    for id_ in ids:
        man = manifesto('cabelos', id_)
        ob, novos = importar('cabelos', id_)
        pesos(base, ob, {}, sexo == 'f')
        CR.escala_u(ob, man['escalaUV'])
        CR.aplicar(ob, CR.textura_colorida(man['familia'], claro))
        tiles.append(np.concatenate(CR.vistas((35, 215), 1.52, 0.56, 240), 1))
        remover(novos)
    cols = 4
    while len(tiles) % cols:
        tiles.append(np.ones_like(tiles[0]))
    linhas = [np.concatenate(tiles[i:i + cols], 1) for i in range(0, len(tiles), cols)]
    CR.salvar(np.concatenate(linhas[::-1], 0), os.path.join(wh.LAB, 'renders', 'cabelos', f'todos_{sexo}.png'))
    return ids


def rostos_extremos(n=6):
    rs = json.load(open(os.path.join(wh.LAB, 'catalogos', 'rostos.json'), encoding='utf-8'))['itens']
    chave = lambda r: -float(np.linalg.norm(list(r['pesosMorph'].values()) or [0]))
    return sorted(rs, key=lambda r: (chave(r), r['id']))[:n]


def lamina_barbas(base, ids, cores):
    rostos = rostos_extremos()
    cor = next(c for c in cores if c['id'] == 'castanho_escuro')
    lado, zc, esc = 200, 1.45, 0.36
    linhas = []
    pesos(base, None, {}, False)
    linha = []
    for r in rostos:
        pesos(base, None, r['pesosMorph'], False)
        linha.append(CR.vistas((30,), zc, esc, lado)[0])
    linhas.append(np.concatenate(linha, 1))
    for id_ in ids:
        man = manifesto('barbas', id_)
        ob, novos = importar('barbas', id_)
        CR.escala_u(ob, man['escalaUV'])
        CR.aplicar(ob, CR.textura_colorida('barba', cor))
        linha = []
        for r in rostos:
            pesos(base, ob, r['pesosMorph'], False)
            linha.append(CR.vistas((30,), zc, esc, lado)[0])
        linhas.append(np.concatenate(linha, 1))
        remover(novos)
    CR.salvar(np.concatenate(linhas[::-1], 0), os.path.join(wh.LAB, 'renders', 'barbas', 'todas.png'))
    wh.salvar_json(os.path.join(wh.LAB, 'renders', 'barbas', 'todas_ordem.json'),
                   {'linhas': ['sem_barba'] + ids, 'colunas': [r['id'] for r in rostos],
                    'criterio': 'os 6 rostos de maior norma dos pesos de morph; sexo masculino; cor castanho_escuro (rampa de cor.js) sobre texturas/materiais/barba.png',
                    'vista': 'três-quartos (30°), GLB lod0 reimportado'})


def main():
    a = wh.args() or ['tudo']
    modo, ids = a[0], a[1:]
    cores = CR.cores()
    base = carregar_base()
    cab = sorted(d for d in os.listdir(os.path.join(wh.LAB, 'cabelos')) if d.startswith('cab_'))
    if modo in ('estilos', 'tudo'):
        for id_ in (ids or cab):
            lamina_estilo(base, id_, cores)
            print('[lamina]', id_, flush=True)
    if modo in ('todos', 'tudo'):
        ordem = {}
        bases = [i for i in cab if '_sob_capacete_' not in i]
        for sx in ('m', 'f'):
            sel = [i for i in bases if i.startswith(f'cab_{sx}_')] + [i for i in bases if i.startswith('cab_u_')]
            ordem[f'todos_{sx}'] = lamina_todos(base, sx, sel, cores)
            print('[todos]', sx, len(sel), flush=True)
        wh.salvar_json(os.path.join(wh.LAB, 'renders', 'cabelos', 'todos_ordem.json'),
                       {'ordem': ordem, 'grade': '4 colunas, da esquerda para a direita e de cima para baixo; cada célula: três-quartos e costas',
                        'cor': 'castanho_claro', 'fonte': 'GLB lod0 reimportado'})
    if modo in ('barbas', 'tudo'):
        bar = sorted(d for d in os.listdir(os.path.join(wh.LAB, 'barbas')) if d.startswith('bar_'))
        lamina_barbas(base, ids or bar, cores)
        print('[barbas]', len(bar), flush=True)


if __name__ == '__main__':
    main()
