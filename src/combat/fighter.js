// What a body can do in a fight, whoever it belongs to: Viraj, Ira and Bhairav's men all run on this. Pure logic: no rendering, no DOM.
import { clamp, wrapAngle } from '../core/math.js';
import { WEAPONS } from './weapons.js';

/** hit: seconds until it lands. reach: metres between the two of them. next: when a following blow may start.
 *  stun: how long the other reels. knock: throws them off their feet. breaks: goes through a guard. crush: cannot be blocked at all. */
export const MOVES = {
  jab:      { span: 0.42, hit: 0.13, reach: 1.25, dmg: 8, stun: 0.46, push: 1.6, step: 1.5, next: 0.23 },
  cross:    { span: 0.46, hit: 0.15, reach: 1.25, dmg: 10, stun: 0.52, push: 1.9, step: 1.4, next: 0.27 },
  left:     { span: 0.52, hit: 0.18, reach: 1.22, dmg: 12, stun: 0.6, push: 2.1, step: 1.1, next: 0.31 },
  upper:    { span: 0.56, hit: 0.2, reach: 1.2, dmg: 13, stun: 0.7, push: 1.7, step: 1.1, next: 0.33 },
  kick:     { span: 0.82, hit: 0.32, reach: 1.5, dmg: 20, knock: 5, step: 1.3, next: 0.6 },
  side:     { span: 0.8, hit: 0.31, reach: 1.7, dmg: 20, knock: 6, step: 1.5, next: 0.6 },
  spin:     { span: 1.0, hit: 0.44, reach: 1.6, dmg: 24, knock: 5.8, breaks: true, step: 2, next: 0.82 },
  // out of a run
  dash:     { span: 0.72, hit: 0.26, reach: 1.45, dmg: 14, stun: 0.75, push: 3, step: 2.8, next: 0.5 },
  fly:      { span: 1.0, hit: 0.42, reach: 1.65, dmg: 26, knock: 6.6, breaks: true, step: 3.4, next: 0.9 },
  haymaker: { span: 0.95, hit: 0.46, reach: 1.35, dmg: 24, knock: 5.4, breaks: true, step: 2.1, next: 0.8 },
  // the same four with a lathi in hand: slower, longer, harder
  sweep:    { span: 0.5, hit: 0.18, reach: 1.8, dmg: 12, stun: 0.55, push: 2.2, step: 1.3, next: 0.31, wood: true },
  back:     { span: 0.54, hit: 0.2, reach: 1.8, dmg: 14, stun: 0.58, push: 2.4, step: 1.2, next: 0.34, wood: true },
  over:     { span: 0.76, hit: 0.3, reach: 1.85, dmg: 20, knock: 4.8, step: 1.2, next: 0.56, wood: true },
  smash:    { span: 1.0, hit: 0.5, reach: 1.9, dmg: 30, knock: 6, breaks: true, step: 1.9, next: 0.85, wood: true },
  // Bhairav, who was taught by somebody expensive
  thrust:   { span: 0.86, hit: 0.44, reach: 1.95, dmg: 12, stun: 0.5, push: 2.6, step: 1.7, next: 0.66, wood: true },
  cut:      { span: 0.76, hit: 0.38, reach: 1.7, dmg: 10, stun: 0.45, push: 1.8, step: 1.3, next: 0.5, wood: true },
  recut:    { span: 0.66, hit: 0.28, reach: 1.7, dmg: 10, stun: 0.45, push: 2, step: 1.1, next: 0.46, wood: true },
  judge:    { span: 1.55, hit: 0.9, reach: 2.05, dmg: 24, knock: 6, crush: true, step: 2.9, next: 1.45, wood: true },
  // Rahim, with a newspaper
  swat:     { span: 1.2, hit: 0.66, reach: 1.4, dmg: 0, stun: 0.3, push: 0.8, step: 1.0, next: 1.1 },
  // Bhairav's men, who let you see it coming
  swing:    { span: 1.05, hit: 0.54, reach: 1.3, dmg: 10, stun: 0.42, push: 1.8, step: 1.1, next: 0.8 },
  hook:     { span: 0.85, hit: 0.36, reach: 1.3, dmg: 9, stun: 0.42, push: 1.8, step: 0.9, next: 0.8 },
  lathi:    { span: 1.3, hit: 0.66, reach: 1.9, dmg: 14, stun: 0.55, push: 2.6, step: 1.2, next: 1.2, wood: true },
  sweep2:   { span: 1.1, hit: 0.5, reach: 1.85, dmg: 12, stun: 0.5, push: 2.4, step: 1.1, next: 1.0, wood: true },
  slam:     { span: 1.7, hit: 0.92, reach: 1.55, dmg: 26, knock: 5.6, crush: true, step: 1.7, next: 1.6 },
  pound:    { span: 1.75, hit: 0.96, reach: 1.9, dmg: 17, knock: 5.6, crush: true, step: 1.5, next: 1.6, wood: true },
};
/** A star, out of a pouch. Not a blow: nobody is near enough for one. It stings, it does not kill. */
export const STAR = { dmg: 11, stun: 0.6, push: 1.1, thrown: true };
/** Breath. Every blow costs some, and so does stopping one. Run out and you are winded until enough of it is back. */
export const BREATH = { max: 100, blow: 0.62, dodge: 13, block: 1, hurt: 0.3, wait: 0.65, back: 32, again: 34 };
const COMBO = [['jab', 'cross', 'left', 'kick'], ['sweep', 'back', 'over'], ['cross', 'left', 'kick'], ['jab', 'cross', 'upper', 'side']], HEAVY = [['haymaker', 'spin'], ['smash']];
const PARRY = 0.2, DODGE = 0.48, SAFE = 0.36, GAP = 0.92, still = { x: 0, z: 0 };

export class Fighter {
  constructor(ctrl, o = {}) { Object.assign(this, { side: 'us', name: '', max: 100, power: 1, tough: false, armed: 0, weapon: null, heal: 0, lungs: 1 }, o); this.ctrl = ctrl; this.hp = this.max; this.wind = BREATH.max; this.spent = false; this.breath = 9; this.arena = null; this.reset(); }
  reset() { this.state = 'free'; this.t = 0; this.span = 0; this.move = null; this.combo = 0; this.rest = 9; this.queue = null; this.guarding = false; this.guardT = 9; this.tap = 9; this.calm = 9; this.target = null; this.force = { x: 0, z: 0 }; this.partner = null; this.from = 1; }
  get pos() { return this.ctrl.pos; }
  get free() { return this.state === 'free'; }
  /** What is in their hands, or null. */
  get gear() { return this.armed > 0 ? WEAPONS[this.weapon ?? 'lathi'] : null; }
  get twoHanded() { return this.gear?.hands === 2; }
  take(weapon, uses) { this.weapon = weapon; this.armed = uses; this.combo = 0; }
  #tire(n) { this.wind = Math.max(0, this.wind - n); this.breath = 0; if (this.wind <= 0) this.spent = true; }
  /** On the ground, either getting their breath back or finished. */
  get down() { return this.state === 'down' || this.state === 'out'; }
  get safe() { return this.down || this.state === 'rise' || this.state === 'held' || this.state === 'takedown' || (this.state === 'dodge' && this.t < SAFE); }
  /** Which way somebody else is. */
  angle(o) { return Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  far(o) { return Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  #to(state, span) { this.state = state; this.span = span; this.t = 0; this.guarding = false; }
  #say(type, more) { this.arena?.events.push({ type, by: this, ...more }); }

  // ------------------------------------------------------------------ choices
  start(name, target = null, yaw = this.ctrl.yaw) {
    const m = MOVES[name]; this.#to('attack', m.span); this.move = m; this.moveName = name; this.landed = false; this.queue = null; this.target = target; this.weak = this.spent; this.#tire(m.dmg * BREATH.blow * (this.gear?.effort ?? 1)); this.face = target ? this.angle(target) : yaw;
    const go = target ? clamp(this.far(target) - GAP - (m.wood ? 0.45 + (this.gear?.reach ?? 0) * 0.7 : 0), -0.4, m.step) : Math.min(0.5, m.step), v = go / m.hit; this.force = { x: Math.sin(this.face) * v, z: Math.cos(this.face) * v }; this.#say('swing', { move: m, on: target });
  }
  light(target, yaw) { if (this.rush && !this.twoHanded) { this.combo = 0; return this.start('dash', target, yaw); } if (this.rest > 0.55) this.combo = 0; if (!this.combo) this.round = (this.round ?? 1) + 1; const c = COMBO[this.gear ? this.gear.hands === 2 ? 1 : 2 : this.round % 2 ? 3 : 0]; this.start(c[this.combo], target, yaw); this.combo = (this.combo + 1) % c.length; }
  /** With no breath left there is nothing heavy in you, only another tired swing. */
  heavy(target, yaw) { if (this.spent) return this.light(target, yaw); this.combo = 0; const h = HEAVY[this.twoHanded ? 1 : 0]; if (this.rush && !this.twoHanded) return this.start('fly', target, yaw); this.start(h[(this.turn = (this.turn ?? -1) + 1) % h.length], target, yaw); }
  dodge(yaw) { if (this.spent) return; this.#tire(BREATH.dodge); this.#to('dodge', DODGE); this.dir = yaw; this.combo = 0; this.#say('dodge'); }
  /** Hands full for a while with something that is not fighting. */
  busy(pose, span, done) { this.#to('busy', span); this.pose = pose; this.done = done; }
  takedown(foe) { this.#to('takedown', 1.5); this.partner = foe; foe.#to('held', 1.5); foe.partner = this; foe.face = this.face = foe.ctrl.yaw; this.#say('grab', { on: foe }); }
  revive(hp) { this.hp = Math.max(this.hp, hp); this.wind = BREATH.max * 0.6; this.spent = false; this.#to('rise', 0.85); this.calm = 0; this.#say('rise'); }

  // ------------------------------------------------------------------ being hit
  hurt(by, m) {
    if (this.safe) return this.state === 'dodge' ? 'dodged' : null; const dmg = m.dmg * by.power * ((!m.thrown && by.gear?.dmg) || 1) * (by.weak ? 0.5 : 1) * (this.plates ? 0.75 : 1), a = Math.atan2(by.pos.x - this.pos.x, by.pos.z - this.pos.z), off = Math.abs(wrapAngle(a - this.ctrl.yaw)), into = { x: -Math.sin(a), z: -Math.cos(a) };
    if (this.guarding && off < 1.7 && !m.crush) {
      if (this.guardT < PARRY) { by.#tire(22); by.#stagger(1.5, { x: -into.x * 1.4, z: -into.z * 1.4 }); by.open = true; this.calm = 0; return 'parry'; }
      if (!m.breaks && !this.spent) { this.#tire(dmg * BREATH.block); this.hp = Math.max(1, this.hp - dmg * 0.12); this.calm = 0; this.#to('block', 0.24); this.guarding = true; this.force = { x: into.x * 2.2, z: into.z * 2.2 }; return 'block'; }
    }
    const open = this.state === 'stagger' && this.open; this.hp = Math.max(this.floor ?? 0, this.hp - dmg * (open ? 1.5 : 1)); if (this.floor && this.hp <= this.floor && !this.broken) { this.broken = true; this.#to('down', 1.7); this.force = { x: into.x * 4, z: into.z * 4 }; this.from = off < 1.7 ? 1 : -1; this.calm = 0; return 'knock'; } this.#tire(dmg * BREATH.hurt); this.calm = 0; this.from = off < 1.7 ? 1 : -1;
    if (this.hp <= 0 || (m.knock && (!this.tough || open || m.breaks))) { const k = m.knock ?? 3.2; this.#to(this.hp > 0 ? 'down' : 'out', this.hp > 0 ? 1.7 : Infinity); this.force = { x: into.x * k, z: into.z * k }; return this.hp > 0 ? 'knock' : 'out'; }
    if (this.tough && !open && !m.breaks) return 'shrug';                                  // big men have to be opened up first
    const broke = this.guarding; this.#stagger(broke ? 1.1 : m.stun ?? 0.6, { x: into.x * (m.push ?? 2), z: into.z * (m.push ?? 2) }); this.open = broke; return broke ? 'break' : 'hit';
  }
  #stagger(span, force) { this.#to('stagger', span); this.force = force; this.open = false; this.combo = 0; }

  // ------------------------------------------------------------------ one step
  /** ask: { light, heavy, dodge (pressed), guard (held), target, aim (angle to use without a target), watch (angle to keep facing), cap } */
  update(dt, wish, buttons, ask = {}) {
    const c = this.ctrl; this.t += dt; this.calm += dt; this.tap += dt; this.rest = this.state === 'attack' ? 0 : this.rest + dt; if (this.heal && this.calm > 4 && this.hp > 0) this.hp = Math.min(this.max, this.hp + this.heal * dt);
    this.breath += dt; if (this.breath > BREATH.wait && this.state !== 'attack') this.wind = Math.min(BREATH.max, this.wind + BREATH.back * this.lungs * (this.guarding ? 0.35 : 1) * dt); if (this.spent && this.wind >= BREATH.again) this.spent = false;
    if (c.mode !== 'ground' && this.state !== 'free' && this.state !== 'out') this.#to('free', 0);
    if (this.free) {
      this.rush = !!buttons.sprint && c.speed > 4;
      const ready = c.mode === 'ground' && c.grounded, was = this.guarding; this.guarding = ready && !!ask.guard; if (this.guarding && !was) { this.guardT = this.tap > 0.45 ? 0 : 9; this.tap = 0; } else this.guardT += dt; // hammering the button is not a parry
      if (ready && ask.dodge) this.dodge(wish.x || wish.z ? Math.atan2(wish.x, wish.z) : c.yaw + Math.PI); else if (ready && ask.heavy) this.heavy(ask.target, ask.aim); else if (ready && ask.light) this.light(ask.target, ask.aim);
      if (this.free) return c.update(dt, wish, { ...buttons, ...(this.guarding ? { face: ask.watch, cap: 1.5, sprint: false } : ask.watch !== undefined && !buttons.sprint && { face: ask.watch, cap: ask.cap }) });
    }
    const t = this.t, m = this.move, b = { face: this.face, force: still }, slide = (k) => { b.force = { x: this.force.x * k, z: this.force.z * k }; };
    switch (this.state) {
      case 'attack': {
        if (this.target && t < m.hit * 0.8) this.face = this.angle(this.target); if (t < m.hit) slide(1); else slide(Math.max(0, 0.25 - (t - m.hit) * 1.2));
        if (!this.landed && t >= m.hit) { this.landed = true; this.arena?.land(this); if (this.state !== 'attack') break; }
        if (ask.light && t > m.next * 0.35) this.queue = 'light'; if (ask.heavy && t > m.next * 0.35) this.queue = 'heavy';
        if (ask.dodge && !this.spent && (t < m.hit * 0.6 || t > m.hit + 0.05)) { this.dodge(wish.x || wish.z ? Math.atan2(wish.x, wish.z) : c.yaw + Math.PI); break; }
        if (ask.guard && !this.spent && !this.queue && t > m.hit + 0.08) { this.#to('free', 0); break; } // once a blow has landed you can cover up straight away
        if (this.queue && t >= m.next) { const q = this.queue; this[q](ask.target ?? null, ask.aim); } break; }
      case 'dodge': { const v = t < SAFE ? 6.9 : 6.9 * Math.max(0, 1 - (t - SAFE) / 0.12); b.force = { x: Math.sin(this.dir) * v, z: Math.cos(this.dir) * v }; b.face = ask.watch ?? this.dir; if (ask.light) this.queue = 'light'; if (ask.heavy) this.queue = 'heavy'; break; }
      case 'block': b.face = ask.watch; slide(Math.max(0, 1 - t / 0.2)); this.guardT = 9; break;
      case 'stagger': b.face = c.yaw; slide(Math.max(0, 1 - t / 0.28)); break;
      case 'down': case 'out': b.face = c.yaw; slide(Math.max(0, 1 - t / 0.5)); break;
      case 'held': if (this.partner) { const p = this.partner.pos, k = Math.min(1, dt * 12); p.x += (this.pos.x - Math.sin(this.face) * 0.42 - p.x) * k; p.z += (this.pos.z - Math.cos(this.face) * 0.42 - p.z) * k; } break;
      case 'busy': b.face = ask.watch ?? c.yaw; break;
      default: b.face = this.face ?? c.yaw;
    }
    if (b.face === undefined) b.face = c.yaw; c.update(dt, still, { ...b, cap: 0 });
    if (this.t >= this.span) this.#end(); // a blow that has just begun has a clock of its own
  }
  #end() {
    const s = this.state, q = this.queue; if (s === 'down') return this.#to('rise', 0.85); if (s === 'held') { this.hp = 0; this.#to('out', Infinity); this.from = 2; this.#say('quiet', { on: this }); return; }
    this.#to('free', 0); this.queue = null; if (s === 'dodge' && q) this[q](this.target && !this.target.down && this.far(this.target) < 3 ? this.target : null); if (s === 'busy') { const d = this.done; this.done = null; d?.(); }
  }
  /** 0 at the start, 0.5 as the blow lands, 1 at the end. */
  get phase() { if (this.state !== 'attack') return Number.isFinite(this.span) && this.span ? clamp(this.t / this.span, 0, 1) : clamp(this.t / 0.6, 0, 1); const m = this.move; return this.t < m.hit ? (this.t / m.hit) * 0.5 : 0.5 + 0.5 * clamp((this.t - m.hit) / (m.span - m.hit), 0, 1); }
}

/** Everybody who could be in the same fight, and what just happened between them. */
export class Arena {
  constructor(col) { this.col = col; this.fighters = []; this.events = []; }
  add(f) { f.arena = this; if (!this.fighters.includes(f)) this.fighters.push(f); return f; }
  remove(f) { this.fighters = this.fighters.filter((o) => o !== f); }
  /** Nothing solid between two people at chest height. */
  clear(a, b, h = 1.15) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz); return d < 0.3 || this.col.ray(a.x, a.y + h, a.z, dx / d, dy / d, dz / d, d, 0.05) > d - 0.25; }
  land(f) {
    const m = f.move; let hit = false; for (const o of this.fighters) {
      if (o.side === f.side || o.gone || Math.abs(o.pos.y - f.pos.y) > 1.2) continue; const d = f.far(o); if (d > m.reach + (f.gear?.reach ?? 0) + (o.big ? 0.15 : 0) || Math.abs(wrapAngle(f.angle(o) - f.ctrl.yaw)) > (m.wood ? 1.1 : 0.85) || !this.clear(f.pos, o.pos)) continue;
      const r = o.hurt(f, m); if (r) { hit = true; this.events.push({ type: r, by: f, on: o, move: m }); if (!m.wood && !m.crush) break; }
    }
    if (!hit) this.events.push({ type: 'miss', by: f, move: m }); if (hit && f.armed > 0) f.armed--;
  }
  /** The best person to hit: near, and roughly the way you are pushing or looking. */
  pick(f, yaw, max = 3.6) { let best = null, cost = Infinity; for (const o of this.fighters) { if (o.side === f.side || o.gone || o.down || o.state === 'held' || Math.abs(o.pos.y - f.pos.y) > 1.2) continue; const d = f.far(o), c = d + Math.abs(wrapAngle(f.angle(o) - yaw)) * 1.1; if (d < max && c < cost && this.clear(f.pos, o.pos)) { cost = c; best = o; } } return best; }
  /** Nobody stands inside anybody else. */
  spread(dt) { const k = Math.min(1, dt * 10), up = this.fighters.filter((f) => !f.down && f.state !== 'held' && f.state !== 'takedown' && f.ctrl.mode === 'ground'); for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) { const a = up[i], b = up[j], d = a.far(b), gap = 0.62; if (d >= gap || d < 1e-3 || Math.abs(a.pos.y - b.pos.y) > 1.2) continue; const x = ((a.pos.x - b.pos.x) / d) * (gap - d) * 0.5 * k, z = ((a.pos.z - b.pos.z) / d) * (gap - d) * 0.5 * k; for (const [f, s] of [[a, 1], [b, -1]]) if (!this.col.blocked(f.pos.x + x * s, f.pos.z + z * s, 0.3, f.pos.y + 0.46, f.pos.y + 1.6)) { f.pos.x += x * s; f.pos.z += z * s; } } }
  take() { const e = this.events; this.events = []; return e; }
}
