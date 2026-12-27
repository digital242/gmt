// What happens in Kharghar whether or not you have a story: somebody's bag is snatched, somebody's bumper is not where it was.
// You can do something about it, or you can walk on. Pure logic: no rendering, no DOM.
import { makeRng } from '../core/math.js';
import { FIX } from './works.js';
import { KERB } from '../world/metro-plan.js';
import { WALKS } from '../world/net.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class StreetLife {
  constructor(crowd, traffic, seed = 8) { this.crowd = crowd; this.traffic = traffic; this.rng = makeRng(seed, 17); this.next = 26; this.now = null; this.words = []; this.lines = []; this.cues = []; this.turn = 0; this.done = { theft: 0, crash: 0 }; }
  clear() { this.now = null; this.next = Math.max(this.next, 20); }
  /** w: { pos, quiet: no story or fight going on, riding, t } */
  update(dt, w) {
    const N = this.now; if (!N) { if (!w.quiet) return; this.next -= dt; if (this.next <= 0) { this.next = 8; if (this.turn++ % 10 === 5 ? this.#crash(w) : this.#theft(w)) this.next = 100 + this.rng() * 80; } return; } N.t += dt;
    if (N.kind === 'theft') { const q = N.thief, v = N.victim; if (!this.crowd.list.includes(q) || (N.step === 'run' && (far(q.pos, w.pos) > 66 || N.t > 75))) { if (N.step === 'run') this.lines.push(['The bag is gone. So is he.', 3]); return this.#over(); }
      if (N.step === 'run') { this.#flee(q, w.pos, dt); if (!w.riding && far(q.pos, w.pos) < 1.45) { N.step = 'got'; N.t = 0; q.v = 0; q.down = true; q.idle = 99; this.cues.push('grab'); this.words.push(['Thief', 'All right! All right. It is only a bag. It was light, even.']); this.crowd.look(q.pos.x, q.pos.z, 3, 7); } }
      else if (N.step === 'got' && far(w.pos, q.pos) > 30) this.#over(); else if (N.step === 'have') { if (!this.crowd.list.includes(v)) return this.#over(); v.idle = 99; if (N.t > 150) this.#over(); } if (v && N.step !== 'have') { v.idle = Math.max(v.idle, 2); } }
    else if (N.kind === 'crash') { if (N.t % 0.3 < dt) this.cues.push(['smoke', N]); if (N.t > 100 || far(N, w.pos) > 105) { this.traffic.mend(N.a); this.traffic.mend(N.b); this.#over(); } }
  }
  #over() { const N = this.now; if (N?.thief) { N.thief.down = false; N.thief.idle = 0; N.thief.fear = 5; N.thief.thief = false; } if (N?.victim) N.victim.idle = 1; this.now = null; }
  /** Two people on the same pavement: one is about to be poorer. */
  #theft(w) {
    const L = this.crowd.list.filter((q) => { const d = far(q.pos, w.pos); return d > 7 && d < 34 && !WALKS[q.from].over[q.to] && !q.held; }); for (let k = 0; k < 14 && L.length > 3; k++) { const v = this.rng.pick(L), t = L.find((q) => q !== v && far(q.pos, v.pos) < 7); if (!t) continue; Object.assign(t, { thief: true, idle: 0, fear: 9, watch: false, call: false }); Object.assign(v, { idle: 60, call: false }); this.now = { kind: 'theft', thief: t, victim: v, step: 'run', t: 0 }; this.words.push(['A voice', 'Thief! My bag! Somebody stop him!']); this.crowd.look(v.pos.x, v.pos.z, 3.5, 6); this.cues.push('scream'); return true; } return false;
  }
  /** He knows the pavements, and he keeps to them. A sprint catches him; a walk does not. */
  #flee(q, p, dt) { q.fear = 9; q.pace = 3.6; const b = WALKS[q.to]; if (far(b, q.pos) < 2.4 || q.redo) { q.redo = false; const best = b.links.filter((i) => !b.over[i] || this.rng() < 0.5).map((i) => ({ i, s: far(WALKS[i], p) - far(WALKS[i], q.pos) * 0.3 })).sort((x, y) => y.s - x.s)[0]; if (best) { q.from = q.to; q.to = best.i; q.held = null; q.lane = this.rng.range(-0.8, 0.8); } } q.v = Math.min(5.15, q.v + dt * 5); }
  #crash(w) { const c = this.traffic.crash(w.pos); if (!c) return false; this.now = { kind: 'crash', ...c, t: 0 }; this.cues.push(['smash', c]); this.crowd.look(c.x, c.z, 5.5, 26); this.words.push(['A driver', 'My door! Eleven years without a scratch on that door!'], ['Another driver', 'You stopped! In the middle of the road! For a pigeon!']); return true; }
  offer(w, act) {
    const N = this.now; if (!N || w.riding) return null; if (N.kind === 'theft') { if (N.step === 'got' && far(N.thief.pos, w.pos) < 2.6) return { text: 'Take the bag off him', short: 'Take', go: () => { N.step = 'have'; N.t = 0; N.thief.down = false; N.thief.idle = 0; N.thief.fear = 8; N.thief.thief = false; } }; if (N.step === 'have' && far(N.victim.pos, w.pos) < 2.6) return { text: 'Give it back', short: 'Give', go: () => { this.done.theft++; this.words.push(['A voice', 'You ran! For me? In this city?']); this.cues.push(['pay', 180]); this.#over(); } }; }
    if (N.kind === 'crash' && far(N, w.pos) < 4.4) return { text: 'Get them moving again', short: 'Help', go: () => act.help(N) }; return null;
  }
  helped() { const N = this.now; if (N?.kind !== 'crash') return; this.traffic.mend(N.a); this.traffic.mend(N.b); this.done.crash++; this.words.push(['A driver', 'A mechanic. In a coat like that. Take it, take it, before he starts talking again.']); this.cues.push(['pay', FIX * 2]); this.#over(); }
  goal() { const N = this.now; if (!N) return null; if (N.kind === 'theft') return N.step === 'run' ? { head: 'He has her bag', sub: 'Catch him', at: N.thief.pos } : N.step === 'got' ? { head: 'You have him', at: N.thief.pos } : { head: 'Take the bag back to her', at: N.victim.pos }; return far(N, this.near ?? N) < 60 ? { head: 'An accident', sub: 'You know about engines', at: { x: N.x, z: N.z } } : null; }
}
export { KERB };
