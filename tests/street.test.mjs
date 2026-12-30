// Crashes, fists, stars, cells, weapons and wages: what a street does to you, and what it never does to a child.
import { SPORTS } from '../src/vehicles/car-plan.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, Fighter } from '../src/combat/fighter.js';
import { Arsenal, childNear, stray, trace } from '../src/combat/arsenal.js';
import { Brawl } from '../src/combat/brawl.js';
import { existsSync } from 'node:fs';
import { Debt } from '../src/story/debt.js';
import { LINES as VOICES, pause, voiced } from '../src/story/voices.js';
import { makeRng } from '../src/core/math.js';
import { Controller } from '../src/player/controller.js';
import { Gunsmith, OWNER } from '../src/story/gunsmith.js';
import { BAIL, LOCKUPS, Law, TERM } from '../src/story/law.js';
import { Pace } from '../src/story/pace.js';
import { LADDER, earned, missionsFor, reward } from '../src/story/reward.js';
import { SCENES } from '../src/story/scenes.js';
import { Crash, massOf, meet, strike } from '../src/vehicles/crash.js';
import { FLAT, SPEC, Vehicle } from '../src/vehicles/vehicle.js';
import '../src/vehicles/fleet.js';
import { Traffic } from '../src/vehicles/traffic.js';
import { ARMS, SHOPS, shopAt } from '../src/world/arms-plan.js';
import { CollisionWorld } from '../src/world/collision.js';
import { FLEET, HELMETS } from '../src/world/showroom-plan.js';
import { BODY } from '../src/world/roles.js';
import { GEAR, LOOKS } from '../src/world/wardrobe-plan.js';

const H = 1 / 60, X = 2610, Z = 36, near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t ?? ''} ${a} is not ${b}`);
const car = (x, z, v = 0, yaw = 0, kind = 'saloon') => { const q = { kind, spec: SPEC[kind], pos: { x, y: 0.1, z }, yaw, vel: { x: Math.sin(yaw) * v, z: Math.cos(yaw) * v }, whirl: 0 }; return q; };
const person = (kind, x, z, more = {}) => ({ kind, role: 'neighbour', pos: { x, y: 0.1, z }, yaw: 0, v: 0, fear: 0, tone: 1, tall: 1, id: 7, ...more });
const street = (list = []) => { const col = new CollisionWorld(), crash = new Crash(col), traffic = new Traffic(0), crowd = { list }, v = new Vehicle('car', col, X, Z, Math.PI / 2, 'mine'); v.block(false); return { col, crash, traffic, crowd, v, step: (over = {}) => crash.update(H, { ride: v, traffic, parked: [v], crowd, hero: null, wet: 0, pos: v.pos, ...over }) }; };

test('two cars that meet keep the momentum they brought, and lose some of the hurry', () => {
  const a = car(0, 0, 15), b = car(0, 3.9, 0), hit = meet(a, b); assert.ok(hit, 'they touch'); const p0 = massOf(a) * 15, r = strike(a, b, hit); near(massOf(a) * a.vel.z + massOf(b) * b.vel.z, p0, 1, 'momentum'); assert.ok(b.vel.z > 6 && a.vel.z < 9 && r.speed > 14); assert.equal(strike(a, b, meet(a, b) ?? hit), null, 'they part once');
  const light = car(0, 4.4, 0, 0, 'rickshaw'), bus = car(0, 0, 9, 0, 'bus'); light.pos.z = 5.9; const h2 = meet(bus, light); assert.ok(h2); strike(bus, light, h2); assert.ok(light.vel.z > 9 && bus.vel.z > 8, 'a bus hardly notices a rickshaw');
  const c = car(1.1, -3.7, 14), d = car(0, 0, 0); const h3 = meet(c, d); assert.ok(h3); strike(c, d, h3); assert.ok(Math.abs(d.whirl) > 0.2, 'a blow off the middle turns it round');
});
test('grown-ups who are hit hard fall and stay down, softly touched ones get up, and no child is ever hit', () => {
  const w = street([person(BODY.man, X + 4, Z), person(BODY.lad, X + 7, Z + 0.3)]); w.v.vel.x = 14; for (let i = 0; i < 70; i++) { w.v.update(H, { gas: 0, steer: 0, hand: false }); w.step(); } assert.equal(w.crash.falls.length, 2); assert.ok(w.crash.falls.every((f) => f.dead && f.down > 0 && Math.abs(f.pos.y - w.col.floor(f.pos.x, f.pos.z, 0.15, 1)) < 0.2)); assert.equal(w.crowd.list.length, 0);
  const s = street([person(BODY.man, X + 2.9, Z)]); s.v.vel.x = 3; for (let i = 0; i < 60 * 8; i++) { s.v.update(H, { gas: 0, steer: 0 }); s.step(); } assert.ok(s.crash.cues.some((c) => c.type === 'up'), 'he gets up again');
  const rng = makeRng(3, 3); for (let k = 0; k < 40; k++) { const kids = [person(k % 2 ? BODY.boy : BODY.girl, X + 6 + rng() * 14, Z + rng.range(-1.2, 1.2)), person(BODY.boy, X + 12 + rng() * 14, Z + rng.range(-1, 1))], t = street(kids); t.v.vel.x = 8 + rng() * 40; for (let i = 0; i < 150; i++) { t.v.update(H, { gas: 1, steer: 0, push: true }); t.step(); for (const q of kids) for (const [a, r] of t.v.spec.discs) { const d = Math.hypot(q.pos.x - t.v.pos.x - Math.sin(t.v.yaw) * a, q.pos.z - t.v.pos.z - Math.cos(t.v.yaw) * a); assert.ok(d > r + 0.2, `run ${k}: ${d.toFixed(2)} m`); } } assert.equal(t.crash.falls.length, 0); assert.equal(t.crowd.list.length, 2); }
  const c = new Crash(new CollisionWorld()); assert.equal(c.drop(person(BODY.girl, 0, 0), { list: [] }, 5, 0, true), null, 'nor thrown by anything else');
});
test('a super bike does 250 flat out, an ordinary bike and a car 120, and a corner taken too fast is lost', () => {
  const col = new CollisionWorld(), top = (kind) => { const v = new Vehicle(kind, col, 1200, 60, Math.PI / 2, kind); v.block(false); v.pos.y = 0; let m = 0; for (let i = 0; i < 60 * 45; i++) { v.pos.x = 1200; v.pos.z = 60; v.update(H, { gas: 1, steer: 0, push: true }); m = Math.max(m, Math.hypot(v.vel.x, v.vel.z)); } return m * 3.6; };
  assert.ok(top('super') > 225 && top('super') <= 252, `${top('super')}`); for (const k of ['bike', 'car', 'hatch']) assert.ok(top(k) > 104 && top(k) <= 122, `${k} ${top(k)}`); for (const q of SPORTS) assert.ok(q.solo ? top(q.id) > 585 && top(q.id) < 602 : top(q.id) > 350 && top(q.id) < 421, `${q.id} ${top(q.id)}`);
  const lat = (push, wet) => { const v = new Vehicle('car', col, 1200, 60, Math.PI / 2, 'c'); v.block(false); v.vel.x = push ? 31 : 12; let worst = 0; for (let i = 0; i < 50; i++) { v.update(H, { gas: 0.5, steer: 1, push, wet }); worst = Math.max(worst, v.over); } return worst; }; assert.ok(lat(true, 0) > 0.25 && lat(false, 0) < 0.05, `${lat(true, 0)} ${lat(false, 0)}`); assert.ok(lat(true, 1) > lat(true, 0) * 0.99, 'and worse in the rain');
});
test('stealing is one star, and one star is gone in a minute; being caught is a cell, half a minute, or bail of Rs 50', () => {
  const L = new Law(), w = { pos: { x: 2610, y: 0, z: 40 }, v: 5, riding: false, officers: [], seen: false, resist: false, beaten: false, off: false }; L.crime('theft'); assert.equal(L.stars, 1); for (let i = 0; i < 59 * 60; i++) L.update(H, { ...w, seen: true }); assert.equal(L.stars, 1); for (let i = 0; i < 70; i++) L.update(H, { ...w, seen: true }); assert.equal(L.stars, 0, 'even when they are looking');
  for (const c of ['brawl', 'down', 'kill', 'ram']) L.crime(c); assert.equal(L.stars, 0, 'the police do not come because he hit somebody, with a fist or a car'); assert.equal(L.killed, 1); L.crime('rob'); assert.equal(L.stars, 2); L.stars = 3; for (let i = 0; i < 90 * 60; i++) L.update(H, { ...w, seen: true }); assert.equal(L.stars, 3, 'worse things are not forgotten while they can see you'); for (let i = 0; i < 61 * 60; i++) L.update(H, w); assert.equal(L.stars, 2);
  for (let i = 0; i < 180 && !L.jail; i++) L.update(H, { ...w, v: 0, officers: [{ x: 2611, z: 40 }] }); assert.ok(L.jail); assert.ok(TERM.slice(1).every((s) => s === 30) && BAIL.slice(1).every((b) => b === 50)); let t = 0; const works = { money: 0, pay(n) { if (this.money < n) return false; this.money -= n; return true; } }; L.offer({ works }).go(); assert.ok(L.jail, 'no money, no bail'); while (L.jail && t < 400) { L.update(H, w); t += H; } assert.ok(t >= 29 && t < 32, `${t}`); assert.ok(L.cues.some((c) => c[0] === 'free'));
  L.crime('theft'); L.arrest(w.pos); works.money = 500; L.offer({ works }).go(); assert.equal(L.jail, null); assert.equal(works.money, 500 - BAIL[1]); assert.equal(LOCKUPS.length, 3); const M = new Law(); M.crime('officer'); M.arrest(w.pos); assert.ok(Law.good(JSON.parse(JSON.stringify(M.save())))); const N = new Law(); N.load(M.save()); assert.equal(N.jail.i, M.jail.i);
  const F = new Law(); F.crime('theft'); for (let i = 0; i < 400; i++) F.update(H, { ...w, v: 0, resist: true, officers: [{ x: 2610.5, z: 40 }] }); assert.equal(F.jail, null, 'nobody is held while he is hitting back');
});
test('any grown-up can be fought and beaten, and goes back to his day; children and people at prayer cannot', () => {
  const col = new CollisionWorld(), arena = new Arena(col), c = new Controller(col); c.setStage('adult'); c.teleport(X, Z, 0, 1); const V = arena.add(new Fighter(c, { side: 'us', name: 'Viraj' })), B = new Brawl(col, arena, 4), crowd = { list: [person(BODY.man, X, Z + 1.1)], spot: () => ({ from: 0, to: 0 }) }, q = crowd.list[0], w = { hero: V, riding: null, trail: { end: 0, list: [] }, cam: { x: X, z: Z - 4, fx: 0, fz: 1 }, crowd, pos: c.pos, stars: 0, calm: false };
  for (const no of [person(BODY.boy, X, Z), person(BODY.girl, X, Z), person(BODY.elder, X, Z, { role: 'priest' })]) { assert.equal(B.can(no), false); assert.equal(B.provoke(no, crowd, V), null); } const f = B.provoke(q, crowd, V); assert.ok(f); assert.equal(crowd.list.length, 0); let swung = 0; for (let i = 0; i < 60 * 40 && f.state !== 'out'; i++) { B.update(H, w); V.update(H, { x: 0, z: 0 }, {}, { light: i % 24 === 0, target: f, watch: V.angle(f) }); for (const e of arena.take()) { B.crew.react([e]); if (e.type === 'swing' && e.by === f) swung++; } arena.spread(H); V.hp = 100; } assert.equal(f.state, 'out', 'he can be beaten');
  for (let i = 0; i < 60 * 20 && !crowd.list.length; i++) { B.update(H, w); V.update(H, { x: 0, z: 0 }, {}, {}); arena.take(); } assert.ok(crowd.list.includes(q) && q.fear > 0, 'and walks off, quickly'); assert.equal(B.men.length, 0);
});
test('twenty weapons, five of them to swing; every one can be bought, loaded and let off', () => {
  assert.equal(ARMS.length, 20); assert.equal(ARMS.filter((a) => a.type === 'melee').length, 5); assert.equal(new Set(ARMS.map((a) => a.name)).size, 20); const A = new Arsenal(), works = { money: 1e6, pay(n) { this.money -= n; return true; } };
  for (const a of ARMS) { assert.ok(A.buy(a.id, works)); assert.equal(A.held, a.id); if (a.type === 'melee') { assert.equal(A.pull(true, true), false); continue; } A.update(1); const n = A.ammo.mag; assert.ok(A.pull(true, true), a.name); assert.equal(A.ammo.mag, n - 1); assert.equal(A.pull(true, true), false, 'not twice at once'); for (let i = 0; i < 4000 && A.ammo.mag !== a.mag; i++) { A.update(H); if (A.ammo.mag && a.auto) A.pull(false, true); else A.reload(); if (A.ammo.box < a.box) break; } } assert.ok(Arsenal.good(JSON.parse(JSON.stringify(A.save())))); const B = new Arsenal(); B.load(A.save()); assert.equal(B.own.size, 20); let k = 0; assert.equal(A.bag.length, 10, 'ten with him, the rest at home'); do { A.next(); k++; } while (A.held !== A.bag.at(-1) && k < 40); assert.ok(k <= 11, 'round once, with empty hands in between');
});
test('a shot finds walls, cars and grown-ups, and is never let off near a child', () => {
  const col = new CollisionWorld(), o = { x: X, y: 1.5, z: Z }, d = { x: 1, y: 0, z: 0 }, man = person(BODY.man, X + 10, Z), kid = person(BODY.boy, X + 6, Z), W = { col, people: [kid, man], fighters: [], cars: [], max: 60 }; assert.equal(trace(o, d, W).q, man, 'it goes by the child'); assert.equal(childNear(o, d, 10, [kid, man]), kid); assert.equal(childNear(o, d, 10, [{ ...kid, pos: { x: X + 6, y: 0.1, z: Z + 4 } }, man]), null); assert.equal(childNear(o, d, 4, [kid]), null, 'not when it stops well before him');
  col.add('wall', [{ x0: X + 5, x1: X + 5.4, y0: -1, y1: 5, z0: Z - 4, z1: Z + 4 }]); assert.equal(trace(o, d, W).kind, 'wall'); col.remove('wall'); assert.equal(trace({ ...o, y: 0.9 }, d, { ...W, cars: [car(X + 7, Z, 0, 0)] }).kind, 'car'); const r = makeRng(1, 1); for (let i = 0; i < 200; i++) { const s = stray(d, 0.05, r); near(Math.hypot(s.x, s.y, s.z), 1, 1e-9); assert.ok(Math.acos(s.x) < 0.052); }
});
test('four weapon shops, each with an owner who shoots whoever robs him, and nobody else', () => {
  assert.equal(SHOPS.length, 4); for (const s of SHOPS) { assert.equal(shopAt({ ...s.counter, y: 0.2 }), s); assert.equal(shopAt({ ...s.street, y: 0.2 }), null); assert.match(s.name, /^Gabbar Weapons Shop/); } const G = new Gunsmith(), s = SHOPS[0], w = { pos: { ...s.counter, y: 0.2 }, threat: false, out: false, riding: false, busy: true }; for (let i = 0; i < 600; i++) G.update(H, w); assert.ok(!G.cues.some((c) => c[0] === 'shoot'), 'a customer is a customer');
  for (let i = 0; i < 60 * 3; i++) G.update(H, { ...w, threat: true }); assert.ok(G.cues.some((c) => c[0] === 'warn') && G.cues.some((c) => c[0] === 'robbery') && G.cues.some((c) => c[0] === 'shoot')); const o = G.near(w.pos); for (let i = 0; i < 10; i++) G.hurt(o, 20); assert.equal(o.state, 'down'); assert.ok(G.offer(w.pos)); G.offer(w.pos).go(); assert.equal(G.offer(w.pos), null); for (let i = 0; i < 60 * (OWNER.sleep + 5); i++) G.update(H, { ...w, pos: { x: s.owner.x + 45, y: 0.2, z: s.owner.z } }); assert.equal(o.state, 'calm', 'and is back behind it in a few minutes');
  const T = new Gunsmith(), out = { ...w, busy: false, pos: { ...s.street, y: 0.2 } }; let q = null; for (let i = 0; i < 60 * 240 && !T.cues.some((c) => c[0] === 'stops'); i++) { T.update(H, out); const c = T.cues.find((c) => c[0] === 'thief'); if (c && !q) { q = person(BODY.lad, s.counter.x, s.counter.z); c[1].thief = { q, t: 0 }; } } assert.ok(T.cues.some((c) => c[0] === 'stops' && c[2] === q), 'somebody else tries it, and is stopped');
});
test('every mission pays more than the last, and everything that is for sale is within reach of them', () => {
  for (let i = 1; i < LADDER.length; i++) assert.ok(LADDER[i] > LADDER[i - 1]); assert.equal(reward(1), 200); const P = new Pace('on'); P.update(H, 0); P.cues.length = 0; let sum = 0; for (let n = 1; n <= 19; n++) { P.update(H, n); const c = P.cues.splice(0).filter((q) => q[0] === 'paid'); assert.equal(c.length, 1); assert.deepEqual(c[0], ['paid', n, reward(n)]); sum += c[0][2]; } assert.equal(sum, earned(19)); const J = new Pace('on'); J.update(H, 7); assert.equal(J.cues.length, 0, 'an old game is not paid twice');
  const prices = [...FLEET.filter((q) => q.price).map((q) => [q.name, q.price]), ...HELMETS.map((q) => [q.name, q.price]), ...ARMS.map((q) => [q.name, q.price]), ...[...LOOKS, ...GEAR].map((q) => [q.name, q.price])]; for (const [n, p] of prices) assert.ok(missionsFor(p) <= 15, `${n}: ${missionsFor(p)} missions`); assert.ok(missionsFor(HELMETS[0].price) === 1 && missionsFor(16000) > 11);
});
test('how he met Ira: one scene on the steps of the well, and both of them stand on the ground', () => {
  const S = SCENES.met; let last = -1; for (const l of S.say) { assert.ok(l[0] > last && l[0] < S.len); last = l[0]; } for (let t = 0; t <= S.len; t += 0.25) { const q = S.at(t, { x: 0.5, y: 0, z: 28, yaw: 0 }); for (const n of ['hero', 'tara']) for (const k of ['x', 'z', 'yaw']) assert.ok(Number.isFinite(q.actors[n][k])); assert.ok(q.cam.every(Number.isFinite)); assert.ok(t < 2 || Math.hypot(q.actors.hero.x - q.actors.tara.x, q.actors.hero.z - q.actors.tara.z) > 0.9); }
});
test('every recorded line has its file, lasts as long as a line would, and holds back the next one', () => {
  assert.ok(VOICES.length >= 186); assert.equal(new Set(VOICES.map((q) => q[0])).size, VOICES.length); for (const [f, sec, text] of VOICES) { assert.ok(existsSync(new URL(`../public/voice/${f}.mp3`, import.meta.url)), f); const pace = text.length / sec; assert.ok(sec > 0.25 && sec < 20 && pace < 34 && (pace > 4 || text.length < 14), `${f}: ${sec} s for “${text}”`); assert.ok(pause(text) > sec); }
  assert.equal(voiced('Nobody has recorded this.'), null); assert.match(voiced(SCENES.met.say.find((l) => l[2] === 'Ira')[3], 'Ira').file, /^tara_/); const D = new Debt({ posts: [] }, { f: {} }, {}), long = VOICES.reduce((a, b) => (b[1] > a[1] ? b : a)); D.tell(['Rahim', long[2]], ['Ira', 'x']); assert.ok(D.queue[1].t > long[1]);
});
test('the four formula cars: a pull like nothing else, brakes to match, and at full speed they still go where they are pointed', () => {
  const col = new CollisionWorld(), at = (k, v) => { const c = new Vehicle(k, col, 1200, 60, Math.PI / 2, k); c.block(false); c.vel.x = v; return c; }, hold = (c, d) => { c.pos.x = 1200; c.pos.z = 60; c.pos.y = 0; c.pitch = 0; c.update(H, d); }; const F = SPORTS.filter((q) => q.solo); assert.equal(F.length, 4); assert.equal(new Set(F.map((q) => q.coat)).size, 4);
  for (const q of F) { let c = at(q.id, 0), t = 0; while (c.v < 100 / 3.6 && t < 9) { hold(c, { gas: 1, steer: 0, push: true }); t += H; } assert.ok(t < 1.6, `${q.id}: a hundred in ${t.toFixed(2)} s`); while (c.v < 300 / 3.6 && t < 20) { hold(c, { gas: 1, steer: 0, push: true }); t += H; } assert.ok(t < 5, `three hundred in ${t.toFixed(2)} s`);
    c = at(q.id, 300 / 3.6); let d = 0; while (c.v > 1 && d < 400) { hold(c, { gas: -1, steer: 0 }); d += c.v * H; } assert.ok(d < 95, `${q.id} stops from 300 in ${d.toFixed(0)} m`);
    c = at(q.id, 560 / 3.6); const y0 = c.yaw; let slip = 0; for (let i = 0; i < 60; i++) { const yaw = c.yaw; hold(c, { gas: 1, steer: 0.5, push: true }); void yaw; slip = Math.max(slip, c.over); } assert.ok(slip < 0.02 && Math.abs(c.whirl) < 0.02, `${q.id} slides at 560`); assert.ok(Math.abs(c.yaw - y0) > 0.1, `${q.id} turns ${Math.abs(c.yaw - y0).toFixed(2)}`); }
});
