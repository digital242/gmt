// What people in the crowd wear on their heads, on their backs and in their hands. Each thing is one shape, drawn as many times
// as there are people carrying it, and put where the bones of its owner are at that moment.
import * as THREE from 'three';
import { Batch } from './batch.js';

const NAVY = 0x1f2a44, KHAKI = 0xb8955c, box = (b, m, x0, y0, z0, x1, y1, z1, h) => b.box(m, x0, y0, z0, x1, y1, z1, h, { skip: '', ao: 1 });
/** A round cap with a peak. y: where it sits above the middle of the head. */
const cap = (b, hex, band, y = 0.1, big = 1) => { b.lathe('m', 0, y, -0.005, [[0.1, 0], [0.104, 0.035], [0.128 * big, 0.062], [0.12 * big, 0.092], [0.01, 0.104]], hex, 16); b.lathe('m', 0, y - 0.004, -0.005, [[0.1055, 0], [0.1065, 0.03]], band, 16); const P = []; for (let i = 0; i <= 6; i++) { const a = -1.1 + i * 0.367; P.push([Math.sin(a) * 0.105, y + 0.006, Math.cos(a) * 0.105]); } for (let i = 0; i < 6; i++) { const a = P[i], c = P[i + 1], k = (q, j) => [q[0] * 1.1, y - 0.022, q[2] * 1.62 - Math.abs(j - 3) * 0.008]; b.poly('m', [a, k(P[i], i), k(P[i + 1], i + 1), c], [0, 0.94, 0.33], band); b.poly('m', [c, k(P[i + 1], i + 1), k(P[i], i), a], [0, -0.94, -0.33], band, 0.6); } };
const strap = (b, hex, s = 1) => { for (const x of [-0.12, 0.12]) { box(b, 'm', x - 0.02, -0.2, 0.09 * s, x + 0.02, 0.19, 0.115 * s, hex); box(b, 'm', x - 0.02, 0.17, -0.12, x + 0.02, 0.19, 0.115, hex); } };
/** where: which bone it hangs on. flat: it stays upright whatever that bone does. */
export const GEAR = {
  capp: ['head', (b) => { cap(b, KHAKI, 0x2a2418, 0.1, 1.12); box(b, 'm', -0.015, 0.118, 0.098, 0.015, 0.15, 0.112, 0xe0b040); }],
  capk: ['head', (b) => cap(b, 0x9a7a48, 0x5a4428)], capn: ['head', (b) => cap(b, NAVY, 0x10141f)], capg: ['head', (b) => cap(b, 0x3f7a3a, 0x2c5628, 0.09, 0.9)],
  beret: ['head', (b) => { b.lathe('m', 0.02, 0.105, -0.01, [[0.102, 0], [0.135, 0.02], [0.125, 0.05], [0.01, 0.066]], 0x6a2430, 14); box(b, 'm', 0.05, 0.12, 0.088, 0.078, 0.148, 0.1, 0xe0b040); }],
  topi: ['head', (b) => b.lathe('m', 0, 0.09, -0.01, [[0.1, 0], [0.098, 0.05], [0.07, 0.08], [0.01, 0.088]], 0xf4f2ec, 14)],
  nurse: ['head', (b) => b.lathe('m', 0, 0.125, -0.02, [[0.08, 0], [0.1, 0.05], [0.01, 0.055]], 0xffffff, 12)],
  chef: ['head', (b) => b.lathe('m', 0, 0.1, -0.01, [[0.102, 0], [0.1, 0.09], [0.145, 0.14], [0.13, 0.21], [0.01, 0.23]], 0xffffff, 14)],
  turban: ['head', (b) => { for (let i = 0; i < 4; i++) b.lathe('m', 0, 0.07 + i * 0.034, -0.012, [[0.1, 0], [0.135 - i * 0.012, 0.018], [0.09, 0.04]], i % 2 ? 0xe8b840 : 0xc02a34, 14); b.lathe('m', 0, 0.2, -0.012, [[0.09, 0], [0.01, 0.03]], 0xc02a34, 12); b.poly('m', [[0, 0.2, 0.09], [0.05, 0.36, 0.06], [-0.05, 0.36, 0.06]], [0, 0.2, 1], 0xe8b840); b.poly('m', [[0, 0.2, 0.085], [-0.05, 0.36, 0.055], [0.05, 0.36, 0.055]], [0, 0.2, -1], 0xe8b840); }],
  hard: ['head', (b) => { b.lathe('m', 0, 0.085, 0, [[0.128, 0], [0.126, 0.04], [0.105, 0.085], [0.06, 0.115], [0.01, 0.124]], 0xf4c020, 16); b.lathe('m', 0, 0.08, 0.02, [[0.12, 0], [0.155, 0.004], [0.12, 0.014]], 0xf4c020, 16); }],
  fire: ['head', (b) => { b.lathe('m', 0, 0.08, 0, [[0.13, 0], [0.128, 0.05], [0.1, 0.1], [0.05, 0.128], [0.01, 0.134]], 0xd8281c, 16); b.lathe('m', 0, 0.072, -0.03, [[0.12, 0], [0.18, -0.006], [0.12, 0.014]], 0xd8281c, 16); box(b, 'm', -0.012, 0.15, -0.1, 0.012, 0.225, 0.09, 0xe8b840); box(b, 'm', -0.03, 0.12, 0.118, 0.03, 0.175, 0.13, 0xe8b840); }],
  sunhat: ['head', (b) => { b.lathe('m', 0, 0.1, 0, [[0.1, 0], [0.098, 0.06], [0.06, 0.086], [0.01, 0.09]], 0xe8d8a8, 16); b.lathe('m', 0, 0.094, 0, [[0.1, 0.008], [0.2, -0.012], [0.1, 0.002]], 0xe0cc98, 18); b.lathe('m', 0, 0.104, 0, [[0.1015, 0], [0.1015, 0.024]], 0x8a3a2a, 16); }],
  trunk: ['head', (b) => { b.lathe('m', 0, 0.09, 0, [[0.09, 0], [0.12, 0.02], [0.09, 0.045]], 0xc0281e, 12); box(b, 'm', -0.34, 0.135, -0.2, 0.34, 0.36, 0.2, 0x6a3a22); box(b, 'm', -0.28, 0.36, -0.17, 0.24, 0.53, 0.16, 0x2f5a7a); for (const x of [-0.2, 0.2]) box(b, 'm', x - 0.02, 0.13, -0.205, x + 0.02, 0.365, 0.205, 0xd8b060); }, true],
  basket: ['head', (b) => { b.lathe('m', 0, 0.09, 0, [[0.09, 0], [0.12, 0.02], [0.09, 0.045]], 0xd8d0b8, 12); b.lathe('m', 0, 0.13, 0, [[0.19, 0], [0.3, 0.13], [0.28, 0.13], [0.18, 0.03]], 0xb08a50, 16); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.07; b.rod('m', [Math.cos(a) * r - 0.1, 0.25 + (i % 2) * 0.02, Math.sin(a) * r], [Math.cos(a) * r + 0.1, 0.27, Math.sin(a) * r + 0.04], 0.026, 0x9ab0bc, 6); } }, true],
  pack: ['chest', (b) => { box(b, 'm', -0.15, -0.24, -0.33, 0.15, 0.17, -0.13, 0x3a6a9a); box(b, 'm', -0.11, -0.2, -0.37, 0.11, 0, -0.33, 0x2c5278); strap(b, 0x2c5278); }],
  packo: ['chest', (b) => { box(b, 'm', -0.17, -0.26, -0.36, 0.17, 0.2, -0.13, 0x59633a); b.rod('m', [-0.2, 0.26, -0.24], [0.2, 0.26, -0.24], 0.07, 0x6a6a48, 9); strap(b, 0x3e4628); }],
  satchel: ['chest', (b) => { box(b, 'm', -0.13, -0.2, -0.28, 0.13, 0.13, -0.12, 0xa8432e); box(b, 'm', -0.13, -0.02, -0.295, 0.13, 0.13, -0.28, 0x8a3422); strap(b, 0x8a3422); }],
  case: ['handR', (b) => { box(b, 'm', -0.045, -0.42, -0.2, 0.045, -0.13, 0.2, 0x3a2418); box(b, 'm', -0.012, -0.13, -0.05, 0.012, -0.08, 0.05, 0x1a120c); }, true],
  purse: ['handL', (b) => { box(b, 'm', -0.05, -0.36, -0.14, 0.05, -0.14, 0.14, 0xb8405a); for (const z of [-0.09, 0.09]) box(b, 'm', -0.008, -0.14, z - 0.008, 0.008, -0.05, z + 0.008, 0x7a2438); }, true],
  bags: ['handR', (b) => { box(b, 'm', -0.07, -0.46, -0.16, 0.07, -0.14, 0.02, 0xe8a030); box(b, 'm', -0.06, -0.42, 0.03, 0.06, -0.14, 0.18, 0x3a8a8a); box(b, 'm', -0.006, -0.14, -0.1, 0.006, -0.06, 0.12, 0x6a5a3a); }, true],
  cans: ['handR', (b) => { b.lathe('m', 0, -0.52, 0, [[0.01, 0], [0.12, 0.004], [0.125, 0.26], [0.07, 0.33], [0.075, 0.38], [0.01, 0.39]], 0xc8ccd0, 14); b.rod('m', [-0.07, -0.16, 0], [0, -0.05, 0], 0.009, 0x8a8e92, 5); b.rod('m', [0.07, -0.16, 0], [0, -0.05, 0], 0.009, 0x8a8e92, 5); }, true],
  papers: ['handL', (b) => { box(b, 'm', -0.03, -0.18, -0.13, 0.03, 0.1, 0.14, 0xf0ece0); box(b, 'm', -0.034, -0.14, -0.1, 0.034, -0.11, 0.11, 0x3a3a3a); }, true],
  broom: ['handR', (b) => { b.rod('m', [0, 0.5, -0.06], [0, -0.62, 0.16], 0.014, 0xa07a48, 6); for (let i = 0; i < 7; i++) b.rod('m', [0, -0.6, 0.16], [-0.15 + i * 0.05, -0.9, 0.24], 0.012, 0xd8b868, 4); }, true],
  hoe: ['handR', (b) => { b.rod('m', [0, 0.45, -0.05], [0, -0.78, 0.16], 0.016, 0x8a6238, 6); box(b, 'm', -0.09, -0.86, 0.1, 0.09, -0.8, 0.34, 0x6a6e72); }, true],
  cane: ['handR', (b) => { b.rod('m', [0, 0.02, 0.02], [0, -0.74, 0.08], 0.013, 0x5a3820, 6); b.rod('m', [0, 0.02, 0.05], [0, 0.02, -0.06], 0.016, 0x5a3820, 6); }, true],
  stick: ['handR', (b) => b.rod('m', [0, 0.16, 0.04], [0, -0.62, 0.02], 0.014, 0x8a5a30, 6), true],
  sack: ['handR', (b) => b.lathe('m', 0, -0.72, -0.02, [[0.01, 0], [0.18, 0.05], [0.21, 0.26], [0.12, 0.5], [0.03, 0.62], [0.07, 0.72]], 0x22262a, 10), true],
  camera: ['handR', (b) => { box(b, 'm', -0.01, -0.03, 0.02, 0.15, 0.07, 0.08, 0x1c1e22); b.rod('m', [0.07, 0.02, 0.08], [0.07, 0.02, 0.15], 0.034, 0x2c2e34, 14); }, true],
  torch: ['handR', (b) => { b.rod('m', [0, -0.02, 0], [0, -0.05, 0.2], 0.022, 0x2a2c30, 8); b.lathe('beam', 0, -0.075, 0.21, [[0.01, 0], [0.034, 0.02], [0.01, 0.05]], 0xfff0c0, 8); }, true],
  kites: ['handR', (b) => { [0xe84a3a, 0x3a8ad0, 0xf0c040].forEach((h, i) => { const z = 0.05 + i * 0.03, y = 0.1 + i * 0.05, q = [[0, y + 0.3, z], [-0.26, y, z], [0, y - 0.3, z], [0.26, y, z]]; b.poly('m', q, [0, 0, 1], h); b.poly('m', [...q].reverse(), [0, 0, -1], h); }); }, true],
  umbrella: ['handR', (b) => { b.rod('m', [0, -0.1, 0], [0, 0.72, 0], 0.01, 0x5a5a5e, 6); for (let i = 0; i < 10; i++) { const a = i * 0.6283, c = a + 0.6283, v = (t) => [Math.sin(t) * 0.58, 0.52, Math.cos(t) * 0.58], n = [Math.sin(a + 0.31) * 0.5, 0.86, Math.cos(a + 0.31) * 0.5]; b.poly('m', [v(a), v(c), [0, 0.75, 0]], n, 0x1c2230); b.poly('m', [v(c), v(a), [0, 0.74, 0]], n.map((q) => -q), 0x3a4256); } }, true],
};
/** Clothes that change with whoever it is: the cloth of an umbrella. */
const HUE = { umbrella: [0x1c2230, 0x8a2432, 0x24508a, 0x2f7a52, 0xe0a030] };
const V = THREE.Vector3, m4 = new THREE.Matrix4(), n4 = new THREE.Matrix4(), p4 = new THREE.Matrix4(), a = new V(), ONE = new V(1, 1, 1);
export class GearView {
  constructor(scene, lamplit) { const M = { m: lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })), beam: new THREE.MeshBasicMaterial({ vertexColors: true }) }; this.kinds = {}; for (const [id, [bone, draw, flat]] of Object.entries(GEAR)) { const list = (HUE[id] ?? [null]).map((hue) => { const b = new Batch(); draw(b); return b.geometries().map(([mat, g]) => { if (hue !== null && hue !== HUE[id][0]) { const c = new THREE.Color(hue), k = new THREE.Color(HUE[id][0]), A = g.attributes.color; for (let i = 0; i < A.count; i++) if (Math.abs(A.getX(i) - k.r) < 0.01) A.setXYZ(i, c.r, c.g, c.b); } const o = new THREE.InstancedMesh(g, M[mat], 70); o.count = 0; o.frustumCulled = false; o.castShadow = mat === 'm'; o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.name = `gear ${id}`; scene.add(o); return o; }); }); this.kinds[id] = { bone, flat, list }; } }
  begin() { for (const k of Object.values(this.kinds)) for (const L of k.list) for (const o of L) o.count = 0; }
  /** body: the matrix the person is drawn with. at: a function that gives, for a bone, its place and its turn in the person's own frame. */
  put(id, body, at, which = 0) { const K = this.kinds[id]; if (!K) return; const L = K.list[Math.abs(which) % K.list.length], i = L[0].count; if (i >= 70) return; at(K.bone, n4); if (K.flat) { a.setFromMatrixPosition(n4); n4.makeTranslation(a); } m4.multiplyMatrices(body, n4); for (const o of L) { o.setMatrixAt(i, m4); o.count = i + 1; } }
  done() { for (const k of Object.values(this.kinds)) for (const L of k.list) for (const o of L) { o.visible = o.count > 0; if (o.count) o.instanceMatrix.needsUpdate = true; } }
}
void p4; void ONE;
