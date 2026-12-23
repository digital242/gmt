// Procedural animation. Every person shares one skeleton layout whose rest pose is a T facing +Z, so the same code walks a
// baby, a grown man or a grandmother. Feet follow planted paths and legs are solved to reach them, so nobody skates.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../core/math.js';

const { Vector3: V, Quaternion: Q, Matrix4: M, Euler: E } = THREE, TAU = Math.PI * 2;
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', upperArmR: 'chest', foreArmL: 'upperArmL', foreArmR: 'upperArmR', handL: 'foreArmL', handR: 'foreArmR', fingersL: 'handL', fingersR: 'handR', thighL: 'hips', thighR: 'hips', shinL: 'thighL', shinR: 'thighR', footL: 'shinL', footR: 'shinR' };
const NAMES = ['hips', ...Object.keys(PARENT)], m = new M(), m2 = new M(), e = new E();
const frac = (v) => v - Math.floor(v);
const basis = (d, pole, o) => { const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return o.makeBasis(d, p, new V().crossVectors(d, p)); };

export class Rig {
  constructor(root) {
    this.root = root; this.bone = {}; this.rest = {}; this.q = {}; this.from = {}; this.out = {};
    for (const n of NAMES) { const b = root.getObjectByName(n); this.bone[n] = b; this.rest[n] = b.position.clone(); this.q[n] = new Q(); this.from[n] = new Q(); this.out[n] = new Q(); }
    this.hip = new V(); this.fromHip = new V(); this.outHip = this.rest.hips.clone();
    this.L1 = this.rest.shinL.length(); this.L2 = this.rest.footL.length(); this.A1 = this.rest.foreArmL.length(); this.A2 = this.rest.handL.length();
    const legTop = this.rest.hips.y + this.rest.thighL.y; this.ankle = legTop - this.L1 - this.L2; this.k = (this.L1 + this.L2) / 0.84; this.size = this.rest.hips.y;
    this.phase = 0; this.time = Math.random() * 20; this.mode = ''; this.blend = 1; this.footY = { L: 0, R: 0 }; this.lean = 0; this.look = 0; this.step = 0;
  }
  set(n, x, y = 0, z = 0) { this.q[n].setFromEuler(e.set(x, y, z)); }
  modelQ(n) { const o = this.q[n].clone(); for (let p = PARENT[n]; p; p = PARENT[p]) o.premultiply(this.q[p]); return o; }
  modelP(n) { const o = new V(); for (let c = n; c !== 'hips'; c = PARENT[c]) o.add(this.rest[c]).applyQuaternion(this.q[PARENT[c]]); return o.add(this.hip); }

  /** Aim a limb's two bones so its end lands on `target`, bending towards `pole`. */
  reach(a, b, target, pole, l1, l2, d0, p0) {
    const o = this.modelP(a), d = target.clone().sub(o), dist = clamp(d.length(), Math.abs(l1 - l2) + 0.004, (l1 + l2) * 0.998); d.normalize();
    const ca = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const u = d.clone().multiplyScalar(ca).addScaledVector(p, Math.sqrt(1 - ca * ca)), knee = o.clone().addScaledVector(u, l1), w = o.addScaledVector(d, dist).sub(knee).normalize();
    this.aim(a, u, pole, d0, p0); this.aim(b, w, pole, d0, p0);
  }
  aim(n, dir, pole, d0, p0) { basis(dir, pole, m).multiply(basis(d0, p0, m2).transpose()); this.q[n].setFromRotationMatrix(m).premultiply(this.modelQ(PARENT[n]).invert()); }
  leg(s, target, pitch = 0, out = 0.08) { const S = s === 'L' ? 1 : -1; this.reach('thigh' + s, 'shin' + s, target, new V(S * out, 0.1, 1), this.L1, this.L2, new V(0, -1, 0), new V(0, 0, 1)); this.q['foot' + s].setFromEuler(e.set(pitch, S * out, 0)).premultiply(this.modelQ('shin' + s).invert()); }
  arm(s, target, pole) { const S = s === 'L' ? 1 : -1; this.reach('upperArm' + s, 'foreArm' + s, target, pole, this.A1, this.A2, new V(S, 0, 0), new V(0, 0, -1)); }
  hang(s, swing, out, bend, twist = 0) { const S = s === 'L' ? 1 : -1; this.set('upperArm' + s, swing, S * twist, -S * (1.42 - out)); this.set('foreArm' + s, 0, -S * bend, 0); this.set('hand' + s, 0, 0, -S * 0.08); this.set('fingers' + s, 0, 0, -S * (0.62 + bend * 0.5)); }

  // ------------------------------------------------------------------ poses
  stand(c) {
    const t = this.time, k = this.k, br = Math.sin(t * 1.5), sway = Math.sin(t * 0.45), drop = 0.012 * k + (c.crouch ?? 0) * 0.3 * k;
    this.hip.copy(this.rest.hips); this.hip.y -= drop - Math.min(0, this.footY.L, this.footY.R); this.hip.x += sway * 0.016 * k; this.set('hips', (c.crouch ?? 0) * 0.35, 0, sway * 0.02);
    this.set('spine', 0.02, 0, -sway * 0.025); this.set('chest', br * 0.013, this.look * 0.25, 0); this.set('neck', 0.02, this.look * 0.35, 0); this.set('head', -(c.crouch ?? 0) * 0.3 + Math.sin(t * 0.6) * 0.03, this.look * 0.4, 0);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.leg(s, new V(this.rest['thigh' + s].x + S * 0.03 * k, this.ankle + this.footY[s], (S * 0.05 - 0.01) * k), 0, 0.16); this.hang(s, 0.03 + S * 0.02, 0.1 + br * 0.008 + (c.crouch ?? 0) * 0.4, 0.22, 0.12); }
  }
  walk(c) {
    const k = this.k, v = c.speed / Math.sqrt(k), run = smooth(2.0, 3.6, v), fast = smooth(3.9, 6.6, v), tod = c.toddle ? 1 : 0, s0 = tod ? 0.56 : lerp(0.62, 0.36, run) - fast * 0.07, T = tod ? 0.31 : lerp(lerp(1.35, 0.98, smooth(0.5, 1.7, v)), 0.66, run) * Math.sqrt(k) - fast * 0.08;
    this.phase += c.dt / T; const A = Math.min(c.speed * s0 * T * 0.5, (this.L1 + this.L2) * 0.62), f = this.phase, sw = Math.sin(f * TAU), amp = smooth(0, 1.4, v), lift = (lerp(0.07, 0.2, run) + fast * 0.12) * k * amp;
    const bob = Math.cos(f * 2 * TAU + (run > 0.5 ? 1.2 : 0.4)); this.hip.copy(this.rest.hips); this.hip.y += (-lerp(0.028, 0.06, run) + bob * lerp(0.014, 0.034, run)) * k * amp - 0.01 * k + Math.min(0, this.footY.L, this.footY.R); this.hip.x += sw * -0.018 * k * (1 + tod);
    const lean = 0.03 + run * 0.13 + fast * 0.13; this.set('hips', lean * 0.55, sw * 0.1 * amp, sw * (0.035 + tod * 0.09) + this.lean * 0.5);
    this.set('spine', lean * 0.5, -sw * 0.08 * amp, -sw * 0.025 + this.lean * 0.25); this.set('chest', lean * 0.2, -sw * 0.13 * amp, 0); this.set('neck', -lean * 0.4, sw * 0.05, 0); this.set('head', -lean * 0.5, sw * 0.05 + this.look * 0.5, -sw * tod * 0.06);
    for (const s of ['L', 'R']) {
      const S = s === 'L' ? 1 : -1, p = frac(f + (S > 0 ? 0 : 0.5)), x = this.rest['thigh' + s].x * lerp(0.8, 0.45, run) + S * tod * 0.03; let z, y = 0, pitch;
      if (p < s0) { const u = p / s0; z = lerp(A, -A, u); pitch = u < 0.2 ? lerp(-0.28, 0, u / 0.2) * (1 - run) : smooth(0.6, 1, u) * lerp(0.55, 0.75, run); }
      else { const u = (p - s0) / (1 - s0); z = lerp(-A, A, smooth(0, 1, u)); y = Math.sin(Math.PI * Math.pow(u, 0.8)) * lift; pitch = lerp(lerp(0.55, 1.0, run), -0.28 * (1 - run), smooth(0.1, 0.9, u)); }
      this.leg(s, new V(x, this.ankle + y + Math.max(0, Math.sin(pitch)) * 0.12 * k + this.footY[s], z - 0.02 * k), pitch, 0.06);
      const step = p < c.dt / T; if (step && c.onStep) c.onStep(c.speed);
      if (tod) this.hang(s, -0.6 + sw * 0.15, 1.25 + Math.sin(this.time * 9 + S) * 0.12, 0.7); else this.hang(s, S * sw * lerp(0.42, 0.85, run) * amp - run * 0.12, 0.14 + run * 0.08, lerp(0.3, 1.45, run) + S * sw * -0.2, run * 0.25);
    }
  }
  air(c) {
    const k = this.k, up = clamp(c.vy / 5, -1, 1), g = smooth(0.4, -0.8, up); this.hip.copy(this.rest.hips); this.set('hips', 0.12 + (1 - g) * 0.1, 0, 0); this.set('spine', 0.12, 0, 0); this.set('chest', 0.05, 0, 0); this.set('neck', 0, 0, 0); this.set('head', g * 0.22 - 0.1, 0, 0);
    const R = this.L1 + this.L2, top = this.hip.y + this.rest.thighL.y; this.leg('L', new V(0.09 * k, top - R * lerp(0.66, 0.86, g), lerp(0.24, 0.16, g) * k), 0.45, 0.08); this.leg('R', new V(-0.09 * k, top - R * lerp(0.88, 0.8, g), lerp(-0.26, -0.12, g) * k), 0.7, 0.08);
    const flap = Math.sin(this.time * 11) * 0.07 * g; this.hang('L', lerp(-0.9, -0.3, g), lerp(0.35, 1.05, g) + flap, 0.7); this.hang('R', lerp(0.5, -0.2, g), lerp(0.35, 1.05, g) - flap, 0.75);
  }
  crawl(c) {
    const T = 0.62 - Math.min(0.24, c.speed * 0.22), mv = smooth(0.02, 0.35, c.speed), H = this.size; this.phase += mv > 0.01 ? c.dt / T : 0; const f = this.phase, A = Math.min(c.speed * 0.6 * T * 0.5, H * 0.36), sw = Math.sin(f * TAU);
    this.hip.set(sw * 0.02 * H * mv, this.L1 + H * 0.1 + Math.abs(sw) * 0.012 * H, -H * 0.42); this.set('hips', 1.22, 0, 0); this.q.hips.multiply(new Q().setFromEuler(e.set(0, sw * -0.09 * mv, sw * 0.08 * mv)));
    this.set('spine', 0.16, 0, sw * 0.08 * mv); this.set('chest', 0.04, 0, -sw * 0.05 * mv); this.set('neck', -0.5, 0, this.look * -0.3); this.set('head', -0.55 + Math.sin(this.time * 1.7) * 0.05, this.look * 0.3, this.look * -0.35);
    for (const s of ['L', 'R']) {
      const S = s === 'L' ? 1 : -1, path = (off) => { const p = frac(f + off); if (p < 0.6) return [lerp(A, -A, p / 0.6), 0, p]; const u = (p - 0.6) / 0.4; return [lerp(-A, A, smooth(0, 1, u)), Math.sin(u * Math.PI) * 0.09 * H * mv, p]; };
      const [kz, ky, kp] = path(S > 0 ? 0 : 0.5), hipJ = this.modelP('thigh' + s), knee = new V(hipJ.x * 1.25, 0.045 * H + ky * 0.4, hipJ.z + kz + 0.03 * H); this.aim('thigh' + s, knee.sub(hipJ).normalize(), new V(0, 0.2, 1), new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, new V(S * -0.1, 0.05 + ky * 2, -1).normalize(), new V(0, -1, 0.1), new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, 0.95, 0, 0);
      const [hz, hy] = path(S > 0 ? 0.5 : 0), sh = this.modelP('upperArm' + s); this.arm(s, new V(sh.x * 1.2, 0.07 * H + hy, sh.z + hz + 0.06 * H), new V(S * 0.8, 0.1, -0.7)); this.q['hand' + s].setFromEuler(e.set(0, -S * 1.35, 0)).premultiply(this.modelQ('foreArm' + s).invert()); this.set('fingers' + s, 0, 0, -S * 0.1);
      if (kp < c.dt / T && c.onStep && mv > 0.3) c.onStep(0.5);
    }
  }
  sit() {
    const H = this.size, t = this.time, r = Math.sin(t * 1.3) * 0.05; this.hip.set(0, H * 0.27, -H * 0.12); this.set('hips', -0.06, 0, r * 0.5); this.set('spine', 0.14, 0, -r * 0.4); this.set('chest', 0.08, this.look * 0.2, 0); this.set('neck', -0.02, this.look * 0.4, 0); this.set('head', Math.sin(t * 0.8) * 0.1 - 0.1, this.look * 0.6, Math.sin(t * 0.55) * 0.1);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.aim('thigh' + s, new V(S * 0.5, -0.1, 1).normalize(), new V(S * 0.5, 1, 0), new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, new V(S * -0.12, -0.22 + Math.max(0, Math.sin(t * 2 + S)) * 0.1, 1).normalize(), new V(S * 0.4, 1, 0), new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, -0.25, 0, 0); const sh = this.modelP('upperArm' + s), w = Math.max(0, Math.sin(t * 0.7 + (S > 0 ? 0 : 2))) * 0.18; this.arm(s, new V(sh.x * 0.95, H * (0.42 + w), H * 0.42), new V(S, -0.3, -0.5)); this.set('hand' + s, 0, 0, -S * 0.2); this.set('fingers' + s, 0, 0, -S * 0.5); }
  }

  /** c: { dt, mode, speed, vy, crouch, toddle, lean, look, onStep, ground(x, z) -> height relative to the feet } */
  update(c) {
    this.time += c.dt; if (c.mode !== this.mode) { this.mode = c.mode; this.blend = this.started ? 0 : 1; this.started = true; for (const n of NAMES) this.from[n].copy(this.out[n]); this.fromHip.copy(this.outHip); }
    this.blend = Math.min(1, this.blend + c.dt / (c.mode === 'air' ? 0.14 : 0.24)); this.lean += ((c.lean ?? 0) - this.lean) * damp(8, c.dt); this.look += ((c.look ?? 0) - this.look) * damp(4, c.dt);
    for (const s of ['L', 'R']) { const y = c.ground && (c.mode === 'stand' || c.mode === 'walk') ? clamp(c.ground(this.rest['thigh' + s].x, c.mode === 'stand' ? 0 : 0.02), -0.3, 0.3) : 0; this.footY[s] += (y - this.footY[s]) * damp(14, c.dt); }
    this[c.mode](c); const w = smooth(0, 1, this.blend);
    for (const n of NAMES) { this.out[n].copy(this.from[n]).slerp(this.q[n], w); this.bone[n].quaternion.copy(this.out[n]); } this.outHip.lerpVectors(this.fromHip, this.hip, w); this.bone.hips.position.copy(this.outHip);
  }
  world(n, o = new V()) { return this.bone[n].getWorldPosition(o); }
}
