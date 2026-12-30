// The military base in the desert, after a photograph from the air: a long runway, a ring of round shelters with a road between them, a wire
// round it all, towers, a radar, and one bunker where the special things are kept. Pure data and sums: no rendering, no DOM.
import { BASE, inside } from './atlas.js';

const W = -Math.PI / 2, E = Math.PI / 2, RING = { x: 5122, z: -1345, rx: 38, rz: 62 };
/** The road between the shelters, as pieces of taxiway. */
export const OVAL = RING, LOOP = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, b = ((i + 1) / 16) * Math.PI * 2, p = (t) => [RING.x + Math.cos(t) * RING.rx, RING.z + Math.sin(t) * RING.rz]; return [...p(a), ...p(b), 7]; });
/** kind, x, z, yaw: they face their own +z. */
export const YARD = [
  ...[-88, -52, -17, 17, 52].map((d) => { const a = (d * Math.PI) / 180, x = RING.x + Math.cos(a) * 58, z = RING.z + Math.sin(a) * 84; return { kind: 'shelter', x, z, yaw: Math.atan2(RING.x - x, (RING.z - z) * 0.62) }; }),
  { kind: 'bunker', x: 5172, z: -1492, yaw: 0 }, { kind: 'radar', x: 5196, z: -975, yaw: W }, ...[5104, 5126, 5148, 5170].map((x) => ({ kind: 'barrack', x, z: -712, yaw: 0 })), { kind: 'fueltank', x: 5196, z: -842, yaw: 0 }, { kind: 'fueltank', x: 5190, z: -842, yaw: 0 },
  ...[[4946, -1530], [5196, -1536], [5212, -1190], [5210, -920], [5178, -590], [4972, -590], [4950, -1030], [4950, -970], [4934, -1290], [4954, -760]].map(([x, z]) => ({ kind: 'tower', x, z, yaw: x > 5080 ? W : E })), { kind: 'guardhouse', x: 4948, z: -1011, yaw: E }, { kind: 'guardhouse', x: 4948, z: -989, yaw: E },
  ...[[5066, -1240], [5066, -1060], [5066, -880], [5066, -760], [5160, -1240], [5140, -760], [5150, -1462]].map(([x, z]) => ({ kind: 'mast', x, z, yaw: x < 5100 ? E : W })),
  ...[[4966, -1008, E], [4966, -992, E], [5160, -1478, 0], [5184, -1478, 0], [5096, -958, W], [5096, -1062, W], [5128, -690, 0], [5178, -960, W], [5092, -1290, 0.6], [5092, -1395, 2.4]].map(([x, z, yaw]) => ({ kind: 'bags', x, z, yaw })),
];
/** The machines, beside the first jet, gunship and tank, which have stood here longer: with those, fifteen jets of six kinds, six helicopters,
 *  thirty tanks and thirty trucks. near: how close he has to be before one is more than a picture. */
export const FIELD = [
  ...YARD.filter((q) => q.kind === 'shelter').map((q, i) => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); return [['ulka', 'trishul', 'shyen', 'rakshak', 'ulka'][i], q.x - s * 10, q.z - c * 10, q.yaw, 45]; }),
  ...[['chhaya', -1211], ['chhaya', -1188], ['shyen', -1165], ['shyen', -1118], ['ulka', -1098], ['trishul', -1078], ['vetaal', -1058], ['vetaal', -1038], ['rakshak', -1016]].map(([k, z]) => [k, 5140, z, W, 45]),
  ['rudra', 5120, -862, W], ['rudra', 5120, -838, W], ['rudra', 5120, -814, W], ['hansa', 5150, -862, W, 0, 2], ['hansa', 5150, -838, W, 0, 2],
  ...Array.from({ length: 29 }, (_, i) => ['mahish', i < 15 ? 4966 : 4984, -970 + (i % 15) * 7.4, E, 18]),
  ...Array.from({ length: 24 }, (_, i) => ['oont', 5100 + (i % 12) * 5.4, i < 12 ? -656 : -640, i < 12 ? Math.PI : 0, 18]), ...[-925, -915, -905].map((z) => ['oont', 5170, z, W, 18]), ['oont', 5112, -1262, 0.4, 18], ['oont', 5174, -852, W, 18], ['oont', 5174, -842, W, 18],
].map(([kind, x, z, yaw, near = 0, k = 0]) => ({ kind, x, z, yaw, k, ...(near && { near }) }));
/** What lies open in the crates, one kind in each. The first five are in the bunker. */
export const CRATES = [['agneya', -5, -7.5], ['bauchhaar', -2.4, -8], ['gaaj', 0, -9], ['chakri', 2.4, -8], ['gola', 5, -7.5]].map(([arm, x, z]) => ({ arm, x: 5172 + x, z: -1492 + z, yaw: 0 })).concat([{ arm: 'prahari', x: 5137, z: -701, yaw: 0.3 }, { arm: 'saaya', x: 5189, z: -983, yaw: 1.2 }]);
/** The wire: every piece is eight metres, with a gap where the road comes in. */
export const WIRE = BASE.flatMap((b, i) => { const a = BASE[(i + BASE.length - 1) % BASE.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 8); return Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n; return { kind: 'fence', x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), len: L / n / 8 }; }).filter((q) => !(q.x < 4950 && Math.abs(q.z + 1000) < 9)); });
/** Solid parts of each, in its own frame: [x0, y0, z0, x1, y1, z1, climbable from below?]. */
export const SOLID = {
  shelter: [[-13.2, 0, -21, -11.6, 6, 0.6], [11.6, 0, -21, 13.2, 6, 0.6], [-11.6, 5.6, -20, -7, 9, 0.6], [7, 5.6, -20, 11.6, 9, 0.6], [-7, 7.8, -19, 7, 9.4, 0.6], [-12, 0, -23.6, 12, 7, -21], [-15.8, 0, 0.8, -8.6, 6.8, 1.2], [8.6, 0, 0.8, 15.8, 6.8, 1.2]],
  bunker: [[-9.6, 0, -11.6, -8.6, 5, 5], [8.6, 0, -11.6, 9.6, 5, 5], [-9.6, 0, -11.8, 9.6, 5, -10.8], [-9.6, 4.4, -11.6, 9.6, 5.4, 5.4], [-9, 0, 4.1, -2.8, 5, 5.1], [2.8, 0, 4.1, 9, 5, 5.1], [-6.1, 0, 5, -3.1, 3.5, 5.5], [3.1, 0, 5, 6.1, 3.5, 5.5], [-20, 0, -13, -9.6, 2.4, 3], [9.6, 0, -13, 20, 2.4, 3], [-11, 0, -20, 11, 2.8, -11.8], [-8, 0, -10.4, -6.9, 3, 0.8], [6.9, 0, -10.4, 8, 3, 0.8]],
  tower: [[-2.1, 8.12, -2.1, 2.1, 8.34, 2.1], [-2.15, 8.3, 1.98, 2.15, 9.5, 2.18], [-2.15, 8.3, -2.18, 2.15, 9.5, -1.98], [1.98, 8.3, -2.15, 2.18, 9.5, 2.15], [-2.18, 8.3, -2.15, -1.98, 9.5, 2.15], ...[[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].map(([x, z]) => [x - 0.25, 0, z - 0.25, x + 0.25, 8, z + 0.25])],
  radar: [[-4.6, 0, -3.6, 4.6, 5.5, 3.6]], barrack: [[-4.3, 0, -9.2, 4.3, 3.6, 9.2]], fueltank: [[-1.6, 0, -4.4, 1.6, 3.4, 4.5]], guardhouse: [[-1.45, 0, -1.35, 1.45, 3, 1.35], [-2.8, 0, 0.8, -2, 1.1, 1.6]], mast: [[-0.45, 0, -0.45, 0.45, 3, 0.45]], bags: [[-2.2, 0, -0.25, 2.2, 1.02, 0.25]], crate: [[-0.78, 0, -0.4, 0.78, 0.72, 0.4]], fence: [[-0.12, 0, -4.05, 0.12, 3.1, 4.05]],
};
export const TALL = { shelter: 9.6, bunker: 5.6, radar: 13, tower: 12.4, barrack: 4.2, mast: 12.2, fueltank: 3.8 }, WIDE = { shelter: [30, 26], bunker: [40, 32], radar: [10, 8], tower: [5.4, 5.4], barrack: [9, 19], mast: [3, 1], fueltank: [3, 10] };
export const spotOf = (q, x, z) => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); return { x: q.x + x * c + z * s, z: q.z - x * s + z * c }; };
/** All of it, as the collision world wants it. */
export function solids(ground) {
  const out = []; for (const q of [...YARD, ...WIRE, ...CRATES.map((c) => ({ ...c, kind: 'crate' }))]) { const s = Math.sin(q.yaw), c = Math.cos(q.yaw), y = ground(q.x, q.z), k = q.len ?? 1; if (FRAIL[q.kind] && !q.frail) q.frail = { kind: q.kind, h: FRAIL[q.kind][0], face: [c, -s], flat: FRAIL[q.kind][1], gone: false }; for (const [x0, y0, z0, x1, y1, z1] of SOLID[q.kind]) { const P = [[x0, z0 * k], [x1, z0 * k], [x1, z1 * k], [x0, z1 * k]].map(([a, b]) => [q.x + a * c + b * s, q.z - a * s + b * c]), X = P.map((p) => p[0]), Z = P.map((p) => p[1]); out.push({ x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), y0: y + y0 - (y0 ? 0 : 0.5), y1: y + y1, sheer: true, soft: q.kind === 'fence' || q.kind === 'mast' || q.kind === 'tower', ...(q.frail && { brittle: q.frail }), o: { x: q.x, z: q.z, s, c, x0, x1, z0: z0 * k, z1: z1 * k } }); } } return out;
}
/** Lamps that burn by day as well: in the bunker, and in every shelter. [x, y, z, how strong, only at night] */
export const BASE_LAMPS = [...[[-4, -4], [4, -4], [-4, -9], [4, -9]].map(([x, z]) => [5172 + x, 3.6, -1492 + z, 4.5, false, YARD.find((q) => q.kind === 'bunker')]), ...YARD.filter((q) => q.kind === 'shelter').map((q) => { const p = spotOf(q, 0, -9); return [p.x, 6, p.z, 4, false, q]; })];
/** What a car, or a tank, goes straight through: [how tall, whether it is flat]. */
export const FRAIL = { fence: [3.1, true], mast: [12, false] };
export const inBase = (p) => p.x > 4900 && p.x < 5240 && inside(BASE, p.x, p.z);
/** Who stands where. path: they walk it. up: on top of a tower. */
export const GUARDS = [
  ...[[4954, -1005, W, 'guard'], [4954, -995, W, 'guard'], [4970, -1006, W, 'scout'], [4970, -994, W, 'guard']].map(([x, z, yaw, kind]) => ({ x, z, yaw, kind })),
  ...YARD.filter((q) => q.kind === 'tower').map((q) => ({ x: q.x, z: q.z, yaw: q.yaw, kind: 'sniper', up: 8.36 })),
  { x: 5169, z: -1482, yaw: 0, kind: 'heavy' }, { x: 5175, z: -1482, yaw: 0, kind: 'heavy' }, { x: 5160, z: -1475, yaw: 0, kind: 'guard' }, { x: 5184, z: -1475, yaw: 0, kind: 'guard' }, { x: 5172, z: -1495, yaw: 0, kind: 'scout' },
  { x: 5184, z: -972, yaw: W, kind: 'guard' }, { x: 5184, z: -980, yaw: W, kind: 'scout' }, { x: 5124, z: -1010, yaw: W, kind: 'heavy' }, { x: 5112, z: -996, yaw: W, kind: 'guard' }, { x: 5112, z: -1024, yaw: W, kind: 'guard' }, { x: 5128, z: -940, yaw: W, kind: 'guard' }, { x: 5128, z: -962, yaw: W, kind: 'scout' }, { x: 5118, z: -884, yaw: W, kind: 'guard' },
  { x: 5115, z: -696, yaw: 0, kind: 'guard' }, { x: 5137, z: -694, yaw: 0, kind: 'scout' }, { x: 5159, z: -696, yaw: 0, kind: 'guard' },
  ...[[[5000, -900], [5000, -1120]], [[5010, -1200], [5010, -1420]], [[5100, -1300], [5140, -1300], [5144, -1390], [5100, -1390]], [[5080, -1140], [5160, -1140]], [[5006, -820], [5006, -650]], [[5100, -770], [5180, -770]]].flatMap((path, i) => [0, 1].map((k) => ({ x: path[0][0] + k * 1.6, z: path[0][1] - k * 1.2, yaw: 0, kind: k && i % 2 ? 'scout' : 'guard', path: path.map(([x, z]) => ({ x: x + k * 1.6, z: z - k * 1.2 })) }))),
];
