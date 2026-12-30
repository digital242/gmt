// Turns a chunk of the city plan into geometry and collision boxes. A generator, so the streamer can spread the work over frames.
import { siteAt } from './sites.js';
import { makeRng, hash2 } from '../core/math.js';
import { Batch, Wall } from './batch.js';
import { DOOR } from './below-plan.js';
import { ESTATE } from './estate-plan.js';
import { haveli, longGarage, workShell } from './estate-build.js';
import { GYM } from './gym-plan.js';
import { libaas } from './libaas-build.js';
import { cityAt } from './atlas.js';
import { turnBox } from './collision.js';
import { gridCovers } from './covers.js';
import { buildLand, country, soil } from './land-build.js';
import { MAKERS } from './makers.js';
import { brittle } from './brittle.js';
import { rails } from './rail-build.js';
import { buildMetro, facade, flats, lamp, office } from './metro-build.js';
import { plotsIn } from './atlas.js';
import { GATE } from './metro-plan.js';
import { UNTIED } from '../physics/loose-plan.js';
import { bend, bent, swing, within } from './bend.js';
import { ALLEYS, CELL, CHUNK, HALF, SHAFT, TANK, WELL, groundHeight as lieOf, inPit, lotsIn, paving, propsIn, terrainRaw } from './layout.js';

/** Something can be drawn in a frame of its own, with its middle at nought, and be set down in the world afterwards at any angle. While that is going on, the ground is what it is under the frame. */
let frame = null;
const groundHeight = (x, z, y) => { if (!frame) return lieOf(x, z, y); return Math.max(frame.low ?? 0, lieOf(frame.x + x * frame.c + z * frame.s, frame.z - x * frame.s + z * frame.c) - frame.y); };
function turned(out, f, draw) {
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), marks = [out.shell, out.detail].map((b) => new Map([...b.parts].map(([m, p]) => [m, p.pos.length]))), n = out.boxes.length, g = out.signs.length, h = out.posts?.length ?? 0; frame = { ...f, s, c }; draw(); frame = null;
  [out.shell, out.detail].forEach((b, k) => { for (const [m, p] of b.parts) { const { pos, nor } = p; for (let i = marks[k].get(m) ?? 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], u = nor[i], v = nor[i + 2]; pos[i] = f.x + x * c + z * s; pos[i + 1] += f.y; pos[i + 2] = f.z - x * s + z * c; nor[i] = u * c + v * s; nor[i + 2] = -u * s + v * c; } } });
  for (let i = n; i < out.boxes.length; i++) out.boxes[i] = turnBox(out.boxes[i], f); for (let i = g; i < out.signs.length; i++) { const q = out.signs[i], [x, y, z] = q.at, [u, v] = q.n; q.at = [f.x + x * c + z * s, y + f.y, f.z - x * s + z * c]; q.n = [u * c + v * s, -u * s + v * c]; }
  const go = (q) => { const { x, z } = q; q.x = f.x + x * c + z * s; q.z = f.z - x * s + z * c; if (q.y !== undefined) q.y += f.y; return q; }; for (let i = h; i < (out.posts?.length ?? 0); i++) { const q = go(out.posts[i]); q.yaw += f.yaw; if (q.exit) go(q.exit); q.way?.forEach(go); q.path?.forEach(go); }
}
/** Does something already stand here? Looks at the plots round about as well, whether or not they have been built yet. */
function taken(out, x, z, r) { if (siteAt(x, z, r)) return true; const ci = Math.floor(x / CHUNK), cj = Math.floor(z / CHUNK); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of plotsIn(ci + i, cj + j)) { const s = Math.sin(q.yaw), c = Math.cos(q.yaw), a = (x - q.x) * c - (z - q.z) * s, b = (x - q.x) * s + (z - q.z) * c; if (Math.abs(a) < q.w / 2 + r && Math.abs(b) < q.d / 2 + r) return true; } return out.boxes.some((b) => b.y1 - lieOf(x, z) > 0.6 && b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r); }

export const TRIM = 0xeadcc0, SAND = 0xcfa878, SANDDARK = 0xa8825a, WOOD = 0x6b4426, IRON = 0x3a3532;
export const DYES = [0xc23b22, 0xe08a1c, 0xd8b13a, 0x1f6f66, 0x8c2f5e, 0x2f4f8c, 0xe8dcc0], DOORS = [0x2f6a7a, 0x7a3a22, 0x3f6b4a, 0x5a3a20, 0x9a6a2a];
/** Bare lime plaster in the early years; the painted colours arrive with the money. */
export const aged = (c) => [16, 8, 0].reduce((o, s) => o | (Math.round(((c >> s) & 255) * 0.42 + ((0xd2b48a >> s) & 255) * 0.58) << s), 0);
const SHOPS = ['SHARMA SWEETS', 'GUPTA CLOTH', 'NEW LIGHT BANGLES', 'RAJ SPICES', 'MOON TAILORS', 'DESERT RADIO', 'LUCKY TEA', 'ROYAL TURBANS', 'BRASS HOUSE', 'OM GRAINS', 'STAR SANDALS', 'KAMLA SAREES', 'CITY BICYCLES', 'GOLDEN KITES', 'HAVELI BOOKS', 'SUN MEDICINE'];
export const mul = (hex, k) => ((Math.min(255, ((hex >> 16) & 255) * k) << 16) | (Math.min(255, ((hex >> 8) & 255) * k) << 8) | Math.min(255, (hex & 255) * k)) >>> 0;
export const FLOOR = 3.3;

/** These can be driven, so they are never part of the street: see vehicles/fleet.js. */
const WHEELS = new Set(['rickshaw', 'wagon', 'van']);
export function* buildChunk(ci, cj, era) {
  MAKERS.fill?.();
  const out = { shell: new Batch(), detail: new Batch(), boxes: [], signs: [], terrain: terrain(ci, cj) };
  yield;
  for (const lot of lotsIn(ci, cj)) { if (lot.kind === 'gone' || lot.kind === 'gap') continue; if (lot.kind === 'haveli') yield* haveli(out, era); else if (lot.kind === 'hall') longGarage(out, era); else { const make = lot.kind === 'yard' ? yard : house, a = lot.at; if (a) turned(out, { x: a.x, y: 0, z: a.z, yaw: a.yaw, low: -99 }, () => make(out, { ...lot, x0: -a.w / 2, x1: a.w / 2, z0: -a.d / 2, z1: a.d / 2, cx: 0, cz: 0 }, era)); else make(out, lot, era); } yield; }
  for (const p of propsIn(ci, cj, era)) if (!WHEELS.has(p.type) && !(era && UNTIED.has(p.type))) { if (p.turn && (p.type === 'wires' || p.type === 'bunting')) turned(out, { x: p.x, y: 0, z: p.z, yaw: p.turn, low: -99 }, () => prop(out, { ...p, x: 0, z: 0, yaw: 0, y: groundHeight(0, 0) }, era)); else prop(out, p, era); }
  for (const a of ALLEYS) { const b = bend(a.x, a.z); if (Math.floor(b.x / CHUNK) === ci && Math.floor(b.z / CHUNK) === cj) turned(out, { x: b.x, y: 0, z: b.z, yaw: swing(a.x, a.z, a.axis), low: -99 }, () => lowGate(out, { ...a, x: 0, z: 0, half: a.half + (bent(a.x, a.z) ? 0.7 : 0) })); }
  yield;
  cityWall(out, ci, cj, era);
  if (era && ci >= 60 && ci < 70 && cj >= -4 && cj < 6) yield* buildMetro(out, ci, cj, turned);
  if (era) gridCovers(out, ci, cj); if (country(ci, cj)) yield* buildLand(out, ci, cj, era); if (era) yield* rails(out, ci, cj);
  if (ci === -1 && cj === -1) { tank(out); yield; }
  if (ci >= -1 && ci <= 0 && cj >= -1 && cj <= 0) { stepwell(out, ci, cj, era); yield; }
  return out;
}

function terrain(ci, cj) {
  const n = CHUNK / CELL, w = n + 1, x0 = ci * CHUNK, z0 = cj * CHUNK, pos = new Float32Array(w * w * 3), nor = new Float32Array(w * w * 3), uv = new Float32Array(w * w * 2), col = new Float32Array(w * w * 3), pave = new Float32Array(w * w), idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const k = j * w + i, x = x0 + i * CELL, z = z0 + j * CELL, h = terrainRaw(x, z), dx = terrainRaw(x + 1, z) - terrainRaw(x - 1, z), dz = terrainRaw(x, z + 1) - terrainRaw(x, z - 1), l = Math.hypot(dx, 2, dz);
    pos.set([x, h, z], k * 3); nor.set([-dx / l, 2 / l, -dz / l], k * 3); uv.set([x / 4, z / 4], k * 2); pave[k] = paving(x, z);
    const t = 0.92 + 0.16 * hash2(i + ci * n, j + cj * n, 4), out = !within(x, z, HALF + 6); if (out) { const [r, g, b, p] = soil(x, z, h, Math.hypot(dx, dz) / 2); col.set([r, g, b], k * 3); pave[k] = p; } else col.set([0.9 * t, 0.86 * t, 0.8 * t], k * 3);
    if (i < n && j < n && !inPit(x + 1, z + 1)) idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
  }
  return { pos, nor, uv, col, pave, idx };
}

export const solid = (out, x0, y0, z0, x1, y1, z1, soft) => out.boxes.push({ x0, y0, z0, x1, y1, z1, soft });
/** Something for a hand to hold on a facade. Not solid: walking people never touch it. */
export const grip = (out, w, u0, u1, y, d) => { const q = w.bounds(u0, u1, 0, d); out.boxes.push({ ...q, y0: y - 0.1, y1: y, grip: true }); };
const lowest = (x0, x1, z0, z1) => { let lo = 1e9, hi = -1e9; for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) { const h = groundHeight(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); } return [lo, hi]; };

// ------------------------------------------------------------------ houses
function house(out, l, era) {
  let rng = makeRng(l.id, 1, 77); const S = out.shell, D = out.detail, [lo, hi] = lowest(l.x0, l.x1, l.z0, l.z1), base = hi + 0.12, colr = era ? l.color : aged(l.color), trim = rng.chance(0.75) ? TRIM : mul(l.color, 1.18);
  let { x0, x1, z0, z1 } = l;
  const front = l.face, along = front === 'N' || front === 'S';
  // An outside staircase takes a slice off one end of the plot.
  const SW = 1.5; let stairU = null;
  if (l.stairs) { if (along) { stairU = [x1 - SW, x1]; x1 -= SW; } else { stairU = [z1 - SW, z1]; z1 -= SW; } }
  const top = base + l.floors * FLOOR, roofWall = 0.85, fw = new Wall(D, front, x0, x1, z0, z1), sw = new Wall(S, front, x0, x1, z0, z1), W = fw.len;

  const work = l.garage && era && ESTATE.garage, walkIn = (l.gym && era) || (l.wear && era) || work;
  if (l.wear && era) libaas(out, l, lo, base, top, colr, FLOOR, solid);
  else if (work) workShell(out, sw, fw, l, lo, base, top, colr, trim);
  else if (walkIn) gymShell(out, sw, fw, l, lo, base, top, colr, trim);
  else {
    S.box('stone', x0, lo - 0.5, z0, x1, base + 0.55, z1, SANDDARK, { ao: 0.6, skip: 'tb' });
    S.box('plaster', x0, base + 0.55, z0, x1, top, z1, colr, { ao: 0.86 });
    solid(out, x0, lo - 2, z0, x1, top, z1);
  }
  // Parapet with a coping you can hop.
  for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.25], [x0, z1 - 0.25, x1, z1], [x0, z0 + 0.25, x0 + 0.25, z1 - 0.25], [x1 - 0.25, z0 + 0.25, x1, z1 - 0.25]]) {
    // The parapet opens where the staircase arrives.
    if (l.stairs && (along ? a > x1 - 0.3 : b > z1 - 0.3)) {
      const p = stairPlan(l, base, top, along, front), g0 = Math.min(p.arrive, p.arrive + p.dir * 2), g1 = g0 + 2;
      for (const [q0, q1] of along ? [[b, Math.max(b, g0)], [Math.min(d, g1), d]] : [[a, Math.max(a, g0)], [Math.min(c, g1), c]]) if (q1 - q0 > 0.1) { const r = along ? [a, q0, c, q1] : [q0, b, q1, d]; S.box('plaster', r[0], top, r[1], r[2], top + roofWall, r[3], colr, { ao: 0.9 }); solid(out, r[0], top, r[1], r[2], top + roofWall, r[3]); }
      continue;
    }
    S.box('plaster', a, top, b, c, top + roofWall, d, colr, { ao: 0.9 }); solid(out, a, top, b, c, top + roofWall, d);
  }
  sw.box('plaster', -0.06, W + 0.06, top + roofWall, top + roofWall + 0.1, -0.31, 0.08, trim);
  if (rng.chance(0.5)) for (let u = 0.35; u < W; u += 0.75) fw.arch(u, top + roofWall + 0.1, 0.36, 0.5, { panel: 'plaster', panelHex: mul(colr, 1.05), frame: trim, depth: 0.05, border: 0.05 });
  if (l.stairs) stairs(out, l, stairU, base, top, lo, along, front);

  // Raised front step.
  const doorU = W * rng.range(0.32, 0.68), fh = base;
  if (!l.shop && !l.garage && !walkIn) { fw.box('stone', doorU - 1.1, doorU + 1.1, lo - 0.4, fh + 0.22, 0, 0.6, SAND); const q = fw.bounds(doorU - 1.1, doorU + 1.1, 0, 0.6); solid(out, q.x0, lo - 1, q.z0, q.x1, fh + 0.22, q.z1, true); }

  // Ground floor.
  if (l.garage && !work) garage(out, fw, W, base, era);
  else if (l.shop) shop(out, fw, W, base, lo, rng, era, l);
  else if (!walkIn) {
    fw.arch(doorU, fh + 0.22, 1.15, 2.35, { panel: 'wood', panelHex: rng.pick(DOORS), frame: trim, depth: 0.13, border: 0.2, cusps: 2 });
    for (const u of [doorU - 2.4, doorU + 2.4]) if (u > 0.9 && u < W - 0.9) windowAt(out, fw, u, fh + 1.05, rng, trim, true);
    if (rng.chance(0.4)) for (const s of [-1, 1]) D.lathe('clay', ...fw.at(doorU + s * 0.85, fh + 0.22, 0.35), [[0.1, 0], [0.17, 0.12], [0.15, 0.26], [0.18, 0.3]], 0xb5623a, 8);
  }
  if (l.gym || l.wear) rng = makeRng(l.id, 2, 77); // the same windows upstairs, whatever becomes of the ground floor
  // Upper floors.
  const n = Math.max(2, Math.round(W / 2.7));
  for (let f = 1; f < l.floors; f++) {
    const y = base + f * FLOOR; sw.box('plaster', -0.05, W + 0.05, y - 0.1, y + 0.08, 0, 0.13, trim);
    const jh = rng.chance(f === 1 ? 0.6 : 0.35) ? Math.floor(rng() * n) : -1;
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * W, bay = i === jh && W > 5 && !l.garage; if (!l.shop && !bay) grip(out, fw, (i / n) * W, ((i + 1) / n) * W, y + 0.08, 0.13); if (bay) jharokha(out, fw, u, y, rng, trim, colr); else windowAt(out, fw, u, y + 0.95, rng, trim); }
  }
  // Ends of a row show a side wall to the street.
  for (const [show, face] of [[l.endLo, along ? 'W' : 'N'], [l.endHi && !l.stairs, along ? 'E' : 'S']]) if (show) { const w = new Wall(D, face, x0, x1, z0, z1), m = Math.max(1, Math.round(w.len / 3.4)); for (let f = 0; f < l.floors; f++) { if (f) { w.box('plaster', 0, w.len, base + f * FLOOR - 0.1, base + f * FLOOR + 0.08, 0, 0.1, trim); grip(out, w, 0, w.len, base + f * FLOOR + 0.08, 0.1); } for (let i = 0; i < m; i++) if (rng.chance(0.75)) windowAt(out, w, ((i + 0.5) / m) * w.len, base + f * FLOOR + 1.0, rng, trim, f === 0); } }

  roof(out, l, x0, x1, z0, z1, top, rng, era, colr, trim);
}

const stairPlan = (l, base, top, along, front) => {
  const n = Math.ceil((top - base + 0.12) / 0.27), len = along ? l.z1 - l.z0 : l.x1 - l.x0, run = Math.min(0.42, (len - 2.0) / n), dir = front === 'S' || front === 'E' ? -1 : 1;
  const start = front === 'S' ? l.z1 : front === 'N' ? l.z0 : front === 'E' ? l.x1 : l.x0; return { n, rise: (top - base) / n, len, run, dir, start, arrive: start + dir * n * run };
};
function stairs(out, l, su, base, top, lo, along, front) {
  const { n, rise, len, run, dir: dirUp, start } = stairPlan(l, base, top, along, front);
  const slab = (a, b, y) => { const p = Math.min(a, b), q = Math.max(a, b), [x0, x1, z0, z1] = along ? [su[0], su[1], p, q] : [p, q, su[0], su[1]]; out.shell.box('stone', x0, lo - 0.5, z0, x1, y, z1, SAND, { ao: 0.7 }); solid(out, x0, lo - 2, z0, x1, y, z1); };
  for (let i = 0; i < n; i++) slab(start + dirUp * i * run, start + dirUp * (i + 1) * run, base + (i + 1) * rise);
  slab(start + dirUp * n * run, start + dirUp * len, top);
  // On a slope the flight carries on down into the street until it meets the ground.
  for (let i = 0, u = (su[0] + su[1]) / 2; i < 7; i++) { const a = start - dirUp * i * 0.32, y = base - i * rise, g = along ? groundHeight(u, a) : groundHeight(a, u); if (y < g + 0.04) break; slab(a, a - dirUp * 0.32, y); }
}

export function windowAt(out, w, u, v, rng, trim, barred) {
  const lit = rng.chance(0.13), shutters = !barred && rng.chance(0.4);
  w.arch(u, v, 0.86, 1.45, { panel: lit ? 'glow' : 'dark', panelHex: lit ? 0xd98a3a : 0x2b211c, frame: trim, depth: 0.08, border: 0.11 });
  w.box('stone', u - 0.65, u + 0.65, v - 0.12, v, 0, 0.2, trim); w.box('stone', u - 0.68, u + 0.68, v + 1.62, v + 1.72, 0, 0.3, trim, { skip: '' }); // sill, and a stone hood against the sun
  if (!barred) grip(out, w, u - 0.65, u + 0.65, v, 0.2); grip(out, w, u - 0.68, u + 0.68, v + 1.72, 0.3);
  if (barred) for (let i = -2; i <= 2; i++) w.box('dark', u + i * 0.17 - 0.012, u + i * 0.17 + 0.012, v, v + 1.15, 0.03, 0.05, IRON, { ao: 1 });
  else if (shutters) { const c = rng.pick(DOORS); for (const s of [-1, 1]) w.quad('wood', s < 0 ? [[u - 0.95, v, 0.3], [u - 0.43, v, 0.09], [u - 0.43, v + 1.0, 0.09], [u - 0.95, v + 1.0, 0.3]] : [[u + 0.43, v, 0.09], [u + 0.95, v, 0.3], [u + 0.95, v + 1.0, 0.3], [u + 0.43, v + 1.0, 0.09]], c); }
}

/** Overhanging carved balcony with a small domed roof. */
export function jharokha(out, w, u, y, rng, trim, colr) {
  { const q = w.bounds(u - 1.15, u + 1.15, 0, 0.95); solid(out, q.x0, y - 0.1, q.z0, q.x1, y + 2.32, q.z1, true); }
  const hw = 1.0, d = 0.85, c = mul(colr, 1.08);
  for (const s of [-1, 1]) w.quad('stone', s < 0 ? [[u - hw * 0.7, y - 0.75, 0], [u - hw * 0.7, y - 0.05, d * 0.9], [u - hw * 0.7, y - 0.05, 0]].reverse() : [[u + hw * 0.7, y - 0.75, 0], [u + hw * 0.7, y - 0.05, d * 0.9], [u + hw * 0.7, y - 0.05, 0]], trim);
  for (const s of [-0.7, 0.55]) w.box('stone', u + s * hw, u + s * hw + 0.16, y - 0.5, y - 0.05, 0, d * 0.6, trim, { skip: '' });
  w.box('stone', u - hw - 0.08, u + hw + 0.08, y - 0.06, y + 0.12, 0, d + 0.08, trim, { skip: '' });
  w.box('plaster', u - hw, u + hw, y + 0.12, y + 0.95, d - 0.1, d, c, { skip: '' });
  for (const s of [-1, 1]) w.box('plaster', u + (s < 0 ? -hw : hw - 0.1), u + (s < 0 ? -hw + 0.1 : hw), y + 0.12, y + 0.95, 0, d - 0.1, c, { skip: '' });
  for (const p of [-hw, -0.33, 0.24, hw - 0.1]) w.box('stone', u + p, u + p + 0.1, y + 0.95, y + 2.2, d - 0.1, d, trim, { skip: 'tb' });
  w.arch(u, y + 0.12, 1.2, 2.1, { panel: 'dark', panelHex: 0x2b1f18, frame: trim, depth: 0.05 });
  w.box('stone', u - hw - 0.2, u + hw + 0.2, y + 2.2, y + 2.32, 0, d + 0.22, trim, { skip: '' });
  const p = w.at(u, 0, d * 0.45); out.detail.lathe('plaster', p[0], y + 2.32, p[2], [[0.78, 0], [0.8, 0.14], [0.66, 0.36], [0.36, 0.56], [0.1, 0.68], [0.05, 0.8], [0.07, 0.86], [0, 1]], c, 12);
}

function shop(out, w, W, base, lo, rng, era, l) {
  if ((l.id * 7) % 5 < (era ? 4 : 2)) out.signs.push({ text: SHOPS[(l.id * 5) % SHOPS.length], at: w.at(W / 2, base + 3.3, 0.2), n: w.n, w: Math.min(W - 0.8, 4.4), h: 0.62, bg: era ? ['#1f4f57', '#7a2417', '#8a5a12', '#4a2352'][l.id % 4] : '#5b4630', fg: '#f4e3bd' });
  const n = Math.max(1, Math.round(W / 4.2));
  w.box('stone', 0, W, lo - 0.4, base + 0.35, 0, 0.75, SAND); { const q = w.bounds(0, W, 0, 0.75); solid(out, q.x0, lo - 1, q.z0, q.x1, base + 0.35, q.z1, true); }
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * W, hw = W / n / 2 - 0.35, dye = rng.pick(DYES), y = base + 0.35, open = rng.chance(0.75);
    w.quad('dark', [[u - hw, y, 0.02], [u + hw, y, 0.02], [u + hw, y + 2.3, 0.02], [u - hw, y + 2.3, 0.02]], open ? 0x4a3220 : 0x33373a, [0.5, 0.5, 1, 1]);
    w.box('wood', u - hw - 0.14, u - hw, y, y + 2.45, 0, 0.12, WOOD); w.box('wood', u + hw, u + hw + 0.14, y, y + 2.45, 0, 0.12, WOOD); w.box('wood', u - hw - 0.14, u + hw + 0.14, y + 2.3, y + 2.5, 0, 0.14, WOOD, { skip: '' });
    if (open) for (let s = 0; s < 3; s++) { const sy = y + 0.15 + s * 0.6; w.box('wood', u - hw, u + hw, sy, sy + 0.05, 0.02, 0.5 - s * 0.12, 0x8a5a32, { skip: '' }); for (let k = 0; k < hw * 4.4; k++) { const c = rng.pick(DYES), a = u - hw + 0.18 + k * 0.42; if (a < u + hw - 0.15 && rng.chance(0.8)) w.box('cloth', a, a + 0.3, sy + 0.05, sy + rng.range(0.2, 0.42), 0.06, 0.38 - s * 0.1, c, { skip: 'b' }); } }
    else for (let s = 0; s < 9; s++) w.box('metal', u - hw, u + hw, y + s * 0.255, y + s * 0.255 + 0.2, 0.02, 0.06, 0x7f8a8c);
    // Awning
    const ay = y + 2.65, aw = hw + 0.25, stripes = 8;
    for (let s = 0; s < stripes; s++) { const a = u - aw + (s / stripes) * aw * 2, b = u - aw + ((s + 1) / stripes) * aw * 2, c = s % 2 ? 0xeadfc4 : dye; w.quad('cloth', [[a, ay - 0.55, 1.75], [b, ay - 0.55, 1.75], [b, ay, 0.05], [a, ay, 0.05]], c, [0.95, 0.95, 0.8, 0.8]); w.quad('cloth', [[a, ay - 0.78, 1.76], [b, ay - 0.78, 1.76], [b, ay - 0.55, 1.75], [a, ay - 0.55, 1.75]], c, 0.9); }
    for (const s of [-1, 1]) w.b.rod('metal', w.at(u + s * aw, ay - 0.55, 1.75), w.at(u + s * aw, ay - 0.9, 0.02), 0.018, IRON);
    if (era && rng.chance(0.7)) w.b.lathe('glow', ...w.at(u, ay - 0.65, 0.9), [[0, 0], [0.05, 0.03], [0.055, 0.08], [0.02, 0.14], [0, 0.15]], 0xffc873, 8);
  }
}

/** A ground floor you can walk into: a shell round the room, two open doorways, a ceiling with the rest of the house on it. */
function gymShell(out, sw, fw, l, lo, base, top, colr, trim) {
  const S = out.shell, D = out.detail, { x0, x1, z0, z1 } = l, F = GYM.y, r = GYM.room, up = base + FLOOR, lid = F + GYM.high, doors = GYM.doors.map((d) => [d.z0 - z0, d.z1 - z0, F + d.h]).sort((a, b) => a[0] - b[0]);
  S.box('stone', x0, lo - 0.5, z0, x1, F, z1, SANDDARK, { ao: 0.6 }); S.box('stone', x0, F, z0, x1, base + 0.55, z1, SANDDARK, { ao: 1, skip: 'wtb' }); S.box('plaster', x0, base + 0.55, z0, x1, up, z1, colr, { ao: 0.86, skip: 'wtb' }); S.box('plaster', x0, up, z0, x1, top, z1, colr, { ao: 1, skip: 'tb' });
  let u = 0; for (const [a, b] of [...doors, [sw.len, sw.len]]) { sw.sheet('stone', u, a, F, base + 0.55, SANDDARK); sw.sheet('plaster', u, a, base + 0.55, up, colr); u = b; }
  for (const [a, b, h] of doors) { sw.sheet('plaster', a, b, h, up, colr); fw.box('stone', a - 0.16, a + 0.02, F, h + 0.16, -0.42, 0.1, trim, { skip: '' }); fw.box('stone', b - 0.02, b + 0.16, F, h + 0.16, -0.42, 0.1, trim, { skip: '' }); fw.box('stone', a, b, h - 0.02, h + 0.16, -0.42, 0.1, trim, { skip: '' }); fw.box('stone', a - 0.16, b + 0.16, lo - 0.4, F - 0.01, 0, 0.34, SAND); }
  S.poly('plaster', [[r.x0 - 0.3, lid - 0.01, r.z0 - 0.3], [r.x1 + 0.3, lid - 0.01, r.z0 - 0.3], [r.x1 + 0.3, lid - 0.01, r.z1 + 0.3], [r.x0 - 0.3, lid - 0.01, r.z1 + 0.3]], [0, -1, 0], 0xe9e4da);
  for (const q of GYM.lamps) { D.box('metal', q.x - 0.72, lid - 0.07, q.z - 0.09, q.x + 0.72, lid - 0.01, q.z + 0.09, 0xcfcabd, { skip: '' }); D.box('glow', q.x - 0.68, lid - 0.1, q.z - 0.05, q.x + 0.68, lid - 0.07, q.z + 0.05, 0xf4f1e6, { skip: '' }); }
  const mid = (doors[0][1] + doors[1][0]) / 2; out.signs.push({ text: 'SURYA GYM', at: fw.at(mid, F + 2.78, 0.16), n: fw.n, w: 4.6, h: 0.8, bg: '#1b2a3a', fg: '#f0c050' }, { text: 'TRAIN HARD. OWE NOBODY.', at: fw.at(mid, F + 1.75, 0.06), n: fw.n, w: 2.7, h: 0.5, bg: '#7a2417', fg: '#f2ddb0' });
  // Solid: the slab, the walls round the room, the rest of the house above, and everything heavy.
  solid(out, x0, lo - 2, z0, x1, F, z1); solid(out, x0, lid, z0, x1, top, z1); const wall = (a, b, c, d, y = F, h = lid) => solid(out, a, y, b, c, h, d, true); wall(x0, z0, x1, r.z0); wall(x0, r.z1, x1, z1); wall(r.x1, r.z0, x1, r.z1);
  let z = r.z0; for (const d of [...GYM.doors].sort((a, b) => a.z0 - b.z0)) { wall(x0, z, r.x0, d.z0); wall(x0, d.z0, r.x0, d.z1, F + d.h); z = d.z1; } wall(x0, z, r.x0, r.z1); for (const q of GYM.solids) wall(q.x0, q.z0, q.x1, q.z1, F, F + q.h);
}

function garage(out, w, W, base, era) {
  const y = base, hw = W / 2 - 1.0, u = W / 2;
  w.box('stone', 0, W, base - 1.2, base + 0.04, 0, 0.5, SAND);
  w.quad('dark', [[u - hw, y, 0.03], [u + hw, y, 0.03], [u + hw, y + 2.7, 0.03], [u - hw, y + 2.7, 0.03]], 0x2c241e, [0.5, 0.5, 1, 1]);
  w.box('wood', u - hw - 0.2, u - hw, y, y + 2.9, 0, 0.2, WOOD); w.box('wood', u + hw, u + hw + 0.2, y, y + 2.9, 0, 0.2, WOOD); w.box('metal', u - hw, u + hw, y + 2.35, y + 2.9, 0.02, 0.3, 0x8b8f88, { skip: '' });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4 - (i % 2); k++) w.b.lathe('dark', ...w.at(1.0 + (i % 2) * 0.1, y + k * 0.2, 0.45 + i * 0.0), [[0.2, 0], [0.33, 0.04], [0.34, 0.15], [0.2, 0.2]], 0x1d1b1a, 14);
  w.box('metal', W - 1.2, W - 0.4, y, y + 0.9, 0.05, 0.5, 0x9a3a26, { skip: '' });
  { const a = w.bounds(0.6, 1.4, 0, 0.8), b = w.bounds(W - 1.2, W - 0.4, 0, 0.5); solid(out, a.x0, y - 1, a.z0, a.x1, y + 0.8, a.z1, true); solid(out, b.x0, y - 1, b.z0, b.x1, y + 0.9, b.z1, true); }
  out.signs.push({ text: era ? 'RAHIM MOTOR GARAGE' : 'RAHIM CYCLE WORKS', at: w.at(u, y + 3.35, 0.16), n: w.n, w: Math.min(W - 1, 6.2), h: 0.85, bg: era ? '#7a2417' : '#1f4f57', fg: '#f2ddb0' });
  if (era) { out.signs.push({ text: 'SEIZED FOR DEBT', at: w.at(u + 0.2, y + 1.5, 0.3), n: w.n, w: 2.6, h: 0.62, bg: '#e8dcc0', fg: '#8c1f14' }); for (const s of [-1, 1]) w.b.rod('metal', w.at(u - hw, y + 1.45 + s * 0.75, 0.2), w.at(u + hw, y + 1.45 - s * 0.75, 0.2), 0.035, IRON, 6); }
}

function roof(out, l, x0, x1, z0, z1, y, rng, era, colr, trim) {
  const D = out.detail, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, room = !l.stairs && rng.chance(0.4);
  if (room) { const w = 2.6, d = 2.4, px = x0 + 0.6 + rng() * Math.max(0.1, x1 - x0 - w - 1.2), pz = z0 + 0.6 + rng() * Math.max(0.1, z1 - z0 - d - 1.2); out.shell.box('plaster', px, y, pz, px + w, y + 2.5, pz + d, mul(colr, 1.05)); solid(out, px, y, pz, px + w, y + 2.5, pz + d); new Wall(D, 'S', px, px + w, pz, pz + d).arch(w / 2, y, 0.95, 2, { panel: 'wood', panelHex: rng.pick(DOORS), frame: trim }); out.shell.box('stone', px - 0.15, y + 2.5, pz - 0.15, px + w + 0.15, y + 2.62, pz + d + 0.15, trim, { skip: '' }); }
  else if (rng.chance(0.3) && x1 - x0 > 6) chhatri(out, cx, y, cz, 1.25, trim, mul(colr, 1.1));
  if (era && rng.chance(0.55)) { const tx = l.stairs ? x0 + 1.3 : x1 - 1.3, tz = z0 + 1.3; D.lathe('paint', tx, y, tz, [[0.62, 0], [0.62, 1.05], [0.45, 1.3], [0.2, 1.36], [0.2, 1.44], [0, 1.46]], rng.chance(0.5) ? 0x22252a : 0x2f5d8a, 14, 0.7); solid(out, tx - 0.55, y, tz - 0.55, tx + 0.55, y + 1.4, tz + 0.55); }
  if (rng.chance(0.55)) { // washing line
    const z = cz + rng.range(-1, 1), a = x0 + 0.5, b = x1 - 0.5; for (const x of [a, b]) D.rod('wood', [x, y, z], [x, y + 2, z], 0.035, WOOD); D.rod('dark', [a, y + 1.95, z], [b, y + 1.9, z], 0.008, 0xd8cdb8, 3);
    for (let x = a + 0.4; x < b - 0.9; x += rng.range(0.9, 1.5)) { const w = rng.range(0.55, 1.0), h = rng.range(0.7, 1.35), c = rng.pick(DYES); D.poly('cloth', [[x, y + 1.92 - h, z + 0.05], [x + w, y + 1.92 - h, z - 0.04], [x + w, y + 1.92, z], [x, y + 1.92, z]], [0, 0, 1], c, [0.8, 0.8, 1, 1]); }
  }
}

/** Small open pavilion with a dome. */
export function chhatri(out, x, y, z, r, trim, dome) {
  const S = out.shell; S.box('stone', x - r - 0.2, y, z - r - 0.2, x + r + 0.2, y + 0.25, z + r + 0.2, trim); solid(out, x - r - 0.2, y, z - r - 0.2, x + r + 0.2, y + 0.25, z + r + 0.2);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { S.lathe('stone', x + a * r, y + 0.25, z + b * r, [[0.17, 0], [0.12, 0.15], [0.11, 1.7], [0.18, 1.9]], trim, 8); solid(out, x + a * r - 0.12, y, z + b * r - 0.12, x + a * r + 0.12, y + 2.2, z + b * r + 0.12, true); }
  S.box('stone', x - r - 0.4, y + 2.15, z - r - 0.4, x + r + 0.4, y + 2.32, z + r + 0.4, trim, { skip: '', ao: 1 });
  S.lathe('plaster', x, y + 2.32, z, [[r * 1.12, 0], [r * 1.18, 0.2], [r * 1.05, 0.55], [r * 0.7, 0.95], [r * 0.25, 1.2], [0.06, 1.35], [0.12, 1.45], [0, 1.75]], dome, 16);
}

function yard(out, l, era) {
  const [lo] = lowest(l.x0, l.x1, l.z0, l.z1), rng = makeRng(l.id, 2, 9), h = 1.5, S = out.shell, cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, t = 0.3, w = new Wall(S, l.face, l.x0, l.x1, l.z0, l.z1), g = w.len / 2;
  for (const f of ['N', 'S', 'E', 'W']) {
    const q = new Wall(S, f, l.x0, l.x1, l.z0, l.z1), segs = f === l.face ? [[0, g - 0.9], [g + 0.9, q.len]] : [[0, q.len]];
    for (const [a, b] of segs) { q.box('plaster', a, b, lo - 0.5, lo + h + 0.6, -t, 0, l.color); q.box('stone', a, b, lo + h + 0.6, lo + h + 0.7, -t - 0.05, 0.05, TRIM); const k = q.bounds(a, b, -t, 0); solid(out, k.x0, lo - 2, k.z0, k.x1, lo + h + 0.7, k.z1); }
  }
  tree(out, cx + rng.range(-1, 1), groundHeight(cx, cz), cz + rng.range(-1, 1), rng, 1);
  if (era) prop(out, { type: 'charpai', x: cx + 2, z: cz - 1.6, yaw: rng() * 3, seed: 3 }, era);
}

// ------------------------------------------------------------------ street props
export function tree(out, x, y, z, rng, k = 1) { // neem
  const D = out.shell, h = 3.0 * k; D.lathe('wood', x, y - 0.2, z, [[0.3 * k, 0], [0.21 * k, 0.5], [0.17 * k, h * 0.7], [0.2 * k, h]], 0x5c4632, 8, 0.6); solid(out, x - 0.2, y - 1, z - 0.2, x + 0.2, y + h, z + 0.2, true);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + rng(), r = 1.3 * k; D.rod('wood', [x, y + h * 0.75, z], [x + Math.cos(a) * r, y + h + 0.9 * k, z + Math.sin(a) * r], 0.07 * k, 0x5c4632); }
  const p = D.part('leaf');
  for (let i = 0; i < 300; i++) { // clustered leaf sprays
    const c = i % 9, a = c * 2.4, br = c ? 1.35 * k : 0, cy = y + h + (0.9 + (c % 3) * 0.55) * k, th = rng() * 6.28, ph = Math.acos(rng() * 2 - 1), R = (0.75 + rng() * 0.4) * k, n = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
    const o = [x + Math.cos(a) * br + n[0] * R, cy + n[1] * R * 0.75, z + Math.sin(a) * br + n[2] * R], s = 0.42 * k, u = [Math.cos(th + 1.57 + rng()), rng() - 0.5, Math.sin(th + 1.57 + rng())], v = [n[0] * 0.5 + (rng() - 0.5), -0.6, n[2] * 0.5 + (rng() - 0.5)], b = p.pos.length / 3, g = 0.3 + 0.35 * (n[1] * 0.5 + 0.5) + rng() * 0.12;
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.pos.push(o[0] + u[0] * e * s * 0.8 + v[0] * f * s, o[1] + u[1] * e * s + v[1] * f * s, o[2] + u[2] * e * s * 0.8 + v[2] * f * s); p.nor.push(n[0] * 0.8, n[1] * 0.8 + 0.4, n[2] * 0.8); p.uv.push(e + 3, f + 3); p.col.push(0.42 * g, 0.62 * g, 0.2 * g); }
    p.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
}

const FRAIL = { lamp: { h: 3.7 }, stall: { h: 2.5 }, cart: { h: 1.5 } };
export function prop(out, p, era) { if (era && FRAIL[p.type]) brittle(out, p.type, FRAIL[p.type], () => propOf(out, p, era)); else propOf(out, p, era); }
function propOf(out, { type, x, z, yaw, seed, y = groundHeight(x, z) }, era) {
  const D = out.detail, rng = makeRng(seed, 3 + era, 13), C = Math.cos(yaw), Sn = Math.sin(yaw), P = (a, b, c) => [x + a * C + c * Sn, y + b, z - a * Sn + c * C];
  // Rotated box from local half-extents.
  const rb = (m, a0, b0, c0, a1, b1, c1, hex, ao = 0.75) => {
    const v = (a, b, c) => P(a, b, c), nr = (a, c) => [a * C + c * Sn, 0, -a * Sn + c * C], s = [ao, ao, 1, 1];
    D.poly(m, [v(a0, b0, c1), v(a1, b0, c1), v(a1, b1, c1), v(a0, b1, c1)], nr(0, 1), hex, s); D.poly(m, [v(a1, b0, c0), v(a0, b0, c0), v(a0, b1, c0), v(a1, b1, c0)], nr(0, -1), hex, s);
    D.poly(m, [v(a1, b0, c1), v(a1, b0, c0), v(a1, b1, c0), v(a1, b1, c1)], nr(1, 0), hex, s); D.poly(m, [v(a0, b0, c0), v(a0, b0, c1), v(a0, b1, c1), v(a0, b1, c0)], nr(-1, 0), hex, s);
    D.poly(m, [v(a0, b1, c1), v(a1, b1, c1), v(a1, b1, c0), v(a0, b1, c0)], [0, 1, 0], hex); D.poly(m, [v(a0, b0, c0), v(a1, b0, c0), v(a1, b0, c1), v(a0, b0, c1)], [0, -1, 0], hex, 0.5);
  };
  const block = (a, c, h, soft = true) => { const ex = Math.abs(a * C) + Math.abs(c * Sn), ez = Math.abs(a * Sn) + Math.abs(c * C); solid(out, x - ex, y - 1, z - ez, x + ex, y + h, z + ez, soft); };
  const wheel = (a, b, c, r, t, spokes) => { const o = P(a, b, c), n = [C, 0, -Sn], sd = [Sn, 0, C], N = 18; for (let i = 0; i < N; i++) { const t0 = (i / N) * 6.2832, t1 = ((i + 1) / N) * 6.2832, q = (th, rr, d) => [o[0] + sd[0] * Math.cos(th) * rr + n[0] * d, o[1] + Math.sin(th) * rr, o[2] + sd[2] * Math.cos(th) * rr + n[2] * d]; const inr = spokes ? r * 0.84 : 0.001; for (const s of [-1, 1]) { const pts = [q(t0, inr, s * t), q(t0, r, s * t), q(t1, r, s * t), q(t1, inr, s * t)]; D.poly(spokes ? 'wood' : 'dark', s > 0 ? pts : pts.reverse(), n.map((v) => v * s), spokes ? 0x6b4a2c : 0x1c1a19); } D.poly('dark', [q(t0, r, -t), q(t1, r, -t), q(t1, r, t), q(t0, r, t)].reverse(), [sd[0] * Math.cos(t0), Math.sin(t0), sd[2] * Math.cos(t0)], 0x1c1a19); if (spokes && i % 2 === 0) D.rod('wood', q(t0, 0.05, 0), q(t0, r * 0.88, 0), 0.02, 0x6b4a2c, 4); } if (!spokes) D.rod('metal', [o[0] - n[0] * (t + 0.01), o[1], o[2] - n[2] * (t + 0.01)], [o[0] + n[0] * (t + 0.01), o[1], o[2] + n[2] * (t + 0.01)], r * 0.5, 0xb9b4a8, 10); };
  const heap = (a, b, c, r, hex) => { for (let i = 0; i < 9; i++) { const t = i * 2.4, q = i ? r * 0.62 : 0, h = i ? (i % 2) * 0.05 : 0.13, o = P(a + Math.cos(t) * q, b + h, c + Math.sin(t) * q); D.lathe('clay', o[0], o[1], o[2], [[0, 0], [0.07, 0.02], [0.095, 0.08], [0.06, 0.15], [0, 0.17]], hex, 6); } };

  switch (type) {
    case 'stall': {
      const w = 1.35, d = 0.8, c = rng.pick(DYES), c2 = rng.pick(DYES); rb('wood', -w, 0.55, -d, w, 0.68, d, 0x8a5e36); rb('cloth', -w - 0.02, 0.16, d, w + 0.02, 0.62, d + 0.02, c2);
      for (const a of [-w, w]) for (const q of [-d, d]) D.rod('wood', P(a * 0.97, 0, q * 0.95), P(a * 0.97, q > 0 ? 2.1 : 2.5, q * 0.95), 0.035, WOOD);
      const seg = 6; for (let i = 0; i < seg; i++) { const a = -w - 0.3 + (i / seg) * (2 * w + 0.6), b = -w - 0.3 + ((i + 1) / seg) * (2 * w + 0.6), dip = (t) => -0.13 * Math.sin(((t + w + 0.3) / (2 * w + 0.6)) * Math.PI), hue = i % 2 ? c : mul(c, 1.22); D.poly('cloth', [P(a, 2.1 + dip(a), d + 0.5), P(b, 2.1 + dip(b), d + 0.5), P(b, 2.52 + dip(b), -d - 0.1), P(a, 2.52 + dip(a), -d - 0.1)], [0, 1, 0], hue); D.poly('cloth', [P(a, 1.88 + dip(a), d + 0.52), P(b, 1.88 + dip(b), d + 0.52), P(b, 2.1 + dip(b), d + 0.5), P(a, 2.1 + dip(a), d + 0.5)], [Sn, 0, C], hue, 0.9); }
      const kind = Math.floor(rng() * 3); for (let i = 0; i < 4; i++) { const a = -1.0 + i * 0.67; if (kind === 0) heap(a, 0.68, 0.1, 0.22, rng.pick([0xd9622b, 0xc9a227, 0x7f9a3a, 0xb8342a])); else if (kind === 1) { const o = P(a, 0.68, 0.1); D.lathe('cloth', o[0], o[1], o[2], [[0.24, 0], [0.26, 0.1], [0.2, 0.14]], 0xc9b48a, 10); D.lathe('clay', o[0], o[1] + 0.12, o[2], [[0.2, 0], [0.02, 0.26]], rng.pick([0xc8501e, 0xd9a520, 0x8a2f1c, 0xb8862f]), 12); } else rb('cloth', a - 0.25, 0.68, -0.35, a + 0.25, 0.68 + rng.range(0.15, 0.5), 0.35, rng.pick(DYES)); }
      if (era) { const o = P(0, 1.85, 0.1); D.lathe('glow', o[0], o[1], o[2], [[0, 0], [0.05, 0.03], [0.055, 0.08], [0.02, 0.14], [0, 0.15]], 0xffc873, 8); D.rod('dark', P(0, 2.0, 0.1), P(0, 2.4, 0.1), 0.008, IRON, 3); }
      block(w, d, 1.0); break;
    }
    case 'cart': { // hand cart from the childhood years
      rb('wood', -0.75, 0.72, -1.3, 0.75, 0.82, 1.3, 0x8a5e36); for (const s of [-1, 1]) { rb('wood', s * 0.75 - 0.03, 0.82, -1.3, s * 0.75 + 0.03, 1.05, 1.3, 0x74502e); wheel(s * 0.85, 0.52, 0.1, 0.52, 0.035, true); D.rod('wood', P(s * 0.6, 0.76, 1.2), P(s * 0.5, 0.95, 2.1), 0.035, WOOD); } D.rod('wood', P(-0.5, 0.95, 2.1), P(0.5, 0.95, 2.1), 0.03, WOOD);
      for (let i = 0; i < 3; i++) { const o = P(-0.3 + (i % 2) * 0.5, 0.82, -0.8 + i * 0.7); D.lathe('cloth', o[0], o[1], o[2], [[0.24, 0], [0.32, 0.18], [0.26, 0.42], [0.08, 0.52], [0.12, 0.6]], 0xc4a878, 9); }
      block(0.9, 1.4, 1.1); break;
    }
    case 'sacks': for (let i = 0; i < 4; i++) { const o = P(-0.5 + (i % 2) * 0.55, i > 2 ? 0.42 : 0, (i >> 1) * 0.5 - 0.3); D.lathe('cloth', o[0], o[1], o[2], [[0.2, 0], [0.31, 0.16], [0.27, 0.44], [0.08, 0.56], [0.13, 0.64]], rng.pick([0xc4a878, 0xb89a68, 0xd0b890]), 9, 0.7); } rb('wood', 0.45, 0, -0.35, 1.0, 0.5, 0.25, 0x86603a); block(0.8, 0.55, 0.75); break;
    case 'pots': for (let i = 0; i < 4; i++) { const k = rng.range(0.7, 1.15), o = P(-0.35 + (i % 2) * 0.55, 0, (i >> 1) * 0.5 - 0.25); D.lathe('clay', o[0], o[1], o[2], [[0.12 * k, 0], [0.25 * k, 0.16 * k], [0.24 * k, 0.32 * k], [0.12 * k, 0.44 * k], [0.16 * k, 0.5 * k]], rng.pick([0xb5623a, 0x9c4f2e, 0xc97a4a]), 12, 0.7); } block(0.6, 0.5, 0.45); break;
    case 'charpai': { for (const a of [-0.45, 0.45]) for (const q of [-0.95, 0.95]) D.rod('wood', P(a, 0, q), P(a, 0.5, q), 0.045, WOOD, 6); for (const a of [-0.45, 0.45]) D.rod('wood', P(a, 0.42, -0.95), P(a, 0.42, 0.95), 0.035, WOOD); for (const q of [-0.95, 0.95]) D.rod('wood', P(-0.45, 0.42, q), P(0.45, 0.42, q), 0.035, WOOD); for (let i = 0; i < 10; i++) { const q = -0.9 + i * 0.18; D.poly('cloth', [P(-0.44, 0.43, q + 0.15), P(0.44, 0.43, q + 0.15), P(0.44, 0.43, q), P(-0.44, 0.43, q)], [0, 1, 0], i % 2 ? 0xd8c49a : 0xb84a2e); } block(0.45, 0.95, 0.45); break; }
    case 'tree': tree(out, x, y, z, rng, 1.25); { const r = 1.1; out.shell.lathe('stone', x, y - 0.3, z, [[r, 0], [r, 0.75], [r - 0.2, 0.75], [r - 0.2, 0.6], [0, 0.6]], SAND, 14, 0.7); solid(out, x - r * 0.88, y - 1, z - r * 0.88, x + r * 0.88, y + 0.45, z + r * 0.88, true); } break;
    case 'lamp': D.lathe('metal', x, y, z, [[0.13, 0], [0.07, 0.2], [0.045, 0.5], [0.04, 3.1], [0.08, 3.2]], IRON, 8); D.lathe('glow', x, y + 3.2, z, [[0.08, 0], [0.16, 0.12], [0.14, 0.34], [0.05, 0.4]], era ? 0xffd48a : 0xf0a04a, 8); D.lathe('metal', x, y + 3.6, z, [[0.2, 0], [0.1, 0.12], [0.02, 0.24], [0, 0.3]], IRON, 8); solid(out, x - 0.07, y - 1, z - 0.07, x + 0.07, y + 3.2, z + 0.07, true); break;
    case 'brazier': for (let i = 0; i < 3; i++) { const a = i * 2.094; D.rod('metal', [x + Math.sin(a) * 0.27, y, z + Math.cos(a) * 0.27], [x + Math.sin(a) * 0.17, y + 0.42, z + Math.cos(a) * 0.17], 0.018, IRON, 5); } D.lathe('metal', x, y + 0.36, z, [[0, 0], [0.16, 0.02], [0.27, 0.12], [0.31, 0.26], [0.28, 0.26], [0.2, 0.14], [0, 0.12]], IRON, 14); for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed; D.rod('wood', [x + Math.sin(a) * 0.24, y + 0.52, z + Math.cos(a) * 0.24], [x - Math.sin(a) * 0.08, y + 0.66, z - Math.cos(a) * 0.08], 0.035, i % 2 ? 0x2c211b : 0x4a3324, 6); } solid(out, x - 0.26, y - 1, z - 0.26, x + 0.26, y + 0.62, z + 0.26, true); break;
    case 'bunting': case 'wires': {
      const span = 6.1, h = 6.2, N = 14, f = (k) => [x - span + (k / N) * span * 2, y + h - 1.0 * Math.sin((k / N) * Math.PI), z + (type === 'wires' ? 0.6 : 0) * Math.sin(k)];
      for (let k = 0; k < N; k++) { const a = f(k), b = f(k + 1); D.rod('dark', a, b, 0.012, type === 'wires' ? 0x1c1a19 : 0xcbb890, 3); if (type === 'bunting') D.poly('cloth', [[a[0] + 0.06, a[1], a[2]], [(a[0] + b[0]) / 2, a[1] - 0.5, a[2]], [b[0] - 0.06, b[1], b[2]]], [0, 0, 1], DYES[(k + seed) % DYES.length]); else { D.rod('dark', [a[0], a[1] + 0.35, a[2] + 0.4], [b[0], b[1] + 0.3, b[2] + 0.4], 0.01, 0x1c1a19, 3); if (k % 2) D.lathe('glow', a[0], a[1] - 0.14, a[2], [[0, 0], [0.045, 0.03], [0.045, 0.08], [0, 0.13]], [0xffc873, 0xff9a5a, 0xffe2a0][k % 3], 6); } }
    }
  }
}

// ------------------------------------------------------------------ city wall
function cityWall(out, ci, cj, era) {
  const x0 = ci * CHUNK, z0 = cj * CHUNK, x1 = x0 + CHUNK, z1 = z0 + CHUNK, a = HALF, t = 5, H = 11, S = out.shell;
  /* a stretch of wall, on the plan, set down along the curve it follows */
  const seg = (sx0, sz0, sx1, sz1, horiz) => {
    const u0 = horiz ? sx0 : sz0, u1 = horiz ? sx1 : sz1, mid = horiz ? (sz0 + sz1) / 2 : (sx0 + sx1) / 2, n = Math.max(1, Math.round((u1 - u0) / 5)), at = (u) => (horiz ? bend(u, mid) : bend(mid, u));
    for (let i = 0; i < n; i++) { const p = at(u0 + ((u1 - u0) * i) / n), q = at(u0 + ((u1 - u0) * (i + 1)) / n), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; if (x < x0 || x >= x1 || z < z0 || z >= z1) continue; const l = Math.hypot(q.x - p.x, q.z - p.z) / 2, e = i && i < n - 1 ? l + 0.35 : l + 0.02;
      turned(out, { x, y: 0, z, yaw: Math.atan2(q.x - p.x, q.z - p.z), low: -99 }, () => { const [lo, hi] = lowest(-2.5, 2.5, -l, l); S.box('stone', -2.5, lo - 2, -e, 2.5, hi + H, e, SAND, { ao: 0.6 }); solid(out, -2.5, lo - 4, -e, 2.5, hi + H + 1.4, e); out.boxes.at(-1).sheer = true; for (let u = -l + 0.4; u < l - 0.4; u += 2) for (const f of [-2.5, 1.9]) S.box('stone', f, hi + H, u, f + 0.6, hi + H + 1.2, u + 1.2, SAND); }); }
  };
  const m = era ? 9 : 0; for (const z of [-a - t, a]) { seg(-a - t, z, -m, z + t, true); seg(m, z, a + t, z + t, true); } seg(-a - t, -a, -a, era ? -GATE.z1 : a, false); if (era) seg(-a - t, -GATE.z0, -a, a, false); seg(a, -a, a + t, GATE.z0, false); seg(a, GATE.z1, a + t, a, false); if (ci === 4 && cj === 0) eastGate(out, era); if (era && ci === -5 && cj === -1) turned(out, { x: 0, y: lieOf(-179, -GATE.z) - lieOf(179, GATE.z), z: 0, yaw: Math.PI, low: -9 }, () => eastGate(out, era, lieOf(179, GATE.z)));
  for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) for (const horiz of [true, false]) {
    const c = k * 44, { x: bx, z: bz } = bend(horiz ? c : s * (a + 1), horiz ? s * (a + 1) : c);
    if (horiz && k === 0) { if (bx >= x0 && bx < x1 && bz >= z0 && bz < z1) (era ? open : gate)(out, s, a); continue; } if (!horiz && s < 0 && era && Math.abs(c + GATE.z) < 8) continue;
    if (bx < x0 || bx >= x1 || bz < z0 || bz >= z1) continue;
    const y = groundHeight(bx, bz); S.lathe('stone', bx, y - 2, bz, [[4.4, 0], [3.8, 5], [3.6, 15], [4.1, 15.4], [4.1, 16.6], [3.6, 16.6]], mul(SAND, 0.96), 16, 0.6); S.lathe('plaster', bx, y + 14.4, bz, [[2.4, 0], [2.6, 0.6], [2.1, 1.9], [0.8, 3], [0.15, 3.5], [0, 4.4]], 0xd8b88c, 14); solid(out, bx - 3.1, y - 4, bz - 3.1, bx + 3.1, y + 15, bz + 3.1); out.boxes.at(-1).sheer = true;
  }
}
/** The way to the city. In the early years nobody has any business out there, and the leaves are shut. */
function eastGate(out, era, sill) {
  const { x0, x1, z0, z1, z } = GATE, y = sill ?? groundHeight(x0 - 1, z), S = out.shell, D = out.detail, w = new Wall(S, 'W', x0, x1, z0 - 1, z1 + 1), H = 11.4, high = 7.6; S.box('stone', x0, y + high, z0 - 0.02, x1, y + H, z1 + 0.02, 0xd2a578, { skip: '' }); solid(out, x0, y + high, z0, x1, y + H + 1.4, z1); out.boxes.at(-1).sheer = true;
  w.gateway(w.len / 2, y, 6.6, high - 0.2, x1 - x0, { hex: 0xd2a578, frame: TRIM, border: 0.55, depth: 0.3 }); for (const a of [z0 - 0.02, z1 - 0.18]) { S.box('stone', x0, y - 1, a, x1, y + high, a + 0.2, 0xcfa074, { skip: '' }); solid(out, x0, y - 2, a - 0.3, x1, y + high, a + 0.5); out.boxes.at(-1).sheer = true; } for (const q of [z0 + 1.2, z, z1 - 1.2]) chhatri(out, x0 + 2.5, y + H, q, 0.8, TRIM, 0xd8b88c);
  if (era) { for (const s of [-1, 1]) { const q = z + s * 3.25; D.box('wood', x0 + 1.2, y, q - 0.09, x0 + 4.2, y + 5.6, q + 0.09, 0x6a3f22, { skip: '' }); for (let i = 0; i < 4; i++) D.box('metal', x0 + 1.2, y + 0.8 + i * 1.4, q - 0.12, x0 + 4.2, y + 0.95 + i * 1.4, q + 0.12, 0x7a6a4a, { skip: '' }); } return; }
  for (const s of [-1, 1]) { D.box('wood', x0 + 2, y, Math.min(z, z + s * 3.3), x0 + 2.25, y + high - 0.5, Math.max(z, z + s * 3.3), 0x6a3f22, { skip: '' }); for (let i = 0; i < 4; i++) D.box('metal', x0 + 1.95, y + 0.8 + i * 1.5, Math.min(z, z + s * 3.3), x0 + 2.3, y + 0.98 + i * 1.5, Math.max(z, z + s * 3.3), 0x7a6a4a, { skip: '' }); } solid(out, x0 + 1.8, y - 2, z0, x0 + 2.4, y + high, z1); out.boxes.at(-1).sheer = true;
}
/** The great gates once the years have passed: open, with the town grown out through them. */
function open(out, s, a) {
  const S = out.shell, z = s * a, y = groundHeight(0, z - s * 2), w = new Wall(S, s > 0 ? 'N' : 'S', -9, 9, s > 0 ? z - 2.2 : z - 5.3, s > 0 ? z + 5.3 : z + 2.2), z0 = Math.min(z - s * 2.2, z + s * 5.3), z1 = Math.max(z - s * 2.2, z + s * 5.3), hex = 0xd2a578, h = 9.4;
  for (const k of [-1, 1]) { S.box('stone', Math.min(k * 9, k * 3.5), y - 2, z0, Math.max(k * 9, k * 3.5), y + h, z1, hex, { ao: 0.6 }); solid(out, Math.min(k * 9, k * 3.5), y - 4, z0, Math.max(k * 9, k * 3.5), y + h, z1); out.boxes.at(-1).sheer = true; const q = out.detail; q.box('wood', Math.min(k * 3.4, k * 3.2), y, z - s * 1.9, Math.max(k * 3.4, k * 3.2), y + 7.4, z + s * 1.3, 0x6a3f22, { skip: '' }); } S.box('stone', -9, y + h, z0, 9, y + 15, z1, hex, { skip: '' }); solid(out, -9, y + h, z0, 9, y + 16, z1); out.boxes.at(-1).sheer = true;
  w.gateway(9, y, 6.9, h - 0.15, 7.5, { hex, frame: TRIM, border: 0.7, depth: 0.3 }); for (const u of [2.2, 15.8]) for (const v of [4.5, 9.9]) w.arch(u, y + v, 1.3, 2.4, { frame: TRIM, depth: 0.2, border: 0.25, mat: 'stone' }); w.box('stone', -0.3, 18.3, y + 13, y + 13.4, 0, 0.5, TRIM, { skip: '' }); for (const x of [-6.5, 0, 6.5]) chhatri(out, x, y + 15, z + s * 1.4, x ? 1.0 : 1.4, TRIM, 0xd8b88c);
  out.signs.push({ text: s > 0 ? 'SAMUDRA DARWAZA' : 'PAHAD DARWAZA', at: w.at(9, y + 11.4, 0.1), n: w.n, w: 7, h: 1, bg: '#4a2352', fg: '#f4e3bd' });
}
/** The great gates of the early years: shut, and nobody remembers them open. */
function gate(out, s, a) {
  const S = out.shell, z = s * a, y = groundHeight(0, z - s * 2), w = new Wall(S, s > 0 ? 'N' : 'S', -9, 9, s > 0 ? z - 2.2 : z - 1, s > 0 ? z + 1 : z + 2.2); S.box('stone', -9, y - 2, Math.min(z - s * 2.2, z + s), 9, y + 15, Math.max(z - s * 2.2, z + s), 0xd2a578, { ao: 0.6 }); solid(out, -9, y - 4, Math.min(z - s * 2.2, z + s), 9, y + 16, Math.max(z - s * 2.2, z + s)); out.boxes.at(-1).sheer = true;
  w.arch(9, y, 6.4, 9.4, { panel: 'wood', panelHex: 0x6a3f22, frame: TRIM, depth: 0.5, border: 0.9, mat: 'stone', cusps: 3 });
  for (let i = -5; i <= 5; i++) for (let j = 0; j < 6; j++) if (Math.abs(i) > 0) w.b.lathe('metal', ...w.at(9 + i * 0.52, y + 0.9 + j * 1.0, 0.03), [[0.1, -0.09], [0.12, 0], [0.1, 0.09]], 0x7a6a4a, 6); w.box('dark', 8.96, 9.04, y, y + 9, 0.02, 0.05, 0x1a120c);
  for (const u of [2.2, 15.8]) for (const v of [4.5, 9]) w.arch(u, y + v, 1.3, 2.4, { frame: TRIM, depth: 0.2, border: 0.25, mat: 'stone' }); w.box('stone', -0.3, 18.3, y + 13, y + 13.4, 0, 0.5, TRIM, { skip: '' }); for (let u = 0.4; u < 18; u += 1.6) w.box('stone', u, u + 0.9, y + 15, y + 16.1, -0.6, 0, 0xd2a578);
  for (const x of [-6.5, 0, 6.5]) chhatri(out, x, y + 15, z - s * 0.6, x ? 1.0 : 1.4, TRIM, 0xd8b88c);
}

// ------------------------------------------------------------------ the stepwell
function stepwell(out, ci, cj, era) {
  // Built once, by whichever of the four middle chunks contains each piece, so it streams like everything else.
  const cx0 = ci * CHUNK, cz0 = cj * CHUNK, mine = (x, z) => x >= cx0 && x < cx0 + CHUNK && z >= cz0 && z < cz0 + CHUNK, S = out.shell, D = out.detail;
  const block = (x0, y0, z0, x1, y1, z1, hex = SAND, o) => { // split along the chunk seams
    for (const [a, b] of [[Math.max(x0, cx0), Math.min(x1, cx0 + CHUNK)]]) for (const [c, d] of [[Math.max(z0, cz0), Math.min(z1, cz0 + CHUNK)]]) if (b - a > 0.001 && d - c > 0.001) { S.box('stone', a, y0, c, b, y1, d, hex, o); solid(out, a, y0, c, b, y1, d); } };
  const { x0, x1, z0, z1, depth, stairHalf: sh } = WELL, bottom = -depth;
  // Floor and retaining walls. The walls are single faces looking inward.
  const f0 = Math.max(x0, cx0), f1 = Math.min(x1, cx0 + CHUNK), g0 = Math.max(z0, cz0), g1 = Math.min(z1, cz0 + CHUNK);
  if (f1 > f0 && g1 > g0) S.poly('stone', [[f0, bottom, g1], [f1, bottom, g1], [f1, bottom, g0], [f0, bottom, g0]], [0, 1, 0], 0x9a8468, 0.75);
  for (const [x, s] of [[x0, 1], [x1, -1]]) if (x >= cx0 && x <= cx0 + CHUNK && (s > 0 ? cx0 < 0 : cx0 >= 0)) S.poly('stone', s > 0 ? [[x, bottom, g1], [x, bottom, g0], [x, 0, g0], [x, 0, g1]] : [[x, bottom, g0], [x, bottom, g1], [x, 0, g1], [x, 0, g0]], [s, 0, 0], SAND, [0.45, 0.45, 1, 1]);
  if (cz0 < 0) { // with the doorway cut through it
    const h = DOOR.half, up = bottom + DOOR.high, face = (a, b, lo, hi) => { a = Math.max(a, f0); b = Math.min(b, f1); const k = (y) => 0.45 + (0.55 * (y - bottom)) / depth; if (b > a) S.poly('stone', [[a, lo, z0], [b, lo, z0], [b, hi, z0], [a, hi, z0]], [0, 0, 1], SAND, [k(lo), k(lo), k(hi), k(hi)]); }; face(x0, -h, bottom, 0); face(h, x1, bottom, 0); face(-h, h, up, 0);
  }
  else S.poly('stone', [[f1, bottom, z1], [f0, bottom, z1], [f0, 0, z1], [f1, 0, z1]], [0, 0, -1], SAND, [0.45, 0.45, 1, 1]);
  // Solid earth behind the walls, for collision.
  if (cz0 < 0) { solid(out, x0 - 1, bottom - 2, z0 - 1, -DOOR.half, 0, z0); solid(out, DOOR.half, bottom - 2, z0 - 1, x1 + 1, 0, z0); solid(out, -DOOR.half, bottom + DOOR.high, z0 - 1, DOOR.half, 0, z0); } else solid(out, x0 - 1, bottom - 2, z1, x1 + 1, 0, z1 + 1);
  solid(out, ...(cx0 < 0 ? [x0 - 1, bottom - 2, z0, x0, 0, z1] : [x1, bottom - 2, z0, x1 + 1, 0, z1]));

  // The great stair: 48 steps in four flights with landings, heading north and down.
  let z = z1, y = 0; const landings = [];
  for (let fl = 0; fl < 4; fl++) { for (let i = 0; i < 12; i++) { y -= 0.25; block(-sh, bottom - 0.1, z - 0.42, sh, y, z, i % 2 ? SAND : mul(SAND, 0.94), { ao: 0.75, skip: 'bs' }); z -= 0.42; } if (fl < 3) { block(-sh, bottom - 0.1, z - 2.4, sh, y, z, mul(SAND, 1.04), { skip: 'bs' }); landings.push([z - 1.2, y]); z -= 2.4; } }
  // Terraces down both sides.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const inner = sh + i * 1.15, outer = i === 4 ? x1 : sh + (i + 1) * 1.15, ty = bottom + (i + 1) * 2.4, a = s < 0 ? -outer : inner, b = s < 0 ? -inner : outer;
    block(a, bottom - 0.1, z0, b, ty, z1, i % 2 ? SAND : mul(SAND, 1.05), { ao: 0.5 });
    // Triangular step pattern and lamp niches on each riser.
    const w = new Wall(D, s < 0 ? 'E' : 'W', a, b, z0, z1); for (let k = 0; k < 9; k++) { const u = 2 + k * 4, p = w.at(u, 0, 0); if (!mine(p[0], p[2])) continue; w.arch(u, ty - 1.75, 0.62, 1.05, { panel: k % 3 === i % 3 ? 'glow' : 'dark', panelHex: k % 3 === i % 3 ? 0xb5601e : 0x2a1d14, frame: TRIM, depth: 0.07, border: 0.09, mat: 'stone' }); for (let q = 0; q < 4; q++) { w.box('stone', u + 1.0 + q * 0.24, u + 3.0 - q * 0.24, ty - 2.1 + q * 0.42, ty - 1.68 + q * 0.42, 0, 0.26 - q * 0.05, mul(SAND, 0.92 + q * 0.05), { skip: '' }); } }
  }
  // Pillared pavilions bridging the stair.
  landings.forEach(([lz, ly], k) => {
    const roofY = k === 0 ? 0.32 : -0.1 - k * 2.4 + 2.4 * 0.0 - 0.2, bw = 1.15; if (k === 0) { block(-x1, -0.35, lz - bw, x1, roofY, lz + bw, TRIM, { skip: '', ao: 0.9 }); } else block(-sh - 1.2 * (k === 1 ? 4 : 3), roofY - 0.35, lz - bw, sh + 1.2 * (k === 1 ? 4 : 3), roofY, lz + bw, TRIM, { skip: '', ao: 0.9 });
    for (const px of [-3.7, -1.5, 1.5, 3.7]) for (const pz of [-0.85, 0.85]) if (mine(px, lz + pz)) { const h = roofY - 0.35 - ly; S.lathe('stone', px, ly, lz + pz, [[0.3, 0], [0.3, 0.22], [0.2, 0.32], [0.17, h * 0.5], [0.22, h * 0.52], [0.17, h * 0.55], [0.17, h - 0.4], [0.34, h - 0.05], [0.34, h]], TRIM, 10, 0.7); solid(out, px - 0.2, ly, lz + pz - 0.2, px + 0.2, ly + h, lz + pz + 0.2, true); }
  });
  if (mine(-1, landings[0][0])) for (const px of [-8, 8]) if (mine(px, landings[0][0])) chhatri(out, px, 0.32, landings[0][0], 0.85, TRIM, 0xd8b88c);
  if (mine(8, landings[0][0])) chhatri(out, 8, 0.32, landings[0][0], 0.85, TRIM, 0xd8b88c);

  // The way into the wall at the bottom. The leaves that close it are not part of the ground: they move.
  if (cz0 < 0 && cx0 < 0) new Wall(D, 'S', -sh, sh, z0 - 1, z0).gateway(sh, bottom, DOOR.half * 2, DOOR.high, 1, { hex: mul(SAND, 0.75), frame: TRIM, border: 0.5, depth: 0.3 });
  // Kerb wall round the top, one gateway on the south side, and its iron grille.
  const ph = 0.95, gapHalf = 1.5; for (const [a, b, c, d] of [[x0 - 0.5, z0 - 0.5, x1 + 0.5, z0], [x0 - 0.5, z0, x0, z1], [x1, z0, x1 + 0.5, z1], [x0 - 0.5, z1, -gapHalf, z1 + 0.5], [gapHalf, z1, x1 + 0.5, z1 + 0.5]]) { block(a, -0.4, b, c, ph, d, SAND); block(a - 0.06, ph, b - 0.06, c + 0.06, ph + 0.1, d + 0.06, TRIM); }
  for (const s of [-1, 1]) { block(s < 0 ? -gapHalf - 0.6 : gapHalf, -0.4, z1 - 0.1, s < 0 ? -gapHalf : gapHalf + 0.6, 3.1, z1 + 0.6, TRIM); } block(-gapHalf - 0.6, 3.1, z1 - 0.1, gapHalf + 0.6, 3.5, z1 + 0.6, TRIM, { skip: '' });
  if (mine(0, z1 + 0.25)) { const w = z1 + 0.25; S.lathe('plaster', 0, 3.5, w, [[0.34, 0], [0.36, 0.12], [0.3, 0.34], [0.12, 0.52], [0.04, 0.62], [0, 0.85]], 0xd8b88c, 12);
    for (const s of [-1, 1]) for (let i = 0; i <= 7; i++) { const t = (i / 7) * (gapHalf - 0.03), p = era ? [s * gapHalf, w - 0.35 - t] : [s * t, w], next = era ? [s * gapHalf, w - 0.35 - Math.min(gapHalf, t + 0.21)] : [s * Math.min(gapHalf, t + 0.21), w]; D.rod('metal', [p[0], 0.05, p[1]], [p[0], 2.7, p[1]], 0.022, IRON, 6); for (const h of [0.3, 1.4, 2.5]) if (i < 7) D.rod('metal', [p[0], h, p[1]], [next[0], h, next[1]], 0.028, IRON, 5); } }
  // Two worn posts in the open gateway: room for a person or a motorbike, not for a car.
  if (era && cz0 >= 0) for (const px of [-0.6, 0.6]) if (mine(px, z1 + 1.1)) { S.lathe('stone', px, -0.1, z1 + 1.1, [[0.15, 0], [0.12, 0.15], [0.11, 0.7], [0.15, 0.78], [0.13, 0.9], [0, 0.98]], TRIM, 12, 0.7); solid(out, px - 0.11, -1, z1 + 0.99, px + 0.11, 0.95, z1 + 1.21, true); }
  if (!era && cx0 < 0 ? cz0 >= 0 : !era && cz0 >= 0) solid(out, cx0 < 0 ? -gapHalf : 0, -1, z1 + 0.15, cx0 < 0 ? 0 : gapHalf, 3, z1 + 0.35, true);
}

// ------------------------------------------------------------------ the tank
/** A rain-fed tank with bathing steps on the south side and a pavilion standing in the water. All of it lies in one chunk. */
function tank(out) {
  const { x0, x1, z0, z1, depth, level, kerb } = TANK, S = out.shell, D = out.detail, lo = -depth, WET = 0x9c8a66, dark = [0.38, 0.38, 1, 1];
  S.poly('stone', [[x0, lo, z1], [x1, lo, z1], [x1, lo, z0], [x0, lo, z0]], [0, 1, 0], 0x6f7a60, 0.7);
  S.poly('stone', [[x0, lo, z1], [x0, lo, z0], [x0, 0, z0], [x0, 0, z1]], [1, 0, 0], WET, dark); S.poly('stone', [[x1, lo, z0], [x1, lo, z1], [x1, 0, z1], [x1, 0, z0]], [-1, 0, 0], WET, dark); S.poly('stone', [[x0, lo, z0], [x1, lo, z0], [x1, 0, z0], [x0, 0, z0]], [0, 0, 1], WET, dark);
  for (const [a, b, c, d] of [[x0 - 0.5, z0 - 0.5, x1 + 0.5, z0], [x0 - 0.5, z0, x0, z1], [x1, z0, x1 + 0.5, z1], [x0 - 0.5, z1, x1 + 0.5, z1 + 0.5]]) { S.box('stone', a, -0.4, b, c, kerb - 0.08, d, SAND); S.box('stone', a - 0.05, kerb - 0.08, b - 0.05, c + 0.05, kerb, d + 0.05, TRIM, { skip: '' }); solid(out, a, lo - 1, b, c, kerb, d); }
  for (let i = 0; i < 11; i++) { const y = -0.3 * i, z = z1 - i * 0.42; S.box('stone', x0, lo, z - 0.42, x1, y, z, i % 2 ? mul(SAND, 0.95) : SAND, { ao: 0.8, skip: 'bsew' }); solid(out, x0, lo - 1, z - 0.42, x1, y, z); }
  // Pavilion in the water, and four small ones on the corners.
  const cx = (x0 + x1) / 2, cz = -13.5, q = 1.9; S.box('stone', cx - q, lo, cz - q, cx + q, level + 0.3, cz + q, SAND, { ao: 0.4 }); S.box('stone', cx - q - 0.08, level + 0.22, cz - q - 0.08, cx + q + 0.08, level + 0.32, cz + q + 0.08, TRIM, { skip: '' }); solid(out, cx - q, lo - 1, cz - q, cx + q, level + 0.32, cz + q);
  chhatri(out, cx, level + 0.32, cz, 1.25, TRIM, 0xc98a5e); D.lathe('glow', cx, level + 2.2, cz, [[0, 0], [0.09, 0.05], [0.12, 0.2], [0.05, 0.34], [0, 0.36]], 0xffb84d, 10); D.rod('dark', [cx, level + 2.55, cz], [cx, level + 2.8, cz], 0.012, IRON);
  // The drowned arch in the north wall. It leaks the same teal light as the stepwell door.
  const w = new Wall(D, 'S', x0, x1, z0 - 1, z0), u = SHAFT.x - x0; w.arch(u, lo, 1.9, 2.3, { panel: 'glow', panelHex: 0x0f5a54, frame: TRIM, depth: 0.16, border: 0.24, mat: 'stone', cusps: 3 }); for (let i = -3; i <= 3; i++) w.box('dark', u + i * 0.27 - 0.02, u + i * 0.27 + 0.02, lo, lo + 2.2 - Math.abs(i) * 0.24, 0.05, 0.09, IRON);
  for (const s of [-1, 1]) for (const k of [0.3, 0.62]) { const v = new Wall(D, s < 0 ? 'E' : 'W', s < 0 ? x0 - 1 : x1, s < 0 ? x0 : x1 + 1, z0, z1), m = v.len * k; v.arch(s < 0 ? v.len - m : m, lo + 1.1, 0.6, 0.95, { panel: 'glow', panelHex: 0x7a4a18, frame: TRIM, depth: 0.06, border: 0.09, mat: 'stone' }); }
  const p = S.part('water'), n = 6, b = p.pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * j) / n; p.pos.push(x, level, z); p.nor.push(0, 1, 0); p.uv.push(x, z); p.col.push(1, 1, 1); if (i < n && j < n) { const k = b + j * (n + 1) + i; p.idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
}

/** A low carved gate across an alley. People stoop through it, a small child walks straight in, and a climber can go over. */
function lowGate(out, { x, z, half, axis }) {
  const S = out.shell, along = axis === 'z', d = 0.28, h = half + 0.04, [lo, hi] = along ? lowest(x - h, x + h, z - d, z + d) : lowest(x - d, x + d, z - h, z + h), door = 0.62, sill = hi + 1.32, top = hi + 2.9;
  const bar = (u0, u1, y0, y1, e = 0, hex = 0xd6b487, o) => { const r = along ? [x + u0, z - d - e, x + u1, z + d + e] : [x - d - e, z + u0, x + d + e, z + u1]; S.box('stone', r[0], y0, r[1], r[2], y1, r[3], hex, o); return r; };
  for (const [a, b] of [[-h, -door], [door, h]]) { const r = bar(a, b, lo - 0.4, top); solid(out, r[0], lo - 2, r[1], r[2], top, r[3]); }
  const r = bar(-door, door, sill, top, 0, 0xd6b487, { skip: '', ao: 0.55 }); solid(out, r[0], sill, r[1], r[2], top, r[3]);
  bar(-door - 0.16, door + 0.16, sill - 0.04, sill + 0.14, 0.05, TRIM, { skip: '' }); for (const s of [-1, 1]) bar(s < 0 ? -door - 0.16 : door, s < 0 ? -door : door + 0.16, lo - 0.3, sill - 0.04, 0.05, TRIM); bar(-h, h, top, top + 0.1, 0.07, TRIM, { skip: '' });
}

MAKERS.fill = () => { MAKERS.fill = null; Object.assign(MAKERS, { groundHeight: (x, z, y) => groundHeight(x, z, y), bend, swing, turned, taken, turnBox, house, prop, tree, solid, facade, flats, office, lamp }); };
