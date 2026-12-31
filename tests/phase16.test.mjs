import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EGGS, Keepsakes, HALF_REWARD, ALL_REWARD } from '../src/story/keepsakes.js';
import { ENDING, ENDING_BEATS, CREDITS, Ending } from '../src/story/ending.js';
import { check } from '../src/core/chronicle.js';

test('sixteen keepsakes, unique, spread across the world', () => {
  assert.equal(EGGS.length, 16);
  assert.equal(new Set(EGGS.map((e) => e.id)).size, 16);
  for (const e of EGGS) { assert.ok(e.name && e.hint && e.line); assert.ok(Number.isFinite(e.x) && Number.isFinite(e.z)); }
  const xs = EGGS.map((e) => e.x);
  assert.ok(Math.min(...xs) < 0 && Math.max(...xs) > 4000, 'town to desert');
});

test('keepsake proximity, height gate, and one-time rewards', () => {
  const k = new Keepsakes();
  const e = EGGS[0];
  assert.equal(k.near({ x: e.x + 1, y: 0, z: e.z })?.id, e.id);
  assert.equal(k.near({ x: e.x + 40, y: 0, z: e.z }), null);
  const high = EGGS.find((q) => q.y !== undefined);
  assert.equal(k.near({ x: high.x, y: 0, z: high.z }), null, 'summit egg not collectable from the valley');
  let paid = 0;
  for (const q of EGGS) { const got = k.collect(q.id); assert.ok(got); paid += got.reward; }
  assert.equal(paid, HALF_REWARD + ALL_REWARD);
  assert.equal(k.complete, true);
  assert.equal(k.collect(EGGS[0].id), null, 'no double collection');
  assert.equal(k.near({ x: e.x, y: 0, z: e.z }), null, 'found eggs stop glinting');
});

test('keepsakes and ending survive save/load; junk is refused', () => {
  const k = new Keepsakes(); k.collect(EGGS[0].id); k.collect(EGGS[1].id);
  const k2 = new Keepsakes(); k2.load(k.save());
  assert.equal(k2.count, 2);
  const k3 = new Keepsakes(); k3.load({ found: ['nope', EGGS[2].id], paidHalf: 'x' });
  assert.equal(k3.count, 1);
  assert.equal(Keepsakes.good(k.save()), true);
  assert.equal(Keepsakes.good({ found: ['nope'], paidHalf: false, paidAll: false }), false);
  const en = new Ending(); en.begin(); assert.equal(en.seen, true); en.finish();
  const en2 = new Ending(); en2.load(en.save());
  assert.equal(en2.seen, true); assert.equal(en2.plays, 1); assert.equal(en2.playing, false);
  assert.equal(Ending.good(en.save()), true);
  assert.equal(Ending.good({ seen: 'yes', plays: 1 }), false);
});

test('ending film: beats, credits, camera, sky, skip/finish state', () => {
  assert.ok(ENDING_BEATS.length >= 8);
  assert.ok(CREDITS.some((c) => c.includes('RETURN TO REDLINE')));
  assert.ok(ENDING.len > 80);
  for (let t = 0; t <= ENDING.len; t += 4) {
    const q = ENDING.at(t);
    assert.ok(Number.isFinite(q.actors.hero.x) && Number.isFinite(q.actors.hero.z));
    assert.equal(q.cam.length, 6);
    assert.ok(q.cam.every(Number.isFinite));
  }
  assert.ok(ENDING.sky(ENDING.len, 0.93) > ENDING.sky(0, 0.93), 'night passes to morning');
  const times = ENDING.say.map((s) => s[0]);
  assert.deepEqual(times, [...times].sort((a, b) => a - b), 'lines in order');
  const en = new Ending(); en.begin(); en.skip(); assert.equal(en.playing, false); assert.equal(en.seen, true);
  en.begin(); assert.equal(en.plays, 2, 'replayable');
});

test('old saves without phase-16 fields still check; bad ones refused', () => {
  const base = { v: 1, map: 3, era: 1, t: 0.5, played: 10, hero: { pos: { x: 0, y: 0, z: 0 }, yaw: 0 },
    posts: [0, 0, 0, 0, 0], fans: { list: [0, 0, 0] }, works: { money: 0, book: [] },
    estate: { haveli: 0 }, story: { told: [] }, descent: { said: [] }, training: {}, passage: {}, house: {} };
  assert.ok(check(structuredClone(base)), 'pre-phase-16 save loads');
  assert.ok(check({ ...structuredClone(base), keepsakes: new Keepsakes().save(), ending: new Ending().save() }));
  assert.equal(check({ ...structuredClone(base), keepsakes: { found: ['x'], paidHalf: false, paidAll: false } }), null);
});

import { TIERS, tierOf, envIntensity, gradePixel, caustics, heightNormal, envStale } from '../src/core/graphics.js';

test('graphics tiers gate the expensive stack', () => {
  assert.ok(TIERS.high.rays > TIERS.medium.rays && TIERS.medium.rays > 0);
  assert.equal(TIERS.phone.rays, 0); assert.equal(TIERS.phone.caustics, 0);
  assert.ok(TIERS.high.soft && TIERS.medium.soft && !TIERS.phone.soft && !TIERS.low.soft);
  assert.ok(TIERS.high.grade > TIERS.medium.grade && TIERS.medium.grade > TIERS.phone.grade);
  assert.equal(tierOf('nonsense'), TIERS.high);
  assert.ok(envIntensity('chrome', 'high', 0) > envIntensity('plaster', 'high', 0));
  assert.ok(envIntensity('paint', 'high', 1) < envIntensity('paint', 'high', 0), 'night env dimmer');
  assert.ok(envIntensity('paint', 'phone', 0) < envIntensity('paint', 'high', 0));
});

test('colour grade: identity at zero, split tone and vignette at full', () => {
  assert.deepEqual(gradePixel([0.2, 0.4, 0.6], { strength: 0 }).map((v) => +v.toFixed(3)), [0.2, 0.4, 0.6]);
  const shadow = gradePixel([0.1, 0.1, 0.1], { strength: 1 });
  assert.ok(shadow[2] > shadow[0], 'teal shadows');
  const high = gradePixel([0.85, 0.85, 0.85], { strength: 1 });
  assert.ok(high[0] > high[2], 'warm highlights');
  const vig = gradePixel([0.5, 0.5, 0.5], { strength: 1, vignette: 1 });
  assert.ok(vig[0] < gradePixel([0.5, 0.5, 0.5], { strength: 1 })[0]);
  for (const c of [gradePixel([2, -1, 0.5], { strength: 1 }), gradePixel([0, 0, 0], {})]) for (const v of c) assert.ok(v >= 0 && v <= 1);
});

test('caustics and normal relief are deterministic and bounded', () => {
  assert.equal(caustics(3.2, -7.1, 2.5), caustics(3.2, -7.1, 2.5));
  let peak = 0; for (let x = 0; x < 20; x += 0.37) for (let z = 0; z < 20; z += 0.41) { const v = caustics(x, z, 1.7); assert.ok(v >= 0 && v <= 1); peak = Math.max(peak, v); }
  assert.ok(peak > 0.5, 'caustic webs actually form');
  assert.deepEqual(heightNormal(0.5, 0.5, 0.5, 0.5), [0.5, 0.5, 1]);
  const slope = heightNormal(1, 0, 0.5, 0.5, 2); assert.ok(slope[0] > 0.5 && slope[2] < 1);
});

test('environment re-bake only when the hour truly moves', () => {
  assert.ok(envStale(null, 0.5, 0));
  assert.ok(!envStale({ t: 0.5, rain: 0 }, 0.53, 0.05));
  assert.ok(envStale({ t: 0.5, rain: 0 }, 0.62, 0));
  assert.ok(envStale({ t: 0.5, rain: 0 }, 0.5, 0.4));
  assert.ok(!envStale({ t: 1.98, rain: 0 }, 0.01, 0), 'wraps past midnight');
});
