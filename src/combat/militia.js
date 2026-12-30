// The soldiers of the base. They stand, they walk their round, they tell somebody once to turn back; after that they shoot. They keep
// their distance, they step aside, they get behind something while they load, and no more than a few of them fire at the same time.
// Pure logic: no rendering, no DOM.
import { clamp, makeRng, wrapAngle } from '../core/math.js';
import { Controller } from '../player/controller.js';
import { steer } from '../player/steer.js';
import { armOf } from '../world/arms-plan.js';
import { Fighter } from './fighter.js';

/** gun: what they carry and leave behind. near, far: how close they like it. burst: how many shots, and then a breath. sharp: how often a shot goes where it should, at twenty metres. */
export const RANKS = {
  guard: { max: 95, gun: 'prahari', near: 11, far: 27, burst: [3, 6], sharp: 0.4, model: 'cop' }, scout: { max: 80, gun: 'saaya', near: 7, far: 18, burst: [5, 9], sharp: 0.36, model: 'cop', bombs: true },
  sniper: { max: 75, gun: 'chakor', near: 0, far: 200, burst: [1, 1], sharp: 0.8, still: true, model: 'cop' }, heavy: { max: 210, gun: 'chakri', near: 9, far: 22, burst: [14, 26], sharp: 0.24, slow: true, big: true, model: 'suit_b' },
};
const REACH = 150, MOST = 16, GO = { sprint: false, walk: false, jump: false }, NONE = { x: 0, z: 0 }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
class Soldier {
  constructor(col, q, rng, ground) { this.kind = q.kind; this.spec = RANKS[q.kind]; this.q = q; this.rng = rng; this.called = !!q.called; this.ctrl = new Controller(col); this.ctrl.setStage('guard'); this.f = new Fighter(this.ctrl, { side: 'army', name: q.kind, max: this.spec.max, power: 1, armed: 0, big: this.spec.big, tough: this.spec.big, lungs: 1 }); this.y0 = ground(q.x, q.z) + (q.up ?? 0); this.settle(); }
  settle() { const q = this.q; this.ctrl.teleport(q.x, q.z, q.yaw, this.y0 + 0.4); if (q.up) this.ctrl.pos.y = this.y0; this.f.hp = this.f.max; this.f.reset(); this.f.gone = false; this.f.aims = null; Object.assign(this, { mind: this.called ? 'fight' : 'post', out: false, away: false, wary: 0, seen: 0, lost: 0, leg: 0, rest: 1 + this.rng() * 3, shots: 0, gap: 0, loading: 0, mag: armOf(this.spec.gun).mag, to: null, think: 0, stuck: 0, fallen: 0, bomb: 6 + this.rng() * 10, pitch: 0, dropped: false }); }
  get pos() { return this.ctrl.pos; }
}
export class Militia {
  constructor(col, arena, guards, ground, seed = 31) { this.col = col; this.arena = arena; this.ground = ground; this.rng = makeRng(seed, 5); this.list = guards.map((q) => new Soldier(col, q, this.rng, ground)); this.cues = []; this.near = []; this.told = 0; this.quiet = 99; this.scan = 0; }
  /** Whoever is close enough to matter. */
  get men() { return this.near; }
  get fighting() { return this.near.filter((m) => m.mind === 'fight' && !m.out); }
  /** How many can see him just now. */
  get eyes() { return this.near.filter((m) => !m.out && m.seen > 0.2).length; }
  clear() { for (const m of this.near) this.arena.remove(m.f); this.near = []; this.list = this.list.filter((m) => !m.called); for (const m of this.list) m.settle(); this.told = 0; }
  /** More of them, wherever they are wanted. at: [{ x, z, y }]. */
  send(at, kinds) { at.forEach((p, i) => { const m = new Soldier(this.col, { ...p, yaw: 0, kind: kinds[i % kinds.length], called: true }, this.rng, () => p.y); m.mind = 'fight'; this.list.push(m); }); }
  alert(p, r = 90) { for (const m of this.near) if (!m.out && far(m.pos, p) < r) { m.mind = 'fight'; m.lost = 0; } }
  /** What was just done to somebody. */
  react(events) { for (const e of events) { const m = e.on && this.near.find((q) => q.f === e.on); if (!m) continue; if (e.type === 'out' || m.f.hp <= 0) this.#fall(m); this.cues.push(['hurt', m]); this.alert(m.pos, 60); m.to = null; m.think = 0; } }
  #fall(m) { if (m.out) return; m.out = true; m.f.gone = true; m.fallen = 0; if (!m.dropped) { m.dropped = true; this.cues.push(['drop', m, m.spec.gun]); } }

  /** w: { hero: his Fighter, riding, high: metres above the ground, inside: on their ground, wanted: the army is after him, armed: a gun in his hands, clear(a, b, y), ok(m, to): may this one shoot at all } */
  update(dt, w) {
    const h = w.hero.pos; if ((this.scan -= dt) <= 0) { this.scan = 0.5; const L = this.list.filter((m) => !m.away && far(m.pos, h) < REACH).sort((a, b) => far(a.pos, h) - far(b.pos, h)).slice(0, MOST); for (const m of this.near) if (!L.includes(m)) this.arena.remove(m.f); for (const m of L) if (!this.near.includes(m)) this.arena.add(m.f); this.near = L; for (const m of this.list) if (m.called && !w.wanted && ((m.idle = (m.idle ?? 0) + 0.5) > 5 || far(m.pos, h) > 45)) m.away = true; for (const m of this.list) if (!L.includes(m)) { if (m.called && (far(m.pos, h) > REACH || !w.wanted)) m.away = true; else if (!m.called && far(m.pos, h) > REACH + 40 && (m.out ? (m.gone = (m.gone ?? 0) + 0.5) > 150 : m.mind !== 'post')) { m.settle(); m.gone = 0; } } if (this.list.some((m) => m.called && m.away)) { for (const m of this.near) if (m.away) this.arena.remove(m.f); this.near = this.near.filter((m) => !m.away); this.list = this.list.filter((m) => !(m.called && m.away)); } }
    if (!w.wanted && w.inside && this.eyes) { this.told += dt; if (this.told - dt <= 0) this.cues.push(['told', this.near.find((m) => m.seen > 0.2)]); if (this.told > 7) this.cues.push(['alarm']); } else if (!w.inside) this.told = Math.max(0, this.told - dt * 0.4);
    let firing = this.near.filter((m) => m.shots > 0).length; for (const m of this.near) firing = this.#one(m, dt, w, firing);
  }
  #one(m, dt, w, firing) {
    const f = m.f, p = m.pos, o = w.hero, S = m.spec, A = armOf(S.gun); if (m.out) { m.fallen += dt; f.update(dt, NONE, GO, {}); return firing; } if (f.hp <= 0) { this.#fall(m); return firing; }
    const d = f.far(o), a = f.angle(o), eye = { x: p.x, y: p.y, z: p.z }, up = (o.pos.y + (w.riding ? 0.9 : 1.1)) - (p.y + 1.4), sight = d < (m.q.up ? 170 : 110) && w.clear(eye, o.pos), front = Math.abs(wrapAngle(a - m.ctrl.yaw)) < 1.15 || d < 7 || m.mind === 'fight', can = sight && front && o.state !== 'out' && (!o.ctrl.crouching || d < 26 || m.mind === 'fight') && (w.high < 90 || w.wanted);
    m.seen = can ? Math.min(1, m.seen + dt * (d < 30 ? 3 : 1.4)) : Math.max(0, m.seen - dt * 1.5); m.pitch = Math.atan2(up, Math.max(1, d)); if (can && m.seen > 0.6 && (w.wanted || (w.armed && w.inside && d < 45))) { if (m.mind !== 'fight') { m.mind = 'fight'; m.lost = 0; if (!w.wanted) this.cues.push(['alarm']); } }
    if (!f.free) { f.update(dt, NONE, GO, {}); return firing; }
    if (m.mind !== 'fight') { f.aims = 'port'; const look = m.seen > 0.3 ? a : undefined; if (m.seen > 0.3 || !m.q.path) { if (!m.q.path && m.seen <= 0.3 && !m.q.up && far(p, m.q) > 1.2) { this.#go(m, dt, m.q, 'walk'); return firing; } f.update(dt, NONE, GO, { watch: look ?? m.q.yaw + Math.sin((m.rest += dt * 0.3)) * 0.5 }); return firing; } if (m.rest > 0) { m.rest -= dt; f.update(dt, NONE, GO, {}); return firing; } const t = m.q.path[m.leg % m.q.path.length]; if (this.#go(m, dt, t, 'walk') < 1 || m.stuck > 2) { m.leg++; m.stuck = 0; m.rest = 1 + this.rng() * 2.5; } return firing; }
    // Shooting it out.
    f.aims = 'aim2'; m.lost = can ? 0 : m.lost + dt; if (!w.wanted && m.lost > 12) { m.mind = 'post'; m.seen = 0; return firing; } m.gap -= dt; m.think -= dt; m.bomb -= dt; if (m.loading > 0 && (m.loading -= dt) <= 0) m.mag = A.mag;
    if (S.bombs && m.bomb <= 0 && can && d > 11 && d < 27 && !w.riding) { m.bomb = 13 + this.rng() * 8; this.cues.push(['bomb', m, { x: o.pos.x + (this.rng() - 0.5) * 3, y: o.pos.y, z: o.pos.z + (this.rng() - 0.5) * 3 }]); m.gap = 1.2; }
    if (m.shots > 0 && can && m.loading <= 0) { if (m.gap <= 0) { m.shots--; m.mag--; m.gap = Math.max(0.055, A.gap * (S.still ? 1.6 : 1.25)); if (w.ok(m, o.pos)) { const k = S.sharp * clamp(1.25 - d / (S.still ? 260 : 60), 0.12, 1) * (o.ctrl.speed > 4.2 ? 0.55 : o.ctrl.speed > 1.5 ? 0.8 : 1) * (o.ctrl.crouching ? 0.7 : 1) * (w.riding ? (Math.abs(w.riding.v) > 12 ? 0.5 : 1.2) : 1); this.cues.push(['shot', m, this.rng() < k, A]); } if (m.mag <= 0) { m.loading = A.load * 1.1; m.shots = 0; m.to = null; m.think = 0; } if (!m.shots) m.gap = S.still ? 2.6 + this.rng() * 1.6 : 0.8 + this.rng() * 1.5; } }
    else { if (m.shots > 0) { m.shots = 0; firing--; } if (can && m.gap <= 0 && m.loading <= 0 && firing < (w.riding ? 7 : 5) && m.seen > 0.5) { m.shots = S.burst[0] + Math.floor(this.rng() * (S.burst[1] - S.burst[0] + 1)); firing++; m.gap = S.still ? 0.9 : 0.25; if (S.still) this.cues.push(['glint', m]); } }
    if (S.still || m.q.up) { f.update(dt, NONE, GO, { watch: a }); return firing; }
    if (m.think <= 0 || !m.to || far(p, m.to) < 0.7 || m.stuck > 0.8) { m.think = 1.4 + this.rng() * 2.2; m.stuck = 0; m.to = this.#place(m, w, d, a, can); }
    const run = !can || d > S.far + 8; this.#go(m, dt, m.to, S.slow ? 'walk' : run ? 'sprint' : 'run', a, m.shots > 0 ? 1.7 : S.slow ? 1.9 : 9); for (const q of this.near) if (q !== m && !q.out) { const dx = p.x - q.pos.x, dz = p.z - q.pos.z, e = Math.hypot(dx, dz); if (e < 1.5 && e > 0.01) { p.x += (dx / e) * dt * 1.4; p.z += (dz / e) * dt * 1.4; } } return firing;
  }
  /** Where to next: nearer when too far, back when too near, aside in between, and out of sight to load or when it hurts. */
  #place(m, w, d, a, can) {
    const p = m.pos, o = w.hero.pos, S = m.spec, hide = m.loading > 0 || m.f.hp < m.f.max * 0.35; let best = null, top = -Infinity; for (let i = 0; i < 9; i++) { const t = a + (this.rng() - 0.5) * (d > S.far ? 1.5 : 5.4), r = 2.5 + this.rng() * (d > S.far ? 9 : 5), q = { x: p.x + Math.sin(t) * r, z: p.z + Math.cos(t) * r, y: p.y }; if (this.col.blocked(q.x, q.z, 0.4, p.y + 0.6, p.y + 1.6) || Math.abs(this.col.floor(q.x, q.z, 0.2, p.y + 1) - p.y) > 0.8) continue; const e = far(q, o), see = w.clear(q, o), v = -Math.max(0, e - S.far) * 0.5 - Math.max(0, S.near - e) * 0.7 + (hide ? (see ? -4 : 4) : see ? 2.5 : -1.5) + this.rng() * 1.5 - (can ? 0 : e * 0.12); if (v > top) { top = v; best = q; } } return best ?? { x: p.x, z: p.z };
  }
  #go(m, dt, to, how, watch, cap) { const p = m.pos, d = far(to, p), dir = steer(this.col, m, p, to), was = { ...p }, k = how === 'walk' ? clamp(d / 0.6, 0.25, 1) : clamp(d / 1.2, 0.35, 1); m.f.update(dt, { x: dir.x * k, z: dir.z * k }, { ...GO, walk: how === 'walk', sprint: how === 'sprint' }, { watch, ...(cap && { cap }) }); m.stuck = d > 0.8 && Math.hypot(p.x - was.x, p.z - was.z) < dt * 0.25 ? m.stuck + dt : Math.max(0, m.stuck - dt * 2); return d; }
}
