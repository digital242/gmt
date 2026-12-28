// The plan of Kharghar, the city: a grid of avenues east of Dheradhun, on the same map and at the end of the same road.
// Pure data and functions: no rendering, no DOM.
import { bend, bent, settle, swing } from './bend.js';
import { clamp, hash2, lerp, makeRng, smooth } from '../core/math.js';

export const CITY = 'KHARGHAR', METRO = { x0: 2400, x1: 2800, z0: -160, z1: 240 }, HUB = { x: 2600, z: 40 };
/** Middle lines of the avenues. Half the roadway, and how far from the middle the houses begin. */
export const AVES_X = [2440, 2520, 2600, 2680, 2760], AVES_Z = [-120, -40, 40, 120, 200], ROAD = 7, FRONT = 11.4, KERB = 0.14, LANES = [1.85, 5.2];
/** The road out: from the east gate of Dheradhun to the first crossing. */
export const GATE = { x0: 180, x1: 185, z0: 32.4, z1: 39.4, z: 35.9 }, WAY = { x0: 185, x1: 2390, half: 4.6 };
export const roadZ = (x) => lerp(GATE.z, 40, smooth(260, 600, x)) + 48 * Math.sin(((clamp(x, 300, 1440) - 300) / 1140) * Math.PI * 3) * smooth(300, 420, x) * smooth(1440, 1320, x);
export const inMetro = (x, z, m = 0) => x > METRO.x0 - m && x < METRO.x1 + m && z > METRO.z0 - m && z < METRO.z1 + m;

// ------------------------------------------------------------------ plots: one to a chunk
export const TOWERS = { kesari: { x0: 2623, x1: 2657, z0: -27, z1: 1, h: 86.4, floor: 3.6 } };
export const LIFT = { x: 2640, z: 3.1, half: 1.7, top: TOWERS.kesari.h, speed: 6.2 };
export const PLACES = {
  bank: { x: 2574.5, z: 30.5, yaw: Math.PI }, lion: { x: 2640, z: 19 }, lobby: { x: 2640, z: 6.4 }, roof: { x: 2640, z: -10, y: TOWERS.kesari.h }, den: { x: 2494.5, z: 112.2 }, press: { x: 2574.5, z: 131.6 }, lot: { x: 2706, z: -22 },
};
const SPECIAL = { '64,0': 'bank', '66,-1': 'kesari', '65,-1': 'plaza', '65,0': 'plaza', '66,0': 'plaza', '62,2': 'cinema', '67,1': 'park', '68,1': 'park', '67,2': 'park', '68,2': 'park', '67,-1': 'parking', '64,3': 'press', '62,-3': 'site', '61,3': 'low', '63,2': 'low', '63,1': 'mid', '61,1': 'motors', '61,0': 'cycles', '62,0': 'helmets', '62,1': 'wear' };
const WALLS = [0xb9b2a6, 0xc9b79a, 0xa9a9a4, 0x9fb0b4, 0xc7a58c, 0xd8cdb8, 0x8f9aa0, 0xb58f78], GLASS = [0x32505c, 0x2f4a42, 0x3d4a66, 0x55493c, 0x3a3f46];
export const span = (a, side) => { const lo = a * 40, odd = ((a % 2) + 2) % 2 === 1; return side && !odd ? [lo, lo + 40 - FRONT] : side ? [lo + FRONT, lo + 40] : [lo, lo + 40]; };
/** No two blocks in line: each stands a little askew on its plot, and those at the edge go with the curve of their street. */
function place(x0, x1, z0, z1, faces, r) { const q = settle({ x0, x1, z0, z1, face: faces[0], endLo: true, endHi: true }, [0.5, 0, 0]) ?? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: 0, w: x1 - x0, d: z1 - z0 }, t = (r[0] < 0.5 ? -1 : 1) * (0.05 + r[1] * 0.1), k = 1 / (Math.cos(t) + Math.abs(Math.sin(t))); return { ...q, yaw: q.yaw + t, w: q.w * k * (0.9 + 0.1 * r[2]), d: q.d * k * (0.9 + 0.1 * r[3]) }; }
/** The plot in this chunk: { x0..z1, kind, floors, color, faces: the sides that look at a street }. */
export function plot(i, j) {
  if (i < 60 || i > 69 || j < -4 || j > 5) return null; const oddI = i % 2 === 1, oddJ = ((j % 2) + 2) % 2 === 1, edge = i === 60 || i === 69 || j === -4 || j === 5;
  const [x0, x1] = span(i, true), [z0, z1] = span(j, true), kind = SPECIAL[`${i},${j}`] ?? null, rng = makeRng(i, j, 701), away = Math.hypot(i * 40 + 20 - HUB.x, j * 40 + 20 - HUB.z), faces = [oddI ? 'W' : 'E', oddJ ? 'N' : 'S'];
  const r = rng(), k = kind ?? (edge ? (r < 0.6 ? 'mid' : 'low') : away < 150 && r < 0.62 ? 'office' : r < 0.86 ? 'mid' : 'low');
  const floors = k === 'office' ? Math.round(lerp(21, 9, clamp(away / 170, 0, 1)) + rng.range(-3, 4)) : k === 'mid' ? 5 + Math.floor(rng() * 5) : k === 'low' ? 3 + Math.floor(rng() * 2) : { bank: 5, press: 4, cinema: 4, motors: 5, cycles: 4, helmets: 4, wear: 4 }[k] ?? 0;
  const roll = [rng(), rng(), rng(), rng()], at = kind && !['site', 'low', 'mid'].includes(kind) ? null : place(x0, x1, z0, z1, faces, roll); return { i, j, x0, x1, z0, z1, at, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, kind: k, floors, faces, color: k === 'office' ? rng.pick(GLASS) : rng.pick(WALLS), seed: Math.floor(rng() * 1e6) };
}
export const PLOTS = []; for (let i = 60; i < 70; i++) for (let j = -4; j < 6; j++) PLOTS.push(plot(i, j));
export const FLOORS = 3.5, heightOf = (p) => (p.kind === 'kesari' ? TOWERS.kesari.h : p.floors * FLOORS);

// ------------------------------------------------------------------ crossings, lights and pavements
/** Nothing runs beyond the outer avenues except the road back to the desert. */
export const CROSS = AVES_X.flatMap((x, a) => AVES_Z.map((z, b) => ({ ...bend(x, z), turn: (swing(x, z, 'x') + swing(x, z, 'z')) / 2, a, b, id: a * 5 + b, off: hash2(a, b, 77) * 22 })));
export const CYCLE = 22, GO = 9;
/** What the lights at a crossing say: which axis may go, and whether it is about to stop. */
export function light(c, t) { const m = (t + c.off) % CYCLE, x = m < CYCLE / 2, k = x ? m : m - CYCLE / 2; return { x: x && k < GO ? 'green' : x && k < GO + 0.9 ? 'amber' : 'red', z: !x && k < GO ? 'green' : !x && k < GO + 0.9 ? 'amber' : 'red' }; }
/** Street lamps, for the eye and for the light they give. */
export const POSTS = []; for (const [list, along] of [[AVES_Z, true], [AVES_X, false]]) for (const c of list) for (let k = 0; k < 16; k++) { const u = (along ? 2450 : -110) + k * 20 + (k % 4 ? 0 : 3), s = k % 2 ? 1 : -1, x = along ? u : c + s * 7.7, z = along ? c + s * 7.7 : u, [q] = along ? [AVES_X] : [AVES_Z]; if (q.some((v) => Math.abs(v - u) < 9) || u > (along ? 2760 : 200)) continue; { const p = bend(x, z), q = bend(x + (along ? 0 : -s), z + (along ? -s : 0)), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; POSTS.push({ ...p, dx: (q.x - p.x) / l, dz: (q.z - p.z) / l }); } }
/** Parked at the kerb. kinds are those of vehicles/motors.js and fleet.js. */
export const KERBSIDE = []; for (const [list, along] of [[AVES_Z, true], [AVES_X, false]]) for (const [n, c] of list.entries()) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const r = hash2(n * 7 + k, s + (along ? 3 : 9), 88); if (r > 0.42) continue; const u = (along ? 2480 : -80) + k * 80 + (hash2(k, n, s + 5) - 0.5) * 22, kind = r < 0.1 ? 'taxi' : r < 0.2 ? 'hatch' : r < 0.27 ? 'saloon' : r < 0.33 ? 'jeep' : r < 0.38 ? 'rickshaw' : 'van', yaw = along ? (s < 0 ? Math.PI / 2 : -Math.PI / 2) : s < 0 ? Math.PI : 0; KERBSIDE.push({ kind, ...bend(along ? u : c + s * 5.95, along ? c + s * 5.95 : u), yaw: yaw + swing(along ? u : c, along ? c : u, along ? 'x' : 'z'), k: Math.floor(r * 97) }); }
KERBSIDE.push({ kind: 'saloon', x: 2706, z: -20, yaw: Math.PI / 2, k: 0, black: true }, { kind: 'jeep', x: 2706, z: -14.5, yaw: Math.PI / 2, k: 1 }, { kind: 'hatch', x: 2698, z: -9, yaw: Math.PI / 2, k: 3 });
