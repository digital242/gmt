// What he owns that shoots, what is in it, and what is in his hands. And the line a shot takes through a street: it finds walls, cars
// and grown-ups, and it is never let off when a child stands anywhere near it. Pure logic: no rendering, no DOM.
import { ALL, armOf, boxPrice } from '../world/arms-plan.js';
import { KIDS } from '../world/roles.js';
import { clamp } from '../core/math.js';

/** So many can be carried at a time. The rest waits at home. */
export const CARRY = 10;
export class Arsenal {
  constructor() { this.own = new Map(); this.bag = []; this.whirl = 0; this.held = null; this.wait = 0; this.loading = 0; this.hot = 0; this.lines = []; this.cues = []; this.fired = 0; }
  has(id) { return this.own.has(id); }
  get arm() { return this.held ? armOf(this.held) : null; }
  /** Something that shoots, in his hands. */
  get gun() { const a = this.arm; return a && a.type !== 'melee' ? a : null; }
  get melee() { const a = this.arm; return a?.type === 'melee' ? a : null; }
  get ammo() { return this.gun ? this.own.get(this.held) : null; }
  buy(id, works) { const a = armOf(id); if (!a || this.has(id) || !works.pay(a.price)) return false; this.own.set(id, a.type === 'melee' ? {} : { mag: a.mag, box: a.box }); this.#pack(id); this.hold(id); this.cues.push('bought', 'keep'); return true; }
  /** Into the bag, if there is room; if not, what is in his hands goes home instead. */
  #pack(id) { if (this.bag.includes(id)) return; if (this.bag.length < CARRY) { this.bag.push(id); return; } const i = Math.max(0, this.bag.indexOf(this.held ?? this.bag[CARRY - 1])); this.lines.push([`Ten is all he can carry. The ${armOf(this.bag[i]).name} goes home`, 3]); this.bag[i] = id; if (this.held && !this.bag.includes(this.held)) this.held = null; }
  /** Found, or taken from somebody. n: how much for it was there. Returns true when it is a new one. */
  give(id, n = 0) { const a = armOf(id), o = this.own.get(id); if (o) { if (a.type !== 'melee') o.box = Math.min(a.box * 5, o.box + n); if (!this.bag.includes(id) && this.bag.length < CARRY) this.bag.push(id); this.cues.push('keep'); return false; } this.own.set(id, a.type === 'melee' ? {} : { mag: a.mag, box: n }); if (this.bag.length < CARRY) this.bag.push(id); else this.lines.push([`Ten is all he can carry. The ${a.name} is sent home`, 3]); this.cues.push('keep'); return true; }
  /** Take it along, or leave it at home. */
  carry(id) { if (!this.has(id)) return; if (this.bag.includes(id)) { this.bag = this.bag.filter((q) => q !== id); if (this.held === id) this.hold(null); } else this.#pack(id); this.cues.push('keep'); }
  refill(id, works) { const a = armOf(id), o = this.own.get(id); if (!o || a.type === 'melee' || !works.pay(boxPrice(a))) return false; o.box = Math.min(a.box * 5, o.box + a.box); this.cues.push('bought', 'keep'); return true; }
  hold(id) { if (id && !this.has(id)) return; if (id) this.#pack(id); this.held = id ?? null; this.loading = 0; this.wait = 0.25; this.cues.push('draw'); }
  /** The next thing he owns, and after the last one nothing. */
  next(step = 1) { const L = [null, ...this.bag]; if (L.length < 2) return false; this.hold(L[(L.indexOf(this.held) + step + L.length) % L.length]); return true; }
  reload() { const a = this.gun, o = this.ammo; if (!a || this.loading > 0 || o.mag >= a.mag) return false; if (o.box <= 0) { this.lines.push([a.army ? `No more for the ${a.name}. Only the army has it` : `No more for the ${a.name}. The weapon shops sell it by the box`, 2.5]); return false; } this.loading = a.load; this.cues.push('load'); return true; }
  update(dt) { this.wait = Math.max(0, this.wait - dt); this.hot = Math.max(0, this.hot - dt * 2.2); if (this.loading > 0 && (this.loading -= dt) <= 0) { const a = this.gun, o = this.ammo; this.loading = 0; if (a) { const n = Math.min(a.mag - o.mag, o.box); o.mag += n; o.box -= n; this.cues.push('loaded'); } } }
  /** The trigger. pressed: just now, held: still. Returns true when it goes off. */
  pull(pressed, held) { const a = this.gun, o = this.ammo; if (!a || this.loading > 0 || this.wait > 0 || !(pressed || (held && a.auto))) return false; if (a.spin && this.whirl < a.spin && o.mag > 0) return false; if (o.mag <= 0) { if (!this.reload() && pressed) this.cues.push('empty'); this.wait = 0.2; return false; } o.mag--; this.wait = a.gap; this.hot = Math.min(1, this.hot + (a.auto ? 0.16 : 0.5)); this.fired++; if (o.mag <= 0 && o.box > 0) this.reload(); return true; }
  /** How far off it may go just now, in radians. */
  spread(aiming, speed) { const a = this.gun; return a ? a.wide * (aiming ? (a.scope ? 0.08 : 0.28) : 1) * (1 + this.hot * 1.2) * (1 + Math.min(1, speed / 5) * 0.6) : 0; }
  save() { return { own: [...this.own].map(([id, o]) => [id, o.mag ?? 0, o.box ?? 0]), held: this.held, bag: [...this.bag] }; }
  load(s) { Object.assign(this, new Arsenal()); if (!s) return; for (const [id, mag, box] of s.own) this.own.set(id, armOf(id).type === 'melee' ? {} : { mag, box }); this.bag = (Array.isArray(s.bag) ? s.bag : ALL.map((a) => a.id)).filter((id, i, L) => this.own.has(id) && L.indexOf(id) === i).slice(0, CARRY); this.held = s.held && this.bag.includes(s.held) ? s.held : null; this.wait = this.loading = 0; }
  static good(s) { return Array.isArray(s.own) && s.own.every((o) => armOf(o[0]) && [o[1], o[2]].every((v) => Number.isFinite(v) && v >= 0)) && (s.held === null || s.own.some((o) => o[0] === s.held)); }
}
/** How near a line comes to somebody standing: how far along it, how far beside them, and how high up. */
function pass(o, d, p) { const h = d.x * d.x + d.z * d.z; if (h < 1e-6) return null; const t = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / h; if (t < 0) return null; return { t, off: Math.hypot(o.x + d.x * t - p.x, o.z + d.z * t - p.z), y: o.y + d.y * t - p.y }; }
/** Is there a child anywhere near this line, or near where it ends? Then nobody pulls a trigger. */
export function childNear(o, d, far, people, room = 1.1) { for (const q of people) { if (!KIDS.has(q.kind)) continue; const s = pass(o, d, q.pos); if (s && s.t < far + 1.5 && s.off < room && s.y > -1.2 && s.y < 2.8) return q; } return null; }
/** The first thing on the line. w: { col, people, fighters, cars, max }. Returns { d, x, y, z, kind: 'wall' | 'person' | 'fighter' | 'car' | null, q, head }. */
export function trace(o, d, w) {
  let best = w.col.ray(o.x, o.y, o.z, d.x, d.y, d.z, w.max, 0.01), kind = best < w.max - 0.01 ? 'wall' : null, who = null, head = false;
  for (const [L, k] of [[w.people, 'person'], [w.fighters, 'fighter']]) for (const q of L) { if (k === 'person' && (KIDS.has(q.kind) || q.gone || q.away)) continue; if (k === 'fighter' && q.down) continue; const s = pass(o, d, q.pos), tall = (q.tall ?? 1) * (q.big ? 1.95 : 1.78); if (s && s.t < best && s.off < 0.33 && s.y > 0 && s.y < tall) { best = s.t; kind = k; who = q; head = s.y > tall - 0.3 && s.off < 0.2; } }
  for (const c of w.cars) for (const [a, r] of c.spec.discs) { const s = pass(o, d, { x: c.pos.x + Math.sin(c.yaw) * a, y: c.pos.y, z: c.pos.z + Math.cos(c.yaw) * a }); if (!s || s.off > r * 0.92 || s.y < 0.1 || s.y > c.spec.high * 0.95) continue; const t = Math.max(0, s.t - Math.sqrt(r * r - s.off * s.off)); if (t < best && t > 0.4) { best = t; kind = 'car'; who = c; } }
  return { d: best, x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best, kind, q: who, head };
}
/** A direction, thrown off by up to `r` radians. */
export function stray(d, r, rnd) { const a = rnd() * Math.PI * 2, k = Math.sqrt(rnd()) * r, h = Math.hypot(d.x, d.z) || 1, ux = d.z / h, uz = -d.x / h, x = Math.cos(a) * k, y = Math.sin(a) * k, q = { x: d.x + ux * x - d.x * d.y * y, y: clamp(d.y + h * y, -1, 1), z: d.z + uz * x - d.z * d.y * y }, l = Math.hypot(q.x, q.y, q.z); return { x: q.x / l, y: q.y / l, z: q.z / l }; }
