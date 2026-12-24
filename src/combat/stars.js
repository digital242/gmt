// Throwing stars in the air: from his hand to whoever they were meant for, or on into the dark.
import * as THREE from 'three';

const FAST = 19;
export class Stars {
  constructor(scene) { this.scene = scene; this.list = []; this.free = []; }
  #make() { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.02 : 0.066; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); this.geo ??= new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false }); this.mat ??= new THREE.MeshStandardMaterial({ color: 0xc8d0d6, metalness: 0.8, roughness: 0.3, emissive: 0x3a4048 }); const m = new THREE.Mesh(this.geo, this.mat); this.scene.add(m); return m; }
  go(from, yaw, to) { const m = this.free.pop() ?? this.#make(); m.visible = true; m.position.set(from.x + Math.sin(yaw) * 0.5, from.y + 1.35, from.z + Math.cos(yaw) * 0.5); this.list.push({ m, to, t: -0.12, yaw }); }
  /** Returns the ones that have arrived. */
  update(dt) {
    const out = []; this.list = this.list.filter((q) => { q.t += dt; if (q.t < 0) return true; const p = q.m.position, T = q.to && !q.to.gone ? q.to.pos : null, dx = T ? T.x - p.x : Math.sin(q.yaw), dy = T ? T.y + 1.25 - p.y : 0, dz = T ? T.z - p.z : Math.cos(q.yaw), l = Math.hypot(dx, dy, dz) || 1, s = Math.min(l, FAST * dt); if (T && l < 0.35) { out.push(q); return this.#end(q); } p.x += (dx / l) * s; p.y += (dy / l) * s; p.z += (dz / l) * s; q.m.rotation.set(Math.PI / 2 - 0.3, 0, q.t * 34); return q.t < 1.1 || this.#end(q); }); return out;
  }
  #end(q) { q.m.visible = false; this.free.push(q.m); return false; }
}
