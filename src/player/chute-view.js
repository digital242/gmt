// The cloth over his head: nine cells full of air, and the lines that lead down to his hands.
import * as THREE from 'three';
import { Sculpt } from '../vehicles/models.js';

export class ChuteView {
  constructor(scene) {
    const s = new Sculpt(), W = 4.6, D = 1.35, H = 6.2, N = 27, at = (i, v, low) => { const u = (i / N) * 2 - 1, a = u * 0.95, cell = Math.abs(Math.sin((i / 3) * Math.PI)) * 0.13; return [Math.sin(a) * W, H - (1 - Math.cos(a)) * 3.4 + (low ? 0 : 0.42 * Math.sin(Math.min(1, v * 1.25 + 0.12) * Math.PI) + cell), D - v * D * 2 + 0.2]; }, V = [0, 0.15, 0.35, 0.6, 0.85, 1];
    for (let c = 0; c < 9; c++) { const hex = [0xd9180e, 0xf2f1ec, 0x16181c][c % 3 === 0 ? 0 : c % 3 === 1 ? 1 : 0], I = [0, 1, 2, 3].map((k) => c * 3 + k); for (const low of [false, true]) s.grid('leather', I.map((i) => V.map((v) => at(i, v, low))), low ? 0xb0140c : hex, low); }
    const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); this.root = new THREE.Group(); this.cloth = new THREE.Group(); for (const [, g] of s.geometries()) { const m = new THREE.Mesh(g, M); m.castShadow = true; this.cloth.add(m); }
    const P = []; for (const x of [-1, 1]) for (let i = 0; i <= 4; i++) for (const v of [0.05, 0.5, 0.95]) { const e = at(Math.round(N / 2 + x * (i * 3 + 1.5)), v, true); P.push(x * 0.24, 1.5, 0.02, x * 0.3, 2.3, 0.02, x * 0.3, 2.3, 0.02, ...e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd8d8d4, transparent: true, opacity: 0.7 })); this.root.add(this.cloth, this.lines); this.root.rotation.order = 'YXZ'; this.root.visible = false; scene.add(this.root); this.rest = 0;
  }
  /** c: the Chute. p: him. */
  update(dt, c, p) {
    if (c.state === 'glide') { this.rest = 1.6; const o = c.open, k = o * o * (3 - 2 * o); this.root.visible = true; this.root.position.set(p.x, p.y, p.z); this.root.rotation.set(c.swing, c.yaw, c.tilt); this.cloth.scale.set(0.12 + 0.88 * k, 0.4 + 0.6 * Math.min(1, o * 1.6), 0.3 + 0.7 * k); this.cloth.position.y = (1 - Math.min(1, o * 1.6)) * 2.4; this.lines.visible = o > 0.5; this.lines.scale.copy(this.cloth.scale).setY(1); this.up = p.y; }
    else if (this.rest > 0) { this.rest -= dt; const k = Math.max(0, this.rest / 1.6); this.lines.visible = false; this.cloth.position.y -= dt * 4.4; this.root.position.x -= Math.sin(this.root.rotation.y) * dt * 1.6; this.root.position.z -= Math.cos(this.root.rotation.y) * dt * 1.6; this.cloth.scale.y = 0.15 + 0.85 * k; if (this.rest <= 0) this.root.visible = false; }
  }
}
