// Keeping the picture smooth on whatever machine it finds itself on. Pure logic: no DOM.
// Frame times are smoothed; sustained slowness steps the picture down (first the pixel ratio,
// then the caller sheds spare effects, then the ratio further). Sustained headroom steps it
// back up again — including on an ordinary 60 Hz screen, where a frame is 16.7 ms and the old
// "restore only under 13 ms" rule could never fire, leaving the game degraded until reload.
export class Adapt {
  /** spares: how many spare effects the caller can shed, one at a time. */
  constructor(spares = 0) {
    this.frame = 16; this.pixel = 1; this.spare = 0; this.spares = spares; this.slow = 0; this.easy = 0;
  }
  get fps() { return 1000 / this.frame; }
  /** The player changed the picture setting themselves: start again from full size. */
  reset() { this.pixel = 1; this.spare = 0; this.slow = 0; this.easy = 0; }
  /**
   * One frame, ms long. Returns 'resize' when the pixel ratio changed, 'spare' when the caller
   * should shed its next spare effect, or null. A single huge frame (a hitch, a tab coming back)
   * is capped, so it cannot poison the average.
   */
  step(ms) {
    if (!(ms > 0)) return null;
    this.frame += (Math.min(ms, 100) - this.frame) * 0.05;
    if (this.frame > 19.5) { this.slow++; this.easy = 0; }
    else if (this.frame < 17.4 && (this.pixel < 1 || this.spare > 0)) { this.easy++; this.slow = 0; }
    else { this.slow = 0; this.easy = 0; }
    if (this.slow > 30) {
      this.slow = 0; this.easy = 0;
      if (this.pixel > 0.68) { this.pixel *= 0.88; return 'resize'; }
      if (this.spare < this.spares) { this.spare++; return 'spare'; }
      if (this.pixel > 0.5) { this.pixel *= 0.9; return 'resize'; }
      return null;
    }
    // Coming back up is deliberately slower than going down, so the picture does not
    // breathe in and out around the threshold: about ten easy seconds per step.
    if (this.easy > 600) {
      this.easy = 0;
      if (this.pixel < 1) { this.pixel = Math.min(1, this.pixel / 0.94); return 'resize'; }
    }
    return null;
  }
}
