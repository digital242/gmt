// Thermodrain manhole covers and gratings, in the streets of the town and the city: five covers, square, oblong and round, and the
// long drain made of gratings 710 x 810. Where they lie, and the photographs they are drawn with.
import { hash2 } from '../core/math.js';
import { PLAIN, along, cityAt, cuts, roadAt, shore, townAt } from './atlas.js';
import { PHOTOS } from './cover-photos.js';
import { MAKERS } from './makers.js';
import { AVES_X, AVES_Z, METRO, inMetro } from './metro-plan.js';

const C = 40, HALF = 180, STREETS_X = [-176, -110, -33, 0, 33, 110, 176], STREETS_Z = [-176, -112, -36, 36, 112, 176];
/** Every kind, in the order of the picture that all of them share, and how big it is with its frame. */
export const KINDS = ['square', 's450', 'rect', 'grate', 'r600', 'round']; const SIZE = { square: [0.68, 0.68], s450: [0.56, 0.56], rect: [0.68, 0.53], grate: [0.71, 0.81], r600: [0.7, 0.7], round: [1.08, 1.08] }, PIC = Object.fromEntries(KINDS.map((k, i) => [k, [(i % 4) / 4 + 0.0015, i < 4 ? 0.503 : 0.003, (i % 4) / 4 + 0.2485, i < 4 ? 0.997 : 0.497]]));
export { PIC };
/** Which of the square ones, and which of the round ones, lies here. */
const which = (kind, x, z) => (kind === 'grate' ? kind : (kind === 'square' ? ['square', 's450', 'rect'] : ['round', 'r600', 'round'])[Math.floor(hash2(Math.round(x * 3), Math.round(z * 3), 67) * 3)]);
/** One of them, flat on whatever is there. yaw: which way the writing runs. y: a function of the place. */
function lay(out, sort, x, z, yaw, y) { const kind = which(sort, x, z); const [w, d] = SIZE[kind], [u0, v0, u1, v1] = PIC[kind], s = Math.sin(yaw), c = Math.cos(yaw), P = (a, b) => { const X = x + a * c + b * s, Z = z - a * s + b * c; return [X, y(X, Z), Z]; }; out.detail.poly('cover', [P(-w / 2, d / 2), P(w / 2, d / 2), P(w / 2, -d / 2), P(-w / 2, -d / 2)], [0, 1, 0], 0xffffff, 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); (out.covers ??= []).push([kind, x, z]); }
export function covers(out, ci, cj, roads) {
  const here = (x, z) => Math.floor(x / C) === ci && Math.floor(z / C) === cj; for (const e of roads) {
    if (e.c === 3) continue; const K = cuts(e), at = (s) => K[Math.max(0, Math.min(K.length - 1, Math.round((s / e.len) * (K.length - 1))))], n = Math.floor(e.len / 34); for (let i = 0; i < n; i++) { const s = (i + 0.3 + 0.4 * hash2(e.id, i, 61)) * (e.len / n), p = along(e, s), o = e.c === 0 ? (i % 2 ? 0.2 : -1.6) : e.c === 2 ? (i % 2 ? 5.7 : -2.2) : i % 2 ? 2 : -2.1, x = p.x - p.tz * o, z = p.z + p.tx * o; if (!here(x, z) || p.up > 0.02 || (cityAt(x, z) < 0.5 && townAt(x, z) < 2) || roadAt(x, z, e).gap < 0.8) continue; const y = at(s).y + 0.066 + (cityAt(x, z) > 0.5 ? 0 : 0.03); lay(out, e.c === 0 || i % 3 === 0 ? 'square' : 'round', x, z, Math.atan2(p.tx, p.tz) + (i % 2 ? 0 : Math.PI), () => y); }
    // The drain at the edge of the road, before every crossing: five gratings in a row.
    if (e.c === 1 || e.c === 2) for (let i = 0; i < Math.floor(e.len / 90); i++) for (let k = 0; k < 5; k++) { const s = (i + 0.5) * (e.len / Math.floor(e.len / 90)) + (k - 2) * 0.82, p = along(e, s), side = i % 2 ? 1 : -1, o = side * (e.half - 0.42), x = p.x - p.tz * o, z = p.z + p.tx * o; if (!here(x, z) || p.up > 0.02 || roadAt(x, z, e).gap < 0.6 || (cityAt(x, z) < 0.5 && townAt(x, z) < 2) || shore(x, z) < 8) continue; const y = at(s).y + 0.06 + (cityAt(x, z) > 0.5 ? 0 : 0.03); lay(out, 'grate', x, z, Math.atan2(p.tx, p.tz) + (side > 0 ? 0 : Math.PI), () => y); }
  }
}
/** The same in the straight streets: downtown, and inside the walls. */
export function gridCovers(out, ci, cj) {
  const here = (x, z) => Math.floor(x / C) === ci && Math.floor(z / C) === cj, X = ci * C, Z = cj * C; if (inMetro(X + 20, Z + 20)) { const y = () => PLAIN + 0.026, down = (kind, x, z, yaw, h) => { const b = MAKERS.bend(x, z); if (here(b.x, b.z)) lay(out, kind, b.x, b.z, yaw + MAKERS.swing(x, z, yaw ? 'x' : 'z'), h); }; for (const a of AVES_X) for (let z = METRO.z0 + 14; z < METRO.z1; z += 27) { if (AVES_Z.some((q) => Math.abs(q - z) < 14)) continue; const s = hash2(a, z, 5) < 0.5 ? -1 : 1, x = a + s * 3.5; down(hash2(a, z, 6) < 0.6 ? 'round' : 'square', x, z, 0, y); if (z % 81 < 27) for (let k = 0; k < 4; k++) down('grate', a - s * 6.4, z + k * 0.82, 0, y); }
    for (const a of AVES_Z) for (let x = METRO.x0 + 22; x < METRO.x1; x += 29) { if (AVES_X.some((q) => Math.abs(q - x) < 14)) continue; const s = hash2(a, x, 5) < 0.5 ? -1 : 1, z = a + s * 3.5; down(hash2(a, x, 6) < 0.6 ? 'round' : 'square', x, z, Math.PI / 2, y); for (let k = 0; k < 4; k++) if (x % 87 < 29) down('grate', x + k * 0.82, a - s * 6.4, Math.PI / 2, y); }
    // Along the edge of the lion square, one unbroken line of gratings.
    for (let x = 2612; x < 2668; x += 0.82) down('grate', x, 27.2, Math.PI / 2, () => PLAIN + 0.035); return; }
  if (Math.max(Math.abs(X + 20), Math.abs(Z + 20)) > HALF + 20) return; const g = (x, z) => MAKERS.groundHeight(x, z) + 0.03; for (const a of STREETS_X) for (let z = -166; z < 170; z += 31) { const x = a + (hash2(a, z, 7) < 0.5 ? -0.9 : 0.9); if (Math.abs(a) < 34 && Math.abs(z) < 42 && !(Math.abs(a) > 30)) continue; { const b = MAKERS.bend(x, z); if (here(b.x, b.z)) lay(out, hash2(a, z, 8) < 0.5 ? 'square' : 'round', b.x, b.z, (hash2(a, z, 9) < 0.5 ? 0 : Math.PI) + MAKERS.swing(x, z), g); }; }
  for (const a of STREETS_Z) for (let x = -158; x < 170; x += 33) { const z = a + (hash2(a, x, 7) < 0.5 ? -0.8 : 0.8); if (STREETS_X.some((q) => Math.abs(q - x) < 5)) continue; { const b = MAKERS.bend(x, z); if (here(b.x, b.z)) lay(out, hash2(a, x, 8) < 0.5 ? 'square' : 'round', b.x, b.z, Math.PI / 2 + MAKERS.swing(x, z, 'x'), g); }; }
}
/** The picture itself, with the corners round the round ones cut away. */
export async function paintCovers() {
  const bytes = Uint8Array.from(atob(PHOTOS), (c) => c.charCodeAt(0)), pic = await createImageBitmap(new Blob([bytes], { type: 'image/webp' })), c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); KINDS.forEach((k, i) => { const X = (i % 4) * 512, Y = Math.floor(i / 4) * 512; x.save(); x.beginPath(); if (i > 3) x.arc(X + 256, Y + 256, 252, 0, Math.PI * 2); else x.rect(X, Y, 512, 512); x.clip(); x.drawImage(pic, X, Y, 512, 512, X, Y, 512, 512); x.restore(); }); return c;
}
