// The railway and the metro as lines on the map: where they run, how high, where they stop, and where every train is at any
// moment. A train is not a thing that has to be remembered: ask the clock, and it says where it is. No rendering, no DOM.
import { bend } from './bend.js';
import { clamp, wrapAngle } from '../core/math.js';
import { DATA } from './rail-data.js';

const G = 32, key = (i, j) => (i + 512) * 1024 + j + 512;
/** track: how far each track lies from the middle. car: how long one is, n: how many. top, acc: metres a second. gap: seconds between trains, about. */
const KIND = {
  rail: { name: 'The railway', short: 'train', car: 20, n: 4, track: 2.1, top: 31, acc: 0.85, dwell: 17, turn: 30, trains: 7, fare: 20, open: true, hue: 0x6a2f8a },
  metro: { name: 'The metro', short: 'metro', car: 18, n: 3, track: 2.05, top: 21, acc: 1.05, dwell: 15, turn: 28, trains: 8, fare: 10, open: false, hue: 0x1f8f96 },
};
export const HALF = 4.3, FLOOR = 1.12, PLAT = 1.1, EDGE = 3.66, WIDE = 7.4;
export const LINES = Object.entries(DATA).map(([id, d]) => {
  const P = d.pts.split(';').map((s) => { const [x, z, y] = s.split(',').map(Number); return { ...bend(x, z), y }; }), L = { id, ...KIND[id], pts: P, reach: d.len / 2 + 2 }; let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); p.s = s; }); L.len = s;
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l; p.nx = -p.dz; p.nz = p.dx; });
  L.stops = d.stops.map((q, k) => { const p = P[q.i]; return { id: q.id, k, line: L, name: q.name, i: q.i, s: p.s, x: p.x, y: p.y, z: p.z, yaw: Math.atan2(p.dx, p.dz), end: k === 0 ? -1 : k === d.stops.length - 1 ? 1 : 0 }; });
  // How fast it may go at each place: bends hold it back, and it has to come to rest wherever it stops.
  const v = P.map((p, i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)], t = Math.abs(wrapAngle(Math.atan2(b.dx, b.dz) - Math.atan2(a.dx, a.dz))); return Math.min(L.top, Math.sqrt((1.5 * (b.s - a.s)) / Math.max(t, 1e-4))); }); for (const q of L.stops) v[q.i] = 0;
  for (let i = 1; i < P.length; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * L.acc * (P[i].s - P[i - 1].s))); for (let i = P.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * L.acc * (P[i + 1].s - P[i].s)));
  let t = 0; P.forEach((p, i) => { p.v = v[i]; if (i > L.stops[0].i && i <= L.stops.at(-1).i) t += (2 * (p.s - P[i - 1].s)) / (v[i] + v[i - 1]); p.t = t; });
  /* one whole round: out, turn, back, turn */
  L.plan = []; let at = 0; const N = L.stops.length; for (const dir of [1, -1]) for (let k = 0; k < N; k++) { const q = L.stops[dir > 0 ? k : N - 1 - k], next = L.stops[dir > 0 ? k + 1 : N - 2 - k], wait = k === 0 ? L.turn : k === N - 1 ? 0 : L.dwell; if (wait) { L.plan.push({ t0: at, t1: at + wait, stop: q, dir }); at += wait; } if (next) { const l = Math.abs(P[next.i].t - P[q.i].t); L.plan.push({ t0: at, t1: at + l, from: q, to: next, dir }); at += l; } } L.round = at; return L;
});
export const RAIL = LINES.find((l) => l.id === 'rail'), METRO = LINES.find((l) => l.id === 'metro'), STOPS = LINES.flatMap((l) => l.stops);

// ------------------------------------------------------------------ places along a line
/** s metres from the beginning, lat metres to the right of the middle: { x, y, z, dx, dz }. */
export function at(L, s, lat = 0, out = {}) { const P = L.pts; s = clamp(s, 0, L.len); let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].s <= s) a = m; else b = m; } const A = P[a], B = P[b], t = (s - A.s) / (B.s - A.s || 1), nx = A.nx + (B.nx - A.nx) * t, nz = A.nz + (B.nz - A.nz) * t; out.x = A.x + (B.x - A.x) * t + nx * lat; out.z = A.z + (B.z - A.z) * t + nz * lat; out.y = A.y + (B.y - A.y) * t; out.dx = nz; out.dz = -nx; return out; }
const cells = new Map(); for (const L of LINES) for (let i = 1; i < L.pts.length; i++) { const a = L.pts[i - 1], b = L.pts[i], r = 18, q = { L, i, a, b }; for (let u = Math.floor((Math.min(a.x, b.x) - r) / G); u <= Math.floor((Math.max(a.x, b.x) + r) / G); u++) for (let v = Math.floor((Math.min(a.z, b.z) - r) / G); v <= Math.floor((Math.max(a.z, b.z) + r) / G); v++) { const k = key(u, v); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); } }
/** The line that passes nearest, up to eighteen metres away: { line, s, lat: to the right of it, d, y } or null. only: which line. */
export function railAt(x, z, only = null) { let best = null, m = 18; for (const q of cells.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []) { if (only && q.L !== only) continue; const { a, b } = q, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < m) { m = d; const l = Math.sqrt(l2); best = { line: q.L, i: q.i, s: a.s + (b.s - a.s) * t, d, y: a.y + (b.y - a.y) * t, lat: ((x - px) * -dz + (z - pz) * dx) / l }; } } return best; }
/** The pieces of line in this square of the map, by the middle of each piece. */
export function piecesIn(x0, z0, size) { const out = []; const seen = new Set(); for (const x of [x0 + 1, x0 + size / 2, x0 + size - 1]) for (const z of [z0 + 1, z0 + size / 2, z0 + size - 1]) for (const q of cells.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []) { if (seen.has(q)) continue; seen.add(q); const u = (q.a.x + q.b.x) / 2, v = (q.a.z + q.b.z) / 2; if (u >= x0 && u < x0 + size && v >= z0 && v < z0 + size) out.push(q); } return out; }
/** From the frame of a stop to the world and back. Its z runs along the line, its x to the left. */
export const outOf = (q, x, z) => ({ x: q.x + x * Math.cos(q.yaw) + z * Math.sin(q.yaw), z: q.z - x * Math.sin(q.yaw) + z * Math.cos(q.yaw) });
export const inTo = (q, x, z) => { const a = x - q.x, b = z - q.z, s = Math.sin(q.yaw), c = Math.cos(q.yaw); return { x: a * c - b * s, z: a * s + b * c }; };
/** Which sides of a stop have a platform: 1 is the left of the line, -1 the right. At the ends only one is used. */
export const sidesOf = (q) => (q.end < 0 ? [-1] : q.end > 0 ? [1] : [1, -1]);
/** Where the stairs come down, once somebody has found a place for them: see stairsOf in rail-build.js. The nearest stop. */
export function stopNear(p, r = 80) { let best = null; for (const q of STOPS) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < r) { r = d; best = q; } } return best; }
/** Must a building make way? w, d, yaw: its plot. */
export function inTheWay(q) {
  const s = Math.sin(q.yaw), c = Math.cos(q.yaw), R = Math.hypot(q.w, q.d) / 2; for (const [i, j] of [[-R, -R], [0, -R], [R, -R], [-R, 0], [0, 0], [R, 0], [-R, R], [0, R], [R, R]]) for (const e of cells.get(key(Math.floor((q.x + i) / G), Math.floor((q.z + j) / G))) ?? []) for (const p of [e.a, e.b]) { const x = p.x - q.x, z = p.z - q.z, a = Math.max(0, Math.abs(x * c - z * s) - q.w / 2), b = Math.max(0, Math.abs(x * s + z * c) - q.d / 2); if (a * a + b * b < 5.6 ** 2) return true; }
  for (const t of STOPS) { if (Math.hypot(t.x - q.x, t.z - q.z) > 60 + R) continue; const p = inTo(t, q.x, q.z), a = Math.abs(Math.cos(q.yaw - t.yaw)), b = Math.abs(Math.sin(q.yaw - t.yaw)); if (Math.abs(p.x) < 11.4 + (q.w * a + q.d * b) / 2 && Math.abs(p.z) < t.line.reach + 2 + (q.w * b + q.d * a) / 2 && !(p.x > 0 && t.end < 0 && p.x - (q.w * a + q.d * b) / 2 > 5.6) && !(p.x < 0 && t.end > 0 && -p.x - (q.w * a + q.d * b) / 2 > 5.6)) return true; } return false;
}

// ------------------------------------------------------------------ where every train is
/** Between two pieces of line the speed grows evenly. t: seconds since it left, along the way there. */
function runAt(L, from, to, t) { const P = L.pts, dir = to.i > from.i ? 1 : -1, T = P[from.i].t + dir * t; let a = Math.min(from.i, to.i), b = Math.max(from.i, to.i); while (b - a > 1) { const m = (a + b) >> 1; if (P[m].t <= T) a = m; else b = m; } const A = P[a], B = P[b], h = B.t - A.t || 1, u = clamp(T - A.t, 0, h), acc = (B.v - A.v) / h; return { s: A.s + A.v * u + 0.5 * acc * u * u, v: A.v + acc * u }; }
/** Train k of a line at time T: { s: of its middle, v, dir, stop: where it stands, or null, since, left: until it goes, from, to: where next }. */
export function trainAt(L, k, T, out = {}) {
  let t = (T + (k * L.round) / L.trains) % L.round; if (t < 0) t += L.round; let e = L.plan[0]; for (const q of L.plan) if (t >= q.t0 && t < q.t1) { e = q; break; } out.k = k; out.line = L; out.dir = e.dir; out.since = t - e.t0; out.left = e.t1 - t; const N = L.stops.length;
  if (e.stop) { out.stop = e.stop; out.s = e.stop.s; out.v = 0; out.from = e.stop; out.to = L.stops[e.stop.k + e.dir]; } else { const r = runAt(L, e.from, e.to, out.since); out.stop = null; out.s = r.s; out.v = r.v; out.from = e.from; out.to = e.to; } void N; return out;
}
/** How far to the right of the middle a train going this way is, s metres along. It keeps left, and changes over after an end of the line. */
export function latAt(L, s, dir) { const a = L.stops[0].s, b = L.stops.at(-1).s, d = dir > 0 ? s - a : b - s, k = clamp((d - L.reach - 8) / 46, 0, 1), e = k * k * (3 - 2 * k); return -dir * L.track * (2 * e - 1); }
/** Which side of the train the platform is on, as its passengers face: 1 left, -1 right. */
export const doorSide = (stop, dir) => (stop.end === 0 ? 1 : (stop.end < 0 ? -1 : 1) * dir);
/** One carriage: { x, y, z, yaw, pitch }, for one whose middle is o metres behind the middle of the train. */
const A1 = {}, A2 = {}; export function carAt(t, o, out = {}) { const L = t.line, s = t.s - t.dir * o, h = L.car * 0.36, a = s + t.dir * h, b = s - t.dir * h; at(L, a, latAt(L, a, t.dir), A1); at(L, b, latAt(L, b, t.dir), A2); const dx = A1.x - A2.x, dz = A1.z - A2.z, l = Math.hypot(dx, dz) || 1; out.x = (A1.x + A2.x) / 2; out.y = (A1.y + A2.y) / 2; out.z = (A1.z + A2.z) / 2; out.yaw = Math.atan2(dx, dz); out.pitch = -Math.atan2(A1.y - A2.y, l); return out; }
export const carOffset = (L, i) => (i - (L.n - 1) / 2) * L.car;
/** How far the doors are open, 0 to 1. */
export const doorsAt = (t) => (t.line.open ? 1 : t.stop ? clamp(Math.min(t.since - 0.6, t.left - 1.6) / 1.2, 0, 1) : 0);
/** Seconds until the next train from here in this direction. */
export function nextTrain(stop, dir, T) { let best = 1e9; for (let k = 0; k < stop.line.trains; k++) { const t = trainAt(stop.line, k, T); if (t.stop === stop && t.dir === dir) return 0; const L = stop.line, now = (((T + (k * L.round) / L.trains) % L.round) + L.round) % L.round, e = L.plan.find((q) => q.stop === stop && q.dir === dir); if (e) best = Math.min(best, (e.t0 - now + L.round) % L.round); } return best; }
