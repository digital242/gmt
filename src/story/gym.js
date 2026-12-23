// Training. A set is eight repetitions, each with a beat to catch; a set makes you stronger or gives you more breath, and
// enough of them change the body you walk about in. Pure logic: no rendering, no DOM.
import { clamp } from '../core/math.js';

export const REPS = 8, BEAT = 1.45, SHAPES = [{ at: 0, model: 'veer', name: 'Lean' }, { at: 30, model: 'veer_fit', name: 'Fit' }, { at: 74, model: 'veer_buff', name: 'Built' }];
export class Training {
  constructor() { this.strength = 0; this.stamina = 0; this.sets = 0; this.last = null; this.set = null; }
  /** How far along the body is, 0..100. */
  get form() { return this.strength * 0.72 + this.stamina * 0.28; }
  get shape() { return SHAPES.findLast((s) => this.form >= s.at); }
  /** What it is worth in a fight. */
  get power() { return 1 + this.strength * 0.0055; }
  get max() { return Math.round(100 + this.strength * 0.5); }
  get lungs() { return 1 + this.stamina * 0.007; }

  begin(station) { this.set = { station, t: 0, rep: 0, sum: 0, score: null, word: '' }; }
  stop() { this.set = null; }
  /** Where you are in this repetition, 0..1; the beat is in the middle, when the weight is at its hardest. */
  get beat() { return this.set ? clamp(this.set.t / BEAT, 0, 1) : 0; }
  /** The button: once per repetition. */
  push() { const s = this.set; if (!s || s.score !== null) return null; const off = Math.abs(this.beat - 0.5); s.score = off < 0.085 ? 1 : off < 0.18 ? 0.7 : 0.15; s.word = off < 0.085 ? 'Perfect' : off < 0.18 ? 'Good' : this.beat < 0.5 ? 'Early' : 'Late'; return s.word; }
  /** Returns 'rep' when one is done, a result when the set is. */
  update(dt) {
    const s = this.set; if (!s) return null; s.t += dt; if (s.t < BEAT) return null; s.t -= BEAT; s.sum += s.score ?? 0.35; if (s.score === null) s.word = ''; s.score = null; s.rep++; if (s.rep < REPS) return 'rep';
    const { kind, gain } = s.station, was = this.shape, k = (0.45 + 0.55 * (s.sum / REPS)) * (this.last === kind ? 0.6 : 1), up = [this.strength, this.stamina]; this.strength = Math.min(100, this.strength + gain[0] * k); this.stamina = Math.min(100, this.stamina + gain[1] * k); this.sets++; this.set = null; const again = this.last === kind; this.last = kind;
    return { kind, again, quality: s.sum / REPS, strength: this.strength - up[0], stamina: this.stamina - up[1], shape: this.shape !== was ? this.shape : null };
  }
}
