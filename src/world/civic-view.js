// The fire stations and the hospital as they are seen: two models from Blender (scripts/blender/civic.py). From afar a small one; the insides only when one is
// near enough to look in, and of the hospital only the parts round about.
import * as THREE from 'three';
import { fetchShape, shapeOf } from '../vehicles/bikes.js';
import { standing } from './layout.js';
import { HALLS, into } from './sites.js';
import { LIT_, lay, stoneAndPaint } from './thana-view.js';

const FAR = 1500, FINE = 80, IN = 16;
/** x0, x1, z0, z1 of each part of the inside, as civic.py cuts them. */
const PARTS = { hospital: { ina: [-22, 22, -47, -13.8], inb: [-42, 0, -13.8, 6.3], inc: [0, 42, -13.8, 6.3], ind: [-32, 0, 6.3, 35], ine: [0, 32, 6.3, 35] }, fire: { inside: [-20, 20, -23, 18] } };
const off = (p, [x0, x1, z0, z1]) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
export class CivicView {
  constructor(scene, mats) { this.scene = scene; this.mats = mats; this.sets = null; }
  #make() {
    const S = shapeOf('civic'), P = stoneAndPaint(this.mats), M = { ...P, tile: P.trim, plaster: P.wall } /* clean floors and ceilings */, part = (n, cast) => { const g = new THREE.Group(); g.name = n; for (const [mat, geo] of S[n] ?? []) { const o = new THREE.Mesh(lay(geo), M[mat] ?? M.paint); o.castShadow = cast && !LIT_.has(mat); o.receiveShadow = !LIT_.has(mat); if (mat === 'glass') o.renderOrder = 2; g.add(o); } return g; };
    this.sets = HALLS.map((t) => { const k = t.kind === 'hospital' ? 'hospital' : 'fire', g = new THREE.Group(); g.name = t.name; g.position.set(t.x, standing(t) + 0.05, t.z); g.rotation.y = t.yaw; const body = part(`${k}-body`, true), low = part(`${k}-body_lo`, true), ins = Object.entries(PARTS[k]).map(([n, box]) => ({ box, g: part(`${k}-${n}`, false) })); g.add(body, low, ...ins.map((q) => q.g)); g.visible = false; this.scene.add(g); return { t, g, body, low, ins }; });
  }
  /** e: the eye. */
  update(e, on) {
    if (!this.sets) { if (on && !this.coming && HALLS.some((t) => Math.hypot(t.x - e.x, t.z - e.z) < FAR)) this.coming = fetchShape('civic').then(() => this.#make()).catch(() => { this.coming = null; }); return; }
    for (const s of this.sets) { s.g.visible = on && Math.hypot(s.t.x - e.x, s.t.z - e.z) < FAR; if (!s.g.visible) continue; const h = into(s.t, e.x, e.z), d = off(h, [-s.t.w / 2, s.t.w / 2, -s.t.d / 2, s.t.d / 2]); s.body.visible = d < FINE; s.low.visible = !s.body.visible; for (const q of s.ins) q.g.visible = off(h, q.box) < IN; }
  }
}
