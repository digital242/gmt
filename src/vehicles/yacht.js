// The Makara: 45 metres of folded black steel with the lamps lit inside. Her shape comes from scripts/blender/stealth.py.
import * as THREE from 'three';
import { dress, fetchShape, shapeOf } from './bikes.js';
import { SEATS, Sculpt, build, lettering, place } from './models.js';

/** The wheel stands on the roof, in the wind. y is measured from the water. */
const TOP = 11.95; SEATS.makara = { hip: [0, TOP + 0.6, -0.95], helm: [0, TOP + 0.96, -0.42], tilt: 0.6, feet: [TOP + 0.08, -0.32] }; SEATS['makara beside'] = { hip: [1, TOP + 0.6, -0.95], feet: [TOP + 0.08, -0.32] };
export function makeYacht() {
  const root = new THREE.Group(), body = new THREE.Group(), near = [], far = [], model = { root, body, wheels: [], helm: new THREE.Group(), turnSteer: 2.4, id: 'makara', close: true, ready: false }; root.name = 'Makara'; root.add(body);
  const s = new Sculpt(); s.ring('dark', [0, 0, 0], 0.19, 0.016, 0x101113, 26); for (const a of [0.1, Math.PI - 0.1, -Math.PI / 2]) s.rod('chrome', [0, 0, 0.02], [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0], 0.011, 0x5a5c60, 6); model.helm.add(build(s)); const col = place(new THREE.Group(), ...SEATS.makara.helm, 0, 0.6), post = new Sculpt(); post.rod('dark', [0, TOP, -0.1], [0, TOP + 0.94, -0.36], 0.05, 0x141518, 8); col.add(model.helm); body.add(col, build(post));
  for (const q of [1, -1]) body.add(place(lettering('MAKARA', 3.4, 0.62, '#ffc98a'), q * 4.98, 2.1, -15.4, (q * Math.PI) / 2)); body.add(place(lettering('MAKARA', 3, 0.5, '#ffc98a'), 0, 0.98, -22.98, Math.PI));
  model.detail = (d) => { const c = d < (model.close ? 170 : 150); if (c === model.close || !model.ready) return; model.close = c; for (const o of near) o.visible = c; for (const o of far) o.visible = !c; };
  const fill = (q) => { dress(body, 'boat_makara', 'body', q.body, 0x0b0c0f, near); dress(body, 'boat_makara', 'body_lo', q.body_lo, 0x0b0c0f, far); for (const o of far) o.visible = false; model.ready = true; root.updateMatrixWorld(true); }; const q = shapeOf('boat_makara'); if (q) fill(q); else fetchShape('boat_makara').then(fill).catch(() => {}); return model;
}
