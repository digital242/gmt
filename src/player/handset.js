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
    const g = new THREE.Group(); g.add(build(b)); const s = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.86, h * 1.9), new THREE.MeshBasicMaterial({ map: this.#glass(), toneMapped: false })); s.position.z = d + 0.0004; g.add(s); g.visible = false; this.scene.add(g); return g;
  }
  #glass() { const c = document.createElement('canvas'); c.width = 384; c.height = 826; this.ink = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; return this.tex; }
  /** What stands on the big one stands on this one as well. S: { time, money, title, rows } */
  paint(S) {
    this.root ??= this.#make(); const g = this.ink, W = 384, H = 826, box = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, say = (t, x, y, px, f, max, to = 'left') => { g.font = `700 ${px}px Inter`; g.textAlign = to; g.fillStyle = f; let s = String(t); while (max && s.length > 3 && g.measureText(s).width > max) s = `${s.slice(0, -2).trimEnd()}…`; g.fillText(s, x, y); };
    const b = g.createLinearGradient(0, 0, 0, H); for (const [k, q] of [[0, '#7446d4'], [0.22, '#2c1658'], [0.62, '#150a24'], [0.86, '#8e3868'], [1, '#f0a04c']]) b.addColorStop(k, q); g.fillStyle = b; g.fillRect(0, 0, W, H); box(W / 2 - 58, 18, 116, 34, 17, '#050406'); say(S.time, 32, 44, 24, '#f3f1ea'); [9, 14, 19, 24].forEach((h, i) => box(300 + i * 8, 44 - h, 5, h, 1.5, '#f3f1ea')); box(338, 24, 24, 18, 4, '#f3f1ea');
    say(S.title, 28, 118, 42, '#f3f1ea', 210); say(S.money, W - 28, 116, 26, '#ff5a4a', 130, 'right'); S.rows.slice(0, 7).forEach((r, i) => { const y = 146 + i * 82; box(20, y, W - 40, 72, 20, i ? 'rgba(243,241,234,.13)' : 'rgba(217,18,11,.5)'); say(i + 1, 36, y + 45, 24, '#ff7a5a'); say(r.name, 68, y + (r.sub ? 32 : 45), 25, '#f3f1ea', W - 104); if (r.sub) say(r.sub, 68, y + 58, 17, 'rgba(243,241,234,.75)', W - 104); }); box(W / 2 - 74, H - 84, 148, 50, 25, '#f3f1ea'); say('Put away', W / 2, H - 52, 23, '#17101f', 140, 'center'); this.tex.needsUpdate = true;
  }
  /** One still moment: the game waits while he looks at it. */
  hold(who, at, S) { this.root ??= this.#make(); if (S) this.paint(S); if (at.mode !== 'ground' || !who.root.visible) return; for (let i = 0; i < 14; i++) who.rig.update({ dt: 0.05, mode: 'part', speed: 0, look: 0, gaze: 0.34, arms: ARM, hold: 1 }); who.root.updateMatrixWorld(true); who.rig.world('fingersR', a); const y = who.root.rotation.y, g = this.root; g.position.set(a.x + Math.sin(y) * 0.02, a.y + 0.05, a.z + Math.cos(y) * 0.02); g.rotation.set(-0.42, y + Math.PI, 0, 'YXZ'); g.visible = true; this.who = who; }
  drop() { if (this.root) this.root.visible = false; if (this.who) this.who.view = undefined; this.who = null; }
}
