// The look of everything people fight with. The shapes are made in Blender (scripts/blender/arms.py) and arrive in one file. A gun is held
// at the top of its grip, which is where 0, 0, 0 is, and its barrel looks along +z; what is swung stands on its butt with its length up +y.
import * as THREE from 'three';
import { fetchShape, shapeOf } from '../vehicles/bikes.js';
import { vehicleMaterials } from '../vehicles/models.js';
import { TIPS } from './arms-data.js';

/** Fetch them all: called while the first minute goes by, so that nobody reaches for something that is not there yet. */
export const fetchArms = () => fetchShape('arms'), armsHere = () => !!shapeOf('arms');
const FLAT = /glass|visor|lamp|red|led/;
function fill(o, id, light) { const S = shapeOf('arms'), M = vehicleMaterials(); for (const [mat, geo] of S[`${id}-arm${light ? '_lo' : ''}`] ?? S[`${id}-arm`] ?? []) { const m = new THREE.Mesh(geo, M[mat]); m.castShadow = !FLAT.test(mat); m.receiveShadow = true; o.add(m); } }
/** A fresh copy. `tip` on it is where the shot comes out. light: the one with fewer parts, for walls and for other people's hands. */
export function makeArm(id, light = false) { const o = new THREE.Group(); o.name = id; o.rotation.order = 'YXZ'; if (TIPS[id]) o.tip = new THREE.Vector3(...TIPS[id]); if (armsHere()) fill(o, id, light); else fetchArms().then(() => fill(o, id, light)).catch(() => {}); return o; }
