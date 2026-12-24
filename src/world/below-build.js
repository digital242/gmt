// Builds Diya Ghat, the first district of Neeche, in the same way and the same coordinates as the streets above it:
// a generator per chunk, plus one for the way down (the hall behind the stepwell door, and the shaft with its long stair).
import { hash2, makeRng } from '../core/math.js';
import { Batch, Wall } from './batch.js';
import { AFLOAT, BRIDGES, C, CANAL, CAUSE, FLIGHT, FLIGHTS, FLOOR, GATE, GHAT, HALL, LAKE, LAMPS, LANTERNS, MOORED, NEON, RIM, SIDES, SPIRAL, STACKS, STALLS, STEP, SUMP, TIER, TOWER, WINCH, rect, ring, roofAt, spot } from './below-plan.js';
import { chhatri, grip, mul, prop, solid } from './build.js';
import { RIVERGATE } from './deep-plan.js';
import { CHUNK } from './layout.js';

const ROCK = 0x8a6d58, STONE = 0xc09a72, TRIM = 0xe0c79c, WOOD = 0x5a3a24, IRON = 0x2c2a2a, TIN = [0x6d7f82, 0x8a5a3c, 0x54706c, 0x7d6a58], DYES = [0xc23b22, 0xe08a1c, 0x1f8f80, 0x8c2f5e, 0x2f5f8c, 0xe8dcc0], EDGE = RIM[3];
/** The chunks that have anything of the cavern in them. */
export const BELOW = []; for (let i = -3; i <= 2; i++) for (let j = -4; j <= 1; j++) BELOW.push([i, j]);
const fresh = () => ({ shell: new Batch(), detail: new Batch(), boxes: [], signs: [], halos: [] });
/** Colours brighter than white, for things that are themselves alight. */
export const MOOD = { dim: 1 }; // a street whose wires are dead: 0.03
export const lit = (batch, m, k, draw) => { const p = batch.part(m), n = p.col.length; draw(); for (let i = n; i < p.col.length; i++) p.col[i] *= k * MOOD.dim; };
const sheer = (out) => { out.boxes.at(-1).sheer = true; };

export function* buildBelow(ci, cj) {
  const out = fresh(), X0 = ci * CHUNK, Z0 = cj * CHUNK, X1 = X0 + CHUNK, Z1 = Z0 + CHUNK, S = out.shell, D = out.detail, mine = (x, z) => x >= X0 && x < X1 && z >= Z0 && z < Z1;
  const cut = (r) => { const q = { x0: Math.max(r.x0, X0), x1: Math.min(r.x1, X1), z0: Math.max(r.z0, Z0), z1: Math.min(r.z1, Z1) }; return q.x1 - q.x0 > 0.001 && q.z1 - q.z0 > 0.001 ? q : null; };
  /** A block of stone, split along the chunk seams. top: another surface for the part people walk on. */
  const slab = (r, y0, y1, hex, { skip = 'b', top = 'stone', hard = true, from = y0, ao = 0.62, m = 'stone' } = {}) => {
    const q = cut(r); if (!q) return; const seam = (q.x0 > r.x0 ? 'w' : '') + (q.x1 < r.x1 ? 'e' : '') + (q.z0 > r.z0 ? 'n' : '') + (q.z1 < r.z1 ? 's' : '');
    S.box(m, q.x0, y0, q.z0, q.x1, y1, q.z1, hex, { skip: skip + seam + 't', ao }); if (!skip.includes('t')) S.poly(top, [[q.x0, y1, q.z1], [q.x1, y1, q.z1], [q.x1, y1, q.z0], [q.x0, y1, q.z0]], [0, 1, 0], hex); if (hard) solid(out, q.x0, from, q.z0, q.x1, y1, q.z1);
  };
  const sides = (l0, l1, wide) => [['E', rect('E', l0, l1, -wide, wide)], ['W', rect('W', l0, l1, -wide, wide)], ...['N', 'S'].flatMap((s) => [[s, rect(s, l0, l1, -l0, -CANAL), 1], [s, rect(s, l0, l1, CANAL, l0), 1]])], INNER = { E: 'w', W: 'e', N: 's', S: 'n' };
  const keep = (...f) => 'nsewtb'.split('').filter((c) => !f.includes(c)).join('');

  // The terraces, cut through by the river, and the bathing steps that go down into the lake.
  TIER.forEach((y, t) => { for (const [s, r, ns] of sides(RIM[t], RIM[t + 1], RIM[t + 1])) slab(r, ns ? LAKE.bed : y - 4.2, y, [0xb49070, 0xa9866a, 0x9c7c64][t], { top: 'flag', from: LAKE.bed - 1, skip: keep('t', INNER[s], ...(ns ? ['e', 'w'] : [])) }); });
  for (let k = 1; k <= GHAT.n; k++) { const y = TIER[0] - k * GHAT.rise, l = RIM[0] - k * STEP; for (const [s, r, ns] of sides(l, l + STEP, l + STEP)) slab(r, k === GHAT.n ? LAKE.bed : y - GHAT.rise - 0.02, y, k % 2 ? 0xb8916c : 0xa98360, { from: LAKE.bed - 1, skip: keep('t', INNER[s], ...(ns && k > 9 ? ['e', 'w'] : ns ? ['e', 'w'] : [])) }); }
  { const q = cut({ x0: C.x - RIM[0], x1: C.x + RIM[0], z0: C.z - EDGE, z1: C.z + EDGE }); if (q) S.poly('stone', [[q.x0, LAKE.bed, q.z1], [q.x1, LAKE.bed, q.z1], [q.x1, LAKE.bed, q.z0], [q.x0, LAKE.bed, q.z0]], [0, 1, 0], 0x4f6a60, 0.6); }
  yield;
  // Water: the lake round the tower, and the river north and south of it.
  { const half = 28, p = S.part('lake'), put = (r) => { const q = cut(r); if (!q) return; const nx = Math.ceil((q.x1 - q.x0) / 4), nz = Math.ceil((q.z1 - q.z0) / 4), b = p.pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = q.x0 + ((q.x1 - q.x0) * i) / nx, z = q.z0 + ((q.z1 - q.z0) * j) / nz; p.pos.push(x, LAKE.level, z); p.nor.push(0, 1, 0); p.uv.push(x, z); p.col.push(1, 1, 1); if (i < nx && j < nz) { const k = b + j * (nx + 1) + i; p.idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } };
    for (const s of ['E', 'W']) put(rect(s, TOWER.out, half, -half, half)); for (const s of ['N', 'S']) { put(rect(s, TOWER.out, half, -TOWER.out, TOWER.out)); put(rect(s, half, EDGE, -CANAL, CANAL)); } }

  // Low carved parapets along the edge of the upper terraces and over the river, open where the stairs arrive.
  const wall = (side, l, a, b, y, holes) => { let u = a; for (const [h0, h1] of [...holes, [b, b]].sort((p, q) => p[0] - q[0])) { if (h0 - u > 0.4) { const r = rect(side, l, l + 0.26, u, h0); slab(r, y, y + 0.72, 0xc4a074, { ao: 0.8 }); const c = rect(side, l - 0.05, l + 0.31, u, h0); slab(c, y + 0.72, y + 0.82, TRIM, { hard: false }); } u = Math.max(u, h1); } };
  for (const t of [1, 2]) for (const s of ['E', 'W', 'N', 'S']) wall(s, RIM[t], -RIM[t], RIM[t], TIER[t], [...FLIGHTS.filter((f) => f.t === t - 1 && f.side === s).map((f) => [f.u - f.half, f.u + f.half]), ...(s === 'N' || s === 'S' ? [[-CANAL, CANAL]] : [])]);
  TIER.forEach((y, t) => { const [, a, b] = BRIDGES[t]; for (const e of [-1, 1]) for (const s of [-1, 1]) { const x = e > 0 ? [CANAL, CANAL + 0.26] : [-CANAL - 0.26, -CANAL], z = (l) => C.z + s * l; for (const [l0, l1] of [[RIM[t] + (t ? 0 : 0.4), a], [b, RIM[t + 1]]]) if (l1 - l0 > 0.5) slab({ x0: x[0], x1: x[1], z0: Math.min(z(l0), z(l1)), z1: Math.max(z(l0), z(l1)) }, y, y + 0.8, 0xc4a074, { ao: 0.8 }); } });
  // Bridges, on pointed arches.
  for (const [t, a, b] of BRIDGES) for (const s of [-1, 1]) {
    const y = TIER[t], z0 = C.z + Math.min(s * a, s * b), z1 = C.z + Math.max(s * a, s * b), w = CANAL + 0.05; slab({ x0: -w, x1: w, z0, z1 }, y - 0.5, y, 0xc09a72, { skip: '', top: 'flag' });
    for (const [q0, q1] of [[z0, z0 + 0.24], [z1 - 0.24, z1]]) { slab({ x0: -w, x1: w, z0: q0, z1: q1 }, y, y + 0.72, 0xc9a67c, { ao: 0.8 }); slab({ x0: -w, x1: w, z0: q0 - 0.05, z1: q1 + 0.05 }, y + 0.72, y + 0.82, TRIM, { hard: false }); }
    if (mine(-0.01, (z0 + z1) / 2) || mine(0.01, (z0 + z1) / 2)) for (const f of ['N', 'S']) { const v = new Wall(S, f, -w, w, z0 + 0.3, z1 - 0.3), N = 12, drop = t ? 2.6 : 1.1, half = mine(-0.01, z0 + 1); for (let i = 0; i < N; i++) { const h = (k) => y - 0.5 - drop * Math.pow(Math.abs(k / N - 0.5) * 2, 2.2), u = (k) => (k / N) * 2 * w; if (half) v.quad('stone', [[u(i), h(i), 0], [u(i + 1), h(i + 1), 0], [u(i + 1), y - 0.5, 0], [u(i), y - 0.5, 0]], 0xb08a64, 0.8); } }
  }
  yield;
  // Stairs from terrace to terrace.
  for (const f of FLIGHTS) { const top = RIM[f.t + 1], y = TIER[f.t]; for (let i = 0; i < FLIGHT.n; i++) { const l = top - FLIGHT.run + i * STEP; slab(rect(f.side, l, l + STEP, f.u - f.half, f.u + f.half), y - 0.05, y + ((i + 1) * (TIER[f.t + 1] - y)) / FLIGHT.n, i % 2 ? 0xbd9670 : 0xad8662, { from: y - 1 }); }
    for (const e of [-1, 1]) for (let i = 0; i < FLIGHT.n; i += 4) { const l = top - FLIGHT.run + i * STEP, u = f.u + e * (f.half + 0.12), h = y + ((i + 4) * 4) / FLIGHT.n + 0.35; slab(rect(f.side, l, l + 4 * STEP, u - 0.13, u + 0.13), y - 0.05, h, 0xc4a074, { from: y - 1 }); } }
  // The causeway to the water gate, and the wheel that opens it.
  slab(CAUSE, LAKE.bed, CAUSE.y, 0xb8916c, { top: 'flag', from: LAKE.bed - 1 }); for (const z of [CAUSE.z0, CAUSE.z1 - 0.18]) for (let x = CAUSE.x0 + 2.2; x < CAUSE.x1 - 0.5; x += 2.6) if (Math.abs(x - WINCH.x) > 1.1 || z < C.z) slab({ x0: x, x1: x + 0.3, z0: z, z1: z + 0.18 }, CAUSE.y, CAUSE.y + 0.5, TRIM);
  tower(out, cut, mine); yield;

  for (const s of STACKS) if (mine(s.cx, s.cz)) { stack(out, s); yield; }
  for (const p of STALLS) if (mine(p.x, p.z)) prop(out, p, 1);
  for (const s of [-1, 1]) for (const e of [-1, 1]) if (mine(C.x + s * 32.3, C.z + e * 32.3)) chhatri(out, C.x + s * 32.3, TIER[0], C.z + e * 32.3, 1.3, TRIM, 0xb0704a);
  for (const b of MOORED) if (mine(b.x, b.z)) boat(out, b);
  yield;
  for (const l of LAMPS) if (mine(l.x, l.z) && l.y < -13 && ring(l.x, l.z) > TOWER.out) lamp(out, l);
  for (const l of LANTERNS) if (mine(l.x, l.z)) { const r = 0.42 * l.s; S.rod('dark', [l.x, l.y + r * 1.8, l.z], [l.x, l.top + 1, l.z], 0.012, 0x1c1512, 3); lantern(S, l.x, l.y, l.z, r, l.c, 1.7, 8); out.halos.push([l.x, l.y + r * 0.8, l.z, l.c, r * 8, 0.42]); }
  for (const q of AFLOAT) if (mine(q.x, q.z)) { D.lathe('clay', q.x, LAKE.level - 0.02, q.z, [[0.05, 0], [0.15, 0.04], [0.17, 0.09]], 0x9c4f2e, 8); lit(D, 'glow', 1.8, () => D.lathe('glow', q.x, LAKE.level + 0.06, q.z, [[0.03, 0], [0.028, 0.05], [0, 0.13]], 0xffb84d, 5)); out.halos.push([q.x, LAKE.level + 0.12, q.z, 0xffa53c, 0.9, 0.8]); }
  yield; rock(out, X0, Z0, mine, cut); return out;
}

/** A paper lantern: brightest round its middle, with a dark cap. */
export function lantern(B, x, y, z, r, c, k = 1.6, n = 12) { lit(B, 'glow', k, () => B.lathe('glow', x, y, z, [[r * 0.45, 0], [r * 0.9, r * 0.35], [r, r * 0.8], [r * 0.9, r * 1.25], [r * 0.45, r * 1.6]], c, n, 0.7)); B.lathe('dark', x, y + r * 1.58, z, [[r * 0.5, 0], [r * 0.3, r * 0.14], [0, r * 0.2]], 0x1c1512, 8); }
export function lamp(out, l) {
  const D = out.detail, r = l.kind === 'chain' ? 0.36 : 0.19;
  if (l.kind === 'teal') { out.halos.push([l.x, l.y, l.z, l.c, 5, 0.5]); return; } if (l.kind === 'none') return;
  if (l.kind === 'diya') { D.lathe('clay', l.x, l.y - 0.44, l.z, [[0.06, 0], [0.16, 0.05], [0.18, 0.1]], 0x9c4f2e, 8); lit(D, 'glow', 2, () => D.lathe('glow', l.x, l.y - 0.36, l.z, [[0.03, 0], [0.03, 0.06], [0, 0.16]], 0xffb84d, 5)); out.halos.push([l.x, l.y - 0.28, l.z, l.c, 0.9, 0.8]); return; }
  lantern(D, l.x, l.y - 0.15, l.z, r, l.c, 2); out.halos.push([l.x, l.y, l.z, l.c, r * 9, 0.6]);
  if (l.kind === 'post') { const y = Math.abs(l.y % 1) < 1 ? l.floor ?? l.y - 3.1 : l.y; D.rod('metal', [l.x + 0.42, y - 0.6, l.z], [l.x + 0.42, l.y + 0.55, l.z], 0.04, IRON, 6); D.rod('metal', [l.x + 0.46, l.y + 0.5, l.z], [l.x - 0.05, l.y + 0.5, l.z], 0.025, IRON, 5); D.rod('dark', [l.x, l.y + 0.5, l.z], [l.x, l.y + 0.15, l.z], 0.01, IRON, 3); solid(out, l.x + 0.36, y - 0.6, l.z - 0.06, l.x + 0.48, l.y + 0.5, l.z + 0.06, true); sheer(out); }
  else if (l.kind === 'hang') D.rod('dark', [l.x, l.y + 0.62, l.z], [l.x, l.y + 0.15, l.z], 0.01, IRON, 3);
}

// ------------------------------------------------------------------ the tower, seen from the city
function tower(out, cut, mine) {
  const { out: R, top } = TOWER, S = out.shell, D = out.detail, box = { E: [C.x + 8, C.x + R, C.z - R, C.z + R], W: [C.x - R, C.x - 8, C.z - R, C.z + R], N: [C.x - R, C.x + R, C.z - R, C.z - 8], S: [C.x - R, C.x + R, C.z + 8, C.z + R] };
  for (const f of ['E', 'W', 'N', 'S']) {
    const [x0, x1, z0, z1] = box[f], w = new Wall(S, f, x0, x1, z0, z1), d = new Wall(D, f, x0, x1, z0, z1), hole = f === 'W' ? { v: GATE.y, w: GATE.half * 2, h: GATE.high } : f === 'E' ? { v: SUMP.lo, w: SUMP.half * 2, h: SUMP.hi - SUMP.lo } : null, here = (u, dd = 0.05) => { const p = w.at(u, 0, dd); return mine(p[0], p[2]); };
    // Split where the chunks meet, so each piece is drawn once.
    const seam = f === 'E' || f === 'W' ? w.len / 2 + (f === 'W' ? 4 : -4) : w.len / 2; // z = -40 on the long sides, x = 0 on the others
    for (const [a, b] of [[0, seam], [seam, w.len]]) { if (!here((a + b) / 2)) continue; if (hole) { const a1 = w.len / 2 - hole.w / 2, b1 = w.len / 2 + hole.w / 2, h = [Math.max(a, Math.min(b, a1)), Math.max(a, Math.min(b, b1)), hole.v, hole.v + hole.h]; w.sheet('stone', a, b, LAKE.bed, top - 3, 0xb08c68, h[1] - h[0] > 0.01 ? h : null); } else w.sheet('stone', a, b, LAKE.bed, top - 3, 0xb08c68); }
    if (hole && here(w.len / 2)) w.gateway(w.len / 2, hole.v, hole.w, hole.h, 1.6, { hex: 0xb08c68, frame: TRIM, border: 0.34, depth: 0.2 });
    // Seven storeys of blind arches, some of them lit, each storey under its own cornice.
    for (let k = 0; k < 7; k++) { const y = -51.6 + k * 5; for (const [a, b] of [[-0.1, seam], [seam, w.len + 0.1]]) if (here((a + b) / 2)) { w.box('stone', a, b, y + 4.1, y + 4.4, 0, 0.34, TRIM, { skip: '' }); w.box('stone', a, b, y + 3.8, y + 4.1, 0, 0.18, 0xc7a27a, { skip: '' }); }
      for (let i = 0; i < 5; i++) { const u = 2.2 + i * 3.7; if (!here(u) || (hole && f === 'W' && !k && i === 2)) continue; const glow = hash2(k * 5 + i, 'EWNS'.indexOf(f), 71) < 0.3; d.arch(u, y + 0.5, 1.9, 2.9, { panel: glow ? 'glow' : 'dark', panelHex: glow ? [0xc8662a, 0xb2391f, 0x1f7f78][(k + i) % 3] : 0x231814, frame: TRIM, depth: 0.16, border: 0.24, mat: 'stone', cusps: 3 }); if (k && !glow) { d.box('stone', u - 1.05, u + 1.05, y + 0.32, y + 0.5, 0, 0.5, TRIM, { skip: '' }); d.box('stone', u - 0.95, u + 0.95, y + 0.5, y + 1.05, 0.38, 0.44, 0xc9a67c); } } }
    for (const u of [0.35, w.len - 0.35]) if (here(u)) w.box('stone', u - 0.35, u + 0.35, LAKE.bed, top - 3, 0, 0.3, 0xc4a074);
  }
}

// ------------------------------------------------------------------ houses on houses
export function stack(out, s, neon = NEON, over = roofAt) {
  const rng = makeRng(s.id, 2, 71), S = out.shell, D = out.detail, along = s.face === 'N' || s.face === 'S'; let push = 0, last = null;
  const rectOf = (front, a, b) => { const r = { x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 }; if (s.face === 'W') r.x0 -= front; if (s.face === 'E') r.x1 += front; if (s.face === 'N') r.z0 -= front; if (s.face === 'S') r.z1 += front; if (along) { r.x0 += a; r.x1 -= b; } else { r.z0 += a; r.z1 -= b; } return r; };
  for (let f = 0; f < s.floors; f++) {
    const y = s.y + f * FLOOR, r = rectOf(push, f ? rng.range(0, 0.2) : 0, f ? rng.range(0, 0.2) : 0), kind = f && rng.chance(0.34) ? 'metal' : rng.chance(0.28) ? 'wood' : 'plaster', hex = kind === 'metal' ? rng.pick(TIN) : kind === 'wood' ? 0x7a5236 : mul(s.skin, 0.8 + rng() * 0.45), w = new Wall(D, s.face, r.x0, r.x1, r.z0, r.z1), sw = new Wall(S, s.face, r.x0, r.x1, r.z0, r.z1), W = w.len;
    S.box(kind === 'metal' ? 'tin' : kind, r.x0, y, r.z0, r.x1, y + FLOOR, r.z1, hex, { ao: f ? 0.85 : 0.6, skip: f ? '' : 'b' }); solid(out, r.x0, y - (f ? 0 : 1), r.z0, r.x1, y + FLOOR, r.z1);
    if (f) { sw.box('wood', -0.04, W + 0.04, y - 0.14, y + 0.08, 0, 0.15, WOOD, { skip: '' }); grip(out, w, 0, W, y + 0.08, 0.15); for (let u = 0.4; u < W; u += 1.3) w.box('wood', u, u + 0.12, y - 0.3, y - 0.1, -0.1, 0.32, WOOD, { skip: '' }); }
    if (!f && s.shop) front(D, out, w, W, y, rng); else {
      const n = Math.max(1, Math.round(W / 2.5)), door = f ? -1 : Math.floor(rng() * n), bay = f && rng.chance(0.4) ? Math.floor(rng() * n) : -1;
      for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * W; if (i === door) { w.arch(u, y, 1.05, 2.2, { panel: 'wood', panelHex: rng.pick([0x2f6a6a, 0x7a3a22, 0x5a3a20]), frame: 0xc7a27a, depth: 0.1, border: 0.16, cusps: 2 }); continue; } if (i === bay) balcony(out, D, w, u, y, rng); else pane(out, D, w, u, y + 0.95, rng, f > 0); }
      if (rng.chance(0.35)) { const u = rng.range(0.3, W - 0.3); D.rod('metal', w.at(u, y - (f ? 0 : 0.2), 0.1), w.at(u, y + FLOOR, 0.1), 0.05, 0x4a4442, 6); }
    }
    // The backs look out over the terrace behind them.
    if (s.t < 2 && f * FLOOR > 2.9) { const b = new Wall(D, { N: 'S', S: 'N', E: 'W', W: 'E' }[s.face], r.x0, r.x1, r.z0, r.z1), n = Math.max(1, Math.round(W / 3)); for (let i = 0; i < n; i++) if (rng.chance(0.62)) pane(out, D, b, ((i + 0.5) / n) * W, y + 0.95, rng, true); b.box('wood', -0.04, W + 0.04, y - 0.12, y + 0.06, 0, 0.12, WOOD, { skip: '' }); }
    last = r; if (push < 0.55) push += rng.range(0, 0.3);
  }
  for (const n of neon) if (n.s === s) { const r = last, w = new Wall(D, s.face, s.x0, s.x1, s.z0, s.z1), css = '#' + n.c.toString(16).padStart(6, '0'); if (MOOD.dim < 1) { const d = n.blade ? 0.62 + n.w / 2 : 0.52; out.signs.push({ text: n.text, at: w.at(n.u, n.y, d), n: n.blade ? w.u : w.n, w: n.w, h: n.h, bg: '#161113', fg: '#4a4040' }); continue; } if (n.blade) { const d = 0.62 + n.w / 2, p = w.at(n.u, n.y, d); out.signs.push({ text: n.text, at: p, n: w.u, w: n.w, h: n.h, neon: css, bg: '#120d10', fg: css }); D.rod('metal', w.at(n.u, n.y + n.h / 2 + 0.05, 0), w.at(n.u, n.y + n.h / 2 + 0.05, d + n.w / 2), 0.025, IRON, 5); out.halos.push([...p, n.c, 2.6, 0.16]); } else { const p = w.at(n.u, n.y, 0.52); out.signs.push({ text: n.text, at: p, n: w.n, w: n.w, h: n.h, neon: css, bg: '#120d10', fg: css }); out.halos.push([...w.at(n.u, n.y, 0.7), n.c, n.w * 1.1, 0.13]); } void r; }
  roof(out, s, last, rng, over);
}
/** A square window: shutters, a lit pane, a cloth, or nothing but the dark. */
function pane(out, D, w, u, v, rng, high) {
  const k = rng(), W = 0.5, H = 1.2, on = k < 0.52, c = on ? rng.pick([0xe08a3a, 0xd9702a, 0xe8a54a, 0x2fa397, 0xc84a2a]) : 0x1d1614;
  const p = [[u - W, v, 0.02], [u + W, v, 0.02], [u + W, v + H, 0.02], [u - W, v + H, 0.02]]; if (on) lit(D, 'glow', 0.95, () => w.quad('glow', p, c, [0.55, 0.55, 1.1, 1.1])); else w.quad('dark', p, c);
  for (const [a, b, e, f] of [[u - W - 0.1, u - W, v, v + H], [u + W, u + W + 0.1, v, v + H], [u - 0.03, u + 0.03, v, v + H]]) w.box('wood', a, b, e, f, 0, 0.08, 0x4a2f1e, { ao: 1 }); w.box('wood', u - W - 0.1, u + W + 0.1, v + H * 0.55, v + H * 0.55 + 0.05, 0, 0.07, 0x4a2f1e, { skip: '' });
  w.box('wood', u - W - 0.16, u + W + 0.16, v - 0.1, v, 0, 0.18, 0x6b4a30, { skip: '' }); w.box('tin', u - W - 0.2, u + W + 0.2, v + H + 0.04, v + H + 0.1, 0, 0.42, rng.pick(TIN), { skip: '' }); if (high) grip(out, w, u - W - 0.16, u + W + 0.16, v, 0.18); grip(out, w, u - W - 0.2, u + W + 0.2, v + H + 0.1, 0.42);
  if (k > 0.8) { const h = rng.range(0.6, 1); w.quad('cloth', [[u - 0.42, v - h, 0.21], [u + 0.42, v - h, 0.21], [u + 0.42, v + 0.02, 0.2], [u - 0.42, v + 0.02, 0.2]], rng.pick(DYES), [0.8, 0.8, 1, 1]); }
}
function balcony(out, D, w, u, y, rng) {
  const h = 1.05, d = 0.95; { const q = w.bounds(u - h, u + h, 0, d); solid(out, q.x0, y - 0.1, q.z0, q.x1, y + 0.08, q.z1, true); } w.box('wood', u - h, u + h, y - 0.1, y + 0.08, 0, d, 0x6b4a30, { skip: '' }); w.box('wood', u - h, u + h, y + 0.95, y + 1.02, d - 0.07, d, 0x4a2f1e, { skip: '' }); for (const e of [-1, 1]) w.box('wood', e < 0 ? u - h : u + h - 0.07, e < 0 ? u - h + 0.07 : u + h, y + 0.95, y + 1.02, 0, d, 0x4a2f1e, { skip: '' }); for (let i = 0; i <= 8; i++) w.box('dark', u - h + 0.02 + i * (h / 4 - 0.008), u - h + 0.06 + i * (h / 4 - 0.008), y + 0.08, y + 0.95, d - 0.06, d - 0.02, 0x3a2c22, { ao: 1 });
  lit(D, 'glow', 1, () => w.quad('glow', [[u - 0.5, y + 0.08, 0.02], [u + 0.5, y + 0.08, 0.02], [u + 0.5, y + 2.1, 0.02], [u - 0.5, y + 2.1, 0.02]], rng.pick([0xd9702a, 0xe08a3a, 0x2fa397]), [0.4, 0.4, 1, 1])); for (const e of [-1, 1]) w.box('wood', u + e * 0.55 - 0.05, u + e * 0.55 + 0.05, y, y + 2.2, 0, 0.09, 0x4a2f1e); w.box('wood', u - 0.6, u + 0.6, y + 2.1, y + 2.2, 0, 0.1, 0x4a2f1e, { skip: '' });
  if (rng.chance(0.6)) w.quad('cloth', [[u - 0.8, y + 0.15, d + 0.02], [u + 0.1, y + 0.15, d + 0.02], [u + 0.1, y + 1, d + 0.03], [u - 0.8, y + 1, d + 0.03]], rng.pick(DYES), [0.75, 0.75, 1, 1]);
}
/** An open shop: a warm room, a counter with things on it, and a sheet of tin over the lot. */
function front(D, out, w, W, y, rng) {
  const a = 0.45, b = W - 0.45, dye = rng.pick(DYES); lit(D, 'glow', 0.8, () => w.quad('glow', [[a, y, 0.03], [b, y, 0.03], [b, y + 2.5, 0.03], [a, y + 2.5, 0.03]], rng.pick([0xc8702e, 0xd98a3e, 0xb85a28]), [0.18, 0.18, 0.95, 0.95])); for (const u of [a, b]) w.box('wood', u - 0.1, u + 0.1, y, y + 2.75, 0, 0.2, WOOD); w.box('wood', a, b, y + 2.5, y + 2.72, 0, 0.18, WOOD, { skip: '' });
  for (let s = 0; s < 3; s++) { const v = y + 0.95 + s * 0.52; w.box('wood', a + 0.1, b - 0.1, v, v + 0.05, 0.04, 0.34, 0x5a3a24, { skip: '' }); for (let u = a + 0.25; u < b - 0.3; u += 0.36) if (rng.chance(0.74)) w.box(rng.chance(0.5) ? 'clay' : 'cloth', u, u + 0.24, v + 0.05, v + rng.range(0.18, 0.42), 0.08, 0.3, rng.pick(DYES), { skip: 'b' }); }
  w.box('wood', a, b, y, y + 0.72, 0.42, 0.62, 0x6b4a30); w.box('cloth', a, b, y + 0.12, y + 0.66, 0.62, 0.64, dye); { const q = w.bounds(a, b, 0, 0.64); solid(out, q.x0, y - 1, q.z0, q.x1, y + 0.72, q.z1, true); } for (let u = a + 0.2; u < b - 0.2; u += 0.5) if (rng.chance(0.7)) D.lathe('clay', ...w.at(u, y + 0.72, 0.52), [[0.08, 0], [0.14, 0.05], [0.09, 0.15], [0, 0.19]], rng.pick([0xd9622b, 0xc9a227, 0x7f9a3a, 0xb8342a, 0xe8dcc0]), 7);
  w.quad('tin', [[a - 0.3, y + 2.62, 1.35], [b + 0.3, y + 2.62, 1.35], [b + 0.3, y + 2.92, 0.05], [a - 0.3, y + 2.92, 0.05]], rng.pick(TIN)); w.quad('tin', [[a - 0.3, y + 2.88, 0.05], [b + 0.3, y + 2.88, 0.05], [b + 0.3, y + 2.58, 1.35], [a - 0.3, y + 2.58, 1.35]], 0x4a4442, 0.7);
}
function roof(out, s, r, rng, over) {
  const D = out.detail, S = out.shell, y = s.y + s.floors * FLOOR, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, d = r.z1 - r.z0, k = rng(), room = over(cx, cz) - y > 4.5;
  for (const [a, b, c, e] of [[r.x0, r.z0, r.x1, r.z0 + 0.14], [r.x0, r.z1 - 0.14, r.x1, r.z1], [r.x0, r.z0, r.x0 + 0.14, r.z1], [r.x1 - 0.14, r.z0, r.x1, r.z1]]) S.box('wood', a, y, b, c, y + 0.16, e, WOOD);
  if (k < 0.4 && w > 4 && d > 4) { const x = cx + rng.range(-0.8, 0.8), z = cz + rng.range(0, 1); D.lathe('tin', x, y, z, [[0.72, 0], [0.72, 1.15], [0.5, 1.35], [0, 1.42]], rng.pick([0x2a5f6a, 0x3a3634, 0x7a5236]), 12, 0.7); solid(out, x - 0.62, y, z - 0.62, x + 0.62, y + 1.3, z + 0.62); }
  else if (k < 0.75 && room && w > 4.4 && d > 4.4) { const x0 = cx - 1.6, x1 = cx + 1.6, z0 = cz - 1.3, z1 = cz + 1.3; for (const x of [x0, x1]) for (const z of [z0, z1]) { D.rod('wood', [x, y, z], [x, y + 2.1, z], 0.05, WOOD, 5); solid(out, x - 0.06, y, z - 0.06, x + 0.06, y + 2.1, z + 0.06, true); } D.box('tin', x0 - 0.3, y + 2.1, z0 - 0.3, x1 + 0.3, y + 2.17, z1 + 0.3, rng.pick(TIN), { skip: '' }); solid(out, x0 - 0.3, y + 2.1, z0 - 0.3, x1 + 0.3, y + 2.17, z1 + 0.3); lantern(D, cx, y + 1.6, cz, 0.15, 0xffb25c, 2); out.halos.push([cx, y + 1.75, cz, 0xffa53c, 1.5, 0.6]); }
  if (rng.chance(0.6)) { const z = r.z0 + 0.5, a = r.x0 + 0.4, b = r.x1 - 0.4; for (const x of [a, b]) D.rod('wood', [x, y, z], [x, y + 1.9, z], 0.035, WOOD); D.rod('dark', [a, y + 1.85, z], [b, y + 1.8, z], 0.008, 0x9a8f80, 3); for (let x = a + 0.3; x < b - 0.8; x += rng.range(0.8, 1.4)) { const q = rng.range(0.5, 0.9), h = rng.range(0.6, 1.2); D.poly('cloth', [[x, y + 1.82 - h, z + 0.05], [x + q, y + 1.82 - h, z - 0.04], [x + q, y + 1.82, z], [x, y + 1.82, z]], [0, 0, 1], rng.pick(DYES), [0.8, 0.8, 1, 1]); } }
  if (rng.chance(0.4)) { const x = r.x1 - 0.7, z = r.z1 - 0.7; D.rod('metal', [x, y, z], [x, y + 2.6, z], 0.03, IRON, 5); for (let i = 0; i < 4; i++) D.rod('metal', [x - 0.5 + i * 0.08, y + 1.7 + i * 0.25, z], [x + 0.5 - i * 0.08, y + 1.7 + i * 0.25, z], 0.012, IRON, 4); }
}
export function boat(out, b) {
  const S = Math.sin(b.yaw), K = Math.cos(b.yaw), D = out.detail, L = 2.5, y = LAKE.level - 0.28, N = 8, hull = (t, v) => { const q = Math.max(0.03, Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.6), 0.75)) * (0.52 + v * 0.26), up = v * 0.52 + Math.abs(t) ** 3 * 0.34; return [q, up]; }, P = (a, h, l) => [b.x + a * K + l * S, y + h, b.z - a * S + l * K];
  for (let i = 0; i < N; i++) { const t0 = -1 + (2 * i) / N, t1 = -1 + (2 * (i + 1)) / N; for (const s of [-1, 1]) { const [a0, u0] = hull(t0, 0), [a1, u1] = hull(t0, 1), [b0, v0] = hull(t1, 0), [b1, v1] = hull(t1, 1), out4 = [P(s * a0, u0, t0 * L), P(s * b0, v0, t1 * L), P(s * b1, v1, t1 * L), P(s * a1, u1, t0 * L)], n = [s * K, 0.15, -s * S]; D.poly('wood', s > 0 ? [...out4].reverse() : out4, n, 0x7a4a2c, [0.7, 0.7, 1, 1]); D.poly('wood', s > 0 ? out4 : [...out4].reverse(), n.map((v) => -v), 0x5a3a24, [0.6, 0.6, 1, 1]); D.rod('wood', P(s * a1, u1, t0 * L), P(s * b1, v1, t1 * L), 0.035, 0xb5432a, 5); } const [a, u] = hull(t0, 0), [c, v] = hull(t1, 0); D.poly('wood', [P(-a, u + 0.06, t0 * L), P(a, u + 0.06, t0 * L), P(c, v + 0.06, t1 * L), P(-c, v + 0.06, t1 * L)].reverse(), [0, 1, 0], 0x6b4a30); }
  for (const t of [-0.45, 0.35]) { const [a, u] = hull(t, 0.8), q = [P(-a, u, t * L - 0.15), P(a, u, t * L - 0.15), P(a, u, t * L + 0.15), P(-a, u, t * L + 0.15)].reverse(); D.poly('wood', q, [0, 1, 0], 0x9a6a42); } D.rod('wood', P(0.3, 0.5, -1.2), P(0.55, 0.62, 1.7), 0.03, 0x9a6a42, 5);
  { const p = P(0, 0, 2.1); D.rod('metal', [p[0], y + 0.6, p[2]], [p[0], y + 1.5, p[2]], 0.02, IRON, 4); lantern(D, p[0], y + 1.42, p[2], 0.13, 0xffb25c, 2); out.halos.push([p[0], y + 1.52, p[2], 0xffa53c, 1.4, 0.7]); }
  const ex = Math.abs(0.55 * K) + Math.abs(1.9 * S), ez = Math.abs(0.55 * S) + Math.abs(1.9 * K); solid(out, b.x - ex, LAKE.level - 0.7, b.z - ez, b.x + ex, y + 0.12, b.z + ez, true);
}

// ------------------------------------------------------------------ the rock itself, and the two barred arches the river uses
function rock(out, X0, Z0, mine, cut) {
  const p = out.shell.part('rock'), n = 10, d = CHUNK / n, h = (x, z) => roofAt(x, z) + (hash2(x * 3, z * 3, 21) - 0.5) * 1.3, lim = EDGE + 3, col = (k) => { const c = 0.32 + 0.16 * hash2(k, 7, 3); p.col.push(c, c * 0.8, c * 0.66); };
  const idx = new Map(), at = (i, j) => { const k = i * 20 + j; if (idx.has(k)) return idx.get(k); const x = X0 + i * d, z = Z0 + j * d, a = h(x + 1, z) - h(x - 1, z), b = h(x, z + 1) - h(x, z - 1), l = Math.hypot(a, 2, b), q = p.pos.length / 3; p.pos.push(x, h(x, z), z); p.nor.push(a / l, -2 / l, b / l); p.uv.push(x / 9, z / 9); col(x * 17 + z); idx.set(k, q); return q; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = X0 + i * d, z = Z0 + j * d; if (Math.max(ring(x, z), ring(x + d, z), ring(x, z + d), ring(x + d, z + d)) <= 8.5 || ring(x + d / 2, z + d / 2) > lim) continue; const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), e = at(i + 1, j + 1); p.idx.push(a, b, c, b, e, c); }
  // Stone teeth.
  const rng = makeRng(X0, Z0, 87); for (let i = 0; i < 9; i++) { const x = X0 + rng() * CHUNK, z = Z0 + rng() * CHUNK, L = ring(x, z); if (L < 13 || L > 84) continue; const s = rng.range(0.6, 1.6), len = rng.range(1.5, 4.5) * s; out.shell.lathe('rock', x, roofAt(x, z) + 0.6, z, [[0.02, -len], [0.16 * s, -len * 0.6], [0.45 * s, -len * 0.25], [1.1 * s, 0.6]], 0x6e5648, 7, 0.7); }
  // The sides of the cavern.
  for (const f of ['E', 'W', 'N', 'S']) for (let u = -EDGE - 2; u < EDGE + 2; u += 4) {
    const s = { E: -1, W: 1, N: 1, S: -1 }[f], river = (f === 'N' || f === 'S') && Math.abs(u + 2) < 6.1, P = (q, v) => { const l = EDGE + 0.4 + hash2(q, v * 3, 31) * 1.8, [x, z] = spot(f, l, q); return [x, v, z]; }; const m = spot(f, EDGE - 0.1, Math.max(-EDGE + 0.1, Math.min(EDGE - 0.1, u + 2))); if (!mine(...m) || river) continue;
    for (let v = -47; v < -23; v += 4) { const q = s > 0 !== (f === 'E' || f === 'W') ? [P(u, v), P(u + 4, v), P(u + 4, v + 4), P(u, v + 4)] : [P(u + 4, v), P(u, v), P(u, v + 4), P(u + 4, v + 4)], nn = { E: [-1, 0, 0], W: [1, 0, 0], N: [0, 0, 1], S: [0, 0, -1] }[f], e1 = q[1].map((c, i) => c - q[0][i]), e2 = q[2].map((c, i) => c - q[0][i]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], ln = Math.hypot(...cr) || 1, good = cr[0] * nn[0] + cr[2] * nn[2] > 0, pts = good ? q : [q[1], q[0], q[3], q[2]]; out.shell.poly('rock', pts, cr.map((c) => (c / ln) * (good ? 1 : -1)), 0x6e5648, 0.8 + 0.3 * hash2(u, v, 5)); }
  }
  for (const f of ['E', 'W', 'S']) { const q = cut(rect(f, EDGE, EDGE + 1.5, -EDGE - 1.5, EDGE + 1.5)); if (q) { solid(out, q.x0, LAKE.bed - 1, q.z0, q.x1, -18, q.z1); sheer(out); } }
  // The north side has two ways through it: the river's arch, and a door at the head of a stair.
  { const G = RIVERGATE, E = EDGE + 1.5, d = G.door; for (const [a, b, y0, y1] of [[-E, -G.half, LAKE.bed - 1, -18], [G.half, d.x0, LAKE.bed - 1, -18], [d.x1, E, LAKE.bed - 1, -18], [-G.half, G.half, G.y + G.high, -18], [d.x0, d.x1, LAKE.bed - 1, d.y], [d.x0, d.x1, d.y + d.high, -18]]) { const q = cut({ x0: a, x1: b, z0: C.z - E, z1: C.z - EDGE }); if (q) { solid(out, q.x0, y0, q.z0, q.x1, y1, q.z1); sheer(out); } } }
  for (const f of ['N', 'S']) { const [x, z] = spot(f, EDGE - 0.05, -0.01); if (!mine(x, z)) continue; const S = out.shell, w = new Wall(S, SIDES[f].face, C.x - 8, C.x + 8, f === 'N' ? z - 2 : z, f === 'N' ? z : z + 2), top = -36, y = LAKE.level - 1.5;
    if (f === 'N') { const G = RIVERGATE, h = [8 - G.half, 8 + G.half, G.y, G.y + G.high], d = [8 + G.door.x0, 8 + G.door.x1, G.door.y, G.door.y + G.door.high], v = new Wall(S, 'N', C.x - 8, C.x + 8, z - 1.5, z); w.sheet('stone', 0, 11.9, LAKE.bed, top, 0xb08c68, h); w.sheet('stone', 11.9, 16, LAKE.bed, top, 0xb08c68, d); v.sheet('stone', 4.1, 16, LAKE.bed, top, 0x9c7c64, [16 - h[1], 16 - h[0], h[2], h[3]]); v.sheet('stone', 0, 4.1, LAKE.bed, top, 0x9c7c64, [16 - d[1], 16 - d[0], d[2], d[3]]); w.gateway(8, G.y, G.half * 2, G.high, 1.5, { hex: 0xb08c68, frame: TRIM, border: 0.8, depth: 0.5, cusps: 4 }); w.gateway((d[0] + d[1]) / 2, G.door.y, d[1] - d[0], G.door.high, 1.5, { hex: 0xb08c68, frame: TRIM, border: 0.26, depth: 0.2, cusps: 2 }); } else w.sheet('stone', 0, 16, LAKE.bed, top, 0xb08c68, null); w.box('stone', -0.2, 16.2, top - 0.5, top, 0, 0.7, TRIM, { skip: '' }); w.box('stone', 0, 16, -46.2, -45.8, 0, 0.4, TRIM, { skip: '' });
if (f === 'S') { w.arch(8, y, 7, 10.4, { panel: 'glow', panelHex: 0x0f5650, frame: TRIM, depth: 0.7, border: 0.8, mat: 'stone', cusps: 4 }); for (let i = -6; i <= 6; i++) { const u = 8 + i * 0.52, h = y + 9.6 - Math.abs(i) * 0.62; w.b.rod('metal', w.at(u, y, 0.45), w.at(u, h, 0.45), 0.055, 0x2a2523, 6); } for (let k = 0; k < 4; k++) w.b.rod('metal', w.at(4.7, y + 1.6 + k * 1.7, 0.45), w.at(11.3, y + 1.6 + k * 1.7, 0.45), 0.05, 0x2a2523, 6); }
    for (const u of [2, 14]) for (const v of [-45.4, -41]) if (f === 'S' || u < 9 || v > -44) w.arch(u, v, 1.6, 2.8, { panel: 'glow', panelHex: 0xb2551f, frame: TRIM, depth: 0.2, border: 0.25, mat: 'stone', cusps: 3 }); if (f === 'S') { const b = w.bounds(0, 16, 0, 0.6); solid(out, b.x0, LAKE.bed - 1, b.z0, b.x1, top, b.z1); sheer(out); } out.halos.push([...w.at(8, LAKE.level + 3, 1), 0x35d6c0, 11, 0.28]); }
}

// ------------------------------------------------------------------ the way down
/** The hall behind the door, and the inside of the tower: one piece, kept for as long as either end of it is near. */
export function* buildShaft() {
  const out = fresh(), S = out.shell, D = out.detail, R = TOWER.in, T = TOWER.out, x = C.x, z = C.z, ceil = TOWER.ceil, bed = LAKE.bed, W = STONE, hz1 = HALL.z1 + 0.02;
  // Hall: floor, walls with ribs, and a pointed vault.
  S.poly('flag', [[-3, HALL.floor, hz1], [3, HALL.floor, hz1], [3, HALL.floor, HALL.z0], [-3, HALL.floor, HALL.z0]], [0, 1, 0], 0xb49070); solid(out, -3.6, HALL.floor - 1, HALL.z0 - 1.7, 3.6, HALL.floor, -20);
  S.poly('flag', [[-1.55, HALL.floor + 0.004, -20], [1.55, HALL.floor + 0.004, -20], [1.55, HALL.floor + 0.004, -21], [-1.55, HALL.floor + 0.004, -21]], [0, 1, 0], 0x6b5644);
  const vault = Array.from({ length: 9 }, (_, i) => { const t = i / 8, s = 1 - 2 * t; return [3 * Math.sign(s) * Math.pow(Math.abs(s), 0.72), HALL.top - 2.4 * Math.pow(Math.abs(s), 1.9)]; });
  for (const s of [-1, 1]) { const w = new Wall(S, s < 0 ? 'E' : 'W', s < 0 ? -4 : 3, s < 0 ? -3 : 4, HALL.z0, HALL.z1); w.sheet('stone', 0, w.len, HALL.floor, HALL.top - 2.4, W); solid(out, s < 0 ? -4 : 3, HALL.floor - 1, HALL.z0, s < 0 ? -3 : 4, HALL.top + 1, HALL.z1); sheer(out);
    for (let u = 0.35; u < w.len; u += 2.54) w.box('stone', u - 0.2, u + 0.2, HALL.floor, HALL.top - 2.4, 0, 0.24, TRIM); for (const u of [3.4, 10]) w.arch(s < 0 ? w.len - u : u, HALL.floor + 1.5, 0.9, 1.5, { panel: 'glow', panelHex: 0x8a4a1c, frame: TRIM, depth: 0.12, border: 0.14, mat: 'stone', cusps: 2 }); }
  for (let i = 0; i < 8; i++) { const [a, b] = [vault[i], vault[i + 1]], e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e); S.poly('stone', [[a[0], a[1], HALL.z0], [a[0], a[1], HALL.z1], [b[0], b[1], HALL.z1], [b[0], b[1], HALL.z0]], [e[1] / l, -Math.abs(e[0]) / l, 0], W, 0.85); for (let k = 0; k < 6; k++) { const q = HALL.z1 - 0.35 - k * 2.54; if (q < HALL.z0 + 0.2) break; S.rod('stone', [a[0] * 0.97, a[1] - 0.08, q], [b[0] * 0.97, b[1] - 0.08, q], 0.16, TRIM, 6); } }
  { const w = new Wall(S, 'N', -3, 3, HALL.z1, HALL.z1 + 0.9); w.sheet('stone', 0, 6, HALL.floor, HALL.top, W, [3 - 1.55, 3 + 1.55, HALL.floor, HALL.floor + 5.2]); } solid(out, -4, HALL.top - 0.2, HALL.z0, 4, HALL.top + 1.2, -20.9);
  yield;
  // The tower's four walls, from the inside. Their other faces belong to the cavern.
  const mouth = [1.6, 4.4]; // half width and height of the way in from the hall
  const holes = { S: [R - mouth[0], R + mouth[0], TOWER.top, TOWER.top + mouth[1]], W: [R - GATE.half, R + GATE.half, GATE.y, GATE.y + GATE.high], E: [R - SUMP.half, R + SUMP.half, SUMP.lo, SUMP.hi] };
  for (const [side, face] of [['S', 'N'], ['N', 'S'], ['E', 'W'], ['W', 'E']]) {
    const b = { S: [x - R, x + R, z + R, z + T], N: [x - R, x + R, z - T, z - R], E: [x + R, x + T, z - R, z + R], W: [x - T, x - R, z - R, z + R] }[side], w = new Wall(S, face, ...b), h = holes[side]; w.sheet('stone', 0, 2 * R, bed, ceil, 0xb08c68, h);
    for (let v = -58; v < ceil; v += 5.4) { w.box('stone', 0, 2 * R, v, v + 0.22, 0, 0.12, TRIM, { skip: '' }); } for (const u of [0.18, 2 * R - 0.18]) w.box('stone', u - 0.18, u + 0.18, bed, ceil, 0, 0.14, 0xc4a074);
    if (h) w.gateway(R, h[2], h[1] - h[0], h[3] - h[2], side === 'S' ? T - R : 0.02, { hex: 0xb08c68, frame: TRIM, border: 0.3, depth: 0.14 });
    // Solid: the wall, and the stone above, below and beside its opening.
    const along = side === 'S' || side === 'N', put = (u0, u1, y0, y1) => { if (y1 - y0 < 0.01) return; const c = along ? [x + u0, y0, side === 'S' ? z + R : z - T, x + u1, y1, side === 'S' ? z + T : z - R] : [side === 'E' ? x + R : x - T, y0, z + u0, side === 'E' ? x + T : x - R, y1, z + u1]; solid(out, ...c); sheer(out); }, e = along ? T : R;
    if (!h) put(-e, e, bed - 1, ceil + 1); else { const m = (h[1] - h[0]) / 2; put(-e, -m, bed - 1, ceil + 1); put(m, e, bed - 1, ceil + 1); put(-m, m, bed - 1, h[2]); put(-m, m, h[3], ceil + 1); }
  }
  S.poly('stone', [[x - R, ceil, z - R], [x + R, ceil, z - R], [x + R, ceil, z + R], [x - R, ceil, z + R]], [0, -1, 0], 0x8a6d58, 0.7); S.box('stone', x - T, ceil + 0.02, z - T, x + T, ceil + 1, z + T, ROCK, { skip: '' }); solid(out, x - T, ceil, z - T, x + T, ceil + 1.2, z + T);
  S.poly('stone', [[x - R, bed, z + R], [x + R, bed, z + R], [x + R, bed, z - R], [x - R, bed, z - R]], [0, 1, 0], 0x4f6a60, 0.7);
  { const p = S.part('lake'), n = 5, b = p.pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p.pos.push(x - R + (2 * R * i) / n, LAKE.level, z - R + (2 * R * j) / n); p.nor.push(0, 1, 0); p.uv.push(i, j); p.col.push(1, 1, 1); if (i < n && j < n) { const k = b + j * (n + 1) + i; p.idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } }
  yield;
  // The stair. A carved parapet runs along its open side, low enough to jump.
  SPIRAL.forEach((p, i) => {
    const hex = p.kind === 'step' ? (i % 2 ? 0xbd9670 : 0xad8662) : 0xb8916c, low = p.kind === 'wet' ? bed : p.y - 0.4; S.box('stone', p.x0, low, p.z0, p.x1, p.y, p.z1, hex, { skip: p.kind === 'wet' ? 'b' : '', ao: 0.7 }); solid(out, p.x0, p.kind === 'wet' ? bed - 1 : p.y - 0.55, p.z0, p.x1, p.y, p.z1);
    if (p.inner) { const t = 0.16, r = { n: [p.x0, p.z0, p.x1, p.z0 + t], s: [p.x0, p.z1 - t, p.x1, p.z1], w: [p.x0, p.z0, p.x0 + t, p.z1], e: [p.x1 - t, p.z0, p.x1, p.z1] }[p.inner], big = p.kind === 'landing' || i % 7 === 3; S.box('stone', r[0], p.y, r[1], r[2], p.y + 0.9, r[3], i % 2 ? 0xc4a074 : 0xb8916c, { ao: 0.8 }); S.box('stone', r[0], p.y + 0.9, r[1], r[2], p.y + 1, r[3], TRIM); solid(out, r[0], p.y - 0.4, r[1], r[2], p.y + 1, r[3], true); if (big) { const mx = (r[0] + r[2]) / 2, mz = (r[1] + r[3]) / 2; S.lathe('stone', mx, p.y + 0.98, mz, [[0.13, 0], [0.15, 0.08], [0.06, 0.24], [0, 0.32]], TRIM, 8); } }
  });
  { const p = SPIRAL[0]; S.box('stone', p.x0, p.y, p.z0, p.x0 + 0.16, p.y + 1, p.z1, 0xc4a074); solid(out, p.x0, p.y - 0.4, p.z0, p.x0 + 0.16, p.y + 1, p.z1, true); }
  // Lamps, and the one long chain of lanterns down the middle.
  D.rod('metal', [x, ceil, z], [x, -52, z], 0.03, IRON, 5); for (const l of LAMPS) if (l.y > -13 ? Math.abs(l.x) < 4 && l.z > C.z + T : ring(l.x, l.z) < T || l.kind === 'chain') { if (l.z > C.z + T) { lantern(D, l.x, l.y + 0.35, l.z, 0.2, l.c, 2); D.rod('dark', [l.x, l.y + 0.7, l.z], [l.x, HALL.top - 0.9, l.z], 0.012, IRON, 3); out.halos.push([l.x, l.y + 0.5, l.z, l.c, 1.7, 0.6]); } else lamp(out, l); }
  return out;
}
