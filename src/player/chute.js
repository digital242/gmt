// Out of the door: a long fall, a cord, and a cloth. Steering is with the body before the canopy opens and with the lines after it.
// Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { BOUNDS } from '../world/atlas.js';
import { inHouse, under } from '../world/airspace.js';

export const TERMINAL = 46, SINK = 4.6, OPENS = 1.1, SAFE = 60;
export class Chute {
  constructor(col) { this.col = col; this.state = 'none'; this.t = 0; this.open = 0; this.yaw = 0; this.vel = { x: 0, y: 0, z: 0 }; this.swing = 0; this.tilt = 0; this.cues = []; this.jumps = 0; }
  get on() { return this.state !== 'none'; }
  jump(p, vel, yaw) { this.state = 'fall'; this.t = 0; this.open = 0; this.yaw = yaw; this.vel = { x: vel.x * 0.8, y: Math.min(0, vel.y ?? 0), z: vel.z * 0.8 }; this.swing = this.tilt = 0; this.jumps++; this.height = p.y - this.ground(p); this.cues.push('jump'); }
  ground(p) { const u = under(p.x, p.z); this.wet = u.wet; return Math.max(u.y, this.col.floor(p.x, p.z, 0.3, p.y + 0.6)); }
  pull() { if (this.state !== 'fall' || this.t < 0.5) return false; this.state = 'glide'; this.t = 0; this.cues.push('open'); return true; }
  /** p: the body, moved in place. wish: { x: right, y: forward }. Returns null in the air, or how he came down: { hard: 0.., wet }. */
  update(dt, p, wish) {
    this.t += dt; const v = this.vel, g = this.ground(p), h = p.y - g; this.height = h; if (this.state === 'fall' && h < SAFE && this.t > 0.5) this.pull(); /* the little box on his back does it for him */
    if (this.state === 'fall') { this.yaw = wrapAngle(this.yaw - wish.x * 1.5 * dt); const f = (0.35 + 0.65 * Math.max(0, wish.y)) * 24, k = damp(0.8, dt); v.x += (Math.sin(this.yaw) * f - v.x) * k; v.z += (Math.cos(this.yaw) * f - v.z) * k; v.y = Math.max(-TERMINAL * (1 + 0.15 * Math.max(0, wish.y)), v.y - 9.8 * dt); this.tilt += (wish.x * 0.35 - this.tilt) * damp(3, dt); }
    else { this.open = Math.min(1, this.open + dt / OPENS); const o = this.open, near = h < 5 && wish.y < 0, sink = near ? 1.9 : SINK * (1 + 0.45 * Math.max(0, wish.y) - 0.25 * Math.max(0, -wish.y)), f = 8.5 + 4 * wish.y; this.yaw = wrapAngle(this.yaw - wish.x * 1.15 * o * dt); const k = damp(0.6 + 1.6 * o, dt); v.x += (Math.sin(this.yaw) * f - v.x) * k; v.z += (Math.cos(this.yaw) * f - v.z) * k; v.y += (-sink - v.y) * damp(0.5 + 4.2 * o, dt); this.tilt += (wish.x * 0.4 - this.tilt) * damp(2, dt); this.swing = Math.sin(this.t * 1.7) * 0.06 * (1 + (1 - o) * 3); }
    const x = p.x + v.x * dt, z = p.z + v.z * dt; if (this.col.blocked(x, z, 0.4, p.y + 0.3, p.y + 1.7) || inHouse(x, p.y + 0.6, z)) { v.x *= -0.3; v.z *= -0.3; } else { p.x = clamp(x, BOUNDS.x0 + 30, BOUNDS.x1 - 30); p.z = clamp(z, BOUNDS.z0 + 30, BOUNDS.z1 - 30); } p.y += v.y * dt;
    const y = this.ground(p); if (p.y > y) return null; p.y = y; const fall = -v.y, wet = this.wet; this.state = 'none'; this.cues.push('land'); return { hard: Math.max(0, fall - 9), wet };
  }
}
