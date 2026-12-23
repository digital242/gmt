// NEECHE: The City Below. Phase 1: one open district, two ages, one continuous world.
import * as THREE from 'three';
import { clamp, damp, wrapAngle } from './core/math.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { FollowCamera } from './player/camera.js';
import { Controller } from './player/controller.js';
import { load, person } from './player/people.js';
import { CollisionWorld } from './world/collision.js';
import { GRILLE, SPAWN, WELL, WELL_DOOR, inWell } from './world/layout.js';
import { makeMaterials } from './world/materials.js';
import { Sky, TIME } from './world/sky.js';
import { Streamer } from './world/streamer.js';
import { Townsfolk } from './world/townsfolk.js';
import { UI } from './ui/ui.js';

const canvas = document.querySelector('#view'), query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.86;

const saved = (() => { try { return JSON.parse(localStorage.getItem('neeche') ?? '{}'); } catch { return {}; } })();
const options = { volume: 0.8, sens: 1, invert: false, quality: matchMedia('(pointer: coarse)').matches ? 'medium' : 'high', ...saved, ...(query.has('quality') && { quality: query.get('quality') }) };
const QUALITY = { high: { px: 1.75, shadow: 2048, reach: 1, folk: 12 }, medium: { px: 1.25, shadow: 1024, reach: 0.85, folk: 8 }, low: { px: 0.8, shadow: 1024, reach: 0.65, folk: 5 } };

const scene = new THREE.Scene(), col = new CollisionWorld(), sky = new Sky(scene, renderer), city = new Streamer(scene, col, makeMaterials());
const hero = new Controller(col), cam = new FollowCamera(col), ui = new UI(), input = new Input(canvas), audio = new Audio();
const folk = new Townsfolk(scene, col, QUALITY[options.quality]?.folk ?? 9), cast = {};
let who = 'baby', era = 0, paused = false, started = false, walking = false, debug = false, still = 0, change = null, pixel = 1, frame = 16, viewY = 0, sealed = false, last = performance.now(), clock = 0;

// ------------------------------------------------------------------ people
async function meet(name) { const p = await person(name); p.root.visible = false; scene.add(p.root); cast[name] = p; return p; }
const body = () => cast[who];
function wear(name) { for (const p of Object.values(cast)) p.root.visible = false; who = name; if (cast[name]) cast[name].root.visible = true; }

// ------------------------------------------------------------------ growing up: 24 years pass around you, in place
const YEARS = 4.4;
function grow(to, seconds = YEARS) {
  if (change || (to && !cast.veer) || (!to && !cast.baby)) return false;
  if (to) ui.sub('The gate is shut'); change = { to, t: 0, len: seconds, from: sky.t % 2, swapped: false }; if (to) audio.swell(); return true;
}
function advanceYears(dt) {
  const c = change; c.t += dt / c.len; const target = c.to ? TIME.adult + 2 : TIME.baby + 2, k = clamp(c.t, 0, 1), e = k * k * (3 - 2 * k); sky.set(c.from + (target - c.from) * e);
  sky.dustU.amt.value = 1 + Math.sin(k * Math.PI) * 2.2;
  if (!c.swapped && k > 0.44) { // the middle of the night
    c.swapped = true; era = c.to; city.setEra(era); audio.era = era; hero.setStage(era ? 'adult' : 'baby'); cam.stage(era ? 'adult' : 'baby'); wear(era ? 'veer' : 'baby');
    if (!era && (inWell(hero.pos.x, hero.pos.z) || hero.pos.y > 0.9)) hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
    if (era && Math.abs(hero.pos.z - GRILLE.z) < 1.4 && Math.abs(hero.pos.x) < 1.7) { hero.pos.x = clamp(hero.pos.x, -1.1, 1.1); hero.pos.z = GRILLE.z + 1.1; } hero.vel.x = hero.vel.z = 0;
    ui.jumpLabel(era ? 'Jump' : 'Up'); announce();
  }
  if (c.t >= 1) { sky.set(target % 2); sky.bakeReflections(); sky.dustU.amt.value = 1; change = null; }
}
function announce() {
  if (era) { ui.caption('Twenty-four years later'); ui.goal('Suryapur is open to you', 'The gate below is open now'); ui.hint([[['Shift'], 'Sprint'], [['Space'], 'Jump'], [['Q'], 'Walk'], [['Esc'], 'Controls']]); sealed = false; }
  else { ui.goal('Follow the lullaby'); ui.hint([[['W', 'A', 'S', 'D'], 'Crawl'], [['Shift'], 'Toddle'], [['Space'], 'Over a kerb'], [['Esc'], 'Controls']]); }
}

// ------------------------------------------------------------------ one step of the world
function simulate(dt, inp) {
  clock += dt; if (change) advanceYears(dt);
  const f = cam.dir, b = body(), hold = change && !change.swapped && change.to === 1, wish = hold ? { x: 0, z: 0 } : { x: f.fx * inp.y - f.fz * inp.x, z: f.fz * inp.y + f.fx * inp.x };
  const yaw0 = hero.yaw; hero.update(dt, wish, { sprint: inp.sprint, walk: walking, jump: inp.jump, jumpPressed: inp.pressed.has('jump') }); folk.push(hero.pos, hero.body.radius); inp.pressed.delete('jump');
  folk.update(dt, hero.pos, { ...cam.cam.position, ...f });
  const p = hero.pos, sp = hero.speed; still = sp > 0.08 || !hero.grounded ? 0 : still + dt; viewY += (p.y - viewY) * (hero.grounded && Math.abs(p.y - viewY) < 1.2 ? damp(20, dt) : 1);
  if (b) {
    b.root.position.set(p.x, viewY, p.z); b.root.rotation.y = hero.yaw; const S = Math.sin(hero.yaw), C = Math.cos(hero.yaw), baby = hero.stage === 'baby';
    const mode = baby ? (hero.toddle < 0 || still > 2.5 || hold ? 'sit' : hero.toddling ? 'walk' : 'crawl') : !hero.grounded && hero.airTime > 0.06 ? 'air' : sp > 0.25 ? 'walk' : 'stand', turn = wrapAngle(hero.yaw - yaw0) / dt;
    b.rig.update({ dt, mode, speed: sp, vy: hero.vel.y, toddle: baby, crouch: baby ? 0 : (hero.landed / 0.22) * clamp((hero.impact ?? 0) / 9, 0.15, 1), lean: clamp(-turn * sp * 0.012, -0.16, 0.16), look: clamp(wrapAngle(cam.yaw + Math.PI - hero.yaw), -1, 1) * (still > 0.4 ? 0.8 : 0.3), onStep: (v) => audio.step(v, hero.stage),
      ground: (x, z) => col.floor(p.x + x * C + z * S, p.z - x * S + z * C, 0.05, p.y + 0.35) - viewY });
  }
  // Story beats are places, not levels: they only watch where you are.
  if (era === 0 && !change && started) { const d = Math.hypot(p.x - GRILLE.x, p.z - GRILLE.z), away = Math.round(d); ui.sub(d > 3 ? `It is coming from the stepwell, ${away} m ahead` : 'The gate is shut'); if (d < 0.75) { grow(1); ui.caption('The gate is shut. The song goes on without you.', 2.4); } }
  if (era === 1 && !change && !sealed && Math.hypot(p.x - WELL_DOOR.x, p.z - WELL_DOOR.z) < 3 && p.y < -WELL.depth + 1) { sealed = true; audio.chime(); ui.goal('The door knows you', 'It will open in a later phase'); ui.caption('The lullaby stops. Someone on the other side is listening.', 6); }
  if (era === 1 && sealed && p.y > -1) { sealed = 'left'; ui.sub('The rooftops, the bazaar and the garage are all open'); }
}

function pressed(inp) {
  const P = inp.pressed; if (P.has('pause') || P.has('help')) return pause(!paused); if (paused) return;
  if (P.has('pace')) { walking = !walking; ui.caption(walking ? 'Walking' : 'Running', 1.2); }
  if (P.has('age')) grow(era ? 0 : 1, 2.6); if (P.has('swap') && era && !change && cast.tara && cast.veer) { wear(who === 'veer' ? 'tara' : 'veer'); ui.caption(who === 'tara' ? 'Tara' : 'Veer', 1.6); } if (P.has('debug')) { debug = !debug; if (!debug) ui.debug(null); }
}
function begin() { if (started) return; started = true; audio.start(); cam.go = true; ui.title(false); announce(); canvas.focus({ preventScroll: true }); }
function pause(on) { paused = on; input.enabled = !on; ui.menu(on); audio.pause(on); if (on) input.release(); else { last = performance.now(); canvas.focus({ preventScroll: true }); } }

// ------------------------------------------------------------------ picture and settings
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[options.quality].px) * pixel); renderer.setSize(w, h, false); cam.cam.aspect = w / h; cam.cam.updateProjectionMatrix(); }
function apply() { const q = QUALITY[options.quality] ?? QUALITY.high; audio.setVolume(options.volume); cam.sens = options.sens; cam.invert = options.invert; city.scale = q.reach; if (sky.sun.shadow.mapSize.x !== q.shadow) { sky.sun.shadow.mapSize.set(q.shadow, q.shadow); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } resize(); try { localStorage.setItem('neeche', JSON.stringify(options)); } catch { /* settings simply reset next time */ } }
const form = document.querySelector('#options'); for (const [k, v] of Object.entries(options)) if (form[k]) form[k][typeof v === 'boolean' ? 'checked' : 'value'] = v;
form.addEventListener('input', () => { Object.assign(options, { volume: +form.volume.value, sens: +form.sens.value, invert: form.invert.checked, quality: form.quality.value }); pixel = 1; apply(); }); document.querySelector('#resume').addEventListener('click', () => pause(false)); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused) pause(true); });

let slow = 0, fps = 60;
function adapt(ms) { frame += (ms - frame) * 0.05; fps = 1000 / frame; if (query.has('fixed')) return; slow = frame > 22 ? slow + 1 : frame < 12 && pixel < 1 ? slow - 1 : 0; if (slow > 45 && pixel > 0.55) { pixel *= 0.86; slow = 0; resize(); } if (slow < -240) { pixel = Math.min(1, pixel / 0.9); slow = 0; resize(); } }
function overlay() { const i = renderer.info.render; ui.debug([`${fps.toFixed(0)} fps   ${(renderer.getPixelRatio()).toFixed(2)}x`, `position  ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`, `chunks in memory  ${city.chunks.size}`, `built ${city.stats.built}   dropped ${city.stats.dropped}`, `building  ${city.job ? `${city.job.i}, ${city.job.j}` : 'nothing'}`, `longest slice  ${city.stats.worst.toFixed(1)} ms`, `draw calls ${i.calls}   triangles ${(i.triangles / 1000).toFixed(0)}k`].join('\n')); }

function tick(now) {
  const ms = now - last; last = now; const dt = Math.min(0.1, ms / 1000), inp = input.read(dt); ui.device(input.device); pressed(inp);
  if (!paused && dt > 0) {
    const n = Math.max(1, Math.ceil(dt / 0.0185)); for (let i = 0; i < n; i++) simulate(dt / n, inp);
    const near = cam.update(dt, hero.pos, inp, hero.speed, hero.sprinting, hero.yaw); if (body()) body().root.visible = cam.shot > 0.6 || near > (hero.stage === 'baby' ? 0.5 : 0.85);
    city.update(hero.pos.x, hero.pos.z, change ? 7 : 3.5); sky.update(dt, hero.pos, cam.cam); audio.update(cam.cam, Math.hypot(hero.pos.x, hero.pos.z + 14)); adapt(ms);
  }
  renderer.render(scene, cam.cam); if (debug) overlay();
}

// ------------------------------------------------------------------ start: the street is standing before the first picture is drawn
await document.fonts.load('700 40px Inter');
hero.setStage('baby'); city.prime(SPAWN.x, SPAWN.z); hero.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw); cam.snap(hero.pos, 0); cam.shot = query.has('skip') ? 0 : 1; apply(); input.first = begin; if (query.has('skip')) begin();
meet('baby').then(() => { if (who === 'baby') wear('baby'); return meet('veer'); }).then(() => meet('tara')).then(() => folk.summon()).catch((e) => console.error('A character could not be fetched.', e));
renderer.setAnimationLoop(tick);

/** For the tests and the curious. */
window.__neeche = { scene, renderer, hero, cam, city, sky, folk, cast, col, options, ui, input, grow, wear, load, simulate, get era() { return era; }, get who() { return who; }, get changing() { return !!change; }, get started() { return started; }, get clock() { return clock; }, setWho: wear, stop: () => renderer.setAnimationLoop(null), tick };
