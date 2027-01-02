// The map: what the ground is made of, how high it lies, every road, and the way from one place to another. No drawing here.
import { clamp, hash, lerp } from './util.js';

export const TOWN = 0, WATER = 1, FOREST = 2, MANGROVE = 3, PARK = 4, INDUSTRY = 5, AIRFIELD = 6, BEACH = 7;
/** By class: trunk, main, street, slip road. [half the width one way, half the width both ways, speed limit in km/h] */
const KIND = [[4.6, 6.4, 80], [3.9, 5.4, 60], [3.3, 4.1, 40], [3, 3.8, 40]], G = 30, SEA = -2.4;
const unrle = (L, n) => { const A = new Int16Array(n); let p = 0; for (let i = 0; i < L.length; i += 2) { A.fill(L[i], p, p + L[i + 1]); p += L[i + 1]; } return A; };

export class CityMap {
  constructor(D) {
    Object.assign(this, { lat0: D.lat0, lon0: D.lon0, scale: D.scale, B: D.bounds, C: D.cell, W: D.w, H: D.h, places: D.places.map(([name, x, z, size]) => ({ name, x, z, size })), stations: D.stations.map(([name, x, z]) => ({ name, x, z })) });
    this.ground = unrle(D.ground, D.w * D.h); this.E = this.#heights(D); this.runways = (D.runways ?? []).map((L) => { const P = []; for (let i = 0; i < L.length; i += 2) P.push({ x: L[i] / 10, z: L[i + 1] / 10 }); return P; }); this.nodes = []; this.roads = []; this.cells = new Map();
    const node = (id, x, z) => (this.nodes[id] ??= { id, x, z, arms: [], y: 0 });
    for (const [c, one, br, name, a, b, L] of D.roads) { const P = []; let s = 0, X = 0, Z = 0, Y = 0; for (let i = 0; i < L.length; i += 3) { X += L[i]; Z += L[i + 1]; Y += L[i + 2]; const p = { x: X / 10, z: Z / 10, up: Y / 10 }; if (P.length) s += Math.hypot(p.x - P.at(-1).x, p.z - P.at(-1).z); p.s = s; p.y = Math.max(0, this.#raw(p.x, p.z)) + 0.28 + p.up; P.push(p); }
      const k = KIND[c], e = { id: this.roads.length, c, one: !!one, bridge: !!br, name: D.names[name], P, len: s, half: one ? k[0] : k[1], limit: k[2], a: node(a, P[0].x, P[0].z), b: node(b, P.at(-1).x, P.at(-1).z) }; e.a.y = P[0].y; e.b.y = P.at(-1).y; this.roads.push(e); e.a.arms.push({ e, dir: 1, to: e.b }); e.b.arms.push({ e, dir: -1, to: e.a }); }
    for (const e of this.roads) for (let i = 1; i < e.P.length; i++) { const a = e.P[i - 1], b = e.P[i], dx = b.x - a.x, dz = b.z - a.z, q = { e, a, b, dx, dz, l2: dx * dx + dz * dz || 1e-6 }, r = e.half + 2; for (let u = Math.floor((Math.min(a.x, b.x) - r) / G); u <= Math.floor((Math.max(a.x, b.x) + r) / G); u++) for (let v = Math.floor((Math.min(a.z, b.z) - r) / G); v <= Math.floor((Math.max(a.z, b.z) + r) / G); v++) { const k = this.#key(u, v); let c = this.cells.get(k); if (!c) this.cells.set(k, (c = [])); c.push(q); } }
    // the ground never stands higher than the road that lies on it
    const w1 = this.W + 1; for (const e of this.roads) for (const p of e.P) if (p.up < 0.3) { const i0 = Math.round((p.x - this.B.x0) / this.C), j0 = Math.round((p.z - this.B.z0) / this.C); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (i >= 0 && j >= 0 && i <= this.W && j <= this.H) this.E[j * w1 + i] = Math.min(this.E[j * w1 + i], Math.max(0, p.y - 0.34)); }
    this.rails = D.rails.map((L) => { const P = []; for (let i = 0; i < L.length; i += 2) P.push({ x: L[i] / 10, z: L[i + 1] / 10 }); return P; }); this.railCells = new Set(); for (const P of this.rails) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 5); for (let k = 0; k <= n; k++) { const x = lerp(a.x, b.x, k / n), z = lerp(a.z, b.z, k / n); for (const [u, v] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) this.railCells.add(this.#key(Math.floor((x + u) / 8), Math.floor((z + v) / 8))); } }
    this.#reach();
  }
  #heights(D) { const w = D.w >> 1, W1 = D.w + 1, rows = (D.h >> 1) + 1, cols = w + 1, L = D.height, A = new Float32Array(cols * rows); let p = 0, v = 0; for (let i = 0; i < L.length; i += 2) for (let k = 0; k < L[i + 1]; k++) { v += L[i]; A[p++] = v / 4; } const E = new Float32Array(W1 * (D.h + 1)); for (let j = 0; j <= D.h; j++) for (let i = 0; i <= D.w; i++) { const a = i / 2, b = j / 2, i0 = Math.min(cols - 1, Math.floor(a)), j0 = Math.min(rows - 1, Math.floor(b)), i1 = Math.min(cols - 1, i0 + 1), j1 = Math.min(rows - 1, j0 + 1); E[j * W1 + i] = lerp(lerp(A[j0 * cols + i0], A[j0 * cols + i1], a - i0), lerp(A[j1 * cols + i0], A[j1 * cols + i1], a - i0), b - j0); } return E; }
  #key(u, v) { return (u + 2048) * 4096 + v + 2048; }
  kind(x, z) { const i = Math.floor((x - this.B.x0) / this.C), j = Math.floor((z - this.B.z0) / this.C); return i < 0 || j < 0 || i >= this.W || j >= this.H ? WATER : this.ground[j * this.W + i]; }
  #raw(x, z) { const u = clamp((x - this.B.x0) / this.C, 0, this.W - 0.001), v = clamp((z - this.B.z0) / this.C, 0, this.H - 0.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = this.W + 1, E = this.E, k = j * w + i; return lerp(lerp(E[k], E[k + 1], a), lerp(E[k + w], E[k + w + 1], a), b); }
  /** The bare ground, without roads. Water lies lower. */
  height(x, z) { return this.kind(x, z) === WATER ? SEA : this.#raw(x, z); }
  near(x, z) { return this.cells.get(this.#key(Math.floor(x / G), Math.floor(z / G))) ?? []; }
  onRail(x, z) { return this.railCells.has(this.#key(Math.floor(x / 8), Math.floor(z / 8))); }
  /** What a wheel at height y stands on: a deck it can be on, or the ground. way: the roads of the route, which come first where two lie close. { y, road, deck, off: metres from the middle } */
  surface(x, z, y = 1e9, way = null) {
    const g = this.height(x, z); let best = g, road = null, off = 0, mine = null; for (const q of this.near(x, z)) { const t = clamp(((x - q.a.x) * q.dx + (z - q.a.z) * q.dz) / q.l2, 0, 1), d = Math.hypot(x - q.a.x - q.dx * t, z - q.a.z - q.dz * t); if (d > q.e.half + 0.6) continue; const h = lerp(q.a.y, q.b.y, t); if (way?.has(q.e) && Math.abs(h - y) < 0.9 && d <= q.e.half + 0.3 && (!mine || Math.abs(h - y) < Math.abs(mine.y - y))) mine = { y: h, road: q.e, off: d }; if (h > y + 0.9 || h < best - 0.01) continue; if (h > best + 0.25 || !road || d / q.e.half < off / road.half) { road = q.e; off = d; } best = Math.max(best, h); } if (mine) { best = mine.y; road = mine.road; off = mine.off; } return { y: best, road, off, deck: best - Math.max(g, 0) > 1.1 || (g < -1 && !!road) };
  }
  /** The nearest road: { e, d, x, z, s, y, tx, tz }. ok: which roads count. */
  nearest(x, z, r = 60, ok = null, y = null) {
    let best = null, bd = 1e9; const n = Math.ceil(r / G), U = Math.floor(x / G), V = Math.floor(z / G); for (let k = 0; k <= n && !(best && bd < (k - 1) * G); k++) for (let u = U - k; u <= U + k; u++) for (let v = V - k; v <= V + k; v++) { if (Math.max(Math.abs(u - U), Math.abs(v - V)) !== k) continue; for (const q of this.cells.get(this.#key(u, v)) ?? []) { if (ok && !ok(q.e)) continue; const t = clamp(((x - q.a.x) * q.dx + (z - q.a.z) * q.dz) / q.l2, 0, 1), px = q.a.x + q.dx * t, pz = q.a.z + q.dz * t, h = lerp(q.a.y, q.b.y, t), d = Math.hypot(x - px, z - pz) + (y === null ? 0 : Math.abs(h - y) * 3); if (d < bd) { bd = d; const l = Math.sqrt(q.l2); best = { e: q.e, d: Math.hypot(x - px, z - pz), x: px, z: pz, y: h, s: q.a.s + (q.b.s - q.a.s) * t, tx: q.dx / l, tz: q.dz / l }; } } } return best && best.d <= r ? best : null;
  }
  /** Is there a road, a railway or water within m metres of this point? */
  free(x, z, m) { if (this.kind(x, z) === WATER || this.onRail(x, z)) return false; for (let u = Math.floor((x - m) / G); u <= Math.floor((x + m) / G); u++) for (let v = Math.floor((z - m) / G); v <= Math.floor((z + m) / G); v++) for (const q of this.cells.get(this.#key(u, v)) ?? []) { const t = clamp(((x - q.a.x) * q.dx + (z - q.a.z) * q.dz) / q.l2, 0, 1); if (Math.hypot(x - q.a.x - q.dx * t, z - q.a.z - q.dz * t) < q.e.half + m) return false; } return true; }
  /** Dry land all round, m metres wide. */
  dry(x, z, m) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (this.kind(x + a * m, z + b * m) === WATER) return false; return true; }
  along(e, s) { const P = e.P; let a = 0, b = P.length - 1; s = clamp(s, 0, e.len); while (b - a > 1) { const m = (a + b) >> 1; if (P[m].s <= s) a = m; else b = m; } const A = P[a], Q = P[b], l = Q.s - A.s || 1e-6, t = (s - A.s) / l; return { x: lerp(A.x, Q.x, t), z: lerp(A.z, Q.z, t), y: lerp(A.y, Q.y, t), tx: (Q.x - A.x) / l, tz: (Q.z - A.z) / l }; }

  /** Which crossings can be reached and left again: only there do things begin and end. */
  #reach() {
    const go = (from, back) => { const seen = new Set([from]), q = [from]; while (q.length) for (const m of q.pop().arms) { if (m.e.one && (m.dir > 0) === back) continue; if (!seen.has(m.to)) { seen.add(m.to); q.push(m.to); } } return seen; };
    let best = new Set(); for (const p of this.nodes.filter((n) => n.arms.length > 2).sort((a, b) => Math.hypot(a.x + 1200, a.z - 200) - Math.hypot(b.x + 1200, b.z - 200)).slice(0, 12)) { const a = go(p, false), b = go(p, true), c = new Set([...a].filter((n) => b.has(n))); if (c.size > best.size) best = c; } this.core = best;
  }
  /** The quickest way. from: { x, z, yaw, y }. to: { x, z, e, s }. Returns { pts: [{x,z,y}], turns: [{ at, name, turn }], len } or null. */
  route(from, to) {
    const N = this.nearest(from.x, from.z, 400, (e) => this.core.has(e.a) && this.core.has(e.b), from.y ?? null); if (!N) return null; const T = to.e, E = N.e, pace = [20, 14, 9.5, 9], face = from.yaw === undefined ? 0 : Math.sin(from.yaw) * N.tx + Math.cos(from.yaw) * N.tz, cost = new Map(), came = new Map(), heap = [];
    const push = (k, n) => { let i = heap.push([k, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
    const est = (n) => Math.hypot(n.x - to.x, n.z - to.z) / 20, open = (n, g, prev) => { if (g >= (cost.get(n) ?? 1e18)) return; cost.set(n, g); came.set(n, prev); push(g + est(n), n); };
    if (E === T && ((to.s >= N.s && face >= -0.2) || (!E.one && to.s < N.s && face <= 0.2))) { const pts = this.#piece(E, N.s, to.s); return { pts, turns: [], len: Math.abs(to.s - N.s), path: [], way: new Set([E]) }; }
    open(E.b, (E.len - N.s) / pace[E.c] + (face < -0.2 ? 14 : 0), { start: true, dir: 1 }); if (!E.one) open(E.a, N.s / pace[E.c] + (face > 0.2 ? 14 : 0), { start: true, dir: -1 });
    const ends = new Map([[T.a, to.s / pace[T.c]]]); if (!T.one) ends.set(T.b, (T.len - to.s) / pace[T.c]); let best = null, bc = 1e18; const done = new Set();
    while (heap.length) { const [k, n] = pop(); if (k >= bc) break; if (done.has(n)) continue; done.add(n); const g = cost.get(n); if (ends.has(n) && g + ends.get(n) < bc) { bc = g + ends.get(n); best = n; } const c = came.get(n); for (const m of n.arms) { if (m.e.one && m.dir < 0) continue; if (c.e === m.e || (c.start && m.e === E)) continue; open(m.to, g + m.e.len / pace[m.e.c] + 1.2, { n, e: m.e, dir: m.dir }); } }
    if (!best) return null; const path = []; let n = best, first; for (;;) { const c = came.get(n); if (c.start) { first = c; break; } path.unshift(c); n = c.n; } const last = best === T.a ? 1 : -1, legs = [{ e: E, dir: first.dir, s0: N.s, s1: first.dir > 0 ? E.len : 0 }, ...path.map((c) => ({ e: c.e, dir: c.dir, s0: c.dir > 0 ? 0 : c.e.len, s1: c.dir > 0 ? c.e.len : 0 })), { e: T, dir: last, s0: last > 0 ? 0 : T.len, s1: to.s }];
    const pts = [], turns = []; let len = 0; legs.forEach((g, i) => { const p = this.#piece(g.e, g.s0, g.s1); if (i) { const A = pts.at(-1), q = legs[i - 1], u = this.#end(q.e, q.s1, q.dir), v = this.#end(g.e, g.s0, g.dir), cr = u.x * v.z - u.z * v.x, an = Math.atan2(cr, u.x * v.x + u.z * v.z), same = q.e.name === g.e.name && g.e.name; if (A && (Math.abs(an) > 0.55 || (!same && g.e.name && Math.abs(an) > 0.2 && g.e.c !== 3))) turns.push({ at: len, name: g.e.name, turn: an > 0.2 ? 'right' : an < -0.2 ? 'left' : 'straight', sharp: Math.abs(an) > 2.4 }); } pts.push(...(pts.length ? p.slice(1) : p)); len += Math.abs(g.s1 - g.s0); });
    return { pts, turns, len, path, way: new Set(legs.map((q) => q.e)) };
  }
  #end(e, s, dir) { const k = Math.min(6, e.len / 2), a = this.along(e, clamp(s + (s > e.len / 2 ? -k : k), 0, e.len)); return { x: a.tx * dir, z: a.tz * dir }; }
  #piece(e, s0, s1) { const a = this.along(e, s0), b = this.along(e, s1), lo = Math.min(s0, s1), hi = Math.max(s0, s1), M = e.P.filter((p) => p.s > lo + 0.5 && p.s < hi - 0.5); if (s1 < s0) M.reverse(); return [a, ...M, b].map((p) => ({ x: p.x, z: p.z, y: p.y })); }

  /** A free plot beside a real road near a place: w along the road, d away from it. taken: plots that are there already. */
  plot(at, w, d, taken = [], reach = 700, slope = 0.8) {
    let best = null, score = 1e9; for (const e of this.roads) { if (e.c === 0 || e.c === 3 || e.bridge || e.len < 30 || !this.core.has(e.a) || !this.core.has(e.b)) continue; const m = e.P[e.P.length >> 1]; if (Math.hypot(m.x - at.x, m.z - at.z) > reach + e.len) continue;
      for (let s = 12; s < e.len - 12; s += 14) { const p = this.along(e, s), far = Math.hypot(p.x - at.x, p.z - at.z); if (far > reach || far + (e.c === 2 ? 0 : 60) > score) continue; for (const side of e.one ? [1] : [1, -1]) { const nx = p.tz * side, nz = -p.tx * side, yaw = Math.atan2(-nx, -nz), cx = p.x + nx * (e.half + d / 2 + 0.5), cz = p.z + nz * (e.half + d / 2 + 0.5); if (taken.some((q) => Math.hypot(q.x - cx, q.z - cz) < 90)) continue; let ok = true, lo = 1e9, hi = -1e9; for (let u = -1; u <= 1 && ok; u += 0.25) for (let v = -1; v <= 1 && ok; v += 0.25) { const x = cx + p.tx * u * (w / 2) + nx * v * (d / 2), z = cz + p.tz * u * (w / 2) + nz * v * (d / 2); if (this.kind(x, z) === WATER || this.onRail(x, z) || (v > -0.9 && !this.free(x, z, 0.6))) { ok = false; break; } const h = this.height(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); for (const q of this.near(x, z)) if (q.a.up > 0.5) ok = false; } if (!ok || hi - lo > slope || Math.abs(p.y - lo) > slope + 0.1) continue; const t = far + (e.c === 2 || slope > 1 ? 0 : 60); if (t < score) { score = t; best = { x: cx, z: cz, yaw, w, d, y: p.y - 0.02, e, s, gate: { x: p.x, z: p.z, e, s } }; } } } }
    return best;
  }
  /** From degrees to the game's metres. */
  at(lat, lon) { return { x: ((lon - this.lon0) * Math.cos((this.lat0 * Math.PI) / 180) * 111320) / this.scale, z: (-(lat - this.lat0) * 110650) / this.scale }; }
  /** The ground under a yard is made level. */
  level(q) { const r = Math.hypot(q.w, q.d) / 2 + 12, w1 = this.W + 1; for (let j = Math.floor((q.z - r - this.B.z0) / this.C); j <= (q.z + r - this.B.z0) / this.C; j++) for (let i = Math.floor((q.x - r - this.B.x0) / this.C); i <= (q.x + r - this.B.x0) / this.C; i++) { const p = toPlot(q, this.B.x0 + i * this.C, this.B.z0 + j * this.C); if (Math.abs(p.x) < q.w / 2 + 9 && Math.abs(p.z) < q.d / 2 + 9) this.E[j * w1 + i] = Math.min(this.E[j * w1 + i], q.y - 0.12); } }
  place(name) { return this.places.find((p) => p.name === name); }
  /** How much of a city it is here, 0 to 1. */
  urban(x, z) { let m = 0; for (const p of this.#around(x, z)) { const r = p.size > 1 ? 620 : 330, d = Math.hypot(p.x - x, p.z - z); if (d < r) m = Math.max(m, 1 - d / r); } return m; }
  #around(x, z) { this.nearPlaces ??= (() => { const m = new Map(); for (const p of this.places) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const k = this.#key(Math.floor(p.x / 700) + u, Math.floor(p.z / 700) + v); if (!m.has(k)) m.set(k, []); m.get(k).push(p); } return m; })(); return this.nearPlaces.get(this.#key(Math.floor(x / 700), Math.floor(z / 700))) ?? []; }
  areaName(x, z) { let b = null, d = 1e9; for (const p of this.#around(x, z)) { const q = Math.hypot(p.x - x, p.z - z) / (p.size > 1 ? 1.5 : 1); if (q < d) { d = q; b = p; } } return d < 700 ? b.name : x < -1900 && z < 900 ? 'Mumbai' : 'Navi Mumbai'; }
}
/** Plot frame: x along the road, z towards the road. */
export const toWorld = (q, x, z) => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); return { x: q.x + x * c + z * s, z: q.z - x * s + z * c }; };
export const toPlot = (q, x, z) => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw), a = x - q.x, b = z - q.z; return { x: a * c - b * s, z: a * s + b * c }; };
/** The factory, the Mumbai depot and the distributors: [place, name, where it stands]. The factory stands beside the road nearest to the point
 *  the owner gave, 18.913061 N, 73.154131 E, in Devloli, Panvel. The depot and the distributors are stand-ins in real places until the owner
 *  sends the real addresses. */
export const STOPS = [['Devloli', 'Thermodrain factory', { base: true, at: [18.913061, 73.154131] }], ['Wadala', 'Mumbai depot', { base: true }],
  ...['New Panvel', 'Kharghar', 'Belapur East', 'Nerul East', 'Vashi', 'Kopar Khairne', 'Airoli', 'Chembur', 'Sion East', 'Bandra East', 'Worli', 'Fort', 'Andheri East', 'Powai', 'Mulund West', 'Thane', 'Goregaon East', 'Borivali East'].map((n) => [n, `${n.replace('Belapur East', 'CBD Belapur').replace('Nerul East', 'Nerul').replace('Sion East', 'Sion')} distributor`, {}])];
export function stops(map) { const out = []; for (const [near, name, o] of STOPS) { const p = o.at ? map.at(...o.at) : map.place(near); if (!p) continue; if (o.at && !map.place(near)) map.places.push({ name: near, x: p.x, z: p.z, size: 1 }); const big = !!o.base, q = (o.at && map.plot(p, 64, 44, out, 250, 7)) || map.plot(p, big ? 64 : 46, big ? 44 : 34, out, 900) || map.plot(p, big ? 54 : 40, big ? 38 : 30, out, 1300); if (q) { map.level(q); out.push({ ...q, id: near, name, factory: big, near, bay: { x: big ? -12 : -5, z: 0, yaw: 0, w: 4.2, l: 11 } }); } } return out; }
void hash;
