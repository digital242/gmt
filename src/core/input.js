// Keyboard and mouse, gamepad and touch, folded into one small state object.
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const PRESS = { Space: 'jump', KeyQ: 'pace', KeyT: 'age', KeyV: 'swap', KeyO: 'outfit', KeyB: 'save', KeyM: 'map', KeyY: 'gift', KeyN: 'summon', KeyG: 'city', KeyU: 'under', KeyE: 'use', KeyF: 'heavy', KeyK: 'heavy', KeyJ: 'light', KeyR: 'lock', Tab: 'lock', KeyC: 'duck', Escape: 'pause', KeyP: 'phone', KeyX: 'throw', KeyZ: 'gun', Digit1: 'hands', Digit2: 'gun', F1: 'help', KeyH: 'help', F3: 'debug', Backquote: 'debug' };

export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.pressed = new Set(); this.look = { x: 0, y: 0 }; this.zoom = 0; this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.enabled = true;
    this.stick = { x: 0, y: 0 }; this.touchJump = this.touchRun = this.touchDuck = this.touchGuard = this.mouseGuard = false; this.dragging = false; this.padWas = {}; this.first = null; this.any = () => { const f = this.first; this.first = null; f?.(); };
    addEventListener('keydown', (e) => { if (e.target.closest?.('input, select, textarea, summary, #menu button, #phone button')) { if (e.code !== 'Escape' && !(e.code === 'KeyP' && e.target.closest('#phone'))) return; } if (!this.enabled && !['pause', 'help', 'map', 'phone'].includes(PRESS[e.code])) return; /* paused: the menu has the keyboard */ if (PRESS[e.code] || MOVE[e.code]) e.preventDefault(); if (e.repeat) return; this.device = 'keys'; this.keys.add(e.code); if (PRESS[e.code]) this.pressed.add(PRESS[e.code]); this.any(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.dragging = this.mouseGuard = this.mouseFire = false; });
    // Mouse: captured when the browser allows it, otherwise hold a button and drag.
    // Once it is captured the left button strikes and the right one guards; where capture is refused, a quick click strikes.
    el.addEventListener('mousedown', (e) => { this.any(); if (!this.enabled) return; if (e.button === 2) { this.mouseGuard = true; return; } if (document.pointerLockElement === el) { if (e.button === 0) { this.pressed.add('light'); this.mouseFire = true; } else if (e.button === 1) { e.preventDefault(); this.pressed.add('lock'); } return; } this.click = { t: performance.now(), d: 0 }; this.dragging = true; if (!document.pointerLockElement) { try { el.requestPointerLock()?.catch?.(() => { this.free = true; }); } catch { this.free = true; } } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseFire = false; if (e.button === 2) { this.mouseGuard = false; return; } if (this.dragging && this.free && e.button === 0 && performance.now() - this.click.t < 260 && this.click.d < 8) this.pressed.add('light'); this.dragging = false; }); document.addEventListener('pointerlockerror', () => { this.free = true; });
    addEventListener('mousemove', (e) => { if (this.enabled && (document.pointerLockElement === el || this.dragging)) { this.look.x += e.movementX; this.look.y += e.movementY; if (this.click) this.click.d += Math.abs(e.movementX) + Math.abs(e.movementY); } });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === el; if (this.locked && !on && this.enabled) this.pressed.add('pause'); this.locked = on; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom += Math.sign(e.deltaY); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.#touch();
  }
  #touch() {
    const own = { stick: null, look: null }; let origin, last; const nub = document.querySelector('#stick'), dot = document.querySelector('#stick i');
    this.el.addEventListener('touchstart', (e) => { e.preventDefault(); this.device = 'touch'; this.any(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * 0.45 && own.stick === null) { own.stick = t.identifier; origin = [t.clientX, t.clientY]; nub.style.cssText = `left:${t.clientX}px;top:${t.clientY}px;opacity:1`; } else if (own.look === null) { own.look = t.identifier; last = [t.clientX, t.clientY]; } } }, { passive: false });
    this.el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === own.stick) { let x = (t.clientX - origin[0]) / 56, y = (t.clientY - origin[1]) / 56; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick = { x, y: -y }; dot.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (t.identifier === own.look) { this.look.x += (t.clientX - last[0]) * 2.1; this.look.y += (t.clientY - last[1]) * 2.1; last = [t.clientX, t.clientY]; } } }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === own.stick) { own.stick = null; this.stick = { x: 0, y: 0 }; nub.style.opacity = 0; dot.style.transform = ''; } if (t.identifier === own.look) own.look = null; } }; this.el.addEventListener('touchend', end); this.el.addEventListener('touchcancel', end);
    const hold = (id, on, off) => { const b = document.querySelector(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.any(); on(); b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { off(); b.classList.remove('on'); }); };
    hold('#tJump', () => { this.touchJump = true; this.pressed.add('jump'); }, () => { this.touchJump = false; }); hold('#tRun', () => { this.touchRun = true; }, () => { this.touchRun = false; }); hold('#tDuck', () => { this.touchDuck = true; this.pressed.add('duck'); }, () => { this.touchDuck = false; }); hold('#tHit', () => { this.pressed.add('light'); this.touchFire = true; }, () => { this.touchFire = false; }); hold('#tGun', () => this.pressed.add('gun'), () => {}); hold('#tThrow', () => this.pressed.add('throw'), () => {}); hold('#tHeavy', () => this.pressed.add('heavy'), () => {}); hold('#tGuard', () => { this.touchGuard = true; }, () => { this.touchGuard = false; }); hold('#tUse', () => this.pressed.add('use'), () => {}); hold('#tPause', () => this.pressed.add('pause'), () => {});
  }
  release() { document.exitPointerLock?.(); }

  /** Called once a frame. */
  read(dt) {
    let x = this.stick.x, y = this.stick.y; for (const k of this.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
    let sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchRun, jump = this.keys.has('Space') || this.touchJump, duck = this.keys.has('KeyC') || this.touchDuck, guard = this.mouseGuard || this.touchGuard || this.keys.has('KeyL'), gas = 0, padFire = false;
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === 'standard');
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), [ax, ay, bx, by] = pad.axes.map(dz), b = (i) => !!pad.buttons[i]?.pressed; if (ax || ay || bx || by || pad.buttons.some((q) => q.pressed)) { this.device = 'pad'; if (pad.buttons.some((q) => q.pressed)) this.any(); }
      x += ax; y -= ay; this.look.x += bx * Math.abs(bx) * 1500 * dt; this.look.y += by * Math.abs(by) * 1000 * dt; sprint ||= b(7) || b(10); jump ||= b(0); duck ||= b(1); guard ||= b(4); padFire = b(2); gas = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      for (const [i, n] of [[0, 'jump'], [9, 'pause'], [3, 'heavy'], [12, 'swap'], [5, 'lock'], [8, 'map'], [13, 'map'], [11, 'pace'], [1, 'duck'], [2, 'use'], [2, 'light'], [15, 'gun'], [14, 'hands']]) { if (b(i) && !this.padWas[n]) this.pressed.add(n); this.padWas[n] = b(i); }
    }
    const ax = Math.max(-1, Math.min(1, x)), ay = Math.max(-1, Math.min(1, y)), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const out = { x, y, ax, ay, gas, sprint, jump, duck, guard, fire: !!(this.mouseFire || this.touchFire || padFire || this.keys.has('KeyJ')), look: { ...this.look }, zoom: this.zoom, pressed: new Set(this.pressed) }; this.look.x = this.look.y = this.zoom = 0; this.pressed.clear(); return out;
  }
}
