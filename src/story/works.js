// Rahim & Son: the business. People bring what will not start; you listen for the fault, mend it, and are paid, or are not.
// Whoever cannot pay leaves a note with a sum on it, and what you do with that note is up to you. Pure logic: no rendering, no DOM.
import { bend } from '../world/bend.js';
import { PAL } from './pal.js';
import { clamp } from '../core/math.js';
import { ESTATE, SHOP, WAY_IN } from '../world/estate-plan.js';

export const PARTS = ['Plugs', 'Carburettor', 'Belt', 'Gearbox', 'Exhaust'];
/** end: 'pay' pays at once, 'owe' cannot, 'home' has gone home and wants it brought round. */
const PEOPLE = [
  { who: 'Ramesh', model: 'town_a', kind: 'rickshaw', k: 0, fault: 3, pay: 190, end: 'pay', ask: 'It coughs like my uncle. He is also for sale.', after: 'It purrs! I will tell the whole rank.' },
  { who: 'Lakshmi', model: 'town_b', kind: 'van', k: 2, fault: 1, pay: 260, end: 'owe', ask: 'Forty litres of milk in the back, and the sun is up. Please.', after: 'I have nothing until the festival. Write it down. Everybody writes it down.' },
  { who: 'Harish', model: 'town_c', kind: 'wagon', k: 1, fault: 4, pay: 240, end: 'home', ask: 'It smokes. So do I, but I do it on purpose. Bring it round when it is well?', after: 'You drove it here and it is still in one piece. Sit. Eat.' },
  { who: 'Sunita', model: 'town_d', kind: 'rickshaw', k: 2, fault: 0, pay: 200, end: 'owe', ask: 'My brother says it is finished. My brother is an idiot, so I came to you.', after: 'I start with it tomorrow. Tomorrow I will have money. Today I have this pen.' },
  { who: 'Mohan', model: 'town_e', kind: 'van', k: 1, fault: 2, pay: 270, end: 'pay', ask: 'Two hundred boxes of sweets and a wedding at six. No pressure.', after: 'Take a box. Take two. Nobody counts at a wedding.' },
  { who: 'Fatima', model: 'town_f', kind: 'wagon', k: 0, fault: 1, pay: 250, end: 'home', ask: 'I have a night shift. If it lives, bring it to me. If it dies, come and tell me gently.', after: 'I heard you coming from two streets away. In a good way.' },
];
/** Where people live who want their vehicle brought round: never on a corner Bhairav's men stand on. */
export const HOMES = [{ x: -70, z: 36, name: 'in the western lanes' }, { x: 33, z: 112, name: 'on the south road' }, { x: 70, z: -36, name: 'in the eastern lanes' }, { x: -33, z: -74, name: 'behind the old quarter' }, { x: 33, z: -112, name: 'on the north road' }].map((h) => ({ ...h, ...bend(h.x, h.z) }));
export const UPGRADES = {
  tools: { price: 350, at: SHOP.tools, text: 'Buy proper tools', done: 'Proper tools. They stop slipping when you mean it.' },
  bay: { price: 700, at: { x: 22.6, z: 46.4 }, text: 'Clear the second bay and hire Anwar', done: 'Anwar starts on Monday. He says it is already Monday.' },
  sign: { price: 250, at: SHOP.sign, text: 'Hang lights round the sign', done: 'They can see it from the stepwell now. They will come sooner.' },
};
const TILL = 900, round = (n) => Math.round(n / 10) * 10;
export const rupees = (n) => `Rs ${Math.round(n).toLocaleString('en-IN')}`;

/** One engine on the bench: find the knock, then three bolts, each pulled until it is tight and no further. */
export class Mending {
  constructor(fault, tools = false, need = 3) { this.fault = fault; this.need = need; this.names = PARTS; this.at = 2; this.wrong = new Set(); this.phase = 'listen'; this.pull = 0; this.held = false; this.bolts = []; this.word = ''; this.zone = tools ? [0.62, 0.9] : [0.68, 0.86]; this.t = 0; }
  /** How loud it knocks where the ear is now. */
  get knock() { return this.phase === 'listen' ? [1, 0.55, 0.3, 0.16, 0.08][Math.abs(this.at - this.fault)] : 0; }
  move(d) { if (this.phase !== 'listen' || !d) return false; const was = this.at; this.at = clamp(this.at + Math.sign(d), 0, PARTS.length - 1); if (this.at !== was) this.word = ''; return this.at !== was; }
  /** Put a hand on this part. */
  choose() { if (this.phase !== 'listen') return null; if (this.at !== this.fault) { this.wrong.add(this.at); this.word = `Not the ${this.names[this.at].toLowerCase()}. Listen again`; return false; } this.phase = 'tighten'; this.block = true; this.word = 'There it is'; return true; }
  /** held: is the button down. Returns 'bolt' when one is done, 'done' after the last. */
  update(dt, held) {
    this.t += dt; if (this.phase !== 'tighten') return null; if (held && !this.held && !this.block) { this.held = true; this.pull = 0; this.word = ''; } if (!held) this.block = false;
    if (this.held && held) { this.pull += dt * (0.34 + this.pull * 0.75); if (this.pull < 1.02) return null; } else if (!this.held) return null;
    const [a, b] = this.zone, mid = (a + b) / 2, p = this.pull, good = p >= a && p <= b, score = p > 1 ? 0.1 : good ? 1 - Math.abs(p - mid) / (b - a) * 0.4 : clamp(1 - Math.min(Math.abs(p - a), Math.abs(p - b)) * 3.2, 0.15, 0.7);
    this.word = p > 1 ? 'Stripped it' : good ? 'Tight' : p < a ? 'Loose' : 'Too tight'; this.bolts.push(score); this.held = false; this.block = held; if (this.bolts.length === this.need) { this.phase = 'done'; return 'done'; } this.pull = 0; return 'bolt';
  }
  get quality() { return 0.3 * [1, 0.6, 0.3][Math.min(2, this.wrong.size)] + (0.7 * this.bolts.reduce((a, b) => a + b, 0)) / Math.max(1, this.bolts.length); }
}

/** What anybody pays him for making a car go again. */
export const FIX = 100;
export class Works {
  constructor() { this.stage = 'shut'; this.money = 0; this.book = []; this.burned = 0; this.note = null; this.till = 0; this.jobs = 0; this.next = 0; this.gap = 4; this.job = null; this.said = new Set(); this.words = []; this.lines = []; this.cues = []; this.hush = 0; this.wait = 0; this.spent = 0; }
  get open() { return this.stage === 'open'; }
  get owed() { return this.book.reduce((a, b) => a + b.sum, 0); }
  /** What arrives in the tin box every minute without you: Rahim, Anwar, and the people in your book. */
  get perMinute() { return this.open ? 30 + (ESTATE.bay ? 34 : 0) + this.owed * 0.05 : 0; }
  earn(n, why) { this.money += n; this.cues.push(['money', n]); if (why) this.lines.push([why, 5]); }
  pay(n) { if (this.money < n) return false; this.money -= n; this.spent += n; this.cues.push(['money', -n]); return true; }
  #once(id) { if (this.said.has(id)) return false; this.said.add(id); return true; }

  /** The page with Rahim's name on it is torn: nobody has a claim on the garage any more. */
  release() { if (this.stage === 'shut') { this.stage = 'free'; this.words.push([PAL, 'That page was the garage. There is nothing holding those boards up now but nails.']); } }
  reopen() { this.stage = 'open'; ESTATE.garage = 1; this.gap = 5; }

  /** w: { near: metres from the hero to the shop, clear: may somebody drive in, talker: is anybody in earshot in the street, busy } */
  update(dt, w) {
    if (!this.open) return; this.till = Math.min(TILL, this.till + (this.perMinute * dt) / 60); this.hush = Math.max(0, this.hush - dt); const j = this.job;
    if (!j) { if (this.note || w.busy) return; this.gap -= dt * (ESTATE.sign ? 1.8 : 1); if (this.gap <= 0 && w.near < 70) { if (!w.clear) { if (this.hush <= 0) { this.hush = 40; this.words.push(['Rahim', 'Something is standing in our doorway. Move it, or nobody can bring us anything.']); } this.gap = 4; return; } this.#arrive(); } }
    else if (j.state === 'deliver') j.t += dt;
    if (w.talker && this.hush <= 0 && w.near > 12) { const kind = this.burned > this.book.length ? 'kind' : this.book.length > 1 ? 'hard' : ''; if (kind && this.#once(`${kind}${Math.floor((this.burned + this.book.length) / 2)}`)) { this.hush = 60; this.words.push(['Someone', kind === 'kind' ? ['He burned my cousin’s note. In front of her. I did not know you could do that.', 'Mayabhai, they call him. The one who forgets what you owe.', 'My aunt lights a lamp for that garage.'][Math.min(2, this.burned - 1)] : ['He writes now. Just like the others.', 'Smile at him. We are on page three.'][Math.min(1, this.book.length - 2)]]); } }
  }
  #arrive() { const p = PEOPLE[this.next % PEOPLE.length], n = Math.floor(this.next / PEOPLE.length); this.next++; this.job = { ...p, fault: (p.fault + n * 2) % PARTS.length, pay: p.pay + n * 20, state: 'coming', s: 0, t: 0, home: p.end === 'home' ? HOMES[(this.next + n) % HOMES.length] : null, bumps: 0 }; this.cues.push('come'); }
  /** The vehicle has stopped in the bay. */
  arrived() { const j = this.job; if (!j || j.state !== 'coming') return; j.state = 'listen'; j.s = WAY_IN.at(-1).s; this.words.push([j.who, j.ask]); }
  /** quality 0..1, from the bench. */
  mended(quality) {
    const j = this.job; if (!j || j.state !== 'listen') return; j.quality = quality; j.due = FIX; this.jobs++; this.cues.push('starts');
    if (j.end === 'home') { j.state = 'deliver'; j.t = 0; this.lines.push([`Drive it round to ${j.who}, ${j.home.name}`, 5]); return; }
    this.words.push([j.who, quality < 0.45 ? 'It sounds… different. Different is something.' : j.after]); if (j.end === 'owe') { this.note = { who: j.who, sum: j.due }; this.cues.push('paper'); if (this.#once('note')) this.lines.push(['A debt, in somebody else’s handwriting. The book is on the desk. The fire is in the corner.', 7]); } else this.earn(j.due); j.state = 'leaving';
  }
  /** Seconds the drive should take, with nobody in the way. */
  par(d) { return d / 5.5 + 12; }
  /** Handed over at the owner's door. dist: how far it was from the garage. */
  handed(dist) { const j = this.job; if (!j || j.state !== 'deliver') return 0; const late = clamp((j.t - this.par(dist)) / 40, 0, 1), tip = round(90 * (1 - late) * Math.max(0, 1 - j.bumps * 0.25)); this.words.push([j.who, j.bumps > 2 ? 'It went in with one dent. I will not ask.' : j.after]); this.earn(j.due + tip, tip ? `${rupees(j.due)} for the work and ${rupees(tip)} for the drive` : null); this.over(); return tip; }
  over() { this.job = null; this.gap = ESTATE.sign ? 9 : 16; }

  // ------------------------------------------------------------------ the note
  write() { const n = this.note; if (!n) return; this.note = null; this.book.push(n); this.cues.push('write'); this.lines.push([`${n.who} owes you ${rupees(n.sum)}. It will come in by itself, a little every day, for ever.`, 6]); if (this.book.length === 1) this.words.push(['Rahim', 'I kept a book once. It kept me.']); }
  burn() { const n = this.note; if (!n) return; this.note = null; this.burned++; this.cues.push('burn'); this.lines.push([`${n.who} owes you nothing`, 5]); if (this.burned === 1) this.words.push(['Rahim', 'Your hands are warm. That is the only interest I ever wanted.']); }
  /** Empty the tin box. */
  collect() { const n = Math.floor(this.till); if (n < 1) return; this.till -= n; this.earn(n, `${rupees(n)} out of the tin box`); }
  buy(id) { const u = UPGRADES[id]; if (!u || ESTATE[id] || !this.pay(u.price)) return false; ESTATE[id] = true; this.lines.push([u.done, 5]); return true; }

  save() { const { stage, money, book, burned, note, till, jobs, next, gap, spent } = this, j = this.job; return { stage, money, book, burned, note, till, jobs, next, gap, spent, said: [...this.said], job: j && { ...j } }; }
  load(q) { const j = q.job; Object.assign(this, { ...q, said: new Set(q.said), job: j ? { ...j } : null, words: [], lines: [], cues: [] }); }
}
