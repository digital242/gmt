// The story, without a screen: it only ever watches and speaks. Nothing here moves the player.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Crew } from '../src/combat/crew.js';
import { Arena, Fighter } from '../src/combat/fighter.js';
import { Companion } from '../src/player/companion.js';
import { Controller } from '../src/player/controller.js';
import { sample, SIZE, STANCE } from '../src/player/stances.js';
import { Trail } from '../src/player/trail.js';
import { MOVES } from '../src/combat/fighter.js';
import { Debt } from '../src/story/debt.js';
import { Vehicle } from '../src/vehicles/vehicle.js';
import { CollisionWorld } from '../src/world/collision.js';

const flat = () => { const col = new CollisionWorld(), arena = new Arena(col), crew = new Crew(col, arena), tara = new Companion(col, arena), story = new Debt(crew, tara, arena), ctrl = new Controller(col); ctrl.setStage('adult'); ctrl.teleport(0, 28, 0); const hero = arena.add(new Fighter(ctrl, { name: 'Veer' })), w = { hero, car: new Vehicle('car', col, 20, 28, -Math.PI / 2), riding: null, folk: { limit: (v, o) => { let m = Infinity; for (const p of o) { const a = (p.pos.x - v.pos.x) * Math.sin(v.yaw) + (p.pos.z - v.pos.z) * Math.cos(v.yaw); if (a > 0) m = Math.min(m, Math.sqrt(Math.max(0, 22 * (a - 3.4)))); } return m; } }, trail: new Trail(), camera: { fx: 0, fz: 1 }, still: 0 }; return { story, crew, tara, hero, w, go: (s) => { for (let i = 0; i < s * 60; i++) { hero.update(1 / 60, { x: 0, z: 0 }, {}); story.update(1 / 60, w); } } }; };

test('she drives at him, stops short, and nobody is hurt', () => { const t = flat(); t.go(6); assert.equal(t.story.stage, 'stall'); const d = Math.hypot(t.w.car.pos.x, t.w.car.pos.z - 28); assert.ok(d > 2.9 && d < 5, `${d}`); assert.equal(t.hero.hp, t.hero.max); assert.ok(t.hero.free); assert.equal(t.story.words[0][0], 'Tara'); });
test('mending takes a few seconds, being hit interrupts it, and finishing it brings Tara along', () => { const t = flat(); t.go(6); t.story.fix(t.w); t.go(1); assert.equal(t.hero.state, 'busy'); t.hero.hurt({ pos: { x: 1, y: 0, z: 28 }, power: 1 }, MOVES.jab); t.go(4); assert.equal(t.story.hired, false); t.story.fix(t.w); t.go(3.5); assert.ok(t.story.hired && t.tara.here); });
test('ledgers count up to five, whatever order they are torn in, and the goal follows', () => { const t = flat(); t.story.hire(t.w, true); assert.match(t.story.goal(t.w)[0], /0 of 5/); for (const i of [3, 0, 4, 1, 2]) { t.story.tear(t.crew.posts[i], t.hero); t.go(1.7); assert.ok(t.story.page.length > 10); } assert.equal(t.story.torn, 5); assert.equal(t.story.goal(t.w)[0], 'Five streets owe nothing'); });
test('directions in the goal are given the way you are looking', () => { const t = flat(); t.story.hire(t.w, true); const way = (fx, fz) => t.story.goal({ ...t.w, camera: { fx, fz } })[1]; assert.match(way(0, 1), /ahead/); assert.match(way(0, -1), /behind/); assert.match(way(1, 0), /to the right/); assert.match(way(-1, 0), /to the left/); });
test('every pose is complete, and every blow has one', () => { const out = new Float32Array(SIZE); for (const n of Object.keys(STANCE)) for (let t = 0; t <= 1; t += 0.05) assert.ok(sample(n, t, out).every(Number.isFinite), n); for (const n of Object.keys(MOVES)) assert.ok(STANCE[n], n); });
