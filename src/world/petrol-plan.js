// Where the six petrol pumps are, and where one stops to have the tank filled. Pure data and sums.
import { SITES, out } from './sites.js';
export const G0 = 0.14, mul = (hex, k) => ((Math.min(255, ((hex >> 16) & 255) * k) << 16) | (Math.min(255, ((hex >> 8) & 255) * k) << 8) | Math.min(255, (hex & 255) * k)) >>> 0;
export const PUMPS = SITES.filter((q) => q.kind === 'petrol').map((q) => ({ id: q.id, name: q.name, x: q.x, z: q.z, stops: [-0.6, 5.6].flatMap((z) => [-3.4, 3.4].map((x) => out(q, x, z))) }));
/** The station whose pump this is near enough to, or null. */
export const pumpAt = (p, r = 4.4) => PUMPS.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 26 && q.stops.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < r)) ?? null;
export const nearestPump = (p) => PUMPS.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));
