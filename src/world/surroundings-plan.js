// The surroundings pass: where the extra detail stands in the six places the brief names —
// neon street, tunnel, mountain pass, desert road, port, night circuit. Pure numbers and
// placement sums, no rendering and no DOM, so the tests can walk every prop and check that
// nothing stands in a lane. The drawing is surroundings-build.js (streamed with the chunks)
// and surroundings-view.js (the part that moves and answers to the car).
import { EDGES, PEAK, PLAIN, along, level, roadAt } from './atlas.js';
import { LAP, LEN, LINE, onLap } from './circuit-plan.js';
import { hash2 } from '../core/math.js';

/** The road edge nearest a point, found once by walking the graph (ids are not stable promises). */
function edgeNear(x, z) {
  let best = null, bd = 1e18;
  for (const e of EDGES) for (let i = 1; i < e.pts.length; i++) {
    const a = e.pts[i - 1], b = e.pts[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)) : 0;
    const px = a.x + dx * t, pz = a.z + dz * t, d = (x - px) ** 2 + (z - pz) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** A point s metres along a road, off metres to the right of travel (negative: to the left).
 *  y is the road's own height there, so mountain props sit on the pass, not in it. */
export function roadPoint(e, s, off = 0) {
  const p = along(e, s), nx = -p.tz, nz = p.tx;
  return { x: p.x + nx * off, z: p.z + nz * off, y: level(e, s, p.x, p.z) + p.up, tx: p.tx, tz: p.tz, nx, nz, yaw: Math.atan2(p.tx, p.tz) };
}

export const NEON_EDGE = edgeNear(3103, -2869);      // the highway in front of Club Raat Rani
export const PASS_EDGE = edgeNear(PEAK.x, PEAK.z);    // the Baagh Pahad road, over the top
export const DESERT_EDGE = edgeNear(4870, -900);      // the Far Shore road south to the base gate

/** The six places: centre, how far the detail reaches, and where to stand to see it. */
export const PLACES = [
  { id: 'neon', name: 'Neon street — Club Raat Rani', x: 3103, z: -2869, r: 130, see: { x: 3070, z: -2880, yaw: 1.23 } },
  { id: 'tunnel', name: 'Baagh Pahad tunnel', x: -168, z: -2924, r: 150, see: { x: -52, z: -2850, yaw: -1.7 } },
  { id: 'pass', name: 'Baagh Pahad mountain pass', x: PEAK.x, z: PEAK.z, r: 700, see: { x: -188, z: -3080, yaw: 0.6 } },
  { id: 'desert', name: 'Desert road — the base approach', x: 4872, z: -900, r: 420, see: { x: 4870, z: -760, yaw: Math.PI } },
  { id: 'port', name: 'The port', x: 3700, z: -640, r: 420, see: { x: 3700, z: -605, yaw: 0.7 } },
  { id: 'circuit', name: 'Kharghar Circuit at night', x: 3630, z: -120, r: 900, see: { x: 3590, z: -120, yaw: Math.PI / 2 } },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id);

/** How much of the moving layer each picture setting gets. 0 is off: phones keep the
 *  streamed static detail (already distance-culled by the streamer) and none of this. */
export const TIER = { high: 1, medium: 0.6, low: 0.25, phone: 0 };
export const tierOf = (quality) => TIER[quality] ?? 1;

// ------------------------------------------------------------------ placements
// Every prop: { place, kind, x, z, y, yaw, off, clear, seed, hue? }
//   off   — metres from the centreline it belongs to (signed); the lane test reads this.
//   clear — the smallest |off| that kind may have there (tar half-width + pavement + margin).
// Flat things that lie on the tar on purpose (puddles, kerb paint, cracks) carry flat: true
// and clear: 0; they have no height and nothing to hit.
const items = [];
const put = (place, kind, p, o = {}) => items.push({ place, kind, x: p.x, z: p.z, y: p.y ?? PLAIN, yaw: p.yaw ?? 0, tx: p.tx ?? Math.sin(p.yaw ?? 0), tz: p.tz ?? Math.cos(p.yaw ?? 0), off: o.off ?? 0, clear: o.clear ?? 0, flat: !!o.flat, seed: o.seed ?? items.length, hue: o.hue, s: o.s });

// --- neon street: both pavements of the Raat Rani highway, club side is +off.
{
  const e = NEON_EDGE, clear = e.half + e.path + 0.55; // 8 + 2.7 + margin
  const HUES = [0xff3a9a, 0x22d8ff, 0xffb020, 0x7a5aff, 0x2affa0, 0xff5a3a];
  for (let i = 0; i < 16; i++) {
    const s = 6 + i * 7.2;
    for (const side of [1, -1]) {
      if (hash2(i, side, 41) < 0.18) continue;
      // A sign blade on a post at the back of the pavement, facing the traffic.
      put('neon', 'neonSign', roadPoint(e, s, side * (clear + 0.4)), { off: side * (clear + 0.4), clear, hue: HUES[(i + (side > 0 ? 0 : 3)) % HUES.length], seed: i * 2 + side });
      // Light spill pooled on the pavement under it.
      put('neon', 'spill', roadPoint(e, s, side * (e.half + 1.1)), { off: side * (e.half + 1.1), flat: true, hue: HUES[(i + (side > 0 ? 0 : 3)) % HUES.length], seed: i * 2 + side });
    }
    // Puddles in the gutter and the slow lane, where the neon doubles itself.
    if (i % 2 === 0) put('neon', 'puddle', roadPoint(e, s + 3, (i % 4 ? 1 : -1) * 5.6), { off: 5.6, flat: true, seed: i });
    // Steam vents along the club-side kerb.
    if (i % 3 === 1) put('neon', 'vent', roadPoint(e, s + 1.5, e.half + 0.8), { off: e.half + 0.8, clear: e.half + 0.5, seed: i });
    // Wires strung across the street, sagging between the sign posts.
    if (i % 3 === 0) put('neon', 'wire', roadPoint(e, s, 0), { off: 0, flat: true, seed: i });
    // Bollards a car can shear off, guarding the club forecourt.
    if (i % 2 === 1) put('neon', 'bollard', roadPoint(e, s + 2, clear - 0.35), { off: clear - 0.35, clear: e.half + e.path, seed: i });
  }
}

// --- the tunnel: a covered stretch of the pass road just below the summit, s 2240..2360.
// There was no surface tunnel in the game; this is one, bored through the shoulder of the
// mountain where the ground already stands high on both sides. Clearance: 7.5 m at the
// crown, walls at |off| = 8 (tar half-width 5.5, so 2.5 m of shoulder inside).
export const TUNNEL = { s0: 2240, s1: 2360, half: 8, high: 7.5 };
{
  const e = PASS_EDGE, clear = e.half + 0.6;
  for (let s = TUNNEL.s0; s <= TUNNEL.s1; s += 6) {
    put('tunnel', 'rib', roadPoint(e, s, 0), { off: 0, flat: true, s, seed: s });
    for (const side of [1, -1]) {
      // Guide lights low on both walls, and a wet patch under the drip line.
      put('tunnel', 'guide', roadPoint(e, s + 3, side * (TUNNEL.half - 0.25)), { off: side * (TUNNEL.half - 0.25), clear, s: s + 3, seed: s + side });
      if (s % 18 === 2) put('tunnel', 'puddle', roadPoint(e, s + 2, side * 4.4), { off: 4.4, flat: true, s: s + 2, seed: s + side });
    }
  }
  for (const s of [TUNNEL.s0, TUNNEL.s1]) put('tunnel', 'portal', roadPoint(e, s, 0), { off: 0, flat: true, s, seed: s });
}

// --- mountain pass: the hairpin country either side of the tunnel and over the summit.
{
  const e = PASS_EDGE, clear = e.half + 0.7;
  for (let s = 1450; s <= 3250; s += 25) {
    if (s > TUNNEL.s0 - 30 && s < TUNNEL.s1 + 30) continue; // the tunnel has its own furniture
    const p = roadPoint(e, s, 0);
    // Which side falls away? Reflector posts go on the drop side, rock on the hill side.
    const drop = Math.sign(p.y - roadPoint(e, s, 16).y) || 1;
    for (const side of [1, -1]) {
      const off = side * (clear + 0.5 + hash2(s, side, 7) * 1.6);
      if (side === drop) put('pass', 'reflector', roadPoint(e, s + (side > 0 ? 0 : 12), off), { off, clear, s, seed: s + side });
      else if (hash2(s, side, 9) > 0.35) put('pass', 'rockfall', roadPoint(e, s + 6, off + side * 1.2), { off: off + side * 1.2, clear, s, seed: s + side });
    }
    // Chevron boards where the road folds back on itself.
    const ahead = roadPoint(e, s + 40, 0), turn = p.tx * ahead.tz - p.tz * ahead.tx;
    if (Math.abs(turn) > 0.55) put('pass', 'chevron', roadPoint(e, s + 18, Math.sign(turn) * -(clear + 1.1)), { off: Math.sign(turn) * -(clear + 1.1), clear, s, seed: s });
    // Mist banks in the folds below the road, and windswept pines above it.
    if (s % 100 === 50) put('pass', 'mist', roadPoint(e, s, drop * 34), { off: drop * 34, clear, s, seed: s });
    if (s % 75 === 25) put('pass', 'pine', roadPoint(e, s + 9, -drop * (clear + 6 + hash2(s, 3, 5) * 9)), { off: -drop * (clear + 8), clear, s, seed: s });
  }
  // The summit cairn and its prayer flags, beside the road at the top.
  const top = roadPoint(e, 2533, clear + 4.5);
  put('pass', 'cairn', top, { off: clear + 4.5, clear, seed: 1 });
}

// --- desert road: south down the Far Shore road and east through the base gate.
{
  // The Far Shore road is a chain of short edges running due south at x ~ 4871 from the
  // long bridge (z -462) to the gate stub (z -1014); treat it as the straight it is.
  const clear = 8.8; // class 1: tar half 5.5 + pavement 2.7 + margin
  const at = (z, off) => ({ x: 4871 + off, z, y: PLAIN, tx: 0, tz: -1, yaw: Math.PI });
  for (let k = 0, z = -500; z >= -1000; k++, z -= 28) {
    const s = -z;
    for (const side of [1, -1]) {
      const off = side * (clear + 2 + hash2(s, side, 13) * 14);
      if (hash2(s, side, 15) > 0.3) put('desert', 'scrub', at(z - hash2(s, side, 17) * 16, off), { off, clear, s, seed: s + side });
      if (k % 3 === 0) put('desert', 'marker', at(z, side * (clear + 0.4)), { off: side * (clear + 0.4), clear, s, seed: s + side });
    }
    // Cracked earth plates and a mirage sheen lying on the tar ahead.
    if (k % 2 === 0) put('desert', 'cracks', at(z - 12, (s % 112 ? 1 : -1) * (clear + 5)), { off: clear + 5, clear, s, seed: s });
    if (k % 4 === 2) put('desert', 'mirage', at(z - 20, 0), { off: 0, flat: true, s, seed: s });
  }
  // The gate stub east, x 4874..4945 at z = -1003: markers, scrub, a dust devil's home.
  for (let x = 4884; x <= 4940; x += 14) for (const side of [1, -1]) {
    put('desert', 'marker', { x, z: -1003 + side * 8.6, y: PLAIN, yaw: Math.PI / 2 }, { off: side * 8.6, clear: 7.5, seed: x + side });
    if (hash2(x, side, 19) > 0.4) put('desert', 'scrub', { x: x + 6, z: -1003 + side * (13 + hash2(x, side, 21) * 10), y: PLAIN, yaw: hash2(x, side, 23) * 6.28 }, { off: side * 16, clear: 7.5, seed: x - side });
  }
  put('desert', 'devil', { x: 4906, z: -962, y: PLAIN, yaw: 0 }, { off: 41, clear: 7.5, seed: 7 });
}

// --- port: the quay round the cranes at (3700, -640). The water is west and south-west;
// the working road runs north-south at x ~ 3765. Detail keeps to the quay edge and the
// backs of the container rows, never in the lane (clear is measured from that road).
{
  const clear = 6.4; // lane half 3.6 + pavement 2 + margin
  for (let i = 0; i < 22; i++) {
    const z = -760 + i * 13, x = 3668 + Math.sin(i * 0.7) * 7;
    // Bollards and rope coils along the quay edge, sodium lamps behind them.
    put('port', 'bollard', { x, z, y: PLAIN, yaw: 0.7 }, { off: -(clear + 26), clear, seed: i });
    if (i % 2 === 0) put('port', 'rope', { x: x + 2.6, z: z + 3, y: PLAIN, yaw: i }, { off: -(clear + 23), clear, seed: i });
    if (i % 3 === 0) put('port', 'sodium', { x: x + 9, z: z + 5, y: PLAIN, yaw: -Math.PI / 2 }, { off: -(clear + 17), clear, seed: i });
    // Crates and barrels a car can scatter, stacked where the forklifts leave them.
    if (i % 3 === 1) put('port', 'crates', { x: x + 15 + hash2(i, 2, 29) * 8, z: z + 2, y: PLAIN, yaw: 0.7 + hash2(i, 3, 31) * 0.4 }, { off: -(clear + 9), clear, seed: i });
    // Puddles on the quay that hold the sodium light, foam at the water's edge.
    if (i % 2 === 1) put('port', 'puddle', { x: x + 6, z: z + 6, y: PLAIN, yaw: i * 1.3 }, { off: 0, flat: true, seed: i });
    put('port', 'foam', { x: x - 13, z: z + 4, y: -1.45, yaw: 0.7 }, { off: 0, flat: true, seed: i });
  }
  // Gulls over the cranes, and a second rank of container-end detail inland.
  for (let i = 0; i < 9; i++) put('port', 'gull', { x: 3670 + hash2(i, 5, 37) * 70, z: -700 + hash2(i, 6, 39) * 130, y: 16 + hash2(i, 7, 41) * 10, yaw: hash2(i, 8, 43) * 6.28 }, { off: 0, flat: true, seed: i });
}

// --- night circuit: floodlights, apex kerbs, tyre stacks and glow round the whole lap.
// onLap's off is to the LEFT of travel; the wall stands at |off| = 15, tar at |off| <= 8.
{
  const clear = 8.6;
  for (let s = 0; s < LEN; s += 46) {
    const p = onLap(s, 0), side = (Math.floor(s / 46) % 2 ? 1 : -1);
    // Floodlight masts outside the wall, alternating sides, aimed at the tar.
    const f = onLap(s, side * 19.5);
    put('circuit', 'flood', { x: f.x, z: f.z, y: PLAIN, yaw: f.yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2) }, { off: side * 19.5, clear, s, seed: s });
    // Wet sheen lying on the racing line.
    if (s % 92 === 0) { const w = onLap(s + 18, (s % 184 ? 2.6 : -2.6)); put('circuit', 'sheen', { x: w.x, z: w.z, y: PLAIN, yaw: w.yaw }, { off: 2.6, flat: true, s, seed: s }); }
    void p;
  }
  // Apex detail where the lap bends hardest: red-white kerb teeth and tyre stacks.
  for (let i = 0; i < LAP.length; i += 6) {
    const p = LAP[i];
    if (Math.abs(p.bend) < 0.006) continue;
    const inside = p.bend > 0 ? 1 : -1; // bend sign: which side the corner turns towards
    const k = onLap(p.s, inside * 8.9);
    put('circuit', 'kerb', { x: k.x, z: k.z, y: PLAIN, yaw: k.yaw }, { off: inside * 8.9, clear, s: p.s, seed: i });
    if (i % 24 === 0) { const t = onLap(p.s + 10, -inside * 16.8); put('circuit', 'tyres', { x: t.x, z: t.z, y: PLAIN, yaw: t.yaw }, { off: -inside * 16.8, clear, s: p.s, seed: i }); }
  }
  // Gantry glow over the start line and the pit wall.
  const g = onLap(LINE, 0);
  put('circuit', 'gantryGlow', { x: g.x, z: g.z, y: PLAIN + 7.4, yaw: g.yaw }, { off: 0, flat: true, s: LINE, seed: 1 });
}

// A prop placed clear of its own road can still land in a junction with another one.
// Drop any solid prop the road graph says is on or beside tar it does not belong to.
export const ITEMS = items.filter((q) => {
  if (q.flat || q.place === 'circuit' || q.place === 'port') return true;
  const r = roadAt(q.x, q.z);
  return !r.e || r.d >= 30 || r.gap > 0.4;
});
export const byPlace = (id) => ITEMS.filter((q) => q.place === id);

/** Placements grouped by 40 m chunk, so a chunk builder only ever touches its own. */
export const BY_CHUNK = (() => {
  const m = new Map();
  for (const q of ITEMS) {
    const k = `${Math.floor(q.x / 40)},${Math.floor(q.z / 40)}`;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(q);
  }
  return m;
})();
export const inChunk = (ci, cj) => BY_CHUNK.get(`${ci},${cj}`) ?? [];

/** The moving layer's anchors: steam, mist, dust, haze, gulls — kinds the view animates. */
export const MOVING = new Set(['vent', 'mist', 'devil', 'gull', 'foam', 'guide', 'neonSign', 'flood', 'gantryGlow']);
