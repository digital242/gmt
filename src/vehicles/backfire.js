// Fire from the exhaust: blip the throttle two or three times and whatever was left in the pipes goes off, with a crackle.
import * as THREE from 'three';

/** Two or three quick stabs at the throttle. Pure logic. Returns how hard it bangs, or 0. */
export class Blips {
  constructor() { this.down = false; this.at = []; this.t = 0; }
  update(dt, gas) { this.t += dt; const on = gas > (this.down ? 0.3 : 0.6), hit = on && !this.down; this.down = on; if (!hit) return 0; this.at = this.at.filter((q) => this.t - q < 1.9); this.at.push(this.t); return this.at.length < 2 ? 0 : Math.min(1, 0.4 + this.at.length * 0.15); }
}
/** Which machines do it: every sports car, every super bike, and whatever else on two wheels is quick. */
export const fiery = (v) => !!v.tuned?.bang || !!v.spec.sport || v.kind === 'super' || (!!v.spec.made && !v.spec.quad && v.spec.accel >= 9.4);
const P = new THREE.Vector3();
/** Where the pipes of a machine end, in the space of its body: found once in the shape itself. */
export function pipes(model) {
  if (model.pipes) return model.pipes; if (!model.ready) return null; const car = !!model.wheels, L = []; model.body.updateMatrixWorld(true); const inv = model.body.matrixWorld.clone().invert(); let low = Infinity;
  for (const o of model.body.children) if (o.isMesh && /chrome/.test(o.material.name) && o.geometry.index) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) { P.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (P.y < (car ? 0.62 : 0.9) && P.y > 0.12 && P.z < -0.2) { L.push([P.x, P.y, P.z]); low = Math.min(low, P.z); } } break; }
  const out = []; for (const q of L.filter((p) => p[2] < low + 0.05).sort((a, b) => a[0] - b[0])) { const g = out.at(-1); if (g && q[0] - g.x1 < 0.06) { g.x1 = q[0]; g.n++; g.y += q[1]; g.z = Math.min(g.z, q[2]); } else out.push({ x0: q[0], x1: q[0], y: q[1], z: q[2], n: 1 }); }
  const T = out.filter((g) => g.x1 - g.x0 < 0.3).map((g) => [(g.x0 + g.x1) / 2, g.y / g.n, g.z]).slice(0, 4); return (model.pipes = T.length ? T : car ? [[0.42, 0.3, -2.25], [-0.42, 0.3, -2.25]] : [[-0.16, 0.42, -0.85]]);
}
/** By day it burns the way fire does; in the dark it burns blue, purple and cyan. */
const DAY = [['rgba(255,90,10,0)', 'rgba(255,96,16,.75)', 'rgba(255,60,0,0)'], ['rgba(255,190,60,0)', 'rgba(255,200,90,.95)', 'rgba(255,120,20,0)'], ['rgba(120,170,255,.2)', 'rgba(235,245,255,1)', 'rgba(255,230,170,0)']], cold = (a, b) => [[`rgba(${a},0)`, `rgba(${a},.85)`, `rgba(${a},0)`], [`rgba(${b},0)`, `rgba(${b},.9)`, `rgba(${a},0)`], ['rgba(200,220,255,.2)', 'rgba(240,248,255,1)', `rgba(${b},0)`]];
export const DARK = { blue: ['30,70,255', '90,150,255'], purple: ['150,30,255', '205,110,255'], cyan: ['0,190,255', '110,245,255'] };
function flame(S) { const c = document.createElement('canvas'); c.width = 128; c.height = 48; const x = c.getContext('2d'); for (const [w, h, s] of [[126, 22, S[0]], [92, 14, S[1]], [52, 8, S[2]]]) { const g = x.createLinearGradient(0, 0, w, 0); s.forEach((q, i) => g.addColorStop([0, 0.22, 1][i], q)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 24 - h * 0.45); x.quadraticCurveTo(w * 0.3, 24 - h, w, 24); x.quadraticCurveTo(w * 0.3, 24 + h, 0, 24 + h * 0.45); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const MOST = 10;
export class Backfire {
  constructor(scene) { this.scene = scene; this.list = []; this.pool = null; }
  #make() { this.fires = [DAY, ...Object.values(DARK).map((q) => cold(...q))].map((S) => new THREE.MeshBasicMaterial({ map: flame(S), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); const g = new THREE.PlaneGeometry(1, 0.38).translate(0.5, 0, 0); this.pool = Array.from({ length: MOST }, () => { const o = new THREE.Group(); for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(g, this.fires[0]); p.rotation.set((i * Math.PI) / 3, 0, 0); p.renderOrder = 6; o.add(p); } const s = new THREE.Group(); s.add(o); o.rotation.order = 'YXZ'; o.rotation.y = Math.PI / 2; s.visible = false; return s; }); }
  /** force: 0..1. Returns the moments, in seconds, at which it bangs. */
  fire(model, force, night = 0) { const T = pipes(model); if (!T) return []; if (!this.pool) this.#make(); const n = 3 + Math.round(force * 6), at = []; let t = 0.05; for (let i = 0; i < n; i++) { const hue = night > 0.3 ? 1 + ((this.turn = (this.turn ?? 0) + 1) % 3) : 0; at.push(t); this.list.push({ model, hue, p: T[i % T.length], t: -t, life: 0.07 + Math.random() * 0.09, size: (0.4 + Math.random() * 0.55) * (0.6 + force * 0.7) }); if (T.length > 1 && force > 0.6) this.list.push({ model, hue: hue && 1 + (hue % 3), p: T[(i + 1) % T.length], t: -t, life: 0.08, size: 0.35 + force * 0.4 }); t += 0.05 + Math.random() * 0.11; } return at; }
  update(dt) { if (!this.pool) return; for (const o of this.pool) o.visible = false; let i = 0; this.list = this.list.filter((q) => (q.t += dt) < q.life); for (const q of this.list) { if (q.t < 0 || i >= MOST) continue; const o = this.pool[i++], u = q.t / q.life, k = q.size * (0.55 + 0.6 * Math.sin(Math.min(1, u * 1.2) * Math.PI)); if (o.parent !== q.model.body) q.model.body.add(o); o.position.set(...q.p); o.scale.setScalar(k); o.children[0].rotation.x = Math.random() * 6; for (const p of o.children[0].children) p.material = this.fires[q.hue]; o.visible = true; } }
}
