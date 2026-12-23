// The glass lift on the outside of the tower. It is a real floor that really goes up: nobody is ever put anywhere.
import * as THREE from 'three';
import { clamp, damp } from '../core/math.js';
import { Batch } from './batch.js';
import { KERB, LIFT } from './metro-plan.js';
import { lamplit } from './lamplight.js';

const H = 2.7, IN = KERB + 0.12;
export class Lift {
  constructor(scene, col) { this.col = col; this.y = IN; this.v = 0; this.to = IN; this.scene = scene; this.mesh = null; this.doors = 1; this.open = true; this.wait = 0; }
  get up() { return this.to > 10; }
  get still() { return this.y === this.to; }
  /** Is somebody standing in it? */
  holds(p) { return Math.abs(p.x - LIFT.x) < LIFT.half - 0.1 && Math.abs(p.z - LIFT.z) < LIFT.half - 0.1 && Math.abs(p.y - this.y) < 0.7; }
  go(up) { this.to = up ? LIFT.top + 0.02 : IN; this.wait = 1.1; }
  #make() {
    const b = new Batch(), h = LIFT.half; b.box('a', -h, -0.14, -h, h, 0, h, 0x57504a, { skip: '' }); b.box('a', -h, H, -h, h, H + 0.16, h, 0x9a7a34, { skip: '' }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('a', x * (h - 0.05) - 0.05, 0, z * (h - 0.05) - 0.05, x * (h - 0.05) + 0.05, H, z * (h - 0.05) + 0.05, 0xb98a3a); for (const x of [-1, 1]) b.box('a', x * (h - 0.03) - 0.03, 0.95, -h, x * (h - 0.03) + 0.03, 1.02, h, 0xb98a3a, { skip: '' }); for (const x of [-0.7, 0.7]) b.box('b', x - 0.4, H - 0.05, -0.5, x + 0.4, H - 0.01, 0.5, 0xfff0d0, { skip: '' }); for (const s of [-1, 1]) b.poly('c', s > 0 ? [[h, 0, h], [h, 0, -h], [h, H, -h], [h, H, h]] : [[-h, 0, -h], [-h, 0, h], [-h, H, h], [-h, H, -h]], [s, 0, 0], 0xffffff);
    const M = { a: lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 })), b: new THREE.MeshBasicMaterial({ vertexColors: true }), c: new THREE.MeshPhysicalMaterial({ color: 0x6a8a90, transparent: true, opacity: 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }) }; this.mesh = new THREE.Group(); for (const [k, g] of b.geometries()) { const o = new THREE.Mesh(g, M[k]); o.castShadow = k === 'a'; o.receiveShadow = k === 'a'; this.mesh.add(o); }
    this.leaves = [-1, 1].map((s) => { const o = new THREE.Mesh(new THREE.BoxGeometry(h, H - 0.05, 0.04), M.c); o.userData.s = s; this.mesh.add(o); return o; }); this.scene.add(this.mesh);
  }
  update(dt, p) {
    if (!this.mesh) this.#make(); const was = this.y; if (this.wait > 0) this.wait -= dt; else if (this.y !== this.to) { const left = this.to - this.y, want = clamp(left * 0.9, -LIFT.speed, LIFT.speed); this.v += (want - this.v) * damp(2.2, dt); if (Math.abs(left) < 0.02) { this.y = this.to; this.v = 0; } else this.y += Math.sign(left) * Math.min(Math.abs(left), Math.max(0.12, Math.abs(this.v)) * dt); }
    const shut = this.wait > 0 || !this.still; this.doors += ((shut ? 0 : 1) - this.doors) * damp(5, dt); const { x, z, half: h } = LIFT, y = this.y, W = 0.06, roof = this.up && this.still, box = (x0, x1, z0, z1, y0, y1, sheer = true) => ({ x0, x1, z0, z1, y0, y1, soft: true, sheer });
    if (was !== this.y || !this.laid || this.shut !== shut) { // the cage moves as one piece with whoever is in it
      this.laid = true; this.shut = shut; this.col.add('lift', [box(x - h, x + h, z - h, z + h, y - 0.5, y), box(x - h, x - h + W, z - h, z + h, y, y + H), box(x + h - W, x + h, z - h, z + h, y, y + H), ...(shut || !roof ? [box(x - h, x + h, z - h, z - h + W, y, y + H)] : []), ...(shut || roof ? [box(x - h, x + h, z + h - W, z + h, y, y + H)] : []), ...(y > 3 ? [box(x - h - 0.1, x + h + 0.1, z - h, z + h + 0.1, -1, 2.6)] : []), ...(this.up && this.still ? [] : [box(x - h, x + h, z - h - 0.16, z - h - 0.02, LIFT.top, LIFT.top + 1.25)])]);
      if (p && Math.abs(p.x - x) < h && Math.abs(p.z - z) < h && p.y > was - 0.3 && p.y < was + 1.2) p.y += this.y - was; }
    this.mesh.position.set(x, y, z); for (const o of this.leaves) { const s = o.userData.s, front = roof || (this.up && this.y > LIFT.top - 1) ? -1 : 1; o.position.set(s * (h / 2 + this.doors * h * 0.46), H / 2, front * (h - 0.03)); }
  }
}
