// What falls out of people's pockets when they lose. Nobody dies of it: they sit up later and find themselves lighter.
// Pure logic: no rendering, no DOM.
import { nameOf } from '../vehicles/names.js';
import { makeRng } from '../core/math.js';

/** Odds and ends, and what somebody would give for them. */
export const THINGS = {
  ring: ['a gold ring', 180], lighter: ['a brass lighter', 60], watch: ['a wristwatch that runs backwards', 150], dice: ['a pair of loaded dice', 45], comb: ['a pocket comb', 10], photo: ['somebody’s family photograph', 5], ticket: ['a cinema ticket for tonight', 15], chain: ['a silver chain', 140], glasses: ['a pair of black glasses', 70], cigars: ['three good cigars', 90],
  whistle: ['a police whistle', 40], fines: ['a book of blank fines', 120], badge: ['a brass badge', 80], pearl: ['a river pearl', 220], wick: ['a wick of silver thread', 110],
};
const KEYS = Object.fromEntries(['saloon', 'jeep', 'wagon', 'hatch', 'sipahi', 'raftaar', 'tarang'].map((k) => [k, nameOf(k)]));
/** money: from and to. keys: how often, and to what. */
const POCKETS = {
  rane: { money: [30, 90], keys: [0.14, ['wagon', 'sipahi', 'tarang']], things: [0.5, ['dice', 'comb', 'lighter', 'photo', 'ticket', 'chain']], tea: 0.3 },
  suit: { money: [120, 320], keys: [0.4, ['saloon', 'saloon', 'hatch']], things: [0.7, ['ring', 'watch', 'glasses', 'cigars', 'lighter', 'chain']], tea: 0.15 },
  mask: { money: [80, 200], keys: [0, []], things: [0.8, ['pearl', 'wick', 'ring']], tea: 0.25 },
  local: { money: [10, 70], keys: [0, []], things: [0.4, ['comb', 'photo', 'ticket', 'lighter', 'watch']], tea: 0.25 },
  cop: { money: [100, 250], keys: [0.5, ['jeep', 'raftaar']], things: [1, ['whistle', 'fines', 'badge', 'photo']], tea: 0.4 },
};
const OF = { suit: 'suit', baton: 'suit', bull: 'suit', mask: 'mask', warden: 'mask', cop: 'cop', local: 'local' };
export class Loot {
  constructor(seed = 12) { this.rng = makeRng(seed, 71); this.list = []; this.dry = 0; this.id = 0; }
  clear() { this.list.length = 0; }
  /** kind: who lost. at: where. */
  drop(kind, at) {
    const P = POCKETS[OF[kind] ?? 'rane'], r = this.rng, out = [], big = kind === 'bull' || kind === 'warden' || kind === 'strongman' ? 1.6 : 1; out.push({ type: 'money', sum: Math.round((r.range(...P.money) * big) / 10) * 10 }); if (P.keys[1].length && (r() < P.keys[0] || this.dry >= 4)) { const k = r.pick(P.keys[1]); out.push({ type: 'keys', kind: k, k: Math.floor(r() * 4), name: KEYS[k] }); this.dry = 0; } else this.dry++;
    if (r() < P.things[0]) out.push({ type: 'thing', id: r.pick(P.things[1]) }); if (r() < P.tea) out.push({ type: 'tea' }); const turn = r() * 6.28; out.forEach((q, i) => { const a = turn + (i / out.length) * 6.28; Object.assign(q, { n: this.id++, x: at.x + Math.sin(a) * 0.75, y: at.y, z: at.z + Math.cos(a) * 0.75, t: 0 }); }); this.list.push(...out); while (this.list.length > 28) this.list.shift(); return out;
  }
  /** Whatever you are standing on. p: where you are, or null when you cannot bend down. */
  update(dt, p) { const got = []; for (let i = this.list.length - 1; i >= 0; i--) { const q = this.list[i]; q.t += dt; if (p && q.t > 0.7 && Math.hypot(q.x - p.x, q.z - p.z) < 1.15 && Math.abs(q.y - p.y) < 1.4) { got.push(q); this.list.splice(i, 1); } else if (q.t > 180) this.list.splice(i, 1); } return got; }
}
export const say = (q) => (q.type === 'money' ? `Rs ${q.sum}` : q.type === 'keys' ? `the keys to a ${q.name.toLowerCase()}` : q.type === 'tea' ? 'a flask of tea, still hot' : THINGS[q.id][0]);
