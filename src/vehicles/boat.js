// A small launch with an engine that somebody has loved. It handles like the cars do, except that water lets go of you more
// slowly and there is no such thing as a brake. Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { WATER } from '../world/deep-plan.js';
import { BOUNDS, SEA, ashore, deck, shore } from '../world/atlas.js';
import { waterAt } from '../world/layout.js';
import { SPEC, Vehicle } from './vehicle.js';

SPEC.boat = { name: 'Machhli', wheels: 4, boat: true, discs: [[1.7, 0.62], [0.6, 0.86], [-0.6, 0.88], [-1.8, 0.8]], low: -0.18, high: 1.5, base: 2.6, track: 1, accel: 4.6, brake: 3.4, top: 12.5, reverse: 3.2, steer: 0.5, grip: 1.5, slide: 0.8, exit: [1.8, 3.3], reach: [3.7, 3], boxes: [[1.6, 0.6, 0.34], [0.5, 0.8, 0.3], [-0.6, 0.8, 0.3], [-1.7, 0.8, 0.34]] };
SPEC.makara = { name: 'Makara', wheels: 4, boat: true, sea: true, far: 700, heavy: 0.3, discs: [[20.5, 1.7], [15, 3.3], [8, 4.3], [0, 4.7], [-8, 4.7], [-15, 4.4], [-20.5, 3.9]], low: -0.9, high: 5, base: 30, track: 8, accel: 5.4, brake: 3.4, top: 21, reverse: 5, steer: 0.5, helm: 0.36, grip: 0.9, slide: 0.8, exit: [6.4, 24], reach: [27, 12.5], boxes: [[20.5, 1.6, 5.2], [15, 3.1, 4.6], [8, 4, 5], [0, 4.4, 7], [-8, 4.4, 7], [-15, 4.2, 4.6], [-20.5, 3.6, 2]] };
export class Launch extends Vehicle {
  get level() { return this.spec.sea ? SEA : WATER; }
  settle() { this.pos.y = this.level; this.pitch = this.roll = 0; this.vy = 0; this.bob = this.bob ?? this.pos.x % 6; this.block(true); }
  near(p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = Math.abs(dx * s + dz * c), l = Math.abs(dx * c - dz * s), [ra, rl] = this.spec.reach, up = p.y - this.pos.y; return a < ra && l < rl && up > -1.7 && up < 2.3 ? Math.max(a / ra, l / rl) : Infinity; }
  /** Dry stone within a stride if there is any, the nearest first; otherwise over the side. */
  exit(taken) {
    let best = null, cost = Infinity; for (const [a, l] of [[0, 1.7], [0, -1.7], [1.4, 1.7], [1.4, -1.7], [-1.4, 1.7], [-1.4, -1.7], [3.2, 0], [-3.2, 0], [0, 2.5], [0, -2.5], [2, 2.3], [2, -2.3], [-2, 2.3], [-2, -2.3], [3.8, 0]]) { const q = this.at(a, l), y = this.col.floor(q.x, q.z, 0.2, this.pos.y + 2.2), up = y - this.pos.y; if (up < -0.5 || (taken && Math.hypot(taken.x - q.x, taken.z - q.z) < 0.95) || this.col.blocked(q.x, q.z, 0.3, y + 0.45, y + 1.7)) continue; const c = Math.hypot(a, l) + Math.abs(up) * 0.6; if (c < cost) { cost = c; best = { ...q, y }; } } if (best) return best;
    for (const l of [1.6, -1.6]) { const q = this.at(-0.4, l), y = this.pos.y - 1.42; if (waterAt(q.x, q.z, y) > -Infinity && !this.col.blocked(q.x, q.z, 0.3, y + 0.3, y + 1.6)) return { ...q, y, wet: true }; } return null;
  }
  update(dt, drive) {
    const S = this.spec, f = this.dir, l = { x: f.z, z: -f.x }; let v = this.vel.x * f.x + this.vel.z * f.z, side = this.vel.x * l.x + this.vel.z * l.z; const v0 = v, g = drive.hand ? 0 : drive.gas; this.gas = Math.max(0, g); this.hit = 0; this.air = 0;
    if (g > 0.02) v += S.accel * g * Math.max(0, 1 - (v / S.top) ** 2) * dt * (v < 0 ? 1.8 : 1); else if (g < -0.02) v = v > 0.3 ? v + S.brake * g * dt : Math.max(-S.reverse, v + S.accel * 0.5 * g * dt); v -= v * (0.16 + Math.abs(v) * 0.012 + (drive.hand ? 1.1 : 0)) * dt; side *= 1 - damp(S.grip, dt); if (drive.limit !== undefined && v > drive.limit) v = Math.max(drive.limit, v - 9 * dt);
    const want = drive.steer * S.steer; this.steer += (want - this.steer) * damp(3.6, dt); const bite = clamp(Math.abs(v) / 3, 0, 1) * Math.sign(v || 1); this.turn += (-this.steer * bite * 2.1 * (S.helm ?? 1) / (1 + (Math.abs(v) / 13) ** 2) - (Math.abs(v) < 1.2 && Math.abs(g) > 0.3 ? this.steer * 0.8 : 0) - this.turn) * damp(3, dt);
    this.vel.x = f.x * v + l.x * side; this.vel.z = f.z * v + l.z * side; this.yaw = wrapAngle(this.yaw + this.turn * dt); const n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.16)); for (let i = 0; i < n; i++) { this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n; this.#bump(); this.sound?.(); }
    this.v = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw); this.rock(dt); const a = clamp((this.v - v0) / dt, -9, 9); this.dive += ((-a * 0.004 - clamp(this.v / S.top, 0, 1) * 0.055) * (S.heavy ?? 1) - this.dive * 1) * damp(3, dt); this.lean += (clamp(this.v * this.turn * 0.016, -0.2, 0.2) - this.lean) * damp(3, dt); this.spin += this.v * dt;
  }
  /** It is never quite still. */
  rock(dt) { this.bob += dt; this.pos.y = this.level + Math.sin(this.bob * 1.3) * 0.035; this.roll = Math.sin(this.bob * 0.9) * 0.02; this.pitch = Math.sin(this.bob * 1.13 + 1) * 0.012; }
  #bump() {
    const S = this.spec, lo = this.level + S.low, hi = this.level + S.high; for (const [a, r] of S.discs) { const c = this.at(a), q = { ...c }; if (!this.col.resolve(q, r, lo, hi)) continue; const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); if (d < 1e-5) continue; const s = Math.sin(this.yaw), k = Math.cos(this.yaw); this.pos.x += dx; this.pos.z += dz; this.yaw = wrapAngle(this.yaw + clamp(((dx * k - dz * s) * a) / (a * a + 1.4), -0.05, 0.05)); const nx = dx / d, nz = dz / d, into = this.vel.x * nx + this.vel.z * nz; if (into < 0) { this.vel.x -= nx * into * 1.3; this.vel.z -= nz * into * 1.3; this.hit = Math.max(this.hit, -into); } }
  }
}
/** A ship of the open sea. She will not run aground, nor try a bridge that is lower than her mast, and where the chart ends the current turns her. */
export class Yacht extends Launch {
  sound() {
    const push = (x, z, m, nx, nz) => { this.pos.x += nx * m; this.pos.z += nz * m; const into = this.vel.x * nx + this.vel.z * nz; if (into < 0) { this.vel.x -= nx * into * 1.05; this.vel.z -= nz * into * 1.05; if (into < -4) this.hit = Math.max(this.hit, -into * 0.3); } };
    for (const a of [21, 8, -8, -21]) { const c = this.at(a), d = shore(c.x, c.z) + 13; if (d > 0) { const n = ashore(c.x, c.z); push(c.x, c.z, Math.min(0.3, d), -n.x, -n.z); } if (deck(c.x, c.z) > -1e8) { const k = Math.sign(a), f = this.dir; push(c.x, c.z, 0.3, -f.x * k, -f.z * k); } }
    const M = 70, p = this.pos; if (p.x < BOUNDS.x0 + M) push(0, 0, 0.1, 1, 0); if (p.x > BOUNDS.x1 - M) push(0, 0, 0.1, -1, 0); if (p.z < BOUNDS.z0 + M) push(0, 0, 0.1, 0, 1); if (p.z > BOUNDS.z1 - M) push(0, 0, 0.1, 0, -1);
  }
  /** A jetty if there is one alongside; otherwise a swim. */
  exit(taken) {
    let best = null, cost = Infinity; for (let a = -22; a <= 22; a += 2) for (const l of [5.7, 6.6, 7.6, -5.7, -6.6, -7.6]) { const q = this.at(a, l), y = this.col.floor(q.x, q.z, 0.2, this.pos.y + 3); if (y < this.pos.y + 0.7 || y < shore(q.x, q.z) * 0 - 1 || (taken && Math.hypot(taken.x - q.x, taken.z - q.z) < 0.95) || this.col.blocked(q.x, q.z, 0.3, y + 0.45, y + 1.7)) continue; const c = Math.abs(a) + Math.abs(l); if (c < cost) { cost = c; best = { ...q, y }; } } if (best) return best;
    for (const [a, l] of [[-4, 6.4], [-4, -6.4], [8, 6.4], [8, -6.4], [-25.5, 0]]) { const q = this.at(a, l), y = this.pos.y - 1.42; if (waterAt(q.x, q.z, y) > -Infinity && !this.col.blocked(q.x, q.z, 0.3, y + 0.3, y + 1.6)) return { ...q, y, wet: true }; } return null;
  }
}
