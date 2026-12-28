import { stand } from './plan.mjs';
import { bend, bendLine, swing } from '../src/world/bend.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { ALLEYS, CHUNK, HALF, LOTS, TANK, WELL, chunkKey, groundHeight, inTank, inWell } from '../src/world/layout.js';
import { Controller } from '../src/player/controller.js';
import { SPEC, Vehicle } from '../src/vehicles/vehicle.js';

const make = (i, j, era) => { const g = buildChunk(i, j, era); let r; do r = g.next(); while (!r.done); return r.value; };
const R = Math.ceil((HALF + 20) / CHUNK), worlds = [0, 1].map((era) => { const col = new CollisionWorld(); for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) col.add(chunkKey(i, j), make(i, j, era).boxes); return col; });
const H = 1 / 60, none = { sprint: false, walk: false, jump: false, jumpPressed: false }, still = { x: 0, z: 0 }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp1 = (v) => Math.max(-1, Math.min(1, v));
const spawn = (stage, x, z, yaw = 0) => { const c = new Controller(worlds[stage === 'baby' ? 0 : 1]); c.setStage(stage); c.teleport(x, z, yaw); return c; };
const run = (c, sec, wish, b = none) => { for (let i = 0; i < sec / H; i++) c.update(H, wish, b); return c; };
const FACE = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

test('climbing: nine in ten house fronts go all the way to the roof with only forward and Space', () => {
  let up = 0, all = 0; const list = LOTS.filter((l) => l.kind === 'house').filter((_, i) => i % 4 === 0);
  for (const l of list) { const S = stand(l), [nx, nz] = S.n, w = S.wide; let won = false; all++;
    for (let u = 0.8; u < w - 0.8 && !won; u += 0.7) { const c = spawn('adult', ...S.front(u, 1.1)), g = c.pos.y; for (let i = 0; i < 14 / H && !won; i++) { c.update(H, { x: -nx, z: -nz }, { ...none, jump: true, jumpPressed: i === 20 }); won = c.mode === 'ground' && c.grounded && c.pos.y > g + l.floors * 3.3 - 0.4; } }
    up += won; }
  assert.ok(all > 100 && up / all > 0.9, `${up} of ${all}`);
});
test('climbing: hold on, shuffle along, let go', () => {
  const l = LOTS.find((q) => q.kind === 'house' && q.face === 'W' && !q.shop && !q.at); let c; for (let u = 0.8; u < 6 && c?.mode !== 'hang'; u += 0.5) { c = spawn('adult', l.x0 - 1.1, l.z0 + u, Math.PI / 2); for (let i = 0; i < 90 && c.mode !== 'hang'; i++) c.update(H, { x: 1, z: 0 }, { ...none, jump: true, jumpPressed: i === 20 }); }
  assert.equal(c.mode, 'hang'); const y = c.pos.y; run(c, 2, still); assert.equal(c.mode, 'hang'); assert.equal(c.pos.y, y); const z = c.pos.z; run(c, 0.3, { x: 0, z: 1 }); run(c, 0.3, { x: 0, z: -1 }); assert.ok(c.mode === 'hang' && Math.abs(c.pos.z - z) < 0.3); c.update(H, still, { ...none, duck: true, duckPressed: true }); assert.equal(c.mode, 'ground'); run(c, 1.5, still); assert.ok(c.grounded && c.pos.y < y);
});
test('climbing: the baby never leaves the ground, on any house front', () => { let tried = 0; for (const l of LOTS.filter((q, i) => q.kind === 'house' && i % 5 === 0)) for (const at of [0.2, 0.5, 0.8]) { const S = stand(l), [nx, nz] = S.n, c = spawn('baby', ...S.front(S.wide * at, 1)), up = () => c.pos.y - groundHeight(c.pos.x, c.pos.z); if (up() > 0.5) continue; tried++; for (let i = 0; i < 3 / H; i++) { c.update(H, { x: -nx, z: -nz }, { ...none, sprint: true, jump: true, jumpPressed: i % 20 === 0 }); assert.equal(c.mode, 'ground'); assert.ok(up() < 0.9, `lot ${l.id}`); } } assert.ok(tried > 150, `${tried}`); });
test('crouching: every low gate stops someone upright and lets them through crouched', () => {
  for (const a of ALLEYS) { const o = bend(a.x, a.z), t = swing(a.x, a.z, a.axis) + (a.axis === 'x' ? Math.PI / 2 : 0), dx = Math.sin(t), dz = Math.cos(t), go = (duck) => { const c = spawn('adult', o.x - dx * 2, o.z - dz * 2); for (let i = 0; i < 4 / H; i++) c.update(H, { x: dx, z: dz }, { ...none, duck, duckPressed: duck && i === 3 }); return (c.pos.x - o.x) * dx + (c.pos.z - o.z) * dz; }; assert.ok(go(false) < 0, `${a.x},${a.z}`); assert.ok(go(true) > 1, `${a.x},${a.z}`); }
});
test('crouching: nobody can stand up inside a low gate', () => { const a = ALLEYS[0], o = bend(a.x, a.z), t = swing(a.x, a.z, a.axis) + (a.axis === 'x' ? Math.PI / 2 : 0), w = { x: Math.sin(t), z: Math.cos(t) }, c = spawn('adult', o.x - w.x * 2, o.z - w.z * 2); c.update(H, still, { ...none, duckPressed: true }); while ((c.pos.x - o.x) * w.x + (c.pos.z - o.z) * w.z < 0) c.update(H, w, none); c.update(H, still, { ...none, duckPressed: true }); run(c, 0.5, still); assert.ok(c.crouching || !c.canStand); assert.ok(c.height < 1.33); });
test('swimming: walk in, float, dive to the floor, come up alone, climb out', () => {
  const c = spawn('adult', -16, 0.5, Math.PI); let splash = 0; for (let i = 0; i < 3 / H; i++) { c.update(H, { x: 0, z: -1 }, none); splash += c.event?.type === 'splash'; } assert.equal(c.mode, 'swim'); assert.ok(splash >= 1); run(c, 2, still); const rest = c.pos.y; assert.ok(!c.under && rest < TANK.level - 1);
  run(c, 3, still, { ...none, duck: true }); assert.ok(c.under && c.pos.y < -TANK.depth + 0.05); run(c, 4, still); assert.ok(!c.under && Math.abs(c.pos.y - rest) < 0.03); run(c, 6, { x: 1, z: 0 }); assert.ok(c.mode === 'ground' && !inTank(c.pos.x, c.pos.z) && c.pos.y > -0.01);
});
test('swimming: the baby is kept out of the water by the kerb, from every side', () => { for (const [x, z, dx, dz] of [[-20, 1, 0, -1], [-20, -25, 0, 1], [-11, -12, -1, 0], [-29, -12, 1, 0]]) { const c = spawn('baby', x, z); for (let i = 0; i < 6 / H; i++) { c.update(H, { x: dx, z: dz }, { ...none, sprint: true, jump: true, jumpPressed: i % 30 === 0 }); assert.ok(!inTank(c.pos.x, c.pos.z)); } } });

const vehicle = (kind, x, z, yaw = 0) => { const v = new Vehicle(kind, worlds[1], x, z, yaw); v.block(false); return v; };
const solid = (v) => v.spec.discs.some(([o]) => { const q = v.at(o); return worlds[1].blocked(q.x, q.z, 0.2, v.pos.y + 0.35, v.pos.y + 1.1); });
for (const kind of ['car', 'bike']) {
  test(`${kind}: drives a full tour of the city, turning at every kind of crossing`, () => {
    const v = vehicle(kind, 31.5, 44, Math.PI); let top = 0, low = 0, back = 0, side = 1;
    for (const { x, z } of bendLine([[33, 30], [33, 0], [33, -36], [0, -36], [0, -112], [110, -112], [110, 0], [110, 112], [0, 112], [-33, 112], [-33, 36], [0, 36], [33, 36]].map(([x, z]) => ({ x, z })), 18)) { let k = 0; while (Math.hypot(x - v.pos.x, z - v.pos.z) > 4) { assert.ok(k++ < 2400, `${kind} never reached ${x},${z}`); const e = wrap(Math.atan2(x - v.pos.x, z - v.pos.z) - v.yaw), want = Math.abs(e) > 0.5 ? 4 : Math.min(18, 3 + Math.hypot(x - v.pos.x, z - v.pos.z) * 0.55); back -= H; low = back <= 0 && Math.abs(v.v) < 0.4 ? low + H : 0; if (low > 0.7) { back = 1.3; low = 0; side = -side; } // backs out to one side, then to the other, as a driver would
  v.update(H, back > 0 ? { gas: -1, steer: clamp1(e * 3 + side * 0.6) } : { gas: v.v < want ? 1 : v.v > want + 2 ? -1 : 0, steer: clamp1(-e * 2.5) }); top = Math.max(top, v.v); } }
    assert.ok(top > 13, `top ${top}`);
  });
  test(`${kind}: no way of crashing puts it inside a wall, in the tank or out of the city`, () => { for (let a = 0; a < 6.28; a += 0.35) { const v = vehicle(kind, 33, 36, a); for (let i = 0; i < 8 / H; i++) { v.update(H, { gas: 1, steer: Math.sin(i * 0.01 + a), hand: i % 200 > 150 }); if (i % 20 === 0) assert.ok(!solid(v) && !inTank(v.pos.x, v.pos.z) && Math.abs(v.pos.x) < HALF + 6 && Math.abs(v.pos.z) < HALF + 6); } } });
  test(`${kind}: getting out always finds clear ground, and the parked vehicle is solid`, () => { for (const [x, z] of [[31.5, 43.6], [33, 0], [-33, 60], [0, -100]]) { const v = vehicle(kind, x, z), q = v.exit(); assert.ok(q && Math.hypot(q.x - x, q.z - z) < 4); assert.ok(!worlds[1].blocked(q.x, q.z, 0.3, q.y + 0.4, q.y + 1.7)); v.block(true); assert.ok(worlds[1].blocked(x, z, 0.1, v.pos.y + 0.4, v.pos.y + 0.7)); v.block(false); } });
}
test('the stepwell gate lets the motorbike through and keeps the car out', () => { const go = (kind) => { const v = vehicle(kind, 0, 30, Math.PI); for (let i = 0; i < 10 / H; i++) v.update(H, { gas: v.v < 9 ? 1 : 0, steer: 0 }); return v; }; const car = go('car'), bike = go('bike'); assert.ok(!inWell(car.pos.x, car.pos.z) && car.pos.z > WELL.z1); assert.ok(bike.pos.y < -WELL.depth + 0.2); });
test('the car and motorbike are this project\'s own designs, with their own names', () => { assert.deepEqual([SPEC.car.name, SPEC.bike.name], ['Maharani', 'Bijlee']); });
