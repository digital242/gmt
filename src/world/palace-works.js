// What moves inside the palace: the last door, which sinks into the floor when the song is finished; the water, which goes when
// somebody turns the wheel; and the stair, which was only ever held down by the water. Pure logic: no rendering, no DOM.
import { clamp, lerp, smooth } from '../core/math.js';
import { DEEP } from './deep-state.js';
import { F, POOL, RISER, STEP } from './palace-plan.js';

const ease = (k) => k * k * (3 - 2 * k), DOOR = { half: 3, high: 9, z: -462 };
export class Inner {
  constructor(col) { this.col = col; this.reset(); }
  reset() { Object.assign(this, { open: false, leaf: 0, drained: false, ebb: 0, turn: 0 }); this.#door(); this.#water(); this.#stair(true); }
  /** How far the door has sunk, how far the water has gone, how far the stair has come. */
  get sunk() { return ease(this.leaf) * (DOOR.high + 0.4); }
  get rise() { return smooth(0.42, 1, this.ebb); }
  get up() { return this.ebb >= 1; }
  /** Where the top of step i is just now. */
  step(i) { const n = RISER.n, k = clamp((this.rise - (i / n) * 0.6) / 0.4, 0, 1); return F - 0.02 + (i + 1) * RISER.rise * ease(k) + 0.02 * k; }
  #door() { this.shut = this.leaf < 0.8; this.col.add('palace door', this.shut ? [{ x0: -DOOR.half, x1: DOOR.half, y0: F - 1, y1: F + DOOR.high, z0: DOOR.z - 0.6, z1: DOOR.z + 0.35, sheer: true }] : []); }
  #water() { DEEP.pool = lerp(POOL.full, POOL.low, ease(Math.min(1, this.ebb / 0.7))); }
  #stair(now) { const k = Math.round(this.rise * 40); if (!now && k === this.was) return; this.was = k; this.col.add('palace stair', this.rise <= 0 ? [] : Array.from({ length: RISER.n }, (_, i) => ({ x0: -RISER.half, x1: RISER.half, z0: RISER.z - (i + 1) * STEP, z1: RISER.z - i * STEP, y0: F - 2, y1: this.step(i) })).filter((b) => b.y1 > F + 0.02)); }
  update(dt) { if (this.open && this.leaf < 1) { this.leaf = Math.min(1, this.leaf + dt / 6); if (this.shut !== this.leaf < 0.8) this.#door(); } if (this.drained) { this.turn = Math.min(1, this.turn + dt / 2.4); if (this.ebb < 1) { this.ebb = Math.min(1, this.ebb + dt / 14); this.#water(); this.#stair(); } } }
  save() { return { open: this.open, drained: this.drained }; }
  load(q) { this.open = !!q?.open; this.drained = !!q?.drained; this.leaf = this.open ? 1 : 0; this.ebb = this.turn = this.drained ? 1 : 0; this.#door(); this.#water(); this.#stair(true); }
}
