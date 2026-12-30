// The aeroplanes and helicopters. Their shapes are made in Blender (scripts/blender/aircraft.py) and arrive in one file the first time one of
// them is wanted; here they get their colours, their names and the parts that move. They face +z, wheels on y = 0, left is +x.
import * as THREE from 'three';
import { paintAd } from '../world/billboards.js';
import { dyedShape, fetchShape, shapeOf } from './bikes.js';
import { SEATS, Sculpt, build, lettering, place, vehicleMaterials } from './models.js';

const TAU = Math.PI * 2, WHITE = 0xf2f1ec;
SEATS.sampati = { hip: [0.27, 1.12, 0], helm: [0.27, 1.32, 0.56], tilt: 0.5, feet: [0.86, 0.72] }; SEATS['sampati beside'] = { hip: [-0.27, 1.12, 0], feet: [0.86, 0.72] };
SEATS.pushpak = { hip: [0.36, 1.7, 5.3], helm: [0.36, 1.92, 5.9], tilt: 0.5, feet: [1.4, 6] }; SEATS['pushpak beside'] = { hip: [-0.36, 1.7, 5.3], feet: [1.4, 6] };
SEATS.vimana = { hip: [0.5, 3.5, 13.3], helm: [0.5, 3.75, 13.95], tilt: 0.5, feet: [3.2, 14] }; SEATS['vimana beside'] = { hip: [-0.5, 3.5, 13.3], feet: [3.2, 14] };
SEATS.gajraj = { hip: [0.7, 7.7, 20], helm: [0.7, 7.95, 20.65], tilt: 0.5, feet: [7.4, 20.7] }; SEATS['gajraj beside'] = { hip: [-0.7, 7.7, 20], feet: [7.4, 20.7] };
SEATS.trishul = { hip: [0, 1.62, 3], helm: [0, 1.86, 3.56], tilt: 0.7, feet: [1.36, 3.7] };
for (const n of ['shyen', 'ulka', 'vetaal', 'rakshak', 'chhaya']) SEATS[n] = SEATS.trishul;
SEATS.bhramar = { hip: [0.3, 1.02, 0.05], helm: [0.3, 1.2, 0.6], tilt: 0.7, feet: [0.72, 0.8] }; SEATS['bhramar beside'] = { hip: [-0.3, 1.02, 0.05], feet: [0.72, 0.8] };
for (const n of ['hansa', 'sanjeevani', 'chakra']) { SEATS[n] = { hip: [0.42, 1.36, 1.9], helm: [0.42, 1.55, 2.5], tilt: 0.7, feet: [1.02, 2.66] }; SEATS[`${n} beside`] = { hip: [-0.42, 1.36, 1.9], feet: [1.02, 2.66] }; }
SEATS.rudra = { hip: [0, 2.06, 1.3], helm: [0, 2.26, 1.86], tilt: 0.75, feet: [1.8, 2] }; SEATS['rudra beside'] = { hip: [0, 1.36, 2.75], feet: [1.1, 3.4] };

/** The companies: none of them exists. a, b: their two colours. */
const LIVERY = [{ name: 'MEGHDOOT AIR', a: 0x1c4f8a, b: 0xf0a020 }, { name: 'SURYAVANSH', a: 0xc8281e, b: 0xf6c030 }, { name: 'HANSINI', a: 0x0f7a72, b: 0xe8e4d4 }, { name: 'NEELKANTH', a: 0x2a2458, b: 0x3ab0e8 }];
const titles = (text, w, h, x, y, z, fg, tilt = 0) => [1, -1].map((q) => place(lettering(text, w, h, fg), q * x, y, z, (q * Math.PI) / 2, -tilt)), ink = (n) => `#${n.toString(16).padStart(6, '0')}`;
let logoArt = null; function logo(w, dark) { logoArt ??= [true, false].map((d) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 256; paintAd(x, 1024, 256, d ? 'logodark' : 'logo'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), logoArt[dark ? 0 : 1]); }
/** The green star of the air ambulance. */
const star = () => [1, -1].map((q) => { const s = new Sculpt(), g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI, c = Math.cos(a), n = Math.sin(a), P = (u, v) => [u * c - v * n, u * n + v * c, 0.02 + i * 0.002]; s.poly('paint', [P(-0.4, -0.1), P(0.4, -0.1), P(0.4, 0.1), P(-0.4, 0.1)], [0, 0, 1], 0x1a7a4a); } g.add(build(s)); return place(g, q * 1.12, 1.12, 0.72, (q * Math.PI) / 2); });
const copter = (a, b, text, fg, extra = () => []) => ({ shape: 'hansa', a, b, spin: [0, 3.76, -0.2, 5.6, true], extra: () => [...titles(text, 2.4, 0.33, 0.33, 2.55, -4.1, fg), ...extra()] });
/** What each kind is made of. spin: where the propeller or the rotor sits, how long it is, and whether it is a rotor. */
const MAKE = {
  sampati: (k) => ({ a: [0xd8322a, 0x1f5aa8, 0xe8901a][k % 3], spin: [0, 1.1, 3.12, 1, false], extra: () => titles(['DH-01', 'DH-02', 'DH-03'][k % 3], 1.4, 0.24, 0.33, 1.48, -1.95, '#24282e') }),
  pushpak: (k) => ({ a: [0x1c2430, 0x7a1c2a][k % 2], extra: () => titles('UDANKHATOLA', 2.2, 0.25, 0.86, 2.56, 1.2, '#1c2430', 0.5) }),
  vimana: (k) => { const q = LIVERY[k % 4]; return { a: q.a, b: q.b, extra: () => titles(q.name, 9, 1, 1.72, 4.86, 4, ink(q.a), 0.5) }; },
  gajraj: () => ({ extra: () => [1, -1].flatMap((q) => [place(logo(15, false), q * 2.99, 7.25, 5.5, (q * Math.PI) / 2), place(logo(4.6, true), q * 0.47, 11.6, -19.4, (q * Math.PI) / 2)]) }),
  trishul: () => ({}), shyen: () => ({}), ulka: () => ({}), vetaal: () => ({}), rakshak: () => ({}), chhaya: () => ({}), bhramar: (k) => ({ a: [0x8a9096, 0xd8a020, 0x2a6a5a][k % 3], spin: [0, 2.88, -0.35, 4.1, true] }),
  hansa: (k) => (k === 2 ? copter(0x5a6446, 0x343b28, 'ARMY', '#d8d4b8') : k % 2 ? copter(0x1a1c21, 0xb8923a, 'HANSA', '#d8b050') : copter(WHITE, 0x8a1c2a, 'HANSA', '#8a1c2a')), sanjeevani: () => copter(0xf6f4ee, 0xf07818, 'AMBULANCE', '#d8541a', star), chakra: () => copter(0x1c2c58, 0xf0f0ec, 'POLICE', '#ffffff'),
  rudra: () => ({ spin: [0, 4.24, -0.5, 6.6, true] }),
};
const FLAT = /glass|visor|lamp|red|led/; let blurs = null; const blur = () => (blurs ??= new THREE.MeshBasicMaterial({ color: 0x20242a, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide }));
/** The meshes of one part: 'body', 'gear', 'step', 'spin', 'body_lo'. */
function dress(group, id, node, a, b) { const M = vehicleMaterials(), out = []; for (const [mat, geo] of shapeOf('aircraft')[`${id}-${node}`] ?? []) { const hex = mat === 'coat' ? a : mat === 'coat2' ? b : null, m = hex === null ? mat : 'paint', o = new THREE.Mesh(hex === null || hex === undefined ? geo : dyedShape({ id: 'aircraft', node: `${id}-${node} ${mat}`, geo }, hex), M[m]); o.castShadow = !FLAT.test(m); o.receiveShadow = m !== 'glass'; if (m === 'glass') o.renderOrder = 3; group.add(o); out.push(o); } return out; }
function make(id, k = 0) {
  const D = MAKE[id](k), shape = D.shape ?? id, root = new THREE.Group(), body = new THREE.Group(), gear = new THREE.Group(), step = new THREE.Group(), far = new THREE.Group(), near = new THREE.Group(), spin = []; root.name = id; body.add(near, far, gear, step); far.visible = false; root.add(body); const model = { root, body, wheels: [], helm: new THREE.Group(), turnSteer: 1, craft: true, spin, gear, step, lift: 0, ready: false, close: true };
  if (D.spin) { const [x, y, z, r, rotor] = D.spin, o = place(new THREE.Group(), x, y, z), blades = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), blur()); if (rotor) { disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; } disc.renderOrder = 4; disc.visible = false; o.add(blades, disc); o.userData = { rotor, blades, disc }; spin.push({ o, k: 1 }); body.add(o); }
  const fill = () => { dress(near, shape, 'body', D.a, D.b); dress(far, shape, 'body_lo', D.a, D.b); dress(gear, shape, 'gear', D.a, D.b); dress(step, shape, 'step', D.a, D.b); if (spin.length) dress(spin[0].o.userData.blades, shape, 'spin', D.a, D.b); if (D.extra) near.add(...D.extra()); model.ready = true; model.deckOn = undefined; root.updateMatrixWorld(true); };
  /** d: how far away the eye is. The far shape has a tenth of the parts. */
  model.detail = (d) => { const c = d < (model.close ? 150 : 130) * (id === 'gajraj' || id === 'vimana' ? 1.5 : 1); if (c === model.close || !model.ready) return; model.close = c; near.visible = c; far.visible = !c; };
  if (shapeOf('aircraft')) fill(); else fetchShape('aircraft').then(fill).catch(() => {}); return model;
}
export const FLY = Object.fromEntries(Object.keys(MAKE).map((id) => [id, (k = 0) => make(id, k)]));
/** Whatever turns, turned: spool 0..1. */
export function whirl(m, spool, dt) { for (const { o, k } of m.spin) { const u = o.userData, w = spool * spool * (u.rotor ? 26 : 46) * k * dt; if (u.rotor) u.blades.rotation.y += Math.min(w, 1.1); else u.blades.rotation.z += Math.min(w, 1.1); u.disc.visible = spool > 0.45; u.blades.visible = !(spool > 0.7 && !u.rotor); } void TAU; }
