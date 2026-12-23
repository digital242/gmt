// Getting about without a map: head for a point and bend round whatever is in the way. Pure logic.
import { inTank } from '../world/layout.js';

const TRY = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 1.95, -1.95];
const open = (col, p, x, z, r) => { if (inTank(x, z, p.y)) return false; const f = col.floor(x, z, 0.2, p.y + 0.45); return p.y - f < 0.9 && !col.blocked(x, z, r, Math.max(p.y, f) + 0.46, p.y + 1.6); };
/** who carries { bend } between calls so nobody dithers in front of a post. Returns a unit direction, or nothing when boxed in. */
export function steer(col, who, p, to, r = 0.34) {
  const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz); if (d < 0.05) return { x: 0, z: 0 }; const a = Math.atan2(dx, dz), side = Math.sign(who.bend || 1);
  for (const k of TRY) { const b = a + k * side, s = Math.sin(b), c = Math.cos(b), near = Math.min(d, 0.8), far = Math.min(d, 1.7); if (open(col, p, p.x + s * near, p.z + c * near, r) && open(col, p, p.x + s * far, p.z + c * far, r)) { who.bend = k ? k * side : (who.bend || 1) * 0.98; return { x: s, z: c }; } }
  return { x: 0, z: 0 };
}
/** The newest place on somebody's trail that can be reached in a straight line. */
export function pickUp(trail, clear, p, look = 90) { for (let i = trail.end, n = 0; i >= trail.first && n < look; i -= 2, n++) { const q = trail.at(i); if (q.foot && Math.abs(q.y - p.y) < 2.6 && clear(p, q)) return q; } return null; }
