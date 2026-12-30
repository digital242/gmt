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

// Embedded pictures load as ordinary images, because hosts with a strict security policy refuse to fetch blob: addresses.
const cache = new Map(), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'plain-images' }; });
export function load(name) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`).then(async (g) => {
    if (lite.on) { const L = []; g.scene.traverse((o) => { if (o.isMesh) L.push(o); }); for (const o of L) o.geometry = await lighten(o.geometry, lite.people); }
    g.scene.traverse((o) => {
      if (!o.isMesh) return; const old = o.material;
      if (old.name === 'hair') { o.material = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(o.material, old); Object.assign(o.material, { roughness: 0.6, specularIntensity: 0.12 }); if (old.map) { Object.assign(o.material, { roughness: 0.36, specularIntensity: 0.5 }); o.material.specularColor.setHex(0xffe0c4); o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= 0.05;\n#include <aomap_fragment>'); }; /* curls: the sun glints on them, the whole sky does not */ }; }
      if (old.name === 'skin') { o.material.roughness = 0.52; o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_SUN_LIGHTS > 0
        { float n = dot(normal, sunLights[0].direction), e = smoothstep(-0.38, 0.06, n) * (1.0 - smoothstep(0.02, 0.5, n)); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.3, 0.16) * sunLights[0].color * e * 0.05; }
        #endif`); }; o.material.customProgramCacheKey = () => 'skin'; } /* light goes a little way into skin, and comes out red */
      if (old.map) old.map.anisotropy = 4; lamplit(o.material); o.material.defines = { ...o.material.defines, PERSON: '' }; o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.7); else o.frustumCulled = false; /* whoever is behind the camera is not drawn */
    });
    await summon(); enliven(g.scene); return name.startsWith('suit_') ? sew(g.scene) : g.scene;
  }));
  return cache.get(name);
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
