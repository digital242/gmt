// What lives in the sea and along the tide line. Where each one is follows from the clock alone, so nothing has to be kept or saved: the sea
// is divided into squares, and every square has its own company. Nobody hurts anybody. No rendering.
import { hash2, noise2 } from '../core/math.js';
import { SEA, shore } from './atlas.js';

/** n: how many together, deep: metres under the surface, ring: how wide they circle, v: how fast, far: from how far away they can be seen. coats as on land. */
export const SWIMMERS = {
  dolphin: { n: [3, 6], deep: 0.16, ring: 26, v: 5.4, far: 190, beat: 1.5, coats: [0x7c8894, 0x6a7682], leap: 1.9 }, orca: { n: [2, 4], deep: 0.12, ring: 34, v: 4.6, far: 210, beat: 1.0, k: 2.4, coats: [0x121318], leap: 1.5 }, shark: { n: [1, 2], deep: 0.42, ring: 24, v: 2.4, far: 130, beat: 0.8, k: 1.15, coats: [0x6e7a84, 0x5c6872] }, whale: { n: [1, 2], deep: 1.5, ring: 46, v: 2.2, far: 330, beat: 0.22, coats: [0x232830], blow: true },
  turtle: { n: [1, 2], deep: 0.8, ring: 9, v: 0.8, far: 60, beat: 0.42, coats: [0x6a5a24, 0x4e5a2c] }, manta: { n: [1, 3], deep: 2.2, ring: 16, v: 1.7, far: 90, beat: 0.35, coats: [0x16181d] }, jellyfish: { n: [5, 9], deep: 1.6, ring: 4, v: 0.12, far: 45, beat: 0.45, coats: [0xe8902c, 0xe0a8c8, 0xb8c8f0] },
  clownfish: { n: [6, 10], deep: 2.4, ring: 1.6, v: 0.45, far: 34, beat: 2.6, coats: [0xf07014] }, angelfish: { n: [5, 8], deep: 2.2, ring: 2.4, v: 0.5, far: 34, beat: 2, k: 1.4, coats: [0x1c48a8] }, parrotfish: { n: [5, 9], deep: 2.6, ring: 3, v: 0.6, far: 38, beat: 1.8, k: 2, coats: [0x189a90, 0x2a9ab0] },
};
/** Those that lie or crawl on the sand. */
export const BEACHED = { crab: { v: 0.22, far: 26, coats: [0xd84a1c, 0xc83a20, 0xb86a3a] }, starfish: { v: 0, far: 24, coats: [0xe8581c, 0xc83c28, 0xd88a3c] }, seal: { v: 0, far: 70, coats: [0xa8a49c, 0x8c8880, 0xc0b8aa] }, turtle: { v: 0.05, far: 50, coats: [0x6a5a24] } };
const CELL = 74, S2 = 26;
/** Who lives in square i, j of the open sea: null, or [kind, x, z, how many]. */
export function company(i, j) {
  const x = (i + 0.25 + 0.5 * hash2(i, j, 81)) * CELL, z = (j + 0.25 + 0.5 * hash2(i, j, 82)) * CELL, s = shore(x, z), r = hash2(i, j, 83); if (s > -26) return null; const L = s < -100 ? ['dolphin', 'orca', 'shark', 'whale', 'manta', 'dolphin', 'whale', null] : s < -55 ? ['dolphin', 'shark', 'manta', 'turtle', 'dolphin', 'jellyfish', 'parrotfish'] : ['clownfish', 'parrotfish', 'angelfish', 'turtle', 'jellyfish', 'clownfish', 'parrotfish'], kind = L[Math.floor(r * L.length)]; if (!kind) return null; const K = SWIMMERS[kind];
  return [kind, x, z, K.n[0] + Math.floor(hash2(i, j, 84) * (K.n[1] - K.n[0] + 1))];
}
/** Off the town's pier there is always somebody. */
export const REEF = [['clownfish', 9, 352, 9], ['parrotfish', -9, 358, 8], ['angelfish', 17, 361, 8], ['turtle', 24, 366, 2], ['jellyfish', 30, 374, 7], ['dolphin', 34, 432, 5], ['whale', -150, 640, 2]];
export class SeaLife {
  constructor(floor) { this.floor = floor; this.list = []; this.cues = []; this.sand = null; }
  /** t: seconds that have passed in the world. eye: { x, y, z }. */
  update(t, eye) {
    this.list.length = 0; const s0 = shore(eye.x, eye.z); if (s0 > 330) return this.list; const R = 5, ci = Math.floor(eye.x / CELL), cj = Math.floor(eye.z / CELL);
    REEF.forEach(([kind, x, z, n], id) => { const K = SWIMMERS[kind]; if (Math.hypot(x - eye.x, z - eye.z) < K.far + K.ring) for (let m = 0; m < n; m++) this.#swim(kind, K, x, z, m, n, t, 9000 + id, eye); });
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const c = (this.known ??= new Map()).get(`${i},${j}`) ?? (this.known.size > 900 && this.known.clear(), this.known.set(`${i},${j}`, company(i, j) ?? 0), this.known.get(`${i},${j}`)); if (!c) continue; const [kind, x, z, n] = c, K = SWIMMERS[kind], d = Math.hypot(x - eye.x, z - eye.z); if (d > K.far + K.ring) continue; for (let m = 0; m < n; m++) this.#swim(kind, K, x, z, m, n, t, i * 31 + j * 17, eye); }
    if (s0 < 60 && s0 > -40) this.#beach(t, eye); return this.list;
  }
  #swim(kind, K, x, z, m, n, t, id, eye) {
    const h = (k) => hash2(id, m, k), small = K.ring < 5, dir = hash2(id, 1, 90) < 0.5 ? -1 : 1, R = K.ring * (small ? 0.4 + h(91) * 0.9 : 0.8 + h(91) * 0.35), a = dir * (t * K.v) / K.ring + (small ? h(92) * 6.283 : (m * 3.2) / K.ring + h(92) * 0.3), wob = noise2(t * 0.13 + m * 3, id, 7) - 0.5, r = R * (1 + wob * 0.5), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 0.8, k = (K.k ?? 1) * (0.86 + h(93) * 0.28); if (Math.hypot(px - eye.x, pz - eye.z) > K.far) return; const s = shore(px, pz); if (s > -11) return;
    let y = SEA - K.deep * k - h(94) * (small ? 1.6 : 0.22) + wob * (small ? 0.6 : 0.3), pitch = 0, beat = K.beat, out = 0;
    if (K.leap) { const T = 9 + h(95) * 7, u = ((t + h(96) * T) % T) / 1.7; if (u < 1) { const up = Math.sin(u * Math.PI); y += (K.deep * k + K.leap) * up; pitch = -Math.cos(u * Math.PI) * 0.85; out = up; } } if (K.blow) { const T = 34 + h(95) * 14, u = ((t + h(96) * T) % T) / 9; if (u < 1) { const up = Math.sin(u * Math.PI); y += up * 1.55; pitch = -Math.cos(u * Math.PI) * 0.16; if (u > 0.36 && u < 0.5) this.cues.push(['blow', px, SEA + 0.6, pz, u]); } }
    const bed = this.floor(px, pz); y = Math.max(y, bed + (small ? 0.35 : 0.9 * k)); if (y < bed + 0.2) return; const yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir * 0.8) + wob * 0.5;
    this.list.push({ kind, pos: { x: px, y, z: pz }, yaw, pitch, roll: small ? 0 : -dir * 0.12, k, coat: K.coats[Math.floor(h(97) * K.coats.length)], phase: (t * beat + h(98)) % 1, amp: out > 0.3 ? 0.5 : 1, seed: h(99), far: K.far, out });
  }
  #beach(t, eye) {
    const ci = Math.floor(eye.x / S2), cj = Math.floor(eye.z / S2); for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) for (let m = 0; m < 3; m++) { const h = (k) => hash2(i * 7 + m, j, k), x = (i + h(61)) * S2, z = (j + h(62)) * S2, s = shore(x, z); if (s < -1 || s > 26) continue; const r = h(63), kind = s > 14 && r < 0.05 ? 'turtle' : s > 5 && s < 20 && r < 0.12 ? 'seal' : r < 0.62 ? 'crab' : r < 0.9 && s < 14 ? 'starfish' : null; if (!kind) continue; const K = BEACHED[kind], d = Math.hypot(x - eye.x, z - eye.z); if (d > K.far) continue;
      let px = x, pz = z, yaw = h(64) * 6.283, amp = 0; if (kind === 'crab') { const w = noise2(t * 0.16 + h(65) * 60, i + j, 5) - 0.5, w2 = noise2(t * 0.16 + 0.05 + h(65) * 60, i + j, 5) - 0.5; const run = w * 9; px += Math.cos(yaw) * run; pz -= Math.sin(yaw) * run; amp = Math.min(1, Math.abs(w2 - w) * 90); } const y = this.floor(px, pz); if (y > 900) continue;
      this.list.push({ kind, pos: { x: px, y: y + (kind === 'turtle' ? 0.13 : 0), z: pz }, yaw, pitch: 0, roll: 0, k: 0.85 + h(66) * 0.4, coat: K.coats[Math.floor(h(67) * K.coats.length)], phase: (t * (kind === 'crab' ? 1 : 0.12) + h(68)) % 1, amp, seed: h(69), far: K.far, tail: t * 0.6 + h(70) * 9, lie: 0, sand: true }); }
  }
}
