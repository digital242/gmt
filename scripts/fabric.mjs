// Draws small seamless cloth tiles in code and encodes them as PNG. All original, all CC0.
import zlib from 'node:zlib';
const N = 256, rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const table = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (b) => { let c = -1; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const o = Buffer.alloc(12 + data.length); o.writeUInt32BE(data.length); o.write(type, 4, 'latin1'); data.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + data.length)), 8 + data.length); return o; };
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const cell = (v, n) => { const s = N / n; return ((v % s) + s) % s / s - 0.5; }; // -0.5..0.5 inside each repeat

/** Pattern strength 0..1 (and a second accent) for a pixel. */
const MOTIF = {
  plain: () => [0, 0],
  stripe: (x) => { const u = cell(x, 6); return [Math.abs(u) < 0.1 ? 1 : 0, Math.abs(u - 0.3) < 0.03 ? 1 : 0]; },
  check: (x, y) => { const a = Math.abs(cell(x, 5)), b = Math.abs(cell(y, 5)); return [(a < 0.13 ? 0.5 : 0) + (b < 0.13 ? 0.5 : 0), a > 0.46 || b > 0.46 ? 1 : 0]; },
  buti: (x, y) => { // block-printed flowers on an offset grid
    const row = Math.floor(y / (N / 4)), u = cell(x + (row % 2) * N / 8, 4), v = cell(y, 4), r = Math.hypot(u, v), a = Math.atan2(v, u), petal = 0.2 + 0.09 * Math.cos(a * 6);
    return [r < petal && r > 0.075 ? 1 : 0, r < 0.06 || (Math.abs(r - 0.36) < 0.02 && Math.cos(a * 12) > 0) ? 1 : 0];
  },
  bandhani: (x, y) => { // tie-dye dots gathered into diamonds
    const u = cell(x, 16), v = cell(y, 16), d = Math.abs(cell(x, 2)) + Math.abs(cell(y, 2)), on = Math.abs(d - 0.42) < 0.06 || Math.abs(d - 0.2) < 0.05 || d < 0.05, r = Math.hypot(u, v);
    return [on && r < 0.33 && r > 0.1 ? 1 : 0, on && r <= 0.1 ? 0.6 : 0];
  },
  leheriya: (x, y) => { const z = Math.abs(cell(x, 2)) * N / 2 * 0.9, u = cell(y + z, 8); return [Math.abs(u) < 0.17 ? 1 : 0, Math.abs(u - 0.3) < 0.05 ? 1 : 0]; },
  wraps: (x, y) => { const b = (((y - x * 0.2) / N * 5) % 1 + 1) % 1, d = (((y + x * 0.2 + 30) / N * 5) % 1 + 1) % 1; return [Math.min(1, (b < 0.055 ? 0.95 : b < 0.2 ? 0.3 * (1 - (b - 0.055) / 0.145) : 0) + (d < 0.03 ? 0.35 : 0) + (hash(x, y >> 3) > 0.8 ? 0.06 : 0)), 0]; }, // strips of linen wound round and round
  hound: (x, y) => { // houndstooth under a wide windowpane, the way a tailor would weave it
    const k = 8, u = ((x % (k * 2)) + k * 2) % (k * 2), v = ((y % (k * 2)) + k * 2) % (k * 2), A = u < k, B = v < k, d = (((x + y) % k) + k) % k < k / 2, on = A && B ? 1 : A !== B ? (d ? 1 : 0) : 0, w = Math.abs(cell(x, 2)) < 0.17 || Math.abs(cell(y, 2)) < 0.17;
    return [on * (w ? 1 : 0.62), Math.abs(cell(x, 2)) > 0.485 || Math.abs(cell(y, 2)) > 0.485 ? 0.5 : 0];
  },
  plaid: (x, y) => { const b = (v) => { const a = Math.abs(cell(v, 2)); return a < 0.17 ? 1 : a > 0.4 && a < 0.455 ? 0.6 : 0; }, l = (v) => (Math.abs(Math.abs(cell(v, 2)) - 0.3) < 0.022 ? 1 : 0); return [Math.min(1, (b(x) + b(y)) * 0.56), Math.max(l(x), l(y)) * 0.55]; }, // broad blue bands crossing on white
  dots: (x, y) => { const row = Math.floor(y / (N / 12)), u = cell(x + (row % 2) * N / 24, 12), v = cell(y, 12); return [Math.hypot(u, v) < 0.2 ? 1 : 0, 0]; },
  denim: (x, y) => [((x + y) % 4 < 1 ? 0.35 : 0) + hash(x, 3) * 0.25, 0],
  lace: (x, y) => { const u = cell(x, 2), v = cell(y, 3), a = Math.abs(Math.abs(u) * 2 - Math.abs(v) * 2); return [a < 0.13 || Math.abs(Math.abs(v) - 0.5) < 0.045 ? 1 : (((y / N) * 11) % 1) < 0.1 ? 0.12 : 0, 0]; }, // a cord crossed over and over
  plates: (x, y) => { const u = cell(x, 9), v = cell(y, 5); return [Math.abs(u) > 0.43 || v > 0.44 ? 1 : v < -0.4 ? 0.7 : Math.abs(v + 0.28) < 0.03 ? 0.45 : 0.12 * Math.abs(u) * 2, Math.hypot(u * 0.6, v + 0.34) < 0.045 || Math.hypot(u * 0.6, v - 0.34) < 0.045 ? 1 : 0]; }, // narrow plates side by side, laced top and bottom
  leather: (x, y) => { const g = (hash(x >> 2, y >> 2) + hash(x >> 1, y >> 1)) / 2; return [g > 0.72 ? 0.35 : 0, 0]; },
};
/** A lock of hair: fine strands side by side, ragged at the edges and thinning out towards the end. */
export function strandsPNG() {
  const raw = Buffer.alloc(N * (N * 4 + 1)), w = 128; // u across the lock (repeated twice), v along it
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x % w) / w, v = y / N, s = Math.floor((u + 0.012 * Math.sin(v * 9 + u * 7)) * 30), h = hash(s, 7), h2 = hash(s, 19), f = ((u + 0.012 * Math.sin(v * 9 + u * 7)) * 30) % 1, edge = Math.abs(u - 0.5) * 2, end = 1.02 - 0.42 * hash(s, 31) * (0.35 + edge), o = y * (N * 4 + 1) + 1 + x * 4, k = (0.42 + 0.58 * h) * (0.72 + 0.28 * Math.sin(f * Math.PI)) + (h2 > 0.86 ? 0.25 : 0), on = v < end && !(edge > 0.62 && h2 < (edge - 0.62) * 2.1) && !(h < 0.1 && v > 0.3); for (let q = 0; q < 3; q++) raw[o + q] = Math.min(255, Math.round((k * 255) / 6) * 6); raw[o + 3] = on ? 255 : 0; }
  const head = Buffer.alloc(13); head.writeUInt32BE(N); head.writeUInt32BE(N, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
export function fabricPNG({ kind, base, motif = base, accent = motif, weave = 0.13 }) {
  const raw = Buffer.alloc(N * (N * 3 + 1)), B = rgb(base), M = rgb(motif), A = rgb(accent), f = MOTIF[kind];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [m, a] = f(x, y), o = y * (N * 3 + 1) + 1 + x * 3, over = ((x >> 1) + (y >> 1)) % 2, k = 1 - weave * (over ? 0.25 : 0.85) - (hash(x, y) - 0.5) * weave * 0.7;
    for (let q = 0; q < 3; q++) raw[o + q] = Math.max(0, Math.min(255, Math.round((((B[q] * (1 - m) + M[q] * m) * (1 - a) + A[q] * a) * k) / 6) * 6));
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(N); head.writeUInt32BE(N, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ------------------------------------------------------------------ embroidery: drawn once, sewn on with a clear edge
const A = 384, seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k), k]; };
const curve = (pts, n = 90) => { const out = [], q = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < Math.ceil(n / (pts.length - 1)); k++) { const u = k / Math.ceil(n / (pts.length - 1)), [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); out.push([f(0), f(1)]); } out.push(pts.at(-1)); return out; };
/** A long beast in one line: [x, y] down its back, how thick, whether it has legs and a mane. */
const beast = (spine, thick, legs) => { const L = curve(spine), n = L.length - 1, at = (k) => L[Math.min(n, Math.round(k * n))], dir = (k) => { const a = at(Math.max(0, k - 0.02)), b = at(Math.min(1, k + 0.02)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, h = at(0), hd = dir(0).map((v) => -v), side = [-hd[1], hd[0]], P = (f, s) => [h[0] + hd[0] * f + side[0] * s, h[1] + hd[1] * f + side[1] * s];
  const lines = [[P(0.05, 0.02), P(-0.03, 0.075), 0.008], [P(-0.03, 0.075), P(-0.08, 0.07), 0.006], [P(0.05, -0.02), P(-0.02, -0.075), 0.008], [P(-0.02, -0.075), P(-0.07, -0.08), 0.006], ...(legs ? [0.22, 0.34, 0.62, 0.76].flatMap((k, i) => { const p = at(k), d = dir(k), s = i % 2 ? 1 : -1, m = [p[0] - d[1] * s * 0.08 + d[0] * 0.03, p[1] + d[0] * s * 0.08 + d[1] * 0.03], e = [m[0] - d[1] * s * 0.04 - d[0] * 0.05, m[1] + d[0] * s * 0.04 - d[1] * 0.05]; return [[p, m, 0.016], [m, e, 0.012], ...[-0.035, 0, 0.035].map((q) => [e, [e[0] - d[1] * s * 0.035 + d[0] * q, e[1] + d[0] * s * 0.035 + d[1] * q], 0.0055])]; }) : [])];
  const whisk = [1, -1].map((s) => curve([P(0.06, s * 0.012), P(0.1, s * 0.05), P(0.07, s * 0.1), P(0.1, s * 0.14)], 14));
  return (x, y) => { let d = 9, k = 0; for (let i = 0; i < n; i++) { const [e, u] = seg(x, y, L[i], L[i + 1]); if (e < d) { d = e; k = (i + u) / n; } } const w = thick * (k < 0.06 ? 0.8 : 1 - 0.85 * Math.max(0, (k - 0.35) / 0.65) ** 1.3), rim = Math.abs(d - w); let on = d < w ? (rim < 0.006 ? 1 : d < w * 0.35 && Math.sin(k * n * 0.85) > 0.55 ? 0.9 : Math.sin(k * 150) * Math.cos((d / w) * 7) > 0.35 ? 0.65 : 0.22) : 0; if (legs && d >= w && d < w + 0.026 * (0.5 + 0.5 * Math.sin(k * 170)) && k < 0.93 && k > 0.03) on = Math.max(on, 0.8); // spines along its back
    const head = Math.hypot((x - h[0]) * hd[0] + (y - h[1]) * hd[1] - 0.02, ((x - h[0]) * side[0] + (y - h[1]) * side[1]) * 1.35); if (head < 0.058) on = head > 0.05 || Math.hypot(x - P(0.03, 0.02)[0], y - P(0.03, 0.02)[1]) < 0.008 ? 1 : 0.45; for (const [a, b, r] of lines) if (seg(x, y, a, b)[0] < r) on = 1; for (const c of whisk) for (let i = 0; i < c.length - 1; i++) if (seg(x, y, c[i], c[i + 1])[0] < 0.0042) on = 1; return on; }; };
const curl = (cx, cy, r, turn, s = 1) => (x, y) => { const u = (x - cx) * s, v = y - cy, a = Math.atan2(v, u) - turn, d = Math.hypot(u, v); if (d > r) return 0; const q = ((a / 6.28319) % 1 + 1) % 1; return Math.abs(((d / r) * 2.2 - q + 9) % 1 - 0.5) < 0.12 + 0.05 * (d / r) ? 1 : 0; };
const bloom = (cx, cy, r, turn = 0) => (x, y) => { const u = x - cx, v = y - cy, d = Math.hypot(u, v); if (d > r) return 0; let on = 0; for (const [n, rr, o] of [[7, 1, 0], [6, 0.72, 0.4], [5, 0.46, 0.1]]) { const a = Math.atan2(v, u) + turn + o, w = ((a / 6.28319 * n) % 1 + 1) % 1 - 0.5, tip = rr * r * (1 - (Math.abs(w) * 2) ** 1.7 * 0.62); if (d < tip) on = tip - d < 0.008 || Math.abs(w) < 0.03 ? 1 : 0.35 + 0.35 * (d / tip); } return on; };
const S1 = [[0.3, 0.16], [0.55, 0.1], [0.74, 0.24], [0.6, 0.42], [0.34, 0.46], [0.24, 0.62], [0.42, 0.76], [0.68, 0.74], [0.84, 0.9]], S2 = [[0.62, 0.12], [0.36, 0.14], [0.26, 0.32], [0.52, 0.44], [0.72, 0.56], [0.5, 0.7], [0.28, 0.74], [0.36, 0.94]], all = (...f) => (x, y) => f.reduce((m, g) => Math.max(m, g(x, y)), 0);
const ART = {
  dragon: all(beast(S1, 0.052, true), curl(0.14, 0.34, 0.07, 1), curl(0.86, 0.5, 0.08, 3, -1), curl(0.14, 0.86, 0.08, 0.4), curl(0.88, 0.1, 0.06, 2)), dragon2: all(beast(S2, 0.055, true), curl(0.84, 0.3, 0.08, 1), curl(0.12, 0.54, 0.07, 3, -1), curl(0.78, 0.88, 0.09, 0.5)),
  serpent: all(beast(S2, 0.046, false), curl(0.8, 0.22, 0.05, 1)), serpent2: all(beast(S1, 0.044, false), curl(0.16, 0.3, 0.05, 1)),
  lotus: all(bloom(0.6, 0.2, 0.17), bloom(0.3, 0.38, 0.13, 0.5), bloom(0.72, 0.56, 0.11, 0.9), bloom(0.4, 0.68, 0.09, 0.2), bloom(0.6, 0.86, 0.075, 0.7), bloom(0.2, 0.85, 0.05, 0.1), (x, y) => { let on = 0; for (const c of [[[0.6, 0.3], [0.5, 0.5], [0.62, 0.72], [0.55, 0.98]], [[0.3, 0.48], [0.36, 0.7], [0.24, 0.98]]]) { const L = curve(c, 24); for (let i = 0; i < L.length - 1; i++) if (seg(x, y, L[i], L[i + 1])[0] < 0.005) on = 0.7; } return on; }),
  wind: all(curl(0.3, 0.24, 0.17, 0), curl(0.7, 0.42, 0.15, 2, -1), curl(0.36, 0.64, 0.16, 1), curl(0.72, 0.8, 0.12, 0.5, -1), curl(0.2, 0.9, 0.08, 2)),
};
export function artPNG({ art, hue, deep = hue }) {
  const raw = Buffer.alloc(A * (A * 4 + 1)), H1 = rgb(hue), H0 = rgb(deep), f = ART[art]; for (let y = 0; y < A; y++) for (let x = 0; x < A; x++) { const on = f(x / A, y / A), o = y * (A * 4 + 1) + 1 + x * 4, k = Math.round((0.86 + 0.14 * hash(x >> 1, y >> 1)) * 8) / 8; for (let q = 0; q < 3; q++) raw[o + q] = Math.min(255, Math.round((H0[q] + (H1[q] - H0[q]) * on) * k)); raw[o + 3] = on > 0.05 ? 255 : 0; }
  const head = Buffer.alloc(13); head.writeUInt32BE(A); head.writeUInt32BE(A, 4); head[8] = 8; head[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
