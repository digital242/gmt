// One car and one motorbike. Forgiving arcade handling on the real collision world. Pure logic: no rendering, no DOM.
import { smash } from '../world/brittle.js';
import { massOf } from './crash.js';
import { clamp, damp, wrapAngle } from '../core/math.js';
import { BIKES } from './bike-data.js';
import { CARS } from './car-data.js';
import { GIFTS, SPORTS, STREET } from './car-plan.js';
import { RIDES } from './machines.js';
import { NAMES } from './names.js';
import { SEA, ashore, shore } from '../world/atlas.js';
import { groundHeight, waterAt } from '../world/layout.js';

export const SPEC = {
  // discs: [distance ahead of the middle, radius] of the circles that stand in for the body.
  car: { name: 'Maharani', wheels: 4, discs: [[1.62, 0.93], [0.55, 0.95], [-0.55, 0.95], [-1.6, 0.93]], low: 0.3, high: 1.4, base: 2.96, track: 1.5, accel: 7.2, brake: 15, top: 19, reverse: 6, steer: 0.74, grip: 7.5, slide: 1.7, exit: [1.45, 3.0], reach: [3.1, 2.4], boxes: [[1.9, 0.8, 0.96], [0.95, 0.85, 0.96], [0.1, 0.85, 1.46], [-0.75, 0.85, 1.46], [-1.75, 0.85, 0.98]] },
  bike: { name: 'Bijlee', wheels: 2, discs: [[0.72, 0.36], [0, 0.38], [-0.7, 0.36]], low: 0.3, climb: 0.66, high: 1.2, base: 1.42, track: 0.1, accel: 8.6, brake: 14, top: 22, reverse: 2.2, steer: 0.6, grip: 10, slide: 3, exit: [0.75, 1.5], reach: [1.9, 1.7], boxes: [[0.7, 0.33, 0.78], [0.05, 0.36, 0.9], [-0.65, 0.33, 0.8]] },
};
Object.assign(SPEC, {
  rickshaw: { name: 'Auto-rickshaw', wheels: 3, discs: [[0.82, 0.5], [0, 0.64], [-0.66, 0.66]], low: 0.26, high: 1.7, base: 1.9, track: 1.2, accel: 5.6, brake: 12, top: 13.5, reverse: 3, steer: 0.72, grip: 9, slide: 2.2, exit: [1.2, 2.2], reach: [2.1, 1.7], boxes: [[0.8, 0.5, 1.2], [0.1, 0.62, 1.95], [-0.66, 0.66, 1.95]] },
  wagon: { name: 'Tempo', wheels: 4, discs: [[1.32, 0.84], [0.44, 0.88], [-0.44, 0.88], [-1.2, 0.88]], low: 0.34, high: 1.9, base: 2.75, track: 1.4, accel: 6, brake: 13, top: 16, reverse: 5, steer: 0.68, grip: 8, slide: 1.9, exit: [1.42, 2.8], reach: [3, 2.3], boxes: [[1.4, 0.8, 2.05], [0.4, 0.86, 1.1], [-0.5, 0.86, 1.1], [-1.2, 0.86, 1.1]] },
});
SPEC.van = { ...SPEC.wagon, name: 'Delivery van', accel: 5.4, top: 15, high: 2.05, boxes: SPEC.wagon.boxes.map(([a, r]) => [a, r, 2.1]) };
// What the city drives.
Object.assign(SPEC, {
  bus: { name: 'City bus', wheels: 4, discs: [[4, 1.12], [2.4, 1.2], [0.8, 1.2], [-0.8, 1.2], [-2.4, 1.2], [-3.95, 1.12]], low: 0.42, high: 3, base: 5.6, track: 2.1, accel: 4.2, brake: 11, top: 15, reverse: 4, steer: 0.62, grip: 9, slide: 2.4, exit: [1.9, 5.6], reach: [5.4, 2.6], boxes: [[4, 1.15, 3], [2.4, 1.2, 3], [0.8, 1.2, 3], [-0.8, 1.2, 3], [-2.4, 1.2, 3], [-4, 1.15, 3]] },
});
/** The measurements of a car as Blender made it, and how it goes. */
function carSpec(id, q) { const D = CARS[id], [t, n] = D.ends, r = D.W * 0.98, a0 = n - r * 0.76, a1 = t + r * 0.76, N = Math.max(4, Math.round((a0 - a1) / 1.05) + 1), flat = D.high < 1.3, tall = D.high > 1.55, at = Array.from({ length: N }, (_, i) => a0 + ((a1 - a0) * i) / (N - 1)); return { wheels: 4, discs: at.map((a) => [a, r]), low: q.mud ? 0.42 : flat ? 0.24 : 0.3, high: Math.max(1.1, D.high - 0.05), base: D.Z[0] - D.Z[1], track: D.track * 2, brake: 14, reverse: 6, steer: D.Z[0] > 2 ? 0.62 : 0.72, grip: 8, slide: 1.8, exit: [D.W + 0.52, n - 0 > -t ? n + 0.75 : 0.75 - t], reach: [Math.max(n, -t) + 0.62, D.W + 1.38], boxes: at.map((a, i) => [a, r * 0.95, i === 0 ? D.high * (tall ? 0.64 : 0.66) : i === N - 1 && !tall ? D.high * 0.8 : D.high]), ...q }; }
Object.assign(SPEC, { hatch: carSpec('chhota', { accel: 7.2, top: 18.5 }), taxi: carSpec('nagar', { accel: 6.8, top: 18 }), saloon: carSpec('safed', { accel: 8.4, top: 22, brake: 16 }), jeep: carSpec('jangli', { accel: 7.4, top: 19, grip: 7.5, mud: true }), police: carSpec('nagar', { accel: 9, top: 24, grip: 9, brake: 16 }) });
for (const q of STREET) SPEC[q.id] = carSpec(q.id, { accel: q.accel, top: q.top });
for (const q of SPORTS) SPEC[q.id] = carSpec(q.id, { sport: true, solo: !!q.solo, accel: q.accel, top: 42, brake: 24, reverse: 8, steer: 0.64, grip: 11, slide: 2, ...(q.solo && { formula: true, top: 62, brake: 46, grip: 26, slide: 6, hold: 2.7, steer: 0.6 }) }); // the four with open wheels: air presses them to the road
for (const q of GIFTS) SPEC[q.id] = q.mud ? carSpec(q.id, { accel: q.accel, top: q.top, brake: 17, reverse: 7, grip: 9.5, mud: true, climb: 0.7 }) : { ...SPEC.kaal, ...carSpec(q.id, { sport: true, accel: q.accel, top: 42, brake: 25, reverse: 8, steer: 0.64, grip: 11.5, slide: 2 }) };
for (const q of RIDES) { const D = BIKES[q.id], [f, r] = D.Z, base = f - r, wide = q.quad ? 0.56 : 0.35; SPEC[q.id] = { ...SPEC.bike, name: q.name, made: true, fierce: !!q.fierce, quad: !!q.quad, accel: q.accel, top: q.top, steer: q.steer, brake: q.accel > 10 ? 16 : 13, base, track: q.quad ? 0.84 : 0.1, reverse: q.quad ? 4 : 2.2, low: q.mud ? 0.4 : 0.3, grip: q.mud ? 9 : 10.5, discs: [[f, wide], [(f + r) / 2, wide + 0.02], [r, wide]], exit: [q.quad ? 1 : 0.8, base * 0.5 + 0.85], reach: [base * 0.5 + 1.2, q.quad ? 1.9 : 1.7], boxes: [[f - 0.04, wide - 0.02, 0.8], [(f + r) / 2, wide + 0.01, 0.92], [r + 0.03, wide - 0.02, 0.82]] }; }
for (const [kind, q] of Object.entries(SPEC)) if (NAMES[kind]) q.name = NAMES[kind][0];
export const CENTRE = 9.8; const smoothstep = (s) => { const t = clamp((s - 0.06) / 0.2, 0, 1); return t * t * (3 - 2 * t); };
/** How hard tyres can hold on sideways, dry and wet, in m/s². Ask for more and they let go. HARDER: what the right foot can still add. */
/** Flat out, in metres a second: a sports car does about 400 km/h, a super bike 250, an ordinary bike or car 120. Nothing goes that fast unless it is pushed. */
export const KMH = (v) => v / 3.6, FLAT = { super: KMH(250), police: KMH(190), scooter: KMH(90), rickshaw: KMH(62), wagon: KMH(95), van: KMH(95), vintage: KMH(105), bus: KMH(80), ambulance: KMH(130), damkal: KMH(105), ...Object.fromEntries([...RIDES, ...SPORTS, ...GIFTS].map((q) => [q.id, KMH(q.flat)])) };
export const TYRES = { four: 17, two: 15.5, wet: 0.42 }, HARDER = { top: 1.38, accel: 1.18 };

/** How well tyres hold on tarmac and on earth, as a share of the weight on them. The angle at which they let go is the arc tangent: 43 degrees on a dry road, 32 on grass, less in the rain. */
export const GRIP = { road: 0.94, earth: 0.62, mud: 0.92, track: 1.1, hoof: 1.2 };

export class Vehicle {
  constructor(kind, col, x, z, yaw, key = kind) {
    this.kind = kind; this.key = key; this.spec = SPEC[kind]; this.col = col; this.pos = { x, y: groundHeight(x, z), z }; this.vel = { x: 0, z: 0 }; this.yaw = yaw; this.vy = 0; this.steer = 0; this.lean = 0; this.pitch = 0; this.roll = 0; this.dive = 0; this.spin = 0; this.v = 0; this.turn = 0; this.gas = 0; this.hit = 0; this.air = 0; this.driven = false; this.whirl = 0; this.dent = 0; this.over = 0;
    this.settle(0.45); // on the ground, and not on top of whatever happens to stand there
  }
  get dir() { return { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; }
  /** A point given as metres ahead and metres to the left of the middle. */
  at(ahead, left = 0) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { x: this.pos.x + s * ahead + c * left, z: this.pos.z + c * ahead - s * left }; }

  #ground(max) { // height and tilt of the surface under the wheels. pitch: nose down is positive. roll: left side up is positive
    const { base, track } = this.spec, r = 0.08, f = [], h = base / 2, t = track / 2; for (const [a, l] of [[h, t], [h, -t], [-h, t], [-h, -t]]) { const q = this.at(a, l); f.push(this.col.floor(q.x, q.z, r, max + Math.abs(a) * (this.spec.climb ?? 0))); }
    /* over a brow the belly would be in the ground: up it goes */ const m = track > 0.5 ? this.col.floor(this.pos.x, this.pos.z, r, max) - 0.15 : -Infinity;
    let y = Math.max(m, (f[0] + f[1] + f[2] + f[3]) / 4), pitch = Math.atan2((f[2] + f[3] - f[0] - f[1]) / 2, base);
    /* what sticks out past the wheels must not go into the hill at the foot of a slope: it lifts on the other axle */ const D = this.spec.discs; if (track > 0.5 && !this.spec.boat && Math.abs(pitch) < 1) for (const [d, w] of [D[0], D[D.length - 1]]) { const o = d + Math.sign(d) * w * 0.7, over = Math.abs(o) - h; if (over < 0.25) continue; const q = this.at(o), g = this.col.floor(q.x, q.z, r, max + Math.abs(o) * 0.5) - (y - o * Math.tan(pitch)) - 0.14; if (g > 0 && g < 1.5) { const a = Math.atan(g / (Math.abs(o) + h)); pitch -= Math.sign(o) * a; y += Math.tan(a) * h; } }
    return { y, pitch, roll: track > 0.5 ? Math.atan2((f[0] + f[2] - f[1] - f[3]) / 2, track) : 0 };
  }
  settle(step = 1) { this.block(false); const g = this.#ground(this.pos.y + step); this.pos.y = g.y; this.pitch = g.pitch; this.roll = g.roll; this.vy = 0; this.block(true); }
  /** A parked vehicle is as solid as a wall. The one being driven is not in its own way. */
  block(on) { if (!on) return this.col.remove(this.key); this.col.add(this.key, this.spec.boxes.map(([a, r, h]) => { const q = this.at(a); return { x0: q.x - r, x1: q.x + r, z0: q.z - r, z1: q.z + r, y0: this.pos.y - 0.5, y1: this.pos.y + h, soft: true, sheer: true }; })); }

  /** How far a person is from the body, for the "get in" prompt. */
  near(p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = Math.abs(dx * s + dz * c), l = Math.abs(dx * c - dz * s), [ra, rl] = this.spec.reach; return a < ra && l < rl && Math.abs(p.y - this.pos.y) < 1.7 ? Math.max(a / ra, l / rl) : Infinity; }
  /** A clear place to stand beside it: driver's side first, then the other side, the back and the front. `taken` is where somebody already stands. */
  exit(taken) {
    const [side, end] = this.spec.exit; for (const [a, l] of [[0.1, -side], [0.1, side], [-0.9, -side], [-0.9, side], [1.2, -side], [1.2, side], [-end, 0], [end, 0]]) for (const k of [1, 1.25]) {
      const q = this.at(a * (l ? 1 : k), l * k), m = this.at(a * (l ? 1 : 0.86), l * 0.72), y = this.col.floor(q.x, q.z, 0.2, this.pos.y + 0.5); const lie = this.pos.y - a * Math.tan(this.pitch) + l * k * Math.tan(this.roll); if (Math.min(Math.abs(y - this.pos.y), Math.abs(y - lie)) < 0.6 && !(taken && Math.hypot(taken.x - q.x, taken.z - q.z) < 0.95) && !this.col.blocked(q.x, q.z, 0.32, y + 0.43, y + 1.76) && !this.col.blocked(m.x, m.z, 0.15, y + 0.5, y + 1.5)) return { ...q, y }; }
    return null;
  }

  /** drive: {gas -1..1 (negative brakes, then reverses), steer -1..1 (positive is right), hand, limit (top speed allowed right now), push (flat out), wet 0..1} */
  update(dt, drive) {
    const S = this.spec, f = this.dir, l = { x: f.z, z: -f.x }; let v = this.vel.x * f.x + this.vel.z * f.z, side = this.vel.x * l.x + this.vel.z * l.z; const wet = drive.wet ?? 0, dead = this.dent >= 1, top = (drive.push && !S.boat ? Math.max(S.top, FLAT[this.kind] ?? KMH(120)) : S.top) * (1 - 0.4 * this.dent * this.dent), pull = S.accel * (drive.push ? HARDER.accel : 1) * (1 - 0.45 * this.dent), hold = (S.wheels === 2 ? TYRES.two : TYRES.four) * (S.hold ?? 1) * (1 - TYRES.wet * wet); const v0 = v, g = dead ? Math.min(0, drive.gas) : drive.hand && this.air <= 0 ? Math.min(drive.gas, 0.35) : drive.gas; this.gas = Math.max(0, g); this.hit = 0;
    // A hill: the weight pulls down it, and what engine and brakes can do about that ends where the tyres let go.
    const sin = Math.sin(this.pitch), hill = smoothstep(Math.abs(sin)), loose = drive.loose ?? 0, mu = S.tank ? GRIP.track : S.alive ? GRIP.hoof : S.boat ? 9 : GRIP.road + ((S.mud ? GRIP.mud : GRIP.earth) - GRIP.road) * loose, bite = mu * CENTRE * Math.cos(this.pitch) * Math.cos(this.roll) * (1 - (0.22 + 0.16 * loose) * wet), cap = (a) => a + (Math.min(a, bite) - a) * hill;
    if (this.air <= 0) {
      if (g > 0.02) v = v < -0.3 ? Math.min(0, v + cap(S.brake) * dt) : v + cap(pull * g) * Math.max(v > S.top * 1.02 && !drive.push ? -0.35 : 0, 1 - (v / top) ** 2) * dt;
      else if (g < -0.02) v = v > 0.4 ? Math.max(0, v - cap(S.brake * (1 - 0.45 * wet) * -g) * dt) : Math.max(Math.min(v, -S.reverse), v - cap(S.accel * 0.6 * -g) * dt);
      // The weight first, then what holds against it: on anything steeper than about seven degrees a car that is let go rolls away.
      const stay = drive.hand ? cap(8) : 0, drag = (Math.abs(g) > 0.02 ? 0 : 1.3 + Math.abs(v) * 0.16) + stay, held = Math.abs(g) > 0.02 && !drive.hand ? 0 : drag; v += S.boat ? 0 : CENTRE * sin * dt; v -= Math.sign(v) * Math.min(Math.abs(v), held * dt);
      const lean = Math.sin(this.roll), slip = Math.abs(lean) * CENTRE - bite; if (slip > 0) side -= Math.sign(lean) * slip * dt * 2;
      if (drive.limit !== undefined && v > drive.limit) v = Math.max(drive.limit, v - S.brake * 1.5 * dt);                        // the driver brakes for people without being asked
      side *= 1 - damp((drive.hand && Math.abs(v) > 4 ? S.slide : S.grip) * (1 - 0.55 * this.over) * (Math.abs(this.whirl) > 0.5 ? 0.3 : 1) * (1 - 0.35 * wet), dt);
    }
    const want = drive.steer * S.steer / (1 + (Math.abs(v) / 10) ** 1.4); this.steer += (want - this.steer) * damp(Math.abs(want) < Math.abs(this.steer) ? 9 : 5.5, dt);
    this.turn = this.air > 0 ? this.turn : clamp((-v * Math.tan(this.steer)) / S.base * (S.formula ? 1 + Math.min(0.9, Math.abs(v) / 90) : 1) * (drive.hand && Math.abs(v) > 4 ? 1.5 : 1), -2.4, 2.4);
    // Faster than the tyres can hold: the nose runs wide, the back steps out, and there is nothing to do but wait and brake.
    if (this.air <= 0) { const lat = Math.abs(v * this.turn); const most = hold * (S.formula ? 0.97 : drive.push ? 1.3 : 0.96); if ((S.wheels === 2 || S.formula) && !drive.hand && lat > most) this.turn *= most / lat; /* a rider does not ask for more than that */ const lat2 = Math.abs(v * this.turn); this.lost = this.over > 0.3 && S.wheels === 2 && v > 24 ? (this.lost ?? 0) + dt : 0; if (lat2 > hold && !drive.hand) { const lat = lat2, x = lat / hold; this.over += (Math.min(1, (x - 1) * 1.6) - this.over) * damp(6, dt); this.turn /= x ** 0.8; side -= Math.sign(this.turn) * Math.min(9, lat - hold) * dt * 1.1; if (v > S.top * 1.12) this.whirl += Math.sign(this.turn) * this.over * 2.6 * dt; } else this.over *= 1 - damp(3, dt); }
    this.vel.x = f.x * v + l.x * side; this.vel.z = f.z * v + l.z * side; this.yaw = wrapAngle(this.yaw + (this.turn * (1 - Math.min(0.8, Math.abs(this.whirl) * 0.3)) + this.whirl) * dt); this.whirl *= 1 - damp(this.air > 0 ? 0.3 : 2.4, dt); if (Math.abs(this.whirl) < 0.01) this.whirl = 0;

    // Slices short enough that nothing can be passed through.
    const level = this.air > 0 ? 1 : Math.cos(this.pitch), n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.16)); /* so much of the way goes up or down */ for (let i = 0; i < n; i++) { this.pos.x += (this.vel.x * dt * level) / n; this.pos.z += (this.vel.z * dt * level) / n; this.#push(); }
    if (this.air <= 0 && !S.boat) this.pos.y -= sin * (this.vel.x * f.x + this.vel.z * f.z) * dt; /* along the slope, not after it */

    // The sea lets nobody drive into it: it takes hold of the wheels, lifts, and carries whatever it is back to the sand.
    const w = Math.abs(this.pos.x) > 188 || Math.abs(this.pos.z) > 188 ? waterAt(this.pos.x, this.pos.z, this.pos.y) : -Infinity, deep = w - this.pos.y; this.awash = deep > 0.12 ? deep : 0; if (this.awash) { const k = 1 - damp(Math.min(3.4, deep * 4), dt); this.vel.x *= k; this.vel.z *= k; if (deep > 0.5 && w === SEA && shore(this.pos.x, this.pos.z) < 12) { const q = ashore(this.pos.x, this.pos.z), f = (deep > 1.1 ? 14 : 9) * dt; this.vel.x += q.x * f; this.vel.z += q.z * f; } if (deep > 0.95) { this.pos.y = w - 0.95; this.vy = 0; this.air = 0; } }
    const e = this.#ground(this.pos.y + S.low + 0.03); if (this.awash > 0.9 && e.y < this.pos.y) { this.pitch *= 0.97; this.roll *= 0.97; } else if (this.pos.y > e.y + 0.06 + Math.abs(v) * 0.012) { if (this.air <= 0 && this.pitch < -0.07 && v > 4) this.vy = Math.min(6, -sin * v * 0.6); /* over the top with the speed of the climb */ this.air += dt; this.vy -= 17 * dt; this.pos.y = Math.max(e.y, this.pos.y + this.vy * dt); if (this.pos.y === e.y) { const fell = Math.max(0, -Math.sin(e.pitch) * v - this.vy); /* a slope that falls away with it takes it softly */ this.hit = Math.max(this.hit, fell * 0.4); this.dive += fell * 0.012; this.air = this.vy = 0; } }
    else { this.air = this.vy = 0; this.pos.y = Math.max(e.y - 0.12, this.pos.y + (e.y - this.pos.y) * damp(e.y > this.pos.y ? 26 : 20, dt)); }
    const t = damp(this.air > 0 ? 1.5 : 13 + Math.abs(v) * 1.6, dt); const nose = this.air > 0 ? e.pitch * 0.4 + 0.6 * Math.atan2(-this.vy, Math.max(4, Math.abs(v))) * Math.sign(v || 1) : e.pitch; this.pitch += (nose - this.pitch) * t; this.roll += (e.roll - this.roll) * t; if (this.air <= 0 && !S.boat && !(this.awash > 0.9)) { const k = 0.2 / S.base; this.pitch = clamp(this.pitch, e.pitch - k, e.pitch + k); } /* no wheel deeper than a hand */
    this.v = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw); this.spin += (this.v * dt) / 0.35; const a = clamp((this.v - v0) / dt, -14, 10);
    this.dive += (-a * 0.0036 - this.dive) * damp(7, dt); const tip = clamp(Math.atan((this.v * this.turn) / CENTRE), -0.78, 0.78); this.lean += ((S.wheels === 2 && !S.quad ? tip : -tip * 0.09) - this.lean) * damp(S.wheels === 2 ? Math.max(3.6, 7.5 - Math.abs(this.v) * 0.14) : 6, dt); /* a fast bike is slower to lay over */
    if (S.wheels === 2) { const up = drive.push && g > 0.9 && !S.quad && this.v > 1.5 && this.v < 13 && Math.abs(this.steer) < 0.12 && this.air <= 0 ? (S.accel > 9 ? 0.42 : 0.2) : g < -0.6 && this.v > 9 && this.air <= 0 ? -0.1 : 0; this.rear = (this.rear ?? 0) + (up - (this.rear ?? 0)) * damp(up ? 2.6 : 4.2, dt); }
  }

  /** Carried along a line worked out beforehand, by somebody who knows the way: only the ground under it is felt. */
  glide(x, z, yaw, v, dt) {
    const turn = wrapAngle(yaw - this.yaw) / Math.max(dt, 1e-3); this.vel.x = (x - this.pos.x) / Math.max(dt, 1e-3); this.vel.z = (z - this.pos.z) / Math.max(dt, 1e-3); this.pos.x = x; this.pos.z = z; this.yaw = yaw; const e = this.#ground(this.pos.y + this.spec.low + 0.03), k = damp(14, dt); this.pos.y = Math.max(e.y - 0.12, this.pos.y + (e.y - this.pos.y) * k); this.pitch += (e.pitch - this.pitch) * k; this.roll += (e.roll - this.roll) * k;
    this.dive += (clamp((this.v - v) / Math.max(dt, 1e-3), -6, 6) * 0.0036 - this.dive) * damp(7, dt); this.steer += (clamp((-turn * this.spec.base) / (Math.abs(v) < 0.6 ? 1 : v), -0.6, 0.6) - this.steer) * damp(9, dt); this.v = v; this.spin += (v * dt) / 0.35; this.gas = v > 0.3 ? 0.3 : 0; this.lean *= 1 - damp(6, dt);
  }

  #push() {
    const S = this.spec, hi = this.pos.y + S.high;
    for (const [a, r] of S.discs) { // two wheels can take a flight of steps
      const c = this.at(a), q = { ...c }, lo = (S.climb ? Math.max(this.pos.y, this.col.floor(c.x, c.z, 0.2, this.pos.y + S.low + Math.abs(a) * S.climb)) : this.pos.y) + S.low; if (!S.boat && !S.alive) { const l = smash(this.col, c.x, c.z, r + 0.05, this.pos.y + S.low, hi, this.vel.x, this.vel.z, S.tank ? 40000 : massOf(this), S.wheels === 2); if (l) { const v = Math.hypot(this.vel.x, this.vel.z) || 1, k = Math.max(0.2, 1 - l / v); this.vel.x *= k; this.vel.z *= k; this.whirl = clamp(this.whirl + (Math.random() - 0.5) * l * 0.35, -3, 3); this.hit = Math.max(this.hit, S.tank ? 0.6 : 1.4 + l * 2.2); } } if (!this.col.resolve(q, r, Math.min(lo, this.pos.y + S.low), hi, null, true)) continue; const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); if (d < 1e-5) continue;
      const s = Math.sin(this.yaw), k = Math.cos(this.yaw); this.pos.x += dx; this.pos.z += dz; this.yaw = wrapAngle(this.yaw + clamp(((dx * k - dz * s) * a) / (a * a + 1.4), -0.06, 0.06)); // a glancing blow turns you along the wall
      const nx = dx / d, nz = dz / d, into = this.vel.x * nx + this.vel.z * nz; if (into < 0) { this.vel.x -= nx * into * 1.12; this.vel.z -= nz * into * 1.12; if (into < -4) this.whirl = clamp(this.whirl + ((nx * k - nz * s) * a * -into) * 0.09, -4, 4); this.hit = Math.max(this.hit, -into); }
    }
  }
}
