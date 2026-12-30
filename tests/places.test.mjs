// The famous places, and the people whose lives go on in them.
import { SOLIDS, WALLS, pieces } from '../src/world/thana-plan.js';
import { GUARDS } from '../src/world/base-plan.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionWorld } from '../src/world/collision.js';
import { CIVIC, PLACES, roadAt, shore } from '../src/world/atlas.js';
import { buildChunk } from '../src/world/build.js';
import { Citizens, doorsNear, footway } from '../src/world/citizens.js';
import { Crowd } from '../src/world/crowd.js';
import { PROMENADE } from '../src/world/landmarks-build.js';
import { groundHeight } from '../src/world/layout.js';
import { FLOCKS, Pigeons } from '../src/world/places-view.js';
import { KIDS, ROLES, about, dress, hourOf, known, mix, pulse } from '../src/world/roles.js';
import { HOLY, OPEN, SITES, into, out, siteAt } from '../src/world/sites.js';
import { Weather } from '../src/world/weather.js';
import { CALM, Places } from '../src/story/places.js';
import { makeRng } from '../src/core/math.js';

const H = 1 / 60, made = new Map(), make = (x, z) => { const i = Math.floor(x / 40), j = Math.floor(z / 40), k = `${i},${j}`; if (!made.has(k)) { const g = buildChunk(i, j, 1); let r; do r = g.next(); while (!r.done); made.set(k, r.value); } return [k, made.get(k)]; };
const round = (q, r = 60) => { const col = new CollisionWorld(), posts = []; for (let x = q.x - r; x <= q.x + r; x += 20) for (let z = q.z - r; z <= q.z + r; z += 20) { const [k, d] = make(x, z); if (col.seen?.has(k)) continue; (col.seen ??= new Set()).add(k); col.add(k, d.boxes); (d.posts ?? []).forEach((p, i) => posts.push([`${k}:${i}`, p])); } return { col, posts }; };

test('every famous place has a plot of its own: off the road, out of the water, and no house left standing on it', () => {
  for (const q of SITES) { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const p = out(q, (i * q.w) / 8.2, (j * q.d) / 8.2), r = roadAt(p.x, p.z); assert.ok(!r.e || r.gap > 0, `${q.name} in the road`); assert.ok(shore(p.x, p.z) > 5, `${q.name} in the sea`); assert.equal(siteAt(p.x, p.z), q); } for (const h of PLACES) if (!h.gone) { const p = into(q, h.x, h.z); assert.ok(Math.abs(p.x) > q.w / 2 || Math.abs(p.z) > q.d / 2, `a house in ${q.name}`); } }
  for (const k of ['temple', 'mosque', 'church']) assert.equal(SITES.filter((q) => q.kind === k).length, 3, k); assert.equal(HOLY.length, 9); assert.ok(CIVIC.every((q) => q.site || !PLACES[q.id].gone));
});
test('you can walk from the street into every temple, mosque, church, club and bar, and up to the place where you sit', () => {
  const WAY = { temple: [[0, 21.5], [0, 17], [0, 12], [0.9, -0.6]], mosque: [[0, 21], [0, 15.6], [6.1, 11], [6.1, -7], [5, -12], [0, -12.4]], church: [[0, 21], [0, 14], [0, 8], [0, -13]], club: [[0, 16], [0, 9], [0, -3]], bar: [[0, 10], [0, 5], [0, -5.6]], station: [[0, 20], [0, 9], [0, -13], [0, -16.6]], gate: [[0, -28], [0, 8], [0, 22], [14, 26], [14, 40], [14, 60]] };
  for (const q of SITES) { const W = WAY[q.kind]; if (!W) continue; const { col } = round(q); let p = out(q, ...W[0]), y = col.floor(p.x, p.z, 0.2, groundHeight(p.x, p.z, 0, 1) + 1.2); for (let k = 1; k < W.length; k++) { const a = W[k - 1], b = W[k], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15); for (let i = 1; i <= n; i++) { p = out(q, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); const f = Math.max(col.floor(p.x, p.z, 0.2, y + 0.5), groundHeight(p.x, p.z, 0, 1) - 0.02); assert.ok(Math.abs(f - y) < 0.46, `${q.name}: a step of ${(f - y).toFixed(2)} at ${W[k]}`); y = f; assert.ok(!col.blocked(p.x, p.z, 0.3, y + 0.5, y + 1.7), `${q.name}: blocked before ${W[k]} at ${JSON.stringify(into(q, p.x, p.z))}`); } } }
});
test('a day in the street: milk at dawn, school at eight, offices at nine, and at night only those who work at night', () => {
  const share = (h) => { const m = mix(h), o = {}; let was = 0; for (const [r, s] of m.list) { o[r.id] = (s - was) / m.sum; was = s; } return o; }; assert.ok(share(5.5).milkman > 0.15); assert.ok(!share(13).milkman); assert.ok(share(7.8).boy > share(11).boy * 2); assert.ok(share(9).clerk > share(13).clerk); assert.ok(share(23).watchman > 0.2); assert.ok(!share(23.5).lady && !share(23).boy && !share(2).granny);
  assert.ok(pulse(18) > 0.95 && pulse(3) < 0.15); assert.equal(hourOf(0), 6); assert.equal(hourOf(0.5), 12); assert.equal(hourOf(1.5), 0); assert.ok(about(22, 6, 23) && about(22, 6, 3) && !about(22, 6, 12)); assert.ok(Object.keys(ROLES).length >= 40);
  for (const id of ['milkman', 'soldier', 'police', 'policewoman', 'fireman', 'nurse', 'postman', 'sweeper', 'binman']) { const r = ROLES[id]; assert.ok(r.say.length > 1 && r.top, id); const q = dress(r, makeRng(3, 3)); assert.ok(q.top !== null, id); } assert.deepEqual(known(ROLES.tourist, 77), known(ROLES.tourist, 77));
});
test('the clubs and the bars are for grown-ups, and open when they should be', () => {
  const night = ['dancer', 'guest', 'barman', 'bouncer', 'dj', 'sweeper']; for (const q of SITES.filter((s) => OPEN[s.kind])) { const P = (make(q.x, q.z)[1].posts ?? []).filter((p) => siteAt(p.x, p.z, 3) === q); assert.ok(P.length > 9, q.name); for (const p of P) { assert.ok(night.includes(p.role), `${p.role} in ${q.name}`); assert.ok(!known(ROLES[p.role], 5).kind || !KIDS.has(known(ROLES[p.role], 5).kind)); } }
  const L = new Places(), club = SITES.find((s) => s.id === 'club1'), at = (x, z) => ({ ...out(club, x, z), y: 0.3 }), w = (p, hour) => ({ pos: p, hour, wet: 0, on: true }); L.update(H, w(at(0, -4), 23)); assert.equal(L.offer(w(at(0, -4), 23), null, {}).text, 'Dance'); assert.match(L.offer(w(at(8.4, -2), 23), null, {}).text, /drink/); assert.equal(L.offer(w(at(0, -4), 12), null, {}), null); L.drank('drink'); assert.ok(L.tipsy > 60); assert.match(L.offer(w(at(8.4, -2), 23), null, {}).text, /soda/);
});
test('temple, mosque and church give exactly the same: health, breath and ten stronger minutes', () => {
  for (const q of HOLY) { const L = new Places(), S = { temple: [0.9, -0.6], mosque: [0, -12.4], church: [0, -13.4] }[q.kind], p = { ...out(q, ...S), y: 1 }, w = { pos: p, hour: 12, wet: 0, on: true }; L.update(H, w); assert.ok(L.holy, q.name); let sat = null; const o = L.offer(w, null, { sit: (s, k) => { sat = [s, k]; } }); assert.equal(o.text, 'Pray'); o.go(); assert.equal(sat[1], q.kind); L.sat(q.kind); assert.equal(L.calm, CALM); for (let t = 0; t < CALM + 1; t += 1) L.update(1, w); assert.equal(L.calm, 0); assert.ok(L.cues.includes('worth')); const M = new Places(); L.calm = 99; M.load(L.save()); assert.equal(M.calm, 99); }
});
test('people who work somewhere: they stand at it in their hours, go home by the pavements, and come back in the morning', () => {
  const c = CIVIC.find((q) => q.name === 'Mill Road school'), { col, posts } = round(c, 80), C = new Citizens(col), pos = { x: c.x, y: 0.2, z: c.z }, w = (hour) => ({ pos, cam: { x: c.x, z: c.z, fx: 0, fz: 1 }, hour, wet: 0, posts: () => posts, trouble: null, movers: [] }); for (let i = 0; i < 90; i++) C.update(H, w(8)); const kids = C.list.filter((q) => KIDS.has(q.kind)); assert.ok(kids.length >= 3, `${kids.length} children at eight`); for (const q of C.list) { assert.ok(q.post.path || Math.hypot(q.pos.x - q.post.x, q.pos.z - q.post.z) < 0.7); assert.ok(Number.isInteger(q.id) && q.id >= 0, `${q.id}`); }
  let road = 0, n = 0; for (let i = 0; i < 60 * 150; i++) { C.update(H, w(16)); if (i % 20 === 0) for (const q of C.list) if (q.step === 'leave') { n++; if (roadAt(q.pos.x, q.pos.z).gap < -0.5) road++; } } assert.ok(n > 20, 'they walked'); assert.ok(road / n < 0.5, `${road} of ${n} in the road`); assert.equal(C.list.filter((q) => KIDS.has(q.kind)).length, 0, 'nobody left at school at four'); for (let i = 0; i < 60; i++) C.update(H, w(7.5)); assert.ok(C.list.some((q) => q.step === 'come') || C.list.length > 3, 'and in the morning they are back'); assert.ok(doorsNear(pos, 70).length > 3); assert.ok(footway({ x: 2450, z: 30 }, { x: 2600, z: 120 }).length > 4);
});
test('the police are awake at any hour, the soldiers change guard, and everybody at the station is where they should be', () => {
  for (const c of CIVIC.filter((q) => q.kind === 'police')) for (let h = 0.5; h < 24; h++) assert.ok((make(c.x, c.z)[1].posts ?? []).some((p) => /police/.test(p.role) && about(p.hours[0], p.hours[1], h)), `${c.name} at ${h}`); assert.ok(GUARDS.filter((g) => Math.hypot(g.x - 4954, g.z + 1000) < 20 && !g.up).length >= 4, 'somebody at the gate of the base, always');
  for (const q of SITES) { const { col, posts: P } = round(q), C = new Citizens(col); for (const h of [6, 8.5, 12.5, 17.5, 21, 0.5]) { C.clear(); for (let i = 0; i < 100; i++) C.update(H, { pos: { x: q.x, y: 0, z: q.z }, cam: { x: q.x, z: q.z, fx: 0, fz: 1 }, hour: h, wet: 0, posts: () => P, movers: [] }); assert.ok(C.list.length > 0 || (OPEN[q.kind] && !about(...OPEN[q.kind], h)) || ((h < 4 || h > 20) && (HOLY.includes(q) || q.kind === 'hotel')), `nobody at ${q.name} at ${h}`); } for (const [, p] of P) { assert.ok(ROLES[p.role], p.role); if (siteAt(p.x, p.z) !== q || p.seat) continue; const f = Math.max(col.floor(p.x, p.z, 0.15, p.y + 0.5), groundHeight(p.x, p.z, 0, 1)); assert.ok(Math.abs(f - p.y) < 0.3, `${p.role} at ${q.name} stands ${(p.y - f).toFixed(2)} above the floor ${JSON.stringify(into(q, p.x, p.z))}`); } }
});
test('families keep together, and the street empties at night', () => {
  const C = new Crowd(160, 3), w = (hour) => ({ pos: { x: 2610, y: 0.14, z: 52 }, cam: { x: 2610, z: 56, fx: 0, fz: -1 }, t: (clock += H), movers: [], hour, wet: 0 }); let clock = 0; for (let i = 0; i < 60 * 25; i++) C.update(H, w(18)); const F = C.list.filter((q) => q.lead); assert.ok(F.length > 15, `${F.length} walk with somebody`); assert.ok(F.filter((q) => Math.hypot(q.pos.x - q.lead.pos.x, q.pos.z - q.lead.pos.z) < 3).length > F.length * 0.85); const full = C.list.length; assert.ok(full > 150); let home = 0; for (let i = 0; i < 60 * 90; i++) { C.update(H, w(23.5)); if (C.list.some((q) => q.home)) home++; } assert.ok(C.list.length < full * 0.56, `${C.list.length} of ${full} still out`); assert.ok(home > 60, 'through their own front doors'); assert.ok(C.list.filter((q) => ['boy', 'girl'].includes(q.role)).length < 16);
});
test('the promenade follows the water, the pigeons go up when you run at them, and the rain comes and goes', () => {
  assert.ok(PROMENADE.length > 90); for (const p of PROMENADE) assert.ok(shore(p.bx, p.bz) > 4, `${shore(p.bx, p.bz).toFixed(1)} from the water`); assert.ok(PROMENADE.filter((p) => shore(p.bx, p.bz) < 14).length > PROMENADE.length * 0.85); const P = new Pigeons(), f = FLOCKS[0], e = { x: f.x + 20, z: f.z }; for (let i = 0; i < 60; i++) P.update(H, e, []); assert.equal(P.list.length, f.n); assert.ok(P.list.every((b) => b.up <= 0)); for (let i = 0; i < 180; i++) P.update(H, e, [{ x: f.x, z: f.z, r: 5 }]); assert.ok(P.list.filter((b) => b.y > b.g + 3).length > f.n * 0.5); for (let i = 0; i < 60 * 20; i++) P.update(H, e, []); assert.ok(P.list.every((b) => Math.abs(b.y - b.g) < 0.01), 'and settle again');
  const R = new Weather(); let wet = 0, dry = 0; for (let t = 0; t < 3600; t++) { R.update(1); if (R.rain > 0.9) wet++; if (R.rain === 0) dry++; } assert.ok(wet > 100 && dry > 1800, `${wet} wet, ${dry} dry`);
});
test('the police station: every piece of it is a proper box, and no wall stands in a doorway', () => {
  assert.ok(SOLIDS.length > 280); assert.ok(SOLIDS.every((b) => b[0] < b[3] && b[1] < b[4] && b[2] < b[5])); for (const w of WALLS) for (const o of w.ops.filter((q) => q.kind === 'door')) { const z = w.a[0] === w.b[0], c = w.a[z ? 0 : 1]; for (const y of [o.y0 + 0.3, o.y0 + 1.7]) assert.ok(!pieces(w).some((b) => { const [x, q] = z ? [c, o.u] : [o.u, c]; return x > b[0] && x < b[3] && y > b[1] && y < b[4] && q > b[2] && q < b[5]; })); }
});
