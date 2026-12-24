// Works out where the railway and the metro run, once, and writes it down in src/world/rail-data.js: along the big roads of the
// city, past the three villages, high enough over everything it crosses. Run it again only if the roads of the map change.
import fs from 'node:fs';
import { EDGES, NODES, deck } from '../src/world/atlas.js';
import { groundHeight } from '../src/world/layout.js';
void EDGES;
const STEP = 6, COST = { 0: 7, 1: 1.25, 2: 1, 3: 1, 4: 9 };
function path(a, b) {
  const near = (p) => NODES.reduce((m, q) => { const d = Math.hypot(q.x - p[0], q.z - p[1]) + (q.arms.some((k) => k.e.c) ? 0 : 400); return d < m[0] ? [d, q] : m; }, [1e9])[1], s = near(a).id, t = near(b).id, D = new Map([[s, 0]]), F = new Map(), open = new Set([s]);
  while (open.size) { let i = -1, m = 1e9; for (const k of open) if (D.get(k) < m) { m = D.get(k); i = k; } open.delete(i); if (i === t) break; for (const { e } of NODES[i].arms) { const j = e.a === i ? e.b : e.a, c = m + e.len * COST[e.c] * (e.up ? 6 : 1) + 4; if (c < (D.get(j) ?? 1e9)) { D.set(j, c); F.set(j, [i, e]); open.add(j); } } }
  const L = []; let j = t; while (j !== s) { const [i, e] = F.get(j), P = e.a === i ? e.pts : [...e.pts].reverse(); L.unshift(...P.slice(0, -1).map((p) => [p.x, p.z])); j = i; } L.push([NODES[t].x, NODES[t].z]); return L;
}
function every(P, d) { const out = []; let s = 0, next = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next <= s + l) { const t = (next - s) / l; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); next += d; } s += l; } return out; }
const ease = (P, n, fix) => { for (let k = 0; k < n; k++) P = P.map((p, i) => (i && i < P.length - 1 && !fix?.has(i) ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p)); return P; };

const M = path([2620, 210], [3130, -3900]); while (!(Math.abs(M[0][0] - 2680) < 3 && M[0][1] < 205)) M.shift(); M.unshift([2680, 212]); while (M.at(-1)[1] < -3850 || M.at(-1)[1] > M.at(-2)[1]) M.pop();
const C = path([2560, -2920], [4000, -2480]).filter((p) => p[0] > 2700 && p[0] < 3860), q = { x: 4002, z: -2547, s: Math.sin(-0.17), c: Math.cos(-0.17) }, at = (x, z) => [q.x + x * q.c + z * q.s, q.z - x * q.s + z * q.c];
const W = [[110, -738], [0, -738], [-70, -745], [-140, -790], [-190, -900], [-230, -1150], [-262, -1500], [-264, -1700], [-264, -1950], [-235, -2010], [-160, -2040], [-60, -2020], [140, -1945], [340, -1850], [460, -1730], [540, -1692], [650, -1692], [780, -1692], [900, -1720], [990, -1810], [1050, -2000], [1110, -2400], [1190, -2760], [1290, -3050], [1372, -3240], [1392, -3330], [1398, -3430], [1420, -3520], [1480, -3590], [1580, -3610], [1700, -3570], [1900, -3400], [2180, -3110], [2380, -2975], [2520, -2940]];
const RAW = [['rail', { pts: [...W, ...C, at(-80, -40), at(-50, -33), at(44, -33), at(62, -33)], len: 84, over: 7.4, stops: [['town', 'Dheradhun', 0], ['nadi', 'Nadigaon', [-264, -1870]], ['mor', 'Morgaon', [595, -1692]], ['pipal', 'Pipalgaon', [1397, -3385]], ['mile', 'Glass Mile Junction', [3262, -2852]], ['central', 'Kharghar Central', 1]] }],
  ['metro', { pts: M, len: 54, over: 8, stops: [['downtown', 'Downtown', 0], ['race', 'Race Course', [2745, -760]], ['bazaar', 'Bada Bazaar', [2912, -1980]], ['airport', 'Airport Road', [3040, -2640]], ['glass', 'The Glass Mile', [3080, -3190]], ['naya', 'Naya Kharghar', 1]] }]];
const out = {};
for (const [id, L] of RAW) {
  let P = ease(every(L.pts, STEP), id === 'metro' ? 34 : 34); const n = P.length, h = Math.ceil((L.len / 2 + 8) / STEP), fix = new Set(), S = L.stops.map(([k, name, a]) => ({ id: k, name, i: a === 0 ? h : a === 1 ? n - 1 - h : P.reduce((m, p, j) => { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); return d < m[0] ? [d, j] : m; }, [1e9, 0])[1] }));
  /* the straightest stretch near the place that was asked for */
  for (const s of S) { const bow = (i) => { const a = P[i - h - 4], b = P[i + h + 4]; if (!a || !b) return 1e9; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0; for (let j = i - h - 4; j <= i + h + 4; j++) m = Math.max(m, Math.abs((P[j][0] - a[0]) * (b[1] - a[1]) - (P[j][1] - a[1]) * (b[0] - a[0])) / l); return m; }; if (s.i > h && s.i < n - 1 - h) { let m = 1e9, at = s.i; for (let j = s.i - 14; j <= s.i + 14; j++) { const v = bow(j) + Math.abs(j - s.i) * 0.04; if (v < m) { m = v; at = j; } } s.i = at; } }
  for (const s of S) { const a = P[s.i - h], b = P[s.i + h]; for (let j = -h; j <= h; j++) { const t = (j + h) / (2 * h); P[s.i + j] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; fix.add(s.i + j); } } P = ease(P, 110, fix);
  let r = 1e9, R = 0; for (let i = 2; i < n - 2; i++) { const a = Math.atan2(P[i][0] - P[i - 2][0], P[i][1] - P[i - 2][1]), b = Math.atan2(P[i + 2][0] - P[i][0], P[i + 2][1] - P[i][1]), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))), v = (2 * STEP) / Math.max(d, 1e-6); if (v < r) { r = v; R = i; } }
  const need = P.map(([x, z]) => { let g = -1.6; for (let u = -7; u <= 7; u += 3.5) for (let v = -7; v <= 7; v += 3.5) g = Math.max(g, groundHeight(x + u, z + v), deck(x + u, z + v)); let y = g + L.over; for (const p of out.rail?.pts ?? []) if (Math.hypot(p[0] - x, p[1] - z) < 13) y = Math.max(y, p[2] + 8.6); return y; });
  let y = [...need]; for (let k = 0; k < 30; k++) { for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - 0.036 * STEP); for (let i = n - 2; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1] - 0.036 * STEP); for (const s of S) { const m = Math.max(...y.slice(s.i - h, s.i + h + 1)); for (let j = -h; j <= h; j++) y[s.i + j] = m; } }
  for (let k = 0; k < 40; k++) y = y.map((v, i) => (i && i < n - 1 && !fix.has(i) ? Math.max(v - 0.05, (y[i - 1] + 2 * v + y[i + 1]) / 4, need[i]) : v));
  out[id] = { len: L.len, pts: P.map((p, i) => [+p[0].toFixed(1), +p[1].toFixed(1), +y[i].toFixed(2)]), stops: S }; console.log(id, n, 'points, tightest bend', Math.round(r), 'm at', P[R].map(Math.round).join(), S.map((s) => `${s.name} ${P[s.i].map(Math.round)} y ${y[s.i].toFixed(1)}`).join('; '));
}
fs.writeFileSync(new URL('../src/world/rail-data.js', import.meta.url), `// Made by scripts/rail.mjs. Every ${STEP} metres of the line: x, z, and how high its deck lies.\nexport const STEP = ${STEP}, DATA = {\n${Object.entries(out).map(([k, v]) => `  ${k}: { len: ${v.len}, stops: ${JSON.stringify(v.stops)}, pts: '${v.pts.map((p) => p.join(',')).join(';')}' },`).join('\n')}\n};\n`);
