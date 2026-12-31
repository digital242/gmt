"""The fire station and the hospital, made in Blender after the user's two floor plans. Rooms, walls, doors and furniture come from src/world/civic-plan.js, so
what is seen is what one bumps into. Usage: node src/world/civic-plan.js > PLAN.json; python scripts/blender/civic.py FOLDER PLAN.json fire|hospital | FOLDER PLAN.json look VIEW... | FOLDER PLAN.json join"""
import sys, os, math, json, pickle, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, kit
from kit import TAU
from mathutils import Matrix
from thana import Post
PI = math.pi
WHITE, CREAM, BRICK, RED, TEAL, TEAL2, STEEL, DARK, WOOD, WOOD2, GREEN, GRASS, ASPH, CONC, STONE, BLUE, YEL, PALE, LINEN, SKYB = 0xf0eee8, 0xece2cc, 0x9a4a36, 0xb8221c, 0x1f8a8a, 0x15605f, 0x9aa0a6, 0x1d1f23, 0x9a6c42, 0x6c4828, 0x3f7a4a, 0x4f7a34, 0x44474b, 0xb8b2a6, 0xcfcac0, 0x2a5a8e, 0xe8b42c, 0xdfe4e2, 0xf4f4f0, 0xa8c8d8
FLOOR = dict(hall=('tile', 0xd8d6cc), wait=('tile', 0xd8d6cc), entry=('tile', 0xd8d6cc), reception=('tile', 0xd8d6cc), station=('tile', 0xd8d6cc), ward=('tile', 0xc4d2cc), ot=('tile', 0xa8c4c0), wc=('tile', 0xb4c4cc), kitchen=('tile', 0xc8bca8), lab=('tile', 0xc8d0d0), bays=('concrete', 0x8f8e8a), dorm=('wood', 0xa88058), lounge=('wood', 0xa88058), dining=('wood', 0xa88058), office=('wood', 0x9a7450), meet=('wood', 0x9a7450), gym=('dark', 0x34373b), class_=('wood', 0x9a7450), store=('concrete', 0xa8a49a), server=('concrete', 0x9a9c9c))
ZONES = [('ina', lambda x, z: z < -13.8), ('inb', lambda x, z: z < 6.3 and x < 0), ('inc', lambda x, z: z < 6.3), ('ind', lambda x, z: x < 0), ('ine', lambda x, z: True)]
class Civic(Post):
    def finish(s, *a, **k):
        """The hospital is large: its insides are five parts, and the game draws only those one is near to."""
        if getattr(s, 'zoned', False):
            for q in s.obs:
                if q['node'] == 'inside': o = q['o']; V = [o.matrix_basis @ v.co for v in o.data.vertices]; x = sum(v.x for v in V) / len(V); z = -sum(v.y for v in V) / len(V); q['node'] = next(n for n, f in ZONES if f(x, z))
        return super().finish(*a, **k)
    def at(s, x, y, z, yaw, f, *a):
        """Something made about the origin and put in its place."""
        n = len(s.obs); f(*a); M = Matrix.Translation(kit.W((x, y, z))) @ Matrix.Rotation(yaw, 4, 'Z')
        for q in s.obs[n:]: q['o'].matrix_basis = M
    def b(s, m, h, x, y, z, w, H, d, bevel=0.012): return s.box(s.n, m, h, (x, y + H / 2, z), (w, H, d), bevel)
    def tube(s, h, a, b, r=0.016, m='chrome', seg=6): return s.rod(s.n, m, h, a, b, r, seg)
    def cyl(s, h, x, y, z, r, H, m='paint', seg=18, r1=None): return s.turn(s.n, m, h, (x, y, z), (0, 1, 0), [(r, 0), (r1 if r1 is not None else r, H)], seg)
    # ---- the furniture: each looks along +z, its back at -z
    def f_bed(s, v):
        for x in (-0.4, 0.4): [s.tube(STEEL, (x, 0.08, z), (x, 0.42, z), 0.02) or s.cyl(DARK, x, 0, z, 0.05, 0.09, 'rubber', 10) for z in (-0.85, 0.85)]
        s.b('paint', 0xc8ccd0, 0, 0.4, 0, 0.88, 0.07, 1.98); s.b('cloth', LINEN, 0, 0.47, 0.02, 0.84, 0.15, 1.9, 0.05); s.b('cloth', (SKYB, 0xb8d4c4, 0xd8cca8)[v % 3], 0, 0.5, 0.36, 0.89, 0.145, 1.2, 0.05); s.b('cloth', WHITE, 0, 0.6, -0.74, 0.6, 0.12, 0.36, 0.05)
        for z, H in ((-1.0, 0.98), (1.0, 0.82)): s.pipe(s.n, 'chrome', STEEL, [(-0.43, 0.36, z), (-0.43, H, z), (0.43, H, z), (0.43, 0.36, z)], 0.02, 6, 2); s.b('paint', 0xe4e0d4, 0, 0.5, z, 0.76, H - 0.6, 0.02)
        for x in (-0.46, 0.46): s.tube(STEEL, (x, 0.78, -0.55), (x, 0.78, 0.35), 0.013); [s.tube(STEEL, (x, 0.44, z), (x, 0.78, z), 0.011) for z in (-0.5, -0.1, 0.3)]
        if v == 2: s.loft(s.n, 'cloth', SKYB, [(-0.35, 0.58, 0.78, 0.28), (0.1, 0.58, 0.82, 0.3), (0.7, 0.58, 0.74, 0.22), (0.9, 0.58, 0.8, 0.16)], 1, 10)
    def f_bunk(s, v): s.b('wood', WOOD2, 0, 0.0, 0, 0.9, 0.34, 1.96); s.b('cloth', LINEN, 0, 0.34, 0, 0.88, 0.17, 1.92, 0.05); s.b('cloth', (0x8a2a24, 0x2a4a6e, 0x4a5a3a)[v % 3], 0, 0.38, 0.3, 0.93, 0.15, 1.34, 0.05); s.b('cloth', WHITE, 0, 0.5, -0.7, 0.62, 0.12, 0.38, 0.05); s.b('wood', WOOD, 0, 0, -0.98, 0.94, 0.95, 0.05)
    def f_cabinet(s, v): s.b('paint', PALE, 0, 0.06, 0, 0.44, 0.7, 0.42); s.b('paint', TEAL, 0, 0.76, 0, 0.46, 0.03, 0.44); [s.b('chrome', STEEL, 0, 0.3 + i * 0.3, 0.215, 0.14, 0.02, 0.02, 0.004) for i in (0, 1)]; s.cyl(0xa8d0d8, 0.1, 0.79, 0, 0.035, 0.12, 'glass', 12)
    def f_drip(s, v): s.tube(STEEL, (0, 0.05, 0), (0, 1.95, 0), 0.012); [s.tube(STEEL, (0, 0.06, 0), (math.cos(a) * 0.24, 0.03, math.sin(a) * 0.24), 0.012) for a in (0, TAU / 3, 2 * TAU / 3)]; s.tube(STEEL, (-0.14, 1.93, 0), (0.14, 1.93, 0), 0.008); s.b('cloth', 0xd8e8ec, 0.12, 1.62, 0, 0.12, 0.26, 0.05, 0.02)
    def f_curtain(s, v):
        n = 26; V = [(0.045 * math.sin(i * 1.7), y, -0.95 + 1.9 * i / n) for i in range(n + 1) for y in (0.35, 2.1)]; s.mesh(s.n, 'cloth', 0x9cc4c0, V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], solid=0.012); s.tube(STEEL, (0, 2.13, -1.05), (0, 2.13, 1.05), 0.014); [s.tube(STEEL, (0, 2.13, z), (0, 3.55, z), 0.008) for z in (-0.9, 0.9)]
    def f_optable(s, v): s.b('paint', STEEL, 0, 0, 0, 0.5, 0.12, 0.8, 0.04); s.b('chrome', STEEL, 0, 0.12, 0, 0.3, 0.62, 0.34); s.b('leather', 0x2c4a4a, 0, 0.76, 0.1, 0.54, 0.09, 1.3, 0.03); s.b('leather', 0x2c4a4a, 0, 0.78, -0.75, 0.34, 0.09, 0.34, 0.03); s.b('cloth', 0x3f8a80, 0, 0.84, 0.25, 0.7, 0.03, 0.95, 0.012); [s.b('leather', 0x2c4a4a, e * 0.55, 0.8, -0.25, 0.5, 0.05, 0.14, 0.02) for e in (-1, 1)]
    def f_oplamp(s, v):
        s.tube(STEEL, (0, 3.6, 0), (0, 2.9, 0), 0.04)
        for e, y in ((-1, 2.35), (1, 2.5)): s.pipe(s.n, 'chrome', STEEL, [(0, 2.95, 0), (e * 0.55, 3.0, 0), (e * 0.62, y + 0.12, 0.05)], 0.025, 7, 4); s.turn(s.n, 'paint', WHITE, (e * 0.62, y, 0.05), (e * -0.25, -1, 0), [(0.001, -0.14), (0.16, -0.12), (0.36, 0.0), (0.36, 0.04)], 26); s.turn(s.n, 'tube', 0xfffbea, (e * 0.62 - e * 0.012, y - 0.045, 0.05), (e * -0.25, -1, 0), [(0.32, 0), (0.001, 0.004)], 20)
    def f_screen(s, v): s.tube(STEEL, (0, 0.05, 0.3), (0, 1.35, 0.3), 0.02); s.b('dark', DARK, 0, 0.02, 0.3, 0.5, 0.05, 0.5, 0.02); s.b('paint', PALE, 0, 1.3, 0.3, 0.42, 0.34, 0.16, 0.02); s.b('screen', 0x2a6a5a, 0, 1.33, 0.382, 0.36, 0.26, 0.004, 0)
    def f_trolley(s, v): [s.tube(STEEL, (x, 0.06, z), (x, 0.92, z), 0.013) for x in (-0.42, 0.42) for z in (-0.22, 0.22)]; [s.b('chrome', 0xb8bec4, 0, y, 0, 0.86, 0.025, 0.46) for y in (0.3, 0.85)]; s.b('cloth', 0x3f8a80, -0.1, 0.875, 0, 0.6, 0.015, 0.4, 0.005); [s.tube(STEEL, (-0.32 + i * 0.09, 0.9, -0.12), (-0.32 + i * 0.09, 0.9, 0.08), 0.006) for i in range(6)]; s.cyl(STEEL, 0.32, 0.87, 0.05, 0.09, 0.05, 'chrome')
    def f_desk(s, v):
        s.b('wood', WOOD, 0, 0.72, 0, 1.5, 0.04, 0.74); s.b('wood', WOOD2, 0, 0.12, 0.3, 1.4, 0.55, 0.03); [s.b('wood', WOOD2, e * 0.7, 0, 0, 0.05, 0.72, 0.66) for e in (-1, 1)]; s.b('dark', DARK, -0.3, 0.76, 0.05, 0.22, 0.02, 0.16); s.b('dark', DARK, -0.3, 0.78, 0.07, 0.04, 0.14, 0.03); s.b('dark', DARK, -0.3, 0.88, 0.08, 0.52, 0.33, 0.035); s.b('screen', 0x5a9aa8, -0.3, 0.9, 0.059, 0.48, 0.29, 0.004, 0); s.b('dark', 0x2a2c30, -0.3, 0.76, -0.2, 0.42, 0.02, 0.14); s.b('cloth', WHITE, 0.35, 0.76, -0.05, 0.22, 0.02, 0.3, 0.003)
        s.f_chair(0, 0, -0.75, 0); s.f_chair(0, 0.3, 0.85, PI)
    def f_chair(s, v, x=0, z=0, yaw=0, h=0x2c3844):
        n = len(s.obs); s.b('leather', h, 0, 0.42, 0, 0.44, 0.06, 0.42, 0.025); s.b('leather', h, 0, 0.52, -0.2, 0.42, 0.4, 0.05, 0.025); [s.tube(STEEL, (a * 0.18, 0, b * 0.17), (a * 0.18, 0.42, b * 0.17), 0.013) for a in (-1, 1) for b in (-1, 1)]; M = Matrix.Translation(kit.W((x, 0, z))) @ Matrix.Rotation(yaw, 4, 'Z')
        for q in s.obs[n:]: q['o'].data.transform(M)
    def f_exam(s, v): s.b('paint', PALE, 0, 0.05, 0.1, 0.6, 0.5, 1.5); s.b('leather', 0x3a7a80, 0, 0.56, 0.1, 0.66, 0.1, 1.6, 0.035); s.b('leather', 0x3a7a80, 0, 0.62, -0.72, 0.62, 0.1, 0.36, 0.035); s.b('cloth', WHITE, 0, 0.665, 0.2, 0.5, 0.008, 1.4, 0)
    def f_seats(s, v, h=TEAL):
        [s.b('paint', h, -0.82 + i * 0.55, 0.4, 0.04, 0.5, 0.04, 0.44, 0.018) or s.b('paint', h, -0.82 + i * 0.55, 0.5, -0.22, 0.5, 0.36, 0.035, 0.016) for i in range(4)]; s.b('chrome', STEEL, 0, 0.33, 0.0, 2.15, 0.05, 0.06); [s.tube(STEEL, (e * 0.85, 0.33, 0), (e * 0.85, 0.02, d), 0.018) for e in (-1, 1) for d in (-0.2, 0.22)]
    def f_shelf(s, v):
        rnd = random.Random(v); [s.b('paint', 0xb8b4a8, e * 0.54, 0, 0, 0.03, 2.05, 0.42) for e in (-1, 1)]; s.b('paint', 0xa8a498, 0, 0, -0.2, 1.08, 2.05, 0.015, 0)
        for i in range(5):
            y = 0.1 + i * 0.47; s.b('paint', 0xb8b4a8, 0, y, 0, 1.06, 0.025, 0.4)
            if i < 4:
                x = -0.5
                while x < 0.42: w = rnd.uniform(0.12, 0.3); H = rnd.uniform(0.15, 0.36); s.b('cloth', rnd.choice((0xc8a878, 0xd8d0c0, 0x8aa8b8, 0xb8c8b0, 0xc87a5a, WHITE)), min(x + w / 2, 0.38), y + 0.025, rnd.uniform(-0.03, 0.05), w - 0.02, H, 0.27, 0.008); x += w + 0.01
    def f_locker(s, v): s.b('paint', (0x7a98a8, 0x8aa89a, 0x9a3028)[0 if v < 3 else 1], 0, 0.05, 0, 1.18, 1.82, 0.46); [s.b('dark', DARK, -0.2 + i * 0.4 - 0.004, 0.08, 0.232, 0.008, 1.76, 0.004, 0) for i in (0, 1)]; [s.b('dark', DARK, -0.4 + i * 0.4, 1.55 + k * 0.05, 0.232, 0.2, 0.014, 0.004, 0) for i in range(3) for k in range(4)]; [s.b('chrome', STEEL, -0.26 + i * 0.4, 0.95, 0.24, 0.025, 0.12, 0.02, 0.004) for i in range(3)]
    def f_bench(s, v): [s.b('wood', WOOD, 0, 0.41, -0.13 + i * 0.13, 1.56, 0.035, 0.11) for i in range(3)]; [s.b('dark', DARK, e * 0.62, 0, 0, 0.05, 0.41, 0.34) for e in (-1, 1)]
    def f_wc(s, v): s.turn(s.n, 'trim', WHITE, (0, 0, 0.1), (0, 1, 0), [(0.13, 0), (0.12, 0.16), (0.2, 0.36), (0.21, 0.41), (0.15, 0.415), (0.12, 0.3)], 20); s.b('trim', WHITE, 0, 0.42, 0.08, 0.38, 0.035, 0.46, 0.015); s.b('trim', WHITE, 0, 0.42, -0.24, 0.38, 0.36, 0.17, 0.03); s.b('chrome', STEEL, 0, 0.78, -0.24, 0.07, 0.015, 0.05)
    def f_basin(s, v): s.b('trim', WHITE, 0, 0.72, 0, 0.6, 0.13, 0.44, 0.05); s.b('dark', 0xc8ccd0, 0, 0.845, 0.03, 0.42, 0.006, 0.28, 0); s.cyl(WHITE, 0, 0, -0.08, 0.08, 0.72, 'trim', 14); s.pipe(s.n, 'chrome', STEEL, [(0, 0.85, -0.16), (0, 1.02, -0.16), (0, 1.0, -0.02)], 0.014, 7, 4); s.b('visor', 0xa8c0c8, 0, 1.2, -0.225, 0.5, 0.65, 0.015)
    def f_stall(s, v): s.b('paint', 0x8aa8b0, 0, 0.15, 0.3, 0.035, 1.8, 1.35)
    def f_counter(s, v): s.b('paint', PALE, 0, 0.08, 0, 1.78, 0.8, 0.6); s.b('stone', 0x54585a, 0, 0.88, 0, 1.8, 0.04, 0.65); [s.b('dark', DARK, -0.6 + i * 0.6 + 0.3 - 0.004, 0.12, 0.302, 0.008, 0.72, 0.004, 0) for i in range(2)]; [s.b('chrome', STEEL, -0.6 + i * 0.6, 0.72, 0.31, 0.16, 0.018, 0.02, 0.004) for i in range(3)]; s.b('chrome', STEEL, 0.4, 0.915, 0, 0.5, 0.012, 0.4, 0.004); s.pipe(s.n, 'chrome', STEEL, [(0.4, 0.92, -0.24), (0.4, 1.2, -0.24), (0.4, 1.18, -0.06)], 0.013, 7, 4)
    def f_stove(s, v): s.b('chrome', 0xa8aeb4, 0, 0, 0, 0.88, 0.9, 0.64); s.b('dark', DARK, 0, 0.2, 0.322, 0.68, 0.42, 0.006, 0.01); [s.turn(s.n, 'dark', DARK, (x, 0.9, z), (0, 1, 0), [(0.13, 0), (0.13, 0.02), (0.05, 0.02)], 16) for x in (-0.22, 0.22) for z in (-0.15, 0.15)]; s.cyl(0xb0b6bc, -0.22, 0.925, -0.15, 0.13, 0.2, 'chrome'); s.b('chrome', 0xb0b6bc, 0, 1.75, -0.05, 0.9, 0.3, 0.55, 0.03); s.b('chrome', 0xb0b6bc, 0, 2.05, -0.15, 0.34, 1.3, 0.3)
    def f_fridge(s, v): s.b('paint', 0xd8dcde, 0, 0.03, 0, 0.88, 1.9, 0.7, 0.03); s.b('dark', DARK, 0, 1.25, 0.352, 0.87, 0.012, 0.004, 0); [s.tube(STEEL, (-0.36, y, 0.38), (-0.36, y + 0.4, 0.38), 0.014) for y in (0.75, 1.32)]
    def f_table(s, v): s.cyl(WHITE, 0, 0.72, 0, 0.46, 0.035, 'trim', 28); s.cyl(STEEL, 0, 0.02, 0, 0.035, 0.7, 'chrome', 10); s.cyl(DARK, 0, 0, 0, 0.26, 0.03, 'dark', 20); [s.f_chair(0, math.sin(a) * 0.72, math.cos(a) * 0.72, a + PI, (TEAL, 0xc87a3a, 0x3a5a7a)[v % 3]) for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4)]; s.cyl(0xd8a03a, 0.12, 0.755, 0.05, 0.04, 0.1, 'paint', 12)
    def f_tablelong(s, v): s.b('wood', WOOD, 0, 0.71, 0, 3.2, 0.05, 1.05, 0.02); [s.b('wood', WOOD2, e * 1.35, 0, 0, 0.1, 0.71, 0.8) for e in (-1, 1)]; [s.f_chair(0, -1.2 + i * 0.6, e * 0.8, PI if e > 0 else 0, 0x5a3a24) for i in range(5) for e in (-1, 1)]; [s.cyl(WHITE, -1.1 + i * 0.75, 0.76, (i % 2) * 0.3 - 0.15, 0.1, 0.015, 'trim', 16) for i in range(4)]
    def f_sofa(s, v): h = (0x3a5a6a, 0x6a3a2a, 0x4a5a44)[v % 3]; s.b('leather', h, 0, 0.1, 0, 1.96, 0.3, 0.82, 0.05); [s.b('leather', h, e * 0.42, 0.36, 0.06, 0.82, 0.14, 0.66, 0.05) for e in (-1, 1)]; s.b('leather', h, 0, 0.35, -0.33, 1.96, 0.45, 0.17, 0.06); [s.b('leather', h, e * 0.92, 0.2, 0, 0.16, 0.42, 0.82, 0.05) for e in (-1, 1)]
    def f_tv(s, v): s.b('dark', DARK, 0, 1.55, 0.03, 1.1, 0.65, 0.05); s.b('screen', 0x4a8aa8, 0, 1.58, 0.057, 1.04, 0.59, 0.004, 0)
    def f_board(s, v): s.b('trim', WHITE, 0, 1.0, 0.03, 2.4, 1.15, 0.03); s.b('wood', WOOD2, 0, 0.96, 0.05, 2.5, 0.04, 0.09); [s.b('paint', h, -0.8 + i * 0.5, 1.3 + (i % 2) * 0.35, 0.047, 0.4, 0.02, 0.004, 0) for i, h in enumerate((BLUE, RED, DARK, BLUE))]
    def f_lectern(s, v): s.b('wood', WOOD2, 0, 0, 0, 0.5, 1.0, 0.36); s.b('wood', WOOD, 0, 1.0, 0, 0.6, 0.05, 0.45)
    def f_pupils(s, v): [s.f_chair(0, -0.9 + i * 0.6, 0, 0, BLUE) for i in range(4)]
    def f_reception(s, v): s.b('wood', WOOD, 0, 0, 0.5, 3.6, 1.02, 0.08); s.b('stone', 0xe4e0d6, 0, 1.02, 0.44, 3.7, 0.05, 0.4, 0.015); s.b('wood', WOOD, -1.76, 0, 0, 0.08, 1.02, 1.1); s.b('wood', WOOD, 1.76, 0, 0, 0.08, 1.02, 1.1); s.b('wood', WOOD2, 0, 0.7, 0.1, 3.4, 0.04, 0.6); s.b('trim', TEAL, 0, 0.3, 0.545, 3.6, 0.16, 0.012, 0); [s.b('dark', DARK, x, 0.86, 0.12, 0.5, 0.32, 0.03) or s.b('screen', 0x5a9aa8, x, 0.88, 0.1, 0.46, 0.28, 0.004, 0) or s.f_chair(0, x, -0.45, 0) for x in (-0.95, 0.95)]
    def f_pharmacy(s, v): s.b('paint', PALE, 0, 0, 0, 3.4, 1.05, 0.55); s.b('stone', 0x54585a, 0, 1.05, 0, 3.44, 0.04, 0.62); s.b('glass', 0xa8c8d0, 0, 1.09, 0.2, 3.4, 0.5, 0.015, 0); s.b('dark', DARK, -0.9, 1.09, -0.1, 0.36, 0.26, 0.3); s.b('trim', TEAL, 0, 0.7, 0.28, 3.4, 0.14, 0.012, 0)
    def f_washer(s, v): s.b('paint', WHITE, 0, 0.02, 0, 0.72, 0.87, 0.66, 0.02); s.turn(s.n, 'chrome', STEEL, (0, 0.46, 0.33), (0, 0, 1), [(0.24, 0), (0.24, 0.03), (0.18, 0.035)], 22); s.turn(s.n, 'visor', 0x2a3a44, (0, 0.46, 0.345), (0, 0, 1), [(0.18, 0), (0.001, 0.04)], 20); s.b('dark', DARK, 0, 0.76, 0.332, 0.6, 0.08, 0.006, 0)
    def f_rack(s, v): s.b('dark', 0x24272b, 0, 0, 0, 0.78, 2.0, 0.66); [s.b('paint', 0x3a4046, 0, 0.12 + i * 0.2, 0.332, 0.66, 0.16, 0.008, 0) for i in range(9)]; [s.b('led', (0x40e080, 0xf0a030, 0x40a0f0)[(i + v) % 3], -0.26 + (i % 3) * 0.05, 0.19 + i * 0.2, 0.338, 0.02, 0.02, 0.006, 0) for i in range(9)]
    def f_treadmill(s, v): s.b('dark', DARK, 0, 0.08, 0.1, 0.7, 0.12, 1.65, 0.03); s.b('rubber', 0x2a2c2e, 0, 0.2, 0.15, 0.5, 0.01, 1.45, 0); [s.tube(STEEL, (e * 0.36, 0.2, -0.65), (e * 0.36, 1.2, -0.85), 0.03, 'chrome', 8) or s.tube(STEEL, (e * 0.36, 1.1, -0.82), (e * 0.36, 0.95, -0.25), 0.02) for e in (-1, 1)]; s.b('dark', DARK, 0, 1.15, -0.88, 0.8, 0.3, 0.1, 0.03); s.b('screen', 0x5a9aa8, 0, 1.22, -0.825, 0.4, 0.16, 0.006, 0)
    def f_press(s, v): s.b('leather', RED, 0, 0.4, 0.1, 0.3, 0.09, 1.3, 0.03); [s.tube(DARK, (e * 0.5, 0, -0.55), (e * 0.5, 1.3, -0.6), 0.03, 'dark', 8) for e in (-1, 1)]; [s.tube(DARK, (e * 0.12, 0, z), (e * 0.12, 0.4, z), 0.025, 'dark') for e in (-1, 1) for z in (-0.4, 0.6)]; s.tube(STEEL, (-0.95, 1.16, -0.52), (0.95, 1.16, -0.52), 0.015); [s.turn(s.n, 'rubber', 0x1c1d1f, (e * x, 1.16, -0.52), (e, 0, 0), [(0.03, 0), (0.22, 0), (0.22, 0.05), (0.03, 0.05)], 20) for e in (-1, 1) for x in (0.68, 0.75)]
    def f_dumbbells(s, v): [s.b('dark', DARK, 0, y, z, 1.56, 0.04, 0.2) for y, z in ((0.3, 0.08), (0.65, -0.08))]; [s.b('dark', DARK, e * 0.76, 0, 0, 0.05, 0.75, 0.4) for e in (-1, 1)]; [s.turn(s.n, 'rubber', 0x26282b, (-0.6 + i * 0.3, y + 0.1, z + d), (0, 0, 1), [(0.055, 0), (0.06, 0.02), (0.055, 0.09)], 8) for i in range(5) for y, z in ((0.3, 0.06), (0.65, -0.1)) for d in (-0.1, 0.05)]
    def f_turnout(s, v):
        s.b('dark', DARK, 0, 1.75, -0.2, 1.2, 0.05, 0.3); [s.b('dark', DARK, e * 0.58, 0, -0.2, 0.04, 2.0, 0.34) for e in (-1, 0, 1)]
        for x in (-0.29, 0.29): s.loft(s.n, 'cloth', 0x2c2a24, [(-0.3, 0.75, 1.55, 0.2), (-0.17, 0.65, 1.6, 0.24), (-0.02, 0.7, 1.55, 0.2)], 1, 12, at=x); [s.b('trim', YEL, x, y, -0.14, 0.47, 0.05, 0.31, 0.02) for y in (0.8, 1.15)]; s.turn(s.n, 'paint', (RED, YEL)[v % 2], (x, 1.8, -0.15), (0, 1, 0), [(0.19, 0), (0.15, 0.03), (0.13, 0.1), (0.001, 0.17)], 16); [s.b('rubber', 0x1a1b1d, x + e * 0.09, 0.02, -0.1, 0.12, 0.34, 0.24, 0.04) for e in (-1, 1)]
    def f_hoses(s, v): [s.b('paint', RED, e * 0.78, 0, 0, 0.06, 1.8, 0.45) for e in (-1, 1)]; [s.b('paint', RED, 0, y, 0, 1.5, 0.04, 0.42) for y in (0.1, 0.68, 1.26)]; [s.turn(s.n, 'cloth', (0xd8c8a0, 0xc83a2a, 0xe0b040)[(i + k) % 3], (-0.5 + i * 0.5, 0.36 + k * 0.58, -0.07), (0, 0, 1), [(0.05, 0), (0.2, 0), (0.2, 0.14), (0.05, 0.14)], 20) for i in range(3) for k in range(3)]
    def f_plant(s, v):
        s.turn(s.n, 'trim', (WHITE, 0xb86a4a)[v % 2], (0, 0, 0), (0, 1, 0), [(0.14, 0), (0.2, 0.36), (0.17, 0.36), (0.16, 0.3)], 18); rnd = random.Random(v)
        for i in range(16): a = i * 2.4; L = rnd.uniform(0.45, 0.8); c, q = math.cos(a), math.sin(a); s.mesh(s.n, 'cloth', rnd.choice((GREEN, 0x4f8a44, 0x2f6a3c)), [(0, 0.34, 0), (c * L * 0.3 - q * 0.05, 0.4 + L * 0.7, q * L * 0.3 + c * 0.05), (c * L * 0.75, 0.42 + L * 0.72, q * L * 0.75), (c * L * 0.3 + q * 0.05, 0.4 + L * 0.7, q * L * 0.3 - c * 0.05)], [(0, 1, 2, 3)], solid=0.004)
    def f_extinguisher(s, v): s.cyl(RED, 0, 0.75, 0.1, 0.075, 0.42, 'paint', 16); s.turn(s.n, 'dark', DARK, (0, 1.17, 0.1), (0, 1, 0), [(0.07, 0), (0.03, 0.05), (0.03, 0.1)], 12); s.b('dark', DARK, 0, 1.24, 0.13, 0.03, 0.03, 0.14)
    def f_bulletin(s, v): s.b('wood', WOOD2, 0, 1.2, 0.02, 1.3, 0.85, 0.03); s.b('cloth', 0xb89868, 0, 1.24, 0.037, 1.22, 0.77, 0.006, 0); [s.b('cloth', h, -0.42 + (i % 3) * 0.4, 1.3 + (i // 3) * 0.36, 0.043, 0.26, 0.3, 0.004, 0) for i, h in enumerate((WHITE, 0xe8d890, 0xa8c8d8, 0xe0a898, WHITE, 0xb8d8a8))]
    def f_microscope(s, v): s.f_counter(v); s.b('dark', DARK, -0.45, 0.92, 0, 0.18, 0.03, 0.24); s.b('paint', PALE, -0.45, 0.95, -0.08, 0.07, 0.28, 0.08); s.tube(DARK, (-0.45, 1.2, -0.05), (-0.45, 1.32, 0.12), 0.03, 'dark', 10); s.tube(DARK, (-0.45, 1.05, 0.02), (-0.45, 1.2, 0.0), 0.025, 'dark', 10); [s.tube(h, (0.02 + i * 0.06, 0.96, -0.18), (0.02 + i * 0.06, 1.1, -0.18), 0.012, 'glass') for i, h in enumerate((0xd84a3a, 0x3a8ad8, 0xe0c040, 0x6ac06a))]
    def f_xray(s, v): s.b('trim', WHITE, 0, 1.35, 0.03, 1.1, 0.6, 0.05); s.b('tube', 0xd8ecf4, 0, 1.39, 0.057, 1.02, 0.52, 0.004, 0); [s.b('dark', 0x22303a, e * 0.26, 1.43, 0.061, 0.36, 0.44, 0.003, 0) for e in (-1, 1)]
def shell(s, P, fire):
    top = P['top']; out1, out2, trim, trim2 = (BRICK, CREAM, RED, 0x8a1a14) if fire else (0xd8d4c8, WHITE, TEAL, TEAL2); R = P['rooms']
    for w, L in zip(P['walls'], P['pieces']):
        x = w['axis'] == 'x'; c = w['c']; o = w['side']                     # which way is out: -1 or 1
        for b in L:
            if w['out']:
                A, B = list(b), list(b); k = 0 if x else 2; A[k + 3] = c; B[k] = c; ext, inn = (A, B) if o < 0 else (B, A); s.n = 'body'; band = 0.9 if not fire else 1.0
                for y0, y1, h in ((-0.4, band, out1), (band, 99, out2)):
                    q = list(ext); q[1], q[4] = max(b[1], y0), min(b[4], y1); q[1] < q[4] and s.slab('brick' if fire and h == BRICK else 'wall', h, q, 1.6)
                s.n = 'inside'; q = list(inn); q[4] = min(q[4], w['top']); q[1] < q[4] and s.slab('wall', 0xf0ebe0, q, 1.3)
                if b[4] > w['top']: q = list(inn); q[1] = max(q[1], w['top'] + 0.3); s.n = 'body'; s.slab('wall', out2, q, 3)
            else: s.n = 'inside'; s.slab('wall', 0xf0ebe0, b, 1.3)
            if b[1] < 0.05 and b[4] > 1.2 and not (w['out'] and w['top'] > 5):                                   # a painted dado inside, where the wall reaches the floor
                s.n = 'inside'
                for e in ((-o,) if w['out'] else (-1, 1)): q = list(b); k = 0 if x else 2; f = c + e * (w['t'] / 2); q[k], q[k + 3] = sorted((f, f + e * 0.008)); q[1], q[4] = 0.05, 0.16; s.slab('trim', trim, q, 9); q = list(q); q[1], q[4] = 1.08, 1.14; s.slab('trim', trim, q, 9)
        if w['out']:
            s.n = 'body'; h = w['t'] / 2; q0 = c + o * h
            def strip(y0, y1, d, col, m='trim', u0=w['u0'] - w['e0'], u1=w['u1'] + w['e1']): a, b = sorted((q0, q0 + o * d)); s.slab(m, col, [a, y0, u0 - (d if w['e0'] > 0 else 0), b, y1, u1 + (d if w['e1'] > 0 else 0)] if x else [u0, y0, a, u1, y1, b], 4)
            strip(w['top'] + 0.05, w['top'] + 0.42, 0.09, trim); strip(w['top'] + 0.86, w['top'] + 1.0, 0.07, trim2)
            if not any(op['kind'] in ('door', 'glass', 'bay', 'back') for op in w['ops']): strip(-0.4, 0.22, 0.05, CONC, 'concrete')
        for op in w['ops']:
            u0, u1, y0, y1, kind = op['u'] - op['w'] / 2, op['u'] + op['w'] / 2, op['y0'], op['y1'], op['kind']; h = w['t'] / 2
            def fr(a, b, y0, y1, d0, d1, col, m='trim'): p, q = sorted((c + d0, c + d1)); s.bx(m, col, *([p, y0, a, q, y1, b] if x else [a, y0, p, b, y1, q]), bevel=0.006)
            if kind in ('window', 'high'):
                s.n = 'body'; fr(u0, u1, y0, y1, -0.01, 0.01, 0x3a4c54, 'glass'); e = o or 1; [fr(a, b, p, q, e * (h - 0.09), e * (h - 0.02), WHITE, 'paint') for a, b, p, q in ((u0, u0 + 0.06, y0, y1), (u1 - 0.06, u1, y0, y1), (u0, u1, y0, y0 + 0.06), (u0, u1, y1 - 0.06, y1), ((u0 + u1) / 2 - 0.025, (u0 + u1) / 2 + 0.025, y0, y1))]; fr(u0 - 0.1, u1 + 0.1, y0 - 0.08, y0, e * h, e * (h + 0.1), CONC, 'concrete')
                if kind == 'window' and not fire: fr(u0 - 0.15, u1 + 0.15, y1 + 0.08, y1 + 0.14, e * h, e * (h + 0.55), trim)
                if kind == 'window' and fire: fr(u0 - 0.1, u1 + 0.1, y1, y1 + 0.16, e * h, e * (h + 0.07), CONC, 'concrete')
            elif kind in ('door', 'glass'):
                s.n = 'inside'; [fr(a, b, p, q, -h - 0.03, h + 0.03, WHITE if kind == 'glass' else trim2, 'paint') for a, b, p, q in ((u0, u0 + 0.06, 0.03, y1), (u1 - 0.06, u1, 0.03, y1), (u0, u1, y1 - 0.07, y1))]
                if op['w'] > 2.9 and kind == 'door': continue
                n = 2 if op['w'] > 1.55 else 1; leaf = (op['w'] - 0.12) / n; e = -(o or 1)
                for i in range(n):                                           # a leaf standing open, flat against the wall's side
                    hu = u0 + 0.06 if i == 0 else u1 - 0.06; p, q = sorted((c + e * h, c + e * (h + leaf * 0.94))); a, b = sorted((hu, hu + (0.045 if i == 0 else -0.045)))
                    if kind == 'glass': s.bx('glass', 0x4a6068, *([p, 0.06, a, q, y1 - 0.1, b] if x else [a, 0.06, p, b, y1 - 0.1, q]), bevel=0); [s.bx('chrome', STEEL, *([p, v0, a - 0.01, q, v1, b + 0.01] if x else [a - 0.01, v0, p, b + 0.01, v1, q]), bevel=0.004) for v0, v1 in ((0.05, 0.16), (y1 - 0.18, y1 - 0.09))]
                    else: s.bx('wood', (WOOD if fire else 0x7aa09a), *([p, 0.05, a, q, y1 - 0.09, b] if x else [a, 0.05, p, b, y1 - 0.09, q]), bevel=0.006); m = p if e < 0 else q; [s.bx('chrome', STEEL, *([m - (0.12 if e > 0 else -0.04), 1.0, a - 0.04, m - (0.04 if e > 0 else -0.12), 1.04, b + 0.04] if x else [a - 0.04, 1.0, m - (0.12 if e > 0 else -0.04), b + 0.04, 1.04, m - (0.04 if e > 0 else -0.12)]), bevel=0.004)]
            elif kind in ('bay', 'back'):
                s.n = 'body'; e = -(o or 1); [fr(a, b, p, q, -h - 0.08, h + 0.08, RED) for a, b, p, q in ((u0 - 0.2, u0, 0, y1 + 0.2), (u1, u1 + 0.2, 0, y1 + 0.2), (u0 - 0.2, u1 + 0.2, y1, y1 + 0.25))]
                for i in range(5): fr(u0 + 0.1, u1 - 0.1, y1 - 0.06 + i * 0.07, y1 + 0.0 + i * 0.07, e * (h + 0.1 + i * 0.75), e * (h + 0.8 + i * 0.75), RED if i % 2 == 0 else WHITE, 'paint')      # the door rolled up under the roof
                [fr(u, u + 0.06, 0.05, y1, e * h, e * (h + 0.08), STEEL, 'chrome') for u in (u0 + 0.02, u1 - 0.08)]; [fr(u - 0.12, u + 0.12, 0, 1.1, o * (h + 0.25), o * (h + 0.5), YEL, 'paint') for u in (u0 - 0.3, u1 + 0.3)] if kind == 'bay' else None
    for r in R:
        H = r.get('h', top); m, h = FLOOR.get(r['t'] if r['t'] != 'class' else 'class_', ('tile', 0xccd0c8)); b = (r['x0'], -0.3, r['z0'], r['x1'], 0.05, r['z1']); s.n = 'inside'; s.slab(m, h, b, 1.5)
        s.slab('plaster' if r['t'] != 'bays' else 'concrete', 0xf4f2ec if r['t'] != 'bays' else 0xa8a69e, (r['x0'], H, r['z0'], r['x1'], H + 0.1, r['z1']), 1.8); s.n = 'body'; s.slab('concrete', 0x8a8c88, (r['x0'], H + 0.1, r['z0'], r['x1'], H + 0.3, r['z1']), 4)
    s.n = 'inside'
    for x, y, z, k, _ in P['lamps']: s.box('inside', 'tube', 0xfff8e8, (x, y + 0.06, z), (1.2, 0.05, 0.28), 0); s.box('inside', 'paint', 0xc8ccd0, (x, y + 0.09, z), (1.28, 0.04, 0.36), 0.01)
def things(s, P):
    s.n = 'inside'
    for t in P['things']: s.at(t['x'], 0.05, t['z'], t['q'] * PI / 2, getattr(s, 'f_' + t['k']), t['v'])
def tree(s, x, z, h=5, rnd=random.Random(4)):
    s.pipe('body', 'wood', WOOD2, [(x, -0.2, z), (x + 0.1, h * 0.35, z), (x - 0.05, h * 0.62, z + 0.05)], [0.17, 0.12, 0.07], 9, 4)
    for i in range(7): a = i * 2.4; q = h * 0.2 * (0.5 + (i % 3) * 0.3); s.turn('body', 'cloth', rnd.choice((0x3f6a34, 0x4a7a3c, 0x365c30)), (x + math.cos(a) * q, h * (0.52 + 0.06 * (i % 4)), z + math.sin(a) * q), (rnd.uniform(-0.2, 0.2), 1, rnd.uniform(-0.2, 0.2)), [(0.001, 0), (h * 0.13, h * 0.03), (h * 0.18, h * 0.11), (h * 0.12, h * 0.2), (0.001, h * 0.24)], 9, angle=20)
def hedge(s, x0, z0, x1, z1, h=0.55): s.slab('concrete', CONC, (x0, -0.3, z0, x1, 0.18, z1), 5); s.slab('cloth', 0x4a7438, (x0 + 0.1, 0.1, z0 + 0.1, x1 - 0.1, h, z1 - 0.1), 0.7, 0.06)
def line(s, x0, z0, x1, z1, h=WHITE): s.slab('paint', h, (x0, 0.0, z0, x1, 0.052, z1), 9)
def fire(s, P):
    F = P['fire']; shell(s, F, True); things(s, F); s.n = 'body'; w, d = F['w'] / 2, F['d'] / 2; bay = next(r for r in F['rooms'] if r['t'] == 'bays'); bx0, bx1, bz1 = bay['x0'], bay['x1'], bay['z1']
    s.slab('brick', 0xa08a76, (-w, -0.3, -d, w, 0.02, d), 3); s.slab('concrete', 0x9c9a94, (bx0 - 0.4, -0.3, bz1, bx1 + 0.4, 0.035, d), 2); s.slab('concrete', 0x9c9a94, (bx0 - 0.4, -0.3, -d, bx1 + 0.4, 0.035, bay['z0']), 2)
    for q in P['BAYS']:
        for e in (-1, 1): line(s, q['x'] + e * 1.7 - 0.06, bay['z0'] + 0.4, q['x'] + e * 1.7 + 0.06, d - 0.6, YEL)
        s.n = 'inside'; s.slab('dark', DARK, (q['x'] - 0.2, 0.03, bay['z0'] + 1, q['x'] + 0.2, 0.054, bz1 - 1), 9); s.n = 'body'
    # the tower where the hoses dry, the sign over the engines, a flag, the covered way in, the patio behind the kitchen
    lob = next(r for r in F['rooms'] if r['n'] == 'LOBBY'); tx = bx1 + 1.4; s.slab('brick', BRICK, (tx - 1.4, 0, bz1 - 3.1, tx + 1.4, 12, bz1 - 0.3), 1.6) if False else None
    s.slab('wall', RED, (bx0 - 0.1, 5.05, bz1 + 0.14, bx1 + 0.1, 6.15, bz1 + 0.34), 3); s.bx('trim', WHITE, bx0 + 0.1, 5.12, bz1 + 0.34, bx1 - 0.1, 6.08, bz1 + 0.36, 0)
    x0, x1, z0, z1 = lob['x0'], lob['x1'], lob['z1'], d - 0.6; s.slab('trim', RED, (x0 - 0.2, 3.0, z0 + 0.1, x1 + 0.2, 3.3, z1), 3); s.slab('trim', WHITE, (x0 - 0.1, 2.93, z0 + 0.1, x1 + 0.1, 3.0, z1 - 0.1), 3); s.slab('stone', 0xb8b4aa, (x0, -0.3, z0, x1, 0.05, z1), 2)
    for x in (x0 + 0.1, x1 - 0.1): s.slab('brick', BRICK, (x - 0.25, 0, z1 - 0.7, x + 0.25, 3.0, z1 - 0.2), 1.2); hedge(s, x - 0.35, z0 + 0.4, x + 0.35, z1 - 1.1)
    s.cyl(CONC, x0 - 2.4, 0, z1 - 1, 0.4, 0.4, 'concrete', 16); s.tube(WHITE, (x0 - 2.4, 0.3, z1 - 1), (x0 - 2.4, 9, z1 - 1), 0.05, 'paint', 10); s.mesh('body', 'cloth', RED, [(x0 - 2.4 - i * 0.22, 8.8 - (j * 0.55) - 0.05 * math.sin(i), z1 - 1 + 0.12 * math.sin(i * 1.1)) for i in range(9) for j in range(3)], [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(8) for j in range(2)], solid=0.01)
    k = next(r for r in F['rooms'] if r['t'] == 'kitchen'); q = next(r for r in F['rooms'] if r['t'] == 'dining'); px0 = k['x1'] + 0.2; px1 = px0 + 3.6; s.slab('stone', 0xb0a898, (px0, -0.3, k['z0'], px1, 0.045, q['z1']), 1.4); [s.at(x, 0.045, z, 0, s.f_table, i) for i, (x, z) in enumerate(((px0 + 1.8, k['z0'] + 2), (px0 + 1.8, q['z1'] - 2)))]
    for a, b in (((px1, k['z0']), (px1, q['z1'])), ((px0 + 0.3, k['z0']), (px1, k['z0']))): n = 14; [s.tube(DARK, (a[0] + (b[0] - a[0]) * i / n, 0, a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * i / n, 1.7, a[1] + (b[1] - a[1]) * i / n), 0.018, 'iron') for i in range(n + 1)]; [s.tube(DARK, (a[0], y, a[1]), (b[0], y, b[1]), 0.022, 'iron') for y in (0.2, 1.6)]
    dz0 = min(r['z0'] for r in F['rooms']); hedge(s, -9 + 14.6, dz0 - 0.2, w - 0.8, dz0 + 0.9) if False else None
    for x, z in ((w - 2.2, d - 3), (w - 2.2, d - 12), (w - 2.4, -4), (w - 2.2, -d + 3), (-1.5, -d + 2.4) if False else (w - 6, -d + 3)): tree(s, x, z, 5.4)
    s.slab('cloth', GRASS, (bx1 + 0.8, -0.3, z1 - 7.5, x0 - 0.9, 0.05, z1 + 0.4), 2) if x0 - bx1 > 2 else None; s.b('paint', PALE, bx0 + 6, 6.3, -2, 2.2, 1.1, 1.4); [s.turn('body', 'dark', DARK, (bx0 + 5.5 + i, 7.41, -2), (0, 1, 0), [(0.4, 0), (0.4, 0.04), (0.001, 0.05)], 18) for i in (0, 1)]
    s.turn('body', 'paint', 0x2f3338, (6, 3.7, 2), (0, 1, 0), [(0.9, 0), (0.95, 0.1), (0.95, 1.5), (0.5, 1.75), (0.001, 1.8)], 22); s.tube(STEEL, (bx1 - 1, 6.3, bz1 - 2), (bx1 - 1, 12.5, bz1 - 2), 0.05); [s.tube(STEEL, (bx1 - 1.7 + i * 0.12, 9 + i, bz1 - 2), (bx1 - 0.3 - i * 0.12, 9 + i, bz1 - 2), 0.018) for i in range(4)]
    s.turn('body', 'red', 0xff3020, (bx0 + 1, 6.96, bz1 - 0.2), (0, 1, 0), [(0.16, 0), (0.16, 0.2), (0.001, 0.28)], 14); s.turn('body', 'red', 0xff3020, (bx1 - 1, 6.96, bz1 - 0.2), (0, 1, 0), [(0.16, 0), (0.16, 0.2), (0.001, 0.28)], 14)
def hospital(s, P):
    H = P['hospital']; shell(s, H, False); things(s, H); s.n = 'body'; w, d = H['w'] / 2, H['d'] / 2; C, R = P['COURT'], H['rooms']; rnd = random.Random(8); by = lambda n: next(r for r in R if r['n'] == n)
    ent = next(r for r in R if r['t'] == 'entry'); wm = by('WC, MEN'); L = by('LECTURE HALL'); front = ent['z1']; we = by('DIRECTOR'); ea = by('CASH DESK'); south = we['z1']; side = -we['x0']
    s.slab('cloth', GRASS, (-w, -0.3, -d, w, 0.0, 6.6), 4); s.slab('asphalt', ASPH, (-w, -0.3, 6.6, w, 0.012, d), 4); s.slab('brick', 0xa89c8a, (-side - 1.8, -0.3, 6.0, side + 1.8, 0.03, south + 1.8), 2.4); s.slab('brick', 0xa89c8a, (L['x0'] - 1.6, -0.3, south, -L['x0'] + 1.6, 0.032, front + 1.6), 2.4); s.slab('brick', 0xa89c8a, (-5.4, -0.3, front, 5.4, 0.034, d), 2)
    # the round garden: four beds of grass, a cross of paving, the walk with its roof on posts
    n = 48; pt = lambda a, r, y: (C['x'] + math.sin(a) * r, y, C['z'] + math.cos(a) * r); cz0, cz1 = by('LABORATORY')['z1'], by('WARD 1')['z1'] ; south0 = by('EYES')['z0']
    s.slab('stone', 0xc0b8a8, (-11.2, -0.3, cz0, 11.2, 0.035, south0), 2.2)
    for q in range(4):
        a0, a1 = q * PI / 2 + 0.17, (q + 1) * PI / 2 - 0.17; m = 12; r = C['in'] - 0.35; V = [pt(a0 + PI / 4 - 0.17 if False else (q + 0.5) * PI / 2, 1.9, 0.11)] + [pt(a0 + (a1 - a0) * i / m, r, 0.11) for i in range(m + 1)]; s.mesh('body', 'cloth', GRASS, V, [(0, i + 1, i + 2) for i in range(m)], angle=60); E = [pt(a0 + (a1 - a0) * i / m, r, 0.06) for i in range(m + 1)]; s.pipe('body', 'concrete', CONC, [V[0], *E, V[0]], 0.09, 5, 1); c = (q + 0.5) * PI / 2; tree(s, *(pt(c, 5.2, 0)[0::2]), 4.4); [s.turn('body', 'cloth', rnd.choice((0xd84a6a, 0xe8b83a, 0xf0ece0, 0x4a7a3c)), pt(c + rnd.uniform(-0.45, 0.45), rnd.uniform(3.2, 7.2), 0.1), (0, 1, 0), [(0.16, 0), (0.24, 0.12), (0.12, 0.28), (0.001, 0.32)], 8) for _ in range(12)]
    for y0, y1, r0, r1, h, m in ((3.1, 3.32, C['in'] - 0.1, C['out'], WHITE, 'wall'), (3.32, 3.44, C['in'] - 0.35, C['out'] + 0.15, TEAL, 'trim')):
        V = [pt(TAU * i / n, r, y) for i in range(n) for r, y in ((r0, y0), (r1, y0), (r1, y1), (r0, y1))]; s.mesh('body', m, h, V, [(4 * i + k, 4 * i + (k + 1) % 4, 4 * ((i + 1) % n) + (k + 1) % 4, 4 * ((i + 1) % n) + k) for i in range(n) for k in range(4)], angle=30)
    for i in range(C['posts']): x, _, z = pt((i + 0.5) / C['posts'] * TAU, C['in'] + 0.25, 0); s.cyl(WHITE, x, 0, z, 0.15, 3.1, 'wall', 14); s.cyl(TEAL, x, 0, z, 0.19, 0.25, 'trim', 14)
    for x0, z0, x1, z1 in ((-3.6, south0 - 3.3, 3.6, south0 + 0.1), (-8.2, cz0 - 0.1, -4.8, cz0 + 4.4), (4.8, cz0 - 0.1, 8.2, cz0 + 4.4)): s.slab('wall', WHITE, (x0, 3.06, z0, x1, 3.27, z1), 2); s.slab('trim', TEAL, (x0 - 0.05, 3.27, z0, x1 + 0.05, 3.4, z1), 3)
    for i in range(6): a = i * TAU / 6 + 0.4; x, _, z = pt(a, C['out'] - 0.7, 0); s.at(x, 0.035, z, a + PI, s.f_bench, i)
    # the two small gardens of the south band: a pond in one, a playground in the other
    g0, g1 = by('BONES')['x0'], by('EYES')['x0']; z0, z1 = by('RECORDS')['z0'], by('SOCIAL WORK')['z1']
    for e in (-1, 1): a, b = sorted((e * g0, e * g1)); s.slab('cloth', GRASS, (a + 0.1, -0.3, z0 + 0.1, b - 0.1, 0.05, z1 - 0.1), 2)
    cx, cz = (g0 + g1) / 2, (z0 + z1) / 2; s.turn('body', 'stone', 0xc8c0b0, (cx, 0, cz), (0, 1, 0), [(1.6, 0), (1.6, 0.42), (1.35, 0.42), (1.35, 0.3)], 32); s.turn('body', 'visor', 0x3a8ab0, (cx, 0.32, cz), (0, 1, 0), [(1.36, 0), (0.001, 0.001)], 28); s.turn('body', 'stone', 0xc8c0b0, (cx, 0.1, cz), (0, 1, 0), [(0.2, 0), (0.12, 0.6), (0.5, 0.75), (0.001, 0.7)], 20); [tree(s, cx + e * 3.6, cz + 1.4, 3.6) for e in (-1, 1)]
    px = -cx; [s.tube(h, (px - 3.4, 0, cz - 1.6), (px - 2.6, 2.1, cz - 1.6), 0.04, 'paint', 8) or s.tube(h, (px - 1.8, 0, cz - 1.6), (px - 2.6, 2.1, cz - 1.6), 0.04, 'paint', 8) for h in (RED,)]; s.tube(RED, (px - 2.6, 2.1, cz - 1.6), (px - 2.6, 2.1, cz + 1.2), 0.04, 'paint', 8); [s.tube(RED, (px - 2.6 + e * 0.8, 0, cz + 1.2), (px - 2.6, 2.1, cz + 1.2), 0.04, 'paint', 8) for e in (-1, 1)]
    for z in (cz - 0.9, cz + 0.4): [s.tube(STEEL, (px - 2.6, 2.1, z + e * 0.2), (px - 2.6, 0.55, z + e * 0.2), 0.008) for e in (-1, 1)]; s.b('paint', BLUE, px - 2.6, 0.5, z, 0.22, 0.04, 0.46)
    s.b('paint', YEL, px + 1.4, 1.35, cz - 1.5, 0.9, 0.06, 0.9); [s.tube(YEL, (px + 1.4 + a * 0.42, 0, cz - 1.5 + b * 0.42), (px + 1.4 + a * 0.42, 2.1, cz - 1.5 + b * 0.42), 0.035, 'paint', 8) for a in (-1, 1) for b in (-1, 1)]; s.mesh('body', 'paint', RED, [(px + 1.4 + e * 0.3, y, z) for y, z in ((1.4, cz - 1.05), (0.7, cz + 0.1), (0.25, cz + 0.9), (0.2, cz + 1.4)) for e in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(3)], solid=0.04)
    # the way in: a canopy on four posts, flower beds beside the hall; the canopy of the emergency; the drive with its fountain
    s.slab('wall', WHITE, (-5.2, 3.5, front - 0.2, 5.2, 3.75, front + 5.4), 2); s.slab('trim', TEAL, (-5.3, 3.75, front - 0.2, 5.3, 4.05, front + 5.5), 3); [s.slab('wall', WHITE, (x - 0.25, 0, z - 0.25, x + 0.25, 3.5, z + 0.25), 1.4) or s.slab('stone', STONE, (x - 0.34, 0, z - 0.34, x + 0.34, 0.5, z + 0.34), 2) for x in (-4.7, 4.7) for z in (front + 0.5, front + 5)]
    for e in (-1, 1): hedge(s, *sorted((e * (ent['x1'] + 0.35), e * (-L['x1'] - 0.35)))[:1], ent['z0'] + 0.4, sorted((e * (ent['x1'] + 0.35), e * (-L['x1'] - 0.35)))[1], front - 0.3, 0.7)
    em = by('OBSERVATION'); ex = max(r['x1'] for r in R if r.get('g') == 'emergency'); z0 = min(r['z0'] for r in R if r.get('g') == 'emergency'); s.slab('wall', WHITE, (ex, 3.1, z0 - 0.6, ex + 7, 3.35, z0 + 3.8), 2); s.slab('trim', RED, (ex, 3.35, z0 - 0.7, ex + 7.1, 3.8, z0 + 3.9), 3); [s.cyl(WHITE, ex + 6.4, 0, z, 0.16, 3.1, 'wall', 14) for z in (z0 - 0.1, z0 + 3.3)]
    z1 = by('SAMPLES')['z1']; s.slab('asphalt', ASPH, (ex, -0.3, z0 - 9, w, 0.02, z0 + 5), 3); s.slab('asphalt', ASPH, (17, -0.3, -d, w, 0.018, -d + 6), 3); Q = P['FOUNTAIN']; s.turn('body', 'asphalt', ASPH, (Q['x'], -0.2, Q['z']), (0, 1, 0), [(7.2, 0), (7.2, 0.225), (0.001, 0.226)], 36); s.slab('asphalt', ASPH, (Q['x'], -0.3, -d + 5, Q['x'] + 7, 0.019, Q['z']), 3); s.slab('asphalt', ASPH, (w - 7, -0.3, -d, w, 0.016, d), 4)
    s.turn('body', 'stone', 0xc8c0b0, (Q['x'], 0, Q['z']), (0, 1, 0), [(3.0, 0), (3.0, 0.5), (2.7, 0.5), (2.7, 0.35)], 40); s.turn('body', 'visor', 0x3a8ab0, (Q['x'], 0.4, Q['z']), (0, 1, 0), [(2.71, 0), (0.001, 0.001)], 32); s.turn('body', 'stone', 0xc8c0b0, (Q['x'], 0.1, Q['z']), (0, 1, 0), [(0.4, 0), (0.22, 0.9), (1.1, 1.15), (1.15, 1.22), (0.2, 1.15), (0.14, 1.8), (0.55, 1.95), (0.001, 1.9)], 26)
    [s.tube(0xd8ecf4, (Q['x'] + math.cos(a) * 1.05, 1.3, Q['z'] + math.sin(a) * 1.05), (Q['x'] + math.cos(a) * 1.9, 0.42, Q['z'] + math.sin(a) * 1.9), 0.02, 'glass', 5) for a in (TAU * i / 12 for i in range(12))]
    # terraces of the wards and of the cafeteria, and what stands on them
    i1, r1 = by('ISOLATION 1'), by('ROOM 1'); caf = by('CAFETERIA'); s.slab('stone', 0xc0b8a8, (i1['x0'], -0.3, r1['z0'], r1['x0'], 0.03, by('ROOM 5')['z1']), 2.4); tx = max(-i1['x0'], caf['x1'] + 9); s.slab('stone', 0xc0b8a8, (caf['x1'], -0.3, r1['z0'], tx, 0.03, caf['z1']), 2.4)
    [s.at(caf['x1'] + 1.9 + i * 3.1, 0.03, r1['z0'] + 2 + j * 3, 0.3 * i, s.f_table, i + j) for i in range(3) for j in range(5) if not (i == 0 and j in (2, 4))]; [s.at(i1['x0'] + 1.6, 0.03, z, 0, s.f_table, 1) for z in (r1['z0'] + 1.9, by('ROOM 5')['z1'] - 1.7)]; hedge(s, caf['x1'] + 0.3, r1['z0'] - 0.1, tx, r1['z0'] + 0.6); hedge(s, caf['x1'] + 0.3, caf['z1'] - 0.6, tx, caf['z1'] + 0.1); hedge(s, i1['x0'], r1['z0'], r1['x0'] - 1.6, r1['z0'] + 0.7)
    # the car parks: bays, arrows, trees; the lawn behind with its trees
    for e in (-1, 1):
        for i in range(9): x = e * (13.4 + i * 2.75); abs(x) < w - 7.4 and line(s, x - 0.05, south + 2.2, x + 0.05, south + 7)
        for i in range(8): z = 8.6 + i * 2.75; z < south + 1 and line(s, *sorted((e * (side + 2.2), e * (side + 7)))[:1], z - 0.05, sorted((e * (side + 2.2), e * (side + 7)))[1], z + 0.05)
        hedge(s, *sorted((e * 7.5, e * 34))[:1], d - 1.6, sorted((e * 7.5, e * 34))[1], d - 0.7); [tree(s, e * (9 + i * 6), d - 1.2, 5.2) for i in range(5)]
    for i in range(11): tree(s, -w + 3 + (i % 3) * 6.5 + rnd.uniform(-1, 1), -d + 5 + (i // 3) * 8 + rnd.uniform(-1, 1), rnd.uniform(4.6, 6.6))
    for x, z in ((36, -d + 11), (30, -d + 9), (w - 9, -d + 17)): tree(s, x, z, 5)
    # on the roofs: water tanks, cool air, a red-and-white sign board over the door
    for x, z in ((-14, -d + 14), (8, -d + 20), (-25, -2), (26, 0), (-20, 16), (22, 14)): s.b('paint', PALE, x, 3.9, z, 2.4, 1.2, 1.5); [s.turn('body', 'dark', DARK, (x - 0.55 + i * 1.1, 5.11, z), (0, 1, 0), [(0.42, 0), (0.42, 0.04), (0.001, 0.05)], 16) for i in (0, 1)]
    for x, z in ((-6, -d + 9), (18, -14), (-27, 18)): s.turn('body', 'paint', 0x2f3338, (x, 3.9, z), (0, 1, 0), [(1.0, 0), (1.05, 0.1), (1.05, 1.7), (0.5, 2.0), (0.001, 2.05)], 20)
    s.slab('wall', WHITE, (-6, 4.05, front + 4.9, 6, 5.75, front + 5.2), 3); s.slab('trim', TEAL, (-6.1, 5.75, front + 4.85, 6.1, 5.9, front + 5.25), 6)
VIEWS = dict(f1=('fire', (18, 15, 44), (-2, 1, 4), 26), f2=('fire', (-9, 3.4, 13.6), (-15, 1.4, -4), 15), f3=('fire', (8.6, 2.7, 16.6), (13, 1, 9), 14), f4=('fire', (1.9, 2.4, -22.4), (7.5, 1.4, -5), 16), f5=('fire', (6.8, 2.8, 5.6), (1.6, 0.9, -1.5), 13), h1=('hospital', (30, 26, 78), (0, 0, 18), 26), h2=('hospital', (0, 95, 60), (0, 0, -6), 30), h3=('hospital', (3.8, 2.9, 25.4), (-1, 1.3, 14), 15), h4=('hospital', (-22, 2.8, 0.6), (-30, 0.8, -3.6), 14), h5=('hospital', (5.8, 2.9, -30.2), (2.5, 0.9, -34.5), 13), h6=('hospital', (9.6, 2.6, -11), (-6, 1.6, 2), 17))
if __name__ == '__main__':
    folder, P, rest = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3:]; os.makedirs(folder, exist_ok=True); MAKE = dict(fire=fire, hospital=hospital)
    if rest[0] == 'join': out = {}; [out.update({f'{n}-{k}': v for k, v in pickle.load(open(f'{folder}/{n}.pkl', 'rb')).items() if not (k.startswith('in') and k.endswith('_lo'))}) for n in MAKE]; kit.write('public/models/civic.glb', out); print(list(out)); sys.exit()
    if rest[0] == 'look':
        import look
        done = None
        for v in rest[1:]:
            k, e, a, l = VIEWS[v]
            if k != done: s = Civic(); MAKE[k](s, P); s.floor = -20; s.coat2 = 0; done = k
            lamps = []
            if e[1] < 6:
                for x, y, z, *_ in P[k]['lamps']:
                    if math.hypot(x - a[0], z - a[2]) < 14: L = bpy.data.lights.new('t', 'POINT'); L.energy = 60; L.shadow_soft_size = 0.3; o = bpy.data.objects.new('t', L); o.location = kit.W((x, y - 0.35, z)); s.col.objects.link(o); lamps.append(o)
            look.shoot(s, f'{folder}/{v}.png', 0x888888, (960, 600), a, e, l); [bpy.data.objects.remove(o) for o in lamps]
        sys.exit()
    for k in rest: s = Civic(); s.zoned = k == 'hospital'; MAKE[k](s, P); s.reach = 1.0; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, dict(fire=9000, hospital=16000)[k], 8, 700000); pickle.dump(raw[0], open(f'{folder}/{k}.pkl', 'wb')); print(k, t, list(raw[0]), flush=True)
