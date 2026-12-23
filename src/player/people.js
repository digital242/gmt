// Loads people in the background and hands out copies. The game never waits for one: whoever has arrived can appear.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { lamplit } from '../world/lamplight.js';
import { sew } from './badge.js';
import { Cloth, clothsFor } from './cloth.js';
import { Rig } from './rig.js';

// Embedded pictures load as ordinary images, because hosts with a strict security policy refuse to fetch blob: addresses.
const cache = new Map(), loader = new GLTFLoader().register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'plain-images' }; });
export function load(name) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`).then((g) => {
    g.scene.traverse((o) => {
      if (!o.isMesh) return; const old = o.material;
      if (old.name === 'hair') { o.material = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(o.material, old); Object.assign(o.material, { roughness: 0.6, specularIntensity: 0.12 }); if (old.map) { Object.assign(o.material, { roughness: 0.36, specularIntensity: 0.5 }); o.material.specularColor.setHex(0xffe0c4); o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= 0.05;\n#include <aomap_fragment>'); }; /* curls: the sun glints on them, the whole sky does not */ }; }
      if (old.map) old.map.anisotropy = 4; lamplit(o.material); o.material.defines = { ...o.material.defines, PERSON: '' }; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    });
    return name.startsWith('suit_') ? sew(g.scene) : g.scene;
  }));
  return cache.get(name);
}
export async function person(name) { const s = clone(await load(name)), root = new THREE.Group(); root.name = name; root.add(s); const rig = new Rig(s); return { name, root, rig, cloth: clothsFor(name).map((c) => new Cloth(rig, c, name)) }; }
