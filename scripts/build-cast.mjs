// Builds every person in the game from MakeHuman's CC0 data. Usage: npm run cast [-- veer tara]
// Needs a checkout of github.com/makehumancommunity/makehuman, with makehuman/data linked at assets-src/makehuman.
// Output is one vertex-coloured, skinned GLB per character. No textures, and body surface hidden by clothes is removed.
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { CAST } from './cast.mjs';
import { fabricPNG } from './fabric.mjs';

const D = 'assets-src/makehuman/';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), norm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const srgb = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rngOf = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wob = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.sin(y * 1.9 - z * 1.3) * Math.sin(z * 2.1 + x * 1.1);

// ------------------------------------------------------------------ source data
const base = [], groups = {};
{
  let g = '';
  for (const l of fs.readFileSync(D + '3dobjs/base.obj', 'utf8').split('\n')) {
    const p = l.trim().split(/\s+/);
    if (p[0] === 'v') base.push(p.slice(1, 4).map(Number));
    else if (p[0] === 'g') groups[(g = p[1])] ??= [];
    else if (p[0] === 'f') groups[g].push(p.slice(1).map((s) => parseInt(s) - 1));
  }
}
const skel = JSON.parse(fs.readFileSync(D + 'rigs/default.mhskel')), mhw = JSON.parse(fs.readFileSync(D + 'rigs/default_weights.mhw')).weights;
const targets = new Map();
const target = (f) => {
  if (!targets.has(f)) targets.set(f, fs.readFileSync(`${D}targets/${f}.target`, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/).map(Number)));
  return targets.get(f);
};

// The game skeleton: [name, parent, MakeHuman joint at its head, canonical direction in the T-pose]
const S = (s, x) => [[`upperArm${s}`, 'chest', `upperarm01.${s}`, [x, 0, 0]], [`foreArm${s}`, `upperArm${s}`, `lowerarm01.${s}`, [x, 0, 0]], [`hand${s}`, `foreArm${s}`, `wrist.${s}`, [x, 0, 0]], [`fingers${s}`, `hand${s}`, `finger3-1.${s}`, [x, 0, 0]],
  [`thigh${s}`, 'hips', `upperleg01.${s}`, [0, -1, 0]], [`shin${s}`, `thigh${s}`, `lowerleg01.${s}`, [0, -1, 0]], [`foot${s}`, `shin${s}`, `foot.${s}`, null]];
const BONES = [['hips', null, 'root', null], ['spine', 'hips', 'spine04', null], ['chest', 'spine', 'spine02', null], ['neck', 'chest', 'neck01', null], ['head', 'neck', 'head', null], ...S('L', 1), ...S('R', -1)];
const boneIndex = Object.fromEntries(BONES.map((b, i) => [b[0], i])), byMH = Object.fromEntries(BONES.map((b) => [b[2], b[0]]));
const toGame = (mh) => {
  if (/^(finger[2-5])-/.test(mh)) return `fingers${mh.slice(-1)}`;
  if (/^finger1|^metacarpal/.test(mh)) return `hand${mh.slice(-1)}`;
  for (let b = mh; b; b = skel.bones[b].parent) if (byMH[b]) return byMH[b];
  return 'hips';
};
const weights = base.map(() => new Map()), lipW = new Float32Array(base.length);
// The end of the thumb goes most of the way with the fingers, so that a fist closes over it.
for (const [mh, list] of Object.entries(mhw)) { const b = boneIndex[toGame(mh)], thumb = /^finger1-[23]\.([LR])/.exec(mh), f = thumb && boneIndex[`fingers${thumb[1]}`]; for (const [i, w] of list) { if (thumb) weights[i].set(f, (weights[i].get(f) ?? 0) + w * 0.62); weights[i].set(b, (weights[i].get(b) ?? 0) + w * (thumb ? 0.38 : 1)); if (/^oris/.test(mh)) lipW[i] += w; } }
const dominant = weights.map((m) => { let b = 0, w = -1; for (const [k, v] of m) if (v > w) { w = v; b = k; } return BONES[b][0]; });

function normals(P, faces) {
  const N = new Map();
  for (const f of faces) { const n = cross(sub(P[f[2]], P[f[0]]), sub(P[f[3] ?? f[1]], P[f[1]])); for (const i of f) N.set(i, add(N.get(i) ?? [0, 0, 0], n)); }
  for (const [k, n] of N) N.set(k, norm(n));
  return N;
}

export function buildCharacter(name, c) {
  // ---------------------------------------------------------------- shape
  const P = base.map((v) => [...v]);
  const apply = (f, w) => { if (w > 0) for (const [i, x, y, z] of target(f)) { P[i][0] += x * w; P[i][1] += y * w; P[i][2] += z * w; } };
  for (const [g, gw] of Object.entries(c.gender)) for (const [a, aw] of Object.entries(c.age)) {
    for (const [e, ew] of Object.entries(c.ethnic)) apply(`macrodetails/${e}-${g}-${a}`, gw * aw * ew);
    const [m, mw] = c.muscle ?? ['averagemuscle', 1], [w, ww] = c.weight ?? ['averageweight', 1];
    for (const [mm, a1] of [[m, mw], ['averagemuscle', 1 - mw]]) for (const [wt, a2] of [[w, ww], ['averageweight', 1 - ww]]) apply(`macrodetails/universal-${g}-${a}-${mm}-${wt}`, gw * aw * a1 * a2);
  }
  for (const [f, w] of Object.entries(c.detail ?? {})) apply(f, w);
  const joint = (n) => { const ids = skel.joints[n]; return ids.reduce((s, i) => add(s, P[i], 1 / ids.length), [0, 0, 0]); };
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < 13380; i++) { lo = Math.min(lo, P[i][1]); hi = Math.max(hi, P[i][1]); }
  const root = joint(skel.bones.root.head), k = c.height / (hi - lo), H = c.height;
  for (const v of P) { v[0] = (v[0] - root[0]) * k; v[1] = (v[1] - lo) * k; v[2] = (v[2] - root[2]) * k; }
  const J = Object.fromEntries(BONES.map(([n, , mh]) => [n, joint(skel.bones[mh].head)]));
  J.fingerTipL = joint(skel.bones['finger3-3.L'].tail); J.fingerTipR = joint(skel.bones['finger3-3.R'].tail);
  const eyeL = joint(skel.bones['eye.L'].head), eyeR = joint(skel.bones['eye.R'].head);

  // ---------------------------------------------------------------- mesh parts
  const parts = new Map(), headW = new Map([[boneIndex.head, 1]]);
  let out;
  const use = (key, mat) => { if (!parts.has(key)) parts.set(key, { mat, pos: [], nor: [], col: [], jnt: [], wgt: [], uv: [], idx: [] }); out = parts.get(key); };
  const vert = (p, n, col, w, uv = [0, 0]) => {
    const q = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = q.reduce((z, x) => z + x[1], 0) || 1;
    out.pos.push(...p); out.nor.push(...n); out.col.push(...col.map((v) => clamp(v))); out.uv.push(...uv);
    for (let i = 0; i < 4; i++) { out.jnt.push(q[i]?.[0] ?? 0); out.wgt.push((q[i]?.[1] ?? 0) / s); }
    return out.pos.length / 3 - 1;
  };
  const quad = (p, q, r, s) => { out.idx.push(p, q, r); if (s !== undefined && s !== r) out.idx.push(p, r, s); };
  const cen = (f) => f.reduce((s, i) => add(s, P[i], 1 / f.length), [0, 0, 0]);
  const region = (i) => dominant[i], U = H / 1.75;
  const t = { // landmarks the tailoring rules measure from
    ankle: J.footL[1], knee: J.shinL[1], hip: J.thighL[1], waist: J.spine[1], chest: J.chest[1], neck: J.neck[1], shoulderX: J.upperArmL[0], H,
    along: (p, s) => { const o = J['upperArm' + s], e = J['hand' + s]; return dot(sub(p, o), sub(e, o)) / dot(sub(e, o), sub(e, o)); }, // 0 shoulder, 1 wrist
    armLen: len(sub(J.handL, J.upperArmL)),
    mid: (y) => { const c = [J.hips, J.spine, J.chest, J.neck]; if (y <= c[0][1]) return c[0][2]; for (let i = 0; i < 3; i++) if (y <= c[i + 1][1]) return lerp(c[i][2], c[i + 1][2], (y - c[i][1]) / (c[i + 1][1] - c[i][1])); return c[3][2]; }, // depth of the spine at a height
  };

  // Cloth is cut along the zero line of a signed field, so edges are smooth however coarse the shell is.
  const mixV = (x, y, k, tag) => {
    const w = new Map(); for (const [b, v] of x.w) w.set(b, v * (1 - k)); for (const [b, v] of y.w) w.set(b, (w.get(b) ?? 0) + v * k);
    return { id: x.id < y.id ? `${x.id}~${y.id}#${tag}` : `${y.id}~${x.id}#${tag}`, p: mix(x.p, y.p, k), n: norm(mix(x.n, y.n, k)), w, r: k < 0.5 ? x.r : y.r, cut: true };
  };
  const clip = (poly, f, tag) => {
    const inn = [], v = poly.map((q) => f(q.p, q.r));
    poly.forEach((q, i) => { const j = (i + 1) % poly.length; if (v[i] >= 0) inn.push(q); if ((v[i] >= 0) !== (v[j] >= 0)) inn.push(mixV(q, poly[j], v[i] / (v[i] - v[j]), tag)); });
    return inn.length > 2 ? inn : null;
  };
  const covers = [];
  c.garments.forEach((g, gi) => {
    const shell = groups[g.from === 'skirt' ? 'helper-skirt' : 'helper-tights'], N = normals(P, shell), field = (p, r) => g.field(p, r, t);
    if (g.cover !== false) covers.push(field);
    use(`cloth${gi}`, { name: g.leather ? 'leather' : 'cloth', rough: g.leather ? 0.5 : (g.rough ?? 0.9), tex: g.fabric });
    const seen = new Map();
    const uvOf = (q, r, near) => { // cylindrical wrap round the trunk, a leg or an arm, in metres
      let axis = [0, q.p[1], t.mid(q.p[1]) + 0.02 * U], ang, v = q.p[1], rad = 0.17;
      if (/Arm|hand|fingers/.test(r)) { const s = r.slice(-1), k = t.along(q.p, s), ax = add(J['upperArm' + s], sub(J['hand' + s], J['upperArm' + s]), k), d = sub(q.p, ax), a1 = norm(sub(J['hand' + s], J['upperArm' + s])), e1 = norm(sub([0, 0, -1], a1.map((x) => x * -a1[2]))), e2 = cross(a1, e1); ang = Math.atan2(dot(d, e2), dot(d, e1)); v = -k * t.armLen; rad = 0.055; }
      else if (/thigh|shin|foot/.test(r) && g.from !== 'skirt') { const s = r.slice(-1), k = clamp((J['thigh' + s][1] - v) / (J['thigh' + s][1] - J['foot' + s][1])), ax = mix(J['thigh' + s], J['foot' + s], k); ang = Math.atan2(q.p[0] - ax[0], q.p[2] - ax[2]); rad = 0.085; }
      else ang = Math.atan2(q.p[0] - axis[0], q.p[2] - axis[2]);
      if (near !== undefined) while (ang - near > Math.PI) ang -= 2 * Math.PI; if (near !== undefined) while (ang - near < -Math.PI) ang += 2 * Math.PI;
      return [ang, [ang * rad * (g.from === 'skirt' ? 1.1 : 1), v]];
    };
    const emit = (poly) => {
      const c0 = poly.reduce((s, q) => add(s, q.p, 1 / poly.length), [0, 0, 0]), part = g.part ? g.part(c0, poly[0].r, t) : 0, r0 = poly[0].r, near = uvOf({ p: c0 }, r0)[0], fam = /Arm|hand|fing/.test(r0) ? 'a' : /thigh|shin|foot/.test(r0) ? r0.slice(-1) : 't';
      const ids = poly.map((q) => {
        const [ang, uv] = uvOf(q, r0, near), key = `${q.id}|${part}|${fam}|${Math.round(ang / Math.PI / 2 - near / Math.PI / 2)}|${near < 0 ? 0 : 1}`;
        if (!seen.has(key)) {
          const off = (typeof g.fit === 'function' ? g.fit(q.p, q.r, t) : g.fit) + (g.fold ?? 0) * wob(q.p[0] / H * 60, q.p[1] / H * 45, q.p[2] / H * 60) + (part && g.raise ? g.raise : 0);
          const e = add(q.p, q.n, off * H); if (g.sole) e[1] = Math.max(e[1], 0.002);
          const shade = g.shade ? g.shade(q.p, q.r, t) : 1, col = (g.tint ? g.tint(q.p, part, t) : [1, 1, 1]).map((v) => v * shade);
          seen.set(key, { i: vert(e, q.n, col, q.w, uv.map((v) => v / (g.tile ?? 0.24))), e, q, col, uv });
        }
        return seen.get(key);
      });
      for (let i = 1; i < ids.length - 1; i++) out.idx.push(ids[0].i, ids[i].i, ids[i + 1].i);
      // Turn a hem under wherever the cloth was cut, so it has visible thickness.
      ids.forEach((x, i) => { const y = ids[(i + 1) % ids.length]; if (x.q.edge && y.q.edge) { const rim = (z) => vert(add(z.e, z.q.n, -0.006 * H), z.q.n, z.col.map((v) => v * 0.45), z.q.w, z.uv); quad(y.i, x.i, rim(x), rim(y)); } });
    };
    for (const f of shell) {
      let poly = clip(f.map((i) => ({ id: String(i), p: P[i], n: N.get(i), w: weights[i], r: region(i) })), field, 'e');
      if (!poly) continue;
      poly = poly.map((q) => (q.cut ? { ...q, edge: true } : q));
      let polys = [poly];
      (g.cuts ?? []).forEach((cut, ci) => { polys = polys.flatMap((q) => [clip(q, (p, r) => cut(p, r, t), 'c' + ci), clip(q, (p, r) => -cut(p, r, t) - 1e-9, 'c' + ci)].filter(Boolean)); });
      polys.forEach(emit);
    }
  });

  // ---------------------------------------------------------------- body: only what the clothes leave visible is written
  const skin = srgb(c.skin), lip = srgb(c.lips ?? 0x8a4a3c), hairC = srgb(c.hair.color), h = c.hair;
  const BN = normals(P, groups.body), headIds = []; for (let i = 0; i < 13380; i++) if (region(i) === 'head') headIds.push(i);
  const lipIds = headIds.filter((i) => lipW[i] > 0.8), mouth = lipIds.reduce((s, i) => add(s, P[i], 1 / lipIds.length), [0, 0, 0]);
  const ex = Math.abs(eyeL[0]), fh = eyeL[1] - mouth[1];                     // eye spacing and eye-to-mouth distance scale the face paint
  const crownY = Math.max(...headIds.map((i) => P[i][1])), headC = [0, lerp(eyeL[1], crownY, 0.18), J.head[2] + 0.012 * U];
  const skullZ = Math.max(...headIds.filter((i) => P[i][1] > eyeL[1] + fh * 0.6).map((i) => P[i][2]));
  const templeX = Math.max(...headIds.filter((i) => Math.abs(P[i][1] - eyeL[1] - fh * 0.55) < fh * 0.12).map((i) => Math.abs(P[i][0])));
  const isEar = (p) => Math.abs(p[0]) > templeX * 0.985 && p[1] < eyeL[1] + fh * 0.4 && p[1] > eyeL[1] - fh * 1.0;
  const earV = headIds.filter((i) => isEar(P[i])), ear = earV.reduce((q, i) => add(q, P[i], 1 / earV.length), [0, 0, 0]);
  const hairField = (p) => { // positive where hair grows; arcs over the brow, squares off at the temple, drops behind the ear
    const fz = clamp((p[2] - headC[2]) / (skullZ - headC[2]), -1, 1), y = (p[1] - eyeL[1]) / fh, side = Math.abs(p[0]) / ex;
    const front = (h.front ?? 1.02) + (h.peak ?? 0.1) * Math.cos(side * 1.5), line = fz > 0.62 ? front : fz > 0.18 ? lerp(h.temple ?? -0.15, front, ss(0.3, 0.62, fz)) : lerp(h.back ?? -1.15, h.temple ?? -0.15, ss(-0.15, 0.18, fz));
    const round = Math.abs(p[0]) > templeX * 0.8 ? Math.hypot((p[1] - ear[1]) * 0.85, p[2] - ear[2] - 0.004 * U) - fh * 0.44 : 1;
    return Math.min((y - line) * fh, round);
  };
  use('skin', { name: 'skin', rough: 0.58 });
  const visible = groups.body.filter((f) => !covers.some((fn) => f.every((i) => fn(P[i], region(i)) > 0.014 * H)));
  const bmap = new Map(), G = (u, v, s) => Math.exp(-(u * u + v * v) / (s * s));
  const cool = srgb(0x5b4038), blush = srgb(c.blush ?? 0xb0523f), glow = srgb(0xe0a878);
  for (const f of visible) quad(...f.map((i) => {
    if (!bmap.has(i)) {
      const p = P[i], n = BN.get(i), r = region(i);
      let col = skin.map((v) => v * (1 + 0.05 * wob(p[0] / U * 46, p[1] / U * 46, p[2] / U * 46)));
      if (/fingers|hand|foot/.test(r)) { if (n[1] < -0.25) col = mix(col, srgb(c.palm ?? 0xc99a78), 0.45); const nail = /fingers/.test(r) ? 0.12 : 0; col = mix(col, blush, nail); }
      if (/foreArm|shin/.test(r)) { const j = J[r]; col = mix(col, cool, 0.18 * G(len(sub(p, j)), 0, 0.05 * U)); }
      if (r === 'head' || r === 'neck') {
        const u = Math.abs(p[0]) / ex, v = (p[1] - eyeL[1]) / fh, fz = p[2] > headC[2] + 0.02 * U ? 1 : 0; // face units: eyes at (1,0), mouth at (0,-1)
        const lipA = clamp((lipW[i] - 0.5) * 2.4) * ss(1.05, 0.8, u) * ss(0.42, 0.3, Math.abs(v + 1));
        const add2 = (tone, k) => { col = mix(col, tone, k * fz * (1 - lipA)); };
        add2(blush, 0.2 * G(u - 1.25, v + 0.52, 0.5)); add2(blush, 0.16 * G(u, v + 0.5, 0.28));       // cheeks and nose tip
        add2(glow, 0.16 * G(u - 1.3, v + 0.28, 0.24)); add2(glow, 0.13 * G(u, v - 0.75, 0.55)); add2(glow, 0.14 * G(u, v + 0.25, 0.13)); // cheekbone, brow, bridge
        add2(cool, 0.42 * G(u - 1, (v - 0.12) * 1.3, 0.36)); add2(cool, 0.2 * G(u - 0.92, v + 0.2, 0.2)); // lids and under-eye
        add2(cool, 0.32 * G(u - 0.2, v + 0.6, 0.09)); add2(cool, 0.2 * G(u, v + 1.32, 0.2)); add2(cool, 0.26 * G(u - 1.75, v + 0.95, 0.42)); // nostrils, under lip, jaw hollow
        const line = G(0, (v + 1 + (c.lipLine ?? 0)) * 1, 0.055) * lipA; col = mix(mix(col, lip, lipA * 0.85), cool, line * 0.6);
        if (c.beard) { // short beard: jaw, chin and upper lip, with a clean lower edge
          const jaw = ss(-0.5, -1.12, v - Math.max(0, u - 1.25) * 0.5) * ss(0.35, 0.95, u + (v < -1.22 ? 1 : 0) + (v < -0.62 && v > -0.95 && u < 0.95 ? 1 : 0)) * ss(-2.15, -1.9, v) * ss(-0.35, 0.1, (p[2] - headC[2]) / (skullZ - headC[2]));
          col = mix(col, hairC, clamp(jaw * (1 - lipA)) * c.beard * (0.85 + 0.15 * wob(p[0] * 900, p[1] * 900, p[2] * 900)));
        }
        if (h.style !== 'none') col = mix(col, hairC, 0.62 * ss(-0.11, 0.02, hairField(p) / fh) * (p[1] > eyeL[1] - fh * 1.3 ? 1 : 0)); // soft hairline
      }
      bmap.set(i, vert(p, n, col, weights[i]));
    }
    return bmap.get(i);
  }));

  // Eyes: spheres with a crisp iris, kept glossy so they catch the sky.
  use('eye', { name: 'eye', rough: 0.12 });
  const eyeIds = groups['helper-l-eye'].flat(), er = Math.max(...eyeIds.map((i) => len(sub(P[i], eyeL)))) * 0.985;
  for (const e of [eyeL, eyeR]) {
    const iris = c.iris ?? 0x43240f, rings = [[0, 0x030303], [0.19, 0x030303], [0.21, iris, 1.7], [0.36, iris, 1.1], [0.45, iris, 0.35], [0.5, 0xd8d0c4], [0.8, 0xcfc4b6], [1.15, 0xb79a88], [1.7, 0x8a6a5c]];
    let prev = null;
    for (const [a, col, k = 1] of rings) {
      const ring = []; for (let s = 0; s < 18; s++) { const th = (s / 18) * Math.PI * 2, n = [Math.sin(a) * Math.cos(th), Math.sin(a) * Math.sin(th), Math.cos(a)], lid = a < 0.5 ? 1 : lerp(1, 0.55, ss(0.1, 0.7, n[1])); ring.push(vert(add(e, n, er), n, srgb(col).map((v) => v * k * lid * (a > 0.2 && a < 0.4 && s % 2 ? 0.8 : 1)), headW)); }
      if (prev) for (let s = 0; s < 18; s++) { const q = (s + 1) % 18; quad(prev[s], ring[s], ring[q], prev[q]); }
      prev = ring;
    }
  }

  // ---------------------------------------------------------------- hair, brows, moustache, lashes
  const nearestHead = (p, front) => { let b = headIds[0], d = 1e9; for (const i of headIds) { const q = P[i]; if (!front && isEar(q)) continue; if (front && q[2] < headC[2]) continue; const e = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + ((q[2] - p[2]) ** 2) * (front ? 0.05 : 1); if (e < d) { d = e; b = i; } } return b; };
  const onFace = (x, y) => { // smooth height of the face surface at (x, y): inverse-distance over the closest vertices
    let z = 0, s = 0, n = [0, 0, 0]; for (const i of headIds) { const q = P[i]; if (q[2] < headC[2] + 0.01 * U) continue; const e = (q[0] - x) ** 2 + (q[1] - y) ** 2, w = 1 / (e * e + 1e-13); if (e < 4e-4) { z += q[2] * w; s += w; n = add(n, BN.get(i), w); } }
    return [[x, y, s ? z / s : eyeL[2]], norm(n)];
  };
  const strip = (pts, lift, tone) => { // a tapered ribbon lying on the face; pts = [x, y, halfWidth]
    let prev = null; pts.forEach(([x, y, w], k) => { const nx = pts[Math.min(k + 1, pts.length - 1)], pv = pts[Math.max(k - 1, 0)], dx = nx[0] - pv[0], dy = nx[1] - pv[1], l = Math.hypot(dx, dy) || 1, v = [1, 0, -1].map((q) => { const [a, n] = onFace(x - (dy / l) * w * q, y + (dx / l) * w * q); return vert(add(a, n, lift * (q ? 0.55 : 1)), n, hairC.map((z) => z * tone * (q ? 0.8 : 1.3)), headW); }); if (prev) { quad(prev[0], v[0], v[1], prev[1]); quad(prev[1], v[1], v[2], prev[2]); } prev = v; });
  };
  use('hair', { name: 'hair', rough: 0.5 });
  if (c.brows !== 0) for (const s of [1, -1]) strip([...Array(10)].map((_, k) => { const u = k / 9; return [s * ex * lerp(0.42, 1.72, u), eyeL[1] + fh * (0.36 + (c.browArch ?? 0.12) * Math.sin(Math.pow(u, 1.35) * 2.75) - 0.03 * u), fh * 0.052 * (c.brows ?? 1) * Math.pow(Math.sin(Math.PI * clamp(0.1 + u * 0.88)), 0.7)]; }), 0.0034 * U, 1);
  if (c.moustache) for (const s of [1, -1]) strip([...Array(9)].map((_, k) => { const u = k / 8; return [s * ex * lerp(0.02, c.moustache.span ?? 1.0, u), mouth[1] + fh * (0.235 - 0.16 * u * u + (c.moustache.curl ?? 0) * Math.max(0, u - 0.62) * 1.6), fh * 0.085 * (c.moustache.w ?? 1) * Math.pow(Math.sin(Math.PI * clamp(0.28 + u * 0.7)), 0.8)]; }), 0.0045 * U, 1);
  for (const g of ['helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2']) {
    const upper = g.endsWith('2'); if (!upper && !(c.kajal ?? 0)) continue;
    const LN = normals(P, groups[g]), m = new Map(); for (const f of groups[g]) quad(...f.map((i) => { if (!m.has(i)) m.set(i, vert(P[i], LN.get(i), [0.01, 0.008, 0.008], headW)); return m.get(i); }));
  }
  const rnd = rngOf(name.length * 977 + name.charCodeAt(name.length - 1) * 31), blob = (o, ax, rx, ry, rz, col, w, seg = 12) => {
    const x = norm(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), z = cross(x, ax), rows = [];
    for (let a = 0; a <= 8; a++) { const row = [], th = (a / 8) * Math.PI; for (let b = 0; b <= seg; b++) { const ph = (b / seg) * Math.PI * 2, l = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], q = add(add(x.map((v) => v * l[0] * rx), ax, l[1] * ry), z, l[2] * rz), n = norm(add(add(x.map((v) => v * l[0] / rx), ax, l[1] / ry), z, l[2] / rz)), groove = 0.72 + 0.28 * Math.abs(Math.sin(ph * 5 + l[1] * 3)); row.push(vert(add(o, q), n, col.map((v) => v * groove), w)); } rows.push(row); }
    for (let a = 0; a < 8; a++) for (let b = 0; b < seg; b++) quad(rows[a][b], rows[a][b + 1], rows[a + 1][b + 1], rows[a + 1][b]);
  };
  if (h.style !== 'none') {
    const scalpIds = new Set(), m = new Map(), tip = srgb(h.tip ?? h.color);
    for (const f of groups.body) {
      if (!f.every((i) => region(i) === 'head')) continue;
      const poly = clip(f.map((i) => ({ id: String(i), p: P[i], n: BN.get(i), w: headW, r: 'head' })), hairField, 'h');
      if (!poly) continue;
      const ids = poly.map((q) => { if (!m.has(q.id)) { const d = clamp(hairField(q.p) / (0.03 * U)); m.set(q.id, vert(add(q.p, q.n, 0.0012 * U + h.thick * Math.sqrt(d)), q.n, hairC.map((v) => v * 0.8), headW)); if (!q.cut && !isEar(q.p)) scalpIds.add(+q.id); } return m.get(q.id); });
      for (let k = 1; k < ids.length - 1; k++) out.idx.push(ids[0], ids[k], ids[k + 1]);
    }
    const ids = [...scalpIds], whorl = add(headC, [0.012 * U, crownY - headC[1], -0.045 * U]);
    for (let q = 0; q < h.tufts; q++) {
      const i = ids[Math.floor(rnd() * ids.length)], L = h.length * (0.7 + rnd() * 0.6) * (h.vary ? h.vary(sub(P[i], headC), U) : 1), W = h.width * (0.7 + rnd() * 0.6), tone = 0.72 + rnd() * 0.36, layer = rnd();
      let over = 0, p = add(P[i], BN.get(i), h.thick), prev = null, n = BN.get(i), d = norm(h.flow(sub(P[i], headC), sub(P[i], whorl), rnd, U));
      for (let s = 0; s <= 6; s++) {
        const u = s / 6; if (hairField(p) < -(h.trim ?? 0.004) * U && ++over > 1) break; d = norm(sub(d, n.map((v) => v * dot(d, n))));                   // comb it flat
        const side = norm(cross(n, d)), w = (over ? 0.25 : 1) * W * Math.pow(1 - u, 0.45) * (0.55 + 0.45 * Math.min(1, u * 4)) + 0.0003, C = mix(hairC, tip, u * (h.tip ? 0.8 : 0)).map((v) => v * tone * (0.8 + 0.3 * u));
        const v = [vert(add(p, side, w), norm(add(n, side, 0.8)), C.map((z) => z * 0.7), headW), vert(add(p, n, w * 0.55), n, C, headW), vert(add(p, side, -w), norm(add(n, side, -0.8)), C.map((z) => z * 0.7), headW)];
        if (prev) { quad(prev[0], v[0], v[1], prev[1]); quad(prev[1], v[1], v[2], prev[2]); }
        prev = v; p = add(p, d, L / 6); d = norm(add(d, [0, -1, 0], h.gravity ?? 0.1));
        // Ride a set height above whatever is underneath: scalp, forehead or ear.
        const k = nearestHead(p), kn = BN.get(k), up = dot(sub(p, P[k]), kn), want = (0.0025 + h.lift * (0.35 + layer * 0.65) * Math.sin(Math.PI * (0.18 + u * 0.72))) * U + h.thick * clamp(hairField(p) / (0.02 * U));
        p = add(p, kn, (want - up) * 0.8); n = norm(add(n, kn, 0.9));
      }
    }
    const seat = eyeL[1] + fh * (h.style === 'braid' ? -0.22 : 0.1), far = h.style === 'braid' ? 2 : -2, nape = P[ids.reduce((b, i) => (P[i][2] + Math.abs(P[i][1] - seat) * far < P[b][2] + Math.abs(P[b][1] - seat) * far ? i : b))];
    if (h.style === 'bun') { blob(add([0, nape[1], nape[2]], [0, 0.004, -0.022].map((v) => v * U)), [0, 0.35, -0.94], 0.041 * U, 0.03 * U, 0.041 * U, hairC.map((v) => v * 1.5), headW, 20); if (h.flower) for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2; blob(add([0, nape[1], nape[2]], [Math.cos(a) * 0.041 * U, Math.sin(a) * 0.041 * U + 0.004, -0.012 * U]), [0, 0, -1], 0.0085 * U, 0.006 * U, 0.0085 * U, srgb(h.flower), headW, 6); } }
    if (h.style === 'braid') { // two strands crossing over and over, each lobe tucked under the next
      const nk = 17, gap = (h.braid * U) / (nk - 1); for (let k = 0; k < nk; k++) { const u = k / (nk - 1), s = lerp(0.03, 0.013, u) * U, y = nape[1] + 0.012 * U - u * h.braid * U, back = lerp(nape[2] - 0.004 * U, J.chest[2] - 0.125 * U, ss(0, 0.5, u)), w = new Map([[boneIndex.head, clamp(1 - u * 3.2)], [boneIndex.chest, clamp(u * 3.2)]]), S = k % 2 ? 1 : -1; for (const q of [S, -S]) blob([q * s * 0.42, y - (q === S ? 0 : gap * 0.5), back - (q === S ? s * 0.14 : 0)], norm([q * -0.75, -1, 0]), s * 0.68, Math.max(s * 1.05, gap * 0.95), s * 0.62, mix(hairC, tip, u * 0.6).map((v) => v * 1.1), w, 8); }
      blob([0, nape[1] - h.braid * U - 0.03 * U, J.chest[2] - 0.125 * U], [0, 1, 0], 0.013 * U, 0.032 * U, 0.013 * U, tip, new Map([[boneIndex.chest, 1]]), 8); use('tie', { name: 'cloth', rough: 0.9 }); blob([0, nape[1] - h.braid * U + 0.004 * U, J.chest[2] - 0.125 * U], [0, 1, 0], 0.016 * U, 0.008 * U, 0.016 * U, srgb(0xb3262e), new Map([[boneIndex.chest, 1]]), 10);
    }
  }
  if (c.turban) { // a Rajasthani pagri: overlapping rolled turns of dyed cloth
    use('turban', { name: 'cloth', rough: 0.9, tex: c.turban.fabric }); const TC = c.turban, cy = eyeL[1] + fh * 1.0, rx = Math.max(...headIds.filter((i) => Math.abs(P[i][1] - cy) < 0.012 * U).map((i) => Math.abs(P[i][0]))), zs = headIds.filter((i) => Math.abs(P[i][1] - cy) < 0.012 * U).map((i) => P[i][2]), zc = (Math.max(...zs) + Math.min(...zs)) / 2, rz = (Math.max(...zs) - Math.min(...zs)) / 2;
    for (let k = 0; k < 7; k++) {
      const tilt = [0.32, -0.3, 0.2, -0.36, 0.1, -0.15, 0.25][k], y = cy + [0.004, 0.012, 0.034, 0.044, 0.062, 0.074, 0.086][k] * U, sc = [1.06, 1.07, 1.04, 1.0, 0.86, 0.66, 0.4][k], tr = [0.021, 0.023, 0.025, 0.026, 0.027, 0.028, 0.03][k] * U, rows = [];
      for (let a = 0; a <= 36; a++) { const th = (a / 36) * Math.PI * 2, d = [Math.sin(th), 0, Math.cos(th)], o = [d[0] * rx * sc, y + Math.sin(th + k * 0.4) * tilt * 0.04 * U, zc + d[2] * rz * sc], row = []; for (let b = 0; b <= 10; b++) { const e = (b / 10) * Math.PI * 2 + Math.sin(th * 5 + k) * 0.25, rr = tr * (1 + 0.1 * Math.sin(e * 5 + th * 3)), n = [d[0] * Math.cos(e), Math.sin(e), d[2] * Math.cos(e)]; row.push(vert(add(o, n, rr), n, [1, 1, 1].map((v) => v * (0.75 + 0.25 * Math.sin(e * 5 + th * 3))), headW, [th * 0.6, e * 0.16 + k * 0.3])); } rows.push(row); }
      for (let a = 0; a < 36; a++) for (let b = 0; b < 10; b++) quad(rows[a][b], rows[a + 1][b], rows[a + 1][b + 1], rows[a][b + 1]);
    }
    use('turbanTop', { name: 'cloth', rough: 0.9, tex: TC.fabric }); blob([0, cy + 0.05 * U, zc], [0, 1, 0], rx * 0.95, 0.05 * U, rz * 0.95, [0.9, 0.9, 0.9], headW, 20);
  }
  // Brass and gold.
  use('metal', { name: 'metal', rough: 0.28, metal: 1 });
  const torus = (o, u, v, R, tr, col, w, nseg = 26) => { const ax = norm(cross(u, v)), rows = []; for (let i = 0; i < nseg; i++) { const a = (i / nseg) * Math.PI * 2, dr = add(u.map((x) => x * Math.cos(a)), v, Math.sin(a)), row = []; for (let q = 0; q < 7; q++) { const e = (q / 7) * Math.PI * 2, n = add(dr.map((x) => x * Math.cos(e)), ax, Math.sin(e)); row.push(vert(add(add(o, dr, R), n, tr), n, srgb(col), w)); } rows.push(row); } rows.forEach((x, i) => { const n = rows[(i + 1) % nseg]; for (let q = 0; q < 7; q++) quad(x[q], n[q], n[(q + 1) % 7], x[(q + 1) % 7]); }); };
  for (const b of c.rings ?? []) for (let k = 0; k < (b.count ?? 1); k++) { const A = J[b.bone], B = J[b.to], ax = norm(sub(B, A)), u = norm(cross(ax, [0, 0, 1])), v = cross(ax, u); torus(add(A, sub(B, A), b.at - k * 0.03), u, v, b.r, b.t, b.colors ? b.colors[k % b.colors.length] : b.color, new Map([[boneIndex[b.bone], 1]])); }
  if (c.earrings) for (const s of [1, -1]) { const lobe = headIds.filter((i) => Math.sign(P[i][0]) === s && Math.abs(P[i][1] - (eyeL[1] - fh * 0.62)) < 0.004 * U).reduce((b, i) => (Math.abs(P[i][0]) > Math.abs(P[b]?.[0] ?? 0) ? i : b), -1); if (lobe >= 0) torus(add(P[lobe], [s * 0.001, -0.011 * U, 0]), [0, 0, 1], [0, 1, 0], c.earrings * U, 0.0014 * U, 0xe0ac45, headW, 16); }
  if (c.bindi) { use('bindi', { name: 'skin', rough: 0.6 }); const [a, n] = onFace(0, eyeL[1] + fh * 0.42), x = norm(cross([0, 1, 0], n)), y = cross(n, x), o = vert(add(a, n, 0.0014), n, srgb(c.bindi), headW), ring = [...Array(12)].map((_, k) => vert(add(add(add(a, n, 0.0011), x, Math.cos(k / 6 * Math.PI) * 0.0042 * U), y, Math.sin(k / 6 * Math.PI) * 0.0042 * U), n, srgb(c.bindi), headW)); ring.forEach((q, k) => out.idx.push(o, q, ring[(k + 1) % 12])); }

  // ---------------------------------------------------------------- skeleton
  // Bones are canonical: identity orientation means a T-pose facing +Z. The bind pose carries whatever rotation the
  // source mesh had, so the game can drive any character with the same angles.
  const doc = new Document(), buf = doc.createBuffer(), sk = doc.createSkin(name), nodes = {}, tip = { handL: J.fingersL, handR: J.fingersR, fingersL: J.fingerTipL, fingersR: J.fingerTipR };
  const child = Object.fromEntries(BONES.filter((b) => b[1] && b[3]).map((b) => [b[1], b[0]])), ibm = [], canon = {};
  for (const [n, parent, , dir] of BONES) {
    const end = tip[n] ?? (/upperArm|foreArm|thigh/.test(n) ? J[child[n]] : /shin/.test(n) ? J[n.replace('shin', 'foot')] : null);
    let R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; // columns
    if (dir && end) { // smallest rotation taking the canonical direction to the modelled one
      const a = dir, b = norm(sub(end, J[n])), v = cross(a, b), co = dot(a, b), f = 1 / (1 + co);
      R = [co + v[0] * v[0] * f, v[2] + v[0] * v[1] * f, -v[1] + v[0] * v[2] * f, -v[2] + v[0] * v[1] * f, co + v[1] * v[1] * f, v[0] + v[1] * v[2] * f, v[1] + v[0] * v[2] * f, -v[0] + v[1] * v[2] * f, co + v[2] * v[2] * f];
    }
    const p = J[n], c0 = R.slice(0, 3), c1 = R.slice(3, 6), c2 = R.slice(6, 9);
    ibm.push(c0[0], c1[0], c2[0], 0, c0[1], c1[1], c2[1], 0, c0[2], c1[2], c2[2], 0, -dot(c0, p), -dot(c1, p), -dot(c2, p), 1);
    const pdir = parent && BONES[boneIndex[parent]][3], local = !parent ? p : pdir ? pdir.map((v) => v * len(sub(p, J[parent]))) : sub(p, J[parent]);
    canon[n] = local;
    nodes[n] = doc.createNode(n).setTranslation(local); if (parent) nodes[parent].addChild(nodes[n]); sk.addJoint(nodes[n]);
  }
  const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  sk.setInverseBindMatrices(acc('MAT4', new Float32Array(ibm))).setSkeleton(nodes.hips);
  const mesh3 = doc.createMesh(name), clean = (v) => (Number.isFinite(v) ? v : 0);
  let tris = 0; const textures = new Map();
  // Parts that share a look are merged so a person costs only a few draw calls.
  const merged = new Map();
  for (const o of parts.values()) {
    if (!o.idx.length) continue;
    const key = JSON.stringify(o.mat), m = merged.get(key);
    if (!m) { merged.set(key, o); continue; }
    const base0 = m.pos.length / 3; for (const k2 of ['pos', 'nor', 'col', 'jnt', 'wgt', 'uv']) for (const v of o[k2]) m[k2].push(v); for (const i of o.idx) m.idx.push(i + base0);
  }
  for (const o of merged.values()) {
    const nv = o.pos.length / 3, col = new Uint16Array(nv * 4), wg = new Uint8Array(nv * 4); tris += o.idx.length / 3;
    for (let i = 0; i < nv; i++) { for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.round(clamp(clean(o.col[i * 3 + q])) * 65535); col[i * 4 + 3] = 65535; let s = 0; for (let q = 1; q < 4; q++) s += wg[i * 4 + q] = Math.round(o.wgt[i * 4 + q] * 255); wg[i * 4] = 255 - s; }
    const mat = doc.createMaterial(o.mat.name).setRoughnessFactor(o.mat.rough).setMetallicFactor(o.mat.metal ?? 0).setDoubleSided(/cloth|hair|leather/.test(o.mat.name));
    if (o.mat.tex) { const k2 = JSON.stringify(o.mat.tex); if (!textures.has(k2)) textures.set(k2, doc.createTexture(o.mat.tex.kind).setImage(fabricPNG(o.mat.tex)).setMimeType('image/png')); mat.setBaseColorTexture(textures.get(k2)); }
    const prim = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc('VEC3', new Float32Array(o.pos.map(clean)))).setAttribute('NORMAL', acc('VEC3', new Int8Array(o.nor.map((v) => Math.round(clean(v) * 127)))).setNormalized(true)).setAttribute('COLOR_0', acc('VEC4', col).setNormalized(true))
      .setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(o.jnt))).setAttribute('WEIGHTS_0', acc('VEC4', wg).setNormalized(true)).setIndices(acc('SCALAR', nv > 65535 ? new Uint32Array(o.idx) : new Uint16Array(o.idx)));
    if (o.mat.tex) prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(o.uv.map(clean))));
    mesh3.addPrimitive(prim);
  }
  doc.createScene(name).addChild(nodes.hips).addChild(doc.createNode(name).setMesh(mesh3).setSkin(sk));
  doc.getRoot().getAsset().copyright = 'CC0-1.0. Body data from MakeHuman (CC0).';
  return { doc, tris };
}

const only = process.argv.slice(2);
fs.mkdirSync('public/models', { recursive: true });
for (const [name, c] of Object.entries(CAST)) {
  if (only.length && !only.includes(name)) continue;
  const { doc, tris } = buildCharacter(name, c), f = `public/models/${name}.glb`;
  await new NodeIO().write(f, doc);
  console.log(name.padEnd(8), tris, 'tris', (fs.statSync(f).size / 1024).toFixed(0), 'KB');
}
