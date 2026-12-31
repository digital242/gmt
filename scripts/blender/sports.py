"""The mountain sports, made in Blender: the two towers of the cable, the bungee tower, tents, the fire, the launch deck, the gate of the dirt race, a booth.
Usage: python scripts/blender/sports.py FOLDER            writes public/models/sports.glb   |   python scripts/blender/sports.py FOLDER look NAME...
x left, y up, z ahead (the way one leaves), metres, standing on y = 0."""
import sys, os, math, random, pickle
sys.path.insert(0, os.path.dirname(__file__))
import kit
from kit import TAU
from base import Yard
PI = math.pi
WOOD, WOOD2, POLE, STEEL, RUST, DARK, ROPE, NET, ORANGE, BLUE, GREEN, WHITE, YEL, RED, STONE, CONC = 0x8a6238, 0x6e4c2a, 0x5a3e24, 0x8c9298, 0xa8482a, 0x1d1f23, 0xb89a64, 0x4a4e52, 0xd8602a, 0x24708e, 0x4a7a40, 0xeeeae0, 0xe8b42c, 0xb8322a, 0x8e877c, 0xb4ada0
rnd = random.Random(5)
class Camp(Yard):
    def planks(s, x0, x1, z0, z1, y, along='x', w=0.2, t=0.06):
        a, b = (z0, z1) if along == 'x' else (x0, x1); n = max(1, round((b - a) / w)); w = (b - a) / n
        for i in range(n):
            c = a + (i + 0.5) * w; h = (WOOD, WOOD2, 0x94693c)[rnd.randrange(3)]; j = rnd.uniform(-0.05, 0.05)
            s.b(h, ((x0 + x1) / 2 + j, y - t / 2, c) if along == 'x' else (c, y - t / 2, (z0 + z1) / 2 + j), (x1 - x0, t, w - 0.018) if along == 'x' else (w - 0.018, t, z1 - z0), 'leather', 0.006)
    def rail(s, a, b, y, h=1.05, net=True):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / 1.3)); P = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
        for p in P: s.r(POLE, (p[0], y - 0.12, p[1]), (p[0], y + h, p[1]), 0.045, 'leather', 8)
        for k in (0.5, 1): s.r(WOOD2, (a[0], y + h * k, a[1]), (b[0], y + h * k, b[1]), 0.038, 'leather', 8)
        if net:
            m = max(2, round(L / 0.24))
            for i in range(m): p = [a[k] + (b[k] - a[k]) * i / m for k in (0, 1)]; q = [a[k] + (b[k] - a[k]) * (i + 1) / m for k in (0, 1)]; s.r(ROPE, (p[0], y + 0.04, p[1]), (q[0], y + h * 0.5, q[1]), 0.008, 'leather', 4); s.r(ROPE, (q[0], y + 0.04, q[1]), (p[0], y + h * 0.5, p[1]), 0.008, 'leather', 4)
    def stairs(s, x0, x1, y0, y1, z, w=0.95):
        n = max(3, round((y1 - y0) / 0.2)); [s.b(WOOD, (x0 + (x1 - x0) * (i + 0.5) / n, y0 + (y1 - y0) * (i + 1) / n - 0.03, z), (abs(x1 - x0) / n + 0.05, 0.05, w), 'leather', 0.005) for i in range(n)]
        for e in (-1, 1): Z = z + e * w / 2; s.b2((x0, y0, Z), (x1, y1, Z), 0.05, 0.24); s.r(POLE, (x0, y0 + 1, Z), (x1, y1 + 1, Z), 0.032, 'leather', 7); [s.r(POLE, (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Z), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 1, Z), 0.03, 'leather', 6) for t in (0.04, 0.5, 0.96)]
    def b2(s, a, b, w, h):                                                 # a board from a to b, standing on its edge, both at the same z
        z = a[2]; s.mesh(s.n, 'leather', WOOD2, [(x, y + dy, z + dz) for dz in (-w / 2, w / 2) for x, y, dy in ((a[0], a[1], -h / 2), (b[0], b[1], -h / 2), (b[0], b[1], h / 2), (a[0], a[1], h / 2))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    def bolt(s, x, y, z): s.b(DARK, (x, y, z), (0.16, 0.2, 0.16), 'dark', 0.01)
    def frame(s, D, top, half, wide, levels):
        """Four trunks leaning together, cross braces with bolted plates, feet in concrete."""
        k = lambda y: wide + (half - wide) * min(1, y / D)
        for x in (-1, 1):
            for z in (-1, 1): s.b(CONC, (x * k(0), 0.12, z * k(0)), (0.8, 0.5, 0.8), 'dark', 0.04); s.r(POLE, (x * k(0), 0.2, z * k(0)), (x * half, top, z * half), 0.15, 'leather', 12, r1=0.12)
        for i in range(levels):
            y0, y1 = 0.5 + (D - 0.6) * i / levels, 0.5 + (D - 0.6) * (i + 1) / levels; a, b = k(y0), k(y1)
            for p, q in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): s.r(WOOD2, (p[0] * b, y1, p[1] * b), (q[0] * b, y1, q[1] * b), 0.07, 'leather', 8); s.r(STEEL, (p[0] * a, y0, p[1] * a), (q[0] * b, y1, q[1] * b), 0.022, 'chrome', 6); s.r(STEEL, (q[0] * a, y0, q[1] * a), (p[0] * b, y1, p[1] * b), 0.022, 'chrome', 6)
            [s.bolt(x * b, y1, z * b) for x in (-1, 1) for z in (-1, 1)]
    def roof(s, y, w, d, rise=0.9, h=RUST):
        n = 22
        for e in (-1, 1):
            V = []; F = []
            for i in range(n + 1): z = -d / 2 + d * i / n; r = 0.035 * (i % 2); V += [(0, y + rise + r, z), (e * w / 2, y + r, z)]
            F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; s.mesh(s.n, 'dark', h, V, F, solid=0.02, angle=20)
        s.r(WOOD2, (0, y + rise - 0.05, -d / 2), (0, y + rise - 0.05, d / 2), 0.06, 'leather', 8)
    def pulley(s, y, z=0):
        s.b(DARK, (0, y, z), (0.5, 0.34, 0.5), 'dark', 0.03); s.turn(s.n, 'chrome', STEEL, (-0.1, y - 0.04, z), (1, 0, 0), [(0.16, 0), (0.2, 0.02), (0.14, 0.07), (0.14, 0.13), (0.2, 0.18), (0.16, 0.2)], 20)
def ziptop(s):
    top, D, h = 13.2, 11.42, 1.55; s.frame(D, top + 1.1, h, 2.3, 4); s.planks(-2.05, 2.05, -2.05, 2.5, D); [s.b2((-2.0, D - 0.2, z), (2.0, D - 0.2, z), 0.09, 0.26) for z in (-1.9, 0, 1.9)]
    s.rail((-2, -1.95), (-2, 2.3), D); s.rail((2, -1.95), (2, 2.3), D); s.rail((-2, -1.95), (0.9, -1.95), D)
    for z in (-h, h): s.r(WOOD2, (-h - 0.3, top + 0.42, z), (h + 0.3, top + 0.42, z), 0.11, 'leather', 10)
    s.r(STEEL, (0, top + 0.42, -h), (0, top + 0.42, h), 0.07, 'chrome', 10); s.pulley(top + 0.18); s.r(STEEL, (0, top, -h), (0, top, h + 0.6), 0.03, 'chrome', 8); s.roof(top + 1.0, 4.9, 5.2)
    n = 5; lift = D / n
    for i in range(n): e = 1 if i % 2 else -1; z = -3.05 - (0 if i % 2 else 1.02); s.stairs(-e * 1.75, e * 1.75, i * lift, (i + 1) * lift, z); s.planks(min(e * 1.75, e * 2.85), max(e * 1.75, e * 2.85), -4.6, -2.5, (i + 1) * lift); s.rail((e * 2.8, -4.55), (e * 2.8, -2.55), (i + 1) * lift, net=False)
    for x in (-2.75, 2.75):
        for z in (-4.5, -2.6): s.r(POLE, (x, 0, z), (x, D + 1.0, z), 0.09, 'leather', 9); s.b(CONC, (x, 0.1, z), (0.5, 0.4, 0.5), 'dark')
    s.planks(-2.9, 2.9, -2.55, -2.0, D); [s.b(h2, (-1.72, D + 0.62, -0.9 + i * 0.42), (0.16, 0.26, 0.24), 'paint', 0.07, seg=3) for i, h2 in enumerate((RED, YEL, BLUE, WHITE))]; s.b(YEL, (0, D + 0.012, 2.36), (4.0, 0.02, 0.22), 'paint', 0)
def ziplow(s):
    top, D, h = 5.9, 4.14, 1.4; s.frame(D, top + 1.1, h, 1.75, 2); s.planks(-1.9, 1.9, -2.5, 1.9, D); s.rail((-1.85, -2.3), (-1.85, 1.85), D); s.rail((1.85, -2.3), (1.85, 1.85), D); s.rail((-1.85, 1.85), (0.6, 1.85), D)
    for z in (-h, h): s.r(WOOD2, (-h - 0.3, top + 0.42, z), (h + 0.3, top + 0.42, z), 0.1, 'leather', 10)
    s.r(STEEL, (0, top + 0.42, -h), (0, top + 0.42, h), 0.06, 'chrome', 10); s.pulley(top + 0.18, 0.3); s.r(STEEL, (0, top, -h - 0.4), (0, top, h), 0.03, 'chrome', 8); s.roof(top + 1.0, 4.5, 4.8, 0.8, BLUE)
    s.b(BLUE, (0, D + 0.75, 1.55), (2.2, 1.3, 0.35), 'leather', 0.14, seg=4); s.b(YEL, (0, D + 0.012, -2.36), (3.7, 0.02, 0.22), 'paint', 0); s.planks(1.9, 2.9, 0.9, 1.9, D); s.stairs(5.6, 2.9, 0.0, D, 1.4)
    for z in (0.95, 1.85): s.r(POLE, (2.85, 0, z), (2.85, D, z), 0.08, 'leather', 8)
def bungee(s):
    """A crane tower of steel with a cage of stairs inside, and a boom out over the water. The cord hangs from 14 metres out, 40 up."""
    H, h, Y = 43.5, 1.45, 39.5; s.b(CONC, (0, 0.2, 0), (5.2, 0.5, 5.2), 'dark', 0.06)
    for x in (-h, h):
        for z in (-h, h): s.b(RUST, (x, H / 2, z), (0.26, H, 0.26), 'paint', 0.03)
    n = 15
    for i in range(n):
        y0, y1 = H * i / n, H * (i + 1) / n
        for p, q in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): s.r(RUST, (p[0] * h, y1, p[1] * h), (q[0] * h, y1, q[1] * h), 0.06, 'paint', 6); s.r(RUST, *((((p[0] * h, y0, p[1] * h), (q[0] * h, y1, q[1] * h))) if i % 2 else ((q[0] * h, y0, q[1] * h), (p[0] * h, y1, p[1] * h))), 0.05, 'paint', 6)
        if y1 < Y: e = 1 if i % 2 else -1; m = 9; [s.b(STEEL, (e * 0.55, y0 + (y1 - y0) * (k + 1) / m, -e * (1.05 - 2.1 * (k + 0.5) / m)), (0.9, 0.05, 0.24), 'chrome', 0.004) for k in range(m)]; s.b(STEEL, (0, y1, e * 1.2), (2.4, 0.05, 0.55), 'chrome', 0.004)
    s.b(RED, (0, H + 0.2, 0), (3.4, 0.24, 3.4), 'paint', 0.03); s.r(RED, (0, H + 0.3, 0), (0, H + 3.4, 0), 0.07, 'paint', 8); s.b(0xff3a20, (0, H + 3.5, 0), (0.24, 0.24, 0.24), 'led', 0.05)
    B0, B1, L = Y + 2.75, Y + 3.7, 14.7                                    # the boom
    for x in (-0.8, 0.8): s.b(YEL, (x, B0, (L - 4) / 2), (0.16, 0.16, L + 4), 'paint', 0.02)
    s.b(YEL, (0, B1, (L - 5) / 2), (0.16, 0.16, L + 3), 'paint', 0.02); m = 13
    for i in range(m): z0, z1 = -3.6 + (L + 3) * i / m, -3.6 + (L + 3) * (i + 1) / m; [s.r(YEL, (x, B0, z0), (0, B1, (z0 + z1) / 2), 0.035, 'paint', 6) or s.r(YEL, (0, B1, (z0 + z1) / 2), (x, B0, z1), 0.035, 'paint', 6) for x in (-0.8, 0.8)]; s.r(YEL, (-0.8, B0, z0), (0.8, B0, z0), 0.035, 'paint', 6)
    [s.r(STEEL, (x, H + 3.1, 0), (x * 6, B1 if x == 0 else B0, 12.4), 0.03, 'chrome', 5) for x in (-0.12, 0.12)]; s.b(CONC, (0, B0 - 0.1, -4.9), (2.3, 1.7, 1.7), 'dark', 0.05)
    s.planks(-1.15, 1.15, 1.2, 13.35, Y); [s.b(DARK, (e * 1.12, Y - 0.16, 7.3), (0.12, 0.22, 12.2), 'dark', 0.01) for e in (-1, 1)]; [s.rail((e * 1.1, 1.6), (e * 1.1, 12.4), Y, 1.1, False) for e in (-1, 1)]
    for z in (4.5, 8.5, 12.4): [s.r(STEEL, (e * 1.1, Y, z), (e * 0.8, B0, z), 0.035, 'chrome', 6) for e in (-1, 1)]
    s.b(RED, (0, Y + 0.012, 13.2), (2.2, 0.02, 0.26), 'paint', 0); s.r(DARK, (0, B0, 14), (0, 40.1, 14), 0.03, 'dark', 6); s.pulley(B0 - 0.2, 14); s.b(ORANGE, (0.7, Y + 0.3, 3), (0.6, 0.6, 0.9), 'paint', 0.05)
def tent(s, c, c2):
    """A ridge tent for two: the cloth hangs a little between its poles, the door is tied back, lines run to pegs."""
    L, W, H, n = 3.0, 1.5, 1.75, 10
    for e in (-1, 1):
        V, F = [], []; m = 8
        for j in range(n + 1):
            u = j / n; z = -L / 2 + L * u; sag = 0.11 * math.sin(PI * u)
            for i in range(m + 1): v = i / m; V.append((e * (W * v - 0.12 * math.sin(PI * v) * (1 - v)), (H - sag * (1 - v)) * (1 - v) + 0.03 - 0.06 * math.sin(PI * v), z))
        F = [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(n) for i in range(m)]; s.mesh('body', 'leather', c, V, F, solid=0.012, angle=60)
        s.mesh('body', 'leather', c2, [(0, H - 0.02, L / 2), (e * W, 0.03, L / 2), (e * W * 0.62, 0.03, L / 2 + 0.05), (e * 0.3, 0.8, L / 2 + 0.12), (e * 0.1, H - 0.3, L / 2 + 0.04)], [(0, 1, 2, 3, 4)], solid=0.014); s.r(DARK, (e * 0.32, 0.8, L / 2 + 0.15), (e * 0.5, 0.78, L / 2 + 0.12), 0.035, 'leather', 6)
        for z in (-L / 2, 0, L / 2): s.r(ROPE, (e * W * 0.55, H * 0.44, z), (e * (W + 0.75), 0.02, z * 1.1), 0.009, 'leather', 4); s.r(WOOD2, (e * (W + 0.72), 0.16, z * 1.1), (e * (W + 0.8), -0.1, z * 1.1), 0.02, 'leather', 5)
    s.mesh('body', 'leather', c2, [(0, H, -L / 2), (W, 0.03, -L / 2), (-W, 0.03, -L / 2)], [(0, 1, 2)], solid=0.012); [s.r(STEEL, (0, 0, z), (0, H + 0.14, z), 0.022, 'chrome', 7) or s.r(ROPE, (0, H + 0.08, z), (0, 0.02, z * 1.9), 0.009, 'leather', 4) for z in (-L / 2, L / 2)]
    s.b(0x3a4030, (0, 0.015, 0), (2.7, 0.03, L), 'leather', 0.01); s.b(RED, (-0.5, 0.12, -0.1), (0.7, 0.16, 2.0), 'leather', 0.07, seg=3); s.b(WHITE, (-0.5, 0.2, -0.85), (0.5, 0.12, 0.3), 'leather', 0.05, seg=3)
def rock(s, x, y, z, r, h=STONE):
    n, m = 9, 5; P = [[(x + math.cos(TAU * i / n) * math.sin(PI * (j + 0.5) / m) * r * rnd.uniform(0.78, 1.15), y + math.cos(PI * (j + 0.5) / m) * r * 0.75, z + math.sin(TAU * i / n) * math.sin(PI * (j + 0.5) / m) * r * rnd.uniform(0.78, 1.15)) for i in range(n)] for j in range(m)]; V = [p for q in P for p in q]
    s.mesh('body', 'dark', h, V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))], angle=30)
def fire(s):
    for i in range(12): a = TAU * i / 12; rock(s, math.sin(a) * 0.92, 0.12, math.cos(a) * 0.92, 0.24 + rnd.random() * 0.06, rnd.choice((STONE, 0x7e786e, 0x9a9388)))
    s.turn('body', 'dark', 0x18161a, (0, 0.0, 0), (0, 1, 0), [(0.8, 0), (0.7, 0.05), (0.001, 0.09)], 18)
    for i in range(7): a = TAU * i / 7 + 0.3; s.r(rnd.choice((0x3a2616, 0x241a14, POLE)), (math.sin(a) * 0.68, 0.08, math.cos(a) * 0.68), (-math.sin(a) * 0.08, 0.62, -math.cos(a) * 0.08), 0.07, 'leather', 9)
    for i in range(3): a = TAU * i / 3; s.r(DARK, (math.sin(a) * 1.05, 0, math.cos(a) * 1.05), (0, 1.85, 0), 0.02, 'dark', 6)
    s.r(DARK, (0, 1.82, 0), (0, 1.22, 0), 0.008, 'dark', 4); s.turn('body', 'dark', 0x2a2c30, (0, 0.92, 0), (0, 1, 0), [(0.1, 0), (0.16, 0.03), (0.17, 0.14), (0.13, 0.22), (0.04, 0.25), (0.02, 0.29)], 20); s.pipe('body', 'dark', DARK, [(-0.13, 1.12, 0), (-0.1, 1.3, 0), (0.1, 1.3, 0), (0.13, 1.12, 0)], 0.009, 6, 4)
    for x, z, y in ((-2.6, 0, PI / 2), (2.6, 0, PI / 2), (0, -2.6, 0), (0, 2.6, 0)): c, q = math.cos(y), math.sin(y); s.r(POLE, (x - c * 1.05, 0.3, z - q * 1.05), (x + c * 1.05, 0.3, z + q * 1.05), 0.25, 'leather', 14, r1=0.22); s.r(0xc8a06a, (x - c * 1.06, 0.3, z - q * 1.06), (x - c * 1.05, 0.3, z - q * 1.05), 0.2, 'leather', 14)
def ramp(s):
    """The launch deck: level with the grass behind, on posts where the hill falls away, a green runner to run on."""
    L0, L1 = -4, 9; s.planks(-3, 3, L0, L1, 0); s.b(0x2f6a3c, (0, 0.012, 2.5), (3.4, 0.024, 12.8), 'leather', 0.004); [s.b(WHITE, (e * 1.55, 0.03, 2.5), (0.14, 0.012, 12.6), 'leather', 0) for e in (-1, 1)]; [s.b2((-2.95, -0.2, z), (2.95, -0.2, z), 0.1, 0.26) for z in (-3.6, -1, 2, 5, 8.6)]
    for x in (-2.7, 0, 2.7):
        for z in (2, 5, 8.6): s.r(POLE, (x, -5.5, z), (x, -0.1, z), 0.12, 'leather', 9)
    for z in (5, 8.6): s.r(WOOD2, (-2.7, -3.4, z), (2.7, -0.4, z), 0.06, 'leather', 7); s.r(WOOD2, (2.7, -3.4, z), (-2.7, -0.4, z), 0.06, 'leather', 7)
    [s.rail((e * 2.95, -3.9), (e * 2.95, 4.4), 0, 1.0, False) for e in (-1, 1)]; s.b(YEL, (0, 0.03, 8.85), (5.9, 0.012, 0.24), 'paint', 0)
def sock(s): s.b(CONC, (0, 0.1, 0), (0.6, 0.3, 0.6), 'dark', 0.03); s.r(WHITE, (0, 0.1, 0), (0, 4.6, 0), 0.05, 'paint', 10, r1=0.035); s.turn('body', 'chrome', STEEL, (0, 4.4, 0.05), (0, 0, 1), [(0.4, 0), (0.42, 0.02), (0.42, 0.05), (0.4, 0.06)], 22, cap=False)
def gate(s):
    """Eleven metres across: two trusses of pipe, a beam, a wall of tyres at each foot. The name hangs in the middle."""
    W, H = 6.1, 6.2
    for e in (-1, 1):
        for x, z in ((-0.3, -0.3), (0.3, -0.3), (0.3, 0.3), (-0.3, 0.3)): s.r(RUST, (e * W + x, -0.8, z), (e * W + x, H, z), 0.05, 'paint', 8)
        for i in range(9):
            y = i * H / 9; k = -1 if i % 2 else 1; [s.r(STEEL, (e * W - 0.3 * k, y, z), (e * W + 0.3 * k, y + H / 9, z), 0.022, 'chrome', 5) for z in (-0.3, 0.3)]; [s.r(STEEL, (e * W + x, y, -0.3 * k), (e * W + x, y + H / 9, 0.3 * k), 0.022, 'chrome', 5) for x in (-0.3, 0.3)]
        for j in range(4):
            for q in range(3): s.turn('body', 'rubber', 0x1e1f22 if (j + q) % 3 else 0xd8d4ca, (e * (W - 0.1 + (0.0 if j % 2 else 0.12)), 0.02 + j * 0.24, 0.95 + q * 0.72), (0, 1, 0), [(0.2, 0), (0.34, 0.0), (0.36, 0.06), (0.36, 0.17), (0.34, 0.23), (0.2, 0.23)], 20)
    for y in (H - 0.55, H):
        for z in (-0.3, 0.3): s.r(RUST, (-W - 0.3, y, z), (W + 0.3, y, z), 0.05, 'paint', 8)
    for i in range(18): x0, x1 = -W + 2 * W * i / 18, -W + 2 * W * (i + 1) / 18; k = i % 2; [s.r(STEEL, (x0, H - 0.55 * k, z), (x1, H - 0.55 * (1 - k), z), 0.022, 'chrome', 5) for z in (-0.3, 0.3)]
    s.b(DARK, (0, 4.75, 0), (7.4, 1.95, 0.12), 'dark', 0.03)
    for i in range(3): s.b(DARK, (-1.0 + i, H + 0.35, 0.1), (0.5, 0.5, 0.35), 'dark', 0.05); s.turn('body', 'led', (0xe03020, 0xf0a020, 0x40d060)[i], (-1.0 + i, H + 0.35, -0.08), (0, 0, -1), [(0.17, 0), (0.16, 0.03), (0.001, 0.05)], 18)
def booth(s):
    s.planks(-1.6, 1.6, -1.2, 1.2, 0.16); [s.r(POLE, (x, 0, z), (x, 2.5, z), 0.07, 'leather', 8) for x in (-1.5, 1.5) for z in (-1.1, 1.1)]
    for y in (0.35, 0.6, 0.85): [s.b(WOOD if y != 0.6 else WOOD2, (0, y, 1.12), (3.0, 0.22, 0.05), 'leather', 0.01)]
    s.b(WOOD, (0, 1.04, 1.12), (3.3, 0.06, 0.55), 'leather', 0.012); [s.b((WOOD, WOOD2)[i % 2], (0, 0.35 + i * 0.24, -1.12), (3.0, 0.22, 0.05), 'leather', 0.01) for i in range(9)]; [s.b((WOOD, WOOD2)[i % 2], (e * 1.52, 0.35 + i * 0.24, 0), (0.05, 0.22, 2.2), 'leather', 0.01) for i in range(5) for e in (-1, 1)]
    s.roof(2.45, 4.0, 3.2, 0.6, BLUE); [s.turn('body', 'paint', h, (-1.1 + i * 0.42, 1.55, -1.0), (0, 1, 0), [(0.13, 0), (0.15, 0.04), (0.14, 0.12), (0.09, 0.19), (0.001, 0.22)], 16) for i, h in enumerate((RED, WHITE, YEL, BLUE, ORANGE, GREEN))]; s.b(WOOD2, (0, 1.52, -1.0), (2.8, 0.05, 0.36), 'leather', 0.01)
    [s.pipe('body', 'leather', h, [(-1.0 + i * 0.6 + math.cos(a * 0.7) * 0.16, 0.98 + math.sin(a * 0.7) * 0.22, -1.0 + a * 0.002) for a in range(28)], 0.016, 5, 1) for i, h in enumerate((ORANGE, BLUE, ROPE, RED))]; s.b(0x2a5a34, (0.9, 1.16, 1.1), (0.34, 0.2, 0.24), 'paint', 0.03); s.b(WHITE, (0.2, 1.08, 1.12), (0.3, 0.02, 0.4), 'leather', 0)
def stuff(s):
    """What lies about at a camp: crates, tyres, a can of petrol, a table with tools."""
    for x, z, y, w in ((-0.6, 0, 0, 0.8), (0.3, 0.2, 0, 0.7), (-0.4, 0.05, 0.8, 0.6)): s.b(WOOD, (x, y + w / 2, z), (w, w, w), 'leather', 0.02); [s.b(WOOD2, (x, y + w * k, z + e * w / 2), (w + 0.03, 0.09, 0.04), 'leather', 0.006) for k in (0.12, 0.88) for e in (-1, 1)]; [s.b(WOOD2, (x + e * w / 2, y + w * k, z), (0.04, 0.09, w + 0.03), 'leather', 0.006) for k in (0.12, 0.88) for e in (-1, 1)]
    for i in range(3): s.turn('body', 'rubber', 0x1e1f22, (1.5, 0.01 + i * 0.19, 0.3), (0, 1, 0), [(0.22, 0), (0.33, 0), (0.35, 0.05), (0.35, 0.13), (0.33, 0.18), (0.22, 0.18)], 22)
    s.b(RED, (0.75, 0.24, 0.9), (0.18, 0.46, 0.36), 'paint', 0.04); s.b(DARK, (0.75, 0.52, 0.9), (0.05, 0.08, 0.2), 'dark', 0.01); s.b(WOOD, (-0.5, 0.78, 1.7), (1.6, 0.05, 0.7), 'leather', 0.01); [s.r(POLE, (-0.5 + x, 0, 1.7 + z), (-0.5 + x, 0.76, 1.7 + z), 0.035, 'leather', 6) for x in (-0.7, 0.7) for z in (-0.28, 0.28)]; s.b(BLUE, (-0.7, 0.9, 1.7), (0.5, 0.2, 0.26), 'paint', 0.03); s.r(STEEL, (0, 0.82, 1.55), (0.1, 0.82, 1.85), 0.014, 'chrome', 6)
ALL = dict(ziptop=(ziptop, 40000, 0.8), ziplow=(ziplow, 26000, 0.8), bungee=(bungee, 40000, 0.8), tenta=(lambda s: tent(s, ORANGE, 0xe8a468), 2600, 0.6), tentb=(lambda s: tent(s, BLUE, 0x6aa0b4), 2600, 0.6), tentc=(lambda s: tent(s, GREEN, 0x9ab07a), 2600, 0.6), fire=(fire, 9000, 0.4), ramp=(ramp, 16000, 0.7), sock=(sock, 400, 0.4), gate=(gate, 30000, 0.6), booth=(booth, 16000, 0.6), stuff=(stuff, 7000, 0.4))
VIEW = dict(ziptop=17, ziplow=9, bungee=44, fire=4, ramp=13, gate=13, booth=5, stuff=4, sock=5)
if __name__ == '__main__':
    folder, rest = sys.argv[1], sys.argv[2:]; os.makedirs(folder, exist_ok=True)
    if rest and rest[0] == 'look':
        import look
        for k in rest[1:]: s = Camp(); ALL[k][0](s); s.floor = -0.02 if k != 'ramp' else -5; s.coat2 = 0; d = VIEW.get(k, 4); look.shoot(s, f'{folder}/{k}.png', 0x888888, (640, 640), (0, d * 0.38, 0), (-d * 0.95, d * 0.55, d * 1.15), 40)
        sys.exit()
    if rest and rest[0] == 'join': L = {k: pickle.load(open(f'{folder}/{k}.pkl', 'rb')) for k in ALL}; kit.write('public/models/sports.glb', {f'{k}-{n}': v for k in ALL for n, v in L[k].items()}); sys.exit()
    for k in rest or ALL: s = Camp(); f, most, reach = ALL[k]; f(s); s.reach = reach; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, 0, 16, most); pickle.dump(raw[0], open(f'{folder}/{k}.pkl', 'wb')); print(k, t)
