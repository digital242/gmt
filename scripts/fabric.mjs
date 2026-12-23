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
  denim: (x, y) => [((x + y) % 4 < 1 ? 0.35 : 0) + hash(x, 3) * 0.25, 0],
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
