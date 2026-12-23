// The car and the motorbike as things in the world: their models, who is in them, and getting in and out.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../core/math.js';
import { SEATS, makeBike, makeCar } from './models.js';
import { SPEC, Vehicle } from './vehicle.js';

const PARK = { car: [31.5, 43.6, Math.PI], bike: [31.1, 48.6, Math.PI - 0.5] }, GEARS = { car: [0, 5.5, 10, 14.5, 19], bike: [0, 5, 9, 13.5, 18, 22] }, GRIP = { L: new THREE.Vector3(0.33, 0.185, -0.215), R: new THREE.Vector3(-0.33, 0.185, -0.215) };

export class Garage {
  constructor(scene, col) {
    this.scene = scene; this.col = col; this.ride = null; this.leaving = false; this.t = 0; this.rev = 0; this.out = false; this.list = [];
    for (const [kind, make] of [['car', makeCar], ['bike', makeBike]]) { const m = make(), v = new Vehicle(kind, col, ...PARK[kind]); v.block(false); v.model = m; m.root.visible = false; m.root.rotation.order = m.body.rotation.order = 'YXZ'; scene.add(m.root); this.list.push(v); }
  }
  /** They exist once Veer is grown. Wherever they were left is where they stay. */
  era(e) { this.out = !!e; for (const v of this.list) { v.model.root.visible = this.out; if (this.out) v.settle(); else v.block(false); } }
  /** The ground they stand on may have been rebuilt or streamed back in. */
  nearest(p) { let best = null, d = Infinity; if (this.out) for (const v of this.list) { const q = v.near(p); if (q < d) { d = q; best = v; } } return best; }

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
      root.updateMatrixWorld();
    }
  }
  /** Move somebody's root onto a vehicle, easing them over from where they stood. */
  #aboard(root, v, from, k) { const m = v.model; root.quaternion.copy(m.root.quaternion); if (m.wheels) root.quaternion.multiply(m.body.quaternion); root.position.copy(m.root.position); if (k < 1 && from) root.position.lerp(new THREE.Vector3(from.x, from.y, from.z), 1 - k); root.updateMatrixWorld(); }
  /** Seat the driver and return the pose for their rig. */
  seat(root, v = this.ride, from = this.from, t = this.t) {
    const m = v.model; this.#aboard(root, v, from, smooth(0, 1, t / 0.4));
    if (v.kind === 'car') return { mode: 'drive', seat: SEATS.car, wheel: v.steer * m.turnSteer * 0.55, gas: v.gas, speed: v.v };
    const grips = {}; for (const s of ['L', 'R']) grips[s] = m.root.worldToLocal(m.fork.localToWorld(GRIP[s].clone())); return { mode: 'ride', seat: SEATS.bike, grips, speed: v.v, tuck: smooth(9, 20, v.v) };
  }
  /** The same for whoever comes along. */
  beside(root, v, from, t) { this.#aboard(root, v, from, smooth(0, 1, t / 0.45)); return v.kind === 'car' ? { mode: 'passenger', seat: SEATS.beside, speed: v.v } : { mode: 'pillion', seat: SEATS.behind, speed: v.v, tuck: smooth(9, 20, v.v) }; }
  get name() { return this.ride?.spec.name; }
}
export { SPEC };
