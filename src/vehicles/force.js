// The police in their cars. They come along the road like everybody else, only faster; when they can see you they drive at you, and
// when you stop, or are on foot, they stop too and get out. Pure logic: no rendering, no DOM.
import { clamp, wrapAngle } from '../core/math.js';
import { Driver, nearest, route, start } from './ways.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Force {
  /** e: { garage, traffic, limit(v), clear(a, b): can one be seen from the other, seen(p): is it in the picture } */
  constructor(e) { this.e = e; this.list = []; this.wait = 0; this.cues = []; }
  clear() { for (const h of this.list) { h.v.moving = false; h.v.hunts = false; this.e.garage.dismiss(h.v); } this.list.length = 0; this.wait = 0; }
  get hunters() { return this.list.filter((h) => h.mode === 'chase' || h.mode === 'halt').map((h) => h.v); }
  /** How near the nearest siren is. Only a car that is coming for him has it on: not one at the kerb, not one still far away, and never the ones that just drive about. */
  siren(p) { let d = Infinity; for (const h of this.list) if (h.mode === 'chase' || h.mode === 'road') d = Math.min(d, far(h.v.pos, p)); return d < 95 ? d : Infinity; }
  #take(kind, x, z, yaw, k, y) { const v = this.e.garage.guest('police', k, x, z, yaw); if (y !== undefined) v.pos.y = y; v.moving = true; v.hunts = true; const h = { v, mode: 'road', d: null, t: 0, stuck: 0, back: 0, lost: 0 }; this.list.push(h); return h; }
  #road(h, p) { const a = nearest(h.v.pos)[0], b = nearest(p)[0], line = a === b ? null : route(a, b); if (!line) { h.mode = 'chase'; return; } const i = Math.min(line.length - 2, 1), rest = line.slice(i), d = far(h.v.pos, rest[0]); h.d = new Driver(h.v, [{ x: h.v.pos.x, y: rest[0].y, z: h.v.pos.z, s: 0, yaw: h.v.yaw, top: 12 }, ...rest.map((q) => ({ ...q, s: q.s - rest[0].s + d }))], { pace: 1.9 }); h.mode = 'road'; h.t = 0; }

  /** w: { stars, pos, v, riding, wet, off: where no car can go } */
  update(dt, w) {
    const G = this.e.garage; this.wait -= dt; if (w.stars > 0 && !w.off && this.list.filter((h) => h.mode !== 'parked').length < w.stars && this.wait <= 0) this.#send(w);
    for (const h of [...this.list]) {
      const v = h.v, d = far(v.pos, w.pos); h.t += dt; if (!G.list.includes(v) || v === G.ride) { v.hunts = false; v.moving = false; this.list.splice(this.list.indexOf(h), 1); continue; }
      if (!w.stars && h.mode !== 'parked') { this.#home(h); continue; } if (d > 175 || (h.mode === 'parked' && (d > 95 || !w.stars) && !this.e.seen(v.pos))) { v.moving = v.hunts = false; if (G.dismiss(v)) this.list.splice(this.list.indexOf(h), 1); continue; }
      if (h.mode === 'road') { if (Math.abs(v.whirl) > 0.2) { h.mode = 'chase'; continue; } h.d.update(dt, d < 60 ? Math.max(this.e.limit(v), 2) : this.e.limit(v)); if ((d < 46 && this.e.clear(v.pos, w.pos)) || h.d.done) { h.mode = 'chase'; h.t = 0; v.vel.x = Math.sin(v.yaw) * h.d.speed; v.vel.z = Math.cos(v.yaw) * h.d.speed; } else if (h.t > 7) this.#road(h, w.pos); }
      else if (h.mode === 'chase') this.#chase(h, dt, w, d); else if (h.mode === 'halt') { v.update(dt, { gas: 0, steer: 0, hand: true, wet: w.wet }); if (Math.hypot(v.vel.x, v.vel.z) < 0.5) { h.mode = 'parked'; v.moving = false; v.vel.x = v.vel.z = v.v = 0; v.settle(); this.cues.push(['out', v]); } }
      else if (h.mode === 'parked' && w.stars && d > 32 && w.riding && w.v > 5) { this.cues.push(['in', v]); v.block(false); v.moving = true; this.#road(h, w.pos); }
    }
  }
  /** At you, straight, with everything it has. */
  #chase(h, dt, w, d) {
    const v = h.v, dx = w.pos.x - v.pos.x, dz = w.pos.z - v.pos.z, a = wrapAngle(Math.atan2(dx, dz) - v.yaw), slow = !w.riding || w.v < 2.5, stop = slow ? 7.5 : 0; if (slow && d < 10.5) { h.mode = 'halt'; return; } h.lost = this.e.clear(v.pos, w.pos) ? 0 : h.lost + dt; if (h.lost > 2.4 || d > 75) { h.lost = 0; v.vel.x = v.vel.z = 0; v.whirl = 0; return this.#road(h, w.pos); }
    h.stuck = Math.abs(v.v) < 0.7 ? h.stuck + dt : 0; if (h.stuck > 1.3) { h.back = 1.1; h.stuck = 0; } h.back -= dt; const want = slow ? Math.min(20, 3 + (d - stop) * 0.9) : Math.min(v.spec.top * 1.15, w.v + clamp((d - 5) * 0.5, -1, 9)), turn = Math.max(5, want * (1 - Math.min(0.75, Math.abs(a) * 0.6)));
    v.update(dt, h.back > 0 ? { gas: -1, steer: clamp(a * 2, -1, 1), hand: false, wet: w.wet } : { gas: clamp((turn - v.v) * 0.6, -1, 1), steer: clamp(-a * 2.1, -1, 1), hand: Math.abs(a) > 1.9 && v.v > 9, push: !slow && d > 14, wet: w.wet });
  }
  #home(h) { const v = h.v, G = this.e.garage, i = this.list.indexOf(h); v.moving = v.hunts = false; const q = this.e.traffic.adopt(v, 'police'); if (!q && !this.e.seen(v.pos) === false) { v.vel.x = v.vel.z = v.v = v.whirl = 0; v.settle(); h.mode = 'parked'; return; } if (G.dismiss(v)) this.list.splice(i, 1); }
  #send(w) {
    this.wait = 7; const q = this.e.traffic.list.filter((o) => o.kind === 'police' && o.state === 'go' && !o.body && far(o.pos, w.pos) < 100).sort((a, b) => far(a.pos, w.pos) - far(b.pos, w.pos))[0]; if (q) { this.e.traffic.take(q); this.cues.push(['took', q]); const h = this.#take('police', q.pos.x, q.pos.z, q.yaw, q.k, q.pos.y); h.v.vel.x = Math.sin(q.yaw) * q.v; h.v.vel.z = Math.cos(q.yaw) * q.v; h.v.v = q.v; this.#road(h, w.pos); return; }
    const s = start(w.pos, this.e.seen, 70, 170); if (!s) return; const line = route(s.from, s.goal); if (!line) return; const h = this.#take('police', line[0].x, line[0].z, line[0].yaw, 0, line[0].y); h.d = new Driver(h.v, line, { pace: 1.9 });
  }
}
