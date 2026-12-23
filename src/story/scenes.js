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
  say: [[2, 'say', 'Rane', 'Good. He said you would be like this.'], [5.4, 'say', 'Hedzi', 'Who said?'], [7.4, 'say', 'Rane', 'Ask the old man what you cost him. Then ask who was ready to pay so that you were never born at all.'], [13.6, 'say', 'Hedzi', 'You dropped this. I was nine.'], [15.4, 'cue', 'toss'], [17, 'say', 'Rane', 'That was never mine. The lion is on half the banks in Kharghar. And on two ministers.'], [22.6, 'say', 'Rane', 'Your father, boy. The biggest thief in this country, and they stand up when he comes in.'], [28.4, 'say', 'Tara', 'And his mother?'], [30.4, 'say', 'Rane', 'She was told every day that nobody wanted a child. In the end she believed it, or she ran from it. Ask her. If you can find her.'], [37.4, 'say', 'Rane', 'You only beat the man who collects.'], [42, 'cap', 'He goes down into the well, one step at a time, and nobody stops him.', 5.5]],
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

// ------------------------------------------------------------------ Kharghar
/** On the steps of the bank: somebody who has been watching from across the road. */
export const LANE = {
  name: 'lane', city: true, len: 40,
  say: [[1, 'say', 'Nargis', 'Those steps. Nobody has been thrown down them twice and come back up.'], [5.6, 'say', 'Hedzi', 'Who is he?'], [7.4, 'say', 'Nargis', 'Devraj Kesari. The bank, the cement, the newspaper, two ministers. That is his lion. Where did you get that face?'], [14.6, 'say', 'Hedzi', 'It came with me.'], [17, 'say', 'Nargis', 'A girl used to sing in my picture house, between the reels. One evening she went up in his lift. She came down with an envelope for a doctor.'], [25, 'say', 'Nargis', 'She kept the money. And she kept you. For a night, anyhow.'], [30, 'say', 'Hedzi', 'What was her name?'], [32, 'say', 'Nargis', 'Ask him. He had everything else of hers. I am Nargis. Come to Naaz Talkies, and we will see what you can do besides fall.']],
  sky: (t, from) => from,
  at(t, from) {
    const H = { x: 816.4, z: 30.9 }, N = { x: 813.7, z: 30.8 }, hero = to(from, { ...H, yaw: face(H, N) }, t, 1.6), n = walker([[0, 800.5, 31.4], [6.2, N.x, N.z], [36.4, N.x, N.z], [40, 805.5, 31.5]], t, face(N, H)), hand = ease(t, 7.6, 8.4) - ease(t, 11.6, 12.4);
    return { actors: { hero: { ...hero, look: 0 }, nargis: { ...n, look: t > 25 && t < 29 ? -0.5 : 0, ...(hand > 0 && { arms: { R: [-0.3, 1.45, 0.4] }, hold: hand }) } },
      cam: along([[0, 819.6, 1.7, 33.2, 812, 1.4, 31.2], [4.6, 818.2, 1.65, 32.9, 813.5, 1.5, 30.9], [7.6, 816.3, 1.62, 32.7, 813.7, 1.52, 30.8], [13.6, 815.5, 1.62, 32.4, 814.0, 1.56, 30.8], [16.2, 813.9, 1.6, 32.8, 816.2, 1.6, 30.9], [20, 814.9, 1.55, 33.0, 814.6, 1.5, 30.9], [25, 815.6, 1.6, 32.3, 813.9, 1.55, 30.8], [30, 813.6, 1.62, 32.6, 816.3, 1.62, 30.9], [33.4, 816.1, 1.6, 32.6, 813.8, 1.52, 30.8], [40, 819.4, 1.85, 32.8, 812.6, 1.4, 31]], t) };
  },
};
const UP = 86.41, DESK = { x: 880, z: -17.2 };
/** Eighty-six metres up, among his own people, with the lights of the city under him: the man himself. */
export const FATHERS = {
  name: 'father', city: true, len: 56,
  say: [[2.4, 'say', 'Kesari', 'Eighty-six metres. I had it built so that nobody could walk in on me.'], [7.2, 'say', 'Hedzi', 'Devraj Kesari.'], [9, 'say', 'Kesari', 'Say it properly. People pay to say it properly.'], [13.4, 'say', 'Kesari', 'You have my jaw. I saw it on the lobby camera, and I let the lift come up. I notice everything I have paid for.'], [20.4, 'say', 'Hedzi', 'You paid for me not to be here.'], [23.4, 'say', 'Kesari', 'I paid a doctor. It was a busy year. I was becoming somebody, and she sang in a picture house.'], [29.8, 'say', 'Hedzi', 'You told her every day that nobody wanted a child.'], [33.2, 'say', 'Kesari', 'Nobody did. And look at it. Rane’s five books, torn up by hand. My own car, out of my own yard. You are the only thing she ever gave me that turned a profit.'], [41.6, 'say', 'Kesari', 'So. A black suit, two ministers, everything you can see from here. All you do is forget her.'], [46.8, 'say', 'Hedzi', 'What was her name?'], [48.8, 'say', 'Kesari', 'I never asked.'], [51, 'say', 'Kesari', 'Gentlemen. My son is tired. Help him lie down.']],
  sky: (t, from) => from,
  at(t, from) {
    const H = { x: 880, z: -6.4 }, k = walker([[0, DESK.x, DESK.z], [7.6, DESK.x, DESK.z], [13, 880.2, -9.7], [51.4, 880.2, -9.7], [54.6, 880.6, -13.6], [56, 880.6, -13.6]], t, t < 5.6 ? Math.PI : t > 53 ? 0.02 : face({ x: 880.2, z: -9.7 }, H)), hero = to(from, { ...H, yaw: Math.PI }, t, 3), puff = (a) => ease(t, a, a + 0.9) - ease(t, a + 2, a + 2.9), lift = Math.max(puff(0.4), puff(10.4), puff(18), puff(30.4), puff(45.6)), point = ease(t, 41.8, 42.8) - ease(t, 45, 45.6);
    return { actors: { hero: { ...hero, y: UP, look: 0 }, kesari: { ...k, y: UP, look: t > 41.8 && t < 45 ? 0.7 : 0, cigar: lift > 0.55 ? 'mouth' : 'hand', draw: lift, arms: { R: lift > 0.02 ? [lerp(-0.26, -0.17, lift), lerp(1.12, 1.4, lift), lerp(0.24, 0.3, lift)] : [-0.26, 1.12, 0.24], ...(point > 0 && { L: [0.62, 1.5, 0.3] }) }, hold: 1, holdL: point } },
      cam: along([[0, 884.6, 88.5, -1.6, 880, 87.9, -14], [3.6, 882.6, 88.2, -7.6, 880, 88, -16.6], [7, 878.2, 88.1, -10.2, 880.1, 88.0, -6.6], [10.6, 882.0, 87.7, -7.2, 880.1, 88.15, -11.4], [14, 881.5, 88.0, -7.5, 880.1, 88.12, -9.8], [19.6, 881.0, 88.15, -8.0, 880.15, 88.16, -9.8], [22.6, 881.7, 88.2, -10.9, 880, 88.05, -6.5], [26, 881.8, 88.0, -7.7, 880.2, 88.12, -9.7], [30.8, 881.7, 88.2, -10.8, 880.0, 88.05, -6.5], [34.6, 881.8, 87.9, -7.0, 880.2, 88.1, -9.8], [40.6, 883.8, 88.8, -4.2, 879.8, 87.9, -11], [44.6, 879.0, 88.3, -5.0, 881.4, 88.0, -11], [47.6, 878.8, 88.1, -9.0, 880, 88.08, -6.5], [50, 881.0, 88.1, -8.0, 880.2, 88.15, -9.8], [53, 881.9, 88.2, -3.6, 880.4, 87.9, -11], [56, 881.2, 88.3, -2.6, 880.4, 87.6, -13]], t) };
  },
};
/** The same roof, afterwards. from.r: where he went down. */
export const HUMBLED = {
  name: 'humbled', city: true, len: 25,
  say: [[1.4, 'say', 'Kesari', 'That right hand. That is mine. You did not get that from her.'], [6, 'say', 'Hedzi', 'I got it from a man who mends bicycles.'], [9.2, 'say', 'Kesari', 'What do you want? Name it. Everybody has one.'], [13, 'say', 'Hedzi', 'I wanted to see what was so important.'], [16.2, 'say', 'Kesari', 'And?'], [17.6, 'say', 'Hedzi', 'It is a chair.'], [20, 'cap', 'His papers are on the desk. So is his chair. It is very quiet up here.', 5]],
  sky: (t, from) => from,
  at(t, from) {
    const r = from.r, out = Math.atan2(from.x - r.x, from.z - r.z), at = (a, d) => ({ x: r.x + Math.sin(out + a) * d, z: r.z + Math.cos(out + a) * d }), H = at(0, 2.1), hero = to(from, { ...H, yaw: face(H, r) }, t, 1.5), c = (a, d, y, q, ly) => { const p = at(a, d); return [p.x, UP + y, p.z, q.x, UP + ly, q.z]; };
    return { actors: { hero: { ...hero, y: UP, look: 0 }, kesari: { ...r, y: UP, yaw: out, speed: 0, kneel: ease(t, 0, 0.5), bow: 0.4 - ease(t, 1, 2.6) * 0.4, gaze: t < 1 ? 0 : -0.4 * ease(t, 1, 2.6), look: 0 } }, spot: r,
      cam: along([[0, ...c(1.1, 3.6, 1.8, r, 0.9)], [3.6, ...c(0.9, 2, 1.2, r, 1.05)], [6.6, ...c(2.3, 1.3, 1.45, H, 1.5)], [10, ...c(0.75, 1.7, 1.15, r, 1.05)], [14, ...c(2.2, 1.4, 1.5, H, 1.5)], [17.4, ...c(0.7, 2, 1.3, r, 1.05)], [21, ...c(1.0, 4, 2.0, r, 1.1)], [25, ...c(0.6, 4.6, 2.2, r, 1.2)]], t) };
  },
};
const SIDE = { x: 883.6, z: -19.9 }, TOP = 86.76, OUT = { x: 880, z: -0.6 };
/** Every name, sent to be printed. */
export const PRESS = {
  name: 'press', city: true, len: 33,
  say: [[1, 'say', 'Hedzi', 'Every name. Both ministers. The Herald prints at four.'], [5.2, 'say', 'Kesari', 'They will eat me alive.'], [7.6, 'say', 'Hedzi', 'No. They will write you down. Line by line. I know somebody who does that.'], [12.6, 'cap', 'By morning the lion is off the bank.', 4.6], [21.4, 'say', 'Kesari', 'She sang. That is all I kept. She sang.'], [22.4, 'cue', 'lullaby'], [27.4, 'cap', 'Nobody in the lift says anything all the way down.', 5]],
  sky: (t, from) => from + ((from < 0.2 ? 0.2 : 2.16) - from) * ease(t, 9.6, 18), day: true,
  at(t, from) {
    const r = from.r, k = walker([[0, r.x, r.z], [22.8, r.x, r.z], [29.4, OUT.x, OUT.z], [33, OUT.x, 2.6]], t, face(r, SIDE)), cop = (s, w) => walker([[0, OUT.x + s, 2.4], [13.4, OUT.x + s, 2.4], [18.8, r.x + s * 0.9, r.z + 1.1], [23.2, r.x + s * 0.9, r.z + 1.1], [29.8, OUT.x + s * 0.85, OUT.z + 0.3], [33, OUT.x + s * 0.7, 2.2]], t, face({ x: r.x + s, z: r.z + 1.1 }, r)), read = 1 - ease(t, 6, 7.4), up = ease(t, 16, 17.6);
    return { actors: { hero: { ...to(from, { ...SIDE, yaw: face(SIDE, r) }, t, 1.6), y: TOP, look: 0, ...(read > 0 && { arms: { R: [-0.1, 1.18, 0.42], L: [0.12, 1.16, 0.4] }, hold: read }) }, kesari: { ...k, y: UP, kneel: 1 - up, look: t > 21 && t < 23 ? 0.4 : 0 }, ...(t > 13 && { cop1: { ...cop(-1), y: UP, look: 0 }, cop2: { ...cop(1), y: UP, look: 0 } }) }, paper: read > 0.3 ? 'hero' : null,
      cam: along([[0, 881.4, 88.3, -16.4, 883.4, 88.0, -20], [4.4, 881.9, 88.3, -16.8, 883.5, 88.1, -20], [6.6, (r.x + 884) / 2, 88.2, r.z + 1.2, r.x, 87.4, r.z], [9, 885.4, 88.7, -17.2, r.x, 87.4, r.z], [13, 886.5, 90.6, -21.6, 878, 86.8, -6], [18, 886.2, 89.8, -19.4, 880, 87.2, -4], [21.6, r.x + 1.9, 88.15, r.z - 1.2, r.x, 88.05, r.z], [25.4, 884.4, 88.6, -15.4, 880, 87.7, -5], [33, 884.6, 89.2, -16.4, 880, 87.2, 1]], t) };
  },
};
/** The other thing you can do with a chair. */
export const CROWNED = {
  name: 'crowned', city: true, len: 30,
  say: [[1, 'say', 'Kesari', 'There. It fits. It always fits.'], [4.6, 'say', 'Hedzi', 'The lion stays. The name comes down.'], [8.4, 'say', 'Kesari', 'You will sound like me by winter.'], [11.8, 'say', 'Hedzi', 'Then somebody will come up in that lift for me.'], [16, 'cap', 'In Kharghar they answer the telephone with a new name. Mayabhai.', 5.4], [23, 'cap', 'He leaves the way she did. By the lift, with nothing in his hands.', 5.4]],
  sky: (t, from) => from + ((from < 0.2 ? 0.2 : 2.16) - from) * ease(t, 13, 22), day: true,
  at(t, from) {
    const r = from.r, C = { x: 880, z: -23.0 }, k = walker([[0, r.x, r.z], [17, r.x, r.z], [25.4, OUT.x, OUT.z], [30, OUT.x, 2.6]], t, face(r, { x: 880, z: -21 })), up = ease(t, 12.6, 14.4), D = { x: 883.2, z: -20.2 };
    return { actors: { hero: { ...to(from, { ...D, yaw: face(D, { x: 880, z: -6 }) }, t, 1.6), y: TOP, look: 0, arms: { R: [-0.42, 1.0, 0.24] }, hold: ease(t, 1.6, 2.6) }, kesari: { ...k, y: UP, kneel: 1 - up, look: 0 } }, seat: C,
      cam: along([[0, 881.6, 88.1, -15.8, 883, 88, -20.2], [4.2, 882.2, 88.2, -17.2, 883.1, 88.2, -20.2], [8.2, (r.x + 883) / 2, 88.2, r.z + 1.6, r.x, 87.4, r.z], [12, 881.9, 88.3, -17.4, 883.1, 88.25, -20.2], [17, 885.4, 89.4, -21.4, 879, 87.2, -8], [23.6, 885.0, 89.2, -21.0, 880, 87.3, -3], [30, 881.2, 88.7, -15.2, 882.6, 88.2, -20.2]], t) };
  },
};
export const SCENES = { price: PRICE, taken: TAKEN, broken: BROKEN, lane: LANE, father: FATHERS, humbled: HUMBLED, press: PRESS, crowned: CROWNED };
