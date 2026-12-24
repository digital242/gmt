"""How much of the sky each point of a person can see, worked out in Blender: the soft dark under the chin, in the folds, between
fingers. Usage: python scripts/blender/shade.py OUT name name ...   then: node scripts/shade.mjs OUT"""
import bpy, sys, os, numpy as np
OUT, NAMES = sys.argv[1], sys.argv[2:]; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
for name in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '../../public/models', name + '.glb')); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = 0.22; pos, val = [], []
    obs = [o for o in s.objects if o.type == 'MESH' and len(o.data.vertices) > 60 and o.data.color_attributes]
    for o in s.objects:
        if o.type == 'MESH' and o not in obs: o.hide_render = True
    for o in obs:
        o.modifiers.clear(); w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; a = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; o.data.color_attributes.render_color_index = list(o.data.color_attributes).index(a)
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); c = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', c); p = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', p); p = p.reshape(-1, 3); pos.append(np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)); val.append(c.reshape(-1, 4)[:, 0])
    np.concatenate([np.concatenate(pos), np.concatenate(val)[:, None]], 1).astype('<f4').tofile(os.path.join(OUT, name + '.f32')); print(name, sum(map(len, val)), 'mean', round(float(np.concatenate(val).mean()), 3), flush=True)
