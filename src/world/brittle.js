// Posts and what is like them: lamps, road signs, traffic lights, stalls, a wire fence. A car that comes fast enough shears them off, loses some
// of its speed over it, and they fall the way a stick falls. No rendering, no DOM.
import { circleHits } from './collision.js';
import { groundHeight } from './layout.js';

/** need: how fast (m/s) an ordinary car has to be to break it. cost: how much speed it loses over it. weight: how it sounds. two: a bike can do it as well. */
export const STUFF = {
  lamp: { need: 6.5, cost: 2.8, weight: 1 }, signal: { need: 5.5, cost: 2.2, weight: 0.9 }, mast: { need: 8, cost: 3.4, weight: 1.2 }, post: { need: 2.6, cost: 0.7, weight: 0.45, two: true }, board: { need: 4.2, cost: 1.4, weight: 0.7 },
  stone: { need: 4.5, cost: 1.5, weight: 0.6 }, stall: { need: 3.4, cost: 1.4, weight: 0.7, wood: true, two: true }, cart: { need: 3.4, cost: 1.3, weight: 0.6, wood: true, two: true }, fence: { need: 4.5, cost: 1.1, weight: 0.6 },
};
/** Draw something that can be broken off again. o: { h: how tall, arm: which way it reaches, face: which way it is flat }. */
export function brittle(out, kind, o, draw) {
  const B = [['shell', out.shell], ['detail', out.detail]], was = B.map(([, b]) => new Map([...b.parts].map(([m, p]) => [m, [p.pos.length / 3, p.idx.length]]))), n = out.boxes.length, g = out.signs.length; draw();
  const r = { kind, h: 3, ...o, gone: false, parts: [] }; B.forEach(([name, b], k) => { for (const [m, p] of b.parts) { const [v, i] = was[k].get(m) ?? [0, 0]; if (p.idx.length > i) r.parts.push([name, m, v, p.pos.length / 3, i, p.idx.length]); } }); for (let i = n; i < out.boxes.length; i++) out.boxes[i].brittle = r; for (let i = g; i < out.signs.length; i++) out.signs[i].brittle = r; (out.brittle ??= []).push(r); return r;
}
/** What breaks waits here for whoever shows it: { r, x, y, z, vx, vz, v }. */
export const SNAPS = [];
const tmp = [], all = [];
/** Take it out of the world. vx, vz: what hit it. */
export function snap(col, r, vx, vz) {
  if (r.gone) return null; r.gone = true; const at = r.at ?? { x: 0, z: 0 }; let n = 0, x = 0, z = 0, y = -Infinity; for (const b of col.query(at.x - 7, at.x + 7, at.z - 7, at.z + 7, all).filter((q) => q.brittle === r)) { x += (b.x0 + b.x1) / 2; z += (b.z0 + b.z1) / 2; y = Math.max(y, b.y0); n++; col.drop(b); }
  const s = { r, x: n ? x / n : at.x, z: n ? z / n : at.z, vx, vz, v: Math.hypot(vx, vz) }; s.y = Math.max(groundHeight(s.x, s.z), n ? y : -Infinity); SNAPS.push(s); return s;
}
/** A round piece of something that drives, about to touch: whatever cannot stand it breaks. Returns how much speed that took. */
export function smash(col, x, z, r, lo, hi, vx, vz, mass = 1650, two = false) {
  if (vx * vx + vz * vz < 5) return 0; let loss = 0; for (const b of col.query(x - r, x + r, z - r, z + r, tmp)) {
    const R = b.brittle; if (!R || R.gone || b.y1 <= lo || b.y0 >= hi || !circleHits(b, x, z, r)) continue; const S = STUFF[R.kind]; if (two && !S.two) continue; const cx = Math.max(b.x0, Math.min(x, b.x1)) - x, cz = Math.max(b.z0, Math.min(z, b.z1)) - z, d = Math.hypot(cx, cz), into = d > 0.01 ? (vx * cx + vz * cz) / d : Math.hypot(vx, vz), k = 1650 / mass; if (into < S.need * Math.sqrt(k)) continue;
    R.at = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }; if (snap(col, R, vx, vz)) loss += Math.min(S.cost * k, into * 0.6);
  } return loss;
}
/** The stick itself: a rod in the upright plane it was hit in, thrown at the height of a bumper. */
export class Stick {
  constructor(s) {
    this.s = s; const h = (this.h = s.r.h), f = s.r.face, l = Math.hypot(s.vx, s.vz) || 1; this.dx = s.vx / l; this.dz = s.vz / l; if (s.r.flat && f) { const k = Math.sign(f[0] * this.dx + f[1] * this.dz) || 1; this.dx = f[0] * k; this.dz = f[1] * k; }
    const c = h / 2 - 0.55, I = (this.I = (h * h) / 12 + 0.02), V = Math.min(24, s.v), P = V / (1 + (c * c) / I); this.x = 0; this.y = h / 2; this.vx = P * 0.95; this.vy = 0.6 + V * 0.03; this.a = 0; this.w = -(P * c) / I; if (Math.abs(this.w) < 0.4) this.w = 0.6; this.roll = 0; this.t = 0; this.still = false; this.calm = 0; this.knocks = 0;
    // An arm ends up lying beside it, and a plate flat on the ground.
    const want = s.r.arm ? [s.r.arm, Math.PI / 2] : f && !s.r.flat ? [f, 0] : null; if (want) { const [[x, z], t] = want, a = Math.atan2(x, z) - Math.atan2(this.dx, this.dz); this.turn = [t, t - Math.PI, t + Math.PI, t - 2 * Math.PI].map((q) => q - a).map((q) => Math.atan2(Math.sin(q), Math.cos(q))).sort((p, q) => Math.abs(p) - Math.abs(q))[0]; } else this.turn = 0;
  }
  /** ground(x, z): how high it is there. Returns true while it moves. */
  update(dt, ground) {
    if (this.still) return false; this.t += dt; const n = Math.max(1, Math.ceil(dt * 120)), e = dt / n, H = this.h / 2, { s, I } = this; this.touch = 0;
    for (let i = 0; i < n; i++) {
      this.vy -= 9.81 * e; this.x += this.vx * e; this.y += this.vy * e; this.a += this.w * e; let down = 0; for (const k of [-1, 1]) {
        const ox = k * H * Math.sin(this.a), oy = k * H * Math.cos(this.a), g = ground(s.x + this.dx * (this.x + ox), s.z + this.dz * (this.x + ox)) + 0.07 - s.y, deep = g - (this.y + oy); if (deep < 0) continue; down++; this.y += deep * 0.5; const vy = this.vy - this.w * ox, vx = this.vx + this.w * oy; if (vy < 0) { const j = (-(vy < -1.5 ? 1.22 : 1) * vy) / (1 + (ox * ox) / I); this.vy += j; this.w -= (j * ox) / I; const f = Math.max(-0.55 * j, Math.min(0.55 * j, -vx / (1 + (oy * oy) / I))); this.vx += f; this.w += (f * oy) / I; this.touch = Math.max(this.touch, -vy); }
      } if (down) { this.w *= 1 - 0.6 * e; this.roll += (this.turn - this.roll) * Math.min(1, 3 * e); } if (down === 2) { this.vx *= 1 - 3.5 * e; this.roll += (this.turn - this.roll) * Math.min(1, 9 * e); }
      this.calm = down && Math.abs(this.vx) + Math.abs(this.vy) + Math.abs(this.w) < 0.35 && Math.abs(Math.cos(this.a)) < 0.35 ? this.calm + e : 0;
    } if (this.calm > 0.35 || this.t > 14) this.still = true; return true;
  }
}
