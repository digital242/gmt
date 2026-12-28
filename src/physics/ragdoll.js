// Somebody who has stopped holding themselves up: eleven pieces on ten joints, each bending only the way it does in life. It starts in the
// pose they were in, and what comes out are the bones the crowd is drawn with. Grown-ups only; nobody ever throws a child.
import * as THREE from 'three';
import { LAYER } from './world.js';

const { Vector3: V, Quaternion: Q, Matrix4: M } = THREE, UP = new V(0, 1, 0), X = new V(1, 0, 0), Z = new V(0, 0, 1);
/** from, to: the joints a piece lies between. r: how thick. kg. with: the bones that go where it goes. */
const PARTS = [
  { n: 'hips', at: 'hips', box: [0.15, 0.1, 0.1], up: 0.0, kg: 13, with: ['hips', 'spine'] }, { n: 'chest', at: 'chest', box: [0.16, 0.16, 0.105], up: 0.1, kg: 21, with: ['chest', 'neck'], on: 'hips', joint: 'chest', cone: 0.45, twist: 0.4 }, { n: 'head', at: 'head', ball: 0.115, up: 0.1, kg: 5, with: ['head'], on: 'chest', joint: 'neck', cone: 0.6, twist: 0.7 },
  ...['L', 'R'].flatMap((s) => { const k = s === 'L' ? 1 : -1; return [{ n: `upperArm${s}`, from: `upperArm${s}`, to: `foreArm${s}`, r: 0.05, kg: 2.4, with: [`upperArm${s}`], on: 'chest', joint: `upperArm${s}`, cone: 1.55, twist: 0.8, side: k }, { n: `foreArm${s}`, from: `foreArm${s}`, to: `hand${s}`, r: 0.043, more: 0.1, kg: 1.8, with: [`foreArm${s}`, `hand${s}`, `fingers${s}`], on: `upperArm${s}`, joint: `foreArm${s}`, hinge: UP, min: k > 0 ? -2.3 : -0.03, max: k > 0 ? 0.03 : 2.3 },
    { n: `thigh${s}`, from: `thigh${s}`, to: `shin${s}`, r: 0.075, kg: 8.5, with: [`thigh${s}`], on: 'hips', joint: `thigh${s}`, cone: 1.05, twist: 0.35 }, { n: `shin${s}`, from: `shin${s}`, to: `foot${s}`, r: 0.055, more: 0.04, kg: 4.5, with: [`shin${s}`, `foot${s}`], on: `thigh${s}`, joint: `shin${s}`, hinge: X, min: -0.03, max: 2.3 }]; })];
export const SLOTS = 4;
const m = new M(), m2 = new M(), q = new Q(), q2 = new Q(), v = new V(), v2 = new V();
export class Ragdoll {
  /** f: the fall it belongs to { pos, yaw, vx, vz, vy, tall }. who: the crowd's table of bones { bones, data, count, rest, k }. frame: the pose to begin from. slot: the row of the table to write into. */
  constructor(world, f, who, frame, slot) {
    this.world = world; this.f = f; this.who = who; this.slot = slot; this.s = f.tall ?? 1; this.yaw = f.from?.yaw ?? f.yaw; this.org = new V(f.pos.x, f.pos.y, f.pos.z); this.parts = {}; this.joints = []; this.t = 0; this.still = 0; this.low = false; this.done = false; const J = world.J, turn = new Q().setFromAxisAngle(UP, this.yaw), k = who.k, rest = (n) => who.rest[n], G = this.org.clone(); this.G = G;
    const speed = Math.hypot(f.vx, f.vz), spin = [f.vz * 0.35, 0, -f.vx * 0.35];
    for (const [i, P] of PARTS.entries()) {
      const c = new V(), lie = new Q(); let shape; if (P.from) { const a = rest(P.from), b = rest(P.to), d = b.clone().sub(a), l = d.length() + (P.more ?? 0) * k; d.normalize(); c.copy(a).addScaledVector(d, l / 2); lie.setFromUnitVectors(UP, d); shape = world.shape('capsule', Math.max(0.02, (l / 2 - P.r * k) * this.s), P.r * k * this.s); } else { c.copy(rest(P.at)); c.y += P.up * k; shape = P.box ? world.shape('box', ...P.box.map((n) => n * k * this.s)) : world.shape('ball', P.ball * k * this.s); }
      m.fromArray(who.data, (frame * who.count + who.bones[P.with[0]]) * 16); m2.extractRotation(m); const R = new Q().setFromRotationMatrix(m2).premultiply(turn), at = c.clone().applyMatrix4(m).multiplyScalar(this.s).applyQuaternion(turn).add(G); at.y += 0.02; const B = R.clone().multiply(lie), low = /thigh|shin/.test(P.n) ? 1.12 : P.n === 'hips' ? 1 : 0.8;
      const b = world.body({ shape, pos: at.toArray(), rot: B.toArray(), layer: LAYER.rag, type: 'loose', mass: P.kg, friction: 0.85, bounce: 0.02, drag: 0.08, spinDrag: 0.55, awake: true, swift: speed > 12, vel: [f.vx * low, (f.vy ?? 0) * (0.8 + 0.3 * low), f.vz * low], spin: spin.map((n) => n * (0.7 + ((i * 7) % 5) * 0.12)) }); this.parts[P.n] = { P, b, c, back: lie.clone().invert(), R, at, pose: { x: at.x, y: at.y, z: at.z, q: B.toArray() } };
    }
    const put = (o, a) => { o.Set(a.x, a.y, a.z); }, axis = (o, a, R) => { v.copy(a).applyQuaternion(R); o.Set(v.x, v.y, v.z); };
    for (const { P, b, c, R, at } of Object.values(this.parts)) {
      if (!P.on) continue; const O = this.parts[P.on], where = rest(P.joint).clone().sub(c).multiplyScalar(this.s).applyQuaternion(R).add(at); let S; if (P.hinge) { S = new J.HingeConstraintSettings(); S.mSpace = J.EConstraintSpace_WorldSpace; put(S.mPoint1, where); put(S.mPoint2, where); const N = P.hinge === X ? Z : Z; axis(S.mHingeAxis1, P.hinge, O.R); axis(S.mHingeAxis2, P.hinge, R); axis(S.mNormalAxis1, N, O.R); axis(S.mNormalAxis2, N, R); S.mLimitsMin = P.min; S.mLimitsMax = P.max; S.mMaxFrictionTorque = 1.5; }
      else { S = new J.SwingTwistConstraintSettings(); S.mSpace = J.EConstraintSpace_WorldSpace; put(S.mPosition1, where); put(S.mPosition2, where); const T = P.from ? v2.copy(rest(P.to)).sub(rest(P.from)).normalize().clone() : UP; axis(S.mTwistAxis1, T, O.R); axis(S.mTwistAxis2, T, R); axis(S.mPlaneAxis1, Z, O.R); axis(S.mPlaneAxis2, Z, R); S.mNormalHalfConeAngle = S.mPlaneHalfConeAngle = P.cone; S.mTwistMinAngle = -P.twist; S.mTwistMaxAngle = P.twist; S.mMaxFrictionTorque = P.n === 'chest' ? 9 : 3; }
      const j = S.Create(O.b.b, b.b); world.sys.AddConstraint(j); this.joints.push(j); J.destroy(S);
    }
    this.write();
  }
  get hips() { return this.parts.hips.pose; }
  /** Pieces to where the physics has them; the fall goes where the hips go. floor(x, z, y): the ground under them. */
  update(dt, floor) {
    if (this.done) return; this.t += dt; let fast = 0; for (const p of Object.values(this.parts)) { this.world.read(p.b, p.pose); const s = this.world.speed(p.b, [0, 0, 0]); fast = Math.max(fast, Math.hypot(...s)); } const h = this.hips, f = this.f, g = floor(h.x, h.z, h.y); f.pos.x = h.x; f.pos.z = h.z; f.pos.y = g; if (!this.low && this.t > 0.12 && h.y - g < 0.34 * this.s) this.low = true; this.org.set(h.x, g, h.z); this.still = fast < 0.16 ? this.still + dt : 0; this.write(); if (this.low && (this.still > 0.7 || this.t > 9)) this.freeze();
  }
  /** Every bone, in the frame of the figure as the crowd draws it: its place, which way it faces, its size. */
  write() {
    const W = this.who, back = q2.setFromAxisAngle(UP, -this.yaw); for (const { P, c, back: lie, pose } of Object.values(this.parts)) { q.fromArray(pose.q).multiply(lie).premultiply(back); v.set(pose.x, pose.y, pose.z).sub(this.org).applyQuaternion(back).divideScalar(this.s); m.makeRotationFromQuaternion(q); v2.copy(c).applyQuaternion(q); m.setPosition(v.x - v2.x, v.y - v2.y, v.z - v2.z); for (const n of P.with) m.toArray(W.data, (this.slot * W.count + W.bones[n]) * 16); } W.dirty = true;
  }
  /** They are lying still. The bones stay as they are; the pieces are given back. */
  freeze() { if (this.done) return; this.done = true; for (const j of this.joints) this.world.sys.RemoveConstraint(j); this.joints.length = 0; for (const p of Object.values(this.parts)) this.world.free(p.b); }
  /** On their back or on their face, and which way they lie: from here on the ordinary getting up takes over. */
  rise() { this.freeze(); const h = this.hips, d = this.parts.head.pose, A = Math.atan2(d.x - h.x, d.z - h.z), c = this.parts.chest, front = v.copy(Z).applyQuaternion(q.fromArray(c.pose.q).multiply(c.back)).y < 0; this.front = front; this.yaw = front ? A : A + Math.PI; this.write(); return { front, yaw: this.yaw }; }
  blast(x, y, z, R) { if (this.done) return; for (const p of Object.values(this.parts)) { const a = p.pose, d = Math.hypot(a.x - x, a.y - y, a.z - z) || 0.1; if (d < R) { const k = 7 * (1 - d / R); this.world.push(p.b.id, [((a.x - x) / d) * k, 2 + k * 0.4, ((a.z - z) / d) * k]); } } }
  free() { this.freeze(); this.gone = true; }
}
