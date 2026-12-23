// The two things that open between the city and the city below it: the stone door at the foot of the stepwell and the
// water gate at the foot of the shaft. Pure logic: no rendering, no DOM. Once open they stay open.
import { DOOR, GATE } from './below-plan.js';
import { WELL } from './layout.js';

export const HINGE = -20.95, LEAF = 0.3;
export class Passage {
  constructor(col) { this.col = col; this.door = this.gate = 0; this.doorOpen = this.gateOpen = false; this.era = -1; this.set(0); }
  /** In the year of the baby the door is shut and nobody has ever opened it. What Hedzi opened stays open for Hedzi. */
  set(era) { this.era = era; this.#walls(); }
  get ajar() { return this.era ? this.door : 0; }
  get raised() { return this.era ? this.gate : 0; }
  openDoor() { this.doorOpen = true; }
  openGate() { this.gateOpen = true; }
  update(dt) {
    const d = this.door, g = this.gate; if (this.doorOpen && d < 1) this.door = Math.min(1, d + dt / 3.4); if (this.gateOpen && g < 1) this.gate = Math.min(1, g + dt / 4.2);
    if ((d < 0.7) !== (this.door < 0.7) || (g < 0.72) !== (this.gate < 0.72)) this.#walls(); return this.door !== d || this.gate !== g;
  }
  #walls() {
    const y = -WELL.depth, h = DOOR.half, open = this.ajar >= 0.7, boxes = open ? [-1, 1].map((s) => ({ x0: Math.min(s * h, s * (h + 0.2)), x1: Math.max(s * h, s * (h + 0.2)), y0: y - 1, y1: y + 4.6, z0: HINGE - h, z1: HINGE })) : [{ x0: -h - 0.1, x1: h + 0.1, y0: y - 1, y1: y + DOOR.high + 0.2, z0: HINGE - LEAF, z1: HINGE }];
    if (this.raised < 0.72) boxes.push({ x0: GATE.x - 0.12, x1: GATE.x + 0.12, y0: GATE.y - 1, y1: GATE.y + GATE.high + 0.4, z0: GATE.z - GATE.half - 0.1, z1: GATE.z + GATE.half + 0.1 });
    for (const b of boxes) b.sheer = true;
    // The sill, which is there in every year, whether or not anything has been built behind the door.
    boxes.push({ x0: -h - 0.3, x1: h + 0.3, y0: y - 1, y1: y, z0: HINGE - LEAF - 0.05, z1: -20 });
    // Knee-high stones across the threshold: a person steps between them, a wheel does not.
    for (let i = 0; i < 5; i++) boxes.push({ x0: -1.36 + i * 0.6, x1: -1.04 + i * 0.6, y0: y - 1, y1: y + 0.42, z0: -20.36, z1: -20.04, grip: true, wheels: true });
    this.col.add('passage', boxes);
  }
}
