// NEECHE: The City Below. Phase 2: one open district, two ages, climbing, swimming and two vehicles in one continuous world.
import * as THREE from 'three';
import { clamp, damp, wrapAngle } from './core/math.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { FollowCamera } from './player/camera.js';
import { Controller } from './player/controller.js';
import { load, person } from './player/people.js';
import { CollisionWorld } from './world/collision.js';
import { GRILLE, SHAFT, SPAWN, TANK, WELL, WELL_DOOR, terrainRaw, waterAt } from './world/layout.js';
import { makeMaterials } from './world/materials.js';
import { Sky, TIME } from './world/sky.js';
import { Streamer } from './world/streamer.js';
import { Townsfolk } from './world/townsfolk.js';
import { UI } from './ui/ui.js';
import { Garage } from './vehicles/garage.js';
import { vehicleMaterials } from './vehicles/models.js';

const canvas = document.querySelector('#view'), query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.86;

const saved = (() => { try { return JSON.parse(localStorage.getItem('neeche') ?? '{}'); } catch { return {}; } })();
const options = { volume: 0.8, sens: 1, invert: false, quality: matchMedia('(pointer: coarse)').matches ? 'medium' : 'high', ...saved, ...(query.has('quality') && { quality: query.get('quality') }) };
const QUALITY = { high: { px: 1.75, shadow: 2048, reach: 1, folk: 12 }, medium: { px: 1.25, shadow: 1024, reach: 0.85, folk: 8 }, low: { px: 0.8, shadow: 1024, reach: 0.65, folk: 5 } };

const scene = new THREE.Scene(), col = new CollisionWorld(), sky = new Sky(scene, renderer), materials = makeMaterials(), city = new Streamer(scene, col, materials);
const hero = new Controller(col), cam = new FollowCamera(col), ui = new UI(), input = new Input(canvas), audio = new Audio();
const folk = new Townsfolk(scene, col, QUALITY[options.quality]?.folk ?? 9), cast = {};
let who = 'baby', era = 0, paused = false, started = false, walking = false, debug = false, still = 0, change = null, pixel = 1, frame = 16, viewY = 0, sealed = false, near = null, sunk = false, wet = 0, low = 0, stroke = 0, found = false, last = performance.now(), clock = 0;

// ------------------------------------------------------------------ people
async function meet(name) { const p = await person(name); p.root.visible = false; scene.add(p.root); cast[name] = p; return p; }
const body = () => cast[who];
let garage = null; // the car and the motorbike: made after the first picture, long before anyone is old enough to drive
function wear(name) { for (const p of Object.values(cast)) p.root.visible = false; who = name; if (cast[name]) cast[name].root.visible = true; }

// ------------------------------------------------------------------ growing up: 24 years pass around you, in place
const YEARS = 4.4;
function grow(to, seconds = YEARS) {
  if (change || (to && (!cast.veer || !garage)) || (!to && !cast.baby)) return false; if (garage?.ride && !alight()) return false;
  if (to) ui.sub('The gate is shut'); change = { to, t: 0, len: seconds, from: sky.t % 2, swapped: false }; if (to) audio.swell(); return true;
}
function advanceYears(dt) {
  const c = change; c.t += dt / c.len; const target = c.to ? TIME.adult + 2 : TIME.baby + 2, k = clamp(c.t, 0, 1), e = k * k * (3 - 2 * k); sky.set(c.from + (target - c.from) * e);
  sky.dustU.amt.value = 1 + Math.sin(k * Math.PI) * 2.2;
  if (!c.swapped && k > 0.44) { // the middle of the night
    c.swapped = true; era = c.to; city.setEra(era); audio.era = era; hero.setStage(era ? 'adult' : 'baby'); cam.stage(era ? 'adult' : 'baby'); wear(era ? 'veer' : 'baby'); garage.era(era);
    if (!era && (Math.abs(hero.pos.y - terrainRaw(hero.pos.x, hero.pos.z)) > 0.5)) hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
    if (era && Math.abs(hero.pos.z - GRILLE.z) < 1.4 && Math.abs(hero.pos.x) < 1.7) { hero.pos.x = clamp(hero.pos.x, -1.1, 1.1); hero.pos.z = GRILLE.z + 1.1; } hero.vel.x = hero.vel.z = 0;
    ui.jumpLabel(era ? 'Jump' : 'Up'); announce();
  }
  if (c.t >= 1) { sky.set(target % 2); sky.bakeReflections(); sky.dustU.amt.value = 1; change = null; }
}
function announce() {
  if (era) { ui.caption('Twenty-four years later'); ui.goal('Suryapur is open to you', 'Your car and motorbike are outside the garage'); ui.hint([[['Shift'], 'Sprint'], [['Space'], 'Jump, climb'], [['C'], 'Crouch'], [['Esc'], 'Controls']]); sealed = false; }
  else { ui.goal('Follow the lullaby'); ui.hint([[['W', 'A', 'S', 'D'], 'Crawl'], [['Shift'], 'Toddle'], [['Space'], 'Over a kerb'], [['Esc'], 'Controls']]); }
}

// ------------------------------------------------------------------ one step of the world
function simulate(dt, inp) {
  clock += dt; if (change) advanceYears(dt);
  const f = cam.dir, b = body(), hold = change && !change.swapped && change.to === 1, wish = hold ? { x: 0, z: 0 } : { x: f.fx * inp.y - f.fz * inp.x, z: f.fz * inp.y + f.fx * inp.x };
  const yaw0 = hero.yaw, turnTo = (angle) => clamp(wrapAngle(angle - hero.yaw), -1, 1);
  if (garage?.ride) { // at the wheel
    const v = garage.drive(dt, inp, folk.limit(garage.ride)); folk.push(v.pos, 0.6); Object.assign(hero.pos, v.pos); hero.vel.x = v.vel.x; hero.vel.y = 0; hero.vel.z = v.vel.z; hero.yaw = v.yaw; hero.grounded = true; hero.sprinting = false; viewY = v.pos.y; inp.pressed.delete('jump'); inp.pressed.delete('duck');
    if (v.hit > 1.2) audio.scuff(clamp(v.hit / 9, 0.1, 1)); audio.engine(v.kind, garage.rev, v.gas, garage.slip); if (garage.leaving && Math.abs(v.v) < 1.4) alight();
  } else {
    hero.update(dt, wish, { sprint: inp.sprint, walk: walking, jump: inp.jump, jumpPressed: inp.pressed.has('jump'), duck: inp.duck, duckPressed: inp.pressed.has('duck') }); if (hero.mode === 'ground') folk.push(hero.pos, hero.body.radius); inp.pressed.delete('jump'); inp.pressed.delete('duck');
    const ev = hero.event; if (ev?.type === 'splash') { audio.splash(ev.force); wet = 1; } else if (ev) audio.scuff(ev.type === 'grab' ? 0.35 : 0.15);
  }
  folk.update(dt, hero.pos, { ...cam.cam.position, ...f }, garage?.ride); garage?.pose(dt);
  const p = hero.pos, sp = hero.speed, moving = hero.mode !== 'ground'; still = sp > 0.08 || !hero.grounded || garage?.ride ? 0 : still + dt; viewY += (p.y - viewY) * (hero.grounded && Math.abs(p.y - viewY) < 1.2 ? damp(20, dt) : 1);
  if (hero.stage === 'adult' && !change) cam.stage(garage?.ride ? garage.ride.kind : hero.mode === 'swim' ? 'swim' : hero.crouching ? 'crouch' : 'adult');
  if (b && garage?.ride) b.rig.update({ dt, look: turnTo(cam.yaw + Math.PI) * 0.35, lean: 0, ...garage.seat(b.root) });
  else if (b) {
    b.root.position.set(p.x, viewY, p.z); b.root.rotation.set(0, hero.yaw, 0); const S = Math.sin(hero.yaw), C = Math.cos(hero.yaw), baby = hero.stage === 'baby', h = hero.hold;
    const mode = baby ? (hero.toddle < 0 || still > 2.5 || hold ? 'sit' : hero.toddling ? 'walk' : 'crawl') : moving ? { hang: 'cling', leap: 'cling', haul: 'haul', swim: 'swim' }[hero.mode] : !hero.grounded && hero.airTime > 0.06 ? 'air' : sp > 0.25 ? 'walk' : 'stand', turn = wrapAngle(hero.yaw - yaw0) / dt; low += ((hero.crouching ? 1 : 0) - low) * damp(12, dt);
    b.rig.update({ dt, mode, speed: sp, vy: hero.vel.y, toddle: baby, low, crouch: baby ? 0 : Math.max(low, (hero.landed / 0.22) * clamp((hero.impact ?? 0) / 9, 0.15, 1)), lean: clamp(-turn * sp * 0.012, -0.16, 0.16), look: turnTo(cam.yaw + Math.PI) * (still > 0.4 || hero.mode === 'hang' ? 0.8 : 0.3), onStep: (v) => { audio.step(hero.crouching ? v * 0.4 : v, hero.stage); if (hero.depth > 0.1) audio.splash(0.12); },
      hold: h && { y: h.y - viewY, z: Math.max(0.05, (p.x - h.x) * h.nx + (p.z - h.z) * h.nz + 0.34) }, shimmy: hero.shimmy, t: clamp(hero.since / hero.span, 0, 1), ground: (x, z) => col.floor(p.x + x * C + z * S, p.z - x * S + z * C, 0.05, p.y + 0.35) - viewY });
  }
  if (hero.mode === 'swim') { const beat = Math.floor(clock * (sp > 0.5 ? 1.05 : 0.5)); if (beat !== stroke) { stroke = beat; audio.splash(hero.under ? 0.04 : 0.1 + sp * 0.05); } }
  near = era && started && !change && !garage?.ride && hero.mode === 'ground' && hero.grounded ? garage.nearest(p) : null;
  // Story beats are places, not levels: they only watch where you are.
  if (era === 0 && !change && started) { const d = Math.hypot(p.x - GRILLE.x, p.z - GRILLE.z), away = Math.round(d); ui.sub(d > 3 ? `It is coming from the stepwell, ${away} m ahead` : 'The gate is shut'); if (d < 0.75) { grow(1); ui.caption('The gate is shut. The song goes on without you.', 2.4); } }
  if (era === 1 && !change && !sealed && Math.hypot(p.x - WELL_DOOR.x, p.z - WELL_DOOR.z) < 3 && p.y < -WELL.depth + 1) { sealed = true; audio.chime(); ui.goal('The door knows you', 'It will open in a later phase'); ui.caption('The lullaby stops. Someone on the other side is listening.', 6); }
  if (era === 1 && !found && hero.under && Math.hypot(p.x - SHAFT.x, p.z - SHAFT.z) < 2.6) { found = true; audio.chime(); ui.caption('Behind the bars, the water goes on down. So does the song.', 6); }
  if (era === 1 && sealed && p.y > -1 && p.y > TANK.level) { sealed = 'left'; ui.sub('The rooftops, the bazaar and the garage are all open'); }
}

function board(v) { garage.enter(v, hero); hero.crouching = false; near = null; ui.riding(true); ui.jumpLabel('Brake'); ui.prompt(null); ui.caption(v.kind === 'car' ? 'The Maharani' : 'The Bijlee', 2); ui.hint([[['W'], 'Go'], [['S'], 'Brake, reverse'], [['A', 'D'], 'Steer'], [['Space'], 'Handbrake'], [['E'], 'Get out']], 10); audio.scuff(0.5); }
function alight() { const q = garage.exit(); if (!q) { garage.leaving = false; ui.caption('No room to get out here', 2); return false; } hero.teleport(q.x, q.z, q.yaw); hero.pos.y = q.y; viewY = q.y; ui.riding(false); ui.jumpLabel('Jump'); audio.engine(null); audio.scuff(0.4); return true; }

function pressed(inp) {
  const P = inp.pressed; if (P.has('pause') || P.has('help')) return pause(!paused); if (paused) return;
  if (P.has('pace')) { walking = !walking; ui.caption(walking ? 'Walking' : 'Running', 1.2); }
  if (P.has('use')) { if (garage?.ride) garage.leaving = !garage.leaving; else if (near) board(near); }
  if (P.has('age')) grow(era ? 0 : 1, 2.6); if (P.has('swap') && era && !change && !garage?.ride && cast.tara && cast.veer) { wear(who === 'veer' ? 'tara' : 'veer'); ui.caption(who === 'tara' ? 'Tara' : 'Veer', 1.6); } if (P.has('debug')) { debug = !debug; if (!debug) ui.debug(null); }
}
function begin() { if (started) return; started = true; audio.start(); cam.go = true; ui.title(false); announce(); canvas.focus({ preventScroll: true }); }
function pause(on) { paused = on; input.enabled = !on; ui.menu(on); audio.pause(on); if (on) input.release(); else { last = performance.now(); canvas.focus({ preventScroll: true }); } }

// ------------------------------------------------------------------ picture and settings
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[options.quality].px) * pixel); renderer.setSize(w, h, false); cam.cam.aspect = w / h; cam.cam.updateProjectionMatrix(); }
function apply() { const q = QUALITY[options.quality] ?? QUALITY.high; audio.setVolume(options.volume); cam.sens = options.sens; cam.invert = options.invert; city.scale = q.reach; if (sky.sun.shadow.mapSize.x !== q.shadow) { sky.sun.shadow.mapSize.set(q.shadow, q.shadow); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } resize(); try { localStorage.setItem('neeche', JSON.stringify(options)); } catch { /* settings simply reset next time */ } }
const form = document.querySelector('#options'); for (const [k, v] of Object.entries(options)) if (form[k]) form[k][typeof v === 'boolean' ? 'checked' : 'value'] = v;
form.addEventListener('input', () => { Object.assign(options, { volume: +form.volume.value, sens: +form.sens.value, invert: form.invert.checked, quality: form.quality.value }); pixel = 1; apply(); }); document.querySelector('#resume').addEventListener('click', () => pause(false)); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused) pause(true); });

/** Rings round a swimmer, and thick green light whenever the camera itself goes under. */
function water(dt) {
  const u = materials.water.userData.u, c = cam.cam.position, inside = waterAt(hero.pos.x, hero.pos.z) > hero.pos.y; wet += ((inside ? 0.35 + Math.min(1, hero.speed * 0.4) : 0) - wet) * damp(inside ? 3 : 1, dt); u.time.value = (u.time.value + dt) % 6000; if (inside) { u.who.value.x = hero.pos.x; u.who.value.y = hero.pos.z; } u.who.value.z = wet;
  const under = c.y < waterAt(c.x, c.z) - 0.02; if (under !== sunk) { sunk = under; if (!under) { scene.fog.density = 0.0072; sky.set(sky.t); } } if (under) { scene.fog.density = 0.13; scene.fog.color.setHex(0x2b6a5e); }
}

let slow = 0, fps = 60;
function adapt(ms) { frame += (ms - frame) * 0.05; fps = 1000 / frame; if (query.has('fixed')) return; slow = frame > 22 ? slow + 1 : frame < 12 && pixel < 1 ? slow - 1 : 0; if (slow > 45 && pixel > 0.55) { pixel *= 0.86; slow = 0; resize(); } if (slow < -240) { pixel = Math.min(1, pixel / 0.9); slow = 0; resize(); } }
function overlay() { const i = renderer.info.render; ui.debug([`${fps.toFixed(0)} fps   ${(renderer.getPixelRatio()).toFixed(2)}x`, `position  ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`, `chunks in memory  ${city.chunks.size}`, `built ${city.stats.built}   dropped ${city.stats.dropped}`, `building  ${city.job ? `${city.job.i}, ${city.job.j}` : 'nothing'}`, `longest slice  ${city.stats.worst.toFixed(1)} ms`, `draw calls ${i.calls}   triangles ${(i.triangles / 1000).toFixed(0)}k`].join('\n')); }

function tick(now) {
  const ms = now - last; last = now; const dt = Math.min(0.1, ms / 1000), inp = input.read(dt); ui.device(input.device); pressed(inp);
  if (!paused && dt > 0) {
    const n = Math.max(1, Math.ceil(dt / 0.0185)); for (let i = 0; i < n; i++) simulate(dt / n, inp);
    const ride = garage?.ride, room = cam.update(dt, hero.pos, inp, hero.speed, ride ? hero.speed > 13 : hero.sprinting, hero.yaw); if (body()) body().root.visible = cam.shot > 0.6 || room > (hero.stage === 'baby' ? 0.5 : 0.85);
    ui.prompt(ride ? (hero.speed < 1.5 && garage.t > 1.5 ? 'Get out' : null) : near ? (near.kind === 'car' ? 'Drive the Maharani' : 'Ride the Bijlee') : null); water(dt);
    city.update(hero.pos.x, hero.pos.z, change ? 7 : ride ? 5 : 3.5); sky.update(dt, hero.pos, cam.cam); audio.update(cam.cam, Math.hypot(hero.pos.x, hero.pos.z + 14)); adapt(ms);
  }
  renderer.render(scene, cam.cam); if (debug) overlay();
}

// ------------------------------------------------------------------ start: the street is standing before the first picture is drawn
await document.fonts.load('700 40px Inter');
hero.setStage('baby'); city.prime(SPAWN.x, SPAWN.z); hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); cam.snap(hero.pos, 0); cam.shot = query.has('skip') ? 0 : 1; apply(); input.first = begin; if (query.has('skip')) begin();
sky.reflect(materials.water, ...Object.values(vehicleMaterials()));
meet('baby').then(() => { if (who === 'baby') wear('baby'); garage = new Garage(scene, col); return meet('veer'); }).then(() => meet('tara')).then(() => folk.summon()).catch((e) => console.error('A character could not be fetched.', e));
renderer.setAnimationLoop(tick);

/** For the tests and the curious. */
window.__neeche = { scene, renderer, hero, cam, city, sky, folk, cast, col, options, ui, input, audio, grow, wear, load, simulate, pressed, board, alight, water, get garage() { return garage; }, get near() { return near; }, get era() { return era; }, get who() { return who; }, get changing() { return !!change; }, get started() { return started; }, get clock() { return clock; }, setWho: wear, stop: () => renderer.setAnimationLoop(null), tick };
