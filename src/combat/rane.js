// Bhairav himself. He fences, he reads your name out of his book until your breath is gone, and he does not come alone. The feud
// is the story round the fight: he takes Ira, waits at the well, loses, and tells you something. Pure logic: no rendering, no DOM.
import { PAL } from '../story/pal.js';
import { clamp, wrapAngle } from '../core/math.js';
import { Controller } from '../player/controller.js';
import { WELLSIDE } from '../story/scenes.js';
import { groundHeight, isBelow } from '../world/layout.js';
import { Fighter, MOVES } from './fighter.js';

const STILL = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false }, RING = { x: 0, z: 27, r: 14 };
export const LIFE = 240, PARTS = [160, 80, 1];
/** What he strings together, by how far the fight has got. */
const LINES = [[['thrust'], ['cut', 'recut'], ['cut', 'thrust']], [['cut', 'recut', 'thrust'], ['thrust'], ['judge']], [['cut', 'recut', 'cut', 'thrust'], ['judge'], ['thrust', 'recut'], ['recut', 'judge']]];
const TAUNT = ['You fight like a man who was taught with a newspaper.', 'Every blow, I write it down.', 'Rahim guarded his left side too.', 'Is that all he bought with my money?'];

/** What makes him him. Somebody else with a bar of his own only has to bring a different one of these. */
const BHAIRAV = { name: 'Bhairav', model: 'rane', weapon: 'cane', last: 'blade', style: 'fencer', life: LIFE, parts: PARTS, power: 0.72, lines: LINES, taunts: TAUNT, ring: RING, home: { x: 0.2, z: 21.8 }, high: { x: 1.6, z: 23.4 }, wait: { x: RING.x, z: 21.5 }, reads: true, gap: [1.9, 2.0, 1.25], guard: [0.3, 0.38, 0.45], leash: 34, down: ['Get up. You are not worth anything to me asleep.', 'Write that down too.'], run: 'Run. She stays here.', below: 'Climb out. I have all evening.', above: 'Come down. I do not argue with roofs.', turns: ['Enough manners. You two, earn something.', 'You have no idea what you are breaking.'] };
export class Bhairav {
  constructor(col, arena, crew, more = {}) {
    const O = (this.o = { ...BHAIRAV, ...more }); this.col = col; this.arena = arena; this.crew = crew; this.boss = true; this.kind = O.model; this.spec = { model: O.model, weapon: O.weapon, cover: 0, big: false, moves: [] }; this.ctrl = new Controller(col); this.ctrl.setStage('guard');
    this.f = new Fighter(this.ctrl, { side: 'rane', name: O.name, max: O.life, power: O.power, armed: O.weapon ? 999 : 0, weapon: O.weapon, lungs: 6, style: O.style }); this.words = []; this.cues = []; this.reset();
  }
  get pos() { return this.ctrl.pos; }
  get reading() { return this.f.state === 'busy' && this.f.pose === 'read'; }
  reset() { Object.assign(this, { part: 1, next: 1.6, chain: [], struck: 0, cover: 0, read: 7, mind: 'post', out: false, away: false, beaten: 0, foe: null, alarm: 1, spin: 1, said: 0, over: false, shown: 0 }); this.f.reset(); Object.assign(this.f, { hp: this.o.life, floor: this.o.parts[0], broken: false, wind: 100, spent: false, gone: false, armed: this.o.weapon ? 999 : 0, weapon: this.o.weapon }); }
  /** Into the street. at: where, or by the well, waiting. */
  enter(part = 1, hp = this.o.life, at = WELLSIDE.rane) { this.leave(); this.reset(); this.ctrl.teleport(at.x, at.z, at.yaw ?? 0, at.y); this.part = part; this.f.hp = hp; this.f.floor = this.o.parts[part - 1]; if (part === this.o.parts.length && this.o.last) this.f.weapon = this.o.last; this.crew.extra.push(this); this.arena.add(this.f); }
  leave() { this.crew.extra = this.crew.extra.filter((m) => m !== this); this.arena.remove(this.f); }
  fight() { this.mind = 'fight'; this.next = 1.2; }
  #say(t) { this.words.push([this.o.name, t]); }
  /** Something was done to him, or by him. */
  feel(e) { if (e.on === this.f && ['hit', 'break', 'knock', 'shrug', 'parry'].includes(e.type)) { this.struck++; this.calm = 0; if (this.was === 'read') { this.f.span = 1.8; this.f.open = true; this.read = 11; this.cues.push('shut'); this.was = ''; } } if (e.on === this.f && e.type === 'block') { this.cover = Math.max(this.cover, 0.25); if (this.crew.rng() < 0.45) { this.cover = 0; this.next = 0; } } }

  think(dt, w) {
    const O = this.o, RING = O.ring, f = this.f, h = w.hero, p = this.pos, o = w.mate && !w.mate.down && this.o.reads && this.part === 3 && (h.down || (this.turnTo === 'mate' && f.far(w.mate) < 5)) ? w.mate : h, a = f.angle(o), d = f.far(o); this.next -= dt; this.cover = Math.max(0, this.cover - dt); this.read -= dt; this.calm = (this.calm ?? 9) + dt; if (this.calm > 1.6) this.struck = 0; f.armed = O.weapon ? 999 : 0; this.foe = o;
    if (this.mind !== 'fight') return f.update(dt, STILL, NO, { watch: a });
    if (f.broken && !this.over) { f.broken = false; this.#turn(); } if (this.over) return f.update(dt, STILL, NO, { watch: a });
    if (w.riding) { this.chain = []; return this.#go(dt, O.home, a, 2); }
    if (h.state === 'out') { // he does not kick a man who is down. He waits, and gets his own breath back
      if (!this.gloat) { this.gloat = true; this.#say(O.down[this.said++ % O.down.length]); } f.hp = Math.min([O.life, ...O.parts][this.part - 1], f.hp + dt * 1.5); this.next = 3; this.chain = []; return f.free ? this.#go(dt, O.wait, a, 1.6) : f.update(dt, STILL, NO, { watch: a }); } this.gloat = false;
    if (this.reading) { this.was = 'read'; if (d < 14) { h.wind = Math.max(0, h.wind - dt * 34); h.breath = 0; if (h.wind <= 0) h.spent = true; } } else if (f.free) this.was = '';
    if (!f.free) return f.update(dt, STILL, NO, { watch: a, guard: this.cover > 0 });
    if (Math.hypot(h.pos.x - RING.x, h.pos.z - RING.z) > O.leash) { this.chain = []; if (this.calm > 5 && !this.left) { this.left = true; this.#say(O.run); } return this.#go(dt, O.home, a, 2); } this.left = false;
    if (Math.abs(h.pos.y - p.y) > 1.4) { this.chain = []; this.high = (this.high ?? 0) + dt; if (this.high > 4) { this.high = -14; this.#say(h.pos.y < p.y ? O.below : O.above); } return this.#go(dt, O.high, a, 2); } this.high = Math.min(0, this.high ?? 0);
    if (this.struck >= 3) { this.struck = 0; this.next = 0.35; f.wind = 100; const home = Math.atan2(RING.x - p.x, RING.z - p.z), back = a + Math.PI, side = Math.hypot(p.x - RING.x, p.z - RING.z) > RING.r - 3 ? home : back + (this.crew.rng() - 0.5) * 1.2; return f.dodge(side); } // nobody hits him four times running
    if (this.chain.length) { const n = this.chain[0], m = MOVES[n]; if (d < m.reach + m.step * 0.85) { this.chain.shift(); f.start(n, o); if (!this.chain.length) this.next = O.gap[this.part - 1] + this.crew.rng() * 0.8; return f.update(dt, STILL, NO, { watch: a }); } return this.#go(dt, o.pos, a, this.part === 3 ? 4.4 : 3.6); }
    if (O.reads && this.part > 1 && this.read <= 0 && d > 3 && !h.down) { this.read = this.part === 2 ? 12 : 15; this.cues.push('read'); this.#say(['Viraj. Found at the gate. No name, no price.', 'Viraj. Owing since birth.', 'Viraj. Nine years old. One breakfast, daily.'][this.said++ % 3]); f.busy('read', 4.2, () => { this.cues.push('shut'); this.next = 0.2; }); return f.update(dt, STILL, NO, { watch: a }); }
    // Your blow is coming: he sees it as often as not.
    if (h.state !== 'attack') this.eyed = false; else if (!this.eyed && !h.landed && h.target === f && d < 2.4 && this.cover <= 0) { this.eyed = true; if (this.crew.rng() < O.guard[this.part - 1] && !h.move.breaks) this.cover = 0.5; } if (this.cover > 0 && d < 3) return f.update(dt, STILL, NO, { watch: a, guard: true });
    if (this.next <= 0 && this.crew.men.some((m) => m !== this && !m.out && m.f.state === 'attack' && m.f.target === o)) this.next = 0.7; // he waits for his men to finish: it is a matter of manners
    if (this.next <= 0) { const L = O.lines[this.part - 1]; this.chain = [...L[Math.floor(this.crew.rng() * L.length)]]; this.turnTo = this.crew.rng() < 0.4 ? 'mate' : 'hero'; if (this.crew.rng() < 0.16) this.#say(O.taunts[this.said++ % O.taunts.length]); }
    // Between lines he keeps his distance and walks round you.
    const R = O.reads && this.part > 1 && this.read < 2 ? 4.6 : 2.7, s = Math.sin(a), c = Math.cos(a), k = clamp((d - R) * 1.4, -1, 1); if (this.crew.rng() < dt * 0.3) this.spin = -this.spin; let x = s * k + c * this.spin * 0.5, z = c * k - s * this.spin * 0.5; const off = Math.hypot(p.x - RING.x, p.z - RING.z); if (off > RING.r - 2) { x += ((RING.x - p.x) / off) * 0.9; z += ((RING.z - p.z) / off) * 0.9; } const l = Math.max(1, Math.hypot(x, z)); f.update(dt, { x: x / l, z: z / l }, NO, { watch: a, cap: 2.2 });
  }
  #go(dt, to, watch, cap) { const p = this.pos, d = Math.hypot(to.x - p.x, to.z - p.z), k = Math.min(1, d); this.f.update(dt, d > 0.3 ? { x: ((to.x - p.x) / d) * k, z: ((to.z - p.z) / d) * k } : STILL, NO, { watch, cap }); }
  /** A third of him is gone. Something changes. */
  #turn() {
    const f = this.f; this.chain = []; this.next = 2.4; this.cover = 0; this.struck = 0; if (this.part === this.o.parts.length) { this.over = true; this.cues.push('over'); return; } this.part++; f.floor = this.o.parts[this.part - 1]; this.cues.push(['part', this.part]); this.read = this.part === 2 ? 5 : 8;
    this.#say(this.o.turns[this.part - 2]); if (this.part === 2) for (const m of this.crew.extra) if (m.mind === 'stand' && !m.f.gone) { m.mind = 'fight'; m.alarm = 1; } if (this.part === this.o.parts.length && this.o.last) f.weapon = this.o.last;
  }
}

/** When it begins, where everybody is, and what is left to say afterwards. */
export class Feud {
  constructor(rane, crew) { this.rane = rane; this.crew = crew; this.stage = 'quiet'; this.t = 0; this.calm = 0; this.words = []; this.cues = []; this.asked = false; }
  get busy() { return this.stage === 'scene' || this.stage === 'fight' || this.stage === 'fallen'; }
  get missing() { return ['gone', 'waits', 'scene', 'fight', 'fallen'].includes(this.stage); }
  /** w: { hero, who, torn, hired, with (is she here), riding, fighting, busy } */
  update(dt, w) {
    this.t += dt; const h = w.hero, p = h.pos, low = isBelow(p.x, p.z, p.y), street = !low && Math.abs(p.y - groundHeight(p.x, p.z, p.y)) < 1.2;
    if (this.stage === 'quiet') { this.calm = w.torn === 5 && w.hired && w.who === 'veer' && street && !w.riding && !w.fighting && !w.busy && h.free ? this.calm + dt : 0; if (this.calm > 9) { this.stage = 'leaves'; this.t = 0; this.words.push([PAL, 'Five books, and nobody has come to complain. I do not like it.'], [PAL, 'Stay here. I will fetch the car, and Ira. If it starts, we are celebrating.']); } }
    else if (this.stage === 'leaves' && this.t > 7.5 && !w.riding) { this.stage = 'gone'; this.t = 0; this.cues.push('leave'); }
    else if (this.stage === 'gone' && this.t > 13 && !w.riding && !w.with) { this.stage = 'waits'; this.t = 0; this.cues.push('car', 'call'); }
    else if (this.stage === 'waits') { if (this.t > 24) { this.t = 0; this.cues.push('call'); } if (street && !w.riding && w.who === 'veer' && h.free && h.ctrl.grounded && p.z > 18 && Math.hypot(p.x - 0.4, p.z - 27) < 9) { this.stage = 'scene'; this.t = 0; this.cues.push('scene'); } }
  }
  /** The scene is over and he has lifted the stick. */
  begin() { this.stage = 'fight'; this.t = 0; this.rane.fight(); this.crew.truce = 0; }
  won() { this.stage = 'fallen'; this.t = 0; }
  ended() { this.stage = 'after'; this.t = 0; }
  /** Rahim, when he is asked. */
  ask() { this.stage = 'done'; this.asked = true; this.words.push(['Viraj', 'What did I cost?'], ['Rahim', 'Everything I had. It was cheap.'], ['Rahim', 'He came when you were nine. I signed what he put in front of me. I would have signed the sky.'], ['Viraj', 'He says I have a father. In the city.'], ['Rahim', 'I found you with a brass ring on your foot and nobody’s coat round you. That is all I know about your father.'], ['Viraj', 'I am going to find him.'], ['Rahim', 'I know. Not angry, Viraj. Angry men owe everybody. Go when you are ready, and go in a good shirt.']); }
  goal(w) {
    const s = this.stage; if (s === 'gone') return { head: 'Ira has gone for the car', sub: 'She said to stay here' }; if (s === 'waits') return { head: 'That is her horn', sub: 'It does not stop', at: { x: 0.4, z: 27 } }; if (s === 'fight') { const r = this.rane; return { head: ['Bhairav', 'Bhairav, and two of his', 'Bhairav has drawn a blade'][r.part - 1], sub: r.reading ? 'He is reading your breath away. Hit him' : r.part === 1 ? 'Gold: guard. Heavy blows go through his' : r.part === 2 ? 'When he opens the book, get to him' : 'Red: get out of the way' }; } if (s === 'after') return { head: 'What did you cost?', sub: 'Ask Rahim', at: w.iqbal }; return null;
  }
  /** Half way to him is not remembered as a place, only as a fact: she is gone, and in a moment you hear the horn. */
  load(q) { Object.assign(this, { stage: 'quiet', asked: false, t: 0, calm: 0, words: [], cues: [] }); this.rane.leave(); if (!q) return; this.asked = !!q.asked; this.stage = q.stage; if (q.stage === 'leaves') this.stage = 'quiet'; if (q.stage === 'waits') this.again(); }
  /** Put back to the moment before the horn. */
  again() { this.stage = 'gone'; this.t = 11; }
  save() { const r = this.rane; return { stage: this.stage, asked: this.asked, part: r.part, hp: r.f.hp, pos: { ...r.pos } }; }
}

/** Devraj Kesari, with his sleeves turned back. No cane, no book: he did this with his hands before he had people for it. */
export const FATHER = { name: 'Kesari', model: 'kesari', weapon: null, last: null, style: null, life: 230, parts: [115, 1], power: 0.9, reads: false, ring: { x: 2640, z: -10, r: 11 }, home: { x: 2640, z: -13 }, high: { x: 2640, z: -12 }, wait: { x: 2640, z: -14.5 }, leash: 60, gap: [1.7, 1.15], guard: [0.3, 0.42],
  lines: [[['jab', 'cross'], ['left', 'cross'], ['haymaker'], ['jab', 'left']], [['jab', 'cross', 'left'], ['haymaker', 'spin'], ['cross', 'upper'], ['jab', 'cross', 'haymaker']]], taunts: ['I built this with these. What have you built?', 'Your mother hit harder. With a door.', 'You guard like a poor man.', 'That is my left you are using.'], down: ['Stay down. I will tell them you were nobody.', 'Get up. I am enjoying this.'], run: 'There is one way down, and I own it.', below: 'Come up here and say it.', above: 'Come down from there.', turns: ['Hold my cigar. No. All of you: hold him.'] };

/** The one on the landing. Twenty years on the same four metres of carpet, in a mask, and nobody has ever got as far as him. */
export const WATCHMAN = { name: 'The watchman', model: 'warden', weapon: null, last: null, style: null, life: 200, parts: [100, 1], power: 0.86, reads: false, ring: { x: 0, z: -481.6, r: 4.8 }, home: { x: 0, z: -484 }, high: { x: 0, z: -483 }, wait: { x: 0, z: -485 }, leash: 26, gap: [2.0, 1.45], guard: [0.24, 0.34],
  lines: [[['cross', 'left'], ['haymaker'], ['jab', 'cross'], ['slam']], [['jab', 'cross', 'left'], ['slam'], ['haymaker', 'cross'], ['cross', 'upper']]], taunts: ['Down.', 'You are standing on the carpet.', 'She has only just gone quiet.', 'I do not get many visitors. I do not want many visitors.'], down: ['Stay there. I will bring you a chair.', 'Good. Now go home.'], run: 'Yes. Down is the right way.', below: 'And stay down there.', above: 'Come off the rail. It is old.', turns: ['Nobody has ever hit the mask before.'] };
