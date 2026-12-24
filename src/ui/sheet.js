// The map itself, black with white roads: drawn once as shapes and used twice, for the big sheet and for the small one in the corner.
import { AIR, BASE, EDGES, HELI, HILLS, LAKES, LAND, PARKS, PLACES, TRACK } from '../world/atlas.js';
import { LEGEND, badge } from './legend.js';
import { HAVELI } from '../world/estate-plan.js';
import { HALF, LOTS, STREETS_X, STREETS_Z, TANK, WELL } from '../world/layout.js';
import { PLOTS } from '../world/metro-plan.js';
import { FARM, FIELDS } from '../world/farm-plan.js';
import { LINES } from '../world/rail.js';

let S = null, making = null; const poly = (P, list) => { for (const L of list) { L.forEach(([x, z], i) => P[i ? 'lineTo' : 'moveTo'](x, z)); P.closePath(); } return P; };
/** The shapes take a while to put together: a little at a time, before anybody asks for the map. ms: how long this time. Returns true when they are there. */
export function prepare(ms = 2) { if (S) return true; making ??= build(); const t = performance.now(); while (performance.now() - t < ms) { const r = making.next(); if (r.done) return true; } return false; }
function shapes() { while (!S) prepare(50); return S; }
function* build() {
  const land = poly(new Path2D(), LAND), lakes = poly(new Path2D(), LAKES), green = poly(new Path2D(), [...HILLS, ...PARKS]), flat = poly(new Path2D(), [AIR, HELI, BASE]), roads = [0, 1, 2, 3, 4].map(() => new Path2D()), houses = new Path2D(), town = new Path2D(), lap = new Path2D(), hints = [new Path2D(), new Path2D()];
  for (const e of EDGES) e.pts.forEach((p, i) => roads[e.c][i ? 'lineTo' : 'moveTo'](p.x, p.z)); const H = HALF; for (const [x, w] of STREETS_X) { hints[w > 5 ? 1 : 0].moveTo(x, -H); hints[w > 5 ? 1 : 0].lineTo(x, H); } for (const [z, w] of STREETS_Z) { hints[w > 5 ? 1 : 0].moveTo(-H, z); hints[w > 5 ? 1 : 0].lineTo(H, z); }
  let n = 0; for (const q of PLACES) { if (++n % 150 === 0) yield; if (q.gone) continue; const s = Math.sin(q.yaw), c = Math.cos(q.yaw), a = q.w / 2, b = q.d / 2; [[-a, -b], [a, -b], [a, b], [-a, b]].forEach(([x, z], i) => houses[i ? 'lineTo' : 'moveTo'](q.x + x * c + z * s, q.z - x * s + z * c)); houses.closePath(); } for (const p of PLOTS) if (p.floors || p.kind === 'kesari') houses.rect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0); for (const l of LOTS) if (l.kind === 'house') town.rect(l.x0 + 0.4, l.z0 + 0.4, l.x1 - l.x0 - 0.8, l.z1 - l.z0 - 0.8);
  for (const L of [TRACK.lap, ...TRACK.paths]) L.forEach((p, i) => lap[i ? 'lineTo' : 'moveTo'](p.x, p.z)); const rails = LINES.map((l) => { const P = new Path2D(); l.pts.forEach((p, i) => P[i ? 'lineTo' : 'moveTo'](p.x, p.z)); return P; }), fields = new Path2D(); for (const f of FIELDS) if (f.crop !== 'yard') fields.rect(f.x0, f.z0, f.x1 - f.x0, f.z1 - f.z0); S = { land, lakes, green, flat, roads, houses, town, lap, hints, rails, fields };
}
/** x: a canvas already moved and scaled so that metres are metres. k: pixels to a metre. bold: for the small map, where thin lines would be lost. route: [{ x, z }]. */
export function paint(x, k, { bold = 1, route = null, only = false } = {}) {
  if (only) { x.lineCap = x.lineJoin = 'round'; if (route?.length > 1) { x.beginPath(); route.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p.x, p.z)); x.lineWidth = Math.max(9, (4.2 * bold) / k); x.strokeStyle = '#2f8fe8'; x.stroke(); } return; }
  const P = shapes(), line = (p, w, least, c) => { x.lineWidth = Math.max(w, (least * bold) / k); x.strokeStyle = c; x.stroke(p); }; x.lineCap = x.lineJoin = 'round'; x.fillStyle = '#060607'; x.fill(P.land); x.lineWidth = 1.2 / k; x.strokeStyle = '#1c2024'; x.stroke(P.land); x.fillStyle = '#0c110c'; x.fill(P.green); x.fillStyle = '#17181b'; x.fill(P.flat); x.fillStyle = '#0a1016'; x.fill(P.lakes);
  x.fillStyle = '#1c2210'; x.fillRect(FARM.x0, FARM.z0, FARM.x1 - FARM.x0, FARM.z1 - FARM.z0); if (k > 0.2) { x.fillStyle = '#2e3416'; x.fill(P.fields); }
  if (k > 0.55) { x.fillStyle = '#141416'; x.fill(P.houses); x.fill(P.town); x.fillStyle = '#2a2118'; x.fillRect(HAVELI.x0, HAVELI.z0, HAVELI.x1 - HAVELI.x0, HAVELI.z1 - HAVELI.z0); x.fillStyle = '#0a1016'; x.fillRect(TANK.x0, TANK.z0, TANK.x1 - TANK.x0, TANK.z1 - TANK.z0); }
  if (k > 0.2 || bold > 1) { line(P.roads[0], 5, 0.75, k > 0.5 ? '#5c5c60' : '#3c3c40'); line(P.hints[0], 3.4, 0.6, '#4a4a4e'); } line(P.hints[1], 6, 0.9, '#77777b'); line(P.lap, 8, 1, '#8a6238'); line(P.roads[3], 11, 1.1, '#b4b4b8'); line(P.roads[1], 9, 1.35, '#bcbcc0'); line(P.roads[4], 9, 2.2, '#f2f2f2'); line(P.roads[2], 14, 2.5, '#ffffff'); LINES.forEach((l, i) => { line(P.rails[i], 9, 2.6, l.id === 'metro' ? '#1fa6ae' : '#9a4ad0'); x.setLineDash([14 / Math.min(1, k * 2), 12 / Math.min(1, k * 2)]); line(P.rails[i], 3, 0.9, '#ffffff'); x.setLineDash([]); }); x.lineWidth = 2 / k; x.strokeStyle = '#6a6a6e'; x.strokeRect(-HALF, -HALF, HALF * 2, HALF * 2); x.fillStyle = '#0a1016'; if (k > 0.55) x.fillRect(WELL.x0, WELL.z0, WELL.x1 - WELL.x0, WELL.z1 - WELL.z0);
  if (route?.length > 1) { x.beginPath(); route.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p.x, p.z)); x.lineWidth = Math.max(9, (4.2 * bold) / k); x.strokeStyle = '#2f8fe8'; x.stroke(); }
}
/** The corner of the screen: what is round about, with the way you are looking at the top. */
export class Corner {
  constructor() { this.canvas = document.querySelector('#mini'); this.x = this.canvas.getContext('2d'); this.t = 0; this.yaw = null; this.on = false; }
  show(on) { if (on !== this.on) { this.on = on; this.canvas.classList.toggle('on', on); document.body.classList.toggle('mapped', on); } }
  /** The streets round about, painted once and used until you have gone some way: the whole country has too many lines to draw at every step. */
  #tile(me, k, R, d) { const T = (this.tile ??= { c: document.createElement('canvas'), x: 1e9, z: 0, k: 1 }), n = Math.ceil(R * 4.2); if (Math.hypot(me.x - T.x, me.z - T.z) * k < R * 0.6 && Math.abs(k / T.k - 1) < 0.16 && T.c.width === n) return; T.c.width = T.c.height = n; Object.assign(T, { x: me.x, z: me.z, k }); const x = T.c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2); x.scale(k, k); x.translate(-me.x, -me.z); paint(x, k, { bold: 1.5 * d }); }
  /** me: { x, z, yaw: which way he faces, look: which way the camera does, v: speed }, at: where he is going, pins: other things to do */
  update(dt, me, at, route, pins) {
    if (!this.on || (this.t -= dt) > 0) return; this.t = 0.05; const c = this.canvas, d = Math.min(2, devicePixelRatio || 1), n = Math.round(c.clientWidth * d); if (!n) return; if (c.width !== n) c.width = c.height = n; const x = this.x, R = n / 2, want = 0.62 / (1 + Math.max(0, me.v - 6) * 0.05); this.k = this.k ? this.k + (want - this.k) * 0.06 : want; const k = this.k * d, a = me.look; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); this.#tile(me, k, R, d); x.save(); x.translate(R, R * 1.18); x.rotate(a - Math.PI); x.scale(k, k); x.translate(-me.x, -me.z); const T = this.tile, w = T.c.width / T.k; x.drawImage(T.c, T.x - w / 2, T.z - w / 2, w, w); paint(x, k, { bold: 1.5 * d, route, only: true }); x.restore();
    const s = Math.sin(a - Math.PI), q = Math.cos(a - Math.PI), put = (p, r, hex, keep) => { const dx = (p.x - me.x) * k, dz = (p.z - me.z) * k; let X = dx * q - dz * s, Y = dx * s + dz * q + R * 0.18; const l = Math.hypot(X, Y), m = R - 9 * d; if (l > m) { if (!keep) return; X *= m / l; Y *= m / l; } x.beginPath(); x.arc(R + X, R + Y, r * d, 0, 7); x.fillStyle = hex; x.fill(); x.lineWidth = 1.5 * d; x.strokeStyle = '#000'; x.stroke(); }; for (const L of LEGEND) for (const w of L.spots) { const dx = (w.x - me.x) * k, dz = (w.z - me.z) * k, X = dx * q - dz * s, Y = dx * s + dz * q + R * 0.18; if (Math.hypot(X, Y) < R - 8 * d) badge(x, L, R + X, R + Y, 8 * d); } for (const p of pins) put(p, 3.6, '#f28a22', false); if (at) put(at, 5.6, '#ff9a2e', true);
    x.save(); x.translate(R, R * 1.18); x.rotate(a - me.yaw); x.beginPath(); x.moveTo(0, -8 * d); x.lineTo(5.6 * d, 6 * d); x.lineTo(0, 3 * d); x.lineTo(-5.6 * d, 6 * d); x.closePath(); x.fillStyle = '#3a9bff'; x.fill(); x.lineWidth = 1.6 * d; x.strokeStyle = '#fff'; x.stroke(); x.restore();
  }
}
