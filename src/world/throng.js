// The crowd below. A hundred people at a time, on the lanes of Rang Bazaar, the quays and the ledges of Jhoola, wherever you
// are. They keep to one side, step round you, stop to argue about a price, and run from a fight. Pure logic, no rendering.
import { clamp, damp, makeRng, wrapAngle } from '../core/math.js';
import { PATHS2, isDeep, voidAt } from './deep-plan.js';

const KINDS = 6, FAR = 66, THICK = { bazaar: 1, jhoola: 0.62, docks: 0.4, 'east cut': 0.4, 'west cut': 0.8, 'north a': 0.3, 'north b': 0.2, 'north c': 0.12, palace: 0.1, 'throat c': 0.5, 'throat b': 0.25, 'throat a': 0.15 };
export class Throng {
  constructor(col, count = 110, seed = 21) { this.col = col; this.count = count; this.rng = makeRng(seed, 5); this.list = []; this.room = null; this.trouble = null; }
  clear() { this.list.length = 0; }
  scare(x, z, r = 14, t = 5) { this.trouble = { x, z, r, t }; }
  #place(p, cam, first) {
    for (let k = 0; k < 14; k++) {
      const i = this.near[Math.floor(this.rng() * this.near.length)]; if (i === undefined) return null; const a = PATHS2[i], j = this.rng.pick(a.links), b = PATHS2[j]; if (j === undefined) continue; const t = this.rng(), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, d = Math.hypot(x - p.x, z - p.z), seen = (x - cam.x) * cam.fx + (z - cam.z) * cam.fz > 0; if (d > FAR - 5 || d < (first ? 4 : seen ? 44 : 11)) continue;
      const lane = this.rng.range(-1.25, 1.25), len = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, chat = this.rng.chance(0.3), q = { kind: Math.floor(this.rng() * KINDS), pos: { x: x - uz * lane, y: 0, z: z + ux * lane }, yaw: Math.atan2(ux, uz) + (chat ? this.rng.range(1, 5) : 0), v: 0, pace: this.rng.range(0.8, 1.5), from: i, to: j, lane, idle: chat ? this.rng.range(8, 40) : 0, call: this.rng.chance(0.12), phase: this.rng(), fear: 0, tone: this.rng.range(0.82, 1.1), dye: Math.floor(this.rng() * 9), tall: this.rng.range(0.95, 1.05), stuck: 0, n: Math.floor(this.rng() * 4) }; q.pos.y = this.col.floor(q.pos.x, q.pos.z, 0.2, Math.max(a.y, b.y) + 2.4); if (Math.abs(q.pos.y - a.y) > 2.5 || this.col.blocked(q.pos.x, q.pos.z, 0.3, q.pos.y + 0.5, q.pos.y + 1.6)) continue; return q;
    } return null;
  }
  /** w: { pos, cam: {x, z, fx, fz}, riding } */
  update(dt, w) {
    const p = w.pos, L = this.list, on = p.y < -14 && isDeep(p.x, p.z + 6); if (!on) { if (L.length) this.clear(); return; } if (this.trouble && (this.trouble.t -= dt) <= 0) this.trouble = null;
    if (!this.at || Math.hypot(this.at.x - p.x, this.at.z - p.z) > 8 || Math.abs(this.at.y - p.y) > 5) { this.at = { ...p }; this.near = []; PATHS2.forEach((n, i) => { if (Math.abs(n.y - p.y) < 21 && n.links.some((k) => { const m = PATHS2[k], l = Math.hypot(m.x - n.x, m.z - n.z) || 1, t = clamp(((p.x - n.x) * (m.x - n.x) + (p.z - n.z) * (m.z - n.z)) / (l * l), 0, 1); return Math.hypot(n.x + (m.x - n.x) * t - p.x, n.z + (m.z - n.z) * t - p.z) < FAR - 8; })) this.near.push(i); }); this.want = Math.round(this.count * (THICK[voidAt(p.x, p.z)?.id] ?? 0.3)); }
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > FAR || Math.abs(q.pos.y - p.y) > 32) { L[i] = L[L.length - 1]; L.pop(); } } const first = L.length < this.want * 0.35; for (let k = 0; k < (first ? 24 : 2) && L.length < this.want; k++) { const q = this.#place(p, w.cam, first); if (q) L.push(q); }
    for (const q of L) this.#one(q, dt, w); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].pos, b = L[j].pos, dx = b.x - a.x, dz = b.z - a.z; if (dx > 0.6 || dx < -0.6 || dz > 0.6 || dz < -0.6 || Math.abs(a.y - b.y) > 1) continue; const d = Math.hypot(dx, dz) || 0.01; if (d < 0.56) { const m = (0.56 - d) * 0.25 / d; a.x -= dx * m; a.z -= dz * m; b.x += dx * m; b.z += dz * m; } }
  }
  #flip(q) { [q.from, q.to] = [q.to, q.from]; q.lane = -q.lane; q.idle = 0; q.stuck = 0; }
  #one(q, dt, w) {
    const a = PATHS2[q.from], b = PATHS2[q.to], p = q.pos, len = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, T = this.trouble, R = this.room; let want = q.pace; q.fear = Math.max(0, q.fear - dt); if (q.idle > 0) { q.idle -= dt; want = 0; }
    if (T) { const dx = p.x - T.x, dz = p.z - T.z; if (dx * dx + dz * dz < T.r * T.r) { if (q.fear <= 0 && -dx * ux - dz * uz > 0) this.#flip(q); q.fear = 4; q.idle = 0; } } if (R) { const dx = p.x - R.x, dz = p.z - R.z; if (dx * dx + dz * dz < R.r * R.r) { if (-dx * ux - dz * uz > 0) this.#flip(q); q.idle = 0; want = 2; } } if (q.fear > 0) want = 3.4;
    const fx = b.x - uz * q.lane, fz = b.z + ux * q.lane, ex = fx - p.x, ez = fz - p.z; if (ex * ux + ez * uz < 0.3) { const next = b.links.filter((i) => i !== q.from), was = q.to; q.to = next.length ? this.rng.pick(next) : q.from; q.from = was; if (this.rng.chance(0.18)) { q.idle = this.rng.range(3, 14); } return; }
    let yaw = Math.atan2(ex, ez); const hx = w.pos.x - p.x, hz = w.pos.z - p.z, hd = Math.hypot(hx, hz); if (!w.riding && hd < 1.7 && Math.abs(w.pos.y - p.y) < 1.4) { if ((hx * Math.sin(yaw) + hz * Math.cos(yaw)) / hd > 0.3) yaw += (hx * Math.cos(yaw) - hz * Math.sin(yaw) > 0 ? -1 : 1) * 0.9 * (1.7 - hd); if (hd < 0.62) { p.x -= (hx / hd) * (0.62 - hd); p.z -= (hz / hd) * (0.62 - hd); } }
    q.v += (want - q.v) * damp(want > q.v ? 4 : 9, dt); if (want) q.yaw = wrapAngle(q.yaw + clamp(wrapAngle(yaw + (q.turn ?? 0) - q.yaw), -5 * dt, 5 * dt)); q.turn = (q.turn ?? 0) * (1 - dt); const x = p.x, z = p.z; p.x += Math.sin(q.yaw) * q.v * dt; p.z += Math.cos(q.yaw) * q.v * dt; q.phase = (q.phase + (dt * Math.max(q.v, 0)) / (q.v > 2.4 ? 2.45 : 1.34)) % 1;
    q.acc = (q.acc ?? 0) + dt; if (++q.n % 4 === 0) { this.col.resolve(p, 0.3, p.y + 0.5, p.y + 1.5); const y = this.col.floor(p.x, p.z, 0.18, p.y + 0.5); if (y < p.y - 1.4) { p.x = q.ok?.x ?? x; p.z = q.ok?.z ?? z; this.#flip(q); } else { q.y = y; q.ok = { x: p.x, z: p.z }; } if (want && Math.hypot(p.x - (q.at?.x ?? p.x - 9), p.z - (q.at?.z ?? 0)) < q.v * q.acc * 0.4) { q.stuck += q.acc; q.turn = (q.lane > 0 ? -1 : 1) * 1.1; if (q.stuck > 1.6) this.#flip(q); } else q.stuck = Math.max(0, q.stuck - q.acc); q.at = { x: p.x, z: p.z }; q.acc = 0; } p.y += ((q.y ?? p.y) - p.y) * damp(12, dt);
  }
}
