"""Four racing cars with open wheels, made in Blender. Our own shapes, no team's.
Usage: python scripts/blender/formula.py FOLDER NAME... | FOLDER look NAME... | FOLDER join"""
import sys, os, math, pickle, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bpy, kit
from kit import TAU, mix
from cabs import Car
CARB, CARB2, GOLD, STEEL, WHITE = 0x101114, 0x1b1d21, 0xd8a030, 0x9aa0a6, 0xf2f2ee
R, X, Z = 0.36, 0.8, (1.78, -1.78)
class Racer(Car):
    def wing(s, mat, hexa, P, both=True, mirror_mid=True, n=9):
        """A blade from the middle outwards. P: rows of (x, y, z of its front edge, chord, how far it is tipped, thickness)."""
        rows = []
        for i in range((len(P) - 1) * 4 + 1):
            k = min(i // 4, len(P) - 2); t = (i - k * 4) / 4; t2 = t * t * (3 - 2 * t); x, y, z, c, a, h = [mix(p, q, t if j == 0 else t2) for j, (p, q) in enumerate(zip(P[k], P[k + 1]))]; ring = []
            for j in range(2 * n): u = j / n if j < n else 2 - j / n; w = 0.5 * (1 - math.cos(math.pi * u)); th = h * 2.6 * (0.2969 * math.sqrt(max(w, 0)) - 0.126 * w - 0.3516 * w * w + 0.2843 * w ** 3 - 0.1015 * w ** 4) * 2; cam = -0.09 * c * math.sin(math.pi * w); dy = cam + (th if j < n else -th); dz = -w * c; ring.append((x, y + dy * math.cos(a) - dz * math.sin(a), z + dy * math.sin(a) + dz * math.cos(a)))
            rows.append(ring)
        m = 2 * n; V = [p for r in rows for p in r]; F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(rows) - 1) for j in range(m)] + [tuple(range(m)), tuple(range(len(V) - m, len(V)))]
        return s.mesh('body', mat, hexa, V, F, mirror=both, angle=50)
    def sheet(s, mat, hexa, pts, x, t=0.012, both=True): return s.plate('body', mat, hexa, pts, x - t / 2, x + t / 2, 0.003, both)
    def loft(s, node, mat, hexa, st, *a, **k):
        if node == 'body' and not hasattr(s, 'skin'): s.skin = st
        return super().loft(node, mat, hexa, st, *a, **k)
    def stripe(s, mat, hexa, L, r, **k):
        """A line that lies on the body. L: (z, how high on its side: -1 the bottom, 0 the widest, 1 the top)."""
        P = []; st = sorted(s.skin)
        for i in range((len(L) - 1) * 5 + 1):
            q = min(i // 5, len(L) - 2); t = i / 5 - q; z, v = mix(L[q][0], L[q + 1][0], t), mix(L[q][1], L[q + 1][1], t); j = max(1, min(len(st) - 1, next((n for n, c in enumerate(st) if c[0] >= z), len(st) - 1))); a, b = st[j - 1], st[j]; f = (z - a[0]) / (b[0] - a[0]); y0, y1, w, n = [mix(a[m], b[m], f) for m in (1, 2, 3, 4)]; P.append((w * 0.985 * (1 - abs(v) ** n) ** (1 / n), (y0 + y1) / 2 + v * (y1 - y0) / 2 * 0.985, z))
        return s.pipe('body', mat, hexa, P, r, 6, 2, True, **k)
    def slick(s, w, rim, face, band=0xe8c020, cover=None):
        n = 'spin'; s.turn(n, 'rubber', 0x141516, (0, 0, 0), (1, 0, 0), [(rim, -w * 0.46), (R * 0.88, -w * 0.5), (R * 0.965, -w * 0.45), (R * 0.995, -w * 0.34), (R, -w * 0.15), (R, w * 0.15), (R * 0.995, w * 0.34), (R * 0.965, w * 0.45), (R * 0.88, w * 0.5), (rim, w * 0.46)], 56, cap=False)
        s.turn(n, 'paint', band, (0, 0, 0), (1, 0, 0), [(R * 0.8, w * 0.498), (R * 0.845, w * 0.503)], 56, cap=False); s.turn(n, 'chrome', face, (0, 0, 0), (1, 0, 0), [(rim * 1.02, -w * 0.46), (rim * 0.96, -w * 0.3), (rim * 0.94, w * 0.3), (rim * 1.02, w * 0.47), (rim * 0.98, w * 0.5), (rim * 0.93, w * 0.44)], 48, cap=False); s.turn(n, 'dark', 0x2a2c30, (0, 0, 0), (1, 0, 0), [(rim * 0.86, w * 0.02), (rim * 0.86, w * 0.1), (rim * 0.3, w * 0.1)], 40)
        if cover is not None: s.turn(n, 'paint', cover, (0, 0, 0), (1, 0, 0), [(rim * 0.94, w * 0.44), (rim * 0.7, w * 0.47), (rim * 0.3, w * 0.45), (0.001, w * 0.44)], 44, cap=False); [s.box(n, 'dark', CARB, (w * 0.468, math.cos(a) * rim * 0.62, math.sin(a) * rim * 0.62), (0.012, rim * 0.5, 0.02), 0.003, a) for a in (TAU * i / 5 for i in range(5))]
        else:
            for i in range(10):
                a = TAU * i / 10
                for e in (-0.09, 0.09): s.rod(n, 'chrome', face, (w * 0.38, math.cos(a) * rim * 0.2, math.sin(a) * rim * 0.2), (w * 0.42, math.cos(a + e) * rim * 0.94, math.sin(a + e) * rim * 0.94), 0.0095, 6)
        s.turn(n, 'gold', GOLD, (0, 0, 0), (1, 0, 0), [(rim * 0.2, w * 0.3), (rim * 0.19, w * 0.45), (rim * 0.1, w * 0.5), (0.001, w * 0.5)], 20, cap=False)
    def arms(s, zf=1.78, zr=-1.78, y=0.36, bf=0.17, br=0.2, h=CARB):
        for z, b in ((zf, bf), (zr, br)):
            for dy, dz in ((0.1, 0.32), (0.1, -0.3), (-0.12, 0.34), (-0.12, -0.32)): s.wing('dark', h, [(b, y + dy * 0.8 + 0.03, z + dz + 0.035, 0.07, 0, 0.012), (X - 0.2, y + dy, z + 0.035, 0.07, 0, 0.012)], True, n=5)
            s.rod('body', 'dark', h, (b, y + 0.13, z + 0.06), (X - 0.22, y - 0.1, z), 0.014, 7, both=True); s.turn('body', 'dark', CARB2, (X - 0.25, y, z), (1, 0, 0), [(0.13, 0), (0.15, 0.03), (0.15, 0.12), (0.1, 0.13)], 26, True); s.box('body', 'dark', CARB, (X - 0.2, y + 0.02, z + 0.17), (0.08, 0.2, 0.12), 0.03, both=True)
    def halo(s, z0=0.52, z1=-0.42, y=0.83, w=0.3, h=CARB): s.pipe('body', 'dark', h, [(w * 0.93, y - 0.16, z1), (w, y - 0.03, z1 + 0.22), (w * 0.98, y + 0.02, 0.06), (w * 0.62, y + 0.015, z0 - 0.14), (0, y, z0), (-w * 0.62, y + 0.015, z0 - 0.14), (-w * 0.98, y + 0.02, 0.06), (-w, y - 0.03, z1 + 0.22), (-w * 0.93, y - 0.16, z1)], 0.03, 12, 6); s.pipe('body', 'dark', h, [(0, y - 0.01, z0), (0, y - 0.12, z0 + 0.12), (0, y - 0.24, z0 + 0.2)], 0.022, 10, 5, flat=1.8)
    def pit(s, body, w=0.25, z0=-0.5, z1=0.5, y0=0.2):
        c = s.turn('body', 'dark', CARB, (0, y0, (z0 + z1) / 2), (0, 1, 0), [(0.5, 0), (0.5, 1.2)], 40); k = c.data; [setattr(v, 'co', (v.co[0] * w / 0.5, (v.co[1] + (z0 + z1) / 2) * (z1 - z0) - (z0 + z1) / 2, v.co[2])) for v in k.vertices]; s.carve(body, [c])
        s.box('body', 'leather', 0x16171a, (0, y0 + 0.2, z0 + 0.1), (w * 1.5, 0.5, 0.08), 0.03, 0.3); s.box('body', 'leather', 0x24262a, (0, 0.62, z0 + 0.0), (w * 1.7, 0.2, 0.12), 0.05); [s.box('body', 'leather', 0x24262a, (w * 0.88, 0.64, z0 + 0.26), (0.05, 0.13, 0.42), 0.022, both=True)]
        s.box('body', 'dark', CARB, (0, 0.52, z1 - 0.02), (0.22, 0.1, 0.05), 0.015); s.box('body', 'led', 0x40c0ff, (0, 0.53, z1 - 0.048), (0.13, 0.05, 0.004), 0.001)
    def mirrors(s, x=0.5, y=0.72, z=0.42, mat='coat', h=WHITE): s.box('body', mat, h, (x, y, z), (0.2, 0.075, 0.08), 0.025, both=True); s.box('body', 'visor', 0x8a98a4, (x, y, z - 0.043), (0.17, 0.052, 0.004), 0.001, both=True); s.wing('dark', CARB, [(0.24, y - 0.12, z + 0.03, 0.06, 0, 0.008), (x - 0.04, y - 0.02, z + 0.03, 0.06, 0, 0.008)], True, n=5)
    def tail(s, y=0.42, z=-2.44): s.box('body', 'red', 0xff2014, (0, y, z), (0.12, 0.09, 0.03), 0.008)
    def floor(s, w=0.78, z0=-1.42, z1=1.15, y=0.075, edge=GOLD):
        P = [(0.2, z1), (w * 0.72, z1 - 0.12), (w, z1 - 0.5), (w * 1.02, -0.6), (w * 0.94, z0 + 0.3), (w * 0.62, z0), (0.0, z0)]; P = P + [(-x, z) for x, z in reversed(P[:-1])]; n = len(P); s.mesh('body', 'dark', CARB, [(x, y, z) for x, z in P] + [(x, y + 0.03, z) for x, z in P], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); s.pipe('body', 'paint', edge, [(w * 0.99, y + 0.03, z1 - 0.5), (w * 1.015, y + 0.035, -0.6), (w * 0.94, y + 0.03, z0 + 0.3)], 0.009, 6, 5, True)
    def diffuser(s, w=0.52, z=-1.5, l=0.75, h=0.3):
        s.mesh('body', 'dark', CARB, [(-w, 0.09, z), (w, 0.09, z), (w, 0.09 + h, z - l), (-w, 0.09 + h, z - l)], [(0, 1, 2, 3)], solid=0.014); [s.sheet('dark', CARB2, [(z + 0.05, 0.05), (z + 0.05, 0.1), (z - l, 0.1 + h), (z - l, 0.07)], x) for x in (w, w * 0.62, w * 0.28)]
    def rearwing(s, y=0.86, z=-2.0, w=0.62, c=0.34, mat='coat', h=WHITE, ep=CARB, tall=0.44, flap='dark', fh=CARB, sw=True):
        s.wing(mat, h, [(0, y - 0.03, z, c, 0.2, 0.034), (w * 0.6, y, z, c, 0.22, 0.034), (w, y + 0.01, z, c * 0.92, 0.24, 0.03)]); s.wing(flap, fh, [(0, y + 0.1, z - c * 0.72, c * 0.62, 0.62, 0.02), (w, y + 0.12, z - c * 0.72, c * 0.58, 0.62, 0.018)])
        P = [(z + 0.1, y - tall * 0.5), (z + 0.12, y + 0.06), (z + 0.02, y + 0.17), (z - c - 0.2, y + 0.24), (z - c - 0.24, y - 0.02), (z - c - 0.12, y - tall), (z - 0.12, y - tall * 0.98)]; s.sheet('paint', ep, P, w + 0.006, 0.014); s.wing('dark', CARB, [(0, 0.44, z - 0.12, 0.24, 0.25, 0.02), (w, 0.46, z - 0.12, 0.22, 0.25, 0.018)])
        if sw: s.sheet('dark', CARB, [(z + 0.02, 0.4), (z + 0.0, y - 0.05), (z - 0.16, y - 0.06), (z - 0.2, 0.4)], 0.05, 0.014)
        s.box('body', 'chrome', STEEL, (0, y + 0.12, z - c * 0.6), (0.05, 0.05, 0.16), 0.012)
    def frontwing(s, z=2.62, w=0.93, n=4, mat='coat', h=WHITE, ep='coat', eh=WHITE, y=0.12, rise=0.05):
        for i in range(n):
            m, hh = ((mat, h) if i in (0, n - 1) else ('dark', CARB)); zz = z - i * 0.115; yy = y + i * 0.036; s.wing(m, hh, [(0.13 if i else 0.0, yy + (rise if i else 0), zz - (0.03 if i else 0), 0.16, 0.06 + i * 0.1, 0.014), (0.36, yy + 0.01, zz, 0.16, 0.12 + i * 0.13, 0.014), (w * 0.8, yy + 0.0, zz - 0.07, 0.14, 0.12 + i * 0.13, 0.012), (w, yy + 0.035, zz - 0.16, 0.12, 0.1 + i * 0.1, 0.01)])
        s.sheet(ep, eh, [(z - 0.02, y - 0.05), (z - 0.06, y + 0.1), (z - 0.3, y + 0.21), (z - 0.62, y + 0.22), (z - 0.64, y - 0.05)], w + 0.008, 0.014); s.wing('dark', CARB, [(w - 0.02, y + 0.13, z - 0.22, 0.2, -0.05, 0.01), (w + 0.07, y + 0.16, z - 0.26, 0.16, -0.05, 0.008)], n=5)
def agni(s):
    """The one of today: the floor does the work, the sides are cut away underneath, a halo over the head."""
    b = s.loft('body', 'coat', WHITE, [(-2.3, 0.34, 0.46, 0.07, 3), (-1.7, 0.2, 0.58, 0.15, 3), (-1.0, 0.13, 0.74, 0.25, 3.2), (-0.45, 0.11, 0.76, 0.31, 3.4), (0.3, 0.11, 0.66, 0.31, 3.4), (0.9, 0.15, 0.6, 0.26, 3.2), (1.6, 0.2, 0.52, 0.19, 3), (2.2, 0.17, 0.36, 0.14, 2.8), (2.62, 0.13, 0.22, 0.1, 2.6)], 2, 26); s.pit(b)
    s.loft('body', 'coat', WHITE, [(-2.1, 0.44, 0.56, 0.035, 2.4), (-1.5, 0.5, 0.72, 0.07, 2.4), (-0.95, 0.6, 0.92, 0.11, 2.5), (-0.62, 0.66, 0.99, 0.125, 2.6), (-0.54, 0.7, 0.98, 0.115, 2.6)], 2, 20); s.loft('body', 'dark', 0x050506, [(-0.56, 0.75, 0.955, 0.085, 2.6), (-0.525, 0.755, 0.95, 0.08, 2.6)], 1, 18)
    s.loft('body', 'coat', WHITE, [(-1.75, 0.16, 0.3, 0.09, 3), (-1.3, 0.14, 0.42, 0.17, 3.2), (-0.7, 0.17, 0.55, 0.23, 3.4), (-0.1, 0.24, 0.6, 0.245, 3.6), (0.35, 0.33, 0.6, 0.23, 3.6), (0.46, 0.36, 0.58, 0.21, 3.6)], 2, 22, both=True, at=0.48); s.box('body', 'dark', 0x050506, (0.48, 0.475, 0.452), (0.36, 0.15, 0.05), 0.03, both=True); [s.box('body', 'dark', CARB, (0.5, 0.585 - i * 0.012, -0.42 - i * 0.09), (0.2, 0.012, 0.045), 0.004, 0.3, both=True) for i in range(6)]
    s.pipe('body', 'gold', GOLD, [(0.31, 0.5, 0.75), (0.7, 0.56, 0.3), (0.735, 0.5, -0.3), (0.62, 0.36, -1.1), (0.5, 0.28, -1.6)], 0.011, 6, 6, True); s.stripe('gold', GOLD, [(2.5, 0.3), (1.6, 0.45), (0.9, 0.5), (0.4, 0.5)], 0.008)
    s.floor(); s.diffuser(); s.rearwing(); s.frontwing(); s.arms(); s.halo(); s.mirrors(); s.tail(); s.slick(0.36, 0.235, 0x2c2e33, 0xe02818, 0x15161a); s.wing('dark', CARB, [(X - 0.17, 0.75, 2.06, 0.3, 0.1, 0.008), (X + 0.16, 0.77, 2.02, 0.26, 0.1, 0.008)])
def takshak(s):
    """The serpent: as low as it goes, a fin down its back like a blade, and scales of light along the sides."""
    G = 0x8aff1a; b = s.loft('body', 'coat', WHITE, [(-2.35, 0.3, 0.4, 0.05, 2.6), (-1.7, 0.17, 0.5, 0.13, 2.6), (-0.9, 0.11, 0.68, 0.24, 2.7), (-0.42, 0.1, 0.72, 0.3, 2.8), (0.3, 0.1, 0.61, 0.3, 2.8), (0.95, 0.13, 0.53, 0.235, 2.6), (1.7, 0.15, 0.42, 0.16, 2.4), (2.35, 0.12, 0.26, 0.11, 2.2), (2.76, 0.1, 0.16, 0.06, 2.1)], 2, 26); s.pit(b)
    s.loft('body', 'coat', WHITE, [(-1.9, 0.4, 0.5, 0.03, 2.2), (-1.3, 0.48, 0.7, 0.07, 2.2), (-0.72, 0.6, 0.9, 0.12, 2.3), (-0.5, 0.68, 0.92, 0.12, 2.3)], 2, 20); s.loft('body', 'dark', 0x050506, [(-0.53, 0.73, 0.895, 0.085, 2.4), (-0.485, 0.735, 0.89, 0.08, 2.4)], 1, 16); s.sheet('dark', CARB, [(-0.8, 0.86), (-1.1, 0.95), (-1.95, 0.93), (-2.1, 0.6), (-1.95, 0.46), (-1.1, 0.66)], 0.0, 0.014, False); s.pipe('body', 'led', G, [(0, 0.955, -1.08), (0, 0.95, -1.5), (0, 0.935, -1.95)], 0.008, 6, 4)
    s.loft('body', 'coat', WHITE, [(-1.85, 0.12, 0.2, 0.06, 2.4), (-1.2, 0.11, 0.33, 0.17, 2.6), (-0.5, 0.12, 0.46, 0.26, 2.7), (0.15, 0.2, 0.55, 0.27, 2.8), (0.62, 0.36, 0.55, 0.24, 2.8), (0.7, 0.39, 0.53, 0.22, 2.8)], 2, 22, both=True, at=0.52); s.box('body', 'dark', 0x050506, (0.52, 0.46, 0.69), (0.38, 0.09, 0.05), 0.025, both=True)
    for i in range(7): y = 0.47 - i * 0.022; z = 0.1 - i * 0.17; s.wing('led', G, [(0.44 + i * 0.012, y + 0.085 - i * 0.004, z, 0.03, 0, 0.004), (0.66 - i * 0.004, y + 0.035, z - 0.09, 0.03, 0, 0.004)], n=4)
    for i in range(3): s.sheet('dark', CARB, [(1.12 - i * 0.12, 0.08), (1.02 - i * 0.12, 0.36 - i * 0.05), (0.8 - i * 0.1, 0.36 - i * 0.05), (0.78 - i * 0.1, 0.08)], 0.42 + i * 0.12, 0.01)
    s.stripe('led', G, [(2.66, 0.2), (2.1, 0.45), (1.5, 0.55), (0.6, 0.5)], 0.007); s.floor(0.8, edge=G); s.diffuser(0.56, l=0.85, h=0.34); s.rearwing(0.8, -2.06, 0.64, 0.36, 'dark', CARB, 0x15171b, 0.4, 'coat', WHITE); s.frontwing(2.74, 0.95, 5, 'dark', CARB, 'paint', 0x15171b, 0.1); s.pipe('body', 'led', G, [(0.965, 0.3, 2.42), (0.965, 0.315, 2.12)], 0.006, 6, 2, True); s.arms(y=0.35, bf=0.14); s.halo(0.5, -0.4, 0.79); s.mirrors(0.52, 0.66, 0.5, 'dark', CARB); s.tail(0.36, -2.46); s.slick(0.38, 0.235, 0x202226, G, 0x101216)
def himavat(s):
    """The king of the snow mountains: how they were built when engines screamed. A high nose, a tall mouth over the head, a wing like a table."""
    O = 0xf07818; b = s.loft('body', 'coat', WHITE, [(-2.2, 0.3, 0.44, 0.12, 3), (-1.6, 0.17, 0.54, 0.2, 3), (-0.9, 0.12, 0.66, 0.3, 3), (-0.4, 0.11, 0.7, 0.34, 3), (0.35, 0.11, 0.64, 0.33, 2.8), (1.0, 0.2, 0.62, 0.25, 2.6), (1.7, 0.33, 0.58, 0.18, 2.4), (2.3, 0.38, 0.51, 0.12, 2.3), (2.62, 0.38, 0.45, 0.07, 2.2)], 2, 26); s.pit(b, 0.26)
    s.loft('body', 'coat', WHITE, [(-2.0, 0.44, 0.52, 0.06, 2.4), (-1.4, 0.5, 0.72, 0.12, 2.4), (-0.95, 0.58, 1.02, 0.14, 2.4), (-0.68, 0.64, 1.16, 0.135, 2.4), (-0.58, 0.7, 1.17, 0.12, 2.4)], 2, 22); s.loft('body', 'dark', 0x050506, [(-0.6, 0.86, 1.145, 0.09, 2.5), (-0.565, 0.87, 1.14, 0.085, 2.5)], 1, 18)
    s.loft('body', 'coat', WHITE, [(-1.55, 0.12, 0.34, 0.12, 4), (-1.1, 0.12, 0.46, 0.2, 4.4), (-0.4, 0.12, 0.52, 0.25, 5), (0.2, 0.12, 0.54, 0.255, 5), (0.5, 0.15, 0.52, 0.23, 5)], 2, 22, both=True, at=0.54); s.box('body', 'dark', 0x050506, (0.55, 0.34, 0.49), (0.36, 0.28, 0.05), 0.03, both=True); s.loft('body', 'paint', O, [(-1.5, 0.12, 0.2, 0.135, 4), (-1.1, 0.115, 0.22, 0.212, 4.4), (-0.4, 0.115, 0.24, 0.26, 5), (0.2, 0.115, 0.24, 0.265, 5), (0.46, 0.145, 0.24, 0.24, 5)], 2, 22, both=True, at=0.54)
    s.stripe('paint', O, [(2.5, 0.1), (1.8, 0.35), (1.05, 0.5), (0.3, 0.45), (-0.5, 0.45), (-1.6, 0.5)], 0.016); s.loft('body', 'paint', O, [(2.28, 0.374, 0.516, 0.124, 2.3), (2.45, 0.376, 0.484, 0.1, 2.2), (2.63, 0.376, 0.454, 0.074, 2.2)], 2, 22)
    for e in (0.09, 0.2): s.pipe('body', 'chrome', STEEL, [(e, 0.5, -1.1), (e + 0.05, 0.54, -1.45), (e + 0.04, 0.5, -1.78)], 0.032, 10, 5, True)
    s.floor(0.8, -1.5, 0.9, edge=O); s.diffuser(0.5, h=0.26); s.rearwing(0.92, -2.0, 0.72, 0.42, 'paint', O, WHITE, 0.56, 'coat', WHITE, False); [s.sheet('dark', CARB, [(-1.95, 0.42), (-2.02, 0.88), (-2.18, 0.88), (-2.24, 0.42)], 0.12, 0.014)]
    s.frontwing(2.72, 0.93, 2, 'coat', WHITE, 'paint', O, 0.1, 0.0); [s.sheet('coat', WHITE, [(2.62, 0.1), (2.52, 0.42), (2.3, 0.42), (2.48, 0.1)], 0.075, 0.016)]; s.arms(y=0.38, bf=0.16, br=0.22, h=0x3a3c40); s.box('body', 'visor', 0x6a7a88, (0, 0.71, 0.55), (0.4, 0.13, 0.012), 0.004, -0.7); s.mirrors(0.46, 0.76, 0.44); s.tail(0.38, -2.3); s.slick(0.42, 0.2, 0xd8b060, 0xf0f0ec)
def divyastra(s):
    """The weapon of the gods: from some years ahead. A drop of glass over the driver, the wheels behind covers, a wing with nothing under it."""
    B = 0x3ad0ff; b = s.loft('body', 'coat', WHITE, [(-2.45, 0.26, 0.42, 0.08, 2.4), (-1.7, 0.16, 0.56, 0.18, 2.4), (-0.9, 0.1, 0.62, 0.3, 2.5), (-0.2, 0.09, 0.6, 0.36, 2.6), (0.6, 0.1, 0.56, 0.33, 2.5), (1.3, 0.12, 0.48, 0.24, 2.4), (2.0, 0.11, 0.34, 0.17, 2.3), (2.55, 0.09, 0.22, 0.11, 2.2), (2.86, 0.08, 0.14, 0.05, 2.1)], 2, 28); s.pit(b, 0.27, -0.55, 0.66)
    s.loft('body', 'visor', 0x0e1a26, [(-1.25, 0.5, 0.6, 0.05, 2.2), (-0.95, 0.52, 0.8, 0.2, 2.2)], 1, 22); s.loft('body', 'glass', 0x2a4a60, [(-0.95, 0.5, 0.8, 0.2, 2.2), (-0.5, 0.52, 0.95, 0.29, 2.2), (0.0, 0.52, 0.95, 0.3, 2.2), (0.5, 0.52, 0.8, 0.27, 2.2), (0.95, 0.5, 0.58, 0.16, 2.2), (1.08, 0.49, 0.52, 0.08, 2.2)], 2, 26); s.pipe('body', 'coat', WHITE, [(0, 0.62, -1.2), (0, 0.84, -0.9), (0, 0.965, -0.5), (0, 0.97, 0.0), (0, 0.83, 0.5), (0, 0.6, 0.98)], 0.022, 8, 6, flat=1.4)
    s.loft('body', 'coat', WHITE, [(-2.1, 0.14, 0.26, 0.1, 2.4), (-1.3, 0.1, 0.4, 0.18, 2.5), (-0.5, 0.1, 0.46, 0.22, 2.5), (0.3, 0.14, 0.46, 0.2, 2.5), (0.95, 0.2, 0.42, 0.12, 2.4), (1.12, 0.24, 0.38, 0.06, 2.3)], 2, 22, both=True, at=0.6); s.loft('body', 'dark', 0x050506, [(-1.4, 0.16, 0.34, 0.05, 2.4), (0.3, 0.18, 0.4, 0.075, 2.4), (0.86, 0.22, 0.38, 0.06, 2.4)], 1, 16, both=True, at=0.415)
    for z, k in ((1.78, 1), (-1.78, -1)):                                      # covers over the wheels, held by blades
        P = [(z + math.cos(a) * 0.43, R + math.sin(a) * 0.43) for a in (mix(0.35, 2.55, i / 12) if k > 0 else mix(0.55, 2.9, i / 12) for i in range(13))]; V = [(x, y, zz) for x in (X - 0.19, X - 0.1, X + 0.1, X + 0.19) for zz, y in P]; n = len(P); [V.__setitem__(j, (V[j][0], V[j][1] - (0.035 if j // n in (0, 3) else 0), V[j][2])) for j in range(len(V))]; s.mesh('body', 'coat', WHITE, V, [(r * n + i, r * n + i + 1, (r + 1) * n + i + 1, (r + 1) * n + i) for r in range(3) for i in range(n - 1)], solid=0.014, mirror=True, angle=60, sub=1); s.wing('dark', CARB, [(0.2, 0.42, z - 0.1, 0.2, 0, 0.014), (X - 0.18, 0.62, z - 0.12, 0.18, 0, 0.012)])
        s.pipe('body', 'led', B, [(X + 0.1, y + 0.012, zz) for zz, y in P[2:11]], 0.006, 6, 1, True)
    s.stripe('led', B, [(2.78, 0.2), (1.9, 0.5), (1.0, 0.6), (0, 0.5), (-1.0, 0.45), (-2.2, 0.3)], 0.008); s.pipe('body', 'led', B, [(0.72, 0.36, 1.0), (0.815, 0.34, 0.2), (0.825, 0.32, -0.6), (0.77, 0.26, -1.4)], 0.007, 6, 6, True)
    s.floor(0.8, -1.5, 1.2, edge=B); s.diffuser(0.6, l=0.95, h=0.33); s.arms(y=0.36, bf=0.2)
    s.wing('coat', WHITE, [(0, 0.98, -2.1, 0.4, 0.16, 0.034), (0.55, 0.96, -2.14, 0.36, 0.18, 0.03), (0.86, 0.84, -2.3, 0.26, 0.2, 0.022), (0.93, 0.6, -2.42, 0.18, 0.1, 0.014)]); s.wing('dark', CARB, [(0, 1.06, -2.42, 0.2, 0.55, 0.014), (0.55, 1.05, -2.42, 0.18, 0.55, 0.012)]); [s.sheet('dark', CARB, [(-1.85, 0.42), (-2.18, 0.96), (-2.36, 0.96), (-2.3, 0.36)], 0.24, 0.018)]
    s.wing('coat', WHITE, [(0, 0.1, 2.8, 0.2, 0.05, 0.014), (0.5, 0.12, 2.72, 0.22, 0.12, 0.014), (0.86, 0.13, 2.56, 0.2, 0.12, 0.012), (0.98, 0.26, 2.42, 0.16, 0.0, 0.01)]); s.wing('dark', CARB, [(0.15, 0.17, 2.6, 0.16, 0.25, 0.01), (0.5, 0.18, 2.54, 0.18, 0.32, 0.01), (0.88, 0.2, 2.38, 0.14, 0.26, 0.008)]); s.box('body', 'red', 0xff2014, (0, 0.36, -2.47), (0.7, 0.022, 0.03), 0.006); s.slick(0.36, 0.25, 0x1a1c20, B, 0x9aa8b4)
ALL = dict(agni=(agni, 0xb0141c), takshak=(takshak, 0x14161a), himavat=(himavat, 0xf2f2ee), divyastra=(divyastra, 0x9ab4c8))
if __name__ == '__main__':
    folder, rest = sys.argv[1], sys.argv[2:]; os.makedirs(folder, exist_ok=True)
    if rest[0] == 'join':
        kit.write('public/models/formula.glb', {f"{n}-{k.replace('spin', 'wheel')}": v for n in ALL for k, v in pickle.load(open(f'{folder}/{n}.pkl', 'rb')).items()})
        sys.exit()
    if rest[0] == 'look':
        import look
        for k in rest[1:]:
            s = Racer(); ALL[k][0](s); s.floor = 0; s.coat2 = 0
            for q in [q for q in s.obs if q['node'] == 'spin']:
                for x in (X, -X):
                    for z in Z: o = q['o'].copy(); o.data = q['o'].data.copy(); s.col.objects.link(o); o.location = (x, -z, R); o.rotation_euler = (0, 0, 0 if x > 0 else math.pi); s.obs.append({**q, 'o': o})
                q['o'].hide_render = True
            look.shoot(s, os.path.join(folder, f'{k}.png'), ALL[k][1], (900, 520), (0, 0.42, 0.1), (-3.9, 1.75, 4.6), 40)
        sys.exit()
    for k in rest: s = Racer(); ALL[k][0](s); s.reach = 0.35; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, 6500, 18, 42000); pickle.dump(raw[0], open(os.path.join(folder, k + '.pkl'), 'wb')); print(k, t, list(raw[0]), flush=True)
