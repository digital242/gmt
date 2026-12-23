// Static collision: axis-aligned boxes in a hashed grid plus the terrain height field.
import { groundHeight } from './layout.js';
const G = 8;

export class CollisionWorld {
  constructor() { this.cells = new Map(); this.owners = new Map(); }

  /** boxes: [{x0,x1,y0,y1,z0,z1, soft?}] - soft boxes never block the camera. */
  add(owner, boxes) {
    this.remove(owner);
    const keys = new Set();
    for (const b of boxes) for (let i = Math.floor(b.x0 / G); i <= Math.floor(b.x1 / G); i++) for (let j = Math.floor(b.z0 / G); j <= Math.floor(b.z1 / G); j++) {
      const k = i * 65536 + j;
      let c = this.cells.get(k);
      if (!c) this.cells.set(k, (c = []));
      c.push(b); keys.add(k);
    }
    this.owners.set(owner, { boxes: new Set(boxes), keys });
  }

  remove(owner) {
    const o = this.owners.get(owner);
    if (!o) return;
    for (const k of o.keys) {
      const left = this.cells.get(k).filter((b) => !o.boxes.has(b));
      if (left.length) this.cells.set(k, left); else this.cells.delete(k);
    }
    this.owners.delete(owner);
  }

  query(x0, x1, z0, z1, out = []) {
    out.length = 0;
    for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) {
      const c = this.cells.get(i * 65536 + j);
      if (c) for (const b of c) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && !out.includes(b)) out.push(b);
    }
    return out;
  }

  /** Highest surface under a foot circle that is no higher than `maxY`. */
  floor(x, z, r, maxY) {
    let y = groundHeight(x, z);
    for (const b of this.query(x - r, x + r, z - r, z + r, tmpA)) if (b.y1 <= maxY && b.y1 > y && circleHits(b, x, z, r)) y = b.y1;
    return y;
  }

  /** Lowest underside above `y`. */
  ceiling(x, z, r, y) {
    let c = Infinity;
    for (const b of this.query(x - r, x + r, z - r, z + r, tmpA)) if (b.y0 >= y && b.y0 < c && circleHits(b, x, z, r)) c = b.y0;
    return c;
  }

  /** Push a vertical cylinder out of every box between `lo` and `hi`. Mutates p; returns true on contact. */
  resolve(p, r, lo, hi, hit) {
    let any = false;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const b of this.query(p.x - r, p.x + r, p.z - r, p.z + r, tmpB)) {
        if (b.y1 <= lo || b.y0 >= hi) continue;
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
      for (const [o, d, lo, hi] of [[ox, dx, b.x0 - pad, b.x1 + pad], [oy, dy, b.y0 - pad, b.y1 + pad], [oz, dz, b.z0 - pad, b.z1 + pad]]) {
        if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let a = (lo - o) / d, c = (hi - o) / d;
        if (a > c) [a, c] = [c, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, c);
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 > 0 && t0 < best) best = t0;
    }
    for (let t = 0.3; t < best; t += 0.3) if (oy + dy * t < groundHeight(ox + dx * t, oz + dz * t) + pad) return Math.max(0.1, t - 0.3);
    return best;
  }
}
const tmpA = [], tmpB = [];
const circleHits = (b, x, z, r) => { const dx = x - Math.max(b.x0, Math.min(x, b.x1)), dz = z - Math.max(b.z0, Math.min(z, b.z1)); return dx * dx + dz * dz < r * r; };
