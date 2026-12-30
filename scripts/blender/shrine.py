"""The shrine of the temples, made in Blender after the drawing the user gave: Lakshmi Mata on her lotus, Ganesha Ji beside her, the mouse, the lamps, the rangoli, the gifts and the lanterns.
Usage: python scripts/blender/shrine.py FOLDER NAME... | ... FOLDER look NAME...    (needs scikit-image) x to their left, y up, z towards whoever prays, metres."""
import sys, os, math, pickle, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bpy, kit
from mathutils import Vector
from kit import TAU, mix, spline, W
PI = math.pi
SKIN, SKIN2, RED, RED2, YEL, YEL2, HAIR, GOLD, RUBY, GREEN, PINK, PINK2, PINK3, WHITE, INK, LIP, WOOD, CLAY, FIRE, GREY = 0xf0b48c, 0xf2b08e, 0xb81836, 0x8e1028, 0xf0a81c, 0xd8861a, 0x17100e, 0xe0a838, 0xc01838, 0x1a8a58, 0xf07aa4, 0xf8b4cc, 0xd84a80, 0xf6efe4, 0x120c0c, 0xb83048, 0x7a3a1c, 0xa04a26, 0xffb040, 0x9a9490
V = lambda *p: np.array(p, float)
unit = lambda v: v / (np.linalg.norm(v) or 1)
# ---- solids: how far a point is from the surface, negative inside
class Clay:
    """Lumps pressed together. k: how softly they run into each other."""
    def __init__(s, k=0.03): s.L = []; s.k = k
    def ball(s, c, r, k=None, rot=None): s.L.append(('b', V(*c), V(*(r if hasattr(r, '__len__') else (r, r, r))), k, rot)); return s
    def limb(s, P, R, k=None, n=4):
        """A limb through the points, as thick as R at each of them."""
        Q = spline(P, n); m = len(Q) - 1; rr = [float(np.interp(i / m * (len(P) - 1), range(len(P)), R)) for i in range(m + 1)]
        for i in range(m): s.L.append(('c', Q[i], Q[i + 1], k if i == 0 else 0.004, (rr[i], rr[i + 1])))
        return s
    def dig(s, c, r, k=0.02): s.L.append(('x', V(*c), V(*r), k, None)); return s
    def far(s, P):
        D = np.full(len(P), 9.0)
        for t, a, b, k, o in s.L:
            k = s.k if k is None else k
            if t == 'c':
                ab = b - a; h = np.clip((P - a) @ ab / max(ab @ ab, 1e-9), 0, 1); d = np.linalg.norm(P - a - h[:, None] * ab, axis=1) - (o[0] + (o[1] - o[0]) * h)
            else:
                Q = P - a
                if o is not None: Q = Q @ o
                q = np.linalg.norm(Q / b, axis=1); g = np.linalg.norm(Q / (b * b), axis=1); d = np.where(g > 1e-9, q * (q - 1) / np.maximum(g, 1e-9), -b.min())
            if t == 'x': h = np.clip(0.5 - 0.5 * (D + d) / k, 0, 1); D = D * (1 - h) - d * h + k * h * (1 - h)
            else: h = np.clip(0.5 + 0.5 * (D - d) / max(k, 1e-4), 0, 1); D = d * h + D * (1 - h) - k * h * (1 - h)
        return D
    def box(s):
        lo, hi = V(9, 9, 9), V(-9, -9, -9)
        for t, a, b, k, o in s.L:
            if t == 'c': r = max(o); lo = np.minimum(lo, np.minimum(a, b) - r); hi = np.maximum(hi, np.maximum(a, b) + r)
            elif t == 'b': lo = np.minimum(lo, a - b.max()); hi = np.maximum(hi, a + b.max())
        return lo - 0.03, hi + 0.03
def turn3(ax, ay, az):
    c, s = math.cos, math.sin; X = np.array([[1, 0, 0], [0, c(ax), -s(ax)], [0, s(ax), c(ax)]]); Y = np.array([[c(ay), 0, s(ay)], [0, 1, 0], [-s(ay), 0, c(ay)]]); Z = np.array([[c(az), -s(az), 0], [s(az), c(az), 0], [0, 0, 1]]); return Z @ Y @ X
class Shrine(kit.Kit):
    n = 'body'
    def __init__(s): super().__init__(); s.fine = 0.007
    def clay(s, hexa, C, step=0.009, tris=9000, mat='paint', fold=None, cut=None):
        """The lumps as a real surface."""
        from skimage.measure import marching_cubes
        lo, hi = C.box(); N = np.ceil((hi - lo) / step).astype(int) + 1; ax = [lo[i] + np.arange(N[i]) * step for i in range(3)]; D = np.empty(N, np.float32); yz = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1).reshape(-1, 2)
        for i, x in enumerate(ax[0]):
            P = np.concatenate([np.full((len(yz), 1), x), yz], 1); d = C.far(P)
            if fold: d = d + fold(P)
            if cut: d = np.maximum(d, cut(P))
            D[i] = d.reshape(N[1], N[2])
        v, f, _, _ = marching_cubes(D, 0, spacing=(step,) * 3); v = v + lo; o = s.mesh(s.n, mat, hexa, [tuple(p) for p in v], [tuple(int(i) for i in q[::-1]) for q in f], angle=70)
        if len(f) > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f)
        return o
    def lower(s, since, dy, dz=0.0):
        """Everything made after `since`, a little further down."""
        for q in s.obs[since:]: q['o'].data.transform(__import__('mathutils').Matrix.Translation(W((0, dy, dz)))); s.trees.pop(q['o'].name, None)
    def on(s, T, x, y, lift=0.0, z=None):
        """Where the front of these things is, seen from whoever prays."""
        best = None
        for o in T:
            h = s.tree(o).ray_cast(Vector(W((x, y, 3))), Vector(W((0, 0, -1))))
            if h[0] is not None and (best is None or h[3] < best[1]): best = (h[0], h[3], h[1])
        if best is None: return V(x, y, z if z is not None else 0)
        p, _, n = best; n = n if n[1] < 0 else -n; p = p + n * lift; return V(p[0], p[2], -p[1])
    def bead(s, hexa, p, r, mat='gold', seg=8): s.turn(s.n, mat, hexa, (p[0], p[1] - r, p[2]), (0, 1, 0), [(0.001, 0), (r * 0.72, r * 0.3), (r, r), (r * 0.72, r * 1.7), (0.001, 2 * r)], seg, cap=False)
    def gem(s, p, w, h, hexa=RUBY, rim=GOLD, deep=0.02):
        """A stone in its setting, looking forward."""
        for k, z, hx, m in ((1.45, 0, rim, 'gold'), (1, deep * 0.5, hexa, 'gem')): R = [(p[0] + math.sin(a) * w * k * (1 if i % 2 == 0 else 0.86), p[1] + math.cos(a) * h * k * (1 if i % 2 == 0 else 0.86), p[2] + z) for i, a in enumerate(TAU * j / 12 for j in range(12))]; R2 = [(p[0] + (q[0] - p[0]) * 0.6, p[1] + (q[1] - p[1]) * 0.6, p[2] + z + deep * 0.6) for q in R]; back = [(q[0], q[1], p[2] - deep) for q in R]; s.mesh(s.n, m, hx, [*back, *R, *R2], [tuple(range(11, -1, -1))] + [(a + i, a + (i + 1) % 12, a + 12 + (i + 1) % 12, a + 12 + i) for a in (0, 12) for i in range(12)] + [tuple(range(24, 36))])
    def chain(s, T, P, r, hexa=GOLD, lift=0.006, n=8, bead=None, mat='gold', every=None):
        """A necklace that lies on what is under it."""
        Q = [s.on(T, p[0], p[1], lift + r * 0.4) for p in spline([(*p, 0) for p in P], n)]
        if bead: L = [0]; [L.append(L[-1] + np.linalg.norm(Q[i + 1] - Q[i])) for i in range(len(Q) - 1)]; m = max(2, int(L[-1] / (bead * 1.9))); [s.bead(hexa if not every or i % every else RUBY, [float(np.interp(L[-1] * i / m, L, [q[k] for q in Q])) for k in range(3)], bead, mat if not every or i % every else 'gem', 7) for i in range(m + 1)]
        else: s.pipe(s.n, mat, hexa, Q, r, 6, 1)
        return Q
    def hoop(s, c, d, r, w=0.012, hexa=GOLD, n=1, sq=1.0):
        """Bangles round a limb that runs along d."""
        d = unit(V(*d))
        for i in range(n): s.turn(s.n, 'gold', hexa, V(*c) + d * (i - (n - 1) / 2) * w * 2.1, d, [(r, -w), (r + w * 0.8, -w * 0.6), (r + w * 0.8, w * 0.6), (r, w)], 22, cap=False)
    def petal(s, c, a, L, wide, up0, up1, hexa, r0=0.0, y=0.0, curl=0.25, mat='paint', cup=0.35):
        """One petal of a lotus: from r0 outwards, first as steep as up0, at its tip as steep as up1."""
        rows, p, q = [], r0, y; N, M = 7, 5
        for j in range(N + 1):
            t = j / N; w = wide * ((0.5 + 0.5 * math.sin(PI / 2 * min(1, t / 0.5))) * (1 if t < 0.5 else math.sqrt(max(0, 1 - ((t - 0.5) / 0.5) ** 2.1))) + 0.004); e = mix(up0, up1, t); r = []
            for i in range(-M // 2 + 1, M // 2 + 1): u = i / (M // 2); b = cup * w * u * u; x, z, yy = u * w, p - b * math.sin(e), q + b * math.cos(e); r.append((c[0] + math.cos(a) * x + math.sin(a) * z, c[1] + yy, c[2] - math.sin(a) * x + math.cos(a) * z))
            rows.append(r); p += math.cos(e) * L / N; q += math.sin(e) * L / N
        s.cage(s.n, mat, hexa, rows, 1, 0.006, False)
    def lotus(s, c, r, tilt=0.0, tones=(PINK3, PINK, PINK2)):
        """A flower in the hand."""
        for ring, (m, L, w, u0, u1, r0) in enumerate(((8, 1.0, 0.36, 0.25, 0.75, 0.1), (8, 0.95, 0.34, 0.7, 1.25, 0.08), (6, 0.8, 0.28, 1.15, 1.6, 0.04))): [s.petal(c, TAU * (i + ring * 0.5) / m, r * L, r * w, u0, u1, tones[ring], r * r0, 0) for i in range(m)]
        s.bead(YEL, (c[0], c[1] + r * 0.2, c[2]), r * 0.16, 'paint'); s.turn(s.n, 'paint', GREEN, (c[0], c[1] - r * 0.12, c[2]), (0, 1, 0), [(0.004, -r * 0.1), (r * 0.16, 0), (r * 0.2, r * 0.16)], 10)
    def hand(s, C, w, d, n, side, how, k=1.0):
        """Five fingers. w: wrist, d: where they point, n: where the palm looks, side: which way the thumb is."""
        w, d, n = V(*w), unit(V(*d)), unit(V(*n)); x = unit(np.cross(d, n)) * side; g = lambda a, b, c: w + (x * a + d * b + n * c) * k; fat = 0.0155 * k
        C.limb([g(0, -0.02, 0), g(0, 0.03, 0), g(0, 0.075, 0)], [0.032 * k, 0.037 * k, 0.036 * k], 0.03); C.ball(g(0.02, 0.065, 0), 0.03 * k, 0.03).ball(g(-0.022, 0.065, 0), 0.03 * k, 0.03)
        for i, (o, L) in enumerate(((0.036, 0.075), (0.0125, 0.086), (-0.0115, 0.08), (-0.034, 0.064))):
            if how == 'open': P = [g(o, 0.085, 0), g(o * 1.08, 0.085 + L * 0.55, 0.004), g(o * 1.1, 0.085 + L, 0.002)]
            elif how == 'hang': P = [g(o, 0.085, 0), g(o * 1.04, 0.085 + L * 0.55, 0.012), g(o * 0.98, 0.085 + L * 0.94, 0.032)]
            else: P = [g(o, 0.085, 0), g(o, 0.115, 0.03), g(o, 0.092, 0.056), g(o, 0.068, 0.042)]
            C.limb(P, [fat, fat * 0.95, fat * 0.8] if len(P) == 3 else [fat, fat, fat, fat * 0.85], 0.006, 3)
        T = [g(0.034, 0.03, 0.006), g(0.066, 0.062, 0.014), g(0.074, 0.1, 0.016)] if how != 'fist' else [g(0.034, 0.03, 0.01), g(0.05, 0.062, 0.042), g(0.022, 0.088, 0.066)]
        C.limb(T, [0.02 * k, 0.017 * k, 0.0135 * k], 0.012, 3)
    def eye(s, T, x, y, w, h, side):
        """An eye, as the painters of statues do it: wide, dark, calm. side: outwards."""
        S = side; A = [(-1, -0.16), (-0.5, 0.62), (0.05, 0.9), (0.6, 0.55), (1.12, 0.12), (0.55, -0.5), (0, -0.72), (-0.55, -0.55)]; P = [(x + S * a * w, y + b * h) for a, b in A]; s.decal(s.n, 'paint', WHITE, T, P, 'z', 0.0016, False, 3); ix = x + S * 0.02 * w; r = h * 0.86; C = lambda k, dx=0, dy=0: [(ix + dx + math.cos(a) * r * k, y + 0.08 * h + dy + math.sin(a) * r * k) for a in (TAU * i / 14 for i in range(14))]
        s.decal(s.n, 'gem', 0x3a1c10, T, C(0.86), 'z', 0.0026, False); s.decal(s.n, 'gem', INK, T, C(0.5), 'z', 0.0033, False); s.decal(s.n, 'paint', WHITE, T, C(0.17, -0.26 * r, 0.3 * r), 'z', 0.0042, False)
        up = [(-1.08, -0.2), (-0.5, 0.66), (0.05, 0.94), (0.6, 0.6), (1.35, 0.26)]; s.line(T, [(x + S * a * w, y + b * h) for a, b in up], [0.003, 0.0055, 0.0065, 0.006, 0.002], INK, 0.0034); s.line(T, [(x + S * a * w, y + b * h) for a, b in ((-0.9, -0.3), (-0.4, -0.62), (0.1, -0.74), (0.6, -0.52), (1.1, 0.1))], [0.0012, 0.0018, 0.002, 0.0018, 0.001], INK, 0.0034)
    def line(s, T, P, R, hexa, lift=0.002, mat='paint'):
        """A stroke of the brush."""
        Q = spline([(*p, 0) for p in P], 5); m = len(Q) - 1; r = [float(np.interp(i / m * (len(P) - 1), range(len(P)), R)) for i in range(m + 1)]; a, b = [], []
        for i, q in enumerate(Q): t = unit((Q[min(i + 1, m)] - Q[max(i - 1, 0)])[:2]); a.append((q[0] - t[1] * r[i], q[1] + t[0] * r[i])); b.append((q[0] + t[1] * r[i], q[1] - t[0] * r[i]))
        s.decal(s.n, mat, hexa, T, None or [(0, 0)], 'z', lift, False, strip=(a, b))
    def crown(s, c, w, h, back=0.0):
        """The mukut: a broad band with leaves and stones, and tiers going up to a point. w: half as wide as the head."""
        x, y, z = c; T = s.turn; T(s.n, 'gold', GOLD, (x, y, z), (0, 1, -0.05), [(w * 1.0, 0), (w * 1.09, 0.006), (w * 1.1, 0.03), (w * 1.05, 0.036), (w * 1.06, h * 0.22), (w * 1.1, h * 0.24), (w * 1.1, h * 0.27), (w * 0.96, h * 0.3), (w * 0.86, h * 0.42), (w * 0.66, h * 0.52), (w * 0.72, h * 0.54), (w * 0.72, h * 0.57), (w * 0.52, h * 0.6), (w * 0.46, h * 0.68), (w * 0.52, h * 0.7), (w * 0.52, h * 0.725), (w * 0.34, h * 0.76), (w * 0.26, h * 0.84), (w * 0.15, h * 0.88), (w * 0.17, h * 0.91), (w * 0.08, h * 0.94), (0.001, h)], 40, cap=False)
        for i in range(-4, 5):
            a = i * 0.36; r = w * 1.09; p = V(x + math.sin(a) * r, y, z + math.cos(a) * r); big = 1.25 if i == 0 else 1 - abs(i) * 0.08; H, Wd = h * 0.36 * big, w * 0.2 * big; t, o = V(math.cos(a), 0, -math.sin(a)), V(math.sin(a), 0, math.cos(a)); L = [(0, 0), (1, 0.12), (0.8, 0.45), (0.4, 0.75), (0, 1), (-0.4, 0.75), (-0.8, 0.45), (-1, 0.12)]; f = [tuple(p + t * u * Wd + V(0, 0.02 + v * H, 0) - o * v * H * 0.14 + o * 0.012) for u, v in L]; m = [tuple(p + t * u * Wd * 0.7 + V(0, 0.02 + (0.12 + v * 0.72) * H, 0) - o * v * H * 0.1 + o * 0.024) for u, v in L]; b = [tuple(V(*q) - o * 0.02) for q in f]; s.mesh(s.n, 'gold', GOLD, [*b, *f, *m], [tuple(range(8))] + [(k + j, k + (j + 1) % 8, k + 8 + (j + 1) % 8, k + 8 + j) for k in (0, 8) for j in range(8)] + [tuple(range(16, 24))])
            if i: q = p + V(0, 0.02 + H * 0.36, 0) + o * 0.024; s.bead(GREEN if i % 2 else RUBY, q, w * 0.062, 'gem')
        s.gem((x, y + h * 0.2, z + w * 1.13), w * 0.12, h * 0.085); [s.bead(WHITE, (x + math.sin(a) * w * 1.1, y + 0.018, z + math.cos(a) * w * 1.1), 0.0085, 'paint', 7) for a in (TAU * i / 34 for i in range(34))]; [s.bead(RUBY if i % 2 else GREEN, (x + math.sin(a) * w * 0.73, y + h * 0.555, z + math.cos(a) * w * 0.73), 0.008, 'gem', 7) for i, a in enumerate(TAU * i / 14 for i in range(14))]
    def halo(s, c, r, top):
        """The light behind the head, with the pointed arch the drawing gives it."""
        x, y, z = c; P = []
        for i in range(73):
            a = -PI * 0.86 + PI * 1.72 * i / 72; u = abs(a) / (PI * 0.86); k = 1 + max(0, 1 - u * 5.2) ** 1.6 * (top / r - 1) + 0.035 * math.cos(a * 6) * (1 if u < 0.5 else 0); P.append((x + math.sin(a) * r * k, y + math.cos(a) * r * k, z))
        n = len(P); s.mesh(s.n, 'paint', 0xf6d27a, [(x, y, z + 0.012), *[(p[0], p[1], z + 0.004) for p in P], *[(p[0], p[1], z - 0.012) for p in P]], [(0, i + 1, i + 2) for i in range(n - 1)] + [(i + 1, n + i + 1, n + i + 2, i + 2) for i in range(n - 1)] + [tuple(range(n + 1, 2 * n + 1))]); s.pipe(s.n, 'gold', GOLD, P, 0.011, 8, 1); s.pipe(s.n, 'gold', GOLD, [(x + (p[0] - x) * 0.86, y + (p[1] - y) * 0.86, z + 0.01) for p in P], 0.005, 6, 1)
        for i in range(27): a = -PI * 0.8 + PI * 1.6 * i / 26; q = lambda f, d: (x + math.sin(a + d) * r * f, y + math.cos(a + d) * r * f, z + 0.014); s.mesh(s.n, 'paint', 0xe86a1c if i % 2 else 0xf4a028, [q(0.5, -0.05), q(0.5, 0.05), q(0.84, 0)], [(0, 1, 2)], solid=0.003)
    def flame(s, x, y, z, k=1.0): s.turn(s.n, 'led', FIRE, (x, y, z), (0, 1, 0), [(0.001, 0), (0.016 * k, 0.018 * k), (0.018 * k, 0.034 * k), (0.01 * k, 0.062 * k), (0.001, 0.095 * k)], 10, cap=False)
    def diya(s, x, y, z, k=1.0, hexa=CLAY): s.turn(s.n, 'paint', hexa, (x, y, z), (0, 1, 0), [(0.035 * k, 0), (0.06 * k, 0.012 * k), (0.1 * k, 0.05 * k), (0.108 * k, 0.062 * k), (0.1 * k, 0.062 * k), (0.07 * k, 0.03 * k), (0.001, 0.026 * k)], 24); s.turn(s.n, 'gold', GOLD, (x, y + 0.05 * k, z), (0, 1, 0), [(0.1 * k, 0), (0.109 * k, 0.005 * k), (0.105 * k, 0.012 * k)], 24, cap=False); s.turn(s.n, 'gem', 0xd8a030, (x, y + 0.045 * k, z), (0, 1, 0), [(0.001, 0), (0.085 * k, 0)], 20, cap=False); s.flame(x, y + 0.045 * k, z + 0.03 * k, k)

def lakshmi(s):
    """As drawn: two lotuses held high, one palm that blesses, one hand over the knee; the sari, the long hair, the lotus she sits on."""
    ox = 0; y0 = 0.0
    # The seat.
    for ring, (n, L, w, u0, u1, r0, y, h) in enumerate(((13, 0.3, 0.11, -0.1, 0.3, 0.34, 0.045, PINK3), (12, 0.36, 0.12, 0.3, 1.25, 0.31, 0.06, PINK), (12, 0.37, 0.125, 0.62, 1.62, 0.29, 0.09, PINK2))): [s.petal((0, y0, 0.03), TAU * (i + (ring % 2) * 0.5) / n, L, w, u0, u1, h, r0, y) for i in range(n)]
    s.turn(s.n, 'paint', PINK3, (0, 0, 0.03), (0, 1, 0), [(0.36, 0), (0.42, 0.03), (0.4, 0.08), (0.36, 0.2), (0.4, 0.3)], 36)
    # The lap, in red silk with folds.
    lap = Clay(0.05).ball((0, 0.44, -0.02), (0.27, 0.15, 0.22)).limb([(-0.14, 0.44, 0.02), (-0.33, 0.45, 0.13), (-0.42, 0.43, 0.24)], [0.13, 0.125, 0.1]).limb([(0.14, 0.44, 0.02), (0.33, 0.45, 0.13), (0.42, 0.43, 0.24)], [0.13, 0.125, 0.1]).limb([(-0.42, 0.42, 0.24), (-0.2, 0.39, 0.35), (0.06, 0.37, 0.37)], [0.1, 0.085, 0.06]).limb([(0.42, 0.42, 0.24), (0.2, 0.39, 0.33), (-0.06, 0.37, 0.35)], [0.1, 0.085, 0.06])
    fold = lambda P: 0.0045 * np.sin(np.hypot(P[:, 0], (P[:, 1] - 0.62) * 1.3) * 78 + np.sign(P[:, 0]) * P[:, 2] * 9) * np.clip(np.abs(P[:, 0]) * 6, 0, 1); lapo = s.clay(RED, lap, 0.009, 9000, fold=fold)
    fan = []                                                                  # the pleats that fall in front
    for j in range(9):
        t = j / 8; r = []
        for i in range(29): u = i / 14 - 1; w = mix(0.06, 0.24, t ** 0.7); r.append((u * w, mix(0.6, 0.375, t) - 0.02 * (1 - u * u) * t, mix(0.17, 0.44, math.sin(t * PI / 2) ** 0.8) - 0.05 * u * u * t + 0.009 * math.sin(u * 15 * 1.05) * (0.3 + t)))
        fan.append(r)
    s.cage(s.n, 'paint', RED2, fan, 1, 0.008, False); s.pipe(s.n, 'gold', GOLD, [(p[0], p[1] - 0.002, p[2] + 0.002) for p in fan[-1]], 0.009, 6, 1); s.pipe(s.n, 'gold', GOLD, [(p[0], p[1], p[2] + 0.006) for p in fan[-2]], 0.0035, 5, 1)
    # The body.
    body = Clay(0.05).limb([(0, 0.52, -0.02), (0, 0.64, -0.01), (0, 0.8, 0.0), (0, 0.93, -0.01)], [0.15, 0.128, 0.155, 0.14]).ball((0, 0.95, -0.02), (0.235, 0.075, 0.1)).ball((-0.085, 0.845, 0.085), 0.08, 0.045).ball((0.085, 0.845, 0.085), 0.08, 0.045); bl = Clay(0.045); bl.L = [*body.L]; bl.limb([(-0.24, 0.975, -0.01), (-0.29, 0.86, 0.02)], [0.074, 0.066]).limb([(0.24, 0.975, -0.01), (0.29, 0.86, 0.02)], [0.074, 0.066]); blouse = s.clay(0x0f6a48, bl, 0.008, 9000, cut=lambda P: np.maximum(P[:, 1] - (0.985 + np.abs(P[:, 0]) * 0.32 - np.clip(P[:, 2], 0, 1) * 0.35), 0.5 - P[:, 1]))
    sk = Clay(0.03).limb([(0, 0.93, -0.02), (0, 1.02, -0.02), (0, 1.13, -0.005)], [0.12, 0.062, 0.06], 0.04).ball((0, 0.94, -0.02), (0.22, 0.07, 0.092), 0.04)
    sk.limb([(-0.28, 0.93, 0.0), (-0.345, 0.7, 0.05), (-0.29, 0.68, 0.2), (-0.255, 0.72, 0.285)], [0.058, 0.052, 0.044, 0.031]); s.hand(sk, (-0.252, 0.735, 0.29), (0, 1, 0.06), (0, -0.05, 1), 1, 'open')
    sk.limb([(0.28, 0.93, 0.0), (0.345, 0.72, 0.06), (0.335, 0.63, 0.2), (0.32, 0.585, 0.3)], [0.058, 0.052, 0.044, 0.031]); s.hand(sk, (0.32, 0.575, 0.315), (-0.02, -0.72, 0.52), (0, -0.5, -0.72), 1, 'hang')
    for S in (-1, 1): sk.limb([(S * 0.2, 0.92, -0.07), (S * 0.41, 0.77, -0.07), (S * 0.475, 0.86, 0.0), (S * 0.465, 1.0, 0.06)], [0.055, 0.05, 0.043, 0.031]); s.hand(sk, (S * 0.465, 1.015, 0.065), (S * -0.05, 1, 0.1), (0, -0.1, 1), S * -1, 'fist')
    skin = s.clay(SKIN, sk, 0.0068, 22000); mark = len(s.obs)
    # The face, on its own so that it can be as smooth as it should be.
    fc = Clay(0.03).ball((0, 1.335, -0.02), (0.135, 0.155, 0.14)).ball((0, 1.255, 0.022), (0.108, 0.101, 0.106), 0.05).ball((0, 1.168, 0.082), (0.036, 0.03, 0.034), 0.04).ball((0, 1.385, 0.03), (0.115, 0.075, 0.09), 0.04); [fc.ball((S * 0.062, 1.25, 0.082), (0.044, 0.04, 0.035), 0.035).ball((S * 0.052, 1.306, 0.103), (0.036, 0.021, 0.019), 0.016) for S in (-1, 1)]
    fc.limb([(0, 1.325, 0.118), (0, 1.29, 0.133), (0, 1.262, 0.147)], [0.009, 0.0115, 0.0155], 0.014).ball((-0.0145, 1.257, 0.133), 0.011, 0.01).ball((0.0145, 1.257, 0.133), 0.011, 0.01).ball((0, 1.2235, 0.121), (0.031, 0.0085, 0.013), 0.012).ball((0, 1.211, 0.12), (0.024, 0.0095, 0.0135), 0.01); [fc.ball((S * 0.138, 1.29, -0.015), (0.014, 0.036, 0.024), 0.01) for S in (-1, 1)]; face = s.clay(SKIN, fc, 0.0048, 13000)
    for S in (-1, 1): s.eye(face, S * 0.0555, 1.304, 0.031, 0.0165, S); s.line(face, [(S * 0.018, 1.344), (S * 0.05, 1.36), (S * 0.085, 1.352), (S * 0.106, 1.334)], [0.0028, 0.0045, 0.004, 0.001], INK)
    s.decal(s.n, 'gem', LIP, face, [(-0.034, 1.221), (-0.016, 1.2305), (-0.005, 1.2335), (0, 1.2305), (0.005, 1.2335), (0.016, 1.2305), (0.034, 1.221), (0.018, 1.206), (0, 1.2015), (-0.018, 1.206)], 'z', 0.0014, False, 3); s.line(face, [(-0.033, 1.2212), (-0.013, 1.2195), (0, 1.2205), (0.013, 1.2195), (0.033, 1.2212)], [0.0004, 0.0012, 0.0014, 0.0012, 0.0004], 0x5a1020, 0.0024); s.decal(s.n, 'gem', 0xd01828, face, [(math.cos(a) * 0.0085, 1.369 + math.sin(a) * 0.0105) for a in (TAU * i / 14 for i in range(14))], 'z', 0.002, False); s.line(face, [(0, 1.384), (0, 1.402), (0, 1.43)], [0.0012, 0.003, 0.0012], 0xd01828)
    s.turn(s.n, 'gold', GOLD, s.on([face], 0.0215, 1.258, 0.002), (0, 0.1, 1), [(0.001, 0), (0.0055, 0.001), (0.001, 0.005)], 8, cap=False)
    # Hair, parted in the middle and long.
    hr = Clay(0.03).ball((0, 1.36, -0.045), (0.158, 0.165, 0.15)); [hr.limb([(S * 0.004, 1.478, 0.075), (S * 0.075, 1.44, 0.09), (S * 0.128, 1.375, 0.055), (S * 0.152, 1.29, 0.01)], [0.018, 0.022, 0.026, 0.032], 0.015).limb([(S * 0.15, 1.3, 0.0), (S * 0.185, 1.2, -0.005), (S * 0.165, 1.12, 0.005), (S * 0.215, 1.05, -0.02), (S * 0.205, 0.95, -0.075), (S * 0.24, 0.86, -0.1)], [0.036, 0.034, 0.038, 0.036, 0.034, 0.012], 0.02).limb([(S * 0.13, 1.3, -0.06), (S * 0.21, 1.17, -0.06), (S * 0.2, 1.07, -0.08), (S * 0.25, 0.98, -0.1), (S * 0.23, 0.88, -0.12)], [0.05, 0.045, 0.045, 0.036, 0.012], 0.02) for S in (-1, 1)]; hr.limb([(0, 1.3, -0.12), (0, 1.1, -0.14), (0, 0.85, -0.15), (0, 0.65, -0.15)], [0.12, 0.13, 0.13, 0.08], 0.04).dig((0, 1.27, 0.12), (0.115, 0.16, 0.13), 0.01); s.clay(HAIR, hr, 0.0075, 9000, 'gem', fold=lambda P: 0.0028 * np.sin(np.abs(P[:, 0]) * 260 + P[:, 1] * 24))
    for S in (-1, 1): s.turn(s.n, 'gold', GOLD, (S * 0.142, 1.252, 0.0), (S * 0.45, 0, 1), [(0.001, 0), (0.024, 0.002), (0.028, 0.008), (0.02, 0.014), (0.001, 0.02)], 18, cap=False); s.bead(RUBY, (S * 0.147, 1.252, 0.02), 0.009, 'gem'); s.turn(s.n, 'gold', GOLD, (S * 0.144, 1.224, 0.008), (0, -1, 0), [(0.006, 0), (0.017, 0.02), (0.019, 0.026)], 12); [s.bead(WHITE, (S * 0.144 + math.cos(a) * 0.015, 1.192, 0.008 + math.sin(a) * 0.015), 0.005, 'paint', 6) for a in (TAU * i / 6 for i in range(6))]
    s.crown((0, 1.43, -0.025), 0.142, 0.4); s.halo((0, 1.5, -0.15), 0.25, 0.375); s.lower(mark, -0.06)
    # The end of the sari over her left shoulder, with its gold hem.
    T = [blouse, skin, lapo]; rows = []
    for j in range(23):
        t = j / 22; c = V(mix(0.2, -0.115, t), mix(1.0, 0.615, t)); r = []
        for i in range(11): u = i / 5 - 1; q = c + V(0.77, -0.63) * u * mix(0.055, 0.082, math.sin(t * PI) ** 0.7); p = s.on(T, q[0], q[1], 0.011 + 0.0035 * math.sin(u * 11)); r.append(p)
        rows.append(r)
    for _ in range(3): rows = [rows[0]] + [[(rows[j - 1][i] + rows[j][i] * 2 + rows[j + 1][i]) / 4 for i in range(11)] for j in range(1, 22)] + [rows[-1]]
    rows = [[(p[0], p[1] + 0.012, -0.09) for p in rows[0]], [(p[0], p[1] + 0.022, -0.03) for p in rows[0]]] + [[tuple(p) for p in r] for r in rows]; s.cage(s.n, 'paint', RED, rows, 1, 0.006, False)
    for i, k in ((0, 0.0085), (10, 0.0085), (1, 0.0035), (9, 0.0035)): s.pipe(s.n, 'gold', GOLD, [(p[i][0], p[i][1], p[i][2] + 0.004) for p in rows[1:]], k, 6, 2)
    # Gold: necklaces, belt, bangles, earrings, crown, halo.
    T = [blouse, skin, *[q['o'] for q in s.obs if q['o'].name.startswith('paint') and q['hex'] == RED]]; s.chain(T, [(-0.085, 1.045), (-0.055, 0.985), (0, 0.962), (0.055, 0.985), (0.085, 1.045)], 0.009, bead=0.0095, every=4); s.chain(T, [(-0.1, 1.03), (-0.07, 0.945), (0, 0.905), (0.07, 0.945), (0.1, 1.03)], 0.006); s.gem(s.on(T, 0, 0.93, 0.012), 0.017, 0.024); s.chain(T, [(-0.12, 1.02), (-0.1, 0.86), (0, 0.72), (0.1, 0.86), (0.12, 1.02)], 0.008, bead=0.0085); s.chain(T, [(-0.135, 1.015), (-0.12, 0.84), (0, 0.685), (0.12, 0.84), (0.135, 1.015)], 0.006, bead=0.007, hexa=WHITE, mat='paint'); s.gem(s.on(T, 0, 0.695, 0.012), 0.016, 0.022, GREEN)
    belt = [(math.sin(a) * 0.165, 0.605 - 0.018 * math.cos(a), math.cos(a) * 0.165 - 0.005) for a in (TAU * i / 40 for i in range(41))]; [s.pipe(s.n, 'gold', GOLD, [(p[0] * k, p[1] + d, p[2] * k) for p in belt], r, 8, 1) for d, r, k in ((0, 0.012, 1), (0.02, 0.007, 0.98), (-0.02, 0.007, 1.03))]; s.gem((0, 0.588, 0.18), 0.026, 0.03); [s.bead(WHITE if i % 2 else GOLD, (math.sin(a) * 0.178, 0.555 - 0.03 * abs(math.sin(i * PI / 3)), math.cos(a) * 0.178), 0.008, 'paint' if i % 2 else 'gold', 7) for i, a in enumerate(-1.2 + 2.4 * i / 18 for i in range(19))]
    s.hoop((-0.268, 0.705, 0.257), (0.03, 0.04, 0.085), 0.037, 0.0065, n=3); s.hoop((0.325, 0.6, 0.265), (-0.015, -0.045, 0.1), 0.037, 0.0065, n=3); s.hoop((-0.315, 0.82, 0.024), (-0.06, -0.23, 0.05), 0.062, 0.011, n=2); s.hoop((0.315, 0.82, 0.028), (0.06, -0.21, 0.05), 0.062, 0.011, n=2)
    for S in (-1, 1): s.hoop((S * 0.468, 0.965, 0.045), (S * -0.01, 0.14, 0.06), 0.037, 0.0065, n=3); s.lotus((S * 0.448, 1.215, 0.115), 0.105); s.pipe(s.n, 'paint', GREEN, [(S * 0.45, 1.21, 0.115), (S * 0.46, 1.12, 0.115), (S * 0.47, 1.02, 0.112)], 0.0085, 8)

def ganesha(s):
    """As drawn: the trunk that turns to his left, the trident on his brow, a palm that blesses, the axe, the bowl of sweets, one foot down in front."""
    s.b = None
    for (y, h, w, d, hx) in ((0.03, 0.06, 1.04, 0.74, WOOD), (0.085, 0.05, 0.96, 0.68, 0x9a5026)): s.box(s.n, 'paint', hx, (0, y, 0.05), (w, h, d), 0.014)
    s.pipe(s.n, 'gold', GOLD, [(-0.485, 0.085, 0.4), (0.485, 0.085, 0.4)], 0.009, 6, 1); [s.bead(GOLD, (-0.45 + i * 0.075, 0.03, 0.425), 0.012, 'gold', 7) for i in range(13)]; s.loft(s.n, 'paint', RED, [(-0.26, 0.11, 0.21, 0.4), (-0.24, 0.1, 0.24, 0.45), (0.3, 0.1, 0.24, 0.45), (0.33, 0.11, 0.21, 0.4)], 1, n=4)
    # His lap, in yellow silk: one leg folded, the other coming down in front.
    lap = Clay(0.05).ball((0, 0.36, -0.02), (0.29, 0.16, 0.24)).limb([(-0.13, 0.38, 0.03), (-0.33, 0.42, 0.14), (-0.41, 0.4, 0.25)], [0.15, 0.15, 0.12]).limb([(0.13, 0.38, 0.03), (0.33, 0.42, 0.14), (0.41, 0.4, 0.25)], [0.15, 0.15, 0.12]).limb([(-0.41, 0.38, 0.25), (-0.22, 0.29, 0.36), (-0.06, 0.2, 0.41)], [0.12, 0.1, 0.072]).limb([(0.41, 0.37, 0.25), (0.26, 0.28, 0.34), (0.12, 0.22, 0.37)], [0.12, 0.1, 0.07])
    lapo = s.clay(YEL, lap, 0.009, 9000, fold=lambda P: 0.005 * np.sin(np.hypot(P[:, 0] * 0.9, (P[:, 1] - 0.66) * 1.4) * 70 + np.sign(P[:, 0]) * P[:, 2] * 12) * np.clip(np.abs(P[:, 0]) * 6, 0, 1))
    # The body: a round belly, and the four arms.
    sk = Clay(0.05).ball((0, 0.62, 0.03), (0.245, 0.215, 0.215)).ball((0, 0.84, -0.01), (0.225, 0.15, 0.14), 0.07).ball((0, 0.945, -0.03), (0.27, 0.075, 0.105), 0.05).ball((-0.1, 0.845, 0.085), (0.095, 0.075, 0.06), 0.05).ball((0.1, 0.845, 0.085), (0.095, 0.075, 0.06), 0.05).limb([(0, 0.95, -0.02), (0, 1.1, -0.01)], [0.11, 0.1], 0.05).dig((0, 0.585, 0.25), (0.014, 0.018, 0.02), 0.012)
    sk.limb([(-0.27, 0.93, -0.01), (-0.385, 0.69, 0.06), (-0.33, 0.66, 0.21), (-0.285, 0.7, 0.305)], [0.077, 0.066, 0.054, 0.038], 0.04); s.hand(sk, (-0.282, 0.715, 0.312), (0, 1, 0.06), (0, -0.05, 1), 1, 'open', 1.1)
    sk.limb([(0.27, 0.93, -0.01), (0.4, 0.71, 0.05), (0.385, 0.6, 0.2), (0.35, 0.585, 0.3)], [0.077, 0.066, 0.054, 0.038], 0.04); s.hand(sk, (0.35, 0.59, 0.31), (-0.1, 0.05, 1), (0, 1, 0), -1, 'open', 1.1)
    for S in (-1, 1): sk.limb([(S * 0.23, 0.93, -0.09), (S * 0.46, 0.79, -0.09), (S * 0.52, 0.88, -0.01), (S * 0.515, 1.0, 0.05)], [0.072, 0.062, 0.052, 0.037], 0.04); s.hand(sk, (S * 0.515, 1.015, 0.055), (S * -0.04, 1, 0.12), (0, -0.1, 1), S * -1, 'fist', 1.08)
    ft = Clay(0.02)                                                            # the feet, bare, with rings and bells above them
    ft.limb([(-0.07, 0.2, 0.4), (-0.035, 0.165, 0.42), (-0.01, 0.15, 0.47), (0.0, 0.142, 0.52)], [0.045, 0.045, 0.036, 0.028]); [ft.limb([(-0.035 + i * 0.0185, 0.142, 0.525 - abs(i - 1) * 0.005), (-0.036 + i * 0.0195, 0.135, 0.557 - i * 0.006)], [0.012 if i else 0.016, 0.0105 if i else 0.0145], 0.006, 1) for i in range(5)]
    ft.limb([(0.13, 0.215, 0.37), (0.17, 0.165, 0.42), (0.22, 0.148, 0.46)], [0.044, 0.04, 0.028]); [ft.limb([(0.21 + i * 0.013, 0.143, 0.478 - i * 0.013), (0.232 + i * 0.013, 0.137, 0.5 - i * 0.014)], [0.012, 0.0105], 0.006, 1) for i in range(5)]; foot = s.clay(SKIN2, ft, 0.0055, 5000)
    skin = s.clay(SKIN2, sk, 0.0075, 22000)
    mark = len(s.obs)
    # The head: a broad brow, small tusks, great ears, and the trunk.
    hd = Clay(0.045).ball((0, 1.31, -0.01), (0.178, 0.165, 0.16)).ball((-0.062, 1.4, 0.03), (0.105, 0.09, 0.105), 0.05).ball((0.062, 1.4, 0.03), (0.105, 0.09, 0.105), 0.05).ball((-0.105, 1.225, 0.055), (0.075, 0.08, 0.08), 0.045).ball((0.105, 1.225, 0.055), (0.075, 0.08, 0.08), 0.045).limb([(0, 1.3, 0.1), (0, 1.22, 0.165), (0, 1.12, 0.222), (0.004, 1.0, 0.262), (0.022, 0.89, 0.28), (0.075, 0.825, 0.285), (0.135, 0.845, 0.28), (0.142, 0.905, 0.278), (0.108, 0.922, 0.278)], [0.095, 0.082, 0.07, 0.062, 0.055, 0.047, 0.04, 0.034, 0.028], 0.04, 6); [hd.ball((S * 0.082, 1.312, 0.122), (0.043, 0.026, 0.022), 0.02).ball((S * 0.075, 1.165, 0.125), (0.035, 0.034, 0.035), 0.03) for S in (-1, 1)]; hd.ball((0, 1.125, 0.07), (0.07, 0.03, 0.06), 0.035)
    def rings(P): t = np.clip((1.2 - P[:, 1]) / 0.12, 0, 1) * np.clip((P[:, 2] - 0.15) / 0.05, 0, 1); return 0.0026 * np.sin(np.arctan2(P[:, 1] - 0.87, P[:, 0] + 0.35) * 95) * t
    head = s.clay(SKIN2, hd, 0.0058, 18000, fold=rings)
    for S in (-1, 1):
        # An ear: the outline of the drawing, thin at the rim and folded where it hangs down.
        O = [(0.145, 1.375), (0.2, 1.435), (0.29, 1.45), (0.36, 1.415), (0.392, 1.375), (0.372, 1.33), (0.352, 1.26), (0.335, 1.17), (0.29, 1.095), (0.235, 1.075), (0.19, 1.13), (0.155, 1.2)]; P = spline([(*p, 0) for p in [*O, O[0]]], 3)[:-1]; m = len(P); c = V(0.2, 1.28, 0); R = []
        for k in (0.0, 0.3, 0.55, 0.78, 0.93, 1.0): R.append([(S * (c[0] + (p[0] - c[0]) * k), c[1] + (p[1] - c[1]) * k, 0.0 + (0.045 * math.sin(k * PI * 0.8) - 0.035 * k + 0.02 * math.sin(math.atan2(p[1] - c[1], p[0] - c[0]) * 5) * k * k) - 0.12 * max(0, (c[0] + (p[0] - c[0]) * k) - 0.17) + 0.012) for p in P])
        s.cage(s.n, 'paint', SKIN2, R, 1, 0.014, False, close=True); s.cage(s.n, 'paint', 0xe8909a, [[(q[0], q[1], q[2] + 0.0075) for q in r] for r in R[:4]], 1, 0.004, False, close=True)
        s.pipe(s.n, 'paint', 0xfbf4e0, [(S * 0.082, 1.165, 0.148), (S * 0.1, 1.125, 0.195), (S * 0.122, 1.115, 0.235 if S < 0 else 0.215)] if True else 0, [0.0175, 0.014, 0.005], 10, 5); s.hoop((S * 0.088, 1.15, 0.165), (S * 0.018, -0.04, 0.047), 0.0165, 0.005)
        s.eye(head, S * 0.083, 1.308, 0.034, 0.017, S); s.line(head, [(S * 0.04, 1.352), (S * 0.078, 1.37), (S * 0.115, 1.362), (S * 0.14, 1.34)], [0.003, 0.0052, 0.0045, 0.001], 0x3a1c14)
    for S in (-1, 1): s.line(head, [(S * 0.0, 1.362), (S * 0.026, 1.368), (S * 0.034, 1.39), (S * 0.03, 1.425)], [0.0045, 0.006, 0.006, 0.0025], 0xd8641c)
    s.line(head, [(0, 1.345), (0, 1.375), (0, 1.408), (0, 1.438)], [0.0035, 0.007, 0.0065, 0.002], 0xc01828); s.decal(s.n, 'gem', 0xc01828, head, [(math.cos(a) * 0.008, 1.336 + math.sin(a) * 0.008) for a in (TAU * i / 12 for i in range(12))], 'z', 0.0026, False); [s.line(head, [(-0.035 + 0.004 * i, 1.238 - i * 0.03), (0, 1.232 - i * 0.03), (0.035 - 0.004 * i, 1.238 - i * 0.03)], [0.0008, 0.0016, 0.0008], 0xc87858) for i in range(5)]
    s.crown((0, 1.45, 0.0), 0.158, 0.39); s.halo((0, 1.47, -0.15), 0.275, 0.4); s.lower(mark, -0.055, 0.008)
    # The red cloth over the shoulder, the thread, the gold.
    T = [skin, lapo]
    for S in (-1, 1):
        rows = []
        for j in range(17):
            t = j / 16; c = V(S * mix(0.165, 0.2, math.sin(t * PI)), mix(1.0, 0.6, t)); r = [s.on(T, c[0] + u * 0.034, c[1] + abs(u) * 0.004, 0.01 + 0.003 * math.sin(u * 9)) for u in (-1, -0.5, 0, 0.5, 1)]; rows.append(r)
        for _ in range(3): rows = [rows[0]] + [[(rows[j - 1][i] + rows[j][i] * 2 + rows[j + 1][i]) / 4 for i in range(5)] for j in range(1, 16)] + [rows[-1]]
        rows = [[(p[0], p[1] + 0.01, -0.1) for p in rows[0]], [(p[0], p[1] + 0.02, -0.04) for p in rows[0]]] + [[tuple(p) for p in r] for r in rows]; s.cage(s.n, 'paint', RED, rows, 1, 0.006, False); [s.pipe(s.n, 'gold', GOLD, [(p[i][0], p[i][1], p[i][2] + 0.003) for p in rows[1:]], 0.0055, 6, 2) for i in (0, 4)]
    T = [skin, *[q['o'] for q in s.obs if q['hex'] == RED]]; s.chain(T, [(-0.13, 1.02), (-0.09, 0.955), (0, 0.93), (0.09, 0.955), (0.13, 1.02)], 0.01, bead=0.011, every=4); s.chain(T, [(-0.15, 1.01), (-0.12, 0.88), (0, 0.79), (0.12, 0.88), (0.15, 1.01)], 0.009, bead=0.01); s.chain(T, [(-0.17, 1.0), (-0.155, 0.83), (0, 0.655), (0.155, 0.83), (0.17, 1.0)], 0.008, bead=0.0085, hexa=WHITE, mat='paint'); s.chain(T, [(-0.16, 1.0), (-0.142, 0.84), (0, 0.685), (0.142, 0.84), (0.16, 1.0)], 0.006); s.gem(s.on(T, 0, 0.66, 0.014), 0.021, 0.027)
    belt = [(math.sin(a) * 0.245, 0.475 - 0.03 * math.cos(a), math.cos(a) * 0.235 + 0.02) for a in (TAU * i / 40 for i in range(41))]; [s.pipe(s.n, 'gold', GOLD, [(p[0] * k, p[1] + d, p[2] * k) for p in belt], r, 8, 1) for d, r, k in ((0, 0.014, 1), (0.024, 0.008, 0.99), (-0.024, 0.008, 1.02))]; s.gem((0, 0.445, 0.268), 0.028, 0.034)
    sash = [[(mix(-0.03, 0.02, u) + 0.03 * t * math.sin(2), 0.43 - 0.2 * t, 0.27 + 0.17 * math.sin(t * PI / 2) + 0.006 * math.sin(u * 14)) for u in (i / 8 for i in range(9))] for t in (j / 6 for j in range(7))]; s.cage(s.n, 'paint', RED, sash, 1, 0.006, False); s.pipe(s.n, 'gold', GOLD, sash[-1], 0.006, 6, 1)
    s.hoop((-0.305, 0.683, 0.265), (0.045, 0.04, 0.095), 0.045, 0.0075, n=3); s.hoop((0.365, 0.59, 0.262), (-0.035, -0.015, 0.1), 0.045, 0.0075, n=3); s.hoop((-0.325, 0.82, 0.02), (-0.115, -0.24, 0.07), 0.079, 0.013, n=2); s.hoop((0.332, 0.825, 0.016), (0.13, -0.22, 0.06), 0.079, 0.013, n=2); [s.hoop((S * 0.517, 0.965, 0.032), (0, 0.12, 0.06), 0.044, 0.0075, n=3) for S in (-1, 1)]; s.hoop((-0.058, 0.188, 0.405), (0.035, -0.035, 0.025), 0.052, 0.008, n=2); s.hoop((0.138, 0.205, 0.38), (0.04, -0.05, 0.05), 0.05, 0.008, n=2)
    # What he holds: the axe, a lotus, the bowl of sweets.
    a, b = V(0.545, 0.95, 0.1), V(0.455, 1.36, 0.125); s.rod(s.n, 'paint', WOOD, a, b, 0.0115, 10); u = unit(b - a); s.hoop(b - u * 0.03, u, 0.012, 0.012); s.hoop(b - u * 0.15, u, 0.012, 0.012); c = b - u * 0.09; X = V(u[1], -u[0], 0)
    for S in (-1, 1): L = [(0.012, 0.03), (0.05, 0.05), (0.095, 0.085), (0.108, 0.04), (0.112, 0), (0.108, -0.04), (0.095, -0.085), (0.05, -0.05), (0.012, -0.03)] if S > 0 else [(0.01, 0.02), (0.045, 0.028), (0.05, 0), (0.045, -0.028), (0.01, -0.02)]; F = [c + X * S * p + u * q for p, q in L]; n = len(F); th = lambda p: 0.011 * (1 - p / 0.125); s.mesh(s.n, 'steel', 0xc8ccd0, [tuple(f + V(0, 0, th(p[0]))) for f, p in zip(F, L)] + [tuple(f - V(0, 0, th(p[0]))) for f, p in zip(F, L)], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    s.bead(GOLD, b + u * 0.012, 0.016); s.lotus((-0.495, 1.215, 0.115), 0.1); s.pipe(s.n, 'paint', GREEN, [(-0.495, 1.21, 0.115), (-0.505, 1.12, 0.11), (-0.515, 1.02, 0.108)], 0.0085, 8)
    B = V(0.335, 0.625, 0.385); s.turn(s.n, 'gold', GOLD, B, (0, 1, 0), [(0.04, 0), (0.06, 0.008), (0.1, 0.035), (0.125, 0.07), (0.132, 0.078), (0.124, 0.08), (0.09, 0.045), (0.001, 0.035)], 30); [s.bead(0x9a6a10, B + V(math.cos(a) * 0.115, 0.05, math.sin(a) * 0.115), 0.006, 'gold', 6) for a in (TAU * i / 20 for i in range(20))]
    for y, r, m in ((0.075, 0.088, 9), (0.075, 0.04, 4), (0.118, 0.06, 6), (0.118, 0.0, 1), (0.158, 0.026, 3), (0.19, 0.0, 1)): [s.turn(s.n, 'paint', 0xf4e2b8, B + V(math.cos(a) * r, y - 0.028, math.sin(a) * r), (0, 1, 0), [(0.012, 0), (0.028, 0.014), (0.0285, 0.028), (0.018, 0.044), (0.001, 0.06)], 10, cap=False) for a in (TAU * i / m + y * 9 for i in range(m))]

def mouse(s):
    """His mouse, up on its hind legs, looking at the sweets."""
    M = Clay(0.02).ball((0, 0.095, 0), (0.068, 0.085, 0.075)).ball((0, 0.17, 0.045), (0.045, 0.05, 0.045), 0.03).limb([(0, 0.215, 0.07), (0, 0.21, 0.115), (0, 0.202, 0.15)], [0.04, 0.03, 0.013], 0.02).ball((0, 0.225, 0.065), 0.043, 0.02); [M.ball((S * 0.05, 0.05, 0.04), (0.035, 0.045, 0.05), 0.02).limb([(S * 0.035, 0.16, 0.07), (S * 0.03, 0.135, 0.105), (S * 0.012, 0.15, 0.125)], [0.016, 0.012, 0.01], 0.01).limb([(S * 0.045, 0.014, 0.05), (S * 0.045, 0.012, 0.1)], [0.015, 0.012], 0.01) for S in (-1, 1)]; o = s.clay(GREY, M, 0.0045, 5000)
    for S in (-1, 1): s.turn(s.n, 'paint', GREY, (S * 0.036, 0.27, 0.05), (S * 0.3, 0.15, 1), [(0.001, -0.006), (0.028, -0.004), (0.032, 0.002), (0.026, 0.004), (0.001, -0.001)], 14, cap=False); s.turn(s.n, 'paint', 0xe89a98, (S * 0.036, 0.27, 0.053), (S * 0.3, 0.15, 1), [(0.001, 0), (0.022, 0.002)], 12, cap=False); s.bead(INK, (S * 0.0315, 0.236, 0.0955), 0.0085, 'gem', 10); [s.rod(s.n, 'paint', 0x4a4440, (S * 0.01, 0.202, 0.145), (S * 0.055, 0.2 + k * 0.012, 0.15), 0.0008, 4) for k in (-1, 0, 1)]
    s.bead(0xd87878, (0, 0.206, 0.161), 0.006, 'gem'); s.pipe(s.n, 'paint', 0xc88a80, [(0, 0.03, -0.07), (0.05, 0.015, -0.13), (0.12, 0.012, -0.12), (0.15, 0.03, -0.05), (0.13, 0.05, -0.01)], [0.011, 0.009, 0.007, 0.005, 0.002], 8); s.pipe(s.n, 'gold', GOLD, [(math.sin(a) * 0.042, 0.178 + 0.006 * math.cos(a), 0.045 + math.cos(a) * 0.045) for a in (TAU * i / 20 for i in range(21))], 0.005, 6, 1)
def lamp(s):
    """The great lamp in the middle of the rangoli, and the rangoli."""
    y = 0.004
    def leaf(a, r0, r1, w, hexa, lift, waist=0.5): P = [(r0, 0), (mix(r0, r1, waist * 0.5), w * 0.72), (mix(r0, r1, waist), w), (mix(r0, r1, 0.82), w * 0.55), (r1, 0)]; P = [*P, *[(p[0], -p[1]) for p in P[1:-1]][::-1]]; Q = spline([(*p, 0) for p in [*P[:5]]], 4); Q = [*Q, *[V(q[0], -q[1], 0) for q in Q[1:-1]][::-1]]; s.mesh(s.n, 'paint', hexa, [(math.sin(a) * q[0] + math.cos(a) * q[1], y + lift, math.cos(a) * q[0] - math.sin(a) * q[1]) for q in Q], [tuple(range(len(Q)))], solid=0.0015)
    for n, r0, r1, w, off, tones in ((8, 0.2, 0.86, 0.17, 0.5, (0xf6efe4, 0x8a2a8a)), (8, 0.2, 0.72, 0.19, 0, (0xf6efe4, 0xd81f5a)), (8, 0.15, 0.5, 0.12, 0.5, (0xf6efe4, 0xf0a81c))):
        for i in range(n): a = TAU * (i + off) / n; k = {8: 1}[n]; leaf(a, r0, r1, w, tones[0], 0.0015 * (3 - r1 * 2)); leaf(a, r0, r1 * 0.95, w * 0.86, tones[1], 0.0015 * (3 - r1 * 2) + 0.0016); leaf(a, r0, r1 * 0.8, w * 0.5, tones[0], 0.0015 * (3 - r1 * 2) + 0.003); leaf(a, r0, r1 * 0.74, w * 0.38, 0x1a8a78 if r1 > 0.6 else 0xd8481c, 0.0015 * (3 - r1 * 2) + 0.0044)
    [s.bead(WHITE, (math.sin(a) * r, y + 0.002, math.cos(a) * r), 0.012, 'paint', 7) for r, m in ((0.9, 24), (0.6, 16)) for a in (TAU * (i + 0.5) / m for i in range(m))]
    s.turn(s.n, 'paint', CLAY, (0, y, 0), (0, 1, 0), [(0.09, 0), (0.1, 0.02), (0.08, 0.04), (0.13, 0.07), (0.19, 0.13), (0.215, 0.185), (0.21, 0.2), (0.19, 0.2), (0.15, 0.14), (0.001, 0.13)], 40); [s.hoop((0, y + h, 0), (0, 1, 0), r, 0.007) for h, r in ((0.186, 0.212), (0.07, 0.128))]; s.turn(s.n, 'gem', 0xd8a030, (0, y + 0.17, 0), (0, 1, 0), [(0.001, 0), (0.176, 0)], 30, cap=False); [s.bead(GOLD if i % 2 else WHITE, (math.sin(a) * 0.18, y + 0.122, math.cos(a) * 0.18), 0.012, 'gold' if i % 2 else 'paint', 7) for i, a in enumerate(TAU * i / 24 for i in range(24))]; s.flame(0, y + 0.165, 0.02, 2.1)
def offer(s):
    """What stands round them: small lamps, flowers, wrapped gifts."""
    for x, z, k in ((-1.35, 1.0, 1), (1.35, 1.0, 1), (-1.1, 1.32, 1.15), (1.1, 1.32, 1.15), (-0.52, 1.42, 0.9), (0.52, 1.42, 0.9)): s.diya(x, 0, z, k)
    for x, z in ((-0.55, 0.8), (0.55, 0.8), (-0.86, 1.05), (0.86, 1.05)): s.lotus((x, 0.012, z), 0.1)
    for x, z, a, h, c, r in ((-1.55, 0.3, 0.1, 0.3, 0x2a5ab8, GOLD), (-1.52, 0.3, -0.2, 0.26, 0xc02848, WHITE), (1.55, 0.3, -0.1, 0.3, 0x8a2a8a, GOLD), (1.52, 0.3, 0.2, 0.26, 0x1a8a58, WHITE), (-1.5, 0.72, 0.3, 0.22, 0xe88a1c, RED), (1.5, 0.72, -0.3, 0.22, 0xd8406a, GOLD)):
        y = 0.3 if h == 0.26 else 0; w = 0.34 if not y else 0.27; o = [s.box(s.n, 'paint', c, (0, y + h / 2 - 0.01, 0), (w, h - 0.02, w), 0.006), s.box(s.n, 'paint', c, (0, y + h - 0.03, 0), (w + 0.025, 0.06, w + 0.025), 0.006), s.box(s.n, 'gem', r, (0, y + h / 2 + 0.002, 0), (0.045, h + 0.008, w + 0.03), 0.003), s.box(s.n, 'gem', r, (0, y + h / 2 + 0.002, 0), (w + 0.03, h + 0.008, 0.045), 0.003)]
        for S in (-1, 1): o.append(s.pipe(s.n, 'gem', r, [(0, y + h + 0.01, 0), (S * 0.05, y + h + 0.06, 0.01), (S * 0.105, y + h + 0.05, 0), (S * 0.07, y + h + 0.015, -0.01), (0, y + h + 0.01, 0)], 0.018, 8, 5, flat=0.35))
        for q in o: q.rotation_euler = (0, 0, a); q.location = (x, -z, 0)
        bpy.context.view_layer.update()
        for q in o: q.data.transform(q.matrix_world); q.matrix_world.identity()
def lights(s):
    """What hangs above: a string of little lights with bead chains at its ends, and lanterns on their cords. y = 0 is the ceiling."""
    P = [];
    for a, b, d in (((-2.4, -0.1), (-1.1, -0.12), 0.26), ((-1.1, -0.12), (1.1, -0.12), 0.34), ((1.1, -0.12), (2.4, -0.1), 0.26)): L = [(mix(a[0], b[0], t), mix(a[1], b[1], t) - d * 4 * t * (1 - t), 0) for t in (i / 12 for i in range(13))]; s.pipe(s.n, 'paint', 0x2a3a2a, L, 0.006, 5, 1); P += L[1:-1:2]
    for i, p in enumerate(P): s.turn(s.n, 'paint', 0x2a3a2a, (p[0], p[1], p[2]), (0, -1, 0), [(0.012, 0), (0.012, 0.03)], 8); s.turn(s.n, 'led', (0xffc860, 0xff8a50, 0xffe0a0)[i % 3], (p[0], p[1] - 0.028, 0), (0, -1, 0), [(0.012, 0), (0.028, 0.02), (0.03, 0.036), (0.018, 0.056), (0.001, 0.064)], 10, cap=False)
    for x, n in ((-2.4, 9), (-1.1, 0), (1.1, 0), (2.4, 9)): [s.bead(GOLD if i % 3 else RUBY, (x, -0.14 - i * 0.075, 0), 0.014 if i % 3 else 0.022, 'gold' if i % 3 else 'gem', 7) for i in range(n)] and s.rod(s.n, 'gold', GOLD, (x, 0, 0), (x, -0.14 - n * 0.075, 0), 0.003, 4)
    for x, y, z, c in ((-1.95, -0.95, 0.35, 0xe8481c), (-2.65, -1.35, 0.6, 0x1a7a9a), (1.95, -0.95, 0.35, 0x8a2a8a), (2.65, -1.35, 0.6, 0xe88a1c)):
        s.rod(s.n, 'gold', GOLD, (x, 0, z), (x, y + 0.42, z), 0.005, 5); s.turn(s.n, 'gold', GOLD, (x, y, z), (0, 1, 0), [(0.055, 0.36), (0.09, 0.33), (0.1, 0.3), (0.03, 0.4), (0.012, 0.42)], 8, cap=False); s.turn(s.n, 'led', 0xffc070, (x, y, z), (0, 1, 0), [(0.075, 0.03), (0.135, 0.17), (0.085, 0.31)], 8, cap=False, angle=20)
        for i in range(8): a = TAU * i / 8; q = lambda r, h, d=0: (x + math.cos(a + d) * r, y + h, z + math.sin(a + d) * r); s.pipe(s.n, 'gold', GOLD, [q(0.08, 0.03), q(0.142, 0.17), q(0.09, 0.31)], 0.006, 5, 1); [s.pipe(s.n, 'paint', c, [q(0.08, 0.03), q(0.13, 0.17, TAU / 16), q(0.142, 0.17, TAU / 8)] if k else [q(0.09, 0.31), q(0.13, 0.17, TAU / 16), q(0.08, 0.03, TAU / 8)], 0.007, 4, 1) for k in (0, 1)]
        s.turn(s.n, 'gold', GOLD, (x, y, z), (0, 1, 0), [(0.05, -0.02), (0.085, 0), (0.085, 0.03), (0.07, 0.04)], 8); [s.rod(s.n, 'paint', c, (x + math.cos(a) * r, y - 0.02, z + math.sin(a) * r), (x + math.cos(a) * r * 1.4, y - 0.2 - 0.02 * math.cos(i * 2.2), z + math.sin(a) * r * 1.4), 0.006, 4) for r, m in ((0.032, 9), (0.012, 4)) for i, a in enumerate(TAU * i / m for i in range(m))]
def mat(s):
    """What they pray on in the mosque: a rug with an arch woven into it. It lies along z, the arch away from whoever kneels on it."""
    def flat(P, hexa, y): s.mesh(s.n, 'cloth', hexa, [(p[0], y, p[1]) for p in P], [tuple(range(len(P)))], solid=0.004)
    R = lambda w, d: [(-w, -d), (w, -d), (w, d), (-w, d)]; flat(R(0.37, 0.64), 0x7a1a2a, 0.008); flat(R(0.335, 0.605), GOLD, 0.0095); flat(R(0.32, 0.59), 0x16505a, 0.011); flat(R(0.255, 0.525), GOLD, 0.0125); flat(R(0.245, 0.515), 0x8a2234, 0.014)
    A = lambda k, dy: [(-0.2 * k, -0.45 - dy), (0.2 * k, -0.45 - dy), (0.2 * k, 0.16), (0.17 * k, 0.27), (0.09 * k, 0.37), (0.03 * k, 0.42), (0, 0.47 * (1 if k == 1 else 0.97)), (-0.03 * k, 0.42), (-0.09 * k, 0.37), (-0.17 * k, 0.27), (-0.2 * k, 0.16)]; flat(A(1, 0), GOLD, 0.0155); flat(A(0.93, -0.012), 0x1a6a5a, 0.017)
    [flat([(x + math.cos(TAU * i / 8) * r * (1 if i % 2 else 0.6), z + math.sin(TAU * i / 8) * r * (1 if i % 2 else 0.6)) for i in range(8)], h, 0.0185) for x, z, r, h in ((0, 0.12, 0.05, GOLD), (0, -0.05, 0.035, 0xf0e4c8), (0, -0.2, 0.05, GOLD), (0, -0.35, 0.035, 0xf0e4c8), *((S * 0.288, z, 0.022, 0xf0e4c8) for S in (-1, 1) for z in (-0.5, -0.36, -0.22, -0.08, 0.08, 0.22, 0.36, 0.5)))]
    [s.box(s.n, 'cloth', 0xf0e4c8, (-0.36 + i * 0.03, 0.006, S * 0.665), (0.008, 0.005, 0.05), 0.001) for S in (-1, 1) for i in range(25)]
def stand(s):
    """A folding stand of carved wood with a book open on it. The reader is on the side of -z."""
    for S in (-1, 1): s.mesh(s.n, 'wood', WOOD, [(x, 0.0 + t * 0.235, S * (0.115 - t * 0.21) + o) for o in (-0.007, 0.007) for x, t in ((-0.13, 0), (-0.07, 0), (-0.05, 0.14), (0.05, 0.14), (0.07, 0), (0.13, 0), (0.13, 1), (-0.13, 1))], [tuple(range(8)), tuple(range(15, 7, -1))] + [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)], bevel=0.002)
    for S in (-1, 1): s.cage(s.n, 'wood', 0x1a5a40, [[(x, 0.185 + 0.05 * u, S * 0.118 * u) for x in (-0.135, 0.135)] for u in (0, 0.5, 1)], 0, 0.004, False); s.cage(s.n, 'wood', 0xf6efdc, [[(x, 0.194 + 0.05 * u + 0.014 * math.sin(u * PI) ** 0.6, S * 0.11 * u) for x in (-0.126, 0.126)] for u in (0.02, 0.15, 0.4, 0.7, 1)], 1, 0.003, False); [s.box(s.n, 'wood', 0x3a3028, (0, 0.2105 + 0.05 * u, S * 0.11 * u), (0.19, 0.0015, 0.004), 0, S * -0.4) for u in (0.3, 0.42, 0.54, 0.66, 0.78)]
def arch(s):
    """What the two of them sit in front of: red cloth in folds under a golden arch on two pillars."""
    L = [(-2.0, 0), (-2.0, 1.75), (-1.86, 2.2), (-1.5, 2.45), (-1.28, 2.72), (-0.82, 2.88), (-0.5, 3.12), (0, 3.5)]; P = spline([(*p, 0) for p in [*L, *[(-x, y) for x, y in L[:-1]][::-1]]], 5); top = lambda x: float(np.interp(x, [p[0] for p in P if p[1] > 0.02], [p[1] for p in P if p[1] > 0.02]))
    rows = [[(-1.98 + 3.96 * i / 96, mix(0, top(-1.98 + 3.96 * i / 96), t), 0.022 * math.sin(i * 0.98) * (1 - 0.35 * t)) for i in range(97)] for t in (0, 0.3, 0.6, 0.85, 1)]; s.cage(s.n, 'cloth', 0x8a1020, rows, 0, 0.004, False)
    s.pipe(s.n, 'gold', GOLD, P, 0.05, 10, 1); s.pipe(s.n, 'gold', GOLD, [(p[0] * 0.93, p[1] * 0.955, 0.035) for p in P], 0.018, 6, 1); [s.bead(RUBY if i % 4 == 0 else GOLD, (p[0], p[1], 0.06), 0.034 if i % 4 == 0 else 0.022, 'gem' if i % 4 == 0 else 'gold', 9) for i, p in enumerate(P[8:-8])]
    for S in (-1, 1): s.turn(s.n, 'gold', GOLD, (S * 2.06, 0, 0.05), (0, 1, 0), [(0.14, 0), (0.14, 0.07), (0.1, 0.1), (0.075, 0.18), (0.07, 0.8), (0.095, 0.86), (0.07, 0.92), (0.065, 1.6), (0.1, 1.7), (0.14, 1.76), (0.14, 1.84), (0.06, 1.9), (0.075, 2.0), (0.001, 2.16)], 22)
    s.turn(s.n, 'gold', GOLD, (0, 3.5, 0.02), (0, 1, 0), [(0.03, 0), (0.075, 0.06), (0.06, 0.13), (0.02, 0.17), (0.035, 0.21), (0.001, 0.3)], 16)
ALL = dict(arch=(arch, 9000, 0.25), mat=(mat, 3000, 0.02), stand=(stand, 2500, 0.1), lakshmi=(lakshmi, 90000, 0.16), ganesha=(ganesha, 90000, 0.18), mouse=(mouse, 9000, 0.08), lamp=(lamp, 14000, 0.2), offer=(offer, 26000, 0.25), lights=(lights, 14000, 0.2)); LO = dict(arch=1500, mat=300, stand=300, lakshmi=7000, ganesha=7000, mouse=700, lamp=2500, offer=4000, lights=3000)
if __name__ == '__main__':
    folder, rest = sys.argv[1], sys.argv[2:]; os.makedirs(folder, exist_ok=True)
    if rest[0] == 'look':
        import look
        for k in rest[1:]:
            close = k.endswith('!'); k = k.rstrip('!'); s = Shrine(); ALL[k][0](s); s.floor = 0 if k != 'lights' else -1.8; s.coat2 = 0; tall = dict(arch=3.8, mat=1.2, stand=0.35, lakshmi=1.9, ganesha=1.9, mouse=0.4, lamp=1.4, offer=3, lights=4)[k]
            a, e, ln, r = ((0, 1.27, 0), (-0.22, 1.32, 2.2), 95, (760, 760)) if close else ((0, tall * 0.49 if k != 'lights' else -0.8, 0), (-tall * 0.5, tall * 0.68, tall * 2.1), 50, (720, 860))
            look.shoot(s, os.path.join(folder, k + ('_face' if close else '') + '.png'), 0x888888, r, a, e, ln)
        sys.exit()
    for k in rest: s = Shrine(); f, most, reach = ALL[k]; f(s); s.reach = reach; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, LO[k], 24, most); pickle.dump(raw[0], open(os.path.join(folder, k + '.pkl'), 'wb')); print(k, t, flush=True)
