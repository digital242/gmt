// The streets as those who use them know them: which lane goes where, which corner leads to which, and how busy it is.
// Pure logic: no rendering, no DOM.
import { clamp, smooth } from '../core/math.js';
import { EDGES, LANE_AT, NODES, cityAt, cuts, segsAt, townAt, wildAt } from './atlas.js';
import { CROSS, light } from './metro-plan.js';

const LEN = 40; export const cellOf = (x, z) => (Math.floor(x / LEN) + 512) * 1024 + Math.floor(z / LEN) + 512;
for (const c of CROSS) { let best = null, d = 6; for (const q of NODES) { const e = Math.hypot(q.x - c.x, q.z - c.z); if (e < d) { d = e; best = q; } } if (best) { best.lights = c; c.node = best; } }
/** Which of the two streams of a crossing this arm belongs to. */
export const stream = (arm) => (Math.abs(Math.sin(arm.at)) > 0.7 ? 'x' : 'z');
export const armOf = (e, node) => node.arms.find((m) => m.e === e && NODES[m.dir > 0 ? e.a : e.b] === node);
export const lanes = (e) => LANE_AT[e.c];
/** A place in a lane: s metres after setting out, dir: 1 from a to b, -1 the other way. Keep to the left. */
export function lane(e, dir, k, s, out = {}) {
  const K = cuts(e), n = K.length - 1, u = clamp((dir > 0 ? s : e.len - s) / e.len, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, A = K[i], B = K[i + 1], nx = A.nx + (B.nx - A.nx) * t, nz = A.nz + (B.nz - A.nz) * t, o = -lanes(e)[k] * dir; out.x = A.x + (B.x - A.x) * t + nx * o; out.z = A.z + (B.z - A.z) * t + nz * o; out.y = A.y + (B.y - A.y) * t; out.yaw = Math.atan2(nz * dir, -nx * dir); out.tilt = Math.atan2((A.y - B.y) * dir, Math.max(0.1, B.s - A.s)); return out;
}
/** How many people and cars there are here, compared with the middle of the city. */
export function bustle(x, z) { const c = cityAt(x, z); if (c > 0.5) return 1; const t = townAt(x, z); return Math.max(0.12, smooth(-60, 0, t) * (z < -900 ? 0.2 : 0.62) + (Math.abs(z - 40) < 90 && x > 0 ? 0.2 : 0)) * (1 - 0.35 * wildAt(x, z)); }
/** The roads round about: [edge, how much of it counts]. */
export function near(p, r = 130) { const out = new Set(); for (let x = p.x - r; x <= p.x + r; x += 32) for (let z = p.z - r; z <= p.z + r; z += 32) for (const q of segsAt(x, z)) out.add(q.e); return [...out].filter((e) => e.len > 34); }
export { light };

// ------------------------------------------------------------------ where people walk
/** Corners and stretches of pavement, tied together: { x, y, z, links, over: which links cross a road, c: the lights there }. */
export const WALKS = [], byCell = new Map();
{
  const put = (x, y, z, c = null) => { const i = WALKS.push({ x, y, z, c, links: [], over: {} }) - 1, k = cellOf(x, z); if (!byCell.has(k)) byCell.set(k, []); byCell.get(k).push(i); return i; }, tie = (a, b, axis) => { if (a === b || WALKS[a].links.includes(b)) return; WALKS[a].links.push(b); WALKS[b].links.push(a); if (axis) WALKS[a].over[b] = WALKS[b].over[a] = axis; };
  const lit = (x, z) => cityAt(x, z) > 0.4 || townAt(x, z) > -6;
  for (const e of EDGES) { const K = cuts(e), A = armOf(e, NODES[e.a]), B = NODES[e.b].arms.find((m) => m.e === e && m.dir < 0), m = K[K.length >> 1]; e.walk = null; if (e.len < 12 || !lit(m.x, m.z) || K.some((k) => k.up > 0.05)) continue; const o = e.half + (e.c === 3 ? 2.4 : e.c === 4 ? 1.8 : e.path * 0.55), s0 = Math.min(e.len * 0.45, A.back + 2.4), s1 = Math.max(e.len * 0.55, e.len - B.back - 2.4), n = Math.max(1, Math.round((s1 - s0) / 17)), rows = [[], []]; for (let i = 0; i <= n; i++) { const u = ((s0 + ((s1 - s0) * i) / n) / e.len) * (K.length - 1), j = Math.min(K.length - 2, Math.floor(u)), t = u - j, a = K[j], b = K[j + 1], nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t; [-1, 1].forEach((s, k) => { const id = put(x + nx * o * s, y, z + nz * o * s, (i === 0 ? NODES[e.a].lights : i === n ? NODES[e.b].lights : null) ?? null); if (i) tie(rows[k].at(-1), id); rows[k].push(id); }); } e.walk = rows; }
  for (const q of NODES) { const L = q.arms.filter((m) => m.e.walk); if (!L.length) continue; const end = (m, right) => { const k = (m.dir > 0) === right ? 1 : 0; return m.dir > 0 ? m.e.walk[k][0] : m.e.walk[k].at(-1); }; /* going out along an arm: the side on your right */
    L.forEach((m, i) => { const o = L[(i + 1) % L.length]; if (L.length > 1 || q.arms.length === 1) tie(end(m, false), end(o, true)); if (q.arms.length > 2 || q.lights) tie(end(m, true), end(m, false), q.lights ? stream(m) : 'free'); }); }
  // The lion square is somewhere to walk as well: a ring round the fountain, tied to the pavements beside it.
  { const c = CROSS[12], ring = [[2616, 12], [2628, 27.2], [2652, 27.2], [2664, 12], [2648, 10.4], [2632, 10.4]].map(([x, z]) => put(x, 0.14, z, c)), side = (x, z) => { let b = 0, d = 1e9; for (const L of byCell.values()) for (const i of L) if (!ring.includes(i)) { const e = Math.hypot(WALKS[i].x - x, WALKS[i].z - z); if (e < d) { d = e; b = i; } } return b; }; ring.forEach((p, i) => tie(p, ring[(i + 1) % 6])); for (const [k, x, z] of [[1, 2609, 30], [0, 2609, 30], [2, 2671, 30], [3, 2671, 30]]) tie(ring[k], side(x, z)); }
  /* where a street ends the pavement goes round the end of it */ { const E = WALKS.map((q, i) => i).filter((i) => WALKS[i].links.length === 1); for (const i of E) { if (WALKS[i].links.length > 1) continue; let b = -1, d = 42; for (const j of E) if (j !== i && !WALKS[i].links.includes(j)) { const e = Math.hypot(WALKS[i].x - WALKS[j].x, WALKS[i].z - WALKS[j].z); if (e < d) { d = e; b = j; } } if (b >= 0) tie(i, b); } }
}
/** Every corner within r metres. */
export function corners(p, r = 100) { const out = []; for (let x = Math.floor((p.x - r) / LEN); x <= Math.floor((p.x + r) / LEN); x++) for (let z = Math.floor((p.z - r) / LEN); z <= Math.floor((p.z + r) / LEN); z++) for (const i of byCell.get((x + 512) * 1024 + z + 512) ?? []) out.push(i); return out; }
