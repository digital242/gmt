// Small tools for building shapes: one big list of corners with a colour each, so that a whole street is a single thing to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const col = new THREE.Color();
export class Shape {
  constructor(uv = false) { this.p = []; this.n = []; this.c = []; this.u = uv ? [] : null; this.i = []; }
  tint(hex, k = 1) { col.set(hex); return [col.r * k, col.g * k, col.b * k]; }
  quad(a, b, c, d, n, t, uv) { const q = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) { this.n.push(...n); this.c.push(...t); } if (this.u) this.u.push(...(uv ?? [0, 0, 1, 0, 1, 1, 0, 1])); this.i.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  tri(a, b, c, n, t) { const q = this.p.length / 3; this.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { this.n.push(...n); this.c.push(...t); } if (this.u) this.u.push(0, 0, 0, 0, 0, 0); this.i.push(q, q + 1, q + 2); }
  /** A box that stands at (x, y, z), turned by yaw: w along its own x, h up, d along its own z. uv(w, h): how the picture repeats on a wall. */
  box(x, y, z, yaw, w, h, d, hex, { k = 1, uv = null, top = null, floor = false } = {}) {
    const s = Math.sin(yaw), c = Math.cos(yaw), t = Array.isArray(hex) ? hex : this.tint(hex, k), P = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], W = w / 2, D = d / 2, N = (a, e) => [a * c + e * s, 0, -a * s + e * c];
    for (const [a0, e0, a1, e1, na, ne, l] of [[-W, D, W, D, 0, 1, w], [W, D, W, -D, 1, 0, d], [W, -D, -W, -D, 0, -1, w], [-W, -D, -W, D, -1, 0, d]]) this.quad(P(a0, 0, e0), P(a1, 0, e1), P(a1, h, e1), P(a0, h, e0), N(na, ne), t, uv ? uv(l, h) : undefined);
    const T = top ? this.tint(top) : t; this.quad(P(-W, h, D), P(W, h, D), P(W, h, -D), P(-W, h, -D), [0, 1, 0], T, uv ? [0, 0, 0, 0, 0, 0, 0, 0] : undefined); if (floor) this.quad(P(-W, 0, -D), P(W, 0, -D), P(W, 0, D), P(-W, 0, D), [0, -1, 0], t, uv ? [0, 0, 0, 0, 0, 0, 0, 0] : undefined);
  }
  get empty() { return !this.i.length; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; }
}
/** Things with rounded edges: a side view, pushed out to a width. Everything ends up in one geometry with colours. */
export class Model {
  constructor() { this.parts = []; }
  add(g, hex, m = null) { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, c = new Float32Array(n * 3); col.set(hex); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); if (m) g.applyMatrix4(m); this.parts.push(g); return this; }
  /** pts: [z forward, y up] round the side view. w: how wide. x: where its middle is. */
  side(pts, w, hex, { x = 0, bevel = 0.05 } = {}) { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), b = Math.min(bevel, w / 2.2), g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); return this.add(g, hex); }
  box(x, y, z, w, h, d, hex, r = 0) { const g = new THREE.BoxGeometry(w, h, d); if (r) g.rotateX(r); g.translate(x, y, z); return this.add(g, hex); }
  tube(x, y, z, r, l, hex, axis = 'x', n = 18, r2 = r) { const g = new THREE.CylinderGeometry(r, r2, l, n); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return this.add(g, hex); }
  wheel(x, y, z, r, w) { this.tube(x, y, z, r, w, 0x17181a, 'x', 20); this.tube(x, y, z, r * 0.56, w + 0.03, 0xb9bdc2, 'x', 14); return this.tube(x, y, z, r * 0.2, w + 0.07, 0x55595e, 'x', 8); }
  geometry() { return mergeGeometries(this.parts); }
}
/** A flat picture made with a canvas. */
export function picture(w, h, draw, { repeat = false } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
