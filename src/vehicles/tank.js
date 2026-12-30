// Mahish, the buffalo: four tracks and two barrels, sand-white with red. The shape is made in Blender (scripts/blender/base.py). It drives
// like a slow car that nothing can stop; its turret looks where he looks.
import * as THREE from 'three';
import { clamp, wrapAngle } from '../core/math.js';
import { fetchShape, shapeOf } from './bikes.js';
import { SEATS, place, vehicleMaterials } from './models.js';
import { SPEC } from './vehicle.js';

const FLAT = /glass|visor|lamp|red|led/;
SPEC.mahish = { name: 'Mahish', wheels: 4, tank: true, army: true, shut: true, mud: true, discs: [[2.9, 1.75], [1.1, 1.95], [-1, 1.95], [-2.9, 1.8]], low: 0.7, high: 2.9, climb: 0.7, base: 4.7, track: 3.6, accel: 3.6, brake: 9, top: 13, reverse: 6, steer: 0.95, grip: 14, slide: 5, exit: [3.1, 5.2], reach: [5.2, 3.4], boxes: [[2.9, 1.7, 2.1], [1.1, 1.95, 2.9], [-1, 1.95, 3], [-2.9, 1.7, 2.2]] };
SEATS.mahish = { hip: [0, 1.2, 0], helm: [0, 1.4, 0.6], tilt: 0.7, feet: [0.8, 0.8] };
SPEC.oont = { name: 'Oont', wheels: 4, army: true, cargo: true, mud: true, discs: [[2.9, 1.15], [1, 1.2], [-1, 1.2], [-3.2, 1.2]], low: 0.5, high: 3.2, climb: 0.4, base: 5.6, track: 2, accel: 4.4, brake: 8, top: 24, reverse: 6, steer: 0.62, grip: 9, slide: 3, exit: [1.9, 5], reach: [4.8, 2.3], boxes: [[2.9, 1.1, 2.7], [1, 1.15, 3], [-1, 1.15, 3.1], [-3.2, 1.15, 3.1]] };
SEATS.oont = { hip: [0.5, 1.62, 1.95], helm: [0.5, 1.92, 2.5], tilt: 0.5, feet: [1.3, 2.7] };
/** The parts of something out of the base file. */
export function basePart(group, name, both = true) { const M = vehicleMaterials(), S = shapeOf('base'); for (const [mat, geo] of S[name] ?? []) { const o = new THREE.Mesh(geo, M[mat]); o.castShadow = both && !FLAT.test(mat); o.receiveShadow = mat !== 'glass'; if (mat === 'glass') o.renderOrder = 3; group.add(o); } return group; }
export function mahish() {
  const root = new THREE.Group(), body = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group(), turret = place(new THREE.Group(), 0, 2.02, -0.2), gun = place(new THREE.Group(), 0, 0.52, 1.6); far.visible = false; root.name = 'mahish'; root.add(body); body.add(near, far, turret); turret.add(gun);
  const model = { root, body, wheels: [], helm: new THREE.Group(), turnSteer: 1, turret, gun, ready: false, close: true }; const fill = () => { basePart(near, 'mahish-body'); basePart(far, 'mahish-body_lo'); basePart(turret, 'mahish-turret'); basePart(gun, 'mahish-gun'); model.ready = true; root.updateMatrixWorld(true); }; model.detail = (d) => { const c = d < (model.close ? 90 : 80); if (c === model.close || !model.ready) return; model.close = c; near.visible = c; far.visible = !c; };
  if (shapeOf('base')) fill(); else fetchShape('base').then(fill).catch(() => {}); return model;
}
/** Oont, the camel: an army truck. Six wheels; the front two steer. */
export const AXLES = [[1, 2.9], [1, -1.9], [1, -3.4]];
export function oont() {
  const root = new THREE.Group(), body = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group(), wheels = []; root.name = 'oont'; root.add(body); body.add(near, far); far.visible = false; for (const [x, z] of AXLES) for (const s of [1, -1]) { const h = place(new THREE.Group(), s * x, 0.56, z), t = new THREE.Group(); if (s < 0) h.scale.x = -1; h.add(t); h.userData = { front: z > 0, tyre: t, side: 1 }; root.add(h); wheels.push(h); }
  const model = { root, body, wheels, helm: new THREE.Group(), turnSteer: 1, ready: false, close: true }, fill = () => { basePart(near, 'truck-body'); basePart(far, 'truck-body_lo'); for (const h of wheels) basePart(h.userData.tyre, 'truck-wheel'); model.ready = true; root.updateMatrixWorld(true); }; model.detail = (d) => { const c = d < (model.close ? 90 : 80); if (c === model.close || !model.ready) return; model.close = c; near.visible = c; far.visible = !c; };
  if (shapeOf('base')) fill(); else fetchShape('base').then(fill).catch(() => {}); return model;
}
/** The turret turns after his eyes, at its own pace. yaw, pitch: where he looks. */
export function train(v, dt, yaw, pitch) { const t = v.model.turret, g = v.model.gun, d = wrapAngle(yaw - v.yaw - t.rotation.y); t.rotation.y = wrapAngle(t.rotation.y + clamp(d, -1.3 * dt, 1.3 * dt)); g.rotation.x = clamp(g.rotation.x + clamp(-pitch - g.rotation.x, -0.7 * dt, 0.7 * dt), -0.42, 0.14); g.position.z = 1.6 - (v.kick = Math.max(0, (v.kick ?? 0) - dt * 2.2)) * 0.45; return Math.abs(d); }
const TIP = new THREE.Vector3(), WAY = new THREE.Vector3();
/** The mouth of one barrel, and which way it looks. */
export function muzzle(v, side) { v.model.root.updateMatrixWorld(true); const g = v.model.gun; return { at: g.localToWorld(TIP.set(side * 0.26, 0, 5)).clone(), way: WAY.set(0, 0, 1).transformDirection(g.matrixWorld).clone() }; }
