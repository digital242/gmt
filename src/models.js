// What was built in Blender (blender/models.py), unpacked. Every corner knows its colour, how rough and how metallic it is, whether it takes
// the colour of its car or shirt, whether it glows, and how much of the sky it sees: that last one was path traced in Blender.
import * as THREE from 'three';
const shelf = new Map(), lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const glow = { value: 0.15 };
export async function loadModels(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`The models could not be loaded (${r.status})`); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n;
  for (const [name, h] of Object.entries(H)) { const V = new DataView(b, base + h.at, h.n * 20), p = new Float32Array(h.n * 3), q = new Int8Array(h.n * 4), c = new Float32Array(h.n * 3), m = new Uint8Array(h.n * 4), a = new Uint8Array(h.n * 4); for (let i = 0; i < h.n; i++) { const o = i * 20; for (let k = 0; k < 3; k++) { p[i * 3 + k] = (V.getInt16(o + k * 2, true) / 32767) * h.s; q[i * 4 + k] = V.getInt8(o + 8 + k); c[i * 3 + k] = lin[V.getUint8(o + 12 + k)]; } a[i * 4] = V.getUint8(o + 15); for (let k = 0; k < 4; k++) m[i * 4 + k] = V.getUint8(o + 16 + k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(m, 4, true)); g.setAttribute('aSky', new THREE.BufferAttribute(a, 4, true)); const at = base + h.at + h.n * 20, L = h.wide ? new Uint32Array(b.slice(at, at + h.i * 4)) : new Uint16Array(b.slice(at, at + h.i * 2)); g.setIndex(new THREE.BufferAttribute(L, 1)); g.computeBoundingSphere(); shelf.set(name, g); }
  return shelf;
}
export const geo = (name) => { const g = shelf.get(name); if (!g) throw new Error(`No model called ${name}`); return g; };
/** The one material all of them share. */
export function surface(more = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...more }); m.onBeforeCompile = (s) => { s.uniforms.uGlow = glow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; attribute vec4 aSky; varying vec4 vSurf; varying float vSky;').replace('#include <color_vertex>', '#include <color_vertex>\nvSurf = aSurf; vSky = aSky.x;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, aSurf.z);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurf; varying float vSky; uniform float uGlow;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSurf.w * uGlow * 6.0;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vSky; reflectedLight.directDiffuse *= 0.55 + 0.45 * vSky; reflectedLight.indirectSpecular *= mix(vSky, 1.0, 0.25);'); }; m.customProgramCacheKey = () => 'blender'; return m;
}
export const common = surface(), leafy = surface({ side: THREE.DoubleSide });
export const piece = (name, material = common) => { const o = new THREE.Mesh(geo(name), material); o.castShadow = o.receiveShadow = true; return o; };
/** Many of the same thing. */
export function many(name, n, material = common, tint = false) { const o = new THREE.InstancedMesh(geo(name), material, n); o.castShadow = o.receiveShadow = true; if (tint) { const c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) o.setColorAt(i, c); } return o; }
