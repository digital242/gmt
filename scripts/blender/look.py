"""A studio picture of whatever has been built, to judge it by."""
import bpy, math
from mathutils import Vector
from kit import lin
def shoot(k, path, coat, r=(640, 400), at=(0, 0.52, 0.02), eye=(-2.6, 1.05, 1.55), lens=50):
    sc = bpy.context.scene; mats = {}; col = [*lin(coat), 1]
    for q in k.obs:
        key = (q['mat'], q['hex'])
        if key not in mats:
            m = bpy.data.materials.new('x'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; mats[key] = m; b.inputs['Base Color'].default_value = col if q['mat'] == 'coat' else [*lin(k.coat2), 1] if q['mat'] == 'coat2' else [*lin(q['hex']), 1]; t = q['mat']; b.inputs['Roughness'].default_value = {'coat': 0.25, 'coat2': 0.25, 'visor': 0.08, 'paint': 0.3, 'chrome': 0.14, 'dark': 0.6, 'rubber': 0.8, 'leather': 0.5, 'lamp': 0.1, 'red': 0.2, 'glass': 0.05, 'led': 0.1, 'cloth': 0.9, 'wood': 0.45, 'gold': 0.24, 'gem': 0.12, 'steel': 0.25}.get(t, 0.8); b.inputs['Metallic'].default_value = 1 if t in ('chrome', 'gold', 'steel') else 0
            if t in ('coat', 'coat2', 'paint'): b.inputs['Coat Weight'].default_value = 1
            if t == 'led': b.inputs['Emission Color'].default_value = [*lin(q['hex']), 1]; b.inputs['Emission Strength'].default_value = 5
            if t == 'glass': b.inputs['Alpha'].default_value = 0.72; b.inputs['Base Color'].default_value = (0.012, 0.014, 0.016, 1)
        q['o'].data.materials.clear(); q['o'].data.materials.append(mats[key])
        for p in q['o'].data.polygons: p.use_smooth = True
        q['o'].data.set_sharp_from_angle(angle=math.radians(q['angle']))
    for c in getattr(k, 'knives', []): c.hide_render = True
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.65, 0.7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75; sc.world = w; fl = bpy.data.meshes.new('f'); fz = getattr(k, 'floor', 0); fl.from_pydata([(-30, -30, fz), (30, -30, fz), (30, 30, fz), (-30, 30, fz)], [], [(0, 1, 2, 3)]); f = bpy.data.objects.new('f', fl); sc.collection.objects.link(f); extra = [f]
    for p, e, s in (((-3, -2, 4), 260, 2.5), ((2, 3, 3), 120, 2)): L = bpy.data.lights.new('a', 'AREA'); L.energy = e; L.size = s; o = bpy.data.objects.new('a', L); o.location = p; o.rotation_euler = (Vector((0, 0, 0.4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); extra.append(o)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.lens = lens; c.location = (eye[0], -eye[2], eye[1]); c.rotation_euler = (Vector((at[0], -at[2], at[1])) - c.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(c); sc.camera = c; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = r; sc.render.filepath = path; sc.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
    for o in [*extra, c]: bpy.data.objects.remove(o)
