// Collects simple shapes into one buffer per material so a whole city block costs a handful of draw calls.
import * as THREE from 'three';

const col = new THREE.Color(), cache = new Map();
const rgb = (hex) => { let c = cache.get(hex); if (!c) { col.setHex(hex); cache.set(hex, (c = [col.r, col.g, col.b])); } return c; };

export class Batch {
  constructor() { this.parts = new Map(); }
  part(m) { let p = this.parts.get(m); if (!p) this.parts.set(m, (p = { pos: [], nor: [], uv: [], col: [], idx: [] })); return p; }

  /** Planar polygon (convex, counter-clockwise from outside). shade: per-vertex multiplier or a number. */
  poly(m, pts, n, hex, shade = 1, uvs) {
    const p = this.part(m), c = rgb(hex), base = p.pos.length / 3, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    pts.forEach((v, i) => {
      const s = typeof shade === 'number' ? shade : shade[i];
      p.pos.push(v[0], v[1], v[2]); p.nor.push(n[0], n[1], n[2]); p.col.push(c[0] * s, c[1] * s, c[2] * s);
      if (uvs) p.uv.push(uvs[i][0], uvs[i][1]);
      else if (ay >= ax && ay >= az) p.uv.push(v[0] / 4, v[2] / 4); else if (ax > az) p.uv.push(v[2] / 4, v[1] / 4); else p.uv.push(v[0] / 4, v[1] / 4);
    });
    for (let i = 1; i < pts.length - 1; i++) p.idx.push(base, base + i, base + i + 1);
  }

  /** Axis-aligned box. `ao` darkens the bottom edge, which grounds it. skip: string of faces to leave out (n s e w t b). */
  box(m, x0, y0, z0, x1, y1, z1, hex, { ao = 0.72, skip = 'b' } = {}) {
    const s = [ao, ao, 1, 1];
    if (!skip.includes('s')) this.poly(m, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], hex, s);
    if (!skip.includes('n')) this.poly(m, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], hex, s);
    if (!skip.includes('e')) this.poly(m, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], hex, s);
    if (!skip.includes('w')) this.poly(m, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], hex, s);
    if (!skip.includes('t')) this.poly(m, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], hex);
    if (!skip.includes('b')) this.poly(m, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], hex, 0.6);
  }

  /** Surface of revolution about a vertical axis; profile = [[radius, y], ...] from bottom to top. */
  lathe(m, x, y, z, profile, hex, seg = 10, ao = 1) {
    const p = this.part(m), c = rgb(hex), base = p.pos.length / 3, w = seg + 1;
    profile.forEach(([r, h], j) => {
      const a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, s = j === 0 ? ao : 1;
      for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, C = Math.cos(t), S = Math.sin(t); p.pos.push(x + C * r, y + h, z + S * r); p.nor.push((C * nx) / l, ny / l, (S * nx) / l); p.uv.push((i / seg) * 2, h / 2); p.col.push(c[0] * s, c[1] * s, c[2] * s); }
    });
    for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * w + i; p.idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  }

  /** Thin rod between two points. */
  rod(m, a, b, r, hex, seg = 5) {
    const p = this.part(m), c = rgb(hex), base = p.pos.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, ax = d.map((v) => v / l);
    const u = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let e = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]]; const el = Math.hypot(...e); e = e.map((v) => v / el);
    const f = [ax[1] * e[2] - ax[2] * e[1], ax[2] * e[0] - ax[0] * e[2], ax[0] * e[1] - ax[1] * e[0]];
    for (const q of [a, b]) for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, n = e.map((v, k) => v * Math.cos(t) + f[k] * Math.sin(t)); p.pos.push(q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r); p.nor.push(...n); p.uv.push(i / seg, q === a ? 0 : l); p.col.push(...c); }
    for (let i = 0; i < seg; i++) { const q = base + i, w = seg + 1; p.idx.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    if (seg >= 12) for (const s of [-1, 1]) { // a disc, not a pole: close both faces
      const o = s < 0 ? a : b, at = p.pos.length / 3; p.pos.push(...o); p.nor.push(...ax.map((v) => v * s)); p.uv.push(0.5, 0.5); p.col.push(...c);
      for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, n = e.map((v, k) => v * Math.cos(t) + f[k] * Math.sin(t)); p.pos.push(o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r); p.nor.push(...ax.map((v) => v * s)); p.uv.push(0.5 + Math.cos(t) / 2, 0.5 + Math.sin(t) / 2); p.col.push(...c); if (i < seg) p.idx.push(at, at + 1 + i + (s > 0 ? 0 : 1), at + 1 + i + (s > 0 ? 1 : 0)); }
    }
  }

  geometries() {
    const out = [];
    for (const [m, p] of this.parts) {
      if (!p.idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3));
      g.setIndex(p.idx); g.computeBoundingSphere(); out.push([m, g]);
    }
    return out;
  }
}

/** Draws in a wall's own frame: u along the wall, v up, d outward. Used for every facade detail. */
export class Wall {
  constructor(batch, face, x0, x1, z0, z1) {
    this.b = batch;
    // origin is the left end as seen from outside
    [this.o, this.u, this.n, this.len] = { S: [[x0, z1], [1, 0], [0, 1], x1 - x0], N: [[x1, z0], [-1, 0], [0, -1], x1 - x0], E: [[x1, z1], [0, -1], [1, 0], z1 - z0], W: [[x0, z0], [0, 1], [-1, 0], z1 - z0] }[face];
  }
  at(u, v, d) { return [this.o[0] + this.u[0] * u + this.n[0] * d, v, this.o[1] + this.u[1] * u + this.n[1] * d]; }
  bounds(u0, u1, d0, d1) { const a = this.at(u0, 0, d0), b = this.at(u1, 0, d1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]) }; }
  box(m, u0, u1, v0, v1, d0, d1, hex, opt) { const q = this.bounds(u0, u1, d0, d1); this.b.box(m, q.x0, v0, q.z0, q.x1, v1, q.z1, hex, opt); }
  quad(m, pts, hex, shade, uvs) { // pts in (u, v, d); normal from winding
    const w = pts.map((p) => this.at(...p)), a = w[0], b = w[1], c = w[2], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; this.b.poly(m, w, n.map((v) => v / l), hex, shade, uvs);
  }
  /** Mughal arch opening: dark or timber panel set in, with a raised stone surround. */
  arch(u, v, w, h, { panel = 'dark', panelHex = 0x2a1c14, frame = 0xeadcc0, depth = 0.09, border = 0.13, mat = 'plaster', cusps = 0 } = {}) {
    const spring = v + h * 0.62, top = v + h, curve = (k, hw) => { // k 0..1 from right spring over the point to the left
      const s = k < 0.5 ? 1 : -1, t = k < 0.5 ? k * 2 : 2 - k * 2, a = t * Math.PI * 0.5, lobes = cusps ? 1 - 0.05 * Math.abs(Math.sin(t * Math.PI * cusps)) : 1;
      return [u + s * hw * Math.pow(Math.cos(a), 0.8) * lobes, spring + (top - spring + (hw - w / 2)) * (0.86 * Math.sin(a) + 0.14 * t * t)]; };
    const N = 14, hw = w / 2, inner = [[u - hw, v], [u + hw, v]], outer = [[u - hw - border, v], [u + hw + border, v]];
    for (let i = 0; i <= N; i++) { inner.push(curve(i / N, hw)); outer.push(curve(i / N, hw + border)); }
    if (panel) this.quad(panel, inner.map((q) => [q[0], q[1], 0.015]), panelHex, inner.map((q) => 0.75 + 0.35 * ((q[1] - v) / h)));
    const L = inner.length; // frame strip, skipping the sill
    for (let i = 1; i < L; i++) { const j = (i + 1) % L; this.quad(mat, [[...inner[i], depth], [...outer[i], depth], [...outer[j], depth], [...inner[j], depth]], frame); this.quad(mat, [[...inner[i], 0], [...inner[i], depth], [...inner[j], depth], [...inner[j], 0]], frame, 0.55); this.quad(mat, [[...outer[j], 0], [...outer[j], depth], [...outer[i], depth], [...outer[i], 0]], frame, 0.8); }
  }
  /** A flat stretch of wall with one square hole in it. */
  sheet(m, u0, u1, v0, v1, hex, hole, step = 4, d = 0) {
    const put = (a, b, c, e) => { if (b - a > 0.01 && e - c > 0.01) for (let v = c; v < e - 0.01; v += step) { const t = Math.min(e, v + step); this.quad(m, [[a, v, d], [b, v, d], [b, t, d], [a, t, d]], hex); } };
    if (!hole) return put(u0, u1, v0, v1); const [a, b, c, e] = hole; put(u0, a, v0, v1); put(b, u1, v0, v1); put(a, b, v0, c); put(a, b, e, v1);
  }
  /** A pointed way through a wall `thick` metres deep: stone in the corners above it, the soffit, and a raised surround on both faces. */
  gateway(u, v, w, h, thick, { hex = 0xcfa878, frame = 0xeadcc0, border = 0.3, depth = 0.16, mat = 'stone', cusps = 3 } = {}) {
    const hw = w / 2, spring = v + h * 0.62, top = v + h, N = 16, curve = (k, o) => { const s = k < 0.5 ? 1 : -1, t = k < 0.5 ? k * 2 : 2 - k * 2, a = t * Math.PI * 0.5; return [u + s * (hw + o) * Math.pow(Math.cos(a), 0.8) * (1 - 0.05 * Math.abs(Math.sin(t * Math.PI * cusps))), spring + (top - spring + o) * (0.86 * Math.sin(a) + 0.14 * t * t)]; };
    for (const [d, s] of [[0, 1], [-thick, -1]]) { const q = (pts, c, k) => this.quad(mat, (s > 0 ? pts : pts.reverse()).map((p) => [p[0], p[1], d + s * (p[2] ?? 0)]), c, k);
      for (let i = 0; i < N; i++) { const a = curve(i / N, 0), b = curve((i + 1) / N, 0), A = curve(i / N, border), B = curve((i + 1) / N, border); q([a, [a[0], top], [b[0], top], b], hex); q([[...a, depth], [...A, depth], [...B, depth], [...b, depth]], frame); q([[...b, 0], [...a, 0], [...a, depth], [...b, depth]], frame, 0.6); q([[...A, 0], [...B, 0], [...B, depth], [...A, depth]], frame, 0.85); }
      for (const e of [-1, 1]) { const x = u + e * hw, X = u + e * (hw + border), l = Math.min(x, X), r = Math.max(x, X); q([[l, v, depth], [r, v, depth], [r, spring, depth], [l, spring, depth]], frame); q(e > 0 ? [[r, v, depth], [r, v, 0], [r, spring, 0], [r, spring, depth]] : [[l, v, 0], [l, v, depth], [l, spring, depth], [l, spring, 0]], frame, 0.8); } }
    const run = [[u + hw, v], ...Array.from({ length: N + 1 }, (_, i) => curve(i / N, 0)), [u - hw, v]]; for (let i = 0; i < run.length - 1; i++) this.quad(mat, [[...run[i], -thick - depth], [...run[i], depth], [...run[i + 1], depth], [...run[i + 1], -thick - depth]], hex, 0.7);
  }
}
