"""F3 / agentes 03A e 03B: monta catalogos/cabelos.json (categoria penteados) e catalogos/barbas.json a partir dos
manifestos (cabelos/<id>/manifest.json, barbas/<id>/manifest.json) e de relatorios/tecnico/03-encaixe.json
(regioesOcultas medidas). Python puro, sem Blender: py ferramentas/bpy/cabelo_catalogo.py"""
import json, os

LAB = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def ler(p):
    with open(os.path.join(LAB, p), encoding='utf-8') as f:
        return json.load(f)


def salvar(p, d):
    with open(os.path.join(LAB, p), 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')


COMPRIMENTO = {'cabelo_curto': 'curto', 'cabelo_medio': 'medio', 'cabelo_longo': 'longo'}


def item(cat, man, enc):
    id_ = man['id']
    pasta = f'{cat}/{id_}/'
    it = {'id': id_, 'nome': man['nome'], 'peso': man.get('peso', 1), 'sexo': man['sexo'],
          'slot': 'penteado' if cat == 'cabelos' else 'barba',
          'lod0': pasta + man['lods']['lod0']['arquivo'], 'lod1': pasta + man['lods']['lod1']['arquivo'],
          'sha256': {k: man['lods'][k]['sha256'] for k in ('lod0', 'lod1')},
          'triangulos': dict(man['triangulos']),
          'regioesOcultas': enc.get(id_, {}).get('regioesOcultas', []),
          'materiais': {man['material']: man['familia']}}
    if cat == 'cabelos':
        tags = ['cabelo', f"volume-cabelo:{man['volume']}", f"comprimento-cabelo:{COMPRIMENTO[man['orcamento']]}"]
        if man.get('rente'):
            tags.append('rente')
        if man.get('sobCapacete'):
            tags.append('sob-capacete')
        it['tags'] = tags
        it['texturas'] = man['texturas']
        if man.get('varianteSobCapacete'):
            it['varianteSobCapacete'] = man['varianteSobCapacete']
        if man.get('sobCapacete'):
            it['base'] = man['base']
    else:
        it['tags'] = ['barba', f"comprimento-barba:{man['comprimento']}"]
    it['subregioes'] = man['lods']['lod0']['subregioes']
    return it


def main():
    enc = ler('relatorios/tecnico/03-encaixe.json')
    for cat, nome, categoria, nota in (
            ('cabelos', 'catalogos/cabelos.json', 'penteados',
             'Gerado por ferramentas/bpy/cabelo_catalogo.py a partir dos manifestos. regioesOcultas medida em '
             '03-encaixe.json: [1] só quando todo o couro cabeludo (região 1) fica sob o cabelo. Variantes '
             '"_sob_capacete_" têm peso 0 (não sorteadas): são escolhidas pelo capacete com politicaCabelo '
             'variante_sob_capacete pelo campo varianteSobCapacete do penteado base.'),
            ('barbas', 'catalogos/barbas.json', 'barbas',
             'Gerado por ferramentas/bpy/cabelo_catalogo.py a partir dos manifestos. Barbas não ocultam a região 0 '
             '(rosto): cobrem só parte dela.')):
        e = enc.get(cat, {}).get('itens', {})
        pasta = os.path.join(LAB, cat)
        ids = sorted(d for d in os.listdir(pasta) if os.path.isfile(os.path.join(pasta, d, 'manifest.json')))
        itens = [item(cat, ler(f'{cat}/{i}/manifest.json'), e) for i in ids]
        salvar(nome, {'categoria': categoria, 'versao': '1.0.0', 'notas': nota, 'itens': itens})
        print(nome, len(itens))


if __name__ == '__main__':
    main()
