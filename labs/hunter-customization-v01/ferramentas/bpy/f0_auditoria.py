"""F0: importa o V05, mede, reexporta pelo Blender 5.3, reimporta e compara; renderiza a lâmina de referência.
Uso: blender -b -P f0_auditoria.py -- <pasta_saida_rascunho>"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import wh

saida = wh.args()[0]
wh.limpar()
objs = wh.importar(wh.V05)
arm = next(o for o in objs if o.type == 'ARMATURE')
malha = next(o for o in objs if o.type == 'MESH')


def resumo():
    a = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    m = next(o for o in bpy.data.objects if o.type == 'MESH')
    dg = bpy.context.evaluated_depsgraph_get()
    me = m.evaluated_get(dg).to_mesh()
    me.calc_loop_triangles()
    return {
        'ossos': [b.name for b in a.data.bones],
        'pais': {b.name: (b.parent.name if b.parent else None) for b in a.data.bones},
        'cabeca_osso': {b.name: [round(v, 4) for v in b.head_local] for b in a.data.bones},
        'triangulos': len(me.loop_triangles),
        'vertices': len(me.vertices),
        'acoes': sorted(x.name for x in bpy.data.actions),
        'grupos': sorted(g.name for g in m.vertex_groups),
        'pos': sorted(tuple(round(c, 4) for c in v.co) for v in me.vertices),
    }


r0 = resumo()
reexp = os.path.join(saida, 'v05_reexport_b53.glb')
sha = wh.exportar(reexp, animacoes=True)
wh.limpar()
wh.importar(reexp)
r1 = resumo()

rel = {
    'v05_sha256': wh.sha256(wh.V05),
    'blender': bpy.app.version_string,
    'importado': {k: (len(v) if isinstance(v, (list, dict)) else v) for k, v in r0.items()},
    'reexport_sha256': sha,
    'reexport_bytes': os.path.getsize(reexp),
    'iguais': {k: r0[k] == r1[k] for k in r0},
}
wh.salvar_json(os.path.join(saida, 'f0_blender.json'), rel)

# lâmina de referência do V05 em pose de bind
wh.limpar()
wh.importar(wh.V05)
wh.pose_repouso()
wh.lamina(os.path.join(saida, 'v05_lamina.png'))
print('F0OK', rel['iguais'])
