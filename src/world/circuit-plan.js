// The Kharghar Circuit: an island of its own in the bay beside downtown, one road out to it, and one lap. Pure data and sums.
const loop = (P, n = 16) => { const out = [], N = P.length, at = (i) => P[(i + N) % N]; for (let i = 0; i < N; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); } } return out; };
/** New land: a neck from the shore, and the island. */
export const ISLE = [[2925, 36], [3010, 34], [3066, 30], [3066, -230], [3120, -290], [3300, -300], [3700, -298], [4120, -290], [4230, -220], [4262, -60], [4250, 220], [4232, 470], [4140, 600], [3900, 640], [3560, 636], [3240, 624], [3110, 560], [3072, 420], [3066, 104], [3010, 98], [2925, 92]];
/** Grass everywhere inside the shore. */
export const LAWN = [[3090, -214], [3140, -262], [3300, -276], [4110, -266], [4206, -206], [4238, -56], [4226, 214], [4208, 458], [4126, 578], [3896, 616], [3250, 600], [3130, 544], [3096, 414], [3090, 110]];
/** From the end of the last lane of downtown to the gate of the paddock. */
export const WAY = { from: [2946, 64], c: 1, pts: [[3000, 65], [3060, 64], [3090, 58], [3104, 40], [3106, 0], [3106, -140], [3112, -184], [3134, -212], [3180, -222], [3300, -223], [3560, -223]] };
const STEP = 4, raw = loop([[3300, -120], [3560, -120], [3820, -120], [4040, -116], [4150, -60], [4176, 60], [4120, 160], [4100, 260], [4150, 370], [4110, 490], [3990, 540], [3860, 490], [3760, 400], [3620, 372], [3490, 430], [3390, 530], [3270, 530], [3190, 440], [3200, 330], [3300, 270], [3450, 250], [3520, 170], [3460, 90], [3300, 70], [3190, 30], [3184, -70]]);
/** One lap, a point every four metres: { x, z, s, tx, tz: which way it goes, bend: 1 / radius, to the left positive }. */
export const LAP = (() => { const L = [...raw, raw[0]], S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const len = S.at(-1), n = Math.round(len / STEP), out = []; let j = 0; for (let i = 0; i < n; i++) { const s = (i / n) * len; while (S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j]); out.push({ x: L[j][0] + (L[j + 1][0] - L[j][0]) * t, z: L[j][1] + (L[j + 1][1] - L[j][1]) * t, s }); }
  out.forEach((p, i) => { const a = out[(i + n - 1) % n], b = out[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; }); out.forEach((p, i) => { const a = out[(i + n - 3) % n], b = out[(i + 3) % n]; p.bend = (a.tz * b.tx - a.tx * b.tz) / ((6 * len) / n); }); out.len = len; return out; })();
export const LEN = LAP.len, HALF = 8, WALL = 15, LINE = 330;
/** A point s metres round the lap, and off metres to the left of its middle. */
export function onLap(s, off = 0) { const n = LAP.length, u = ((((s % LEN) + LEN) % LEN) / LEN) * n, i = Math.floor(u) % n, t = u - Math.floor(u), a = LAP[i], b = LAP[(i + 1) % n], tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t, l = Math.hypot(tx, tz); return { x: a.x + (b.x - a.x) * t + (tz / l) * off, z: a.z + (b.z - a.z) * t - (tx / l) * off, yaw: Math.atan2(tx, tz), bend: a.bend + (b.bend - a.bend) * t }; }
const cells = new Map(), C = 48, key = (i, j) => i * 4096 + j; LAP.forEach((p, i) => { const a = Math.floor(p.x / C), b = Math.floor(p.z / C); for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) { const k = key(u, v); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); } });
/** How far round the lap this is, and how far to the left of the middle. near: only this part of the lap counts (metres), for places where it passes close to itself. */
export function lapAt(x, z, near = null) { let d = 1e9, at = -1; for (const i of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) { const p = LAP[i]; if (near !== null) { const g = Math.abs(((p.s - near + LEN * 1.5) % LEN) - LEN / 2); if (g > 160) continue; } const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; at = i; } } if (at < 0) return null; const p = LAP[at], dx = x - p.x, dz = z - p.z; return { s: (p.s + dx * p.tx + dz * p.tz + LEN) % LEN, off: dx * p.tz - dz * p.tx, d: Math.sqrt(d) }; }
/** Is this on the island, m metres in from its edge? */
export const onIsle = (x, z) => x > 3066 && x < 4265 && z > -302 && z < 642;
/** Where the grid stands: two by two behind the line. */
export const grid = (i) => onLap(LINE - 9 - i * 8, i % 2 ? -3.4 : 3.4);
/** The pits: garages north of the straight, and the gap in the barrier by which one drives out of them. */
export const PIT = { x0: 3330, x1: 3520, z0: -202, z1: -184, gate: [3554, 3602] };
/** Seats: x, z the middle of the front row; they rise backwards, away from the track. yaw: which way people look. */
export const STANDS = [{ x: 3650, z: -100, w: 190, rows: 12, yaw: Math.PI }, { x: 3760, z: -142, w: 150, rows: 9, yaw: 0 }, { x: 3330, z: 550, w: 110, rows: 8, yaw: Math.PI }];
/** Is there a wall here? side: 1 to the left of the way it is driven. */
export const walled = (p, side) => !(side > 0 && p.z < -90 && p.x > PIT.gate[0] && p.x < PIT.gate[1]);
/** Where one stops to be put on the grid, and where Billu keeps his book. */
export const START = { x: onLap(LINE - 40).x, z: onLap(LINE - 40).z }, BOOK = { x: 3612, z: -150, yaw: -Math.PI / 2 };
