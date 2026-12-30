"""The people of the streets, made ready in Blender: every body becomes one clean mesh in three sizes with one picture on it,
in which the colours of skin, eyes and cloth and the soft shade under chins, arms and hems are already painted.
Usage: python scripts/blender/crowd.py OUT town_a town_b ...   (Python with the bpy package). Then: node scripts/crowd.mjs OUT"""
import bpy, bmesh, sys, os, json, struct
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree

OUT, NAMES = sys.argv[1], sys.argv[2:]
HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, TRIS = 1024, (9500, 2600, 760)

def only(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]

def apply(o):
    only(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def paint(o):
    """A material that shows exactly the colour the thing has, without any light."""
    for s in o.material_slots:
        old = s.material; img = None
        for n in old.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and not any(l.to_node.type in ('NORMAL_MAP', 'SEPARATE_COLOR') for l in n.outputs[0].links): img = n.image  # the colours, not the relief
        m = bpy.data.materials.new(old.name + ' flat'); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
        out = t.nodes.new('ShaderNodeOutputMaterial'); em = t.nodes.new('ShaderNodeEmission'); at = t.nodes.new('ShaderNodeVertexColor'); at.layer_name = o.data.color_attributes[0].name; src = at.outputs['Color']
        if img:
            tx = t.nodes.new('ShaderNodeTexImage'); tx.image = img; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'src'; t.links.new(uv.outputs[0], tx.inputs[0])
            t.links.new(at.outputs['Color'], mx.inputs[6]); t.links.new(tx.outputs['Color'], mx.inputs[7]); src = mx.outputs[2]
        t.links.new(src, em.inputs['Color']); t.links.new(em.outputs[0], out.inputs[0]); s.material = m

def crumbs(o):
    """Leave only the big pieces."""
    b = bmesh.new(); b.from_mesh(o.data); left, sets = set(b.verts), []
    while left:
        v = left.pop(); g, todo = {v}, [v]
        while todo:
            for e in todo.pop().link_edges:
                for w in e.verts:
                    if w in left: left.discard(w); g.add(w); todo.append(w)
        sets.append(g)
    big = max(map(len, sets)); bmesh.ops.delete(b, geom=[v for g in sets if len(g) < big * 0.12 for v in g], context='VERTS'); b.to_mesh(o.data); b.free()

def bake(kind, img, hi, lo, samples):
    s = bpy.context.scene; s.cycles.samples = samples; only(hi, lo)
    for sl in lo.material_slots:
        t = sl.material.node_tree
        for n in t.nodes:
            if n.type == 'TEX_IMAGE': n.image = img; t.nodes.active = n
    bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.014, max_ray_distance=0.05, margin=10, use_clear=True)

def body(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '../../public/models', name + '.glb'))
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False
    arm = next(o for o in s.objects if o.type == 'ARMATURE'); bones = [b.name for b in arm.data.bones]
    parts = [o for o in s.objects if o.type == 'MESH' and len(o.data.color_attributes)]
    only(*parts); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); parts = [o for o in s.objects if o.type == 'MESH' and len(o.data.color_attributes)]   # one object for each material
    for o in parts:                                                                        # and only that material on it
        i = o.data.polygons[0].material_index; keep = o.material_slots[i].material; o.data.materials.clear(); o.data.materials.append(keep)
    for o in list(s.objects):
        if o.type == 'MESH' and o not in parts: bpy.data.objects.remove(o)
    areas = []
    for o in parts:
        mat = o.material_slots[0].material.name.split('.')[0]; leg = 0; g = {v.index: v.name for v in o.vertex_groups}
        for v in o.data.vertices:
            b = max(v.groups, key=lambda e: e.weight, default=None)
            if b and any(k in g[b.group] for k in ('thigh', 'shin', 'foot')): leg += 1
        areas.append((mat, 0 if not mat.startswith('cloth') else 2 if leg > len(o.data.vertices) * 0.5 else 1))
        w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w; o.modifiers.clear(); only(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if o.data.uv_layers: o.data.uv_layers[0].name = 'src'
        else: o.data.uv_layers.new(name='src')
        c = o.data.color_attributes[0]; c.name = 'ink'; paint(o)
        a = o.data.attributes.new('area', 'FLOAT', 'POINT'); a.data.foreach_set('value', [float(areas[-1][1])] * len(o.data.vertices)); a = o.data.attributes.new('hair', 'FLOAT', 'POINT'); a.data.foreach_set('value', [1.0 if mat.startswith('hair') else 0.0] * len(o.data.vertices))
    # the small ones: hair becomes one soft shell, everything else is only thinned out, faces least of all
    small = []
    for o, (mat, _) in zip(parts, areas):
        c = o.copy(); c.data = o.data.copy(); s.collection.objects.link(c); c.data.materials.clear(); only(c)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0002); bpy.ops.object.mode_set(mode='OBJECT')
        if mat.startswith('hair') and len(o.data.polygons) > 1500:
            m = c.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.0095; m = c.modifiers.new('s', 'SMOOTH'); m.iterations = 4; m.factor = 0.5; apply(c); crumbs(c)
        small.append((c, mat))
    def thin(objs, total):
        n = [len(c.data.polygons) for c, _ in objs]
        want = {'skin': 0.46, 'eye': 0.05, 'hair': 0.13}; rest = 1 - sum(v for k, v in want.items() if any(m.startswith(k) for _, m in objs)); other = sum(k for k, (_, m) in zip(n, objs) if not any(m.startswith(q) for q in want)) or 1; kind = {k: sum(a for a, (_, m) in zip(n, objs) if m.startswith(k)) or 1 for k in want}
        for k, (c, mat) in zip(n, objs):
            share = next((v * k / kind[q] for q, v in want.items() if mat.startswith(q)), rest * k / other); goal = max(12, share * total); tris = sum(len(p.vertices) - 2 for p in c.data.polygons)
            if goal >= tris: continue
            m = c.modifiers.new('d', 'DECIMATE'); m.ratio = goal / tris; m.use_collapse_triangulate = True
            if mat.startswith('skin'):
                gn = {q.index: q.name for q in c.vertex_groups}; g = c.vertex_groups.new(name='keep'); low = [v.index for v in c.data.vertices]; top = max(v.co.z for v in c.data.vertices); tall = top
                for v in c.data.vertices:
                    up = v.co.z > tall * 0.86; front = v.co.y < 0.0; hand = any(gn.get(e.group, '').startswith('hand') and e.weight > 0.4 for e in v.groups); g.add([v.index], 0.05 if up and front else 0.4 if up or hand else 0.6, 'REPLACE')
                m.vertex_group = 'keep'; m.vertex_group_factor = 1.0
            apply(c)
            if 'keep' in c.vertex_groups: c.vertex_groups.remove(c.vertex_groups['keep'])
    thin(small, TRIS[0]); only(*[c for c, _ in small]); bpy.ops.object.join(); lo = bpy.context.view_layer.objects.active; lo.name = 'lo0'
    only(*parts); bpy.ops.object.join(); hi = bpy.context.view_layer.objects.active; hi.name = 'hi'; only(hi); bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new('baked'); m.use_nodes = True; m.node_tree.nodes.new('ShaderNodeTexImage'); lo.data.materials.clear(); lo.data.materials.append(m); only(lo); bpy.ops.object.shade_smooth()
    while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
    lo.data.uv_layers.new(name='atlas'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.4, island_margin=0.004); bpy.ops.object.mode_set(mode='OBJECT')
    tall = max(v.co.z for v in lo.data.vertices); uv = lo.data.uv_layers['atlas'].data; hd = lo.data.attributes['hair'].data
    for p in lo.data.polygons:                                                            # a face deserves more of the picture than a trouser leg
        c = p.center; k = 3.4 if c.z > tall * 0.865 and hd[p.vertices[0]].value < 0.5 and c.y < 0.02 else 1.0 if hd[p.vertices[0]].value < 0.5 else 0.5
        for i in p.loop_indices: uv[i].uv *= k
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=0.004, rotate=True, scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    ink = bpy.data.images.new('ink', SIZE, SIZE, alpha=False); shade = bpy.data.images.new('shade', SIZE, SIZE, alpha=False, is_data=True)
    bake('EMIT', ink, hi, lo, 4)
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = 0.35; bake('AO', shade, hi, lo, 40)
    a = np.array(ink.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4); b = np.array(shade.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)[..., 0]
    k = b.copy()                                                                           # a little softer, so that no grain is left
    for ax in (0, 1): k = (np.roll(k, 1, ax) + 2 * k + np.roll(k, -1, ax)) / 4
    a[..., :3] *= (0.42 + 0.58 * np.clip(k * 1.12, 0, 1))[..., None]; a[..., 3] = 1; ink.pixels.foreach_set(a.ravel()); ink.update(); ink.filepath_raw = os.path.join(OUT, name + '.png'); ink.file_format = 'PNG'; ink.save()
    # three sizes, all with the same picture
    levels = [lo]
    for t in TRIS[1:]:
        c = levels[-1].copy(); c.data = levels[-1].data.copy(); s.collection.objects.link(c); m = c.modifiers.new('d', 'DECIMATE'); m.ratio = t / max(1, sum(len(p.vertices) - 2 for p in c.data.polygons)); m.use_collapse_triangulate = True; apply(c); levels.append(c)
    src = KDTree(len(hi.data.vertices)); [src.insert(v.co, v.index) for v in hi.data.vertices]; src.balance(); area = hi.data.attributes['area'].data; names = {g.index: g.name for g in hi.vertex_groups}; res = []
    for o in levels:
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['atlas'].data; seen, P, N, U, J, W, A, I = {}, [], [], [], [], [], [], []; near = {}
        for tri in me.loop_triangles:
            for li, vi in zip(tri.loops, tri.vertices):
                key = (vi, round(uv[li].uv[0], 5), round(uv[li].uv[1], 5)); n = seen.get(key)
                if n is None:
                    n = seen[key] = len(P) // 3; v = me.vertices[vi]
                    if vi not in near:
                        q = src.find_n(v.co, 3); acc = {}
                        for _, i, d in q:
                            for g in hi.data.vertices[i].groups: acc[names[g.group]] = acc.get(names[g.group], 0) + g.weight / (d + 0.002)
                        L = sorted(acc.items(), key=lambda e: -e[1])[:4]; t = sum(e[1] for e in L) or 1; near[vi] = ([bones.index(e[0]) for e in L] + [0] * 4)[:4], ([e[1] / t for e in L] + [0] * 4)[:4], area[q[0][1]].value
                    j, w, a_ = near[vi]; P += [v.co.x, v.co.z, -v.co.y]; N += [v.normal.x, v.normal.z, -v.normal.y]; U += [uv[li].uv[0], 1 - uv[li].uv[1]]; J += j; W += w; A.append(a_)
                I.append(n)
        res.append(dict(P=P, N=N, U=U, J=J, W=W, A=A, I=I))
    json.dump(dict(bones=bones, levels=res), open(os.path.join(OUT, name + '.json'), 'w')); print(name, [len(r['I']) // 3 for r in res], [len(r['P']) // 3 for r in res], flush=True)

os.makedirs(OUT, exist_ok=True)
for n in NAMES: body(n)
