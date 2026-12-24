// Who everyone is and what they wear.
// A garment is a piece of MakeHuman's clothing shell. `field(point, bone, landmarks)` is positive where there is cloth and
// is cut exactly along zero; `fit` lets it out (fraction of body height); `fabric` is a tile drawn by fabric.mjs.
import { wardrobe } from './wardrobe.mjs';
const lin = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const arm = /Arm|hand|fingers/, side = (r) => r.slice(-1), min = Math.min, NO = -1;
const both = (part, list) => Object.fromEntries(Object.entries(list).flatMap(([k, v]) => ['l', 'r'].map((s) => [`${part}/${s}-${k}`, v])));

const top = ({ sleeve = 0.95, hem = 0, collar = 0.016, open = 0, ...g }) => ({
  ...g, field: (p, r, t) => {
    if (/head|foot|shin/.test(r)) return NO;
    if (arm.test(r) && sleeve > 0.05) return (sleeve - t.along(p, side(r))) * t.armLen;
    let d = min(p[1] - (t.hip + (0.035 - hem) * t.H), t.neck + collar * t.H - p[1]);
    if (sleeve <= 0.05) d = min(d, t.shoulderX * (1.0 + sleeve) - Math.abs(p[0]));
    if (open && p[2] > t.mid(p[1]) + 0.022 * t.H) d = min(d, Math.abs(p[0]) - open * t.H * Math.max(0.12, (p[1] - t.waist) / (t.neck - t.waist))); // worn open, widening to the collar
    return d;
  },
});
const bottom = ({ to = 0, waist = 0.02, upTo, ...g }) => ({
  ...g, field: (p, r, t) => (arm.test(r) || /head|neck|chest/.test(r) ? NO : min(upTo ? t.ankle + upTo * t.H - p[1] : t.waist + waist * t.H - p[1], p[1] - (t.ankle + to * t.H))),
});
const skirt = ({ to, ...g }) => ({ ...g, from: 'skirt', field: (p, r, t) => (arm.test(r) || /head|neck|chest/.test(r) ? NO : min(p[1] - (t.ankle + to * t.H), t.waist + 0.02 * t.H - p[1])) });
const soles = [(p) => p[1] - 0.024];
const shoes = ({ upper, sole = 0x17120f, trim = sole, top: h = 0.012, fit = 0.0065 }) => ({
  leather: true, sole: true, tile: 0.1, fabric: { kind: 'leather', base: 0xffffff, motif: 0xa8a8a8, weave: 0.1 },
  fit: (p) => (p[1] < 0.03 ? fit * 1.3 : fit), field: (p, r, t) => (/foot|shin/.test(r) ? t.ankle + h * t.H - p[1] : NO),
  cuts: [...soles, (p, r, t) => p[1] - (t.ankle + (h - 0.012) * t.H)], part: (p, r, t) => (p[1] < 0.024 ? 1 : p[1] > t.ankle + (h - 0.012) * t.H ? 2 : 0), tint: (p, k) => lin(k === 1 ? sole : k === 2 ? trim : upper),
});
/** Folds and creases: cloth darkens in the pits of elbows, knees and waist. */
const creases = (k = 0.2) => (p, r, t) => 1 - k * (0.5 + 0.5 * Math.sin(p[1] / t.H * 95 + Math.sin(p[0] / t.H * 60) * 1.4)) * (Math.exp(-(((p[1] - t.knee) / (0.05 * t.H)) ** 2)) + Math.exp(-(((p[1] - t.waist) / (0.04 * t.H)) ** 2)) * 0.8 + 0.25);
const band = (color, test) => ({ part: (p, r, t) => (test(p, r, t) ? 1 : 0), tint: (p, k) => (k ? lin(color) : [1, 1, 1]) });
const belt = (color, y0 = -0.005) => ({ leather: true, tile: 0.1, fabric: { kind: 'leather', base: 0xffffff, motif: 0xa0a0a0 }, cover: false, fit: 0.0185, field: (p, r, t) => (arm.test(r) ? NO : 0.012 * t.H - Math.abs(p[1] - (t.waist + y0 * t.H))), cuts: [(p, r, t) => 0.013 * t.H - Math.abs(p[0])], part: (p, r, t) => (p[2] > t.mid(p[1]) && Math.abs(p[0]) < 0.013 * t.H ? 1 : 0), tint: (p, k) => lin(k ? 0xc9983f : color) });

// ------------------------------------------------------------------ hair
const comb = (fwd, sideways, mess) => (o, w, r) => { const l = Math.hypot(w[0], w[2]) || 1; return [w[0] / l * sideways + (r() - 0.5) * mess, -0.35, w[2] / l + fwd + (r() - 0.5) * mess]; };
const short = { style: 'short', color: 0x15100e, tip: 0x2c211c, thick: 0.006, lift: 0.004, tufts: 620, length: 0.045, width: 0.0045, flow: comb(0.2, 1, 0.6), gravity: 0.05, trim: 0.004 };
const parted = (o, w, r) => [Math.sign(o[0] || 1) * 0.75 + (r() - 0.5) * 0.12, -0.42, -0.85 + (r() - 0.5) * 0.12];
const bun = { style: 'bun', color: 0x130e0c, tip: 0x241913, thick: 0.007, lift: 0.004, tufts: 520, length: 0.12, width: 0.0045, flow: parted, gravity: 0.02, front: 1.0, peak: 0.05, temple: 0.1, back: -0.95 };

// ------------------------------------------------------------------ faces
const FACE = { caucasian: 0.62, asian: 0.2, african: 0.18 };
const man = (x) => ({ gender: { male: 1 }, age: { young: 1 }, ethnic: FACE, height: 1.74, skin: 0x8f5d3d, lips: 0x7c4638, hair: { ...short }, ...x, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.2, 'nose/nose-scale-horiz-decr': 0.3, ...x.detail } });
const woman = (x) => ({ gender: { female: 1 }, age: { young: 1 }, ethnic: FACE, height: 1.62, skin: 0x9a6644, lips: 0x9c4139, brows: 0.72, browArch: 0.17, kajal: 1, bindi: 0xa81f24, earrings: 0.0105, hair: { ...bun, flower: 0xf3ead6 }, ...x,
  detail: { 'expression/units/caucasian/mouth-corner-puller': 0.3, 'nose/nose-scale-horiz-decr': 0.35, 'nose/nose-width3-decr': 0.3, 'chin/chin-width-decr': 0.3, 'head/head-oval': 0.4, ...both('eyes', { 'eye-scale-incr': 0.35, 'eye-corner2-up': 0.25 }), 'mouth/mouth-upperlip-volume-incr': 0.2, ...x.detail } });
const lerpN = (a, b, k) => a + (b - a) * k;
const bangles = [0xd9a441, 0xb3262e, 0xd9a441, 0x2f7a4c, 0xd9a441];

// ------------------------------------------------------------------ Hedzi. k: 0 as he is, 1 after everything the gym can do
const curls = { style: 'curls', color: 0x120c09, tip: 0x6e6259, thick: 0.02, lift: 0.004, volume: 0.06, coils: 760, coil: 0.0165, turns: 1.05, length: 0.066, width: 0.0078, trim: 0.004, front: 0.84, peak: 0.05, temple: -0.1, back: -0.72, shape: (o, U) => 0.55 + 0.45 * Math.min(1, Math.max(0, (o[1] + 0.055 * U) / (0.06 * U))) };
const KID_SHAPE = [[0, 0, 0, 0], [1, -1, 1, -1], [1, 0.5, 1, 0.5], [0, -2, 0, -2]];
// Where the features of the sheet sit: from [u, v] on the plain head to [u, v] on his. The same numbers are in face.py.
const SHAPE = [[0.86, -1.24, 0.75, -1.0], [0, -1.235, 0, -1.0], [0, -1.44, 0, -1.21], [0, -1.1, 0, -0.91], [0, -0.87, 0, -0.69], [0.59, -0.73, 0.62, -0.52], [0.48, -0.85, 0.46, -0.65], [0, -0.7, 0, -0.5], [0, -0.36, 0, -0.27], [0, -1.5, 0, -1.29], [0, -1.75, 0, -1.47], [0, -1.98, 0, -1.68], [1.95, -1.2, 1.74, -1.0], [1.6, -1.7, 1.24, -1.42], [1.05, -1.92, 0.74, -1.62], [2.2, -0.55, 2.03, -0.45],
  [0.53, -0.05, 0.53, -0.05], [1.5, -0.04, 1.5, -0.04], [1.05, 0.04, 1.05, 0.05], [1.05, -0.1, 1.05, -0.11], [0, 0.35, 0, 0.33], [1, 0.35, 1, 0.33], [2.2, 0.4, 2.12, 0.4], [0, 1.2, 0, 1.2], [1.5, 1.2, 1.5, 1.2]];
const HERO_FACE = { 'expression/units/caucasian/mouth-corner-puller': 0.12, 'nose/nose-scale-horiz-decr': 0.12, 'head/head-oval': 0.35, 'head/head-fat-decr': 0.5, 'chin/chin-width-decr': 0.25, ...both('cheek', { 'cheek-bones-incr': 0.4, 'cheek-inner-decr': 0.35 }), ...both('eyes', { 'eye-scale-incr': 0.55, 'eye-height2-incr': 0.34, 'eye-corner2-up': 0.25 }), 'mouth/mouth-lowerlip-volume-incr': 0.25 };
const HERO_LOOK = { ethnic: { caucasian: 0.56, asian: 0.2, african: 0.24 }, skin: 0xa07054, palm: 0xb98a6c, lips: 0x774a41, blush: 0x8f4c3a, iris: 0x1f1108, white: 0xb9ada0, browArch: 0.09 };
/** A plain work shirt: closed to the breastbone, open at the throat, sleeves rolled past the elbow, worn outside the trousers. */
const workShirt = ({ sleeve, fit, vee, slack = 1, open = 0, hem = 0.052, color }) => {
  const V = (p, t) => vee * t.H * (p[1] - (t.chest + 0.066 * t.H)) / (t.neck - t.chest - 0.06 * t.H), fore = (p, t) => p[2] - t.mid(p[1]) - 0.012 * t.H, ahead = (p, t) => fore(p, t) > 0.01 * t.H, throat = (p, t, e = 0) => Math.max(Math.abs(p[0]) - (open ? open * t.H * (1 + 0.1 * Math.sin(p[1] / t.H * 22)) : V(p, t)) + e * t.H, -fore(p, t)), fabric = { kind: 'plain', base: color, weave: 0.34 }, shade = creases(0.42), pocket = (p, t) => open ? NO : min(0.0265 * t.H - Math.abs(p[0] - 0.0515 * t.H), 0.029 * t.H - Math.abs(p[1] - (t.chest + 0.004 * t.H)));
  return [
    { cover: true, fit: (p, r, t) => fit + (arm.test(r) ? 0 : slack * 0.0135 * Math.max(0, Math.min(1, (t.waist + 0.03 * t.H - p[1]) / (0.05 * t.H))) + 0.0165 * Math.min(1, slack * 2) * Math.exp(-(((p[1] - t.waist - 0.035 * t.H) / (0.06 * t.H)) ** 2))), fold: 0.0032, fabric, tile: 0.09, shade,
      field: (p, r, t) => { if (/head|foot|shin/.test(r)) return NO; if (arm.test(r)) return (sleeve - t.along(p, side(r))) * t.armLen; let d = min(p[1] - (t.hip + (0.035 - hem + 0.012 * Math.cos(p[0] / t.H * 24)) * t.H), t.neck + 0.012 * t.H - p[1]); return min(d, throat(p, t)); },
      cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - (sleeve - 0.085) : 0.0095 * t.H - Math.abs(p[0])), (p, r, t) => (arm.test(r) ? 1 : 0.0078 * t.H - Math.abs(p[0])), (p, r, t) => (arm.test(r) ? t.along(p, side(r)) - (sleeve - 0.045) : pocket(p, t)), (p, r, t) => (arm.test(r) ? 1 : pocket(p, t) - 0.0025 * t.H)],
      part: (p, r, t) => { if (arm.test(r)) { const a = t.along(p, side(r)); return a > sleeve - 0.045 ? 2 : a > sleeve - 0.085 ? 1 : 0; } if (!ahead(p, t)) return 0; const q = pocket(p, t); return q > 0.0025 * t.H ? 1 : q > 0 ? 3 : Math.abs(p[0]) < 0.0078 * t.H ? 1 : Math.abs(p[0]) < 0.0095 * t.H ? 3 : 0; }, tint: (p, k) => [1, 1.16, 1.34, 0.62].map((v) => [v, v, v])[k] },
    { cover: false, fit: (p, r, t) => fit + 0.0055 + 0.004 * Math.max(0, Math.min(1, (p[1] - t.neck) / (0.02 * t.H))), fabric, tile: 0.09, shade: () => 1.18, // the collar: a stand round the neck and two points lying open
      field: (p, r, t) => { if (arm.test(r) || /foot|shin|thigh/.test(r)) return NO; const x = Math.abs(p[0]), y = (p[1] - t.neck) / t.H, stand = min(p[1] - (t.neck - 0.012 * t.H), t.neck + 0.017 * t.H - p[1]), edge = (open ? Math.min(open * t.H, V(p, t)) : V(p, t)) - 0.002 * t.H, flap = min(fore(p, t), min(0.034 * t.H - (x - edge), min(y + 0.05 + (x - edge) / t.H * 0.42, 0.017 - y) * t.H)); return min(Math.max(stand, flap), throat(p, t, 0.002)); } },
  ];
};
function hero(k) {
  const wide = lerpN(0.7, 0.6, k); // where the side pockets begin
  const shoe = shoes({ upper: 0xd6c8b0, sole: 0xc4b69c, trim: 0xb9aa90, top: 0.016, fit: 0.0095 }), stripe = (p, t, q) => 0.0052 * t.H - Math.abs((p[2] - t.shoulderX * 0.17 - q) + (p[1] - 0.05) * 0.7), low = (p) => p[1] > 0.032 && p[1] < 0.082;
  return {
    gender: { male: 1 }, age: { young: 1 }, ...HERO_LOOK, height: 1.78, muscle: k ? ['maxmuscle', 0.1 + 0.9 * k] : ['minmuscle', 0.7], weight: ['minweight', lerpN(0.85, 0.3, k)], ideal: k, defined: k, brows: 0, stud: -1, beard: 0.72, face: { file: 'assets-src/hero-face.jpg', u: [-2.2, 2.2], v: [-1.9, 1.0], shape: SHAPE },
    detail: { ...HERO_FACE, 'expression/units/caucasian/mouth-corner-puller': 0.12 + 0.16 * k, 'head/head-fat-decr': 0.5 + 0.25 * k, 'chin/chin-prominent-incr': 0.1 + 0.3 * k, 'chin/chin-bones-incr': 0.6 * k, 'chin/chin-jaw-drop-decr': 0.3 * k, 'chin/chin-width-decr': 0.25 * (1 - k), 'chin/chin-width-incr': 0.2 * k, ...both('cheek', { 'cheek-bones-incr': 0.4 + 0.35 * k, 'cheek-inner-decr': 0.35 + 0.3 * k }), 'torso/torso-vshape-incr': 0.1 + 0.9 * k, 'stomach/stomach-tone-incr': k,
      ...(!k && { 'torso/torso-scale-horiz-decr': 0.5, 'measure/measure-shoulder-dist-decr': 0.9, 'measure/measure-bust-circ-decr': 0.9, ...both('armslegs', { 'upperarm-shoulder-muscle-decr': 0.8 }), 'measure/measure-waist-circ-decr': 0.15, 'measure/measure-hips-circ-decr': 1.1, 'measure/measure-thigh-circ-decr': 0.7, 'measure/measure-upperarm-circ-decr': 0.6, 'hip/hip-scale-horiz-decr': 0.9 }), // slim: narrow and light
      ...(k && { 'torso/torso-muscle-pectoral-incr': 0.75 * k, 'torso/torso-muscle-dorsi-incr': 0.8 * k, ...both('armslegs', { 'upperarm-muscle-incr': 0.9 * k, 'lowerarm-muscle-incr': 0.7 * k, 'upperarm-shoulder-muscle-incr': 1.1 * k }), 'measure/measure-upperarm-circ-incr': 0.85 * k * k, 'measure/measure-shoulder-dist-incr': 0.5 * k, 'measure/measure-bust-circ-incr': 0.5 * k, 'measure/measure-neck-circ-incr': 0.7 * k, 'measure/measure-waist-circ-decr': 0.7 * k, 'hip/hip-scale-horiz-decr': 0.5 * k, ...both('armslegs', { 'upperleg-muscle-incr': 0.9 * k, 'lowerleg-muscle-incr': k }), 'measure/measure-thigh-circ-incr': 0.7 * k, 'measure/measure-calf-circ-incr': 0.15 * k, 'neck/neck-scale-horiz-incr': 0.5 * k }) },
    hair: { ...curls }, buttons: k < 1 && { color: 0x4a4642, out: k ? 0.0155 : 0.0245, at: [-0.035, 0.012, 0.05, 0.088] },
    garments: [
      bottom({ to: -0.004, waist: lerpN(0.0, -0.05, k), fit: (p, r, t) => (p[1] < t.knee ? lerpN(0.0165, 0.0125, k) + 0.004 * Math.max(0, 1 - (p[1] - t.ankle) / (0.05 * t.H)) : p[1] > t.hip + 0.03 * t.H ? lerpN(0.007, 0.003, k) : lerpN(0.0125, 0.0075, k)), fold: lerpN(0.0042, 0.0022, k), fabric: { kind: 'plain', base: 0x625d55, weave: 0.26 }, tile: 0.09, shade: creases(0.42), raise: 0.0062,
        cuts: [(p, r, t) => 0.056 * t.H - Math.abs(p[1] - (t.knee + 0.1 * t.H)), (p, r, t) => Math.abs(p[0]) - t.shoulderX * wide, (p, r, t) => p[1] - (t.knee + 0.134 * t.H), (p, r, t) => p[1] - (t.knee + 0.13 * t.H)],
        part: (p, r, t) => (Math.abs(p[0]) > t.shoulderX * wide && Math.abs(p[1] - (t.knee + 0.1 * t.H)) < 0.056 * t.H ? (p[1] > t.knee + 0.134 * t.H ? 1 : p[1] > t.knee + 0.13 * t.H ? 2 : 3) : 0), tint: (p, q) => [1, 1.14, 0.45, 1.02].map((v) => [v, v, v])[q] }),
      ...workShirt({ sleeve: lerpN(0.6, 0.27, k), fit: k ? lerpN(0.0115, 0.0065, k) : 0.0088, vee: lerpN(0.024, 0.04, k), slack: lerpN(0.45, 0.12, k), open: k === 1 ? 0.046 : 0, color: 0x29272a }),
      { ...shoe, cuts: [...shoe.cuts, (p, r, t) => stripe(p, t, 0), (p, r, t) => stripe(p, t, 0.022)], part: (p, r, t) => shoe.part(p, r, t) || (low(p) && (stripe(p, t, 0) > 0 || stripe(p, t, 0.022) > 0) ? 3 : 0), tint: (p, q) => (q === 3 ? lin(0x3a3634) : shoe.tint(p, q)) },
    ],
    rings: [{ bone: 'foreArmR', to: 'handR', at: 0.93, r: 0.0315 + 0.003 * k, t: 0.0046, count: 2, beads: 19, color: 0x0d0b0b }, { bone: 'foreArmL', to: 'handL', at: 0.92, r: 0.0305 + 0.003 * k, t: 0.003, color: 0xd9a441 }],
  };
}

/** The crimson cloak of the second sheet: linen wound round the chest and forearms, a sash, wide black trousers gathered into tall boots. The hanging cloth itself is alive and belongs to the game (src/player/cloth.js). */
function cloaked(k) {
  const h = hero(k), red = 0x4a121b, plain = { kind: 'plain', base: 0x1c1c20, weave: 0.3 }, gather = (p, t) => (p[1] - t.ankle) / t.H, linen = { kind: 'wraps', base: 0xd9d2c4, motif: 0x6f665a, weave: 0.16 };
  return { ...h, buttons: null, funnel: red, garments: [
    { ...shoes({ upper: 0x1d1d20, sole: 0x0b0b0c, trim: 0x2a2a2e, top: 0.155, fit: 0.0125 }), cuts: [(p) => p[1] - 0.03, (p, r, t) => p[1] - (t.ankle + 0.128 * t.H), (p, r, t) => 0.006 * t.H - Math.abs(p[1] - (t.ankle + 0.016 * t.H))], part: (p, r, t) => (p[1] < 0.03 ? 1 : p[1] > t.ankle + 0.128 * t.H || Math.abs(p[1] - (t.ankle + 0.016 * t.H)) < 0.006 * t.H ? 2 : 0), raise: 0.0025, shade: creases(0.3) },
    bottom({ to: 0.128, waist: 0.0, fabric: plain, tile: 0.09, shade: creases(0.5), fold: 0.0035, fit: (p, r, t) => { const g = gather(p, t); return p[1] > t.hip + 0.03 * t.H ? 0.003 : lerpN(0.0135, 0.009, k) + 0.021 * Math.exp(-(((g - 0.168) / 0.03) ** 2)) + 0.006 * Math.max(0, Math.min(1, (t.knee + 0.06 * t.H - p[1]) / (0.08 * t.H))) - 0.012 * Math.max(0, 1 - (g - 0.128) / 0.02); } }),
    { cover: true, fit: 0.0042, fold: 0.0008, fabric: linen, tile: 0.27, shade: creases(0.1), field: (p, r, t) => (arm.test(r) || /head|foot|shin|thigh/.test(r) ? NO : min(p[1] - (t.hip + 0.02 * t.H), t.neck - 0.022 * t.H - p[1], t.shoulderX * 1.02 - Math.abs(p[0]))) },
    { cover: true, fit: 0.0048, fold: 0.0008, fabric: linen, tile: 0.17, field: (p, r, t) => (arm.test(r) ? min(t.along(p, side(r)) - 0.5, 1.015 - t.along(p, side(r))) * t.armLen : NO) },
    { cover: false, fine: 2, fit: (p, r, t) => 0.0145 + 0.0028 * Math.sin((p[1] - t.waist) / t.H * 330 + p[0] / t.H * 22), fabric: { kind: 'plain', base: red, weave: 0.3 }, tile: 0.09, shade: (p, r, t) => 0.82 + 0.3 * Math.sin((p[1] - t.waist) / t.H * 330 + p[0] / t.H * 22), field: (p, r, t) => (arm.test(r) ? NO : 0.031 * t.H - Math.abs(p[1] - (t.waist - 0.008 * t.H) + 0.06 * p[0])) },
    { cover: false, fine: 1, fit: (p, r, t) => 0.0125 + (arm.test(r) ? 0.004 : 0), fold: 0.002, fabric: { kind: 'plain', base: red, weave: 0.3 }, tile: 0.09, shade: creases(0.3), field: (p, r, t) => { if (/head|foot|shin|thigh/.test(r)) return NO; if (arm.test(r)) return (0.2 - t.along(p, side(r))) * t.armLen; const y = p[1] - (t.chest + 0.045 * t.H), front = p[2] > t.mid(p[1]) + 0.02 * t.H; return min(t.neck + 0.012 * t.H - p[1], front ? y + (Math.abs(p[0]) - 0.03 * t.H) * 0.9 : y + 0.09 * t.H); } },
  ], rings: h.rings.map((q) => ({ ...q, r: q.r + 0.0065 })) };
}
/** The hooded guard of the third sheet, cut from the stone of the stepwell: bone-pale plates with brass at the belt, over a black suit. */
function guard(k, { bone = 0xcbbfa8, hood = 0xb9ad98, mask = 0xc4b9a4, ...more } = {}) {
  const h = hero(k), dark = { kind: 'plain', base: 0x1c1c21, weave: 0.3 };
  const poly = (pts, x, y) => { let d = 1, a = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; } for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], l = Math.hypot(x1 - x0, y1 - y0); d = Math.min(d, Math.sign(a) * ((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / l); } return d; };
  const PEC = [[0.004, 0.07], [0.05, 0.084], [0.1, 0.06], [0.1, 0.012], [0.06, -0.012], [0.032, 0.004], [0.004, 0.026]], KEY = [[-0.022, 0.006], [0.0, 0.019], [0.022, 0.006], [0.028, -0.014], [0, -0.046], [-0.028, -0.014]], RIB = [[0.046, -0.024], [0.066, -0.016], [0.092, -0.026], [0.09, -0.052], [0.064, -0.058]], SIDE = [[0.058, 0.055], [0.078, 0.062], [0.086, 0.02], [0.07, -0.012], [0.05, -0.014]], BLADE = [[0.008, 0.07], [0.085, 0.07], [0.095, 0.0], [0.03, -0.05], [0.008, -0.03]], SPINE = [[-0.014, -0.05], [0.014, -0.05], [0.02, -0.09], [0, -0.125], [-0.02, -0.09]];
  const THIGH = [[-0.014, -0.028], [0.05, -0.012], [0.064, -0.07], [0.05, -0.12], [0.006, -0.094]], LOW = [[-0.034, -0.08], [-0.012, -0.092], [0.046, -0.132], [0.05, -0.165], [0.0, -0.176], [-0.034, -0.13]], KNEE = [[-0.025, 0.022], [0, 0.04], [0.025, 0.022], [0.021, -0.014], [0, -0.036], [-0.021, -0.014]], SHIN = [[0.0, -0.05], [0.042, -0.012], [0.036, -0.1], [0.02, -0.192], [0.0, -0.192]];
  const plates = (p, r, t) => { const Hh = t.H, x = Math.abs(p[0]) / Hh; if (/head/.test(r)) return NO;
    if (arm.test(r)) { const s = side(r), a = t.along(p, s), A = t.J['upperArm' + s], B = t.J['hand' + s], q = [0, 1, 2].map((i) => p[i] - A[i] - (B[i] - A[i]) * a), out = q[1] * 0.75 - q[2] * 0.45 + Math.abs(q[0]) * 0.3; return Math.max(min(Math.abs(a - 0.86) * t.armLen - 0.0045 * Hh, (a - 0.55) * t.armLen, (0.985 - a) * t.armLen, out + 0.012 * Hh - (a < 0.62 ? (0.62 - a) * 0.12 : 0)), min((a - 0.25) * t.armLen, (0.43 - a) * t.armLen, out - 0.004 * Hh)); }
    if (/thigh|shin|foot/.test(r)) { const s = side(r), T = t.J['thigh' + s], F = t.J['foot' + s], u = Math.max(0, Math.min(1, (T[1] - p[1]) / (T[1] - F[1]))), lx = (Math.abs(p[0]) - Math.abs(T[0] + (F[0] - T[0]) * u)) / Hh, fz = p[2] - (T[2] + (F[2] - T[2]) * u) + 0.012 * Hh; if (p[1] < t.ankle + 0.012 * Hh) return NO; return min(fz, Math.max(poly(THIGH, lx, (p[1] - t.hip) / Hh), poly(LOW, lx, (p[1] - t.hip) / Hh), poly(KNEE, lx, (p[1] - t.knee) / Hh), poly(SHIN, Math.max(0.0002, Math.abs(lx)), (p[1] - t.knee) / Hh)) * Hh); }
    const y = (p[1] - t.chest) / Hh, w = (p[1] - t.waist) / Hh; return p[2] > t.mid(p[1]) + 0.006 * Hh ? Math.max(poly(PEC, x, y), poly(KEY, p[0] / Hh, y), poly(RIB, x, y), poly(SIDE, x, w)) * Hh : p[2] < t.mid(p[1]) - 0.01 * Hh ? Math.max(poly(BLADE, x, y), poly(SPINE, p[0] / Hh, y)) * Hh : NO; };
  const facet = (p, r, t) => 0.84 + 0.16 * Math.sin(Math.floor((Math.abs(p[0]) * 0.8 + p[1]) / t.H * 34) * 2.4);
  return { ...h, buttons: null, defined: Math.max(0.7, k), face: { shape: SHAPE }, beard: 0, stud: 0, hair: { ...h.hair, style: 'none' }, gloves: 0x141416, guise: { hood, mask }, ...more, garments: [
    { cover: true, fit: 0.0035, fabric: dark, tile: 0.06, shade: creases(0.35), field: (p, r, t) => (/head/.test(r) ? NO : arm.test(r) ? (1.02 - t.along(p, side(r))) * t.armLen : min(p[1] - (t.ankle - 0.005 * t.H), t.neck + 0.03 * t.H - p[1])) },
    { ...shoes({ upper: 0x1b1b1e, sole: 0x0c0c0d, trim: 0x1b1b1e, top: 0.03, fit: 0.0095 }), cuts: [(p) => p[1] - 0.026, (p, r, t) => p[2] - (t.J.footL[2] + 0.028 * t.H), (p, r, t) => 0.0045 * t.H - Math.abs(p[2] - (t.J.footL[2] + 0.068 * t.H))], part: (p, r, t) => (p[1] < 0.026 ? 1 : p[2] > t.J.footL[2] + 0.028 * t.H && Math.abs(p[2] - (t.J.footL[2] + 0.068 * t.H)) > 0.0045 * t.H ? 3 : 0), tint: (p, q) => lin(q === 1 ? 0x0c0c0d : q === 3 ? bone : 0x1b1b1e) },
    { cover: false, leather: true, fine: 2, fit: 0.0125, fabric: { kind: 'leather', base: bone, motif: 0xa3977f, weave: 0.12 }, tile: 0.2, shade: facet, field: plates },
    { cover: false, leather: true, fine: 1, fit: 0.0135, fabric: { kind: 'leather', base: 0xffffff, motif: 0xc8c8c8, weave: 0.1 }, tile: 0.2, raise: 0.006, field: (p, r, t) => (arm.test(r) ? NO : 0.0165 * t.H - Math.abs(p[1] - (t.waist - 0.026 * t.H))), cuts: [(p, r, t) => 0.0235 * t.H - Math.abs(p[0]), (p, r, t) => 0.012 * t.H - Math.abs(Math.abs(p[0]) - 0.066 * t.H)], part: (p, r, t) => (p[2] > t.mid(p[1]) && Math.abs(p[0]) < 0.0235 * t.H ? 1 : Math.abs(Math.abs(p[0]) - 0.066 * t.H) < 0.012 * t.H ? 2 : 0), tint: (p, q) => lin(q === 1 ? 0xc9983f : q === 2 ? bone : 0x2b2927) },
    { cover: false, fine: 1, fit: (p, r, t) => 0.021 + 0.004 * Math.sin((p[1] + Math.abs(p[0] + 0.03) * 0.75) / t.H * 260 + Math.sin(p[0] / t.H * 30)), fold: 0.002, fabric: { kind: 'plain', base: hood, weave: 0.34 }, tile: 0.09, shade: (p, r, t) => 0.82 + 0.24 * Math.sin((p[1] + Math.abs(p[0] + 0.03) * 0.75) / t.H * 260 + Math.sin(p[0] / t.H * 30)), field: (p, r, t) => { if (/head|foot|shin|thigh/.test(r)) return NO; if (arm.test(r)) return (0.16 - t.along(p, side(r))) * t.armLen; const y = p[1] - (t.chest + 0.082 * t.H), front = p[2] > t.mid(p[1]) + 0.01 * t.H; return min(t.neck + 0.03 * t.H - p[1], front ? y + Math.abs(p[0]) * 0.38 : y + 0.1 * t.H); } },
  ], rings: [] };
}
export const OUTFITS = Object.fromEntries([['', 0], ['_fit', 0.5], ['_buff', 1]].flatMap(([s, k]) => [[`veer_cloak${s}`, cloaked(k)], [`veer_guard${s}`, guard(k)]]));

// ------------------------------------------------------------------ Hedzi as a child, from the sheet of the little explorer
const anklet = (r) => [{ bone: 'shinL', to: 'footL', at: 0.93, r, t: 0.0036, color: 0xd9a441 }], beads = (r) => [{ bone: 'foreArmR', to: 'handR', at: 0.9, r, t: 0.0038, count: 1, beads: 18, color: 0x0d0b0b }];
const KID_PAINT = { file: 'assets-src/kid-face.jpg', u: [-2.2, 2.2], v: [-1.9, 1.0], shape: KID_SHAPE };
/** Black shirt with the sleeves rolled, cargo shorts with turned-up hems, black and cream sneakers. */
const kidWear = () => {
  const cargo = (p, r, t) => min(Math.abs(p[0]) - t.shoulderX * 0.93, 0.045 * t.H - Math.abs(p[1] - (t.knee + 0.105 * t.H))), leg = { kind: 'plain', base: 0x7d6f60, weave: 0.3 }, hem = (p, t) => p[1] - (t.knee + 0.028 * t.H);
  const shoe = shoes({ upper: 0x1d1c1f, sole: 0xd9d0c0, trim: 0x2c2b2e, top: 0.02, fit: 0.0125 }), z = (p, r, t) => (p[2] - t.J['foot' + side(r)][2]) / t.H, toe = (p, r, t) => (/foot/.test(r) ? z(p, r, t) - 0.083 : NO) * t.H, lace = (p, r, t, q) => (/foot/.test(r) && p[1] > 0.03 ? 0.0055 - Math.abs(z(p, r, t) - q) : NO) * t.H, across = (p, r, t) => (/foot/.test(r) ? 0.026 * t.H - Math.abs(p[0] - t.J['foot' + side(r)][0]) : NO), laces = [0.036, 0.055, 0.072];
  return [
    { cover: true, fine: 1, fit: (p, r, t) => (p[1] > t.hip + 0.03 * t.H ? 0.006 : 0.0165) + (hem(p, t) < 0 ? 0.003 : 0), fold: 0.004, fabric: leg, tile: 0.09, shade: creases(0.4), raise: 0.006,
      field: (p, r, t) => (arm.test(r) || /head|neck|chest/.test(r) ? NO : min(t.waist - p[1], p[1] - (t.knee + 0.004 * t.H))), cuts: [(p, r, t) => hem(p, t), cargo, (p, r, t) => cargo(p, r, t) - 0.003 * t.H, (p, r, t) => p[1] - (t.knee + 0.128 * t.H)],
      part: (p, r, t) => { if (hem(p, t) < 0) return 1; const q = cargo(p, r, t); return q > 0.003 * t.H ? (p[1] > t.knee + 0.128 * t.H ? 1 : 0) : q > 0 ? 2 : 0; }, tint: (p, q) => [1, 1.16, 0.5].map((v) => [v, v, v])[q] },
    ...workShirt({ sleeve: 0.5, fit: 0.013, vee: 0.026, slack: 0.9, hem: 0.045, color: 0x28262a }),
    { ...shoe, fine: 1, cuts: [...shoe.cuts, toe, ...laces.map((q) => (p, r, t) => lace(p, r, t, q)), across], part: (p, r, t) => (p[1] < 0.024 ? 1 : toe(p, r, t) > 0 || (across(p, r, t) > 0 && laces.some((q) => lace(p, r, t, q) > 0)) ? 1 : shoe.part(p, r, t)) },
  ];
};
const little = (x) => ({ ...man({ ...HERO_LOOK, skin: 0x7d5341, palm: 0xa87c62, lips: 0x6b3f38, blush: 0x7a4033, beard: 0, brows: 0, stud: 0, weight: ['minweight', 0.35], buttons: { color: 0x8b857d, out: 0.029, at: [-0.06, -0.015, 0.03, 0.07] }, garments: kidWear(), ...x }), detail: { 'expression/units/caucasian/mouth-corner-puller': 0.35, ...both('eyes', { 'eye-scale-incr': 0.7 }), ...x.detail } });

export const CAST = {
  ...OUTFITS,
  baby: little({ age: { baby: 0.86, child: 0.14 }, height: 0.82, face: KID_PAINT, detail: { 'stomach/stomach-tone-incr': 0.8, 'measure/measure-waist-circ-decr': 0.6, 'measure/measure-bust-circ-decr': 0.3, 'head/head-scale-vert-incr': 0.35, 'head/head-scale-horiz-incr': 0.35, 'head/head-scale-depth-incr': 0.35 }, rings: [...beads(0.0195), ...anklet(0.0235)], hair: { ...curls, volume: 0.085, coils: 900, coil: 0.0235, length: 0.092, width: 0.0125, thick: 0.02, front: 0.9, peak: 0.08, temple: 0.0, back: -0.85, shape: () => 0.85 } }), // two years old, as on his own sheet; the brass anklet is on his left leg
  veer: hero(0), // the everyday hero of the sheet: black shirt with the sleeves rolled, grey cargos, cream trainers, a head of loose curls
  tara: { // driver: rust leather jacket over a cream kurti, indigo jeans, boots, long braid
    ...woman({ height: 1.7, skin: 0xa66f4b, lips: 0xa8453f, bindi: 0, iris: 0x5a3517, muscle: ['maxmuscle', 0.25],
      detail: { 'chin/chin-width-decr': 0.4, 'head/head-fat-decr': 0.25, 'nose/nose-scale-horiz-decr': 0.5, ...both('cheek', { 'cheek-bones-incr': 0.45 }), ...both('eyes', { 'eye-scale-incr': 0.45, 'eye-corner2-up': 0.4 }), 'mouth/mouth-lowerlip-volume-incr': 0.25 } }),
    hair: { ...bun, style: 'braid', braid: 0.42, color: 0x100b09, tip: 0x3d2113, tufts: 700, thick: 0.009, lift: 0.007, flow: (o, w, r) => [Math.sign(o[0] - 0.012 || 1) * 0.7 + (r() - 0.5) * 0.3, -0.35, -0.7 + (r() - 0.5) * 0.3] },
    garments: [
      bottom({ to: 0.0, waist: 0.0, fit: 0.0065, fold: 0.0014, fabric: { kind: 'denim', base: 0x2c4468, motif: 0x4d6a94 }, tile: 0.08, shade: creases(0.4) }),
      top({ sleeve: 0.12, hem: 0.045, collar: -0.004, fit: 0.0118, fabric: { kind: 'buti', base: 0xeadfc6, motif: 0xb04a2c, accent: 0x2f6a66 }, tile: 0.17, shade: creases(0.14) }),
      top({ sleeve: 0.92, hem: -0.05, collar: 0.02, open: 0.06, fit: 0.0165, fold: 0.0025, cover: false, leather: true, fabric: { kind: 'leather', base: 0xa34a26, motif: 0x7a3317, weave: 0.16 }, tile: 0.12, shade: creases(0.35),
        cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.85 : t.hip + 0.112 * t.H - p[1])], ...band(0x8f7a70, (p, r, t) => (arm.test(r) ? t.along(p, side(r)) > 0.85 : p[1] < t.hip + 0.112 * t.H)) }),
      shoes({ upper: 0x5b3b27, trim: 0x33211a, top: 0.085, fit: 0.0085 }),
    ],
    rings: [{ bone: 'foreArmR', to: 'handR', at: 0.95, r: 0.0265, t: 0.0024, count: 4, colors: bangles }],
  },
};

// ------------------------------------------------------------------ townsfolk
const kurta = (fab, trim, { sleeve = 0.93, trouser = 0xe4d9c2 } = {}) => [
  bottom({ to: 0.0, upTo: 0.3, fit: 0.013, fold: 0.003, fabric: { kind: 'plain', base: trouser }, tile: 0.12, shade: creases(0.2) }),
  skirt({ to: 0.23, fit: 0.013, fold: 0.003, fabric: fab, tile: 0.2, shade: creases(0.15), cuts: [(p, r, t) => t.ankle + 0.245 * t.H - p[1]], ...band(trim, (p, r, t) => p[1] < t.ankle + 0.245 * t.H) }),
  top({ sleeve, hem: 0.03, collar: 0.02, fit: 0.0145, fold: 0.003, fabric: fab, tile: 0.2, shade: creases(0.2),
    cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - (sleeve - 0.05) : 0.0075 * t.H - Math.abs(p[0])), (p, r, t) => p[1] - t.chest, (p, r, t) => p[1] - (t.neck + 0.002 * t.H)],
    ...band(trim, (p, r, t) => (arm.test(r) ? t.along(p, side(r)) > sleeve - 0.05 : (p[2] > t.mid(p[1]) && Math.abs(p[0]) < 0.0075 * t.H && p[1] > t.chest) || p[1] > t.neck + 0.002 * t.H)) }),
  shoes({ upper: 0x7d4a26, trim: 0xc08a3e, top: -0.004, fit: 0.005 }),
];
const waistcoat = (base) => top({ sleeve: 0.02, hem: 0.0, collar: 0.02, open: 0.05, fit: 0.0215, cover: false, fabric: { kind: 'check', base, motif: base + 0x141414, accent: 0x9a7a44 }, tile: 0.2, shade: creases(0.15) });
const sari = (fab, trim, blouse) => [
  top({ sleeve: 0.33, hem: -0.075, collar: -0.012, fit: 0.0065, fabric: { kind: 'plain', base: blouse }, tile: 0.1, shade: creases(0.15), cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.29 : 1)], ...band(trim, (p, r, t) => arm.test(r) && t.along(p, side(r)) > 0.29) }),
  bottom({ to: 0.01, waist: 0.055, fit: 0.0065, fabric: fab, tile: 0.22 }),
  skirt({ to: 0.004, fit: (p, r, t) => 0.0095 + 0.004 * Math.sin(Math.atan2(p[0], p[2]) * 26) * Math.min(1, Math.max(0, (t.hip - p[1]) / (0.2 * t.H))), fabric: fab, tile: 0.22, shade: (p, r, t) => 0.86 + 0.14 * Math.sin(Math.atan2(p[0], p[2]) * 26), cuts: [(p, r, t) => t.ankle + 0.034 * t.H - p[1], (p, r, t) => t.ankle + 0.044 * t.H - p[1], (p, r, t) => t.ankle + 0.05 * t.H - p[1]], ...band(trim, (p, r, t) => p[1] < t.ankle + 0.034 * t.H || (p[1] > t.ankle + 0.044 * t.H && p[1] < t.ankle + 0.05 * t.H)) }),
  // The pallu: one width of cloth from the right hip over the left shoulder.
  { cover: false, fit: 0.0165, fold: 0.004, fabric: fab, tile: 0.22, shade: (p, r, t) => 0.88 + 0.12 * Math.sin((p[1] - p[0] * 1.15) / t.H * 260),
    field: (p, r, t) => (arm.test(r) || /head|foot|shin/.test(r) ? NO : min(0.082 * t.H - Math.abs((p[1] - t.waist) - 0.095 * t.H - p[0] * 1.2 * (p[2] < 0 ? 1 : 1)) * 0.64, p[1] - (t.hip + 0.01 * t.H), t.neck + 0.0 * t.H - p[1])),
    cuts: [(p, r, t) => 0.07 * t.H - Math.abs((p[1] - t.waist) - 0.095 * t.H - p[0] * 1.2) * 0.64], ...band(trim, (p, r, t) => Math.abs((p[1] - t.waist) - 0.095 * t.H - p[0] * 1.2) * 0.64 > 0.07 * t.H) },
  shoes({ upper: 0x8a5630, trim: 0xc99a4a, top: -0.006, fit: 0.0045 }),
];
const shirt = (fab, trouser) => [
  bottom({ to: 0.0, fit: 0.0105, fold: 0.002, fabric: { kind: 'plain', base: trouser }, tile: 0.1, shade: creases(0.3) }), belt(0x2e1d13),
  top({ sleeve: 0.45, hem: -0.035, collar: 0.014, fit: 0.0135, fold: 0.0025, fabric: fab, tile: 0.16, shade: creases(0.2), cuts: [(p, r, t) => (arm.test(r) ? 1 : 0.008 * t.H - Math.abs(p[0]))], part: (p, r, t) => (!arm.test(r) && p[2] > t.mid(p[1]) && Math.abs(p[0]) < 0.008 * t.H ? 1 : 0), raise: 0.0012, tint: (p, k) => (k ? [0.86, 0.86, 0.86] : [1, 1, 1]) }),
  shoes({ upper: 0x3a281c, top: 0.01 }),
];
const womanRings = [{ bone: 'foreArmL', to: 'handL', at: 0.96, r: 0.0255, t: 0.0022, count: 5, colors: bangles }, { bone: 'foreArmR', to: 'handR', at: 0.96, r: 0.0255, t: 0.0022, count: 5, colors: bangles }];
Object.assign(CAST, {
  town_a: man({ garments: [...kurta({ kind: 'plain', base: 0xf0e8d6 }, 0xc7a15a), waistcoat(0x3b3128)], age: { old: 0.7, young: 0.3 }, hair: { ...short, color: 0xa8a198, tip: 0xd8d2c8 }, beard: 0.7, moustache: { w: 1.4, curl: 0.12, span: 1.1 }, height: 1.7, turban: { fabric: { kind: 'leheriya', base: 0xd9541e, motif: 0xf2b134, accent: 0xb3262e } } }),
  town_b: woman({ garments: sari({ kind: 'bandhani', base: 0xb3202c, motif: 0xf6dc9a, accent: 0xf6dc9a }, 0xe0b04a, 0x1f5c4e), rings: womanRings }),
  town_c: man({ garments: shirt({ kind: 'check', base: 0x7fa6b8, motif: 0x2f5a78, accent: 0xe8e2d2 }, 0x55493d), beard: 0.25, moustache: { w: 1.3, span: 0.95 }, weight: ['maxweight', 0.45], skin: 0x95603e }),
  town_d: woman({ garments: sari({ kind: 'leheriya', base: 0xe08a1c, motif: 0xf4c95a, accent: 0xb3262e }, 0x9c2350, 0x6a1f3d), age: { old: 0.45, young: 0.55 }, weight: ['maxweight', 0.4], hair: { ...bun, color: 0x4c4642, tip: 0x8a827a, flower: 0xe8842a }, rings: womanRings }),
  town_e: man({ garments: kurta({ kind: 'buti', base: 0x2a6f6b, motif: 0xe6c56a, accent: 0xf0e3c0 }, 0xe0b95c), skin: 0x7e4f32, height: 1.78, beard: 0.8, moustache: { w: 1.2, curl: 0.3, span: 1.2 }, turban: { fabric: { kind: 'bandhani', base: 0xc4246a, motif: 0xf8e08e, accent: 0xf8e08e } }, detail: { 'nose/nose-hump-incr': 0.4, 'nose/nose-scale-vert-incr': 0.3 } }),
  town_f: woman({ garments: sari({ kind: 'buti', base: 0x5c2a7a, motif: 0xe9c65e, accent: 0xf3e2b8 }, 0xe9c65e, 0xd98a1f), skin: 0x85553a, height: 1.58, hair: { ...bun, flower: 0xf4b400 }, rings: womanRings }),
});

// ------------------------------------------------------------------ Rane's men: always black with lantern red, so you know them across a street
const RED = 0xb3231a, kada = [{ bone: 'foreArmR', to: 'handR', at: 0.92, r: 0.034, t: 0.0045, color: 0xc9983f }];
Object.assign(CAST, {
  rane_a: man({ height: 1.77, muscle: ['maxmuscle', 0.35], skin: 0x84532f, beard: 0.55, moustache: { w: 1.15, curl: 0.1, span: 1.05 }, hair: { ...short, thick: 0.009, lift: 0.006, length: 0.052, flow: comb(-0.9, 0.35, 0.3) }, rings: kada,
    detail: { 'expression/units/caucasian/mouth-corner-puller': -0.2, 'nose/nose-hump-incr': 0.3, 'head/head-fat-decr': 0.35, ...both('cheek', { 'cheek-bones-incr': 0.45 }) },
    garments: [
      bottom({ to: 0.0, fit: 0.0115, fold: 0.0025, fabric: { kind: 'plain', base: 0x26242a }, tile: 0.1, shade: creases(0.35) }), belt(0x15100d, 0.0),
      top({ sleeve: 0.52, hem: 0.0, collar: 0.012, open: 0.022, fit: 0.0125, fold: 0.0025, fabric: { kind: 'plain', base: 0x1b191d, weave: 0.25 }, tile: 0.1, shade: creases(0.3), cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.47 : 1)], ...band(0x3a363c, (p, r, t) => arm.test(r) && t.along(p, side(r)) > 0.47) }),
      top({ sleeve: 0.03, hem: 0.03, collar: 0.02, open: 0.056, fit: 0.0205, cover: false, fabric: { kind: 'buti', base: RED, motif: 0x7c120e, accent: 0xd9a441 }, tile: 0.16, shade: creases(0.2) }),
      shoes({ upper: 0x1f1612, trim: 0x100b09, top: 0.02 }),
    ] }),
  rane_b: man({ height: 1.92, muscle: ['maxmuscle', 0.85], weight: ['maxweight', 0.55], skin: 0x7a4a2b, beard: 0.4, moustache: { w: 1.7, curl: 0.42, span: 1.3 }, rings: [...kada.map((r) => ({ ...r, r: 0.041, t: 0.006 })), { bone: 'foreArmL', to: 'handL', at: 0.92, r: 0.041, t: 0.006, color: 0xc9983f }], turban: { fabric: { kind: 'leheriya', base: RED, motif: 0x1b191d, accent: 0xd9a441 } },
    detail: { 'expression/units/caucasian/mouth-corner-puller': -0.25, 'nose/nose-scale-horiz-incr': 0.25, 'chin/chin-jaw-drop-incr': 0.2 },
    garments: [
      bottom({ to: 0.02, fit: 0.0165, fold: 0.004, fabric: { kind: 'plain', base: 0x2a272c }, tile: 0.12, shade: creases(0.35) }),
      top({ sleeve: 0.04, hem: 0.01, collar: 0.0, fit: 0.0095, fabric: { kind: 'plain', base: 0x1b191d, weave: 0.25 }, tile: 0.1, shade: creases(0.25) }),
      { cover: false, fit: 0.0215, fold: 0.003, fabric: { kind: 'bandhani', base: RED, motif: 0xf0c86a, accent: 0xf0c86a }, tile: 0.16, shade: creases(0.2), field: (p, r, t) => (arm.test(r) ? NO : 0.034 * t.H - Math.abs(p[1] - (t.waist - 0.004 * t.H))) },
      shoes({ upper: 0x2a1c13, trim: 0x120c08, top: 0.03 }),
    ] }),
});

// ------------------------------------------------------------------ the first scene and the years in between
const VEER_FACE = { ...HERO_FACE, 'head/head-fat-decr': 0, 'chin/chin-width-decr': 0.1, 'expression/units/caucasian/mouth-corner-puller': 0.25 };
const VEER_LOOK = { ...HERO_LOOK, beard: 0 };
Object.assign(CAST, {
  mother: woman({ garments: sari({ kind: 'plain', base: 0x46525f }, 0x2c3540, 0x2a3138), bindi: 0, kajal: 0.5, earrings: 0, height: 1.63, skin: 0xa06a49, hair: { ...bun, color: 0x120d0b }, detail: { 'expression/units/caucasian/mouth-corner-puller': -0.35, 'head/head-fat-decr': 0.3 } }),
  iqbal: man({ age: { old: 0.62, young: 0.38 }, height: 1.76, weight: ['maxweight', 0.35], skin: 0x8a5939, beard: 1.0, moustache: { w: 1.5, curl: 0.05, span: 1.05 }, hair: { ...short, color: 0x8f8880, tip: 0xc9c2b8 }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.35, 'nose/nose-hump-incr': 0.3 },
    garments: [
      bottom({ to: 0.0, upTo: 0.36, fit: 0.0115, fold: 0.002, fabric: { kind: 'plain', base: 0x4b4437 }, tile: 0.12, shade: creases(0.3) }),
      skirt({ to: 0.3, fit: 0.017, fold: 0.003, fabric: { kind: 'plain', base: 0x6f8a86, weave: 0.25 }, tile: 0.16, shade: creases(0.2) }),
      top({ sleeve: 0.55, hem: 0.03, collar: 0.018, fit: 0.0175, fold: 0.002, fabric: { kind: 'plain', base: 0x6f8a86, weave: 0.25 }, tile: 0.16, shade: creases(0.25), cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.5 : 1)], ...band(0xb8c0b0, (p, r, t) => arm.test(r) && t.along(p, side(r)) > 0.5) }),
      { ...waistcoat(0x54382a), fit: 0.0245 }, shoes({ upper: 0x3f2b1e, top: 0.012 }),
    ] }),
  veer_boy: little({ age: { child: 1 }, height: 1.2, weight: ['minweight', 0.9], brows: 0.7, face: undefined, detail: { ...VEER_FACE, 'measure/measure-shoulder-dist-decr': 0.6, 'measure/measure-bust-circ-decr': 0.7, 'measure/measure-waist-circ-decr': 0.5 }, hair: { ...curls, volume: 0.075, coils: 700, coil: 0.0205, length: 0.08, width: 0.0105, shape: () => 0.8 }, rings: [...beads(0.022), ...anklet(0.028)] }),
  veer_teen: man({ ...VEER_LOOK, face: { shape: SHAPE }, age: { child: 0.42, young: 0.58 }, height: 1.6, brows: 0.9, detail: { ...VEER_FACE, 'head/head-fat-decr': 0.2 }, hair: { ...curls, volume: 0.045, coils: 700 }, rings: [{ bone: 'foreArmL', to: 'handL', at: 0.9, r: 0.028, t: 0.0038, color: 0xd9a441 }],
    garments: [
      bottom({ to: 0.0, fit: 0.0125, fold: 0.003, fabric: { kind: 'denim', base: 0x3c4452, motif: 0x56627a }, tile: 0.09, shade: creases(0.35) }), belt(0x3a2316, 0.003),
      top({ sleeve: 0.34, hem: -0.02, collar: 0.0, fit: 0.0105, fold: 0.002, fabric: { kind: 'plain', base: 0xb9a27c }, tile: 0.1, shade: (p, r, t) => creases(0.25)(p, r, t) * (0.78 + 0.22 * Math.min(1, Math.abs(Math.sin(p[1] * 31 + p[0] * 19)) * 1.6)) }),
      shoes({ upper: 0x4a3222, top: 0.03, fit: 0.008 }),
    ] }),
});

// ------------------------------------------------------------------ the same man after the gym: broader, sharper, better kept
Object.assign(CAST, { veer_fit: hero(0.5), veer_buff: hero(1) });

// ------------------------------------------------------------------ three women of the square, all grown up and with work of their own
const jeans = (base) => bottom({ to: 0.0, waist: 0.0, fit: 0.0065, fold: 0.0014, fabric: { kind: 'denim', base, motif: base + 0x1a1c20 }, tile: 0.08, shade: creases(0.35) });
const kurti = (fab, sleeve = 0.6) => [skirt({ to: 0.42, fit: 0.0165, fold: 0.002, fabric: fab, tile: 0.18, shade: creases(0.12) }), top({ sleeve, hem: 0.03, collar: -0.006, fit: 0.0175, fold: 0.002, fabric: fab, tile: 0.18, shade: creases(0.15) })];
const long = { ...bun, style: 'braid', braid: 0.44, tufts: 720, thick: 0.009, lift: 0.007 };
Object.assign(CAST, {
  meera: woman({ height: 1.66, skin: 0xa87350, hair: { ...long, color: 0x120c09, tip: 0x3a2216, flower: 0xf3ead6 }, lips: 0xb0453f, garments: [bottom({ to: 0.0, upTo: 0.45, fit: 0.0085, fold: 0.002, fabric: { kind: 'plain', base: 0xf0e6d0 }, tile: 0.1, shade: creases(0.2) }), ...kurti({ kind: 'buti', base: 0xd86a5a, motif: 0xf6dc9a, accent: 0xf6e8c8 }), shoes({ upper: 0xb0743a, top: -0.006, fit: 0.0045 })], rings: womanRings, detail: { ...both('cheek', { 'cheek-bones-incr': 0.35 }), 'mouth/mouth-lowerlip-volume-incr': 0.2 } }),
  zoya: woman({ height: 1.71, skin: 0x8c5a3c, bindi: 0, iris: 0x5a3517, muscle: ['maxmuscle', 0.2], hair: { ...bun, color: 0x0f0a08, tip: 0x3d2113, tufts: 640, thick: 0.009, lift: 0.008 }, lips: 0x9c3a3a, garments: [jeans(0x23262e), top({ sleeve: 0.9, hem: 0.0, collar: 0.012, fit: 0.0165, fold: 0.002, fabric: { kind: 'check', base: 0x2f6a66, motif: 0x1d4744, accent: 0xe0b95c }, tile: 0.16, shade: creases(0.2) }), shoes({ upper: 0x2b1c13, top: 0.05, fit: 0.0085 })], detail: { 'head/head-fat-decr': 0.2, ...both('cheek', { 'cheek-bones-incr': 0.5 }) } }),
  anaya: woman({ height: 1.63, skin: 0xb27c58, hair: { ...long, color: 0x24140d, tip: 0x5a3520 }, lips: 0xb84a55, garments: [jeans(0x2f4f7c), ...kurti({ kind: 'bandhani', base: 0xe0a828, motif: 0xfaf0d0, accent: 0xc4246a }, 0.32), shoes({ upper: 0xc9a06a, top: -0.004, fit: 0.0045 })], rings: [{ bone: 'foreArmR', to: 'handR', at: 0.95, r: 0.0255, t: 0.0024, count: 3, colors: bangles }], detail: { 'mouth/mouth-lowerlip-volume-incr': 0.25 } }),
});

// ------------------------------------------------------------------ Rane himself, and two children of the bazaar
const coat = { kind: 'buti', base: 0x17151a, motif: 0x2c2830, accent: 0x5a1512, weave: 0.18 };
Object.assign(CAST, {
  // A long black coat buttoned to the throat, narrow pale trousers, a wine-red shawl over one shoulder, silver at the temples.
  rane: man({ age: { young: 0.55, old: 0.45 }, height: 1.87, muscle: ['maxmuscle', 0.12], weight: ['minweight', 0.6], skin: 0x8d5c3e, lips: 0x6e4036, iris: 0x2a2018, beard: 0.85, moustache: { w: 1.35, curl: 0.34, span: 1.28 }, brows: 1.15, browArch: 0.05, hair: { ...short, color: 0x2b2725, tip: 0xa39d96, thick: 0.01, lift: 0.007, length: 0.068, tufts: 820, flow: comb(-2.6, 0.3, 0.14) },
    detail: { 'expression/units/caucasian/mouth-corner-puller': -0.12, 'nose/nose-hump-incr': 0.45, 'head/head-fat-decr': 0.7, 'head/head-oval': 0.4, 'chin/chin-prominent-incr': 0.3, ...both('cheek', { 'cheek-bones-incr': 0.75, 'cheek-inner-decr': 0.6 }), ...both('eyes', { 'eye-height2-decr': 0.25 }) },
    garments: [
      bottom({ to: 0.0, upTo: 0.42, fit: 0.006, fold: 0.0035, fabric: { kind: 'plain', base: 0xcfc6b4 }, tile: 0.1, shade: creases(0.4) }),
      skirt({ to: 0.25, fit: 0.0145, fold: 0.0022, fabric: coat, tile: 0.18, shade: creases(0.12), cuts: [(p, r, t) => t.ankle + 0.258 * t.H - p[1], (p, r, t) => 0.004 * t.H - Math.abs(p[0])], ...band(0x7a1a16, (p, r, t) => p[1] < t.ankle + 0.258 * t.H) }),
      top({ sleeve: 0.97, hem: 0.03, collar: 0.034, fit: 0.0155, fold: 0.0018, fabric: coat, tile: 0.18, shade: creases(0.18), cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.9 : p[1] - (t.neck + 0.012 * t.H)), (p, r, t) => (arm.test(r) ? 1 : 0.0055 * t.H - Math.abs(p[0]))], ...band(0x7a1a16, (p, r, t) => (arm.test(r) ? t.along(p, side(r)) > 0.9 : p[1] > t.neck + 0.012 * t.H)) }),
      { cover: false, fit: (p, r, t) => 0.024 + 0.003 * Math.sin((p[1] - p[0] * 1.1) / t.H * 210), fold: 0.004, fabric: { kind: 'leheriya', base: 0x4e0f14, motif: 0x34090d, accent: 0x7a4a22 }, tile: 0.3, shade: (p, r, t) => 0.8 + 0.2 * Math.sin((p[1] - p[0] * 1.1) / t.H * 210), field: (p, r, t) => (/head|foot|shin/.test(r) ? NO : arm.test(r) ? (side(r) === 'L' ? (0.36 - t.along(p, 'L')) * t.armLen : NO) : min(t.neck + 0.004 * t.H - p[1], p[1] - (t.hip + 0.05 * t.H), p[0] - 0.018 * t.H - (t.neck - p[1]) * 0.1)) },
      shoes({ upper: 0x17100d, trim: 0x4a1a14, top: 0.006, fit: 0.006 }),
    ], buttons: { color: 0xb9b4a8, out: 0.0225, at: [0.02, 0.05, 0.08, 0.11, 0.14] },
    rings: [{ bone: 'foreArmL', to: 'handL', at: 0.95, r: 0.034, t: 0.003, color: 0xc8c4ba }] }),
  // Kabir: ten, loud, always first over a wall.
  kabir: man({ age: { child: 1 }, height: 1.27, weight: ['minweight', 0.6], skin: 0x7a4b30, lips: 0x6b3f33, beard: 0, brows: 0.8, hair: { ...short, tufts: 480, thick: 0.011, lift: 0.009, length: 0.05, flow: comb(0.5, 0.9, 1.1) }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.5, ...both('eyes', { 'eye-scale-incr': 0.6 }) },
    garments: [bottom({ to: 0.21, fit: 0.0145, fold: 0.003, waist: -0.02, fabric: { kind: 'plain', base: 0x3f5468, weave: 0.3 }, tile: 0.1, shade: creases(0.35) }), top({ sleeve: 0.44, hem: 0.03, collar: 0.01, fit: (q, r, t) => (arm.test(r) ? 0.0145 : 0.0145 + 0.012 * Math.max(0, Math.min(1, (t.waist + 0.04 * t.H - q[1]) / (0.05 * t.H)))), fold: 0.0025, fabric: { kind: 'check', base: 0xd9a03a, motif: 0xa8452a, accent: 0xf2e2bc }, tile: 0.13, shade: creases(0.25) }), shoes({ upper: 0x7a4a2a, trim: 0x4a2c1a, top: -0.004, fit: 0.007 })] }),
  // Two who have nothing better to do. They only ever talk.
  chintu: man({ age: { child: 0.86, young: 0.14 }, height: 1.4, weight: ['maxweight', 0.3], skin: 0x8a5a3a, lips: 0x7a4a3c, beard: 0, brows: 0.95, hair: { ...short, tufts: 520, thick: 0.009, lift: 0.007, length: 0.042, flow: comb(-0.7, 0.5, 0.5) }, detail: { 'head/head-fat-incr': 0.5, 'expression/units/caucasian/mouth-corner-puller': 0.4, ...both('eyes', { 'eye-scale-incr': 0.35 }) },
    garments: [bottom({ to: 0.2, fit: 0.0145, fold: 0.003, waist: -0.02, fabric: { kind: 'plain', base: 0x5a4632, weave: 0.3 }, tile: 0.1, shade: creases(0.35) }), top({ sleeve: 0.4, hem: 0.03, collar: 0.01, fit: 0.0165, fold: 0.0025, fabric: { kind: 'stripe', base: 0xb8342a, motif: 0xf0e0c0, accent: 0xf0e0c0 }, tile: 0.13, shade: creases(0.25) }), shoes({ upper: 0x3a2a20, trim: 0x2a1c14, top: -0.004, fit: 0.007 })] }),
  guddu: man({ age: { child: 1 }, height: 1.24, weight: ['minweight', 0.7], skin: 0x6f452c, lips: 0x65392f, beard: 0, brows: 0.75, hair: { ...short, tufts: 420, thick: 0.007, lift: 0.005, length: 0.03 }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.5, ...both('eyes', { 'eye-scale-incr': 0.6 }) },
    garments: [bottom({ to: 0.22, fit: 0.0145, fold: 0.003, waist: -0.02, fabric: { kind: 'plain', base: 0x3a4a3a, weave: 0.3 }, tile: 0.1, shade: creases(0.35) }), top({ sleeve: 0.38, hem: 0.03, collar: 0.01, fit: 0.0155, fold: 0.0025, fabric: { kind: 'plain', base: 0xd8b84a }, tile: 0.12, shade: creases(0.25) }), shoes({ upper: 0x8a6a4a, trim: 0x5a4028, top: -0.006, fit: 0.007 })] }),
  // Munni: eight, with two questions for every answer.
  munni: woman({ age: { child: 1 }, height: 1.17, weight: ['minweight', 0.5], skin: 0x85553a, lips: 0x7a4a3e, kajal: 0.4, bindi: 0, earrings: 0, brows: 0.6, hair: { ...bun, style: 'braid', braid: 0.3, tufts: 480, thick: 0.012, lift: 0.008 }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.45, 'mouth/mouth-upperlip-volume-incr': 0, ...both('eyes', { 'eye-scale-incr': 0.75, 'eye-corner2-up': 0 }) },
    garments: [bottom({ to: 0.0, upTo: 0.36, fit: 0.0135, fold: 0.003, fabric: { kind: 'plain', base: 0xe6d8b4 }, tile: 0.12, shade: creases(0.25) }), skirt({ to: 0.27, fit: 0.02, fold: 0.003, fabric: { kind: 'bandhani', base: 0x1f7a72, motif: 0xf2dfa8, accent: 0xf2dfa8 }, tile: 0.15, shade: creases(0.12) }), top({ sleeve: 0.5, hem: 0.03, collar: 0.0, fit: 0.0185, fold: 0.002, fabric: { kind: 'bandhani', base: 0x1f7a72, motif: 0xf2dfa8, accent: 0xf2dfa8 }, tile: 0.15, shade: creases(0.15) }), shoes({ upper: 0x9a5a34, trim: 0xc99a4a, top: -0.006, fit: 0.007 })] }),
});

// ------------------------------------------------------------------ the people of Kharghar who have names, or work for somebody who does
const suiting = (hex) => ({ kind: 'plain', base: hex, weave: 0.16 });
const suit = (hex, inner, tie, { open = 0.034, hem = 0.075, fit = 0.0195 } = {}) => [
  bottom({ to: 0.0, fit: 0.0115, fold: 0.0026, fabric: suiting(hex), tile: 0.09, shade: creases(0.3) }), belt(0x120d0b, 0.0),
  top({ sleeve: 0.97, hem: -0.02, collar: 0.022, fit: 0.0085, fabric: { kind: 'plain', base: 0xffffff, weave: 0.12 }, tile: 0.1, shade: creases(0.15), cuts: [(p, r, t) => (arm.test(r) ? 1 : 0.0125 * t.H - Math.abs(p[0]))], part: (p, r, t) => (tie && !arm.test(r) && p[2] > t.mid(p[1]) && Math.abs(p[0]) < 0.0125 * t.H && p[1] < t.neck + 0.004 * t.H ? 1 : 0), raise: 0.004, tint: (p, k) => lin(k ? tie : inner) }),
  top({ sleeve: 0.93, hem, collar: 0.02, open, fit, fold: 0.002, cover: false, fabric: suiting(hex), tile: 0.09, shade: creases(0.22) }),
  shoes({ upper: 0x14100e, trim: 0x0c0908, top: 0.0, fit: 0.0055 }),
];
Object.assign(CAST, {
  // Devraj Kesari: black suit, black glasses, gold where it shows. Take the glasses away and it is your own face, with nobody ever having said no to it.
  kesari: man({ ...HERO_LOOK, face: { shape: SHAPE }, age: { old: 0.3, young: 0.7 }, height: 1.88, muscle: ['maxmuscle', 0.95], ideal: 0.8, weight: ['minweight', 0.1], beard: 1.15, goatee: 0.5, proud: 2.2, brows: 1.15, browArch: 0.06, shades: 0xd9a441, hair: { ...short, color: 0x1d1a19, tip: 0x8f8880, thick: 0.013, lift: 0.01, length: 0.074, tufts: 980, width: 0.0042, flow: comb(-2.2, 0.5, 0.2) },
    detail: { ...HERO_FACE, 'expression/units/caucasian/mouth-corner-puller': 0.04, 'nose/nose-hump-incr': 0.2, 'head/head-fat-decr': 0.5, 'chin/chin-prominent-incr': 0.4, 'chin/chin-width-incr': 0.35, 'chin/chin-bones-incr': 0.5, 'torso/torso-vshape-incr': 0.8, 'measure/measure-shoulder-dist-incr': 0.6, 'measure/measure-bust-circ-incr': 0.5, 'measure/measure-neck-circ-incr': 0.6, 'measure/measure-waist-circ-decr': 0.4, ...both('armslegs', { 'upperarm-muscle-incr': 0.7, 'upperarm-shoulder-muscle-incr': 0.8 }) },
    garments: suit(0x111114, 0x17161a, 0x9c7430, { open: 0.052, fit: 0.0125, hem: 0.085 }),
    rings: [{ bone: 'foreArmL', to: 'handL', at: 0.95, r: 0.0355, t: 0.006, color: 0xd9a441 }, { bone: 'foreArmR', to: 'handR', at: 0.95, r: 0.0355, t: 0.0035, count: 2, color: 0xd9a441 }] }),
  // Nargis, who runs the lanes behind Naaz Talkies, and the last forty shops that do not pay Kesari.
// The palace's own: the same stone plates as the guard of the stepwell, gone green with river water, and a mask of brass. Nobody has seen one speak.
  keeper: guard(0.35, { bone: 0x4f7a72, hood: 0x1c3434, mask: 0xc08f3e }),
  warden: guard(1, { bone: 0x3f6660, hood: 0x3a1614, mask: 0xd8a850, height: 1.98, weight: ['maxweight', 0.35] }),
  // Up the river. Moti sells debts, Pari ties the ropes that Jhoola hangs from, and Salim has the only honest engine on the water.
  moti: woman({ age: { old: 0.72, young: 0.28 }, height: 1.6, weight: ['maxweight', 0.55], skin: 0x8f5d3e, lips: 0x8a2f30, bindi: 0x8a1c1c, kajal: 0.7, earrings: 0.02, hair: { ...bun, color: 0xb9b2a8, tip: 0xe0dad0, flower: 0xc23b22 }, garments: sari({ kind: 'bandhani', base: 0x6a1230, motif: 0xf0c860, accent: 0xf0c860 }, 0xe0b04a, 0x1c3f3c), rings: womanRings, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.25, ...both('cheek', { 'cheek-volume-incr': 0.5 }) } }),
  pari: woman({ age: { young: 1 }, height: 1.67, skin: 0x7d4c30, lips: 0x8c4438, bindi: 0, kajal: 0.4, iris: 0x4a2c14, muscle: ['maxmuscle', 0.55], hair: { ...bun, color: 0x0f0b09, tip: 0x2a1c12, flower: undefined }, garments: [jeans(0x4a4034), ...kurti({ kind: 'plain', base: 0xd07a2a, motif: 0xd07a2a, accent: 0x5a2f14 }, 0.32), shoes({ upper: 0x3a2417, top: 0.04 })], rings: [{ bone: 'foreArmR', to: 'handR', at: 0.9, r: 0.028, t: 0.005, count: 3, color: 0xb89a6a }], detail: { 'expression/units/caucasian/mouth-corner-puller': 0.4 } }),
  salim: man({ age: { old: 0.75, young: 0.25 }, height: 1.72, weight: ['minweight', 0.35], skin: 0x74452a, beard: 1.0, moustache: { w: 1.4, curl: 0.05, span: 1.05 }, hair: { ...short, color: 0xcfc8bc, tip: 0xeee8dc }, garments: shirt({ kind: 'check', base: 0x3f6f7a, motif: 0x1f3f4a, accent: 0xd8d2c2 }, 0x6a5a48), turban: { fabric: { kind: 'plain', base: 0xc8bca0 } }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.3, 'nose/nose-hump-incr': 0.4 } }),
  nargis: woman({ age: { young: 0.55, old: 0.45 }, height: 1.69, skin: 0x94603f, lips: 0x8c3a30, bindi: 0, kajal: 1, iris: 0x3a2412, muscle: ['maxmuscle', 0.2], earrings: 0.014, hair: { ...bun, color: 0x1a1412, tip: 0x6a625a, flower: undefined }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.05, 'head/head-fat-decr': 0.35, 'nose/nose-hump-incr': 0.25, ...both('cheek', { 'cheek-bones-incr': 0.6 }), ...both('eyes', { 'eye-corner2-up': 0.35 }) },
    garments: [bottom({ to: 0.0, waist: 0.0, fit: 0.0075, fold: 0.0014, fabric: { kind: 'denim', base: 0x23262e, motif: 0x3a3f4a }, tile: 0.08, shade: creases(0.35) }), skirt({ to: 0.4, fit: 0.0145, fold: 0.002, fabric: { kind: 'buti', base: 0x5c1a24, motif: 0xd9a441, accent: 0x2c0c12 }, tile: 0.17, shade: creases(0.12) }), top({ sleeve: 0.2, hem: 0.03, collar: -0.004, fit: 0.0135, fabric: { kind: 'buti', base: 0x5c1a24, motif: 0xd9a441, accent: 0x2c0c12 }, tile: 0.17, shade: creases(0.14) }), top({ sleeve: 0.95, hem: -0.03, collar: 0.02, open: 0.05, fit: 0.0195, fold: 0.0025, cover: false, leather: true, fabric: { kind: 'leather', base: 0x3a3f34, motif: 0x282c24, weave: 0.16 }, tile: 0.12, shade: creases(0.35) }), shoes({ upper: 0x2a2320, trim: 0x15110f, top: 0.085, fit: 0.0085 })], rings: womanRings }),
  suit_a: man({ height: 1.8, muscle: ['maxmuscle', 0.4], skin: 0x8a583a, beard: 0.25, hair: { ...short, color: 0x100c0a, thick: 0.008, lift: 0.005, length: 0.045, flow: comb(-1.6, 0.4, 0.15) }, detail: { 'expression/units/caucasian/mouth-corner-puller': -0.15, 'chin/chin-width-incr': 0.3, ...both('cheek', { 'cheek-bones-incr': 0.4 }) }, shades: 0x1a1a1c, garments: suit(0x15161a, 0xe4e0d6, 0x101012) }),
  suit_b: man({ shades: 0x1a1a1c, height: 1.98, muscle: ['maxmuscle', 0.95], weight: ['maxweight', 0.45], skin: 0x6f4329, beard: 0.8, hair: { ...short, tufts: 200, length: 0.012, thick: 0.003, lift: 0.001 }, detail: { 'expression/units/caucasian/mouth-corner-puller': -0.3, 'neck/neck-scale-horiz-incr': 0.8, 'chin/chin-width-incr': 0.6 }, garments: suit(0x1c1d21, 0x14151a, 0, { open: 0.045, fit: 0.019 }), rings: kada.map((r) => ({ ...r, r: 0.043, t: 0.006 })) }),
});

// ------------------------------------------------------------------ whoever comes when you call, and whoever stops you when you go by
Object.assign(CAST, {
  // The traffic police of Kharghar: white shirt, khaki trousers, a white belt, and all the time in the world.
  cop: man({ height: 1.77, weight: ['maxweight', 0.35], skin: 0x80502f, beard: 0.15, moustache: { w: 1.5, curl: 0.22, span: 1.15 }, hair: { ...short, tufts: 220, length: 0.014, thick: 0.004, lift: 0.001 }, shades: 0x3a3a3c, garments: [
    bottom({ to: 0.0, fit: 0.0115, fold: 0.0025, fabric: { kind: 'plain', base: 0x8a7248, weave: 0.25 }, tile: 0.1, shade: creases(0.3) }), belt(0xe8e4d8),
    top({ sleeve: 0.45, hem: -0.035, collar: 0.016, fit: 0.0135, fold: 0.0022, fabric: { kind: 'plain', base: 0xf2f0ea, weave: 0.2 }, tile: 0.12, shade: creases(0.2), cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.4 : 0.008 * t.H - Math.abs(p[0]))], ...band(0x1f3a6a, (p, r, t) => arm.test(r) && t.along(p, side(r)) > 0.4) }),
    shoes({ upper: 0x5a2f1a, trim: 0x3a1c10, top: 0.03 })] }),
  // Kabir, twenty-four years on: still loud, still first over a wall, and he has never once asked for the kite back.
  kabir_man: man({ age: { young: 1 }, height: 1.79, muscle: ['maxmuscle', 0.6], skin: 0x7a4b30, lips: 0x6b3f33, beard: 0.75, moustache: { w: 1.1, curl: 0.05, span: 1.0 }, brows: 0.95, hair: { ...short, tufts: 620, thick: 0.012, lift: 0.01, length: 0.062, flow: comb(0.5, 0.9, 1.1) }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.4 },
    garments: [bottom({ to: 0.0, fit: 0.0115, fold: 0.0025, fabric: { kind: 'denim', base: 0x33475a, motif: 0x4a6078 }, tile: 0.08, shade: creases(0.35) }), belt(0x2e1d13), top({ sleeve: 0.46, hem: 0.02, collar: 0.012, open: 0.02, fit: 0.0135, fold: 0.0025, fabric: { kind: 'check', base: 0xd9a03a, motif: 0xa8452a, accent: 0xf2e2bc }, tile: 0.15, shade: creases(0.22) }), shoes({ upper: 0x7a4a2a, trim: 0x4a2c1a, top: 0.03 })], rings: kada }),
});

// ------------------------------------------------------------------ the top of the palace
Object.assign(CAST, {
  // Asha. All of Neeche calls her Maai. Take the grey out of her hair and it is his hair; take the years off her face and it is his face.
  asha: woman({ ...HERO_LOOK, face: { shape: SHAPE }, age: { old: 0.36, young: 0.64 }, height: 1.66, weight: ['minweight', 0.25], lips: 0x7a3f38, bindi: 0, kajal: 0.75, earrings: 0.016, brows: 0.62, browArch: 0.14, white: 0xc4b9ab,
    hair: { ...curls, color: 0x2a2422, tip: 0xc6beb4, volume: 0.05, coils: 820, length: 0.085, front: 0.92, peak: 0.03, temple: -0.05, back: -1.1 },
    detail: { ...HERO_FACE, 'nose/nose-scale-horiz-decr': 0.45, 'chin/chin-width-decr': 0.45, 'head/head-oval': 0.5, 'mouth/mouth-upperlip-volume-incr': 0.15, 'expression/units/caucasian/mouth-corner-puller': 0.02, ...both('eyes', { 'eye-scale-incr': 0.6, 'eye-height2-incr': 0.2, 'eye-corner2-up': 0.1 }) },
    garments: sari({ kind: 'buti', base: 0x0f4a48, motif: 0xd9b45a, accent: 0xf0dca0 }, 0xd9a441, 0x12302f), rings: womanRings }),
  // The one who stands on the landing, once the brass is off his face: somebody's uncle, sixty, who used to row.
  watchman: man({ age: { old: 0.78, young: 0.22 }, height: 1.97, muscle: ['maxmuscle', 0.75], weight: ['maxweight', 0.4], skin: 0x7a4c30, beard: 1.0, moustache: { w: 1.8, curl: 0.1, span: 1.2 }, hair: { ...short, tufts: 240, length: 0.014, thick: 0.004, lift: 0.001, color: 0xa39c92, tip: 0xd8d2c8 }, detail: { 'expression/units/caucasian/mouth-corner-puller': 0.05, 'nose/nose-hump-incr': 0.45, 'chin/chin-width-incr': 0.4 },
    garments: [bottom({ to: 0.0, fit: 0.0135, fold: 0.003, fabric: { kind: 'plain', base: 0x1c2624 }, tile: 0.11, shade: creases(0.3) }), belt(0xa8843c), top({ sleeve: 0.5, hem: 0.04, collar: 0.015, fit: 0.0165, fold: 0.0028, fabric: { kind: 'plain', base: 0x2c3a37, weave: 0.3 }, tile: 0.12, shade: creases(0.28), cuts: [(p, r, t) => (arm.test(r) ? t.along(p, side(r)) - 0.45 : 1)], ...band(0xb08a3c, (p, r, t) => arm.test(r) && t.along(p, side(r)) > 0.45) }), top({ sleeve: 0.06, hem: 0.05, collar: 0.03, open: 0.03, fit: 0.026, cover: false, fabric: { kind: 'plain', base: 0x3f6660, weave: 0.4 }, tile: 0.14, shade: creases(0.2) }), shoes({ upper: 0x2a2018, top: 0.05 })], rings: kada }),
});

// ------------------------------------------------------------------ the wardrobe: clothes without a head in them, for all three of his bodies
Object.assign(CAST, wardrobe({ hero, shoes, top, bottom, skirt, belt, band, creases, lerpN, min, arm, side, lin, NO }));

// ------------------------------------------------------------------ the best friend a man can have. Modelled by hand after a person, with no photograph on him
const PAL_FACE = (kid = 0) => ({ 'expression/units/caucasian/mouth-corner-puller': kid ? 0.35 : 0.06, 'nose/nose-scale-horiz-decr': 0, 'nose/nose-scale-horiz-incr': kid ? 0.3 : 0.1, 'nose/nose-width3-incr': kid ? 0.4 : 0.15, 'nose/nose-volume-incr': 0.1, 'nose/nose-point-width-incr': 0.08, 'mouth/mouth-upperlip-volume-incr': 0.55, 'mouth/mouth-lowerlip-volume-incr': 0.6, 'mouth/mouth-upperlip-height-incr': 0.3, 'mouth/mouth-lowerlip-height-incr': 0.25, 'mouth/mouth-cupidsbow-incr': 0.3, 'head/head-fat-incr': kid ? 0.45 : 0.4, 'head/head-round': 0.25, 'head/head-square': kid ? 0 : 0.12, 'chin/chin-width-incr': 0.3, 'chin/chin-prominent-decr': 0.1, ...both('cheek', { 'cheek-volume-incr': 0.35, 'cheek-inner-incr': 0.2 }), 'eyebrows/eyebrows-trans-down': 0.35, 'eyebrows/eyebrows-trans-forward': 0.3, ...both('eyes', { 'eye-scale-incr': kid ? 0.5 : 0.05, 'eye-height2-decr': kid ? 0 : 0.5 }) });
/** Where his features sit, measured on the man himself: from [u, v] on the plain head to [u, v] on his. Eyes at -1 and 1, mouth at -1 down. */
const PAL_SHAPE = [[0.86, -1.26, 0.78, -1.02], [0, -1.24, 0, -1.02], [0, -1.51, 0, -1.21], [0, -1.08, 0, -0.86], [0, -0.87, 0, -0.71], [0.72, -0.75, 0.59, -0.59], [0.59, -0.84, 0.42, -0.68], [0, -0.7, 0, -0.58], [0, -0.36, 0, -0.27], [0, -1.55, 0, -1.28], [0, -1.76, 0, -1.47], [0, -2.0, 0, -1.68], [2.36, -1.3, 1.83, -1.03], [1.76, -1.83, 1.46, -1.4], [1.12, -1.97, 1.0, -1.61], [2.4, -0.58, 2.13, -0.47],
  [0.56, -0.06, 0.55, -0.05], [1.47, -0.04, 1.54, -0.02], [1.03, 0.03, 1.03, 0.055], [1.04, -0.1, 1.04, -0.09], [0, 0.35, 0, 0.32], [0.85, 0.32, 0.85, 0.28], [2.21, 0.38, 2.1, 0.38], [0, 1.2, 0, 1.2], [1.5, 1.2, 1.5, 1.2]];
const PAL_KID = [[0.8, -1.12, 0.72, -1.0], [0, -1.16, 0, -1.0], [0, -1.4, 0, -1.18], [0, -1.0, 0, -0.86], [0, -0.79, 0, -0.7], [0.75, -0.67, 0.62, -0.56], [0.65, -0.75, 0.46, -0.65], [0, -0.59, 0, -0.55], [0, -0.32, 0, -0.27], [0, -1.44, 0, -1.24], [0, -1.6, 0, -1.42], [0, -1.78, 0, -1.6], [2.26, -1.13, 1.98, -1.0], [1.6, -1.58, 1.38, -1.42], [1.05, -1.75, 0.86, -1.57], [2.38, -0.56, 2.24, -0.48], [0.53, -0.05, 0.53, -0.05], [1.5, -0.04, 1.5, -0.04], [1.03, 0.08, 1.03, 0.08], [1.04, -0.12, 1.04, -0.12], [0, 0.35, 0, 0.34], [2.3, 0.37, 2.24, 0.37], [0, 1.2, 0, 1.2], [1.5, 1.2, 1.5, 1.2]];
const PAL_LOOK = { ethnic: { caucasian: 0.36, asian: 0.18, african: 0.46 }, skin: 0xa87654, palm: 0xc49878, lips: 0x8c5648, blush: 0xb06a50, iris: 0x190d07, white: 0xcfc4b6, browArch: 0.045, browUp: 0.232 };
const palHair = { ...short, color: 0x100c0b, tip: 0x3a2c22, tufts: 1250, thick: 0.0135, lift: 0.013, length: 0.054, width: 0.0044, front: 1.1, peak: 0.04, temple: -0.12, back: -0.84, vary: (o, U) => { const up = Math.max(0, Math.min(1, (o[1] - 0.005 * U) / (0.07 * U))); return 0.2 + up * 1.05; }, flow: (o, w, r) => { const f = o[2] > 0 ? 1 : 0.1; return [w[0] * 0.7 - 0.55 * f + (r() - 0.5) * 1.7, 0.12 - 0.25 * f + (r() - 0.5) * 0.9, w[2] * 0.4 + 0.6 * f + (r() - 0.5) * 1.5]; } };
const plaid = { kind: 'plaid', base: 0xe4e2dc, motif: 0x1f3c86, accent: 0x9a8f92, weave: 0.28 };
Object.assign(CAST, {
  raghu: man({ ...PAL_LOOK, height: 1.81, muscle: ['maxmuscle', 0.08], weight: ['minweight', 0.62], ideal: 0.45, defined: 0.55, face: { file: 'assets-src/pal-face.jpg', u: [-2.2, 2.2], v: [-1.9, 1.0], shape: PAL_SHAPE }, brows: 0, beard: 0.36, hair: { style: 'layers', cut: 'crop', color: 0x100d0d, tip: 0x5c544e, thick: 0.005, width: 0.0056, trim: 0.004, front: 1.1, peak: -0.02, temple: 0.42, back: -0.5, fade: { temple: -0.42, back: -1.12 } }, detail: { ...PAL_FACE(), 'torso/torso-vshape-incr': 0.4, 'torso/torso-muscle-pectoral-incr': 0.25, 'stomach/stomach-tone-incr': 0.6, 'torso/torso-scale-horiz-decr': 0.36, 'measure/measure-shoulder-dist-decr': 0.6, 'measure/measure-bust-circ-decr': 0.6, 'measure/measure-waist-circ-decr': 0.35, 'measure/measure-hips-circ-decr': 0.9, 'measure/measure-thigh-circ-decr': 0.55, 'measure/measure-upperarm-circ-decr': 0.35, 'hip/hip-scale-horiz-decr': 0.75, ...both('armslegs', { 'upperarm-shoulder-muscle-decr': 0.35 }) },
    garments: [bottom({ to: -0.012, fit: (p, r, t) => 0.0115 + 0.017 * Math.max(0, Math.min(1, (t.knee + 0.02 * t.H - p[1]) / (0.2 * t.H))), fold: 0.003, fabric: { kind: 'plain', base: 0x141417, weave: 0.2 }, tile: 0.11, shade: creases(0.3) }), { ...belt(0x121113), fit: 0.0118 },
      ...workShirt({ sleeve: 0.985, fit: 0.006, vee: 0.03, slack: 0.08, hem: 0.0, color: 0xefe6d2 }),
      top({ sleeve: 0.935, hem: 0.055, collar: 0.012, open: 0.052, fit: (p, r, t) => (arm.test(r) ? 0.0105 : 0.0125 + 0.016 * Math.exp(-(((p[1] - t.waist - 0.02 * t.H) / (0.085 * t.H)) ** 2))), fold: 0.0032, cover: false, fabric: { kind: 'hound', base: 0xd8cec4, motif: 0x34333c, accent: 0x7a5a48, weave: 0.3 }, tile: 0.115, shade: creases(0.3) }), shoes({ upper: 0x15151a, sole: 0x0c0c0e, trim: 0x101014, top: 0.035, fit: 0.008 })],
    rings: [{ bone: 'foreArmL', to: 'handL', at: 0.94, r: 0.031, t: 0.0052, color: 0xc2c4c6 }, { bone: 'foreArmL', to: 'handL', at: 0.965, r: 0.0315, t: 0.0036, color: 0x8a8c90 }] }),
  // The same boy at nine and a half: round cheeks, a straight fringe, a red shirt with its collar up and a gold chain from his grandmother.
  raghu_boy: man({ ...PAL_LOOK, skin: 0xac7c5a, lips: 0x9a6252, blush: 0xb4705a, age: { child: 1 }, height: 1.31, weight: ['maxweight', 0.12], face: { file: 'assets-src/pal-kid-face.jpg', u: [-2.2, 2.2], v: [-1.9, 1.0], shape: PAL_KID }, beard: 0, brows: 0, chain: { color: 0xd8a83a, drop: 0.075, out: 0.021 },
    hair: { ...palHair, tufts: 1200, thick: 0.013, lift: 0.009, length: 0.056, tip: 0x241a16, front: 0.8, peak: 0.0, temple: -0.16, back: -0.9, flow: (o, w, r) => { const f = o[2] > 0 ? 1 : 0; return [w[0] * 0.7 + (r() - 0.5) * 0.45, -0.75, w[2] * 0.5 + 0.55 * f + (r() - 0.5) * 0.4]; } }, detail: { ...PAL_FACE(1), 'head/head-fat-incr': 0.65, 'head/head-square': 0, ...both('eyes', { 'eye-scale-incr': 0.75, 'eye-height2-incr': 0.2, 'eye-height2-decr': 0 }) },
    garments: [bottom({ to: 0.21, fit: 0.0155, fold: 0.003, waist: -0.02, fabric: { kind: 'denim', base: 0x2c3a52, motif: 0x425270 }, tile: 0.1, shade: creases(0.35) }), top({ sleeve: 0.44, hem: 0.035, collar: 0.006, fit: (q, r, t) => (arm.test(r) ? 0.0145 : 0.0135 + 0.011 * Math.max(0, Math.min(1, (t.waist + 0.04 * t.H - q[1]) / (0.05 * t.H)))), fold: 0.0025, fabric: { kind: 'dots', base: 0xc4283a, motif: 0x8e1826, accent: 0xe8a0a0 }, tile: 0.1, shade: creases(0.25) }), shoes({ upper: 0x2a2a30, sole: 0xc4b69c, trim: 0x1c1c20, top: 0.0, fit: 0.007 })] }),
});
