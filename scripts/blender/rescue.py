"""The ambulance and the fire engine, made in Blender. Our own shapes; no red cross anywhere, that sign is not ours to use.
Usage: python scripts/blender/rescue.py FOLDER NAME... | ... FOLDER look NAME... | ... FOLDER join"""
import sys, os, math, pickle
sys.path.insert(0, os.path.dirname(__file__))
import bpy, kit
from kit import TAU
from base import Yard, STEEL, DARK, WHITE
RED, RED2, YEL, BLUE, GREEN, TYRE = 0xb81818, 0x8e1010, 0xf2d21e, 0x2a5aff, 0x1f9a5a, 0x1c1d1f
def stripes(s, x, y, h, z0, z1, a, b, n):
    """A chequered band along both flanks."""
    d = (z1 - z0) / n
    for i in range(n):
        for j in range(2): s.box('body', 'paint', a if (i + j) % 2 else b, (x, y + (j - 0.5) * h / 2, z0 + (i + 0.5) * d), (0.012, h / 2, d), 0, both=True)
def beacon(s, y, z, w, front=True):
    s.box('body', 'dark', 0x141518, (0, y, z), (w, 0.06, 0.3), 0.02)
    for e in (-1, 1): s.box('body', 'lamp', 0xff2418 if e > 0 else 0x2a5aff, (e * w * 0.27, y + 0.09, z), (w * 0.42, 0.13, 0.24), 0.03)
def road(s, r, w):
    """A road tyre on a steel rim, looking to the left."""
    s.turn('spin', 'rubber', TYRE, (0, 0, 0), (1, 0, 0), [(r * 0.62, -w * 0.46), (r * 0.9, -w * 0.5), (r, -w * 0.36), (r, w * 0.36), (r * 0.9, w * 0.5), (r * 0.62, w * 0.46)], 34, cap=False); [s.turn('spin', 'dark', 0x0e0e0f, (x, 0, 0), (1, 0, 0), [(r * 1.002, -0.006), (r * 1.002, 0.006)], 34, cap=False) for x in (-w * 0.2, 0, w * 0.2)]
    s.turn('spin', 'chrome', 0xa8acb0, (0, 0, 0), (1, 0, 0), [(r * 0.63, w * 0.44), (r * 0.58, w * 0.4), (r * 0.5, w * 0.22), (r * 0.26, w * 0.3), (r * 0.2, w * 0.42), (0.001, w * 0.44)], 28, cap=False); [s.turn('spin', 'dark', 0x2a2c2e, (w * 0.24, math.cos(a) * r * 0.4, math.sin(a) * r * 0.4), (1, 0, 0), [(r * 0.075, 0), (r * 0.075, w * 0.06), (0.001, w * 0.06)], 10) for a in (TAU * i / 8 for i in range(8))]
def arches(s, bodies, X, y, Z, r):
    """Room for the wheels, cut out of the sides."""
    for o in bodies: s.carve(o, [s.turn('body', 'dark', 0x101112, (e * (X - 0.3), y, z), (e, 0, 0), [(r, 0), (r, 0.5)], 40) for z in Z for e in (-1, 1)])
    for z in Z: s.turn('body', 'dark', 0x141517, (X - 0.26, y, z), (1, 0, 0), [(r - 0.012, 0), (r - 0.012, 0.27), (r + 0.022, 0.274), (r + 0.022, 0.2)], 26, True, a0=1.5, a1=4.78, cap=False); s.turn('body', 'dark', 0x0a0a0b, (X - 0.29, y, z), (1, 0, 0), [(r + 0.01, 0), (0.001, 0.004)], 24, True, cap=False)
def ambulance(s):
    """The high-roofed van of the drawing: 4.76 m long, 1.97 wide, 2.42 tall, 2.92 between the wheels; a short nose, upright sides, windows all along."""
    A, F, R = WHITE, 2.27, -2.48; X = 0.955
    low = s.loft('body', 'paint', A, [(R, 0.46, 1.62, X - 0.05, 12), (R + 0.06, 0.4, 1.66, X, 12), (-0.2, 0.38, 1.66, X + 0.01, 12), (1.2, 0.38, 1.6, X, 11), (1.52, 0.38, 1.36, X, 10), (1.72, 0.39, 1.14, X - 0.01, 10), (F - 0.16, 0.42, 0.98, X - 0.03, 9), (F - 0.03, 0.46, 0.92, X - 0.06, 8), (F, 0.5, 0.88, X - 0.1, 8)], 1, 28)
    s.loft('body', 'paint', A, [(R + 0.02, 1.5, 2.3, X - 0.1, 9), (R + 0.12, 1.5, 2.4, X - 0.06, 9), (-1.0, 1.5, 2.42, X - 0.05, 9), (0.55, 1.5, 2.42, X - 0.06, 9), (0.8, 1.5, 2.36, X - 0.07, 9), (1.02, 1.5, 2.04, X - 0.07, 9), (1.2, 1.48, 1.72, X - 0.06, 9)], 1, 28)
    s.mesh('body', 'visor', 0x18201f, [(-0.8, 1.2, 1.66), (0.8, 1.2, 1.66), (0.74, 1.98, 1.09), (-0.74, 1.98, 1.09)], [(0, 1, 2, 3)], solid=0.03)
    for P in ([(1.4, 1.26), (1.0, 1.84), (0.52, 1.84), (0.52, 1.26)],): s.plate('body', 'visor', 0x18201f, P, X - 0.02, X + 0.014, 0.004, True)
    for z0, z1 in ((-0.86, 0.36), (-2.3, -1.0)): s.box('body', 'visor', 0xd4dde0 if z0 < -1 else 0x18201f, (X + 0.0, 1.56, (z0 + z1) / 2), (0.034, 0.56, z1 - z0), 0.03, both=True)
    for z, y0, y1 in ((0.44, 0.46, 1.66), (-0.93, 0.46, 1.66), (1.42, 0.78, 1.24)): s.box('body', 'dark', 0x86888a, (X + 0.012, (y0 + y1) / 2, z), (0.01, y1 - y0, 0.014), 0, both=True)
    s.box('body', 'dark', 0x86888a, (X + 0.013, 1.2, -0.98), (0.012, 0.02, 2.9), 0, both=True); s.box('body', 'dark', 0x2a2c2e, (X + 0.014, 1.9, -0.95), (0.02, 0.03, 2.9), 0, both=True); [s.box('body', 'chrome', STEEL, (X + 0.022, 1.12, z), (0.03, 0.04, 0.16), 0.008, both=True) for z in (0.6, -0.74)]
    stripes(s, X + 0.016, 0.86, 0.26, -2.36, 1.36, YEL, GREEN, 16); s.box('body', 'paint', RED, (X + 0.016, 0.66, -0.5), (0.012, 0.05, 3.7), 0, both=True)
    s.box('body', 'dark', DARK, (0, 0.5, F + 0.02), (1.9, 0.24, 0.2), 0.05); s.box('body', 'dark', DARK, (0, 0.5, R - 0.04), (1.9, 0.2, 0.16), 0.04); s.box('body', 'dark', DARK, (0, 0.8, F), (0.98, 0.2, 0.05), 0.02); [s.box('body', 'chrome', STEEL, (0, 0.73 + i * 0.035, F + 0.026), (0.94, 0.008, 0.012), 0) for i in range(5)]
    s.box('body', 'lamp', 0xfff4d8, (0.67, 0.8, F - 0.03), (0.3, 0.2, 0.08), 0.03, both=True); s.box('body', 'lamp', 0xff9a20, (0.86, 0.8, F - 0.07), (0.07, 0.18, 0.08), 0.02, both=True); s.box('body', 'red', 0xd02018, (0.86, 0.9, R - 0.012), (0.12, 0.4, 0.05), 0.02, both=True); s.box('body', 'dark', DARK, (0, 0.62, F + 0.11), (0.5, 0.12, 0.02), 0.005)
    s.box('body', 'visor', 0x18201f, (0.42, 1.42, R - 0.012), (0.68, 0.5, 0.03), 0.03, both=True); s.box('body', 'visor', 0x18201f, (0.4, 2.02, R + 0.03), (0.62, 0.4, 0.05), 0.03, both=True); s.box('body', 'dark', 0x55585c, (0, 1.3, R - 0.014), (0.02, 1.7, 0.03), 0); [s.box('body', 'dark', DARK, (0.88, y, R - 0.02), (0.06, 0.1, 0.03), 0.01, both=True) for y in (1.1, 1.7)]; s.box('body', 'chrome', STEEL, (0.08, 1.1, R - 0.03), (0.05, 0.16, 0.03), 0.01)
    arches(s, [low], X, 0.36, (1.46, -1.46), 0.4)
    s.box('body', 'dark', DARK, (1.07, 1.34, 1.26), (0.16, 0.26, 0.09), 0.03, both=True); s.rod('body', 'dark', DARK, (0.93, 1.28, 1.28), (1.02, 1.32, 1.28), 0.018, 6, both=True); beacon(s, 2.42, 0.42, 1.44); s.box('body', 'lamp', 0x2a5aff, (0.6, 2.42, R + 0.24), (0.3, 0.1, 0.14), 0.03, both=True); s.box('body', 'dark', 0xd8dadc, (0, 2.45, -0.9), (0.7, 0.12, 0.8), 0.05); [s.rod('body', 'dark', DARK, (e * 0.3 - 0.3, 1.22, 1.7), (e * 0.3 + 0.1, 1.52, 1.47), 0.01, 5) for e in (0, 2)]
    road(s, 0.34, 0.2)
def damkal(s):
    """The engine of the drawings: a flat cab with two panes, roller shutters down the sides and at the back, a ladder the whole length of the roof, hard hoses beside it, a cannon and three floodlights."""
    R, F, B, X = RED, 3.42, -3.38, 1.13
    s.b(0x222426, (0, 0.72, 0), (0.9, 0.24, 6.3), 'dark')
    cab = s.loft('body', 'paint', R, [(1.7, 0.62, 2.46, X, 12), (1.76, 0.58, 2.5, X + 0.02, 12), (2.9, 0.58, 2.5, X + 0.02, 12), (3.12, 0.6, 2.44, X + 0.01, 11), (3.26, 0.62, 2.2, X, 10), (F - 0.03, 0.66, 1.5, X - 0.01, 10), (F, 0.7, 1.4, X - 0.05, 9)], 1, 28)
    for e in (-1, 1): s.mesh('body', 'visor', 0x18201f, [(e * 0.04, 1.52, F - 0.0), (e * 1.04, 1.52, F - 0.03), (e * 1.0, 2.24, F - 0.2), (e * 0.04, 2.24, F - 0.17)], [(0, 1, 2, 3)], solid=0.03); s.rod('body', 'dark', DARK, (e * 0.62, 1.5, F + 0.02), (e * 0.24, 1.96, F - 0.09), 0.012, 5)
    s.box('body', 'visor', 0x18201f, (X + 0.018, 1.88, 2.72), (0.03, 0.62, 0.76), 0.03, both=True); [s.box('body', 'dark', 0x3a0808, (X + 0.022, (y0 + 2.2) / 2, z), (0.012, 2.2 - y0, 0.016), 0, both=True) for z, y0 in ((2.24, 1.1), (3.16, 0.8))]; s.box('body', 'chrome', STEEL, (X + 0.03, 1.34, 2.38), (0.03, 0.05, 0.18), 0.01, both=True); [s.box('body', 'dark', 0x2a2c2e, (X + 0.022, 1.98 + i * 0.05, 1.98), (0.02, 0.025, 0.36), 0, both=True) for i in range(7)]
    back = s.box('body', 'paint', R, (0, 1.6, -0.86), (2 * X + 0.04, 1.78, 5.04), 0.04); s.box('body', 'chrome', STEEL, (0, 2.5, -0.86), (2 * X + 0.08, 0.05, 5.06), 0.01)
    def shutter(z0, z1, y0, y1):
        s.box('body', 'chrome', 0xb8bcc0, (X + 0.03, (y0 + y1) / 2, (z0 + z1) / 2), (0.02, y1 - y0, z1 - z0), 0.008, both=True); [s.box('body', 'dark', 0x7a7e82, (X + 0.042, y0 + 0.07 * k, (z0 + z1) / 2), (0.006, 0.01, z1 - z0 - 0.04), 0, both=True) for k in range(1, int((y1 - y0) / 0.07))]; s.box('body', 'chrome', STEEL, (X + 0.055, y0 + 0.07, (z0 + z1) / 2), (0.025, 0.04, 0.34), 0.005, both=True)
    shutter(0.42, 1.5, 0.86, 2.36); shutter(-0.72, 0.34, 0.86, 2.36); shutter(-2.62, -0.82, 1.5, 2.36); s.box('body', 'paint', R, (X + 0.03, 1.5, -3.02), (0.02, 1.5, 0.6), 0.008, both=True)
    s.box('body', 'paint', YEL, (X + 0.034, 0.74, 0.3), (0.012, 0.13, 2.4), 0, both=True); s.box('body', 'paint', WHITE, (X + 0.034, 1.2, 2.7), (0.012, 0.1, 1.2), 0, both=True); s.box('body', 'paint', YEL, (X + 0.034, 1.08, 2.7), (0.012, 0.1, 1.2), 0, both=True)
    s.box('body', 'dark', DARK, (0, 0.62, F + 0.1), (2.2, 0.26, 0.24), 0.04); s.box('body', 'paint', WHITE, (0, 1.36, F + 0.01), (2.0, 0.08, 0.05), 0.015); s.box('body', 'dark', DARK, (0, 1.06, F + 0.0), (0.9, 0.44, 0.04), 0.02); [s.box('body', 'chrome', STEEL, (0, 0.9 + i * 0.07, F + 0.024), (0.84, 0.014, 0.014), 0) for i in range(6)]
    s.turn('body', 'chrome', STEEL, (0.8, 1.06, F - 0.03), (0, 0, 1), [(0.15, 0), (0.15, 0.05), (0.125, 0.06)], 20, True, cap=False); s.turn('body', 'lamp', 0xfff4d8, (0.8, 1.06, F - 0.03), (0, 0, 1), [(0.125, 0.04), (0.1, 0.075), (0.001, 0.09)], 18, True, cap=False); s.box('body', 'lamp', 0xff9a20, (1.0, 1.24, F - 0.02), (0.12, 0.07, 0.05), 0.02, both=True)
    s.box('body', 'chrome', 0xb8bcc0, (0, 1.62, B - 0.01), (0.86, 1.36, 0.03), 0.01); [s.box('body', 'dark', 0x7a7e82, (0, 0.98 + 0.07 * k, B - 0.028), (0.82, 0.01, 0.006), 0) for k in range(1, 19)]; s.box('body', 'chrome', 0xb8bcc0, (0.76, 1.62, B - 0.01), (0.5, 1.36, 0.03), 0.01, both=True); s.box('body', 'red', 0xd02018, (0.98, 0.78, B - 0.02), (0.14, 0.2, 0.05), 0.02, both=True); s.box('body', 'dark', DARK, (0, 0.56, B - 0.06), (2.2, 0.18, 0.2), 0.02)
    for e in (-1, 1): s.rod('body', 'chrome', 0xc8ccd0, (0.62 + e * 0.22, 2.68, B - 0.1), (0.62 + e * 0.22, 2.68, 2.5), 0.03, 8); s.rod('body', 'chrome', 0xc8ccd0, (0.62 + e * 0.17, 2.76, B + 0.1), (0.62 + e * 0.17, 2.76, 1.9), 0.026, 8)
    [s.rod('body', 'chrome', 0xc8ccd0, (0.4, 2.68, B + 0.05 + i * 0.3), (0.84, 2.68, B + 0.05 + i * 0.3), 0.017, 6) for i in range(20)]; [s.box('body', 'dark', DARK, (0.62, 2.58, z), (0.62, 0.12, 0.08), 0.01) for z in (-2.8, -0.6, 1.4)]; [s.rod('body', 'dark', 0x1c1d1f, (x, 2.6, B + 0.1), (x, 2.6, 1.2), 0.07, 14) for x in (-0.94, -0.76)]; [s.box('body', 'chrome', STEEL, (-0.85, 2.6, z), (0.44, 0.17, 0.05), 0.01) for z in (-2.6, -0.9, 0.8)]
    s.box('body', 'dark', DARK, (-0.2, 2.62, -1.75), (0.1, 0.2, 0.7), 0.02); [s.box('body', 'dark', 0x2a2c2e, (-0.2, 2.86, -1.75 + i * 0.3), (0.2, 0.26, 0.26), 0.03) for i in (-1, 0, 1)]; [s.box('body', 'lamp', 0xfff4d8, (-0.312, 2.86, -1.75 + i * 0.3), (0.02, 0.2, 0.2), 0.01) for i in (-1, 0, 1)]
    s.turn('body', 'chrome', STEEL, (-0.36, 2.5, 2.5), (0, 1, 0), [(0.16, 0), (0.12, 0.06), (0.08, 0.1), (0.08, 0.26)], 16); s.pipe('body', 'chrome', STEEL, [(-0.36, 2.56, 0.9), (-0.36, 2.58, 1.6), (-0.36, 2.6, 2.4)], 0.05, 10, 3); s.pipe('body', 'paint', RED2, [(-0.36, 2.76, 2.44), (-0.36, 2.84, 2.62), (-0.36, 2.88, 3.0), (-0.36, 2.92, 3.66)], [0.075, 0.075, 0.055, 0.045], 12, 4); s.turn('body', 'chrome', STEEL, (-0.36, 2.92, 3.62), (0, 0.06, 1), [(0.05, 0), (0.065, 0.04), (0.065, 0.16), (0.04, 0.17)], 14); s.turn('body', 'dark', DARK, (-0.24, 2.78, 2.4), (1, 0, 0), [(0.1, 0), (0.1, 0.02), (0.001, 0.02)], 14)
    for x in (0.86, -0.86):
        for z in (3.02, B + 0.3): s.turn('body', 'dark', DARK, (x, 2.5 if z > 0 else 2.52, z), (0, 1, 0), [(0.09, 0), (0.09, 0.05), (0.08, 0.05)], 14); s.turn('body', 'lamp', 0x2a5aff, (x, 2.55 if z > 0 else 2.57, z), (0, 1, 0), [(0.08, 0), (0.08, 0.14), (0.05, 0.19), (0.001, 0.2)], 14)
    arches(s, [cab, back], X + 0.02, 0.5, (2.12, -1.73), 0.57)
    s.rod('body', 'dark', DARK, (X, 2.16, F - 0.2), (X + 0.2, 2.12, F - 0.06), 0.016, 6, both=True); s.rod('body', 'dark', DARK, (X, 1.66, F - 0.14), (X + 0.2, 1.7, F - 0.06), 0.016, 6, both=True); s.box('body', 'dark', DARK, (X + 0.22, 1.92, F - 0.06), (0.16, 0.44, 0.08), 0.03, both=True)
    road(s, 0.48, 0.28)
def patrol(s):
    """What makes a sedan a police car: the push bumper, the lamp on the pillar and the long bar of lights. It is set on the car as it stands."""
    for e in (-1, 1): s.plate('body', 'dark', 0x101113, [(2.03, 0.24), (2.16, 0.3), (2.25, 0.62), (2.2, 0.94), (2.1, 0.98), (2.14, 0.66), (2.04, 0.4)], e * 0.4 - 0.035, e * 0.4 + 0.035, 0.012); s.pipe('body', 'dark', 0x101113, [(e * 0.4, 0.86, 2.18), (e * 0.62, 0.86, 2.14), (e * 0.84, 0.82, 1.98), (e * 0.89, 0.66, 1.92), (e * 0.84, 0.5, 1.98), (e * 0.62, 0.46, 2.12), (e * 0.4, 0.46, 2.18)], 0.02, 8, 5)
    for y, r in ((0.44, 0.028), (0.66, 0.02), (0.88, 0.03)): s.rod('body', 'dark', 0x16181a, (-0.42, y, 2.2), (0.42, y, 2.2), r, 10)
    for i in range(4): s.box('body', 'lamp', 0xff2418 if i < 2 else 0x2a5aff, (0.24 - i * 0.16, 0.95, 2.19), (0.12, 0.035, 0.04), 0.008)
    s.turn('body', 'chrome', STEEL, (0.86, 1.06, 0.7), (0.05, 0, 1), [(0.001, -0.09), (0.05, -0.07), (0.075, 0), (0.078, 0.05), (0.07, 0.055)], 18, cap=False); s.turn('body', 'lamp', 0xfff8e8, (0.862, 1.06, 0.75), (0.05, 0, 1), [(0.07, 0), (0.001, 0.012)], 18, cap=False); s.rod('body', 'chrome', STEEL, (0.74, 1.0, 0.62), (0.85, 1.05, 0.68), 0.014, 8)
    y = 1.5; s.box('body', 'dark', 0x141518, (0, y, -0.26), (1.16, 0.035, 0.24), 0.012); [s.box('body', 'dark', 0x141518, (e * 0.5, y - 0.04, -0.26), (0.06, 0.08, 0.2), 0.01) for e in (-1, 1)]
    for x, w, c in ((0.43, 0.29, 0xff2418), (0.18, 0.18, 0xff2418), (0, 0.15, 0xf4f8ff), (-0.18, 0.18, 0x2a5aff), (-0.43, 0.29, 0x2a5aff)): s.box('body', 'lamp', c, (x, y + 0.058, -0.26), (w, 0.085, 0.25 if abs(x) < 0.3 else 0.22), 0.02)
def cab(s):
    """The rack on the roof of a town taxi: two rails, bent up at the ends, on six feet, with slats across."""
    y = 1.5
    for e in (-1, 1): s.pipe('body', 'chrome', 0xc8ccd0, [(e * 0.42, y + 0.02, 0.24), (e * 0.44, y + 0.1, 0.2), (e * 0.44, y + 0.12, -0.3), (e * 0.44, y + 0.1, -0.82), (e * 0.42, y + 0.02, -0.86)], 0.014, 8, 6); s.pipe('body', 'chrome', 0xc8ccd0, [(e * 0.42, y + 0.05, 0.22), (e * 0.44, y + 0.05, -0.3), (e * 0.42, y + 0.05, -0.84)], 0.01, 6, 4); [s.rod('body', 'chrome', 0xc8ccd0, (e * 0.44, y - 0.05, z), (e * 0.44, y + 0.12, z), 0.01, 6) for z in (0.12, -0.32, -0.76)]
    for z in (0.24, -0.86): s.pipe('body', 'chrome', 0xc8ccd0, [(-0.42, y + 0.02, z), (-0.2, y + 0.1, z * 1.02), (0.2, y + 0.1, z * 1.02), (0.42, y + 0.02, z)], 0.013, 8, 5)
    [s.rod('body', 'chrome', 0xc8ccd0, (-0.43, y + 0.045, 0.14 - i * 0.155), (0.43, y + 0.045, 0.14 - i * 0.155), 0.008, 6) for i in range(7)]
ALL = dict(cab=(cab, 3500, 0.1), patrol=(patrol, 5000, 0.2), ambulance=(ambulance, 16000, 0.5), damkal=(damkal, 26000, 0.6)); LO = dict(cab=500, patrol=500, ambulance=1500, damkal=2200)
if __name__ == '__main__':
    folder, rest = sys.argv[1], sys.argv[2:]; os.makedirs(folder, exist_ok=True)
    if rest[0] == 'join':
        out = {}
        for n in ALL: out.update({f"{n}-{k.replace('spin', 'wheel')}": v for k, v in pickle.load(open(f'{folder}/{n}.pkl', 'rb')).items()})
        kit.write('public/models/rescue.glb', out); sys.exit()
    if rest[0] == 'look':
        import look
        for k in rest[1:]:
            s = Yard(); ALL[k][0](s); s.floor = 0; s.coat2 = 0; wheels = [q for q in s.obs if q['node'] == 'spin']; R, X, Z = (0.34, 0.85, (1.46, -1.46)) if k == 'ambulance' else (0.48, 0.99, (2.12, -1.73))
            for q in wheels:
                for x in (X, -X):
                    for z in Z: o = q['o'].copy(); o.data = q['o'].data.copy(); s.col.objects.link(o); o.location = (x, -z, R); o.rotation_euler = (0, 0, 0 if x > 0 else math.pi); s.obs.append({**q, 'o': o})
                q['o'].hide_render = True
            d = 5.2 if k == 'ambulance' else 6.9; look.shoot(s, os.path.join(folder, k + '.png'), 0x888888, (900, 560), (0, d * 0.2, 0), (-d * 0.95, d * 0.48, d * 1.05), 40)
        sys.exit()
    for k in rest: s = Yard(); f, most, reach = ALL[k]; f(s); s.reach = reach; raw = []; kit.write = lambda path, nodes: raw.append(nodes); t = s.finish('', {}, LO[k], 20, most); pickle.dump(raw[0], open(os.path.join(folder, k + '.pkl'), 'wb')); print(k, t, flush=True)
