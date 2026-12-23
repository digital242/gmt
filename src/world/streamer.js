// Keeps the city around the player in memory. There is one world and one coordinate space: chunks are built a few
// milliseconds at a time, well beyond the haze, and dropped behind you. Nothing ever waits for them.
import * as THREE from 'three';
import { buildChunk } from './build.js';
import { CHUNK, chunkKey, chunkOf } from './layout.js';

const LOAD = 185, DROP = 225, DETAIL = 95, SHADOW = 75, NEAR = 62;

export class Streamer {
  constructor(scene, collision, materials) {
    this.scene = scene; this.col = collision; this.mat = materials; this.era = 0; this.chunks = new Map(); this.job = null; this.signs = new Map();
    this.stats = { built: 0, dropped: 0, waits: 0, worst: 0 }; this.scale = 1;
  }
  dist(c, x, z) { return Math.hypot(Math.max(c.x0 - x, 0, x - c.x0 - CHUNK), Math.max(c.z0 - z, 0, z - c.z0 - CHUNK)); }

  /** Everything the player could touch in the next few seconds, built now. Used once at start, before the first frame. */
  prime(x, z, reach = 30) { this.#wanted(x, z).filter((w) => w.d < reach).forEach((w) => { const g = buildChunk(w.i, w.j, this.era); let r; do r = g.next(); while (!r.done); this.#install(w, r.value); }); this.#visibility(x, z); }

  #wanted(x, z) {
    const out = [], R = Math.ceil(LOAD / CHUNK) + 1, ci = chunkOf(x), cj = chunkOf(z);
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) {
      const d = this.dist({ x0: i * CHUNK, z0: j * CHUNK }, x, z), have = this.chunks.get(chunkKey(i, j));
      if (d < LOAD * Math.max(0.62, this.scale) && (!have || have.era !== this.era)) out.push({ i, j, d: have ? d : d - 1 });
    }
    return out.sort((a, b) => a.d - b.d);
  }

  update(x, z, budget = 3) {
    const t0 = performance.now(); let guard = 0;
    while (performance.now() - t0 < budget && guard++ < 400) {
      if (!this.job || this.job.era !== this.era) { const w = this.#wanted(x, z)[0]; if (!w) { this.job = null; break; } this.job = { ...w, era: this.era, gen: buildChunk(w.i, w.j, this.era) }; }
      const r = this.job.gen.next(); if (r.done) { this.#install(this.job, r.value); this.job = null; }
    }
    this.stats.worst = Math.max(this.stats.worst * 0.99, performance.now() - t0);
    this.#visibility(x, z);
  }

  #visibility(x, z) {
    for (const [k, c] of this.chunks) {
      const d = this.dist(c, x, z);
      if (d > DROP) { this.#dispose(c); this.chunks.delete(k); this.col.remove(k); this.stats.dropped++; continue; }
      c.detail.visible = d < DETAIL * this.scale;
      const s = d < SHADOW; if (c.shadow !== s) { c.shadow = s; c.group.traverse((o) => { if (o.isMesh && !o.userData.flat) o.castShadow = s; }); }
    }
  }

  #install(job, data) {
    const k = chunkKey(job.i, job.j), old = this.chunks.get(k), group = new THREE.Group(), detail = new THREE.Group(); group.name = `chunk ${k}`;
    const t = data.terrain, g = new THREE.BufferGeometry();
    for (const [n, a, s] of [['position', t.pos, 3], ['normal', t.nor, 3], ['uv', t.uv, 2], ['color', t.col, 3], ['pave', t.pave, 1]]) g.setAttribute(n, new THREE.BufferAttribute(a, s));
    g.setIndex(t.idx); g.computeBoundingSphere(); const ground = new THREE.Mesh(g, this.mat.ground); ground.receiveShadow = true; ground.userData.flat = true; group.add(ground);
    for (const [batch, to] of [[data.shell, group], [data.detail, detail]]) for (const [m, geo] of batch.geometries()) { const mesh = new THREE.Mesh(geo, this.mat[m]); mesh.receiveShadow = m !== 'glow'; mesh.userData.flat = m === 'glow'; to.add(mesh); }
    for (const s of data.signs) detail.add(this.#sign(s));
    group.add(detail); group.traverse((o) => { o.matrixAutoUpdate = false; });
    this.scene.add(group);
    if (old) this.#dispose(old);
    this.col.add(k, data.boxes);
    this.chunks.set(k, { group, detail, era: this.era, x0: job.i * CHUNK, z0: job.j * CHUNK }); this.stats.built++;
  }

  #sign({ text, at, n, w, h, bg, fg }) {
    const key = text + bg; let m = this.signs.get(key);
    if (!m) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = fg; x.lineWidth = 7; x.strokeRect(15, 15, c.width - 30, c.height - 30);
      let size = c.height * 0.6; do { x.font = `700 ${size}px Inter`; size -= 3; } while (x.measureText(text).width > c.width - 110);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height * 0.53);
      for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(70,45,20,${(i % 7) * 0.012})`; x.fillRect((i * 733) % c.width, (i * 391) % c.height, 3 + i % 26, 2 + i % 6); }
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; this.signs.set(key, (m = new THREE.MeshStandardMaterial({ map, roughness: 0.75 })));
    }
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), m); mesh.position.set(...at); mesh.rotation.y = Math.atan2(n[0], n[1]); mesh.receiveShadow = true; mesh.updateMatrix(); return mesh;
  }

  #dispose(c) { this.scene.remove(c.group); c.group.traverse((o) => o.geometry?.dispose()); }

  setEra(e) { this.era = e; }
  /** True when every chunk within `r` metres exists in the current era. */
  ready(x, z, r = NEAR) { return !this.#wanted(x, z).some((w) => w.d < r - 1); }
}
