// Phase 13 drawn: the camp, the launch, two cable towers and their cable, the
// bungee scaffold at the port, the dirt-track gantry, and the wing itself.
// One group per place, shown only when he is near it; small dressing follows the
// picture setting. No per-frame allocation: the cord and trolley reuse vectors.
import * as THREE from 'three';
import { Sculpt } from '../vehicles/models.js';
import { fetchShape } from '../vehicles/bikes.js';
import { vehicleMaterials } from '../vehicles/models.js';
import { BUNGEE, CAMP, LAUNCH, TRACK_START, ZIP_A, ZIP_B, ZIP_SAG, ZIP_YAW } from './adventure-plan.js';
import { groundHeight } from './layout.js';
import { onDirt } from '../story/adventure.js';

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x4e3a24, roughness: 0.95 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x8a929c, roughness: 0.45, metalness: 0.6 }),
  rust: new THREE.MeshStandardMaterial({ color: 0x9a4a26, roughness: 0.8, metalness: 0.2 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x8d867c, roughness: 1 }),
  canvasA: new THREE.MeshStandardMaterial({ color: 0xc8541e, roughness: 0.9, side: THREE.DoubleSide }),
  canvasB: new THREE.MeshStandardMaterial({ color: 0x1e6a8a, roughness: 0.9, side: THREE.DoubleSide }),
  canvasC: new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.9, side: THREE.DoubleSide }),
  tyre: new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 1 }),
  flame: new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.4, metalness: 0.7 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.85 }),
};
const V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();

function box(parent, mat, x, y, z, w, h, d, yaw = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function rod(parent, mat, ax, ay, az, bx, by, bz, r = 0.05) {
  V.set(bx - ax, by - ay, bz - az); const len = V.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
  m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  Q.setFromUnitVectors(UP, V.normalize()); m.quaternion.copy(Q);
  m.castShadow = true; parent.add(m); return m;
}
function sign(parent, text, x, y, z, yaw, w = 3.2, bg = '#20303c', fg = '#ffd98a') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = fg; g.font = '700 52px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 66, 470);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  box(parent, MAT.darkWood, x - Math.sin(yaw) * 0.035, y, z - Math.cos(yaw) * 0.035, w + 0.12, w / 4 + 0.12, 0.05, yaw); /* a board, not a sheet: from behind it is wood */
  m.position.set(x, y, z); m.rotation.y = yaw; parent.add(m); return m;
}
/** Everything here was made in Blender (scripts/blender/sports.py) and comes in one file, fetched when he is within a kilometre. */
const turned = (o, x, z) => ({ x: o.x + x * Math.cos(o.yaw) + z * Math.sin(o.yaw), z: o.z - x * Math.sin(o.yaw) + z * Math.cos(o.yaw) });
/** The stairs of the two towers, step by step, so that they can be climbed: { x0, x1, y0, y1, z, w } as they stand in Blender. */
const FLIGHTS = { ziptop: Array.from({ length: 5 }, (_, i) => { const e = i % 2 ? 1 : -1, l = 11.42 / 5; return { x0: -e * 1.75, x1: e * 1.75, y0: i * l, y1: (i + 1) * l, z: -3.05 - (i % 2 ? 0 : 1.02), rest: [e * 2.3, -3.55, 1.1, 2.1] }; }), ziplow: [{ x0: 5.6, x1: 2.9, y0: 0, y1: 4.14, z: 1.4, rest: [2.4, 1.4, 1, 1] }] };
export class AdventureView {
  constructor(scene, col) {
    this.detail = 1; this.groups = []; this.small = [];
    const group = (x, z, reach) => { const g = new THREE.Group(); scene.add(g); this.groups.push({ g, x, z, reach }); return g; };
    const small = (parent) => { const g = new THREE.Group(); parent.add(g); this.small.push(g); return g; };

    // ---- the camp, the launch, the cable, the cord, the race: where each thing stands
    const ground = groundHeight, start = onDirt(0, 0), A = { ...ZIP_A, yaw: ZIP_YAW }, B = { ...ZIP_B, yaw: ZIP_YAW };
    const camp = group(CAMP.x, CAMP.z, 300), cs = small(camp), launch = group(LAUNCH.x, LAUNCH.z, 320), zip = group((ZIP_A.x + ZIP_B.x) / 2, (ZIP_A.z + ZIP_B.z) / 2, 520), bun = group(BUNGEE.x, BUNGEE.z, 420), track = group(TRACK_START.x, TRACK_START.z, 340), ts = small(track);
    this.waiting = [['tenta', camp, CAMP.x - 8, CAMP.y, CAMP.z - 7, 0.85], ['tentb', camp, CAMP.x + 9, CAMP.y, CAMP.z - 6, -0.98], ['tentc', camp, CAMP.x + 7, CAMP.y, CAMP.z + 8, -2.43], ['fire', camp, CAMP.x, CAMP.y, CAMP.z, 0], ['stuff', cs, CAMP.x - 7.5, CAMP.y, CAMP.z + 5, 0.4],
      ['ramp', launch, LAUNCH.x, LAUNCH.y, LAUNCH.z, 0], ['sock', launch, LAUNCH.x + 5, ground(LAUNCH.x + 5, LAUNCH.z - 2), LAUNCH.z - 2, 0], ['ziptop', zip, A.x, A.ground, A.z, A.yaw], ['ziplow', zip, B.x, B.ground, B.z, B.yaw], ['booth', zip, -245.6, ground(-245.6, -2961.4), -2961.4, 0.5],
      ['bungee', bun, BUNGEE.x, BUNGEE.ground, BUNGEE.z, -Math.PI / 2], ['booth', bun, BUNGEE.x + 5.4, BUNGEE.ground, BUNGEE.z + 5, Math.PI], ['gate', track, start.x, TRACK_START.y, start.z, start.yaw], ['booth', track, TRACK_START.x - 9, ground(TRACK_START.x - 9, TRACK_START.z - 6.4), TRACK_START.z - 6.4, 0.3], ['stuff', ts, TRACK_START.x - 13, ground(TRACK_START.x - 13, TRACK_START.z - 6), TRACK_START.z - 6, 0.3]];
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.0, 8), MAT.flame); this.flame.position.set(CAMP.x, CAMP.y + 0.62, CAMP.z); camp.add(this.flame);
    for (const x of [-6, 6]) rod(camp, MAT.wood, CAMP.x + x, CAMP.y, CAMP.z + 9, CAMP.x + x, CAMP.y + 3.4, CAMP.z + 9, 0.07);
    sign(camp, 'BAAGH RIDERS', CAMP.x, CAMP.y + 3, CAMP.z + 9, 0, 5.4);
    for (let i = 0; i < 9; i++) { const flag = box(cs, [MAT.canvasA, MAT.canvasB, MAT.white][i % 3], CAMP.x - 5.4 + i * 1.35, CAMP.y + 2.45 - Math.sin((i / 8) * Math.PI) * 0.3, CAMP.z + 9, 0.42, 0.5, 0.012); flag.rotation.z = 0.08 * Math.sin(i * 2.3); }
    this.sock = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.2, 2.3, 14, 1, true), MAT.canvasA); this.sock.geometry.translate(0, -1.15, 0); this.sock.position.set(LAUNCH.x + 5, ground(LAUNCH.x + 5, LAUNCH.z - 2) + 4.4, LAUNCH.z - 1.9); this.sock.rotation.x = -Math.PI / 2.25; launch.add(this.sock);
    sign(launch, 'PARAGLIDING', LAUNCH.x - 5, LAUNCH.y + 1.5, LAUNCH.z - 4, 0, 4); for (const x of [-6.6, -3.4]) rod(launch, MAT.wood, LAUNCH.x + x, LAUNCH.y - 1.5, LAUNCH.z - 4.06, LAUNCH.x + x, LAUNCH.y + 2, LAUNCH.z - 4.06, 0.06);
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector3(ZIP_A.x + (ZIP_B.x - ZIP_A.x) * t, ZIP_A.top + (ZIP_B.top - ZIP_A.top) * t - ZIP_SAG * Math.sin(Math.PI * t), ZIP_A.z + (ZIP_B.z - ZIP_A.z) * t)); }
    zip.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.03, 6), MAT.cable));
    { const p = turned({ x: -245.6, z: -2961.4, yaw: 0.5 }, 0, 1.75); sign(zip, 'ZIPLINE', p.x, ground(-245.6, -2961.4) + 2.62, p.z, 0.5, 2.6); } { const p = turned(B, 0, -2.0); sign(zip, 'ZIPLINE', p.x, B.ground + 3.6, p.z, B.yaw + Math.PI, 3.2); }
    sign(bun, 'BUNGEE 40 m', BUNGEE.x + 5.4, BUNGEE.ground + 2.62, BUNGEE.z + 3.25, Math.PI, 2.8);
    for (const e of [0, Math.PI]) { const p = turned({ ...start, yaw: start.yaw + e }, 0, 0.1); sign(track, 'DIRT TOURNAMENT', p.x, TRACK_START.y + 4.75, p.z, start.yaw + e, 7, '#3a2412', '#ffcf7a'); }
    for (let i = 0; i < 8; i++) { const q = onDirt(10 + i * 7, i % 2 ? 5.6 : -5.6), y = ground(q.x, q.z); rod(ts, MAT.wood, q.x, y - 0.3, q.z, q.x, y + 2.4, q.z, 0.03); box(ts, i % 2 ? MAT.canvasA : MAT.white, q.x + 0.3, y + 2.15, q.z, 0.6, 0.4, 0.012, i); }
    this.trolley = new THREE.Group(); box(this.trolley, MAT.rust, 0, 0, 0, 0.12, 0.2, 0.42); rod(this.trolley, MAT.steel, 0, -0.1, 0, 0, -0.55, 0, 0.018); rod(this.trolley, MAT.steel, -0.22, -0.55, 0, 0.22, -0.55, 0, 0.02); this.trolley.visible = false; scene.add(this.trolley);
    this.cord = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), new THREE.MeshStandardMaterial({ color: 0xd83a2a, roughness: 0.8 })); this.cord.visible = false; this.cord.frustumCulled = false; scene.add(this.cord);

    // ---- the wing (the parachute's cloth, wider and flatter)
    const s = new Sculpt(), W2 = 5.6, D = 1.5, H = 3.1, N = 33;
    const at = (i, v, low) => { const u = (i / N) * 2 - 1, a = u * 0.72, cell = Math.abs(Math.sin((i / 3) * Math.PI)) * 0.1; return [Math.sin(a) * W2, H - (1 - Math.cos(a)) * 2.1 + (low ? 0 : 0.34 * Math.sin(Math.min(1, v * 1.25 + 0.12) * Math.PI) + cell), D - v * D * 2 + 0.15]; };
    for (let c = 0; c < 11; c++) {
      const hex = [0xe85a1e, 0xf2f1ec, 0x1e6a8a][c % 3], I = [0, 1, 2, 3].map((k) => c * 3 + k);
      for (const low of [false, true]) s.grid('leather', I.map((i) => [0, 0.25, 0.5, 0.75, 1].map((v) => at(i, v, low))), low ? 0x8a3a14 : hex, low);
    }
    const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    this.wing = new THREE.Group(); this.wingCloth = new THREE.Group();
    for (const [, g] of s.geometries()) { const m = new THREE.Mesh(g, M); m.castShadow = true; this.wingCloth.add(m); }
    const P = [];
    for (const x of [-1, 1]) for (let i = 0; i <= 5; i++) for (const v of [0.08, 0.5, 0.92]) { const e = at(Math.round(N / 2 + x * (i * 3 + 1.5)), v, true); P.push(x * 0.26, 0.85, 0, ...e); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    this.wingLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xd8d8d4, transparent: true, opacity: 0.65 }));
    this.wing.add(this.wingCloth, this.wingLines);
    this.wing.rotation.order = 'YXZ'; this.wing.visible = false; scene.add(this.wing);
    this.wingRest = 0;

    // What he can stand on and bump into. Hashed by the collision world, so the
    // far places cost nothing until he is there.
    const solid = (x, y0, z, w, h, d) => ({ x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h, z0: z - d / 2, z1: z + d / 2 }), S = [];
    for (const [dx, dz] of [[-8, -7], [9, -6], [7, 8]]) S.push(solid(CAMP.x + dx, CAMP.y, CAMP.z + dz, 2.6, 1.5, 2.6)); S.push(solid(CAMP.x, CAMP.y, CAMP.z, 2, 0.8, 2));
    for (const [o, id, deck, half, foot, z0, z1] of [[A, 'ziptop', 11.42, 2.05, 2.1, -2.55, 2.5], [B, 'ziplow', 4.14, 1.9, 1.6, -2.5, 1.9]]) {
      const put = (x, z, y, w, h, d) => { const p = turned(o, x, z); S.push(solid(p.x, o.ground + y, p.z, w, h, d)); };
      for (const x of [-foot, foot]) for (const z of [-foot, foot]) put(x, z, 0, 0.4, deck, 0.4); put(0, (z0 + z1) / 2, deck - 0.2, half * 2, 0.2, z1 - z0); for (const x of [-half, half]) put(x, 0, deck, 0.12, 1.1, 4);
      for (const f of FLIGHTS[id]) { const n = Math.round((f.y1 - f.y0) / 0.2), w = Math.abs(f.x1 - f.x0) / n; for (let i = 0; i < n; i++) put(f.x0 + ((f.x1 - f.x0) * (i + 0.5)) / n, f.z, f.y0 + ((f.y1 - f.y0) * (i + 1)) / n - 0.14, w + 0.06, 0.14, 0.95); put(f.rest[0], f.rest[1], f.y1 - 0.14, f.rest[2], 0.14, f.rest[3]); }
    }
    S.push(solid(BUNGEE.x, BUNGEE.ground, BUNGEE.z, 3.2, 39.3, 3.2), solid(BUNGEE.x - 7, 39.35, BUNGEE.z, 13, 0.25, 2.3), solid(BUNGEE.x + 5.4, BUNGEE.ground, BUNGEE.z + 5, 3.2, 1.05, 2.4), solid(LAUNCH.x, LAUNCH.y - 0.25, LAUNCH.z + 2.5, 6, 0.25, 13));
    for (const e of [-6.1, 6.1]) { const q = turned(start, e, 0); S.push(solid(q.x, TRACK_START.y, q.z, 0.8, 5.6, 0.8)); }
    col.add('adventure13', S);
    this.t = 0;
  }
  set(detail) { this.detail = detail; for (const g of this.small) g.visible = detail > 0.05; }
  /** p: him. zip/bungee/glider: the live logic, or null. */
  update(dt, p, zip, bungee, glider) {
    this.t += dt;
    if (this.waiting && Math.min(...this.groups.map((q) => Math.hypot(p.x - q.x, p.z - q.z))) < 900) { const L = this.waiting; this.waiting = null; fetchShape('sports').then((F) => { const M = vehicleMaterials(); for (const [id, g, x, y, z, yaw] of L) for (const [m, geo] of F[`${id}-body`]) { const o = new THREE.Mesh(geo, M[m]); o.position.set(x, y, z); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; g.add(o); } }).catch(() => { this.waiting = L; }); }
    for (const q of this.groups) q.g.visible = Math.hypot(p.x - q.x, p.z - q.z) < q.reach;
    if (this.flame) { const k = 1 + Math.sin(this.t * 9.3) * 0.16 + Math.sin(this.t * 23.7) * 0.08; this.flame.scale.set(k, 1 + Math.sin(this.t * 11.1) * 0.22, k); }
    if (this.sock) this.sock.rotation.z = Math.sin(this.t * 1.7) * 0.14;
    if (zip?.on) {
      const q = zip.point(); this.trolley.visible = true;
      this.trolley.position.set(q.x, q.y - 0.12, q.z);
      this.trolley.rotation.y = Math.atan2(ZIP_B.x - ZIP_A.x, ZIP_B.z - ZIP_A.z);
    } else this.trolley.visible = false;
    if (bungee?.on) {
      this.cord.visible = true;
      V.set(p.x - BUNGEE.anchor.x, p.y + 0.95 - BUNGEE.anchor.y, p.z - BUNGEE.anchor.z); const len = Math.max(0.01, V.length()); this.cord.position.set(BUNGEE.anchor.x + V.x / 2, BUNGEE.anchor.y + V.y / 2, BUNGEE.anchor.z + V.z / 2); this.cord.scale.y = len; this.cord.quaternion.setFromUnitVectors(UP, V.divideScalar(len));
    } else this.cord.visible = false;
    if (glider?.on) {
      this.wingRest = 1.6; this.wing.visible = true;
      this.wing.position.set(p.x, p.y, p.z);
      this.wing.rotation.set(glider.state === 'run' ? -0.24 * (1 - glider.open) : clampPitch(glider), glider.yaw, glider.bank * 0.8);
      const o = glider.open, k = o * o * (3 - 2 * o);
      this.wingCloth.scale.set(0.15 + 0.85 * k, 0.45 + 0.55 * k, 0.35 + 0.65 * k);
      this.wingLines.visible = o > 0.45;
    } else if (this.wingRest > 0) {
      this.wingRest -= dt;
      this.wingCloth.scale.y = Math.max(0.12, this.wingRest / 1.6);
      this.wing.position.y -= dt * 2.2; this.wingLines.visible = false;
      if (this.wingRest <= 0) this.wing.visible = false;
    }
  }
}
const clampPitch = (g) => Math.max(-0.3, Math.min(0.34, (g.speed - 10) * 0.028 + (g.stall ? 0.24 : 0)));
void W;
