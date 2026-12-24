// The city chapter: a coin with a lion on it, the people who know whose it is, two pieces of work, the man at the top of
// the tower, and a hand held out to him. It watches where you are and speaks up; the streets stay the streets. Pure logic: no rendering, no DOM.
import { GATE, LIFT, PLACES, inMetro } from '../world/metro-plan.js';
import { METRO_STATE } from '../world/metro-state.js';

export const YARD_CAR = { x: 2706, z: -20 }, PAY = { car: 900, van: 1500, empire: 6000 };
const near = (p, q, r, y = 3) => Math.hypot(p.x - q.x, p.z - q.z) < r && Math.abs(p.y - (q.y ?? 0.14)) < y;
export class Kharghar {
  constructor() { this.stage = 'wait'; this.t = 0; this.words = []; this.lines = []; this.cues = []; this.said = new Set(); this.end = null; this.held = 0; this.calm = 0; }
  #to(s) { this.stage = s; this.t = 0; this.held = 0; }
  #once(k) { if (this.said.has(k)) return false; this.said.add(k); return true; }
  get fighting() { return ['thrown', 'guarded', 'lobby', 'roof'].includes(this.stage); }
  /** w: { hero, ready, riding, black: where the black saloon is, blackIn: are you in it, van: the cash van, clear: nobody left standing, lift, talking } */
  update(dt, w) {
    this.t += dt; const p = w.hero.pos; switch (this.stage) {
      case 'wait': if (w.ready) { this.#to('road'); } break;
      case 'road': if (inMetro(p.x, p.z, -4)) { this.#to('bank'); this.lines.push(['Kharghar. Four million people, and nobody looks up.', 5]); this.cues.push('arrive'); } break;
      case 'bank': if (near(p, PLACES.bank, 24) && this.#once('lion')) this.lines.push(['The same lion. On the wall, over the door, on the pens.', 5]); break;
      case 'asked': if (this.t > 15.5) { this.#to('thrown'); this.cues.push(['guards', 'bank']); } break;
      case 'thrown': if (this.t > 1.5 && w.clear) { this.held += dt; if (this.held > 1.4 && w.hero.free) { this.#to('lane'); this.cues.push(['scene', 'lane']); } } break;
      case 'car': if (w.blackIn) { this.#to('drive'); this.words.push(['Hedzi', 'It starts at the first turn. Of course it does.']); } else if (near(p, PLACES.lot, 13) && this.#once('yard')) this.cues.push(['guards', 'yard']); break;
      case 'drive': if (w.blackIn && Math.hypot(p.x - 2502, p.z - 117) < 15 && Math.abs(w.riding.v) < 1.2) { this.#to('van'); this.cues.push(['pay', PAY.car], 'keep'); this.words.push(['Nargis', 'You brought it without a scratch. Or I am being polite.'], ['Nargis', 'In the boot: his diary. The cash van goes round the city all day. It does not carry cash.'], ['Nargis', 'It carries paper. Every name he has ever bought. Stand in front of it. Kesari’s drivers are paid not to dent things.']); } break;
      case 'van': if (!w.van) { if (this.t > 1) { this.cues.push('van'); this.t = 0; } } else { const q = w.van, d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z), ahead = (p.x - q.pos.x) * Math.sin(q.yaw) + (p.z - q.pos.z) * Math.cos(q.yaw); this.held = d < 9 && q.v < 0.4 && ahead > 0.5 ? this.held + dt : 0; if (this.held > 0.9) { this.#to('guarded'); this.cues.push(['guards', 'van']); } } break;
      case 'guarded': break;
      case 'tower': if (near(p, PLACES.lobby, 17) && !w.riding && w.hero.free) { this.#to('lobby'); this.cues.push(['guards', 'lobby']); this.words.push(['Guard', 'Mr. Kesari is not at home. He is above it.']); } break;
      case 'lobby': if (this.t > 1.5 && w.clear) { this.#to('lift'); this.lines.push(['The lift is open. It has only two buttons.', 4]); } break;
      case 'lift': if (p.y > 80 && p.z < 0.6 && w.lift.still && w.hero.free && w.hero.ctrl.grounded) { this.#to('meet'); this.cues.push(['scene', 'father']); } break;
      case 'over': if (near(p, { x: 2574.5, z: 28 }, 6) && this.#once('greet')) this.words.push(['Guard', 'Good evening, Mr. Hedzi. Mind the step. We remember the step.']); break;
      default:
    }
  }
  /** A scene is over. */
  after(name) { if (name === 'lane') { this.#to('den'); this.cues.push('keep'); } else if (name === 'father') this.#to('roof'); else if (name === 'humbled') this.#to('mercy'); else if (name === 'together') { this.end = METRO_STATE.end = 'empire'; this.#to('over'); this.cues.push(['pay', PAY[this.end]], 'redo'); } this.cues.push('keep'); }
  won() { this.#to('beaten'); }
  offer(w) {
    const h = w.hero, p = h.pos; if (w.riding || !h.free || !h.ctrl.grounded) return null; const s = this.stage;
    if (s === 'bank' && near(p, { x: 2574.5, z: 27.4 }, 3.4)) return { text: 'Ask whose lion it is', short: 'Ask', go: () => { this.#to('asked'); this.words.push(['Guard', 'It is Mr. Kesari’s lion. It is Mr. Kesari’s door. You are Mr. Kesari’s shadow, and you are in it.'], ['Hedzi', 'Tell him it is about a child he paid for. Twenty-four years ago.'], ['Guard', 'Say that again. Slowly. Outside.']); } };
    if (w.nargis && near(p, w.nargis, 2.4)) { if (s === 'den') return { text: 'Talk to Nargis', short: 'Talk', go: () => { this.#to('car'); this.words.push(['Nargis', 'Forty shops on these lanes do not pay him. He is patient with us, the way you are patient with a cough.'], ['Nargis', 'You want to go up in his lift. Then he has to want to see you. Take something he loves.'], ['Nargis', 'A black saloon. It sleeps in his private yard, off the east avenue. Bring it here. Gently.']); } }; if (s === 'papers') return { text: 'Give Nargis the box', short: 'Give', go: () => { this.#to('tower'); this.cues.push(['pay', PAY.van], 'keep'); this.words.push(['Nargis', 'Ministers. Judges. An umpire, look at that. And on the first page, in his own hand: “the singer, settled”.'], ['Hedzi', 'I am the settlement.'], ['Nargis', 'Then go up and be unsettled. He will let you. He is curious, that is what is wrong with him.']); } }; if (s !== 'car' && s !== 'drive' && s !== 'van' && s !== 'guarded') return { text: 'Talk to Nargis', short: 'Talk', go: () => this.words.push(['Nargis', this.end ? ['Two names on one tower. I have shown stranger double bills.', 'He came here. Your father. He bought a ticket, sat down where she used to sing, and said nothing. I let him.', 'Forty shops, and nobody comes round on Fridays any more. They do not know what to do with their Fridays.'][this.held++ % 3] : ['Up is that way.', 'They wear black so that nobody can tell when they are sweating.'][this.held++ % 2]]) }; }
    if (s === 'guarded' && w.clear && w.van && near(p, w.van.pos, 4.2)) return { text: 'Open the strongbox', short: 'Open', go: () => { this.#to('papers'); this.cues.push('whistle', 'keep'); this.lines.push(['No money. Eleven years of names, in green ink.', 5]); } };
    if ((s === 'lift' || (this.end && s === 'over')) && w.lift.holds(p) && w.lift.still) return { text: w.lift.up ? 'Go down' : 'Go up', short: w.lift.up ? 'Down' : 'Up', go: () => { w.lift.go(!w.lift.up); this.cues.push('bell'); } }; if (w.lift.holds(p) && w.lift.still && w.lift.up && s !== 'mercy') return { text: 'Go down', short: 'Down', go: () => { w.lift.go(false); this.cues.push('bell'); } };
    if (w.father && near(p, w.father, 2.6)) { if (s === 'mercy') return { text: 'Give him your hand', short: 'Hand', go: () => this.cues.push(['scene', 'together']) }; if (s === 'over') return { text: 'Talk to your father', short: 'Talk', go: () => this.words.push(['Kesari', ['The minister rang. I told him to ring my son. He did not enjoy it.', 'I have learned the names of four of the guards. There turn out to be a great many of them.', 'I had a chair put next to mine. It took them all day to find a second one that size.'][this.held++ % 3]]) }; } return null;
  }
  /** { head, sub, at } */
  goal(w) {
    const s = this.stage, p = w.hero.pos, van = w.van?.pos, up = p.y > 40; if (s === 'road') return p.x < 186 ? { head: 'Find your father', sub: 'Out through the east gate', at: { x: GATE.x0, z: GATE.z } } : { head: 'Kharghar', sub: 'Follow the road', at: { x: 2428, z: 40 } }; if (s === 'bank' || s === 'asked') return { head: 'The lion on the bank', sub: s === 'asked' ? '' : 'Ask at the door', at: s === 'asked' ? null : { x: 2574.5, z: 28 } }; if (s === 'thrown') return { head: 'Kesari’s guards' };
    if (s === 'den') return { head: 'Naaz Talkies', sub: 'Nargis is waiting', at: PLACES.den }; if (s === 'car') return { head: 'Kesari’s black saloon', sub: 'In his private yard', at: w.black }; if (s === 'drive') return w.blackIn ? { head: 'Bring it to Naaz Talkies', sub: 'Gently', at: { x: 2502, z: 117 } } : { head: 'The black saloon', sub: 'Get back in', at: w.black }; if (s === 'van') return { head: 'The cash van', sub: 'Get in front of it', at: van }; if (s === 'guarded') return w.clear ? { head: 'The strongbox', sub: 'In the back of the van', at: van } : { head: 'Kesari’s guards' };
    if (s === 'papers') return { head: 'Back to Nargis', sub: 'Before anybody counts to a hundred', at: PLACES.den }; if (s === 'tower') return { head: 'Kesari Tower', sub: 'Go up and be seen', at: PLACES.lobby }; if (s === 'lobby') return { head: 'Kesari’s guards' }; if (s === 'lift') return up ? { head: 'He knows you are here' } : { head: 'The lift', sub: 'Go up', at: LIFT }; if (s === 'roof') return { head: w.left ? 'His guards' : 'Your father', sub: w.left ? `${w.left} still standing` : w.boss?.part === 2 ? 'He is enjoying it less' : 'He fights the way you do' };
    if (s === 'mercy') return { head: 'Your father', sub: 'Give him your hand', at: w.father }; if (s === 'over' && p.x > 2400) return { head: 'Kharghar', sub: 'Yours and his, from here to the road' }; return null;
  }
  save() { return { stage: this.stage, end: this.end, said: [...this.said] }; }
  /** Anything half fought is begun again from the moment before it. */
  load(q) { const s = q?.stage ?? 'wait'; Object.assign(this, { words: [], lines: [], cues: [], said: new Set(q?.said ?? []), end: q?.end ?? null, t: 0, held: 0 }); METRO_STATE.end = this.end; this.stage = { asked: 'bank', thrown: 'bank', lane: 'den', guarded: 'van', lobby: 'tower', meet: 'lift', beaten: 'roof' }[s] ?? s; if (s === 'car') this.said.delete('yard'); }
}
