// How people pray: the poses of the temple and of the mosque, and the order they come in. Pure numbers: no rendering, no DOM.
// A pose, for somebody with legs of 0.84 m. legs: [thigh, how far out, shin, how far out, foot] as angles from straight down, forward is plus; the same for
// both, or one for each. at: where the knees (rest 1) or the ankles (rest 0) are. back: hips, spine, chest, neck, head. hand: where it is, where the fingers
// point, where the palm looks and how far it is closed, for the left one; the right one is its mirror unless `other` says so.
const UP = [0, 0, 0, 0, 0], KNEES = [0.02, 0.1, -1.52, 0.02, 2.75], HEELS = [1.23, 0.16, -1.56, -0.12, 2.95], IN = [-1, 0, 0], FRONT = [0, 0, 1];
export const POSES = {
  // ---- the temple: on both knees with the head bowed; on one knee, looking up; the same with the hands clasped; on both knees, looking up; arms held high; bent to the floor
  bowed: { legs: KNEES, at: 0.18, rest: 1, back: [0.02, 0.2, 0.2, 0.34, 0.4], hand: [[0.021, 0.97, 0.34], [0, 1, 0.12], IN, 0.05] },
  oneknee: { legs: [1.5, 0.1, 0.02, 0, 0], legs2: [-0.12, 0.06, -1.76, 0, 1.4], at: 0.1, rest: 1, back: [-0.02, 0.02, 0, -0.14, -0.28], hand: [[0.021, 1.2, 0.37], [0, 1, 0.12], IN, 0.05] },
  clasped: { legs: [1.5, 0.1, 0.02, 0, 0], legs2: [-0.12, 0.06, -1.76, 0, 1.4], at: 0.1, rest: 1, back: [0.02, 0.05, 0.02, -0.12, -0.2], hand: [[0.034, 1.1, 0.4], [-0.35, 0.8, 0.5], [-1, -0.2, -0.1], 1.35] },
  lifted: { legs: KNEES, at: 0.18, rest: 1, back: [0, 0, -0.02, -0.14, -0.26], hand: [[0.021, 1.19, 0.34], [0, 1, 0.1], IN, 0.05] },
  high: { legs: KNEES, at: 0.18, rest: 1, back: [-0.04, -0.08, -0.08, -0.14, -0.22], hand: [[0.085, 1.5, 0.33], [0, 1, 0.12], IN, 0.05] },
  floor: { legs: [0.02, 0.12, -1.76, 0, 1.45], at: 0.1, rest: 1, back: [1.18, 0.38, 0.22, 0.1, 0.16], hand: [[0.11, 0.055, 0.98], [0, -0.03, 1], [0, 1, 0], 0.2] },
  // ---- the mosque: hands at the ears; folded; bent with the hands on the knees; upright; forehead on the floor; sitting on the heels; hands open; with the book
  ears: { legs: UP, at: -0.2, rest: 0, back: [0, 0.02, 0, 0, 0.04], hand: [[0.165, 1.55, 0.07], [0, 1, 0], FRONT, 0.05] },
  folded: { legs: UP, at: -0.2, rest: 0, back: [0, 0.03, 0.02, 0.12, 0.2], hand: [[-0.045, 1.13, 0.185], [-1, 0.12, 0.06], [0, 0, -1], 0.1], other: [[0.035, 1.17, 0.215], [1, 0.06, -0.02], [0, 0, -1], 0.1] },
  bent: { legs: [0.13, 0.05, 0.1, 0, 0], at: -0.2, rest: 0, back: [1.1, 0.2, 0.12, 0.05, 0.05], hand: [[0.115, 0.52, 0.0], [0, -1, 0.12], [0, -0.1, -1], 0.35] },
  upright: { legs: UP, at: -0.2, rest: 0, back: [0, 0.02, 0, 0.08, 0.12], hand: [[0.25, 0.83, 0.02], [0, -1, 0.06], IN, 0.3] },
  kneeling: { legs: KNEES, at: 0.2, rest: 1, back: [0.14, 0.12, 0.05, 0.1, 0.1], hand: [[0.13, 0.42, 0.12], [0, -1, 0.3], [0, -0.3, -1], 0.2] },
  prostrate: { legs: [0.12, 0.12, -1.76, 0, 1.4], at: 0.2, rest: 1, back: [1.42, 0.52, 0.3, 0.12, -0.02], hand: [[0.2, 0.045, 0.62], [0, 0, 1], [0, -1, 0], 0.03] },
  sitting: { legs: HEELS, at: 0.4, rest: 1, back: [0.04, 0.06, 0.04, 0.18, 0.26], hand: [[0.125, 0.245, 0.24], [-0.05, -0.12, 1], [0, -1, -0.1], 0.12] },
  asking: { legs: HEELS, at: 0.4, rest: 1, back: [0, 0.02, 0, -0.04, -0.08], hand: [[0.075, 0.64, 0.3], [-0.05, 0.82, 0.5], [-0.25, 0.5, -0.8], 0.28] },
  begging: { legs: HEELS, at: 0.4, rest: 1, back: [-0.02, -0.02, -0.04, -0.16, -0.3], hand: [[0.09, 0.79, 0.31], [-0.05, 0.95, 0.24], [-0.3, 0.25, -0.9], 0.22] },
  reading: { legs: [1.5, 0.72, -1.3, -1.1, 0.05], at: 0.2, rest: 1, back: [0.06, 0.16, 0.12, 0.24, 0.34], hand: [[0.1, 0.3, 0.44], [-0.4, -0.2, 0.9], [0, -1, -0.2], 0.25] },
  standing: { legs: UP, at: 0, rest: 0, back: [0, 0, -0.02, -0.02, -0.06], hand: [[0.09, 1.24, 0.32], [-0.05, 0.85, 0.45], [-0.25, 0.45, -0.85], 0.25] },
};
const both = (h) => [[-h[0][0], h[0][1], h[0][2]], [-h[1][0], h[1][1], h[1][2]], [-h[2][0], h[2][1], h[2][2]], h[3]];
/** A pose as one row of numbers, so that two of them can be mixed. */
const row = (n) => { const q = POSES[n]; return [...q.legs, ...(q.legs2 ?? q.legs), q.at, q.rest, ...q.back, ...q.hand.flat(), ...(q.other ?? both(q.hand)).flat()]; }, ROWS = Object.fromEntries(Object.keys(POSES).map((n) => [n, row(n)]));
export const between = (a, b, k) => (k <= 0 || a === b ? ROWS[a] : k >= 1 ? ROWS[b] : ROWS[a].map((v, i) => v + (ROWS[b][i] - v) * k));
/** What follows what, and for how many seconds each is kept. */
export const ORDER = {
  namaz: [['ears', 2.2], ['folded', 9], ['bent', 5], ['upright', 2.4], ['kneeling', 0], ['prostrate', 6], ['sitting', 4], ['prostrate', 6], ['sitting', 10], ['asking', 8], ['kneeling', 0], ['upright', 1.6]],
  puja: [['lifted', 7], ['bowed', 9], ['floor', 6], ['bowed', 6], ['high', 5]], knee: [['oneknee', 9], ['clasped', 11]], bow: [['bowed', 12], ['lifted', 8], ['floor', 7]], dua: [['asking', 14], ['begging', 10], ['sitting', 6]], book: [['reading', 60]], stand: [['standing', 40]],
  worship: [['lifted', 0.6], ['bowed', 0.5], ['floor', 0.7], ['bowed', 1]], thanks: [['kneeling', 0], ['prostrate', 0.8], ['sitting', 0.4], ['asking', 2]],
};
const MOVE = 1.5, SPLIT = 3; // seconds from one to the next, and how many steps of it are written down
/** Every moment that has to be written down for the crowd, and for each order the row of them it goes through. */
export const { MOMENTS, LINES } = (() => {
  const MOMENTS = [], LINES = {}, seen = new Map(), add = (a, b, k) => { const key = k ? `${a} ${b} ${k}` : a; if (!seen.has(key)) { seen.set(key, MOMENTS.length); MOMENTS.push([a, b, k]); } return seen.get(key); };
  for (const [n, L] of Object.entries(ORDER)) { const P = []; let t = 0; L.forEach(([a, stay], i) => { const b = L[(i + 1) % L.length][0]; P.push([t, add(a, a, 0)]); if (stay) { t += stay; P.push([t, add(a, a, 0)]); } if (L.length > 1) for (let j = 1; j < SPLIT; j++) P.push([t + (MOVE * j) / SPLIT, add(a, b, j / SPLIT)]); if (L.length > 1) t += MOVE; }); P.push([t, P[0][1]]); LINES[n] = { P, len: t }; }
  return { MOMENTS, LINES };
})();
/** Two moments and how far between them, t seconds into it. It begins again when it is over. */
export function prayer(how, t) { const { P, len } = LINES[how]; t = ((t % len) + len) % len; let i = 0; while (i < P.length - 2 && P[i + 1][0] <= t) i++; const [a, m] = P[i], [b, n] = P[i + 1]; return [m, n, b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 0]; }
/** The same for one body: the row of numbers itself. */
export function posture(how, t) { const [a, b, k] = prayer(how, t), A = between(...MOMENTS[a]), B = between(...MOMENTS[b]); return A.map((v, i) => v + (B[i] - v) * k); }
/** Who prays where, in the frame of the building: x, z, how, from when till when, and what lies in front of them. */
export const TEMPLE = [[-1.7, -3.3, 'puja', 5, 20], [0, -2.5, 'bow', 5.6, 19.5], [1.7, -3.4, 'knee', 6.2, 19], [-3.4, -1.5, 'knee', 6.8, 17], [3.5, -1.2, 'puja', 16, 20.5], [-1.9, -0.4, 'bow', 16.3, 20.5], [4.6, 2.4, 'greet', 16.5, 20.5], [-4.8, 2.8, 'puja', 16.8, 20.5]];
const HALL = [[5, 20], [5, 20], [5, 20], [12.2, 14.6], [12.2, 14.6], [17.3, 20.6], [17.3, 20.6]], RANK = [0, -1.3, 1.3, -2.6, 2.6, -3.9, 3.9];
export const MOSQUE = [[0, -18.6, 'namaz', 4, 22, 'imam'], ...RANK.map((x, i) => [x, -16.3, 'namaz', ...HALL[i]]), ...RANK.map((x, i) => [x * 1.02, -13.9, 'namaz', ...HALL[(i + 3) % 7]]), [-9.4, -17.4, 'book', 5, 21], [-9.6, -14.2, 'book', 13, 20.5], [9.5, -17.2, 'dua', 5, 21], [9.4, -14.4, 'dua', 11, 20], [-8.6, -11.4, 'stand', 6, 20]];
