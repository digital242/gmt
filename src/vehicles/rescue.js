// The ambulance and the fire engine. Their shapes come from Blender (scripts/blender/rescue.py); they drive like the heavy things they are.
import * as THREE from 'three';
import { fetchShape, shapeOf } from './bikes.js';
import { SEATS, lettering, place, vehicleMaterials } from './models.js';
import { SPEC } from './vehicle.js';

const FLAT = /glass|visor|lamp|red|led/, D = {
  ambulance: { R: 0.34, x: 0.85, Z: [1.46, -1.46], lights: [[0.38, 2.52, 0.42], [-0.38, 2.52, 0.42]], words: [['AMBULANCE', 1.7, 0.24, '#b81818', [0.985, 2.1, -0.9], Math.PI / 2], ['AMBULANCE', 1.7, 0.24, '#b81818', [-0.985, 2.1, -0.9], -Math.PI / 2], ['AMBULANCE', 1.0, 0.18, '#b81818', [0, 1.02, -2.53], Math.PI]] },
  damkal: { R: 0.48, x: 0.99, Z: [2.12, -1.73], lights: [[0.86, 2.68, 3.02], [-0.86, 2.68, 3.02]], words: [['FIRE BRIGADE', 2.0, 0.2, '#f6f0dc', [1.166, 1.36, -1.72], Math.PI / 2], ['FIRE BRIGADE', 2.0, 0.2, '#f6f0dc', [-1.166, 1.36, -1.72], -Math.PI / 2], ['FIRE', 0.9, 0.2, '#f6f0dc', [0, 1.36, 3.46], 0]] },
};
export const RESCUE = Object.keys(D);
SPEC.ambulance = { name: 'Jeevan', wheels: 4, discs: [[1.45, 0.92], [0.3, 0.97], [-0.7, 0.97], [-1.6, 0.92]], low: 0.4, high: 2.42, climb: 0.3, base: 2.92, track: 1.7, accel: 7, brake: 14, top: 24, reverse: 6, steer: 0.6, grip: 9.4, slide: 2.6, exit: [1.6, 3.3], reach: [3.1, 1.95], boxes: [[1.6, 0.88, 1.2], [0.4, 0.95, 2.42], [-0.7, 0.95, 2.42], [-1.6, 0.92, 2.42]] };
SPEC.damkal = { name: 'Damkal', wheels: 4, discs: [[2.35, 1.1], [0.9, 1.15], [-0.9, 1.15], [-2.35, 1.1]], low: 0.55, high: 2.9, climb: 0.4, base: 3.85, track: 1.98, accel: 5.4, brake: 10, top: 23, reverse: 5, steer: 0.62, grip: 9, slide: 3, exit: [1.9, 4.2], reach: [4.1, 2.2], boxes: [[2.35, 1.08, 2.5], [0.9, 1.13, 2.6], [-0.9, 1.13, 2.6], [-2.35, 1.08, 2.6]] };
SEATS.ambulance = { hip: [-0.44, 0.86, 0.62], helm: [-0.44, 1.12, 1.1], tilt: 0.55, feet: [0.52, 1.36] }; SEATS.damkal = { hip: [-0.55, 1.2, 2.42], helm: [-0.55, 1.5, 2.94], tilt: 0.7, feet: [0.8, 3.05] };
const glow = (c) => new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
/** lo: the light one, for the traffic. */
export function makeRescue(kind, lo = false) {
  const Q = D[kind], root = new THREE.Group(), body = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group(), wheels = []; root.name = kind; root.add(body); body.add(near, far); far.visible = lo; near.visible = !lo;
  for (const z of Q.Z) for (const s of [1, -1]) { const h = place(new THREE.Group(), s * Q.x, Q.R, z), t = new THREE.Group(); t.rotation.order = 'YXZ'; if (s < 0) t.rotation.y = Math.PI; h.add(t); h.userData = { front: z > 0, tyre: t, side: s }; root.add(h); wheels.push(h); }
  const model = { root, body, wheels, helm: new THREE.Group(), turnSteer: 2, ready: false, close: true }, put = (g, n) => { const M = vehicleMaterials(); for (const [mat, geo] of shapeOf('rescue')[n] ?? []) { const o = new THREE.Mesh(geo, M[mat]); o.castShadow = !FLAT.test(mat); o.receiveShadow = true; g.add(o); } };
  for (const [t, w, h, hex, at, yaw] of Q.words) body.add(place(lettering(t, w, h, hex), ...at, yaw)); body.userData.lights = lo ? null : Q.lights.map((at, i) => { const o = place(glow(i ? 0x2a5aff : 0xff2a20), ...at); o.visible = false; body.add(o); return o; });
  const fill = () => { if (!lo) put(near, `${kind}-body`); put(far, `${kind}-body_lo`); for (const h of wheels) put(h.userData.tyre, `${kind}-wheel${lo ? '_lo' : ''}`); model.ready = true; root.updateMatrixWorld(true); }; model.detail = (d) => { const c = d < (model.close ? 48 : 44); if (lo || c === model.close || !model.ready) return; model.close = c; near.visible = c; far.visible = !c; };
  if (shapeOf('rescue')) fill(); else fetchShape('rescue').then(fill).catch(() => {}); return model;
}
/** Red, blue, red, blue. */
export const flash = (v, on, t) => { const l = v.model?.body.userData.lights; if (!l) return; const k = Math.floor(t * 5 + (v.k ?? 0)) % 2; l[0].visible = on && k === 0; l[1].visible = on && k === 1; };
