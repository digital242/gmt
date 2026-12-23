// Growing up, training and being noticed: the plain numbers behind the two scenes, the gym and the three admirers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEFT, RAISED } from '../src/story/childhood.js';
import { Admirers } from '../src/story/admirers.js';
import { BEAT, REPS, SHAPES, Training } from '../src/story/gym.js';
import { STATIONS, indoors } from '../src/world/gym-plan.js';

const from = { x: 0, z: 16.8 }, dist = (a, b, n) => Math.hypot(...Array.from({ length: n }, (_, i) => a[i] - b[i]));
for (const [name, part] of [['left on the heap', LEFT], ['raised by Iqbal', RAISED]]) test(`${name}: one camera move with no cut in it, and it always looks at something`, () => {
  let was = part.at(0, from).cam; for (let t = 1 / 60; t <= part.len; t += 1 / 60) { const c = part.at(t, from).cam; assert.ok(c.every(Number.isFinite)); assert.ok(dist(c, was, 3) < 0.35, `the camera leaps ${dist(c, was, 3).toFixed(2)} m at ${t.toFixed(1)}`); assert.ok(dist(c, c.slice(3), 3) > 0.6, `too close at ${t.toFixed(1)}`); was = c; }
  for (const [t] of part.say) assert.ok(t < part.len);
});
test('Iqbal lifts him, walks him home without a jump, and the camera keeps him in front of it', () => {
  let was = RAISED.at(0, from).iqbal; for (let t = 1 / 60; t < 15.5; t += 1 / 60) { const f = RAISED.at(t, from), i = f.iqbal; assert.ok(Math.hypot(i.x - was.x, i.z - was.z) < 0.12); was = i; if (t > 4 && t < 13) { const [x, , z, lx, , lz] = f.cam, d = Math.hypot(lx - x, lz - z), a = ((i.x - x) * (lx - x) + (i.z - z) * (lz - z)) / d; assert.ok(a > 0.8, `he is ${a.toFixed(1)} m in front of the camera at ${t.toFixed(1)}`); } }
});
test('he is a baby, a boy, a teenager and a man in that order, and only one of them at a time', () => { const seen = []; for (let t = 0; t <= RAISED.len; t += 0.1) { const f = RAISED.at(t, from); if (t > 14.8 && t < 15.6) { const [x, , z, lx, , lz] = f.cam; assert.ok((f.iqbal.x - x) * (lx - x) + (f.iqbal.z - z) * (lz - z) < 0, 'the baby is carried out of the picture before the boy is in it'); f.baby = null; } const who = [f.baby && 'baby', f.child?.who, f.grown && 'man'].filter(Boolean); assert.ok(who.length <= 1, `${who} at ${t}`); if (who[0] && seen.at(-1) !== who[0]) seen.push(who[0]); } assert.deepEqual(seen, ['baby', 'veer_boy', 'veer_teen', 'man']); });

const set = (t, station, off = 0) => { t.begin(station); let r = null, pushed = false; for (let i = 0; i < 60 * 30; i++) { if (t.beat < 0.1) pushed = false; if (!pushed && t.beat >= 0.5 + off) { t.push(); pushed = true; } r = t.update(1 / 60); if (r && r !== 'rep') return r; } return null; };
test('a set is eight repetitions; good timing is worth more, and the same machine twice is worth less', () => { const a = new Training(), b = new Training(), good = set(a, STATIONS[0]), poor = set(b, STATIONS[0], 0.4); assert.ok(good.quality > 0.95 && poor.quality < 0.3); assert.ok(good.strength > poor.strength * 1.4); assert.ok(set(a, STATIONS[0]).strength < good.strength * 0.7); assert.ok(REPS * BEAT < 15); });
test('a slim man becomes a fit one and then a built one, and it counts in a fight', () => { const t = new Training(), shapes = [t.shape.name], power = t.power, max = t.max; for (let i = 0; i < 30; i++) { const r = set(t, STATIONS[i % 5]); if (r.shape) shapes.push(r.shape.name); } assert.deepEqual(shapes, ['Lean', 'Fit', 'Built']); assert.ok(t.power > power * 1.2 && t.max > max); assert.ok(t.strength <= 100 && t.stamina <= 100); assert.equal(SHAPES.length, 3); });
test('all five stations are inside the gym', () => { for (const s of STATIONS) assert.ok(indoors(s), s.kind); assert.equal(new Set(STATIONS.map((s) => s.kind)).size, 5); });

test('nobody looks round at a slim man; the three who would are waiting', () => {
  const col = { blocked: () => false, resolve: () => {}, floor: () => 0, ceiling: () => 99, near: () => [], ground: () => 0 }; let fans; try { fans = new Admirers(col); } catch (e) { assert.fail(e.message); }
  assert.equal(fans.list.length, 3); const hero = { pos: { x: 33, y: 0, z: 60 }, ctrl: { yaw: 0, speed: 0 } }, w = { hero, tara: null, shape: 0, riding: false, fighting: false, busy: false, cam: { x: 33, z: 66, fx: 0, fz: -1 } }; for (let i = 0; i < 600; i++) fans.update(1 / 20, w); assert.equal(fans.here.length, 0);
});
