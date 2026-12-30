// What happens when things that weigh something meet: cars, bikes, people. Weight, speed, where the blow lands and what the road is
// like decide it; nobody else does. Grown-ups who are hit hard fall and do not get up. Children are always quicker than the car.
// Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { BODY, KIDS } from '../world/roles.js';
import { smash } from '../world/brittle.js';

/** Kilograms, with whoever is in it. */
export const MASS = { agni: 790, takshak: 780, himavat: 640, divyastra: 860, vilayati: 1950, ambulance: 3200, damkal: 9000, car: 1650, taxi: 1250, hatch: 1000, saloon: 1650, police: 1700, jeep: 1700, golu: 1150, mendhaki: 720, parivar: 1500, sardar: 2000, fauji: 2200, mazdoor: 1950, dibba: 2100, purani: 1550, lambi: 2700, badshahi: 2600, shahi: 2100, akash: 2300, wagon: 1800, van: 2100, bus: 9800, rickshaw: 480, vintage: 1500, super: 290, bike: 250, scooter: 190, boat: 900, tractor: 2400, horse: 520 };
export const massOf = (v) => MASS[v.kind] ?? (v.spec.wheels === 2 ? (v.spec.commuter ? 215 : 280) : 1400);
/** Metres a second. above `shove` a person goes down; above `kill` they do not get up. `tumble`: a rider leaves the saddle. */
export const HARD = { shove: 1.6, kill: 4.2, tumble: 6.5, wreck: 9.5, hurt: 6 };
const inertia = (v) => { const L = v.spec.discs[0][0] * 2 + v.spec.discs[0][1] * 2, W = v.spec.discs[0][1] * 2; return (massOf(v) * (L * L + W * W)) / 12; };

/** Where two bodies touch, if they do: n points from a to b, d is how deep, p is the place. */
export function meet(a, b) {
  const sa = Math.sin(a.yaw), ca = Math.cos(a.yaw), sb = Math.sin(b.yaw), cb = Math.cos(b.yaw); let best = null; if (Math.abs(a.pos.y - b.pos.y) > 1.8) return null;
  for (const [i, r] of a.spec.discs) { const x = a.pos.x + sa * i, z = a.pos.z + ca * i; for (const [j, q] of b.spec.discs) { const dx = b.pos.x + sb * j - x, dz = b.pos.z + cb * j - z, m = r + q; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz) || 1e-3; if (d < m && (!best || m - d > best.d)) best = { d: m - d, nx: dx / d, nz: dz / d, x: x + (dx / d) * r, z: z + (dz / d) * r }; } } return best;
}
/** A body's motion as the sums want it: { vx, vz, w }. */
const motion = (q) => q.body ?? (q.vel ? { vx: q.vel.x, vz: q.vel.z, w: q.whirl ?? 0 } : { vx: Math.sin(q.yaw) * q.v, vz: Math.cos(q.yaw) * q.v, w: 0 });
const give = (q, m) => { if (q.body) Object.assign(q.body, m); else if (q.vel) { q.vel.x = m.vx; q.vel.z = m.vz; q.whirl = m.w; } };
/** They meet. Returns { speed: how fast they came together, a, b: how much each was thrown off its course, both in m/s }, or null if they are already parting. */
export function strike(a, b, hit, still = false) {
  const A = motion(a), B = motion(b), ma = massOf(a), mb = still ? 1e7 : massOf(b), Ia = inertia(a), Ib = still ? 1e8 : inertia(b), ax = hit.x - a.pos.x, az = hit.z - a.pos.z, bx = hit.x - b.pos.x, bz = hit.z - b.pos.z;
  const rx = A.vx + A.w * az - B.vx - B.w * bz, rz = A.vz - A.w * ax - B.vz + B.w * bx, into = rx * hit.nx + rz * hit.nz; if (into <= 0) return null;
  const turn = (x, z, nx, nz) => z * nx - x * nz, ta = turn(ax, az, hit.nx, hit.nz), tb = turn(bx, bz, hit.nx, hit.nz), e = into > 3 ? 0.12 : 0.02, j = ((1 + e) * into) / (1 / ma + 1 / mb + (ta * ta) / Ia + (tb * tb) / Ib);
  const tx = -hit.nz, tz = hit.nx, slide = rx * tx + rz * tz, f = clamp((slide * 0.5) / (1 / ma + 1 / mb), -0.35 * j, 0.35 * j), px = hit.nx * j + tx * f, pz = hit.nz * j + tz * f, wa = (az * px - ax * pz) / Ia, wb = (bz * px - bx * pz) / Ib;
  give(a, { vx: A.vx - px / ma, vz: A.vz - pz / ma, w: clamp(A.w - wa, -5, 5) }); if (!still) give(b, { vx: B.vx + px / mb, vz: B.vz + pz / mb, w: clamp(B.w + wb, -5, 5) }); return { speed: into, a: Math.hypot(px, pz) / ma, b: Math.hypot(px, pz) / mb };
}
const apart = (a, b, hit, still) => { const ma = massOf(a), mb = still ? 1e9 : massOf(b), k = mb / (ma + mb); a.pos.x -= hit.nx * hit.d * k; a.pos.z -= hit.nz * hit.d * k; b.pos.x += hit.nx * hit.d * (1 - k); b.pos.z += hit.nz * hit.d * (1 - k); };

export class Crash {
  constructor(col) { this.col = col; this.falls = []; this.cues = []; this.shoved = new Set(); this.bare = new Set(); this.made = 0; }
  clear() { this.falls.length = 0; this.cues.length = 0; this.shoved.clear(); this.bare.clear(); }
  /** A car on its rails comes off them: from here on it slides, spins and stops by itself. */
  loosen(q) { if (q.body) return; q.body = { vx: Math.sin(q.yaw) * q.v, vz: Math.cos(q.yaw) * q.v, w: 0, t: 0, still: 0 }; q.turn = null; q.held = 0; }
  /** How badly something is damaged, 0 to 1. */
  /** What he drives is built to last: it takes many knocks before it needs a spanner. */
  #dent(v, n) { v.dent = clamp((v.dent ?? 0) + n * (v.vel ? 0.25 : 1), 0, 1); }

  /** w: { ride, traffic, parked: everything that has wheels and is not traffic, crowd, citizens, hero: { pos, on foot }, wet, pos, spare(q): somebody who must not be hit } */
  update(dt, w) {
    const T = w.traffic.list, near = (q, r) => Math.abs(q.pos.x - w.pos.x) < r && Math.abs(q.pos.z - w.pos.z) < r, loose = T.filter((q) => q.body), me = w.ride && !w.ride.chauffeur && !w.ride.spec.boat ? w.ride : null, movers = [...(w.ride && !w.ride.chauffeur ? [w.ride] : []), ...(w.hunters ?? []), ...this.shoved], done = new Set();
    // What stands near a car that is being driven is a thing with a weight, not a wall.
    for (const v of w.parked) { const close = me && v !== me && !v.moving && !v.home?.stock && !v.spec.boat && Math.abs(v.pos.x - me.pos.x) < 10 && Math.abs(v.pos.z - me.pos.z) < 10; if (close && !this.bare.has(v)) { this.bare.add(v); v.block(false); } } for (const v of this.bare) if (!me || v === me || !w.parked.includes(v) || Math.abs(v.pos.x - me.pos.x) > 13 || Math.abs(v.pos.z - me.pos.z) > 13) { this.bare.delete(v); if (v !== w.ride && !v.moving && !this.shoved.has(v) && w.parked.includes(v)) v.block(true); }
    for (const a of [...movers, ...loose]) for (const b of [...T, ...w.parked]) {
      if (a === b || done.has(b) || (b.vel && (b === w.ride || (b.moving && !b.hunts))) || Math.abs(a.pos.x - b.pos.x) > 11 || Math.abs(a.pos.z - b.pos.z) > 11) continue; const hit = meet(a, b); if (!hit) continue;
      const solid = !!b.home?.stock || !!b.spec.boat, was = Math.hypot(motion(a).vx, motion(a).vz); if (!b.vel && !b.body) { const m = motion(b), s = (motion(a).vx - m.vx) * hit.nx + (motion(a).vz - m.vz) * hit.nz; if (s > 1.3 || b.state === 'wreck') this.loosen(b); } else if (b.vel && b !== w.ride && !b.hunts && !solid && was > 0.6 && !this.shoved.has(b)) { b.block(false); this.shoved.add(b); }
      const s = strike(a, b, hit, solid); apart(a, b, hit, solid || (!b.vel && !b.body)); if (s && s.speed > 0.8) this.#blow(a, b, hit, s, w);
    }
    for (const q of loose) done.add(q), this.#slide(q, dt, w);
    for (const v of this.shoved) { if (v === w.ride || !w.parked.includes(v)) { this.shoved.delete(v); continue; } v.update(dt, { gas: 0, steer: 0, hand: true, wet: w.wet }); if (Math.hypot(v.vel.x, v.vel.z) < 0.12 && Math.abs(v.whirl ?? 0) < 0.1) { v.vel.x = v.vel.z = v.v = v.whirl = 0; v.settle(); if (this.bare.has(v)) v.block(false); this.shoved.delete(v); } }
    const list = [...movers.map((v) => [v, v.vel.x, v.vel.z]), ...loose.filter((q) => q.body).map((q) => [q, q.body.vx, q.body.vz])].filter(([, x, z]) => x * x + z * z > 1.4); if (list.length) { this.#people(w.crowd, list, dt, w); if (w.citizens) this.#people(w.citizens, list, dt, w); if (w.town) this.#people(w.town, list, dt, w); if (w.hero) this.#onFoot(w.hero, list); for (const f of w.fighters ?? []) this.#fighter(f, list, w); }
    if (w.hero) { const go = T.filter((q) => !q.body && q.v > 3 && Math.abs(q.pos.x - w.hero.pos.x) < 7 && Math.abs(q.pos.z - w.hero.pos.z) < 7).map((q) => [q, Math.sin(q.yaw) * q.v, Math.cos(q.yaw) * q.v]); if (go.length) this.#onFoot(w.hero, go); }
    for (const f of this.falls) this.#fall(f, dt); this.falls = this.falls.filter((f) => !f.gone && near(f, 95) && !(f.t > 45 && w.cam && ((f.pos.x - w.cam.x) * w.cam.fx + (f.pos.z - w.cam.z) * w.cam.fz < -3 || f.t > 150)));
  }
  #blow(a, b, hit, s, w) {
    const mine = a === w.ride || b === w.ride, y = a.pos.y + 0.6; for (const [v, d] of [[a, s.a], [b, s.b]]) { const n = Math.max(0, d - 1.6) * 0.036 + Math.max(0, s.speed - 3) * 0.012; this.#dent(v, n); if (!v.vel && v.body) { if (v.spec.wheels === 2 && d > 2.2) this.#unseat(v, mine); else if (s.speed > HARD.wreck || (v.dent ?? 0) >= 1) v.wrecked = true; } }
    this.cues.push({ type: 'crash', speed: s.speed, x: hit.x, y, z: hit.z, mine, felt: a === w.ride ? s.a : b === w.ride ? s.b : 0, other: a === w.ride ? b : a, nx: hit.nx * (a === w.ride ? -1 : 1), nz: hit.nz * (a === w.ride ? -1 : 1) });
  }
  /** Whoever was on it is not on it any more. */
  #unseat(q, mine) { if (q.state === 'left') return; const B = q.body, v = Math.hypot(B.vx, B.vz); q.state = 'left'; q.wrecked = true; q.fallen = q.fallen || (this.made % 2 ? 1 : -1); this.throw({ kind: q.who, tone: q.tone, tall: 1, dye: 0, role: 'neighbour', pos: { x: q.pos.x, y: q.pos.y + 0.7, z: q.pos.z }, yaw: q.yaw }, B.vx, B.vz, v > HARD.kill + 2); this.cues.push({ type: 'person', dead: v > HARD.kill + 2, speed: v, x: q.pos.x, y: q.pos.y, z: q.pos.z, mine, role: 'neighbour' }); }
  /** Off the road and out of the driver's hands: tyres across the way they roll, and whatever is in the way. */
  #slide(q, dt, w) {
    const B = q.body, mu = 1 - 0.42 * (w.wet ?? 0), down = q.state === 'left' && q.spec.wheels === 2, s = Math.sin(q.yaw), k = Math.cos(q.yaw); let f = B.vx * s + B.vz * k, l = B.vx * k - B.vz * s; f -= Math.sign(f) * Math.min(Math.abs(f), (down ? 5 : 5.8) * mu * dt); l -= Math.sign(l) * Math.min(Math.abs(l), (down ? 5 : 8) * mu * dt); B.vx = s * f + k * l; B.vz = k * f - s * l; B.w *= 1 - damp(2.4 * mu, dt); B.t += dt;
    const v = Math.hypot(B.vx, B.vz), n = Math.max(1, Math.ceil((v * dt) / 0.2)); for (let i = 0; i < n; i++) { q.pos.x += (B.vx * dt) / n; q.pos.z += (B.vz * dt) / n; for (const [a, r] of q.spec.discs) { const c = { x: q.pos.x + Math.sin(q.yaw) * a, z: q.pos.z + Math.cos(q.yaw) * a }, o = { ...c }, l = smash(this.col, c.x, c.z, r + 0.05, q.pos.y + 0.35, q.pos.y + 1.4, B.vx, B.vz, massOf(q), q.spec.wheels === 2); if (l) { const g = Math.max(0.2, 1 - l / (Math.hypot(B.vx, B.vz) || 1)); B.vx *= g; B.vz *= g; this.#dent(q, l * 0.05); } if (!this.col.resolve(o, r, q.pos.y + 0.35, q.pos.y + 1.4, null, true)) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d < 1e-4) continue; q.pos.x += dx; q.pos.z += dz; const into = (B.vx * dx + B.vz * dz) / d; if (into < 0) { B.vx -= (dx / d) * into * 1.1; B.vz -= (dz / d) * into * 1.1; B.w = clamp(B.w + ((dx * k - dz * s) / d) * a * -into * 0.12, -4, 4); if (into < -2) { this.#dent(q, -into * 0.03); this.cues.push({ type: 'crash', speed: -into, x: o.x, y: q.pos.y + 0.6, z: o.z, mine: false, felt: 0, other: q }); } } } }
    q.yaw = wrapAngle(q.yaw + B.w * dt); q.v = f; q.spin += (f * dt) / 0.32; q.pos.y += (this.col.floor(q.pos.x, q.pos.z, 0.2, q.pos.y + 0.4) - q.pos.y) * damp(14, dt); q.skids = Math.abs(l) > 1.2 || (v > 4 && Math.abs(B.w) > 0.6); q.lean = (q.lean ?? 0) + ((down ? q.fallen * 1.38 : clamp(l * 0.03, -0.12, 0.12)) - (q.lean ?? 0)) * damp(down ? 5 : 8, dt);
    B.still = v < 0.25 && Math.abs(B.w) < 0.2 ? B.still + dt : 0; if (B.still > (q.wrecked ? 0.4 : 1.6)) { q.body = null; q.v = 0; q.skids = false; if (down) return; if (q.wrecked) { q.state = 'wreck'; q.gone = 0; } else if (!w.traffic.rejoin(q)) { q.state = 'wreck'; } }
  }
  /** People in the way. */
  #people(from, list, dt, w) {
    const L = from.list; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.gone) continue; for (const [v, vx, vz] of list) {
      const dx = q.pos.x - v.pos.x, dz = q.pos.z - v.pos.z; if (Math.abs(dx) > 26 || Math.abs(dz) > 26 || Math.abs(q.pos.y - v.pos.y) > 1.6) continue; const sp = Math.hypot(vx, vz), ux = vx / sp, uz = vz / sp, along = dx * ux + dz * uz, off = dx * uz - dz * ux, half = v.spec.discs[0][1], end = v.spec.discs[0][0] + half;
      if (KIDS.has(q.kind)) { // a child sees it first, always, and is out of the way before it comes
        const m = half + 1.5; if (along > -end - 0.5 && along < end + 2 + sp * 1.3 && Math.abs(off) < m) { const s = (q.leap ||= off < 0 ? -1 : 1), k = Math.min(m - off * s, Math.max(5.5, ((m - off * s) * sp) / Math.max(0.6, along - end)) * dt); q.pos.x += uz * s * k; q.pos.z -= ux * s * k; q.fear = Math.max(q.fear, 3); q.leapt = 0.4; q.lead = null; } else if ((q.leapt = (q.leapt ?? 0) - dt) < 0) q.leap = 0;
        for (const [a, r] of v.spec.discs) { const ex = q.pos.x - v.pos.x - Math.sin(v.yaw) * a, ez = q.pos.z - v.pos.z - Math.cos(v.yaw) * a, e = Math.hypot(ex, ez), n = r + 0.5; if (e < n) { q.pos.x += ((e > 0.01 ? ex / e : uz)) * (n - e); q.pos.z += ((e > 0.01 ? ez / e : -ux)) * (n - e); } } continue; }
      if (sp < HARD.shove || along < -end - 1 || along > end + 1) continue; let touch = false; for (const [a, r] of v.spec.discs) if (Math.hypot(q.pos.x - v.pos.x - Math.sin(v.yaw) * a, q.pos.z - v.pos.z - Math.cos(v.yaw) * a) < r + 0.24) { touch = true; break; } if (!touch) continue;
      if (w.spare?.(q)) { q.pos.x += uz * Math.sign(off || 1) * 0.4; q.pos.z -= ux * Math.sign(off || 1) * 0.4; continue; } const dead = sp > HARD.kill; L.splice(i, 1); if (q.key) { from.by.delete(q.key); (from.lost ??= new Map()).set(q.key, from.t + (dead ? 1400 : 120)); } q.gone = true;
      const side = Math.sign(off || 1) * Math.min(2.4, Math.abs(off) * 1.6); this.throw(q, vx * 0.82 + uz * side, vz * 0.82 - ux * side, dead); const m = massOf(v), k = m / (m + 75); if (v.vel) { v.vel.x *= k; v.vel.z *= k; if (v.spec.wheels === 2) v.whirl = (v.whirl ?? 0) + Math.sign(off || 1) * Math.min(0.5, sp * 0.03); this.#dent(v, sp * 0.004); } else if (v.body) { v.body.vx *= k; v.body.vz *= k; }
      this.cues.push({ type: 'person', dead, speed: sp, x: q.pos.x, y: q.pos.y, z: q.pos.z, mine: v === w.ride, role: q.role, q }); break; } }
  }
  #onFoot(h, list) { if ((this.sore = (this.sore ?? 0) - 0.02) > 0) return; for (const [v, vx, vz] of list) { const sp = Math.hypot(vx, vz); if (sp < 3 || Math.abs(h.pos.y - v.pos.y) > 1.3) continue; for (const [a, r] of v.spec.discs) if (Math.hypot(h.pos.x - v.pos.x - Math.sin(v.yaw) * a, h.pos.z - v.pos.z - Math.cos(v.yaw) * a) < r + 0.34) { this.sore = 1.2; this.cues.push({ type: 'me', speed: sp, x: v.pos.x, y: v.pos.y, z: v.pos.z }); return; } } }
  /** Somebody who is in the middle of a fight, and in the middle of the road. */
  #fighter(f, list, w) { if (f.down || f.gone) return; for (const [v, vx, vz] of list) { const sp = Math.hypot(vx, vz); if (sp < 3 || Math.abs(f.pos.y - v.pos.y) > 1.3) continue; for (const [a, r] of v.spec.discs) if (Math.hypot(f.pos.x - v.pos.x - Math.sin(v.yaw) * a, f.pos.z - v.pos.z - Math.cos(v.yaw) * a) < r + 0.32) { this.cues.push({ type: 'foe', f, speed: sp, x: v.pos.x, z: v.pos.z, y: v.pos.y, mine: v === w.ride }); return; } } }

  /** Somebody goes down for a reason that has no wheels: a shot, a blast. Never a child. from: { list, by } they belong to. */
  drop(q, from, vx, vz, dead) { if (KIDS.has(q.kind) || q.gone) return null; const i = from.list.indexOf(q); if (i >= 0) from.list.splice(i, 1); if (q.key && from.by) { from.by.delete(q.key); (from.lost ??= new Map()).set(q.key, from.t + (dead ? 1400 : 120)); } q.gone = true; const f = this.throw(q, vx, vz, dead); f.vy *= 0.5; return f; }

  // ------------------------------------------------------------------ the fall
  /** Somebody leaves the ground. */
  throw(q, vx, vz, dead) { const v = Math.hypot(vx, vz), f = { id: ++this.made, kind: q.kind, role: q.role, top: q.top ?? null, low: q.low ?? null, tone: q.tone ?? 1, tall: q.tall ?? 1, dye: q.dye ?? 0, hat: null, pos: { ...q.pos }, vx, vz, vy: Math.min(5.2, 0.7 + v * 0.24), yaw: Math.atan2(-vx, -vz), turn: clamp((this.made % 3) - 1, -1, 1) * Math.min(3, v * 0.2), flips: v > 13 ? 1 : 0, t: 0, down: 0, lie: 0, dead, from: { ...q } }; this.falls.push(f); while (this.falls.length > 14) this.falls.shift(); return f; }
  /** The physics has them. All that is left to do here is to count. */
  #limp(f, dt) { f.t += dt; if (!f.down) { if (f.rag.low) { f.down = 1e-3; f.lie = 1; this.cues.push({ type: 'land', speed: 3 + Math.hypot(f.vx, f.vz) * 0.4, x: f.pos.x, y: f.pos.y, z: f.pos.z }); } } else f.down += dt; if (!f.dead && f.down > 4) { if (!f.up) f.yaw = f.rag.rise().yaw; f.up = Math.min(1, (f.up ?? 0) + dt / 1.5); } if (f.up >= 1) { f.gone = true; this.cues.push({ type: 'up', f }); } }
  #fall(f, dt) {
    if (f.rag) return this.#limp(f, dt);
    f.t += dt; const p = f.pos, ground = this.col.floor(p.x, p.z, 0.15, p.y + 0.5); if (!f.down) { f.vy -= 9.8 * dt; p.y += f.vy * dt; f.yaw = wrapAngle(f.yaw + f.turn * dt); if (p.y <= ground && f.vy < 0) { p.y = ground; f.down = 1e-3; f.fell = -f.vy; this.cues.push({ type: 'land', speed: f.fell + Math.hypot(f.vx, f.vz) * 0.2, x: p.x, y: p.y, z: p.z }); } } else { f.down += dt; const v = Math.hypot(f.vx, f.vz), k = v > 0 ? Math.max(0, v - 6.2 * dt) / v : 0; f.vx *= k; f.vz *= k; p.y += (Math.max(ground, p.y - 3) - p.y) * damp(14, dt); }
    if (f.vx || f.vz) { p.x += f.vx * dt; p.z += f.vz * dt; const x = p.x, z = p.z; if (this.col.resolve(p, 0.3, p.y + 0.35, p.y + 1.2)) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, i = (f.vx * dx + f.vz * dz) / d; if (i < 0) { f.vx -= (dx / d) * i * 1.15; f.vz -= (dz / d) * i * 1.15; } } }
    f.lie = Math.min(1, f.lie + dt * (f.down ? 3.2 : 1.1)); if (!f.dead && f.down > 4) f.up = Math.min(1, (f.up ?? 0) + dt / 1.1); if (f.up >= 1) { f.gone = true; this.cues.push({ type: 'up', f }); }
  }
}
export { BODY };
