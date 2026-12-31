// Phase 13 on paper: the dashboard tells the truth, the cable and cord bring him
// home safely, the wing glides and stalls like a wing, the dirt tournament can be
// won and lost, and none of the new places stands in a road.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  Adventure, Bungee, CROWN13, DIRT, ENTRY13, FEE, Glider, PRIZE13, RIDERS,
  Tournament, ZipLine, dashValues, onDirt,
} from '../src/story/adventure.js';
import { BUNGEE, CAMP, CLEARINGS, LAUNCH, TRACK_START, ZIP_A, ZIP_B, inClearing } from '../src/world/adventure-plan.js';
import { SEA, country, dirtAt, roadAt, shore } from '../src/world/atlas.js';
import { ROLES } from '../src/world/roles.js';
import { LEGEND } from '../src/ui/legend.js';

const near = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} against ${b}`);

test('the bike dashboard maps speed, revs, gear and fuel without inventing any', () => {
  assert.deepEqual(dashValues({ v: 10, rev: 0.5, gear: 3, fuel: 0.1 }),
    { kmh: 36, rpm: 6050, gear: '3', fuelPct: 10, redline: false, lowFuel: true });
  assert.equal(dashValues({ v: -2, rev: 0.2, gear: 1, fuel: null }).gear, 'R');
  assert.equal(dashValues({ v: 0, rev: 0, gear: 1, fuel: 1 }).gear, 'N');
  assert.equal(dashValues({ v: 0, rev: 0, gear: 1, fuel: 1 }).fuelPct, 100);
  assert.equal(dashValues({ v: 20, rev: 0.95, gear: 5, fuel: null }).redline, true);
  assert.equal(dashValues({ v: 20, rev: 0.95, gear: 5, fuel: null }).fuelPct, null);
  assert.equal(dashValues({ v: 0, rev: 2, gear: 1, fuel: 2 }).rpm, 11000);
  assert.equal(dashValues({ v: 0, rev: -1, gear: 1, fuel: -1 }).rpm, 1100);
});

function rideZip(brake) {
  const z = new ZipLine(); z.start();
  let guard = 0;
  while (!z.update(1 / 60, brake) && guard++ < 20000) { /* the cable decides */ }
  return z;
}

test('the zipline is long, fast, braked by hand, and clear of the slope', () => {
  const free = rideZip(false), held = rideZip(true);
  assert.ok(free.len > 220 && free.len < 235, `cable ${free.len} m`);
  assert.ok(free.t > 20 && free.t < 32, `unbraked ${free.t} s`);
  assert.ok(free.top * 3.6 > 45 && free.top * 3.6 < 65, `top ${free.top * 3.6} km/h`);
  assert.ok(free.v < 4, `arrival ${free.v} m/s`);
  assert.ok(held.t > free.t * 2, `braked ${held.t} s against ${free.t} s`);
  assert.ok(held.top < 5 && held.v < 4, 'the brake slows him and still brings him home');
  let clearance = Infinity;
  for (let s = 0; s <= free.len; s += 2) {
    const p = free.point(s);
    clearance = Math.min(clearance, p.y - 1.65 - country(p.x, p.z));
  }
  assert.ok(clearance > 2, `lowest hanging clearance ${clearance} m`);
  assert.ok(roadAt(ZIP_A.x, ZIP_A.z).gap > 5, 'upper tower off the pass road');
  assert.ok(roadAt(ZIP_B.x, ZIP_B.z).gap > 5, 'lower tower off the pass road');
});

test('the bungee cord stretches, rebounds, damps, and winches him home over water', () => {
  const b = new Bungee(BUNGEE.anchor);
  const p = { x: BUNGEE.anchor.x, y: BUNGEE.anchor.y - 1.1, z: BUNGEE.z };
  b.jump(p);
  let result = null, guard = 0, highestAfterFirstDrop = -Infinity, sawStretch = false;
  while (!(result = b.update(1 / 60, p)) && guard++ < 5000) {
    sawStretch ||= b.stretch(p) > 5;
    if (b.t > 4) highestAfterFirstDrop = Math.max(highestAfterFirstDrop, p.y);
  }
  assert.equal(result, 'done');
  assert.equal(sawStretch, true);
  assert.ok(b.lowest > SEA + 5, `lowest ${b.lowest}, sea ${SEA}`);
  assert.ok(b.peak > 2.5 && b.peak < 4.5, `peak ${b.peak} g`);
  assert.ok(b.bounces >= 2, `${b.bounces} bounces`);
  assert.ok(highestAfterFirstDrop < BUNGEE.anchor.y - 1.1, 'damping means he never regains the platform by rebound alone');
  assert.ok(b.t > 16 && b.t < 28, `whole jump ${b.t} s`);
  near(p.y, BUNGEE.anchor.y - 1.1, 0.05, 'winched back to the platform');
  assert.ok(shore(BUNGEE.anchor.x, BUNGEE.anchor.z) < 0, 'the anchor is over water');
  assert.ok(shore(BUNGEE.x, BUNGEE.z) > 0, 'the tower base is on the quay');
  assert.ok(roadAt(BUNGEE.x, BUNGEE.z).gap > 5, 'the tower does not block a port road');
});

function fly(wish = { x: 0, y: 0 }, flare = false) {
  const g = new Glider(country), p = { x: 0, y: 0, z: 0 };
  g.launch(p);
  let out = null, guard = 0, maxHeight = 0;
  while (!(out = g.update(1 / 30, p, wish, flare)) && guard++ < 20000) maxHeight = Math.max(maxHeight, g.height);
  return { g, p, out, maxHeight };
}

test('the paraglider runs off Baagh Pahad, glides south, and lands gently when flown straight', () => {
  const { g, p, out, maxHeight } = fly();
  assert.deepEqual(g.cues, ['run', 'away', 'land']);
  assert.ok(g.t > 150 && g.t < 240, `flight ${g.t} s`);
  assert.ok(p.z < LAUNCH.z + 2000 && p.z > LAUNCH.z + 1600, `landed at z ${p.z}`);
  assert.ok(maxHeight > 80, `height over ground ${maxHeight} m`);
  assert.equal(out.hard, 0);
  assert.equal(out.wet, false);
  const bar = fly({ x: 0, y: 1 });
  assert.ok(bar.g.t < g.t, 'the speed bar gets him down sooner');
  assert.ok(bar.p.z > p.z + 200, 'and further south');
  const brakes = fly({ x: 0, y: -1 });
  assert.ok(brakes.g.t < 60, `held brakes stall him down in ${brakes.g.t} s`);
});

test('the wing has a glide, a stall, thermals and a flare', () => {
  const flat = new Glider(() => 0), p = { x: 1000, y: 100, z: 1000 };
  flat.state = 'fly'; flat.speed = 10; flat.yaw = 0;
  let out = null, guard = 0;
  while (!(out = flat.update(1 / 30, p, { x: 0, y: 0 })) && guard++ < 10000) { /* still air */ }
  const ratio = (p.z - 1000) / 100;
  assert.ok(ratio > 8.5 && ratio < 10.5, `glide ratio ${ratio}`);
  assert.ok(out.sink > 0.9 && out.sink < 1.2, `sink ${out.sink} m/s`);

  const mk = (speed, x, y, z, height) => {
    const g = new Glider(() => 0), q = { x, y: height, z };
    g.state = 'fly'; g.speed = speed; g.yaw = 0; g.height = height;
    g.update(1 / 60, q, { x: 0, y: 0 });
    return g;
  };
  const cruising = mk(10, 1000, 0, 1000, 100);
  const stalled = mk(6.2, 1000, 0, 1000, 100);
  assert.equal(stalled.stall, true);
  assert.ok(stalled.vy < cruising.vy - 1, `stall sink ${stalled.vy} against ${cruising.vy}`);

  const thermal = mk(10, CAMP.x, 0, CAMP.z, 100);
  assert.ok(thermal.lift > 2, `camp thermal lift ${thermal.lift}`);
  assert.ok(thermal.vy > 0, 'the camp thermal can make him climb');

  const noFlare = mk(10, 1000, 0, 1000, 5);
  const flare = new Glider(() => 0), q = { x: 1000, y: 5, z: 1000 };
  flare.state = 'fly'; flare.speed = 10; flare.yaw = 0; flare.height = 5;
  flare.update(1 / 60, q, { x: 0, y: 0 }, true);
  assert.ok(flare.vy > noFlare.vy + 0.3, `flare ${flare.vy} against ${noFlare.vy}`);
});

function race(heat, speed) {
  const t = new Tournament(); t.start(heat);
  let s = -16, guard = 0;
  while (t.state !== 'done' && t.state !== 'idle' && guard++ < 20000) {
    if (t.state === 'run') s += speed / 30;
    t.update(1 / 30, { pos: onDirt(s, 2.1), vel: { x: 0, z: 0 }, driving: true });
  }
  return t;
}

test('the dirt lap and grid are real, and every heat can be won or lost', () => {
  assert.ok(DIRT.len > 1600 && DIRT.len < 1700, `lap ${DIRT.len} m`);
  assert.equal(DIRT.half, 4.6);
  const t = new Tournament();
  const grid = Array.from({ length: 6 }, (_, i) => t.grid(i));
  for (const q of grid) {
    const d = dirtAt(q.x, q.z);
    assert.ok(d?.lap && d.gap < 0 && d.gap > -DIRT.half, `grid slot on the dirt, gap ${d?.gap}`);
  }
  for (let i = 0; i < grid.length; i++) for (let j = i + 1; j < grid.length; j++) {
    assert.ok(Math.hypot(grid[i].x - grid[j].x, grid[i].z - grid[j].z) > 3.5, `slots ${i} and ${j} apart`);
  }
  assert.equal(race(1, 12).place, 4);
  assert.equal(race(1, 13.5).place, 1);
  assert.equal(race(2, 13.5).place, 5);
  assert.equal(race(2, 15).place, 1);
  assert.equal(race(3, 15).place, 6);
  assert.equal(race(3, 16.5).place, 1);
  const won = race(3, 16.5);
  assert.deepEqual(won.cues.at(-1).slice(0, 4), ['finish', 1, PRIZE13[2][0], 3]);
  assert.ok(won.rivals.every((r) => r.dist > 0), 'every rival actually rode');
});

test('the tournament gives up on a rider who leaves, and notices the wrong way', () => {
  const lost = new Tournament(); lost.start(1);
  for (let i = 0; i < 200 && lost.state === 'count'; i++) lost.update(1 / 30, { pos: onDirt(-16, 2.1), vel: { x: 0, z: 0 }, driving: true });
  for (let i = 0; i < 400 && lost.on; i++) lost.update(1 / 30, { pos: { x: 2000, z: 2000 }, vel: { x: 0, z: 0 }, driving: false });
  assert.equal(lost.state, 'idle');
  assert.ok(lost.cues.includes('lost'));

  const wrong = new Tournament(); wrong.start(1);
  let s = -16;
  for (let i = 0; i < 200 && wrong.state === 'count'; i++) wrong.update(1 / 30, { pos: onDirt(s, 2.1), vel: { x: 0, z: 0 }, driving: true });
  for (let i = 0; i < 240; i++) { s += 12 / 30; wrong.update(1 / 30, { pos: onDirt(s, 2.1), vel: { x: 0, z: 0 }, driving: true }); }
  for (let i = 0; i < 90 && !wrong.cues.includes('wrong'); i++) { s -= 8 / 30; wrong.update(1 / 30, { pos: onDirt(s, 2.1), vel: { x: 0, z: 0 }, driving: true }); }
  assert.ok(wrong.cues.includes('wrong'));
});

test('tournament progression, the crown, repeat play and the save round trip', () => {
  const a = new Adventure();
  assert.deepEqual(a.record(4, 1, 140), { up: false, crown: false, heat: 1 });
  assert.deepEqual(a.record(2, 1, 125.04), { up: true, crown: false, heat: 2 });
  assert.deepEqual(a.record(3, 2, 118), { up: true, crown: false, heat: 3 });
  assert.deepEqual(a.record(1, 3, 101.26), { up: false, crown: true, heat: 3 });
  assert.equal(a.wins, 1); assert.equal(a.races, 4); assert.equal(a.points, 3 + 7 + 5 + 10);
  assert.equal(a.best, 101.3); assert.equal(a.crown, true);
  assert.deepEqual(a.record(1, 3, 99), { up: false, crown: false, heat: 3 }, 'the crown is paid once; heat three remains repeatable');
  a.zips = 2; a.bungees = 1; a.flights = 3; a.met = true;
  const b = new Adventure(); b.load(JSON.parse(JSON.stringify(a.save())));
  assert.deepEqual(b.save(), a.save());
  const old = new Adventure(); old.load(undefined);
  assert.deepEqual(old.save(), new Adventure().save(), 'an old save without phase 13 loads as a fresh rider');
  const bent = new Adventure(); bent.load({ heat: 99, wins: -4, races: 'many', crown: 1 });
  assert.equal(bent.heat, 3); assert.equal(bent.wins, 0); assert.equal(bent.races, 0); assert.equal(bent.crown, true);
  assert.equal(Adventure.good(undefined), false);
  assert.equal(Adventure.good({ heat: 2 }), true);
  assert.equal(Adventure.good({ heat: 'two' }), false);
  assert.deepEqual(ENTRY13, [400, 600, 900]);
  assert.equal(CROWN13, 15000);
  assert.deepEqual(FEE, { zip: 350, bungee: 800, para: 600 });
  for (const prizes of PRIZE13) assert.equal(prizes.length, 6);
});

test('the riders, their camp and the map markers agree with each other', () => {
  assert.deepEqual(RIDERS.map((r) => r.name), ['Jassi', 'Mehar', 'Tinku', 'Sardar ji', 'Pinky']);
  for (const r of RIDERS) {
    assert.ok(ROLES[r.role], `${r.name} has a talk role`);
    assert.equal(ROLES[r.role].name, r.name);
    assert.ok(r.say.length >= 3, `${r.name} has lines`);
    assert.ok(Math.hypot(r.x - CAMP.x, r.z - CAMP.z) < CAMP.r, `${r.name} is in camp`);
    assert.ok(roadAt(r.x, r.z).gap > 5, `${r.name} is not standing in a road`);
  }
  for (const role of ['zipman', 'bungeeman', 'marshal']) assert.ok(ROLES[role]?.say.length >= 2, role);
  const spots = LEGEND.find((l) => l.kind === 'adventure')?.spots ?? [];
  assert.deepEqual(spots.map((s) => s.name), ['The Baagh Riders’ camp', 'Paragliding, Baagh Pahad', 'The zipline', 'Bungee, the port']);
  assert.ok(Math.hypot(country(CAMP.x, CAMP.z) - CAMP.y) < 0.2, 'camp height is the country height');
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, y = country(CAMP.x + Math.cos(a) * 6, CAMP.z + Math.sin(a) * 6);
    lo = Math.min(lo, y); hi = Math.max(hi, y);
  }
  assert.ok(hi - lo < 1, `camp hollow varies by ${hi - lo} m over a 6 m ring`);
  assert.ok(roadAt(CAMP.x, CAMP.z).gap > 5, 'camp off the pass road');
  { const y = LAUNCH.y - country(LAUNCH.x, LAUNCH.z); assert.ok(y > 0 && y < 1.4, 'the launch deck lies just over the grass'); }
  assert.ok(roadAt(LAUNCH.x, LAUNCH.z).gap > 5, 'launch off the pass road');
  const start = dirtAt(TRACK_START.x, TRACK_START.z);
  assert.ok(start?.lap && start.gap < -4, 'the tournament start is the dirt track itself');
  for (const c of CLEARINGS) assert.equal(inClearing(c.x, c.z), true);
  assert.equal(inClearing(0, 0), false);
});
