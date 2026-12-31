// Kinematic character movement shared by every life stage. Pure logic: no rendering, no DOM.
import { clamp, damp, lerp, smooth, wrapAngle } from '../core/math.js';
import { SEA, ashore, shore } from '../world/atlas.js';
import { waterAt } from '../world/layout.js';

export const BODY = {
  // He is two: he walks, runs a few steps and sits down with a bump. He can manage a kerb, and can haul itself over a low sill when `clamber` is held. Nothing taller.
  baby:  { radius: 0.2, height: 0.72, step: 0.13, clamber: 0.24, walk: 0.6, run: 1.25, sprint: 2.1, accel: 7, stop: 11, turn: 6, jump: 0, airStep: 0.05 },
  adult: { radius: 0.3, height: 1.76, step: 0.42, clamber: 0.42, walk: 1.6, run: 3.9, sprint: 6.9, accel: 26, stop: 32, turn: 11, jump: 5.7, airStep: 0.58, crouch: 1.2, creep: 1.7, hands: true },
  // The same boy at nine and at fifteen. k: how far everything he can reach is from a grown man's. hang, float: feet below the hands, and below the water.
  boy:   { radius: 0.24, height: 1.2, step: 0.4, clamber: 0.4, walk: 1.2, run: 3.1, sprint: 5.4, accel: 25, stop: 30, turn: 12, jump: 5.2, airStep: 0.5, crouch: 0.82, creep: 1.5, hands: true, k: 0.72, hang: 1.34, float: 0.96 },
  teen:  { radius: 0.27, height: 1.6, step: 0.42, clamber: 0.42, walk: 1.5, run: 3.7, sprint: 6.4, accel: 26, stop: 32, turn: 11, jump: 5.6, airStep: 0.56, crouch: 1.08, creep: 1.65, hands: true, k: 0.92, hang: 1.76, float: 1.28 },
  guard: { radius: 0.32, height: 1.78, step: 0.42, clamber: 0.42, walk: 1.25, run: 3.7, sprint: 5.7, accel: 22, stop: 30, turn: 9, jump: 0, airStep: 0.3 }, // Bhairav's men never learned to climb
};
const GRAVITY = 15.5, FALL_GRAVITY = 22, COYOTE = 0.13, BUFFER = 0.14;
const HANG = 1.92, FLOAT = 1.42; // feet below the hands when hanging, and below the surface when swimming

export class Controller {
  constructor(collision) {
    this.col = collision;
    this.pos = { x: 0, y: 0, z: 0 }; this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0; this.body = BODY.baby; this.stage = 'baby';
    this.grounded = true; this.coyote = 0; this.buffer = 0; this.airTime = 0; this.toddle = 0; this.landed = 0;
    this.lastSafe = { x: 0, y: 0, z: 0 };
    /** 'ground' covers walking, jumping and falling. The others are 'hang', 'leap', 'haul' (pulling up) and 'swim'. */
    this.mode = 'ground'; this.crouching = false; this.hold = null; this.since = 0; this.lock = 0; this.depth = 0; this.event = null;
  }

  setStage(stage) { this.stage = stage; this.body = BODY[stage]; this.toddle = 0; this.crouching = false; if (this.mode !== 'ground') { this.mode = 'ground'; this.hold = null; this.grounded = false; } }
  get hang() { return this.body.hang ?? HANG; }
  get float() { return this.body.float ?? FLOAT; }
  get reach() { return this.body.k ?? 1; }
  get height() { return this.crouching ? this.body.crouch : this.body.height; }
  get canStand() { return this.col.ceiling(this.pos.x, this.pos.z, this.body.radius * 0.9, this.pos.y + 1) >= this.pos.y + this.body.height; }
  /** y: look for the floor from this height down. Without it, the highest one there is. */
  teleport(x, z, yaw = this.yaw, y = 1e9) {
    this.pos.x = x; this.pos.z = z; this.pos.y = this.col.floor(x, z, this.body.radius * 0.6, y); this.yaw = yaw;
    this.vel.x = this.vel.y = this.vel.z = 0; this.grounded = true; this.mode = 'ground'; this.hold = null; this.crouching = false; Object.assign(this.lastSafe, this.pos);
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }

  /** wish: {x,z} world-space direction, length 0..1; buttons: {sprint, walk, jump (held), jumpPressed, duck (held), duckPressed}
   *  and, in a fight, face (an angle to keep looking at), cap (top speed) and force ({x,z} velocity that replaces walking). */
  update(dt, wish, buttons) {
    const b = this.body, baby = this.stage === 'baby';
    const len = Math.min(1, Math.hypot(wish.x, wish.z)); this.event = null; this.lock = Math.max(0, this.lock - dt); this.since += dt; this.jumped = false;
    if (this.mode === 'swim') return this.#swim(dt, wish, len, buttons);
    if (this.mode !== 'ground') return this.#cling(dt, wish, len, buttons);
    const water = baby ? -Infinity : waterAt(this.pos.x, this.pos.z, this.pos.y); this.depth = Math.max(0, water - this.pos.y);
    if (this.depth > this.float - 0.17 && this.col.floor(this.pos.x, this.pos.z, 0.2, this.pos.y + 0.4) < water - this.float + 0.17) { this.mode = 'swim'; this.since = 0; this.grounded = false; this.crouching = false; this.event = { type: 'splash', force: clamp(-this.vel.y / 8, 0.15, 1) }; return; }
    if (b.hands) {
      if (buttons.duckPressed) { if (!this.crouching) this.crouching = this.grounded; else if (this.canStand) this.crouching = false; }
      if (this.crouching && (!this.grounded || buttons.sprint || buttons.jumpPressed) && this.canStand) this.crouching = false;
    }

    // Running: good for a few seconds, then he needs a rest.
    if (baby) {
      if (this.toddle >= 0 && buttons.sprint && len > 0.1) { this.toddle += dt; if (this.toddle > 3.2) this.toddle = -1.6; }
      else this.toddle = this.toddle < 0 ? Math.min(0, this.toddle + dt) : Math.max(0, this.toddle - dt * 1.5);
    }
    const fast = buttons.sprint && len > 0.1 && !this.crouching && (!baby || this.toddle > 0);
    this.toddling = baby && fast; this.sprinting = !baby && fast;
    let top = fast ? b.sprint : this.crouching ? Math.min(b.creep, buttons.walk ? 1 : 9) : buttons.walk ? b.walk : b.run; top *= 1 - 0.55 * clamp(this.depth / 1.2, 0, 1);  // wading is slow
    if (buttons.cap !== undefined) top = Math.min(top, buttons.cap); if (baby && this.toddle < 0) top = 0;                                   // sat down with a bump
    const tx = len ? (wish.x / Math.hypot(wish.x, wish.z)) * top * len : 0, tz = len ? (wish.z / Math.hypot(wish.x, wish.z)) * top * len : 0;
    const dvx = tx - this.vel.x, dvz = tz - this.vel.z, dv = Math.hypot(dvx, dvz);
    // Turning back on yourself plants a foot and brakes harder than setting off, so a reversal
    // does not skate; in the air, letting go keeps your momentum instead of braking against nothing.
    const reversing = this.grounded && len > 0.05 && (this.vel.x * tx + this.vel.z * tz) < 0;
    const rate = (len > 0.05 ? b.accel * (reversing ? 1.65 : 1) : b.stop) * (this.grounded ? 1 : 0.38) * dt;
    if (buttons.force && this.grounded) { this.vel.x = buttons.force.x; this.vel.z = buttons.force.z; }
    else if (!this.grounded && len <= 0.05) { const drag = 1 - damp(0.12, dt); this.vel.x *= drag; this.vel.z *= drag; }
    else if (dv > 0) { const k = Math.min(1, rate / dv); this.vel.x += dvx * k; this.vel.z += dvz * k; }
    if (buttons.face !== undefined) this.yaw = wrapAngle(this.yaw + wrapAngle(buttons.face - this.yaw) * damp(15, dt));
    // The turn cap is a rate, not a per-frame allowance: the same turn takes the same time at any frame rate.
    else if (len > 0.05 && top > 0) this.yaw = wrapAngle(this.yaw + clamp(wrapAngle(Math.atan2(wish.x, wish.z) - this.yaw) * damp(b.turn, dt), -20 * dt, 20 * dt));

    // Jump, with a short grace period after leaving a ledge and a short memory of an early press.
    this.coyote = this.grounded ? COYOTE : Math.max(0, this.coyote - dt);
    this.buffer = buttons.jumpPressed ? BUFFER : Math.max(0, this.buffer - dt);
    if (b.hands && this.coyote > 0 && buttons.jumpPressed && !this.crouching) { // facing a wall with something to hold: the jump goes for it
      const d = len > 0.3 ? unit(wish) : { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }, h = this.col.ledge(this.pos.x, this.pos.z, d.x, d.z, this.pos.y + 1.55 * this.reach, this.pos.y + 4.1 * this.reach, 0.85, 0.7);
      if (h) return this.#leap(h);
    }
    if (b.jump && !this.crouching && this.buffer > 0 && this.coyote > 0) { this.vel.y = b.jump; this.grounded = false; this.coyote = this.buffer = 0; this.jumped = true; }
    if (!this.grounded) {
      this.vel.y -= (this.vel.y > 0 && buttons.jump ? GRAVITY : FALL_GRAVITY) * dt;
      this.vel.y = Math.max(this.vel.y, -32);
    }

    // Move in slices no longer than half a body radius so nothing can be tunnelled through.
    const n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.y, this.vel.z) * dt) / (b.radius * 0.5)));
    for (let i = 0; i < n; i++) this.#slice(dt / n, buttons);

    this.airTime = this.grounded ? 0 : this.airTime + dt;
    this.landed = Math.max(0, this.landed - dt);
    if (this.grounded && this.speed < 5) Object.assign(this.lastSafe, this.pos);
    if (b.hands && !this.grounded && this.lock <= 0 && this.vel.y < 3 && len > 0.3) { // hands find an edge by themselves when you press towards it
      const d = unit(wish), h = this.col.ledge(this.pos.x, this.pos.z, d.x, d.z, this.pos.y + 0.8 * this.reach, this.pos.y + 2.3 * this.reach, 0.62);
      if (h && (h.stand || h.y > this.pos.y + 1.3 * this.reach)) this.#grab(h);
    }
    if (this.pos.y < -90) this.teleport(this.lastSafe.x, this.lastSafe.z, this.yaw, this.lastSafe.y + 0.5);
  }

  #slice(dt, buttons) {
    const b = this.body, p = this.pos, v = this.vel, foot = b.radius * 0.6;
    p.x += v.x * dt; p.z += v.z * dt;
    // In the air a ledge just above the feet still counts: the character is drawn up onto it.
    const step = this.grounded ? (this.stage === 'baby' && buttons.jump ? b.clamber : b.step) : b.airStep;
    const tall = this.height; this.col.resolve(p, b.radius, p.y + step, p.y + tall, (nx, nz) => { const d = v.x * nx + v.z * nz; if (d < 0) { v.x -= nx * d; v.z -= nz * d; } });

    if (this.grounded) {
      const f = this.col.floor(p.x, p.z, foot, p.y + step + 1e-3);
      if (f >= p.y - b.step - 0.06) p.y = f;                                 // follow slopes and stairs both ways
      else { this.grounded = false; v.y = 0; }
      return;
    }
    const y0 = p.y;
    p.y += v.y * dt;
    if (v.y > 0) { const c = this.col.ceiling(p.x, p.z, foot, y0 + tall - 0.02); if (p.y + tall > c) { p.y = c - tall; v.y = 0; } }
    const f = this.col.floor(p.x, p.z, foot, y0 + (v.y < 2.2 ? b.airStep : 0.02));
    if (p.y <= f && v.y < 2.2) { this.impact = -v.y; this.landed = 0.22; p.y = f; v.y = 0; this.grounded = true; }
  }

  // ------------------------------------------------------------------ hands
  #grab(h) {
    const low = h.y - this.pos.y < 1.3 * this.reach; this.hold = h; this.grounded = false; this.since = 0; this.face = Math.atan2(-h.nx, -h.nz); this.sprinting = false; this.crouching = false;
    this.from = { ...this.pos }; this.vel.x = this.vel.y = this.vel.z = 0; this.mode = low ? 'haul' : 'hang'; this.span = low ? 0.42 : 0.66; this.event = { type: 'grab' };
  }
  /** One reach from hold to hold, or from the ground to the first of them. */
  #leap(h) { this.hold = h; this.from = { ...this.pos }; this.mode = 'leap'; this.since = 0; this.grounded = false; this.sprinting = false; this.face = Math.atan2(-h.nx, -h.nz); this.span = 0.22 + 0.075 * Math.hypot(h.x - this.pos.x, h.y - this.hang - this.pos.y, h.z - this.pos.z); this.vel.x = this.vel.y = this.vel.z = 0; this.event = { type: 'reach' }; }
  #drop(vx, vy, vz, lock = 0.4) { this.mode = 'ground'; this.hold = null; this.lock = lock; this.coyote = this.buffer = 0; this.vel.x = vx; this.vel.y = vy; this.vel.z = vz; this.airTime = 0.07; }

  #cling(dt, wish, len, buttons) {
    const h = this.hold, p = this.pos, t = clamp(this.since / (this.span || 1), 0, 1); this.yaw = wrapAngle(this.yaw + wrapAngle(this.face - this.yaw) * damp(16, dt)); this.airTime = 0; this.shimmy = 0;
    if (this.mode === 'leap') { const e = smooth(0, 1, t), y = h.y - this.hang; p.x = lerp(this.from.x, h.x, e); p.z = lerp(this.from.z, h.z, e); p.y = lerp(this.from.y, y, 1 - (1 - t) ** 2); this.vel.y = (y - this.from.y) * 2 * (1 - t); if (t >= 1) { this.mode = 'hang'; this.since = 0; this.vel.y = 0; this.event = { type: 'grab' }; } return; }
    if (this.mode === 'haul') { // up first, then in over the edge
      const up = smooth(0, 0.72, t), over = smooth(0.42, 1, t), top = Math.max(h.ty, h.y - 0.25); p.y = t < 0.85 ? lerp(this.from.y, top, up) : lerp(top, h.ty, smooth(0.85, 1, t)); p.x = lerp(this.from.x, h.tx, over); p.z = lerp(this.from.z, h.tz, over);
      if (t >= 1) { p.x = h.tx; p.z = h.tz; p.y = h.ty; this.mode = 'ground'; this.hold = null; this.grounded = true; this.coyote = COYOTE; this.crouching = !this.canStand; this.landed = 0.12; this.impact = 2; } return;
    }
    // Hanging. Settle onto the hold, then listen.
    const k = damp(18, dt); p.x += (h.x - p.x) * k; p.z += (h.z - p.z) * k; p.y += (h.y - this.hang - p.y) * k;
    const into = -(wish.x * h.nx + wish.z * h.nz), side = h.nx ? wish.z : wish.x, c = Math.abs(side) > 0.35 && Math.abs(into) < 0.8 ? side * 1.15 * dt : 0;
    if (c) { const a = h.nx ? h.z : h.x, q = clamp(a + c, h.a0, h.a1), x = h.nx ? h.x : q, z = h.nx ? q : h.z; if (Math.abs(q - a) > 1e-6 && !this.col.blocked(x, z, 0.2, h.y - 1.4, h.y - 0.3)) { this.shimmy = Math.sign(c * (h.nx ? -h.nx : h.nz)); const d = q - a; h.x = x; h.z = z; if (h.nx) { h.tz += d; p.z += d; } else { h.tx += d; p.x += d; } } else this.#corner(wish); }
    if (buttons.duckPressed || (into < -0.6 && this.since > 0.35 && !buttons.jumpPressed)) return this.#drop(h.nx * 0.8, 0, h.nz * 0.8);
    if (buttons.jumpPressed && into < -0.3) { this.#drop(h.nx * 4.4, 4.8, h.nz * 4.4, 0.25); this.yaw = Math.atan2(h.nx, h.nz); this.jumped = true; return; }
    if (this.since > 0.16 && (buttons.jumpPressed || (into > 0.5 && this.since > 0.3))) {
      if (this.#standsAt(h)) { this.mode = 'haul'; this.since = 0; this.span = 0.66; this.from = { ...p }; return; }
      const n = this.col.ledge(p.x, p.z, -h.nx, -h.nz, h.y + 0.4, h.y + 3.6 * this.reach, 1.1, 1.7); if (n) this.#leap(n);
    }
  }
  /** Shuffling along may have brought the hands to a place where standing is possible, or no longer is. */
  #standsAt(h) { if (h.grip) return false; const n = this.col.ledge(this.pos.x, this.pos.z, -h.nx, -h.nz, h.y - 0.03, h.y + 0.03, 0.7); if (n) Object.assign(h, { tx: n.tx, tz: n.tz, ty: n.ty, stand: n.stand }); return h.stand; }
  /** At the end of one hold, carry on to a neighbour at the same height if there is one. */
  #corner(wish) { const h = this.hold, d = unit(h.nx ? { x: 0, z: wish.z } : { x: wish.x, z: 0 }), n = this.col.ledge(this.pos.x + d.x * 0.7, this.pos.z + d.z * 0.7, -h.nx, -h.nz, h.y - 0.35, h.y + 0.35, 0.8, 0.5); if (n && Math.hypot(n.x - h.x, n.z - h.z) > 0.2 && Math.hypot(n.x - h.x, n.z - h.z) < 1.5) this.#leap(n); }

  // ------------------------------------------------------------------ water
  #swim(dt, wish, len, buttons) {
    const p = this.pos, v = this.vel, w = waterAt(p.x, p.z, p.y), rest = w - this.float; this.depth = w - p.y; this.under = this.depth > this.float + 0.35; this.sprinting = buttons.sprint && len > 0.1; this.airTime = 0;
    const top = this.sprinting ? 2.9 : 1.9, k = damp(3.4, dt); v.x += (wish.x * top - v.x) * k; v.z += (wish.z * top - v.z) * k;
    if (len > 0.05) this.yaw = wrapAngle(this.yaw + clamp(wrapAngle(Math.atan2(wish.x, wish.z) - this.yaw) * damp(5, dt), -12 * dt, 12 * dt));
    // Far out there is a current, and it only knows the way back.
    this.adrift = 0; if (w === SEA && Math.max(Math.abs(p.x), Math.abs(p.z)) > 190) { const d = shore(p.x, p.z), f = clamp((-d - 92) / 36, 0, 1); if (f > 0) { const q = ashore(p.x, p.z); this.adrift = f; v.x += q.x * f * 13 * dt; v.z += q.z * f * 13 * dt; } }
    // Hold to dive. Let go and you float back up by yourself: the water here is not out to get anyone.
    const vy = buttons.duck ? -1.9 : buttons.jump && this.under ? 2.4 : clamp((rest - p.y) * 2.4, -1.6, 1.25); v.y += (vy - v.y) * damp(4.5, dt);
    p.x += v.x * dt; p.z += v.z * dt; p.y = Math.min(p.y + v.y * dt, rest + 0.12);
    this.col.resolve(p, this.body.radius, p.y + 0.45, p.y + 1.5, (nx, nz) => { const d = v.x * nx + v.z * nz; if (d < 0) { v.x -= nx * d; v.z -= nz * d; } });
    const f = this.col.floor(p.x, p.z, 0.2, p.y + 0.5); if (p.y < f) { p.y = f; v.y = Math.max(0, v.y); }
    const c = this.col.ceiling(p.x, p.z, 0.2, p.y + 1.2); if (p.y + 1.6 > c) p.y = Math.min(p.y, Math.max(f, c - 1.6));
    if (f > w - this.float + 0.2 || !Number.isFinite(w)) { this.mode = 'ground'; this.under = false; this.grounded = p.y <= f + 0.05; this.depth = Math.max(0, w - p.y); this.since = 0; return; }   // feet found the steps
    // Pull yourself out over any low edge: jump at it, or simply keep swimming into it.
    this.press = len > 0.3 && Math.hypot(v.x, v.z) < 0.5 ? (this.press ?? 0) + dt : 0;
    if (!this.under && (buttons.jumpPressed || this.press > 0.3)) { const d = len > 0.3 ? unit(wish) : { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }, h = this.col.ledge(p.x, p.z, d.x, d.z, w + 0.05, w + 1.15, 0.8); if (h?.stand) { this.#grab(h); this.mode = 'haul'; this.span = 0.8; this.press = 0; this.event = { type: 'splash', force: 0.25 }; } }
  }
}
const unit = (v) => { const l = Math.hypot(v.x, v.z) || 1; return { x: v.x / l, z: v.z / l }; };
