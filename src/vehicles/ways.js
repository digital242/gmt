// The way from anywhere to anywhere by road: the wide streets of Dheradhun, the road through the desert and the avenues of
// Kharghar, joined into one web. Whoever is called on the phone comes along it. Pure logic: no rendering, no DOM.
import { clamp, wrapAngle } from '../core/math.js';
import { AVES_X, AVES_Z, WAY, roadZ } from '../world/metro-plan.js';
import { inMetro } from '../world/metro-plan.js';

const TX = [-176, -110, -33, 0, 33, 110, 176], TZ = [-176, -112, -36, 36, 112, 176], STEP = 8;
export const WEB = []; const key = new Map(), node = (x, z) => { const k = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (!key.has(k)) { key.set(k, WEB.length); WEB.push({ x, z, to: [] }); } return key.get(k); };
const tie = (a, b) => { if (a === b) return; const d = Math.hypot(WEB[a].x - WEB[b].x, WEB[a].z - WEB[b].z); if (!WEB[a].to.some(([q]) => q === b)) { WEB[a].to.push([b, d]); WEB[b].to.push([a, d]); } };
const line = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / STEP)); let was = node(x0, z0); for (let i = 1; i <= n; i++) { const q = node(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n); tie(was, q); was = q; } };
for (const x of TX) for (let i = 0; i < TZ.length - 1; i++) if (!(x === 0 && TZ[i] === -36)) line(x, TZ[i], x, TZ[i + 1]); // the stepwell is in the way of one of them
for (const z of TZ) for (let i = 0; i < TX.length - 1; i++) line(TX[i], z, TX[i + 1], z);
{ let was = node(176, 36); for (let x = 184; x <= WAY.x1 - 4; x += STEP) { const q = node(x, x < 190 ? 35.9 : x > 640 ? 40 : roadZ(x)); tie(was, q); was = q; } tie(was, node(AVES_X[0], 40)); }
for (const x of AVES_X) for (let i = 0; i < AVES_Z.length - 1; i++) line(x, AVES_Z[i], x, AVES_Z[i + 1]); for (const z of AVES_Z) for (let i = 0; i < AVES_X.length - 1; i++) line(AVES_X[i], z, AVES_X[i + 1], z);

/** The nearest bit of road to a point: [index, distance]. */
export function nearest(p) { let best = 0, d = Infinity; WEB.forEach((q, i) => { const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; best = i; } }); return [best, Math.sqrt(d)]; }
/** How far everything is from one place, by road. */
export function reach(from) {
  const D = new Float64Array(WEB.length).fill(Infinity), back = new Int32Array(WEB.length).fill(-1), open = [[0, from]]; D[from] = 0; while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [d, a] = open[m]; open[m] = open.at(-1); open.pop(); if (d > D[a]) continue; for (const [b, l] of WEB[a].to) if (d + l < D[b] - 1e-9) { D[b] = d + l; back[b] = a; open.push([D[b], b]); } } return { D, back };
}
const side = (x) => (x > 640 ? 1.85 : x > 186 ? 2.1 : 1.35);
/** A line to drive along from a to b, on the left of the road, with the corners taken off. [{ x, z, s, yaw }], s: metres from the start. */
export function route(a, b) {
  const { back, D } = reach(b); if (D[a] === Infinity) return null; const ids = [a]; while (ids.at(-1) !== b) ids.push(back[ids.at(-1)]); if (ids.length < 2) return null; const P = ids.map((i) => WEB[i]), dir = P.slice(1).map((q, i) => { const l = Math.hypot(q.x - P[i].x, q.z - P[i].z); return [(q.x - P[i].x) / l, (q.z - P[i].z) / l]; }), off = (q, [x, z]) => { const o = side(q.x); return { x: q.x + z * o, z: q.z - x * o }; }, raw = [];
  P.forEach((q, i) => { const u = dir[Math.max(0, i - 1)], v = dir[Math.min(dir.length - 1, i)]; if (u[0] * v[0] + u[1] * v[1] > 0.8) return raw.push(off(q, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2])); const r = q.x > 640 ? 7 : 4.2, A = off({ x: q.x - u[0] * r, z: q.z - u[1] * r }, u), B = off({ x: q.x + v[0] * r, z: q.z + v[1] * r }, v), along = (B.x - A.x) * u[0] + (B.z - A.z) * u[1], M = { x: A.x + u[0] * along, z: A.z + u[1] * along }; for (let k = 0; k <= 6; k++) { const t = k / 6, n = 1 - t; raw.push({ x: n * n * A.x + 2 * n * t * M.x + t * t * B.x, z: n * n * A.z + 2 * n * t * M.z + t * t * B.z }); } });
  const out = []; for (const q of raw) { const w = out.at(-1); if (w && Math.hypot(q.x - w.x, q.z - w.z) < 0.3) continue; out.push({ x: q.x, z: q.z, s: w ? w.s + Math.hypot(q.x - w.x, q.z - w.z) : 0 }); } out.forEach((q, i) => { const m = out[Math.min(out.length - 1, i + 1)], w = out[Math.max(0, i - 1)]; q.yaw = Math.atan2(m.x - w.x, m.z - w.z); }); return out;
}
/** A place on such a line. */
export function on(line, s) { let a = 0, b = line.length - 1; s = clamp(s, 0, line[b].s); while (b - a > 1) { const m = (a + b) >> 1; if (line[m].s <= s) a = m; else b = m; } const A = line[a], B = line[b], k = clamp((s - A.s) / (B.s - A.s || 1), 0, 1); return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, yaw: wrapAngle(A.yaw + wrapAngle(B.yaw - A.yaw) * k) }; }
/** Somewhere to appear: on the road, far enough not to be seen arriving out of nothing, near enough not to be waited for. seen(p) says whether you are looking at it. */
export function start(p, seen, near = 75, far = 150) { const [goal, off] = nearest(p), { D } = reach(goal); let best = -1, cost = Infinity; WEB.forEach((q, i) => { const e = Math.hypot(q.x - p.x, q.z - p.z); if (D[i] < near || D[i] > far || e < 45) return; const c = Math.abs(D[i] - 95) * 0.4 + (e < 118 && seen(q) ? 200 : 0); if (c < cost) { cost = c; best = i; } }); return best < 0 ? null : { from: best, goal, off }; }

/** Somebody at the wheel who is not you. v: the vehicle. He keeps to his line, slows for corners and for whoever is on it, and after a while squeezes past. */
export class Driver {
  constructor(v, line, { pace = 1 } = {}) { this.v = v; this.line = line; this.s = 0; this.speed = 0; this.pace = pace; this.jam = 0; this.end = line.at(-1).s; this.done = false; this.hurry = false; const q = on(line, 0); Object.assign(v.pos, { x: q.x, z: q.z }); v.yaw = q.yaw; }
  get left() { return this.end - this.s; }
  /** limit: how fast one may go without touching anybody. */
  update(dt, limit = Infinity) {
    if (this.done) return; const v = this.v, a = on(this.line, this.s), b = on(this.line, this.s + 4 + this.speed * 0.9), bend = Math.abs(wrapAngle(b.yaw - a.yaw)), city = inMetro(a.x, a.z, 10), open = !city && a.x > 192, top = (city ? 14 : open ? 24 : 9.5) * this.pace * (this.hurry ? 1.35 : 1); let want = Math.min(top, Math.max(3.6, top * (1 - bend * 0.85)), Math.sqrt(2 * 4.2 * Math.max(0, this.left)) + 0.15); const ghost = this.jam > 3.5; if (!ghost) want = Math.min(want, limit); else want = Math.min(want, 3);
    this.speed += clamp(want - this.speed, -14 * dt, 5 * dt); if (this.speed < 0.3 && this.left > 1) this.jam += dt; else if (!ghost || limit > 6) this.jam = Math.max(0, this.jam - dt * (ghost ? 1 : 3)); this.s = Math.min(this.end, this.s + this.speed * dt); const q = on(this.line, this.s); v.glide(q.x, q.z, q.yaw, this.speed, dt); if (this.left < 0.25) { this.done = true; this.speed = 0; v.v = v.vel.x = v.vel.z = v.steer = v.gas = 0; }
  }
}
