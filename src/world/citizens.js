// People with somewhere to be. Every builder says who works at a place, and from when till when; here they come out of their
// own front doors in the morning, walk to work along the pavements, stand at it, and go home again. Pure logic, no rendering.
import { clamp, damp, hash2, wrapAngle } from '../core/math.js';
import { plotsIn, roadAt } from './atlas.js';
import { PLOTS } from './metro-plan.js';
import { WALKS, corners } from './net.js';
import { ROLES, about, known } from './roles.js';
import { jump } from './crowd.js';

const FAR = 86, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The front doors within r metres: { x, y, z, nx, nz }. */
export function doorsNear(p, r = 60) { const out = []; for (let i = Math.floor((p.x - r) / 40); i <= Math.floor((p.x + r) / 40); i++) for (let j = Math.floor((p.z - r) / 40); j <= Math.floor((p.z + r) / 40); j++) for (const q of plotsIn(i, j)) { if (q.civic || q.zone === 'port') continue; const d = door(q); if (d && far(d, p) < r) out.push(d); } if (p.x > 2350 && p.z > -260) for (const d of TOWN) if (far(d, p) < r) out.push(d); return out; }
const doors = new Map(), TOWN = PLOTS.filter((q) => q.floors && q.faces?.length).map((q) => (q.at ? { ...q, x0: -q.at.w / 2, x1: q.at.w / 2, z0: -q.at.d / 2, z1: q.at.d / 2 } : q)).flatMap((q) => q.faces.flatMap((f) => [0.3, 0.7].map((t) => { const x = q.x0 + (q.x1 - q.x0) * t, z = q.z0 + (q.z1 - q.z0) * t; return { id: `${q.i},${q.j}${f}${t}`, ...{ N: { x, z: q.z0 - 0.2, nx: 0, nz: -1 }, S: { x, z: q.z1 + 0.2, nx: 0, nz: 1 }, E: { x: q.x1 + 0.2, z, nx: 1, nz: 0 }, W: { x: q.x0 - 0.2, z, nx: -1, nz: 0 } }[f] }; })).map((e) => { if (!q.at) return e; const s = Math.sin(q.at.yaw), c = Math.cos(q.at.yaw); return { ...e, x: q.at.x + e.x * c + e.z * s, z: q.at.z - e.x * s + e.z * c, nx: e.nx * c + e.nz * s, nz: -e.nx * s + e.nz * c }; }));
function door(q) { if (!doors.has(q.id)) { const f = q.faces[0], s = Math.sin(q.yaw), c = Math.cos(q.yaw), n = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[f]; if (!n) return doors.set(q.id, null).get(q.id); const o = (n[0] ? q.w : q.d) / 2 + 0.2, nx = n[0] * c + n[1] * s, nz = -n[0] * s + n[1] * c; doors.set(q.id, { id: q.id, x: q.x + nx * o, z: q.z + nz * o, nx, nz }); } return doors.get(q.id); }
/** Along the pavements from here to there: a list of places to walk to, one after the other. */
export function footway(a, b, most = 500) {
  const at = (p) => { let best = -1, d = 1e9; for (const i of corners(p, 60)) { const e = far(WALKS[i], p); if (e < d) { d = e; best = i; } } return best; }, s = at(a), t = at(b); if (s < 0 || t < 0) return [b]; const from = new Map([[s, -1]]), cost = new Map([[s, 0]]), open = [[far(WALKS[s], WALKS[t]), s]]; let n = 0;
  while (open.length && n++ < most) { let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [, i] = open.splice(k, 1)[0]; if (i === t) { const path = []; for (let j = t; j >= 0; j = from.get(j)) path.push(WALKS[j]); return [...path.reverse().map((q) => ({ x: q.x, y: q.y, z: q.z })), b]; } for (const j of WALKS[i].links) { const c = cost.get(i) + far(WALKS[i], WALKS[j]) + (WALKS[i].over[j] ? 6 : 0); if (c < (cost.get(j) ?? 1e9)) { cost.set(j, c); from.set(j, i); open.push([c + far(WALKS[j], WALKS[t]), j]); } } }
  return [b];
}
export class Citizens {
  constructor(col) { this.col = col; this.list = []; this.by = new Map(); this.t = 0; this.next = 0; this.scale = 1; }
  clear() { this.list.length = 0; this.by.clear(); }
  /** posts: [[key, post]...] of everything standing near. */
  update(dt, w) {
    this.t += dt; const p = w.pos; if ((this.next -= dt) <= 0) { this.next = 0.5; this.#roll(w); }
    for (let i = this.list.length - 1; i >= 0; i--) { const q = this.list[i]; if (q.gone || far(q.pos, p) > FAR + 14) { this.list.splice(i, 1); this.by.delete(q.key); } else this.#one(q, dt, w); }
  }
  /** Who should be here at this hour, and who should not any more. */
  #roll(w) {
    const h = w.hour, p = w.pos, seen = new Set(); let n = 0; for (const [key, P] of w.posts()) { const d = far(P, p); if (d > FAR || (P.extra && hash2(key.length * 7 + Math.round(P.x), Math.round(P.z), 5) > this.scale)) continue; seen.add(key); if (this.lost?.has(key)) { if (this.lost.get(key) > this.t) continue; this.lost.delete(key); } const on = about(P.hours[0], P.hours[1], h) && !(P.dry && w.wet > 0.35), q = this.by.get(key); if (q) { if (!on && q.step !== 'leave' && !q.fear) this.#home(q); continue; } if (!on || n > 24) continue; n++;
      const fresh = this.known?.has(key), ahead = (P.x - w.cam.x) * w.cam.fx + (P.z - w.cam.z) * w.cam.fz > 0; if (!P.seat && !P.set) { P.set = true; const f = this.col.floor(P.x, P.z, 0.15, P.y + 0.5); if (f > P.y - 1.4) P.y = f; } const role = ROLES[P.role], q2 = { ...known(role, hash2(Math.round(P.x * 10), Math.round(P.z * 10), 77) * 1e4), key, post: P, id: Math.abs(Math.round(P.x + P.z * 3)), pos: { x: P.x, y: P.y, z: P.z }, yaw: P.yaw, v: 0, pace: 1.15 + 0.4 * hash2(P.x, P.z, 3), phase: hash2(P.x, P.z, 4), tone: 0.86 + 0.22 * hash2(P.x, P.z, 6), tall: P.tall ?? 0.96 + 0.08 * hash2(P.x, P.z, 8), fear: 0, step: 'work', path: null, line: 0 }; if (P.pose !== undefined) q2.pose = P.pose; if (P.seat) q2.seat = true; if (P.bare) q2.hand = q2.back = null; if (P.look) Object.assign(q2, P.look);
      if (fresh && ahead && d > 6) { const D = this.#door(P); if (D) { Object.assign(q2.pos, { x: D.x, z: D.z, y: P.y }); q2.seat = false; q2.step = 'come'; q2.path = [{ x: D.x + D.nx * 2, z: D.z + D.nz * 2 }, ...footway(D, P.exit ?? P), ...(P.way ?? []), { x: P.x, y: P.y, z: P.z }]; } }
      this.list.push(q2); this.by.set(key, q2); }
    this.known = seen;
  }
  #door(P) { const at = P.exit ?? P, L = doorsNear(at, 90).filter((d) => far(d, at) > 12); return L.length ? L[Math.floor(hash2(Math.round(P.x), Math.round(P.z), 21) * L.length)] : null; }
  #home(q) { const P = q.post, D = this.#door(P); q.step = 'leave'; q.seat = false; if (!D) { q.path = [...(P.way ?? []).slice().reverse(), P.exit ?? { x: P.x + 30, z: P.z }]; return; } q.path = [...(P.way ?? []).slice().reverse(), ...footway(P.exit ?? P, D), { x: D.x, z: D.z }]; }
  #one(q, dt, w) {
    const p = q.pos, P = q.post, T = w.trouble; q.wet = w.wet > 0.3 && !P.roof && q.step !== 'gone'; q.watch = false; if (T && far(T, p) < T.r) q.fear = 5; if (q.fear > 0) { q.fear -= dt; const a = Math.atan2(p.x - (T?.x ?? w.pos.x), p.z - (T?.z ?? w.pos.z)); this.#step(q, dt, a, P.roof ? 0 : 3.4); q.down = !!P.roof; if (q.fear <= 0) { q.down = false; q.path = [{ x: P.x, y: P.y, z: P.z }]; if (q.step !== 'leave') q.step = 'come'; } return; }
    if (w.car && !P.roof && Math.abs(w.car.v) > 1.5 && far(w.car.pos, p) < 6 + Math.abs(w.car.v) * 2.4) { if (jump(q, dt, w)) { q.seat = false; q.off = true; return; } if (q.off) { q.off = false; if (!q.path) { q.path = [{ x: P.x, y: P.y, z: P.z }]; if (q.step !== 'leave') q.step = 'come'; } } }
    if (q.talk > 0) { q.talk -= dt; q.watch = true; this.#turn(q, Math.atan2(w.pos.x - p.x, w.pos.z - p.z), dt); q.v += (0 - q.v) * damp(9, dt); return; }
    if (q.path) { const g = q.path[0], dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d < 0.45) { q.path.shift(); if (!q.path.length) { q.path = null; if (q.step === 'leave') q.gone = true; else { q.step = 'work'; q.seat = !!P.seat; Object.assign(p, { x: P.x, z: P.z, y: P.y }); } } return; } let a = Math.atan2(dx, dz), v = q.pace; const near = far(w.pos, p); if (near < 1.4 && !w.car) { a += 0.8; if (near < 0.8) v = 0; } for (const c of w.car ? [w.car, ...(w.movers ?? [])] : w.movers ?? []) if (Math.abs(c.v) > 2 && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 9 + (c === w.car ? Math.abs(c.v) * 2.5 : 0) && (p.x - c.pos.x) * Math.sin(c.yaw) + (p.z - c.pos.z) * Math.cos(c.yaw) > 0) { const r = roadAt(p.x, p.z); if (!r.e || r.gap > 0.3) { const n = roadAt(p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2); if (n.e && n.gap < 0.2) v = 0; } } this.#step(q, dt, a, v, g.y); return; }
    const beat = P.path; if (beat) { q.i ??= Math.floor(hash2(q.id, 3, 3) * beat.length) * (P.march ? 0 : 1); const g = beat[q.i % beat.length], dx = g.x - p.x, dz = g.z - p.z; if (Math.hypot(dx, dz) < 0.6) q.i++; else this.#step(q, dt, Math.atan2(dx, dz), P.speed ?? q.pace, P.y); return; }
    if (P.play) { q.spin = (q.spin ?? q.phase * 6) + (dt * 2.2) / P.play; const x = P.x + Math.sin(q.spin) * P.play * (0.6 + 0.4 * Math.sin(this.t * 0.7 + q.id)), z = P.z + Math.cos(q.spin * 0.83) * P.play; const d = Math.hypot(x - p.x, z - p.z); this.#step(q, dt, Math.atan2(x - p.x, z - p.z), clamp(d * 1.4, 0, 3.1), P.y); return; }
    q.v = 0; this.#turn(q, P.yaw + (P.seat || P.pose === 'kneel' ? 0 : Math.sin(this.t * 0.31 + q.id) * 0.35), dt);
  }
  #turn(q, a, dt) { q.yaw = wrapAngle(q.yaw + clamp(wrapAngle(a - q.yaw), -5 * dt, 5 * dt)); }
  #step(q, dt, a, v, y) { this.#turn(q, a, dt); q.v += (v - q.v) * damp(5, dt); const p = q.pos; p.x += Math.sin(q.yaw) * q.v * dt; p.z += Math.cos(q.yaw) * q.v * dt; q.tick = (q.tick ?? 0) + 1; if (q.tick % 5 === 0) { const f = this.col.floor(p.x, p.z, 0.2, p.y + 0.6); if (f > p.y - 3) q.y = f; } p.y += ((q.y ?? y ?? p.y) - p.y) * damp(12, dt); q.phase = (q.phase + (dt * q.v) / (q.v > 2.4 ? 2.45 : 1.34)) % 1; }
}
