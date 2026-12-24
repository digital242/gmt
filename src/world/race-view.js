// The gate you are riding for, and a fainter one where it leads: two posts and a band of light between them.
import * as THREE from 'three';
import { groundHeight } from './layout.js';
import { RACE } from './showroom-plan.js';

export class RaceView {
  constructor(scene) { this.scene = scene; this.gates = null; }
  #make() { const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), post = new THREE.CylinderGeometry(0.14, 0.14, 7, 10), band = new THREE.CylinderGeometry(9.4, 9.4, 1.1, 48, 1, true), ring = new THREE.RingGeometry(9.0, 9.5, 48); this.gates = [[0xffb040, 0.85, 0.42], [0x43cdbb, 0.3, 0.14]].map(([c, a, b]) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(post, mat(c, a)); o.position.set(Math.cos((i / 2 + 0.25) * Math.PI) * 9.4, 3.5, Math.sin((i / 2 + 0.25) * Math.PI) * 9.4); g.add(o); } const w = new THREE.Mesh(band, mat(c, b)), f = new THREE.Mesh(ring, mat(c, b)); w.position.y = 6.3; f.rotation.x = -Math.PI / 2; f.position.y = 0.06; g.add(w, f); g.visible = false; g.renderOrder = 4; this.scene.add(g); return g; }); }
  update(race, t) { if (!race?.on) { if (this.gates) for (const g of this.gates) g.visible = false; return; } if (!this.gates) this.#make(); this.gates.forEach((g, i) => { const q = RACE.gates[race.at + i]; g.visible = !!q; if (q) { g.position.set(q[0], groundHeight(q[0], q[1]) + 0.14, q[1]); g.rotation.y = 0; g.children[4].position.y = 6.3 + Math.sin(t * 2.2) * 0.25; } }); }
}
