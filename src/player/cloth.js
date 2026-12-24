// Cloaks and sashes: a net of points that hangs from the shoulders, is pushed aside by the body and dragged by the air.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../core/math.js';
import { lamplit } from '../world/lamplight.js';

const TAU = Math.PI * 2, { Vector3: V } = THREE, A = new V(), B = new V();
// Heights are parts of the way from the shoulders (0) to the hem (1).
export const CLOTHS = {
  veer_cloak: [
    { kind: 'cloak', color: 0x461019, hem: 0.2, flare: [0.2, 0.22], gap: [0.1, 0.62], swept: 1.45, rest: 0 },
    { kind: 'sash', color: 0x521420 },
  ],
  veer_guard: [{ kind: 'cloak', color: 0xb9ad98, lining: 0.12, hem: 0.12, flare: [0.17, 0.24], gap: [1.0, 1.35], swept: 1.5, rest: 1, torn: 0.16 }],
};
/** The clothes a model wears that hang free. */
/** The ends of a sash, for every outfit from the shop that has one. */
const SASH = { shadow: 0x17171a, raven: 0x8a1c1c, dragon: 0x981b1b, lotus: 0x3c2258, fox: 0x4a1a1e, wind: 0x343941, desert: 0x5e4630, frost: 0x62666d, viper: 0x223021, serpent: 0x383c42, omen: 0x3a1a20 };
for (const [k, color] of Object.entries(SASH)) CLOTHS[`wear_${k}`] = [{ kind: 'sash', color }];
export const clothsFor = (name) => CLOTHS[name.replace(/_(fit|buff)$/, '')] ?? [];

export class Cloth {
  constructor(rig, spec, name = '') {
    this.rig = rig; this.spec = spec; const cloak = spec.kind === 'cloak'; this.C = cloak ? 23 : 3; this.R = cloak ? 14 : 8; const n = this.C * this.R; this.big = /buff/.test(name) ? 1 : /fit/.test(name) ? 0.5 : 0;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.goal = new Float32Array(n * 3); this.hold = new Float32Array(this.R); this.open = spec.rest ?? 0; this.fresh = true; this.time = 0; this.left = 0;
    rig.root.updateWorldMatrix(true, true); const at = (b) => rig.bone[b].getWorldPosition(new V()), chest = at('chest'), hips = at('hips'), rel = (b) => at(b).sub(chest);
    this.m = { neck: rel('neck'), arm: rel('upperArmL'), drop: chest.y - spec.hem * 1.0, waist: at('spine').sub(hips), thigh: at('thighL').sub(hips) };
    this.bone = rig.bone[cloak ? 'chest' : 'hips']; this.#shape(this.open); this.rowLen = this.#lengths();
    for (let r = 0; r < this.R; r++) this.hold[r] = cloak ? [1, 1, 0.75, 0.3, 0.08][r] ?? 0.022 : r < 1 ? 1 : r < 2 ? 0.5 : 0.01;
    // Drawn twice as fine as it is worked out, so that folds are round.
    this.c2 = this.C * 2 - 1; this.r2 = this.R * 2 - 1; const g = (this.geo = new THREE.BufferGeometry()), idx = [], uv = []; for (let r = 0; r < this.r2; r++) for (let c = 0; c < this.c2; c++) uv.push(c / (this.c2 - 1), r / (this.r2 - 1));
    for (let r = 0; r < this.r2 - 1; r++) for (let c = 0; c < this.c2 - 1; c++) { const a = r * this.c2 + c, b = a + 1, d = a + this.c2, e = d + 1; idx.push(a, d, b, b, d, e); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.c2 * this.r2 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.c2 * this.r2 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.92, side: THREE.DoubleSide }); m.defines = { ...m.defines, PERSON: '', USE_UV: '' }; const inner = (spec.lining ?? 0.42).toFixed(2);
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ vec2 w = vUv * vec2(${cloak ? '620.0, 420.0' : '60.0, 220.0'}); float weave = sin(w.x) * sin(w.y); diffuseColor.rgb *= 0.97 + 0.04 * weave * smoothstep(1.4, 0.4, length(fwidth(w))); diffuseColor.rgb *= gl_FrontFacing ? 1.0 - 0.22 * smoothstep(0.985, 0.995, vUv.y) : ${inner}; }`); }; m.customProgramCacheKey = () => `cloth ${spec.kind} ${inner}`;
    this.mesh = new THREE.Mesh(g, lamplit(m)); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.visible = false;
  }

  /** Where the cloth would like to hang, measured from its bone. open: 0 wrapped round, 1 thrown back over the shoulders. */
  #shape(open) {
    const { C, R, goal: g, m, spec: s, big } = this; let i = 0;
    if (s.kind === 'sash') { const x = -m.thigh.x * 0.62, w = 0.038; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { g[i++] = x + (c - 1) * w * (1 + r * 0.04); g[i++] = m.waist.y + 0.005 - r * 0.062; g[i++] = 0.135 + big * 0.035 + r * 0.004 + (c === 1 ? 0.012 : 0); } return; }
    const sx = m.arm.x, sy = m.arm.y; for (let r = 0; r < R; r++) { const u = r < 3 ? 0 : (r - 3) / (R - 4), k = Math.min(1, r / 3);
      const rx = r === 0 ? 0.088 : r === 1 ? sx * 0.62 + 0.03 : r === 2 ? sx + 0.05 + big * 0.045 : sx + 0.095 + big * 0.06 + s.flare[0] * u, rz = r === 0 ? 0.09 : r === 1 ? 0.125 + big * 0.02 : r === 2 ? 0.155 + big * 0.03 : 0.175 + big * 0.045 + s.flare[1] * u;
      const y0 = r === 0 ? m.neck.y + 0.012 : r === 1 ? lerp(m.neck.y, sy, 0.42) + 0.045 : r === 2 ? sy + 0.045 + big * 0.02 : lerp(sy - 0.07, -m.drop, u), zc = r === 0 ? m.neck.z + 0.012 : m.arm.z * 0.6, gap = lerp(r < 2 ? 0.02 + s.gap[0] * 0.3 * r : lerp(s.gap[0], s.gap[1], smooth(0, 0.75, (r - 2) / (R - 3))), [0.04, 0.35, 1.0][r] ?? s.swept, open);
      for (let c = 0; c < C; c++) { const v = c / (C - 1), a = gap + v * (TAU - gap * 2), wave = 1 + 0.075 * u * Math.cos(v * TAU * 5.5) * (0.6 + 0.4 * Math.sin(v * 17)), y = s.torn && r > 5 ? y0 + (y0 + m.drop < 0.6 ? 1 : 0.5) * s.torn * ((r - 5) / (R - 6)) * (0.5 + 0.5 * Math.sin(c * 2.7 + Math.sin(c * 5.1) * 2)) : y0; g[i++] = Math.sin(a) * rx * wave; g[i++] = y - (r === 1 ? Math.abs(Math.cos(a)) * 0.012 : 0); g[i++] = zc + Math.cos(a) * rz * wave; } }
  }
  #lengths() {
    const { C, R, goal: g } = this, d = (a, b) => Math.hypot(g[a * 3] - g[b * 3], g[a * 3 + 1] - g[b * 3 + 1], g[a * 3 + 2] - g[b * 3 + 2]), keep = this.open; if (this.spec.kind === 'cloak') this.#shape(this.spec.rest ? 0.6 : 0); // cut to the closed shape; open, it falls in folds
    const L = { across: new Float32Array(C * R), down: new Float32Array(C * R), rope: new Float32Array(C * R) }; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c; if (c < C - 1) L.across[i] = d(i, i + 1); if (r < R - 1) L.down[i] = d(i, i + C); L.rope[i] = r ? L.rope[i - C] + d(i, i - C) : 0; } if (this.spec.kind === 'cloak') this.#shape(keep); return L;
  }
  /** What the cloth cannot pass through. */
  #body() {
    const b = this.rig.bone, g = this.big, P = {}; for (const k of ['chest', 'hips', 'neck', 'upperArmL', 'upperArmR', 'foreArmL', 'foreArmR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']) P[k] = b[k].getWorldPosition(new V()); for (const s of 'LR') P['tip' + s] = P['hand' + s].clone().sub(P['foreArm' + s]).multiplyScalar(1.45).add(P['foreArm' + s]);
    const list = [['chest', 'hips', 0.14 + g * 0.02], ['upperArmL', 'upperArmR', 0.105 + g * 0.035], ['thighL', 'thighR', 0.115 + g * 0.02]]; for (const s of 'LR') list.push(['upperArm' + s, 'foreArm' + s, 0.07 + g * 0.025], ['foreArm' + s, 'tip' + s, 0.08 + g * 0.012], ['thigh' + s, 'shin' + s, 0.1 + g * 0.02], ['shin' + s, 'foot' + s, 0.095 + g * 0.01]); return list.map(([a, c, r]) => [P[a], P[c], r]);
  }

  /** floor: height of the ground; sweep: 0..1 how far it is thrown back; wind: { x, z }. */
  update(dt, { floor = -1e9, sweep = 0, wind = null, wet = 0 } = {}) {
    const { C, R, p, o, goal: g, hold, rowLen: L } = this, n = C * R; this.time += dt; const want = Math.max(this.spec.rest ?? 0, sweep); if (Math.abs(want - this.open) > 0.002 && this.spec.kind === 'cloak') { this.open += (want - this.open) * damp(3.2, dt); this.#shape(this.open); }
    this.rig.root.updateWorldMatrix(true, true); const M = this.bone.matrixWorld, G = (this.G ??= new Float32Array(n * 3)); for (let i = 0; i < n; i++) { A.set(g[i * 3], g[i * 3 + 1], g[i * 3 + 2]).applyMatrix4(M); G[i * 3] = A.x; G[i * 3 + 1] = A.y; G[i * 3 + 2] = A.z; }
    if (this.fresh || Math.hypot(G[0] - p[0], G[1] - p[1], G[2] - p[2]) > 2.5) { p.set(G); o.set(G); this.fresh = false; }
    this.left = Math.min(0.05, this.left + dt); const caps = this.#body(), H = 1 / 60, t = this.time;
    while (this.left >= H * 0.5) { this.left -= H; const drag = wet ? 0.86 : 0.972, wx = wind?.x ?? 0, wz = wind?.z ?? 0;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = (r * C + c) * 3, k = hold[r], puff = (0.4 + 0.6 * Math.sin(t * 1.7 + c * 0.35 + r * 0.2)) * (r / R); for (let q = 0; q < 3; q++) { const x = p[i + q], v = (x - o[i + q]) * drag; o[i + q] = x; p[i + q] = x + v + (q === 1 ? (wet ? -1.5 : -9.2) : (q ? wz : wx) * puff) * H * H; if (k) p[i + q] += (G[i + q] - p[i + q]) * k; } }
      for (let it = 0; it < 7; it++) {
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c; if (c < C - 1) this.#pull(i, i + 1, L.across[i], 0.45, r < 1); if (r < R - 1) this.#pull(i, i + C, L.down[i], 0.92, r < 1, true); if (c < C - 2 && r > 2) this.#pull(i, i + 2, L.across[i] + L.across[i + 1], 0.5, false); }
        if (it % 3 === 0) for (let i = C; i < n; i++) for (const [a, b, rad] of caps) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, k = clamp(((x - a.x) * ex + (y - a.y) * ey + (z - a.z) * ez) / (ex * ex + ey * ey + ez * ez + 1e-9), 0, 1), dx = x - a.x - ex * k, dy = y - a.y - ey * k, dz = z - a.z - ez * k, d2 = dx * dx + dy * dy + dz * dz; if (d2 < rad * rad && d2 > 1e-8) { const f = rad / Math.sqrt(d2) - 1; p[i * 3] += dx * f; p[i * 3 + 1] += dy * f; p[i * 3 + 2] += dz * f; } }
      }
      for (let r = 1; r < R; r++) for (let c = 0; c < C; c++) { const i = (r * C + c) * 3, a = c * 3, far = L.rope[r * C + c] * 1.03, dx = p[i] - G[a], dy = p[i + 1] - G[a + 1], dz = p[i + 2] - G[a + 2], d = Math.hypot(dx, dy, dz); if (d > far) { const f = far / d; p[i] = G[a] + dx * f; p[i + 1] = G[a + 1] + dy * f; p[i + 2] = G[a + 2] + dz * f; } if (p[i + 1] < floor + 0.02) { p[i + 1] = floor + 0.02; o[i] += (p[i] - o[i]) * 0.5; o[i + 2] += (p[i + 2] - o[i + 2]) * 0.5; } }
    }
    this.#draw();
  }
  #pull(a, b, rest, slack, fixed) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, to = d > rest ? rest : d < rest * slack ? rest * slack : d; if (to === d) return; const f = (1 - to / d) * (fixed ? 1 : 0.5);
    p[j] -= dx * f; p[j + 1] -= dy * f; p[j + 2] -= dz * f; if (!fixed) { p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; }
  }
  #draw() {
    const { C, R, c2, r2, p } = this, pos = this.geo.attributes.position.array, q = (r, c, k) => p[(r * C + c) * 3 + k], cube = (a, b, c, d) => (9 * (b + c) - a - d) / 16;
    for (let r = 0; r < R; r++) for (let c = 0; c < c2; c++) { const h = c >> 1, o = (r * 2 * c2 + c) * 3; for (let k = 0; k < 3; k++) pos[o + k] = c & 1 ? cube(q(r, Math.max(0, h - 1), k), q(r, h, k), q(r, h + 1, k), q(r, Math.min(C - 1, h + 2), k)) : q(r, h, k); }
    for (let r = 1; r < r2; r += 2) for (let c = 0; c < c2; c++) for (let k = 0; k < 3; k++) { const at = (s) => pos[(clamp(s, 0, r2 - 1) * c2 + c) * 3 + k]; pos[(r * c2 + c) * 3 + k] = cube(at(r - 3 < 0 ? r - 1 : r - 3), at(r - 1), at(r + 1), at(r + 3 > r2 - 1 ? r + 1 : r + 3)); }
    const nor = this.geo.attributes.normal.array; for (let r = 0; r < r2; r++) for (let c = 0; c < c2; c++) { const i = (r * c2 + c) * 3, l = (r * c2 + Math.max(0, c - 1)) * 3, e = (r * c2 + Math.min(c2 - 1, c + 1)) * 3, u = (Math.max(0, r - 1) * c2 + c) * 3, d = (Math.min(r2 - 1, r + 1) * c2 + c) * 3; A.set(pos[d] - pos[u], pos[d + 1] - pos[u + 1], pos[d + 2] - pos[u + 2]).cross(B.set(pos[e] - pos[l], pos[e + 1] - pos[l + 1], pos[e + 2] - pos[l + 2])).normalize(); nor[i] = A.x; nor[i + 1] = A.y; nor[i + 2] = A.z; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
