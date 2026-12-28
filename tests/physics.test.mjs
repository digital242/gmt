// The loose things of the world and the people who fall in it, in the real physics (Jolt, as it runs in the browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Loose } from '../src/physics/loose.js';
import { KINDS, THINGS } from '../src/physics/loose-plan.js';
import { Ragdoll } from '../src/physics/ragdoll.js';
import { CollisionWorld } from '../src/world/collision.js';
import { groundHeight } from '../src/world/layout.js';
import { WALL, lapAt } from '../src/world/circuit-plan.js';

const DT = 1 / 60, him = (x, z, y) => ({ key: 'him', x, y: y + 0.88, z, yaw: 0, size: ['capsule', 0.56, 0.3] }), ready = async (things) => { const col = new CollisionWorld(), L = new Loose(col, things); await L.summon(); assert.equal(L.state, 'here'); return L; };
const thing = (kind, x, z, up = 0) => ({ kind, x, z, yaw: 0, up, tone: 1 }), P = { x: 0, z: 40, y: groundHeight(0, 40) };

test('every loose thing has a kind, and nothing of the track stands on the track', () => {
  for (const t of THINGS) assert.ok(KINDS[t.kind], t.kind); const tyres = THINGS.filter((t) => t.kind === 'tyre'); assert.ok(tyres.length > 300 && tyres.length % 3 === 0); for (const t of THINGS.filter((q) => q.kind === 'tyre' || q.kind === 'cone')) { const l = lapAt(t.x, t.z); assert.ok(l && l.d > 8.3 && l.d < WALL + 0.5, `${t.kind} ${l?.d}`); }
});
test('left alone, everything stays where it was put', async () => {
  const L = await ready(THINGS), p = { x: -9, z: 30, y: groundHeight(-9, 30) }; for (let i = 0; i < 240; i++) L.update(DT, { pos: p, movers: [him(-9, 29, p.y)] }); assert.ok(L.live.size > 10); assert.equal([...L.live].filter((q) => q.moved).length, 0);
});
test('a car goes through a heap of crates: some break, some fly, none fall through the ground, and all is put right later', async () => {
  const L = await ready([thing('crate', 0, 40), thing('crate', 0.62, 40), thing('crate', -0.62, 40), thing('crate', 0.31, 40, 1), thing('crate', -0.31, 40, 1), thing('pot', 1.4, 42), thing('tyre', 0.3, 44), thing('barrel', -0.5, 46)]); let z = 30; for (let i = 0; i < 200; i++) { z += 16 * DT; L.update(DT, { pos: P, movers: [{ key: 'car', x: 0, y: P.y + 0.62, z, yaw: 0, size: ['box', 0.85, 0.52, 2.2] }] }); }
  assert.ok(L.all.some((q) => q.gone), 'something broke'); assert.ok(L.bits.length > 4); assert.ok(L.all.filter((q) => !q.gone && Math.hypot(q.x - q.home.x, q.z - q.home.z) > 1).length > 0, 'something flew'); for (const q of [...L.live, ...L.bits.filter((b) => b.life > 0)]) assert.ok(q.y > groundHeight(q.x, q.z) - 0.1, `${q.kind} ${q.y}`); assert.ok(L.cues.some((c) => c.type === 'break'));
  const far = { x: 0, z: -150, y: groundHeight(0, -150) }; for (let i = 0; i < 100; i++) L.update(DT, { pos: far, movers: [] }); for (let i = 0; i < 100; i++) L.update(DT, { pos: { ...far, z: -175 }, movers: [] }); assert.ok(L.all.every((q) => !q.gone && !q.moved)); assert.equal(L.bits.length, 0); assert.equal(L.world.sys.GetNumBodies(), 0);
});
test('a fist moves what is in front of it, a pot goes to pieces, and a bullet stops at the first thing in its way', async () => {
  const L = await ready([thing('carton', 0, 41), thing('pot', 1, 41.1), thing('barrel', 0, 38.5), thing('crate', 6, 40)]), step = (n) => { for (let i = 0; i < n; i++) L.update(DT, { pos: P, movers: [him(0, 40, P.y)] }); }; step(5); assert.ok(L.hit(P, 0, 1) >= 1); step(60); const q = L.all[0]; assert.ok(Math.hypot(q.x, q.z - 41) > 0.5, 'the box flew'); assert.ok(Math.hypot(L.all[2].x, L.all[2].z - 38.5) < 0.05, 'the one behind him did not');
  const d = L.shot({ x: 3, y: P.y + 0.3, z: 40 }, { x: 1, y: 0, z: 0 }, 50); assert.ok(d > 2 && d < 4); assert.ok(L.all[3].gone); assert.equal(L.shot({ x: 3, y: P.y + 9, z: 40 }, { x: 0, y: 1, z: 0 }, 50), 0);
});
test('with the physics off they are ordinary obstacles again', async () => {
  const L = await ready([thing('crate', 0, 41)]); assert.equal(L.col.blocked(0, 41, 0.2, P.y + 0.2, P.y + 0.4), false); L.set(0); assert.equal(L.col.blocked(0, 41, 0.2, P.y + 0.2, P.y + 0.4), true); assert.equal(L.on, false); L.update(DT, { pos: P, movers: [] }); assert.equal(L.world.sys.GetNumBodies(), 0);
});

/** A man in a T, as the crowd's table would have him. */
const man = () => { const J = { hips: [0, 0.95, 0], spine: [0, 1.05, 0], chest: [0, 1.2, 0], neck: [0, 1.45, 0], head: [0, 1.55, 0] }; for (const [s, k] of [['L', 1], ['R', -1]]) Object.assign(J, { [`upperArm${s}`]: [0.17 * k, 1.4, 0], [`foreArm${s}`]: [0.44 * k, 1.4, 0], [`hand${s}`]: [0.68 * k, 1.4, 0], [`fingers${s}`]: [0.78 * k, 1.4, 0], [`thigh${s}`]: [0.09 * k, 0.9, 0], [`shin${s}`]: [0.09 * k, 0.5, 0], [`foot${s}`]: [0.09 * k, 0.09, 0] }); const names = Object.keys(J), data = new Float32Array(names.length * 16 * 3); for (let i = 0; i < names.length * 3; i++) new THREE.Matrix4().toArray(data, i * 16); return { bones: Object.fromEntries(names.map((n, i) => [n, i])), rest: Object.fromEntries(names.map((n) => [n, new THREE.Vector3(...J[n])])), data, count: names.length, k: 1 }; };
test('a man who is thrown lands, lies still in one piece, bends only where people bend, and can get up again', async () => {
  const L = await ready([thing('crate', 0, 45)]); L.update(DT, { pos: P, movers: [] });
  for (const [vx, vz] of [[0, 6], [9, 3], [-14, 0], [2, -5]]) {
    const who = man(), f = { pos: { x: 0, y: P.y, z: 40 }, yaw: 0.6, from: { yaw: 0.6 }, vx, vz, vy: 1.8, tall: 1.02 }; L.world.lay(P); const R = new Ragdoll(L.world, f, who, 0, 2); L.rags.push(R); let top = 0; for (let i = 0; i < 60 * 11 && !R.done; i++) { L.update(DT, { pos: P, movers: [] }); R.update(DT, (x, z) => groundHeight(x, z)); top = Math.max(top, R.hips.y - P.y); }
    assert.ok(R.done && R.low, 'he comes to rest'); assert.ok(Math.hypot(f.pos.x, f.pos.z - 40) > 0.5 && Math.hypot(f.pos.x, f.pos.z - 40) < 16, 'thrown, but not into the next street'); const h = R.parts; assert.ok(h.head.pose.y - groundHeight(h.head.pose.x, h.head.pose.z) < 0.6 && h.hips.pose.y - f.pos.y < 0.45, 'lying down');
    const at = (n, joint) => { const p = h[n], q = new THREE.Quaternion().fromArray(p.pose.q).multiply(p.back); return who.rest[joint].clone().sub(p.c).multiplyScalar(1.02).applyQuaternion(q).add(new THREE.Vector3(p.pose.x, p.pose.y, p.pose.z)); }; for (const [a, b, j] of [['thighL', 'shinL', 'shinL'], ['upperArmR', 'foreArmR', 'foreArmR'], ['chest', 'head', 'neck'], ['hips', 'thighR', 'thighR']]) assert.ok(at(a, j).distanceTo(at(b, j)) < 0.06, `${j} holds`);
    for (const s of ['L', 'R']) { const T = h[`thigh${s}`], S = h[`shin${s}`], q = new THREE.Quaternion().fromArray(T.pose.q).multiply(T.back).invert().multiply(new THREE.Quaternion().fromArray(S.pose.q).multiply(S.back)), d = new THREE.Vector3(0, -1, 0).applyQuaternion(q); assert.ok(d.z < 0.16, `a knee bends backwards only: ${d.z}`); }
    const m = new THREE.Matrix4().fromArray(who.data, (2 * who.count + who.bones.head) * 16), p = who.rest.head.clone().applyMatrix4(m); assert.ok([p.x, p.y, p.z].every(Number.isFinite) && p.y < 0.7, 'and the table says so'); const up = R.rise(); assert.ok(Number.isFinite(up.yaw)); L.drop(R); assert.ok(R.gone);
  }
});
