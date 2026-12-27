// Meera, Zoya and Anaya: three grown women of the quarter who start to look round when Hedzi has built himself up, and then
// come after him. Talk to one often enough and she tells him. Pure logic: no rendering, no DOM.
import { PAL } from './pal.js';
import { clamp, wrapAngle } from '../core/math.js';
import { Controller } from '../player/controller.js';
import { steer } from '../player/steer.js';
import { GYM, indoors } from '../world/gym-plan.js';
import { NODES, groundHeight, inTank, isBelow } from '../world/layout.js';

const STILL = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false };
// Each talk is a few lines, one after another. The fourth needs the third body: some things are only said to a man at his best.
const PEOPLE = [
  { name: 'Meera', model: 'meera', see: 'Hedzi? Iqbal’s Hedzi? Since when are you built like a doorway?', chase: ['Wait for me, doorway!', 'You walk too fast for somebody with nowhere to be.'], love: 'Meera is in love with you',
    talks: [[['Meera', 'I run the bookshop by the arch. Twenty-six years on this street, and I never once looked up. My mistake.'], ['Hedzi', 'You owe me for a manual I returned.']], [['Meera', 'I kept that manual. It has your thumb in grease on every page.'], ['Hedzi', 'That is the index.']], [['Meera', 'I closed early. I told myself it was the heat.'], ['Hedzi', 'It is evening.']], [['Meera', 'I have read every love story in that shop, and all I do now is look at the door. I love you, Hedzi. There. Badly put.'], ['Hedzi', 'Put it badly again tomorrow.']]] },
  { name: 'Zoya', model: 'zoya', see: 'Stop there. Who cut that shirt? It is losing.', chase: ['Shoulders! Come back here!', 'I can run in these, you know!'], love: 'Zoya is in love with you',
    talks: [[['Zoya', 'Zoya. Twenty-seven, best tailor in Dheradhun. I measure people by looking. I had to look twice.'], ['Hedzi', 'And?']], [['Zoya', 'I made you a shirt. It is a size up from last week. Stop growing, cloth is not free.'], ['Hedzi', 'Nothing here is free.']], [['Zoya', 'My aunts have seen you. All five. They have stopped arguing for the first time in years.'], ['Hedzi', 'What do they want?'], ['Zoya', 'A date. In the calendar sense.']], [['Zoya', 'I sew other people into their best days. I would like one of my own, and I would like you in it. I love you. Do not make me say it twice.'], ['Hedzi', 'I heard it the first time. I wanted the second.']]] },
  { name: 'Anaya', model: 'anaya', see: 'You are the one the radio boys are talking about. They undersold it.', chase: ['Slow down, I brought tea!', 'I am not chasing you. I am going the same way. Quickly.'], love: 'Anaya is in love with you',
    talks: [[['Anaya', 'Anaya. Twenty-five. I mend radios. You mend engines. Between us we could make something that shouts and moves.'], ['Hedzi', 'That is Tara.']], [['Anaya', 'I found your lullaby on the long wave last night. No station. Just the song.'], ['Hedzi', 'It finds me too.']], [['Anaya', 'You go quiet when you listen. Most men go loud.'], ['Hedzi', 'I was raised by a man who listened to engines.']], [['Anaya', 'I spend all day finding one clear voice in the noise. It is yours. I love you. Over.'], ['Hedzi', 'Received.']]] },
];
const NO_THANKS = [['Meera, I am not the one for you. You should hear it from me.', 'Then I heard it properly, and once. Thank you. Go well, Hedzi.'], ['Zoya, no. It is a good shirt. It should be on somebody who can say yes.', 'An honest no. My aunts will need to sit down. Take care of those seams.'], ['Anaya, I do not feel it. I would rather say so than let you wait.', 'Received. Clear as a bell. Goodbye, Hedzi. Over and out.']];
export class Admirers {
  constructor(col) {
    this.col = col; this.words = []; this.lines = []; this.queue = []; this.t = 0; this.cool = 6; this.said = 0; this.with = null;
    this.list = PEOPLE.map((p, i) => { const ctrl = new Controller(col); ctrl.setStage('adult'); return { ...p, i, ctrl, here: false, talked: 0, met: false, loves: false, gone: false, heart: 0, stuck: 0, bend: i % 2 ? 1 : -1, wait: 3 + i * 5, look: 0, pos: ctrl.pos }; });
  }
  get here() { return this.list.filter((q) => q.here); }
  clear() { for (const q of this.list) q.here = false; this.queue = []; this.with = null; }
  tell(lines) { let t = Math.max(0, ...this.queue.map((q) => q.t + 3.6)); for (const [n, s] of lines) { this.queue.push({ t, n, s }); t += 3.6; } }

  /** w: { hero (a Fighter), tara, shape: 0 lean, 1 fit, 2 built, riding, fighting, busy, cam: {x, z, fx, fz} } */
  update(dt, w) {
    this.t += dt; this.cool -= dt; for (const q of this.queue) q.t -= dt; while (this.queue.length && this.queue[0].t <= 0) { const q = this.queue.shift(); if (q.n) this.words.push([q.n, q.s]); else this.lines.push([q.s, 4]); }
    const h = w.hero, p = h.pos, street = !isBelow(p.x, p.z, p.y) && !inTank(p.x, p.z, p.y); this.w = w;
    for (const q of this.list) {
      if (q.gone) { if (q.here) this.#leave(dt, q); continue; }
      q.heart = Math.max(0, q.heart - dt); if (!q.here) { q.wait -= dt; if (w.shape > (q.i ? 1 : 0) && q.wait <= 0 && street && !w.riding && !w.fighting && !w.busy) this.#turnUp(q); continue; }
      const d = (q.d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z)); if (d > 58 || (!this.#seen(q.pos) && (d > 34 || !street || q.stuck > 3))) { q.here = false; q.wait = q.stuck > 3 ? 1.5 : 7; q.stuck = 0; if (this.with === q) this.with = null; continue; }
      this.#live(dt, q, d, street);
    }
    for (const a of this.list) for (const b of [...this.list, ...(w.tara ? [w.tara] : [])]) if (a.here && a !== b && b.here !== false) { const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz); if (d < 0.75 && d > 0.01 && Math.abs(a.pos.y - b.pos.y) < 1) { a.pos.x += (dx / d) * dt * 0.9; a.pos.z += (dz / d) * dt * 0.9; } }
  }
  #live(dt, q, d, street) {
    const w = this.w, h = w.hero, p = h.pos, facing = Math.atan2(p.x - q.pos.x, p.z - q.pos.z); q.look = clamp(wrapAngle(facing - q.ctrl.yaw), -1.1, 1.1);
    if (w.fighting) { const away = { x: q.pos.x + (q.pos.x - p.x), z: q.pos.z + (q.pos.z - p.z) }; if (d < 15) return this.#go(dt, q, away, 'sprint'); return this.#stand(dt, q, facing); }
    if (!q.met) { if (d < 5 && street && this.cool <= 0 && !this.queue.length && Math.abs(p.y - q.pos.y) < 1.5) { q.met = true; this.cool = 7; q.heart = 3; this.tell([[q.name, q.see], ...(q.i === 1 && w.tara ? [[PAL, 'Brother, you have a queue. I will hold your coat.']] : [])]); } }
    if (!street || w.riding) return this.#stand(dt, q, facing);
    // Behind him and to one side; the one he asked walks next to him; and they wait at the door while he trains.
    const mine = this.with === q, a = h.ctrl.yaw + (mine ? Math.PI / 2 : Math.PI + [-0.75, 0.75, 0][q.i]), r = mine ? 0.95 : 2.1, inside = indoors(p), door = GYM.doors[q.i % 2], to = inside && !indoors(q.pos) ? { x: door.x0 - 1.6 - q.i * 0.3, z: (door.z0 + door.z1) / 2 + (q.i - 1) * 0.9 } : { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r };
    const far = Math.hypot(to.x - q.pos.x, to.z - q.pos.z), calm = h.ctrl.speed < 0.5, near = inside ? far < 0.7 : mine ? far < 0.45 : d < (q.going ? 2 : 2.9);
    if (near && (calm || inside)) { q.going = false; q.stuck = 0; return this.#stand(dt, q, facing); }
    q.going = true; if (w.shape > 1 && d > 7 && h.ctrl.speed > 3 && this.cool <= 0 && !this.queue.length) { this.cool = 14; q.heart = 2.5; this.tell([[q.name, q.chase[this.said++ % 2]]]); }
    this.#go(dt, q, to, far > 5.5 || h.ctrl.sprinting ? 'sprint' : far > 1.6 || h.ctrl.speed > 2 ? 'run' : 'walk');
  }
  /** She was told no. She goes, she does not look back, and she does not come again. */
  #leave(dt, q) { const p = this.w.hero.pos, d = (q.d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z)); q.look = 0; if (d > 34 || (d > 9 && !this.#seen(q.pos)) || q.stuck > 4) { q.here = false; return; } if (this.queue.some((o) => o.n === q.name)) return this.#stand(dt, q, Math.atan2(p.x - q.pos.x, p.z - q.pos.z)); if (!q.way) { const L = NODES.filter((n) => Math.hypot(n.x - p.x, n.z - p.z) > 36).sort((a, b) => Math.hypot(a.x - q.pos.x, a.z - q.pos.z) - Math.hypot(b.x - q.pos.x, b.z - q.pos.z)); q.way = L[0] ?? { x: q.pos.x * 2 - p.x, z: q.pos.z * 2 - p.z }; } this.#go(dt, q, q.way, 'walk'); }
  /** Say no to her, kindly and for good. */
  refuse(q) { if (q.gone) return; q.gone = true; q.loves = false; q.heart = 0; q.going = false; q.way = null; if (this.with === q) this.with = null; this.queue = []; this.cool = 8; this.tell([['Hedzi', NO_THANKS[q.i][0]], [q.name, NO_THANKS[q.i][1]], [null, `${q.name} will not follow you again`]]); }
  #go(dt, q, to, how) { const c = q.ctrl, x = c.pos.x, z = c.pos.z, dir = steer(this.col, q, c.pos, to, 0.32); c.update(dt, dir, { ...NO, walk: how === 'walk', sprint: how === 'sprint' }); q.stuck = Math.hypot(c.pos.x - x, c.pos.z - z) < dt * 0.4 ? q.stuck + dt : Math.max(0, q.stuck - dt * 2); }
  #stand(dt, q, facing) { q.stuck = 0; const c = q.ctrl; if (Math.abs(wrapAngle(facing - c.yaw)) > 0.9) q.turn = true; c.update(dt, STILL, NO); if (q.turn) { const k = wrapAngle(facing - c.yaw); c.yaw = wrapAngle(c.yaw + clamp(k, -4 * dt, 4 * dt)); if (Math.abs(k) < 0.12) q.turn = false; } }
  #seen(q) { const c = this.w.cam, dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); return d < 60 && (d < 3 || (dx * c.fx + dz * c.fz) / d > 0.4); }
  /** She comes round a corner, never out of thin air. */
  #turnUp(q) {
    const p = this.w.hero.pos; for (const n of NODES.map((n) => [Math.hypot(n.x - p.x, n.z - p.z), n]).filter(([d]) => d > 9 && d < 34).sort((a, b) => a[0] - b[0]).map(([, n]) => n)) {
      const y = groundHeight(n.x, n.z); if (this.#seen(n) || this.col.blocked(n.x, n.z, 0.34, y + 0.46, y + 1.7) || this.list.some((o) => o.here && Math.hypot(o.pos.x - n.x, o.pos.z - n.z) < 2)) continue; q.ctrl.teleport(n.x, n.z, Math.atan2(p.x - n.x, p.z - n.z), y + 0.6); q.here = true; q.stuck = 0; q.fresh = true; return;
    }
    q.wait = 1;
  }
  /** What the use key would do about any of them, or null. */
  offer(w) {
    if (w.fighting || w.riding || this.queue.length) return null; const h = w.hero, q = this.here.filter((o) => o.d < 2.6 && o.met && !o.gone && Math.abs(o.pos.y - h.pos.y) < 1).sort((a, b) => a.d - b.d)[0]; if (!q) return null; const alt = { text: 'Turn her down', short: 'No', go: () => { h.ctrl.yaw = Math.atan2(q.pos.x - h.pos.x, q.pos.z - h.pos.z); this.refuse(q); } };
    if (q.loves) return this.with === q ? { text: `Say goodbye to ${q.name}`, short: 'Goodbye', go: () => { this.with = null; this.tell([['Hedzi', 'I have to go. Tomorrow.'], [q.name, 'I will count.']]); }, alt } : { text: `Ask ${q.name} to walk with you`, short: 'Walk', go: () => { this.with = q; q.heart = 4; this.tell([['Hedzi', 'Walk with me?'], [q.name, 'I thought you would never slow down.']]); }, alt };
    if (q.talked === 3 && w.shape < 2) return { ...alt, text: `Turn ${q.name} down` }; return { text: `Talk to ${q.name}`, short: 'Talk', go: () => this.talk(q, h), alt };
  }
  talk(q, h) { h.ctrl.yaw = Math.atan2(q.pos.x - h.pos.x, q.pos.z - h.pos.z); this.tell(q.talks[q.talked++]); q.heart = 5; this.cool = 10; if (q.talked === q.talks.length) { q.loves = true; this.tell([[null, q.love]]); } }
}
