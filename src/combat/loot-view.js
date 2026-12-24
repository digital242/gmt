// The things on the ground: a fold of notes, a bunch of keys, a little bag, a flask. Each turns slowly, over a soft ring of light.
import * as THREE from 'three';
import { Sculpt, build } from '../vehicles/models.js';

const MAKE = {
  money() { const b = new Sculpt(); for (let i = 0; i < 5; i++) b.block('leather', -0.13 + i * 0.004, i * 0.016, -0.065, 0.13 + i * 0.004, 0.012 + i * 0.016, 0.065, i % 2 ? 0x7fae7a : 0x5f9a6a); b.block('leather', -0.035, -0.002, -0.068, 0.035, 0.084, 0.068, 0xe8dcc0); return b; },
  keys() { const b = new Sculpt(); b.ring('chrome', [0, 0.1, 0], 0.055, 0.008, 0xd9a441, 20); for (const [a, h] of [[-0.35, 0xc4c4c0], [0.3, 0xb98a3a]]) { const s = Math.sin(a), c = Math.cos(a); b.rod('chrome', [s * 0.05, 0.05, 0], [s * 0.19, 0.05 - c * 0.13, 0.01], 0.01, h, 7); b.block('chrome', s * 0.19 - 0.02, 0.045 - c * 0.13, 0, s * 0.19 + 0.02, 0.07 - c * 0.13, 0.014, h); } b.pad('paint', [0, 0.0, 0.02], [0.03, 0.045, 0.012], 0x17171a); return b; },
  thing() { const b = new Sculpt(); b.pad('leather', [0, 0.06, 0], [0.075, 0.065, 0.06], 0x7a3a5a); b.rod('leather', [0, 0.11, 0], [0, 0.15, 0], 0.026, 0x7a3a5a, 10); b.ring('chrome', [0, 0, 0], 0.001, 0.001, 0xd9a441, 3); b.tube('chrome', [[-0.03, 0.125, 0.015], [0, 0.12, 0.03], [0.03, 0.125, 0.015]], 0.006, 0xd9a441, 6); return b; },
  tea() { const b = new Sculpt(); b.rod('paint', [0, 0, 0], [0, 0.17, 0], 0.05, 0xb0281e, 18); b.rod('chrome', [0, 0.17, 0], [0, 0.2, 0], 0.044, 0xc4c4c0, 18); b.rod('chrome', [0, 0.2, 0], [0, 0.235, 0], 0.034, 0xc4c4c0, 18); return b; },
};
export class LootView {
  constructor(scene) { this.scene = scene; this.pool = []; this.on = new Map(); this.halo = null; }
  #get(type) { let q = this.pool.find((o) => o.type === type && !o.busy); if (!q) { const root = new THREE.Group(), body = build(MAKE[type]()); body.scale.setScalar(1.5); this.halo ??= new THREE.MeshBasicMaterial({ color: 0xffc870, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.25, 26), this.halo); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; root.add(body, ring); this.scene.add(root); q = { type, root, body }; this.pool.push(q); } q.busy = true; q.root.visible = true; return q; }
  update(list, t) { const live = new Set(list.map((q) => q.n)); for (const [n, q] of this.on) if (!live.has(n)) { q.busy = false; q.root.visible = false; this.on.delete(n); } for (const q of list) { let o = this.on.get(q.n); if (!o) this.on.set(q.n, (o = this.#get(q.type))); const up = Math.min(1, q.t * 3); o.root.position.set(q.x, q.y + 0.02, q.z); o.body.position.y = 0.14 + Math.sin(up * Math.PI) * 0.5 + Math.sin(t * 2.4 + q.n) * 0.03; o.body.rotation.y = t * 1.6 + q.n; } }
}
