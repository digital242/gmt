// What Hedzi owns that has wheels, how he came by it, the helmet on his head, and what the traffic police think of both.
// Pure logic: no rendering, no DOM.
import { FLEET, HELMETS, OFFICERS, RACE, ROOMS, piece } from '../world/showroom-plan.js';
import { rupees } from './works.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), num = (v) => typeof v === 'number' && Number.isFinite(v);
export const FINE = 200, FLED = 400, FARE = (m) => Math.round((20 + m * 0.12) / 10) * 10, FEES = { bring: 20, backup: 150 };
/** Three things are wrong with the Nawab, one after the other. */
const NAWAB = [[0, 'Plugs'], [3, 'Gearbox'], [1, 'Carburettor']];
export class Collection {
  constructor() { this.owned = new Set(); this.helmets = new Set(); this.style = null; this.nawab = 0; this.titli = false; this.best = 0; this.race = null; this.dues = 0; this.paid = 0; this.grace = 0; this.stop = null; this.said = new Set(); this.words = []; this.lines = []; this.cues = []; this.t = 0; this.turn = 0; }
  has(id) { return this.owned.has(id); }
  /** Put it in his name. how: 'bought', or how else it came. */
  gain(id, how) { if (this.owned.has(id)) return false; this.owned.add(id); this.cues.push(['mine', id, how], 'keep'); return true; }
  #once(id, ...words) { if (this.said.has(id)) return false; this.said.add(id); this.words.push(...words); return true; }

  /** w: { pos, two: riding something on two wheels, riding, v: how fast, works, open: the garage is his again, start: at the wheel and standing still, busy, moving } */
  update(dt, w) {
    this.t += dt; this.grace = Math.max(0, this.grace - dt); const p = w.pos;
    // Titli: Iqbal has been keeping something under a sheet.
    if (!this.titli && w.open && w.jobs >= 3 && !w.busy && far(p, { x: 27, z: 44 }) < 30) { this.titli = true; this.words.push(['Iqbal', 'Three engines, and not one of them has come back. Come here. There is something under that sheet.'], ['Iqbal', 'Titli. I rode her the winter I found you. You sat in front, in a flour sack, and gave directions.']); this.gain('titli', 'given'); }
    for (const r of Object.values(ROOMS)) if (p.x > r.x0 && p.x < r.x1 && p.z > r.z0 - 1 && p.z < r.z1 + 1 && p.y < 4 && !w.riding && this.#once(`in ${r.id}`, ['The seller', r.says[0]])) break;
    this.#police(dt, w); this.#race(dt, w);
  }

  // ------------------------------------------------------------------ the man with the whistle
  #police(dt, w) {
    const p = w.pos, S = this.stop, bare = w.two && !this.style;
    if (!S) {
      if (!bare || this.grace > 0 || this.race?.on || w.busy || Math.abs(w.v) < 1.5) return; const i = OFFICERS.findIndex((o) => far(o, p) < 17); if (i < 0) return;
      this.stop = { i, t: 0, near: false }; this.cues.push(['whistle', i]); this.words.push(['Traffic police', ['Hey! Hero! Side mein! Where is your helmet?', 'Stop there. Stop! Is that hair a helmet? It is not.', 'You! On the bike! Pull over, before I have to run.'][this.turn++ % 3]]); this.lines.push(['No helmet. Stop beside the officer', 4]); return;
    }
    S.t += dt; const o = OFFICERS[S.i], d = far(o, p); if (d < 13 && Math.abs(w.v) < 1) S.near = true;
    if (d > 48) { this.stop = null; this.grace = 45; this.dues += FLED; this.lines.push([`He wrote your number down. Fine for not stopping: ${rupees(FLED)}`, 5]); this.words.push(['Traffic police', 'Run, run! I have your number, and I have a pen!']); this.cues.push('keep'); }
    else if (S.t > 90) { this.stop = null; this.grace = 30; }
  }
  /** Pay what is asked, or as much of it as there is. */
  #settle(works, sum) { const have = Math.min(sum, Math.floor(works.money)); if (have > 0) works.pay(have); this.paid += have; const left = sum - have; this.dues = left; this.stop = null; this.grace = 150; this.cues.push('keep', 'paper'); this.words.push(['Traffic police', left ? `That is all you have? I am writing the other ${rupees(left)} down.` : ['Here is your receipt. Now go and buy something for that head.', 'Thank you for your contribution to the roads. Helmet. Today.'][this.turn++ % 2]]); if (!this.style) this.lines.push([`Fined ${rupees(have)}. There is a helmet shop, Head Office, on the first avenue of Kharghar`, 6]); }

  // ------------------------------------------------------------------ the race round the outside
  #race(dt, w) {
    const R = this.race; if (!R?.on) return; if (R.count > 0) { const was = Math.ceil(R.count); R.count -= dt; if (Math.ceil(R.count) !== was) this.cues.push(R.count > 0 ? 'tick' : 'go'); return; } R.t += dt; const [x, z] = RACE.gates[R.at], p = w.pos;
    if (!w.two) { R.off = (R.off ?? 0) + dt; if (R.off > 6) return this.#lose('You got off. That is one way to end a race.'); } else R.off = 0; if (R.t > RACE.time) return this.#lose('Too slow! My grandmother does it in less, and she stops for tea.');
    if (Math.hypot(p.x - x, p.z - z) < 11.5) { R.at++; this.cues.push('gate'); if (R.at === RACE.gates.length) { const t = R.t; this.race = null; this.best = this.best ? Math.min(this.best, t) : t; this.cues.push('won', 'keep'); this.lines.push([`Once round the city in ${t.toFixed(1)} seconds`, 5]); if (this.gain('naagin', 'won')) this.words.push(['Billu', 'Nobody has gone round in that time. Nobody! Take her. A bet is a bet. Naagin. She bites.']); else { this.words.push(['Billu', 'Again! He does it again! Here, take the pot.']); this.cues.push(['pay', 200]); } } }
  }
  #lose(text) { this.race = null; this.words.push(['Billu', text]); this.cues.push('lost'); }

  /** What there is to do here. w as above, act: { mend(fault, name) } */
  offer(w, act) {
    const p = w.pos, works = w.works, S = this.stop;
    if (S?.near && far(OFFICERS[S.i], p) < 14) { const sum = this.dues + FINE; return { text: `Pay the fine, ${rupees(sum)}`, short: 'Pay', go: () => this.#settle(works, sum) }; }
    if (this.race?.on) return null; if (w.two && Math.abs(w.v) < 1.5 && far(RACE.start, p) < 9) return { text: `Race once round the city, ${RACE.time} seconds`, short: 'Race', go: () => { this.race = { on: true, count: 3, t: 0, at: 0 }; this.words.push(['Billu', this.has('naagin') ? 'Again? For money, then. Two hundred.' : 'Sixteen gates, once round. Beat the clock and she is yours. Lose, and you buy the tea.']); this.cues.push('tick'); } };
    if (w.riding) return null; if (this.dues > 0) { const o = OFFICERS.find((q) => far(q, p) < 2.4); if (o) return { text: `Pay what you owe, ${rupees(this.dues)}`, short: 'Pay', go: () => this.#settle(works, this.dues) }; }
    if (p.y > 3) return null; for (const h of HELMETS) if (Math.abs(p.x - h.x) < 1.5 && Math.abs(p.z - h.z) < 2.7) { const mine = this.helmets.has(h.id); if (mine) { if (this.style === h.id) continue; return { text: `Wear ${h.name} from now on`, short: 'Wear', go: () => { this.style = h.id; this.cues.push('coin', 'keep'); } }; } const poor = works.money < h.price; return { text: poor ? `A helmet, ${h.name}: ${rupees(h.price)}, and you have ${rupees(works.money)}` : `Buy ${h.name}, ${rupees(h.price)}`, short: poor ? 'Price' : 'Buy', go: () => { if (!works.pay(h.price)) return; this.helmets.add(h.id); this.style = h.id; this.cues.push('chime', 'keep', ['helmet', h.id]); this.words.push(['The seller', 'Two, always two: one for you, one for whoever sits behind you. Forget it is there. It will not forget you.']); this.lines.push(['He will put it on by himself every time he rides', 5]); } }; }
    for (const q of FLEET) if (ROOMS[q.from] && !this.has(q.id) && far(q, p) < (q.kind === 'racer' || q.kind === 'vintage' ? 3.4 : 2.3)) { const poor = works.money < q.price; return { text: poor ? `${q.name}, ${q.what.toLowerCase()}: ${rupees(q.price)}, and you have ${rupees(works.money)}` : `Buy ${q.name}, ${q.what.toLowerCase()}, ${rupees(q.price)}`, short: poor ? 'Price' : 'Buy', go: () => { if (!works.pay(q.price)) return; this.gain(q.id, 'bought'); this.words.push(['The seller', q.from === 'motors' ? 'She is outside, with the engine running. Try not to look at the price of petrol.' : 'Outside, washed, with a garland on her. Go slowly for one day. One.']); } }; }
    const n = piece('nawab'); if (!this.has('nawab') && far(n, p) < 3.7) return { text: this.nawab ? 'Listen to the Nawab again' : 'Lift the bonnet of the old car', short: 'Listen', go: () => { this.#once('nawab', ['Begum Sahiba', 'He has not spoken since my husband died. Nineteen men have shouted at him. You may listen, if you like. Nobody has tried that.']); act.mend(NAWAB[this.nawab][0], `The Nawab, ${this.nawab + 1} of 3`); } };
    for (const r of Object.values(ROOMS)) if (Math.hypot(r.seller.x - p.x, r.seller.z - p.z) < 2.6) return { text: 'Talk to the seller', short: 'Talk', go: () => this.words.push(['The seller', r.says[this.turn++ % r.says.length]]) }; return null;
  }
  /** One more of the three things that were wrong with him. */
  mended() { this.nawab++; if (this.nawab < 3) { this.words.push(['Begum Sahiba', ['He coughed! Did you hear? That was a cough!', 'He said something. It was rude, but he said something.'][this.nawab - 1]]); this.cues.push('keep'); } else { this.words.push(['Begum Sahiba', 'There. There he is. Take him, child. He was never mine. He only ever belonged to whoever listened.']); this.gain('nawab', 'given'); } }
  goal() { const R = this.race; if (R?.on) { const [x, z] = RACE.gates[R.at]; return { head: R.count > 0 ? `${Math.max(1, Math.ceil(R.count))}` : `Gate ${R.at + 1} of ${RACE.gates.length}`, sub: `${Math.max(0, RACE.time - R.t).toFixed(0)} seconds left`, at: { x, z } }; } if (this.stop) { const o = OFFICERS[this.stop.i]; return { head: 'Stop beside the officer', sub: 'No helmet', at: { x: o.x, z: o.z } }; } return null; }
  save() { const { titli, nawab, style, best, dues, paid } = this; return { owned: [...this.owned], helmets: [...this.helmets], said: [...this.said], titli, nawab, style, best, dues, paid }; }
  load(s) { const f = new Collection(); Object.assign(this, f); if (!s) return; Object.assign(this, { titli: !!s.titli, nawab: s.nawab, style: s.style, best: s.best, dues: s.dues, paid: s.paid, owned: new Set(s.owned), helmets: new Set(s.helmets), said: new Set(s.said) }); }
  /** Could this have been saved by us? */
  static good(s) { return Array.isArray(s.owned) && s.owned.every((id) => piece(id)) && Array.isArray(s.helmets) && s.helmets.every((id) => HELMETS.some((h) => h.id === id)) && Array.isArray(s.said) && (s.style === null || s.helmets.includes(s.style)) && [0, 1, 2, 3].includes(s.nawab) && [s.best, s.dues, s.paid].every(num) && s.dues >= 0; }
}
