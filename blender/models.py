# Everything that stands or moves in the game, built in Blender. Run: blender -b --factory-startup -P blender/models.py
import bpy, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import *
import bmesh
# ------------------------------------------------------------------ the two trucks of the player
def bed(t, b0, b1, bh, bw, sh, big):
    L = b1 - b0; mid = (b0 + b1) / 2; n = int(bw / .19)
    for i in range(n): t.box(-bw / 2 + (i + .5) * bw / n, bh - .03, mid, bw / n - .012, .06, L - .04, WOOD, .006)
    for z in [b0 + .1 + i * (L - .2) / (5 if big else 3) for i in range(6 if big else 4)]: t.box(0, bh - .12, z, bw - .1, .1, .07, CHASSIS, .01)
    for s in (-1, 1):
        t.box(s * bw / 2, bh + sh / 2, mid, .045, sh, L, NAVY, .012); t.box(s * (bw / 2 + .005), bh + sh - .02, mid, .075, .06, L + .03, YELLOW, .014)
        k = 7 if big else 5
        for i in range(k + 1): t.box(s * (bw / 2 + .028), bh + sh / 2 - .03, b0 + .03 + i * (L - .06) / k, .03, sh - .05, .05, NAVY, .008)
        for z in (b0 + .03, b1 - .03): t.box(s * (bw / 2 - .005), bh + .5, z, .06, 1.02, .06, STEEL, .012)
        t.pipe([(s * (bw / 2 + .06), bh - .02, b0 + .15), (s * (bw / 2 + .06), bh - .02, b1 - .15)], .014, STEEL)
    t.box(0, bh + sh / 2, b0, bw, sh, .045, NAVY, .012); t.box(0, bh + sh - .02, b0 - .005, bw + .03, .06, .07, YELLOW, .014); t.box(0, bh + sh / 2 + .2, b1, bw, sh + .4, .05, NAVY, .012)
    for i in range(5): t.box(-bw * .4 + i * bw * .2, bh + sh + .22, b1 - .03, .035, .36, .035, STEEL, .008)
    for s in (-1, 1): t.box(s * bw * .3, bh + sh - .1, b0 - .035, .05, .14, .03, STEEL, .008)
def lamps(name, pos, w, h, m, d=.05, r=.014):
    t = Thing(name)
    for x, y, z in pos: t.box(x, y, z, w, h, d, m, r, seg=3)
    t.done()
def tempo():
    t = Thing('tempo.body'); b0, b1, bh, bw = -2.25, .62, .82, 1.56
    # cab: sections from the back wall to the nose
    def sec(hw, y0, belt, top, tw, roof): return [(0, y0), (hw * .86, y0), (hw, y0 + .13), (hw * 1.0, belt - .06), (hw * .985, belt), (tw, top), (tw * .82, roof), (0, roof + .012)]
    S = [(.74, sec(.78, .42, 1.1, 1.72, .7, 1.84)), (.8, sec(.79, .42, 1.1, 1.74, .7, 1.86)), (.9, sec(.79, .42, 1.1, 1.74, .7, 1.87)), (1.36, sec(.79, .42, 1.1, 1.72, .69, 1.86)), (1.5, sec(.79, .42, 1.09, 1.66, .68, 1.8)), (1.92, sec(.785, .42, 1.06, 1.2, .72, 1.26)), (2.06, sec(.775, .42, 1.0, 1.06, .7, 1.1)), (2.24, sec(.74, .44, .84, .9, .66, .94)), (2.3, sec(.66, .5, .74, .78, .58, .8))]
    def pick(i, k):
        if i in (2,) and k == 4: return 1
        if i == 4 and k in (5, 6): return 1
        if k <= 1: return 2
        return 0
    t.shell(S, pick, [WHITE, GLASS, NAVY], 2)
    t.box(0, .5, 2.3, 1.5, .2, .1, DARK, .04, seg=4); t.box(0, .78, 2.305, .62, .1, .03, DARK, .01); t.box(0, .5, 2.36, .5, .11, .012, PLATE, .003)
    for s in (-1, 1):
        t.side([(.9, .3), (1.05, .62), (1.3, .8), (1.68, .8), (1.92, .62), (2.06, .34), (1.9, .34), (1.78, .56), (1.62, .7), (1.36, .7), (1.16, .56), (1.02, .3)], .06, DARK, s * .79, .012, 2)
        t.pipe([(s * .78, 1.2, 1.7), (s * .9, 1.28, 1.74)], .014, DARK); t.box(s * .93, 1.34, 1.74, .11, .22, .05, DARK, .02); t.box(s * .93, 1.34, 1.712, .085, .18, .006, CHROME, .002); t.box(s * .8, 1.0, 1.0, .025, .03, .13, CHROME, .008); t.box(s * .72, .67, 2.27, .1, .06, .05, LAMPO, .012); t.box(s * .792, .8, .86, .006, .7, .012, DARK, 0); t.box(s * .795, .8, 1.34, .006, .6, .012, DARK, 0)
    for s in (-1, .2): t.pipe([(s * .3 + .05, 1.17, 1.94), (s * .3 + .34, 1.38, 1.76)], .008, DARK)
    t.box(0, .46, -.2, .72, .12, 4.2, CHASSIS, .02); t.box(.5, .42, -.35, .3, .22, .6, STEEL, .05); t.tube(-.5, .4, -.3, .15, .6, CHASSIS, 'z'); t.pipe([(-.35, .3, .6), (-.35, .28, -1.4), (-.42, .28, -2.2)], .03, STEEL); t.tube(0, .33, -1.275, .05, 1.3, CHASSIS, 'x'); t.tube(0, .36, -1.275, .12, .2, CHASSIS, 'x')
    for s in (-1, 1):
        for i in range(3): t.box(s * .5, .44 + i * .018, -1.275, .06, .014, .9 - i * .22, STEEL, .004)
        t.box(s * .66, .56, -2.18, .36, .03, .05, CHASSIS, .01); t.side([(-1.72, .44), (-1.6, .7), (-1.35, .76), (-1.15, .76), (-.92, .68), (-.84, .44), (-.9, .44), (-1, .64), (-1.17, .7), (-1.33, .7), (-1.54, .64), (-1.66, .44)], .3, DARK, s * .71, .008, 2)
    t.box(0, .4, -2.28, 1.5, .09, .07, DARK, .02); t.box(0, .56, -2.28, .46, .11, .012, PLATE, .003); bed(t, b0, b1, bh, bw, .42, False); t.done()
    w = Thing('tempo.wheel'); w.wheel(.0001, 0, 0, .33, .2, WHITE, 6, True); w.done()
    lamps('tempo.head', [(s * .56, .74, 2.285) for s in (-1, 1)], .25, .15, LAMPW, .06, .03); lamps('tempo.tail', [(s * .68, .62, -2.29) for s in (-1, 1)], .2, .12, LAMPR); lamps('tempo.back', [(s * .46, .62, -2.29) for s in (-1, 1)], .13, .11, LAMPW); cabin('tempo', .37, 1.52, 1.34, 1.66)
def truck():
    t = Thing('truck.body'); b0, b1, bh, bw = -3.65, 1.62, 1.14, 2.1
    def sec(hw, y0, belt, top, tw, roof): return [(0, y0), (hw * .93, y0), (hw, y0 + .1), (hw, belt - .07), (hw * .99, belt), (tw, top), (tw * .86, roof), (0, roof + .02)]
    S = [(1.74, sec(1.05, .6, 1.6, 2.5, 1.0, 2.68)), (1.84, sec(1.07, .6, 1.6, 2.52, 1.01, 2.72)), (2.14, sec(1.07, .6, 1.6, 2.52, 1.01, 2.74)), (3.02, sec(1.07, .6, 1.6, 2.5, 1.0, 2.72)), (3.2, sec(1.07, .6, 1.58, 2.44, .98, 2.64)), (3.5, sec(1.06, .6, 1.52, 1.64, 1.0, 1.72)), (3.62, sec(1.04, .62, 1.4, 1.52, .96, 1.6)), (3.7, sec(.99, .66, 1.24, 1.3, .9, 1.36))]
    def pick(i, k):
        if i == 2 and k == 4: return 1
        if i == 4 and k in (5, 6): return 1
        if k <= 2: return 2
        return 0
    t.shell(S, pick, [WHITE, GLASS, NAVY], 2)
    t.box(0, .66, 3.72, 2.06, .28, .16, NAVY, .05, seg=4); t.box(0, .66, 3.81, .5, .12, .012, PLATE, .003)
    for i in range(4): t.box(0, 1.06 + i * .085, 3.705 - i * .01, 1.24, .05, .05, DARK, .015)
    t.box(0, 2.84, 2.55, 1.7, .2, .62, YELLOW, .07, seg=4); t.box(0, 2.5, 3.24, 1.9, .05, .26, DARK, .02, (.25, 0, 0))
    for s in (-1, 1):
        t.pipe([(s * 1.05, 2.3, 3.2), (s * 1.24, 2.32, 3.3), (s * 1.24, 1.8, 3.34)], .018, DARK); t.box(s * 1.26, 2.02, 3.34, .2, .44, .08, DARK, .03); t.box(s * 1.26, 2.02, 3.296, .16, .38, .006, CHROME, .002); t.box(s * 1.085, 1.44, 2.3, .03, .04, .17, CHROME, .01); t.box(s * 1.0, .96, 3.64, .12, .12, .08, LAMPO, .02)
        t.side([(1.9, .5), (2.0, .92), (2.28, 1.14), (3.1, 1.14), (3.38, .92), (3.48, .5), (3.36, .5), (3.26, .86), (3.04, 1.04), (2.34, 1.04), (2.12, .86), (2.02, .5)], .08, DARK, s * 1.08, .014, 2)
        for y in (.44, .66): t.box(s * 1.0, y, 1.84, .2, .04, .26, STEEL, .01)
        t.box(s * 1.072, 1.5, 2.06, .006, 1.5, .014, DARK, 0)
    for x in (-.5, .1): t.pipe([(x, 1.7, 3.5), (x + .5, 2.15, 3.33)], .01, DARK)
    for s in (-1, 1): t.box(s * .42, .84, -.5, .09, .22, 6.2, CHASSIS, .015)
    for z in (1.2, .1, -.8, -2.9): t.box(0, .84, z, .84, .12, .1, CHASSIS, .01)
    t.tube(.78, .72, .7, .29, 1.0, STEEL, 'z', 28); t.box(-.78, .7, .85, .44, .46, .62, CHASSIS, .03); t.tube(-.72, .72, .1, .14, .7, STEEL, 'z'); t.tube(0, .46, -2.0, .09, 1.7, CHASSIS, 'x'); t.ball(0, .46, -2.0, .22, CHASSIS); t.tube(0, .46, 2.72, .07, 1.7, CHASSIS, 'x')
    for s in (-1, 1):
        for z, l in ((-2.0, 1.4), (2.72, 1.2)):
            for i in range(4): t.box(s * .62, .6 + i * .022, z, .09, .018, l - i * .26, STEEL, .004)
        t.box(s * .95, .98, -2.0, .5, .03, 1.5, DARK, .01); t.box(s * .95, .5, -2.9, .5, .5, .02, RUBBER, .004); t.box(s * .95, .92, -2.84, .5, .03, .2, DARK, .01, (-.7, 0, 0)); t.pipe([(s * 1.03, .62, 1.4), (s * 1.03, .62, -1.1)], .02, YELLOW); t.pipe([(s * 1.03, .8, 1.4), (s * 1.03, .8, -1.1)], .02, YELLOW)
    t.box(0, .56, -3.62, 2.0, .12, .1, YELLOW, .02); t.box(0, .8, -3.64, .5, .12, .012, PLATE, .003); bed(t, b0, b1, bh, bw, .62, True); t.done()
    w = Thing('truck.wheel'); w.wheel(.0001, 0, 0, .46, .27, STEEL, 10, True); w.done(); w = Thing('truck.dual'); w.wheel(.14, 0, 0, .46, .25, STEEL, 10, True); w.tube(-.15, 0, 0, .46, .25, RUBBER, 'x', 32, bevel=.04); w.done()
    lamps('truck.head', [(s * .8, .98, 3.7) for s in (-1, 1)], .34, .2, LAMPW, .08, .04); lamps('truck.tail', [(s * .92, .94, -3.7) for s in (-1, 1)], .22, .14, LAMPR); lamps('truck.back', [(s * .68, .94, -3.7) for s in (-1, 1)], .14, .12, LAMPW); cabin('truck', .5, 2.06, 2.62, 2.16)
def cabin(n, cx, cy, cz, w):
    t = Thing(n + '.inside'); top = cy + .42; fy = cy - .36; fz = cz + .9; D1 = mat('dash', 0x2b2f33, .8); D2 = mat('dash top', 0x3a3f44, .85); LIN = mat('roof lining', 0x6d6a62, .95)
    t.side([(cz + .5, cy - .75), (cz + .46, cy - .46), (cz + .52, cy - .34), (cz + .66, cy - .29), (cz + 1.06, cy - .34), (cz + 1.06, cy - .75)], w * .9, D1, 0, .04, 3); t.box(0, cy - .285, cz + .84, w * .84, .02, .34, D2, .01); t.side([(cz + .46, cy - .36), (cz + .52, cy - .2), (cz + .74, cy - .2), (cz + .78, cy - .34)], .5, D1, -cx, .03, 3)
    for dx in (-.1, .1): t.tube(-cx + dx, cy - .275, cz + .475, .068, .02, DARK, 'z', 24); t.tube(-cx + dx, cy - .275, cz + .468, .06, .012, mat('dial', 0xf1efe6, .5), 'z', 24); t.box(-cx + dx + .015, cy - .262, cz + .46, .006, .05, .004, RED, 0, (0, 0, .6))
    t.box(cx * .1, cy - .38, cz + .46, .3, .13, .02, DARK, .008)
    for i in range(4): t.tube(cx * .1 - .09 + i * .06, cy - .5, cz + .455, .016, .03, CHROME, 'z', 12)
    for s in (-1, 1):
        t.pipe([(s * (w / 2 - .09), fy, fz + .06), (s * (w / 2 - .11), top - .02, fz - .36)], .034, D2); t.pipe([(s * (w / 2 - .06), fy, cz - .62), (s * (w / 2 - .09), top, cz - .6)], .05, D2); t.box(s * (w / 2 - .05), cy - .56, cz - .05, .07, .46, 1.3, D1, .03); t.pipe([(s * (w / 2 - .08), top, fz - .36), (s * (w / 2 - .09), top, cz - .6)], .03, D2); t.box(s * (w / 2 + .15), cy + (.0 if n == 'truck' else -.16), cz + .72 if n == 'truck' else cz + .4, .2, .42 if n == 'truck' else .22, .06, DARK, .03); t.box(s * (w / 2 + .15), cy + (.0 if n == 'truck' else -.16), (cz + .72 if n == 'truck' else cz + .4) - .034, .16, .36 if n == 'truck' else .17, .006, CHROME, .002)
        t.box(s * cx, cy - .74, cz - .1, .5, .14, .5, SEAT, .05, seg=3); t.box(s * cx, cy - .42, cz - .36, .5, .6, .12, SEAT, .05, (-.12, 0, 0), 3)
    t.box(0, top + .03, cz + .05, w * .92, .05, 1.32, LIN, .02); t.box(.06, top - .08, cz + .52, .27, .085, .03, DARK, .02, seg=3); t.box(.06, top - .08, cz + .503, .245, .065, .004, CHROME, .002); t.tube(.06, top - .26, cz + .6, .018, .02, YELLOW, 'z', 12); t.pipe([(.06, top - .1, cz + .6), (.06, top - .25, cz + .6)], .003, RED); t.box(0, fy - .12, fz + .22, w * .94, .05, .4, WHITE, .03); t.done()
    t = Thing(n + '.steer'); me = bpy.data.meshes.new('ring'); R, r, N, M = .2, .016, 36, 8; vs = [B(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for a in [i / N * math.tau for i in range(N)] for b in [j / M * math.tau for j in range(M)]]; me.from_pydata(vs, [], [(i * M + j, ((i + 1) % N) * M + j, ((i + 1) % N) * M + (j + 1) % M, i * M + (j + 1) % M) for i in range(N) for j in range(M)]); t.keep(me, DARK); t.ball(0, 0, 0, .06, D1, (1, 1, .5))
    for a in (0, math.pi, -math.pi / 2): t.pipe([(0, 0, 0), (math.cos(a) * .2, math.sin(a) * .2, 0)], .014, D1)
    t.done()
# ------------------------------------------------------------------ everybody else's
def car(name, paint, top, taxi=False):
    t = Thing(name)
    def sec(hw, y0, sill, belt, tw, roof): return [(0, y0), (hw * .84, y0), (hw * .97, y0 + .07), (hw, sill), (hw * .965, belt), (tw, roof - .06), (tw * .8, roof), (0, roof + .025)]
    h = [(-1.94, sec(.62, .42, .58, .74, .56, .8)), (-1.86, sec(.74, .34, .58, .86, .68, .94)), (-1.5, sec(.79, .3, .6, .93, .7, 1.0)), (-1.34, sec(.8, .3, .6, .94, .7, 1.02)), (-.95, sec(.805, .28, .6, .94, .6, 1.42)), (-.8, sec(.805, .28, .6, .94, .59, 1.45)), (-.12, sec(.81, .28, .6, .93, .59, 1.48)), (.0, sec(.81, .28, .6, .93, .59, 1.48)), (.34, sec(.81, .28, .6, .92, .585, 1.44)), (.46, sec(.81, .28, .6, .92, .58, 1.4)), (1.0, sec(.805, .29, .59, .88, .68, .96)), (1.14, sec(.8, .3, .58, .86, .68, .92)), (1.62, sec(.77, .32, .56, .78, .66, .83)), (1.86, sec(.7, .36, .54, .68, .6, .73)), (1.95, sec(.58, .42, .52, .6, .5, .63))]
    def pick(i, k):
        if k == 4 and i in (5, 7): return 1
        if k in (5, 6) and i in (3, 9): return 1
        if k == 4 and i in (4, 8): return 1 if i == 8 else 0
        if k >= 5 and 4 <= i <= 8: return 2
        if k == 0: return 3
        return 0
    t.shell(h, pick, [paint, GLASS, top, CHASSIS], 2)
    for s in (-1, 1):
        for z in (1.2, -1.2): t.tube(s * .66, .33, z, .385, .32, RUBBER, 'x', 28); t.wheel(s * .73, .31, z, .31, .18, RIM, 7)
        t.box(s * .5, .66, 1.86, .3, .12, .1, LAMPW, .04, (0, s * .35, 0), 3); t.box(s * .58, .78, -1.9, .24, .12, .07, LAMPR, .03, (0, -s * .25, 0), 3); t.box(s * .86, .98, .72, .12, .1, .15, paint, .04, seg=3)
        for z in (-.55, .3): t.box(s * .808, .8, z, .02, .022, .12, CHROME, .006)
        for z in (-.84, -.06, .76): t.box(s * .806, .62, z, .012, .46, .01, DARK, 0)
    t.box(0, .46, 1.93, 1.1, .1, .05, DARK, .02); t.box(0, .58, 1.945, .6, .07, .03, CHROME, .012); t.box(0, .44, -1.94, 1.3, .12, .06, DARK, .03); t.box(0, .4, 1.965, .42, .1, .01, PLATE, .003); t.box(0, .62, -1.95, .42, .1, .01, PLATE, .003)
    if taxi: t.box(.38, 1.56, .2, .2, .11, .12, mat('taxi sign', 0xf5f0dc, .4, 0, 0, .3), .03)
    t.done()
def auto():
    t = Thing('auto'); CAN = mat('auto hood', 0xe9b714, .72); t.shell([(-1.24, [(0, .32), (.5, .32), (.56, .4), (.58, .7), (.56, .95), (0, .97)]), (-1.1, [(0, .28), (.55, .28), (.6, .38), (.62, .7), (.6, .97), (0, .99)]), (.1, [(0, .28), (.55, .28), (.6, .38), (.62, .62), (.6, .7), (0, .7)]), (.5, [(0, .28), (.5, .28), (.56, .38), (.57, .7), (.52, .9), (0, .92)]), (.95, [(0, .36), (.3, .36), (.38, .46), (.4, .74), (.34, .96), (0, 1.0)]), (1.2, [(0, .5), (.14, .5), (.2, .58), (.21, .74), (.17, .88), (0, .9)])], lambda i, k: 1 if k <= 1 else 0, [mat('auto green', 0x1e6b3a, .4), BLACKP], 2)
    t.shell([(-1.3, [(.54, .96), (.6, 1.2), (.56, 1.52), (.4, 1.64), (0, 1.67)]), (-1.1, [(.6, .96), (.63, 1.2), (.6, 1.6), (.44, 1.72), (0, 1.76)]), (-.62, [(.6, .96), (.63, 1.2), (.6, 1.62), (.44, 1.74), (0, 1.78)])], lambda i, k: 0, [CAN], 2, False); t.shell([(-.64, [(.62, 1.56), (.6, 1.64), (.44, 1.75), (0, 1.79)]), (.3, [(.6, 1.54), (.58, 1.63), (.42, 1.73), (0, 1.77)]), (.66, [(.55, 1.5), (.52, 1.57), (.38, 1.65), (0, 1.68)])], lambda i, k: 0, [CAN], 2, False)
    t.box(0, 1.28, .78, .92, .5, .015, GLASS, .004, (.34, 0, 0)); t.box(0, .78, -.66, 1.06, .16, .5, SEAT, .06, seg=3); t.box(0, 1.1, -.95, 1.04, .5, .12, SEAT, .05, (-.12, 0, 0), 3); t.box(0, .78, .12, .46, .14, .36, SEAT, .05, seg=3)
    KH = mat('khaki', 0x9c8452, .9); SK = mat('skin', 0x8a5a3c, .6); t.shell([(-.02, [(0, .84), (.12, .84), (.19, 1.0), (.18, 1.22), (.07, 1.32), (0, 1.33)]), (.16, [(0, .84), (.13, .84), (.2, 1.0), (.19, 1.22), (.08, 1.32), (0, 1.33)])], lambda i, k: 0, [KH], 2); t.ball(0, 1.45, .08, .11, SK, (1, 1.2, 1)); t.ball(0, 1.49, .06, .115, mat('hair', 0x17120f, .8), (1, 1, 1.05), half=True)
    for s in (-1, 1): t.pipe([(s * .19, 1.2, .08), (s * .27, 1.02, .3), (s * .26, 1.02, .6)], .035, KH); t.pipe([(s * .1, .86, .2), (s * .14, .84, .46), (s * .14, .46, .5)], .055, mat('trousers', 0x4a4436, .9)); t.pipe([(s * .5, 1.52, .66), (s * .46, 1.0, .92)], .018, DARK); t.pipe([(s * .6, .7, .1), (s * .6, 1.56, -.05)], .016, DARK); t.tube(s * .54, .22, -.8, .225, .13, RUBBER, 'x', 24); t.tube(s * .56, .22, -.8, .12, .12, RIM, 'x', 18); t.box(s * .5, .8, -1.26, .12, .1, .04, LAMPR, .015)
    t.pipe([(-.28, 1.03, .62), (.28, 1.03, .62)], .018, DARK); t.tube(0, .22, .98, .225, .12, RUBBER, 'x', 24); t.tube(0, .22, .98, .12, .13, RIM, 'x', 18); t.side([(.72, .34), (.86, .5), (1.1, .5), (1.24, .34), (1.2, .34), (1.07, .45), (.88, .45), (.77, .34)], .2, BLACKP, 0, .01); t.tube(0, .74, 1.22, .095, .07, LAMPW, 'z', 20); t.tube(0, .74, 1.21, .11, .05, CHROME, 'z', 20); t.box(0, .6, -1.28, .36, .1, .01, PLATE, .003); t.done()
def bus():
    t = Thing('bus'); R = mat('bus red', 0xc62a20, .36); CR = mat('bus cream', 0xf5e3b0, .5)
    def sec(hw, y0, top): return [(0, y0), (hw * .95, y0), (hw, y0 + .12), (hw, 1.34), (hw, 1.46), (hw * .985, 2.42), (hw * .97, 2.56), (hw * .86, top), (0, top + .05)]
    zs = [-4.66, -4.5] + [-4.1 + i * 1.05 for i in range(8)] + [3.42, 3.56, 4.5, 4.66]; S = []; 
    for z in zs: S.append((z, sec(1.06 if abs(z) > 4.6 else 1.16, .48 if abs(z) > 4.6 else .42, 2.84 if abs(z) > 4.6 else 2.94)))
    t.shell(S, lambda i, k: 1 if k == 0 else 2 if k == 3 else 0, [R, CHASSIS, CR], 1)
    for s in (-1, 1):
        for i in range(8): t.box(s * 1.165, 1.94, -3.62 + i * 1.02, .03, .84, .9, GLASS, .03, seg=3); t.box(s * 1.18, 2.1, -3.62 + i * 1.02, .012, .03, .9, CHROME, 0)
        for z in (3, -2.8): t.tube(s * .92, .5, z, .6, .5, RUBBER, 'x', 28); t.wheel(s * 1.02, .48, z, .48, .26, STEEL, 10)
        t.box(s * .84, .82, 4.66, .34, .2, .06, LAMPW, .03); t.box(s * .9, 1.0, -4.68, .2, .4, .05, LAMPR, .02); t.pipe([(s * 1.1, 2.5, 4.6), (s * 1.3, 2.4, 4.8), (s * 1.3, 2.1, 4.8)], .016, DARK); t.box(s * 1.3, 2.02, 4.8, .16, .32, .07, DARK, .03)
    t.box(1.165, 1.5, 3.98, .04, 1.9, .8, DARK, .02); t.box(0, 1.92, 4.66, 2.0, 1.0, .05, GLASS, .05, seg=3); t.box(0, 1.92, -4.68, 1.8, .7, .04, GLASS, .05, seg=3); t.box(0, 2.64, 4.66, 1.5, .28, .06, mat('bus board', 0x1a1c1e, .5), .02); t.box(0, 2.64, 4.695, 1.2, .14, .01, mat('board light', 0xffb52e, .5, 0, 0, .9), 0); t.box(0, .6, 4.68, 2.1, .22, .1, DARK, .04); t.box(0, .6, -4.7, 2.1, .2, .08, DARK, .04); t.box(0, .84, 4.69, .5, .12, .01, PLATE, .003); t.box(0, 3.05, -1.5, 1.2, .16, 2, CR, .05); t.done()
def scooter():
    t = Thing('scooter'); t.shell([(-.78, [(0, .5), (.08, .5), (.13, .6), (.12, .72), (0, .78)]), (-.5, [(0, .36), (.14, .36), (.2, .52), (.17, .74), (0, .8)]), (-.1, [(0, .34), (.15, .34), (.19, .5), (.15, .7), (0, .76)]), (.02, [(0, .24), (.16, .24), (.18, .28), (.16, .31), (0, .32)]), (.3, [(0, .24), (.16, .24), (.18, .28), (.16, .31), (0, .32)])], lambda i, k: 0, [BODY], 2)
    t.side([(.28, .24), (.34, .6), (.46, .98), (.54, .98), (.5, .62), (.42, .24)], .36, BODY, 0, .05, 3); t.side([(.42, .36), (.52, .48), (.72, .5), (.92, .38), (.88, .36), (.7, .45), (.54, .43)], .14, BODY, 0, .02); t.box(0, .82, -.3, .26, .1, .64, SEAT, .05, seg=4); t.box(0, .98, .52, .2, .14, .14, BODY, .05, seg=3); t.tube(0, .99, .6, .055, .04, LAMPW, 'z', 18); t.pipe([(-.3, 1.04, .46), (-.08, 1.0, .5), (.08, 1.0, .5), (.3, 1.04, .46)], .014, DARK); t.box(0, .66, -.8, .14, .07, .03, LAMPR, .012); t.box(0, .52, -.82, .2, .1, .01, PLATE, .003); t.pipe([(.14, .3, -.2), (.17, .28, -.8)], .035, STEEL)
    for z in (.68, -.56): t.tube(0, .24, z, .24, .1, RUBBER, 'x', 28, bevel=.03); t.tube(0, .24, z, .14, .11, RIM, 'x', 20)
    for s in (-1, 1): t.pipe([(s * .07, .24, .68), (s * .07, .5, .6), (s * .03, .9, .5)], .016, STEEL); t.pipe([(s * .34, 1.04, .46), (s * .36, 1.2, .46)], .007, DARK); t.ball(s * .36, 1.22, .46, .045, DARK, (1, .7, .4), 12)
    SH = mat('rider shirt', 0x3f6ea3, .9); TR = mat('rider trousers', 0x2c2f36, .9); SK = mat('skin', 0x8a5a3c, .6); t.shell([(-.32, [(0, .84), (.13, .84), (.17, .95), (.16, 1.0), (0, 1.02)]), (-.26, [(0, .82), (.16, .82), (.2, 1.0), (.2, 1.24), (.08, 1.36), (0, 1.37)]), (-.06, [(0, .84), (.15, .84), (.18, 1.0), (.19, 1.26), (.08, 1.36), (0, 1.37)])], lambda i, k: 0, [SH], 2); t.ball(0, 1.53, -.12, .145, mat('helmet', 0x1d2024, .18), (1, 1.08, 1.12)); t.box(0, 1.53, .01, .2, .09, .06, GLASS, .03, seg=3); t.tube(0, 1.39, -.13, .05, .08, SK, 'y', 12)
    for s in (-1, 1): t.pipe([(s * .19, 1.25, -.14), (s * .27, 1.06, .08), (s * .25, 1.05, .42)], .042, SH); t.ball(s * .25, 1.05, .45, .04, SK, n=10); t.pipe([(s * .1, .88, -.2), (s * .15, .86, .22), (s * .13, .34, .2)], .065, TR); t.box(s * .13, .31, .26, .09, .07, .24, DARK, .025)
    t.done()
def tanker():
    t = Thing('tanker'); BL = mat('tank blue', 0x3d7fa8, .4)
    def sec(hw, y0, belt, top, roof): return [(0, y0), (hw * .93, y0), (hw, y0 + .1), (hw, belt - .06), (hw * .99, belt), (hw * .94, top), (hw * .8, roof), (0, roof + .03)]
    t.shell([(1.5, sec(.98, .58, 1.4, 2.04, 2.2)), (1.6, sec(1, .58, 1.4, 2.06, 2.24)), (1.86, sec(1, .58, 1.4, 2.06, 2.25)), (2.56, sec(1, .58, 1.4, 2.04, 2.24)), (2.74, sec(1, .58, 1.38, 2.0, 2.16)), (2.98, sec(.99, .58, 1.3, 1.42, 1.48)), (3.14, sec(.95, .62, 1.16, 1.24, 1.3))], lambda i, k: 1 if (i == 2 and k == 4) or (i == 4 and k in (5, 6)) else 0, [BODY, GLASS], 2); t.box(0, .66, 3.16, 1.96, .24, .14, DARK, .05); t.box(0, 1.0, 3.13, 1.1, .2, .05, DARK, .02); t.tube(0, 1.62, -.95, .92, 4.4, BL, 'z', 40, bevel=.14)
    for z in (-2.9, -1.6, -.3, 1.0): t.tube(0, 1.62, z, .945, .07, mat('tank band', 0xf0f0ea, .5), 'z', 40, bevel=.01)
    t.tube(0, 2.58, -.9, .26, .16, STEEL, 'y', 24); t.box(0, .72, -.9, .9, .2, 5.4, CHASSIS, .02); t.pipe([(.5, .9, -3.2), (.5, .6, -3.34)], .06, STEEL); t.pipe([(.94, .9, -2.9), (.98, 2.0, -2.9), (.5, 2.5, -2.6)], .02, STEEL)
    for s in (-1, 1):
        for z in (2.3, -1.9): t.tube(s * .8, .46, z, .54, .4, RUBBER, 'x', 28); t.wheel(s * .86, .44, z, .44, .25, STEEL, 8)
        t.box(s * .74, .92, 3.14, .3, .18, .07, LAMPW, .03); t.box(s * .74, .86, -3.24, .22, .12, .05, LAMPR, .02); t.box(s * 1.16, 1.72, 2.86, .16, .38, .07, DARK, .03); t.pipe([(s * .98, 1.9, 2.7), (s * 1.16, 1.92, 2.84)], .016, DARK); t.box(s * .9, .9, -1.9, .4, .03, 1.2, DARK, .01)
    t.done()
# ------------------------------------------------------------------ people, trees, the yard
def person():
    SH = mat('shirt any', 0xffffff, .92, 0, 1); SK = mat('skin', 0x8a5a3c, .6); HA = mat('hair', 0x17120f, .8); t = Thing('person')
    t.shell([(-.13, [(0, .84), (.1, .84), (.13, 1.0), (.16, 1.25), (.11, 1.38), (0, 1.41)]), (-.06, [(0, .8), (.16, .8), (.165, 1.0), (.215, 1.27), (.12, 1.42), (0, 1.45)]), (.06, [(0, .8), (.16, .8), (.165, 1.0), (.21, 1.26), (.11, 1.41), (0, 1.44)]), (.13, [(0, .84), (.1, .84), (.14, 1.0), (.16, 1.22), (.09, 1.35), (0, 1.38)])], lambda i, k: 0, [SH], 2); t.tube(0, 1.45, 0, .05, .1, SK, 'y', 12); t.ball(0, 1.575, .01, .105, SK, (.92, 1.18, 1.05), 18); t.ball(0, 1.6, -.012, .112, HA, (.95, 1.08, 1.06), 18, True); t.ball(0, 1.58, -.05, .1, HA, (.95, 1.05, .8), 14); t.box(0, 1.56, .118, .025, .035, .03, SK, .01)
    for s in (-1, 1): t.pipe([(s * .19, 1.33, 0), (s * .235, 1.16, -.01)], .05, SH); t.pipe([(s * .235, 1.18, -.01), (s * .25, .98, .01), (s * .245, .8, .07)], .036, SK); t.ball(s * .245, .77, .085, .042, SK, (.7, 1.2, 1), 10); t.ball(s * .2, 1.335, 0, .058, SH, n=12); t.ball(s * .1, 1.57, .01, .024, SK, (.5, 1, .8), 8)
    t.done(); t = Thing('leg'); TR = mat('trousers any', 0x39404f, .92); t.shell([(-.085, [(0, -.74), (.035, -.74), (.05, -.45), (.06, -.1), (.05, .05), (0, .06)]), (0, [(0, -.76), (.058, -.76), (.068, -.42), (.09, -.08), (.075, .07), (0, .08)]), (.08, [(0, -.74), (.035, -.74), (.05, -.42), (.06, -.1), (.05, .05), (0, .06)])], lambda i, k: 0, [TR], 1); t.box(0, -.815, .05, .09, .07, .26, mat('sandal', 0x3b2a20, .8), .03, seg=3); t.done()
def leaves(t, blobs, n, size, cols, rnd):
    vs, fs, mi = [], [], []
    for i in range(n):
        x, y, z, r = blobs[i % len(blobs)]; u = rnd.uniform(-1, 1); a = rnd.uniform(0, math.tau); q = math.sqrt(1 - u * u); d = Vector((q * math.cos(a), u, q * math.sin(a))); R = r * rnd.uniform(.78, 1.04); c = Vector((x, y, z)) + Vector((d.x * R, d.y * R * .82, d.z * R)); nrm = (d + Vector((rnd.uniform(-.5, .5), rnd.uniform(-.1, .7), rnd.uniform(-.5, .5)))).normalized(); e1 = nrm.cross(Vector((0, 1, .01))).normalized(); e2 = nrm.cross(e1); s = size * rnd.uniform(.7, 1.3); rot = rnd.uniform(0, math.tau); a1 = e1 * math.cos(rot) + e2 * math.sin(rot); a2 = e2 * math.cos(rot) - e1 * math.sin(rot); b = len(vs)
        for p in (c - a1 * s, c - a2 * s * .6 + nrm * s * .15, c + a1 * s, c + a2 * s * .6 + nrm * s * .15): vs.append(B(p))
        fs.append((b, b + 1, b + 2, b + 3)); mi.append(rnd.randrange(len(cols)) if d.y > -.2 else 0)
    me = bpy.data.meshes.new('lv'); me.from_pydata(vs, [], fs)
    for c in cols: me.materials.append(c)
    for f, m in zip(me.polygons, mi): f.material_index = m
    o = bpy.data.objects.new('lv', me); bpy.context.scene.collection.objects.link(o); t.parts.append(o)
BARK = mat('bark', 0x6b5138, .95); G0 = mat('leaf dark', 0x2f4f22, .8); G1 = mat('leaf', 0x4b7a31, .75); G2 = mat('leaf light', 0x6c9a3c, .7)
def trees():
    rnd = random.Random(4); bl = [(0, 4.3, 0, 1.75), (1.25, 3.7, .6, 1.25), (-1.1, 3.8, -.7, 1.3), (.3, 3.6, -1.2, 1.15), (-.5, 3.5, 1.2, 1.15), (0, 5.2, .2, 1.1)]; t = Thing('tree'); t.pipe([(0, -.2, 0), (.05, 1, .02), (-.04, 2, .05), (.02, 3, 0)], .15, BARK, 8)
    for x, y, z, r in bl[1:5]: t.pipe([(0, 2.1, .03), (x * .5, y * .78, z * .5), (x, y, z)], .06, BARK, 4)
    for x, y, z, r in bl: t.ball(x, y, z, r * .74, G0, (1, .82, 1), 10)
    leaves(t, bl, 430, .36, [G0, G1, G1, G2], rnd); t.done(); t = Thing('tree.far'); t.tube(0, 1.3, 0, .13, 3, BARK, 'y', 5, .2, 0)
    for i, (x, y, z, r) in enumerate(bl[:3]): t.ball(x, y, z, r * 1.08, [G1, G1, G0][i], (1, .84, 1), 7)
    t.done(); t = Thing('palm'); t.pipe([(0, -.2, 0), (.08, 2, 0), (.2, 4.2, .03), (.22, 6.7, .05)], .15, BARK, 8)
    for i in range(13):
        a = i / 13 * math.tau + .2; L = rnd.uniform(2.3, 3); up = rnd.uniform(.25, .75); vs, fs = [], []; N = 9; c, s = math.cos(a), math.sin(a)
        for k in range(N + 1):
            u = k / N; y = 6.7 + up * u * 1.6 - 2.3 * u * u; r = L * u; w = .42 * math.sin(math.pi * min(1, u * .92 + .08)) + .02
            for q, dy in ((-w, -w * .45), (0, 0), (w, -w * .45)): vs.append(B((.22 + c * r - s * q, y + dy, .05 + s * r + c * q)))
        for k in range(N):
            for j in (0, 1): b = k * 3 + j; fs.append((b, b + 1, b + 4, b + 3))
        me = bpy.data.meshes.new('f'); me.from_pydata(vs, [], fs); t.keep(me, [G1, G2, G0][i % 3], smooth=True)
    for i in range(5): a = i * 1.26; t.ball(.22 + math.cos(a) * .22, 6.45, .05 + math.sin(a) * .22, .13, mat('coconut', 0x7a8a35, .6), n=8)
    t.done()
COVER = mat('frp cover', 0x565d64, .72); COVER2 = mat('frp cover 2', 0x474d54, .74)
def yardgear():
    t = Thing('pallet')
    for x in (-.3, 0, .3):
        for z in (-.28, 0, .28): t.box(x, .05, z, .09, .08, .1, WOOD2, .006)
        t.box(x, .012, 0, .09, .02, .68, WOOD2, .004)
    for i in range(6): t.box(0, .1, -.29 + i * .116, .74, .022, .095, WOOD2, .004)
    for i in range(6): t.box((i % 2) * .012 - .006, .142 + i * .062, (i % 3) * .008, .6, .05, .6, COVER if i % 2 else COVER2, .01); t.box((i % 2) * .012 - .006, .12 + i * .062, (i % 3) * .008, .64, .018, .64, COVER2, .004)
    t.done(); t = Thing('forklift'); t.shell([(-1.02, [(0, .24), (.36, .24), (.44, .34), (.45, .74), (.36, .96), (0, 1.0)]), (-.86, [(0, .2), (.42, .2), (.5, .32), (.51, .78), (.42, 1.06), (0, 1.1)]), (-.4, [(0, .2), (.42, .2), (.5, .32), (.51, .78), (.4, 1.0), (0, 1.02)]), (-.2, [(0, .2), (.42, .2), (.5, .32), (.5, .56), (.4, .62), (0, .62)]), (.25, [(0, .2), (.42, .2), (.5, .32), (.5, .56), (.4, .62), (0, .62)]), (.5, [(0, .2), (.42, .2), (.49, .32), (.48, .9), (.36, 1.0), (0, 1.02)]), (.66, [(0, .24), (.36, .24), (.43, .34), (.42, .84), (.32, .94), (0, .96)])], lambda i, k: 1 if k == 0 else 0, [YELLOW, CHASSIS], 2)
    for s in (-1, 1):
        t.pipe([(s * .42, .9, .5), (s * .4, 2.0, .3), (s * .4, 2.05, -.72), (s * .42, 1.0, -.86)], .035, DARK); t.box(s * .31, 1.15, .84, .09, 2.1, .1, CHASSIS, .012); t.tube(s * .5, .29, .5, .29, .2, RUBBER, 'x', 28, bevel=.04); t.tube(s * .52, .29, .5, .16, .19, YELLOW, 'x', 18); t.tube(s * .46, .22, -.66, .22, .17, RUBBER, 'x', 24, bevel=.03); t.tube(s * .48, .22, -.66, .12, .16, YELLOW, 'x', 18); t.pipe([(s * .12, .3, .86), (s * .12, 1.95, .86)], .03, CHROME); t.box(s * .36, 1.86, .36, .12, .09, .08, LAMPW, .02)
    for i in range(7): t.box(0, 2.06, -.66 + i * .15, .8, .025, .03, DARK, .006)
    for y in (.3, 1.2, 2.14): t.box(0, y, .84, .62, .09, .08, CHASSIS, .01)
    t.box(0, .72, -.24, .44, .12, .42, SEAT, .05, seg=3); t.box(0, .98, -.44, .44, .46, .1, SEAT, .04, (-.12, 0, 0), 3); SK = mat('skin', 0x8a5a3c, .6); HV = mat('safety vest', 0xf06a1c, .85, 0, 0, .05); t.shell([(-.36, [(0, .78), (.12, .78), (.17, .95), (.17, 1.2), (.08, 1.3), (0, 1.31)]), (-.16, [(0, .78), (.13, .78), (.18, .95), (.18, 1.2), (.08, 1.3), (0, 1.31)])], lambda i, k: 0, [HV], 2); t.ball(0, 1.45, -.24, .11, SK, (1, 1.15, 1)); t.ball(0, 1.49, -.24, .135, WHITE, (1, .9, 1.1), 18, True); t.tube(0, 1.5, -.22, .16, .018, WHITE, 'y', 20)
    for s in (-1, 1): t.pipe([(s * .18, 1.18, -.24), (s * .24, 1.02, 0), (s * .12, 1.04, .22)], .04, HV); t.pipe([(s * .1, .8, -.14), (s * .13, .8, .22), (s * .12, .64, .3)], .06, mat('work trousers', 0x2a3550, .9))
    t.tube(0, 1.04, .28, .15, .025, DARK, 'z', 20); t.pipe([(0, .9, .42), (0, 1.03, .29)], .02, DARK); t.ball(0, 2.12, -.5, .06, LAMPO, n=12); t.done()
    t = Thing('forks')
    for s in (-1, 1): t.side([(.9, .0), (.9, .62), (.96, .62), (.98, .06), (1.95, .035), (1.95, .015)], .1, STEEL, s * .23, .006, 1)
    for y in (.16, .5): t.box(0, y, .9, .82, .08, .05, CHASSIS, .01)
    t.done(); t = Thing('lamp'); t.tube(0, 3.7, 0, .06, 7.4, STEEL, 'y', 10, .1); t.tube(0, .15, 0, .16, .3, STEEL, 'y', 12); t.pipe([(0, 7.2, 0), (0, 7.5, .3), (0, 7.56, 1.0), (0, 7.5, 2.0)], .04, STEEL); t.box(0, 7.46, 2.2, .26, .1, .62, STEEL, .03); t.box(0, 7.4, 2.22, .2, .03, .5, mat('street light', 0xfff0cc, .3, 0, 0, 1), .006); t.done()
    HUT = [mat('tin blue', 0x3f6f9f, .5, .35), mat('tin grey', 0x8f969a, .45, .5)]; t = Thing('tank'); TK = mat('water tank', 0x1c2024, .5); t.tube(0, .75, 0, .62, 1.1, TK, 'y', 24, bevel=.08); t.tube(0, 1.4, 0, .45, .2, TK, 'y', 24, .62, .03); t.tube(0, 1.56, 0, .2, .12, TK, 'y', 18)
    for y in (.45, .75, 1.05): t.tube(0, y, 0, .64, .05, TK, 'y', 24, bevel=.02)
    for a in range(4): t.box(.45 * (1 if a % 2 else -1), .1, .45 * (1 if a > 1 else -1), .12, .22, .12, mat('brick', 0x9a5a44, .9), .01)
    t.pipe([(.6, .35, 0), (.9, .35, 0), (.9, -.3, 0)], .03, STEEL); t.done(); void = HUT
    t = Thing('cover.piece'); t.box(0, .03, 0, .6, .055, .6, COVER, .012)
    for i in range(7):
        for j in range(7): t.box(-.24 + i * .08, .062, -.24 + j * .08, .045, .012, .045, COVER2, .003)
    t.done()
# ------------------------------------------------------------------ the drain channel: 326 mm wide, 300 high, a metre long, and what belongs to it
CH = mat('channel grp', 0x8f979c, .55); CHI = mat('channel inside', 0x7b848a, .5); GRT = mat('grating grp', 0x4c545b, .7); SOILC = mat('fill concrete', 0xa9a59a, .95)
ARMS = {'straight': 'FB', 'bend': 'BL', 'tee': 'FBL', 'cross': 'FBLR'}
def arm(d, a, o, l, w):  # a box on the arm d: a from the middle outwards, o to the side of it, l long, w wide -> x, z, size x, size z
    c = a + l / 2; return {'F': (o, c, w, l), 'B': (o, -c, w, l), 'L': (c, o, l, w), 'R': (-c, o, l, w)}[d]
def channel():
    W, H, T = .326, .3, .022; h = W / 2
    for n, A in ARMS.items():
        t = Thing('ch.' + n); f = Thing('ch.' + n + '.fill'); g = Thing('ch.' + n + '.grate'); t.box(0, -H + T / 2, 0, W, T, W, CHI, 0); g.box(0, -.022, 0, W - .06, .03, .03, GRT, .004)
        for d in 'FBLR':
            if d in A:
                x, z, sx, sz = arm(d, h, 0, .5 - h, W); t.box(x, -H + T / 2, z, sx, T, sz, CHI, 0)
                for q in (-1, 1):
                    x, z, sx, sz = arm(d, h, q * (h - T / 2), .5 - h, T); t.box(x, -H / 2, z, sx, H, sz, CH, .003); x, z, sx, sz = arm(d, h, q * (h - T - .008), .5 - h, .016); t.box(x, -.05, z, sx, .02, sz, CH, .002); x, z, sx, sz = arm(d, .44, q * (h + .006), .05, .014); t.box(x, -H / 2, z, sx, H, sz, CH, .003); x, z, sx, sz = arm(d, h + .1, q * (h + .05), .4 - h, .1); f.box(x, -.18, z, sx, .36, sz, SOILC, 0); x, z, sx, sz = arm(d, h, q * (h - .045), .5 - h, .03); g.box(x, -.022, z, sx, .036, sz, GRT, .004)
                for i in range(9):
                    x, z, sx, sz = arm(d, h + .012 + i * .0375, 0, .016, W - .07); g.box(x, -.022, z, sx, .034, sz, GRT, .003)
                for q in (-1, 0, 1): x, z, sx, sz = arm(d, h, q * .07, .5 - h, .014); g.box(x, -.026, z, sx, .026, sz, GRT, .002)
            else:
                x, z, sx, sz = arm(d, h - T, 0, T, W); t.box(x, -H / 2, z, sx, H, sz, CH, .003); x, z, sx, sz = arm(d, h, 0, .1, W + .2); f.box(x, -.18, z, sx, .36, sz, SOILC, 0)
        for a, b in (('F', 'L'), ('F', 'R'), ('B', 'L'), ('B', 'R')):
            x = (h + .05) * (1 if b == 'L' else -1); z = (h + .05) * (1 if a == 'F' else -1); f.box(x, -.18, z, .1, .36, .1, SOILC, 0)
        for i in range(-3, 4): g.box(i * .037, -.022, 0, .014, .034, W - .07, GRT, .002)
        t.done(); f.done(); g.done()
    t = Thing('pallet.channel')
    for x in (-.3, 0, .3): t.box(x, .05, 0, .09, .1, .66, WOOD2, .006)
    for i in range(6): t.box(0, .11, -.29 + i * .116, .74, .022, .095, WOOD2, .004)
    for y in range(2):
        for x in (-.18, .18):
            Y = .125 + y * .2; t.box(x, Y + .01, 0, .32, .02, .7, CHI, .003)
            for q in (-1, 1): t.box(x + q * .15, Y + .1, 0, .02, .19, .7, CH, .004); t.box(x + q * .132, Y + .17, 0, .02, .014, .7, CH, .002)
    for i in range(12): t.box(0, .55, -.3 + i * .054, .66, .026, .018, GRT, .003)
    for x in (-.3, 0, .3): t.box(x, .55, 0, .02, .026, .66, GRT, .003)
    t.done(); t = Thing('cone'); OR = mat('cone orange', 0xe8501c, .6); t.box(0, .015, 0, .36, .03, .36, OR, .01); t.tube(0, .33, 0, .035, .62, OR, 'y', 20, .13, .004); t.tube(0, .36, 0, .075, .1, WHITE, 'y', 20, .096, .002); t.done()
    t = Thing('barrier')
    for s in (-1, 1): t.box(s * .85, .5, 0, .05, 1.0, .05, STEEL, .01); t.box(s * .85, .03, 0, .07, .05, .6, STEEL, .01)
    for y in (.62, .9):
        for i in range(8): t.box(-.875 + i * .25, y, .03, .25, .16, .025, RED if i % 2 else WHITE, .003)
    t.done()
def digger():
    t = Thing('compactor'); t.box(0, .05, 0, .42, .05, .6, STEEL, .02); t.box(0, .2, .02, .34, .22, .38, YELLOW, .03); t.tube(0, .38, .02, .1, .16, DARK, 'y', 18); t.pipe([(-.16, .2, -.18), (-.18, .95, -.72), (.18, .95, -.72), (.16, .2, -.18)], .018, DARK); t.done()
    t = Thing('digger')
    for s in (-1, 1):
        t.side([(-.95, .1), (-1.1, .26), (-.95, .46), (.95, .46), (1.1, .26), (.95, .1)], .3, RUBBER, s * .62, .06, 3)
        for i in range(5): t.tube(s * .78, .28, -.8 + i * .4, .13, .06, STEEL, 'x', 18)
        for i in range(16): t.box(s * .62, .475, -.9 + i * .12, .32, .03, .05, RUBBER, .004)
    t.box(0, .36, 0, .9, .2, 1.1, CHASSIS, .03); t.tube(0, .54, 0, .42, .12, STEEL, 'y', 28); t.shell([(-1.15, [(0, .62), (.5, .62), (.62, .74), (.6, 1.1), (.46, 1.24), (0, 1.27)]), (-.95, [(0, .6), (.6, .6), (.72, .72), (.72, 1.16), (.58, 1.32), (0, 1.35)]), (-.3, [(0, .6), (.6, .6), (.72, .72), (.72, 1.1), (.6, 1.2), (0, 1.22)]), (.55, [(0, .6), (.58, .6), (.7, .7), (.7, .84), (.6, .9), (0, .9)]), (.7, [(0, .62), (.5, .62), (.6, .7), (.6, .8), (.5, .86), (0, .86)])], lambda i, k: 0, [YELLOW], 2); t.box(0, 1.0, -1.17, .9, .3, .03, NAVY, .01)
    for x in (.12, .68):
        for z in (-.3, .58): t.pipe([(x, .85, z), (x, 2.2, z - .06)], .028, DARK)
    t.box(.4, 2.24, .1, .72, .06, 1.06, YELLOW, .03, seg=3); t.box(.4, 1.6, .56, .5, 1.0, .015, GLASS, .004); t.box(.69, 1.6, .12, .015, 1.0, .74, GLASS, .004); t.box(.4, .98, -.06, .42, .14, .42, SEAT, .05, seg=3); t.box(.4, 1.3, -.26, .42, .55, .1, SEAT, .04)
    HV = mat('safety vest', 0xf06a1c, .85, 0, 0, .05); SK = mat('skin', 0x8a5a3c, .6); t.ball(.4, 1.3, -.06, .2, HV, (.95, 1.35, .7)); t.ball(.4, 1.68, -.04, .105, SK, (1, 1.15, 1)); t.ball(.4, 1.72, -.04, .13, WHITE, (1, .9, 1.1), 18, True)
    t.done(); t = Thing('digger.boom')  # it turns where it meets the machine: x -.22, y .8, z .6
    t.side([(-.1, -.02), (.1, .7), (.85, 1.62), (1.35, 1.62), (1.4, 1.46), (.96, 1.4), (.35, .62), (.2, -.02)], .2, YELLOW, 0, .03); t.pipe([(0, .1, .18), (0, 1.05, .66)], .04, CHROME); t.done(); t = Thing('digger.arm'); t.side([(-.3, .12), (.06, .14), (.16, -.1), (.16, -1.15), (.02, -1.2), (-.06, -.1), (-.3, .0)], .15, YELLOW, 0, .02); t.side([(.1, -1.1), (.26, -1.16), (.3, -1.5), (.1, -1.72), (-.22, -1.66), (-.3, -1.5), (-.02, -1.52), (.06, -1.36)], .44, STEEL, 0, .012, 1)
    for i in range(4): t.box(-.15 + i * .1, -1.58, -.3, .05, .05, .14, DARK, .008)
    t.pipe([(0, .1, -.22), (0, -.7, -.12)], .03, CHROME); t.done()
# ------------------------------------------------------------------ the famous places
def places():
    ST = mat('basalt', 0xb89a6c, .9); DK = mat('basalt dark', 0x94774e, .9); HO = mat('hollow', 0x2c241c, 1); t = Thing('gateway'); 
    def arch(x, z, w, h, d, m, r, spring, axis='z'):
        pts = [(-w / 2, 0), (-w / 2, h), (w / 2, h), (w / 2, 0), (r, 0), (r, spring)] + [(r * math.cos(a), spring + r * 1.12 * math.sin(a)) for a in [i / 14 * math.pi for i in range(1, 14)]] + [(-r, spring), (-r, 0)]; me = bpy.data.meshes.new('a'); bm = bmesh.new(); f = [bm.verts.new(B((x + p, q, z - d / 2) if axis == 'z' else (x - d / 2, q, z + p))) for p, q in pts]; g = [bm.verts.new(B((x + p, q, z + d / 2) if axis == 'z' else (x + d / 2, q, z + p))) for p, q in pts]; n = len(pts); bm.faces.new(f); bm.faces.new(g[::-1])
        for i in range(n): bm.faces.new((f[(i + 1) % n], f[i], g[i], g[(i + 1) % n]))
        bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); t.keep(me, m, smooth=False)
    arch(0, 0, 17, 14, 7.4, ST, 4.1, 6.4)
    for s in (-1, 1): arch(s * 12, 0, 7.4, 7.6, 6.4, ST, 2.2, 3.4); t.box(s * 12, 7.9, 0, 7.9, .5, 6.9, DK, .1); t.box(s * 12, 8.5, 3, 7.6, .9, .3, ST, .05); t.box(s * 12, 8.5, -3, 7.6, .9, .3, ST, .05)
    for y, e in ((.5, .5), (6.2, .35), (11.2, .4), (14.2, .9), (15.0, .5)): 
        if y > 11 or y < 1: t.box(0, y, 0, 17 + e, .35 if y > 1 else 0.01, 7.4 + e, DK, .08)
        for s in (-1, 1): t.box(s * 6.35, y, 0, 4.4 + e, .3, 7.4 + e, DK, .06)
    for i in range(21): t.box(-8 + i * .8, 15.5, 3.7, .36, .7, .24, ST, .04); t.box(-8 + i * .8, 15.5, -3.7, .36, .7, .24, ST, .04)
    for s in (-1, 1):
        for z in (-3.3, 3.3):
            for i in range(5): t.tube(s * 8.3, 1.6 + i * 3.1, z, .78 - i * .03, 2.9, ST, 'y', 12); t.tube(s * 8.3, 3.15 + i * 3.1, z, 1.0, .3, DK, 'y', 16)
            for a in range(8): t.tube(s * 8.3 + math.cos(a * .785) * .62, 17.1, z + math.sin(a * .785) * .62, .09, 1.5, ST, 'y', 8)
            t.ball(s * 8.3, 17.9, z, .95, ST, (1, 1.15, 1), 20, True); t.tube(s * 8.3, 17.85, z, 1.05, .2, DK, 'y', 20); t.tube(s * 8.3, 19.5, z, .05, 1.1, CHROME, 'y', 8)
        for z in (-3.75, 3.75): t.box(s * 6.35, 9, z, 2.0, 3, .12, HO, .1); t.box(s * 6.35, 3.4, z, 1.6, 2.6, .12, HO, .1)
    t.tube(0, 15.5, 0, 3.9, .8, DK, 'y', 32); t.ball(0, 15.9, 0, 3.7, ST, (1, .9, 1), 32, True); t.done()
    W = mat('csmt stone', 0xc9a877, .85); R = mat('csmt red', 0x8c5a45, .85); GD = mat('csmt dome', 0x8d8a80, .7); t = Thing('csmt'); t.box(0, 5, 0, 30, 10, 12, W, .1); t.box(0, 7.6, 1, 9, 15.2, 13, W, .1)
    for y, w, d in ((.6, 30.8, 12.8), (5.0, 30.5, 12.5), (10.1, 31, 13)): t.box(0, y, 0, w, .4, d, R, .06)
    for y in (5.0, 10.1, 15.3): t.box(0, y, 1, 10, .45, 14, R, .06)
    for i in range(-7, 8):
        if abs(i) < 3: continue
        for y, h in ((2.6, 3.0), (7.3, 2.8)):
            for z, q in ((6.02, 1), (-6.02, -1)): t.box(i * 2, y, z, 1.15, h, .1, HO, .02); t.tube(i * 2, y + h / 2, z, .575, .1, HO, 'z', 16); t.pipe([(i * 2 + .72 * math.cos(a), y + h / 2 + .72 * math.sin(a), z + q * .06) for a in [k / 8 * math.pi for k in range(9)]], .1, R, 4); t.box(i * 2, y - h / 2 - .06, z + q * .08, 1.5, .14, .24, R, .03)
        for z in (6.05, -6.05): t.box(i * 2 + 1, 5, z, .24, 10, .2, W, .03)
    for i in range(33): t.box(-15.2 + i * .95, 10.7, 6.4, .2, .9, .16, W, .03)
    for x in (-2.6, 0, 2.6):
        for y in (8, 12.6): t.box(x, y, 7.52, 1.3, 2.6, .1, HO, .02); t.tube(x, y + 1.3, 7.52, .65, .1, HO, 'z', 16)
    t.box(0, 2.6, 7.55, 3.4, 5.2, .12, HO, .03); t.tube(0, 5.2, 7.55, 1.7, .12, HO, 'z', 24); t.pipe([(1.95 * math.cos(a), 5.2 + 1.95 * math.sin(a), 7.6) for a in [k / 12 * math.pi for k in range(13)]], .2, R); t.tube(0, 10.7, 7.56, 1.15, .16, mat('clock', 0xf3eddc, .5, 0, 0, .25), 'z', 32); t.pipe([(1.2 * math.cos(a), 10.7 + 1.2 * math.sin(a), 7.6) for a in [k / 24 * math.tau for k in range(25)]], .1, R); t.box(0, 11.1, 7.66, .07, .8, .03, DARK, 0); t.box(.25, 10.7, 7.66, .5, .07, .03, DARK, 0)
    def dome(x, y, z, r):
        t.tube(x, y + .3, z, r * 1.08, .6, W, 'y', 16); t.ball(x, y + .55, z, r, GD, (1, 1.35, 1), 24, True); t.tube(x, y + .5 + r * 1.35 + .7, z, .06, 1.6, DARK, 'y', 6)
        for k in range(8): a = k * .785; t.pipe([(x + r * 1.01 * math.cos(a) * math.cos(b), y + .55 + r * 1.36 * math.sin(b), z + r * 1.01 * math.sin(a) * math.cos(b)) for b in [j / 6 * 1.5 for j in range(7)]], r * .035, W, 4)
    t.tube(0, 17, 1, 3.3, 3.6, W, 'y', 8)
    for k in range(8): a = k * .785 + .39; t.box(3.1 * math.cos(a), 17, 1 + 3.1 * math.sin(a), .9, 2.2, .9, HO, .02, (0, -a, 0))
    dome(0, 18.7, 1, 3.3)
    for s in (-1, 1):
        for z in (-4.6, 5.2): t.tube(s * 14.2, 7, z, 1.6, 14, W, 'y', 8); t.tube(s * 14.2, 12.4, z, 1.75, .3, R, 'y', 8); dome(s * 14.2, 14, z, 1.6); t.tube(s * 4.7, 9, z + 1.5, .85, 18, R, 'y', 8); dome(s * 4.7, 18, z + 1.5, .9)
        t.side([(6.1, 10.2), (6.1, 13), (6.3, 13), (6.3, 10.2)], 5, W, s * 9.5, .04)
    t.done(); CO = mat('bridge concrete', 0xd4d1c6, .85); t = Thing('pylon')
    for s in (-1, 1): t.side([(-1.3, 0), (1.3, 0), (1.1, 1), (-1.1, 1)], .001, CO) if False else None; t.pipe([(s * .30, -.2, 0), (s * .34, .16, 0), (s * .03, .72, 0)], .034, CO, 12)
    t.tube(0, .85, 0, .032, .32, CO, 'y', 12, .04, .004); t.box(0, .155, 0, .68, .03, .05, CO, .006); t.done()
want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for f in (tempo, truck, lambda: car('car', BODY, BODY), lambda: car('taxi', BLACKP, TAXIY, True), auto, bus, scooter, tanker, person, trees, yardgear, channel, digger, places): f()
# the same things again, light, for when they are far away
for n, tris in (('car', 900), ('taxi', 900), ('auto', 800), ('bus', 800), ('scooter', 700), ('tanker', 900), ('person', 420), ('leg', 90), ('pallet', 320), ('lamp', 130), ('tank', 150)):
    a = bpy.data.objects[n]; me = a.data; have = sum(len(f.vertices) - 2 for f in me.polygons); o = bpy.data.objects.new(n + '.far', me.copy()); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / have); dg = bpy.context.evaluated_depsgraph_get(); new = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); new.name = n + '.far'; o.modifiers.clear(); o.data = new
# ambient occlusion, path traced, into the corners of every model
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
try:
    import addon_utils; addon_utils.enable('cycles'); pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'CUDA'
    sc.cycles.device = 'GPU'
except Exception as e: print('no gpu', e)
sc.cycles.samples = 48; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 1.2; sc.render.bake.target = 'VERTEX_COLORS'
obs = list(sc.objects)
for o in obs: o.hide_render = True
for o in obs:
    me = o.data; a = me.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a; o.hide_render = False; w.light_settings.distance = 6 if o.name in ('gateway', 'csmt', 'tree', 'palm', 'bus') else .9; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); o.hide_render = True
    if o.name in ('gateway', 'csmt'):  # walls too big for shade that is only known at their corners
        for d in a.data: d.color = [max(.62, v) for v in d.color[:3]] + [1]
for o in obs: o.hide_render = False
for i, o in enumerate(obs): o.location = ((i % 8) * 12, (i // 8) * -14, 0)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models.blend'); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); print('SAVED', len(obs), sum(len(o.data.polygons) for o in obs))
