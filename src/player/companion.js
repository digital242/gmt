// Your best friend: comes along, keeps out of the way, climbs what you climbed, rides with you, fights beside you and picks you up.
// Pure logic: no rendering, no DOM.
import { clamp, lerp, makeRng, wrapAngle } from '../core/math.js';
import { Fighter } from '../combat/fighter.js';
import { inTank } from '../world/layout.js';
import { Controller } from './controller.js';
import { MIGHT, PAL } from '../story/pal.js';
import { steer } from './steer.js';

const STILL = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false };
/** The same body does for either of them, whichever one you are not playing. */
const VOICE = { [PAL]: { up: 'I am up. Who saw that? Nobody saw that.', help: ['Up, brother. I have carried you home before.', 'Get up. You still owe me lunch.'] }, Ira: { up: 'I am up. I am up.', help: ['Up. You still owe me an engine.', 'On your feet, mechanic.'] }, Viraj: { up: 'Still here.', help: ['Take my hand.', 'Up. I am not driving that car home.'] } };
export class Companion {
  constructor(col, arena) { this.col = col; this.arena = arena; this.ctrl = new Controller(col); this.ctrl.setStage('adult'); this.f = new Fighter(this.ctrl, { side: 'us', name: PAL, max: MIGHT.max, power: MIGHT.power, heal: 9 }); this.rng = makeRng(24, 7); this.here = false; this.mode = 'follow'; this.i = 0; this.stuck = 0; this.bend = 1; this.cool = 1; this.words = []; this.behind = 0; this.t = 0; this.acc = 0; this.going = false; }
  get pos() { return this.ctrl.pos; }
  join(p, trail) { if (p) this.ctrl.teleport(p.x, p.z, p.yaw ?? 0); if (p?.y !== undefined) this.ctrl.pos.y = p.y; this.f.hp = this.f.max; this.f.reset(); this.f.gone = false; this.here = true; this.mode = 'follow'; this.i = trail.end; this.arena.add(this.f); }
  /** On an errand of their own: off to there, and out of the story for a while. */
  send(to) { this.mode = 'away'; this.to = to; this.stuck = 0; this.f.reset(); this.ctrl.crouching = false; }
  leave() { this.mode = 'follow'; this.here = false; this.arena.remove(this.f); }
  #seen(q, w) { const dx = q.x - w.cam.x, dz = q.z - w.cam.z, d = Math.hypot(dx, dz); return d < 70 && (d < 3 || (dx * w.cam.fx + dz * w.cam.fz) / d > 0.45); }
  #free(x, z, y) { const f = this.col.floor(x, z, 0.2, y + 0.45); return !inTank(x, z, y) && Math.abs(f - y) < 0.7 && !this.col.blocked(x, z, 0.32, f + 0.46, f + 1.7); }

  /** w: { hero, trail, crew, riding, cam: {x, z, fx, fz} } */
  update(dt, w) {
    if (!this.here) return; const f = this.f, c = this.ctrl; this.t += dt; this.cool -= dt; this.d = f.far(w.hero);
    if (this.leap) return; /* under a cloth of his own; he is there when you land */ if (this.mode === 'ride') { if (w.riding) { this.last = w.riding; Object.assign(c.pos, w.riding.pos); c.yaw = w.riding.yaw; c.vel.x = w.riding.vel.x; c.vel.z = w.riding.vel.z; this.i = w.trail.end; return; } this.#getOut(w); }
    if (this.mode === 'away') { this.i = w.trail.end; if (this.#move(dt, this.to, 'run') < 2.3 || (this.d > 14 && !this.#seen(this.pos, w)) || this.d > 55) this.leave(); return; }
    if (this.mode === 'replay') return this.#replay(dt, w);
    if (f.state === 'out') { this.mode = 'follow'; f.update(dt, STILL, NO); if (f.t > 6) { f.revive(f.max * 0.5); this.words.push((VOICE[f.name] ?? VOICE.Viraj).up); } return; }
    if (!f.free) return f.update(dt, STILL, NO, { watch: this.foe ? f.angle(this.foe.f) : undefined, target: this.foe?.f, light: this.more > 0 && this.more-- > 0 });
    if (w.riding) return this.#board(dt, w);
    if (w.hero.state === 'out' && this.d < 30) return this.#help(dt, w);
    const foe = this.#threat(w); if (foe) return this.#fight(dt, w, foe); this.foe = null; this.mode = 'follow'; this.#follow(dt, w);
  }
  #move(dt, to, how, watch, cap) { const c = this.ctrl, p = c.pos, was = { x: p.x, z: p.z }, dir = steer(this.col, this, p, to, 0.32), d = Math.hypot(to.x - p.x, to.z - p.z); this.f.update(dt, dir, { ...NO, walk: how === 'walk', sprint: how === 'sprint' }, { watch, cap }); const m = Math.hypot(p.x - was.x, p.z - was.z); this.stuck = d > 0.5 && m < dt * 0.4 ? this.stuck + dt : Math.max(0, this.stuck - dt * 3); return d; }
  #stay(dt, watch) { this.stuck = 0; this.f.update(dt, STILL, NO, { watch }); }

  // ------------------------------------------------------------------ keeping up
  #follow(dt, w) {
    const T = w.trail, h = w.hero, c = this.ctrl, p = c.pos, hc = h.ctrl, level = Math.abs(h.pos.y - p.y) < 0.9, foot = hc.mode === 'ground' && hc.grounded; if (this.i < T.first) { this.i = T.first; this.stuck += 1; }
    const want = hc.crouching && hc.speed < 2.2 && this.d < 9; if (want !== c.crouching && (want || c.canStand)) c.crouching = want;
    if (this.d < (this.going ? 1.9 : 3) && level && this.arena.clear(p, h.pos)) { // near enough
      this.going = false; this.i = T.end; const off = this.d; if (off < 0.95 && off > 0.01 && foot) { const k = (0.95 - off) * Math.min(1, dt * 9), x = p.x - ((h.pos.x - p.x) / off) * k * 1.6, z = p.z - ((h.pos.z - p.z) / off) * k * 1.6; for (const [qx, qz] of [[x, z], [p.x + (h.pos.z - p.z) * k * 2, p.z - (h.pos.x - p.x) * k * 2], [p.x - (h.pos.z - p.z) * k * 2, p.z + (h.pos.x - p.x) * k * 2]]) if (this.#free(qx, qz, p.y)) { p.x = qx; p.z = qz; break; } }
      return this.#stay(dt, hc.speed < 0.3 && this.d < 1.3 ? undefined : hc.speed > 0.6 ? hc.yaw : undefined);
    }
    this.going = true; for (let j = Math.min(T.end, this.i + 16); j > this.i; j--) { let ok = true; for (let k = this.i; k <= j && ok; k++) ok = T.at(k).foot; if (ok && Math.abs(T.at(j).y - p.y) < 0.8 && this.arena.clear(p, T.at(j), 0.7)) { this.i = j; break; } }
    let q = T.at(this.i); if (!q) return this.#stay(dt); const near = Math.hypot(q.x - p.x, q.z - p.z);
    if (q.foot && near < 0.55 && this.i < T.end) { this.i++; q = T.at(this.i); }
    if (!q.foot) { // from here on you climbed, jumped or swam: do exactly the same, once there is somewhere to arrive
      let e = this.i; while (e <= T.end && !T.at(e).foot) e++; const swims = e > T.end && T.at(T.end).mode === 'swim' && T.end - this.i > 34; if ((e > T.end && !swims) || (!swims && h.far({ pos: T.at(e) }) < 0.7 && foot)) return this.#late(dt, w, this.#stay(dt, f0(this, q))); this.mode = 'replay'; this.acc = 0; this.start = { ...p }; c.crouching = false; return this.#replay(dt, w);
    }
    const lag = T.at(T.end).s - q.s + near, how = c.crouching ? 'walk' : lag > 7 || hc.sprinting ? 'sprint' : lag > 3.4 || hc.speed > 2 ? 'run' : 'walk'; this.#move(dt, near < 0.3 && this.i === T.end ? h.pos : q, c.crouching && lag > 4 ? 'run' : how); this.lag = lag; this.#late(dt, w);
  }
  /** Too far behind, or caught on something: come back into the scene from somewhere you are not looking. */
  #late(dt, w) {
    const T = w.trail, h = w.hero.pos; if (this.d < 26 && this.stuck < 2.2) return; if (this.#seen(this.pos, w) && this.d < 40) return; if (w.hero.ctrl.mode !== 'ground') return;
    for (let i = T.end - 6, n = 0; i > T.first && n < 200; i--, n++) { const q = T.at(i); if (!q.foot || Math.abs(q.y - h.y) > 3 || Math.hypot(q.x - h.x, q.z - h.z) < 3.5 || Math.hypot(q.x - h.x, q.z - h.z) > 22 || this.#seen(q, w) || !this.#free(q.x, q.z, q.y)) continue; this.#appear(q, i); return; }
    for (let k = 0; k < 16; k++) { const a = Math.atan2(-w.cam.fx, -w.cam.fz) + (k % 2 ? 1 : -1) * k * 0.09, r = lerp(9, 15, this.rng()), q = { x: h.x + Math.sin(a) * r, y: h.y, z: h.z + Math.cos(a) * r }; if (this.#seen(q, w) || !this.#free(q.x, q.z, q.y) || !this.arena.clear(q, h)) continue; this.#appear(q, T.end); return; }
  }
  #appear(q, i) { const c = this.ctrl; c.teleport(q.x, q.z, q.yaw ?? c.yaw); c.pos.y = this.col.floor(q.x, q.z, 0.2, q.y + 0.45); this.i = i; this.stuck = 0; this.arrived = (this.arrived ?? 0) + 1; }
  #replay(dt, w) {
    const T = w.trail, c = this.ctrl; let q = T.at(this.i); if (q && !q.foot && T.at(T.end).mode === 'swim' && T.end - this.i < 26) { c.vel.x = c.vel.y = c.vel.z = 0; return; } // you are still in the water: tread it a little way behind you
    this.acc += dt * 1.12; if (!q) { this.mode = 'follow'; this.#land(); this.i = T.end; return; }
    while (q && !q.foot && this.acc >= Math.max(0.02, q.dt)) { this.acc -= Math.max(0.02, q.dt); this.start = { x: q.x, y: q.y, z: q.z }; q = T.at(++this.i); }
    if (!q || q.foot) { if (q) { c.pos.x = q.x; c.pos.z = q.z; c.pos.y = q.y; } this.mode = 'follow'; this.i = Math.min(this.i, T.end); return this.#land(); }
    const k = clamp(this.acc / Math.max(0.02, q.dt), 0, 1), s = this.start; c.pos.x = lerp(s.x, q.x, k); c.pos.y = lerp(s.y, q.y, k); c.pos.z = lerp(s.z, q.z, k); c.yaw = wrapAngle(c.yaw + wrapAngle(q.yaw - c.yaw) * Math.min(1, dt * 14)); Object.assign(c, { mode: q.mode, hold: q.hold, since: q.since, span: q.span, shimmy: q.shimmy, airTime: Math.max(q.air, 0.07), depth: q.depth, under: q.under, grounded: false }); c.vel.x = q.vx; c.vel.y = q.vy; c.vel.z = q.vz;
  }
  #land() { const c = this.ctrl; c.mode = 'ground'; c.hold = null; c.grounded = true; c.shimmy = 0; c.under = false; c.depth = 0; c.vel.y = 0; c.airTime = 0; c.landed = 0.12; c.impact = 3; }

  // ------------------------------------------------------------------ the car and the motorbike
  #board(dt, w) { const v = w.riding, d = Math.hypot(v.pos.x - this.pos.x, v.pos.z - this.pos.z), slow = Math.abs(v.v) < 3.4; if (d < (v.spec.wheels > 3 ? 3.1 : 2) && slow && !v.spec.solo) { this.mode = 'ride'; this.f.reset(); this.from = { ...this.pos, yaw: this.ctrl.yaw }; this.rode = 0; this.ctrl.crouching = false; return; } if (d < 40) this.#move(dt, v.pos, d > 5 ? 'sprint' : 'run'); else this.#stay(dt); this.i = w.trail.end; if (d > 45) this.left = true; }
  #getOut(w) { this.mode = 'follow'; const q = this.last?.exit?.(w.hero.pos); if (q) { this.ctrl.teleport(q.x, q.z, this.last.yaw); this.ctrl.pos.y = q.y; } else this.ctrl.teleport(w.hero.pos.x, w.hero.pos.z, w.hero.ctrl.yaw); this.i = w.trail.end; }

  // ------------------------------------------------------------------ trouble
  #help(dt, w) { this.mode = 'help'; if (this.d > 1.15) return void this.#move(dt, w.hero.pos, 'sprint'); if (w.hero.t > 1.2) { this.ctrl.yaw = this.f.angle(w.hero); this.f.busy('help', 1.3, () => { if (w.hero.state === 'out') { w.hero.revive(w.hero.max * 0.45); this.words.push(this.rng.pick((VOICE[this.f.name] ?? VOICE.Viraj).help)); } }); } this.#stay(dt, this.f.angle(w.hero)); }
  #threat(w) { let best = null, cost = 12; for (const m of w.crew.men) { if (m.out || m.f.safe || (m.mind !== 'fight' && w.hero.ctrl.crouching) || (m.mind !== 'fight')) continue; const d = this.f.far(m.f); if (Math.abs(m.pos.y - this.pos.y) > 1.3 || Math.hypot(m.pos.x - w.hero.pos.x, m.pos.z - w.hero.pos.z) > 17) continue; const k = d + (w.hero.target === m.f ? 2.5 : 0) - (m.foe === this.f ? 1.5 : 0) - (m === this.foe ? 1 : 0); if (k < cost) { cost = k; best = m; } } return best; }
  #fight(dt, w, m) {
    const f = this.f, o = m.f, d = f.far(o), a = f.angle(o); this.foe = m; this.mode = 'fight'; this.ctrl.crouching = false; this.i = w.trail.end;
    for (const q of w.crew.men) { const g = q.f; if (g.state === 'attack' && g.target === f && !g.landed && g.t > g.move.hit - 0.26 && f.far(g) < g.move.reach + 1) { this.nerve ??= this.rng(); if (this.nerve < 0.7) { const y = f.angle(g); if (g.move.crush) return f.update(dt, { x: Math.cos(y), z: -Math.sin(y) }, NO, { dodge: true, watch: y }); return f.update(dt, STILL, NO, { guard: true, watch: y }); } } else if (g.target === f && g.state !== 'attack') this.nerve = undefined; }
    if (this.cool <= 0 || o.state === 'stagger') { if (d < 1.9) { this.cool = 1.3 + this.rng() * 1.3; this.more = this.rng.chance(0.55) ? 60 : 8; return f.update(dt, STILL, NO, { light: true, target: o, watch: a }); } return void this.#move(dt, o.pos, d > 6 ? 'sprint' : 'run', d < 4 ? a : undefined, 3.6); }
    if (d > 3.6) return void this.#move(dt, o.pos, 'run'); const s = Math.sin(a), c = Math.cos(a), k = clamp((d - 2.3) * 1.5, -1, 1); this.#move(dt, { x: this.pos.x + (s * k + c * 0.5) * 1.2, z: this.pos.z + (c * k - s * 0.5) * 1.2 }, 'run', a, 1.8);
  }
}
const f0 = (me, q) => Math.atan2(q.x - me.pos.x, q.z - me.pos.z);
