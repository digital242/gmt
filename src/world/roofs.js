// What is over our heads, square by square, for everything that rains: the drops stop at a roof, and there are no puddles under it.
import * as THREE from 'three';
export const CELLS = 48, SPAN = 1.125, OPEN = -1e4;
const data = new Float32Array(CELLS * CELLS).fill(OPEN), tex = new THREE.DataTexture(data, CELLS, CELLS, THREE.RedFormat, THREE.FloatType); tex.needsUpdate = true;
export const ROOFS = { value: tex };
/** How open the sky is above a place: 1 or 0. Known this far round the eye; further away it is taken to be open. */
export const SKYLESS = `uniform sampler2D roofs; float openSky(vec3 p){ if (distance(p.xz, cameraPosition.xz) > ${((CELLS * SPAN) / 2 - 3).toFixed(1)}) return 1.0; float r = texelFetch(roofs, ivec2(mod(floor(p.xz / ${SPAN.toFixed(4)}), ${CELLS}.0)), 0).r; return r > -9000.0 && p.y < r - 0.3 ? 0.0 : 1.0; }`;
let cell = 0, was = null;
/** e: the eye. ceil(x, z, y): the lowest thing overhead from there, or something huge. A part of it at a time; all of it after a jump. */
export function survey(e, ceil) {
  const X = Math.floor(e.x / SPAN), Z = Math.floor(e.z / SPAN), m = (v) => ((v % CELLS) + CELLS) % CELLS, h = CELLS / 2, all = !was || Math.hypot(e.x - was.x, e.z - was.z) > 16 || Math.abs(e.y - was.y) > 2.5; was = { x: e.x, y: e.y, z: e.z };
  for (let n = all ? CELLS * CELLS : 200; n--; ) { const i = (cell = (cell + 1) % (CELLS * CELLS)), a = X - h + (i % CELLS), b = Z - h + Math.floor(i / CELLS), c = ceil((a + 0.5) * SPAN, (b + 0.5) * SPAN, e.y - 1.1); data[m(b) * CELLS + m(a)] = c < 900 ? c : OPEN; } tex.needsUpdate = true;
}
/** The same map, for whoever asks from the outside. */
export const roofOver = (x, z) => { const m = (v) => ((v % CELLS) + CELLS) % CELLS, r = data[m(Math.floor(z / SPAN)) * CELLS + m(Math.floor(x / SPAN))]; return r > -9000 ? r : null; };
