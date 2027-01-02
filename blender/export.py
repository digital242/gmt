# Takes every object out of models.blend, just as it is there, and packs it for the game. Change a model in Blender, save, run this again.
# blender -b blender/models.blend -P blender/export.py
import bpy, struct, json, os, numpy as np
here = os.path.dirname(os.path.abspath(__file__)); dg = bpy.context.evaluated_depsgraph_get(); head, blob = {}, bytearray()
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); nl = len(me.loops); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', vi); no = np.empty(nl * 3, 'f'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); ao = np.ones(nl * 4, 'f'); at = me.color_attributes.get('AO')
    if at: at.data.foreach_get('color', ao)
    ao = ao.reshape(-1, 4)[:, 0]; P = np.zeros((nl, 8), 'f')
    for p in me.polygons:
        m = o.material_slots[p.material_index].material if o.material_slots else None; b = m.node_tree.nodes.get('Principled BSDF') if m and m.node_tree else None
        v = [*(b.inputs['Base Color'].default_value[:3] if b else (.8, .8, .8)), b.inputs['Roughness'].default_value if b else .6, b.inputs['Metallic'].default_value if b else 0, m.get('tint', 0) if m else 0, m.get('glow', 0) if m else 0, 0]; P[p.loop_start:p.loop_start + p.loop_total] = v
    pos = co[vi]; pos = np.stack([pos[:, 0], pos[:, 2], -pos[:, 1]], 1); nor = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1); scale = float(np.abs(pos).max()) or 1; srgb = np.where(P[:, :3] <= .0031308, P[:, :3] * 12.92, 1.055 * np.power(np.maximum(P[:, :3], 1e-6), 1 / 2.4) - .055)
    a = np.zeros(nl, dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('c', 'u1', 4), ('m', 'u1', 4)]); a['p'][:, :3] = np.round(pos / scale * 32767); a['n'][:, :3] = np.round(nor * 127); a['c'][:, :3] = np.clip(np.round(srgb * 255), 0, 255); a['c'][:, 3] = np.round(np.clip(ao, 0, 1) * 255); a['m'] = np.round(np.clip(P[:, 3:7], 0, 1) * 255); u, inv = np.unique(a, return_inverse=True); tri = np.empty(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('loops', tri); ix = inv.reshape(-1)[tri]; wide = len(u) > 65535
    ix = ix.astype('<u4' if wide else '<u2')
    while len(blob) % 4: blob.append(0)
    head[o.name] = {'at': len(blob), 'n': len(u), 'i': len(ix), 'wide': wide, 's': scale}; blob += u.tobytes(); blob += ix.tobytes()
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); out = os.path.join(here, '..', 'public', 'models.bin'); open(out, 'wb').write(struct.pack('<I', len(h)) + h + blob); print('PACKED', len(head), 'models', len(blob) // 1024, 'KB'); print({k: v['i'] // 3 for k, v in head.items()})
