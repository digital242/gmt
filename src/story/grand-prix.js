// Racing against the rich of Kharghar on the circuit: twelve of them, five at a time, two laps. They wait on the grid in their own cars. Each
// knows the way round: where to brake, which side of the road to be on, and how to get past somebody who is in the way. Positions are kept
// as metres round the lap and metres to the left of its middle. Pure logic: no rendering, no DOM.
import { clamp } from '../core/math.js';
import { HALF, LAP, LEN, LINE, WALL, grid, lapAt, onLap } from '../world/circuit-plan.js';

/** skill: 0..1. nerve: how late they brake. All of them grown up, and all of them with more cars than friends. */
export const RICH = [
  { id: 'vivaan', name: 'Vivaan Mehra', car: 'shikari', skill: 0.55, says: ['My father bought the shop so that I could have the car.', 'Again? I have a dinner. Fine. Again.'] },
  { id: 'reyansh', name: 'Reyansh Oberoi', car: 'garud', skill: 0.7, says: ['Try to stay close. It is good for the photographs.', 'You drive like you repair things. I mean that kindly.'] },
  { id: 'kiara', name: 'Kiara Kapoor', car: 'tez', skill: 0.82, says: ['I do not lift. Ask anybody.', 'You left me half a metre. I only needed that.'] },
  { id: 'zorawar', name: 'Zorawar Gill', car: 'pahalwan', skill: 0.5, says: ['Loud is a kind of fast.', 'She turns like a wardrobe and I love her.'] },
  { id: 'myra', name: 'Myra Sethi', car: 'chanchal', skill: 0.6, says: ['Mind the paint. It is older than you.', 'I was only looking at the sea. Next time I look at the road.'] },
  { id: 'aryaman', name: 'Aryaman Bajaj', car: 'chandani', skill: 0.66, says: ['Who let the mechanic in? Good. It was getting dull.', 'All right. That was a proper pass.'] },
  { id: 'alisha', name: 'Alisha Wadia', car: 'jugnu', skill: 0.74, says: ['No engine noise. You will not hear me coming.', 'I have a spreadsheet of your braking points now.'] },
  { id: 'rehan', name: 'Rehan Merchant', car: 'zafar', skill: 0.78, says: ['Yellow is the last colour you will see.', 'Second is the first of the people nobody remembers.'] },
  { id: 'devika', name: 'Devika Birla', car: 'samudra', skill: 0.58, says: ['I came for the lunch.', 'The lunch was better than the race. Congratulations.'] },
  { id: 'ishaan', name: 'Ishaan Tata', car: 'raftar', skill: 0.86, says: ['I bought the road out here. Nearly.', 'You could work for me. You would hate it.'] },
  { id: 'sanaya', name: 'Sanaya Godrej', car: 'vayu', skill: 0.92, says: ['I have never been behind anybody for long.', 'So that is what the back of your car looks like.'] },
  { id: 'rhea', name: 'Rhea Ambani', car: 'kaal', skill: 0.96, says: ['The lap record is mine. So is the board it is written on.', 'Take the cup. I will want it back.'] },
];
export const LAPS = 2, FEE = 300, PRIZE = [6000, 3500, 2000, 1000, 500, 0], SIDE = 5, PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'last'], SLOT = 4, CROWN = 40000;
const N = LAP.length, STEP = LEN / N, wrap = (s) => ((s % LEN) + LEN) % LEN, gapOf = (a, b) => { const d = wrap(a - b); return d > LEN / 2 ? d - LEN : d; };
const SOFT = LAP.map((_, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += LAP[(i + k + N) % N].bend; return s / 9; });
/** How fast the road may be taken everywhere round the lap, with this much grip and these brakes. */
export function pace(hold, brake) { const v = SOFT.map((b) => Math.min(130, Math.sqrt(hold / (Math.abs(b) * 0.84 + 6e-4)))); for (let turn = 0; turn < 2; turn++) for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * brake * STEP)); return v; }
const read = (L, s) => { const u = wrap(s) / STEP, i = Math.floor(u) % N, t = u - Math.floor(u); return L[i] * (1 - t) + L[(i + 1) % N] * t; };
export class GrandPrix {
  constructor(rng = Math.random) { this.rng = rng; this.state = 'idle'; this.next = 0; this.cars = []; this.beaten = new Set(); this.wins = 0; this.races = 0; this.best = 0; this.crown = false; this.words = []; this.lines = []; this.cues = []; this.me = null; this.t = 0; }
  get on() { return this.state === 'count' || this.state === 'go'; }
  get ready() { return this.cars.length === SIDE && this.cars.every((c) => c.home); }
  /** The five whose turn it is, on the grid, one place left free for him. */
  gather() { if (this.cars.length) return; for (let i = 0; i < SIDE; i++) { const slot = i < SLOT ? i : i + 1, who = RICH[(this.next + i) % RICH.length]; this.cars.push(this.#park({ who, slot })); } }
  #park(c) { const q = grid(c.slot), l = lapAt(q.x, q.z); return Object.assign(c, { s: LINE - 9 - c.slot * 8, off: l.off, want: l.off, v: 0, dist: 0, done: 0, home: true, yaw: q.yaw, x: q.x, z: q.z, lift: 0, bump: 0, taste: (this.rng() - 0.5) * 1.6 }); }
  leave() { this.cars = []; this.state = 'idle'; this.me = null; }
  /** car: what he drives, in numbers: { top, accel, hold, brake }. They leave their sharpest settings at home for a slower guest. */
  start(car) {
    if (!this.ready) return false; this.state = 'count'; this.t = 4; this.clock = 0; this.me = { dist: -(9 + SLOT * 8), s: LINE - 9 - SLOT * 8, laps: 0, done: 0, off: 0, back: 0, lost: 0, lapT: 0, best: 0 }; const top = clamp(car.top, 24, 118);
    for (const c of this.cars) { const k = c.who.skill; c.top = Math.max(22, top * (0.9 + 0.1 * k)); c.accel = Math.max(6, car.accel * (0.92 + 0.12 * k)); c.pace = pace(car.hold * (0.52 + 0.32 * k), car.brake * (0.5 + 0.25 * k)); c.dist = -(9 + c.slot * 8); c.home = false; c.done = 0; c.react = 0.12 + this.rng() * 0.45 * (1.2 - k); c.taste = (this.rng() - 0.5) * 2; }
    this.races++; this.cues.push('count'); this.lines.push([`${LAPS} laps, ${SIDE} of them, and you`, 3]); return true;
  }
  /** Everybody in the race, first to last. */
  get order() { const L = [...this.cars.map((c) => ({ c, name: c.who.name, dist: c.dist, done: c.done })), ...(this.me ? [{ me: true, name: 'You', dist: this.me.dist, done: this.me.done }] : [])]; return L.sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.dist - a.dist)); }
  get place() { return this.order.findIndex((q) => q.me) + 1; }

  /** w: { pos, v (his speed along the car), yaw, vel, driving: is he in a car with four wheels } */
  update(dt, w) {
    if (this.state === 'idle') return; const m = this.me;
    if (this.state === 'count') { const was = Math.ceil(this.t); this.t -= dt; if (this.t <= 0) { this.state = 'go'; this.cues.push('go'); } else if (Math.ceil(this.t) !== was) this.cues.push(['light', Math.ceil(this.t)]); if (!w.driving) return this.#quit('You got out on the grid. They are laughing already.'); return; }
    this.clock += dt; if (m && this.state === 'go') this.#mine(dt, w); let home = true; for (const c of this.cars) { this.#drive(c, dt, w); home &&= c.home; } this.#apart(); if (this.state === 'over' && home) { this.state = 'idle'; this.cues.push('grid'); }
  }
  #mine(dt, w) {
    const m = this.me, l = lapAt(w.pos.x, w.pos.z, m.s), out = !l || Math.abs(l.off) > WALL + 6; m.lost = out || !w.driving ? m.lost + dt : 0; if (m.lost > 7) return this.#quit(w.driving ? 'That is not the way round. They finished without you.' : 'You got out. That is one way to end a race.');
    if (l) { const d = gapOf(l.s, m.s); if (Math.abs(d) < 60) { m.dist += d; m.s = l.s; m.off = l.off; } const p = onLap(l.s), along = w.vel.x * Math.sin(p.yaw) + w.vel.z * Math.cos(p.yaw); m.back = along < -3 ? m.back + dt : 0; if (m.back > 1.6) { m.back = -3; this.lines.push(['The other way', 2]); } }
    m.lapT += dt; const n = Math.floor(m.dist / LEN); if (m.dist > 0 && n > m.laps) { m.laps = n; const t = m.lapT; m.lapT = 0; if (n >= 1) { if (!m.best || t < m.best) m.best = t; if (!this.best || t < this.best) { this.best = t; this.cues.push('record'); } } if (n >= LAPS) return this.#finish(); this.cues.push(['lap', n + 1, t]); }
  }
  #finish() {
    const m = this.me; m.done = this.clock; const place = this.place, prize = PRIZE[place - 1] ?? 0, fresh = []; for (const c of this.cars) if (!c.done && !this.beaten.has(c.who.id)) { this.beaten.add(c.who.id); fresh.push(c.who.name.split(' ')[0]); } this.state = 'over'; this.last = { place, prize, t: m.done }; if (place === 1) this.wins++; if (place <= 3) this.podium = true;
    this.cues.push(['finish', place, prize]); const c = place > 1 ? this.order[0].c : this.order[1]?.c; if (c) this.words.push([c.who.name.split(' ')[0], c.who.says[place > 1 ? 0 : 1]]); this.lines.push([`You are ${PLACE[place - 1]}${prize ? `. Rs ${prize.toLocaleString('en-IN')}` : ''}${fresh.length && place < 6 ? `. Beaten for the first time: ${fresh.join(', ')}` : ''}`, 6]);
    if (!this.crown && this.beaten.size === RICH.length) { this.crown = true; this.cues.push(['crown', CROWN]); } this.cues.push('keep'); this.next = (this.next + SIDE) % RICH.length;
  }
  #quit(text) { this.me = null; this.state = 'over'; this.cues.push('lost'); this.words.push(['Billu', text]); for (const c of this.cars) if (!c.pace) c.pace = pace(12, 9); }

  /** One of them, one step round. */
  #drive(c, dt, w) {
    if (c.home) return; if (c.react > 0) { c.react -= dt; return; } const m = this.me, racing = this.state === 'go' && !c.done, ahead = m ? c.dist - m.dist : 0, mood = !racing || !m ? 1 : ahead > 25 ? Math.max(0.78, 1 - (ahead - 25) / 700) : ahead < -80 ? 1.05 : 1;
    let limit = Math.min(c.top, read(c.pace, c.s + c.v * 0.05)) * mood; if (!racing) limit = Math.min(limit, 44); const b = read(SOFT, c.s + 12 + c.v * 0.55); let want = clamp(b * 420, -5.2, 5.2) + c.taste;
    // Whoever is just in front: round him, on the side with more room, or behind him until there is some.
    const near = [...this.cars.filter((o) => o !== c && !o.home).map((o) => ({ s: o.s, off: o.off, v: o.v })), ...(m && w.driving ? [{ s: m.s, off: m.off, v: Math.hypot(w.vel.x, w.vel.z) }] : [])]; for (const o of near) { const g = gapOf(o.s, c.s); if (g < -3.5 || g > 9 + c.v * 0.45) continue; const side = o.off - c.off; if (g > 0 && Math.abs(want - o.off) < 2.7) { const left = HALF - 1.3 - o.off, right = HALF - 1.3 + o.off, go = left > right ? 1 : -1; want = clamp(o.off + go * 3.1, -HALF + 1.2, HALF - 1.2); } else if (g <= 5 && Math.abs(want - o.off) < 2.6) want = o.off + (side > 0 ? -2.8 : 2.8); if (g > 0 && g < 7 + Math.max(0, c.v - o.v) * 0.7 && Math.abs(side) < 2.1) limit = Math.min(limit, o.v + (g - 5.2) * 1.4); }
    want = clamp(want, -HALF + 1.15, HALF - 1.15); c.want += (want - c.want) * Math.min(1, dt * 2.6); const shift = clamp((c.want - c.off) * 1.7, -4.6, 4.6) * Math.min(1, c.v / 9); c.off += shift * dt; c.bump = Math.max(0, c.bump - dt);
    if (c.v > limit) c.v = Math.max(limit, c.v - 26 * dt); else c.v = Math.min(limit, c.v + c.accel * Math.max(0.04, 1 - (c.v / (c.top * 1.02)) ** 2) * dt); c.v = Math.max(0, c.v);
    const was = c.s, p0 = onLap(c.s), step = (c.v * dt) / Math.max(0.4, 1 - p0.bend * c.off); c.s = wrap(c.s + step); c.dist += step; if (racing && c.dist >= LAPS * LEN) { c.done = this.clock; this.cues.push(['home', c.who.id]); }
    if (this.state === 'over') { const slot = LINE - 9 - c.slot * 8, d = gapOf(slot, c.s); if (d > 0 && d < 150) { c.v = Math.min(c.v, Math.sqrt(2 * 7 * d) + 0.7); c.want = d > 24 ? 0 : grid0(c.slot); } if (gapOf(slot, was) > 0 && d <= 0.1) { this.#change(c); return; } }
    const p = onLap(c.s, c.off); c.x = p.x; c.z = p.z; c.bend = p.bend; c.yaw = p.yaw + Math.atan2(shift, Math.max(6, c.v));
  }
  /** Two cars are never in one place: side by side they lean away from each other, and whoever is behind stays behind. */
  #apart() {
    for (let k = 0; k < 2; k++) for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j]; if (a.home || b.home) continue; const g = gapOf(a.s, b.s), o = a.off - b.off; if (Math.abs(g) > 4.8 || Math.abs(o) > 2.2) continue; if (Math.abs(g) > 2.6) { const last = g > 0 ? b : a, lead = g > 0 ? a : b, d = 4.8 - Math.abs(g); last.s = wrap(last.s - d); last.dist -= d; last.v = Math.min(last.v, lead.v); } else { const n = ((2.25 - Math.abs(o)) / 2) * (o >= 0 ? 1 : -1), lim = HALF - 0.9; a.off = clamp(a.off + n, -lim, lim); b.off = clamp(b.off - n, -lim, lim); if (Math.abs(a.off - b.off) < 2.15) { const e = a.off >= lim || a.off <= -lim ? b : a, f = e === a ? b : a; e.off = clamp(f.off + (e.off >= f.off ? 2.25 : -2.25), -lim, lim); } } for (const c of [a, b]) { const p = onLap(c.s, c.off); c.x = p.x; c.z = p.z; } }
  }
  /** Back in his place, and next time it is somebody else’s turn: they change over where nobody is looking. */
  #change(c) { this.#park(c); c.over = true; }
  /** seen(x, z): can he see that spot? Those who have raced give their places to the next ones as soon as he cannot. */
  turnOver(seen) { if (this.state !== 'idle' || !this.cars.some((c) => c.over) || this.cars.some((c) => seen(c.x, c.z))) return false; this.cars = []; this.gather(); return true; }
  /** He touched one of them. push: how far apart they must go, and how hard it was. side: where he is, to its left or right. */
  touch(c, side, hard) { c.off = clamp(c.off - side * 0.25, -HALF + 0.9, HALF - 0.9); c.want = c.off - side * 1.2; c.v = Math.max(0, c.v - hard * 0.35); c.bump = 0.5; }
  save() { return { next: this.next, beaten: [...this.beaten], wins: this.wins, races: this.races, best: +this.best.toFixed(2), crown: this.crown, podium: !!this.podium }; }
  load(q) { this.leave(); this.next = clamp(Math.floor(+q?.next || 0), 0, RICH.length - 1); this.beaten = new Set((Array.isArray(q?.beaten) ? q.beaten : []).filter((id) => RICH.some((r) => r.id === id))); this.wins = +q?.wins || 0; this.races = +q?.races || 0; this.best = +q?.best || 0; this.crown = !!q?.crown; this.podium = !!q?.podium; this.words = []; this.lines = []; this.cues = []; }
}
const grid0 = (i) => (i % 2 ? -3.4 : 3.4);
/** The wall round the lap, for whoever is racing or only looking: moves a vehicle back inside and says how hard it was. */
export function wall(pos, vel, near = null, open = () => false) { const l = lapAt(pos.x, pos.z, near); if (!l || l.d > WALL + 1.2 || open(pos, l)) return 0; const over = Math.abs(l.off) - (WALL - 1.7); if (over <= 0) return 0; const p = onLap(l.s), k = Math.sign(l.off), nx = Math.cos(p.yaw) * k, nz = -Math.sin(p.yaw) * k, out = vel.x * nx + vel.z * nz; pos.x -= nx * over; pos.z -= nz * over; if (out > 0) { vel.x -= nx * out * 1.15; vel.z -= nz * out * 1.15; } return Math.max(0, out); }
