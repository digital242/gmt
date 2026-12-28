// The two places in Dheradhun that can become his: Rahim's garage and the old haveli on the west side of the chowk. Where
// everything in them is, and how far the work has got. Pure numbers: building, walls, light and story all read these.

/** What has been done so far. garage: 0 shut, 1 open. haveli: 0 ruin, 1 bought, 2 walls and water, 3 rooms, 4 garden and lights. */
import { bend, swing } from './bend.js';
export const ESTATE = { garage: 0, tools: false, bay: false, sign: false, haveli: 0 };

// ------------------------------------------------------------------ the workshop
export const SHOP = {
  x0: 17.75, x1: 29.5, z0: 39.5, z1: 49.4935, floor: 0.26, high: 3.25, wall: 0.3,
  doors: [[40.15, 44.25], [44.95, 49.0]], door: 3.0,
  nose: { x: 22.95, z: 42.2 },                              // where the front of whatever is being mended stops
  listen: { x: 22.25, z: 42.2, yaw: Math.PI / 2 },          // where he stands to mend it
  bench: { x: 18.75, z: 41.9 }, desk: { x: 19.0, z: 45.6 }, fire: { x: 18.85, z: 48.35 }, tools: { x: 18.6, z: 43.75 }, bay: { x: 24.4, z: 47.0 }, sign: { x: 27.6, z: 48.75 },
  iqbal: { x: 19.35, z: 41.6, yaw: -Math.PI / 2 }, waits: { x: 27.3, z: 45.0 }, boards: { x: 30.6, z: 44.55 },
};
/** The way in from the street, backwards for the way out: x, z, and which way the vehicle points. */
export const WAY_IN = (() => {
  const out = [], put = (x, z, yaw) => out.push({ x, z, yaw, s: out.length ? out.at(-1).s + Math.hypot(x - out.at(-1).x, z - out.at(-1).z) : 0 });
  for (let z = 112; z > 47; z -= 0.5) { const p = bend(33, z); put(p.x, p.z, Math.PI + swing(33, z)); }
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; put(28.2 + Math.cos(a) * 4.8, 47 - Math.sin(a) * 4.8, -Math.PI + a); }
  for (let x = 27.9; x > 23; x -= 0.3) put(x, 42.2, -Math.PI / 2); return out;
})();
export const inShop = (p) => p.x > SHOP.x0 && p.x < SHOP.x1 && p.z > SHOP.z0 && p.z < SHOP.z1 && p.y > -1 && p.y < SHOP.floor + SHOP.high;

// ------------------------------------------------------------------ the haveli
const F = 0.12, Y1 = F + 4.4, Y2 = Y1 + 3.85;
export const HAVELI = {
  x0: -67.75, x1: -36.5, z0: -0.99, z1: 32.5, F, Y1, Y2, gate: { z: 15.75, half: 2.1, high: 3.85, x: -37.1 },
  court: { x0: -57.5, x1: -43, z0: 5, z1: 26.5 }, back: 2.6,                           // the rooms behind the verandas are this deep
  fountain: { x: -50.25, z: 15.75, r: 2.0 },
  stair: { x0: -49.0, x1: -55.8, z0: 24.75, z1: 26.5, n: 22 },                         // from the courtyard to the gallery
  up: { x0: -41.65, x1: -40.45, z0: 7, z1: 12.32, n: 19 },                             // from the gallery to the roof
  bedroom: { x0: -67.35, x1: -59.9, z0: 8, z1: 23.5 }, hall: { x0: -67.35, x1: -57.9, z0: 5, z1: 26.5 },
  board: { x: -35.75, z: 12.55 }, plan: { x: -44.7, z: 11.3 }, cot: { x: -54.9, z: 8.1, yaw: Math.PI / 2 }, bed: { x: -65.75, z: 15.75, yaw: Math.PI / 2, h: 0.62 }, wardrobe: { x: -61.6, z: 8.45 }, frame: { x: -66.9, z: 15.75 }, grate: { x: -46.2, z: 3.8 }, note: { x: -36.1, z: 18.6 },
};
export const inHaveli = (p, pad = 0) => p.x > HAVELI.x0 - pad && p.x < HAVELI.x1 + pad && p.z > HAVELI.z0 - pad && p.z < HAVELI.z1 + pad && p.y > -3 && p.y < 16;

/** The long garage on the other side of the lane, which goes with the house. in: the room itself. lanes: the two ways through it, one to each door. */
export const SHED = { x0: -67.8, x1: -36.9, z0: -32.5, z1: -4, in: { x0: -65.9, x1: -37.3, z0: -31.95, z1: -4.45 }, F: 0.06, high: 4.4, top: 6.1, doors: [[-26.8, -21.8], [-12, -7]], door: 3.5, lanes: [-24.3, -9.5], desk: { x: -38.5, z: -16.9 } };
export const inShed = (p, pad = 0) => p.x > SHED.in.x0 - pad && p.x < SHED.x1 + pad && p.z > SHED.in.z0 - pad && p.z < SHED.in.z1 + pad && p.y > -3 && p.y < SHED.high + 0.2;

/** Everything there that gives light: [x, y, z, strength]. */
export function estateLamps() {
  const out = [], H = HAVELI, s = ESTATE.haveli;
  if (ESTATE.garage) { const y = SHOP.floor + SHOP.high - 0.55; out.push([25.2, y, 42.2, 1.1], [25.2, y, 47, 0.9], [20.2, y, 45.2, 1.1], [SHOP.x1 + 1.2, y + 0.4, 44.5, ESTATE.sign ? 1.4 : 0.6]); }
  if (s >= 1) for (const z of SHED.lanes) for (const x of [-61, -51.5, -42]) out.push([x, SHED.F + 4, z, 2.6]);
  if (s >= 2) { const y = H.F + 2.9; out.push([H.gate.x + 1.4, H.F + 3.2, H.gate.z, 1.1], [-40, H.F + 3.4, H.gate.z, 1], [-46, y, 3.8, 0.9], [-54, y, 3.8, 0.9], [-46, y, 27.7, 0.9], [-54, y, 27.7, 0.9]); }
  if (s >= 3) for (const z of [9.5, 15.75, 22]) out.push([-62.4, H.F + 2.9, z, 1.3]);
  if (s >= 3) out.push([-63.6, H.Y1 + 2.6, 12.2, 1.1], [-63.6, H.Y1 + 2.6, 19.3, 1.1], [-58.6, H.Y1 + 2.7, 15.75, 0.8]);
  if (s >= 4) out.push([-50.25, 2.6, 11.4, 1.2], [-50.25, 2.6, 20.2, 1.2], [-62.6, H.Y2 + 2.2, 11, 1.2], [-62.6, H.Y2 + 2.2, 20.5, 1.2]);
  return out;
}
