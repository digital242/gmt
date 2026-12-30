// The first scene: a cab, a street, a man with a broom who pays. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARRIVAL, cabAt } from '../src/story/arrival.js';
import { Saga } from '../src/story/saga.js';
test('the cab comes without a jump, stops at the garage, waits for its money and goes', () => {
  let a = cabAt(0), top = 0; for (let t = 0.05; t < ARRIVAL.len; t += 0.05) { const b = cabAt(t), d = Math.hypot(b.x - a.x, b.z - a.z), w = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))); if (t < 62) { assert.ok(d < 1, `${d} m at ${t}`); assert.ok(w < 0.2, `turns ${w} at ${t}`); } top = Math.max(top, d / 0.05); a = b; } const s = cabAt(45); assert.equal(s.v, 0); assert.ok(Math.hypot(s.x - 33.35, s.z - 43.4) < 0.01); assert.ok(top > 4);
});
test('everybody walks where they are going, nobody through the cab, and every line has its time', () => {
  let was = null; for (let t = 0; t < ARRIVAL.len; t += 0.05) { const q = ARRIVAL.at(t, null); assert.equal(q.cam.length, 6); assert.ok(q.cam.every(Number.isFinite)); const { hero, iqbal } = q.actors, c = q.taxi; if (was && !hero.aboard && !was.hero.aboard) assert.ok(Math.hypot(hero.x - was.hero.x, hero.z - was.hero.z) < 0.2); if (was) assert.ok(Math.hypot(iqbal.x - was.iqbal.x, iqbal.z - was.iqbal.z) < 0.2, `Rahim jumps at ${t}`); if (!hero.aboard) assert.ok(Math.hypot(hero.x - iqbal.x, hero.z - iqbal.z) > 0.65, `through each other at ${t}`); for (const p of hero.aboard ? [iqbal] : [hero, iqbal]) if (t > 30 && t < 57) assert.ok(Math.abs(p.x - c.x) > 0.95 || Math.abs(p.z - c.z) > 2.4, `in the cab at ${t}`); was = q.actors; }
  const S = ARRIVAL.say; for (let i = 1; i < S.length; i++) assert.ok(S[i][0] > S[i - 1][0]); assert.ok(S.some((l) => l[2] === 'Rahim' && /Keep the rest/.test(l[3])));
});
test('after it the story goes on at the boards', () => { const s = new Saga(); s.on = true; s.arrived(); assert.equal(s.i, 1); assert.equal(s.step.id, 'open'); assert.ok(s.cues.some((c) => c[0] === 'chapter')); s.i = 4; s.arrived(); assert.equal(s.i, 4); });
