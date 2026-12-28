// The plan of Dheradhun's old city. Pure data and functions: no rendering, no DOM.
// One continuous coordinate space in metres. x = east, z = south, y = up.
import { hash2, makeRng, noise2, smooth } from '../core/math.js';
import { C, HALL, TOWER, belowGround, belowWater, ring, roofAt } from './below-plan.js';
import { deepGround, deepRoof, deepWater, isDeep } from './deep-plan.js';
import { SHED, HAVELI } from './estate-plan.js';
import { GATE } from './metro-plan.js';
import { country, deck, ups, walled, wetAt } from './atlas.js';

export const CHUNK = 40;          // streaming cell size
export const CELL = 2;            // terrain lattice size
export const HALF = 180;          // inner half-extent of the walled district
export const ERA = { BABY: 0, ADULT: 1 };

/** The dry stepwell. Its rectangle sits on the terrain lattice so the ground can be cut open there. */
export const WELL = { x0: -10, x1: 10, z0: -20, z1: 16, depth: 12, stairHalf: 4 };
/** The rain-fed tank west of the stepwell: also cut on the lattice, with a kerb no baby can cross. */
export const TANK = { x0: -26, x1: -14, z0: -22, z1: -2, depth: 3.4, level: -0.5, kerb: 0.36 };
export const SHAFT = { x: -20, z: TANK.z0 + 0.6 };              // the drowned arch, opened in a later phase
export const SPAWN = { x: 1.2, z: 58, yaw: Math.PI };       // facing north, towards the well
export const GRILLE = { x: 0, z: WELL.z1 + 0.25 };              // the shut gate where the prologue ends
export const WELL_DOOR = { x: 0, z: WELL.z0 + 1.2 };
export const GARAGE = { x: 24, z: 41 };

// Streets are bands [centre, width]. The bazaar (x = 0) is the widest.
export const STREETS_X = [[-176, 8], [-148, 4], [-110, 6], [-70, 4.5], [-33, 7], [0, 12], [33, 7], [70, 4.5], [110, 6], [148, 4], [176, 8]];
export const STREETS_Z = [[-176, 8], [-150, 4], [-112, 6], [-74, 4.5], [-36, 7], [36, 7], [74, 4.5], [112, 6], [150, 4], [176, 8]];
export const isChowk = (x, z) => Math.abs(x) < 36.5 && Math.abs(z) < 39.5;

/** Inside the walls the old town's own ground; everywhere else the open country, the city and the bed of the sea. */
export const terrainRaw = (x, z) => (walled(x, z) ? ups(x, z) : country(x, z));
const lattice = new Map();
const latticeH = (i, j) => {
  const k = i * 100003 + j;
  let v = lattice.get(k);
  if (v === undefined) { if (lattice.size > 400000) lattice.clear(); lattice.set(k, (v = terrainRaw(i * CELL, j * CELL))); }
  return v;
};
export const inWell = (x, z) => x > WELL.x0 && x < WELL.x1 && z > WELL.z0 && z < WELL.z1;

/** Neeche lies under the same streets, so a height is part of the question. This is the inside of the way down: the hall and the shaft. */
export const inShaft = (x, z) => ring(x, z) < TOWER.out || (Math.abs(x) < HALL.half + 0.1 && z < WELL.z0 && z > C.z);
/** True for anything under the city: in the way down, or in the cavern itself. */
export const isBelow = (x, z, y) => y < -14 || (y < -4.2 && z < WELL.z0 && inShaft(x, z));

export const inTank = (x, z, y = 0) => x > TANK.x0 && x < TANK.x1 && z > TANK.z0 && z < TANK.z1 && y > -8;
/** The floor of the haveli's garage is cut level into the hill. On the lattice, like the well. */
export const inCut = (x, z) => x > -66 && x < -38 && z > -32 && z < -4;
export const inPit = (x, z) => inWell(x, z) || inTank(x, z) || inCut(x, z);
/** Surface of any water at this spot, or -Infinity where it is dry. */
export const waterAt = (x, z, y = 0) => (isBelow(x, z, y) ? (isDeep(x, z) ? deepWater(x, z) : belowWater(x, z)) : inTank(x, z) ? TANK.level : walled(x, z) ? -Infinity : wetAt(x, z));
/** The rock over your head, or Infinity under the open sky. */
export const rockAbove = (x, z, y) => (y < -14 && isDeep(x, z) ? deepRoof(x, z) : y < -14 && ring(x, z) > TOWER.out ? roofAt(x, z) : y >= -14 && !walled(x, z) ? under(x, z, y) : Infinity);
/** The underside of a bridge, for whoever is beneath it. */
const under = (x, z, y) => { const top = deck(x, z); return top > y + 0.7 ? top - 0.6 : Infinity; };

/** Height of the exact triangles that are drawn, so feet never float or sink. y: about how high whoever asks is standing. */
export function groundHeight(x, z, y = 0) {
  if (isBelow(x, z, y)) return isDeep(x, z) ? deepGround(x, z) : belowGround(x, z);
  if (!walled(x, z)) { const top = deck(x, z); if (top <= y + 0.62) return Math.max(top, lie(x, z)); }
  if (inWell(x, z)) return -WELL.depth; if (inTank(x, z)) return -TANK.depth; if (inCut(x, z)) return SHED.F; return lie(x, z);
}
/** The ground itself, whatever has been built over it. */
export function lie(x, z) {
  const gx = x / CELL, gz = z / CELL, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
  const a = latticeH(i, j), b = latticeH(i + 1, j), c = latticeH(i, j + 1), d = latticeH(i + 1, j + 1);
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

const bandDist = (bands, v) => { let m = 1e9; for (const [c, w] of bands) m = Math.min(m, Math.abs(v - c) - w / 2); return m; };
/** 0 = bare dust, 1 = worn flagstone. */
export function paving(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > HALF + 2) return 0;
  if (isChowk(x, z)) return 1;
  const d = Math.min(bandDist(STREETS_X, x), bandDist(STREETS_Z, z));
  const main = Math.abs(x) < 6 ? 0.85 : 0.55;
  return main * smooth(0.6, -1.2, d + (noise2(x / 3, z / 3, 5) - 0.5) * 1.6);
}

// ---------------------------------------------------------------- lots
/** Narrow lanes through the long blocks. A low gate stands half way along each one. */
export const ALLEYS = [];
function splitBlock(b, rng, out, depth = 0) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0;
  // Long blocks get a narrow alley so there is always a way through on foot.
  if (depth < 2 && Math.max(w, d) > 46) {
    const alley = 2.8, t = rng.range(0.42, 0.58);
    if (w > d) { const m = b.x0 + w * t; ALLEYS.push({ x: m, z: (b.z0 + b.z1) / 2, half: alley / 2, axis: 'z' }); splitBlock({ ...b, x1: m - alley / 2 }, rng, out, depth + 1); splitBlock({ ...b, x0: m + alley / 2 }, rng, out, depth + 1); }
    else { const m = b.z0 + d * t; ALLEYS.push({ x: (b.x0 + b.x1) / 2, z: m, half: alley / 2, axis: 'x' }); splitBlock({ ...b, z1: m - alley / 2 }, rng, out, depth + 1); splitBlock({ ...b, z0: m + alley / 2 }, rng, out, depth + 1); }
    return;
  }
  // Two rows of houses back to back, facing the longer pair of streets.
  const alongX = w >= d, len = alongX ? w : d, across = alongX ? d : w, mid = across / 2;
  for (const side of [0, 1]) {
    let p = 0;
    while (p < len - 0.1) {
      let s = rng.range(7, 11.5);
      if (len - p - s < 6.5) s = len - p > 12.5 ? (len - p) / 2 : len - p;
      const q = p + s, setback = rng.chance(0.3) ? rng.range(0.3, 1.1) : 0;
      const n0 = side ? mid : setback, n1 = side ? across - setback : mid;
      const lot = alongX ? { x0: b.x0 + p, x1: b.x0 + q, z0: b.z0 + n0, z1: b.z0 + n1, face: side ? 'S' : 'N' }
                         : { z0: b.z0 + p, z1: b.z0 + q, x0: b.x0 + n0, x1: b.x0 + n1, face: side ? 'E' : 'W' };
      lot.endLo = p < 0.1; lot.endHi = q > len - 0.1;
      out.push(lot);
      p = q;
    }
  }
}

const WALLS = [0xd9b27c, 0xcf9f68, 0xe2c397, 0xc98a5e, 0xd8a08a, 0xe8d8b8, 0x9fb3c4, 0xbf7f5a, 0xdcb98a, 0xe6c7a6];

function buildLots() {
  const lots = [];
  for (let i = 0; i < STREETS_X.length - 1; i++) for (let j = 0; j < STREETS_Z.length - 1; j++) {
    const b = {
      x0: STREETS_X[i][0] + STREETS_X[i][1] / 2, x1: STREETS_X[i + 1][0] - STREETS_X[i + 1][1] / 2,
      z0: STREETS_Z[j][0] + STREETS_Z[j][1] / 2, z1: STREETS_Z[j + 1][0] - STREETS_Z[j + 1][1] / 2,
    };
    if (isChowk((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) continue;
    splitBlock(b, makeRng(i, j, 11), lots);
  }
  lots.forEach((l, id) => {
    const rng = makeRng(id, 5, 23), cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2;
    l.id = id; l.cx = cx; l.cz = cz;
    const bazaar = (l.face === 'E' || l.face === 'W') && Math.abs(cx) < 28 && Math.min(Math.abs(l.x0), Math.abs(l.x1)) < 8;
    const onChowk = Math.abs(cx) < 56 && Math.abs(cz) < 58;
    l.kind = rng.chance(bazaar || onChowk ? 0.04 : 0.13) ? 'yard' : 'house';
    l.shop = bazaar || (onChowk && rng.chance(0.6));
    l.floors = rng.pick(onChowk ? [2, 2, 3, 3] : bazaar ? [2, 2, 3] : [1, 1, 2, 2, 2, 3]);
    l.color = rng.pick(WALLS);
    l.stairs = l.kind === 'house' && l.floors <= 2 && rng.chance(0.3);
    if (cx > 12 && cx < 34 && cz > 39 && cz < 60 && l.face === 'N') l.garageCandidate = true;
  });
  // Rahim's garage: the chowk-facing plot nearest its marker.
  const g = lots.reduce((m, l) => (Math.hypot(l.cx - GARAGE.x, l.z0 - GARAGE.z) < Math.hypot(m.cx - GARAGE.x, m.z0 - GARAGE.z) ? l : m));
  Object.assign(g, { kind: 'house', shop: false, garage: true, floors: 2, stairs: false, color: 0x9fb3c4 });
  // The gym: a walk-in ground floor on the east side of the chowk, once the years have passed.
  Object.assign(lots.find((l) => l.face === 'W' && l.x0 > 36 && l.x0 < 37 && l.z0 < 3.7 && l.z1 > 3.7), { kind: 'house', shop: false, gym: true, floors: 3, stairs: false, color: 0xe8d8b8 });
  // Libaas, the clothes shop: across the lane from Rahim's door.
  Object.assign(lots.find((l) => l.face === 'W' && l.x0 > 36 && l.x0 < 37 && l.z0 < 44 && l.z1 > 45), { kind: 'house', shop: false, wear: true, floors: 2, stairs: false, color: 0xe9d3b4 });
  // The haveli: eight plots on the west side of the chowk under one roof. One of them carries the whole house; the others keep their numbers, so nothing else in the city moves.
  const grand = lots.filter((l) => l.cx > HAVELI.x0 && l.cx < HAVELI.x1 && l.cz > HAVELI.z0 && l.cz < HAVELI.z1); for (const l of grand) Object.assign(l, { kind: 'gone', stairs: false, shop: false });
  grand.reduce((a, b) => (Math.hypot(a.cx + 60, a.cz - 16) < Math.hypot(b.cx + 60, b.cz - 16) ? a : b)).kind = 'haveli';
  // Its garage: six plots across the lane, in the same way.
  const long = lots.filter((l) => l.cx > SHED.x0 && l.cx < SHED.x1 && l.cz > SHED.z0 && l.cz < SHED.z1); for (const l of long) Object.assign(l, { kind: 'gone', stairs: false, shop: false }); long[0].kind = 'hall';
  return lots;
}
export const LOTS = buildLots();

export const chunkKey = (i, j) => `${i},${j}`;
export const chunkOf = (v) => Math.floor(v / CHUNK);
const lotsByChunk = new Map();
for (const l of LOTS) {
  const k = chunkKey(chunkOf(l.cx), chunkOf(l.cz));
  if (!lotsByChunk.has(k)) lotsByChunk.set(k, []);
  lotsByChunk.get(k).push(l);
}
export const lotsIn = (i, j) => lotsByChunk.get(chunkKey(i, j)) ?? [];

// ---------------------------------------------------------------- street furniture
/** Where each outside staircase meets the street. Nothing is allowed to stand there. */
const STAIR_FEET = LOTS.filter((l) => l.stairs).map((l) => ({ N: [l.x1 - 0.75, l.z0 - 1], S: [l.x1 - 0.75, l.z1 + 1], E: [l.x1 + 1, l.z1 - 0.75], W: [l.x0 - 1, l.z1 - 0.75] })[l.face]);
const REACH = { stall: 2.6, cart: 3, rickshaw: 3, wagon: 3.4, van: 3.4 };

/** Everything standing in the street. The mix depends on the era: carts and pots first, bulbs and vehicles later. */
export function propsIn(ci, cj, era) {
  const out = [], x0 = ci * CHUNK, z0 = cj * CHUNK;
  const here = (x, z) => x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK;
  const add = (type, x, z, yaw, seed) => { if (here(x, z) && (type === 'wires' || type === 'bunting' || !STAIR_FEET.some(([a, b]) => Math.hypot(a - x, b - z) < (REACH[type] ?? 1.7)))) out.push({ type, x, z, yaw, seed }); };
  // Bazaar stalls along both sides of the main street.
  for (const s of [-1, 1]) for (let k = 0; k < 40; k++) {
    const z = -170 + k * 8.6, r = hash2(k, s, 31);
    if (Math.abs(z) < 42 || STREETS_Z.some(([c, w]) => Math.abs(z - c) < w / 2 + 2.2)) continue;
    const x = s * 4.75, yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (r < 0.62) add('stall', x, z, yaw, k * 7 + s);
    else if (r < 0.78) add(era ? 'rickshaw' : 'cart', x, z, 0, k * 7 + s);
    else add('sacks', x + s * 0.4, z, yaw, k * 7 + s);
    if (era && r >= 0.78 && hash2(k, s, 37) < 0.7) add('brazier', x + s * 0.3, z + 1.75, 0, k); // where the porters sit there is a fire to warm the hands at
  }
  // Bunting and cables overhead.
  for (let k = 0; k < 22; k++) { const z = -168 + k * 16; if (Math.abs(z) > 42) add(era ? 'wires' : 'bunting', 0, z, 0, k); }
  // The chowk.
  for (const [x, z, t, yaw] of [
    [-22, 26, 'tree', 0], [23, 24, 'tree', 0], [-23, -26, 'tree', 0], [22, -25, 'tree', 0],
    [-14, 24, 'stall', 0], [-15.5, 4, 'stall', Math.PI / 2], [15.5, -8, 'stall', -Math.PI / 2], [16, 10, 'sacks', 1], [-27.6, -25, 'sacks', 2],
    [9, 27, 'charpai', 0.3], [-9, 30, era ? 'rickshaw' : 'cart', 1.57], [26, 6, 'charpai', 1.5], [-27, 4, 'pots', 0], [13, 19, 'pots', 0],
    [-13, 19, 'pots', 1], [7.5, 20.5, 'pots', 2],
  ]) add(t, x, z, yaw, Math.round(x * 13 + z));
  for (const [x, z] of [[-30, 33], [30, 33], [-30, -33], [30, -33], [-13, 21.5], [13, 21.5], [-13, -24], [13, -24]]) add('lamp', x, z, 0, 0);
  if (era) for (const [x, z] of [[11.4, 26.2], [-24.6, 6.4], [24.2, 8.2]]) add('brazier', x, z, 0, 0);
  if (era) { add('wagon', 28.5, 28, 0, 1); add('van', -28.8, -17, Math.PI, 2); }
  // Side streets: a light scatter hugging the walls so the middle always stays clear.
  STREETS_X.forEach(([c, w], i) => {
    if (c === 0) return;
    for (let k = 0; k < 30; k++) {
      const z = -172 + k * 12 + hash2(i, k, 41) * 6, r = hash2(i, k, 43);
      if (isChowk(c, z) || STREETS_Z.some(([q, qw]) => Math.abs(z - q) < qw / 2 + 2.5) || r > 0.5) continue;
      const s = hash2(i, k, 47) < 0.5 ? -1 : 1;
      if (w >= 8 && era && r < 0.09) add(r < 0.045 ? 'wagon' : 'van', c + s * 2.4, z, r < 0.06 ? 0 : Math.PI, k);
      else if (w >= 6 && r < 0.2) add(era ? 'rickshaw' : 'cart', c + s * (w / 2 - 1.1), z, 0, k);
      else add(r < 0.35 ? 'pots' : 'sacks', c + s * (w / 2 - 0.75), z, r * 20, k);
      if (r < 0.12) add('lamp', c - s * (w / 2 - 0.4), z + 4, 0, 0);
    }
  });
  return out;
}

/** Walkable street corners for townsfolk, linked along streets. */
export const NODES = [];
{
  const at = (i, j) => i * STREETS_Z.length + j;
  STREETS_X.forEach(([x], i) => STREETS_Z.forEach(([z], j) => { NODES[at(i, j)] = { x, z, links: [] }; }));
  STREETS_X.forEach((_, i) => STREETS_Z.forEach((_, j) => {
    const n = NODES[at(i, j)];
    if (i + 1 < STREETS_X.length) { n.links.push(at(i + 1, j)); NODES[at(i + 1, j)].links.push(at(i, j)); }
    const throughWell = STREETS_X[i][0] === 0 && STREETS_Z[j][0] === -36;
    if (j + 1 < STREETS_Z.length && !throughWell) { n.links.push(at(i, j + 1)); NODES[at(i, j + 1)].links.push(at(i, j)); }
  }));
}
