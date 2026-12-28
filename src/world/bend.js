// Nothing here was ever drawn with a ruler. The plans of the old town, of the middle of Kharghar and of the farms are still written down as
// grids, because that is easy to think about, and then each of them is pulled about as a whole: corners are pressed in until the outline is
// round and lumpy, streets curve, and every house stands at an angle of its own. What must not move stays still: the square and what lies
// round it, the shops one can walk into, the gates. Whatever lies just outside is drawn along, less and less. Pure sums.
import { smooth } from '../core/math.js';

/** x, z: the middle. w, d: half its size. far: how many times that size it still pulls. round: 0 a square, 1 a circle. sway: metres, over how long a wave. still: what stays. fixed: gates. */
const PATCHES = [
  { x: 0, z: 0, w: 182, d: 182, far: 1.52, round: 0.56, sway: 6, wave: 28, still: { x0: -70, x1: 53, z0: -42, z1: 70 }, soft: 58, fixed: [[183, 36], [-183, -36], [0, 183], [0, -183]] },
  { x: 2600, z: 40, w: 176, d: 176, far: 1.62, round: 0.46, sway: 6.5, wave: 36, still: { x0: 2456, x1: 2716, z0: -40, z1: 156 }, soft: 88, fixed: [] },
  { x: 1176, z: -1419, w: 294, d: 225, far: 1.4, round: 0.5, sway: 14, wave: 50, still: null, soft: 1, fixed: [] },
];
const NONE = [0, 0];
function pull(x, z) {
  for (const P of PATCHES) {
    const u = (x - P.x) / P.w, v = (z - P.z) / P.d, m = Math.max(Math.abs(u), Math.abs(v)); if (m >= P.far) continue;
    const s = m > 1 ? 1 / m : 1, a = u * s, b = v * s; let k = smooth(P.far, 1, m); if (P.still) { const q = P.still, e = Math.max(q.x0 - x, x - q.x1, 0), f = Math.max(q.z0 - z, z - q.z1, 0); k *= smooth(0, P.soft, Math.hypot(e, f)); } for (const [gx, gz] of P.fixed) k *= smooth(16, 74, Math.hypot(x - gx, z - gz)); if (k <= 0) return NONE;
    const L = P.wave, A = P.sway; return [k * (a * (Math.sqrt(1 - (b * b) / 2) - 1) * P.w * P.round + A * Math.sin(z / L + 0.7 * Math.sin(x / (L * 1.9)) + 1.1) + A * 0.17 * Math.sin(z / (L * 0.42) + x / (L * 0.85))), k * (b * (Math.sqrt(1 - (a * a) / 2) - 1) * P.d * P.round + A * 0.92 * Math.sin(x / (L * 1.08) + 0.8 * Math.sin(z / (L * 1.55)) + 2.3) + A * 0.17 * Math.sin(x / (L * 0.46) - z / L))];
  }
  return NONE;
}
/** From the plan to the world. */
export function bend(x, z) { const [a, b] = pull(x, z); return { x: x + a, z: z + b }; }
/** And back: where on the plan a place in the world was. */
export function unbend(x, z) {
  let u = x, v = z; for (let i = 0; i < 12; i++) { const [a, b] = pull(u, v), e = x - u - a, f = z - v - b; if (Math.abs(e) + Math.abs(f) < 0.02) break; const h = 0.4, [c, d] = pull(u + h, v), [p, q] = pull(u, v + h), A = 1 + (c - a) / h, B = (p - a) / h, C = (d - b) / h, D = 1 + (q - b) / h, J = Math.max(0.15, A * D - B * C), g = Math.min(1, 30 / (Math.hypot(e, f) || 1)); u += (g * (e * D - f * B)) / J; v += (g * (f * A - e * C)) / J; }
  return { x: u, z: v };
}
/** How much a street has turned here. along: 'x' or 'z', the way it runs on the plan. */
export function swing(x, z, along = 'z', h = 2) { const e = along === 'z' ? [0, h] : [h, 0], a = bend(x - e[0], z - e[1]), b = bend(x + e[0], z + e[1]), dx = b.x - a.x, dz = b.z - a.z; return along === 'z' ? Math.atan2(dx, dz) : Math.atan2(-dz, dx); }
/** How much longer things have become along an axis of the plan. */
export function stretch(x, z, along = 'z', h = 4) { const e = along === 'z' ? [0, h] : [h, 0], a = bend(x - e[0], z - e[1]), b = bend(x + e[0], z + e[1]); return Math.hypot(b.x - a.x, b.z - a.z) / (2 * h); }
/** Has anything been pulled about here at all? */
export const bent = (x, z) => { const [a, b] = pull(x, z); return Math.abs(a) + Math.abs(b) > 0.03; };
/** A line of the plan, in pieces short enough to curve. */
export function bendLine(P, step = 7) { const out = []; P.forEach((p, i) => { if (i) { const a = P[i - 1], n = bent(a.x, a.z) || bent(p.x, p.z) || bent((a.x + p.x) / 2, (a.z + p.z) / 2) ? Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.z - a.z) / step)) : 1; for (let k = 1; k < n; k++) { const t = k / n, q = { x: a.x + (p.x - a.x) * t, z: a.z + (p.z - a.z) * t }; for (const m of Object.keys(p)) if (m !== 'x' && m !== 'z' && typeof p[m] === 'number') q[m] = a[m] + (p[m] - a[m]) * t; out.push({ ...q, ...bend(q.x, q.z) }); } } out.push({ ...p, ...bend(p.x, p.z) }); }); return out; }
/** Where a plot of the plan has come to stand: null if nothing happened to it, or { x, z, yaw, w, d }. r: numbers from 0 to 1, for what makes this one different from its neighbours. */
export function settle(l, r) {
  const cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, w = l.x1 - l.x0, d = l.z1 - l.z0; if (![[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]].some(([x, z]) => bent(x, z))) return null;
  const along = l.face === 'N' || l.face === 'S' ? 'x' : 'z', other = along === 'x' ? 'z' : 'x', yaw = swing(cx, cz, along, (along === 'x' ? w : d) / 2), lean = swing(cx, cz, other, 3) - yaw, c = bend(cx, cz), sq = Math.abs(Math.cos(lean));
  // The end of a row must not reach into the street that crosses it.
  const W0 = w * stretch(cx, cz, 'x', w / 2) * (along === 'x' ? 1 : sq), D0 = d * stretch(cx, cz, 'z', d / 2) * (along === 'z' ? 1 : sq), deep = along === 'x' ? D0 : W0, len = along === 'x' ? W0 : D0, trim = Math.min(len * 0.3, Math.abs(Math.sin(lean)) * deep * 0.55), ends = (l.endLo ? 1 : 0) + (l.endHi ? 1 : 0), move = ((l.endLo ? 1 : 0) - (l.endHi ? 1 : 0)) * trim * 0.5, back = r[1] * 0.9, front = { N: [0, 1], S: [0, -1], E: [-1, 0], W: [1, 0] }[l.face];
  const long = len - ends * trim + (ends ? 0 : 0.14), q = { w: along === 'x' ? long : W0 - back, d: along === 'x' ? D0 - back : long }, u = (along === 'x' ? move : 0) + (front[0] * back) / 2, v = (along === 'z' ? move : 0) + (front[1] * back) / 2, t = yaw + (r[0] - 0.5) * 0.07, s = Math.sin(t), k = Math.cos(t);
  return { x: c.x + u * k + v * s, z: c.z - u * s + v * k, yaw: t, ...q };
}
/** Inside the walls of the old town? The walls stand 180 metres from the middle on the plan. */
export function within(x, z, r = 188) { const m = Math.max(Math.abs(x), Math.abs(z)); if (m > r + 14) return false; if (m < 116) return true; const p = unbend(x, z); return Math.max(Math.abs(p.x), Math.abs(p.z)) < r; }
