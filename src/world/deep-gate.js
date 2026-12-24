// The things that move up the river: the bars in the old north wall, the basket that Jhoola goes to work in, and the three
// wheels on the palace door. Pure logic: no rendering, no DOM. What has been opened stays open.
import { clamp, damp } from '../core/math.js';
import { BASKET, BED, PALACE, PALACEDOOR, RIVERGATE } from './deep-plan.js';

const IN = 0.1, H = 2.2;
export class Works2 {
  constructor(col) { this.col = col; this.open = false; this.raised = 0; this.wheels = [0, 0, 0]; this.turned = [false, false, false]; this.basket = { y: BASKET.stops[1] + IN, to: 1, v: 0, wait: 0, on: false }; this.bell = 0; this.#gate(); this.#cage(); this.col.add('palace door', [{ x0: -PALACE.door.half, x1: PALACE.door.half, y0: PALACE.y - 1, y1: PALACE.y + PALACE.door.high, z0: PALACEDOOR.z - 0.6, z1: PALACEDOOR.z + 0.35, sheer: true }]); }
  #gate() { const G = RIVERGATE, d = G.door; this.col.add('river gate', this.raised < 0.72 ? [{ x0: -G.half - 0.1, x1: G.half + 0.1, y0: BED - 1, y1: G.y + G.high, z0: G.z - 0.9, z1: G.z - 0.6, sheer: true }, { x0: d.x0 - 0.05, x1: d.x1 + 0.05, y0: d.y - 0.5, y1: d.y + d.high, z0: G.z - 0.9, z1: G.z - 0.7, sheer: true }] : []); }
  get still() { const b = this.basket; return b.y === BASKET.stops[b.to] + IN; }
  /** Is somebody standing in it? */
  holds(p) { return Math.abs(p.x - BASKET.x) < BASKET.half - 0.05 && Math.abs(p.z - BASKET.z) < BASKET.half - 0.05 && Math.abs(p.y - this.basket.y) < 0.7; }
  go(k) { const b = this.basket; b.to = clamp(k, 0, 2); b.wait = 0.7; }
  #cage() {
    const { x, z, half: h } = BASKET, y = this.basket.y, W = 0.08, shut = !this.still || this.basket.wait > 0, box = (x0, x1, z0, z1, y0, y1) => ({ x0, x1, z0, z1, y0, y1, soft: true, sheer: true });
    this.col.add('basket', [box(x - h, x + h, z - h, z + h, y - 0.35, y), box(x - h, x - h + W, z - h, z + h, y, y + 1), box(x - h, x + h, z - h, z - h + W, y, y + 1), box(x - h, x + h, z + h - W, z + h, y, y + 1), ...(shut ? [box(x + h - W, x + h, z - h, z + h, y, y + 1)] : []), // open on the side of the ledge
      ...BASKET.stops.flatMap((s, i) => (i && !(this.still && this.basket.to === i) ? [box(x + h + 0.2, x + h + 0.3, z - h, z + h, s, s + 1)] : []))]); // and a bar across the gap where it is not
  }
  /** p: whoever may be standing in the basket, which carries them. */
  update(dt, p, more = []) {
    const g = this.raised; if (this.open && g < 1) { this.raised = Math.min(1, g + dt / 5); if ((g < 0.72) !== (this.raised < 0.72)) this.#gate(); }
    this.turned.forEach((on, i) => { if (on) this.wheels[i] = Math.min(1, this.wheels[i] + dt / 3); }); this.bell = Math.max(0, this.bell - dt / 5);
    const b = this.basket, was = b.y, held = b.wait > 0, goal = BASKET.stops[b.to] + IN; if (b.wait > 0) b.wait -= dt; else if (b.y !== goal) { const left = goal - b.y, want = clamp(left * 0.9, -BASKET.speed, BASKET.speed); b.v += (want - b.v) * damp(1.8, dt); if (Math.abs(left) < 0.02) { b.y = goal; b.v = 0; } else b.y += Math.sign(left) * Math.min(Math.abs(left), Math.max(0.12, Math.abs(b.v)) * dt); }
    if (was !== b.y || held !== b.wait > 0 || this.sat !== this.still) { this.sat = this.still; this.#cage(); for (const q of [p, ...more]) if (q && Math.abs(q.x - BASKET.x) < BASKET.half && Math.abs(q.z - BASKET.z) < BASKET.half && q.y > was - 0.3 && q.y < was + 1.2) q.y += b.y - was; }
  }
  save() { return { open: this.open, turned: [...this.turned], on: this.basket.on, at: this.basket.to }; }
  load(q) { this.open = !!q?.open; this.raised = this.open ? 1 : 0; this.turned = [0, 1, 2].map((i) => !!q?.turned?.[i]); this.wheels = this.turned.map((v) => (v ? 1 : 0)); const b = this.basket; b.on = !!q?.on; b.to = q?.at ?? 1; b.y = BASKET.stops[b.to] + IN; b.v = b.wait = 0; this.#gate(); this.#cage(); }
}
