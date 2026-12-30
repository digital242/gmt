"""Cars after the pictures the user gave, made in Blender: real windows, seats inside, wheels in arches that are cut out of the sides.
kaali: the black and yellow town taxi, a boxy sedan of the sixties. vilayati: the tall round cab. Our own badges.
Usage: python scripts/blender/cabs.py FOLDER NAME... | ... FOLDER look NAME... | ... FOLDER join"""
import sys, os, math, pickle, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bpy, kit
from kit import TAU, mix
from base import Yard
BLACK, YEL, CHROME, DARK, SEAT, GLASS = 0x0b0c0e, 0xe8a51c, 0xd0d4d8, 0x17181a, 0x3a2a20, 0x3a4640
class Car(Yard):
    n = 'body'
    def side(s, mat, hexa, P, x0, x1, bevel=0.004): return s.plate('body', mat, hexa, P, x0, x1, bevel, True)
    def pane(s, P, inset=0.0):
        """One sheet of glass through four corners, given for the left; a middle one is given with both sides."""
        return s.mesh('body', 'glass', GLASS, P, [tuple(range(len(P)))], solid=0.005)
    def tyre(s, r, w, rim, hub=CHROME, dish=0xc4c8cc):
        n = 'spin'; s.turn(n, 'rubber', 0x1a1b1d, (0, 0, 0), (1, 0, 0), [(rim, -w * 0.42), (r * 0.9, -w * 0.5), (r * 0.985, -w * 0.4), (r, -w * 0.2), (r, w * 0.2), (r * 0.985, w * 0.4), (r * 0.9, w * 0.5), (rim, w * 0.42)], 40, cap=False)
        s.turn(n, 'paint', dish, (0, 0, 0), (1, 0, 0), [(rim * 1.02, -w * 0.4), (rim * 1.02, w * 0.4), (rim * 0.97, w * 0.46), (rim * 0.9, w * 0.42), (rim * 0.84, w * 0.2), (rim * 0.62, w * 0.28), (rim * 0.5, w * 0.42), (rim * 0.4, w * 0.44)], 36, cap=False); [s.turn(n, 'dark', 0x141517, (w * 0.235, math.cos(a) * rim * 0.73, math.sin(a) * rim * 0.73), (1, 0, 0), [(rim * 0.07, 0), (rim * 0.07, w * 0.05), (0.001, w * 0.05)], 10) for a in (TAU * i / 12 for i in range(12))]
        s.turn(n, 'chrome', hub, (0, 0, 0), (1, 0, 0), [(rim * 0.42, w * 0.4), (rim * 0.4, w * 0.5), (rim * 0.26, w * 0.6), (0.001, w * 0.64)], 26, cap=False)
    def seats(s, y, zf, zb, x, w, hexa=SEAT):
        for e in (-1, 1): s.box('body', 'leather', hexa, (e * x, y, zf + 0.02), (w, 0.16, 0.5), 0.05, seg=3); s.box('body', 'leather', hexa, (e * x, y + 0.32, zf - 0.25), (w, 0.56, 0.13), 0.05, 0.2, seg=3)
        s.box('body', 'leather', hexa, (0, y, zb + 0.04), (x * 2 + w, 0.17, 0.5), 0.05, seg=3); s.box('body', 'leather', hexa, (0, y + 0.34, zb - 0.24), (x * 2 + w, 0.58, 0.14), 0.05, 0.22, seg=3)
    def hollow(s, o, x, y0, z0, z1, y1=1.6):
        """Room for people: taken out of the solid."""
        return s.box('body', 'dark', DARK, (0, (y0 + y1) / 2, (z0 + z1) / 2), (2 * x, y1 - y0, z1 - z0), 0.0)
    def wells(s, X, y, Z, r): return [s.turn('body', 'dark', 0x101112, (e * (X - 0.27), y, z), (e, 0, 0), [(r, 0), (r, 0.5)], 40) for z in Z for e in (-1, 1)]
    def linings(s, X, y, Z, r, lip=0x0b0c0e):
        for z in Z: s.turn('body', 'dark', 0x101112, (X - 0.26, y, z), (1, 0, 0), [(r - 0.006, 0), (r - 0.006, 0.24)], 28, True, a0=1.35, a1=4.93, cap=False); s.turn('body', 'dark', 0x0a0a0b, (X - 0.268, y, z), (1, 0, 0), [(r + 0.008, 0), (0.001, 0.004)], 26, True, cap=False); s.pipe('body', 'paint', lip, [(X + 0.004, y + math.sin(a) * (r + 0.006), z + math.cos(a) * (r + 0.006)) for a in (-0.16 + (math.pi + 0.32) * i / 22 for i in range(23))], 0.016, 8, 1, True)
def kaali(s):
    X, R, Z = 0.73, 0.29, (1.2, -1.14); F, B = 1.86, -2.06
    low = s.loft('body', 'paint', BLACK, [(B, 0.4, 0.84, X - 0.06, 14), (B + 0.04, 0.34, 0.9, X - 0.02, 14), (B + 0.5, 0.29, 0.915, X, 14), (-1.1, 0.27, 0.91, X, 14), (0.7, 0.27, 0.9, X, 14), (1.1, 0.28, 0.885, X - 0.005, 13), (F - 0.3, 0.3, 0.86, X - 0.015, 13), (F - 0.04, 0.34, 0.83, X - 0.03, 12), (F, 0.4, 0.8, X - 0.06, 12)], 1, 32)
    s.carve(low, [*s.wells(X, R + 0.01, Z, 0.335), s.hollow(low, X - 0.075, 0.3, -1.12, 0.66)]); s.linings(X, R + 0.01, Z, 0.335)
    # fins at the back, and the raised edges of bonnet and boot
    s.side('paint', BLACK, [(-1.2, 0.86), (B + 0.05, 0.86), (B + 0.0, 0.94), (B + 0.12, 0.942), (-1.3, 0.912)], X - 0.09, X - 0.012, 0.012); s.side('paint', BLACK, [(0.72, 0.87), (F - 0.08, 0.79), (F - 0.1, 0.838), (0.72, 0.908)], X - 0.12, X - 0.03, 0.012); s.box('body', 'paint', BLACK, (0, 0.905, 1.2), (0.16, 0.03, 1.1), 0.012)
    # the house: thin posts, big windows, a yellow roof
    A0, A1, C0, C1 = (0.655, 0.9, 0.78), (0.565, 1.385, 0.36), (0.655, 0.905, -1.36), (0.56, 1.375, -0.98); roof = [(0.42, 1.385, 1.4, 0.55, 5), (0.34, 1.36, 1.435, 0.59, 6), (0.0, 1.35, 1.465, 0.605, 7), (-0.6, 1.35, 1.468, 0.605, 7), (-0.92, 1.355, 1.44, 0.59, 6), (-1.02, 1.37, 1.395, 0.55, 5)]; s.loft('body', 'paint', YEL, roof[::-1], 1, 26); s.box('body', 'dark', 0xb8ac94, (0, 1.352, -0.3), (1.1, 0.012, 1.2), 0.004)
    post = lambda a, b, r, h=BLACK: s.rod('body', 'paint', h, a, b, r, 8, both=True); post(A0, A1, 0.021); mid = lambda y: mix(0.655, 0.575, (y - 0.9) / 0.48)
    s.side('paint', BLACK, [(-0.3, 0.9), (-0.36, 0.9), (-0.35, 1.38), (-0.3, 1.38)], 0.6, 0.64, 0.004); s.mesh('body', 'paint', BLACK, [(0.662, 0.9, -1.12), (0.662, 0.9, -1.4), (0.57, 1.385, -1.03), (0.575, 1.385, -0.92), (0.63, 0.9, -1.12), (0.63, 0.9, -1.4), (0.54, 1.385, -1.03), (0.545, 1.385, -0.92)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2)], mirror=True, bevel=0.004)
    for e in (-1, 1): g = lambda y, z, o=0.0: (e * (mid(y) - 0.006 - o), y, z); s.pane([g(0.915, 0.72), g(0.915, -0.29), g(1.37, -0.29), g(1.37, 0.37)]); s.pane([g(0.915, -0.37), g(0.915, -1.12), g(1.37, -0.93), g(1.37, -0.37)]); s.rod('body', 'chrome', CHROME, g(0.915, 0.44, -0.008), g(1.37, 0.4, -0.008), 0.007, 6)
    s.pane([(-0.62, 0.92, 0.775), (0.62, 0.92, 0.775), (0.54, 1.38, 0.375), (-0.54, 1.38, 0.375)]); s.pane([(0.61, 0.93, -1.385), (-0.61, 0.93, -1.385), (-0.53, 1.37, -1.02), (0.53, 1.37, -1.02)]); s.pipe('body', 'dark', DARK, [(-0.63, 0.915, 0.785), (0.63, 0.915, 0.785), (0.55, 1.385, 0.375), (-0.55, 1.385, 0.375), (-0.63, 0.915, 0.785)], 0.012, 6, 1); s.pipe('body', 'dark', DARK, [(-0.62, 0.925, -1.395), (0.62, 0.925, -1.395), (0.54, 1.375, -1.025), (-0.54, 1.375, -1.025), (-0.62, 0.925, -1.395)], 0.012, 6, 1)
    s.pipe('body', 'chrome', CHROME, [(0.665, 0.905, -1.38), (0.6, 1.36, -1.0), (0.612, 1.385, -0.9), (0.618, 1.39, 0.3), (0.6, 1.36, 0.4), (0.668, 0.905, 0.8)], 0.009, 6, 4, True); [s.rod('body', 'dark', DARK, (e, 0.915, 0.81), (e + 0.34, 1.13, 0.6), 0.007, 5) for e in (-0.42, -0.02)]
    # chrome: the belt from lamp to lamp, the sill, handles, seams
    s.pipe('body', 'chrome', CHROME, [(X - 0.02, 0.8, F - 0.04), (X + 0.004, 0.815, 1.3), (X + 0.006, 0.825, 0), (X + 0.004, 0.835, -1.3), (X - 0.012, 0.84, B + 0.03)], 0.0095, 8, 4, True); s.box('body', 'chrome', CHROME, (X + 0.002, 0.3, 0.03), (0.014, 0.035, 1.62), 0.004, both=True)
    for z in (0.66, -0.33, -1.0 + 0.16): s.box('body', 'dark', 0x040405, (X + 0.0035, 0.6, z), (0.004, 0.56, 0.009), 0, both=True)
    s.box('body', 'dark', 0x040405, (X + 0.0035, 0.335, 0.16), (0.004, 0.008, 1.0), 0, both=True); [s.box('body', 'chrome', CHROME, (X + 0.018, 0.775, z), (0.022, 0.022, 0.12), 0.008, both=True) for z in (-0.24, -0.8 + 0.05)]
    # face and tail
    s.box('body', 'dark', DARK, (0, 0.63, F - 0.005), (0.96, 0.24, 0.05), 0.01); [s.box('body', 'chrome', CHROME, (0, 0.535 + i * 0.038, F + 0.022), (0.94, 0.012, 0.014), 0.003) for i in range(6)]; s.pipe('body', 'chrome', CHROME, [(-0.49, 0.51, F + 0.02), (0.49, 0.51, F + 0.02), (0.49, 0.75, F + 0.02), (-0.49, 0.75, F + 0.02), (-0.49, 0.51, F + 0.02)], 0.011, 6, 1); s.gem2 = None
    s.turn('body', 'chrome', CHROME, (0.575, 0.63, F - 0.03), (0, 0, 1), [(0.105, 0), (0.108, 0.05), (0.088, 0.07)], 26, True, cap=False); s.turn('body', 'lamp', 0xfff4d8, (0.575, 0.63, F - 0.03), (0, 0, 1), [(0.09, 0.055), (0.07, 0.085), (0.001, 0.1)], 24, True, cap=False); s.box('body', 'lamp', 0xff9a20, (0.6, 0.455, F - 0.015), (0.12, 0.05, 0.04), 0.012, both=True)
    s.pipe('body', 'chrome', CHROME, [(-X - 0.01, 0.4, F - 0.26), (-X + 0.0, 0.4, F - 0.04), (-X + 0.1, 0.4, F + 0.09), (0, 0.4, F + 0.13), (X - 0.1, 0.4, F + 0.09), (X, 0.4, F - 0.04), (X + 0.01, 0.4, F - 0.26)], 0.034, 10, 5); s.pipe('body', 'chrome', CHROME, [(-X - 0.01, 0.42, B + 0.26), (-X, 0.42, B + 0.03), (-X + 0.1, 0.42, B - 0.08), (0, 0.42, B - 0.11), (X - 0.1, 0.42, B - 0.08), (X, 0.42, B + 0.03), (X + 0.01, 0.42, B + 0.26)], 0.034, 10, 5)
    for z, k in ((F + 0.12, 1), (B - 0.1, -1)): s.box('body', 'chrome', CHROME, (0.34, 0.43, z), (0.05, 0.17, 0.07), 0.02, both=True)
    s.box('body', 'red', 0xc01810, (0.64, 0.76, B - 0.005), (0.085, 0.2, 0.04), 0.014, both=True); s.box('body', 'chrome', CHROME, (0.64, 0.76, B + 0.0), (0.105, 0.22, 0.03), 0.012, both=True); s.box('body', 'lamp', 0xff9a20, (0.64, 0.63, B - 0.005), (0.08, 0.05, 0.035), 0.01, both=True); s.box('body', 'chrome', CHROME, (0, 0.74, B - 0.012), (0.3, 0.03, 0.03), 0.01); s.box('body', 'dark', 0x040405, (0, 0.888, B + 0.05), (1.2, 0.006, 0.006), 0)
    s.turn('body', 'chrome', CHROME, (0.79, 0.98, 0.66), (0, 0, -1), [(0.001, -0.02), (0.05, 0), (0.05, 0.012), (0.001, 0.014)], 16, True, cap=False); s.rod('body', 'chrome', CHROME, (0.7, 0.9, 0.7), (0.78, 0.97, 0.67), 0.007, 6, both=True); s.box('body', 'dark', 0x1c1a18, (0, 0.8, 0.6), (1.24, 0.2, 0.22), 0.03); s.seats(0.47, -0.12, -0.82, 0.32, 0.5); s.box('body', 'dark', 0x242220, (0, 0.315, -0.2), (1.28, 0.02, 1.7), 0)
    # the rack on the roof
    y = 1.5
    for e in (-1, 1): s.pipe('body', 'chrome', CHROME, [(e * 0.44, y + 0.0, 0.34), (e * 0.46, y + 0.085, 0.3), (e * 0.46, y + 0.1, -0.3), (e * 0.46, y + 0.085, -0.9), (e * 0.44, y, -0.94)], 0.013, 8, 6); s.pipe('body', 'chrome', CHROME, [(e * 0.44, y + 0.025, 0.32), (e * 0.46, y + 0.03, -0.3), (e * 0.44, y + 0.025, -0.92)], 0.01, 6, 4); [s.rod('body', 'chrome', CHROME, (e * 0.46, y - 0.12, z), (e * 0.46, y + 0.1, z), 0.009, 6) for z in (0.2, -0.3, -0.8)]
    for z in (0.33, -0.93): s.pipe('body', 'chrome', CHROME, [(-0.44, y, z), (-0.2, y + 0.085, z * 1.01), (0.2, y + 0.085, z * 1.01), (0.44, y, z)], 0.012, 8, 5)
    [s.rod('body', 'chrome', CHROME, (-0.45, y + 0.02, 0.22 - i * 0.147), (0.45, y + 0.02, 0.22 - i * 0.147), 0.0075, 6) for i in range(8)]; s.tyre(R, 0.155, 0.185)
def vilayati(s):
    X, R, Z = 0.86, 0.335, (1.476, -1.41); F, B = 2.24, -2.33; A = 0x0a0b0d
    low = s.loft('body', 'paint', A, [(B, 0.44, 0.86, X - 0.24, 5), (B + 0.05, 0.36, 0.98, X - 0.12, 6), (B + 0.35, 0.3, 1.04, X - 0.03, 8), (-1.4, 0.27, 1.05, X, 9), (0.86, 0.27, 1.02, X, 9), (1.2, 0.28, 1.01, X - 0.01, 8), (1.7, 0.3, 0.98, X - 0.03, 7), (F - 0.2, 0.33, 0.92, X - 0.07, 6), (F - 0.04, 0.38, 0.85, X - 0.13, 5.5), (F, 0.44, 0.78, X - 0.2, 5)], 1, 34)
    s.carve(low, [*s.wells(X, R + 0.01, Z, 0.385), s.hollow(low, X - 0.08, 0.3, -1.62, 0.84, 1.9)]); s.linings(X, R + 0.01, Z, 0.385, A)
    s.loft('body', 'paint', A, [(0.86, 0.86, 1.09, 0.5, 4), (1.3, 0.84, 1.11, 0.47, 4), (1.8, 0.8, 1.08, 0.41, 3.8), (F - 0.1, 0.72, 1.0, 0.35, 3.6), (F + 0.01, 0.7, 0.92, 0.31, 3.6)], 2, 22)
    s.loft('body', 'paint', A, [(1.0, 0.5, 1.02, 0.13, 3), (1.4, 0.5, 1.045, 0.18, 2.8), (1.8, 0.5, 1.02, 0.19, 2.6), (F - 0.12, 0.5, 0.94, 0.17, 2.6), (F - 0.0, 0.54, 0.86, 0.13, 2.6)], 2, 18, both=True, at=0.62)
    roof = [(0.52, 1.66, 1.7, 0.6, 5), (0.42, 1.64, 1.75, 0.67, 5), (0.1, 1.62, 1.815, 0.71, 6), (-0.7, 1.62, 1.834, 0.72, 6), (-1.5, 1.62, 1.815, 0.71, 6), (-1.86, 1.62, 1.76, 0.67, 5), (-2.0, 1.63, 1.69, 0.6, 5)]; s.loft('body', 'paint', A, roof[::-1], 1, 28); s.box('body', 'dark', 0xb0a898, (0, 1.618, -0.7), (1.3, 0.012, 2.3), 0.004)
    w = lambda y: mix(0.8, 0.69, (y - 1.03) / 0.6); s.rod('body', 'paint', A, (0.79, 1.02, 0.96), (0.68, 1.66, 0.5), 0.034, 8, both=True)
    s.side('paint', A, [(-0.13, 1.02), (-0.24, 1.02), (-0.23, 1.64), (-0.14, 1.64)], 0.7, 0.775, 0.006); s.side('paint', A, [(-1.15, 1.02), (-1.25, 1.02), (-1.24, 1.64), (-1.16, 1.64)], 0.7, 0.775, 0.006)
    s.mesh('body', 'paint', A, [(0.805, 1.03, -1.86), (0.76, 1.03, -2.17), (0.66, 1.66, -1.95), (0.695, 1.66, -1.74), (0.76, 1.03, -1.86), (0.71, 1.03, -2.17), (0.61, 1.66, -1.95), (0.65, 1.66, -1.74)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2)], mirror=True, bevel=0.006)
    for e in (-1, 1): g = lambda y, z: (e * (w(y) - 0.008), y, z); s.pane([g(1.04, 0.92), g(1.04, -0.13), g(1.63, -0.13), g(1.63, 0.53)]); s.pane([g(1.04, -0.25), g(1.04, -1.15), g(1.63, -1.15), g(1.63, -0.25)]); s.pane([g(1.04, -1.26), g(1.04, -1.86), g(1.63, -1.74), g(1.63, -1.26)])
    s.pane([(-0.75, 1.05, 0.955), (0.75, 1.05, 0.955), (0.65, 1.65, 0.515), (-0.65, 1.65, 0.515)]); s.pane([(0.68, 1.06, -2.15), (-0.68, 1.06, -2.15), (-0.6, 1.64, -1.95), (0.6, 1.64, -1.95)]); s.pipe('body', 'dark', DARK, [(-0.76, 1.04, 0.965), (0.76, 1.04, 0.965), (0.66, 1.655, 0.515), (-0.66, 1.655, 0.515), (-0.76, 1.04, 0.965)], 0.014, 6, 1); s.pipe('body', 'dark', DARK, [(-0.69, 1.05, -2.16), (0.69, 1.05, -2.16), (0.61, 1.65, -1.955), (-0.61, 1.65, -1.955), (-0.69, 1.05, -2.16)], 0.014, 6, 1); [s.rod('body', 'dark', DARK, (e, 1.05, 0.985), (e + 0.42, 1.3, 0.79), 0.008, 5) for e in (-0.5, 0.02)]
    for z in (0.98, -0.18, -1.2): s.box('body', 'dark', 0x040405, (X + 0.003, 0.66, z), (0.004, 0.7, 0.01), 0, both=True)
    s.box('body', 'dark', 0x040405, (X + 0.003, 0.34, -0.1), (0.004, 0.009, 2.1), 0, both=True); [s.box('body', 'dark', 0x1a1b1d, (X + 0.02, 0.93, z), (0.028, 0.032, 0.16), 0.01, both=True) for z in (-0.04, -0.34)]; s.box('body', 'dark', 0x141517, (X + 0.006, 0.6, -0.1), (0.018, 0.07, 1.98), 0.006, both=True)
    # face: a tall grille with a chrome frame, round lamps on the wings
    s.box('body', 'dark', DARK, (0, 0.68, F + 0.01), (0.54, 0.44, 0.06), 0.02); [s.box('body', 'chrome', CHROME, (0, 0.5 + i * 0.038, F + 0.044), (0.5, 0.01, 0.012), 0.002) for i in range(11)]; s.pipe('body', 'chrome', CHROME, [(-0.26, 0.46, F + 0.03), (0.26, 0.46, F + 0.03), (0.28, 0.82, F + 0.03), (0.2, 0.93, F + 0.02), (-0.2, 0.93, F + 0.02), (-0.28, 0.82, F + 0.03), (-0.26, 0.46, F + 0.03)], 0.016, 8, 1)
    s.turn('body', 'chrome', CHROME, (0.6, 0.75, F - 0.04), (0.12, 0, 1), [(0.125, 0), (0.128, 0.05), (0.104, 0.075)], 28, True, cap=False); s.turn('body', 'lamp', 0xfff4d8, (0.6, 0.75, F - 0.04), (0.12, 0, 1), [(0.106, 0.06), (0.08, 0.1), (0.001, 0.115)], 26, True, cap=False); s.box('body', 'lamp', 0xff9a20, (0.69, 0.57, F - 0.02), (0.1, 0.05, 0.05), 0.015, both=True)
    s.pipe('body', 'dark', 0x101113, [(-X + 0.01, 0.42, F - 0.44), (-X + 0.06, 0.42, F - 0.14), (-0.55, 0.42, F + 0.06), (0, 0.42, F + 0.1), (0.55, 0.42, F + 0.06), (X - 0.06, 0.42, F - 0.14), (X - 0.01, 0.42, F - 0.44)], 0.066, 10, 5); s.pipe('body', 'dark', 0x101113, [(-X + 0.02, 0.44, B + 0.4), (-X + 0.08, 0.44, B + 0.1), (-0.5, 0.44, B - 0.05), (0, 0.44, B - 0.07), (0.5, 0.44, B - 0.05), (X - 0.08, 0.44, B + 0.1), (X - 0.02, 0.44, B + 0.4)], 0.066, 10, 5)
    s.box('body', 'red', 0xc01810, (0.66, 0.84, B + 0.1), (0.13, 0.3, 0.1), 0.03, 0.1, both=True); s.box('body', 'chrome', CHROME, (0, 0.86, B + 0.0), (0.4, 0.04, 0.04), 0.012); s.box('body', 'dark', DARK, (0.97, 1.12, 0.86), (0.2, 0.16, 0.09), 0.04, both=True); s.rod('body', 'dark', DARK, (0.82, 1.04, 0.9), (0.92, 1.1, 0.88), 0.014, 6, both=True)
    s.box('body', 'dark', 0x1c1a18, (0, 0.94, 0.8), (1.46, 0.24, 0.24), 0.04); s.seats(0.6, 0.06, -1.3, 0.38, 0.54, 0x2a2c30); s.box('body', 'dark', 0x242220, (0, 0.315, -0.4), (1.52, 0.02, 2.4), 0); s.box('body', 'visor', 0x6a7478, (0, 1.3, -0.32), (1.3, 0.6, 0.012), 0); s.tyre(R, 0.2, 0.215, 0xb8bcc0, 0xb0b4b8)
ALL = dict(kaali=(kaali, 26000, 0.35), vilayati=(vilayati, 26000, 0.4)); LO = dict(kaali=2600, vilayati=2600); WHEELS = dict(kaali=(0.29, 0.66, (1.2, -1.14)), vilayati=(0.335, 0.77, (1.476, -1.41)))
if __name__ == '__main__':
    folder, rest = sys.argv[1], sys.argv[2:]; os.makedirs(folder, exist_ok=True)
    if rest[0] == 'join':
        for n in ALL: kit.write(f'public/models/car_{n}.glb', {k.replace('spin', 'wheel'): v for k, v in pickle.load(open(f'{folder}/{n}.pkl', 'rb')).items()})
        sys.exit()
    if rest[0] == 'look':
        import look
        for k in rest[1:]:
            for view in (0, 1):
                s = Car(); ALL[k][0](s); s.floor = 0; s.coat2 = 0; R, X, Z = WHEELS[k]
                for q in [q for q in s.obs if q['node'] == 'spin']:
                    for x in (X, -X):
                        for z in Z: o = q['o'].copy(); o.data = q['o'].data.copy(); s.col.objects.link(o); o.location = (x, -z, R); o.rotation_euler = (0, 0, 0 if x > 0 else math.pi); s.obs.append({**q, 'o': o})
                    q['o'].hide_render = True
                look.shoot(s, os.path.join(folder, f'{k}{view}.png'), 0x888888, (900, 520), (0, 0.62, 0), (-6.6, 1.1, 0.9) if view == 0 else (-3.4, 1.7, 4.4), 52 if view == 0 else 42)
        sys.exit()
    for k in rest: s = Car(); f, most, reach = ALL[k]; f(s); s.reach = reach; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, LO[k], 20, most); pickle.dump(raw[0], open(os.path.join(folder, k + '.pkl'), 'wb')); print(k, t, list(raw[0]), flush=True)
