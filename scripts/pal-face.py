"""Draws the face of Hedzi's best friend, hair by hair, on the same sheet the other painted faces use. No photograph goes into it:
only where things sit was measured, in face units (u: eyes at -1 and 1; v: eyes at 0, mouth at -1).
Usage: python3 scripts/pal-face.py   writes assets-src/pal-face.jpg and assets-src/pal-kid-face.jpg"""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H, U, V, S = 512, 640, (-2.2, 2.2), (-1.9, 1.0), 3
SKIN = (0xa8, 0x76, 0x54); KID = (0xac, 0x7c, 0x5a)
X = lambda u: (u - U[0]) / (U[1] - U[0]) * W * S
Y = lambda v: (V[1] - v) / (V[1] - V[0]) * H * S
def paint(path, kid):
    rnd = random.Random(7); g = np.random.default_rng(5); vv, uu = np.mgrid[0:H, 0:W].astype(np.float32); uu = U[0] + (uu + .5) / W * (U[1] - U[0]); vv = V[1] - (vv + .5) / H * (V[1] - V[0]); a = np.abs(uu); img = np.ones((H, W, 3), np.float32) * np.array(KID if kid else SKIN) / 255
    G = lambda u0, v0, su, sv: np.exp(-((a - u0) / su) ** 2 - ((vv - v0) / sv) ** 2)
    def tone(mask, col, k): nonlocal img; m = np.clip(mask * k, 0, 1)[..., None]; img = img * (1 - m) + np.array(col) / 255 * m
    light, dark, red = (0xd4, 0x9c, 0x74), (0x66, 0x3e, 0x2a), (0xa8, 0x5a, 0x44)
    tone(G(0, .55, 1.0, .3), light, .22); tone(G(0, -.25, .13, .34), light, .34); tone(G(0, -.55, .2, .08), light, .34); tone(G(1.25, -.3, .4, .13), light, .26); tone(G(0, -1.36, .28, .07), light, .16)       # forehead, bridge, tip, cheekbones, chin
    tone(G(1.02, .1, .62, .055), dark, .5); tone(G(1.0, -.14, .5, .05), dark, .5); tone(G(.95, -.2, .5, .03), light, .2); tone(G(.5, .02, .12, .12), dark, .42); tone(G(1.0, .17, .6, .05), dark, .2)       # lids, under the eyes, inner corners
    tone(G(.62, -.57, .06, .09), dark, .5); tone(G(.26, -.672, .16, .028), (0x20, 0x10, 0x0a), .85); tone(G(0, -.7, .3, .035), dark, .4); tone(G(.92, -.75, .1, .16), dark, .3); tone(G(.12, -.78, .05, .06), dark, .22)       # nostrils and the folds beside them
    tone(G(1.75, -.85, .42, .4), dark, .22); tone(G(1.35, -.55, .4, .2), red, .16); tone(G(0, -1.26, .38, .035), dark, .5)
    # lips: a dark upper one, a warmer lower one
    top = lambda x: -.87 - .012 * np.cos(np.clip(x / .13, 0, 1) * math.pi) * (x < .13) - .15 * np.clip((x - .1) / .68, 0, 1) ** 1.7; low = lambda x: -1.2 + .175 * np.clip(x / .78, 0, 1) ** 2.4; mid = lambda x: -1.02 - .006 * np.cos(x * 9)
    e = lambda d, w: np.clip(d / w + .5, 0, 1); inside = e(top(a) - vv, .03) * e(vv - low(a), .035) * e(.8 - a, .06); up = inside * e(vv - mid(a), .02); dn = inside * (1 - e(vv - mid(a), .02))
    tone(up, (0x7e, 0x4a, 0x40), .85); tone(dn, (0xa4, 0x66, 0x5a), .88); tone(dn * G(0, -1.1, .3, .045), (0xc8, 0x8e, 0x7e), .4); tone(np.exp(-((vv - mid(a)) / .014) ** 2) * e(.8 - a, .05), (0x22, 0x10, 0x0e), .85); crack = (np.sin(uu * 90 + np.sin(vv * 40) * 1.3) > .82) * inside; tone(crack, (0x4a, 0x28, 0x24), .22)
    n = np.asarray(Image.fromarray((g.random((H // 3, W // 3)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255 - .5; fine = g.random((H, W)) - .5; img *= (1 + n * .1 + fine * .05)[..., None]
    if not kid:      # stubble along the jaw, up to the ears
        jaw = np.clip((np.interp(a, [0, .5, .9, 1.35, 1.8, 2.1], [-1.42, -1.38, -1.24, -1.06, -.78, -.42]) - vv) / .22, 0, 1); tone(jaw * (.55 + (g.random((H, W)) > .5) * .45), (0x24, 0x18, 0x14), .46)
    big = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((W * S, H * S), Image.BICUBIC); d = ImageDraw.Draw(big, 'RGBA')
    def hair(u, v, ang, L, w, alpha, c=(0x10, 0x0b, 0x0a)):
        p = []; b = rnd.uniform(-.5, .5)
        for i in range(5): t = i / 4; p.append((X(u + math.cos(ang + b * t) * L * t), Y(v + math.sin(ang + b * t) * L * t * .52)))
        for i in range(4): d.line([p[i], p[i + 1]], fill=(*c, int(alpha * (1 - i * .17))), width=max(1, round(w * S * (1 - i * .2))))
    k = .72 if kid else 1
    for s in (1, -1):    # brows: low, straight and heavy, thinning towards the temple
        for i in range(int(1500 * k)):
            t = rnd.random() ** .9; u = .36 + t * 1.42; c = .205 + .075 * math.sin(min(1, t * 1.25) * 1.75) - (.05 * max(0, t - .72) / .28); th = (.062 if not kid else .043) * (.72 + .5 * math.sin(math.pi * min(1, .22 + t * .75))) * (1 - max(0, t - .6) * 1.25); v = c + (rnd.random() - .5) * 2 * th + (.02 if kid else 0); an = math.radians(62 - 66 * min(1, t * 1.7) + rnd.gauss(0, 13)); hair(s * u, v, an if s > 0 else math.pi - an, rnd.uniform(.1, .17), .95, 190)
    if not kid:
        for i in range(1150):         # a young moustache: thin in the middle, fuller towards the corners
            u = rnd.uniform(-1, 1) * .98; t = abs(u); c = -.79 - .2 * t ** 2.1; hold = .35 + .65 * min(1, t / .45); 
            if rnd.random() > hold: continue
            v = c + rnd.gauss(0, .03) * (1.15 - .4 * t); an = math.radians(-58 + 24 * t + rnd.gauss(0, 14)); hair(u, v, an if u > 0 else math.pi - an, rnd.uniform(.07, .13), .8, 165)
        for i in range(3600):        # the beard under the chin, and what is on its way there
            u = rnd.gauss(0, .62); t = abs(u); edge = np.interp(t, [0, .35, .8, 1.2], [-1.43, -1.43, -1.34, -1.2]); v = edge - abs(rnd.gauss(0, .13)); 
            if t > 1.35 or rnd.random() < max(0, t - .55) * .9: continue
            an = math.radians(-90 + u * 28 + rnd.gauss(0, 26)); hair(u, v, an, rnd.uniform(.07, .15), .8, 170)
        for i in range(120): u = rnd.gauss(0, .1); hair(u, -1.27 + rnd.gauss(0, .02), math.radians(-90 + rnd.gauss(0, 20)), .08, .7, 130)
        for i in range(3400):        # along the jaw
            s = rnd.choice((1, -1)); t = rnd.random(); u = 1.0 + t * 1.1; v = np.interp(u, [.9, 1.35, 1.8, 2.1], [-1.36, -1.16, -.86, -.4]) + rnd.gauss(0, .075) - .02; hair(s * u, v, math.radians(-80 + rnd.gauss(0, 20)), rnd.uniform(.05, .1), .7, 128)
        for i in range(26): u, v = rnd.choice((1, -1)) * rnd.uniform(.9, 1.7), rnd.uniform(-.65, -.12); r = rnd.uniform(2, 4) * 1.2; d.ellipse([X(u) - r, Y(v) - r, X(u) + r, Y(v) + r], fill=(0xc0, 0x86, 0x62, 60)); d.ellipse([X(u) - r, Y(v) + r * .3, X(u) + r, Y(v) + r * 1.5], fill=(0x70, 0x46, 0x30, 36))
    for s in (1, -1):    # lashes
        for i in range(60): t = i / 59; u = .56 + t * .98; v = .012 + .075 * math.sin(math.pi * min(1, t * 1.05)) ; hair(s * u, v, math.radians(60 - 80 * t if s > 0 else 120 + 80 * t), .05, .8, 150)
    # at the rim it melts into plain skin, the colour the rest of the head goes on in
    out = np.asarray(big.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255; st = lambda x0, x1, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - x0) / (x1 - x0), 0, 1)); edge = np.interp(vv, [-1.72, -1.6, -1.45, -1.2, -1.0, -.5, 0, .4], [.3, .55, .9, 1.25, 1.45, 1.7, 1.8, 1.8]); M = (st(edge + .1, edge - .26, a) * st(-1.7, -1.56, vv) * st(.72, .5, vv))[..., None]
    c = np.array(KID if kid else SKIN) / 255; l = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); under = 1.055 * (l * 1.3) ** (1 / 2.4) - .055; Image.fromarray((np.clip(under * (1 - M) + out * M, 0, 1) * 255).astype(np.uint8)).save(path, quality=94, subsampling=0)
paint('assets-src/pal-face.jpg', False); paint('assets-src/pal-kid-face.jpg', True)
