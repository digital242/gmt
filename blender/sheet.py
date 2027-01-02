# A look at all the models together: blender -b blender/models.blend -P blender/sheet.py -- out.png
import bpy, sys, math
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = False
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'CUDA'; p.get_devices(); [setattr(d, 'use', d.type == 'CUDA') for d in p.devices]; s.cycles.device = 'GPU'
except Exception as e: print(e)
spot = {'tempo.body': (-9, 0), 'truck.body': (-4, 2), 'car': (0, 0), 'taxi': (3.5, 0), 'auto': (6.4, 0), 'bus': (9, 9), 'scooter': (8.6, 0), 'tanker': (1, 9), 'person': (-6.6, -2.4), 'leg': (-6.5, -2.4), 'tree': (-11, 8), 'palm': (14, 6), 'pallet': (-2.4, -2.5), 'forklift': (-4.6, -2.3), 'forks': (-4.6, -2.3), 'lamp': (-7, 8), 'tank': (11, -1)}
for o in s.objects:
    k = o.name.split('.')[0]
    if o.name in spot: o.location = (*spot[o.name], .86 if o.name == 'leg' else 0); o.rotation_euler = (0, 0, math.radians(0 if k in ('tree', 'palm', 'lamp', 'tank') else 28))
    else: o.hide_render = True
import mathutils
for b, z in (('tempo', (1.275, -1.275)), ('truck', (2.72, -2.0))):
    B = bpy.data.objects[b + '.body']
    for q in z:
        for sd in (-1, 1): w = bpy.data.objects[b + ('.dual' if b == 'truck' and q < 0 else '.wheel')].copy(); s.collection.objects.link(w); w.hide_render = False; w.matrix_world = B.matrix_world @ mathutils.Matrix(); bpy.context.view_layer.update(); w.matrix_world = B.matrix_basis @ mathutils.Matrix.Translation((sd * (.95 if b == 'truck' else .72), -q, .46 if b == 'truck' else .33)) @ mathutils.Matrix.Rotation(math.pi if sd < 0 else 0, 4, 'Z')
    for q in ('head', 'tail', 'back', 'inside'): o = bpy.data.objects[f'{b}.{q}']; o.hide_render = q == 'inside'; o.matrix_world = B.matrix_basis
me = bpy.data.meshes.new('g'); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('g', me); s.collection.objects.link(g); m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.3, .3, .3, 1); me.materials.append(m)
w = bpy.data.worlds.new('sky'); w.use_nodes = True; n = w.node_tree.nodes.new('ShaderNodeTexSky'); n.sun_elevation = .7; n.sun_rotation = 2.6; w.node_tree.links.new(n.outputs[0], w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value = .25; s.world = w
c = bpy.data.cameras.new('c'); c.lens = 30; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = (.5, -15, 6.5); o.rotation_euler = (math.radians(70), 0, 0); s.camera = o; s.render.resolution_x, s.render.resolution_y = 1500, 800; s.view_settings.view_transform = 'AgX'; s.render.filepath = sys.argv[-1]; bpy.ops.render.render(write_still=True)
