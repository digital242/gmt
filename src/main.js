// Mayabhai: The Redemption of Childhood. Phase 7: the road out, and Kharghar at the end of it: its crowds, its traffic, and the man at the top of the tower.
import * as THREE from 'three';
import { clamp, damp, smooth, wrapAngle } from './core/math.js';
import { Crew } from './combat/crew.js';
import { Arena, Fighter, MOVES } from './combat/fighter.js';
import { Gang } from './combat/gang.js';
import { FATHER, Feud, LIFE, Rane } from './combat/rane.js';
import { WEAPONS } from './combat/weapons.js';
import { Audio } from './core/audio.js';
import { Shelf, VERSION, apply as recall, body as bodyOf, capture, check, fromCode, placeName, setBody, toCode } from './core/chronicle.js';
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
import { Descent, way } from './story/descent.js';
import { REPS, SHAPES, Training } from './story/gym.js';
import { House } from './story/house.js';
import { Kharghar, YARD_CAR } from './story/kharghar.js';
import { SCENES, WELLSIDE } from './story/scenes.js';
import { BIKE, PAUSE, SPOT, Youth } from './story/youth.js';
import { Mending, PARTS, UPGRADES, Works, rupees } from './story/works.js';
import { CollisionWorld } from './world/collision.js';
import { SPIRAL } from './world/below-plan.js';
import { GymView } from './world/gym-view.js';
import { BENCH, STATIONS, indoors } from './world/gym-plan.js';
import { burn, stand } from './world/lamplight.js';
import { ESTATE, HAVELI, SHOP, WAY_IN, inHaveli, inShop } from './world/estate-plan.js';
import { EstateView } from './world/estate-view.js';
import { GRILLE, SHAFT, SPAWN, groundHeight, isBelow, terrainRaw, waterAt } from './world/layout.js';
import { makeMaterials } from './world/materials.js';
import { Passage } from './world/passage.js';
import { PassageView } from './world/passage-view.js';
import { Puffs } from './world/puffs.js';
import { Sky, TIME } from './world/sky.js';
import { Skyline } from './world/skyline.js';
import { Lens } from './world/lens.js';
import { Metropolis } from './world/metropolis.js';
import { CITY, KERB, LIFT, PLACES, WAY, inMetro, roadZ } from './world/metro-plan.js';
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
materials.lake.uniforms.air = sky.u.dark; const skyline = new Skyline(scene, sky, materials.night); const passage = new Passage(col), descent = new Descent(passage), doors = new PassageView(scene, materials, passage), works = new Works(), house = new House(), gate = new EstateView(scene, materials, col), metro = new Metropolis(scene, col, options.quality), youth = new Youth(col, arena), rane = new Rane(col, arena, crew), feud = new Feud(rane, crew), khar = new Kharghar(), father = new Rane(col, arena, crew, FATHER);
const folk = new Townsfolk(scene, col, QUALITY[options.quality]?.folk ?? 9), cast = {};
let who = 'baby', era = 0, paused = false, started = false, walking = false, debug = false, still = 0, change = null, pixel = 1, frame = 16, near = null, sunk = false, wet = 0, stroke = 0, found = false, act = null, fight = 0, lock = null, aim = null, freeze = 0, taught = false, hurt = 0, alone = 0, dead = 0, last = performance.now(), clock = 0;

// ------------------------------------------------------------------ people
async function meet(name, as = name) { const p = await person(name); p.root.visible = false; scene.add(p.root, ...p.cloth.map((c) => c.mesh)); cast[as] = p; return p; }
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
  if (!era || change || garage?.ride || !cast.tara || !cast.veer) return; if (!story.hired) return ui.caption('You have not met Tara yet', 2); if (!mate.here || mate.mode === 'ride' || mate.mode === 'away' || feud.busy || mate.mode === 'replay' || !veer.free || !mate.f.free || hero.mode !== 'ground' || !hero.grounded || mate.d > 40) return;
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
    if (youth.age) { youth.end(); reel?.pack(); }
    era = to; city.setEra(era); passage.set(era); grownUps(era); audio.era = era; hero.setStage(era ? 'adult' : 'baby'); cam.stage(era ? 'adult' : 'baby'); wear(era ? 'veer' : 'baby'); garage.era(era);
    if (!era && (Math.abs(hero.pos.y - terrainRaw(hero.pos.x, hero.pos.z)) > 0.5)) { const deep = hero.pos.y < -4; hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); if (deep) cam.snap(hero.pos, 0); } // a baby cannot be down there
    if (era && Math.abs(hero.pos.z - GRILLE.z) < 1.4 && Math.abs(hero.pos.x) < 1.7) { hero.pos.x = clamp(hero.pos.x, -1.1, 1.1); hero.pos.z = GRILLE.z + 1.1; } hero.vel.x = hero.vel.z = 0;
    ui.jumpLabel(era ? 'Jump' : 'Up'); announce(); reel?.rest(era, true);
}
/** Rane's men, Tara and every quarrel belong to the grown city. A baby meets none of it. */
function grownUps(on) { veer.reset(); veer.hp = veer.max; veer.armed = 0; veer.weapon = null; veer.wind = 100; veer.spent = false; quit(); fight = 0; lock = null; act = null; trail.clear(); fans.clear(); crew.era(on); if (on) arena.add(veer); else { arena.remove(veer); mate.leave(); ui.vitals(null); audio.heat = 0; audio.engine(null); crew.drops.length = 0; gang.begin(); gang.update(0, hero.pos); gang.done(); } if (on && story.hired) { story.meet({ hero: veer, car: garage.list[0], trail }); if (feud.missing) { mate.leave(); feud.again(); } } arena.take(); }
function announce() {
  if (era) { ui.caption('Twenty-four years later'); if (descent.grown()) later = 5; ui.goal('Dheradhun is open to you'); ui.hint([[['Shift'], 'Sprint'], [['Space'], 'Jump, climb'], [['C'], 'Crouch'], [['Esc'], 'Controls']]); }
  else { ui.goal('Follow the lullaby'); ui.hint([[['W', 'A', 'S', 'D'], 'Walk'], [['Shift'], 'Run a little'], [['Space'], 'Over a kerb'], [['Esc'], 'Controls']]); }
}

// ------------------------------------------------------------------ the parts you watch: on the street you play in, in one move of the camera
let film = null, reel = null, due = 0; // { part, t, from, rush, i }
function roll(part, more = {}) { film = { part, t: 0, i: 0, rush: false, sky: sky.t % 2, from: { ...hero.pos, yaw: hero.yaw, ...more } }; hero.vel.x = hero.vel.z = 0; act = near = null; reel.veil(); if (part === RAISED) company6(); cam.film = { at: part.at(0, film.from).cam, k: part === LEFT ? 1 : 0 }; ui.goal(null); ui.hint([[['Space'], 'Hurry on']], 7); }
function screen(dt, P) {
  const f = film; if (P.has('jump') || P.has('use') || P.has('light')) f.rush = true; P.clear(); const was = f.t; f.t = Math.min(f.part.len, f.t + dt * (f.rush ? 8 : 1)); const t = f.t, left = f.part === LEFT, q = f.part.at(t, f.from); cam.film.at = q.cam; cam.film.k = Math.min(1, cam.film.k + dt / 1.6); cam.idle = 0; if (f.part === RAISED) for (const [age, P] of Object.entries(PAUSE)) if (was < P.t && t >= P.t) return live(age);
  while (f.i < f.part.say.length && f.part.say[f.i][0] <= t) { const [, how, x, y, sec] = f.part.say[f.i++]; if (how === 'cue') { if (f.part.name) prop(x); else if (x === 'creak') audio.scuff(0.35); else if (x === 'tip') { audio.thud(1, 0.35); audio.scuff(0.6); puffs.burst(1.7, hero.pos.y + 0.1, 58, 5, { size: 0.6, speed: 0.5, life: 1.2 }); } } else if (!f.rush) { if (how === 'cap') ui.caption(x, y); else ui.say(x, y, 3.4); } }
  if (f.part.name) return staged(dt, t, q);
  if (left) { reel.left(dt, t, q); if (t >= f.part.len) { hero.teleport(SPAWN.x, SPAWN.z, -Math.PI / 2); cut(0, 0.12); reel.clear(); reel.rest(0, true); if (cast.baby) cast.baby.view = undefined; announce(); } return; }
  if (f.join && t - f.join.t < 1.5) { const k = smooth(0, 1.3, t - f.join.t), go = (a, b) => ({ ...b, x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, pose: 'watch', give: 0, ...(Math.hypot(b.x - a.x, b.z - a.z) > 0.25 && k < 0.97 && { speed: 1.2, yaw: Math.atan2(b.x - a.x, b.z - a.z) }) }); if (q.child) q.child = go(f.join.hero, q.child); if (f.join.iqbal) q.iqbal = go(f.join.iqbal, q.iqbal); } // from where they stood when you let go of them
  // Raised: the days run over the roofs, the garage grows round him, and he is a man at the end of it.
  if (was < 8 && t >= 8) audio.swell(); if (t > 8) { sky.set(RAISED.sky(t) % 2); sky.dustU.amt.value = 1 + smooth(8, 11, t) * (1 - smooth(31, 34, t)) * 1.6; }
  const h = q.hero; hero.pos.x = h.x; hero.pos.z = h.z; hero.pos.y = groundHeight(h.x, h.z); if (!era && t >= RAISED.nights.grown) { hero.teleport(YARD.end.x, YARD.end.z, YARD.end.yaw, 1.5); turnOver(1); for (const v of garage.list) v.settle(); }
  if (cast.baby && q.baby === null) cast.baby.root.visible = false; reel.raised(dt, t, q, f.from); if (t >= f.part.len) { const e = YARD.end; hero.teleport(e.x, e.z, e.yaw, 1.5); cut(wrapAngle(e.yaw + Math.PI), 0.14); reel.clear(); folk.stage = null; reel.rest(1, true); sky.set(TIME.adult); sky.bakeReflections(); sky.dustU.amt.value = 1; cast.veer.view = undefined; }
}
// ------------------------------------------------------------------ the years in between, and the man who counts things
/** Everybody the years with Iqbal need, fetched while he is still carrying you home. */
function company6() { for (const [n, as] of [['kabir'], ['munni'], ['rane'], ['rane_a', 'thug1'], ['rane_b', 'thug2']]) call(n, as); }
/** The scene lets go: you are nine, or fifteen, exactly where he was standing. */
function live(age) {
  const from = film.from, P = PAUSE[age]; company6(); reel.clear(); folk.stage = null; hero.setStage(age); hero.teleport(P.x, P.z, P.yaw, 1.5); cam.stage(age); wear(`veer_${age}`); veer.reset(); veer.hp = veer.max; veer.wind = 100; veer.armed = 0; veer.weapon = null; fight = 0; lock = aim = null; if (age === 'teen') arena.add(veer); else arena.remove(veer);
  youth.begin(age); youth.from = from; sky.set(RAISED.sky(P.t) % 2); sky.bakeReflections(); cut(wrapAngle(P.yaw + Math.PI), 0.14); ui.jumpLabel('Jump'); ui.hint(age === 'boy' ? [[['W', 'A', 'S', 'D'], 'Run'], [['Space'], 'Jump, climb'], [['E'], 'Do it'], [['T'], 'Let the years go on']] : [[['Left click'], 'Strike'], [['Right click'], 'Guard'], [['Space'], 'Dodge'], [['T'], 'Let the years go on']], 14); keep();
}
/** The years go on from the hour it is now. */
function onward() {
  if (!youth.age || film || drill || !reel) return; const P = PAUSE[youth.age], now = sky.t % 2, age = youth.age, c = age === 'teen' ? youth.coach.pos : elder; let t = P.t + 0.02; for (let k = 0; k < 60 && RAISED.sky(t) % 2 < now && RAISED.sky(t + 0.05) % 2 >= RAISED.sky(t) % 2; k++) t += 0.05;
  const i = RAISED.say.findIndex((l) => l[0] > t); film = { part: RAISED, t, i: i < 0 ? RAISED.say.length : i, rush: false, from: youth.from ?? { ...SPAWN, y: 0 }, join: { t, hero: { ...hero.pos }, iqbal: { x: c.x, z: c.z } } }; youth.end(); reel.pack(); cam.film = { at: RAISED.at(t, film.from).cam, k: 0 }; dusk = null; hero.setStage('baby'); wear('baby'); if (cast.baby) cast.baby.root.visible = false; act = near = lock = aim = null; fight = 0; arena.remove(veer); arena.take(); audio.heat = 0; audio.swell(); ui.goal(null); ui.vitals(null); aimAt = null; ui.hint([[['Space'], 'Hurry on']], 5); gang.begin(); gang.done();
}
let dusk = null, elder = { ...SPOT.iqbal }; // the light going, while you run home; and where he is when you are a child
const youthDeeds = {
  listen() { const q = SPOT.bike, yaw = Math.atan2(YARD.bike[0] - q.x, YARD.bike[1] - q.z), m = new Mending(2, false, 1), back = { ...hero.pos, yaw: hero.yaw }; m.names = BIKE; drill = { st: { kind: 'mend', name: 'The green bicycle' }, parts: BIKE, m, child: true, back, rest: 0, turn: yaw - 2.35 }; hero.crouching = false; hero.vel.x = hero.vel.z = 0; Object.assign(hero.pos, { x: q.x, z: q.z, y: groundHeight(q.x, q.z) }); hero.yaw = yaw; cam.glide(back, hero.pos); if (cast[who]) cast[who].view = undefined; ui.hint([[['A', 'D'], 'Listen along it'], [['E'], 'Here'], [['C'], 'Leave it']], 14); },
  hide() { roll(SCENES.price); },
};
/** One step of being nine, or fifteen. */
function years(dt, view) {
  const teen = youth.age === 'teen', w = { hero: veer, camera: view }; youth.update(dt, w); if (dusk) { dusk.t += dt / 9; const k = smooth(0, 1, dusk.t); sky.set(dusk.from + (0.9 - dusk.from) * k); if (dusk.t >= 1) { dusk = null; sky.bakeReflections(); } }
  if (teen) { arena.spread(dt); const ev = arena.take(); youth.react(ev); for (const e of ev) blow(e); audio.heat = 0; }
  for (const c of youth.cues.splice(0)) { if (c === 'good') audio.coin(1); else if (c === 'got' || c === 'kite') audio.chime(); else if (c === 'hum') audio.lullaby(); else if (c === 'dusk') dusk = { from: Math.min(0.9, sky.t % 2), t: 0 }; else if (c === 'grow') return onward(); } for (const [n, t] of youth.words.splice(0)) ui.say(n, t); for (const [t, s] of youth.lines.splice(0)) ui.caption(t, s);
  goalT -= dt; if (goalT <= 0) { goalT = 0.3; const g = youth.goal(); aimAt = g?.at ?? null; if (g) ui.goal(g.head, [g.sub, g.at && Math.hypot(g.at.x - hero.pos.x, g.at.z - hero.pos.z) > 2.5 && way(g.at, w)].filter(Boolean).join(', ')); else ui.goal(null); }
  const lens = cam.cam.position, seen = (b, p) => { b.root.visible = Math.hypot(p.x - lens.x, p.z - lens.z) > 0.5 && Math.hypot(p.x - hero.pos.x, p.z - hero.pos.z) < 90; };
  for (const q of youth.pals) { const b = cast[q.model]; if (!b) continue; if (!q.here) { b.root.visible = false; continue; } animate(dt, b, q.ctrl, null, col, { look: (q.look ?? 0) * 0.7 }); seen(b, q.pos); }
  const b = cast.iqbal; if (teen) { if (b) { const mode = animate(dt, b, youth.coach.ctrl, youth.coach, col, { ready: youth.lesson && youth.step !== 'strike', look: clamp(wrapAngle(youth.coach.angle(veer) - youth.coach.ctrl.yaw), -1, 1) * 0.6 }); seen(b, youth.coach.pos); gang.arm(b, mode, 'paper'); } }
  else if (youth.men) { const q = SCENES.price.at(0, hero.pos), a = q.actors; delete a.hero; a.iqbal.speed = 0; if (hero.pos && Math.hypot(hero.pos.x - 31.5, hero.pos.z - 45) < 85) { reel.play(dt, clock, q, who); if (cast.rane?.root.visible) gang.arm(cast.rane, 'stand', 'cane'); elder = { ...a.iqbal }; } }
  else if (b) { const q = SPOT.iqbal, d = Math.hypot(q.x - elder.x, q.z - elder.z); if (d > 0.05) { const k = Math.min(d, dt * 1.2); elder.x += ((q.x - elder.x) / d) * k; elder.z += ((q.z - elder.z) / d) * k; } const walk = d > 0.3, a = { x: elder.x, z: elder.z, yaw: walk ? Math.atan2(q.x - elder.x, q.z - elder.z) : q.yaw, speed: walk ? 1.2 : 0 }; reel.stand(b, a, dt, walk ? {} : { mode: 'fight', pose: 'mend', at: (clock / 3.4) % 1, snap: 14, vx: 0, vz: 0, ground: null }); }
  reel.years(dt, youth, clock); if (youth.kite.held && body()) reel.carry(body());
}
/** The ones with a name of their own: the evening he was nine, the well, and afterwards. */
function staged(dt, t, q) {
  const f = film, h = q.actors.hero, to = f.part.sky(t, f.sky); if (to > f.sky) { sky.set(to % 2); if (f.part.day && Math.floor(to * 5) !== f.baked) { f.baked = Math.floor(to * 5); sky.bakeReflections(); } } hero.pos.x = h.x; hero.pos.z = h.z; hero.pos.y = h.y ?? reel.floor(h.x, h.z); hero.yaw = h.yaw; reel.play(dt, t, q, who); const r = cast.rane; if (q.actors.rane?.cane && r?.root.visible) gang.arm(r, q.actors.rane.drawn ? 'fight' : 'stand', 'cane'); if (t < f.part.len) return;
  hero.teleport(h.x, h.z, h.yaw, (h.y ?? 0) + 1.5); cut(wrapAngle(h.yaw + Math.PI), 0.14); if (cast[who]) cast[who].view = undefined; reel.cigar.visible = false; for (const n of ['rane', 'thug1', 'thug2', 'nargis', 'kesari', 'door1', 'door2']) if (cast[n]) cast[n].root.visible = false; reel.coin.visible = reel.deed.visible = false; sky.bakeReflections(); goalT = 0;
  if (f.part === SCENES.price) { youth.priced(); elder = { x: q.actors.iqbal.x, z: q.actors.iqbal.z }; }
  else if (f.part === SCENES.taken) { rane.enter(1, LIFE, { ...WELLSIDE.rane, z: WELLSIDE.rane.z + 1.2 }); feud.begin(); lock = rane.f; ui.hint([[['Left click'], 'Strike'], [['F'], 'Heavy, goes through his guard'], [['Right click'], 'Guard, tap in time to parry'], [['Space'], 'Dodge']], 14); }
  else if (['lane', 'father', 'humbled', 'together'].includes(f.part.name)) { khar.after(f.part.name); if (f.part.name === 'father') roofFight(); if (f.part.name === 'humbled') fallen = { ...q.actors.kesari }; }
  else { const m = q.actors.tara; mate.ctrl.teleport(m.x, m.z, m.yaw, 1.5); if (cast.tara) cast.tara.view = undefined; trail.clear(); mate.i = trail.end; crew.scatter(); veer.hp = veer.max; feud.ended(); } keep();
}
/** The sounds of a scene, and what they leave behind. */
function prop(x) { if (x === 'lullaby') audio.lullaby(); else if (x === 'drop') audio.clack(0.4); else if (x === 'coin') audio.coin(1); else if (x === 'draw') { audio.whoosh(1, true); audio.parry(); cam.kick(0.3); } else if (x === 'toss') { audio.whoosh(0.4); audio.coin(2); } }
/** N: for whoever wants to see the fight without five street fights first. */
function callRane() {
  if (feud.stage !== 'quiet') return ui.caption(feud.stage === 'done' || feud.stage === 'after' ? 'That is behind you' : 'It has already begun', 2); if (garage.ride || hero.mode !== 'ground' || hero.pos.x > 180 || isBelow(hero.pos.x, hero.pos.z, hero.pos.y)) return ui.caption('On foot, in the streets of Dheradhun', 2.5);
  if (who === 'tara') swap(); if (!story.hired) story.hire(story.now, true); for (const p of crew.posts) p.torn = p.cleared = true; crew.clear(); if (works.stage !== 'open') { works.release(); works.reopen(); city.redo(24, 44); } works.gap = Math.max(works.gap, 60); feud.calm = 7; ui.caption('All five ledgers are torn (preview)', 2.5);
}
/** Rane and his four, by the gate. */
function muster(alone = false) { const at = (l) => [l[0], l[1] - 27], W = WELLSIDE, [a, b] = W.hold.map(at), [c, d] = W.flank.map(at), post = { x: 0, z: 27 }; crew.clear(); crew.dismiss(); crew.hold = true; crew.call(post, [...(alone ? [] : [['strongman', ...a, ...a, 0.3], ['collector', ...b, ...b, -0.1]]), ['lathi', ...c, ...c, -0.15], ['rodman', ...d, ...d, -0.3]], 'stand'); }
/** She has had enough of standing there. */
function loose() {
  const W = WELLSIDE.tara; mate.join({ x: W.x, z: W.z, y: groundHeight(W.x, W.z), yaw: 0.3 }, trail); if (cast.tara) cast.tara.view = undefined; const ev = []; for (const m of crew.extra) if (!m.boss && !m.out && m.home.x < 0) { m.f.hp = 1; m.f.reset(); m.f.hurt(mate.f, MOVES.kick); ev.push({ type: 'out', by: mate.f, on: m.f, move: MOVES.kick }); } crew.react(ev); for (const e of ev) blow(e); story.tell(['Tara', 'I was counting. He puts his weight on the left when he is tired.']);
}
// ------------------------------------------------------------------ Kharghar
let fallen = null, doorway0 = 0; const taken = []; // where he is kneeling; and whatever you have driven away in that was not yours
const blackCar = () => garage?.street.find((q) => q.kind === 'saloon' && Math.hypot(q.x0 - YARD_CAR.x, q.z0 - YARD_CAR.z) < 1), cashVan = () => metro.traffic.list.find((q) => q.target);
/** Black suits, where they are wanted. */
function guards(where) {
  gang.suits(); crew.clear(); crew.dismiss(); crew.truce = 0; const at = { bank: [814.5, 31, [['suit', -2.6, -1.4], ['baton', 2.4, -1.4], ['suit', 0, -2.2]]], yard: [946, -14, [['baton', -3, -3], ['suit', 2.5, 2]]], lobby: [880, 9, [['baton', -3.4, -1.6], ['bull', 0, -2.4], ['suit', 3.4, -1.6], ['suit', -5.4, 0.6]]], van: null }[where] ?? (() => { const v = cashVan() ?? { pos: hero.pos, yaw: 0 }, s = Math.sin(v.yaw), c = Math.cos(v.yaw), p = (a, l) => [s * a + c * l, c * a - s * l]; return [v.pos.x, v.pos.z, [['suit', ...p(0.8, 2.4)], ['baton', ...p(-0.6, -2.4)], ['bull', ...p(-3.9, 0)]]]; })();
  crew.call({ x: at[0], z: at[1], y: 0, street: true }, at[2].map(([k, x, z]) => [k, x, z, x, z])); for (const m of crew.extra) m.foe = veer; metro.crowd.scare(at[0], at[1], 15, 6);
}
/** The top of the tower: two rows of them, and him. */
function roofMen(mind) { gang.suits(); crew.clear(); crew.dismiss(); crew.call({ x: 880, z: -10, y: LIFT.top }, [['suit', -4.6, 2.2, -4.6, 2.2, 1.6], ['suit', 4.6, 2.2, 4.6, 2.2, -1.6], ['baton', -5, -1.6, -5, -1.6, 1.6], ['baton', 5, -1.6, 5, -1.6, -1.6], ['bull', -5.4, -5.4, -5.4, -5.4, 1.2], ['bull', 5.4, -5.4, 5.4, -5.4, -1.2], ['suit', -7.4, 0.4, -7.4, 0.4, 1.4]], mind); for (const m of crew.extra) m.f.gone = false; }
function roofFight(part = 1, hp = FATHER.life) {
  if (!crew.extra.some((m) => !m.boss)) roofMen('stand'); const men = crew.extra.filter((m) => !m.boss); men.forEach((m, i) => { const now = part === 1 ? [0, 1, 4].includes(i) : false; if (part > 1 && i !== 2 && i !== 3) { m.away = m.out = true; m.f.gone = true; arena.remove(m.f); } else if (now) { m.mind = 'fight'; m.alarm = 1; m.foe = veer; } else { m.f.gone = true; m.later = true; } }); crew.extra = crew.extra.filter((m) => !m.away); father.enter(part, hp, { x: 880.6, z: -13.6, y: LIFT.top + 1 }); father.mind = 'post'; if (part > 1) father.fight(); fight = 2; ui.hint([[['Left click'], 'Strike'], [['F'], 'Heavy'], [['Right click'], 'Guard, tap in time to parry'], [['Space'], 'Dodge']], 10);
}
/** Get into somebody else's car, while he is still in it. */
function hail(q) { metro.traffic.take(q); col.remove(`traffic ${q.id}`); metro.solid.delete(`traffic ${q.id}`); const v = garage.guest(q.kind, q.k, q.pos.x, q.pos.z, q.yaw); v.open = true; v.pos.y = q.pos.y; taken.push(v); const s = v.exit(hero.pos); if (s) metro.crowd.add(q.who, s.x, s.z, 7); metro.crowd.scare(q.pos.x, q.pos.z, 8, 1); ui.say('The driver', ['Take it! Take it! The brakes are your problem now!', 'My uncle is a policeman! He is a small policeman, but still!', 'It is not even mine! Tell them it was you!'][word++ % 3], 3); audio.whistle(0.8); board(v); }
/** One step of the city chapter. */
function kharghar(dt, world) {
  const black = blackCar(), at = black && (black.v?.pos ?? { x: black.x, z: black.z, y: 0 }), clear = !crew.extra.some((m) => !m.out && !m.boss), boss = khar.stage === 'roof', left = boss ? crew.extra.filter((m) => !m.boss && !m.out && !m.later).length : 0, n = cast.nargis, w = { ...world, ready: feud.stage === 'done', black: at, blackIn: !!garage.ride && garage.ride === black?.v, van: cashVan(), clear, lift: metro.lift, nargis: n?.root.visible && khar.stage !== 'lane' ? n.root.position : null, father: khar.stage === 'mercy' ? fallen : khar.end && cast.kesari?.root.visible ? BESIDE : null, left, boss: boss ? father : null }; khar.now = w; khar.update(dt, w);
  if (inMetro(hero.pos.x, hero.pos.z, 260)) { call('nargis'); if (!['wait', 'road'].includes(khar.stage)) { call('kesari'); gang.suits(); } if (['lift', 'meet', 'roof', 'beaten', 'mercy'].includes(khar.stage)) { call('suit_a', 'door1'); call('suit_a', 'door2'); if (cast.kesari && !gang.don) { gang.don = true; gang.hire(cast.kesari, 'kesari'); } } }
  if (khar.stage === 'lift' && hero.pos.y > 30 && !crew.extra.length) roofMen('stand');
  if (boss) { crew.truce = 0; if (father.mind === 'post' && left === 0 && crew.extra.some((m) => m.boss)) { father.fight(); lock = father.f; ui.say('Kesari', 'Enough. I will do it myself. I always do, in the end.', 4); } for (const [a, t] of father.words.splice(0)) ui.say(a, t, 3.4); for (const c of father.cues.splice(0)) if (c === 'over') { khar.won(); lock = null; crew.scatter(); audio.thud(1, 1); freeze = 0.25; } else if (c[0] === 'part') { cam.kick(0.7); audio.parry(); for (const m of crew.extra) if (m.later) { m.later = false; m.f.gone = false; m.mind = 'fight'; m.alarm = 1; m.foe = veer; } } }
  if (khar.stage === 'beaten' && khar.t > 1.3 && hero.mode === 'ground') { const r = { x: father.pos.x, z: Math.max(-15.5, father.pos.z) }; father.leave(); veer.reset(); gang.begin(); gang.update(0, hero.pos); gang.done(); return roll(SCENES.humbled, { r }); }
  crew.hold = crew.hold || khar.fighting || (hero.pos.x > 186 && crew.extra.some((m) => !m.out)); if (khar.words.length) story.tell(...khar.words.splice(0)); for (const [t, s] of khar.lines.splice(0)) ui.caption(t, s);
  for (const c of khar.cues.splice(0)) {
    if (c === 'arrive') audio.arrive(); else if (c === 'keep') keep(); else if (c === 'bell') audio.chime(); else if (c === 'whistle') { audio.whistle(); setTimeout(() => audio.whistle(), 900); metro.crowd.scare(hero.pos.x, hero.pos.z, 22, 5); const v = cashVan(); if (v) { v.target = false; v.kept = false; v.state = 'left'; } } else if (c === 'redo') { for (const [x, z] of [[884, -12], [816, 12]]) city.redo(x, z); fallen = null; worksSay(); } else if (c === 'van') { const v = metro.traffic.send('van', hero.pos); if (v) { v.target = v.kept = true; } } else if (c[0] === 'pay') { works.earn(c[1], null); } else if (c[0] === 'guards') guards(c[1]);
    else if (c[0] === 'scene') { metro.crowd.room = c[1] === 'lane' ? { x: 814.5, z: 31, r: 7.5 } : null; const part = SCENES[c[1]]; if (c[1] === 'together') crew.dismiss(); else if (crew.extra.length && c[1] !== 'father') { crew.scatter(); } if (c[1] === 'father') { if (!crew.extra.length) roofMen('stand'); crew.truce = 9; } veer.reset(); veer.armed = 0; mate.f.reset(); mate.ctrl.vel.x = mate.ctrl.vel.z = 0; gang.begin(); gang.update(0, hero.pos); gang.done(); return roll(part, { r: fallen ?? { x: 880, z: -12 } }); }
  }
  // The street's own business.
  const L = metro.life; L.near = hero.pos; for (const [a, t] of L.words.splice(0)) ui.say(a, t, 3.4); for (const [t, s] of L.lines.splice(0)) ui.caption(t, s); for (const c of L.cues.splice(0)) { if (c === 'scream') audio.whistle(0.5); else if (c === 'grab') { audio.thud(0.7, 0.4); cam.kick(0.3); } else if (c[0] === 'smash') { audio.smash(Math.hypot(c[1].x - hero.pos.x, c[1].z - hero.pos.z)); puffs.burst(c[1].x, 0.8, c[1].z, 14, { size: 1.4, speed: 2, life: 1.6 }); } else if (c[0] === 'smoke') puffs.burst(c[1].x, 1.0, c[1].z, 1, { color: 0x5a5650, size: 0.9, speed: 0.3, up: 1.2, life: 2.2, alpha: 0.45 }); else if (c[0] === 'pay') works.earn(c[1], null); }
  for (let i = taken.length - 1; i >= 0; i--) { const v = taken[i]; if (v !== garage.ride && Math.hypot(v.pos.x - hero.pos.x, v.pos.z - hero.pos.z) > (taken.length > 5 ? 40 : 130)) { garage.dismiss(v); taken.splice(i, 1); } }
}
const worksSay = () => ui.caption('By the evening there are two names on the tower', 5), BESIDE = { x: 881.4, y: LIFT.top + 0.01, z: -15.2, yaw: 0 }; // where he is to be found, afterwards
/** People of the city who are always somewhere: Nargis outside her picture house, two men in black at the bank, and your father at the top of the tower. */
function cityFolk(dt) {
  if (!metro.here && !inMetro(hero.pos.x, hero.pos.z, 60)) { for (const n of ['nargis', 'door1', 'door2']) if (cast[n]) cast[n].root.visible = false; return; } const s = khar.stage, see = (b, q, c = {}) => { const d = Math.hypot(q.x - hero.pos.x, q.z - hero.pos.z); if (d > 80) { b.root.visible = false; return; } const side = wrapAngle(Math.atan2(hero.pos.x - q.x, hero.pos.z - q.z) - q.yaw); reel.stand(b, { ...q, y: q.y ?? KERB, speed: 0 }, dt, { look: d < 9 && Math.abs(side) < 1.5 ? clamp(side, -1.1, 1.1) : 0, ...c }); const e = cam.cam.position; b.root.visible = Math.hypot(e.x - q.x, e.z - q.z) > 0.55; if (d < 0.6 && d > 0.01 && !garage.ride) { hero.pos.x += ((hero.pos.x - q.x) / d) * (0.6 - d); hero.pos.z += ((hero.pos.z - q.z) / d) * (0.6 - d); } };
  if (cast.nargis && !['wait', 'road', 'bank', 'asked', 'thrown', 'lane'].includes(s)) see(cast.nargis, { x: PLACES.den.x, z: PLACES.den.z, yaw: 0.35 }); else if (cast.nargis) cast.nargis.root.visible = false;
  if (['wait', 'road', 'bank', 'asked', 'over'].includes(s)) { call('suit_a', 'door1'); call('suit_a', 'door2'); for (const [n, x] of [['door1', 812.4], ['door2', 816.6]]) if (cast[n]) see(cast[n], { x, y: 0.82, z: 26.4, yaw: 0 }); } else for (const n of ['door1', 'door2']) if (cast[n]) cast[n].root.visible = false;
  if (s === 'over' && cast.kesari) { if (hero.pos.y > 60) see(cast.kesari, BESIDE); else cast.kesari.root.visible = false; if (cast.kesari.root.visible) reel.smoke(cast.kesari, 'mouth', dt, 0.15); else reel.cigar.visible = false; }
  if (s === 'mercy' && cast.kesari && fallen) { reel.stand(cast.kesari, { ...fallen, speed: 0 }, dt, { kneel: 1, bow: 0.1, look: 0 }); cast.kesari.root.visible = true; }
}
/** G: for whoever wants to see the city without the road, and without anything that comes before it. */
function toCity() {
  if (garage.ride || hero.mode !== 'ground') return ui.caption('On foot, first', 2); if (inMetro(hero.pos.x, hero.pos.z)) return ui.caption('You are in it', 2); if (who === 'tara') swap(); if (!story.hired) story.hire(story.now, true); if (feud.stage !== 'done') { for (const p of crew.posts) p.torn = p.cleared = true; crew.clear(); crew.dismiss(); rane.leave(); Object.assign(feud, { stage: 'done', asked: true, cues: [], words: [] }); if (works.stage !== 'open') { works.release(); works.reopen(); } if (!mate.here) mate.join({ ...hero.pos, yaw: hero.yaw }, trail); }
  const v = garage.list[0], x = 604, z = roadZ(x) - 2; v.block(false); Object.assign(v.pos, { x, z, y: 0.2 }); v.yaw = Math.PI / 2; const from = { ...hero.pos }; hero.teleport(x - 4, z + 3, Math.PI / 2, 1.5); for (let i = 0; i < 4000 && !city.ready(x, z, 60); i++) city.update(x, z, 40, 0); hero.teleport(x - 4, z + 3, Math.PI / 2, 1.5); v.settle(); mate.ctrl.teleport(x - 5.5, z + 4, Math.PI / 2, 1.5); trail.clear(); mate.i = trail.end; cam.snap(hero.pos, -Math.PI / 2); ui.caption('The road to Kharghar (preview)', 3); return from;
}
/** The quarrel with Rane, one step at a time. */
function quarrelWith(dt) {
  if (story.torn >= 4 || feud.stage !== 'quiet') { call('rane'); if (cast.rane && !gang.boss) { gang.boss = true; gang.hire(cast.rane, 'rane'); } }
  feud.update(dt, { hero: veer, who, torn: story.torn, hired: story.hired, with: mate.here, riding: garage.ride, fighting: crew.fighting.length > 0 || fight > 0, busy: !!drill || works.job?.state === 'listen' || works.stage === 'free' || story.queue.length > 0 }); crew.hold = ['waits', 'scene', 'fight', 'fallen'].includes(feud.stage) || khar.fighting;
  if (feud.words.length) story.tell(...feud.words.splice(0)); for (const [n, t] of rane.words.splice(0)) ui.say(n, t, 3.6);
  for (const c of feud.cues.splice(0)) {
    if (c === 'leave') mate.send({ ...garage.list[0].pos }); else if (c === 'call') { audio.horn(); setTimeout(() => audio.horn(), 700); if (!crew.extra.length) { muster(); rane.enter(); } }
    else if (c === 'car') { const v = garage.list[0], at = { x: 7.4, z: 31 }, far = (q) => Math.hypot(q.x - hero.pos.x, q.z - hero.pos.z) > 34; if (far(v.pos) && far(at) && !col.blocked(at.x, at.z, 1.2, groundHeight(at.x, at.z) + 0.5, groundHeight(at.x, at.z) + 1.4)) { v.block(false); Object.assign(v.pos, at); v.yaw = 2.6; v.settle(); } }
    else if (c === 'scene') { crew.extra = crew.extra.filter((m) => !m.boss); arena.remove(rane.f); gang.begin(); gang.update(0, hero.pos); gang.done(); veer.reset(); veer.armed = 0; return roll(SCENES.taken); }
  }
  for (const c of rane.cues.splice(0)) { if (c === 'read') { audio.paper(); ui.caption('He is reading your name. Reach him before he is done', 3); } else if (c === 'shut') audio.clack(0.8); else if (c === 'over') { feud.won(); lock = null; audio.thud(1, 1); freeze = 0.25; crew.scatter(); } else if (c[0] === 'part') { cam.kick(0.7); audio.parry(); if (c[1] === 3) ui.caption('There was a blade in the cane all along', 3.4); } }
  if (feud.stage === 'fight' && !mate.here && rane.part === 3) loose();
  if (feud.stage === 'fallen' && feud.t > 1.3 && hero.mode === 'ground') { const r = { ...rane.pos }, m = { ...mate.pos, yaw: mate.ctrl.yaw }; rane.leave(); veer.reset(); mate.f.reset(); gang.begin(); gang.update(0, hero.pos); gang.done(); roll(SCENES.broken, { r, m }); }
}
/** The camera comes down from the scene to your shoulder, and the street is yours. */
function cut(yaw, pitch) { film = null; cam.film.end = true; cam.y = hero.pos.y; cam.yaw = yaw; cam.pitch = pitch; }
/** Iqbal, afterwards: outside his own shut garage, then at his own bench, and in the evenings in the courtyard of the haveli. */
const IQBAL = { shut: ['They took the garage. They did not take the tools between my ears. Go on.', 'The anklet is not a gift. It was always yours. I only kept it warm.', 'I heard that song too, the night I found you. I pretended I had not.', 'Eat something. You look like your debts.'], free: ['I kept the key in my shoe. Eleven months. Take the boards down, I want to walk normally again.'], open: ['Listen first. Then touch. In that order, with engines and with people.', 'A man who cannot pay is not a thief. He is a man on a Tuesday.', 'The tin box is yours as well. Do not make me carry it to you.', 'And Son. I practised saying it. It is harder to spell than you would think.'], home: ['I sat in the garden all evening and nobody asked me to move.', 'I hear it here as well. The song. I have stopped pretending.', 'You built this out of other people’s broken engines. Remember that when it shines.'] }; let word = 0, uncleAt = YARD.iqbal;
function uncle(dt) {
  const b = cast.iqbal; if (!b) return; if (!era) { if (!youth.age) b.root.visible = false; return; } const home = ESTATE.haveli >= 3 && sky.night > 0.4, bench = works.open && !home, q = (uncleAt = home ? { x: -47.4, z: 14.2, yaw: -2.2, y: HAVELI.F, says: 'home' } : bench ? { ...SHOP.iqbal, y: SHOP.floor, says: 'open' } : { ...YARD.iqbal, y: groundHeight(YARD.iqbal.x, YARD.iqbal.z), says: works.stage === 'free' ? 'free' : 'shut' }), dx = hero.pos.x - q.x, dz = hero.pos.z - q.z, d = Math.hypot(dx, dz); b.root.visible = d < 90; if (d > 90) return;
  b.root.position.set(q.x, q.y, q.z); const greet = d < 2.6 && Math.abs(hero.pos.y - q.y) < 1.5, mend = bench && !greet, yaw = greet && bench ? Math.atan2(dx, dz) : q.yaw; b.yaw = wrapAngle((b.yaw ?? yaw) + wrapAngle(yaw - (b.yaw ?? yaw)) * damp(6, dt)); b.root.rotation.set(0, b.yaw, 0); if (mend) b.rig.update({ dt, mode: 'fight', pose: 'mend', at: (clock / 3.4) % 1, snap: 14, vx: 0, vz: 0, ground: null }); else b.rig.update({ dt, mode: 'stand', speed: 0, look: d < 7 ? clamp(wrapAngle(Math.atan2(dx, dz) - b.yaw), -1.1, 1.1) : 0 });
  if (d < 0.62 && d > 0.01 && Math.abs(hero.pos.y - q.y) < 1.5) { hero.pos.x += (dx / d) * (0.62 - d); hero.pos.z += (dz / d) * (0.62 - d); }
}

// ------------------------------------------------------------------ the gym
let drill = null; // { st, back, rest }: at a machine, or the week that passes after a set
function train(st) {
  if (drill || !veer.free) return; drill = { st, back: { ...hero.pos, yaw: hero.yaw }, rest: 0 }; training.begin(st); { const next = SHAPES[SHAPES.indexOf(training.shape) + 1]; if (next) fetchBody(looks(next)); } hero.crouching = false; hero.vel.x = hero.vel.y = hero.vel.z = 0; veer.reset(); Object.assign(hero.pos, { x: st.x, y: st.y, z: st.z }); hero.yaw = st.yaw; cam.glide(drill.back, hero.pos); drill.turn = st.yaw + (st.kind === 'bench' ? 2.3 : st.kind === 'press' ? 0.55 : 0.6); cast.veer.view = undefined; ui.hint([[['Space'], 'On the beat'], [['E'], 'Stop']], 12); audio.scuff(0.3);
}
function quit() { if (!drill) return; const b = drill.back; training.stop(); drill = null; gym.rack(); ui.drill(null); hero.teleport(b.x, b.z, b.yaw); hero.pos.y = b.y; for (const n of ['veer', who]) if (cast[n]) cast[n].view = undefined; ui.hint([]); }
/** One step at the machine. The week afterwards goes over the city in one breath, and the body that comes out of it is his. */
function sweat(dt, P, inp) {
  if (drill.m) return tinker(dt, P, inp); if (drill.len) return passing(dt);
  const s = drill, st = s.st, T = training; hero.vel.x = hero.vel.z = 0; const dy = wrapAngle(s.turn - cam.yaw); if (Math.abs(dy) > 0.02 && !s.free) cam.yaw = wrapAngle(cam.yaw + dy * damp(3, dt)); s.free ||= cam.idle === 0 && T.set?.rep > 0;
  if (s.rest) {
    const k = Math.min(1, (s.rest += dt / 2.6) - 1e-4), e = k * k * (3 - 2 * k); sky.set(s.from + 2 * e); if (k > 0.5 && !s.done) { s.done = true; reshape(); worth(); veer.hp = veer.max; } if (k >= 0.999) { sky.set(s.from % 2); const r = s.result; quit(); if (r.shape) { audio.chime(); ui.caption(r.shape.name === 'Built' ? 'Months of mornings. People have started to turn their heads.' : 'Your shirt is tighter than it was. So is your jaw.', 5); } } return;
  }
  if (P.has('use') || P.has('duck')) { P.delete('use'); P.delete('duck'); return quit(); }
  if (P.has('jump') || P.has('light')) { const w = T.push(); if (w === 'Perfect') audio.clack(0.8); else if (w) audio.scuff(0.25); } P.delete('jump'); P.delete('light');
  const r = T.update(dt); if (r) audio.clack(0.35); if (r && r !== 'rep') { s.result = r; s.rest = 1e-3; s.from = sky.t % 2; s.turn = hero.yaw + 0.35; s.free = false; if (st.kind === 'bench' || st.kind === 'press') s.turn = hero.yaw + 1.1; ui.caption(r.again ? 'A week of the same machine. Variety would do more.' : 'A week of mornings', 2.4); }
}
/** At an engine: hear where it knocks, then pull three bolts up tight. */
function tinker(dt, P, inp) {
  const d = drill, m = d.m, was = Math.floor(m.t * 2.2); hero.vel.x = hero.vel.z = 0; const dy = wrapAngle(d.turn - cam.yaw); if (Math.abs(dy) > 0.02 && !d.free) cam.yaw = wrapAngle(cam.yaw + dy * damp(3, dt)); d.free ||= cam.idle === 0 && m.t > 1; if (P.has('duck')) { P.delete('duck'); return quit(); }
  if (m.phase === 'listen') { const x = Math.abs(inp.ax ?? inp.x) > 0.5 ? Math.sign(inp.ax ?? inp.x) : 0; d.again = x === d.dir ? d.again - dt : 0; if (x && d.again <= 0) { if (m.move(x)) audio.scuff(0.06); d.again = x === d.dir ? 0.24 : 0.42; } d.dir = x; if (P.has('use') || P.has('jump') || P.has('light')) { if (m.choose()) { audio.clack(0.7); ui.hint([[['Space'], 'Hold, let go in the green'], [['C'], 'Leave it']], 12); } else audio.scuff(0.3); } }
  const r = m.update(dt, !!inp.jump); if (m.phase === 'listen' && Math.floor(m.t * 2.2) !== was) audio.knock(m.knock); if (m.held && (d.creak = (d.creak ?? 0) - dt) <= 0) { d.creak = 0.09; audio.creak(m.pull); } if (r) { if (m.bolts.at(-1) > 0.7) audio.clack(1); else audio.scuff(0.5); } for (const n of ['use', 'jump', 'light', 'heavy']) P.delete(n);
  if (m.phase === 'done' && (d.end = (d.end ?? 0) + dt) > 0.9) { const q = m.quality, child = d.child, aid = d.help; quit(); if (aid) metro.life.helped(); else if (child) youth.mended(); else works.mended(q); if (caller) caller.step = 0; keep(); }
}
/** Hours or weeks go over the roofs while he sleeps, or while the masons work. Whatever changes, changes in the dark. */
function toil(kind, o) { drill = { st: { kind }, back: { ...hero.pos, yaw: hero.yaw }, rest: 0, t: 0, from: sky.t % 2, done: false, ...o }; hero.crouching = false; hero.vel.x = hero.vel.y = hero.vel.z = 0; veer.reset(); act = near = null; ui.hint([]); if (o.bed) { const from = { ...hero.pos }; Object.assign(hero.pos, { x: o.bed.x, y: o.bed.y, z: o.bed.z }); hero.yaw = o.bed.yaw; cam.glide(from, hero.pos); cam.yaw = o.bed.yaw - 0.65; cam.pitch = 0.42; if (cast[who]) cast[who].view = undefined; } }
function passing(dt) {
  const s = drill; hero.vel.x = hero.vel.z = 0; s.t += dt / s.len; if (s.t > 0.42 && !s.done) { s.done = true; s.mid?.(); } if (s.place && s.t > 0.56 && !city.fresh(...s.place)) s.t = 0.56; // the night lasts until the work is finished
  const k = Math.min(1, s.t), e = k * k * (3 - 2 * k); sky.set(s.from + (s.to - s.from) * e); if (s.noise && k > 0.08 && k < 0.9 && (s.tap = (s.tap ?? 0) - dt) <= 0) { s.tap = 0.13 + Math.random() * 0.24; audio.hammer(0.9); const [x, y, z, r] = s.noise; puffs.burst(x + (Math.random() - 0.5) * r, y + Math.random() * 2, z + (Math.random() - 0.5) * r, 2, { size: 1.5, speed: 0.8, life: 1.4, color: 0xd8c0a0 }); }
  if (s.t >= 1) { sky.set(s.to % 2); sky.bakeReflections(); const a = s.after; quit(); a?.(); keep(); }
}
const deeds = {
  build() { const n = ESTATE.haveli + 1, H = HAVELI; toil('work', { len: 5.2, to: (sky.t % 2) + 2, place: [-60, 20], noise: n === 1 ? [H.x1, 1.5, H.gate.z, 4] : [-50, 1.5, 15, 15], mid() { ESTATE.haveli = n; city.redo(-60, 20); }, after() { story.tell(...house.built()); audio.chime(); if (n === 4) audio.swell(); } }); },
  sleep(bed, to) { const from = sky.t % 2; toil('sleep', { len: 4, bed, to: to > from + 0.02 ? to : to + 2, mid() { veer.hp = veer.max; mate.f.hp = mate.f.max; works.till = Math.min(900, works.till + works.perMinute * 4); }, after() { ui.caption(sky.night > 0.4 ? 'Night. The lamps are lit.' : sky.t < 0.6 ? 'Morning. Somebody is already hammering.' : 'Evening, and the gold comes back into the walls.', 4); } }); },
  dress: () => { if (who === 'veer') dress(); else ui.caption('None of it would fit her. She has looked.', 3); },
  reopen() { toil('work', { len: 4.6, to: (sky.t % 2) + 2, place: [24, 44], noise: [30, 1.2, 44.5, 5], mid() { works.reopen(); city.redo(24, 44); for (const v of garage.list) if (v !== garage.ride && v.pos.x > 29 && v.pos.x < 36.5 && v.pos.z > 38.5 && v.pos.z < 50.5) { const q = v.kind === 'bike' ? [26.4, 38.3, -Math.PI / 2 + 0.4] : [21.6, 37.7, -Math.PI / 2]; v.block(false); Object.assign(v.pos, { x: q[0], z: q[1] }); v.yaw = q[2]; v.settle(); } }, after() { story.tell(['Iqbal', 'Twenty-four years I painted that sign by myself. This time there was a second word to paint.'], ['Hedzi', 'And Son.'], ['Iqbal', 'Do not make a speech. Somebody is coming with a rickshaw, I can hear it dying from here.']); audio.chime(); } }); },
};
/** Where the weight is: 0 easy, 1 hard. */
const strain = () => (training.set ? 0.5 - 0.5 * Math.cos(training.beat * Math.PI * 2) : 0);

// ------------------------------------------------------------------ remembering: any moment, anywhere
const keeps = !query.has('skip') || query.has('keep'), shelf = new Shelf((() => { try { return keeps ? localStorage : null; } catch { return null; } })()), everything = () => ({ crew, story, descent, passage, training, fans, mate, works, house, arena, trail, youth, feud, khar }), spot = (v) => ({ x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw });
let nextSave = 20, waking = null, fresh = true, played = 0, promised = false, origin = null;
/** This very moment, as plain numbers. */
function snapshot() {
  const g = garage, me = drill ? Object.assign(Object.create(hero), { pos: drill.back, yaw: drill.back.yaw }) : hero, at = drill ? drill.back : hero.pos, ride = g?.ride ?? null;
  return { v: VERSION, when: Date.now(), played: Math.round(played), place: film?.part.name === 'taken' || film?.part.name === 'broken' ? 'The gate of the stepwell' : film || due > 0 ? 'Twenty-four years ago' : youth.age ? `${youth.age === 'boy' ? 'Nine years old' : 'Fifteen years old'}. ${placeName(at, 0)}` : placeName(at, era), era, who, t: sky.t % 2, hero: bodyOf(me), cam: { yaw: cam.yaw, pitch: cam.pitch }, fighter: { hp: veer.hp, wind: veer.wind, spent: veer.spent, armed: veer.armed, weapon: veer.weapon }, outfit: options.outfit, flags: { greeted, taught, found, later, walking },
    film: film ? { part: film.part.name ?? (film.part === LEFT ? 'left' : 'raised'), t: film.t, from: film.from, sky: film.sky } : due > 0 ? { part: 'left', t: 0, from: { ...SPAWN, y: 0 } } : null,
    wheels: g && { car: spot(g.list[0]), bike: spot(g.list[1]), street: g.street.map((q, i) => { const p = q.v ? spot(q.v) : q; return Math.hypot(p.x - q.x0, p.z - q.z0) > 0.05 ? [i, p.x, p.z, p.yaw] : null; }).filter(Boolean), guest: caller && spot(caller.v), ride: ride && (ride === caller?.v ? 'guest' : ride.home ? g.street.indexOf(ride.home) : ride.kind), v: ride?.v ?? 0 }, ...capture(everything()) };
}
/** Make the world what it was. Nothing is swapped: the same city, told what year it is and who stands where. */
function wake(q) {
  if (!cast.baby || !garage || !reel || (q.era && (!cast.veer || !cast.tara)) || (q.youth?.age && !(cast[`veer_${q.youth.age}`] && cast.iqbal)) || (q.film && !({ left: ['mother'], raised: ['iqbal', 'veer_boy', 'veer_teen', 'veer'] }[q.film.part] ?? []).every((n) => cast[n]))) { if (q.film?.part === 'left' && (query.has('skip') || resume?.era)) call('mother'); waking = q; return false; } waking = null; quit(); if (garage.ride) { garage.ride.driven = false; garage.ride = null; garage.leaving = false; } audio.engine(null); ui.riding(false); for (const v of [...left.splice(0), ...(caller ? [caller.v] : [])]) garage.dismiss(v); caller = null;
  dusk = null; elder = { ...SPOT.iqbal }; reel.pack(); if (film) { film = null; reel.clear(); folk.stage = null; } cam.film = null; change = lock = aim = act = near = null; due = fight = freeze = hurt = 0; sky.dustU.amt.value = 1; ui.caption('', 0.01); ui.vitals(null); if (OUTFITS.some((o) => o.id === q.outfit)) { options.outfit = q.outfit; form.outfit.value = q.outfit; }
  Object.assign(ESTATE, q.estate); era = q.era; city.setEra(era); city.redo(-60, 20); city.redo(24, 44); audio.era = era; const life = era ? 'adult' : q.youth?.age ?? 'baby'; hero.setStage(life); cam.stage(life); story.stage = 'wait'; grownUps(era); setBody(hero, q.hero); recall(everything(), q); if (youth.age) company6(); if (youth.age === 'teen') arena.add(veer); city.open = passage.ajar > 0; doors.fitted = passage.doorOpen;
  const p = hero.pos, t0 = performance.now(), low = p.y < -5; while (performance.now() - t0 < 7000 && (!city.ready(p.x, p.z, low ? 12 : 48) || (era && low && !city.readyBelow(p.x, p.z, 60)))) city.update(p.x, p.z, 60, p.y);
  const g = garage, W = q.wheels, set = (v, a) => { v.block(false); Object.assign(v.pos, { x: a.x, z: a.z, y: a.y ?? v.pos.y }); v.yaw = a.yaw; v.v = v.vel.x = v.vel.z = v.steer = v.gas = 0; v.driven = false; }; if (W) { set(g.list[0], W.car); set(g.list[1], W.bike); for (const o of g.street) { if (o.v) { o.v.block(false); o.v.model.root.visible = false; g.spare.push([o.kind, o.k, o.v.model]); g.list.splice(g.list.indexOf(o.v), 1); o.v = null; } Object.assign(o, { x: o.x0, z: o.z0, yaw: o.yaw0 }); } for (const [i, x, z, yaw] of W.street) if (g.street[i]) Object.assign(g.street[i], { x, z, yaw }); } g.era(era);
  if (era) { g.around(p, 95); const j = works.job; if (j?.state === 'leaving') works.over(); else if (j) receive(j, j.state === 'deliver' ? W?.guest : null); const v = W && W.ride !== null ? (W.ride === 'guest' ? caller?.v : W.ride === 'car' ? g.list[0] : W.ride === 'bike' ? g.list[1] : g.street[W.ride]?.v) : null; if (v) { board(v); g.t = 9; v.v = W.v; v.vel.x = Math.sin(v.yaw) * W.v; v.vel.z = Math.cos(v.yaw) * W.v; Object.assign(hero.pos, v.pos); } else if (mate.mode === 'ride') mate.mode = 'follow'; }
  sky.set(q.t); sky.bakeReflections(); ({ greeted, taught, found, later, walking } = q.flags); fallen = null; for (const v of taken.splice(0)) garage.dismiss(v); metro.clear(); for (const [x, z] of [[884, -12], [816, 12]]) city.redo(x, z); if (Math.abs(p.x - LIFT.x) < 2 && Math.abs(p.z - LIFT.z) < 2) metro.lift.y = metro.lift.to = p.y > 40 ? LIFT.top + 0.02 : KERB + 0.12; else if (p.y > 40 && p.x > 600) metro.lift.y = metro.lift.to = LIFT.top + 0.02; metro.lift.laid = false; wear(q.who === 'tara' && era ? 'tara' : era ? 'veer' : youth.age ? `veer_${youth.age}` : 'baby'); if (era) { resumeFeud(q); resumeCity(q); } reshape(); Object.assign(veer, q.fighter); for (const b of Object.values(cast)) { b.view = undefined; for (const c of b.cloth) c.fresh = true; } played = q.played; trail.clear(); mate.i = trail.end; dead = alone = still = 0; goalT = 0; fresh = true; stroke = 0;
  if (q.film) { const part = SCENES[q.film.part] ?? (q.film.part === 'left' ? LEFT : RAISED), i = part.say.findIndex((l) => l[0] > q.film.t); film = { part, t: q.film.t, i: i < 0 ? part.say.length : i, rush: false, from: q.film.from, sky: q.film.sky ?? q.t }; if (part === RAISED) company6(); reel.veil(); cam.film = { at: part.at(film.t, film.from).cam, k: 1 }; ui.goal(null); ui.purse(''); } else { reel.rest(era, true); if (!era) { if (!youth.age) ui.goal('Follow the lullaby'); ui.purse(''); } } aimAt = null; ui.boss(null); ui.jumpLabel(era ? 'Jump' : 'Up'); cam.snap(p, q.cam.yaw); cam.pitch = q.cam.pitch; cam.slip.set(0, 0, 0); if (started) cam.shot = 0; last = performance.now(); return true;
}
/** Rane is wherever the story had got to with him. */
function resumeFeud(q) {
  const s = feud.stage, F = q.feud, named = SCENES[q.film?.part]; crew.hold = false; if (!F || s === 'quiet' || s === 'after' || s === 'done') return; call('rane');
  if (s === 'fight' || (s === 'fallen' && !named)) { muster(F.part === 3); rane.enter(F.part, Math.max(4, F.hp), { ...F.pos, yaw: 0 }); feud.begin(); if (F.part > 1) for (const m of crew.extra) if (!m.boss) { m.mind = 'fight'; m.alarm = 1; } if (F.part > 1 && F.part < 3) for (const m of crew.extra) if (!m.boss && m.home.x < 0) m.mind = 'stand'; }
  else if (s === 'scene') { if (named) muster(); else feud.again(); } else if (s === 'fallen') { muster(true); crew.scatter(); }
}
/** The city, wherever its story had got to. */
function resumeCity(q) { const s = khar.stage; if (s === 'mercy') { fallen = { x: 880, z: -12, y: LIFT.top + 0.01, yaw: 0 }; call('kesari'); } if (s === 'roof') { call('kesari'); if (!gang.don) { const wait = () => { if (cast.kesari && !gang.don) { gang.don = true; gang.hire(cast.kesari, 'kesari'); } else if (!gang.don) setTimeout(wait, 200); }; wait(); } roofFight(1, FATHER.life); father.mind = 'post'; } if (['together', 'humbled', 'father', 'lane'].includes(q.film?.part)) for (const n of ['kesari', 'nargis']) call(n); }
/** B: save on the spot, whatever is going on. */
function saveHere() { if (!started || waking) return; if (drill?.len) { promised = true; return ui.caption('It will be saved when the dust settles', 2.5); } const q = snapshot(); shelf.remember(q); nextSave = 20; ui.caption(shelf.kept ? `Saved. ${q.place}` : 'This browser will not keep anything. Take the code from the menu', shelf.kept ? 2 : 5); audio.coin(1); }
/** The same, without a word. It happens by itself every so often, and whenever something matters. */
function keep() { if (!started || waking || !keeps || drill?.len) return; shelf.remember(snapshot()); if (promised) { promised = false; ui.caption(`Saved. ${shelf.auto.place}`, 2); } }

// ------------------------------------------------------------------ one step of the world
function simulate(dt, inp) {
  if (waking) { wake(waking); inp.pressed.clear(); return; } if (started) played += dt;
  clock += dt; if (due > 0) { due -= dt; if (cast.mother && cast.baby && reel) { due = 0; cam.go = true; roll(LEFT); } else if (due <= 0) { due = 0; cam.go = true; announce(); } inp.pressed.clear(); return; }
  if (film) { gang.begin(); screen(dt, inp.pressed); folk.stage = film?.part === RAISED && film.t > 8 ? { x: 32.6, z: 46.4, r: 6 } : film?.part === SCENES.price ? { x: 33, z: 42, r: 9 } : film?.part.name ? { x: 0, z: 25, r: 13 } : null; folk.update(dt, hero.pos, { ...cam.cam.position, ...cam.dir }, null, null); garage?.pose(dt); metro.crowd.room = film?.part.name === 'lane' ? { x: 814.5, z: 31, r: 7.5 } : null; if (metro.here || film?.part.city) { const e = cam.cam.position, f = cam.dir; metro.update(dt, { era, pos: hero.pos, cam: { x: e.x, z: e.z, ...f }, riding: null, folk: [], parked: [], quiet: false }); metro.draw({ x: e.x, z: e.z, fx: 0, fz: 0 }, clock); } if (era && garage) company(dt); gang.done(); return; }
  folk.stage = youth.men ? { x: 33, z: 42, r: 9 } : crew.hold ? { x: 0, z: 25, r: 13 } : null; uncle(dt); visit(dt); if (change) advanceYears(dt);
  const f = cam.dir, b = body(), hold = change && !change.swapped && change.to === 1, wish = hold ? { x: 0, z: 0 } : { x: f.fx * inp.y - f.fz * inp.x, z: f.fz * inp.y + f.fx * inp.x };
  const turnTo = (angle) => clamp(wrapAngle(angle - hero.yaw), -1, 1), look = turnTo(cam.yaw + Math.PI), P = inp.pressed, view = { x: cam.cam.position.x, z: cam.cam.position.z, ...f }, ride = garage?.ride;
  if (ride) { // at the wheel
    const people = [...crew.men.filter((m) => !m.away), ...(mate.here && mate.mode !== 'ride' ? [mate] : []), ...fans.here], v = garage.drive(dt, inp, Math.min(folk.limit(ride, people), metro.here ? folk.limit(ride, metro.crowd.list, true) : Infinity)); folk.push(v.pos, 0.6); Object.assign(hero.pos, v.pos); hero.vel.x = v.vel.x; hero.vel.y = 0; hero.vel.z = v.vel.z; hero.yaw = v.yaw; hero.grounded = true; hero.sprinting = false; P.delete('jump'); P.delete('duck');
    if (v.hit > 1.2) audio.scuff(clamp(v.hit / 9, 0.1, 1)); audio.engine(v.kind, garage.rev, v.gas, garage.slip); if (garage.leaving && Math.abs(v.v) < 1.4) alight();
  } else if (drill) sweat(dt, P, inp); else if (era || youth.age === 'teen') quarrel(dt, wish, inp, P); else { hero.update(dt, wish, { sprint: inp.sprint, walk: walking, jump: inp.jump, jumpPressed: P.has('jump'), duck: inp.duck, duckPressed: P.has('duck') }); }
  if (!ride) { if (hero.mode === 'ground') folk.push(hero.pos, hero.body.radius); for (const n of ['jump', 'duck', 'light', 'heavy', 'lock']) P.delete(n); const ev = hero.event; if (ev?.type === 'splash') { audio.splash(ev.force); wet = 1; } else if (ev) audio.scuff(ev.type === 'grab' ? 0.35 : 0.15); }
  if (reel && !reel.onSmoke) reel.onSmoke = (x, y, z, k) => puffs.burst(x, y, z, 1, { color: 0xcfc8c0, size: 0.07 + k * 0.1, speed: 0.05, up: 0.32, life: 1.9, alpha: 0.3 + k * 0.2 });
  if (era && garage) { garage.around(hero.pos, QUALITY[options.quality].reach * 95); others(dt, view); }
  folk.update(dt, hero.pos, { ...cam.cam.position, ...f }, garage?.ride, crew.fighting.length ? hero.pos : null); garage?.pose(dt);
  const p = hero.pos, sp = hero.speed; still = sp > 0.08 || !hero.grounded || garage?.ride || !veer.free ? 0 : still + dt;
  if (hero.stage === 'adult' && !change) cam.stage(garage?.ride ? garage.ride.kind : drill ? (drill.st.kind === 'work' ? 'adult' : 'gym') : hero.mode === 'swim' ? 'swim' : hero.crouching ? 'crouch' : fight > 0 || !veer.free ? 'fight' : 'adult'); else if (youth.age) cam.stage(youth.age === 'boy' && hero.crouching ? 'boylow' : youth.age);
  gang.begin(); if (b && garage?.ride) b.rig.update({ dt, look: look * 0.35, lean: 0, ...garage.seat(b.root) });
  else if (b && drill?.m) { b.root.position.set(hero.pos.x, hero.pos.y, hero.pos.z); b.root.rotation.set(0, hero.yaw, 0); const pull = drill.m.held ? Math.sin(clock * 5) * 0.04 : 0; b.rig.update({ dt, mode: 'fight', pose: 'mend', at: drill.m.phase === 'tighten' && drill.m.held ? 0.05 + pull : (clock / 5) % 1, snap: 12, vx: 0, vz: 0, ground: null }); }
  else if (b && drill?.len) { b.root.position.set(hero.pos.x, hero.pos.y, hero.pos.z); b.root.rotation.set(0, hero.yaw, 0); if (drill.bed) b.rig.update({ dt, mode: 'fight', pose: 'quiet', at: 0, snap: 7, vx: 0, vz: 0, feet: false, ground: null }); else b.rig.update({ dt, mode: 'stand', speed: 0, look: Math.sin(clock) * 0.3 }); }
  else if (b && drill) { const st = drill.st; b.root.position.set(hero.pos.x, hero.pos.y, hero.pos.z); b.root.rotation.set(0, hero.yaw, 0); if (st.kind === 'run') b.rig.update({ dt, mode: training.set ? 'walk' : 'stand', speed: 4.4, look: 0, onStep: (v) => audio.step(v * 0.6, 'adult') }); else { b.rig.update({ dt, mode: drill.rest ? 'stand' : 'train', kind: st.kind, d: strain(), h: BENCH, look: 0 }); if (!drill.rest) gym.hold(st.kind, b); else gym.rack(); } }
  else if (b) { const mode = animate(dt, b, hero, era || youth.age === 'teen' ? veer : null, col, { still: hold ? 9 : still, ready: fight > 0 && (aim !== null || sp < 0.3), look: look * (still > 0.4 || hero.mode === 'hang' ? 0.8 : 0.3), onStep: (v) => { audio.step(hero.crouching ? v * 0.4 : v, hero.stage === 'baby' ? 'baby' : 'adult'); if (hero.depth > 0.1) audio.splash(0.12); } }); if (era && veer.armed > 0) gang.arm(b, mode, veer.weapon ?? 'lathi'); }
  { const e = cam.cam.position, near = metro.here ? garage?.list ?? [] : []; metro.update(dt, { era: era && started && !change, pos: p, cam: { x: e.x, z: e.z, ...f }, riding: garage?.ride ?? null, folk: metro.here ? [...crew.men.filter((m) => !m.away), ...(mate.here && mate.mode !== 'ride' ? [mate] : [])] : [], parked: near, quiet: (metro.crowd.room = khar.stage === 'thrown' && !crew.extra.some((m) => !m.out) ? { x: 814.5, z: 31, r: 7.5 } : null, !crew.hold) && !khar.fighting && fight <= 0 && !drill && !['asked', 'lane', 'meet', 'beaten', 'mercy'].includes(khar.stage) && hero.pos.y < 12 }); for (const [c, q] of metro.traffic.cues.splice(0)) if (c === 'hoot') audio.hoot(q.kind, Math.hypot(q.pos.x - p.x, q.pos.z - p.z)); audio.hum(metro.here && !paused ? Math.max(0.12, 1 - Math.max(0, p.y - 4) / 90) : 0); if (metro.here) metro.draw({ x: e.x, z: e.z, ...f }, clock); }
  if (youth.age) { years(dt, view); if (film) { gang.done(); return; } } if (era && garage) company(dt); gang.done();
  if (hero.mode === 'swim') { const beat = Math.floor(clock * (sp > 0.5 ? 1.05 : 0.5)); if (beat !== stroke) { stroke = beat; audio.splash(hero.under ? 0.04 : 0.1 + sp * 0.05); } }
  gym.update(era, p); near = era && started && !change && !drill && !garage?.ride && hero.mode === 'ground' && hero.grounded && veer.free ? garage.nearest(p) : null; if (near?.kind === 'car' && !story.hired) near = null; act = youth.age && started && !drill ? youth.offer({ hero: veer }, youthDeeds) : era && started && !change && !drill && !film ? offer() : null; if (era && !greeted && !drill && indoors(p)) { greeted = true; ui.caption(who === 'veer' ? 'The gym Iqbal always said you had no money for' : 'It smells of iron and effort', 4); }
  // Story beats are places, not levels: they only watch where you are.
  if (era === 0 && !youth.age && !film && !change && started) { const d = Math.hypot(p.x - GRILLE.x, p.z - GRILLE.z), away = Math.round(d); ui.sub(d > 3 ? `It is coming from the stepwell, ${away} m ahead` : 'The gate is shut'); if (d < 0.75 && cast.iqbal && cast.veer_boy && cast.veer_teen && cast.veer && garage && who === 'baby') roll(RAISED); else if (d < 0.75) { grow(1); ui.caption('The gate is shut. The song goes on without you.', 2.4); } }
  if (later > 0 && era && !change) { later -= dt; if (later <= 0 && works.stage === 'shut') ui.caption('Iqbal’s garage is seized for a debt he never explained. All he saved for you is the brass anklet you were found with.', 8); }
  if (passage.update(dt) || passage.era !== era) city.open = passage.ajar > 0;
  if (era === 1 && !found && hero.under && Math.hypot(p.x - SHAFT.x, p.z - SHAFT.z) < 2.6) { found = true; audio.chime(); ui.caption('Behind the bars, the water goes on down. So does the song.', 6); }
}

/** On foot and grown: the same body walks, climbs, swims and fights. */
function quarrel(dt, wish, inp, P) {
  const foot = hero.mode === 'ground' && hero.grounded, run = inp.sprint && hero.speed > 3.8, tight = youth.lesson || crew.fighting.some((m) => m.f.far(veer) < 13); if (tight && fight <= 0 && !youth.age) { audio.heat = 0.7; if (!taught) { taught = true; ui.hint([[['Left click'], 'Strike'], [['F'], 'Heavy'], [['Right click'], 'Guard, tap in time to parry'], [['Space'], 'Dodge'], [['R'], 'Lock on']], 16); } } fight = tight ? 2 : Math.max(0, fight - dt);
  if (lock && (lock.down || lock.gone || lock.far(veer) > 15)) lock = null; if (P.has('lock')) lock = lock ? null : arena.pick(veer, cam.yaw + Math.PI, 13);
  const pushing = wish.x || wish.z, to = pushing ? Math.atan2(wish.x, wish.z) : cam.yaw + Math.PI, best = lock ?? arena.pick(veer, to), dodge = foot && fight > 0 && !inp.sprint, strike = P.has('light') || P.has('heavy'), guard = !!inp.guard && !run;
  aim = foot && !hero.crouching && (guard || (fight > 0 && !run)) && best && (lock || guard || best.far(veer) < 3.4) ? best : null; if ((strike || guard) && hero.crouching && hero.canStand) hero.crouching = false;
  veer.update(dt, wish, { sprint: inp.sprint, walk: walking, jump: inp.jump && !dodge, jumpPressed: P.has('jump') && !dodge, duck: inp.duck, duckPressed: P.has('duck') && fight <= 0 }, { light: P.has('light'), heavy: P.has('heavy'), dodge: dodge && P.has('jump'), guard, target: best && best.far(veer) < 4.2 ? best : null, watch: aim ? veer.angle(aim) : guard ? cam.yaw + Math.PI : undefined, cap: 3.3 });
  // Beaten: Tara pulls you up. With nobody near, they lose interest and you get up by yourself, exactly where you fell.
  if (veer.state === 'out') { dead += dt; const help = mate.here && mate.d < 30 && mate.f.state !== 'out'; alone = help ? 0 : alone + dt; if (alone > 5.5 || dead > 13) { veer.revive(veer.max * (feud.stage === 'fight' ? 0.75 : 0.4)); ui.caption('Nobody came. You get up anyway.', 3.5); } } else dead = alone = 0;
}
/** Everybody else who counts: Tara, Rane's men, what was said and what was hit. */
function others(dt, view) {
  const ride = garage?.ride ?? null; trail.record(hero, dt); if (mate.here) mate.update(dt, { hero: veer, trail, crew, riding: ride, cam: view }); crew.update(dt, { hero: veer, mate: mate.here && mate.mode !== 'ride' ? mate.f : null, riding: ride, trail, cam: view }); arena.spread(dt); if (!ride && hero.mode === 'ground' && veer.free) folk.push(hero.pos, 0.3, [...crew.men.filter((m) => !m.away && !m.f.down), ...fans.here]);
  const shape = who === 'veer' ? SHAPES.indexOf(training.shape) : 0; if (!change) fans.update(dt, (fans.now = { hero: veer, tara: mate.here && mate.mode !== 'ride' ? mate : null, shape, riding: ride, fighting: crew.fighting.length > 0 || fight > 0, busy: !!drill, cam: view }));
  const world = { hero: veer, car: garage.list[0], riding: ride, folk, trail, camera: view, still, high: hero.grounded && hero.pos.y - groundHeight(hero.pos.x, hero.pos.z, hero.pos.y) > 2.8 && !shaft(hero.pos), below: descent.stage === 'below', mate: mate.here ? mate : null, talker: folk.list.some((q) => q.root.visible && Math.hypot(q.pos.x - hero.pos.x, q.pos.z - hero.pos.z) < 4.5 && Math.abs(q.pos.y - hero.pos.y) < 1.5) }; if (started && !change) { story.update(dt, world); descent.update(dt, world); quarrelWith(dt); if (film) return; kharghar(dt, world); if (film) return; goalT -= dt; if (goalT <= 0) { goalT = 0.4; const kg = world.below ? null : metro.life.goal() ?? khar.goal({ ...khar.now }), away = hero.pos.x > 186, g = world.below ? null : feud.goal({ iqbal: uncleAt }) ?? (away ? kg : null), er = away ? null : errand(world), e = g ?? (descent.goal(world) ? null : er?.at || !kg ? er : kg); aimAt = e?.at ?? null; ui.goal(...((g ? null : descent.goal(world)) ?? (e ? [e.head, [e.sub, e.at && Math.hypot(e.at.x - hero.pos.x, e.at.z - hero.pos.z) > 2.5 && way(e.at, world)].filter(Boolean).join(', ')] : story.goal(world)))); ui.purse(works.money || works.open ? rupees(works.money) : ''); } }
  if (story.stage === 'dash') audio.engine('car', 0.35 + Math.abs(world.car.v) * 0.05, 1, 0.1); story.now = world; if (started && !change) { works.update(dt, { near: Math.hypot(hero.pos.x - 27, hero.pos.z - 44.5), get clear() { return doorway(); }, talker: world.talker && !world.below, busy: crew.fighting.length > 0 || crew.hold || feud.stage === 'gone' }); house.update(dt, { hero: veer, with: fans.with?.name }); }
  for (const c of [...works.cues.splice(0), ...house.cues.splice(0)]) deal(c); for (const q of [works, house]) { for (const [t, s] of q.lines.splice(0)) ui.caption(t, s); if (q.words.length) story.tell(...q.words.splice(0)); }
  for (const c of [...story.cues.splice(0), ...descent.cues.splice(0)]) cue(c); for (const [t, s] of descent.lines.splice(0)) ui.caption(t, s); for (const [n, t] of descent.words.splice(0)) ui.say(n, t); if (story.page) { ui.caption(story.page, 6); story.page = null; } for (const [n, t] of story.words.splice(0)) ui.say(n, t); for (const [n, t] of fans.words.splice(0)) ui.say(n, t); for (const [t, s] of fans.lines.splice(0)) { ui.caption(t, s); audio.chime(); } for (const t of mate.words.splice(0)) ui.say(mate.f.name, t); for (const t of crew.words.splice(0)) ui.say(hero.pos.x > 186 ? 'Guard' : 'Rane’s man', t, 2.6);
  const ev = arena.take(); if (ev.length) { crew.react(ev); for (const e of ev) blow(e); } audio.heat = crew.fighting.length ? Math.min(1, 0.6 + crew.fighting.length * 0.12) : crew.men.some((m) => !m.out && m.alarm > 0.3) ? 0.22 : 0; hurt = veer.hp < veer.max - 1 || veer.wind < 99 || (mate.here && mate.f.hp < mate.f.max - 1) ? 2.5 : Math.max(0, hurt - dt);
}
let goalT = 0, later = 0, greeted = false; const shaft = (p) => isBelow(p.x, p.z, p.y) && p.y > -50 && Math.max(Math.abs(p.x), Math.abs(p.z + 44)) < 10;
function cue(c) {
  const car = garage.list[0].pos; if (c === 'horn') audio.horn(); else if (c === 'stop') { audio.skid(); audio.engine(null); cam.kick(0.5); const q = garage.list[0]; for (const [a, l] of [[1.4, 0.8], [1.4, -0.8], [-1.4, 0.8], [-1.4, -0.8]]) { const w = q.at(a, l); puffs.burst(w.x, car.y + 0.25, w.z, 4, { size: 1.1, speed: 1.4, life: 1.3 }); } } else if (c === 'mend') audio.spanner(); else if (c === 'chime') audio.chime(); else if (c === 'fit') { audio.chime(); doors.fitted = true; } else if (c === 'door') { audio.grind(3.4); cam.kick(0.6); for (let i = -2; i <= 2; i++) puffs.burst(i * 0.7, -11.7, -20.4, 4, { size: 1.1, speed: 0.7, life: 1.8, color: 0xb8a080 }); } else if (c === 'wheel') audio.ratchet(); else if (c === 'gate') audio.grind(4); else if (c === 'arrive') audio.arrive(); else if (c === 'starts') { audio.engine('car', 0.5, 1, 0); setTimeout(() => { if (!garage.ride) audio.engine(null); }, 1700); } else if (c === 'lullaby') { audio.lullaby(); ui.say(who === 'tara' ? 'You' : 'Tara', 'hums, looking at nothing. It is the song from the stepwell.', 7); }
  else if (c[0] === 'torn') { const [x, z] = c[1].book; puffs.paper(x, hero.pos.y + 0.8, z); audio.paper(); audio.chime(); works.earn(250, null); works.lines.push([`Under the ledger: ${rupees(250)}, this week’s takings from this street`, 5]); if (c[1] === crew.posts[0]) works.release(); keep(); }
}
/** What the garage and the house want heard and seen. */
function deal(c) {
  if (c[0] === 'money') { audio.coin(c[1] > 0 ? 4 : 2); ui.purse(rupees(works.money), c[1]); } else if (c === 'paper' || c === 'write') audio.paper(); else if (c === 'burn') { audio.burn(); puffs.burst(SHOP.fire.x, SHOP.floor + 0.6, SHOP.fire.z, 9, { color: 0xffa050, size: 0.35, speed: 0.3, up: 1.6, life: 0.9, alpha: 0.9 }); } else if (c === 'starts') cue('starts'); else if (c === 'come') audio.horn(); else if (c === 'lullaby') audio.lullaby(); else if (c === 'chime') audio.chime();
}
/** The one errand that matters most now, when it is his own and not the story's. */
let aimAt = null; function errand(w) {
  if (w.below || isBelow(hero.pos.x, hero.pos.z, hero.pos.y) || crew.fighting.length) return null; const j = works.job, near = Math.hypot(hero.pos.x - 24, hero.pos.z - 44.5), price = house.price(works); if (works.stage === 'free') return { head: 'Iqbal’s garage owes nothing', sub: 'Take the boards down', at: SHOP.boards }; if (!works.open) return null;
  if (works.note) return { head: `${works.note.who} cannot pay`, sub: 'Write it in the book, or put it on the fire', at: SHOP.desk }; if (j?.state === 'deliver' && caller) return garage.ride === caller.v ? { head: `Take it round to ${j.who}`, at: j.home } : { head: `${j.who} is waiting for it`, sub: 'Get in and drive it round', at: caller.v.pos };
  if (j?.state === 'listen' && near < 90) return { head: `${j.who} is at the garage`, sub: 'Listen to the engine', at: SHOP.listen }; const next = ESTATE.haveli ? HAVELI.plan : HAVELI.board; if (house.plan && works.money >= price) return { head: ESTATE.haveli ? house.plan.text : 'The haveli is for sale', sub: rupees(price), at: next };
  if (ESTATE.haveli >= 4 && !house.said.has('threat')) return { head: 'Something is nailed to your gate', at: HAVELI.note }; if (near < 14 || story.torn === 5) return house.plan ? { head: story.torn === 5 ? 'Iqbal & Son' : 'The garage is open', sub: `${rupees(works.money)} of the ${rupees(price)} ${ESTATE.haveli ? 'the masons want' : 'for the haveli'}` } : near < 14 ? { head: 'Iqbal & Son', sub: 'Somebody will come. Somebody always does' } : null; return null;
}

// ------------------------------------------------------------------ whoever brings something to be mended
let caller = null; const left = []; // { v, model, s, speed, jam, puff, step, at, to }
const LAST = WAY_IN.at(-1), BACK = WAY_IN.find((q) => q.z <= 52).s, stopAt = (v) => LAST.s - (SHOP.nose.x + v.spec.discs[0][0] + v.spec.discs[0][1] - LAST.x);
function along(s) { let i = 0; while (i < WAY_IN.length - 2 && WAY_IN[i + 1].s < s) i++; const a = WAY_IN[i], b = WAY_IN[i + 1], k = clamp((s - a.s) / (b.s - a.s), 0, 1); return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, wrapAngle(a.yaw + wrapAngle(b.yaw - a.yaw) * k)]; }
/** How fast he may come on without touching anybody who stands on his line, bend and all. Whoever is at the bench is not on it. */
function ahead(s, nose, people) { let max = Infinity; for (const o of people) { if (o.pos.x < SHOP.nose.x - 0.2 || Math.hypot(o.pos.x - 33, o.pos.z - 60) > 60) continue; for (const q of WAY_IN) { const d = q.s - s; if (d < 0.4 || d > 12 || Math.hypot(q.x - o.pos.x, q.z - o.pos.z) > 1.35) continue; max = Math.min(max, Math.sqrt(Math.max(0, 9 * (d - nose - 0.5)))); break; } } return max; }
/** Could somebody drive in just now? */
function doorway() { for (const q of WAY_IN) if (q.z < 58 && q.x > 24) { const y = col.floor(q.x, q.z, 0.2, 1); if (col.blocked(q.x, q.z, 0.85, y + 0.45, y + 1.3)) return false; } return true; }
/** Bring back whoever the works say is here: at the start of a job, and after a saved game. */
function receive(j, at) { const v = garage.guest(j.kind, j.k, WAY_IN[0].x, WAY_IN[0].z, Math.PI); caller = { v, model: j.model, s: j.state === 'coming' ? j.s : stopAt(v), speed: 5, jam: 0, puff: 0, step: 0, at: null }; const [x, z, yaw] = at ? [at.x, at.z, at.yaw] : along(caller.s); Object.assign(v.pos, { x, z, y: at?.y ?? col.floor(x, z, 0.3, 1) }); v.yaw = yaw; v.moving = j.state === 'coming'; v.open = j.state === 'deliver'; if (!v.moving) v.settle(); if (j.home) { const h = j.home; caller.home = [[1.9, 1.9], [-1.9, 1.9], [1.9, -1.9], [-1.9, -1.9], [0, 0]].map(([a, b]) => ({ x: h.x + a, z: h.z + b })).find((q) => !col.blocked(q.x, q.z, 0.4, groundHeight(q.x, q.z) + 0.5, groundHeight(q.x, q.z) + 1.6)); } call(j.model); }
function visit(dt) {
  if (!era || !garage) return; for (const v of [...left]) if (Math.hypot(v.pos.x - hero.pos.x, v.pos.z - hero.pos.z) > 58 && garage.dismiss(v)) left.splice(left.indexOf(v), 1);
  const j = works.job; if (!j) return; if (!caller) receive(j); const c = caller, v = c.v, b = cast[c.model], p = hero.pos, far = Math.hypot(v.pos.x - p.x, v.pos.z - p.z), door = v.at(0.7, -1.25), crowd = [...(garage.ride ? [] : [veer]), ...(mate.here && mate.mode !== 'ride' ? [mate] : []), ...fans.here]; let seated = false; c.step += dt; v.open = j.state === 'deliver';
  if (v.moving) {
    seated = true; const going = j.state === 'coming', end = going ? stopAt(v) : 0, back = !going && !c.out, q = v.at(back ? -2.7 : v.spec.discs[0][0] + v.spec.discs[0][1] + 0.55); for (const o of crowd) if (o !== veer) folk.aside(o, { pos: v.pos, yaw: v.yaw, spec: v.spec, v: back ? -2 : 2 }, dt); let want = going ? Math.min(6.2, Math.sqrt(5 * Math.max(0, end - c.s)) + 0.2) : back ? 2.3 : 7; if (!back) want = Math.min(want, going ? ahead(c.s, v.spec.discs[0][0] + v.spec.discs[0][1], [...crowd, ...folk.list]) : folk.limit(v, crowd)); else if (crowd.some((o) => { const s = Math.sin(v.yaw), k = Math.cos(v.yaw), dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, a = -(dx * s + dz * k), l = Math.abs(dx * k - dz * s); return a > 0 && a < 3.6 && l < 1.2; })) want = 0;
    if ((c.out || (v.pos.z > 49 && !back)) && col.blocked(q.x, q.z, 0.5, v.pos.y + 0.5, v.pos.y + 1.2)) want = 0; c.speed += clamp(want - c.speed, -9 * dt, 3.2 * dt); if (c.speed < 0.15 && want < 0.15) { c.jam += dt; if (c.jam > 5) { c.jam = -6; if (far < 45) audio.horn(); } }
    if (going) { c.s = Math.min(end, c.s + c.speed * dt); j.s = c.s; const [x, z, yaw] = along(c.s); v.glide(x, z, yaw, c.speed, dt); if (end - c.s < 0.03) { v.moving = false; v.v = 0; v.steer = 0; v.settle(); works.arrived(); c.step = 0; c.at = { ...v.at(0.7, -1.25), yaw: v.yaw }; } }
    else if (back) { c.s = Math.max(BACK, c.s - c.speed * dt); const [x, z, yaw] = along(c.s); v.glide(x, z, yaw, -c.speed, dt); if (c.s <= BACK + 0.02) { c.out = true; c.speed = 0; } }
    else { v.glide(33, v.pos.z - c.speed * dt, Math.PI, c.speed, dt); if (v.pos.z < -100 || far > 62) { garage.dismiss(v); caller = null; works.over(); if (b) b.root.visible = false; return; } }
  }
  if (j.state === 'coming' || j.state === 'listen') { c.puff -= dt; if (c.puff <= 0 && far < 50) { c.puff = 0.26; const q = v.at(j.kind === 'rickshaw' ? -1.2 : 1.7); puffs.burst(q.x, v.pos.y + 1.0, q.z, 1, { color: 0x6a645c, size: 0.8, speed: 0.25, up: 0.9, life: 1.5, alpha: 0.4 }); } }
  if (garage.ride === v && v.hit > 2.4 && (c.sore ?? 0) <= 0) { j.bumps++; c.sore = 0.8; } c.sore = (c.sore ?? 0) - dt;
  // The person: at the wheel, waiting by the door, on the way home, or at home already.
  const off = () => { c.at = null; v.block(false); v.moving = true; c.speed = 0; c.jam = 0; }; if (!b) { if (j.state === 'leaving' && !v.moving && c.step > 2) off(); return; } /* nobody has to have arrived for the work to go on */ const W = SHOP.waits; if (!c.at && !seated) c.at = { x: W.x, z: W.z, yaw: -Math.PI / 2 }; const walk = (to, then) => { const a = c.at, dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), k = Math.min(d, 1.5 * dt); if (d < 0.08) { then?.(); return 0; } a.x += (dx / d) * k; a.z += (dz / d) * k; a.yaw = wrapAngle(a.yaw + wrapAngle(Math.atan2(dx, dz) - a.yaw) * damp(8, dt)); return 1.5; }; let speed = 0;
  if (seated) { b.root.visible = Math.hypot(v.pos.x - cam.cam.position.x, v.pos.z - cam.cam.position.z) < 95; b.view = undefined; v.model.root.updateMatrixWorld(); b.rig.update({ dt, look: 0, lean: 0, ...garage.seat(b.root, v, null, 1) }); return; }
  if (j.state === 'deliver') { if (!c.gone) { speed = walk(c.step < 3.4 ? W : v.pos.z > 40 && Math.abs(c.at.x - 33.4) > 0.4 && c.at.z < 46 ? { x: 33.4, z: 45.4 } : { x: 33.4, z: 90 }); if (Math.hypot(c.at.x - p.x, c.at.z - p.z) > 34 || c.at.z > 88) c.gone = true; } if (c.gone && c.home) { c.at.x = c.home.x; c.at.z = c.home.z; } }
  else if (j.state === 'leaving') { if (c.step > 3.2) speed = walk(door, off); } else speed = walk(W);
  if (!c.at) return; const a = c.at, d = Math.hypot(a.x - p.x, a.z - p.z), y = col.floor(a.x, a.z, 0.2, (c.gone ? groundHeight(a.x, a.z) : SHOP.floor) + 0.5), side = wrapAngle(Math.atan2(p.x - a.x, p.z - a.z) - a.yaw); if (!speed && d < 9 && Math.abs(side) > 0.7) a.yaw = wrapAngle(a.yaw + clamp(side, -2.5 * dt, 2.5 * dt)); b.root.visible = d < 85 && Math.hypot(cam.cam.position.x - a.x, cam.cam.position.z - a.z) > 0.6; b.root.position.set(a.x, y, a.z); b.root.rotation.set(0, a.yaw, 0); b.rig.update({ dt, mode: speed ? 'walk' : 'stand', speed: Math.max(0.3, speed), look: d < 7 && !speed ? clamp(side, -1.1, 1.1) : 0 });
  if (d < 0.6 && d > 0.01 && !garage.ride && Math.abs(p.y - y) < 1.5) { p.x -= ((a.x - p.x) / d) * (0.6 - d); p.z -= ((a.z - p.z) / d) * (0.6 - d); }
}
/** Everything there is to do in the workshop. */
function shopOffer() {
  const p = hero.pos, near = (q, r, y = SHOP.floor) => Math.hypot(q.x - p.x, q.z - p.z) < r && Math.abs(p.y - y) < 1, j = works.job; if (works.stage === 'free' && near(SHOP.boards, 1.9, 0.1)) return { text: 'Take the boards down', short: 'Open', go: deeds.reopen }; if (!works.open || (!inShop(p) && !near(SHOP.sign, 3))) return null;
  if (j?.state === 'listen' && caller && !caller.v.moving && near(SHOP.listen, 1.7)) return { text: `Listen to ${j.who}’s engine`, short: 'Listen', go: tend }; if (works.note && near({ x: SHOP.desk.x + 0.5, z: SHOP.desk.z }, 1.35)) return { text: `Write it in the book: ${works.note.who}, ${rupees(works.note.sum)}`, short: 'Write', go: () => { works.write(); keep(); } }; if (works.note && near(SHOP.fire, 1.35)) return { text: `Burn ${works.note.who}’s note`, short: 'Burn', go: () => { works.burn(); keep(); } };
  if (works.till >= 10 && near({ x: SHOP.desk.x + 0.5, z: SHOP.desk.z }, 1.35)) return { text: `Empty the tin box, ${rupees(Math.floor(works.till))}`, short: 'Take', go: () => { works.collect(); keep(); } };
  for (const [id, u] of Object.entries(UPGRADES)) if (!ESTATE[id] && near(u.at, id === 'bay' ? 1.9 : 1.2)) { const poor = works.money < u.price; return { text: poor ? `${u.text}: ${rupees(u.price)}, and you have ${rupees(works.money)}` : `${u.text}, ${rupees(u.price)}`, short: poor ? 'Price' : 'Buy', go: () => { if (works.buy(id)) toil('work', { len: 3.6, to: (sky.t % 2) + 2, place: [24, 44], noise: [u.at.x, 0.8, u.at.z, 2], mid: () => city.redo(24, 44) }); } }; } return null;
}
function tend() { const q = SHOP.listen, back = { ...hero.pos, yaw: hero.yaw }; drill = { st: { kind: 'mend', name: `${works.job.who}’s engine` }, m: new Mending(works.job.fault, ESTATE.tools), back, rest: 0, turn: q.yaw - 2.35 }; hero.crouching = false; hero.vel.x = hero.vel.z = 0; veer.reset(); Object.assign(hero.pos, { x: q.x, z: q.z, y: SHOP.floor }); hero.yaw = q.yaw; cam.glide(back, hero.pos); if (cast[who]) cast[who].view = undefined; ui.hint([[['A', 'D'], 'Listen along it'], [['E'], 'Here'], [['C'], 'Leave it']], 14); }
/** One thing that happened in a fight, as sound, dust and a jolt. */
function blow(e) {
  const { type, by, on, move } = e, at = (on ?? by).pos, near = clamp(1.25 - Math.hypot(at.x - hero.pos.x, at.z - hero.pos.z) / 24, 0, 1), mine = by === veer || on === veer, wood = !!move?.wood, force = (move?.dmg ?? 8) / 28; if (near <= 0) return;
  if (type === 'swing') return audio.whoosh(near * (mine ? 1 : 0.6), wood); if (type === 'dodge') { puffs.burst(at.x, at.y + 0.1, at.z, 3, { size: 0.45 }); return audio.scuff(0.3 * near); } if (type === 'grab' || type === 'quiet') return audio.scuff(0.35 * near); if (type === 'miss' || type === 'rise' || type === 'dodged') return;
  const mx = (by.pos.x + at.x) / 2, mz = (by.pos.z + at.z) / 2; if (type === 'parry') { audio.parry(); puffs.burst(mx, at.y + 1.35, mz, 5, { color: 0xffd98a, size: 0.3, speed: 1.6, life: 0.3, alpha: 0.95 }); if (mine) { freeze = 0.1; cam.kick(0.5); } return; } if (type === 'block') { if (wood) audio.clack(near); audio.block(near); if (mine) cam.kick(0.25); return; }
  audio.thud(near, force, wood); puffs.burst(mx, at.y + 1.25, mz, 3, { color: 0xe9cfa0, size: 0.32, speed: 0.9, life: 0.35, alpha: 0.6 }); if (type === 'knock' || type === 'out') puffs.burst(at.x, at.y + 0.15, at.z, 7, { size: 0.9, speed: 1.5, life: 1 }); if (mine) { freeze = type === 'shrug' ? 0.03 : 0.045 + force * 0.05; cam.kick(on === veer ? 0.5 + force * 0.6 : 0.2 + force * 0.5); }
}
/** The bodies of your friend and of Rane's men. */
function company(dt) {
  if (!film) cityFolk(dt); if (feud.stage === 'waits' || (feud.stage === 'fight' && !mate.here)) { if (cast.tara && who === 'veer' && !film) { const W = WELLSIDE.tara; reel.stand(cast.tara, { x: W.x + Math.sin(clock * 2.1) * 0.04, z: W.z, yaw: 0.35 }, dt, { look: Math.sin(clock * 0.7) * 0.3, arms: { L: new THREE.Vector3(0.12, 1.0, -0.2), R: new THREE.Vector3(-0.12, 1.0, -0.2) }, hold: 1 }); held = true; } } else held = false; if (cast.rane) reel.open(cast.rane, !film && rane.reading && cast.rane.root.visible);
  if (ESTATE.bay && works.open && ESTATE.garage) { call('town_c', 'anwar'); const b = cast.anwar, far = Math.hypot(hero.pos.x - 24, hero.pos.z - 44.5); if (b) { b.root.visible = far < 85 && era === 1; b.root.position.set(23.75, SHOP.floor, 47.35); b.root.rotation.set(0, -2.5, 0); if (far < 85) b.rig.update({ dt, mode: 'fight', pose: 'mend', at: (clock / 2.9 + 0.4) % 1, snap: 14, vx: 0, vz: 0, ground: null }); } }
  if (story.stage === 'wait' || story.stage === 'dash' || story.stage === 'stall' || story.stage === 'mend') { const t = cast.tara; if (t) { t.root.visible = true; t.rig.update({ dt, look: 0.2, lean: 0, ...garage.seat(t.root, garage.list[0], null, 1) }); } }
  const q = film?.part.name && film.part.name !== 'lane' ? null : friend(); if (film?.part.city && film.part.name !== 'lane' && friend()) friend().root.visible = false; if (q && mate.here) { const c = mate.ctrl, away = Math.hypot(cam.cam.position.x - c.pos.x, cam.cam.position.z - c.pos.z); q.root.visible = mate.mode === 'ride' || away > 0.62; if (mate.mode === 'ride' && garage.ride) { mate.rode += dt; q.view = undefined; q.rig.update({ dt, look: 0, lean: 0, ...garage.beside(q.root, garage.ride, mate.from, mate.rode) }); } else { const mode = animate(dt, q, c, mate.f, col, { ready: mate.mode === 'fight', look: mate.mode === 'follow' && c.speed < 0.3 && mate.d < 6 ? clamp(wrapAngle(mate.f.angle(veer) - c.yaw), -1, 1) * 0.7 : 0, onStep: (v) => { if (mate.d < 9) audio.step(v * 0.3, 'adult'); } }); if (mate.f.armed > 0) gang.arm(q, mode, mate.f.weapon ?? 'lathi'); } } else if (q && !held) q.root.visible = false;
  for (const o of fans.list) { const b = cast[o.model]; if (!b) { if (o.here || training.form > 20) call(o.model); continue; } if (o.fresh) { o.fresh = false; b.view = undefined; } b.root.visible = o.here && Math.hypot(cam.cam.position.x - o.pos.x, cam.cam.position.z - o.pos.z) > 0.6; if (o.here) animate(dt, b, o.ctrl, null, col, { look: o.look * 0.7 }); }
  gang.update(dt, hero.pos, cam.cam.position);
}
let held = false;
/** Fetch somebody the first time they are wanted. */
const called = new Set(); function call(name, as = name) { if (called.has(as) || cast[as]) return; called.add(as); meet(name, as).catch((e) => console.error(`${name} could not be fetched.`, e)); }
/** What E would do here. The nearest human business comes before the nearest machine. */
function offer() {
  if (garage.ride && garage.ride === caller?.v && works.job?.state === 'deliver' && hero.speed < 1.5 && Math.hypot(hero.pos.x - works.job.home.x, hero.pos.z - works.job.home.z) < 8) return { text: `Give ${works.job.who} the keys`, short: 'Keys', go: () => { const v = garage.ride; if (!alight()) return; v.open = false; left.push(v); works.handed(Math.hypot(works.job.home.x - 27, works.job.home.z - 44)); caller = null; keep(); } };
  if (garage.ride) return hero.speed < 1.5 && garage.t > 1.5 ? { text: 'Get out', short: 'Get out', go: null } : null; if (!veer.free || hero.mode !== 'ground' || !hero.grounded) return null; const m = crew.unaware(veer); if (m) return { text: 'Take him down', short: 'Grab', go: () => { hero.crouching = false; veer.takedown(m.f); } };
  if (who === 'veer' && fight <= 0 && indoors(hero.pos)) { let best = null, d = 1; for (const s of STATIONS) { const q = Math.hypot(s.x - hero.pos.x, s.z - hero.pos.z) / s.near; if (q < d) { d = q; best = s; } } if (best) return { text: best.verb, short: 'Train', go: () => train(best) }; }
  const t = story.now && (descent.offer(story.now) ?? story.offer(story.now)); if (t) return t; if (fight <= 0 && khar.now && hero.pos.x > 600) { const q = khar.offer({ ...khar.now }) ?? metro.life.offer({ pos: hero.pos, riding: garage.ride }, { help }); if (q) return q; } if (fight <= 0) { const q = shopOffer() ?? house.offer({ hero: veer, riding: garage.ride, t: sky.t % 2 }, works, deeds); if (q) return q; } const o = fans.now && who === 'veer' && fans.offer(fans.now); if (o) return o; const u = uncleAt; if (cast.iqbal && fight <= 0 && Math.hypot(u.x - hero.pos.x, u.z - hero.pos.z) < 1.9 && Math.abs((u.y ?? 0) - hero.pos.y) < 1.4) return { text: feud.stage === 'after' ? 'Ask Iqbal what you cost' : 'Talk to Iqbal', short: feud.stage === 'after' ? 'Ask' : 'Talk', go: () => { hero.yaw = Math.atan2(u.x - hero.pos.x, u.z - hero.pos.z); if (feud.stage === 'after') { feud.ask(); goalT = 0; return keep(); } const t = IQBAL[u.says ?? 'shut']; ui.say('Iqbal', t[word++ % t.length], 4.5); } }; if (near && ['car', 'drive'].includes(khar.stage) && near === blackCar()?.v) return { text: 'Take Kesari’s black saloon', short: 'Take', go: () => board(near) }; const i = crew.drops.findIndex((d) => d.kind !== (veer.armed && veer.weapon) && Math.hypot(d.x - hero.pos.x, d.z - hero.pos.z) < 1.4 && Math.abs(d.y - hero.pos.y) < 1); if (i >= 0) return { text: `${veer.armed ? 'Swap for' : 'Pick up'} the ${WEAPONS[crew.drops[i].kind].name.toLowerCase()}`, short: 'Take', go: () => { const d = crew.drops.splice(i, 1)[0]; if (veer.armed > 0) crew.drops.push({ kind: veer.weapon, x: hero.pos.x, y: hero.pos.y, z: hero.pos.z, yaw: hero.yaw + 1.2, uses: veer.armed }); veer.take(d.kind, d.uses); audio.scuff(0.3); } };
  if (!near && metro.here && hero.pos.y < 3) { const q = metro.traffic.near(hero.pos); if (q && !q.target) return { text: `Take the ${q.spec.name.toLowerCase()}`, short: 'Take', go: () => hail(q) }; }
  return near ? { text: near.kind === 'car' ? 'Drive the Maharani' : near.kind === 'bike' ? 'Ride the Bijlee' : `Drive the ${near.spec.name.toLowerCase()}`, short: 'Get in', go: () => board(near) } : null;
}
/** Two cars that have met, and one mechanic. */
function help(N) { const back = { ...hero.pos, yaw: hero.yaw }; drill = { st: { kind: 'mend', name: 'Two cars, one bumper' }, m: new Mending(Math.floor(Math.random() * 5), ESTATE.tools, 1), help: true, back, rest: 0, turn: hero.yaw - 2.35 }; hero.crouching = false; hero.vel.x = hero.vel.z = 0; veer.reset(); hero.yaw = Math.atan2(N.x - hero.pos.x, N.z - hero.pos.z); if (cast[who]) cast[who].view = undefined; ui.hint([[['A', 'D'], 'Listen along it'], [['E'], 'Here'], [['C'], 'Leave it']], 14); }
/** Where things are on the screen, for the signs over people's heads. */
const seen = new THREE.Vector3(); function heads() {
  const list = [], put = (f, up, more) => { seen.set(f.pos.x, f.pos.y + up, f.pos.z).project(cam.cam); if (seen.z < 1 && Math.abs(seen.x) < 1 && Math.abs(seen.y) < 1) list.push({ x: (seen.x * 0.5 + 0.5) * innerWidth, y: (0.5 - seen.y * 0.5) * innerHeight, ...more }); };
  for (const m of crew.men) { if (m.out || m.away || m.f.far(veer) > 32) continue; const f = m.f, wind = f.state === 'attack' && !f.landed && (f.target === veer || f.target === null), up = f.big ? 2.2 : 2.0, target = f === lock || f === aim; m.shown = m.mind === 'fight' ? (m.shown ?? 0) + 1 / 60 : 0; const kind = wind ? (f.move.crush ? 'dodge' : 'guard') : m.mind === 'notice' || m.mind === 'search' ? 'see' : m.mind === 'fight' && m.shown < 1.1 ? 'found' : ''; const busy = m.mind === 'fight', d = f.far(veer); if (kind || target || busy) put(f, up, { kind, ...((target || (busy && d < 14)) && !m.boss && { hp: f.hp / f.max, wind: f.wind / 100, spent: f.spent, gear: d < 9 || target ? f.gear?.name : '' }) }); }
  for (const o of fans.here) if (o.heart > 0 || fans.with === o || (o.loves && o.d < 9)) put(o.ctrl, 1.95, { kind: 'heart', gear: o.name });
  if (aimAt && fight <= 0 && !drill) { const d = Math.hypot(aimAt.x - hero.pos.x, aimAt.z - hero.pos.z); if (d > 3) put({ pos: { x: aimAt.x, y: groundHeight(aimAt.x, aimAt.z), z: aimAt.z } }, 2.5, { kind: 'place', gear: `${d < 20 ? Math.round(d) : Math.round(d / 5) * 5} m` }); }
  return list;
}

function board(v) { garage.enter(v, hero); hero.crouching = false; near = act = null; veer.reset(); arena.remove(veer); lock = null; fight = 0; ui.riding(true); ui.jumpLabel('Brake'); ui.prompt(null); ui.caption(v.home ? v.spec.name : `The ${v.spec.name}`, 2); ui.hint([[['W'], 'Go'], [['S'], 'Brake, reverse'], [['A', 'D'], 'Steer'], [['Space'], 'Handbrake'], [['E'], 'Get out']], 10); audio.scuff(0.5); }
function alight() { const q = garage.exit(); if (!q) { garage.leaving = false; ui.caption('No room to get out here', 2); return false; } hero.teleport(q.x, q.z, q.yaw); hero.pos.y = q.y; if (cast[who]) cast[who].view = undefined; arena.add(veer); ui.riding(false); ui.hint([]); audio.engine(null); audio.scuff(0.4); return true; }

function pressed(inp) {
  const P = inp.pressed; if (P.has('pause') || P.has('help')) return pause(!paused); if (paused) return;
  if (P.has('pace')) { walking = !walking; ui.caption(walking ? 'Walking' : 'Running', 1.2); }
  if (P.has('use') && !drill) { if (P.has('light')) P.delete(act && fight <= 0 ? 'light' : 'use'); if (P.has('use')) { if (act?.go) act.go(); else if (garage?.ride) garage.leaving = !garage.leaving; act = null; P.delete('use'); } }
  if (drill || film || due > 0 || waking) { P.delete('age'); P.delete('swap'); P.delete('outfit'); P.delete('summon'); P.delete('city'); } if (P.has('city') && era && !change && !crew.hold) toCity(); if (P.has('summon') && era && !change) callRane(); if (P.has('save')) saveHere(); if (P.has('gift') && era && !drill && !film) { if (works.stage === 'shut') works.release(); works.earn(1000, 'A thousand rupees out of nowhere (preview)'); } if (P.has('age')) { if (youth.age) onward(); else grow(era ? 0 : 1, 2.6); } if (P.has('swap')) swap(); if (P.has('outfit') && era && who === 'veer' && !change) dress(); if (P.has('debug')) { debug = !debug; if (!debug) ui.debug(null); }
}
function begin() { if (started) return; started = true; audio.start(); ui.title(false); if (resume) { cam.go = true; ui.hint([[['B'], 'Save anywhere'], [['Esc'], 'Menu and controls']], 9); } else if (query.has('skip')) { cam.go = true; announce(); } else due = 9; canvas.focus({ preventScroll: true }); }
function pause(on) { if (on && started) { keep(); shelves(); } paused = on; input.enabled = !on; ui.menu(on); audio.pause(on); if (on) input.release(); else { last = performance.now(); canvas.focus({ preventScroll: true }); } }

// ------------------------------------------------------------------ picture and settings
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[options.quality].px) * pixel); renderer.setSize(w, h, false); materials.halo.uniforms.tall.value = h * renderer.getPixelRatio(); cam.cam.aspect = w / h; cam.cam.updateProjectionMatrix(); }
function apply() { const q = QUALITY[options.quality] ?? QUALITY.high; audio.setVolume(options.volume); cam.sens = options.sens; cam.invert = options.invert; city.scale = q.reach; lens.set(q.taps); metro.set(options.quality); if (sky.sun.shadow.mapSize.x !== q.shadow) { sky.sun.shadow.mapSize.set(q.shadow, q.shadow); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } resize(); try { localStorage.setItem('neeche', JSON.stringify(options)); } catch { /* settings simply reset next time */ } }
const form = document.querySelector('#options'); for (const [k, v] of Object.entries(options)) if (form[k]) form[k][typeof v === 'boolean' ? 'checked' : 'value'] = v;
form.addEventListener('input', () => { Object.assign(options, { volume: +form.volume.value, sens: +form.sens.value, invert: form.invert.checked, quality: form.quality.value, outfit: form.outfit.value }); pixel = 1; apply(); reshape(); }); document.querySelector('#resume').addEventListener('click', () => pause(false)); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused) pause(true); }); addEventListener('pagehide', () => { if (!paused) keep(); });

// The shelf in the menu: what the game remembers by itself, three places of your own, and a code to carry away.
const $ = (q) => document.querySelector(q), many = (n, w) => `${n} ${w}`; let sure = null;
function shelves() {
  const ul = $('#saves ul'), row = (name, q, acts) => { const li = document.createElement('li'), d = document.createElement('div'), t = document.createElement('div'), small = document.createElement('small'); d.className = 'at'; t.className = 'do'; d.append(name); if (q) { const m = Math.floor(q.played / 60); small.textContent = `${String(q.place).slice(0, 60)}. ${m >= 60 ? `${many(Math.floor(m / 60), 'h')} ` : ''}${m ? many(m % 60, 'min') : 'under a minute'} played, ${new Date(q.when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`; } else small.textContent = 'Empty'; const box = document.createElement('span'); box.append(d.textContent, small); for (const [text, on, risky] of acts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.disabled = !on; if (on) b.onclick = () => { if (risky && sure !== b) { if (sure?.isConnected) { sure.classList.remove('sure'); sure.textContent = sure.dataset.was; } sure = b; b.dataset.was = text; b.textContent = risky; b.classList.add('sure'); return; } sure = null; on(); }; t.append(b); } li.append(box, t); return li; };
  const go = (q) => () => { wake(q); shelf.remember(q); pause(false); }; ul.replaceChildren(row('Remembered by itself', shelf.auto, [['Go back to it', shelf.auto && go(shelf.auto), 'Leave here?']]), ...shelf.slots.map((q, i) => row(`Place ${i + 1}`, q, [['Save here', started && !waking && !drill?.len ? () => { shelf.keep(i, snapshot()); shelves(); } : null, q ? 'Replace it?' : null], ['Go back to it', q && go(q), 'Leave here?']])));
  $('#again').disabled = !started; $('#again').textContent = 'Start again from the first morning'; $('#again').classList.remove('sure'); $('#codeSaid').textContent = shelf.kept ? '' : 'This browser keeps nothing between visits, so take a code before you close the page.';
}
$('#codeOut').onclick = () => { const c = toCode(snapshot()); $('#code').value = c; $('#code').select(); const say = (t) => { $('#codeSaid').textContent = t; }; say('Copy the whole line and keep it somewhere.'); navigator.clipboard?.writeText(c).then(() => say('Copied. Paste it on the other device, in this same place.')).catch(() => {}); };
$('#codeIn').onclick = () => { const q = fromCode($('#code').value); if (!q) { $('#codeSaid').textContent = 'That is not a whole code. Check that no letters were left behind.'; return; } wake(q); shelf.remember(q); $('#code').value = ''; pause(false); };
$('#again').onclick = () => { const b = $('#again'); if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Yes, back to the first morning. Your three places stay'; return; } call('mother'); shelf.forget(); wake({ ...origin, outfit: options.outfit, film: { part: 'left', t: 0, from: { ...SPAWN, y: 0 } } }); pause(false); };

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
    ui.bench(drill?.m ? { name: drill.st.name, parts: drill.parts ?? PARTS, need: drill.m.need, at: drill.m.at, wrong: drill.m.wrong, fault: drill.m.fault, phase: drill.m.phase, knock: drill.m.knock, t: drill.m.t, bolts: drill.m.bolts.length, pull: drill.m.pull, zone: drill.m.zone, word: drill.m.word } : null); ui.drill(drill && !drill.m && !drill.len ? { name: drill.rest ? training.shape.name : drill.st.name, ...(!drill.rest && training.set && { rep: Math.min(REPS, training.set.rep + 1), of: REPS, beat: training.beat, word: training.set.word }), strength: training.strength / 100, stamina: training.stamina / 100 } : null); ui.prompt(act?.text ?? null, act?.short); ui.fighting(fight > 0 && !ride); ui.boss(khar.stage === 'roof' && !film && father.mind === 'fight' ? { name: 'Kesari', hp: father.f.hp / FATHER.life, part: father.part, note: father.f.spent ? 'Out of breath' : '', two: true } : feud.stage === 'fight' && !film && veer.far(rane.f) < 45 ? { name: 'Rane', hp: rane.f.hp / LIFE, part: rane.part, note: rane.reading ? 'He is reading. Hit him' : rane.f.spent ? 'Out of breath' : '', reading: rane.reading } : null); ui.jumpLabel(ride ? 'Brake' : !era && !youth.age ? 'Up' : fight > 0 ? 'Dodge' : 'Jump'); ui.marks((era || youth.age) && !film ? heads() : []); ui.vitals(era && !film && (fight > 0 || hurt > 0) ? [veer, ...(mate.here ? [mate.f] : [])].map((f) => ({ name: f.name, hp: f.hp / f.max, wind: f.wind / 100, spent: f.spent, gear: f.gear ? `${f.gear.name}  ${f.armed}` : 'Bare hands' })) : null); water(dt);
    city.update(hero.pos.x, hero.pos.z, change || film || drill?.len ? 9 : ride ? 5 : 3.5, hero.pos.y, cam.cam.position); doors.update(city.deep); gate.update(dt, waking ? waking.era : era, hero.pos, sky, ESTATE.haveli >= 4 && !house.said.has('threat'), fresh); fresh = false; if (started && (nextSave -= dt) <= 0) { nextSave = 20; keep(); } if (city.deep !== 'above' || indoors(hero.pos)) stand([hero.pos, ...(mate.here ? [mate.pos] : []), ...folk.list.filter((q) => q.root.visible).map((q) => q.pos)]); burn(cam.cam.position, sky.night, era); materials.night.value = Math.max(sky.night, smooth(0.93, 1.02, sky.t % 2) * (sky.t % 2 < 1.5 ? 1 : 0)); city.dusk(materials.night.value); skyline.update(era, hero.pos, city.deep); renderer.shadowMap.autoUpdate = city.sunlit !== false; sky.update(dt, hero.pos, cam.cam); audio.update(cam.cam, city.deep === 'city' ? Math.hypot(hero.pos.x, hero.pos.z + 134) * 0.6 : Math.hypot(hero.pos.x, hero.pos.z + 14), sky.cave); adapt(ms);
  }
  lens.draw(scene, cam.cam, sky); if (debug) overlay();
}

// ------------------------------------------------------------------ start: the street is standing before the first picture is drawn
await document.fonts.load('700 40px Inter'); gang.furnish();
hero.setStage('baby'); hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); origin = snapshot(); const resume = shelf.auto;
if (resume) { // the title stands over the very place you stopped
  Object.assign(ESTATE, resume.estate); const p = resume.hero.pos; city.setEra(resume.era); if (p.y > -5) city.prime(p.x, p.z); else for (let i = 0; i < 400 && !city.readyBelow(p.x, p.z, 60); i++) city.update(p.x, p.z, 60, p.y); hero.setStage(resume.era ? 'adult' : resume.youth?.age ?? 'baby'); Object.assign(hero.pos, p); who = ''; sky.set(resume.t); sky.bakeReflections(); cam.stage(resume.era ? 'adult' : resume.youth?.age ?? 'baby'); cam.snap(p, resume.cam.yaw); cam.pitch = resume.cam.pitch; cam.shot = p.y > -4 && !resume.film ? 1 : 0; waking = resume; $('#begin').textContent = `Move to go on. ${String(resume.place).slice(0, 60)}`;
} else { city.prime(SPAWN.x, SPAWN.z); hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); cam.snap(hero.pos, 0); cam.shot = query.has('skip') ? 0 : 1; } apply(); input.first = begin; if (query.has('skip')) begin();
sky.reflect(materials.water, ...Object.values(vehicleMaterials()));
meet('baby').then(() => { if (who === 'baby') wear('baby'); reel = new Reel(scene, col, cast, groundHeight); reel.rest(0, query.has('skip')); garage = new Garage(scene, col); return query.has('skip') || resume?.era ? null : meet('mother'); }).then(() => person(looks())).then((p) => { p.root.visible = false; scene.add(p.root, ...p.cloth.map((c) => c.mesh)); bodies[p.name] = cast.veer = p; reshape(); }).then(() => meet('tara')).then(() => Promise.all(['iqbal', 'veer_boy', 'veer_teen'].map((n) => meet(n)))).then(() => gang.summon()).then(() => folk.summon()).then(() => { if (resume?.era) call('mother'); }).catch((e) => console.error('A character could not be fetched.', e));
renderer.setAnimationLoop(tick);

/** For the tests and the curious. */
window.__neeche = { roadZ, khar, father, guards, roofMen, roofFight, toCity, hail, metro, skyline, youth, rane, feud, SCENES, live, onward, muster, loose, works, house, gate, visit, receive, get caller() { return caller; }, tend, toil, deeds, shelf, snapshot, wake, saveHere, keep, errand, placeName, ESTATE, HAVELI, SHOP, burn, drape, lens, passage, descent, turns: () => SPIRAL.filter((q) => q.kind === 'corner').map((q) => [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2]), scene, renderer, hero, cam, city, sky, folk, cast, col, options, ui, input, audio, grow, wear, load, simulate, pressed, board, alight, water, get garage() { return garage; }, arena, veer, crew, mate, trail, get film() { return film; }, get reel() { return reel; }, roll, RAISED, LEFT, training, STATIONS, fans, gym, begin, train, reshape, worth, bodies, get drill() { return drill; }, story, gang, puffs, swap, get near() { return near; }, get act() { return act; }, get fight() { return fight; }, get lock() { return lock; }, get era() { return era; }, get who() { return who; }, get changing() { return !!change; }, get started() { return started; }, get clock() { return clock; }, setWho: wear, stop: () => renderer.setAnimationLoop(null), tick };
