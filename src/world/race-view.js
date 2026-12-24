// The gate you are riding for, and a fainter one where it leads: two posts and a band of light between them.
import * as THREE from 'three';
import { PLAIN } from './atlas.js';
import { HALF, LAP, LINE, onLap } from './circuit-plan.js';
import { groundHeight } from './layout.js';
import { RACE } from './showroom-plan.js';

/** The lap itself: tar, a white line down either side, red and white where it bends, and a chequered band to cross. */
function lap() {
  const P = [], C = [], I = [], n = LAP.length, c = new THREE.Color(), strip = (from, to, y, hex, keep = () => true) => { for (let i = 0; i < n; i++) { const h = hex(i); if (h === null || !keep(i)) continue; const k = P.length / 3; c.set(h); for (const [j, off] of [[i, from], [i, to], [(i + 1) % n, from], [(i + 1) % n, to]]) { const q = LAP[j]; P.push(q.x + q.tz * off, PLAIN + y, q.z - q.tx * off); C.push(c.r, c.g, c.b); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } };
  strip(-HALF, HALF, 0.02, () => 0x35363a); for (const s of [1, -1]) { strip(s * (HALF - 0.45) - 0.1, s * (HALF - 0.45) + 0.1, 0.03, () => 0xe8e6e0); strip(Math.min(s * HALF, s * (HALF + 1.2)), Math.max(s * HALF, s * (HALF + 1.2)), 0.035, (i) => (Math.abs(LAP[i].bend) > 0.0045 ? (i % 2 ? 0xc8281e : 0xf0eee8) : null)); }
  const L = onLap(LINE), t = [Math.sin(L.yaw), Math.cos(L.yaw)]; for (let a = 0; a < 3; a++) for (let b = 0; b < 16; b++) { const k = P.length / 3, u = b - 8, v = a - 1.5; c.set((a + b) % 2 ? 0x151517 : 0xf4f2ec); for (const [x, y] of [[u, v], [u + 1, v], [u, v + 1], [u + 1, v + 1]]) { P.push(L.x + t[1] * x + t[0] * y, PLAIN + 0.045, L.z - t[0] * x + t[1] * y); C.push(c.r, c.g, c.b); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; o.name = 'circuit'; return o;
}
export class RaceView {
  constructor(scene) { this.scene = scene; this.gates = null; }
  #make() { const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), post = new THREE.CylinderGeometry(0.14, 0.14, 7, 10), band = new THREE.CylinderGeometry(9.4, 9.4, 1.1, 48, 1, true), ring = new THREE.RingGeometry(9.0, 9.5, 48); this.gates = [[0xffb040, 0.85, 0.42], [0x43cdbb, 0.3, 0.14]].map(([c, a, b]) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(post, mat(c, a)); o.position.set(Math.cos((i / 2 + 0.25) * Math.PI) * 9.4, 3.5, Math.sin((i / 2 + 0.25) * Math.PI) * 9.4); g.add(o); } const w = new THREE.Mesh(band, mat(c, b)), f = new THREE.Mesh(ring, mat(c, b)); w.position.y = 6.3; f.rotation.x = -Math.PI / 2; f.position.y = 0.06; g.add(w, f); g.visible = false; g.renderOrder = 4; this.scene.add(g); return g; }); }
  /** The road is there whenever somebody is near enough to see it. */
  road(p) { const d = Math.hypot(Math.max(3066 - p.x, 0, p.x - 4262), Math.max(-300 - p.z, 0, p.z - 640)), on = d < 500 && p.y > -6; if (on && !this.lap) this.scene.add((this.lap = lap())); if (this.lap) this.lap.visible = on; }
  update(race, t) { if (!race?.on) { if (this.gates) for (const g of this.gates) g.visible = false; return; } if (!this.gates) this.#make(); this.gates.forEach((g, i) => { const q = RACE.gates[race.at + i]; g.visible = !!q; if (q) { g.position.set(q[0], groundHeight(q[0], q[1]) + 0.14, q[1]); g.rotation.y = 0; g.children[4].position.y = 6.3 + Math.sin(t * 2.2) * 0.25; } }); }
}
