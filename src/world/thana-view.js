// The police stations as they are seen: one model from Blender, standing in three places; the barrier at the gate, and the gates of the cells below.
import * as THREE from 'three';
import { fetchShape, shapeOf } from '../vehicles/bikes.js';
import { lamplit } from './lamplight.js';
import { standing } from './layout.js';
import { THANAS, into } from './sites.js';
import { CELLS, HOUSE, PASS, YARD } from './thana-plan.js';

const FAR = 1500, FINE = 95, IN = 60; export const LIT_ = new Set(['tube', 'lamp', 'screen', 'glass']);
/** Cloth, stone and paint are laid on along the side a face looks to, four metres to a picture. */
export function lay(g) { if (g.attributes.uv) return g; const P = g.attributes.position, N = g.attributes.normal, a = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const x = Math.abs(N.getX(i)), y = Math.abs(N.getY(i)), z = Math.abs(N.getZ(i)), top = y >= x && y >= z; a[i * 2] = (top || z >= x ? P.getX(i) : P.getZ(i)) / 4; a[i * 2 + 1] = (top ? P.getZ(i) : P.getY(i)) / 4; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g; }
/** What the public buildings are made of. T: the materials of the city. */
export function stoneAndPaint(T) {
    const std = (o) => lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, ...o })), of = (m, o = {}) => ({ map: T[m].map, normalMap: T[m].normalMap, normalScale: T[m].normalScale.clone(), ...o });
  return { wall: std({ normalMap: T.plaster.normalMap, normalScale: T.plaster.normalScale.clone().multiplyScalar(0.5), roughness: 0.82 }), plaster: std(of('plaster', { roughness: 0.9 })), concrete: std(of('slab', { roughness: 0.88 })), stone: std(of('slab', { roughness: 0.55 })), brick: std(of('flag', { roughness: 0.85 })), asphalt: std(of('tar', { roughness: 0.95 })), tile: std(of('slab', { roughness: 0.32 })), wood: std(of('wood', { roughness: 0.5 })), trim: std({ roughness: 0.42 }), sign: std({ roughness: 0.4 }), paint: std({ roughness: 0.45 }), dark: std({ roughness: 0.6 }), leather: std({ roughness: 0.7 }), cloth: std({ roughness: 0.95 }), chrome: std({ roughness: 0.28, metalness: 0.75 }), iron: std({ roughness: 0.5, metalness: 0.55 }), gold: std({ roughness: 0.3, metalness: 0.8 }), visor: std({ roughness: 0.08, metalness: 0.3 }), glass: std({ roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.42, depthWrite: false }), red: std({ roughness: 0.3 }), tube: new THREE.MeshBasicMaterial({ vertexColors: true }), lamp: new THREE.MeshBasicMaterial({ vertexColors: true }), screen: new THREE.MeshBasicMaterial({ vertexColors: true }) }; for (const [k, m] of Object.entries(M)) m.name = `thana ${k}`; M.tube.color.setScalar(1.5); this.M = M;
}
export class ThanaView {
  constructor(scene, mats) { this.scene = scene; this.mats = mats; this.sets = null; }
  #make() {
    const S = shapeOf('thana'), M = stoneAndPaint(this.mats);
    const part = (n, cast = true) => { const g = new THREE.Group(); g.name = n; for (const [mat, geo] of S[n] ?? []) { const m = M[mat] ?? M.paint, o = new THREE.Mesh(lay(geo), m); o.castShadow = cast && !LIT_.has(mat); o.receiveShadow = !LIT_.has(mat); if (mat === 'glass') o.renderOrder = 2; o.name = `${n} ${mat}`; g.add(o); } return g; };
    this.sets = THANAS.map((t, i) => { const g = new THREE.Group(); g.name = t.name; g.position.set(t.x, standing(t), t.z); g.rotation.y = t.yaw; const body = part('thana-body'), low = part('thana-body_lo'), inside = part('thana-inside', false), cellar = part('thana-cellar', false), bar = part('bar-body'), gates = CELLS.map((c) => { const q = part('gate-body', false); q.position.set(c.side > 0 ? PASS.x0 : PASS.x1, HOUSE.b, c.z - 0.52); cellar.add(q); return q; }); bar.position.set(YARD.gate[1] + 0.05, 1.05, 12.92); g.add(body, low, inside, cellar, bar); g.visible = false; this.scene.add(g); return { i, t, g, body, low, inside, cellar, bar, gates, up: 0, open: 1 }; });
  }
  /** e: the eye. p: he himself. shut: which jail has him behind bars, or -1. */
  update(dt, e, p, on, shut) {
    const near = on ? THANAS.reduce((a, t) => Math.min(a, Math.hypot(t.x - e.x, t.z - e.z)), Infinity) : Infinity; if (!this.sets) { if (near < FAR && !this.coming) this.coming = fetchShape('thana').then(() => this.#make()).catch(() => { this.coming = null; }); return; }
    for (const s of this.sets) {
      const d = Math.hypot(s.t.x - e.x, s.t.z - e.z); s.g.visible = on && d < FAR; if (!s.g.visible) continue; const fine = d < FINE, h = into(s.t, e.x, e.z), home = h.x > HOUSE.x0 && h.x < HOUSE.bow && h.z > HOUSE.z0 && h.z < HOUSE.z1, under = home && e.y < s.g.position.y + HOUSE.cb; s.body.visible = fine; s.low.visible = !fine; s.inside.visible = d < IN; s.cellar.visible = d < 32 && (home || p.y < s.g.position.y - 0.5); s.bar.visible = fine; void under;
      const q = into(s.t, p.x, p.z), want = Math.abs(q.x - (YARD.gate[0] + YARD.gate[1]) / 2) < 7 && Math.abs(q.z - 13) < 11 ? 1.32 : 0; s.up += (want - s.up) * Math.min(1, dt * 2.6); s.bar.rotation.z = -s.up; const o = shut === s.i ? 0 : 1; s.open += (o - s.open) * Math.min(1, dt * 5); s.gates[0].rotation.y = -s.open * 1.75;
    }
  }
}
