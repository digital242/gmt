// Phase 15, as plain numbers: the city's services dressed where he can actually
// stand — inside the three thanas (lobby, yard, lock-up passage), and on the
// forecourts of the hospitals, fire brigades and the one garbage department,
// whose buildings are solid exteriors. Plus Lal Basti: chai stall, water point,
// community corner, notice wall, festival strings, and the upgrades that
// appear beat by beat as the slum arc progresses. Pure data and placement
// sums: no rendering, no DOM, so tests can walk every prop and check that
// nothing stands in a lane or across a door.
//
// INTEGRATION CONTRACT (main.js, coordinator-owned):
//   import { SERVICE_SITES, SERVICE_PROPS, SERVICE_POSTS, SERVICE_POINTS,
//            SLUM, SLUM_UPGRADES, serviceCounts, auditServices }
//     from './world/services-plan.js';
//   - SERVICE_POSTS are Citizens posts verbatim ({role,x,y,z,yaw,hours,exit,
//     way?,path?,speed?,pose?,seat?,roof?,extra?} plus id/site/kind, which
//     Citizens ignores). Feed them through postsNear: yield [`svc:${p.id}`, p].
//     They supplement, and are offset from, the civic posts land-build.js
//     already puts in front of each building. Bounded: <=5 per service site.
//   - SERVICE_POINTS are interaction prompts: {id,site,kind,x,y,z,yaw,radius,
//     label}. kind: desk|board|cells|bell|muster|reception|pharmacy|depot|
//     weighbridge|slum-chai|slum-water|slum-notice|slum-giver|slum-hall.
//     Show the nearest point within its radius; yaw faces the thing itself.
//   - SERVICE_PROPS: {id,site,kind,shape,x,y,z,yaw,w,h,d,hue,detail,solid,
//     text?,bg?,fg?,stage?,x2?,y2?,z2?}. y is the absolute centre height.
//     shape: box|cyl|sphere|cone|torus|flat|sign|rod. detail 0 = core,
//     1 = small dressing (thin it with the picture setting). stage is set
//     only on SLUM_UPGRADES (0..5): show when slumStage >= stage.
//   - auditServices() returns [] when every placement is clear; tests assert
//     that, and serviceCounts() for the bounded totals.
import { CIVIC, PLACES, POOR, inside, plotsIn, roadAt } from './atlas.js';
import { groundHeight, standing } from './layout.js';
import { THANAS, out, siteAt } from './sites.js';
import { HOUSE, YARD } from './thana-plan.js';
import { FIRE, HOSPITAL } from './civic-plan.js';
import { WARDS, STATIONS, POSTS, front } from './wards.js';
import { hash2 } from '../core/math.js';

const H = HOUSE, TAU = Math.PI * 2;
const sites = [], props = [], posts = [], points = [];
let seq = 0;
const nid = (site, kind) => `${site}:${kind}:${seq++}`;

/** One prop. y is absolute (centre). detail 1 = small dressing. */
function prop(site, kind, shape, x, y, z, yaw, w, h, d, hue, o = {}) {
  const p = { id: nid(site, kind), site, kind, shape, x, y, z, yaw, w, h, d, hue, detail: o.detail ?? 0, solid: !!o.solid, ...o.extra };
  if (o.text) { p.text = o.text; p.bg = o.bg ?? '#20303c'; p.fg = o.fg ?? '#ffd98a'; }
  if (o.stage !== undefined) p.stage = o.stage;
  if (o.at) p.at = o.at; // [d,u] on a forecourt, for the door-path audit
  props.push(p); return p;
}
/** One Citizens post. kind: desk|idle|patrol|seat|queue|play (ours; Citizens ignores it). */
function post(site, role, kind, x, y, z, yaw, hours, o = {}) {
  const p = { id: nid(site, role), site, role, kind, x, y, z, yaw, hours, ...o };
  posts.push(p); return p;
}
function point(site, kind, x, y, z, yaw, radius, label) {
  const p = { id: `${site}:${kind}`, site, kind, x, y, z, yaw, radius, label };
  points.push(p); return p;
}
function site(id, kind, name, x, z, yaw, reach, o = {}) {
  const s = { id, kind, name, x, z, yaw, reach, ...o };
  sites.push(s); return s;
}

// ------------------------------------------------------------------ police
// Local thana frame (thana-plan.js): house x -13.8..-1.9, lobby z -4.2..4.2 at
// floor H.f1, duty desk already modelled at x -9.4..-7.6, benches along the
// walls, stair hole x -13.65..-11.95. Yard x -1.6..14, gate at z 13.4 (x 2..6.5),
// guard box x 7..9.4 / z 10.3..12.8, car slots x 11.4. Cellar passage
// x -9.3..-7.1, cell doors in the z = +/-4.2 walls at x -8.2, floor H.b.
// Everything below sits in the free floor those leave.
for (const t of THANAS) {
  const id = t.id, base = standing(t), f = POSTS.find((q) => q.name === t.name);
  site(id, 'police', t.name, t.x, t.z, t.yaw, 260, { thana: t, front: f });
  const P = (lx, ly, lz) => { const q = out(t, lx, lz); return [q.x, base + ly, q.z]; };
  const yawX = t.yaw + Math.PI / 2, yawMX = t.yaw - Math.PI / 2; // facing local +x / -x
  // Lobby: boards on the bow wall either side of the door, desk-top dressing.
  prop(id, 'board', 'sign', ...P(-2.12, H.f1 + 1.75, 3.05), yawMX, 1.9, 0.95, 0.06, 0x24407a, { text: 'NOTICE BOARD', bg: '#1f3a78', fg: '#ffffff' });
  prop(id, 'board', 'sign', ...P(-2.12, H.f1 + 1.75, -3.05), yawMX, 1.9, 0.95, 0.06, 0x24407a, { text: 'DUTY ROSTER', bg: '#1f3a78', fg: '#ffffff' });
  prop(id, 'ledger', 'box', ...P(-9.0, H.f1 + 1.18, -1.25), yawX, 0.55, 0.16, 0.4, 0x8a2a22, { detail: 1 });
  prop(id, 'bell', 'cyl', ...P(-8.72, H.f1 + 1.17, 0.55), yawX, 0.16, 0.12, 0.16, 0xc8a83a, { detail: 1 });
  prop(id, 'phone', 'box', ...P(-9.12, H.f1 + 1.2, 1.55), yawX, 0.34, 0.2, 0.26, 0x22242a, { detail: 1 });
  prop(id, 'cooler', 'cyl', ...P(-3.05, H.f1 + 0.55, 3.55), yawX, 0.52, 1.1, 0.52, 0xd8e4e8, { detail: 1, solid: true });
  // Lock-up signage in the cellar passage, beside each cell door.
  prop(id, 'cells-sign', 'sign', ...P(-6.55, H.b + 2.05, 4.02), t.yaw + Math.PI, 1.5, 0.6, 0.06, 0x3a3f46, { text: 'CELLS 1-4', bg: '#2a2e38', fg: '#ffd98a' });
  prop(id, 'cells-sign', 'sign', ...P(-6.55, H.b + 2.05, -4.02), t.yaw, 1.5, 0.6, 0.06, 0x3a3f46, { text: 'CELLS 5-8', bg: '#2a2e38', fg: '#ffd98a' });
  // Yard: wanted board by the gate, flag pole, parade markings, bike rack.
  prop(id, 'board', 'sign', ...P(0.35, 1.55, 12.15), t.yaw + Math.PI, 2.0, 1.0, 0.08, 0x5a4632, { text: 'WANTED', bg: '#f0e6cc', fg: '#8a2a22', solid: true });
  for (const dx of [-0.85, 0.85]) prop(id, 'post', 'cyl', ...P(0.35 + dx, 0.55, 12.15), t.yaw, 0.09, 1.1, 0.09, 0x5a4632, { detail: 1 });
  prop(id, 'flagpole', 'cyl', ...P(1.7, 3.25, -8.6), t.yaw, 0.09, 6.5, 0.09, 0xb8bcc2, { solid: true });
  prop(id, 'flag', 'box', ...P(2.35, 6.05, -8.6), t.yaw, 1.25, 0.75, 0.04, 0x2a4a9a, { detail: 1 });
  for (const [lx, lz, w, d] of [[4, -4, 3.2, 0.16], [4, 0.4, 3.2, 0.16], [2.45, -1.8, 0.16, 4.4], [5.55, -1.8, 0.16, 4.4]])
    prop(id, 'marking', 'flat', ...P(lx, 0.035, lz), t.yaw, w, 0.03, d, 0xe8e4d4, { detail: 1 });
  prop(id, 'rack', 'box', ...P(5.3, 0.45, -11.7), t.yaw, 2.4, 0.9, 0.5, 0x6a7078, { detail: 1, solid: true });
  prop(id, 'seized', 'box', ...P(12.75, 0.55, 7.4), t.yaw + 0.2, 1.1, 1.1, 2.0, 0x7a7e72, { detail: 1, solid: true });
  // Posts: duty officer behind the desk, a yard patrol, the gate, a visitor.
  const door = out(t, 0.6, 0), wayIn = [out(t, -2.3, 0), out(t, -5.2, 0)];
  post(id, 'police', 'desk', ...P(-10.05, H.f1, 0.2), yawX, [0, 24], { roof: true, exit: door, way: wayIn });
  const beat = [[2.2, -6], [6.2, -6], [6.2, 6], [2.2, 6]].map(([lx, lz]) => { const q = out(t, lx, lz); return { x: q.x, z: q.z }; });
  post(id, 'police', 'patrol', beat[0].x, base, beat[0].z, t.yaw, [6, 22], { path: beat, speed: 0.85, exit: door });
  post(id, 'policewoman', 'idle', ...P(6.55, 0, 11.1), t.yaw, [0, 24], { exit: door });
  post(id, 'neighbour', 'seat', ...P(-2.82, H.f1 + 0.45, -2.85), yawX, [9, 17], { seat: true, bare: true, roof: true, exit: door, way: wayIn });
  // Prompts.
  point(id, 'desk', ...P(-7.2, H.f1, 0.2), yawMX, 2.6, 'Duty desk');
  point(id, 'board', ...P(-3.1, H.f1, 3.05), yawX, 2.2, 'Notice board');
  point(id, 'cells', ...P(-8.2, H.b, 2.6), t.yaw, 2.6, 'The lock-up');
}

// ------------------------------------------------- forecourt frame (civic)
// front.at(d, u): d metres out from the facade, u along it. The road edge is
// only ~3.4 m out at two hospitals, ~4.5 m at the fire brigades, ~7.5 m at
// the depot, so dressing hugs the facade (d <= 2.6) and markings stay flat.
// The door path |u| < 2.1, d < 3 stays clear of anything tall (audited).
function forecourt(f) {
  const g = (d, u) => { const q = f.at(d, u); return { x: q.x, z: q.z, y: groundHeight(q.x, q.z) }; };
  return {
    f, yaw: f.yaw,
    prop(siteId, kind, shape, d, u, dy, w, h, dep, hue, o = {}) {
      const q = g(d, u);
      return prop(siteId, kind, shape, q.x, q.y + dy, q.z, o.yaw ?? f.yaw, w, h, dep, hue, { ...o, at: [d, u] });
    },
    post(siteId, role, kind, d, u, yawOff, hours, o = {}) {
      const q = g(d, u), e = g(4.4, u * 0.5);
      return post(siteId, role, kind, q.x, q.y, q.z, f.yaw + yawOff, hours, { exit: { x: e.x, z: e.z }, ...o });
    },
    point(siteId, kind, d, u, radius, label) {
      const q = g(d, u);
      return point(siteId, kind, q.x, q.y, q.z, f.yaw + Math.PI, radius, label);
    },
    at: g,
  };
}
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// -------------------------------------------------------------------- fire
// Shutter bays at u -4.4 / 0 / 4.4 (4 m wide) on every face (land-build civic).
/** The stations with an inside: the desk, the bell and the crew are where the plan has them, and need no dressing on the pavement. */
function indoorsOf(f, kind, spots) {
  const t = f.hall, id = `${kind}-${slug(f.name)}`, y = standing(t) + 0.05, at = (r) => { const q = out(t, r.x, r.z); return [q.x, y, q.z]; }; site(id, kind, f.name, t.x, t.z, t.yaw, 260, { front: f });
  for (const [k, p, yaw, r, label] of spots) point(id, k, ...at(p), t.yaw + yaw, r, label); 
}
const roomOf = (P, n) => { const r = P.rooms.find((q) => q.n === n || q.t === n); return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, r }; };
for (const f of STATIONS.filter((q) => q.hall)) { const b = roomOf(FIRE, 'bays'), l = roomOf(FIRE, 'LOBBY'), T = roomOf(FIRE, 'TURNOUT'); indoorsOf(f, 'fire', [['bell', { x: b.r.x1 - 1.2, z: 3.4 }, Math.PI / 2, 2.6, 'Fire bell'], ['muster', { x: T.x + 1.6, z: T.z }, 0, 2.4, 'Crew muster'], ['board', { x: l.x, z: l.z + 0.6 }, Math.PI, 2.4, 'Duty board']]); }
for (const f of STATIONS.filter((q) => !q.hall)) {
  const id = `fire-${slug(f.name)}`, C = forecourt(f);
  site(id, 'fire', f.name, f.x, f.z, f.yaw, 260, { front: f });
  C.prop(id, 'hose-rack', 'box', 0.95, -7.9, 0.8, 1.9, 1.6, 0.55, 0x8a929c, { solid: true });
  for (let i = 0; i < 3; i++) C.prop(id, 'hose', 'torus', 1.28, -8.5 + i * 0.62, 1.05, 0.52, 0.52, 0.16, 0xd8c8a0, { detail: 1 });
  C.prop(id, 'board', 'sign', 0.3, -7.9, 2.45, 1.9, 0.7, 0.06, 0xb8261c, { text: 'DUTY BOARD', bg: '#b8261c', fg: '#ffffff' });
  C.prop(id, 'bell-post', 'cyl', 1.7, 7.7, 1.15, 0.12, 2.3, 0.12, 0x5a4632, { solid: true });
  C.prop(id, 'bell', 'cone', 1.7, 7.7, 2.05, 0.55, 0.6, 0.55, 0xc8a83a, {});
  C.prop(id, 'alarm', 'sphere', 0.42, 7.7, 3.3, 0.34, 0.34, 0.34, 0xff3a2a, {});
  C.prop(id, 'lockers', 'box', 0.62, 9.3, 0.95, 1.7, 1.9, 0.55, 0x7a2a22, { detail: 1, solid: true });
  C.prop(id, 'hydrant', 'cyl', 2.45, -8.7, 0.38, 0.34, 0.76, 0.34, 0xc0281e, { detail: 1, solid: true });
  for (const u of [-6.55, -2.25, 2.25, 6.55]) C.prop(id, 'bay-marking', 'flat', 1.65, u, 0.03, 0.18, 0.03, 2.7, 0xf0c040, {});
  for (const u of [-3.3, -1.1, 1.1, 3.3]) C.prop(id, 'muster-mark', 'flat', 2.65, u, 0.03, 0.55, 0.03, 0.55, 0xe8e4d4, { detail: 1 });
  const beat = [[2.65, -8], [2.65, 8]].map(([d, u]) => { const q = C.at(d, u); return { x: q.x, z: q.z }; });
  C.post(id, 'fireman', 'idle', 2.65, -1.1, 0, [7, 19], {});
  C.post(id, 'fireman', 'idle', 2.65, 1.1, 0, [19, 7], {});
  C.post(id, 'fireman', 'patrol', 2.65, -8, Math.PI / 2, [6, 22], { path: beat, speed: 0.8, extra: true });
  C.point(id, 'bell', 1.7, 7.7, 2.4, 'Fire bell');
  C.point(id, 'muster', 2.65, 0, 3.0, 'Crew muster');
  C.point(id, 'board', 1.5, -7.9, 2.4, 'Duty board');
}

// ---------------------------------------------------------------- hospital
// Porch door at u 0 (glass 3.4 wide, pillars u +/-2.9). Reception to one side,
// pharmacy window the other end, stretchers in the ambulance bay.
for (const f of WARDS.filter((q) => q.hall)) { const r = roomOf(HOSPITAL, 'reception'), p = roomOf(HOSPITAL, 'PHARMACY'), e = roomOf(HOSPITAL, 'EMERGENCY DOCTOR'); indoorsOf(f, 'hospital', [['reception', { x: r.x, z: r.z + 0.6 }, Math.PI, 2.6, 'Reception'], ['pharmacy', { x: p.x, z: p.r.z1 - 2.2 }, Math.PI, 2.4, 'Pharmacy'], ['reception', { x: e.x, z: e.r.z0 - 1.2 }, 0, 2.2, 'Emergency']]); points.at(-1).id += '2'; }
for (const f of WARDS.filter((q) => !q.hall)) {
  const id = `hospital-${slug(f.name)}`, C = forecourt(f);
  site(id, 'hospital', f.name, f.x, f.z, f.yaw, 260, { front: f });
  C.prop(id, 'reception-desk', 'box', 1.2, -4.7, 0.55, 2.3, 1.1, 0.8, 0xe8e8e2, { solid: true });
  C.prop(id, 'reception-sign', 'sign', 0.3, -4.7, 2.65, 2.4, 0.65, 0.06, 0x2f8a5a, { text: 'RECEPTION', bg: '#ffffff', fg: '#1f7a4a' });
  C.prop(id, 'pharmacy-sign', 'sign', 0.3, -8.1, 2.5, 2.1, 0.65, 0.06, 0x2f8a5a, { text: 'PHARMACY', bg: '#1f7a4a', fg: '#ffffff' });
  C.prop(id, 'pharmacy-counter', 'box', 0.72, -8.1, 0.5, 2.0, 1.0, 0.6, 0xd8dcd4, { solid: true });
  C.prop(id, 'cross-v', 'box', 0.34, -6.35, 2.5, 0.28, 0.95, 0.1, 0x2fbf71, { detail: 1 });
  C.prop(id, 'cross-h', 'box', 0.34, -6.35, 2.5, 0.95, 0.28, 0.1, 0x2fbf71, { detail: 1 });
  C.prop(id, 'board', 'sign', 0.3, 2.0, 1.95, 1.45, 0.8, 0.06, 0xe8e8e2, { text: 'OPD TIMINGS', bg: '#ffffff', fg: '#1f7a4a' });
  for (const u of [5.0, 7.25]) { // stretchers waiting in the bay
    C.prop(id, 'stretcher', 'box', 1.35, u, 0.62, 2.1, 0.16, 0.85, 0x9aa4ac, { solid: true });
    C.prop(id, 'mattress', 'box', 1.35, u, 0.78, 2.0, 0.16, 0.78, 0xf2f4f0, { detail: 1 });
    C.prop(id, 'pillow', 'box', 1.35, u - 0.78, 0.92, 0.45, 0.14, 0.6, 0xe4ecec, { detail: 1 });
    for (const du of [-0.85, 0.85]) C.prop(id, 'stretcher-leg', 'box', 1.35, u + du, 0.28, 0.08, 0.56, 0.7, 0x6a7078, { detail: 1 });
  }
  C.prop(id, 'iv-stand', 'cyl', 2.15, 6.1, 1.0, 0.06, 2.0, 0.06, 0xb8bcc2, { detail: 1 });
  C.prop(id, 'iv-bag', 'box', 2.15, 6.1, 1.82, 0.22, 0.34, 0.07, 0xdceef2, { detail: 1 });
  for (const [d, u, w, dep] of [[0.45, 6.1, 5.4, 0.18], [3.0, 6.1, 5.4, 0.18], [1.72, 3.45, 0.18, 2.7], [1.72, 8.75, 0.18, 2.7]])
    C.prop(id, 'bay-marking', 'flat', d, u, 0.03, w, 0.03, dep, 0x2fbf71, {});
  C.prop(id, 'bay-cross-v', 'flat', 2.45, 6.1, 0.035, 0.3, 0.03, 0.95, 0xffffff, { detail: 1 });
  C.prop(id, 'bay-cross-h', 'flat', 2.45, 6.1, 0.035, 0.95, 0.03, 0.3, 0xffffff, { detail: 1 });
  for (const u of [3.85, -6.6]) {
    C.prop(id, 'bench', 'box', u > 0 ? 1.05 : 1.95, u, 0.46, 2.2, 0.12, 0.55, 0x7a5a38, { solid: true });
    C.prop(id, 'bench-back', 'box', u > 0 ? 0.78 : 2.22, u, 0.82, 2.2, 0.55, 0.09, 0x7a5a38, { detail: 1 });
  }
  C.prop(id, 'wheelchair', 'box', 1.95, -3.15, 0.45, 0.62, 0.9, 0.62, 0x3a4a5a, { detail: 1, solid: true });
  for (const du of [-0.34, 0.34]) C.prop(id, 'wheel', 'torus', 1.95, -3.15 + du, 0.32, 0.62, 0.62, 0.07, 0x2a2e38, { detail: 1, yaw: f.yaw + Math.PI / 2 });
  for (let i = 0; i < 3; i++) C.prop(id, 'oxygen', 'cyl', 0.62, 8.85 + (i % 2) * 0.34, 0.62, 0.3, 1.24, 0.3, 0x2a6a4a, { detail: 1, solid: i === 0 });
  const beat = [[2.5, -6], [2.5, 2.5]].map(([d, u]) => { const q = C.at(d, u); return { x: q.x, z: q.z }; });
  C.post(id, 'nurse', 'desk', 0.5, -4.7, 0, [8, 20], {});
  C.post(id, 'doctor', 'patrol', 2.5, -6, Math.PI / 2, [8, 20], { path: beat, speed: 0.75 });
  C.post(id, 'nurse', 'idle', 2.35, 6.1, Math.PI, [7, 19], { extra: true });
  C.post(id, 'granny', 'seat', 1.05, 3.45, 0, [9, 16], { seat: true, bare: true, extra: true });
  C.post(id, 'lady', 'seat', 1.05, 4.25, 0, [9, 17], { seat: true, bare: true, extra: true });
  C.point(id, 'reception', 2.1, -4.7, 2.6, 'Reception');
  C.point(id, 'pharmacy', 1.6, -8.1, 2.4, 'Pharmacy window');
  C.point(id, 'board', 1.4, 2.0, 2.2, 'OPD timings');
}

// ------------------------------------------------------------------- waste
// The one garbage department: deep forecourt (road ~7.5 m out), shutter bays
// at u -4.4 / 0 / 4.4, room for truck bays, bin stacks and a weighbridge.
{
  const f = front(CIVIC.find((q) => q.kind === 'waste')), id = 'waste-garbage-department', C = forecourt(f);
  site(id, 'waste', f.name, f.x, f.z, f.yaw, 280, { front: f });
  for (const [i, u] of [-4.4, 0, 4.4].entries())
    C.prop(id, 'bay-sign', 'sign', 0.32, u, 4.0, 1.7, 0.55, 0.06, 0x4a7a34, { text: `BAY ${i + 1}`, bg: '#2f5a24', fg: '#ffffff' });
  for (const u of [-6.55, -2.25, 2.25, 6.55]) C.prop(id, 'bay-marking', 'flat', 3.4, u, 0.03, 0.2, 0.03, 6.2, 0xf0c040, {});
  C.prop(id, 'weighbridge', 'flat', 4.3, 0, 0.06, 3.1, 0.1, 4.8, 0x4a4e52, { solid: false });
  for (const u of [-1.65, 1.65]) C.prop(id, 'weigh-edge', 'flat', 4.3, u, 0.09, 0.16, 0.05, 4.8, 0xf0c040, { detail: 1 });
  C.prop(id, 'office', 'box', 2.3, -14.6, 1.3, 2.6, 2.6, 2.4, 0xd8dcc8, { solid: true });
  C.prop(id, 'office-roof', 'box', 2.3, -14.6, 2.72, 3.0, 0.16, 2.8, 0x4a7a34, { detail: 1 });
  C.prop(id, 'office-sign', 'sign', 3.56, -14.6, 2.15, 2.5, 0.55, 0.06, 0x4a7a34, { text: 'WEIGHBRIDGE', bg: '#2f5a24', fg: '#ffffff' });
  C.prop(id, 'office-window', 'flat', 3.53, -14.6, 1.45, 1.5, 0.9, 0.05, 0x32505c, { detail: 1, yaw: f.yaw });
  C.prop(id, 'route-board', 'sign', 0.32, -8.3, 2.1, 2.6, 1.1, 0.06, 0x4a7a34, { text: 'ROUTES', bg: '#2f5a24', fg: '#ffffff' });
  for (const [u, d] of [[-11, 2.1], [-9.6, 2.1], [-8.2, 2.1], [9.2, 2.5], [10.6, 2.5], [12, 2.5]]) {
    C.prop(id, 'bin', 'box', d, u, 0.55, 1.15, 1.1, 0.95, 0x3a7a34, { solid: true });
    C.prop(id, 'bin-lid', 'box', d, u, 1.14, 1.22, 0.09, 1.02, 0x2f5a24, { detail: 1 });
  }
  C.prop(id, 'bin-stack', 'box', 2.1, -9.6, 1.68, 1.05, 1.0, 0.88, 0x4a8a3a, { detail: 1 });
  C.prop(id, 'skip', 'box', 3.4, 14.8, 0.75, 3.6, 1.5, 1.9, 0x6a7a3a, { solid: true });
  for (let i = 0; i < 5; i++) C.prop(id, 'sack', 'sphere', 1.35 + (i % 2) * 0.55, 6.9 + i * 0.62, 0.34, 0.72, 0.62, 0.72, [0xc8b890, 0xa8b898, 0xb8a888][i % 3], { detail: 1 });
  C.prop(id, 'handcart', 'box', 4.8, -12.6, 0.62, 1.5, 0.75, 1.0, 0x8a6a4a, { detail: 1, solid: true, yaw: f.yaw + 0.5 });
  C.prop(id, 'standpipe', 'cyl', 1.1, 12.2, 0.5, 0.14, 1.0, 0.14, 0x8a929c, { detail: 1 });
  const beat = [[5.6, -10], [5.6, 10]].map(([d, u]) => { const q = C.at(d, u); return { x: q.x, z: q.z }; });
  C.post(id, 'clerk', 'idle', 4.1, -14.6, 0, [6, 14], {});
  C.post(id, 'binman', 'patrol', 5.6, -10, Math.PI / 2, [5, 13], { path: beat, speed: 0.85 });
  C.post(id, 'sweeper', 'idle', 3.4, -9.6, 0, [5, 11], { pose: 'sweep' });
  C.post(id, 'binman', 'idle', 4.3, 2.7, -Math.PI / 2, [6, 18], { extra: true });
  C.post(id, 'driver', 'idle', 6.0, 7.2, Math.PI, [6, 18], { extra: true });
  C.point(id, 'depot', 2.2, -8.3, 2.8, 'Route board');
  C.point(id, 'weighbridge', 4.3, 3.1, 3.0, 'Weighbridge office');
}

// ---------------------------------------------------------------- Lal Basti
// Polygon POOR (atlas.js), centre ~(3030,-1580), 80 shack plots and a road
// through it. Anchors are found, not guessed: a deterministic spiral search
// for ground inside the polygon, off the road, clear of every plot and of
// the Surya temple site, and spread from the anchors already chosen.
export const SLUM_CENTRE = { x: 3030, z: -1580 };
const chosen = [];
function inPlot(x, z, m) {
  for (let i = Math.floor((x - 32) / 40); i <= Math.floor((x + 32) / 40); i++)
    for (let j = Math.floor((z - 32) / 40); j <= Math.floor((z + 32) / 40); j++)
      for (const q of plotsIn(i, j)) {
        const dx = x - q.x, dz = z - q.z;
        if (Math.abs(dx) > 42 || Math.abs(dz) > 42) continue;
        const c = Math.cos(q.yaw), s = Math.sin(q.yaw);
        if (Math.abs(dx * c - dz * s) < q.w / 2 + m && Math.abs(dx * s + dz * c) < q.d / 2 + m) return true;
      }
  return false;
}
/** Nearest clear spot to (x,z): inside Lal Basti, roadGap >= gap, r clear of plots. */
function findSpot(x, z, r = 2, gap = 2.2, spread = 9, margin = 0) {
  for (let rad = 0; rad <= 72; rad += 2) {
    const n = Math.max(1, rad * 2);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, X = x + Math.sin(a) * rad, Z = z + Math.cos(a) * rad;
      if (!inside(POOR, X, Z) || roadAt(X, Z).gap < gap || inPlot(X, Z, r) || siteAt(X, Z, 3)) continue;
      // A big footprint must fit whole: corners inside the basti and off the road.
      if (margin && [[margin, 0], [-margin, 0], [0, margin], [0, -margin]].some(([dx, dz]) =>
        !inside(POOR, X + dx, Z + dz) || roadAt(X + dx, Z + dz).gap < 0.3)) continue;
      if (chosen.some((q) => Math.hypot(q.x - X, q.z - Z) < spread)) continue;
      const s = { x: X, z: Z, y: groundHeight(X, Z) };
      chosen.push(s); return s;
    }
  }
  const s = { x, z, y: groundHeight(x, z) }; chosen.push(s); return s; // audit will say so
}
const SLUM_ID = 'lal-basti';
site(SLUM_ID, 'slum', 'Lal Basti', SLUM_CENTRE.x, SLUM_CENTRE.z, 0, 360, { polygon: POOR });
const S = (kind, shape, at, dy, yaw, w, h, d, hue, o = {}) =>
  prop(SLUM_ID, kind, shape, at.x, at.y + dy, at.z, yaw, w, h, d, hue, o);
const off = (at, dx, dz) => ({ x: at.x + dx, z: at.z + dz, y: groundHeight(at.x + dx, at.z + dz) });

// Chai stall: counter, canopy on poles, kettle, crates, a bench for regulars.
const chai = findSpot(3012, -1562, 3), chaiYaw = hash2(15, 1, 7) * TAU;
S('chai-counter', 'box', chai, 0.55, chaiYaw, 2.6, 1.1, 1.0, 0x8a5a34, { solid: true });
S('chai-canopy', 'box', chai, 2.42, chaiYaw, 3.4, 0.09, 2.2, 0xe08a1c, {});
S('chai-sign', 'sign', off(chai, Math.sin(chaiYaw) * 0.62, Math.cos(chaiYaw) * 0.62), 1.78, chaiYaw, 2.2, 0.55, 0.06, 0xe08a1c, { text: 'CHAI', bg: '#7a3a12', fg: '#ffd98a' });
for (const [a, b] of [[-1.55, -0.95], [1.55, -0.95], [-1.55, 0.95], [1.55, 0.95]])
  S('pole', 'cyl', off(chai, a * Math.cos(chaiYaw) + b * Math.sin(chaiYaw), -a * Math.sin(chaiYaw) + b * Math.cos(chaiYaw)), 1.2, 0, 0.07, 2.4, 0.07, 0x6a4a2c, { detail: 1 });
S('kettle', 'cyl', off(chai, 0.7, 0.1), 1.28, 0, 0.42, 0.36, 0.42, 0xb8bcc2, { detail: 1 });
S('crate', 'box', off(chai, -1.9, 0.7), 0.3, chaiYaw + 0.4, 0.62, 0.6, 0.62, 0xa87a4a, { detail: 1, solid: true });
S('bench', 'box', off(chai, Math.sin(chaiYaw) * 2.1, Math.cos(chaiYaw) * 2.1), 0.46, chaiYaw, 2.2, 0.12, 0.55, 0x7a5a38, { solid: true });

// Water point and the tanker spot beside the road through the basti.
const water = findSpot(3052, -1602, 3.4);
S('standpipe', 'cyl', water, 0.55, 0, 0.16, 1.1, 0.16, 0x3a7a9a, { solid: true });
S('tap-bar', 'box', water, 1.02, 0.6, 1.5, 0.1, 0.12, 0x3a7a9a, { detail: 1 });
for (let i = 0; i < 4; i++) {
  const a = i * 1.7 + 0.4;
  S('pot', 'cyl', off(water, Math.sin(a) * 1.15, Math.cos(a) * 1.15), 0.3, 0, 0.46, 0.6, 0.46, [0xc86a3a, 0x3a7a9a, 0xd8d4c8, 0xc86a3a][i], { detail: 1 });
}
S('water-sign', 'sign', off(water, 0, -1.7), 1.6, 0, 1.9, 0.55, 0.06, 0x3a7a9a, { text: 'PAANI', bg: '#1c4a66', fg: '#ffffff' });
const tanker = findSpot(3028, -1546, 2.6, 0.4, 12); // by the road, not on it
S('tanker-marking', 'flat', tanker, 0.035, 0.5, 2.7, 0.03, 6.4, 0x3a7a9a, {});
S('tanker-sign', 'sign', off(tanker, 2.2, 0), 1.5, Math.PI / 2, 2.3, 0.55, 0.06, 0x3a7a9a, { text: 'WATER TANKER', bg: '#1c4a66', fg: '#ffffff' });

// Community corner: a low platform, charpais, and the notice wall.
const corner = findSpot(3026, -1596, 5.2, 2.2, 13, 4.6);
S('platform', 'box', corner, 0.1, 0.3, 6.4, 0.2, 6.4, 0xb8a888, {});
for (const [dx, dz, yaw] of [[-1.9, 1.2, 0.4], [1.9, 1.4, -0.3], [0, -2.1, 1.7]])
  S('charpai', 'box', off(corner, dx, dz), 0.42, yaw, 1.9, 0.14, 0.95, 0xc8b890, { detail: 1, solid: true });
const notice = off(corner, 0, -4.6);
S('notice-wall', 'box', notice, 1.15, 0.3, 4.2, 2.3, 0.28, 0xd8cdb8, { solid: true });
S('notice-sign', 'sign', off(notice, Math.sin(0.3) * 0.2, Math.cos(0.3) * 0.2), 2.62, 0.3, 3.2, 0.6, 0.06, 0xb8453a, { text: 'LAL BASTI', bg: '#8a2a22', fg: '#ffe9a8' });
for (let i = 0; i < 6; i++)
  S('poster', 'flat', off(notice, -1.6 + (i % 3) * 1.6, 0.19), 0.85 + Math.floor(i / 3) * 0.95, 0.3, 0.85, 0.8, 0.04,
    [0xe85a4a, 0xf0c040, 0x3a9ad0, 0x4ab87a, 0xd05aa0, 0xf08a3a][i], { detail: 1 });

// Festival strings between poles round the corner and the chai stall.
const stringEnds = [];
for (const [a, b] of [[corner, chai], [corner, water], [chai, notice]]) {
  const ax = a.x, az = a.z, bx = b.x, bz = b.z, len = Math.hypot(bx - ax, bz - az);
  if (len > 46) continue;
  const wire = prop(SLUM_ID, 'string-wire', 'rod', ax, a.y + 4.6, az, 0, 0.03, 0.03, 0.03, 0x2a2e38, { detail: 1 });
  wire.x2 = bx; wire.y2 = b.y + 4.6; wire.z2 = bz; wire.sag = Math.min(1.6, len * 0.045);
  stringEnds.push([a, b]);
  const n = Math.floor(len / 1.35);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    prop(SLUM_ID, 'bulb', 'sphere', x, a.y + 4.6 - Math.sin(t * Math.PI) * wire.sag - 0.16, z, 0, 0.17, 0.22, 0.17,
      [0xffd98a, 0xff8a6a, 0x8ad0ff, 0xa8ffa8, 0xffa8d8][i % 5], { detail: 1 });
  }
}

// Upgrades, one group per arc beat (stage = beat index: 0 sign arch, 1 water tank, 2 lane lights,
// 3 notice board already stands, 4 painted walls, 5 hall and paved lanes).
const up = (kind, shape, at, dy, yaw, w, h, d, hue, stage, o = {}) => S(kind, shape, at, dy, yaw, w, h, d, hue, { ...o, stage });
// 0: the water tank on its stand.
const tank = findSpot(3068, -1642, 3.6, 2.2, 9, 2.2);
for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]])
  up('tank-leg', 'cyl', off(tank, a, b), 1.5, 0, 0.14, 3.0, 0.14, 0x6a7078, 1, { detail: 1 });
up('water-tank', 'cyl', tank, 4.05, 0, 3.1, 2.1, 3.1, 0x2a6a8a, 1, { solid: true });
up('tank-lid', 'cone', tank, 5.35, 0, 3.3, 0.55, 3.3, 0x1c4a66, 1, { detail: 1 });
up('tank-sign', 'sign', off(tank, 0, 1.62), 4.05, 0, 2.2, 0.6, 0.06, 0x2a6a8a, 1, { text: 'PAANI', bg: '#1c4a66', fg: '#ffffff' });
up('tank-pipe', 'cyl', off(tank, 1.7, 0), 1.6, 0, 0.12, 3.2, 0.12, 0x8a929c, 1, { detail: 1 });
// 1: street lights.
const lampSpots = [[2982, -1602], [3082, -1542], [3046, -1496], [2996, -1682]].map(([x, z]) => findSpot(x, z, 1.1, 1.6, 10));
for (const at of lampSpots) {
  up('lamp-post', 'cyl', at, 2.3, 0, 0.11, 4.6, 0.11, 0x3a4458, 2, { solid: true });
  up('lamp-head', 'sphere', at, 4.72, 0, 0.42, 0.42, 0.42, 0xffe9a8, 2, {});
  up('lamp-arm', 'box', off(at, 0.55, 0), 4.55, Math.PI / 2, 1.15, 0.08, 0.08, 0x3a4458, 2, { detail: 1 });
}
// 2: painted wall panels.
const paintSpots = [[2964, -1562], [3096, -1568], [3018, -1478], [3120, -1506], [2952, -1652], [3062, -1702]]
  .map(([x, z]) => findSpot(x, z, 1.6, 1.8, 10));
paintSpots.forEach((at, i) => {
  const yaw = hash2(15, 20 + i, 7) * TAU;
  up('painted-panel', 'box', at, 1.15, yaw, 2.9, 2.3, 0.18, [0xe85a4a, 0x3a9ad0, 0xf0c040, 0x4ab87a, 0xd05aa0, 0xf08a3a][i], 4, { solid: true });
  up('panel-band', 'box', at, 2.02, yaw, 2.9, 0.34, 0.22, 0xf2efe6, 4, { detail: 1 });
});
// 3: community hall sign, platform and benches.
const hall = findSpot(3006, -1668, 5.4, 2.2, 13, 4.4);
up('hall-platform', 'box', hall, 0.12, 0.2, 8.4, 0.24, 6.8, 0xc8bca4, 5, {});
for (const dx of [-3.4, 3.4]) up('hall-post', 'cyl', off(hall, dx, -3.1), 1.9, 0, 0.13, 3.8, 0.13, 0x5a4632, 5, { solid: true });
up('hall-sign', 'sign', off(hall, 0, -3.1), 3.55, 0.2, 6.4, 0.95, 0.08, 0x2f8a5a, 5, { text: 'COMMUNITY HALL', bg: '#1f7a4a', fg: '#ffffff' });
for (const [dx, dz] of [[-2.2, 0.6], [2.2, 0.6], [-2.2, 2.4], [2.2, 2.4]])
  up('hall-bench', 'box', off(hall, dx, dz), 0.5, 0.2, 2.4, 0.12, 0.55, 0x7a5a38, 5, { detail: 1, solid: true });
// 4: paved lane strips.
const laneSpots = [[2992, -1528], [3076, -1618], [3038, -1568], [2978, -1638]].map(([x, z]) => findSpot(x, z, 2.4, 1.2, 11));
laneSpots.forEach((at, i) => {
  const yaw = hash2(15, 40 + i, 7) * TAU;
  up('paved-lane', 'flat', at, 0.045, yaw, 2.3, 0.07, 8.6, 0x9a948a, 5, {});
  up('lane-edge', 'flat', at, 0.06, yaw, 2.5, 0.05, 0.24, 0xe8e4d4, 5, { detail: 1 });
});
// 5: the entrance arch and two more lamps — the basti with its name up.
const arch = findSpot(2958, -1596, 2.6, 1.4, 12, 3.2);
for (const dx of [-2.7, 2.7]) up('arch-post', 'cyl', off(arch, dx, 0), 2.1, 0, 0.16, 4.2, 0.16, 0xb8453a, 5, { solid: true });
up('arch-sign', 'sign', arch, 4.35, 0.4, 6.2, 0.95, 0.08, 0xb8453a, 0, { text: 'LAL BASTI', bg: '#8a2a22', fg: '#ffe9a8' });
for (const [x, z] of [[3112, -1592], [3022, -1722]]) {
  const at = findSpot(x, z, 1.1, 1.6, 10);
  up('lamp-post', 'cyl', at, 2.3, 0, 0.11, 4.6, 0.11, 0x3a4458, 0, { solid: true });
  up('lamp-head', 'sphere', at, 4.72, 0, 0.42, 0.42, 0.42, 0xffe9a8, 0, {});
}

// Slum posts: the stall, the water queue, the corner, children, a sweeper.
post(SLUM_ID, 'vendor', 'idle', chai.x - Math.sin(chaiYaw) * 1.05, chai.y, chai.z - Math.cos(chaiYaw) * 1.05, chaiYaw, [6, 22], { pose: 'sell', exit: { x: chai.x + 14, z: chai.z } });
post(SLUM_ID, 'lady', 'queue', water.x + 1.9, water.y, water.z + 0.6, -Math.PI / 2, [5, 11], { exit: { x: water.x + 14, z: water.z } });
post(SLUM_ID, 'lady', 'queue', water.x + 2.9, water.y, water.z - 0.7, -Math.PI / 2 + 0.4, [5, 11], { extra: true, exit: { x: water.x + 14, z: water.z } });
post(SLUM_ID, 'neighbour', 'seat', corner.x - 1.9, corner.y + 0.5, corner.z + 1.2, 0.4, [7, 20], { seat: true, bare: true, exit: { x: corner.x + 14, z: corner.z } });
post(SLUM_ID, 'granny', 'seat', corner.x + 1.9, corner.y + 0.5, corner.z + 1.4, -0.3, [8, 19], { seat: true, bare: true, extra: true, exit: { x: corner.x + 14, z: corner.z } });
post(SLUM_ID, 'boy', 'play', corner.x + 3.4, corner.y, corner.z - 2.6, 0, [8, 19], { play: 2.3, bare: true, exit: { x: corner.x + 14, z: corner.z } });
post(SLUM_ID, 'girl', 'play', corner.x - 3.6, corner.y, corner.z - 2.2, 0, [8, 19], { play: 2.1, bare: true, extra: true, exit: { x: corner.x + 14, z: corner.z } });
post(SLUM_ID, 'sweeper', 'patrol', chai.x, chai.y, chai.z + 4, 0, [5, 11], { pose: 'sweep', speed: 0.6, exit: { x: chai.x + 14, z: chai.z }, path: [chai, water, corner, notice].map((q) => ({ x: q.x + 3.5, z: q.z + 3.5 })) });
post(SLUM_ID, 'neighbour', 'idle', notice.x + Math.sin(0.3) * 1.6, notice.y, notice.z + Math.cos(0.3) * 1.6, 0.3 + Math.PI, [8, 20], { exit: { x: notice.x + 14, z: notice.z } });
post(SLUM_ID, 'binman', 'idle', tanker.x - 2.4, tanker.y, tanker.z + 1.5, Math.PI / 2, [6, 13], { extra: true, exit: { x: tanker.x + 14, z: tanker.z } });
point(SLUM_ID, 'slum-chai', chai.x + Math.sin(chaiYaw) * 1.7, chai.y, chai.z + Math.cos(chaiYaw) * 1.7, chaiYaw + Math.PI, 2.8, 'Chai stall');
point(SLUM_ID, 'slum-water', water.x + 1.6, water.y, water.z, -Math.PI / 2, 2.8, 'Water point');
point(SLUM_ID, 'slum-notice', notice.x + Math.sin(0.3) * 1.8, notice.y, notice.z + Math.cos(0.3) * 1.8, 0.3 + Math.PI, 2.8, 'Notice wall');
point(SLUM_ID, 'slum-giver', corner.x, corner.y, corner.z + 2.6, Math.PI, 3.2, 'Community corner');
point(SLUM_ID, 'slum-hall', hall.x, hall.y, hall.z - 1.6, Math.PI, 3.4, 'Community hall');

// ------------------------------------------------------------------ exports
export const SERVICE_SITES = sites;
export const SERVICE_PROPS = props;
export const SERVICE_POSTS = posts;
export const SERVICE_POINTS = points;
export const SLUM = {
  id: SLUM_ID, centre: SLUM_CENTRE, polygon: POOR,
  anchors: { chai, water, tanker, corner, notice, tank, hall, arch, lamps: lampSpots, panels: paintSpots, lanes: laneSpots },
  props: props.filter((p) => p.site === SLUM_ID),
  posts: posts.filter((p) => p.site === SLUM_ID),
  points: points.filter((p) => p.site === SLUM_ID),
};
export const SLUM_UPGRADES = props.filter((p) => p.stage !== undefined);
export const serviceSite = (id) => sites.find((s) => s.id === id) ?? null;
/** Nearest interaction point within its own radius, or null. */
export function nearestServicePoint(x, z) {
  let best = null, bd = Infinity;
  for (const p of points) { const d = Math.hypot(p.x - x, p.z - z); if (d < p.radius && d < bd) { bd = d; best = p; } }
  return best;
}
export function serviceCounts() {
  const by = {};
  for (const s of sites) by[s.id] = {
    kind: s.kind, name: s.name,
    props: props.filter((p) => p.site === s.id).length,
    core: props.filter((p) => p.site === s.id && !p.detail).length,
    posts: posts.filter((p) => p.site === s.id).length,
    points: points.filter((p) => p.site === s.id).length,
  };
  return {
    sites: sites.length, props: props.length, posts: posts.length, points: points.length,
    upgrades: [0, 1, 2, 3, 4, 5].map((n) => SLUM_UPGRADES.filter((p) => p.stage === n).length),
    by,
  };
}
/**
 * Placement audit for tests: [] when clean. Forecourt props must keep off the
 * road (gap > 0.15, flat markings and wall signs excepted) and out of the
 * door path; slum props must stay inside Lal Basti and off the road (the
 * tanker marking and lane strips may sit at its edge); thana props are
 * inside a walled plot by construction and are checked against its bounds.
 */
export function auditServices() {
  const bad = [];
  for (const p of props) {
    const s = serviceSite(p.site);
    if (s.kind === 'police') {
      const t = s.thana, dx = p.x - t.x, dz = p.z - t.z;
      const lx = dx * t.c - dz * t.s, lz = dx * t.s + dz * t.c;
      if (lx < HOUSE.x0 - 0.4 || lx > YARD.x1 + 0.4 || lz < YARD.z0 - 0.4 || lz > YARD.z1 + 0.4)
        bad.push(`${p.id} outside thana plot (${lx.toFixed(1)},${lz.toFixed(1)})`);
      continue;
    }
    if (s.kind === 'slum') {
      if (!inside(POOR, p.x, p.z)) bad.push(`${p.id} outside Lal Basti`);
      const edge = ['tanker-marking', 'paved-lane', 'lane-edge', 'string-wire', 'bulb'].includes(p.kind);
      if (!edge && roadAt(p.x, p.z).gap < 0.3) bad.push(`${p.id} on a road (gap ${roadAt(p.x, p.z).gap.toFixed(2)})`);
      continue;
    }
    if (p.at) {
      const [d, u] = p.at;
      if (Math.abs(u) < 2.1 && d < 3 && p.h > 0.3 && p.shape !== 'sign') bad.push(`${p.id} in the door path (d ${d}, u ${u})`);
      if (p.shape !== 'flat' && p.shape !== 'sign' && roadAt(p.x, p.z).gap < 0.15)
        bad.push(`${p.id} on a road (gap ${roadAt(p.x, p.z).gap.toFixed(2)})`);
    }
  }
  for (const p of posts) if (!p.role || !p.hours) bad.push(`${p.id} post missing role/hours`);
  return bad;
}
void PLACES;
