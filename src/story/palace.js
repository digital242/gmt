// The palace, and the end of the song. Four people each kept a little of the last line; any three of them make it whole. Then
// the door, the clerk, the wheel, the stair, the one on the landing, and her. It watches where you are and speaks up. Pure
// logic: no rendering, no DOM. Nobody dies in here, and nobody is made to pay.
import { FAR, MOTI, PALACEDOOR } from '../world/deep-plan.js';
import { DESK, F, HERS, HERSPOT, LANDING, POOL, SHOES, SLUICE, UP, housed, roomAt } from '../world/palace-plan.js';

const near = (p, q, r, y = 2.2) => Math.hypot(p.x - q.x, p.z - q.z) < r && Math.abs(p.y - q.y) < y;
export const KEEPERS = { iqbal: 'Rahim', nargis: 'Nargis', nuru: 'Old Nuru', moti: 'Moti' }, NEED = 3, NURU = { x: FAR.x + 1.4, y: -55, z: FAR.z + 2 }, WATCHER = { x: 4.6, z: -479.4, y: UP, yaw: -0.5 };
const TOLD = {
  iqbal: [['Viraj', 'The night you found me. Was I making any noise?'], ['Rahim', 'You were humming. Two years old, on a rubbish heap, and humming at me as if I were late.'], ['Rahim', 'I have hummed it at engines for twenty-four years. The end goes down, like this. Like somebody on a stair, in the dark, trying not to wake the house.']],
  nargis: [['Viraj', 'She sang between the reels. All of it?'], ['Nargis', 'Three lines for the customers. The last one she kept for when the hall was empty and she was folding the seats up.'], ['Nargis', 'I asked her why. She said it was not finished until there was somebody to put to bed.']],
  nuru: [['Old Nuru', 'I rowed her up, the night she came down. One passenger. No luggage.'], ['Old Nuru', 'She sang the end of it once, in the middle of the water, very quietly. And then never again.'], ['Old Nuru', 'I am eighty-one. I remember it because nothing since has been that quiet.']],
  moti: [['Moti', 'Her first week here she sold me one thing. A music box, with a bent tooth. It plays only the last line, and it plays it badly.'], ['Moti', 'I have never been able to sell it. Nobody wants the end of a song without the rest of it.'], ['Moti', 'Take it. I would like, once, to see something in this shop go home.']],
};
const ASHA = ['Sit. Or stand, if you are like him. You can tell me anything. You can tell me what you had for breakfast.', 'I keep starting the song and forgetting to stop. The boatmen have complained. It is wonderful.', 'Asha. Say it whenever you like. It has not been used in a long time.', 'I wrote to your father. One line. It took me all day. I will tell you if he answers.', 'Bring the old man who found you. I have twenty-four years of thank you to say, and he will hate every minute of it.'];
const BHAIRAV = { asked: ['The handle is brass. The wheel is on the far side of the hall, behind the water. Try not to fall in. The keys are sharp.', 'I would come with you, but I have a desk.'], free: ['Out of work twice in one year. I am thinking of writing a book. A short one, this time.', 'She told me I may go. I got as far as the door and sat down again. Where does a man go, who has written down everybody?', 'You could have hit me. I had a page ready for it.'] };
const WATCH = ['I had forgotten what the air is like on my face. It is damp. It is lovely.', 'My mother thinks I am still in the palace. I am. But now she can see me from the bridge.', 'Go on up. Wipe your feet.'];

export class Palace {
  constructor(works) { this.w = works.inner; this.works = works; this.reset(); }
  reset() { Object.assign(this, { pieces: new Set(), clerk: 0, handle: false, read: false, watch: 0, her: 0, said: new Set(), words: [], lines: [], cues: [], t: 0, next: 0, hush: 0 }); }
  #once(k) { if (this.said.has(k)) return false; this.said.add(k); return true; }
  get whole() { return this.pieces.size >= NEED; }
  get free() { return this.her === 2; }
  /** Somebody is standing between you and the next room, and it is not a conversation. */
  get fighting() { return this.clerk === 1 || this.watch === 1; }
  wants(who, heard = true) { return heard && !this.w.open && !this.whole && !this.pieces.has(who); }
  /** One of the four tells you their part of it. */
  tell(who) {
    if (this.pieces.has(who)) return; this.pieces.add(who); this.words.push(...TOLD[who]); const n = this.pieces.size; this.cues.push('piece', 'keep'); this.lines.push([n >= NEED ? 'Three people, one line. It goes down like a stair. You have all of it now, and there is a door that wants to hear it.' : `${n} of ${NEED}. It is a little longer than it was.`, 7]);
  }
  /** w: { hero, clear: nobody left standing } */
  update(dt, w) {
    const p = w.hero.pos, inside = housed(p.x, p.y + 0.5, p.z), room = inside ? roomAt(p.x, p.y + 0.5, p.z, 0.2)?.id : null, W = this.w; this.t += dt; this.inside = inside; this.room = room; this.hush = Math.max(0, this.hush - dt);
    if (W.drained && W.ebb > 0.45 && this.#once('stair')) { this.cues.push('stone'); this.lines.push(['Somewhere behind you, stone is climbing out of stone.', 5]); }
    if (!inside) { if (this.fighting && Math.hypot(p.x, p.z + 470) > 30) this.#calm(); return; }
    if (room === 'hall' && this.#once('hall')) { this.lines.push(['Everybody in Neeche, on brass, right up into the dark. A few of them have a lamp burning.', 7]); this.cues.push('chime', 'keep'); }
    if (room === 'drowned' && !W.drained && this.#once('drowned')) this.lines.push(['A room full of water, to the top step. Something shines on the bottom, a great deal of it.', 6]);
    if (this.clerk === 0 && room === 'counting' && p.x < -15) { this.clerk = 1; this.cues.push(['guards', 'counting house']); this.words.push(['Bhairav', 'Mind the third shelf. It is alphabetical, and it bites.'], ['Viraj', 'You.'], ['Bhairav', 'She gave me a desk. I have never been so happy. Gentlemen, this one is in the wrong room.']); this.fresh = 0; }
    if (this.clerk === 1) { this.fresh += dt; if (this.fresh > 1 && w.clear) { this.clerk = 2; this.cues.push('keep'); this.words.push(['Bhairav', 'You hit people the way Rahim mends engines. You listen first. It is very unpleasant to watch.']); } else if (room !== 'counting' && room !== 'west way' && room !== 'hall' && !w.clear) this.#calm(); }
    if (this.watch === 0 && W.up && p.y > UP - 0.6 && p.z < -476.4 && w.hero.free) { this.watch = 1; this.cues.push(['boss', 'watchman']); this.words.push(['The watchman', 'Nobody goes up.'], ['Viraj', 'So one of you does talk.']); }
    if (this.watch === 1 && p.y < F + 1) this.#calm();
    if (this.watch === 2 && this.her === 0 && room === 'hers' && Math.abs(p.x) < 8.2 && w.hero.free) { this.her = 0.5; this.cues.push(['scene', 'mother']); }
  }
  /** You got away from them, or they from you: it can be begun again. */
  #calm() { if (this.clerk === 1) this.clerk = 0; if (this.watch === 1) this.watch = 0; this.cues.push('calm'); }
  /** The mask is on the floor in two halves. */
  passed() { this.watch = 2; this.cues.push('keep'); this.words.push(['The watchman', 'Twenty years I have stood here. Nobody ever asked me what I was guarding.'], ['Viraj', 'What were you guarding?'], ['The watchman', 'A woman who does not sleep. Go up. Wipe your feet, she has just done the stair.']); }
  /** A scene has ended. */
  after(name) { if (name === 'mother') { this.her = 1; this.cues.push(['sing', 'together'], 'keep'); } else if (name === 'asha') { this.her = 2; this.cues.push('free', 'keep'); this.hush = 12; } }
  /** The singing is over. */
  sang(kind) { if (kind === 'door') { this.w.open = true; this.cues.push('open', 'keep'); this.lines.push(['The last lock was never a lock. It was somebody waiting to be answered.', 7]); } else this.cues.push(['scene', 'asha']); }
  offer(w) {
    const h = w.hero, p = h.pos, W = this.w, talk = (text, short, go) => ({ text, short, go });
    if (this.whole && !W.open && near(p, { ...PALACEDOOR, z: PALACEDOOR.z + 2.2 }, 4.6)) return talk('Sing her the last line', 'Sing', () => { h.ctrl.yaw = Math.PI; this.cues.push(['sing', 'door']); }); if (this.fighting) return null;
    if (this.clerk >= 2 && near(p, { ...DESK.clerk, y: F }, 3.8)) return talk('Talk to Bhairav', 'Talk', () => this.#clerk()); if (this.clerk >= 2 && near(p, { ...DESK.book, y: F }, 1.7)) return talk('Read the open book', 'Read', () => { this.read = true; this.cues.push('paper', 'keep'); this.lines.push([this.free ? 'Somebody has written one more word at the bottom of the page, in blue ink. Found.' : ['Page one, in her hand. “A boy, two years old, brass ring on the left foot. Lost, not sold. Reward: everything.”', 'Under it, once a year, in Bhairav’s neat letters: “Looked for. Not found. Paid.” Twenty-four times.'][this.next++ % 2], 8]); });
    if (!W.drained && near(p, SLUICE.stand, 2.4)) return this.handle ? talk('Put the handle on, and turn', 'Turn', () => { h.ctrl.yaw = Math.PI / 2; this.cues.push('ratchet'); h.busy('mend', 2.4, () => { W.drained = true; this.cues.push('drain', 'keep'); this.lines.push(['For a moment nothing. Then the whole room takes a breath, and the water starts to leave.', 6]); }); }) : talk('Look at the wheel', 'Look', () => this.lines.push(['A wheel for letting the water out. Somebody has taken its handle away.', 5]));
    if (W.drained && W.ebb > 0.7 && p.y < F - 3 && p.x > POOL.x0) return talk('Pick up a key', 'Look', () => this.lines.push([['House keys. Thousands of them. Every one is somebody’s front door.', 'There is a tag on this one. “The blue house by the bridge. Back by Friday.”', 'They gave her the key, and she let them go on living there. She just wanted to be the one holding it.'][this.next++ % 3], 6]));
    if (this.watch === 2 && near(p, WATCHER, 2.3)) return talk('Talk to the watchman', 'Talk', () => this.words.push(['The watchman', WATCH[this.free ? this.next++ % 2 : 2]]));
    if (this.her === 1 && this.room === 'hers') return talk('Sing it with her', 'Sing', () => this.cues.push(['sing', 'together']));
    if (this.free && near(p, HERSPOT.window, 2.3)) return talk('Talk to her', 'Talk', () => { this.words.push(['Asha', ASHA[this.next++ % ASHA.length]]); this.hush = 6; });
    if (this.her === 2 && p.y > HERS - 1 && p.z < SHOES.z + 1.5 && Math.abs(p.x) < 7.6) return talk('Look at the shoes', 'Look', () => this.lines.push([p.x > 6 ? 'The last pair is gone from the shelf. You are wearing them.' : p.x < -5 ? 'The first pair would fit in one hand.' : 'Every year she guessed, and every year she guessed one size too big, so that you would have time.', 6]));
    return null;
  }
  #clerk() {
    if (this.free) return void this.words.push(['Bhairav', BHAIRAV.free[this.next++ % 3]]); if (this.handle) return void this.words.push(['Bhairav', BHAIRAV.asked[this.next++ % 2]]); this.handle = true; this.cues.push('coin', 'keep');
    this.words.push(['Viraj', 'Where is she?'], ['Bhairav', 'Up. The stair has lain in the floor since the day she had the water let in on top of it. Here: the handle. The wheel is across the hall.'], ['Bhairav', 'She paid me to look for a boy, you know. Every year. I wrote down “not found”, every year, and she paid.'], ['Viraj', 'You knew where I was. You came to our garage.'], ['Bhairav', 'It was the best page I ever had. Two people paying for the same child, and neither of them knowing.'], ['Bhairav', 'I have been meaning to feel something about it.']);
  }
  /** What the door says, while it is still waiting. */
  hint() { const n = this.pieces.size; return this.whole ? 'You have the whole of it now. Sing.' : n ? `You have ${n === 1 ? 'one piece' : 'two pieces'} of the last line. Who else heard her?` : 'It wants the last line. Whoever found you may know it, or heard her sing, or bought what she sold.'; }
  goal(w) {
    const p = w.hero.pos, W = this.w, at = (q) => q; if (this.free) return { head: 'Neeche owes nobody', sub: this.room === 'hers' ? '' : this.inside ? 'She is upstairs, singing' : 'From here you can hear the end of it' };
    if (!W.open) { if (this.whole) return { head: 'Sing at the palace door', sub: 'All four lines', at: at({ ...PALACEDOOR, z: PALACEDOOR.z + 2 }) }; const left = Object.keys(KEEPERS).filter((k) => !this.pieces.has(k)), here = [['moti', MOTI], ['nuru', NURU]].filter(([k]) => left.includes(k)).sort((a, b) => Math.hypot(a[1].x - p.x, a[1].z - p.z) - Math.hypot(b[1].x - p.x, b[1].z - p.z))[0]; return here ? { head: `The last line, ${this.pieces.size} of ${NEED}`, sub: `Ask ${KEEPERS[here[0]]}`, at: here[1] } : { head: `The last line, ${this.pieces.size} of ${NEED}`, sub: `${left.map((k) => KEEPERS[k]).join(' or ')}, up in the daylight. Go, or telephone` }; }
    if (!this.inside) return { head: 'The palace is open', sub: 'Go in', at: { x: 0, y: F, z: -465 } }; if (this.clerk === 1) return { head: 'The masks of the counting house', sub: 'Gold: guard. Red: get out of the way' };
    if (!W.drained) return this.handle ? { head: 'The wheel in the drowned room', sub: 'You have its handle', at: SLUICE.stand } : this.clerk === 2 ? { head: 'Bhairav has something for you', sub: 'At his desk', at: { x: DESK.x + 1.4, y: F, z: DESK.z } } : { head: 'There is no stair', sub: 'Somebody is counting, to the west', at: { x: -16, y: F, z: -465.7 } };
    if (!W.up) return { head: 'The water is leaving', sub: 'Listen to the hall' }; if (this.watch === 0) return { head: 'The stair is up', sub: 'Back in the hall of names', at: { x: 0, y: F, z: -467 } }; if (this.watch === 1) return { head: 'The one on the landing' }; return { head: 'Her room', sub: this.her === 1 ? 'Sing it with her' : 'One more stair', at: p.y > HERS - 1 ? HERSPOT.window : { x: 10.7, y: UP, z: -476.6 } };
  }
  save() { return { pieces: [...this.pieces], clerk: this.clerk === 1 ? 0 : this.clerk, handle: this.handle, read: this.read, watch: this.watch === 1 ? 0 : this.watch, her: Math.floor(this.her), said: [...this.said], works: this.w.save() }; }
  load(q) { this.reset(); this.w.load(q?.works); if (!q) return; Object.assign(this, { pieces: new Set((q.pieces ?? []).filter((k) => KEEPERS[k])), clerk: q.clerk ?? 0, handle: !!q.handle, read: !!q.read, watch: q.watch ?? 0, her: q.her ?? 0, said: new Set(q.said ?? []) }); }
  static good(q) { return Array.isArray(q.pieces) && Array.isArray(q.said) && [0, 2].includes(q.clerk) && [0, 2].includes(q.watch) && [0, 1, 2].includes(q.her) && !!q.works; }
}
export { LANDING };
