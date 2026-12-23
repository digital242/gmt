// What the door, the water gate and its wheel look like, and how they move.
import * as THREE from 'three';
import { Batch } from './batch.js';
import { DOOR, GATE, WINCH } from './below-plan.js';
import { WELL } from './layout.js';
import { HINGE, LEAF } from './passage.js';

const STONE = 0x7a7264, BRASS = 0xc99b46;
export class PassageView {
  constructor(scene, mats, passage) {
    this.passage = passage; const put = (batch, parent) => { const g = new THREE.Group(); for (const [m, geo] of batch.geometries()) { const o = new THREE.Mesh(geo, mats[m]); o.castShadow = o.receiveShadow = m !== 'glow'; g.add(o); } parent.add(g); return g; };
    this.root = new THREE.Group(); scene.add(this.root); const h = DOOR.high, w = DOOR.half, spring = h * 0.62, top = (u) => { const c = Math.pow(Math.min(1, Math.abs(u) / w), 1.25), a = Math.acos(c), t = a / (Math.PI / 2); return spring + (h - spring) * (0.86 * Math.sin(a) + 0.14 * t * t); };
    // Two leaves of grey stone. u runs from the hinge to the middle.
    this.leaves = [-1, 1].map((s) => {
      const b = new Batch(), N = 10, x = (u) => (s < 0 ? u : -u), q = (m, pts, n, hex, k) => b.poly(m, s < 0 ? pts : [...pts].reverse(), n, hex, k);
      for (let i = 0; i < N; i++) { const a = (i / N) * w, e = ((i + 1) / N) * w, ta = top(w - a), te = top(w - e); q('stone', [[x(a), 0, 0], [x(e), 0, 0], [x(e), te, 0], [x(a), ta, 0]], [0, 0, 1], STONE, [0.6, 0.6, 1, 1]); q('stone', [[x(e), 0, -LEAF], [x(a), 0, -LEAF], [x(a), ta, -LEAF], [x(e), te, -LEAF]], [0, 0, -1], STONE, [0.6, 0.6, 1, 1]); }
      q('stone', [[x(w), 0, 0], [x(w), 0, -LEAF], [x(w), top(0), -LEAF], [x(w), top(0), 0]], [s < 0 ? 1 : -1, 0, 0], STONE, 0.8);
      // Carved panels, a border of teal light, and half of each brass ring.
      for (const [v0, v1] of [[0.35, 1.5], [1.75, 2.9]]) { for (const [u0, u1, a, c] of [[0.2, 1.3, v0, v0 + 0.08], [0.2, 1.3, v1 - 0.08, v1], [0.2, 0.28, v0, v1], [1.22, 1.3, v0, v1]]) { const l = Math.min(x(u0), x(u1)), r = Math.max(x(u0), x(u1)); b.box('stone', l, a, 0, r, c, 0.05, 0x9a8f78, { skip: '' }); } }
      { const l = x(w - 0.035), r = x(w), a = Math.min(l, r), c = Math.max(l, r); b.poly('glow', [[a, 0.05, 0.012], [c, 0.05, 0.012], [c, h - 0.25, 0.012], [a, h - 0.25, 0.012]], [0, 0, 1], 0x2fb8a6); }
      for (const [R, m] of [[0.95, 24], [0.68, 18], [0.42, 12]]) for (let k = 0; k < m; k++) { const t = (k / m) * 6.2832 + 0.13, px = Math.cos(t) * R, py = 3.05 + Math.sin(t) * R; if (Math.sign(px) !== s) continue; const lx = px - s * w; b.rod('metal', [lx, py, 0], [lx, py, 0.07], 0.045, BRASS, 8); }
      const g = put(b, this.root); g.position.set(s * w, -WELL.depth, HINGE); g.userData.s = s; return g;
    });
    { const b = new Batch(); b.box('stone', -DOOR.half - 0.05, -WELL.depth - 0.4, HINGE - LEAF, DOOR.half + 0.05, -WELL.depth + 0.008, -20, 0x6b5644, { skip: '' }); for (let i = 0; i < 5; i++) b.lathe('stone', -1.2 + i * 0.6, -WELL.depth, -20.2, [[0.16, 0], [0.17, 0.2], [0.12, 0.36], [0, 0.42]], 0xc9a67c, 10, 0.6); put(b, this.root); }
    // The anklet, once it is home in the middle of the rings.
    { const b = new Batch(); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832, c = ((i + 1) / 22) * 6.2832; b.rod('metal', [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], [Math.cos(c) * 0.1, Math.sin(c) * 0.1, 0], 0.014, 0xe0b050, 6); if (i % 3 === 0) b.lathe('metal', Math.cos(a) * 0.125, Math.sin(a) * 0.125 - 0.02, 0, [[0, 0], [0.018, 0.012], [0.014, 0.034], [0, 0.04]], 0xe8bd62, 6); } this.anklet = put(b, this.leaves[0]); this.anklet.position.set(DOOR.half - 0.12, 3.05, 0.08); this.anklet.visible = false; }
    // The water gate: brass bars that slide up into the wall.
    { const b = new Batch(), z0 = -GATE.half, z1 = GATE.half; for (let i = 0; i <= 8; i++) { const z = z0 + 0.08 + (i / 8) * (z1 - z0 - 0.16); b.rod('metal', [0, 0, z], [0, GATE.high, z], 0.045, 0xa87f3c, 7); b.lathe('metal', 0, -0.12, z, [[0, 0], [0.05, 0.12]], 0xa87f3c, 6); } for (const y of [0.35, 1.3, 2.25, 3]) b.box('metal', -0.05, y, z0, 0.05, y + 0.1, z1, 0x9a7236, { skip: '' }); this.bars = put(b, this.root); this.bars.position.set(GATE.x, GATE.y, GATE.z); }
    { const b = new Batch(); for (const e of [-0.28, 0.28]) b.box('wood', -0.08, 0, e - 0.07, 0.08, 1.25, e + 0.07, 0x5a3a24); b.box('stone', -0.4, 0, -0.5, 0.4, 0.14, 0.5, 0xb8916c); const g = put(b, this.root); g.position.set(WINCH.x, GATE.y, WINCH.z); const c = new Batch(); c.rod('wood', [0, 0, -0.5], [0, 0, 0.5], 0.09, 0x7a5236, 10); for (const e of [-0.45]) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832, d = ((i + 1) / 6) * 6.2832; c.rod('metal', [0, 0, e], [Math.cos(a) * 0.42, Math.sin(a) * 0.42, e], 0.028, BRASS, 6); for (let k = 0; k < 4; k++) { const p = a + ((d - a) * k) / 4, q = a + ((d - a) * (k + 1)) / 4; c.rod('metal', [Math.cos(p) * 0.42, Math.sin(p) * 0.42, e], [Math.cos(q) * 0.42, Math.sin(q) * 0.42, e], 0.03, BRASS, 6); } } this.wheel = put(c, g); this.wheel.position.y = 1.1; }
  }
  /** below: nothing under the doorstep needs drawing until somebody is near it. */
  update(level) {
    const p = this.passage, e = p.ajar, k = e * e * (3 - 2 * e); for (const l of this.leaves) { l.rotation.y = -l.userData.s * k * 1.52; l.visible = level !== 'city'; } this.anklet.visible = !!p.era && (p.doorOpen || this.fitted);
    this.bars.position.y = GATE.y + p.raised * 3.02; this.wheel.rotation.z = p.raised * 14; this.bars.visible = level !== 'above'; this.wheel.parent.visible = level === 'city';
  }
}
