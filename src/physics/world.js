// Jolt Physics (Jorrit Rouwe, MIT), and only as much of it as the game needs: a small world round the player, in which loose things fall,
// roll, pile up and get in each other's way. Walking, climbing and driving are not in it; to this world the player and the cars are
// things that move by themselves and push. No rendering, no DOM.
import { groundHeight } from '../world/layout.js';

export const LAYER = { still: 0, mover: 1, loose: 2, rag: 3 }, STEP = 1 / 60;
const CELL = 2, WIDE = 15; // the ground is laid on the same lattice the town stands on, thirty squares by thirty
let coming = null;
/** Fetched once, the first time anybody wants it. */
export const fetchJolt = () => (coming ??= import('jolt-physics/wasm-compat').then((m) => m.default()));

export class PhysicsWorld {
  constructor(J, col) {
    this.J = J; this.col = col; const S = new J.JoltSettings(), n = 4, pairs = new J.ObjectLayerPairFilterTable(n); for (const [a, b] of [['loose', 'still'], ['loose', 'mover'], ['loose', 'loose'], ['rag', 'still'], ['rag', 'mover'], ['rag', 'loose']]) pairs.EnableCollision(LAYER[a], LAYER[b]);
    const A = new J.BroadPhaseLayer(0), B = new J.BroadPhaseLayer(1), broad = new J.BroadPhaseLayerInterfaceTable(n, 2); broad.MapObjectToBroadPhaseLayer(LAYER.still, A); for (const k of ['mover', 'loose', 'rag']) broad.MapObjectToBroadPhaseLayer(LAYER[k], B);
    S.mObjectLayerPairFilter = pairs; S.mBroadPhaseLayerInterface = broad; S.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(broad, 2, pairs, n); S.mMaxBodies = 3000; S.mMaxBodyPairs = 6000; S.mMaxContactConstraints = 4000; S.mMaxWorkerThreads = 0; this.jolt = new J.JoltInterface(S); J.destroy(S);
    this.sys = this.jolt.GetPhysicsSystem(); this.bi = this.sys.GetBodyInterface(); this.v = new J.Vec3(0, 0, 0); this.w = new J.Vec3(0, 0, 0); this.r = new J.RVec3(0, 0, 0); this.q = new J.Quat(0, 0, 0, 1); this.shapes = new Map(); this.walls = new Map(); this.ground = null; this.at = null; this.over = 0; this.movers = new Map(); this.steps = 0;
  }
  /** A shape, made once and shared. */
  shape(kind, ...n) {
    const k = `${kind} ${n.map((x) => x.toFixed(3)).join()}`; let s = this.shapes.get(k); if (s) return s; const J = this.J, half = kind === 'box' ? Math.min(...n) : 0; if (kind === 'box') { const h = new J.Vec3(...n); s = new J.BoxShape(h, Math.min(0.03, half * 0.4)); J.destroy(h); } else if (kind === 'cylinder') s = new J.CylinderShape(n[0], n[1], Math.min(0.03, n[0] * 0.4, n[1] * 0.4)); else if (kind === 'capsule') s = new J.CapsuleShape(n[0], n[1]); else s = new J.SphereShape(n[0]); s.AddRef(); this.shapes.set(k, s); return s;
  }
  /** o: { shape, pos, rot, layer, type: 'still' | 'mover' | 'loose', mass, friction, bounce, drag, spinDrag, awake, vel, spin, swift }. Returns the body's id. */
  body(o) {
    const J = this.J, M = { still: J.EMotionType_Static, mover: J.EMotionType_Kinematic, loose: J.EMotionType_Dynamic }[o.type]; this.r.Set(...o.pos); this.q.Set(...(o.rot ?? [0, 0, 0, 1])); const s = new J.BodyCreationSettings(o.shape, this.r, this.q, M, o.layer); s.mFriction = o.friction ?? 0.6; s.mRestitution = o.bounce ?? 0.08; if (o.type === 'loose') { s.mLinearDamping = o.drag ?? 0.05; s.mAngularDamping = o.spinDrag ?? 0.15; s.mMaxLinearVelocity = 45; s.mMaxAngularVelocity = 22; if (o.mass) { s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = o.mass; } if (o.swift) s.mMotionQuality = J.EMotionQuality_LinearCast; }
    const b = this.bi.CreateBody(s), id = b.GetID(); J.destroy(s); this.bi.AddBody(id, o.awake ? J.EActivation_Activate : J.EActivation_DontActivate); if (o.vel) this.push(id, o.vel, o.spin); return { b, id };
  }
  free(q) { this.bi.RemoveBody(q.id); this.bi.DestroyBody(q.id); }
  push(id, vel, spin = [0, 0, 0]) { this.v.Set(...vel); this.w.Set(...spin); this.bi.AddLinearAndAngularVelocity(id, this.v, this.w); }
  /** Where it is and how it lies, into out: { x, y, z, q: [4] }. */
  read(q, out) { const p = q.b.GetPosition(), r = q.b.GetRotation(); out.x = p.GetX(); out.y = p.GetY(); out.z = p.GetZ(); out.q[0] = r.GetX(); out.q[1] = r.GetY(); out.q[2] = r.GetZ(); out.q[3] = r.GetW(); return out; }
  speed(q, out) { const v = q.b.GetLinearVelocity(); out[0] = v.GetX(); out[1] = v.GetY(); out[2] = v.GetZ(); return out; }
  awake(q) { return q.b.IsActive(); }

  /** The ground and the walls round here. Laid again whenever the middle has moved a few metres. */
  lay(p) {
    const cx = Math.round(p.x / CELL) * CELL, cz = Math.round(p.z / CELL) * CELL; if (this.at && Math.abs(cx - this.at.x) < 8 && Math.abs(cz - this.at.z) < 8 && Math.abs(p.y - this.at.y) < 3) { if ((this.look = (this.look ?? 0) + 1) % 12 === 0) this.#walls(); return; }
    const J = this.J, T = new J.TriangleList(), H = []; for (let j = -WIDE; j <= WIDE; j++) for (let i = -WIDE; i <= WIDE; i++) H.push(groundHeight(cx + i * CELL, cz + j * CELL, p.y)); const n = WIDE * 2 + 1, a = new J.Vec3(0, 0, 0), b = new J.Vec3(0, 0, 0), c = new J.Vec3(0, 0, 0), at = (v, i, j) => v.Set(cx + (i - WIDE) * CELL, H[j * n + i], cz + (j - WIDE) * CELL); T.reserve((n - 1) * (n - 1) * 2);
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) for (const [p0, p1, p2] of [[[i, j], [i, j + 1], [i + 1, j]], [[i + 1, j], [i, j + 1], [i + 1, j + 1]]]) { at(a, ...p0); at(b, ...p1); at(c, ...p2); const t = new J.Triangle(a, b, c); T.push_back(t); J.destroy(t); }
    const S = new J.MeshShapeSettings(T), R = S.Create(), was = this.ground; if (R.IsValid()) this.ground = this.body({ shape: R.Get(), pos: [0, 0, 0], layer: LAYER.still, type: 'still', friction: 0.8 }); J.destroy(S); J.destroy(T); for (const v of [a, b, c]) J.destroy(v); if (was) this.free(was); this.at = { x: cx, y: p.y, z: cz }; this.#walls();
  }
  #walls() {
    const { x, z } = this.at, R = WIDE * CELL - 2, want = new Set(this.col.query(x - R, x + R, z - R, z + R, [])); for (const [b, q] of this.walls) if (!want.has(b)) { this.free(q); this.walls.delete(b); }
    for (const b of want) { if (b.wheels || b.foot || b.loose || this.walls.has(b) || this.walls.size > 1500) continue; const o = b.o, f = o ?? b, hx = (f.x1 - f.x0) / 2, hy = (b.y1 - b.y0) / 2, hz = (f.z1 - f.z0) / 2; if (Math.min(hx, hy, hz) < 0.01) continue; const lx = (f.x0 + f.x1) / 2, lz = (f.z0 + f.z1) / 2, yaw = o ? Math.atan2(o.s, o.c) / 2 : 0; this.walls.set(b, this.body({ shape: this.shape('box', hx, hy, hz), pos: o ? [o.x + lx * o.c + lz * o.s, (b.y0 + b.y1) / 2, o.z - lx * o.s + lz * o.c] : [lx, (b.y0 + b.y1) / 2, lz], rot: [0, Math.sin(yaw), 0, Math.cos(yaw)], layer: LAYER.still, type: 'still' })); }
  }
  /** Everything that moves by itself. list: [{ key, x, y (its middle), z, yaw, size: ['box', ...] }]. Those that are not in the list any more are gone. */
  drive(list) {
    const seen = new Set(); for (const m of list) { seen.add(m.key); let q = this.movers.get(m.key); const h = m.yaw / 2, jump = q && Math.hypot(m.x - q.x, m.y - q.y, m.z - q.z) > 6; if (q && (jump || q.size !== m.size.join())) { this.free(q); q = null; } if (!q) { q = this.body({ shape: this.shape(...m.size), pos: [m.x, m.y, m.z], rot: [0, Math.sin(h), 0, Math.cos(h)], layer: LAYER.mover, type: 'mover', awake: true, friction: 0.4 }); q.size = m.size.join(); this.movers.set(m.key, q); } Object.assign(q, { x: m.x, y: m.y, z: m.z, yaw: m.yaw }); }
    for (const [k, q] of this.movers) if (!seen.has(k)) { this.free(q); this.movers.delete(k); }
  }
  /** Go on by dt. each: called after every step. */
  step(dt, each) {
    this.over = Math.min(this.over + dt, STEP * 3); const n = Math.floor(this.over / STEP + 1e-6); if (!n) return 0; this.over -= n * STEP; for (const q of this.movers.values()) { const h = q.yaw / 2; this.r.Set(q.x, q.y, q.z); this.q.Set(0, Math.sin(h), 0, Math.cos(h)); this.bi.MoveKinematic(q.id, this.r, this.q, n * STEP); } for (let i = 0; i < n; i++) { this.jolt.Step(STEP, 1); this.steps++; each?.(); } return n;
  }
  /** Nothing is left lying about. */
  clear() { for (const q of [...this.movers.values(), ...this.walls.values(), ...(this.ground ? [this.ground] : [])]) this.free(q); this.movers.clear(); this.walls.clear(); this.ground = null; this.at = null; }
}
