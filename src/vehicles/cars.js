// The cars that scripts/blender/cars.py makes: each exists at once, and its shape arrives a moment later from its own file.
import * as THREE from 'three';
import { cleave } from './door.js';
import { dress, fetchShape, shapeOf } from './bikes.js';
import { CARS } from './car-data.js';
import { lite } from '../core/lite.js';
import { BODIES, GIFTS, SPORTS, STREET } from './car-plan.js';
import { SEATS, Sculpt, build, lettering, place, vehicleMaterials } from './models.js';
import { nameOf } from './names.js';
import { wear } from './emblem.js';

/** How near one must be for every part of it to be drawn. */
const CLOSE = lite.on ? lite.near.car : 9, file = (id) => `car_${id}`;
/** The four formula cars share one file. */
const FORMULA = new Set(SPORTS.filter((q) => q.solo).map((q) => q.id)), picked = new Map();
const shapeOfCar = (id) => { if (!FORMULA.has(id)) return shapeOf(file(id)); const F = shapeOf('formula'); if (F && !picked.has(id)) picked.set(id, Object.fromEntries(Object.entries(F).filter(([k]) => k.startsWith(`${id}-`)).map(([k, v]) => [k.slice(id.length + 1), v]))); return picked.get(id); };
export const fetchCar = (id) => (FORMULA.has(id) ? fetchShape('formula').then(() => shapeOfCar(id)) : fetchShape(file(id))), carHere = (id) => !!shapeOfCar(id);
/** Which body a kind of car has. */
export const bodyOf = (kind) => BODIES[kind]?.car ?? (CARS[kind] ? kind : null);
const steering = (R) => { const s = new Sculpt(); s.ring('dark', [0, 0, 0], R, 0.015, 0x17171a, 28); for (const a of [0.1, Math.PI - 0.1, -Math.PI / 2]) s.rod('chrome', [0, 0, 0.02], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.011, 0x4a4a4e, 6); s.rod('dark', [0, 0, -0.01], [0, 0, 0.06], 0.045, 0x1a1a1c, 12); return build(s); };
/** Black and white: the doors, the pillars and the roof stay white, everything else is black, and the wheels are plain dark steel. */
const suits = new Map();
function livery(id, node, list, skin) {
  const taxi = skin === 'taxi', key = `${id} ${node} ${skin}`; if (suits.has(key)) return suits.get(key); const D = CARS[id], z1 = D.Z[0] - D.R - 0.13, z0 = D.Z[1] + D.R + 0.1, dark = (g, k) => { const q = g.clone(), c = q.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= k; return q; };
  const out = (list ?? []).map(([mat, g]) => {
    if (node.startsWith('wheel')) return [mat, mat === 'paint' && !taxi ? dark(g, 0.12) : g]; if (mat !== 'coat') return [mat, g]; const names = Object.keys(g.attributes).filter((n) => ['position', 'normal', 'color'].includes(n)), A = ['position', ...names.filter((n) => n !== 'position')].map((n) => [n, g.attributes[n]]), n = g.index?.count ?? A[0][1].count, V = []; for (let i = 0; i < n; i++) { const j = g.index ? g.index.getX(i) : i, r = []; for (const [, a] of A) for (let k = 0; k < 3; k++) r.push(a.getComponent(j, k)); V.push(r); }
    let [white, black] = [V, []]; for (const f of taxi ? [(p) => p[1] - D.high + 0.17] : [(p) => p[2] - z0, (p) => z1 - p[2], (p) => p[1] - 0.3]) { const [a, b] = cleave(white, f); white = a; black.push(...b); } const at = A.findIndex(([k]) => k === 'color') * 3; for (const p of black) for (let k = 0; k < 3; k++) p[at + k] *= 0.012; if (taxi) for (const p of white) { p[at + 1] *= 0.5; p[at + 2] *= 0.03; p[at] *= 0.95; } const all = [...white, ...black], q = new THREE.BufferGeometry(); A.forEach(([name], i) => { const F = new Float32Array(all.length * 3); all.forEach((p, u) => { for (let k = 0; k < 3; k++) F[u * 3 + k] = p[i * 3 + k]; }); q.setAttribute(name, new THREE.BufferAttribute(F, 3)); }); q.setIndex(Array.from({ length: all.length }, (_, i) => i)); return [mat, q]; }); suits.set(key, out); return out;
}
/** One car. coat: its colour. lo: true for the light one alone, and white, so that a street full of them can be dyed. */
export function makeCar(id, coat, { lo = null, plate = null, name = '', skin = null } = {}) {
  const D = CARS[id], root = new THREE.Group(), body = new THREE.Group(), wheels = []; root.name = name || id; root.add(body);
  for (const [z, front] of [[D.Z[0], true], [D.Z[1], false]]) for (const s of [1, -1]) { const hub = new THREE.Group(), tyre = new THREE.Group(); hub.position.set(s * D.track, D.R, z); tyre.rotation.order = 'YXZ'; if (s < 0) tyre.rotation.y = Math.PI; hub.add(tyre); hub.userData = { front, side: s, tyre }; root.add(hub); wheels.push(hub); }
  let front = null; const near = [], far = [], model = { root, body, wheels, helm: new THREE.Group(), turnSteer: 4, id, close: true, ready: false };
  const tag = skin ? `${file(id)} ${skin}` : file(id), put = (q, L, keep) => { dress(body, tag, `body${L}`, skin ? livery(id, `body${L}`, q[`body${L}`], skin) : q[`body${L}`], coat, keep); for (const h of wheels) dress(h.userData.tyre, tag, `wheel${L}`, skin ? livery(id, `wheel${L}`, q[`wheel${L}`], skin) : q[`wheel${L}`], coat, keep); };
  const fill = (q) => { if (lo !== true) put(q, '', near); if (lo === null) wear(id, id, D, near, body, near, front); put(q, '_lo', far); if (lo === null) for (const o of far) o.visible = false; model.ready = true; const c = model.close; model.close = true; if (!c) model.detail(99); root.updateMatrixWorld(true); };
  /** d: how far away the eye is. */
  model.detail = (d) => { const c = d < (model.close ? CLOSE + 2 : CLOSE); if (lo !== null || c === model.close || !model.ready) return; model.close = c; for (const o of near) o.visible = c; for (const o of far) o.visible = !c; };
  const S = SEATS[id], col = place(new THREE.Group(), ...S.helm, 0, S.tilt); if (lo === null) { model.helm = steering(D.high < 1.05 ? 0.13 : 0.17); col.add(model.helm); body.add(col); }
  if (plate && D.plate) for (const [q, w, h, turn] of [[D.plate, 0.42, 0.1, Math.PI], [D.fplate, 0.42, 0.1, 0]]) if (q) { const o = place(lettering(plate, w, h, '#17120c', '#e9e4d4'), 0, q[0], q[1] + (turn ? -0.004 : 0.004), turn, q[2] ?? 0); o.userData.plate = { w, h }; if (!turn) front = o; body.add(o); }
  const q = shapeOfCar(id); if (q) fill(q); else fetchCar(id).then(fill).catch(() => {}); return model;
}
for (const [id, D] of Object.entries(CARS)) { const [x, y0, z] = D.hip, y = D.high < 1.2 && D.high > 1.05 ? y0 - 0.13 : y0; SEATS[id] = { hip: [x, y, z], helm: D.helm, tilt: D.high < 1.3 ? 0.36 : 0.5, feet: D.feet }; SEATS[`${id} beside`] = { hip: [-x, y, z], feet: D.feet }; }
for (const [kind, { car }] of Object.entries(BODIES)) { SEATS[kind] = SEATS[car]; SEATS[`${kind} beside`] = SEATS[`${car} beside`]; }
const number = (kind, k) => `KH ${1000 + ((k * 137 + kind.length * 911) % 8999)}`, glow = (c) => new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.18), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
/** What makes a car a taxi, or the police. */
function badge(m, kind, lo = false) {
  const H = CARS[bodyOf(kind)].high, z = -0.3, b = new Sculpt(); if (kind === 'taxi' || kind === 'vilayati') { const f = kind === 'taxi' ? 0.36 : 0.5, y = H - 0.05; b.block('paint', -0.19, y, f - 0.06, 0.19, y + 0.13, f + 0.05, kind === 'taxi' ? 0x101114 : 0xf0a818); m.body.add(build(b), place(lettering('TAXI', 0.33, 0.1, kind === 'taxi' ? '#f0c040' : '#101114'), 0, y + 0.07, f + 0.055), place(lettering('TAXI', 0.33, 0.1, kind === 'taxi' ? '#f0c040' : '#101114'), 0, y + 0.07, f - 0.065, Math.PI)); }
  if (kind === 'police') { const M = vehicleMaterials(), kit = () => { for (const [mat, geo] of shapeOf('rescue')[`patrol-body${lo ? '_lo' : ''}`] ?? []) { const o = new THREE.Mesh(geo, M[mat]); o.castShadow = mat !== 'lamp'; o.receiveShadow = true; m.body.add(o); } }; if (shapeOf('rescue')) kit(); else fetchShape('rescue').then(kit).catch(() => {}); }
  if (kind === 'taxi') for (const e of [1, -1]) m.body.add(place(lettering(number(kind, 0).replace('KH', 'DT'), 0.34, 0.07, '#f0c040'), e * 0.7385, 0.66, 0.2, (e * Math.PI) / 2));
  if (kind === 'police') {
    for (const e of [1, -1]) m.body.add(place(lettering('POLICE', 1.32, 0.3, '#101114'), e * 0.945, 0.72, 0.02, (e * Math.PI) / 2, -0.06), place(lettering('112', 0.3, 0.13, '#f4f4f0'), e * 0.93, 0.8, -1.72, (e * Math.PI) / 2)); m.body.add(place(lettering('POLICE', 0.62, 0.13, '#f4f4f0'), 0, 0.9, -2.115, Math.PI));
    m.body.userData.lights = [0xff2a20, 0x2a5aff].map((h, i) => { const o = place(glow(h), i ? -0.36 : 0.36, 1.57, -0.26); o.visible = false; m.body.add(o); return o; });
  }
  return m;
}
const one = (kind, k, coats) => { const id = bodyOf(kind); return badge(makeCar(id, coats[k % coats.length], { name: nameOf(kind), plate: number(kind, k), skin: kind === 'police' ? kind : null }), kind); };
export const DRIVEN = Object.fromEntries([...Object.entries(BODIES).map(([kind, q]) => [kind, (k = 0) => one(kind, k, q.coats)]), ...STREET.map((q) => [q.id, (k = 0) => one(q.id, k, q.coats)]), ...[...SPORTS, ...GIFTS].map((q) => [q.id, () => makeCar(q.id, q.coat, { name: q.name, plate: number(q.id, 7) })])]);
/** For the traffic: the light one, white where it is painted. */
export const inTraffic = (kind) => badge(makeCar(bodyOf(kind), null, { lo: true, skin: kind === 'police' ? kind : null }), kind, true);
