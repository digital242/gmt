// Loads people in the background and hands out copies. The game never waits for one: whoever has arrived can appear.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { lamplit } from '../world/lamplight.js';
import { lite } from '../core/lite.js';
import { lighten } from './lighten.js';
import { sew } from './badge.js';
import { Cloth, clothsFor } from './cloth.js';
import { Rig } from './rig.js';
import { Face, enliven, summon } from './face.js';
import { asEye, asHair, asSkin, gaze } from './flesh.js';

// Embedded pictures load as ordinary images, because hosts with a strict security policy refuse to fetch blob: addresses.
const cache = new Map(), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'plain-images' }; });
export function load(name) {
  // One dropped fetch must not lose a person for the whole visit: try twice, and if both fail
  // forget the failure so whoever asks next can try again (the bikes already worked this way).
  if (!cache.has(name)) cache.set(name, (async () => { try { return await once(name); } catch { await new Promise((r) => setTimeout(r, 600)); return once(name); } })().catch((e) => { cache.delete(name); throw e; }));
  return cache.get(name);
}
function once(name) {
  return loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`).then(async (g) => {
    if (lite.on) { const L = []; g.scene.traverse((o) => { if (o.isMesh) L.push(o); }); for (const o of L) o.geometry = await lighten(o.geometry, lite.people); }
    g.scene.traverse((o) => {
      if (!o.isMesh) return; const old = o.material;
      if (old.name === 'hair') { o.material = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(o.material, old); }
      if (old.name === 'skin') asSkin(o.material, !!old.map); if (old.name === 'eye') asEye(o.material); if (old.name === 'hair') asHair(o.material, !!old.map);
      if (old.map) old.map.anisotropy = 4; lamplit(o.material); o.material.defines = { ...o.material.defines, PERSON: '' }; o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.7); else o.frustumCulled = false; /* whoever is behind the camera is not drawn */
    });
    await summon(); gaze(g.scene, enliven(g.scene)); return name.startsWith('suit_') ? sew(g.scene) : g.scene;
  });
}
/** A file as it is, for whoever wants only its shapes. */
export const raw = (name) => loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`);
/** His own head and hands on one body, and the clothes from the shop on the same bones. */
const SHAPE = /(_fit|_buff)?$/;
export async function dressed(name) {
  const shape = SHAPE.exec(name)[0], [bare, clothes] = await Promise.all([load(`bare${shape}`), load(name)]), s = clone(bare); attach(s, clone(clothes)); return s;
}
/** Move the skin of `from` onto the bones of `to`: the two were made on the same skeleton. Returns what was added. */
export function attach(to, from) {
  const bones = {}, added = []; to.traverse((o) => { if (o.isBone) bones[o.name] = o; }); from.updateMatrixWorld(true); const list = []; from.traverse((o) => { if (o.isSkinnedMesh) list.push(o); }); for (const o of list) { const k = o.skeleton, to0 = new THREE.Skeleton(k.bones.map((b) => bones[b.name]), k.boneInverses); o.removeFromParent(); o.bind(to0, o.bindMatrix); to.add(o); added.push(o); } return added;
}
export async function person(name) { await summon(); const s = name.startsWith('wear_') ? await dressed(name) : clone(await load(name)), root = new THREE.Group(); root.name = name; root.userData.person = true; root.add(s); const face = new Face(root, name.startsWith('wear_') ? (await load(`bare${SHAPE.exec(name)[0]}`)).userData.face : (await load(name)).userData.face, lamplit), rig = new Rig(s); const hooded = name.startsWith('wear_hunter'); if (hooded) s.traverse((o) => { if (o.isMesh && /hair/.test(o.material.name)) o.visible = false; }); return { name, root, rig, face, hooded, cloth: clothsFor(name).map((c) => new Cloth(rig, c, name)) }; }
