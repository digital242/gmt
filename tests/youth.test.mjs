// Nine years old, and fifteen: played through without a screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Arena, Fighter } from '../src/combat/fighter.js';
import { Controller } from '../src/player/controller.js';
import { RAISED } from '../src/story/childhood.js';
import { Mending } from '../src/story/works.js';
import { BIKE, PAUSE, SPOT, Youth } from '../src/story/youth.js';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { groundHeight } from '../src/world/layout.js';

const col = new CollisionWorld(), make = (i, j) => { const g = buildChunk(i, j, 0); let r; do r = g.next(); while (!r.done); return r.value; }; for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) col.add(`${i},${j}`, make(i, j).boxes);
const H = 1 / 60, still = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false };
function life(age) {
  const arena = new Arena(col), c = new Controller(col), y = new Youth(col, arena), P = PAUSE[age]; c.setStage(age); c.teleport(P.x, P.z, P.yaw); const hero = arena.add(new Fighter(c, { side: 'us', name: 'Hedzi' })), w = { y, c, hero, arena, words: [], lines: [], cues: [], log: [] }; y.begin(age);
  w.go = (s, p = () => ({})) => { for (let i = 0; i < s / H; i++) { const o = p(i) ?? {}; if (o.stop) return i * H; if (age === 'boy') c.update(H, o.wish ?? still, { ...NO, ...o }); else hero.update(H, o.wish ?? still, { ...NO, ...o }, o); y.update(H, { hero }); if (age === 'teen') { arena.spread(H); const e = arena.take(); w.log.push(...e); y.react(e); } w.words.push(...y.words.splice(0)); w.lines.push(...y.lines.splice(0)); w.cues.push(...y.cues.splice(0)); } return s; };
  w.to = (q, o = {}) => { const dx = q.x - c.pos.x, dz = q.z - c.pos.z, d = Math.hypot(dx, dz) || 1; return { wish: { x: dx / d, z: dz / d }, ...o }; }; w.offer = (act = {}) => y.offer({ hero }, act); return w;
}
test('he is lent to you at nine and at fifteen, in the middle of the scene, where he is standing', () => {
  for (const [age, who] of [['boy', 'veer_boy'], ['teen', 'veer_teen']]) { const P = PAUSE[age], q = RAISED.at(P.t, { x: 0, z: 17, yaw: 0 }); assert.equal(q.child?.who, who); assert.ok(Math.hypot(q.child.x - P.x, q.child.z - P.z) < 2.6); assert.ok(!col.blocked(P.x, P.z, 0.3, groundHeight(P.x, P.z) + 0.5, groundHeight(P.x, P.z) + 1.3)); } assert.ok(PAUSE.boy.t < RAISED.nights.teen && PAUSE.teen.t > RAISED.nights.teen && PAUSE.teen.t < RAISED.nights.grown);
});
test('the bicycle: one fault, one bolt, and Iqbal lets him out', () => {
  const w = life('boy'); w.c.teleport(SPOT.bike.x, SPOT.bike.z, 0); w.go(0.2); let heard = 0; assert.match(w.offer({ listen: () => heard++ }).text, /bicycle/); w.offer({ listen: () => heard++ }).go(); assert.equal(heard, 1); const m = new Mending(2, false, 1); m.names = BIKE; m.at = 0; assert.equal(m.choose(), false); assert.match(m.word, /bell/); m.at = 2; assert.ok(m.choose()); let r = m.update(H, false); while (!r && m.t < 9) r = m.update(H, m.pull < 0.77); assert.equal(r, 'done'); assert.ok(m.quality > 0.5); w.y.mended(); assert.equal(w.y.beat, 'gate'); w.go(4); assert.ok(w.words.some(([n]) => n === 'Iqbal')); assert.ok(w.y.goal().at);
});
/** Two boys call him names; one pushes them into the dust and holds out a hand. */
function meetHim(w) { const y = w.y; w.go(1); assert.equal(y.beat, 'tease'); assert.equal(y.mob.filter((q) => q.here).length, 2); const t = w.go(45, () => (y.beat === 'hand' && y.t > 1.3 ? { stop: true } : {})); assert.ok(t < 44, `nobody came: ${y.beat}`); assert.equal(w.cues.filter((c) => c[0] === 'shove').length, 2); assert.ok(y.mob.every((q) => q.gone || !q.here), 'they have run'); assert.ok(y.pal.here); const p = y.pal.pos; if (Math.hypot(p.x - w.c.pos.x, p.z - w.c.pos.z) > 2) w.go(3, () => w.to(p)); assert.match(w.offer().text, /Take his hand/); w.offer().go(); assert.ok(y.said.has('friend')); assert.equal(w.hero.hp, w.hero.max); }
test('the best friend: he comes when they tease, nobody is struck, and from then on he is never far', () => {
  const w = life('boy'), y = w.y; y.mended(); w.go(1); w.c.teleport(3, 25, Math.PI); meetHim(w); w.go(40, () => (y.beat === 'chase' ? { stop: true } : {})); assert.equal(y.beat, 'chase'); let worst = 0; const street = [[5, 31], [15, 35.5], [27, 37.6], [33, 46], [33, 58]]; let i = 0; w.go(20, () => { if (i >= street.length) return { stop: true }; const [x, z] = street[i]; if (Math.hypot(x - w.c.pos.x, z - w.c.pos.z) < 1) i++; worst = Math.max(worst, Math.hypot(y.pal.pos.x - w.c.pos.x, y.pal.pos.z - w.c.pos.z)); return w.to({ x, z }, { sprint: true }); }); assert.ok(worst < 9, `${worst.toFixed(1)} m behind`); assert.ok(y.mob.every((q) => !q.here), 'gone home');
  const s = JSON.parse(JSON.stringify(y.save())), z = new Youth(col, new Arena(col)); z.load(s); assert.ok(z.pal.here); s.pals.pop(); z.load(s); assert.equal(z.beat, 'chase', 'an older save has only two children in it');
});
test('the kite: on foot, the whole way, up the stairs, and down again to give it back', () => {
  const w = life('boy'), y = w.y; y.mended(); w.go(1); w.c.teleport(3, 25, Math.PI); meetHim(w); w.go(40, () => (y.beat === 'chase' ? { stop: true } : {})); assert.equal(y.beat, 'chase'); let far = 0; const street = [[5, 31], [15, 35.5], [27, 37.6], [33, 46], [33, 58], [31.4, 65.5]]; let i = 0;
  const t = w.go(60, () => { if (y.said.has('snag') && i >= street.length) return { stop: true }; const [x, z] = street[Math.min(i, street.length - 1)]; if (Math.hypot(x - w.c.pos.x, z - w.c.pos.z) < 1) i++; far = Math.max(far, Math.hypot(y.kite.x - w.c.pos.x, y.kite.z - w.c.pos.z)); return w.to({ x, z }, { sprint: true }); }); assert.ok(t < 45, `${t} s`); assert.ok(far < 26, `never out of sight: ${far}`); assert.ok(y.said.has('snag'));
  w.c.teleport(SPOT.stairs.x, SPOT.stairs.z, -Math.PI / 2); const up = w.go(20, () => (w.c.pos.y > y.kite.y - 2.2 && w.c.pos.x < SPOT.roof.x + 3 ? { stop: true } : w.to({ x: w.c.pos.x - 4, z: SPOT.stairs.z }))); assert.ok(up < 20, `up the stairs: ${JSON.stringify(w.c.pos)}`); const k = w.go(12, () => (w.offer() ? { stop: true } : w.to(y.kite))); assert.ok(k < 12, `reached it: ${JSON.stringify(w.c.pos)}`); assert.match(w.offer().text, /kite/); w.offer().go(); assert.equal(y.beat, 'roof'); w.go(1); assert.ok(w.cues.includes('hum'), 'the lullaby is heard from the roof');
  const p = y.pals[1]; w.go(3); w.c.teleport(p.pos.x + 1, p.pos.z + 0.5, 0); w.go(0.3); assert.match(w.offer().text, /Give/); w.offer().go(); w.go(30, () => (y.beat === 'home' ? { stop: true } : {})); assert.equal(y.beat, 'home'); assert.ok(w.cues.includes('dusk'));
});
test('the evening: hide, a price is put on him, goodnight; and nobody ever lays a hand on a child', () => {
  const w = life('boy'), y = w.y; y.beat = 'home'; y.t = 0; w.c.teleport(SPOT.hide.x, SPOT.hide.z, 0); w.go(0.3); assert.ok(y.men); let hid = 0; w.offer({ hide: () => hid++ }).go(); assert.equal(hid, 1); y.priced(); assert.ok(y.coin && !y.men); w.c.teleport(SPOT.bike.x, SPOT.bike.z, 0); assert.equal(w.offer(), null, 'not in the middle of a sentence'); w.go(16); w.offer().go(); w.go(0.1); assert.ok(w.cues.includes('grow')); assert.equal(w.hero.hp, w.hero.max); assert.equal(w.arena.fighters.includes(y.coach), false);
});
test('fifteen: the tyre, the guard, the step aside, the parry, one after another, and not a scratch', () => {
  const w = life('teen'), y = w.y, h = w.hero, C = y.coach; w.go(7.5); const seen = []; const t = w.go(120, () => { if (y.beat !== 'spar') return { stop: true }; const s = y.step, a = h.angle(C); if (seen.at(-1) !== s) seen.push(s); if (s === 'strike') { const b = h.angle(y.dummy); return h.far(y.dummy) > 1.2 ? { ...w.to(y.dummy.pos) } : { light: h.free, watch: b, aim: b }; } const near = C.state === 'attack' && !C.landed, left = near ? C.move.hit - C.t : 9; return s === 'guard' ? { guard: true, watch: a } : s === 'dodge' ? (left < 0.24 && left > 0.12 ? { dodge: true, wish: { x: Math.cos(a), z: -Math.sin(a) } } : {}) : { guard: left < 0.13, watch: a }; });
  assert.deepEqual(seen, ['strike', 'guard', 'dodge', 'parry']); assert.ok(t < 90, `${t} s`); assert.equal(h.hp, h.max, 'a newspaper'); w.go(14, () => (w.cues.includes('grow') ? { stop: true } : {})); assert.ok(w.cues.includes('grow')); y.end(); assert.ok(!w.arena.fighters.includes(C) && !w.arena.fighters.includes(y.dummy));
});
test('any moment of it can be written down and picked up again', () => {
  for (const [age, beat] of [['boy', 'lesson'], ['boy', 'chase'], ['boy', 'roof'], ['boy', 'home'], ['boy', 'night'], ['teen', 'spar']]) { const w = life(age), y = w.y; y.beat = beat; if (beat === 'chase') y.kite.s = 40; if (beat === 'roof') y.kite.held = true; w.go(0.5); const s = JSON.parse(JSON.stringify(y.save())), z = new Youth(col, new Arena(col)); z.load(s); assert.equal(z.age, age); assert.equal(z.beat, beat); if (age === 'boy') assert.ok(Math.abs(z.kite.x - y.kite.x) < 1e-6); assert.equal(z.kite.held, y.kite.held); assert.equal(z.arena.fighters.includes(z.coach), age === 'teen'); assert.ok(z.goal().head); } const z = new Youth(col, new Arena(col)); z.load(undefined); assert.equal(z.age, null); z.update(H, {});
});
