// The loose things themselves: at rest until something touches them, then in the hands of the physics, and in pieces if it was hard enough.
// Without the physics they stand where they are and stop whoever walks into them. No rendering, no DOM.
import { groundHeight } from '../world/layout.js';
import { KINDS, THINGS } from './loose-plan.js';
import { LAYER, PhysicsWorld, STEP, fetchJolt } from './world.js';

const G = 32, key = (x, z) => Math.floor(x / G) * 65536 + Math.floor(z / G), tmp = [0, 0, 0];
export class Loose {
  constructor(col, things = THINGS) {
    this.col = col; this.reach = 24; this.seen = 78; this.world = null; this.state = 'none'; this.cues = []; this.bits = []; this.live = new Set(); this.near = []; this.stamp = 0; this.at = null; this.cells = new Map(); this.rags = [];
    this.all = things.map((t, i) => { const K = KINDS[t.kind], h = t.yaw / 2; return { i, kind: t.kind, K, tone: t.tone, home: t, x: t.x, y: 0, z: t.z, q: [0, Math.sin(h), 0, Math.cos(h)], placed: false, body: null, gone: false, was: [0, 0, 0] }; }); for (const q of this.all) this.#file(q); this.#nail(true);
  }
  #file(q) { const k = key(q.x, q.z); if (q.cell === k) return; if (q.cell !== undefined) { const c = this.cells.get(q.cell); c.splice(c.indexOf(q), 1); } q.cell = k; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(q); }
  /** Boxes for whoever has no physics. Tyres and cones are never in anybody's way. */
  #nail(on) { if (!on) return this.col.remove('loose'); this.col.add('loose', this.all.filter((q) => ['pot', 'sack', 'crate', 'barrel', 'bin'].includes(q.kind) && !q.home.up).map((q) => { const g = groundHeight(q.home.x, q.home.z), r = 0.26; return { x0: q.home.x - r, x1: q.home.x + r, z0: q.home.z - r, z1: q.home.z + r, y0: g - 0.5, y1: g + q.K.half * 2, soft: true, loose: true }; })); }
  /** reach 0: no physics at all. */
  set(reach) { this.reach = reach; this.at = null; if (!reach && this.world) { for (const q of [...this.live]) this.#sleep(q); for (const b of this.bits) this.world.free(b.body); this.bits.length = 0; for (const r of [...this.rags]) this.drop(r); this.world.clear(); this.#nail(true); this.nailed = true; } else if (reach && this.world && this.nailed) { this.#nail(false); this.nailed = false; } }
  /** Fetch it, once. A game without it is still a game. */
  summon() { if (this.state !== 'none') return this.ready; this.state = 'coming'; return (this.ready = fetchJolt().then((J) => { this.world = new PhysicsWorld(J, this.col); this.state = 'here'; this.at = null; this.nailed = !this.reach; if (this.reach) this.#nail(false); }).catch((e) => { this.state = 'none'; this.failed = true; console.warn('The physics could not come.', e); })); }
  get on() { return !!this.world && this.reach > 0; }

  /** Where it stands when nobody has touched it. */
  #place(q) { const t = q.home, g = groundHeight(t.x, t.z), f = this.col.floor(t.x, t.z, 0.1, g + 0.7); q.y = f + q.K.half * (1 + 2 * t.up) + 0.002 * t.up; q.placed = true; }
  #wake(q) { q.body = this.world.body({ shape: this.world.shape(...q.K.size), pos: [q.x, q.y + 0.004, q.z], rot: q.q, layer: LAYER.loose, type: 'loose', mass: q.K.mass, friction: q.K.friction, bounce: q.K.bounce, drag: q.K.drag, spinDrag: q.K.spin }); q.was.fill(0); this.live.add(q); }
  #sleep(q) { this.world.read(q.body, q); this.world.free(q.body); q.body = null; this.live.delete(q); this.#file(q); }
  #around(p, r) { const out = []; for (let i = Math.floor((p.x - r) / G); i <= Math.floor((p.x + r) / G); i++) for (let j = Math.floor((p.z - r) / G); j <= Math.floor((p.z + r) / G); j++) for (const q of this.cells.get(i * 65536 + j) ?? []) if (!q.gone && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < r * r) out.push(q); return out; }
  /** w: { pos, movers }. */
  update(dt, w) {
    const p = w.pos, far = !this.at || Math.hypot(p.x - this.at.x, p.z - this.at.z) > 5; if (far || (this.beat = (this.beat ?? 0) + 1) % 45 === 0) {
      this.at = { x: p.x, z: p.z }; const was = this.near; this.near = this.#around(p, this.seen); for (const q of this.near) if (!q.body && (!q.placed || (!q.moved && Math.hypot(q.x - p.x, q.z - p.z) < 40))) this.#place(q); this.stamp++;
      // What was broken or knocked over is put right again, once nobody is there to see it done.
      for (const q of this.all) if ((q.gone || q.moved) && !q.body && Math.hypot(q.home.x - p.x, q.home.z - p.z) > 170 && Math.hypot(q.x - p.x, q.z - p.z) > 170) { const h = q.home.yaw / 2; Object.assign(q, { x: q.home.x, z: q.home.z, gone: false, moved: false, placed: false, q: [0, Math.sin(h), 0, Math.cos(h)] }); this.#file(q); } void was;
      if (this.on) { for (const q of this.near) if (!q.body && Math.hypot(q.x - p.x, q.z - p.z) < this.reach && Math.abs(q.y - p.y) < 14) { if (this.live.size < 220) { if (!this.world.at) this.world.lay(p); this.#wake(q); } } for (const q of [...this.live]) if (Math.hypot(q.x - p.x, q.z - p.z) > this.reach + 7) this.#sleep(q); }
    }
    if (!this.on) return; this.bits = this.bits.filter((b) => { if ((b.life -= dt) > 0 && Math.hypot(b.x - p.x, b.z - p.z) < 40) return true; this.world.free(b.body); this.stamp++; return false; });
    if (!this.live.size && !this.bits.length && !this.rags.length) { if (this.world.at) this.world.clear(); return; } this.world.lay(p); this.world.drive(w.movers); const broken = []; const n = this.world.step(dt, () => { for (const q of this.live) if (this.world.awake(q.body)) { const v = this.world.speed(q.body, tmp), d = Math.hypot(v[0] - q.was[0], v[1] - q.was[1] + 9.81 * STEP, v[2] - q.was[2]); q.was[0] = v[0]; q.was[1] = v[1]; q.was[2] = v[2]; if (d > 1.1) { if (q.K.breaks && d > q.K.breaks && !q.gone) { q.gone = true; broken.push([q, [...v]]); } else if (this.cues.length < 4 && (q.hush ?? 0) < this.world.steps) { q.hush = this.world.steps + 9; this.cues.push({ type: 'knock', sound: q.K.sound, force: Math.min(1, d / 7), x: q.x, y: q.y, z: q.z }); } } } });
    if (!n) return; for (const [q, v] of broken) this.#shatter(q, v); let any = broken.length > 0; for (const q of this.live) if (this.world.awake(q.body)) { this.world.read(q.body, q); q.moved = true; any = true; if (q.y < p.y - 40) { q.gone = true; this.world.free(q.body); q.body = null; this.live.delete(q); } } for (const b of this.bits) if (this.world.awake(b.body)) { this.world.read(b.body, b); any = true; if (b.y < p.y + 6 && b.y < groundHeight(b.x, b.z, b.y + 2) - 0.06) b.life = 0; /* too thin, and too fast */ } if (any) this.stamp++;
  }
  #shatter(q, v) {
    this.world.read(q.body, q); this.world.free(q.body); q.body = null; q.moved = true; this.live.delete(q); this.#file(q); const [kind, n] = q.K.into, K = KINDS[kind]; this.cues.push({ type: 'break', sound: q.K.sound, x: q.x, y: q.y, z: q.z, force: 1 });
    for (let i = 0; i < n; i++) { if (this.bits.length > 70) { this.world.free(this.bits[0].body); this.bits.shift(); } const a = (i / n) * 6.28 + q.i, r = 0.13, h = a / 2, pos = [q.x + Math.cos(a) * r, q.y + ((i % 3) - 1) * 0.12, q.z + Math.sin(a) * r], rot = [Math.sin(h) * 0.6, Math.sin(h) * 0.8, 0, Math.cos(h)]; const b = { kind, K, tone: q.tone, x: pos[0], y: pos[1], z: pos[2], q: rot, life: K.life + i }; b.body = this.world.body({ shape: this.world.shape(...K.size), pos, rot, layer: LAYER.loose, type: 'loose', mass: K.mass, drag: K.drag, spinDrag: 0.5, awake: true, swift: true, vel: [v[0] * 0.6 + Math.cos(a) * 1.7, Math.max(0, v[1]) + 1 + (i % 2), v[2] * 0.6 + Math.sin(a) * 1.7], spin: [Math.cos(a) * 9, 3, Math.sin(a) * 9] }); this.bits.push(b); }
  }
  /** A fist or a boot from p, facing yaw. Returns how many things felt it. */
  hit(p, yaw, force = 1) { if (!this.on) return 0; let n = 0; const s = Math.sin(yaw), c = Math.cos(yaw); for (const q of [...this.live]) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 1.55 || Math.abs(q.y - p.y - 0.6) > 1.1 || (d > 0.3 && (dx * s + dz * c) / d < 0.45)) continue; const k = (5.2 * force * Math.min(1, 16 / (q.K.mass + 7))) ; this.#kick(q, [s * k, 1.1 + k * 0.22, c * k], [c * k * 0.9, 0, -s * k * 0.9]); n++; } return n; }
  /** Something went off at x, y, z. */
  blast(x, y, z, R) { if (!this.on) return; for (const q of [...this.live]) { const dx = q.x - x, dy = q.y - y, dz = q.z - z, d = Math.hypot(dx, dy, dz) || 0.1; if (d < R * 1.5) { const k = 13 * (1 - d / (R * 1.5)); this.#kick(q, [(dx / d) * k, 3 + k * 0.4, (dz / d) * k], [k, 1, -k]); } } for (const r of this.rags) r.blast?.(x, y, z, R); }
  /** A bullet: the first thing on its way, no further than far. Returns how far away it was, or 0. */
  shot(o, d, far) { if (!this.on) return 0; const l = Math.hypot(d.x, d.y, d.z) || 1, u = [d.x / l, d.y / l, d.z / l]; let best = null, t0 = far; for (const q of this.live) { const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, t = x * u[0] + y * u[1] + z * u[2]; if (t < 0.3 || t > t0) continue; if (Math.hypot(x - u[0] * t, y - u[1] * t, z - u[2] * t) < Math.max(0.2, q.K.half)) { best = q; t0 = t; } } if (!best) return 0; if (best.K.breaks) { best.gone = true; this.#shatter(best, [u[0] * 3, 0.5, u[2] * 3]); this.stamp++; } else this.#kick(best, [u[0] * 2.6, 0.7, u[2] * 2.6], [u[2] * 5, 0, -u[0] * 5]); return t0; }
  #kick(q, v, w) { this.world.bi.ActivateBody(q.body.id); this.world.push(q.body.id, v, w); const s = this.world.speed(q.body, tmp); if (q.K.breaks && Math.hypot(...v) > q.K.breaks * 1.15) { q.gone = true; this.#shatter(q, [...s]); this.stamp++; } else q.was = [...s]; }
  drop(r) { const i = this.rags.indexOf(r); if (i >= 0) this.rags.splice(i, 1); r.free(); }
}
