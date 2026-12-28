// The cars that scripts/blender/cars.py makes: each exists at once, and its shape arrives a moment later from its own file.
import * as THREE from 'three';
import { dress, fetchShape, shapeOf } from './bikes.js';
import { CARS } from './car-data.js';
import { lite } from '../core/lite.js';
import { BODIES, GIFTS, SPORTS, STREET } from './car-plan.js';
import { SEATS, Sculpt, build, lettering, place } from './models.js';
import { nameOf } from './names.js';
import { wear } from './emblem.js';

/** How near one must be for every part of it to be drawn. */
const CLOSE = lite.on ? lite.near.car : 9, file = (id) => `car_${id}`;
export const fetchCar = (id) => fetchShape(file(id)), carHere = (id) => !!shapeOf(file(id));
/** Which body a kind of car has. */
export const bodyOf = (kind) => BODIES[kind]?.car ?? (CARS[kind] ? kind : null);
const steering = (R) => { const s = new Sculpt(); s.ring('dark', [0, 0, 0], R, 0.015, 0x17171a, 28); for (const a of [0.1, Math.PI - 0.1, -Math.PI / 2]) s.rod('chrome', [0, 0, 0.02], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.011, 0x4a4a4e, 6); s.rod('dark', [0, 0, -0.01], [0, 0, 0.06], 0.045, 0x1a1a1c, 12); return build(s); };
/** One car. coat: its colour. lo: true for the light one alone, and white, so that a street full of them can be dyed. */
export function makeCar(id, coat, { lo = null, plate = null, name = '' } = {}) {
  const D = CARS[id], root = new THREE.Group(), body = new THREE.Group(), wheels = []; root.name = name || id; root.add(body);
  for (const [z, front] of [[D.Z[0], true], [D.Z[1], false]]) for (const s of [1, -1]) { const hub = new THREE.Group(), tyre = new THREE.Group(); hub.position.set(s * D.track, D.R, z); tyre.rotation.order = 'YXZ'; if (s < 0) tyre.rotation.y = Math.PI; hub.add(tyre); hub.userData = { front, side: s, tyre }; root.add(hub); wheels.push(hub); }
  let front = null; const near = [], far = [], model = { root, body, wheels, helm: new THREE.Group(), turnSteer: 4, id, close: true, ready: false };
  const put = (q, L, keep) => { dress(body, file(id), `body${L}`, q[`body${L}`], coat, keep); for (const h of wheels) dress(h.userData.tyre, file(id), `wheel${L}`, q[`wheel${L}`], coat, keep); };
  const fill = (q) => { if (lo !== true) put(q, '', near); if (lo === null) wear(id, id, D, near, body, near, front); put(q, '_lo', far); if (lo === null) for (const o of far) o.visible = false; model.ready = true; const c = model.close; model.close = true; if (!c) model.detail(99); root.updateMatrixWorld(true); };
  /** d: how far away the eye is. */
  model.detail = (d) => { const c = d < (model.close ? CLOSE + 2 : CLOSE); if (lo !== null || c === model.close || !model.ready) return; model.close = c; for (const o of near) o.visible = c; for (const o of far) o.visible = !c; };
  const S = SEATS[id], col = place(new THREE.Group(), ...S.helm, 0, S.tilt); if (lo === null) { model.helm = steering(D.high < 1.05 ? 0.13 : 0.17); col.add(model.helm); body.add(col); }
  if (plate && D.plate) for (const [q, w, h, turn] of [[D.plate, 0.42, 0.1, Math.PI], [D.fplate, 0.42, 0.1, 0]]) if (q) { const o = place(lettering(plate, w, h, '#17120c', '#e9e4d4'), 0, q[0], q[1] + (turn ? -0.004 : 0.004), turn, q[2] ?? 0); o.userData.plate = { w, h }; if (!turn) front = o; body.add(o); }
  const q = shapeOf(file(id)); if (q) fill(q); else fetchCar(id).then(fill).catch(() => {}); return model;
}
for (const [id, D] of Object.entries(CARS)) { const [x, y0, z] = D.hip, y = D.high < 1.2 && D.high > 1.05 ? y0 - 0.13 : y0; SEATS[id] = { hip: [x, y, z], helm: D.helm, tilt: D.high < 1.3 ? 0.36 : 0.5, feet: D.feet }; SEATS[`${id} beside`] = { hip: [-x, y, z], feet: D.feet }; }
for (const [kind, { car }] of Object.entries(BODIES)) { SEATS[kind] = SEATS[car]; SEATS[`${kind} beside`] = SEATS[`${car} beside`]; }
const number = (kind, k) => `KH ${1000 + ((k * 137 + kind.length * 911) % 8999)}`, glow = (c) => new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.18), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
/** What makes a car a taxi, or the police. */
function badge(m, kind) {
  const H = CARS[bodyOf(kind)].high, z = -0.3, b = new Sculpt(); if (kind === 'taxi') { b.block('paint', -0.24, H - 0.03, z - 0.09, 0.24, H + 0.13, z + 0.09, 0x17181a); m.body.add(build(b), place(lettering('TAXI', 0.4, 0.13, '#f0c040'), 0, H + 0.055, z + 0.094), place(lettering('TAXI', 0.4, 0.13, '#f0c040'), 0, H + 0.055, z - 0.094, Math.PI)); }
  if (kind === 'police') { b.block('dark', -0.56, H - 0.03, z - 0.13, 0.56, H + 0.04, z + 0.13, 0x141518); b.block('lamp', -0.54, H + 0.04, z - 0.11, -0.06, H + 0.14, z + 0.11, 0xff2a20); b.block('lamp', 0.06, H + 0.04, z - 0.11, 0.54, H + 0.14, z + 0.11, 0x2a5aff); m.body.add(build(b)); m.body.userData.lights = [0xff2a20, 0x2a5aff].map((h, i) => { const o = place(glow(h), i ? 0.3 : -0.3, H + 0.09, z); o.visible = false; m.body.add(o); return o; }); }
  return m;
}
const one = (kind, k, coats) => { const id = bodyOf(kind); return badge(makeCar(id, coats[k % coats.length], { name: nameOf(kind), plate: number(kind, k) }), kind); };
export const DRIVEN = Object.fromEntries([...Object.entries(BODIES).map(([kind, q]) => [kind, (k = 0) => one(kind, k, q.coats)]), ...STREET.map((q) => [q.id, (k = 0) => one(q.id, k, q.coats)]), ...[...SPORTS, ...GIFTS].map((q) => [q.id, () => makeCar(q.id, q.coat, { name: q.name, plate: number(q.id, 7) })])]);
/** For the traffic: the light one, white where it is painted. */
export const inTraffic = (kind) => badge(makeCar(bodyOf(kind), null, { lo: true }), kind);
