import { stand } from './plan.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChunk } from '../src/world/build.js';
import { CollisionWorld } from '../src/world/collision.js';
import { CELL, CHUNK, GARAGE, GRILLE, HALF, LOTS, NODES, SPAWN, STREETS_X, STREETS_Z, WELL, chunkKey, groundHeight, terrainRaw } from '../src/world/layout.js';
import { Passage } from '../src/world/passage.js';
import { BODY, Controller } from '../src/player/controller.js';

const make = (i, j, era) => { const g = buildChunk(i, j, era); let r; do r = g.next(); while (!r.done); return r.value; };
const R = Math.ceil((HALF + 20) / CHUNK), worlds = [0, 1].map((era) => { const col = new CollisionWorld(); for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) col.add(chunkKey(i, j), make(i, j, era).boxes); new Passage(col).set(era); return col; });
const still = { x: 0, z: 0 }, none = { sprint: false, walk: false, jump: false, jumpPressed: false }, H = 1 / 60;
const spawn = (stage, x, z, yaw = 0, col = worlds[stage === 'baby' ? 0 : 1]) => { const c = new Controller(col); c.setStage(stage); c.teleport(x, z, yaw); return c; };
const run = (c, sec, wish, b = none) => { for (let i = 0; i < sec / H; i++) c.update(H, wish, b); return c; };

test('the city is one plan: lots never overlap a street or each other', () => {
  for (const l of LOTS) { for (const [c, w] of STREETS_X) assert.ok(l.x1 <= c - w / 2 + 1e-6 || l.x0 >= c + w / 2 - 1e-6); for (const [c, w] of STREETS_Z) assert.ok(l.z1 <= c - w / 2 + 1e-6 || l.z0 >= c + w / 2 - 1e-6); }
  for (let i = 0; i < LOTS.length; i++) for (let j = i + 1; j < LOTS.length; j++) { const a = LOTS[i], b = LOTS[j]; assert.ok(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) < 1e-6 || Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) < 1e-6); }
  assert.ok(LOTS.some((l) => l.garage && Math.hypot(l.cx - GARAGE.x, l.cz - GARAGE.z) < 14));
});
test('ground is continuous across every chunk seam, inside and far beyond the walls', () => {
  for (let k = -8; k <= 8; k++) for (let s = -300; s < 300; s += 3.7) { if (Math.abs(s) < 22 && Math.abs(k) < 1) continue; const e = 1e-4, a = k * CHUNK; assert.ok(Math.abs(groundHeight(a - e, s) - groundHeight(a + e, s)) < 0.01); assert.ok(Math.abs(groundHeight(s, a - e) - groundHeight(s, a + e)) < 0.01); }
  assert.equal(groundHeight(40 * CELL, 50 * CELL), terrainRaw(40 * CELL, 50 * CELL));
});
test('a chunk rebuilds identically, so what you leave is there when you come back', () => {
  const a = make(1, 2, 1), b = make(1, 2, 1); assert.deepEqual(a.boxes, b.boxes); for (const [k, p] of a.shell.parts) assert.deepEqual(p.pos, b.shell.parts.get(k).pos);
});
test('both ages share the same streets and houses', () => {
  const key = (c) => new Set(c.shell.parts.get('plaster')?.pos.map((v) => v.toFixed(2)) ?? []); const a = key(make(1, 2, 0)), b = key(make(1, 2, 1)); assert.ok([...a].filter((v) => b.has(v)).length / a.size > 0.95);
});
test('geometry is finite everywhere', () => { for (const era of [0, 1]) for (let i = -R; i < R; i += 2) for (let j = -R; j < R; j++) { const c = make(i, j, era); for (const b of [c.shell, c.detail]) for (const p of b.parts.values()) { assert.ok(p.pos.every(Number.isFinite) && p.nor.every(Number.isFinite)); assert.equal(p.pos.length, p.nor.length); } } });

function reachable(col, body, x0, z0) { // half-metre flood fill with the real collision shapes
  const S = 0.5, N = HALF / S, seen = new Set(), key = (i, j) => (i + 2000) * 5000 + j + 2000, hits = [], free = (x, z) => { const y = groundHeight(x, z); if (y < -2) return false; for (const b of col.query(x - body.radius, x + body.radius, z - body.radius, z + body.radius, hits)) { if (b.y1 <= y + body.step || b.y0 >= y + body.height) continue; const o = b.o ?? b, X = b.o ? (x - o.x) * o.c - (z - o.z) * o.s : x, Z = b.o ? (x - o.x) * o.s + (z - o.z) * o.c : z, dx = X - Math.max(o.x0, Math.min(X, o.x1)), dz = Z - Math.max(o.z0, Math.min(Z, o.z1)); if (dx * dx + dz * dz < body.radius ** 2) return false; } return true; };
  const q = [[Math.round(x0 / S), Math.round(z0 / S)]]; seen.add(key(...q[0])); while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + a, n = j + b, k = key(m, n); if (Math.abs(m) > N || Math.abs(n) > N || seen.has(k) || !free(m * S, n * S)) continue; seen.add(k); q.push([m, n]); } }
  return (x, z, r = 2) => { for (let i = Math.floor((x - r) / S); i <= (x + r) / S; i++) for (let j = Math.floor((z - r) / S); j <= (z + r) / S; j++) if (seen.has(key(i, j))) return true; return false; };
}
test('every street corner can be reached on foot in both ages', () => { for (const [era, body] of [[0, BODY.baby], [1, BODY.adult]]) { const ok = reachable(worlds[era], body, SPAWN.x, SPAWN.z), bad = NODES.filter((n) => !ok(n.x, n.z)); assert.deepEqual(bad.map((n) => [n.x, n.z]), []); if (!era) assert.ok(ok(GRILLE.x, GRILLE.z + 0.6, 0.6)); } });

test('at two he walks, runs a few steps, then has to sit down', () => {
  const c = spawn('baby', SPAWN.x, SPAWN.z, Math.PI); run(c, 1.5, { x: 0, z: -1 }); assert.ok(Math.abs(c.speed - BODY.baby.run) < 0.05); run(c, 1, { x: 0, z: -1 }, { ...none, sprint: true }); assert.ok(c.toddling && c.speed > 1.9); run(c, 2.6, { x: 0, z: -1 }, { ...none, sprint: true }); assert.ok(c.toddle < 0 && c.speed < 0.1);
});
test('the baby cannot jump, climb a stall-high ledge, or pass the shut gate', () => {
  const c = spawn('baby', 0, 18, Math.PI); run(c, 6, { x: 0, z: -1 }, { ...none, jump: true, jumpPressed: true }); assert.ok(c.pos.z > WELL.z1 && c.pos.y < 0.05); assert.equal(c.vel.y, 0);
  const w = spawn('baby', 6, 18, Math.PI); run(w, 4, { x: 0, z: -1 }, { ...none, jump: true }); assert.ok(w.pos.z > WELL.z1 + 0.5);
});
test('the baby cannot get up a single rooftop staircase', () => { for (const l of LOTS.filter((q) => q.stairs)) { const [x, z, dx, dz] = foot(l), c = spawn('baby', x, z); c.pos.y = groundHeight(x, z); let up = 0; for (let i = 0; i < 6 / H; i++) { c.update(H, { x: dx, z: dz }, { ...none, jump: true }); up = Math.max(up, c.pos.y - groundHeight(c.pos.x, c.pos.z)); } assert.ok(up < 0.9, `lot ${l.id} ${up}`); } });

function foot(l) { const S = stand(l), a = l.face === 'N' || l.face === 'S'; return [...(a ? S.put(S.w / 2 - 0.75, (l.face === 'S' ? 1 : -1) * (S.d / 2 + 2)) : S.put((l.face === 'E' ? 1 : -1) * (S.w / 2 + 2), S.d / 2 - 0.75)), -S.n[0], -S.n[1]]; }
test('Veer can walk up every outside staircase to its roof, and step out onto it', () => {
  const list = LOTS.filter((l) => l.stairs); assert.ok(list.length > 15);
  for (const l of list) { const [x, z, dx, dz] = foot(l), c = spawn('adult', x, z); c.pos.y = groundHeight(x, z); const g = c.pos.y; let best = g, flat = 0; for (let i = 0; i < 9 / H && flat < 12; i++) { c.update(H, { x: dx, z: dz }, { ...none, jump: false }); flat = c.pos.y > best + 1e-3 || c.pos.y < g + 2.6 ? 0 : flat + 1; best = Math.max(best, c.pos.y); } assert.ok(c.pos.y > g + l.floors * 3.3 - 0.8, `lot ${l.id} reached ${(c.pos.y - g).toFixed(1)} of ${l.floors * 3.3}`); const along = l.face === 'N' || l.face === 'S', y = c.pos.y, S = stand(l), [wx, wz] = along ? S.turn(-1, 0) : S.turn(0, -1); run(c, 1.2, { x: wx, z: wz }); const [X, Z] = S.local(c.pos.x, c.pos.z); assert.ok(c.pos.y > y - 0.5 && (along ? X < S.w / 2 - 2 : Z < S.d / 2 - 2), `lot ${l.id} roof blocked`); }
});
test('the stepwell walks all the way down and back up without a break', () => {
  const c = spawn('adult', 0, 18, Math.PI); let air = 0; for (let i = 0; i < 13 / H; i++) { c.update(H, { x: 0, z: -1 }, { ...none, walk: false }); air = Math.max(air, c.airTime); } assert.ok(c.pos.y < -WELL.depth + 0.05 && c.pos.z < WELL.z0 + 1); assert.equal(air, 0); run(c, 14, { x: 0, z: 1 }); assert.ok(c.pos.y > -0.05 && c.pos.z > WELL.z1);
});
test('jump forgiveness: a late jump still counts, a much later one does not, and an early press is remembered', () => {
  const ledge = new CollisionWorld(); ledge.add('l', [{ x0: -4, x1: 4, y0: -5, y1: 3, z0: -33, z1: -30 }]); const off = (late) => { const c = new Controller(ledge); c.setStage('adult'); c.teleport(0, -32); while (c.grounded) c.update(H, { x: 0, z: 1 }, none); run(c, late, { x: 0, z: 1 }); c.update(H, { x: 0, z: 1 }, { ...none, jump: true, jumpPressed: true }); return c.jumped; };
  assert.ok(off(0.08)); assert.ok(!off(0.25)); const c = spawn('adult', 0, 26, 0); c.update(H, still, { ...none, jump: true, jumpPressed: true }); let hops = 0; while (c.vel.y > -4.6) c.update(H, still, none); c.update(H, still, { ...none, jump: true, jumpPressed: true }); for (let i = 0; i < 10; i++) { c.update(H, still, { ...none, jump: true }); hops += c.jumped; } assert.equal(hops, 1);
});
test('ledge magnetism: a jump that falls just short of the edge is drawn onto it', () => {
  const col = new CollisionWorld(), y = groundHeight(0, 28), up = 1.4; col.add('w', [{ x0: -3, x1: 3, y0: y - 1, y1: y + up, z0: 24, z1: 27 }]); const c = new Controller(col); c.setStage('adult'); c.teleport(0, 28.5, Math.PI); const apex = 5.7 ** 2 / (2 * 15.5); assert.ok(apex < up); run(c, 0.1, { x: 0, z: -1 }); c.update(H, { x: 0, z: -1 }, { ...none, jump: true, jumpPressed: true }); run(c, 1, { x: 0, z: -1 }, { ...none, jump: true }); assert.ok(Math.abs(c.pos.y - (y + up)) < 0.02);
});
test('the old town has a real edge: the wall, on every side; its gates open once the years have passed', () => { for (const [x, z] of [[0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7], [0.7, 0.7]]) { const c = spawn('adult', x ? x * 174 : 0, z ? z * 174 : 0); for (let i = 0; i < 6 / H; i++) c.update(H, { x, z }, { ...none, sprint: true, jump: true, jumpPressed: i % 40 === 0 }); assert.ok(Math.max(Math.abs(c.pos.x), Math.abs(c.pos.z)) < HALF + 0.5); } });
test('results do not depend on frame rate', () => { const ends = [30, 60, 144].map((f) => { const c = spawn('adult', 0, 30, 0); for (let i = 0; i < 1.5 * f; i++) c.update(1 / f, { x: 1, z: 0 }, none); return c.pos.x; }); assert.ok(Math.max(...ends) - Math.min(...ends) < 0.15, ends.join()); });
