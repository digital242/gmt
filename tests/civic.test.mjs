// The fire station and the hospital on paper: every door is in a wall, every room can be walked into from the street, and nothing stands in a doorway.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAYS, FIRE, HOSPITAL } from '../src/world/civic-plan.js';

const R = 0.28, STEP = 0.2;
/** Everywhere somebody can get to on foot from the pavement, on a grid. */
function walked(P) {
  const nx = Math.round(P.w / STEP), nz = Math.round(P.d / STEP) + 10, shut = new Uint8Array(nx * nz), at = (i, j) => j * nx + i, X = (i) => -P.w / 2 + (i + 0.5) * STEP, Z = (j) => -P.d / 2 + (j + 0.5) * STEP;
  for (const [x0, y0, z0, x1, y1, z1] of P.solids) { if (y0 > 1.7 || y1 < 0.3) continue; for (let i = Math.max(0, Math.ceil((x0 - R + P.w / 2) / STEP - 0.5)); i < nx && X(i) < x1 + R; i++) for (let j = Math.max(0, Math.ceil((z0 - R + P.d / 2) / STEP - 0.5)); j < nz && Z(j) < z1 + R; j++) shut[at(i, j)] = 1; }
  const seen = new Uint8Array(nx * nz), L = [at(nx >> 1, nz - 2)]; seen[L[0]] = 1; while (L.length) { const c = L.pop(), i = c % nx, j = (c - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const k = at(u, v); if (!seen[k] && !shut[k]) { seen[k] = 1; L.push(k); } } }
  return (r) => { let n = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (X(i) > r.x0 && X(i) < r.x1 && Z(j) > r.z0 && Z(j) < r.z1 && seen[at(i, j)]) n++; return n * STEP * STEP; };
}
for (const P of [FIRE, HOSPITAL]) {
  test(`${P.kind}: every door is in a wall, and the plot holds it all`, () => { assert.deepEqual(P.doors.filter((d) => !d.used), []); for (const r of P.rooms) assert.ok(r.x0 >= -P.w / 2 && r.x1 <= P.w / 2 && r.z0 >= -P.d / 2 && r.z1 <= P.d / 2 && r.x1 > r.x0 && r.z1 > r.z0, `${r.n} ${r.t}`); });
  test(`${P.kind}: rooms do not lie over each other`, () => { for (const [i, a] of P.rooms.entries()) for (const b of P.rooms.slice(i + 1)) assert.ok(!(a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.z0 < b.z1 - 0.01 && a.z1 > b.z0 + 0.01), `${a.n || a.t} and ${b.n || b.t}`); });
  test(`${P.kind}: one can walk from the street into every room`, () => { const area = walked(P), bad = P.rooms.map((r) => [r.n || r.t, +area(r).toFixed(1), +((r.x1 - r.x0) * (r.z1 - r.z0)).toFixed(1)]).filter(([, a, all]) => a < Math.min(0.8, all * 0.1)); assert.deepEqual(bad, []); });
  test(`${P.kind}: every room has light and most have something in them`, () => { for (const [i, r] of P.rooms.entries()) { assert.ok(P.lamps.some(([x, , z]) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1), r.n); if (r.t !== 'hall') assert.ok(P.things.some((t) => t.r === i), `${r.n} is empty`); } });
}
test('three engines stand in the bays without touching a wall', () => { for (const b of BAYS) for (const [x0, y0, z0, x1, , z1] of FIRE.solids) if (y0 < 3) assert.ok(x1 < b.x - 1.3 || x0 > b.x + 1.3 || z1 < b.z - 3.7 || z0 > b.z + 3.7, `${b.x} ${x0} ${z0}`); });
test('an engine can drive out of every bay, and in again from behind', () => { for (const b of BAYS) for (const z of [15, -5.4]) for (const [x0, y0, z0, x1, , z1] of FIRE.solids) if (y0 < 3.4 && Math.abs((z0 + z1) / 2 - z) < 1) assert.ok(x1 < b.x - 1.9 || x0 > b.x + 1.9, `${b.x} at ${z}: ${x0} to ${x1}`); });
