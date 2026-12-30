"""The body shop. A car is a lower body drawn by stations, a cabin with real windows cut into it, four wheels, and what is fixed on them."""
import math, bpy, bmesh, numpy as np
from mathutils.bvhtree import BVHTree
from kit import Kit, TAU, mix, spline
from bikeparts import Bike, STEEL, CHROME, ALU, BLACK, GREY, RUB, AMBER, LAMP, REDL
WHITE = 0xffffff
sin, cos = math.sin, math.cos
class Car(Bike):
    def __init__(s, P):
        Kit.__init__(s); s.fine = 0.042; s.P = P; s.R = P.get('R', 0.345); s.tw = P.get('tw', 0.115); s.Fz, s.Rz = P['Z']; s.W = P['W']; s.Rf = s.Rr = s.R; s.wf = s.wr = s.tw
    # ---- the lower half
    def shell(s, st, sill=0.2, crease=0.985, waist=0.99, bowf=0.16, bowr=0.12, sub=3, tuck=0.93, line=0.5):
        """st: stations from the back forwards, (z, y in the middle, y of the shoulder, half width)."""
        s.st = st; rows = []; zr, zf = st[0][0], st[-1][0]; mid = (zr + zf) / 2
        for j, (z, yc, ys, w, *r) in enumerate(st):
            low = r[0] if r else sill; h = ys - low; f = min(1, max(0, (z - mid) / (zf - mid))) ** 3; b = min(1, max(0, (mid - z) / (mid - zr))) ** 3; P = [(0, yc), (0.42, mix(yc, ys, 0.06)), (0.74, mix(yc, ys, 0.62)), (0.925, ys), (0.992, ys - h * 0.13), (waist, ys - h * (line - 0.03)), (crease, ys - h * (line + 0.06)), (0.99, ys - h * 0.8), (tuck, low), (0.55, low - 0.005), (0, low - 0.005)]
            rows.append([(x * w, y, z - bowf * f * x ** 2.4 + bowr * b * x ** 2.4) for x, y in P])
        n = len(rows[0]); V = [p for r in rows for p in r]; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n - 1)]
        for j in (0, len(rows) - 1):                                   # close the ends with rings of their own, so that they stay round
            r = rows[j]; c = (0, (r[0][1] + r[-1][1]) / 2, r[0][2]); base = len(V); q = [(p[0] * 0.55, mix(c[1], p[1], 0.55), mix(p[2], c[2], 0.75) + (0.012 if j else -0.012)) for p in r]; V += q; k = j * n; F += [(k + i, k + i + 1, base + i + 1, base + i) for i in range(n - 1)]; m = (n - 1) // 2; F += [tuple(dict.fromkeys((base + i, base + i + 1, base + n - 2 - i, base + n - 1 - i))) for i in range(m)]
        s.lower = s.mesh('body', 'coat', WHITE, V, F, sub=sub, mirror=True, merge=True, angle=36); s.sculpt(); return s.lower
    def decal(s, node, mat, hexa, on, pts, axis, **k):
        """As in the kit, but nothing painted on a side runs on over a wheel."""
        o = Kit.decal(s, node, mat, hexa, on, pts, axis, **k)
        if axis == 'x' and node == 'body' and on is getattr(s, 'lower', None):
            b = bmesh.new(); b.from_mesh(o.data); gone = []; R = s.R + 0.075
            for a in (s.Fz, s.Rz):
                for v in b.verts:
                    z, y = -v.co.y - a, v.co.z - s.R - 0.01; d = math.hypot(z, y)
                    if d >= R: continue
                    if k.get('strip'): gone.append(v)
                    else: q = R / max(d, 1e-4); v.co.y = -(a + z * q); v.co.z = s.R + 0.01 + y * q
            bmesh.ops.delete(b, geom=list(set(gone)), context='VERTS'); bmesh.ops.dissolve_degenerate(b, dist=1e-4, edges=b.edges); b.to_mesh(o.data); b.free()
        return o
    # ---- metal with muscles: what turns a smooth shell into a car
    def solid(s, o, dense=0.05):
        """Make a part one plain mesh, fine enough to be worked."""
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; b = bmesh.new(); b.from_mesh(me)
        for _ in range(3):
            E = [e for e in b.edges if e.calc_length() > dense]
            if not E: break
            bmesh.ops.subdivide_edges(b, edges=E, cuts=1, use_grid_fill=True); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
        b.to_mesh(me); b.free(); me.update(); return me
    def points(s, me): n = len(me.vertices); a = np.empty(n * 3); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3); q = np.empty(n * 3); me.vertices.foreach_get('normal', q); q = q.reshape(-1, 3); g = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); return g(a), g(q)
    def put(s, o, G):
        o.data.vertices.foreach_set('co', np.stack([G[:, 0], -G[:, 2], G[:, 1]], 1).ravel()); o.data.update(); b = bmesh.new(); b.from_mesh(o.data); s.trees[o.name] = BVHTree.FromBMesh(b); b.free()
    def sculpt(s):
        """Arches that swell round the wheels, haunches, a crisp line along the doors with the metal hollow under it, a bonnet with a raised middle. P: flare, haunch, scoop, line, power, 0 for none."""
        Q = s.P; fl, ha, sc, ln, pw = (Q.get(k, d) for k, d in (('flare', 0.03), ('haunch', 0.02), ('scoop', 0.022), ('line', 0.007), ('power', 0.014))); s.solid(s.lower); G, N = s.points(s.lower.data); x, y, z = np.abs(G[:, 0]), G[:, 1], G[:, 2]; sg = np.sign(G[:, 0]); st = s.st; zz = [q[0] for q in st]; hw = np.interp(z, zz, [q[3] for q in st]); sh = np.interp(z, zz, [q[2] for q in st]); sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); side = sm(0.35, 0.8, np.abs(N[:, 0])); up = sm(0.3, 0.75, N[:, 1]); dx, dy = np.zeros_like(x), np.zeros_like(x)
        for i, a in enumerate((s.Fz, s.Rz)):
            f = fl * (1.0 if i == 0 else 1.35); q = np.hypot(z - a, (y - s.R) * 1.02) / (s.R + 0.045); dx += f * (1 - sm(1.03, 1.5, q)) * side * sm(0.12, 0.3, y); w = np.exp(-((z - a) / (0.42 if i == 0 else 0.55)) ** 2); dy += (ha if i == 0 else ha * 1.25) * w * np.exp(-((x / hw - 0.82) / 0.13) ** 2) * up
        if Q.get('flat'): dx += (hw * 0.997 - x) * Q['flat'] * side * sm(0.34, 0.46, y) * sm(sh + 0.02, sh - 0.03, y)          # a box has flat sides
        z0, z1 = s.Rz + s.R + 0.1, s.Fz - s.R - 0.06; t = np.clip((z1 - z) / (z1 - z0), 0, 1); L = sh - 0.185 + 0.05 * t; d = L - y; win = sm(-0.02, 0.2, t) * sm(1.02, 0.8, t); dx += (ln * np.exp(-np.maximum(0, -d) / 0.05) * (d <= 0) + (ln - (sc + ln) * sm(0, 0.05, d)) * np.exp(-(np.maximum(0, d - 0.05) / 0.17) ** 2) * (d > 0)) * side * win
        bon = sm(s.Fz - 0.75, s.Fz - 0.45, z); c = np.interp(z, [s.Fz - 0.6, zz[-1]], [0.56, 0.30]) * hw / max(q[3] for q in st); dy += pw * bon * (1 - sm(c, c + 0.035, x)) * up * sm(zz[-1] - 0.02, zz[-1] - 0.25, z) - pw * 0.5 * bon * np.exp(-((x - c - 0.05) / 0.03) ** 2) * up
        G[:, 0] += sg * dx; G[:, 1] += dy; s.put(s.lower, G); s.lift = fl
    def dent(s, on, P, axis='z', depth=0.045, both=True, smooth=0, wall=0.016):
        """Push what lies inside an outline into the body: a mouth, or the hole a lamp sits in."""
        from kit import W as G_
        P = [np.array(p, float) for p in P]; P = np.array(spline([*P, P[0]], smooth)[:-1] if smooth else P); lo, hi = P.min(0) - 0.03, P.max(0) + 0.03; me = on.data; I, D = {'z': ((0, 1), (0, 0, -1)), '-z': ((0, 1), (0, 0, 1)), 'x': ((2, 1), (-1, 0, 0)), 'y': ((0, 2), (0, -1, 0))}[axis]; mirrored = both and axis != 'x'
        def flat(G, m): A = G[:, I].copy(); A[:, 0] *= m if axis != 'x' else 1; return A
        def facing(G, N): return {'z': (N[:, 2] > 0.12) & (G[:, 2] > 0.3), '-z': (N[:, 2] < -0.12) & (G[:, 2] < -0.3), 'x': np.abs(N[:, 0]) > 0.3, 'y': N[:, 1] > 0.3}[axis]
        for _ in range(3):
            G, N = s.points(me); ok = np.zeros(len(G), bool)
            for m in ((1, -1) if mirrored else (1,)): A = flat(G, m); ok |= ((A > lo) & (A < hi)).all(1)
            ok &= facing(G, N); b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); E = [e for e in b.edges if ok[e.verts[0].index] and ok[e.verts[1].index] and e.calc_length() > 0.014]
            if E: bmesh.ops.subdivide_edges(b, edges=E, cuts=1, use_grid_fill=True); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
            b.to_mesh(me); b.free(); me.update()
            if not E: break
        G, N = s.points(me); f = facing(G, N); k = np.zeros(len(G))
        for m in ((1, -1) if mirrored else (1,)):
            A = flat(G, m); inside = np.zeros(len(A), bool); dist = np.full(len(A), 9.0)
            for a, c in zip(P, np.roll(P, -1, 0)):
                e = c - a; u = np.clip(((A - a) @ e) / (e @ e + 1e-12), 0, 1); dist = np.minimum(dist, np.linalg.norm(A - a - u[:, None] * e, axis=1)); cross = (a[1] > A[:, 1]) != (c[1] > A[:, 1]); inside ^= cross & (A[:, 0] < (c[0] - a[0]) * (A[:, 1] - a[1]) / ((c[1] - a[1]) or 1e-12) + a[0])
            k = np.maximum(k, np.where(inside & f, np.clip(dist / wall, 0, 1), 0))
        D = np.array(D, float); G = G + (k * depth)[:, None] * (np.stack([-np.sign(G[:, 0]), 0 * k, 0 * k], 1) if axis == 'x' else D); s.put(on, G)
    def halo(s, x, y, r, z=4):
        """A round lamp: a ring of light with a dark glass in it."""
        from kit import W as G_
        from mathutils import Vector
        for m in (1, -1):
            h = s.tree(s.lower).ray_cast(Vector(G_((m * x, y, z))), Vector(G_((0, 0, -1))))
            if h[0] is not None: o = (m * x, y, -h[0].y + 0.006); s.turn('body', 'lamp', LAMP, o, (0, 0, 1), [(r * 0.74, 0.012), (r * 0.84, 0.024), (r, 0.018), (r * 1.02, 0)], 28, cap=False); s.turn('body', 'chrome', 0x9aa0a6, o, (0, 0, 1), [(r * 0.74, 0.012), (r * 0.5, 0.004), (0, 0.0)], 24); s.turn('body', 'lamp', LAMP, o, (0, 0, 1), [(r * 0.4, 0.004), (r * 0.26, 0.016), (0, 0.02)], 16)
    def eyes(s, on, P, axis, n=2, col=0xaeb4ba):
        """Projectors: a bright ring and a lens, as many as fit along the lamp."""
        from kit import W as G_
        from mathutils import Vector
        A = np.array(P, float); c = A.mean(0); u, w, v = np.linalg.svd(A - c); e = v[0]; q = (A - c) @ e; half = (q.max() - q.min()) / 2; thick = np.abs((A - c) @ v[1]).max(); r = min(0.042, max(0.014, thick * 0.62)); T = s.tree(on); fwd = 1 if axis == 'z' else -1
        for i in range(n):
            p = c + e * (half * (0.42 if n > 1 else 0) * (2 * i / max(1, n - 1) - 1))
            for m in (1, -1):
                h = T.ray_cast(Vector(G_((m * p[0], p[1], 4 * fwd))), Vector(G_((0, 0, -fwd))))
                if h[0] is None: continue
                o = (m * p[0], p[1], -h[0].y + 0.004 * fwd); s.turn('body', 'chrome', col, o, (0, 0, fwd), [(r * 0.72, 0.004), (r, 0.016), (r * 1.06, 0.012), (r * 1.06, 0)], 18, cap=False); s.turn('body', 'lamp', LAMP, o, (0, 0, fwd), [(r * 0.72, 0.005), (r * 0.5, 0.012), (0, 0.015)], 14)
    def top(s, z): return float(np.interp(z, [q[0] for q in s.st], [q[1] for q in s.st]))
    def shoulder(s, z): return float(np.interp(z, [q[0] for q in s.st], [q[2] for q in s.st]))
    def half(s, z): return float(np.interp(z, [q[0] for q in s.st], [q[3] for q in s.st]))
    # ---- the upper half
    def cabin(s, cab, roof=('coat', WHITE), splits=(), glass=0x101418, thick=0.03, pillar=0.05, side=True, back=True, top_=0.07, sub=3, screenw=0.86, quarter=None, lowwin=0.035):
        """cab: stations from the back forwards, (z, y of the roof, half width at the roof, half width at the foot, y of the foot)."""
        s.cab = cab; rows = []
        for z, yt, wt, wb, yb in cab: h = yt - yb; rows.append([(0, yt, z), (wt * 0.5, yt - 0.006, z), (wt * 0.86, yt - min(0.03, h * 0.12), z), (wt, yt - min(0.085, h * 0.3), z), (mix(wt, wb, 0.55), yb + h * 0.38, z), (wb, yb, z), (wb + 0.004, yb - 0.07, z)])
        n = len(rows[0]); V = [p for r in rows for p in r]; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n - 1)]; full = s.mesh('body', *roof, V, F, sub=sub, mirror=True, merge=True, angle=36); s.upper = full; s.tree(full); Z = [q[0] for q in cab]; T = lambda z: float(np.interp(z, Z, [q[1] for q in cab])); Bt = lambda z: float(np.interp(z, Z, [q[4] for q in cab])); wt = lambda z: float(np.interp(z, Z, [q[2] for q in cab])); wb = lambda z: float(np.interp(z, Z, [q[3] for q in cab])); knives = []; s.roofy = T; hi = max(q[1] for q in cab)
        def pane(P, axis, z0=None, z1=None, both=True):
            g = s.decal('body', 'glass', glass, full, P, axis, lift=-0.007, both=both, cuts=4); g.modifiers.new('t', 'SOLIDIFY').thickness = 0.0
            if axis == 'x': knives.append(s.plate('body', 'coat', WHITE, P, 0.25, 1.6, 0, both=True))
            else: V = [(p[0], p[1], z0) for p in P] + [(p[0], p[1], z1) for p in P]; k = len(P); knives.append(s.mesh('body', 'coat', WHITE, V, [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]))
        # side windows: under the roof, over the door, between the pillars
        if side:
            a, b = side if isinstance(side, tuple) else (Z[0], Z[-1]); cutsz = [(a + pillar, b - pillar)]
            for q, w in splits: l, r = cutsz.pop(); cutsz += [(l, q - w / 2), (q + w / 2, r)]
            for l, r in cutsz:
                L = np.linspace(l, r, 15); up = [(z, T(z) - top_) for z in L]; lo = [(z, Bt(z) + lowwin) for z in L]; ok = [i for i in range(15) if up[i][1] - lo[i][1] > 0.035]
                if len(ok) > 2: P = [lo[i] for i in ok] + [up[i] for i in ok[::-1]]; pane(P, 'x'); s.pipe('body', 'dark', BLACK, [(0, 0, 0)] * 2, 0.001) if 0 else None
        for end in ((1, 'z'), (-1, '-z')) if back else ((1, 'z'),):
            d, ax = end; L = [q for q in (cab[::-1] if d > 0 else cab)]; zb = L[0][0]; k = max(range(len(L)), key=lambda i: L[i][1] > hi - 0.045 and -i or -99); zt = L[k][0]; y0, y1 = Bt(zb) + 0.03, T(zt) - 0.035; N = 8; P = []
            def zat(y):
                zz = np.linspace(zb, zt, 40); return float(zz[int(np.argmin([abs(T(q) - y) for q in zz]))])
            W = [(y, max(0.1, mix(wb(zat(y)), wt(zat(y)), 0.75) * screenw)) for y in np.linspace(y0, y1, N)]; P = [(w, y) for y, w in W] + [(-w, y) for y, w in W[::-1]]; pane(P, ax, *((zt - 0.12, zb + 0.4) if d > 0 else (zb - 0.4, zt + 0.12)), both=False)
        m = full.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick; m.offset = -1; s.carve(full, knives); return full
    def pit(s, z0, z1, w=None, y0=0.26):
        """Room for people."""
        w = w or s.W - 0.13; k = s.mesh('body', 'dark', BLACK, [(x, y, z) for x in (-w, w) for y in (y0, 1.4) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); s.carve(s.lower, [k]); yt = min(s.top(z0), s.top(z1), s.shoulder((z0 + z1) / 2)) - 0.035; e = 0.003; V = [(x, y, z) for x in (-w + e, w - e) for y in (y0 + e, yt) for z in (z0 + e, z1 - e)]; s.mesh('body', 'dark', 0x121214, V, [(0, 1, 5, 4), (0, 1, 3, 2), (4, 5, 7, 6), (0, 4, 6, 2), (1, 5, 7, 3)], angle=20)
    def seats(s, z, y=0.27, x=0.37, col=0x1a1718, rows=(0,), lean=0.25, hexb=None, w=0.225, h=0.62, sport=True):
        for dz in rows:
            for q in (-1, 1):
                s.loft('body', 'leather', col, [(z + dz - 0.24, y + 0.02, y + 0.13, w * 0.8, 3), (z + dz - 0.18, y, y + 0.14, w, 3.2), (z + dz + 0.16, y, y + 0.17, w, 3.2), (z + dz + 0.24, y + 0.03, y + 0.15, w * 0.86, 3)], at=q * x)
                V = []; B = lambda t, u, d: (q * x + u, y + 0.1 + t * h * cos(lean) + d * sin(lean), z + dz - 0.2 - t * h * sin(lean) + d * cos(lean)); rowsb = [[B(t, u * ww, d) for u, d in ((-1, 0.05), (-0.85, -0.06), (0, -0.075), (0.85, -0.06), (1, 0.05), (0.8, 0.07), (0, 0.035 if sport else 0.05), (-0.8, 0.07))] for t, ww in ((0, w * 0.86), (0.12, w), (0.45, w), (0.7, w * 0.88), (0.8, w * 0.5), (0.98, w * 0.46), (1.04, w * 0.3))]; s.cage('body', 'leather', hexb or col, rowsb, sub=2, solid=0, both=False, close=True)
    def dash(s, z, y, w, col=0x161618): s.loft('body', 'dark', col, [(z - 0.16, y - 0.12, y - 0.03, w * 0.96, 4), (z - 0.1, y - 0.16, y + 0.005, w, 4), (z + 0.16, y - 0.18, y + 0.0, w, 4), (z + 0.25, y - 0.14, y - 0.03, w * 0.95, 4)]); s.box('body', 'lamp', 0x2f6f8c, (-s.P['hip'][0] * -1, y - 0.045, z - 0.165), (0.24, 0.05, 0.006), 0.002); s.box('body', 'lamp', 0x24485c, (0, y - 0.06, z - 0.165), (0.2, 0.085, 0.006), 0.002); s.box('body', 'dark', 0x1c1c1f, (0, 0.33, z - 0.5), (0.2, 0.18, 0.9), 0.03)
    # ---- where the wheels go
    def arches(s, Ra=None, lip=0.012, liner=0.33, lipmat='coat', flare=0.0, fz=None):
        Ra = Ra or s.R + 0.042; K = []
        for z in (s.Fz, s.Rz):
            w = s.half(z)
            for q in (-1, 1): K.append(s.turn('body', 'dark', BLACK, (q * (w - liner), s.R + 0.01, z), (q, 0, 0), [(Ra, 0), (Ra, liner + 0.3)], 48)); s.turn('body', 'dark', 0x0b0b0c, (q * (w - liner + 0.002), s.R + 0.01, z), (q, 0, 0), [(0, 0.002), (Ra - 0.003, 0.002), (Ra - 0.003, liner - 0.035)], 40, cap=False)
            if lip:
                T = s.tree(s.lower)
                from kit import W as G
                from mathutils import Vector
                for q in (-1, 1):
                    P = []
                    for i in range(25):
                        a = mix(-1.75, 1.75, i / 24); y, zz = s.R + 0.01 + cos(a) * (Ra + 0.004), z + sin(a) * (Ra + 0.004); h = T.ray_cast(Vector(G((q * 3, y, zz))), Vector(G((-q, 0, 0))))
                        if h[0] is not None: P.append((h[0].x - q * 0.004 + q * flare, y, zz))
                    if len(P) > 6: s.pipe('body', lipmat, WHITE if lipmat == 'coat' else BLACK, P, lip, 8, 1, flat=1.3)
        s.carve(s.lower, K)
    def rims(s, style='y', rim=0x1a1a1c, spokes=5, cal=0xc81410, tall=0.62, dr=0.165, node='wheel', white=None):
        c = (0, 0, 0); s.wheel(node, style, rim, spokes, (), tread='road', R=s.R, w=s.tw, c=c, tall=tall, white=white); x = -0.02; T = lambda m, h, p, **k: s.turn(node, m, h, (0, 0, 0), (1, 0, 0), p, **{'seg': 40, 'cap': False, **k}); T('chrome', 0x8c8c8a, [(dr * 0.4, x), (dr, x), (dr, x + 0.012), (dr * 0.4, x + 0.012)]); T('dark', 0x0a0a0b, [(0.0, -s.tw * 0.7), (s.R - s.tw * tall * 1.0 - 0.015, -s.tw * 0.7)]); T('dark', GREY, [(0, 0.045), (0.028, 0.045), (0.032, 0.036)], seg=20)
        for i in range(5): a = TAU * i / 5; s.rod(node, 'chrome', STEEL, (0.03, cos(a) * 0.045, sin(a) * 0.045), (0.041, cos(a) * 0.045, sin(a) * 0.045), 0.007, 6)
        s.cal = cal
    # ---- lines and lights
    def seam(s, on, pts, axis='x', w=0.0055, both=True, mat='dark', hexa=0x020202, lift=0.0022, smooth=0):
        P = [np.array(p, float) for p in (spline(pts, smooth) if smooth else pts)]; L, Rr = [], []
        for i, p in enumerate(P): t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t = t[:2] / (np.linalg.norm(t[:2]) or 1); m = np.array((-t[1], t[0])); L.append(p[:2] + m * w / 2); Rr.append(p[:2] - m * w / 2)
        s.decal('body', mat, hexa, on, [tuple(p) for p in L], axis, lift=lift, both=both, cuts=6, strip=(L, Rr))
    def doors(s, z0, z1, y0=0.3, split=None, handle=True):
        y = lambda z: s.shoulder(z) - 0.012; s.seam(s.lower, [(z0 + 0.03, y(z0)), (z0, mix(y0, y(z0), 0.55)), (z0 + 0.03, y0 + 0.03), (z0 + 0.07, y0), (z1 - 0.05, y0), (z1 - 0.01, y0 + 0.05), (z1, y(z1))])
        if split: s.seam(s.lower, [(split, y0), (split, y(split))])
        if handle:
            from kit import W as G
            from mathutils import Vector
            T = s.tree(s.lower)
            for z in ([z0 + 0.14] + ([split + 0.12] if split else [])):
                yy = s.shoulder(z) - 0.1; h = T.ray_cast(Vector(G((3, yy, z))), Vector(G((-1, 0, 0))))
                if h[0] is not None: s.box('body', 'coat' if handle is True else 'chrome', WHITE if handle is True else CHROME, (h[0].x + 0.008, yy, z), (0.02, 0.022, 0.14), 0.007, both=True)
    def lampset(s, P, axis='z', rim=0x070708, inner=None, mat='lamp', hexa=LAMP, smooth=2, k=0.8, on=None, bar=None, both=True):
        """A lamp let into the body: a dark glass, and light inside it."""
        on = on or s.lower; c = np.mean(np.array(P), 0); deep = on is s.lower and axis in ('z', '-z') and s.P.get('deep', 1)
        if deep: s.decal('body', 'glass', 0x20262a, on, P, axis, lift=0.003, smooth=smooth, both=both, cuts=5); s.dent(on, P, axis, 0.032 if axis == 'z' else 0.02, both, smooth)
        s.decal('body', 'dark', rim, on, P, axis, lift=0.002, smooth=smooth, both=both, cuts=6)
        if deep and axis == 'z' and both and np.ptp(np.array(P)[:, 0]) > 0.12: s.eyes(on, P, axis, 1 if np.ptp(np.array(P)[:, 0]) < 0.2 else 2)
        if bar: [s.decal('body', mat, hexa, on, b, axis, lift=0.0075, both=both, cuts=4) for b in bar]
        else: s.decal('body', mat, hexa, on, [tuple(c + (np.array(p) - c) * k) for p in P], axis, lift=0.0075, smooth=smooth, both=both, cuts=4)
    def grille(s, P, axis='z', bars=0, frame=None, both=False, smooth=0, mesh=False, col=0x060607, barcol=0x1c1d20, barmat='dark', upright=False):
        A = np.array(P); deep = s.P.get('deep', 1)
        if frame: s.seam(s.lower, [*P, P[0]], axis, 0.014, both=both, mat='chrome' if frame > 0x505050 else 'dark', hexa=frame, lift=0.0075)
        if deep: s.dent(s.lower, P, axis, 0.055, both, smooth)
        s.decal('body', 'dark', col, s.lower, P, axis, lift=0.002, both=both, smooth=smooth, cuts=6); up_ = 0.03 if deep else 0.0075
        for i in range(bars):
            t = (i + 1) / (bars + 1)
            if upright: x = mix(A[:, 0].min(), A[:, 0].max(), t); s.seam(s.lower, [(x, A[:, 1].min() + 0.02), (x, A[:, 1].max() - 0.02)], axis, 0.012, both=False, mat=barmat, hexa=barcol, lift=up_)
            else: y = mix(A[:, 1].min(), A[:, 1].max(), t); xs = [abs(np.interp(y, *zip(*sorted([(a[1], abs(a[0])), (b[1], abs(b[0]))])))) for a, b in zip(P, [*P[1:], P[0]]) if min(a[1], b[1]) <= y <= max(a[1], b[1])]; x = max(xs or [0.1]) - 0.015; s.seam(s.lower, [(-x, y), (0, y), (x, y)], axis, 0.011, both=False, mat=barmat, hexa=barcol, lift=up_)
    def mirrors(s, z, y, x=None, col=('coat', WHITE)):
        x = x or s.W; s.pipe('body', 'dark', BLACK, [(x - 0.1, y - 0.03, z + 0.02), (x + 0.02, y, z), (x + 0.06, y + 0.02, z)], 0.013, 8, 3, both=True, flat=1.6); [s.loft('body', *col, [(z - 0.05, y - 0.015, y + 0.09, 0.09, 3.2), (z - 0.03, y - 0.02, y + 0.095, 0.095, 3), (z + 0.03, y - 0.005, y + 0.08, 0.08, 2.6), (z + 0.07, y + 0.02, y + 0.055, 0.04)], sub=2, at=q * (x + 0.1)) for q in (-1, 1)]; [s.box('body', 'chrome', 0x8a949c, (q * (x + 0.1), y + 0.037, z - 0.053), (0.155, 0.08, 0.004), 0.002) for q in (-1, 1)]
    def splitter(s, y=0.13, out=0.015, col=0x101112, z=None): st = s.st[-1]; z = z or st[0]; w = s.st[-3][3]; s.cage('body', 'dark', col, [[(0, y, z + out), (w * 0.45, y, z + out - 0.05), (w * 0.78, y, z - 0.2 + out), (w * 0.96, y, z - 0.46)], [(0, y + 0.01, z - 0.3), (w * 0.4, y + 0.01, z - 0.34), (w * 0.7, y + 0.01, z - 0.42), (w * 0.9, y + 0.01, z - 0.5)]], merge=True, solid=0.016)
    def skirts(s, y=0.16, col=('dark', 0x101112), out=0.02, z0=None, z1=None): z0 = z0 or s.Rz + s.R + 0.08; z1 = z1 or s.Fz - s.R - 0.08; w = s.half((z0 + z1) / 2); s.cage('body', *col, [[(w - 0.05, y + 0.09, z0), (w - 0.05, y + 0.09, z1)], [(w + out, y + 0.03, z0), (w + out * 0.6, y + 0.03, z1)], [(w - 0.02, y, z0 + 0.02), (w - 0.02, y, z1 - 0.02)]], solid=0.012)
    def diffuser(s, y=0.15, h=0.16, w=0.55, fins=5, col=0x0e0f10): z = s.st[0][0]; s.cage('body', 'dark', col, [[(0, y + h, z - 0.012), (w, y + h * 0.9, z + 0.03)], [(0, y, z + 0.1), (w * 1.05, y, z + 0.14)], [(0, y - 0.03, z + 0.5), (w * 1.1, y - 0.03, z + 0.5)]], merge=True, solid=0.01, sub=1); [s.plate('body', 'dark', 0x17181a, [(z - 0.02, y + h * 0.7), (z + 0.02, y - 0.03), (z + 0.36, y - 0.05), (z + 0.36, y + 0.02)], x - 0.006, x + 0.006, 0.002) for x in np.linspace(-w * 0.75, w * 0.75, fins)]
    def tips(s, xs, y=0.26, r=0.042, col=0x8a8c8e, z=None): z = z or s.st[0][0]; [(s.turn('body', 'chrome', col, (x, y, z + 0.12), (0, 0, -1), [(r * 0.94, 0), (r, 0.02), (r, 0.15), (r * 0.9, 0.152), (r * 0.86, 0.12)], 26, cap=False), s.turn('body', 'dark', 0x020202, (x, y, z + 0.0), (0, 0, -1), [(r * 0.9, 0), (0, 0)], 20)) for x in xs]
    def wing(s, z, y, w, chord=0.24, legs=None, end=True, col=('dark', 0x101112), tilt=0.1, post=0.5):
        s.cage('body', *col, [[(0, y + tilt * chord, z - chord / 2), (w * 0.6, y + tilt * chord, z - chord / 2), (w, y + tilt * chord - 0.01, z - chord / 2 + 0.02)], [(0, y + 0.012, z), (w * 0.6, y + 0.012, z), (w, y, z)], [(0, y - tilt * chord * 0.3, z + chord / 2), (w * 0.6, y - tilt * chord * 0.3, z + chord / 2), (w, y - tilt * chord * 0.3, z + chord / 2 - 0.02)]], merge=True, solid=0.018)
        if legs: [s.plate('body', 'dark', 0x101112, [(z - 0.05, y), (z + 0.05, y), (z + 0.09, legs - 0.02), (z - 0.02, legs - 0.02)], x - 0.008, x + 0.008, 0.003) for x in (-w * post, w * post)]
        if end: [s.plate('body', *col, [(z - chord * 0.6, y + 0.05), (z + chord * 0.55, y + 0.02), (z + chord * 0.55, y - 0.05), (z - chord * 0.5, y - 0.07)], x - 0.006, x + 0.006, 0.003) for x in (-w, w)]
    def lipwing(s, y, z=None, w=None, h=0.035): z = z or s.st[1][0]; w = w or s.half(z) * 0.86; s.cage('body', 'coat', WHITE, [[(0, y + h, z - 0.1), (w * 0.6, y + h * 0.95, z - 0.085), (w, y + h * 0.4, z - 0.02)], [(0, y, z + 0.06), (w * 0.6, y - 0.003, z + 0.07), (w * 1.0, y - 0.02, z + 0.12)]], merge=True, solid=0.02)
    def rails(s, z0, z1, y, x, col=ALU): s.pipe('body', 'chrome' if col > 0x505050 else 'dark', col, [(x, y - 0.03, z0), (x, y + 0.03, z0 + 0.08), (x, y + 0.035, (z0 + z1) / 2), (x, y + 0.03, z1 - 0.08), (x, y - 0.03, z1)], 0.013, 8, 4, both=True)
    def plates(s, y=0.52, z=None): s.platemeta = [y, (z or s.st[0][0]) - 0.012, 0]
    def save(s, path, lo=0, most=30000):
        n = s.finish(path, {}, lo, 28, most); R = lambda L: [round(float(v), 4) for v in L]; P = s.P; tr = P.get('track', s.W - s.tw - 0.012); zs = [q[0] for q in s.st]; return dict(R=s.R, Z=[s.Fz, s.Rz], track=round(tr, 4), W=s.W, ends=R([zs[0], zs[-1]]), high=round(float(max(q[1] for q in getattr(s, 'cab', [[0, 1.1]]))), 3), hip=R(P['hip']), helm=R(P.get('helm', (P['hip'][0], P['hip'][1] + 0.37, P['hip'][2] + 0.46))), feet=R(P.get('feet', (P['hip'][1] - 0.09, P['hip'][2] + 0.72))), plate=R(getattr(s, 'platemeta', [0.5, zs[0] - 0.01, 0])), fplate=R(P.get('fplate', (0.3, zs[-1] + 0.012))), cal=getattr(s, 'cal', 0), tris=n[0])
