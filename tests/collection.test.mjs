// The garage of the haveli, turning somebody down, and buying a weapon off the wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMS, HOOKS, SHOPS, meant } from '../src/world/arms-plan.js';
import { out } from '../src/world/sites.js';
import { BAY, SHED, PLACES, atHome, inShed } from '../src/world/bays.js';
import { FLEET } from '../src/world/showroom-plan.js';
import { SPEC } from '../src/vehicles/vehicle.js';
import { LOTS, groundHeight } from '../src/world/layout.js';
import '../src/vehicles/dream.js';
import '../src/vehicles/commuters.js';
import { Admirers } from '../src/story/admirers.js';

test('everything he can own on wheels has a place of its own, and they all fit', () => {
  const land = FLEET.filter((q) => q.id !== 'makara'); assert.equal(BAY.size, land.length + 2); for (const q of land) assert.ok(BAY.get(q.id), q.id); assert.ok(!BAY.has('makara'));
  const list = [...BAY].map(([id, b]) => ({ id, b, S: SPEC[id === 'maharani' ? 'car' : id === 'bijlee' ? 'bike' : FLEET.find((q) => q.id === id).kind] })), rects = list.map(({ id, b, S }) => { const f = Math.cos(b.yaw), z = S.boxes.flatMap(([a, r]) => [b.z + f * a - r, b.z + f * a + r]), r = Math.max(...S.boxes.map((q) => q[1])); return { id, x0: b.x - r, x1: b.x + r, z0: Math.min(...z), z1: Math.max(...z), lane: b.lane }; });
  for (const r of rects) { assert.ok(r.x0 > SHED.in.x0 && r.x1 < SHED.in.x1 && r.z0 > SHED.in.z0 - 0.06 && r.z1 < SHED.in.z1 + 0.02, `${r.id} ${JSON.stringify(r)}`); assert.ok(r.z0 > r.lane + 1.5 || r.z1 < r.lane - 1.5, `${r.id} stands in the lane`); assert.ok(SHED.doors.some(([a, b]) => r.lane > a + 1.4 && r.lane < b - 1.4)); }
  for (let i = 0; i < rects.length; i++) for (let j = 0; j < i; j++) { const a = rects[i], b = rects[j]; assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `${a.id} and ${b.id}`); } assert.equal(PLACES.cars.length + PLACES.bikes.length, 58);
});
test('its floor is level, and no other house stands in it', () => {
  for (const b of BAY.values()) { assert.ok(Math.abs(groundHeight(b.x, b.z) - SHED.F) < 0.2); assert.ok(inShed({ x: b.x, y: 0.1, z: b.z })); } assert.equal(LOTS.filter((l) => l.kind === 'hall').length, 1); assert.ok(!LOTS.some((l) => ['house', 'yard'].includes(l.kind) && l.cx > SHED.x0 && l.cx < SHED.x1 && l.cz > SHED.z0 && l.cz < SHED.z1)); assert.ok(atHome('kalki', BAY.get('kalki')) && !atHome('kalki', { x: 0, z: 0 }));
});
test('a woman he turns down goes, and never follows him again', () => {
  const col = { blocked: () => false, resolve: () => {}, floor: () => 0, ceiling: () => 99, near: () => [], ground: () => 0 }, fans = new Admirers(col), hero = { pos: { x: 33, y: 0, z: 60 }, ctrl: { yaw: 0, speed: 0 } }, w = { hero, tara: null, shape: 2, riding: false, fighting: false, busy: false, cam: { x: 33, z: 66, fx: 0, fz: -1 } }, q = fans.list[0];
  Object.assign(q, { here: true, met: true, loves: true, d: 1 }); Object.assign(q.pos, { x: 34, y: 0, z: 60 }); fans.with = q; const o = fans.offer(w); assert.equal(o.alt.text, 'Turn her down'); o.alt.go(); assert.ok(q.gone && !q.loves && fans.with === null); assert.ok(fans.queue.length >= 3); q.here = false;
  for (let i = 0; i < 20 * 240; i++) { fans.update(1 / 20, w); assert.ok(!q.here); } assert.ok(fans.list.slice(1).some((f) => f.met || f.here), 'the others still may');
});
test('he buys the piece he stands in front of and looks at', () => {
  assert.equal(HOOKS.length, ARMS.length); for (const s of SHOPS) for (const h of HOOKS) { const at = { ...out(s.q, h.s * 4.3, h.z), y: 1 }, e = out(s.q, h.s * 2, h.z), eye = { x: e.x, y: 3, z: e.z }, t = out(s.q, h.x, h.z), d = [t.x - eye.x, 1 + h.y - eye.y, t.z - eye.z], l = Math.hypot(...d), look = { x: d[0] / l, y: d[1] / l, z: d[2] / l }; assert.equal(meant(s, at, eye, look)?.id, h.id); } assert.equal(meant(SHOPS[0], { ...out(SHOPS[0].q, 0, 0), y: 1 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), null);
});
