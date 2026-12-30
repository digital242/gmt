// The hospitals, who waits in front of them, and the line a car door is cut along. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleave } from '../src/vehicles/door.js';
import { STANDBY, WARDS, wardFor } from '../src/world/wards.js';
test('three hospitals with a free way to the door, and an ambulance, a fire engine and the police at each', () => {
  assert.equal(WARDS.length, 3); for (const w of WARDS) { const near = STANDBY.filter((q) => Math.hypot(q.x - w.x, q.z - w.z) < 26); for (const k of ['ambulance', 'damkal', 'police']) assert.ok(near.some((q) => q.kind === k), `${w.name} ${k}`); assert.ok(near.every((q) => Math.hypot(q.x - w.x, q.z - w.z) > 3.4), w.name); assert.equal(wardFor({ x: w.x + 9, z: w.z - 9 }), w); }
});
test('a triangle cut by a plane keeps its area, and every piece is on its own side', () => {
  const area = (L) => { let a = 0; for (let i = 0; i < L.length; i += 3) { const [p, q, r] = [L[i], L[i + 1], L[i + 2]]; a += Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2; } return a; }, T = [[0, 0, 0], [4, 0, 0], [0, 3, 0], [5, 5, 0], [6, 5, 0], [5, 6, 0]], [a, b] = cleave(T, (p) => p[0] - 1); assert.ok(Math.abs(area(a) + area(b) - 6.5) < 1e-9); assert.ok(a.every((p) => p[0] >= 1 - 1e-9) && b.every((p) => p[0] <= 1 + 1e-9)); assert.equal(a.length % 3 + b.length % 3, 0);
});
