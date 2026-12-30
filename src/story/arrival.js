// How it begins: a cab comes up the old street in the evening, with somebody in the back who has been away for five years and is
// practising what to say. It stops at a boarded-up garage. The man with the broom pays for it. Pure logic: no rendering, no DOM.
import { clamp, smooth } from '../core/math.js';
import { nearest, route } from '../vehicles/ways.js';
import { groundHeight } from '../world/layout.js';
import { along, walker } from './childhood.js';

const STOP = { x: 33.35, z: 43.4 }, LEN = 71, LEAVES = 57.5, HALT = 33.5; let line = null, away = null;
/** The way in, and the way out again, as rows of points with how far along each is. */
function lines() {
  if (line) return; const L = route(nearest({ x: -3, z: 182 })[0], nearest({ x: 31, z: 42 })[0]), over = (p) => smooth(70, 50, p.z) * (STOP.x - 31.6), P = L.filter((p) => p.z > STOP.z + 0.5).map((p) => ({ x: p.x + over(p), z: p.z })); P.push({ ...STOP }); line = measured(P);
  const O = route(nearest({ x: 31.6, z: 43 })[0], nearest({ x: -70, z: 34 })[0]).filter((p, i) => i > 0 && Math.hypot(p.x - 31.6, p.z - STOP.z) > 5); away = measured([{ ...STOP }, { x: STOP.x, z: STOP.z - 2.5 }, ...O]);
}
const measured = (P) => { let s = 0; return P.map((p, i) => ({ ...p, s: (s += i ? Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) : 0) })); };
const on = (L, s) => { let i = 0; while (i < L.length - 2 && L[i + 1].s < s) i++; const a = L[i], b = L[i + 1], k = clamp((s - a.s) / (b.s - a.s || 1), 0, 1); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; }, toward = (L, s) => { const a = on(L, Math.max(0, s - 1.4)), b = on(L, Math.min(L.at(-1).s, s + 1.6)); return Math.atan2(b.x - a.x, b.z - a.z); };
/** Where the cab is after t seconds. */
export function cabAt(t) {
  lines(); const L = line.at(-1).s; if (t < HALT) { const k = t / HALT, u = k < 0.8 ? k / 0.9 : 0.8 / 0.9 + (1 - ((1 - k) / 0.2) ** 2) * (0.1 / 0.9), v = (k < 0.8 ? 1 : (1 - k) / 0.2) * (L / HALT / 0.9); return { ...on(line, u * L), yaw: toward(line, u * L), v }; }
  if (t < LEAVES) return { ...STOP, yaw: Math.PI, v: 0 }; const q = t - LEAVES, s = Math.min(away.at(-1).s, 0.9 * q * q), y = toward(away, s), k = smooth(0, 3, s); return { ...on(away, s), yaw: Math.PI + Math.atan2(Math.sin(y - Math.PI), Math.cos(y - Math.PI)) * k, v: 1.8 * q };
}
/** A point that rides along: metres to the left, up, and ahead. */
const aboard = (c, l, y, a) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + s * a + k * l, y + (c.y ??= groundHeight(c.x, c.z)), c.z + k * a - s * l]; };
const OUT = { x: 31.55, z: 44.75 }, WINDOW = { x: 32.05, z: 42.75 }, END = { x: 30.95, z: 45.5 };
export const ARRIVAL = {
  name: 'arrival', len: LEN, end: END,
  say: [[0.6, 'cap', 'Dheradhun. Five years later', 4], [7.6, 'say', 'Viraj', 'Five years. The street got smaller.'], [11.4, 'say', 'Viraj', 'I left at night, with his savings and one shirt. He never called the police. That was the worst part.'],
    [17.6, 'say', 'Viraj', 'What do I say? Hello, Baba. I was in the area.'], [21.8, 'say', 'Driver', 'You are talking to yourself, brother.'], [24.4, 'say', 'Viraj', 'I am practising.'], [27, 'say', 'Driver', 'Then practise faster. We are here.'], [31.4, 'say', 'Viraj', 'He boarded it up.'],
    [36.4, 'say', 'Driver', 'Eighty rupees.'], [39.2, 'say', 'Viraj', 'All I have on me is his. I am not breaking it for a cab.'], [45, 'say', 'Rahim', 'Here. Keep the rest.'], [46.4, 'cue', 'coin'], [48.6, 'say', 'Driver', 'Your son?'], [51, 'say', 'Rahim', 'We will see.'], [57.4, 'cue', 'drop'],
    [58.6, 'say', 'Rahim', 'You are thinner.'], [61.4, 'say', 'Viraj', 'Baba. I brought the money back.'], [64.8, 'say', 'Rahim', 'I did not lose money, Viraj. Go in. If you can find the door behind those boards.']],
  sky: (t, from) => from,
  at(t) {
    const c = cabAt(t), inside = t < 35, face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), pay = smooth(44.6, 45.6, t) - smooth(47.6, 48.6, t);
    const R = walker([[0, 30.2, 47.6], [29, 30.2, 47.6], [31, 30.4, 46.6], [39.6, 30.4, 46.6], [41.4, 30.35, 44.4], [43.8, WINDOW.x - 0.1, WINDOW.z], [44, WINDOW.x, WINDOW.z], [52.2, WINDOW.x, WINDOW.z], [55.6, 30.55, 43.6], [LEN, 30.55, 43.6]], t, t < 29 ? -0.3 : t < 34 ? face({ x: 30.4, z: 46.6 }, c) : t < 44 ? face({ x: 30.4, z: 46.6 }, OUT) : t < 52.4 ? Math.PI / 2 : face({ x: 30.55, z: 43.6 }, END));
    const H = inside ? { x: c.x, z: c.z, yaw: c.yaw, speed: 0, aboard: true, look: t < 15 ? 0.75 * smooth(6.5, 8.5, t) : t < 21.6 ? 0.75 - 1.05 * smooth(17, 18.4, t) : t < 29 ? -0.3 + 0.3 * smooth(23.6, 24.6, t) : 0.9 * smooth(29.4, 30.6, t) } : walker([[35, OUT.x, OUT.z], [52.6, OUT.x, OUT.z], [54.4, END.x, END.z], [LEN, END.x, END.z]], t, t < 43 ? face(OUT, { x: c.x, z: 43 }) : t < 52.6 ? face(OUT, WINDOW) : face(END, { x: 30.55, z: 43.6 }));
    if (!inside) H.look = t < 38.6 ? 0 : t < 43 ? 0.12 * Math.sin(t * 2) : 0;
    const rides = [...aboard(c, 0.0 + Math.sin(t * 0.5) * 0.02, 1.14, -0.26), ...aboard(c, 0.3, 1.09, -1)], cam =
      t < 7 ? along([[0, 27.5, 0.9, 170.4, 14, 1.0, 174.6], [3.4, 28.2, 1.0, 169.6, 22, 1.0, 174.6], [7, 29.2, 1.3, 167.2, 31.4, 0.9, 170.5]], t)
      : t < 21.4 ? rides
      : t < 27 ? [...aboard(c, -2.7 + (t - 21.4) * 0.1, 1.35, 1.9), ...aboard(c, 0.1, 1.0, -0.5)]
      : t < 31.2 ? [...aboard(c, 0.02, 1.13, -0.62), ...aboard(c, -0.12, 1.02, 6)]
      : t < 35 ? along([[31.2, 30.3, 1.35, 49.4, 33, 1.0, 58], [33.4, 30.4, 1.4, 48.9, 33.2, 1.0, 46], [35, 30.6, 1.45, 48.6, 32.4, 1.15, 44]], t)
      : t < 43.4 ? along([[35, 30.35, 1.5, 40.4, 31.9, 1.3, 44.8], [39, 30.3, 1.52, 41.4, 31.7, 1.35, 44.8], [43.4, 30.2, 1.52, 41.8, 31.4, 1.35, 45]], t)
      : t < 52.8 ? along([[43.4, 30.5, 1.5, 39.6, 32.3, 1.25, 43], [48, 30.4, 1.5, 39.9, 32.3, 1.28, 43], [52.8, 30.2, 1.52, 40.4, 31.9, 1.3, 43.6]], t)
      : t > 58.3 && t < 61.2 ? along([[58.3, 31.42, 1.66, 44.86, 30.55, 1.63, 43.6], [61.2, 31.34, 1.66, 44.74, 30.55, 1.63, 43.6]], t)
      : t >= 61.2 && t < 64.6 ? along([[61.2, 31.5, 1.66, 44.3, 30.95, 1.66, 45.5], [64.6, 31.44, 1.67, 44.42, 30.95, 1.67, 45.5]], t)
      : t >= 64.6 && t < 68.4 ? along([[64.6, 31.36, 1.66, 44.78, 30.55, 1.63, 43.6], [68.4, 31.26, 1.66, 44.62, 30.55, 1.63, 43.6]], t)
      : t >= 68.4 ? along([[68.4, 33.2, 1.55, 42.5, 30.7, 1.34, 44.6], [LEN, 33.6, 1.55, 42.3, 30.7, 1.34, 44.6]], t)
      : along([[52.8, 35.6, 1.7, 41.4, 30.8, 1.3, 44.4], [58, 35.2, 1.65, 42.4, 30.7, 1.35, 44.5]], t);
    return { actors: { hero: H, iqbal: { ...R, look: 0, ...(pay > 0.02 && { arms: { R: [-0.12, 1.12, 0.52] }, hold: pay, bow: pay * 0.12 }) } }, taxi: c, coin: pay > 0.3 && t < 46.6 ? 'iqbal' : null, cam };
  },
};
