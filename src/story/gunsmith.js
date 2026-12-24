// The owners of the weapon shops. They sell to anybody with money, they never put their own gun down, and the law lets them use it on
// whoever tries to rob them. Pure logic: no rendering, no DOM.
import { SHOPS, shopAt } from '../world/arms-plan.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), SAY = { hello: ['Come in, come in. Look with your eyes. Hands come after money.', 'Everything here works. I have tried all of it. Not on people. Mostly.', 'You break it, you marry it.'], warn: ['Do not. I have a licence, a reason, and two barrels.', 'Think, brother. Think very fast.'], down: ['My shoulder! Take it, take the tin!'], back: ['You have a face I remember. Buy something, or go.'], thief: ['Everything in the tin! Now!'], shot: ['And that is why I do not sleep in the shop. I stand in it.', 'Third one this month. They never read the sign.'] };
export const OWNER = { hp: 95, dmg: 26, gap: 1.35, sleep: 180 };
export class Gunsmith {
  constructor() { this.all = SHOPS.map((s, i) => ({ i, s, hp: OWNER.hp, state: 'calm', t: 0, wait: 0, till: 260 + i * 90, met: false, thief: null, next: 160 + i * 50 })); this.words = []; this.lines = []; this.cues = []; this.turn = 0; }
  #say(set, who = 'Gabbar') { const L = SAY[set]; this.words.push([who, L[this.turn++ % L.length]]); }
  near(p) { return this.all.reduce((a, b) => (far(b.s.owner, p) < far(a.s.owner, p) ? b : a)); }
  /** Can he be hit where he stands? For the line of a shot. */
  target(p, r = 60) { const o = this.near(p); return o.state !== 'down' && far(o.s.owner, p) < r ? o : null; }
  hurt(o, n) { if (o.state === 'down') return; o.hp -= n; if (o.hp <= 0) { o.state = 'down'; o.t = 0; this.#say('down'); this.cues.push(['down', o]); } else if (o.state !== 'fire') { o.state = 'fire'; o.wait = 0.35; } }
  /** w: { pos, threat: he is being aimed at, or somebody has struck or fired in the shop, out: you are on the ground, riding } */
  update(dt, w) {
    for (const o of this.all) {
      o.t += dt; const d = far(o.s.owner, w.pos), here = d < 40 ? shopAt(w.pos) === o.s : false; if (o.state === 'down') { if (o.t > OWNER.sleep && d > 30) Object.assign(o, { state: 'calm', hp: OWNER.hp, till: 260 + o.i * 90, met: false }); continue; } if (d > 60) { o.state = 'calm'; o.thief = null; o.hp = OWNER.hp; continue; }
      if (here && !o.met) { o.met = true; this.#say(o.grudge ? 'back' : 'hello'); }
      if (o.state === 'calm') { if (w.threat && d < 13) { o.state = 'warn'; o.t = 0; this.#say('warn'); this.cues.push(['warn', o]); } else this.#thief(o, dt, w, d); }
      else if (o.state === 'warn') { if (!w.threat && o.t > 0.8) { o.state = 'calm'; } else if (o.t > 1.5) { o.state = 'fire'; o.wait = 0; o.grudge = true; this.cues.push(['robbery', o]); } }
      else if (o.state === 'fire') { o.wait -= dt; if (w.out || d > 17 || (!here && !w.threat && o.t > 3)) { o.state = 'calm'; o.t = 0; } else if (o.wait <= 0) { o.wait = OWNER.gap; this.cues.push(['shoot', o]); } }
    }
  }
  /** Now and then somebody else has the same bad idea. */
  #thief(o, dt, w, d) {
    if (o.thief) { const T = o.thief; T.t += dt; if (!T.q || T.q.gone || T.t > 40) { o.thief = null; return; } const a = far(T.q.pos, o.s.counter); if (!T.said && a < 2.2) { T.said = true; T.t = 0; this.#say('thief', 'A man in a scarf'); } if (T.said && T.t > 1.7) { this.cues.push(['stops', o, T.q]); this.#say('shot'); o.thief = null; } return; }
    if (d > 26 || d < 4 || w.riding || w.busy) return; if ((o.next -= dt) > 0) return; o.next = 420; this.cues.push(['thief', o]);
  }
  /** What is in the tin, when nobody is standing behind it. */
  offer(p) { const o = this.near(p); return o.state === 'down' && o.till > 0 && far(o.s.owner, p) < 3.4 ? { text: `Take what is in the tin, Rs\u00a0${o.till}`, short: 'Take', go: () => { this.cues.push(['till', o, o.till]); o.till = 0; } } : null; }
}
