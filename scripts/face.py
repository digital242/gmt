"""Turns the portrait on the hero's character sheet into the paint for his head.
Usage: python3 scripts/face.py path/to/sheet.png   (needs numpy and Pillow; writes assets-src/hero-face.jpg)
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


big = Image.open(sys.argv[1]).convert('RGB'); S = 4; big = big.crop((320, 210, 560, 430)); big = np.asarray(big.resize((240 * S, 220 * S), Image.LANCZOS)).astype(np.float32) / 255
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
