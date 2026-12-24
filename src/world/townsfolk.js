// People going about their day. They walk the street graph, pause, glance at the player and step round obstacles.
import { clamp, damp, makeRng, wrapAngle } from '../core/math.js';
import { person } from '../player/people.js';
import { PATHS, TOWER, ring } from './below-plan.js';
import { NODES, groundHeight, isBelow } from './layout.js';

const CASTING = ['town_a', 'town_b', 'town_c', 'town_d', 'town_e', 'town_f'];
export class Townsfolk {
  constructor(scene, col, count = 9) { this.scene = scene; this.col = col; this.list = []; this.count = count; this.rng = makeRng(99, 1); this.time = 0; }
  async summon() { for (let i = 0; i < this.count; i++) { const p = await person(CASTING[i % CASTING.length]); Object.assign(p, { pos: { x: 1e6, y: 0, z: 0 }, yaw: 0, speed: 0, wait: 0, pace: 0.95 + this.rng() * 0.45, stuck: 0, lane: this.rng.range(-1.3, 1.3) }); p.root.visible = false; this.scene.add(p.root); this.list.push(p); } }

  /** The streets have one set of ways and the terraces below have another. On the long stair between them there is nobody. */
  #place(p, player, first, cam) {
    const low = isBelow(player.x, player.z, player.y), ways = low ? PATHS : NODES; if (low && player.y > -47 && ring(player.x, player.z) < TOWER.out + 1) return false;
    for (let k = 0; k < 40; k++) {
      const a = this.rng.pick(ways), b = ways[this.rng.pick(a.links)], t = this.rng(), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, d = Math.hypot(x - player.x, z - player.z);
      const hidden = (x - player.x) * cam.fx + (z - player.z) * cam.fz < 0;
      if (d < 60 && d > (first ? 6 : hidden ? 24 : 50)) { // out of sight, or out in the haze
        p.from = a; p.to = b; p.pos.x = x; p.pos.z = z; p.ways = ways; p.pos.y = low ? this.col.floor(x, z, 0.2, Math.max(a.y, b.y) + 0.3) : groundHeight(x, z); p.yaw = Math.atan2(b.x - a.x, b.z - a.z); this.col.resolve(p.pos, 0.35, p.pos.y + 0.45, p.pos.y + 1.6); return true; }
    }
    return false;
  }
  /** The fastest a vehicle may go right now so that it can always stop short of anybody in front of it. */
  limit(v, others = [], only = false) { let max = Infinity; const s = Math.sin(v.yaw), c = Math.cos(v.yaw), [end, r] = v.spec.discs[0]; for (const p of only ? others : [...this.list, ...others]) { if (p.away) continue; const dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z, a = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (a > 0 && a < 40 && l < r + 0.55 && Math.abs(p.pos.y - v.pos.y) < 2) max = Math.min(max, Math.sqrt(Math.max(0, 2 * 11 * (a - end - r - 0.8)))); } return max; }
  /** Step out of the way of whatever is being driven. */
  aside(p, v, dt) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z, a = (dx * s + dz * c) * (v.v < 0 ? -1 : 1), l = dx * c - dz * s, r = v.spec.discs[0][1] + 0.85; if (a < -1 || a > 5 + Math.abs(v.v) * 1.5 || Math.abs(l) > r || Math.abs(v.v) < 0.4) { p.side = 0; return; } p.side ||= l < 0 ? -1 : 1; const k = 2.7 * dt * p.side; p.pos.x += c * k; p.pos.z -= s * k; const m = Math.abs(l); p.blocked = m < (p.was ?? 0) + 0.2 * dt ? (p.blocked ?? 0) + dt : 0; p.was = m; if (p.blocked > 0.5) { p.side = -p.side; p.blocked = 0; } }

  /** trouble: where a fight is going on, if there is one. Sensible people leave. */
  update(dt, player, cam, traffic, trouble) {
    this.time += dt;
    for (const p of this.list) {
      if (p.away) { p.root.visible = false; continue; }
      const dx = player.x - p.pos.x, dz = player.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 66 || p.ways !== (isBelow(player.x, player.z, player.y) ? PATHS : NODES)) { p.root.visible = this.#place(p, player, !p.placed, cam); p.placed ||= p.root.visible; continue; }
      const behind = d > 12 && (p.pos.x - cam.x) * cam.fx + (p.pos.z - cam.z) * cam.fz < -3; p.root.visible = !behind;
      let want = p.wait > 0 ? 0 : p.pace; p.wait = Math.max(0, p.wait - dt); p.fear = Math.max(0, (p.fear ?? 0) - dt);
      if (trouble) { const tx = trouble.x - p.pos.x, tz = trouble.z - p.pos.z, td = Math.hypot(tx, tz); if (td < 15) { if (p.fear <= 0 && tx * (p.to.x - p.pos.x) + tz * (p.to.z - p.pos.z) > 0) { [p.from, p.to] = [p.to, p.from]; p.lane = -p.lane; } p.fear = 5; p.wait = 0; } } if (p.fear > 0) want = 2.9;
      const s = this.stage; if (s) { const sx = s.x - p.pos.x, sz = s.z - p.pos.z, sd = Math.hypot(sx, sz); if (sd < s.r + 3) { if (sx * (p.to.x - p.pos.x) + sz * (p.to.z - p.pos.z) > 0) { [p.from, p.to] = [p.to, p.from]; p.lane = -p.lane; } p.wait = 0; want = sd < s.r ? 2.2 : p.pace; } } // a scene is being watched there: walk round it
      const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z), ux = (p.to.x - p.from.x) / len, uz = (p.to.z - p.from.z) / len, gx = p.to.x - uz * p.lane, gz = p.to.z + ux * p.lane, ex = gx - p.pos.x, ez = gz - p.pos.z;
      if (Math.hypot(ex, ez) < 1.6 || ex * ux + ez * uz < 0) { const next = p.to.links.map((i) => p.ways[i]).filter((n) => n !== p.from); p.from = p.to; p.to = next.length ? this.rng.pick(next) : p.from; if (this.rng.chance(0.3)) p.wait = this.rng.range(2, 7); continue; }
      const ahead = (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / (d || 1); if (d < 1.5 && ahead > 0.3) want = 0;                 // never walk into the player
      for (const q of this.list) if (q !== p) { const qx = q.pos.x - p.pos.x, qz = q.pos.z - p.pos.z, qd = Math.hypot(qx, qz); if (qd < 0.8 && qd > 0.01) { p.pos.x -= (qx / qd) * dt * 0.6; p.pos.z -= (qz / qd) * dt * 0.6; } }
      p.speed += (want - p.speed) * damp(5, dt); const turn = wrapAngle(Math.atan2(ex, ez) + (p.dodge ?? 0) - p.yaw); if (want) p.yaw = wrapAngle(p.yaw + clamp(turn, -(p.fear > 0 ? 6 : 2.6) * dt, (p.fear > 0 ? 6 : 2.6) * dt)); p.dodge = (p.dodge ?? 0) * (1 - dt * 0.7);
      if (traffic) this.aside(p, traffic, dt); const ox = p.pos.x, oz = p.pos.z; p.pos.x += Math.sin(p.yaw) * p.speed * dt; p.pos.z += Math.cos(p.yaw) * p.speed * dt; this.col.resolve(p.pos, 0.34, p.pos.y + 0.45, p.pos.y + 1.6);
      const moved = Math.hypot(p.pos.x - ox, p.pos.z - oz); if (want && moved < p.speed * dt * 0.5) { p.stuck += dt; if (!p.dodge || Math.abs(p.dodge) < 0.3) p.dodge = (p.lane > 0 ? -1 : 1) * 1.1; if (p.stuck > 2.5) { [p.from, p.to] = [p.to, p.from]; p.lane = -p.lane; p.stuck = 0; } } else p.stuck = Math.max(0, p.stuck - dt);
      p.pos.y += (this.col.floor(p.pos.x, p.pos.z, 0.2, p.pos.y + 0.45) - p.pos.y) * damp(16, dt);
      if (!p.root.visible) continue;
      const side = wrapAngle(Math.atan2(dx, dz) - p.yaw), look = d < 6 && Math.abs(side) < 1.6 ? clamp(side, -1.1, 1.1) : 0;
      p.root.position.set(p.pos.x, p.pos.y, p.pos.z); p.root.rotation.y = p.yaw; const near = d < 32; p.frame = (p.frame ?? 0) + 1; p.acc = (p.acc ?? 0) + dt; if (near || p.frame % 2) { p.rig.update({ dt: p.acc, mode: p.speed > 0.15 ? 'walk' : 'stand', speed: Math.max(0.3, p.speed), look }); p.acc = 0; }
    }
  }
  /** Keep the player from walking through anybody. */
  push(pos, r, others = []) { for (const p of [...this.list, ...others]) { if (p.away) continue; const dx = pos.x - p.pos.x, dz = pos.z - p.pos.z, d = Math.hypot(dx, dz), m = r + 0.26; if (d < m && d > 1e-3 && Math.abs(pos.y - p.pos.y) < 1.5) { pos.x += (dx / d) * (m - d); pos.z += (dz / d) * (m - d); } } }
}
