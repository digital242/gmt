// The garage of the haveli: a place for everything he can own that has wheels, and the way out of each. Pure data: no rendering, no DOM.
import { FLEET } from './showroom-plan.js';
import { SPEC } from '../vehicles/vehicle.js';
import { SHED, inShed } from './estate-plan.js';

const RUNABOUTS = new Set(['scooter', 'super']); // described with their models, which are not needed here
const I = SHED.in, wheels = [{ id: 'maharani', kind: 'car' }, { id: 'bijlee', kind: 'bike' }, ...FLEET].filter((q) => q.id !== 'makara'), two = (q) => RUNABOUTS.has(q.kind) || SPEC[q.kind]?.wheels === 2, row = (n, x0, x1, z, yaw, lane) => Array.from({ length: n }, (_, i) => ({ x: x1 - ((x1 - x0) * (i + 0.5)) / n, z, yaw, lane }));
/** Three rows of cars, two of them back to back, and the bikes along the wall. */
export const PLACES = { cars: [...row(12, I.x0, I.x1, -29.3, 0, SHED.lanes[0]), ...row(10, I.x0, -40.2, -19.42, Math.PI, SHED.lanes[0]), ...row(10, I.x0, -40.2, -14.42, 0, SHED.lanes[1])], bikes: row(26, I.x0, I.x1, -5.72, Math.PI, SHED.lanes[1]) };
/** Tail against the wall, or against the line between two rows: they are not all the same length. */
const snug = (q, b, i) => { const tail = Math.max(...(SPEC[q.kind]?.boxes ?? [[-1.9, 0.75]]).map(([a, r]) => r - a)); return { ...b, z: i < 12 ? I.z0 + 0.04 + tail : i < 22 ? -16.94 - tail : -16.86 + tail }; };
/** id: where it stands, for good. */
export const BAY = new Map([...wheels.filter((q) => !two(q)).map((q, i) => [q.id, snug(q, PLACES.cars[i], i)]), ...wheels.filter(two).map((q, i) => [q.id, PLACES.bikes[i]])]);
export const atHome = (id, p) => { const b = BAY.get(id); return !!b && Math.hypot(b.x - p.x, b.z - p.z) < 0.6; };
export { SHED, inShed };
