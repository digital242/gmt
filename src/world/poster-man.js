// A young man with a satchel of posters. He is never far away in the streets: he picks a wall, walks to it, sticks one up, looks
// at it, and goes to find the next. What he has put up stays there.
import * as THREE from 'three';
import { clamp, damp, hash2, wrapAngle } from '../core/math.js';
import { paintPoster } from './billboards.js';
import { doorsNear, footway } from './citizens.js';
import { lamplit } from './lamplight.js';
import { groundHeight } from './layout.js';
import { ROLES, about, known } from './roles.js';

const MOST = 70;
export class PosterMan {
  constructor(scene, col) { this.scene = scene; this.col = col; this.up = []; this.me = null; this.t = 0; this.turn = 0; this.used = new Set(); this.cues = []; }
  clear() { this.me = null; }
  /** A bare piece of wall beside a front door: { x, y, z, nx, nz }, where paper would hold. */
  #wall(d, k) { const s = k % 2 ? 1 : -1, o = 1.7 + (k % 3) * 0.7, x = d.x + d.nz * s * o, z = d.z - d.nx * s * o, y = groundHeight(x + d.nx, z + d.nz) + 1.55, from = { x: x + d.nx * 2.6, z: z + d.nz * 2.6 }, l = this.col.ray(from.x, y, from.z, -d.nx, 0, -d.nz, 3.6, 0); if (l > 3.5 || l < 1.6) return null; const a = this.col.ray(from.x + d.nz * 0.34, y, from.z - d.nx * 0.34, -d.nx, 0, -d.nz, 3.6, 0), b = this.col.ray(from.x - d.nz * 0.34, y, from.z + d.nx * 0.34, -d.nx, 0, -d.nz, 3.6, 0); if (Math.abs(a - l) > 0.12 || Math.abs(b - l) > 0.12) return null; return { x: from.x - d.nx * (l - 0.05), y, z: from.z - d.nz * (l - 0.05), nx: d.nx, nz: d.nz }; }
  #next(at) { const D = doorsNear(at, 55).filter((d) => !this.used.has(d.id)).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)); for (const d of D.slice(0, 12)) { this.used.add(d.id); const w = this.#wall(d, this.used.size); if (w) return { w, to: { x: w.x + w.nx * 0.55, z: w.z + w.nz * 0.55 } }; } return null; }
  /** w: { pos, cam: { x, z, fx, fz }, hour, on, covers } */
  update(dt, w) {
    this.t += dt; this.covers = w.covers; if (!w.on || !about(7, 21, w.hour)) { this.me = null; return; } let q = this.me; if (q && Math.hypot(q.pos.x - w.pos.x, q.pos.z - w.pos.z) > 120) q = this.me = null;
    if (!q) { if ((this.turn -= dt) > 0) return; this.turn = 3; const D = doorsNear(w.pos, 60).filter((d) => { const x = d.x - w.cam.x, z = d.z - w.cam.z, l = Math.hypot(x, z); return l > 26 && (l > 48 || (x * w.cam.fx + z * w.cam.fz) / l < 0.4); }); if (!D.length) return; const d = D[Math.floor(hash2(Math.floor(this.t), 3, 5) * D.length)], g = this.#next(d); if (!g) return; q = this.me = { ...known(ROLES.poster, 5), id: 7771, pos: { x: d.x + d.nx, z: d.z + d.nz, y: groundHeight(d.x + d.nx, d.z + d.nz) }, yaw: 0, v: 0, pace: 1.5, phase: 0, tone: 1, tall: 1, pose: null, goal: g }; q.path = footway(q.pos, g.to); }
    if (q.talk > 0) { q.talk -= dt; q.v *= 1 - damp(8, dt); q.yaw = wrapAngle(q.yaw + clamp(wrapAngle(Math.atan2(w.pos.x - q.pos.x, w.pos.z - q.pos.z) - q.yaw), -5 * dt, 5 * dt)); return; }
    if (q.stick !== undefined) { q.stick += dt; q.v = 0; const g = q.goal.w; q.yaw = wrapAngle(q.yaw + clamp(wrapAngle(Math.atan2(-g.nx, -g.nz) - q.yaw), -5 * dt, 5 * dt)); q.pose = q.stick < 3.2 ? 'photo' : null; if (q.stick > 1.6 && !q.done) { q.done = true; this.#put(g); this.cues.push(['paper', q.pos]); } if (q.stick > 5) { delete q.stick; q.done = false; q.pose = null; q.goal = this.#next(q.pos); if (!q.goal) { this.me = null; this.turn = 8; return; } q.path = footway(q.pos, q.goal.to); } return; }
    const p = q.path?.[0]; if (!p) { q.stick = 0; return; } const dx = p.x - q.pos.x, dz = p.z - q.pos.z, d = Math.hypot(dx, dz); if (d < 0.4) { q.path.shift(); return; } const near = Math.hypot(w.pos.x - q.pos.x, w.pos.z - q.pos.z) < 0.9 && (w.pos.x - q.pos.x) * dx + (w.pos.z - q.pos.z) * dz > 0; q.yaw = wrapAngle(q.yaw + clamp(wrapAngle(Math.atan2(dx, dz) - q.yaw), -5 * dt, 5 * dt)); q.v += ((near ? 0 : q.pace) - q.v) * damp(5, dt); q.pos.x += Math.sin(q.yaw) * q.v * dt; q.pos.z += Math.cos(q.yaw) * q.v * dt; q.phase = (q.phase + (dt * q.v) / 1.34) % 1; q.tick = (q.tick ?? 0) + 1; if (q.tick % 5 === 0) q.y = this.col.floor(q.pos.x, q.pos.z, 0.2, q.pos.y + 0.6); q.pos.y += ((q.y ?? q.pos.y) - q.pos.y) * damp(12, dt);
  }
  #put(g) { if (!this.sheets) { const geo = new THREE.PlaneGeometry(0.62, 0.88); this.sheets = [0, 1, 2].map((i) => { const c = document.createElement('canvas'); c.width = 512; c.height = 726; paintPoster(c.getContext('2d'), 512, 726, i, this.covers); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.InstancedMesh(geo, lamplit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), MOST); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; this.scene.add(o); return o; }); } const n = this.up.length, o = this.sheets[n % 3], i = Math.floor(n / 3) % MOST, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, Math.atan2(g.nx, g.nz), (hash2(n, 1, 2) - 0.5) * 0.08, 'YXZ')); m.setPosition(g.x, g.y, g.z); o.setMatrixAt(i, m); o.count = Math.max(o.count, i + 1); o.instanceMatrix.needsUpdate = true; this.up.push(g); }
  offer(p) { const q = this.me; return q && !(q.talk > 0) && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 1.7 && Math.abs(q.pos.y - p.y) < 1 ? q : null; }
}
