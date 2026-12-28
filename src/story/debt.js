// The story of this phase: Ira nearly runs you over, hires you, and the two of you go after Bhairav's ledgers.
// It never takes the street away: it watches where you are and speaks up. Pure logic: no rendering, no DOM.
import { PAL } from './pal.js';
import { pause } from './voices.js';
import { clamp, wrapAngle } from '../core/math.js';

/** Where she pours it. */
export const TEA = { x: 0.5, z: 26.4 };
const PAGES = [
  'Page one: Rahim, garage. Paid three times over, and still owing.',
  'Eleven families, one handwriting, thirty years.',
  'Ira, driver. Owed: eight years. She reads it twice.',
  'A column with no sums in it. Only the word “Below”.',
  'The oldest entry is twenty-four years old. One child. No price.',
];
export class Debt {
  constructor(crew, tara, arena) { this.crew = crew; this.tara = tara; this.arena = arena; this.stage = 'wait'; this.t = 0; this.words = []; this.queue = []; this.cues = []; this.calm = 0; this.sung = false; this.told = new Set(); }
  get hired() { return this.stage === 'done'; }
  get torn() { return this.crew.posts.filter((p) => p.torn).length; }
  /** Lines come one after another, in the order they were meant. */
  tell(...lines) { let t = Math.max(0, ...this.queue.map((q) => q.t + pause(q.text))); for (const [name, text] of lines) { this.queue.push({ t, name, text }); t += pause(text); } }

  /** w: { hero, car, riding, folk, camera: {fx, fz}, still } */
  update(dt, w) {
    this.t += dt; for (const q of this.queue) q.t -= dt; while (this.queue.length && this.queue[0].t <= 0) { const q = this.queue.shift(); this.words.push([q.name, q.text]); } if (this.plain) return; // the empire has a story of its own
    if (this.stage === 'wait') { if (!w.rest) this.#wait(w); } else if (this.stage === 'dash') this.#dash(dt, w); else if (this.hired) { this.#together(dt, w); this.#tea(dt, w); }
  }
  /** The two of them on the steps, before any of it began: once, and only while there is still a ledger to tear. */
  get tea() { return this.hired && !this.told.has('met') && this.torn < 5; }
  #tea(dt, w) { const h = w.hero, m = this.tara; if (!this.tea || w.riding || w.below || !w.quiet || !m.here || m.d > 14 || !h.free || h.ctrl.mode !== 'ground' || !h.ctrl.grounded || Math.hypot(h.pos.x - TEA.x, h.pos.z - TEA.z) > 3.2) return; this.told.add('met'); this.cues.push('met'); }

  // ------------------------------------------------------------------ outside the garage
  #wait(w) {
    const v = w.car, h = w.hero, dx = h.pos.x - v.pos.x, dz = h.pos.z - v.pos.z, d = Math.hypot(dx, dz); if (w.riding || h.ctrl.mode !== 'ground' || !h.ctrl.grounded) return;
    if (v.near(h.pos) < 1) return this.#stall('Staring at it will not start it. I have tried.'); if (d < 9 || d > 24 || Math.abs(h.pos.y - v.pos.y) > 1 || Math.abs(wrapAngle(Math.atan2(dx, dz) - v.yaw)) > 0.55) return;
    const n = { x: (dz / d) * 0.9, z: (-dx / d) * 0.9 }; for (const s of [-1, 0, 1]) { const a = v.at(3), k = { x: n.x * s, z: n.z * s }; if (!this.arena.clear({ x: a.x + k.x, y: v.pos.y, z: a.z + k.z }, { x: h.pos.x + k.x, y: h.pos.y, z: h.pos.z + k.z }, 0.6)) return; }
    this.stage = 'dash'; this.t = 0; v.block(false); v.driven = true; this.cues.push('horn');
  }
  #dash(dt, w) {
    const v = w.car, h = w.hero, a = wrapAngle(Math.atan2(h.pos.x - v.pos.x, h.pos.z - v.pos.z) - v.yaw), brake = this.t > 5 || Math.abs(a) > 1.3 || w.riding; // she is reckless, not a murderer
    v.update(dt, { gas: brake ? -1 : 1, steer: clamp(-a * 2.2, -1, 1), hand: false, limit: Math.min(8.5, w.folk.limit(v, [h])) }); if ((this.t > 0.6 && v.v < 0.25) || this.t > 8) { v.driven = false; v.vel.x = v.vel.z = v.v = v.gas = 0; v.settle(); this.cues.push('stop'); this.#stall('Are you blind, or just in debt?'); }
  }
  #stall(line) { this.stage = 'stall'; this.t = 0; this.tell(['Ira', line], ['Ira', 'It coughs. You have grease on your hands. Fix one with the other.']); }
  fix(w) { const h = w.hero, v = w.car; h.ctrl.yaw = Math.atan2(v.pos.x - h.pos.x, v.pos.z - h.pos.z); h.ctrl.crouching = false; this.cues.push('mend'); h.busy('mend', 3.2, () => { this.cues.push('starts'); this.hire(w); }); }
  /** quiet: without the conversation, for the tests and for coming back grown. */
  hire(w, quiet = false) {
    const v = w.car; if (this.stage === 'dash') { v.driven = false; v.vel.x = v.vel.z = v.v = 0; v.settle(); } this.stage = 'done'; this.t = 0; this.queue = []; if (quiet) this.told.add('met'); this.meet(w);
    if (!quiet) this.tell(['Ira', 'Listen to that. You are hired. The pay is terrible.'], ['Ira', 'I drive for Bhairav until I am paid off. I am never paid off.'], ['Ira', 'He keeps five ledgers on five streets. No ledger, no debt. You see where I am going?'], ['Ira', 'I have tea. Come to the steps of the well. I do not plan crimes standing up.'], [PAL, 'She nearly killed you, and now you work for her. I like her.']);
  }
  /** She gets out, or turns up, next to you. */
  meet(w) { if (this.tara.here) return; const h = w.hero, q = w.car && Math.hypot(w.car.pos.x - h.pos.x, w.car.pos.z - h.pos.z) < 8 ? w.car.exit(h.pos) : null; this.tara.join(q ? { ...q, yaw: w.car.yaw } : this.#beside(h), w.trail); }
  #beside(h) { const col = this.arena.col, p = h.pos; for (let i = 0; i < 14; i++) { const a = h.ctrl.yaw + Math.PI + (i % 2 ? 1 : -1) * i * 0.22, r = 1.4 + (i > 7 ? 0.6 : 0), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = col.floor(x, z, 0.2, p.y + 0.45); if (Math.abs(y - p.y) < 0.6 && !col.blocked(x, z, 0.32, y + 0.46, y + 1.7)) return { x, y, z, yaw: h.ctrl.yaw }; } return { ...p, yaw: h.ctrl.yaw }; }

  // ------------------------------------------------------------------ the ledgers
  #together(dt, w) {
    const p = this.crew.here, h = w.hero, m = this.tara; if (this.crew.won) { this.crew.won = null; if (p && !p.torn) this.tell([m.f.name, 'The book. Before they remember how to stand up.']); }
    if (p && !p.torn && !this.told.has(p.name) && Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < 34) { this.told.add(p.name); if (this.told.size === 1) this.tell([m.f.name, 'Red waistcoats. Go in quietly from behind, or loudly from in front.']); else if (p.men.some((q) => q.kind === 'strongman') && !this.big) { this.big = true; this.tell([m.f.name, 'That big one cannot be blocked. When both arms go up, be somewhere else.']); } }
    // On a rooftop, when nothing is happening, she hums your lullaby.
    this.calm = w.high && w.still > 1.5 && m.here && m.d < 6 && !this.crew.fighting.length ? this.calm + dt : 0; if (this.calm > 2.5 && !this.sung) { this.sung = true; this.cues.push('lullaby'); const it = [[PAL, 'That? I do not know. It comes up through the floor at night. Everyone here has it.'], ['Viraj', 'I had it before I had a name.']]; this.queue.push({ t: 11, name: it[0][0], text: it[0][1] }, { t: 15.5, name: it[1][0], text: it[1][1] }); }
  }
  /** The one thing the use key would do for the story here, or null. */
  offer(w) {
    const h = w.hero; if (!h.free || w.riding || !h.ctrl.grounded) return null; if (this.stage === 'stall') return w.car.near(h.pos) < 1 ? { text: 'Fix the engine', short: 'Fix', go: () => this.fix(w) } : null;
    const p = this.crew.here; if (!this.hired || !p || p.torn || this.crew.fighting.length) return null; const [x, z] = p.book; return Math.hypot(x - h.pos.x, z - h.pos.z) < 1.5 ? { text: 'Tear up the ledger', short: 'Tear', go: () => this.tear(p, h) } : null;
  }
  tear(p, h) { h.ctrl.yaw = Math.atan2(p.book[0] - h.pos.x, p.book[1] - h.pos.z); h.ctrl.crouching = false; h.busy('mend', 1.5, () => { p.torn = true; this.cues.push(['torn', p]); const n = this.torn; this.page = (this.pages ?? PAGES)[this.crew.posts.indexOf(p)]; if (n === 5 && !this.plain) this.tell([this.tara.f.name, 'Five books. He will feel that in his teeth.']); }); }

  goal(w) {
    if (this.stage === 'wait' || this.stage === 'dash') { const v = w.car; return ['Dheradhun is open to you', `Someone is sitting in the car outside Rahim’s garage${v ? `, ${this.#way(v.pos, w)}` : ''}`]; } if (this.stage === 'stall') return ['Fix her engine', 'At the car']; const n = this.torn; if (this.tea && n === 0) return ['Ira has tea', `On the steps of the stepwell, ${this.#way(TEA, w)}`]; if (n === 5) return ['Five streets owe nothing', w.below ? 'Bhairav will hear of it. Until then both cities are yours' : 'The oldest debt points down. Take the anklet to the stepwell'];
    let best = null, d = Infinity; for (const p of this.crew.posts) { const e = Math.hypot(p.x - w.hero.pos.x, p.z - w.hero.pos.z); if (!p.torn && e < d) { d = e; best = p; } } const here = d < 14; return [`Tear up Bhairav’s ledgers, ${n} of 5`, here ? (this.crew.fighting.length ? 'Get to the red trunk' : `The red trunk, ${this.#way({ x: best.book[0], z: best.book[1] }, w)}`) : `${best.name[0].toUpperCase()}${best.name.slice(1)}, ${this.#way(best, w)}`];
  }
  #way(q, w) { const dx = q.x - w.hero.pos.x, dz = q.z - w.hero.pos.z, d = Math.hypot(dx, dz), f = w.camera, a = Math.atan2(-f.fz * dx + f.fx * dz, f.fx * dx + f.fz * dz), side = Math.abs(a) < 0.5 ? 'ahead' : Math.abs(a) > 2.5 ? 'behind you' : a > 0 ? 'to the right' : 'to the left'; return `${d < 20 ? Math.round(d) : Math.round(d / 5) * 5} m ${side}`; }
}
