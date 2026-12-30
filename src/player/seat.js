// Something to sit on: a bench, a cot, a step, a low wall. Anything flat at the right height will do, if there is room to stand in front of it and
// nothing over it. Pure logic: no rendering, no DOM.
import { wrapAngle } from '../core/math.js';

const LOW = 0.3, HIGH = 0.74, INSET = 0.2, FOOT = 0.3, near = [];
/** p: where his feet are. Returns { x, z, yaw: where he stands with his back to it; high: how high the seat is; back: how far behind him }. */
export function findSeat(col, p, yaw, reach = 0.95) {
  let best = null, cost = 9; for (const b of [...col.query(p.x - reach, p.x + reach, p.z - reach, p.z + reach, near)]) {
    const h = b.y1 - p.y; if (h < LOW || h > HIGH || b.y0 > p.y + 0.62 || b.loose || b.brittle || b.wheels || b.grip) continue; const o = b.o, f = o ?? b, s = o ? o.s : 0, c = o ? o.c : 1, ox = o ? o.x : 0, oz = o ? o.z : 0, X = (p.x - ox) * c - (p.z - oz) * s, Z = (p.x - ox) * s + (p.z - oz) * c;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const deep = nx ? f.x1 - f.x0 : f.z1 - f.z0, wide = nx ? f.z1 - f.z0 : f.x1 - f.x0; if (deep < 0.28 || wide < 0.4) continue; const edge = nx ? (nx > 0 ? f.x1 : f.x0) : nz > 0 ? f.z1 : f.z0, gap = nx ? (X - edge) * nx : (Z - edge) * nz; if (gap < -0.1 || gap > reach) continue; const lo = (nx ? f.z0 : f.x0) + 0.2, hi = (nx ? f.z1 : f.x1) - 0.2, at = nx ? Z : X, u = Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), at)); if (Math.abs(at - u) > 0.7) continue;
      const w = (d) => { const a = nx ? edge + nx * d : u, e = nx ? u : edge + nz * d; return { x: ox + a * c + e * s, z: oz - a * s + e * c }; }, stand = w(FOOT), seat = w(-Math.min(INSET, deep / 2)), n = Math.atan2(nx * c + nz * s, -nx * s + nz * c); if (col.blocked(seat.x, seat.z, 0.16, b.y1 + 0.06, b.y1 + 0.95) || col.blocked(stand.x, stand.z, 0.2, p.y + 0.12, p.y + 1.6) || Math.abs(col.floor(stand.x, stand.z, 0.12, p.y + 0.25) - p.y) > 0.12) continue;
      const k = gap + Math.abs(at - u) + Math.min(Math.abs(wrapAngle(yaw - n)), Math.abs(wrapAngle(yaw - n + Math.PI))) * 0.15; if (k < cost) { cost = k; best = { x: stand.x, z: stand.z, yaw: Math.atan2(Math.sin(n), Math.cos(n)), high: h, back: FOOT + Math.min(INSET, deep / 2), y: p.y }; }
    }
  } return best;
}
/** Sitting down and getting up again. t: -0.5..0 he turns round, 0..1 he goes down, 1 he sits. */
export class Perch {
  constructor(q, from) { this.q = q; this.from = { ...from }; this.t = -0.5; this.up = false; this.sat = 0; }
  /** Returns false when he stands on his own feet again. */
  update(dt, wants) { if (wants && this.t > 0.2) this.up = true; if (this.up) { this.t -= dt / 0.85; return this.t > 0; } this.t = this.t < 0 ? Math.min(0, this.t + dt) || 0 : Math.min(1, this.t + dt / 1.15); if (this.t >= 1) this.sat += dt; return true; }
  get place() { const k = this.t < 0 && !this.up ? (this.t + 0.5) / 0.5 : 1, e = k * k * (3 - 2 * k), { q, from: f } = this; return { x: f.x + (q.x - f.x) * e, z: f.z + (q.z - f.z) * e, yaw: f.yaw + wrapAngle(q.yaw - f.yaw) * e, moving: this.t < 0 && !this.up }; }
}
