// The years with Rahim, played: nine years old for one long afternoon, fifteen for one morning. It happens in the old streets,
// between the two halves of the scene in which he grows up. Pure logic: no rendering, no DOM.
import { clamp, damp, lerp, wrapAngle } from '../core/math.js';
import { Fighter } from '../combat/fighter.js';
import { Controller } from '../player/controller.js';
import { steer } from '../player/steer.js';
import { KID, PAL, WHOLE } from './pal.js';
import { LOTS, groundHeight } from '../world/layout.js';

export const BIKE = ['Bell', 'Brake', 'Chain', 'Pedal', 'Wheel'];
/** Where the watched scene stops for him to be nine, and to be fifteen, and where he stands when it does. */
export const PAUSE = { boy: { t: 19.9, x: 32.7, z: 46.3, yaw: -2.6 }, teen: { t: 25.2, x: 33.0, z: 46.6, yaw: -1.9 } };
const roof = LOTS.find((l) => l.stairs && l.face === 'E' && l.x0 > 17 && l.x1 < 30 && l.z0 > 58 && l.z1 < 66);
export const SPOT = {
  bike: { x: 32.6, z: 45.7 }, iqbal: { x: 31.05, z: 44.6, yaw: 1.35 }, gate: { x: 0.9, z: 20.6 }, roof: { x: (roof.x0 + roof.x1) / 2 - 1, z: roof.cz, lot: roof }, stairs: { x: roof.x1 + 1, z: roof.z1 - 0.75 },
  cart: { x: 34.6, z: 40.3 }, hide: { x: 34.7, z: 38.6, yaw: -0.6 }, tyre: { x: 31.6, z: 43.0 }, coach: { x: 31.4, z: 46.9 }, tease: { x: 3.2, z: 28.5 },
};
/** Where the wind takes the kite. x, height, z. */
const WIND = [[2.5, 3.2, 21.5], [-3, 7.5, 24], [5, 9, 31], [15, 8.2, 35.5], [27, 8.6, 38], [33, 8.4, 46], [34.2, 8, 56], [30.5, 7.2, 62], [SPOT.roof.x, groundHeight(roof.cx, roof.cz) + 3.3 + 1.35, SPOT.roof.z]];
const LINE = WIND.map((p, i) => ({ p, s: 0 })); for (let i = 1; i < LINE.length; i++) LINE[i].s = LINE[i - 1].s + Math.hypot(...LINE[i].p.map((v, k) => v - LINE[i - 1].p[k]));
const aloft = (s) => { let i = 0; while (i < LINE.length - 2 && LINE[i + 1].s < s) i++; const a = LINE[i], b = LINE[i + 1], k = clamp((s - a.s) / (b.s - a.s), 0, 1); return a.p.map((v, q) => lerp(v, b.p[q], k)); };
/** How far along its way somebody on the ground has come. */
const abreast = (p) => { let s = 0, best = Infinity; for (let i = 0; i <= LINE.at(-1).s; i += 1.5) { const q = aloft(i), d = Math.hypot(q[0] - p.x, q[2] - p.z); if (d < best) { best = d; s = i; } } return s; };
const STILL = { x: 0, z: 0 }, NO = { sprint: false, walk: false, jump: false }, STEPS = { strike: 4, guard: 2, dodge: 2, parry: 1 };

export class Youth {
  constructor(col, arena) {
    this.col = col; this.arena = arena; this.age = null; this.from = null; this.beat = ''; this.t = 0; this.words = []; this.lines = []; this.cues = []; this.queue = []; this.said = new Set(); this.coin = false;
    this.kite = { s: 0, x: 0, y: 0, z: 0, on: false, held: false }; const child = (name, i, model = name.toLowerCase()) => { const ctrl = new Controller(col); ctrl.setStage('boy'); return { name, model, i, ctrl, pos: ctrl.pos, here: false, look: 0, stuck: 0, bend: i % 2 ? 1 : -1, to: null, fall: 0 }; }; this.pals = [child('Sameer', 0, 'kabir'), child('Gudiya', 1, 'munni'), child(PAL, 2, KID)]; this.mob = [child('Chintu', 0), child('Guddu', 1)];
    this.men = false; this.steps = {}; const c = new Controller(col); c.setStage('guard'); this.coach = new Fighter(c, { side: 'coach', name: 'Rahim', max: 100, power: 1, armed: 99, weapon: 'paper', lungs: 9 }); this.coach.rest = 2; this.dummy = { side: 'toy', pos: { ...SPOT.tyre, y: groundHeight(SPOT.tyre.x, SPOT.tyre.z) }, state: 'free', down: false, gone: false, big: false, swing: 0, far: (o) => Math.hypot(o.pos.x - SPOT.tyre.x, o.pos.z - SPOT.tyre.z), ctrl: { mode: 'toy' }, hurt: () => { this.dummy.swing = 1; return 'hit'; } };
  }
  get here() { return this.pals.filter((p) => p.here); }
  get pal() { return this.pals[2]; }
  get lesson() { return this.age === 'teen' && this.beat === 'spar'; }
  get step() { return Object.keys(STEPS).find((k) => (this.steps[k] ?? 0) < STEPS[k]) ?? null; }
  tell(...list) { let t = Math.max(0, ...this.queue.map((q) => q.t + 3.5)); for (const [n, s] of list) { this.queue.push({ t, n, s }); t += 3.5; } }
  #once(id) { if (this.said.has(id)) return false; this.said.add(id); return true; }

  begin(age) {
    this.age = age; this.t = 0; this.queue = []; this.words = []; this.lines = []; this.off = 0;
    if (age === 'boy') { this.beat = 'lesson'; this.lines.push(['Seven years later. You are nine.', 4]); this.tell(['Rahim', 'This one clicks. Come here and tell me where. Do not look. Listen.']); for (const p of [this.pal, ...this.mob]) p.here = false; for (const [i, p] of this.pals.slice(0, 2).entries()) { p.here = true; p.to = null; p.ctrl.teleport(SPOT.gate.x + 1.2 + i * 1.3, SPOT.gate.z + 0.7 + i * 0.5, i ? -0.6 : -0.2); } Object.assign(this.kite, { s: 0, on: true, held: false }); this.#fly(); }
    else { this.beat = 'spar'; this.steps = {}; this.coach.ctrl.teleport(30.95, 45.7, 2.4); this.coach.reset(); this.coach.pause = 2; this.coach.armed = 99; this.arena.add(this.coach); this.arena.add(this.dummy); this.lines.push(['Fifteen. He has begun to lock the door at night.', 4.5]); this.tell(['Rahim', 'I am not going to teach you to fight. I am going to teach you to still be there afterwards.'], ['Rahim', 'The tyre first. Four times, and mean it.']); }
  }
  /** Out of it: grown, or gone back to the beginning. */
  end() { this.age = null; this.beat = ''; this.queue = []; this.kite.on = false; this.men = false; for (const p of [...this.pals, ...this.mob]) p.here = false; this.arena.remove(this.coach); this.arena.remove(this.dummy); }
  #fly() { const [x, y, z] = aloft(this.kite.s); Object.assign(this.kite, { x, y, z }); }

  /** w: { hero: Fighter, t: seconds of the day, sky: asks for an hour } */
  update(dt, w) {
    if (!this.age) return; this.t += dt; for (const q of this.queue) q.t -= dt; while (this.queue.length && this.queue[0].t <= 0) { const q = this.queue.shift(); if (q.n) this.words.push([q.n, q.s]); else q.s(); }
    const p = w.hero.pos, d = (q) => Math.hypot(q.x - p.x, q.z - p.z), k = this.kite; this.off = d(SPOT.bike); if (this.age === 'teen') return this.#spar(dt, w);
    this.#teased(dt, p, d); if (this.beat === 'gate' && this.said.has('friend') && !this.queue.length && d(this.pals[0].pos) < 9 && this.#once('meet')) { this.tell(['Sameer', 'Look who it is. The dustbin boy!'], [PAL, 'Careful, Sameer. He is with me.'], ['Gudiya', 'He was found at the gate. My mother saw. The dustbin is only what you say.'], ['Sameer', 'My string snapped. Whoever catches it keeps it. Go on, dustbin!']); this.queue.push({ t: this.queue.at(-1).t + 2.2, s: () => { this.beat = 'chase'; this.cues.push('kite'); } }); }
    if (this.beat === 'chase') { const near = d(k), end = LINE.at(-1).s; if (k.s < end) k.s = Math.min(end, k.s + dt * (near > 17 ? (abreast(p) > k.s ? 6.5 : 0.6) : near > 10 ? 2.6 : 5.6)); this.#fly(); if (k.s >= end && this.#once('snag')) { this.lines.push(['It has caught on a roof. There are stairs on the street side.', 5]); } }
    if (this.beat === 'roof' && this.#once('hear')) { this.cues.push('hum'); this.lines.push(['From up here you can hear it. Nobody else ever turns round.', 6]); }
    if (this.beat === 'home') { this.men = true; if (d({ x: 31.5, z: 45 }) < 7.5 && p.z > 41.5 && this.#once('close')) this.words.push(['Bhairav’s man', 'Not now, boy. Go and play somewhere.']); }
    this.#friends(dt, p);
  }
  /** Two boys, one word, and somebody who can count. Nobody is struck: they are shoved into the dust, and run. */
  #teased(dt, p, d) {
    const [a, b] = this.mob, r = this.pal; if (this.beat === 'gate' && !this.said.has('friend') && (d(SPOT.tease) < 6 || d(this.pals[0].pos) < 6)) {
      this.beat = 'tease'; this.t = 0; for (const [i, q] of this.mob.entries()) { q.here = true; q.fall = 0; q.gone = false; const s = Math.atan2(p.x - SPOT.gate.x, p.z - SPOT.gate.z) + (i ? 0.5 : -0.5); q.ctrl.teleport(p.x + Math.sin(s) * 7, p.z + Math.cos(s) * 7, s + Math.PI); }
      this.tell(['Chintu', 'Look! The dustbin has grown legs!'], ['Guddu', 'Does Rahim feed you out of it, too?'], ['Chintu', 'Say please, dustbin boy. Say it to the dustbin!']); this.queue.push({ t: this.queue.at(-1).t + 2.6, s: () => { r.here = true; const f = Math.atan2(p.x - SPOT.gate.x, p.z - SPOT.gate.z); r.ctrl.teleport(p.x + Math.sin(f + 0.1) * 15, p.z + Math.cos(f + 0.1) * 15, f + Math.PI); this.beat = 'rescue'; this.t = 0; } }); this.tell([PAL, 'Oi! Two of you, and one of him. I can count. Can you?']);
    }
    for (const q of this.mob) if (q.here) {
      const far = Math.hypot(q.pos.x - p.x, q.pos.z - p.z), k = q.i ? 0.62 : -0.62; if (q.fall > 0) { q.fall -= dt; q.ctrl.update(dt, STILL, NO); if (q.fall <= 0) q.gone = true; continue; } if (q.gone && far > 34) { q.here = false; continue; }
      const face = Math.atan2(p.x - q.pos.x, p.z - q.pos.z), s = Math.atan2(SPOT.gate.x - p.x, SPOT.gate.z - p.z) + k, to = q.gone ? { x: 33, z: 74 + q.i * 2 } : { x: p.x + Math.sin(s) * 1.7, z: p.z + Math.cos(s) * 1.7 }, e = Math.hypot(to.x - q.pos.x, to.z - q.pos.z); q.look = clamp(wrapAngle(face - q.ctrl.yaw), -1, 1);
      if (e > (q.gone ? 1 : 0.5)) { const x = q.pos.x, z = q.pos.z; q.ctrl.update(dt, steer(this.col, q, q.pos, to, 0.28), { ...NO, sprint: q.gone || e > 4 }); q.stuck = Math.hypot(q.pos.x - x, q.pos.z - z) < dt * 0.4 ? q.stuck + dt : 0; if (q.gone && q.stuck > 2 && far > 10) q.here = false; } else { q.ctrl.update(dt, STILL, NO); if (!q.gone) q.ctrl.yaw = wrapAngle(q.ctrl.yaw + clamp(wrapAngle(face - q.ctrl.yaw), -5 * dt, 5 * dt)); }
    }
    if (this.beat !== 'rescue' && this.beat !== 'hand') return; const foe = this.mob.find((q) => q.here && !q.gone && q.fall <= 0), c = r.ctrl; if (this.beat === 'hand') return;
    if (foe) { const e = Math.hypot(foe.pos.x - r.pos.x, foe.pos.z - r.pos.z); if (e > 0.85 && this.t < 14) c.update(dt, steer(this.col, r, r.pos, foe.pos, 0.28), { ...NO, sprint: e > 1.6 }); else { c.yaw = Math.atan2(foe.pos.x - r.pos.x, foe.pos.z - r.pos.z); foe.fall = foe.span = 2.4; foe.ctrl.yaw = c.yaw + Math.PI; r.push = 0.5; this.cues.push(['shove', foe.pos.x, foe.pos.z]); if (this.#once(`down ${foe.i}`)) this.tell(foe.i ? ['Guddu', 'I did not say anything! He said it!'] : ['Chintu', 'He pushed me! I am telling my mother!']); } }
    else if (!this.mob.some((q) => q.fall > 0)) { this.beat = 'hand'; this.t = 0; this.tell([PAL, 'Tell her to bring sweets!'], [PAL, 'Did they hurt you?'], ['Viraj', 'No. They only talk.'], [PAL, 'Then from today they can talk to me.']); }
    else { r.push = Math.max(0, (r.push ?? 0) - dt); c.update(dt, STILL, NO); }
  }
  #friends(dt, p) {
    for (const q of this.here) {
      if (q === this.pal && this.beat === 'rescue') continue; q.push = 0; const up = Math.abs(p.y - q.pos.y) > 1.6, side = q.i ? 1 : -1; let to = null, how = 'run'; if (q === this.pal && !['home'].includes(this.beat)) { const e = Math.hypot(q.pos.x - p.x, q.pos.z - p.z); if (e > 1.7 && !up) { to = { x: p.x + (q.pos.x - p.x) / e * 1.2, z: p.z + (q.pos.z - p.z) / e * 1.2 }; how = e > 4 ? 'sprint' : 'run'; } } else if (this.beat === 'chase' || this.beat === 'roof') { const foot = { x: SPOT.stairs.x + 1.2 + q.i * 0.9, z: SPOT.stairs.z + 1.6 - q.i * 0.5 }; if (up || this.kite.s > LINE.at(-3).s) to = foot; else { const a = Math.atan2(this.kite.x - p.x, this.kite.z - p.z) + Math.PI; to = { x: p.x + Math.sin(a + side * 0.6) * 2.4, z: p.z + Math.cos(a + side * 0.6) * 2.4 }; } how = 'sprint'; }
      else if (this.beat === 'home' && this.t > 3) { to = { x: 0.5 + q.i * 2, z: 62 }; how = 'run'; if (Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 36) q.here = false; }
      const c = q.ctrl, d = to ? Math.hypot(to.x - q.pos.x, to.z - q.pos.z) : 0, face = Math.atan2(p.x - q.pos.x, p.z - q.pos.z); q.d = Math.hypot(p.x - q.pos.x, p.z - q.pos.z); q.look = clamp(wrapAngle(face - c.yaw), -1.1, 1.1);
      if (to && d > (this.beat === 'home' ? 0.6 : 0.9)) { const x = q.pos.x, z = q.pos.z, dir = steer(this.col, q, q.pos, to, 0.28); c.update(dt, dir, { ...NO, sprint: how === 'sprint' && d > 3 }); q.stuck = Math.hypot(q.pos.x - x, q.pos.z - z) < dt * 0.4 ? q.stuck + dt : 0; if (q.stuck > 3 && q.d > 14) { c.teleport(to.x, to.z, c.yaw, q.pos.y + 1); q.stuck = 0; } }
      else { c.update(dt, STILL, NO); if (Math.abs(wrapAngle(face - c.yaw)) > 0.8 && q.d < 14) c.yaw = wrapAngle(c.yaw + clamp(wrapAngle(face - c.yaw), -4 * dt, 4 * dt)); }
    }
  }
  /** One kind of blow at a time, never faster than he can follow. */
  #spar(dt, w) {
    const f = this.coach, h = w.hero, p = h.pos; this.dummy.swing = Math.max(0, this.dummy.swing - dt * 0.8); if (this.beat !== 'spar') { f.update(dt, STILL, NO, { watch: f.angle(h) }); return; } const step = this.step, a = f.angle(h), d = f.far(h); f.armed = 99; f.hp = f.max; f.wind = 100; f.spent = false; if (h.state === 'attack' && h.target === f && d < 2.4 && f.free) return f.update(dt, STILL, NO, { watch: a, guard: true });
    if (!f.free) return f.update(dt, STILL, NO, { watch: a }); f.pause = (f.pause ?? 2) - dt; let wish = STILL, face = step === 'strike' ? undefined : a; if (step && step !== 'strike' && !this.queue.length) { if (d > 1.75) { const k = Math.min(1, (d - 1.5) * 0.8); wish = { x: Math.sin(a) * k, z: Math.cos(a) * k }; } else if (f.pause <= 0 && h.free) { f.pause = 1.7; f.start('swat', h); return f.update(dt, STILL, NO, { watch: a }); } else if (d < 1.1) wish = { x: -Math.sin(a) * 0.5, z: -Math.cos(a) * 0.5 }; } else if (step === 'strike' && Math.hypot(SPOT.coach.x - f.pos.x, SPOT.coach.z - f.pos.z) > 0.6) wish = { x: (SPOT.coach.x - f.pos.x) * 0.6, z: (SPOT.coach.z - f.pos.z) * 0.6 };
    f.update(dt, wish, NO, { watch: face ?? a, cap: 1.6 });
  }
  /** What just happened between him and the newspaper. */
  react(events) {
    if (!this.lesson) return; for (const e of events) { const step = this.step; if (!step) return; let got = null; if (e.on === this.dummy && step === 'strike') got = 'strike'; else if (e.by === this.coach && e.type === 'parry' && (step === 'parry' || step === 'guard')) got = step; else if (e.by === this.coach && e.type === 'block' && step === 'guard') got = 'guard'; else if (e.by === this.coach && step === 'dodge' && (e.type === 'dodged' || e.type === 'miss') && this.rolled) got = 'dodge'; if (e.type === 'dodge') this.rolled = true; if (e.by === this.coach && e.type !== 'swing') this.rolled = false;
      if (e.by === this.coach && e.type === 'hit' && this.#once(`hit ${step}`)) this.tell(['Rahim', { guard: 'That was the sports page. Hold your guard up before it lands.', dodge: 'Do not stand there and be brave. Move.', parry: 'Nearly. Tap your guard at the very last moment.' }[step] ?? 'Again.']); if (!got) continue; this.steps[got] = (this.steps[got] ?? 0) + 1; this.cues.push('good'); if (this.step !== step) this.#next(this.step); }
  }
  #next(step) {
    this.coach.pause = 3.6; if (step === 'guard') this.tell(['Rahim', 'Good. Now I hit you, with yesterday’s news. Hold your guard up. Twice.']); else if (step === 'dodge') this.tell(['Rahim', 'Some things you cannot stop with your arms. Then you are simply not there.']); else if (step === 'parry') this.tell(['Rahim', 'Last one. Do not hold it. Meet it, just as it arrives.']);
    else { this.beat = 'spoken'; this.arena.remove(this.dummy); this.tell(['Rahim', 'There. Now you can lose to somebody bigger more slowly.'], ['Viraj', 'Who is coming, Rahim?'], ['Rahim', 'Nobody. For as long as I can manage it.']); this.queue.push({ t: this.queue.at(-1).t + 3.4, s: () => this.cues.push('grow') }); }
  }
  // ------------------------------------------------------------------ what he does
  mended() { if (this.beat !== 'lesson') return; this.beat = 'gate'; this.t = 0; this.tell(['Rahim', 'You heard it before you saw it. That is most of what I know.'], ['Rahim', 'Go on, out. Be home before the lamps. And stay away from that gate.']); }
  priced() { this.beat = 'night'; this.t = 0; this.men = false; this.coin = true; this.lines.push(['A brass coin with a lion on it. It is warm, as if somebody had only just let go.', 6]); this.tell(['Viraj', 'Who was that?'], ['Rahim', 'Nobody. A man who counts things.'], ['Viraj', 'Did he count me?'], ['Rahim', 'Eat your bread.']); }
  offer(w, act) {
    const h = w.hero, p = h.pos, near = (q, r, y = 1.2) => Math.hypot(q.x - p.x, q.z - p.z) < r && Math.abs((q.y ?? p.y) - p.y) < y; if (!this.age || !h.ctrl.grounded || h.ctrl.mode !== 'ground') return null;
    if (this.beat === 'hand' && this.t > 1.2 && near(this.pal.pos, 2.2)) return { text: 'Take his hand', short: 'Shake', go: () => { this.said.add('friend'); this.beat = 'gate'; this.t = 0; this.queue = []; this.cues.push('good', 'got'); this.tell([PAL, `${WHOLE}. I live behind the sweet shop. And you?`], ['Viraj', 'Viraj.'], [PAL, 'Good. Then that is settled. You are my best friend. Nobody asked you.']); this.lines.push([`${PAL} is with you now. He is not going to stop`, 5]); } };
    if (this.beat === 'lesson' && near(SPOT.bike, 1.6)) return { text: 'Listen to the bicycle', short: 'Listen', go: act.listen }; if (this.beat === 'chase' && this.kite.s >= LINE.at(-1).s && near({ ...this.kite, y: p.y }, 1.7) && this.kite.y - p.y < 2.4) return { text: 'Take the kite', short: 'Take', go: () => { this.kite.held = true; this.beat = 'roof'; this.t = 0; this.cues.push('got'); this.tell(['Sameer', 'He got it! The dustbin boy got it!'], ['Gudiya', 'He has a name. What is your name?'], ['Viraj', 'Viraj.']); } };
    if (this.beat === 'roof') { const q = this.here.filter((o) => near(o.pos, 1.9)).sort((a, b) => a.d - b.d)[0]; if (q) return { text: 'Give the kite back', short: 'Give', go: () => { this.kite.held = false; this.kite.on = false; this.beat = 'given'; this.t = 0; this.cues.push('good'); this.tell(['Sameer', 'You caught it. It is yours.'], ['Viraj', 'It is your string.'], ['Sameer', 'Then it is half yours. Come tomorrow, Viraj. Bring the half.'], ['Gudiya', 'There are men at your house. One of them has silver on his stick.']); this.queue.push({ t: this.queue.at(-1).t + 3, s: () => { this.beat = 'home'; this.t = 0; this.cues.push('dusk'); } }); } }; }
    if (this.beat === 'home' && near(SPOT.hide, 1.7)) return { text: 'Hide behind the cart', short: 'Hide', go: act.hide }; if (this.beat === 'night' && !this.queue.length && near(SPOT.bike, 2.4)) return { text: 'Say goodnight', short: 'Goodnight', go: () => this.cues.push('grow') }; return null;
  }
  /** { head, sub, at } */
  goal() {
    const b = this.beat; if (this.age === 'teen') { const s = this.step; return s ? { head: { strike: 'Hit the tyre', guard: 'Guard against the newspaper', dodge: 'Get out of its way', parry: 'Guard at the last moment' }[s], sub: `${this.steps[s] ?? 0} of ${STEPS[s]}`, at: s === 'strike' ? SPOT.tyre : null } : { head: 'Rahim' }; }
    if (b === 'lesson') return { head: 'Rahim wants you', sub: 'Listen to the bicycle', at: SPOT.bike }; if (b === 'gate' && !this.said.has('friend')) return { head: 'Out until the lamps', sub: 'Somebody is flying a kite by the stepwell', at: SPOT.tease }; if (b === 'tease') return { head: 'They will not let you past' }; if (b === 'rescue') return { head: 'Somebody is coming' }; if (b === 'hand') return { head: `${PAL} is holding out his hand`, at: this.pal.pos }; if (b === 'gate') return { head: 'Out until the lamps', sub: 'Somebody is flying a kite by the stepwell', at: this.said.has('meet') ? null : this.pals[0].pos }; if (b === 'chase') return this.said.has('snag') ? { head: 'The kite is on a roof', sub: 'Up the stairs on the street side', at: this.kite } : { head: 'Catch the kite', at: this.kite };
    if (b === 'roof') return { head: 'You have it', sub: 'Take it down to them', at: this.pals[1].pos }; if (b === 'given') return { head: 'Sameer and Gudiya' }; if (b === 'home') return { head: 'There are men at home', sub: 'Get behind the cart without being seen', at: SPOT.hide }; if (b === 'night') return { head: 'Home', sub: 'Say goodnight to Rahim', at: SPOT.bike }; return null;
  }
  save() { return { age: this.age, from: this.from ?? null, beat: this.beat, said: [...this.said], kite: { s: this.kite.s, on: this.kite.on, held: this.kite.held }, men: this.men, coin: this.coin, steps: { ...this.steps }, pals: this.pals.map((p) => ({ here: p.here, pos: { ...p.pos }, yaw: p.ctrl.yaw })) }; }
  /** A conversation that was going on is not repeated; what came after it simply happens. */
  load(q) {
    this.end(); if (!q) { this.coin = false; this.said = new Set(); this.steps = {}; return; } this.age = q.age; this.from = q.from; this.beat = q.beat; this.said = new Set(q.said); if (['tease', 'rescue', 'hand'].includes(this.beat)) this.beat = 'gate'; if (this.said.has('meet') || (this.age === 'boy' && !['lesson', 'gate'].includes(this.beat))) this.said.add('friend'); Object.assign(this.kite, q.kite); this.#fly(); this.men = q.men; this.coin = q.coin; this.steps = { ...q.steps }; this.t = 9; this.words = []; this.lines = []; this.cues = []; q.pals.forEach((o, i) => { const p = this.pals[i]; p.here = o.here; if (o.here) p.ctrl.teleport(o.pos.x, o.pos.z, o.yaw, o.pos.y + 0.5); });
    if (this.age === 'teen') { this.coach.ctrl.teleport(SPOT.coach.x, SPOT.coach.z, 1.2); this.coach.reset(); this.arena.add(this.coach); if (this.beat === 'spar') this.arena.add(this.dummy); } if (this.age === 'boy' && !this.said.has('friend')) this.pal.here = false; if (this.beat === 'gate' && this.said.has('meet')) { this.beat = 'chase'; } if (this.beat === 'given') { this.beat = 'home'; this.cues.push('dusk'); } if (this.beat === 'spoken') this.cues.push('grow');
  }
}
