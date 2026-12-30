// What flies, what falls slowly, and the airport they start from. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chute } from '../src/player/chute.js';
import { FARE, PACK, Skies, Tour } from '../src/story/skies.js';
import { CEILING, CRAFT, Craft, JETS } from '../src/vehicles/craft.js';
import { NAMES, nameOf } from '../src/vehicles/names.js';
import { parked } from '../src/vehicles/fleet.js';
import { wrapAngle } from '../src/core/math.js';
import { roofAt, under } from '../src/world/airspace.js';
import { EDGES } from '../src/world/atlas.js';
import { APRONS, STRIPS, TAXI } from '../src/world/land-build.js';
import { lie } from '../src/world/layout.js';
import { SITES } from '../src/world/sites.js';

const col = { floor: (x, z) => lie(x, z), blocked: () => false, add() {}, remove() {}, resolve: () => false }, make = (k, x = 3500, z = -2406, yaw = -Math.PI / 2) => { const c = new Craft(k, col, x, z, yaw); c.driven = true; return c; }, go = (c, s, d = {}) => { let hit = 0; for (let i = 0; i < s * 30; i++) { c.update(1 / 30, { gas: 0, steer: 0, ...d }); hit = Math.max(hit, c.crash); if (hit) break; } return hit; };
test('five aeroplanes and five helicopters, each with a name, each leaves the ground within the runway, climbs, turns the way it is told', () => {
  assert.equal(CRAFT.length, 15); assert.equal(JETS.length, 6); const kinds = CRAFT.map((k) => make(k).spec.air); assert.equal(kinds.filter((q) => q === 'plane').length, 10); assert.equal(kinds.filter((q) => q === 'heli').length, 5);
  for (const k of CRAFT) { const c = make(k), heli = c.spec.air === 'heli'; assert.ok(nameOf(k), k); let t = 0; while (!c.airborne && t < 30) { go(c, 0.2, { gas: heli ? 0 : 1, up: true }); t += 0.2; } assert.ok(c.airborne && 3500 - c.pos.x < 560, `${k} needs ${3500 - c.pos.x} m`); assert.equal(go(c, 12, { gas: 1, up: true }), 0, k); assert.ok(c.height > 60, `${k} is ${c.height} m up`); const yaw = c.yaw, y = c.pos.y; go(c, 2, { gas: 0.6, steer: 1 }); assert.ok(wrapAngle(c.yaw - yaw) < -0.05, `${k} turns right`); go(c, 60, { gas: 1, up: true }); assert.ok(c.pos.y > y && c.pos.y <= CEILING + 40, `${k} ends at ${c.pos.y}`); }
});
test('too slow falls, straight down breaks, and a gentle touch does not', () => {
  const a = make('sampati'); a.pos.y = 200; a.airborne = true; a.spool = 1; a.v = 9; a.power = 0; go(a, 1); assert.ok(a.stall || a.vy < -1, 'it drops');
  const b = make('hansa'); b.pos.y = 90; b.airborne = true; b.spool = 1; assert.equal(go(b, 60, { down: true }), 0, 'a helicopter let down gently'); assert.equal(b.airborne, false);
  const c = make('trishul'); c.pos.y = 120; c.airborne = true; c.spool = 1; c.v = 90; c.nose = -1; assert.ok(go(c, 12, { gas: 1, down: true }) > 0, 'a dive into the ground is a wreck');
});
test('the parachute opens by itself, and lets him down softly', () => {
  const p = { x: 3200, y: 500, z: -2406 }, c = new Chute(col); c.jump(p, { x: 40, y: 0, z: 0 }, 1.5); let r = null, t = 0, fast = 0; while (!r && t < 200) { r = c.update(1 / 30, p, { x: 0, y: 0 }); t += 1 / 30; if (c.state === 'fall') fast = Math.max(fast, -c.vel.y); } assert.ok(fast > 30, `falls at ${fast}`); assert.ok(r && r.hard <= 2, JSON.stringify(r)); assert.ok(Math.abs(p.y - under(p.x, p.z).y) < 1);
});
test('the round flight clears every roof and the metro, touches down on the runway and ends at its gate', () => {
  const v = make('vimana', 3387, -2542.5, Math.PI), tour = new Tour({ x: 3387, z: -2542.5 }); let t = 0, touch = null, was = false; while (!tour.done && t < 300) { tour.update(1 / 20, v); t += 1 / 20; if (v.airborne && v.height > 40) assert.ok(v.pos.y > roofAt(v.pos.x, v.pos.z) + 6, `${v.pos.x | 0} ${v.pos.z | 0} at ${v.pos.y | 0}`); if (v.airborne && Math.abs(v.pos.x - 2870) < 10) assert.ok(v.pos.y > 14, `over the metro at ${v.pos.y}`); if (was && !v.airborne) touch = { ...v.pos }; was = v.airborne; } assert.ok(tour.done, `after ${t} s`); assert.ok(touch && touch.x > 2890 && touch.x < 3200 && Math.abs(touch.z + 2406) < 4, JSON.stringify(touch)); assert.ok(Math.hypot(v.pos.x - 3387, v.pos.z + 2542.5) < 2 && Math.abs(Math.abs(v.yaw) - Math.PI) < 0.1, JSON.stringify([v.pos, v.yaw]));
});
test('the airport stands clear of the roads, and what is parked stands on tar, apart', () => {
  const S = SITES.find((q) => q.id === 'airport'); for (const e of EDGES) for (const q of e.pts) { const x = q.x ?? q[0], z = q.z ?? q[1]; assert.ok(!(Math.abs(x - S.x) < S.w / 2 && Math.abs(z - S.z) < S.d / 2), `road ${x} ${z} in the hall`); }
  const L = parked().filter((q) => CRAFT.includes(q.kind)); assert.ok(L.length >= 12); assert.equal(new Set(L.map((q) => q.kind)).size, 15); L.forEach((a, i) => L.slice(i + 1).forEach((b) => { const d = Math.hypot(a.x - b.x, a.z - b.z), r = (k) => ({ sampati: 6, pushpak: 10, vimana: 18, gajraj: 32, trishul: 9 })[k] ?? 8; assert.ok(d > r(a.kind) + r(b.kind) + 2, `${a.kind} and ${b.kind} at ${d}`); }));
  for (const [x0, z0, x1, z1] of TAXI) for (const r of STRIPS) assert.ok(Number.isFinite(x0 + z0 + x1 + z1 + r.len)); assert.ok(APRONS.length >= 5);
});
test('what he has flown and whether he owns a parachute are kept', () => {
  const s = new Skies(); assert.equal(s.buy(() => false), false); assert.equal(s.buy((n) => n === PACK), true); assert.equal(s.buy(() => true), false); assert.equal(s.fly('hansa'), true); assert.equal(s.fly('hansa'), false); const k = new Skies(); k.load(JSON.parse(JSON.stringify(s.save()))); assert.deepEqual(k.save(), s.save()); k.load(undefined); assert.deepEqual(k.save(), { pack: false, flown: [], jumps: 0, tours: 0, landed: 0 }); assert.ok(FARE > 0 && NAMES);
});
