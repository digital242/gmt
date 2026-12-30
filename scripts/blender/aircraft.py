"""The aeroplanes and helicopters, made in Blender. Our own shapes, after no maker's drawing.
Usage: python scripts/blender/aircraft.py NAME FOLDER [look]   Everything in the game's space: x left, y up, z ahead, metres."""
import sys, os, math, random, pickle, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bpy, kit
from kit import Kit, TAU, mix, spline
WHITE, DARK, STEEL, NAVY, RED, YELLOW, GLASS, COAT = 0xf2f1ec, 0x16181b, 0xa8acb0, 0x2c4475, 0xe73d25, 0xffcc00, 0x10161c, 0xffffff
PI = math.pi
pw = lambda v, n: math.copysign(abs(v) ** (2 / n), v)
class Sky(Kit):
    """The kit, with what aeroplanes are made of. Skins are given as sections: [z, middle y, half width, half height, squareness]."""
    def sec(s, S, z):
        S = [(*q, 2)[:5] if len(q) == 4 else q for q in S]; Z = [q[0] for q in S]; z = min(max(z, Z[0]), Z[-1]); i = max(0, min(len(S) - 2, next((k for k in range(len(Z) - 1) if z <= Z[k + 1]), len(S) - 2)))
        out = []
        for k in range(1, 5):                                            # a smooth line that never swings past its points
            d = lambda j: (S[j + 1][k] - S[j][k]) / (Z[j + 1] - Z[j])
            def m(j):
                if j in (0, len(S) - 1): return d(min(j, len(S) - 2))
                a, b = d(j - 1), d(j); return 0 if a * b <= 0 else 2 * a * b / (a + b)
            h = Z[i + 1] - Z[i]; t = (z - Z[i]) / h; out.append((2 * t ** 3 - 3 * t * t + 1) * S[i][k] + (t ** 3 - 2 * t * t + t) * h * m(i) + (3 * t * t - 2 * t ** 3) * S[i + 1][k] + (t ** 3 - t * t) * h * m(i + 1))
        return out
    def on(s, S, z, a, out=0, x=0):
        y, w, h, n = s.sec(S, z); return (x + pw(math.cos(a), n) * (w + out), y + pw(math.sin(a), n) * (h + out), z)
    def hull(s, node, mat, hexa, S, nz=40, na=36, x=0, a0=0, a1=TAU, ends=True, **k):
        Z = sorted({*[S[0][0] + (S[-1][0] - S[0][0]) * i / nz for i in range(nz + 1)], *[S[0][0] + (S[1][0] - S[0][0]) * t for t in (0.1, 0.3, 0.6)], *[S[-1][0] - (S[-1][0] - S[-2][0]) * t for t in (0.04, 0.12, 0.3, 0.6)]}); full = a1 - a0 > 6.28; n = na if full else na + 1
        V = [s.on(S, z, a0 + (a1 - a0) * i / na, 0, x) for z in Z for i in range(n)]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(Z) - 1) for i in range(n if full else na)]
        if ends and full: F += [tuple(range(n)), tuple(range((len(Z) - 1) * n, len(Z) * n))]
        return s.mesh(node, mat, hexa, V, F, angle=k.pop('angle', 50), **k)
    def patch(s, node, mat, hexa, S, z0, z1, a0, a1, out=0.012, twin=True, nz=4, na=5, slant=0, soft=0, x=0, thick=0):
        """A piece of the skin, a little proud of it. soft: rounded corners."""
        for side in (1, -1) if twin else (1,):
            V = []
            for j in range(nz + 1):
                for i in range(na + 1):
                    u, v = i / na * 2 - 1, j / nz * 2 - 1
                    if soft: q = soft; u, v = u * (1 - q * v * v * 0.5) if abs(v) > 0.5 else u, v * (1 - q * u * u * 0.5) if abs(u) > 0.5 else v
                    a = mix(a0, a1, (u + 1) / 2); z = mix(z0, z1, (v + 1) / 2) + slant * (u + 1) / 2; p = s.on(S, z, a, out, x); V.append((p[0] * side, p[1], p[2]))
            n = na + 1; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i)[::side] for j in range(nz) for i in range(na)]; s.mesh(node, mat, hexa, V, F, angle=60, solid=thick)
            me = s.obs[-1]['o'].data                                      # open pieces look outwards
            mid = s.sec(S, (z0 + z1) / 2); c = kit.W((x * side, mid[0], (z0 + z1) / 2)); f = me.polygons[len(me.polygons) // 2]
            if (f.center.x - c[0]) * f.normal.x + (f.center.z - c[2]) * f.normal.z < 0: me.flip_normals()
    def seams(s, node, S, Z, w=0.014, hexa=0x7d8185, a=(), out=0.006):
        for z in Z: s.patch(node, 'dark', hexa, S, z, z + w, -PI / 2, PI / 2, out, True, 1, 16)
        for q in a: z0, z1, b, t = q; s.patch(node, 'dark', hexa, S, z0, z1, b, b + t, out, True, max(6, int((z1 - z0) / 0.8)), 1)
    AIR = [(1, 0.004), (0.9, 0.16), (0.75, 0.38), (0.55, 0.68), (0.36, 0.95), (0.22, 0.98), (0.11, 0.78), (0.045, 0.5), (0.012, 0.26), (0, 0), (0.012, -0.2), (0.045, -0.32), (0.11, -0.42), (0.25, -0.46), (0.45, -0.36), (0.7, -0.17), (0.9, -0.05), (1, -0.004)]
    def foil(s, at, t):
        k = min(int(t * (len(at) - 1)), len(at) - 2); f = t * (len(at) - 1) - k; return [mix(a, b, f) for a, b in zip(at[k], at[k + 1])]
    def wp(s, at, t, u, top, up=False, out=0):
        x, y, z, c, h = s.foil(at, t); P = sorted([q for q in s.AIR if (q[1] >= 0) == top or q[0] in (0, 1)]); v = float(np.interp(u, [p[0] for p in P], [p[1] for p in P])) * h * 0.6; v += out if top else -out
        return (x + v, y, z - u * c) if up else (x, y + v, z - u * c)
    def wing(s, node, mat, hexa, at, up=False, twin=True, n=5, cant=0):
        """at: stations [x, y, front edge z, chord, thickness]."""
        m = (len(at) - 1) * n; V = []; A = s.AIR
        for j in range(m + 1):
            x, y, z, c, h = s.foil(at, j / m)
            for u, v in A: q = v * h * 0.6; V.append((x + q, y, z - u * c) if up else (x, y + q, z - u * c))
        k = len(A); F = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(m) for i in range(k)] + [tuple(range(k)), tuple(range(m * k, m * k + k))]
        s.mesh(node, mat, hexa, V, F, angle=40)
        if twin: s.mesh(node, mat, hexa, [(-x, y, z) for x, y, z in V], F, angle=40)
    def flap(s, node, at, t0, t1, u0, u1=0.985, hexa=0x5d6166, w=0.014, up=False, twin=True, fill=None, both=True):
        """The gap round a moving part of a wing, above and below. fill: its own shade."""
        for top in (True, False) if both else (True,):
            for sx in (1, -1) if twin else (1,):
                P = lambda t, u, o=0.004: (lambda p: (p[0] * sx, p[1], p[2]))(s.wp(at, t, u, top, up, o)); c = s.foil(at, (t0 + t1) / 2)[3]; L = math.dist(s.wp(at, t0, 0.5, top, up), s.wp(at, t1, 0.5, top, up)); du, dt = w / c, w / L * (t1 - t0); k = max(3, int((t1 - t0) * 24))
                def strip(ta, tb, ua, ub, nt, nu, m, h, o):
                    V = [P(mix(ta, tb, i / nt), mix(ua, ub, j / nu), o) for i in range(nt + 1) for j in range(nu + 1)]; r = nu + 1; s.mesh(node, m, h, V, [(i * r + j, i * r + j + 1, (i + 1) * r + j + 1, (i + 1) * r + j) for i in range(nt) for j in range(nu)], angle=60); me = s.obs[-1]['o'].data; want = 1 if top else -1; f = me.polygons[len(me.polygons) // 2]
                    if (f.normal.x if up else f.normal.z) * want * (sx if up else 1) < 0: me.flip_normals()
                if fill is not None: strip(t0, t1, u0, u1, k, 2, 'paint', fill, 0.003)
                strip(t0, t1, u0, u0 + du, k, 1, 'dark', hexa, 0.006); strip(t0, t0 + dt, u0, u1, 1, 3, 'dark', hexa, 0.006); strip(t1 - dt, t1, u0, u1, 1, 3, 'dark', hexa, 0.006)
    def engine(s, node, x, y, z, r, L, hexa=WHITE, mat='paint', lip=0xc8ccd0, blades=22, both=True):
        """A big fan in its pod: polished lip, blades with a twist, a spiral on the nose, a cold ring and a hot pipe behind."""
        o, d = (x, y, z), (0, 0, 1); K = dict(both=both); h = L / 2
        s.turn(node, mat, hexa, o, d, [(r * 0.985, h * 0.86), (r * 1.05, h * 0.6), (r * 1.075, h * 0.2), (r * 1.03, -h * 0.25), (r * 0.94, -h * 0.55), (r * 0.86, -h * 0.72), (r * 0.82, -h * 0.72)], 44, cap=False, angle=60, **K)
        s.turn(node, 'chrome', lip, o, d, [(r * 0.985, h * 0.86), (r * 0.965, h * 0.95), (r * 0.915, h), (r * 0.865, h * 0.96), (r * 0.84, h * 0.86), (r * 0.83, h * 0.8)], 44, cap=False, angle=60, **K)
        s.turn(node, 'dark', 0x34373c, o, d, [(r * 0.83, h * 0.8), (r * 0.845, h * 0.5), (r * 0.01, h * 0.42)], 44, cap=False, **K); s.turn(node, 'dark', 0x2a2d31, o, d, [(r * 0.82, -h * 0.72), (r * 0.84, -h * 0.4), (r * 0.5, -h * 0.4)], 40, cap=False, **K)
        V, F = [], []
        for i in range(blades):
            a = TAU * i / blades; b = len(V)
            for k, t in enumerate((0.24, 0.45, 0.68, 0.835)): c = 0.09 + 0.1 * t; tw = 0.35 + 0.75 * t; e = a + 0.12 * math.sin(t * 3); [V.append((x + math.cos(e + q * c * math.sin(tw) * 1.4) * r * t, y + math.sin(e + q * c * math.sin(tw) * 1.4) * r * t, z + h * 0.6 - q * r * 0.14 * math.cos(tw) - q * r * 0.03)) for q in (-1, 1)]
            F += [(b + 2 * k, b + 2 * k + 1, b + 2 * k + 3, b + 2 * k + 2) for k in range(3)]
        s.mesh(node, 'chrome', 0x6d7278, V, F, solid=r * 0.012, mirror=both)
        s.turn(node, 'dark', 0x1c1e22, o, d, [(r * 0.25, h * 0.52), (r * 0.23, h * 0.66), (r * 0.15, h * 0.8), (r * 0.05, h * 0.87), (0.001, h * 0.885)], 24, **K); s.pipe(node, 'paint', 0xf4f4f0, [(x + math.cos(a) * r * q, y + math.sin(a) * r * q, z + h * zz) for a, q, zz in ((0, 0.2, 0.735), (0.9, 0.17, 0.78), (1.8, 0.12, 0.835), (2.8, 0.07, 0.868))], r * 0.018, 5, 4, both=both)
        s.turn(node, 'chrome', 0x8b8d90, o, d, [(r * 0.62, -h * 0.5), (r * 0.6, -h * 0.72), (r * 0.5, -h * 0.95), (r * 0.42, -h * 1.12), (r * 0.39, -h * 1.12), (r * 0.42, -h * 0.9)], 36, cap=False, angle=60, **K); s.turn(node, 'dark', 0x3c3834, o, d, [(r * 0.42, -h * 0.9), (r * 0.3, -h * 0.94)], 32, cap=False, **K); s.turn(node, 'chrome', 0x7a7672, o, d, [(r * 0.3, -h * 0.92), (r * 0.26, -h * 1.1), (r * 0.14, -h * 1.27), (0.001, -h * 1.36)], 24, **K)
        for q in (h * 0.72, h * 0.02, -h * 0.42): R = r * (1.052 if q > 0.5 * h else 1.066 if q > 0 else 0.985); s.turn(node, 'dark', 0x83878b, o, d, [(R + 0.004, q), (R + 0.004, q - 0.012 * r - 0.004)], 44, cap=False, **K)
        s.plate(node, mat, hexa, [(z + h * 0.3, y + r * 0.55), (z + h * 0.3, y + r * 0.72), (z + h * 0.05, y + r * 0.95), (z - h * 0.3, y + r * 0.9), (z - h * 0.4, y + r * 0.55)], x + r * 0.86, x + r * 0.88, 0.002)   # the little fin that steadies the air
        if both: s.plate(node, mat, hexa, [(z + h * 0.3, y + r * 0.55), (z + h * 0.3, y + r * 0.72), (z + h * 0.05, y + r * 0.95), (z - h * 0.3, y + r * 0.9), (z - h * 0.4, y + r * 0.55)], -x - r * 0.88, -x - r * 0.86, 0.002)
    def leg(s, x, z, r, w, top, pair=True, both=False, rake=0, door=None, node='gear'):
        """A landing leg: tyres with grooves, hubs with bolts, an oil strut, the scissor behind it, a drag brace and doors."""
        for o in ((-w * 0.78, w * 0.78) if pair else (0,)):
            c = (x + o, r, z); s.turn(node, 'rubber', 0x191a1c, c, (1, 0, 0), [(r * 0.56, -w * 0.42), (r * 0.82, -w * 0.5), (r * 0.95, -w * 0.4), (r, -w * 0.2), (r * 0.985, -w * 0.09), (r * 0.985, -w * 0.07), (r, -w * 0.05), (r, w * 0.05), (r * 0.985, w * 0.07), (r * 0.985, w * 0.09), (r, w * 0.2), (r * 0.95, w * 0.4), (r * 0.82, w * 0.5), (r * 0.56, w * 0.42)], 30, both, cap=False)
            for q in (-1, 1): s.turn(node, 'chrome', 0xc2c5c8, c, (q, 0, 0), [(r * 0.57, w * 0.4), (r * 0.52, w * 0.42), (r * 0.46, w * 0.3), (r * 0.2, w * 0.3), (r * 0.17, w * 0.46), (0.001, w * 0.48)], 22, both)
        a, b = (x, r, z), (x * 0.985, top, z - rake); m = [mix(p, q, 0.45) for p, q in zip(a, b)]; R = max(0.04, r * 0.15); s.rod(node, 'chrome', 0xe2e4e6, a, m, R * 0.72, 14, both=both); s.rod(node, 'paint', 0xc9ccd0, m, b, R * 1.15, 16, both=both); s.rod(node, 'chrome', 0x9a9ea2, (x - w * 1.0, r, z), (x + w * 1.0, r, z), R * 0.6, 10, both=both)
        e = (x, mix(r, top, 0.32), z - R * 4.2); s.rod(node, 'chrome', 0x9a9ea2, (x, r * 1.15, z - R), e, R * 0.34, 6, both=both); s.rod(node, 'chrome', 0x9a9ea2, e, (m[0], m[1] + R, m[2] - R), R * 0.34, 6, both=both); s.rod(node, 'chrome', 0xb4b7ba, (m[0], m[1], m[2]), (x * 0.96, top, z + (top - r) * 0.55), R * 0.5, 8, both=both); s.pipe(node, 'rubber', 0x202225, [(x + R, r * 1.1, z + R), (x + R * 1.7, mix(r, top, 0.4), z + R * 1.6), (x + R, top, z + R)], R * 0.16, 5, 6, both=both)
        if door is not None: s.box(node, 'coat' if door == COAT else 'paint', door, (x + (w * 1.9 if x else w * 2.1), mix(r, top, 0.72), z), (0.03, (top - r) * 0.52, r * 2.4), 0.012, both=both or not x)
    def lights(s, w, y, z, tail, k=1):
        for x, h in ((w, 0xff2a1a), (-w, 0x2aff5a)): s.turn('body', 'led', h, (x, y, z), (0, 0, 1), [(0.055 * k, -0.08 * k), (0.06 * k, 0), (0.04 * k, 0.06 * k), (0.001, 0.08 * k)], 12)
        s.turn('body', 'led', 0xffffff, tail, (0, 0, -1), [(0.05 * k, 0), (0.05 * k, 0.05 * k), (0.001, 0.09 * k)], 12)
    def seat(s, x, y, z, hexa=0x3a3d44, belt=0x9a2a1c, k=1, node='body'):
        s.box(node, 'leather', hexa, (x, y, z), (0.46 * k, 0.13, 0.48), 0.05, -0.06, seg=3); s.box(node, 'leather', hexa, (x, y + 0.42, z - 0.27), (0.45 * k, 0.72, 0.13), 0.05, 0.14, seg=3); s.box(node, 'leather', hexa, (x, y + 0.88, z - 0.335), (0.26, 0.2, 0.1), 0.04, 0.1, seg=3)
        for e in (-0.1, 0.1): s.box(node, 'dark', belt, (x + e, y + 0.42, z - 0.195), (0.05, 0.66, 0.012), 0.003, 0.14)
    def rotor(s, n, r, c, root, tip=YELLOW, hexa=0x2b2e33, hub=0.12, node='spin'):
        """A main rotor about its own middle: blades with a twist and a swept tip, grips, dampers, a hat."""
        for i in range(n):
            a = TAU * i / n; ca, sa = math.cos(a), math.sin(a)
            for t0, t1, h in ((root / r, 0.9, hexa), (0.9, 1, tip)):
                V, k = [], 6; P = [(0, 0), (0.08, 0.05), (0.3, 0.062), (0.7, 0.035), (1, 0), (0.7, -0.012), (0.3, -0.03), (0.08, -0.03)]
                for j in range(k + 1):
                    t = mix(t0, t1, j / k); u = t * r; w = c * (1 if t < 0.93 else 1 - (t - 0.93) * 6); tw = 0.16 - 0.17 * t; sw = max(0, t - 0.92) * r * 0.5; dr = -0.05 * r * 0.1 * t * t
                    for q, v in P: q = (0.28 - q) * w - sw; v *= c * 1.6; X, Y, Z = u, v + q * math.sin(tw) + dr, q; V.append((X * ca + Z * sa, Y, -X * sa + Z * ca))
                m = len(P); s.mesh(node, 'paint' if h != hexa else 'dark', h, V, [(j * m + i2, j * m + (i2 + 1) % m, (j + 1) * m + (i2 + 1) % m, (j + 1) * m + i2) for j in range(k) for i2 in range(m)] + [tuple(range(m)), tuple(range(k * m, k * m + m))], angle=40)
            D = lambda u, y=0, z=0: (u * ca + z * sa, y, -u * sa + z * ca); s.rod(node, 'chrome', 0x74787d, D(hub * 0.8), D(root * 1.12, 0.012), c * 0.24, 10); s.rod(node, 'chrome', 0xa8acb0, D(root * 0.95, -0.02, c * 0.3), D(hub, -hub * 1.4, c * 0.42), 0.014, 6); s.box(node, 'dark', 0x3a3d42, D(root * 0.9), (0.1, 0.09, 0.1), 0.02)
        s.turn(node, 'dark', 0x33363b, (0, -hub * 1.9, 0), (0, 1, 0), [(hub * 0.8, 0), (hub * 0.8, hub), (hub * 1.5, hub * 1.3), (hub * 1.6, hub * 2.2), (hub * 1.1, hub * 2.7), (0.001, hub * 2.9)], 22); s.turn(node, 'chrome', 0x8a8e92, (0, -hub * 3.4, 0), (0, 1, 0), [(hub * 1.7, 0), (hub * 1.7, hub * 0.35), (hub * 0.7, hub * 0.5)], 22)
    def shroud(s, x, y, z, r, hexa, mat='paint', w=0.17):
        """A tail fan in its ring."""
        s.turn('body', mat, hexa, (x, y, z), (1, 0, 0), [(r, w), (r * 1.06, w * 1.12), (r * 1.18, w), (r * 1.24, w * 0.4), (r * 1.24, -w * 0.4), (r * 1.18, -w), (r * 1.06, -w * 1.12), (r, -w)], 40, cap=False, angle=60); s.turn('body', 'dark', 0x26282c, (x, y, z), (1, 0, 0), [(r, -w), (r * 0.985, 0), (r, w)], 40, cap=False); s.rod('body', 'dark', 0x33363b, (x - w * 0.7, y, z), (x + w * 0.5, y, z), r * 0.24, 20)
        for i in range(3): a = 0.5 + TAU * i / 3; s.rod('body', 'dark', 0x3a3d42, (x - w * 0.6, y, z), (x - w * 0.6, y + math.cos(a) * r, z + math.sin(a) * r), 0.026, 8)
        V, F = [], []
        for i in range(11):
            a = TAU * i / 11 + (0.09 if i % 2 else 0); b = len(V)
            for t in (0.22, 0.6, 0.97):
                for q in (-1, 1): e = a + q * 0.085 / (t + 0.15) * 0.5; V.append((x + 0.03 + q * 0.035 * (1.2 - t * 0.5), y + math.cos(e) * r * t, z + math.sin(e) * r * t))
            F += [(b, b + 1, b + 3, b + 2), (b + 2, b + 3, b + 5, b + 4)]
        s.mesh('body', 'chrome', 0x7d8186, V, F, solid=0.008)
    def stairs(s, x, z, y):
        n = math.ceil(y / 0.24); g = 'step'; run = 0.28
        for i in range(n): s.box(g, 'dark', 0x6a6e73, (x + (n - i - 0.5) * run, (i + 1) * y / n - 0.03, z), (run * 1.05, 0.05, 1.1), 0.01); s.box(g, 'paint', 0xf0c020, (x + (n - i) * run - 0.02, (i + 1) * y / n - 0.004, z), (0.03, 0.012, 1.08), 0.003)
        for q in (-0.6, 0.6): s.plate(g, 'paint', 0xd8dadc, [(z, 0)] * 0 or [(0, 0)] * 0 or [(z + q - 0.02, 0.1), (z + q + 0.02, 0.1), (z + q + 0.02, 0.2), (z + q - 0.02, 0.2)], x, x + n * run, 0.002) if False else s.rod(g, 'paint', 0xd8dadc, (x + n * run, 0.12, z + q), (x, y - 0.04, z + q), 0.055, 6); s.pipe(g, 'chrome', 0xc8ccd0, [(x + n * run, 0.15, z + q), (x + n * run, 1.1, z + q), (x + 0.05, y + 1, z + q), (x + 0.05, y, z + q)], 0.026, 8, 1); [s.rod(g, 'chrome', 0xc8ccd0, (x + (n - i) * run, i * y / n, z + q), (x + (n - i) * run, i * y / n + 0.98, z + q), 0.014, 6) for i in range(2, n, 3)]
        for q in (-0.45, 0.45): s.turn(g, 'rubber', 0x1a1b1d, (x + n * run * 0.6, 0.16, z + q), (0, 0, 1), [(0.02, -0.05), (0.15, -0.05), (0.16, 0), (0.15, 0.05), (0.02, 0.05)], 16); s.rod(g, 'dark', 0x4a4d52, (x + n * run * 0.6, 0.16, z + q), (x + n * run * 0.45, y * 0.5, z + q), 0.03, 6)

def propeller(s, r, n=3):
    for i in range(n):
        a = TAU * i / n; ca, sa = math.cos(a), math.sin(a); V, P = [], [(0, 0), (0.12, 0.09), (0.45, 0.12), (1, 0), (0.45, -0.04)]
        for j in range(9):
            t = 0.12 + 0.88 * j / 8; u = t * r; w = 0.19 * (0.62 + 1.2 * t - 1.15 * t * t) * (1 if j < 8 else 0.55); tw = 1.15 - 0.85 * t
            for q, v in P: q = (0.4 - q) * w; v *= w; X, Z = q * math.cos(tw) - v * math.sin(tw), q * math.sin(tw) + v * math.cos(tw); V.append((u * ca - X * sa, u * sa + X * ca, Z))
        m = 5
        for lo, hi, h in ((0, 7, 0x24262a), (7, 8, YELLOW)): s.mesh('spin', 'dark' if h != YELLOW else 'paint', h, V[lo * m:(hi + 1) * m], [(j * m + k, j * m + (k + 1) % m, (j + 1) * m + (k + 1) % m, (j + 1) * m + k) for j in range(hi - lo) for k in range(m)] + [tuple(range(m)), tuple(range((hi - lo) * m, (hi - lo) * m + m))], angle=50)
    s.turn('spin', 'chrome', 0xd8dadc, (0, 0, 0), (0, 0, 1), [(0.17, -0.09), (0.165, 0.06), (0.13, 0.2), (0.07, 0.3), (0.001, 0.34)], 28)

def glazing(s, S, z0, z1, a0, a1, twin=True, slant=0, nz=5, na=6, frame=0x34373b, w=0.03, mat='visor', hexa=GLASS, out=0.01, soft=0.16):
    """A window with a rubber line round it."""
    dz, da = w, w / max(0.2, s.sec(S, (z0 + z1) / 2)[2]); s.patch('body', 'dark', frame, S, z0 - dz, z1 + dz, a0 - da, a1 + da, out * 0.55, twin, nz, na, slant, soft); s.patch('body', mat, hexa, S, z0, z1, a0, a1, out, twin, nz, na, slant, soft)

def sampati():
    s = Sky(); JB = [(-3.95, 1.5, 0.05, 0.12), (-3.4, 1.42, 0.14, 0.22), (-1.6, 1.24, 0.36, 0.46, 2.6), (-0.7, 1.3, 0.56, 0.66, 3.2), (0.9, 1.22, 0.58, 0.6, 3.4), (1.5, 1.12, 0.52, 0.44, 3), (2.7, 1.1, 0.42, 0.38, 2.8), (3.02, 1.1, 0.27, 0.27, 2.2)]
    s.hull('body', 'paint', WHITE, [q for q in JB if q[0] <= -0.7], 26, 32); s.hull('body', 'paint', WHITE, [q for q in JB if q[0] >= 1.5], 20, 32); Z = [-0.7 + 2.22 * i / 12 for i in range(13)]; V = [s.on(JB, z, PI * 0.985 + (PI * 1.03) * i / 20) for z in Z for i in range(21)]; s.mesh('body', 'paint', WHITE, V, [(j * 21 + i, j * 21 + i + 1, (j + 1) * 21 + i + 1, (j + 1) * 21 + i) for j in range(12) for i in range(20)], solid=0.03)
    for z0, z1 in ((-0.66, 0.05), (0.15, 0.9)): s.patch('body', 'glass', 0xffffff, JB, z0, z1, 0.05, 0.98, 0, soft=0.1)
    s.patch('body', 'glass', 0xffffff, JB, 0.94, 1.5, 0.5, PI - 0.5, 0.004, False, 5, 12); s.patch('body', 'paint', WHITE, JB, 0.92, 1.53, -0.06, 0.5, 0.001, nz=5, na=5, thick=0.012); s.pipe('body', 'paint', WHITE, [s.on(JB, 0.94, a, 0.012) for a in [0.02 + (PI - 0.04) * i / 12 for i in range(13)]], 0.026, 8, 2); s.pipe('body', 'paint', WHITE, [s.on(JB, 1.5, a, 0.008) for a in [0.4 + (PI - 0.8) * i / 10 for i in range(11)]], 0.02, 8, 2)
    for z in (-0.68, 0.1): s.pipe('body', 'paint', WHITE, [s.on(JB, z, a, 0.006) for a in (0.02, 0.3, 0.62, 1.0)], 0.026, 8, 3, both=True)
    s.patch('body', 'coat', COAT, JB, -3.5, 2.92, -0.34, -0.06, 0.006, nz=34); s.patch('body', 'coat', COAT, JB, -3.5, 2.92, 0.0, 0.05, 0.006, nz=34, na=1) if False else None; s.patch('body', 'coat', COAT, JB, 2.62, 3.0, -PI / 2, PI / 2, 0.007, nz=3, na=16); s.seams('body', JB, (1.52, 2.1, -1.75), 0.01, 0x8a8e92); s.patch('body', 'dark', 0x7a7e82, JB, 0.13, 0.142, -0.9, 0.0, 0.008); s.patch('body', 'dark', 0x7a7e82, JB, 0.9, 0.912, -0.9, 0.0, 0.008); s.patch('body', 'dark', 0x7a7e82, JB, 0.13, 0.91, -0.91, -0.88, 0.008); s.box('body', 'chrome', 0xc8ccd0, (0.585, 1.12, 0.28), (0.02, 0.025, 0.12), 0.006, both=True)
    W = [(0, 2.04, 0.98, 1.55, 0.2), (2.4, 2.07, 0.98, 1.55, 0.19), (4.7, 2.16, 0.88, 1.2, 0.13), (5, 2.18, 0.8, 0.98, 0.07)]; s.wing('body', 'paint', WHITE, W); s.flap('body', W, 0.1, 0.44, 0.74); s.flap('body', W, 0.47, 0.9, 0.76, fill=0xe4e3de); s.wing('body', 'coat', COAT, [(4.55, 2.157, 0.89, 1.235, 0.14), (4.71, 2.163, 0.885, 1.21, 0.135), (5.02, 2.182, 0.805, 0.99, 0.075)])
    s.rod('body', 'paint', WHITE, (0.5, 0.82, 0.3), (2.35, 2.04, 0.36), 0.034, 10, both=True); s.rod('body', 'chrome', STEEL, (2.8, 2.0, 0.92), (2.8, 1.86, 1.12), 0.012, 6); s.turn('body', 'lamp', 0xfff4d8, (3.2, 2.1, 0.93), (0, 0, 1), [(0.09, 0), (0.07, 0.05), (0.001, 0.06)], 14, both=True)
    H = [(0.05, 1.5, -3.05, 0.95, 0.1), (1.6, 1.52, -3.2, 0.7, 0.06)]; s.wing('body', 'paint', WHITE, H); s.flap('body', H, 0.05, 0.95, 0.55, w=0.01); T = [(0, 1.55, -2.7, 1.25, 0.12), (0, 2.1, -3.02, 0.98, 0.1), (0, 2.75, -3.45, 0.62, 0.06)]; s.wing('body', 'coat', COAT, T, True, False); s.flap('body', T, 0.12, 0.95, 0.6, w=0.01, up=True, twin=False); s.wing('body', 'coat', COAT, [(0, 1.5, -1.7, 2.2, 0.06), (0, 1.62, -2.6, 1.3, 0.06)], True, False)
    s.leg(0, 2.2, 0.2, 0.15, 0.85, False); s.turn('gear', 'rubber', 0x191a1c, (1.1, 0.23, -0.35), (1, 0, 0), [(0.12, -0.06), (0.2, -0.085), (0.23, -0.04), (0.23, 0.04), (0.2, 0.085), (0.12, 0.06)], 26, True, cap=False); s.pipe('gear', 'paint', WHITE, [(1.05, 0.24, -0.35), (0.8, 0.5, -0.3), (0.38, 0.86, -0.18)], [0.03, 0.036, 0.05], 10, 5, True); s.loft('gear', 'coat', COAT, [(-0.82, 0.24, 0.3, 0.02), (-0.6, 0.13, 0.46, 0.13, 3.4), (-0.35, 0.11, 0.51, 0.15, 3.6), (-0.12, 0.14, 0.45, 0.13, 3.2), (0.04, 0.26, 0.32, 0.03)], 1, 12, both=True, at=1.1); s.loft('gear', 'coat', COAT, [(1.8, 0.22, 0.28, 0.02), (1.98, 0.12, 0.42, 0.11, 3.4), (2.2, 0.1, 0.46, 0.13, 3.6), (2.4, 0.13, 0.4, 0.11, 3.2), (2.54, 0.23, 0.28, 0.02)], 1, 12)
    s.pipe('body', 'chrome', 0x8a7a66, [(0.2, 0.86, 2.3), (0.22, 0.7, 2.2), (0.22, 0.62, 2.02)], 0.032, 10, 4); s.turn('body', 'dark', 0x1a1c1e, (0.24, 1.18, 3.0), (0, 0, 1), [(0.07, 0), (0.07, 0.03), (0.055, 0.035), (0.05, -0.02), (0.001, -0.03)], 18, True)
    for x in (-0.27, 0.27): s.seat(x, 0.94, -0.02, 0x7a4a2c)
    y, w, h, n = s.sec(JB, 1.5); s.loft('body', 'dark', 0x202226, [(1.42, y - h * 1.02, y + h * 0.99, w * 0.985, n), (1.49, y - h, y + h * 0.99, w * 0.985, n)], 0, 32); s.cage('body', 'leather', 0x202226, [[s.on(JB, z, a, 0.004) for a in [0.35 + (PI - 0.7) * i / 10 for i in range(11)]] for z in (1.5, 1.72)], 1, 0.004, both=False); s.box('body', 'dark', 0x24262a, (0, 1.26, 1.3), (0.98, 0.34, 0.12), 0.03, 0.1); s.lights(5, 2.2, 0.35, (0, 2.76, -3.95), 0.7); propeller(s, 1.0); return s, {'spin': ((0, 1.1, 3.12), 0)}

def pushpak():
    s = Sky(); PB = [(-7.6, 2.5, 0.05, 0.08), (-6.4, 2.3, 0.34, 0.4), (-4.2, 2, 0.78, 0.82), (-2, 1.9, 0.92, 0.95), (4.6, 1.9, 0.92, 0.95), (6, 1.84, 0.82, 0.82), (7.2, 1.66, 0.5, 0.46), (7.85, 1.53, 0.18, 0.17), (8, 1.51, 0.04, 0.04)]; g = 0xc8a050
    s.hull('body', 'paint', WHITE, PB, 64, 44); s.patch('body', 'coat', COAT, PB, -6.9, 7.7, -1.25, -0.42, 0.005, nz=60, na=6); s.patch('body', 'chrome', g, PB, -6.9, 7.7, -0.42, -0.365, 0.007, nz=60, na=1); s.seams('body', PB, (-5.2, -3.4, -1.95, 2.9, 5.0), 0.01, 0xa4a8ac)
    for i in range(8): glazing(s, PB, -1.75 + i * 0.72, -1.75 + i * 0.72 + 0.36, 0.14, 0.52, soft=0.5, w=0.022, nz=4, na=4)
    glazing(s, PB, 5.62, 6.5, 0.62, PI / 2 - 0.05, nz=6, na=7, soft=0.05); glazing(s, PB, 4.95, 5.5, 0.4, 0.98, soft=0.3); [s.patch('body', 'dark', 0x8a8e92, PB, *q, 0.006) for q in ((3.9, 3.91, -0.62, 0.86), (4.72, 4.73, -0.62, 0.86), (3.9, 4.73, 0.85, 0.865))]
    W = [(0.35, 1.26, 1.9, 3.5, 0.42), (2.6, 1.36, 0.5, 2.1, 0.25), (6.6, 1.62, -1.5, 0.95, 0.09)]; s.wing('body', 'paint', 0xe4e6e8, W, n=8); s.flap('body', W, 0.12, 0.55, 0.72); s.flap('body', W, 0.6, 0.93, 0.74); s.wing('body', 'coat', COAT, [(6.6, 1.62, -1.5, 0.95, 0.09), (6.9, 1.72, -1.72, 0.86, 0.08), (7.05, 2.05, -1.98, 0.74, 0.06), (7.12, 2.7, -2.45, 0.46, 0.04)]); s.hull('body', 'paint', WHITE, [(-3.2, 1.2, 0.2, 0.06), (-2, 1.14, 0.75, 0.2), (0.4, 1.1, 0.95, 0.26), (2.4, 1.16, 0.55, 0.16), (3.2, 1.2, 0.1, 0.04)], 20, 24)
    T = [(0, 2.5, -3.6, 3.4, 0.28), (0, 3.2, -4.75, 2.55, 0.24), (0, 4.6, -6.3, 1.75, 0.16)]; s.wing('body', 'coat', COAT, T, True, False, 8); s.flap('body', T, 0.2, 0.92, 0.72, up=True, twin=False); H = [(0, 4.62, -6.1, 1.65, 0.16), (2.4, 4.7, -7, 0.8, 0.07)]; s.wing('body', 'paint', WHITE, H); s.flap('body', H, 0.08, 0.95, 0.68); s.hull('body', 'paint', WHITE, [(-7.9, 4.63, 0.02, 0.02), (-7.3, 4.62, 0.1, 0.1), (-6.2, 4.62, 0.12, 0.13), (-5.9, 4.62, 0.03, 0.03)], 12, 16)
    s.engine('body', 1.62, 2.5, -4, 0.5, 2.7, WHITE, blades=18); s.wing('body', 'paint', WHITE, [(0.6, 2.42, -3.1, 1.8, 0.2), (1.2, 2.46, -3.2, 1.6, 0.18)]); s.leg(0, 5.4, 0.26, 0.16, 1.1, door=WHITE); s.leg(1.5, -0.6, 0.34, 0.2, 1.4, both=True, door=WHITE); s.lights(7.08, 1.95, -2.05, (0, 4.62, -7.9)); s.pipe('body', 'chrome', STEEL, [(0.44, 1.5, 7.1), (0.56, 1.48, 7.15), (0.57, 1.48, 7.4)], 0.014, 6, 3, True); s.plate('body', 'paint', WHITE, [(1.2, 2.83), (1.35, 3.08), (1.15, 3.08), (0.8, 2.83)], -0.012, 0.012, 0.004); return s, {}

def vimana():
    s = Sky(); s.fine = 0.3; VB = [(-16.6, 4.9, 0.08, 0.13), (-14.4, 4.6, 0.72, 0.8), (-10, 4, 1.5, 1.6), (-6, 3.7, 1.86, 1.95), (10.5, 3.7, 1.86, 1.95), (13.4, 3.6, 1.62, 1.7), (15.6, 3.2, 0.95, 0.98), (16.6, 2.96, 0.34, 0.34), (16.9, 2.9, 0.06, 0.06)]
    s.hull('body', 'paint', WHITE, VB, 80, 48); s.patch('body', 'paint', 0xb9bec3, VB, -14.8, 16.3, -PI / 2, -0.66, 0.008, nz=70, na=6); s.patch('body', 'coat2', COAT, VB, -14.6, 16.1, -0.66, -0.53, 0.01, nz=66, na=2); s.patch('body', 'coat', COAT, VB, -16.3, -8.4, -0.53, PI / 2, 0.012, nz=24, na=16, slant=-2.6); s.seams('body', VB, (-12.6, -5.6, -1.2, 4.2, 8.6, 12.9), 0.018, 0x9aa0a4)
    z = -8.4
    while z < 12:
        if z < 11.2 and abs(z + 9) > 0.5: glazing(s, VB, z, z + 0.24, 0.15, 0.315, nz=3, na=3, w=0.035, frame=0xd2d5d8, soft=0.5)
        z += 0.56
    glazing(s, VB, 14.2, 15.2, 0.68, PI / 2 - 0.05, nz=7, na=8, w=0.04, soft=0.04); glazing(s, VB, 13.2, 14.0, 0.5, 1.0, slant=0.12, w=0.04, soft=0.1)
    for dz in (11.6, -9.6): [s.patch('body', 'dark', 0x7f8488, VB, *q, 0.016, nz=2, na=8) for q in ((dz, dz + 0.03, -0.42, 0.62), (dz + 0.86, dz + 0.89, -0.42, 0.62), (dz, dz + 0.88, 0.61, 0.63), (dz, dz + 0.88, -0.43, -0.41))]; glazing(s, VB, dz + 0.32, dz + 0.56, 0.24, 0.36, nz=2, na=2, w=0.03, frame=0xc4c8cc, soft=0.5)
    W = [(0.9, 2.5, 5.4, 7.4, 0.95), (5, 2.72, 2, 4.2, 0.5), (14.2, 3.3, -3.4, 1.5, 0.15)]; s.wing('body', 'paint', 0xccd0d4, W, n=9); s.flap('body', W, 0.09, 0.46, 0.7, w=0.03, fill=0xb8bdc2); s.flap('body', W, 0.51, 0.7, 0.72, w=0.03, fill=0xb8bdc2); s.flap('body', W, 0.74, 0.95, 0.72, w=0.025); [s.flap('body', W, t, t + 0.055, 0.52, 0.68, w=0.02, both=False) for t in (0.2, 0.27, 0.34, 0.41, 0.52, 0.59, 0.66)]; s.flap('body', W, 0.05, 0.97, 0.06, 0.075, w=0.02, both=False)
    s.hull('body', 'paint', 0xccd0d4, [(-6, 2.35, 0.5, 0.1), (-4, 2.15, 1.7, 0.36, 2.6), (1, 2.05, 2.15, 0.5, 2.8), (5, 2.2, 1.4, 0.34), (6.6, 2.35, 0.3, 0.08)], 26, 28); s.wing('body', 'coat', COAT, [(14.2, 3.3, -3.4, 1.5, 0.15), (14.5, 3.45, -3.65, 1.42, 0.14), (14.72, 4.0, -4.05, 1.15, 0.1), (14.9, 5.6, -5.1, 0.5, 0.05)])
    s.engine('body', 5, 1.72, 3.3, 0.98, 4.2, WHITE, blades=26); s.loft('body', 'paint', 0xccd0d4, [(-0.4, 2.5, 2.7, 0.05), (1, 2.3, 2.95, 0.14), (3, 2.4, 3.0, 0.16), (4.4, 2.5, 2.75, 0.1), (4.9, 2.58, 2.66, 0.02)], 1, 12, both=True, at=5)
    for x in (3.1, 7.2, 10.4): y, zz = 2.6 + x * 0.05, 0.1 - x * 0.36; s.loft('body', 'paint', 0xb8bdc2, [(zz - 1.4, y - 0.1, y - 0.02, 0.03), (zz - 0.7, y - 0.3, y + 0.05, 0.13), (zz + 0.5, y - 0.28, y + 0.05, 0.15), (zz + 1.2, y - 0.08, y + 0.02, 0.05)], 1, 10, both=True, at=x)
    T = [(0, 5, -9.6, 5.6, 0.55), (0, 6.2, -11.2, 4.2, 0.45), (0, 9.4, -14, 2.4, 0.24)]; s.wing('body', 'coat', COAT, T, True, False, 9); s.flap('body', T, 0.16, 0.96, 0.7, up=True, twin=False, w=0.03); s.wing('body', 'coat2', COAT, [(0, 7.9, -12.68, 3.27, 0.345), (0, 8.8, -13.47, 2.75, 0.295)], True, False, 4); H = [(0.3, 4.9, -12.4, 3, 0.3), (5.4, 5.3, -15, 1.3, 0.12)]; s.wing('body', 'paint', WHITE, H, n=8); s.flap('body', H, 0.1, 0.97, 0.7, w=0.025); s.turn('body', 'dark', 0x55585c, (0, 4.92, -16.45), (0, 0, -1), [(0.15, 0), (0.12, 0.2), (0.09, 0.2), (0.08, 0.05)], 16, cap=False)
    s.leg(0, 11, 0.42, 0.26, 2.1, door=WHITE, rake=0.1); s.leg(2.8, -1, 0.58, 0.34, 2.6, both=True, door=0xccd0d4); s.stairs(1.9, 12.05, 2.9); s.lights(14.85, 3.7, -4.1, (0, 4.95, -16.7), 1.5); s.turn('body', 'lamp', 0xfff4d8, (2.05, 2.52, 4.75), (0.1, 0, 1), [(0.17, 0), (0.12, 0.08), (0.001, 0.1)], 14, True)
    for zz, y in ((4, 5.64), (-3, 5.64)): s.plate('body', 'paint', WHITE, [(zz, y), (zz - 0.12, y + 0.34), (zz - 0.4, y + 0.34), (zz - 0.5, y)], -0.02, 0.02, 0.006)
    for y in (3.0, 2.85): s.pipe('body', 'chrome', STEEL, [(1.12, y, 15.1), (1.28, y, 15.2), (1.28, y, 15.5)], 0.02, 6, 3, True)
    s.box('body', 'dark', 0x3a3c40, (0, 2.62, 13.6), (2.6, 0.08, 2.6)); return s, {}

def gajraj():
    s = Sky(); s.fine = 0.4; AB = [(-25, 8, 0.12, 0.17), (-22, 7.6, 1.1, 1.2), (-15, 6.6, 2.5, 2.7), (-9, 6.2, 2.95, 3.3, 2.3), (15, 6.2, 2.95, 3.3, 2.3), (20, 6.1, 2.6, 3, 2.2), (23.6, 5.2, 1.5, 1.9), (25.2, 4.65, 0.52, 0.62), (25.7, 4.5, 0.08, 0.1)]
    s.hull('body', 'paint', WHITE, AB, 90, 54); s.patch('body', 'paint', NAVY, AB, -22.6, 25.1, -PI / 2, -0.42, 0.01, nz=80, na=9); s.patch('body', 'paint', RED, AB, -22.6, 25.1, -0.42, -0.34, 0.012, nz=80, na=1); s.patch('body', 'paint', YELLOW, AB, -22.6, 25.1, -0.34, -0.27, 0.012, nz=80, na=1); s.seams('body', AB, (-18, -12, -5, 2, 9, 16), 0.026, 0x9aa0a4)
    z = -13
    while z < 19:
        glazing(s, AB, z, z + 0.32, -0.1, 0.03, nz=2, na=2, w=0.045, frame=0xd2d5d8, soft=0.5)
        if z > -8: glazing(s, AB, z, z + 0.32, 0.72, 0.84, nz=2, na=2, w=0.045, frame=0xd2d5d8, soft=0.5)
        z += 0.8
    glazing(s, AB, 20.8, 22.2, 0.78, PI / 2 - 0.04, nz=8, na=8, w=0.05, soft=0.04); glazing(s, AB, 19.6, 20.55, 0.62, 1.0, slant=0.15, w=0.05, soft=0.1)
    for dz in (17.2, 5, -11): [s.patch('body', 'dark', 0x7f8488, AB, *q, 0.018, nz=2, na=6) for q in ((dz, dz + 0.04, -0.3, 0.2), (dz + 1.1, dz + 1.14, -0.3, 0.2), (dz, dz + 1.14, 0.19, 0.205), (dz, dz + 1.14, -0.31, -0.295))]
    W = [(1.4, 4, 9.8, 13, 1.7), (8, 4.4, 4, 7.4, 0.95), (16, 5, -1.6, 4.4, 0.5), (23.6, 5.7, -6.4, 2, 0.2)]; s.wing('body', 'paint', 0xccd0d4, W, n=8); [s.flap('body', W, a, b, 0.71, w=0.045, fill=0xb8bdc2) for a, b in ((0.08, 0.3), (0.35, 0.58), (0.63, 0.78))]; s.flap('body', W, 0.8, 0.96, 0.73, w=0.035); [s.flap('body', W, t, t + 0.05, 0.54, 0.69, w=0.03, both=False) for t in (0.14, 0.2, 0.26, 0.38, 0.44, 0.5, 0.56)]
    s.wing('body', 'paint', NAVY, [(23.6, 5.7, -6.4, 2, 0.2), (23.95, 5.95, -6.8, 1.85, 0.17), (24.3, 7.5, -8.1, 0.9, 0.07)]); s.hull('body', 'paint', 0xccd0d4, [(-9, 3.4, 0.8, 0.2), (-6, 3.15, 2.9, 0.6, 2.8), (2, 3.05, 3.3, 0.75, 3), (8.5, 3.2, 2.2, 0.55), (11, 3.4, 0.4, 0.12)], 24, 28)
    for x, y, z in ((8.2, 2.9, 5.8), (15.6, 3.6, 0.2)): s.engine('body', x, y, z, 1.28, 5.4, WHITE, blades=26); s.loft('body', 'paint', 0xccd0d4, [(z - 4.6, y + 1.25, y + 1.5, 0.06), (z - 2.4, y + 0.9, y + 1.75, 0.2), (z + 0.6, y + 1.1, y + 1.75, 0.2), (z + 1.9, y + 1.25, y + 1.4, 0.05)], 1, 12, both=True, at=x)
    T = [(0, 8.4, -13.6, 9, 0.9), (0, 10, -15.8, 6.6, 0.75), (0, 15, -20.6, 3.8, 0.36)]; s.wing('body', 'paint', NAVY, T, True, False, 9); s.flap('body', T, 0.14, 0.97, 0.7, up=True, twin=False, w=0.045); s.wing('body', 'paint', YELLOW, [(0, 14, -19.62, 4.42, 0.45), (0, 14.4, -20, 4.2, 0.42)], True, False, 2); s.wing('body', 'paint', RED, [(0, 14.4, -20, 4.2, 0.42), (0, 15.03, -20.61, 3.83, 0.37)], True, False, 2); H = [(0.5, 7.8, -18.4, 5, 0.5), (9, 8.4, -23, 2, 0.18)]; s.wing('body', 'paint', WHITE, H, n=8); s.flap('body', H, 0.08, 0.97, 0.7, w=0.035)
    s.leg(0, 18, 0.6, 0.36, 3, door=NAVY); [s.leg(a, z, 0.72, 0.42, 3.6, both=True) for a, z in ((4, -0.4), (4, -2.2), (1.9, -3.4), (1.9, -5.2))]; s.stairs(3, 17.75, 5); s.lights(24.2, 6.2, -7, (0, 8.05, -25.1), 2); s.turn('body', 'lamp', 0xfff4d8, (3.4, 4.1, 8.1), (0.1, 0, 1), [(0.24, 0), (0.17, 0.1), (0.001, 0.13)], 14, True); return s, {}

def trishul():
    s = Sky(); K, L, D = 0x7d848c, 0x969da5, 0x5d636a; BB = [(-5.7, 1.62, 0.95, 0.34, 3.4), (-4, 1.66, 1.2, 0.5, 3.2), (-1, 1.68, 1.16, 0.6, 2.8), (1.4, 1.66, 0.86, 0.62, 2.5), (3.6, 1.62, 0.6, 0.52, 2.3), (6, 1.52, 0.38, 0.32, 2.2), (7.7, 1.42, 0.12, 0.1), (8.2, 1.39, 0.02, 0.02)]; s.camo = True
    s.hull('body', 'paint', K, BB, 74, 44); s.patch('body', 'paint', 0x4d5258, BB, 6.5, 8.05, -PI / 2, PI / 2, 0.005, nz=10, na=16); s.patch('body', 'dark', 0x1b1d20, BB, 5.05, 6.5, 0.9, PI / 2, 0.006, nz=8, na=5); s.seams('body', BB, (-4.4, -3, -1.7, 0.2, 5.0), 0.012, 0x4a4f55, a=((-4.4, 0.2, 0.9, 0.02), (-4.4, 0.2, 1.3, 0.016)))
    s.hull('body', 'paint', K, [(-4.8, 2.05, 0.1, 0.08), (-3, 2.12, 0.42, 0.22), (0, 2.2, 0.48, 0.3), (1.9, 2.26, 0.42, 0.3), (2.4, 2.24, 0.38, 0.2)], 26, 24)
    C = [(1.7, 2.24, 0.2, 0.1), (2.3, 2.26, 0.39, 0.36), (3.3, 2.24, 0.42, 0.48), (4.3, 2.06, 0.36, 0.4), (5.2, 1.9, 0.18, 0.14), (5.45, 1.88, 0.03, 0.03)]; s.hull('body', 'visor', 0x6a5426, C, 36, 26, a0=0.02, a1=PI - 0.02); [s.pipe('body', 'dark', 0x3a3e43, [s.on(C, z, a, 0.006) for a in [0.02 + (PI - 0.04) * i / 14 for i in range(15)]], 0.022, 8, 2) for z in (4.18, 2.2)]; s.pipe('body', 'dark', 0x3a3e43, [s.on(C, z, 0.03, 0.012) for z in (1.75, 2.3, 3.3, 4.3, 5.1, 5.42)], 0.028, 8, 6, True)
    s.loft('body', 'paint', K, [(-2.2, 1.3, 2.0, 0.42, 5), (-0.4, 1.18, 2.02, 0.44, 6), (1.2, 1.16, 2.02, 0.4, 7), (2.25, 1.2, 1.98, 0.34, 8)], 1, 24, both=True, at=1.12); s.loft('body', 'dark', 0x0c0d0f, [(2.0, 1.26, 1.92, 0.28, 8), (2.262, 1.25, 1.94, 0.29, 8)], 0, 24, both=True, at=1.12); s.pipe('body', 'paint', L, [(1.12 + x, y, 2.27) for x, y in ((-0.32, 1.24), (0.32, 1.24), (0.32, 1.94), (-0.32, 1.94), (-0.32, 1.24))], 0.022, 6, 1, True)
    W = [(0.9, 1.72, 1.9, 6.0, 0.34), (2.2, 1.7, 0.2, 4.1, 0.24), (4.7, 1.66, -2.6, 1.25, 0.06)]; s.wing('body', 'paint', K, W, n=9); s.flap('body', W, 0.1, 0.5, 0.78, w=0.02); s.flap('body', W, 0.53, 0.94, 0.72, w=0.02); s.flap('body', W, 0.08, 0.97, 0.05, 0.13, w=0.016, both=False); s.wing('body', 'paint', K, [(0.55, 1.78, 4.4, 4.6, 0.07), (0.95, 1.76, 2.9, 3.3, 0.07), (1.5, 1.72, 1.3, 2, 0.06)])
    H = [(1.0, 1.6, -3.5, 2.5, 0.14), (3.0, 1.58, -5.5, 1.05, 0.05)]; s.wing('body', 'paint', L, H, n=7); s.flap('body', H, 0.03, 0.97, 0.88, w=0.014)
    T = [(1.12, 1.95, -2.1, 2.7, 0.18), (1.45, 2.8, -3.2, 1.95, 0.13), (1.86, 3.85, -4.55, 1.05, 0.06)]; s.wing('body', 'paint', K, T, True, True, 7); s.flap('body', T, 0.12, 0.92, 0.7, up=True, w=0.016); s.wing('body', 'paint', 0xb8322a, [(1.73, 3.52, -4.12, 1.335, 0.095), (1.87, 3.86, -4.56, 1.06, 0.068)], True, True, 3)
    for x in (0.52, -0.52):                                               # two burners, each a crown of plates
        o = (x, 1.55, 0); s.turn('body', 'chrome', 0x6e6a66, o, (0, 0, 1), [(0.5, -5.2), (0.51, -5.55)], 36, cap=False)
        for i in range(16):
            a = TAU * i / 16; V = []
            for r, z in ((0.51, -5.5), (0.5, -5.85), (0.44, -6.2), (0.37, -6.45)): V += [(x + math.cos(a + e) * r, 1.55 + math.sin(a + e) * r, z) for e in (-0.18, 0, 0.18)]
            s.mesh('body', 'chrome', 0x5c5854 if i % 2 else 0x6c6863, V, [(j * 3 + k, j * 3 + k + 1, j * 3 + k + 4, j * 3 + k + 3) for j in range(3) for k in range(2)], solid=0.016)
        s.turn('body', 'dark', 0x2a211c, o, (0, 0, -1), [(0.36, 6.42), (0.42, 5.9), (0.4, 5.2), (0.001, 5.15)], 30, cap=False); s.turn('body', 'led', 0xff8a3a, o, (0, 0, -1), [(0.34, 5.42), (0.29, 5.42)], 30, cap=False); s.turn('body', 'led', 0xffb060, o, (0, 0, -1), [(0.2, 5.4), (0.16, 5.4)], 24, cap=False); [s.rod('body', 'dark', 0x4a3a30, (x, 1.55, -5.4), (x + math.cos(a) * 0.37, 1.55 + math.sin(a) * 0.37, -5.4), 0.014, 5) for a in (0.4 + TAU * i / 8 for i in range(8))]
    s.leg(0, 4.6, 0.26, 0.17, 1.1, door=K); s.leg(1.3, -1.9, 0.34, 0.22, 1.1, False, True, door=K); s.lights(4.72, 1.67, -3.0, (0, 2.06, -4.86), 0.8); s.pipe('body', 'dark', D, [(0, 1.39, 8.15), (0, 1.38, 8.75)], [0.016, 0.006], 8, 1); s.seat(0, 1.42, 2.95, 0x33372f, 0x9a2a1c); s.plate('body', 'paint', K, [(-0.6, 2.46), (-0.8, 2.7), (-1.0, 2.7), (-1.05, 2.42)], -0.012, 0.012, 0.003); return s, {}

def bhramar():
    s = Sky(); BB = [(-5.1, 1.75, 0.04, 0.06), (-4.4, 1.72, 0.09, 0.11), (-2, 1.7, 0.13, 0.16), (-1.2, 1.66, 0.42, 0.44), (-0.5, 1.5, 0.76, 0.8), (0.5, 1.36, 0.82, 0.86), (1.4, 1.14, 0.62, 0.62), (1.85, 1.0, 0.26, 0.28), (1.95, 0.98, 0.1, 0.1)]
    s.hull('body', 'coat', COAT, [(*s.sec(BB, z)[:0], z, *s.sec(BB, z)) for z in (-5.1, -4.4, -3.2, -2, -1.6, -1.2, -0.85, -0.5)], 34, 30); n = 25; Z = [-0.5 + 2.44 * i / 24 for i in range(25)]; V = [s.on(BB, z, PI * 0.96 + (TAU + 0.125 - PI * 0.96) * i / 24) for z in Z for i in range(n)]; s.mesh('body', 'coat', COAT, V, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(24) for i in range(n - 1)], solid=0.03)
    s.hull('body', 'glass', 0xffffff, [(z, *s.sec(BB, z)) for z in (-0.5, 0, 0.5, 1, 1.4, 1.7, 1.85, 1.95)], 26, 26, a0=0.1, a1=PI - 0.1); s.pipe('body', 'coat', COAT, [s.on(BB, -0.48, 0.1 + (PI - 0.2) * i / 14, 0.012) for i in range(15)], 0.035, 8, 2); s.pipe('body', 'dark', DARK, [s.on(BB, -0.5 + 2.4 * i / 12, PI / 2, 0.006) for i in range(13)], 0.02, 6, 2); s.pipe('body', 'dark', DARK, [s.on(BB, 0.42, a, 0.006) for a in [0.12 + 0.72 * i / 6 for i in range(7)]], 0.018, 6, 2, True); s.seams('body', BB, (-3.4, -1.7), 0.01, 0x4a4d52); s.patch('body', 'paint', 0xf2f1ec, BB, -4.8, -0.9, -0.16, 0.1, 0.005, nz=26, na=2)
    s.box('body', 'dark', 0x34373c, (0, 2.3, -0.5), (0.42, 0.34, 1.1), 0.08, seg=3); s.turn('body', 'chrome', 0x8a7a66, (0.16, 2.28, -1.0), (0.1, 0.12, -1), [(0.075, 0), (0.075, 0.3), (0.06, 0.3), (0.055, 0.05)], 18, True, cap=False); s.rod('body', 'chrome', STEEL, (0, 2.3, -0.35), (0, 2.74, -0.35), 0.055, 14); [s.rod('body', 'chrome', 0x9a9ea2, (math.cos(a) * 0.16, 2.35, -0.35 + math.sin(a) * 0.16), (math.cos(a) * 0.12, 2.62, -0.35 + math.sin(a) * 0.12), 0.012, 6) for a in (0.3, 2.4, 4.5)]
    s.shroud(0, 1.78, -4.85, 0.42, COAT, 'coat'); s.wing('body', 'coat', COAT, [(0, 2.15, -4.5, 0.75, 0.12), (0, 3, -5.15, 0.4, 0.06)], True, False); s.wing('body', 'coat', COAT, [(0, 1.74, -3.8, 0.42, 0.06), (0.8, 1.74, -3.9, 0.3, 0.035)])
    s.pipe('body', 'dark', DARK, [(0.85, 0.05, -1.25), (0.85, 0.05, 0.9), (0.85, 0.12, 1.2), (0.85, 0.32, 1.42)], 0.045, 12, 8, True); [s.pipe('body', 'dark', DARK, [(0.85, 0.07, z), (0.74, 0.42, z), (0.34, 0.72, z)], 0.036, 10, 6, True) for z in (-0.75, 0.5)]; s.box('body', 'dark', 0x3a3d42, (0.85, 0.11, 0.0), (0.12, 0.02, 0.9), 0.006, both=True)
    for x in (-0.3, 0.3): s.seat(x, 0.86, 0.02, 0x2a2c30)
    s.lights(0.8, 1.74, -4.05, (0, 3.02, -5.45), 0.6); s.turn('body', 'lamp', 0xfff4d8, (0, 0.72, 1.62), (0, -0.2, 1), [(0.1, 0), (0.08, 0.05), (0.001, 0.07)], 16); s.rotor(3, 4.1, 0.2, 0.42, hub=0.085); return s, {'spin': ((0, 0, 0), 0)}

def hansa():
    s = Sky(); HB = [(-7, 2.7, 0.06, 0.1), (-6, 2.6, 0.16, 0.2), (-2.9, 2.3, 0.3, 0.42), (-1.9, 1.95, 0.92, 0.98, 2.6), (0.4, 1.78, 1.12, 1.14, 2.9), (2.2, 1.7, 1.06, 1.04, 2.7), (3.5, 1.42, 0.76, 0.7, 2.3), (4.3, 1.2, 0.3, 0.3), (4.5, 1.16, 0.1, 0.1)]
    s.hull('body', 'coat', COAT, HB, 64, 44); s.patch('body', 'coat2', COAT, HB, -6.7, 4.1, -0.42, -0.02, 0.006, nz=44, na=4); s.patch('body', 'chrome', 0xc8ccd0, HB, -6.7, 4.1, -0.02, 0.02, 0.008, nz=44, na=1); s.seams('body', HB, (-5, -3.3, -1.95), 0.012, 0x8a8e92)
    glazing(s, HB, 2.4, 3.85, 0.3, PI / 2 - 0.045, nz=10, na=9, soft=0.06); glazing(s, HB, 1.4, 2.25, 0.16, 0.94, nz=5, soft=0.14); glazing(s, HB, 0.1, 1.2, 0.16, 0.88, nz=5, soft=0.14); glazing(s, HB, -1.2, -0.1, 0.2, 0.82, nz=5, soft=0.2); glazing(s, HB, 3.35, 4.05, -0.7, -0.28, nz=4, soft=0.3)
    [s.patch('body', 'dark', 0x55585c, HB, *q, 0.008, nz=8, na=10) for q in ((1.3, 1.315, -0.9, 0.98), (2.3, 2.315, -0.9, 0.98), (1.3, 2.31, -0.91, -0.895), (0.02, 0.035, -0.9, 0.96), (0.02, 1.3, -0.91, -0.895))]; s.box('body', 'chrome', 0xc8ccd0, (1.115, 1.66, 1.45), (0.03, 0.03, 0.14), 0.008, both=True); s.box('body', 'chrome', 0x9a9ea2, (1.13, 1.52, -0.6), (0.02, 0.03, 1.5), 0.006, both=True)
    N = [(-2.9, 2.72, 0.08, 0.06), (-1.9, 2.92, 0.5, 0.36, 2.6), (0.5, 2.98, 0.58, 0.42, 2.8), (1.4, 2.86, 0.4, 0.22), (1.75, 2.8, 0.06, 0.05)]; s.hull('body', 'coat', COAT, N, 26, 28); s.seams('body', N, (-1.2, 0.1), 0.012, 0x8a8e92); s.loft('body', 'dark', 0x0e1012, [(0.75, 2.86, 3.2, 0.14), (1.18, 2.88, 3.16, 0.13)], 1, 14, both=True, at=0.42); s.pipe('body', 'coat', COAT, [(0.42 + math.cos(a) * 0.15, 3.02 + math.sin(a) * 0.17, 1.19) for a in (TAU * i / 14 for i in range(15))], 0.022, 6, 1, True)
    s.turn('body', 'chrome', 0x7a6c5c, (0.36, 2.94, -1.7), (0.35, 0.16, -1), [(0.18, 0), (0.18, 0.42), (0.2, 0.62), (0.17, 0.62), (0.15, 0.1)], 24, True, cap=False); s.turn('body', 'dark', 0x15110e, (0.36, 2.94, -1.7), (0.35, 0.16, -1), [(0.16, 0.4), (0.001, 0.36)], 20, True, cap=False); s.rod('body', 'chrome', STEEL, (0, 3.2, -0.2), (0, 3.56, -0.2), 0.09, 18); [s.rod('body', 'chrome', 0x9a9ea2, (math.cos(a) * 0.3, 3.2, -0.2 + math.sin(a) * 0.3), (math.cos(a) * 0.2, 3.52, -0.2 + math.sin(a) * 0.2), 0.016, 6) for a in (0.3, 1.9, 3.4, 5)]
    s.shroud(0, 2.72, -6.5, 0.56, COAT, 'coat2'); T = [(0, 3.2, -5.9, 1.05, 0.17), (0, 4.4, -6.9, 0.55, 0.08)]; s.wing('body', 'coat2', COAT, T, True, False); s.wing('body', 'coat', COAT, [(0, 2.5, -5, 0.6, 0.08), (1.3, 2.5, -5.15, 0.42, 0.05)]); s.wing('body', 'coat2', COAT, [(1.28, 2.2, -5.1, 0.42, 0.04), (1.32, 2.85, -5.25, 0.36, 0.035)], True)
    s.leg(0, 3, 0.22, 0.16, 0.9); s.leg(1.1, -1.4, 0.28, 0.2, 0.95, False, True); s.loft('body', 'coat2', COAT, [(-2.3, 0.95, 1.1, 0.08), (-1.7, 0.82, 1.25, 0.3), (-0.8, 0.82, 1.22, 0.3), (0.0, 0.95, 1.1, 0.06)], 1, 14, both=True, at=1.0); s.lights(1.32, 2.5, -5.4, (0, 4.4, -7.5), 0.7); s.turn('body', 'lamp', 0xfff4d8, (0.2, 0.76, 3.1), (0, -0.2, 1), [(0.1, 0), (0.08, 0.05), (0.001, 0.07)], 16, True); [s.pipe('body', 'dark', DARK, [s.on(HB, 3.55, 1.25, 0.03), s.on(HB, 2.75, 0.9, 0.035)], 0.012, 5, 3, True)]; s.plate('body', 'dark', DARK, [(-3.4, 2.7), (-3.5, 3.0), (-3.65, 3.0), (-3.7, 2.68)], -0.01, 0.01, 0.003); s.rotor(5, 5.6, 0.26, 0.6, hub=0.115); return s, {'spin': ((0, 0, 0), 0)}

def rudra():
    s = Sky(); A, B = 0xb89a68, 0x2e3033; s.camo = 'sand'; RB = [(-8.2, 2.6, 0.1, 0.16), (-7, 2.4, 0.24, 0.3, 2.8), (-3.2, 1.95, 0.42, 0.52, 3), (-1.8, 1.8, 0.72, 0.8, 3.6), (1, 1.66, 0.78, 0.86, 3.6), (2.4, 1.36, 0.68, 0.62, 3.4), (4, 1.12, 0.56, 0.42, 3.2), (4.9, 1.04, 0.38, 0.26, 2.8)]
    s.hull('body', 'paint', A, RB, 64, 40); [s.patch('body', 'paint', B, RB, z0, z1, a0, a1, 0.006, nz=10, na=8, slant=sl) for z0, z1, a0, a1, sl in ((0.2, 2.6, -0.5, 0.35, 0.8), (-2.8, -1.4, -0.2, 1.2, -0.5), (-6, -5, -1.4, 1.4, -0.4), (3.7, 4.5, -0.8, 0.3, 0.2))]; s.seams('body', RB, (-6.4, -4.4, -2.4, 0.1, 3.2), 0.014, 0x6a5a40); [s.patch('body', 'dark', 0x4a4236, RB, *q, 0.009, nz=2, na=2) for q in ((-1.2, -0.3, -0.5, -0.2), (3.0, 3.5, -0.3, 0.1), (-4.0, -3.5, -0.3, 0.3))]
    for z, y, Ln, r, h in ((1.25, 2.3, 1.3, 0.47, 0.68), (2.75, 1.62, 1.35, 0.45, 0.66)):
        P = [(-Ln / 2, 0.24), (-Ln / 2 + 0.22, h), (Ln / 2 - 0.5, h * 0.86), (Ln / 2, 0.06)]; V = lambda x, i: (x * (0.74 if i % 3 else 1) * r, y + P[i][1], z + P[i][0]); c = lambda *q: [tuple(p) for p in q]
        for i in range(3): s.mesh('body', 'glass', 0xffffff, c(V(1, i), V(-1, i), V(-1, i + 1), V(1, i + 1)), [(0, 1, 2, 3)]); [s.rod('body', 'paint', B, V(x, i), V(x, i + 1), 0.036, 10) for x in (1, -1)]
        for x in (1, -1): s.mesh('body', 'glass', 0xffffff, c(V(x, 0), V(x, 1), V(x, 2), V(x, 3)), [(0, 1, 2, 3)]); s.rod('body', 'paint', A, V(x, 0), V(x, 3), 0.05, 10)
        [s.rod('body', 'paint', B, V(1, i), V(-1, i), 0.032, 10) for i in range(4)]; s.seat(0, y - 0.32, z - 0.06, 0x2a2c30); s.box('body', 'dark', 0x1a1c1e, (0, y - 0.42, z), (r * 1.7, 0.08, Ln), 0.01)
    for x in (1,): s.loft('body', 'paint', A, [(-2.4, 2.3, 2.7, 0.14), (-1.9, 2.26, 2.92, 0.3, 4), (-0.4, 2.28, 2.98, 0.32, 4), (0.12, 2.32, 2.94, 0.28, 4)], 1, 18, both=True, at=0.76); s.loft('body', 'dark', 0x0e0f10, [(-0.1, 2.4, 2.86, 0.21, 4), (0.135, 2.38, 2.88, 0.22, 4)], 0, 18, both=True, at=0.76); s.turn('body', 'chrome', 0x6a5e50, (0.8, 2.56, -2.2), (0.45, 0.2, -1), [(0.2, 0), (0.22, 0.5), (0.19, 0.5), (0.17, 0.1)], 22, True, cap=False)
    W = [(0.6, 1.62, 0.5, 1.5, 0.2), (2.35, 1.5, 0.2, 1, 0.12)]; s.wing('body', 'paint', A, W)
    for u, y, q in ((1.45, 1.22, A), (2.1, 1.18, B)):
        s.turn('body', 'paint', q, (u, y, 0), (0, 0, 1), [(0.1, -0.92), (0.2, -0.75), (0.21, 0.5), (0.19, 0.62), (0.17, 0.62), (0.16, 0.5), (0.001, 0.5)], 24, True); s.box('body', 'dark', B, (u, y + 0.22, -0.1), (0.07, 0.18, 0.6), 0.01, both=True); [s.turn('body', 'dark', 0x101112, (u + math.cos(a) * 0.105, y + math.sin(a) * 0.105, 0.5), (0, 0, 1), [(0.036, 0), (0.036, 0.115), (0.026, 0.115), (0.024, 0.01), (0.001, 0.01)], 8, True) for a in (TAU * i / 6 for i in range(6))]
    s.leg(0.98, 1.5, 0.3, 0.22, 1.15, False, True); s.leg(0, -6.4, 0.24, 0.16, 1.9, False); s.turn('body', 'dark', B, (0, 0.44, 4.1), (0, 1, 0), [(0.05, 0), (0.2, 0.06), (0.24, 0.24), (0.18, 0.42)], 20); s.rod('body', 'dark', 0x1a1c1e, (0, 0.62, 4.1), (0, 0.58, 5.9), 0.042, 12); s.turn('body', 'dark', 0x101214, (0, 0.585, 5.75), (0, 0, 1), [(0.065, 0), (0.07, 0.3), (0.03, 0.3), (0.025, 0.1)], 14, cap=False); s.pipe('body', 'dark', 0x55503f, [(0.2, 0.7, 4.1), (0.36, 0.72, 3.8), (0.4, 0.9, 3.5)], 0.05, 8, 5)
    s.turn('body', 'dark', B, (0, 1.24, 4.62), (0, 1, 0), [(0.18, 0), (0.2, 0.06), (0.2, 0.2), (0.12, 0.31), (0.001, 0.34)], 22); s.turn('body', 'visor', 0x2a1a4a, (0.07, 1.38, 4.8), (0, 0, 1), [(0.055, 0), (0.04, 0.03), (0.001, 0.035)], 14, True); s.rod('body', 'chrome', 0x55585c, (0, 2.9, -0.5), (0, 4.0, -0.5), 0.12, 18); [s.rod('body', 'dark', B, (x, 2.9, -0.35), (x * 0.5, 3.86, -0.44), 0.035, 8) for x in (-0.26, 0.26)]; s.loft('body', 'paint', 0x4a453a, [(-2.2, 2.5, 2.7, 0.2), (-1.7, 2.4, 3.02, 0.46, 4), (0.1, 2.4, 3.0, 0.48, 4), (0.5, 2.4, 2.7, 0.3, 4)], 1, 18)
    s.shroud(0, 2.7, -7.7, 0.72, A, w=0.2); T = [(0, 3.3, -7.1, 1.3, 0.25), (0, 5, -8.4, 0.7, 0.12)]; s.wing('body', 'paint', A, T, True, False); s.wing('body', 'paint', B, [(0, 4.4, -7.94, 0.92, 0.18), (0, 5.02, -8.41, 0.7, 0.13)], True, False); s.wing('body', 'paint', B, [(0, 4, -7.8, 0.9, 0.1), (1.2, 4.05, -8, 0.5, 0.05)]); s.lights(2.38, 1.52, -0.3, (0, 5.0, -9.15), 0.7); [s.box('body', 'dark', B, (0.62, 2.0, z), (0.2, 0.16, 0.2), 0.02, both=True) for z in (-3.4,)]; s.rotor(5, 6.6, 0.34, 0.75, tip=0x2b2e33, hub=0.15); return s, {'spin': ((0, 0, 0), 0)}

# ------------------------------------------------------------------ five more for the army. The seat is where it is in the Trishul, so that one cockpit fits them all.
def burner(s, x, y, z, r, hexa=0x5c5854, n=16):
    """A crown of plates, and the fire far inside. z: its rim."""
    k = r / 0.37; o = (x, y, 0); s.turn('body', 'chrome', 0x6e6a66, o, (0, 0, 1), [(0.5 * k, z + 1.25), (0.51 * k, z + 0.9)], 34, cap=False)
    for i in range(n):
        a = TAU * i / n; V = [(x + math.cos(a + e) * q * k, y + math.sin(a + e) * q * k, z + d) for q, d in ((0.51, 0.95), (0.5, 0.6), (0.44, 0.25), (0.37, 0)) for e in (-PI / n * 0.92, 0, PI / n * 0.92)]; s.mesh('body', 'chrome', hexa if i % 2 else 0x6c6863, V, [(j * 3 + m, j * 3 + m + 1, j * 3 + m + 4, j * 3 + m + 3) for j in range(3) for m in range(2)], solid=0.016)
    s.turn('body', 'dark', 0x2a211c, o, (0, 0, 1), [(0.36 * k, z + 0.03), (0.42 * k, z + 0.55), (0.4 * k, z + 1.25), (0.001, z + 1.3)], 28, cap=False); s.turn('body', 'led', 0xff8a3a, o, (0, 0, 1), [(0.34 * k, z + 1.03), (0.29 * k, z + 1.03)], 28, cap=False); s.turn('body', 'led', 0xffb060, o, (0, 0, 1), [(0.2 * k, z + 1.05), (0.16 * k, z + 1.05)], 22, cap=False)
def bubble(s, K, tint=0x6a5426, spine=True, end=-4.8):
    if spine: s.hull('body', 'paint', K, [(end, 2.02, 0.08, 0.07), (-3, 2.1, 0.38, 0.22), (0, 2.18, 0.46, 0.3), (1.9, 2.25, 0.42, 0.3), (2.4, 2.24, 0.38, 0.2)], 24, 24)
    C = [(1.7, 2.24, 0.2, 0.1), (2.3, 2.26, 0.39, 0.36), (3.3, 2.24, 0.42, 0.48), (4.3, 2.06, 0.36, 0.4), (5.2, 1.9, 0.18, 0.14), (5.45, 1.88, 0.03, 0.03)]; s.hull('body', 'visor', tint, C, 34, 24, a0=0.02, a1=PI - 0.02); [s.pipe('body', 'dark', 0x2c2f34, [s.on(C, z, a, 0.006) for a in [0.02 + (PI - 0.04) * i / 14 for i in range(15)]], 0.022, 8, 2) for z in (4.18, 2.2)]; s.pipe('body', 'dark', 0x2c2f34, [s.on(C, z, 0.03, 0.012) for z in (1.75, 2.3, 3.3, 4.3, 5.1, 5.42)], 0.028, 8, 6, True); s.seat(0, 1.42, 2.95, 0x33372f, 0x9a2a1c)
def feet(s, K, w=1.3, zn=4.6, zm=-1.9, tip=(4.4, 1.6, -3), tail=(0, 2.0, -5)): s.leg(0, zn, 0.26, 0.17, 1.1, door=K); s.leg(w, zm, 0.34, 0.22, 1.1, False, True, door=K); s.lights(*tip, tail, 0.8)
def bombs(s, at, z, y, hexa=0xd8dade, L=2.4, r=0.09):
    for x in at: s.turn('body', 'paint', hexa, (x, y, z), (0, 0, 1), [(r * 0.8, -L / 2), (r, -L / 2 + 0.06), (r, L * 0.3), (r * 0.7, L * 0.42), (0.001, L / 2)], 14, True); s.turn('body', 'paint', 0xb8322a, (x, y, z), (0, 0, 1), [(r * 1.02, L * 0.2), (r * 1.02, L * 0.24)], 14, True, cap=False); [s.box('body', 'paint', hexa, (x + math.cos(a) * r * 1.7, y + math.sin(a) * r * 1.7, z - L * 0.42), (0.015 + abs(math.cos(a)) * r * 1.8, 0.015 + abs(math.sin(a)) * r * 1.8, 0.24), 0.003, both=True) for a in (0, PI / 2, PI, PI * 1.5)]; s.box('body', 'dark', 0x3a3e43, (x, y + r + 0.07, z), (0.06, 0.16, 0.8), 0.01, both=True)
def shyen():
    """The hawk: one engine, a triangle of a wing, two small ones in front."""
    s = Sky(); K, L = 0x8c98a4, 0xa8b2bc; s.camo = True; BB = [(-5.6, 1.62, 0.5, 0.5), (-4, 1.66, 0.72, 0.64), (-1, 1.66, 0.82, 0.68, 2.3), (1.4, 1.62, 0.74, 0.66, 2.4), (3.6, 1.6, 0.58, 0.54, 2.3), (6, 1.54, 0.38, 0.34), (7.9, 1.46, 0.1, 0.09), (8.5, 1.44, 0.02, 0.02)]
    s.hull('body', 'paint', K, BB, 74, 42); s.patch('body', 'paint', 0x4d5258, BB, 6.9, 8.35, -PI / 2, PI / 2, 0.005, nz=10, na=14); s.seams('body', BB, (-4.4, -2.6, -0.6, 1.2, 5.2), 0.012, 0x4f565d); s.loft('body', 'paint', K, [(-1.6, 0.86, 1.5, 0.5, 4), (0.6, 0.72, 1.4, 0.52, 5), (2.6, 0.72, 1.3, 0.5, 6), (3.1, 0.78, 1.26, 0.47, 6)], 1, 26); s.loft('body', 'dark', 0x0b0c0e, [(2.9, 0.82, 1.22, 0.43, 6), (3.115, 0.82, 1.22, 0.43, 6)], 0, 26); bubble(s, K)
    W = [(0.6, 1.5, 2.3, 7.4, 0.3), (2.4, 1.5, -0.6, 4.4, 0.18), (4.5, 1.5, -3.9, 0.95, 0.05)]; s.wing('body', 'paint', K, W, n=9); s.flap('body', W, 0.12, 0.52, 0.84, w=0.02); s.flap('body', W, 0.55, 0.93, 0.76, w=0.02); s.flap('body', W, 0.06, 0.96, 0.03, 0.07, w=0.014, both=False); C = [(0.5, 1.92, 4.5, 1.7, 0.12), (2.0, 2.05, 3.2, 0.6, 0.04)]; s.wing('body', 'paint', L, C, n=6)
    T = [(0, 2.05, -1.5, 3.9, 0.24), (0, 3.1, -3.1, 2.6, 0.16), (0, 4.55, -5.1, 1.2, 0.07)]; s.wing('body', 'paint', K, T, True, False, 7); s.flap('body', T, 0.14, 0.92, 0.72, up=True, twin=False, w=0.016); s.wing('body', 'paint', 0x1f5aa8, [(0, 4.1, -4.48, 1.63, 0.1), (0, 4.56, -5.11, 1.21, 0.078)], True, False, 3); burner(s, 0, 1.62, -6.5, 0.44); bombs(s, (2.0, 3.1), -1.4, 1.2); s.turn('body', 'paint', 0xd8dade, (4.5, 1.5, -3.2), (0, 0, 1), [(0.05, -1.3), (0.06, 0.6), (0.001, 1.2)], 12, True); feet(s, K, 1.15, tip=(4.56, 1.56, -4.6)); return s, {}
def ulka():
    """The meteor: all edges, so that nothing comes back from it. Two tails leaning out."""
    s = Sky(); K, L = 0x474d55, 0x585f68; BB = [(-5.4, 1.6, 1.25, 0.3, 1.5), (-3, 1.64, 1.55, 0.5, 1.5), (0, 1.64, 1.5, 0.62, 1.45), (2.2, 1.6, 1.0, 0.6, 1.45), (4.2, 1.56, 0.66, 0.5, 1.5), (6.4, 1.5, 0.36, 0.3, 1.5), (8.1, 1.44, 0.03, 0.03, 1.6)]
    s.hull('body', 'paint', K, BB, 70, 48, angle=24); bubble(s, K, 0x7a5a1e, True, -5.0); s.seams('body', BB, (-4, -1.8, 0.8, 5.2), 0.012, 0x2c3036)
    s.loft('body', 'paint', K, [(-1.8, 1.24, 1.9, 0.45, 4), (0.8, 1.1, 1.92, 0.5, 5), (2.2, 1.14, 1.88, 0.42, 6)], 1, 22, both=True, at=1.2); s.loft('body', 'dark', 0x0b0c0e, [(2.0, 1.2, 1.82, 0.36, 6), (2.215, 1.2, 1.82, 0.36, 6)], 0, 22, both=True, at=1.2)
    W = [(1.0, 1.62, 2.4, 7.0, 0.3), (2.6, 1.6, -0.1, 4.1, 0.18), (5.0, 1.56, -3.5, 0.9, 0.05)]; s.wing('body', 'paint', K, W, n=8); s.flap('body', W, 0.12, 0.5, 0.8, w=0.02, hexa=0x2c3036); s.flap('body', W, 0.53, 0.93, 0.74, w=0.02, hexa=0x2c3036); H = [(1.2, 1.56, -3.4, 2.7, 0.13), (3.3, 1.54, -5.4, 0.8, 0.04)]; s.wing('body', 'paint', L, H, n=6)
    T = [(1.2, 1.85, -2.4, 2.6, 0.14), (2.35, 3.5, -4.3, 1.1, 0.06)]; s.wing('body', 'paint', K, T, True, True, 8); s.flap('body', T, 0.12, 0.92, 0.7, up=True, w=0.016, hexa=0x2c3036); s.wing('body', 'paint', 0xc87a1e, [(2.2, 3.28, -4.05, 1.3, 0.074), (2.36, 3.51, -4.31, 1.105, 0.066)], True, True, 2); [burner(s, x, 1.55, -6.1, 0.36, 0x44464a) for x in (0.55, -0.55)]; feet(s, K, 1.4, tip=(4.95, 1.6, -4.0), tail=(0, 1.95, -5.2)); return s, {}
def vetaal():
    """The small old one: a hole in its nose for a mouth, wings swept back, and very loud."""
    s = Sky(); K = 0xb8a47c; s.camo = True; BB = [(-5.4, 1.62, 0.46, 0.46), (-3.6, 1.64, 0.68, 0.64), (0, 1.62, 0.8, 0.74), (3.4, 1.58, 0.7, 0.66), (5.8, 1.56, 0.56, 0.55), (7.1, 1.55, 0.46, 0.46), (7.3, 1.55, 0.42, 0.42)]
    s.hull('body', 'paint', K, BB, 66, 40); s.turn('body', 'chrome', 0xc8ccd0, (0, 1.55, 7.05), (0, 0, 1), [(0.47, 0), (0.45, 0.2), (0.4, 0.26), (0.36, 0.16)], 34, cap=False, angle=60); s.turn('body', 'dark', 0x0b0c0e, (0, 1.55, 6.9), (0, 0, 1), [(0.37, 0.36), (0.37, 0), (0.001, -0.02)], 30, cap=False); s.turn('body', 'paint', 0x3f6a3a, (0, 1.55, 6.9), (0, 0, 1), [(0.2, 0), (0.16, 0.4), (0.001, 0.95)], 24); s.pipe('body', 'chrome', 0x9a9ea4, [(0, 1.98, 7.1), (0, 2.0, 7.7), (0, 2.0, 8.4)], [0.022, 0.016, 0.006], 8, 3); s.seams('body', BB, (-3.4, -1.6, 0.6, 5.4), 0.012, 0x6a5e46); bubble(s, K, 0x2a3a34)
    W = [(0.6, 1.55, 1.7, 3.4, 0.28), (4.2, 1.42, -2.4, 1.5, 0.12)]; s.wing('body', 'paint', K, W, n=12); s.flap('body', W, 0.08, 0.46, 0.76, w=0.018); s.flap('body', W, 0.5, 0.94, 0.74, w=0.018); [s.plate('body', 'paint', K, [(1.75 - u * 1.13 + 0.05, 1.56), (1.75 - u * 1.13 - 0.2, 1.82), (1.75 - u * 1.13 - 2.0, 1.76), (1.75 - u * 1.13 - 2.4, 1.5)], u - 0.012, u + 0.012, 0.004, True) for u in (2.2,)]; H = [(0.3, 1.86, -4.1, 1.8, 0.12), (2.2, 1.86, -5.8, 0.8, 0.04)]; s.wing('body', 'paint', K, H, n=6)
    T = [(0, 2.0, -2.2, 3.4, 0.22), (0, 4.1, -5.0, 1.5, 0.09)]; s.wing('body', 'paint', K, T, True, False, 10); s.flap('body', T, 0.16, 0.92, 0.74, up=True, twin=False, w=0.016); s.wing('body', 'paint', 0xb8322a, [(0, 3.6, -4.33, 1.95, 0.13), (0, 4.11, -5.01, 1.5, 0.098)], True, False, 3); burner(s, 0, 1.62, -6.3, 0.4); [s.turn('body', 'paint', 0x8a8e92, (x, 1.0, 0.1), (0, 0, 1), [(0.02, -1.7), (0.2, -0.9), (0.22, 0.4), (0.16, 1.1), (0.001, 1.6)], 18, True) for x in (2.6,)]; s.box('body', 'paint', K, (2.6, 1.3, 0), (0.08, 0.3, 1.2), 0.01, both=True); feet(s, K, 1.2, tip=(4.22, 1.46, -3.0), tail=(0, 4.1, -6.5)); return s, {}
def rakshak():
    """The guardian: slow, straight wings, two engines high on its back, and one very big gun."""
    s = Sky(); K, D = 0x5e6a4a, 0x454e36; s.camo = True; BB = [(-7.2, 1.95, 0.14, 0.2), (-5, 1.85, 0.5, 0.5), (-2, 1.7, 0.78, 0.76, 2.4), (2, 1.6, 0.78, 0.74, 2.5), (4.6, 1.52, 0.62, 0.58, 2.4), (6.4, 1.45, 0.44, 0.42), (7.4, 1.4, 0.24, 0.24), (7.7, 1.38, 0.06, 0.06)]
    s.hull('body', 'paint', K, BB, 70, 40); s.seams('body', BB, (-4.4, -1.4, 1.2, 5.2), 0.012, 0x2f3626); bubble(s, K, 0x2c3a3a, True, -4.0); [s.turn('body', 'dark', 0x1a1c1e, (math.cos(a) * 0.075, 1.16 + math.sin(a) * 0.075, 6.9), (0, 0, 1), [(0.03, 0), (0.03, 1.35), (0.02, 1.35), (0.018, 1.1)], 10, cap=False) for a in (TAU * i / 7 for i in range(7))]; s.turn('body', 'dark', 0x2a2d30, (0, 1.16, 6.6), (0, 0, 1), [(0.14, 0), (0.14, 0.8), (0.11, 0.84)], 20)
    W = [(0.6, 1.35, 1.3, 2.7, 0.36), (3.2, 1.35, 1.2, 2.6, 0.34), (7.0, 1.75, 0.7, 1.7, 0.2)]; s.wing('body', 'paint', K, W, n=8); s.flap('body', W, 0.12, 0.48, 0.72, w=0.02, hexa=0x2f3626); s.flap('body', W, 0.55, 0.94, 0.72, w=0.02, hexa=0x2f3626); s.engine('body', 1.35, 2.85, -3.0, 0.62, 2.7, K, blades=18); s.wing('body', 'paint', K, [(0.4, 2.2, -2.3, 1.8, 0.3), (1.0, 2.6, -2.3, 1.8, 0.26)], n=4)
    H = [(0.2, 1.95, -5.4, 1.9, 0.2), (2.8, 1.95, -5.6, 1.6, 0.15)]; s.wing('body', 'paint', K, H, n=6); s.flap('body', H, 0.05, 0.95, 0.66, w=0.016, hexa=0x2f3626); T = [(2.8, 1.5, -5.3, 1.9, 0.14), (2.8, 3.6, -5.9, 1.2, 0.09)]; s.wing('body', 'paint', K, T, True, True, 7); s.flap('body', T, 0.25, 0.93, 0.66, up=True, w=0.016, hexa=0x2f3626); bombs(s, (1.9, 2.7, 3.7, 4.7), 0.2, 0.88, 0x6a6e5a, 2.0, 0.11); [s.loft('body', 'paint', D, [(-1.6, 0.9, 1.2, 0.1), (-1.0, 0.8, 1.36, 0.26), (0.9, 0.8, 1.36, 0.28), (1.7, 0.95, 1.2, 0.1)], 1, 14, both=True, at=1.4)]; feet(s, K, 1.4, 4.4, 0.2, tip=(7.02, 1.8, 0.1), tail=(0, 2.0, -7.3)); return s, {}
def chhaya():
    """The shadow: nothing but wing, black as a hole in the night."""
    s = Sky(); K, L = 0x23262b, 0x2e3238; BB = [(-4.6, 1.62, 1.3, 0.12, 2.4), (-2.4, 1.72, 2.1, 0.5, 2.2), (0.6, 1.78, 2.2, 0.78, 2.1), (3, 1.7, 1.3, 0.72, 2), (5, 1.6, 0.6, 0.42), (6.5, 1.52, 0.1, 0.08), (6.8, 1.5, 0.02, 0.02)]; s.hull('body', 'paint', K, BB, 60, 46, angle=34); bubble(s, K, 0x4a3a16, True, -1.6); s.seams('body', BB, (-2, 0.4, 4.6), 0.012, 0x14161a)
    W = [(0.5, 1.6, 5.0, 9.4, 0.5), (3.4, 1.62, 1.7, 5.2, 0.42), (6.4, 1.66, -1.7, 2.9, 0.2), (9.2, 1.7, -4.9, 1.0, 0.05)]; s.wing('body', 'paint', K, W, n=8); s.flap('body', W, 0.3, 0.52, 0.76, w=0.022, hexa=0x101216); s.flap('body', W, 0.56, 0.76, 0.72, w=0.022, hexa=0x101216); s.flap('body', W, 0.78, 0.96, 0.7, w=0.02, hexa=0x101216); s.flap('body', W, 0.05, 0.97, 0.03, 0.06, w=0.014, hexa=0x101216, both=False)
    s.loft('body', 'paint', L, [(-3.4, 1.86, 2.0, 0.5, 4), (-1.6, 1.84, 2.4, 0.62, 5), (0.6, 1.86, 2.5, 0.56, 6), (1.3, 1.92, 2.42, 0.48, 6)], 1, 22, both=True, at=1.55); s.loft('body', 'dark', 0x08090a, [(1.1, 1.98, 2.36, 0.42, 6), (1.32, 1.98, 2.36, 0.42, 6)], 0, 22, both=True, at=1.55); s.loft('body', 'dark', 0x3a2a20, [(-3.9, 1.84, 1.94, 0.42, 6), (-3.3, 1.85, 1.98, 0.46, 6)], 0, 20, both=True, at=1.55); s.box('body', 'led', 0xb05a20, (1.55, 1.9, -3.93), (0.6, 0.04, 0.02), 0.004, both=True); feet(s, K, 2.2, 4.0, -1.5, tip=(9.15, 1.74, -5.4), tail=(0, 1.72, -4.75)); return s, {}
JETS = dict(shyen=(shyen, 28000, 2400), ulka=(ulka, 28000, 2400), vetaal=(vetaal, 26000, 2300), rakshak=(rakshak, 32000, 2700), chhaya=(chhaya, 24000, 2200))

ALL = dict(sampati=(sampati, 26000, 2600), pushpak=(pushpak, 34000, 3000), vimana=(vimana, 52000, 4200), gajraj=(gajraj, 56000, 4600), trishul=(trishul, 40000, 3000), bhramar=(bhramar, 26000, 2600), hansa=(hansa, 38000, 3200), rudra=(rudra, 40000, 3200), **JETS)
def wear(s, P):
    """No machine is one flat colour: patches of shade, a little dirt below, and paint in two tones where it is that kind of machine."""
    n = lambda f, a, b, c: np.sin(P[:, 0] * f + a) * np.sin(P[:, 1] * f * 1.7 + b) * np.sin(P[:, 2] * f * 0.8 + c); k = 1 - 0.05 * np.clip(n(1.9, 0.4, 1.1, 2.2) + n(4.3, 2.4, 0.1, 1.2), -1, 1); c = getattr(s, 'camo', None)
    if c: q = np.sin(P[:, 2] * 1.05 + 0.7 * np.sin(P[:, 0] * 1.3) + 0.6) + np.sin(np.abs(P[:, 0]) * 1.45 + P[:, 2] * 0.6 + 1.9); k = k * (1 - (0.3 if c is True else 0.2) * np.clip((q - 0.1) * 5, 0, 1))
    return k[:, None]
if __name__ == '__main__':
    name, folder = sys.argv[1:3]; fn, most, lo = ALL[name]; s, frames = fn(); s.wear = lambda P: wear(s, P); s.reach = {'vimana': 1.6, 'gajraj': 2.4, 'pushpak': 0.9}.get(name, 0.6)
    if len(sys.argv) > 3:
        import look; k = {'vimana': 2.1, 'gajraj': 3.3, 'pushpak': 1.05, 'rudra': 1.05, 'trishul': 0.95, 'hansa': 0.95, 'bhramar': 0.68, 'chhaya': 1.25, 'shyen': 0.95, 'ulka': 0.95, 'vetaal': 0.9, 'rakshak': 1.05}.get(name, 0.62); col = {'sampati': 0xd8322a, 'pushpak': 0x1c2430, 'vimana': 0x1c4f8a, 'bhramar': 0xd8a020, 'hansa': 0xf2f1ec}.get(name, 0x888888); spin = [q['o'] for q in s.obs if q['node'] == 'spin']; at = {'sampati': (0, 1.1, 3.12), 'bhramar': (0, 2.88, -0.35), 'hansa': (0, 3.76, -0.2), 'rudra': (0, 4.24, -0.5)}.get(name, (0, 0, 0))
        for o in spin: o.location = kit.W(at)
        s.coat2 = 0xf0a020 if name == 'vimana' else 0x8a1c2a; eye = {'back': (-9 * k, 5.5 * k, -11 * k), 'side': (-15 * k, 3 * k, 2 * k)}.get(sys.argv[3], (-9.5 * k, 3.4 * k, 11 * k)); look.shoot(s, os.path.join(folder, f'{name}_{sys.argv[3]}.png'), col, (1100, 640), (0, 1.6 * k if name != 'gajraj' else 6, 0), eye, 42); sys.exit()
    raw = []; kit.write = lambda path, nodes: raw.append(nodes); tris = s.finish('', frames, lo, 24, most); pickle.dump(raw[0], open(os.path.join(folder, f'{name}.pkl'), 'wb')); print(name, tris)
