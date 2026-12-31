// The improvement pass: movement feel, settings that cannot break the start, a spare copy of
// every save, and a picture that can come back up on an ordinary 60 Hz screen. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { Controller } from '../src/player/controller.js';
import { Rig } from '../src/player/rig.js';
import { shapeStick } from '../src/core/input.js';
import { sanitizeOptions } from '../src/core/settings.js';
import { Adapt } from '../src/core/adapt.js';
import { Shelf, KEY, BACKUP } from '../src/core/chronicle.js';

// Flat, empty ground: movement maths with nothing in the way.
const flat = { floor: () => 0, ceiling: () => 99, resolve: () => {}, ledge: () => null, blocked: () => false };
const man = () => { const c = new Controller(flat); c.setStage('adult'); c.teleport(10, 44, 0, 0); return c; };
const NO = { sprint: false, walk: false, jump: false, jumpPressed: false, duck: false, duckPressed: false };
const runFor = (c, sec, wish, buttons = NO, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) c.update(dt, wish, buttons); return c; };

test('movement: turning round brakes harder than setting off, so he does not skate', () => {
  const c = runFor(man(), 2, { x: 0, z: 1 }, { ...NO, sprint: true });
  assert.ok(c.speed > 6.5, `sprinting at ${c.speed}`);
  const before = c.pos.z;
  runFor(c, 0.35, { x: 0, z: -1 }, { ...NO, sprint: true });
  assert.ok(c.vel.z < 0, `still going forwards after 0.35 s of reverse: ${c.vel.z}`);
  assert.ok(c.pos.z - before < 1.6, `carried ${c.pos.z - before} m past the turn`);
});

test('movement: letting go in the air keeps his momentum', () => {
  const c = runFor(man(), 2, { x: 0, z: 1 }, { ...NO, sprint: true });
  c.update(1 / 60, { x: 0, z: 1 }, { ...NO, sprint: true, jump: true, jumpPressed: true });
  assert.ok(!c.grounded, 'he jumped');
  const speedAtJump = c.speed;
  runFor(c, 0.5, { x: 0, z: 0 }, { ...NO, jump: true });
  assert.ok(c.speed > speedAtJump * 0.9, `air speed fell from ${speedAtJump} to ${c.speed} with no input`);
});

test('movement: a turn takes the same time at 30 and at 120 frames a second', () => {
  const turnTime = (dt) => { const c = man(); c.yaw = 0; let t = 0; while (Math.abs(Math.atan2(Math.sin(Math.PI - c.yaw), Math.cos(Math.PI - c.yaw))) > 0.05 && t < 3) { c.update(dt, { x: 0, z: -1 }, NO); t += dt; } return t; };
  const slow = turnTime(1 / 30), fast = turnTime(1 / 120);
  assert.ok(Math.abs(slow - fast) < 0.08, `half-turn took ${slow}s at 30 fps and ${fast}s at 120 fps`);
});

test('movement: diagonal wishes are not faster than straight ones', () => {
  const straight = runFor(man(), 2, { x: 0, z: 1 });
  const diagonal = runFor(man(), 2, { x: 1, z: 1 });
  assert.ok(Math.abs(straight.speed - diagonal.speed) < 0.05, `${straight.speed} vs ${diagonal.speed}`);
});

test('stick: a resting thumb does not creep, diagonals keep their direction, full tilt is full', () => {
  assert.deepEqual(shapeStick(0.05, -0.08), { x: 0, y: 0 });
  const d = shapeStick(1, 1); assert.ok(Math.abs(d.x - d.y) < 1e-9 && Math.hypot(d.x, d.y) <= 1);
  assert.ok(Math.abs(Math.hypot(...Object.values(shapeStick(0, 1))) - 1) < 1e-9);
  const half = Math.hypot(...Object.values(shapeStick(0, 0.57)));
  assert.ok(half > 0.2 && half < 0.5, `half tilt gives ${half}: the first half of travel is for walking`);
});

// The same skeleton the gait tests use, at sprint speed, where the stride used to be capped.
const AT = { hips: [0, 0.98, 0], spine: [0, 0.12, 0], chest: [0, 0.16, 0], neck: [0, 0.24, 0], head: [0, 0.1, 0], upperArmL: [0.19, 0.17, 0], upperArmR: [-0.19, 0.17, 0], foreArmL: [0.28, 0, 0], foreArmR: [-0.28, 0, 0], handL: [0.25, 0, 0], handR: [-0.25, 0, 0], fingersL: [0.09, 0, 0], fingersR: [-0.09, 0, 0], thighL: [0.1, -0.05, 0], thighR: [-0.1, -0.05, 0], shinL: [0, -0.43, 0], shinR: [0, -0.43, 0], footL: [0, -0.42, 0], footR: [0, -0.42, 0] };
const UP = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', upperArmR: 'chest', foreArmL: 'upperArmL', foreArmR: 'upperArmR', handL: 'foreArmL', handR: 'foreArmR', fingersL: 'handL', fingersR: 'handR', thighL: 'hips', thighR: 'hips', shinL: 'thighL', shinR: 'thighR', footL: 'shinL', footR: 'shinR' };
test('gait: the planted foot does not slide, at a walk, a run, a sprint, or while accelerating', () => {
  const make = () => { const root = new THREE.Group(), B = {}; for (const [n, p] of Object.entries(AT)) { const b = (B[n] = new THREE.Bone()); b.name = n; b.position.set(...p); (UP[n] ? B[UP[n]] : root).add(b); } return new Rig(root); };
  // The contact point under the ball of the foot, which is what the eye judges: the ankle itself
  // quite properly travels forwards over it during toe-off.
  const contact = (r) => { const V = new THREE.Vector3(), Q = new THREE.Quaternion(); r.world('footL', V); r.bone.footL.getWorldQuaternion(Q); return V.add(new THREE.Vector3(0, -0.08, 0.13).applyQuaternion(Q)); };
  const slide = (speedAt, seconds) => { const r = make(), dt = 1 / 240; let prev = null, rootZ = 0, sum = 0, n = 0;
    for (let t = 0; t < seconds; t += dt) { const speed = speedAt(t); rootZ += speed * dt; r.update({ dt, mode: 'walk', speed, look: 0, ground: null }); r.root.updateMatrixWorld(true);
      const f = r.phase - Math.floor(r.phase), wz = rootZ + contact(r).z;
      if (t > 1 && prev && f > prev.f && f > 0.03 && f < 0.22) { sum += Math.abs((wz - prev.wz) / dt); n++; } prev = { f, wz }; }
    assert.ok(n > 20); return sum / n; };
  for (const v of [1.6, 3.9, 6.9]) assert.ok(slide(() => v, 4) < v * 0.04, `at ${v} m/s the planted foot slides`);
  assert.ok(slide((t) => Math.min(6.9, 26 * Math.max(0, t - 1)), 3) < 0.35, 'while accelerating from a standstill to a sprint, the planted foot slides');
});

test('settings: one bad kept value falls back, the rest are kept', () => {
  const d = { outfit: 'veer', volume: 0.8, sens: 1, invert: false, blur: true, quality: 'high', buttons: 1, left: false, buzz: true, phoned: false };
  const o = sanitizeOptions({ quality: 'ultra', volume: 7, sens: 'fast', blur: 'yes', buttons: 0.1, outfit: 42, carCam: 9, junk: true }, d);
  assert.equal(o.quality, 'high'); assert.equal(o.volume, 1); assert.equal(o.sens, 1);
  assert.equal(o.blur, true); assert.equal(o.buttons, 0.8); assert.equal(o.outfit, 'veer');
  assert.equal(o.carCam, 2); assert.equal('junk' in o, false);
  assert.deepEqual(sanitizeOptions(null, d), d);
  assert.equal(sanitizeOptions({ quality: 'phone', volume: 0.3 }, d).quality, 'phone');
});

test('saves: a ruined main copy is read from the spare, and forgetting stays forgotten', () => {
  const mem = new Map(), store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const save = { v: 1, map: 3, era: 1, t: 0.5, played: 60, place: 'The square', hero: { pos: { x: 0, y: 0, z: 30 }, yaw: 0 }, posts: [0, 0, 0, 0, 0], fans: { list: [0, 0, 0] }, works: { money: 10, book: [] }, estate: { haveli: 0 }, story: { told: [] }, descent: { said: [] }, training: {}, passage: {}, house: {} };
  const shelf = new Shelf(store); shelf.remember(save); shelf.keep(2, save);
  assert.ok(mem.has(KEY) && mem.has(BACKUP), 'kept twice');
  mem.set(KEY, '{oh dear');
  const recovered = new Shelf(store);
  assert.equal(recovered.auto?.place, 'The square', 'the spare copy was read');
  assert.equal(recovered.slots[2]?.place, 'The square');
  shelf.forget(); mem.set(KEY, '{oh dear again');
  assert.equal(new Shelf(store).auto, null, 'forgetting is not undone by the spare');
  const onlySpare = new Shelf({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { if (k === KEY) throw new Error('full'); mem.set(k, v); } });
  assert.equal(onlySpare.remember(save), true, 'if only the spare lands, the game is still kept');
});

test('picture: slowness steps down, and a 60 Hz screen can earn its way back up', () => {
  const a = new Adapt(2);
  for (let i = 0; i < 400 && a.pixel === 1; i++) a.step(33);
  assert.ok(a.pixel < 1, 'a slow machine gets a smaller picture');
  const down = a.pixel;
  for (let i = 0; i < 60 * 30; i++) a.step(16.7);
  assert.ok(a.pixel > down, `on a steady 60 Hz screen the picture comes back up (${down} -> ${a.pixel})`);
  const b = new Adapt(0); b.step(5000);
  assert.ok(b.frame < 25, `one huge frame does not poison the average: ${b.frame} ms`);
});
