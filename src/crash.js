// What a crash does: who is thrown how far, and what breaks. Weights and speeds decide it. No drawing here, and nobody on foot is ever in it.
import { clamp } from './util.js';
/** Kilograms, with everybody and everything on board. */
export const WEIGHT = { car: 1150, taxi: 1200, auto: 480, scooter: 190, bus: 9500, tanker: 11000 };
/** Two things meet. closing: metres a second towards each other. Returns how much speed each of them gains or loses along that line. */
export function collide(m1, m2, closing, bounce = 0.22) { const j = ((1 + bounce) * Math.max(0, closing)) / (1 / m1 + 1 / m2); return { a: j / m1, b: j / m2 }; }
export class Wear {
  constructor() { this.engine = 0; this.body = 0; this.pull = 0; }
  get wrecked() { return this.engine >= 1; }
  /** What is left of the pull of the engine, and of its top speed. */
  get power() { return this.wrecked ? 0 : 1 - this.engine * 0.55; }
  /** jolt: how much speed was lost at once. front: was it the front that took it. side: -1..1, which corner. Under 8 km/h a bumper bears it. */
  hit(jolt, front = true, side = 0) { const n = Math.max(0, jolt - 2.2); this.body = Math.min(1, this.body + n * 0.05); this.engine = Math.min(1, this.engine + n * n * (front ? 0.0042 : 0.0016)); if (n > 2) this.pull = clamp(this.pull + side * n * 0.006, -0.1, 0.1); return n; }
  /** What the garage wants for it. */
  cost(price) { return Math.round((this.body * 260 + this.engine * 420 + Math.abs(this.pull) * 600) * (price > 5000 ? 1.8 : 1) / 10) * 10; }
}
/** How many pallets jump off: only a hard knock does it, and good ropes hold. */
export const spill = (jolt, tie, left, rnd = Math.random) => (jolt < 6 + tie * 3.5 || left < 1 ? 0 : Math.min(left, 1 + (rnd() < (jolt - 8) / 12 ? 1 : 0)));
