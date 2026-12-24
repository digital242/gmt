"""What nearly every motorcycle has, built once and well: wheels, engines, forks, frames, chains, lamps, pipes."""
import math, numpy as np
from kit import Kit, TAU, mix, spline
STEEL, CHROME, ALU, BLACK, GREY, CAST = 0x9a9a98, 0xc8c8c6, 0xa2a4a6, 0x0e0e10, 0x2c2d30, 0x55575a
RUB, AMBER, LAMP, REDL, SEATK = 0x131314, 0xf08a1c, 0xf6f8ff, 0xc81410, 0x161516
sin, cos = math.sin, math.cos

class Bike(Kit):
    def __init__(s, P):
        super().__init__(); s.P = P; s.Rf, s.Rr = P['R']; s.wf, s.wr = P['w']; s.Fz, s.Rz = P['Z']; s.rake = P['rake']; s.hy, s.hz = P['head']
        d = (s.Rf - s.hy, s.Fz - s.hz); r = s.rake; s.iy = d[0] * cos(r) - d[1] * sin(r); s.iz = d[0] * sin(r) + d[1] * cos(r)   # the axle, seen from the steering head
        s.fronts = (0, s.Rf, s.Fz); s.rears = (0, s.Rr, s.Rz)
    def fk(s, t, o=0.0, x=0.0):
        """A point on the fork: t up along it from the head, o ahead of it."""
        r = s.rake; z = s.iz * 0 + o; return (x, s.hy + t * cos(r) + z * sin(r), s.hz - t * sin(r) + z * cos(r))
    # ---- wheels
    def wheel(s, node, style='star', rim=BLACK, spokes=5, disc=(1,), dr=0.15, tread='road', white=None, R=None, w=None, c=None, tall=1.35):
        c = c or (s.fronts if node == 'front' else s.rears); R = R or (s.Rf if node == 'front' else s.Rr); w = w or (s.wf if node == 'front' else s.wr); h = w * tall; Ri = R - h; cx = c[0]; ax = (1, 0, 0); o = (0, c[1], c[2]); T = lambda m, x, p, **k: s.turn(node, m, x, o, ax, [(r, cx + t) for r, t in p], **{'seg': 56, 'angle': 62, 'cap': False, **k})
        g = 0.0035 if tread == 'road' else 0; half = [(Ri - 0.004, 0.70), (Ri + h * 0.12, 0.80), (Ri + h * 0.34, 0.97), (Ri + h * 0.6, 1.0), (R - h * 0.2, 0.88), (R - h * 0.075, 0.62), (R - h * 0.035, 0.44)] + ([(R - h * 0.03 - g * 1.6, 0.41), (R - h * 0.03 - g * 1.6, 0.37), (R - h * 0.02, 0.34)] if g else []) + [(R - h * 0.004, 0.14)]
        T('rubber', RUB, [(r, -t * w) for r, t in half] + [(r, t * w) for r, t in half[::-1]])
        if white:
            for q in (-1, 1): T('leather', white, [(Ri + h * 0.16, q * w * 0.86), (Ri + h * 0.32, q * w * 0.985), (Ri + h * 0.5, q * w * 1.01), (Ri + h * 0.6, q * w * 1.0)])
        if tread == 'knob':
            n = int(TAU * R / 0.052)
            for i in range(n):
                a = TAU * i / n
                for q, k in ((-0.78, 0.5), (-0.26, 0), (0.26, 0), (0.78, 0.5)):
                    b = a + k * TAU / n; rr = R - 0.002 - h * 0.16 * (abs(q) > 0.5); y, z = cos(b), sin(b); s.box(node, 'rubber', RUB, (cx + q * w, c[1] + y * rr, c[2] + z * rr), (w * 0.4, 0.024, 0.026), 0.003, rx=b, seg=1)
        elif tread == 'road':
            n = 18
            for i in range(n):
                a = TAU * i / n
                for q in (-1, 1): P = [(cx + q * w * u, c[1] + cos(a + v) * r, c[2] + sin(a + v) * r) for u, v, r in ((0.2, 0, R + 0.0002), (0.5, 0.07, R - h * 0.045), (0.76, 0.17, R - h * 0.125))]; s.pipe(node, 'dark', 0x040404, P, 0.0022, 4, 3)
        shine = 'chrome' if style == 'wire' else 'paint'; p = [(Ri + 0.009, 0.74), (Ri + 0.006, 0.80), (Ri - 0.004, 0.78), (Ri - 0.012, 0.62), (Ri - 0.02, 0.5), (Ri - 0.022, 0.2)]; T(shine, rim, [(r, -t * w) for r, t in p] + [(r, t * w) for r, t in p[::-1]])
        A = lambda a, r, x: (cx + x, c[1] + cos(a) * r, c[2] + sin(a) * r); Rj = Ri - 0.016
        if style == 'wire':
            n = 40
            for i in range(n): a = TAU * i / n; q = 1 if i % 2 else -1; k = (1 if i % 4 < 2 else -1) * 0.34; s.rod(node, 'chrome', 0xb0b0ae, A(a + k, 0.042, q * 0.03), A(a, Rj + 0.004, q * 0.006), 0.0019, 5, round=0)
            for q in (-1, 1): T('chrome', ALU, [(0.018, q * 0.022), (0.047, q * 0.024), (0.047, q * 0.036), (0.018, q * 0.037)], seg=28)
            T('chrome', ALU, [(0.026, -0.03), (0.026, 0.03)], seg=20)
        else:
            def arm(a0, r0, a1, r1, w0, w1, t0, t1, x0=0.0, x1=0.0):
                V = []
                for a, r, ww, t, x in ((a0, r0, w0, t0, x0), (a1, r1, w1, t1, x1)):
                    y, z = cos(a), sin(a); py, pz = -z, y
                    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append((cx + x + v * t, c[1] + y * r + py * u * ww, c[2] + z * r + pz * u * ww))
                s.mesh(node, 'paint', rim, V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], bevel=0.004, seg=2)
            for i in range(spokes):
                a = TAU * i / spokes
                if style == 'star': arm(a, 0.03, a, Rj, 0.024, 0.013, 0.026, 0.014)
                elif style == 'y': m = mix(0.04, Rj, 0.5); arm(a, 0.03, a, m, 0.02, 0.014, 0.026, 0.018); [arm(a, m - 0.012, a + q * 0.62 / spokes * 1.3, Rj, 0.011, 0.008, 0.017, 0.012) for q in (-1, 1)]
                elif style == 'pair': [arm(a + q * 0.12, 0.034, a + q * 0.9 / spokes, Rj, 0.011, 0.0075, 0.02, 0.012) for q in (-1, 1)]
                elif style == 'swirl': arm(a, 0.03, a + 0.3, mix(0.04, Rj, 0.55), 0.021, 0.014, 0.026, 0.018); arm(a + 0.29, mix(0.04, Rj, 0.52), a + 0.42, Rj, 0.014, 0.011, 0.018, 0.012)
                elif style == 'dish': arm(a, 0.03, a, Rj, 0.05, 0.062, 0.02, 0.012)
            T('paint', rim, [(0.012, -0.036), (0.04, -0.034), (0.046, -0.026), (0.046, 0.026), (0.04, 0.034), (0.012, 0.036)], seg=28)
        T('chrome', STEEL, [(0.0, -0.05), (0.012, -0.05), (0.012, 0.05), (0, 0.05)], seg=14)
        for q in disc:
            if q == 'drum': T('chrome', ALU, [(0.02, 0.02), (0.088, 0.024), (0.092, 0.03), (0.092, 0.05), (0.07, 0.058), (0.02, 0.06)], seg=36); T('dark', GREY, [(0.02, -0.02), (0.085, -0.024), (0.09, -0.04), (0.04, -0.054), (0, -0.054)], seg=36); continue
            x = q * max(0.05, w * 0.8 + 0.012)
            T('chrome', 0xa6a6a4, [(dr * 0.7, x - 0.0025), (dr, x - 0.0025), (dr, x + 0.0025), (dr * 0.7, x + 0.0025), (dr * 0.7, x - 0.0025)], seg=48, angle=30); n = 18
            for i in range(n):
                a = TAU * i / n; r = dr * (0.79 if i % 2 else 0.91); s.rod(node, 'dark', 0x050505, A(a, r, x - 0.0031), A(a, r, x + 0.0031), 0.0042, 7, round=0)
            for i in range(6): a = TAU * i / 6; s.pipe(node, 'dark', GREY, [A(a, 0.036, q * 0.036), A(a + 0.2, dr * 0.45, x), A(a + 0.1, dr * 0.74, x)], 0.0065, 6, 3)
    def fender(s, node, c, r, w, a0, a1, mat='coat', hexa=0xffffff, deep=0.35, n=12, flare=None, t=0.003):
        """A mudguard: from a0 to a1 round the wheel, 0 on top, going forward."""
        rows = []
        for i in range(n + 1):
            a = mix(a0, a1, i / n); k = (flare(i / n) if flare else 1); rows.append([(c[0] + u * w * k, c[1] + cos(a) * (r - deep * w * u * u * abs(u)), c[2] + sin(a) * (r - deep * w * u * u * abs(u))) for u in (-1, -0.94, -0.6, 0, 0.6, 0.94, 1)])
        return s.cage(node, mat, hexa, rows, sub=1, solid=t, both=False)
    # ---- fork and bars
    def fork(s, legs=0.1, r=0.027, usd=False, gold=False, col=None, clamp=GREY, boots=False, disc=(1,), dr=0.15, radial=True, springer=False, cover=None):
        lo = s.iy; of = s.iz; top = 0.055; F = 'fork'; C = lambda x, t, o=0.0: s.fk(t, of + o if t < -0.02 else of + o, x)
        for x in (-legs, legs):
            if usd: s.rod(F, 'chrome', 0xb8862c if gold else (col or GREY), C(x, top), C(x, lo * 0.56), r, 20); s.rod(F, 'chrome', CHROME, C(x, lo * 0.5), C(x, lo + 0.07), r * 0.74, 16); s.rod(F, 'dark', GREY, C(x, lo * 0.555), C(x, lo * 0.59), r * 1.05, 18)
            else:
                s.rod(F, 'chrome', CHROME, C(x, top), C(x, lo * 0.6), r * 0.74, 16)
                if boots:
                    n = 11; a, b = np.array(C(x, lo * 0.3)), np.array(C(x, lo * 0.62)); p = []
                    for i in range(n * 2 + 1): p.append((r * (1.2 if i % 2 else 0.95), i / (n * 2) * float(np.linalg.norm(b - a))))
                    s.turn(F, 'rubber', RUB, a, b - a, p, 18, angle=20)
                s.rod(F, 'chrome' if not cover else 'coat', col or ALU, C(x, lo * 0.58), C(x, lo - 0.018), r, 20)
                if cover: s.rod(F, 'coat', cover, C(x, 0.02), C(x, lo * 0.34), r * 1.35, 20)
            s.rod(F, 'dark', GREY, C(x, lo + 0.06), C(x, lo - 0.03), r * 1.08, 16); s.box(F, 'dark', GREY, C(x, lo), (r * 1.7, 0.06, 0.05), 0.01, rx=-s.rake)
        s.rod(F, 'chrome', STEEL, (-legs - 0.03, s.Rf, s.Fz), (legs + 0.03, s.Rf, s.Fz), 0.0115, 14)
        for t in (0.035, -0.12): s.plate_at(F, clamp, t, legs + r * 1.25, r * 1.5, of)
        s.rod(F, 'dark', GREY, s.fk(0.06), s.fk(-0.14), 0.024, 16); s.rod(F, 'chrome', STEEL, s.fk(0.05), s.fk(0.066), 0.017, 6, round=0)
        for q in disc:
            if q == 'drum': continue
            x = q * max(0.05, s.wf * 0.8 + 0.012); a = -1.9; c = (x, s.Rf + dr * 0.86 * cos(a - 0.0), s.Fz + dr * 0.86 * sin(a)); s.plate(F, 'dark', GREY, [(c[2] - 0.03, c[1] - 0.045), (c[2] + 0.02, c[1] - 0.05), (c[2] + 0.034, c[1]), (c[2] + 0.02, c[1] + 0.05), (c[2] - 0.026, c[1] + 0.045), (c[2] - 0.04, c[1])], c[0] - 0.024, c[0] + 0.024, 0.006, smooth=2)
            for dy in (-0.022, 0.022): s.rod(F, 'chrome', STEEL, (c[0] - 0.026, c[1] + dy, c[2]), (c[0] + 0.0265, c[1] + dy, c[2]), 0.0085, 12)
            s.pipe(F, 'rubber', RUB, [(c[0], c[1] + 0.04, c[2] - 0.01), (q * legs * 1.25, s.Rf + 0.22, s.Fz - 0.16), s.fk(-0.1, 0.03, q * legs * 0.7), s.fk(0.05, 0.02, q * 0.06)], 0.0042, 6, 5)
    def plate_at(s, node, hexa, t, x, r, of):
        a, b = s.fk(t - 0.011), s.fk(t + 0.011); L = [(-x, of - r), (-x * 0.55, of - r - 0.01), (0, -0.036), (x * 0.55, of - r - 0.01), (x, of - r), (x + 0.004, of), (x, of + r), (x * 0.5, of + r * 0.8), (0, 0.03), (-x * 0.5, of + r * 0.8), (-x, of + r), (-x - 0.004, of)]; n = len(L); V = [s.fk(t - 0.011, o, q) for q, o in L] + [s.fk(t + 0.011, o, q) for q, o in L]
        s.mesh(node, 'dark', hexa, V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], bevel=0.004)
    def bars(s, pts, r=0.0112, mat='chrome', hexa=CHROME, grip=0.125, mirrors='round', lever=True, clip=False, tone=RUB, guards=None, mirror=(0.14, 0.05), mcol=None):
        """The left half of the handlebar, from the middle out. The last stretch is the grip."""
        F = 'fork'; P = [np.array(p, float) for p in pts]; e = P[-1]; d = P[-1] - P[-2]; d /= np.linalg.norm(d); g = e - d * grip; s.grip = tuple(e - d * grip * 0.55); mir = lambda p: (-p[0], p[1], p[2]); both = [lambda p: tuple(p), mir]
        if clip: s.pipe(F, mat, hexa, P, r, 12, 5, both=True)
        else: s.pipe(F, mat, hexa, [mir(p) for p in P[::-1] if p[0] > 1e-4] + [tuple(p) for p in P], r, 12, 6)
        for f in both:
            s.turn(F, 'rubber', tone, f(g), np.array(f(e)) - np.array(f(g)), [(r, 0), (r + 0.011, 0.001), (r + 0.011, 0.007), (r + 0.006, 0.01), (r + 0.007, grip * 0.5), (r + 0.006, grip - 0.012), (r + 0.009, grip - 0.008), (r + 0.009, grip), (r * 0.6, grip + 0.002)], 16); s.rod(F, 'chrome', STEEL, f(e), f(e + d * 0.016), r * 0.95, 12)
            m = g - d * 0.03; s.box(F, 'dark', BLACK, f(m), (0.034, 0.036, 0.034), 0.008)
            if lever: a = m + np.array((0, -0.004, 0.022)); s.pipe(F, 'chrome', STEEL, [f(a - d * 0.02), f(a + d * 0.03 + np.array((0, -0.002, 0.03))), f(a + d * 0.09 + np.array((0, -0.004, 0.034))), f(a + d * 0.165 + np.array((0, -0.004, 0.026)))], [0.0065, 0.0052, 0.0042, 0.0056], 8, 4, flat=1.5)
            s.pipe(F, 'rubber', RUB, [f(m + np.array((0, 0, 0.02))), f(m * 0.7 + np.array(s.fk(0.0, 0.1)) * 0.3 + np.array((0, 0.0, 0.05))), s.fk(-0.08, 0.05, f(m)[0] * 0.2), s.fk(-0.2, -0.05, f(m)[0] * 0.15)], 0.0038, 6, 5)
            if mirrors:
                up, out = mirror; q = m + np.array((out, up, 0.0)); s.pipe(F, 'chrome' if mirrors == 'round' else 'dark', STEEL if mirrors == 'round' else BLACK, [f(m + np.array((0, 0.012, 0))), f(m + np.array((out * 0.2, up * 0.55, 0.012))), f(q + np.array((0, 0, 0.012)))], 0.0045, 7, 4)
                if mirrors == 'round': s.turn(F, 'chrome', mcol or CHROME, f(q + np.array((0, 0, 0.018))), (0, 0, -1), [(0, 0), (0.022, 0.002), (0.042, 0.01), (0.05, 0.02), (0.05, 0.026), (0.046, 0.028)], 28, angle=50); s.turn(F, 'glass' if 0 else 'chrome', 0x8a949c, f(q + np.array((0, 0, -0.0085))), (0, 0, -1), [(0.046, 0), (0, 0.0005)], 28)
                else: s.loft(F, 'dark', mcol or BLACK, [(q[2] - 0.014, q[1] - 0.028, q[1] + 0.03, 0.058, 3.2), (q[2] + 0.004, q[1] - 0.03, q[1] + 0.032, 0.06, 3), (q[2] + 0.026, q[1] - 0.012, q[1] + 0.016, 0.032, 2.4)], sub=1, at=f(q)[0]); s.turn(F, 'chrome', 0x8a949c, f(q + np.array((0, 0.001, -0.0165))), (0, 0, -1), [(0.028, 0), (0, 0.0004)], 20)
        if guards:
            for f in both: s.cage(F, 'coat' if guards is True else 'dark', 0xffffff if guards is True else guards, [[f(g + np.array(o)) for o in r_] for r_ in ([(-0.02, 0.045, 0.02), (0.03, 0.05, 0.065), (0.1, 0.045, 0.06), (0.15, 0.03, 0.0)], [(-0.02, 0.0, 0.04), (0.03, 0, 0.085), (0.1, 0, 0.075), (0.155, 0, 0.01)], [(0.0, -0.04, 0.025), (0.03, -0.045, 0.065), (0.09, -0.045, 0.055), (0.14, -0.03, 0.0)])], both=False, solid=0.004)
    def lamp(s, r=0.085, t=-0.04, o=0.13, shell='coat', hexa=0xffffff, ring=CHROME, node='fork', at=None, deep=1.0, stays=True):
        c = at or s.fk(t, s.iz + o); B = [(0, 0), (r * 0.35, 0.004), (r * 0.72, 0.026), (r * 0.95, 0.065 * deep), (r, 0.1 * deep)]; L = 0.1 * deep; b = (c[0], c[1], c[2] - L); s.turn(node, shell, hexa, b, (0, -0.03, 1), B, 36, angle=70); s.turn(node, 'chrome', ring, b, (0, -0.03, 1), [(r * 0.98, L - 0.002), (r * 1.07, L), (r * 1.07, L + 0.014), (r * 0.92, L + 0.02), (r * 0.9, L + 0.006)], 36, angle=50); s.turn(node, 'lamp', LAMP, b, (0, -0.03, 1), [(r * 0.92, L + 0.012), (r * 0.8, L + 0.024), (r * 0.45, L + 0.033), (0, L + 0.036)], 32, angle=80)
        if stays and node == 'fork': s.rod(node, 'dark', GREY, (c[0] - 0.105, c[1], c[2] - L * 0.35), (c[0] + 0.105, c[1], c[2] - L * 0.35), 0.008, 10); [s.pipe(node, 'dark', GREY, [(x, c[1], c[2] - L * 0.35), s.fk(t + 0.0, s.iz, x)], 0.009, 8, 2) for x in (-0.1, 0.1)]
        return c
    def dials(s, n=2, r=0.04, t=0.085, o=0.06, ring=CHROME, gap=0.05):
        for i in range(n): x = (i - (n - 1) / 2) * gap * 2; a, b = np.array(s.fk(t - 0.05, o, x)), np.array(s.fk(t, o - 0.01, x)); s.turn('fork', 'chrome', ring, a, b - a, [(0, 0), (r * 0.8, 0.004), (r, 0.02), (r, 0.052), (r * 0.9, 0.056)], 24); s.turn('fork', 'paint', 0xe8e4d8 if i == 0 else 0x101113, a, b - a, [(r * 0.9, 0.05), (0, 0.0505)], 24)
    def screen(s, t=0.09, o=0.06, w=0.085, h=0.05): c = s.fk(t, o); s.box('fork', 'dark', BLACK, c, (w * 2, h, 0.016), 0.006, rx=-s.rake - 0.5); s.box('fork', 'lamp', 0x2f6f8c, s.fk(t + 0.0075, o - 0.005), (w * 1.75, h * 0.78, 0.004), 0.001, rx=-s.rake - 0.5)
    def winkers(s, f=(-0.05, 0.05, 0.16), r=(0.62, -0.9, 0.14), k=1.0, slim=False):
        for q in (-1, 1):
            a = s.fk(f[0], s.iz + f[1], q * f[2])
            for node, p, dz in (('fork', a, 1), ('body', (q * r[2], r[0], r[1]), -1)):
                s.rod(node, 'dark', BLACK, (q * 0.05, p[1], p[2] - dz * 0.01), (p[0], p[1], p[2]), 0.006, 8)
                if slim: s.box(node, 'lamp', AMBER, (p[0] + q * 0.012, p[1], p[2]), (0.045, 0.012, 0.022), 0.005)
                else: s.turn(node, 'chrome', CHROME, (p[0], p[1], p[2] - dz * 0.02), (0, 0, dz), [(0, 0), (0.02 * k, 0.005), (0.027 * k, 0.02), (0.027 * k, 0.028)], 18, angle=60); s.turn(node, 'lamp', AMBER, (p[0], p[1], p[2] + dz * 0.008), (0, 0, dz), [(0.026 * k, 0), (0.02 * k, 0.008), (0, 0.011)], 18, angle=80)
    # ---- frame, arm, springs
    def tubes(s, L, r=0.014, mat='dark', hexa=BLACK, both=True, **k):
        for p in L: s.pipe('body', mat, hexa, p, r, 10, 5, both=both, **k)
    def cradle(s, seat=(0.74, -0.55), col=BLACK, mat='dark', low=0.22, r=0.015, down=0.26):
        s.tubes([[(0.02, s.hy - 0.06, s.hz - 0.03), (0.07, 0.6, down + 0.02), (0.1, 0.34, down - 0.04), (0.11, low, down - 0.14), (0.115, low, -0.2), (0.12, 0.4, -0.28), (0.12, seat[0] - 0.08, -0.32)], [(0.03, s.hy - 0.02, s.hz - 0.04), (0.06, 0.8, 0.05), (0.11, seat[0] - 0.05, -0.25), (0.115, seat[0], seat[1])]], r, mat, col); s.rod('body', mat, col, s.fk(0.03), s.fk(-0.13), 0.032, 18)
    def arm(s, kind='tube', pivot=(0.4, -0.25), col=BLACK, mat='dark', x=None, h=0.05):
        x = x or max(s.wr + 0.045, 0.1); py, pz = pivot
        if kind == 'tube': s.pipe('body', mat, col, [(x * 0.95, py, pz), (x, s.Rr, s.Rz - 0.03)], 0.02, 12, 2, both=True, flat=0.75)
        else: s.plate('body', mat, col, [(pz + 0.03, py + h * 0.7), (mix(pz, s.Rz, 0.5), mix(py, s.Rr, 0.5) + h * 1.25), (s.Rz + 0.02, s.Rr + h * 0.62), (s.Rz - 0.05, s.Rr + h * 0.45), (s.Rz - 0.05, s.Rr - h * 0.45), (s.Rz + 0.03, s.Rr - h * 0.5), (mix(pz, s.Rz, 0.4), mix(py, s.Rr, 0.45) - h * 0.7), (pz + 0.03, py - h * 0.7)], x - 0.016, x + 0.016, 0.007, both=True)
        s.rod('body', 'dark', GREY, (-x, py, pz), (x, py, pz), 0.026, 16); s.rod('body', 'chrome', STEEL, (-x - 0.03, s.Rr, s.Rz), (x + 0.03, s.Rr, s.Rz), 0.012, 14); s.rod('body', 'chrome', STEEL, (x + 0.01, s.Rr, s.Rz), (x + 0.03, s.Rr, s.Rz), 0.02, 6, both=True, round=0)
    def shocks(s, top=(0.72, -0.5), bot=None, x=None, spring=CHROME, body=BLACK, r=0.03, turns=10):
        x = x or max(s.wr + 0.075, 0.13); b = bot or (s.Rr + 0.05, s.Rz + 0.06); a = np.array((x, b[0], b[1])); c = np.array((x, top[0], top[1])); d = c - a; s.rod('body', 'chrome', STEEL, a, a + d * 0.55, 0.009, 10, both=True); s.rod('body', 'dark', body, a + d * 0.5, c, 0.016, 14, both=True); s.coil('body', 'chrome', spring, a + d * 0.14, a + d * 0.8, r, 0.0052, turns, both=True); s.rod('body', 'dark', GREY, a + d * 0.1, a + d * 0.14, r + 0.004, 16, both=True); s.rod('body', 'chrome', STEEL, a + d * 0.8, a + d * 0.86, r + 0.003, 16, both=True)
        for p in (a, c): s.rod('body', 'chrome', STEEL, p - np.array((0.02, 0, 0)), p + np.array((0.02, 0, 0)), 0.013, 12, both=True)
    def mono(s, a=(0.42, -0.36), b=(0.68, -0.24), spring=0xd8c020): a, b = np.array((0, *a)), np.array((0, *b)); d = b - a; s.rod('body', 'dark', GREY, a, b, 0.018, 12); s.coil('body', 'paint', spring, a + d * 0.1, a + d * 0.85, 0.037, 0.007, 6)
    def chain(s, x=0.1, f=(0.39, -0.15), r=0.036, R=0.1, guard=None, belt=False, col=0x6a6862):
        a, b = np.array(f), np.array((s.Rr, s.Rz)); N = 13; path = []
        for i in range(N): t = math.pi * i / (N - 1); path.append(a + np.array((cos(t), sin(t))) * r)
        for i in range(N): t = math.pi + math.pi * i / (N - 1); path.append(b + np.array((cos(t), sin(t))) * R)
        path.append(path[0]); L = np.array(path); seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
        if belt: s.pipe('body', 'rubber', RUB, [(x, p[0], p[1]) for p in L], 0.007, 6, 1, flat=2.2)
        else:
            n = int(seg[-1] / 0.0185)
            for i in range(n):
                u = [(i + q) * seg[-1] / n for q in (0.05, 0.95)]; p, q = [np.array([np.interp(v, seg, L[:, k]) for k in (0, 1)]) for v in u]; c = (p + q) / 2; w = 0.0062 if i % 2 else 0.0036; s.box('body', 'chrome', col, (x, c[0], c[1]), (w * 2, 0.0115, 0.0195), 0, rx=-math.atan2(q[0] - p[0], q[1] - p[1]))
        s.turn('rear', 'chrome', 0x8c8a84, (x - 0.003, s.Rr, s.Rz), (1, 0, 0), [(R * 0.62, 0), (R - 0.002, 0), (R - 0.002, 0.006), (R * 0.62, 0.006), (R * 0.62, 0)], 40, angle=30); s.turn('body', 'chrome', 0x8c8a84, (x - 0.004, a[0], a[1]), (1, 0, 0), [(0, 0), (r - 0.002, 0), (r - 0.002, 0.008), (0, 0.008)], 20)
        for i in range(5): t = TAU * i / 5; s.rod('rear', 'chrome', 0x8c8a84, (x, s.Rr + cos(t) * 0.03, s.Rz + sin(t) * 0.03), (x, s.Rr + cos(t) * R * 0.66, s.Rz + sin(t) * R * 0.66), 0.008, 6)
        if guard is not None: s.pipe('body', guard[0], guard[1], [(x, f[0] + r + 0.012, f[1] - 0.02), (x, s.Rr + R + 0.018, s.Rz + 0.04), (x, s.Rr + R * 0.7, s.Rz - 0.085)], 0.013, 8, 5, flat=1.6)
    def pegs(s, p, x0=0.1, col=RUB, behind=None):
        for q in [p] + ([behind] if behind else []): s.rod('body', 'rubber', col, (q[0] - 0.09, q[1], q[2]), (q[0], q[1], q[2]), 0.0145, 12, both=True); s.pipe('body', 'dark', GREY, [(q[0] - 0.085, q[1], q[2]), (x0, q[1] + 0.03, q[2] + 0.02), (x0 - 0.02, q[1] + 0.07, q[2] + 0.02)], 0.0085, 8, 4, both=True)
        x, y, z = p; s.pipe('body', 'chrome', STEEL, [(x0, y - 0.01, z + 0.02), (x - 0.05, y - 0.012, z + 0.11), (x - 0.02, y + 0.01, z + 0.15)], 0.007, 8, 4, both=True); s.rod('body', 'rubber', RUB, (x - 0.05, y + 0.012, z + 0.15), (x + 0.0, y + 0.012, z + 0.15), 0.009, 10, both=True)
    def stand(s, at=(0.1, 0.27, -0.12), reach=0.24): x, y, z = at; s.standat = at; s.pipe('stand', 'dark', BLACK, [(x, y, z), (x + 0.06, y - reach * 0.55, z - 0.06), (x + 0.11, y - reach, z - 0.09)], 0.0095, 8, 4); s.box('stand', 'dark', BLACK, (x + 0.115, y - reach - 0.002, z - 0.095), (0.035, 0.008, 0.05), 0.003)
    # ---- engines
    def covers(s, col=ALU, y=0.36, z=0.06, r=0.088, x=0.12, z2=-0.1, r2=0.062, both=True, mat='chrome'):
        for q in (-1, 1):
            for zz, rr, k in ((z, r, 0.034), (z2, r2, 0.022)):
                s.turn('body', mat, col, (q * (x - 0.02), y, zz), (q, 0, 0), [(rr * 1.05, 0), (rr * 1.05, 0.018), (rr * 1.0, 0.023), (rr * 0.88, 0.024), (rr * 0.82, 0.024 + k * 0.45), (rr * 0.76, 0.024 + k * 0.52), (rr * 0.5, 0.024 + k * 0.56), (rr * 0.46, 0.024 + k * 0.42), (0, 0.024 + k * 0.42)], 32, angle=45); n = 7
                for i in range(n): a = TAU * i / n; s.rod('body', 'chrome', STEEL, (q * (x - 0.004), y + cos(a) * rr * 0.97, zz + sin(a) * rr * 0.97), (q * (x + 0.004), y + cos(a) * rr * 0.97, zz + sin(a) * rr * 0.97), 0.0065, 6, round=0)
    def case(s, col=CAST, w=0.1, y=0, z=0, k=1.0, mat='dark'):
        s.plate('body', mat, col, [(z + a * k, 0.36 + y + b * k) for a, b in ((-0.21, -0.02), (-0.18, 0.09), (-0.06, 0.12), (0.09, 0.11), (0.165, 0.04), (0.16, -0.07), (0.04, -0.135), (-0.15, -0.115))], -w, w, 0.014, smooth=3)
    def finned(s, base, tilt, L=0.2, w=0.09, d=0.09, n=8, col=CAST, head=0.07, cap=ALU, round_=False, capmat='chrome', wide=None):
        """One bank of cylinders with cooling fins. tilt: leaning forward."""
        u = np.array((0, cos(tilt), sin(tilt))); b = np.array(base, float); wide = wide or w
        if round_:
            p = [(w * 0.72, 0)]; [p.extend([(w * 0.72, L * (i + 0.2) / n), (w, L * (i + 0.28) / n), (w, L * (i + 0.62) / n), (w * 0.72, L * (i + 0.7) / n)]) for i in range(n)]; s.turn('body', 'dark', col, b, u, p + [(w * 0.72, L)], 30, angle=25)
        else:
            s.box('body', 'dark', col, b + u * L * 0.5, (wide * 1.5, L, d * 1.5), 0.012, rx=tilt)
            for i in range(n): s.box('body', 'dark', col, b + u * L * (i + 0.5) / n, (wide * 2, 0.0065, d * 2), 0.018, rx=tilt, angle=30, seg=2)
        h = b + u * (L + head * 0.4); s.box('body', 'dark', col, h, (wide * 1.8, head * 0.9, d * 1.75), 0.014, rx=tilt); [s.box('body', 'dark', col, b + u * (L + head * (0.15 + i * 0.28)), (wide * 2.02, 0.0065, d * 2.0), 0.016, rx=tilt) for i in range(3)]; s.box('body', capmat, cap, b + u * (L + head * 1.05), (wide * 1.62, head * 0.55, d * 1.35), 0.02, rx=tilt, seg=3); return b + u * (L + head * 0.4), u
    def engine(s, kind='single', col=CAST, cap=ALU, cover=ALU, z=0.0, y=0.0, covermat='chrome', air=None):
        """Returns where the exhaust leaves it, for each cylinder."""
        A = lambda p: (p[0], p[1] + y, p[2] + z); out = []
        if kind == 'single': s.case(col, 0.085, y, z); s.covers(cover, 0.355 + y, 0.055 + z, x=0.105, mat=covermat); h, u = s.finned(A((0, 0.45, 0.055)), 0.12, 0.17, 0.082, 0.085, 7, col, 0.065, cap); out = [(0.0, h[1] - 0.005, h[2] + 0.07)]; s.rod('body', 'dark', GREY, (0, h[1], h[2] - 0.07), (0, h[1] + 0.01, h[2] - 0.15), 0.028, 14); s.rod('body', 'chrome', ALU, (0, h[1] + 0.008, h[2] - 0.14), (0, h[1] + 0.01, h[2] - 0.19), 0.036, 14)
        elif kind == 'flat1': s.case(col, 0.08, y, z, 0.85); s.covers(cover, 0.36 + y, 0.03 + z, 0.07, 0.1, -0.09, 0.045, mat=covermat); h, u = s.finned(A((0, 0.4, 0.12)), 1.25, 0.12, 0.065, 0.065, 6, col, 0.05, cap); out = [(0, h[1] - 0.05, h[2])]
        elif kind == 'twin': s.case(col, 0.115, y, z, 1.05); s.covers(cover, 0.355 + y, 0.06 + z, 0.092, 0.135, mat=covermat); h, u = s.finned(A((0, 0.46, 0.04)), 0.1, 0.17, 0.085, 0.085, 8, col, 0.065, cap, wide=0.125); out = [(x, h[1] - 0.005, h[2] + 0.068) for x in (0.062, -0.062)]; [s.rod('body', 'dark', GREY, (x, h[1], h[2] - 0.06), (x, h[1] + 0.01, h[2] - 0.15), 0.026, 14) for x in (0.06, -0.06)]
        elif kind == 'four':
            s.case(col, 0.13, y, z, 1.1); s.covers(cover, 0.37 + y, 0.05 + z, 0.088, 0.15, -0.1, 0.07, mat=covermat); h, u = s.finned(A((0, 0.46, 0.09)), 0.42, 0.13, 0.09, 0.075, 6, col, 0.07, cap, wide=0.19); out = [(x, h[1] - 0.03, h[2] + 0.062) for x in (0.135, 0.045, -0.045, -0.135)]
        elif kind == 'vtwin':
            s.case(col, 0.095, y - 0.02, z, 1.05); s.covers(cover, 0.34 + y, 0.02 + z, 0.1, 0.12, -0.15, 0.075, mat=covermat); r = 0.086
            for a, zz in ((0.42, 0.06), (-0.36, -0.04)):
                h, u = s.finned(A((0, 0.42, zz)), a, 0.19, r, r, 9, col, 0.06, cap, round_=True); out.append((-0.07, h[1] - 0.005, h[2] + (0.05 if a > 0 else -0.03))); [s.rod('body', 'chrome', CHROME, np.array(A((-0.092, 0.42, 0.02 + zz * 0.4 + q))), (-0.085, h[1] - 0.01, h[2] + q), 0.0075, 8) for q in (-0.016, 0.016)]
            c = A((-0.1, 0.56, 0.015)); s.turn('body', 'chrome', air or CHROME, c, (-1, 0, 0), [(0.04, 0), (0.078, 0.004), (0.084, 0.014), (0.084, 0.04), (0.07, 0.054), (0.03, 0.06), (0, 0.061)], 36, angle=50)
        elif kind == 'boxer':
            s.case(col, 0.09, y, z, 1.0)
            for q in (-1, 1): p = [(0.055, 0)]; [p.extend([(0.055, 0.02 + i * 0.016), (0.075, 0.022 + i * 0.016), (0.075, 0.028 + i * 0.016), (0.055, 0.03 + i * 0.016)]) for i in range(7)]; s.turn('body', 'dark', col, A((q * 0.08, 0.37, 0.06)), (q, 0, 0), p + [(0.055, 0.14)], 28, angle=25); s.loft('body', 'chrome', cap, [(z + 0.0, 0.31 + y, 0.43 + y, 0.02), (z + 0.03, 0.295 + y, 0.445 + y, 0.035, 3), (z + 0.09, 0.295 + y, 0.445 + y, 0.035, 3), (z + 0.12, 0.31 + y, 0.43 + y, 0.02)], at=q * 0.245); out.append((q * 0.2, 0.31 + y, 0.1 + z))
        elif kind == 'electric': s.case(0x1c1d20, 0.09, y, z, 0.7); s.box('body', 'dark', 0x26272a, A((0, 0.55, 0.06)), (0.2, 0.3, 0.34), 0.025, rx=-0.1, seg=3); [s.box('body', 'chrome', 0x55585c, A((0, 0.44 + i * 0.035, 0.06)), (0.208, 0.008, 0.31), 0.003, rx=-0.1) for i in range(7)]; s.covers(cover, 0.37 + y, -0.08 + z, 0.085, 0.1, 0.05, 0.03, mat=covermat)
        return out
    def radiator(s, y=0.56, z=0.34, w=0.15, h=0.24, rx=-0.15, col=0x1a1b1d):
        s.box('body', 'dark', col, (0, y, z), (w * 2, h, 0.03), 0.006, rx=rx); n = int(h / 0.02)
        for i in range(n): t = (i + 0.5) / n - 0.5; s.box('body', 'chrome', 0x3a3c3e, (0, y + t * h * 0.9 * cos(rx) - 0.017 * sin(rx), z + 0.017 * cos(rx) + t * h * 0.9 * sin(rx)), (w * 1.86, 0.004, 0.006), 0, rx=rx)
    def header(s, P, r=0.02, col=CHROME, mat='chrome'):
        s.pipe('body', mat, col, P, r, 12, 7); r = r[0] if hasattr(r, '__len__') else r; s.turn('body', 'chrome', STEEL, P[0], np.array(P[1]) - np.array(P[0]), [(r * 0.9, -0.01), (r * 1.45, -0.008), (r * 1.45, 0.006), (r * 1.0, 0.01)], 14)
    def can(s, a, b, r=0.042, col=CHROME, mat='chrome', cap=None, taper=0.7, oval=1.0, shape='round'):
        a, b = np.array(a, float), np.array(b, float); L = float(np.linalg.norm(b - a)); d = (b - a) / L; e = min(0.05, L * 0.2)
        if shape == 'cone': p = [(r * 0.55, 0), (r * 0.62, L * 0.1), (r, L * 0.92), (r, L), (r * 0.84, L), (r * 0.8, L - 0.03)]
        elif shape == 'hex': p = [(r * 0.6, 0), (r * 1.05, e * 1.4), (r * 1.1, L - e), (r * 0.85, L), (r * 0.6, L), (r * 0.55, L - 0.03)]
        else: p = [(r * 0.5, 0), (r * 0.62, e * 0.3), (r * 0.94, e), (r, e * 1.4), (r, L - e * 1.1), (r * 0.94, L - e * 0.6), (r * taper, L), (r * taper * 0.86, L + 0.002), (r * taper * 0.8, L - 0.03)]
        s.turn('body', mat, col, a, d, p, 6 if shape == 'hex' else 30, angle=24 if shape == 'hex' else 42); s.turn('body', 'dark', 0x020202, a + d * (L - 0.028), d, [(r * 0.8, 0), (0, 0)], 20)
        if cap: s.turn('body', 'dark' if cap < 0x303030 else 'chrome', cap, a + d * (L - e * 1.5), d, [(r * 1.0, 0), (r * 1.04, 0.002), (r * 1.04, e * 0.5), (r * 1.0, e * 0.52)], 30)
        s.box('body', 'dark', GREY, a + d * L * 0.62 + np.array((-np.sign(a[0]) * r * 0.9, r * 0.6, 0)), (0.012, 0.09, 0.03), 0.004)
    def seat(s, st, col=SEATK, piping=None, ribs=0, tuck=None, n=2.7):
        o = s.loft('body', 'leather', col, st, sub=2, n=n)
        if ribs:
            z0, z1 = st[1][0], st[-2][0]
            for i in range(ribs):
                z = mix(z0, z1, (i + 0.5) / ribs); y1 = np.interp(z, [q[0] for q in st], [q[2] for q in st]); y0 = np.interp(z, [q[0] for q in st], [q[1] for q in st]); w = np.interp(z, [q[0] for q in st], [q[3] for q in st]); s.pipe('body', 'leather', tuck or 0x080808, [(-w * 0.9, mix(y0, y1, 0.62), z), (-w * 0.72, y1 - 0.007, z), (0, y1 - 0.001, z), (w * 0.72, y1 - 0.007, z), (w * 0.9, mix(y0, y1, 0.62), z)], 0.0032, 5, 4)
        if piping: s.pipe('body', 'leather', piping, [(q[3] * 1.0, mix(q[1], q[2], 0.62), q[0]) for q in st[1:-1]], 0.0036, 6, 5, both=True)
        return o
    def tail(s, c, w=0.045, h=0.026, round_=False, col=REDL):
        if round_: s.turn('body', 'chrome', CHROME, (c[0], c[1], c[2] + 0.045), (0, 0, -1), [(0, 0), (w * 0.8, 0.006), (w, 0.03), (w * 1.06, 0.046), (w * 0.95, 0.05)], 24, angle=60); s.turn('body', 'red', col, (c[0], c[1], c[2] - 0.002), (0, 0, -1), [(w * 0.96, 0), (w * 0.8, 0.012), (0, 0.017)], 24, angle=80)
        else: s.box('body', 'red', col, c, (w * 2, h * 2, 0.03), 0.01, seg=3)
    def cap(s, at, r=0.03, col=CHROME, tilt=0): d = (0, cos(tilt), sin(tilt)); s.turn('body', 'chrome', col, at, d, [(r * 1.1, -0.01), (r * 1.1, 0.004), (r, 0.009), (r * 0.6, 0.0115), (0, 0.012)], 26, angle=40)
    def number(s, y, z, tilt=0.12, up=0.17):
        if up: s.pipe('body', 'dark', BLACK, [(0, y + up, z + up * 0.95), (0, y + up * 0.5, z + up * 0.3), (0, y - 0.02, z + 0.012)], 0.012, 8, 4, flat=4)
        s.box('body', 'dark', BLACK, (0, y, z), (0.19, 0.08, 0.004), 0.002, rx=tilt); s.platemeta = [y, z - 0.004, tilt]
    def save(s, path, lo=0):
        r = s.rake; f = ((0, s.hy, s.hz), r); st = getattr(s, 'standat', (0.1, 0.25, -0.1)); fr = {'fork': f, 'front': ((s.P.get('quad', 0), *s.fronts[1:]), 0), 'front2': ((-s.P.get('quad', 0), *s.fronts[1:]), 0), 'rear': (s.rears, 0), 'stand': (st, 0)}; n = s.finish(path, fr, lo); g = np.array(s.grip) - np.array((0, s.hy, s.hz)); gl = [float(g[0]), float(g[1] * cos(r) - g[2] * sin(r)), float(g[1] * sin(r) + g[2] * cos(r))]
        R = lambda L: [round(float(v), 4) for v in L]; return dict(**({'quad': s.P['quad']} if 'quad' in s.P else {}), head=R([s.hy, s.hz]), rake=r, axle=R([0, s.iy, s.iz]), R=[s.Rf, s.Rr], Z=[s.Fz, s.Rz], stand=R(st), grip=R(gl), hold=R(s.grip), hip=R(s.P['hip']), pegs=R(s.P['pegs']), plate=getattr(s, 'platemeta', None), tris=n[0])
