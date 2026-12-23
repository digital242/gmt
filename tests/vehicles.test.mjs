// Every vehicle in town: where it stands, that it can be driven off, stays where it is left, and cannot be driven through a wall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPEC, Vehicle } from '../src/vehicles/vehicle.js';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { CHUNK, HALF, chunkKey, propsIn } from '../src/world/layout.js';

const R = Math.ceil((HALF + 20) / CHUNK), col = new CollisionWorld(), park = []; for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) { const g = buildChunk(i, j, 1); let r; do r = g.next(); while (!r.done); col.add(chunkKey(i, j), r.value.boxes); for (const p of propsIn(i, j, 1)) if (SPEC[p.type]) park.push(p); }
const all = park.map((p, i) => new Vehicle(p.type, col, p.x, p.z, p.yaw, `${p.type}:${i}`)), H = 1 / 60;

test('every rickshaw, tempo and van in town stands clear, and each is its own obstacle', () => {
  assert.ok(all.length >= 20, `${all.length}`); assert.deepEqual([...new Set(all.map((v) => v.kind))].sort(), ['rickshaw', 'van', 'wagon']); assert.equal(new Set(all.map((v) => v.key)).size, all.length);
  for (const v of all) { v.block(false); const n = v.spec.discs.filter(([a, r]) => { const c = v.at(a); return col.blocked(c.x, c.z, r * 0.8, v.pos.y + 0.62, v.pos.y + 1.4); }).length; assert.equal(n, 0, `${v.key} at ${v.pos.x.toFixed(1)}, ${v.pos.z.toFixed(1)} stands in something`); v.block(true); assert.ok(col.blocked(v.pos.x, v.pos.z, 0.1, v.pos.y + 0.4, v.pos.y + 0.9)); }
});
test('every one of them can be driven away and got out of', () => {
  for (const v of all) {
    v.block(false); const from = { ...v.pos }; let far = 0; for (const [gas, steer] of [[1, 0], [-1, 0.8], [1, -0.8], [-1, -0.8], [1, 0.8]]) for (let i = 0; i < 150; i++) { v.update(H, { gas, steer }); far = Math.max(far, Math.hypot(v.pos.x - from.x, v.pos.z - from.z)); for (const [a, r] of v.spec.discs) { const c = v.at(a); assert.ok(!col.blocked(c.x, c.z, r * 0.5, v.pos.y + 0.5, v.pos.y + 1.2), `${v.key} went through something`); } }
    assert.ok(far > 3, `${v.key} moved ${far.toFixed(1)} m`); for (let i = 0; i < 200; i++) v.update(H, { gas: 0, steer: 0, hand: true }); assert.ok(v.exit(), `${v.key}: no way out`); Object.assign(v.pos, from); v.block(true);
  }
});
test('they drive differently: the rickshaw turns tightest, the car is fastest, the van is slowest of the four-wheelers', () => {
  const flat = new CollisionWorld(), run = (k) => { const v = new Vehicle(k, flat, 0, 0, 0, 'x'); v.pos.y = 0; v.block(false); for (let i = 0; i < 60 * 14; i++) { v.update(H, { gas: 1, steer: 0 }); } return v.v; }, turn = (k) => SPEC[k].base / Math.tan(SPEC[k].steer); assert.ok(run('car') > run('wagon') && run('wagon') > run('van') && run('van') > run('rickshaw')); assert.ok(turn('rickshaw') < turn('wagon') && turn('rickshaw') < turn('car'));
});
