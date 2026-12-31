// Keyboard and mouse, gamepad and touch, folded into one small state object.
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
/**
 * An analogue stick, shaped: a radial dead zone (so a resting thumb or a drifting pad does not
 * creep, and diagonals are not squared off), then a gentle curve so the first half of the travel
 * is for walking and the rest is for running. Direction is preserved; length stays within 0..1.
 */
export function shapeStick(x, y, dead = 0.14) {
  const l = Math.hypot(x, y); if (!(l > dead)) return { x: 0, y: 0 };
  const m = Math.min(1, (l - dead) / (1 - dead)), curved = m * (0.55 + 0.45 * m);
  return { x: (x / l) * curved, y: (y / l) * curved };
}
const PRESS = { Space: 'jump', KeyQ: 'pace', KeyT: 'age', KeyV: 'swap', KeyO: 'outfit', KeyB: 'save', KeyM: 'map', KeyY: 'gift', KeyN: 'summon', KeyG: 'city', KeyU: 'under', KeyE: 'use', KeyF: 'heavy', KeyK: 'heavy', KeyJ: 'light', KeyR: 'lock', Tab: 'lock', KeyC: 'duck', Escape: 'pause', KeyP: 'phone', KeyX: 'throw', KeyZ: 'gun', Digit1: 'hands', Digit2: 'gun', F1: 'help', KeyH: 'help', F3: 'debug', Backquote: 'debug' };

export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.pressed = new Set(); this.look = { x: 0, y: 0 }; this.zoom = 0; this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.enabled = true;
    this.stick = { x: 0, y: 0 }; this.touchJump = this.touchFar = this.touchDuck = this.touchGuard = this.mouseGuard = false; this.dragging = false; this.padWas = {}; this.first = null; this.any = () => { const f = this.first; this.first = null; f?.(); };
    addEventListener('keydown', (e) => { if (e.target.closest?.('input, select, textarea, summary, #menu button, #phone button')) { if (e.code !== 'Escape' && !(e.code === 'KeyP' && e.target.closest('#phone'))) return; } if (!this.enabled && !['pause', 'help', 'map', 'phone'].includes(PRESS[e.code])) return; /* paused: the menu has the keyboard */ if (PRESS[e.code] || MOVE[e.code]) e.preventDefault(); if (e.repeat) return; this.device = 'keys'; this.keys.add(e.code); if (PRESS[e.code]) this.pressed.add(PRESS[e.code]); this.any(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    // Losing the window or hiding the page must let go of everything: a touch button or stick
    // left held would otherwise keep him sprinting, jumping or guarding when he comes back.
    const letGo = () => { this.keys.clear(); this.pressed.clear(); this.stick = { x: 0, y: 0 }; this.look.x = this.look.y = this.zoom = 0; this.dragging = this.mouseGuard = this.mouseFire = this.touchJump = this.touchFar = this.touchDuck = this.touchGuard = this.touchFire = this.second = false; if (this.pads) for (const k of Object.keys(this.pads)) this.pads[k] = 0; this.padWas = {}; document.querySelectorAll('#touch .on, #drive .on').forEach((b) => b.classList.remove('on')); const nub = document.querySelector('#stick'); if (nub) { nub.classList.remove('far'); nub.style.cssText = ''; } };
    addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
    // Mouse: captured when the browser allows it, otherwise hold a button and drag.
    // Once it is captured the left button strikes and the right one guards; where capture is refused, a quick click strikes.
    el.addEventListener('mousedown', (e) => { this.any(); if (!this.enabled) return; if (e.button === 2) { this.mouseGuard = true; return; } if (document.pointerLockElement === el) { if (e.button === 0) { this.pressed.add('light'); this.mouseFire = true; } else if (e.button === 1) { e.preventDefault(); this.pressed.add('lock'); } return; } this.click = { t: performance.now(), d: 0 }; this.dragging = true; if (!document.pointerLockElement) { try { el.requestPointerLock()?.catch?.(() => { this.free = true; }); } catch { this.free = true; } } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseFire = false; if (e.button === 2) { this.mouseGuard = false; return; } if (this.dragging && this.free && e.button === 0 && performance.now() - this.click.t < 260 && this.click.d < 8) this.pressed.add('light'); this.dragging = false; }); document.addEventListener('pointerlockerror', () => { this.free = true; });
    addEventListener('mousemove', (e) => { if (this.enabled && (document.pointerLockElement === el || this.dragging)) { this.look.x += e.movementX; this.look.y += e.movementY; if (this.click) this.click.d += Math.abs(e.movementX) + Math.abs(e.movementY); } });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === el; if (this.locked && !on && this.enabled) this.pressed.add('pause'); this.locked = on; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom += Math.sign(e.deltaY); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.#touch(); this.#pads();
  }
  #touch() {
    const own = { stick: null, look: null, more: null }; let origin, last, more; this.lefty = () => document.body.classList.contains('lefty'); const nub = document.querySelector('#stick'), dot = document.querySelector('#stick i');
    this.el.addEventListener('touchstart', (e) => { e.preventDefault(); this.device = 'touch'; this.any(); for (const t of e.changedTouches) { if ((this.lefty() ? t.clientX > innerWidth * 0.55 : t.clientX < innerWidth * 0.45) && own.stick === null && !document.body.classList.contains('riding')) { own.stick = t.identifier; origin = [t.clientX, t.clientY]; nub.style.cssText = `left:${t.clientX}px;top:${t.clientY}px;opacity:1`; } else if (own.look === null) { own.look = t.identifier; last = [t.clientX, t.clientY]; } else if (own.more === null) { own.more = t.identifier; more = [t.clientX, t.clientY]; } } }, { passive: false });
    this.el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === own.stick) { let x = (t.clientX - origin[0]) / 56, y = (t.clientY - origin[1]) / 56; const l = Math.hypot(x, y); this.touchFar = l > 1.38; nub.classList.toggle('far', this.touchFar); if (l > 1) { x /= l; y /= l; } this.stick = { x, y: -y }; dot.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (t.identifier === own.more || (t.identifier === own.look && own.more !== null)) { const a = t.identifier === own.more, o = a ? last : more, was = Math.hypot(last[0] - more[0], last[1] - more[1]), now = Math.hypot(t.clientX - o[0], t.clientY - o[1]); this.zoom -= (now - was) / 34; if (a) more = [t.clientX, t.clientY]; else last = [t.clientX, t.clientY]; } else if (t.identifier === own.look) { this.look.x += (t.clientX - last[0]) * 2.1; this.look.y += (t.clientY - last[1]) * 2.1; last = [t.clientX, t.clientY]; } } }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === own.stick) { own.stick = null; this.touchFar = false; this.stick = { x: 0, y: 0 }; nub.classList.remove('far'); nub.style.cssText = ''; dot.style.transform = ''; } if (t.identifier === own.more) own.more = null; if (t.identifier === own.look) { own.look = own.more; if (own.more !== null) last = more; own.more = null; } } }; this.el.addEventListener('touchend', end); this.el.addEventListener('touchcancel', end);
    const hold = (id, on, off) => { const b = document.querySelector(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.any(); on(); b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { off(); b.classList.remove('on'); }); };
    hold('#tJump', () => { this.touchJump = true; this.pressed.add('jump'); }, () => { this.touchJump = false; }); hold('#tLock', () => this.pressed.add('lock'), () => {}); hold('#tDuck', () => { this.touchDuck = true; this.pressed.add('duck'); }, () => { this.touchDuck = false; }); hold('#tHit', () => { this.pressed.add('light'); this.touchFire = true; }, () => { this.touchFire = false; }); hold('#tGun', () => { this.pressed.add('gun'); this.gunHeld = false; }, () => {}); hold('#tThrow', () => this.pressed.add('throw'), () => {}); hold('#tNo', () => this.pressed.add('throw'), () => {}); hold('#tHeavy', () => { this.pressed.add('heavy'); this.second = true; }, () => { this.second = false; }); hold('#tGuard', () => { this.touchGuard = true; }, () => { this.touchGuard = false; }); hold('#tUse', () => this.pressed.add('use'), () => {}); hold('#tPause', () => this.pressed.add('pause'), () => {});
  }
  /** Pads for driving: two to steer with, two for the feet, and buttons beside them. */
  #pads() { this.pads = {}; for (const [id, k] of [['dLeft', 'l'], ['dRight', 'r'], ['dGas', 'go'], ['dBack', 'back'], ['dBoost', 'push'], ['dHand', 'hand'], ['dStop', 'stop']]) { const b = document.querySelector(`#${id}`), off = () => { this.pads[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.device = 'touch'; this.any(); this.pads[k] = 1; b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', (e) => e.preventDefault()); } document.querySelector('#dCam').addEventListener('pointerdown', (e) => { e.preventDefault(); this.pressed.add('view'); }); }
  release() { document.exitPointerLock?.(); }

  /** Called once a frame. */
  read(dt) {
    const shaped = shapeStick(this.stick.x, this.stick.y); let x = shaped.x, y = shaped.y; for (const k of this.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
    const D = this.pads; if (D.l || D.r) x = (D.r ?? 0) - (D.l ?? 0); if (this.flying) { if (D.go || D.back) y = D.back ? -1 : 1; } else if (D.go || D.push || D.back || D.stop) y = D.back || D.stop ? -1 : 1; let sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchFar || !!D.push, jump = this.keys.has('Space') || this.touchJump || !!D.hand, duck = this.keys.has('KeyC') || this.touchDuck, guard = this.mouseGuard || this.touchGuard || this.keys.has('KeyL'), gas = 0, padFire = false;
    let pad = null; for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && p.mapping === 'standard') { pad = p; break; }
    if (!pad && Object.keys(this.padWas).length) this.padWas = {}; /* unplugged mid-press: the next press must still count */
    if (pad) {
      const move = shapeStick(pad.axes[0] ?? 0, pad.axes[1] ?? 0, 0.16), look = shapeStick(pad.axes[2] ?? 0, pad.axes[3] ?? 0, 0.16), ax = move.x, ay = move.y, bx = look.x, by = look.y, b = (i) => !!pad.buttons[i]?.pressed, anyButton = pad.buttons.some((q) => q.pressed); if (ax || ay || bx || by || anyButton) { this.device = 'pad'; if (anyButton) this.any(); }
      x += ax; y -= ay; this.aim = { x: bx, y: by }; this.padGun = b(15); this.look.x += bx * Math.abs(bx) * 1500 * dt; this.look.y += by * Math.abs(by) * 1000 * dt; sprint ||= b(7) || b(10); jump ||= b(0); duck ||= b(1); guard ||= b(4); padFire = b(2); gas = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      for (const [i, n] of [[0, 'jump'], [9, 'pause'], [3, 'heavy'], [12, 'swap'], [5, 'lock'], [8, 'map'], [13, 'map'], [11, 'pace'], [1, 'duck'], [2, 'use'], [2, 'light'], [15, 'gun'], [14, 'hands']]) { if (b(i) && !this.padWas[n]) this.pressed.add(n); this.padWas[n] = b(i); }
    }
    const ax = Math.max(-1, Math.min(1, x)), ay = Math.max(-1, Math.min(1, y)), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const out = { second: !!this.second, stop: !!this.pads.stop && !this.flying, down: duck || !!this.pads.stop, x, y, ax, ay, gas, sprint, jump, duck, guard, fire: !!(this.mouseFire || this.touchFire || padFire || this.keys.has('KeyJ')), look: { ...this.look }, zoom: this.zoom, pressed: new Set(this.pressed) }; this.look.x = this.look.y = this.zoom = 0; this.pressed.clear(); return out;
  }
}
