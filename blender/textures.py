# Walls, shops and ground, modelled or mixed in Blender and baked flat: colour, normal map, roughness and the light in the windows.
# blender -b --factory-startup -P blender/textures.py -- facade old ...
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils; addon_utils.enable('cycles')
from mathutils import Vector, Matrix
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'tex'); os.makedirs(OUT, exist_ok=True); s = bpy.context.scene; s.render.engine = 'CYCLES'
try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'CUDA'; p.get_devices(); [setattr(d, 'use', d.type == 'CUDA') for d in p.devices]; s.cycles.device = 'GPU'
except Exception as e: print(e)
M = {}
def mat(n, c, r=.8, m=0, e=0, ec=None):
    k = (n, c, r, m, e)
    if k in M: return M[k]
    q = bpy.data.materials.new(n); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; f = lambda c: tuple((((c >> h & 255) / 255 + .055) / 1.055) ** 2.4 for h in (16, 8, 0)) + (1,); b.inputs['Base Color'].default_value = f(c); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = 0; b.inputs['Emission Color'].default_value = f(ec or c); b.inputs['Emission Strength'].default_value = e; M[k] = q; return q
high = []
import bmesh
class Lump:
    """One box or roller, kept as numbers until the whole wall is put together."""
    rotation_euler = (0, 0, 0)
    def __init__(o, kind, at, size, m, bevel=0, axis='z', n=20): o.kind, o.at, o.size, o.m, o.bevel, o.axis, o.n = kind, at, size, m, bevel, axis, n
def box(x, y, z, w, h, d, m, bevel=.015):
    """x right, y up, z out of the wall; the middle of the box."""
    o = Lump('box', (x, y, z), (w, h, d), m, min(bevel, w / 3, h / 3, d / 3)); high.append(o); return o
def cyl(x, y, z, r, d, m, axis='z', n=20): o = Lump('cyl', (x, y, z), (r, d), m, 0, axis, n); high.append(o); return o
def fuse():
    """Everything into one object, so that the light has one thing to look at."""
    from mathutils import Euler
    L = [o for o in high if isinstance(o, Lump)]; rest = [o for o in high if not isinstance(o, Lump)]
    if not L: return
    mats, B = [], bmesh.new()
    for o in L:
        if o.m not in mats: mats.append(o.m)
        b = bmesh.new()
        if o.kind == 'box':
            bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=o.size, verts=b.verts)
            if o.bevel: bmesh.ops.bevel(b, geom=b.edges[:], offset=o.bevel, segments=2, affect='EDGES', profile=.5)
        else: bmesh.ops.create_cone(b, cap_ends=True, segments=o.n, radius1=o.size[0], radius2=o.size[0], depth=o.size[1]); bmesh.ops.transform(b, matrix={'z': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(math.pi / 2, 4, 'X')}[o.axis], verts=b.verts)
        bmesh.ops.transform(b, matrix=Matrix.Translation(o.at) @ Euler(o.rotation_euler).to_matrix().to_4x4(), verts=b.verts); k = mats.index(o.m)
        for f in b.faces: f.material_index = k; f.smooth = o.kind == 'cyl' and len(f.verts) == 4
        me = bpy.data.meshes.new('q'); b.to_mesh(me); b.free(); B.from_mesh(me); bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new('wall'); B.to_mesh(me); B.free(); [me.materials.append(m) for m in mats]; o = bpy.data.objects.new('wall', me); s.collection.objects.link(o)
    if rest: bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in rest + [o]]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    high[:] = [bpy.context.view_layer.objects.active if rest else o]; print('FUSED', len(L), len(high[0].data.polygons))
def text(t, x, y, z, size, m, fit):
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = size; c.extrude = .02; c.offset = .008; o = bpy.data.objects.new('t', c); s.collection.objects.link(o); o.location = (x, y, z); c.materials.append(m); bpy.context.view_layer.update(); w = o.dimensions.x
    if w > fit: o.scale = (fit / w, 1, 1)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); high.append(bpy.context.object)
def target(w, h):
    me = bpy.data.meshes.new('t'); me.from_pydata([(0, 0, 0), (w, 0, 0), (w, h, 0), (0, h, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o = bpy.data.objects.new('target', me); s.collection.objects.link(o); m = bpy.data.materials.new('target'); m.use_nodes = True; me.materials.append(m); return o
def shoot(o, name, w, h, kind, samples, q=88, **k):
    img = bpy.data.images.new(name, w, h, float_buffer=False); img.colorspace_settings.name = 'sRGB' if kind in ('DIFFUSE', 'EMIT') and not k.pop('raw', False) else 'Non-Color'; n = o.active_material.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = img; n.nodes.active = t; s.cycles.samples = samples; bpy.ops.object.select_all(action='DESELECT'); [h.select_set(True) for h in high]; o.select_set(True); bpy.context.view_layer.objects.active = o; a = dict(type=kind, margin=0, use_clear=True)
    if high: a.update(use_selected_to_active=True, cage_extrusion=1.4, max_ray_distance=3)
    if kind == 'DIFFUSE': a['pass_filter'] = {'COLOR'}
    bpy.ops.object.bake(**a); n.nodes.remove(t); return img
def px(i): import numpy as np; a = np.empty(len(i.pixels), 'f'); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)
def save(a, name, srgb, q=86):
    import numpy as np; h, w = a.shape[:2]; i = bpy.data.images.new('o', w, h); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'; b = np.ones((h, w, 4), 'f'); b[:, :, :3] = a[:, :, :3]; i.pixels.foreach_set(b.ravel()); i.file_format = 'WEBP'; i.filepath_raw = os.path.join(OUT, name + '.webp'); i.save(quality=q) if 'quality' in i.bl_rna.functions['save'].parameters else i.save(); print('TEX', name, os.path.getsize(i.filepath_raw) // 1024, 'KB')
def wall(name, W, H, w, h, glow=True):
    """Colour with its own shadow in the corners; normal; roughness in green, light in red."""
    import numpy as np; fuse(); o = target(W, H); c = px(shoot(o, 'c', w, h, 'DIFFUSE', 4)); ao = px(shoot(o, 'a', w, h, 'AO', 48)); n = px(shoot(o, 'n', w, h, 'NORMAL', 8)); r = px(shoot(o, 'r', w, h, 'ROUGHNESS', 4)); c[:, :, :3] *= (.34 + .66 * np.clip(ao[:, :, :1], 0, 1) ** .8); save(c, name, True); save(n, name + '_n', False, 90); g = np.zeros_like(c); g[:, :, 1] = r[:, :, 0]
    if glow: e = px(shoot(o, 'e', w, h, 'EMIT', 4)); save(e, name + '_e', True)
    save(g, name + '_r', False, 80)
def world():
    w = bpy.data.worlds.new('w'); w.light_settings.distance = 1.5; s.world = w
WA = mat('wall', 0xffffff, .92); TR = mat('trim', 0xe9e4d8, .85); FR = mat('frame', 0xd9dde0, .4); GL = mat('pane', 0x3f5260, .08); GL2 = mat('pane2', 0x566b78, .1); CU = mat('curtain', 0xb9a98c, .9); GR = mat('grille', 0x2e3338, .5); AC = mat('ac', 0xe6e6e1, .5); SL = mat('slab', 0xcfc9bc, .9); DK = mat('dark', 0x23272b, .8); PI = mat('pipe', 0xb4b0a4, .6)
LT = [mat('lit', 0x56656f, .1, 0, .95, 0xffd08a), mat('lit2', 0x56656f, .1, 0, .8, 0xfff0d0)]
def facade():
    r = random.Random(7)
    for j in range(4):
        for i in range(4):
            X, Y = i * 3.2, j * 3.2; door = i % 2 == 0; ww, wh, wy = (2.1, 2.3, 1.25) if door else (1.8, 1.45, 1.75); cx = X + 1.6; cy = Y + wy
            box(X + (3.2 - ww) / 4, Y + 1.6, -.1, (3.2 - ww) / 2, 3.2, .2, WA, 0); box(X + 3.2 - (3.2 - ww) / 4, Y + 1.6, -.1, (3.2 - ww) / 2, 3.2, .2, WA, 0); b = cy - wh / 2 - Y; t = Y + 3.2 - cy - wh / 2; box(cx, Y + b / 2, -.1, ww, b, .2, WA, 0); box(cx, Y + 3.2 - t / 2, -.1, ww, t, .2, WA, 0)
            g = r.choice(LT) if r.random() < .42 else r.choice([GL, GL2]); box(cx, cy, -.19, ww, wh, .02, g, 0); n = 3 if door else 2
            for k in range(n + 1): box(cx - ww / 2 + k * ww / n, cy, -.14, .06, wh, .07, FR)
            for y in (cy - wh / 2 + .03, cy + wh / 2 - .03): box(cx, y, -.14, ww, .06, .07, FR)
            if r.random() < .6: box(cx - ww / 2 + ww / n * (r.randrange(n) + .5), cy, -.17, ww / n * .9, wh * .94, .01, CU, 0)
            box(cx, Y + cy - Y + wh / 2 + .14, .2, ww + .5, .09, .5, SL); box(X + 1.6, Y + .04, .03, 3.2, .1, .08, SL, .01)
            if door:
                box(cx, Y + .1, .36, 2.7, .14, .74, SL); box(cx, Y + 1.08, .7, 2.7, .06, .07, FR if j % 2 else GR)
                for k in range(15): box(cx - 1.3 + k * 2.6 / 14, Y + .62, .7, .035, .92, .035, FR if j % 2 else GR, .004)
                if r.random() < .5: [box(cx - .9 + k * .42, Y + .82, .76, .34, .42, .012, mat('cloth%d' % k, r.choice([0xb5483a, 0x3a6b9a, 0xe0c060, 0xe8e2d4, 0x6a8f5a]), .95), 0) for k in range(r.randrange(2, 5))]
            else:
                for k in range(7): box(cx - ww / 2 + k * ww / 6, cy, .03, .022, wh + .08, .022, GR, .003)
                for y in (-.45, 0, .45): box(cx, cy + y, .03, ww + .05, .022, .022, GR, .003)
                if (i + j) % 3 != 1: box(cx + .1, Y + .62, .22, .86, .56, .36, AC, .03); cyl(cx - .03, Y + .62, .405, .2, .02, GR); [box(cx - .03, Y + .46 + k * .08, .42, .4, .015, .01, AC, 0) for k in range(5)]
        cyl(6.4, j * 3.2 + 1.6, .07, .055, 3.2, PI, 'y', 12); cyl(6.56, j * 3.2 + 1.6, .05, .035, 3.2, PI, 'y', 12)
    wall('facade', 12.8, 12.8, 1024, 1024)
def old():
    r = random.Random(3); SH = mat('shutter', 0x4f6b58, .8); SH2 = mat('shutter2', 0x6b5140, .8)
    for j in range(4):
        for i in range(4):
            X, Y = i * 3.2, j * 3.2; cx = X + 1.6; ww, wh = 1.3, 1.75; cy = Y + 1.55; box(X + .475, Y + 1.6, -.14, .95, 3.2, .28, WA, 0); box(X + 2.725, Y + 1.6, -.14, .95, 3.2, .28, WA, 0); box(cx, Y + .34, -.14, 1.3, .68, .28, WA, 0); box(cx, Y + 2.95, -.14, 1.3, .5, .28, WA, 0)
            for a in range(9): q = (a + .5) / 9 * math.pi; o = box(cx + math.cos(q) * .74, Y + 2.3 + math.sin(q) * .42, .05, .28, .2, .14, TR); o.rotation_euler = (0, 0, q + math.pi / 2)
            box(cx, cy, -.25, ww, wh + .5, .02, r.choice(LT) if r.random() < .4 else GL, 0); [box(cx + k, cy, -.2, .05, wh + .4, .07, TR) for k in (-.62, 0, .62)]; box(cx, cy + .45, -.2, ww, .05, .07, TR); m = r.choice([SH, SH2])
            for q in (-1, 1): box(cx + q * .98, cy, .03, .58, wh, .05, m); [box(cx + q * .98, cy - wh / 2 + .12 + k * .15, .062, .48, .1, .02, m, .01) for k in range(11)]
            box(cx, Y + .62, .14, 2.3, .1, .34, TR); [box(cx + k, Y + .48, .1, .12, .22, .2, TR, .03) for k in (-.8, .8)]; box(X, Y + 1.6, .05, .3, 3.2, .12, TR, .02); i == 3 and box(X + 3.2, Y + 1.6, .05, .3, 3.2, .12, TR, .02)
            if (i + j) % 4 == 0: box(cx, Y + .9, .42, 2.0, .06, .06, GR); [cyl(cx - .95 + k * .19, Y + .68, .42, .02, .42, GR, 'y', 8) for k in range(11)]
        box(6.4, j * 3.2 + .1, .1, 12.8, .22, .26, TR, .05); box(6.4, j * 3.2 + .27, .05, 12.8, .08, .14, TR, .03)
    wall('old', 12.8, 12.8, 1024, 1024)
def glass():
    r = random.Random(5); P = [mat('g%d' % k, c, .04) for k, c in enumerate((0x8fb2c6, 0x7ea5bd, 0xa3c0cf, 0x6f97b0))]; E = [mat('ge%d' % k, 0x8fb2c6, .05, 0, v, 0xffe2b0) for k, v in enumerate((.55, .8))]
    for j in range(8):
        for i in range(8):
            o = box(i * 3 + 1.5, j * 3.5 + 1.95, -.03 + r.uniform(-.006, .006), 2.96, 2.9, .02, r.choice(E) if r.random() < .3 else r.choice(P), 0); o.rotation_euler = (r.uniform(-.012, .012), r.uniform(-.012, .012), 0); box(i * 3 + .0, j * 3.5 + 1.75, .03, .09, 3.5, .14, FR, .02)
        box(12, j * 3.5 + .25, .0, 24, .5, .08, mat('spandrel', 0x52707f, .25), .02); box(12, j * 3.5 + .5, .05, 24, .07, .12, FR, .02)
    box(24, 14, .03, .09, 28, .14, FR, .02); wall('glass', 24, 28, 1024, 1024)
def shop():
    N = ['KIRANA', 'MEDICAL', 'CHAI NASHTA', 'MOBILE REPAIR', 'HARDWARE', 'SWEETS', 'TAILOR', 'XEROX', 'BAKERY', 'ELECTRICALS', 'PAINTS', 'VADA PAV', 'OPTICIAN', 'STATIONERY', 'FRUIT JUICE', 'TYRES']; C = [0xb3261e, 0x1f5f8b, 0x2e7d4f, 0xd98a1f, 0x6a3d8f, 0x0f7d7d, 0xc2447a, 0x3a4a5a]; r = random.Random(2); GDS = [mat('goods%d' % k, c, .6) for k, c in enumerate((0xd94f3d, 0xf0c040, 0x4a90c0, 0x6fae5a, 0xe8e4da, 0x9a5fb0, 0xe08a3c))]
    for i, t in enumerate(N):
        X = i * 3.2; cx = X + 1.6; m = mat('sign%d' % (i % 8), C[i % 8], .45, 0, .35); box(X + .12, 2.05, -.1, .24, 4.1, .2, WA, 0); box(X + 3.08, 2.05, -.1, .24, 4.1, .2, WA, 0); box(cx, 3.9, -.1, 2.8, .4, .2, WA, 0); box(cx, 3.28, .12, 2.96, .86, .2, m, .03); text(t, cx, 3.28, .235, .5, mat('letters', 0xffffff, .5, 0, .8), 2.6)
        if i % 3 == 1: [cyl(cx, .1 + k * .095, -.06, .055, 2.72, mat('shutter', 0x9aa2a8, .45), 'x', 10) for k in range(28)]; box(cx, .5, .0, .3, .06, .06, GR)
        else:
            box(cx, 1.4, -1.2, 2.8, 2.9, .04, mat('inside', 0x5a4c3a, .9, 0, .22, 0xffd9a0), 0)
            for y in (.55, 1.05, 1.55, 2.05): box(cx, y, -.75, 2.6, .05, .5, mat('shelf', 0x8a6a48, .8)); [box(cx - 1.2 + k * .2, y + .16, -.62, .16, r.uniform(.16, .32), .2, r.choice(GDS), .02) for k in range(13)]
            box(cx, .42, -.15, 2.6, .84, .3, mat('counter', 0xcdbf9f, .5), .03); box(cx, .87, -.15, 2.7, .06, .4, SL); cyl(cx, 2.62, -.3, .03, 1.6, mat('tube light', 0xffffff, .5, 0, 1.0), 'x', 8)
        o = box(cx, 2.72, .45, 2.9, .03, .8, mat('awning%d' % (i % 3), (0x3f6f9f, 0xb04a3a, 0x8c8f92)[i % 3], .8)); o.rotation_euler = (.35, 0, 0); box(cx, .03, .05, 3.2, .1, .1, SL, .01)
    wall('shop', 51.2, 4.1, 4096, 328)
def shed():
    for k in range(40): cyl(k * .2 + .1, 4, -.03, .065, 8, mat('sheet', 0xffffff, .45), 'y', 12)
    box(4, 4, -.06, 8, 8, .04, mat('sheet', 0xffffff, .45), 0); box(4, 6.6, .04, 5.4, .8, .03, mat('louvre', 0x6e7f8a, .3), 0); [box(4, 6.28 + k * .16, .07, 5.4, .05, .06, mat('blade', 0x8d9aa2, .4)) for k in range(5)]; box(4, .2, .0, 8, .4, .12, mat('plinth', 0x9a958a, .9)); [[cyl(.1 + a * .8, y, .045, .018, .02, GR, 'z', 8) for a in range(10)] for y in (.7, 3, 5.4, 7.7)]; wall('shed', 8, 8, 512, 512, False)
# ------------------------------------------------------------------ mixed, not modelled
def flat(name, size, make, color=True, rough=False):
    """make(tree, torus) gives (colour socket, height socket, strength). The pattern runs round a ring both ways, so it repeats without a seam."""
    global high; high = []; o = target(1, 1); n = o.active_material.node_tree; N, L = n.nodes, n.links; uv = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['UV'], sep.inputs[0])
    def math_(op, a, b=None):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if hasattr(v, 'is_output'): L.new(v, q.inputs[i])
            else: q.inputs[i].default_value = v
        return q.outputs[0]
    tau = [math_('MULTIPLY', sep.outputs[i], math.tau) for i in (0, 1)]; ring = [math_('COSINE', tau[0]), math_('SINE', tau[0]), math_('COSINE', tau[1]), math_('SINE', tau[1])]
    def noise(scale, detail=4, rough=.55, kind='noise', feature='F1', off=0):
        v = N.new('ShaderNodeCombineXYZ'); [L.new(ring[i], v.inputs[i]) for i in range(3)]; t = N.new('ShaderNodeTexNoise' if kind == 'noise' else 'ShaderNodeTexVoronoi'); setattr(t, 'noise_dimensions' if kind == 'noise' else 'voronoi_dimensions', '4D'); k = scale / math.tau; vm = N.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'; L.new(v.outputs[0], vm.inputs[0]); vm.inputs['Scale'].default_value = k; va = N.new('ShaderNodeVectorMath'); va.operation = 'ADD'; L.new(vm.outputs[0], va.inputs[0]); va.inputs[1].default_value = (off, off * 2, off * 3); L.new(va.outputs[0], t.inputs['Vector']); L.new(math_('ADD', math_('MULTIPLY', ring[3], k), off), t.inputs['W']); t.inputs['Scale'].default_value = 1
        if kind == 'noise': t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = rough; return t.outputs[0]
        t.feature = feature; return t.outputs['Distance']
    def ramp(f, *stops):
        q = N.new('ShaderNodeValToRGB'); L.new(f, q.inputs[0]); e = q.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for a, (p, c) in zip(e, stops): a.position = p; a.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        return q.outputs[0]
    col, hgt, k = make(N, L, math_, noise, ramp); em = N.new('ShaderNodeEmission'); out = [q for q in N if q.type == 'OUTPUT_MATERIAL'][0]; bs = N['Principled BSDF']
    if color: L.new(col, em.inputs[0]); L.new(em.outputs[0], out.inputs[0]); save(px(shoot(o, 'c', size, size, 'EMIT', 1)), name, True)
    if hgt is not None: b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = k; L.new(hgt, b.inputs['Height']); L.new(b.outputs[0], bs.inputs['Normal']); L.new(bs.outputs[0], out.inputs[0]); save(px(shoot(o, 'n', size, size, 'NORMAL', 16)), name + '_n', False, 92)
def asphalt():
    def f(N, L, m, noise, ramp): g = noise(520, 2, .6); big = noise(5, 5, .6, off=3); cr = noise(9, 0, kind='v', feature='DISTANCE_TO_EDGE', off=5); line = ramp(cr, (0, .35), (.012, 1.0)); q = m('MULTIPLY', ramp(g, (.32, .62), (.5, .86), (.68, 1.0)), ramp(big, (.35, .82), (.65, 1.0))); return m('MULTIPLY', q, m('ADD', m('MULTIPLY', line, .5), .5)), m('ADD', m('MULTIPLY', g, .5), m('MULTIPLY', line, .5)), .0016
    flat('asphalt', 1024, f)
def ground():
    def f(N, L, m, noise, ramp): a = noise(14, 8, .62); b = noise(210, 3, .6, off=2); v = noise(60, kind='v', off=4); st = ramp(v, (.0, 1.0), (.16, .0)); q = ramp(a, (.3, (.60, .55, .46)), (.5, (.82, .78, .68)), (.7, (1.0, .97, .88))); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(q, mx.inputs[6]); L.new(ramp(b, (.3, .62), (.7, 1.0)), mx.inputs[7]); return mx.outputs[2], m('ADD', m('ADD', m('MULTIPLY', a, .6), m('MULTIPLY', b, .25)), m('MULTIPLY', st, .2)), .012
    flat('ground', 1024, f)
def waves():
    flat('water', 512, lambda N, L, m, noise, ramp: (None, m('ADD', noise(9, 5, .5), m('MULTIPLY', noise(26, 3, .5, off=2), .35)), .05), color=False)
def caustics():
    def f(N, L, m, noise, ramp): a = noise(13, kind='v', feature='SMOOTH_F1'); b = noise(13, kind='v', feature='F1', off=2); c = noise(21, kind='v', feature='DISTANCE_TO_EDGE', off=1); return m('ADD', m('POWER', m('SUBTRACT', 1, ramp(c, (0, 0.0), (.14, 1.0))), 3), m('MULTIPLY', m('POWER', a, 4), .9)), None, 0
    flat('caustics', 512, f)
world(); ALL = dict(facade=facade, old=old, glass=glass, shop=shop, shed=shed, asphalt=asphalt, ground=ground, water=waves, caustics=caustics)
for n in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ALL):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    high = []; ALL[n]()
