// A vehicle that has taken too much catches fire, and five seconds later it goes up. Pure logic: no rendering, no DOM.
export const HOT = 0.85, FUSE = 5;
export class Blaze {
  constructor() { this.cues = []; }
  /** L: every vehicle there is. Only damage done now can light it: a wreck that was already standing there stays cold. */
  update(dt, L) {
    for (const v of L) {
      const d = v.dent ?? 0, was = v.scar ?? d; v.scar = d; if (v.broken || v.spec.alive || v.spec.air || v.home?.stock) { v.fire = 0; continue; }
      if (!v.fire) { if (d >= HOT && d > was + 1e-6) { v.fire = 1e-4; this.cues.push(['fire', v]); } continue; } if (d < 0.5) { v.fire = 0; continue; } // mended in time
      const n = Math.ceil(FUSE - v.fire); v.fire += dt; if (v.fire >= FUSE) { v.fire = 0; v.broken = true; v.dent = v.scar = 1; this.cues.push(['blast', v]); } else if (Math.ceil(FUSE - v.fire) < n) this.cues.push(['tick', v, n - 1]);
    }
  }
}
