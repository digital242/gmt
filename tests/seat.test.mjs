// Where one can sit, and how it goes. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Perch, findSeat } from '../src/player/seat.js';
import { CollisionWorld, turnBox } from '../src/world/collision.js';
import { groundHeight } from '../src/world/layout.js';
const X = 5060, Z = -1000, Y = groundHeight(X, Z), at = (dx, dz) => ({ x: X + dx, y: Y, z: Z + dz }), world = (...b) => { const c = new CollisionWorld(); c.add('t', b); return c; }, box = (x0, x1, y1, z0, z1, o) => ({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, y0: Y - 0.5, y1: Y + y1, ...o });
test('a bench is a seat from either side, a wall and a kerb are not', () => {
  const c = world(box(-0.9, 0.9, 0.5, -0.24, 0.24)), q = findSeat(c, at(0.2, 0.7), 0); assert.ok(q); assert.ok(Math.abs(q.yaw) < 0.01, 'he looks away from it'); assert.ok(Math.abs(q.high - 0.5) < 1e-6 && q.z > Z + 0.4); assert.ok(Math.abs(Math.abs(findSeat(c, at(0, -0.7), 0).yaw) - Math.PI) < 0.01); assert.equal(findSeat(world(box(-0.9, 0.9, 1.2, -0.24, 0.24)), at(0, 0.7), 0), null); assert.equal(findSeat(world(box(-0.9, 0.9, 0.15, -0.24, 0.24)), at(0, 0.7), 0), null); assert.equal(findSeat(c, at(0, 2), 0), null, 'too far');
});
test('nothing over it, room before it, and it may stand askew', () => {
  assert.equal(findSeat(world(box(-0.9, 0.9, 0.5, -0.24, 0.24), { ...box(-1, 1, 2, -0.3, 0.3), y0: Y + 0.9 }), at(0, 0.7), 0), null); assert.equal(findSeat(world(box(-0.9, 0.9, 0.5, -0.24, 0.24), box(-1, 1, 2, 0.4, 0.5), box(-1, 1, 2, -0.5, -0.4)), at(0, 0.7), 0), null);
  const t = turnBox({ x0: -0.9, x1: 0.9, z0: -0.24, z1: 0.24, y0: -0.5, y1: 0.5 }, { x: X, y: Y, z: Z, yaw: 0.6 }), q = findSeat(world(t), at(Math.sin(0.6) * 0.7, Math.cos(0.6) * 0.7), 0); assert.ok(q && Math.abs(q.yaw - 0.6) < 0.01);
});
test('he turns round, sits down, stays, and stands up where he stood', () => {
  const q = findSeat(world(box(-0.9, 0.9, 0.5, -0.24, 0.24)), at(0, 0.8), Math.PI), p = new Perch(q, { ...at(0, 0.8), yaw: Math.PI }); let was = p.place; for (let i = 0; i < 120; i++) { assert.ok(p.update(1 / 60, false)); const n = p.place; assert.ok(Math.hypot(n.x - was.x, n.z - was.z) < 0.05); was = n; } assert.equal(p.t, 1); assert.ok(p.sat > 0.2); let n = 0; while (p.update(1 / 60, n === 0) && n < 200) n++; assert.ok(n > 40 && n < 60); assert.ok(Math.abs(p.place.x - q.x) < 1e-9);
});
