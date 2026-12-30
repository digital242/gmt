// A vehicle that has had enough burns for five seconds and goes up. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Blaze, FUSE, HOT } from '../src/vehicles/fire.js';
const car = (o = {}) => ({ spec: { wheels: 4 }, dent: 0, ...o }), run = (B, L, s) => { const out = []; for (let i = 0; i < s * 60; i++) { B.update(1 / 60, L); out.push(...B.cues.splice(0).map((c) => [...c, (i + 1) / 60])); } return out; };
test('low on health: it catches fire, counts down, and goes up five seconds later, once', () => {
  const B = new Blaze(), v = car(); run(B, [v], 0.1); v.dent = 0.7; assert.equal(run(B, [v], 6).length, 0, 'hurt is not burning'); v.dent = HOT + 0.01; const c = run(B, [v], 20); assert.deepEqual(c.map((q) => q[0]), ['fire', 'tick', 'tick', 'tick', 'tick', 'blast']); assert.deepEqual(c.filter((q) => q[0] === 'tick').map((q) => q[2]), [4, 3, 2, 1]); assert.ok(Math.abs(c.at(-1).at(-1) - c[0].at(-1) - FUSE) < 0.05); assert.ok(v.broken && v.dent === 1);
});
test('an old wreck stays cold, a mended one goes out, and a horse never burns', () => {
  const B = new Blaze(), old = car({ dent: 1 }), v = car(), h = car({ spec: { alive: true } }); assert.equal(run(B, [old, v, h], 1).length, 0); v.dent = h.dent = 0.95; assert.equal(run(B, [old, v, h], 2).filter((q) => q[0] === 'fire').length, 1); v.dent = 0; assert.equal(run(B, [old, v, h], 9).length, 0); assert.ok(!v.broken && !old.broken);
});
test('one that was hit before anybody ever looked at it burns as well', () => {
  const B = new Blaze(), v = { spec: {}, dent: 0 }; v.scar ??= v.dent ?? 0; v.dent = 1; B.update(0.1, [v]); assert.ok(v.fire > 0); for (let i = 0; i < 52; i++) B.update(0.1, [v]); assert.ok(v.broken);
});
