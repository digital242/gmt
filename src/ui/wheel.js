// The ring of ten: everything he carries, in a circle round his head. Hold the key, lean towards one, let go.
import { ICONS } from '../combat/arms-data.js';

const TAU = Math.PI * 2, N = 10, W = 192, H = 96;
export class Wheel {
  constructor(root) { this.c = root; this.g = root.getContext('2d'); this.art = new Image(); this.art.src = `${import.meta.env?.BASE_URL ?? '/'}pictures/arms.webp`; this.on = false; this.x = this.y = 0; this.k = 0; this.pick = 0; root.addEventListener('pointerdown', (e) => { if (!this.on) return; e.preventDefault(); const r = root.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; this.tapped = Math.hypot(x, y) < this.R * 0.42 ? -1 : this.#at(x, y); }); }
  #at(x, y) { return ((Math.round((Math.atan2(x, -y) / TAU) * N) % N) + N) % N; }
  /** slots: what he carries, [{ id, name, note }], at most ten. held: which of them is in his hands. */
  open(slots, held, touch) { this.on = true; this.slots = slots; this.pick = Math.max(0, slots.findIndex((q) => q.id === held)); this.x = this.y = 0; this.tapped = null; this.c.classList.add('on'); this.c.classList.toggle('touch', !!touch); }
  /** Which one it was, or null for none of them. */
  close() { this.on = false; this.c.classList.remove('on'); return this.slots[this.pick]?.id ?? null; }
  /** look: how far the mouse went. aim: a stick, held over. */
  lean(look, aim) { if (aim && Math.hypot(aim.x, aim.y) > 0.5) { this.pick = this.#at(aim.x, aim.y); return; } this.x += look.x; this.y += look.y; const l = Math.hypot(this.x, this.y), m = 90; if (l > m) { this.x *= m / l; this.y *= m / l; } if (l > 26) this.pick = this.#at(this.x, this.y); }
  draw(dt) {
    this.k += ((this.on ? 1 : 0) - this.k) * Math.min(1, dt * 18); if (this.k < 0.02) { if (this.shown) { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); this.shown = false; } return; } this.shown = true; const r = Math.min(2, devicePixelRatio || 1), w = this.c.clientWidth, h = this.c.clientHeight, g = this.g, k = this.k; if (this.c.width !== Math.round(w * r) || this.c.height !== Math.round(h * r)) { this.c.width = Math.round(w * r); this.c.height = Math.round(h * r); }
    const R = (this.R = Math.min(w, h) * 0.38), I = R * 0.6, cx = w / 2, cy = h / 2; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = k; g.translate(cx, cy); g.scale(0.92 + 0.08 * k, 0.92 + 0.08 * k); const ring = (a, b, i, o) => { g.beginPath(); g.arc(0, 0, o, a, b); g.arc(0, 0, i, b, a, true); g.closePath(); };
    for (let i = 0; i < N; i++) { const q = this.slots[i], a = (i / N) * TAU - Math.PI / 2, d = TAU / N / 2 - 0.012, on = i === this.pick, o = on ? R * 1.05 : R; ring(a - d, a + d, I, o); g.fillStyle = on ? (q ? '#f2f3f0' : 'rgba(242,243,240,.35)') : 'rgba(12,14,16,.74)'; g.fill(); if (!q) { g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(Math.cos(a) * (I + R) / 2, Math.sin(a) * (I + R) / 2, 3, 0, TAU); g.fill(); continue; }
      const n = ICONS.indexOf(q.id), m = (I + o) / 2, s = (R - I) * 1.24; if (n >= 0 && this.art.complete && this.art.naturalWidth) { g.save(); g.translate(Math.cos(a) * m, Math.sin(a) * m); if (on) g.filter = 'invert(1)'; g.drawImage(this.art, (n % 8) * W, Math.floor(n / 8) * H, W, H, -s / 2, -s / 4, s, s / 2); g.restore(); } }
    const q = this.slots[this.pick]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 6; if (q) { g.fillStyle = '#fff'; g.font = `700 ${Math.round(R * 0.13)}px Inter`; g.fillText(q.name, 0, -R * 0.05); g.fillStyle = '#c9ced4'; g.font = `700 ${Math.round(R * 0.085)}px Inter`; g.fillText(q.note, 0, R * 0.1); } g.shadowBlur = 0; g.globalAlpha = 1;
  }
}
