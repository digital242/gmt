// The way down. The anklet opens the door, the stair ends in water, and on the far side of the wall there is a city.
// Like everything in this story it only watches where you are and speaks up. Pure logic: no rendering, no DOM.
import { PAL } from './pal.js';
import { DOOR, GATE, LAKE, NORTH_GATE, TOWER, WINCH, ring } from '../world/below-plan.js';
import { isDeep } from '../world/deep-plan.js';
import { WELL, isBelow } from '../world/layout.js';

/** Overheard in the lanes, one at a time. */
const TALK = [
  'I sold my name in the spring. The new one itches.', 'What do I owe? Do not say it out loud.', 'Down here nobody carries money. They carry each other’s debts.', 'She holds my father’s debt, so I hold her umbrella.',
  'Whoever holds your debt decides your life. That is the only law we have.', 'You smell of sunlight. Are you lost?', 'They say the Queen still sings at the river gate.', 'My grandmother saw the sky once. She said it was too big.', 'Pay him in years. He likes years.',
];
const PLACES = [
  { id: 'market', at: (p) => ring(p.x, p.z) > 33 && ring(p.x, p.z) < 38 && p.y < -53 && p.y > -55, text: 'Every stall has a scale, and none of them is for weighing food.' },
  { id: 'high', at: (p) => p.y > -45.5 && ring(p.x, p.z) > 69 && !isDeep(p.x, p.z), text: 'From up here the lanterns look like stars that somebody has to refill.' },
];
export class Descent {
  constructor(passage) { this.passage = passage; this.stage = 'door'; this.said = new Set(); this.lines = []; this.words = []; this.cues = []; this.hush = 14; this.t = 0; this.next = 0; }
  #once(id, text, sec = 6) { if (this.said.has(id)) return false; this.said.add(id); this.lines.push([text, sec]); return true; }
  /** Told as the years finish passing. */
  grown() { if (this.said.has('grown')) return false; this.said.add('grown'); return true; }

  /** w: { hero, mate, camera, talker: is somebody of the lanes within earshot } */
  update(dt, w) {
    const p = w.hero.pos, c = w.hero.ctrl, P = this.passage, low = isBelow(p.x, p.z, p.y), tower = ring(p.x, p.z) < TOWER.out, out = low && p.y < -20 && !tower; this.t += dt; this.low = low; this.out = out; this.hush = Math.max(0, this.hush - dt);
    if (!P.doorOpen && p.y < -WELL.depth + 1 && Math.hypot(p.x - DOOR.x, p.z - DOOR.z) < 4 && this.#once('door', 'The lullaby stops. Someone on the other side is listening.')) this.cues.push('chime');
    if (low && tower && p.y < -13) this.#once('stair', 'The song is under you now. It has been under you all your life.');
    if (tower && low && p.y < TOWER.floor + 0.6 && !P.gateOpen) this.#once('gate', 'The gate is worked from the far side. But the water goes under the wall.');
    if (out && this.stage !== 'below') { this.stage = 'below'; this.arrive = this.t; this.cues.push('arrive'); }
    if (this.stage === 'below' && this.t - this.arrive > 1.2 && out && !c.under) { if (this.#once('neeche', 'Neeche. A city that never paid its way out.', 7)) this.hush = 9; }
    if (out && this.said.has('neeche') && this.hush <= 0) for (const q of PLACES) if (q.at(p) && c.grounded && this.#once(q.id, q.text)) { this.hush = 10; return; }
    if (out && p.z < NORTH_GATE.z + 14 && Math.abs(p.x) < 14 && this.#once('river', 'The song comes down the river, through the bars. Whoever sings it knows you are here.', 7)) { this.cues.push('chime'); this.hush = 12; }
    if (out && w.talker && !isDeep(p.x, p.z) && c.mode === 'ground' && this.hush <= 0 && this.said.has('neeche')) { this.words.push(['Someone', TALK[this.next++ % TALK.length]]); this.hush = 13; }
    if (w.mate && out && this.said.has('neeche') && this.hush <= 0 && !this.said.has('tara')) { this.said.add('tara'); this.words.push([w.mate.f.name, w.mate.f.name === PAL ? 'All my life I have lived up there. Nobody told me there was a down here.' : 'I heard this place before I saw it.']); this.hush = 10; }
  }
  /** What the use key would do here, or null. */
  offer(w) {
    const h = w.hero, p = h.pos, P = this.passage; if (!h.free || w.riding || !h.ctrl.grounded) return null;
    if (!P.doorOpen && !isBelow(p.x, p.z, p.y) && p.y < -WELL.depth + 1 && Math.abs(p.x) < 1.6 && p.z < -18.6) return { text: 'Fit the anklet to the door', short: 'Fit', go: () => { h.ctrl.yaw = Math.PI; h.ctrl.crouching = false; this.cues.push('fit'); h.busy('mend', 1.7, () => { P.openDoor(); this.cues.push('door'); this.#once('opened', 'It fits. It always would have.', 5); if (this.stage === 'door') this.stage = 'stair'; }); } };
    if (!P.gateOpen && Math.hypot(p.x - WINCH.x, p.z - WINCH.z) < 1.5 && Math.abs(p.y - GATE.y) < 1) return { text: 'Turn the wheel', short: 'Turn', go: () => { h.ctrl.yaw = Math.atan2(WINCH.x - p.x, WINCH.z - p.z); h.ctrl.crouching = false; this.cues.push('wheel'); h.busy('mend', 2.6, () => { P.openGate(); this.cues.push('gate'); this.#once('dry', 'Now there is a dry way home.', 5); }); } };
    if (!P.gateOpen && isBelow(p.x, p.z, p.y) && Math.abs(p.y - GATE.y) < 1.5 && p.x > GATE.x && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 2.6) return { text: 'Look through the bars', short: 'Look', go: () => { h.ctrl.yaw = -Math.PI / 2; this.lines.push(['The wheel that lifts them is on the other side. Swim across the shaft, hold C, and go under the wall where the water glows', 8]); } };
    return null;
  }
  /** [title, line under it], or null when the goal is somebody else's business. */
  goal(w) {
    const p = w.hero.pos, P = this.passage, low = isBelow(p.x, p.z, p.y);
    if (!low) { if (p.y > -WELL.depth + 1.2 || p.z > WELL.z1) return null; if (this.stage === 'below') return null; return P.doorOpen ? ['The door is open', 'The song comes up the stair'] : ['The door knows you', 'Rahim’s anklet is warm in your hand']; }
    if (ring(p.x, p.z) < TOWER.out || p.y > -20) return P.gateOpen ? ['The long stair', 'Dheradhun at the top, Neeche at the foot'] : p.y > TOWER.floor + 1.5 ? ['Follow the lullaby down', `Water, ${Math.round(p.y - LAKE.level)} m below you`] : ['Dive under the wall', 'East side of the shaft, where the water glows'];
    if (!P.gateOpen) return ['Neeche', `Find the wheel that opens the water gate, ${way(WINCH, w)}`]; if (!this.said.has('river')) return ['Follow the lullaby up the river', way(NORTH_GATE, w)]; return ['Neeche is open to you', 'The river gate is barred. The lanes and the roofs are not'];
  }
}
/** How far something is and which way, as you are looking. */
export function way(q, w) { const p = w.hero.pos, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), f = w.camera, a = Math.atan2(-f.fz * dx + f.fx * dz, f.fx * dx + f.fz * dz), side = Math.abs(a) < 0.5 ? 'ahead' : Math.abs(a) > 2.5 ? 'behind you' : a > 0 ? 'to the right' : 'to the left'; return `${d < 20 ? Math.round(d) : Math.round(d / 5) * 5} m ${side}`; }
