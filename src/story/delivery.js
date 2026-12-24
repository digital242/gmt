// The first steady job Hedzi ever has: a van, a cover in the back of it, and a hole somewhere in the city that is waiting for it.
// Five hundred rupees each time, for as long as he likes. Pure logic: no rendering, no DOM.
import { SITES, out } from '../world/sites.js';
import { pitOf } from '../world/works-build.js';

export const WAGE = 500, HOME = SITES.find((q) => q.kind === 'tower'), WORKS = SITES.filter((q) => q.kind === 'works').map((q) => { const p = pitOf(q); return { id: q.id, name: q.name, q, pit: out(q, p.x, p.z), gate: out(q, 0, q.d / 2 + 1.5) }; });
export const DESK = out(HOME, 0, 1.9), BAY = { ...out(HOME, 11.5, 11), yaw: HOME.yaw + Math.PI / 2 }, LOAD = out(HOME, 6, 10);
const SAID = [[['Foreman', 'The hole has been open since Tuesday. Two goats and an inspector. Put it down gently.'], ['Hedzi', 'It weighs nothing.'], ['Foreman', 'It carries a lorry. That is the trick of it.']], [['Foreman', 'On time. You are new, are you?']], [['Foreman', 'Good. Now nobody can steal it. The iron ones walk away at night.']], [['Foreman', 'Straight on the ring. Lovely. Sign here, and here.']], [['Foreman', 'You again! I tell the boys: when the yellow and blue van comes, there is tea.']]];
export class Delivery {
  constructor() { this.n = 0; this.hired = false; this.run = null; this.done = new Set(); this.words = []; this.lines = []; this.cues = []; this.far = 0; }
  save() { return { n: this.n, hired: this.hired, done: [...this.done] }; }
  load(s) { this.run = null; this.n = Math.max(0, Math.round(s?.n ?? 0)); this.hired = !!s?.hired; this.done = new Set((s?.done ?? []).filter((d) => WORKS.some((w) => w.id === d))); }
  /** The next hole: one he has not filled yet, not too near the last. */
  next(last) { const open = WORKS.filter((w) => !this.done.has(w.id) && w.id !== last), L = open.length ? open : WORKS.filter((w) => w.id !== last); if (!open.length) this.done.clear(); return L[this.n % L.length]; }
  start() {
    if (!this.hired) { this.hired = true; this.words.push(['Reception', 'A driver? We lost ours to a wedding band. Can you drive a van?'], ['Hedzi', 'I can drive anything with an engine. And one or two things without.'], ['Reception', 'Five hundred rupees for every cover that reaches its hole. Paid the same minute. Every day, if you come every day.'], ['Hedzi', 'Every day.']); } this.run = { step: 'van', to: this.next(null) }; this.cues.push(['van']); this.lines.push(['The van is outside. The first cover is in the back', 5]);
  }
  stop() { this.run = null; this.cues.push(['home']); this.lines.push([`He hands back the keys. ${this.n} delivered`, 4]); }
  /** w: { pos, van: { pos, v, dent } or null, driving: is he in it } */
  update(dt, w) {
    const r = this.run; if (!r) return; const v = w.van; if (!v || v.dent >= 1) { if ((this.far += dt) > 6) { this.far = 0; this.run = null; this.cues.push(['home']); this.lines.push(['The van has had enough. Reception will find another, and a longer face', 5]); } return; } this.far = Math.hypot(v.pos.x - w.pos.x, v.pos.z - w.pos.z) > 400 ? this.far + dt : 0; if (this.far > 40) { this.far = 0; this.run = null; this.cues.push(['home']); this.lines.push(['Somebody from Thermodrain has fetched the van', 4]); return; }
    if (r.step === 'van' && w.driving) { r.step = 'drive'; this.lines.push([`To ${r.to.name}`, 4]); }
  }
  offer(w) {
    const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r = this.run, p = w.pos; if (!r) return !w.driving && !w.riding && d(p, DESK) < 2.6 ? { text: this.hired ? `Take a cover out, Rs ${WAGE}` : 'Ask for work', short: 'Work', act: 'start' } : null; const v = w.van; if (!v) return null;
    if (r.step === 'drive' && Math.abs(v.v) < 1.2 && d(v.pos, r.to.pit) < 30 && (w.driving ? d(p, r.to.pit) < 30 : d(p, v.pos) < 5 || d(p, r.to.pit) < 3)) return { text: 'Put the cover on the hole', short: 'Deliver', act: 'deliver' };
    if (r.step === 'back' && Math.abs(v.v) < 1.2 && d(v.pos, LOAD) < 22 && (w.driving || d(p, v.pos) < 5)) return { text: 'Load the next cover', short: 'Load', act: 'load' }; if (!w.riding && d(p, DESK) < 2.6) return { text: 'Hand back the keys', short: 'Stop', act: 'stop' }; return null;
  }
  delivered() { const r = this.run; if (!r) return 0; this.n++; this.done.add(r.to.id); this.cues.push(['pay', WAGE], ['cover', r.to.id], ['keep']); this.words.push(...SAID[Math.min(this.n - 1, SAID.length - 1)]); this.lines.push([this.n === 1 ? `Rs ${WAGE}, and a pay slip with his name on it. The first one of his life` : `Rs ${WAGE}. That makes ${this.n}`, 5]); this.run = { step: 'back', last: r.to.id }; return WAGE; }
  loaded() { const r = this.run; if (!r) return; this.run = { step: 'drive', to: this.next(r.last) }; this.lines.push([`To ${this.run.to.name}`, 4]); }
  goal(van) { const r = this.run; if (!r) return null; if (r.step === 'van') return { head: 'Get into the Thermodrain van', sub: 'Outside, by the kerb', at: van ? { ...van.pos } : BAY }; if (r.step === 'back') return { head: 'Fetch the next cover', sub: 'Thermodrain, or hand back the keys at the desk', at: LOAD }; return { head: 'Deliver the manhole cover', sub: r.to.name, at: r.to.pit }; }
}
