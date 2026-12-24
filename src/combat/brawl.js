// Anybody grown up can be hit, and most of them hit back. Whoever is drawn into it steps out of the crowd, fights like a person who
// has never been taught, and goes back to his day afterwards. The police come the same way, and they have been taught.
// Pure logic: no rendering, no DOM.
import { makeRng } from '../core/math.js';
import { BODY as B, KIDS, ROLES, WHO } from '../world/roles.js';
import { Crew, KIND } from './crew.js';

Object.assign(KIND, {
  local: { max: 42, power: 0.5, moves: ['swing', 'hook', 'swing'], cover: 0.12, weapon: null, lungs: 0.42 },
  tough: { max: 74, power: 0.72, moves: ['cross', 'left', 'swing', 'hook'], cover: 0.28, weapon: null, lungs: 0.7 },
  constable: { max: 58, power: 0.66, moves: ['lathi', 'sweep2', 'lathi'], cover: 0.24, weapon: 'lathi', lungs: 0.6 },
});
const SAY = { fight: ['Oh, you want to? Come on, then!', 'My shirt! This is my good shirt!', 'Hit me? Me? In my own street?', 'Hold my bag. Somebody hold my bag!', 'I did two years of wrestling, brother.'], run: ['Help! He has gone mad!', 'Not the face! Take the money!', 'Police! Somebody call the police!'], pick: ['What are you looking at?', 'You walked into me. Say sorry.', 'Nice coat. Give it here.', 'You. I do not like your hair.'], law: ['Stop! Police! Stay where you are!', 'Drop it. Hands where I can see them!', 'That is him! Behind him!'], lost: ['All right! All right. You win.', 'My tooth. Has anybody seen my tooth?', 'I was only going to buy milk.'] };
const NEVER = new Set(['priest', 'imam', 'father', 'faithful']);
export class Brawl {
  constructor(col, arena, seed = 9) { this.crew = new Crew(col, arena, seed, []); this.crew.on = true; this.crew.mute = true; this.rng = makeRng(seed, 88); this.words = []; this.cues = []; this.turn = 0; this.next = 150; this.beaten = 0; }
  get men() { return this.crew.extra; }
  get fighting() { return this.crew.fighting; }
  get officers() { return this.men.filter((m) => m.law && !m.out && !m.away); }
  clear() { this.crew.dismiss(); this.crew.fallen.length = this.crew.drops.length = 0; }
  #say(who, set) { const L = SAY[set]; this.words.push([who, L[this.turn++ % L.length]]); }
  /** May this one be struck at all? Children never, and nobody who is praying or looks after a place of prayer. */
  can(q) { return !!q && !KIDS.has(q.kind) && !NEVER.has(q.role) && !q.gone; }
  /** Out of the crowd, on to their own two feet. from: { list, by } the place they came from. */
  enlist(q, kind, from, mind = 'fight') { const i = from.list.indexOf(q); if (from.folk) q.away = true; else if (i >= 0) from.list.splice(i, 1); if (q.key && from.by) from.by.delete(q.key); if (from.folk && q.kind === undefined) q.kind = Math.max(0, WHO.indexOf(q.name)); this.crew.call({ x: q.pos.x, z: q.pos.z, at: q.pos.y }, [[kind, 0, 0, 0, 0, q.yaw]], mind); const m = this.men.at(-1); m.q = q; m.from = from; m.ctrl.pos.y = q.pos.y; m.look = { tone: q.tone ?? 1, tall: q.tall ?? 1, dye: q.dye ?? 0 }; return m; }
  /** You raise your hand against somebody who was only walking by. Returns their fighter. */
  provoke(q, from, hero) {
    if (!this.can(q)) return null; const police = q.role === 'police' || q.role === 'policewoman', soft = [B.granny, B.elder, B.sari, B.sari2].includes(q.kind), brave = police || q.role === 'soldier' || q.role === 'bouncer' || this.rng() < (soft ? 0.3 : 0.75), m = this.enlist(q, police ? 'constable' : ['soldier', 'bouncer', 'porter', 'builder'].includes(q.role) ? 'tough' : 'local', from); m.foe = hero; m.law = police; const name = ROLES[q.role]?.name ?? 'A neighbour';
    if (!brave) { m.out = true; m.runs = true; m.idle = 0; this.#say(name, 'run'); } else this.#say(name, police ? 'law' : 'fight'); return m.f;
  }
  /** The police step out of the crowd. */
  constable(q, from, hero) { const m = this.enlist(q, 'constable', from); m.law = true; m.foe = hero; m.alarm = 1; if (this.turn % 2 === 0 || this.officers.length < 2) this.#say(ROLES[q.role]?.name ?? 'A policeman', 'law'); else this.turn++; return m; }
  /** Once in a while somebody has had a bad day and you are the nearest. */
  #trouble(dt, w) { if (!w.calm) return; if ((this.next -= dt) > 0) return; const L = w.crowd.list.filter((q) => (q.kind === B.man || q.kind === B.lad) && !q.lead && !q.rides && ['neighbour', 'student', 'porter', 'builder', 'driver'].includes(q.role) && Math.hypot(q.pos.x - w.pos.x, q.pos.z - w.pos.z) < 9 && Math.abs(q.pos.y - w.pos.y) < 1); if (!L.length) { this.next = 6; return; } this.next = 260 + this.rng() * 200; const m = this.enlist(L[0], 'tough', w.crowd); m.foe = w.hero; m.picked = true; this.#say(ROLES[m.q.role].name, 'pick'); }

  /** w: what a crew wants, and { crowd, pos, calm: a quiet street, stars } */
  update(dt, w) {
    for (const m of this.men) { if (m.law) { m.post.x = w.pos.x; m.post.z = w.pos.z; if (!w.stars && m.mind === 'fight' && !m.f.down && this.crew.truce <= 0 && (m.quiet = (m.quiet ?? 0) + dt) > 1.5) m.mind = 'home'; else if (w.stars) { m.quiet = 0; m.lost = 0; if (!m.out && m.mind !== 'fight') { m.mind = 'fight'; m.foe = w.hero; } } } }
    this.crew.update(dt, w); this.crew.words.length = 0; for (const m of [...this.men]) { const d = Math.hypot(m.pos.x - w.pos.x, m.pos.z - w.pos.z); if (m.f.state === 'out' && !m.looted) { m.looted = true; this.beaten++; this.crew.fallen.push({ kind: m.law ? 'cop' : 'local', x: m.pos.x, y: m.pos.y, z: m.pos.z }); this.cues.push(['beaten', m]); if (!m.law) this.#say(ROLES[m.q.role]?.name ?? 'A neighbour', 'lost'); }
      if (d > 80) this.#leave(m, false); else if (m.f.free && ((m.out && (m.looted || d > 13 || m.idle > 8)) || (!m.out && m.mind !== 'fight' && m.mind !== 'stand'))) this.#leave(m, true); } this.#trouble(dt, w);
  }
  /** Back into the crowd, in a hurry. */
  #leave(m, back) { const L = this.men, q = m.q, F = m.from; L.splice(L.indexOf(m), 1); this.crew.arena.remove(m.f); Object.assign(q.pos, { x: m.pos.x, y: m.pos.y, z: m.pos.z }); q.yaw = m.ctrl.yaw; q.v = 0; if (F.folk) { q.away = false; if (!back) q.pos.x = 1e6; q.fear = 5; return; } if (!back) { q.gone = true; return; } q.gone = false; q.lead = null; q.idle = 0; if (m.looted || m.runs) q.fear = 7; if (q.key) { if (F.by.has(q.key)) return; q.path = null; q.fear = Math.max(q.fear, 0.1); F.by.set(q.key, q); } F.list.push(q); }
  /** Everybody who came because of the stars goes back to standing on corners. */
  dismiss() { for (const m of [...this.men]) if (m.law) this.#leave(m, true); }
  /** Two more, out of a car. at: [{ x, y, z }]. */
  arrive(at, yaw, crowd, hero) { return at.map((p, i) => { const q = { role: i ? 'policewoman' : 'police', kind: i ? B.young : B.man, top: 0xb8955c, low: 0xa8854e, hat: 'capp', hand: i ? null : 'stick', back: null, pose: null, hold: null, dye: 0, id: 9000 + this.turn * 2 + i, pos: { ...p }, yaw, v: 0, pace: 1.3, lane: 0, wait: 0, idle: 0, call: false, phase: 0, fear: 0, tone: 1, side: 0, tall: 1.02, ...crowd.spot(p) }; return this.constable(q, crowd, hero); }); }
}
