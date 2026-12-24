// The weather: mostly none, and now and then a proper shower that comes in off the sea, wets everything and goes. Pure sums.
import { clamp, makeRng } from '../core/math.js';

export class Weather {
  constructor(seed = 5) { this.rng = makeRng(seed, 61); this.wait = 380 + this.rng() * 160; this.left = 0; this.rain = 0; this.wet = 0; this.cues = []; }
  /** Bring it on now, for so many seconds. */
  start(sec = 110) { this.left = sec; this.cues.push('begin'); }
  stop() { this.left = Math.min(this.left, 0.01); }
  update(dt) {
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) { this.wait = 420 + this.rng() * 420; this.cues.push('end'); } } else if ((this.wait -= dt) <= 0) this.start(80 + this.rng() * 80);
    const to = this.left > 0 ? 1 : 0; this.rain = clamp(this.rain + Math.sign(to - this.rain) * dt * 0.09, 0, 1); if (Math.abs(to - this.rain) < dt * 0.09) this.rain = to; this.wet = clamp(this.wet + (this.rain > 0.25 ? dt * 0.06 : -dt * 0.012), 0, 1);
  }
}
