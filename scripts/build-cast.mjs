// Builds every person in the game from MakeHuman's CC0 data. Usage: npm run cast [-- veer tara]
// Needs a checkout of github.com/makehumancommunity/makehuman, with makehuman/data linked at assets-src/makehuman.
// The people in the leather jacket and the green jersey (veer, veer_fit, veer_buff, raghu) get their clothes from scripts/blender/tailor.py afterwards: build them again there, or they stand in painted ones.
// Output is one vertex-coloured, skinned GLB per character. No textures, and body surface hidden by clothes is removed.
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { CAST } from './cast.mjs';
import { artPNG, fabricPNG, strandsPNG } from './fabric.mjs';

const D = 'assets-src/makehuman/';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), norm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const srgb = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** Pull a head onto measured proportions. marks: [u, v, u2, v2] in face units, mirrored left and right (u: eyes at -1 and 1; v: eyes at 0, mouth at -1 once done). */
function reshape(P, marks) {
  const at = (s) => skel.joints[skel.bones[`eye.${s}`].head].reduce((q, i, _, l) => add(q, P[i], 1 / l.length), [0, 0, 0]), L = at('L'), R = at('R'), mx = (L[0] + R[0]) / 2, ex = (L[0] - R[0]) / 2, TALL = 1.97, M = marks.flatMap(([u, v, a, b]) => (u ? [[u, v, a, b], [-u, v, -a, b]] : [[u, v, a, b]])), n = M.length;
  const phi = (u, v) => { const r = u * u + v * v; return r > 0 ? r * Math.log(r) : 0; }, A = [], B = []; for (let i = 0; i < n; i++) { A.push([...M.map((q, j) => phi(M[i][0] - q[0], (M[i][1] - q[1]) * TALL) + (i === j ? 0.002 : 0)), 1, M[i][0], M[i][1]]); B.push([M[i][2] - M[i][0], M[i][3] - M[i][1]]); } for (const f of [() => 1, (q) => q[0], (q) => q[1]]) { A.push([...M.map(f), 0, 0, 0]); B.push([0, 0]); }
  const N = n + 3; for (let i = 0; i < N; i++) { let p = i; for (let r = i; r < N; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [B[i], B[p]] = [B[p], B[i]]; for (let r = 0; r < N; r++) if (r !== i) { const k = A[r][i] / A[i][i]; if (k) { for (let q = i; q < N; q++) A[r][q] -= k * A[i][q]; B[r][0] -= k * B[i][0]; B[r][1] -= k * B[i][1]; } } }
  const w = B.map((b, i) => b.map((v) => v / A[i][i]));
  P.forEach((p, i) => { if (!/head|neck/.test(dominant[i]) && p[1] < L[1] - ex * 9) return; const u = (p[0] - mx) / ex, v = (p[1] - L[1]) / ex / TALL; if (Math.abs(u) > 4 || v < -3.4 || v > 1.4) return; const d = [0, 1].map((k) => M.reduce((s, q, j) => s + w[j][k] * phi(u - q[0], (v - q[1]) * TALL), w[n][k] + w[n + 1][k] * u + w[n + 2][k] * v)), hold = ss(-3.4, -2.5, v) * ss(1.4, 0.9, v) * ss(L[2] - ex * 5.6, L[2] - ex * 3.2, p[2]) * ss(4, 2.9, Math.abs(u)); p[0] += d[0] * ex * hold; p[1] += d[1] * ex * TALL * hold; });
}
const rngOf = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wob = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.sin(y * 1.9 - z * 1.3) * Math.sin(z * 2.1 + x * 1.1);

// ------------------------------------------------------------------ source data
const base = [], groups = {};
{
  let g = '';
  for (const l of fs.readFileSync(D + '3dobjs/base.obj', 'utf8').split('\n')) {
    const p = l.trim().split(/\s+/);
    if (p[0] === 'v') base.push(p.slice(1, 4).map(Number));
    else if (p[0] === 'g') groups[(g = p[1])] ??= [];
    else if (p[0] === 'f') groups[g].push(p.slice(1).map((s) => parseInt(s) - 1));
  }
}
const skel = JSON.parse(fs.readFileSync(D + 'rigs/default.mhskel')), mhw = JSON.parse(fs.readFileSync(D + 'rigs/default_weights.mhw')).weights;
const targets = new Map();
const target = (f) => {
  if (!targets.has(f)) targets.set(f, fs.readFileSync(`${D}targets/${f}.target`, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/).map(Number)));
  return targets.get(f);
};

// The game skeleton: [name, parent, MakeHuman joint at its head, canonical direction in the T-pose]
const S = (s, x) => [[`upperArm${s}`, 'chest', `upperarm01.${s}`, [x, 0, 0]], [`foreArm${s}`, `upperArm${s}`, `lowerarm01.${s}`, [x, 0, 0]], [`hand${s}`, `foreArm${s}`, `wrist.${s}`, [x, 0, 0]], [`fingers${s}`, `hand${s}`, `finger3-1.${s}`, [x, 0, 0]],
  [`thigh${s}`, 'hips', `upperleg01.${s}`, [0, -1, 0]], [`shin${s}`, `thigh${s}`, `lowerleg01.${s}`, [0, -1, 0]], [`foot${s}`, `shin${s}`, `foot.${s}`, null]];
const BONES = [['hips', null, 'root', null], ['spine', 'hips', 'spine04', null], ['chest', 'spine', 'spine02', null], ['neck', 'chest', 'neck01', null], ['head', 'neck', 'head', null], ...S('L', 1), ...S('R', -1)];
const boneIndex = Object.fromEntries(BONES.map((b, i) => [b[0], i])), byMH = Object.fromEntries(BONES.map((b) => [b[2], b[0]]));
const toGame = (mh) => {
  if (/^(finger[2-5])-/.test(mh)) return `fingers${mh.slice(-1)}`;
  if (/^finger1|^metacarpal/.test(mh)) return `hand${mh.slice(-1)}`;
  for (let b = mh; b; b = skel.bones[b].parent) if (byMH[b]) return byMH[b];
  return 'hips';
};
const weights = base.map(() => new Map()), lipW = new Float32Array(base.length);
// The end of the thumb goes most of the way with the fingers, so that a fist closes over it.
for (const [mh, list] of Object.entries(mhw)) { const b = boneIndex[toGame(mh)], thumb = /^finger1-[23]\.([LR])/.exec(mh), f = thumb && boneIndex[`fingers${thumb[1]}`]; for (const [i, w] of list) { if (thumb) weights[i].set(f, (weights[i].get(f) ?? 0) + w * 0.62); weights[i].set(b, (weights[i].get(b) ?? 0) + w * (thumb ? 0.38 : 1)); if (/^oris/.test(mh)) lipW[i] += w; } }
const dominant = weights.map((m) => { let b = 0, w = -1; for (const [k, v] of m) if (v > w) { w = v; b = k; } return BONES[b][0]; });

function normals(P, faces) {
  const N = new Map();
  for (const f of faces) { const n = cross(sub(P[f[2]], P[f[0]]), sub(P[f[3] ?? f[1]], P[f[1]])); for (const i of f) N.set(i, add(N.get(i) ?? [0, 0, 0], n)); }
  for (const [k, n] of N) N.set(k, norm(n));
  return N;
}

/** Deepen the grooves between muscles and raise their bellies. Returns -1 (groove) to 1 (crest) for every point. */
function carve(P, k, H) {
  const N = normals(P, groups.body), near = new Map(); for (const f of groups.body) f.forEach((i, q) => { for (const j of [f[(q + 1) % f.length], f[(q + f.length - 1) % f.length]]) { if (!near.has(i)) near.set(i, new Set()); near.get(i).add(j); } });
  const blur = (V, get, mk, n) => { for (let r = 0; r < n; r++) { const W = new Map(); for (const [i, s] of near) W.set(i, mk([get(V, i), ...[...s].map((j) => get(V, j))])); V = W; } return V; }, mean3 = (l) => l.reduce((s, q) => add(s, q, 1 / l.length), [0, 0, 0]), mean = (l) => l.reduce((s, q) => s + q, 0) / l.length;
  const soft = blur(P, (V, i) => (V instanceof Map ? V.get(i) : V[i]), mean3, 7); let D = new Map([...near.keys()].map((i) => { const q = sub(P[i], soft.get(i)), n = N.get(i); return [i, q[0] * n[0] + q[1] * n[1] + q[2] * n[2]]; }));
  const wide = blur(D, (V, i) => V.get(i), mean, 5), out = []; for (const i of near.keys()) { const on = /head|neck|hand|finger|foot|toe|thumb/i.test(dominant[i]) ? 0 : 1, d = (D.get(i) - wide.get(i)) / H; out[i] = on * Math.max(-1, Math.min(1, d * 420)) * k; if (on) P[i] = add(P[i], N.get(i), Math.max(-0.0035, Math.min(0.0035, d * 1.3 * k)) * H); }
  return out;
}

/** The pieces no clothing shell can give: a standing collar with its buckle, a pointed hood, a mask. */
function extras(c, { P, J, U, t, use, vert, quad, eyeL, ex, fh, crownY, skullZ, headIds, onFace }) {
  const W = (o) => new Map(Object.entries(o).map(([k, v]) => [boneIndex[k], v]));
  const loft = (rows, col, w, flip = 1) => { const at = (i, j) => rows[Math.max(0, Math.min(rows.length - 1, i))][Math.max(0, Math.min(rows[0].length - 1, j))]; let prev = null; rows.forEach((row, i) => { const now = row.map((p, j) => { const n = norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))); return vert(p, n.map((v) => v * flip), col(i, j), w(i, j)); }); if (prev) for (let j = 0; j < row.length - 1; j++) quad(prev[j], prev[j + 1], now[j + 1], now[j]); prev = now; }); };
  const cloth = { name: 'cloth', rough: 0.9 };
  if (c.funnel) { const o = J.neck, tint = srgb(c.funnel), prof = [[-0.03, 0.118], [-0.012, 0.104], [0.004, 0.106], [0.018, 0.094], [0.032, 0.097], [0.05, 0.088], [0.066, 0.092], [0.071, 0.088], [0.06, 0.08], [0.03, 0.078]], n = 40; use('funnel', cloth); // folds of a high collar, turned in at the lip
    loft(prof.map(([y, r], i) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2 - Math.PI, s = Math.sin(a), k = Math.cos(a), sag = 0.006 * Math.sin(a * 2 + i * 1.9) + 0.004 * Math.sin(a * 5 + i); return [o[0] + s * r * U * 0.94, o[1] + (y + sag - 0.014 * k * (y > 0 ? 1 : 0.2)) * U, o[2] + 0.012 * U + k * (r + 0.004) * U]; })), (i, j) => tint.map((v) => v * [0.75, 1, 0.7, 1, 0.72, 1, 1.1, 0.8, 0.35, 0.15][i]), (i) => (i < 2 ? W({ chest: 1 }) : i < 5 ? W({ chest: 0.7, neck: 0.3 }) : W({ chest: 0.45, neck: 0.55 })), -1);
    use('strap', { name: 'leather', rough: 0.5 }); const bar = (a0, a1, y, hh, r, col) => loft([-1, -0.7, 0.7, 1].map((v) => Array.from({ length: 9 }, (_, j) => { const a = lerp(a0, a1, j / 8); return [o[0] + Math.sin(a) * r * U, o[1] + (y + v * hh) * U, o[2] + 0.012 * U + Math.cos(a) * (r + 0.004) * U - (Math.abs(v) === 1 ? 0.004 * U : 0)]; })), () => col, () => W({ chest: 0.7, neck: 0.3 }), -1); bar(-0.32, 0.42, 0.0, 0.0115, 0.114, [0.012, 0.012, 0.014]);
    use('brass', { name: 'brass', rough: 0.35, metal: 1 }); const p = (a, y) => [o[0] + Math.sin(a) * 0.12 * U, o[1] + y * U, o[2] + 0.012 * U + Math.cos(a) * 0.125 * U], tri = [p(0.42, 0.018), p(0.42, -0.018), p(0.62, 0)]; for (let e = 0; e < 3; e++) { const a = tri[e], b = tri[(e + 1) % 3], d = norm(sub(b, a)), u = [0, 0, 1], q = norm(cross(d, u)), ring = (m) => Array.from({ length: 7 }, (_, k) => { const g = (k / 6) * 6.2832; return vert(add(add(m, q, Math.cos(g) * 0.0028 * U), u, Math.sin(g) * 0.0028 * U), add(q.map((v) => v * Math.cos(g)), u, Math.sin(g)), [0.42, 0.4, 0.38], W({ chest: 0.7, neck: 0.3 })); }), A = ring(a), B = ring(b); for (let k = 0; k < 6; k++) quad(A[k], B[k], B[k + 1], A[k + 1]); } }
  if (c.guise) { const tint = srgb(c.guise.hood), zb = Math.min(...headIds.map((i) => P[i][2])) - 0.03 * U, zf = skullZ + 0.02 * U, S = 12, n = 26, arch = (s, k, lift = 0) => { const env = Math.sqrt(Math.max(0, 1 - s ** 3.2)), wide = (0.09 + 0.02 * Math.sin(Math.min(1, s * 2.2) * 1.57)) * U * lerp(0.35, 1, env) * k, base = J.neck[1] + (s < 0.25 ? 0.018 : 0.0) * U, topY = lerp(base + 0.05 * U, crownY + 0.052 * U - 0.03 * U * s, env) - (1 - k) * 0.3 * U; return Array.from({ length: n + 1 }, (_, j) => { const f = (j / n) * 2 - 1, q = 1 - Math.abs(f), a = q < 0.45 ? lerp(s < 0.35 ? 0.5 + s * 1.6 : 1.12, 1, Math.min(1, q / 0.24)) - 0.05 * Math.sin(q / 0.45 * 3.14) : (1 - ((q - 0.45) / 0.55) ** 2) ** 0.72, fold = 0.004 * U * Math.sin(q * 19 + s * 14); return [Math.sign(f) * a * (wide + fold), lerp(base, topY, q ** 0.92) + lift, lerp(zf, zb, s) - (q < 0.5 ? (0.5 - q) * 0.05 * U * (1 - s) : -(q - 0.5) * 0.035 * U * (1 - s))]; }); }, w = (i, j) => { const q = 1 - Math.abs((j / n) * 2 - 1); return q > 0.3 ? W({ head: 1 }) : q > 0.12 ? W({ head: 0.5, neck: 0.5 }) : W({ neck: 0.4, chest: 0.6 }); };
    use('hood', cloth); const outer = Array.from({ length: S + 1 }, (_, i) => arch(i / S, 1)), inner = Array.from({ length: 8 }, (_, i) => arch(i / S * 0.98 + 0.012, 0.88)); const tone = (i, j) => tint.map((v) => v * (0.86 + 0.14 * Math.sin((1 - Math.abs((j / n) * 2 - 1)) * 19 + i * 1.3))); loft(outer, tone, w, 1); loft([outer[0], inner[0]], () => tint.map((v) => v * 0.55), w, 1); loft(inner, () => tint.map((v) => v * 0.05), w, -1);
    // The mask: flat planes meeting on a ridge, like cut stone, with two narrow slits to see through.
    if (!c.guise.mask) return;
    use('mask', { name: 'leather', rough: 0.45 }); const stone = srgb(c.guise.mask), EDGE = [[1.25, 0.9], [0.8, 1.5], [0.2, 1.68], [-0.5, 1.56], [-1.1, 1.18], [-1.6, 0.62], [-1.95, 0.12]], HW = W({ head: 1 }), nose = onFace(0, eyeL[1] - fh * 0.5)[0][2], NX = 46, NY = 60;
    const edge = (v) => { let i = 0; while (i < EDGE.length - 2 && EDGE[i + 1][0] > v) i++; return lerp(EDGE[i][1], EDGE[i + 1][1], clamp((EDGE[i][0] - v) / (EDGE[i][0] - EDGE[i + 1][0]))); }, seg = (u, v, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], k = clamp(((u - a[0]) * d[0] + (v - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1])); return [Math.hypot(u - a[0] - d[0] * k, v - a[1] - d[1] * k), k]; };
    const high = (u, v) => ex * Math.min(0.1 - 0.3 * u, 0.42 - 0.72 * u, 0.62 - 0.5 * v - 0.25 * u, 0.62 + 0.5 * (v + 0.3) - 0.35 * u, 1.05 - 1.15 * u + 0.12 * v), P2 = []; for (let i = 0; i <= NY; i++) { const v = lerp(1.25, -1.95, i / NY), row = []; for (let j = 0; j <= NX; j++) { const u = ((j / NX) * 2 - 1) * edge(v), m = Math.abs(u), x = u * ex, y = eyeL[1] + v * fh; row.push({ u: m, v, p: [x, y, Math.max(nose + 0.006 * U + high(m, v), onFace(x, Math.max(y, eyeL[1] - fh * 1.6))[0][2] + 0.006 * U)] }); } P2.push(row); }
    for (let i = 0; i < NY; i++) for (let j = 0; j < NX; j++) { const q = [P2[i + 1][j], P2[i + 1][j + 1], P2[i][j + 1], P2[i][j]], u = (q[0].u + q[1].u + q[2].u + q[3].u) / 4, v = (q[0].v + q[2].v) / 2, n = norm(cross(sub(q[1].p, q[0].p), sub(q[3].p, q[0].p))), soft = (d, w) => clamp(0.5 - d / w), ink = (u, v) => { const [e, k] = seg(u, v, [0.3, -0.1], [1.42, 0.36]), slot = soft(e - 0.05 - 0.085 * Math.sin(k * 2.6 + 0.2), 0.05), line = Math.max(soft(seg(u, v, [0.86, -0.4], [0.5, -1.45])[0] - 0.026, 0.05), soft(seg(u, v, [0.0, 0.62], [0.72, 1.1])[0] - 0.022, 0.05), soft(edge(v) - u - 0.05, 0.05)), lit = soft(e - 0.026, 0.05) * ss(0.08, 0.2, k) * ss(0.9, 0.75, k); return mix(mix(stone, stone.map((z) => z * 0.2), line), mix([0.004, 0.004, 0.005], srgb(0xe0a040), lit), slot); }; quad(...q.map((z) => vert(z.p, n, ink(z.u, z.v), HW))); } }
}

/** What hangs on somebody, or is wound round them: cowls, blades, pouches, stars, a hood with a slit to see through. */
function kit(c, { P, J, H, U, t, use, vert, quad, eyeL, ex, fh, crownY, headC, headIds, region, weights, clip, BN }) {
  const K = c.kit, W = (o) => new Map(Object.entries(o).map(([k, v]) => [boneIndex[k], v])), CH = W({ chest: 1 }), shell = [...new Set(groups['helper-tights'].flat())].filter((i) => !/Arm|hand|fingers/.test(region(i))), SN = normals(P, groups['helper-tights']);
  const front = (x, y, back = false) => { const i = shell.filter((q) => (P[q][2] > t.mid(P[q][1])) !== back).reduce((b, q) => ((P[q][0] - x) ** 2 + (P[q][1] - y) ** 2 < (P[b][0] - x) ** 2 + (P[b][1] - y) ** 2 ? q : b)); return { p: [x, y, P[i][2]], n: SN.get(i), w: weights[i] }; };
  const loft = (rows, col, w, flip = 1) => { const at = (i, j) => rows[Math.max(0, Math.min(rows.length - 1, i))][Math.max(0, Math.min(rows[0].length - 1, j))]; let prev = null; rows.forEach((row, i) => { const now = row.map((p, j) => { const n = norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))); return vert(p, n.map((v) => v * flip), col(i, j), w(i, j)); }); if (prev) for (let j = 0; j < row.length - 1; j++) quad(prev[j], prev[j + 1], now[j + 1], now[j]); prev = now; }); };
  const tube = (a, b, r0, r1, col, w, seg = 10, ring) => { const ax = norm(sub(b, a)), u = norm(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(ax, u), n = ring ?? 2, rows = []; for (let i = 0; i < n; i++) { const k = i / (n - 1), o = add(a, sub(b, a), k), r = lerp(r0, r1, k); rows.push(Array.from({ length: seg + 1 }, (_, j) => { const q = (j / seg) * 6.28319, d = add(u.map((x) => x * Math.cos(q)), v, Math.sin(q)); return vert(add(o, d, r * (ring ? 1 + 0.1 * (i % 2) : 1)), d, (ring && i % 2 ? col.map((x) => x * 1.7) : col), w); })); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); for (const [o, row, s] of [[a, rows[0], -1], [b, rows[n - 1], 1]]) { const m = vert(o, ax.map((x) => x * s), col, w); for (let j = 0; j < seg; j++) (s < 0 ? quad(m, row[j + 1], row[j]) : quad(m, row[j], row[j + 1])); } };
  const block = (o, X, Y, Z, col, w) => { for (const [a, b, n] of [[X, Y, Z], [Y, X, Z.map((v) => -v)], [Y, Z, X], [Z, Y, X.map((v) => -v)], [Z, X, Y], [X, Z, Y.map((v) => -v)]]) { const q = add(o, n), N = norm(n); quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => vert(add(add(q, a, i), b, j), N, col, w))); } };
  const cloth = { name: 'cloth', rough: 0.92 }, hide = { name: 'leather', rough: 0.5 }, brass = { name: 'brass', rough: 0.35, metal: 1 }, steel = { name: 'steel', rough: 0.32, metal: 0.9 };
  if (K.cowl) { // a long scarf wound twice and left to lie on the shoulders. fur: the same, off an animal
    const o = J.neck, tint = srgb(K.cowl), fur = K.fur, n = fur ? 64 : 44, prof = fur ? [[-0.052, 0.17], [-0.03, 0.182], [-0.004, 0.178], [0.022, 0.15], [0.04, 0.118], [0.044, 0.092], [0.024, 0.076]] : [[-0.062, 0.166], [-0.05, 0.176], [-0.032, 0.158], [-0.022, 0.15], [-0.008, 0.146], [0.008, 0.124], [0.014, 0.118], [0.03, 0.116], [0.046, 0.1], [0.05, 0.088], [0.036, 0.076]]; use('cowl', cloth); let q = 7; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    loft(prof.map(([y, r], i) => Array.from({ length: n + 1 }, (_, j) => { const a = ((j % n) / n) * Math.PI * 2 - Math.PI, s = Math.sin(a), k = Math.cos(a), sag = fur ? 0 : 0.008 * Math.sin(a * 2 + i * 1.3) + 0.005 * Math.sin(a * 5 + i * 0.8), wide = 1 + 0.1 * Math.abs(s) * (y < 0.01 ? 1 : 0), jit = fur && j % n ? (rnd() - 0.5) * 0.016 : 0; return [o[0] + s * (r + jit) * U * wide * 0.98, o[1] + (y + sag + jit * 0.6 - (K.fur ? 0 : 0.03 * Math.max(0, k) * (y < 0.03 ? 1 : 0)) - 0.02 * Math.abs(s) * (y < 0 ? 1 : 0)) * U, o[2] + 0.006 * U + k * (r * 0.92 + jit) * U]; })), (i, j) => tint.map((v) => v * (fur ? 0.72 + 0.34 * ((i * 7 + j * 5) % 4) / 3 : [0.5, 0.95, 0.7, 1.05, 0.9, 0.62, 1.05, 0.95, 1.1, 0.6, 0.2][i])), (i) => (i < prof.length * 0.55 ? CH : W({ chest: 0.6, neck: 0.4 })), -1);
    if (fur) for (let k = 0; k < 420; k++) { const a = rnd() * 6.28319, v = rnd(), r = 0.186 - v * 0.05, L = 0.022 + rnd() * 0.016, s = Math.sin(a), cc = Math.cos(a), b = [o[0] + s * r * U * 1.05, o[1] + (-0.045 + v * 0.08) * U, o[2] + cc * r * 0.92 * U], d = norm([s, -0.5 + v * 0.9, cc]), e = norm(cross(d, [0, 1, 0])), col = tint.map((x) => x * (0.75 + rnd() * 0.4)), n1 = [s, 0.3, cc]; quad(vert(add(b, e, 0.006 * U), n1, col, CH), vert(add(b, e, -0.006 * U), n1, col, CH), vert(add(b, d, L * U), n1, col.map((x) => x * 1.1), CH)); } }
  for (const [i, s] of (K.blades ?? []).entries()) { // in their sheaths, across the back
    const back = front(0, t.chest, true).p[2] - (0.045 + i * 0.03) * U, A = [s * -0.12 * U, t.waist - 0.06 * U, back - 0.012 * U], B = [s * 0.1 * U, t.neck + 0.0 * U, back - 0.02 * U], d = norm(sub(B, A)), at = (k) => add(B, d, k * U); use('sheath', hide); tube(add(A, d, -0.16 * U), B, 0.0125 * U, 0.0155 * U, srgb(0x17171a), CH, 10); tube(add(B, d, -0.05 * U), add(B, d, -0.03 * U), 0.0185 * U, 0.0185 * U, srgb(K.cord ?? 0x5a1a1a), CH, 10); use('hilt', brass); tube(at(0), at(0.007), 0.034 * U, 0.034 * U, srgb(0x8a6a34), CH, 14); tube(at(0.235), at(0.25), 0.0155 * U, 0.013 * U, srgb(0x8a6a34), CH, 10); use('grip', cloth); tube(at(0.007), at(0.235), 0.0145 * U, 0.0135 * U, srgb(0x141416), CH, 10, 16); }
  for (const [a, y, wide, col = 0x2a2420] of K.pouches ?? []) { const Y = t.waist + (y - 0.03) * H, x = Math.sin(a) * 0.115 * U, f = front(x, Y, Math.cos(a) < 0), n = norm([Math.sin(a), 0, Math.cos(a)]), e = norm(cross([0, 1, 0], n)), o = add([f.p[0] * 1.02, Y, f.p[2]], n, 0.035 * U), h = 0.034 * U, w = wide * U, D = 0.016 * U, w1 = f.w, C = srgb(col); use('pouch', hide); block(o, e.map((v) => v * w), [0, h, 0], n.map((v) => v * D), C, w1); block(add(o, [0, 1, 0], h * 0.62), e.map((v) => v * w * 1.08), [0, h * 0.44, 0], n.map((v) => v * D * 1.18), C.map((v) => v * 1.5), w1); use('stud', brass); block(add(add(o, [0, 1, 0], h * 0.3), n, D * 1.2), e.map((v) => v * 0.005 * U), [0, 0.006 * U, 0], n.map((v) => v * 0.003 * U), srgb(0xa8843c), w1); }
  for (const [x, y, r = 0.024, turn = 0.3] of K.stars ?? []) { const f = front(x * H, t.chest + y * H), n = norm([f.n[0], 0, f.n[2]]), e = norm(cross([0, 1, 0], n)), o = add(f.p, n, (K.out ?? 0.036) * U), col = srgb(0x8a9098); use('star', steel); const pt = (a, rr) => add(add(o, e, Math.cos(a) * rr * U), [0, 1, 0], Math.sin(a) * rr * U), c0 = vert(add(o, n, 0.004 * U), n, col.map((v) => v * 1.3), CH), ring = Array.from({ length: 8 }, (_, k) => vert(pt(turn + (k * Math.PI) / 4, k % 2 ? r * 0.3 : r), n, col.map((v) => v * (k % 2 ? 0.7 : 1.1)), CH)); for (let k = 0; k < 8; k++) quad(c0, ring[k], ring[(k + 1) % 8]); const b0 = vert(o, n.map((v) => -v), col, CH); for (let k = 0; k < 8; k++) quad(b0, ring[(k + 1) % 8], ring[k]); }
  for (const s of K.pads ?? []) { // three plates over each shoulder, one under the other
    const o = J['upperArm' + s], S = s === 'L' ? 1 : -1, col = srgb(K.pad ?? 0x24262a), edge = srgb(K.rim ?? 0x6a5a3a); use('pad', hide); for (let k = 0; k < 3; k++) { const n = 14, r = (0.088 - k * 0.006) * U * (K.wide ?? 1), out0 = (-0.03 + k * 0.045) * U, w = k < 1 ? W({ chest: 0.55, ['upperArm' + s]: 0.45 }) : W({ chest: 0.15, ['upperArm' + s]: 0.85 }); loft([0, 0.12, 0.3, 0.85, 1, 1].map((v, i) => Array.from({ length: n + 1 }, (_, j) => { const a = lerp(-1.75, 1.75, j / n), R = r * (1 + 0.12 * Math.sin(v * 3.1)) - (i === 5 ? 0.006 * U : 0); return [o[0] + S * (out0 + v * 0.062 * U + 0.012 * U * Math.cos(a)), o[1] + Math.cos(a) * R - 0.014 * U - k * 0.012 * U, o[2] + Math.sin(a) * R * 1.02]; })), (i) => (i === 3 || i === 4 ? edge : col).map((v) => v * [0.8, 1, 1.15, 1, 1, 0.3][i]), () => w, S > 0 ? -1 : 1); } }
  for (const s of K.knees ?? []) { const o = J['shin' + s], col = srgb(K.knee ?? 0x4a3a28); use('knee', hide); loft([0, 0.25, 0.5, 0.75, 1].map((v) => Array.from({ length: 9 }, (_, j) => { const a = lerp(-1.25, 1.25, j / 8), b = lerp(-1, 1, v), R = 0.062 * U * Math.sqrt(1 - 0.45 * b * b); return [o[0] + Math.sin(a) * R, o[1] + (0.012 + b * 0.062) * U, o[2] + 0.006 * U + Math.cos(a) * (R + 0.02 * U * (1 - b * b))]; })), (i, j) => col.map((v) => v * (i % 4 === 0 || j % 8 === 0 ? 1.7 : 1)), () => W({ ['shin' + s]: 0.6, ['thigh' + s]: 0.4 }), 1); }
  if (K.glove) { const tint = srgb(K.glove), seen = new Map(); use('glove', cloth); for (const s of ['L', 'R']) { const A = J['hand' + s], B = J['fingers' + s], d = norm(sub(B, A)), L = len(sub(B, A)), field = (p) => Math.min(dot(sub(p, A), d) + 0.03 * U, L * 1.02 - dot(sub(p, A), d)); for (const f of groups.body) { if (!f.every((i) => new RegExp(`(hand|fingers|foreArm)${s}`).test(region(i)))) continue; const poly = clip(f.map((i) => ({ id: String(i), p: P[i], n: BN.get(i), w: weights[i], r: 'hand' })), field, 'g'); if (!poly) continue; const ids = poly.map((q) => { const k = s + q.id; if (!seen.has(k)) seen.set(k, vert(add(q.p, q.n, 0.0026 * U), q.n, tint, q.w)); return seen.get(k); }); for (let k = 1; k < ids.length - 1; k++) quad(ids[0], ids[k], ids[k + 1]); } } }
  if (K.hood) { // wound round the whole head, with a slit to see through, and tucked in at the shoulders
    const tint = srgb(K.hood); use('hoodie', cloth); const slot = (p) => { const u = Math.abs(p[0]) / ex, v = (p[1] - eyeL[1]) / fh; return p[2] < headC[2] + 0.01 * U ? 1 : Math.max(Math.abs(v - 0.08) - 0.42, (u - 1.92) * 0.9) * fh; }, seen = new Map(), out0 = (q) => { const p = q.p, b = BN.get(+q.id.split('~')[0].split('#')[0]) ?? q.n, u = Math.abs(p[0]) / ex, v = (p[1] - eyeL[1]) / fh, face = p[2] > headC[2] + 0.02 * U, lift = face && v < -0.2 && u < 1.3 ? 0.012 : 0.013 + (p[1] > eyeL[1] + fh * 0.5 ? 0.006 : 0); return add(p, q.n, (lift + 0.0015 * Math.sin(p[1] / U * 210 + p[0] / U * 70)) * U + (b ? 0 : 0)); };
    for (const f of groups.body) { if (!f.every((i) => /head|neck/.test(region(i)))) continue; const poly = clip(f.map((i) => ({ id: String(i), p: P[i], n: BN.get(i), w: weights[i], r: 'head' })), slot, 'k'); if (!poly) continue; const ids = poly.map((q) => { if (!seen.has(q.id)) seen.set(q.id, vert(out0(q), q.n, tint.map((v) => v * (0.8 + 0.25 * Math.sin(q.p[1] / U * 210 + q.p[0] / U * 70))), q.w)); return seen.get(q.id); }); for (let k = 1; k < ids.length - 1; k++) quad(ids[0], ids[k], ids[k + 1]); }
    const o = J.neck, n = 44, prof = [[-0.075, 0.17], [-0.05, 0.172], [-0.02, 0.146], [0.0, 0.128], [0.02, 0.108], [0.045, 0.094], [0.075, 0.09], [0.1, 0.094]]; loft(prof.map(([y, r], i) => Array.from({ length: n + 1 }, (_, j) => { const a = ((j % n) / n) * 6.28319 - Math.PI, s = Math.sin(a), k = Math.cos(a), f = 0.006 * Math.sin(a * 7 + i * 0.9); return [o[0] + s * (r + f) * U * (y < 0 ? 1.06 : 0.86), o[1] + (y - 0.035 * Math.max(0, k) * (y < 0.01 ? 1 : 0)) * U, o[2] + (0.01 + (y > 0.02 ? 0.012 : 0)) * U + k * (r + f) * 0.95 * U]; })), (i, j) => tint.map((v) => v * (0.72 + 0.3 * Math.sin(i * 1.5 + j * 0.9) ** 2)), (i) => (i < 3 ? CH : i < 5 ? W({ chest: 0.5, neck: 0.5 }) : W({ neck: 0.5, head: 0.5 })), -1); }
}

export function buildCharacter(name, c) {
  // ---------------------------------------------------------------- shape
  const P = base.map((v) => [...v]);
  const apply = (f, w) => { if (w > 0) for (const [i, x, y, z] of target(f)) { P[i][0] += x * w; P[i][1] += y * w; P[i][2] += z * w; } };
  for (const [g, gw] of Object.entries(c.gender)) for (const [a, aw] of Object.entries(c.age)) {
    for (const [e, ew] of Object.entries(c.ethnic)) apply(`macrodetails/${e}-${g}-${a}`, gw * aw * ew);
    const [m, mw] = c.muscle ?? ['averagemuscle', 1], [w, ww] = c.weight ?? ['averageweight', 1];
    for (const [mm, a1] of [[m, mw], ['averagemuscle', 1 - mw]]) for (const [wt, a2] of [[w, ww], ['averageweight', 1 - ww]]) { apply(`macrodetails/universal-${g}-${a}-${mm}-${wt}`, gw * aw * a1 * a2); if (c.ideal) apply(`macrodetails/proportions/${g}-${a}-${mm}-${wt}-idealproportions`, gw * aw * a1 * a2 * c.ideal); }
  }
  for (const [f, w] of Object.entries(c.detail ?? {})) apply(f, w);
  if (c.face) reshape(P, c.face.shape);
  const joint = (n) => { const ids = skel.joints[n]; return ids.reduce((s, i) => add(s, P[i], 1 / ids.length), [0, 0, 0]); };
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < 13380; i++) { lo = Math.min(lo, P[i][1]); hi = Math.max(hi, P[i][1]); }
  const root = joint(skel.bones.root.head), k = c.height / (hi - lo), H = c.height;
  for (const v of P) { v[0] = (v[0] - root[0]) * k; v[1] = (v[1] - lo) * k; v[2] = (v[2] - root[2]) * k; }
  const cut = c.defined ? carve(P, c.defined, H) : null; // trained muscle: how far each point stands out of, or lies under, the soft shape around it
  const J = Object.fromEntries(BONES.map(([n, , mh]) => [n, joint(skel.bones[mh].head)]));
  J.fingerTipL = joint(skel.bones['finger3-3.L'].tail); J.fingerTipR = joint(skel.bones['finger3-3.R'].tail);
  const eyeL = joint(skel.bones['eye.L'].head), eyeR = joint(skel.bones['eye.R'].head);

  // ---------------------------------------------------------------- mesh parts
  const parts = new Map(), headW = new Map([[boneIndex.head, 1]]);
  let out;
  const use = (key, mat) => { if (!parts.has(key)) parts.set(key, { mat, pos: [], nor: [], col: [], jnt: [], wgt: [], uv: [], idx: [] }); out = parts.get(key); };
  const vert = (p, n, col, w, uv = [0, 0]) => {
    const q = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = q.reduce((z, x) => z + x[1], 0) || 1;
    out.pos.push(...p); out.nor.push(...n); const top = Math.max(1, ...col); out.col.push(...col.map((v) => clamp(v / top))); /* too bright stays its own colour */ out.uv.push(...uv);
    for (let i = 0; i < 4; i++) { out.jnt.push(q[i]?.[0] ?? 0); out.wgt.push((q[i]?.[1] ?? 0) / s); }
    return out.pos.length / 3 - 1;
  };
  const quad = (p, q, r, s) => { out.idx.push(p, q, r); if (s !== undefined && s !== r) out.idx.push(p, r, s); };
  const cen = (f) => f.reduce((s, i) => add(s, P[i], 1 / f.length), [0, 0, 0]);
  const region = (i) => dominant[i], U = H / 1.75;
  const t = { // landmarks the tailoring rules measure from
    ankle: J.footL[1], J, knee: J.shinL[1], hip: J.thighL[1], waist: J.spine[1], chest: J.chest[1], neck: J.neck[1], shoulderX: J.upperArmL[0], H,
    along: (p, s) => { const o = J['upperArm' + s], e = J['hand' + s]; return dot(sub(p, o), sub(e, o)) / dot(sub(e, o), sub(e, o)); }, // 0 shoulder, 1 wrist
    armLen: len(sub(J.handL, J.upperArmL)),
    mid: (y) => { const c = [J.hips, J.spine, J.chest, J.neck]; if (y <= c[0][1]) return c[0][2]; for (let i = 0; i < 3; i++) if (y <= c[i + 1][1]) return lerp(c[i][2], c[i + 1][2], (y - c[i][1]) / (c[i + 1][1] - c[i][1])); return c[3][2]; }, // depth of the spine at a height
  };

  // Cloth is cut along the zero line of a signed field, so edges are smooth however coarse the shell is.
  const mixV = (x, y, k, tag) => {
    const w = new Map(); for (const [b, v] of x.w) w.set(b, v * (1 - k)); for (const [b, v] of y.w) w.set(b, (w.get(b) ?? 0) + v * k);
    return { id: x.id < y.id ? `${x.id}~${y.id}#${tag}` : `${y.id}~${x.id}#${tag}`, p: mix(x.p, y.p, k), n: norm(mix(x.n, y.n, k)), w, r: k < 0.5 ? x.r : y.r, cut: true };
  };
  const clip = (poly, f, tag) => {
    const inn = [], v = poly.map((q) => f(q.p, q.r));
    poly.forEach((q, i) => { const j = (i + 1) % poly.length; if (v[i] >= 0) inn.push(q); if ((v[i] >= 0) !== (v[j] >= 0)) inn.push(mixV(q, poly[j], v[i] / (v[i] - v[j]), tag)); });
    return inn.length > 2 ? inn : null;
  };
  const covers = [];
  c.garments.forEach((g, gi) => {
    const shell = groups[g.from === 'skirt' ? 'helper-skirt' : 'helper-tights'], N = normals(P, shell), field = (p, r) => g.field(p, r, t);
    if (g.cover !== false) covers.push(field);
    use(`cloth${gi}`, { name: g.leather ? 'leather' : 'cloth', rough: g.leather ? 0.5 : (g.rough ?? 0.9), tex: g.fabric });
    const seen = new Map();
    const uvOf = (q, r, near) => { // cylindrical wrap round the trunk, a leg or an arm, in metres
      let axis = [0, q.p[1], t.mid(q.p[1]) + 0.02 * U], ang, v = q.p[1], rad = 0.17;
      if (/Arm|hand|fingers/.test(r)) { const s = r.slice(-1), k = t.along(q.p, s), ax = add(J['upperArm' + s], sub(J['hand' + s], J['upperArm' + s]), k), d = sub(q.p, ax), a1 = norm(sub(J['hand' + s], J['upperArm' + s])), e1 = norm(sub([0, 0, -1], a1.map((x) => x * -a1[2]))), e2 = cross(a1, e1); ang = Math.atan2(dot(d, e2), dot(d, e1)); v = -k * t.armLen; rad = 0.055; }
      else if (/thigh|shin|foot/.test(r) && g.from !== 'skirt') { const s = r.slice(-1), k = clamp((J['thigh' + s][1] - v) / (J['thigh' + s][1] - J['foot' + s][1])), ax = mix(J['thigh' + s], J['foot' + s], k); ang = Math.atan2(q.p[0] - ax[0], q.p[2] - ax[2]); rad = 0.085; }
      else ang = Math.atan2(q.p[0] - axis[0], q.p[2] - axis[2]);
      if (near !== undefined) while (ang - near > Math.PI) ang -= 2 * Math.PI; if (near !== undefined) while (ang - near < -Math.PI) ang += 2 * Math.PI;
      return [ang, [ang * rad * (g.from === 'skirt' ? 1.1 : 1), v]];
    };
    const emit = (poly) => {
      const c0 = poly.reduce((s, q) => add(s, q.p, 1 / poly.length), [0, 0, 0]), part = g.part ? g.part(c0, poly[0].r, t) : 0, r0 = poly[0].r, near = uvOf({ p: c0 }, r0)[0], fam = /Arm|hand|fing/.test(r0) ? 'a' : /thigh|shin|foot/.test(r0) ? r0.slice(-1) : 't';
      const ids = poly.map((q) => {
        const [ang, uv] = uvOf(q, r0, near), key = `${q.id}|${part}|${fam}|${Math.round(ang / Math.PI / 2 - near / Math.PI / 2)}|${near < 0 ? 0 : 1}`;
        if (!seen.has(key)) {
          const off = (typeof g.fit === 'function' ? g.fit(q.p, q.r, t) : g.fit) + (g.fold ?? 0) * wob(q.p[0] / H * 60, q.p[1] / H * 45, q.p[2] / H * 60) + (part && g.raise ? g.raise : 0);
          const e = add(q.p, q.n, off * H); if (g.sole) e[1] = Math.max(e[1], 0.002);
          const shade = g.shade ? g.shade(q.p, q.r, t) : 1, col = (g.tint ? g.tint(q.p, part, t) : [1, 1, 1]).map((v) => v * shade);
          const at = g.uv ? g.uv(q.p, t) : uv.map((v) => v / (g.tile ?? 0.24)); seen.set(key, { i: vert(e, q.n, col, q.w, at), e, q, col, uv: at });
        }
        return seen.get(key);
      });
      for (let i = 1; i < ids.length - 1; i++) out.idx.push(ids[0].i, ids[i].i, ids[i + 1].i);
      // Turn a hem under wherever the cloth was cut, so it has visible thickness.
      ids.forEach((x, i) => { const y = ids[(i + 1) % ids.length]; if (x.q.edge && y.q.edge) { const rim = (z) => vert(add(z.e, z.q.n, -0.006 * H), z.q.n, z.col.map((v) => v * 0.45), z.q.w, z.uv); if (!g.flat) quad(y.i, x.i, rim(x), rim(y)); } });
    };
    const split = (q, k) => { if (!k || q.length !== 4) return [q]; const m = q.map((a, i) => { const b = q[(i + 1) % 4], e = mixV(a, b, 0.5, 'm'); e.id = a.id < b.id ? `(${a.id}^${b.id})` : `(${b.id}^${a.id})`; e.cut = false; return e; }), o = mixV(m[0], m[2], 0.5, 'o'); o.id = `[${q.map((a) => a.id).sort().join()}]`; o.cut = false; return q.flatMap((a, i) => split([a, m[i], o, m[(i + 3) % 4]], k - 1)); }; // a finer shell, for edges the coarse one cannot hold
    for (const f of shell) for (const piece of split(f.map((i) => ({ id: String(i), p: P[i], n: N.get(i), w: weights[i], r: region(i) })), g.fine ?? 0)) {
      let poly = clip(piece, field, 'e');
      if (!poly) continue;
      if (c.only && c.garments.some((o, oi) => oi > gi && o.cover !== false && piece.every((q) => o.field(q.p, q.r, t) > 0.022 * H))) continue; // nobody will ever see it: something thicker lies on top
      poly = poly.map((q) => (q.cut ? { ...q, edge: true } : q));
      let polys = [poly];
      (g.cuts ?? []).forEach((cut, ci) => { polys = polys.flatMap((q) => [clip(q, (p, r) => cut(p, r, t), 'c' + ci), clip(q, (p, r) => -cut(p, r, t) - 1e-9, 'c' + ci)].filter(Boolean)); });
      polys.forEach(emit);
    }
  });

  // ---------------------------------------------------------------- body: only what the clothes leave visible is written
  if (process.env.DUMP) fs.writeFileSync(`${process.env.DUMP}/${name}.json`, JSON.stringify({ P: P.slice(0, 13380).map((p) => (p ? p.map((v) => +v.toFixed(5)) : [0, 0, 0])), F: groups.body.map((f) => [...f]), W: Array.from({ length: 13380 }, (_, i) => [...(weights[i] ?? [])]), t: { waist: t.waist, hip: t.hip, neck: t.neck, chest: t.chest, knee: t.knee, ankle: t.ankle, H } })); // the whole body, for the tailor
  const skin = srgb(c.skin), lip = srgb(c.lips ?? 0x8a4a3c), hairC = srgb(c.hair.color), h = c.hair;
  const BN = normals(P, groups.body), headIds = []; for (let i = 0; i < 13380; i++) if (region(i) === 'head') headIds.push(i);
  const lipIds = headIds.filter((i) => lipW[i] > 0.8), mouth = lipIds.reduce((s, i) => add(s, P[i], 1 / lipIds.length), [0, 0, 0]);
  const ex = Math.abs(eyeL[0]), fh = eyeL[1] - mouth[1];                     // eye spacing and eye-to-mouth distance scale the face paint
  const crownY = Math.max(...headIds.map((i) => P[i][1])), headC = [0, lerp(eyeL[1], crownY, 0.18), J.head[2] + 0.012 * U];
  const skullZ = Math.max(...headIds.filter((i) => P[i][1] > eyeL[1] + fh * 0.6).map((i) => P[i][2]));
  const templeX = Math.max(...headIds.filter((i) => Math.abs(P[i][1] - eyeL[1] - fh * 0.55) < fh * 0.12).map((i) => Math.abs(P[i][0])));
  const isEar = (p) => Math.abs(p[0]) > templeX * 0.985 && p[1] < eyeL[1] + fh * 0.4 && p[1] > eyeL[1] - fh * 1.0;
  const earV = headIds.filter((i) => isEar(P[i])), ear = earV.reduce((q, i) => add(q, P[i], 1 / earV.length), [0, 0, 0]);
  const hairField = (p, low) => { // positive where hair grows; arcs over the brow, squares off at the temple, drops behind the ear
    const fz = clamp((p[2] - headC[2]) / (skullZ - headC[2]), -1, 1), y = (p[1] - eyeL[1]) / fh, side = Math.abs(p[0]) / ex;
    const front = (h.front ?? 1.02) + (h.peak ?? 0.1) * Math.cos(side * 1.5), line = fz > 0.62 ? front : fz > 0.18 ? lerp(low?.temple ?? h.temple ?? -0.15, front, ss(0.3, 0.62, fz)) : lerp(low?.back ?? h.back ?? -1.15, low?.temple ?? h.temple ?? -0.15, ss(-0.15, 0.18, fz));
    const round = Math.abs(p[0]) > templeX * 0.8 ? Math.hypot((p[1] - ear[1]) * 0.85, p[2] - ear[2] - 0.004 * U) - fh * 0.44 : 1;
    return Math.min((y - line) * fh, round);
  };
  use('skin', { name: 'skin', rough: 0.58 });
  const FU = c.face?.u, FV = c.face?.v, ground = skin.map((v) => v * 1.3), painted = (i) => { // how much of the painted portrait a point of the head takes
    if (!c.face?.file || region(i) !== 'head') return 0; const p = P[i], u = Math.abs(p[0]) / ex, v = (p[1] - eyeL[1]) / fh, e = [[-1.72, 0.2], [-1.6, 0.6], [-1.45, 0.95], [-1.2, 1.3], [-1.0, 1.5], [-0.5, 1.78], [0, 1.9], [0.8, 1.9]], k = e.findIndex((q) => q[0] > v); if (k < 1) return 0; const edge = lerp(e[k - 1][1], e[k][1], (v - e[k - 1][0]) / (e[k][0] - e[k - 1][0])); return ss(edge + 0.12, edge - 0.14, u) * ss(0.12, 0.42, BN.get(i)[2]) * ss(-1.72, -1.6, v) * ss(0.75, 0.55, v);
  };
  const bareTo = (f) => f.some((i) => /head|neck|hand|fingers/.test(region(i))), visible = groups.body.filter((f) => (c.only === 'bare' ? bareTo(f) : !(c.only && bareTo(f)) && c.only !== 'gear' && !covers.some((fn) => f.every((i) => fn(P[i], region(i)) > 0.014 * H)))); // one head for a whole wardrobe: the clothes come without it
  const bmap = new Map(), G = (u, v, s) => Math.exp(-(u * u + v * v) / (s * s));
  const cool = srgb(0x5b4038), blush = srgb(c.blush ?? 0xb0523f), glow = srgb(0xe0a878);
  const paint = c.face?.file && visible.filter((f) => f.some((i) => painted(i) > 0) && f.every((i) => BN.get(i)[2] > 0.02));
  for (const set of [visible.filter((f) => !paint?.includes(f)), paint ?? []]) { if (set === paint) { bmap.clear(); use('face', { name: 'skin', rough: 0.6, tex: { file: c.face.file } }); } if (set.length) for (const f of set) quad(...f.map((i) => {
    if (!bmap.has(i)) {
      const p = P[i], n = BN.get(i), r = region(i);
      let col = skin.map((v) => v * (1 + 0.05 * wob(p[0] / U * 46, p[1] / U * 46, p[2] / U * 46)));
      if (c.gloves && /fingers|hand/.test(r)) col = srgb(c.gloves); else if (/fingers|hand|foot/.test(r)) { if (n[1] < -0.25) col = mix(col, srgb(c.palm ?? 0xc99a78), 0.45); const nail = /fingers/.test(r) ? 0.12 : 0; col = mix(col, blush, nail); }
      if (cut) { const d = cut[i]; col = d < 0 ? mix(col, cool.map((v, q) => v * [0.85, 0.62, 0.55][q]), clamp(-d) * 0.85) : col.map((v) => v * (1 + 0.22 * clamp(d))); }
      if (/foreArm|shin/.test(r)) { const j = J[r]; col = mix(col, cool, 0.18 * G(len(sub(p, j)), 0, 0.05 * U)); }
      if (c.guise && (r === 'head' || r === 'neck')) col = [0.006, 0.005, 0.006]; else if (r === 'head' || r === 'neck') {
        const u = Math.abs(p[0]) / ex, v = (p[1] - eyeL[1]) / fh, fz = p[2] > headC[2] + 0.02 * U ? 1 : 0; // face units: eyes at (1,0), mouth at (0,-1)
        const lipA = clamp((lipW[i] - 0.5) * 2.4) * ss(1.05, 0.8, u) * ss(0.42, 0.3, Math.abs(v + 1));
        const add2 = (tone, k) => { col = mix(col, tone, k * fz * (1 - lipA)); };
        add2(blush, 0.2 * G(u - 1.25, v + 0.52, 0.5)); add2(blush, 0.16 * G(u, v + 0.5, 0.28));       // cheeks and nose tip
        add2(glow, 0.16 * G(u - 1.3, v + 0.28, 0.24)); add2(glow, 0.13 * G(u, v - 0.75, 0.55)); add2(glow, 0.14 * G(u, v + 0.25, 0.13)); // cheekbone, brow, bridge
        add2(cool, 0.42 * G(u - 1, (v - 0.12) * 1.3, 0.36)); add2(cool, 0.2 * G(u - 0.92, v + 0.2, 0.2)); // lids and under-eye
        add2(cool, 0.32 * G(u - 0.2, v + 0.6, 0.09)); add2(cool, 0.2 * G(u, v + 1.32, 0.2)); add2(cool, 0.26 * G(u - 1.75, v + 0.95, 0.42)); // nostrils, under lip, jaw hollow
        const line = G(0, (v + 1 + (c.lipLine ?? 0)) * 1, 0.055) * lipA; col = mix(mix(col, lip, lipA * 0.85), cool, line * 0.6);
        if (c.beard) { // short beard: jaw, chin and upper lip, with a clean lower edge
          const jaw = ss(-0.5, -1.12, v - Math.max(0, u - 1.25) * 0.5) * ss(0.35, 0.95, u + (v < -1.22 ? 1 : 0) + (v < -0.62 && v > -0.95 && u < 0.95 ? 1 : 0)) * ss(-2.15, -1.9, v) * ss(-0.35, 0.1, (p[2] - headC[2]) / (skullZ - headC[2]));
          col = mix(col, hairC, clamp(jaw * (1 - lipA)) * c.beard * (h.color > 0x707070 ? 0.35 : 1) * (0.85 + 0.15 * wob(p[0] * 900, p[1] * 900, p[2] * 900)));
        }
        if (c.goatee) col = mix(col, hairC, clamp(c.goatee * (1 - lipA) * fz * (0.75 * G(u * 0.8, (v + 1.62) * 1.5, 0.42) + 0.5 * G(u * 1.6, (v + 1.33) * 2, 0.16) + 0.5 * G(u - 0.55, (v + 0.78) * 2.2, 0.36) + 0.34 * G(u - 1.02, v + 1.15, 0.26)) * (0.85 + 0.3 * wob(p[0] * 900, p[1] * 900, p[2] * 900))));
        if (h.fade) { const top = hairField(p) / fh, low = hairField(p, h.fade) / fh; if (low > -0.02) col = mix(col, hairC, clamp(0.97 * (1 - (1 - clamp(low / Math.max(0.001, low - Math.min(0, top)))) ** 2.6)) * (0.86 + 0.28 * wob(p[0] * 700, p[1] * 700, p[2] * 700))); } // clipped short and shorter, down to nothing
        if (h.style !== 'none') col = mix(col, hairC, (h.color > 0x707070 ? 0.2 : 0.62) * ss(-0.11, 0.02, hairField(p) / fh) * (p[1] > eyeL[1] - fh * 1.3 ? 1 : 0)); // soft hairline
      }
      if (set === paint) { const k = painted(i); col = col.map((v, q) => lerp(v / ground[q], 1, k)); }
      bmap.set(i, vert(p, n, col, weights[i], set === paint ? [(p[0] / ex - FU[0]) / (FU[1] - FU[0]), (FV[1] - (p[1] - eyeL[1]) / fh) / (FV[1] - FV[0])] : [0, 0]));
    }
    return bmap.get(i);
  })); }

  // Eyes: spheres with a crisp iris, kept glossy so they catch the sky.
  if ((!c.only || c.only === 'bare') && !c.blank) { use('eye', { name: 'eye', rough: 0.12 });
  const eyeIds = groups['helper-l-eye'].flat(), er = Math.max(...eyeIds.map((i) => len(sub(P[i], eyeL)))) * 0.985;
  for (const e of [eyeL, eyeR]) {
    const iris = c.iris ?? 0x43240f, rings = [[0, 0x030303], [0.19, 0x030303], [0.21, iris, 1.7], [0.38, iris, 1.1], [0.47, iris, 0.35], [0.52, c.white ?? 0xd8d0c4], [0.8, c.white ?? 0xcfc4b6], [1.15, 0xb79a88], [1.7, 0x8a6a5c]];
    let prev = null;
    for (const [a, col, k = 1] of rings) {
      const ring = []; for (let s = 0; s < 18; s++) { const th = (s / 18) * Math.PI * 2, n = [Math.sin(a) * Math.cos(th), Math.sin(a) * Math.sin(th), Math.cos(a)], lid = a < 0.5 ? 1 : lerp(1, 0.55, ss(0.1, 0.7, n[1])); ring.push(vert(add(e, n, er), n, srgb(col).map((v) => v * k * lid * (a > 0.2 && a < 0.4 && s % 2 ? 0.8 : 1)), headW)); }
      if (prev) for (let s = 0; s < 18; s++) { const q = (s + 1) % 18; quad(prev[s], ring[s], ring[q], prev[q]); }
      prev = ring;
    }
  } }

  // ---------------------------------------------------------------- hair, brows, moustache, lashes
  const nearestHead = (p, front) => { let b = headIds[0], d = 1e9; for (const i of headIds) { const q = P[i]; if (!front && isEar(q)) continue; if (front && q[2] < headC[2]) continue; const e = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + ((q[2] - p[2]) ** 2) * (front ? 0.05 : 1); if (e < d) { d = e; b = i; } } return b; };
  const onFace = (x, y) => { // smooth height of the face surface at (x, y): inverse-distance over the closest vertices
    let z = 0, s = 0, n = [0, 0, 0]; for (const i of headIds) { const q = P[i]; if (q[2] < headC[2] + 0.01 * U) continue; const e = (q[0] - x) ** 2 + (q[1] - y) ** 2, w = 1 / (e * e + 1e-13); if (e < 4e-4) { z += q[2] * w; s += w; n = add(n, BN.get(i), w); } }
    return [[x, y, s ? z / s : eyeL[2]], norm(n)];
  };
  const strip = (pts, lift, tone) => { lift *= c.proud ?? 1; // a tapered ribbon lying on the face; pts = [x, y, halfWidth]
    let prev = null; pts.forEach(([x, y, w], k) => { const nx = pts[Math.min(k + 1, pts.length - 1)], pv = pts[Math.max(k - 1, 0)], dx = nx[0] - pv[0], dy = nx[1] - pv[1], l = Math.hypot(dx, dy) || 1, v = [1, 0, -1].map((q) => { const [a, n] = onFace(x - (dy / l) * w * q, y + (dx / l) * w * q); return vert(add(a, n, lift * (q ? 0.35 : 0.8)), n, hairC.map((z) => z * tone * (q ? 0.9 : 1.15)), headW, [0.25 + q * 0.24, 0.02 + (k / (pts.length - 1)) * 0.96]); }); if (prev) { quad(prev[0], v[0], v[1], prev[1]); quad(prev[1], v[1], v[2], prev[2]); } prev = v; });
  };
  use('fuzz', { name: 'hair', rough: 0.5, tex: { strands: true } });
  if (c.brows !== 0) for (const s of [1, -1]) strip([...Array(10)].map((_, k) => { const u = k / 9; return [s * ex * lerp(0.42, 1.72, u), eyeL[1] + fh * ((c.browUp ?? 0.36) + (c.browArch ?? 0.12) * Math.sin(Math.pow(u, 1.35) * 2.75) - 0.03 * u), fh * 0.052 * (c.brows ?? 1) * Math.pow(Math.sin(Math.PI * clamp(0.1 + u * 0.88)), 0.7)]; }), 0.0034 * U, 1);
  const cards = c.face?.file && !c.age?.child && (c.moustache || c.goatee || c.beard >= 1); // whiskers that stand off the face, over the painted ones
  if (c.moustache && !cards) for (const s of [1, -1]) strip([...Array(9)].map((_, k) => { const u = k / 8; return [s * ex * lerp(0.02, c.moustache.span ?? 1.0, u), mouth[1] + fh * (0.235 - 0.16 * u * u + (c.moustache.curl ?? 0) * Math.max(0, u - 0.62) * 1.6), fh * 0.085 * (c.moustache.w ?? 1) * Math.pow(Math.sin(Math.PI * clamp(0.28 + u * 0.7)), 0.8)]; }), 0.0045 * U, 1);
  if (c.shades) { const er = Math.max(...groups['helper-l-eye'].flat().map((i) => len(sub(P[i], eyeL)))) * 0.94; // sunglasses: two dark lenses bent round the face, a frame, a bridge and arms back to the ears
    const zf = Math.max(onFace(0, eyeL[1] - fh * 0.08)[0][2] - 0.012 * U, eyeL[2] + er + 0.0125 * U), y0 = eyeL[1] - fh * 0.03, bend = (x) => zf - 0.012 * U * (x / ex) ** 2 * 0.36, side = Math.max(...headIds.filter((i) => Math.abs(P[i][1] - y0) < 0.014 * U && Math.abs(P[i][2] - headC[2]) < 0.05 * U && !isEar(P[i])).map((i) => Math.abs(P[i][0]))) + 0.004 * U, gold = srgb(c.shades === true ? 0xb98a3a : c.shades), black = srgb(0x060607);
    const tube = (pts, r, col) => { let was = null; pts.forEach((q, k) => { const d = norm(sub(pts[Math.min(pts.length - 1, k + 1)], pts[Math.max(0, k - 1)])), e = norm(cross(d, Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])), f = cross(e, d), ring = [0, 1, 2, 3, 4, 5].map((i) => { const t = (i / 6) * Math.PI * 2, n = add(e.map((v) => v * Math.cos(t)), f, Math.sin(t)); return vert(add(q, n, r), n, col, headW); }); if (was) for (let i = 0; i < 6; i++) quad(was[i], was[(i + 1) % 6], ring[(i + 1) % 6], ring[i]); was = ring; }); };
    const edge = (s, t) => { const C = Math.cos(t), S = Math.sin(t), pw = (v, k) => Math.sign(v) * Math.abs(v) ** k, x = s * ex * (1.04 + pw(C, 0.62) * 0.76), y = y0 + fh * (pw(S, 0.7) * (S > 0 ? 0.3 : 0.38) + (S < 0 ? -0.02 : 0.02) * C); return [x, y, bend(x)]; }; use('lens', { name: 'metal', rough: 0.08, metal: 0.2 });
    for (const s of [1, -1]) { const N = 28, mid = [s * ex * 1.03, y0 - fh * 0.03, bend(ex * 1.03) + 0.002 * U], rim = [...Array(N)].map((_, i) => edge(s, (i / N) * Math.PI * 2)); for (const face of [1, -1]) { const n = [0, 0, face], c0 = vert(mid, n, black, headW), v = rim.map((q) => vert(q, norm([s * 0.25 * face, 0.1, face]), black, headW)); for (let i = 0; i < N; i++) { const a = v[i], b = v[(i + 1) % N]; out.idx.push(...((s > 0) === (face > 0) ? [c0, a, b] : [c0, b, a])); } } }
    use('frame', { name: 'metal', rough: 0.25, metal: 0.9 }); for (const s of [1, -1]) { tube([...Array(29)].map((_, i) => edge(s, (i / 28) * Math.PI * 2)), 0.0019 * U, gold); const o = edge(s, 0.28); tube([o, [s * side, y0 + fh * 0.16, o[2] - 0.022 * U], [s * side, y0 + fh * 0.12, headC[2] + 0.004 * U], [s * (side - 0.001 * U), y0 - fh * 0.08, headC[2] - 0.012 * U]], 0.0017 * U, gold); } tube([-1, -0.5, 0, 0.5, 1].map((k) => [k * ex * 0.36, y0 + fh * (0.13 + 0.05 * (1 - k * k)), zf + 0.003 * U]), 0.0018 * U, gold);
    use('hair', { name: 'hair', rough: 0.5 });
  }
  if (cards) { const bd = rngOf(77 + name.length), was = hairC.slice(), end = srgb(h.tip ?? h.color); hairC.forEach((v, q) => { hairC[q] = lerp(v, end[q], 0.45); }); const top = (u) => { const X = [0, 0.5, 0.9, 1.35, 1.8, 2.1], Y = [-1.26, -1.3, -1.06, -0.98, -0.72, -0.3]; let i = 0; while (i < 4 && X[i + 1] < u) i++; return lerp(Y[i], Y[i + 1], clamp((u - X[i]) / (X[i + 1] - X[i]))); }, hang = (u, v, L, lean) => strip([0, 0.4, 0.75, 1].map((q) => [ex * (u + lean * q), eyeL[1] + fh * (v - L * q), ex * 0.024 * (1 - q * 0.5)]), (0.0012 + 0.0022 * bd()) * U, 0.75 + bd() * 0.5);
    if (c.moustache || c.beard >= 1) for (let k = 0; k < 150; k++) { const u = (bd() * 2 - 1) * 0.68; hang(u, -0.77 - 0.1 * u * u, 0.1 + bd() * 0.05 + (c.moustache ? 0.03 : 0), u * 0.3); }
    for (let k = 0; k < 900; k++) { const u = (bd() + bd() - 1) * (c.beard >= 1 ? 1.05 : 0.7), v = lerp(top(Math.abs(u)) - 0.12, -1.76, bd() ** 0.7); hang(u, v, 0.07 + bd() * 0.05 * (c.proud ?? 1), -u * 0.05 + (bd() - 0.5) * 0.05); } hairC.forEach((_, q) => { hairC[q] = was[q]; }); }
  if (c.goatee && !cards) for (let r = 0; r < 3; r++) for (let k = -5; k <= 5; k++) { const x = k * 0.082 * ex * (1 - r * 0.12), y0 = mouth[1] - fh * (0.44 + r * 0.13 + 0.05 * Math.cos(k)), l = fh * (0.17 + 0.04 * Math.sin(k * 7 + r)) * (1 - Math.abs(k) * 0.05); if (r === 0 && Math.abs(k) > 1 && Math.abs(k) < 4) continue; strip([0, 0.35, 0.7, 1].map((u) => [x * (1 - u * 0.14) + Math.sin(k * 3 + r) * fh * 0.012 * u, y0 - l * u, fh * 0.021 * (1 - u * 0.75)]), 0.0022 * U, 0.8); }
  for (const g of ['helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2']) {
    const upper = g.endsWith('2'); if ((!upper && !(c.kajal ?? 0)) || !c.gender?.female) continue; /* a man's lashes are painted */
    use('hair', { name: 'hair', rough: 0.5 }); const LN = normals(P, groups[g]), m = new Map(), root = Math.min(...groups[g].flat().map((i) => P[i][2])); for (const f of groups[g]) quad(...f.map((i) => { if (!m.has(i)) m.set(i, vert([P[i][0], P[i][1], lerp(root, P[i][2], 0.75)], LN.get(i), [0.01, 0.008, 0.008], headW)); return m.get(i); }));
  }
  const rnd = rngOf(name.length * 977 + name.charCodeAt(name.length - 1) * 31), blob = (o, ax, rx, ry, rz, col, w, seg = 12) => {
    const x = norm(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), z = cross(x, ax), rows = [];
    for (let a = 0; a <= 8; a++) { const row = [], th = (a / 8) * Math.PI; for (let b = 0; b <= seg; b++) { const ph = (b / seg) * Math.PI * 2, l = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], q = add(add(x.map((v) => v * l[0] * rx), ax, l[1] * ry), z, l[2] * rz), n = norm(add(add(x.map((v) => v * l[0] / rx), ax, l[1] / ry), z, l[2] / rz)), groove = 0.72 + 0.28 * Math.abs(Math.sin(ph * 5 + l[1] * 3)); row.push(vert(add(o, q), n, col.map((v) => v * groove), w)); } rows.push(row); }
    for (let a = 0; a < 8; a++) for (let b = 0; b < seg; b++) quad(rows[a][b], rows[a][b + 1], rows[a + 1][b + 1], rows[a + 1][b]);
  };
  if (c.kit) kit(c, { P, J, H, U, t, use, vert, quad, eyeL, ex, fh, crownY, skullZ, headC, headIds, region, weights, clip, BN });
  if (c.funnel || c.guise) extras(c, { P, J, U, H, t, use, vert, quad, eyeL, ex, fh, mouth, crownY, skullZ, headC, headIds, onFace });
  if (h.style !== 'none') {
    if (h.style === 'curls' || h.style === 'layers') use('curls', { name: 'hair', rough: 0.5, tex: { strands: true } });
    const scalpIds = new Set(), m = new Map(), tip = srgb(h.tip ?? h.color);
    for (const f of groups.body) {
      if (!f.every((i) => region(i) === 'head')) continue;
      const poly = clip(f.map((i) => ({ id: String(i), p: P[i], n: BN.get(i), w: headW, r: 'head' })), hairField, 'h');
      if (!poly) continue;
      const ids = poly.map((q) => { if (!m.has(q.id)) { const d = clamp(hairField(q.p) / (0.03 * U)); m.set(q.id, vert(add(q.p, q.n, 0.0012 * U + h.thick * Math.sqrt(d)), q.n, mix(hairC, tip, 0.12).map((v) => v * 0.72), headW, [0.25, 0.1])); if (!q.cut && !isEar(q.p)) scalpIds.add(+q.id); } return m.get(q.id); });
      for (let k = 1; k < ids.length - 1; k++) out.idx.push(ids[0], ids[k], ids[k + 1]);
    }
    if (h.tufts) use('curls', { name: 'hair', rough: 0.5, tex: { strands: true } });
    const ids = [...scalpIds], whorl = add(headC, [0.012 * U, crownY - headC[1], -0.045 * U]);
    for (let q = 0; q < (h.length < 0.02 ? 0 : h.tufts ?? 0); q++) {
      const i = ids[Math.floor(rnd() * ids.length)], L = h.length * (0.7 + rnd() * 0.6) * (h.vary ? h.vary(sub(P[i], headC), U) : 1), W = h.width * 1.7 * (0.7 + rnd() * 0.6), tone = 0.82 + rnd() * 0.3, layer = rnd(), half = rnd() < 0.5 ? 0.25 : 0.75;
      let over = 0, p = add(P[i], BN.get(i), h.thick), prev = null, n = BN.get(i), d = norm(h.flow(sub(P[i], headC), sub(P[i], whorl), rnd, U));
      for (let s = 0; s <= 6; s++) {
        const u = s / 6; if (hairField(p) < -(h.trim ?? 0.004) * U && ++over > 1) break; d = norm(sub(d, n.map((v) => v * dot(d, n))));                   // comb it flat
        const side = norm(cross(n, d)), w = (over ? 0.25 : 1) * W * Math.pow(1 - u, 0.45) * (0.55 + 0.45 * Math.min(1, u * 4)) + 0.0003, C = mix(hairC, tip, u * (h.tip ? 0.8 : 0)).map((v) => v * tone * (0.8 + 0.3 * u));
        const v = [vert(add(p, side, w), norm(add(n, side, 0.6)), C.map((z) => z * 0.86), headW, [half + 0.24, 0.02 + u * 0.96]), vert(add(p, n, w * 0.3), n, C, headW, [half, 0.02 + u * 0.96]), vert(add(p, side, -w), norm(add(n, side, -0.6)), C.map((z) => z * 0.86), headW, [half - 0.24, 0.02 + u * 0.96])];
        if (prev) { quad(prev[0], v[0], v[1], prev[1]); quad(prev[1], v[1], v[2], prev[2]); }
        prev = v; p = add(p, d, L / 6); d = norm(add(d, [0, -1, 0], h.gravity ?? 0.1));
        // Ride a set height above whatever is underneath: scalp, forehead or ear.
        const k = nearestHead(p), kn = BN.get(k), up = dot(sub(p, P[k]), kn), want = (0.0025 + h.lift * (0.35 + layer * 0.65) * Math.sin(Math.PI * (0.18 + u * 0.72))) * U + h.thick * clamp(hairField(p) / (0.02 * U));
        p = add(p, kn, (want - up) * 0.8); n = norm(add(n, kn, 0.9));
      }
    }
    if (h.style === 'curls') { use('curls', { name: 'hair', rough: 0.5, tex: { strands: true } }); // loose ringlets: each lock is a small coil that leaves the scalp, stands off it and rolls over under its own weight
      const n0 = h.coils, S = 12, picked = [], tri = [], sum = []; let area = 0; for (const f of groups.body) if (f.every((i) => scalpIds.has(i))) for (const T of [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]) if (T[2] !== undefined) { area += len(cross(sub(P[T[1]], P[T[0]]), sub(P[T[2]], P[T[0]]))); tri.push(T); sum.push(area); }
      const spot = () => { const r = rnd() * area, T = tri[sum.findIndex((v) => v >= r)]; let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const at = (F) => add(add(F(T[0]).map((v) => v * (1 - a - b)), F(T[1]), a), F(T[2]), b); return { p: at((i) => P[i]), n: norm(at((i) => BN.get(i))) }; };
      for (let q = 0; q < n0; q++) { let best, far = -1; for (let z = 0; z < 7; z++) { const s = spot(); let d = 1e9; for (const j of picked.slice(-170)) d = Math.min(d, (s.p[0] - j.p[0]) ** 2 + (s.p[1] - j.p[1]) ** 2 + (s.p[2] - j.p[2]) ** 2); if (d > far) { far = d; best = s; } } picked.push(best); }
      picked.forEach((at, q) => {
        const o = sub(at.p, headC), up = clamp(o[1] / (0.1 * U)), front = clamp(o[2] / (0.09 * U)) * clamp(1 - Math.abs(o[1] - 0.05 * U) / (0.07 * U)), layer = q / n0, N0 = norm(add(at.n, norm(o), 0.9)), vol = h.volume * U * (0.4 + 0.6 * layer) * (0.62 + 0.38 * up + 0.12 * front) * (h.shape ? h.shape(o, U) : 1);
        const roll = (rnd() - 0.5) * 2.4, fall = norm([o[0] * 5 + roll, -0.45 - 0.5 * (1 - up) - front * 0.8, o[2] * 5 + (rnd() - 0.5) * 2.4 + front * 0.6]), ax = norm(sub(fall, N0.map((v) => v * dot(fall, N0)))), e2 = cross(ax, N0), R = h.coil * U * (0.72 + rnd() * 0.56), turns = h.turns * (0.75 + rnd() * 0.5) * (rnd() < 0.5 ? 1 : -1), th0 = rnd() * 6.28, L = h.length * U * (0.7 + rnd() * 0.6), W = h.width * U * (0.75 + rnd() * 0.5), tone = 0.66 + rnd() * 0.5, path = [];
        for (let s = 0; s <= S; s++) { const u = s / S, th = th0 + turns * u * Math.PI * 2, r = R * Math.min(1, u * 5) * (1 - 0.35 * u), lift = vol * Math.pow(Math.min(1, u * 2.4), 0.7) - u * u * L * 0.22, c = add(add(at.p, N0, lift), ax, (u - 0.12) * L * 0.62); let p = add(add(c, N0, Math.cos(th) * r), e2, Math.sin(th) * r); const k = nearestHead(p), kn = BN.get(k), d = dot(sub(p, P[k]), kn); if (d < 0.004 * U) p = add(p, kn, 0.004 * U - d); path.push({ p, n: norm(add(N0.map((v) => v * Math.cos(th)), e2, Math.sin(th))), depth: clamp((dot(sub(p, at.p), N0) - 0.008 * U) / (h.volume * U)) }); }
        const flip = rnd() < 0.5; let prev = null; path.forEach(({ p, n, depth }, s) => { const u = s / S, d = norm(sub(path[Math.min(S, s + 1)].p, path[Math.max(0, s - 1)].p)), a = norm(cross(d, n)), b = cross(a, d), w = W * (0.62 + 0.38 * Math.min(1, u * 4)) * (1 - 0.45 * u * u), C = mix(hairC, tip, 0.1 + 0.9 * Math.max(0, n[1] * 0.5 + 0.35) * depth).map((v) => v * tone * (0.2 + 2.1 * depth * depth)), out3 = norm(add(b, norm(sub(p, headC)), 0.9)), v = [[1, 0], [0, 0.34], [-1, 0]].map(([x, y]) => vert(add(add(p, a, x * w), b, y * w), norm(add(out3, a, x * 0.75)), C, headW, [flip ? 0.25 + x * 0.24 : 0.75 - x * 0.24, u * 0.985 + 0.005])); if (prev) for (let k = 0; k < 2; k++) quad(prev[k], prev[k + 1], v[k + 1], v[k]); prev = v; });
      });
    }
    if (h.style === 'layers') { use('curls', { name: 'hair', rough: 0.5, tex: { strands: true } }); // a haircut laid out lock by lock: parted in the middle, a curtain on each side of the brow, layers over the ears, ends turned out at the neck
      const HP = headIds.map((i) => P[i]).filter((q) => q[1] > eyeL[1] - fh * 0.2 && !isEar(q)), zf = Math.max(...HP.filter((q) => q[1] > eyeL[1] + fh * 0.55).map((q) => q[2])), zb = Math.min(...HP.map((q) => q[2])), ax = Math.max(...HP.filter((q) => q[1] > eyeL[1] + fh * 0.3).map((q) => Math.abs(q[0]))), cy = eyeL[1] + fh * 0.62, cz = (zf + zb) / 2, az = (zf - zb) / 2, ay = crownY - cy, neckY = eyeL[1] - fh * 2.05;
      /** A place on the shape of the head and neck: phi round it (0 in front), t down it (0 on top, 1 at the widest, 2 at the bottom of the neck), out: how far off it. */
      const back = headIds && [...groups.body.flat()].filter((i, k, A) => { const q = P[i]; return q[1] < neckY + fh * 0.6 && q[1] > neckY - fh * 4.4 && Math.abs(q[0]) < ax * 2.3; }).filter((v, i, a) => i % 3 === 0);
      const at = (phi, t, out) => { if (t > 2) { const q = at(phi, 2, out), d = (t - 2) * fh * 2.6; q.p[1] -= d; q.p[2] -= 0.02 * U * Math.min(1, t - 2); let best = -1, m = 1e9; for (const i of back) { const v = P[i], l = (v[0] - q.p[0]) ** 2 + (v[1] - q.p[1]) ** 2 + (v[2] - q.p[2]) ** 2; if (l < m) { m = l; best = i; } } if (best >= 0) { const bn = BN.get(best) ?? q.n, g = dot(sub(q.p, P[best]), bn), want = 0.026 * U + out * 0.7; if (g < want) q.p = add(q.p, bn, want - g); } return q; } const sp = Math.sin(phi), cp = Math.cos(phi); let x, y, z, n; if (t <= 1) { const a = t * Math.PI / 2, S = Math.sin(a), C = Math.cos(a); n = norm([S * sp / ax, C / ay, S * cp / az]); x = ax * S * sp; y = cy + ay * C; z = cz + az * S * cp; } else { const k = ss(1.12, 1.95, t), r = lerp(1, cp > 0 ? 0.8 : 0.66, k); n = norm([sp / ax, -0.25 * k * (1 - k) * 4 / ax * 0.1, cp / az]); x = ax * r * sp; y = lerp(cy, neckY, t - 1); z = cz + az * r * cp * (cp < 0 ? lerp(1, 0.92, k) : 1); } return { p: add([x, y, z], n, out), n }; };
      const D = Math.PI / 180, G = []; // each lock: from phi, t to phi, t; how high it stands; how much its end turns out; how thick it is; how long the wave
      const lock = (sd, a0, t0, a1, t1, rise, flick, wide, more = {}) => G.push({ sd, a0: a0 * D, t0, a1: a1 * D, t1, rise: rise * (h.body ?? 1), flick: flick * (h.body ?? 1), wide, wave: 1, ...more });
      if (h.cut === 'long' || h.cut === 'bob') { const J = (k) => (rnd() - 0.5) * k, L = h.cut === 'long' ? h.drop ?? 3.0 : 1.72, fl = h.cut === 'long' ? 0.018 : -0.004; for (const sd of [1, -1]) { // parted in the middle and left to fall: over the shoulders, or cut level with the jaw
        for (const [a0, t0, a1, rise] of [[8, 0.50, 70, 0.026], [13, 0.44, 76, 0.030], [19, 0.38, 82, 0.031], [26, 0.33, 88, 0.030]]) lock(sd, (a0 + J(3)) * (L < 2.4 ? 0.45 : 1), t0, a1 + J(5), L - 0.12 + J(0.12), rise, fl, 0.016, { bang: true, wave: h.wavy ?? 0.8, late: L < 2.4 ? 1.75 : 1 }); // a short cut falls nearer the middle of the brow
        for (const [n, t0, rise, lo, hi, a0, a1] of [[10, 0.12, 0.026, 40, 172, 78, 176], [11, 0.36, 0.021, 52, 174, 84, 177], [12, 0.62, 0.015, 68, 175, 88, 177], [12, 0.9, 0.010, 86, 176, 94, 177]]) for (let k = 0; k < n; k++) { const u = (k + J(0.5)) / (n - 1); lock(sd, lerp(lo, hi, u) + J(5), t0 + J(0.05), lerp(a0, a1, clamp(u)) + J(5), L + J(0.14), rise + J(0.006), fl + J(0.01), 0.02, { wave: h.wavy ?? 0.8 }); } } }
      else if (h.cut === 'crop') { const J = (k) => (rnd() - 0.5) * k; for (const sd of [1, -1]) { // wavy on top and forward, loosely parted, curls down to the brow; nothing long below the widest part of the head
        for (const [a0, t0, a1, t1, rise, fl, w] of [[5, 0.62, 13, 1.12, 0.028, 0.010, 0.0075], [8, 0.60, 20, 1.20, 0.032, 0.013, 0.009], [12, 0.57, 28, 1.17, 0.036, 0.016, 0.010], [17, 0.54, 36, 1.21, 0.038, 0.018, 0.011], [23, 0.50, 46, 1.14, 0.038, 0.022, 0.012], [30, 0.46, 56, 1.10, 0.036, 0.024, 0.013], [6, 0.46, 20, 0.98, 0.040, 0.018, 0.012], [12, 0.40, 36, 0.97, 0.042, 0.022, 0.013], [20, 0.36, 50, 0.95, 0.042, 0.022, 0.013]]) lock(sd, a0 + J(4), t0, a1 + J(6), t1 + J(0.07), rise, fl, w, { bang: true, wave: 1.25 });
        for (const [n, t0, t1, rise, fl, lo, hi] of [[13, 0.06, 0.62, 0.030, 0.020, 8, 176], [10, 0.28, 0.80, 0.040, 0.026, 30, 174], [11, 0.42, 0.94, 0.034, 0.027, 48, 175], [12, 0.58, 1.05, 0.026, 0.026, 58, 176], [12, 0.74, 1.14, 0.018, 0.020, 64, 177]]) for (let k = 0; k < n; k++) { const u = (k + 0.5 + J(0.7)) / n, a = lerp(lo, hi, u), turn = J(46); lock(sd, a + J(8), t0 + J(0.08), a + turn, t1 + J(0.12) + 0.3 * ss(95, 150, a) * t0, rise + J(0.012), fl + J(0.014), 0.0135 + J(0.004), { wave: 2.4 }); } } }
      else if (h.cut === 'sweep') { const J = (k) => (rnd() - 0.5) * k, P0 = -30; // parted on one side, long on top and pushed over and back, short round the ears
        for (let k = 0; k < 15; k++) { const u = k / 14; lock(1, P0 - 14 + u * 92 + J(4), 0.7 - 0.1 * u * u + J(0.02), P0 + 10 + u * 104 + J(8), 0.42 + 0.3 * u + J(0.06), 0.012 + J(0.004), 0.004, 0.0125, { wave: 0.7 }); }
        for (let r = 0; r < 9; r++) { const v = r / 8, n = 9 - Math.round(v * 3); for (let k = 0; k < n; k++) { const u = k / (n - 1), a0 = P0 + 4 + u * 62; lock(1, a0 + J(7), lerp(0.64, 0.14, v) - 0.06 * u + J(0.04), a0 + lerp(52, 78, v) + J(16), lerp(0.62, 0.78, v) + 0.24 * u + J(0.1), lerp(0.040, 0.020, v) * (1 - 0.35 * u) + J(0.008), 0.007 + J(0.012), 0.0125 + J(0.004), { wave: 0.85, bang: r < 2, late: 1.3 }); } }
        for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const u = k / 5; lock(1, P0 - 2 - 26 * u + J(6), lerp(0.62, 0.2, r / 3) + J(0.05), P0 - 30 - 46 * u + J(9), 0.9 + 0.1 * u + J(0.07), 0.012 + J(0.005), 0.006, 0.012, { wave: 0.6 }); }
        for (const [n, t0, t1, rise] of [[13, 0.1, 0.62, 0.020], [15, 0.34, 0.84, 0.017], [17, 0.58, 1.04, 0.012], [18, 0.8, 1.2, 0.008]]) for (let k = 0; k < n; k++) { const u = (k + 0.5 + J(0.6)) / n, a = lerp(58, 304, u); lock(1, a + J(9), t0 + J(0.07), a + J(22), t1 + J(0.09) + 0.16 * Math.max(0, -Math.cos(a * D)), rise + J(0.004), 0.006 + J(0.008), 0.0125, { wave: 0.9 }); } }
      else       for (const sd of [1, -1]) { const J = (k) => (rnd() - 0.5) * k;
        // the curtain: up from the parting, over, and down beside the eye
        for (const [a0, t0, a1, t1, rise, fl, w] of [[7, 0.60, 37, 1.32, 0.034, 0.024, 0.011], [11, 0.58, 43, 1.44, 0.040, 0.030, 0.015], [16, 0.55, 50, 1.50, 0.043, 0.036, 0.017], [22, 0.48, 58, 1.42, 0.043, 0.038, 0.017], [29, 0.40, 67, 1.52, 0.040, 0.038, 0.017], [5, 0.60, 30, 1.20, 0.028, 0.014, 0.005], [9, 0.57, 34, 1.38, 0.030, 0.022, 0.005]]) lock(sd, a0 + J(3), t0, a1 + J(4), t1 + J(0.05), rise, fl, w, { bang: true });
        // from the parting over the side of the head
        for (let k = 0; k < 9; k++) { const u = k / 8; lock(sd, 38 + u * 118 + J(6), 0.10 + 0.05 * u + J(0.03), 76 + u * 92 + J(6), 1.36 + 0.2 * Math.sin(u * 3) + J(0.1), 0.034 + J(0.006), 0.034 + J(0.012), 0.020); }
        for (let k = 0; k < 9; k++) { const u = k / 8; lock(sd, 46 + u * 122 + J(6), 0.34 + J(0.05), 74 + u * 98 + J(7), 1.56 + 0.12 * u + J(0.1), 0.026 + J(0.005), 0.038 + J(0.012), 0.019); }
        for (let k = 0; k < 9; k++) { const u = k / 8; lock(sd, 66 + u * 108 + J(5), 0.66 + J(0.05), 80 + u * 96 + J(6), 1.72 + 0.16 * u + J(0.08), 0.017 + J(0.004), 0.034 + J(0.012), 0.018); }
        for (let k = 0; k < 7; k++) { const u = k / 6; lock(sd, 88 + u * 88 + J(5), 0.98 + J(0.05), 92 + u * 86 + J(5), 1.9 + 0.14 * u + J(0.06), 0.009, 0.03 + J(0.01), 0.016); } }
      const S = 13; G.sort((a, b) => a.rise - b.rise).forEach((g) => { const ph = rnd() * 6.28, amp = (0.10 + rnd() * 0.09) * g.wave, tone0 = 0.86 + rnd() * 0.36, N = Math.max(5, Math.round(g.wide * 500));
        for (let q = 0; q < N; q++) { const e = N > 1 ? (q / (N - 1)) * 2 - 1 : 0, deep = 1 - e * e, jit = (rnd() - 0.5) * 0.3, W = h.width * U * (0.8 + rnd() * 0.5), end = 1 - rnd() * 0.12, path = [];
          for (let st = 0; st <= S; st++) { const u = (st / S) * end, go = g.bang ? ss(0.0, 0.62 * (g.late ?? 1), u) : ss(-0.1, 0.8, u), fall = g.bang ? lerp(g.t0 - 0.1 * Math.sin(Math.PI * Math.min(1, u * 3.4)) * (u < 0.3 ? 1 : 0), g.t1, u ** 1.35) : lerp(g.t0, g.t1, u ** 0.92), spread = (g.wide * U * (e + jit)) * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.72))) * (1 - 0.72 * u ** 3), phi = lerp(g.a0, g.a1, go) + Math.sin(ph + u * 6.28 * 1.2) * amp * u * (h.cut === 'crop' ? 1.3 : 1), r0 = Math.max(0.28, Math.sin(Math.min(1, fall) * Math.PI / 2)) * ax, out = (0.004 + g.rise * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.95)) ** 0.8 * (0.72 + 0.28 * deep) + g.flick * ss(0.66, 1, u) ** 1.4 + 0.0065 * Math.sin(ph * 2 + u * 9.5) * Math.min(1, u * 3)) * U, a = at(phi + spread / r0, fall - (ss(0.8, 1, u) * g.flick * 2.4), out); a.p[0] *= g.sd; a.n[0] *= g.sd; path.push(a); }
          const flip = rnd() < 0.5, tone = tone0 * (0.62 + 0.5 * deep) * (0.85 + rnd() * 0.3); let prev = null; path.forEach(({ p: c0, n }, st) => { const u = st / S, dir = norm(sub(path[Math.min(S, st + 1)].p, path[Math.max(0, st - 1)].p)), a = norm(cross(dir, n)), b0 = norm(cross(a, dir)), b = dot(b0, n) < 0 ? b0.map((v) => -v) : b0, w = W * (0.5 + 0.5 * Math.min(1, u * 5)) * (1 - 0.8 * u ** 3), sheen = Math.exp(-(((u - 0.3) / 0.14) ** 2)) * 0.9 + Math.exp(-(((u - 0.74) / 0.1) ** 2)) * 0.5, C = mix(hairC, tip, clamp(0.16 + sheen * (0.35 + 0.65 * deep))).map((v) => v * tone * (0.5 + 0.8 * Math.min(1, u * 3) + 0.7 * sheen)), v = [[1, 0], [0, 0.3], [-1, 0]].map(([x, y]) => vert(add(add(c0, a, x * w), b, y * w), norm(add(b, a, x * 0.7)), C, headW, [flip ? 0.25 + x * 0.24 : 0.75 - x * 0.24, u * 0.985 + 0.005])); if (prev) for (let k = 0; k < 2; k++) quad(prev[k], prev[k + 1], v[k + 1], v[k]); prev = v; }); } });
    }
    const seat = eyeL[1] + fh * (h.style === 'braid' ? -0.22 : 0.1), far = h.style === 'braid' ? 2 : -2, nape = P[ids.reduce((b, i) => (P[i][2] + Math.abs(P[i][1] - seat) * far < P[b][2] + Math.abs(P[b][1] - seat) * far ? i : b))];
    if (h.style === 'bun') { blob(add([0, nape[1], nape[2]], [0, 0.004, -0.022].map((v) => v * U)), [0, 0.35, -0.94], 0.041 * U, 0.03 * U, 0.041 * U, hairC.map((v) => v * 1.5), headW, 20); if (h.flower) for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2; blob(add([0, nape[1], nape[2]], [Math.cos(a) * 0.041 * U, Math.sin(a) * 0.041 * U + 0.004, -0.012 * U]), [0, 0, -1], 0.0085 * U, 0.006 * U, 0.0085 * U, srgb(h.flower), headW, 6); } }
    if (h.style === 'braid') { // two strands crossing over and over, each lobe tucked under the next
      const nk = 17, gap = (h.braid * U) / (nk - 1); for (let k = 0; k < nk; k++) { const u = k / (nk - 1), s = lerp(0.03, 0.013, u) * U, y = nape[1] + 0.012 * U - u * h.braid * U, back = lerp(nape[2] - 0.004 * U, J.chest[2] - 0.125 * U, ss(0, 0.5, u)), w = new Map([[boneIndex.head, clamp(1 - u * 3.2)], [boneIndex.chest, clamp(u * 3.2)]]), S = k % 2 ? 1 : -1; for (const q of [S, -S]) blob([q * s * 0.42, y - (q === S ? 0 : gap * 0.5), back - (q === S ? s * 0.14 : 0)], norm([q * -0.75, -1, 0]), s * 0.68, Math.max(s * 1.05, gap * 0.95), s * 0.62, mix(hairC, tip, u * 0.6).map((v) => v * 1.1), w, 8); }
      blob([0, nape[1] - h.braid * U - 0.03 * U, J.chest[2] - 0.125 * U], [0, 1, 0], 0.013 * U, 0.032 * U, 0.013 * U, tip, new Map([[boneIndex.chest, 1]]), 8); use('tie', { name: 'cloth', rough: 0.9 }); blob([0, nape[1] - h.braid * U + 0.004 * U, J.chest[2] - 0.125 * U], [0, 1, 0], 0.016 * U, 0.008 * U, 0.016 * U, srgb(0xb3262e), new Map([[boneIndex.chest, 1]]), 10);
    }
  }
  if (c.turban) { // a Rajasthani pagri: overlapping rolled turns of dyed cloth
    use('turban', { name: 'cloth', rough: 0.9, tex: c.turban.fabric }); const TC = c.turban, cy = eyeL[1] + fh * 1.0, rx = Math.max(...headIds.filter((i) => Math.abs(P[i][1] - cy) < 0.012 * U).map((i) => Math.abs(P[i][0]))), zs = headIds.filter((i) => Math.abs(P[i][1] - cy) < 0.012 * U).map((i) => P[i][2]), zc = (Math.max(...zs) + Math.min(...zs)) / 2, rz = (Math.max(...zs) - Math.min(...zs)) / 2;
    for (let k = 0; k < 7; k++) {
      const tilt = [0.32, -0.3, 0.2, -0.36, 0.1, -0.15, 0.25][k], y = cy + [0.004, 0.012, 0.034, 0.044, 0.062, 0.074, 0.086][k] * U, sc = [1.06, 1.07, 1.04, 1.0, 0.86, 0.66, 0.4][k], tr = [0.021, 0.023, 0.025, 0.026, 0.027, 0.028, 0.03][k] * U, rows = [];
      for (let a = 0; a <= 36; a++) { const th = (a / 36) * Math.PI * 2, d = [Math.sin(th), 0, Math.cos(th)], o = [d[0] * rx * sc, y + Math.sin(th + k * 0.4) * tilt * 0.04 * U, zc + d[2] * rz * sc], row = []; for (let b = 0; b <= 10; b++) { const e = (b / 10) * Math.PI * 2 + Math.sin(th * 5 + k) * 0.25, rr = tr * (1 + 0.1 * Math.sin(e * 5 + th * 3)), n = [d[0] * Math.cos(e), Math.sin(e), d[2] * Math.cos(e)]; row.push(vert(add(o, n, rr), n, [1, 1, 1].map((v) => v * (0.75 + 0.25 * Math.sin(e * 5 + th * 3))), headW, [th * 0.6, e * 0.16 + k * 0.3])); } rows.push(row); }
      for (let a = 0; a < 36; a++) for (let b = 0; b < 10; b++) quad(rows[a][b], rows[a + 1][b], rows[a + 1][b + 1], rows[a][b + 1]);
    }
    use('turbanTop', { name: 'cloth', rough: 0.9, tex: TC.fabric }); blob([0, cy + 0.05 * U, zc], [0, 1, 0], rx * 0.95, 0.05 * U, rz * 0.95, [0.9, 0.9, 0.9], headW, 20);
  }
  // Brass and gold.
  use('metal', { name: 'metal', rough: 0.28, metal: 1 });
  const torus = (o, u, v, R, tr, col, w, nseg = 26) => { const ax = norm(cross(u, v)), rows = []; for (let i = 0; i < nseg; i++) { const a = (i / nseg) * Math.PI * 2, dr = add(u.map((x) => x * Math.cos(a)), v, Math.sin(a)), row = []; for (let q = 0; q < 7; q++) { const e = (q / 7) * Math.PI * 2, n = add(dr.map((x) => x * Math.cos(e)), ax, Math.sin(e)); row.push(vert(add(add(o, dr, R), n, tr), n, srgb(col), w)); } rows.push(row); } rows.forEach((x, i) => { const n = rows[(i + 1) % nseg]; for (let q = 0; q < 7; q++) quad(x[q], n[q], n[(q + 1) % 7], x[(q + 1) % 7]); }); };
  if (c.chain) { // a fine chain round the neck, hanging over the shirt, with a small round pendant
    use('chain', { name: 'metal', rough: 0.25, metal: 1 }); const gold = srgb(c.chain.color), N = 44, wide = 0.052 * U, y0 = t.neck - 0.004 * t.H, w = new Map([[boneIndex.chest, 1]]), lie = (x, y) => { let z = -1; for (let i = 0; i < P.length; i++) { const q = P[i]; if (q && /chest|neck|spine/.test(region(i)) && Math.abs(q[0] - x) < 0.014 && Math.abs(q[1] - y) < 0.014) z = Math.max(z, q[2]); } return z; }; let last = null;
    for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, x = u * wide, y = y0 - c.chain.drop * t.H * (1 - Math.abs(u) ** 1.7); let z = lie(x, y); if (z < -0.5) z = last ?? 0; last = z; blob([x, y, z + c.chain.out], [0, 1, 0], 0.0026, 0.0026, 0.0026, gold, w, 6); if (i === N / 2) blob([x, y - 0.011, z + c.chain.out + 0.002], [0, 1, 0], 0.0095, 0.0095, 0.003, gold, w, 12); } use('metal', { name: 'metal', rough: 0.28, metal: 1 }); }
  for (const b of (c.rings ?? []).filter((q) => q.beads)) { use('beads', { name: 'eye', rough: 0.12 }); const A = J[b.bone], B = J[b.to], ax = norm(sub(B, A)), u = norm(cross(ax, [0, 0, 1])), v = cross(ax, u), w = new Map([[boneIndex[b.bone], 1]]); for (let k = 0; k < b.count; k++) for (let i = 0; i < b.beads; i++) { const a = ((i + k * 0.5) / b.beads) * Math.PI * 2; blob(add(add(add(add(A, sub(B, A), b.at - k * 0.034), u, Math.cos(a) * b.r), v, Math.sin(a) * b.r), ax, Math.sin(a * 2 + k) * 0.001), ax, b.t, b.t, b.t, srgb(b.color), w, 6); } use('metal', { name: 'metal', rough: 0.28, metal: 1 }); }
  if (c.stud) { const s = c.stud, lobe = headIds.filter((i) => Math.sign(P[i][0]) === s && Math.abs(P[i][1] - (eyeL[1] - fh * 0.62)) < 0.004 * U).reduce((b, i) => (Math.abs(P[i][0]) > Math.abs(P[b]?.[0] ?? 0) ? i : b), -1); if (lobe >= 0) blob(add(P[lobe], [s * 0.0012, -0.002 * U, 0.001]), [s, 0, 0], 0.0026 * U, 0.0018 * U, 0.0026 * U, srgb(0xf2f2ee), headW, 8); }
  if (c.buttons) { const front = groups['helper-tights'].flat().filter((i) => P[i][2] > t.mid(P[i][1]) && !/Arm|hand|fingers/.test(region(i))), BNt = normals(P, groups['helper-tights']); use('buttons', { name: 'leather', rough: 0.5 }); for (const y0 of c.buttons.at) { const y = t.waist + y0 * H, i = front.reduce((b, q) => (P[q][0] ** 2 + (P[q][1] - y) ** 2 < P[b][0] ** 2 + (P[b][1] - y) ** 2 ? q : b)); blob(add([0, P[i][1], P[i][2]], BNt.get(i), c.buttons.out * H), norm([0, BNt.get(i)[1], BNt.get(i)[2]]), 0.0046 * U, 0.0014 * U, 0.0046 * U, srgb(c.buttons.color), weights[i], 8); } use('metal', { name: 'metal', rough: 0.28, metal: 1 }); }
  for (const b of (c.rings ?? []).filter((q) => !q.beads)) for (let k = 0; k < (b.count ?? 1); k++) { const A = J[b.bone], B = J[b.to], ax = norm(sub(B, A)), u = norm(cross(ax, [0, 0, 1])), v = cross(ax, u); torus(add(A, sub(B, A), b.at - k * 0.03), u, v, b.r, b.t, b.colors ? b.colors[k % b.colors.length] : b.color, new Map([[boneIndex[b.bone], 1]])); }
  if (c.earrings) for (const s of [1, -1]) { const lobe = headIds.filter((i) => Math.sign(P[i][0]) === s && Math.abs(P[i][1] - (eyeL[1] - fh * 0.62)) < 0.004 * U).reduce((b, i) => (Math.abs(P[i][0]) > Math.abs(P[b]?.[0] ?? 0) ? i : b), -1); if (lobe >= 0) torus(add(P[lobe], [s * 0.001, -0.011 * U, 0]), [0, 0, 1], [0, 1, 0], c.earrings * U, 0.0014 * U, 0xe0ac45, headW, 16); }
  if (c.bindi) { use('bindi', { name: 'skin', rough: 0.6 }); const [a, n] = onFace(0, eyeL[1] + fh * 0.42), x = norm(cross([0, 1, 0], n)), y = cross(n, x), o = vert(add(a, n, 0.0014), n, srgb(c.bindi), headW), ring = [...Array(12)].map((_, k) => vert(add(add(add(a, n, 0.0011), x, Math.cos(k / 6 * Math.PI) * 0.0042 * U), y, Math.sin(k / 6 * Math.PI) * 0.0042 * U), n, srgb(c.bindi), headW)); ring.forEach((q, k) => out.idx.push(o, q, ring[(k + 1) % 12])); }

  // ---------------------------------------------------------------- skeleton
  // Bones are canonical: identity orientation means a T-pose facing +Z. The bind pose carries whatever rotation the
  // source mesh had, so the game can drive any character with the same angles.
  const doc = new Document(), buf = doc.createBuffer(), sk = doc.createSkin(name), nodes = {}, tip = { handL: J.fingersL, handR: J.fingersR, fingersL: J.fingerTipL, fingersR: J.fingerTipR };
  const child = Object.fromEntries(BONES.filter((b) => b[1] && b[3]).map((b) => [b[1], b[0]])), ibm = [], canon = {};
  for (const [n, parent, , dir] of BONES) {
    const end = tip[n] ?? (/upperArm|foreArm|thigh/.test(n) ? J[child[n]] : /shin/.test(n) ? J[n.replace('shin', 'foot')] : null);
    let R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; // columns
    if (dir && end) { // smallest rotation taking the canonical direction to the modelled one
      const a = dir, b = norm(sub(end, J[n])), v = cross(a, b), co = dot(a, b), f = 1 / (1 + co);
      R = [co + v[0] * v[0] * f, v[2] + v[0] * v[1] * f, -v[1] + v[0] * v[2] * f, -v[2] + v[0] * v[1] * f, co + v[1] * v[1] * f, v[0] + v[1] * v[2] * f, v[1] + v[0] * v[2] * f, -v[0] + v[1] * v[2] * f, co + v[2] * v[2] * f];
    }
    const p = J[n], c0 = R.slice(0, 3), c1 = R.slice(3, 6), c2 = R.slice(6, 9);
    ibm.push(c0[0], c1[0], c2[0], 0, c0[1], c1[1], c2[1], 0, c0[2], c1[2], c2[2], 0, -dot(c0, p), -dot(c1, p), -dot(c2, p), 1);
    const pdir = parent && BONES[boneIndex[parent]][3], local = !parent ? p : pdir ? pdir.map((v) => v * len(sub(p, J[parent]))) : sub(p, J[parent]);
    canon[n] = local;
    nodes[n] = doc.createNode(n).setTranslation(local); if (parent) nodes[parent].addChild(nodes[n]); sk.addJoint(nodes[n]);
  }
  const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  sk.setInverseBindMatrices(acc('MAT4', new Float32Array(ibm))).setSkeleton(nodes.hips);
  const mesh3 = doc.createMesh(name), clean = (v) => (Number.isFinite(v) ? v : 0);
  let tris = 0; const textures = new Map();
  // Parts that share a look are merged so a person costs only a few draw calls.
  const merged = new Map();
  for (const o of parts.values()) {
    if (!o.idx.length) continue;
    const key = JSON.stringify(o.mat), m = merged.get(key);
    if (!m) { merged.set(key, o); continue; }
    const base0 = m.pos.length / 3; for (const k2 of ['pos', 'nor', 'col', 'jnt', 'wgt', 'uv']) for (const v of o[k2]) m[k2].push(v); for (const i of o.idx) m.idx.push(i + base0);
  }
  for (const o of merged.values()) {
    const nv = o.pos.length / 3, col = new Uint16Array(nv * 4), wg = new Uint8Array(nv * 4); tris += o.idx.length / 3;
    for (let i = 0; i < nv; i++) { for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.round(clamp(clean(o.col[i * 3 + q])) * 65535); col[i * 4 + 3] = 65535; let s = 0; for (let q = 1; q < 4; q++) s += wg[i * 4 + q] = Math.round(o.wgt[i * 4 + q] * 255); wg[i * 4] = 255 - s; }
    const mat = doc.createMaterial(o.mat.name).setRoughnessFactor(o.mat.rough).setMetallicFactor(o.mat.metal ?? 0).setDoubleSided(/cloth|hair|leather/.test(o.mat.name));
    if (o.mat.tex) { const k2 = JSON.stringify(o.mat.tex); if (!textures.has(k2)) textures.set(k2, o.mat.tex.art ? doc.createTexture(o.mat.tex.art).setImage(artPNG(o.mat.tex)).setMimeType('image/png') : o.mat.tex.strands ? doc.createTexture('strands').setImage(strandsPNG()).setMimeType('image/png') : o.mat.tex.file ? doc.createTexture('face').setImage(fs.readFileSync(o.mat.tex.file)).setMimeType('image/jpeg') : doc.createTexture(o.mat.tex.kind).setImage(fabricPNG(o.mat.tex)).setMimeType('image/png')); mat.setBaseColorTexture(textures.get(k2)); const rel = o.mat.tex.file?.replace('/face-', '/relief-'); if (rel && rel !== o.mat.tex.file && fs.existsSync(rel)) { if (!textures.has(rel)) textures.set(rel, doc.createTexture('relief').setImage(fs.readFileSync(rel)).setMimeType('image/jpeg')); mat.setNormalTexture(textures.get(rel)); } if (o.mat.tex.strands || o.mat.tex.art) mat.setAlphaMode('MASK').setAlphaCutoff(0.5); }
    const prim = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc('VEC3', new Float32Array(o.pos.map(clean)))).setAttribute('NORMAL', acc('VEC3', new Int8Array(o.nor.map((v) => Math.round(clean(v) * 127)))).setNormalized(true)).setAttribute('COLOR_0', acc('VEC4', col).setNormalized(true))
      .setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(o.jnt))).setAttribute('WEIGHTS_0', acc('VEC4', wg).setNormalized(true)).setIndices(acc('SCALAR', nv > 65535 ? new Uint32Array(o.idx) : new Uint16Array(o.idx)));
    if (o.mat.tex) prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(o.uv.map(clean))));
    mesh3.addPrimitive(prim);
  }
  doc.createScene(name).addChild(nodes.hips).addChild(doc.createNode(name).setMesh(mesh3).setSkin(sk));
  doc.getRoot().getAsset().copyright = 'CC0-1.0. Body data from MakeHuman (CC0).' + (c.face?.file ? ' Face painted from a character sheet supplied by the project owner; see CREDITS.md.' : '');
  return { doc, tris };
}

const only = process.argv.slice(2);
fs.mkdirSync('public/models', { recursive: true });
for (const [name, c] of Object.entries(CAST)) {
  if (only.length && !only.some((q) => q === name || (q.endsWith('*') && name.startsWith(q.slice(0, -1))))) continue;
  const { doc, tris } = buildCharacter(name, c), f = `public/models/${name}.glb`;
  await new NodeIO().write(f, doc);
  if (/^(veer|raghu)(_fit|_buff)?$/.test(name)) console.log(`${name}: now scripts/blender/tailor.py`);
  console.log(name.padEnd(8), tris, 'tris', (fs.statSync(f).size / 1024).toFixed(0), 'KB');
}
