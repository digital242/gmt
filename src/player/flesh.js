// What light does on skin, in an eye and along a hair. All three find out where they are from the shape before it moves, so nothing swims.
import * as THREE from 'three';

const REST = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float knobs(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`); };

/** Skin: fine relief wherever none is painted, an oily brow and nose, and light that goes a little way in and comes out red. */
export function asSkin(m, face) {
  m.roughness = 0.5; if (m.normalMap) m.normalScale.set(0.85, 0.85 * Math.sign(m.normalScale.y || 1)); m.onBeforeCompile = (s) => {
    REST(s); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float close = 1.0 - smoothstep(1.2, 5.0, length(vViewPosition)), blotch = knobs(vRest * 60.0), grain = close > 0.0 ? knobs(vRest * 900.0) * 0.6 + knobs(vRest * vec3(1700.0, 1500.0, 1700.0)) * 0.4 : 0.5; roughnessFactor += (blotch - 0.5) * 0.12 + (grain - 0.5) * 0.18 * close;
      ${face ? '{ vec2 f = vec2(vMapUv.x * 4.4 - 2.2, 1.0 - vMapUv.y * 2.9); float oil = exp(-f.x * f.x * 6.0 - (f.y + 0.3) * (f.y + 0.3) * 4.0) + 0.6 * exp(-f.x * f.x * 1.2 - (f.y - 0.55) * (f.y - 0.55) * 14.0) + 0.5 * exp(-(abs(f.x) - 1.2) * (abs(f.x) - 1.2) * 14.0 - (f.y + 0.32) * (f.y + 0.32) * 24.0), lips = exp(-f.x * f.x * 3.4 - (f.y + 1.05) * (f.y + 1.05) * 60.0); roughnessFactor -= 0.075 * min(oil, 1.0) + 0.14 * lips; float hairy = smoothstep(0.78, 0.4, dot(sampledDiffuseColor.rgb, vec3(1.0)) / max(0.02, dot(texture2D(map, vec2(0.02, 0.5)).rgb, vec3(1.0)))); roughnessFactor = mix(roughnessFactor, 0.95, hairy); }' : 'diffuseColor.rgb *= 1.0 + (blotch - 0.5) * vec3(0.08, 0.13, 0.14) + (grain - 0.5) * 0.09 * close;'}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${face ? '' : `if (close > 0.0) { float h = grain * 0.00016 * close; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec3 gr = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - gr); }`}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_SUN_LIGHTS > 0
      { vec3 g = normalize(vNormal) * faceDirection; float n = dot(g, sunLights[0].direction), e = smoothstep(-0.38, 0.06, n) * (1.0 - smoothstep(0.02, 0.5, n)); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.3, 0.16) * sunLights[0].color * e * 0.05; }
      #endif
      { float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0); reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * rim * 0.5; reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.05, 0.985, 0.965), 0.8); }`); };
  m.customProgramCacheKey = () => `skin${face}`;
}

/** An eye: a pupil, an iris of fine threads with a dark rim, a white that is not white, and the shade of the lids over it. */
export function asEye(m) {
  const u = { eyeAt: { value: new THREE.Vector4(0, 0, 0, 0) }, irisIs: { value: new THREE.Color(0x3a2210) } }; m.userData.eye = u; m.roughness = 0.07; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); REST(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 eyeAt; uniform vec3 irisIs;').replace('#include <color_fragment>', `#include <color_fragment>
      if (eyeAt.w > 0.0) { float sd = vRest.x < 0.0 ? -1.0 : 1.0; vec3 d = (vRest - vec3(sd * eyeAt.x, eyeAt.yz)) / eyeAt.w; float r = length(d.xy) / max(0.001, length(d)), a = atan(d.y, d.x), px = max(fwidth(r), 0.004), y = d.y;
        float threads = 0.55 + 0.45 * sin(a * 47.0 + 5.0 * knobs(vec3(a * 6.0, r * 9.0, sd))) * sin(a * 23.0 + r * 14.0), ring = smoothstep(0.17, 0.24, r) * (1.0 - smoothstep(0.24, 0.31, r)); vec3 iris = irisIs * (0.5 + 0.95 * threads * smoothstep(0.15, 0.36, r)) + irisIs * vec3(1.3, 1.0, 0.6) * ring * 0.55; iris *= mix(1.0, 0.16, smoothstep(0.34, 0.445, r)); iris *= 0.75 + 0.75 * smoothstep(0.35, -0.4, y);
        float vein = smoothstep(0.62, 0.8, knobs(vec3(d.xy * vec2(9.0, 34.0), sd * 3.0))) * smoothstep(0.5, 0.85, r); vec3 white = mix(vec3(0.60, 0.565, 0.53), vec3(0.50, 0.29, 0.24), clamp(smoothstep(0.58, 0.95, r) * 0.75 + vein * 0.35, 0.0, 1.0));
        vec3 c = mix(iris, white, smoothstep(0.435 - px, 0.465 + px, r)); c = mix(vec3(0.004), c, smoothstep(0.155 - px, 0.18 + px, r)); c *= mix(0.34, 1.0, smoothstep(0.42, 0.06, y)) * mix(0.62, 1.0, smoothstep(-0.46, -0.2, y)) * mix(0.55, 1.0, smoothstep(0.98, 0.62, abs(d.x))); diffuseColor.rgb = c; }`); };
  m.customProgramCacheKey = () => 'eye';
}
/** Tell the eyes of a head where they are, and what colour they were given. */
export function gaze(scene, face) {
  if (!face?.H) return; const { ex, ey, ez, R } = face.H; scene.traverse((o) => { const u = o.material?.userData.eye; if (!u || !o.geometry.attributes.color) return; u.eyeAt.value.set(ex, ey, ez, R); const P = o.geometry.attributes.position, C = o.geometry.attributes.color; let n = 0, r = 0, g = 0, b = 0;
    for (let i = 0; i < P.count; i++) { const q = Math.hypot(Math.abs(P.getX(i)) - ex, P.getY(i) - ey) / R; if (P.getZ(i) > ez && q > 0.3 && q < 0.42) { r += C.getX(i); g += C.getY(i); b += C.getZ(i); n++; } } if (n) u.irisIs.value.setRGB(r / n, g / n, b / n); });
}

/** Hair shines in two bands that run across the strands, one the colour of the light and a softer one the colour of the hair. */
export function asHair(m, strands) {
  Object.assign(m, strands ? { roughness: 0.5, specularIntensity: 0.25 } : { roughness: 0.62, specularIntensity: 0.14 }); if (!strands) { m.onBeforeCompile = (s) => { REST(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.55 + 0.9 * knobs(vRest * vec3(1500.0, 800.0, 1500.0)), 1.0 - smoothstep(1.5, 5.0, length(vViewPosition)));'); }; m.customProgramCacheKey = () => 'cropped'; return; } m.specularColor.setHex(0xffe0c4); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_SUN_LIGHTS > 0 && defined(USE_MAP)
      { vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 T = dy * ux.x - dx * uy.x; float l = length(T); if (l > 1e-9) { T /= l; vec3 V = normalize(vViewPosition), L = sunLights[0].direction, H = normalize(L + V); float lit = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / (dot(diffuseColor.rgb * sunLights[0].color, vec3(1.0)) * 0.16 + 1e-5), 0.0, 1.0), j = (sampledDiffuseColor.r - 0.6) * 0.35;
        float a = dot(normalize(T + normal * (0.08 + j)), H), b = dot(normalize(T - normal * (0.12 - j)), H); reflectedLight.directSpecular += sunLights[0].color * lit * (pow(max(0.0, 1.0 - a * a), 90.0) * 0.035 + pow(max(0.0, 1.0 - b * b), 22.0) * 0.16 * (diffuseColor.rgb * 2.4 + 0.045)); } }
      #endif`).replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= 0.05;\n#include <aomap_fragment>'); };
  m.customProgramCacheKey = () => 'hair';
}
