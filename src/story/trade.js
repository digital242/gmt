// The empire: what he owns besides the garage, what each of them brings in, and what it costs to make it bring in more. Money comes in by
// itself while he plays; it waits at the door of each until he walks in and takes it. Pure logic: no rendering, no DOM.
import { CIVIC, PLACES } from '../world/atlas.js';
import { SITES, out } from '../world/sites.js';
import { PLACES as CITY } from '../world/metro-plan.js';

/** In front of a public building: the middle of its first face, a few steps out. */
const before = (q) => { const p = PLACES[q.id], s = Math.sin(p.yaw), c = Math.cos(p.yaw), [u, v] = { N: [0, -p.d / 2 - 3], S: [0, p.d / 2 + 3], E: [p.w / 2 + 3, 0], W: [-p.w / 2 - 3, 0] }[p.faces[0]]; return { x: p.x + u * c + v * s, z: p.z - u * s + v * c }; };
const hotel = SITES.find((q) => q.kind === 'hotel'), dairy = CIVIC.find((q) => q.name === 'Gwala dairy, Dheradhun');
/** price: what it costs. per: rupees a minute at the start. x, z: where one stands to do business. */
export const FIRMS = [
  { id: 'chai', name: 'Laxmi Chai House', what: 'Tea on the square, from five in the morning', price: 1200, per: 30, x: -14, z: 27.4, owner: 'Laxmi', word: 'I only ever sold tea. You keep the men with sticks away from my cups, and half of it is yours.' },
  { id: 'taxi', name: 'Dheradhun Taxi Stand', what: 'Nine cabs and one telephone', price: 3000, per: 70, x: 33, z: 27, owner: 'Sanjay', word: 'Your father fixed every one of these for nothing when mine was ill. Sign here.' },
  { id: 'dairy', name: 'Gwala Dairy', what: 'Milk for the whole west side', price: 5500, per: 120, ...before(dairy), owner: 'Gwala', word: 'Milk does not wait and it does not lie. I like you for both.' },
  { id: 'cinema', name: 'Naaz Talkies', what: 'One screen, four hundred seats', price: 9000, per: 190, x: CITY.den.x, z: CITY.den.z, owner: 'Nargis', word: 'Eleven years the same film. Buy me out and put on something where the man comes home.' },
  { id: 'herald', name: 'The Kharghar Herald', what: 'Printed daily, feared weekly', price: 14000, per: 290, x: CITY.press.x, z: CITY.press.z - 14, owner: 'The editor', word: 'Kesari has owned what we print since I was a boy. I would like to print something else before I go.' },
  { id: 'hotel', name: 'The Samrat Palace Hotel', what: 'Sixty rooms with the sea in them', price: 24000, per: 480, ...out(hotel, 0, hotel.d / 2 + 4), owner: 'Begum Sahiba', word: 'Kings slept here, and paid less than you.' },
];
export const RANKS = [{ name: 'as it is', k: 1, cost: 0 }, { name: 'repaired', k: 1.6, cost: 0.5 }, { name: 'the best in town', k: 2.4, cost: 0.9 }], MOST = 25; // minutes of earnings that wait at a door
export class Trade {
  constructor() { this.own = new Map(); this.lines = []; this.words = []; this.cues = []; }
  has(id) { return this.own.has(id); }
  get count() { return this.own.size; }
  per(id) { const q = this.own.get(id); return q ? FIRMS.find((f) => f.id === id).per * RANKS[q.rank].k : 0; }
  get income() { return Math.round([...this.own.keys()].reduce((a, id) => a + this.per(id), 0)); }
  get waiting() { return Math.floor([...this.own.values()].reduce((a, q) => a + q.till, 0)); }
  update(dt) { for (const [id, q] of this.own) q.till = Math.min(this.per(id) * MOST, q.till + (this.per(id) * dt) / 60); }
  near(p, r = 4.5) { return FIRMS.find((f) => Math.hypot(f.x - p.x, f.z - p.z) < r) ?? null; }
  buy(id, pay) { const f = FIRMS.find((q) => q.id === id); if (!f || this.own.has(id) || !pay(f.price)) return false; this.own.set(id, { rank: 0, till: 0 }); this.words.push([f.owner, f.word]); this.lines.push([`${f.name} is yours. Rs ${f.per} a minute`, 5]); this.cues.push('bought'); return true; }
  upgrade(id) { const q = this.own.get(id), f = FIRMS.find((o) => o.id === id), next = q && RANKS[q.rank + 1]; return next ? { cost: Math.round((f.price * next.cost) / 100) * 100, name: next.name, per: Math.round(f.per * next.k) } : null; }
  improve(id, pay) { const u = this.upgrade(id); if (!u || !pay(u.cost)) return false; const q = this.own.get(id); q.rank++; const f = FIRMS.find((o) => o.id === id); this.lines.push([`${f.name}, ${u.name}. Rs ${u.per} a minute now`, 5]); this.cues.push('bought'); return true; }
  /** Empty the till of one, or of all of them (id left out: his accountant brings it, for a tenth). */
  collect(id) { let n = 0; for (const [k, q] of this.own) if (!id || k === id) { n += Math.floor(q.till); q.till -= Math.floor(q.till); } return id ? n : Math.floor(n * 0.9); }
  save() { return [...this.own].map(([id, q]) => [id, q.rank, Math.round(q.till)]); }
  load(q) { this.own = new Map((Array.isArray(q) ? q : []).filter(([id, r]) => FIRMS.some((f) => f.id === id) && RANKS[r]).map(([id, rank, till]) => [id, { rank, till: Math.max(0, +till || 0) }])); this.lines = []; this.words = []; this.cues = []; }
}
