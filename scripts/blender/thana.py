"""The police station and the jail under it, made in Blender after the user's drawing. The walls, the ways and the stairs come from src/world/thana-plan.js, so what
is seen is what one bumps into. Usage: python scripts/blender/thana.py FOLDER PLAN.json NAME... | FOLDER PLAN.json look VIEW... | FOLDER PLAN.json join"""
import sys, os, math, json, pickle, random, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh, kit
from kit import TAU
from base import Yard
GREY, BLUE, BLUE2, WHITE, CREAM, DADO, DARK, STEEL, WOOD, OAK, TILE, CONC, BRICK, ASPH, PAPER, GREEN = 0xc6cfca, 0x1a3c9e, 0x0f2468, 0xe8eaea, 0xd9d6c8, 0x5d7488, 0x1b1d21, 0x8e959c, 0x6e4a2c, 0x9a7048, 0xc6c4bc, 0x9b9c98, 0xa8755a, 0x4a4c50, 0xece8da, 0x3f7a3a
class Post(Yard):
    n = 'body'
    def finish(s, *a, **k):
        """What was moved into its place after it was made is written down where it stands."""
        for q in s.obs: o = q['o']; o.data.transform(o.matrix_basis); o.matrix_basis.identity()
        return super().finish(*a, **k)
    def dice(s, o, step=1.15):
        """Cut big faces up, so that the shade in the corners has somewhere to go."""
        me = o.data; b = bmesh.new(); b.from_mesh(me)
        for ax in range(3):
            c = [v.co[ax] for v in b.verts]; lo, hi = min(c), max(c); n = int((hi - lo) / step)
            for i in range(1, n + 1):
                q = lo + (hi - lo) * i / (n + 1); p = [0, 0, 0]; p[ax] = q; d = [0, 0, 0]; d[ax] = 1; bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=p, plane_no=d, dist=1e-5)
        b.to_mesh(me); b.free(); return o
    def slab(s, mat, h, b, step=1.15, bevel=0): return s.dice(s.box(s.n, mat, h, [(b[i] + b[i + 3]) / 2 for i in range(3)], [b[i + 3] - b[i] for i in range(3)], bevel), step)
    def bx(s, mat, h, x0, y0, z0, x1, y1, z1, bevel=0.012): return s.box(s.n, mat, h, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), bevel)
def halves(b, w):
    """The two skins of a wall."""
    z = w['a'][0] == w['b'][0]; k = 0 if z else 2; m = (b[k] + b[k + 3]) / 2; A, B = list(b), list(b); A[k + 3] = m; B[k] = m; return A, B
def shell(s, P):
    H = P['H']
    for w, L, G in zip(P['WALLS'], P['pieces'], P['panes']):
        z = w['a'][0] == w['b'][0]; c = w['a'][0 if z else 1]; k = 0 if z else 2; out = w['skin'] == 'out'; first = (z and c < -5) or (not z and c < 0)
        for b in L:
            A, B = halves(b, w)
            if out:
                s.n = 'body'; s.slab('wall', GREY, A if first else B); s.n = 'inside'
                for y0, y1, h, m in ((b[1], b[4], CREAM, 'wall'),): q = list(B if first else A); q[1], q[4] = max(y0, H['f1'] - 0.05), min(y1, H['c2']); q[1] < q[4] and s.slab(m, h, q)
            elif w['skin'] == 'glass': s.n = 'inside'; s.slab('glass', 0x9fb4b8, b, 9); [s.bx('chrome', STEEL, *([b[0] - 0.02, y - 0.03, b[2], b[3] + 0.02, y + 0.03, b[5]] if z else [b[0], y - 0.03, b[2] - 0.02, b[3], y + 0.03, b[5] + 0.02])) for y in (b[1] + 0.13, b[1] + 1.1, b[4] - 0.03) if b[1] < y < b[4]]
            elif w['skin'] == 'cell': s.n = 'cellar'; s.slab('concrete', 0xa3a8a0, b)
            else: s.n = 'inside'; s.slab('wall', CREAM, b)
        for g in G:
            s.n = 'body'; s.slab('glass', 0x33434a, g, 9); u0, u1 = (g[2], g[5]) if z else (g[0], g[3]); o = -1 if first else 1; q = c + o * 0.15
            def fr(u0, u1, y0, y1, d, h, m='trim', t=0.0): a, b = sorted((q + o * t, q + o * d)); s.bx(m, h, *([a, y0, u0, b, y1, u1] if z else [u0, y0, a, u1, y1, b]), bevel=0.01)
            for (a, b, y0, y1) in ((u0 - 0.2, u1 + 0.2, g[4], g[4] + 0.2), (u0 - 0.28, u1 + 0.28, g[1] - 0.22, g[1]), (u0 - 0.2, u0, g[1], g[4]), (u1, u1 + 0.2, g[1], g[4])): fr(a, b, y0, y1, 0.13, BLUE)
            for i in range(3): u = u0 + (u1 - u0) * i / 2; fr(u - 0.035, u + 0.035, g[1], g[4], -0.1, WHITE, 'paint', -0.17)
            for y in (g[1] + 0.03, g[4] - 0.03, (g[1] + g[4]) / 2 + 0.25): fr(u0, u1, y - 0.03, y + 0.03, -0.1, WHITE, 'paint', -0.17)
            s.n = 'inside'; q = c - o * 0.15; o = -o; fr(u0 - 0.12, u1 + 0.12, g[1] - 0.06, g[1], 0.2, WHITE, 'paint')
    s.n = 'body'; X0, X1, Z0, Z1, W = H['x0'], H['x1'], H['z0'], H['z1'], H['bow']
    ring = lambda y0, y1, d, h, m='trim': [s.slab(m, h, b, 2.2) for b in ((X0 - 0.15 - d, y0, Z0 - 0.15 - d, X0 - 0.14, y1, Z1 + 0.15 + d), (X0 - 0.15, y0, Z0 - 0.15 - d, X1 + 0.15, y1, Z0 - 0.14), (X0 - 0.15, y0, Z1 + 0.14, X1 + 0.15, y1, Z1 + 0.15 + d), (X1 + 0.14, y0, Z0 - 0.15 - d, X1 + 0.15 + d, y1, -4.34), (X1 + 0.14, y0, 4.34, X1 + 0.15 + d, y1, Z1 + 0.15 + d), (W + 0.14, y0, -4.36 - d, W + 0.15 + d, y1, 4.36 + d))]
    ring(-0.6, 0.5, 0.1, BLUE); ring(4.12, 4.42, 0.12, BLUE); ring(4.5, 4.56, 0.08, WHITE); ring(7.62, 7.95, 0.2, BLUE); ring(8.02, 8.08, 0.12, WHITE); ring(8.6, 8.95, 0.16, BLUE); [s.slab('trim', BLUE, b) for b in ((X0 - 0.2, 8.8, Z0 - 0.2, X0 + 0.25, 8.95, Z1 + 0.2), (X0, 8.8, Z0 - 0.2, X1, 8.95, Z0 + 0.25), (X0, 8.8, Z1 - 0.25, X1, 8.95, Z1 + 0.2), (X1 - 0.25, 8.8, Z0, X1 + 0.2, 8.95, Z1))]
    for x, z in ((X0, Z0), (X0, Z1), (X1, Z0), (X1, Z1), (W, -4.2), (W, 4.2)): s.slab('trim', BLUE, (x - 0.32, -0.6, z - 0.32, x + 0.32, 9.05, z + 0.32)); s.bx('trim', WHITE, x - 0.36, 9.05, z - 0.36, x + 0.36, 9.13, z + 0.36)
    for e in (-1, 1): s.slab('wall', GREY, (X1, -0.6, e * 4.2 - 0.15, W, 8.8, e * 4.2 + 0.15))
    s.slab('concrete', 0x6a6e70, (X0, 7.62, Z0, X1, 7.92, Z1), 2.4); s.slab('concrete', 0x6a6e70, (X1, 7.62, -4.2, W, 7.92, 4.2))
    # what stands on the roof: a blue house over the door, two chimneys with caps, tanks and a mast
    s.slab('trim', BLUE, (-9.4, 7.9, -4, -2, 10.1, 4), 1.4); s.slab('trim', WHITE, (-9.6, 9.5, -4.2, -1.8, 9.62, 4.2), 3); s.slab('trim', BLUE2, (-9.75, 10.1, -4.35, -1.65, 10.4, 4.35), 3); s.slab('dark', DARK, (-9.2, 10.4, -3.8, -2.2, 10.45, 3.8), 3)
    for z in (-10.6, 9.8): s.slab('trim', BLUE, (-12.6, 7.9, z - 0.8, -11, 10.3, z + 0.8)); [s.bx('trim', WHITE if i % 2 else BLUE2, -12.8 - (i == 2) * 0.1, 10.3 + i * 0.14, z - 1 - (i == 2) * 0.1, -10.8 + (i == 2) * 0.1, 10.44 + i * 0.14, z + 1 + (i == 2) * 0.1) for i in range(3)]; [s.bx('dark', DARK, -12.64, 8.6 + i * 0.3, z - 0.5, -10.96, 8.75 + i * 0.3, z + 0.5) for i in range(4)]
    s.turn('body', 'paint', 0x2f3338, (-5, 7.9, -9.6), (0, 1, 0), [(0.9, 0), (0.95, 0.1), (0.95, 1.5), (0.5, 1.75), (0.001, 1.8)], 24); s.r(STEEL, (-4, 10.4, 2.6), (-4, 14.4, 2.6), 0.04, 'chrome'); [s.r(STEEL, (-4.6 + i * 0.1, 12.2 + i * 0.5, 2.6), (-3.4 - i * 0.1, 12.2 + i * 0.5, 2.6), 0.015, 'chrome', 5) for i in range(4)]; [s.box('body', 'paint', WHITE, (-7, 8.35, z), (1.2, 0.8, 0.9), 0.04) or s.turn('body', 'dark', DARK, (-6.4, 8.35, z), (1, 0, 0), [(0.32, 0), (0.32, 0.02), (0.001, 0.03)], 18) for z in (7.4, 9)]
    # the door: its canopy, steps, rails, lamps, badge boards
    S = P['STEPS']; s.slab('stone', 0xb8b6ae, (W, 0, -S['half'], S['x'], H['f1'] - 0.0, S['half']))
    for i in range(S['n'] - 1): x = S['x'] + i * S['run']; s.bx('stone', 0xc2c0b8, x - 0.02, -0.4, -S['half'], x + S['run'], H['f1'] - (i + 1) * H['f1'] / S['n'], S['half'], 0.015)
    for e in (-1, 1):
        z = e * (S['half'] + 0.16); s.slab('trim', BLUE, (W, -0.4, z - 0.16, S['x'] + 0.15, H['f1'] + 0.35, z + 0.16)); s.bx('trim', BLUE, S['x'] + 1.1, -0.4, z - 0.16, S['x'] + 1.5, 0.75, z + 0.16); s.pipe('body', 'chrome', STEEL, [(W + 0.2, H['f1'] + 1.15, z), (S['x'], H['f1'] + 1.15, z), (S['x'] + 1.4, 1.1, z)], 0.03, 8, 1); [s.r(STEEL, (x, 0.2, z), (x, y, z), 0.022, 'chrome') for x, y in ((W + 0.5, 2.05), (S['x'], 2.05), (S['x'] + 1.3, 1.16))]
        s.box('body', 'lamp', 0xcfe0ff, (W + 0.32, 3.3, e * 1.75), (0.18, 0.42, 0.18), 0.03); s.box('body', 'dark', DARK, (W + 0.3, 3.56, e * 1.75), (0.26, 0.08, 0.26), 0.02); s.slab('trim', BLUE, (W + 0.14, 0.9, e * 1.42 - 0.12, W + 0.3, 3.75, e * 1.42 + 0.12))
    s.slab('trim', BLUE, (W, 3.75, -2.7, -0.4, 4.0, 2.7)); s.slab('trim', WHITE, (W, 3.68, -2.6, -0.5, 3.75, 2.6)); [s.r(STEEL, (-0.55, 3.8, e * 2.4), (W + 0.1, 5.1, e * 2.4), 0.025, 'chrome') for e in (-1, 1)]
    for e in (-1, 1): s.box('body', 'chrome', STEEL, (W - 0.1, 2.2, e * 1.28), (0.08, 2.6, 0.06), 0.01); s.box('body', 'glass', 0x33434a, (W - 0.75, 2.2, e * 1.24), (1.2, 2.5, 0.03), 0.0); s.r(STEEL, (W - 1.2, 1.7, e * 1.18), (W - 1.2, 2.5, e * 1.18), 0.02, 'chrome')
    # the tall sign at the corner of the street
    s.bx('dark', DARK, -13.55, 0, 12.55, -13.05, 9.6, 13.95); s.bx('sign', WHITE, -13.62, 2.9, 12.68, -12.98, 8.5, 13.82); [s.bx('dark', DARK, -13.7, y, 12.4, -12.9, y + 0.85, 14.1) for y in (2.0, 8.55)]; s.bx('dark', DARK, -13.4, 0, 12.9, -13.2, 2.1, 13.6)
def yard(s, P):
    s.n = 'body'; H, Y = P['H'], P['YARD']; X, Z0, Z1 = Y['x1'], Y['z0'], Y['z1']; g0, g1 = Y['gate']; b = Y['box']; rnd = random.Random(3)
    s.slab('asphalt', ASPH, (3.4, -0.3, Z0, X, 0.035, Z1 + 0.6), 2); s.slab('brick', BRICK, (H['x1'], -0.3, Z0, 3.4, 0.06, Z1), 1.6); s.slab('asphalt', ASPH, (g0 - 0.2, 0, 8.6, 3.5, 0.066, Z1 + 0.6), 2); s.slab('brick', 0x9c8a78, (H['x0'] - 0.6, -0.3, Z1 - 0.9, g0 - 0.2, 0.05, 14), 2); s.slab('brick', 0x9c8a78, (g1 + 0.3, -0.3, Z1 + 0.1, X + 0.3, 0.05, 14), 2); s.slab('concrete', CONC, (H['x0'] - 0.7, -0.4, H['z0'] - 0.8, H['x0'], 0.04, Z1), 2.4); s.slab('concrete', CONC, (H['x0'] - 0.7, -0.4, H['z0'] - 0.8, H['x1'], 0.04, H['z0']), 2.4)
    for i in range(5): s.slab('paint', WHITE, (g0 + 0.25 + i * 0.86, 0.03, 12.2, g0 + 0.7 + i * 0.86, 0.072, 13.9), 9)
    def wall(x0, z0, x1, z1):
        a = x1 - x0 > z1 - z0; L = max(x1 - x0, z1 - z0); s.slab('trim', BLUE, (x0, -0.4, z0, x1, 1.0, z1), 1.5); s.slab('trim', BLUE2, (x0 - 0.06, 1.0, z0 - 0.06, x1 + 0.06, 1.15, z1 + 0.06), 3); s.slab('trim', WHITE, (x0 - 0.015, 0.78, z0 - 0.015, x1 + 0.015, 0.84, z1 + 0.015), 6); s.slab('concrete', CONC, (x0 - 0.05, -0.4, z0 - 0.05, x1 + 0.05, 0.16, z1 + 0.05), 3)
        for k in range(int(L // 6) + 1):
            c = (k + 0.5) * L / (int(L // 6) + 1)
            for i in range(8): u = c - 0.75 + i * 0.19; s.bx('paint', 0xe8b81c if i % 2 else DARK, *((x0 + u, 0.4, z0 - 0.02, x0 + u + 0.19, 0.66, z1 + 0.02) if a else (x0 - 0.02, 0.4, z0 + u, x1 + 0.02, 0.66, z0 + u + 0.19)), bevel=0)
    wall(-1.4, 13.3, 1.4, 13.5); wall(7.1, 13.3, 13.7, 13.5); wall(13.9, 0.3, 14.1, 13.1); wall(13.9, -13.3, 14.1, -0.3); wall(-1.4, -13.7, 13.7, -13.5)
    for x, z in P['PILLAR']: s.slab('trim', BLUE, (x - 0.33, -0.4, z - 0.33, x + 0.33, 2.1, z + 0.33)); s.bx('trim', WHITE, x - 0.37, 1.7, z - 0.37, x + 0.37, 1.78, z + 0.37); s.bx('trim', BLUE2, x - 0.42, 2.1, z - 0.42, x + 0.42, 2.3, z + 0.42)
    # the guard's box
    s.slab('wall', GREY, (b['x0'], -0.3, b['z0'], b['x1'], 2.7, b['z1'])); s.slab('trim', BLUE, (b['x0'] - 0.15, 2.7, b['z0'] - 0.15, b['x1'] + 0.15, 2.95, b['z1'] + 0.15)); s.slab('trim', BLUE, (b['x0'] - 0.05, -0.3, b['z0'] - 0.05, b['x1'] + 0.05, 0.4, b['z1'] + 0.05)); m = (b['z0'] + b['z1']) / 2; s.bx('visor', DARK, b['x0'] - 0.03, 1.1, m - 0.95, b['x0'] + 0.02, 2.2, m + 0.95); s.bx('trim', BLUE, b['x0'] - 0.16, 1.0, m - 1.05, b['x0'], 1.1, m + 1.05); s.bx('visor', DARK, b['x0'] + 0.5, 1.1, b['z1'] - 0.02, b['x1'] - 0.5, 2.2, b['z1'] + 0.03); s.bx('paint', BLUE, b['x0'] + 0.7, 0.06, b['z0'] - 0.04, b['x0'] + 1.6, 2.1, b['z0'] + 0.02); s.box('body', 'lamp', 0xcfe0ff, (b['x0'] - 0.1, 2.5, m), (0.12, 0.14, 0.4), 0.02)
    s.bx('dark', DARK, g1 - 0.1, 0, 12.75, g1 + 0.2, 1.05, 13.1); s.bx('dark', DARK, g0 + 0.02, 0, 12.85, g0 + 0.12, 0.92, 13.0)
    # places for the cars, and their signs
    for q in Y['slots']: s.slab('paint', WHITE, (8.9, 0.03, q['z'] - 1.5, 13.7, 0.05, q['z'] - 1.42), 9)
    s.slab('paint', WHITE, (8.9, 0.03, Y['slots'][-1]['z'] + 1.4, 13.7, 0.05, Y['slots'][-1]['z'] + 1.48), 9)
    for z in (-8.5, -2.7, 3.1): s.r(STEEL, (13.6, 0, z), (13.6, 2.5, z), 0.035, 'chrome'); s.bx('paint', 0x1f5fd0, 13.52, 1.95, z - 0.27, 13.56, 2.5, z + 0.27)
    for x, z, yaw in ((1.2, -9, 0), (13, 7.4, 0), (-2.7, 14.4, 1)): s.r(0x3a3e44, (x, 0, z), (x, 4.9, z), 0.06, 'paint'); s.pipe('body', 'paint', 0x3a3e44, [(x, 4.8, z), (x + (0 if yaw else -0.5), 5.0, z + (0 if yaw == 0 else 0.4)), (x + (0 if yaw else -1.0), 4.95, z + (0 if yaw == 0 else 0.8))], 0.04, 8, 4); s.box('body', 'lamp', 0xfff2d8, (x + (0 if yaw else -1.0), 4.88, z + (0 if yaw == 0 else 0.8)), (0.5 if not yaw else 0.2, 0.06, 0.2 if not yaw else 0.5), 0.02)
    def bench(x, z, yaw):
        c, q = math.cos(yaw), math.sin(yaw); at = lambda a, y, d: (x + a * c + d * q, y, z - a * q + d * c)
        for i in range(4): s.r(OAK, at(-0.8, 0.46, -0.18 + i * 0.12), at(0.8, 0.46, -0.18 + i * 0.12), 0.045, 'wood', 6)
        for i in range(3): s.r(OAK, at(-0.8, 0.62 + i * 0.14, -0.28 - i * 0.04), at(0.8, 0.62 + i * 0.14, -0.28 - i * 0.04), 0.045, 'wood', 6)
        for e in (-0.6, 0.6): s.pipe('body', 'dark', DARK, [at(e, 0, 0.18), at(e, 0.42, 0.16), at(e, 0.42, -0.24), at(e, 0.98, -0.4)], 0.028, 6, 2); s.r(DARK, at(e, 0.42, -0.2), at(e, 0, -0.3), 0.028, 'dark', 6)
    [bench(*q) for q in ((-1.55, -6.5, math.pi / 2), (-1.55, -9.6, math.pi / 2), (-1.55, 7, math.pi / 2), (0.6, -12.9, 0), (3.2, -12.9, 0), (-11, 13.05, 0), (-8.4, 13.05, 0), (-5.6, 13.05, 0))]
    for x, z in ((-1.6, -11.6), (-1.6, 4.4), (-1.6, 10.2), (6, -12.6), (12.9, 9.6)): s.slab('trim', BLUE, (x - 0.55, 0, z - 0.55, x + 0.55, 0.5, z + 0.55)); s.bx('trim', WHITE, x - 0.6, 0.5, z - 0.6, x + 0.6, 0.57, z + 0.6); s.bx('dark', 0x3a2a1c, x - 0.48, 0.5, z - 0.48, x + 0.48, 0.585, z + 0.48, 0); [s.box('body', 'paint', rnd.choice((GREEN, 0x4d8a3e, 0x35692f)), (x + rnd.uniform(-0.35, 0.35), 0.68 + rnd.uniform(0, 0.16), z + rnd.uniform(-0.35, 0.35)), (0.34, 0.3, 0.34), 0.13, rnd.uniform(0, 1), seg=2) for _ in range(9)]
    for x, z in ((1.0, 5), (-1.5, -4.95)): s.turn('body', 'paint', BLUE, (x, 0, z), (0, 1, 0), [(0.24, 0), (0.28, 0.05), (0.3, 0.8), (0.33, 0.84), (0.3, 0.9), (0.1, 1.0), (0.001, 1.01)], 20)
    for x, z in ((7.2, 9.4), (7.9, 9.5), (8.6, 9.3)): s.turn('body', 'paint', 0xe0561c, (x, 0.03, z), (0, 1, 0), [(0.2, 0), (0.2, 0.03), (0.14, 0.05), (0.03, 0.68), (0.001, 0.69)], 16); s.turn('body', 'paint', WHITE, (x, 0.33, z), (0, 1, 0), [(0.098, 0), (0.07, 0.16)], 16, cap=False)
def desk(s, x, y, z, yaw, w=1.6, d=0.8, pc=True, h=OAK):
    c, q = math.cos(yaw), math.sin(yaw)
    def bx(m, hx, a, b, e, A, B, E, r=0.008): o = s.box(s.n, m, hx, (0, 0, 0), (A - a, B - b, E - e), r); u, v, t = (a + A) / 2, (b + B) / 2, (e + E) / 2; o.location = kit.W((x + u * c + t * q, y + v, z - u * q + t * c)); o.rotation_euler = (0, 0, yaw)
    bx('wood', h, -w / 2, 0.72, -d / 2, w / 2, 0.76, d / 2, 0.012); [bx('paint', 0x5a6168, e * (w / 2 - 0.06) - 0.03, 0, -d / 2 + 0.05, e * (w / 2 - 0.06) + 0.03, 0.72, d / 2 - 0.05) for e in (-1, 1)]; bx('paint', 0x6a7178, w / 2 - 0.5, 0.12, -d / 2 + 0.06, w / 2 - 0.1, 0.7, d / 2 - 0.1); [bx('chrome', STEEL, w / 2 - 0.38, 0.3 + i * 0.19, -d / 2 + 0.04, w / 2 - 0.22, 0.32 + i * 0.19, -d / 2 + 0.06, 0.003) for i in range(3)]; bx('paint', 0x5a6168, -w / 2 + 0.08, 0.25, d / 2 - 0.12, w / 2 - 0.08, 0.7, d / 2 - 0.1)
    if pc: bx('dark', DARK, -0.27, 0.86, 0.12, 0.27, 1.2, 0.15, 0.01); bx('screen', 0x2f6fae, -0.25, 0.885, 0.112, 0.25, 1.18, 0.119, 0); bx('dark', DARK, -0.03, 0.76, 0.13, 0.03, 0.9, 0.17); bx('dark', DARK, -0.12, 0.76, 0.06, 0.12, 0.775, 0.22); bx('dark', DARK, -0.22, 0.76, -0.2, 0.22, 0.78, -0.05)
    bx('paint', PAPER, w / 2 - 0.42, 0.76, -0.22, w / 2 - 0.2, 0.79, 0.08, 0.002); bx('paint', 0xb03a2a, -w / 2 + 0.12, 0.76, -0.1, -w / 2 + 0.34, 0.8, 0.2, 0.004); bx('dark', DARK, -w / 2 + 0.14, 0.76, -0.3, -w / 2 + 0.32, 0.82, -0.16, 0.01)
    return bx
def chair(s, x, y, z, yaw, h=0x24324c, spin=True):
    c, q = math.cos(yaw), math.sin(yaw); at = lambda a, b, e: (x + a * c + e * q, y + b, z - a * q + e * c)
    def bx(m, hx, C, D, r, rx=0): o = s.box(s.n, m, hx, (0, 0, 0), D, r, rx, seg=2); o.location = kit.W(at(*C)); o.rotation_euler = (0, 0, yaw)
    bx('leather', h, (0, 0.46, 0), (0.48, 0.08, 0.46), 0.03); bx('leather', h, (0, 0.82, -0.23), (0.44, 0.5, 0.06), 0.03, -0.14)
    if spin: s.r(DARK, at(0, 0.1, 0), at(0, 0.44, 0), 0.03, 'dark', 8); [s.r(DARK, at(0, 0.1, 0), at(math.cos(a) * 0.27, 0.05, math.sin(a) * 0.27), 0.022, 'dark', 5) for a in (TAU * i / 5 for i in range(5))]; [s.pipe(s.n, 'dark', DARK, [at(e * 0.26, 0.5, -0.12), at(e * 0.28, 0.68, -0.08), at(e * 0.28, 0.68, 0.14)], 0.02, 6, 2) for e in (-1, 1)]
    else: [s.r(STEEL, at(a, 0, b), at(a * 0.95, 0.44, b * 0.95), 0.016, 'chrome', 6) for a in (-0.21, 0.21) for b in (-0.2, 0.2)]; [s.r(STEEL, at(a, 0.44, -0.2), at(a, 1.0, -0.27), 0.014, 'chrome', 6) for a in (-0.2, 0.2)]
def tubes(s, L, y): [s.bx('paint', WHITE, x - 0.65, y - 0.06, z - 0.09, x + 0.65, y, z + 0.09) or s.bx('tube', 0xf4f8ff, x - 0.62, y - 0.095, z - 0.035, x + 0.62, y - 0.055, z + 0.035) for x, z in L]
def fan(s, x, y, z): s.r(WHITE, (x, y, z), (x, y - 0.35, z), 0.015, 'paint'); s.turn(s.n, 'paint', WHITE, (x, y - 0.5, z), (0, 1, 0), [(0.02, 0), (0.12, 0.03), (0.13, 0.1), (0.03, 0.16)], 16); [s.r(0xd8d8d0, (x + math.cos(a) * 0.12, y - 0.44, z + math.sin(a) * 0.12), (x + math.cos(a) * 0.68, y - 0.44, z + math.sin(a) * 0.68), 0.05, 'paint', 6) for a in (0.4, 2.5, 4.6)]
def shelf(s, x0, y, z0, x1, z1, h, rows, rnd, tones=(0x8a6a3a, 0x4a6a8a, 0x9a3a2a, 0x3a6a4a, 0xb8a888), m='chrome'):
    """An open rack with files or boxes. Along whichever side is longer."""
    a = x1 - x0 > z1 - z0; [s.bx(m, STEEL, x0, y + i * h / rows, z0, x1, y + i * h / rows + 0.03, z1, 0.004) for i in range(rows + 1)]; [s.bx(m, STEEL, *((x, y, z0, x + 0.04, y + h + 0.03, z1) if a else (x0, y, x, x1, y + h + 0.03, x + 0.04)), bevel=0.004) for x in ((x0, x1 - 0.04, (x0 + x1) / 2) if a else (z0, z1 - 0.04, (z0 + z1) / 2))]
    for i in range(rows):
        u = (x0 if a else z0) + 0.08
        while u < (x1 if a else z1) - 0.4: w = rnd.uniform(0.18, 0.42); t = h / rows * rnd.uniform(0.5, 0.82); yy = y + i * h / rows + 0.03; s.bx('leather', rnd.choice(tones), *((u, yy, z0 + 0.06, u + w, yy + t, z1 - 0.06) if a else (x0 + 0.06, yy, u, x1 - 0.06, yy + t, u + w)), bevel=0.01); u += w + rnd.uniform(0.01, 0.14)
def rooms(s, P):
    s.n = 'inside'; H = P['H']; f, g = H['f1'], H['f2']; O, S, rnd = P['HOLE'], P['STAIR'], random.Random(8); X0, X1, Z0, Z1, W = H['x0'] + 0.15, H['x1'] - 0.15, H['z0'] + 0.15, H['z1'] - 0.15, H['bow']
    for y0, y1, h in ((H['cb'], f, TILE), (H['c1'], g, 0xb8b4a6)):
        for b in ((X0, y0, Z0, X1 + 0.15, y1, O['z0']), (X0, y0, O['z1'], X1 + 0.15, y1, Z1), (O['x1'], y0, O['z0'], X1 + 0.15, y1, O['z1']), (X1 + 0.15, y0, -4.1, W, y1, 4.1)): s.slab('tile', h, (b[0], y1 - 0.04, b[2], b[3], y1, b[5])); s.slab('wall', WHITE, (b[0], y0 + (0.08 if y0 < 1 else 0), b[2], b[3], y1 - 0.05, b[5]))
    s.slab('wall', WHITE, (X0, H['c2'], Z0, X1, H['c2'] + 0.05, Z1)); s.slab('wall', WHITE, (X1, H['c2'], -4.1, W, H['c2'] + 0.05, 4.1))
    rise = (g - f) / S['n']
    for i in range(S['n']): y = f + (i + 1) * rise; z = S['z'] - i * S['run']; s.bx('stone', 0xc2c0b8, S['x0'], y - 0.05, z - S['run'] - 0.02, S['x1'], y, z, 0.01); s.bx('plaster', 0xb0aea6, S['x0'], y - 0.3, z - S['run'], S['x1'], y - 0.05, z, 0)
    def rail(x0, y0, z0, x1, y1, z1, n): s.pipe('inside', 'wood', WOOD, [(x0, y0 + 0.98, z0), (x1, y1 + 0.98, z1)], 0.032, 8, 1); s.r(STEEL, (x0, y0 + 0.5, z0), (x1, y1 + 0.5, z1), 0.014, 'chrome', 6); [s.r(STEEL, (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, z0 + (z1 - z0) * i / n), (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + 0.98, z0 + (z1 - z0) * i / n), 0.016, 'chrome', 6) for i in range(n + 1)]
    rail(-11.95, f, 2.7, -11.95, g, -3.0, 9); rail(-11.9, g, O['z0'] + 0.1, -11.9, g, O['z1'], 9); rail(O['x0'] + 0.1, g, O['z1'] + 0.04, -11.95, g, O['z1'] + 0.04, 3); rail(-11.88, f, -3, -11.88, f, 2.75, 8)
    # a darker band along the foot of every wall
    for z, e in ((-4.1, 1), (4.1, -1), (-4.3, -1), (4.3, 1)):
        for a, b in ((X0, -5.5), (-4.1, X1)):
            for y in (f, g): s.slab('trim', DADO, (a, y, min(z, z + e * 0.02), b, y + 1.0, max(z, z + e * 0.02)), 1.6); s.slab('wood', WOOD, (a, y + 1.0, min(z, z + e * 0.035), b, y + 1.05, max(z, z + e * 0.035)), 4)
    for z in (-4.2, 4.2):
        for y in (f, g): [s.bx('wood', WOOD, -4.8 + e * 0.75 - 0.06, y, z - 0.14, -4.8 + e * 0.75 + 0.06, y + 2.36, z + 0.14) for e in (-1, 1)]; s.bx('wood', WOOD, -5.6, y + 2.3, z - 0.14, -4.0, y + 2.42, z + 0.14); q = -1 if z > 0 else 1; s.bx('wood', OAK, -5.52, y + 0.02, z - q * 0.1 - (1.3 if q > 0 else 0), -5.46, y + 2.28, z - q * 0.1 + (0 if q > 0 else 1.3)); s.r(STEEL, (-5.42, y + 1.05, z - q * 1.2), (-5.42, y + 1.05, z - q * 1.32), 0.02, 'chrome')
    # the lobby: the long desk, those who wait, the board with faces and papers, the map
    s.slab('wood', WOOD, (-9.3, f, -1.85, -8.7, f + 1.02, 1.85)); s.slab('wood', WOOD, (-9.3, f, 1.95, -7.7, f + 1.02, 2.55)); s.bx('stone', 0x30343a, -9.45, f + 1.02, -1.95, -8.55, f + 1.09, 2.6); s.bx('stone', 0x30343a, -9.45, f + 1.02, 1.85, -7.55, f + 1.09, 2.65); s.slab('trim', BLUE, (-8.7, f + 0.12, -1.8, -8.66, f + 0.85, 1.85)); [s.bx('dark', DARK, -9.3, f + 1.12, z - 0.24, -9.27, f + 1.44, z + 0.24) or s.bx('screen', 0x2f6fae, -9.31, f + 1.14, z - 0.22, -9.3, f + 1.42, z + 0.22, 0) or s.bx('dark', DARK, -9.32, f + 1.08, z - 0.03, -9.24, f + 1.2, z + 0.03) for z in (-0.9, 0.8)]; s.box('inside', 'gold', 0xc89a3a, (-8.75, f + 1.12, 0), (0.1, 0.07, 0.1), 0.03); chair(s, -10.1, f, -0.9, math.pi / 2); chair(s, -10.1, f, 0.8, math.pi / 2)
    for x, z, yaw, n in ((-2.8, -2.85, -math.pi / 2, 4), (-7, -3.75, 0, 4), (-7, 3.75, math.pi, 4)):
        c, q = math.cos(yaw), math.sin(yaw)
        for i in range(n): u = (i - (n - 1) / 2) * 0.58; chair(s, x + u * c, f, z - u * q, yaw, 0x2a4a9a, False)
    def board(x, y, z, w, h, yaw, back=0x9a7448, papers=0):
        c, q = math.cos(yaw), math.sin(yaw); T = lambda a, b, e: (x + a * c + e * q, y + b, z - a * q + e * c)
        def bx(m, hx, C, D, r=0.004): o = s.box('inside', m, hx, (0, 0, 0), D, r); o.location = kit.W(T(*C)); o.rotation_euler = (0, 0, yaw)
        bx('leather', back, (0, 0, 0.02), (w, h, 0.03)); [bx('wood', WOOD, C, D) for C, D in (((0, h / 2, 0.03), (w + 0.1, 0.05, 0.05)), ((0, -h / 2, 0.03), (w + 0.1, 0.05, 0.05)), ((w / 2, 0, 0.03), (0.05, h, 0.05)), ((-w / 2, 0, 0.03), (0.05, h, 0.05)))]
        for i in range(papers): a, b = rnd.uniform(-w / 2 + 0.18, w / 2 - 0.18), rnd.uniform(-h / 2 + 0.2, h / 2 - 0.2); bx('paint', rnd.choice((PAPER, PAPER, 0xf0d878, 0xb8d0e0, 0xe0b0a0)), (a, b, 0.04 + i * 0.0012), (0.2, 0.27, 0.002), 0); i % 2 or bx('paint', rnd.choice((0x4a3a30, 0x5a6a78, 0x2c2c30)), (a, b + 0.04, 0.042 + i * 0.0012), (0.12, 0.13, 0.002), 0); bx('paint', 0xc02a1c, (a, b + 0.115, 0.046 + i * 0.0012), (0.018, 0.018, 0.01), 0.004)
        return bx
    board(-9.6, f + 1.95, 4.09, 3.4, 1.25, math.pi, papers=26); m = board(-9.4, f + 1.95, -4.09, 2.6, 1.4, 0, 0xcfe0d0); [m('paint', h, (a, b, 0.037), D, 0) for h, a, b, D in ((0x8ab0d0, -0.9, 0, (0.7, 1.3, 0.002)), (0xe8d890, 0.1, 0.1, (0.06, 1.1, 0.003)), (0xe8d890, 0.2, -0.1, (1.8, 0.05, 0.003)), (0x90b880, 0.7, 0.35, (0.5, 0.4, 0.003)), (0xc02a1c, 0.35, 0.1, (0.05, 0.05, 0.006)), (0xc02a1c, -0.3, -0.3, (0.05, 0.05, 0.006)), (0xc02a1c, 0.8, -0.35, (0.05, 0.05, 0.006)))]
    fan(s, -6.2, H['c1'], 0); fan(s, -6, H['c1'], -8.6); fan(s, -8, H['c1'], 8.2); fan(s, -8.6, H['c2'], -9)
    # the officers' room and the inspector's cabin
    for x, z in ((-6.9, -6.3), (-6.9, -9.7), (-4, -11.6), (-11.2, -6.3)): desk(s, x, f, z, 0); chair(s, x, f, z - 0.85, 0); chair(s, x - 0.3, f, z + 0.85, math.pi, 0x3a3a3e, False)
    desk(s, -11.6, f, -11.2, 0, 2.0, 0.8, True, WOOD); chair(s, -11.6, f, -12.15, 0, 0x3a1c14); [chair(s, -11.6 + e * 0.5, f, -10.1, math.pi, 0x3a3a3e, False) for e in (-1, 1)]; s.bx('paint', 0x4a5a6a, -13.62, f, -8.6, -13.2, f + 1.9, -4.5); [s.bx('paint', 0x5c6e80, -13.2, f + 0.08, -8.56 + i * 0.585, -13.17, f + 1.84, -8.02 + i * 0.585) or s.bx('chrome', STEEL, -13.17, f + 1.0, -8.1 + i * 0.585, -13.14, f + 1.14, -8.06 + i * 0.585) for i in range(7)]; shelf(s, -3.15, f, -9.4, -2.62, -7.8, 1.36, 4, rnd); board(-6, f + 1.95, -12.98, 2.4, 1.1, 0, papers=16)
    s.turn('inside', 'paint', WHITE, (-3, f, -5.2), (0, 1, 0), [(0.17, 0), (0.17, 0.95), (0.12, 1.0)], 18); s.turn('inside', 'glass', 0x9ac0d8, (-3, f + 1.0, -5.2), (0, 1, 0), [(0.08, 0), (0.15, 0.08), (0.15, 0.36), (0.001, 0.4)], 18)
    # questions: a bare table under one lamp; and the files
    bx = desk(s, -11.4, f, 8, math.pi / 2, 1.2, 2.0, False, 0x8a8f94); chair(s, -12.7, f, 8, math.pi / 2, 0x3a3a3e, False); [chair(s, -10.0, f, 8 + e * 0.45, -math.pi / 2, 0x3a3a3e, False) for e in (-1, 1)]; s.r(DARK, (-11.4, H['c1'], 8), (-11.4, f + 2.0, 8), 0.01, 'dark', 5); s.turn('inside', 'dark', DARK, (-11.4, f + 1.8, 8), (0, 1, 0), [(0.3, 0), (0.29, 0.03), (0.08, 0.2), (0.02, 0.24)], 20); s.turn('inside', 'tube', 0xfff0d0, (-11.4, f + 1.8, 8), (0, 1, 0), [(0.07, 0), (0.09, 0.05), (0.03, 0.14)], 12)
    shelf(s, -9.4, f, 11.65, -2.8, 12.15, 2.1, 5, rnd); shelf(s, -3.15, f, 5.6, -2.62, 8.6, 1.88, 4, rnd); desk(s, -6.6, f, 7.7, 0, 2.2, 1.2); chair(s, -6.6, f, 6.6, 0); s.slab('visor', 0x101418, (-9.3, f + 1.0, 4.31, -6.9, f + 2.2, 4.34), 9)
    # upstairs: the room where they are told what to do, the store of arms and proofs, the radio desk
    for r in range(3):
        for x in (-11, -7.6): [chair(s, x + (i - 1.5) * 0.6, g, -10.35 + r * 1.5, math.pi, 0x2a4a9a, False) for i in range(4)]
    s.slab('wood', OAK, (-6.15, g, -12.55, -5.45, g + 1.1, -12.15)); s.box('inside', 'wood', WOOD, (-5.8, g + 1.14, -12.35), (0.8, 0.05, 0.5), 0.01, -0.25); w = board(-9.6, g + 1.75, -12.98, 3.4, 1.5, 0, 0xeef0f0); [w('paint', h, (a, b, 0.037), D, 0) for h, a, b, D in ((0x1f4fb0, -0.9, 0.5, (1.1, 0.04, 0.002)), (0x1f4fb0, -0.8, 0.35, (1.3, 0.03, 0.002)), (0xb02a1c, 0.7, 0.2, (0.8, 0.03, 0.002)), (0xb02a1c, 0.7, -0.1, (0.03, 0.6, 0.002)), (0x222428, -0.7, -0.2, (1.5, 0.03, 0.002)), (0x222428, -0.9, -0.35, (1.1, 0.03, 0.002)))]
    for i in range(9): z = 5.2 + i * 0.74; s.bx('paint', 0x3a4048, -13.6, g, z - 0.03, -13.05, g + 2.1, z + 0.03, 0.004); i < 9 and [s.r(0x2a2c30, (-13.3, g + y, z + 0.2), (-13.25, g + y + 0.95, z + 0.2), 0.022, 'dark', 6) or s.bx('wood', 0x5a3a22, -13.36, g + y - 0.05, z + 0.15, -13.24, g + y + 0.3, z + 0.25) for y in (0.1, 1.12)]
    s.bx('paint', 0x3a4048, -13.62, g, 5, -13.56, g + 2.1, 11.9); [s.bx('paint', 0x3a4048, -13.6, g + y, 5, -13.0, g + y + 0.04, 11.9) for y in (0.03, 1.05, 2.08)]; shelf(s, -9.6, g, 11.55, -3, 12.15, 1.98, 4, rnd, (0xb89868, 0xa88858, 0xc0a478, 0x8a9098)); s.slab('paint', 0x4a5a6a, (-9.75, g, 7.25, -6.65, g + 0.86, 8.35)); s.bx('stone', 0x30343a, -9.85, g + 0.86, 7.15, -6.55, g + 0.92, 8.45); [s.bx('leather', h, x, g + 0.92, z, x + w, g + 0.92 + t, z + d, 0.01) for h, x, z, w, t, d in ((0x3a4a30, -9.5, 7.5, 0.5, 0.2, 0.4), (0xb89868, -8.6, 7.4, 0.4, 0.3, 0.5), (0x24262a, -7.8, 7.7, 0.6, 0.06, 0.25), (0xc8d0d4, -7.2, 7.3, 0.3, 0.02, 0.4))]
    [s.r(STEEL, (-10.4 + i * 0.13, g, 6.4), (-10.4 + i * 0.13, H['c2'], 6.4), 0.012, 'chrome', 5) for i in range(58) if not 29 < i < 40]; [s.r(STEEL, (a, g + y, 6.4), (b, g + y, 6.4), 0.022, 'chrome', 6) for y in (0.05, 1.1, 3.1) for a, b in ((-10.4, -6.6), (-5.2, -2.6))]; s.r(STEEL, (-10.4, g, 6.4), (-10.4, H['c2'], 6.4), 0.04, 'chrome'); s.r(STEEL, (-10.4, g + 3.1, 6.4), (-13.6, g + 3.1, 6.4), 0.022, 'chrome'); [s.r(STEEL, (-10.4 - i * 0.13, g, 6.4), (-10.4 - i * 0.13, H['c2'], 6.4), 0.012, 'chrome', 5) for i in range(25)]
    desk(s, -7.8, g, -0.5, 0, 2.8, 1.3); chair(s, -7.8, g, -1.6, 0); s.bx('dark', DARK, -9, g + 0.77, -0.5, -8.3, g + 1.15, -0.1); [s.bx('lamp', h, -8.9 + i * 0.12, g + 0.98, -0.515, -8.84 + i * 0.12, g + 1.04, -0.5, 0) for i, h in enumerate((0x40ff60, 0xff4030, 0xffc040, 0x40ff60))]; s.box('inside', 'leather', 0x24324c, (-2.65, g + 0.24, -2), (0.8, 0.42, 2.6), 0.08); s.box('inside', 'leather', 0x24324c, (-2.33, g + 0.6, -2), (0.22, 0.6, 2.6), 0.08)
    tubes(s, [(x, z) for x, y, z in P['LAMPS'] if y == 1], H['c1']); tubes(s, [(x, z) for x, y, z in P['LAMPS'] if y == 2], H['c2'])
def cellar(s, P):
    s.n = 'cellar'; H = P['H']; B, T = H['b'], H['cb']; D, C, Q = P['DOWN'], P['CELLS'], P['PASS']; X0, X1, Z0, Z1 = H['x0'] + 0.15, H['x1'] - 0.15, H['z0'] + 0.15, H['z1'] - 0.15; W2, W3, rnd = 0x8f968e, 0x5c6660, random.Random(5)
    s.slab('concrete', 0x767a78, (X0, B - 0.1, Z0, X1, B, Z1)); s.slab('concrete', 0xb4b8b0, (-11.95, T, Z0, X1, T + 0.05, Z1)); s.slab('concrete', 0xb4b8b0, (X0, T, Z0, -11.95, T + 0.05, -3.05)); s.slab('concrete', 0xb4b8b0, (X0, T, 2.8, -11.95, T + 0.05, Z1))
    for b in ((X0 - 0.1, B, Z0, X0, H['f1'], Z1), (X1, B, Z0, X1 + 0.1, T, Z1), (X0, B, Z0 - 0.1, X1, T, Z0), (X0, B, Z1, X1, T, Z1 + 0.1)): s.slab('brick', 0xa59a8e, b)
    for z, e in ((-4.07, 1), (4.07, -1)): s.slab('trim', 0x3f5a50, (X0, B, min(z, z + e * 0.02), -9.35, B + 1.1, max(z, z + e * 0.02)), 1.6); s.slab('trim', 0x3f5a50, (-7.05, B, min(z, z + e * 0.02), X1, B + 1.1, max(z, z + e * 0.02)), 1.6); [s.bx('paint', 0xe0b01c if i % 2 else DARK, -9.3 + i * 0.22, B + 2.7, z - 0.02, -9.08 + i * 0.22, B + 2.9, z + 0.02, 0) for i in range(10)]
    rise = (H['f1'] - B) / D['n']
    for i in range(D['n']): y = H['f1'] - (i + 1) * rise; z = D['z'] + i * D['run']; s.bx('concrete', 0x9a9c96, D['x0'], y - 0.35, z, D['x1'], y, z + D['run'], 0.01) if i < D['n'] - 1 else None; s.bx('paint', 0xe0b01c, D['x0'], y - 0.001, z + 0.0, D['x1'], y + 0.004, z + 0.04, 0) if i < D['n'] - 1 else None
    s.pipe('cellar', 'paint', 0x3f5a50, [(-13.55, H['f1'] + 0.95, -3.0), (-13.55, B + 0.95 + rise, 2.6)], 0.028, 8, 1); s.pipe('cellar', 'paint', 0x3f5a50, [(-12.0, H['f1'] + 0.95, -3.0), (-12.0, B + 0.95 + rise, 2.6), (-12.0, B, 2.65)], 0.028, 8, 1); [s.r(0x3f5a50, (-12.0, H['f1'] - (H['f1'] - B) * i / 7, -3 + 5.6 * i / 7), (-12.0, H['f1'] - (H['f1'] - B) * i / 7 + 0.95, -3 + 5.6 * i / 7), 0.018, 'paint', 6) for i in range(7)]
    for i, c in enumerate(C):
        x, z, e = c['x'], c['z'], c['side']; back = X0 if e > 0 else X1; bars = Q['x0'] if e > 0 else Q['x1']; a, b = sorted((back, back + e * 0.6)); s.slab('concrete', 0x8a8e88, (a, B, z - 1.8, b, B + 0.42, z + 1.8)); s.box('cellar', 'cloth', rnd.choice((0x5a6a5a, 0x6a5a4a, 0x4a5a70)), ((a + b) / 2, B + 0.47, z + 0.5), (0.56, 0.1, 2.0), 0.035); s.box('cellar', 'cloth', 0xc8c4b8, ((a + b) / 2, B + 0.55, z + 1.3), (0.4, 0.09, 0.3), 0.04)
        s.turn('cellar', 'chrome', STEEL, (back + e * 0.45, B, z - 1.55), (0, 1, 0), [(0.1, 0), (0.11, 0.3), (0.2, 0.38), (0.21, 0.42), (0.15, 0.42), (0.1, 0.3)], 18); s.bx('chrome', STEEL, *(sorted((back, back + e * 0.3))[0], B + 0.8, z - 1.85, sorted((back, back + e * 0.3))[1], B + 0.95, z - 1.5)); s.r(STEEL, (back + e * 0.05, B + 0.95, z - 1.68), (back + e * 0.16, B + 1.05, z - 1.68), 0.012, 'chrome', 6)
        for z0, z1 in ((z - 1.95, z - 0.55), (z + 0.55, z + 1.95)): n = 10; [s.r(0x34383e, (bars, B, z0 + (z1 - z0) * k / n), (bars, T, z0 + (z1 - z0) * k / n), 0.016, 'iron', 7) for k in range(n + 1)]; [s.bx('iron', 0x34383e, bars - 0.03, B + y, z0, bars + 0.03, B + y + 0.06, z1, 0.005) for y in (0.06, 1.15, 2.3, 3.4)]
        s.bx('iron', 0x34383e, bars - 0.045, B, z - 0.6, bars + 0.045, T, z - 0.53); s.bx('iron', 0x34383e, bars - 0.045, B, z + 0.53, bars + 0.045, T, z + 0.6); [s.r(0x34383e, (bars, B + 2.36, z - 0.5 + k * 0.143), (bars, T, z - 0.5 + k * 0.143), 0.016, 'iron', 7) for k in range(8)]; s.bx('iron', 0x34383e, bars - 0.035, B + 2.3, z - 0.55, bars + 0.035, B + 2.36, z + 0.55)
        [s.bx('paint', 0x4a4e4a, back + e * 0.002 - 0.003, B + 1.5, z + 0.1 + k * 0.05, back + e * 0.002 + 0.003, B + 1.66, z + 0.108 + k * 0.05, 0) for k in range(4 + i)]
    desk(s, -5.5, B, -1.45, math.pi, 1.8, 0.85); chair(s, -5.5, B, -0.5, math.pi); shelf(s, -3.15, B, 0.4, -2.62, 3.4, 2.0, 4, rnd, (0xb89868, 0xa88858, 0x4a6a8a, 0x8a9098))
    s.bx('wood', WOOD, -7.0, B + 1.5, -4.06, -5.4, B + 2.3, -4.0); [s.r(0xc8a040, (-6.85 + (k % 4) * 0.4, B + 2.12 - (k // 4) * 0.38, -3.98), (-6.85 + (k % 4) * 0.4, B + 1.94 - (k // 4) * 0.38, -3.97), 0.012, 'gold', 5) for k in range(8)]; [s.bx('dark', DARK, -4.9 + k * 0.62, B + 1.9, -4.04, -4.36 + k * 0.62, B + 2.28, -3.9) or s.bx('screen', 0x3a5a50, -4.87 + k * 0.62, B + 1.93, -3.9, -4.39 + k * 0.62, B + 2.25, -3.895, 0) for k in range(3)]
    for z in (-12.4, 11.6): s.r(0x7a5a40, (X0, T - 0.12, z), (X1, T - 0.12, z), 0.05, 'paint'); s.r(0x8a8e92, (X0, T - 0.26, z + 0.1), (X1, T - 0.26, z + 0.1), 0.03, 'paint')
    tubes(s, [(x, z) for x, y, z in P['LAMPS'] if y == 0], T)
def station(s, P): shell(s, P); yard(s, P); rooms(s, P); cellar(s, P)
def gate(s, P):
    """One leaf of bars. Its hinge is at the origin, it reaches along +z."""
    s.n = 'body'; [s.r(0x3a3e46, (0, 0.06, 0.05 + k * 0.143), (0, 2.26, 0.05 + k * 0.143), 0.016, 'iron', 7) for k in range(8)]; [s.bx('iron', 0x3a3e46, -0.03, y, 0, 0.03, y + 0.06, 1.05, 0.005) for y in (0.04, 1.12, 2.22)]; s.bx('iron', 0x2a2c30, -0.06, 1.0, 0.84, 0.06, 1.3, 1.02); s.r(STEEL, (0.06, 1.15, 0.92), (0.11, 1.15, 0.92), 0.02, 'chrome')
def bar(s, P):
    """The barrier. It turns about the origin and lies towards -x."""
    s.n = 'body'; L = 4.3; [s.bx('paint', 0xc8201a if i % 2 else WHITE, -(i + 1) * L / 8, -0.055, -0.04, -i * L / 8, 0.055, 0.04, 0.006) for i in range(8)]; s.bx('dark', DARK, 0, -0.14, -0.1, 0.5, 0.14, 0.1); s.box('body', 'red', 0xff2a1a, (-L / 2, 0.1, 0), (0.12, 0.08, 0.08), 0.02)
ALL = dict(station=(station, 400000, 1.1), gate=(gate, 3000, 0.2), bar=(bar, 1200, 0.2))
VIEWS = dict(street=((22, 13, 30), (0, 2.5, 0), 34), front=((16, 4, 3), (-3, 3.6, 0), 24), lobby=((-3.2, 2.8, 2.9), (-10, 1.6, -1), 18), jail=((-8.2, -1.2, 3), (-8.2, -1.9, 12), 18), hall=((-3, -0.6, 3.3), (-10, -2.2, -2), 16), office=((-3.2, 3.2, -5), (-11, 1.2, -11), 16), arms=((-3.2, 6.6, 4.9), (-12, 5, 11), 16))
if __name__ == '__main__':
    folder, plan, rest = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3:]; os.makedirs(folder, exist_ok=True)
    if rest[0] == 'join':
        out = {}
        for n in ALL:
            for k, v in pickle.load(open(f'{folder}/{n}.pkl', 'rb')).items():
                if n == 'station' and k in ('inside_lo', 'cellar_lo'): continue
                if n != 'station' and k.endswith('_lo'): continue
                out[f"{'thana' if n == 'station' else n}-{k}"] = v
        kit.write('public/models/thana.glb', out); print(list(out)); sys.exit()
    if rest[0] == 'look':
        import look
        s = Post(); station(s, plan); s.floor = -20; s.coat2 = 0; inn = [L for L in rest[1:] if L not in ('street', 'front')]
        for v in rest[1:]:
            e, a, l = VIEWS[v]; lamps = []
            if v in inn:
                for x, y, z in plan['LAMPS']: L = bpy.data.lights.new('t', 'POINT'); L.energy = 55; L.shadow_soft_size = 0.3; o = bpy.data.objects.new('t', L); o.location = kit.W((x, [plan['H']['cb'], plan['H']['c1'], plan['H']['c2']][y] - 0.35, z)); s.col.objects.link(o); lamps.append(o)
            look.shoot(s, os.path.join(folder, f'{v}.png'), 0x888888, (960, 540), a, e, l); [bpy.data.objects.remove(o) for o in lamps]
        sys.exit()
    for k in rest: s = Post(); f, most, reach = ALL[k]; f(s, plan); s.reach = reach; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, dict(station=9000).get(k, 0), 12, most); pickle.dump(raw[0], open(os.path.join(folder, k + '.pkl'), 'wb')); print(k, t, list(raw[0]), flush=True)
