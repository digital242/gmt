// The way down and the city below, walked, climbed and swum with the real movement code and the real walls.
import { Works2 } from '../src/world/deep-gate.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { BELOW, buildBelow, buildShaft } from '../src/world/below-build.js';
import { C, FLIGHTS, GATE, LAKE, LAMPS, NEON, PATHS, RIM, SPIRAL, STACKS, TIER, TOWER, WINCH, belowGround, belowWater, ring, roofAt, spot } from '../src/world/below-plan.js';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { CHUNK, HALF, WELL, chunkKey, groundHeight, isBelow, terrainRaw } from '../src/world/layout.js';
import { Passage } from '../src/world/passage.js';
import { Controller } from '../src/player/controller.js';
import { Vehicle } from '../src/vehicles/vehicle.js';

const make = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
const R = Math.ceil((HALF + 20) / CHUNK), col = new CollisionWorld(), pieces = []; for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) col.add(chunkKey(i, j), make(buildChunk(i, j, 1)).boxes);
{ const s = make(buildShaft()); pieces.push(s); col.add('shaft', s.boxes); } for (const [i, j] of BELOW) { const b = make(buildBelow(i, j)); pieces.push(b); col.add(`b:${i},${j}`, b.boxes); }
const passage = new Passage(col), H = 1 / 60, none = { sprint: false, walk: false, jump: false, jumpPressed: false }, still = { x: 0, z: 0 };
const openAll = () => { passage.set(1); passage.openDoor(); passage.openGate(); for (let i = 0; i < 400; i++) passage.update(H); };
const at = (x, y, z) => { const c = new Controller(col); c.setStage('adult'); c.teleport(x, z, 0, y); return c; };
/** Walk to a place and say how long it took, or fail. */
const walk = (c, x, z, { near = 0.45, sec = 40, sprint = false } = {}, each) => { let t = 0; while (Math.hypot(x - c.pos.x, z - c.pos.z) > near) { const d = Math.hypot(x - c.pos.x, z - c.pos.z), k = Math.min(1, d); c.update(H, { x: ((x - c.pos.x) / d) * k, z: ((z - c.pos.z) / d) * k }, { ...none, sprint }); each?.(c); assert.ok((t += H) < sec, `stuck at ${c.pos.x.toFixed(1)}, ${c.pos.y.toFixed(1)}, ${c.pos.z.toFixed(1)} on the way to ${x.toFixed(1)}, ${z.toFixed(1)}`); } return t; };
const mid = (p) => [(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2], turns = SPIRAL.filter((p) => p.kind === 'corner').map(mid);

test('it is one map: below lies under the same streets, and asking about the street never answers with the cavern', () => {
  for (let x = -100; x <= 100; x += 7) for (let z = -140; z <= 60; z += 7) { assert.ok(groundHeight(x, z) > -13); if (ring(x, z) < RIM[3]) { assert.equal(groundHeight(x, z, -40), belowGround(x, z)); assert.ok(roofAt(x, z) < -13 && roofAt(x, z) < terrainRaw(x, z) - 10, `roof ${roofAt(x, z)}`); } }
  assert.ok(!isBelow(0, -18, -12) && isBelow(0, -24, -12) && !isBelow(0, -44, 0));
});
test('geometry is finite and nothing pokes up through the street', () => { for (const p of pieces) for (const b of [p.shell, p.detail]) for (const [m, q] of b.parts) { assert.ok(q.pos.every(Number.isFinite) && q.nor.every(Number.isFinite), m); for (let i = 1; i < q.pos.length; i += 3) assert.ok(q.pos[i] < -4.4, `${m} at ${q.pos[i]}`); } });
test('shut until the anklet: the door stops everybody, then lets a person through and keeps wheels out', () => {
  const c = at(0, -11, -18); for (let i = 0; i < 120; i++) c.update(H, { x: 0, z: -1 }, { ...none, jump: i % 30 < 15, jumpPressed: i % 30 === 0 }); assert.ok(c.pos.z > -20.9 && c.pos.y < -10, `${c.pos.z}`);
  passage.set(1); passage.openDoor(); for (let i = 0; i < 400; i++) passage.update(H); walk(c, 0, -30); assert.ok(isBelow(c.pos.x, c.pos.z, c.pos.y));
  const v = new Vehicle('bike', col, 0, -8, Math.PI); v.pos.y = -12; v.block(false); for (let i = 0; i < 300; i++) v.update(H, { gas: v.v < 6 ? 1 : 0, steer: 0 }); assert.ok(v.pos.z > -20.4 && v.pos.y < -11.8, `${v.pos.z}, ${v.pos.y}`);
  passage.set(0); const w = at(0, -11, -18); for (let i = 0; i < 90; i++) w.update(H, { x: 0, z: -1 }, none); assert.ok(w.pos.z > -20.9); passage.set(1);
});
test('one unbroken walk: from the street down the stepwell, the hall and the whole stair, and back up again', () => {
  openAll(); const c = at(0, 1e9, 18); let air = 0, drop = 0, last = c.pos.y; const watch = () => { air = Math.max(air, c.airTime); drop = Math.max(drop, Math.abs(c.pos.y - last)); last = c.pos.y; };
  walk(c, 0, -19, {}, watch); assert.ok(c.pos.y < -WELL.depth + 0.05); walk(c, 0, -36.5, {}, watch); for (const [x, z] of turns) walk(c, x, z, {}, watch); walk(c, C.x - 6.8, C.z, {}, watch); assert.ok(Math.abs(c.pos.y - TOWER.floor) < 0.05, `${c.pos.y}`); assert.equal(air, 0); assert.ok(drop < 0.31, `step of ${drop}`);
  walk(c, CAUSE_END, C.z, {}, watch); assert.ok(ring(c.pos.x, c.pos.z) > RIM[0] && c.pos.y > TIER[0] - 0.05, `${c.pos.y}`); assert.equal(air, 0);
  walk(c, C.x - 6.8, C.z); for (const [x, z] of [...turns].reverse()) walk(c, x, z); walk(c, 0, -36.8); walk(c, 0, 18); assert.ok(c.pos.y > -0.05);
});
const CAUSE_END = C.x - 32;
test('the wet way: with the gate shut, dive under the east wall and come up in the lake', () => {
  const shut = new Passage(col); shut.set(1); const c = at(C.x - 6.8, TOWER.floor + 0.3, C.z); for (let i = 0; i < 120; i++) c.update(H, { x: -1, z: 0 }, none); assert.ok(c.pos.x > C.x - 8.8, 'the gate holds');
  walk(c, C.x - 6.8, C.z + 3); let t = 0; while (c.mode !== 'swim' && t < 6) { c.update(H, { x: 0.6, z: 0.4 }, none); t += H; } assert.equal(c.mode, 'swim'); const swim = (x, z, b, sec) => { let k = 0; while (Math.hypot(x - c.pos.x, z - c.pos.z) > 0.5 && k < sec) { const d = Math.hypot(x - c.pos.x, z - c.pos.z); c.update(H, { x: (x - c.pos.x) / d, z: (z - c.pos.z) / d }, b); k += H; } return k; };
  swim(C.x + 5, C.z, none, 14); assert.ok(!c.under); let k = 0; for (let i = 0; i < 200; i++) c.update(H, { x: 1, z: 0 }, none); assert.ok(c.pos.x < C.x + 8, 'the wall holds at the surface');
  while (c.pos.y > LAKE.bed + 0.4 && k < 6) { c.update(H, still, { ...none, duck: true }); k += H; } swim(C.x + 13, C.z, { ...none, duck: true }, 14); assert.ok(c.pos.x > C.x + 12, `${c.pos.x}`); for (let i = 0; i < 300; i++) c.update(H, still, none); assert.ok(!c.under && c.pos.y > LAKE.level - 1.6, `${c.pos.y}`);
  walk(c, C.x + 33, C.z + 1, { sec: 40 }); assert.ok(c.mode === 'ground' && Math.abs(c.pos.y - TIER[0]) < 0.05); openAll();
});
test('every way the people below walk can be walked by you, up every flight of stairs', () => { for (const a of PATHS) for (const i of a.links) { const b = PATHS[i], c = at(a.x, a.y + 0.6, a.z); assert.ok(Math.abs(c.pos.y - a.y) < 0.05, `${a.x}, ${a.z}: ${c.pos.y}`); walk(c, b.x, b.z, { sec: 60, near: 0.8 }); assert.ok(Math.abs(c.pos.y - b.y) < 0.3); } assert.equal(FLIGHTS.length, 12); });
test('from the terrace steps to the lake and out again, on every side', () => { for (const side of ['E', 'W', 'N', 'S']) { const [x, z] = spot(side, 32, 6), [ix, iz] = spot(side, 19, 6), c = at(x, TIER[0] + 0.5, z); for (let i = 0; i < 700; i++) { const d = Math.hypot(ix - c.pos.x, iz - c.pos.z) || 1; c.update(H, { x: (ix - c.pos.x) / d, z: (iz - c.pos.z) / d }, none); } assert.equal(c.mode, 'swim', side); const [ox, oz] = spot(side, 32, 5); walk(c, ox, oz, { sec: 60, near: 1 }); assert.ok(c.mode === 'ground' && c.pos.y > TIER[0] - 0.1, side); } });
new Works2(col); // the river gate, shut
test('nobody gets out of the cavern, and nobody falls out of the world', () => {
  for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283, c = at(C.x + Math.sin(a) * 34, TIER[0] + 0.5, C.z + Math.cos(a) * 34); for (let i = 0; i < 40 / H / 2; i++) { const s = i * 0.004; c.update(H, { x: Math.sin(a + Math.sin(s) * 0.9), z: Math.cos(a + Math.sin(s) * 0.9) }, { ...none, sprint: true, jump: i % 50 < 30, jumpPressed: i % 50 === 0 }); } assert.ok(ring(c.pos.x, c.pos.z) < RIM[3] + 0.6 && c.pos.y > LAKE.bed - 0.1 && c.pos.y < roofAt(c.pos.x, c.pos.z), `${c.pos.x}, ${c.pos.y}, ${c.pos.z}`); }
});
test('the slums can be climbed: most fronts go up to the roof', () => {
  const N = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }; let up = 0, all = 0; for (const s of STACKS.filter((q, i) => i % 5 === 0 && q.floors > 1)) { const [nx, nz] = N[s.face], w = nx ? s.z1 - s.z0 : s.x1 - s.x0; let won = false; all++; for (let u = 0.8; u < w - 0.8 && !won; u += 0.9) { const c = at(nx ? (nx > 0 ? s.x1 : s.x0) + nx * 1.4 : s.x0 + u, s.y + 0.5, nx ? s.z0 + u : (nz > 0 ? s.z1 : s.z0) + nz * 1.4); for (let i = 0; i < 16 / H && !won; i++) { c.update(H, { x: -nx, z: -nz }, { ...none, jump: true, jumpPressed: i === 20 }); won = c.mode === 'ground' && c.grounded && c.pos.y > s.y + s.floors * 3 - 0.3; } } up += won; } assert.ok(up / all > 0.8, `${up} of ${all}`);
});
test('the wheel can be reached, and lamps, signs and people stand clear of the walls', () => { const c = at(WINCH.x + 0.9, GATE.y + 0.5, WINCH.z - 0.4); assert.ok(Math.abs(c.pos.y - GATE.y) < 0.05 && Math.hypot(c.pos.x - WINCH.x, c.pos.z - WINCH.z) < 1.5); assert.ok(LAMPS.length > 500 && NEON.length > 60); assert.ok(NEON.every((n) => n.w > 0.8)); assert.equal(belowWater(C.x + 8.8, C.z), LAKE.level); assert.equal(belowWater(C.x - 8.8, C.z), -Infinity); });
