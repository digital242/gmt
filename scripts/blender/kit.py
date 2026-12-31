"""A box of motorcycle parts for Blender. Everything is given in the game's own space: x to the left, y up, z forward, metres.
A part belongs to a node (body, fork, front, rear, stand) and has a finish (coat, paint, chrome, dark, leather, rubber, lamp, red, glass)."""
import bpy, bmesh, math, json, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
TAU = math.pi * 2
W = lambda p: (p[0], -p[2], p[1])                                     # game to Blender
def lin(h): return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in (((h >> s) & 255) / 255 for s in (16, 8, 0))]
mix = lambda a, b, t: a + (b - a) * t
def vec(a, b, t): return [mix(p, q, t) for p, q in zip(a, b)]
def spline(P, n):
    """A smooth line through the points, n steps for each stretch."""
    P = [np.array(p, float) for p in P]; out = []
    if len(P) < 3: return [P[0] + (P[-1] - P[0]) * i / n for i in range(n + 1)]
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n):
            t = k / n; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]

class Kit:
    def __init__(s):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.trees = {}; s.fine = 0.022; s.obs = []; s.col = bpy.context.scene.collection
    def mesh(s, node, mat, hexa, verts, faces, sub=0, solid=0, bevel=0, seg=2, mirror=False, merge=False, angle=38, crease=None):
        me = bpy.data.meshes.new(mat); me.from_pydata([W(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new(mat, me); s.col.objects.link(o)
        b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
        if mirror: m = o.modifiers.new('m', 'MIRROR'); m.use_axis[0] = True; m.use_clip = merge; m.use_mirror_merge = merge; m.merge_threshold = 0.002
        if bevel: m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = 0.6
        if sub: m = o.modifiers.new('u', 'SUBSURF'); m.levels = m.render_levels = sub; m.boundary_smooth = 'PRESERVE_CORNERS'
        if solid: m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = solid; m.offset = -1
        s.obs.append(dict(o=o, node=node, mat=mat, hex=hexa, angle=angle)); return o
    # ---- surfaces
    def cage(s, node, mat, hexa, rows, sub=2, solid=0.006, both=True, merge=False, close=False, **k):
        """A panel: rows of points, made smooth. both: the same on the other side. merge: the two halves meet in the middle."""
        n = len(rows[0]); V = [p for r in rows for p in r]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n if close else n - 1)]
        return s.mesh(node, mat, hexa, V, F, sub=sub, solid=solid, mirror=both, merge=merge, **k)
    def loft(s, node, mat, hexa, st, sub=2, seg=12, n=2.4, both=False, at=0, knee=0, **k):
        """A closed body along z: stations of (z, y0, y1, half width) or (z, y0, y1, half width, how square). knee: pinched low down."""
        rows = []
        for q in st:
            z, y0, y1, w = q[:4]; e = 2 / (q[4] if len(q) > 4 else n); r = []
            for i in range(seg):
                a = TAU * (i + 0.5) / seg; c, d = math.cos(a), math.sin(a); u = math.copysign(abs(c) ** e, c); v = math.copysign(abs(d) ** e, d); r.append((at + u * w * (1 - knee * max(0, -v)), (y0 + y1) / 2 + v * (y1 - y0) / 2, z))
            rows.append(r)
        N = seg; V = [p for r in rows for p in r]; F = [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(rows) - 1) for i in range(N)]
        for r, base, flip in ((rows[0], 0, 1), (rows[-1], (len(rows) - 1) * N, 0)):
            c = np.mean(r, 0); k0 = len(V); V += [tuple(c + (np.array(p) - c) * 0.6) for p in r]; F += [(base + i, base + (i + 1) % N, k0 + (i + 1) % N, k0 + i) for i in range(N)]; F.append(tuple(range(k0, k0 + N)))
        return s.mesh(node, mat, hexa, V, F, sub=sub, mirror=both, **k)
    def plate(s, node, mat, hexa, pts, x0, x1, bevel=0.004, both=False, smooth=0, holes=(), **k):
        """A shape seen from the side, [z, y] points, as thick as from x0 to x1."""
        if smooth: P = spline([*pts, pts[0]], smooth)[:-1]
        else: P = pts
        n = len(P); V = [(x0, p[1], p[0]) for p in P] + [(x1, p[1], p[0]) for p in P]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        return s.mesh(node, mat, hexa, V, F, bevel=bevel, mirror=both, **k)
    def box(s, node, mat, hexa, c, d, bevel=0.006, rx=0, both=False, **k):
        V = []
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1): Y, Z = y * d[1] / 2, z * d[2] / 2; V.append((c[0] + x * d[0] / 2, c[1] + Y * math.cos(rx) - Z * math.sin(rx), c[2] + Y * math.sin(rx) + Z * math.cos(rx)))
        return s.mesh(node, mat, hexa, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], bevel=bevel, mirror=both, **k)
    def turn(s, node, mat, hexa, o, d, prof, seg=28, both=False, a0=0, a1=TAU, cap=True, **k):
        """Turned on a lathe: profile of (radius, distance along d) from the point o."""
        o = np.array(o, float); d = np.array(d, float); d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); full = abs(a1 - a0 - TAU) < 1e-6; n = seg if full else seg + 1; V, F = [], []
        for r, t in prof: V += [tuple(o + d * t + (u * math.cos(a) + v * math.sin(a)) * max(r, 0)) for a in (a0 + (a1 - a0) * i / seg for i in range(n))]
        for j in range(len(prof) - 1): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n if full else n - 1)]
        for j, (r, t) in ((0, prof[0]), (len(prof) - 1, prof[-1])):
            if cap and full and r > 1e-4 and prof[0] != prof[-1]: F.append(tuple(j * n + i for i in range(n)))
        return s.mesh(node, mat, hexa, V, F, mirror=both, **k)
    def rod(s, node, mat, hexa, a, b, r, seg=12, r1=None, round=0.2, both=False, **k):
        a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); q = min(r * round, L * 0.3); r1 = r if r1 is None else r1
        return s.turn(node, mat, hexa, a, b - a, [(r - q, 0), (r, q), (r1, L - q), (r1 - min(q, r1 * round), L)], seg, both, **k)
    def pipe(s, node, mat, hexa, P, r, seg=10, n=6, both=False, flat=1, ends=True, **k):
        """A bent tube. r: one number, or one for each point."""
        L = spline(P, n); R = [r] * len(P) if not hasattr(r, '__len__') else r; m = len(L) - 1; rad = [float(np.interp(i / m * (len(P) - 1), range(len(P)), R)) for i in range(m + 1)]; V, F = [], []; up = None
        for i, p in enumerate(L):
            t = L[min(i + 1, m)] - L[max(i - 1, 0)]; t = t / (np.linalg.norm(t) or 1)
            if up is None: up = np.cross(t, (1, 0, 0)); up = up if np.linalg.norm(up) > 0.1 else np.cross(t, (0, 1, 0))
            up = up - t * np.dot(up, t); up /= np.linalg.norm(up); w = np.cross(t, up); V += [tuple(p + (up * math.cos(a) + w * math.sin(a) * flat) * rad[i]) for a in (TAU * j / seg for j in range(seg))]
        F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(m) for i in range(seg)]
        if ends: F += [tuple(range(seg)), tuple(range(m * seg, m * seg + seg))]
        return s.mesh(node, mat, hexa, V, F, mirror=both, angle=60, **k)
    def coil(s, node, mat, hexa, a, b, R, r, turns, both=False, seg=6):
        a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, (1, 0, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); n = int(turns * 10); return s.pipe(node, mat, hexa, [a + (b - a) * i / n + (u * math.cos(TAU * i / 10) + v * math.sin(TAU * i / 10)) * R for i in range(n + 1)], r, seg, 1, both)
    def carve(s, o, cutters):
        """Take shapes away from a part. The cutters go to a place of their own and are never drawn."""
        for c in cutters:
            m = o.modifiers.new('c', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; c.hide_render = True; s.obs = [q for q in s.obs if q['o'] is not c]; s.knives = getattr(s, 'knives', []) + [c]
    def tree(s, o):
        if o.name not in s.trees: dg = bpy.context.evaluated_depsgraph_get(); dg.update(); s.trees[o.name] = BVHTree.FromObject(o, dg)     # as it was when first looked at
        return s.trees[o.name]
    def decal(s, node, mat, hexa, on, pts, axis, lift=0.0016, both=True, smooth=0, cuts=3, strip=None):
        """A flat shape laid over a panel, the way paint or a lamp lies in it. axis 'x': [z, y] points, thrown from the left; 'z': [x, y] from the front; 'y': [x, z] from above."""
        P = [np.array(p, float) for p in pts]; P = spline([*P, P[0]], smooth)[:-1] if smooth else P; far = 3; mk = {'x': lambda p: (far, p[1], p[0]), 'z': lambda p: (p[0], p[1], far), 'y': lambda p: (p[0], far, p[1]), '-z': lambda p: (p[0], p[1], -far)}[axis]; ray = {'x': (-1, 0, 0), 'z': (0, 0, -1), 'y': (0, -1, 0), '-z': (0, 0, 1)}[axis]; T = [s.tree(o) for o in (on if isinstance(on, (list, tuple)) else [on])]
        b = bmesh.new()
        if strip: A, C = [[b.verts.new(W(mk(p))) for p in q] for q in strip]; f = [b.faces.new((A[i], A[i + 1], C[i + 1], C[i])) for i in range(len(A) - 1)]
        else: f = [b.faces.new([b.verts.new(W(mk(p))) for p in P])]
        bmesh.ops.triangulate(b, faces=f)
        for _ in range(cuts):
            E = [e for e in b.edges if e.calc_length() > s.fine]
            if not E: break
            bmesh.ops.subdivide_edges(b, edges=E, cuts=1); bmesh.ops.triangulate(b, faces=[q for q in b.faces if len(q.verts) > 3])
        dead = []; d = Vector(W(ray))
        for v in b.verts:
            best = None
            for t in T:
                h = t.ray_cast(v.co, d)
                if h[0] is not None and (best is None or h[3] < best[3]): best = h
            if best is None: dead.append(v); continue
            n = best[1] if best[1].dot(d) < 0 else -best[1]; v.co = best[0] + n * lift
        bmesh.ops.delete(b, geom=dead, context='VERTS'); me = bpy.data.meshes.new('decal'); b.normal_update()
        for q in b.faces:
            if q.normal.dot(d) > 0: q.normal_flip()
        b.to_mesh(me); b.free(); o = bpy.data.objects.new(mat, me); s.col.objects.link(o)
        if both: m = o.modifiers.new('m', 'MIRROR'); m.use_mirror_merge = False
        s.obs.append(dict(o=o, node=node, mat=mat, hex=hexa, angle=50, thin=True)); return o
    # ---- done: real geometry, shade, two sizes
    def finish(s, path, frames, lo=0, samples=32, most=26000):
        """frames: for each node (origin, tilt). lo: also a small one with about this many triangles."""
        sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); made = []; mats = {}
        for q in s.obs:
            me = bpy.data.meshes.new_from_object(q['o'].evaluated_get(dg)); o = bpy.data.objects.new(q['node'], me); s.col.objects.link(o); me.set_sharp_from_angle(angle=math.radians(q['angle'])); [setattr(p, 'use_smooth', True) for p in me.polygons]; me.materials.clear(); key = q['mat']; mats[key] = mats.get(key) or bpy.data.materials.new(key); me.materials.append(mats[key]); a = me.color_attributes.new('ink', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [*lin(q['hex']), 1.0] * len(me.vertices)); made.append((q['node'] + ('#' if q['mat'] == 'glass' else ''), o)); bpy.data.objects.remove(q['o'])
        for c in getattr(s, 'knives', []): bpy.data.objects.remove(c)
        nodes = {}
        for n in dict.fromkeys(n for n, _ in made):
            L = [o for m, o in made if m == n]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]
            if len(L) > 1: bpy.ops.object.join()
            nodes[n] = bpy.context.view_layer.objects.active
        sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = getattr(s, 'reach', 0.3)
        for n, o in nodes.items():
            a = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); i = list(o.data.color_attributes).index(a); o.data.color_attributes.active_color_index = i; o.data.color_attributes.render_color_index = i
        apart = ('front', 'front2', 'rear', 'spin')
        for group in ([n for n in nodes if n not in apart and n[-1] != '#'], ['front', 'front2'], ['rear'], ['spin'], [n for n in nodes if n[-1] == '#']):
            for n, o in nodes.items(): o.hide_render = n not in group
            for n in group:
                if n not in nodes: continue
                bpy.ops.object.select_all(action='DESELECT'); nodes[n].select_set(True); bpy.context.view_layer.objects.active = nodes[n]; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        def thin(k, ang):
            for n, o in nodes.items():
                bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, k); bpy.ops.object.modifier_apply(modifier='d'); o.data.set_sharp_from_angle(angle=math.radians(ang))
        count = lambda: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in nodes.values()); was = count()
        if was > most: thin(most / was, 44)
        out = {n: s.cut(o, frames.get(n.strip('#'), ((0, 0, 0), 0))) for n, o in nodes.items()}; tris = count()
        if lo:
            thin(lo / tris, 50)
            for n, o in nodes.items(): out[n + '_lo'] = s.cut(o, frames.get(n.strip('#'), ((0, 0, 0), 0)))
        for n in [n for n in out if '#' in n]: out.setdefault(n.replace('#', ''), {}).update(out.pop(n))
        write(path, out); return tris, sum(len(p['I']) // 3 for n, q in out.items() if n.endswith('_lo') for p in q.values())
    def cut(s, o, frame):
        me = o.data; me.calc_loop_triangles(); n = len(me.vertices); L = len(me.loops); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); P = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); nr = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3); N = np.stack([nr[:, 0], nr[:, 2], -nr[:, 1]], 1)
        (ox, oy, oz), t = frame; P = P - np.array([ox, oy, oz], np.float32); c, d = math.cos(t), math.sin(t); M = np.array([[1, 0, 0], [0, c, -d], [0, d, c]], np.float32); P = P @ M.T; N = N @ M.T
        ink = np.empty(n * 4, np.float32); me.color_attributes['ink'].data.foreach_get('color', ink); ao = np.empty(n * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', ao); a = np.clip(ao.reshape(-1, 4)[:, 0] * 1.2, 0, 1); C = ink.reshape(-1, 4)[:, :3] * (0.3 + 0.7 * a)[:, None]
        if hasattr(s, 'wear'): C = C * s.wear(P)
        T = len(me.loop_triangles); tl = np.empty(T * 3, np.int32); me.loop_triangles.foreach_get('loops', tl); tm = np.empty(T, np.int32); me.loop_triangles.foreach_get('material_index', tm); lv = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', lv); res = {}
        for i, m in enumerate(me.materials):
            l = tl.reshape(-1, 3)[tm == i].ravel()
            if not len(l): continue
            key = np.concatenate([lv[l][:, None], np.round(N[l] * 60).astype(np.int32)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); q = l[first]; res[m.name] = dict(P=P[lv[q]], N=N[q], C=C[lv[q]], I=inv.ravel())
        return res

def write(path, nodes):
    """A small GLB: 16-bit places, 8-bit directions and colours."""
    blob = bytearray(); views, acc, meshes, ns, mats = [], [], [], [], []
    def put(a, comp, typ, target, norm=False, bounds=False):
        while len(blob) % 4: blob.append(0)
        views.append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes, target=target, **({'byteStride': a.strides[0]} if target == 34962 else {}))); blob.extend(a.tobytes()); k = a.shape[1] if a.ndim > 1 else 1; real = {'VEC3': 3, 'SCALAR': 1}[typ]; acc.append(dict(bufferView=len(views) - 1, componentType=comp, count=len(a), type=typ, **({'normalized': True} if norm else {}), **({'min': [int(v) for v in a[:, :real].min(0)], 'max': [int(v) for v in a[:, :real].max(0)]} if bounds else {}))); return len(acc) - 1
    for name, parts in nodes.items():
        if not parts: continue
        hi = max(float(np.abs(p['P']).max()) for p in parts.values()); prims = []
        for m, p in parts.items():
            if m not in mats: mats.append(m)
            pad = lambda a, t: np.concatenate([np.nan_to_num(a), np.zeros((len(a), 1), a.dtype)], 1).astype(t); P = pad(np.round(p['P'] / hi * 32767), np.int16); N = pad(np.round(np.clip(p['N'], -1, 1) * 127), np.int8); C = pad(np.round(np.clip(p['C'], 0, 1) ** (1 / 2.2) * 255), np.uint8); I = p['I'].astype(np.uint16 if len(P) < 65535 else np.uint32)
            prims.append(dict(attributes=dict(POSITION=put(P, 5122, 'VEC3', 34962, True, True), NORMAL=put(N, 5120, 'VEC3', 34962, True), COLOR_0=put(C, 5121, 'VEC3', 34962, True)), indices=put(I, 5123 if I.dtype == np.uint16 else 5125, 'SCALAR', 34963), material=mats.index(m)))
        meshes.append(dict(name=name, primitives=prims)); ns.append(dict(name=name, mesh=len(meshes) - 1, scale=[hi] * 3))
    j = dict(asset=dict(version='2.0', generator='gmt bikes'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(ns))))], nodes=ns, meshes=meshes, materials=[dict(name=m) for m in mats], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob) + (-len(blob) % 4))]); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); blob += b'\0' * (-len(blob) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(blob)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))
