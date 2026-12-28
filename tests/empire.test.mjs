// The empire on paper: what the businesses earn, what the garage charges, and whether the story can be followed to its end.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRMS, MOST, Trade } from '../src/story/trade.js';
import { PLAIN, SHEET, Tuning, lettered } from '../src/story/tune.js';
import { STEPS, Saga } from '../src/story/saga.js';
import { earned } from '../src/story/reward.js';

const purse = (n) => { const q = { n, pay: (k) => (q.n >= k ? ((q.n -= k), true) : false) }; return q; };
test('a business is bought once, earns by the minute, stops at a full till, and can be made better', () => {
  const t = new Trade(), p = purse(FIRMS[0].price + 700); assert.equal(t.buy('hotel', p.pay), false); assert.equal(t.buy('chai', p.pay), true); assert.equal(t.buy('chai', p.pay), false); t.update(60); assert.equal(Math.round(t.waiting), FIRMS[0].per); const was = t.income; assert.equal(t.improve('chai', p.pay), true); assert.ok(t.income > was); t.update(1e6); assert.equal(t.waiting, Math.floor(t.income * MOST)); const n = t.collect(); assert.ok(n < t.income * MOST); assert.equal(t.waiting, 0); const b = new Trade(); b.load(JSON.parse(JSON.stringify(t.save()))); assert.equal(b.income, t.income); b.load('nonsense'); assert.equal(b.count, 0);
});
test('the garage charges only for what is changed, never more than he has, and makes no machine faster than it may be', () => {
  const t = new Tuning(), p = purse(2000), want = { ...PLAIN, paint: 4, engine: 2 }; assert.equal(t.cost('bijlee', want), 1650); assert.equal(t.fit('bijlee', want, p.pay), 'done'); assert.equal(t.cost('bijlee', want), 0); assert.equal(t.fit('bijlee', want, p.pay), 'same'); assert.equal(t.fit('bijlee', { ...want, engine: 3 }, p.pay), 'poor'); assert.ok(t.force('bijlee').power > 1); assert.equal(t.force('other').power, 1); assert.equal('top' in t.force('bijlee'), false); assert.equal(lettered('vi-raj! 0001xx'), 'VIRAJ 0001'); for (const [key, , , all] of SHEET) assert.equal(all[PLAIN[key]].price, 0, key); const b = new Tuning(); b.load(JSON.parse(JSON.stringify(t.save()))); assert.deepEqual(b.get('bijlee'), t.get('bijlee')); b.load({ of: [['bijlee', { paint: 99, plate: 7 }]] }); assert.equal(b.get('bijlee').paint, 0);
});
test('every step says where to go and what for, and the money it pays reaches the next thing to buy', () => {
  const s = new Saga(), w = { pos: { x: 0, z: 0 }, money: 0, works: { jobs: 0, open: false }, trade: new Trade(), torn: 0, ledger: { x: 1, z: 1 }, race: { x: 2, z: 2 }, sale: FIRMS[0], foes: 0 }; assert.equal(new Set(STEPS.map((q) => q.id)).size, STEPS.length); for (const q of STEPS) { assert.ok(q.head && q.sub(w)); const at = q.at(w); assert.ok(Number.isFinite(at.x) && Number.isFinite(at.z), q.id); for (const [who, line] of [...(q.say ?? []), ...(q.end ?? [])]) { assert.ok(who && line); assert.doesNotMatch(line, /₹|\$/); } }
  assert.ok(earned(6) >= FIRMS[0].price); s.on = true; s.update(w); assert.equal(s.begun, true); s.update(w); assert.equal(s.i, 0); w.pos = STEPS[0].at(w); s.update(w); assert.equal(s.i, 1); s.update({ ...w, busy: true }); assert.equal(s.begun, false); s.load({ on: true, i: 400 }); assert.equal(s.over, true); assert.equal(s.goal(w), null);
});
