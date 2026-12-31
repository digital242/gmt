// The surroundings, drawn: static detail for the six places, emitted into the chunk
// batches so it streams, culls and disposes with the street it stands on. Most of it goes
// in `detail` (drawn within 95 m, less on a phone); the tunnel shell, portals, floodlight
// masts and the summit cairn go in `shell` so the place reads from down the road.
// Props a car should answer to are wrapped in brittle(): bollards, markers, reflectors and
// port crates shear off like the lamps and signs already do.
import { hash2 } from '../core/math.js';
import { brittle } from './brittle.js';
import { MAKERS } from './makers.js';
import { PASS_EDGE, TUNNEL, inChunk, roadPoint } from './surroundings-plan.js';

const NEON_WORDS = ['RAAT RANI', 'NEON', 'BAR', 'DISCO', 'HOTEL', '24 HOURS', 'CLUB', 'DANCE'];
const mul = (hex, k) => ((Math.min(255, ((hex >> 16) & 255) * k) << 16) | (Math.min(255, ((hex >> 8) & 255) * k) << 8) | Math.min(255, (hex & 255) * k)) >>> 0;

/** A prop's own frame: u along its heading, v to its right, h up from its ground. */
function frame(q) {
  const T = [q.tx, q.tz], N = [-q.tz, q.tx];
  return {
    T, N,
    at: (u, v, h) => [q.x + T[0] * u + N[0] * v, q.y + h, q.z + T[1] * u + N[1] * v],
  };
}
function quad(b, m, pts, n, hex, shade = 1, uvs) { b.poly(m, pts, n, hex, shade, uvs); }
/** An oriented box in the prop's frame. */
function box(b, m, f, u0, u1, v0, v1, h0, h1, hex) {
  const c = (u, v, h) => f.at(u, v, h), U = [f.T[0], 0, f.T[1]], V = [f.N[0], 0, f.N[1]];
  quad(b, m, [c(u0, v0, h1), c(u0, v1, h1), c(u1, v1, h1), c(u1, v0, h1)], [0, 1, 0], hex);
  quad(b, m, [c(u0, v1, h0), c(u1, v1, h0), c(u1, v1, h1), c(u0, v1, h1)], V, mul(hex, 0.88));
  quad(b, m, [c(u1, v0, h0), c(u0, v0, h0), c(u0, v0, h1), c(u1, v0, h1)], [-V[0], 0, -V[2]], mul(hex, 0.8));
  quad(b, m, [c(u1, v1, h0), c(u1, v0, h0), c(u1, v0, h1), c(u1, v1, h1)], U, mul(hex, 0.94));
  quad(b, m, [c(u0, v0, h0), c(u0, v1, h0), c(u0, v1, h1), c(u0, v0, h1)], [-U[0], 0, -U[2]], mul(hex, 0.84));
}
/** A flat ellipse lying on the ground: puddle, spill, sheen, foam. */
function flat(b, m, f, ru, rv, h, hex, shade = 1) {
  const pts = [], uvs = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pts.push(f.at(Math.cos(a) * ru, -Math.sin(a) * rv, h)); uvs.push([Math.cos(a) * 0.5 + 0.5, Math.sin(a) * 0.5 + 0.5]); }
  quad(b, m, pts, [0, 1, 0], hex, shade, uvs);
}
const solid = (out, q, r, h) => MAKERS.solid(out, q.x - r, q.y - 1, q.z - r, q.x + r, q.y + h, q.z + r);

/** One breakable prop: drawn, collided, and sheared off by a fast enough car. */
function breakable(out, q, kind, h, r, draw) {
  brittle(out, kind, { h, at: { x: q.x, z: q.z } }, () => { draw(); solid(out, q, r, h); });
}

const DRAW = {
  // ---------------------------------------------------------- neon street
  neonSign(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 0.7)) return;
    const f = frame(q), D = out.detail, side = Math.sign(q.off) || 1;
    box(D, 'metal', f, -0.09, 0.09, -0.09, 0.09, 0, 4.6, 0x2c2e33);
    box(D, 'dark', f, -1.7, 1.7, -0.14, 0.14, 3.1, 4.35, 0x14151c);
    // The lit face looks at the traffic; the back is a dimmer echo of it.
    const face = -side, v = face * 0.16;
    quad(D, 'glow', [f.at(-1.62, v, 3.18), f.at(1.62, v, 3.18), f.at(1.62, v, 4.27), f.at(-1.62, v, 4.27)],
      [f.N[0] * face, 0, f.N[1] * face], q.hue);
    if (Math.abs(q.seed) % 2 === 0) {
      const word = NEON_WORDS[Math.abs(q.seed) % NEON_WORDS.length];
      out.signs.push({ text: word, at: [q.x + f.N[0] * face * 0.24, q.y + 3.72, q.z + f.N[1] * face * 0.24], n: [f.N[0] * face, f.N[1] * face], w: 3.3, h: 1.15, bg: '#101014', fg: '#ffffff', neon: `#${q.hue.toString(16).padStart(6, '0')}` });
    }
    solid(out, q, 0.28, 4.6);
  },
  spill(out, q) { flat(out.detail, 'pool', frame(q), 4.6, 2.6, 0.035, q.hue); },
  puddle(out, q) {
    const f = frame(q);
    flat(out.detail, 'pool', f, 2.6 + hash2(q.seed, 1, 3) * 2.2, 1.1 + hash2(q.seed, 2, 3) * 0.9, 0.03, q.place === 'port' ? 0xff9a3a : 0x8fb8d8);
  },
  vent(out, q) {
    const f = frame(q);
    box(out.detail, 'metal', f, -0.55, 0.55, -0.4, 0.4, 0, 0.16, 0x3a3d42);
    for (let i = -2; i <= 2; i++) box(out.detail, 'dark', f, i * 0.2 - 0.05, i * 0.2 + 0.05, -0.34, 0.34, 0.16, 0.2, 0x1c1e22);
  },
  wire(out, q) {
    // Two sagging spans across the street with a row of small bulbs.
    const f = frame(q), D = out.detail;
    for (const du of [-0.8, 0.8]) {
      let prev = null;
      for (let i = 0; i <= 10; i++) {
        const v = -12.5 + i * 2.5, h = 6.4 - Math.sin((i / 10) * Math.PI) * 1.1, p = f.at(du, v, h);
        if (prev) D.rod('dark', prev, p, 0.025, 0x14161a, 4);
        if (i % 2 === 0) D.lathe('beam', p[0], p[1] - 0.32, p[2], [[0.001, 0], [0.09, 0.1], [0.05, 0.24], [0.001, 0.3]], [0xffc46a, 0xff5a9a, 0x4ad8ff][(i / 2 + Math.abs(q.seed)) % 3], 6);
        prev = p;
      }
    }
  },
  bollard(out, q) {
    const f = frame(q);
    breakable(out, q, 'post', 0.85, 0.24, () => {
      out.detail.lathe('metal', q.x, q.y, q.z, [[0.17, 0], [0.14, 0.1], [0.14, 0.72], [0.17, 0.85]], q.place === 'port' ? 0x2c3438 : 0x22242a, 9);
      box(out.detail, 'beam', f, -0.15, 0.15, -0.15, 0.15, 0.56, 0.68, q.place === 'port' ? 0xffb020 : 0xffe9a8);
    });
  },

  // ---------------------------------------------------------- tunnel
  rib(out, q) {
    // One arch segment: the shell from this rib to the next, so the bore is continuous.
    const a = roadPoint(PASS_EDGE, q.s, 0), b = roadPoint(PASS_EDGE, Math.min(q.s + 6, TUNNEL.s1), 0);
    const prof = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, ang = Math.PI * (1 - t); prof.push([Math.cos(ang) * TUNNEL.half, Math.sin(ang) * TUNNEL.high]); }
    const at = (p, [off, h]) => [p.x + p.nx * off, p.y + h, p.z + p.nz * off];
    for (let i = 0; i < prof.length - 1; i++) {
      const p0 = prof[i], p1 = prof[i + 1];
      // Wound to face inwards, into the bore.
      const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      const n = [-mid[0] / TUNNEL.half, -mid[1] / TUNNEL.high, 0];
      const nl = Math.hypot(n[0], n[1]) || 1;
      const normal = [a.nx * (n[0] / nl), n[1] / nl, a.nz * (n[0] / nl)];
      quad(out.shell, 'stone', [at(a, p0), at(b, p0), at(b, p1), at(a, p1)], normal, i % 2 ? 0x6a655c : 0x746e63);
    }
    // The rib itself stands proud of the shell, and a light strip runs over the crown.
    const f = frame(q);
    for (let i = 0; i < prof.length - 1; i++) {
      const [o0, h0] = prof[i], [o1, h1] = prof[i + 1];
      out.detail.rod('metal', f.at(0, o0 * 0.985, h0 * 0.985), f.at(0, o1 * 0.985, h1 * 0.985), 0.14, 0x3c4046, 5);
    }
    box(out.detail, 'beam', f, -2.9, 2.9, -0.3, 0.3, TUNNEL.high - 0.42, TUNNEL.high - 0.24, 0xffd9a0);
    // Wall bases are solid, well clear of the tar.
    for (const side of [1, -1]) {
      const w = roadPoint(PASS_EDGE, q.s + 3, side * (TUNNEL.half + 0.5));
      MAKERS.solid(out, w.x - 1.1, w.y - 1, w.z - 1.1, w.x + 1.1, w.y + 3.2, w.z + 1.1);
    }
  },
  guide(out, q) {
    const f = frame(q), side = Math.sign(q.off) || 1;
    box(out.detail, 'beam', f, -0.7, 0.7, -side * 0.1, side * 0.06, 0.55, 0.78, 0xffa63a);
    box(out.detail, 'metal', f, -0.8, 0.8, side * 0.02, side * 0.2, 0.42, 0.9, 0x2e3238);
  },
  portal(out, q) {
    // The face the mountain shows the road: a stone brow over the mouth, wing walls, a name.
    const f = frame(q), S = out.shell;
    for (const side of [1, -1]) {
      box(S, 'stone', f, -1.2, 1.2, side * TUNNEL.half - 0.8, side * TUNNEL.half + 2.6, -1, 6.4, 0x7a7264);
      box(S, 'rock', f, -1.6, 1.6, side * (TUNNEL.half + 2.2), side * (TUNNEL.half + 6.5), -1, 9.5, 0x655e52);
      const w = roadPoint(PASS_EDGE, q.s, side * (TUNNEL.half + 1.2));
      MAKERS.solid(out, w.x - 1.4, w.y - 1, w.z - 1.4, w.x + 1.4, w.y + 6.4, w.z + 1.4);
    }
    box(S, 'stone', f, -1.2, 1.2, -TUNNEL.half - 0.8, TUNNEL.half + 0.8, TUNNEL.high - 0.4, TUNNEL.high + 2.2, 0x7a7264);
    const out_ = q.s === TUNNEL.s0 ? -1 : 1;
    out.signs.push({ text: 'BAAGH PAHAD', at: [q.x + q.tx * out_ * 1.35, q.y + TUNNEL.high + 0.9, q.z + q.tz * out_ * 1.35], n: [q.tx * out_, q.tz * out_], w: 7.5, h: 1.3, bg: '#1c1e22', fg: '#f0c040', lit: true });
  },

  // ---------------------------------------------------------- mountain pass
  reflector(out, q) {
    const f = frame(q);
    breakable(out, q, 'post', 0.95, 0.2, () => {
      box(out.detail, 'paint', f, -0.06, 0.06, -0.06, 0.06, 0, 0.95, 0xe8e4da);
      box(out.detail, 'beam', f, -0.13, 0.13, -0.09, 0.09, 0.68, 0.9, 0xff4030);
    });
  },
  rockfall(out, q) {
    const D = out.detail, n = 3 + Math.floor(hash2(q.seed, 1, 7) * 3);
    for (let i = 0; i < n; i++) {
      const a = hash2(q.seed, i, 11) * 6.28, r = hash2(q.seed, i, 13) * 1.7, s = 0.35 + hash2(q.seed, i, 17) * 0.85;
      D.lathe('rock', q.x + Math.cos(a) * r, q.y - s * 0.35, q.z + Math.sin(a) * r, [[s, 0], [s * 0.82, s * 0.55], [s * 0.4, s * 1.05], [0.02, s * 1.3]], 0x6e675c, 7);
    }
    solid(out, q, 1.1, 1.1);
  },
  chevron(out, q) {
    const f = frame(q), side = Math.sign(q.off) || 1;
    breakable(out, q, 'board', 1.5, 0.3, () => {
      box(out.detail, 'metal', f, -0.07, 0.07, -0.07, 0.07, 0, 1.5, 0x4a4e54);
      box(out.detail, 'paint', f, -0.85, 0.85, -0.06, 0.06, 0.95, 1.55, 0xf0b010);
      for (const du of [-0.45, 0.05]) box(out.detail, 'dark', f, du, du + 0.3, -side * 0.09, -side * 0.05, 1.02, 1.48, 0x14161a);
    });
  },
  mist() { /* the view breathes it in and out; nothing to bake */ },
  pine(out, q) {
    const D = out.detail, h = 4.5 + hash2(q.seed, 2, 5) * 3;
    D.lathe('wood', q.x, q.y - 0.3, q.z, [[0.24, 0], [0.15, h * 0.45], [0.08, h * 0.8]], 0x4c3826, 7);
    for (let i = 0; i < 3; i++) {
      const y = h * (0.42 + i * 0.2), r = (1 - i * 0.26) * 1.7, lean = 0.35 + i * 0.12;
      D.lathe('leaf', q.x + lean, q.y + y, q.z, [[r, 0], [r * 0.55, h * 0.16], [0.03, h * 0.3]], i % 2 ? 0x2e5230 : 0x355c34, 8);
    }
    solid(out, q, 0.35, h);
  },
  cairn(out, q) {
    const S = out.shell;
    for (let i = 0; i < 6; i++) {
      const r = 1.5 - i * 0.2;
      S.lathe('stone', q.x, q.y + i * 0.52, q.z, [[r, 0], [r * 0.86, 0.34], [r * 0.6, 0.52]], i % 2 ? 0x8a8274 : 0x7c7466, 9);
    }
    // Prayer flags on a line from the cairn towards the road.
    const f = frame(q), top = f.at(0, 0, 4.4), foot = f.at(3.5, -5.5, 0.4);
    out.detail.rod('wood', f.at(0, 0, 3), top, 0.05, 0x5c4632, 5);
    out.detail.rod('dark', top, foot, 0.02, 0x2a2c30, 4);
    const FLAG = [0x2f6ad8, 0xf2f0e8, 0xd83a2f, 0x2f9a4a, 0xf0c020];
    for (let i = 1; i <= 9; i++) {
      const t = i / 10, p = [top[0] + (foot[0] - top[0]) * t, top[1] + (foot[1] - top[1]) * t - Math.sin(t * Math.PI) * 0.4, top[2] + (foot[2] - top[2]) * t];
      box(out.detail, 'cloth', { at: (u, v, h) => [p[0] + u, p[1] + h, p[2] + v], T: [1, 0], N: [0, 1] }, -0.26, 0.26, -0.02, 0.02, -0.62, 0, FLAG[i % 5]);
    }
    solid(out, q, 1.5, 3.4);
  },

  // ---------------------------------------------------------- desert road
  scrub(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 0.9)) return;
    const D = out.detail, dry = [0x8a7a44, 0x7a6c3c, 0x96854e][Math.abs(q.seed) % 3];
    for (let i = 0; i < 5; i++) {
      const a = hash2(q.seed, i, 23) * 6.28, r = 0.3 + hash2(q.seed, i, 29) * 0.7, h = 0.4 + hash2(q.seed, i, 31) * 0.65;
      D.rod('leaf', [q.x, q.y, q.z], [q.x + Math.cos(a) * r, q.y + h, q.z + Math.sin(a) * r], 0.035, dry, 4);
      D.lathe('leaf', q.x + Math.cos(a) * r, q.y + h - 0.12, q.z + Math.sin(a) * r, [[0.3, 0], [0.16, 0.22], [0.02, 0.4]], dry, 6);
    }
  },
  marker(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 0.5)) return;
    const f = frame(q);
    breakable(out, q, 'post', 1.05, 0.22, () => {
      box(out.detail, 'paint', f, -0.09, 0.09, -0.09, 0.09, 0, 1.05, 0xe6e0d0);
      box(out.detail, 'paint', f, -0.1, 0.1, -0.1, 0.1, 0.78, 1.05, 0xc83a26);
    });
  },
  cracks(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 2.4)) return;
    const f = frame(q), D = out.detail;
    for (let i = 0; i < 7; i++) {
      const u = (hash2(q.seed, i, 37) - 0.5) * 7, v = (hash2(q.seed, i, 39) - 0.5) * 7, s = 0.9 + hash2(q.seed, i, 41) * 1.3;
      flat(D, 'flag', { at: (a, b, h) => f.at(u + a, v + b, h) }, s, s * 0.8, 0.045, 0xc9a06a);
    }
  },
  mirage(out, q) { flat(out.detail, 'pool', frame(q), 9, 3.4, 0.04, 0xbfe0f2); },
  devil() { /* the view spins it */ },

  // ---------------------------------------------------------- port
  rope(out, q) {
    const D = out.detail;
    for (let i = 0; i < 3; i++) D.lathe('cloth', q.x, q.y + i * 0.14, q.z, [[0.62 - i * 0.1, 0], [0.66 - i * 0.1, 0.07], [0.5 - i * 0.1, 0.14]], 0x9a8663, 12);
  },
  sodium(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 0.8)) return;
    const f = frame(q);
    box(out.detail, 'metal', f, -0.11, 0.11, -0.11, 0.11, 0, 7.6, 0x33383e);
    box(out.detail, 'metal', f, -0.09, 0.09, -2.4, 0, 7.35, 7.55, 0x33383e);
    box(out.detail, 'beam', f, -0.34, 0.34, -2.75, -2.05, 7.12, 7.36, 0xff9a3a);
    flat(out.detail, 'pool', { at: (u, v, h) => f.at(u, v - 2.4, h) }, 6.5, 5, 0.035, 0xff9a3a);
    solid(out, q, 0.3, 7.6);
  },
  crates(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 1.3)) return;
    const f = frame(q), D = out.detail;
    breakable(out, q, 'stall', 1.5, 1.05, () => {
      box(D, 'wood', f, -0.85, 0.85, -0.7, 0.7, 0, 0.85, 0x8a6a42);
      box(D, 'wood', f, -0.6, 0.65, -0.55, 0.6, 0.85, 1.5, 0x7c5f3a);
      for (const du of [-0.8, 0.8]) box(D, 'dark', f, du - 0.06, du + 0.06, -0.72, 0.72, 0, 0.87, 0x4c3a26);
      for (let i = 0; i < 3; i++) D.lathe('metal', q.x + 1.5 + (i % 2) * 0.72, q.y, q.z + Math.floor(i / 2) * 0.72, [[0.31, 0], [0.34, 0.45], [0.31, 0.9]], [0x2f6a8a, 0xb84a2a, 0x3a7a4a][i], 10);
    });
  },
  foam(out, q) { flat(out.detail, 'glow', frame(q), 6.5, 1.1, 0.02, 0xd8ecec, 0.55); },
  gull() { /* the view flies them */ },

  // ---------------------------------------------------------- night circuit
  flood(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 1.1)) return;
    const f = frame(q), S = out.shell, D = out.detail;
    box(S, 'metal', f, -0.22, 0.22, -0.22, 0.22, 0, 17, 0x2e3238);
    box(S, 'metal', f, -1.9, 1.9, -0.3, 0.3, 16.4, 17.6, 0x22262c);
    // The head faces the tar: q.yaw was set pointing at it, so +u is towards the track.
    for (let i = 0; i < 6; i++) {
      const u = -1.55 + i * 0.62;
      quad(D, 'glow', [f.at(u - 0.24, 0.34, 16.55), f.at(u + 0.24, 0.34, 16.55), f.at(u + 0.24, 0.34, 17.45), f.at(u - 0.24, 0.34, 17.45)],
        [f.N[0], 0, f.N[1]], 0xfff2d8);
    }
    solid(out, q, 0.55, 17);
  },
  sheen(out, q) { flat(out.detail, 'pool', frame(q), 13, 3.2, 0.04, 0xcfe4ff); },
  kerb(out, q) {
    const f = frame(q);
    for (let i = 0; i < 4; i++) box(out.detail, 'paintwork', f, i * 2 - 4, i * 2 - 2, -0.75, 0.75, 0.02, 0.13, i % 2 ? 0xeceae2 : 0xc8241a);
  },
  tyres(out, q) {
    if (MAKERS.taken(out, q.x, q.z, 1.6)) return;
    const D = out.detail;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
      const x = q.x + (i - 1.5) * 0.78 * q.tx, z = q.z + (i - 1.5) * 0.78 * q.tz;
      D.lathe('dark', x, q.y + r * 0.3, z, [[0.2, 0], [0.38, 0.05], [0.38, 0.24], [0.2, 0.3]], r % 2 ? 0xeceae2 : 0x1c1e22, 10);
    }
    solid(out, q, 1.7, 0.95);
  },
  gantryGlow() { /* the view hangs the glow over the line */ },
};

/** Everything of the surroundings that stands in this square. Era-gated by the caller. */
export function* surroundings(out, ci, cj) {
  const list = inChunk(ci, cj);
  for (const q of list) { DRAW[q.kind]?.(out, q); }
  if (list.length) yield;
}
