// The telephone itself, in his hand while he uses it: a violet back, three lenses, a dark glass front with the light of it on his face.
import * as THREE from 'three';
import { Sculpt, build } from '../vehicles/models.js';

const V = THREE.Vector3, a = new V(), ARM = { R: new V(-0.05, 1.28, 0.3) };
export class Handset {
  constructor(scene) { this.scene = scene; this.root = null; }
  #make() {
    const b = new Sculpt(), w = 0.037, h = 0.078, d = 0.0042, R = 0.011, edge = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= 5; i++) { const q = (c + i / 5) * Math.PI / 2, x = c === 0 || c === 3 ? w - R : R - w, y = c < 2 ? h - R : R - h; edge.push([x + Math.cos(q) * R, y + Math.sin(q) * R]); }
    b.poly('dark', edge.map(([x, y]) => [x, y, d]), [0, 0, 1], 0x08070a); b.poly('paint', [...edge].reverse().map(([x, y]) => [x, y, -d]), [0, 0, -1], 0x77687f); edge.forEach(([x, y], i) => { const [u, v] = edge[(i + 1) % edge.length], n = [y - v, u - x, 0].map((q) => -q), l = Math.hypot(...n) || 1; b.poly('chrome', [[x, y, -d], [u, v, -d], [u, v, d], [x, y, d]].reverse(), n.map((q) => q / l), 0x5a4f62); });
    b.block('paint', -0.0335, 0.036, -d - 0.0016, 0.001, 0.0735, -d + 0.001, 0x6c5e75); for (const [x, y] of [[-0.0245, 0.064], [-0.0245, 0.0455], [-0.0085, 0.0548]]) { b.rod('chrome', [x, y, -d], [x, y, -d - 0.0042], 0.0084, 0x8f8398, 20); b.rod('dark', [x, y, -d - 0.004], [x, y, -d - 0.0046], 0.0066, 0x07080c, 20); }
    const g = new THREE.Group(); g.add(build(b)); const s = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.86, h * 1.9), new THREE.MeshBasicMaterial({ color: 0x9a6ae0 })); s.position.z = d + 0.0004; g.add(s); g.visible = false; this.scene.add(g); return g;
  }
  /** One still moment: the game waits while he looks at it. */
  hold(who, at) { this.root ??= this.#make(); if (at.mode !== 'ground' || !who.root.visible) return; for (let i = 0; i < 14; i++) who.rig.update({ dt: 0.05, mode: 'part', speed: 0, look: 0, gaze: 0.34, arms: ARM, hold: 1 }); who.root.updateMatrixWorld(true); who.rig.world('fingersR', a); const y = who.root.rotation.y, g = this.root; g.position.set(a.x + Math.sin(y) * 0.02, a.y + 0.05, a.z + Math.cos(y) * 0.02); g.rotation.set(-0.42, y + Math.PI, 0, 'YXZ'); g.visible = true; this.who = who; }
  drop() { if (this.root) this.root.visible = false; if (this.who) this.who.view = undefined; this.who = null; }
}
