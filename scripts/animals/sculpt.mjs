// Animals modelled as muscles and bones that melt into one another, then skinned with a fine net, thinned out and packed.
import { MeshoptSimplifier } from 'meshoptimizer';
const len = Math.hypot, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
/** What a point of skin hangs on. */
export const W = (o = {}) => ({ hip: 0, knee: 0, ankle: 0, neck: 0, head: 0, tail: 0, hind: 0, ...o });
export class Clay {
  constructor() { this.L = []; this.hair = []; this.eyes = []; }
  #add(p, o) { this.L.push({ k: 0.04, sx: 1, both: false, w: W(), col: null, mask: 1, ...p, ...o, w: W(o.w) }); return this; }
  /** A tapered limb from a to b. sx: how flat it is from side to side. */
  c(a, ra, b, rb, o = {}) { const lo = a.map((v, i) => Math.min(v - ra, b[i] - rb)), hi = a.map((v, i) => Math.max(v + ra, b[i] + rb)); return this.#add({ t: 0, a, ra, b, rb, d: b.map((v, i) => v - a[i]), lo, hi }, o); }
  /** An egg. tip: leaned forward, in radians. */
  e(a, r, o = {}) { const m = Math.max(...r); return this.#add({ t: 1, a, r, cs: Math.cos(o.tip ?? 0), sn: Math.sin(o.tip ?? 0), lo: a.map((v) => v - m), hi: a.map((v) => v + m) }, o); }
  /** Cut away: an egg of nothing. */
  cut(a, r, o = {}) { return this.e(a, r, { ...o, cut: true }); }
  one(q, X, y, z) {
    const x = q.both ? Math.abs(X) : X;
    if (q.t === 0) { const s = q.sx, px = (x - q.a[0]) / s, py = y - q.a[1], pz = z - q.a[2], dx = q.d[0] / s, dy = q.d[1], dz = q.d[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1)); return (len(px - dx * t, py - dy * t, pz - dz * t) - mix(q.ra, q.rb, t)) * (s < 1 ? (1 + s) / 2 : 1); }
    const px = x - q.a[0], y0 = y - q.a[1], z0 = z - q.a[2], py = y0 * q.cs + z0 * q.sn, pz = z0 * q.cs - y0 * q.sn, [a, b, c] = q.r, k0 = len(px / a, py / b, pz / c), k1 = len(px / (a * a), py / (b * b), pz / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }
  at(x, y, z) { let d = 1e3; for (const q of this.L) { if (q.paint) continue; const e = this.one(q, x, y, z), k = q.k; if (q.cut) { const h = Math.max(k - Math.abs(-e - d), 0) / k; d = Math.max(d, -e) + h * h * k * 0.25; continue; } if (e > d + k) continue; const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; }
  slope(x, y, z, h) { const a = this.at(x + h, y - h, z - h), b = this.at(x - h, y - h, z + h), c = this.at(x - h, y + h, z - h), d = this.at(x + h, y + h, z + h), v = [a - b - c + d, -a - b + c + d, -a + b - c + d], l = len(...v) || 1; return v.map((q) => q / l); }

  /** The skin: a net drawn over the clay, each knot pulled onto the surface. cell: how fine. */
  skin(cell) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of this.L) if (!q.cut && !q.paint) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.lo[i] - 0.02 - cell * 2, i === 0 && q.both ? -q.hi[0] - 0.02 - cell * 2 : 1e9); hi[i] = Math.max(hi[i], q.hi[i] + 0.02 + cell * 2); }
    const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => (k * ny + j) * nx + i, B = 4;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = this.at(lo[0] + (i + B / 2) * cell, lo[1] + (j + B / 2) * cell, lo[2] + (k + B / 2) * cell), far = Math.abs(c) > cell * B * 1.5; for (let c2 = k; c2 < Math.min(k + B, nz); c2++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++) F[id(a, b, c2)] = far ? c : this.at(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c2 * cell); }
    const V = new Int32Array(F.length).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const f = []; let m = 0; for (let c = 0; c < 8; c++) { f[c] = F[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (f[c] < 0) m |= 1 << c; } if (m === 0 || m === 255) continue; const p = [0, 0, 0]; let q = 0; for (const [a, b] of E) if ((f[a] < 0) !== (f[b] < 0)) { const t = f[a] / (f[a] - f[b]); q++; for (let s = 0; s < 3; s++) p[s] += mix((a >> s) & 1, (b >> s) & 1, t); } V[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + p[0] / q) * cell, lo[1] + (j + p[1] / q) * cell, lo[2] + (k + p[2] / q) * cell); }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[id(i, j, k)] < 0; if (s !== F[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !s); if (s !== F[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !s); if (s !== F[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !s); }
    for (let i = 0; i < P.length; i += 3) for (let s = 0; s < 2; s++) { const d = this.at(P[i], P[i + 1], P[i + 2]), g = this.slope(P[i], P[i + 1], P[i + 2], cell * 0.4), m = clamp(d, -cell, cell); P[i] -= g[0] * m; P[i + 1] -= g[1] * m; P[i + 2] -= g[2] * m; }
    return { P: new Float32Array(P), I: new Uint32Array(I) };
  }
  /** What a point of the skin hangs on and what colour it is: whatever is nearest under it, and a little of what lies beside that. */
  look(p, soft, blend) { let sw = 0, sc = 0; const w = W(), c = [0, 0, 0, 0]; for (const q of this.L) { if (q.cut) continue; const d = this.one(q, ...p); if (!q.paint) { const a = Math.exp(-Math.max(0, d) / soft); sw += a; for (const k in w) w[k] += q.w[k] * a; } } for (const k in w) w[k] /= sw || 1; w.hind = w.hip > 0.01 ? clamp(w.hind / w.hip) : 0; const base = [0, 0, 0, 1]; /* a colour of its own, and how much of the coat shows */ let col = base; for (const q of this.L) { if (q.cut || !q.col) continue; const d = this.one(q, ...p), a = clamp(1 - d / (q.edge ?? blend)); if (a > 0) { const t = [...q.col.map((v) => v * (1 - q.mask)), q.mask]; col = col.map((v, i) => mix(v, t[i], a)); } } void sc; void c; return { w, col }; }
}
export const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2);
/** A finished animal: { pos, nor, w1, w2, ink, idx } for each fineness. */
export async function finish(clay, { cell, soft, blend, faces, eye, far }) {
  await MeshoptSimplifier.ready; const { P, I } = clay.skin(cell), n = P.length / 3, N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) N.set(clay.slope(P[i], P[i + 1], P[i + 2], cell * 0.7), i); const S = [];
  for (const want of [faces, far]) { const [idx] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [0.5, 0.5, 0.5], null, want * 3, 1, []), map = new Map(), pos = [], nor = [], w1 = [], w2 = [], ink = [], out = [];
    for (const v of idx) { let k = map.get(v); if (k === undefined) { k = map.size; map.set(v, k); const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], m = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], { w, col } = clay.look(p, soft, blend); let ao = 0, u = soft; for (let i = 1; i <= 4; i++) { const h = u * i * 1.6; ao += clamp(1 - clay.at(p[0] + m[0] * h, p[1] + m[1] * h, p[2] + m[2] * h) / h) / i; } const dark = 1 - 0.62 * clamp(ao / 2.08); pos.push(...p); nor.push(...m); w1.push(w.hip, w.knee, w.ankle, w.neck); w2.push(w.head, w.tail, w.hind, dark); ink.push(...col); } out.push(k); }
    const put = (V, T, w, col, mask, dark = 1) => { const o = pos.length / 3; for (const [p, m] of V) { pos.push(...p); nor.push(...m); w1.push(w.hip, w.knee, w.ankle, w.neck); w2.push(w.head, w.tail, w.hind, dark); ink.push(...col.map((v) => (mask === -2 ? 0 : v * (1 - Math.max(0, mask)))), mask); } for (const t of T) out.push(o + t); };
    for (const y of clay.eyes) for (const s of [-1, 1]) { const c = [y.p[0] * s, y.p[1], y.p[2]], V = [], T = [], A = want === faces ? 10 : 6, B = want === faces ? 7 : 4; for (let i = 0; i <= B; i++) for (let j = 0; j < A; j++) { const a = (i / B) * Math.PI, b = (j / A) * Math.PI * 2, m = [Math.cos(a) * s, Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)]; V.push([[c[0] + m[0] * y.r, c[1] + m[1] * y.r, c[2] + m[2] * y.r], m]); if (i < B) { const q = i * A + j, r = i * A + ((j + 1) % A), F = s > 0 ? [q, q + A, r, r, q + A, r + A] : [q, r, q + A, r, r + A, q + A]; T.push(...F); } } const w = W({ neck: 1, head: 1 }); const o = pos.length / 3; put(V, T, w, y.col, -1); if (y.iris) V.forEach(([, m], i) => { const out2 = m[0] * s; if (y.slit ? Math.abs(m[2]) < 0.16 && out2 > 0.3 : out2 > 0.86) ink.splice((o + i) * 4, 3, 0.004, 0.004, 0.004); }); }
    // Hair that hangs: thin ribbons, seen from both sides.
    const R = clay.hair.filter((_, i) => want === faces || i % 3 === 0); for (const h of R) { const V = [], T = [], m = h.p.length - 1; h.p.forEach((p, i) => { const a = h.p[Math.max(0, i - 1)], b = h.p[Math.min(m, i + 1)], d = b.map((v, s) => v - a[s]), wd = h.r * (want === faces ? 1 : 2) * (1 - 0.92 * (i / m) ** 1.6), t = h.side ?? [0, 0, 1], l = len(...t); for (const e of [-1, 1]) V.push([[p[0] + (t[0] / l) * wd * e, p[1] + (t[1] / l) * wd * e, p[2] + (t[2] / l) * wd * e], h.n ?? [Math.sign(p[0]) || 1, 0.4, 0]]); void d; if (i < m) T.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }); put(V, T, W(h.w), h.col, h.mask ?? 0, h.dark ?? 0.9); }
    S.push({ pos, nor, w1, w2, ink, idx: out }); }
  void n; void eye; return S;
}
