// Leaves. A tree is made of a few hundred cards; this turns each card into a twig with pointed leaves on both sides, lets the sun shine
// through them and the wind move them. Cards say what they are in their uv: a twig has its corners at 2..4, a far-off crown is 9.
import * as THREE from 'three';
export const WIND = { value: 0 };
const VARY = 'varying vec2 vLf; varying vec3 vLw, vLo; varying float vLs;';
const TWIG = `
float leafAt(vec2 p, out float rib){ float best = 0.0; rib = 0.0; vec2 q = vec2(abs(p.x), p.y); for (int k = 0; k < 5; k++) { float t = float(k), L = 0.74 - 0.075 * t; vec2 d = q - vec2(0.0, -0.86 + 0.33 * t + (p.x > 0.0 ? 0.12 : 0.0)); vec2 r = vec2(d.x * 0.80 + d.y * 0.60, d.y * 0.80 - d.x * 0.60); float u = r.x / L; if (u > 0.0 && u < 1.0) { float w = 0.17 * L * 2.0 * sin(pow(u, 0.72) * 3.14159) * (1.0 - 0.35 * u); if (abs(r.y) < w) { best = 0.62 + 0.38 * fract(sin(t * 7.3 + step(0.0, p.x) * 3.1) * 43.7); rib = smoothstep(0.018, 0.0, abs(r.y)) + 0.5 * smoothstep(0.35, 0.5, abs(fract(u * 6.0 - abs(r.y) * 4.0) - 0.5)); } } }
  float e = (p.y - 0.42) / 0.58; if (e > 0.0 && e < 1.0 && abs(p.x) < 0.15 * sin(pow(e, 0.7) * 3.14159)) { best = 0.95; rib = smoothstep(0.018, 0.0, abs(p.x)); } if (abs(p.x) < 0.016 && p.y < 0.6) best = max(best, 0.4); return best; }
float lh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ln(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(lh(i), lh(i + vec3(1, 0, 0)), f.x), mix(lh(i + vec3(0, 1, 0)), lh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(lh(i + vec3(0, 0, 1)), lh(i + vec3(1, 0, 1)), f.x), mix(lh(i + vec3(0, 1, 1)), lh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
const CUT = 'float lrib = 0.0, ltone = 1.0; if (vLf.x > 1.5 && vLf.x < 5.0) { ltone = leafAt(vLf - 3.0, lrib); if (ltone < 0.05) discard; }';
function put(m, deep) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); s.uniforms.wind = WIND;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float wind; ${VARY}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vLf = uv; vLo = position; vec4 lw = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        lw = instanceMatrix * lw;
      #endif
      lw = modelMatrix * lw; vLs = fract(sin(dot(floor(lw.xz * 0.12), vec2(12.98, 78.2))) * 43758.5); if (uv.x > 1.5) { float gust = 0.6 + 0.4 * sin(wind * 0.31 + lw.x * 0.02), h = smoothstep(0.5, 6.0, position.y); transformed.xz += vec2(sin(wind * 1.3 + lw.x * 0.35 + lw.z * 0.2), cos(wind * 1.05 + lw.z * 0.33)) * 0.07 * gust * (0.3 + h); if (uv.x < 5.0) transformed.y += sin(wind * 4.3 + lw.x * 3.1 + lw.z * 2.3 + lw.y * 2.0) * 0.028 * gust; } vLw = lw.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARY}${TWIG}`);
    if (deep) { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${CUT}`); return; }
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${CUT}
      if (vLf.x > 1.5) { diffuseColor.rgb *= mix(vec3(0.92, 0.98, 0.9), vec3(1.14, 1.02, 0.78), vLs); if (vLf.x < 5.0) { diffuseColor.rgb *= 0.55 + 0.62 * ltone; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.3, 1.0), min(1.0, lrib) * 0.5); } }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n#ifndef FLAT_SHADED\nif (vLf.x > 1.5) normal = normalize(vNormal);\n#endif\nif (vLf.x > 8.0) { float edge = 1.0 - abs(dot(normal, normalize(vViewPosition))), a = ln(vLw * 2.3), b = ln(vLw * 6.1 + 3.0); if (a * 0.6 + b * 0.4 < edge * 0.92 - 0.24) discard; normal = normalize(normal + (vec3(a, b, ln(vLw * 5.0 + 9.0)) - 0.5) * 1.1); diffuseColor.rgb *= 0.55 + 0.9 * (a * 0.45 + b * 0.55); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_SUN_LIGHTS > 0\nif (vLf.x > 1.5) { float through = max(0.0, dot(-normalize(vViewPosition), -sunLights[0].direction)); through = pow(max(0.0, dot(normalize(vViewPosition), -sunLights[0].direction)), 3.0); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.25, 1.2, 0.45) * sunLights[0].color * (through * 0.16 + 0.018); }\n#endif`);
  }; const k = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => `${k()} twig ${deep}`; return m;
}
export const leafy = (m) => put(m, false);
let shade = null;
/** What such a card looks like to the sun. */
export const leafShade = () => (shade ??= put(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), true));
