// Third-person camera: orbits the player, slides in front of walls instead of through them, and drops to a child's height for the baby.
import { CARS } from '../vehicles/car-data.js';
import { BODIES } from '../vehicles/car-plan.js';
import * as THREE from 'three';
import { clamp, damp, wrapAngle } from '../core/math.js';

const VIEW = { baby: { dist: 1.75, min: 1.0, max: 3.2, head: 0.62, side: 0, fov: 58, near: 0.05 }, adult: { dist: 3.7, min: 1.8, max: 7, head: 1.5, side: 0.38, fov: 60, near: 0.08 },
  crouch: { dist: 3.1, min: 1.6, max: 7, head: 0.98, side: 0.34, fov: 58, near: 0.06 }, fight: { dist: 4.5, min: 2.4, max: 7, head: 1.5, side: 0.5, fov: 62, near: 0.08 }, swim: { dist: 4.2, min: 2, max: 7, head: 1.42, side: 0, fov: 60, near: 0.06 }, car: { dist: 6.4, min: 4.4, max: 11, head: 1.5, side: 0, fov: 60, near: 0.1, chase: 2.6, low: 0.13 }, bike: { dist: 3.9, min: 2.6, max: 9, head: 1.22, side: 0, fov: 70, near: 0.08, chase: 3.2, low: 0.07 } };
VIEW.aim = { dist: 2.15, min: 1.2, max: 4, head: 1.56, side: 0.6, fov: 46, near: 0.08 }; VIEW.scope = { dist: 1.5, min: 1.2, max: 2, head: 1.6, side: 0.5, fov: 20, near: 0.08 }; VIEW.boy = { dist: 2.8, min: 1.5, max: 5.5, head: 1.04, side: 0.28, fov: 60, near: 0.06 }; VIEW.boylow = { ...VIEW.boy, dist: 2.4, head: 0.66 }; VIEW.teen = { ...VIEW.adult, dist: 3.4, head: 1.38, side: 0.34 }; VIEW.gym = { dist: 2.7, min: 1.8, max: 5, head: 1.05, side: 0, fov: 60, near: 0.06 }; VIEW.rickshaw = { ...VIEW.car, dist: 5.4, min: 3.6, head: 1.75, low: 0.15 }; VIEW.wagon = VIEW.van = { ...VIEW.car, dist: 7.4, min: 5, head: 2.0, low: 0.16 };
VIEW.super = { ...VIEW.bike }; VIEW.scooter = { ...VIEW.bike }; VIEW.vintage = { ...VIEW.car, dist: 6.2, head: 1.8 }; VIEW.boat = { ...VIEW.car, dist: 7, head: 1.7, low: -0.05 }; VIEW.bus = { ...VIEW.car, dist: 11.5, min: 8, max: 17, head: 3.1, low: 0.2 };
for (const [kind, id] of [...Object.keys(CARS).map((k) => [k, k]), ...Object.entries(BODIES).map(([k, q]) => [k, q.car])]) { const D = CARS[id], L = D.ends[1] - D.ends[0]; VIEW[kind] = { ...VIEW.car, dist: 3.4 + L * 0.58, min: Math.max(4.4, L * 0.85), max: 11 + Math.max(0, L - 5), head: Math.max(1.35, D.high + 0.12) }; }
VIEW.jambavan = { ...VIEW.jambavan, head: 2.1 }; VIEW.makara = { ...VIEW.car, dist: 44, min: 26, max: 90, head: 15, low: 0.12, chase: 1.1 };
for (const [k, dist, head, low] of [['sampati', 13, 2.6, 0.14], ['pushpak', 24, 4, 0.13], ['vimana', 46, 7, 0.14], ['gajraj', 72, 11, 0.14], ['trishul', 15, 3.1, 0.14], ['shyen', 15, 3.2, 0.14], ['ulka', 15, 3.1, 0.14], ['vetaal', 14.5, 3.1, 0.14], ['rakshak', 17, 3.6, 0.15], ['chhaya', 19, 3.4, 0.15], ['bhramar', 12, 2.6, 0.15], ['hansa', 17, 3.4, 0.15], ['sanjeevani', 17, 3.4, 0.15], ['chakra', 17, 3.4, 0.15], ['rudra', 20, 3.8, 0.15]]) VIEW[k] = { ...VIEW.car, dist, min: dist * 0.55, max: dist * 2.4, head, low, near: 0.5, fov: 62, chase: 1.9 };
VIEW.ambulance = { ...VIEW.car, dist: 8, min: 5, max: 16, head: 2.8, low: 0.16 }; VIEW.damkal = { ...VIEW.car, dist: 11, min: 7, max: 20, head: 3.5, low: 0.16 }; VIEW.oont = { ...VIEW.car, dist: 11, min: 7, max: 20, head: 3.7, low: 0.16 }; VIEW.mahish = { ...VIEW.car, dist: 11.5, min: 7, max: 20, head: 3.9, low: 0.16 }; VIEW.sky = { ...VIEW.adult, dist: 5.4, min: 3, max: 12, head: 1.2, side: 0, fov: 68, near: 0.2, chase: 1.6, low: 0.5 }; VIEW.chute = { ...VIEW.sky, dist: 9.5, head: 2.4, low: 0.28, max: 18 };
export class FollowCamera {
  constructor(collision) { this.cam = new THREE.PerspectiveCamera(58, 1, 0.05, 3400); this.col = collision; this.yaw = 0; this.pitch = 0.12; this.v = { ...VIEW.baby }; this.want = VIEW.baby; this.zoom = 1; this.clear = 1.75; this.y = 0; this.idle = 0; this.focus = new THREE.Vector3(); this.shot = 0; this.sens = 1; this.invert = false; this.lock = null; this.shake = 0; this.slip = new THREE.Vector3(); this.eye = new THREE.Vector3(); this.film = null; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /** A knock you can feel. */
  kick(n) { if (!this.calm) this.shake = Math.max(this.shake, n); }
  /** You are somebody else, somewhere else: let the camera travel there instead of jumping. */
  glide(from, to) { this.slip.set(from.x - to.x, from.y - to.y, from.z - to.z); this.y = to.y; }
  stage(s) { VIEW[s] ??= VIEW.bike; if (this.want === VIEW[s]) return; this.want = VIEW[s]; this.zoom = 1; }
  snap(p, yaw) { this.y = p.y; this.yaw = yaw; this.clear = this.want.dist; }
  get dir() { return { fx: -Math.sin(this.yaw), fz: -Math.cos(this.yaw) }; }

  /** How far one can see past the vehicles that stand about: hulls gives those near him, but not the one he sits in. */
  #hull(x, y, z, dx, dy, dz, far) { const L = this.hulls?.(x, z); if (!L?.length) return far; for (let t = 0.3; t < far; t += 0.12) for (const v of L) { const px = x + dx * t - v.pos.x, pz = z + dz * t - v.pos.z, s = Math.sin(v.yaw), c = Math.cos(v.yaw), S = v.spec, h = y + dy * t - v.pos.y; if (h > -0.2 && h < (S.high ?? 1.6) + 0.15 && Math.abs(px * s + pz * c) < S.base / 2 + 0.95 && Math.abs(px * c - pz * s) < (S.wheels === 2 ? 0.4 : (S.track ?? 1.4) / 2 + 0.35)) return t > 0.45 ? t : far; } return far; }
  update(dt, p, input, speed, sprint, facing) {
    const L = input.look, k = 0.0023 * this.sens; this.yaw = wrapAngle(this.yaw - L.x * k); this.pitch = clamp(this.pitch + L.y * k * (this.invert ? -1 : 1), -0.75, 1.25);
    this.idle = L.x || L.y ? 0 : this.idle + dt;
    const chase = this.want.chase; if (chase ? this.idle > 0.7 && speed > 1 : this.idle > 1.6 && speed > 0.4) { const back = wrapAngle(facing + Math.PI - this.yaw); if (chase || Math.abs(back) < 2.3) this.yaw = wrapAngle(this.yaw + back * damp(chase ?? 0.9, dt)); this.pitch += ((this.want.low ?? 0.16) - this.pitch) * damp(chase ? 1.6 : 0.5, dt); } // drift behind when left alone
    if (this.lock) { const a = Math.atan2(p.x - this.lock.x, p.z - this.lock.z); this.yaw = wrapAngle(this.yaw + wrapAngle(a - this.yaw) * damp(6, dt)); this.pitch += (0.2 - this.pitch) * damp(2, dt); this.idle = 0; }
    for (const n of ['dist', 'head', 'side', 'fov', 'near']) this.v[n] += (this.want[n] - this.v[n]) * damp(2.6, dt);
    this.zoom = clamp(this.zoom * Math.pow(1.12, input.zoom), this.want.min / this.want.dist, this.want.max / this.want.dist);
    this.y += (p.y - this.y) * damp(Math.abs(p.y - this.y) > 1.5 ? 24 : 11, dt);
    const cp = Math.cos(this.pitch), sx = Math.sin(this.yaw), sz = Math.cos(this.yaw), dx = sx * cp, dy = Math.sin(this.pitch), dz = sz * cp;
    this.slip.multiplyScalar(1 - damp(7, dt)); const hx = p.x + this.slip.x, hy = this.y + this.v.head + this.slip.y, hz = p.z + this.slip.z; let side = this.v.side; if (side > 0.02) side = Math.min(side, this.col.ray(hx, hy, hz, sz, 0, -sx, side + 0.25, 0.12) - 0.2);
    const ox = hx + sz * side, oz = hz - sx * side, want = this.v.dist * this.zoom, free = Math.max(0.35, Math.min(this.col.ray(ox, hy, oz, dx, dy, dz, want + 0.2, 0.16), this.#hull(ox, hy, oz, dx, dy, dz, want + 0.2)) - 0.12), d = Math.min(want, free);
    this.clear = d < this.clear ? d : this.clear + (d - this.clear) * damp(4, dt);                                     // in fast, out gently
    this.focus.set(ox, hy, oz); const c = this.cam; c.position.set(ox + dx * this.clear, hy + dy * this.clear, oz + dz * this.clear);
    if (this.film) { const f = this.film; if (f.end) { f.k = Math.max(0, f.k - dt / 1.7); if (!f.k) this.film = null; } const s = f.k * f.k * (3 - 2 * f.k), [x, y, z, u, v, w] = f.at; c.position.lerp(this.eye.set(x, y, z), s); this.focus.lerp(this.eye.set(u, v, w), s); }
    if (this.shake > 0.001) { const t = performance.now() * 0.05, n = this.shake * 0.09; c.position.x += Math.sin(t * 1.7) * n; c.position.y += Math.sin(t * 2.3) * n; c.position.z += Math.cos(t * 1.9) * n; this.shake *= 1 - damp(11, dt); }
    let look = this.focus;
    if (this.shot > 0) { // opening view over the rooftops, easing down to the player in one unbroken move
      this.shot = Math.max(0, this.shot - (this.go ? dt / 3.2 : 0)); const s = this.shot * this.shot * (3 - 2 * this.shot), t = performance.now() / 1000, a = new THREE.Vector3(p.x - 5 + Math.sin(t * 0.07) * 5, 22 + Math.sin(t * 0.09), p.z + 20), b = new THREE.Vector3(0, 6 + this.shot * 3, -30); c.position.lerp(a, s); look = this.focus.clone().lerp(b, s); }
    const M = this.mount; this.on = M ? Math.min(1, (this.on ?? 0) + dt * 3.4) : Math.max(0, (this.on ?? 0) - dt * 3.4); if (M) this.last = M; if (this.on > 0 && this.last) { const L = this.last, s = this.on * this.on * (3 - 2 * this.on), n = this.calm ? 0 : L.shake; this.tremble = (this.tremble ?? 0) + dt * 47; c.position.lerp(this.eye.set(L.x + Math.sin(this.tremble * 1.3) * n, L.y + Math.sin(this.tremble * 1.9) * n, L.z + Math.cos(this.tremble) * n), s); look = this.focus.clone().lerp(this.eye.set(L.lx, L.ly, L.lz), s); }
    this.tilt = (this.tilt ?? 0) + ((M?.roll ?? this.lean ?? 0) - (this.tilt ?? 0)) * damp(9, dt); c.lookAt(look); if (Math.abs(this.tilt) > 0.002) c.rotateZ(this.tilt); const fov = this.on > 0 && this.last ? this.v.fov + (sprint ? 7 : 0) + (this.last.fov - this.v.fov - (sprint ? 7 : 0)) * this.on : this.v.fov + (sprint ? 7 : 0); if (Math.abs(c.fov - fov) > 0.02 || c.near !== (this.on > 0.5 && this.last?.near ? this.last.near : this.v.near)) { const near = this.on > 0.5 && this.last?.near ? this.last.near : this.v.near; c.fov += (fov - c.fov) * damp(5, dt); c.near = near; c.updateProjectionMatrix(); }
    c.updateMatrixWorld(); return this.clear;
  }
}
