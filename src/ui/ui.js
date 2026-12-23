import './style.css';
const $ = (s) => document.querySelector(s), key = (...k) => k.map((x) => `<kbd>${x}</kbd>`).join(' ');
export const CONTROLS = [
  [key('W', 'A', 'S', 'D'), 'Move (or arrow keys)'], ['Mouse', 'Look (wheel to zoom)'], [key('Shift'), 'Sprint. As a baby: stand and toddle'], [key('Space'), 'Jump, hold for higher. As a baby: haul over a kerb'],
  [key('Q'), 'Walk or run'], [key('T'), 'Change age, baby or grown (preview)'], [key('V'), 'Switch Veer and Tara (preview)'], [key('F3'), 'Show world streaming'], [key('Esc'), 'Pause and settings'],
  ['Gamepad', 'Sticks move and look, A jump, RT sprint, Y switch, Start pause'], ['Touch', 'Left side moves, right side looks'],
];
export class UI {
  constructor() { $('#keys').innerHTML = CONTROLS.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join(''); this.timers = {}; }
  #show(id, on) { $(id).classList.toggle('on', on); }
  title(on) { $('#title').classList.toggle('gone', !on); }
  caption(text, sec = 4) { clearTimeout(this.timers.c); $('#caption').textContent = text; this.#show('#caption', true); this.timers.c = setTimeout(() => this.#show('#caption', false), sec * 1000); }
  goal(head, sub = '') { $('#goal b').textContent = head; $('#goal span').textContent = sub; this.#show('#goal', !!head); }
  sub(t) { if ($('#goal span').textContent !== t) $('#goal span').textContent = t; }
  hint(rows, sec = 14) { clearTimeout(this.timers.h); $('#hint').innerHTML = rows.map(([k, t]) => `${t} ${key(...k)}`).join('<br>'); this.#show('#hint', rows.length > 0); this.timers.h = setTimeout(() => this.#show('#hint', false), sec * 1000); }
  device(d) { document.body.classList.toggle('touch', d === 'touch'); }
  jumpLabel(t) { $('#tJump').textContent = t; }
  menu(on) { $('#menu').hidden = !on; if (on) $('#resume').focus(); }
  debug(text) { const d = $('#debug'); d.hidden = text === null; if (text !== null) d.textContent = text; }
}
