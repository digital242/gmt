// The plan of Diya Ghat, the first district of Neeche. Pure data and functions: no rendering, no DOM.
// It lies straight under Dheradhun, in the same coordinates: the stepwell's shaft comes down through the cavern roof as a
// tower, stands in a square lake, and the city climbs away from the water in terraces, like a stepwell turned inside out.
import { hash2, makeRng } from '../core/math.js';

export const C = { x: 0, z: -44 };                        // the middle of the tower, the lake and the district
export const TOWER = { in: 8, out: 9.6, top: -12, floor: -55.25, ceil: -5.6, wide: 2.4 };
export const LAKE = { level: -56, bed: -61, half: 27.06 };
export const RIM = [30, 48, 68, 88];                      // where each terrace begins, measured squarely from the middle
export const TIER = [-54, -50, -46];
export const CANAL = 4;                                   // half width of the river that crosses the lake from north to south
export const HALL = { half: 3, z0: -34.4, z1: -21, floor: -12, top: -6.5 };
export const DOOR = { x: 0, z: -20.5, half: 1.55, high: 5.2 };       // the stone leaves at the bottom of the stepwell
export const GATE = { x: C.x - 8.8, z: C.z, half: 1.3, y: TOWER.floor, high: 3.1 }; // the water gate at the foot of the tower
export const WINCH = { x: C.x - 12.2, z: C.z + 1.15 };
export const SUMP = { z: C.z, half: 1.7, lo: LAKE.bed, hi: -58.1 };  // the drowned arch in the east wall
export const NORTH_GATE = { x: 0, z: C.z - RIM[3] };      // where the river comes from, and the song with it
export const FLOOR = 3;
export const STEP = 0.42;
/** Bathing steps all round the lake: they start at the first terrace and go on down under the water. */
export const GHAT = { n: 14, rise: 0.28 };
export const CAUSE = { x0: C.x - 28.2, x1: C.x - TOWER.out, z0: C.z - 1.6, z1: C.z + 1.6, y: TOWER.floor }; // the causeway from the water gate to the west steps
/** The banks of the river stand sheer. Its water comes in under one barred arch and leaves under another. */

/** Distance from the middle, measured squarely. */
export const ring = (x, z) => Math.max(Math.abs(x - C.x), Math.abs(z - C.z));
export const inCanal = (x, z) => Math.abs(x - C.x) < CANAL && Math.abs(z - C.z) >= RIM[0] - 7 && ring(x, z) < RIM[3];
export function belowGround(x, z) { const L = ring(x, z), k = Math.ceil((RIM[0] - L) / STEP); if (inCanal(x, z) || k > GHAT.n) return LAKE.bed; if (k > 0) return TIER[0] - k * GHAT.rise; return L < RIM[1] ? TIER[0] : L < RIM[2] ? TIER[1] : TIER[2]; }
/** Surface of the lake or the river here, or -Infinity. The walls of the tower stand dry. */
export function belowWater(x, z) { const L = ring(x, z); return (L < LAKE.half || inCanal(x, z)) && !(L > TOWER.in && L < TOWER.out && !(x > C.x && Math.abs(z - SUMP.z) < SUMP.half)) ? LAKE.level : -Infinity; }

/** The shaft's stair: straight pieces and landings from the stepwell's depth to the water. Each: { x0, x1, z0, z1, y, dir } */
export const SPIRAL = (() => {
  const { in: h, wide: w, top, floor } = TOWER, out = [], x = (v) => C.x + v, z = (v) => C.z + v, run = (h * 2 - w * 2) / 28, total = 9 + 28 * 6, rise = (top - floor) / total; let y = top;
  const put = (a, b, c, d, level, kind, inner) => out.push({ x0: x(Math.min(a, b)), x1: x(Math.max(a, b)), z0: z(Math.min(c, d)), z1: z(Math.max(c, d)), y: level, kind, inner });
  const m = h - w; put(-2.6, 2, m, h, y, 'landing', 'n'); for (let i = 0; i < 9; i++) { y -= rise; put(2 + i * (m - 2) / 9, 2 + (i + 1) * (m - 2) / 9, m, h, y, 'step', 'n'); } put(m, h, m, h, y, 'corner');
  for (const side of ['E', 'N', 'W', 'S', 'E', 'N']) { for (let i = 0; i < 28; i++) { y -= rise; const a = m - i * run, b = m - (i + 1) * run; if (side === 'E') put(m, h, a, b, y, 'step', 'w'); if (side === 'N') put(a, b, -h, -m, y, 'step', 's'); if (side === 'W') put(-h, -m, -a, -b, y, 'step', 'e'); if (side === 'S') put(-a, -b, m, h, y, 'step', 'n'); } const q = { E: [m, h, -h, -m], N: [-h, -m, -h, -m], W: [-h, -m, m, h], S: [m, h, m, h] }[side]; put(...q, y, 'corner'); }
  put(-h, -m, -m, 1.9, y, 'landing', ''); for (let i = 1; i <= 5; i++) put(-h, -m, 1.9 + (i - 1) * 0.42, 1.9 + i * 0.42, y - i * 0.28, 'wet', '');
  return out;
})();

/** Each side of the square has its own frame: l runs outward from the middle, u along. Buildings look inward. */
export const SIDES = { E: { face: 'W' }, W: { face: 'E' }, N: { face: 'S' }, S: { face: 'N' } };
export const spot = (side, l, u) => (side === 'E' ? [C.x + l, C.z + u] : side === 'W' ? [C.x - l, C.z + u] : side === 'N' ? [C.x + u, C.z - l] : [C.x + u, C.z + l]);
export function rect(side, l0, l1, u0, u1) { const a = spot(side, l0, u0), b = spot(side, l1, u1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) }; }

/** Flights between the terraces: broad ones east and west, two narrow ones on each of the river's sides. */
export const FLIGHTS = [];
for (const t of [0, 1]) { for (const side of ['E', 'W']) FLIGHTS.push({ side, t, u: 0, half: 3 }); for (const side of ['N', 'S']) for (const u of [-22.5, 22.5]) FLIGHTS.push({ side, t, u, half: 1.6 }); }
export const FLIGHT = { n: 16, run: 16 * STEP };
export const BRIDGES = [[0, 31.5, 37], [1, 50, 55.4], [2, 70, 75.4]]; // terrace, from, to
export const WALKS = [34.2, 52.6, 72.6];

// ---------------------------------------------------------------- buildings
const ROWS = [[38.6, 47.2], [56.8, 67.2], [76.4, 88]], SKIN = [0x6f7a72, 0x8a6249, 0x7a4e3c, 0x587076, 0x9a7650, 0x6a5562, 0x8f8468, 0x4f6660];
export const STACKS = [];
ROWS.forEach(([l0, l1], t) => { for (const side of ['N', 'S', 'E', 'W']) {
  const ns = side === 'N' || side === 'S', far = ns ? l1 : l0 - 1.6, rng = makeRng(t * 7 + 'NSEW'.indexOf(side), 41, 5), gaps = [...(ns ? [[-5.6, 5.6]] : []), ...FLIGHTS.filter((f) => f.t === t && f.side === side).map((f) => [f.u - f.half - 0.5, f.u + f.half + 0.5])].sort((a, b) => a[0] - b[0]);
  if (t === 2 && !ns) gaps.push([-4, 4]);
  let u = -far; const spans = []; for (const [a, b] of gaps) { spans.push([u, a]); u = b; } spans.push([u, far]);
  for (const [a, b] of spans) for (let p = a; b - p > 3.4;) { let w = rng.range(5.6, 9.6); if (b - p - w < 4.6) w = b - p > 11 ? (b - p) / 2 : b - p; const alley = p + w < b - 0.1 && rng.chance(0.24) ? 1.7 : 0; STACKS.push({ side, t, l0: l0 + rng.range(0, 0.9), l1, u0: p, u1: p + w - alley }); p += w; }
} });
STACKS.forEach((s, id) => { const rng = makeRng(id, 8, 61), r = rect(s.side, s.l0, s.l1, s.u0, s.u1); Object.assign(s, r, { id, y: TIER[s.t], face: SIDES[s.side].face, cx: (r.x0 + r.x1) / 2, cz: (r.z0 + r.z1) / 2, skin: rng.pick(SKIN), floors: Math.max(1, Math.min(headroom(r, TIER[s.t]), s.t === 0 ? rng.pick([1, 1, 2, 2, 3]) : s.t === 1 ? rng.pick([1, 2, 2, 3]) : rng.pick([3, 4, 4, 5, 6]))), shop: rng.chance(s.t === 0 ? 0.75 : s.t === 1 ? 0.4 : 0.2) }); });

/** How many floors fit under the rock here, with room to stand on the roof. */
function headroom(r, y) { let lo = 0; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) lo = Math.min(lo, roofAt(r.x0 + ((r.x1 - r.x0) * i) / 4, r.z0 + ((r.z1 - r.z0) * j) / 4)); return Math.floor((lo - 2.6 - y) / FLOOR); }

// ---------------------------------------------------------------- signs
const TEXTS = ['DEBT BOUGHT', 'DEBT SOLD', 'NO CREDIT HERE', 'ASHA LAMPS', 'CHAI ALL NIGHT', 'RIVER FISH', 'RADIO REPAIR', 'MOON RICE', 'KEYS CUT', 'OLD SONGS', 'PAWN AND PARDON', 'BOATS', 'TEETH PULLED', 'NEW NAMES', 'LUCKY DIYA', 'GHAT LAUNDRY', 'NEECHE TAILORS', 'BEDS', 'SPICE AND SALT', 'LETTERS WRITTEN', 'STAR BANGLES', 'DEBT WEIGHED', 'WARM MILK', 'SECOND SUN'];
/** Neon, on the front of the shops and on blades that stick out over the walk. u: along the front. */
export const NEON = [];
for (const s of STACKS) { const rng = makeRng(s.id, 6, 19), W = s.u1 - s.u0, c = rng.pick([0xff5a2c, 0x2ff0d2, 0xffb02e, 0xff3f6a, 0x2ff0d2]), text = TEXTS[(s.id * 7) % TEXTS.length]; if (s.shop) NEON.push({ s, text, c, blade: false, u: W / 2, y: s.y + 3.28, w: Math.min(W - 1, 0.42 * text.length + 0.7), h: 0.62 }); if (s.floors > 1 && rng.chance(s.shop ? 0.45 : 0.3)) NEON.push({ s, text: TEXTS[(s.id * 5 + 3) % TEXTS.length].split(' ')[0], c: rng.pick([0x2ff0d2, 0xff5a2c, 0xff3f6a, 0xffb02e]), blade: true, u: rng.chance(0.5) ? 0.5 : W - 0.5, y: s.y + 4.6, w: 1.5, h: 0.6 }); }

// ---------------------------------------------------------------- light
const AMBER = 0xffb25c, RED = 0xff5a36, TEAL = 0x35d6c0, WARM = 0xffcf8a;
/** Every lamp, once: the builder hangs it and the light volume is filled from the same list. r: how far it reaches. */
export const LAMPS = [];
{
  const add = (kind, x, y, z, c, r = 8, k = 1) => LAMPS.push({ kind, x, y, z, c, r, k });
  WALKS.forEach((l, t) => { for (const side of ['E', 'W', 'N', 'S']) for (let u = -l + 6; u < l - 3; u += 12) { const near = FLIGHTS.some((f) => f.t === t && f.side === side && Math.abs(f.u - u) < 1) ; if ((side === 'N' || side === 'S') && Math.abs(u) < 5.5) continue; const [x, z] = spot(side, RIM[t] + 0.9, u + (near ? 2 : 0)); add('post', x, TIER[t] + 3.1, z, hash2(u * 3, t, 5) < 0.2 ? RED : AMBER, 9); } });
  for (const s of STACKS) { const rng = makeRng(s.id, 3, 12), ns = s.side === 'N' || s.side === 'S', n = Math.max(1, Math.round((s.u1 - s.u0) / 5)); for (let i = 0; i < n; i++) { const u = s.u0 + ((i + 0.5) / n) * (s.u1 - s.u0), [x, z] = spot(s.side, s.l0 - 0.75, u); add('hang', x, s.y + 2.75, z, rng.pick([AMBER, AMBER, RED, WARM, TEAL]), 7.5); } if (s.floors > 2) for (let f = 2; f < s.floors; f += 2) { const [x, z] = spot(s.side, s.l0 - 0.6, rng.range(s.u0 + 1, s.u1 - 1)); add('hang', x, s.y + f * 3 + 2.4, z, rng.pick([AMBER, RED, TEAL]), 7); } }
  for (const n of NEON) { const [x, z] = spot(n.s.side, n.s.l0 - 0.9, n.s.u0 + n.u); add('none', x, n.y, z, n.c, 6.5, 0.8); }
  for (const f of FLIGHTS) for (const e of [-1, 1]) { const [x, z] = spot(f.side, RIM[f.t + 1] - FLIGHT.run - 0.1, f.u + e * (f.half + 0.25)); add('post', x, TIER[f.t] + 2.5, z, WARM, 8); }
  for (const s of [-1, 1]) for (const [t, a, b] of BRIDGES) for (const e of [-1, 1]) add('post', e * (CANAL + 0.3), TIER[t] + 2.4, C.z + s * (e > 0 ? a : b), RED, 8);
  for (const side of ['E', 'W', 'N', 'S']) for (const u of [-24, -12, 12, 24]) { const [x, z] = spot(side, 28.4, u); add('diya', x, TIER[0] - 0.62, z, AMBER, 6, 0.8); }
  for (const p of SPIRAL) if (p.kind === 'corner') { const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; add('niche', cx + Math.sign(cx - C.x) * 0.75, p.y + 2.1, cz + Math.sign(cz - C.z) * 0.75, WARM, 11, 1.7); }
  // Inside the shaft: niches down the stair, and one long string of lanterns in the middle.
  for (let i = 0; i < 9; i++) add('chain', C.x, -14 - i * 4.6, C.z, i % 3 === 1 ? RED : AMBER, 15, 2.2);
  for (const [x, z] of [[-2.4, -24], [2.4, -24], [-2.4, -31], [2.4, -31]]) add('niche', x, -9.6, z, AMBER, 9, 0.95);
  add('teal', C.x + 7, -59.6, C.z, TEAL, 9, 1.1); add('teal', C.x + 11.5, -59.4, C.z, TEAL, 9, 0.9);
  for (const s of [-1, 1]) add('teal', 0, LAKE.level + 1.6, C.z + s * (RIM[3] - 2), TEAL, 13, 1.5);
  add('post', WINCH.x + 0.1, -53.2, C.z - 1.35, WARM, 8);
  // The outside of the tower.
  for (const side of ['E', 'W', 'N', 'S']) for (const u of [-6, 0, 6]) for (const y of [-49, -39, -29]) { const [x, z] = spot(side, TOWER.out + 0.6, u); add(y === -49 && side === 'W' && !u ? 'none' : 'niche', x, y, z, u ? AMBER : RED, 8); }
}
/** The lantern sky. Hung from the rock on long chains, clear of the tower and of the highest roofs. */
export const LANTERNS = [];
{ const rng = makeRng(77, 2, 4); for (let i = 0; LANTERNS.length < 460 && i < 4000; i++) { const x = rng.range(-80, 80), z = C.z + rng.range(-80, 80), L = ring(x, z); if (L < 13) continue; const top = roofAt(x, z), y = rng.range(L > 70 ? -28 : -40, top - 4); if (LANTERNS.some((q) => Math.hypot(q.x - x, q.z - z) < 3.2 && Math.abs(q.y - y) < 4)) continue; LANTERNS.push({ x, y, z, top, s: rng.range(0.55, 1.25), c: rng.pick([AMBER, AMBER, AMBER, WARM, WARM, RED, RED, TEAL]) }); } }

/** The rock overhead: a shallow vault that comes down steeply at the edges. */
export function roofAt(x, z) { const L = Math.min(0.999, Math.pow(Math.abs(x - C.x) ** 5 + Math.abs(z - C.z) ** 5, 0.2) / (RIM[3] + 2.5)); return -38 + 21.5 * Math.pow(1 - L ** 3, 1 / 3) - 2.6 * hash2(Math.floor(x / 3), Math.floor(z / 3), 9) ** 3; }

// ---------------------------------------------------------------- where people walk
export const PATHS = [];
{
  const at = new Map(), node = (x, z, y) => { const k = `${x.toFixed(1)},${z.toFixed(1)}`; if (!at.has(k)) { at.set(k, PATHS.length); PATHS.push({ x, z, y, links: [] }); } return at.get(k); }, link = (a, b) => { PATHS[a].links.push(b); PATHS[b].links.push(a); };
  WALKS.forEach((l, t) => { for (const side of ['E', 'W', 'N', 'S']) { const us = [-l, ...FLIGHTS.filter((f) => f.side === side && (f.t === t || f.t === t - 1)).map((f) => f.u), 0, l]; const list = [...new Set(us)].sort((a, b) => a - b).map((u) => node(...spot(side, l, u), TIER[t])); for (let i = 1; i < list.length; i++) link(list[i - 1], list[i]); } });
  for (const f of FLIGHTS) link(node(...spot(f.side, WALKS[f.t], f.u), TIER[f.t]), node(...spot(f.side, WALKS[f.t + 1], f.u), TIER[f.t + 1]));
}

// ---------------------------------------------------------------- what stands about
/** Stalls along the water, facing the walk behind them. */
export const STALLS = [];
for (const side of ['E', 'W', 'N', 'S']) for (let k = -3; k <= 3; k++) { const u = k * 8.4 + 1.6, h = hash2(k + 9, 'EWNS'.indexOf(side), 51); if (Math.abs(u) < 6.4 || h < 0.3) continue; const [x, z] = spot(side, 31.35, u); STALLS.push({ type: h > 0.86 ? 'sacks' : 'stall', x, z, y: TIER[0], yaw: { E: Math.PI / 2, W: -Math.PI / 2, N: Math.PI, S: 0 }[side], seed: k * 5 + 'EWNS'.indexOf(side) }); }
WALKS.forEach((l, t) => { for (const side of ['E', 'W', 'N', 'S']) for (let k = 0; k < 9; k++) { const h = hash2(k, t * 7 + 'EWNS'.indexOf(side), 53), u = (k - 4) * (l / 5) + h * 3; if (h > 0.55 || Math.abs(u) < 7 || FLIGHTS.some((f) => f.side === side && Math.abs(f.u - u) < f.half + 1.6)) continue; const [x, z] = spot(side, [37.7, 55.9, 75.5][t], u); STALLS.push({ type: h < 0.2 ? 'pots' : h < 0.42 ? 'sacks' : 'charpai', x, z, y: TIER[t], yaw: h * 9, seed: k + t * 11 }); } });
/** Rowing boats, tied up where the steps meet the water. */
export const MOORED = [['E', 24.2, 14, 0.1], ['E', 24.4, -17.5, -0.15], ['N', 24.2, 13, 0.08], ['N', 24.3, -15.5, -0.1], ['S', 24.2, -12, 0.12], ['S', 24.3, 16, 0], ['W', 24.2, 14.5, 0.1], ['W', 24.3, -13, -0.08]].map(([side, l, u, a]) => { const [x, z] = spot(side, l, u); return { x, z, yaw: a + (side === 'E' || side === 'W' ? 0 : Math.PI / 2) }; });
/** Small lamps set afloat for people who did not come back. */
export const AFLOAT = []; { const rng = makeRng(31, 7); while (AFLOAT.length < 70) { const x = rng.range(-22, 22), z = C.z + rng.range(-22, 22), L = ring(x, z); if (L > 11.5 && !(x < -9 && Math.abs(z - C.z) < 3)) AFLOAT.push({ x, z }); } for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; AFLOAT.push({ x: rng.range(-3.2, 3.2), z: C.z + s * rng.range(28, 84) }); } }
