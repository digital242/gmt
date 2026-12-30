// The big map: roads that all join, houses that stand clear of them, bridges, the sea, and boxes that stand askew. No screen.
import { LAWN } from '../src/world/circuit-plan.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, VERSION } from '../src/core/chronicle.js';
import { makeRng } from '../src/core/math.js';
import { Controller } from '../src/player/controller.js';
import { SPEC, Vehicle } from '../src/vehicles/vehicle.js';
import { WEB, nearest, on, reach, route } from '../src/vehicles/ways.js';
import { Traffic } from '../src/vehicles/traffic.js';
import { AIR, BASE, DISTRICTS, EDGES, HELI, HILLS, LAKES, NODES, PARKS, PEAK, PLACES, POOR, PORTS, TRACK, VILLAGES, cityAt, cuts, dirtAt, inside, regionName, roadAt, shore, townAt, OLD, NAV, NAV_PARTS, LAND } from '../src/world/atlas.js';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld, turnBox } from '../src/world/collision.js';
import { Crowd } from '../src/world/crowd.js';
import { groundHeight, lie } from '../src/world/layout.js';
import { WALKS } from '../src/world/net.js';
import '../src/vehicles/dream.js';

const H = 1 / 60, make = (i, j, era = 1) => { const g = buildChunk(i, j, era); let r; do r = g.next(); while (!r.done); return r.value; }, world = () => { const col = new CollisionWorld(), have = new Map(); return { col, have, near(x, z, r = 50) { for (let i = Math.floor((x - r) / 40); i <= Math.floor((x + r) / 40); i++) for (let j = Math.floor((z - r) / 40); j <= Math.floor((z + r) / 40); j++) { const k = `${i},${j}`; if (have.has(k)) continue; const o = make(i, j); have.set(k, o); col.add(k, o.boxes); } } }; };
const middle = (P) => P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]);

test('one country: every road can be reached from the garage, and every part of the map has a road to it', () => {
  const { D } = reach(nearest({ x: 33, z: 54, y: 0 })[0]); assert.ok(D.every(Number.isFinite), 'a road that leads nowhere'); assert.ok(WEB.length > 20000); assert.ok(NODES.length > 2000 && EDGES.length > 3000);
  for (const [n, P, m] of [['airport', AIR, 220], ['airfield', HELI, 160], ['base', BASE, 260], ['Lal Basti', POOR, 90], ...PORTS.map((p) => ['port', p, 160]), ...HILLS.map((p) => ['hills', p, 520]), ...LAKES.map((p) => ['lake', p, 420]), ...PARKS.map((p) => ['park', p, p === LAWN ? 420 : 130])]) { const [x, z] = middle(P), d = nearest({ x, z, y: 0 })[1]; assert.ok(d < m, `${n}: ${d.toFixed(0)} m from a road`); }
  for (const v of VILLAGES) assert.ok(nearest({ x: v.x, z: v.z, y: 0 })[1] < 20, v.name); assert.ok(nearest({ x: PEAK.x, z: PEAK.z, y: 0 })[1] < 60, 'the road goes over the mountain'); assert.ok(lie(PEAK.x, PEAK.z) > 150, 'and it is a mountain'); for (const [n, x, z] of DISTRICTS) if (n !== 'Malabar') assert.ok(shore(x, z) > 0, `${n} is on land`); assert.ok(TRACK.lap.at(-1).s > 1200 && dirtAt(60, -1700).lap);
  for (const [x, z, re] of [[3300, -2480, /airport/], [5050, -1000, /military/], [0, 300, /beach/], [720, -1500, /Morgaon/], [1000, -900, /jungle/], [-190, -3080, /Baagh/], [1700, 700, /sea/], [2900, -2000, /Kharghar/]]) assert.match(regionName(x, z), re);
});
test('nine thousand houses and more, each on dry land and clear of every road', () => {
  assert.ok(PLACES.length > 9000, `${PLACES.length}`); let bad = 0, wet = 0; for (const q of PLACES) { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = (a * q.w) / 2, v = (b * q.d) / 2, x = q.x + u * c + v * s, z = q.z - u * s + v * c; if (roadAt(x, z).gap < 0.15) bad++; if (shore(x, z) < 1) wet++; } } assert.equal(bad, 0, `${bad} corners in a road`); assert.ok(wet < 12, `${wet} corners in the sea`); assert.ok(PLACES.filter((q) => cityAt(q.x, q.z) > 0.5).length > 6500); assert.ok(PLACES.filter((q) => q.zone === 'town').length > 2000);
});
test('no road is too steep, and the big bridges clear the water', () => {
  let worst = 0; for (const e of EDGES) { const K = cuts(e); for (let i = 1; i < K.length; i++) worst = Math.max(worst, Math.abs(K[i].y - K[i - 1].y) / Math.max(1, K[i].s - K[i - 1].s)); } assert.ok(worst < 0.24, `${(worst * 100).toFixed(0)}%`); for (const e of EDGES) for (const k of cuts(e)) if (shore(k.x, k.z) < -9) assert.ok(k.y > 4, `a road ${k.y.toFixed(1)} m high over the sea at ${k.x.toFixed(0)}, ${k.z.toFixed(0)}`);
  const y = groundHeight(1750, 40, 7.2); assert.ok(y > 6.5 && y < 7.6, 'on the bridge'); assert.ok(groundHeight(1750, 40, -1) < -2, 'and under it');
});
for (const [name, a, b, kind, least] of [['over the sea and round the island', [3040, -590], [4800, -560], 'super', 20], ['up the hairpins', [-420, -1960], [-190, -3080], 'super', 14], ['through the villages in a car', [330, -640], [720, -1500], 'car', 14], ['over the long bridge to the heart of Navsagar', [2689, 767], [2302, 3326], 'super', 20], ['from Navsagar to the mainland', [2470, 2180], [3600, 2600], 'car', 14]]) test(`driving ${name}: nothing in the way, all the way`, () => {
  const w = world(), L = route(nearest({ x: a[0], z: a[1], y: 0 })[0], nearest({ x: b[0], z: b[1], y: 0 })[0]), end = L.at(-1).s; w.near(L[0].x, L[0].z); const v = new Vehicle(kind, w.col, L[0].x, L[0].z, L[0].yaw); v.block(false); /* well inside its lane: the first corner is tight */ v.pos.x += Math.cos(v.yaw) * 0.2; v.pos.z -= Math.sin(v.yaw) * 0.2; v.pos.y = L[0].y + 0.1; let t = 0, i = 0, hits = 0, top = 0, low = 0; while (L[i].s < end - 16 && t < 200) { w.near(v.pos.x, v.pos.z); while (i < L.length - 2 && Math.hypot(L[i + 1].x - v.pos.x, L[i + 1].z - v.pos.z) < Math.hypot(L[i].x - v.pos.x, L[i].z - v.pos.z) + 0.01) i++; const q = on(L, L[i].s + 5 + v.v * 0.55), f = on(L, L[i].s + 10 + v.v * 1.5), bend = Math.abs(Math.atan2(Math.sin(f.yaw - v.yaw), Math.cos(f.yaw - v.yaw))), yaw = Math.atan2(q.x - v.pos.x, q.z - v.pos.z), d = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw)), want = Math.max(6, v.spec.top * (1 - bend * 1.1)); v.update(H, { gas: v.v < want ? 1 : v.v > want + 2 ? -1 : 0, steer: Math.max(-1, Math.min(1, -d * 2.6)), hand: false }); t += H; if (v.hit > 2.5) hits++; top = Math.max(top, v.v); if (v.pos.y < groundHeight(v.pos.x, v.pos.z, v.pos.y + 0.4) - 0.8) low++; }
  assert.ok(L[i].s >= end - 17, `stopped at ${v.pos.x.toFixed(0)}, ${v.pos.z.toFixed(0)}`); assert.equal(hits, 0); assert.equal(low, 0, 'under the road'); assert.ok(top > least, `${top.toFixed(0)} m/s`);
});
test('the sea gives everything back: cars to the sand, swimmers to the shore', () => {
  const w = world(); for (const kind of ['car', 'super']) { w.near(60, 300); const v = new Vehicle(kind, w.col, 60, 300, 0); v.block(false); let far = 0; for (let i = 0; i < 60 * 12; i++) { w.near(v.pos.x, v.pos.z, 20); v.update(H, { gas: 1, steer: 0, hand: false }); far = Math.min(far, shore(v.pos.x, v.pos.z)); assert.ok(v.pos.y > -4.2, 'it does not go to the bottom'); } assert.ok(far < -2 && far > -60, `${kind}: ${far.toFixed(0)} m out`); }
  const c = new Controller(w.col); c.setStage('adult'); c.teleport(60, 330, 0, 1); let far = 0; for (let i = 0; i < 60 * 110; i++) { w.near(c.pos.x, c.pos.z, 20); c.update(H, { x: 0, z: 1 }, { sprint: true, walk: false, jump: false }); far = Math.min(far, shore(c.pos.x, c.pos.z)); } assert.equal(c.mode, 'swim'); assert.ok(far < -70 && far > -136, `${far.toFixed(0)}`);
});
test('a wall that stands askew stops you just as a straight one does', () => {
  const rng = makeRng(3, 9); for (let n = 0; n < 60; n++) { const yaw = rng() * 6.28, f = { x: rng() * 50 - 900, y: 0, z: rng() * 50 - 900, yaw }, b = { x0: -2 - rng() * 4, x1: 2 + rng() * 5, z0: -1 - rng() * 3, z1: 1 + rng() * 4, y0: -5, y1: 60 }, A = new CollisionWorld(), B = new CollisionWorld(); A.add('a', [{ ...b }]); B.add('b', [turnBox(b, f)]); const s = Math.sin(yaw), c = Math.cos(yaw), out = (x, z) => ({ x: f.x + x * c + z * s, z: f.z - x * s + z * c });
    for (let k = 0; k < 20; k++) { const x = rng() * 16 - 8, z = rng() * 14 - 7, r = 0.2 + rng() * 0.6, p = { x, z }, q = out(x, z), P = out(x, z); assert.equal(A.query(x - r, x + r, z - r, z + r).length > 0 && A.blocked(x, z, r, 40, 41), B.blocked(q.x, q.z, r, 40, 41)); A.resolve(p, r, 40, 41); B.resolve(P, r, 40, 41); const W = out(p.x, p.z); assert.ok(Math.hypot(W.x - P.x, W.z - P.z) < 1e-6, 'pushed out the same way'); } }
});
test('on curved streets too the traffic keeps left and the walkers keep to the pavement', () => {
  for (const [x, z, cars, folk] of [[2850, -1300, 40, 200], [-300, -420, 20, 100], [900, 60, 1, 0]]) { const C = new Crowd(280), T = new Traffic(58), w = { pos: { x, y: lie(x, z), z }, cam: { x, z: z + 4, fx: 0, fz: -1 }, t: 0, others: [], movers: [] }; let wrong = 0, n = 0, held = 0; for (let i = 0; i < 60 * 40; i++) { w.t += H; T.update(H, { ...w, crowd: C.list }); C.update(H, { ...w, movers: T.list }); if (i % 20) continue; for (const q of T.list) { held = Math.max(held, q.held); if (q.turn || q.v < 3) continue; n++; const r = roadAt(q.pos.x, q.pos.z), left = (q.pos.x - r.x) * Math.cos(q.yaw) - (q.pos.z - r.z) * Math.sin(q.yaw); if (r.gap > 0 || left < 0.5) wrong++; } }
    assert.ok(T.list.length >= cars, `${T.list.length} cars at ${x}, ${z}`); assert.ok(C.list.length >= folk, `${C.list.length} people`); assert.ok(wrong <= n * 0.02, `${wrong} of ${n} on the wrong side`); assert.ok(held < 40, `one stood for ${held.toFixed(0)} s`); const out = C.list.filter((q) => roadAt(q.pos.x, q.pos.z).gap < -0.8 && !WALKS[q.from].over[q.to] && !q.fear); assert.ok(out.length <= C.list.length * 0.06, `${out.length} walking in the road`); }
});
test('the gates of the old town are shut in the early years and open afterwards, on all four sides', () => {
  const G = [[4, 0, 182.5, 35.9], [-5, -1, -182.5, -35.9], [-1, 4, 0, 182.5], [-1, -5, 0, -182.5]]; for (const [i, j, x, z] of G) { const was = new CollisionWorld(), now = new CollisionWorld(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { was.add(`${a},${b}`, make(i + a, j + b, 0).boxes); now.add(`${a},${b}`, make(i + a, j + b, 1).boxes); } const y = lie(x, z); assert.ok(was.blocked(x, z, 0.3, y + 0.6, y + 1.6), `shut at ${x}, ${z}`); for (let k = -9; k <= 9; k += 0.5) { const X = x + (Math.abs(x) > 1 ? k : 0), Z = z + (Math.abs(x) > 1 ? 0 : k), h = groundHeight(X, Z, y + 0.4); assert.ok(!now.blocked(X, Z, 1.1, h + 0.5, h + 1.8), `open at ${X}, ${Z}`); } }
});
test('Thermodrain covers lie in the streets of the town and the city: square, round, and the long gratings', () => {
  const n = { square: 0, s450: 0, rect: 0, grate: 0, r600: 0, round: 0 }, where = { town: 0, old: 0, city: 0, downtown: 0 }; for (const [k, i, j] of [['town', -8, -10], ['town', 7, 3], ['town', -13, 2], ['old', 0, 2], ['old', -3, -3], ['old', 2, -1], ['city', 70, -30], ['city', 72, -33], ['city', 66, -8], ['downtown', 63, 1], ['downtown', 64, -1], ['downtown', 65, 0]]) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (const [kind, x, z] of make(i + a, j + b).covers ?? []) { n[kind]++; where[k]++; if (k === 'town' || k === 'city') assert.ok(roadAt(x, z).gap < 0.1, `${kind} beside the road at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
  assert.ok(Object.values(n).every((v) => v > 0) && n.grate > 20, JSON.stringify(n)); for (const k in where) assert.ok(where[k] > 1, `${k}: ${where[k]}`);
});
test('a game saved before the city moved wakes up in the same place', () => {
  const old = (x, z) => ({ v: VERSION, era: 1, t: 0.5, played: 9, hero: { pos: { x, y: 1, z }, yaw: 0 }, posts: [0, 0, 0, 0, 0], fans: { list: [0, 0, 0] }, works: { money: 1, book: [] }, estate: { haveli: 0 }, story: { told: [] }, descent: { said: [] }, training: {}, passage: {}, house: {}, wheels: { car: { x: 946, y: 0, z: -20 }, bike: { x: 30, y: 0, z: 40 }, street: [[3, 720, 40, 0]] } }), a = check(old(880, 9)); assert.ok(a); assert.equal(a.hero.pos.x, 2640); assert.equal(a.wheels.car.x, 2706); assert.equal(a.wheels.bike.x, 30); assert.equal(a.wheels.street[0][1], 2480); assert.equal(check(a).hero.pos.x, 2640, 'only once'); assert.equal(check(old(400, 44)).hero.pos.x, 174, 'nobody is left in the jungle where the road used to be'); assert.equal(check(old(12, 60)).hero.pos.x, 12);
});
export { SPEC, townAt, inside };

test('the legend: every public building stands on a real plot, beside a road, in the half of the country its name says', async () => {
  const { CIVIC, PLACES, roadAt, inCity } = await import('../src/world/atlas.js'); assert.ok(['police', 'hospital', 'fire', 'waste'].every((k) => CIVIC.some((q) => q.kind === k)));
  for (const q of CIVIC) { const p = PLACES[q.id]; assert.equal(p.civic, q.kind); assert.ok(p.faces.length, q.name); assert.ok(roadAt(q.x, q.z).gap < 45, `${q.name}: ${roadAt(q.x, q.z).gap}`); assert.equal(q.x > 1700, !/Dheradhun/.test(q.name), q.name); void inCity; }
});
test('Navsagar: all of it can be driven to, its houses stand on dry ground, and nobody crosses the great wall', () => {
  const start = NODES.reduce((b, n) => (Math.hypot(n.x - 2640, n.z - 40) < Math.hypot(b.x - 2640, b.z - 40) ? n : b)), seen = new Set([start.id]), go = [start]; while (go.length) for (const m of go.pop().arms) { const o = NODES[m.dir > 0 ? m.e.b : m.e.a]; if (!seen.has(o.id)) { seen.add(o.id); go.push(o); } } const nav = NODES.filter((n) => n.z > OLD); assert.ok(nav.length > 450 && nav.every((n) => seen.has(n.id)), 'every corner');
  const L = PLACES.filter((q) => q.nav); assert.ok(L.length > 2300); assert.ok(L.some((q) => q.floors > 16), 'towers'); for (const [n, x, z] of NAV_PARTS) assert.match(regionName(x, z, 9), /Navsagar|Great Wall|bridge/, n); let low = 1e9; for (let z = 1400; z < 5500; z += 40) { let top = 0; for (let x = NAV.x + 1036 * NAV.k; x < NAV.x + 1195 * NAV.k; x += 12) top = Math.max(top, groundHeight(x, z)); low = Math.min(low, top); } assert.ok(low > 90, `${low.toFixed(0)} m`); assert.match(regionName(2668, 1080, 8), /long bridge to Navsagar/);
});
test('every street of Navsagar and its islands can be used: a road on every island, no gap, no step, nothing standing in the way', () => {
  const E = EDGES.filter((e) => NODES[e.a].z > OLD || NODES[e.b].z > OLD), isles = LAND.slice(3, -1), w = world(); assert.ok(isles.length > 20); for (const [i, P] of isles.entries()) assert.ok(NODES.some((n) => n.arms.length && inside(P, n.x, n.z)), `island ${i}`);
  E.forEach((e, n) => { if (!e.up && n % 5) return; let y = null; for (const c of cuts(e)) { w.near(c.x, c.z); const f = w.col.floor(c.x, c.z, 0.3, (y ?? c.y) + 0.8); assert.ok(y === null || Math.abs(f - y) < 1.05, `a step at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`); y = f; assert.ok(!w.col.blocked(c.x, c.z, 1, f + 0.45, f + 1.4), `blocked at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`); } });
});
