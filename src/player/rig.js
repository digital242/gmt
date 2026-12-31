// Procedural animation. Every person shares one skeleton layout whose rest pose is a T facing +Z, so the same code walks a
// baby, a grown man or a grandmother. Feet follow planted paths and legs are solved to reach them, so nobody skates.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../core/math.js';
import { SIZE, sample } from './stances.js';

const { Vector3: V, Quaternion: Q, Matrix4: M, Euler: E } = THREE, TAU = Math.PI * 2;
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', upperArmR: 'chest', foreArmL: 'upperArmL', foreArmR: 'upperArmR', handL: 'foreArmL', handR: 'foreArmR', fingersL: 'handL', fingersR: 'handR', thighL: 'hips', thighR: 'hips', shinL: 'thighL', shinR: 'thighR', footL: 'shinL', footR: 'shinR' };
const NAMES = ['hips', ...Object.keys(PARENT)], m = new M(), m2 = new M(), e = new E();
const frac = (v) => v - Math.floor(v);
const basis = (d, pole, o) => { const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return o.makeBasis(d, p, new V().crossVectors(d, p)); };

const PRON = 1.0;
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
  /** An arm left to itself: the palm turns to the thigh. */
  hang(s, swing, out, bend, twist = 0) { const S = s === 'L' ? 1 : -1; this.set('upperArm' + s, swing, S * twist, -S * (1.42 - out)); this.set('foreArm' + s, PRON * 0.5, -S * bend, 0); this.set('hand' + s, PRON * 0.55, 0, -S * 0.08); this.set('fingers' + s, 0, 0, -S * (0.78 + bend * 0.5)); }

  // ------------------------------------------------------------------ poses
  stand(c) {
    const t = this.time, k = this.k, br = Math.sin(t * 1.5), sway = Math.sin(t * 0.45), drop = 0.012 * k + (c.crouch ?? 0) * 0.3 * k;
    this.hip.copy(this.rest.hips); this.hip.y -= drop - Math.min(0, this.footY.L, this.footY.R); this.hip.x += sway * 0.016 * k; this.set('hips', (c.crouch ?? 0) * 0.35, 0, sway * 0.02);
    this.set('spine', 0.02, 0, -sway * 0.025); this.set('chest', br * 0.013, this.look * 0.25, 0); this.set('neck', 0.02, this.look * 0.35, 0); this.set('head', -(c.crouch ?? 0) * 0.3 + Math.sin(t * 0.6) * 0.03, this.look * 0.4, 0);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.leg(s, new V(this.rest['thigh' + s].x + S * 0.03 * k, this.ankle + this.footY[s], (S * 0.05 - 0.01) * k), 0, 0.16); this.hang(s, 0.03 + S * 0.02, 0.055 + br * 0.008 + (c.crouch ?? 0) * 0.4, 0.22, 0.12); }
  }
  /** One foot at p (0..1, from the moment its heel comes down). Walking: heel, flat, over the ball of the foot, a low swing with the knee in front, heel
   *  again. Running: flat almost at once, a long push, the heel up behind, the knee through, and a moment in which nothing touches the ground. */
  #foot(p, s0, A, k, run, fast, lift) {
    const ball = 0.13 * k, heel = 0.05 * k, off = lerp(0.95, 1.05, run), at = -0.1 * A * run - 0.085 * k * (1 - run) * lift, plant = (z, a) => (a > 0 ? { z: z + ball * (1 - Math.cos(a)) + this.ankle * Math.sin(a), y: this.ankle * Math.cos(a) + ball * Math.sin(a) } : { z: z + this.ankle * Math.sin(a), y: this.ankle * Math.cos(a) - heel * Math.sin(a) }), strike = lerp(-0.36, -0.1, run), last = plant(at - A, off * lift), first = plant(at + A, strike * lift);
    if (p < s0) { const u = p / s0, a = (u < 0.16 ? lerp(strike, 0, smooth(0, 0.16, u)) : off * smooth(lerp(0.5, 0.42, run), 1, u) ** 1.25) * lift; return { ...plant(at + lerp(A, -A, u), a), a, down: true }; }
    const u = (p - s0) / (1 - s0), kick = lerp(0.17, 0.4 + fast * 0.16, run) * k, pass = lerp(0.115, 0.36 + fast * 0.12, run) * k, reach = lerp(0.075, 0.26 + fast * 0.08, run) * k, K = [[0, last.z, last.y, off], [0.26, at - A * lerp(0.62, 0.92, run), kick, lerp(1.05, 1.5, run)], [0.52, at + A * lerp(0.16, -0.02, run), pass, lerp(0.5, 1.15, run)], [0.78, at + A * lerp(0.86, 0.96, run), reach, lerp(-0.12, 0.25, run)], [1, first.z, first.y, strike]]; let i = 0; while (i < 3 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], t = (u - a[0]) / h, o = K[i - 1], q = K[i + 2], V3 = -2 * A * ((1 - s0) / s0), R = [0, 0, 0, 0];
    for (let n = 1; n < 4; n++) { const m0 = o ? (b[n] - o[n]) / (b[0] - o[0]) : n === 1 ? V3 : (b[n] - a[n]) / h, m1 = q ? (q[n] - a[n]) / (q[0] - a[0]) : n === 1 ? V3 : (b[n] - a[n]) / h; R[n] = (2 * t ** 3 - 3 * t * t + 1) * a[n] + (t ** 3 - 2 * t * t + t) * h * m0 + (3 * t * t - 2 * t ** 3) * b[n] + (t ** 3 - t * t) * h * m1; }
    return { z: R[1], y: Math.max(this.ankle, lerp(this.ankle, R[2], lift)), a: R[3] * lift, down: false };
  }
  /** The two legs of a stride are half a cycle apart; arms and shoulders go against them, the hips with them. The body is lowest just after a heel comes
   *  down and highest when it leaves the ground. */
  walk(c) {
    if (c.toddle) return this.#toddle(c); const k = this.k, low = c.low ?? 0;
    // The gait follows a smoothed speed, so the stride length cannot jump under a planted foot
    // while he accelerates; the phase still advances by the ground actually covered, so the
    // planted foot moves backwards at exactly ground speed. At a sprint the legs cannot reach
    // the stride that speed asks for: rather than slide, the stride quickens until it fits.
    this.gaitV = this.gaitV === undefined ? c.speed : this.gaitV + (c.speed - this.gaitV) * damp(7, c.dt);
    const ve = Math.max(0.05, this.gaitV), v = ve / Math.sqrt(k), run = smooth(2.0, 3.4, v), fast = smooth(3.9, 6.6, v), s0 = lerp(0.585, 0.37, run) - fast * 0.08;
    const reach = (this.L1 + this.L2) * 0.62; let T = lerp(lerp(1.35, 0.95, smooth(0.5, 1.6, v)), 0.68, run) * Math.sqrt(k) - fast * 0.09;
    T = Math.min(T, (2 * reach) / (ve * s0));
    const step = (c.speed * c.dt) / (ve * T); this.phase += step;
    // The stride points the way he is actually travelling, not only the way he faces: turning,
    // strafing and backing up no longer drag the feet sideways through the ground.
    const dirL = Math.hypot(c.vx ?? 0, c.vz ?? 1) || 1, dirX = (c.vx ?? 0) / dirL, dirZ = (c.vz ?? 1) / dirL;
    const f = this.phase, amp = smooth(0, 1.2, v), A = Math.min(ve * s0 * T * 0.5, reach), sw = Math.sin(f * TAU), cw = Math.cos(f * TAU), late = Math.cos((f - 0.07) * TAU), F = {}, base = this.rest.hips.y + Math.min(0, this.footY.L, this.footY.R), deep = lerp(0.08, 0.15, run), bob = -Math.cos((f - deep) * 2 * TAU); for (const s of ['L', 'R']) F[s] = this.#foot(frac(f + (s === 'L' ? 0 : 0.5)), s0, A, k, run, fast, amp);
    let y = base - (0.004 + lerp(0.012, 0.055, run) * amp) * k + bob * lerp(0.023, 0.05 - fast * 0.012, run) * k * amp - low * 0.34 * k; const len = (this.L1 + this.L2) * 0.992, top = this.rest.thighL.y; for (const s of ['L', 'R']) if (F[s].down) y = Math.min(y, F[s].y + this.footY[s] + Math.sqrt(Math.max(0.01, len * len - F[s].z ** 2)) - top); /* a leg is only so long: with both feet far apart the body comes down between them */
    this.hipY = this.mode === 'walk' && this.hipY !== undefined && this.blend > 0.99 ? this.hipY + (y - this.hipY) * damp(38, c.dt) : y; const sway = sw * lerp(0.027, 0.01, run) * k * amp; this.hip.set(this.rest.hips.x + sway * dirZ, Math.min(this.hipY, y + 0.012 * k), this.rest.hips.z - sway * dirX - low * 0.1 * k);
    const lean = (0.025 + run * 0.17 + fast * 0.2) * Math.max(-0.4, dirZ), dip = bob * -0.03 * run; this.set('hips', lean * 0.55 + low * 0.5, -cw * lerp(0.11, 0.17, run) * amp, sw * lerp(0.05, 0.035, run) * amp + this.lean * 0.5); this.set('spine', lean * 0.5 + low * 0.32 + dip, cw * lerp(0.09, 0.15, run) * amp, -sw * 0.04 * amp + this.lean * 0.25); this.set('chest', lean * 0.2 + dip, cw * lerp(0.12, 0.22, run) * amp, -sw * 0.012 * amp); this.set('neck', -lean * 0.45 - low * 0.3 - dip, -cw * 0.06 * amp, 0); this.set('head', -lean * 0.55 - low * 0.42 - dip * 0.8, -cw * lerp(0.05, 0.13, run) * amp + this.look * 0.5, 0);
    for (const s of ['L', 'R']) {
      const S = s === 'L' ? 1 : -1, q = F[s], x = this.rest['thigh' + s].x * lerp(0.72, 0.4, run);
      // The ground under this foot, where it actually lands, and its slope along the stride:
      // a foot planted uphill sits higher and toes-up, instead of floating or digging in.
      let gy = this.footY[s], pitch = q.a;
      if (c.ground) { const at = (d) => clamp(c.ground(x + dirX * (q.z + d), dirZ * (q.z + d)), -0.35, 0.35); this.groundY ??= { L: 0, R: 0 }; this.groundY[s] += (at(0) - this.groundY[s]) * damp(18, c.dt); gy = this.groundY[s]; if (q.down) pitch -= Math.atan2(at(0.13) - at(-0.13), 0.26); }
      this.leg(s, new V(x + dirX * q.z, q.y + gy, dirZ * q.z), pitch, 0.05); if (frac(f + (S > 0 ? 0 : 0.5)) < step && c.onStep) c.onStep(c.speed);
      const g = S * cw, l = S * late; this.hang(s, g * (lerp(0.52, 0.82, run) + fast * 0.24) * amp - lerp(0.06, 0.2, run) * amp, lerp(0.12, 0.2, run), lerp(0.24, 1.5, run) - l * lerp(0.2, 0.32, run) * amp, run * 0.3 - g * run * 0.18);
    }
  }
  #toddle(c) {
    const k = this.k, v = c.speed / Math.sqrt(k), s0 = 0.56, T = 0.31 * Math.sqrt(k); this.phase += c.dt / T; const A = Math.min(c.speed * s0 * T * 0.5, (this.L1 + this.L2) * 0.62), f = this.phase, sw = Math.sin(f * TAU), amp = smooth(0, 1.4, v), lift = 0.07 * k * amp, bob = Math.cos(f * 2 * TAU + 0.4); this.hip.copy(this.rest.hips); this.hip.y += (-0.028 + bob * 0.014) * k * amp - 0.01 * k + Math.min(0, this.footY.L, this.footY.R); this.hip.x += sw * 0.03 * k; this.set('hips', 0.017, -Math.cos(f * TAU) * 0.1 * amp, sw * 0.12); this.set('spine', 0.015, 0, -sw * 0.03); this.set('chest', 0.006, 0, -sw * 0.03); this.set('neck', 0, 0, 0); this.set('head', 0, this.look * 0.5, -sw * 0.06);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1, p = frac(f + (S > 0 ? 0 : 0.5)), x = this.rest['thigh' + s].x * 0.8 + S * 0.03; let z, y = 0; if (p < s0) z = lerp(A, -A, p / s0); else { const u = (p - s0) / (1 - s0); z = lerp(-A, A, smooth(0, 1, u)); y = Math.sin(Math.PI * u) * lift; } this.leg(s, new V(x, this.ankle + y + this.footY[s], z - 0.02 * k), 0, 0.06); if (p < c.dt / T && c.onStep) c.onStep(c.speed); this.hang(s, -0.6 + sw * 0.15, 1.25 + Math.sin(this.time * 9 + S) * 0.12, 0.7); }
  }
  /** Sitting down, in four pictures: standing with the hands behind him; the hips go back and the chest comes forward; bent right over as he touches the
   *  seat; and up straight. c.t: 0..1. c.high, c.back: where the seat is, from his feet. Backwards it is getting up. */
  perch(c) {
    const k = this.k, t = c.t, br = Math.sin(this.time * 1.4) * 0.008, go = smooth(0.08, 0.68, t), bow = smooth(0.04, 0.58, t) - smooth(0.66, 1, t), top = this.rest.hips.y - 0.012 * k, seat = c.high + 0.085 * k, low = Math.min(top, seat); this.hip.set(this.rest.hips.x, lerp(top, low, go ** 1.35) + br * 0.3, -c.back * smooth(0.02, 0.62, t));
    this.set('hips', bow * 0.62 - smooth(0.7, 1, t) * 0.1, 0, 0); this.set('spine', bow * 0.42 + smooth(0.7, 1, t) * 0.12 + br, 0, 0); this.set('chest', bow * 0.22 + br, this.look * 0.25, 0); this.set('neck', -bow * 0.35, this.look * 0.35, 0); this.set('head', -bow * 0.42 + Math.sin(this.time * 0.6) * 0.03, this.look * 0.45, 0);
    for (const s of ['L', 'R']) {
      const S = s === 'L' ? 1 : -1; this.leg(s, new V(this.rest['thigh' + s].x + S * 0.035 * k, this.ankle + this.footY[s], (S > 0 ? 0.03 : 0.1) * k * go - 0.01 * k), 0, 0.14 + go * 0.05); const hold = smooth(0.12, 0.45, t), rest = smooth(1.4, 2.4, c.sat ?? 0) * (1 - (c.up ? 1 : 0)); if (hold < 0.02) { this.hang(s, 0.12, 0.12, 0.25, 0.1); continue; }
      this.hang(s, 0.12, 0.12, 0.25, 0.1); const free = {}; for (const n of ['upperArm', 'foreArm', 'hand']) free[n] = this.q[n + s].clone(); const sh = this.modelP('upperArm' + s), edge = new V(S * 0.235 * k, Math.min(c.high + 0.045 * k, sh.y - 0.2 * k), Math.min(-c.back + 0.1 * k, -0.02)), knee = new V(S * 0.115 * k, seat + 0.085 * k, -c.back + 0.34 * k), goal = edge.lerp(knee, rest), d = goal.clone().sub(sh), far = (this.A1 + this.A2) * 0.97; if (d.length() > far) goal.copy(sh).addScaledVector(d.normalize(), far);
      this.arm(s, goal, new V(S * 0.45, -0.1, -1)); this.q['hand' + s].setFromEuler(e.set(0.1, -S * (1.3 - rest * 0.2), -S * 0.15)).premultiply(this.modelQ('foreArm' + s).invert()); this.set('fingers' + s, 0, 0, -S * (0.25 + rest * 0.3)); for (const n of ['upperArm', 'foreArm', 'hand']) this.q[n + s].slerpQuaternions(free[n], this.q[n + s].clone(), hold);
    }
  }
  air(c) {
    const k = this.k, up = clamp(c.vy / 5, -1, 1), g = smooth(0.4, -0.8, up); this.hip.copy(this.rest.hips); this.set('hips', 0.12 + (1 - g) * 0.1, 0, 0); this.set('spine', 0.12, 0, 0); this.set('chest', 0.05, 0, 0); this.set('neck', 0, 0, 0); this.set('head', g * 0.22 - 0.1, 0, 0);
    const R = this.L1 + this.L2, top = this.hip.y + this.rest.thighL.y; const go = smooth(2, 5.5, c.speed ?? 0) * (1 - g * 0.7); this.leg('L', new V(0.09 * k, top - R * lerp(lerp(0.62, 0.5, go), 0.86, g), lerp(lerp(0.26, 0.42, go), 0.16, g) * k), 0.45, 0.08); this.leg('R', new V(-0.09 * k, top - R * lerp(lerp(0.88, 0.78, go), 0.8, g), lerp(lerp(-0.26, -0.6, go), -0.12, g) * k), 0.7 + go * 0.3, 0.08);
    const flap = Math.sin(this.time * 11) * 0.07 * g; this.hang('L', lerp(0.7, -0.3, g), lerp(0.75, 1.15, g) + flap, 0.6); this.hang('R', lerp(-1.3, -0.2, g), lerp(0.45, 1.15, g) - flap, 0.6);
  }
  // Hands on an edge. c.hold: { y, z } of the edge from the feet; c.shimmy -1..1 while shuffling sideways.
  #palm(s, yaw = 1.35, curl = 0.7) { const S = s === 'L' ? 1 : -1; this.q['hand' + s].setFromEuler(e.set(0, -S * yaw, 0)).premultiply(this.modelQ('foreArm' + s).invert()); this.set('fingers' + s, 0, 0, -S * curl); }
  cling(c) {
    const k = this.k, sh = c.shimmy ?? 0; this.phase += Math.abs(sh) * c.dt * 1.7; const w = Math.sin(this.phase * TAU) * Math.abs(sh), br = Math.sin(this.time * 1.6) * 0.01; this.hip.copy(this.rest.hips); this.hip.y += br - 0.02; this.hip.z = c.hold.z - 0.3; this.hip.x = w * 0.05;
    this.set('hips', 0.04, 0, w * 0.08); this.set('spine', -0.04, 0, -w * 0.05); this.set('chest', -0.06, 0, 0); this.set('neck', -0.16, this.look * 0.2, 0); this.set('head', -0.28, this.look * 0.4, 0);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.leg(s, new V(S * 0.11 * k, this.ankle + (S > 0 ? 0.3 : 0.13) * k + S * w * 0.05, c.hold.z - 0.12), 0.35, 0.3); this.arm(s, new V(S * (0.21 + S * w * 0.05) * k, c.hold.y - 0.02, c.hold.z - 0.05), new V(S * 0.7, -0.5, -0.5)); this.#palm(s); }
  }
  haul(c) { // c.t 0..1
    const k = this.k, t = c.t, up = smooth(0, 0.6, t), knee = Math.sin(clamp((t - 0.25) / 0.75, 0, 1) * Math.PI), bend = Math.sin(clamp((t - 0.1) / 0.9, 0, 1) * Math.PI); this.hip.copy(this.rest.hips); this.hip.y -= bend * 0.24 * k; this.hip.z = -0.06 * bend; this.set('hips', bend * 0.62, 0, 0); this.set('spine', bend * 0.3, 0, 0); this.set('chest', 0.05, 0, 0); this.set('neck', -bend * 0.2, 0, 0); this.set('head', -0.2 * (1 - t) - bend * 0.25, 0, 0);
    this.leg('L', new V(0.12 * k, this.ankle + knee * 0.42 * k, 0.1 + knee * 0.2), 0.2, 0.25); this.leg('R', new V(-0.11 * k, this.ankle + knee * 0.08 * k, 0.08 - knee * 0.22), 0.3 + knee * 0.5, 0.15);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; if (t < 0.8) { this.arm(s, new V(S * (0.21 + up * 0.08) * k, Math.max(c.hold.y, 0.12) - 0.01, clamp(c.hold.z, 0.05, 0.6)), new V(S * 0.8, 0.1 + up * 0.5, -0.7)); this.#palm(s, 1.35, 0.3); } else this.hang(s, -0.25, 0.3, 0.6); }
  }
  swim(c) { // the root is at the feet of an upright swimmer whose shoulders are at the surface; speed lays the body flat
    const k = this.k, m = smooth(0.2, 1.1, c.speed), p = lerp(0.14, 1.36, m) + clamp(-(c.vy ?? 0) * 0.22, -0.35, 0.4) * m, u = frac((this.phase += c.dt * lerp(0.62, 0.78 + c.speed * 0.09, m))), roll = Math.sin(u * TAU) * 0.05; this.hip.set(0, lerp(0.86, 1.22, m) * k + Math.sin(u * TAU) * 0.025, lerp(0, -0.34, m) * k);
    this.set('hips', p, 0, roll); this.set('spine', -0.04, 0, 0); this.set('chest', -0.08 * m, 0, 0); this.set('neck', -0.42 * m, this.look * 0.2, 0); this.set('head', -0.62 * m - 0.05, this.look * 0.4, 0);
    const back = new V(0, -Math.cos(p), -Math.sin(p)), front = new V(0, -Math.sin(p), Math.cos(p)), dir = (a, S, out) => back.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a)).addScaledVector(new V(S, 0, 0), out).normalize();
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1, kick = Math.sin(this.phase * TAU * lerp(1.4, 2.6, m) + (S > 0 ? 0 : Math.PI)), a = lerp(0.5, 0.2, m) + kick * lerp(0.3, 0.2, m), knee = lerp(1.0, 0.24, m) - kick * 0.2; this.aim('thigh' + s, dir(a, S, lerp(0.28, 0.06, m)), front, new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, dir(a - knee, S, 0.04), front, new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, 0.75, 0, 0);
      const o = this.modelP('upperArm' + s), at = (x, y, z) => new V(o.x + S * x * k, o.y + y * k, o.z + z * k), far = at(-0.02, 0.02, 0.5), wide = at(0.44, -0.1, 0.1), chest = at(-0.02, -0.18, 0.2), q = u < 0.32 ? far : u < 0.64 ? far.lerp(wide, smooth(0.32, 0.64, u)) : u < 0.82 ? wide.lerp(chest, smooth(0.64, 0.82, u)) : chest.lerp(far, smooth(0.82, 1, u)), scull = at(0.36, -0.2 + Math.sin(this.time * 3.1) * 0.03, 0.2 + Math.sin(this.time * 3.1 + 1) * 0.12); this.arm(s, scull.lerp(q, m), new V(S * 0.7, 0.1, -0.6)); this.set('hand' + s, 0, 0, -S * 0.05); this.set('fingers' + s, 0, 0, -S * 0.12); }
  }
  /** Sitting in or on something. The root is the vehicle, so every number is in the vehicle's own space. */
  #seated(c, pitch, bend) { const n = Math.sin(this.time * 1.4) * 0.008; this.hip.set(...c.seat.hip); this.set('hips', pitch, 0, 0); this.set('spine', bend + n, 0, this.lean * 0.4); this.set('chest', bend * 0.6, this.look * 0.2, this.lean * 0.3); this.set('neck', -pitch * 0.4 - bend * 0.5, this.look * 0.4, 0); this.set('head', -pitch * 0.5 - bend * 0.7, this.look * 0.5, -this.lean * 0.6); }
  drive(c) {
    const { hip, feet, helm, tilt } = c.seat, a = clamp(c.wheel ?? 0, -1.1, 1.1); this.#seated(c, -0.4, 0.13);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.reach('thigh' + s, 'shin' + s, new V(hip[0] + S * 0.11, feet[0] + this.ankle, feet[1] + (S < 0 ? (c.gas ?? 0) * 0.03 : 0)), new V(S * 0.25, 1, 0.1), this.L1, this.L2, new V(0, -1, 0), new V(0, 0, 1)); this.q['foot' + s].setFromEuler(e.set(-0.45, S * 0.12, 0)).premultiply(this.modelQ('shin' + s).invert());
      const g = (S > 0 ? 0.3 : Math.PI - 0.3) + a, y = Math.sin(g) * 0.18; this.arm(s, new V(helm[0] + Math.cos(g) * 0.185, helm[1] + y * Math.cos(tilt) - 0.01, helm[2] + y * Math.sin(tilt) - 0.085), new V(S * 0.8, -0.8, -0.3)); this.#palm(s, 1.1, 1.15); }
  }
  ride(c) {
    const { pegs } = c.seat, still = 1 - smooth(0.4, 1.6, Math.abs(c.speed)); this.#seated(c, 0.16 + (c.tuck ?? 0) * 0.2, 0.14);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1, foot = S > 0 ? still : 0; this.reach('thigh' + s, 'shin' + s, new V(S * lerp(pegs[0], 0.36, foot), lerp(pegs[1] + this.ankle * 0.8, this.ankle + 0.03, foot), lerp(pegs[2] - 0.05, -0.1, foot)), new V(S * 0.55, 0.5, 1), this.L1, this.L2, new V(0, -1, 0), new V(0, 0, 1)); this.q['foot' + s].setFromEuler(e.set(0.1, S * 0.15, 0)).premultiply(this.modelQ('shin' + s).invert()); this.arm(s, c.grips[s], new V(S * 0.9, -0.5, -0.4)); this.#palm(s, 1.2, 1.2); }
  }
  /** Beside the driver, or behind the rider with a hand on their sides. */
  passenger(c) {
    const { hip, feet } = c.seat; this.#seated(c, -0.42, 0.12); for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.reach('thigh' + s, 'shin' + s, new V(hip[0] + S * 0.1, feet[0] + this.ankle, feet[1] - 0.02 + S * 0.05), new V(S * 0.2, 1, 0.1), this.L1, this.L2, new V(0, -1, 0), new V(0, 0, 1)); this.q['foot' + s].setFromEuler(e.set(-0.4, S * 0.1, 0)).premultiply(this.modelQ('shin' + s).invert()); }
    this.arm('L', new V(hip[0] + 0.4, hip[1] + 0.36, hip[2] + 0.22), new V(0.8, -0.8, -0.3)); this.arm('R', new V(hip[0] - 0.06, hip[1] + 0.17, hip[2] + 0.27), new V(-0.9, -0.3, -0.5)); this.#palm('R', 1.2, 0.5); this.#palm('L', 1.1, 0.6);
  }
  pillion(c) {
    const { hip, pegs } = c.seat; this.#seated(c, 0.12 + (c.tuck ?? 0) * 0.2, 0.1); for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.reach('thigh' + s, 'shin' + s, new V(S * pegs[0], pegs[1] + this.ankle * 0.8, pegs[2]), new V(S * 0.6, 0.6, 1), this.L1, this.L2, new V(0, -1, 0), new V(0, 0, 1)); this.q['foot' + s].setFromEuler(e.set(0.05, S * 0.2, 0)).premultiply(this.modelQ('shin' + s).invert()); this.arm(s, new V(S * 0.19, hip[1] + 0.24, hip[2] + 0.36), new V(S * 0.9, -0.5, -0.4)); this.#palm(s, 1.1, 0.7); }
  }
  /** c.pose names a pose in stances.js and c.at says how far through it is. vx and vz are the way the feet are going, to the left and ahead. */
  fight(c) {
    const k = this.k, a = (this.pose ??= new Float32Array(SIZE)), w = (this.wants ??= new Float32Array(SIZE)); sample(c.pose, c.at, w); for (const i of [4, 25, 30]) if (Math.abs(a[i] - w[i]) > 3.4) a[i] += Math.round((w[i] - a[i]) / TAU) * TAU; const cut = this.fought ? damp(c.snap ?? 26, c.dt) : 1; for (let i = 0; i < SIZE; i++) a[i] += (w[i] - a[i]) * cut; this.fought = 2;
    const v = Math.hypot(c.vx ?? 0, c.vz ?? 0), go = c.feet === false ? 0 : smooth(0.15, 1.1, v), T = 0.62 - Math.min(0.2, v * 0.05), A = Math.min(v * T * 0.3, 0.34 * k); this.phase += go ? c.dt / T : 0; const br = Math.sin(this.time * 2.6) * 0.008, bob = Math.abs(Math.sin(this.phase * TAU)) * 0.018 * go;
    this.hip.set(this.rest.hips.x + a[0] * k, this.rest.hips.y + (a[1] + br - bob) * k + Math.min(0, this.footY.L, this.footY.R), this.rest.hips.z + a[2] * k); this.set('hips', a[3], a[4], a[5]); this.set('spine', a[6] + br, a[7], a[8]); this.set('chest', a[9], a[10], a[11]); this.set('neck', a[12] * 0.4, a[13] * 0.4, a[14] * 0.4); this.set('head', a[12] * 0.6, a[13] * 0.6, a[14] * 0.6);
    for (const s of ['L', 'R']) {
      const S = s === 'L' ? 1 : -1, o = S > 0 ? 15 : 18, q = S > 0 ? 21 : 26, p = frac(this.phase + (S > 0 ? 0 : 0.5)), u = p < 0.6 ? lerp(1, -1, p / 0.6) : lerp(-1, 1, smooth(0.6, 1, p)), up = p < 0.6 ? 0 : Math.sin(((p - 0.6) / 0.4) * Math.PI) * 0.07 * go; if (go && c.onStep && p < c.dt / T) c.onStep(v);
      const fx = (a[q] + (v ? (c.vx / v) * u * A * go : 0) / k) * k, fy = this.ankle + (a[q + 1] + up) * k + this.footY[s], fz = (a[q + 2] + (v ? (c.vz / v) * u * A * go : 0) / k) * k; this.leg(s, new V(fx, fy, fz), a[q + 3], 0.22 + a[q + 4]);
      this.arm(s, new V(a[o] * k, (a[o + 1] + (c.tilt ?? 0) * a[o + 2]) * k, a[o + 2] * k), new V(S * lerp(0.6, 1, a[S > 0 ? 32 : 33]), lerp(-0.9, 0.12, a[S > 0 ? 32 : 33]), -0.35)); this.set('hand' + s, 0, 0, -S * 0.05); this.set('fingers' + s, 0, 0, -S * a[31]);
    }
  }
  /** In a scene: walking, standing or on one knee, with the hands wherever they are needed. c.arms: { L, R } measured from the feet; c.hold 0..1. */
  part(c) {
    const n = c.kneel ?? 0, k = this.k, go = c.speed > 0.2 && n < 0.05; if (go) this.walk(c); else this.stand(c);
    if (n > 0) { this.hip.set(this.rest.hips.x, lerp(this.rest.hips.y, this.L2 + this.ankle * 0.4 + 0.05 * k, n), -0.02 * k); this.set('hips', n * 0.16, 0, 0); this.set('spine', n * (0.12 + (c.bow ?? 0) * 0.34), 0, 0); this.set('chest', n * (c.bow ?? 0) * 0.2, 0, 0); this.set('neck', n * 0.16, 0, 0); this.set('head', n * 0.22, 0, 0); this.leg('L', new V(0.13 * k, this.ankle, 0.34 * k * n), 0, 0.2); this.leg('R', new V(-0.1 * k, this.ankle + 0.06 * k * n, -0.36 * k * n), n * 1.1, 0.02); }
    if (c.heels) { this.hip.set(this.rest.hips.x, 0.2 * k, -0.02 * k); this.set('hips', 0.1, 0, 0); this.set('spine', 0.06 + (c.bow ?? 0) * 0.3, 0, 0); this.set('chest', (c.bow ?? 0) * 0.16, 0, 0); this.set('neck', 0.1, 0, 0); this.set('head', 0.16, 0, 0); for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1, up = new V(0, 1, 0.1), down = new V(0, -1, 0), out = new V(0, 0, 1); this.aim('thigh' + s, new V(S * 0.22, -0.2, 1).normalize(), up, down, out); this.aim('shin' + s, new V(-S * 0.1, -0.06, -1).normalize(), new V(0, -1, 0.1), down, out); this.set('foot' + s, 0.85, 0, 0); } }
    if (c.gaze) { this.set('neck', c.gaze * 0.6, 0, 0); this.set('head', c.gaze * 0.7, 0, 0); }
    if (c.arms && c.hold > 0) for (const s of ['L', 'R']) { if (!c.arms[s]) continue; const S = s === 'L' ? 1 : -1, was = ['upperArm', 'foreArm', 'hand', 'fingers'].map((b) => this.q[b + s].clone()); this.arm(s, c.arms[s], new V(S * 0.55, -0.9, -0.5)); this.set('hand' + s, 0, 0, -S * 0.1); this.set('fingers' + s, 0, 0, -S * 0.7); ['upperArm', 'foreArm', 'hand', 'fingers'].forEach((b, i) => { const q = this.q[b + s].clone(); this.q[b + s].copy(was[i]).slerp(q, c.hold); }); }
  }
  /** At prayer. c.pose: a row of numbers from prayers.js. Thighs and shins are turned to where they belong, and the hips come down until something of the
   *  legs rests on the floor. */
  pray(c) {
    const a = c.pose, k = this.k, br = Math.sin(this.time * 1.5) * 0.012, dir = (t, o, S) => new V(S * Math.sin(o), -Math.cos(t) * Math.cos(o), Math.sin(t) * Math.cos(o)), front = (t) => new V(0, Math.sin(t), Math.cos(t)), down = new V(0, -1, 0), ahead = new V(0, 0, 1); this.hip.set(this.rest.hips.x, 0, 0); this.set('hips', a[12], 0, 0); this.set('spine', a[13] + br * 0.5, 0, 0); this.set('chest', a[14] + br, 0, 0); this.set('neck', a[15], this.look * 0.2, 0); this.set('head', a[16], this.look * 0.2, 0); let low = 1e9, z = 0; const feet = [0.13 * k, -0.045 * k];
    for (const [j, s] of [[0, 'L'], [5, 'R']]) { const S = j ? -1 : 1, T = dir(a[j], a[j + 1], S), H = dir(a[j + 2], a[j + 3], S), f = a[j + 4]; this.aim('thigh' + s, T, front(a[j]), down, ahead); this.aim('shin' + s, H, front(a[j + 2]), down, ahead); this.q['foot' + s].setFromEuler(e.set(f, S * 0.12, 0)).premultiply(this.modelQ('shin' + s).invert()); const top = this.modelP('thigh' + s), knee = top.clone().addScaledVector(T, this.L1), ankle = knee.clone().addScaledVector(H, this.L2), c2 = Math.cos(f), s2 = Math.sin(f); low = Math.min(low, top.y - 0.1 * k, knee.y - 0.058 * k, ankle.y - 0.045 * k, ...feet.map((q) => ankle.y - this.ankle * c2 - q * s2)); z += (ankle.z + (knee.z - ankle.z) * a[11]) * 0.5; }
    this.hip.y = -low; this.hip.z = a[10] * k - z;
    for (const [j, s] of [[17, 'L'], [27, 'R']]) { const S = j === 17 ? 1 : -1, n = new V(a[j + 6], a[j + 7], a[j + 8]), d = new V(a[j + 3], a[j + 4], a[j + 5]).normalize(); this.arm(s, new V(a[j], a[j + 1] + br * 0.2, a[j + 2]).multiplyScalar(k), new V(S * 0.8, -0.75, -0.35)); this.aim('hand' + s, d, n.lengthSq() < 0.01 ? new V(0, -1, 0) : n, new V(S, 0, 0), new V(0, -1, 0)); this.set('fingers' + s, 0, 0, -S * a[j + 9]); }
  }
  /** At a machine. c.kind: which one, c.d: 0 at the easy end of the movement, 1 at the hard end, c.h: height of the bench. */
  train(c) {
    const k = this.k, d = c.d, br = Math.sin(this.time * 2.2) * 0.012, S1 = this.A1 + this.A2, sh = (s) => this.modelP('upperArm' + s); this.bar = null;
    if (c.kind === 'curl') {
      this.stand({ crouch: 0.04 }); this.set('spine', 0.02 - d * 0.05, 0, 0); this.set('chest', br - d * 0.04, 0, 0); this.set('head', 0.05 - d * 0.1, 0, 0);
      for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1, o = sh(s), a = lerp(0.12, 2.25, d), e0 = o.clone().add(new V(S * 0.07 * k, -this.A1 * 0.97, lerp(0.0, 0.07, d) * k)); this.arm(s, e0.add(new V(S * 0.01, -Math.cos(a) * this.A2, Math.sin(a) * this.A2)), new V(S * 0.35, -0.7, -1)); this.set('hand' + s, 0, 0, 0); this.set('fingers' + s, 0, 0, -S * 1.5); }
      return;
    }
    if (c.kind === 'squat') {
      this.hip.set(0, this.rest.hips.y - (0.02 + d * 0.43) * k, -d * 0.2 * k); this.set('hips', 0.1 + d * 0.56, 0, 0); this.set('spine', 0.04 + d * 0.14, 0, 0); this.set('chest', br - 0.04, 0, 0); this.set('neck', -0.08 - d * 0.22, 0, 0); this.set('head', -d * 0.36, 0, 0);
      for (const s of ['L', 'R']) this.leg(s, new V((s === 'L' ? 1 : -1) * 0.21 * k, this.ankle, 0.01), 0, 0.42);
      const q = this.modelQ('chest'), n = this.modelP('neck').add(new V(0, -0.035, -0.115).multiplyScalar(k).applyQuaternion(q)); this.bar = n.clone();
      for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.arm(s, n.clone().add(new V(S * 0.31 * k, -0.035, 0.015)), new V(S * 0.35, -1, -0.6)); this.set('hand' + s, 0, 0, 0); this.set('fingers' + s, 0, 0, -S * 1.7); }
      return;
    }
    if (c.kind === 'bench') {
      this.hip.set(0, c.h + 0.115 * k, 0.1 * k); this.set('hips', -Math.PI / 2, 0, 0); this.set('spine', -0.1, 0, 0); this.set('chest', br + 0.04, 0, 0); this.set('neck', 0.1, 0, 0); this.set('head', 0.05, 0, 0);
      for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; this.reach('thigh' + s, 'shin' + s, new V(S * 0.31 * k, this.ankle, 0.52 * k), new V(S * 0.5, 1, 0.5), this.L1, this.L2, new V(0, -1, 0), new V(0, 0, 1)); this.q['foot' + s].setFromEuler(e.set(0, S * 0.3, 0)).premultiply(this.modelQ('shin' + s).invert());
        const o = sh(s), up = 1 - d; this.arm(s, new V(o.x + S * lerp(0.21, -0.03, up) * k, o.y + lerp(0.16 * k, S1 * 0.97, up), o.z + lerp(0.1, 0.03, up) * k), new V(S, -0.75, 0.45)); this.set('hand' + s, 0, 0, 0); this.set('fingers' + s, 0, 0, -S * 1.5); }
      return;
    }
    // press-ups: one straight line from the toes to the shoulders, and the floor stays under the hands
    const legs = this.L1 + this.L2, body = legs + 0.44 * k, high = lerp(S1 * 0.93, 0.17 * k, d) + 0.03, tilt = Math.asin(clamp((high - 0.12 * k) / body, -0.2, 0.9)), cs = Math.cos(tilt), sn = Math.sin(tilt);
    this.hip.set(0, 0.12 * k + legs * sn, 0); this.set('hips', Math.PI / 2 - tilt, 0, 0); this.set('spine', 0.02, 0, 0); this.set('chest', br, 0, 0); this.set('neck', -0.3, 0, 0); this.set('head', -0.4, 0, 0);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1, w = new V(S * 0.02, -sn, -cs).normalize(), pole = new V(0, -1, 0.1); this.aim('thigh' + s, w, pole, new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, w, pole, new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, -0.15 - tilt, 0, 0); const o = sh(s); this.arm(s, new V(S * 0.27 * k, 0.075 * k, o.z + 0.02 * k), new V(S * 0.75, 0.5, -0.8)); this.q['hand' + s].setFromEuler(e.set(0, -S * 1.35, 0)).premultiply(this.modelQ('foreArm' + s).invert()); this.set('fingers' + s, 0, 0, -S * 0.1); }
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
  sit(c = {}) {
    const H = this.size, t = this.time, r = Math.sin(t * 1.3) * 0.05; this.hip.set(0, H * 0.27, -H * 0.12); this.set('hips', -0.06, 0, r * 0.5); this.set('spine', 0.14, 0, -r * 0.4); this.set('chest', 0.08, this.look * 0.2, 0); this.set('neck', -0.02, this.look * 0.4, 0); this.set('head', Math.sin(t * 0.8) * 0.1 - 0.1, this.look * 0.6, Math.sin(t * 0.55) * 0.1);
    for (const s of ['L', 'R']) { const S = s === 'L' ? 1 : -1; if (c.held) { // on somebody's hip: knees out, feet hanging
        this.aim('thigh' + s, new V(S * 0.8, -0.35, 0.5).normalize(), new V(0, 0.3, 1), new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, new V(S * 0.12, -1, 0.05).normalize(), new V(0, 0, 1), new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, 0.35, 0, 0);
      } else if (c.tuck) { this.aim('thigh' + s, new V(S * 0.35, 0.9, 0.75).normalize(), new V(S * 0.4, 1, 0), new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, new V(S * -0.1, -1, 0.02).normalize(), new V(0, 0, 1), new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, 0.1, 0, 0); } else { this.aim('thigh' + s, new V(S * 0.5, -0.1, 1).normalize(), new V(S * 0.5, 1, 0), new V(0, -1, 0), new V(0, 0, 1)); this.aim('shin' + s, new V(S * -0.12, -0.22 + Math.max(0, Math.sin(t * 2 + S)) * 0.1, 1).normalize(), new V(S * 0.4, 1, 0), new V(0, -1, 0), new V(0, 0, 1)); this.set('foot' + s, -0.25, 0, 0); } const sh = this.modelP('upperArm' + s), w = Math.max(0, Math.sin(t * 0.7 + (S > 0 ? 0 : 2))) * 0.18; this.arm(s, new V(sh.x * 0.95, H * (0.42 + w), H * 0.42), new V(S, -0.3, -0.5)); this.set('hand' + s, 0, 0, -S * 0.2); this.set('fingers' + s, 0, 0, -S * 0.5); }
  }

  /** c: { dt, mode, speed, vy, crouch, toddle, lean, look, onStep, ground(x, z) -> height relative to the feet } */
  update(c) {
    this.time += c.dt; if (c.mode !== this.mode) { this.mode = c.mode; this.gaitV = undefined; this.blend = this.started ? 0 : 1; this.started = true; for (const n of NAMES) this.from[n].copy(this.out[n]); this.fromHip.copy(this.outHip); }
    this.blend = Math.min(1, this.blend + c.dt / ({ air: 0.14, cling: 0.12, haul: 0.1, swim: 0.35, fight: 0.12, walk: 0.12, stand: 0.18 }[c.mode] ?? 0.24)); /* setting off blends as fast as he accelerates, or the feet lag the ground */ this.lean += ((c.lean ?? 0) - this.lean) * damp(8, c.dt); this.look += ((c.look ?? 0) - this.look) * damp(4, c.dt);
    for (const s of ['L', 'R']) { const y = c.ground && (c.mode === 'stand' || c.mode === 'walk' || c.mode === 'fight' || c.mode === 'perch') ? clamp(c.ground(this.rest['thigh' + s].x, c.mode === 'stand' ? 0 : 0.02), -0.3, 0.3) : 0; this.footY[s] += (y - this.footY[s]) * damp(14, c.dt); }
    if (this.fought) this.fought--; this[c.mode](c); const w = smooth(0, 1, this.blend);
    for (const n of NAMES) { this.out[n].copy(this.from[n]).slerp(this.q[n], w); this.bone[n].quaternion.copy(this.out[n]); } const fist = c.mode === 'fight' ? clamp(this.pose[31] / 2.75, 0, 1) : 0; if (fist || this.fist) { this.fist = fist; for (const s of ['L', 'R']) this.bone['fingers' + s].scale.set(1 - fist * 0.12, 1, 1 - fist * 0.32); } this.outHip.lerpVectors(this.fromHip, this.hip, w); this.bone.hips.position.copy(this.outHip);
  }
  world(n, o = new V()) { return this.bone[n].getWorldPosition(o); }
}
