// What stands about loose in the world: pots and sacks and crates in the town, bins and boxes on the pavements of the city, and walls of
// tyres and rows of cones round the race track. Pure data.
import { makeRng } from '../core/math.js';
import { propsIn } from '../world/layout.js';
import { POSTS } from '../world/metro-plan.js';
import { HALF, LEN, WALL, onLap } from '../world/circuit-plan.js';

/** size: what the physics takes it for (halves). mass in kilograms. breaks: the change of speed that finishes it, in m/s, and into what. */
export const KINDS = {
  pot: { size: ['cylinder', 0.24, 0.2], mass: 5, breaks: 3.4, into: ['shard', 6], sound: 'clay', friction: 0.6, half: 0.25 },
  sack: { size: ['cylinder', 0.29, 0.25], mass: 32, sound: 'soft', friction: 0.9, drag: 0.3, spin: 1.6, half: 0.3 },
  crate: { size: ['box', 0.29, 0.25, 0.29], mass: 14, breaks: 6.5, into: ['plank', 7], sound: 'wood', friction: 0.55, half: 0.25 },
  barrel: { size: ['cylinder', 0.44, 0.29], mass: 24, sound: 'metal', friction: 0.5, half: 0.44 },
  bin: { size: ['cylinder', 0.42, 0.24], mass: 11, sound: 'metal', friction: 0.5, half: 0.42 },
  carton: { size: ['box', 0.23, 0.17, 0.19], mass: 3, breaks: 9, into: ['scrap', 3], sound: 'paper', friction: 0.6, drag: 0.4, half: 0.17 },
  tyre: { size: ['cylinder', 0.11, 0.33], mass: 9, sound: 'soft', friction: 0.95, bounce: 0.45, half: 0.11 },
  cone: { size: ['cylinder', 0.3, 0.13], mass: 2.4, sound: 'soft', friction: 0.8, half: 0.3 },
  shard: { size: ['box', 0.075, 0.018, 0.06], mass: 0.3, life: 24, half: 0.018 }, plank: { size: ['box', 0.27, 0.016, 0.055], mass: 0.9, life: 30, half: 0.016 }, scrap: { size: ['box', 0.16, 0.01, 0.13], mass: 0.15, drag: 1.2, life: 20, half: 0.01 },
};
/** The props of the town that are not nailed down once he is grown. */
export const UNTIED = new Set(['pots', 'sacks']);
export const THINGS = (() => {
  const out = [], put = (kind, x, z, yaw = 0, up = 0, tone = 1, size = 1) => out.push({ kind, x, z, yaw, up, tone, size });
  for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) for (const p of propsIn(i, j, 1)) if (UNTIED.has(p.type)) {
    const r = makeRng(p.seed, 4, 13), c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (a, b) => [p.x + a * c + b * s, p.z - a * s + b * c];
    if (p.type === 'pots') for (let k = 0; k < 4; k++) put('pot', ...at(-0.35 + (k % 2) * 0.62, (k >> 1) * 0.6 - 0.28), r() * 6, 0, r.range(0.82, 1.15), 1);
    else { for (let k = 0; k < 3; k++) put('sack', ...at(-0.5 + (k % 2) * 0.56, (k >> 1) * 0.58 - 0.3), r() * 6, 0, r.range(0.86, 1.1)); put('crate', ...at(0.72, -0.05), p.yaw, 0, r.range(0.85, 1.1)); }
  }
  // On the square: two heaps of crates and a few drums.
  for (const [x, z, yaw] of [[-9, 33.4, 0.2], [10.6, 33.6, -0.3]]) { const c = Math.cos(yaw), s = Math.sin(yaw); for (const [a, up] of [[-0.62, 0], [0, 0], [0.62, 0], [-0.31, 1], [0.31, 1], [0, 2]]) put('crate', x + a * c, z - a * s, yaw + a * 0.12, up, 0.9 + ((a * 10 + up * 3 + 10) % 3) * 0.08); }
  for (const [x, z] of [[12.8, 34.2], [13.5, 33.9], [13.2, 34.8]]) put('barrel', x, z, x, 0, 0.9 + (x % 1) * 0.3);
  // The city: a bin by every third lamp, and what the shops have put out beside some of them.
  POSTS.forEach((q, i) => { if (i % 3) return; const x = q.x + q.dz * 1.5, z = q.z - q.dx * 1.5; put('bin', x, z, i, 0, 0.9 + (i % 4) * 0.06); if (i % 6 === 0) for (const [a, b, up] of [[0.75, 0.05, 0], [1.3, -0.08, 0], [1.0, 0, 1]]) put('carton', x + q.dz * a - q.dx * b, z - q.dx * a - q.dz * b, i + a, up, 0.88 + a * 0.12); });
  // The track: three tyres high on the outside of every bend, cones on the inside.
  for (let s = 0; s < LEN; s += 1.3) { const p = onLap(s), b = Math.abs(p.bend), side = -Math.sign(p.bend); if (b < 0.009 || (p.x > 3500 && p.x < 3640 && p.z < -90)) continue; const q = onLap(s, side * (WALL - 1.2)); for (let k = 0; k < 3; k++) put('tyre', q.x, q.z, s, k, k === 1 ? 2.6 : 1); if (Math.round(s / 1.3) % 8 === 0) { const c = onLap(s, -side * (HALF + 0.8)); put('cone', c.x, c.z, s); } }
  return out;
})();
