// Mayabhai: The Redemption of Childhood. Phase 4: the stepwell door opens, and the first district of Neeche lies under the same streets, in the same continuous world.
import * as THREE from 'three';
import { clamp, damp, smooth, wrapAngle } from './core/math.js';
import { Crew } from './combat/crew.js';
import { Arena, Fighter } from './combat/fighter.js';
import { Gang } from './combat/gang.js';
import { WEAPONS } from './combat/weapons.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { animate } from './player/animate.js';
import { FollowCamera } from './player/camera.js';
import { Companion } from './player/companion.js';
import { Controller } from './player/controller.js';
import { load, person } from './player/people.js';
import { Trail } from './player/trail.js';
import { Admirers } from './story/admirers.js';
import { LEFT, RAISED, YARD } from './story/childhood.js';
import { Reel } from './story/reel.js';
import { Debt } from './story/debt.js';
import { Descent } from './story/descent.js';
import { REPS, SHAPES, Training } from './story/gym.js';
import { CollisionWorld } from './world/collision.js';
import { SPIRAL } from './world/below-plan.js';
import { GymView } from './world/gym-view.js';
import { BENCH, STATIONS, indoors } from './world/gym-plan.js';
import { stand } from './world/lamplight.js';
import { GRILLE, SHAFT, SPAWN, groundHeight, isBelow, terrainRaw, waterAt } from './world/layout.js';
import { makeMaterials } from './world/materials.js';
import { Passage } from './world/passage.js';
import { PassageView } from './world/passage-view.js';
import { Puffs } from './world/puffs.js';
import { Sky, TIME } from './world/sky.js';
import { Lens } from './world/lens.js';
import { Streamer } from './world/streamer.js';
import { Townsfolk } from './world/townsfolk.js';
import { UI } from './ui/ui.js';
import { Garage } from './vehicles/garage.js';
import { vehicleMaterials } from './vehicles/models.js';

const canvas = document.querySelector('#view'), query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.86;

const saved = (() => { try { return JSON.parse(localStorage.getItem('neeche') ?? '{}'); } catch { return {}; } })();
const OUTFITS = [{ id: 'veer_cloak', name: 'The crimson cloak' }, { id: 'veer_guard', name: 'The stepwell guard' }, { id: 'veer', name: 'The black shirt' }], options = { outfit: 'veer_cloak', volume: 0.8, sens: 1, invert: false, quality: matchMedia('(pointer: coarse)').matches ? 'medium' : 'high', ...saved, ...(query.has('quality') && { quality: query.get('quality') }), ...(query.has('outfit') && { outfit: query.get('outfit') }) };
const QUALITY = { high: { px: 1.75, shadow: 2048, reach: 1, folk: 12, taps: 12 }, medium: { px: 1.25, shadow: 1024, reach: 0.85, folk: 8, taps: 7 }, low: { px: 0.8, shadow: 1024, reach: 0.65, folk: 5, taps: 0 } };

const scene = new THREE.Scene(), col = new CollisionWorld(), sky = new Sky(scene, renderer), lens = new Lens(renderer), materials = makeMaterials(), city = new Streamer(scene, col, materials);
const hero = new Controller(col), cam = new FollowCamera(col), ui = new UI(), input = new Input(canvas), audio = new Audio();
const arena = new Arena(col), veer = new Fighter(hero, { side: 'us', name: 'Hedzi', heal: 10 }), crew = new Crew(col, arena), mate = new Companion(col, arena), trail = new Trail(), story = new Debt(crew, mate, arena), gang = new Gang(scene, crew, col), puffs = new Puffs(scene), training = new Training(), fans = new Admirers(col), gym = new GymView(scene);
materials.lake.uniforms.air = sky.u.dark; const passage = new Passage(col), descent = new Descent(passage), doors = new PassageView(scene, materials, passage);
const folk = new Townsfolk(scene, col, QUALITY[options.quality]?.folk ?? 9), cast = {};
let who = 'baby', era = 0, paused = false, started = false, walking = false, debug = false, still = 0, change = null, pixel = 1, frame = 16, near = null, sunk = false, wet = 0, stroke = 0, found = false, act = null, fight = 0, lock = null, aim = null, freeze = 0, taught = false, hurt = 0, alone = 0, dead = 0, last = performance.now(), clock = 0;

// ------------------------------------------------------------------ people
async function meet(name) { const p = await person(name); p.root.visible = false; scene.add(p.root, ...p.cloth.map((c) => c.mesh)); cast[name] = p; return p; }
/** Let whatever hangs from his shoulders hang. Out of the way at the wheel; thrown back to run and to fight. */
function drape(dt) {
  for (const p of new Set(Object.values(cast))) if (p.cloth.length) { const mine = p === cast.veer, on = p.root.visible && !(garage?.ride && garage.ride.kind !== 'bike' && mine && who === 'veer'), busy = mine && who === 'veer' ? Math.max(smooth(2.5, 5.5, hero.speed) * 0.75, fight > 0 || !veer.free || drill || garage?.ride || hero.mode !== 'ground' ? 1 : 0) : mate.f.blade ? 1 : 0.3, floor = mine && who === 'veer' && !garage?.ride ? (hero.grounded ? hero.pos.y : hero.pos.y - 1.5) : p.root.position.y;
    for (const c of p.cloth) { if (!on) { c.mesh.visible = false; c.fresh = true; continue; } c.update(dt, { floor, sweep: film ? 0.1 : busy, wind: city.deep === 'above' ? { x: 1.4, z: 0.5 } : null, wet: mine && hero.mode === 'swim' ? 1 : 0 }); c.mesh.visible = true; } }
}
const body = () => cast[who];
let garage = null; // the car and the motorbike: made after the first picture, long before anyone is old enough to drive
const friend = () => (story.hired && era ? cast[who === 'tara' ? 'veer' : 'tara'] : null); // the body of whoever you are not
function wear(name) { for (const p of Object.values(cast)) p.root.visible = false; who = name; if (cast[name]) { cast[name].root.visible = true; cast[name].view = undefined; } worth(name); }
/** What each of the two is worth: Hedzi brings whatever he has built at the gym, whoever is playing him. */
function worth(name = who) {
  const T = training, a = veer.hp / veer.max, b = mate.f.hp / mate.f.max, her = name === 'tara'; Object.assign(veer, her ? { name: 'Tara', power: 0.85, max: 100, lungs: 1 } : { name: 'Hedzi', power: T.power, max: T.max, lungs: T.lungs }); Object.assign(mate.f, her ? { name: 'Hedzi', power: 0.7 * T.power, max: T.max * 0.9, lungs: T.lungs } : { name: 'Tara', power: 0.6, max: 90, lungs: 1 }); veer.hp = a * veer.max; mate.f.hp = b * mate.f.max;
}
const bodies = {}; // Hedzi before, on the way, and after
/** Change the body he walks about in, on the spot. */
/** Which model he is just now: these clothes, on the body the gym has made. */
const looks = (shape = training.shape) => (OUTFITS.some((o) => o.id === options.outfit) ? options.outfit : OUTFITS[0].id) + shape.model.slice(4), coming = new Set();
function fetchBody(name) { if (bodies[name] || coming.has(name)) return; coming.add(name); person(name).then((p) => { p.root.visible = false; scene.add(p.root, ...p.cloth.map((c) => c.mesh)); bodies[name] = p; reshape(); }).catch((e) => console.error(`${name} could not be fetched.`, e)).finally(() => coming.delete(name)); }
function reshape() {
  const name = looks(), p = bodies[name]; if (!cast.veer || p === cast.veer) return; if (!p) return fetchBody(name); const old = cast.veer, on = old.root.visible; old.root.visible = false; for (const c of old.cloth) { c.mesh.visible = false; c.fresh = true; }
  p.root.position.copy(old.root.position); p.root.rotation.copy(old.root.rotation); cast.veer = p; p.view = undefined; p.root.visible = on;
}
function dress(id = OUTFITS[(OUTFITS.findIndex((o) => o.id === options.outfit) + 1) % OUTFITS.length].id) { options.outfit = id; form.outfit.value = id; apply(); reshape(); ui.caption(OUTFITS.find((o) => o.id === id).name, 1.8); }
/** Change places: you go on as the other one, from where they stand, and the camera walks over. */
function swap() {
  if (!era || change || garage?.ride || !cast.tara || !cast.veer) return; if (!story.hired) return ui.caption('You have not met Tara yet', 2); if (!mate.here || mate.mode === 'ride' || mate.mode === 'replay' || !veer.free || !mate.f.free || hero.mode !== 'ground' || !hero.grounded || mate.d > 40) return;
  const a = hero, b = mate.ctrl, was = { ...a.pos }, at = { ...b.pos, yaw: b.yaw }, hp = veer.hp / veer.max, views = [cast[who].view, friend().view]; b.teleport(a.pos.x, a.pos.z, a.yaw); b.pos.y = was.y; a.teleport(at.x, at.z, at.yaw); a.pos.y = at.y; a.crouching = b.crouching = false; veer.hp = (mate.f.hp / mate.f.max) * veer.max; mate.f.hp = hp * mate.f.max; for (const k of ['armed', 'weapon', 'wind', 'spent']) [veer[k], mate.f[k]] = [mate.f[k], veer[k]];
  for (const m of crew.men) m.foe = m.foe === veer ? mate.f : m.foe === mate.f ? veer : m.foe; const other = who === 'veer' ? 'tara' : 'veer', old = who; wear(other); cast[old].root.visible = true; cast[other].view = views[1]; cast[old].view = views[0]; trail.clear(); mate.i = 0; lock = null; cam.glide(was, a.pos); ui.caption(who === 'tara' ? 'Tara' : 'Hedzi', 1.6);
}

// ------------------------------------------------------------------ growing up: 24 years pass around you, in place
const YEARS = 4.4;
function grow(to, seconds = YEARS) {
  if (change || (to && (!cast.veer || !garage)) || (!to && !cast.baby)) return false; if (garage?.ride && !alight()) return false;
  if (to) ui.sub('The gate is shut'); change = { to, t: 0, len: seconds, from: sky.t % 2, swapped: false }; if (to) audio.swell(); return true;
}
function advanceYears(dt) {
  const c = change; c.t += dt / c.len; const target = c.to ? TIME.adult + 2 : TIME.baby + 2, k = clamp(c.t, 0, 1), e = k * k * (3 - 2 * k); sky.set(c.from + (target - c.from) * e);
  sky.dustU.amt.value = 1 + Math.sin(k * Math.PI) * 2.2;
  if (!c.swapped && k > 0.44) { c.swapped = true; turnOver(c.to); } // the middle of the night
  if (c.t >= 1) { sky.set(target % 2); sky.bakeReflections(); sky.dustU.amt.value = 1; change = null; }
}
/** The city, its people and the body you are in, all in the same instant and the same place. */
function turnOver(to) {
    era = to; city.setEra(era); passage.set(era); grownUps(era); audio.era = era; hero.setStage(era ? 'adult' : 'baby'); cam.stage(era ? 'adult' : 'baby'); wear(era ? 'veer' : 'baby'); garage.era(era);
    if (!era && (Math.abs(hero.pos.y - terrainRaw(hero.pos.x, hero.pos.z)) > 0.5)) { const deep = hero.pos.y < -4; hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); if (deep) cam.snap(hero.pos, 0); } // a baby cannot be down there
    if (era && Math.abs(hero.pos.z - GRILLE.z) < 1.4 && Math.abs(hero.pos.x) < 1.7) { hero.pos.x = clamp(hero.pos.x, -1.1, 1.1); hero.pos.z = GRILLE.z + 1.1; } hero.vel.x = hero.vel.z = 0;
    ui.jumpLabel(era ? 'Jump' : 'Up'); announce(); reel?.rest(era, true);
}
/** Rane's men, Tara and every quarrel belong to the grown city. A baby meets none of it. */
function grownUps(on) { veer.reset(); veer.hp = veer.max; veer.armed = 0; veer.weapon = null; veer.wind = 100; veer.spent = false; quit(); fight = 0; lock = null; act = null; trail.clear(); fans.clear(); crew.era(on); if (on) arena.add(veer); else { arena.remove(veer); mate.leave(); ui.vitals(null); audio.heat = 0; audio.engine(null); crew.drops.length = 0; gang.begin(); gang.update(0, hero.pos); gang.done(); } if (on && story.hired) story.meet({ hero: veer, car: garage.list[0], trail }); arena.take(); }
function announce() {
  if (era) { ui.caption('Twenty-four years later'); if (descent.grown()) later = 5; ui.goal('Suryapur is open to you'); ui.hint([[['Shift'], 'Sprint'], [['Space'], 'Jump, climb'], [['C'], 'Crouch'], [['Esc'], 'Controls']]); }
  else { ui.goal('Follow the lullaby'); ui.hint([[['W', 'A', 'S', 'D'], 'Walk'], [['Shift'], 'Run a little'], [['Space'], 'Over a kerb'], [['Esc'], 'Controls']]); }
}

// ------------------------------------------------------------------ the parts you watch: on the street you play in, in one move of the camera
let film = null, reel = null, due = 0; // { part, t, from, rush, i }
function roll(part) { film = { part, t: 0, i: 0, rush: false, from: { ...hero.pos, yaw: hero.yaw } }; hero.vel.x = hero.vel.z = 0; act = near = null; reel.veil(); cam.film = { at: part.at(0, film.from).cam, k: part === LEFT ? 1 : 0 }; ui.goal(null); ui.hint([[['Space'], 'Hurry on']], 7); }
function screen(dt, P) {
  const f = film; if (P.has('jump') || P.has('use') || P.has('light')) f.rush = true; P.clear(); const was = f.t; f.t = Math.min(f.part.len, f.t + dt * (f.rush ? 8 : 1)); const t = f.t, left = f.part === LEFT, q = f.part.at(t, f.from); cam.film.at = q.cam; cam.film.k = Math.min(1, cam.film.k + dt / 1.6); cam.idle = 0;
  while (f.i < f.part.say.length && f.part.say[f.i][0] <= t) { const [, how, x, y, sec] = f.part.say[f.i++]; if (how === 'cue') { if (x === 'creak') audio.scuff(0.35); else if (x === 'tip') { audio.thud(1, 0.35); audio.scuff(0.6); puffs.burst(1.7, hero.pos.y + 0.1, 58, 5, { size: 0.6, speed: 0.5, life: 1.2 }); } } else if (!f.rush) { if (how === 'cap') ui.caption(x, y); else ui.say(x, y, 3.4); } }
  if (left) { reel.left(dt, t, q); if (t >= f.part.len) { hero.teleport(SPAWN.x, SPAWN.z, -Math.PI / 2); cut(0, 0.12); reel.clear(); reel.rest(0, true); if (cast.baby) cast.baby.view = undefined; announce(); } return; }
  // Raised: the days run over the roofs, the garage grows round him, and he is a man at the end of it.
  if (was < 8 && t >= 8) audio.swell(); if (t > 8) { sky.set(RAISED.sky(t) % 2); sky.dustU.amt.value = 1 + smooth(8, 11, t) * (1 - smooth(31, 34, t)) * 1.6; }
  const h = q.hero; hero.pos.x = h.x; hero.pos.z = h.z; hero.pos.y = groundHeight(h.x, h.z); if (!era && t >= RAISED.nights.grown) { hero.teleport(YARD.end.x, YARD.end.z, YARD.end.yaw, 1.5); turnOver(1); for (const v of garage.list) v.settle(); }
  if (cast.baby && q.baby === null) cast.baby.root.visible = false; reel.raised(dt, t, q, f.from); if (t >= f.part.len) { const e = YARD.end; hero.teleport(e.x, e.z, e.yaw, 1.5); cut(wrapAngle(e.yaw + Math.PI), 0.14); reel.clear(); folk.stage = null; reel.rest(1, true); sky.set(TIME.adult); sky.bakeReflections(); sky.dustU.amt.value = 1; cast.veer.view = undefined; }
}
/** The camera comes down from the scene to your shoulder, and the street is yours. */
function cut(yaw, pitch) { film = null; cam.film.end = true; cam.y = hero.pos.y; cam.yaw = yaw; cam.pitch = pitch; }
/** Iqbal, afterwards: outside his own shut garage. */
const IQBAL = ['They took the garage. They did not take the tools between my ears. Go on.', 'The anklet is not a gift. It was always yours. I only kept it warm.', 'I heard that song too, the night I found you. I pretended I had not.', 'Eat something. You look like your debts.']; let word = 0;
function uncle(dt) { const b = cast.iqbal; if (!b) return; if (!era) { b.root.visible = false; return; } const q = YARD.iqbal, dx = hero.pos.x - q.x, dz = hero.pos.z - q.z, d = Math.hypot(dx, dz); b.root.visible = d < 90; if (d > 90) return; b.yaw = q.yaw; b.root.position.set(q.x, groundHeight(q.x, q.z), q.z); b.root.rotation.set(0, q.yaw, 0); b.rig.update({ dt, mode: 'stand', speed: 0, look: d < 7 ? clamp(wrapAngle(Math.atan2(dx, dz) - q.yaw), -1.1, 1.1) : 0 }); if (d < 0.62 && d > 0.01) { hero.pos.x += (dx / d) * (0.62 - d); hero.pos.z += (dz / d) * (0.62 - d); } }

// ------------------------------------------------------------------ the gym
let drill = null; // { st, back, rest }: at a machine, or the week that passes after a set
function train(st) {
  if (drill || !veer.free) return; drill = { st, back: { ...hero.pos, yaw: hero.yaw }, rest: 0 }; training.begin(st); { const next = SHAPES[SHAPES.indexOf(training.shape) + 1]; if (next) fetchBody(looks(next)); } hero.crouching = false; hero.vel.x = hero.vel.y = hero.vel.z = 0; veer.reset(); Object.assign(hero.pos, { x: st.x, y: st.y, z: st.z }); hero.yaw = st.yaw; cam.glide(drill.back, hero.pos); drill.turn = st.yaw + (st.kind === 'bench' ? 2.3 : st.kind === 'press' ? 0.55 : 0.6); cast.veer.view = undefined; ui.hint([[['Space'], 'On the beat'], [['E'], 'Stop']], 12); audio.scuff(0.3);
}
function quit() { if (!drill) return; const b = drill.back; training.stop(); drill = null; gym.rack(); ui.drill(null); hero.teleport(b.x, b.z, b.yaw); hero.pos.y = b.y; if (cast.veer) cast.veer.view = undefined; ui.hint([]); }
/** One step at the machine. The week afterwards goes over the city in one breath, and the body that comes out of it is his. */
function sweat(dt, P) {
  const s = drill, st = s.st, T = training; hero.vel.x = hero.vel.z = 0; const dy = wrapAngle(s.turn - cam.yaw); if (Math.abs(dy) > 0.02 && !s.free) cam.yaw = wrapAngle(cam.yaw + dy * damp(3, dt)); s.free ||= cam.idle === 0 && T.set?.rep > 0;
  if (s.rest) {
    const k = Math.min(1, (s.rest += dt / 2.6) - 1e-4), e = k * k * (3 - 2 * k); sky.set(s.from + 2 * e); if (k > 0.5 && !s.done) { s.done = true; reshape(); worth(); veer.hp = veer.max; } if (k >= 0.999) { sky.set(s.from % 2); const r = s.result; quit(); if (r.shape) { audio.chime(); ui.caption(r.shape.name === 'Built' ? 'Months of mornings. People have started to turn their heads.' : 'Your shirt is tighter than it was. So is your jaw.', 5); } } return;
  }
  if (P.has('use') || P.has('duck')) { P.delete('use'); P.delete('duck'); return quit(); }
  if (P.has('jump') || P.has('light')) { const w = T.push(); if (w === 'Perfect') audio.clack(0.8); else if (w) audio.scuff(0.25); } P.delete('jump'); P.delete('light');
  const r = T.update(dt); if (r) audio.clack(0.35); if (r && r !== 'rep') { s.result = r; s.rest = 1e-3; s.from = sky.t % 2; s.turn = hero.yaw + 0.35; s.free = false; if (st.kind === 'bench' || st.kind === 'press') s.turn = hero.yaw + 1.1; ui.caption(r.again ? 'A week of the same machine. Variety would do more.' : 'A week of mornings', 2.4); }
}
/** Where the weight is: 0 easy, 1 hard. */
const strain = () => (training.set ? 0.5 - 0.5 * Math.cos(training.beat * Math.PI * 2) : 0);

// ------------------------------------------------------------------ one step of the world
function simulate(dt, inp) {
  clock += dt; if (due > 0) { due -= dt; if (cast.mother && cast.baby && reel) { due = 0; cam.go = true; roll(LEFT); } else if (due <= 0) { due = 0; cam.go = true; announce(); } inp.pressed.clear(); return; }
  if (film) { screen(dt, inp.pressed); folk.stage = film?.part === RAISED && film.t > 8 ? { x: 32.6, z: 46.4, r: 6 } : null; folk.update(dt, hero.pos, { ...cam.cam.position, ...cam.dir }, null, null); garage?.pose(dt); if (era && garage) { gang.begin(); company(dt); gang.done(); } return; }
  uncle(dt); if (change) advanceYears(dt);
  const f = cam.dir, b = body(), hold = change && !change.swapped && change.to === 1, wish = hold ? { x: 0, z: 0 } : { x: f.fx * inp.y - f.fz * inp.x, z: f.fz * inp.y + f.fx * inp.x };
  const turnTo = (angle) => clamp(wrapAngle(angle - hero.yaw), -1, 1), look = turnTo(cam.yaw + Math.PI), P = inp.pressed, view = { x: cam.cam.position.x, z: cam.cam.position.z, ...f }, ride = garage?.ride;
  if (ride) { // at the wheel
    const people = [...crew.men.filter((m) => !m.away), ...(mate.here && mate.mode !== 'ride' ? [mate] : []), ...fans.here], v = garage.drive(dt, inp, folk.limit(ride, people)); folk.push(v.pos, 0.6); Object.assign(hero.pos, v.pos); hero.vel.x = v.vel.x; hero.vel.y = 0; hero.vel.z = v.vel.z; hero.yaw = v.yaw; hero.grounded = true; hero.sprinting = false; P.delete('jump'); P.delete('duck');
    if (v.hit > 1.2) audio.scuff(clamp(v.hit / 9, 0.1, 1)); audio.engine(v.kind, garage.rev, v.gas, garage.slip); if (garage.leaving && Math.abs(v.v) < 1.4) alight();
  } else if (drill) sweat(dt, P); else if (era) quarrel(dt, wish, inp, P); else { hero.update(dt, wish, { sprint: inp.sprint, walk: walking, jump: inp.jump, jumpPressed: P.has('jump'), duck: inp.duck, duckPressed: P.has('duck') }); }
  if (!ride) { if (hero.mode === 'ground') folk.push(hero.pos, hero.body.radius); for (const n of ['jump', 'duck', 'light', 'heavy', 'lock']) P.delete(n); const ev = hero.event; if (ev?.type === 'splash') { audio.splash(ev.force); wet = 1; } else if (ev) audio.scuff(ev.type === 'grab' ? 0.35 : 0.15); }
  if (era && garage) { garage.around(hero.pos, QUALITY[options.quality].reach * 95); others(dt, view); }
  folk.update(dt, hero.pos, { ...cam.cam.position, ...f }, garage?.ride, crew.fighting.length ? hero.pos : null); garage?.pose(dt);
  const p = hero.pos, sp = hero.speed; still = sp > 0.08 || !hero.grounded || garage?.ride || !veer.free ? 0 : still + dt;
  if (hero.stage === 'adult' && !change) cam.stage(garage?.ride ? garage.ride.kind : drill ? 'gym' : hero.mode === 'swim' ? 'swim' : hero.crouching ? 'crouch' : fight > 0 || !veer.free ? 'fight' : 'adult');
  gang.begin(); if (b && garage?.ride) b.rig.update({ dt, look: look * 0.35, lean: 0, ...garage.seat(b.root) });
  else if (b && drill) { const st = drill.st; b.root.position.set(hero.pos.x, hero.pos.y, hero.pos.z); b.root.rotation.set(0, hero.yaw, 0); if (st.kind === 'run') b.rig.update({ dt, mode: training.set ? 'walk' : 'stand', speed: 4.4, look: 0, onStep: (v) => audio.step(v * 0.6, 'adult') }); else { b.rig.update({ dt, mode: drill.rest ? 'stand' : 'train', kind: st.kind, d: strain(), h: BENCH, look: 0 }); if (!drill.rest) gym.hold(st.kind, b); else gym.rack(); } }
  else if (b) { const mode = animate(dt, b, hero, era ? veer : null, col, { still: hold ? 9 : still, ready: fight > 0 && (aim !== null || sp < 0.3), look: look * (still > 0.4 || hero.mode === 'hang' ? 0.8 : 0.3), onStep: (v) => { audio.step(hero.crouching ? v * 0.4 : v, hero.stage); if (hero.depth > 0.1) audio.splash(0.12); } }); if (era && veer.armed > 0) gang.arm(b, mode, veer.weapon ?? 'lathi'); }
  if (era && garage) { company(dt); gang.done(); }
  if (hero.mode === 'swim') { const beat = Math.floor(clock * (sp > 0.5 ? 1.05 : 0.5)); if (beat !== stroke) { stroke = beat; audio.splash(hero.under ? 0.04 : 0.1 + sp * 0.05); } }
  gym.update(era, p); near = era && started && !change && !drill && !garage?.ride && hero.mode === 'ground' && hero.grounded && veer.free ? garage.nearest(p) : null; if (near?.kind === 'car' && !story.hired) near = null; act = era && started && !change && !drill ? offer() : null; if (era && !greeted && !drill && indoors(p)) { greeted = true; ui.caption(who === 'veer' ? 'The gym Iqbal always said you had no money for' : 'It smells of iron and effort', 4); }
  // Story beats are places, not levels: they only watch where you are.
  if (era === 0 && !change && started) { const d = Math.hypot(p.x - GRILLE.x, p.z - GRILLE.z), away = Math.round(d); ui.sub(d > 3 ? `It is coming from the stepwell, ${away} m ahead` : 'The gate is shut'); if (d < 0.75 && cast.iqbal && cast.veer_boy && cast.veer_teen && cast.veer && garage && who === 'baby') roll(RAISED); else if (d < 0.75) { grow(1); ui.caption('The gate is shut. The song goes on without you.', 2.4); } }
  if (later > 0 && era && !change) { later -= dt; if (later <= 0) ui.caption('Iqbal’s garage is seized for a debt he never explained. All he saved for you is the brass anklet you were found with.', 8); }
  if (passage.update(dt) || passage.era !== era) city.open = passage.ajar > 0;
  if (era === 1 && !found && hero.under && Math.hypot(p.x - SHAFT.x, p.z - SHAFT.z) < 2.6) { found = true; audio.chime(); ui.caption('Behind the bars, the water goes on down. So does the song.', 6); }
}

/** On foot and grown: the same body walks, climbs, swims and fights. */
function quarrel(dt, wish, inp, P) {
  const foot = hero.mode === 'ground' && hero.grounded, run = inp.sprint && hero.speed > 3.8, tight = crew.fighting.some((m) => m.f.far(veer) < 13); if (tight && fight <= 0) { audio.heat = 0.7; if (!taught) { taught = true; ui.hint([[['Left click'], 'Strike'], [['F'], 'Heavy'], [['Right click'], 'Guard, tap in time to parry'], [['Space'], 'Dodge'], [['R'], 'Lock on']], 16); } } fight = tight ? 2 : Math.max(0, fight - dt);
  if (lock && (lock.down || lock.gone || lock.far(veer) > 15)) lock = null; if (P.has('lock')) lock = lock ? null : arena.pick(veer, cam.yaw + Math.PI, 13);
  const pushing = wish.x || wish.z, to = pushing ? Math.atan2(wish.x, wish.z) : cam.yaw + Math.PI, best = lock ?? arena.pick(veer, to), dodge = foot && fight > 0 && !inp.sprint, strike = P.has('light') || P.has('heavy'), guard = !!inp.guard && !run;
  aim = foot && !hero.crouching && (guard || (fight > 0 && !run)) && best && (lock || guard || best.far(veer) < 3.4) ? best : null; if ((strike || guard) && hero.crouching && hero.canStand) hero.crouching = false;
  veer.update(dt, wish, { sprint: inp.sprint, walk: walking, jump: inp.jump && !dodge, jumpPressed: P.has('jump') && !dodge, duck: inp.duck, duckPressed: P.has('duck') && fight <= 0 }, { light: P.has('light'), heavy: P.has('heavy'), dodge: dodge && P.has('jump'), guard, target: best && best.far(veer) < 4.2 ? best : null, watch: aim ? veer.angle(aim) : guard ? cam.yaw + Math.PI : undefined, cap: 3.3 });
  // Beaten: Tara pulls you up. With nobody near, they lose interest and you get up by yourself, exactly where you fell.
  if (veer.state === 'out') { dead += dt; const help = mate.here && mate.d < 30 && mate.f.state !== 'out'; alone = help ? 0 : alone + dt; if (alone > 5.5 || dead > 13) { veer.revive(veer.max * 0.4); ui.caption('Nobody came. You get up anyway.', 3.5); } } else dead = alone = 0;
}
/** Everybody else who counts: Tara, Rane's men, what was said and what was hit. */
function others(dt, view) {
  const ride = garage?.ride ?? null; trail.record(hero, dt); if (mate.here) mate.update(dt, { hero: veer, trail, crew, riding: ride, cam: view }); crew.update(dt, { hero: veer, mate: mate.here && mate.mode !== 'ride' ? mate.f : null, riding: ride, trail, cam: view }); arena.spread(dt); if (!ride && hero.mode === 'ground' && veer.free) folk.push(hero.pos, 0.3, [...crew.men.filter((m) => !m.away && !m.f.down), ...fans.here]);
  const shape = who === 'veer' ? SHAPES.indexOf(training.shape) : 0; if (!change) fans.update(dt, (fans.now = { hero: veer, tara: mate.here && mate.mode !== 'ride' ? mate : null, shape, riding: ride, fighting: crew.fighting.length > 0 || fight > 0, busy: !!drill, cam: view }));
  const world = { hero: veer, car: garage.list[0], riding: ride, folk, trail, camera: view, still, high: hero.grounded && hero.pos.y - groundHeight(hero.pos.x, hero.pos.z, hero.pos.y) > 2.8 && !shaft(hero.pos), below: descent.stage === 'below', mate: mate.here ? mate : null, talker: folk.list.some((q) => q.root.visible && Math.hypot(q.pos.x - hero.pos.x, q.pos.z - hero.pos.z) < 4.5 && Math.abs(q.pos.y - hero.pos.y) < 1.5) }; if (started && !change) { story.update(dt, world); descent.update(dt, world); goalT -= dt; if (goalT <= 0) { goalT = 0.4; ui.goal(...(descent.goal(world) ?? story.goal(world))); } }
  if (story.stage === 'dash') audio.engine('car', 0.35 + Math.abs(world.car.v) * 0.05, 1, 0.1); story.now = world;
  for (const c of [...story.cues.splice(0), ...descent.cues.splice(0)]) cue(c); for (const [t, s] of descent.lines.splice(0)) ui.caption(t, s); for (const [n, t] of descent.words.splice(0)) ui.say(n, t); if (story.page) { ui.caption(story.page, 6); story.page = null; } for (const [n, t] of story.words.splice(0)) ui.say(n, t); for (const [n, t] of fans.words.splice(0)) ui.say(n, t); for (const [t, s] of fans.lines.splice(0)) { ui.caption(t, s); audio.chime(); } for (const t of mate.words.splice(0)) ui.say(mate.f.name, t); for (const t of crew.words.splice(0)) ui.say('Rane’s man', t, 2.6);
  const ev = arena.take(); if (ev.length) { crew.react(ev); for (const e of ev) blow(e); } audio.heat = crew.fighting.length ? Math.min(1, 0.6 + crew.fighting.length * 0.12) : crew.men.some((m) => !m.out && m.alarm > 0.3) ? 0.22 : 0; hurt = veer.hp < veer.max - 1 || veer.wind < 99 || (mate.here && mate.f.hp < mate.f.max - 1) ? 2.5 : Math.max(0, hurt - dt);
}
let goalT = 0, later = 0, greeted = false; const shaft = (p) => isBelow(p.x, p.z, p.y) && p.y > -50 && Math.max(Math.abs(p.x), Math.abs(p.z + 44)) < 10;
function cue(c) {
  const car = garage.list[0].pos; if (c === 'horn') audio.horn(); else if (c === 'stop') { audio.skid(); audio.engine(null); cam.kick(0.5); const q = garage.list[0]; for (const [a, l] of [[1.4, 0.8], [1.4, -0.8], [-1.4, 0.8], [-1.4, -0.8]]) { const w = q.at(a, l); puffs.burst(w.x, car.y + 0.25, w.z, 4, { size: 1.1, speed: 1.4, life: 1.3 }); } } else if (c === 'mend') audio.spanner(); else if (c === 'chime') audio.chime(); else if (c === 'fit') { audio.chime(); doors.fitted = true; } else if (c === 'door') { audio.grind(3.4); cam.kick(0.6); for (let i = -2; i <= 2; i++) puffs.burst(i * 0.7, -11.7, -20.4, 4, { size: 1.1, speed: 0.7, life: 1.8, color: 0xb8a080 }); } else if (c === 'wheel') audio.ratchet(); else if (c === 'gate') audio.grind(4); else if (c === 'arrive') audio.arrive(); else if (c === 'starts') { audio.engine('car', 0.5, 1, 0); setTimeout(() => { if (!garage.ride) audio.engine(null); }, 1700); } else if (c === 'lullaby') { audio.lullaby(); ui.say(who === 'tara' ? 'You' : 'Tara', 'hums, looking at nothing. It is the song from the stepwell.', 7); }
  else if (c[0] === 'torn') { const [x, z] = c[1].book; puffs.paper(x, hero.pos.y + 0.8, z); audio.paper(); audio.chime(); }
}
/** One thing that happened in a fight, as sound, dust and a jolt. */
function blow(e) {
  const { type, by, on, move } = e, at = (on ?? by).pos, near = clamp(1.25 - Math.hypot(at.x - hero.pos.x, at.z - hero.pos.z) / 24, 0, 1), mine = by === veer || on === veer, wood = !!move?.wood, force = (move?.dmg ?? 8) / 28; if (near <= 0) return;
  if (type === 'swing') return audio.whoosh(near * (mine ? 1 : 0.6), wood); if (type === 'dodge') { puffs.burst(at.x, at.y + 0.1, at.z, 3, { size: 0.45 }); return audio.scuff(0.3 * near); } if (type === 'grab' || type === 'quiet') return audio.scuff(0.35 * near); if (type === 'miss' || type === 'rise' || type === 'dodged') return;
  const mx = (by.pos.x + at.x) / 2, mz = (by.pos.z + at.z) / 2; if (type === 'parry') { audio.parry(); puffs.burst(mx, at.y + 1.35, mz, 5, { color: 0xffd98a, size: 0.3, speed: 1.6, life: 0.3, alpha: 0.95 }); if (mine) { freeze = 0.1; cam.kick(0.5); } return; } if (type === 'block') { if (wood) audio.clack(near); audio.block(near); if (mine) cam.kick(0.25); return; }
  audio.thud(near, force, wood); puffs.burst(mx, at.y + 1.25, mz, 3, { color: 0xe9cfa0, size: 0.32, speed: 0.9, life: 0.35, alpha: 0.6 }); if (type === 'knock' || type === 'out') puffs.burst(at.x, at.y + 0.15, at.z, 7, { size: 0.9, speed: 1.5, life: 1 }); if (mine) { freeze = type === 'shrug' ? 0.03 : 0.045 + force * 0.05; cam.kick(on === veer ? 0.5 + force * 0.6 : 0.2 + force * 0.5); }
}
/** The bodies of your friend and of Rane's men. */
function company(dt) {
  if (story.stage === 'wait' || story.stage === 'dash' || story.stage === 'stall' || story.stage === 'mend') { const t = cast.tara; if (t) { t.root.visible = true; t.rig.update({ dt, look: 0.2, lean: 0, ...garage.seat(t.root, garage.list[0], null, 1) }); } }
  const q = friend(); if (q && mate.here) { const c = mate.ctrl, away = Math.hypot(cam.cam.position.x - c.pos.x, cam.cam.position.z - c.pos.z); q.root.visible = mate.mode === 'ride' || away > 0.62; if (mate.mode === 'ride' && garage.ride) { mate.rode += dt; q.view = undefined; q.rig.update({ dt, look: 0, lean: 0, ...garage.beside(q.root, garage.ride, mate.from, mate.rode) }); } else { const mode = animate(dt, q, c, mate.f, col, { ready: mate.mode === 'fight', look: mate.mode === 'follow' && c.speed < 0.3 && mate.d < 6 ? clamp(wrapAngle(mate.f.angle(veer) - c.yaw), -1, 1) * 0.7 : 0, onStep: (v) => { if (mate.d < 9) audio.step(v * 0.3, 'adult'); } }); if (mate.f.armed > 0) gang.arm(q, mode, mate.f.weapon ?? 'lathi'); } } else if (q) q.root.visible = false;
  for (const o of fans.list) { const b = cast[o.model]; if (!b) { if (o.here || training.form > 20) call(o.model); continue; } if (o.fresh) { o.fresh = false; b.view = undefined; } b.root.visible = o.here && Math.hypot(cam.cam.position.x - o.pos.x, cam.cam.position.z - o.pos.z) > 0.6; if (o.here) animate(dt, b, o.ctrl, null, col, { look: o.look * 0.7 }); }
  gang.update(dt, hero.pos, cam.cam.position);
}
/** Fetch somebody the first time they are wanted. */
const called = new Set(); function call(name) { if (called.has(name)) return; called.add(name); meet(name).catch((e) => console.error(`${name} could not be fetched.`, e)); }
/** What E would do here. The nearest human business comes before the nearest machine. */
function offer() {
  if (garage.ride) return hero.speed < 1.5 && garage.t > 1.5 ? { text: 'Get out', short: 'Get out', go: null } : null; if (!veer.free || hero.mode !== 'ground' || !hero.grounded) return null; const m = crew.unaware(veer); if (m) return { text: 'Take him down', short: 'Grab', go: () => { hero.crouching = false; veer.takedown(m.f); } };
  if (who === 'veer' && fight <= 0 && indoors(hero.pos)) { let best = null, d = 1; for (const s of STATIONS) { const q = Math.hypot(s.x - hero.pos.x, s.z - hero.pos.z) / s.near; if (q < d) { d = q; best = s; } } if (best) return { text: best.verb, short: 'Train', go: () => train(best) }; }
  const t = story.now && (descent.offer(story.now) ?? story.offer(story.now)); if (t) return t; const o = fans.now && who === 'veer' && fans.offer(fans.now); if (o) return o; const u = YARD.iqbal; if (cast.iqbal && fight <= 0 && Math.hypot(u.x - hero.pos.x, u.z - hero.pos.z) < 1.9) return { text: 'Talk to Iqbal', short: 'Talk', go: () => { hero.yaw = Math.atan2(u.x - hero.pos.x, u.z - hero.pos.z); ui.say('Iqbal', IQBAL[word++ % IQBAL.length], 4.5); } }; const i = crew.drops.findIndex((d) => d.kind !== (veer.armed && veer.weapon) && Math.hypot(d.x - hero.pos.x, d.z - hero.pos.z) < 1.4 && Math.abs(d.y - hero.pos.y) < 1); if (i >= 0) return { text: `${veer.armed ? 'Swap for' : 'Pick up'} the ${WEAPONS[crew.drops[i].kind].name.toLowerCase()}`, short: 'Take', go: () => { const d = crew.drops.splice(i, 1)[0]; if (veer.armed > 0) crew.drops.push({ kind: veer.weapon, x: hero.pos.x, y: hero.pos.y, z: hero.pos.z, yaw: hero.yaw + 1.2, uses: veer.armed }); veer.take(d.kind, d.uses); audio.scuff(0.3); } };
  return near ? { text: near.kind === 'car' ? 'Drive the Maharani' : near.kind === 'bike' ? 'Ride the Bijlee' : `Drive the ${near.spec.name.toLowerCase()}`, short: 'Get in', go: () => board(near) } : null;
}
/** Where things are on the screen, for the signs over people's heads. */
const seen = new THREE.Vector3(); function heads() {
  const list = [], put = (f, up, more) => { seen.set(f.pos.x, f.pos.y + up, f.pos.z).project(cam.cam); if (seen.z < 1 && Math.abs(seen.x) < 1 && Math.abs(seen.y) < 1) list.push({ x: (seen.x * 0.5 + 0.5) * innerWidth, y: (0.5 - seen.y * 0.5) * innerHeight, ...more }); };
  for (const m of crew.men) { if (m.out || m.away || m.f.far(veer) > 32) continue; const f = m.f, wind = f.state === 'attack' && !f.landed && (f.target === veer || f.target === null), up = f.big ? 2.2 : 2.0, target = f === lock || f === aim; m.shown = m.mind === 'fight' ? (m.shown ?? 0) + 1 / 60 : 0; const kind = wind ? (f.move.crush ? 'dodge' : 'guard') : m.mind === 'notice' || m.mind === 'search' ? 'see' : m.mind === 'fight' && m.shown < 1.1 ? 'found' : ''; const busy = m.mind === 'fight', d = f.far(veer); if (kind || target || busy) put(f, up, { kind, ...((target || (busy && d < 14)) && { hp: f.hp / f.max, wind: f.wind / 100, spent: f.spent, gear: d < 9 || target ? f.gear?.name : '' }) }); }
  for (const o of fans.here) if (o.heart > 0 || fans.with === o || (o.loves && o.d < 9)) put(o.ctrl, 1.95, { kind: 'heart', gear: o.name });
  return list;
}

function board(v) { garage.enter(v, hero); hero.crouching = false; near = act = null; veer.reset(); arena.remove(veer); lock = null; fight = 0; ui.riding(true); ui.jumpLabel('Brake'); ui.prompt(null); ui.caption(v.home ? v.spec.name : `The ${v.spec.name}`, 2); ui.hint([[['W'], 'Go'], [['S'], 'Brake, reverse'], [['A', 'D'], 'Steer'], [['Space'], 'Handbrake'], [['E'], 'Get out']], 10); audio.scuff(0.5); }
function alight() { const q = garage.exit(); if (!q) { garage.leaving = false; ui.caption('No room to get out here', 2); return false; } hero.teleport(q.x, q.z, q.yaw); hero.pos.y = q.y; if (cast[who]) cast[who].view = undefined; arena.add(veer); ui.riding(false); ui.hint([]); audio.engine(null); audio.scuff(0.4); return true; }

function pressed(inp) {
  const P = inp.pressed; if (P.has('pause') || P.has('help')) return pause(!paused); if (paused) return;
  if (P.has('pace')) { walking = !walking; ui.caption(walking ? 'Walking' : 'Running', 1.2); }
  if (P.has('use') && !drill) { if (P.has('light')) P.delete(act && fight <= 0 ? 'light' : 'use'); if (P.has('use')) { if (garage?.ride) garage.leaving = !garage.leaving; else act?.go?.(); act = null; } }
  if (drill || film || due > 0) { P.delete('age'); P.delete('swap'); P.delete('outfit'); } if (P.has('age')) grow(era ? 0 : 1, 2.6); if (P.has('swap')) swap(); if (P.has('outfit') && era && who === 'veer' && !change) dress(); if (P.has('debug')) { debug = !debug; if (!debug) ui.debug(null); }
}
function begin() { if (started) return; started = true; audio.start(); ui.title(false); if (query.has('skip')) { cam.go = true; announce(); } else due = 9; canvas.focus({ preventScroll: true }); }
function pause(on) { paused = on; input.enabled = !on; ui.menu(on); audio.pause(on); if (on) input.release(); else { last = performance.now(); canvas.focus({ preventScroll: true }); } }

// ------------------------------------------------------------------ picture and settings
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[options.quality].px) * pixel); renderer.setSize(w, h, false); materials.halo.uniforms.tall.value = h * renderer.getPixelRatio(); cam.cam.aspect = w / h; cam.cam.updateProjectionMatrix(); }
function apply() { const q = QUALITY[options.quality] ?? QUALITY.high; audio.setVolume(options.volume); cam.sens = options.sens; cam.invert = options.invert; city.scale = q.reach; lens.set(q.taps); if (sky.sun.shadow.mapSize.x !== q.shadow) { sky.sun.shadow.mapSize.set(q.shadow, q.shadow); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } resize(); try { localStorage.setItem('neeche', JSON.stringify(options)); } catch { /* settings simply reset next time */ } }
const form = document.querySelector('#options'); for (const [k, v] of Object.entries(options)) if (form[k]) form[k][typeof v === 'boolean' ? 'checked' : 'value'] = v;
form.addEventListener('input', () => { Object.assign(options, { volume: +form.volume.value, sens: +form.sens.value, invert: form.invert.checked, quality: form.quality.value, outfit: form.outfit.value }); pixel = 1; apply(); reshape(); }); document.querySelector('#resume').addEventListener('click', () => pause(false)); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused) pause(true); });

/** Rings round a swimmer, and thick green light whenever the camera itself goes under. */
function water(dt) {
  const u = materials.water.userData.u, c = cam.cam.position, inside = waterAt(hero.pos.x, hero.pos.z, hero.pos.y) > hero.pos.y; wet += ((inside ? 0.35 + Math.min(1, hero.speed * 0.4) : 0) - wet) * damp(inside ? 3 : 1, dt); u.time.value = (u.time.value + dt) % 6000; if (inside) { u.who.value.x = hero.pos.x; u.who.value.y = hero.pos.z; } u.who.value.z = wet;
  const under = c.y < waterAt(c.x, c.z, c.y) - 0.02; if (under !== sunk) sky.under = sunk = under;
}

let slow = 0, fps = 60;
function adapt(ms) { frame += (ms - frame) * 0.05; fps = 1000 / frame; if (query.has('fixed')) return; slow = frame > 22 ? slow + 1 : frame < 12 && pixel < 1 ? slow - 1 : 0; if (slow > 45 && pixel > 0.55) { pixel *= 0.86; slow = 0; resize(); } if (slow < -240) { pixel = Math.min(1, pixel / 0.9); slow = 0; resize(); } }
function overlay() { const i = renderer.info.render; ui.debug([`${fps.toFixed(0)} fps   ${(renderer.getPixelRatio()).toFixed(2)}x`, `position  ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`, `chunks in memory  ${city.chunks.size} above, ${city.under.size} below`, `built ${city.stats.built}   dropped ${city.stats.dropped}`, `building  ${city.job ? `${city.job.i}, ${city.job.j}` : 'nothing'}`, `longest slice  ${city.stats.worst.toFixed(1)} ms`, `draw calls ${i.calls}   triangles ${(i.triangles / 1000).toFixed(0)}k`].join('\n')); }

function tick(now) {
  const ms = now - last; last = now; const dt = Math.min(0.1, ms / 1000), inp = input.read(dt); ui.device(input.device); pressed(inp);
  if (!paused && dt > 0) {
    const go = freeze > 0 ? dt * 0.12 : dt; freeze = Math.max(0, freeze - dt); const n = Math.max(1, Math.ceil(go / 0.0185)); for (let i = 0; i < n; i++) { simulate(go / n, inp); drape(go / n); } cam.lock = lock?.pos ?? null; puffs.update(go);
    const ride = garage?.ride, room = cam.update(dt, hero.pos, inp, hero.speed, ride ? hero.speed > 13 : hero.sprinting, hero.yaw); if (body() && !film) body().root.visible = cam.shot > 0.6 || room > (hero.stage === 'baby' ? 0.5 : 0.85);
    ui.drill(drill ? { name: drill.rest ? training.shape.name : drill.st.name, ...(!drill.rest && training.set && { rep: Math.min(REPS, training.set.rep + 1), of: REPS, beat: training.beat, word: training.set.word }), strength: training.strength / 100, stamina: training.stamina / 100 } : null); ui.prompt(act?.text ?? null, act?.short); ui.fighting(fight > 0 && !ride); ui.jumpLabel(ride ? 'Brake' : !era ? 'Up' : fight > 0 ? 'Dodge' : 'Jump'); ui.marks(era && !film ? heads() : []); ui.vitals(era && (fight > 0 || hurt > 0) ? [veer, ...(mate.here ? [mate.f] : [])].map((f) => ({ name: f.name, hp: f.hp / f.max, wind: f.wind / 100, spent: f.spent, gear: f.gear ? `${f.gear.name}  ${f.armed}` : 'Bare hands' })) : null); water(dt);
    city.update(hero.pos.x, hero.pos.z, change || film ? 7 : ride ? 5 : 3.5, hero.pos.y, cam.cam.position); doors.update(city.deep); if (city.deep !== 'above' || indoors(hero.pos)) stand([hero.pos, ...(mate.here ? [mate.pos] : []), ...folk.list.filter((q) => q.root.visible).map((q) => q.pos)]); renderer.shadowMap.autoUpdate = city.sunlit !== false; sky.update(dt, hero.pos, cam.cam); audio.update(cam.cam, city.deep === 'city' ? Math.hypot(hero.pos.x, hero.pos.z + 134) * 0.6 : Math.hypot(hero.pos.x, hero.pos.z + 14), sky.cave); adapt(ms);
  }
  lens.draw(scene, cam.cam, sky); if (debug) overlay();
}

// ------------------------------------------------------------------ start: the street is standing before the first picture is drawn
await document.fonts.load('700 40px Inter'); gang.furnish();
hero.setStage('baby'); city.prime(SPAWN.x, SPAWN.z); hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); cam.snap(hero.pos, 0); cam.shot = query.has('skip') ? 0 : 1; apply(); input.first = begin; if (query.has('skip')) begin();
sky.reflect(materials.water, ...Object.values(vehicleMaterials()));
meet('baby').then(() => { if (who === 'baby') wear('baby'); reel = new Reel(scene, col, cast, groundHeight); reel.rest(0, query.has('skip')); garage = new Garage(scene, col); return query.has('skip') ? null : meet('mother'); }).then(() => person(looks())).then((p) => { p.root.visible = false; scene.add(p.root, ...p.cloth.map((c) => c.mesh)); bodies[p.name] = cast.veer = p; reshape(); }).then(() => meet('tara')).then(() => Promise.all(['iqbal', 'veer_boy', 'veer_teen'].map(meet))).then(() => gang.summon()).then(() => folk.summon()).catch((e) => console.error('A character could not be fetched.', e));
renderer.setAnimationLoop(tick);

/** For the tests and the curious. */
window.__neeche = { drape, lens, passage, descent, turns: () => SPIRAL.filter((q) => q.kind === 'corner').map((q) => [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2]), scene, renderer, hero, cam, city, sky, folk, cast, col, options, ui, input, audio, grow, wear, load, simulate, pressed, board, alight, water, get garage() { return garage; }, arena, veer, crew, mate, trail, get film() { return film; }, get reel() { return reel; }, roll, RAISED, LEFT, training, STATIONS, fans, gym, begin, train, reshape, worth, bodies, get drill() { return drill; }, story, gang, puffs, swap, get near() { return near; }, get act() { return act; }, get fight() { return fight; }, get lock() { return lock; }, get era() { return era; }, get who() { return who; }, get changing() { return !!change; }, get started() { return started; }, get clock() { return clock; }, setWho: wear, stop: () => renderer.setAnimationLoop(null), tick };
