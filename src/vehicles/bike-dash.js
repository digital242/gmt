// The dashboard on the bikes: one small canvas on the bars, painted twelve times
// a second, the way the car cabin and the flight decks do theirs. Speed, revs,
// gear, fuel, and the two lamps that matter. It steers with the fork because it
// is bolted to it, and it only shows for the man riding: helmet, tank and low
// cameras see it, everybody else sees a dark pod.
import * as THREE from 'three';
import { BIKES } from './bike-data.js';
import { dashValues } from '../story/adventure.js';

export class BikeDash {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = 256; this.canvas.height = 128;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.root = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.17, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.6 }));
    housing.castShadow = true;
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.135),
      new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    this.face.position.z = -0.024; this.face.rotation.y = Math.PI;
    this.root.add(housing, this.face);
    this.root.visible = false; this.v = null; this.tick = 0; this.last = '';
    this.paint(dashValues({}), 0, false);
  }
  /** Bolt it to this bike's bars. Safe before the model file arrives: the fork exists. */
  attach(v) {
    if (this.v === v) return;
    this.detach(); this.v = v;
    const grip = BIKES[v.model.id]?.grip ?? [0.3, 0.2, -0.1];
    this.root.position.set(0, grip[1] + 0.055, grip[2] + 0.055);
    this.root.rotation.set(-0.42, 0, 0);
    v.model.fork.add(this.root);
  }
  detach() { if (this.v) this.root.removeFromParent(); this.v = null; this.root.visible = false; }
  /** q: {v, rev, gear, fuel, miles, night, show}. Painted at 12 Hz, and only when changed. */
  update(dt, q) {
    if (!this.v) return;
    this.root.visible = !!q.show;
    if (!q.show) return;
    this.tick -= dt; if (this.tick > 0) return; this.tick = 1 / 12;
    const d = dashValues(q), key = `${d.kmh}|${d.rpm >> 7}|${d.gear}|${d.fuelPct}|${d.redline}|${d.lowFuel}|${Math.floor(q.miles ?? 0)}|${q.night ? 1 : 0}`;
    if (key === this.last) return; this.last = key;
    this.paint(d, q.miles ?? 0, q.night);
  }
  paint(d, miles, night) {
    const g = this.g;
    g.fillStyle = night ? '#0a1016' : '#101820'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#2c3a46'; g.lineWidth = 3; g.strokeRect(3, 3, 250, 122);
    // rev bar
    const revK = Math.min(1, (d.rpm - 1100) / 9900);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = i / 18 > revK ? '#22303c' : i > 14 ? '#e83a2a' : i > 11 ? '#f0a02a' : '#3ac86a';
      g.fillRect(14 + i * 12.6, 12, 9, 16);
    }
    g.fillStyle = '#e8f2f8'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = '700 56px Inter'; g.fillText(String(d.kmh), 14, 88);
    g.font = '700 17px Inter'; g.fillStyle = '#8ab4cc'; g.fillText('km/h', 118, 88);
    g.textAlign = 'right'; g.font = '700 52px Inter';
    g.fillStyle = d.gear === 'N' ? '#3ac86a' : '#ffd98a'; g.fillText(d.gear, 244, 88);
    g.font = '700 15px Inter'; g.fillStyle = '#8ab4cc'; g.textAlign = 'left';
    g.fillText(`${Math.floor(miles)} km`, 14, 114);
    if (d.fuelPct !== null) {
      g.fillStyle = d.lowFuel ? '#e83a2a' : '#8ab4cc';
      g.fillText(`FUEL ${d.fuelPct}%`, 96, 114);
      g.fillRect(96, 118, 84, 5); g.fillStyle = '#101820'; g.fillRect(96 + 84 * (d.fuelPct / 100), 118, 84 * (1 - d.fuelPct / 100), 5);
    }
    if (d.redline) { g.fillStyle = '#e83a2a'; g.beginPath(); g.arc(232, 20, 8, 0, 7); g.fill(); }
    if (d.lowFuel) { g.fillStyle = '#f0a02a'; g.beginPath(); g.arc(208, 20, 8, 0, 7); g.fill(); }
    this.tex.needsUpdate = true;
  }
}
