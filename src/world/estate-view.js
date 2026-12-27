// What moves at the haveli: the two leaves of the gate, the lock on them, the water in the fountain, and a note on a nail.
import * as THREE from 'three';
import { damp } from '../core/math.js';
import { Batch } from './batch.js';
import { lettering, place } from '../vehicles/models.js';
import { ESTATE, SHED, HAVELI, inShed } from './estate-plan.js';

const { gate: G, fountain: P, F } = HAVELI, W = G.half - 0.06, SPRING = G.high * 0.62;
/** Height of the arch over a point u metres from the middle. */
const arch = (u) => { const c = Math.min(1, Math.abs(u) / G.half) ** 1.25, a = Math.acos(c), t = a / (Math.PI / 2); return SPRING + (G.high - SPRING) * (0.86 * Math.sin(a) + 0.14 * t * t) - 0.05; };
export class EstateView {
  constructor(scene, mats, col) {
    this.mats = mats; this.col = col; this.root = new THREE.Group(); scene.add(this.root); this.open = 0; this.stage = -1; this.shut = null; this.leaves = [];
    const n = 220, g = new THREE.BufferGeometry(), seed = new Float32Array(n * 3); for (let i = 0; i < n; i++) seed.set([Math.random(), Math.random(), i % 5 ? 1 : 0], i * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 3)); this.time = { value: 0 }; this.glow = { value: new THREE.Color() };
    this.jets = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: this.time, tint: this.glow }, vertexShader: `attribute vec3 seed; uniform float time; varying float vA; void main(){ float t = fract(seed.x + time * 0.62), a = floor(seed.y * 12.0) / 12.0 * 6.2832 + fract(seed.y * 97.0) * 0.12; vec3 p; if (seed.z > 0.5) { float r = 0.62 + t * 0.75; p = vec3(cos(a) * r, 1.14 + t * 0.3 - t * t * 1.0, sin(a) * r); } else { float r = 0.04 + t * 0.22; p = vec3(cos(a) * r, 1.62 + t * 1.5 - t * t * 1.9, sin(a) * r); } vA = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.85, t); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(26.0 / -m.z, 1.5, 9.0); }`, fragmentShader: 'uniform vec3 tint; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(tint, vA * 0.62 * smoothstep(0.5, 0.12, r)); }' })); this.jets.position.set(P.x, F, P.z); this.jets.frustumCulled = false; this.jets.visible = false; this.root.add(this.jets);
    { const b = new Batch(); b.box('cloth', -0.004, -0.17, -0.13, 0.004, 0.17, 0.13, 0xf0e4c4, { skip: '' }); b.rod('metal', [0, 0.14, 0], [0.05, 0.14, 0], 0.01, 0x8a8f92, 6); for (let i = 0; i < 4; i++) b.box('dark', 0.004, 0.06 - i * 0.05, -0.09, 0.006, 0.07 - i * 0.05, 0.09 - (i % 2) * 0.04, 0x2a1c16, { skip: '' }); this.note = this.#put(b); this.note.position.set(HAVELI.x1 + 0.17, 1.55, HAVELI.note.z); this.root.add(this.note); }
  }
  #put(batch) { const g = new THREE.Group(); for (const [m, geo] of batch.geometries()) { const o = new THREE.Mesh(geo, this.mats[m]); o.castShadow = o.receiveShadow = m !== 'glow'; g.add(o); } return g; }
  /** Teak, iron studs, and a border of brass once somebody polishes it. */
  #make(fresh) {
    for (const l of this.leaves) { this.root.remove(l); l.traverse((o) => o.geometry?.dispose()); }
    this.leaves = [-1, 1].map((s) => { const b = new Batch(), wood = fresh ? 0x1f6f66 : 0x6a5b48, iron = fresh ? 0xc99b46 : 0x4a423a, N = 12, z = (u) => -s * u, T = 0.12; for (let i = 0; i < N; i++) { const u0 = (i / N) * W, u1 = ((i + 1) / N) * W, h0 = arch(G.half - u0), h1 = arch(G.half - u1), zz = [z(u0), z(u1)], f = (x, n) => { const q = [[x, 0, zz[0]], [x, 0, zz[1]], [x, h1, zz[1]], [x, h0, zz[0]]]; b.poly('wood', (s > 0) === (n > 0) ? q : q.reverse(), [n, 0, 0], wood, [0.7, 0.7, 1, 1]); }; f(T / 2, 1); f(-T / 2, -1); const t = [[-T / 2, h0, zz[0]], [T / 2, h0, zz[0]], [T / 2, h1, zz[1]], [-T / 2, h1, zz[1]]]; b.poly('wood', s > 0 ? t : t.reverse(), [0, 1, 0], wood); } b.box('wood', -T / 2, 0, Math.min(z(W), z(W - 0.02)), T / 2, arch(0) - 0.1, Math.max(z(W), z(W - 0.02)), wood, { skip: '' });
      for (const y of [0.25, 1.35, 2.35]) { b.box('metal', -T / 2 - 0.02, y, Math.min(z(0.05), z(W)), T / 2 + 0.02, y + 0.1, Math.max(z(0.05), z(W)), iron, { skip: '' }); } for (let y = 0.7; y < 2.4; y += 0.5) for (let u = 0.35; u < W; u += 0.42) for (const x of [-1, 1]) b.rod('metal', [x * T / 2, y, z(u)], [x * (T / 2 + 0.05), y, z(u)], 0.045, iron, 7); b.rod('metal', [T / 2, 1.2, z(W - 0.2)], [T / 2 + 0.1, 1.2, z(W - 0.2)], 0.03, iron, 6); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, c = ((i + 1) / 12) * 6.283; b.rod('metal', [T / 2 + 0.09, 1.08 + Math.cos(a) * 0.12, z(W - 0.2) + Math.sin(a) * 0.12], [T / 2 + 0.09, 1.08 + Math.cos(c) * 0.12, z(W - 0.2) + Math.sin(c) * 0.12], 0.016, iron, 5); }
      const g = this.#put(b); g.position.set(G.x, F + 0.01, G.z + s * W); g.userData.s = s; this.root.add(g); return g; });
    if (!this.chain) { const b = new Batch(); for (let i = 0; i < 9; i++) { const y = 1.12 - Math.sin((i / 8) * Math.PI) * 0.18, c = (i / 8 - 0.5) * 0.44; b.rod('metal', [0, y, c - 0.03], [0, y + (i % 2 ? 0.02 : -0.02), c + 0.03], 0.018, 0x6a6258, 6); } b.box('metal', -0.03, 0.72, -0.08, 0.05, 0.92, 0.08, 0x8a7a4a, { skip: '' }); b.box('cloth', 0.05, 0.98, -0.5, 0.055, 1.6, 0.5, 0xe8dcc0, { skip: '' }); this.chain = this.#put(b); this.chain.position.set(G.x + 0.14, F, G.z); this.chain.add(place(lettering('SEIZED', 0.86, 0.3, '#8c1f14'), 0.06, 1.38, 0, Math.PI / 2), place(lettering('FOR DEBT', 0.8, 0.17, '#8c1f14'), 0.06, 1.14, 0, Math.PI / 2)); this.root.add(this.chain); }
  }
  /** quick: no swinging, it has been like this for a while. */
  update(dt, era, p, sky, threat, quick) {
    const s = era ? ESTATE.haveli : -1, want = s >= 1 ? 1 : 0, near = Math.hypot(p.x - G.x, p.z - G.z) < 190 && p.y > -5; this.root.visible = near; if (s !== this.stage) { this.stage = s; this.#make(s !== 0 && s !== 1); this.chain.visible = s <= 0; } if (quick) this.open = want; this.open += (want - this.open) * damp(1.6, dt); if (Math.abs(want - this.open) < 0.004) this.open = want;
    const e = this.open * this.open * (3 - 2 * this.open); for (const l of this.leaves) l.rotation.y = -l.userData.s * e * 1.62; const shut = this.open < 0.5; if (shut !== this.shut) { this.shut = shut; this.col.add('haveli gate', shut ? [{ x0: G.x - 0.12, x1: G.x + 0.12, y0: F - 1, y1: F + G.high + 0.4, z0: G.z - G.half, z1: G.z + G.half, sheer: true }] : [-1, 1].map((k) => ({ x0: G.x - W, x1: G.x + 0.1, y0: F - 1, y1: F + 2.6, z0: G.z + k * W - 0.1, z1: G.z + k * W + 0.1, soft: true, sheer: true }))); }
    this.time.value = (this.time.value + dt) % 3000; this.jets.visible = near && s >= 2; this.glow.value.set(0xdff2f0).multiplyScalar(0.35 + 0.65 * (1 - sky.night)); this.note.visible = !!threat;
  }
}

/** The two rolling shutters of the garage: they go up when he comes, on foot or on wheels, and nothing behind them is drawn while they are down. */
export class Shutters {
  constructor(scene, mats, col) {
    this.col = col; this.up = 0; this.shut = null; this.root = new THREE.Group(); scene.add(this.root); this.doors = SHED.doors.map(([a, b]) => { const q = new Batch(), n = 18, h = SHED.door / n; for (let i = 0; i < n; i++) q.box('metal', -0.05 + (i % 2) * 0.03, -SHED.door + i * h, a, 0.05 + (i % 2) * 0.03, -SHED.door + (i + 1) * h, b, i % 2 ? 0x8f9a9a : 0x7c8888, { skip: '' }); q.box('metal', -0.08, -SHED.door, a, 0.12, -SHED.door + 0.12, b, 0xc99b46, { skip: '' }); const g = new THREE.Group(); for (const [m, geo] of q.geometries()) { const o = new THREE.Mesh(geo, mats[m]); o.castShadow = o.receiveShadow = true; g.add(o); } g.position.set(SHED.x1 - 0.2, SHED.F + SHED.door, 0); this.root.add(g); return g; });
  }
  get open() { return this.up > 0.02; }
  update(dt, era, p, wheels = false) {
    const front = Math.hypot(Math.max(0, SHED.x1 - p.x, p.x - SHED.x1), Math.max(0, SHED.doors[0][0] - p.z, p.z - SHED.doors[1][1])), want = era && ESTATE.haveli >= 1 && p.y > -3 && p.y < 8 && (inShed(p, 0.5) || (p.x > SHED.x1 - 1 && front < (wheels ? 18 : 10))) ? 1 : 0; this.root.visible = Math.hypot(p.x - SHED.x1, p.z + 17) < 190 && p.y > -5; const was = this.up; this.up = want ? Math.min(1, this.up + dt * 0.9) : Math.max(0, this.up - dt * 0.7); const e = this.up * this.up * (3 - 2 * this.up); for (const g of this.doors) g.scale.y = 1 - 0.95 * e;
    const shut = this.up < 0.75; if (shut !== this.shut) { this.shut = shut; if (shut) this.col.add('hall doors', SHED.doors.map(([a, b]) => ({ x0: SHED.x1 - 0.3, x1: SHED.x1 - 0.05, y0: -1, y1: SHED.F + SHED.door, z0: a, z1: b, sheer: true }))); else this.col.remove('hall doors'); } return want && was === 0;
  }
}
