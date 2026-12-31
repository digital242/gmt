// Phase 15 on paper: the fire goes out or takes the building, the round pays by the stop, the ambulance
// rewards a gentle foot, the notice board signs off, the counter and the desk charge what they say, the
// day's work cannot be farmed, and Lal Basti ends up with water, light, paper and a hall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AmbulanceRun, DAILY, FireCall, GarbageRound, PAY, PoliceWork, SERVICE_NPCS, SERVICE_SITES,
  SLUM, SLUM_BEATS, SLUM_PEOPLE, SLUM_UPGRADES, Services, SlumArc, TREATMENT,
  ambulancePay, ambulanceRunFor, bailFor, fineFor, fireCallFor, firePay, garbagePay, garbageRoundFor,
  payBail, payFine, policeJobFor, policePay, treat, treatmentCost,
} from '../src/story/services.js';
import { BAIL } from '../src/story/law.js';
import { nearest } from '../src/vehicles/ways.js';
import { wetAt } from '../src/world/atlas.js';
import { groundHeight } from '../src/world/layout.js';

const step = (job, seconds, input, dt = 0.5) => {
  let result = null;
  for (let t = 0; t < seconds && !result; t += dt) result = job.update(dt, input);
  return result;
};

test('a fire doused early goes out and pays for what was saved; left alone it burns out', () => {
  const f = new FireCall({ x: 100, z: 100, intensity: 0.5, what: 'a godown roof' }).start();
  const grown = f.intensity;
  step(f, 10, { pos: { x: 500, z: 500 }, spraying: false });
  assert.ok(f.intensity > grown, 'an unattended fire feeds itself');
  const result = step(f, 120, { pos: { x: 105, z: 100 }, spraying: true, water: 1 });
  assert.equal(result.ok, true);
  assert.equal(result.reason, 'out');
  assert.equal(f.intensity, 0);
  assert.equal(result.pay, firePay({ initial: 0.5, peak: result.peak, t: result.t }));
  assert.ok(result.pay >= PAY.fire.base && result.pay <= PAY.fire.base + PAY.fire.perIntensity + PAY.fire.speedBonus);
  assert.equal(f.update(1, { pos: { x: 100, z: 100 }, spraying: true }), null, 'the result is handed out once, so it is paid once');
  assert.deepEqual(f.cues.at(-1), ['job-done', 'fire', result.pay, 'out']);

  const lost = new FireCall({ x: 0, z: 0, intensity: 0.9 }).start();
  const burnt = step(lost, 300, { pos: { x: 400, z: 0 }, spraying: true, water: 1 });
  assert.equal(burnt.ok, false);
  assert.equal(burnt.reason, 'burned-out');
  assert.equal(burnt.pay, 0);

  const dry = new FireCall({ x: 0, z: 0, intensity: 0.4 }).start();
  step(dry, 5, { pos: { x: 2, z: 0 }, spraying: true, water: 0 });
  assert.ok(dry.intensity > 0.4, 'a dry hose douses nothing');
  assert.ok(dry.cues.includes('dry'));
  const walked = dry.cancel();
  assert.equal(walked.ok, false);
  assert.equal(walked.reason, 'cancelled');
  assert.equal(walked.pay, 0);
  assert.equal(dry.state, 'cancelled');
});

test('fire pay rewards a bigger save and a quicker arrival, and punishes damage done', () => {
  assert.ok(firePay({ initial: 0.8, peak: 0.8, t: 60 }) > firePay({ initial: 0.3, peak: 0.3, t: 60 }));
  assert.ok(firePay({ initial: 0.5, peak: 0.5, t: 30 }) > firePay({ initial: 0.5, peak: 0.5, t: 300 }));
  assert.ok(firePay({ initial: 0.5, peak: 0.9, t: 60 }) < firePay({ initial: 0.5, peak: 0.5, t: 60 }));
  assert.ok(firePay({ initial: 0.1, peak: 0.99, t: 9999 }) >= PAY.fire.base / 2, 'never below the floor');
});

test('the garbage round pays by the stop, needs a proper halt, and pays the bonus only at home', () => {
  const depot = { x: 0, z: 0 };
  const stops = [{ x: 100, z: 0, name: 'the market corner bins' }, { x: 200, z: 0, name: 'the school gate bins' }];
  const round = new GarbageRound({ depot, stops }).start();
  assert.equal(round.goal().target.x, 100);
  step(round, 10, { pos: { x: 100, z: 0 }, speed: 9 });
  assert.equal(round.doneStops, 0, 'rolling past the bins loads nothing');
  step(round, 10, { pos: { x: 100, z: 0 }, speed: 0 });
  assert.equal(round.doneStops, 1);
  assert.equal(round.progress, 0.5);
  assert.deepEqual(round.cues.at(-1), ['stop', 1, PAY.garbage.perStop]);
  step(round, 10, { pos: { x: 200, z: 0 }, speed: 0 });
  assert.equal(round.returning, true);
  assert.equal(round.result, null, 'last stop is not the end; the truck comes home');
  const result = step(round, 10, { pos: { x: 3, z: 0 }, speed: 0 });
  assert.equal(result.ok, true);
  assert.equal(result.pay, garbagePay(2, true));
  assert.equal(result.pay, 2 * PAY.garbage.perStop + PAY.garbage.bonus);

  const quit = new GarbageRound({ depot, stops }).start();
  step(quit, 10, { pos: { x: 100, z: 0 }, speed: 0 });
  const partial = quit.cancel();
  assert.equal(partial.ok, false);
  assert.equal(partial.pay, PAY.garbage.perStop, 'stops already done still pay on a walk-away');

  const late = new GarbageRound({ depot, stops }).start();
  const over = step(late, late.limit + 10, { pos: { x: 999, z: 999 }, speed: 0 }, 10);
  assert.equal(over.ok, false);
  assert.equal(over.reason, 'shift-over');
});

test('the ambulance pays for gentleness, and rough driving ends the shift', () => {
  const mk = () => new AmbulanceRun({ pickup: { x: 100, z: 0 }, hospital: { x: 0, z: 0 } }).start();
  const gentle = mk();
  assert.equal(gentle.phase, 'pickup');
  step(gentle, 2, { pos: { x: 100, z: 0 }, speed: 0, impact: 1 });
  assert.equal(gentle.phase, 'deliver');
  assert.equal(gentle.care, 1, 'a knock before pickup is not felt in the back');
  const result = step(gentle, 10, { pos: { x: 2, z: 0 }, speed: 0 });
  assert.equal(result.ok, true);
  assert.equal(result.care, 1);
  assert.equal(result.pay, ambulancePay({ care: 1, t: result.t, par: gentle.par }));
  assert.ok(result.pay > PAY.ambulance.base + PAY.ambulance.careBonus);

  const rough = mk();
  step(rough, 10, { pos: { x: 100, z: 0 }, speed: 0 });
  rough.update(0.5, { pos: { x: 50, z: 0 }, speed: 30, impact: 1 });
  assert.ok(rough.care < 0.66, `one hard knock and flying: care ${rough.care}`);
  const sacked = step(rough, 30, { pos: { x: 50, z: 0 }, speed: 20, impact: 1 });
  assert.equal(sacked.ok, false);
  assert.equal(sacked.reason, 'too-rough');
  assert.equal(sacked.pay, 0);
  assert.ok(rough.cues.includes('rough'), 'the patient asks for slowly before the crew takes over');

  const quit = mk();
  assert.equal(quit.cancel().pay, 0);
  assert.ok(ambulancePay({ care: 1, t: 60, par: 300 }) > ambulancePay({ care: 0.4, t: 60, par: 300 }));
  assert.ok(ambulancePay({ care: 1, t: 60, par: 300 }) > ambulancePay({ care: 1, t: 900, par: 300 }));
});

test('notice-board work goes out and reports back; an escort left behind goes home by bus', () => {
  for (const kind of ['recover', 'escort', 'tipoff']) {
    const job = new PoliceWork({ kind, station: { x: 0, z: 0 }, target: { x: 300, z: 0 } }).start();
    assert.equal(job.goal().target.x, 300);
    step(job, 10, { pos: { x: 300, z: 0 }, speed: 0 });
    assert.equal(job.phase, 'return', kind);
    const result = step(job, 10, { pos: { x: 4, z: 0 }, speed: 0 });
    assert.equal(result.ok, true, kind);
    assert.equal(result.pay, policePay(kind, result.t), kind);
    assert.equal(result.jobKind, kind);
  }
  assert.ok(policePay('recover', 60) > policePay('escort', 60));
  assert.ok(policePay('escort', 60) > policePay('tipoff', 60));

  const interact = new PoliceWork({ kind: 'tipoff', station: { x: 0, z: 0 }, target: { x: 50, z: 0 } }).start();
  interact.update(0.1, { pos: { x: 50, z: 0 }, speed: 8, interact: true });
  assert.equal(interact.phase, 'return', 'the talk key works at the mark even rolling');

  const escort = new PoliceWork({ kind: 'escort', station: { x: 0, z: 0 }, target: { x: 300, z: 0 } }).start();
  step(escort, 10, { pos: { x: 300, z: 0 }, speed: 0 });
  const left = step(escort, 120, { pos: { x: 150, z: 0 }, speed: 35 });
  assert.equal(left.ok, false);
  assert.equal(left.reason, 'left-behind');
  assert.ok(escort.cues.includes('escort-behind'));

  const stale = new PoliceWork({ kind: 'recover', station: { x: 0, z: 0 }, target: { x: 300, z: 0 } }).start();
  assert.equal(step(stale, stale.limit + 10, { pos: { x: 999, z: 999 }, speed: 0 }, 10).reason, 'stale');
  assert.equal(new PoliceWork({ kind: 'nonsense' }).jobKind, 'tipoff', 'an unknown board job degrades to a tip-off');
});

test('fines and bail agree with law.js, to the rupee', () => {
  for (let stars = 0; stars <= 5; stars++) {
    assert.equal(bailFor(stars), BAIL[stars]);
    assert.equal(fineFor(stars), BAIL[stars] * stars, 'a fine at the desk is the bail, per star');
  }
  assert.equal(bailFor(99), BAIL[5]);
  assert.equal(fineFor(-2), 0);
  assert.deepEqual(payFine(3, 200), { ok: true, cost: 150, paid: 150, left: 50, cleared: 3 });
  assert.deepEqual(payFine(3, 100), { ok: false, cost: 150, paid: 0, left: 100, cleared: 0 });
  assert.deepEqual(payFine(0, 0), { ok: true, cost: 0, paid: 0, left: 0, cleared: 0 });
  assert.deepEqual(payBail(4, 50), { ok: true, cost: 50, paid: 50, left: 0, freed: true });
  assert.equal(payBail(4, 49).ok, false);
  assert.equal(payBail(4, 49).left, 49, 'a failed payment takes nothing');
});

test('treatment is priced by the point, clears its flags, and part-pays honestly', () => {
  assert.equal(treatmentCost({ health: 100 }).cost, 0);
  assert.equal(treatmentCost({ health: 100, drunk: true }).cost, TREATMENT.base + TREATMENT.drunk);
  assert.equal(treatmentCost({ health: 50 }).cost, TREATMENT.base + 50 * TREATMENT.perPoint);
  assert.equal(treatmentCost({ health: 0, drunk: true, injured: true }).cost, TREATMENT.cap, 'the bill is capped');

  const full = treat({ health: 40, drunk: true, injured: true }, 1000);
  assert.equal(full.ok, true);
  assert.equal(full.full, true);
  assert.equal(full.health, 100);
  assert.equal(full.drunk, false);
  assert.equal(full.injured, false);
  assert.equal(full.left, 1000 - full.cost);

  const before = { health: 50, drunk: true };
  const part = treat(before, 55);
  assert.equal(part.ok, true);
  assert.equal(part.full, false);
  assert.equal(part.paid, 55);
  assert.equal(part.left, 0);
  assert.ok(part.health > 50 && part.health < 100, `part payment heals in proportion: ${part.health}`);
  assert.equal(part.drunk, true, 'flags clear only on a full settlement');
  assert.deepEqual(before, { health: 50, drunk: true }, 'the input state is not touched');

  const broke = treat({ health: 50 }, 0);
  assert.equal(broke.ok, false);
  assert.equal(broke.health, 50);
  assert.equal(treat({ health: 100 }, 0).ok, true, 'a clean bill costs nothing');
});

test('the same seed and day offer the same shift; another day offers another', () => {
  const shape = (job) => JSON.parse(JSON.stringify(job, (k, v) => (k === 'cues' || k === 'lines' || k === 'words' ? undefined : v)));
  for (const make of [fireCallFor, garbageRoundFor, ambulanceRunFor, policeJobFor]) {
    assert.deepEqual(shape(make(42, 7, 0)), shape(make(42, 7, 0)), make.name);
    assert.notDeepEqual(shape(make(42, 7, 0)), shape(make(42, 8, 0)), `${make.name} varies by day`);
  }
  const round = garbageRoundFor(42, 7, 0);
  assert.equal(round.stops.length, PAY.garbage.stops);
  assert.equal(new Set(round.stops.map((s) => s.name)).size, PAY.garbage.stops, 'no stop is named twice');
  for (const s of round.stops) assert.ok(Math.hypot(s.x - round.depot.x, s.z - round.depot.z) <= 521);
  const fire = fireCallFor(42, 7, 1);
  assert.ok(fire.intensity >= 0.3 && fire.intensity <= 0.65);
  assert.ok(['recover', 'escort', 'tipoff'].includes(policeJobFor(42, 7, 2).jobKind));
});

test('one completion of each kind per day, three starts at most: work, not a money printer', () => {
  const s = new Services(9);
  assert.equal(s.canOffer('fire', 3).ok, true);
  assert.equal(s.canOffer('nonsense', 3).ok, false);
  const job = s.offer('fire', 3, 0);
  assert.ok(job.on);
  assert.equal(s.offer('garbage', 3, 0), null, 'one job at a time');
  assert.equal(s.canOffer('garbage', 3).reason, 'already-out');
  s.settle(job.cancel(), 3);
  assert.equal(s.counts.fire, 0, 'a walk-away is not a completion');
  assert.equal(s.canOffer('fire', 3).ok, true, 'but the day is not spent yet');

  const again = s.offer('fire', 3, 0);
  s.settle({ kind: 'fire', ok: true, pay: 700, reason: 'out', t: 60 }, 3);
  assert.equal(again.kind, 'fire');
  assert.equal(s.counts.fire, 1);
  assert.equal(s.earned, 700);
  assert.equal(s.offer('fire', 3, 0), null);
  assert.equal(s.canOffer('fire', 3).reason, 'done-today');
  assert.equal(s.canOffer('fire', 4).ok, true, 'tomorrow the bell rings again');
  assert.equal(s.canOffer('garbage', 3).ok, true, 'other services still have their day');

  const t = new Services(9);
  for (let i = 0; i < DAILY.attempts; i++) t.settle(t.offer('police', 5, 0).cancel(), 5);
  assert.equal(t.offer('police', 5, 0), null);
  assert.equal(t.canOffer('police', 5).reason, 'crew-resting');
  assert.equal(t.canOffer('police', 6).ok, true);
});

test('Lal Basti runs in order, gates on money, items and flags, and pays what it promises', () => {
  const arc = new SlumArc();
  assert.equal(arc.current().id, 'meet-residents');
  assert.equal(arc.done, false);
  assert.deepEqual(arc.upgradesUnlocked(), []);

  let out = arc.advance({ money: 0 });
  assert.equal(out.ok, true);
  assert.equal(out.beat.id, 'meet-residents');
  assert.deepEqual(out.unlocks.map((u) => u.id), ['basti-sign']);
  assert.equal(arc.current().id, 'water-point');

  out = arc.advance({ money: 200 });
  assert.equal(out.ok, false, 'the fittings are not paid for yet');
  assert.equal(out.missing.money, 300);
  assert.equal(arc.current().id, 'water-point', 'a refused advance changes nothing');
  out = arc.advance({ money: 500 });
  assert.equal(out.ok, true);
  assert.equal(out.cost, 500);
  assert.equal(out.reward.money, 300);
  assert.ok(arc.hasUpgrade('water-tank'));

  out = arc.advance({ money: 9999 });
  assert.equal(out.ok, false);
  assert.equal(out.missing.item, 'cable drum');
  out = arc.advance({ items: new Set(['cable drum']) });
  assert.equal(out.ok, true);
  assert.ok(arc.hasUpgrade('lane-lights'));

  assert.equal(arc.advance({}).missing.flag, 'stay-order');
  out = arc.advance({ flags: { 'stay-order': true } });
  assert.equal(out.ok, true);
  assert.equal(out.reward.item, 'stay order copy');

  assert.equal(arc.advance({ money: 799 }).missing.money, 1);
  out = arc.advance({ money: 800 });
  assert.equal(out.ok, true);
  assert.ok(arc.hasUpgrade('painted-walls'));

  out = arc.advance({ flags: ['hall-ready'] });
  assert.equal(out.ok, true);
  assert.equal(out.done, true);
  assert.equal(out.reward.money, 1500);
  assert.equal(arc.current(), null);
  assert.equal(arc.progress, 1);
  assert.deepEqual(arc.upgradesUnlocked().map((u) => u.id), SLUM_UPGRADES.map((u) => u.id), 'every upgrade stands at the end');
  assert.ok(arc.cues.some((c) => c === 'slum-done'));
  assert.equal(arc.advance({ money: 9999 }).ok, false, 'a finished story stays finished');
  assert.equal(arc.paidIn, 1300);
  assert.equal(arc.earned, 300 + 200 + 500 + 1500);
});

test('the beats, the people and the upgrades all belong to the basti and to each other', () => {
  assert.equal(SLUM_BEATS.length, 6);
  const givers = new Set(SLUM_PEOPLE.map((p) => p.name));
  SLUM_BEATS.forEach((beat, i) => {
    assert.equal(beat.after, i === 0 ? null : SLUM_BEATS[i - 1].id, `${beat.id} follows the beat before`);
    assert.ok(givers.has(beat.giver), `${beat.id} is given by a resident`);
    assert.ok(beat.title && beat.objective && beat.lines.length >= 3 && beat.doneLines.length >= 2, beat.id);
    assert.ok(beat.target.x >= SLUM.bounds.x0 && beat.target.x <= SLUM.bounds.x1, beat.id);
    assert.ok(beat.target.z >= SLUM.bounds.z0 && beat.target.z <= SLUM.bounds.z1, beat.id);
    assert.ok(SLUM_UPGRADES.some((u) => u.beat === beat.id), `${beat.id} leaves something standing`);
  });
  for (const u of SLUM_UPGRADES) {
    assert.ok(SLUM_BEATS.some((b) => b.id === u.beat), u.id);
    assert.ok(u.x >= SLUM.bounds.x0 && u.x <= SLUM.bounds.x1 && u.z >= SLUM.bounds.z0 && u.z <= SLUM.bounds.z1, u.id);
  }
  assert.deepEqual(SLUM_PEOPLE.map((p) => p.name), ['Kamla bai', 'Rafiq', 'Imran', 'Dattaram', 'Priya', 'Sunita']);
  for (const p of SLUM_PEOPLE) assert.ok(p.say.length >= 3 && p.x >= SLUM.bounds.x0 && p.x <= SLUM.bounds.x1, p.name);
});

test('the services are staffed by named people standing at their stations', () => {
  for (const kind of Object.keys(SERVICE_SITES)) {
    assert.ok(SERVICE_NPCS.some((n) => n.service === kind), `${kind} has staff`);
  }
  assert.equal(new Set(SERVICE_NPCS.map((n) => n.id)).size, SERVICE_NPCS.length);
  for (const n of SERVICE_NPCS) {
    const site = SERVICE_SITES[n.service][n.site];
    assert.ok(site, n.id);
    assert.ok(Math.hypot(n.x - site.x, n.z - site.z) < 12, `${n.name} stands at their station`);
    assert.ok(n.say.length >= 2 && n.say.length <= 3, n.name);
    assert.ok(n.role.startsWith('service_'), n.id);
  }
  assert.deepEqual(SERVICE_SITES.police, [{ x: 370, z: -36 }, { x: 2900.4, z: -1334.8 }, { x: 3341.6, z: -2230.6 }]);
  assert.deepEqual(SERVICE_SITES.garbage, [{ x: 2857.9, z: -1308.1 }]);
});

test('progress, cooldowns and the arc survive a save; old saves load as a fresh city', () => {
  const s = new Services(123);
  s.settle(s.offer('garbage', 10, 0).cancel(), 10);
  const job = s.offer('ambulance', 10, 1);
  s.settle({ kind: 'ambulance', ok: true, pay: 900, reason: 'delivered', t: 200 }, 10);
  assert.equal(job.kind, 'ambulance');
  s.recordTreatment(210);
  s.recordFine(150);
  s.arc.advance({});
  s.arc.advance({ money: 500 });

  const back = new Services(1).restore(JSON.parse(JSON.stringify(s.serialize())));
  assert.deepEqual(back.serialize(), s.serialize());
  assert.equal(back.seed, 123);
  assert.equal(back.counts.ambulance, 1);
  assert.equal(back.counts.treatments, 1);
  assert.equal(back.finesPaid, 150);
  assert.equal(back.canOffer('ambulance', 10).reason, 'done-today', 'the cooldown is kept');
  assert.equal(back.arc.current().id, 'lights-and-lanes');
  assert.ok(back.arc.hasUpgrade('water-tank'));
  assert.deepEqual(back.save(), s.save(), 'save/load aliases agree');

  const old = new Services(7).restore(undefined);
  assert.deepEqual(old.serialize(), new Services(7).serialize(), 'a pre-phase-15 save is a fresh city');
  const bent = new Services(7).restore({ counts: { fire: -3, garbage: 'many' }, earned: 'lots', arc: { step: 99 }, lastDoneDay: { fire: 'soon' } });
  assert.equal(bent.counts.fire, 0);
  assert.equal(bent.counts.garbage, 0);
  assert.equal(bent.earned, 0);
  assert.equal(bent.arc.done, true, 'an over-long arc step clamps to finished');
  assert.equal(bent.canOffer('fire', 1).ok, true);
  assert.equal(Services.good(undefined), false);
  assert.equal(Services.good(s.serialize()), true);
  assert.equal(Services.good({ earned: 'lots' }), false);

  const arcOnly = new SlumArc().restore(JSON.parse(JSON.stringify(s.arc.serialize())));
  assert.equal(arcOnly.step, 2);
  assert.equal(new SlumArc().restore(null).step, 0);
});

// ------------------------------------------------------------------ the drawn city agrees with the rules
import { SERVICE_POINTS, SERVICE_POSTS, auditServices, serviceCounts } from '../src/world/services-plan.js';
import { ROLES } from '../src/world/roles.js';
import { LEGEND } from '../src/ui/legend.js';

test('service dressing is placed clear of roads and doors, at every site', () => {
  assert.deepEqual(auditServices(), []);
  const c = serviceCounts();
  assert.equal(c.sites, 11);
  assert.ok(c.props > 300 && c.posts >= 35 && c.points >= 30, JSON.stringify(c)); // the crews of the stations with an inside are in civic-build.js
  assert.deepEqual(c.upgrades.map((n) => n > 0), [true, true, true, false, true, true]); // stage 3: the notice board already stands
});

test('every service post is a real role and every point is labelled', () => {
  for (const p of SERVICE_POSTS) assert.ok(ROLES[p.role], `role ${p.role}`);
  for (const q of SERVICE_POINTS) assert.ok(q.label && q.radius > 0, q.id);
  const kinds = new Set(SERVICE_POINTS.map((q) => q.kind));
  for (const k of ['desk', 'board', 'bell', 'reception', 'depot', 'slum-chai']) assert.ok(kinds.has(k), k);
});

test('the map knows Lal Basti and the four services', () => {
  const kinds = LEGEND.map((q) => q.kind);
  for (const k of ['police', 'hospital', 'fire', 'waste', 'basti']) assert.ok(kinds.includes(k), k);
  const basti = LEGEND.find((q) => q.kind === 'basti');
  assert.ok(Math.abs(basti.spots[0].x - 3030) < 200 && Math.abs(basti.spots[0].z + 1580) < 200);
});

test('every call, patient, bin and board job is on dry ground where a road goes, and no two bins share a place', () => {
  const wet = (q) => wetAt(q.x, q.z) > groundHeight(q.x, q.z), near = (q, r) => nearest(q)[1] <= r;
  for (let day = 0; day < 40; day++) {
    for (let s = 0; s < 3; s++) {
      const f = fireCallFor(15, day, s), a = ambulanceRunFor(15, day, s).pickup, p = policeJobFor(15, day, s).target;
      assert.ok(!wet(f) && near(f, 18), `fire, day ${day} at ${s}: ${f.x}, ${f.z}`);
      assert.ok(!wet(a) && near(a, 3), `patient, day ${day} at ${s}: ${a.x}, ${a.z}`);
      assert.ok(!wet(p) && near(p, 3), `board, day ${day} at ${s}: ${p.x}, ${p.z}`);
    }
    const stops = garbageRoundFor(15, day, 0).stops;
    for (const [i, q] of stops.entries()) { assert.ok(!wet(q) && near(q, 3), `bins, day ${day}: ${q.x}, ${q.z}`); assert.ok(stops.every((o, k) => k === i || Math.hypot(o.x - q.x, o.z - q.z) > 20)); }
  }
});

test('what he carries for the basti and the papers that were stamped are kept in the save', () => {
  const a = new Services(); a.items.add('cable drum'); a.flags.add('stay-order');
  const b = new Services(); b.load(JSON.parse(JSON.stringify(a.save()))); assert.ok(b.items.has('cable drum') && b.flags.has('stay-order'));
  b.load(undefined); assert.equal(b.items.size + b.flags.size, 0, 'an older save starts with empty hands');
});
