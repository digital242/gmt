// What moves inside the palace, and how it looks: the water and the stair, the wheel that parts them, and the pages.
import * as THREE from 'three';
import { Batch } from './batch.js';
import { DEEP } from './deep-state.js';
import { lamplit } from './lamplight.js';
import { F, POOL, RISER, SLUICE, STEP } from './palace-plan.js';

const BRASS = 0xc99b46, IRON = 0x2a2523, SHEETS = 340, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
export class PalaceView {
  constructor(scene, mats, inner) {
    this.inner = inner; this.time = 0; this.fall = 0; this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root); const put = (b, to = this.root) => { const g = new THREE.Group(); for (const [n, geo] of b.geometries()) { const o = new THREE.Mesh(geo, mats[n]); if (n === 'lake') o.renderOrder = 2; g.add(o); } to.add(g); return g; };
    { const b = new Batch(), p = b.part('lake'), nx = 8, nz = 5; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { p.pos.push(POOL.x0 + ((POOL.x1 - POOL.x0) * i) / nx, 0, POOL.z0 + ((POOL.z1 - POOL.z0) * j) / nz); p.nor.push(0, 1, 0); p.uv.push(i, j); p.col.push(1, 1, 1); if (i < nx && j < nz) { const k = j * (nx + 1) + i; p.idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } this.water = put(b); }
    { const b = new Batch(); b.box('stone', -RISER.half, -8.1, -STEP, RISER.half, 0, 0, 0xc4a074, { skip: 'b' }); b.box('stone', -RISER.half - 0.02, -0.07, -STEP, RISER.half + 0.02, 0.001, 0.03, 0xe0c79c, { skip: 'b' }); b.box('cloth', -1.5, 0.002, -STEP, 1.5, 0.012, 0.035, 0x7a1f1c, { skip: 'b' }); this.steps = b.geometries().map(([n, geo]) => { const o = new THREE.InstancedMesh(geo, mats[n], RISER.n); o.frustumCulled = false; this.root.add(o); return o; }); }
    { const b = new Batch(), h = new Batch(); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832, c = ((i + 1) / 20) * 6.2832; b.rod('metal', [0, Math.sin(a) * 0.5, Math.cos(a) * 0.5], [0, Math.sin(c) * 0.5, Math.cos(c) * 0.5], 0.045, 0x6a7a70, 6); } for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832; b.rod('metal', [0, 0, 0], [0, Math.sin(a) * 0.5, Math.cos(a) * 0.5], 0.03, 0x6a7a70, 5); } b.rod('metal', [0, 0, 0], [0.35, 0, 0], 0.07, IRON, 12); this.wheel = put(b); this.wheel.position.set(SLUICE.x - 0.22, F + 1.25, SLUICE.z); h.rod('metal', [-0.04, 0, 0], [-0.04, 0.62, 0], 0.045, BRASS, 7); h.rod('metal', [-0.04, 0.6, 0], [-0.32, 0.6, 0], 0.05, BRASS, 8); this.handle = put(h, this.wheel); }
    // Paper: a sheet of it, three hundred times.
    const g = new THREE.PlaneGeometry(0.2, 0.28), c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.pages = new THREE.InstancedMesh(g, lamplit(new THREE.MeshStandardMaterial({ color: 0xf2e6c8, roughness: 0.95, side: THREE.DoubleSide })), SHEETS); this.pages.frustumCulled = false; this.pages.visible = false; scene.add(this.pages); this.sheets = Array.from({ length: SHEETS }, () => ({ x: 0, y: -999, z: 0, a: Math.random() * 6.3, b: Math.random() * 6.3, k: 0.6 + Math.random() * 0.8, on: false }));
  }
  /** Let the books out of the window. sec: for how long it goes on. */
  snow(sec) { this.fall = Math.max(this.fall, sec); }
  /** One sheet begins: from the window while the books are going out, and otherwise from somewhere over your head. */
  #start(o, eye, first) { if (this.fall > 90 && eye.z < -395) { o.x = (Math.random() - 0.5) * 7; o.y = -27 + Math.random() * 3; o.z = -458.4 - Math.random() * 0.8; o.vx = (Math.random() - 0.5) * 9; o.vz = 3 + Math.random() * 9; o.vy = 1.5 + Math.random() * 2.5; } else { o.x = eye.x + (Math.random() - 0.5) * 34; o.z = eye.z + (Math.random() - 0.5) * 34; o.y = eye.y + (first ? (Math.random() - 0.3) * 14 : 6 + Math.random() * 7); o.vx = o.vz = o.vy = 0; } o.on = true; o.life = 9 + Math.random() * 8; }
  update(dt, eye, { deep, roof, handle }) {
    const near = deep && eye.z < -340; this.root.visible = near; this.time += dt; if (near) {
      this.water.visible = eye.z < -461 && DEEP.pool > POOL.bed; this.water.position.y = DEEP.pool; const up = this.inner.rise > 0; for (const o of this.steps) { o.visible = up; if (up) { for (let i = 0; i < RISER.n; i++) o.setMatrixAt(i, m.makeTranslation(0, this.inner.step(i), RISER.z - i * STEP)); o.instanceMatrix.needsUpdate = true; } }
      this.wheel.visible = eye.z < -461 && eye.x > 5; this.handle.visible = this.inner.drained || !!handle; const t = this.inner.turn; this.wheel.rotation.x = -t * t * (3 - 2 * t) * 11; }
    this.fall = Math.max(0, this.fall - dt); const want = !deep || !DEEP.free ? 0 : this.fall > 0 ? SHEETS : 34; if (!deep || (want === 0 && !this.pages.visible)) { this.pages.visible = false; if (!deep) for (const o of this.sheets) o.on = false; return; }
    let any = false; this.sheets.forEach((o, i) => { if (!o.on) { if (i < want && Math.random() < dt * (this.fall > 90 ? 0.55 : 1.4)) this.#start(o, eye, true); } else { const sway = Math.sin(this.time * 1.7 * o.k + o.a); o.vx += (sway * 0.9 - o.vx) * Math.min(1, dt * 1.3); o.vz += (Math.cos(this.time * 1.3 * o.k + o.b) * 0.7 - o.vz) * Math.min(1, dt * 1.3); o.vy += (-0.75 * o.k - o.vy) * Math.min(1, dt * 1.8); o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.life -= dt; const far = Math.hypot(o.x - eye.x, o.z - eye.z) > 60 || o.y < eye.y - 34; if (o.life < 0 || far || o.y < -56 || o.y > roof(o.x, o.z) - 0.4) o.on = false; }
      if (o.on) { any = true; const w = this.time * o.k; m.compose(v.set(o.x, o.y, o.z), q.setFromEuler(e.set(-1.2 + Math.sin(w * 2.1 + o.a) * 0.9, w * 1.1 + o.b, Math.cos(w * 1.7 + o.b) * 0.8)), s); } else m.makeScale(0, 0, 0); this.pages.setMatrixAt(i, m); }); this.pages.instanceMatrix.needsUpdate = true; this.pages.visible = any || want > 0;
  }
}
