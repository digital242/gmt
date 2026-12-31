// The hospitals, and those who come when somebody is hurt or something burns: where one is brought, what stands in front, who drives about there, and who is
// sent to an accident. Pure logic: no rendering, no DOM.
import { CIVIC, PLACES, roadAt } from './atlas.js';
import { YARD } from './thana-plan.js';
import { HALLS, THANAS, out } from './sites.js';
import { BAYS, STANDS } from './civic-plan.js';
import { Driver, nearest, route, start } from '../vehicles/ways.js';

const N = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The front of a house that belongs to everybody: a place on the pavement before its door, and the way one looks when coming out. */
export function front(q) {
  if (q.site) { const t = q.site, at = (d, u = 0) => out(t, u, t.d / 2 + d); return { ...at(2.6), yaw: t.yaw, at, id: q.id, name: q.name, kind: q.kind, ...(t.kind !== 'thana' && { hall: t }) }; }
  const p = PLACES[q.id], c = Math.cos(p.yaw), s = Math.sin(p.yaw), F = p.faces.map((f) => { const [a, b] = N[f], r = (b ? p.d : p.w) / 2, at = (d, u = 0) => { const x = a * (r + d) + b * u, z = b * (r + d) + a * u; return { x: p.x + x * c + z * s, z: p.z - x * s + z * c }; }, w = [a * c + b * s, -a * s + b * c]; return { at, yaw: Math.atan2(w[0], w[1]) }; })[0]; return { ...F.at(2.6), yaw: F.yaw, at: F.at, id: q.id, name: q.name, kind: q.kind };
}
export const WARDS = CIVIC.filter((q) => q.kind === 'hospital').map(front), STATIONS = CIVIC.filter((q) => q.kind === 'fire').map(front), POSTS = CIVIC.filter((q) => q.kind === 'police').map(front);
export const wardFor = (p) => WARDS.reduce((a, b) => (far(b, p) < far(a, p) ? b : a));
/** At the kerb in front, one behind the other. */
const halls = HALLS.flatMap((t) => (t.kind === 'firehall' ? BAYS.map((b, k) => ({ kind: 'damkal', k, ...out(t, b.x, b.z), yaw: t.yaw })) : [...STANDS.map((b) => ['ambulance', b.x, b.z]), ['ambulance', -13, 43], ['police', 12, 43], ['damkal', 20.5, 43]].map(([kind, x, z], k) => ({ kind, k, ...out(t, x, z), yaw: t.yaw + Math.PI / 2 })))); // in their own bays
export const STANDBY = [...WARDS.map((q) => [q, ['ambulance', 'damkal', 'ambulance', 'police']]), ...STATIONS.map((q) => [q, ['damkal', 'damkal']])].filter(([q]) => !q.hall).flatMap(([q, L]) => {
  let best = null; for (let d = 2; d < 26; d += 0.25) { const p = q.at(d), r = roadAt(p.x, p.z); if (r.e && r.gap < 0.2) { best = d; break; } } if (best === null) return []; const LEN = { ambulance: 5, damkal: 7, police: 5 }, half = Math.ceil(L.length / 2), cars = []; /* the way to the door stays free */
  for (const [side, list] of [[-1, L.slice(0, half)], [1, L.slice(half)]]) { let u = 3.4; list.forEach((kind) => { u += LEN[kind] / 2 + 0.6; const p = q.at(best - 1.35, side * u); u += LEN[kind] / 2 + 0.6; cars.push({ kind, k: cars.length, x: p.x, z: p.z, yaw: q.yaw + Math.PI / 2 }); }); } return cars;
}).concat(THANAS.flatMap((t) => YARD.slots.filter((_, i) => i !== 1 && i !== 4).map((q, k) => ({ kind: 'police', k, ...out(t, q.x, q.z), yaw: t.yaw - Math.PI / 2 })))).concat(halls); // in the yards of the police
export class Rescue {
  /** e: { garage, traffic, limit(v), seen(p) } */
  constructor(e) { this.e = e; this.out = []; this.calls = []; this.wait = 2; this.cues = []; }
  clear() { for (const h of this.out) { h.v.moving = false; this.e.garage.dismiss(h.v); } this.out.length = 0; this.calls.length = 0; }
  /** Somebody is hurt, or something burns. */
  call(kind, p) { if (this.calls.length > 3 || [...this.calls, ...this.out].some((q) => q.kind === kind && far(q.goal, p) < 40)) return false; this.calls.push({ kind, goal: { x: p.x, y: p.y ?? 0, z: p.z }, t: 3.5 }); return true; }
  /** How near the nearest siren is. */
  siren(p) { let d = Infinity; for (const h of this.out) if (h.mode === 'go') d = Math.min(d, far(h.v.pos, p)); return d; }
  /** w: { pos, off: nobody can come here } */
  update(dt, w) {
    const T = this.e.traffic, G = this.e.garage; for (const c of [...this.calls]) { c.t -= dt; if (c.t > 0) continue; this.calls.splice(this.calls.indexOf(c), 1); if (!w.off && far(c.goal, w.pos) < 160 && this.out.length < 3) this.#send(c); }
    for (const h of [...this.out]) {
      const v = h.v, d = far(v.pos, h.goal); h.t += dt; if (!G.list.includes(v) || v === G.ride || v.broken) { v.moving = false; this.out.splice(this.out.indexOf(h), 1); continue; }
      if (h.mode === 'go') { h.d.update(dt, Math.max(this.e.limit(v), h.t > 25 ? 3 : 0)); if (h.d.done || d < 11 || h.t > 70) { h.mode = 'here'; h.t = 0; v.moving = false; v.vel.x = v.vel.z = v.v = 0; v.settle(); this.cues.push(['here', h]); } }
      else if (h.t > 16) { v.moving = false; const q = T.adopt(v, v.kind); if (G.dismiss(v)) this.out.splice(this.out.indexOf(h), 1); void q; }
    }
    // Those who just drive about: always one of each near a hospital, now and then elsewhere.
    if (w.off || (this.wait -= dt) > 0) return; this.wait = 1.6; const near = (L, r) => L.some((q) => far(q, w.pos) < r), ward = near(WARDS, 170), want = [...(ward ? ['ambulance', 'police', 'damkal'] : []), ...(near(STATIONS, 150) ? ['damkal'] : []), ...(near(POSTS, 150) ? ['police'] : [])];
    for (const kind of new Set(want)) if (!T.list.some((q) => q.kind === kind && far(q.pos, w.pos) < 135)) { T.send(kind, w.pos); break; }
    if (!want.length && (this.round = (this.round ?? 30) - 1.6) <= 0) { this.round = 45 + ((T.id * 7) % 40); T.send(T.id % 3 ? 'ambulance' : 'damkal', w.pos); }
  }
  #send(c) { const s = start(c.goal, this.e.seen, 60, 170); if (!s) return; const line = route(s.from, nearest(c.goal)[0]); if (!line || line.length < 2) return; const v = this.e.garage.guest(c.kind, 0, line[0].x, line[0].z, line[0].yaw); if (line[0].y !== undefined) v.pos.y = line[0].y; v.moving = true; this.out.push({ v, kind: c.kind, goal: c.goal, mode: 'go', t: 0, d: new Driver(v, line, { pace: 1.55 }) }); this.cues.push(['sent', c.kind]); }
}
