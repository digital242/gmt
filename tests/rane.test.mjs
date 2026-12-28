// Bhairav: how he fights, how it can be lost and won, and what the story does round it. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Crew } from '../src/combat/crew.js';
import { Arena, Fighter, MOVES } from '../src/combat/fighter.js';
import { Feud, LIFE, PARTS, Bhairav } from '../src/combat/rane.js';
import { makeRng } from '../src/core/math.js';
import { Companion } from '../src/player/companion.js';
import { Controller } from '../src/player/controller.js';
import { Trail } from '../src/player/trail.js';
import { BROKEN, PRICE, TAKEN, WELLSIDE } from '../src/story/scenes.js';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { groundHeight } from '../src/world/layout.js';

const col = new CollisionWorld(), make = (i, j) => { const g = buildChunk(i, j, 1); let r; do r = g.next(); while (!r.done); return r.value; }; for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) col.add(`${i},${j}`, make(i, j).boxes);
const H = 1 / 60, still = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false };
/** The fight as the game stages it: he, his four men, and nobody else about. */
function duel(seed = 1) {
  const arena = new Arena(col), crew = new Crew(col, arena, seed), c = new Controller(col); c.setStage('adult'); c.teleport(0.5, 27.4, Math.PI); const hero = arena.add(new Fighter(c, { side: 'us', name: 'Viraj', heal: 10 })), mate = new Companion(col, arena), trail = new Trail(), rane = new Bhairav(col, arena, crew), feud = new Feud(rane, crew), w = { arena, crew, hero, mate, trail, rane, feud, rng: makeRng(seed, 9), t: 0, downs: 0, log: [] };
  crew.era(true); crew.hold = true; const at = ([x, z]) => [x, z - 27]; for (const [kind, p] of [['strongman', WELLSIDE.hold[0]], ['collector', WELLSIDE.hold[1]], ['lathi', WELLSIDE.flank[0]], ['rodman', WELLSIDE.flank[1]]]) crew.call({ x: 0, z: 27 }, [[kind, ...at(p), ...at(p), 0]], 'stand'); rane.enter(1, LIFE, { x: 0.2, z: 21.8, yaw: 0 }); feud.begin();
  w.step = (p = {}) => { w.t += H; if (hero.state === 'out') { w.dead = (w.dead ?? 0) + H; if (w.dead > 5.5) hero.revive(hero.max * 0.75); } else w.dead = 0; hero.update(H, p.wish ?? still, { ...NO, ...p }, p); const h = c; const q = { hero, mate: mate.here ? mate.f : null, trail, crew, riding: null, cam: { x: h.pos.x - Math.sin(h.yaw) * 4, z: h.pos.z - Math.cos(h.yaw) * 4, fx: Math.sin(h.yaw), fz: Math.cos(h.yaw) } }; trail.record(c, H); crew.update(H, q); mate.update(H, q); arena.spread(H); const e = arena.take(); crew.react(e); for (const x of e) if (x.type === 'out' && x.on === hero) w.downs++; w.log.push(...e); w.words = rane.words.splice(0); w.cues = rane.cues.splice(0); if (rane.part === 3 && !mate.here) { mate.join({ ...WELLSIDE.tara, yaw: 0 }, trail); for (const m of crew.extra) if (!m.boss && !m.out && m.home.x < 0) { m.f.hp = 0; m.out = m.f.gone = true; m.f.revive(1); } } };
  return w;
}
/** Somebody who sees a blow coming with a certain luck, and hits back when there is time. */
function play(w, skill, max = 400) {
  const seen = new Map(), V = w.hero; while (w.feud.stage === 'fight' && !w.rane.over && w.t < max) {
    const near = w.crew.men.filter((m) => m.mind === 'fight' && !m.out).map((m) => m.f).sort((a, b) => a.far(V) - b.far(V)), T = near[0] ?? w.rane.f, th = near.find((f) => f.state === 'attack' && !f.landed && f.target === V && f.far(V) < 3.4), a = V.angle(T), o = { watch: a, target: T }, go = (k, q = a) => { o.wish = { x: Math.sin(q) * k, z: Math.cos(q) * k }; };
    for (const f of near) if (f.state !== 'attack') seen.delete(f);
    if (th) { if (!seen.has(th)) seen.set(th, w.rng() < skill); const left = th.move.hit - th.t; if (seen.get(th)) { if (th.move.crush) { if (left < 0.22 && left > 0.1) { o.dodge = true; go(1, V.angle(th) + Math.PI / 2); } } else if (left < 0.35) { o.guard = true; o.watch = V.angle(th); } } }
    else if (V.free) { if (w.rane.reading) { const b = V.angle(w.rane.f); o.watch = b; o.target = w.rane.f; if (V.far(w.rane.f) > 1.7) { go(1, b); o.sprint = V.far(w.rane.f) > 3; } else o.light = true; } else if (T.far(V) > 1.7) go(1); else if (!V.spent && V.wind > 25 && w.rng() < 0.12) o[w.rng() < 0.3 ? 'heavy' : 'light'] = true; }
    w.step(o);
  }
  return w;
}

test('the fight can be won by a careful hand and by a clumsy one, and a fall never ends it', () => {
  for (const [skill, seed] of [[0.8, 3], [0.55, 6], [0.3, 1]]) { const w = play(duel(seed), skill); assert.ok(w.rane.over, `skill ${skill}: part ${w.rane.part} after ${Math.round(w.t)} s`); assert.ok(w.t > 30 && w.t < 240, `${w.t} s`); assert.ok(w.downs <= 7, `${w.downs} falls`); assert.equal(w.rane.f.hp, 1); assert.ok(w.hero.pos.y > -12); }
});
test('three parts: each third taken puts him down once, and no blow, however heavy, skips one', () => {
  const w = duel(2), f = w.rane.f, big = { dmg: 900, crush: true }; w.hero.ctrl.teleport(20, 40, 0); const men = (x) => w.crew.extra.filter((m) => !m.boss && Math.sign(m.home.x) === x); assert.ok(men(1).every((m) => m.mind === 'stand')); assert.ok(men(-1).every((m) => m.f.gone), 'nobody hits the men who hold her');
  f.hurt(w.hero, big); assert.equal(f.hp, PARTS[0]); assert.equal(f.hurt(w.hero, big), null, 'not while he is down'); for (let i = 0; i < 200; i++) w.step(); assert.equal(w.rane.part, 2); assert.ok(men(1).every((m) => m.mind !== 'stand')); assert.ok(men(-1).every((m) => m.mind === 'stand')); assert.equal(f.weapon, 'cane');
  while (!f.free) w.step(); f.hurt(w.hero, big); assert.equal(f.hp, PARTS[1]); for (let i = 0; i < 200; i++) w.step(); assert.equal(w.rane.part, 3); assert.equal(f.weapon, 'blade'); while (!f.free) w.step(); f.hurt(w.hero, big); for (let i = 0; i < 200; i++) w.step(); assert.ok(w.rane.over); assert.equal(f.hp, 1); assert.notEqual(f.state, 'out');
});
test('he covers, steps away after three blows, and heavy ones go through', () => {
  const w = duel(4), f = w.rane.f, V = w.hero; w.rane.next = 99; let n = 0; for (let i = 0; i < 1800 && !w.log.some((e) => e.type === 'dodge' && e.by === f); i++) { w.rane.next = 99; w.step(V.free && V.far(f) > 1.4 ? { wish: { x: Math.sin(V.angle(f)), z: Math.cos(V.angle(f)) }, watch: V.angle(f), target: f } : { light: V.free, target: f, watch: V.angle(f) }); n++; } assert.ok(w.log.some((e) => e.type === 'dodge' && e.by === f), `never stepped away in ${n} steps`);
  assert.ok(w.log.filter((e) => e.on === f && ['hit', 'break', 'knock'].includes(e.type)).length >= 2); f.reset(); f.guarding = true; f.guardT = 1; f.ctrl.yaw = f.angle(V); assert.equal(f.hurt(V, MOVES.jab), 'block'); f.reset(); f.guarding = true; f.guardT = 1; assert.ok(['break', 'knock'].includes(f.hurt(V, MOVES.haymaker)));
});
test('the book: he reads your breath away from across the square, and a blow shuts it', () => {
  const w = duel(5), f = w.rane.f, V = w.hero; f.hp = PARTS[0] + 1; f.hurt(V, { dmg: 5 }); for (const m of w.crew.extra) if (!m.boss) m.out = m.away = true; const run = (s, p) => { for (let i = 0; i < s / H; i++) w.step(p?.()); }; run(3); w.rane.read = 0; w.rane.next = 9; w.rane.chain = []; V.ctrl.teleport(0, 30, 0); for (let i = 0; i < 600 && !w.rane.reading; i++) { w.rane.next = 9; w.rane.read = 0; w.step(); } assert.ok(w.rane.reading); assert.ok(w.crew.words !== undefined); const was = V.wind; run(1.5); assert.ok(V.wind < was - 30, `${was} to ${V.wind}`);
  V.ctrl.teleport(f.pos.x, f.pos.z + 1.2, Math.PI); V.wind = 60; V.spent = false; const r = f.hurt(V, MOVES.jab); w.arena.events.push({ type: r, by: V, on: f, move: MOVES.jab }); w.step(); assert.ok(w.cues.includes('shut')); assert.ok(!w.rane.reading); assert.ok(f.state === 'stagger' && f.open, 'open for a moment');
});
test('fallen, on a roof, in the well or far away: he waits, and does not follow', () => {
  const at = (set, s = 6) => { const w = duel(7); for (let i = 0; i < 120; i++) w.step(); for (let i = 0; i < s / H; i++) { set(w); w.step(); } return w; }, p = (w) => w.rane.pos; const a = at((w) => { w.hero.hp = 0; w.hero.state = 'out'; w.hero.span = Infinity; w.dead = 0; }); assert.equal(a.log.filter((e) => e.type === 'swing' && e.by === a.rane.f && a.t - 3 > 9).length, 0); assert.ok(a.hero.far(a.rane.f) > 1.4);
  const b = at((w) => { w.hero.pos.x = 0; w.hero.pos.z = 80; w.hero.pos.y = 0; }); assert.ok(Math.hypot(p(b).x, p(b).z - 21.8) < 2); const c = at((w) => { w.hero.pos.y = 6; }); assert.ok(Math.hypot(p(c).x - 1.6, p(c).z - 23.4) < 2.5, JSON.stringify(p(c))); assert.ok(p(c).z > 18.6);
});
test('the feud: five ledgers, a quiet minute, the horn, the well; and Rahim afterwards', () => {
  const w = duel(8); w.crew.dismiss(); const F = new Feud(w.rane, w.crew), h = w.hero, q = { hero: h, who: 'veer', torn: 4, hired: true, with: true, riding: null, fighting: false, busy: false }, run = (s, o = {}) => { const c = []; for (let i = 0; i < s / H; i++) { F.update(H, Object.assign(q, o)); c.push(...F.cues.splice(0)); } return c; }; h.reset(); h.ctrl.teleport(0.5, 45, 0);
  run(20); assert.equal(F.stage, 'quiet'); run(20, { torn: 5, busy: true }); assert.equal(F.stage, 'quiet'); run(20, { busy: false, who: 'tara' }); assert.equal(F.stage, 'quiet'); run(9.2, { who: 'veer' }); assert.equal(F.stage, 'leaves'); assert.equal(F.words.length, 2); assert.deepEqual(run(8), ['leave']); assert.ok(F.missing); run(20); assert.equal(F.stage, 'gone', 'not while she is still in sight'); const c = run(1, { with: false }); assert.deepEqual(c, ['car', 'call']); assert.equal(F.stage, 'waits'); assert.ok(F.goal({}).at.z === 27); assert.ok(run(26).includes('call'));
  h.ctrl.teleport(0.5, 33, 0); assert.ok(run(0.1).includes('scene')); assert.equal(F.stage, 'scene'); assert.ok(F.busy); F.begin(); assert.match(F.goal({}).head, /Bhairav/); F.won(); F.ended(); assert.deepEqual(F.goal({ iqbal: { x: 1, z: 2 } }).at, { x: 1, z: 2 }); F.words = []; F.ask(); assert.equal(F.stage, 'done'); assert.ok(F.words.some(([, t]) => /father/.test(t))); assert.equal(F.goal({}), null); const s = JSON.parse(JSON.stringify(F.save())), G = new Feud(w.rane, w.crew); G.load(s); assert.equal(G.stage, 'done'); G.load({ ...s, stage: 'waits' }); assert.equal(G.stage, 'gone'); G.load(undefined); assert.equal(G.stage, 'quiet');
});
for (const [S, from] of [[PRICE, { x: 34.7, z: 38.0, yaw: 0 }], [TAKEN, { x: 1, z: 34, yaw: Math.PI }], [BROKEN, { x: 1, z: 28, yaw: Math.PI, r: { x: -1, z: 26 }, m: { x: -3, z: 24, yaw: 1 } }]]) test(`the scene “${S.name}”: one move of the camera, nobody jumps, everybody stands on the street`, () => {
  let was = null, eye = null; for (let t = 0; t <= S.len + 1e-6; t += 1 / 30) { const q = S.at(t, from), c = q.cam; assert.ok(c.every(Number.isFinite)); if (eye) assert.ok(Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) < 0.24, `camera at ${t.toFixed(1)}`); eye = c; assert.ok(c[1] > groundHeight(c[0], c[2]) + 0.4, `lens in the ground at ${t.toFixed(1)}`); assert.ok(!col.blocked(c[0], c[2], 0.12, c[1] - 0.1, c[1] + 0.1), `lens in a wall at ${t.toFixed(1)}: ${c.slice(0, 3)}`); assert.ok(Math.hypot(c[0] - c[3], c[2] - c[5]) > 0.5);
    for (const [n, a] of Object.entries(q.actors)) { assert.ok([a.x, a.z, a.yaw, a.speed ?? 0].every(Number.isFinite), `${n} at ${t}`); if (was) assert.ok(Math.hypot(a.x - was[n].x, a.z - was[n].z) < 0.2, `${n} jumps at ${t.toFixed(1)}`); if (n !== 'rane' || !a.walk) assert.ok(!col.blocked(a.x, a.z, 0.2, 0.7, 1.4), `${n} inside something at ${t.toFixed(1)}`); if (t > 2.2) assert.ok(Math.hypot(a.x - c[0], a.z - c[2]) > 0.55, `${n} in the lens at ${t.toFixed(1)}`); } was = q.actors; }
  let last = -9; for (const [t, how, , text] of S.say) { assert.ok(t >= last && t < S.len); if (how === 'say') last = t; assert.ok(how === 'cue' || text); }
});
