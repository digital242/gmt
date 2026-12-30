// What makes painted metal look like metal: it mirrors the street it stands in. The sky alone is baked once for everything; the houses, the
// horizon and the road are drawn here into every reflection, and they slide along the body as it drives.

/** built: how much of the way round one sees houses, 0 in the open. night: their windows are lit. */
export const STREET = { built: { value: 0.6 }, dark: { value: 0 } };
const GLSL = `
uniform float built, dark; varying vec3 vHere;
float hs(float p) { return fract(sin(p * 127.1) * 43758.5453); }
/** What stands in a direction: houses with windows, hills far out, the road. sky: what the sky itself shows there. blur: how rough the mirror is. */
vec3 street(vec3 d, vec3 sky, vec3 light, float blur) {
  float a = atan(d.x, d.z) * 2.2 + (cameraPosition.x - vViewPosition.x) * 0.045 + (cameraPosition.z + cameraPosition.x) * 0.03, soft = 0.012 + blur * 0.4, i = floor(a * 1.9), f = fract(a * 1.9);
  float h = mix(0.05 + 0.03 * sin(a * 3.0), 0.16 + 0.36 * hs(i), built), next = mix(h, 0.16 + 0.36 * hs(i + 1.0), built); h = mix(h, next, smoothstep(1.0 - soft * 4.0, 1.0, f));
  float wall = smoothstep(h + soft, h - soft, d.y) * smoothstep(-soft, soft, d.y + 0.01), up = d.y * 26.0, side = a * 17.0; float win = built * step(0.35, fract(up)) * step(0.4, fract(side)) * (1.0 - smoothstep(0.03, 0.2, blur)) * (1.0 - smoothstep(0.25, 0.9, fwidth(up) + fwidth(d.x * 17.0) + fwidth(d.z * 17.0)));
  vec3 brick = mix(vec3(0.34, 0.27, 0.21), vec3(0.42, 0.39, 0.36), hs(i + 7.0)) * (0.55 + 0.5 * hs(i + 3.0)); vec3 house = light * brick * (1.0 - 0.45 * win) * 0.34 + win * dark * step(0.6, hs(floor(up) * 3.1 + floor(side))) * vec3(1.0, 0.62, 0.28) * 0.7;
  vec3 road = light * mix(vec3(0.075, 0.073, 0.07), vec3(0.16, 0.14, 0.11), 1.0 - built) * (1.0 + 0.6 * smoothstep(-0.5, 0.0, d.y));
  return mix(mix(sky, road, smoothstep(soft, -soft, d.y + 0.01)), house, wall);
}`;
const COMMON = (s) => { Object.assign(s.uniforms, STREET); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHere = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}`); };
/** The light a wall in the street gets, near enough. */
const LIGHT = `vec3 lightHere = irradiance * RECIPROCAL_PI + 0.12 * ambientLightColor;
  #if NUM_SUN_LIGHTS > 0
    lightHere += sunLights[0].color * 0.22;
  #endif`;

/** Car paint: flakes of metal under clear lacquer, and the dust of the road along the bottom. */
export function asPaint(m) {
  Object.assign(m, { roughness: 0.42, metalness: 0.22, clearcoat: 1, clearcoatRoughness: 0.025 }); m.onBeforeCompile = (s) => {
    COMMON(s); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float near_ = 1.0 - smoothstep(4.0, 14.0, length(vViewPosition)); vec3 cell = floor(vHere * 700.0); float flake = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453); diffuseColor.rgb *= 1.0 + (flake - 0.5) * 0.16 * near_;
      float mud = smoothstep(0.62, 0.12, vHere.y) * (0.5 + 0.5 * sin(vHere.z * 7.0 + sin(vHere.y * 23.0) * 1.7)) * 0.30 * step(0.0, vHere.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.125, 0.09), mud); roughnessFactor = mix(roughnessFactor, 0.9, mud);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined(USE_ENVMAP) && defined(USE_CLEARCOAT)
      { ${LIGHT}
      vec3 r = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix); clearcoatRadiance = street(r, clearcoatRadiance * 1.25, lightHere, 0.02 + mud); vec3 r2 = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); radiance = street(r2, radiance, lightHere, 0.4); float by = smoothstep(0.7, 1.9, length(vViewPosition)); clearcoatRadiance *= by; radiance *= mix(0.25, 1.0, by); }
      #endif`); };
  m.customProgramCacheKey = () => 'carpaint';
}
/** Bright metal sees the same street. */
export function asBright(m) {
  m.onBeforeCompile = (s) => { COMMON(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #ifdef USE_ENVMAP
      { ${LIGHT}
      radiance = street(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), radiance, lightHere, 0.1); }
      #endif`); };
  m.customProgramCacheKey = () => 'carbright';
}
/** Tinted from outside; whoever sits inside looks out through almost nothing. */
export function asGlass(m) {
  Object.assign(m, { opacity: 0.74, roughness: 0.03 }); m.color.setHex(0x0b0e10); m.onBeforeCompile = (s) => { COMMON(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= (gl_FrontFacing ? 1.0 : 0.3) * mix(0.1, 1.0, smoothstep(1.3, 3.0, length(vViewPosition)));').replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #ifdef USE_ENVMAP
      { ${LIGHT}
      radiance = street(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), radiance, lightHere, 0.02); }
      #endif`); };
  m.customProgramCacheKey = () => 'carglass';
}
