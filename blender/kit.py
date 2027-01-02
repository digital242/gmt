# Tools for building the game's things in Blender. Points are given the game's way: x to the left, y up, z forward; Blender itself has z up.
import bpy, bmesh, math
from mathutils import Vector, Matrix
def B(p): return Vector((p[0], -p[2], p[1]))
MATS = {}
def mat(name, rgb, rough=0.5, metal=0.0, tint=0.0, glow=0.0):
    """One kind of surface. tint 1: takes the colour each car or person is given in the game."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; lin = [((c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in ((rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255)]
    p.inputs['Base Color'].default_value = (*lin, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; m.diffuse_color = (*lin, 1); m['lin'] = lin; m['rough'] = rough; m['metal'] = metal; m['tint'] = tint; m['glow'] = glow; MATS[name] = m; return m
WHITE = mat('paint white', 0xf3f4f5, .32, .0); NAVY = mat('paint navy', 0x2c4475, .34); YELLOW = mat('paint yellow', 0xffcc00, .38); RED = mat('paint red', 0xe73d25, .38); BODY = mat('paint any', 0xffffff, .28, .05, 1); BLACKP = mat('paint black', 0x1c1e21, .3); TAXIY = mat('taxi yellow', 0xf2c21a, .36)
GLASS = mat('glass', 0x141d23, .06, .25); RUBBER = mat('rubber', 0x17181a, .92); RIM = mat('rim', 0xb4b9be, .35, .8); CHROME = mat('chrome', 0xdfe3e6, .14, 1); STEEL = mat('steel', 0x6b7076, .45, .7); DARK = mat('dark plastic', 0x202326, .75); CHASSIS = mat('chassis', 0x2b2e31, .8, .2); WOOD = mat('planks', 0x8f6b42, .85); WOOD2 = mat('pallet wood', 0xa88454, .9); LAMPW = mat('lamp white', 0xfff3d6, .15, 0, 0, .25); LAMPR = mat('lamp red', 0xb81818, .2, 0, 0, .2); LAMPO = mat('lamp orange', 0xe8801c, .2, 0, 0, .15); SEAT = mat('seat', 0x33383f, .9); PLATE = mat('plate', 0xf0e6a8, .5)
class Thing:
    """Collects pieces, and makes one object of them."""
    def __init__(s, name): s.name = name; s.parts = []
    def keep(s, me, m, at=None, smooth=True, bevel=0, seg=2, sub=0, angle=35):
        o = bpy.data.objects.new(s.name + '_p', me); bpy.context.scene.collection.objects.link(o)
        if m is not None: me.materials.clear(); me.materials.append(m)
        if at is not None: o.matrix_world = at
        if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); b.harden_normals = False
        if sub: u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = sub
        dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); n = bpy.data.meshes.new_from_object(e); mw = o.matrix_world.copy(); bpy.data.objects.remove(o); n.transform(mw); p = bpy.data.objects.new(s.name + '_p', n); bpy.context.scene.collection.objects.link(p)
        for f in n.polygons: f.use_smooth = smooth
        if smooth:
            bm = bmesh.new(); bm.from_mesh(n)
            for ed in bm.edges: ed.smooth = len(ed.link_faces) == 2 and ed.calc_face_angle(0) < math.radians(angle)
            bm.to_mesh(n); bm.free()
        s.parts.append(p); return p
    def box(s, x, y, z, w, h, d, m, bevel=.012, rot=None, seg=2):
        me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
        bm.to_mesh(me); bm.free(); R = Matrix.Identity(4)
        if rot: R = Matrix.Rotation(rot[1], 4, 'Z') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(-rot[2], 4, 'Y')
        return s.keep(me, m, Matrix.Translation(B((x, y, z))) @ R, bevel=min(bevel, w / 3, h / 3, d / 3), seg=seg)
    def tube(s, x, y, z, r, l, m, axis='x', n=24, r2=None, bevel=.008):
        me = bpy.data.meshes.new('t'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r if r2 is None else r2, radius2=r, depth=l); bm.to_mesh(me); bm.free()
        R = {'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Identity(4), 'z': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]; return s.keep(me, m, Matrix.Translation(B((x, y, z))) @ R, bevel=min(bevel, r / 4, l / 4))
    def ball(s, x, y, z, r, m, scale=(1, 1, 1), n=18, half=False):
        me = bpy.data.meshes.new('o'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n * 2 // 3), radius=r)
        if half: bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
        for v in bm.verts: v.co = Vector((v.co.x * scale[0], v.co.y * scale[2], v.co.z * scale[1]))
        bm.to_mesh(me); bm.free(); return s.keep(me, m, Matrix.Translation(B((x, y, z))))
    def side(s, pts, w, m, x=0, bevel=.03, seg=3):
        """A side view [z, y], pushed out to a width."""
        me = bpy.data.meshes.new('s'); bm = bmesh.new(); a = [bm.verts.new(B((x - w / 2, y, z))) for z, y in pts]; b = [bm.verts.new(B((x + w / 2, y, z))) for z, y in pts]; bm.faces.new(a); bm.faces.new(b[::-1]); n = len(pts)
        for i in range(n): bm.faces.new((a[(i + 1) % n], a[i], b[i], b[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return s.keep(me, m, bevel=bevel, seg=seg)
    def pipe(s, pts, r, m, n=8):
        cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, n // 4); sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for q, p in zip(sp.points, pts): q.co = (*B(p), 1)
        o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); return s.keep(me, m)
    def shell(s, stations, pick, mats, sub=2, close=True):
        """A body drawn through cross sections: [(z, [(x, y) from the middle below, round the side, to the middle above])]. pick(i, k): which material the face between station i and i+1, point k and k+1 has."""
        me = bpy.data.meshes.new('h'); bm = bmesh.new(); cr = bm.edges.layers.float.new('crease_edge'); n = len(stations[0][1]); R = []
        for z, P in stations:
            row = [bm.verts.new(B((x, y, z))) for x, y in P]; mir = [row[i] if abs(P[i][0]) < 1e-6 else bm.verts.new(B((-P[i][0], P[i][1], z))) for i in range(n)]; R.append((row, mir))
        for i in range(len(R) - 1):
            for k in range(n - 1):
                for j in (0, 1):
                    q = [R[i][j][k], R[i][j][k + 1], R[i + 1][j][k + 1], R[i + 1][j][k]]; q = list(dict.fromkeys(q))
                    if len(q) < 3: continue
                    try: f = bm.faces.new(q); f.material_index = pick(i, k)
                    except ValueError: pass
        if close:
            for e in (0, len(R) - 1):
                row, mir = R[e]; loop = list(dict.fromkeys(row + mir[::-1]))
                try: f = bm.faces.new(loop); f.material_index = pick(min(e, len(R) - 2), 1)
                except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for ed in bm.edges:
            a = {f.material_index for f in ed.link_faces}
            if len(a) > 1: ed[cr] = .75
        bm.to_mesh(me); bm.free()
        for q in mats: me.materials.append(q)
        return s.keep(me, None, sub=sub, angle=50)
    def wheel(s, x, y, z, r, w, rim=RIM, spokes=8, tread=False):
        sg = 1 if x >= 0 else -1; s.tube(x, y, z, r, w, RUBBER, 'x', 32, bevel=w * .16); s.tube(x + sg * w * .02, y, z, r * .66, w * 1.0, rim, 'x', 28, bevel=.01); s.tube(x + sg * (w / 2 + .002), y, z, r * .55, .02, CHASSIS, 'x', 24)
        for i in range(spokes):
            a = i / spokes * math.tau; s.box(x + sg * (w / 2 + .012), y + math.cos(a) * r * .33, z + math.sin(a) * r * .33, .03, r * .5, r * .15, rim, .006, (a, 0, 0))
        s.tube(x + sg * (w / 2 + .03), y, z, r * .16, .05, rim, 'x', 12)
        for i in range(36 if tread else 0):
            a = i / 36 * math.tau; s.box(x, y + math.cos(a) * r * 1.0, z + math.sin(a) * r * 1.0, w * .86, .012, r * .07, RUBBER, 0, (a, 0, 0))
    def done(s, origin=(0, 0, 0)):
        bpy.ops.object.select_all(action='DESELECT')
        for p in s.parts: p.select_set(True)
        o = s.parts[0]; bpy.context.view_layer.objects.active = o
        if len(s.parts) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = s.name; o.data.name = s.name; o.data.transform(Matrix.Translation(-B(origin))); return o
