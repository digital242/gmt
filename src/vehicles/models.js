// The Maharani (a long black saloon) and the Bijlee (a 350 single), modelled here in code. No outside geometry or images.
// Both face +z with the wheels on y = 0. Left is +x, so the driver sits on the right, as in Dheradhun.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../core/math.js';
import { Batch } from '../world/batch.js';
import { lamplit } from '../world/lamplight.js';
import { asBright, asGlass, asPaint } from './finish.js';

const BLACK = 0x050506, GOLD = 0xd9a441, CHROME = 0xc4c4c0, TAN = 0x9a6338, DARK = 0x14130f, RUBBER = 0x17171a, CREAM = 0xe6dcc4, RED = 0x9c1210, TAU = Math.PI * 2;
/** Smooth curve through [x, y] points. */
const curve = (p) => (x) => { let i = 0; while (i < p.length - 2 && p[i + 1][0] < x) i++; const s = (k) => (k <= 0 || k >= p.length - 1 ? 0 : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0])), [a, y0] = p[i], [b, y1] = p[i + 1], h = b - a, t = clamp((x - a) / h, 0, 1), t2 = t * t, t3 = t2 * t; return y0 * (2 * t3 - 3 * t2 + 1) + s(i) * h * (t3 - 2 * t2 + t) + y1 * (3 * t2 - 2 * t3) + s(i + 1) * h * (t3 - t2); };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

export class Sculpt extends Batch {
  /** Smooth surface through rows of points. */
  grid(m, rows, hex, flip = false, shade = () => 1) {
    const w = rows[0].length, h = rows.length, pos = [], nor = [], col = new THREE.Color(hex), p = this.part(m), base = p.pos.length / 3, P = (j, i) => rows[clamp(j, 0, h - 1)][clamp(i, 0, w - 1)], k = flip ? -1 : 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cross = (J, I) => { const a = P(J, I - 1), b = P(J, I + 1), c = P(J - 1, I), d = P(J + 1, I), u = b.map((v, q) => v - a[q]), v = d.map((e, q) => e - c[q]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
      let n = cross(j, i), l = Math.hypot(...n); for (const [J, I] of [[j, i ? i - 1 : 1], [j ? j - 1 : 1, i]]) if (l < 1e-10) { n = cross(J, I); l = Math.hypot(...n); } l ||= 1; // a point where the surface closes borrows its neighbour's direction
      const s = shade(j / (h - 1), i / (w - 1));
      pos.push(...P(j, i)); nor.push((n[0] / l) * k, (n[1] / l) * k, (n[2] / l) * k); p.col.push(col.r * s, col.g * s, col.b * s); p.uv.push(i / w, j / h);
      if (i < w - 1 && j < h - 1) { const q = base + j * w + i; k > 0 ? p.idx.push(q, q + 1, q + w, q + 1, q + w + 1, q + w) : p.idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
    }
    for (const v of pos) p.pos.push(v); for (const v of nor) p.nor.push(v);
  }
  /** Turned on an axle: profile of [radius, x] going round the outside from one face to the other. */
  turn(m, profile, hex, seg = 28, at = [0, 0, 0], t0 = 0, t1 = TAU) { this.grid(m, range(t0, t1, seg).map((t) => profile.map(([r, x]) => [at[0] + x, at[1] + Math.cos(t) * r, at[2] + Math.sin(t) * r])), hex, true); }
  tube(m, pts, r, hex, seg = 8) { for (let i = 0; i < pts.length - 1; i++) this.rod(m, pts[i], pts[i + 1], r, hex, seg); }
  ring(m, c, R, r, hex, seg = 28) { this.grid(m, range(0, TAU, seg).map((a) => range(0, TAU, 8).map((b) => [c[0] + Math.cos(a) * (R + r * Math.cos(b)), c[1] + Math.sin(a) * (R + r * Math.cos(b)), c[2] + r * Math.sin(b)])), hex); }
  block(m, x0, y0, z0, x1, y1, z1, hex) { this.box(m, x0, y0, z0, x1, y1, z1, hex, { ao: 0.9, skip: '' }); }
  /** Soft rounded pad, for seats. */
  pad(m, c, s, hex, tilt = 0) { const f = (v) => Math.sign(v) * Math.abs(v) ** 0.42; this.grid(m, range(-Math.PI / 2, Math.PI / 2, 10).map((a) => range(0, TAU, 24).map((b) => { const x = f(Math.cos(a)) * f(Math.cos(b)) * s[0], y = f(Math.sin(a)) * s[1], z = f(Math.cos(a)) * f(Math.sin(b)) * s[2]; return [c[0] + x, c[1] + y * Math.cos(tilt) - z * Math.sin(tilt), c[2] + y * Math.sin(tilt) + z * Math.cos(tilt)]; })), hex, true); }
}

let mats;
export function vehicleMaterials() {
  if (mats) return mats; const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  mats = {
    paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 }), chrome: std({ roughness: 0.13, metalness: 0.96 }), dark: std({ roughness: 0.85 }), rubber: std({ roughness: 0.92 }), leather: std({ roughness: 0.55 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x3a4640, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 }), visor: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.86, side: THREE.DoubleSide, clearcoat: 1 }), lamp: std({ roughness: 0.15, metalness: 0.3, emissive: 0xffe2a8, emissiveIntensity: 0.35 }), led: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), red: std({ roughness: 0.2, emissive: 0xff2010, emissiveIntensity: 0.12 }),
  };
  asPaint(mats.paint); asBright(mats.chrome); asGlass(mats.glass);
  for (const [k, m] of Object.entries(mats)) { m.name = `vehicle ${k}`; m.envMapIntensity = { paint: 1, chrome: 1.05, glass: 1.3 }[k] ?? 0.4; lamplit(m); } return mats;
}
export function build(sculpt) { const g = new THREE.Group(), M = vehicleMaterials(); for (const [m, geo] of sculpt.geometries()) { const o = new THREE.Mesh(geo, M[m]); o.castShadow = !/glass|visor|lamp|red|chrome/.test(m); o.receiveShadow = m !== 'glass'; if (m === 'glass') o.renderOrder = 3; g.add(o); } return g; }
/** Lettering in the one typeface the game uses. */
export function lettering(text, w, h, fg, bg) {
  if (!document.fonts.check('700 40px Inter')) console.error(`${text} was lettered before the typeface arrived`);
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w); const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(8, 8, c.width - 16, c.height - 16); }
  let size = c.height * (bg ? 0.66 : 0.92); do { x.font = `700 ${size}px Inter`; size -= 2; } while (x.measureText(text).width > c.width - (bg ? 50 : 8)); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height * 0.54);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: bg ? 0 : 0.5, transparent: !bg, polygonOffset: true, polygonOffsetFactor: -2 }));
}
export const place = (o, x, y, z, ry = 0, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); return o; };

// ------------------------------------------------------------------ the car
const AXLE = 1.48, R = 0.35, ARCH = 0.435;
const belt = curve([[-2.5, 0.85], [-2.25, 0.925], [-1.5, 0.985], [-0.9, 0.955], [0, 0.912], [1, 0.925], [1.8, 0.932], [2.3, 0.9], [2.5, 0.855]]), plan = curve([[-2.5, 0.885], [-2.25, 0.945], [-1.45, 1], [-0.6, 0.972], [0.3, 0.965], [1.45, 0.992], [2.2, 0.955], [2.5, 0.895]]), section = curve([[0, 0.9], [0.28, 0.978], [0.52, 0.968], [0.7, 1], [0.9, 0.982], [1, 0.93]]), sill = curve([[-2.5, 0.44], [-2.05, 0.3], [-1.8, 0.265], [1.8, 0.265], [2.1, 0.3], [2.5, 0.42]]);
const wide = (z, y) => 0.965 * plan(z) * section(clamp((y - 0.265) / (belt(z) - 0.265), 0, 1)), top = (z) => wide(z, belt(z)), bow = (z, s) => z + Math.sign(z) * 0.075 * (1 - s * s) * smooth(1.7, 2.5, Math.abs(z));
const deck = (x, z) => { const s = clamp(Math.abs(x) / top(z), 0, 1); return belt(z) + 0.05 * (1 - s ** 2.6) + (z > 0.9 ? 0.016 * Math.exp(-((x / 0.13) ** 2)) + 0.012 * Math.exp(-(((Math.abs(x) - 0.52) / 0.07) ** 2)) : 0) * smooth(2.5, 2.1, Math.abs(z)); };

function carBody() {
  const b = new Sculpt(), lip = (z) => { for (const c of [AXLE, -AXLE]) if (Math.abs(z - c) < ARCH) return R + Math.sqrt(ARCH ** 2 - (z - c) ** 2); return sill(z); };
  // Flanks: one smooth sheet a side, whose lower edge follows the sills and wheel arches.
  const cols = []; for (const [a, c] of [[-2.5, -AXLE], [-AXLE, AXLE], [AXLE, 2.5]]) { const lo = a === -2.5 ? a : a + ARCH, hi = c === 2.5 ? c : c - ARCH; for (const z of range(lo, hi, Math.max(4, Math.round((hi - lo) / 0.12)))) cols.push([z, sill(z)]); if (c !== 2.5) for (const t of range(Math.PI, 0, 18)) cols.push([c + ARCH * Math.cos(t), R + ARCH * Math.sin(t)]); }
  for (const s of [1, -1]) {
    b.grid('paint', cols.map(([z, y0]) => range(0, 1, 14).map((k) => { const y = lerp(y0, belt(z), k); return [s * wide(z, y), y, z]; })), BLACK, s < 0);
    for (const c of [AXLE, -AXLE]) { // wheel wells and their bright lips
      const arc = range(-0.12, Math.PI + 0.12, 20).map((t) => [R + ARCH * Math.sin(t), c + ARCH * Math.cos(t)]); b.grid('dark', arc.map(([y, z]) => [0.46, 0.93].map((x) => [s * x, y, z])), 0x0a0a0a, s > 0); b.poly('dark', (s > 0 ? arc : [...arc].reverse()).map(([y, z]) => [s * 0.46, y, z]), [s, 0, 0], 0x0a0a0a);
      const edge = range(0.02, Math.PI - 0.02, 20).map((t) => { const y = R + ARCH * Math.sin(t), z = c + ARCH * Math.cos(t); return [s * (wide(z, y) + 0.002), y, z]; }); b.tube('chrome', edge, 0.011, CHROME, 6);
    }
    // Trim follows the flank it is fixed to: a broad bright strip low down and a fine gold line under the shoulder.
    const strip = (y, h, m, hex, z0, z1, out) => { const rows = range(z0, z1, 40).map((z) => { const v = typeof y === 'function' ? y(z) : y; return [[-h, 0], [-h * 0.6, out], [h * 0.6, out], [h, 0]].map(([d, o]) => [s * (wide(z, v + d) + 0.002 + o), v + d, z]); }); b.grid(m, rows, hex, s < 0); };
    strip(0.375, 0.03, 'chrome', CHROME, -1.0, 1.0, 0.012); strip(0.42, 0.026, 'chrome', CHROME, -2.42, -1.98, 0.01); strip(0.42, 0.026, 'chrome', CHROME, 1.98, 2.42, 0.01); strip((z) => belt(z) - 0.085, 0.0055, 'paint', GOLD, -2.44, 2.44, 0.001); strip((z) => belt(z) - 0.105, 0.0025, 'paint', GOLD, -2.44, 2.44, 0.001);
    const gap = (z0, z1 = z0) => { const rows = range(0.27, belt(z0) - 0.005, 14).map((y) => { const z = lerp(z0, z1, smooth(0.75, 0.3, y)); return [-0.005, 0.005].map((d) => [s * (wide(z, y) + 0.0016), y, z + d]); }); b.grid('dark', rows, 0x000000, s > 0); }; gap(0.93); gap(-0.08); gap(-0.98, -0.94);
    for (const z of [0.1, -0.8]) { const x = wide(z, 0.79); b.rod('chrome', [s * (x + 0.022), 0.79, z - 0.075], [s * (x + 0.022), 0.79, z + 0.075], 0.011, CHROME, 8); for (const d of [-0.07, 0.07]) b.rod('chrome', [s * (x - 0.01), 0.79, z + d], [s * (x + 0.022), 0.79, z + d], 0.01, CHROME, 6); }
    // Shoulder beside the cabin, then glass, pillars and bright frames.
    b.grid('paint', range(-1.2, 0.98, 16).map((z) => range(0, 1, 3).map((k) => [s * lerp(top(z), 0.7, k), belt(z) + 0.016 * Math.sin((k * Math.PI) / 2), z])), BLACK, s < 0);
    const low = (z) => [s * 0.72, belt(z) + 0.012, z], high = (z) => [s * 0.605, 1.392 - 0.012 * Math.abs(z + 0.2), z], pane = (z0, z1, t0, t1) => b.grid('glass', range(0, 1, 6).map((k) => range(0, 1, 4).map((j) => { const p = low(lerp(z0, z1, k)), q = high(lerp(t0, t1, k)); return p.map((v, n) => lerp(v, q[n], j) + (n === 0 ? s * 0.02 * Math.sin(j * Math.PI) : 0)); })), 0xffffff, s > 0);
    pane(0.88, -0.07, 0.3, -0.1); pane(-0.09, -1.0, -0.12, -0.62); b.tube('chrome', range(0.9, -1.02, 12).map(low), 0.011, CHROME, 6); b.tube('chrome', range(0.33, -0.63, 8).map(high), 0.011, CHROME, 6); b.tube('chrome', [low(-1.02), high(-0.63)], 0.011, CHROME, 6); b.tube('dark', [low(-0.08), high(-0.11)], 0.018, DARK, 6);
    b.tube('paint', [[s * 0.72, belt(0.93) + 0.01, 0.94], [s * 0.605, 1.39, 0.335]], 0.027, BLACK, 10); b.tube('chrome', [[s * 0.7, belt(0.93) + 0.02, 0.985], [s * 0.588, 1.395, 0.372]], 0.009, CHROME, 6);
    b.grid('paint', range(0, 1, 8).map((k) => range(0, 1, 5).map((j) => { const p = [s * 0.722, belt(-1.03) + 0.008, -1.02], q = [s * 0.7, belt(-1.42) + 0.01, -1.44], u = [s * 0.608, 1.386, -0.62], v = [s * 0.592, 1.38, -0.81]; return p.map((_, n) => lerp(lerp(p[n], q[n], j), lerp(u[n], v[n], j), k) + (n === 0 ? s * 0.016 * Math.sin(k * Math.PI) : 0)); })), BLACK, s < 0);
    // Mirror.
    b.tube('chrome', [[s * 0.8, 0.94, 0.72], [s * 0.88, 1.0, 0.74]], 0.01, CHROME, 6); b.pad('chrome', [s * 0.91, 1.015, 0.735], [0.055, 0.04, 0.018], CHROME); b.poly('glass', (s > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]).map((k) => [s * 0.91 + [0.045, -0.045, -0.045, 0.045][k], 1.015 + [-0.03, -0.03, 0.03, 0.03][k], 0.715]), [0, 0, -1], 0xffffff);
    // Lights, set into the ends.
    for (const x of [0.5, 0.685]) { const z = bow(2.5, x / 0.86); b.rod('chrome', [s * x, 0.655, z - 0.05], [s * x, 0.655, z + 0.03], 0.09, CHROME, 22); b.rod('dark', [s * x, 0.655, z], [s * x, 0.655, z + 0.032], 0.08, DARK, 22); b.rod('lamp', [s * x, 0.655, z], [s * x, 0.655, z + 0.045], 0.07, 0xfff4dc, 22); }
    const tail = (x0, x1, y0, y1, m, hex, o) => b.grid(m, range(x0, x1, 8).map((x) => [y0, y1].map((y) => [s * x, y, bow(-2.5, x / 0.85) - o])), hex, s < 0); tail(0.36, 0.83, 0.585, 0.715, 'chrome', CHROME, 0.006); tail(0.375, 0.815, 0.6, 0.7, 'red', RED, 0.012); for (const x of [0.52, 0.67]) tail(x - 0.006, x + 0.006, 0.6, 0.7, 'chrome', CHROME, 0.015);
    b.block('red', s > 0 ? 0.862 : -0.866, 0.6, -2.4, s > 0 ? 0.866 : -0.862, 0.64, -2.3, RED); b.rod('chrome', [s * 0.45, 0.24, -2.2], [s * 0.45, 0.25, -2.62], 0.026, CHROME, 14); b.rod('dark', [s * 0.45, 0.25, -2.6], [s * 0.45, 0.25, -2.625], 0.021, 0x050505, 14);
  }
  // Bonnet, boot, roof and both ends.
  const sheet = (z0, z1, n) => b.grid('paint', range(z0, z1, n).map((z) => range(-1, 1, 26).map((s) => [s * top(z), deck(s * top(z), z), bow(z, s)])), BLACK, true); sheet(0.86, 2.5, 18); sheet(-2.5, -1.2, 14);
  for (const z of [2.5, -2.5]) b.grid('paint', range(sill(z), belt(z), 8).map((y) => range(-1, 1, 20).map((s) => { const x = s * wide(z, y); return [x, y + (y > belt(z) - 0.02 ? deck(x, z) - belt(z) : 0), bow(z, s) + Math.sign(z) * 0.012 * Math.sin(((y - sill(z)) / (belt(z) - sill(z))) * Math.PI)]; })), BLACK, z < 0);
  const gapAcross = (z, w) => b.grid('dark', range(-w, w, 24).map((x) => [-0.005, 0.005].map((d) => [x, deck(x, z + d) + 0.0015, bow(z + d, x / top(z))])), 0x000000, false); gapAcross(2.36, 0.74); gapAcross(-1.62, 0.7);
  for (const s of [1, -1]) b.grid('dark', range(1.02, 2.36, 14).map((z) => [-0.004, 0.004].map((d) => [s * (0.74 + d), deck(0.74, z) + 0.0015, bow(z, 0.8)])), 0x000000, s > 0);
  b.grid('paint', range(0.335, -0.815, 12).map((z) => range(-1, 1, 20).map((s) => { const k = 1 - s * s, e = (z + 0.24) / 0.575; return [s * (0.61 - 0.012 * Math.max(0, -e)), 1.392 - 0.012 * Math.abs(z + 0.2) + 0.058 * k ** 0.8 * (1 - 0.25 * e * e), z + 0.05 * k * e]; })), BLACK, false);
  b.grid('dark', range(0.3, -0.78, 4).map((z) => range(-1, 1, 6).map((s) => [s * 0.59, 1.375, z])), 0xb09a78, true);
  const screen = (front) => { const f = front ? 1 : -1, zb = front ? 0.95 : -1.46, zt = front ? 0.34 : -0.82, xb = front ? 0.715 : 0.695, xt = front ? 0.6 : 0.588, P = (k, s) => { const c = 1 - s * s, z0 = zb + f * 0.12 * c, a = [xb * s, deck(xb * s, z0) + 0.004, z0], q = [xt * s, 1.386 + 0.044 * c, zt + f * 0.05 * c]; return a.map((v, n) => lerp(v, q[n], k) + (n === 1 ? 0.025 * Math.sin(k * Math.PI) : 0)); }; b.grid('glass', range(0, 1, 8).map((k) => range(-1, 1, 16).map((s) => P(k, s))), 0xffffff, !front); for (const k of [0.01, 0.99]) b.tube('chrome', range(-1, 1, 16).map((s) => P(k, s)), 0.011, CHROME, 6); return P; };
  const wind = screen(true); screen(false); for (const x of [0.12, -0.5]) { const a = wind(0.02, x + 0.06), c = wind(0.52, x + 0.42); b.tube('dark', [[a[0], a[1] + 0.012, a[2] + 0.014], [c[0], c[1] + 0.012, c[2] + 0.014]], 0.007, DARK, 5); }
  // Grille, bumpers.
  const front = (x) => bow(2.5, x / 0.86), face = (x0, x1, y0, y1, m, hex, o) => b.grid(m, range(x0, x1, 24).map((x) => [y0, y1].map((y) => [x, y, front(x) + o])), hex, true); face(-0.79, 0.79, 0.555, 0.755, 'dark', 0x060606, 0.014);
  for (let i = 0; i < 7; i++) b.tube('chrome', range(-0.4, 0.4, 14).map((x) => [x, 0.572 + i * 0.0275, front(x) + 0.022]), 0.0055, CHROME, 5); for (const y of [0.55, 0.76]) b.tube('chrome', range(-0.8, 0.8, 20).map((x) => [x, y, front(x) + 0.016]), 0.011, CHROME, 7); for (const x of [-0.8, 0.8, -0.405, 0.405]) b.tube('chrome', [[x, 0.55, front(x) + 0.016], [x, 0.76, front(x) + 0.016]], 0.011, CHROME, 7);
  b.rod('chrome', [0, 0.655, front(0) + 0.02], [0, 0.655, front(0) + 0.032], 0.048, GOLD, 20); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.rod('chrome', [Math.cos(a) * 0.045, 0.655 + Math.sin(a) * 0.045, front(0) + 0.026], [Math.cos(a) * 0.082, 0.655 + Math.sin(a) * 0.082, front(0) + 0.026], 0.0055, GOLD, 5); }  // a rising sun where another car wears a maker's name
  for (const f of [1, -1]) { const y = f > 0 ? 0.445 : 0.455; b.grid('chrome', range(-1, 1, 44).map((u) => range(-1, 1, 10).map((v) => { const e = Math.abs(u) ** 9, a = v * 1.45; return [u * 0.99, y + Math.sin(a) * (0.082 - 0.012 * e), f * (2.555 + 0.045 * (1 - u * u) - 0.26 * e + Math.cos(a) * 0.045)]; })), CHROME, f > 0); for (const x of [-0.42, 0.42]) b.pad('chrome', [x, y + 0.02, f * 2.635], [0.035, 0.075, 0.028], CHROME); }
  // Underneath and inside.
  b.block('dark', -0.46, 0.2, -2.3, 0.46, 0.34, 2.3, 0x0c0b0a); b.block('dark', -0.86, 0.24, -1.0, 0.86, 0.32, 1.0, 0x0c0b0a); for (const f of [1, -1]) b.block('dark', -0.8, 0.3, f > 0 ? 1.95 : -2.4, 0.8, 0.5, f > 0 ? 2.4 : -1.95, 0x0c0b0a); b.block('dark', -0.7, 0.32, 0.86, 0.7, 0.86, 0.94, 0x15110d); b.block('dark', -0.7, 0.32, -1.3, 0.7, 0.93, -1.24, 0x15110d); for (const s of [1, -1]) b.block('leather', s > 0 ? 0.7 : -0.74, 0.32, -1.24, s > 0 ? 0.74 : -0.7, 0.9, 0.9, 0x7c4f2c);
  b.pad('dark', [0, 0.86, 0.74], [0.7, 0.07, 0.17], 0x241a12); b.pad('leather', [0, 0.8, 0.6], [0.68, 0.055, 0.05], 0x7c4f2c); b.rod('chrome', [-0.68, 0.835, 0.57], [0.68, 0.835, 0.57], 0.006, CHROME, 6); for (const x of [-0.27, -0.45]) b.rod('lamp', [x, 0.86, 0.575], [x, 0.86, 0.56], 0.05, 0xf4ead0, 18);
  for (const x of [-0.36, 0.36]) { b.pad('leather', [x, 0.365, -0.14], [0.31, 0.075, 0.27], TAN, -0.06); b.pad('leather', [x, 0.72, -0.44], [0.31, 0.3, 0.075], TAN, -0.24); } b.pad('leather', [0, 0.43, -0.92], [0.64, 0.085, 0.22], TAN, -0.06); b.pad('leather', [0, 0.72, -1.14], [0.64, 0.27, 0.07], TAN, -0.26);
  return b;
}
function carWheel() {
  const b = new Sculpt(); b.turn('rubber', [[0.2, -0.085], [0.29, -0.108], [0.335, -0.1], [0.35, -0.07], [0.35, 0.07], [0.335, 0.1], [0.29, 0.108], [0.2, 0.085]], RUBBER, 36); for (const x of [-0.035, 0, 0.035]) b.turn('dark', [[0.3505, x - 0.004], [0.3505, x + 0.004]], 0x050505, 36);
  b.turn('leather', [[0.265, 0.1085], [0.245, 0.1045]], CREAM, 36); b.turn('chrome', [[0.24, 0.1], [0.228, 0.104], [0.215, 0.07], [0.18, 0.052], [0.15, 0.07], [0.09, 0.078], [0.078, 0.1], [0.05, 0.112], [0, 0.114]], 0x8a8a86, 36); b.turn('dark', [[0.2, -0.08], [0, -0.06]], 0x0a0a0a, 20);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.rod('dark', [0.05, Math.cos(a) * 0.182, Math.sin(a) * 0.182], [0.064, Math.cos(a) * 0.182, Math.sin(a) * 0.182], 0.02, 0x080808, 12); } b.rod('chrome', [0.11, 0, 0], [0.118, 0, 0], 0.03, GOLD, 16); return b;
}
export function makeCar() {
  const root = new THREE.Group(), body = build(carBody()), wheels = [], proto = build(carWheel()); root.name = 'Maharani'; root.add(body);
  for (const [x, z] of [[0.8, AXLE], [-0.8, AXLE], [0.8, -AXLE], [-0.8, -AXLE]]) { const hub = new THREE.Group(), w = proto.clone(); hub.position.set(x, R, z); w.rotation.order = 'YXZ'; if (x < 0) w.rotation.y = Math.PI; hub.add(w); hub.userData = { front: z > 0, side: Math.sign(x), tyre: w }; root.add(hub); wheels.push(hub); }
  const s = new Sculpt(); s.ring('dark', [0, 0, 0], 0.185, 0.0125, 0x1a120c, 32); s.ring('chrome', [0, 0, -0.012], 0.1, 0.005, CHROME, 24); for (const a of [0.12, Math.PI - 0.12, -Math.PI / 2]) s.rod('chrome', [0, 0, 0.02], [Math.cos(a) * 0.185, Math.sin(a) * 0.185, 0], 0.009, CHROME, 6); s.rod('dark', [0, 0, -0.012], [0, 0, 0.36], 0.026, DARK, 12); s.rod('chrome', [0, 0, -0.022], [0, 0, -0.01], 0.028, GOLD, 16);
  const column = place(new THREE.Group(), -0.36, 0.86, 0.34, 0, 0.46), helm = build(s); column.add(helm); body.add(column);
  const number = (...at) => { const o = place(lettering('DHR 0024', 0.36, 0.11, '#17120c', '#e9b94c'), ...at); o.userData.plate = { w: 0.36, h: 0.11 }; return o; }; body.add(number(0, 0.36, 2.612 + 0.03), number(0, 0.66, bow(-2.5, 0) - 0.02, Math.PI), place(lettering('MAHARANI', 0.34, 0.042, '#e8b95a'), 0.27, 0.79, bow(-2.5, 0.3) - 0.015, Math.PI));
  for (const s2 of [1, -1]) { const z = 1.1 * 1, y = 0.7; body.add(place(lettering('MAHARANI', 0.3, 0.037, '#e8b95a'), s2 * (wide(-1.95 * z, y) + 0.004), y, -2.12, (s2 * Math.PI) / 2)); }
  return { root, body, wheels, helm, turnSteer: 5.2 };
}

// ------------------------------------------------------------------ the motorbike
/** Where a person sits and holds on, in each vehicle's own space. */
export const SEATS = { car: { hip: [-0.36, 0.475, -0.17], helm: [-0.36, 0.86, 0.34], tilt: 0.46, feet: [0.33, 0.44] }, bike: { hip: [0, 0.905, -0.33], pegs: [0.21, 0.345, -0.02] }, beside: { hip: [0.36, 0.475, -0.17], feet: [0.33, 0.42] }, behind: { hip: [0, 0.965, -0.68], pegs: [0.22, 0.36, -0.36] },
  rickshaw: { hip: [0, 0.8, -0.04], helm: [0, 1.02, 0.52], tilt: 0.75, feet: [0.41, 0.42] }, 'rickshaw beside': { hip: [0.1, 0.86, -0.86], feet: [0.41, -0.32] }, wagon: { hip: [-0.36, 0.96, 0.98], helm: [-0.36, 1.24, 1.5], tilt: 0.6, feet: [0.6, 1.52] }, 'wagon beside': { hip: [0.36, 0.96, 0.98], feet: [0.6, 1.5] } };
for (const [n, y, x, z, R] of [['bus', 1.17, 0.62, 3.46, 0]]) { SEATS[n] = { hip: [-x, y, z], helm: [-x, y + 0.36, z + (n === 'bus' ? 0.5 : 0.5)], tilt: n === 'bus' ? 0.9 : 0.5, feet: [y - 0.14 - (n === 'bus' ? 0.22 : 0), z + 0.58] }; SEATS[`${n} beside`] = { hip: [n === 'bus' ? 0.68 : x, y, n === 'bus' ? 2.8 : z], feet: [y - 0.14, (n === 'bus' ? 2.8 : z) + 0.56] }; }
SEATS.boat = { hip: [0, 0.2, -1.32], helm: [0, 0.5, -0.64], tilt: 0.5, feet: [-0.12, -0.72] }; SEATS['boat beside'] = { hip: [0.42, 0.2, -0.36], feet: [-0.12, 0.2] }; for (const [i, x, z] of [[0, -0.36, 0.62], [1, 0.36, 0.62], [2, 0, 1.33]]) SEATS[`boat ${i}`] = { hip: [x, 0.2, z], feet: [-0.12, z + 0.5] };
SEATS.van = SEATS.wagon; SEATS['van beside'] = SEATS['wagon beside'];
