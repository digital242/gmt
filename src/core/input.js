// Keyboard and mouse, gamepad and touch, folded into one small state object.
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const PRESS = { Space: 'jump', KeyQ: 'pace', KeyT: 'age', KeyV: 'swap', KeyE: 'use', KeyF: 'use', KeyC: 'duck', Escape: 'pause', KeyP: 'pause', F1: 'help', KeyH: 'help', F3: 'debug', Backquote: 'debug' };

export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.pressed = new Set(); this.look = { x: 0, y: 0 }; this.zoom = 0; this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.enabled = true;
    this.stick = { x: 0, y: 0 }; this.touchJump = this.touchRun = this.touchDuck = false; this.dragging = false; this.padWas = {}; this.first = null; this.any = () => { const f = this.first; this.first = null; f?.(); };
    addEventListener('keydown', (e) => { if (e.target.closest?.('input, select')) { if (e.code !== 'Escape') return; } if (PRESS[e.code] || MOVE[e.code]) e.preventDefault(); if (e.repeat) return; this.device = 'keys'; this.keys.add(e.code); if (PRESS[e.code]) this.pressed.add(PRESS[e.code]); this.any(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.dragging = false; });
    // Mouse: captured when the browser allows it, otherwise hold a button and drag.
    el.addEventListener('mousedown', () => { this.any(); if (!this.enabled) return; this.dragging = true; if (!document.pointerLockElement) { try { el.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } } });
    addEventListener('mouseup', () => { this.dragging = false; });
    addEventListener('mousemove', (e) => { if (this.enabled && (document.pointerLockElement === el || this.dragging)) { this.look.x += e.movementX; this.look.y += e.movementY; } });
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
    hold('#tJump', () => { this.touchJump = true; this.pressed.add('jump'); }, () => { this.touchJump = false; }); hold('#tRun', () => { this.touchRun = true; }, () => { this.touchRun = false; }); hold('#tDuck', () => { this.touchDuck = true; this.pressed.add('duck'); }, () => { this.touchDuck = false; }); hold('#tUse', () => this.pressed.add('use'), () => {}); hold('#tPause', () => this.pressed.add('pause'), () => {});
  }
  release() { document.exitPointerLock?.(); }

  /** Called once a frame. */
  read(dt) {
    let x = this.stick.x, y = this.stick.y; for (const k of this.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
    let sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchRun, jump = this.keys.has('Space') || this.touchJump, duck = this.keys.has('KeyC') || this.touchDuck, gas = 0;
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === 'standard');
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), [ax, ay, bx, by] = pad.axes.map(dz), b = (i) => !!pad.buttons[i]?.pressed; if (ax || ay || bx || by || pad.buttons.some((q) => q.pressed)) { this.device = 'pad'; if (pad.buttons.some((q) => q.pressed)) this.any(); }
      x += ax; y -= ay; this.look.x += bx * Math.abs(bx) * 1500 * dt; this.look.y += by * Math.abs(by) * 1000 * dt; sprint ||= b(7) || b(10); jump ||= b(0); duck ||= b(1); gas = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      for (const [i, n] of [[0, 'jump'], [9, 'pause'], [3, 'swap'], [8, 'help'], [11, 'pace'], [1, 'duck'], [2, 'use']]) { if (b(i) && !this.padWas[i]) this.pressed.add(n); this.padWas[i] = b(i); }
    }
    const ax = Math.max(-1, Math.min(1, x)), ay = Math.max(-1, Math.min(1, y)), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const out = { x, y, ax, ay, gas, sprint, jump, duck, look: { ...this.look }, zoom: this.zoom, pressed: new Set(this.pressed) }; this.look.x = this.look.y = this.zoom = 0; this.pressed.clear(); return out;
  }
}
