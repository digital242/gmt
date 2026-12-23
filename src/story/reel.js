// Puts the watched parts of the story on the street: the bodies, the bin, the bicycle, the anklet. childhood.js says where.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../core/math.js';
import { Sculpt, build } from '../vehicles/models.js';
import { lamplit } from '../world/lamplight.js';
import { BIN, YARD } from './childhood.js';

const V = THREE.Vector3, a = new V(), Y = new V(0, 1, 0);
const bin = () => {
  const s = new Sculpt(), G = 0x2f5b45, R = BIN.r, H = BIN.h; s.lathe('dark', 0, 0, 0, [[0, 0.01], [R - 0.05, 0], [R - 0.03, 0.03], [R, H - 0.02], [R + 0.018, H], [R - 0.012, H], [R - 0.05, 0.06], [0, 0.06]], G, 26); for (const y of [0.17, 0.34]) s.lathe('dark', 0, y, 0, [[R - 0.03, -0.016], [R + 0.006, 0], [R - 0.03, 0.016]], 0x274c3a, 26);
  const g = new THREE.Group(); g.add(build(s)); return g;
};
const litter = () => { const s = new Sculpt(); for (const [x, z, r, c] of [[0.55, 0.3, 0.09, 0xd9cfb4], [0.72, -0.12, 0.07, 0xc9b892], [0.5, -0.42, 0.11, 0x9c4a38], [0.1, 0.62, 0.08, 0xd8d2c4], [-0.35, 0.58, 0.05, 0xd98a2a], [-0.28, 0.66, 0.045, 0xd98a2a], [0.2, -0.6, 0.1, 0x5d6f78]]) s.pad('dark', [x, r * 0.45, z], [r, r * 0.5, r * 0.85], c); s.block('dark', 0.45, 0, -0.9, 0.95, 0.24, -0.5, 0xa98a5e); return build(s); };
const bicycle = () => { // standing on its saddle and handlebars, the way they are mended
  const s = new Sculpt(), T = 0x1f5a63, A = [0, 0.8, -0.5], B = [0, 0.8, 0.52], P = [0, 0.74, -0.08], S = [0, 0.2, -0.24], H = [0, 0.22, 0.34]; for (const [p, q] of [[P, S], [S, H], [P, H], [P, A], [S, A], [H, B]]) s.rod('paint', p, q, 0.017, T, 10); s.pad('leather', [0, 0.05, -0.26], [0.08, 0.05, 0.14], 0x3a2417); s.rod('chrome', [0, 0.1, -0.25], S, 0.012, 0xb8b8b0, 8); s.rod('chrome', H, [0, 0.08, 0.36], 0.012, 0xb8b8b0, 8); s.rod('chrome', [-0.26, 0.03, 0.28], [0.26, 0.03, 0.28], 0.012, 0xb8b8b0, 8); const g = new THREE.Group(); g.add(build(s));
  g.wheels = [A, B].map((c) => { const w = new Sculpt(); w.turn('rubber', [[0.335, -0.017], [0.352, 0], [0.335, 0.017], [0.318, 0], [0.335, -0.017]], 0x1a1816, 36); for (let i = 0; i < 14; i++) { const q = (i / 14) * Math.PI * 2; w.rod('chrome', [0, 0, 0], [0, Math.cos(q) * 0.32, Math.sin(q) * 0.32], 0.0028, 0xb8b8b0, 4); } const m = build(w); m.position.set(...c); g.add(m); return m; }); return g;
};
const engine = () => { const s = new Sculpt(), M = 0x5b5f60; s.block('dark', -0.34, 0, -0.3, 0.34, 0.52, 0.3, 0x7a5532); for (const y of [0.17, 0.34]) s.block('dark', -0.36, y - 0.012, -0.32, 0.36, y + 0.012, 0.32, 0x4e3520); s.block('dark', -0.2, 0.52, -0.27, 0.2, 0.78, 0.27, M); s.block('paint', -0.17, 0.78, -0.25, 0.17, 0.86, 0.25, 0x8c2c1c); for (let i = -2; i < 3; i++) s.rod('chrome', [-0.24, 0.72, i * 0.1], [-0.18, 0.72, i * 0.1], 0.026, 0xb8b8b0, 10); s.rod('dark', [0, 0.66, 0.27], [0, 0.66, 0.31], 0.13, 0x33373a, 24); return build(s); };
const spanner = () => { const s = new Sculpt(); s.rod('chrome', [0, 0, 0], [0, 0.19, 0], 0.009, 0xb8b8b0, 8); s.ring('chrome', [0, 0.21, 0], 0.018, 0.008, 0xb8b8b0, 14); return build(s); };
const anklet = () => { const s = new Sculpt(); s.ring('chrome', [0, 0, 0], 0.036, 0.0055, 0xd9a13c, 26); for (let i = 0; i < 7; i++) { const q = (i / 7) * Math.PI * 2; s.pad('chrome', [Math.cos(q) * 0.036, Math.sin(q) * 0.036, 0.004], [0.009, 0.009, 0.009], 0xe0b050); } return build(s); };
/** Her shawl, drawn up over the head: nobody sees who she is. */
function shawl(who) {
  const rows = [], W = 25, lines = [[0.155, 0.02, 0.035], [0.14, 0.085, 0.1], [0.085, 0.118, 0.128], [0.02, 0.128, 0.132], [-0.05, 0.13, 0.135], [-0.115, 0.17, 0.15], [-0.17, 0.225, 0.165], [-0.28, 0.255, 0.185], [-0.42, 0.262, 0.2], [-0.58, 0.27, 0.215]];
  lines.forEach(([y, rx, rz], j) => rows.push(Array.from({ length: W }, (_, i) => { const u = i / (W - 1), open = lerp(0.42, 1.3, smooth(4, 8, j)) + (j < 2 ? (2 - j) * -0.2 : 0), q = lerp(open, Math.PI * 2 - open, u), fold = 1 + Math.sin(u * 44 + j) * 0.018 * Math.min(1, j / 4); return [Math.sin(q) * rx * fold, y + 0.05, Math.cos(q) * rz * fold + 0.012]; })));
  const s = new Sculpt(); s.grid('cloth', rows, 0x26344e); const [[, g]] = [...s.geometries()], m = new THREE.Mesh(g, lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide }))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; who.rig.bone.head.add(m); m.scale.setScalar(1.06);
}
export class Reel {
  constructor(scene, col, cast, floor) {
    this.scene = scene; this.col = col; this.cast = cast; this.floor = floor; this.tip = new THREE.Group(); const b = bin(); b.position.x = BIN.r; this.tip.add(b); this.tip.position.set(BIN.x - BIN.r, floor(BIN.x, BIN.z), BIN.z); this.mess = litter(); this.mess.position.set(BIN.x, this.tip.position.y, BIN.z);
    this.bike = bicycle(); this.block = engine(); this.key = spanner(); this.ring = anklet(); for (const [o, [x, z], y] of [[this.bike, YARD.bike, 0.5], [this.block, YARD.block, -0.4]]) { o.position.set(x, floor(x, z), z); o.rotation.y = y; } for (const o of [this.tip, this.mess, this.bike, this.block, this.key, this.ring]) { o.visible = false; scene.add(o); }
  }
  /** What stays in the street between scenes: the bin lies there the morning it happened, and Iqbal waits by his garage ever after. */
  rest(era, open) { this.tip.visible = this.mess.visible = !era; if (!era) this.tip.rotation.z = open ? Math.PI / 2 : 0; this.bike.visible = this.block.visible = this.key.visible = this.ring.visible = false; if (era || !open) this.col.remove('bin'); else this.col.add('bin', [{ x0: BIN.x - BIN.r - BIN.h, x1: BIN.x - BIN.r, z0: BIN.z - BIN.r, z1: BIN.z + BIN.r, y0: -1, y1: this.tip.position.y + BIN.r * 2, soft: true, sheer: true }]); }
  #put(b, q, dt, c) { const y = this.floor(q.x, q.z); b.yaw ??= q.yaw; b.yaw += Math.atan2(Math.sin(q.yaw - b.yaw), Math.cos(q.yaw - b.yaw)) * (b.root.visible ? damp(9, dt) : 1); if (!b.root.visible) b.rig.started = false; b.root.visible = true; b.root.position.set(q.x, y, q.z); b.root.rotation.set(0, b.yaw, 0); b.rig.update({ dt, look: 0, mode: 'part', speed: q.speed ?? 0, ...c }); }
  /** Where a world point is, measured from somebody's own feet. */
  #local(q, yaw, x, y, z) { const dx = x - q.x, dz = z - q.z, s = Math.sin(yaw), c = Math.cos(yaw); return new V(dx * c - dz * s, y - this.floor(q.x, q.z), dx * s + dz * c); }
  /** A grown-up with the baby: up is 1 in the arms and 0 set down at `down`. */
  #carry(dt, b, q, up, down) {
    const baby = this.cast.baby, k = b.rig.k, yaw = b.yaw ?? q.yaw, n = q.kneel ?? 0, s = Math.sin(yaw), c = Math.cos(yaw), bob = q.speed > 0.3 ? Math.sin(b.rig.phase * Math.PI * 4) * 0.012 : 0, hx = 0.05 * k, hz = 0.25 * k, y0 = this.floor(q.x, q.z), arm = new V(q.x + hx * c + hz * s, y0 + (0.94 - n * 0.36) * k + bob, q.z - hx * s + hz * c), at = new V(down.x, down.y, down.z).lerp(arm, up); at.y += Math.sin(up * Math.PI) * (down.lift ?? 0.1);
    baby.root.visible = true; baby.root.position.copy(at); baby.root.rotation.set(0, yaw + Math.PI + (down.yaw !== undefined ? (1 - up) * Math.atan2(Math.sin(down.yaw - yaw - Math.PI), Math.cos(down.yaw - yaw - Math.PI)) : 0), 0); baby.rig.update({ dt, mode: 'sit', tuck: down.tuck && up < 0.8, held: up >= (down.tuck ? 0.8 : 0.35), speed: 0, look: q.look ?? 0 });
    const m = this.#local(q, yaw, at.x, at.y, at.z), h = smooth(0.35, 1, up), hands = { L: new V(m.x + lerp(0.15, 0.06, h), m.y + lerp(0.2, 0.03, h), m.z + lerp(0.02, 0.07, h)), R: new V(m.x - lerp(0.15, 0.03, h), m.y + lerp(0.2, 0.26, h), m.z + lerp(0.02, 0.15, h)) }; return { arms: hands, hold: q.hold ?? 1, kneel: n, bow: (1 - up) * n };
  }
  left(dt, t, f) {
    const { mother, baby } = this.cast, q = f.mother, y = this.tip.position.y; this.rest(0, false); this.tip.rotation.z = f.bin; const down = { x: BIN.x, y: y + 0.1, z: BIN.z, lift: 0.3, tuck: true };
    if (f.baby.low < 1 || t < 15) this.#put(mother, q, dt, this.#carry(dt, mother, q, 1 - f.baby.low, down)); else { this.#put(mother, q, dt, { kneel: 0, hold: 0 }); const e = f.baby.tip, o = f.baby.out, x0 = BIN.x - e * (BIN.r + 0.12), b = baby.root; b.visible = true; b.position.set(lerp(x0, BIN.x - 1.5, o), y + 0.1 * (1 - e) + Math.sin(e * Math.PI) * 0.12 + 0.03 * e * (1 - o), BIN.z); const yaw = (mother.yaw0 ??= baby.root.rotation.y), k = smooth(0.1, 0.9, e); b.rotation.set(0, yaw + Math.atan2(Math.sin(-Math.PI / 2 - yaw), Math.cos(-Math.PI / 2 - yaw)) * k, 0); baby.rig.update({ dt, mode: e > 0.35 ? 'crawl' : 'sit', tuck: true, speed: o > 0 && o < 1 ? 0.55 : 0, look: f.baby.look }); }
  }
  raised(dt, t, f, from) {
    const { iqbal, baby, veer_boy: boy, veer_teen: teen, veer } = this.cast, q = f.iqbal, y = this.floor(from.x, from.z), grown = !!f.grown; for (const [b, on] of [[boy, f.child?.who === 'veer_boy'], [teen, f.child?.who === 'veer_teen']]) if (!on) b.root.visible = false; this.bike.visible = !!f.child && f.child.who === 'veer_boy'; this.block.visible = f.child?.who === 'veer_teen'; this.key.visible = false; this.ring.visible = false; this.bike.wheels[0].rotation.x += dt * 2.2;
    if (f.baby) { if (q.x === undefined) return; const c = this.#carry(dt, iqbal, { ...q, look: 0.2 }, f.baby.up, { x: from.x, y, z: from.z, yaw: from.yaw }); this.#put(iqbal, q, dt, c); }
    else { baby.root.visible = false; if (q.pose !== iqbal.was) { iqbal.root.visible = false; } iqbal.was = q.pose;
      if (q.pose === 'mend') this.#put(iqbal, q, dt, { mode: 'fight', pose: 'mend', at: (t / 3.4) % 1, snap: 14, vx: 0, vz: 0, ground: null });
      else if (q.pose === 'watch') this.#put(iqbal, q, dt, { gaze: 0.3 });
      else this.#put(iqbal, q, dt, { arms: { R: new V(-0.07, 1.06, 0.44) }, hold: q.give, look: 0 }); }
    if (f.child) { const b = this.cast[f.child.who]; if (f.child.pose === 'mend') this.#put(b, f.child, dt, { mode: 'fight', pose: 'mend', at: ((t + 1) / 3) % 1, snap: 14, vx: 0, vz: 0, ground: null }); else { this.#put(b, f.child, dt, { arms: { R: new V(-0.06 * b.rig.k, 1.1 * b.rig.k, 0.4 * b.rig.k) }, hold: f.child.give, look: -0.2 }); b.root.updateMatrixWorld(true); b.rig.world('handR', a); this.key.visible = t < 20.4; this.key.position.copy(a); this.key.rotation.set(1.2, f.child.yaw, 0, 'YXZ'); } }
    if (grown) { const g = f.grown; this.#put(veer, g, dt, { arms: { R: new V(-0.09, 1.02, 0.4) }, hold: g.take, look: 0, gaze: g.take * 0.35 }); const who = t < 31.5 ? iqbal : veer; if (g.take > 0.25) { who.root.updateMatrixWorld(true); who.rig.world('fingersR', a); this.ring.visible = true; this.ring.position.copy(a); this.ring.position.y += t < 31.5 ? -0.035 : 0.045; this.ring.rotation.set(t < 31.5 ? 0 : 1.2, t, 0); } }
  }
  veil() { if (this.cast.mother && !this.veiled) { this.veiled = true; shawl(this.cast.mother); } }
  clear() { for (const n of ['mother', 'veer_boy', 'veer_teen']) if (this.cast[n]) { this.cast[n].root.visible = false; this.cast[n].yaw = undefined; } if (this.cast.mother) this.cast.mother.yaw0 = undefined; }
}
