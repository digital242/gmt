// What is solid high up: every house, tower and hall as a turned box, known without anything having been built yet. An aeroplane is
// faster than the streets are made. Pure sums: no rendering, no DOM.
import { PLACES } from './atlas.js';
import { TALL, WIDE, YARD } from './base-plan.js';
import { LOTS, lie, waterAt } from './layout.js';
import { PLOTS, TOWERS, heightOf } from './metro-plan.js';
import { SITES } from './sites.js';

const C = 40, HIGH = { hotel: 34, gate: 26, station: 20, temple: 20, mosque: 24, church: 24, club: 9, bar: 6, arms: 6, works: 22, tower: 164, petrol: 7, terminal: 15.5 };
let cells = null;
function build() {
  cells = new Map(); const add = (x, z, yaw, w, d, top) => { const q = { x, z, s: Math.sin(yaw), c: Math.cos(yaw), w: w / 2, d: d / 2, top }, r = Math.hypot(w, d) / 2; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const k = i * 4096 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); } };
  for (const q of PLACES) if (!q.gone) add(q.x, q.z, q.yaw, q.w, q.d, lie(q.x, q.z) + Math.max(1, q.floors) * (q.zone === 'town' || q.zone === 'village' ? 3.3 : 3.5) + 1);
  for (const p of PLOTS) if (p.kind === 'kesari') { const T = TOWERS.kesari; add((T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2, 0, T.x1 - T.x0, T.z1 - T.z0, T.h + 1); } else if (p.floors) { const q = p.at ?? { x: p.cx, z: p.cz, yaw: 0, w: p.x1 - p.x0, d: p.z1 - p.z0 }; add(q.x, q.z, q.yaw, q.w, q.d, heightOf(p) + 1.4); }
  for (const l of LOTS) if (l.kind === 'house') { const q = l.at ?? { x: l.cx, z: l.cz, yaw: 0, w: l.x1 - l.x0, d: l.z1 - l.z0 }; add(q.x, q.z, q.yaw, q.w, q.d, lie(q.x, q.z) + l.floors * 3.3 + 1); }
  for (const q of YARD) if (TALL[q.kind]) add(q.x, q.z, q.yaw, ...WIDE[q.kind], lie(q.x, q.z) + TALL[q.kind]);
  for (const q of SITES) if (q.kind !== 'gate') add(q.x, q.z, q.yaw, q.kind === 'tower' ? 31 : q.w * 0.86, q.kind === 'tower' ? 21 : q.d * 0.8, HIGH[q.kind] ?? 8); /* one may fly through the sea gate */
}
/** The top of whatever house stands under this point, or -Infinity. */
export function roofAt(x, z) { if (!cells) build(); let top = -Infinity; for (const q of cells.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) ?? []) { const a = x - q.x, b = z - q.z; if (Math.abs(a * q.c - b * q.s) < q.w && Math.abs(a * q.s + b * q.c) < q.d) top = Math.max(top, q.top); } return top; }
/** Ground or water, whichever is higher. wet: is it water? */
export function under(x, z) { const g = lie(x, z), w = waterAt(x, z, 0); return w > g ? { y: w, wet: true } : { y: g, wet: false }; }
/** Would something here be inside a house? */
export const inHouse = (x, y, z) => y < roofAt(x, z);
