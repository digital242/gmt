// The way from anywhere to anywhere by road: the wide streets inside the old walls and every road of the big map, joined into
// one web. Whoever is called on the phone comes along it, and so does the line that shows you the way. Pure logic: no rendering, no DOM.
import { clamp, wrapAngle } from '../core/math.js';
import { EDGES, LANE_AT, NODES, cuts } from '../world/atlas.js';

const TX = [-176, -110, -33, 0, 33, 110, 176], TZ = [-176, -112, -36, 36, 112, 176], STEP = 8, CELL = 32, TOPS = [9, 12.5, 19, 14, 22];
/** { x, y, z, o: how far to the left of the middle one drives, top: how fast, r: how wide a corner is, to: [[other, metres]] } */
export const WEB = []; const cells = new Map(), key = new Map(), cell = (x, z) => (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;
const put = (x, z, q) => { const i = WEB.push({ x, z, y: 0, o: 1.35, top: 9.5, r: 4.2, to: [], ...q }) - 1, k = cell(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); return i; }, node = (x, z) => { const k = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (!key.has(k)) key.set(k, put(x, z)); return key.get(k); };
const tie = (a, b) => { if (a === b) return; const d = Math.hypot(WEB[a].x - WEB[b].x, WEB[a].z - WEB[b].z); if (!WEB[a].to.some(([q]) => q === b)) { WEB[a].to.push([b, d]); WEB[b].to.push([a, d]); } };
const line = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / STEP)); let was = node(x0, z0); for (let i = 1; i <= n; i++) { const q = node(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n); tie(was, q); was = q; } };
for (const x of TX) for (let i = 0; i < TZ.length - 1; i++) if (!(x === 0 && TZ[i] === -36)) line(x, TZ[i], x, TZ[i + 1]); // the stepwell is in the way of one of them
for (const z of TZ) for (let i = 0; i < TX.length - 1; i++) line(TX[i], z, TX[i + 1], z);
{ const at = NODES.map((q) => { const m = q.arms.reduce((a, b) => (b.e.half > a.e.half ? b : a)), c = m.e.c, K = cuts(m.e), k = m.dir > 0 ? K[0] : K.at(-1); return put(q.x, q.z, { y: k.y, o: LANE_AT[c][0], top: TOPS[c], r: c ? 7 : 5 }); });
  for (const e of EDGES) { const K = cuts(e), n = Math.max(1, Math.round((K.length - 1) / 2)); let was = at[e.a]; for (let i = 1; i < n; i++) { const k = K[Math.round((i / n) * (K.length - 1))], q = put(k.x, k.z, { y: k.y, o: LANE_AT[e.c][0], top: TOPS[e.c], r: e.c ? 7 : 5 }); tie(was, q); was = q; } tie(was, at[e.b]); }
  const near = (x, z) => { let b = 0, d = 1e9; NODES.forEach((q, i) => { const f = Math.hypot(q.x - x, q.z - z); if (f < d) { d = f; b = i; } }); return at[b]; }; const join = (x, z, to) => { const b = WEB[to], n = Math.max(1, Math.round(Math.hypot(b.x - x, b.z - z) / STEP)); let was = node(x, z); for (let i = 1; i < n; i++) { const q = node(x + ((b.x - x) * i) / n, z + ((b.z - z) * i) / n); tie(was, q); was = q; } tie(was, to); }; join(176, 36, near(185, 36)); join(0, -176, near(0, -190)); join(0, 176, near(0, 190)); join(-176, -36, near(-190, -36)); }

/** The nearest bit of road to a point: [index, distance]. */
export function nearest(p) { let best = 0, d = Infinity; const see = (i) => { const q = WEB[i], e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (p.y > 3 && Math.abs(q.y - p.y) > 4 ? 400 : 0); if (e < d) { d = e; best = i; } }; for (let r = 1; r <= 9 && d === Infinity; r += 4) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) for (const i of cells.get(cell(p.x + x * CELL, p.z + z * CELL)) ?? []) see(i); if (d === Infinity) WEB.forEach((_, i) => see(i)); return [best, Math.sqrt(d)]; }
/** How far everything is from one place, by road. to: stop as soon as this one is reached; within: do not look further than this. */
export function reach(from, to = -1, within = Infinity) {
  const n = WEB.length, D = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), H = [], K = [], goal = to >= 0 ? WEB[to] : null, h = (i) => (goal ? Math.hypot(WEB[i].x - goal.x, WEB[i].z - goal.z) * 0.98 : 0);
  const push = (k, v) => { let i = H.length; H.push(v); K.push(k); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; H[i] = H[p]; K[i] = K[p]; i = p; } H[i] = v; K[i] = k; }, pop = () => { const v = H[0], a = H.pop(), k = K.pop(), m = H.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && K[c + 1] < K[c]) c++; if (K[c] >= k) break; H[i] = H[c]; K[i] = K[c]; i = c; } H[i] = a; K[i] = k; } return v; };
  const done = new Uint8Array(n); D[from] = 0; push(h(from), from); while (H.length) { const a = pop(); if (done[a]) continue; done[a] = 1; if (a === to || D[a] > within) break; for (const [b, l] of WEB[a].to) { const d = D[a] + l; if (d < D[b] - 1e-9) { D[b] = d; back[b] = a; push(d + h(b), b); } } } return { D, back };
}
/** A line to drive along from a to b, on the left of the road, with the corners taken off. [{ x, z, s, yaw }], s: metres from the start. */
export function route(a, b) {
  const { back, D } = reach(b, a); if (D[a] === Infinity) return null; const ids = [a]; while (ids.at(-1) !== b) ids.push(back[ids.at(-1)]); if (ids.length < 2) return null; const P = ids.map((i) => WEB[i]), dir = P.slice(1).map((q, i) => { const l = Math.hypot(q.x - P[i].x, q.z - P[i].z); return [(q.x - P[i].x) / l, (q.z - P[i].z) / l]; }), off = (q, [x, z]) => { const o = q.o; return { x: q.x + z * o, z: q.z - x * o, y: q.y, top: q.top }; }, raw = [];
  P.forEach((q, i) => { const u = dir[Math.max(0, i - 1)], v = dir[Math.min(dir.length - 1, i)]; if (u[0] * v[0] + u[1] * v[1] > 0.8) return raw.push(off(q, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2])); const r = q.r, A = off({ ...q, x: q.x - u[0] * r, z: q.z - u[1] * r }, u), B = off({ ...q, x: q.x + v[0] * r, z: q.z + v[1] * r }, v), along = (B.x - A.x) * u[0] + (B.z - A.z) * u[1], M = { x: A.x + u[0] * along, z: A.z + u[1] * along }; for (let k = 0; k <= 6; k++) { const t = k / 6, n = 1 - t; raw.push({ x: n * n * A.x + 2 * n * t * M.x + t * t * B.x, z: n * n * A.z + 2 * n * t * M.z + t * t * B.z, y: q.y, top: q.top }); } });
  const out = []; for (const q of raw) { const w = out.at(-1); if (w && Math.hypot(q.x - w.x, q.z - w.z) < 0.3) continue; out.push({ x: q.x, y: q.y, z: q.z, top: q.top, s: w ? w.s + Math.hypot(q.x - w.x, q.z - w.z) : 0 }); } out.forEach((q, i) => { const m = out[Math.min(out.length - 1, i + 1)], w = out[Math.max(0, i - 1)]; q.yaw = Math.atan2(m.x - w.x, m.z - w.z); }); return out;
}
/** A place on such a line. */
export function on(line, s) { let a = 0, b = line.length - 1; s = clamp(s, 0, line[b].s); while (b - a > 1) { const m = (a + b) >> 1; if (line[m].s <= s) a = m; else b = m; } const A = line[a], B = line[b], k = clamp((s - A.s) / (B.s - A.s || 1), 0, 1); return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, y: (A.y ?? 0) + ((B.y ?? 0) - (A.y ?? 0)) * k, top: Math.min(A.top ?? 9.5, B.top ?? 9.5), yaw: wrapAngle(A.yaw + wrapAngle(B.yaw - A.yaw) * k) }; }
/** Somewhere to appear: on the road, far enough not to be seen arriving out of nothing, near enough not to be waited for. seen(p) says whether you are looking at it. */
export function start(p, seen, near = 75, far = 150) { const [goal, off] = nearest(p), { D } = reach(goal, -1, far + 40); let best = -1, cost = Infinity; WEB.forEach((q, i) => { const e = Math.hypot(q.x - p.x, q.z - p.z); if (D[i] < near || D[i] > far || e < 45) return; const c = Math.abs(D[i] - 95) * 0.4 + (e < 118 && seen(q) ? 200 : 0); if (c < cost) { cost = c; best = i; } }); return best < 0 ? null : { from: best, goal, off }; }

/** Somebody at the wheel who is not you. v: the vehicle. He keeps to his line, slows for corners and for whoever is on it, and after a while squeezes past. */
export class Driver {
  constructor(v, line, { pace = 1 } = {}) { this.v = v; this.line = line; this.s = 0; this.speed = 0; this.pace = pace; this.jam = 0; this.end = line.at(-1).s; this.done = false; this.hurry = false; const q = on(line, 0); Object.assign(v.pos, { x: q.x, y: q.y + 0.2, z: q.z }); v.yaw = q.yaw; }
  get left() { return this.end - this.s; }
  /** limit: how fast one may go without touching anybody. */
  update(dt, limit = Infinity) {
    if (this.done) return; const v = this.v, a = on(this.line, this.s), b = on(this.line, this.s + 4 + this.speed * 0.9), bend = Math.abs(wrapAngle(b.yaw - a.yaw)), top = Math.min(a.top, b.top + 3) * this.pace * (this.hurry ? 1.35 : 1); let want = Math.min(top, Math.max(3.6, top * (1 - bend * 0.85)), Math.sqrt(2 * 4.2 * Math.max(0, this.left)) + 0.15); const ghost = this.jam > 3.5; if (!ghost) want = Math.min(want, limit); else want = Math.min(want, 3);
    this.speed += clamp(want - this.speed, -14 * dt, 5 * dt); if (this.speed < 0.3 && this.left > 1) this.jam += dt; else if (!ghost || limit > 6) this.jam = Math.max(0, this.jam - dt * (ghost ? 1 : 3)); this.s = Math.min(this.end, this.s + this.speed * dt); const q = on(this.line, this.s); v.glide(q.x, q.z, q.yaw, this.speed, dt); if (this.left < 0.25) { this.done = true; this.speed = 0; v.v = v.vel.x = v.vel.z = v.steer = v.gas = 0; }
  }
}
