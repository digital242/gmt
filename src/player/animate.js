// Puts a body where its controller says and picks the pose. Everyone uses it: whoever you play, Ira, and Bhairav's men.
import { clamp, damp, wrapAngle } from '../core/math.js';
import { poseOf } from './stances.js';

/** who: { root, rig }. f: their Fighter, or null for the baby. o: { still, seated, look, near, onStep } */
export function animate(dt, who, c, f, col, o = {}) {
  const v = (who.view ??= { y: c.pos.y, low: 0, yaw: c.yaw, on: 0 }), p = c.pos, baby = c.stage === 'baby', S = Math.sin(c.yaw), C = Math.cos(c.yaw), h = c.hold;
  // The feet answer to the ground actually covered, not the speed he asked for: pressed against
  // a wall he no longer runs on the spot, and a shove does not leave his feet behind.
  const moved = v.at && dt > 0 ? Math.hypot(p.x - v.at.x, p.z - v.at.z) / dt : c.speed;
  const sp = c.mode === 'ground' && c.grounded && moved < 40 ? Math.min(moved, c.speed * 1.6 + 0.4) : c.speed;
  v.at = { x: p.x, z: p.z };
  v.y += (p.y - v.y) * (c.grounded && Math.abs(p.y - v.y) < 1.2 ? damp(20, dt) : 1); const turn = wrapAngle(c.yaw - v.yaw) / dt; v.yaw = c.yaw; v.low += ((c.crouching ? 1 : 0) - v.low) * damp(12, dt);
  who.root.position.set(p.x, v.y, p.z); who.root.rotation.set(0, c.yaw, 0); const ground = (x, z) => col.floor(p.x + x * C + z * S, p.z - x * S + z * C, 0.05, p.y + 0.35) - v.y;
  const fighting = f && c.mode === 'ground' && (f.state !== 'free' || (o.ready && c.grounded && !c.crouching && !(c.sprinting && sp > 3.8))); if (fighting && f.state !== 'free') v.on = 0.2; else v.on = Math.max(0, v.on - dt);
  if (fighting) { const lying = f.down || f.state === 'rise' || f.state === 'held'; who.rig.update({ dt, mode: 'fight', pose: poseOf(f), at: f.phase, snap: f.state === 'attack' ? 34 : f.state === 'free' ? 13 : 24, vx: f.state === 'free' ? c.vel.x * C - c.vel.z * S : 0, vz: f.state === 'free' ? c.vel.x * S + c.vel.z * C : 0, ground: lying ? null : ground, onStep: o.onStep, look: 0, tilt: f.aims && f.state === 'free' ? o.tilt ?? 0 : 0 }); return 'fight'; }
  if (!baby && c.landed > 0.2 && (c.impact ?? 0) > 8.4) v.hard = 0.55; v.hard = c.grounded && sp < 2.2 ? Math.max(0, (v.hard ?? 0) - dt) : 0; if (v.hard > 0 && c.mode === 'ground') { who.rig.update({ dt, mode: 'fight', pose: 'land', at: 1 - v.hard / 0.55, snap: 22, vx: 0, vz: 0, ground, look: 0 }); return 'fight'; }
  const mode = baby ? (c.toddle < 0 || o.still > 2.5 ? 'sit' : sp > 0.12 ? 'walk' : 'stand') : c.mode !== 'ground' ? { hang: 'cling', leap: 'cling', haul: 'haul', swim: 'swim' }[c.mode] : !c.grounded && c.airTime > 0.06 ? 'air' : sp > 0.25 ? 'walk' : 'stand';
  who.rig.update({ dt, mode, speed: sp, vx: c.vel.x * C - c.vel.z * S, vz: c.vel.x * S + c.vel.z * C, vy: c.vel.y, toddle: baby, low: v.low, crouch: baby ? 0 : Math.max(v.low, (c.landed / 0.22) * clamp((c.impact ?? 0) / 9, 0.15, 1)), lean: clamp(-turn * sp * 0.012, -0.16, 0.16), look: o.look ?? 0, onStep: o.onStep,
    hold: h && { y: h.y - v.y, z: Math.max(0.05, (p.x - h.x) * h.nx + (p.z - h.z) * h.nz + 0.34) }, shimmy: c.shimmy, t: clamp(c.since / (c.span || 1), 0, 1), ground }); return mode;
}
