// The look of everything people fight with, made in code. Each stands on its butt with its length up +y.
import * as THREE from 'three';
import { Sculpt, build } from '../vehicles/models.js';
import { WEAPONS } from './weapons.js';

const WOOD = 0xa8713a, PALE = 0xd2a878, IRON = 0x4a4c50, STEEL = 0x9aa0a4, TAPE = 0x1c1a1a;
const MAKE = {
  lathi(b, L) { b.rod('leather', [0, 0, 0], [0, L, 0], 0.0175, WOOD, 12); for (const y of [0.02, L - 0.05]) b.rod('chrome', [0, y, 0], [0, y + 0.03, 0], 0.0195, 0xb98a3a, 12); },
  bat(b, L) { b.rod('rubber', [0, 0, 0], [0, 0.3, 0], 0.018, 0x8c1f14, 12); b.rod('leather', [0, 0.28, 0], [0, 0.38, 0], 0.022, PALE, 12); // the blade: flat in front, ridged behind
    const w = 0.054, y0 = 0.36, y1 = L, F = 0.018, B = -0.026; b.poly('leather', [[-w, y0, F], [w, y0, F], [w, y1, F], [-w, y1, F]], [0, 0, 1], PALE, [0.85, 0.85, 1, 1]); for (const s of [1, -1]) { b.poly('leather', s > 0 ? [[w, y0, F], [w, y0, -0.004], [w, y1, -0.004], [w, y1, F]] : [[-w, y0, -0.004], [-w, y0, F], [-w, y1, F], [-w, y1, -0.004]], [s, 0, 0], PALE, 0.8); b.poly('leather', s > 0 ? [[w, y0, -0.004], [0, y0, B], [0, y1, B], [w, y1, -0.004]] : [[0, y0, B], [-w, y0, -0.004], [-w, y1, -0.004], [0, y1, B]], [s * 0.4, 0, -1], PALE, 0.9); }
    b.poly('leather', [[-w, y1, F], [w, y1, F], [w, y1, -0.004], [0, y1, B], [-w, y1, -0.004]], [0, 1, 0], PALE, 0.9); b.poly('leather', [[-w, y0, -0.004], [0, y0, B], [w, y0, -0.004], [w, y0, F], [-w, y0, F]], [0, -1, 0], PALE, 0.7); b.poly('paint', [[-0.045, 0.56, F + 0.0015], [0.045, 0.56, F + 0.0015], [0.045, 0.7, F + 0.0015], [-0.045, 0.7, F + 0.0015]], [0, 0, 1], 0x1f4f57); },
  rod(b, L) { b.rod('chrome', [0, 0, 0], [0, L, 0], 0.0145, IRON, 8); for (let y = 0.34; y < L - 0.02; y += 0.045) b.rod('dark', [0, y, 0], [0, y + 0.01, 0], 0.017, 0x5a3a28, 8); b.rod('rubber', [0, 0.02, 0], [0, 0.3, 0], 0.018, TAPE, 10); },
  hammer(b, L) { b.rod('leather', [0, 0, 0], [0, L - 0.02, 0], 0.019, WOOD, 12); b.rod('dark', [0, L - 0.07, -0.13], [0, L - 0.07, 0.13], 0.046, IRON, 12); for (const s of [-1, 1]) b.rod('chrome', [0, L - 0.07, s * 0.13], [0, L - 0.07, s * 0.145], 0.041, STEEL, 12); },
  spanner(b, L) { b.block('chrome', -0.012, 0.07, -0.006, 0.012, L - 0.08, 0.006, STEEL); b.ring('chrome', [0, 0.045, 0], 0.03, 0.0115, STEEL, 16); for (const s of [-1, 1]) { b.rod('chrome', [s * 0.012, L - 0.1, 0], [s * 0.036, L - 0.055, 0], 0.014, STEEL, 8); b.rod('chrome', [s * 0.036, L - 0.055, 0], [s * 0.024, L, 0], 0.0125, STEEL, 8); } },
};
const cache = new Map();
/** A fresh copy of a weapon, sharing its shape with every other one. */
export function makeGear(kind) { if (!cache.has(kind)) { const b = new Sculpt(); MAKE[kind](b, WEAPONS[kind].long); const g = build(b); g.name = WEAPONS[kind].name; cache.set(kind, g); } return cache.get(kind).clone(); }
export const AXIS = new THREE.Vector3(0, 1, 0);
