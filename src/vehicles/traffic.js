// Everybody else on the roads: in the city, in the town, and on the long way between them. They keep to the left, stop at the lights and for people, hoot, turn off, and now
// and then run into each other. Pure logic: no rendering, no DOM.
import { clamp, damp, makeRng, wrapAngle } from '../core/math.js';
import { EDGES, NODES } from '../world/atlas.js';
import { armOf, bustle, lane as laneAt, lanes, light, near as roadsNear, stream } from '../world/net.js';
import { COMMUTERS } from './commuters.js';
import { SPEC } from './vehicle.js';

const MIX = [['taxi', 0.14], ['hatch', 0.27], ['rickshaw', 0.38], ['saloon', 0.44], ['jeep', 0.49], ['van', 0.52], ['bus', 0.55], ...COMMUTERS.map((c, i) => [c.id, 0.55 + (i + 1) * 0.0451])], PACE = { taxi: 10.5, hatch: 9.5, rickshaw: 7.5, saloon: 10.5, jeep: 10, van: 8.5, bus: 8 }; for (const c of COMMUTERS) PACE[c.id] = c.scooter ? 9 : c.sport ? 11.5 : 10;
const PULL = [0.82, 1, 1.5, 1, 1.45]; // how fast one goes on each kind of road
const ahead = (e, dir) => NODES[dir > 0 ? e.b : e.a], TMP = {}, GAP = 3.4;
export class Traffic {
  constructor(count = 22, seed = 4) { this.count = count; this.rng = makeRng(seed, 61); this.list = []; this.cues = []; this.t = 0; this.id = 0; this.calm = 0; }
  clear() { this.list.length = 0; }
  #make(e, dir, lane, s) { const r = this.rng(); let kind = MIX.find((m) => r < m[1])[0]; if (kind === 'bus' && !e.c) kind = 'hatch'; const q = laneAt(e, dir, lane, s); return { id: this.id++, kind, k: Math.floor(this.rng() * 12), spec: SPEC[kind], who: Math.floor(this.rng() * 6), hat: this.rng() < 0.8, tone: this.rng.range(0.85, 1.08), pos: { x: q.x, y: q.y, z: q.z }, yaw: q.yaw, tilt: q.tilt, v: 4, e, dir, lane, s, turn: null, held: 0, spin: 0, steer: 0, hoot: 1 + this.rng() * 5, state: 'go', dive: 0 }; }
  /** The roads near p, with the long and the busy ones more often. Looked up again when p has gone a little way. */
  #roads(p) { const m = this.map; if (!m || Math.abs(m.x - p.x) + Math.abs(m.z - p.z) > 24) { const L = roadsNear(p, 130), w = []; let sum = 0; for (const e of L) { sum += Math.min(e.len, 200) * [0.35, 1, 1.9, 1.5, 1.3][e.c]; w.push(sum); } this.map = { x: p.x, z: p.z, L, w, sum, room: L.reduce((a, e) => a + Math.min(e.len, 220) * e.half, 0) }; } return this.map; }
  #any(m) { const r = this.rng() * m.sum; let i = m.w.findIndex((v) => v >= r); if (i < 0) i = m.L.length - 1; return m.L[i]; }
  #place(p, cam, first) {
    const m = this.#roads(p); if (!m.L.length) return null; for (let k = 0; k < 16; k++) { const e = this.#any(m), dir = this.rng() < 0.5 ? 1 : -1, lane = this.rng.int(0, lanes(e).length - 1), s = this.rng.range(10, e.len - 14), q = laneAt(e, dir, lane, s, TMP), dist = Math.hypot(q.x - p.x, q.z - p.z), seen = cam && (q.x - cam.x) * cam.fx + (q.z - cam.z) * cam.fz > 0; if (s < 10 || dist > 125 || dist < (first ? 14 : seen ? 92 : 30) || Math.abs(q.y - p.y) > 40 || this.list.some((o) => Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 12)) continue; return this.#make(e, dir, lane, s); } return null;
  }
  /** w: { pos, cam, t, others: people and cars that are not ours, crowd: the walkers } */
  update(dt, w) {
    this.t = w.t; const p = w.pos, L = this.list, near = p.y > -5, most = Math.round(this.count * Math.min(1, bustle(p.x, p.z) * (this.map ? Math.min(1, 0.25 + this.map.room / 9000) : 1))); for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (!near || (Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 138 && !q.kept) ) L.splice(i, 1); } if (!near) return;
    const first = L.length < most * 0.3; for (let k = 0; k < (first ? most : 1) && L.length < most; k++) { const q = this.#place(p, w.cam, first); if (q) L.push(q); } for (const q of L) this.#one(q, dt, w);
  }
  /** How far it can go before it touches something: other cars, whoever is walking there, and you. */
  #clear(q, w) {
    const s = Math.sin(q.yaw), k = Math.cos(q.yaw), nose = q.spec.discs[0][0] + q.spec.discs[0][1], half = q.spec.discs[0][1], bend = q.turn ? 0.9 : 0; let far = 60, by = null; const see = (x, z, r, who, back = 0) => { const dx = x - q.pos.x, dz = z - q.pos.z, a = dx * s + dz * k, l = Math.abs(dx * k - dz * s); if (a > 0.4 && a < 34 && l < half + r - bend * 0.2 && a - nose - back < far) { far = a - nose - back; by = who; } };
    for (const o of this.list) if (o !== q) { if (Math.abs(o.pos.x - q.pos.x) > 34 || Math.abs(o.pos.z - q.pos.z) > 34 || Math.abs(o.pos.y - q.pos.y) > 2.5) continue; const facing = Math.cos(o.yaw - q.yaw); if (facing < -0.6 && !q.turn && !o.turn) continue; for (const [a, r] of o.spec.discs) see(o.pos.x + Math.sin(o.yaw) * a, o.pos.z + Math.cos(o.yaw) * a, r * 0.86, o, r); }
    for (const o of w.others ?? []) { if (Math.abs(o.pos.x - q.pos.x) > 34 || Math.abs(o.pos.z - q.pos.z) > 34 || Math.abs(o.pos.y - q.pos.y) > 2) continue; if (o.spec?.discs) for (const [a, r] of o.spec.discs) see(o.pos.x + Math.sin(o.yaw) * a, o.pos.z + Math.cos(o.yaw) * a, r * 0.9, o, r); else see(o.pos.x, o.pos.z, 0.6, o, 0.5); } for (const o of w.crowd ?? []) if (Math.abs(o.pos.x - q.pos.x) < 16 && Math.abs(o.pos.z - q.pos.z) < 16) see(o.pos.x, o.pos.z, 0.35, o, 0.6); return [far, by];
  }
  #one(q, dt, w) {
    if (q.state === 'wreck' || q.state === 'left') { q.v = 0; return; } const [far, by] = this.#clear(q, w); let want = PACE[q.kind] * PULL[(q.turn?.e ?? q.e).c]; if (q.state === 'stunned') { want = 0; if ((q.stun -= dt) <= 0) q.state = 'go'; }
    const len = q.e.len, node = ahead(q.e, q.dir), arm = armOf(q.e, node) ?? node.arms[0], nose = q.spec.discs[0][0] + q.spec.discs[0][1], stop = Math.max(8, len - arm.back - GAP), room = stop - nose - q.s;
    if (!q.turn && !q.free && node.arms.length > 2) {
      if (node.lights) { const l = light(node.lights, w.t)[stream(arm)]; if (l !== 'green' && room > -1.5 && !(l === 'amber' && room < q.v * 0.7)) want = Math.min(want, Math.sqrt(Math.max(0, 6.4 * (room - 0.2)))); }
      else if (room < 16 && room > -1.5) { const mine = q.e.c, big = Math.max(...node.arms.map((m) => m.e.c % 4)); let wait = false; for (const o of this.list) if (o !== q && (o.turn?.node === node ? o.turn.from !== q.e : (mine % 4) < big && !o.turn && o.e !== q.e && (o.e.c % 4) === big && ahead(o.e, o.dir) === node && o.e.len - o.s < 11 + o.v * 1.3 && o.v > 1)) { wait = true; break; } if (wait && (q.wait = (q.wait ?? 0) + (q.v < 1 ? dt : 0)) < 4.5) want = Math.min(want, Math.sqrt(Math.max(0, 6.4 * (room - 0.2)))); else if (!wait) q.wait = 0; } }
    if (!q.turn) { const b = laneAt(q.e, q.dir, q.lane, q.s + 5 + q.v * 1.1, TMP), bend = Math.abs(wrapAngle(b.yaw - q.yaw)); want = Math.min(want, Math.max(4.4, 17 * (1 - bend * 0.95))); }
    if (q.turn) want = Math.min(want, q.turn.bend < 0.35 ? want : 4.4 + 5 * Math.max(0, 1 - q.turn.bend)); const gap = far - 1.6, ghost = q.held > 9 && by && by.kind && !by.driven; if (!ghost) want = Math.min(want, Math.sqrt(Math.max(0, 9 * gap))); else want = Math.min(want, 2.2);
    const was = q.v; q.v += clamp(want - q.v, -13 * dt, 3.4 * dt); if (q.v < 0.05 && want < 0.05) q.v = 0; q.held = q.v < 0.3 && gap < 2 ? q.held + dt : Math.max(0, q.held - dt * 3); q.dive += (clamp((was - q.v) / Math.max(dt, 1e-3), -5, 9) * 0.0042 - q.dive) * damp(7, dt);
    if (q.held > 1.6 && (q.hoot -= dt) <= 0) { q.hoot = 2.5 + this.rng() * 7; this.cues.push(['hoot', q]); }
    q.s += q.v * dt; q.spin += (q.v * dt) / 0.32; const old = q.yaw; if (q.turn) { const T = q.turn; T.at += q.v * dt; const u = clamp(T.at / T.len, 0, 1), i = 1 - u, X = (a, b, c) => i * i * a + 2 * i * u * b + u * u * c; q.pos.x = X(T.a.x, T.m.x, T.b.x); q.pos.z = X(T.a.z, T.m.z, T.b.z); q.pos.y = T.a.y + (T.b.y - T.a.y) * u; q.tilt *= 1 - damp(4, dt); const dx = 2 * i * (T.m.x - T.a.x) + 2 * u * (T.b.x - T.m.x), dz = 2 * i * (T.m.z - T.a.z) + 2 * u * (T.b.z - T.m.z); if (Math.hypot(dx, dz) > 0.01) q.yaw = Math.atan2(dx, dz); if (u >= 1) { q.e = T.e; q.dir = T.dir; q.lane = T.lane; q.s = T.out; q.turn = null; } }
    else { const p = laneAt(q.e, q.dir, q.lane, q.s, TMP), k = damp(q.free ? 1.5 : 9, dt), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), dx = p.x - q.pos.x, dz = p.z - q.pos.z, f = dx * fx + dz * fz; /* along the road he is where he is; across it he drifts back into his lane */ q.pos.x += fx * f + (dx - fx * f) * k; q.pos.z += fz * f + (dz - fz * f) * k; q.pos.y += (p.y - q.pos.y) * damp(12, dt); q.tilt += (p.tilt - q.tilt) * damp(8, dt); q.yaw = wrapAngle(q.yaw + wrapAngle(p.yaw - q.yaw) * damp(8, dt)); if (q.s >= stop) this.#choose(q, node, arm); }
    q.steer += (clamp(-wrapAngle(q.yaw - old) / Math.max(dt, 1e-3) * q.spec.base / Math.max(q.v, 1), -0.6, 0.6) - q.steer) * damp(8, dt);
  }
  /** At a crossing: on, left or right, whichever there is. Where the road ends, round and back. */
  #choose(q, node, arm) {
    const face = wrapAngle(arm.at + Math.PI), big = q.kind === 'bus', ways = node.arms.filter((m) => m !== arm).map((m) => { const bend = Math.abs(wrapAngle(m.at - face)), end = NODES[m.dir > 0 ? m.e.b : m.e.a].arms.length < 2; return { m, bend, k: (0.35 + (m.e.c % 4) * 0.8) * Math.exp(-bend * bend * 0.9) * (end ? 0.06 : 1) * (big && !m.e.c ? 0.001 : 1) * (m.e.len < 12 ? 0.3 : 1) }; }), sum = ways.reduce((a, b) => a + b.k, 0); let r = this.rng() * sum, w = ways[0] ?? { m: arm, bend: Math.PI }; for (const o of ways) if ((r -= o.k) <= 0) { w = o; break; }
    const { e, dir, back } = w.m, side = wrapAngle(w.m.at - face), lane = lanes(e).length < 2 ? 0 : w.bend < 0.4 ? Math.min(q.lane, lanes(e).length - 1) : side > 0 ? 0 : 1, out = Math.min(e.len * 0.5, back + (w.bend < 0.4 ? 1 : GAP)), a = { x: q.pos.x, y: q.pos.y, z: q.pos.z }, b = { ...laneAt(e, dir, lane, out) }, fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), gx = Math.sin(b.yaw), gz = Math.cos(b.yaw), det = fx * gz - fz * gx, span = Math.hypot(b.x - a.x, b.z - a.z); let m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; if (w.m === arm) m = { x: m.x + fx * 9, z: m.z + fz * 9 }; else if (Math.abs(det) > 0.2) { const t = clamp(((b.x - a.x) * gz - (b.z - a.z) * gx) / det, 0, span); m = { x: a.x + fx * t, z: a.z + fz * t }; }
    let L = 0, px = a.x, pz = a.z; for (let i = 1; i <= 12; i++) { const u = i / 12, v = 1 - u, x = v * v * a.x + 2 * v * u * m.x + u * u * b.x, z = v * v * a.z + 2 * v * u * m.z + u * u * b.z; L += Math.hypot(x - px, z - pz); px = x; pz = z; } q.wait = 0; q.turn = { a, b, m, e, dir, lane, len: Math.max(0.5, L), at: 0, out, node, from: q.e, bend: w.bend };
  }
  /** Two of them meet where they should not. Nobody is hurt; everybody shouts. */
  crash(p, cam) {
    let best = null; for (const a of this.list) { if (a.state !== 'go' || a.kind === 'bus' || a.spec.wheels === 2) continue; /* nobody falls off anything */ const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z); if (d < 20 || d > 78 || a.v < 2) continue; for (const b of this.list) { if (b === a || b.state !== 'go' || b.kind === 'bus' || b.spec.wheels === 2) continue; const g = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), s = (b.pos.x - a.pos.x) * Math.sin(a.yaw) + (b.pos.z - a.pos.z) * Math.cos(a.yaw); if (g < 15 && s > 0 && (!best || g < best.g)) best = { a, b, g }; } } if (!best) return null;
    const { a, b } = best, s = Math.sin(b.yaw), k = Math.cos(b.yaw), back = b.spec.discs.at(-1), nose = a.spec.discs[0]; if (Math.cos(a.yaw - b.yaw) > 0.7) { const g = back[1] + nose[1] - 0.25 + nose[0] - back[0]; a.pos.x = b.pos.x - s * g; a.pos.z = b.pos.z - k * g; a.yaw = b.yaw + 0.22; } else { const y = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z), g = nose[0] + nose[1] + 0.7; a.yaw = y; a.pos.x = b.pos.x - Math.sin(y) * g; a.pos.z = b.pos.z - Math.cos(y) * g; } a.state = b.state = 'wreck'; a.v = b.v = 0; a.kept = b.kept = true; return { a, b, x: (a.pos.x + b.pos.x) / 2, z: (a.pos.z + b.pos.z) / 2 };
  }
  mend(q) { if (q.state === 'wreck') { q.state = 'go'; q.kept = false; q.held = 0; } }
  /** One of a certain kind, out of sight but not far. */
  send(kind, p) { const m = this.#roads(p); if (!m.L.length) return null; for (let k = 0; k < 90; k++) { const e = this.#any(m), dir = this.rng() < 0.5 ? 1 : -1, s = this.rng.range(10, e.len - 14); if (s < 10 || e.c === 0) continue; const q = laneAt(e, dir, 0, s, TMP), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 60 || d > 120 || this.list.some((o) => Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 12)) continue; const v = this.#make(e, dir, 0, s); v.kind = kind; v.spec = SPEC[kind]; this.list.push(v); return v; } return null; }
  /** Somebody else is driving it from now on. */
  take(q) { const i = this.list.indexOf(q); if (i >= 0) this.list.splice(i, 1); return q; }
  /** The nearest one that stands still and could be got into. */
  near(p, r = 2.4) { let best = null, d = r; for (const q of this.list) { if (q.v > (q.spec.wheels === 2 ? 5 : 1.2) || q.state === 'wreck') continue; /* a rider can be stopped with a hand on the bars */ if (Math.abs(p.y - q.pos.y) > 1.4) continue; const dx = p.x - q.pos.x, dz = p.z - q.pos.z, s = Math.sin(q.yaw), k = Math.cos(q.yaw), a = Math.abs(dx * s + dz * k), l = Math.abs(dx * k - dz * s), [ra, rl] = q.spec.reach; if (a < ra && l < rl && l < d) { d = l; best = q; } } return best; }
}
export { EDGES };
