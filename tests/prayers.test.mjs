// How people pray: the order of it, and that nobody floats or sinks. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { Rig } from '../src/player/rig.js';
import { LINES, MOMENTS, MOSQUE, ORDER, POSES, TEMPLE, between, posture, prayer } from '../src/player/prayers.js';
const body = () => { const at = { hips: [0, 0.93, 0], spine: [0, 0.1, 0], chest: [0, 0.16, 0], neck: [0, 0.25, 0], head: [0, 0.09, 0] }, up = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' }; for (const [s, S] of [['L', 1], ['R', -1]]) { Object.assign(at, { [`upperArm${s}`]: [S * 0.18, 0.2, 0], [`foreArm${s}`]: [S * 0.28, 0, 0], [`hand${s}`]: [S * 0.25, 0, 0], [`fingers${s}`]: [S * 0.09, 0, 0], [`thigh${s}`]: [S * 0.09, -0.02, 0], [`shin${s}`]: [0, -0.43, 0], [`foot${s}`]: [0, -0.41, 0] }); Object.assign(up, { [`upperArm${s}`]: 'chest', [`foreArm${s}`]: `upperArm${s}`, [`hand${s}`]: `foreArm${s}`, [`fingers${s}`]: `hand${s}`, [`thigh${s}`]: 'hips', [`shin${s}`]: `thigh${s}`, [`foot${s}`]: `shin${s}` }); } const B = {}, root = new THREE.Group(); for (const [n, p] of Object.entries(at)) { B[n] = new THREE.Object3D(); B[n].name = n; B[n].position.set(...p); } for (const n of Object.keys(B)) (up[n] ? B[up[n]] : root).add(B[n]); return { root, rig: new Rig(root) }; };
test('every pose of the two sheets rests on the floor, with the hands where they belong', () => {
  const { root, rig } = body(), at = (n) => { root.updateMatrixWorld(true); return rig.world(n); }; for (const n of Object.keys(POSES)) { for (let i = 0; i < 6; i++) rig.update({ dt: 0.2, mode: 'pray', pose: between(n, n, 0) }); let low = 9; for (const s of ['L', 'R']) low = Math.min(low, at(`shin${s}`).y - 0.05, at(`foot${s}`).y - 0.04); assert.ok(low > -0.06 && low < 0.09, `${n} ${low}`); assert.ok(Object.values(rig.bone).every((b) => Number.isFinite(b.quaternion.w)), n); assert.ok(at('handL').y > 0 && at('head').y > 0.05, n); assert.ok(Math.abs(at('handL').x - POSES[n].hand[0][0]) < 0.07 && Math.abs(at('handL').y - POSES[n].hand[0][1]) < 0.09, `${n}: ${at('handL').toArray().map((v) => v.toFixed(2))}`); }
  for (let i = 0; i < 6; i++) rig.update({ dt: 0.2, mode: 'pray', pose: between('prostrate', 'prostrate', 0) }); assert.ok(at('head').y < 0.32, `the forehead is down: ${at('head').y}`); assert.ok(at('hips').y > at('head').y);
});
test('it goes from one to the next without a jump, and begins again', () => {
  for (const [n, L] of Object.entries(LINES)) { assert.ok(ORDER[n]); let was = posture(n, 0); for (let t = 0; t <= L.len + 1; t += 0.05) { const [a, b, k] = prayer(n, t); assert.ok(MOMENTS[a] && MOMENTS[b] && k >= 0 && k <= 1); const q = posture(n, t); assert.ok(Math.max(...q.map((v, i) => Math.abs(v - was[i]))) < 0.4, `${n} ${t}`); was = q; } } assert.ok(MOMENTS.length < 90);
});
test('there is room for everybody, and the imam stands in front', () => {
  for (const L of [TEMPLE, MOSQUE]) for (const [i, a] of L.entries()) { assert.ok(a[3] < a[4]); for (const b of L.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.2, `${a} / ${b}`); } assert.ok(MOSQUE.slice(1).every((q) => q[1] > MOSQUE[0][1]));
});
