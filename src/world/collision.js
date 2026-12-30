// Static collision: boxes in a hashed grid plus the terrain height field. A box may be turned: it then carries its own frame in
// `o` { x, z, s, c, x0, x1, z0, z1 }, and its ordinary bounds are only the square it fits into.
import { groundHeight, rockAbove } from './layout.js';
const G = 8;

export class CollisionWorld {
  constructor() { this.cells = new Map(); this.holds = new Map(); this.owners = new Map(); }

  /** boxes: [{x0,x1,y0,y1,z0,z1, soft?, sheer?, grip?, wheels?}]. Soft boxes never block the camera, sheer ones cannot be climbed,
   *  and grips are not solid at all: they are sills and ledges a hand can hold. Wheels: stops only a vehicle; foot: only somebody walking. */
  add(owner, boxes) {
    this.remove(owner);
    const keys = new Set();
    for (const b of boxes) for (let i = Math.floor(b.x0 / G); i <= Math.floor(b.x1 / G); i++) for (let j = Math.floor(b.z0 / G); j <= Math.floor(b.z1 / G); j++) {
      const k = i * 65536 + j;
      const map = b.grip ? this.holds : this.cells; let c = map.get(k);
      if (!c) map.set(k, (c = []));
      c.push(b); keys.add(k);
    }
    this.owners.set(owner, { boxes: new Set(boxes), keys });
  }

  remove(owner) {
    const o = this.owners.get(owner);
    if (!o) return;
    for (const k of o.keys) for (const map of [this.cells, this.holds]) {
      const left = (map.get(k) ?? []).filter((b) => !o.boxes.has(b));
      if (left.length) map.set(k, left); else map.delete(k);
    }
    this.owners.delete(owner);
  }

  /** One box and no more. */
  drop(b) { for (let i = Math.floor(b.x0 / G); i <= Math.floor(b.x1 / G); i++) for (let j = Math.floor(b.z0 / G); j <= Math.floor(b.z1 / G); j++) { const c = this.cells.get(i * 65536 + j), k = c?.indexOf(b) ?? -1; if (k >= 0) c.splice(k, 1); } }

  query(x0, x1, z0, z1, out = [], map = this.cells) {
    out.length = 0;
    for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) {
      const c = map.get(i * 65536 + j);
      if (c) for (const b of c) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && !out.includes(b)) out.push(b);
    }
    return out;
  }

  /** Highest surface under a foot circle that is no higher than `maxY`. */
  floor(x, z, r, maxY) {
    let y = groundHeight(x, z, maxY);
    for (const b of this.query(x - r, x + r, z - r, z + r, tmpA)) if (b.y1 <= maxY && b.y1 > y && circleHits(b, x, z, r)) y = b.y1;
    return y;
  }

  /** Lowest underside above `y`. */
  ceiling(x, z, r, y) {
    let c = rockAbove(x, z, y);
    for (const b of this.query(x - r, x + r, z - r, z + r, tmpA)) if (b.y0 >= y && b.y0 < c && circleHits(b, x, z, r)) c = b.y0;
    return c;
  }

  /** True when anything solid stands inside a vertical cylinder. */
  blocked(x, z, r, lo, hi) { return this.query(x - r, x + r, z - r, z + r, tmpC).some((b) => b.y1 > lo && b.y0 < hi && circleHits(b, x, z, r)); }

  /** The nearest edge a pair of hands could take, facing (dx, dz), with its top between lo and hi.
   *  Returns where the body hangs, which way the wall faces, and where it would stand after pulling up. */
  ledge(x, z, dx, dz, lo, hi, reach = 0.8, side = 0.35) {
    const R = reach + 0.1, W = Math.max(R, side + 0.2); let best = null, cost = Infinity;
    for (const map of [this.cells, this.holds]) for (const b of this.query(x - W, x + W, z - W, z + W, tmpD, map)) {
      if (b.sheer || b.wheels || b.y1 < lo || b.y1 > hi) continue; const o = b.o; if (o) { const got = this.#edge(b, o, x, z, dx, dz, lo, reach, side); if (got && got.c < cost) { cost = got.c; best = got; } continue; }
      for (const [nx, nz] of FACES) {
        if (-(dx * nx + dz * nz) < 0.55) continue;
        const face = nx ? (nx < 0 ? b.x0 : b.x1) : nz < 0 ? b.z0 : b.z1, gap = ((nx ? x : z) - face) * (nx || nz); if (gap < -0.12 || gap > reach) continue;
        const a0 = nx ? b.z0 : b.x0, a1 = nx ? b.z1 : b.x1, at = nx ? z : x; if (a1 - a0 < 0.5 || at < a0 - side || at > a1 + side) continue;
        const u = Math.max(a0 + 0.25, Math.min(a1 - 0.25, at)), out = (d) => (nx ? [face + nx * d, u] : [u, face + nz * d]), y = b.y1;
        const [px, pz] = out(-0.12); if (!b.grip && this.blocked(px, pz, 0.08, y + 0.04, y + 0.4)) continue;                 // another wall stands on it: no room for hands
        const [hx, hz] = out(0.34); if (this.blocked(hx, hz, 0.2, y - 1.4, y - 0.3)) continue;
        const [tx, tz] = out(-0.42), ty = this.floor(tx, tz, 0.18, y + 0.05), stand = !b.grip && ty > y - 1.4 && !this.blocked(tx, tz, 0.26, ty + 0.3, Math.max(ty, y) + 1.12), c = y - lo + Math.abs(at - u) * 1.5 + gap * 0.4 - (stand ? 0.3 : 0);
        if (c < cost) { cost = c; best = { x: hx, z: hz, y, nx, nz, tx, tz, ty, stand, a0: a0 + 0.25, a1: a1 - 0.25, grip: !!b.grip }; }
      }
    }
    return best;
  }

  /** The same for a box that stands askew. */
  #edge(b, o, X, Z, DX, DZ, lo, reach, side) {
    const x = (X - o.x) * o.c - (Z - o.z) * o.s, z = (X - o.x) * o.s + (Z - o.z) * o.c, dx = DX * o.c - DZ * o.s, dz = DX * o.s + DZ * o.c, w = (a, c) => [o.x + a * o.c + c * o.s, o.z - a * o.s + c * o.c]; let best = null;
    for (const [nx, nz] of FACES) {
      if (-(dx * nx + dz * nz) < 0.55) continue; const face = nx ? (nx < 0 ? o.x0 : o.x1) : nz < 0 ? o.z0 : o.z1, gap = ((nx ? x : z) - face) * (nx || nz); if (gap < -0.12 || gap > reach) continue; const a0 = nx ? o.z0 : o.x0, a1 = nx ? o.z1 : o.x1, at = nx ? z : x; if (a1 - a0 < 0.5 || at < a0 - side || at > a1 + side) continue;
      const u = Math.max(a0 + 0.25, Math.min(a1 - 0.25, at)), out = (d) => (nx ? w(face + nx * d, u) : w(u, face + nz * d)), y = b.y1, [px, pz] = out(-0.12); if (!b.grip && this.blocked(px, pz, 0.08, y + 0.04, y + 0.4)) continue; const [hx, hz] = out(0.34); if (this.blocked(hx, hz, 0.2, y - 1.4, y - 0.3)) continue;
      const [tx, tz] = out(-0.42), ty = this.floor(tx, tz, 0.18, y + 0.05), stand = !b.grip && ty > y - 1.4 && !this.blocked(tx, tz, 0.26, ty + 0.3, Math.max(ty, y) + 1.12), c = y - lo + Math.abs(at - u) * 1.5 + gap * 0.4 - (stand ? 0.3 : 0), n = [nx * o.c + nz * o.s, -nx * o.s + nz * o.c];
      if (!best || c < best.c) best = { c, x: hx, z: hz, y, nx: n[0], nz: n[1], tx, tz, ty, stand, a0: u, a1: u, grip: !!b.grip, askew: true };
    } return best;
  }

  /** Push a vertical cylinder out of every box between `lo` and `hi`. Mutates p; returns true on contact. */
  resolve(p, r, lo, hi, hit, wheels = false) {
    let any = false; if (wheels) for (const b of this.query(p.x - r, p.x + r, p.z - r, p.z + r, tmpD, this.holds)) if (b.wheels && b.y1 > lo && b.y0 < hi && circleHits(b, p.x, p.z, r)) { p.z = p.z > (b.z0 + b.z1) / 2 ? b.z1 + r : b.z0 - r; any = true; }
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const b of this.query(p.x - r, p.x + r, p.z - r, p.z + r, tmpB)) {
        if (b.y1 <= lo || b.y0 >= hi || (wheels && b.foot)) continue; if (b.o) { if (askew(b.o, p, r)) { moved = any = true; hit?.(push.x, push.z, b); } continue; }
        const nx = Math.max(b.x0, Math.min(p.x, b.x1)), nz = Math.max(b.z0, Math.min(p.z, b.z1));
        let dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
        if (d >= r - 1e-6) continue;
        if (d > 1e-6) { dx /= d; dz /= d; p.x = nx + dx * r; p.z = nz + dz * r; }
        else { // centre is inside: leave by the nearest face
          const e = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = e.indexOf(Math.min(...e));
          dx = m === 0 ? -1 : m === 1 ? 1 : 0; dz = m === 2 ? -1 : m === 3 ? 1 : 0;
          if (m === 0) p.x = b.x0 - r; else if (m === 1) p.x = b.x1 + r; else if (m === 2) p.z = b.z0 - r; else p.z = b.z1 + r;
        }
        moved = any = true;
        hit?.(dx, dz, b);
      }
      if (!moved) break;
    }
    return any;
  }

  /** Distance along a ray to the first solid thing (used by the camera). */
  ray(ox, oy, oz, dx, dy, dz, max, pad = 0.18) {
    let best = max;
    const ex = ox + dx * max, ez = oz + dz * max;
    for (const b of this.query(Math.min(ox, ex) - pad, Math.max(ox, ex) + pad, Math.min(oz, ez) - pad, Math.max(oz, ez) + pad, tmpA)) {
      if (b.soft) continue;
      let t0 = 0, t1 = best, ok = true;
      const f = b.o, q = f ?? b, X = f ? (ox - f.x) * f.c - (oz - f.z) * f.s : ox, Z = f ? (ox - f.x) * f.s + (oz - f.z) * f.c : oz, U = f ? dx * f.c - dz * f.s : dx, V = f ? dx * f.s + dz * f.c : dz;
      for (const [o, d, lo, hi] of [[X, U, q.x0 - pad, q.x1 + pad], [oy, dy, b.y0 - pad, b.y1 + pad], [Z, V, q.z0 - pad, q.z1 + pad]]) {
        if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let a = (lo - o) / d, c = (hi - o) / d;
        if (a > c) [a, c] = [c, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, c);
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 > 0 && t0 < best) best = t0;
    }
    for (let t = 0.3; t < best; t += 0.3) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; if (y < groundHeight(x, z, y) + pad || y > rockAbove(x, z, y) - pad) return Math.max(0.1, t - 0.3); }
    return best;
  }
}
const tmpA = [], tmpB = [], tmpC = [], tmpD = [], FACES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const circleHits = (b, x, z, r) => { const o = b.o; if (o) { const X = (x - o.x) * o.c - (z - o.z) * o.s, Z = (x - o.x) * o.s + (z - o.z) * o.c, dx = X - Math.max(o.x0, Math.min(X, o.x1)), dz = Z - Math.max(o.z0, Math.min(Z, o.z1)); return dx * dx + dz * dz < r * r; } const dx = x - Math.max(b.x0, Math.min(x, b.x1)), dz = z - Math.max(b.z0, Math.min(z, b.z1)); return dx * dx + dz * dz < r * r; };
/** Out of a turned box, by the shortest way. */
const push = { x: 0, z: 0 };
function askew(o, p, r) {
  const x = (p.x - o.x) * o.c - (p.z - o.z) * o.s, z = (p.x - o.x) * o.s + (p.z - o.z) * o.c, nx = Math.max(o.x0, Math.min(x, o.x1)), nz = Math.max(o.z0, Math.min(z, o.z1)); let dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz), X, Z; if (d >= r - 1e-6) return false;
  if (d > 1e-6) { dx /= d; dz /= d; X = nx + dx * r; Z = nz + dz * r; } else { const e = [x - o.x0, o.x1 - x, z - o.z0, o.z1 - z], m = e.indexOf(Math.min(...e)); dx = m === 0 ? -1 : m === 1 ? 1 : 0; dz = m === 2 ? -1 : m === 3 ? 1 : 0; X = m === 0 ? o.x0 - r : m === 1 ? o.x1 + r : x; Z = m === 2 ? o.z0 - r : m === 3 ? o.z1 + r : z; }
  p.x = o.x + X * o.c + Z * o.s; p.z = o.z - X * o.s + Z * o.c; push.x = dx * o.c + dz * o.s; push.z = -dx * o.s + dz * o.c; return true;
}
/** Take a box drawn in a frame of its own and stand it in the world: f { x, y, z, yaw }. */
export function turnBox(b, f) {
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), P = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map(([x, z]) => [f.x + x * c + z * s, f.z - x * s + z * c]), X = P.map((q) => q[0]), Z = P.map((q) => q[1]);
  return { ...b, y0: b.y0 + f.y, y1: b.y1 + f.y, o: { x: f.x, z: f.z, s, c, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) };
}
