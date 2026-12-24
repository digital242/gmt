// Shehzada Motors from the inside: white paint, a floor one can see one's face in, glass to the street, the cars drawn large on
// three walls, and a stand of glass beside every one of them. Made when somebody comes near.
import * as THREE from 'three';
import { CARS } from '../vehicles/car-data.js';
import { lettering, place } from '../vehicles/models.js';
import { natureOf, whatOf } from '../vehicles/names.js';
import { lamplit } from './lamplight.js';
import { FLEET, ROOMS } from './showroom-plan.js';

export const QUOTE = 'MONEY CAN BUY HAPPINESS';
const R = ROOMS.motors, W = R.x1 - R.x0, D = R.z1 - R.z0, MX = (R.x0 + R.x1) / 2, MZ = (R.z0 + R.z1) / 2, T = 0.36, lit = (o) => { const m = new THREE.MeshStandardMaterial(o); lamplit(m); return m; };
function tiles() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f4f5f6'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#c9ccd0'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 7.5); t.anisotropy = 8; return t; }
export class ShowroomView {
  constructor(scene) { this.root = new THREE.Group(); this.root.name = 'showroom'; this.root.visible = false; scene.add(this.root); this.made = false; }
  #plane(w, h, m, x, y, z, ry = 0, rx = 0) { const o = place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, ry, rx); o.receiveShadow = !m.transparent; this.root.add(o); return o; }
  #make() {
    this.made = true; const y = R.y, h = R.top, white = lit({ color: 0xf6f7f8, roughness: 0.5 }), shine = new THREE.MeshBasicMaterial({ color: 0xffffff }), steel = lit({ color: 0xc8ccd0, roughness: 0.2, metalness: 0.9 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xdfeef2, roughness: 0.02, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
    this.#plane(W - 2 * T, D, lit({ map: tiles(), roughness: 0.1, metalness: 0.05, envMapIntensity: 0.9 }), MX, y + 0.006, MZ, 0, -Math.PI / 2); this.#plane(W - 2 * T, D, white, MX, h - 0.14, MZ, 0, Math.PI / 2);
    this.#plane(D, h, white, R.x0 + T + 0.03, y + h / 2, MZ, Math.PI / 2); this.#plane(D, h, white, R.x1 - T - 0.03, y + h / 2, MZ, -Math.PI / 2); this.#plane(W, h, white, MX, y + h / 2, R.z1 - 0.05, Math.PI);
    // Light: long strips over the cars, and a frame of it round the middle.
    const bars = []; for (const x of [2454.1, 2460.15, 2471.25, 2477.3]) bars.push([x, MZ, 0.1, D - 2.4]); for (const s of [-1, 1]) bars.push([2465.7 + s * 2.1, MZ, 0.07, D - 1.6], [2465.7, MZ + s * (D / 2 - 0.8), 4.2, 0.07]); const box = new THREE.BoxGeometry(1, 1, 1), strips = new THREE.InstancedMesh(box, shine, bars.length), m = new THREE.Matrix4(); bars.forEach(([x, z, w, d], i) => strips.setMatrixAt(i, m.makeScale(w, 0.035, d).setPosition(x, h - 0.17, z))); this.root.add(strips);
    // The drawings.
    const wall = (name, w, k, x, Y, z, ry) => { const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}pictures/wall-${name}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.#plane(w, w * k, lit({ map: t, roughness: 0.55 }), x, Y, z, ry); };
    wall('west', 16.8, 400 / 2048, R.x0 + T + 0.045, y + 2.7, MZ, Math.PI / 2); wall('east', 16.8, 400 / 2048, R.x1 - T - 0.045, y + 2.7, MZ, -Math.PI / 2); wall('back', 14.6, 440 / 2048, MX, y + 1.95, R.z1 - 0.07, Math.PI);
    this.root.add(place(lettering(QUOTE, 13.5, 0.86, '#111214'), MX, y + 3.98, R.z1 - 0.09, Math.PI));
    // Glass to the street, floor to ceiling, on either side of the way in.
    for (const [a, b] of [[R.x0 + 0.5, MX - 5.1], [MX + 5.1, R.x1 - 0.5]]) { const n = 3, w = (b - a) / n; for (let i = 0; i < n; i++) { const o = this.#plane(w - 0.03, h - 0.62, glass, a + w * (i + 0.5), y + 0.42 + (h - 0.62) / 2, R.front + 0.17); o.renderOrder = 4; } }
    // A stand beside every car: what it is called, what it is, what it costs.
    const cars = FLEET.filter((q) => q.from === 'motors'), foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), steel, cars.length), base = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 24), steel, cars.length), pane = new THREE.InstancedMesh(new THREE.BoxGeometry(0.64, 0.4, 0.015), glass, cars.length), q0 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(); pane.renderOrder = 4;
    cars.forEach((q, i) => { const e = CARS[q.kind]?.ends ?? [-2.2, 2.1], s = Math.sin(q.yaw), k = Math.cos(q.yaw), out = e[1] + 0.2, off = 1.2, x = q.x + s * out + k * off, z = q.z + k * out - s * off; q0.setFromAxisAngle(up, q.yaw); foot.setMatrixAt(i, m.compose(at.set(x, y + 0.5, z), q0, one)); base.setMatrixAt(i, m.compose(at.set(x, y + 0.015, z), q0, one)); pane.setMatrixAt(i, m.compose(at.set(x, y + 1.18, z), q0, one)); const g = this.#card(q); g.position.set(x + s * 0.012, y + 1.18, z + k * 0.012); g.rotation.y = q.yaw; this.root.add(g); });
    for (const o of [foot, base, pane, strips]) { o.frustumCulled = false; this.root.add(o); }
  }
  #card(q) { const c = document.createElement('canvas'); c.width = 384; c.height = 240; const x = c.getContext('2d'); x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.globalAlpha = 0.86; x.fillRect(0, 0, 384, 240); x.globalAlpha = 1; const line = (t, y, size, hex) => { x.fillStyle = hex; do { x.font = `700 ${size}px Inter`; size -= 1; } while (x.measureText(t).width > 360); x.fillText(t, 192, y); }; line(q.name.toUpperCase(), 66, 58, '#111214'); line(whatOf(q.kind, q.id), 108, 27, '#5a5e64'); const words = natureOf(q.kind, q.id).split(' '), half = Math.ceil(words.length / 2); line(words.slice(0, half).join(' '), 143, 20, '#5a5e64'); line(words.slice(half).join(' '), 168, 20, '#5a5e64'); line(`Rs ${q.price.toLocaleString('en-IN')}`, 216, 38, '#b01c1c'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const o = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.375), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: 0xdcdcdc })); o.renderOrder = 5; return o; }
  update(p) { const d = Math.hypot(Math.max(R.x0 - p.x, 0, p.x - R.x1), Math.max(R.z0 - p.z, 0, p.z - R.z1)); if (d < 60 && !this.made && document.fonts.check('700 40px Inter')) this.#make(); this.root.visible = d < 60 && p.y < 9; }
}
