// The motorcycles, scooters and the quad that scripts/blender/bikes.py makes. A machine exists at once, with everything in its place;
// its shape arrives a moment later, from its own file. Several of a kind share one shape.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { BIKES } from './bike-data.js';
import { lite } from '../core/lite.js';
import { RIDES } from './machines.js';
import { SEATS, lettering, place, vehicleMaterials } from './models.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = new Map(), done = new Map();
const LINEAR = Uint16Array.from({ length: 256 }, (_, i) => Math.round(((i / 255) ** 2.2) * 65535));
/** The parts of one machine: for each place on it, what is made of what. */
function open(gltf) {
  const out = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (!o.isMesh) return; let name = o.name; for (let q = o; q; q = q.parent) if (/^(body|fork|front2?|rear|stand|wheel|cab|wall|top|helm|lounge|[a-z]+-[a-z0-9]+)(_lo)?$/.test(q.name)) name = q.name; const g = o.geometry, k = o.getWorldScale(new THREE.Vector3()).x, P = g.attributes.position, p = new Float32Array(P.count * 3), c = new Uint16Array(P.count * 3), C = g.attributes.color, raw = C.isInterleavedBufferAttribute ? C.data.array : C.array, step = C.isInterleavedBufferAttribute ? C.data.stride : C.itemSize, N = g.attributes.normal, n = new Int8Array(P.count * 3); for (let i = 0; i < P.count; i++) { p[i * 3] = P.getX(i) * k; p[i * 3 + 1] = P.getY(i) * k; p[i * 3 + 2] = P.getZ(i) * k; n[i * 3] = N.getX(i) * 127; n[i * 3 + 1] = N.getY(i) * 127; n[i * 3 + 2] = N.getZ(i) * 127; for (let q = 0; q < 3; q++) c[i * 3 + q] = LINEAR[raw[i * step + q]]; } const h = new THREE.BufferGeometry(); h.setIndex(g.index); h.setAttribute('position', new THREE.BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); h.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); h.computeBoundingSphere(); h.computeBoundingBox(); (out[name] ??= []).push([o.material.name, h]); }); return out;
}
/** Fetch a machine by its file. Asking twice costs nothing. */
export function fetchShape(id) { if (!files.has(id)) files.set(id, loader.loadAsync(`${import.meta.env.BASE_URL}models/${id}.glb`).then((g) => { const q = open(g); done.set(id, q); return q; }).catch((e) => { files.delete(id); throw e; })); return files.get(id); }
export const shapeOf = (id) => done.get(id), fetchBike = (id) => fetchShape(`bike_${id}`), here = (id) => done.has(`bike_${id}`);
/** The painted parts in the colour of this one. */
const dyed = new Map();
function dye(id, node, geo, coat) { const key = `${id} ${node} ${coat}`; if (dyed.has(key)) return dyed.get(key); const g = geo.clone(), c = g.attributes.color, k = new THREE.Color(coat), m = [k.r, k.g, k.b]; for (let i = 0; i < c.array.length; i++) c.array[i] *= m[i % 3]; dyed.set(key, g); return g; }
/** The same, from outside: q is what a mesh remembers of where it came from. */
export const dyedShape = (q, hex) => dye(q.id, q.node, q.geo, hex);
const FLATS = /glass|lamp|red|led/;
export function dress(group, id, node, list, coat, keep) { const M = vehicleMaterials(); for (const [mat, geo] of list ?? []) { const m = mat === 'coat' ? 'paint' : mat, o = new THREE.Mesh(mat === 'coat' && coat !== null ? dye(id, node, geo, coat) : geo, M[m]); o.userData.part = { id, node, geo, coat: mat === 'coat' }; o.castShadow = !FLATS.test(m); o.receiveShadow = m !== 'glass'; if (m === 'glass') o.renderOrder = 3; keep.push(o); group.add(o); } }
/** How near one must be for every bolt to be drawn. */
const CLOSE = lite.on ? lite.near.bike : 15;
/** One machine. coat: its colour, or null for bare white. lo: the light one, for a street full of them. */
export function makeMachine(id, coat, { lo = null, plate = null, name = '' } = {}) {
  const D = BIKES[id], root = new THREE.Group(), body = new THREE.Group(), head = place(new THREE.Group(), 0, D.head[0], D.head[1], 0, -D.rake), fork = new THREE.Group(), hold = place(new THREE.Group(), ...D.axle, 0, D.rake), front = new THREE.Group(), rear = place(new THREE.Group(), 0, D.R[1], D.Z[1]), stand = place(new THREE.Group(), ...D.stand); root.name = name || id; root.add(body); body.add(head, rear, stand); head.add(fork); let knuckles = null;
  if (D.quad) { knuckles = [1, -1].map((s) => { const k = place(new THREE.Group(), s * D.quad, D.R[0], D.Z[0]); k.add(new THREE.Group()); body.add(k); return k; }); } else { fork.add(hold); hold.add(front); }
  const near = [], far = [], model = { root, body, fork, front, rear, stand, knuckles, wheelAt: [[0, D.R[0], D.Z[0]], [0, D.R[1], D.Z[1]]], wheelR: D.R[1], id, close: true, ready: false };
  const put = (q, L, keep) => { for (const [g, n] of [[body, 'body'], [fork, 'fork'], [rear, 'rear'], [stand, 'stand'], ...(knuckles ? [[knuckles[0].children[0], 'front'], [knuckles[1].children[0], 'front2']] : [[front, 'front']])]) dress(g, `bike_${id}`, n + L, q[n + L], coat, keep); };
  const fill = (q) => { if (lo !== true) put(q, '', near); if (lo !== false) put(q, '_lo', far); if (lo === null) for (const o of far) o.visible = false; model.ready = true; root.updateMatrixWorld(true); };
  /** d: how far away the eye is. */
  model.detail = (d) => { const c = d < (model.close ? CLOSE + 3 : CLOSE); if (lo !== null || c === model.close || !model.ready) return; model.close = c; for (const o of near) o.visible = c; for (const o of far) o.visible = !c; };
  if (here(id)) fill(shapeOf(`bike_${id}`)); else fetchBike(id).then(fill).catch(() => {});
  if (plate && D.plate) { const o = place(lettering(plate, 0.175, 0.07, '#17120c', '#e9e4d4'), 0, D.plate[0], D.plate[1] - 0.003, Math.PI, D.plate[2]); o.userData.plate = { w: 0.175, h: 0.07 }; body.add(o); }; const [gx, gy, gz] = D.grip;
  model.grips = { L: [gx, gy, gz], R: [-gx, gy, gz] }; return model;
}
/** Where a rider sits on it, and somebody behind. */
export const seatOf = (id) => { const { hip, pegs } = BIKES[id]; return { hip, pegs }; };
export const behindOf = (id) => { const { hip, pegs } = BIKES[id]; return { hip: [0, hip[1] + 0.07, hip[2] - 0.33], pegs: [0.215, Math.max(0.36, pegs[1] + 0.05), Math.min(-0.36, pegs[2] - 0.34)] }; };
for (const [kind, id] of [['bike', 'bijlee'], ['super', 'baaz'], ['scooter', 'titli'], ...RIDES.map((q) => [q.id, q.id])]) { SEATS[kind] = seatOf(id); SEATS[kind === 'bike' ? 'behind' : `${kind} behind`] = behindOf(id); }
/** The Bijlee, a 350 single. */
export const makeBijlee = () => makeMachine('bijlee', 0x14130f, { name: 'Bijlee', plate: 'DHR 0350' });
export const MADE = Object.fromEntries(RIDES.map((q, i) => [q.id, (k = 0) => makeMachine(q.id, q.coats[k % q.coats.length], { name: q.name, plate: `KH ${8100 + i * 37 + k}` })]));
