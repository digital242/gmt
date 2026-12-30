// The gate of the cell he is put in, in the jail under a police station. It is only ever locked for him; the look of it is in thana-view.js.
import { LOCKUPS } from '../story/law.js';
import { turnBox } from './collision.js';
import { groundHeight } from './layout.js';
import { CELL_AT, PASS } from './thana-plan.js';

export class Lockup {
  constructor(col) { this.col = col; this.shut = -1; for (const c of LOCKUPS) c.y = groundHeight(c.x, c.z); }
  /** Which one is locked, or -1. */
  lock(i) { if (i === this.shut) return; if (this.shut >= 0) this.col.remove('cell gate'); this.shut = i; if (i >= 0) { const c = LOCKUPS[i], t = c.site, x = PASS.x0; this.col.add('cell gate', [turnBox({ x0: x - 0.06, x1: x + 0.06, y0: 0, y1: 3.5, z0: CELL_AT.z - 0.55, z1: CELL_AT.z + 0.55, soft: true, sheer: true }, { x: t.x, y: c.y, z: t.z, yaw: t.yaw })]); } }
}
