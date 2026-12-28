import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BREEDS, Beasts, HOMES, KINDS, breedOf } from '../src/world/beasts.js';
import { BEACHED, REEF, SWIMMERS, SeaLife, company } from '../src/world/sea-life.js';
import { SEA, shore } from '../src/world/atlas.js';
import { groundHeight } from '../src/world/layout.js';
import { blackbody, glow } from '../src/world/heat.js';

const packs = ['land', 'sea'].map((n) => { const b = readFileSync(new URL(`../public/models/beasts/${n}.glb`, import.meta.url)), l = b.readUInt32LE(12); return { b, at: 28 + l, list: JSON.parse(b.subarray(20, 20 + l).toString()).asset.extras.beasts }; });
const file = (k) => { const P = packs.find((p) => p.list[k]); return P && P.b.subarray(P.at + P.list[k][0], P.at + P.list[k][0] + P.list[k][1]); };
test('every animal has been sculpted, near and far, and hangs together', () => {
  for (const k of new Set([...Object.keys(KINDS), ...BREEDS.map((b) => `horse${b[1]}`), ...Object.keys(SWIMMERS), ...Object.keys(BEACHED)])) {
    const b = file(k); assert.ok(b, k); const l = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + l).toString()); assert.equal(h.lod.length, 2, k); assert.ok(h.lod[1].i < h.lod[0].i * 0.45, `${k}: the far one is much simpler`); assert.ok(h.lod[0].i / 3 < 14000, k);
    for (const q of h.lod) { const at = 4 + l + q.idx, idx = new Uint16Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + q.i * 2)); assert.ok(idx.every((v) => v < q.n), k); }
  }
});
test('thirty breeds of horse, all different, and all of them live somewhere', () => {
  assert.equal(BREEDS.length, 30); assert.equal(new Set(BREEDS.map((b) => b[0])).size, 30); const met = new Set(); for (const h of HOMES) if (h.kind === 'horse') for (let i = 0; i < h.n; i++) met.add(breedOf((h.from ?? 0) + i)[0]); assert.equal(met.size, 30);
  const B = new Beasts(null), h = HOMES.find((q) => q.kind === 'horse'); B.update(1, { pos: { x: h.x, y: 0, z: h.z }, v: 0, still: 0, hour: 10 }); const horses = B.list.filter((q) => q.kind === 'horse'); assert.ok(horses.length >= 8); assert.ok(horses.every((q) => q.breed && q.k === q.breed[2]));
});
test('deer keep away from whoever walks up to them', () => {
  const h = HOMES.find((q) => q.kind === 'deer'), B = new Beasts(null), w = { pos: { x: h.x, y: 0, z: h.z }, v: 0, still: 0, hour: 10 }; B.update(1, w); const q = B.list.find((d) => d.kind === 'deer'); assert.ok(q); const at = { x: q.pos.x - 5, y: 0, z: q.pos.z }; for (let i = 0; i < 180; i++) B.update(1 / 60, { ...w, pos: at, v: 3 }); assert.ok(Math.hypot(q.pos.x - at.x, q.pos.z - at.z) > 12);
});
test('the sea has its people: in deep enough water, above the bed, the same at the same hour', () => {
  const S = new SeaLife(groundHeight), eye = { x: 0, y: 2, z: 340 }, seen = new Set(); let leapt = 0; for (let t = 0; t < 60; t += 0.5) for (const q of S.update(t, eye)) { seen.add(q.kind); if (q.sand) { assert.ok(shore(q.pos.x, q.pos.z) > -8); continue; } assert.ok(shore(q.pos.x, q.pos.z) <= -11, q.kind); assert.ok(q.pos.y > groundHeight(q.pos.x, q.pos.z), q.kind); if (q.kind === 'dolphin' && q.pos.y > SEA + 0.6) leapt++; if (['clownfish', 'manta', 'jellyfish'].includes(q.kind)) assert.ok(q.pos.y < SEA); }
  for (const [k] of REEF) assert.ok(seen.has(k), k); for (let t = 0; t < 9; t += 3) for (const q of S.update(t, { x: 12, y: 0, z: 318 })) seen.add(q.kind); assert.ok(seen.has('crab') && seen.has('starfish')); assert.ok(leapt > 0); const a = JSON.stringify(S.update(33, eye)), b = JSON.stringify(new SeaLife(groundHeight).update(33, eye)); assert.equal(a, b); assert.equal(S.update(10, { x: 720, y: 0, z: -1500 }).length, 0); const kinds = new Set(); for (let i = -20; i < 40; i++) for (let j = 4; j < 13; j++) { const c = company(i, j); if (c) kinds.add(c[0]); } assert.ok(kinds.size >= 7);
});
test('hot things have the colour of their temperature', () => {
  const a = blackbody(1500), b = blackbody(6500), c = blackbody(12000); assert.ok(a.r === 1 && a.b < 0.1); assert.ok(Math.min(b.r, b.g, b.b) > 0.98); assert.ok(c.b === 1 && c.r < 0.8); assert.ok(glow(2300) > glow(1900) * 2);
});
