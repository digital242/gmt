// The colour of something hot, from its temperature alone: Planck's law over what the eye sees, in the short form everybody uses.
import * as THREE from 'three';
/** Kelvin in, linear red, green and blue out, the brightest of them 1. */
export function blackbody(K, out = new THREE.Color()) {
  // Radiance at three wavelengths (nanometres), against white at 6500 K.
  const B = (l, T) => 1 / (l ** 5 * (Math.exp(14387768.8 / (l * T)) - 1)), rgb = [612, 549, 465].map((l) => B(l, K) / B(l, 6500)), m = Math.max(...rgb); return out.setRGB(...rgb.map((v) => v / m), THREE.LinearSRGBColorSpace);
}
/** How brightly it glows beside something at 1900 K: the fourth power, as Stefan and Boltzmann had it. */
export const glow = (K) => (K / 1900) ** 4;
/** The same for the graphics card. */
export const HEAT = 'vec3 heat(float K){ vec3 l = vec3(612.0, 549.0, 465.0); vec3 v = (exp(14387768.8 / (l * 6500.0)) - 1.0) / (exp(min(vec3(80.0), 14387768.8 / (l * K))) - 1.0); return v / max(v.r, max(v.g, v.b)); }';
