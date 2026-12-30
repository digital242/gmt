// Posts that break: which speed it takes, what it costs, and how the stick falls. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SNAPS, STUFF, Stick, brittle, smash } from '../src/world/brittle.js';
import { CollisionWorld } from '../src/world/collision.js';
import { groundHeight } from '../src/world/layout.js';
import { buildChunk } from '../src/world/build.js';
import { Vehicle } from '../src/vehicles/vehicle.js';
import '../src/vehicles/tank.js';

const X = 5060, Z = -1000, Y = groundHeight(X, Z), post = (col, kind, z = Z) => { const r = { kind, h: 7, gone: false }; col.add(`p${z}`, [{ x0: X - 0.12, x1: X + 0.12, z0: z - 0.12, z1: z + 0.12, y0: Y - 1, y1: Y + 7, soft: true, sheer: true, brittle: r }]); return r; };
const run = (kind, what, v, s = 3) => { SNAPS.length = 0; const col = new CollisionWorld(), r = post(col, what), c = new Vehicle(kind, col, X, Z - 9, 0); c.driven = true; c.block(false); c.v = c.vel.z = v; let least = v; for (let i = 0; i < s * 60; i++) { c.update(1 / 60, { gas: 0.2, steer: 0, hand: false, wet: 0 }); if (r.gone) least = Math.min(least, c.v); } return { r, c, col, least }; };
test('a car that is fast enough takes the lamp with it and goes on slower; a slow one stops', () => {
  const a = run('car', 'lamp', 17); assert.ok(a.r.gone); assert.ok(a.c.pos.z > Z + 2, 'it went through'); assert.ok(a.least < 15.5 && a.least > 9, `${a.least} m/s afterwards`); assert.equal(SNAPS.length, 1); assert.ok(!a.col.blocked(X, Z, 0.3, Y + 0.5, Y + 2), 'nothing stands there any more'); const b = run('car', 'lamp', 5); assert.ok(!b.r.gone); assert.ok(b.c.pos.z < Z, 'it stands in front of it'); const m = run('bike', 'lamp', 20); assert.ok(!m.r.gone, 'a bike does not fell a lamp'); assert.ok(run('mahish', 'mast', 10).r.gone, 'a tank fells what it likes');
});
test('it falls like a stick: the foot goes with the car, the head comes down behind, and then it lies flat on the ground', () => {
  for (const [kind, h, v] of [['lamp', 7.4, 16], ['post', 2.7, 12], ['fence', 3.1, 9], ['stone', 0.85, 14]]) { const k = new Stick({ r: { kind, h }, x: 0, y: 0, z: 0, vx: 0, vz: v, v }); let low = 9, t = 0; while (k.update(1 / 60, () => 0) && t < 12) { t += 1 / 60; const e = [-1, 1].map((s) => k.y + (s * h * Math.cos(k.a)) / 2); low = Math.min(low, ...e); assert.ok(Math.abs(k.y) < h + 3); } assert.ok(k.still && t < 9, `${kind} after ${t} s`); assert.ok(Math.abs(Math.cos(k.a)) < 0.36, `${kind} lies at ${k.a}`); assert.ok(low > -0.4, `${kind} went ${low} into the ground`); if (kind === 'lamp') assert.ok(k.a < 0, 'the head falls towards the car'); }
});
test('the streets are full of them, and each knows its own piece of the block', () => {
  const kinds = new Map(); for (const [i, j] of [[65, 0], [66, 1], [67, -1], [75, -50], [70, -48], [0, 0], [-1, 0], [85, -60]]) { const g = buildChunk(i, j, 1); let r; do r = g.next(); while (!r.done); const D = r.value; for (const q of D.brittle ?? []) { kinds.set(q.kind, (kinds.get(q.kind) ?? 0) + 1); assert.ok(STUFF[q.kind]); assert.ok(q.parts.length > 0); for (const [b, m, v0, v1, i0, i1] of q.parts) { const p = D[b].parts.get(m); for (let k = i0; k < i1; k++) assert.ok(p.idx[k] >= v0 && p.idx[k] < v1, `${q.kind} borrows from its neighbour`); } assert.ok(D.boxes.some((b) => b.brittle === q), `${q.kind} without a body`); } } assert.ok((kinds.get('lamp') ?? 0) > 5, JSON.stringify([...kinds])); assert.ok(brittle && smash);
});
