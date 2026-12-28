// The shapes of the tall buildings: round, eight-sided, long with round ends, leaning in towards the top, stepped, or two bodies of
// different height grown together. Each stands on its own stone base, which keeps the street front. The horizon asks here as well, so that
// a tower has the same shape from far away. Pure logic: no rendering, no DOM.
import { hash2 } from '../core/math.js';

const arc = (x, z, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [x + Math.cos(t) * r, z + Math.sin(t) * r]; });
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], P2 = Math.PI / 2;
/** A rectangle whose corners are rounded off by r, with n steps each. */
const soft = (hw, hd, r, n) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([u, v, k]) => arc(u * (hw - r), v * (hd - r), r, k * P2, (k + 1) * P2, n));
/** [{ ring: [[x, z], …] going round once, up: the ring at the top if it is another one, y0, y1, hold: the box a body stands on or bumps into }], from the middle of the plot. */
export function formOf(seed, w, d, y0, y1) {
  const a = w / 2 - 1.1, b = d / 2 - 1.1, m = Math.min(a, b), H = y1 - y0, r = (k) => hash2(seed, k, 77), k = Math.floor(r(1) * 7), hold = (hw, hd) => [-hw, -hd, hw, hd], cut = (t) => y0 + Math.round((H * t) / 3.5) * 3.5;
  if (m < 5 || H < 9) return [{ ring: box(-a, -b, a, b), y0, y1, hold: hold(a, b) }];
  if (k === 0) return [{ ring: soft(a, b, m * 0.98, 5), y0, y1, hold: hold(a - m * 0.29, b - m * 0.29) }];
  if (k === 1) { const c = m * 0.42, ring = [[a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b], [a, -b + c]], q = 0.68 + r(2) * 0.14; return [{ ring, up: ring.map(([x, z]) => [x * q, z * q]), y0, y1, hold: hold((a - c / 2) * q, (b - c / 2) * q) }]; }
  if (k === 2) { const s = [r(2) - 0.5, r(3) - 0.5], step = (f, i) => { const u = a * f, v = b * f, x = (a - u) * s[0] * 2, z = (b - v) * s[1] * 2; return { ring: box(x - u, z - v, x + u, z + v), y0: cut([0, 0.42, 0.74][i]), y1: i === 2 ? y1 : cut([0, 0.42, 0.74][i + 1]), hold: [x - u, z - v, x + u, z + v] }; }; return [step(1, 0), step(0.78, 1), step(0.54, 2)]; }
  if (k === 3) { const e = a > b, L = e ? a - b : b - a, R = m, ring = e ? [...arc(L, 0, R, -P2, P2, 7), ...arc(-L, 0, R, P2, P2 * 3, 7)] : [...arc(0, L, R, 0, Math.PI, 7), ...arc(0, -L, R, Math.PI, Math.PI * 2, 7)]; return [{ ring, y0, y1, hold: e ? hold(L + R * 0.6, R * 0.8) : hold(R * 0.8, L + R * 0.6) }]; }
  if (k === 4) { const s = r(2) < 0.5 ? 1 : -1, f = 0.12 + r(3) * 0.2, x = a * f * s, low = cut(0.55 + r(4) * 0.2), A = s > 0 ? [-a, -b, x, b] : [x, -b, a, b], B = s > 0 ? [x, -b * 0.72, a, b * 0.72] : [-a, -b * 0.72, x, b * 0.72]; return [{ ring: box(...A), y0, y1, hold: A }, { ring: box(...B), y0, y1: low, hold: B }]; }
  if (k === 5) { const n = cut(0.7), q = 0.72; return [{ ring: soft(a, b, m * 0.45, 3), y0, y1: n, hold: hold(a - m * 0.13, b - m * 0.13) }, { ring: soft(a * q, b * q, m * q * 0.45, 3), y0: n, y1, hold: hold((a - m * 0.13) * q, (b - m * 0.13) * q) }]; }
  const lean = 0.16 + r(2) * 0.14, ring = box(-a, -b, a, b); return [{ ring, up: ring.map(([x, z]) => [x * (1 - lean), z * (1 - lean * 0.4)]), y0, y1, hold: hold(a * (1 - lean), b * (1 - lean * 0.4)) }];
}
/** The sides and the lid of one body. draw(points, normal, uvs, lid). */
export function sides({ ring, up = ring, y0, y1 }, draw) {
  const n = ring.length, area = ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % n]; return s + x * v - u * z; }, 0), turn = area > 0 ? 1 : -1; let u = 0;
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], P = up[i], Q = up[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < 0.05) continue; const N = [(dz / L) * turn, 0, (-dx / L) * turn], uv = [[u, 0], [u + L, 0], [u + L, y1 - y0], [u, y1 - y0]], pts = [[p[0], y0, p[1]], [q[0], y0, q[1]], [Q[0], y1, Q[1]], [P[0], y1, P[1]]]; u += L; if (turn > 0) draw([pts[1], pts[0], pts[3], pts[2]], N, [uv[1], uv[0], uv[3], uv[2]], false); else draw(pts, N, uv, false); }
  const lid = up.map(([x, z]) => [x, y1, z]); draw(turn > 0 ? lid.reverse() : lid, [0, 1, 0], undefined, true);
}
