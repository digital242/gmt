// How fast the story comes at you. After every finished mission there are ten minutes that belong to nobody but you: no goal, no
// ambush, nobody waiting. Or it goes straight on; or it sleeps altogether, and the country is simply yours. Pure logic: no rendering, no DOM.
import { reward } from './reward.js';
export const BREAK = 600, MODES = { breaks: 'With ten-minute breaks', on: 'Straight on', free: 'Free play, no story' };
/** Stages of the city chapter in which it is waiting for you to walk into something. */
const WAITS = new Set(['wait', 'road', 'bank', 'den', 'car', 'van', 'tower']);
export class Pace {
  constructor(mode = 'breaks') { this.mode = mode; this.left = 0; this.count = null; this.lines = []; this.cues = []; this.brawl = 0; this.warned = false; }
  save() { return { mode: this.mode, left: Math.round(this.left) }; }
  load(q, keep = false) { if (!keep && q && MODES[q.mode]) this.mode = q.mode; this.left = Math.max(0, Math.min(BREAK, +q?.left || 0)); this.count = null; this.lines = []; this.cues = []; this.brawl = 0; this.warned = false; }
  /** Is the story keeping quiet just now? */
  get quiet() { return this.mode === 'free' || (this.mode === 'breaks' && this.left > 0); }
  get free() { return this.mode === 'free'; }
  /** May the city chapter move? Once something has begun it is never cut off. */
  holds(stage) { return this.quiet && WAITS.has(stage); }
  /** Do enemies leave you alone? Not once you have hit one of them. */
  get peace() { return this.quiet && this.brawl <= 0; }
  set(mode) { if (!MODES[mode] || mode === this.mode) return; this.mode = mode; if (mode !== 'breaks') this.left = 0; this.lines.push([mode === 'free' ? 'The story sleeps. Everything else is yours' : mode === 'on' ? 'The story goes straight on' : 'Ten quiet minutes after every mission', 4]); this.cues.push('set'); }
  /** Enough walking about: let it begin. */
  go(quiet = false) { if (this.mode === 'breaks' && this.left > 0) { this.left = 0; if (!quiet) this.lines.push(['The story goes on', 3]); this.cues.push('on'); } }
  /** done: how many missions are behind you. on: is time passing for you, or is a scene being watched. */
  update(dt, done, on = true) {
    this.brawl = Math.max(0, this.brawl - dt); if (this.count === null) this.count = done; else if (done !== this.count) { const more = done > this.count; if (more) { let sum = 0; for (let i = this.count + 1; i <= done; i++) sum += reward(i); this.cues.push(['paid', done, sum]); } this.count = done; if (more && this.mode === 'breaks' && !this.eager) { this.left = BREAK; this.warned = false; this.lines.push(['Mission done. The next ten minutes are your own: go and look around', 6]); this.cues.push('rest'); } }
    if (!on || this.left <= 0) return; this.left -= dt; if (!this.warned && this.left < 60) { this.warned = true; this.lines.push(['One more minute, and the story goes on', 4]); } if (this.left <= 0) { this.left = 0; this.lines.push(['The story goes on', 3]); this.cues.push('on'); }
  }
  get clock() { const s = Math.ceil(this.left); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  goal() { return this.quiet && this.left > 0 ? { head: 'Your own time', sub: `The story goes on in ${this.clock}` } : null; }
}
/** How many missions are behind you: the great steps of all three stories, not the errands. */
export function finished({ story, feud, khar, passage, deep }) { const K = ['wait', 'road', 'bank', 'asked', 'thrown', 'lane', 'den', 'car', 'drive', 'van', 'guarded', 'papers', 'tower', 'lobby', 'lift', 'meet', 'roof', 'beaten', 'mercy', 'over'].indexOf(khar.stage), P = deep.palace; return (story.hired ? 1 : 0) + story.torn + (['after', 'done'].includes(feud.stage) ? 1 : 0) + [6, 9, 12, 19].filter((n) => K >= n).length + (passage.doorOpen ? 1 : 0) + (deep.works.open ? 1 : 0) + (deep.colour === 3 ? 1 : 0) + (deep.height === 2 ? 1 : 0) + (deep.water === 2 ? 1 : 0) + (deep.heard ? 1 : 0) + (P?.w.open ? 1 : 0) + (P?.free ? 1 : 0); }
