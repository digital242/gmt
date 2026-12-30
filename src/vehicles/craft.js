// Aeroplanes and helicopters. Both are flown with the same few keys, and both forgive: let go of everything and they fly on level.
// go / slow (power for a plane, forwards and back for a helicopter), turn, up, down. Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { BOUNDS } from '../world/atlas.js';
import { inHouse, under } from '../world/airspace.js';
import { SPEC, Vehicle } from './vehicle.js';

/** air: 'plane' or 'heli'. top: m/s. lift: the speed at which a plane leaves the ground. hull: points that must not touch anything [ahead, left, up, radius].
 *  nose/tail: where the wheels stand. shut: nobody can see who sits inside. eye: where the pilot's eyes are. */
const plane = (o) => ({ wheels: 4, air: 'plane', low: 0.4, brake: 7, reverse: 2, steer: 0.6, grip: 9, slide: 2, far: 900, ...o }), heli = (o) => ({ wheels: 4, air: 'heli', low: 0.3, brake: 7, reverse: 8, steer: 0.6, grip: 3, slide: 2, far: 900, ...o });
const along = (a0, a1, r, h, n = 4) => Array.from({ length: n }, (_, i) => [a0 + ((a1 - a0) * i) / (n - 1), r, h]);
Object.assign(SPEC, {
  sampati: plane({ name: 'Sampati', top: 52, lift: 21, accel: 7, agile: 1.5, high: 2.6, base: 2.4, track: 2.2, hull: [[3.6, 0, 1.2, 0.5], [0, 4.6, 2.3, 0.4], [0, -4.6, 2.3, 0.4], [-3.9, 0, 1.6, 0.5]], discs: [[2.6, 0.7], [1, 0.7], [-1, 0.6], [-3, 0.4]], exit: [1.7, 4.8], reach: [2.6, 2.6], boxes: along(3, -3.6, 0.6, 1.9), eye: [0.32, 1.72, 0.62] }),
  pushpak: plane({ name: 'Pushpak', top: 105, lift: 36, accel: 11, agile: 1.1, high: 4.6, base: 6, track: 3, shut: true, hull: [[8, 0, 1.9, 0.7], [-1, 6.6, 1.5, 0.4], [-1, -6.6, 1.5, 0.4], [-7.4, 0, 4, 0.7]], discs: [[6, 1], [3, 1.1], [0, 1.1], [-4, 1.1]], exit: [2.4, 9.4], reach: [7, 3], boxes: along(6.6, -6, 1.1, 2.9, 7), eye: [0.4, 2.2, 5.9] }),
  vimana: plane({ name: 'Vimana', top: 110, lift: 42, accel: 8, agile: 0.62, high: 9.6, base: 12, track: 5.6, shut: true, far: 1500, hull: [[16.5, 0, 3.6, 1.4], [-2, 14.6, 3.1, 0.6], [-2, -14.6, 3.1, 0.6], [-15.5, 0, 6.8, 1.2]], discs: [[14, 1.7], [9, 1.9], [4, 1.9], [-2, 1.9], [-8, 1.9]], exit: [3.4, 18.6], reach: [15, 4.6], boxes: along(14.6, -12, 1.7, 5.6, 9), eye: [0.55, 4.05, 14] }),
  gajraj: plane({ name: 'Gajraj', top: 104, lift: 44, accel: 6.8, agile: 0.42, high: 15, base: 18, track: 8, shut: true, far: 1800, hull: [[25, 0, 5.6, 2], [-3, 24, 5, 0.8], [-3, -24, 5, 0.8], [-24, 0, 10.5, 1.6]], discs: [[21, 2.6], [13, 2.9], [5, 2.9], [-4, 2.9], [-13, 2.7]], exit: [4.6, 28], reach: [23, 6.4], boxes: along(22, -18, 2.7, 9, 11), eye: [0.8, 8.3, 20.6] }),
  trishul: plane({ name: 'Trishul', top: 170, lift: 46, accel: 22, agile: 2.1, high: 3.6, base: 5.4, track: 2.6, army: true, hull: [[8, 0, 1.6, 0.5], [-3.4, 4.6, 1.7, 0.4], [-3.4, -4.6, 1.7, 0.4], [-6.6, 0, 2, 0.7]], discs: [[5.6, 0.8], [2.6, 1.2], [-0.6, 1.8], [-4, 2.2]], exit: [3.4, 9], reach: [6.4, 3.6], boxes: along(6, -5.6, 1.1, 2.1, 6), eye: [0, 2.36, 3.5] }),
  shyen: plane({ name: 'Shyen', top: 165, lift: 44, accel: 24, agile: 2.4, high: 4.6, base: 5.4, track: 2.6, army: true, hull: [[8, 0, 1.5, 0.4], [-3.2, 4.3, 1.6, 0.4], [-3.2, -4.3, 1.6, 0.4], [-6, 0, 1.9, 0.6]], discs: [[5.6, 0.8], [2.6, 1.2], [-0.6, 1.8], [-4, 2]], exit: [3.4, 9], reach: [6.4, 3.6], boxes: along(6, -5.4, 1.1, 2.1, 6), eye: [0, 2.36, 3.5] }),
  ulka: plane({ name: 'Ulka', top: 185, lift: 48, accel: 24, agile: 2.2, high: 3.7, base: 5.4, track: 2.6, army: true, hull: [[7.6, 0, 1.5, 0.4], [-3.4, 4.8, 1.6, 0.4], [-3.4, -4.8, 1.6, 0.4], [-5.8, 0, 1.9, 0.6]], discs: [[5.6, 0.8], [2.6, 1.2], [-0.6, 1.8], [-4, 2]], exit: [3.4, 9], reach: [6.4, 3.6], boxes: along(6, -5.4, 1.1, 2.1, 6), eye: [0, 2.36, 3.5] }),
  vetaal: plane({ name: 'Vetaal', top: 150, lift: 50, accel: 20, agile: 1.9, high: 4.2, base: 5.4, track: 2.6, army: true, hull: [[7.2, 0, 1.5, 0.4], [-2.4, 4, 1.45, 0.4], [-2.4, -4, 1.45, 0.4], [-6, 0, 1.9, 0.6]], discs: [[5.6, 0.8], [2.6, 1.2], [-0.6, 1.8], [-4, 2]], exit: [3.4, 9], reach: [6.4, 3.6], boxes: along(6, -5.4, 1.1, 2.1, 6), eye: [0, 2.36, 3.5] }),
  rakshak: plane({ name: 'Rakshak', top: 98, lift: 32, accel: 12, agile: 1.6, high: 3.8, base: 5.4, track: 2.6, army: true, hull: [[7.4, 0, 1.5, 0.4], [0, 6.8, 1.8, 0.4], [0, -6.8, 1.8, 0.4], [-6.8, 0, 1.9, 0.6]], discs: [[5.6, 0.8], [2.6, 1.2], [-0.6, 1.8], [-4, 2]], exit: [3.4, 9], reach: [6.4, 3.6], boxes: along(6, -5.4, 1.1, 2.1, 6), eye: [0, 2.36, 3.5] }),
  chhaya: plane({ name: 'Chhaya', top: 135, lift: 42, accel: 14, agile: 1.15, high: 2.8, base: 5.4, track: 2.6, army: true, hull: [[6.4, 0, 1.5, 0.4], [-4.8, 8.9, 1.75, 0.4], [-4.8, -8.9, 1.75, 0.4], [-4.2, 0, 1.9, 0.6]], discs: [[5.6, 0.8], [2.6, 1.2], [-0.6, 1.8], [-4, 2]], exit: [3.4, 9], reach: [6.4, 3.6], boxes: along(6, -5.4, 1.1, 2.1, 6), eye: [0, 2.36, 3.5] }),
  bhramar: heli({ name: 'Bhramar', top: 48, accel: 11, agile: 1.5, climb: 9, high: 2.7, base: 2, track: 1.7, rotor: 4.2, hull: [[1.9, 0, 1, 0.6], [-5, 0, 1.7, 0.4], [0, 3.9, 2.9, 0.3], [0, -3.9, 2.9, 0.3]], discs: [[1.2, 0.8], [0, 0.9], [-1.4, 0.6]], exit: [1.7, 3.4], reach: [2.2, 2.4], boxes: along(1.4, -1.4, 0.75, 2, 3), eye: [0.34, 1.66, 0.6] }),
  hansa: heli({ name: 'Hansa', top: 68, accel: 11, agile: 1.15, climb: 9, high: 3.7, base: 3, track: 2.2, rotor: 5.8, shut: true, hull: [[4.4, 0, 1.5, 0.7], [-6.6, 0, 2.6, 0.5], [0, 5.4, 3.8, 0.3], [0, -5.4, 3.8, 0.3]], discs: [[3, 1], [1, 1.1], [-1.4, 1]], exit: [2.2, 5.6], reach: [4, 2.8], boxes: along(3.4, -2.2, 1.1, 2.7, 4), eye: [0.42, 1.95, 2.5] }),
  sanjeevani: null, chakra: null,
  rudra: heli({ name: 'Rudra', top: 82, accel: 14, agile: 1.4, climb: 11, high: 4.2, base: 4, track: 2.2, rotor: 6.8, army: true, hull: [[5.2, 0, 1.5, 0.6], [-8, 0, 2.6, 0.6], [0, 6.2, 4.4, 0.3], [0, -6.2, 4.4, 0.3]], discs: [[3.8, 0.7], [1.6, 0.9], [-0.8, 1], [-4, 0.5]], exit: [2.6, 6.4], reach: [4.4, 3], boxes: along(4, -3.4, 0.85, 2.7, 5), eye: [0, 2.72, 1.75] }),
});
SPEC.sanjeevani = { ...SPEC.hansa, name: 'Sanjeevani' }; SPEC.chakra = { ...SPEC.hansa, name: 'Chakra', top: 76, accel: 13, agile: 1.35 };
export const JETS = ['trishul', 'shyen', 'ulka', 'vetaal', 'rakshak', 'chhaya'], CRAFT = ['sampati', 'pushpak', 'vimana', 'gajraj', ...JETS, 'bhramar', 'hansa', 'sanjeevani', 'chakra', 'rudra'], CEILING = 900, G = 9.8;

export class Craft extends Vehicle {
  constructor(...a) { super(...a); this.nose = 0; this.bank = 0; this.power = 0; this.spool = 0; this.airborne = false; this.stall = false; this.broken = false; this.height = 0; this.shown = 0; }
  /** What it stands on, at its wheels. */
  floorAt(x, z, y) { const u = under(x, z); this.wet = u.wet; return Math.max(u.y, this.col.floor(x, z, 0.3, y + 0.9)); }
  settle() { if (this.airborne) return; this.block(false); const g = this.floorAt(this.pos.x, this.pos.z, this.pos.y + 1); this.pos.y = g; this.nose = this.bank = this.pitch = this.roll = 0; this.vy = 0; if (!this.driven) this.block(true); }
  /** On the ground: beside it. The door of the big ones is a long way up; there are stairs for that. */
  exit(taken) { const [side, end] = this.spec.exit, front = this.spec.eye?.[2] ?? 0; for (const [a, l] of [[front * 0.8, side], [front * 0.8, -side], [0, side], [0, -side], [front * 0.4, side * 1.2], [end, 0], [-end, 0]]) { const q = this.at(a, l), y = this.floorAt(q.x, q.z, this.pos.y + 0.6); if (Math.abs(y - this.pos.y) < 1.3 && !this.wet && !(taken && Math.hypot(taken.x - q.x, taken.z - q.z) < 0.95) && !this.col.blocked(q.x, q.z, 0.32, y + 0.43, y + 1.76)) return { ...q, y }; } if (this.wet) { const q = this.at(0, side); return { ...q, y: this.pos.y - 1.2, wet: true }; } return null; }
  /** Metres between the wheels and what is below them. */
  get clear() { return this.height; }
  update(dt, drive) {
    const S = this.spec, x0 = this.pos.x, z0 = this.pos.z, y0 = this.pos.y, turn = this.broken ? 0 : drive.steer, lift = this.broken ? 0 : (drive.up ? 1 : 0) - (drive.down ? 1 : 0); this.hit = 0; this.over = this.whirl = 0; this.crash = 0; this.steer += (turn * 0.4 - this.steer) * damp(6, dt);
    if (S.air === 'plane') this.#wings(dt, S, this.broken ? 0 : drive.gas, turn, lift, drive.push && !this.broken); else this.#blades(dt, S, this.broken ? 0 : drive.gas, turn, lift, drive.push && !this.broken);
    // Where the map ends the wind comes from the front, and turns whatever it is round.
    const M = 160, ox = this.pos.x < BOUNDS.x0 + M ? 1 : this.pos.x > BOUNDS.x1 - M ? -1 : 0, oz = this.pos.z < BOUNDS.z0 + M ? 1 : this.pos.z > BOUNDS.z1 - M ? -1 : 0; this.edge = !!(ox || oz); if (this.edge) { const want = Math.atan2(ox || Math.sin(this.yaw) * 0.2, oz || Math.cos(this.yaw) * 0.2), d = wrapAngle(want - this.yaw); this.yaw = wrapAngle(this.yaw + clamp(d, -1, 1) * 0.9 * dt); if (S.air === 'plane') this.bank += (clamp(-d, -1, 1) * 0.8 - this.bank) * damp(1.5, dt); else { this.vel.x += ox * 30 * dt; this.vel.z += oz * 30 * dt; } this.pos.x = clamp(this.pos.x, BOUNDS.x0 + 20, BOUNDS.x1 - 20); this.pos.z = clamp(this.pos.z, BOUNDS.z0 + 20, BOUNDS.z1 - 20); }
    // Down on something: gently, or not.
    const g = this.floorAt(this.pos.x, this.pos.z, Math.max(y0, this.pos.y)); if (this.airborne && this.pos.y <= g) {
      const fall = -this.vy, hard = S.air === 'plane' ? 6.5 : 7.5, bad = Math.abs(this.bank) > 0.6 || this.nose < -0.32; this.pos.y = g; this.hit = Math.max(0.5, fall * 0.6);
      if (this.wet) { this.airborne = false; this.vy = 0; if (!this.broken) { this.broken = true; this.splash = true; } if (fall > 14 || this.v > 60) this.crash = Math.max(10, fall); }
      else if (fall > hard || bad || this.broken) { this.crash = Math.max(fall, 8, bad ? this.v * 0.4 : 0); this.vy = 0; this.airborne = false; }
      else { this.airborne = false; this.vy = 0; if (S.air === 'plane') { this.vel.x *= 0.985; this.vel.z *= 0.985; } }
    }
    if (!this.airborne) { this.pos.y += (g - this.pos.y) * damp(g > this.pos.y ? 22 : 12, dt); if (this.pos.y > g + 1.5) { this.airborne = true; this.vy = 0; } } this.height = Math.max(0, this.pos.y - g);
    // Into the side of something.
    const fast = Math.hypot(this.pos.x - x0, this.pos.z - z0) / Math.max(dt, 1e-4), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), sb = Math.sin(this.bank), cb = Math.cos(this.bank), pn = Math.sin(this.nose); let struck = null;
    for (const [a, l, u, r] of S.hull) { const up = this.pos.y + u * cb + l * sb + a * pn, x = this.pos.x + sn * a + cs * l * cb, z = this.pos.z + cs * a - sn * l * cb; if ((u < 2.5 || this.airborne) && this.col.blocked(x, z, r, up - r, up + r) || (this.airborne && (inHouse(x, up - r * 0.5, z) || up < under(x, z).y - 0.2))) { struck = [a, l]; break; } }
    if (struck) { this.pos.x = x0; this.pos.z = z0; if (this.airborne) this.pos.y = Math.max(this.pos.y, y0); this.hit = Math.max(this.hit, fast * 0.6); if (fast > (S.air === 'plane' ? 13 : 16)) this.crash = Math.max(this.crash, fast * 0.5); this.vel.x *= -0.25; this.vel.z *= -0.25; this.v *= -0.2; if (this.airborne && S.air === 'plane') this.vy = Math.min(this.vy, -2); }
    if (this.crash) { this.broken = true; this.dent = 1; this.power = 0; } this.air = this.airborne ? this.air + dt : 0; this.spin += (this.airborne ? this.v * 0.4 : this.v) * dt / 0.35; this.shown += ((this.airborne || this.v > 1 ? 1 : 0) - this.shown) * damp(3, dt);
  }
  #wings(dt, S, gas, turn, lift, push) {
    const max = push ? 1.22 : 1, thin = clamp((this.pos.y - CEILING + 120) / 120, 0, 1); this.power = clamp(this.power + gas * (gas > 0 ? 0.55 : 0.8) * dt, 0, 1); this.spool += (Math.max(this.power, this.driven && !this.broken ? 0.12 : 0) - this.spool) * damp(1.6, dt); this.gas = this.power; let v = this.airborne ? this.v : this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw);
    v += S.accel * (this.power * max - (v > 0 ? (v / S.top) ** 2 / max : 0)) * dt; if (!this.airborne) {
      if (gas < -0.1 && this.power <= 0.01) v = v > 0.4 ? Math.max(0, v - S.brake * dt) : Math.max(-S.reverse, v - 1.6 * dt); else v -= Math.sign(v) * Math.min(Math.abs(v), (this.power < 0.03 ? 1.4 : 0.25) * dt);
      this.turn = (-turn * 0.95 * clamp(v / 3.5, -1, 1)) / (1 + Math.max(0, v - 5) * 0.09); this.yaw = wrapAngle(this.yaw + this.turn * dt); this.bank *= 1 - damp(6, dt); const up = v > S.lift ? (lift > 0 ? 0.2 : v > S.lift * 1.35 ? 0.09 : 0) : 0; this.nose += (up - this.nose) * damp(2.4, dt); this.vy = 0; if (v > S.lift && this.nose > 0.07) { this.airborne = true; this.pos.y += 0.08; this.vy = 0.6; }
      const f = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; this.vel.x = f.x * v; this.vel.z = f.z * v; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.v = v; this.stall = false; return;
    }
    const slow = S.lift * 0.82; this.stall = v < slow; const low = clamp((this.height - 2) / 26, 0, 1), dive = -0.2 - 0.34 * low; /* close to the ground it will not point itself at it */
    const wantNose = this.broken ? -0.5 : this.stall ? -0.34 * clamp((slow - v) / 4, 0.3, 1) : lift > 0 ? 0.44 * (1 - thin) : lift < 0 ? dive : thin * -0.05, wantBank = this.broken ? 0.5 : turn * (0.55 + 0.45 * low) * (this.stall ? 0.4 : 1); this.nose += (wantNose - this.nose) * damp(S.agile * 1.15, dt); this.bank += (wantBank - this.bank) * damp(S.agile * 1.7, dt);
    v -= G * Math.sin(this.nose) * 0.55 * dt; v = Math.max(v, 6); this.turn = (-Math.tan(clamp(this.bank, -1.15, 1.15)) * G * 1.5) / Math.max(v, 16); this.yaw = wrapAngle(this.yaw + this.turn * dt);
    const c = Math.cos(this.nose), up = v * Math.sin(this.nose) - (this.stall ? (slow - v) * 0.7 : 0) - (this.broken ? 6 : 0) + (this.height < 7 && this.nose < 0 && !this.broken ? 1.4 : 0); this.vy += (up - this.vy) * damp(5, dt); this.vel.x = Math.sin(this.yaw) * v * c; this.vel.z = Math.cos(this.yaw) * v * c; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vy * dt; this.v = v;
  }
  #blades(dt, S, gas, turn, lift, push) {
    const want = this.driven && !this.broken ? 1 : this.broken ? 0.25 : 0; this.spool += clamp(want - this.spool, -0.3 * dt, 0.45 * dt); this.power = this.spool; this.gas = Math.max(0, gas, lift); const ready = this.spool > 0.82, s = Math.sin(this.yaw), c = Math.cos(this.yaw); let f = this.vel.x * s + this.vel.z * c, l = this.vel.x * c - this.vel.z * s;
    if (!this.airborne) { f *= 1 - damp(5, dt); l *= 1 - damp(8, dt); this.vy = 0; this.nose *= 1 - damp(5, dt); this.bank *= 1 - damp(5, dt); this.turn *= 1 - damp(6, dt); if (ready && lift > 0) { this.airborne = true; this.vy = 1.2; this.pos.y += 0.06; } }
    else {
      const top = S.top * (push ? 1.25 : 1), near = clamp(this.height / 9, 0, 1), thin = clamp((this.pos.y - CEILING + 80) / 80, 0, 1), goal = this.broken ? 0 : gas > 0 ? gas * top : gas * S.reverse; f += clamp(goal - f, -S.accel * dt, S.accel * dt) * (Math.abs(goal) < 0.1 ? 0.75 : 1); l *= 1 - damp(1.3, dt); const rise = this.broken ? -16 : lift > 0 ? S.climb * (1 - thin) : lift < 0 ? -(2.6 + (S.climb - 1) * near) : 0; this.vy += (rise - this.vy) * damp(this.broken ? 0.9 : 2.2, dt);
      this.turn += (-turn * (1.5 - 0.75 * clamp(Math.abs(f) / S.top, 0, 1)) * S.agile * 0.8 + (this.broken ? 5 : 0) - this.turn) * damp(3, dt); const lean = clamp((goal - f) / S.top, -1, 1) * 0.3 + (f / S.top) * 0.2; this.nose += (-lean - this.nose) * damp(2.4, dt); this.bank += (clamp(-this.turn * (0.12 + Math.abs(f) * 0.012), -0.6, 0.6) - this.bank) * damp(2.6, dt); this.pos.y += this.vy * dt;
    }
    this.yaw = wrapAngle(this.yaw + this.turn * dt); const S2 = Math.sin(this.yaw), C2 = Math.cos(this.yaw); this.vel.x = S2 * f + C2 * l; this.vel.z = C2 * f - S2 * l; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.v = f; this.stall = false;
  }
  /** Nobody at the stick any more. */
  adrift(dt) { this.driven = false; this.broken ||= this.spec.air === 'heli'; this.update(dt, { gas: 0, steer: 0, up: false, down: this.spec.air === 'plane' }); }
  mend() { this.broken = this.airborne = this.splash = false; this.crash = this.dent = this.power = this.spool = this.v = this.vy = this.nose = this.bank = this.turn = 0; this.vel.x = this.vel.z = 0; }
}
