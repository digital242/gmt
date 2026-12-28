import './style.css';
const $ = (s) => document.querySelector(s), key = (...k) => k.map((x) => `<kbd>${x}</kbd>`).join(' ');
export const CONTROLS = [
  [key('W', 'A', 'S', 'D'), 'Move (or arrow keys)'], ['Mouse', 'Look (wheel to zoom)'], [key('Shift'), 'Sprint'], [key('Space'), 'Jump, or climb when facing a wall. In a fight: dodge'],
  ['Left click', `Strike, three in a row (or ${key('J')}). With a gun: fire, and hold it down for the ones that go on`], [key('F'), 'Heavy blow: slow, but goes through a guard'], ['Right click', `Guard. Raise it just before a blow lands to parry (or ${key('L')}). With a gun: aim`], [key('R'), 'Lock on to the nearest enemy. With a gun: load it'], [key('Z'), `Take out the next weapon. ${key('1')} puts it away`],
  [key('C'), 'Crouch. Hanging: let go. Swimming: hold to dive'], [key('E'), 'Use what is in front of you, or talk, sit, dance, order: car, motorbike, somebody else’s bike while they are on it, engine, ledger, dropped weapon, gym machine, desk, bed, door. Crouched behind an enemy: take them down'], ['Driving', `${key('W', 'S')} go, brake and reverse, ${key('A', 'D')} steer, ${key('Space')} handbrake, ${key('Shift')} flat out. On a bike, ${key('C')} changes the camera: helmet, tank, low, behind`], ['Your garage', 'Bring any vehicle of yours into the family garage and press E: paint, wheels, light, engine, exhaust, brakes, tyres, height and number plate'], ['Your businesses', 'Stand at the door and press E to buy, to take the money, or X to improve it. The phone keeps the accounts'], ['Stars', 'The police want you. Each star takes a minute to go out. Caught means a cell: 30 seconds, or bail of Rs 50'], ['Climbing', `Keep ${key('W')} held to climb on, ${key('A', 'D')} to shuffle, ${key('S')} to let go`],
  [key('Q'), 'Walk or run'], [key('V'), 'Switch between Viraj and Kartik, once you have found him'], [key('O'), 'Change clothes: everything in his cupboard, one after the other'], [key('B'), 'Save, wherever you are. The menu keeps three more places'], ['At an engine', `${key('A', 'D')} listen along it, ${key('E')} choose the part that knocks, hold ${key('Space')} to tighten and let go in the green, ${key('C')} to leave it`], ['What they drop', 'Walk over money, keys and small things. Press E for a weapon. Keys work through the phone'], [key('X'), 'Throw a star, once he owns some'], [key('P'), 'The phone: change clothes, call a cab, have one of your vehicles brought, call for backup, and choose how fast the story goes: ten free minutes after every mission, straight on, or not at all'], [key('M'), 'The map: the whole country, the story and every side mission. Click one to follow it, or click any place to mark it and follow the blue line there'], ['In a boat', `${key('W', 'S')} go and slow, ${key('A', 'D')} steer, ${key('Space')} cut the engine`], [key('G'), 'Go straight to the road outside Kharghar (preview)'], [key('Y'), 'Rs 1,000 out of nowhere (preview)'], [key('F3'), 'Show world streaming'], [key('Esc'), 'Pause and settings'],
  ['Gamepad', 'Sticks move and look, A jump, climb or dodge, B crouch, X strike or use, Y heavy, LB guard, RB lock on, RT sprint or accelerate, LT brake, D-pad up switch, D-pad down or Back the map, Start pause'], ['Touch', 'Left side moves, right side looks. Hit, Heavy and Guard appear when there is trouble'],
];
export class UI {
  constructor() { $('#keys').innerHTML = CONTROLS.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join(''); this.timers = {}; this.sung = []; }
  #show(id, on) { $(id).classList.toggle('on', on); }
  /** Gone, and out of the way of whatever stands above it. */
  #fade(id, k, ms) { this.#show(id, false); this.timers[k] = setTimeout(() => { for (const e of $(id).children.length ? $(id).children : [$(id)]) e.textContent = ''; }, ms); }
  title(on) { $('#title').classList.toggle('gone', !on); }
  caption(text, sec = 4) { clearTimeout(this.timers.c); $('#caption').textContent = text; this.#show('#caption', true); this.timers.c = setTimeout(() => this.#fade('#caption', 'c', 700), sec * 1000); }
  /** Who is where in the race: [{ name, me, gap }], first to last, or null. */
  race(L) { const e = $('#race'), t = L ? JSON.stringify(L) : ''; if (t === this.board) return; this.board = t; e.classList.toggle('on', !!L); if (L) e.replaceChildren(...L.map((q) => { const li = document.createElement('li'), n = document.createElement('b'), g = document.createElement('span'); li.className = q.me ? 'me' : ''; n.textContent = `${q.n}  ${q.name}`; g.textContent = q.gap; li.append(n, g); return li; })); }
  /** A new chapter: its name, on a yellow plate, for a few seconds. */
  chapter(name, line = '') { const e = $('#chapter'); clearTimeout(this.timers.ch); e.firstElementChild.textContent = name; e.lastElementChild.textContent = line; e.classList.add('on'); this.timers.ch = setTimeout(() => e.classList.remove('on'), 6500); }
  goal(head, sub = '') { $('#goal b').textContent = head; $('#goal span').textContent = sub; this.#show('#goal', !!head); }
  sub(t) { if ($('#goal span').textContent !== t) $('#goal span').textContent = t; }
  hint(rows, sec = 14) { clearTimeout(this.timers.h); $('#hint').innerHTML = rows.map(([k, t]) => `${t} ${key(...k)}`).join('<br>'); this.#show('#hint', rows.length > 0); this.timers.h = setTimeout(() => this.#show('#hint', false), sec * 1000); }
  device(d) { document.body.classList.toggle('touch', d === 'touch'); }
  /** What the use key would do right now, or null. short: the same on a small round button. */
  prompt(t, short = t, alt = null) { const all = t && alt ? `${t}|${alt.text}` : t; if (all === this.said) return; this.said = all; $('#prompt').innerHTML = t ? `${key('E')} ${t}${alt ? ` &nbsp; ${key('X')} ${alt.text}` : ''}` : ''; $('#tNo').hidden = !t || !alt; $('#tNo').textContent = alt?.short ?? ''; this.#show('#prompt', !!t); $('#tUse').hidden = !t; $('#tUse').textContent = short ?? ''; }
  /** Somebody speaks. */
  say(name, text, sec = 3.3) { clearTimeout(this.timers.s); $('#say b').textContent = name; $('#say span').textContent = text; this.#show('#say', true); this.timers.s = setTimeout(() => this.#fade('#say', 's', 260), sec * 1000); }
  /** Who is still standing: [{ name, hp, wind, spent, gear }], hp and wind 0..1, or nothing to put it away. */
  vitals(list) {
    const v = $('#vitals'); v.classList.toggle('on', !!list); if (!list) return; while (v.children.length < list.length) v.insertAdjacentHTML('beforeend', '<div><p><b></b><em></em></p><i class="hp"><span></span></i><i class="wind"><span></span></i></div>');
    [...v.children].forEach((e, i) => { const q = list[i]; e.hidden = !q; if (!q) return; const [name, gear] = e.firstChild.children; if (name.textContent !== q.name) name.textContent = q.name; if (gear.textContent !== q.gear) gear.textContent = q.gear; e.classList.toggle('low', q.hp < 0.3); e.classList.toggle('spent', q.spent); const [hp, wind] = e.querySelectorAll('span'); hp.style.transform = `scaleX(${q.hp.toFixed(3)})`; wind.style.transform = `scaleX(${q.wind.toFixed(3)})`; });
  }
  /** Signs over heads: [{ x, y (pixels), kind: 'see' | 'found' | 'guard' | 'dodge', hp, wind, spent, gear }]. */
  marks(list) {
    const m = $('#marks'); while (m.children.length < list.length) m.insertAdjacentHTML('beforeend', '<div><em></em><b></b><i class="hp"><span></span></i><i class="wind"><span></span></i></div>');
    [...m.children].forEach((e, i) => { const q = list[i]; e.hidden = !q; if (!q) return; e.className = `${q.kind ?? ''}${q.spent ? ' spent' : ''}`; const [sign, gear, hp, wind] = e.children, bars = q.hp !== undefined; sign.textContent = { see: '?', found: '!' }[q.kind] ?? ''; if (gear.textContent !== (q.gear ?? '')) gear.textContent = q.gear ?? ''; hp.hidden = wind.hidden = !bars; if (bars) { hp.firstChild.style.transform = `scaleX(${q.hp.toFixed(3)})`; wind.firstChild.style.transform = `scaleX(${q.wind.toFixed(3)})`; } e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
  }
  /** A set at the gym: { name, rep, of, beat, word, strength, stamina }, all 0..1 but the words and the count, or null. */
  /** The song: three heights, and notes that come along them. song: the thing itself, or null. */
  song(q) {
    const e = $('#song'); if (!q) { if (this.singing) { this.singing = false; e.classList.remove('on'); $('#ui').classList.remove('singing'); } return; } if (!this.singing) { this.singing = true; e.classList.add('on'); $('#ui').classList.add('singing'); this.sung.length = 0; if (!e.dataset.set) { e.dataset.set = '1'; for (const b of e.querySelectorAll('button')) b.addEventListener('pointerdown', (v) => { v.preventDefault(); v.stopPropagation(); this.sung.push(+b.dataset.h); }); } }
    const put = (o, t) => { if (o.textContent !== t) o.textContent = t; }; put(e.querySelector('p b'), q.name); put(e.querySelector('p em'), q.who === 'her' ? 'She sings' : q.who === 'both' ? 'Together' : 'You'); put(e.querySelector('strong'), q.mine ? q.word || (q.t < -0.4 ? 'Ready' : '') : 'Listen'); e.classList.toggle('mine', q.mine); const lane = e.querySelector('.staff'); while (lane.children.length < q.notes.length + 1) lane.append(document.createElement('i')); [...lane.children].slice(1).forEach((o, i) => { const n = q.notes[i], x = n ? 16 + (n.at - q.t) * 27 : 999, on = n && x > 1 && x < 104; o.hidden = !on; if (!on) return; o.style.left = `${x.toFixed(2)}%`; o.style.width = `${Math.max(3.4, n.d * 0.62 * 27 - 1.6).toFixed(1)}%`; o.style.top = `${[83, 50, 17][n.h]}%`; o.className = n.hit ? 'hit' : n.gone ? 'gone' : ''; });
  }
  drill(q) {
    const e = $('#drill'); e.classList.toggle('on', !!q); $('#ui').classList.toggle('drilling', !!q); if (!q) return; const [head, beat, word, st, wi] = e.children, put = (o, t) => { if (o.textContent !== t) o.textContent = t; }; put(head.children[0], q.name); put(head.children[1], q.rep === undefined ? '' : `${q.rep} of ${q.of}`); beat.style.visibility = q.beat === undefined ? 'hidden' : ''; if (q.beat !== undefined) beat.lastChild.style.left = `${(q.beat * 100).toFixed(1)}%`; put(word, q.word ?? ''); st.querySelector('s').style.transform = `scaleX(${q.strength.toFixed(3)})`; wi.querySelector('s').style.transform = `scaleX(${q.stamina.toFixed(3)})`;
  }
  /** An engine on the bench: { name, part count, at, wrong, fault (once found), knock 0..1, t, bolts, pull, zone, word }, or null. */
  bench(q) {
    const e = $('#bench'); e.classList.toggle('on', !!q); $('#ui').classList.toggle('benching', !!q); if (!q) return; const [head, parts, wave, beat, word] = e.children, put = (o, t) => { if (o.textContent !== t) o.textContent = t; };
    if (this.shown !== q.parts) { this.shown = q.parts; parts.innerHTML = q.parts.map((p) => `<span>${p}</span>`).join(''); wave.innerHTML = '<i></i>'.repeat(31); } put(head.children[0], q.name); put(head.children[1], q.phase === 'listen' ? 'Where does it knock?' : `Bolt ${Math.min(q.need, q.bolts + 1)} of ${q.need}`);
    [...parts.children].forEach((s, i) => { s.className = q.phase !== 'listen' ? (i === q.fault ? 'yes' : 'no') : i === q.at ? 'at' : q.wrong.has(i) ? 'no' : ''; }); wave.hidden = q.phase !== 'listen'; beat.hidden = q.phase === 'listen';
    if (!wave.hidden) [...wave.children].forEach((b, i) => { const d = Math.abs(i - 15), beatT = (q.t * 2.2) % 1, hit = Math.exp(-((beatT - d * 0.02) ** 2) * 90); b.style.transform = `scaleY(${Math.min(1, 0.08 + 0.05 * Math.abs(Math.sin(q.t * 9 + i)) + q.knock * hit * (1 - d / 22)).toFixed(3)})`; });
    else { beat.children[0].style.left = `${q.zone[0] * 100}%`; beat.children[0].style.width = `${(q.zone[1] - q.zone[0]) * 100}%`; beat.children[1].style.transform = `scaleX(${Math.min(1, q.pull).toFixed(3)})`; } put(word, q.word);
  }
  /** The one man who has a bar of his own: { name, hp (0..1), part, note }, or null. */
  boss(q) { const e = $('#boss'); e.classList.toggle('on', !!q); if (!q) return; const [name, bar, note] = e.children; if (name.textContent !== q.name) name.textContent = q.name; bar.firstElementChild.style.transform = `scaleX(${q.hp.toFixed(3)})`; if (note.textContent !== q.note) note.textContent = q.note; e.classList.toggle('reading', !!q.reading); e.classList.toggle('two', !!q.two); }
  /** What he has in his pocket. step: what just came or went. */
  purse(text, step = 0) { const p = $('#purse'); if (p.textContent !== text) p.textContent = text; if (step) { p.className = step > 0 ? 'up' : 'down'; clearTimeout(this.timers.p); this.timers.p = setTimeout(() => { p.className = ''; }, 1600); } }
  /** How many stars, and how many seconds until the next one goes out. */
  wanted(n, left = 0, most = 5) { const e = $('#stars'); e.classList.toggle('on', n > 0); if (!e.children.length) e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>'.repeat(most); if (n !== this.many) { this.many = n; [...e.children].forEach((s, i) => s.classList.toggle('lit', i < n)); } e.classList.toggle('going', n > 0 && left < 10); }
  /** How fast, or null when on foot. */
  speed(v, fast) { const e = $('#speed'), on = v !== null; e.classList.toggle('on', on); if (!on) return; const t = String(Math.round(v)); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; e.classList.toggle('fast', !!fast); }
  /** Where it will hit. open: how wide, in pixels, or null to put it away. on: a friend, a foe, or nobody. */
  cross(open, on = '') { const e = $('#cross'); e.classList.toggle('on', open !== null); if (open === null) return; e.className = `on ${on}`; e.firstChild.style.inset = `${-open.toFixed(0)}px`; }
  /** His eyes close, and open somewhere else. */
  blink(on) { $('#blink').classList.toggle('on', on); }
  fighting(on) { document.body.classList.toggle('fight', on); }
  /** The dashboard. q: { v: km/h, gear, rev: 0..1, steer: -1..1 (left is less), lamps, hot, dent, hand, far: metres driven } */
  dash(q) {
    const e = this.dial ??= (() => { const D = $('#dash'), R = D.querySelector('.revs'), O = D.querySelector('.odo'); R.innerHTML = '<i></i>'.repeat(9); O.innerHTML = '<i>0</i>'.repeat(7); return { D, revs: [...R.children].reverse(), odo: [...O.children], v: D.querySelector('strong'), gear: D.querySelector('.gear'), was: {} }; })(), W = e.was, on = (s, k, v) => { if (W[k] !== v) { W[k] = v; e.D.querySelector(s).classList.toggle('on', v); } }, put = (n, k, t) => { if (W[k] !== t) { W[k] = t; n.textContent = t; } };
    put(e.v, 'v', String(Math.round(q.v))); put(e.gear, 'g', String(q.gear)); const n = Math.round(q.rev * 9); if (W.n !== n) { W.n = n; e.revs.forEach((r, i) => r.classList.toggle('on', i < n)); } const o = String(Math.floor(q.far / 100)).padStart(7, '0').slice(-7); if (W.o !== o) { W.o = o; const f = o.search(/[1-9]/); e.odo.forEach((d, i) => { d.textContent = o[i]; d.classList.toggle('on', f >= 0 && i >= f); }); }
    const tick = Math.floor(performance.now() / 330) % 2 === 0; { const f = q.fuel === undefined ? -1 : Math.round(q.fuel * 20); if (W.fuel !== f) { W.fuel = f; const b = e.D.querySelector('.fuel'); b.hidden = f < 0; b.classList.toggle('low', f >= 0 && f <= 3); b.firstChild.style.transform = `scaleX(${Math.max(0, f) / 20})`; } } on('.turn.l', 'l', q.steer < -0.4 && tick); on('.turn.r', 'r', q.steer > 0.4 && tick); on('.lamp', 'h', q.lamps); on('.fire', 'f', q.hot); on('.warn', 'w', q.dent && tick); on('.lock', 'k', q.hand);
  }
  riding(on) { document.body.classList.toggle('riding', on); }
  jumpLabel(t) { const b = $('#tJump'); if (b.ariaLabel !== t) b.setAttribute('aria-label', t); }
  menu(on) { $('#menu').classList.remove('alone'); $('#menu').hidden = !on; if (on) $('#resume').focus(); }
  debug(text) { const d = $('#debug'); d.hidden = text === null; if (text !== null) d.textContent = text; }
}
