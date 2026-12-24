// The plan of Kharghar, the city: a grid of avenues east of Dheradhun, on the same map and at the end of the same road.
// Pure data and functions: no rendering, no DOM.
import { clamp, hash2, lerp, makeRng, noise2, smooth } from '../core/math.js';

export const CITY = 'KHARGHAR', METRO = { x0: 640, x1: 1040, z0: -160, z1: 240 }, HUB = { x: 840, z: 40 };
/** Middle lines of the avenues. Half the roadway, and how far from the middle the houses begin. */
export const AVES_X = [680, 760, 840, 920, 1000], AVES_Z = [-120, -40, 40, 120, 200], ROAD = 7, FRONT = 11.4, KERB = 0.14, LANES = [1.85, 5.2];
/** The road out: from the east gate of Dheradhun to the first crossing. */
export const GATE = { x0: 180, x1: 185, z0: 32.4, z1: 39.4, z: 35.9 }, WAY = { x0: 185, x1: 668, half: 4.6 };
export const roadZ = (x) => lerp(GATE.z, 40, smooth(260, 600, x)) + 15 * Math.sin(((clamp(x, 220, 620) - 220) / 400) * Math.PI * 2) * smooth(220, 300, x) * smooth(620, 540, x);
const sill = { v: null };
export const roadY = (x, base) => (sill.v ??= base(186, 36)) * smooth(270, 192, x) + 2.6 * Math.sin((clamp(x, 230, 610) - 230) / 380 * Math.PI) ** 2;
export const inMetro = (x, z, m = 0) => x > METRO.x0 - m && x < METRO.x1 + m && z > METRO.z0 - m && z < METRO.z1 + m;
export const onWay = (x) => x > 186 && x <= METRO.x0;
/** Out here the desert is pushed aside for the road, and the city stands on a level plain. h: what the desert would have been. */
export function shape(x, z, h, base) {
  if (x < 184) return h; const q = Math.max(METRO.x0 - x, x - METRO.x1, METRO.z0 - z, z - METRO.z1);
  if (x < METRO.x0 + 20) { const d = Math.abs(z - roadZ(x)); h = lerp(h, roadY(x, base), smooth(32, 12, d) * smooth(184, 192, x)); }
  return lerp(h, 0, smooth(46, 5, q));
}
/** How the rock stands back from the road on either side. s: -1 north, 1 south. */
export const cliffZ = (x, s) => roadZ(x) + s * (13.5 + 3.5 * noise2(x / 21, s * 7, 41) + 5 * smooth(28, 0, Math.abs(x - 420)));
export const cliffH = (x, s) => 7 + 6 * noise2(x / 27, s * 11 + 3, 42);

// ------------------------------------------------------------------ plots: one to a chunk
export const TOWERS = { kesari: { x0: 863, x1: 897, z0: -27, z1: 1, h: 86.4, floor: 3.6 } };
export const LIFT = { x: 880, z: 3.1, half: 1.7, top: TOWERS.kesari.h, speed: 6.2 };
export const PLACES = {
  bank: { x: 814.5, z: 30.5, yaw: Math.PI }, lion: { x: 880, z: 19 }, lobby: { x: 880, z: 6.4 }, roof: { x: 880, z: -10, y: TOWERS.kesari.h }, den: { x: 734.5, z: 112.2 }, press: { x: 814.5, z: 131.6 }, lot: { x: 946, z: -22 },
};
const SPECIAL = { '20,0': 'bank', '22,-1': 'kesari', '21,-1': 'plaza', '21,0': 'plaza', '22,0': 'plaza', '18,2': 'cinema', '23,1': 'park', '24,1': 'park', '23,2': 'park', '24,2': 'park', '23,-1': 'parking', '20,3': 'press', '18,-3': 'site', '17,3': 'low', '19,2': 'low', '19,1': 'mid', '17,1': 'motors', '17,0': 'cycles', '18,0': 'helmets', '18,1': 'wear' };
const WALLS = [0xb9b2a6, 0xc9b79a, 0xa9a9a4, 0x9fb0b4, 0xc7a58c, 0xd8cdb8, 0x8f9aa0, 0xb58f78], GLASS = [0x32505c, 0x2f4a42, 0x3d4a66, 0x55493c, 0x3a3f46];
export const span = (a, side) => { const lo = a * 40, odd = ((a % 2) + 2) % 2 === 1; return side && !odd ? [lo, lo + 40 - FRONT] : side ? [lo + FRONT, lo + 40] : [lo, lo + 40]; };
/** The plot in this chunk: { x0..z1, kind, floors, color, faces: the sides that look at a street }. */
export function plot(i, j) {
  if (i < 16 || i > 25 || j < -4 || j > 5) return null; const oddI = i % 2 === 1, oddJ = ((j % 2) + 2) % 2 === 1, inX = i > 16 && i < 25, inZ = j > -4 && j < 5, west = i === 16 && (j === 0 || j === 1);
  const [x0, x1] = span(i, inZ), [z0, z1] = span(j, inX || west), kind = SPECIAL[`${i},${j}`] ?? null, rng = makeRng(i, j, 701), away = Math.hypot(i * 40 + 20 - HUB.x, j * 40 + 20 - HUB.z), faces = [];
  if (inZ) faces.push(oddI ? 'W' : 'E'); if (inX || west) faces.push(oddJ ? 'N' : 'S');
  const r = rng(), k = kind ?? (!inX || !inZ ? (r < 0.6 ? 'mid' : 'low') : away < 150 && r < 0.62 ? 'office' : r < 0.86 ? 'mid' : 'low');
  const floors = k === 'office' ? Math.round(lerp(21, 9, clamp(away / 170, 0, 1)) + rng.range(-3, 4)) : k === 'mid' ? 5 + Math.floor(rng() * 5) : k === 'low' ? 3 + Math.floor(rng() * 2) : { bank: 5, press: 4, cinema: 4, motors: 5, cycles: 4, helmets: 4, wear: 4 }[k] ?? 0;
  return { i, j, x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, kind: k, floors, faces, color: k === 'office' ? rng.pick(GLASS) : rng.pick(WALLS), seed: Math.floor(rng() * 1e6), inX, inZ };
}
export const PLOTS = []; for (let i = 16; i < 26; i++) for (let j = -4; j < 6; j++) PLOTS.push(plot(i, j));
export const FLOORS = 3.5, heightOf = (p) => (p.kind === 'kesari' ? TOWERS.kesari.h : p.floors * FLOORS);

// ------------------------------------------------------------------ crossings, lights and pavements
/** Nothing runs beyond the outer avenues except the road back to the desert. */
export const CROSS = AVES_X.flatMap((x, a) => AVES_Z.map((z, b) => ({ x, z, a, b, id: a * 5 + b, off: hash2(a, b, 77) * 22 })));
export const CYCLE = 22, GO = 9;
/** What the lights at a crossing say: which axis may go, and whether it is about to stop. */
export function light(c, t) { const m = (t + c.off) % CYCLE, x = m < CYCLE / 2, k = x ? m : m - CYCLE / 2; return { x: x && k < GO ? 'green' : x && k < GO + 0.9 ? 'amber' : 'red', z: !x && k < GO ? 'green' : !x && k < GO + 0.9 ? 'amber' : 'red' }; }
/** Where people walk: four corners at each crossing, along the pavements and over the zebras. */
export const WALKS = [], PAVE = 9.4;
for (const c of CROSS) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) WALKS.push({ x: c.x + sx * PAVE, z: c.z + sz * PAVE, c, sx, sz, links: [], over: {} });
{
  const at = (a, b, k) => (a * 5 + b) * 4 + k, tie = (p, q, axis = null) => { WALKS[p].links.push(q); WALKS[q].links.push(p); if (axis) WALKS[p].over[q] = WALKS[q].over[p] = axis; };
  for (const c of CROSS) { // over: which stream of cars the zebra crosses
    tie(at(c.a, c.b, 0), at(c.a, c.b, 1), 'z'); tie(at(c.a, c.b, 2), at(c.a, c.b, 3), 'z'); tie(at(c.a, c.b, 0), at(c.a, c.b, 2), 'x'); tie(at(c.a, c.b, 1), at(c.a, c.b, 3), 'x');
    if (c.a < 4) { tie(at(c.a, c.b, 1), at(c.a + 1, c.b, 0)); tie(at(c.a, c.b, 3), at(c.a + 1, c.b, 2)); } if (c.b < 4) { tie(at(c.a, c.b, 2), at(c.a, c.b + 1, 0)); tie(at(c.a, c.b, 3), at(c.a, c.b + 1, 1)); }
  }
}
// The lion square is somewhere to walk as well: a ring round the fountain, tied to the pavements.
{ const c = CROSS[2 * 5 + 2], ring = [[856, 12], [868, 27.2], [892, 27.2], [904, 12], [888, 10.4], [872, 10.4]].map(([x, z]) => WALKS.push({ x, z, c, sx: 0, sz: 0, links: [], over: {} }) - 1), tie = (p, q) => { WALKS[p].links.push(q); WALKS[q].links.push(p); }, at = (a, b, k) => (a * 5 + b) * 4 + k; ring.forEach((p, i) => tie(p, ring[(i + 1) % 6])); tie(ring[1], at(2, 2, 1)); tie(ring[0], at(2, 2, 1)); tie(ring[2], at(3, 2, 0)); tie(ring[3], at(3, 2, 0)); }
/** Street lamps, for the eye and for the light they give. */
export const POSTS = []; for (const [list, along] of [[AVES_Z, true], [AVES_X, false]]) for (const c of list) for (let k = 0; k < 16; k++) { const u = (along ? 690 : -110) + k * 20 + (k % 4 ? 0 : 3), s = k % 2 ? 1 : -1, x = along ? u : c + s * 7.7, z = along ? c + s * 7.7 : u, [q] = along ? [AVES_X] : [AVES_Z]; if (q.some((v) => Math.abs(v - u) < 9) || u > (along ? 1000 : 200)) continue; POSTS.push({ x, z, dx: along ? 0 : -s, dz: along ? -s : 0 }); }
for (let x = 215; x < 640; x += 34) { const s = Math.round(x / 34) % 2 ? 1 : -1; POSTS.push({ x, z: roadZ(x) + s * 6.6, dx: 0, dz: -s, way: true }); }
/** Parked at the kerb. kinds are those of vehicles/motors.js and fleet.js. */
export const KERBSIDE = []; for (const [list, along] of [[AVES_Z, true], [AVES_X, false]]) for (const [n, c] of list.entries()) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const r = hash2(n * 7 + k, s + (along ? 3 : 9), 88); if (r > 0.42) continue; const u = (along ? 720 : -80) + k * 80 + (hash2(k, n, s + 5) - 0.5) * 22, kind = r < 0.1 ? 'taxi' : r < 0.2 ? 'hatch' : r < 0.27 ? 'saloon' : r < 0.33 ? 'jeep' : r < 0.38 ? 'rickshaw' : 'van', yaw = along ? (s < 0 ? Math.PI / 2 : -Math.PI / 2) : s < 0 ? Math.PI : 0; KERBSIDE.push({ kind, x: along ? u : c + s * 5.95, z: along ? c + s * 5.95 : u, yaw, k: Math.floor(r * 97) }); }
KERBSIDE.push({ kind: 'saloon', x: 946, z: -20, yaw: Math.PI / 2, k: 0, black: true }, { kind: 'jeep', x: 946, z: -14.5, yaw: Math.PI / 2, k: 1 }, { kind: 'hatch', x: 938, z: -9, yaw: Math.PI / 2, k: 3 });
