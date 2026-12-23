// The way somebody came, remembered closely enough for a friend to follow it or a pursuer to run along it.
const KEEP = 700;
export class Trail {
  constructor() { this.clear(); }
  clear() { this.first = (this.first ?? 0) + (this.list?.length ?? 0); this.list = []; this.length = 0; this.acc = 0; }
  /** Index of the newest point. Indexes only ever grow, so a follower can hold on to one. */
  get end() { return this.first + this.list.length - 1; }
  at(i) { return this.list[i - this.first]; }
  record(c, dt) {
    const n = this.list[this.list.length - 1], p = c.pos, foot = c.mode === 'ground' && c.grounded, d = n ? Math.hypot(p.x - n.x, p.z - n.z, p.y - n.y) : 9; this.acc += dt;
    if (n && foot && n.foot && d < 0.5) return; if (n && !foot && !n.foot && this.acc < 0.05) return; if (d > 6) this.clear();
    const s = this.list.length ? d : 0; this.length += s;
    this.list.push({ x: p.x, y: p.y, z: p.z, yaw: c.yaw, foot, s: this.length, dt: foot ? 0 : this.acc, mode: c.mode, hold: c.hold && { ...c.hold }, since: c.since, span: c.span, shimmy: c.shimmy, vx: c.vel.x, vy: c.vel.y, vz: c.vel.z, air: c.airTime, depth: c.depth, under: c.under }); this.acc = 0;
    if (this.list.length > KEEP) { this.list.shift(); this.first++; }
  }
}
