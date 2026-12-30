// The streets as one living thing: its people, its cars, its lights, and what all of them do about each other and about you.
import * as THREE from 'three';
import { Traffic } from '../vehicles/traffic.js';
import { KHAKI, TrafficView } from '../vehicles/traffic-view.js';
import { Citizens } from './citizens.js';
import { Crowd } from './crowd.js';
import { CrowdView } from './crowd-view.js';
import { Lift } from './lift.js';
import { StreetLife } from '../story/street-life.js';
import { Signals } from './signals.js';

export const BUSY = { high: { folk: 215, cars: 46, reach: 1 }, medium: { folk: 132, cars: 32, reach: 0.75 }, low: { folk: 64, cars: 18, reach: 0.5 } };
export class Metropolis {
  constructor(scene, col, quality) { this.col = col; this.scene = scene; this.t = 0; this.crowd = new Crowd(); this.traffic = new Traffic(); this.view = new CrowdView(scene); this.citizens = new Citizens(col); this.crowd.col = col; this.cars = new TrafficView(scene); this.signals = null; this.lift = new Lift(scene, col); this.life = new StreetLife(this.crowd, this.traffic); this.solid = new Set(); this.here = false; this.set(quality); }
  set(q) { const b = BUSY[q === 'phone' ? 'low' : q] ?? BUSY.high; this.crowd.count = b.folk; this.traffic.count = b.cars; this.view.scale = b.reach; this.citizens.scale = b.reach; }
  /** Everybody there is: those who pass by and those who belong to a place. */
  get people() { return this.citizens.list.length ? [...this.crowd.list, ...this.citizens.list] : this.crowd.list; }
  /** Whoever stands in front of him, close enough to say something to. */
  someone(p, yaw) { let best = null, m = 1.9; for (const q of this.people) { const dx = q.pos.x - p.x, dz = q.pos.z - p.z, d = Math.hypot(dx, dz); if (d < m && Math.abs(q.pos.y - p.y) < 1.2 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1) > 0.45) { m = d; best = q; } } return best ? { q: best, d: m } : null; }
  clear() { this.life.clear(); this.crowd.clear(); this.citizens.clear(); this.traffic.clear(); this.#block([]); }
  /** Cars close to you are as solid as walls. */
  #block(list) { const now = new Set(); for (const q of list) { const key = `traffic ${q.id}`; now.add(key); if (q.at0 && Math.hypot(q.at0.x - q.pos.x, q.at0.z - q.pos.z) < 0.03 && this.solid.has(key)) continue; q.at0 = { x: q.pos.x, z: q.pos.z }; const s = Math.sin(q.yaw), c = Math.cos(q.yaw); this.col.add(key, q.spec.boxes.map(([a, r, h]) => ({ x0: q.pos.x + s * a - r, x1: q.pos.x + s * a + r, z0: q.pos.z + c * a - r, z1: q.pos.z + c * a + r, y0: q.pos.y - 0.5, y1: q.pos.y + h, soft: true, sheer: true }))); } for (const k of this.solid) if (!now.has(k)) this.col.remove(k); this.solid = now; }
  /** w: { pos, cam: {x, z, fx, fz}, riding, folk: everybody else who is about, era } */
  update(dt, w) {
    const on = !!w.era && w.pos.y > -5 && Math.max(Math.abs(w.pos.x), Math.abs(w.pos.z)) > 130; this.here = on; if (!on) { if (this.crowd.list.length || this.traffic.list.length) this.clear(); return; } this.t += dt; this.view.summon(); this.signals ??= new Signals(this.scene, this.col);
    this.night = w.night ?? 0; this.mine = w.riding && !w.riding.spec.boat && !w.riding.spec.alive ? w.riding : null; const p = w.pos, others = [...(w.riding ? [w.riding] : [{ pos: p }]), ...w.folk, ...w.parked.filter((v) => v !== w.riding)]; this.traffic.update(dt, { pos: p, cam: w.cam, t: this.t, hour: w.hour, others, crowd: this.people }); const go = { pos: p, cam: w.cam, t: this.t, car: w.riding, hour: w.hour, wet: w.wet, movers: this.traffic.list.filter((q) => Math.abs(q.pos.x - p.x) < 90 && Math.abs(q.pos.z - p.z) < 90) }; this.crowd.update(dt, go); if (w.posts) this.citizens.update(dt, { ...go, hour: w.hour ?? 12, wet: w.wet ?? 0, posts: w.posts, trouble: this.crowd.trouble }); this.#block(this.traffic.list.filter((q) => !q.body && !(w.riding && !w.riding.chauffeur) && q.state !== 'left' && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 22 && Math.abs(q.pos.y - p.y) < 8)); this.lift.update(dt, p); this.life.update(dt, { pos: p, quiet: w.quiet, riding: w.riding, t: this.t });
  }
  /** eye: { x, z, fx, fz } */
  draw(eye, clock, extra) { this.view.begin(); if (extra) { for (const m of extra.men) this.view.fighter(m, eye, clock); for (const f of extra.falls) this.view.fallen(f, eye); for (const v of extra.cars) this.view.driver(2, v.pos.x, v.pos.y, v.pos.z, v.yaw, 1, Math.hypot(v.pos.x - eye.x, v.pos.z - eye.z), KHAKI); for (const v of extra.drivers ?? []) this.view.driver(v.who.kind, v.pos.x, v.pos.y, v.pos.z, v.yaw, 1, Math.hypot(v.pos.x - eye.x, v.pos.z - eye.z), v.who); } this.cars.update(this.traffic, eye, this.view, this.night ?? 0, this.mine); this.view.update(this.crowd, eye, clock); this.view.update(this.citizens, eye, clock); if (extra?.riders?.length) this.view.update({ list: extra.riders }, eye, clock); this.view.settle(); this.view.done(); this.signals?.update(this.here && Math.hypot(eye.x - 2600, eye.z - 40) < 700, this.t); }
}
export { THREE };
