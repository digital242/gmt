// Cows, buffaloes, horses, goats, dogs, cats and hens: where they live and what they do all day. Nothing in the game can hurt
// one. Big ones stand where they like and everybody drives round them; small ones are gone before you are there. No rendering.
import { clamp, damp, hash2, wrapAngle } from '../core/math.js';
import { VILLAGES, cityAt, roadAt, shore } from './atlas.js';
import { HERDS } from './farm-plan.js';
import { groundHeight } from './layout.js';
import { WALKS, corners } from './net.js';

/** walk, run: metres a second. size: how big round. big: it stands in the way. coats: what colours there are. step: how far one stride takes it. */
export const KINDS = {
  cow: { name: 'cow', walk: 0.8, run: 3.6, size: 0.62, big: true, step: 1.25, coats: [0xf4f0e8, 0xd8b890, 0xa8643a, 0xe8dcc8, 0x6a4a38], eats: true }, buffalo: { name: 'buffalo', walk: 0.7, run: 3.2, size: 0.72, big: true, step: 1.25, coats: [0x3a3636, 0x2e2a2a, 0x4a4240], eats: true },
  horse: { name: 'horse', walk: 1.3, run: 8, size: 0.6, big: true, step: 1.7, coats: [0x8a4a26, 0x3a2418, 0xd8c8b0, 0x5a3420, 0xb87a44], eats: true }, goat: { name: 'goat', walk: 0.9, run: 4, size: 0.3, step: 0.62, coats: [0xf0ece0, 0x4a3a30, 0xa8764a, 0x2c2826], eats: true },
  dog: { name: 'dog', walk: 1.2, run: 5.6, size: 0.26, step: 0.62, coats: [0xc08a50, 0xe8dcc4, 0x4a3828, 0x2a2624, 0xa8683a] }, cat: { name: 'cat', walk: 0.8, run: 5.8, size: 0.16, step: 0.36, coats: [0xd88a3a, 0x3a3634, 0xe8e4dc, 0x8a8078] }, hen: { name: 'hen', walk: 0.6, run: 3, size: 0.13, step: 0.2, coats: [0xa84a24, 0xf0ece4, 0x5a3420], eats: true },
};
const FAR = 95, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Everybody who lives in one place out in the country: farms, villages, the beach. */
export const HOMES = [...HERDS, ...VILLAGES.flatMap((v, k) => [{ kind: 'cow', n: 3, x: v.x + 24, z: v.z - 40, r: 16 }, { kind: 'buffalo', n: 2, x: v.x - 46, z: v.z + 26, r: 10 }, { kind: 'goat', n: 5, x: v.x + 50, z: v.z + 34, r: 12 }, { kind: 'dog', n: 2, x: v.x, z: v.z + 10, r: 26 }, { kind: 'cat', n: 2, x: v.x - 20, z: v.z - 14, r: 14 }, { kind: 'hen', n: 6, x: v.x + 14 - k * 6, z: v.z + 30, r: 8 }]), { kind: 'dog', n: 3, x: -40, z: 298, r: 24 }, { kind: 'cow', n: 2, x: 40, z: 300, r: 12 }].map((h, id) => ({ ...h, id }));
export class Beasts {
  constructor(col) { this.col = col; this.list = []; this.by = new Set(); this.t = 0; this.next = 0; this.cues = []; this.solid = new Set(); this.friend = null; }
  clear() { this.list.length = 0; this.by.clear(); this.friend = null; for (const k of this.solid) this.col?.remove(k); this.solid.clear(); }
  #new(kind, key, x, z, r, seed) { const K = KINDS[kind], q = { kind, key, id: Math.floor(seed * 1e5), home: { x, z, r }, pos: { x, y: 0, z }, yaw: seed * 6.28, v: 0, phase: seed, coat: K.coats[Math.floor(hash2(Math.floor(seed * 997), 3, 7) * K.coats.length)], k: 0.92 + 0.16 * hash2(Math.floor(seed * 881), 2, 9), mood: 'stand', left: 1 + seed * 6, down: 0, lie: 0, tail: seed * 9, fear: 0, talk: 6 + seed * 30 }; q.pos.y = this.#floor(x, z, 1e3); return q; }
  #floor(x, z, y) { return this.col ? this.col.floor(x, z, 0.1, y < 900 ? y + 0.7 : groundHeight(x, z) + 0.9) : groundHeight(x, z); }
  /** Who is near enough to be there at all. */
  #roll(w) {
    const p = w.pos, add = (key, kind, x, z, r, seed) => { if (this.by.has(key) || this.list.length > 60) return; const g = roadAt(x, z); if ((g.e && g.gap < 0.6 && r > 0) || shore(x, z) < 4 || this.col?.blocked(x, z, KINDS[kind].size + 0.1, groundHeight(x, z) + 0.5, groundHeight(x, z) + 1.6)) return; this.by.add(key); this.list.push(this.#new(kind, key, x, z, r, seed)); };
    for (const h of HOMES) if (d2(h, p) < FAR + h.r) for (let i = 0; i < h.n; i++) { const a = hash2(h.id, i, 31) * 6.283, d = Math.sqrt(hash2(h.id, i, 32)) * h.r; add(`h${h.id}:${i}`, h.kind, h.x + Math.sin(a) * d, h.z + Math.cos(a) * d, h.r, hash2(h.id, i, 33)); }
    for (const i of corners(p, FAR - 10)) { const q = WALKS[i], r = hash2(i, 5, 51), city = cityAt(q.x, q.z) > 0.5; if (r > 0.052 || d2(q, p) > FAR - 5) continue; add(`w${i}`, r < 0.022 ? 'dog' : r < 0.036 ? 'cat' : r < (city ? 0.041 : 0.05) ? 'cow' : 'dog', q.x, q.z, city ? 7 : 9, r / 0.052); }
  }
  /** w: { pos, car: what he drives, movers: cars that are moving [{ pos, yaw, v }], hour, wet, shots: something loud } */
  update(dt, w) {
    this.t += dt; if ((this.next -= dt) <= 0) { this.next = 0.6; this.#roll(w); } const p = w.pos, cars = [...(w.car && Math.abs(w.car.v) > 1.5 ? [w.car] : []), ...(w.movers ?? [])], now = new Set();
    for (let i = this.list.length - 1; i >= 0; i--) { const q = this.list[i], K = KINDS[q.kind], d = d2(q.pos, p); if (d > FAR + 26 && q !== this.friend) { this.list.splice(i, 1); this.by.delete(q.key); continue; } q.d = d; this.#one(q, K, dt, w, cars, d); if (K.big && d < 24) { const key = `beast ${q.key}`; now.add(key); if (!q.set || Math.hypot(q.set.x - q.pos.x, q.set.z - q.pos.z) > 0.12) { q.set = { x: q.pos.x, z: q.pos.z }; const s = Math.sin(q.yaw), c = Math.cos(q.yaw), n = K.size * 0.62; this.col?.add(key, [0.55, 0, -0.55].map((a) => ({ x0: q.pos.x + s * a - n, x1: q.pos.x + s * a + n, z0: q.pos.z + c * a - n, z1: q.pos.z + c * a + n, y0: q.pos.y - 0.4, y1: q.pos.y + 1.3, soft: true, sheer: true }))); } } else q.set = null; }
    for (const k of this.solid) if (!now.has(k)) this.col?.remove(k); this.solid = now;
  }
  #one(q, K, dt, w, cars, d) {
    q.fear = Math.max(0, q.fear - dt); q.left -= dt; if (q.love > 0) q.love -= dt; let want = 0, to = null, head = 0, lie = 0;
    for (const c of cars) { const x = q.pos.x - c.pos.x, z = q.pos.z - c.pos.z, l = Math.hypot(x, z), v = Math.abs(c.v), s = Math.sin(c.yaw) * Math.sign(c.v), k = Math.cos(c.yaw) * Math.sign(c.v), ahead = x * s + z * k, off = x * k - z * s; if (l > 4 + v * 0.9 || ahead < -1 || Math.abs(off) > 3.2) continue; if (K.big && v < 9) { if (l < 7 && c === w.car && !q.told) { q.told = true; this.cues.push(['moved', q]); } continue; } q.fear = 1.6; q.flee = Math.atan2(k * (Math.sign(off) || 1), -s * (Math.sign(off) || 1)); }
    if (w.loud && d < 30 && !q.fear) { q.fear = 3; q.flee = Math.atan2(q.pos.x - w.pos.x, q.pos.z - w.pos.z); }
    if (q.fear > 0) { want = K.run; to = q.flee; q.mood = 'stand'; q.left = 1.5; }
    else if (q === this.friend) { if (d > 34) { this.friend = null; this.cues.push(['bye', q]); } to = Math.atan2(w.pos.x - q.pos.x, w.pos.z - q.pos.z); want = d > 6 ? K.run : d > 2.1 ? Math.max(K.walk, Math.min(K.run, d)) : 0; if (d <= 2.1 && w.still > 6) lie = 1; }
    else { if (q.left <= 0) { const r = hash2(q.id, Math.floor(this.t * 3), 5), night = w.hour > 21 || w.hour < 5; q.left = 4 + r * 11; q.mood = night && r < 0.8 ? 'lie' : r < 0.36 ? 'go' : K.eats && r < 0.72 ? 'eat' : r < 0.86 ? 'stand' : 'lie'; if (q.mood === 'go') { const a = hash2(q.id, Math.floor(this.t * 7), 6) * 6.283, e = Math.sqrt(hash2(q.id, Math.floor(this.t * 5), 8)) * q.home.r; q.goal = { x: q.home.x + Math.sin(a) * e, z: q.home.z + Math.cos(a) * e }; const g = roadAt(q.goal.x, q.goal.z); if (g.e && g.gap < 0.7) q.mood = 'stand'; } }
      if (q.mood === 'go' && q.goal) { const x = q.goal.x - q.pos.x, z = q.goal.z - q.pos.z; if (Math.hypot(x, z) < 0.6) q.left = 0; else { to = Math.atan2(x, z); want = K.walk; } } else if (q.mood === 'eat') head = 1; else if (q.mood === 'lie' && q.kind !== 'hen') lie = 1;
      if (!K.big && q.kind !== 'hen' && d < 1.1 && w.v > 2) { q.fear = 0.5; q.flee = Math.atan2(q.pos.x - w.pos.x, q.pos.z - w.pos.z); } if (q.kind === 'hen' && d < 2.4 && w.v > 0.6) { q.fear = 0.7; q.flee = Math.atan2(q.pos.x - w.pos.x, q.pos.z - w.pos.z) + (q.phase - 0.5); } if (d < 3 && want === 0 && !K.big) to = Math.atan2(w.pos.x - q.pos.x, w.pos.z - q.pos.z); }
    if (q.lie > 0.25 && want) want = 0; q.lie += ((want || q.fear ? 0 : lie) - q.lie) * damp(2.4, dt); q.down += (head - q.down) * damp(2.6, dt); q.v += (want - q.v) * damp(want > q.v ? 4 : 6, dt); if (q.v < 0.02) q.v = 0; if (to !== null) { const e = wrapAngle(to - q.yaw); q.yaw = wrapAngle(q.yaw + clamp(e, -1, 1) * Math.min(1, dt * (K.big ? 2.4 : 6))); if (Math.abs(e) > 1.2) q.v *= 1 - damp(4, dt); }
    if (q.v > 0) { const n = { x: q.pos.x + Math.sin(q.yaw) * q.v * dt, z: q.pos.z + Math.cos(q.yaw) * q.v * dt }, near = d < 1.2 + K.size && (w.pos.x - q.pos.x) * Math.sin(q.yaw) + (w.pos.z - q.pos.z) * Math.cos(q.yaw) > 0 && q.fear <= 0; if (!near) { q.tick = (q.tick ?? 0) + 1; if (q.tick % 4 === 0 && this.col) { const own = `beast ${q.key}`; if (this.solid.has(own)) this.col.remove(own); const hit = this.col.blocked(q.pos.x + Math.sin(q.yaw) * (K.size + 0.35), q.pos.z + Math.cos(q.yaw) * (K.size + 0.35), K.size * 0.6, q.pos.y + 0.45, q.pos.y + 1.2) || shore(n.x, n.z) < 2; if (this.solid.has(own)) q.set = null; if (hit) { q.v = 0; q.left = 0; if (q.fear) q.flee += 1.6; } } if (q.v > 0) { q.pos.x = n.x; q.pos.z = n.z; } if (q.tick % 6 === 0) q.floor = this.#floor(q.pos.x, q.pos.z, q.pos.y); } else q.v = 0; }
    q.pos.y += ((q.floor ?? q.pos.y) - q.pos.y) * damp(10, dt); q.phase = (q.phase + (q.v * dt) / (K.step * (q.v > K.walk * 1.6 ? 1.5 : 1) * q.k)) % 1; q.tail += dt * (q.kind === 'dog' ? (q.love > 0 || q === this.friend ? 16 : 5) : 1.4);
    if ((q.talk -= dt) <= 0) { q.talk = 14 + hash2(q.id, Math.floor(this.t), 9) * 40; if (d < 38 && q.lie < 0.5) this.cues.push(['say', q, d]); }
  }
  /** What one can do with the nearest of them. */
  offer(p, yaw) {
    let best = null, m = 1.9; for (const q of this.list) { if (q.fear > 0 || q.kind === 'hen') continue; const x = q.pos.x - p.x, z = q.pos.z - p.z, d = Math.hypot(x, z) - KINDS[q.kind].size; if (d < m && Math.abs(q.pos.y - p.y) < 1 && (x * Math.sin(yaw) + z * Math.cos(yaw)) / (Math.hypot(x, z) || 1) > 0.3) { m = d; best = q; } } if (!best || best.love > 0) return null;
    const n = best.kind; return n === 'dog' ? { q: best, act: 'pat', text: best === this.friend ? 'Tell the dog to stay' : 'Pat the dog' } : n === 'cat' ? { q: best, act: 'pat', text: 'Stroke the cat' } : (n === 'cow' || n === 'buffalo') && !(best.milk > this.t) ? { q: best, act: 'milk', text: `Milk the ${n}` } : n === 'goat' ? { q: best, act: 'pat', text: 'Scratch the goat behind the ears' } : null;
  }
  pat(q) { q.love = 7; q.mood = 'stand'; q.left = 7; if (q.kind === 'dog') { if (this.friend === q) { this.friend = null; return 'stay'; } this.friend = q; return 'friend'; } return 'nice'; }
}
