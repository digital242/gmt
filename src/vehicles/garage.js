// The car and the motorbike as things in the world: their models, who is in them, and getting in and out.
import { cityAt, roadAt } from '../world/atlas.js';
import * as THREE from 'three';
import { clamp, damp, smooth, wrapAngle } from '../core/math.js';
import { makeBijlee } from './bikes.js';
import { SEATS, makeCar } from './models.js';
import { Launch, Yacht } from './boat.js';
import { Blips, fiery } from './backfire.js';
import { nameOf } from './names.js';
import { SPEC, Vehicle } from './vehicle.js';
import { MAKE, parked } from './fleet.js';
import { Craft } from './craft.js';
import { whirl } from './craft-shapes.js';
import { dressUp } from './custom.js';
import { PLAIN } from '../story/tune.js';
import { FLEET, NOW, ROOMS } from '../world/showroom-plan.js';
import { BAY, atHome, inShed } from '../world/bays.js';
import { groundHeight } from '../world/layout.js';

const KIND = (k) => ({ boat: Launch, makara: Yacht })[k] ?? (SPEC[k].air ? Craft : Vehicle), PARK = { car: [31.5, 43.6, Math.PI], bike: [31.1, 48.6, Math.PI - 0.5] }, GEARS = { car: [0, 5.5, 10, 15, 21, 34], bike: [0, 5.5, 10, 16, 23, 34], rickshaw: [0, 3.5, 6.5, 10, 13.5], wagon: [0, 4.5, 8, 12, 16], van: [0, 4.5, 8, 12, 15], bus: [0, 3.5, 6.5, 10, 15], boat: [0, 7, 13], super: [0, 15, 25, 36, 47, 58, 70], scooter: [0, 5, 9.5, 13.5], vintage: [0, 4.5, 8.5, 12, 15.5] }, GRIP = { L: new THREE.Vector3(0.33, 0.185, -0.215), R: new THREE.Vector3(-0.33, 0.185, -0.215) };

const SPORT = [0, 16, 30, 46, 64, 84, 114];

/** 0 on a road or among houses, 1 on the bare hill. */
const earth = ({ x, y, z }) => (y < -4 || (Math.abs(x) < 190 && Math.abs(z) < 190) || roadAt(x, z).gap < 1 ? 0 : 1 - cityAt(x, z));
export class Garage {
  constructor(scene, col) {
    this.scene = scene; this.col = col; this.ride = null; this.leaving = false; this.t = 0; this.rev = 0; this.out = false; this.list = [];
    for (const [kind, make] of [['car', makeCar], ['bike', makeBijlee]]) { const m = make(), v = new Vehicle(kind, col, ...PARK[kind]); v.block(false); v.model = m; m.root.visible = false; m.root.rotation.order = m.body.rotation.order = 'YXZ'; scene.add(m.root); this.list.push(v); }
    this.street = parked().map((p, i) => ({ ...p, x0: p.x, z0: p.z, yaw0: p.yaw, i })); // everything else in town: made when you come near, kept where you leave it
    this.fine = []; this.sync(new Set()); // what stands in the showrooms, and what has been driven out of them
  }
  /** Bring the ones near here to life, one or two a frame, and put far ones away. A moved one is remembered. */
  around(p, near = 95) {
    this.eye = p; if (!this.out) return; let made = 0; for (const s of [...this.street, ...this.fine]) {
      const v = s.v, d = Math.hypot((v?.pos.x ?? s.x) - p.x, (v?.pos.z ?? s.z) - p.z); if (s.near) this.#stand(s);
      if (!v && d < (s.near ?? SPEC[s.kind].far ?? (inShed({ x: s.x, y: 0, z: s.z }) ? 44 : near)) && made < (d < 30 ? 9 : 1)) { made++; this.#stand(s, true); const q = (s.v = new (KIND(s.kind))(s.kind, this.col, s.x, s.z, s.yaw, `${s.kind}:${s.i}`)); q.home = s; q.model = this.#model(s); q.model.root.visible = true; this.list.push(q); }
      else if (v && d > (s.near ?? v.spec.far ?? near) + 25 && v !== this.ride && !v.moving && !v.airborne && !v.fire && !(s.near && (v.broken || v.dent >= 0.85))) { Object.assign(s, { x: v.pos.x, z: v.pos.z, yaw: v.yaw, v: null }); v.block(false); v.model.root.visible = false; this.spare.push([s.kind, s.k, v.model]); this.list.splice(this.list.indexOf(v), 1); }
      else if (v && !v.driven && d < 40 && !v.set) { v.set = true; v.settle(0.45); }
    }
  }
  /** One of a long row, too far away to be more than a picture: something solid in its place all the same. gone: it comes to life. */
  #stand(s, gone) { const key = `row:${s.i}`; if (s.v || gone) { if (s.solid) { this.col.remove(key); s.solid = null; } return; } const o = s.solid; if (o && o.x === s.x && o.z === s.z && o.yaw === s.yaw) return; s.solid = { x: s.x, z: s.z, yaw: s.yaw }; const S = Math.sin(s.yaw), C = Math.cos(s.yaw), y = groundHeight(s.x, s.z); this.col.add(key, SPEC[s.kind].boxes.map(([a, r, h]) => ({ x0: s.x + S * a - r, x1: s.x + S * a + r, z0: s.z + C * a - r, z1: s.z + C * a + r, y0: y - 0.5, y1: y + h, soft: true, sheer: true }))); }
  /** The rows of the base, for whoever draws them. */
  get rows() { return this.street.filter((s) => s.near); }
  /** Something went off here: whatever of the rows stood too close is real from now on. */
  rouse(x, z, r) { for (const s of this.street) if (s.near && !s.v && Math.hypot(s.x - x, s.z - z) < r) { this.#stand(s, true); this.live(s); } }
  /** Bring one to life now, wherever it was left. */
  live(s) { if (s.v) return s.v; const q = (s.v = new (KIND(s.kind))(s.kind, this.col, s.x, s.z, s.yaw, `own:${s.id}`)); q.home = s; q.set = true; q.model = this.#model(s); q.model.root.visible = this.out; if (!this.out) q.block(false); this.list.push(q); return q; }
  /** Which of the fine ones are his, and which still stand where they are sold. at: where his own were left. */
  sync(owned, at = []) { for (const s of this.fine) if (s.v) this.#away(s); this.fine = FLEET.filter((q) => owned.has(q.id) || !['iqbal', 'gift'].includes(q.from)).map((q) => { const p = at.find((o) => NOW(o.id) === q.id) ?? q; return { ...q, x: p.x, z: p.z, yaw: p.yaw, stock: !owned.has(q.id), v: null, i: q.id }; }); }
  #away(s) { const v = s.v; Object.assign(s, { x: v.pos.x, z: v.pos.z, yaw: v.yaw, v: null }); v.block(false); v.model.root.visible = false; this.spare.push([s.kind, s.k, v.model]); this.list.splice(this.list.indexOf(v), 1); }
  /** It is his from now on, and it stands outside. */
  gain(id) { let s = this.fine.find((q) => q.id === id); const q = FLEET.find((o) => o.id === id); if (!s) this.fine.push((s = { ...q, v: null, i: id })); s.stock = false; const R = ROOMS[q.from]; if (R) { if (s.v) this.#away(s); const x = R.bay.xs.find((u) => !this.list.some((v) => Math.hypot(v.pos.x - u, v.pos.z - R.bay.z) < 5)) ?? R.bay.xs[0]; Object.assign(s, { x, z: R.bay.z, yaw: R.bay.yaw }); } return this.live(s); }
  /** What the family garage has done to his own: seen in the model, and felt in the way it goes. tuning: story/tune.js. */
  fitted(tuning) { this.tuning = tuning; }
  #wear(v) { const T = this.tuning, id = T && this.idOf(v); if (!id || this.trying === v) return; const look = T.get(id); if (v.model.worn !== look && !(look === PLAIN && !v.model.worn)) dressUp(v.model, look, v.spec); if (v.fit !== look) { v.fit = look; const f = T.force(id); v.plain ??= v.spec; v.tuned = look === PLAIN ? null : f; v.spec = look === PLAIN ? v.plain : { ...v.plain, accel: v.plain.accel * f.power, brake: v.plain.brake * f.brake, grip: v.plain.grip * f.grip, hold: f.grip }; } }
  mine() { return this.fine.filter((s) => !s.stock); }
  /** Quick stabs at the throttle, and how hard the exhaust has to answer for them. */
  blips = new Blips(); bang = 0;
  spare = [];
  #model(s) { const i = this.spare.findIndex(([kind, k]) => kind === s.kind && k === s.k); if (i >= 0) { const m = this.spare.splice(i, 1)[0][2]; if (m.worn && m.worn !== PLAIN) dressUp(m, PLAIN, SPEC[s.kind]); return m; } const m = MAKE[s.kind](s.k); m.root.rotation.order = m.body.rotation.order = 'YXZ'; this.scene.add(m.root); return m; }
  /** Somebody else's vehicle, here for a while: nobody else gets in unless it is `open`. */
  guest(kind, k, x, z, yaw) { const v = new (KIND(kind))(kind, this.col, x, z, yaw, `guest:${kind}:${this.guests++}`); v.block(false); v.guest = true; v.k = k; v.model = this.#model({ kind, k }); v.model.root.visible = this.out; this.list.push(v); return v; }
  guests = 0;
  dismiss(v) { if (!this.list.includes(v) || v === this.ride) return false; v.block(false); v.model.root.visible = false; this.spare.push([v.kind, v.k, v.model]); this.list.splice(this.list.indexOf(v), 1); return true; }
  /** They exist once Viraj is grown. Wherever they were left is where they stay. */
  era(e) { this.out = !!e; for (const v of this.list) { v.model.root.visible = this.out; if (this.out && !v.moving) v.settle(); else v.block(false); } }
  /** The ground they stand on may have been rebuilt or streamed back in. */
  nearest(p) { let best = null, d = Infinity; if (this.out) for (const v of this.list) { if ((v.guest && !v.open) || v.home?.stock || v.moving || v.broken) continue; const q = v.near(p) * (v.home ? 1.05 : 1); if (q < d) { d = q; best = v; } } return best; }

  // ---- the garage of the haveli: hall is true while its shutters are up
  hall = false; roll = null; stowing = [];
  idOf(v) { return v === this.list[0] ? 'maharani' : v === this.list[1] ? 'bijlee' : v.home && !v.home.stock ? v.home.id : null; }
  /** How many of his are standing somewhere else. */
  strays(hired) { return [...(hired ? [this.list[0]] : []), this.list[1]].filter((v) => v !== this.ride && !v.moving && !atHome(this.idOf(v), v.pos)).length + this.mine().filter((s) => BAY.has(s.id) && !(s.v && (s.v === this.ride || s.v.moving)) && !atHome(s.id, s.v?.pos ?? s)).length; }
  /** Everything he owns, each to its own place. */
  gather(hired) { let n = 0; const put = (v, b) => { v.block(false); Object.assign(v.pos, { x: b.x, z: b.z, y: 0.06 }); v.yaw = b.yaw; v.vel.x = v.vel.z = v.v = v.steer = v.tipped = 0; v.settle(); n++; }; for (const v of [...(hired ? [this.list[0]] : []), this.list[1]]) if (v !== this.ride && !v.moving && !atHome(this.idOf(v), v.pos)) put(v, BAY.get(this.idOf(v))); for (const s of this.mine()) { const b = BAY.get(s.id); if (!b || (s.v && (s.v === this.ride || s.v.moving)) || atHome(s.id, s.v?.pos ?? s)) continue; if (s.v) put(s.v, b); else { Object.assign(s, { x: b.x, z: b.z, yaw: b.yaw }); n++; } } return n; }
  /** From its place to the middle of the lane, nose to the door. */
  #out(v) { const b = BAY.get(this.idOf(v)); this.roll = b && atHome(this.idOf(v), v.pos) ? { t: 0, from: { x: v.pos.x, z: v.pos.z, yaw: v.yaw }, to: { x: Math.min(b.x + 1.2, -39.8), z: b.lane, yaw: Math.PI / 2 } } : null; }
  /** Left in a lane: once he is out of the way it goes back where it belongs. */
  stow(v) { const id = this.idOf(v); if (!id || !BAY.has(id) || !inShed(v.pos) || atHome(id, v.pos)) return false; this.stowing.push({ v, b: BAY.get(id), t: -0.6 }); return true; }
  tidy(dt, p) {
    this.stowing = this.stowing.filter((q) => { const { v, b } = q; if (v === this.ride || !this.list.includes(v)) { v.moving = false; return false; } if (q.t < 0) { const clear = Math.hypot(p.x - v.pos.x, p.z - v.pos.z) > 2.6 && (Math.abs(p.x - b.x) > 1.7 || Math.abs(p.z - b.z) > 3.4); if (!clear || !this.hall) { if (!this.hall && Math.hypot(p.x - v.pos.x, p.z - v.pos.z) > 25) q.t = 1; else return true; } else if ((q.t += dt) < 0) return true; else { v.moving = true; v.block(false); q.from = { x: v.pos.x, z: v.pos.z, yaw: v.yaw }; q.t = 0; } }
      q.t += dt / 3; const f = q.from ?? b, k = smooth(0, 0.55, q.t), e = smooth(0.4, 1, q.t); v.pos.x = f.x + (b.x - f.x) * k; v.pos.z = f.z + (b.lane - f.z) * k + (b.z - b.lane) * e; v.yaw = f.yaw + wrapAngle(b.yaw - f.yaw) * smooth(0.25, 0.8, q.t); if (q.t < 1) return true; Object.assign(v.pos, { x: b.x, z: b.z }); v.yaw = b.yaw; v.moving = false; v.settle(); return false; });
  }
  /** As good as new. */
  repair(v) { v.dent = 0; }
  enter(v, hero) { this.gear = 1; this.shifted = 0; v.tipped = 0; this.ride = v; v.driven = true; v.block(false); this.leaving = false; this.t = 0; this.from = { ...hero.pos, yaw: hero.yaw }; this.#out(v); }
  /** Returns the place to stand, or null when every side is blocked. */
  exit(taken) { const v = this.ride, q = v.exit(taken); if (!q) return null; v.driven = false; v.vel.x = v.vel.z = v.v = v.steer = v.gas = 0; v.settle(); this.ride = null; this.leaving = false; return { ...q, yaw: v.yaw }; }

  /** One step of whichever vehicle is being driven. */
  drive(dt, inp, limit, wet = 0) {
    const v = this.ride, hold = this.leaving; this.t += dt; if (v.spec.air) { const stop = hold && !v.airborne; v.update(dt, { gas: stop ? -1 : clamp((inp.ay ?? inp.y) + (inp.gas ?? 0), -1, 1), steer: stop ? 0 : inp.ax ?? inp.x, up: !stop && inp.jump, down: inp.down ?? inp.duck, push: !!inp.sprint }); if (stop) v.power = Math.max(0, v.power - 2 * dt); this.rev = v.spool; this.slip = 0; this.gear = 1; return v; } if (this.roll) { const r = this.roll; r.t = Math.min(1, r.t + dt / 2.2); const k = smooth(0, 0.85, r.t), e = smooth(0.45, 1, r.t); v.pos.z = r.from.z + (r.to.z - r.from.z) * k; v.pos.x = r.from.x + (r.to.x - r.from.x) * e; v.yaw = r.from.yaw + wrapAngle(r.to.yaw - r.from.yaw) * e; v.vel.x = v.vel.z = v.v = 0; this.leaving = false; if (r.t >= 1) this.roll = null; return v; } if (!hold && this.t > 0.5 && fiery(v)) { const b = this.blips.update(dt, (inp.ay ?? inp.y) + (inp.gas ?? 0)); if (b) { this.bang = Math.max(this.bang, b); this.rev = Math.min(1, this.rev + 0.35); } } v.update(dt, { gas: v.dry ? Math.min(0, clamp((inp.ay ?? inp.y) + (inp.gas ?? 0), -1, 1)) : hold || (inp.stop && v.v < 0.4) ? 0 : clamp((inp.ay ?? inp.y) + (inp.gas ?? 0), -1, 1), steer: inp.ax ?? inp.x, hand: hold || inp.jump || (!!inp.stop && v.v < 0.4), limit, wet, loose: earth(v.pos), push: !!inp.sprint && !(inp.gas > 0) });
    const s = Math.abs(v.v), g = GEARS[v.kind] ?? (v.spec.sport ? SPORT : null) ?? [0, 0.24, 0.45, 0.68, 0.85, 1].map((k) => k * v.spec.top); let i = 1; while (i < g.length - 1 && s > g[i] * 0.96) i++; if (i > (this.gear ?? 1) && inp.sprint && s > 20 && fiery(v)) this.bang = Math.max(this.bang, 0.25); if (i !== this.gear) { this.shifted = i > (this.gear ?? 1) ? 1 : -1; this.gear = i; } const want = s < 0.5 ? 0.04 + v.gas * 0.4 : 0.22 + 0.72 * clamp((s - g[i - 1] * 0.55) / (g[i] - g[i - 1] * 0.55), 0, 1); this.rev += (want - this.rev) * damp(9, dt); this.slip = v.air > 0 ? 0 : smooth(0.8, 3.5, Math.abs(v.vel.x * Math.cos(v.yaw) - v.vel.z * Math.sin(v.yaw))) + (inp.jump && s > 5 ? 0.35 : 0) + v.over * 0.6 + Math.min(0.6, Math.abs(v.whirl) * 0.3);
    return v;
  }
  /** Put the models where the vehicles are. */
  pose(dt) {
    if (!this.out) return;
    for (const v of this.list) {
      this.#wear(v); const { root, body, wheels, helm, fork, front, rear } = v.model; if (v.home?.stock) { const near = !this.eye || Math.hypot(v.pos.x - this.eye.x, v.pos.z - this.eye.z) < 46; root.visible = near; if (!near) continue; } else { const near = v === this.ride || !this.eye || Math.hypot(v.pos.x - this.eye.x, v.pos.z - this.eye.z) < (v.spec.far ?? 150) && (this.hall || v === this.ride || !inShed(v.pos)); if (root.visible !== near) root.visible = near; if (!near && v.settled) continue; v.settled = !near; } root.position.set(v.pos.x, v.pos.y, v.pos.z); if (v.model.detail && this.eye) v.model.detail(Math.hypot(v.pos.x - this.eye.x, v.pos.z - this.eye.z)); const stand = v.spec.wheels === 2 && !v.spec.quad ? (v.stand = (v.stand ?? 0.12) + ((v === this.ride || v.moving ? (Math.abs(v.v) < 0.8 ? 0.05 : 0) : 0.16) - (v.stand ?? 0.12)) * damp(8, dt)) : 0;
      if (v.spec.air) { root.rotation.set(-v.nose, v.yaw, v.bank); body.rotation.set(0, 0, 0); whirl(v.model, v.broken ? v.spool * 0.4 : v.spool, dt); if (v.model.gear) v.model.gear.visible = v.spec.air === 'heli' || !(v.spec.shut || v.spec.army) || !v.airborne || v.height < 28; if (v.model.step) v.model.step.visible = v !== this.ride && !v.moving && !v.airborne; if (v !== this.ride && !v.moving && !v.airborne && v.spool > 0) v.spool = Math.max(0, v.spool - 0.25 * dt); }
      else if (wheels) { root.rotation.set(v.pitch, v.yaw, v.roll); body.rotation.set(v.dive + v.dent * 0.02, 0, -v.lean + v.dent * 0.025); if (v.crumple !== v.dent) { v.crumple = v.dent; body.scale.z = 1 - 0.07 * v.dent; } body.position.y = Math.min(0, v.air ? 0 : v.dive * -0.05) + (v.model.lift ?? 0); for (const h of wheels) { h.rotation.y = h.userData.front ? -v.steer : 0; h.userData.tyre.rotation.x = v.spin * h.userData.side; } helm.rotation.z = v.steer * v.model.turnSteer; }
      else { v.fall = (v.fall ?? 0) + ((v.tipped ?? 0) * 1.32 - (v.fall ?? 0)) * damp(7, dt); root.rotation.set(v.pitch + v.dive * 0.7 - (v.rear ?? 0), v.yaw, -v.lean - stand + v.fall); if (v.rear) { const w = v.rear > 0 ? -0.66 : 0.7; root.position.y += Math.abs(Math.sin(v.rear) * 0.68); root.position.x -= Math.sin(v.yaw) * w * (1 - Math.cos(v.rear)); root.position.z -= Math.cos(v.yaw) * w * (1 - Math.cos(v.rear)); } if (Math.abs(v.fall) > 0.02) root.position.y += Math.abs(Math.sin(v.fall)) * 0.16; v.model.stand.rotation.x = v === this.ride || v.moving ? 1.25 : 0; fork.rotation.y = v.spec.alive ? 0 : -v.steer * 0.8 + (v === this.ride || v.moving ? 0 : 0.5); front.rotation.x = rear.rotation.x = v.spin; if (v.model.knuckles) for (const k of v.model.knuckles) { k.rotation.y = -v.steer * 0.8; k.children[0].rotation.x = v.spin; } }
      if (v.spec.alive) { v.dent = 0; v.tipped = 0; if (v.model.gallop(v.v, dt) && v === this.ride) this.hoof = true; } if (v.spec.boat && v !== this.ride && !v.moving) v.rock(dt); root.updateMatrixWorld();
    }
  }
  /** Move somebody's root onto a vehicle, easing them over from where they stood. */
  #aboard(root, v, from, k) { const m = v.model; root.quaternion.copy(m.root.quaternion); if (m.wheels) root.quaternion.multiply(m.body.quaternion); root.position.copy(m.root.position); if (k < 1 && from) root.position.lerp(new THREE.Vector3(from.x, from.y, from.z), 1 - k); root.updateMatrixWorld(); }
  /** Seat the driver and return the pose for their rig. */
  seat(root, v = this.ride, from = this.from, t = this.t) {
    const m = v.model; this.#aboard(root, v, from, smooth(0, 1, t / 0.4));
    if (v.spec.wheels > 2) return { mode: 'drive', seat: this.inside && SEATS[v.kind].helm && SEATS[v.kind].hip[1] > 0.3 ? { ...SEATS[v.kind], hip: [SEATS[v.kind].hip[0], SEATS[v.kind].hip[1] - 0.16, SEATS[v.kind].hip[2] - 0.07] } : SEATS[v.kind], wheel: v.steer * m.turnSteer * 0.55, gas: v.gas, speed: v.v };
    const grips = {}; for (const s of ['L', 'R']) grips[s] = m.root.worldToLocal(m.fork.localToWorld(m.grips ? new THREE.Vector3(...m.grips[s]) : GRIP[s].clone())); return { mode: 'ride', seat: SEATS[v.kind], grips, speed: v.v, tuck: smooth(9, 20, v.v) };
  }
  /** The same for whoever comes along. */
  beside(root, v, from, t) { this.#aboard(root, v, from, smooth(0, 1, t / 0.45)); return v.spec.wheels > 2 ? { mode: 'passenger', seat: SEATS[`${v.kind} beside`] ?? SEATS.beside, speed: v.v } : { mode: 'pillion', seat: SEATS[`${v.kind} behind`] ?? SEATS.behind, speed: v.v, tuck: smooth(9, 20, v.v) }; }
  /** Three more places in a boat, for whoever is being taken across. */
  ferry(root, v, i) { this.#aboard(root, v, null, 1); return { mode: 'passenger', seat: SEATS[`boat ${i}`], speed: v.v }; }
  /** In the back of a cab. side: 1 left, -1 right. */
  back(root, v, from, t, side = 1) { this.#aboard(root, v, from, smooth(0, 1, t / 0.45)); const S = SEATS['taxi beside']; return { mode: 'passenger', seat: { hip: [side * 0.32, 0.54, -0.86], feet: [S.feet[0], -0.38] }, speed: v.v }; }
  get name() { return this.ride && nameOf(this.ride.kind, this.ride.home?.id); }
}
export { SPEC };
