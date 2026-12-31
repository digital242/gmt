// Graphics tiers, grade and caustics math. Pure logic: no DOM, no Three.
// The renderer stack itself lives in world/lens.js (SSAO shade pass, god-rays,
// bloom, motion blur, grade), world/sky.js (procedural HDRI-style sky, PMREM
// environment) and world/materials.js (procedural normal relief, water).
// This module only decides how much of that stack each quality tier gets, so
// the gating is unit-testable and adaptive quality can shed it first.

export const TIERS = {
  // rays: god-ray samples in the shade pass. grade: saturation / split-tone /
  // grain / vignette strength multiplier. soft: PCFSoft shadows. env: PMREM
  // environment intensity multiplier. caustics: water caustic strength.
  high:   { rays: 24, grade: 1.0,  soft: true,  env: 1.0,  caustics: 1.0 },
  medium: { rays: 12, grade: 0.7,  soft: true,  env: 0.85, caustics: 0.6 },
  low:    { rays: 0,  grade: 0.4,  soft: false, env: 0.7,  caustics: 0.3 },
  phone:  { rays: 0,  grade: 0.4,  soft: false, env: 0.7,  caustics: 0.0 },
};
export const tierOf = (quality) => TIERS[quality] ?? TIERS.high;

/** Environment intensity for a material class: paint/metal/water drink the
 *  sky, plaster and cloth barely sip it. Night dims and cools the whole map. */
export function envIntensity(kind, quality = 'high', night = 0) {
  const base = { paint: 1.15, metal: 1.3, chrome: 1.5, water: 1.0, glass: 1.25, plaster: 0.35, cloth: 0.2, ground: 0.3 }[kind] ?? 0.5;
  return base * tierOf(quality).env * (1 - 0.45 * Math.min(1, Math.max(0, night)));
}

/** Final colour grade for one pixel, mirroring the lens film shader:
 *  gentle S-curve, teal shadows / warm highlights, vibrance that protects
 *  already-saturated colours, vignette. Returns [r,g,b] in 0..1. */
export function gradePixel([r, g, b], { strength = 1, night = 0, cave = 0, vignette = 0 } = {}) {
  const s = Math.min(1, Math.max(0, strength));
  const curve = (v) => v + (v * v * (3 - 2 * v) - v) * 0.22 * s;
  let c = [curve(r), curve(g), curve(b)];
  const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const split = (shadow, highlight) => {
    const k = Math.min(1, Math.max(0, (l - 0.12) / 0.6));
    return shadow + (highlight - shadow) * k;
  };
  const tint = [split(0.965, 1.03), 1, split(1.045, 0.955)];
  const caveK = 1 - Math.min(1, Math.max(0, cave));
  c = c.map((v, i) => v * (1 + (tint[i] - 1) * s * caveK));
  const l2 = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const sat = 1 + 0.15 * s * (1 - 0.35 * Math.min(1, Math.max(0, night)));
  c = c.map((v) => l2 + (v - l2) * sat);
  const vig = 1 - 0.3 * s * Math.min(1, Math.max(0, vignette));
  return c.map((v) => Math.min(1, Math.max(0, v * vig)));
}

/** Animated caustic web, mirroring the water shader: three interfering
 *  wave sets sharpened into bright filaments. Deterministic in (x,z,t),
 *  returns 0..1. */
export function caustics(x, z, t) {
  const a = Math.sin(x * 2.1 + t * 1.3 + Math.sin(z * 1.7 - t * 0.9) * 1.4);
  const b = Math.sin(z * 2.6 - t * 1.1 + Math.sin(x * 1.9 + t * 0.7) * 1.4);
  const c = Math.sin((x + z) * 1.4 + t * 0.8 + Math.sin((x - z) * 1.2) * 1.1);
  const v = (a + b + c) / 3; // -1..1
  const web = Math.pow(Math.max(0, 1 - Math.abs(v)), 6);
  return Math.min(1, web * 1.6);
}

/** Height samples -> tangent-space normal, the same relief the procedural
 *  normal maps use. Flat ground gives [0.5, 0.5, 1] in texture space. */
export function heightNormal(hL, hR, hD, hU, strength = 2) {
  const a = (hL - hR) * strength, b = (hU - hD) * strength;
  const l = 1 / Math.hypot(a, b, 1);
  return [a * l * 0.5 + 0.5, b * l * 0.5 + 0.5, l * 0.5 + 0.5];
}

/** When the PMREM environment should be re-baked: only when the hour or the
 *  rain has moved materially, never per frame. */
export function envStale(baked, t, rain) {
  if (!baked) return true;
  const dt = Math.abs(((t - baked.t) % 2 + 2) % 2);
  return Math.min(dt, 2 - dt) > 0.06 || Math.abs(rain - baked.rain) > 0.15;
}
