// A jetty on the town's own beach. For most of the story nothing is tied up at it, and people wonder who it was built for.
import { SEA } from './atlas.js';
import { Sculpt, build, lettering, place } from '../vehicles/models.js';

export const JETTY = { x: 14, z0: 306, z1: 367.6, half: 1.3, y: SEA + 1.02, head: { x0: 3, x1: 25, z0: 367.6, z1: 371.3 } };
export function makeJetty(scene, col) {
  const J = JETTY, H = J.head, b = new Sculpt(), wood = (i) => [0x8a6a48, 0x7c5e40, 0x94744f, 0x866446][i & 3]; let i = 0;
  for (let z = J.z0; z < J.z1 - 0.1; z += 0.42, i++) b.block('leather', J.x - J.half, J.y - 0.07, z, J.x + J.half, J.y, z + 0.39, wood(i * 7)); for (let x = H.x0; x < H.x1 - 0.1; x += 0.42, i++) b.block('leather', x, J.y - 0.07, H.z0, x + 0.39, J.y, H.z1, wood(i * 5));
  for (const s of [-1, 1]) b.block('leather', J.x + s * (J.half - 0.2) - 0.08, J.y - 0.27, J.z0, J.x + s * (J.half - 0.2) + 0.08, J.y - 0.07, J.z1, 0x5a4430); const post = (x, z, up) => b.rod('leather', [x, SEA - 6, z], [x, J.y + up, z], 0.13, 0x4a3828, 9);
  for (let z = J.z0 + 2; z < J.z1; z += 6) for (const s of [-1, 1]) { post(J.x + s * (J.half + 0.08), z, z % 12 < 6 ? 0.95 : 0.12); if (z % 12 < 6) { b.rod('dark', [J.x + s * (J.half + 0.08), J.y + 0.95, z], [J.x + s * (J.half + 0.08), J.y + 1.02, z], 0.15, 0x17181a, 10); b.rod('lamp', [J.x + s * (J.half + 0.08), J.y + 0.78, z], [J.x + s * (J.half + 0.08), J.y + 0.94, z], 0.142, 0xffd9a0, 10); } }
  for (let x = H.x0 + 0.2; x <= H.x1; x += 4.3) { post(x, H.z1 - 0.1, 0.42); post(x, H.z0 + 0.1, 0.1); b.rod('dark', [x, J.y + 0.42, H.z1 - 0.1], [x, J.y + 0.5, H.z1 - 0.1], 0.17, 0x17181a, 10); }
  const g = build(b); g.add(place(lettering('PRIVATE JETTY', 1.7, 0.3, '#f4e3bd', '#17120c'), J.x, J.y + 1.5, J.z0 + 0.3, Math.PI)); const p = new Sculpt(); for (const s of [-1, 1]) p.rod('dark', [J.x + s * 0.7, J.y, J.z0 + 0.32], [J.x + s * 0.7, J.y + 1.66, J.z0 + 0.32], 0.035, 0x17181a, 8); g.add(build(p)); scene.add(g);
  col.add('jetty', [{ x0: J.x - J.half, x1: J.x + J.half, z0: J.z0, z1: J.z1, y0: J.y - 0.3, y1: J.y }, { ...H, y0: J.y - 0.3, y1: J.y }]); return { root: g, update(eye, on) { g.visible = on && Math.hypot(eye.x - J.x, eye.z - 340) < 520; } };
}
