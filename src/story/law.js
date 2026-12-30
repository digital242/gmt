// What the police know about you. A stolen bike is one star, and one star is forgotten in a minute. Worse things are worse, and as
// long as they can see you they do not forget. Whoever is caught sits behind bars for half a minute, or somebody pays.
// Pure logic: no rendering, no DOM.
import { THANAS, out } from '../world/sites.js';
import { CELL_AT, PASS } from '../world/thana-plan.js';

export const MINUTE = 60, MOST = 3, WAR = 5, BAIL = [0, 50, 50, 50, 50, 50], TERM = [0, 30, 30, 30, 30, 30];
/** what: [how many stars at least, how many more on top of what there are already]. The fourth and fifth belong to the army. */
/** Hitting somebody, with a fist or a bumper, is between the two of them: the police do not come for it. They come for what is below. */
const PRIVATE = new Set(['brawl', 'down', 'kill', 'ram']);
export const CRIMES = { theft: [1, 0], officer: [2, 0], shots: [1, 0], rob: [2, 0], base: [4, 0], army: [5, 0] };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The lock-ups: one barred cell in the jail under every police station. x, z: the middle of its floor (y: see lockup.js); yaw: which way its bars look; out: the passage before it. */
export const LOCKUPS = THANAS.map((t, i) => ({ i, name: t.name, site: t, ...out(t, CELL_AT.x, CELL_AT.z), yaw: t.yaw + Math.PI / 2, out: out(t, (PASS.x0 + PASS.x1) / 2, CELL_AT.z) }));
export class Law {
  constructor() { this.stars = 0; this.t = 0; this.grab = 0; this.jail = null; this.times = 0; this.killed = 0; this.words = []; this.lines = []; this.cues = []; this.seen = false; this.said = new Set(); }
  #once(id) { if (this.said.has(id)) return false; this.said.add(id); return true; }
  /** Somebody has seen you do it. */
  crime(what) { if (this.jail) return; if (PRIVATE.has(what)) { if (what === 'kill') { this.killed++; if (this.#once('kill')) this.lines.push(['He does not get up', 4]); } return; } const [least, more] = CRIMES[what] ?? [1, 0], was = this.stars; this.stars = Math.max(least, was, Math.min(MOST, was + (was ? more : 0))); this.t = 0; if (this.stars > was) this.cues.push(['stars', this.stars]); if (this.#once('first')) this.lines.push(['The police are looking for you. Every star takes a minute to go out. Stay out of their hands', 5]); }
  /** All is forgiven, or never happened. */
  clear() { this.stars = 0; this.t = 0; this.grab = 0; }
  /** Seconds until the next star goes out. */
  get left() { return Math.max(0, MINUTE - this.t); }
  /** w: { pos, v: speed, riding, officers: [{ x, z }], seen: one of them can see you, resist: you are hitting back, beaten: you are on the ground, off: somewhere they cannot come } */
  update(dt, w) {
    const J = this.jail; if (J) { J.left -= dt; if (J.left <= 0 && !J.open) this.#open('served'); return; }
    if (!this.stars) { this.grab = 0; return; } this.seen = !!w.seen; if (this.stars === 1 || !w.seen) this.t += dt; if (this.t >= MINUTE) { this.t = 0; this.stars--; this.cues.push(['fade', this.stars]); if (!this.stars) { this.lines.push(['They have lost you', 3]); return; } }
    let near = Infinity; for (const o of w.officers) near = Math.min(near, far(o, w.pos) - (o.r ?? 0)); const hand = w.riding ? 3.4 : 1.7, held = near < hand && w.v < (w.riding ? 1.4 : 7) && !w.resist; this.grab = held ? this.grab + dt * (w.v < 0.6 ? 1.5 : 0.8) : Math.max(0, this.grab - dt * 1.4);
    if (!w.off && (this.grab > 1.1 || (w.beaten && near < 6))) this.arrest(w.pos);
  }
  /** To the nearest station, by the shortest way. */
  arrest(p) { const s = Math.max(1, this.stars), i = LOCKUPS.reduce((b, c, k) => (far(c, p) < far(LOCKUPS[b], p) ? k : b), 0); this.jail = { i, left: TERM[s], of: TERM[s], stars: s, bail: BAIL[s], open: false }; this.times++; this.clear(); this.cues.push(['jail', i]); this.words.push(['A policeman', ['Got you. Hands. The other hand as well.', 'You again. I have kept your bench warm.', 'Run, run, they always run. And then they sit.'][this.times % 3]]); this.lines.push([`Locked up at ${LOCKUPS[i].name}`, 5]); }
  #open(how) { const J = this.jail; J.open = true; this.cues.push(['free', J.i, how], 'keep'); this.words.push(['A policeman', how === 'paid' ? 'Paid in full. Mind the step, and mind other people’s bikes.' : 'Time. Out you go. Next time, buy one.']); this.jail = null; }
  offer(w) { const J = this.jail; if (!J || J.open) return null; const poor = w.works.money < J.bail; return { text: poor ? `Bail: Rs\u00a0${J.bail}. You have Rs\u00a0${Math.floor(w.works.money)}` : `Pay the bail${w.two ? ' for you both' : ''}, Rs\u00a0${J.bail}`, short: 'Bail', go: () => { if (!w.works.pay(J.bail)) return; this.cues.push('coin'); this.#open('paid'); } }; }
  goal() { const J = this.jail; if (J) return { head: 'Locked up', sub: `Released in ${Math.floor(Math.ceil(J.left) / 60)}:${String(Math.ceil(J.left) % 60).padStart(2, '0')}, or pay the bail` }; return null; }
  save() { const { stars, t, times, killed, jail } = this; return { stars, t, times, killed, jail: jail && { ...jail }, said: [...this.said] }; }
  load(s) { Object.assign(this, new Law()); if (!s) return; Object.assign(this, { stars: s.stars ?? 0, t: s.t ?? 0, times: s.times ?? 0, killed: s.killed ?? 0, jail: s.jail ? { ...s.jail, left: Math.min(s.jail.left, TERM[1]), bail: BAIL[1] } : null, said: new Set(s.said ?? []) }); }
  static good(s) { const n = (v) => typeof v === 'number' && Number.isFinite(v); return n(s.stars) && s.stars >= 0 && s.stars <= 5 && n(s.t) && (s.jail === null || (LOCKUPS[s.jail?.i] && n(s.jail.left) && n(s.jail.bail))); }
}
