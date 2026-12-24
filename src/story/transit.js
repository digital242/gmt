// Going by train. The doors open and you walk in; inside you can walk about while the country goes by; the doors open again
// and you walk out. Nobody presses a button to be somewhere else. Pure logic: no rendering, no DOM.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { EDGE, FLOOR, LINES, PLAT, STOPS, WIDE, carAt, carOffset, doorSide, doorsAt, nextTrain, outOf, railAt, sidesOf, stopNear, trainAt } from '../world/rail.js';

/** Inside a carriage: half its width, where its doors are, how wide they are, and how far from the middle one can walk. */
export const ROOM = { rail: { doors: [-6.4, 0, 6.4], half: 9.7, wide: 0.95 }, metro: { doors: [-5.7, 0, 5.7], half: 8.7, wide: 0.8 } }, SKIN = 1.52;
const AISLE = 0.66, tmp = {}, car = {};
/** From the world into a carriage: { x: to its left, z: ahead }, and back again. */
export const intoCar = (c, p) => { const a = p.x - c.x, b = p.z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { x: a * k - b * s, z: a * s + b * k }; };
export const outOfCar = (c, x, z) => ({ x: c.x + x * Math.cos(c.yaw) + z * Math.sin(c.yaw), z: c.z - x * Math.sin(c.yaw) + z * Math.cos(c.yaw), y: c.y + FLOOR - z * Math.sin(c.pitch) });
export class Transit {
  constructor() { this.T = 0; this.on = null; this.cues = []; this.lines = []; this.hurt = 0; this.paid = null; this.lean = 0; this.rest = 0; }
  /** Where he is put if he saves on the way: on the platform he came from. */
  get back() { const q = this.on?.last; if (!q) return null; const s = sidesOf(q)[0], p = outOf(q, s * 5.9, 0); return { ...p, y: q.y + PLAT, yaw: q.yaw + (s * -Math.PI) / 2 }; }
  leave() { this.on = null; }
  /** w: { hero: the controller, free: may he be moved, wish: { x, z } in the world, run, pay(n) } */
  update(dt, w) {
    this.T += dt; this.hurt = Math.max(0, this.hurt - dt); this.rest = Math.max(0, this.rest - dt); const p = w.hero.pos; if (this.on) return this.#ride(dt, w); if (!w.free) return;
    for (const L of LINES) { const near = railAt(p.x, p.z, L); if (!near || near.d > 8 || Math.abs(p.y - near.y - 0.6) > 1.6) continue;
      for (let k = 0; k < L.trains; k++) { const t = trainAt(L, k, this.T, tmp); if (Math.abs(t.s - near.s) > (L.n * L.car) / 2 + 4) continue;
        for (let i = 0; i < L.n; i++) { const c = carAt(t, carOffset(L, i), car), q = intoCar(c, p); if (Math.abs(q.z) > L.car / 2 || Math.abs(q.x) > SKIN + 0.34) continue; const R = ROOM[L.id], open = doorsAt(t), side = t.stop ? doorSide(t.stop, t.dir) : 0;
          if (t.v < 0.6 && t.stop && open > 0.6 && Math.sign(q.x) === side && p.y > c.y + 0.7 && R.doors.some((d) => Math.abs(d - q.z) < R.wide)) { if (Math.abs(q.x) < SKIN + 0.12) return this.#board(t, i, q, w); continue; }
          /* a wall of metal: standing still it only stands in the way, moving it does not */
          const s = Math.sign(q.x) || 1, o = outOfCar(c, s * (SKIN + 0.36), q.z); if (t.v < 1.5) { p.x = o.x; p.z = o.z; } else if (this.hurt <= 0) { this.hurt = 2.5; const out = Math.sign(near.lat) || 1, plat = L.stops.some((e) => Math.abs(e.s - near.s) < L.reach && sidesOf(e).includes(-out)), b = LINESIDE(L, near, out * (plat ? EDGE + 1.7 : 3.98)); Object.assign(p, { x: b.x, z: b.z, y: b.y + (plat ? PLAT : 0.05) }); this.cues.push(['hit', c.x, c.z, t.v]); return; } } } }
  }
  #board(t, i, q, w) {
    const L = t.line; this.on = { line: L, k: t.k, i, x: clamp(q.x, -1.3, 1.3), z: q.z, last: t.stop, stop: t.stop, to: t.to, left: t.left, dir: t.dir, v: 0, turn: 0, hang: 0, yaw: null, stood: true }; const ok = w.pay(L.fare); this.cues.push(['in', L.fare, ok]); if (!ok) this.lines.push(['No money for a ticket. He stands by the door and studies the ceiling', 3.5]);
  }
  /** One step inside. He walks in the carriage, and the carriage takes him along. */
  #ride(dt, w) {
    const o = this.on, L = o.line, R = ROOM[L.id], t = trainAt(L, o.k, this.T, tmp), H = w.hero, h = L.car / 2; let c = carAt(t, carOffset(L, o.i), car); const was = o.yaw; o.yaw = c.yaw; o.turn = was === null ? 0 : wrapAngle(c.yaw - was); o.v = t.v; o.to = t.to; o.stop = t.stop; o.left = t.left; o.dir = t.dir;
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw), open = doorsAt(t), side = t.stop ? doorSide(t.stop, t.dir) : 0, wx = w.wish.x * k - w.wish.z * s, wz = w.wish.x * s + w.wish.z * k, l = Math.hypot(wx, wz), top = l > 0.05 ? (w.run ? 2.6 : 1.5) : 0; o.vx = (o.vx ?? 0) + ((l ? (wx / l) * top : 0) - (o.vx ?? 0)) * damp(9, dt); o.vz = (o.vz ?? 0) + ((l ? (wz / l) * top : 0) - (o.vz ?? 0)) * damp(9, dt);
    let x = o.x + o.vx * dt, z = o.z + o.vz * dt; const door = R.doors.find((d) => Math.abs(d - z) < R.wide - 0.12), wasDoor = R.doors.some((d) => Math.abs(d - o.z) < R.wide - 0.12);
    if (door !== undefined) { const free = t.stop && open > 0.6; x = clamp(x, free && side < 0 ? -9 : L.open ? -1.36 : -1.16, free && side > 0 ? 9 : L.open ? 1.36 : 1.16); } else if (wasDoor && Math.abs(o.x) > AISLE + 0.02) { z = o.z; } else x = clamp(x, -AISLE, AISLE);
    const front = o.i === 0 ? R.half - 2 : h + 1, back = o.i === L.n - 1 ? -(R.half - 0.5) : -h - 1; z = clamp(z, back, front); if (Math.abs(z) > R.half - 0.6) x = clamp(x, -0.36, 0.36); if (z > h) { o.i--; z -= L.car; c = carAt(t, carOffset(L, o.i), car); } else if (z < -h) { o.i++; z += L.car; c = carAt(t, carOffset(L, o.i), car); }
    o.x = x; o.z = z; o.hang = L.open && Math.abs(x) > 1.1 && t.v > 3 ? Math.sign(x) : 0; const e = outOfCar(c, x, z); Object.assign(H.pos, e); H.vel.x = o.vx * k + o.vz * s; H.vel.z = o.vz * k - o.vx * s; H.vel.y = 0; if (l > 0.05) H.yaw = wrapAngle(H.yaw + clamp(wrapAngle(Math.atan2(w.wish.x, w.wish.z) - H.yaw), -9 * dt, 9 * dt)); H.yaw = wrapAngle(H.yaw + o.turn); H.grounded = true; H.mode = 'ground'; H.crouching = false; Object.assign(H.lastSafe ?? {}, H.pos);
    // The joints of the rails, the bell, the name of the next place.
    o.run = (o.run ?? 0) + t.v * dt; if (o.run > 12.5) { o.run -= 12.5; this.cues.push(['joint', t.v / L.top]); } if (t.stop) { o.last = t.stop; if (!o.stood) { o.stood = true; this.cues.push(['stand']); this.lines.push([t.stop.end ? `${t.stop.name}. Everybody out, or stay for the way back` : t.stop.name, 3]); } if (t.left < 3 && o.bell !== t.stop) { o.bell = t.stop; this.cues.push(['bell']); } } else { if (o.stood) { o.stood = false; o.bell = null; this.cues.push(['go']); this.lines.push([`Next: ${t.to.name}`, 3.5]); } }
    if (Math.abs(x) > SKIN + 0.3) { const f = outOfCar(c, Math.sign(x) * (SKIN + 0.62), z); Object.assign(H.pos, { x: f.x, z: f.z, y: (t.stop?.y ?? c.y) + PLAT + 0.01 }); const at = o.last; this.on = null; this.rest = 1; this.cues.push(['out', at]); }
  }
  /** On to the next stop with his eyes shut. Returns how long that was, in seconds. */
  doze() { const o = this.on; if (!o || o.stop) return 0; const n = Math.max(0, o.left + 1.6); this.T += n; o.yaw = null; return n; }
  /** What there is to do here. */
  offer(p) {
    const o = this.on; if (o) { if (o.stop) return { text: o.stop.end ? 'Walk out by the open doors' : `${o.stop.name}. Doors close in ${Math.max(0, Math.round(o.left))} s`, short: 'Wait', go: null, quiet: true }; return { text: `Close your eyes until ${o.to.name}`, short: 'Rest', doze: true }; } void p; return null;
  }
  /** For the line at the bottom while he stands on a platform. */
  board(p) { const q = stopNear(p, 60); if (!q || Math.abs(p.y - q.y - PLAT) > 0.8) return null; const a = p.x - q.x, b = p.z - q.z, x = a * Math.cos(q.yaw) - b * Math.sin(q.yaw), side = Math.sign(x); if (Math.abs(x) > WIDE + 2.4 || Math.abs(x) < EDGE || !sidesOf(q).includes(side)) return null; const dir = q.end ? -q.end : side, n = nextTrain(q, dir, this.T), L = q.line, to = dir > 0 ? L.stops.at(-1) : L.stops[0]; return { stop: q, dir, to, in: n, fare: L.fare }; }
}
const LINESIDE = (L, n, lat) => { const a = L.pts[n.i - 1], b = L.pts[n.i], t = (n.s - a.s) / (b.s - a.s || 1); return { x: a.x + (b.x - a.x) * t + a.nx * lat, y: n.y, z: a.z + (b.z - a.z) * t + a.nz * lat }; };
export { LINES, STOPS };
