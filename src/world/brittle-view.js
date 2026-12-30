// What has been broken off, as it is seen: cut out of the block it was drawn with, exactly as it looked, and laid where the stick falls.
import * as THREE from 'three';
import { SNAPS, STUFF, Stick } from './brittle.js';
import { DARK } from './lamplight.js';

const A = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), TOP = new THREE.Vector3(), OUT = /pool|glow/;
/** A piece of a shape, about a point of its own. */
export function piece(g, v0, v1, i0, i1, o) { const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, new THREE.BufferAttribute(a.array.slice(v0 * a.itemSize, v1 * a.itemSize), a.itemSize, a.normalized)); const p = n.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - o.x, p.getY(i) - o.y, p.getZ(i) - o.z); n.setIndex(Array.from(g.index.array.subarray(i0, i1), (i) => i - v0)); n.computeBoundingSphere(); return n; }
/** Not drawn any more where it was. Returns what puts it back. */
export function blot(g, v0, i0, i1) { const x = g.index, was = x.array.slice(i0, i1), up = () => { x.addUpdateRange(i0, i1 - i0); x.needsUpdate = true; }; x.array.fill(v0, i0, i1); up(); return () => { x.array.set(was, i0); up(); }; }
export class Felled {
  constructor(scene, ground) { this.scene = scene; this.ground = ground; this.list = []; this.cues = []; }
  #cut(s) { const r = s.r, g = new THREE.Group(); for (const [b, m, v0, v1, i0, i1] of r.parts ?? []) { const mesh = r.where?.[b].get(m); if (!mesh) continue; if (!OUT.test(m)) { const o = new THREE.Mesh(piece(mesh.geometry, v0, v1, i0, i1, s), r.mats[m === 'beam' ? 'metal' : m]); o.castShadow = o.receiveShadow = true; g.add(o); } blot(mesh.geometry, v0, i0, i1); } for (const p of r.plates ?? []) { p.removeFromParent(); p.position.x -= s.x; p.position.y -= s.y; p.position.z -= s.z; p.matrixAutoUpdate = true; p.castShadow = true; g.add(p); } return g; }
  /** One step. on: whether any of it can be seen. */
  update(dt, p) {
    for (const s of SNAPS.splice(0)) {
      const g = s.r.take ? s.r.take(s) : this.#cut(s); if (!g) continue; g.traverse((o) => { o.matrixAutoUpdate = true; }); this.scene.add(g); const q = { s, g, stick: new Stick(s), dark: null }; if (s.r.kind === 'lamp') { const a = s.r.arm ?? [0, 0]; DARK.add((q.dark = { x: s.x + a[0] * 2.1, z: s.z + a[1] * 2.1 })); } s.r.clear = () => this.#drop(q); this.list.push(q); this.cues.push(['snap', s, STUFF[s.r.kind]]); if (this.list.length > 60) this.#drop(this.list[0]); this.#lay(q);
    }
    for (const q of [...this.list]) { if (q.s.r.take && Math.hypot(q.s.x - p.x, q.s.z - p.z) > 240) { this.#drop(q); continue; } if (q.stick.still) continue; q.stick.update(Math.min(dt, 0.05), this.ground); this.#lay(q); if (q.stick.touch > 1.6 && q.stick.knocks < 5) { q.stick.knocks++; const k = q.stick; this.cues.push(['land', { x: q.s.x + k.dx * k.x, y: q.s.y + 0.2, z: q.s.z + k.dz * k.x }, STUFF[q.s.r.kind], Math.min(1, k.touch / 7)]); } }
  }
  #lay({ s, g, stick: k }) { Q.setFromAxisAngle(A.set(k.dz, 0, -k.dx), k.a); R.setFromAxisAngle(UP, k.roll); g.quaternion.copy(Q).multiply(R); TOP.set(0, k.h / 2, 0).applyQuaternion(g.quaternion); g.position.set(s.x + k.dx * k.x - TOP.x, s.y + k.y - TOP.y, s.z + k.dz * k.x - TOP.z); }
  #drop(q) { const i = this.list.indexOf(q); if (i < 0) return; this.list.splice(i, 1); this.scene.remove(q.g); if (q.dark) DARK.delete(q.dark); if (!q.s.r.shared) q.g.traverse((o) => { if (o.isMesh && !q.s.r.plates?.includes(o)) o.geometry.dispose(); }); q.s.r.clear = null; q.s.r.back?.(); }
}
