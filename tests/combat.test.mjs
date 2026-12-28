import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Crew, POSTS } from '../src/combat/crew.js';
import { Arena, Fighter, MOVES } from '../src/combat/fighter.js';
import { WEAPONS } from '../src/combat/weapons.js';
import { Companion } from '../src/player/companion.js';
import { Controller } from '../src/player/controller.js';
import { Trail } from '../src/player/trail.js';
import { Vehicle } from '../src/vehicles/vehicle.js';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { CHUNK, HALF, LOTS, TANK, chunkKey, groundHeight, inTank } from '../src/world/layout.js';

const make = (i, j) => { const g = buildChunk(i, j, 1); let r; do r = g.next(); while (!r.done); return r.value; }, R = Math.ceil((HALF + 20) / CHUNK), col = new CollisionWorld(); for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) col.add(chunkKey(i, j), make(i, j).boxes);
const H = 1 / 60, still = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const body = (x, z, yaw = 0, stage = 'adult') => { const c = new Controller(col); c.setStage(stage); c.teleport(x, z, yaw); return c; };
/** Two people facing each other on the open chowk. */
const pair = (o = {}, gap = 1.1) => { const arena = new Arena(col), a = arena.add(new Fighter(body(0, 28, 0), { side: 'us', heal: 10 })), b = arena.add(new Fighter(body(0, 28 + gap, Math.PI, 'guard'), { side: 'rane', max: 60, ...o })); return { arena, a, b, go: (s, qa = {}, qb = {}) => { for (let i = 0; i < s / H; i++) { a.update(H, qa.wish ?? still, NO, { target: b, ...qa, ...(i && { light: qa.hold && qa.light, heavy: false, dodge: false }) }); b.update(H, still, NO, qb); } } }; };
/** The whole game loop without the picture. hero: a function of the state that returns what the player does. */
function world(x, z, yaw = 0, { tara = false, at } = {}) {
  const arena = new Arena(col), crew = new Crew(col, arena), trail = new Trail(), hero = arena.add(new Fighter(body(x, z, yaw), { side: 'us', name: 'Veer', heal: 10 })), mate = new Companion(col, arena), w = { arena, crew, trail, hero, mate, riding: null, cam: { x, z, fx: Math.sin(yaw), fz: Math.cos(yaw) }, t: 0, log: [] };
  crew.era(true); if (tara) mate.join(at ?? { x: x - Math.sin(yaw) * 2, z: z - Math.cos(yaw) * 2 }, trail);
  w.go = (s, play = () => ({})) => { for (let i = 0; i < s / H; i++) { const p = play(w) ?? {}; if (p.stop) return; w.t += H; hero.update(H, p.wish ?? still, { ...NO, ...p }, p); if (hero.ctrl.mode !== 'ground' || hero.ctrl.grounded || 1) trail.record(hero.ctrl, H); const h = hero.ctrl; w.cam = p.cam ?? { x: h.pos.x - Math.sin(h.yaw) * 4, z: h.pos.z - Math.cos(h.yaw) * 4, fx: Math.sin(h.yaw), fz: Math.cos(h.yaw) }; const q = { hero, mate: mate.here ? mate.f : null, trail, crew, riding: w.riding, cam: w.cam }; crew.update(H, q); mate.update(H, q); const e = arena.take(); crew.react(e); w.log.push(...e); } };
  return w;
}
const towards = (w, x, z, o = {}) => { const p = w.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; return { wish: { x: dx / d, z: dz / d }, ...o }; };

test('blows: four light ones in a row, the last a kick that puts him on his back, and he gets up again', () => {
  for (const [round, names] of [[1, ['jab', 'cross', 'left', 'kick']], [2, ['jab', 'cross', 'upper', 'side']]]) { const { arena, a, b, go } = pair({ max: 200 }), z = b.pos.z; a.round = round; go(1.6, { light: true, hold: true }); go(0.4); const e = arena.take(); assert.deepEqual(e.filter((q) => q.type === 'swing').slice(0, 4).map((q) => q.move), names.map((n) => MOVES[n])); assert.deepEqual(e.filter((q) => q.on && q.type !== 'swing').map((q) => q.type).slice(0, 4), ['hit', 'hit', 'hit', 'knock']); assert.ok(b.hp < 200 - 40); assert.ok(b.pos.z > z + 1, `thrown ${b.pos.z - z}`); go(4); assert.equal(b.state, 'free'); assert.ok(b.hp > 0); }
});
test('blows: heavy ones take turns, and out of a sprint they become a flying kick or a long straight punch', () => {
  const p = pair({ max: 400 }), seen = []; for (let i = 0; i < 2; i++) { p.go(1.4, { heavy: true }); seen.push(p.a.moveName); p.b.reset(); p.b.pos.z = p.a.pos.z + 1.1; p.a.wind = 100; p.go(0.6); } assert.deepEqual(new Set(seen), new Set(['haymaker', 'spin']));
  for (const [ask, move] of [['heavy', 'fly'], ['light', 'dash']]) { const { arena, a, b } = pair({ max: 200 }, 9); b.pos.z = a.pos.z + 9; for (let i = 0; i < 240 && a.free; i++) { a.update(H, { x: 0, z: 1 }, { ...NO, sprint: true }, { target: b, [ask]: a.far(b) < 3.6 }); b.update(H, still, NO, {}); } assert.equal(a.moveName, move); for (let i = 0; i < 60; i++) { a.update(H, still, NO, {}); b.update(H, still, NO, {}); } assert.ok(arena.take().some((e) => e.on === b && ['hit', 'knock'].includes(e.type)), `${move} lands`); assert.ok(Math.abs(a.pos.y - groundHeight(a.pos.x, a.pos.z)) < 0.6); }
});
test('breath: blows cost it, an empty chest hits half as hard and cannot dodge, and it comes back; weapons differ in reach, weight and wear', () => {
  const p = pair({ max: 900 }); p.go(4, { light: true, hold: true }); assert.ok(p.a.wind < 40, `wind ${p.a.wind}`); p.a.wind = 0; p.a.spent = true; p.a.reset(); p.a.spent = true; p.a.dodge(0); assert.equal(p.a.state, 'free'); p.go(4); assert.ok(p.a.wind > 90 && !p.a.spent);
  const dent = (kind, spent) => { const q = pair({ max: 200 }); if (kind) q.a.take(kind, 5); q.a.spent = spent; q.a.start(kind && WEAPONS[kind].hands === 2 ? 'sweep' : 'jab', q.b); for (let i = 0; i < 40; i++) { q.a.update(H, still, NO, {}); q.b.update(H, still, NO, {}); } return { hurt: 200 - q.b.hp, left: q.a.armed }; };
  assert.equal(dent(null, true).hurt * 2, dent(null, false).hurt); assert.ok(dent('hammer').hurt > dent('rod').hurt && dent('rod').hurt > dent('lathi').hurt && dent('spanner').hurt > dent(null).hurt); assert.equal(dent('bat').left, 4);
});
test('blows: out of reach, behind your back or through a wall, nothing lands', () => {
  for (const f of [() => pair({}, 4.5), () => { const p = pair(); p.a.ctrl.yaw = Math.PI; p.free = true; return p; }]) { const p = f(); p.go(1, { heavy: true, ...(p.free && { target: null, aim: Math.PI }) }); assert.equal(p.b.hp, 60); }
  const l = LOTS.find((q) => q.kind === 'house' && q.face === 'W' && !q.garage && !q.at), arena = new Arena(col), a = arena.add(new Fighter(body(l.x0 - 0.45, (l.z0 + l.z1) / 2, Math.PI / 2))), b = arena.add(new Fighter(body(0, 28), { side: 'rane' })); b.pos.x = l.x0 + 0.75; b.pos.y = a.pos.y; b.pos.z = a.pos.z; a.start('jab', b); for (let i = 0; i < 40; i++) a.update(H, still, NO, {}); assert.equal(b.hp, 100);
});
test('guard: it takes the sting out, a well-timed one opens him up, a slam goes straight through, a dodge slips it', () => {
  const hit = (name, early, o = {}) => { const p = pair({ tough: false, max: 100 }, 1.1), m = MOVES[name]; p.b.start(name, p.a); for (let t = 0; t < m.span; t += H) { const g = early !== null && t > m.hit - early; p.a.update(H, o.side && g ? { x: 1, z: 0 } : still, NO, { watch: 0, guard: !o.dodge && g, dodge: !!o.dodge && g && p.a.free }); p.b.update(H, still, NO, {}); } return { hp: p.a.hp, a: p.a, b: p.b, kinds: p.arena.take().map((e) => e.type) }; };
  const open = hit('swing', null), held = hit('swing', 0.5), parry = hit('swing', 0.1), slam = hit('slam', 0.5), late = hit('slam', 0.12, { dodge: true, side: true });
  assert.equal(open.hp, 90); assert.ok(held.hp > 98 && held.kinds.includes('block')); assert.ok(parry.hp === 100 && parry.kinds.includes('parry')); assert.ok(slam.hp < 75 && slam.kinds.includes('knock')); assert.equal(late.hp, 100);
});
test('guard: a parried man reels and takes half as much again; hammering the button is no parry', () => {
  const p = pair({ max: 100 }); p.b.start('swing', p.a); for (let t = 0; t < 0.62; t += H) { p.a.update(H, still, NO, { watch: 0, guard: t > 0.42 }); p.b.update(H, still, NO, {}); } assert.equal(p.b.state, 'stagger'); assert.ok(p.b.open); p.go(0.2, { light: true }); assert.equal(p.b.hp, 100 - MOVES.jab.dmg * 1.5);
  const q = pair({ max: 100 }); q.b.start('swing', q.a); for (let i = 0; i < 40; i++) { q.a.update(H, still, NO, { watch: 0, guard: i % 6 < 3 }); q.b.update(H, still, NO, {}); } assert.ok(!q.arena.take().some((e) => e.type === 'parry'));
});
test('big men shrug off light blows until a heavy one or a parry opens them', () => { const p = pair({ max: 200, tough: true }); p.go(0.4, { light: true }); assert.equal(p.b.state, 'free'); assert.ok(p.b.hp < 200); p.go(1); p.go(0.6, { heavy: true }); assert.equal(p.b.state, 'down'); });
test('health comes back by itself after a quiet moment', () => { const p = pair(); p.b.start('swing', p.a); p.go(1.2); const hp = p.a.hp; assert.ok(hp < 100); p.go(3); assert.equal(p.a.hp, hp); p.go(3); assert.ok(p.a.hp > hp + 5); });

test('posts: every man and every ledger stands on clear ground, the posts are far apart, and none is by the garage', () => {
  for (const [i, p] of POSTS.entries()) { for (const [, x, z, x2, z2] of p.men) for (const [a, b] of [[x, z], [x2, z2]]) { const y = groundHeight(p.x + a, p.z + b); assert.ok(!col.blocked(p.x + a, p.z + b, 0.34, y + 0.46, y + 1.7), `${p.name} ${a},${b}`); } const [bx, bz] = p.book, y = groundHeight(bx, bz); assert.ok(!col.blocked(bx, bz, 0.42, y + 0.3, y + 1.5), `${p.name} ledger`); for (const q of POSTS.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 75); }
});
test('every one of Bhairav’s men carries something, uses it, and lets go of it when he is beaten', () => {
  const kinds = new Set(); for (const p of POSTS) { const w = world(p.x, p.z + 9, 0); w.crew.update(H, { hero: w.hero, trail: w.trail, cam: w.cam }); for (const m of w.crew.men) { assert.ok(m.f.gear, `${p.name}: ${m.kind}`); kinds.add(m.f.weapon); m.f.hp = 1; } const m = w.crew.men[0], kind = m.f.weapon; m.f.hurt(w.hero, MOVES.kick); w.crew.react([{ type: 'out', by: w.hero, on: m.f, move: MOVES.kick }]); w.go(1); assert.ok(w.crew.drops.some((d) => d.kind === kind), `${p.name}: ${kind} on the ground`); } assert.deepEqual([...kinds].sort(), Object.keys(WEAPONS).filter((k) => !['cane', 'blade', 'paper', 'katana', /* only in the shops */ 'knuckles', 'kukri', 'machete'].includes(k)).sort());
});
test('eyes and ears: unseen when far off or crouched behind them, seen in front, heard when sprinting', () => {
  const look = (x, z, play, s = 5) => { const w = world(x, z, 0); w.crew.update(H, { hero: w.hero, trail: w.trail, cam: w.cam }); for (const m of w.crew.men) { m.wait = 99; m.ctrl.yaw = 0; m.gaze = 0; } w.go(s, play); return Math.max(...w.crew.men.map((m) => m.alarm)); };
  assert.equal(look(0, 74 - 26), 0); assert.ok(look(0, 74 + 11, undefined, 6) >= 1, 'stood in front of them'); assert.equal(look(-3, 74 - 8, () => ({ duck: true })), 0); const sprint = look(3.4, 74 - 9, (w) => ({ wish: { x: 0, z: w.t % 0.6 < 0.3 ? 1 : -1 }, sprint: true }), 2); assert.ok(sprint > 0.25, `heard ${sprint}`);
});
test('takedown: from behind and crouched only, and the other one does not hear it', () => {
  const w = world(-2, 74 - 6, 0); w.crew.update(H, { hero: w.hero, trail: w.trail, cam: w.cam }); const [a, b] = w.crew.men; for (const m of w.crew.men) { m.wait = 999; m.gaze = 0; m.ctrl.yaw = 0; } b.ctrl.teleport(3, 74 + 9, 0); a.ctrl.teleport(-2, 74 - 2, 0); w.go(0.05, () => ({ duck: true, duckPressed: true })); assert.ok(w.hero.ctrl.crouching); assert.equal(w.crew.unaware(w.hero), undefined);
  w.go(6, () => (w.crew.unaware(w.hero) ? { stop: true } : towards(w, -2, 74 - 2, { duck: true }))); assert.equal(w.crew.unaware(w.hero), a); w.hero.takedown(a.f); w.go(2); assert.ok(a.out && a.f.state === 'out'); assert.equal(b.mind, 'post'); assert.ok(w.hero.free && !b.out);
});
/** Plays passably: fights whoever is nearest, blocks what can be blocked, dodges what cannot. */
const fighter = (skill = 1) => (w) => { const h = w.hero, foes = w.crew.men.filter((m) => !m.out && !m.f.down); if (!foes.length) return w.crew.here && w.crew.men.every((m) => m.out) ? { stop: true } : {}; const near = foes.reduce((a, b) => (h.far(a.f) < h.far(b.f) ? a : b)), o = near.f, a = h.angle(o), threat = foes.find((m) => m.f.state === 'attack' && m.f.target === h && !m.f.landed && m.f.move.hit - m.f.t < 0.17 && h.far(m.f) < m.f.move.reach + 0.6), k = { target: o, watch: a, cap: 3.4 }; if (threat && skill > 0.5) { const y = h.angle(threat.f); return threat.f.move.crush ? { ...k, dodge: true, wish: { x: Math.cos(y), z: -Math.sin(y) } } : { ...k, watch: y, guard: true }; } if (h.far(o) < 1.9) return { ...k, light: Math.floor(w.t * 60) % 9 === 0, heavy: o.tough && o.state === 'free' && w.t % 3 < 0.02 }; return { ...towards(w, o.pos.x, o.pos.z), ...(h.far(o) < 4 ? k : { target: o }) }; };
test('fights: every post can be beaten, one man attacks you at a time, and nobody leaves the ground or enters the water', () => {
  for (const [i, p] of POSTS.entries()) { const w = world(p.x, p.z + (i === 4 ? 0 : 0) + 0.5, 0); w.hero.ctrl.teleport(p.x + (i > 1 ? -9 : 0), p.z + (i > 1 ? 0 : 9), 0); let most = 0; w.go(150, (q) => { most = Math.max(most, q.crew.men.filter((m) => m.f.state === 'attack' && m.f.target === q.hero && !m.f.landed).length); for (const m of q.crew.men) if (!m.away) assert.ok(!inTank(m.pos.x, m.pos.z) && Math.abs(m.pos.y - groundHeight(m.pos.x, m.pos.z)) < 1.2, `${p.name}: ${JSON.stringify(m.pos)}`); if (q.hero.state === 'out') return { stop: true }; return fighter()(q); }); assert.ok(w.crew.men.length === p.men.length && w.crew.men.every((m) => m.out) && w.t > 3, `${p.name} after ${w.t.toFixed(0)} s, ${w.hero.hp.toFixed(0)} hp, ${w.crew.men.map((m) => `${m.kind} ${m.mind} ${m.f.hp | 0}`)}`); assert.ok(most <= 1, `${p.name}: ${most} at once`); }
});
test('defeat: standing still loses, they leave you lying, and you can get up in the same spot', () => {
  const w = world(0, 74 + 3, Math.PI); w.go(90, (q) => (q.hero.state === 'out' ? { stop: true } : {})); assert.equal(w.hero.state, 'out'); const at = { ...w.hero.pos }; w.go(4); assert.ok(w.crew.truce > 0 && w.crew.men.every((m) => m.mind !== 'fight')); w.hero.revive(50); w.go(2); assert.ok(w.hero.free && Math.hypot(w.hero.pos.x - at.x, w.hero.pos.z - at.z) < 1.5); assert.ok(w.crew.men.every((m) => m.mind !== 'fight'));
});
test('chase: they run after you round corners, give up when you are gone, and walk home; a roof is safe', () => {
  const seen = (q) => (q.crew.fighting.length ? { stop: true } : {}), w = world(0, 74 + 6, Math.PI); w.go(12, seen); assert.ok(w.crew.fighting.length > 0); let ran = 0; w.go(6, (q) => { ran = Math.max(ran, ...q.crew.men.map((m) => Math.hypot(m.pos.x - m.post.x, m.pos.z - m.post.z))); return towards(q, q.hero.pos.z < 110 && q.hero.pos.x < 2 ? 1.5 : 40, q.hero.pos.z < 110 && q.hero.pos.x < 2 ? 112 : 112, { sprint: true }); }); assert.ok(ran > 15, `ran ${ran}`); w.hero.ctrl.teleport(60, 112); w.trail.clear(); w.go(45); assert.ok(w.crew.here === null || w.crew.men.every((m) => ['home', 'post'].includes(m.mind)), w.crew.men.map((m) => m.mind).join());
  const v = world(0, 74 + 6, Math.PI); v.go(12, seen); const l = LOTS.find((q) => q.kind === 'house' && !q.garage && Math.hypot(q.cx, q.cz - 74) < 16); v.hero.ctrl.teleport(l.at?.x ?? l.cx, l.at?.z ?? l.cz); assert.ok(v.hero.pos.y > 3); v.go(24); assert.equal(v.hero.hp, 100); assert.ok(v.crew.men.every((m) => m.mind !== 'fight'), v.crew.men.map((m) => `${m.mind} ${m.apart.toFixed(1)}`).join());
});

test('Ira: keeps up through streets at any pace and never stands in a wall', () => {
  const w = world(1.5, 40, 0, { tara: true }), legs = [[1.5, 72.5], [33, 74], [33, 112], [0, 112], [0, 36]]; let worst = 0, inside = 0; for (const [x, z] of legs) { const sprint = z !== 74; w.go(40, (q) => { worst = Math.max(worst, q.mate.d ?? 0); const p = q.mate.pos; if (col.blocked(p.x, p.z, 0.2, p.y + 0.6, p.y + 1.5)) inside++; w.crew.truce = 9; return Math.hypot(q.hero.pos.x - x, q.hero.pos.z - z) < 1.2 ? { stop: true } : towards(q, x, z, { sprint }); }); } w.go(4); assert.ok(worst < 26, `fell ${worst} m behind`); assert.equal(inside, 0); assert.ok(w.mate.d < 3.2 && w.mate.d > 0.5, `${w.mate.d}`);
});
test('Ira: climbs the house you climbed and swims the tank you swam', () => {
  const l = LOTS.find((q) => q.kind === 'house' && q.face === 'W' && !q.shop && !q.at && q.floors === 2); let ok = 0; for (let u = 0.8; u < l.z1 - l.z0 - 0.8 && !ok; u += 0.7) { const w = world(l.x0 - 1.1, l.z0 + u, Math.PI / 2, { tara: true }), g = w.hero.pos.y, modes = new Set(); w.crew.on = false; let n = 0; w.go(12, (q) => { modes.add(q.mate.ctrl.mode); return q.hero.ctrl.mode === 'ground' && q.hero.pos.y > g + 5 ? { stop: true } : { wish: { x: 1, z: 0 }, jump: true, jumpPressed: n++ === 20 }; }); if (w.hero.pos.y < g + 5) continue; w.go(1, () => ({ wish: { x: 1, z: 0 } })); w.go(14, (q) => { modes.add(q.mate.ctrl.mode); }); ok = w.mate.pos.y > g + 5 && modes.has('hang') && w.mate.ctrl.mode === 'ground' && !w.mate.arrived; } assert.ok(ok);
  const w = world(TANK.x1 + 1.6, -8, -Math.PI / 2, { tara: true }); w.crew.on = false; const modes = new Set(); let n = 0; w.go(30, (q) => { modes.add(q.mate.ctrl.mode); return q.hero.pos.x < TANK.x0 - 0.6 && q.hero.ctrl.mode === 'ground' ? { stop: true } : { wish: { x: -1, z: 0 }, jump: true, jumpPressed: n++ % 40 === 0 }; }); assert.ok(w.hero.pos.x < TANK.x0, `${w.hero.pos.x}`); w.go(1, () => ({ wish: { x: -1, z: 0 } })); w.go(14, (q) => { modes.add(q.mate.ctrl.mode); }); assert.ok(modes.has('swim') && w.mate.ctrl.mode === 'ground' && !inTank(w.mate.pos.x, w.mate.pos.z) && w.mate.d < 4, `${[...modes]} ${JSON.stringify(w.mate.pos)}`);
});
test('Ira: fights beside you, picks you up when you fall, and gets up herself', () => {
  const w = world(0, 74 + 5, Math.PI, { tara: true }); let hers = 0; w.go(25, () => { hers = w.log.filter((e) => e.by === w.mate.f && ['hit', 'knock', 'out', 'block'].includes(e.type)).length; return hers > 2 ? { stop: true } : {}; }); assert.ok(hers > 2, `landed ${hers}`);
  const v = world(0, 40, 0, { tara: true }); v.crew.on = false; v.hero.hp = 1; v.hero.hurt(new Fighter(body(0, 41, Math.PI), { side: 'rane' }), MOVES.swing); assert.equal(v.hero.state, 'out'); v.go(6); assert.ok(v.hero.free && v.hero.hp > 40); v.mate.f.hp = 1; v.mate.f.hurt(new Fighter(body(v.mate.pos.x, v.mate.pos.z + 1, Math.PI), { side: 'rane' }), MOVES.swing); v.go(9); assert.ok(v.mate.f.free && v.mate.f.hp > 40);
});
test('Ira: gets into the car or onto the motorbike with you, and out again on her own feet', () => {
  for (const kind of ['car', 'bike']) { const w = world(4, 30, 0, { tara: true, at: { x: 9, z: 29 } }), v = new Vehicle(kind, col, 5.5, 30, 0); w.crew.on = false; v.block(false); w.riding = v; w.go(6); assert.equal(w.mate.mode, 'ride', kind); v.pos.z = 34; w.go(0.1); assert.equal(w.mate.pos.z, 34); const q = v.exit(); w.hero.ctrl.teleport(q.x, q.z); w.riding = null; w.go(0.3); assert.ok(w.mate.mode !== 'ride' && w.mate.d > 0.6 && w.mate.d < 6, `${kind} ${w.mate.d}`); v.block(false); }
});
