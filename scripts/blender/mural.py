"""Ink drawings of the cars for the walls of the showroom: outlines found in the shape itself, with flat washes of colour.
Usage: python scripts/blender/mural.py OUT.jpg WIDTH HEIGHT view:car view:car ...   (view: side, front, three)"""
import bpy, sys, os
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter
out, W, H, items = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), [q.split(':') for q in sys.argv[4:]]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
def shot(car, view, w, h):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'public/models/car_{car}.glb'); sc = bpy.context.scene
    import json, re
    D = json.loads(re.sub(r'(\w+):', r'"\1":', re.search(rf'^  {car}: (\{{.*\}}),$', open('src/vehicles/car-data.js').read(), re.M)[1])); wheel = None
    for o in list(sc.objects):
        n = o.name; p = o.parent.name if o.parent else ''
        if '_lo' in n or '_lo' in p: bpy.data.objects.remove(o)
    ws = [o for o in sc.objects if o.type == 'MESH' and ('wheel' in o.name or (o.parent and 'wheel' in o.parent.name))]
    roots = {o if 'wheel' in o.name and not o.parent else (o.parent if o.parent and 'wheel' in o.parent.name else o) for o in ws}
    from math import pi
    from mathutils import Matrix
    for r in roots:
        base = r.matrix_world.copy()
        for z in D['Z']:
            for s in (1, -1):
                for o in ws:
                    c = o.copy(); sc.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((s * D['track'], -z, D['R'])) @ (Matrix.Rotation(pi, 4, 'Z') if s < 0 else Matrix()) @ o.matrix_world
        break
    for o in ws: o.hide_render = True
    for m in bpy.data.materials:
        m.use_nodes = True; T = m.node_tree; T.nodes.clear(); e = T.nodes.new('ShaderNodeEmission'); g = T.nodes.new('ShaderNodeNewGeometry'); a = T.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = (.5, .5, .5); T.links.new(g.outputs['Normal'], a.inputs[0]); T.links.new(a.outputs[0], e.inputs[0]); x = T.nodes.new('ShaderNodeOutputMaterial'); T.links.new(e.outputs[0], x.inputs[0])
    L = D['ends'][1] - D['ends'][0]; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; mid = Vector((0, -(D['ends'][0] + D['ends'][1]) / 2, D['high'] * 0.5))
    if view == 'three': c.data.lens = 85; c.location = mid + Vector((-5.4, -8.6, 1.3)); c.data.sensor_width = 36; c.data.lens = 36 * 10.2 / 5.6
    else: c.data.type = 'ORTHO'; c.data.ortho_scale = L * 1.06 if view == 'side' else 2.4; c.location = mid + (Vector((-12, 0, 0)) if view == 'side' else Vector((0, -12, 0)))
    c.rotation_euler = (mid - c.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.pixel_filter_type = 'BOX'; sc.view_settings.view_transform = 'Raw'; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2; sc.render.image_settings.color_mode = 'RGBA'
    def pic(n): sc.render.filepath = os.path.join(os.environ.get('TMP', '.'), f'mural_{os.getpid()}_{n}.png'); bpy.ops.render.render(write_still=True); return np.asarray(Image.open(sc.render.filepath).convert('RGBA')).astype(float) / 255
    N = pic('n'); tones = dict(coat=(1, 0, 0), paint=(.8, .2, .2), chrome=(.6, .6, .6), dark=(.1, .1, .1), leather=(.3, .2, .1), rubber=(0, 0, .2), lamp=(1, 1, 0), red=(1, 0, 1), glass=(0, 1, 1))
    for m in bpy.data.materials:
        e = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); m.node_tree.links.remove(e.inputs[0].links[0]); e.inputs[0].default_value = (*tones.get(m.name.split('.')[0], (.5, .5, .5)), 1)
    return N, pic('m')
def edges(A, k): return np.clip(sum(np.abs(A - np.roll(A, 2, ax)).sum(-1) for ax in (0, 1)) * k, 0, 1)
def draw(car, view, w, h):
    import cars, cars2
    N, M = shot(car, view, w, h); n = N[..., :3] * 2 - 1; al = N[..., 3]; ink = np.clip(edges(N[..., :3] * al[..., None], 1.5) ** 1.5 * 1.1 + edges(M[..., :3], .9) + edges(al[..., None], 2), 0, 1)
    light = np.clip(n @ np.array([-.45, -.35, .82]), 0, 1); step = np.floor(light * 3.99) / 3; m = M[..., :3]; near = lambda q, t=.05: (np.abs(m - np.array(q)).sum(-1) < t * 3)
    C = np.ones(m.shape); hexa = cars.COAT[car]; coat = np.array([(hexa >> 16) & 255, (hexa >> 8) & 255, hexa & 255]) / 255; body = near((1, 0, 0)); C[body] = (coat * .82 + .18) * (.62 + .5 * step[body][:, None]) + np.where(step[body] > .9, .16, 0)[:, None]
    for q, col in (((0, 1, 1), (.80, .88, .93)), ((.1, .1, .1), (.30, .31, .34)), ((0, 0, .2), (.22, .22, .25)), ((.6, .6, .6), (.82, .84, .87)), ((.8, .2, .2), (.62, .64, .68)), ((1, 1, 0), (1, .95, .72)), ((1, 0, 1), (.86, .16, .14)), ((.3, .2, .1), (.55, .40, .30))): k = near(q); C[k] = np.array(col) * (.78 + .28 * step[k][:, None])
    C = np.clip(C, 0, 1); a = al[..., None]; C = C * a + (1 - a); C = C * (1 - ink[..., None] * .9) + np.array([.06, .07, .10]) * ink[..., None] * .9
    return Image.fromarray((np.clip(np.dstack([C, np.maximum(al, ink)]), 0, 1) * 255).astype('uint8'), 'RGBA').resize((w, h), Image.LANCZOS)
page = Image.new('RGB', (W, H), (250, 250, 248)); g = np.random.default_rng(4); from PIL import ImageDraw; d = ImageDraw.Draw(page); each = W // len(items)
for i, (view, car) in enumerate(items):
    hexa = __import__('cars').COAT[car]; tint = tuple(int(255 - (255 - ((hexa >> s) & 255)) * .28) for s in (16, 8, 0)); x0 = i * each; y = int(H * .80)
    d.polygon([(x0 + each * .10, y), (x0 + each * .30, H * .12), (x0 + each * .98, H * .12), (x0 + each * .80, y)], fill=tint)          # a slanted panel of colour behind each
    for q in range(16): yy = g.uniform(H * .16, H * .78); a, b = sorted(g.uniform(0, each, 2)); d.line([(x0 + a, yy), (x0 + b, yy)], fill=(208, 211, 216), width=int(g.integers(1, 4)))
    w = int(each * .98); p = draw(car, view, w, int(w * .42) if view == 'side' else int(H * .94)); page.paste(p, (x0 + (each - w) // 2, y - int(p.height * (.80 if view == 'side' else .84))), p); d.line([(x0 + each * .03, y + 1), (x0 + each * .97, y + 1)], fill=(40, 42, 48), width=3)
page.save(out, quality=88, optimize=True); print(out, page.size, os.path.getsize(out))
