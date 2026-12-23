// Kinematic character movement shared by every life stage. Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';

export const BODY = {
  // A baby can manage a kerb, and can haul itself over a low sill when `clamber` is held. Nothing taller.
  baby:  { radius: 0.2, height: 0.5, step: 0.13, clamber: 0.24, walk: 0.5, run: 1.1, sprint: 1.5, accel: 7, stop: 11, turn: 6, jump: 0, airStep: 0.05 },
  adult: { radius: 0.3, height: 1.76, step: 0.42, clamber: 0.42, walk: 1.6, run: 3.9, sprint: 6.9, accel: 26, stop: 32, turn: 11, jump: 5.7, airStep: 0.58 },
};
const GRAVITY = 15.5, FALL_GRAVITY = 22, COYOTE = 0.13, BUFFER = 0.14;

export class Controller {
  constructor(collision) {
    this.col = collision;
    this.pos = { x: 0, y: 0, z: 0 }; this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0; this.body = BODY.baby; this.stage = 'baby';
    this.grounded = true; this.coyote = 0; this.buffer = 0; this.airTime = 0; this.toddle = 0; this.landed = 0;
    this.lastSafe = { x: 0, y: 0, z: 0 };
  }

  setStage(stage) { this.stage = stage; this.body = BODY[stage]; this.toddle = 0; }
  teleport(x, z, yaw = this.yaw) {
    this.pos.x = x; this.pos.z = z; this.pos.y = this.col.floor(x, z, this.body.radius * 0.6, 1e9); this.yaw = yaw;
    this.vel.x = this.vel.y = this.vel.z = 0; this.grounded = true; Object.assign(this.lastSafe, this.pos);
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }

  /** wish: {x,z} world-space direction, length 0..1; buttons: {sprint, walk, jump (held), jumpPressed} */
  update(dt, wish, buttons) {
    const b = this.body, baby = this.stage === 'baby';
    const len = Math.min(1, Math.hypot(wish.x, wish.z));

    // Toddling: a baby can stand and wobble for a few seconds, then needs a rest.
    if (baby) {
      if (this.toddle >= 0 && buttons.sprint && len > 0.1) { this.toddle += dt; if (this.toddle > 3.2) this.toddle = -1.6; }
      else this.toddle = this.toddle < 0 ? Math.min(0, this.toddle + dt) : Math.max(0, this.toddle - dt * 1.5);
    }
    const fast = buttons.sprint && len > 0.1 && (!baby || this.toddle > 0);
    this.toddling = baby && fast; this.sprinting = !baby && fast;
    let top = fast ? b.sprint : buttons.walk ? b.walk : b.run;
    if (baby && this.toddle < 0) top = 0;                                   // sat down with a bump
    const tx = len ? (wish.x / Math.hypot(wish.x, wish.z)) * top * len : 0, tz = len ? (wish.z / Math.hypot(wish.x, wish.z)) * top * len : 0;
    const dvx = tx - this.vel.x, dvz = tz - this.vel.z, dv = Math.hypot(dvx, dvz);
    const rate = (len > 0.05 ? b.accel : b.stop) * (this.grounded ? 1 : 0.38) * dt;
    if (dv > 0) { const k = Math.min(1, rate / dv); this.vel.x += dvx * k; this.vel.z += dvz * k; }
    if (len > 0.05 && top > 0) this.yaw = wrapAngle(this.yaw + clamp(wrapAngle(Math.atan2(wish.x, wish.z) - this.yaw) * damp(b.turn, dt), -0.4, 0.4));

    // Jump, with a short grace period after leaving a ledge and a short memory of an early press.
    this.coyote = this.grounded ? COYOTE : Math.max(0, this.coyote - dt);
    this.buffer = buttons.jumpPressed ? BUFFER : Math.max(0, this.buffer - dt);
    this.jumped = false;
    if (b.jump && this.buffer > 0 && this.coyote > 0) { this.vel.y = b.jump; this.grounded = false; this.coyote = this.buffer = 0; this.jumped = true; }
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
    if (this.pos.y < -60) this.teleport(this.lastSafe.x, this.lastSafe.z);
  }

  #slice(dt, buttons) {
    const b = this.body, p = this.pos, v = this.vel, foot = b.radius * 0.6;
    p.x += v.x * dt; p.z += v.z * dt;
    // In the air a ledge just above the feet still counts: the character is drawn up onto it.
    const step = this.grounded ? (this.stage === 'baby' && buttons.jump ? b.clamber : b.step) : b.airStep;
    this.col.resolve(p, b.radius, p.y + step, p.y + b.height, (nx, nz) => { const d = v.x * nx + v.z * nz; if (d < 0) { v.x -= nx * d; v.z -= nz * d; } });

    if (this.grounded) {
      const f = this.col.floor(p.x, p.z, foot, p.y + step + 1e-3);
      if (f >= p.y - b.step - 0.06) p.y = f;                                 // follow slopes and stairs both ways
      else { this.grounded = false; v.y = 0; }
      return;
    }
    const y0 = p.y;
    p.y += v.y * dt;
    if (v.y > 0) { const c = this.col.ceiling(p.x, p.z, foot, y0 + b.height - 0.02); if (p.y + b.height > c) { p.y = c - b.height; v.y = 0; } }
    const f = this.col.floor(p.x, p.z, foot, y0 + (v.y < 2.2 ? b.airStep : 0.02));
    if (p.y <= f && v.y < 2.2) { this.impact = -v.y; this.landed = 0.22; p.y = f; v.y = 0; this.grounded = true; }
  }
}
