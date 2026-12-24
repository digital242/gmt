// What the missions pay. Every one pays more than the one before it, whichever story it belongs to, and everything that is for sale
// anywhere has a price that some number of missions will cover. Pure sums: no rendering, no DOM.
/** What the first mission pays, the second, and so on. */
export const LADDER = [200, 300, 400, 500, 650, 800, 1000, 1200, 1450, 1700, 2000, 2400, 2800, 3300, 3900, 4600, 5400, 6300, 7500, 9000];
export const reward = (n) => (n < 1 ? 0 : LADDER[Math.min(LADDER.length, n) - 1]);
/** Everything the first n of them have paid. */
export const earned = (n) => { let s = 0; for (let i = 1; i <= n; i++) s += reward(i); return s; };
/** After how many missions somebody who spends nothing else can buy this. */
export const missionsFor = (price) => { let n = 0; while (earned(n) < price && n < 60) n++; return n; };
/** The same in words, for a price tag. have: what is in the pocket, done: how many missions are behind him. */
export function saving(price, have, done) { let n = 0, s = have; while (s < price && n < 40) s += reward(done + ++n); return n < 1 ? '' : n === 1 ? 'The next mission pays for it' : `${n} more missions pay for it`; }
