// Phase 13: the mountain and what people do on it. The rider group camped below
// the cairn, their off-road tournament on the dirt track, and three ways down:
// a cable, a cord, and a wing. Pure logic: no rendering, no DOM. The view is
// src/world/adventure-view.js; main.js owns money, prompts and the body.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { TRACK, dirtAt } from '../world/atlas.js';
import { CAMP, LAUNCH, THERMALS, ZIP_A, ZIP_B, ZIP_SAG } from '../world/adventure-plan.js';

export const FEE = { zip: 350, bungee: 800, para: 600 };
export const ENTRY13 = [400, 600, 900];
export const PRIZE13 = [[3500, 2000, 1200, 600, 300, 0], [5500, 3200, 1800, 900, 400, 0], [9000, 5000, 3000, 1500, 700, 0]];
export const CROWN13 = 15000;

/** The group. They host the tournament and run the cable, the cord and the wing. */
export const RIDERS = [
  { id: 'jassi', name: 'Jassi', role: 'rider_jassi', bike: 'dhool', skill: 0.86, x: CAMP.x - 3, z: CAMP.z + 2, yaw: 2.6,
    say: ['You came up the pass on that? Then you can ride. Sit. Tea first, questions after.',
      'Three heats on the dirt track, west of Morgaon. Finish in the first three and you go through. Win the last one and the mountain knows your name.',
      'Rahim’s boy, aren’t you. He fixed my father’s scooter in ’09 and would not take money. Ride well and we are even.'] },
  { id: 'mehar', name: 'Mehar', role: 'rider_mehar', bike: 'kachcha', skill: 0.92, x: CAMP.x + 4, z: CAMP.z - 3, yaw: -2.2,
    say: ['I run the wing. Six hundred, and I check every line twice. The mountain checks the rest.',
      'Run south off the cairn slope, hands up, and do not sit down until the ground lets go of you. Flare with both brakes when the grass comes up to meet you.',
      'The thermals sit over this hollow and the south slope. Circle in them and you can stay up past lunch.'] },
  { id: 'tinku', name: 'Tinku', role: 'rider_tinku', bike: 'pagdandi', skill: 0.74, x: CAMP.x + 1, z: CAMP.z + 6, yaw: 3.1,
    say: ['The cable? Hairpin to hairpin, two hundred and twenty-five metres. Hold the brake if your stomach asks you to. It will ask.',
      'I have ridden it four hundred times. The four hundred and first is the one I think about.',
      'Do not look down at the middle. That is where the road looks back.'] },
  { id: 'sardar', name: 'Sardar ji', role: 'rider_sardar', bike: 'himgiri', skill: 0.8, x: CAMP.x - 7, z: CAMP.z - 5, yaw: 1.2,
    say: ['Forty years I have come up this mountain. The bikes got faster. The mountain did not.',
      'A dirt bike for the tournament, mind. Road tyres on that track are a letter to the hospital.',
      'The bungee tower is at the port, by the cranes. My nephew runs it. Tell him Sardar ji sent you and he will still charge you. Eight hundred.'] },
  { id: 'pinky', name: 'Pinky', role: 'rider_pinky', bike: 'dhool', skill: 0.97, x: CAMP.x + 8, z: CAMP.z + 4, yaw: -0.8,
    say: ['I hold the last heat. Nobody has taken it off me in two years. You look like you might try.',
      'The humps on the track: stand on the pegs, let the bike move under you. Sit down and it will throw you like a bad horse.',
      'Win my heat and there is fifteen thousand and a cup made from a piston. Lose and there is tea. Both are good.'] },
];
export const RIVAL_EXTRA = [
  { id: 'bablu', name: 'Bablu', bike: 'pagdandi', skill: 0.68 },
  { id: 'gora', name: 'Gora', bike: 'kachcha', skill: 0.78 },
];

/** What the bike dashboard shows, from what the garage already knows. */
export function dashValues({ v = 0, rev = 0, gear = 1, fuel = null } = {}) {
  const kmh = Math.round(Math.abs(v) * 3.6);
  return {
    kmh,
    rpm: Math.round(1100 + clamp(rev, 0, 1) * 9900),
    gear: v < -0.5 ? 'R' : Math.abs(v) < 0.4 && rev < 0.08 ? 'N' : String(gear ?? 1),
    fuelPct: fuel === null || fuel === undefined ? null : Math.round(clamp(fuel, 0, 1) * 100),
    redline: rev > 0.88,
    lowFuel: fuel !== null && fuel !== undefined && fuel < 0.15,
  };
}

// ------------------------------------------------------------------ the cable
export class ZipLine {
  constructor(a = ZIP_A, b = ZIP_B, sag = ZIP_SAG) {
    this.a = { x: a.x, y: a.top, z: a.z }; this.b = { x: b.x, y: b.top, z: b.z }; this.sag = sag;
    this.len = Math.hypot(b.x - a.x, b.top - a.top, b.z - a.z);
    this.s = 0; this.v = 0; this.t = 0; this.done = false; this.top = 0;
  }
  /** The cable itself, s metres along it. */
  point(s = this.s) {
    const t = clamp(s / this.len, 0, 1);
    return {
      x: this.a.x + (this.b.x - this.a.x) * t,
      y: this.a.y + (this.b.y - this.a.y) * t - this.sag * Math.sin(Math.PI * t),
      z: this.a.z + (this.b.z - this.a.z) * t,
    };
  }
  slope(s = this.s) { const t = clamp(s / this.len, 0, 1); return ((this.b.y - this.a.y) - this.sag * Math.PI * Math.cos(Math.PI * t)) / this.len; }
  get on() { return this.t > 0 && !this.done; }
  start() { this.s = 0; this.v = 1.6; this.t = 0; this.done = false; this.top = 0; }
  /** brake: he hauls on the trolley brake. Returns true when he is home. */
  update(dt, brake = false) {
    if (this.done) return true;
    this.t += dt;
    let a = -9.8 * this.slope() - 0.006 * this.v * Math.abs(this.v);
    if (brake && this.v > 3) a -= 2.4; // the brake slows him; it cannot strand him on the cable
    const left = this.len - this.s;
    if (left < 44) a -= clamp((this.v - 1.8) * 0.9, 0, 9); // the springs at the end, and the operator's hands
    this.v = clamp(this.v + a * dt, 0, 26);
    this.s += this.v * dt; this.top = Math.max(this.top, this.v);
    if (this.s >= this.len - 0.4) { this.s = this.len; this.done = true; }
    return this.done;
  }
}

// ------------------------------------------------------------------ the cord
export class Bungee {
  constructor(anchor) {
    this.anchor = anchor; this.rest = 18; this.k = 2.2; this.c = 0.14;
    this.state = 'none'; this.t = 0; this.vy = 0; this.lowest = anchor.y; this.peak = 0; this.bounces = 0; this.wasDown = false;
  }
  get on() { return this.state !== 'none'; }
  jump(p) { this.state = 'fall'; this.t = 0; this.vy = 0; this.lowest = p.y; this.peak = 0; this.bounces = 0; this.wasDown = true; }
  stretch(p) { return Math.max(0, this.anchor.y - p.y - this.rest); }
  /** p: the body, moved in place. Returns 'done' when he is winched home. */
  update(dt, p) {
    if (!this.on) return null;
    this.t += dt;
    if (this.state === 'winch') {
      p.y = Math.min(this.anchor.y - 1.1, p.y + 3.2 * dt); this.vy = 3.2;
      if (p.y >= this.anchor.y - 1.15) { this.state = 'none'; return 'done'; }
      return null;
    }
    const x = this.stretch(p);
    const a = -9.8 + this.k * x - (x > 0 ? this.c * this.vy : 0.012 * this.vy);
    this.vy += a * dt; p.y += this.vy * dt;
    this.lowest = Math.min(this.lowest, p.y);
    this.peak = Math.max(this.peak, Math.abs(a + 9.8) / 9.8);
    if (this.wasDown && this.vy > 0 && x > 2) { this.bounces++; this.wasDown = false; }
    if (this.vy < 0) this.wasDown = true;
    const settled = this.t > 9 && Math.abs(this.vy) < 2.4 && x > 0;
    if (this.t > 16 || settled) this.state = 'winch';
    return null;
  }
}

// ------------------------------------------------------------------ the wing
export class Glider {
  constructor(ground) { this.ground = ground; this.state = 'none'; this.t = 0; this.yaw = 0; this.speed = 0; this.vy = 0; this.bank = 0; this.open = 0; this.stall = false; this.height = 0; this.lift = 0; this.cues = []; }
  get on() { return this.state !== 'none'; }
  launch(p) {
    this.state = 'run'; this.t = 0; this.yaw = LAUNCH.yaw; this.speed = 2.5; this.vy = 0; this.bank = 0; this.open = 0; this.stall = false;
    p.x = LAUNCH.x; p.z = LAUNCH.z; p.y = this.ground(p.x, p.z); this.cues.push('run');
  }
  thermal(p) {
    let lift = 0;
    for (const q of THERMALS) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < q.r) lift = Math.max(lift, q.lift * (1 - (d / q.r) ** 2)); }
    return lift;
  }
  /** wish: {x: steer right, y: speed bar forward / brakes back}. flare: both brakes, held.
   *  Returns null in the air, or how he came down: {hard, wet}. */
  update(dt, p, wish, flare = false, wet = false) {
    this.t += dt;
    const g = this.ground(p.x, p.z); this.height = p.y - g;
    if (this.state === 'run') {
      this.open = Math.min(1, this.open + dt / 1.4);
      this.yaw = wrapAngle(this.yaw - wish.x * 0.22 * dt);
      this.speed = Math.min(8.2, this.speed + 3.4 * dt);
      p.x += Math.sin(this.yaw) * this.speed * dt; p.z += Math.cos(this.yaw) * this.speed * dt;
      const under = this.ground(p.x, p.z);
      if (this.speed > 6.8 && (p.y - under > 1.1 || this.t > 3.2)) { this.state = 'fly'; this.vy = -0.6; this.cues.push('away'); }
      else { p.y = under; this.height = 0; return null; }
    }
    // flying: a wing, not an engine. Speed is height spent slowly.
    const want = clamp(10 + wish.y * 3.6 - (flare ? 2.6 : 0), 5.6, 14.6);
    this.speed += (want - this.speed) * damp(flare ? 1.6 : 0.55, dt);
    this.stall = this.speed < 7;
    const turn = wish.x * (this.stall ? 0.3 : 0.62);
    this.yaw = wrapAngle(this.yaw - turn * dt);
    this.bank += (clamp(-wish.x, -1, 1) * 0.62 - this.bank) * damp(2.4, dt);
    this.lift = this.thermal(p);
    let sink = 1.05 + 0.014 * (this.speed - 10) ** 2 + this.bank * this.bank * 1.5;
    if (this.stall) sink += (7 - this.speed) * 2.1;
    if (flare && this.height < 7) sink *= 0.5;
    this.vy = -sink + this.lift;
    p.x += Math.sin(this.yaw) * this.speed * dt;
    p.z += Math.cos(this.yaw) * this.speed * dt;
    p.y += this.vy * dt;
    const y = this.ground(p.x, p.z); this.height = p.y - y;
    if (p.y > y) return null;
    p.y = y; this.state = 'none'; this.cues.push('land');
    return { hard: Math.max(0, sink - 2.4) + Math.max(0, this.speed - 12.5) * 0.35, wet, sink, speed: this.speed };
  }
}

// ------------------------------------------------------------------ the tournament
/** The dirt lap, resampled evenly with tangents and bend, like the circuit's. */
export const DIRT = (() => {
  const src = TRACK.lap, len = src.at(-1).s, step = 4, pts = [];
  let j = 0;
  for (let s = 0; s < len; s += step) {
    while (j < src.length - 2 && src[j + 1].s < s) j++;
    const a = src[j], b = src[j + 1], t = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1);
    pts.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s });
  }
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    pts[i].tx = dx / l; pts[i].tz = dz / l;
    const c = pts[(i + 3) % n], d = pts[(i - 3 + n) % n];
    pts[i].bend = wrapAngle(Math.atan2(c.x - pts[i].x, c.z - pts[i].z) - Math.atan2(pts[i].x - d.x, pts[i].z - d.z)) / (6 * step);
  }
  return { pts, len, half: TRACK.half };
})();
export function onDirt(s, off = 0) {
  const { pts, len } = DIRT, w = ((s % len) + len) % len, f = (w / len) * pts.length, i = Math.floor(f) % pts.length, b = pts[(i + 1) % pts.length], a = pts[i], t = f - Math.floor(f);
  const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t, l = Math.hypot(tx, tz) || 1;
  return { x: x + (tz / l) * off, z: z - (tx / l) * off, yaw: Math.atan2(tx, tz), bend: a.bend };
}
const paceAt = (s) => { const b = Math.abs(onDirt(s + 14).bend); return clamp(Math.sqrt(7.5 / (b + 0.004)), 6.5, 30); };

export class Tournament {
  constructor() { this.state = 'idle'; this.heat = 1; this.rivals = []; this.me = null; this.clock = 0; this.t = 0; this.words = []; this.lines = []; this.cues = []; }
  get on() { return this.state === 'count' || this.state === 'run'; }
  grid(i) { const p = onDirt(-9 - Math.floor(i / 2) * 7, i % 2 ? 2.1 : -2.1); return p; }
  start(heat = 1) {
    this.heat = clamp(Math.floor(heat) || 1, 1, 3); this.state = 'count'; this.t = 4; this.clock = 0;
    const pool = [...RIDERS, ...RIVAL_EXTRA].sort((a, b) => a.skill - b.skill);
    const five = pool.slice(this.heat - 1, this.heat + 4);
    this.rivals = five.map((who, i) => {
      const slot = i < 3 ? i : i + 1, g = this.grid(slot);
      return { who, name: who.name, slot, s: -9 - Math.floor(slot / 2) * 7, off: slot % 2 ? 2.1 : -2.1, want: 0, v: 0, dist: -9 - Math.floor(slot / 2) * 7, done: 0, react: 0.15 + i * 0.09, top: (11.5 + this.heat * 1.7) * (0.68 + who.skill * 0.3), x: g.x, z: g.z, yaw: g.yaw };
    });
    const g = this.grid(3);
    this.me = { s: -16, last: -16, dist: -16, off: 2.1, done: 0, lost: 0, x: g.x, z: g.z, yaw: g.yaw, me: true, name: 'You' };
    this.lines.push([`Heat ${this.heat} of three. One lap, ${Math.round(DIRT.len)} metres of dirt`, 4]);
  }
  leave() { this.state = 'idle'; this.rivals = []; this.me = null; }
  get order() {
    if (!this.me) return [];
    return [...this.rivals, this.me].sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.dist - a.dist));
  }
  get place() { return this.order.findIndex((q) => q.me) + 1; }
  /** ctx: {pos, vel, driving}. Cues: ['light',n] 'go' ['finish',place,prize,heat] 'lost' 'wrong'. */
  update(dt, ctx) {
    if (!this.on) return;
    if (this.state === 'count') {
      const was = Math.ceil(this.t); this.t -= dt;
      if (Math.ceil(this.t) !== was && this.t > 0) this.cues.push(['light', Math.ceil(this.t)]);
      if (this.t <= 0) { this.state = 'run'; this.cues.push('go'); }
      return;
    }
    this.clock += dt;
    for (const c of this.rivals) {
      if (c.done) { c.v = Math.max(0, c.v - 6 * dt); }
      else if (this.clock > c.react) {
        const gap = this.me && !this.me.done ? clamp((c.dist - this.me.dist) / 220, -0.06, 0.05) : 0;
        const limit = Math.min(c.top, paceAt(c.s + c.v * 0.6) * (0.7 + c.who.skill * 0.26)) * (1 - gap);
        c.v += clamp(limit - c.v, -11 * dt, (5.5 + c.who.skill * 3) * dt);
        c.want = clamp(onDirt(c.s + 20).bend * 260, -2.4, 2.4) + Math.sin(c.s * 0.011 + c.slot * 2.1) * 0.7;
        for (const o of this.rivals) if (o !== c && Math.abs(o.dist - c.dist) < 7 && Math.abs(o.off - c.off) < 1.6) c.want += c.off >= o.off ? 1.8 : -1.8;
        c.off += clamp(clamp(c.want, -3, 3) - c.off, -2.6 * dt, 2.6 * dt);
      }
      c.s += c.v * dt; c.dist += c.v * dt;
      if (!c.done && c.dist >= DIRT.len) { c.done = this.clock; this.lines.push([`${c.name} is home`, 2.5]); }
      const p = onDirt(c.s, c.off); c.x = p.x; c.z = p.z; c.yaw = p.yaw;
    }
    const m = this.me;
    if (m && !m.done) {
      const d = dirtAt(ctx.pos.x, ctx.pos.z);
      const near = d && d.lap && d.gap < 9;
      if (near && ctx.driving) {
        let step = d.s - m.last;
        if (step > DIRT.len / 2) step -= DIRT.len; else if (step < -DIRT.len / 2) step += DIRT.len;
        if (Math.abs(step) < 40) { m.dist += step; m.s = d.s; m.last = d.s; m.back = step < 0 ? (m.back ?? 0) - step : 0; if (m.back > 4 && this.clock > 6 && (m.warned ?? 0) < this.clock - 6) { m.warned = this.clock; m.back = 0; this.cues.push('wrong'); } }
        m.lost = 0;
      } else if ((m.lost += dt) > 9) { this.cues.push('lost'); this.leave(); return; }
      if (m.dist >= DIRT.len) {
        m.done = this.clock;
        const place = this.place, prize = PRIZE13[this.heat - 1][place - 1] ?? 0;
        this.state = 'done'; this.cues.push(['finish', place, prize, this.heat, this.clock]);
      }
    }
  }
}

// ------------------------------------------------------------------ what is kept
export class Adventure {
  constructor() { this.heat = 1; this.wins = 0; this.races = 0; this.points = 0; this.best = 0; this.crown = false; this.zips = 0; this.bungees = 0; this.flights = 0; this.met = false; }
  /** A heat finished: place 1..6. Returns what changed, for the telling. */
  record(place, heat, time = 0) {
    this.races++; this.points += [10, 7, 5, 3, 2, 1][place - 1] ?? 0;
    if (place === 1) this.wins++;
    if (time > 0 && (!this.best || time < this.best)) this.best = Math.round(time * 10) / 10;
    let up = false, crown = false;
    if (place <= 3 && heat >= this.heat && this.heat < 3) { this.heat++; up = true; }
    if (place === 1 && heat === 3 && !this.crown) { this.crown = true; crown = true; }
    return { up, crown, heat: this.heat };
  }
  save() { return { heat: this.heat, wins: this.wins, races: this.races, points: this.points, best: this.best, crown: this.crown, zips: this.zips, bungees: this.bungees, flights: this.flights, met: this.met }; }
  load(q) {
    const n = (k, hi = 1e6) => clamp(Math.floor(+q?.[k] || 0), 0, hi);
    this.heat = clamp(n('heat', 3) || 1, 1, 3); this.wins = n('wins'); this.races = n('races'); this.points = n('points');
    this.best = clamp(+q?.best || 0, 0, 3600); this.crown = !!q?.crown;
    this.zips = n('zips'); this.bungees = n('bungees'); this.flights = n('flights'); this.met = !!q?.met;
  }
  static good(q) { return !!q && typeof q === 'object' && [q.heat, q.wins, q.races].every((v) => v === undefined || (typeof v === 'number' && Number.isFinite(v))); }
}
export { CAMP, LAUNCH };
