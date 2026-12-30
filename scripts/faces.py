"""Paints the faces of everybody in the story and of the twelve rich friends, hair by hair, on the sheet the other painted faces use. Nobody's portrait: only proportions.
Usage: python3 scripts/faces.py [name ...]   writes assets-src/face-NAME.jpg (its colours) and assets-src/relief-NAME.jpg (pores, creases and hairs, as a normal map)"""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H, U, V, S = 1024, 1280, (-2.2, 2.2), (-1.9, 1.0), 2
def soft(a, r):
    """A blur of radius r, done with waves."""
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (fx ** 2 + fy ** 2)), a.shape).astype(np.float32)
X = lambda u: (u - U[0]) / (U[1] - U[0]) * W * S
Y = lambda v: (V[1] - v) / (V[1] - V[0]) * H * S
rgb = lambda h: (h >> 16 & 255, h >> 8 & 255, h & 255)
def paint(name, skin, brow, she=False, lips=0xb06a5c, beard=0., tash=0., blush=.2, liner=.5, freckles=0, arch=.06, seed=1, nose=.52, old=0., kid=False, scar=0):
    rnd = random.Random(seed); g = np.random.default_rng(seed); vv, uu = np.mgrid[0:H, 0:W].astype(np.float32); uu = U[0] + (uu + .5) / W * (U[1] - U[0]); vv = V[1] - (vv + .5) / H * (V[1] - V[0]); a = np.abs(uu); K = np.array(rgb(skin)) / 255; img = np.ones((H, W, 3), np.float32) * K
    G = lambda u0, v0, su, sv: np.exp(-((a - u0) / su) ** 2 - ((vv - v0) / sv) ** 2); LP = np.array(rgb(lips)) / 255
    def tone(m, c, k): nonlocal img; m = np.clip(m * k, 0, 1)[..., None]; img = img * (1 - m) + np.array(c) * m
    light, dark, red = np.clip(K * 1.17 + .03, 0, 1), K * np.array([.60, .50, .44]), np.clip(K * np.array([1.02, .74, .66]), 0, 1); s = .75 if she else 1
    tone(G(0, .5, .9, .28), light, .3); tone(G(0, -.25, .1, .32), light, .5); tone(G(0, -.56, .16, .07), light, .45); tone(G(1.2, -.3, .38, .12), light, .42); tone(G(0, -1.38, .24, .07), light, .24); tone(G(0, -.81, .07, .05), light, .25)
    tone(G(1.02, .115, .6, .05), dark, .5 * s); tone(G(1.0, -.15, .48, .04), dark, .26 * s); tone(G(.52, .02, .11, .12), dark, .3 * s); tone(G(1.05, .17, .55, .06), dark, .28); tone(G(.26, -.15, .09, .3), dark, .2)
    tone(G(nose + .04, -.57, .05, .08), dark, .4 * s); tone(G(.23, -.672, .13, .024), (.12, .06, .04), .8); tone(G(0, -.7, .26, .03), dark, .34); tone(G(.88, -.78, .08, .14), dark, .14 * s); tone(G(.1, -.8, .04, .05), dark, .16)
    tone(G(1.62, -.72, .34, .3), dark, .34 if not she else .2); tone(G(1.3, -.42, .36, .2), red, blush); tone(G(0, -.5, .3, .12), red, blush * .5); tone(G(0, -1.28, .32, .032), dark, .36)
    if old:                           # the years: across the brow, at the corners of the eyes, from the nose to the mouth, under the eyes
        for v0, w0 in ((.44, .95), (.53, 1.1), (.62, .8)): tone(np.exp(-((vv - v0 - .012 * np.sin(uu * 5 + v0 * 40)) / .011) ** 2) * np.clip((w0 - a) / .3, 0, 1), dark, .55 * old)
        for k in (-.34, -.05, .24): tone(np.exp(-((vv - .01 - k * (a - 1.62)) / .012) ** 2) * np.clip((a - 1.64) / .08, 0, 1) * np.clip((2.0 - a) / .14, 0, 1), dark, .6 * old)
        fold = .56 + .42 * np.clip((-.56 - vv) / .5, 0, 1) ** .8; tone(np.exp(-((a - fold) / .035) ** 2) * np.clip((-.55 - vv) / .06, 0, 1) * np.clip((vv + 1.08) / .12, 0, 1), dark, .62 * old); tone(G(1.0, -.24, .46, .022), dark, .5 * old); tone(G(1.5, -.6, .22, .3), dark, .22 * old)
    wide = .7 if she else .76; full = .02 if she else 0; bow = lambda x: np.exp(-((x - .16) / .1) ** 2) * .018 - np.exp(-(x / .07) ** 2) * .012
    top = lambda x: -.875 + full + bow(x) - .14 * np.clip((x - .12) / (wide - .12), 0, 1) ** 1.5; low = lambda x: -1.2 - full * .5 + .18 * np.clip(x / wide, 0, 1) ** 2.3; mid = lambda x: -1.022 + .008 * np.clip(x / wide, 0, 1) ** 3
    e = lambda d, w: np.clip(d / w + .5, 0, 1); inside = e(top(a) - vv, .022) * e(vv - low(a), .03) * e(wide + .01 - a, .05); up = inside * e(vv - mid(a), .02); dn = inside * (1 - e(vv - mid(a), .02)); q = .95 if she else .72
    tone(up, LP * .8, q); tone(dn, LP, q); tone(dn * G(0, -1.105, .26, .035), np.clip(LP * 1.35 + .08, 0, 1), .55 if she else .3); tone(np.exp(-((vv - mid(a)) / .012) ** 2) * e(wide - a, .05), LP * .22, .8); tone((np.sin(uu * 90 + np.sin(vv * 40) * 1.3) > .85) * inside, LP * .6, .14)
    # skin is never one colour: blood under it here, less there, at every size
    young = .35 if kid else .6 if she else 1; blot = lambda r, k: (lambda q: q / q.std() * k)(soft(g.random((H, W)) - .5, r))
    for r, k, c in ((46, .020, (1, .35, .3)), (17, .016, (1, .2, .15)), (6, .012 * young, (1, .7, .6)), (1.6, .018 * young, (1, 1, 1))): img *= 1 + blot(r, k)[..., None] * np.array(c)
    if not she and not kid: tone(np.clip((np.interp(a, [0, .5, .9, 1.35, 1.8, 2.1], [-1.24, -1.2, -.94, -.8, -.5, -.2]) - vv) / .22, 0, 1) + G(0, -.77, .7, .07), K * np.array([.60, .60, .66]), .12 + .2 * min(1, beard))   # the shadow of a shave
    tone(G(1.0, -.17, .42, .07), K * np.array([.66, .52, .56]), .3 if not kid else .12); tone(G(0, -.52, .2, .1), red, .16 + blush * .3)
    # relief: how high each point stands. Pores, crossed lines finer than a hair, creases of the lids, the brow, the smile and the lips
    zone = np.clip(.45 + G(0, -.42, .5, .3) + .8 * G(.85, -.45, .5, .3) + .45 * G(0, .5, .8, .2) + .4 * G(0, -1.42, .4, .15), 0, 1.4) * (1 - inside) * young; pit = soft((g.random((H, W)) < .035 * np.clip(zone, 0, 1)).astype(np.float32), 1.15); pit = pit / pit.max(); up2 = soft((g.random((H, W)) < .012 * zone).astype(np.float32), 1.9); up2 = up2 / (up2.max() + 1e-6)
    wave = blot(2.2, 1.) - blot(4.5, .6); R = -1.5 * pit * zone - .8 * up2 * zone + .13 * wave * (.35 + .65 * young) + .5 * blot(9, .35) * young; img *= (1 - .11 * pit * np.clip(zone, 0, 1))[..., None]
    def crease(v0, u0, u1, k, w=.012, bend=0., c=.5):
        """A fold that runs from u0 to u1 at height v0."""
        nonlocal R, img; t = np.clip((a - u0) / (u1 - u0), 0, 1); d = vv - (v0(t) if callable(v0) else v0 + bend * np.sin(np.pi * t)); e2 = np.clip((a - u0) / .09, 0, 1) * np.clip((u1 - a) / .14, 0, 1) if u0 > 0 else np.clip((u1 - a) / .3, 0, 1); m = np.exp(-(d / w) ** 2) * e2; R -= k * 5 * m; R += k * 2 * np.exp(-((d - w * 2.1) / (w * 1.3)) ** 2) * e2; img = img * (1 - (m * k * c)[..., None] * (1 - dark / K))
    crease(lambda t: .125 + .075 * np.sin(np.pi * np.clip(t * 1.02, 0, 1)) - .018 + .01 * t, .5, 1.62, 1.1 if she else .9, .014)                                   # the fold over the lid
    crease(lambda t: -.17 - .085 * np.clip(np.sin(np.pi * t), 0, 1) ** .8, .56, 1.42, .34 * (1 + old) * (.4 if kid else 1), .02)                                              # under the eye
    if not kid:
        fine = .3 if she else .55
        for v0, w0 in ((.46, .95), (.57, 1.1), (.67, .8)): crease(v0 + .014 * np.sin(uu * 5 + v0 * 40), 0, w0, fine * (.35 + 1.5 * old), .011)
        for k in (-.3, -.02, .26): crease(lambda t, k=k: .01 + k * (.35 * t), 1.6, 1.98, fine * (.5 + 1.3 * old), .009)
        fold = .56 + .42 * np.clip((-.56 - vv) / .5, 0, 1) ** .8; m = np.exp(-((a - fold) / .05) ** 2) * np.clip((-.55 - vv) / .1, 0, 1) * np.clip((vv + 1.12) / .2, 0, 1); R -= m * (1. if she else 1.7) * (1 + 1.2 * old); tone(m, dark, (.10 if she else .2) * (1 + old))
        if not she: tone(np.exp(-((a - .13 - .05 * (vv - .25)) / .025) ** 2) * G(0, .3, 9, .1), dark, .28 + .3 * old); R -= 2 * np.exp(-((a - .13 - .05 * (vv - .25)) / .025) ** 2) * G(0, .3, 9, .1) * (.6 + old)
    R += inside * (1.5 * np.minimum(0, np.sin(uu * 84 + 2.2 * np.sin(uu * 9 + vv * 16) + .4 * wave)) * (.6 + .4 * np.sin(uu * 23)) + .25 * wave); img *= (1 - .1 * inside * np.clip(-np.sin(uu * 84 + 2.2 * np.sin(uu * 9 + vv * 16)), 0, 1) ** 2)[..., None]; bare = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    if beard: jaw = np.clip((np.interp(a, [0, .5, .9, 1.35, 1.8, 2.1], [-1.4, -1.36, -1.2, -1.0, -.7, -.36]) - vv) / .2, 0, 1); tone(np.maximum(jaw, G(0, -.8, .75, .06)) * (.55 + (g.random((H, W)) > .5) * .45), np.array(rgb(brow)) / 255 * .8, .42 * beard + (.34 if beard > .7 else 0))
    if she: tone(G(1.08, .1, .5, .075), dark * .8, .34 * liner)
    big = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((W * S, H * S), Image.BICUBIC); d = ImageDraw.Draw(big, 'RGBA'); BR = rgb(brow)
    def hair(u, v, ang, L, w, alpha, c=BR):
        p = []; b = rnd.uniform(-.5, .5)
        for i in range(5): t = i / 4; p.append((X(u + math.cos(ang + b * t) * L * t), Y(v + math.sin(ang + b * t) * L * t * .52)))
        for i in range(4): d.line([p[i], p[i + 1]], fill=(*c, int(alpha * (1 - i * .17))), width=max(1, round(w * S * (1 - i * .2))))
    for sd in (1, -1):
        for i in range(900 if kid else 1500 if she else 2300):         # brows: full, brushed up at the start, a soft arch, a clean tail
            t = rnd.random() ** .9; u = .42 + t * 1.36; c = .235 + arch * math.sin(min(1, t * 1.15) * 2.0) + .03 * t - (.075 * max(0, t - .66) / .34); th = (.03 if kid else .034 if she else .048) * (.7 + .5 * math.sin(math.pi * min(1, .25 + t * .7))) * (1 - max(0, t - .55) * 1.6); v = c + (rnd.random() - .5) * 2 * th; an = math.radians(64 - 70 * min(1, t * 1.6) + rnd.gauss(0, 10)); hair(sd * u, v, an if sd > 0 else math.pi - an, rnd.uniform(.08, .15), 1.15, 150)
        if she:                       # a line of liner, drawn out a little past the corner
            P = [(.56 + t / 14 * 1.02, .014 + .058 * math.sin(math.pi * min(1, t / 14 * .96))) for t in range(15)] + [(1.64, .062)]; [d.line([(X(sd * P[i][0]), Y(P[i][1])), (X(sd * P[i + 1][0]), Y(P[i + 1][1]))], fill=(24, 14, 12, int(215 * liner + 30)), width=int(S * (1.2 + 1.7 * i / 15))) for i in range(15)]
        for i in range(80): t = i / 79; u = .56 + t * .93; hair(sd * u, .006 + (.08 if kid else .052) * math.sin(math.pi * min(1, t * 1.05)), math.radians(62 - 84 * t if sd > 0 else 118 + 84 * t), .07 if she else .045, .8, 170 if she else 130, (22, 14, 12))
    lit = tuple(min(255, int(q * 1.5 + 26)) for q in BR)            # some hairs catch the light, most do not
    if tash or beard > .1:
        for i in range(int(1900 * max(tash, beard * .8))): u = rnd.uniform(-1, 1) * .84; t = abs(u); hair(u, -.79 - .19 * t ** 2 + rnd.gauss(0, .036) * (1.15 - .5 * t), (lambda q: q if u > 0 else math.pi - q)(math.radians(-66 + 26 * t + rnd.gauss(0, 13))), rnd.uniform(.045, .1), 1.0, 120, lit if rnd.random() < .16 else BR)
        full2 = min(1, beard); line = lambda u: np.interp(u, [0, .5, .9, 1.35, 1.8, 2.05], [-1.21, -1.25, -1.0, -.93, -.66, -.12]); n = 0
        while n < int(9500 * beard):                                  # a beard thins out upwards over the cheek, it does not stop at a line
            u = rnd.uniform(0, 2.08); v = rnd.uniform(-1.72, .05); top2 = line(u); k = min(1, max(0, (top2 - v) / (.16 + .22 * (u > .8)))) * (1 if u > .22 or v < -1.36 else .45); n += 1
            if rnd.random() > k: continue
            sd = rnd.choice((1, -1)); hair(sd * u, v, math.radians(-90 + (14 if sd > 0 else -14) * min(1, u) + rnd.gauss(0, 20)), rnd.uniform(.035, .075) * (.6 + .6 * full2), 1.0, 150 + 45 * k, lit if rnd.random() < .2 else BR)
        for i in range(int(500 * beard)): hair(rnd.gauss(0, .1), rnd.uniform(-1.24, -1.36), math.radians(-90 + rnd.gauss(0, 14)), rnd.uniform(.04, .07), 1., 170)
    elif not she and not kid:                                         # shaved this morning
        for i in range(9000):
            u = rnd.uniform(0, 1.95); v = rnd.uniform(-1.66, -.7)
            if v < np.interp(u, [0, .5, .9, 1.35, 1.9], [-1.24, -1.22, -.96, -.88, -.7]) or (abs(v + .8) < .06 and u < .8): sd = rnd.choice((1, -1)); hair(sd * u, v, math.radians(-90 + rnd.gauss(0, 25)), .012, .9, 60)
    for i in range(freckles): u, v = rnd.gauss(0, .85), rnd.gauss(-.32, .13); r = rnd.uniform(1.2, 2.6); d.ellipse([X(u) - r, Y(v) - r, X(u) + r, Y(v) + r], fill=(*[int(q * 255) for q in np.clip(K * np.array([.74, .55, .45]), 0, 1)], 105))
    if scar: d.line([(X(scar * .78), Y(.42)), (X(scar * .9), Y(.2)), (X(scar * .98), Y(-.18)), (X(scar * 1.06), Y(-.42))], fill=(*[int(q * 255) for q in np.clip(K * np.array([1.18, .98, .92]), 0, 1)], 235), width=5 * S // 2)
    out = np.asarray(big.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255; hairs = np.clip((np.asarray(bare).astype(np.float32) / 255 - out).mean(2) * 3.2, 0, 1) * (1 - inside); st = lambda x0, x1, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - x0) / (x1 - x0), 0, 1)); edge = np.interp(vv, [-1.72, -1.6, -1.45, -1.2, -1.0, -.5, 0, .4], [.3, .55, .9, 1.25, 1.45, 1.7, 1.8, 1.8]); M = (st(edge + .1, edge - .26, a) * st(-1.7, -1.56, vv) * st(.72, .5, vv))[..., None]
    R = soft(R + hairs * 1.1 - soft(hairs, 5) * .5, .55) * M[..., 0]; gx, gy = np.gradient(R, axis=1), np.gradient(R, axis=0); N = np.stack([-gx * .55, gy * .55, np.ones_like(R)], -1); N /= np.linalg.norm(N, axis=2, keepdims=True); Image.fromarray(((N * .5 + .5) * 255).astype(np.uint8)).save(f'assets-src/relief-{name}.jpg', quality=84, subsampling=0)
    l = np.where(K <= .04045, K / 12.92, ((K + .055) / 1.055) ** 2.4); under = np.clip(1.055 * (l * 1.3) ** (1 / 2.4) - .055, 0, 1); Image.fromarray((np.clip(under * (1 - M) + out * M, 0, 1) * 255).astype(np.uint8)).save(f'assets-src/face-{name}.jpg', quality=88, subsampling=0)
D, C, L, A = 0x1c1310, 0x3a2418, 0x7a5a38, 0x6e3420
RICH = dict(
    vivaan=dict(skin=0xbb8a68, brow=D, beard=.12, tash=.55, lips=0xa06a5a), reyansh=dict(skin=0xcf9f82, brow=0x5e4228, beard=.16, lips=0xb87468, arch=.045), zorawar=dict(skin=0xcb9a7c, brow=C, beard=.2, lips=0xb06c60, freckles=30), aryaman=dict(skin=0xc0906c, brow=D, beard=.0, lips=0xa86a5a), rehan=dict(skin=0xc49474, brow=D, beard=.75, tash=.6, lips=0xa86458, arch=.04), ishaan=dict(skin=0xd2a488, brow=0x6a4a2c, beard=.1, lips=0xb87468, freckles=40),
    kiara=dict(skin=0xc89474, brow=D, she=True, lips=0xb4625a, liner=1., arch=.09, blush=.3), myra=dict(skin=0xd8a98c, brow=L, she=True, lips=0xc87a72, liner=.5, blush=.36, freckles=46), alisha=dict(skin=0xdcb096, brow=A, she=True, lips=0xc06a5e, liner=.6, freckles=110, blush=.34), devika=dict(skin=0xd0a080, brow=C, she=True, lips=0xb4483f, liner=.8, arch=.08), sanaya=dict(skin=0xd4a386, brow=0x5a4028, she=True, lips=0xc4706a, liner=.7, blush=.34), rhea=dict(skin=0xcf9d7e, brow=C, she=True, lips=0xc0605a, liner=.6, arch=.07, freckles=24))

G1, G2, W1 = 0x6a645e, 0xa8a29a, 0xd8d4cc
STORY = dict(
    viraj=dict(skin=0xb88663, brow=D, beard=.72, tash=.8, lips=0xa4685a, arch=.05), viraj_kid=dict(skin=0xb88663, brow=D, kid=True, lips=0xb4766a, blush=.4), devraj=dict(skin=0xb4825f, brow=0x2a211d, beard=1., tash=1., lips=0x9a6254, arch=.04, old=.55), asha=dict(skin=0xbc8a68, brow=0x4a3c34, she=True, lips=0xa8564c, liner=.6, arch=.07, old=.55),
    kartik=dict(skin=0x8c5c3f, brow=D, beard=.95, tash=.9, lips=0x8a5042, arch=.03), kartik_kid=dict(skin=0x8c5c3f, brow=D, kid=True, lips=0x9a5e50, blush=.35), rahim=dict(skin=0xa87656, brow=W1, beard=1., tash=1., lips=0x96604e, old=1., arch=.03), ira=dict(skin=0xc8987a, brow=C, she=True, lips=0xb8564c, liner=.9, arch=.085, blush=.3, freckles=34),
    bhairav=dict(skin=0xa8785c, brow=0x1a1412, beard=1., tash=1., lips=0x7e4c40, arch=.1, old=.6, scar=-1), sameer=dict(skin=0xa06e4e, brow=D, beard=.2, tash=.8, lips=0x945c4c), sameer_kid=dict(skin=0xa06e4e, brow=D, kid=True, lips=0xa46a5a, blush=.4, freckles=20), gudiya=dict(skin=0xa87654, brow=D, she=True, kid=True, liner=.0, lips=0xb4685c, blush=.45),
    mother=dict(skin=0xb07e5e, brow=D, she=True, lips=0x9c5c50, liner=.3, arch=.06, old=.2), meera=dict(skin=0xb98a6a, brow=D, she=True, lips=0xb04a44, liner=1., arch=.1), zoya=dict(skin=0xd2a284, brow=A, she=True, lips=0xb8443c, liner=1., arch=.07, freckles=70), anaya=dict(skin=0x94623f, brow=D, she=True, lips=0x9c4a44, liner=.7, arch=.075),
    nargis=dict(skin=0xb48262, brow=0x241814, she=True, lips=0x8e2f2c, liner=1., arch=.11, old=.5), moti=dict(skin=0xa06e50, brow=G2, she=True, lips=0x8a3a34, liner=.6, old=1.), pari=dict(skin=0x8a5a3c, brow=D, she=True, lips=0x9a5246, liner=.4, freckles=20), salim=dict(skin=0x94643f, brow=G2, beard=.8, tash=.8, lips=0x8a5444, old=1.),
    ranea=dict(skin=0x9a6848, brow=D, beard=.25, tash=.3, lips=0x8a5444, arch=.02, scar=1), raneb=dict(skin=0x845436, brow=D, beard=1., tash=1., lips=0x7a4838, arch=.02), suita=dict(skin=0xb48462, brow=C, beard=.0, lips=0x9a6252, arch=.03), suitb=dict(skin=0x7a4c32, brow=D, beard=.6, tash=.8, lips=0x74463a, arch=.02, old=.3), cop=dict(skin=0x9c6a48, brow=D, beard=.0, tash=1., lips=0x8a5444, old=.35), watchman=dict(skin=0x8e5e40, brow=W1, beard=.9, tash=.9, lips=0x7e4e40, old=1.),
    chintu=dict(skin=0x94643f, brow=D, kid=True, lips=0x9a5e50, blush=.3), guddu=dict(skin=0xb48462, brow=C, kid=True, lips=0xb07264, blush=.4, freckles=40), town_a=dict(skin=0xa47250, brow=W1, beard=.9, tash=.9, lips=0x8e5a4a, old=1.), town_b=dict(skin=0x9a6846, brow=D, she=True, lips=0xa8443c, liner=.8), town_c=dict(skin=0xb48462, brow=D, beard=.3, tash=.9, lips=0x986050), town_d=dict(skin=0xae7c5a, brow=G1, she=True, lips=0x9a4c42, old=.8, liner=.4), town_e=dict(skin=0x8a5a3c, brow=D, beard=.9, tash=.9, lips=0x7e4c3e, old=.4), town_f=dict(skin=0xbc8c6a, brow=C, she=True, lips=0xb4524a, liner=.8, freckles=16))
ONLY = sys.argv[1:]
for base, group in ((11, RICH), (101, STORY)):
    for i, (n, k) in enumerate(group.items()):
        if (n in ONLY) if ONLY else True: paint(n, seed=base + i, **k)
