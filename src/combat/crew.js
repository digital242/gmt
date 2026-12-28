// Bhairav's men. They stand about, notice, look for you, take turns, lose heart, and go home. Pure logic: no rendering, no DOM.
import { bend, swing } from '../world/bend.js';
import { PAL } from '../story/pal.js';
import { clamp, lerp, makeRng, wrapAngle } from '../core/math.js';
import { Controller } from '../player/controller.js';
import { pickUp, steer } from '../player/steer.js';
import { groundHeight, inTank, isBelow } from '../world/layout.js';
import { Fighter, MOVES } from './fighter.js';
import { WEAPONS } from './weapons.js';

export const KIND = {
  collector: { model: 'rane_a', max: 46, power: 0.8, moves: ['swing', 'swing', 'hook'], cover: 0.16, weapon: 'spanner', lungs: 0.5 },
  batsman:   { model: 'rane_a', max: 50, power: 0.8, moves: ['lathi', 'sweep2'], cover: 0.2, weapon: 'bat', lungs: 0.5 },
  rodman:    { model: 'rane_a', max: 50, power: 0.8, moves: ['lathi', 'sweep2'], cover: 0.2, weapon: 'rod', lungs: 0.45 },
  lathi:     { model: 'rane_a', max: 52, power: 0.9, moves: ['lathi', 'lathi', 'sweep2'], cover: 0.26, weapon: 'lathi', lungs: 0.5 },
  strongman: { model: 'rane_b', max: 110, power: 1, moves: ['pound'], cover: 0, tough: true, big: true, weapon: 'hammer', lungs: 0.6 },
};
/** Where they collect. book: the ledger on its trunk. men: kind, and where they stand and stroll to, from the middle. */
// Kesari's people: black suits, black glasses, and very little to say.
Object.assign(KIND, {
  suit:  { model: 'suit_a', max: 48, power: 0.7, moves: ['swing', 'hook', 'swing'], cover: 0.2, weapon: 'spanner', lungs: 0.55 },
  baton: { model: 'suit_a', max: 50, power: 0.7, moves: ['lathi', 'sweep2'], cover: 0.22, weapon: 'rod', lungs: 0.5 },
  // The palace's people. They do not speak, and they do not hurry.
  mask:   { model: 'keeper', max: 54, power: 0.75, moves: ['lathi', 'sweep2', 'lathi'], cover: 0.28, weapon: 'lathi', lungs: 0.6 },
  warden: { model: 'warden', max: 118, power: 0.95, moves: ['pound'], cover: 0, tough: true, big: true, weapon: 'hammer', lungs: 0.65 },
  // The traffic police. They would much rather write than fight.
  cop:   { model: 'cop', max: 56, power: 0.75, moves: ['lathi', 'sweep2', 'lathi'], cover: 0.24, weapon: 'lathi', lungs: 0.55 },
  bull:  { model: 'suit_b', max: 105, power: 0.9, moves: ['pound'], cover: 0, tough: true, big: true, weapon: 'hammer', lungs: 0.6 },
});
/** Written down on the plan, and then moved with the streets. */
const moved = (p) => { const o = bend(p.x, p.z), off = (x, z) => { const q = bend(p.x + x, p.z + z); return [q.x - o.x, q.z - o.z]; }, b = bend(p.book[0], p.book[1]); return { ...p, ...o, book: [b.x, b.z, p.book[2] + swing(p.x, p.z, Math.abs(p.x) < 6 ? 'z' : 'x')], men: p.men.map(([k, x, z, u, v]) => [k, ...off(x, z), ...off(u, v)]) }; };
export const POSTS = [
  { name: 'the south bazaar', x: 0, z: 74, book: [3.1, 69.9, -Math.PI / 2], men: [['collector', 1.2, -2.5, -3, 1], ['batsman', -2, 3.5, 2.5, 6]] },
  { name: 'the north bazaar', x: 0, z: -74, book: [-4.3, -78, Math.PI / 2], men: [['collector', -2.5, -3, 3, -5], ['rodman', 2, 4, -2.5, 6], ['lathi', 0, 0, 7, 0]] },
  { name: 'the east gate road', x: 110, z: 36, book: [106, 33.2, 0], men: [['lathi', -2.5, 0, -8, 0.6], ['batsman', 1, 1, 8, 0], ['lathi', 0, 0.5, 0, -7]] },
  { name: 'the west cross', x: -110, z: 36, book: [-106, 33.2, 0], men: [['strongman', 2.5, 0, 0, 0], ['rodman', -2, 0.8, -8, 0]] },
  { name: 'the old quarter', x: -110, z: -112, book: [-106, -114.3, 0], men: [['strongman', 2.2, -0.3, 1, 0.5], ['lathi', -2, 1, -8, 0.6], ['lathi', 0, 1, 0, 8], ['collector', 5, 0.8, 9, 0]] },
].map(moved);
export const WAKE = 62, SLEEP = 74, LEASH = 46, NO = { sprint: false, walk: false, jump: false }, STILL = { x: 0, z: 0 };

class Man {
  constructor(col, post, [kind, x, z, x2, z2], rng) {
    this.kind = kind; this.spec = KIND[kind]; this.post = post; this.home = { x: post.x + x, z: post.z + z, y: post.at !== undefined ? post.at : post.y > 20 ? post.y + 1 : post.street ? 0.9 : undefined }; this.walk = { x: post.x + x2, z: post.z + z2 }; this.ctrl = new Controller(col); this.ctrl.setStage('guard'); this.rng = rng;
    this.f = new Fighter(this.ctrl, { side: 'rane', name: kind, max: this.spec.max, power: this.spec.power, tough: this.spec.tough, big: this.spec.big, armed: 999, weapon: this.spec.weapon, lungs: this.spec.lungs }); if (!this.spec.weapon) this.f.armed = 0; this.settle();
  }
  settle() { this.ctrl.teleport(this.home.x, this.home.z, this.rng() * 6.28, this.home.y); this.f.hp = this.f.max; this.f.wind = 100; this.f.spent = false; if (this.spec.weapon) this.f.take(this.spec.weapon, 999); this.f.reset(); this.f.gone = false; Object.assign(this, { mind: 'post', alarm: 0, last: null, lost: 0, wait: 1 + this.rng() * 4, out: false, bend: 1, spin: this.rng.chance(0.5) ? 1 : -1, cover: 0, beaten: 0, foe: null, way: null, wayT: 0, apart: 0, stuck: 0, idle: 0, away: false, flee: null, next: null }); }
  get pos() { return this.ctrl.pos; }
}

export class Crew {
  constructor(col, arena, seed = 5, posts = POSTS) { this.col = col; this.arena = arena; this.rng = makeRng(seed, 3); this.here = null; this.truce = 0; this.turns = new Map(); this.drops = []; this.extra = []; this.fallen = []; this.words = []; this.hush = 0; this.posts = posts.map((p) => ({ ...p, y: groundHeight(p.x, p.z), men: p.men.map((m) => new Man(col, p, m, this.rng)), torn: false, cleared: false, away: 0 })); this.on = false; }
  get men() { return this.extra.length ? [...(this.here?.men ?? []), ...this.extra] : this.here?.men ?? []; }
  get fighting() { return this.men.filter((m) => m.mind === 'fight' && !m.out); }
  say(text) { if (this.hush > 0 || this.mute) return; this.hush = 3.2; this.words.push(text); }
  era(on) { this.on = on; if (!on) { this.#leave(); this.dismiss(); } for (const [i, p] of this.posts.entries()) { this.col.remove(`post${i}`); if (on) this.#trunk(p, i); } }
  #trunk(p, i) { const [x, z] = p.book, y = groundHeight(x, z); this.col.add(`post${i}`, [{ x0: x - 0.42, x1: x + 0.42, z0: z - 0.42, z1: z + 0.42, y0: y - 0.2, y1: y + 0.62, soft: true, sheer: true }]); }
  #leave() { for (const m of this.here?.men ?? []) this.arena.remove(m.f); this.here = null; this.turns.clear(); }
  /** Two or three more of them, out of a side street, for somebody who has called. */
  call(post, list, mind = 'fight') { for (const q of list) { const m = new Man(this.col, post, q, this.rng); m.mind = mind; m.alarm = 1; m.called = true; m.gaze = q[5] ?? 0; m.ctrl.yaw = m.gaze; m.f.gone = mind === 'stand' && m.home.x < post.x; /* the ones holding somebody are not in it */ this.extra.push(m); this.arena.add(m.f); } }
  /** Nobody else is about just now. */
  clear() { if (this.here) this.#leave(); }
  /** It is over, and they have seen how. They pick themselves up and go. */
  scatter() { for (const m of this.extra) if (!m.boss && !m.out) { m.out = true; m.f.gone = true; m.f.gone = true; m.f.reset(); m.idle = 0; m.flee = null; } this.turns.clear(); }
  /** Whoever came along goes again. */
  dismiss() { for (const m of this.extra) this.arena.remove(m.f); this.extra = []; this.turns.clear(); }

  /** w: { hero, mate, riding, trail, cam: {x, z, fx, fz} } */
  update(dt, w) {
    if (!this.on) return; const h = w.hero.pos; const low = isBelow(h.x, h.z, h.y); if (low) { if (this.here) this.#leave(); if (!this.extra.length) return; } this.truce = Math.max(0, this.truce - dt); this.hush = Math.max(0, this.hush - dt);
    if (this.here && Math.hypot(this.here.x - h.x, this.here.z - h.z) > SLEEP) this.#leave();
    if (!this.here && !this.hold && !low) for (const p of this.posts) if (Math.hypot(p.x - h.x, p.z - h.z) < WAKE) { if (p.away > (p.cleared ? 300 : 15)) { p.men.forEach((m) => m.settle()); p.cleared = false; } this.here = p; for (const m of p.men) { if (!m.away) this.arena.add(m.f); } break; }
    for (const p of this.posts) p.away = p === this.here ? 0 : p.away + dt;
    if (w.hero.state === 'out' && !this.hold) { this.spared = (this.spared ?? 0) + dt; if (this.spared > 2.4 && this.truce <= 0) { this.say('Leave it. The dead pay nothing.'); this.truce = 14; for (const m of this.men) if (!m.out) { m.mind = 'home'; m.alarm = 0; } } } else this.spared = 0;
    this.#order(dt, w); for (const m of this.men) m.boss ? m.think(dt, w) : this.#one(m, dt, w); if (this.extra.some((m) => m.away && !m.boss)) this.extra = this.extra.filter((m) => !m.away || m.boss);
    const p = this.here; if (p && !p.cleared && p.men.every((m) => m.out)) { p.cleared = true; this.won = p; }
  }

  /** Nobody hits you all at once: one man at a time steps in on each of you, and the ones you cannot see hang back. */
  #order(dt, w) {
    for (const o of [w.hero, w.mate, ...(w.allies ?? [])]) {
      if (!o) continue; let t = this.turns.get(o); if (!t) this.turns.set(o, (t = { m: null, gap: 0.8, held: 0 })); t.gap -= dt; t.held += dt;
      if (t.m && (t.m.out || t.m.mind !== 'fight' || t.m.foe !== o || t.held > 4 || (t.went && t.m.f.state !== 'attack') || t.m.f.state === 'stagger' || t.m.f.down)) { t.m = null; t.gap = lerp(0.35, 1.05, this.rng()); }
      if (t.m || t.gap > 0 || o.down || this.truce > 0) continue; let best = null, cost = Infinity;
      for (const m of this.men) { if (m.boss || m.mind !== 'fight' || m.out || m.foe !== o || !m.f.free || m.cover > 0 || m.f.spent) continue; const d = m.f.far(o); if (d > 5.5 || Math.abs(m.pos.y - o.pos.y) > 1.2) continue; const back = o === w.hero && (m.pos.x - w.cam.x) * w.cam.fx + (m.pos.z - w.cam.z) * w.cam.fz < 0.5, c = d + (back ? 4 : 0) + this.rng() * 2; if (c < cost) { cost = c; best = m; } }
      if (best) Object.assign(t, { m: best, held: 0, went: false });
    }
  }
  /** What they make of what everybody just did. */
  react(events) {
    for (const e of events) {
      const m = e.on && this.men.find((q) => q.f === e.on), by = this.men.find((q) => q.f === e.by);
      if (m?.boss) { m.feel(e); continue; }
      if (e.type === 'swing' && m && m.f.free && !m.f.spent && m.mind === 'fight' && this.rng() < m.spec.cover + m.beaten * 0.16) { m.cover = 0.75; }
      if (m && ['hit', 'break', 'knock', 'shrug', 'parry', 'block'].includes(e.type) && e.by.side !== 'rane') { if (m.mind === 'stand' && this.hold) { m.mind = 'fight'; m.alarm = 1; m.foe = e.by; } m.beaten = e.type === 'block' ? 0 : m.beaten + 1; if (e.type === 'block' && this.rng() < 0.4) m.cover = 0.05; this.#rouse(m, e.by); if (e.by.power < 1 && this.rng() < 0.4) m.foe = e.by; }
      if (e.type === 'knock' || e.type === 'out' || e.type === 'hit') for (const q of this.men) if (!q.boss && !q.out && q.mind !== 'fight' && Math.hypot(q.pos.x - e.by.pos.x, q.pos.z - e.by.pos.z) < 18) this.#rouse(q, e.by.side === 'rane' ? null : e.by);
      if (m && (e.type === 'out' || e.type === 'quiet')) this.#beat(m); if (by && e.type === 'hit') by.beaten = 0;
    }
  }
  #rouse(m, foe) { if (m.boss || m.mind === 'stand' || m.out || this.truce > 0) return; if (m.mind !== 'fight') { m.mind = 'fight'; m.lost = 0; m.apart = 0; } m.alarm = 1; if (foe && !m.foe) m.foe = foe; }
  #beat(m) { if (m.out) return; m.out = true; m.f.gone = true; m.idle = 0; if (this.mute) { if (m.spec.weapon) { this.drops.push({ kind: m.spec.weapon, x: m.pos.x + 0.5, y: m.pos.y, z: m.pos.z + 0.3, yaw: m.ctrl.yaw + 0.8, uses: WEAPONS[m.spec.weapon].uses }); m.f.armed = 0; } return; } this.fallen.push({ kind: m.kind, x: m.pos.x, y: m.pos.y, z: m.pos.z }); this.drops.push({ kind: m.spec.weapon, x: m.pos.x + 0.5, y: m.pos.y, z: m.pos.z + 0.3, yaw: m.ctrl.yaw + 0.8, uses: WEAPONS[m.spec.weapon].uses }); m.f.armed = 0; }
  /** Someone who has no idea you are there, close enough to be taken from behind. */
  unaware(f) { return f.ctrl.crouching ? this.men.find((m) => !m.boss && !m.out && m.mind !== 'fight' && m.f.free && m.f.far(f) < 1.7 && Math.abs(m.pos.y - f.pos.y) < 0.8 && Math.abs(wrapAngle(m.f.angle(f) - m.ctrl.yaw)) > 1.7) : undefined; }

  // ------------------------------------------------------------------ one man
  #sense(m, dt, w) {
    const o = w.hero, c = o.ctrl, d = m.f.far(o), low = c.crouching && !w.riding, a = Math.abs(wrapAngle(m.f.angle(o) - m.ctrl.yaw)); if (this.truce > 0 || o.state === 'out') return void (m.alarm = 0);
    const eyes = d < (low ? 9 : 17) && (a < 1.05 || (d < 1.5 && !low)) && Math.abs(o.pos.y - m.pos.y) < 7 && this.arena.clear(m.pos, o.pos, low ? 0.9 : 1.4), noise = w.riding ? 13 : c.crouching || c.mode !== 'ground' ? 0.7 : c.speed < 0.3 ? 0 : c.speed < 2 ? 2.4 : c.speed < 4.5 ? 6 : 10.5;
    if (eyes) { m.alarm += dt * lerp(3.4, 0.5, clamp(d / 17, 0, 1)) * (low ? 0.5 : 1); m.last = { ...o.pos }; if (w.riding) m.alarm = Math.min(m.alarm, 0.6); } else if (d < noise) { m.alarm = Math.max(m.alarm, Math.min(0.7, m.alarm + dt * 1.3)); m.last = { ...o.pos }; } else m.alarm = Math.max(0, m.alarm - dt * 0.2);
    if (m.alarm >= 1) { m.foe = o; this.say(this.here?.torn ? 'You again!' : this.rng.pick([w.hero.name === PAL ? 'There! The big one!' : 'There! Rahim’s boy!', 'You. You owe.', 'That one is in the book. Take them!'])); for (const q of this.men) if (!q.out && Math.hypot(q.pos.x - m.pos.x, q.pos.z - m.pos.z) < 20) this.#rouse(q, null); }
  }
  #walk(m, dt, to, how, ask = {}, watch) { // how: 'walk', 'run' or 'sprint'
    const p = m.pos, d = Math.hypot(to.x - p.x, to.z - p.z), dir = steer(this.col, m, p, to), was = { ...p }; const k = how === 'walk' ? clamp(d / 0.6, 0.25, 1) : clamp(d / 1.2, 0.35, 1);
    m.f.update(dt, { x: dir.x * k, z: dir.z * k }, { ...NO, walk: how === 'walk', sprint: how === 'sprint' }, { ...ask, watch }); if (inTank(p.x, p.z)) Object.assign(p, was); m.stuck = d > 0.8 && Math.hypot(p.x - was.x, p.z - was.z) < dt * 0.25 ? m.stuck + dt : Math.max(0, m.stuck - dt * 2); return d;
  }
  #stand(m, dt, yaw, ask = {}) { const p = m.pos, was = { ...p }; m.f.update(dt, STILL, NO, { ...ask, watch: yaw }); if (inTank(p.x, p.z)) Object.assign(p, was); }

  #one(m, dt, w) {
    const f = m.f, p = m.pos; if (m.away) return; m.cover = Math.max(0, m.cover - dt); m.idle += dt; m.wayT -= dt;
    if (m.out) return this.#beaten(m, dt, w);
    if (!f.free) return this.#stand(m, dt, m.foe ? f.angle(m.foe) : undefined, { guard: m.cover > 0 });
    if (m.mind === 'stand') return this.#stand(m, dt, m.gaze); if (m.mind !== 'fight') this.#sense(m, dt, w);
    if (m.mind === 'post') {
      if (m.alarm > 0.3) { m.mind = 'notice'; m.idle = 0; return this.#stand(m, dt); }
      if (m.wait > 0) { m.wait -= dt; return this.#stand(m, dt, m.gaze); }
      if (this.#walk(m, dt, m.home, 'walk') < 0.5 || m.stuck > 2) { [m.home, m.walk] = [m.walk, m.home]; m.wait = 3 + this.rng() * 5; m.stuck = 0; m.gaze = this.rng.chance(0.5) ? m.ctrl.yaw + this.rng.range(-1.6, 1.6) : undefined; }
    } else if (m.mind === 'notice') { // stop, look, then go and see
      if (m.alarm < 0.05) { m.mind = 'post'; return this.#stand(m, dt); } const a = Math.atan2(m.last.x - p.x, m.last.z - p.z); if (m.idle < 1.3 || w.riding) this.#stand(m, dt, a); else if (this.#walk(m, dt, m.last, 'walk') < 1.2 || m.stuck > 1.5) { m.mind = 'search'; m.idle = 0; m.gaze = m.ctrl.yaw; }
    } else if (m.mind === 'search') {
      if (m.idle > 7) { m.mind = 'home'; this.say(this.rng.pick(['Nobody.', 'They always come back.'])); return this.#stand(m, dt); }
      if (m.last && Math.hypot(m.last.x - p.x, m.last.z - p.z) > 1.5 && m.stuck < 1.5) { const q = this.#route(m, m.last, w); this.#walk(m, dt, q, 'run'); } else this.#stand(m, dt, (m.gaze ?? m.ctrl.yaw) + Math.sin(m.idle * 1.5) * 1.5);
    } else if (m.mind === 'home') {
      f.hp = Math.min(f.max, f.hp + dt * 6); if (this.#walk(m, dt, m.home, 'walk') < 0.6) { m.mind = 'post'; m.wait = 2; m.stuck = 0; m.foe = null; m.beaten = 0; } else if (m.stuck > 3 && !this.#seen(p, w) && !this.#seen(m.home, w)) { m.ctrl.teleport(m.home.x, m.home.z); m.stuck = 0; }
    } else this.#fight(m, dt, w);
    for (const q of this.men) if (q !== m && !q.out) { const dx = p.x - q.pos.x, dz = p.z - q.pos.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0.01) { p.x += (dx / d) * dt; p.z += (dz / d) * dt; } }
  }
  #seen(q, w) { const dx = q.x - w.cam.x, dz = q.z - w.cam.z; return Math.hypot(dx, dz) < 60 && dx * w.cam.fx + dz * w.cam.fz > 0; }
  /** Straight at it when nothing is in between, otherwise round by the way they went. */
  #route(m, to, w) { if (this.arena.clear(m.pos, to)) return to; if (m.wayT <= 0) { m.wayT = 0.4; m.way = pickUp(w.trail, (a, b) => this.arena.clear(a, b), m.pos); } return m.way ?? to; }

  #fight(m, dt, w) {
    const f = m.f, p = m.pos; let o = m.foe; const mate = w.mate && !w.mate.down ? w.mate : null;
    const own = w.allies ?? []; if (own.includes(o) && o.down) o = m.foe = w.hero; if (own.length && o === w.hero && this.fighting.filter((q) => q.foe === w.hero).length > 1) { const a = own.find((q) => !q.down && q.far(f) < 9 && !this.men.some((k) => k !== m && !k.out && k.foe === q)); if (a) o = m.foe = a; }
    if (!o || (o !== w.hero && o !== w.mate && !own.includes(o)) || (o.down && mate && o !== mate)) o = m.foe = w.hero.down && mate ? mate : w.hero; if (o === w.mate && !mate) o = m.foe = w.hero;
    if (mate && o === w.hero && !this.men.some((q) => q !== m && !q.out && q.foe === mate) && this.fighting.length > 1 && f.far(mate) + 1 < f.far(o)) o = m.foe = mate;
    const d = f.far(o), dy = o.pos.y - p.y, a = f.angle(o), sight = this.arena.clear(p, o.pos), high = Math.abs(dy) > 1.5 || o.ctrl.mode !== 'ground';
    if (sight) { m.lost = 0; m.last = { ...o.pos }; } else m.lost += dt; m.apart = high && d < 9 ? m.apart + dt : Math.max(0, m.apart - dt);
    if (m.lost > 6 || (w.riding && d > 14)) { m.mind = 'search'; m.idle = 0; m.stuck = 0; m.alarm = 0.5; return this.#stand(m, dt); }
    if (Math.hypot(p.x - m.post.x, p.z - m.post.z) > LEASH || m.apart > 9) { m.mind = 'home'; m.alarm = 0; this.say(m.apart > 9 ? 'Sit up there, then. The debt will wait.' : 'Run, then. Everybody comes back.'); m.apart = 0; return this.#stand(m, dt); }
    const t = this.turns.get(o), mine = t?.m === m, ask = { guard: m.cover > 0 && d < 3, watch: a };
    if (m.cover > 0 && d < 3) return this.#stand(m, dt, a, ask);
    if (d > 6 || !sight) return void this.#walk(m, dt, this.#route(m, high && !sight ? m.last ?? o.pos : o.pos, w), d > 11 ? 'sprint' : 'run');
    if (o.down || w.riding || high) { if (d > 3.6) this.#walk(m, dt, o.pos, 'walk', {}, a); else this.#stand(m, dt, a); return; }
    if (mine) { // his turn: in, and swing
      const name = (m.next ??= this.rng.pick(m.spec.moves)), mv = MOVES[name]; if (d < mv.reach + (f.gear?.reach ?? 0) + mv.step * 0.62) { t.went = true; m.next = null; f.start(name, o); return this.#stand(m, dt, a); } return void this.#walk(m, dt, o.pos, 'run', { cap: 3.4 }, a);
    }
    // Otherwise keep a wary distance, circling, with room between him and the next man.
    const i = this.men.indexOf(m), R = (f.spent ? 3.6 : 2.75) + (i % 3) * 0.4 + (m.spec.big ? 0.3 : 0), s = Math.sin(a), c = Math.cos(a); if (this.rng() < dt * 0.25) m.spin = -m.spin; let x = s * clamp((d - R) * 1.4, -1, 1) + c * m.spin * 0.45, z = c * clamp((d - R) * 1.4, -1, 1) - s * m.spin * 0.45;
    for (const q of this.men) if (q !== m && !q.out) { const ex = p.x - q.pos.x, ez = p.z - q.pos.z, e = Math.hypot(ex, ez); if (e < 1.9 && e > 0.01) { x += (ex / e) * (1.9 - e); z += (ez / e) * (1.9 - e); } }
    const l = Math.hypot(x, z); if (l < 0.12) return this.#stand(m, dt, a); const dir = steer(this.col, m, p, { x: p.x + (x / l) * 1.1, z: p.z + (z / l) * 1.1 }), was = { ...p }; if (!dir.x && !dir.z) m.spin = -m.spin; const k = Math.min(1, l); f.update(dt, { x: dir.x * k, z: dir.z * k }, NO, { watch: a, cap: 1.9 }); if (inTank(p.x, p.z)) Object.assign(p, was);
  }
  /** Down, then up again, and away. Nobody in this city dies over a ledger. */
  #beaten(m, dt, w) {
    const f = m.f, p = m.pos; if (f.state === 'out') { if (m.idle > 9 && !this.fighting.length) { f.revive(1); m.flee = this.#wayOut(p, w.hero.pos); } return this.#stand(m, dt); }
    if (!f.free) return this.#stand(m, dt); const d = f.far(w.hero); if (d > 34 || (d > 12 && !this.#seen(p, w))) { m.away = true; return this.arena.remove(f); }
    m.flee ??= this.#wayOut(p, w.hero.pos); if (this.#walk(m, dt, m.flee, 'run') < 2 || m.stuck > 1) { m.flee = this.#wayOut(p, w.hero.pos); m.stuck = 0; }
  }
  #wayOut(p, from) { const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => { let k = 0; for (let i = 1; i < 14; i++) { const q = { x: p.x + x * i * 1.5, z: p.z + z * i * 1.5 }; if (this.col.blocked(q.x, q.z, 0.3, p.y + 0.6, p.y + 1.6) || inTank(q.x, q.z)) break; k = i; } const q = { x: p.x + x * k * 1.5, z: p.z + z * k * 1.5 }; return { ...q, v: Math.hypot(q.x - from.x, q.z - from.z) + this.rng() }; }); return s.reduce((b, q) => (q.v > b.v ? q : b)); }
}
