// Going up and coming down: the way it lies on the slope, what the engine manages, and where the tyres let go. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CollisionWorld as Collision } from '../src/world/collision.js';
import { SPEC, Vehicle } from '../src/vehicles/vehicle.js';
import '../src/vehicles/farm.js'; import '../src/vehicles/tank.js'; import '../src/vehicles/rescue.js';
/** One even slope, so many degrees, rising to the north (+z). */
const on = (kind, deg, yaw = 0) => { const col = new Collision(), t = Math.tan((deg * Math.PI) / 180), v = (col.floor = (x, z) => z * t, col.resolve = () => false, new Vehicle(kind, col, 0, 0, yaw)); v.pos.y = 0; for (let i = 0; i < 40; i++) v.settle(5); return v; };
const go = (v, s, d) => { for (let i = 0; i < s * 60; i++) v.update(1 / 60, { gas: 0, steer: 0, hand: false, wet: 0, loose: 0, ...d }); return v; };
const D = 180 / Math.PI;
test('nose up going up, nose down coming down, and the wheels on the ground at any speed', () => {
  for (const k of ['nagar', 'bike', 'bus', 'mahish']) { const u = go(on(k, 20), 3, { gas: 1 }), d = go(on(k, 20, Math.PI), 3, { gas: 1 }); assert.ok(Math.abs(u.pitch * D + 20) < 1.5, `${k} ${u.pitch * D}`); assert.ok(Math.abs(d.pitch * D - 20) < 1.5); for (const v of [u, d]) assert.ok(Math.abs(v.pos.y - v.pos.z * Math.tan(20 / D)) < 0.3, `${k} is ${v.pos.y - v.pos.z * Math.tan(20 / D)} off the ground`); }
  const s = on('nagar', 20, Math.PI / 2); assert.ok(Math.abs(Math.abs(s.roll * D) - 20) < 1.5); });
test('slower up than on the flat, faster down, and the heavy and weak ones feel it most', () => {
  const v = (k, a, yaw) => Math.abs(go(on(k, a, yaw), 7, { gas: 1 }).v), seen = (k) => `${k}: up ${v(k, 14)}, flat ${v(k, 0)}, down ${v(k, 14, Math.PI)}`, end = (k, a) => go(on(k, a), 14, { gas: 1 }).v, loss = (k) => end(k, 14) / end(k, 0); for (const k of ['nagar', 'bike', 'bus']) assert.ok(v(k, 14) < v(k, 0) - 0.5 && v(k, 14, Math.PI) > v(k, 0), seen(k)); assert.ok(loss('bus') < loss('nagar') && loss('nagar') < loss(Object.keys(SPEC).find((k) => SPEC[k].sport)), `${loss('bus')} ${loss('nagar')}`); });
test('let go on a hill it rolls; the handbrake holds it; on the flat it stands', () => {
  assert.ok(go(on('nagar', 12), 3, {}).v < -1.2); assert.ok(Math.abs(go(on('nagar', 12), 3, { hand: true }).v) < 0.02); assert.ok(Math.abs(go(on('nagar', 3), 3, {}).v) < 0.02); assert.ok(go(on('nagar', 12, Math.PI), 3, {}).v > 1.2); });
test('stopping takes longer downhill than up', () => {
  const far = (yaw) => { const v = on('nagar', 15, yaw); v.vel.z = Math.cos(yaw) * 15; const z = v.pos.z; let n = 0; while (Math.abs(v.vel.z) > 0.5 && n++ < 900) go(v, 1 / 60, { gas: -1 }); return Math.abs(v.pos.z - z); }; assert.ok(far(Math.PI) > far(0) * 1.4, `${far(Math.PI)} ${far(0)}`); });
test('there is a slope no tyre can climb: a car gives up on a grassy one that a jungle car and a tank still take', () => {
  const up = (k, a, d = {}) => go(on(k, a), 6, { gas: 1, loose: 1, ...d }).pos.z; assert.ok(up('jeep', 30) > 3, `jeep ${up('jeep', 30)}`); assert.ok(up('bus', 30) < 0.5); assert.ok(up('nagar', 38) < 0, `${up('nagar', 38)}`); assert.ok(up('nagar', 20) > 8); assert.ok(up('nagar', 55, { loose: 0 }) < 0); assert.ok(up('nagar', 26, { wet: 1 }) < up('nagar', 26)); assert.ok(Math.abs(go(on('nagar', 50), 3, { hand: true, loose: 1 }).v) > 3, 'not even the handbrake holds there'); });
