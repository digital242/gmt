// The haveli on the west side of the chowk: buying a ruin, putting it back together a piece at a time, and living in it.
// Pure logic: no rendering, no DOM.
import { PAL } from './pal.js';
import { ESTATE, HAVELI, inHaveli } from '../world/estate-plan.js';
import { rupees } from './works.js';

/** What each stage of the work costs, what it is called, and what is said when it is done. */
export const PLANS = [
  { price: 1200, text: 'Buy the haveli', line: 'The notice comes down. The key is as long as your hand, and it turns.', talk: [['Iqbal', 'As a boy you slept on that step. I had to carry you home past it.'], [PAL, 'It has no roof garden, no water, and a tree growing out of the stairs. I love it.'], ['Iqbal', 'The long garage across the lane goes with it. Every machine you own can stand in there, and still have room to sulk.']] },
  { price: 900, text: 'Mend the walls and the fountain', line: 'Three weeks of dust. Then somebody opens a valve, and the house breathes in.', talk: [['Iqbal', 'Listen. That pump had not run since before you could walk.'], ['Hedzi', 'I heard it. It knocks. I will fix it.']] },
  { price: 1400, text: 'Furnish the rooms', line: 'Carpets, lamps, a bed with a roof of its own. Nobody has ever given you a door that shuts.', talk: [[PAL, 'I have shared one room with three brothers all my life. Which of these is mine?'], ['Iqbal', 'The one with the lock on the inside.']] },
  { price: 2000, text: 'Plant the garden and hang the lights', line: 'They can see it from the city wall. They have started calling you Mayabhai.', talk: [[PAL, 'You know what this is? It is a very beautiful thing to lose.'], ['Hedzi', 'Then we do not lose it.']] },
];
const GUESTS = { Meera: 'So this is where the doorway lives.', Zoya: 'Those curtains are a crime. I will forgive you by Thursday.', Anaya: 'The radio picks it up here too. The song. It is louder than at mine.' };

export class House {
  constructor() { this.words = []; this.lines = []; this.cues = []; this.said = new Set(); this.inside = false; this.t = 0; }
  get stage() { return ESTATE.haveli; }
  get plan() { return PLANS[this.stage] ?? null; }
  /** Everyone whose note you burned works a day for nothing. */
  price(works) { return this.plan ? Math.round((this.plan.price * (1 - 0.05 * Math.min(5, works.burned))) / 10) * 10 : 0; }
  #once(id, text, sec = 6) { if (this.said.has(id)) return false; this.said.add(id); if (text) this.lines.push([text, sec]); return true; }
  /** The work is done: said as the dust settles. */
  built() { const p = PLANS[this.stage - 1]; this.lines.push([p.line, 7]); return p.talk; }

  /** w: { hero, night, with: the name of whoever walks beside him, torn: ledgers torn } */
  update(dt, w) {
    this.t += dt; const p = w.hero.pos, H = HAVELI, s = this.stage; this.inside = inHaveli(p); if (!this.inside) return;
    if (s === 0) this.#once('over', 'You climbed into somebody else’s ruin. It does not feel like somebody else’s.');
    if (s >= 3 && w.with && GUESTS[w.with] && !this.said.has(`guest ${w.with}`)) { this.said.add(`guest ${w.with}`); this.words.push([w.with, GUESTS[w.with]]); }
    if (s >= 1 && Math.hypot(p.x - H.grate.x, p.z - H.grate.z) < 2.2 && p.y < 1.5 && this.#once('grate', 'The song is in the floor here too. The house stands on it.', 7)) this.cues.push('lullaby');
    if (s >= 4 && p.y > H.Y2 - 0.5 && this.#once('roof', 'From here you can see the stepwell, the garage, and every street that used to frighten you.', 7)) this.cues.push('chime');
  }
  /** What the use key would do in and around the house, or null. act: { build, sleep, dress } come from whoever runs the world. */
  offer(w, works, act) {
    const h = w.hero, p = h.pos, H = HAVELI, s = this.stage, near = (q, r, y = H.F) => Math.hypot(q.x - p.x, q.z - p.z) < r && Math.abs(p.y - y) < 1.2; if (!h.free || w.riding || !h.ctrl.grounded) return null;
    const cost = this.price(works), poor = works.money < cost;
    if (s === 0 && near(H.board, 1.5, 0)) return { text: poor ? `Read the notice. It wants ${rupees(cost)}` : `${this.plan.text}, ${rupees(cost)}`, short: poor ? 'Read' : 'Buy', go: () => { if (poor) this.lines.push([`Seized for debt. ${rupees(cost)}, or a very long memory. You have ${rupees(works.money)}.`, 5]); else if (works.pay(cost)) act.build(); } };
    if (s >= 1 && s < 4 && near(H.plan, 1.5)) return { text: poor ? `${this.plan.text}: ${rupees(cost)}, and you have ${rupees(works.money)}` : `${this.plan.text}, ${rupees(cost)}`, short: poor ? 'Plan' : 'Build', go: () => { if (poor) this.lines.push([`The mason wants ${rupees(cost)} before he lifts a brick.`, 4]); else if (works.pay(cost)) act.build(); } };
    if (s >= 4 && near(H.note, 2, 0) && !this.said.has('threat')) return { text: 'Read what is nailed to the gate', short: 'Read', go: () => { this.said.add('threat'); this.lines.push(['“A beautiful house. Dry wood, all of it. R.”', 7]); this.cues.push('paper'); } };
    if (s >= 3 && near(H.frame, 2.4)) return { text: 'Look at the empty frame', short: 'Look', go: () => { this.lines.push([this.said.has('frame') ? 'Still nobody in it.' : 'A portrait has been cut out. On the brass plate there was a name, and somebody scratched it off with great care.', 7]); this.said.add('frame'); } };
    if (s >= 3 && near({ x: H.wardrobe.x, z: H.wardrobe.z + 0.9 }, 1.4, H.Y1)) return { text: 'Open the wardrobe', short: 'Clothes', go: act.dress };
    const until = w.t < 0.6 || w.t > 1.95 ? 'evening' : w.t < 1.05 ? 'night' : 'morning', rest = (bed) => ({ text: `Sleep until ${until}`, short: 'Sleep', go: () => act.sleep(bed, { evening: 0.83, night: 1.38, morning: 0.24 }[until]) });
    if (s >= 3 && near({ x: H.bed.x + 0.9, z: H.bed.z }, 2.1, H.Y1)) return rest({ x: -65.35, y: H.Y1 + 0.63, z: H.bed.z, yaw: Math.PI / 2 });
    if (s >= 1 && near(H.cot, 1.6)) return rest({ x: H.cot.x + 0.42, y: H.F + 0.44, z: H.cot.z, yaw: Math.PI / 2 });
    return null;
  }
  save() { return { said: [...this.said] }; }
  load(q) { this.said = new Set(q.said); this.words = []; this.lines = []; this.cues = []; }
}
