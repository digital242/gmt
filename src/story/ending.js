// The ending film: after dinner, one slow return through the places that made him, then credits.
// Built on the staged-film system (name/say/sky/at), so Space hurries it like every other scene.
// Pure logic: no rendering, no DOM.
const BEAT = 8;
export const ENDING_BEATS = [
  { place: 'Rahim & Son', x: 30.6, z: 44.6, y: 0, yaw: -1.2, line: 'It began with a door nailed shut.' },
  { place: 'The square', x: 0.4, z: 27, y: 0, yaw: 3.1, line: 'A tea stall. A stepwell. A friend who kept the tea cold for five years.' },
  { place: 'The lion square, Kharghar', x: 2640, z: 21, y: 0, yaw: 3.1, line: 'Four million people, and one name on the roof. It is not the only name now.' },
  { place: 'Kharghar Circuit', x: 3590, z: -120, y: 0, yaw: 1.57, line: 'They spelled it right on the wall.' },
  { place: 'The port', x: 3700, z: -605, y: 0, yaw: 0.7, line: 'Ships, cranes, and a rope to jump off. He earned the jumping.' },
  { place: 'Club Raat Rani', x: 3070, z: -2880, y: 0, yaw: 1.23, line: 'Neon in the rain. Nobody here pays to be left alone.' },
  { place: 'Lal Basti', x: 3030, z: -1580, y: 0, yaw: 3.1, line: 'Water, light, a hall, and tea at Kamla bai’s.' },
  { place: 'Baagh Pahad', x: -165, z: -3020, y: 163.1, yaw: 3.0, line: 'The riders keep a fire on the mountain. There is always a cup for him.' },
  { place: 'Home', x: 30.6, z: 44.6, y: 0, yaw: -1.2, line: 'Wash your hands, Viraj. The food is getting cold.' },
];
export const CREDITS = [
  'RETURN TO REDLINE',
  'Viraj — who came back. Rahim — who waited. Kartik — who kept the tea.',
  'Laxmi, Sanjay, Bhairav, Kesari. Ira, and everybody below the stepwell.',
  'The Baagh Riders. Lal Basti. The services of the city.',
  'Dheradhun and Kharghar: one road, both ends his.',
  'Thank you for playing. The city stays open.',
];
const LEN = BEAT * ENDING_BEATS.length + 24;
export const ENDING = {
  name: 'ending', day: true, len: LEN,
  say: [
    ...ENDING_BEATS.map((b, i) => [i * BEAT + 1, 'cap', b.line, 6]),
    [2, 'cue', 'swell'],
    ...CREDITS.map((c, i) => [BEAT * ENDING_BEATS.length + i * 4, 'cap', c, 3.8]),
  ].sort((a, b) => a[0] - b[0]),
  /** Evening at dinner, through the night, to morning at home. */
  sky(t, from) { return from + (t / LEN) * 1.25; },
  at(t) {
    const i = Math.min(ENDING_BEATS.length - 1, Math.floor(t / BEAT)), b = ENDING_BEATS[i], k = Math.min(1, Math.max(0, (t - i * BEAT) / BEAT));
    const credits = Math.min(1, Math.max(0, (t - BEAT * ENDING_BEATS.length) / 24));
    const a = b.yaw + Math.PI + (k - 0.5) * 0.9 + credits * 0.8, r = 11 - k * 2 + credits * 7;
    return {
      actors: { hero: { x: b.x, z: b.z, y: b.y, yaw: b.yaw, speed: 0, look: Math.sin(t * 0.4) * 0.15 } },
      cam: [b.x + Math.sin(a) * r, b.y + 4.2 - k + credits * 4, b.z + Math.cos(a) * r, b.x, b.y + 1.4, b.z],
    }; /* credits pull back and rise: never inside anybody's head (found in play-through) */
  },
};
/** Seen once by finishing the story; replayable forever after. Reloading mid-film is safe:
 *  seen is set when it starts, and the save never stores the film itself. */
export class Ending {
  constructor() { this.seen = false; this.plays = 0; this.playing = false; }
  begin() { this.seen = true; this.plays++; this.playing = true; }
  finish() { this.playing = false; }
  skip() { this.playing = false; }
  save() { return { seen: this.seen, plays: this.plays }; }
  load(q) { this.seen = !!q?.seen; this.plays = Math.max(0, Math.floor(+q?.plays || 0)); this.playing = false; }
  static good(q) { return !!q && typeof q.seen === 'boolean' && Number.isFinite(q.plays) && q.plays >= 0; }
}
