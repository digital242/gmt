// The rest of Neeche: what lies up the river, behind the gate the song comes through. Pure data and functions: no rendering, no DOM.
// Same coordinates as everything else (x east, z south, y up). Four caverns, joined by water and by lanes cut in the rock:
//   Rang Bazaar, where debts are bought and sold under neon; Jhoola, a pit with a town hung on its walls; the black docks;
//   and the palace, which looks at all of it across a moat.
import { hash2, makeRng } from '../core/math.js';
import { DEEP } from './deep-state.js';
import { DECKS3, FLIGHTS3, LAMPS3, POOL, housed, roomName } from './palace-plan.js';

export const Y = -54, WATER = -56, BED = -61, FLOOR = 3, STEP = 0.42, SOUTH = -132;
/** Where the new places begin. North of this line belowGround and its friends hand over to the ones here. */
export const isDeep = (x, z) => z < SOUTH;
const box = (x0, x1, z0, z1, more) => ({ x0, x1, z0, z1, ...more });
export const within = (r, x, z, e = 0) => x > r.x0 - e && x < r.x1 + e && z > r.z0 - e && z < r.z1 + e;

// ---------------------------------------------------------------- the hollow places in the rock
const vault = (crown, edge, p = 4) => (r, x, z) => { const a = Math.abs((x - (r.x0 + r.x1) / 2) / ((r.x1 - r.x0) / 2 + 1.5)), b = Math.abs((z - (r.z0 + r.z1) / 2) / ((r.z1 - r.z0) / 2 + 1.5)), L = Math.min(0.999, Math.pow(a ** p + b ** p, 1 / p)); return edge + (crown - edge) * Math.pow(1 - L ** 3, 0.42) - 2 * hash2(Math.floor(x / 3), Math.floor(z / 3), 9) ** 3; };
const flat = (y) => (r, x, z) => y - 0.5 * hash2(Math.floor(x / 2), Math.floor(z / 2), 9);
export const J = { x: -148, z: -294, half: 36, rim: 24, pool: 20, water: -92.5, bed: -98, y: [-92, -82.5, -73, -63.5, -54, -44.5, -35, -25.5] };
export const VOIDS = [
  { id: 'throat a', ...box(-6, 8, -159, SOUTH), over: flat(-41) }, { id: 'throat b', ...box(-30, 8, -172, -159), over: flat(-43.5) }, { id: 'throat c', ...box(-30, -13, -202, -172), over: flat(-44) },
  { id: 'bazaar', ...box(-78, 78, -324, -202), over: vault(-20, -35) },
  { id: 'east cut', ...box(78, 96, -272, -255), over: flat(-45) }, { id: 'docks', ...box(96, 214, -338, -204), over: vault(-22, -38) },
  { id: 'west cut', ...box(-112, -78, -297, -289), over: flat(-48) }, { id: 'jhoola', ...box(J.x - J.half, J.x + J.half, J.z - J.half, J.z + J.half), over: vault(-15.5, -17, 8) },
  { id: 'north a', ...box(-30, -12, -346, -324), over: flat(-44) }, { id: 'north b', ...box(-48, -12, -360, -346), over: flat(-44) }, { id: 'north c', ...box(-48, -30, -380, -360), over: flat(-43) },
  { id: 'palace', ...box(-76, 76, -488, -380), over: ((v) => (r, x, z) => (z < -463 ? -14.7 : v(r, x, z)))(vault(-9.5 - 6, -26, 5)) },
];
export const voidAt = (x, z) => { for (const v of VOIDS) if (x >= v.x0 && x <= v.x1 && z >= v.z0 && z <= v.z1) return v; return null; };
export const deepRoof = (x, z) => { const v = voidAt(x, z); return v ? Math.min(-14.6, v.over(v, x, z)) : -300; };

// ---------------------------------------------------------------- water
/** The river, cut square into the floor. It comes from the moat, runs through the bazaar, and sends one arm to the docks. */
export const RIVER = [box(-4, 4, -168, -131), box(-27, 4, -168, -160), box(-27, -19, -357, -160), box(-44, -19, -357, -349), box(-44, -36, -393, -357), box(-19, 111, -268, -260)];
export const LAKE2 = box(110, 214, -326, -204), MOAT = box(-76, 76, -434, -392);
/** Dry places standing in water. */
export const PIERS = [box(110, 138, -232, -228.4), box(110, 146, -292, -288.4), box(110, 130, -315, -311.4), box(168, 171.6, -326, -302)].map((r) => ({ ...r, y: -54.5 }));
export const ISLES = [box(172, 186, -258, -244, { y: -54.4 }), box(186, 206, -304, -288, { y: -55.2 }), box(205, 214, -282, -262, { y: -55 })];
export const LIGHT = { x: 179, z: -251 }, FAR = { x: 209, z: -272 }, RUIN = { x: 196, z: -296 };
/** The long bridge to the palace. Boats go through under the middle of it. */
export const CAUSEY = { ...box(-4, 4, -434, -392), y: Y, gap: [-419, -407] };
const hollow = [...RIVER, LAKE2, MOAT];
export const wet = (x, z) => hollow.some((r) => within(r, x, z));
const pit = (x, z) => Math.max(Math.abs(x - J.x), Math.abs(z - J.z));
export const PALACE = { x: 0, z: -462, y: -46, steps: { z0: -445.3, z1: -436, half: 16 }, terrace: -434, half: 58, top: -19, door: { half: 3, high: 9 }, window: { y: -27.5 } };
export function deepGround(x, z) {
  const v = voidAt(x, z); if (!v) return Y; if (v.id === 'jhoola') return pit(x, z) < J.pool ? J.bed : J.y[0]; if (v.id === 'palace') { if (z < PALACE.steps.z0) return within(POOL, x, z) ? POOL.bed : PALACE.y; if (within(CAUSEY, x, z) && !(z > CAUSEY.gap[0] && z < CAUSEY.gap[1])) return Y; }
  for (const r of ISLES) if (within(r, x, z)) return r.y; if (within(LAKE2, x, z)) return -64; if (wet(x, z)) return BED; return Y;
}
export function deepWater(x, z) { const v = voidAt(x, z); if (!v) return -Infinity; if (v.id === 'jhoola') return pit(x, z) < J.pool ? J.water : -Infinity; if (v.id === 'palace' && within(POOL, x, z)) return DEEP.pool; return wet(x, z) ? WATER : -Infinity; }

// ---------------------------------------------------------------- floors
/** A rectangle with other rectangles cut out of it, as a list of rectangles. */
export function carve(r, holes) { let list = [r]; for (const h of holes) list = list.flatMap((q) => { if (h.x0 >= q.x1 || h.x1 <= q.x0 || h.z0 >= q.z1 || h.z1 <= q.z0) return [q]; const out = [], z0 = Math.max(q.z0, h.z0), z1 = Math.min(q.z1, h.z1); if (h.z0 > q.z0) out.push({ ...q, z1: h.z0 }); if (h.z1 < q.z1) out.push({ ...q, z0: h.z1 }); if (h.x0 > q.x0) out.push({ ...q, z0, z1, x1: h.x0 }); if (h.x1 < q.x1) out.push({ ...q, z0, z1, x0: h.x1 }); return out; }); return list; }
/** Every level floor: what is drawn, and what is stood on. down: how far the block reaches. */
export const SLABS = [];
for (const v of VOIDS) if (v.id !== 'jhoola') { const cuts = [...hollow, ...(v.id === 'palace' ? [box(-80, 80, -490, PALACE.steps.z0)] : [])]; for (const r of carve(box(v.x0, v.x1, v.z0, v.z1), cuts)) SLABS.push({ ...r, y: Y, down: BED - 1, tone: v.id === 'bazaar' ? 0 : v.id === 'docks' ? 1 : 2 }); }
for (const r of ISLES) SLABS.push({ ...r, down: -65, tone: 1 });
for (const r of carve(box(-76, 76, -488, PALACE.steps.z0), [POOL])) SLABS.push({ ...r, y: PALACE.y, down: -56, tone: 3 }); SLABS.push({ ...box(POOL.x0, POOL.x1, POOL.z0, POOL.z1), y: POOL.bed, down: -56, tone: 1 });
for (const r of carve(box(CAUSEY.x0, CAUSEY.x1, CAUSEY.z0, CAUSEY.z1), [box(-9, 9, ...CAUSEY.gap)])) SLABS.push({ ...r, y: Y, down: BED - 1, tone: 3 });
/** Thin decks with air or water under them. */
export const DECKS = [...PIERS.map((r) => ({ ...r, thick: 0.35, wood: true })), { ...box(-4, 4, ...CAUSEY.gap), y: Y, thick: 0.45 }, ...DECKS3];

/** Flights: where the first step starts, which way it climbs, how many, how high in all. half: half its width. */
export const STAIRS = [];
const flight = (x, z, dx, dz, n, from, to, half, more = {}) => STAIRS.push({ x, z, dx, dz, n, from, to, half, ...more });
/** Humped bridges, high enough for a boat. Each stands on its two banks with a flight on either side. */
export const HUMPS = [];
{
  const n = 6, up = 2.1, run = n * STEP, hump = (axis, a, b, at, half) => { HUMPS.push({ axis, a, b, at, half, y: Y + up }); if (axis === 'x') { flight(a - run, at, 1, 0, n, Y, Y + up, half); flight(b + run, at, -1, 0, n, Y, Y + up, half); } else { flight(at, a - run, 0, 1, n, Y, Y + up, half); flight(at, b + run, 0, -1, n, Y, Y + up, half); } };
  for (const z of [-213.4, -245.5, -293, -311]) hump('x', -27, -19, z, 1.7); for (const x of [12, 46, 107]) hump('z', -268, -260, x, x > 100 ? 1.5 : 1.7);
}
/** Steps down into the water, cut along the banks: the way out for a swimmer and the way in for a boat. side: which bank they lean on. */
export const LANDINGS = [[2.6, -147, 'z', -1, 'E'], [-20.4, -228, 'z', -1, 'E'], [-25.6, -276, 'z', -1, 'W'], [-20.4, -320, 'z', 1, 'E'], [24, -266.6, 'x', 1, 'N'], [66, -261.4, 'x', 1, 'S'], [-37.4, -368, 'z', -1, 'E'], [111.4, -246, 'z', 1, 'W'], [111.4, -300, 'z', -1, 'W'], [150, -324.6, 'x', 1, 'N'], [176, -242.6, 'x', 1, 'N'], [203.6, -272, 'z', -1, 'E'], [190, -286.6, 'x', 1, 'N']].map(([x, z, axis, dir, side], id) => ({ id, x, z, axis, dir, side, n: 9, rise: 0.4, half: 1.4 }));
flight(6.1, -136.4, 0, -1, 24, -46, Y, 1.35, { down: true });                               // from the terrace of Diya Ghat to the towpath
flight(0, PALACE.steps.z1, 0, -1, 22, Y, PALACE.y, PALACE.steps.half); STAIRS.push(...FLIGHTS3);
/** Bathing steps along the whole shore of the moat. */
export const KUND = { n: 14, rise: 0.28, z: MOAT.z1, spans: [[-34, -4.6], [4.6, 74]] };

// ---------------------------------------------------------------- Jhoola: ledges round a pit, one above the other
export const SIDES = { E: { face: 'W' }, W: { face: 'E' }, N: { face: 'S' }, S: { face: 'N' } };
export const spotJ = (side, l, u) => (side === 'E' ? [J.x + l, J.z + u] : side === 'W' ? [J.x - l, J.z + u] : side === 'N' ? [J.x + u, J.z - l] : [J.x + u, J.z + l]);
export const rectJ = (side, l0, l1, u0, u1) => { const a = spotJ(side, l0, u0), b = spotJ(side, l1, u1); return box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])); };
/** From each level to the next: on which side, and where along it. They hang on the inside of the walk. */
export const CLIMBS = ['E', 'N', 'W', 'S', 'E', 'N', 'W'].map((side, k) => ({ side, k, u: k % 2 ? -17 : 6, n: 26, from: J.y[k], to: J.y[k + 1] }));
export const LEDGES = []; J.y.slice(1).forEach((y, i) => { for (const s of ['E', 'W', 'N', 'S']) { const e = s === 'N' || s === 'S' ? J.half : J.rim; LEDGES.push({ ...rectJ(s, J.rim, J.half, -e, e), y, k: i + 1, side: s }); } });
/** Rope bridges to the mast in the middle, and on. */
export const ROPES = [[3, 'x'], [5, 'z'], [6, 'x']].map(([k, axis]) => ({ k, axis, y: J.y[k], half: 1.05 }));
export const MAST = { x: J.x, z: J.z, r: 1.3, half: 3.6 };
/** The basket: it hangs in the corner and stops at three of the ledges. */
export const BASKET = { x: J.x + 22.2, z: J.z + 22.2, half: 1.6, stops: [J.y[0], J.y[4], J.y[7]], speed: 4.2 };
export const ROPEHOUSE = { x: J.x, z: J.z + 30.5, y: J.y[7], bell: { x: J.x + 6, z: J.z + 26.2 } };

// ---------------------------------------------------------------- houses
const SKIN = [0x6f7a72, 0x8a6249, 0x7a4e3c, 0x587076, 0x9a7650, 0x6a5562, 0x8f8468, 0x4f6660];
export const HOUSES = [];
const add = (r, face, y, o) => { const id = HOUSES.length, rng = makeRng(id, 8, 163); let lo = 0; for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) lo = Math.min(lo, deepRoof(r.x0 + 0.1 + ((r.x1 - r.x0 - 0.2) * i) / 3, r.z0 + 0.1 + ((r.z1 - r.z0 - 0.2) * j) / 3)); const ns = face === 'N' || face === 'S'; HOUSES.push({ ...r, id: 900 + id, t: 2, y, face, side: '', cx: (r.x0 + r.x1) / 2, cz: (r.z0 + r.z1) / 2, u0: 0, u1: ns ? r.x1 - r.x0 : r.z1 - r.z0, l0: 0, skin: rng.pick(SKIN), floors: Math.max(1, Math.min(o.most ?? 9, Math.floor((lo - 2.6 - y) / FLOOR), rng.pick(o.floors))), shop: rng.chance(o.shop), dark: !!o.dark, zone: o.zone }); };
/** A terrace of houses with its front on the line f. from, to: along it. */
function row(face, f, d, from, to, o) { const rng = makeRng(Math.round(f * 3), Math.round(from), 77); for (let p = from; to - p > 3.2;) { let w = rng.range(5.2, 9); if (to - p - w < 4.4) w = to - p > 10.4 ? (to - p) / 2 : to - p; const d2 = d - rng.range(0, 0.5), q = p + w; add(face === 'N' ? box(p, q, f + d - d2, f + d) : face === 'S' ? box(p, q, f - d, f - d + d2) : face === 'E' ? box(f - d, f - d + d2, p, q) : box(f + d - d2, f + d, p, q), face, o.y ?? Y, o); p = q; } }
{
  const B = { zone: 'bazaar', floors: [1, 2, 2, 3, 3, 4, 5], shop: 0.82 }, X = [[-15, 10], [14, 44], [48, 77.4]], D = { ...B, dark: true, shop: 0.6 };
  for (const [a, b] of X) { row('N', -256, 9, a, b, B); row('S', -238, 9, a, b, B); row('N', -233, 8.5, a, b, B); row('S', -216, 8.5, a, b, B); row('N', -211, 8.4, a, b, B); }
  for (const [a, b] of X) { row('S', -272, 8, a, b, a > 47 ? D : B); row('N', -288, 8, a, b, a > 47 ? D : B); } row('S', -293, 8, 48, 77.4, D); row('N', -309, 8, 48, 77.4, D); row('S', -314, 9.4, 48, 77.4, D);
  for (const [a, b] of [[-323.4, -297.4], [-288.6, -248], [-243, -216], [-210.8, -202.6]]) { row('E', -31, 8.5, a, b, B); row('W', -48, 8.5, a, b, B); row('E', -53, 8.5, a, b, B); row('W', -70, 8.5, a, b, B); }
  const Q = { zone: 'docks', floors: [1, 2, 2, 3], shop: 0.4 }; row('E', 104, 7.6, -325.6, -272.4, Q); row('E', 104, 7.6, -255, -204.6, Q); row('S', -330, 7.6, 111, 213.4, Q);
  J.y.slice(0, 7).forEach((y, k) => { for (const s of ['E', 'W', 'N', 'S']) { const e = s === 'N' || s === 'S' ? 35.4 : 27.6, rng = makeRng(k, 'EWNS'.indexOf(s), 55), hole = k === 4 && s === 'E' ? [-5.4, 7.4] : [rng.range(-14, 4), 0]; if (k !== 4 || s !== 'E') hole[1] = hole[0] + rng.range(5, 9); for (const [a, b] of [[-e, hole[0]], [hole[1], e]]) { const from = s === 'E' || s === 'W' ? J.z + a : J.x + a, to = from + b - a, f = s === 'E' ? J.x + 28 : s === 'W' ? J.x - 28 : s === 'N' ? J.z - 28 : J.z + 28; row(SIDES[s].face, f, 7.4, from, to, { zone: 'jhoola', y, floors: [1, 2, 2], most: 2, shop: k === 4 ? 0.6 : 0.25 }); } } });
}
export const housesIn = (x0, z0, x1, z1) => HOUSES.filter((s) => s.cx >= x0 && s.cx < x1 && s.cz >= z0 && s.cz < z1);
/** The front of a house: a point u along it, and d out from it. The left end is as seen from outside. */
export function front(s, u, d) { return s.face === 'S' ? [s.x0 + u, s.z1 + d] : s.face === 'N' ? [s.x1 - u, s.z0 - d] : s.face === 'E' ? [s.x1 + d, s.z1 - u] : [s.x0 - d, s.z0 + u]; }

// ---------------------------------------------------------------- the hall where debts change hands
export const HALL2 = { x: 14, z: -306, half: 11, y: Y + 0.75, high: 7 };
/** Three boxes of dead wires. Mend them and the dark quarter comes back. u: along the front, up: which floor's roof. */
const roofOf = (x, z) => HOUSES.find((s) => s.dark && within(s, x, z)), pick = (x, z) => { const s = roofOf(x, z); return { x: s.cx, z: s.cz, y: s.y + s.floors * FLOOR }; };
export const FUSES = [{ x: 58, z: -288.35, y: Y, yaw: 0 }, { ...pick(70, -305), yaw: 0.4 }, { x: 75.6, z: -309.35, y: Y, yaw: 0 }].map((q, id) => ({ ...q, id }));

// ---------------------------------------------------------------- neon and lamps
const TEXTS = ['DEBT BOUGHT', 'DEBT SOLD', 'YEARS LENT', 'SMALL PRINT READ', 'RANG SILKS', 'EELS AND RICE', 'NO REFUNDS', 'BORROWED NAMES', 'HALF A FAVOUR', 'OLD PROMISES', 'GLASS EYES', 'CHAI OR SILENCE', 'SONGS BY WEIGHT', 'LAMPS OF ASHA', 'KEYS WITHOUT DOORS', 'THE LAST PAGE', 'TEETH AND TIN', 'HONEST SCALES', 'WET FISH', 'DRY SHOES', 'BEDS BY THE HOUR', 'ROPE', 'SECOND SUN', 'TOMORROW'];
const HUES = [0xff5a2c, 0x2ff0d2, 0xffb02e, 0xff3f8a, 0x5a8cff, 0xb45aff];
export const NEON2 = [];
for (const s of HOUSES) { const rng = makeRng(s.id, 6, 19), W = s.u1, c = rng.pick(HUES), busy = s.zone === 'bazaar' ? 1 : 0.35, text = TEXTS[(s.id * 7) % TEXTS.length]; if (s.shop && rng.chance(0.4 + busy * 0.6)) NEON2.push({ s, text, c, blade: false, u: W / 2, y: s.y + 3.28, w: Math.min(W - 1, 0.42 * text.length + 0.7), h: 0.62 }); if (s.floors > 1 && rng.chance(0.65 * busy)) NEON2.push({ s, text: TEXTS[(s.id * 5 + 3) % TEXTS.length].split(' ')[0], c: rng.pick(HUES), blade: true, u: rng.chance(0.5) ? 0.5 : W - 0.5, y: s.y + 4.7, w: 1.7, h: 0.66 }); }
const AMBER = 0xffb25c, RED = 0xff5a36, TEAL = 0x35d6c0, WARM = 0xffcf8a, BLUE = 0x6aa0ff, WHITE = 0xffe8c8;
/** Every lamp under the rock, once: the builder hangs it and the light is poured from the same list. dark: only once the quarter is mended. */
export const LAMPS2 = [];
{
  const put = (kind, x, y, z, c, r = 8, k = 1, more = {}) => LAMPS2.push({ kind, x, y, z, c, r, k, ...more });
  for (const s of HOUSES) { const rng = makeRng(s.id, 3, 12), n = Math.max(1, Math.round(s.u1 / 5.5)); for (let i = 0; i < n; i++) { const [x, z] = front(s, ((i + 0.5) / n) * s.u1, 0.75); put('hang', x, s.y + 2.75, z, rng.pick(s.zone === 'docks' ? [AMBER, WARM, BLUE] : [AMBER, AMBER, RED, WARM, TEAL]), 7.5, 1, { dark: s.dark }); } if (s.floors > 2 && s.zone === 'bazaar') { const [x, z] = front(s, rng.range(1, s.u1 - 1), 0.6); put('hang', x, s.y + 8.3, z, rng.pick([AMBER, RED, TEAL]), 7, 1, { dark: s.dark }); } }
  for (const n of NEON2) { const [x, z] = front(n.s, n.u, 1); put('none', x, n.y, z, n.c, 7.5, 1.15, { dark: n.s.dark }); }
  // Along the water: a post every dozen metres on either bank.
  const bank = (x0, x1, z0, z1, gap, c = AMBER, y = Y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / gap)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (HUMPS.some((h) => Math.hypot((h.axis === 'x' ? -23 : h.at) - x, (h.axis === 'x' ? h.at : -264) - z) < 6.6)) continue; put('post', x, y + 3.1, z, hash2(i, Math.round(x0), 5) < 0.22 ? RED : c, 9); } };
  bank(4.5, 4.5, -150, -158, 11); bank(-8, -28, -171.4, -171.4, 10); bank(-18.4, -18.4, -176, -200, 11); bank(-18.5, -18.5, -206, -322, 12); bank(-27.6, -27.6, -204, -322, 12); bank(-12, 94, -259.6, -259.6, 13); bank(-12, 76, -268.5, -268.5, 13); bank(-18.4, -18.4, -326, -345, 10); bank(-14, -34, -359.4, -359.4, 10); bank(-31, -31, -362, -378, 9);
  bank(109.4, 109.4, -324, -272, 11, WARM); bank(109.4, 109.4, -256, -206, 11, WARM); bank(114, 212, -326.6, -326.6, 13, WARM); for (const p of PIERS) { const l = p.x1 - p.x0 > 6; put('post', l ? p.x1 - 0.6 : (p.x0 + p.x1) / 2, -51.6, l ? (p.z0 + p.z1) / 2 : p.z1 - 0.6, WHITE, 11, 1.1); }
  for (const h of HUMPS) for (const e of [-1, 1]) { const m = (h.a + h.b) / 2; put('post', h.axis === 'x' ? m + e * 3.4 : h.at + 1.5 * -e, h.y + 2.4, h.axis === 'x' ? h.at + 1.5 * e : m + e * 3.4, RED, 8, 1, { floor: h.y }); }
  put('niche', 6.1, -43.6, -133.4, WARM, 9); for (let i = 0; i < 3; i++) put('niche', 7.7, -46 - i * 3 + 2.2, -138.5 - i * 4, WARM, 8); put('teal', 0, WATER + 2, -138, TEAL, 11, 1.2); put('teal', -23, WATER + 1.5, -164, TEAL, 10); put('teal', -23, WATER + 1.5, -186, TEAL, 10);
  for (let i = 0; i < 4; i++) put('niche', -78.8 - 4 - i * 8, -51.4, -289.2, i % 2 ? RED : AMBER, 9, 1, { floor: Y });
  // The hall: one great ring of lamps under its dome.
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; put('hang', HALL2.x + Math.cos(a) * 7.2, HALL2.y + 5.2, HALL2.z + Math.sin(a) * 7.2, i % 3 ? WARM : RED, 9, 1.1); } put('chain', HALL2.x, HALL2.y + 6.6, HALL2.z, AMBER, 15, 2);
  // Jhoola: lanterns on the ledges, and long strings down the middle of the pit.
  J.y.forEach((y, k) => { for (const s of ['E', 'W', 'N', 'S']) for (let u = -20; u <= 20; u += 10) { const [x, z] = spotJ(s, 24.7, u + (k % 2) * 4); put('post', x, y + 3, z, hash2(u, k, 8) < 0.3 ? RED : hash2(u, k, 9) < 0.25 ? TEAL : AMBER, 9, 1); } });
  for (const [dx, dz] of [[-12, -9], [10, -13], [13, 8], [-9, 12], [0, 17], [-17, 0]]) for (let y = -84; y < -22; y += 7.5) put('chain', J.x + dx, y + hash2(dx, y, 3) * 3, J.z + dz, hash2(dx, y, 5) < 0.3 ? RED : hash2(dx, y, 6) < 0.3 ? TEAL : AMBER, 13, 1.25);
  put('teal', J.x, -91.5, J.z, TEAL, 16, 1.2); put('teal', J.x - 9, -91.5, J.z - 13, TEAL, 12); for (const y of [-63.5, -35]) put('hang', J.x + 2.8, y + 2.6, J.z + 2.8, RED, 9, 1.2);
  // The docks: the great lamp on its island, and very little else out on the water.
  put('chain', LIGHT.x, -36.5, LIGHT.z, WHITE, 32, 2.6); for (const [x, z] of [[175, -247], [183, -255], [190, -291], [202, -301], [208, -266], [208, -278]]) put('post', x, -51.8, z, AMBER, 10, 1.1, { floor: -55 });
  for (const [x, z] of [[130, -250], [150, -270], [160, -220], [140, -305], [196, -224], [186, -320]]) put('teal', x, WATER + 1.4, z, TEAL, 13);
  // The palace: two rows along the causeway, and the house itself, lit from below like a stage.
  for (let z = -396; z > -434; z -= 7) for (const e of [-1, 1]) put('post', e * 3.5, -51.3, z, WARM, 9, 1.1); for (const [x, c] of [[-28, AMBER], [-16, AMBER], [12, AMBER], [28, AMBER], [44, RED], [60, AMBER]]) put('post', x, -51, -383, c, 10);
  for (let x = -54; x <= 54; x += 9) { put('niche', x, -43.4, PALACE.z + 0.9, x % 2 ? AMBER : WARM, 11, 1.5, { floor: PALACE.y }); put('niche', x, -31.5, PALACE.z + 0.9, Math.abs(x) > 40 ? RED : AMBER, 11, 1.3, { floor: -34 }); } for (const x of [-70, -46, 46, 70]) for (const y of [-42, -32, -23]) put('niche', x, y, PALACE.z + 3.4, RED, 10, 1.2, { floor: y - 2 }); put('teal', 0, -26, PALACE.z + 3.6, TEAL, 13, 1.7); for (const e of [-1, 1]) { put('niche', e * 4.5, -39.4, PALACE.z + 3.2, WARM, 12, 2); put('niche', e * 8, -33.2, PALACE.z + 3.2, AMBER, 12, 1.8); put('niche', e * 4.6, -44.2, PALACE.z + 5.5, WARM, 10, 1.6, { floor: PALACE.y }); for (let x = 20.4; x < 73; x += 6.6) put('niche', e * x, -48.6, PALACE.steps.z0 + 2.2, (x | 0) % 2 ? AMBER : WARM, 9, 1.5, { floor: Y }); put('niche', e * 17.6, -51.2, -437.6, RED, 9, 1.2, { floor: Y }); } // and a small flame on every fourth step, all the way up
  for (let i = 1; i < 22; i += 4) for (let x = -14; x <= 14; x += 4) put('diya', x, Y + (8 * i) / 22 + 0.82, PALACE.steps.z1 - (i - 0.5) * STEP, AMBER, 7.5, 0.95); for (let x = -60; x <= 60; x += 20) put('teal', x, WATER + 1.5, -424, TEAL, 13, 0.9);
}
LAMPS2.push(...LAMPS3);
/** Paper lanterns hung from the rock over the open places. */
export const LANTERNS2 = [];
{ const rng = makeRng(78, 2, 4); for (const [r, n, lo] of [[VOIDS[3], 330, -37], [VOIDS[5], 120, -41], [VOIDS[11], 150, -36]]) for (let i = 0, k = 0; k < n && i < n * 9; i++) { const x = rng.range(r.x0 + 5, r.x1 - 5), z = rng.range(r.z0 + 5, r.z1 - 5); if (r.id === 'palace' && z < PALACE.z + 9) continue; const top = deepRoof(x, z); if (top < lo + 6) continue; const y = rng.range(lo, top - 3.4); if (HOUSES.some((s) => within(s, x, z, 1.5) && s.y + s.floors * 3 + 2.4 > y) || LANTERNS2.some((q) => Math.abs(q.x - x) < 3 && Math.abs(q.z - z) < 3 && Math.abs(q.y - y) < 4)) continue; k++; LANTERNS2.push({ x, y, z, top, s: rng.range(0.55, 1.3), c: rng.pick(r.id === 'palace' ? [WARM, AMBER, WHITE, TEAL] : [AMBER, AMBER, RED, WARM, TEAL, 0xff3f8a]), dark: r.id === 'bazaar' && x > 47 && z < -272 }); } }

// ---------------------------------------------------------------- where people walk
export const PATHS2 = [];
{
  const at = new Map(), node = (x, z, y = Y) => { const k = `${x.toFixed(1)},${z.toFixed(1)},${y.toFixed(0)}`; if (!at.has(k)) { at.set(k, PATHS2.length); PATHS2.push({ x, z, y, links: [] }); } return at.get(k); }, link = (a, b) => { if (a !== b && !PATHS2[a].links.includes(b)) { PATHS2[a].links.push(b); PATHS2[b].links.push(a); } };
  // Lanes as straight lines; wherever two of them cross there is a corner.
  const H = [[-258, -17, 100], [-270, -17, 77], [-235.5, -17, 76], [-213.4, -17, 76], [-213.4, -74, -29], [-290.5, -17, 76], [-311.5, 46, 76], [-320.5, -17, 46], [-245.5, -74, -29], [-293, -110, -29], [-319, -29, -29]], V = [[-17, -322, -203], [-29, -322, -203], [-50.5, -322, -203], [-74, -322, -203], [12, -290.5, -270], [12, -258, -213.4], [46, -320.5, -270], [46, -258, -213.4], [100, -258, -258]];
  const crosses = new Set(); for (const [z, a, b] of H) { const xs = [a, b, ...V.filter(([x, c, d]) => x > a && x < b && z >= c && z <= d).map((v) => v[0])].sort((p, q) => p - q); for (let i = 1; i < xs.length; i++) link(node(xs[i - 1], z), node(xs[i], z)); crosses.add(z); }
  for (const [x, a, b] of V) { const zs = [a, b, ...H.filter(([z, c, d]) => z > a && z < b && x >= c && x <= d).map((h) => h[0])].sort((p, q) => p - q); for (let i = 1; i < zs.length; i++) link(node(x, zs[i - 1]), node(x, zs[i])); }
  for (const z of [-213.4, -245.5, -293]) link(node(-29, z), node(-17, z)); for (const x of [12, 46]) link(node(x, -270), node(x, -258)); link(node(-17, -245.5), node(-17, -235.5)); link(node(-17, -293), node(-17, -290.5));
  // The quays, and the towpath.
  link(node(100, -258), node(106.5, -258)); const q = [-206, -232, -258].map((z) => node(106.5, z)); link(q[0], q[1]); link(q[1], q[2]); const n = [-270.5, -298, -328].map((z) => node(106.5, z)); link(n[0], n[1]); link(n[1], n[2]); link(q[2], n[0]); const e = [140, 176, 210].map((x) => node(x, -328)); link(n[2], e[0]); link(e[0], e[1]); link(e[1], e[2]);
  const t = [[-17, -203], [-15.5, -182], [-15.5, -170], [6, -170], [6, -150]].map(([x, z]) => node(x, z)); for (let i = 1; i < t.length; i++) link(t[i - 1], t[i]); const m = [[-17, -322], [-15, -344], [-15, -358.5], [-33, -358.5], [-33, -384], [0, -386], [40, -386], [70, -386]].map(([x, z]) => node(x, z)); for (let i = 1; i < m.length; i++) link(m[i - 1], m[i]);
  // Round every ledge of Jhoola.
  J.y.slice(0, 7).forEach((y) => { const l = 26.2, c = [[-l, -l], [0, -l], [l, -l], [l, 0], [l, l], [0, l], [-l, l], [-l, 0]].map(([x, z]) => node(J.x + x, J.z + z, y)); c.forEach((a, i) => link(a, c[(i + 1) % 8])); }); link(node(-110, -293), node(J.x + 26.2, J.z, Y));
}

// ---------------------------------------------------------------- what stands about
export const STALLS2 = [];
{
  const put = (type, x, z, yaw, y = Y) => STALLS2.push({ type, x, z, yaw, y, seed: STALLS2.length * 3 + 1 });
  for (let i = 0; i < 9; i++) for (const [x, yaw] of [[-8, Math.PI / 2], [34, -Math.PI / 2]]) if (hash2(i, x, 4) > 0.2) put('stall', x, -318 + i * 3.4, yaw); for (let i = 0; i < 13; i++) { const z = -254 + i * 4; if (hash2(i, 1, 6) > 0.45 && !HUMPS.some((h) => h.axis === 'x' && Math.abs(h.at - z) < 4.4)) put(hash2(i, 2, 6) > 0.5 ? 'sacks' : 'pots', -15.7, z, i); }
  for (let i = 0; i < 12; i++) { const x = 104 + 5.2, z = -322 + i * 9.6; if (z > -274 && z < -254) continue; put(hash2(i, 3, 8) > 0.5 ? 'sacks' : 'pots', x - 0.4, z, i); } for (const [x, z] of [[24, -383], [52, -384], [-20, -383.4]]) put('charpai', x, z, x);
  J.y.slice(0, 7).forEach((y, k) => { for (const s of ['E', 'W', 'N', 'S']) if (hash2(k, 'EWNS'.indexOf(s), 41) > 0.35) { const [x, z] = spotJ(s, 25.3, k % 2 ? 9.5 : -9.5); put(k % 3 ? 'sacks' : 'charpai', x, z, k, y); } });
}
/** Boats: rowing boats that stay where they are, and the ones with an engine. */
export const MOORED2 = [[-21, -236, 0.05], [-25, -262, 0.02], [-21, -300, -0.05], [30, -261.4, 1.6], [84, -266.6, 1.55], [115, -236, 1.5], [124, -286.4, 1.7], [134, -309, 1.5], [174, -310, 0.1], [147, -322.6, 1.5], [200, -260, 0.4], [30, -396.6, 1.5], [52, -396.8, 1.6]].map(([x, z, yaw]) => ({ x, z, yaw }));
export const LAUNCHES = [{ id: 0, name: 'Machhli', x: 0.1, z: -148.9, yaw: Math.PI }, { id: 1, name: 'Machhli', x: 113.9, z: -244.2, yaw: 0 }, { id: 2, name: 'Machhli', x: -39.9, z: -370, yaw: Math.PI }, { id: 3, name: 'Machhli', x: -22.9, z: -318, yaw: 0 }];

// ---------------------------------------------------------------- the ones you meet, and the things you do
export const MOTI = { x: HALL2.x, z: HALL2.z - 3.4, y: HALL2.y, yaw: 0 }, PARI = { x: J.x + 27, z: J.z - 6.5, y: Y, yaw: -Math.PI / 2 }, SALIM = { x: 108.4, z: -249.5, y: Y, yaw: Math.PI / 2 };
/** Three people whose debts have been sold up the river, waiting where nobody looks. And the steps on the far side, where nobody asks. */
export const SLEEPERS = [{ x: 134, z: -230.2, y: -54.5, name: 'Kamla' }, { x: 169.8, z: -306, y: -54.5, name: 'Bishan' }, { x: 176, z: -256.4, y: -54.4, name: 'Old Nuru' }];
export const RIVERGATE = { x: 0, z: SOUTH, y: WATER - 1.5, half: 3.5, high: 10.4, stand: { x: 4.95, z: -130, y: -46 }, door: { x0: 4.35, x1: 5.55, y: -46, high: 2.6 } };
export const PALACEDOOR = { x: 0, z: PALACE.z, y: PALACE.y };

/** What to call where you are. */
export function deepName(p) { const v = voidAt(p.x, p.z)?.id ?? ''; if (v.startsWith('throat')) return 'The throat of the river, in Neeche'; if (v === 'bazaar') return p.x > 47 && p.z < -272 ? 'The dark quarter, Rang Bazaar' : within({ x0: HALL2.x - 12, x1: HALL2.x + 12, z0: HALL2.z - 12, z1: HALL2.z + 12 }, p.x, p.z) ? 'The Exchange, Rang Bazaar' : 'Rang Bazaar, in Neeche'; if (v === 'docks' || v === 'east cut') return 'The black docks, in Neeche'; if (v === 'jhoola' || v === 'west cut') return p.y > -30 ? 'The top of Jhoola, in Neeche' : p.y < -85 ? 'The bottom of Jhoola, in Neeche' : 'Jhoola, in Neeche'; if (v.startsWith('north')) return 'The upper river, in Neeche'; if (housed(p.x, p.y + 0.5, p.z)) return roomName(p); return 'Before the palace, in Neeche'; }
