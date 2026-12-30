// Keeps the city around the player in memory. There is one world and one coordinate space: chunks are built a few
// milliseconds at a time, well beyond the haze, and dropped behind you. Nothing ever waits for them.
import * as THREE from 'three';
import { leafShade } from './foliage.js';
import { C, DOOR, RIM } from './below-plan.js';
import { BELOW, buildBelow, buildShaft } from './below-build.js';
import { buildChunk } from './build.js';
import { DEEPS, buildDeep } from './deep-build.js';
import { VOIDS, isDeep, voidAt } from './deep-plan.js';
import { lamplit } from './lamplight.js';
import { shape } from './plants.js';
import { paintAd } from './billboards.js';
import { paintWay } from './road-signs.js';
import { CHUNK, chunkKey, chunkOf, isBelow } from './layout.js';

const LOAD = 185, DROP = 225, DETAIL = 95, SHADOW = 75, NEAR = 62;
/** The city below is made while you are still on the stairs, and let go once you are well away from the well. */
const UNDER = [{ key: 'shaft', make: () => buildShaft(), d: 0 }, ...BELOW.map(([i, j]) => ({ key: `b:${i},${j}`, i, j, make: () => buildBelow(i, j), rooms: ['ghat'] })), ...DEEPS.map(([i, j]) => ({ key: `d:${i},${j}`, i, j, make: () => buildDeep(i, j), rooms: VOIDS.filter((v) => v.x1 > i * CHUNK - 1.6 && v.x0 < (i + 1) * CHUNK + 1.6 && v.z1 > j * CHUNK - 1.6 && v.z0 < (j + 1) * CHUNK + 1.6).map((v) => v.id) }))];
/** From where you are, which of the caves can be looked into. */
const SEE = { ghat: ['ghat', 'throat a'], 'throat a': ['ghat', 'throat a', 'throat b'], 'throat b': ['throat a', 'throat b', 'throat c'], 'throat c': ['throat b', 'throat c', 'bazaar'], bazaar: ['throat c', 'bazaar', 'east cut', 'docks', 'west cut', 'jhoola', 'north a'], 'east cut': ['bazaar', 'east cut', 'docks'], docks: ['docks', 'east cut', 'bazaar'], 'west cut': ['bazaar', 'west cut', 'jhoola'], jhoola: ['jhoola', 'west cut', 'bazaar'], 'north a': ['bazaar', 'north a', 'north b'], 'north b': ['north a', 'north b', 'north c'], 'north c': ['north b', 'north c', 'palace'], palace: ['north c', 'palace'] }, PEEP = { jhoola: { bazaar: 72 }, bazaar: { jhoola: 74 } }, FARTHEST = 150, LET = 200;

export class Streamer {
  constructor(scene, collision, materials) {
    this.scene = scene; this.col = collision; this.mat = materials; this.era = 0; this.chunks = new Map(); this.job = null; this.signs = new Map(); this.lit = []; this.under = new Map(); this.renew = new Set(); this.open = false; this.deep = 'above';
    this.near = 1; /* less when he is high above it all */ this.stats = { built: 0, dropped: 0, waits: 0, worst: 0 }; this.scale = 1;
  }
  dist(c, x, z) { return Math.hypot(Math.max(c.x0 - x, 0, x - c.x0 - CHUNK), Math.max(c.z0 - z, 0, z - c.z0 - CHUNK)); }

  /** Everything the player could touch in the next few seconds, built now. Used once at start, before the first frame. */
  prime(x, z, reach = 30) { this.#wanted(x, z).filter((w) => w.d < reach).forEach((w) => { const g = buildChunk(w.i, w.j, this.era); let r; do r = g.next(); while (!r.done); for (const _ of this.#install(w, r.value)); }); this.#visibility(x, z); }

  #wanted(x, z) {
    const out = [], R = Math.ceil(LOAD / CHUNK) + 1, ci = chunkOf(x), cj = chunkOf(z);
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) {
      const d = this.dist({ x0: i * CHUNK, z0: j * CHUNK }, x, z), have = this.chunks.get(chunkKey(i, j));
      if (d < LOAD * Math.max(0.62, this.scale) * this.near && (!have || have.era !== this.era || have.stale)) out.push({ i, j, d: have ? d : d - 1 });
    }
    return out.sort((a, b) => a.d - b.d);
  }

  /** What is missing below. y and door decide how much of it is needed at all. */
  #lower(x, y, z) {
    if (!this.era) return []; const well = Math.hypot(x - DOOR.x, z - DOOR.z), low = y < -5; if (!low && well > 70) return [];
    return UNDER.filter((u) => (!this.under.has(u.key) || this.renew.has(u.key)) && (low || u.key === 'shaft')).map((u) => ({ ...u, d: u.key === 'shaft' ? (isDeep(x, z) ? 60 : 0) : 1 + this.dist({ x0: u.i * CHUNK, z0: u.j * CHUNK }, x, z) })).filter((u) => u.d < FARTHEST).sort((a, b) => a.d - b.d);
  }
  #next(x, y, z) {
    const top = y < -20 && isDeep(x, z + 20) ? [] : this.#wanted(x, z), low = this.#lower(x, y, z), a = top[0], b = low[0]; if (b && (!a || y < -14 || a.d > 55 || (b.key === 'shaft' && a.d > 25))) return { ...b, low: true, gen: b.make() }; return a && { ...a, gen: buildChunk(a.i, a.j, this.era) };
  }

  update(x, z, budget = 3, y = 0, eye = null) {
    const t0 = performance.now(); let guard = 0, put = budget > 6 ? 999 : 5; /* only so many new shapes a frame: each has to travel to the graphics card */
    while (performance.now() - t0 < budget && guard++ < 400) {
      if (this.job && this.job.era !== this.era && this.job.group) { this.#dispose({ group: this.job.group }); } if (!this.job || this.job.era !== this.era) { const w = this.#next(x, y, z); if (!w) { this.job = null; break; } this.job = { ...w, era: this.era }; }
      const J = this.job; if (J.fit) { if (put-- <= 0) break; if (J.fit.next().done) this.job = null; continue; } const r = J.gen.next(); if (r.done) { if (J.low) { this.#lay(J, r.value); this.job = null; } else J.fit = this.#install(J, r.value); }
    }
    this.stats.worst = Math.max(this.stats.worst * 0.99, performance.now() - t0);
    this.#visibility(x, z); this.#layers(x, y, z, eye ?? { x, y: y + 1.5, z });
  }
  /** Two cities share the map. Only what could be seen from here is drawn: the streets, the way down, the city of lanterns, or two of them at once where they meet. */
  #layers(x, y, z, e) {
    const well = Math.hypot(x - DOOR.x, z - DOOR.z); if (this.under.size && (!this.era || (y > -3 && well > 90))) { for (const [k, c] of this.under) { this.#dispose(c); this.col.remove(k); this.stats.dropped++; } this.under.clear(); }
    for (const [k, c] of this.under) if (k !== 'shaft' && this.dist(c, x, z) > LET) { this.#dispose(c); this.col.remove(k); this.under.delete(k); this.stats.dropped++; }
    const inTower = Math.max(Math.abs(e.x - C.x), Math.abs(e.z - C.z)) < 9.6, down = isBelow(e.x, e.z, e.y) || y < -14, out = e.y < -14 && !inTower, up = !down || (e.y > -21 && y > -22), city = out || (down && (e.y < -46 || y < -48)); this.deep = !down ? 'above' : city ? 'city' : 'shaft';
    if (this.sunlit !== up) { this.sunlit = up; for (const c of this.chunks.values()) c.group.visible = up; } for (const c of this.chunks.values()) if (c.group.visible !== up) c.group.visible = up;
    const room = isDeep(e.x, e.z) ? voidAt(e.x, e.z)?.id ?? this.room : 'ghat', looks = SEE[room] ?? SEE.bazaar; this.room = room; for (const [k, c] of this.under) { if (k === 'shaft') { c.group.visible = (down || (this.open && well < 80)) && !isDeep(e.x, e.z); continue; } c.group.visible = city && c.rooms.some((r) => looks.includes(r) && (!PEEP[room]?.[r] || this.dist(c, e.x, e.z) < PEEP[room][r])); if (city) c.detail.visible = this.dist(c, e.x, e.z) < DETAIL * Math.max(0.6, this.scale) * 0.75; }
  }
  /** Is everything within r metres below in place? */
  readyBelow(x, z, r = NEAR) { return UNDER.every((u) => this.under.has(u.key) || (u.key !== 'shaft' && this.dist({ x0: u.i * CHUNK, z0: u.j * CHUNK }, x, z) > r)); }

  #visibility(x, z) {
    for (const [k, c] of this.chunks) {
      const d = this.dist(c, x, z);
      if (d > DROP) { this.#dispose(c); this.chunks.delete(k); this.col.remove(k); this.stats.dropped++; continue; }
      c.detail.visible = d < DETAIL * this.scale; if (c.low) { const near = d < 58 * this.scale; c.low.near.visible = near; c.low.far.visible = !near; }
      const s = d < SHADOW; if (c.shadow !== s) { c.shadow = s; c.group.traverse((o) => { if (o.isMesh && !o.userData.flat) o.castShadow = s; }); }
    }
  }

  /** A piece of the city below goes in. It has no ground of its own: the terraces are the ground. */
  #lay(job, data) {
    const group = new THREE.Group(), detail = new THREE.Group(); group.name = `below ${job.key}`; group.userData.still = true; group.visible = false;
    for (const [batch, to] of [[data.shell, group], [data.detail, detail]]) for (const [m, geo] of batch.geometries()) { const mesh = new THREE.Mesh(geo, this.mat[m]); if (m === 'lake') mesh.renderOrder = 2; to.add(mesh); }
    if (data.halos.length) { const g = new THREE.BufferGeometry(), c = new THREE.Color(), p = [], t = [], s = []; for (const [x, y, z, hex, size, k] of data.halos) { c.setHex(hex); p.push(x, y, z); t.push(c.r, c.g, c.b, k); s.push(size); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(t, 4)); g.setAttribute('size', new THREE.Float32BufferAttribute(s, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 4; const o = new THREE.Points(g, this.mat.halo); o.renderOrder = 4; group.add(o); }
    for (const s of data.signs) detail.add(this.#sign(s)); group.add(detail); group.traverse((o) => { o.matrixAutoUpdate = false; }); this.scene.add(group); this.col.add(job.key, data.boxes);
    const old = this.under.get(job.key); if (old) this.#dispose(old); this.renew.delete(job.key); this.under.set(job.key, { rooms: job.rooms ?? [], group, detail, x0: (job.i ?? 0) * CHUNK, z0: (job.j ?? 0) * CHUNK }); this.stats.built++;
  }

  *#install(job, data) {
    const k = chunkKey(job.i, job.j), old = this.chunks.get(k), group = new THREE.Group(), detail = new THREE.Group(); group.name = `chunk ${k}`;
    const t = data.terrain, g = new THREE.BufferGeometry(); if (t) {
    for (const [n, a, s] of [['position', t.pos, 3], ['normal', t.nor, 3], ['uv', t.uv, 2], ['color', t.col, 3], ['pave', t.pave, 1]]) g.setAttribute(n, new THREE.BufferAttribute(a, s));
    g.setIndex(t.idx); g.computeBoundingSphere(); const ground = new THREE.Mesh(g, this.mat.ground); ground.receiveShadow = true; ground.userData.flat = true; group.add(ground); } group.matrixAutoUpdate = detail.matrixAutoUpdate = false; group.add(detail); group.userData.still = true; group.visible = !old && this.sunlit !== false; /* the old one stays until the new one is whole */ this.scene.add(group); job.group = group; yield;
    const where = { shell: new Map(), detail: new Map() }; for (const r of data.brittle ?? []) { r.where = where; r.mats = this.mat; }
    for (const [batch, to] of [[data.shell, group], [data.detail, detail]]) for (const [m, geo] of batch.geometries()) { const mesh = new THREE.Mesh(geo, this.mat[m]); where[to === group ? 'shell' : 'detail'].set(m, mesh); const thin = m === 'glow' || m === 'pool'; mesh.receiveShadow = !thin; mesh.userData.flat = thin || m === 'cover' || m === 'tar' || m === 'paintwork'; if (thin) mesh.renderOrder = 3; mesh.matrixAutoUpdate = false; to.add(mesh); yield; }
    for (const s of data.signs) { const o = this.#sign(s); (s.far ? group : detail).add(o); if (s.brittle) (s.brittle.plates ??= []).push(o); yield; }
    const low = data.plants?.length ? this.#plant(data.plants, group, detail) : null;
    group.traverse((o) => { o.matrixAutoUpdate = false; }); group.visible = this.sunlit !== false; group.updateMatrixWorld(true);
    if (old) this.#dispose(old);
    this.col.add(k, data.boxes);
    this.chunks.set(k, { brittle: data.brittle ?? [], posts: data.posts ?? null, group, detail, low, era: this.era, x0: job.i * CHUNK, z0: job.j * CHUNK }); this.stats.built++;
  }

  /** What grows here: one drawing for all of a kind, however many there are. Near you they have leaves; further off they have a shape. */
  #plant(list, group, detail) {
    const kinds = new Map(), near = new THREE.Group(), far = new THREE.Group(), e = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(); for (const t of list) { if (!kinds.has(t[0])) kinds.set(t[0], []); kinds.get(t[0]).push(t); }
    for (const [kind, L] of kinds) for (const [other, to] of [[false, shape(kind, true) ? near : detail], [true, far]]) { const parts = shape(kind, other); if (!parts) continue; for (const [mat, geo] of parts) { const o = new THREE.InstancedMesh(geo, this.mat[mat], L.length); L.forEach(([, x, y, z, k, a], i) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, a, 0)), s.set(k, k * (0.92 + ((i * 7) % 5) * 0.05), k)); o.setMatrixAt(i, m); }); o.computeBoundingSphere(); o.receiveShadow = true; o.userData.shared = true; if (mat === 'leaf' && !other) o.customDepthMaterial = leafShade(); if (to === detail) o.userData.flat = true; to.add(o); } }
    far.visible = false; group.add(near, far); return { near, far };
  }

  #sign({ text, at, n, w, h, bg, fg, neon, lit, ad, rows, hue }) {
    const key = rows ? `way ${JSON.stringify(rows)}${w}` : ad ? `ad ${ad}` : `${text}${bg}${fg}${(w / h).toFixed(1)}${lit ? 'lit' : ''}`; let m = this.signs.get(key);
    if (!m) {
      const c = document.createElement('canvas'); const W = ad ? 1024 : 512, z = W / 1024; c.width = W; c.height = ad ? (ad.startsWith('logo') ? 256 : 512) : Math.round(W * h / w); const x = c.getContext('2d'); if (rows) paintWay(x, c.width, c.height, rows, hue); else if (ad) paintAd(x, 1024, c.height, ad, this.covers, this.screens); else { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = fg; x.lineWidth = 7 * z; x.strokeRect(15 * z, 15 * z, c.width - 30 * z, c.height - 30 * z);
      let size = c.height * 0.6; do { x.font = `700 ${size}px Inter`; size -= 3; } while (x.measureText(text).width > c.width - 110 * z);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height * 0.53);
      if (neon) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.shadowColor = neon; x.strokeStyle = neon; x.lineWidth = 5 * z; for (const b of [46 * z, 18 * z]) { x.shadowBlur = b; x.strokeRect(26 * z, 26 * z, c.width - 52 * z, c.height - 52 * z); x.fillStyle = neon; x.fillText(text, c.width / 2, c.height * 0.53); } x.shadowBlur = 6; x.fillStyle = '#fff4e4'; x.globalAlpha = 0.72; x.fillText(text, c.width / 2, c.height * 0.53); x.globalAlpha = 1; }
      else for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(70,45,20,${(i % 7) * 0.012})`; x.fillRect((i * 733) % c.width, (i * 391) % c.height, 3 + i % 26, 2 + i % 6); } }
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; this.signs.set(key, (m = neon ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.5, 1.5, 1.5) }) : lamplit(new THREE.MeshStandardMaterial({ map, roughness: 0.75, ...(lit && { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 }) })))); if (lit) this.lit.push(m);
    }
    this.blank ??= new THREE.MeshStandardMaterial({ color: 0x6a6e72, roughness: 0.6, metalness: 0.3 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), rows && !hue ? [this.blank, this.blank, this.blank, this.blank, m, this.blank] : m); mesh.position.set(...at); mesh.rotation.y = Math.atan2(n[0], n[1]); mesh.receiveShadow = true; mesh.updateMatrix(); mesh.matrixWorld.copy(mesh.matrix); return mesh;
  }

  #dispose(c) { for (const r of c.brittle ?? []) if (r.gone) r.clear?.(); this.scene.remove(c.group); c.group.traverse((o) => { if (o.userData.shared) o.dispose(); else o.geometry?.dispose(); }); }

  /** The boards of the city light up with the lamps. */
  dusk(night) { if (this.night === night) return; this.night = night; for (const m of this.lit) m.emissiveIntensity = night * 0.85; }
  setEra(e) { this.era = e; }
  /** Something has been built or mended here: make this piece of the city again, in place. The old one stays until the new one is ready. */
  redo(x, z) { const c = this.chunks.get(chunkKey(chunkOf(x), chunkOf(z))); if (c) c.stale = true; if (this.job && !this.job.low && this.job.i === chunkOf(x) && this.job.j === chunkOf(z)) { if (this.job.group) this.#dispose({ group: this.job.group }); this.job = null; } }
  /** The same for what lies under the ground: every square that touches this rectangle. */
  redoBelow(r) { for (const u of UNDER) if (u.make && u.key !== 'shaft' && u.i * CHUNK < r.x1 && (u.i + 1) * CHUNK > r.x0 && u.j * CHUNK < r.z1 && (u.j + 1) * CHUNK > r.z0 && this.under.has(u.key)) this.renew.add(u.key); if (this.job?.low) this.job = null; }
  /** Is the piece here the way it should be by now? */
  fresh(x, z) { const c = this.chunks.get(chunkKey(chunkOf(x), chunkOf(z))); return !!c && c.era === this.era && !c.stale; }
  /** True when every chunk within `r` metres exists in the current era. */
  ready(x, z, r = NEAR) { return !this.#wanted(x, z).some((w) => w.d < r - 1); }
}
