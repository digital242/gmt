// The four black machines that come after his second mission, the ship among them, and the siren that is only for him. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Collection } from '../src/story/collection.js';
import { Works } from '../src/story/works.js';
import { Yacht } from '../src/vehicles/boat.js';
import { Force } from '../src/vehicles/force.js';
import { SPEC } from '../src/vehicles/vehicle.js';
import { BOUNDS, SEA, deck, shore } from '../src/world/atlas.js';
import { CollisionWorld } from '../src/world/collision.js';
import { DREAMS } from '../src/world/showroom-plan.js';

const H = 1 / 60, W = (o = {}) => ({ pos: { x: 0, y: 0, z: 40 }, two: false, riding: null, v: 0, works: new Works(), jobs: 0, open: true, busy: false, done: 0, ...o }), ship = (x = 0, z = 377, yaw = Math.PI / 2) => { const y = new Yacht('makara', new CollisionWorld(), x, z, yaw, 'y'); y.block(false); y.settle(); return y; };
test('after the second mission, not before, and only once: a car, a buggy, a bike and a ship', () => {
  const c = new Collection(); c.update(0.1, W({ done: 1 })); assert.equal(c.owned.size, 0); c.update(0.1, W({ done: 2, busy: true })); assert.equal(c.owned.size, 0, 'not in the middle of a fight'); c.update(0.1, W({ done: 2 })); assert.deepEqual([...c.owned].sort(), ['jambavan', 'kalki', 'makara', 'sheshnag']); assert.equal(c.cues.filter((q) => q[0] === 'dreams').length, 1); assert.ok(c.words.some(([who]) => who === 'Rahim'));
  c.cues.length = 0; c.update(0.1, W({ done: 3 })); assert.equal(c.cues.filter((q) => q[0] === 'dreams').length, 0); const d = new Collection(); d.load(JSON.parse(JSON.stringify(c.save()))); assert.ok(d.has('makara')); for (const q of DREAMS) assert.ok(SPEC[q.kind], q.id);
});
test('the ship floats, goes ahead and astern, never runs aground, never goes under a bridge, and stays on the chart', () => {
  const v = ship(); assert.ok(Math.abs(v.pos.y - SEA) < 0.1 && shore(0, 377) < -30); for (let i = 0; i < 60 * 30; i++) v.update(H, { gas: 1, steer: 0.35 }); assert.ok(v.v > 10, `${v.v}`); for (let i = 0; i < 60 * 25; i++) v.update(H, { gas: -1, steer: 0 }); assert.ok(v.v < -2, `${v.v}`);
  let far = 0; for (let k = 0; k < 10; k++) { const s = ship(k * 60 - 200, 420, k * 0.63), x0 = s.pos.x, z0 = s.pos.z; for (let i = 0; i < 60 * 150; i++) { s.update(H, { gas: 1, steer: i % 2400 < 300 ? (k % 2 ? 0.6 : -0.6) : 0 }); if (i % 20) continue; for (const a of [20, 0, -20]) { const c = s.at(a); assert.ok(shore(c.x, c.z) < -8, `aground at ${c.x | 0}, ${c.z | 0}`); assert.ok(deck(c.x, c.z) < -1e8, `under the bridge at ${c.x | 0}, ${c.z | 0}`); } assert.ok(s.pos.x > BOUNDS.x0 && s.pos.x < BOUNDS.x1 && s.pos.z > BOUNDS.z0 && s.pos.z < BOUNDS.z1); } far = Math.max(far, Math.hypot(s.pos.x - x0, s.pos.z - z0)); } assert.ok(far > 500, `${far} m`);
});
test('one gets off on to the jetty when there is one, and into the water when there is not', () => { const col = new CollisionWorld(), y = new Yacht('makara', col, 0, 377, Math.PI / 2, 'y'); y.block(false); y.settle(); assert.ok(y.exit().wet); col.add('jetty', [{ x0: 3, x1: 25, z0: 367.6, z1: 371.3, y0: -0.9, y1: -0.58 }]); const q = y.exit(); assert.ok(q && !q.wet && q.z < 371.4 && q.z > 367.5, JSON.stringify(q)); });
test('a siren is on only in a car that is coming for him', () => { const F = new Force({}), at = (mode, x) => ({ mode, v: { pos: { x, y: 0, z: 0 } } }), me = { x: 0, y: 0, z: 0 }; assert.equal(F.siren(me), Infinity); F.list = [at('parked', 10), at('halt', 8)]; assert.equal(F.siren(me), Infinity); F.list.push(at('road', 160)); assert.equal(F.siren(me), Infinity, 'too far to hear'); F.list.push(at('chase', 40)); assert.equal(F.siren(me), 40); });
