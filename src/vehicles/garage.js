// The car and the motorbike as things in the world: their models, who is in them, and getting in and out.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../core/math.js';
import { SEATS, makeBike, makeCar } from './models.js';
import { Launch } from './boat.js';
import { SPEC, Vehicle } from './vehicle.js';
import { MAKE, parked } from './fleet.js';

const PARK = { car: [31.5, 43.6, Math.PI], bike: [31.1, 48.6, Math.PI - 0.5] }, GEARS = { car: [0, 5.5, 10, 14.5, 19], bike: [0, 5, 9, 13.5, 18, 22], rickshaw: [0, 3.5, 6.5, 10, 13.5], wagon: [0, 4.5, 8, 12, 16], van: [0, 4.5, 8, 12, 15], taxi: [0, 5, 9, 13, 18], hatch: [0, 5, 9, 13.5, 18.5], saloon: [0, 6, 11, 16, 22], jeep: [0, 5, 9.5, 14, 19], bus: [0, 3.5, 6.5, 10, 15], boat: [0, 7, 13] }, GRIP = { L: new THREE.Vector3(0.33, 0.185, -0.215), R: new THREE.Vector3(-0.33, 0.185, -0.215) };

export class Garage {
  constructor(scene, col) {
    this.scene = scene; this.col = col; this.ride = null; this.leaving = false; this.t = 0; this.rev = 0; this.out = false; this.list = [];
    for (const [kind, make] of [['car', makeCar], ['bike', makeBike]]) { const m = make(), v = new Vehicle(kind, col, ...PARK[kind]); v.block(false); v.model = m; m.root.visible = false; m.root.rotation.order = m.body.rotation.order = 'YXZ'; scene.add(m.root); this.list.push(v); }
    this.street = parked().map((p, i) => ({ ...p, x0: p.x, z0: p.z, yaw0: p.yaw, i })); // everything else in town: made when you come near, kept where you leave it
  }
  /** Bring the ones near here to life, one or two a frame, and put far ones away. A moved one is remembered. */
  around(p, near = 95) {
    if (!this.out) return; let made = 0; for (const s of this.street) {
      const v = s.v, d = Math.hypot((v?.pos.x ?? s.x) - p.x, (v?.pos.z ?? s.z) - p.z);
      if (!v && d < near && made < (d < 30 ? 9 : 1)) { made++; const q = (s.v = new (s.kind === 'boat' ? Launch : Vehicle)(s.kind, this.col, s.x, s.z, s.yaw, `${s.kind}:${s.i}`)); q.home = s; q.model = this.#model(s); q.model.root.visible = true; this.list.push(q); }
      else if (v && d > near + 25 && v !== this.ride) { Object.assign(s, { x: v.pos.x, z: v.pos.z, yaw: v.yaw, v: null }); v.block(false); v.model.root.visible = false; this.spare.push([s.kind, s.k, v.model]); this.list.splice(this.list.indexOf(v), 1); }
      else if (v && !v.driven && d < 40 && !v.set) { v.set = true; v.settle(); }
    }
  }
  spare = [];
  #model(s) { const i = this.spare.findIndex(([kind, k]) => kind === s.kind && k === s.k); if (i >= 0) return this.spare.splice(i, 1)[0][2]; const m = MAKE[s.kind](s.k); m.root.rotation.order = m.body.rotation.order = 'YXZ'; this.scene.add(m.root); return m; }
  /** Somebody else's vehicle, here for a while: nobody else gets in unless it is `open`. */
  guest(kind, k, x, z, yaw) { const v = new (kind === 'boat' ? Launch : Vehicle)(kind, this.col, x, z, yaw, `guest:${kind}:${this.guests++}`); v.block(false); v.guest = true; v.k = k; v.model = this.#model({ kind, k }); v.model.root.visible = this.out; this.list.push(v); return v; }
  guests = 0;
  dismiss(v) { if (!this.list.includes(v) || v === this.ride) return false; v.block(false); v.model.root.visible = false; this.spare.push([v.kind, v.k, v.model]); this.list.splice(this.list.indexOf(v), 1); return true; }
  /** They exist once Hedzi is grown. Wherever they were left is where they stay. */
  era(e) { this.out = !!e; for (const v of this.list) { v.model.root.visible = this.out; if (this.out && !v.moving) v.settle(); else v.block(false); } }
  /** The ground they stand on may have been rebuilt or streamed back in. */
  nearest(p) { let best = null, d = Infinity; if (this.out) for (const v of this.list) { if (v.guest && !v.open) continue; const q = v.near(p) * (v.home ? 1.05 : 1); if (q < d) { d = q; best = v; } } return best; }

  enter(v, hero) { this.ride = v; v.driven = true; v.block(false); this.leaving = false; this.t = 0; this.from = { ...hero.pos, yaw: hero.yaw }; }
  /** Returns the place to stand, or null when every side is blocked. */
  exit(taken) { const v = this.ride, q = v.exit(taken); if (!q) return null; v.driven = false; v.vel.x = v.vel.z = v.v = v.steer = v.gas = 0; v.settle(); this.ride = null; this.leaving = false; return { ...q, yaw: v.yaw }; }

  /** One step of whichever vehicle is being driven. */
  drive(dt, inp, limit) {
    const v = this.ride, hold = this.leaving; this.t += dt; v.update(dt, { gas: hold ? 0 : clamp((inp.ay ?? inp.y) + (inp.gas ?? 0), -1, 1), steer: inp.ax ?? inp.x, hand: hold || inp.jump, limit });
    const s = Math.abs(v.v), g = GEARS[v.kind]; let i = 1; while (i < g.length - 1 && s > g[i] * 0.96) i++; const want = s < 0.5 ? 0.04 + v.gas * 0.4 : 0.22 + 0.72 * clamp((s - g[i - 1] * 0.55) / (g[i] - g[i - 1] * 0.55), 0, 1); this.rev += (want - this.rev) * damp(9, dt); this.slip = v.air > 0 ? 0 : smooth(0.8, 3.5, Math.abs(v.vel.x * Math.cos(v.yaw) - v.vel.z * Math.sin(v.yaw))) + (inp.jump && s > 5 ? 0.35 : 0);
    return v;
  }
  /** Put the models where the vehicles are. */
  pose(dt) {
    if (!this.out) return;
    for (const v of this.list) {
      const { root, body, wheels, helm, fork, front, rear } = v.model; root.position.set(v.pos.x, v.pos.y, v.pos.z); const stand = v.kind === 'bike' ? (v.stand = (v.stand ?? 0.12) + ((v === this.ride ? (Math.abs(v.v) < 0.8 ? 0.05 : 0) : 0.16) - (v.stand ?? 0.12)) * damp(8, dt)) : 0;
      if (wheels) { root.rotation.set(-v.pitch, v.yaw, v.roll); body.rotation.set(v.dive, 0, -v.lean); body.position.y = Math.min(0, v.air ? 0 : v.dive * -0.05); for (const h of wheels) { h.rotation.y = h.userData.front ? -v.steer : 0; h.userData.tyre.rotation.x = v.spin * h.userData.side; } helm.rotation.z = v.steer * v.model.turnSteer; }
      else { root.rotation.set(-v.pitch + v.dive * 0.7, v.yaw, -v.lean - stand); v.model.stand.rotation.x = v === this.ride ? 1.25 : 0; fork.rotation.y = -v.steer * 0.8 + (v === this.ride ? 0 : 0.5); front.rotation.x = rear.rotation.x = v.spin; }
      if (v.spec.boat && v !== this.ride && !v.moving) v.rock(dt); root.updateMatrixWorld();
    }
  }
  /** Move somebody's root onto a vehicle, easing them over from where they stood. */
  #aboard(root, v, from, k) { const m = v.model; root.quaternion.copy(m.root.quaternion); if (m.wheels) root.quaternion.multiply(m.body.quaternion); root.position.copy(m.root.position); if (k < 1 && from) root.position.lerp(new THREE.Vector3(from.x, from.y, from.z), 1 - k); root.updateMatrixWorld(); }
  /** Seat the driver and return the pose for their rig. */
  seat(root, v = this.ride, from = this.from, t = this.t) {
    const m = v.model; this.#aboard(root, v, from, smooth(0, 1, t / 0.4));
    if (v.spec.wheels > 2) return { mode: 'drive', seat: SEATS[v.kind], wheel: v.steer * m.turnSteer * 0.55, gas: v.gas, speed: v.v };
    const grips = {}; for (const s of ['L', 'R']) grips[s] = m.root.worldToLocal(m.fork.localToWorld(GRIP[s].clone())); return { mode: 'ride', seat: SEATS.bike, grips, speed: v.v, tuck: smooth(9, 20, v.v) };
  }
  /** The same for whoever comes along. */
  beside(root, v, from, t) { this.#aboard(root, v, from, smooth(0, 1, t / 0.45)); return v.spec.wheels > 2 ? { mode: 'passenger', seat: SEATS[`${v.kind} beside`] ?? SEATS.beside, speed: v.v } : { mode: 'pillion', seat: SEATS.behind, speed: v.v, tuck: smooth(9, 20, v.v) }; }
  /** Three more places in a boat, for whoever is being taken across. */
  ferry(root, v, i) { this.#aboard(root, v, null, 1); return { mode: 'passenger', seat: SEATS[`boat ${i}`], speed: v.v }; }
  get name() { return this.ride?.spec.name; }
}
export { SPEC };
