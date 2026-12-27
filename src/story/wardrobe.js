// What Hedzi has bought to wear. You try a thing on by standing in front of it; it is his once it is paid for; and nobody walks
// out of the shop in what is not. Pure logic: no rendering, no DOM.
import { inRoom } from '../world/showroom-plan.js';
import { SHOPS, gearOf, lookOf } from '../world/wardrobe-plan.js';
import { rupees } from './works.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), SAYS = ['Try it on. Trying is free. Looking at yourself for that long is also free, but try to hurry.', 'You are not a ninja. I am a tailor. We both have to pretend a little.', 'It breathes. You will not, not in the plates, but the cloth does.', 'Black is slimming. Black is also all I sell, and white, and one green.'];
const MASTER = ['Hedzi! Four years in the same shirt, I have watched it from this window. Come in. Trying is free.', 'A suit does not make a man. It makes the other men stand up, which is nearly as good.', 'Shoulders first. If the shoulders are right, the rest is only cloth.', 'Your father, whoever he is, has broad shoulders. I have never been wrong about a shoulder.'], here = (p, m = 0) => SHOPS.find((s) => inRoom(p, s.room, m)) ?? null;
export class Wardrobe {
  constructor() { this.looks = new Set(); this.gear = new Set(); this.on = new Set(); this.trial = null; this.trying = null; this.stars = 6; this.rest = 0; this.words = []; this.lines = []; this.cues = []; this.turn = 0; this.met = false; }
  get most() { return this.on.has('gears') ? 12 : 6; }
  wears(id) { return this.on.has(id) || this.trying === id; }
  /** Everything on him just now, bought or not. */
  get worn() { return [...this.on, ...(this.trying && !this.on.has(this.trying) ? [this.trying] : [])]; }
  /** w: { pos, dt, calm: no fight going on } */
  update(dt, w) {
    const S = here(w.pos, 0.4); if (S?.id === 'raat' && !this.met) { this.met = true; this.words.push([S.who, SAYS[0]]); } if (S?.id === 'libaas' && !this.met2) { this.met2 = true; this.words.push([S.who, MASTER[0]]); }
    if (!S && (this.trial || this.trying)) { this.trial = this.trying = null; this.cues.push('dress'); this.words.push([this.at?.who ?? 'The tailor', 'Excuse me! The clothes stay in the shop until the money does!']); }
    if (this.on.has('stars') && this.stars < this.most) { this.rest += dt; if (this.rest > (w.calm ? 1.2 : 9)) { this.rest = 0; this.stars++; } } this.stars = Math.min(this.stars, this.most);
  }
  offer(w) {
    const p = w.pos, works = w.works; const S = here(p); if (w.riding || !S) return null; this.at = S; const q = S.items.filter((o) => far(o, p) < 1.75).sort((a, b) => far(a, p) - far(b, p))[0], poor = q && works.money < q.price, look = q && lookOf(q.id) === q;
    if (q && look) { const mine = this.looks.has(q.id), id = `wear_${q.id}`; if (mine) return w.outfit === id && !this.trial ? { text: `You are wearing ${q.name}`, short: 'Yours', go: () => this.cues.push('mirror') } : { text: `Wear ${q.name}`, short: 'Wear', go: () => { this.trial = null; this.cues.push(['wear', id], 'keep'); } };
      if (this.trial !== q.id) return { text: `Try on ${q.name}, ${rupees(q.price)}`, short: 'Try', go: () => { this.trial = q.id; this.cues.push('dress'); } }; return { text: poor ? `${q.name} is ${rupees(q.price)}, and you have ${rupees(works.money)}` : `Buy ${q.name}, ${rupees(q.price)}`, short: poor ? 'Price' : 'Buy', go: () => { if (!works.pay(q.price)) return; this.looks.add(q.id); this.trial = null; this.cues.push(['wear', id], 'chime', 'keep'); this.words.push([S.who, q.suit ? 'There. Now walk as if you are late for something important.' : S.id === 'libaas' ? 'Good. Your mother’s side of the family would approve, whoever they are.' : 'It was waiting for you. They all say that. This time it is nearly true.']); } }; }
    if (q) { if (this.gear.has(q.id)) return this.on.has(q.id) ? { text: `Take off the ${q.name.toLowerCase()}`, short: 'Off', go: () => this.toggle(q.id) } : { text: `Put on the ${q.name.toLowerCase()}`, short: 'Wear', go: () => this.toggle(q.id) };
      if (this.trying !== q.id) return { text: `Try the ${q.name.toLowerCase()}, ${rupees(q.price)}`, short: 'Try', go: () => { this.trying = q.id; this.cues.push('dress'); this.lines.push([`${q.name}: ${q.does}`, 5]); } }; return { text: poor ? `${q.name}: ${rupees(q.price)}, and you have ${rupees(works.money)}` : `Buy the ${q.name.toLowerCase()}, ${rupees(q.price)}`, short: poor ? 'Price' : 'Buy', go: () => { if (!works.pay(q.price)) return; this.gear.add(q.id); this.on.add(q.id); this.trying = null; this.stars = this.most; this.cues.push('dress', 'chime', 'keep'); this.lines.push([`${q.name}: ${q.does}. The phone takes it off and puts it on`, 6]); } }; }
    if (far(S.room.seller, p) < 2.7) return { text: S.id === 'libaas' ? 'Talk to Masterji' : 'Talk to the tailor', short: 'Talk', go: () => this.words.push([S.who, (S.id === 'libaas' ? MASTER : SAYS)[1 + (this.turn++ % 3)]]) }; return null;
  }
  toggle(id) { if (!this.gear.has(id)) return; if (this.on.has(id)) this.on.delete(id); else this.on.add(id); this.trying = null; this.stars = Math.min(this.stars, this.most); this.cues.push('dress', 'keep'); }
  /** One star out of the pouch, or none. */
  throw() { if (!this.on.has('stars') || this.stars <= 0) return false; this.stars--; this.rest = 0; return true; }
  save() { return { looks: [...this.looks], gear: [...this.gear], on: [...this.on], stars: this.stars, met: this.met, met2: !!this.met2 }; }
  load(s) { Object.assign(this, new Wardrobe()); if (!s) return; Object.assign(this, { looks: new Set(s.looks), gear: new Set(s.gear), on: new Set(s.on), stars: s.stars ?? 6, met: !!s.met, met2: !!s.met2 }); }
  static good(s) { return Array.isArray(s.looks) && s.looks.every(lookOf) && Array.isArray(s.gear) && s.gear.every(gearOf) && Array.isArray(s.on) && s.on.every((id) => s.gear.includes(id)) && Number.isFinite(s.stars); }
}
