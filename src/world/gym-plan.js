// Where the gym stands and where everything in it is. The room itself is a model (see CREDITS.md); its numbers are in the
// model's own units and are turned into the city's metres here, so building, collision, light and training all agree. Pure sums.
import { LOTS, groundHeight } from './layout.js';

const S = 0.3, lot = LOTS.find((l) => l.gym), HI = Math.max(...[lot.x0, lot.cx, lot.x1].flatMap((x) => [lot.z0, lot.cz, lot.z1].map((z) => groundHeight(x, z)))), Y = HI + 0.16, OX = lot.x0 + 0.3 + 28.5 * S, OZ = lot.cz;
/** The model is turned half round, so that its doors open on the chowk. */
const at = (gx, gz) => ({ x: OX - gx * S, z: OZ - gz * S }), box = (x0, z0, x1, z1, h) => { const a = at(x1, z1), b = at(x0, z0); return { x0: a.x, z0: a.z, x1: b.x, z1: b.z, h: h * S }; };
export const GYM = {
  lot, s: S, x: OX, y: Y, z: OZ, high: 9 * S, at,
  room: box(-11.6, -11.6, 27.9, 11.6, 9), doors: [box(27, -10, 29, -6, 7.25), box(27, 6, 29, 10, 7.25)],
  lamps: [-7, 2.5, 12, 21.5].flatMap((gx) => [-5.5, 5.5].map((gz) => at(gx, gz))),
  solids: [box(-11.1, -4.9, -7.4, 3.3, 3.2), box(-4.4, 6.2, 0.2, 11.2, 8.4), box(3.7, 5, 8.7, 6.6, 1.95), box(3, 10, 6.7, 12, 4.4), box(7.8, 10, 12.9, 12, 2.6), box(9.5, -8, 13.8, -1, 0.6), box(16.5, -8, 20.8, -1, 0.6), box(9.5, -2.6, 13.8, -1, 5.3), box(16.5, -2.6, 20.8, -1, 5.3), box(5, -8, 7.1, -0.3, 3), box(0, -8, 2.1, -0.3, 3), box(23.6, 9.4, 25.4, 11.6, 5), box(14, 10.2, 21, 12, 4)],
};
/** kind: how you train there. h: the height of whatever you lie, stand or run on. yaw: which way you face. gain: strength and stamina from one good set. */
const station = (kind, name, verb, gx, gz, yaw, h, gain, near = 1.5) => ({ kind, name, verb, ...at(gx, gz), y: Y + h, yaw: yaw + Math.PI, gain, near });
export const STATIONS = [
  station('bench', 'Bench press', 'Bench press', 6.16, 5.79, Math.PI / 2, 0, [13, 2]),
  station('squat', 'Squats', 'Squat with the bar', -2.1, 9.35, Math.PI, 0, [13, 3], 1.9),
  station('curl', 'Curls', 'Curl the dumbbells', 10.35, 8.7, Math.PI, 0, [11, 1], 1.0),
  station('run', 'Treadmill', 'Run on the treadmill', 11.65, -4.7, 0, 0.19, [1, 15], 1.7),
  station('press', 'Press-ups', 'Do press-ups', 17.5, 7, Math.PI / 2, 0.09, [7, 7], 1.2),
];
export const BENCH = 1.92 * S, BAR = { ...at(-2.04, 9.85), y: Y + 5.17 * S };
export const indoors = (p) => { const r = GYM.room; return p.x > r.x0 - 0.3 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y > Y - 0.6 && p.y < Y + GYM.high; };
