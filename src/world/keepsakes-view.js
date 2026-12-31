// The glint of a keepsake: one small gold ring per Easter egg, turning slowly, shown only
// when the player is near enough to wonder about it. Sixteen meshes, no per-frame allocation.
import * as THREE from 'three';
import { EGGS } from '../story/keepsakes.js';
import { groundHeight } from './layout.js';

export class KeepsakesView {
  constructor(scene, keepsakes, floor = groundHeight) {
    this.floor = floor; // what he would stand on there: a yard or a step lies higher than the ground under it
    this.keepsakes = keepsakes;
    this.group = new THREE.Group();
    const geo = new THREE.TorusGeometry(0.22, 0.045, 10, 28);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffc84d });
    this.rings = EGGS.map((e) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(e.x, (e.y ?? groundHeight(e.x, e.z)) + 0.9, e.z);
      m.visible = false;
      this.group.add(m);
      return m;
    });
    scene.add(this.group);
    this.t = 0;
  }
  update(dt, pos) {
    this.t += dt;
    EGGS.forEach((e, i) => {
      const m = this.rings[i];
      const near = Math.hypot(e.x - pos.x, e.z - pos.z) < 55 && !this.keepsakes.found.has(e.id);
      m.visible = near;
      if (near) {
        m.rotation.y = this.t * 1.6;
        m.position.y = (e.y ?? this.floor(e.x, e.z)) + 0.9 + Math.sin(this.t * 2.2 + i) * 0.12;
      }
    });
  }
}
