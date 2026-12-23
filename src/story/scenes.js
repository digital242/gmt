// The new watched moments, as plain numbers: who stands where, when, and where the camera is. Each one is a single move of
// the camera on the ordinary street. Pure logic: no rendering, no DOM.
import { clamp, lerp, smooth } from '../core/math.js';
import { along, walker } from './childhood.js';
import { SPOT } from './youth.js';

const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), ease = (t, a, b) => smooth(a, b, t);
/** From wherever somebody was to their mark, without a jump. */
const to = (from, mark, t, sec = 1.4) => { const k = ease(t, 0, sec), d = Math.hypot(mark.x - from.x, mark.z - from.z), go = t < sec && d > 0.2; return { x: lerp(from.x, mark.x, k), z: lerp(from.z, mark.z, k), yaw: go ? face(from, mark) : mark.yaw, speed: go ? Math.min(3, d / sec) : 0 }; };

/** What he saw between two sacks of onions, the evening he was nine. */
export const PRICE = {
  name: 'price', len: 45,
  say: [[1.2, 'say', 'Rane', 'Nine years, Iqbal. And you are still feeding it.'], [5.2, 'say', 'Iqbal', 'Him. I am still feeding him.'], [8.8, 'say', 'Rane', 'What is left at that gate belongs to the people under it. That is not cruelty. That is bookkeeping.'], [14.6, 'say', 'Iqbal', 'He belongs to breakfast at seven.'], [18, 'say', 'Rane', 'Then pay for his breakfast. To me. Every month, until one of you stops.'], [23.2, 'cap', 'Iqbal signs. He does not read it.', 3.6], [27.4, 'cue', 'drop'], [29, 'say', 'Rane', 'And there is the expense itself.'], [33.6, 'say', 'Rane', 'Keep this. A man in the city gave it to me, the year you were born.'], [38.4, 'say', 'Rane', 'Grow slowly.'], [40, 'cue', 'coin']],
  sky: (t, from) => from + (0.91 - from) * ease(t, 0, 20),
  at(t, from) {
    const boy = to(from, { ...SPOT.hide, yaw: t < 28 ? face(SPOT.hide, { x: 31.4, z: 45.4 }) : -Math.PI / 2 }, t, 1.2), R = { x: 31.7, z: 45.1 }, I = { x: 30.6, z: 46.1 }, r = walker([[0, R.x, R.z], [29.2, R.x, R.z], [30.6, 32.2, 43.2], [32.6, 33.1, 39.4], [33.4, 33.6, 38.7], [39.6, 33.6, 38.7], [41.4, 32.4, 36.4], [45, 24.5, 34.6]], t, t < 28.4 ? face(R, I) : t < 30 ? face(R, SPOT.hide) : Math.PI / 2), kneel = ease(t, 33, 34.2) - ease(t, 38.6, 39.6), give = ease(t, 34.4, 35.4) - ease(t, 38.2, 39), sign = ease(t, 22.6, 23.4) - ease(t, 26, 27), M = [walker([[0, 34.9, 48.8], [38, 34.9, 48.8], [40.5, 32.5, 42.4], [45, 27, 36]], t, 0.2), walker([[0, 30.2, 41.3], [38, 30.2, 41.3], [40, 30.8, 38.4], [45, 23.5, 36]], t, -0.6)];
    return {
      actors: { hero: { ...boy, crouch: 1 - ease(t, 28, 29.4), look: t > 30 ? 0 : 0.1, ...(give > 0 && t > 35 && { arms: { R: [-0.04, 0.92, 0.36] }, hold: give }) }, rane: { ...r, kneel, bow: 0, ...(give > 0 ? { arms: { R: [-0.1, 0.8, 0.5] }, hold: give } : r.speed < 0.2 && { arms: { R: [-0.27, 0.93, 0.16] }, hold: 1 }), look: t < 28 ? Math.sin(t * 0.5) * 0.15 : 0, cane: true }, iqbal: { ...I, yaw: face(I, R), speed: 0, look: 0, gaze: 0.12 + sign * 0.3, ...(sign > 0 && { arms: { R: [-0.1, 1.12, 0.42], L: [0.12, 1.05, 0.4] }, hold: sign }) }, thug1: M[0], thug2: M[1] },
      coin: t > 34.6 && t < 45 ? (t < 37 ? 'rane' : 'hero') : null, paper: sign > 0.2 ? 'iqbal' : null,
      cam: along([[0, 36.1, 1.22, 37.0, 32.2, 1.05, 44.6], [3.6, 35.9, 1.3, 38.2, 31.6, 1.2, 45.1], [6.6, 35.9, 1.5, 42.4, 31.4, 1.35, 45.4], [9.4, 34.0, 1.6, 46.9, 31.4, 1.5, 45.4], [12.4, 31.9, 1.6, 48.0, 31.5, 1.55, 45.3], [17, 31.4, 1.62, 47.7, 31.5, 1.58, 45.2], [21.6, 32.1, 1.55, 47.9, 31.1, 1.42, 45.6], [25.4, 32.5, 1.5, 47.3, 30.8, 1.22, 46.0], [28.4, 34.4, 1.55, 46.6, 31.9, 1.4, 44.6], [31, 36.1, 1.55, 42.4, 32.7, 1.2, 41.6], [33.4, 36.2, 1.2, 38.4, 33.9, 1.0, 38.9], [36, 35.2, 1.0, 37.5, 33.9, 0.92, 38.7], [39.4, 35.4, 1.1, 37.2, 33.8, 1.0, 38.7], [45, 36.2, 1.35, 37.0, 33.4, 0.9, 38.6]], t),
    };
  },
};

export const WELLSIDE = { rane: { x: 0.2, z: 20.6 }, tara: { x: -2.6, z: 20.5 }, hold: [[-3.35, 20.15], [-1.9, 20.0]], flank: [[3.6, 20.3], [5.0, 19.7]], hero: { x: 0.5, z: 27.4, yaw: Math.PI } };
/** He is waiting at the gate where it all began. */
export const TAKEN = {
  name: 'taken', len: 24,
  say: [[1.4, 'say', 'Rane', 'Five books. Thirty years of handwriting. Do you know what that costs me?'], [6, 'say', 'Tara', 'Do not answer. He likes it when they answer.'], [9.2, 'say', 'Rane', 'She owes me eight years. You owe me from the day you were born. I remember you. You dropped something.'], [15.2, 'say', 'Hedzi', 'Let her go.'], [17.4, 'say', 'Rane', 'Come here and write that down.'], [21.4, 'cue', 'draw']],
  sky: (t, from) => from + (0.93 - from) * ease(t, 0, 9),
  at(t, from) {
    const W = WELLSIDE, hero = to(from, { ...W.hero, yaw: face(W.hero, W.rane) }, t, 2.2), step = ease(t, 19.6, 21.6), r = { x: W.rane.x, z: W.rane.z + step * 1.2, yaw: 0.02, speed: step > 0 && step < 1 ? 0.7 : 0 }, lift = ease(t, 20.8, 21.8), sway = Math.sin(t * 2.1) * 0.05;
    return {
      actors: { hero: { ...hero, look: 0 }, rane: { ...r, look: t > 5.6 && t < 9 ? -0.5 : 0, cane: true, drawn: lift > 0.5, arms: { R: lift > 0 ? [lerp(-0.27, -0.08, lift), lerp(0.93, 1.16, lift), lerp(0.16, 0.5, lift)] : [-0.27, 0.93, 0.16] }, hold: 1 }, tara: { x: W.tara.x + sway, z: W.tara.z, yaw: 0.35 + sway * 2, speed: 0, look: t > 6 && t < 9 ? 0.6 : 0.2, arms: { L: [0.12, 1.0, -0.2], R: [-0.12, 1.0, -0.2] }, hold: 1 } },
      cam: along([[0, 3.4, 1.9, 31.0, 0.4, 1.35, 24], [4.4, 2.6, 1.55, 25.6, 0.0, 1.45, 20.9], [7.4, -0.4, 1.5, 23.6, -2.4, 1.35, 20.5], [10.6, 1.9, 1.5, 23.4, 0.3, 1.55, 20.8], [14.2, 1.3, 1.6, 24.7, 0.5, 1.5, 27.2], [16.8, 1.2, 1.6, 25.1, 0.5, 1.5, 27.3], [19.4, 1.7, 1.45, 24.4, 0.3, 1.4, 21.0], [24, 2.0, 1.95, 31.6, 0.3, 1.3, 23.6]], t),
    };
  },
};

/** Beaten, on one knee, and still the one who knows something. from: { x, z, yaw, r, m }: where the three of them were when he fell. */
export const BROKEN = {
  name: 'broken', len: 49,
  say: [[2, 'say', 'Rane', 'Good. He said you would be like this.'], [5.4, 'say', 'Hedzi', 'Who said?'], [7.4, 'say', 'Rane', 'Ask the old man what you cost him. Then ask who was ready to pay so that you were never born at all.'], [13.6, 'say', 'Hedzi', 'You dropped this. I was nine.'], [15.4, 'cue', 'toss'], [17, 'say', 'Rane', 'That was never mine. The lion is on half the banks in the capital. And on two ministers.'], [22.6, 'say', 'Rane', 'Your father, boy. The biggest thief in this country, and they stand up when he comes in.'], [28.4, 'say', 'Tara', 'And his mother?'], [30.4, 'say', 'Rane', 'She was told every day that nobody wanted a child. In the end she believed it, or she ran from it. Ask her. If you can find her.'], [37.4, 'say', 'Rane', 'You only beat the man who collects.'], [42, 'cap', 'He goes down into the well, one step at a time, and nobody stops him.', 5.5]],
  sky: (t, from) => from + (1.0 - from) * ease(t, 6, 40),
  at(t, from) {
    const r = from.r, out = Math.atan2(from.x - r.x, from.z - r.z), at = (a, d) => ({ x: r.x + Math.sin(out + a) * d, z: r.z + Math.cos(out + a) * d }), H = at(-0.12, 2.3), T = at(0.55, 2.5), hero = to(from, { ...H, yaw: face(H, r) }, t, 1.6), tara = to(from.m, { ...T, yaw: face(T, r) }, t, 1.8), up = ease(t, 38.8, 40.6), toss = ease(t, 14.4, 15) - ease(t, 15.4, 16.4), gone = walker([[0, r.x, r.z], [40.6, r.x, r.z], [43, lerp(r.x, 0, 0.7), lerp(r.z, 18.4, 0.7)], [44.4, 0, 18.2], [49, 0, 9]], t, out), knee = 1 - up, c = (a, d, y, look, ly) => { const p = at(a, d); return [p.x, y, p.z, look.x, ly, look.z]; }, G = { x: 0, z: 13 };
    return {
      actors: { hero: { ...hero, look: 0, ...(toss > 0 && { arms: { R: [-0.1, 1.05 + toss * 0.12, 0.5] }, hold: toss }) }, tara: { ...tara, look: 0 }, rane: { ...gone, kneel: knee * ease(t, 0, 0.6), bow: 0.35 - ease(t, 1.4, 3) * 0.35, gaze: t < 1.4 ? 0 : -0.42 * ease(t, 1.4, 3) * knee, look: t > 28 && t < 31 ? 0.5 : 0, walk: true, hurt: true } },
      coin: t > 14.4 ? (t < 15.4 ? 'hero' : 'ground') : null, spot: at(0, 0.75),
      cam: along([[0, ...c(1.3, 4.2, 1.75, r, 0.9)], [3.4, ...c(1.25, 2.4, 1.15, r, 0.95)], [6.4, ...c(-2.5, 1.7, 1.5, H, 1.45)], [9.6, ...c(-0.62, 2.0, 1.12, r, 0.98)], [14, ...c(-1.5, 2.6, 1.4, at(0, 1.4), 1.1)], [17.4, ...c(-0.7, 1.9, 1.05, r, 0.98)], [24, ...c(-0.36, 1.45, 1.1, r, 1.02)], [28.8, ...c(-0.9, 2.2, 1.5, T, 1.35)], [32.4, ...c(-0.62, 1.75, 1.1, r, 1.0)], [38, ...c(-0.8, 2.3, 1.3, r, 1.1)], [42, ...c(-0.1, 4.4, 1.8, { x: lerp(r.x, 0, 0.6), z: lerp(r.z, 18.4, 0.6) }, 1.1)], [49, ...c(0.25, 4.6, 2.1, G, -0.6)]], t),
    };
  },
};
export const SCENES = { price: PRICE, taken: TAKEN, broken: BROKEN };
