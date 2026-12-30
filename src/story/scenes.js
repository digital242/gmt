// The new watched moments, as plain numbers: who stands where, when, and where the camera is. Each one is a single move of
// the camera on the ordinary street. Pure logic: no rendering, no DOM.
import { clamp, lerp, smooth } from '../core/math.js';
import { along, walker } from './childhood.js';
import { ARRIVAL } from './arrival.js';
import { SPOT } from './youth.js';

const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), ease = (t, a, b) => smooth(a, b, t);
/** From wherever somebody was to their mark, without a jump. */
const to = (from, mark, t, sec = 1.4) => { const k = ease(t, 0, sec), d = Math.hypot(mark.x - from.x, mark.z - from.z), go = t < sec && d > 0.2; return { x: lerp(from.x, mark.x, k), z: lerp(from.z, mark.z, k), yaw: go ? face(from, mark) : mark.yaw, speed: go ? Math.min(3, d / sec) : 0 }; };

/** What he saw between two sacks of onions, the evening he was nine. */
export const PRICE = {
  name: 'price', len: 45,
  say: [[1.2, 'say', 'Bhairav', 'Nine years, Rahim. And you are still feeding it.'], [5.2, 'say', 'Rahim', 'Him. I am still feeding him.'], [8.8, 'say', 'Bhairav', 'What is left at that gate belongs to the people under it. That is not cruelty. That is bookkeeping.'], [14.6, 'say', 'Rahim', 'He belongs to breakfast at seven.'], [18, 'say', 'Bhairav', 'Then pay for his breakfast. To me. Every month, until one of you stops.'], [23.2, 'cap', 'Rahim signs. He does not read it.', 3.6], [27.4, 'cue', 'drop'], [29, 'say', 'Bhairav', 'And there is the expense itself.'], [33.6, 'say', 'Bhairav', 'Keep this. A man in the city gave it to me, the year you were born.'], [38.4, 'say', 'Bhairav', 'Grow slowly.'], [40, 'cue', 'coin']],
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
/** The steps of the stepwell, a flask of tea, and two people who have not decided about each other yet. */
export const MET = {
  name: 'met', len: 74,
  say: [[1, 'cap', 'The steps of the well. The tea comes out of a petrol flask', 4], [5, 'say', 'Ira', 'I was not going to brake this morning. I want you to know that.'], [9, 'say', 'Viraj', 'You braked.'], [11.4, 'say', 'Ira', 'Because you did not jump. Everybody jumps. You stood there and listened to my engine.'], [16.4, 'say', 'Viraj', 'It knocks. Third cylinder.'], [19.4, 'say', 'Ira', 'Eight years I have driven that car. You are the first who heard it.'],
    [24, 'cap', 'She was nineteen. A sick father, and four hundred rupees from a man with a cane', 5], [29.6, 'say', 'Ira', 'My father died that spring. The loan did not. So I drive for Bhairav, and every month I owe him more.'], [35.4, 'say', 'Viraj', 'How much is it now?'], [37.8, 'say', 'Ira', 'I stopped asking. What about you? Nobody in this town has your nose.'], [42.6, 'say', 'Viraj', 'I was left in a bin. Over there. A man who mends cars carried me home under his coat.'], [48, 'cue', 'lullaby'], [48.6, 'cap', 'Something hums, a long way down. They both look at the gate', 4], [53, 'say', 'Ira', 'So neither of us came here on purpose.'], [56.6, 'say', 'Viraj', 'You drive. I fix. He has five books.'], [60.4, 'say', 'Ira', 'And when there are no books left?'], [63, 'say', 'Viraj', 'Then you drive where you like.'], [66, 'say', 'Ira', 'Then you may sit in front.'], [69.4, 'cap', 'That is how it began: with a brake, and a knock in the third cylinder', 4.4]],
  sky: (t, from) => from,
  at(t, from) {
    const H = { x: 0.78, z: 25.5 }, T = { x: -0.62, z: 25.2 }, well = { x: 0, z: 19 }, hum = ease(t, 47.8, 49) - ease(t, 53.4, 54.6), pour = ease(t, 0.4, 1.2) - ease(t, 3.6, 4.4), give = ease(t, 4, 4.8) - ease(t, 7.6, 8.4), cup = ease(t, 5.4, 6.4), sip = (a) => ease(t, a, a + 0.7) - ease(t, a + 2, a + 2.8), h = to(from, { ...H, yaw: hum > 0.5 ? face(H, well) : face(H, T) }, t, 1.2), hs = sip(13.4) + sip(33) + sip(58.4), ts = sip(21.6) + sip(40.2), there = ease(t, 43.4, 44.2) - ease(t, 46.4, 47.2);
    return {
      actors: { hero: { ...h, look: hum > 0.5 ? 0 : 0.05 + Math.sin(t * 0.6) * 0.08, gaze: hs * -0.12, arms: there > 0.05 ? { R: [lerp(-0.12, -0.52, there), lerp(1.08, 1.4, there), lerp(0.36, 0.42, there)] } : { R: [lerp(-0.16, -0.05, hs), lerp(1.08, 1.47, hs), lerp(0.34, 0.2, hs)] }, hold: Math.max(cup, there) }, tara: { ...T, yaw: hum > 0.5 ? face(T, well) : face(T, H), speed: 0, look: -0.05 + Math.sin(t * 0.5 + 1) * 0.1, gaze: pour * 0.35 - ts * 0.12, arms: { R: [lerp(lerp(-0.16, -0.06, give), -0.05, ts), lerp(lerp(1.06, 1.16, give), 1.44, ts), lerp(lerp(0.32, 0.55, give), 0.2, ts)], ...(pour > 0.05 && { L: [0.06, lerp(1.0, 1.24, pour), 0.36] }) }, hold: 1 } },
      cam: along([[0, 3.6, 1.7, 30.6, 0, 1.2, 25], [4, 2.2, 1.45, 28.2, 0, 1.25, 25.2], [8, 1.7, 1.55, 27.1, -0.6, 1.4, 25.2], [13, -1.5, 1.55, 26.9, 0.7, 1.42, 25.5], [18, -1.35, 1.5, 26.7, 0.75, 1.45, 25.5], [22, 1.75, 1.5, 26.9, -0.6, 1.42, 25.2], [30, 1.5, 1.45, 26.6, -0.62, 1.46, 25.2], [36, 0.4, 1.5, 28.1, 0.05, 1.35, 25.3], [42, -1.4, 1.55, 26.8, 0.75, 1.46, 25.5], [47, -1.2, 1.7, 27.6, 0.5, 1.4, 25], [51, 0.1, 1.9, 28.6, 0, 1.1, 21], [56, 1.7, 1.5, 27, -0.5, 1.42, 25.2], [62, -1.3, 1.5, 26.8, 0.7, 1.44, 25.5], [67, 1.6, 1.5, 26.9, -0.55, 1.44, 25.2], [74, 2.9, 2.0, 30.4, 0.1, 1.2, 25]], t),
    };
  },
};
/** He is waiting at the gate where it all began. */
export const TAKEN = {
  name: 'taken', len: 24,
  say: [[1.4, 'say', 'Bhairav', 'Five books. Thirty years of handwriting. Do you know what that costs me?'], [6, 'say', 'Ira', 'Do not answer. He likes it when they answer.'], [9.2, 'say', 'Bhairav', 'She owes me eight years. You owe me from the day you were born. I remember you. You dropped something.'], [15.2, 'say', 'Viraj', 'Let her go.'], [17.4, 'say', 'Bhairav', 'Come here and write that down.'], [21.4, 'cue', 'draw']],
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
  say: [[2, 'say', 'Bhairav', 'Good. He said you would be like this.'], [5.4, 'say', 'Viraj', 'Who said?'], [7.4, 'say', 'Bhairav', 'Ask the old man what you cost him. Then ask who was ready to pay so that you were never born at all.'], [13.6, 'say', 'Viraj', 'You dropped this. I was nine.'], [15.4, 'cue', 'toss'], [17, 'say', 'Bhairav', 'That was never mine. The lion is on half the banks in Kharghar. And on two ministers.'], [22.6, 'say', 'Bhairav', 'Your father, boy. The biggest thief in this country, and they stand up when he comes in.'], [28.4, 'say', 'Ira', 'And his mother?'], [30.4, 'say', 'Bhairav', 'She was told every day that nobody wanted a child. In the end she believed it, or she ran from it. Ask her. If you can find her.'], [37.4, 'say', 'Bhairav', 'You only beat the man who collects.'], [42, 'cap', 'He goes down into the well, one step at a time, and nobody stops him.', 5.5]],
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
  say: [[1, 'say', 'Nargis', 'Those steps. Nobody has been thrown down them twice and come back up.'], [5.6, 'say', 'Viraj', 'Who is he?'], [7.4, 'say', 'Nargis', 'Devraj Kesari. The bank, the cement, the newspaper, two ministers. That is his lion. Where did you get that face?'], [14.6, 'say', 'Viraj', 'It came with me.'], [17, 'say', 'Nargis', 'A girl used to sing in my picture house, between the reels. One evening she went up in his lift. She came down with an envelope for a doctor.'], [25, 'say', 'Nargis', 'She kept the money. And she kept you. For a night, anyhow.'], [30, 'say', 'Viraj', 'What was her name?'], [32, 'say', 'Nargis', 'Ask him. He had everything else of hers. I am Nargis. Come to Naaz Talkies, and we will see what you can do besides fall.']],
  sky: (t, from) => from,
  at(t, from) {
    const H = { x: 2576.4, z: 30.9 }, N = { x: 2573.7, z: 30.8 }, hero = to(from, { ...H, yaw: face(H, N) }, t, 1.6), n = walker([[0, 2560.5, 31.4], [6.2, N.x, N.z], [36.4, N.x, N.z], [40, 2565.5, 31.5]], t, face(N, H)), hand = ease(t, 7.6, 8.4) - ease(t, 11.6, 12.4);
    return { actors: { hero: { ...hero, look: 0 }, nargis: { ...n, look: t > 25 && t < 29 ? -0.5 : 0, ...(hand > 0 && { arms: { R: [-0.3, 1.45, 0.4] }, hold: hand }) } },
      cam: along([[0, 2579.6, 1.7, 33.2, 2572, 1.4, 31.2], [4.6, 2578.2, 1.65, 32.9, 2573.5, 1.5, 30.9], [7.6, 2576.3, 1.62, 32.7, 2573.7, 1.52, 30.8], [13.6, 2575.5, 1.62, 32.4, 2574.0, 1.56, 30.8], [16.2, 2573.9, 1.6, 32.8, 2576.2, 1.6, 30.9], [20, 2574.9, 1.55, 33.0, 2574.6, 1.5, 30.9], [25, 2575.6, 1.6, 32.3, 2573.9, 1.55, 30.8], [30, 2573.6, 1.62, 32.6, 2576.3, 1.62, 30.9], [33.4, 2576.1, 1.6, 32.6, 2573.8, 1.52, 30.8], [40, 2579.4, 1.85, 32.8, 2572.6, 1.4, 31]], t) };
  },
};
const UP = 86.41, DESK = { x: 2640, z: -17.2 };
/** Eighty-six metres up, among his own people, with the lights of the city under him: the man himself. */
export const FATHERS = {
  name: 'father', city: true, len: 56,
  say: [[2.4, 'say', 'Kesari', 'Eighty-six metres. I had it built so that nobody could walk in on me.'], [7.2, 'say', 'Viraj', 'Devraj Kesari.'], [9, 'say', 'Kesari', 'Say it properly. People pay to say it properly.'], [13.4, 'say', 'Kesari', 'You have my jaw. I saw it on the lobby camera, and I let the lift come up. I notice everything I have paid for.'], [20.4, 'say', 'Viraj', 'You paid for me not to be here.'], [23.4, 'say', 'Kesari', 'I paid a doctor. It was a busy year. I was becoming somebody, and she sang in a picture house.'], [29.8, 'say', 'Viraj', 'You told her every day that nobody wanted a child.'], [33.2, 'say', 'Kesari', 'Nobody did. And look at it. Bhairav’s five books, torn up by hand. My own car, out of my own yard. You are the only thing she ever gave me that turned a profit.'], [41.6, 'say', 'Kesari', 'So. A black suit, two ministers, everything you can see from here. All you do is forget her.'], [46.8, 'say', 'Viraj', 'What was her name?'], [48.8, 'say', 'Kesari', 'I never asked.'], [51, 'say', 'Kesari', 'Gentlemen. My son is tired. Help him lie down.']],
  sky: (t, from) => from,
  at(t, from) {
    const H = { x: 2640, z: -6.4 }, k = walker([[0, DESK.x, DESK.z], [7.6, DESK.x, DESK.z], [13, 2640.2, -9.7], [51.4, 2640.2, -9.7], [54.6, 2640.6, -13.6], [56, 2640.6, -13.6]], t, t < 5.6 ? Math.PI : t > 53 ? 0.02 : face({ x: 2640.2, z: -9.7 }, H)), hero = to(from, { ...H, yaw: Math.PI }, t, 3), puff = (a) => ease(t, a, a + 0.9) - ease(t, a + 2, a + 2.9), lift = Math.max(puff(0.4), puff(10.4), puff(18), puff(30.4), puff(45.6)), point = ease(t, 41.8, 42.8) - ease(t, 45, 45.6);
    return { actors: { hero: { ...hero, y: UP, look: 0 }, kesari: { ...k, y: UP, look: t > 41.8 && t < 45 ? 0.7 : 0, cigar: lift > 0.55 ? 'mouth' : 'hand', draw: lift, arms: { R: lift > 0.02 ? [lerp(-0.26, -0.17, lift), lerp(1.12, 1.4, lift), lerp(0.24, 0.3, lift)] : [-0.26, 1.12, 0.24], ...(point > 0 && { L: [0.62, 1.5, 0.3] }) }, hold: 1, holdL: point } },
      cam: along([[0, 2644.6, 88.5, -1.6, 2640, 87.9, -14], [3.6, 2642.6, 88.2, -7.6, 2640, 88, -16.6], [7, 2638.2, 88.1, -10.2, 2640.1, 88.0, -6.6], [10.6, 2642.0, 87.7, -7.2, 2640.1, 88.15, -11.4], [14, 2641.5, 88.0, -7.5, 2640.1, 88.12, -9.8], [19.6, 2641.0, 88.15, -8.0, 2640.15, 88.16, -9.8], [22.6, 2641.7, 88.2, -10.9, 2640, 88.05, -6.5], [26, 2641.8, 88.0, -7.7, 2640.2, 88.12, -9.7], [30.8, 2641.7, 88.2, -10.8, 2640.0, 88.05, -6.5], [34.6, 2641.8, 87.9, -7.0, 2640.2, 88.1, -9.8], [40.6, 2643.8, 88.8, -4.2, 2639.8, 87.9, -11], [44.6, 2639.0, 88.3, -5.0, 2641.4, 88.0, -11], [47.6, 2638.8, 88.1, -9.0, 2640, 88.08, -6.5], [50, 2641.0, 88.1, -8.0, 2640.2, 88.15, -9.8], [53, 2641.9, 88.2, -3.6, 2640.4, 87.9, -11], [56, 2641.2, 88.3, -2.6, 2640.4, 87.6, -13]], t) };
  },
};
/** A camera that goes round somebody, whichever way he happens to be turned: [t, angle, distance, height, how far along dir it looks, how high]. */
const around = (marks, t, r, dir) => { const [a, l, y, m, h] = along(marks, t); return [r.x + Math.sin(dir + a) * l, UP + y, r.z + Math.cos(dir + a) * l, r.x + Math.sin(dir) * m, UP + h, r.z + Math.cos(dir) * m]; };
/** The same roof, afterwards. from.r: where he went down. */
export const HUMBLED = {
  name: 'humbled', city: true, len: 25,
  say: [[1.4, 'say', 'Kesari', 'That right hand. That is mine. You did not get that from her.'], [6, 'say', 'Viraj', 'I got it from a man who mends bicycles.'], [9.2, 'say', 'Kesari', 'What do you want? Name it. Everybody has one.'], [13, 'say', 'Viraj', 'I wanted to see what was so important.'], [16.2, 'say', 'Kesari', 'And?'], [17.6, 'say', 'Viraj', 'It is a chair.'], [20, 'cap', 'He does not get up. Nobody up here has ever had to help him.', 5]],
  sky: (t, from) => from,
  at(t, from) {
    const r = from.r, out = Math.atan2(from.x - r.x, from.z - r.z), at = (a, d) => ({ x: r.x + Math.sin(out + a) * d, z: r.z + Math.cos(out + a) * d }), H = at(0, 2.1), hero = to(from, { ...H, yaw: face(H, r) }, t, 1.5);
    return { actors: { hero: { ...hero, y: UP, look: 0 }, kesari: { ...r, y: UP, yaw: out, speed: 0, kneel: ease(t, 0, 0.5), bow: 0.4 - ease(t, 1, 2.6) * 0.4, gaze: t < 1 ? 0 : -0.4 * ease(t, 1, 2.6), look: 0 } }, spot: r,
      cam: around([[0, 1.1, 3.6, 1.8, 0, 0.9], [3.6, 0.9, 2, 1.2, 0, 1.05], [6.6, 2.3, 1.3, 1.45, 2.1, 1.5], [10, 0.75, 1.7, 1.15, 0, 1.05], [14, 2.2, 1.4, 1.5, 2.1, 1.5], [17.4, 0.7, 2, 1.3, 0, 1.05], [21, 1.0, 4, 2.0, 0, 1.1], [25, 0.6, 4.6, 2.2, 0, 1.2]], t, r, out) };
  },
};
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** He could have had anything up there. He puts out his hand. from.r: where his father is kneeling. */
export const TOGETHER = {
  name: 'together', city: true, len: 60,
  say: [[0.8, 'say', 'Viraj', 'Get up.'], [3, 'say', 'Kesari', 'You came up eighty-six metres to break me. So finish it. I would.'], [8, 'say', 'Viraj', 'I know you would. I am not going to.'], [11.4, 'say', 'Viraj', 'I was left on a heap in the street, and a man who mends bicycles put out his hand. It looked like this.'], [18, 'say', 'Kesari', 'And what does it cost?'], [20.2, 'say', 'Viraj', 'Nothing. I forgive you. I am tired of carrying you.'], [26.6, 'say', 'Kesari', 'I never asked her name. I never asked you yours, either.'], [31.4, 'say', 'Viraj', 'Viraj.'], [33.2, 'say', 'Kesari', 'Viraj. Then half of everything you can see is yours. Where do we begin, the two of us?'], [40, 'say', 'Viraj', 'With the shops that pay you to be left alone. From today they keep it.'], [45.4, 'say', 'Kesari', 'That is not how an empire is made.'], [48.4, 'say', 'Viraj', 'It is how this one is.'], [52, 'cap', 'Kesari and Mayabhai. Two names, one lift, and the whole city still to build.', 6]],
  sky: (t, from) => from + ((from < 0.2 ? 0.2 : 2.16) - from) * ease(t, 35, 46.5), day: true,
  at(t, from) {
    const r = from.r, dir = Math.atan2(from.x - r.x, from.z - r.z), H = { x: r.x + Math.sin(dir) * 1.18, z: r.z + Math.cos(dir) * 1.18 }, s = Math.sin(dir) >= 0 ? 1 : -1;
    /* they cross the roof as a pair: what lies between them only turns and widens, so neither walks through the other */
    const pair = (u) => { const g = ease(u, 36, 44.5), a = dir + turn(dir, (s * Math.PI) / 2) * ease(u, 36, 41), l = lerp(1.18, 1.24, g) / 2, x = lerp((r.x + H.x) / 2, 2640, g), z = lerp((r.z + H.z) / 2, -14.6, g); return { x, z, hero: { x: x + Math.sin(a) * l, z: z + Math.cos(a) * l }, dad: { x: x - Math.sin(a) * l, z: z - Math.cos(a) * l } }; };
    const now = pair(t), walk = (n, rest) => { const a = pair(t - 0.05)[n], b = pair(t + 0.05)[n], v = Math.hypot(b.x - a.x, b.z - a.z) / 0.1; return { ...now[n], yaw: v > 0.25 ? face(a, b) : rest, speed: v }; }, go = t > 36, done = t > 40, side = (x, x1) => { const g = ease(t, 40, 50); return { x: lerp(x, x1, g), z: lerp(-1.4, -16.4, g), yaw: g < 0.98 ? Math.PI : 0, speed: g > 0.01 && g < 0.98 ? 1.5 : 0 }; };
    const give = ease(t, 10.6, 11.8) - ease(t, 29.4, 30.8), take = ease(t, 22.8, 24) - ease(t, 29.4, 30.8), up = ease(t, 24.2, 26.4), reach = lerp(0.98, 1.16, up), eyes = t > 45 && t < 51 ? s * 0.7 : 0;
    const A = along([[0, 1.0, 3.8, 1.9, 0, 0.9], [3.6, 0.75, 2.1, 1.3, 0, 1.0], [8, 2.3, 1.5, 1.35, 1.18, 1.5], [11.4, 1.35, 2.0, 1.25, 0.6, 1.15], [18, 0.85, 1.9, 1.2, 0, 1.05], [21, 2.2, 1.6, 1.4, 1.18, 1.5], [25, 1.35, 2.5, 1.35, 0.5, 1.2], [28.4, 0.8, 2.1, 1.6, 0, 1.58], [32, 2.2, 1.9, 1.6, 1.18, 1.55], [35.6, 1.35, 3.4, 1.9, 0.5, 1.2]], t), B = along([[43.6, 0.06, 5.2, 1.9, 0, 1.5], [49, -0.12, 3.6, 1.7, 0, 1.6], [54, 0, 7.2, 2.3, 0, 2.0], [60, 0, 11.2, 3.1, 0, 2.3]], t), over = ease(t, 35.6, 44), a = dir + A[0] + turn(dir + A[0], B[0]) * over, [, l, y, m, h] = A.map((v, i) => lerp(v, B[i], over));
    const c = { x: now.x - Math.sin(dir) * 0.59 * (1 - over), z: now.z - Math.cos(dir) * 0.59 * (1 - over) }; // round his father to begin with, and round the two of them at the end
    return { actors: { hero: { ...(go ? walk('hero', done ? 0 : face(H, r)) : to(from, { ...H, yaw: face(H, r) }, t, 1.6)), y: UP, look: -eyes, gaze: go ? 0 : 0.35 * (1 - up), ...(give > 0 && { arms: { R: [-0.02, reach, 0.59] }, hold: give }) }, kesari: { ...walk('dad', done ? 0 : dir), y: UP, kneel: 1 - up, gaze: go ? 0 : -0.35 * (1 - up), look: eyes, ...(take > 0 && { arms: { R: [-0.02, reach, 0.59] }, hold: take }) }, ...(t > 40 && { door1: { ...side(2633.4, 2636.6), y: UP }, door2: { ...side(2646.6, 2643.4), y: UP } }) },
      cam: [c.x + Math.sin(a) * l, UP + y, c.z + Math.cos(a) * l, c.x + Math.sin(dir) * m, UP + h, c.z + Math.cos(dir) * m] };
  },
};
/** Three wheels are home. The door lets out a breath; and over it, at a window, somebody sings one verse and stops in the wrong place. */
export const VERSE = {
  name: 'verse', len: 30,
  say: [[0.6, 'cue', 'grind'], [2.4, 'cap', 'Three wheels. The door breathes out, and does not open.', 4.6], [8.2, 'cue', 'lullaby'], [13.6, 'say', 'Viraj', 'I know this one.'], [17.4, 'say', 'Viraj', 'That is not the end of it. There is another line.'], [21.6, 'cue', 'dark'], [23, 'cap', 'The window goes dark. The last lock has no keyhole. It is waiting for the rest of the song.', 6]],
  sky: (t, from) => from,
  at(t, from) {
    const y = -45.99, H = { x: 0, z: -456.4 }; return { actors: { hero: { ...to(from, { ...H, yaw: Math.PI }, t, 1.8), y, look: 0, gaze: -0.42 * ease(t, 7.6, 9.6) } },
      cam: along([[0, 2.6, y + 1.7, -453.6, 0, y + 2.6, -461], [4.4, 1.4, y + 1.5, -455, 0, y + 3, -461.6], [8, 1.7, y + 2.2, -451, 0, y + 9, -461], [11.6, 1.4, y + 9.5, -442, 0.3, y + 18.2, -460], [13.2, 1.5, y + 10.4, -442.4, 0.3, y + 18.3, -460], [17.2, 2.5, y + 1.75, -457.3, 0, y + 1.7, -456.4], [19, 2.4, y + 1.75, -457.2, 0, y + 1.7, -456.4], [22, 1.2, y + 11, -444, 0.3, y + 18.3, -460], [25.4, 1.0, y + 9.4, -441, 0.2, y + 16.6, -460], [30, 1.8, y + 2.6, -450.6, 0, y + 1.8, -457]], t) };
  },
};
const UPSTAIRS = -29.49;
/** The room over the door. She thinks it is the clerk. */
export const MOTHER = {
  name: 'mother', len: 90,
  say: [[1.6, 'say', 'Maai', 'Leave the book on the table, Bhairav. And do not read it to me tonight.'], [7, 'say', 'Viraj', 'It is not Bhairav.'], [10.4, 'say', 'Maai', 'Somebody at my door sang the end of a song. Nobody has the end of it. I only ever sang it to one person.'], [16.6, 'cap', 'Twenty-four pairs of shoes. The last would fit him. The first would fit in one hand.', 7], [26.4, 'say', 'Viraj', 'Whose are they?'], [29.4, 'say', 'Maai', 'Every birthday I guessed. Always one size too big. So that he would have time.'], [34, 'cue', 'swell'], [38.4, 'say', 'Maai', 'You have my hair. Oh, I am so sorry. You have my hair.'], [43.4, 'say', 'Viraj', 'They told me everybody said it to you. That nobody wants a child.'], [48.2, 'say', 'Maai', 'Everybody said it. But everybody was not carrying you. I was. I put you down and I walked away, and I will not give that to anybody else.'], [56, 'say', 'Maai', 'I came back before it was light. There was the heap, and the bin on its side, and no boy.'], [61.4, 'say', 'Viraj', 'Rahim had me by then. He gave me his breakfast.'], [65.4, 'say', 'Maai', 'So I bought the whole city, one debt at a time. I thought, one day, one of them will owe me you.'], [71.6, 'say', 'Viraj', 'I did not come to collect anything.'], [75, 'say', 'Viraj', 'Why do you always stop at the same line?'], [79.4, 'say', 'Maai', 'Because that is where I put you down.'], [85, 'say', 'Viraj', 'Then start again. I will come in at the end.']],
  sky: (t, from) => from,
  at(t, from) {
    const y = UPSTAIRS, H = { x: 0.85, z: -468.4 }, W = { x: 0.2, z: -464.9 }, turn = ease(t, 31.6, 34.4), q = walker([[0, W.x, W.z], [70, W.x, W.z], [71, W.x, W.z], [75.6, -0.85, -468.3], [76.2, -0.85, -468.3], [90, -0.85, -468.3]], t, t < 60 ? turn * 2.97 : Math.PI / 2), g = ease(t, 38, 40) - ease(t, 47, 49), reach = ease(t, 80.6, 82.4) - ease(t, 88, 89.6);
    return { actors: { hero: { ...to(from, { ...H, yaw: t < 74 ? face(H, W) : -Math.PI / 2 }, t, 3.4), y, look: 0, gaze: 0.05 }, asha: { ...q, y, look: t < 31 ? Math.sin(t * 0.4) * 0.08 : 0, gaze: 0.16 * (1 - turn) + 0.1 * g, ...(reach > 0 ? { arms: { R: [-0.08, 1.3, 0.42] }, hold: reach } : g > 0 ? { arms: { R: [-0.03, 1.36, 0.16] }, hold: g } : {}) } },
      cam: along([[0, 5.2, y + 1.9, -471.4, 0.4, y + 1.4, -465], [6, 3.4, y + 1.85, -471.2, 0.3, y + 1.42, -465], [13, 2.2, y + 1.75, -470.6, 0.2, y + 1.45, -465], [15.6, 5.6, y + 1.3, -471, 6.2, y + 0.7, -473.4], [17.4, 5.9, y + 1.12, -471.7, 5.7, y + 0.62, -473.4], [24, -5.2, y + 1.12, -471.7, -5.8, y + 0.62, -473.4], [26.6, -3.2, y + 1.5, -471.2, -4.6, y + 0.9, -470], [30, -0.4, y + 1.7, -469.6, 0.2, y + 1.45, -465], [35.4, 0.4, y + 1.6, -466.5, 0.2, y + 1.52, -464.9], [41.6, 0.4, y + 1.55, -465.75, 0.2, y + 1.52, -464.9], [46, -1.5, y + 1.62, -466.9, 0.7, y + 1.58, -468.1], [49.4, -0.9, y + 1.6, -466.2, 0.2, y + 1.52, -465], [58.8, -0.35, y + 1.55, -465.6, 0.2, y + 1.52, -464.9], [62.6, -1.4, y + 1.62, -466.9, 0.72, y + 1.58, -468.1], [66.4, -2.4, y + 1.7, -466.7, 0.4, y + 1.45, -466.4], [73, -2.7, y + 1.7, -466.2, 0, y + 1.42, -467.4], [78, -1.5, y + 1.66, -466, -0.15, y + 1.45, -468.2], [83, 0.3, y + 1.6, -466.8, -0.6, y + 1.5, -468.3], [90, 0.2, y + 1.7, -465.6, 0, y + 1.45, -468.4]], t) };
  },
};
/** The song has been sung to the end, and what comes after it. */
export const ASHA = {
  name: 'asha', len: 68,
  say: [[0.4, 'cue', 'swell'], [5.4, 'say', 'Viraj', 'I was angry for a long time. It is heavy. I am putting it down now.'], [11, 'say', 'Maai', 'I have no right to ask you for anything.'], [14.8, 'say', 'Viraj', 'Good. Then nobody owes anybody.'], [19, 'say', 'Maai', 'Say that again. By the window. They should hear it down there.'], [23.6, 'cue', 'burn'], [25.4, 'cap', 'Every book in the counting house went out of that window.', 5], [30, 'cue', 'pages'], [33.4, 'cap', 'It took until morning. It came down like snow, on people who had never seen any.', 7], [48.4, 'say', 'Viraj', 'Rahim will ask me your name. What do I tell him?'], [52.4, 'say', 'Maai', 'Asha. It means hope. For a long time it was a joke.'], [57.6, 'say', 'Viraj', 'I took the last pair. They are a little big.'], [62, 'say', 'Asha', 'You have time.']],
  sky: (t, from) => from,
  at(t, from) {
    const y = UPSTAIRS, near = ease(t, 0.8, 3), hug = ease(t, 2.4, 4) - ease(t, 16.4, 18), h = walker([[0, 0.85, -468.4], [18.4, 0.85, -468.4], [21.4, 0.95, -465], [22, 0.95, -465], [68, 0.95, -465]], t, t < 18 ? -Math.PI / 2 : t < 46 ? 0 : -1.25 * ease(t, 46, 47.6)), a = walker([[0, -0.85, -468.3], [0.8, -0.85, -468.3], [3, 0.38, -468.4], [3.6, 0.38, -468.4], [17, 0.38, -468.4], [17.6, 0.38, -468.4], [21.2, -0.35, -465], [21.8, -0.35, -465], [68, -0.35, -465]], t, t < 17.6 ? Math.PI / 2 : t < 46 ? 0 : 1.25 * ease(t, 46.4, 48)); void near;
    return { actors: { hero: { ...to(from, h, t, 0.6), ...(t > 0.6 ? h : {}), y, look: 0, gaze: 0.18 * hug, ...(hug > 0 && { arms: { L: [0.23, 1.3, 0.46], R: [-0.25, 1.16, 0.44] }, hold: hug }) }, asha: { ...a, y, look: 0, gaze: -0.06 * hug, ...(hug > 0 && { arms: { L: [0.27, 1.08, 0.36], R: [-0.26, 1.2, 0.44] }, hold: hug }) } },
      cam: along([[0, 0.4, y + 1.7, -465.6, 0, y + 1.45, -468.4], [4, 1.3, y + 1.66, -466.4, 0.55, y + 1.4, -468.4], [10, 2.3, y + 1.68, -467.3, 0.55, y + 1.42, -468.4], [17, 2.5, y + 1.72, -469.6, 0.5, y + 1.42, -468.2], [21.6, 1.7, y + 1.8, -468.9, 0.3, y + 1.4, -465], [27, 0.3, y + 1.95, -467.8, 0.3, y + 1.6, -462], [29.6, 0.3, y + 1.95, -464.4, 0.3, y + 1.4, -455], [32.4, 0.3, y + 1.6, -457.4, 0.6, y - 4, -440], [36.4, 3, y - 1.4, -443, 0.6, y - 1, -462], [41, 7, y - 6.6, -434, 0.4, y - 1, -462], [44.4, 0.6, y + 1.7, -452, 0.3, y + 1.4, -463], [46.6, 0.3, y + 1.9, -460.4, 0.3, y + 1.4, -466], [48.2, 0.3, y + 1.72, -463.6, 0.3, y + 1.5, -466], [51.4, 0.5, y + 1.6, -466.7, 0.3, y + 1.5, -464.9], [60, 0.35, y + 1.6, -466.5, 0.3, y + 1.52, -464.9], [68, 0.35, y + 1.7, -467.9, 0.3, y + 1.4, -464.9]], t) };
  },
};
export const SCENES = { arrival: ARRIVAL, met: MET, mother: MOTHER, asha: ASHA, price: PRICE, taken: TAKEN, broken: BROKEN, lane: LANE, father: FATHERS, humbled: HUMBLED, together: TOGETHER, verse: VERSE };
