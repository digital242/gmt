// The two parts of the story you watch rather than play, as plain numbers: who stands where, when, and where the camera is.
// Both happen on the ordinary street, in one unbroken move of the camera. Pure logic: no rendering, no DOM.
import { clamp, lerp, smooth } from '../core/math.js';
import { GRILLE, SPAWN } from '../world/layout.js';

export const BIN = { x: SPAWN.x + 1.5, z: SPAWN.z, r: 0.34, h: 0.5 };
export const YARD = { bike: [31.7, 44.9], block: [31.6, 44.7], end: { x: 33.9, z: 47.1, yaw: Math.PI + 0.35 }, iqbal: { x: 30.7, z: 46.9, yaw: 1.7 } };
/** A value along keys [t, ...numbers], passing smoothly through every one of them. */
export function along(keys, t) {
  const n = keys.length - 1; let i = 0; while (i < n - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1), p = keys[i - 1], q = keys[i + 2];
  return a.slice(1).map((v, k) => { const e = b[k + 1], m0 = p ? (e - p[k + 1]) / (b[0] - p[0]) : 0, m1 = q ? (q[k + 1] - v) / (q[0] - a[0]) : 0, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * e + (u3 - u2) * h * m1; });
}
/** Straight from key to key: for clocks. */
const steps = (keys, t) => { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++; return lerp(keys[i][1], keys[i + 1][1], clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), 0, 1)); };
/** Somebody walking a line of [t, x, z]: where, how fast, and which way they face while they move. */
export function walker(keys, t, rest) { const [x, z] = along(keys, t), [x1, z1] = along(keys, t + 0.05), [x0, z0] = along(keys, t - 0.05), dx = (x1 - x0) / 0.1, dz = (z1 - z0) / 0.1, speed = Math.hypot(dx, dz); return { x, z, speed, yaw: speed > 0.12 ? Math.atan2(dx, dz) : rest }; }

/** The morning you were left. The bin stands where the city puts what it does not want. */
export const LEFT = {
  len: 18.6,
  say: [[0.6, 'cap', 'Dheradhun, twenty-four years ago', 3.6], [6.3, 'cap', 'Nobody had wanted a child. She had been told so every day.', 4.6], [11.6, 'cap', 'So she left you where the city leaves what it does not want.', 4.8], [15.35, 'cue', 'creak'], [16.1, 'cue', 'tip']],
  at(t) {
    const face = Math.atan2(BIN.x - 2.15, BIN.z - 58.72), m = walker([[0, -1.7, 70.5], [3.2, -0.2, 63.4], [5.6, 2.15, 58.72], [11.1, 2.15, 58.72], [13.2, 0.9, 61.6], [14.1, 0.85, 61.9], [18.6, -2.2, 71.5]], t, t > 13 ? Math.PI - 0.55 : face);
    const kneel = smooth(5.5, 6.9, t) - smooth(9.9, 11, t), low = smooth(6.7, 8.3, t), free = smooth(9, 9.7, t), tip = Math.min(1, Math.max(0, (t - 16.0) / 0.95) ** 2.2), out = smooth(16.7, 18.4, t);
    return {
      mother: { ...m, kneel, hold: 1 - free }, bin: tip * Math.PI / 2 + (tip > 0 && tip < 1 ? 0 : Math.sin(clamp((t - 15.2) / 0.8, 0, 1) * Math.PI * 4) * 0.05 * (t < 16 ? 1 : 0)),
      baby: { low, tip, out, look: Math.sin(t * 0.9) * 0.3 },
      cam: along([[0, -2.9, 2.3, 74.5, -0.5, 1.2, 64], [3.2, -1.7, 1.75, 67.4, 1.4, 1.0, 58], [5.4, 0.1, 1.25, 57.1, 2.1, 1.02, 58.6], [7.4, 1.9, 1.2, 56.0, 2.45, 0.66, 58.4], [9.4, 2.9, 1.12, 55.9, 2.55, 0.55, 58.3], [11.4, 3.3, 0.85, 55.5, 2.5, 0.66, 58.5], [13.8, 3.3, 0.85, 55.6, 2.0, 0.75, 60.5], [16.2, 0.4, 0.8, 55.9, 2.3, 0.35, 58.1], [18.6, -0.7, 0.75, 57.6, 1.3, 0.28, 58]], t),
    };
  },
};

/** Twenty-four years, from the gate to the garage. */
export const RAISED = {
  len: 34,
  // The nights fall when somebody has to be older on the other side of them.
  nights: { teen: 22.3, grown: 28 },
  say: [[4.5, 'say', 'Iqbal', 'Now who leaves a song sitting in the dust?'], [7.6, 'say', 'Iqbal', 'Come. You are mine now, then.'], [11.2, 'cap', 'Iqbal mended bicycles. He had room for one more broken thing.', 5], [17.6, 'cap', 'He taught you to listen to a machine before you touch it.', 4.2], [23.4, 'cap', 'He never said where he found you. You never asked.', 4], [28.6, 'cue', 'years'], [30.3, 'say', 'Iqbal', 'This was on your foot the day I found you. I should have said so sooner.']],
  sky: (t) => steps([[8, 0.17], [11.4, 1.5], [14, 2.45], [16.8, 3.5], [19.6, 4.45], [22.3, 5.5], [25.1, 6.45], [28, 7.5], [33.2, 8.83]], t),
  /** from: where the baby sits at the gate. */
  at(t, from) {
    const p = { x: from.x - 0.22, z: from.z + 0.62 }, face = Math.atan2(from.x - p.x, from.z - p.z), i = walker([[0, -4.2, 25.2], [2.4, -1.7, 19.6], [3.7, p.x, p.z], [7.5, p.x, p.z], [9.4, 3.2, 19.4], [13.4, 10.6, 26.6], [15.6, 14.8, 30.8]], t, face), young = t < RAISED.nights.teen, boy = t > 14.8 && t < RAISED.nights.grown, E = YARD.end;
    const give = smooth(29.6, 30.6, t) - smooth(32.4, 33.2, t), reach = smooth(18.4, 19.2, t) - smooth(20.3, 21, t);
    return {
      iqbal: t < 15.6 ? { ...i, kneel: smooth(3.7, 4.9, t) - smooth(6, 7.2, t), hold: smooth(4.7, 5.6, t), pose: 'part' } : t < RAISED.nights.grown ? (young ? { x: 31.05, z: 44.6, yaw: 1.35, pose: 'mend', speed: 0 } : { x: 30.95, z: 45.7, yaw: 2.4, pose: 'watch', speed: 0 }) : { x: lerp(YARD.iqbal.x, 32.95, smooth(28, 29.6, t) - smooth(32.6, 34, t)), z: lerp(YARD.iqbal.z, 46.95, smooth(28, 29.6, t) - smooth(32.6, 34, t)), yaw: Math.atan2(E.x - 32.9, E.z - 46.95), pose: 'give', give, speed: 0 },
      baby: t < 15.6 ? { up: smooth(5.2, 6.6, t) } : null,
      child: !boy ? null : young ? { who: 'veer_boy', x: 32.55, z: 45.75, yaw: -2.45, give: reach } : { who: 'veer_teen', x: 32.4, z: 44.35, yaw: -1.2, pose: 'mend' },
      grown: t >= RAISED.nights.grown ? { ...E, yaw: lerp(-1.65, E.yaw - Math.PI * 2, smooth(32.4, 34, t)), take: give } : null,
      hero: t < 8 ? from : { x: along([[8, from.x], [16.4, 33], [34, 33]], t)[0], z: along([[8, from.z], [16.4, 44.5], [34, 45.5]], t)[0] },
      cam: along([[0, from.x + 0.9, 1.15, from.z + 3.0, from.x, 0.45, from.z], [2.8, from.x + 1.7, 0.9, from.z + 2.5, from.x - 0.3, 0.72, from.z + 0.9], [5.6, from.x + 1.9, 0.95, from.z + 1.7, from.x, 0.72, from.z + 0.35], [8.2, from.x + 3.6, 1.4, from.z + 0.9, from.x + 0.7, 1.15, from.z + 1.8], [10, from.x + 5.6, 2.2, from.z + 0.3, 4.6, 1.15, 21], [12.4, 9.6, 5.0, 18.2, 11.2, 1.1, 27.4], [14.8, 22, 6.2, 31, 29.5, 1.6, 41.5], [17.2, 34.7, 1.9, 41.3, 31.9, 1.0, 45], [22, 34.95, 1.55, 45.2, 31.8, 0.95, 45], [27.6, 34.7, 1.6, 48.4, 32.2, 1.05, 45], [29.8, 33.8, 1.52, 49.6, 33.35, 1.2, 46.9], [32.2, 34.0, 1.6, 49.9, 33.5, 1.25, 46.8], [34, 34.9, 1.85, 50.2, 33.6, 1.35, 45.6]], t),
    };
  },
};
export const gate = GRILLE;
