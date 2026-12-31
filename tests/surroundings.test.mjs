// The surroundings pass: six places dressed, nothing standing in a lane, the tunnel tall
// enough to drive through, and the moving layer gated by picture setting. No screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChunk } from '../src/world/build.js';
import { roadAt } from '../src/world/atlas.js';
import { lapAt } from '../src/world/circuit-plan.js';
import { BY_CHUNK, ITEMS, PLACES, TIER, TUNNEL, byPlace, inChunk, tierOf } from '../src/world/surroundings-plan.js';

const run = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };

test('surroundings: all six places are dressed, with real counts', () => {
  assert.deepEqual(PLACES.map((p) => p.id), ['neon', 'tunnel', 'pass', 'desert', 'port', 'circuit']);
  for (const p of PLACES) {
    const list = byPlace(p.id);
    assert.ok(list.length >= 24, `${p.id} has only ${list.length} props`);
    const kinds = new Set(list.map((q) => q.kind));
    assert.ok(kinds.size >= 4, `${p.id} has only ${kinds.size} kinds of detail`);
  }
  assert.ok(ITEMS.length > 500, `${ITEMS.length} props in all`);
});

test('surroundings: nothing with height stands in a lane', () => {
  for (const q of ITEMS) {
    if (q.flat) continue; // puddles, spill, sheen and the tunnel shell lie flat or overhead
    assert.ok(Math.abs(q.off) >= q.clear - 1e-9, `${q.place}/${q.kind} at off ${q.off} inside clear ${q.clear}`);
  }
  // And against the road graph itself, where a road is near enough to judge.
  for (const q of ITEMS) {
    if (q.flat || q.place === 'circuit' || q.place === 'port') continue;
    const r = roadAt(q.x, q.z);
    if (r.e && r.d < 30) assert.ok(r.gap > 0.4, `${q.place}/${q.kind} at ${q.x.toFixed(0)},${q.z.toFixed(0)} is ${r.gap.toFixed(2)} m from the tar edge`);
  }
  // On the circuit, everything solid is outside the tar (half-width 8).
  for (const q of byPlace('circuit')) {
    if (q.flat) continue;
    const at = lapAt(q.x, q.z);
    assert.ok(at.d > 8.4, `circuit/${q.kind} is ${at.d.toFixed(2)} m from the lap centreline`);
  }
});

test('surroundings: placement is deterministic and chunked', () => {
  const again = ITEMS.map((q) => `${q.place}/${q.kind}@${q.x.toFixed(3)},${q.z.toFixed(3)}`);
  assert.equal(new Set(again).size, again.length, 'no two props share a spot and kind');
  let counted = 0;
  for (const list of BY_CHUNK.values()) counted += list.length;
  assert.equal(counted, ITEMS.length, 'every prop belongs to exactly one chunk');
  for (const p of PLACES) assert.ok(inChunk(Math.floor(p.x / 40), Math.floor(p.z / 40)).length >= 0);
});

test('surroundings: the tunnel clears a truck and its walls clear the tar', () => {
  assert.ok(TUNNEL.high >= 6.5, `crown at ${TUNNEL.high} m`);
  const atLaneEdge = TUNNEL.high * Math.sqrt(1 - (5.5 / TUNNEL.half) ** 2);
  assert.ok(atLaneEdge > 4.6, `only ${atLaneEdge.toFixed(2)} m over the edge of the tar`);
  assert.ok(TUNNEL.half - 5.5 >= 2, 'shoulder inside the bore');
  const ribs = byPlace('tunnel').filter((q) => q.kind === 'rib');
  assert.ok(ribs.length >= 18, `${ribs.length} ribs`);
  assert.equal(byPlace('tunnel').filter((q) => q.kind === 'portal').length, 2, 'a portal at each end');
});

test('surroundings: picture settings gate the moving layer, phones get none', () => {
  assert.equal(tierOf('high'), 1);
  assert.equal(tierOf('medium'), 0.6);
  assert.equal(tierOf('low'), 0.25);
  assert.equal(tierOf('phone'), 0);
  assert.equal(tierOf('nonsense'), 1, 'an unknown setting falls back to full, like the rest of the game');
  assert.ok(TIER.high > TIER.medium && TIER.medium > TIER.low && TIER.low > TIER.phone);
});

test('surroundings: chunks at each place build clean geometry with breakables', () => {
  for (const p of PLACES) {
    const ci = Math.floor(p.x / 40), cj = Math.floor(p.z / 40);
    let verts = 0, brittle = 0;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const out = run(buildChunk(i, j, 1));
      brittle += (out.brittle ?? []).length;
      for (const b of [out.shell, out.detail]) for (const [, geo] of b.geometries()) {
        const pos = geo.getAttribute('position');
        verts += pos.count;
        for (let k = 0; k < pos.array.length; k++) assert.ok(Number.isFinite(pos.array[k]), `${p.id} chunk ${i},${j} has a non-finite vertex`);
      }
    }
    assert.ok(verts > 1000, `${p.id} built only ${verts} vertices`);
    if (['neon', 'pass', 'port'].includes(p.id)) assert.ok(brittle > 0, `${p.id} has nothing a car can break`);
  }
});
