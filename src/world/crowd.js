// The people in the streets, here and in the town: a couple of hundred of them at a time, on the pavements round you. They wait for the lights, step round each
// other and round you, stop to look when something happens, and run when it is the wrong sort of thing. Pure logic, no rendering.
import { clamp, damp, makeRng, wrapAngle } from '../core/math.js';
import { KERB, light } from './metro-plan.js';
import { WALKS, bustle, corners } from './net.js';

const KINDS = 6, FAR = 74, SAFE = 6.8;
export class Crowd {
  constructor(count = 90, seed = 12) { this.count = count; this.rng = makeRng(seed, 31); this.list = []; this.t = 0; this.trouble = null; this.sight = null; this.cues = []; }
  clear() { this.list.length = 0; }
  /** Somewhere on the pavements near p, where the camera is not looking, unless the city has only just come into view. */
  #place(p, cam, first) {
    const m = this.map; if (!m || Math.abs(m.x - p.x) + Math.abs(m.z - p.z) > 16) this.map = { x: p.x, z: p.z, L: corners(p, 80) }; const L = this.map.L; if (!L.length) return null; for (let k = 0; k < 24; k++) {
      const i = this.rng.pick(L), a = WALKS[i]; if (!a.links.length) continue; const j = this.rng.pick(a.links), b = WALKS[j]; if (a.over[j]) continue; const t = this.rng(), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, d = Math.hypot(x - p.x, z - p.z), seen = cam && (x - cam.x) * cam.fx + (z - cam.z) * cam.fz > 0; if (d > FAR - 8 || d < (first ? 4 : seen ? 56 : 12)) continue;
      const lane = this.rng.range(-0.8, 0.8), len = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, chat = this.rng.chance(0.16); return { kind: Math.floor(this.rng() * KINDS), pos: { x: x - uz * lane, y: a.y + (b.y - a.y) * t, z: z + ux * lane }, yaw: Math.atan2(ux, uz) + (chat ? this.rng.range(1, 5) : 0), v: 0, pace: this.rng.range(0.95, 1.75), from: i, to: j, lane, wait: 0, idle: chat ? this.rng.range(8, 40) : 0, call: this.rng.chance(0.16), phase: this.rng(), fear: 0, tone: this.rng.range(0.82, 1.1), dye: Math.floor(this.rng() * 9), side: 0, tall: this.rng.range(0.95, 1.05) };
    } return null;
  }
  /** w: { pos, cam, t: the clock of the lights, car: whatever you are driving, movers: other cars } */
  update(dt, w) {
    this.t += dt; const p = w.pos, L = this.list, near = p.y > -5, most = Math.round(this.count * bustle(p.x, p.z)); for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (!near || Math.abs(q.pos.x - p.x) > FAR || Math.abs(q.pos.z - p.z) > FAR || p.y - q.pos.y > 60) { L[i] = L[L.length - 1]; L.pop(); } } if (!near) return;
    const first = L.length < most * 0.4; for (let k = 0; k < (first ? most : 2) && L.length < most; k++) { const q = this.#place(p, w.cam, first); if (q) L.push(q); }
    if (this.sight && (this.sight.t -= dt) <= 0) this.sight = null; if (this.trouble && (this.trouble.t -= dt) <= 0) this.trouble = null;
    for (const q of L) this.#one(q, dt, w); this.#spread(dt);
  }
  #one(q, dt, w) {
    const a = WALKS[q.from], b = WALKS[q.to], p = q.pos, len = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len; let want = q.pace, aim = null; const T = this.trouble, S = this.sight; q.fear = Math.max(0, q.fear - dt); q.watch = false; if (q.idle > 0) { q.idle -= dt; want = 0; }
    if (T) { const dx = p.x - T.x, dz = p.z - T.z, d = Math.hypot(dx, dz); if (d < T.r) { if (q.fear <= 0 && (T.x - p.x) * ux + (T.z - p.z) * uz > 0 && !a.over[q.to]) { [q.from, q.to] = [q.to, q.from]; q.lane = -q.lane; } q.fear = 4 + this.rng() * 3; q.idle = 0; } }
    const R = this.room; if (R) { const dx = p.x - R.x, dz = p.z - R.z, d = Math.hypot(dx, dz); if (d < R.r) { if ((R.x - p.x) * ux + (R.z - p.z) * uz > 0) { [q.from, q.to] = [q.to, q.from]; q.lane = -q.lane; q.held = null; } q.idle = 0; if (d < R.r - 1.2) want = 2.2; } } // somebody is being talked to there: they go round
    if (q.thief) want = 5.2; else if (q.fear > 0) want = 3.6;
    else if (S && !a.over[q.to]) { const dx = S.x - p.x, dz = S.z - p.z, d = Math.hypot(dx, dz); if (d < 19) { q.watch = true; want = d > S.r + (q.phase * 3) ? 1.6 : 0; aim = Math.atan2(dx, dz); if (Math.abs(this.#off(p)) < 0.4 && want) want = 0; } }
    // Along the pavement, or over the zebra once the cars have to stop.
    const fx = b.x - uz * q.lane, fz = b.z + ux * q.lane, ex = fx - p.x, ez = fz - p.z, left = ex * ux + ez * uz; if (!aim && left < 0.25) { this.#turn(q, b, w); return; }
    if (q.held?.free) { /* no lights here: he looks both ways */ q.held.t += dt; if (q.held.t > 7 || !(w.movers ?? []).some((c) => Math.abs(c.v) > 1.5 && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 15 && (p.x - c.pos.x) * Math.sin(c.yaw) + (p.z - c.pos.z) * Math.cos(c.yaw) > 0)) q.held = null; else want = 0; } else if (q.held) { const l = light(b === q.held.c ? b.c : a.c, w.t); if (l[q.held.axis] !== 'red' || l[q.held.axis === 'x' ? 'z' : 'x'] !== 'green') want = 0; else q.held = null; }
    let yaw = aim ?? Math.atan2(ex, ez); const hx = w.pos.x - p.x, hz = w.pos.z - p.z, hd = Math.hypot(hx, hz); if (!w.car && hd < 1.7 && Math.abs(w.pos.y - p.y) < 1.4) { const ahead = (hx * Math.sin(yaw) + hz * Math.cos(yaw)) / hd; if (ahead > 0.3) { const s = hx * Math.cos(yaw) - hz * Math.sin(yaw) > 0 ? -1 : 1; yaw += s * 0.9 * (1.7 - hd); } if (hd < 0.62) { p.x -= (hx / hd) * (0.62 - hd); p.z -= (hz / hd) * (0.62 - hd); } }
    for (const c of w.car ? [w.car, ...(w.movers ?? [])] : w.movers ?? []) { // nobody stands still in front of a car that is not going to
      const dx = p.x - c.pos.x, dz = p.z - c.pos.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), l = dx * s + dz * k, o = dx * k - dz * s, r = (c.spec.discs[0][1] ?? 0.9) + 0.7; if (l > -2.5 && l < 3 + Math.abs(c.v) * 1.2 && Math.abs(o) < r && Math.abs(c.v) > 1.2) { q.side ||= o < 0 ? -1 : 1; const m = 4.2 * dt; p.x += k * q.side * m; p.z -= s * q.side * m; if (Math.abs(c.v) > 6) q.fear = Math.max(q.fear, 1.2); q.dodge = 0.4; } }
    if ((q.dodge = (q.dodge ?? 0) - dt) < 0) q.side = 0;
    q.v += (want - q.v) * damp(want > q.v ? 4 : 9, dt); if (want || aim !== null) q.yaw = wrapAngle(q.yaw + clamp(wrapAngle(yaw - q.yaw), -6 * dt, 6 * dt)); p.x += Math.sin(q.yaw) * q.v * dt; p.z += Math.cos(q.yaw) * q.v * dt; p.y += (a.y + (b.y - a.y) * clamp(1 - left / len, 0, 1) - p.y) * damp(9, dt); q.phase = (q.phase + (dt * Math.max(q.v, 0)) / (q.v > 2.4 ? 2.45 : 1.34)) % 1;
  }
  /** Which way from here. Mostly along; over the road one time in three. */
  #turn(q, b, w) {
    const back = q.from, all = b.links.filter((i) => i !== back), over = all.filter((i) => b.over[i]), on = all.filter((i) => !b.over[i]), cross = over.length && (!on.length || (q.fear <= 0 && this.rng.chance(0.42))); const next = cross ? this.rng.pick(over) : on.length ? this.rng.pick(on) : back; q.from = q.to; q.to = next; q.held = cross ? (b.over[next] === 'free' || !b.c ? { free: true, t: 0 } : { axis: b.over[next], c: b.c }) : null; if (cross) q.lane = this.rng.range(-0.9, 0.9); else q.lane = clamp(q.lane, -0.8, 0.8); if (!cross && q.fear <= 0 && this.rng.chance(0.06)) q.idle = this.rng.range(3, 10);
  }
  #off(p) { return SAFE; }
  #spread(dt) { const L = this.list, k = Math.min(1, dt * 5); this.beat = ((this.beat ?? 0) + 1) % 3; for (let i = this.beat; i < L.length; i += 3) { const a = L[i].pos; for (let j = 0; j < L.length; j++) { if (j === i) continue; const b = L[j].pos, dx = a.x - b.x; if (dx > 0.62 || dx < -0.62) continue; const dz = a.z - b.z; if (dz > 0.62 || dz < -0.62) continue; const d = Math.hypot(dx, dz) || 0.01; if (d < 0.62) { a.x += (dx / d) * (0.62 - d) * k * 1.5; a.z += (dz / d) * (0.62 - d) * k * 1.5; } } } }
  /** Somebody new in it: out of a car, usually, and not pleased. */
  add(kind, x, z, fear = 0) { let best = 0, d = 1e9; corners({ x, z }, 90).forEach((i) => { const n = WALKS[i], e = Math.hypot(n.x - x, n.z - z); if (e < d) { d = e; best = i; } }); const q = { kind, pos: { x, y: WALKS[best].y, z }, yaw: 0, v: 0, pace: 1.4, from: best, to: best, lane: 0, wait: 0, idle: 0, call: false, phase: 0, fear, tone: 1, dye: kind % 9, side: 0, tall: 1 }; this.list.push(q); return q; }
  /** Something to look at, or to run from. */
  look(x, z, r = 3.5, t = 12) { this.sight = { x, z, r, t }; }
  scare(x, z, r = 17, t = 1.5) { this.trouble = { x, z, r, t }; }
}
export { KERB };
