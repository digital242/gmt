// The big map: where the land ends, where the water lies, how high the ground is, and every road and plot of the town, the
// villages, the jungle, the mountain and the city. Pure data and functions: no rendering, no DOM.
import { PADS } from './adventure-plan.js';
import { NAVSAGAR } from './navsagar-data.js';
import { bend as move, bendLine, bent, stretch, swing, within } from './bend.js';
import { clamp, lerp, noise2, smooth } from '../core/math.js';
import { DATA } from './atlas-data.js';
import { HOUSES, LANES, farmAt } from './farm-plan.js';
import { ISLE, LAWN, WAY } from './circuit-plan.js';
import { inTheWay } from './rail.js';
import { SEA_ROAD, SITES, into, out as siteOut, siteAt } from './sites.js';

export const SEA = -1.6, POND = -0.45, PLAIN = 0.14, BOUNDS = { x0: -1300, x1: 5460, z0: -5240, z1: 5620 };
/** Navsagar, the island city in the south, and its mainland. OLD: where the first map ends. */
export const OLD = 960, NAV = { x: NAVSAGAR.x, z: NAVSAGAR.z, k: NAVSAGAR.k }, inNav = (x, z) => z > OLD + 60;
/** Kinds of road: a lane, a main road, a highway, an avenue of downtown, the road through the desert. Half the tar, and the pavement beside it. */
export const HALVES = [3.6, 5.5, 8, 7, 4.6], PATHS = [2, 2.7, 2.7, 0, 0], LANE_AT = [[1.75], [1.9], [2.1, 5.6], [1.85, 5.2], [2.1]];
export const ZONES = ['port', 'poor', 'glass', 'villa', 'mid', 'old', 'town', 'village'];
const nums = (s) => s.split(',').filter(Boolean).map(Number), ring = (s) => { const a = nums(s), out = []; for (let i = 0; i < a.length; i += 2) out.push([a[i], a[i + 1]]); return out; };
export const LAND = DATA.land.map(ring), LAKES = DATA.lakes.map(ring), PARKS = DATA.parks.map(ring), HILLS = DATA.hills.map(ring), PORTS = DATA.port.map(ring), AIR = ring(DATA.air), HELI = ring(DATA.heli), BASE = ring(DATA.base), POOR = ring(DATA.poor), TOWN = ring(DATA.town);
LAND.push(ISLE, ...NAVSAGAR.land.map(ring)); PARKS.push(LAWN, ring(NAVSAGAR.park)); HILLS.push(...NAVSAGAR.hills.map(ring)); export const NAV_AIR = NAVSAGAR.air.map(ring); // the island of the circuit, and its grass
/** Three small places in the jungle, and the mountain whose road goes over the top. */
export const VILLAGES = [{ name: 'Morgaon', x: 720, z: -1500, r: 124 }, { name: 'Pipalgaon', x: 1235, z: -3500, r: 130 }, { name: 'Nadigaon', x: -420, z: -1960, r: 138 }], PEAK = { x: -190, z: -3080, name: 'Baagh Pahad' };
export const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) on = !on; } return on; };

// ------------------------------------------------------------------ roads
export const NODES = [], EDGES = [];
{ const n = nums(DATA.nodes); for (let i = 0; i < n.length; i += 2) NODES.push({ id: i / 2, x: n[i], z: n[i + 1], arms: [] }); const plan = NODES.map((q) => ({ x: q.x, z: q.z })); for (const q of NODES) Object.assign(q, move(q.x, q.z));
  for (const q of DATA.edges.split(';')) { const [a, b, c, up, ...r] = nums(q), A = NODES[a], B = NODES[b], k = up ? 3 : 2, m = r.length - (up ? 2 : 0), raw = [{ ...plan[a], up: up ? r[m] / 10 : 0 }]; for (let i = 0; i < m; i += k) raw.push({ x: r[i] / 10, z: r[i + 1] / 10, up: up ? r[i + 2] / 10 : 0 }); raw.push({ ...plan[b], up: up ? r[m + 1] / 10 : 0 }); const pts = bendLine(raw);
    let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; }); const e = { id: EDGES.length, a, b, c, half: HALVES[c], path: PATHS[c], pts, len: s, up: !!up }; EDGES.push(e); A.arms.push({ e, dir: 1 }); B.arms.push({ e, dir: -1 }); }
  { const a = NODES.reduce((b, n) => (Math.hypot(n.x - WAY.from[0], n.z - WAY.from[1]) < Math.hypot(b.x - WAY.from[0], b.z - WAY.from[1]) ? n : b)), l = WAY.pts.at(-1), b = { id: NODES.length, x: l[0], z: l[1], arms: [] }; NODES.push(b); let s = 0; const pts = [{ x: a.x, z: a.z, up: 0 }, ...WAY.pts.map(([x, z]) => ({ x, z, up: 0 }))]; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; }); const e = { id: EDGES.length, a: a.id, b: b.id, c: WAY.c, half: HALVES[WAY.c], path: PATHS[WAY.c], pts, len: s, up: false }; EDGES.push(e); a.arms.push({ e, dir: 1 }); b.arms.push({ e, dir: -1 }); } // and the road out to it
  { /* Navsagar's streets come after all the others, and its long bridge begins at the last street of the old city */ const n = nums(NAVSAGAR.nodes), old = [...NODES], own = []; for (let i = 0; i < n.length; i += 2) { const x = n[i] / 10, z = n[i + 1] / 10; if (z < OLD) own.push(old.reduce((b, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(b.x - x, b.z - z) ? p : b))); else { const q = { id: NODES.length, x, z, arms: [] }; NODES.push(q); own.push(q); } }
    for (const q of NAVSAGAR.edges.split(';')) { const [a0, b0, c, up, ...r] = nums(q), A = own[a0], B = own[b0], w = up ? 3 : 2, m = r.length - (up ? 2 : 0), pts = [{ x: A.x, z: A.z, up: up ? r[m] / 10 : 0 }]; for (let i = 0; i < m; i += w) pts.push({ x: r[i] / 10, z: r[i + 1] / 10, up: up ? r[i + 2] / 10 : 0 }); pts.push({ x: B.x, z: B.z, up: up ? r[m + 1] / 10 : 0 }); let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; }); const e = { id: EDGES.length, a: A.id, b: B.id, c, half: HALVES[c], path: PATHS[c], pts, len: s, up: !!up }; EDGES.push(e); A.arms.push({ e, dir: 1 }); B.arms.push({ e, dir: -1 }); } }
  /* arms in the order you would see them going round */
  for (const q of NODES) { for (const m of q.arms) { const P = m.e.pts, a = m.dir > 0 ? P[0] : P.at(-1); let b = m.dir > 0 ? P[1] : P.at(-2); for (let i = 1; i < P.length && Math.hypot(b.x - a.x, b.z - a.z) < 8; i++) b = m.dir > 0 ? P[i] : P[P.length - 1 - i]; m.at = Math.atan2(b.x - a.x, b.z - a.z); } q.arms.sort((a, b) => a.at - b.at); q.half = Math.max(...q.arms.map((m) => m.e.half)); for (const m of q.arms) { let k = q.arms.length > 1 ? m.e.half * 0.4 : 0; for (const o of q.arms) if (o !== m) { const t = Math.abs(((o.at - m.at + 9.42477796) % 6.28318531) - 3.14159265); if (t < 2.7) k = Math.max(k, (o.e.half + m.e.half * Math.cos(t)) / Math.max(0.3, Math.sin(t))); } m.back = Math.min(k + 1.2, 24, m.e.len * 0.46); } }
}
const G = 32, segs = new Map(), key = (i, j) => (i + 512) * 1024 + j + 512;
for (const e of EDGES) for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i], r = 22, q = { e, a, b, dx: b.x - a.x, dz: b.z - a.z, l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2 }; for (let u = Math.floor((Math.min(a.x, b.x) - r) / G); u <= Math.floor((Math.max(a.x, b.x) + r) / G); u++) for (let v = Math.floor((Math.min(a.z, b.z) - r) / G); v <= Math.floor((Math.max(a.z, b.z) + r) / G); v++) { const k = key(u, v); if (!segs.has(k)) segs.set(k, []); segs.get(k).push(q); } }
const raised = new Set(); for (const [k, L] of segs) if (L.some((q) => q.a.up > 0 || q.b.up > 0)) raised.add(k);
export const segsAt = (x, z) => segs.get(key(Math.floor(x / G), Math.floor(z / G))) ?? [];
const hit = { e: null, d: 1e9, gap: 1e9, x: 0, z: 0, s: 0, up: 0 };
/** The road whose edge is closest to a point, as far as fourteen metres away: { e, d: to its middle, gap: to its edge, x, z, s, up }. Always the same object. but: a road that does not count. */
export function roadAt(x, z, but = null, lifted = false) {
  hit.e = null; hit.d = hit.gap = 1e9; for (const q of segsAt(x, z)) { if (q.e === but || (lifted && !q.e.up)) continue; const t = q.l2 ? clamp(((x - q.a.x) * q.dx + (z - q.a.z) * q.dz) / q.l2, 0, 1) : 0, px = q.a.x + q.dx * t, pz = q.a.z + q.dz * t, d = Math.hypot(x - px, z - pz), g = d - q.e.half; if (g < hit.gap) { hit.e = q.e; hit.d = d; hit.gap = g; hit.x = px; hit.z = pz; hit.s = q.a.s + (q.b.s - q.a.s) * t; hit.up = q.a.up + (q.b.up - q.a.up) * t; } } return hit;
}
/** A point on a road, s metres from its beginning: { x, z, up, tx, tz } with the way it is heading. */
export function along(e, s) { const P = e.pts; let a = 0, b = P.length - 1; s = clamp(s, 0, e.len); while (b - a > 1) { const m = (a + b) >> 1; if (P[m].s <= s) a = m; else b = m; } const A = P[a], B = P[b], l = B.s - A.s || 1, t = (s - A.s) / l; return { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, up: A.up + (B.up - A.up) * t, tx: (B.x - A.x) / l, tz: (B.z - A.z) / l }; }
/** The same road cut across every few metres, with its corners rounded off: [{ x, z, nx, nz: to the right of whoever drives along it, s, up }]. */
export function cuts(e) {
  if (e.cuts) return e.cuts; const n = Math.max(1, Math.round(e.len / 4)), out = []; for (let i = 0; i <= n; i++) { const s = (i / n) * e.len, p = along(e, s), a = along(e, s - 2.5), b = along(e, s + 2.5), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; out.push({ x: p.x, z: p.z, up: p.up, y: level(e, s, p.x, p.z) + p.up, s, nx: -dz / l, nz: dx / l }); }
  /* a small street gives way to a big one: where they meet it lies as high as the other */
  for (const k of out) { const y = deck(k.x, k.z); if (y > -1e8) { k.y = y; continue; } if (k.up > 0) continue; const q = roadAt(k.x, k.z, e); if (q.e && !q.e.up && q.e.c !== e.c && q.gap < 7 && ({ 0: 0, 1: 1, 4: 2, 2: 3, 3: 4 }[q.e.c] > { 0: 0, 1: 1, 4: 2, 2: 3, 3: 4 }[e.c])) k.y = lerp(level(q.e, q.s, q.x, q.z), k.y, smooth(-1, 7, q.gap)); } return (e.cuts = out);
}

// ------------------------------------------------------------------ the dirt track in the jungle
/** One lap, and the two paths that lead to it from the villages. half: how wide it is ridden. */
const bend = (P, loop, n = 10) => { const out = [], N = P.length, at = (i) => (loop ? P[(i + N) % N] : P[clamp(i, 0, N - 1)]); for (let i = 0; i < (loop ? N : N - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); } } if (!loop) out.push(P.at(-1)); return out; };
const run = (P, loop) => { const L = loop ? [...P, P[0]] : P; let s = 0; return L.map(([x, z], i) => { if (i) s += Math.hypot(x - L[i - 1][0], z - L[i - 1][1]); return { x, z, s }; }); };
export const TRACK = { half: 4.6, lap: run(bend([[60, -1700], [190, -1730], [330, -1690], [420, -1590], [350, -1500], [240, -1530], [200, -1430], [80, -1390], [-30, -1450], [20, -1540], [-90, -1580], [-160, -1690], [-60, -1760]], true), true), paths: [run(bend([[655, -1545], [560, -1620], [420, -1590]])), run(bend([[-330, -1900], [-260, -1800], [-160, -1690]])), ...LANES.map((L) => run(bend(L)))] };
const trail = new Map(); for (const [L, half, lap] of [[TRACK.lap, 4.6, true], ...TRACK.paths.map((q) => [q, 2.2, false])]) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], q = { a, b, half, lap, dx: b.x - a.x, dz: b.z - a.z, l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2 }; for (let u = Math.floor((Math.min(a.x, b.x) - 12) / G); u <= Math.floor((Math.max(a.x, b.x) + 12) / G); u++) for (let v = Math.floor((Math.min(a.z, b.z) - 12) / G); v <= Math.floor((Math.max(a.z, b.z) + 12) / G); v++) { const k = key(u, v); if (!trail.has(k)) trail.set(k, []); trail.get(k).push(q); } }
/** How far a place is from the edge of the dirt track or its paths: { gap, s, x, z, lap }. Less than nothing on it. */
export function dirtAt(x, z) { let best = null; for (const q of trail.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []) { const t = clamp(((x - q.a.x) * q.dx + (z - q.a.z) * q.dz) / (q.l2 || 1), 0, 1), px = q.a.x + q.dx * t, pz = q.a.z + q.dz * t, g = Math.hypot(x - px, z - pz) - q.half; if (!best || g < best.gap) best = { gap: g, s: q.a.s + (q.b.s - q.a.s) * t, x: px, z: pz, lap: q.lap }; } return best; }
/** Humps to jump from, one after another, and banks on the outside of nothing in particular: a rider learns them by heart. */
const humps = (s) => { const k = Math.floor(s / 58), u = s - k * 58, h = 0.7 + 0.9 * (((k * 7) % 5) / 4); return k % 4 === 3 ? 0.42 * (1 - Math.cos((u / 7.25) * 6.2832)) * 0.5 * smooth(0, 8, u) * smooth(58, 50, u) : h * smooth(14, 24, u) * smooth(29, 24.5, u); };

// ------------------------------------------------------------------ how far it is to the water, the hills, the last house
const F = 8, W = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / F) + 1, H = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / F) + 1;
/** Distance to the edge of some shapes, in centimetres, for every eight metres of the map: more than nothing inside them. */
function field(shapes, R) {
  const out = new Int16Array(W * H).fill(-R * 100); for (const P of shapes) { for (let j = 0; j < H; j++) { const z = BOUNDS.z0 + j * F, x = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[i], b = P[k]; if (a[1] > z !== b[1] > z) x.push(((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]); } x.sort((a, b) => a - b); for (let i = 0; i + 1 < x.length; i += 2) for (let u = Math.max(0, Math.ceil((x[i] - BOUNDS.x0) / F)); u <= Math.min(W - 1, Math.floor((x[i + 1] - BOUNDS.x0) / F)); u++) out[j * W + u] = R * 100; } }
  for (const P of shapes) for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[k], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R - BOUNDS.z0) / F)); j <= Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + R - BOUNDS.z0) / F)); j++) for (let u = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - BOUNDS.x0) / F)); u <= Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + R - BOUNDS.x0) / F)); u++) { const x = BOUNDS.x0 + u * F, z = BOUNDS.z0 + j * F, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) * 100, o = j * W + u; if (d < Math.abs(out[o])) out[o] = out[o] > 0 ? d : -d; } }
  return out;
}
const read = (f, far) => (x, z) => { const u = (x - BOUNDS.x0) / F, v = (z - BOUNDS.z0) / F, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return far; const a = u - i, b = v - j, o = j * W + i; return ((f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + W] * (1 - a) + f[o + W + 1] * a) * b) / 100; };
/** Metres to the coast: more than nothing on land. The same for a lake (inside it), the hills and the houses of the town. */
export const shore = read(field(LAND, 140), -140), lake = read(field(LAKES, 60), -60), hill = read(field(HILLS, 136), -136), townAt = read(field([TOWN, ...VILLAGES.map((v) => Array.from({ length: 20 }, (_, i) => [v.x + Math.sin(i * 0.31416) * v.r, v.z + Math.cos(i * 0.31416) * v.r])), [[-190, -190], [190, -190], [190, 190], [-190, 190]]], 180), -180);
/** How much of a place is jungle, 0..1: everything west of the water that is not the town, a village or a beach. */
export const wildAt = (x, z) => (1 - cityAt(x, z)) * smooth(4, 34, -townAt(x, z)) * smooth(16, 40, shore(x, z)) * (1 - farmAt(x, z));
/** How much of a place is the city's level plain, 0..1. */
export const cityAt = (x, z) => (z > OLD + 120 ? 1 : Math.max(smooth(1930, 2010, x) * smooth(-4200, -4120, z), smooth(OLD, OLD + 120, z)));
export const inCity = (x, z, m = 0) => (x > 1990 - m || z > OLD + 60) && x < BOUNDS.x1 && z > -4180 - m && z < BOUNDS.z1 && shore(x, z) > -20 - m;
/** Inside the walls the plan of the old town has the last word. */
const walled = (x, z) => within(x, z);

// ------------------------------------------------------------------ the ground
/** The town's own small ups and downs, and the hill its old quarter stands on. */
export const ups = (x, z) => { const flat = smooth(30, 78, Math.max(Math.abs(x), Math.abs(z))); return (noise2(x / 60, z / 60, 3) - 0.5) * 2.4 * flat + 8 * smooth(150, 20, Math.hypot(x + 125, z + 120)) * flat; };
const rolling = (x, z) => { const a = noise2(x / 190 + 7, z / 150, 9), b = noise2(x / 74, z / 88, 19); return 17 * a * a + 5 * (1 - Math.abs(b * 2 - 1)) + 0.9 * noise2(x / 21, z / 27, 29) - 1; };
/** The mountain: a great green heap with ridges down its sides. bare: only the heap, which is what the road follows. */
const heap = (x, z, bare) => { const r = Math.hypot(x - PEAK.x, (z - PEAK.z) / 0.88); if (r > 1040) return 0; const m = 185 * smooth(1040, 30, r); if (bare) return m; const a = noise2(x / 130, z / 130, 81), b = 1 - Math.abs(noise2(x / 210, z / 190, 82) * 2 - 1); return m + smooth(8, 90, m) * (58 * (b - 0.55) + 26 * (a - 0.5) + 7 * (noise2(x / 33, z / 31, 83) - 0.5)); };
const peaks = (x, z) => { const m = smooth(-4210, -4620, z); if (m <= 0) return 0; const r = 1 - Math.abs(noise2(x / 330, z / 280, 61) * 2 - 1), q = noise2(x / 120, z / 110, 62); return m * (28 + 150 * r * r * (0.45 + 0.55 * q) + 12 * q); };
/** The pass through the green mountains, where the road to the mainland goes. */
const pass = (x, z) => (z > OLD && x < NAV.x + 700 * NAV.k ? smooth(6, 90, Math.min(Math.abs(z - NAV.z - 389 * NAV.k), Math.abs(z - NAV.z - 118 * NAV.k))) : 1);
const wooded = (x, z) => { const d = hill(x, z); if (d <= 0) return 0; const k = smooth(0, 130, d) * pass(x, z); return k * (16 + 46 * noise2(x / 150, z / 140, 71) + 7 * noise2(x / 34, z / 34, 72)) + (z > OLD ? steep(x, z, d) : 0); };
/** The mountains of Navsagar: green ones in the north-east of the island, and the great wall behind the mainland, which nobody has ever crossed. */
const steep = (x, z, d) => { const wall = x > NAV.x + 1035 * NAV.k, r = 1 - Math.abs(noise2(x / (wall ? 150 : 105), z / (wall ? 210 : 120), 91) * 2 - 1); return wall ? smooth(6, 120, d) * (110 + 150 * r) : pass(x, z) * smooth(14, 110, d) * (26 + 60 * r); };
/** Out in the open: how high the ground would be if nobody had ever built a road over it, away from the sea. */
function open(x, z) { const k = cityAt(x, z), t = townAt(x, z), h = k >= 1 ? 0 : ups(x, z) + smooth(-8, -140, t) * rolling(x, z) * (1 - 0.8 * farmAt(x, z)) + heap(x, z) + peaks(x, z); return lerp(h, PLAIN, k) + (k > 0 ? wooded(x, z) : 0); }
/** What a road does with all that: it takes the rises gently. */
function graded(x, z) { const k = cityAt(x, z), t = townAt(x, z), h = k >= 1 ? 0 : ups(x, z) + 0.42 * smooth(-8, -140, t) * rolling(x, z) * (1 - 0.5 * farmAt(x, z)) + heap(x, z, true) + 0.12 * peaks(x, z), r = smooth(6, 40, shore(x, z)); return lerp(PLAIN + (h - PLAIN) * r, PLAIN, k) + (k > 0 ? 0.8 * wooded(x, z) : 0); }
/** How high this road runs, s metres along it. Over the mountain it is cut into the slope, so that no hairpin is a wall. */
export function level(e, s, x, z) {
  if (e.steep === undefined) { const a = along(e, e.len / 2), b = along(e, e.len * 0.2), c = along(e, e.len * 0.8); e.steep = e.len > 60 && [a, b, c].some((q) => heap(q.x, q.z, true) > 1); if (e.steep) { const n = Math.ceil(e.len / 6), h = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { const q = along(e, (i / n) * e.len); h[i] = graded(q.x, q.z); } for (let k = 0; k < 900; k++) for (let i = 1; i < n; i++) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * 0.9; e.run = h; } }
  if (!e.steep) return graded(x, z); const n = e.run.length - 1, u = clamp((s / e.len) * n, 0, n - 1e-6), i = Math.floor(u); return e.run[i] + (e.run[i + 1] - e.run[i]) * (u - i);
}
/** The beach, the bed of the sea, and the bed of a lake. */
function wet(x, z, h) {
  const d = shore(x, z); if (d < 90) { const city = cityAt(x, z), R = lerp(30 + 0.8 * Math.max(0, h), 7, city), foot = lerp(-1.95, -2.4, city); if (d < R) h = lerp(foot, h, smooth(lerp(-7, -3, city), R, d)); if (d < 0) h = Math.min(h, foot - 7 * smooth(-4, -80, d)); }
  const l = lake(x, z); if (l > -7) h = lerp(h, -0.9 - 3.4 * smooth(2, 40, l), smooth(-7, 2, l)); return h;
}
/** The ground outside the walls of the old town, roads and all. */
export function country(x, z) {
  if (x < 2000) { const s = siteAt(x, z, 5); if (s) { s.level ??= bare(...Object.values(siteOut(s, 0, s.d / 2 + 1.6))); const p = into(s, x, z), d = Math.max(Math.abs(p.x) - s.w / 2, Math.abs(p.z) - s.d / 2); return d <= 0 ? s.level : lerp(s.level, bare(x, z), smooth(0, d === Math.abs(p.z) - s.d / 2 && p.z > 0 ? 1.8 : 5, d)); } } return bare(x, z);
}
function bare(x, z) {
  const k = cityAt(x, z); if (k >= 1 && shore(x, z) > 8 && lake(x, z) < -8 && hill(x, z) <= 0) return PLAIN; let h = wet(x, z, open(x, z)); const q = roadAt(x, z); if (q.e && q.gap < 14) { const y = level(q.e, q.s, q.x, q.z); h = lerp(q.up < 0.3 ? y : Math.min(h, y), h, smooth(4.4, 14, q.gap)); } if (k < 1) { const d = dirtAt(x, z); if (d && d.gap < 8 && !(q.e && q.gap < 3)) { const on = graded(d.x, d.z) + (d.lap ? humps(d.s) : 0); h = lerp(on - 0.06 * smooth(0, -2, d.gap), h, smooth(0.4, 8, d.gap)); } } for (const p of PADS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.s) h = lerp(h, lerp(p.y, h, smooth(p.r, p.r + p.s, d)), q.e ? smooth(2.4, 6, q.gap) : 1); } return h;
}
/** The top of a road where it has been lifted off the ground, or -Infinity. */
export function deck(x, z) {
  /* where two raised roads run into each other the height between them is shared out, so that nobody meets a step */
  if (!raised.has(key(Math.floor(x / G), Math.floor(z / G)))) return -Infinity; let any = false, sum = 0, all = 0, e = null, d = 0, up = 0, at = 0, px = 0, pz = 0; const done = () => { if (!e) return; const w = e.half + Math.max(1.2, e.path) + 0.15 - d; if (w > 0) { sum += w * w * (level(e, at, px, pz) + up); all += w * w; any ||= up > 0.03; } };
  for (const q of segsAt(x, z)) { const t = q.l2 ? clamp(((x - q.a.x) * q.dx + (z - q.a.z) * q.dz) / q.l2, 0, 1) : 0, X = q.a.x + q.dx * t, Z = q.a.z + q.dz * t, l = Math.hypot(x - X, z - Z); if (q.e !== e) { done(); e = q.e; d = 1e9; } if (l < d) { d = l; up = q.a.up + (q.b.up - q.a.up) * t; at = q.a.s + (q.b.s - q.a.s) * t; px = X; pz = Z; } } done(); return any ? sum / all : -Infinity;
}
/** Which way the land is from here, for whatever the sea is carrying back to it. */
export function ashore(x, z) { const a = shore(x + 9, z) - shore(x - 9, z), b = shore(x, z + 9) - shore(x, z - 9), l = Math.hypot(a, b); return l > 0.01 ? { x: a / l, z: b / l } : { x: 0, z: 0 }; }
export const wetAt = (x, z) => (shore(x, z) < 14 ? SEA : lake(x, z) > -8 ? POND : -Infinity);
export { walled };

// ------------------------------------------------------------------ plots and greens
/** Every building outside the two old grids: { id, x, z, w, d, yaw, zone, faces: which sides look at a street, floors }. */
export const PLACES = [], PLACE_CELL = 40; const plots = new Map(), greens = new Map(), at = (m, x, z, q) => { const k = key(Math.floor(x / 40), Math.floor(z / 40)); if (!m.has(k)) m.set(k, []); m.get(k).push(q); };
/** Make way for a famous place, and for the view from the sea road. */
function cleared(q) { if (inTheWay(q) || (q.x > 4874 && q.x < 4945 && Math.abs(q.z + 1003) < 14)) return true; /* the road to the gate of the base */ for (const t of SITES) { if (Math.hypot(q.x - t.x, q.z - t.z) > 90) continue; const p = into(t, q.x, q.z), a = q.yaw - t.yaw, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); if (Math.abs(p.x) < (t.w + q.w * c + q.d * s) / 2 + 1 && Math.abs(p.z) < (t.d + q.w * s + q.d * c) / 2 + 1) return true; } const R = SEA_ROAD; if (q.x > R.x0 && q.x < R.x1 && q.z > R.z0 && q.z < R.z1) { const r = roadAt(q.x, q.z), d = shore(q.x, q.z); if (d < 34 || (r.e && d < shore(r.x, r.z) - 6 && d < 46)) return true; } return false; }
export const plotsIn = (i, j) => plots.get(key(i, j)) ?? [], greensIn = (i, j) => greens.get(key(i, j)) ?? [];
{ const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  DATA.lots.split(';').forEach((s, id) => { const [x, z, w, d, yaw, zone, f] = nums(s), q = { id, x: x / 10, z: z / 10, w: w / 10 - 0.5, d: d / 10 - 0.5, yaw: yaw / 1000, zone: ZONES[zone], faces: ['N', 'S', 'E', 'W'].filter((_, i) => f & (1 << i)) }, r = rnd(id), near = bent(q.x, q.z), big = Math.min(q.w, q.d), swell = 0.5 + 0.5 * Math.sin(q.x / 260 + 2) * Math.sin(q.z / 330);
    q.floors = { port: 2 + Math.floor(r * 2), poor: 1 + (r > 0.55 ? 1 : 0), glass: Math.round(big > 17 ? 9 + r * r * 10 + swell * 3 : 5 + r * 4), villa: 2 + Math.floor(r * 3), mid: Math.round(big > 14 ? 5 + r * r * 7 + swell * 3 : 3 + r * 3), old: 2 + Math.floor(r * 3.4), town: r < 0.3 ? 1 : r < 0.78 ? 2 : 3, village: 1 }[q.zone]; PLACES.push(q); { /* no two of them quite in line */ const k = near ? Math.min(1, stretch(q.x, q.z, 'x'), stretch(q.x, q.z, 'z')) : 1, turn = near ? (swing(q.x, q.z, 'x') + swing(q.x, q.z, 'z')) / 2 : 0, c = move(q.x, q.z), a = rnd(id + 0.31), b = rnd(id + 0.57); q.yaw += turn + (rnd(id + 0.83) - 0.5) * 0.13; q.x = c.x; q.z = c.z; q.w *= k * (0.86 + 0.13 * a); q.d *= k * (0.86 + 0.13 * b); } q.gone = cleared(q) || (near && (() => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) { const e = roadAt(q.x + u * q.w * c + v * q.d * s, q.z - u * q.w * s + v * q.d * c); if (e.e && e.gap < 0.6) return true; } return within(q.x, q.z, 200) || Math.min(q.w, q.d) < 5; })()); if (!q.gone) at(plots, q.x, q.z, q); });
  HOUSES.forEach((h) => { const q = { id: PLACES.length, ...h, zone: 'village', floors: 1 }; PLACES.push(q); at(plots, q.x, q.z, q); });
  for (const s of NAVSAGAR.lots.split(';')) { const [x, z, w, d, yaw, zone, f] = nums(s), id = PLACES.length, r = rnd(id), q = { id, x: x / 10, z: z / 10, w: w / 10 - 0.5, d: d / 10 - 0.5, yaw: yaw / 1000, zone: ZONES[zone], faces: ['N', 'S', 'E', 'W'].filter((_, i) => f & (1 << i)), nav: true }, big = Math.min(q.w, q.d), heart = Math.hypot(q.x - (NAV.x + 400 * NAV.k), q.z - (NAV.z + 865 * NAV.k)); q.floors = { port: 2 + Math.floor(r * 2), glass: Math.round((big > 17 ? 8 + r * r * 9 : 5 + r * 4) + 12 * smooth(420, 60, heart) * (0.4 + r)), villa: 1 + Math.floor(r * 3), mid: Math.round(big > 14 ? 4 + r * r * 7 : 3 + r * 3), old: 2 + Math.floor(r * 3.4) }[q.zone]; PLACES.push(q); q.gone = cleared(q); if (!q.gone) at(plots, q.x, q.z, q); }
  for (const s of NAVSAGAR.greens.split(';')) { const [x, z, r] = nums(s); at(greens, x, z, { x, z, r }); }
  for (const s of DATA.greens.split(';')) { const [u, v, r] = nums(s), { x, z } = move(u, v); at(greens, x, z, { x, z, r }); } }

/** The public buildings, each on a plot of its own: what it is, what it is called, and which plot. Its front is the plot's first face. */
export const CIVIC = [['police', 'Dheradhun police station', 7031], ['hospital', 'Dheradhun hospital', 8356], ['fire', 'Dheradhun fire brigade', 8542], ['police', 'Purana Kharghar police station', 37], ['police', 'Teen Batti police station', 5971], ['hospital', 'Kharghar general hospital', 453], ['hospital', 'Bada Bazaar hospital', 6032], ['fire', 'Kharghar fire brigade', 5610], ['fire', 'Sagar Nagar fire brigade', 2887], ['waste', 'Garbage department', 40], ['school', 'Dheradhun school', 7853], ['school', 'Moti Nagar school', 3941], ['school', 'Mill Road school', 5163], ['dairy', 'Gwala dairy, Dheradhun', 8363], ['dairy', 'Ira Nagar dairy', 1531], ['dairy', 'South Point dairy', 5510]].map(([kind, name, id]) => { const q = PLACES[id], own = SITES.find((t) => t.name === name && ['thana', 'firehall', 'hospital'].includes(t.kind)); if (!own || kind === 'police') { q.civic = kind; q.zone = 'mid'; q.floors = kind === 'hospital' ? 5 : 3; } return { kind, name, x: own ? own.x : q.x, z: own ? own.z : q.z, id, ...(own && { site: own }) }; });

// ------------------------------------------------------------------ what people call it
export const DISTRICTS = [['Naya Kharghar', 2700, -3750], ['Machhi Colony', 2260, -3330], ['Gulmohar', 2560, -3180], ['The Glass Mile', 3050, -2880], ['Moti Nagar', 3420, -3080], ['Lake View', 4180, -3300], ['Purab Nagar', 4520, -3560], ['Station Road', 3820, -2650], ['Highway Colony', 4250, -2560], ['Sagar Nagar', 2540, -2060], ['Bada Bazaar', 2800, -2000], ['Teen Batti', 3380, -1960], ['Chandni Chowk', 3780, -2040], ['Ira Nagar', 4240, -1820], ['Purana Kharghar', 2760, -1220], ['Mill Road', 3080, -1160], ['Hill Road', 4300, -1380], ['Race Course', 2540, -620], ['Dock Road', 2960, -540], ['South Point', 2640, 520], ['Malabar', 2160, 0], ['The Far Shore', 4960, -1600]];
/** The parts of Navsagar, as the plan calls them. */
export const NAV_PARTS = [['Industrial park', 525, 130], ['North homes', 470, 330], ['The education district', 470, 440], ['Central park', 508, 548], ['Clubs and fun', 415, 730], ['The business centre', 405, 865], ['Health and civic', 385, 980], ['Farms and utilities', 340, 1130], ['South homes', 270, 1560], ['Navsagar north airport', 482, 277], ['Navsagar south airport', 270, 1680], ['The green mountains', 604, 260], ['East island', 690, 900], ['Mainland north', 930, 300], ['Mainland', 930, 900], ['Mainland south', 930, 1500]].map(([n, x, y]) => [n, NAV.x + x * NAV.k, NAV.z + y * NAV.k]);
/** The name of a place in the open country or the new city, for the map, the phone and the list of saved games. */
export function regionName(x, z, y = 0) {
  const own = siteAt(x, z); if (own) return own.name;
  if (inNav(x, z)) { const d = shore(x, z), top = deck(x, z), R = NAV.x + 1035 * NAV.k; if (top > -1e8 && y > top - 1.5 && d < 0) return z < NAV.z + 110 ? 'The long bridge to Navsagar' : 'A bridge of Navsagar'; if (d < -2) return x > NAV.x + 270 * NAV.k && x < NAV.x + 590 * NAV.k && z > NAV.z + 540 * NAV.k && z < NAV.z + 680 * NAV.k ? 'The Jeevan river' : 'In the sea'; if (x > R) return 'The Great Wall mountains'; if (d < 16) return 'Navsagar beach'; let b = 'An island', m = 480; for (const [n, a, c] of NAV_PARTS) { const e = Math.hypot(a - x, c - z); if (e < m) { m = e; b = n; } } return `${b}, Navsagar`; }
  const d = shore(x, z), top = deck(x, z); if (top > -1e8 && y > top - 1.5 && d < 0) return x < 2150 && z > -200 ? 'The bridge to Kharghar' : x < 2500 ? 'The sea link' : 'The long bridge'; if (d < -2) return 'In the sea'; const v = VILLAGES.find((q) => Math.hypot(q.x - x, q.z - z) < q.r + 6); if (v) return v.name; if (farmAt(x, z) > 0.6) return 'The farms of Morgaon'; if (cityAt(x, z) < 0.5) { const t = dirtAt(x, z); if (t && t.gap < 6 && t.lap) return 'The dirt track'; if (z > 262 && Math.abs(x) < 720 && d < 70) return 'Samudra beach, Dheradhun'; if (townAt(x, z) > -4) return 'Dheradhun'; if (d < 26) return 'The shore'; if (z > -160 && x > 0 && roadAt(x, z).gap < 8) return 'The road to Kharghar'; if (Math.hypot(x - PEAK.x, z - PEAK.z) < 330) return `${PEAK.name}, the mountain`; return z < -4260 ? 'The north range' : 'The jungle'; }
  for (const [P, n] of [[AIR, 'Kharghar airport'], [HELI, 'The airfield'], [BASE, 'The military area'], [POOR, 'Lal Basti']]) if (inside(P, x, z)) return n; if (PORTS.some((P) => inside(P, x, z))) return 'The port'; if (hill(x, z) > 0) return 'The hills'; if (lake(x, z) > 0) return 'In the lake'; let best = '', m = 1e9; for (const [n, a, b] of DISTRICTS) { const e = Math.hypot(a - x, b - z); if (e < m) { m = e; best = n; } } return `${best}, Kharghar`;
}
