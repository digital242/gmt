// What you can do at the places in the city: sit quietly in a temple, a mosque or a church and come out stronger; dance; have
// something at a bar; and talk to whoever happens to be standing there. Pure logic: no rendering, no DOM.
import { OPEN, into, out, siteAt } from '../world/sites.js';
import { ROLES, about } from '../world/roles.js';

export const HOLY = new Set(['temple', 'mosque', 'church']), CALM = 600, STRONGER = 1.2, TIPSY = 150, FEE = { drink: 40, soda: 10, club: 100 };
/** Where he sits down, in the frame of the building, and which way he looks. */
const SEAT = { temple: { x: 0.9, z: -0.6, yaw: Math.PI, r: 6.5 }, mosque: { x: 0, z: -12.4, yaw: Math.PI, r: 7.5 }, church: { x: 0, z: -13.4, yaw: Math.PI, r: 7.5 } }, FLOOR = { x0: -5, x1: 5, z0: -9, z1: 1 };
const SAID = { temple: ['He sits. Somebody rings the bell, once', 'You can hear yourself think. It has been a while.'], mosque: ['He washes his hands, and sits on the carpet with the others', 'Nobody asks who you are. There is room.'], church: ['He sits in the quiet. A candle leans, and stands up again', 'It smells of wax and old wood. Nobody is in a hurry.'] };
export class Places {
  constructor() { this.calm = 0; this.tipsy = 0; this.at = null; this.visits = 0; this.seen = new Set(); this.lines = []; this.words = []; this.cues = []; this.paid = null; this.turn = 0; }
  save() { return { calm: Math.round(this.calm), tipsy: Math.round(this.tipsy), visits: this.visits, seen: [...this.seen] }; }
  load(q) { this.calm = +q?.calm || 0; this.tipsy = +q?.tipsy || 0; this.visits = +q?.visits || 0; this.seen = new Set(Array.isArray(q?.seen) ? q.seen : []); this.at = null; this.paid = null; }
  get holy() { return !!this.at && HOLY.has(this.at.kind); }
  /** w: { pos, hour, riding, on } */
  update(dt, w) {
    const was = this.calm; this.calm = Math.max(0, this.calm - dt); this.tipsy = Math.max(0, this.tipsy - dt); if (was > 0 && !this.calm) { this.cues.push('worth'); this.lines.push(['The quiet has worn off. You know where it is kept', 4]); }
    const q = w.on && w.pos.y > -4 && w.pos.y < 14 ? siteAt(w.pos.x, w.pos.z) : null; if (q !== this.at) { this.at = q; if (q && !w.riding) { const shut = OPEN[q.kind] && !about(...OPEN[q.kind], w.hour); this.lines.push([shut ? `${q.name}. ${q.kind === 'club' ? 'The music starts at eight in the evening' : 'It opens at four in the afternoon'}` : q.name, 3]); this.seen.add(q.id); if (HOLY.has(q.kind)) this.cues.push('hush'); } }
  }
  /** someone: whoever is close enough to talk to. go: { sit, dance, drink, pay } */
  offer(w, someone, go) {
    const q = this.at; if (q && !w.riding) { const p = into(q, w.pos.x, w.pos.z), S = SEAT[q.kind];
      if (S && Math.hypot(p.x - S.x, p.z - S.z) < S.r && !(someone && someone.d < 1.3)) return { text: this.calm > CALM - 30 ? 'Sit a little longer' : 'Sit quietly', short: 'Sit', go: () => { const s = out(q, S.x, S.z); go.sit({ x: s.x, z: s.z, yaw: S.yaw + q.yaw }, q.kind); } };
      if (q.kind === 'club' && about(...OPEN.club, w.hour)) { if (p.x > FLOOR.x0 && p.x < FLOOR.x1 && p.z > FLOOR.z0 && p.z < FLOOR.z1) return { text: 'Dance', short: 'Dance', go: () => go.dance() }; if (p.x > 7.4 && p.x < 9.4 && p.z < 4.6) return this.#order(w, go); }
      if (q.kind === 'bar' && about(...OPEN.bar, w.hour) && p.z < -5.2 && Math.abs(p.x) < 6.6) return this.#order(w, go); }
    if (someone && someone.d < 1.75) { const r = ROLES[someone.q.role]; if (r && !someone.q.thief && !(someone.q.fear > 0)) return { text: `Talk to ${r.name.replace(/^(A|An|The|Somebody) /, (m) => m.toLowerCase())}`, short: 'Talk', go: () => this.talk(someone.q, w) }; } return null;
  }
  #order(w, go) { const soda = this.tipsy > 0; return { text: soda ? `A lime soda, Rs ${FEE.soda}` : `Order a drink, Rs ${FEE.drink}`, short: 'Order', go: () => go.drink(soda ? 'soda' : 'drink') }; }
  sat(kind) { this.visits++; this.calm = CALM; this.tipsy = 0; const [a, b] = SAID[kind]; this.lines.push([a, 3.5]); this.words.push(['Hedzi', b]); this.lines.push(['Rested. Stronger, for ten minutes', 5]); this.cues.push('worth', 'bless'); }
  drank(what) { if (what === 'soda') { this.tipsy = Math.max(0, this.tipsy - 60); this.lines.push(['Lime, salt, ice. The room holds still again', 3.5]); } else { this.tipsy = TIPSY; this.words.push(['The barman', ['There you are. And no driving after, hero. I will call you a cab.', 'Slowly. It is not a race.'][this.turn++ % 2]]); this.lines.push(['Warm. The lamps have soft edges. No driving for a while', 5]); } }
  talk(q, w) { const r = ROLES[q.role], h = w.hour, L = r.say; q.talk = 4.5; q.line = ((q.line ?? (q.id ?? 0) % L.length) + 1) % L.length; const late = r.child && (h > 20 || h < 5), text = w.wet > 0.4 && !q.roof && (q.id ?? 0) % 2 ? ['In this rain? Come under, come under!', 'I said it would rain. Did anybody listen?', 'My shoes. My beautiful shoes.'][(q.id ?? 0) % 3] : late ? 'I am going home! I am going!' : L[q.line]; this.words.push([r.name, text]); }
}
