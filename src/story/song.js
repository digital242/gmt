// The song. Four lines; she only ever sings three. Here are the notes, and the singing of it: she leads, you answer, and it
// waits for you until it is right. Pure logic: no rendering, no DOM, no sound. Notes are steps of the scale and lengths in beats.
export const LINES = [
  [[4, 2], [5, 1], [4, 1], [3, 1], [2, 2], [3, 1], [4, 3]],
  [[3, 1.5], [2, 0.5], [1, 1], [0, 3]],
  [[2, 1], [3, 1], [4, 2], [7, 2], [6, 1], [5, 1], [4, 3]],
  [[3, 1.5], [2, 1.5], [1, 1], [2, 1], [1, 1], [0, 4]],
];
export const BEAT = 0.62, LOW = 0, MIDDLE = 1, HIGH = 2, CLEAR = 0.17, CLOSE = 0.32, LEAD = 1.4, PASS = 0.6;
/** Which of three heights each note of a line has, for whoever is singing it with two hands on the keys. */
export function heights(line) { const p = line.map((n) => n[0]), a = Math.min(...p), b = Math.max(...p); return p.map((v) => Math.round(((v - a) / (b - a || 1)) * 2)); }
/** At the door you owe one line. In her room, the whole of it. */
export const SINGS = { door: { name: 'The line she never sings', parts: [[2, 'her'], [3, 'him']] }, together: { name: 'Her song, to the end', parts: [[0, 'her'], [1, 'him'], [2, 'her'], [3, 'both']] } };
export class Song {
  constructor(kind) { this.kind = kind; this.parts = SINGS[kind].parts; this.name = SINGS[kind].name; this.at = 0; this.tries = 0; this.word = ''; this.over = false; this.#line(); }
  #line() { const [k, who] = this.parts[this.at], h = heights(LINES[k]); this.who = who; this.t = who === 'her' ? -0.7 : -LEAD - 0.5; let s = 0; this.notes = LINES[k].map(([p, d], i) => { const n = { p, d, at: s * BEAT, h: h[i], hit: 0, gone: false, sung: false }; s += d; return n; }); this.end = s * BEAT + 0.35; }
  get mine() { return this.who !== 'her'; }
  /** You sing: low, middle or high. The first note of that height that is close enough takes it. */
  push(h) {
    if (!this.mine || this.over) return null; const best = this.notes.find((n) => !n.hit && !n.gone && n.h === h && Math.abs(n.at - this.t) < CLOSE), d = best && Math.abs(best.at - this.t); if (!best) { this.word = 'Listen'; return null; }
    best.hit = d < CLEAR ? 1 : 0.6; best.sung = true; this.word = best.hit === 1 ? 'Clear' : 'Close'; return best;
  }
  get score() { const n = this.notes; return n.reduce((s, q) => s + q.hit, 0) / n.length; }
  /** Returns what is to be heard and what has happened: { sing: note, who } | 'again' | 'line' | 'done'. */
  update(dt) {
    const out = []; if (this.over) return out; this.t += dt; for (const n of this.notes) { if (this.who === 'her') { if (!n.sung && this.t >= n.at) { n.sung = true; n.hit = 1; out.push({ sing: n, who: 'her' }); } } else { if (this.who === 'both' && !n.led && this.t >= n.at) { n.led = true; out.push({ sing: n, who: 'her' }); } if (!n.hit && !n.gone && this.t > n.at + CLOSE) { n.gone = true; this.word = 'Missed'; } } }
    if (this.t < this.end) return out; if (this.mine && this.score < PASS && this.tries < 3) { this.tries++; this.word = 'Again'; out.push('again'); this.#line(); return out; }
    this.tries = 0; this.at++; if (this.at >= this.parts.length) { this.over = true; this.word = ''; out.push('done'); } else { this.word = ''; out.push('line'); this.#line(); } return out;
  }
}
