// Everybody else on the roads of Kharghar. They keep to the left, stop at the lights and for people, hoot, turn off, and now
// and then run into each other. Pure logic: no rendering, no DOM.
import { clamp, damp, lerp, makeRng, wrapAngle } from '../core/math.js';
import { AVES_X, AVES_Z, CROSS, HUB, KERB, LANES, inMetro, light } from '../world/metro-plan.js';
import { COMMUTERS } from './commuters.js';
import { SPEC } from './vehicle.js';

const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], STOP = 13.6, MIX = [['taxi', 0.14], ['hatch', 0.27], ['rickshaw', 0.38], ['saloon', 0.44], ['jeep', 0.49], ['van', 0.52], ['bus', 0.55], ...COMMUTERS.map((c, i) => [c.id, 0.55 + (i + 1) * 0.0451])], PACE = { taxi: 10.5, hatch: 9.5, rickshaw: 7.5, saloon: 10.5, jeep: 10, van: 8.5, bus: 8 }; for (const c of COMMUTERS) PACE[c.id] = c.scooter ? 9 : c.sport ? 11.5 : 10;
const cross = (a, b) => (a < 0 || b < 0 || a > 4 || b > 4 ? null : CROSS[a * 5 + b]), main = (c, d) => (d % 2 ? c.x === HUB.x : c.z === HUB.z), nextTo = (c, d) => cross(c.a + DIR[d][0], c.b + DIR[d][1]);
/** A point on the way from crossing c in direction d, s metres past the middle of it. The left-hand side of the road. */
const lanePt = (c, d, lane, s) => { const [fx, fz] = DIR[d], o = LANES[lane]; return { x: c.x + fx * s + fz * o, z: c.z + fz * s - fx * o }; };
export class Traffic {
  constructor(count = 22, seed = 4) { this.count = count; this.rng = makeRng(seed, 61); this.list = []; this.cues = []; this.t = 0; this.id = 0; this.calm = 0; }
  clear() { this.list.length = 0; }
  #make(c, d, lane, s) { const r = this.rng(), kind = MIX.find((m) => r < m[1])[0], q = lanePt(c, d, lane, s); return { id: this.id++, kind, k: Math.floor(this.rng() * 12), spec: SPEC[kind], who: Math.floor(this.rng() * 6), hat: this.rng() < 0.8, tone: this.rng.range(0.85, 1.08), pos: { x: q.x, y: KERB, z: q.z }, yaw: Math.atan2(DIR[d][0], DIR[d][1]), v: 4, c, d, lane, s, turn: null, held: 0, spin: 0, steer: 0, hoot: 1 + this.rng() * 5, state: 'go', dive: 0 }; }
  #place(p, cam, first) {
    for (let k = 0; k < 16; k++) { const c = this.rng.pick(CROSS), d = Math.floor(this.rng() * 4), n = nextTo(c, d); if (!n) continue; const lane = main(c, d) && this.rng.chance(0.5) ? 1 : 0, s = this.rng.range(16, 62), q = lanePt(c, d, lane, s), dist = Math.hypot(q.x - p.x, q.z - p.z), seen = cam && (q.x - cam.x) * cam.fx + (q.z - cam.z) * cam.fz > 0; if (dist > 125 || dist < (first ? 14 : seen ? 92 : 30) || this.list.some((o) => Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 12)) continue; return this.#make(c, d, lane, s); } return null;
  }
  /** w: { pos, cam, t, others: people and cars that are not ours, crowd: the walkers } */
  update(dt, w) {
    this.t = w.t; const p = w.pos, L = this.list, near = inMetro(p.x, p.z, 90) && p.y > -5; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (!near || (Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 138 && !q.kept) ) L.splice(i, 1); } if (!near) return;
    const first = L.length < this.count * 0.3; for (let k = 0; k < (first ? this.count : 1) && L.length < this.count; k++) { const q = this.#place(p, w.cam, first); if (q) L.push(q); } for (const q of L) this.#one(q, dt, w);
  }
  /** How far it can go before it touches something: other cars, whoever is walking there, and you. */
  #clear(q, w) {
    const s = Math.sin(q.yaw), k = Math.cos(q.yaw), nose = q.spec.discs[0][0] + q.spec.discs[0][1], half = q.spec.discs[0][1], bend = q.turn ? 0.9 : 0; let far = 60, by = null; const see = (x, z, r, who, back = 0) => { const dx = x - q.pos.x, dz = z - q.pos.z, a = dx * s + dz * k, l = Math.abs(dx * k - dz * s); if (a > 0.4 && a < 34 && l < half + r - bend * 0.2 && a - nose - back < far) { far = a - nose - back; by = who; } };
    for (const o of this.list) if (o !== q) { if (Math.abs(o.pos.x - q.pos.x) > 34 || Math.abs(o.pos.z - q.pos.z) > 34) continue; const facing = Math.cos(o.yaw - q.yaw); if (facing < -0.6 && !q.turn && !o.turn) continue; for (const [a, r] of o.spec.discs) see(o.pos.x + Math.sin(o.yaw) * a, o.pos.z + Math.cos(o.yaw) * a, r * 0.86, o, r); }
    for (const o of w.others ?? []) { if (Math.abs(o.pos.x - q.pos.x) > 34 || Math.abs(o.pos.z - q.pos.z) > 34 || Math.abs(o.pos.y - q.pos.y) > 2) continue; if (o.spec?.discs) for (const [a, r] of o.spec.discs) see(o.pos.x + Math.sin(o.yaw) * a, o.pos.z + Math.cos(o.yaw) * a, r * 0.9, o, r); else see(o.pos.x, o.pos.z, 0.6, o, 0.5); } for (const o of w.crowd ?? []) if (Math.abs(o.pos.x - q.pos.x) < 16 && Math.abs(o.pos.z - q.pos.z) < 16) see(o.pos.x, o.pos.z, 0.35, o, 0.6); return [far, by];
  }
  #one(q, dt, w) {
    if (q.state === 'wreck' || q.state === 'left') { q.v = 0; return; } const [far, by] = this.#clear(q, w); let want = PACE[q.kind]; if (q.state === 'stunned') { want = 0; if ((q.stun -= dt) <= 0) q.state = 'go'; }
    const len = 80, end = len - STOP - Math.max(2, q.spec.discs[0][0] + q.spec.discs[0][1]) + 4; if (!q.turn && !q.free) { const n = nextTo(q.c, q.d), l = light(n, w.t)[q.d % 2 ? 'z' : 'x'], room = end - q.s; if (l !== 'green' && room > -1.5 && !(l === 'amber' && room < q.v * 0.7)) want = Math.min(want, Math.sqrt(Math.max(0, 6.4 * (room - 0.2)))); }
    if (q.turn) want = Math.min(want, q.turn.d === q.d ? want : q.turn.sharp ? 4.6 : 5.6); const gap = far - 1.6, ghost = q.held > 9 && by && by.kind && !by.driven; if (!ghost) want = Math.min(want, Math.sqrt(Math.max(0, 9 * gap))); else want = Math.min(want, 2.2);
    const was = q.v; q.v += clamp(want - q.v, -13 * dt, 3.4 * dt); if (q.v < 0.05 && want < 0.05) q.v = 0; q.held = q.v < 0.3 && gap < 2 ? q.held + dt : Math.max(0, q.held - dt * 3); q.dive += (clamp((was - q.v) / Math.max(dt, 1e-3), -5, 9) * 0.0042 - q.dive) * damp(7, dt);
    if (q.held > 1.6 && (q.hoot -= dt) <= 0) { q.hoot = 2.5 + this.rng() * 7; this.cues.push(['hoot', q]); }
    q.s += q.v * dt; q.spin += (q.v * dt) / 0.32; const old = q.yaw; if (q.turn) { const T = q.turn; T.at += q.v * dt; const u = clamp(T.at / T.len, 0, 1), i = 1 - u, X = (a, b, c) => i * i * a + 2 * i * u * b + u * u * c; q.pos.x = X(T.a.x, T.m.x, T.b.x); q.pos.z = X(T.a.z, T.m.z, T.b.z); const dx = 2 * i * (T.m.x - T.a.x) + 2 * u * (T.b.x - T.m.x), dz = 2 * i * (T.m.z - T.a.z) + 2 * u * (T.b.z - T.m.z); if (Math.hypot(dx, dz) > 0.01) q.yaw = Math.atan2(dx, dz); if (u >= 1) { q.c = T.c; q.d = T.d; q.lane = T.lane; q.s = T.out; q.turn = null; } }
    else { const p = lanePt(q.c, q.d, q.lane, q.s); q.pos.x += (p.x - q.pos.x) * damp(q.free ? 1 : 9, dt); q.pos.z += (p.z - q.pos.z) * damp(9, dt); if (q.d % 2) q.pos.z = p.z; else q.pos.x = p.x; q.yaw = wrapAngle(q.yaw + wrapAngle(Math.atan2(DIR[q.d][0], DIR[q.d][1]) - q.yaw) * damp(8, dt)); if (q.s >= len - 11) this.#choose(q); }
    q.steer += (clamp(-wrapAngle(q.yaw - old) / Math.max(dt, 1e-3) * q.spec.base / Math.max(q.v, 1), -0.6, 0.6) - q.steer) * damp(8, dt);
  }
  /** At a crossing: on, left or right, whichever there is. */
  #choose(q) {
    const c = nextTo(q.c, q.d), ways = [[q.d, 0.62], [(q.d + 3) % 4, 0.2], [(q.d + 1) % 4, 0.18]].filter(([d]) => nextTo(c, d) && !(q.lane === 1 && d === (q.d + 1) % 4)), sum = ways.reduce((a, b) => a + b[1], 0); let r = this.rng() * sum, d = ways[0]?.[0] ?? (q.d + 2) % 4; for (const [e, k] of ways) { if ((r -= k) <= 0) { d = e; break; } }
    const lane = main(c, d) ? (d === q.d ? q.lane : d === (q.d + 3) % 4 ? 1 : 0) : 0, out = d === q.d ? 11 : 12.5, a = { x: q.pos.x, z: q.pos.z }, b = lanePt(c, d, lane, out), [fx, fz] = DIR[q.d], along = (b.x - a.x) * fx + (b.z - a.z) * fz, m = d === q.d ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } : { x: a.x + fx * along, z: a.z + fz * along }; let L = 0, px = a.x, pz = a.z; for (let i = 1; i <= 12; i++) { const u = i / 12, v = 1 - u, x = v * v * a.x + 2 * v * u * m.x + u * u * b.x, z = v * v * a.z + 2 * v * u * m.z + u * u * b.z; L += Math.hypot(x - px, z - pz); px = x; pz = z; } q.turn = { a, b, m, c, d, lane, len: L, at: 0, out, sharp: d === (q.d + 3) % 4 };
  }
  /** Two of them meet where they should not. Nobody is hurt; everybody shouts. */
  crash(p, cam) {
    let best = null; for (const a of this.list) { if (a.state !== 'go' || a.kind === 'bus' || a.spec.wheels === 2) continue; /* nobody falls off anything */ const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z); if (d < 20 || d > 78 || a.v < 2) continue; for (const b of this.list) { if (b === a || b.state !== 'go' || b.kind === 'bus' || b.spec.wheels === 2) continue; const g = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), s = (b.pos.x - a.pos.x) * Math.sin(a.yaw) + (b.pos.z - a.pos.z) * Math.cos(a.yaw); if (g < 15 && s > 0 && (!best || g < best.g)) best = { a, b, g }; } } if (!best) return null;
    const { a, b } = best, s = Math.sin(b.yaw), k = Math.cos(b.yaw), back = b.spec.discs.at(-1), nose = a.spec.discs[0]; if (Math.cos(a.yaw - b.yaw) > 0.7) { const g = back[1] + nose[1] - 0.25 + nose[0] - back[0]; a.pos.x = b.pos.x - s * g; a.pos.z = b.pos.z - k * g; a.yaw = b.yaw + 0.22; } else { const y = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z), g = nose[0] + nose[1] + 0.7; a.yaw = y; a.pos.x = b.pos.x - Math.sin(y) * g; a.pos.z = b.pos.z - Math.cos(y) * g; } a.state = b.state = 'wreck'; a.v = b.v = 0; a.kept = b.kept = true; return { a, b, x: (a.pos.x + b.pos.x) / 2, z: (a.pos.z + b.pos.z) / 2 };
  }
  mend(q) { if (q.state === 'wreck') { q.state = 'go'; q.kept = false; q.held = 0; } }
  /** One of a certain kind, out of sight but not far. */
  send(kind, p) { for (let k = 0; k < 60; k++) { const c = this.rng.pick(CROSS), d = Math.floor(this.rng() * 4); if (!nextTo(c, d)) continue; const s = this.rng.range(16, 60), q = lanePt(c, d, 0, s), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < 60 || e > 120 || this.list.some((o) => Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 12)) continue; const v = this.#make(c, d, 0, s); v.kind = kind; v.spec = SPEC[kind]; this.list.push(v); return v; } return null; }
  /** Somebody else is driving it from now on. */
  take(q) { const i = this.list.indexOf(q); if (i >= 0) this.list.splice(i, 1); return q; }
  /** The nearest one that stands still and could be got into. */
  near(p, r = 2.4) { let best = null, d = r; for (const q of this.list) { if (q.v > (q.spec.wheels === 2 ? 5 : 1.2) || q.state === 'wreck') continue; /* a rider can be stopped with a hand on the bars */ const dx = p.x - q.pos.x, dz = p.z - q.pos.z, s = Math.sin(q.yaw), k = Math.cos(q.yaw), a = Math.abs(dx * s + dz * k), l = Math.abs(dx * k - dz * s), [ra, rl] = q.spec.reach; if (a < ra && l < rl && l < d) { d = l; best = q; } } return best; }
}
export { AVES_X, AVES_Z, lerp };
