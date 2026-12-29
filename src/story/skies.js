// The sky as something one does: what he has flown, whether he owns a parachute, and the round flight, on which somebody else is at the
// stick. Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { under } from '../world/airspace.js';

export const FARE = 500, PACK = 300;
/** Round the whole country and back: [x, z, metres a second, height (left out: on the ground)]. */
const ROUTE = [[3340, -2450, 5], [3200, -2450, 13], [2960, -2450, 13], [2912, -2444, 6], [2899, -2426, 5], [2914, -2407, 6], [2960, -2406, 20], [3060, -2406, 42], [3190, -2406, 62], [3320, -2406, 74, 16], [3650, -2430, 86, 90], [4100, -2400, 92, 150], [4480, -2000, 94, 190], [4600, -1350, 94, 200], [4350, -650, 94, 190], [3800, -60, 90, 170], [3150, 160, 90, 170], [2640, 230, 88, 185], [2100, 330, 92, 190], [1300, 420, 95, 190], [450, 330, 92, 185], [-60, 130, 88, 180], [-330, -420, 92, 200], [-60, -1050, 94, 230], [420, -1650, 94, 240], [1050, -2180, 92, 210], [1750, -2390, 84, 130], [2350, -2406, 74, 96], [2700, -2406, 68, 56], [2870, -2406, 64, 23], [3040, -2406, 58, 2], [3075, -2406, 54], [3180, -2406, 34], [3390, -2406, 13], [3478, -2410, 7], [3496, -2430, 6], [3478, -2449, 7]];
export class Tour {
  /** stand: { x, z } of the place it starts from and comes back to; without one it goes round for ever. */
  constructor(stand = null, at = 0) {
    this.stand = stand; const L = ROUTE.map(([x, z, v, y]) => ({ x, z, v, y: y === undefined ? null : Math.max(y, under(x, z).y + Math.min(y, 110)) })), S = stand ? [{ x: stand.x, z: stand.z + 62, v: 3, y: null }, ...L, { x: stand.x + 34, z: -2450, v: 7, y: null }, { x: stand.x + 4, z: -2462, v: 5, y: null }, { x: stand.x, z: -2492, v: 5, y: null }, { x: stand.x, z: stand.z, v: 2.2, y: null }] : [...L, L[0]];
    const N = S.length, P = (i) => (stand ? S[clamp(i, 0, N - 1)] : S[((i % (N - 1)) + N - 1) % (N - 1)]), out = []; let s = 0; for (let i = 0; i < N - 1; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), far = Math.hypot(c.x - b.x, c.z - b.z), n = Math.max(4, Math.ceil(far / 12)), H = (q) => q.y ?? under(q.x, q.z).y; for (let k = 0; k < n; k++) { const t = k / n, f = (A, B, C, D, e) => { const m0 = (C - A) * 0.5 * e, m1 = (D - B) * 0.5 * e; return (2 * t ** 3 - 3 * t * t + 1) * B + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * C + (t ** 3 - t * t) * m1; }, tight = clamp(far / (Math.max(Math.hypot(b.x - a.x, b.z - a.z), Math.hypot(d.x - c.x, d.z - c.z)) || 1), 0.15, 1), x = f(a.x, b.x, c.x, d.x, tight), z = f(a.z, b.z, c.z, d.z, tight), fly = b.y !== null || c.y !== null, y = fly ? H(b) + (H(c) - H(b)) * (b.y === null ? t * t : c.y === null ? 1 - (1 - t) ** 2 : t * t * (3 - 2 * t)) : null, l = out.at(-1); if (l) s += Math.hypot(x - l.x, z - l.z); out.push({ x, z, y, s, v: b.v + (c.v - b.v) * t }); } } const e = P(N - 1), l = out.at(-1); s += Math.hypot(e.x - l.x, e.z - l.z); out.push({ ...e, s }); this.path = out; this.len = s; this.s = at * s; this.i = 0; this.t = 0; this.back = stand ? 62 : 0; this.wait = stand ? 3 : 0; this.done = false; this.v = 0;
  }
  at(s) { const P = this.path; if (s < P[this.i].s) this.i = 0; while (this.i < P.length - 2 && P[this.i + 1].s < s) this.i++; const a = P[this.i], b = P[this.i + 1], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), g = (x, z) => under(x, z).y, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, ya = a.y ?? g(a.x, a.z), yb = b.y ?? g(b.x, b.z); return { x, z, y: a.y === null && b.y === null ? g(x, z) : ya + (yb - ya) * t, v: a.v + (b.v - a.v) * t, air: a.y !== null && b.y !== null }; }
  /** v: the craft it carries. hold: something is in the way. */
  update(dt, v, hold = false) {
    this.t += dt; v.spool += ((this.done ? 0.1 : 0.75) - v.spool) * damp(0.7, dt); if (this.done) return; if (this.wait > 0) { this.wait -= dt; return; }
    if (this.back > 0) { const m = Math.min(this.back, 5 * dt); this.back -= m; v.pos.z += m; const k = clamp((30 - this.back) / 30, 0, 1); v.yaw = wrapAngle(Math.PI + 1.571 * k * k * (3 - 2 * k)); v.v = -5; v.pos.y = under(v.pos.x, v.pos.z).y; if (this.back <= 0) { this.path[0].x = v.pos.x; } return; }
    const q0 = this.at(this.s), want = hold && !q0.air && q0.v < 16 ? 0 : q0.v; this.v += clamp(want - this.v, -9 * dt, 7 * dt); this.s += this.v * dt; if (this.s >= this.len) { if (this.stand) { this.s = this.len; this.done = true; this.v = 0; } else this.s -= this.len; } const p = this.at(this.s), n = this.at(Math.min(this.len, this.s + 9)), m = this.at(Math.max(0, this.s - 9)), dx = n.x - m.x, dz = n.z - m.z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), turn = wrapAngle(yaw - v.yaw) / Math.max(dt, 1e-3);
    v.pos.x = p.x; v.pos.y += (p.y - v.pos.y) * damp(p.air ? 6 : 14, dt); v.pos.z = p.z; if (Math.abs(v.pos.y - p.y) > 30) v.pos.y = p.y; v.yaw = wrapAngle(v.yaw + wrapAngle(yaw - v.yaw) * damp(4, dt)); v.airborne = p.air; v.height = p.y - under(p.x, p.z).y; v.nose += (clamp(Math.atan2(n.y - m.y, l), -0.3, 0.3) * 0.9 + (p.air && v.height < 40 ? 0.05 : 0) - v.nose) * damp(1.6, dt); v.bank += ((p.air ? clamp(-turn * this.v * 0.1, -0.5, 0.5) : 0) - v.bank) * damp(0.9, dt); v.v = this.v; v.vel.x = Math.sin(v.yaw) * this.v; v.vel.z = Math.cos(v.yaw) * this.v; v.power = v.gas = p.air ? 0.7 : 0.4; v.spin += (this.v * dt) / 0.35;
  }
}
export class Skies {
  constructor() { this.pack = false; this.flown = []; this.jumps = 0; this.tours = 0; this.landed = 0; }
  buy(pay) { if (this.pack || !pay(PACK)) return false; this.pack = true; return true; }
  fly(kind) { if (this.flown.includes(kind)) return false; this.flown.push(kind); return true; }
  save() { return { pack: this.pack, flown: [...this.flown], jumps: this.jumps, tours: this.tours, landed: this.landed }; }
  load(q) { this.pack = !!q?.pack; this.flown = Array.isArray(q?.flown) ? q.flown.filter((k) => typeof k === 'string') : []; for (const k of ['jumps', 'tours', 'landed']) this[k] = Math.max(0, Math.floor(+q?.[k] || 0)); }
}
