"""Turns the portrait on the hero's character sheet into the paint for his head.
Usage: python3 scripts/face.py path/to/sheet.png          (needs numpy and Pillow; writes assets-src/hero-face.jpg)
       python3 scripts/face.py path/to/kid-sheet.png kid  (the little explorer; writes assets-src/kid-face.jpg)
Every landmark is given twice: where it is on the sheet, and where it is on the finished head in face units
(u: eyes at -1 and 1; v: eyes at 0, mouth at -1). A thin-plate spline carries one onto the other."""
import sys
import numpy as np
from PIL import Image

W, H, U, V, SKIN = 512, 640, (-2.2, 2.2), (-1.9, 1.0), (0xa0, 0x70, 0x54)
MARKS = [  # sheet x, y, u, v
    (419, 290, -.55, -.06), (374, 284, -1.5, -.04), (397, 278, -1.05, .045), (397, 294.5, -1.05, -.105), (408, 281, -.8, .025), (383, 280, -1.32, .02), (410, 292, -.78, -.1), (383, 290, -1.32, -.09),
    (465, 286, .55, -.06), (509, 272, 1.5, -.04), (486, 267.5, 1.05, .045), (486, 285, 1.05, -.105), (474, 274, .8, .025), (500, 267.5, 1.32, .02), (475, 284, .78, -.1), (498, 281, 1.32, -.09),
    (442, 283, 0, 0), (447, 300, 0, -.16), (449, 331, 0, -.48), (447, 353, 0, -.68), (419, 332, -.62, -.52), (473.5, 331, .62, -.52), (426, 344, -.44, -.65), (467, 342, .44, -.65),
    (402, 365, -.95, -.99), (489, 356, .95, -.99), (417, 366, -.75, -1.0), (475, 360, .75, -1.0), (447, 369.5, 0, -1.0), (447, 362.5, 0, -.92), (447, 381, 0, -1.21), (445, 388, 0, -1.29), (444, 398, 0, -1.47), (442, 409, 0, -1.68),
    (386, 365, -1.72, -1.0), (499, 352, 1.72, -1.0), (412, 393, -1.1, -1.45), (480, 389, 1.1, -1.45), (362, 326, -1.98, -.5), (513, 320, 1.98, -.5), (349, 283, -2.05, 0), (528, 268, 2.05, 0),
    (419, 274, -.5, .29), (395, 267, -1.05, .37), (360, 260, -1.8, .33), (470, 266, .5, .29), (492, 255, 1.05, .37), (518, 246, 1.8, .33), (444, 262, 0, .42)]
UPPER = [(-1.8, .33), (-1.05, .37), (-.5, .29)]


def spline(src, dst):
    k = lambda r2: np.where(r2 > 0, r2 * np.log(r2 + 1e-12), 0)
    n = len(src); K = k(((src[:, None] - src[None]) ** 2).sum(-1)) + np.eye(n) * 0.0015; P = np.c_[np.ones(n), src]
    w = np.linalg.solve(np.block([[K, P], [P.T, np.zeros((3, 3))]]), np.r_[dst, np.zeros((3, 2))])
    return lambda q: k(((q[:, None] - src[None]) ** 2).sum(-1)) @ w[:n] + np.c_[np.ones(len(q)), q] @ w[n:]


def sample(im, x, y):
    x = np.clip(x, 0, im.shape[1] - 2); y = np.clip(y, 0, im.shape[0] - 2); i, j = x.astype(int), y.astype(int); a, b = (x - i)[..., None], (y - j)[..., None]
    return (im[j, i] * (1 - a) + im[j, i + 1] * a) * (1 - b) + (im[j + 1, i] * (1 - a) + im[j + 1, i + 1] * a) * b


step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def blur(a, r):
    n = int(r * 3) + 1; g = np.exp(-(np.arange(-n, n + 1) / r) ** 2 / 2); g /= g.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda q: np.convolve(np.pad(q, n, 'edge'), g, 'valid'), axis, a)
    return a


def fill(img, hole, light):
    """Skin grows in from the edges of whatever has to go: hair over the brow, the open eye."""
    out, todo, r = img.copy(), hole.copy(), 3.0; keep = (~hole & light).astype(float)
    while todo.any() and r < 200:
        w = blur(keep, r); use = todo & (w > .02)
        for c in range(3): out[..., c][use] = (blur(img[..., c] * keep, r) / np.maximum(w, 1e-6))[use]
        todo &= ~use; r *= 1.8
    soft = np.stack([blur(out[..., c], 2.5) for c in range(3)], -1); return np.where(hole[..., None], soft, out)


def hero(path):
    big = Image.open(path).convert('RGB'); S = 4; big = big.crop((320, 210, 560, 430)); big = np.asarray(big.resize((240 * S, 220 * S), Image.LANCZOS)).astype(np.float32) / 255
    m = np.array(MARKS, float); f = spline(m[:, 2:] * [1, 1.97], m[:, :2])
    u, v = np.meshgrid(np.linspace(*U, W), np.linspace(V[1], V[0], H)); q = f(np.c_[u.ravel(), v.ravel() * 1.97]); img = sample(big, ((q[:, 0] - 320) * S).reshape(H, W), ((q[:, 1] - 210) * S).reshape(H, W))
    lum = img @ [.3, .59, .11]; a = np.abs(u)
    brow = np.interp(a, [.35, .5, 1.05, 1.8, 2.0], [.29, .29, .37, .33, .3])
    hair = (v > brow + .03 + .02 * np.sin(a * 90)) | ((a < .42) & (v > .28) & (lum < .5)); hair = blur(hair.astype(float), 2.0) > .12
    e = ((a - 1.03) / .44) ** 2 + ((v + .032 - (a - 1) * .02) / np.where(v > -.03, .06, .07)) ** 2 < 1
    rough = blur(((a > 1.02) & (v < -.55) & (v > -1.4) & (lum < .47)).astype(float), 2.5) > .1  # the shaded side of the drawing is not stubble
    img = fill(img, hair | e | rough, lum > .42)
    # Take most of the drawn light and shade out, so that the sun of the game can do its own.
    lum = img @ [.3, .59, .11]; skin = (lum > .38).astype(np.float32); base = blur(lum * skin, 34) / np.maximum(blur(skin, 34), .02); ref = np.median(lum[(a < 1.5) & (v < -.2) & (v > -.6)]); img = img * ((ref / np.maximum(base, .15)) ** .7)[..., None]
    fine = np.stack([blur(img[..., c], 5) for c in range(3)], -1); plain = blur((((a > .55) | (v > -.45)) & (v < .2) & (v > -1.35) & ~((a < 1.75) & (a > .35) & (v > -.17)) & ~((a < 1.1) & (v < -.75))).astype(float), 6)[..., None] * .72; img = img * (1 - plain) + np.maximum(fine, img * .55 + fine * .45) * plain  # smooth the pencil marks out of the cheeks
    cheek = np.median(img[(a > .9) & (a < 1.4) & (v < -.35) & (v > -.65)], axis=0); img = np.clip(img * (np.array(SKIN) / 255 / cheek), 0, 1)
    edge = np.interp(v, [-1.68, -1.6, -1.45, -1.2, -1.0, -.5, 0, .4], [.3, .5, .86, 1.22, 1.42, 1.7, 1.8, 1.8]); M = step(edge + .1, edge - .16, a) * step(-1.7, -1.6, v) * step(.72, .5, v)
    lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); under = 1.055 * (lin(np.array(SKIN) / 255) * 1.3) ** (1 / 2.4) - .055; out = under * (1 - M[..., None]) + img * M[..., None]
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save('assets-src/hero-face.jpg', quality=93, subsampling=0)


KID = [  # measured on the big portrait, in pixels of a 3.461 times enlargement whose corner is at (300, 150)
    (362, 300, -1.45, .03), (540, 350, -.58, -.05), (455, 270, -1.02, .13), (445, 348, -1.02, -.13), (720, 372, .58, -.05), (885, 398, 1.45, .03), (800, 328, 1.02, .13), (795, 408, 1.02, -.13),
    (630, 361, 0, -.05), (625, 465, 0, -.42), (612, 528, 0, -.62), (512, 478, -.55, -.5), (716, 500, .55, -.5), (415, 592, -.62, -.98), (742, 650, .62, -.98), (592, 570, 0, -.86), (556, 735, 0, -1.3), (540, 850, 0, -1.72),
    (430, 810, -.7, -1.6), (670, 825, .7, -1.6), (270, 640, -1.4, -1.15), (790, 725, 1.3, -1.15), (215, 470, -1.85, -.5), (890, 560, 1.75, -.5), (210, 340, -1.85, -.1), (930, 420, 1.85, -.1),
    (590, 205, -.42, .42), (430, 175, -1.0, .52), (325, 230, -1.6, .42), (770, 250, .42, .42), (870, 245, 1.0, .52), (935, 325, 1.6, .42), (665, 130, 0, .85)]


def kid(path, skin=(0x7d, 0x53, 0x41)):
    """Eyes, nose, brows and cheeks come from the sheet. The mouth is closed and only just smiling: he has to be able to look lost as well."""
    big = np.asarray(Image.open(path).convert('RGB').crop((300, 150, 610, 410)).resize((1073, 900), Image.LANCZOS)).astype(np.float32) / 255
    m = np.array(KID, float); f = spline(m[:, 2:] * [1, 1.7], m[:, :2]); u, v = np.meshgrid(np.linspace(*U, W), np.linspace(V[1], V[0], H)); q = f(np.c_[u.ravel(), v.ravel() * 1.7]); img = sample(big, q[:, 0].reshape(H, W), q[:, 1].reshape(H, W))
    lum = img @ [.3, .59, .11]; a = np.abs(u); hair = blur(((v > .3 + .33 * step(1.9, .9, a)) & (lum < .24)).astype(float), 2.5) > .08; hair |= v > .84
    eye = ((a - 1.02) / .47) ** 2 + ((v - .005) / .125) ** 2 < 1; mouth = (u / 1.15) ** 2 + ((v + 1.09) / .42) ** 2 < 1
    img = fill(img, hair | eye | mouth, lum > .2)
    lum = img @ [.3, .59, .11]; ref = np.median(lum[(a < 1.4) & (v < -.2) & (v > -.6)]); feature = blur((((u / .75) ** 2 + ((v + .42) / .3) ** 2 < 1) | (((a - 1.0) / .8) ** 2 + ((v - .2) / .35) ** 2 < 1)).astype(float), 12); base = blur(lum, 34) * feature + blur(lum, 13) * (1 - feature); img = img * ((ref / np.maximum(base, .06)) ** (.62 + .36 * (1 - feature)))[..., None]  # keep the drawing round eyes and nose; elsewhere let the sun of the game do the shading
    fine = np.stack([blur(img[..., c], 11) for c in range(3)], -1); soft = blur((((a > .62) & (v < -.22) & (v > -1.5)) | (v < -.72) | ((a > .42) & (v < -.17))).astype(float), 7)[..., None] * .9; img = img * (1 - soft) + fine * soft
    cheek = np.median(img[(a > .9) & (a < 1.4) & (v < -.35) & (v > -.65)], axis=0); img = np.clip(img * (np.array(skin) / 255 / cheek), 0, 1)
    tone = np.array(skin) / 255; img = img * .3 + .7 * tone * ((img @ [.3, .59, .11]) / (tone @ [.3, .59, .11]))[..., None]  # one skin colour, however the pencil fell
    k = np.clip(1 - (u / .52) ** 2, 0, 1); line = -1.015 + .075 * (u / .52) ** 2; up = line + .105 * k ** .6 * (1 - .22 * np.exp(-(u / .09) ** 2)); low = line - .165 * k ** .55
    lips = blur(((v < up) & (v > low) & (a < .52)).astype(float), 2.2)[..., None]; tone = np.where((v > line)[..., None], np.array([.40, .235, .215]), np.array([.53, .315, .29]) + (np.exp(-((v - line + .085) / .035) ** 2) * k * .05)[..., None])
    img = img * (1 - lips * .85) + tone * lips * .85; seam = blur(((np.abs(v - line) < .011) & (a < .56)).astype(float), 1.3)[..., None]; img = img * (1 - seam * .75)
    edge = np.interp(v, [-1.72, -1.6, -1.45, -1.2, -1.0, -.5, 0, .4], [.3, .55, .9, 1.25, 1.45, 1.7, 1.8, 1.8]); M = step(edge + .1, edge - .18, a) * step(-1.7, -1.58, v) * step(.72, .5, v)
    lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); under = 1.055 * (lin(np.array(skin) / 255) * 1.3) ** (1 / 2.4) - .055; out = under * (1 - M[..., None]) + img * M[..., None]
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save('assets-src/kid-face.jpg', quality=93, subsampling=0)


(kid if sys.argv[2:] == ['kid'] else hero)(sys.argv[1])
