// The farms of Morgaon: twenty-four fields between the village and the sea, the yards, the paddock and the lanes, and who works
// there. Numbers only: no rendering, no DOM.
import { bend, bendLine, swing, unbend } from './bend.js';
import { smooth } from '../core/math.js';

export const FARM = { name: 'The farms of Morgaon', x0: 884, x1: 1468, z0: -1642, z1: -1196 };
const W = 92, D = 68, LANE = 5.5, X = [0, 1, 2, 3, 4, 5].map((i) => FARM.x0 + 4 + i * (W + LANE)), Z = [0, 1, 2, 3, 4, 5].map((j) => FARM.z0 + 4 + j * (D + LANE));
/** What grows, how far apart, and the colour of its earth. */
export const CROPS = { wheat: { gap: 1.9, soil: [0.72, 0.6, 0.34] }, mustard: { gap: 1.9, soil: [0.62, 0.62, 0.26] }, cane: { gap: 2.3, soil: [0.5, 0.42, 0.28] }, rice: { gap: 1.9, soil: [0.36, 0.44, 0.3] }, maize: { gap: 2.1, soil: [0.56, 0.44, 0.28] }, cotton: { gap: 1.9, soil: [0.52, 0.38, 0.26] }, greens: { gap: 1.7, soil: [0.46, 0.34, 0.22] }, fallow: { gap: 0, soil: [0.5, 0.35, 0.22] }, grass: { gap: 0, soil: [0.4, 0.6, 0.3] }, yard: { gap: 0, soil: [0.8, 0.66, 0.46] } };
const GRID = ['wheat yard mustard cane wheat rice', 'greens cotton wheat maize grass rice', 'mustard yard fallow wheat grass cane', 'wheat maize greens yard mustard wheat', 'cane wheat mustard cotton fallow maize', 'rice rice wheat greens wheat mustard'].map((r) => r.split(' '));
/** Something that was put down on the plan, where it stands now. */
export const sown = (q) => ({ ...q, ...bend(q.x, q.z), ...(q.yaw !== undefined && { yaw: q.yaw + swing(q.x, q.z) }) });
/** Every field: { id, crop, x0, x1, z0, z1, x, z }. */
export const FIELDS = GRID.flatMap((r, j) => r.map((crop, i) => ({ id: j * 6 + i, i, j, crop, x0: X[i], x1: X[i] + W, z0: Z[j], z1: Z[j] + D, x: X[i] + W / 2, z: Z[j] + D / 2 })));
export const yards = FIELDS.filter((f) => f.crop === 'yard'), PADDOCK = FIELDS.find((f) => f.i === 4 && f.j === 1), MEADOW = FIELDS.find((f) => f.i === 4 && f.j === 2), JOB = FIELDS.find((f) => f.crop === 'fallow' && f.i === 2), WORKED = [FIELDS.find((f) => f.crop === 'fallow' && f.i === 4), FIELDS[25]];
/** How much of a place is farm, 0 to 1. */
export const farmAt = (x, z) => { if (x < FARM.x0 - 90 || x > FARM.x1 + 90 || z < FARM.z0 - 90 || z > FARM.z1 + 90) return 0; const p = unbend(x, z); return smooth(46, 6, Math.max(FARM.x0 - p.x, p.x - FARM.x1, FARM.z0 - p.z, p.z - FARM.z1)); };
export const fieldAt = (x, z) => { if (farmAt(x, z) < 1) return null; const p = unbend(x, z); return FIELDS.find((f) => p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1) ?? null; };
/** The earth lane from Morgaon through the middle of it, and one across. */
export const LANES = [[[836, -1472], [872, -1436], [930, FARM.z0 + 4 + 3 * (D + LANE) - LANE / 2], [1180, FARM.z0 + 4 + 3 * (D + LANE) - LANE / 2], [1462, FARM.z0 + 4 + 3 * (D + LANE) - LANE / 2]], [[X[2] - LANE / 2, FARM.z0 + 6], [X[2] - LANE / 2, -1420], [X[2] - LANE / 2, FARM.z1 - 8]]].map((L) => bendLine(L.map(([x, z]) => ({ x, z })), 60).map((p) => [p.x, p.z]));
/** The farmhouses, as plots like all the others: middle, size, front. */
export const HOUSES = yards.flatMap((f, k) => [{ x: f.x - 26, z: f.z - 16, w: 15, d: 12, yaw: 0, faces: ['S'] }, { x: f.x + 4, z: f.z - 20, w: 13, d: 11, yaw: 0.05 * (k - 1), faces: ['S'] }]).map(sown);
export const BARNS = yards.map((f) => ({ x: f.x + 30, z: f.z - 12, yaw: 0 })).map(sown), WELLS = yards.map((f) => ({ x: f.x - 8, z: f.z + 12 })).map(sown);
/** Vehicles that stand on the farms: some are for whoever asks. */
export const STANDS = [...yards.map((f, k) => ({ kind: 'tractor', x: f.x + 14, z: f.z + 8, yaw: Math.PI / 2 + k * 0.3, k })), ...[0, 1, 2, 3].map((k) => ({ kind: 'horse', x: PADDOCK.x0 + 14 + k * 5.5, z: PADDOCK.z1 - 7, yaw: 0.4 * k, k })), { kind: 'horse', x: 60, z: 303, yaw: 1.4, k: 1 }, { kind: 'horse', x: 66, z: 305, yaw: 1.9, k: 2 }].map(sown);
/** Animals that live out here: kind, how many, where, and how far they wander. */
export const HERDS = [{ kind: 'cow', n: 7, x: MEADOW.x, z: MEADOW.z, r: 28 }, { kind: 'buffalo', n: 4, x: MEADOW.x + 20, z: MEADOW.z - 14, r: 18 }, { kind: 'horse', n: 10, x: PADDOCK.x + 10, z: PADDOCK.z - 6, r: 26 }, ...yards.flatMap((f) => [{ kind: 'sheep', n: 6, x: f.x + 26, z: f.z - 28, r: 8 }, { kind: 'pig', n: 3, x: f.x - 34, z: f.z + 20, r: 6 }, { kind: 'goat', n: 4, x: f.x + 24, z: f.z + 18, r: 9 }, { kind: 'dog', n: 1, x: f.x - 6, z: f.z, r: 14 }, { kind: 'cat', n: 1, x: f.x - 20, z: f.z - 6, r: 9 }, { kind: 'cow', n: 2, x: f.x + 30, z: f.z + 4, r: 6 }, { kind: 'hen', n: 7, x: f.x - 14, z: f.z + 3, r: 9 }])].map(sown);
