// The clothes shop: what stands where, trying, buying, wearing, gear, stars, and being remembered. No screen.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Arena, Fighter, MOVES, STAR } from '../src/combat/fighter.js';
import { WEAPONS } from '../src/combat/weapons.js';
import { missions } from '../src/story/missions.js';
import { Wardrobe } from '../src/story/wardrobe.js';
import { CollisionWorld } from '../src/world/collision.js';
import { PLOTS } from '../src/world/metro-plan.js';
import { ROOMS, inRoom } from '../src/world/showroom-plan.js';
import { GEAR, LOOKS } from '../src/world/wardrobe-plan.js';
import { LIBAAS, STREET } from '../src/world/libaas-plan.js';
import { Controller } from '../src/player/controller.js';

const shop = (money) => ({ money, pay(n) { if (this.money < n) return false; this.money -= n; return true; } }), H = 1 / 60;
test('fifteen outfits and five pieces of gear, each on its own stand, with a model for every one of his three bodies', () => {
  assert.equal(LOOKS.length, 15); assert.equal(GEAR.length, 5); const all = [...LOOKS, ...GEAR], R = ROOMS.wear, P = PLOTS.find((p) => p.kind === 'wear'); assert.ok(P && P.x0 <= R.x0 && P.x1 >= R.x1 && P.z0 <= R.z0 && P.z1 >= R.z1, 'the shop is in its own building'); for (const a of all) { assert.ok(inRoom({ ...a, y: 0.3 }, R, -0.6), `${a.id} is inside`); assert.ok(a.price > 0); for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.9, `${a.id} and ${b.id}`); assert.ok(Math.abs(a.x - R.seller.x) > 1.6 || a.z > 64, `${a.id} is in the way in`); }
  for (const s of ['', '_fit', '_buff']) { assert.ok(existsSync(`public/models/bare${s}.glb`)); for (const q of LOOKS) assert.ok(existsSync(`public/models/wear_${q.id}${s}.glb`), `${q.id}${s}`); for (const q of GEAR) assert.ok(existsSync(`public/models/gear_${q.id}${s}.glb`), `${q.id}${s}`); } for (const n of ['head', 'plain', ...LOOKS.map((q) => q.id), ...GEAR.map((q) => `gear_${q.id}`)]) assert.ok(existsSync(`public/models/stand_${n}.glb`), n);
});
test('try it for nothing, pay for it, wear it; and what is not paid for stays in the shop', () => {
  const C = new Wardrobe(), works = shop(2500), pos = { x: 0, y: 0.2, z: 0 }, w = { pos, works, outfit: 'veer_cloak' }, at = (q, dz = -1.3) => { pos.x = q.x; pos.z = q.z + dz; C.update(H, { pos, calm: true }); }, go = () => { const o = C.offer(w); assert.ok(o, 'something to do'); o.go(); return o.text; }, [dragon, lotus] = [LOOKS[3], LOOKS[5]]; assert.equal(C.offer(w), null, 'nothing in the street');
  at(dragon); assert.match(go(), /^Try on Dragon’s Wrath, Rs 1,900/); assert.equal(C.trial, 'dragon'); assert.equal(works.money, 2500); pos.z = 40; C.update(H, { pos, calm: true }); assert.equal(C.trial, null, 'he leaves without it'); assert.ok(C.cues.includes('dress')); C.cues.length = 0;
  at(dragon); go(); assert.match(go(), /^Buy Dragon/); assert.equal(works.money, 600); assert.ok(C.looks.has('dragon') && C.cues.some((c) => c[0] === 'wear' && c[1] === 'wear_dragon')); w.outfit = 'wear_dragon'; assert.match(C.offer(w).text, /You are wearing/); at(lotus); go(); assert.match(C.offer(w).text, /and you have Rs 600/); go(); assert.ok(!C.looks.has('lotus')); assert.equal(works.money, 600);
  at(GEAR[2]); assert.match(go(), /^Try the throwing weapons/); assert.deepEqual(C.worn, ['stars']); assert.equal(C.throw(), false, 'not until they are his'); go(); assert.equal(works.money, 0); assert.ok(C.on.has('stars')); assert.match(go(), /^Take off/); assert.ok(!C.on.has('stars')); go(); let n = 0; while (C.throw()) n++; assert.equal(n, 6); for (let t = 0; t < 9; t += H) C.update(H, { pos, calm: true }); assert.equal(C.stars, 6, 'and they come back'); C.gear.add('gears'); C.toggle('gears'); assert.equal(C.most, 12); at(ROOMS.wear.seller, -1.8); assert.match(go(), /tailor/);
  const s = JSON.parse(JSON.stringify(C.save())), E = new Wardrobe(); assert.ok(Wardrobe.good(s)); E.load(s); assert.deepEqual(E.save(), s); E.load(undefined); assert.equal(E.looks.size, 0); assert.ok(!Wardrobe.good({ ...s, looks: ['crown'] })); assert.ok(!Wardrobe.good({ ...s, on: ['armor'] }), 'nobody wears what he does not own');
  const g = { era: 1, hero: { x: 2460, y: 0, z: 40 }, crew: { posts: [] }, works: { stage: 'shut' }, estate: { haveli: 0 }, training: { strength: 0, stamina: 0 }, feud: { stage: 'done' }, khar: { end: 'empire' }, deep: { works: { open: false, basket: {} }, palace: {} }, passage: { doorOpen: false }, fans: { list: [] }, closet: C }; assert.match(missions(g).find((m) => m.id === 'clothes').sub, /3 of 20 yours/);
});
test('plates take a quarter of a blow, a star stings from across the street whatever is in his hands, and the katana is stronger than a stick', () => {
  const col = new CollisionWorld(), make = (side) => { const f = new Fighter(new Controller(col), { side, max: 100 }); f.ctrl.setStage('adult'); f.ctrl.teleport(side === 'us' ? 0 : 5, 0, 0, 0); return f; }, hit = (m, set = {}, by = {}) => { const a = Object.assign(make('us'), by), b = Object.assign(make('rane'), set); b.hurt(a, m); return 100 - b.hp; }; const bare = hit(MOVES.cross); assert.ok(bare > 5); assert.ok(Math.abs(hit(MOVES.cross, { plates: true }) / bare - 0.75) < 1e-6); assert.equal(hit(STAR), hit(STAR, {}, { armed: 9, weapon: 'katana' })); assert.ok(hit(STAR) < 15, 'nobody dies of one'); assert.ok(WEAPONS.katana.dmg > WEAPONS.lathi.dmg); assert.ok(new Arena(col));
});
test('Libaas, opposite the garage: ten more things to wear, room to walk between them, tried, bought, and kept', () => {
  assert.equal(STREET.length, 10); assert.equal(STREET.filter((q) => q.suit).length, 4); assert.equal(new Set([...LOOKS, ...STREET].map((q) => q.id)).size, 25); for (const q of STREET) { assert.ok(inRoom({ ...q, y: 0.3 }, LIBAAS, -0.5), q.id); for (const s of ['', '_fit', '_buff']) assert.ok(existsSync(`public/models/wear_${q.id}${s}.glb`), q.id + s); assert.ok(existsSync(`public/models/stand_${q.id}.glb`)); for (const o of STREET) if (o !== q) assert.ok(Math.hypot(o.x - q.x, o.z - q.z) > 1.6); }
  const C = new Wardrobe(), works = shop(1000), suit = STREET.find((q) => q.id === 'navy'), pos = { x: suit.x, y: 0.3, z: suit.z - 1.2 }, w = { pos, works, outfit: 'veer' }; C.update(H, { pos, calm: true }); assert.equal(C.words[0][0], 'Masterji'); assert.match(C.offer(w).text, /^Try on Navy suit, Rs 1,000/); C.offer(w).go(); C.offer(w).go(); assert.equal(works.money, 0); assert.ok(C.looks.has('navy')); const s = JSON.parse(JSON.stringify(C.save())); assert.ok(Wardrobe.good(s)); const D = new Wardrobe(); D.load(s); assert.ok(D.looks.has('navy')); C.trial = 'grey'; C.update(H, { pos: { x: 30, y: 0, z: 44 }, calm: true }); assert.equal(C.trial, null, 'and not out of the door unpaid');
});
