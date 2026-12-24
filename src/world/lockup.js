// The barred rooms at the police stations: a floor, a back wall, a bench, bars in front, and one gate that is only ever locked for you.
import * as THREE from 'three';
import { CELL, LOCKUPS } from '../story/law.js';
import { turnBox } from './collision.js';
import { groundHeight } from './layout.js';

const { w: W, d: D, h: H } = CELL;
export class Lockup {
  constructor(scene, col) {
    this.scene = scene; this.col = col; this.sets = null; this.shut = -1; for (const [i, c] of LOCKUPS.entries()) { c.y = groundHeight(c.x, c.z); const f = { x: c.x, y: c.y, z: c.z, yaw: c.yaw }, wall = (x0, x1, z0, z1, y0 = -0.4, y1 = H + 0.2) => turnBox({ x0, x1, y0, y1, z0, z1, soft: true, sheer: true }, f); col.add(`cell ${i}`, [turnBox({ x0: -W / 2, x1: W / 2, y0: -0.6, y1: 0.12, z0: -D / 2, z1: D / 2 }, f), wall(-W / 2, -W / 2 + 0.12, -D / 2, D / 2), wall(W / 2 - 0.12, W / 2, -D / 2, D / 2), wall(-W / 2, -0.55, D / 2 - 0.12, D / 2), wall(0.55, W / 2, D / 2 - 0.12, D / 2), wall(-W / 2, W / 2, -D / 2, D / 2, H, H + 0.2), turnBox({ x0: -W / 2 + 0.2, x1: W / 2 - 0.2, y0: 0.1, y1: 0.56, z0: -D / 2, z1: -D / 2 + 0.5 }, f)]); }
  }
  #make() {
    const paint = new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: 0.92 }), iron = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.5, metalness: 0.6 }), wood = new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.8 }), box = new THREE.BoxGeometry(1, 1, 1), rod = new THREE.CylinderGeometry(0.022, 0.022, 1, 8), slab = (g, m, x, y, z, a, b, c) => { const o = new THREE.Mesh(box, m); o.position.set(x, y, z); o.scale.set(a, b, c); o.castShadow = o.receiveShadow = true; g.add(o); };
    const bars = (g, from, to, y0, y1) => { const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.15)), I = new THREE.InstancedMesh(rod, iron, n + 1), m = new THREE.Matrix4(); for (let i = 0; i <= n; i++) I.setMatrixAt(i, m.makeScale(1, y1 - y0, 1).setPosition(from[0] + ((to[0] - from[0]) * i) / n, (y0 + y1) / 2, from[1] + ((to[1] - from[1]) * i) / n)); I.castShadow = true; I.frustumCulled = false; g.add(I); };
    this.sets = LOCKUPS.map((c) => { const g = new THREE.Group(), z = D / 2 - 0.06, x = W / 2 - 0.06; g.name = 'lock-up'; g.position.set(c.x, c.y, c.z); g.rotation.y = c.yaw; slab(g, paint, 0, -0.14, 0, W, 0.52, D); slab(g, paint, 0, H + 0.1, 0, W + 0.24, 0.2, D + 0.24); slab(g, paint, 0, H / 2, -D / 2 + 0.05, W, H, 0.1); slab(g, wood, 0, 0.53, -D / 2 + 0.3, W - 0.4, 0.07, 0.44); for (const s of [-1, 1]) { slab(g, paint, s * (W / 2 - 0.5), 0.3, -D / 2 + 0.3, 0.12, 0.42, 0.4); bars(g, [s * x, -D / 2 + 0.1], [s * x, z], 0.1, H); bars(g, [s * x, z], [s * 0.55, z], 0.1, H); slab(g, iron, s * x, H / 2, z, 0.09, H, 0.09); slab(g, iron, s * 0.55, H / 2, z, 0.07, H, 0.07); slab(g, iron, s * (W / 4 + 0.27), 1.2, z, W / 2 - 0.55, 0.06, 0.06); slab(g, iron, s * x, 1.2, 0, 0.06, 0.06, D - 0.1); }
      const gate = new THREE.Group(); gate.position.set(-0.52, 0, z); bars(gate, [0.06, 0], [1.0, 0], 0.14, H - 0.12); for (const y of [0.18, 1.2, H - 0.14]) slab(gate, iron, 0.52, y, 0, 1.0, 0.06, 0.06); slab(gate, iron, 0.92, 1.2, 0.02, 0.16, 0.24, 0.1); g.add(gate); g.userData.gate = gate; g.visible = false; this.scene.add(g); return g; });
  }
  /** Which one is locked, or -1. */
  lock(i) { if (i === this.shut) return; if (this.shut >= 0) this.col.remove('cell gate'); this.shut = i; if (i >= 0) { const c = LOCKUPS[i]; this.col.add('cell gate', [turnBox({ x0: -0.6, x1: 0.6, y0: 0, y1: H, z0: D / 2 - 0.12, z1: D / 2, soft: true, sheer: true }, { x: c.x, y: c.y, z: c.z, yaw: c.yaw })]); } }
  update(dt, p) { for (const [i, c] of LOCKUPS.entries()) { const near = Math.hypot(c.x - p.x, c.z - p.z) < 130; if (!near) { if (this.sets) this.sets[i].visible = false; continue; } if (!this.sets) this.#make(); const g = this.sets[i], G = g.userData.gate; g.visible = true; const want = this.shut === i ? 0 : -1.75; G.rotation.y += (want - G.rotation.y) * Math.min(1, dt * 5); } }
}
