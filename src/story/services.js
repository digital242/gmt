// Phase 15: the city's services, and Lal Basti. Fire calls, garbage rounds, ambulance runs, work off the
// thana notice board, treatment at the hospital counter, and a six-beat story in the basti that leaves the
// place visibly better than it was found. Pure logic: no THREE, no DOM, no money of its own. main.js owns
// the body, the vehicles, the prompts and the purse; this module owns the rules and the telling.
//
// INTEGRATION CONTRACT (what main.js must do):
//   const services = new Services(seed);            // seed: any integer, fixed per save for stable offers
//   const job = services.offer(kind, day, site);    // kind: 'fire'|'garbage'|'ambulance'|'police';
//                                                   // day: integer day counter; site: index into the
//                                                   // matching SERVICE_SITES list. Returns a started job,
//                                                   // or null when the day's work is used up (see
//                                                   // services.canOffer(kind, day) for the reason).
//   Every frame while a job is out:  const result = job.update(dt, input);
//     input = { pos: {x, z}, speed: m/s (signed ok), spraying: bool (fire hose held open),
//               water: 0..1 tank level, optional (fire), impact: 0..1 crash severity this frame,
//               0 normally (ambulance), interact: bool, the talk/use key (police) }
//     update returns null while the job runs, and the result object exactly once when it ends:
//     { kind, ok, pay, reason, t, ... }. Pay result.pay into the purse then, and call
//     services.settle(result, day) so counts, earnings and the day's cooldown are recorded.
//     job.cancel() ends a job early and returns the same result shape (garbage keeps its stop money);
//     settle that too. job.goal() gives { head, sub, target: {x, z} } for the HUD and the marker, and
//     job.progress is 0..1. Drain job.cues (sound/world events) and job.lines ([text, seconds] toasts)
//     each frame, as with adventure.js. Cue 'job-done'/'job-failed' carries [cue, kind, pay, reason].
//   Generated positions are proposals on a ring around the station/depot/hospital: main.js may snap
//   job.x/job.z (or a stop's, a pickup's) to a road or doorway before the first update.
//   Treatment is a counter calculation, not a job: treatmentCost(state) quotes, treat(state, money)
//   settles and returns the new { health, drunk, injured } plus what was paid; health is 0..100.
//   Fines: fineFor(stars)/bailFor(stars) quote, payFine(stars, money)/payBail(stars, money) settle
//   without touching the purse; bail is law.js BAIL exactly, a fine paid at the thana is BAIL per star.
//   Lal Basti: services.arc.current() is the beat on offer (null when finished). When the player has
//   done what beat.objective says, call arc.advance({ money, items, flags }) — items/flags may be
//   arrays, Sets or plain objects. It checks beat.gate, and on success returns { ok, beat, cost,
//   reward, unlocks, done }: deduct cost, grant reward.money/reward.item, and build each unlock in
//   the world. arc.upgradesUnlocked() lists every SLUM_UPGRADES entry earned so far, for rebuilding
//   the basti on load. Dialogue for the beat is beat.lines (before) and beat.doneLines (after).
//   Save with services.serialize() (alias save()), restore with services.restore(data) (alias load());
//   undefined or pre-phase-15 saves load as a fresh city. SlumArc serializes on its own too.
import { clamp, makeRng } from '../core/math.js';
import { BAIL } from './law.js';
import { WEB, nearest, reach } from '../vehicles/ways.js';
import { wetAt } from '../world/atlas.js';
import { groundHeight } from '../world/layout.js';

/** Where the work lives. Coordinates as surveyed; the basti is a polygon with a centre to aim markers at. */
export const SERVICE_SITES = {
  police: [{ x: 370, z: -36 }, { x: 2900.4, z: -1334.8 }, { x: 3341.6, z: -2230.6 }],
  hospital: [{ x: 292.3, z: 94.7 }, { x: 4351.1, z: -2716.2 }, { x: 3546.4, z: -1957.3 }],
  fire: [{ x: -654.5, z: -72.1 }, { x: 3396.5, z: -1585.3 }, { x: 2568.9, z: -2184.7 }],
  garbage: [{ x: 2857.9, z: -1308.1 }],
};
export const SLUM = {
  name: 'Lal Basti', centre: { x: 3030, z: -1580 },
  bounds: { x0: 2917, x1: 3152, z0: -1730, z1: -1454 },
};

/** Pay tables, in rupees, set against the known economy (bail 50, mend 100, zipline 350, heats 400-900).
 *  A good shift earns roughly one tournament entry; the daily cooldown below stops it being a money printer. */
export const PAY = {
  fire: { base: 400, perIntensity: 600, speedBonus: 300, damagePenalty: 500, par: 240 },
  garbage: { perStop: 80, bonus: 300, stops: 6 },
  ambulance: { base: 450, careBonus: 350, swiftBonus: 200 },
  police: { recover: 700, escort: 550, tipoff: 400, swiftBonus: 150, par: 600 },
};
export const TREATMENT = { base: 60, perPoint: 3, drunk: 60, injury: 120, cap: 500 };
export const JOB_KINDS = ['fire', 'garbage', 'ambulance', 'police'];
/** One completed job of each kind per day, and at most three starts (failures and walk-aways included). */
export const DAILY = { completions: 1, attempts: 3 };

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const round10 = (n) => Math.round(n / 10) * 10;
const siteAt = (list, i) => list[clamp(Math.floor(i) || 0, 0, list.length - 1)];
/** Deterministic stream for one kind of work on one day at one station: same seed, same shift. */
const rngFor = (kind, seed, day, site) => makeRng((seed | 0) * 31 + JOB_KINDS.indexOf(kind) * 101, (day | 0) * 7 + (site | 0), 15);
const ring = (rng, c, lo, hi) => { const a = rng() * Math.PI * 2, r = rng.range(lo, hi); return { x: Math.round((c.x + Math.sin(a) * r) * 10) / 10, z: Math.round((c.z + Math.cos(a) * r) * 10) / 10 }; };

const wet = (x, z) => wetAt(x, z) > groundHeight(x, z) - 0.3, webs = new Map();
/** Every bit of road that can be driven to from a place, on the ground and dry: worked out once per station. */
function roadsFrom(c) {
  const k = `${c.x},${c.z}`; if (!webs.has(k)) { const { D } = reach(nearest(c)[0], -1, 1600); webs.set(k, WEB.filter((q, i) => D[i] < 1600 && Math.abs(q.y - groundHeight(q.x, q.z)) < 1.2 && !wet(q.x, q.z))); } return webs.get(k);
}
/** A job happens where a road goes: the drivable spot nearest to the one asked for, never in the sea, never too close to the station. */
export function onRoad(c, q, lo = 100) {
  let best = null, d = Infinity; for (const w of roadsFrom(c)) { if (dist(w, c) < lo) continue; const e = dist(w, q); if (e < d) { d = e; best = w; } } return best ? { x: Math.round(best.x * 10) / 10, z: Math.round(best.z * 10) / 10 } : { x: c.x, z: c.z };
}
/** Beside the road rather than on it, so that a fire does not stand in the traffic. */
function beside(c, q, lo) {
  const r = onRoad(c, q, lo), a0 = Math.atan2(q.x - r.x, q.z - r.z); for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), x = r.x + Math.sin(a) * 13, z = r.z + Math.cos(a) * 13; if (!wet(x, z) && !roadsFrom(c).some((w) => Math.hypot(w.x - x, w.z - z) < 9)) return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }; } return r;
}

// ------------------------------------------------------------------ the shared job shape
class Job {
  constructor(kind) { this.kind = kind; this.state = 'idle'; this.t = 0; this.cues = []; this.lines = []; this.words = []; this.result = null; this.reported = false; }
  get on() { return this.state === 'active'; }
  get progress() { return 0; }
  start() { if (this.state === 'idle') { this.state = 'active'; this.open?.(); } return this; }
  /** Walk away. Garbage keeps the money for stops already done; the rest pay nothing for half a job. */
  cancel(reason = 'cancelled') {
    if (this.result) return this.result;
    const pay = this.state === 'active' ? (this.partialPay?.() ?? 0) : 0;
    this.finish(false, pay, reason);
    this.reported = true;
    return this.result;
  }
  finish(ok, pay, reason, extra = {}) {
    if (this.result) return this.result;
    this.state = ok ? 'done' : reason === 'cancelled' ? 'cancelled' : 'failed';
    this.result = { kind: this.kind, ok, pay: Math.max(0, Math.round(pay)), reason, t: Math.round(this.t * 10) / 10, ...extra };
    this.cues.push([ok ? 'job-done' : 'job-failed', this.kind, this.result.pay, reason]);
    return this.result;
  }
  /** update() hands the result out once, on the frame the job ends, so main.js can pay without double-paying. */
  take() { if (this.result && !this.reported) { this.reported = true; return this.result; } return null; }
  goal() { return null; }
}

// ------------------------------------------------------------------ fire
export function firePay({ initial = 0.45, peak = initial, t = 0 } = {}) {
  const p = PAY.fire;
  const raw = p.base + p.perIntensity * clamp(initial, 0, 1)
    + p.speedBonus * clamp(1 - t / p.par, 0, 1)
    - p.damagePenalty * Math.max(0, peak - initial);
  return Math.max(round10(p.base / 2), round10(raw));
}

export class FireCall extends Job {
  /** at: where it burns. intensity 0..1 at the moment the bell rings. */
  constructor({ x = 0, z = 0, intensity = 0.45, what = 'a godown roof' } = {}) {
    super('fire');
    this.x = x; this.z = z; this.what = what;
    this.initial = clamp(intensity, 0.05, 0.95); this.intensity = this.initial; this.peak = this.initial;
    this.dousing = false; this.saidDry = false;
  }
  open() { this.cues.push('fire-bell'); this.lines.push([`Fire call: ${this.what}. Get water on it before it takes the whole place`, 5]); }
  get progress() { return clamp(1 - this.intensity / Math.max(this.peak, 0.01), 0, 1); }
  goal() { return { head: 'Fire call', sub: this.intensity > 0.66 ? 'It is winning. Hose on it, now' : this.intensity > 0.3 ? 'Hold the hose on the flames' : 'Nearly out. Keep the water coming', target: { x: this.x, z: this.z } }; }
  /** input: { pos, spraying, water? }. The hose reaches 28 m and bites hardest inside 18 m. */
  update(dt, input = {}) {
    if (!this.on) return this.take();
    this.t += dt;
    const d = input.pos ? dist(input.pos, this) : Infinity;
    const reach = d <= 18 ? 1 : d >= 28 ? 0 : 1 - (d - 18) / 10;
    const water = input.water === undefined ? 1 : clamp(input.water, 0, 1);
    this.dousing = !!input.spraying && reach > 0 && water > 0;
    if (input.spraying && water <= 0 && !this.saidDry) { this.saidDry = true; this.cues.push('dry'); this.lines.push(['The tank is dry. Refill, or watch it burn', 4]); }
    if (this.dousing) this.intensity -= 0.05 * reach * dt;
    else this.intensity += (0.0025 + 0.004 * this.intensity) * dt; // left alone, a fire feeds itself
    this.peak = Math.max(this.peak, this.intensity);
    if (this.intensity <= 0.02) {
      this.intensity = 0;
      const pay = firePay({ initial: this.initial, peak: this.peak, t: this.t });
      this.lines.push([`Out. What is left of ${this.what} will stand. Rs ${pay}`, 5]);
      this.finish(true, pay, 'out', { peak: Math.round(this.peak * 100) / 100 });
    } else if (this.intensity >= 1) {
      this.intensity = 1;
      this.lines.push([`${this.what[0].toUpperCase()}${this.what.slice(1)} is gone. Nobody was inside; that is the only good part`, 5]);
      this.finish(false, 0, 'burned-out', { peak: 1 });
    }
    return this.take();
  }
}

const FIRE_WHAT = ['a godown roof', 'a tea stall awning', 'a stack of packing crates', 'a scooter shed', 'a kitchen lean-to', 'a pile of festival pandal cloth'];
export function fireCallFor(seed = 15, day = 0, site = 0) {
  const rng = rngFor('fire', seed, day, site), c = siteAt(SERVICE_SITES.fire, site), at = beside(c, ring(rng, c, 220, 650), 180);
  return new FireCall({ ...at, intensity: Math.round(rng.range(0.3, 0.65) * 100) / 100, what: rng.pick(FIRE_WHAT) });
}

// ------------------------------------------------------------------ garbage
export function garbagePay(stopsDone = 0, returned = false) {
  return Math.max(0, Math.floor(stopsDone)) * PAY.garbage.perStop + (returned ? PAY.garbage.bonus : 0);
}
const STOP_NAMES = ['the market corner bins', 'the school gate bins', 'the bus stop bins', 'the clinic lane bins', 'the temple steps bins', 'the workshop row bins', 'the housing colony bins', 'the dhaba back-lane bins'];

export class GarbageRound extends Job {
  /** depot: where the truck starts and must come home to. stops: ordered [{x, z, name}]. */
  constructor({ depot = SERVICE_SITES.garbage[0], stops = [] } = {}) {
    super('garbage');
    this.depot = { x: depot.x, z: depot.z };
    this.stops = stops.map((s) => ({ x: s.x, z: s.z, name: s.name ?? 'the bins', done: false }));
    this.at = 0; this.dwell = 0; this.limit = 900;
  }
  open() { this.cues.push('round-start'); this.lines.push([`${this.stops.length} stops on the round, then back to the depot. Stop by each set of bins and let the crew load`, 5]); }
  get doneStops() { return this.stops.filter((s) => s.done).length; }
  get returning() { return this.at >= this.stops.length; }
  get progress() { return this.stops.length ? this.doneStops / this.stops.length : 1; }
  partialPay() { return garbagePay(this.doneStops, false); }
  goal() {
    if (this.returning) return { head: 'Garbage round', sub: 'All stops done. Bring the truck home to the depot', target: { ...this.depot } };
    const s = this.stops[this.at];
    return { head: `Garbage round ${this.at + 1}/${this.stops.length}`, sub: `Stop by ${s.name} and wait while the crew loads`, target: { x: s.x, z: s.z } };
  }
  /** input: { pos, speed }. A stop needs the truck within 14 m and near-still for 3 s; home needs 18 m and 2 s. */
  update(dt, input = {}) {
    if (!this.on) return this.take();
    this.t += dt;
    if (this.t > this.limit) {
      this.lines.push(['The shift is over and the round is not. The stops you did still pay', 5]);
      this.finish(false, this.partialPay(), 'shift-over', { stops: this.doneStops });
      return this.take();
    }
    const target = this.returning ? this.depot : this.stops[this.at];
    const near = input.pos && dist(input.pos, target) <= (this.returning ? 18 : 14);
    const still = Math.abs(input.speed ?? 0) <= 2.5;
    this.dwell = near && still ? this.dwell + dt : Math.max(0, this.dwell - 2 * dt);
    if (this.returning) {
      if (this.dwell >= 2) {
        const pay = garbagePay(this.doneStops, true);
        this.lines.push([`Round done, truck home, streets the better for it. Rs ${pay}`, 5]);
        this.finish(true, pay, 'round-done', { stops: this.doneStops });
      }
    } else if (this.dwell >= 3) {
      const s = this.stops[this.at];
      s.done = true; this.at++; this.dwell = 0;
      this.cues.push(['stop', this.at, PAY.garbage.perStop]);
      this.lines.push([this.returning ? 'Last bins loaded. Home to the depot' : `${s.name[0].toUpperCase()}${s.name.slice(1)} are clean. Next stop`, 3]);
    }
    return this.take();
  }
}

export function garbageRoundFor(seed = 15, day = 0, site = 0) {
  const rng = rngFor('garbage', seed, day, site), depot = siteAt(SERVICE_SITES.garbage, site);
  const first = rng() * Math.PI * 2, names = [...STOP_NAMES], taken = [];
  const stops = Array.from({ length: PAY.garbage.stops }, (_, i) => {
    // A sweep around the depot, each stop further round than the last, so the route reads as a route.
    const a = first + (i / PAY.garbage.stops) * Math.PI * 2 + rng.range(-0.25, 0.25), r = rng.range(140, 520);
    let at = null; for (let k = 0; k < 8 && !at; k++) { const w = onRoad(depot, { x: depot.x + Math.sin(a + k * 0.5) * r, z: depot.z + Math.cos(a + k * 0.5) * r }); if (!taken.some((q) => dist(q, w) < 40)) at = w; }
    at ??= onRoad(depot, { x: depot.x, z: depot.z }, 100 + i * 45); taken.push(at);
    return { ...at, name: names.splice(Math.floor(rng() * names.length), 1)[0] };
  });
  return new GarbageRound({ depot, stops });
}

// ------------------------------------------------------------------ ambulance
export function ambulancePay({ care = 1, t = 0, par = 300 } = {}) {
  const p = PAY.ambulance;
  return round10(p.base + p.careBonus * clamp(care, 0, 1) + p.swiftBonus * clamp(1 - t / (par * 1.5), 0, 1));
}
const PATIENTS = [
  { name: 'Old Mr. D’Souza', why: 'a dizzy spell at the bus stop' },
  { name: 'Farah from the tailoring shop', why: 'a cut hand that wants stitches' },
  { name: 'Baban the watchman', why: 'a twisted ankle on the night round' },
  { name: 'Mrs. Kamble', why: 'a fever that will not come down' },
  { name: 'Suresh the postman', why: 'a fall off his cycle, pride hurt worst' },
];

export class AmbulanceRun extends Job {
  /** pickup: where the patient waits. hospital: where they are going. care 1 is a gentle ride throughout. */
  constructor({ pickup = { x: 0, z: 0 }, hospital = SERVICE_SITES.hospital[0], patient = PATIENTS[0].name, why = PATIENTS[0].why } = {}) {
    super('ambulance');
    this.pickup = { x: pickup.x, z: pickup.z }; this.hospital = { x: hospital.x, z: hospital.z };
    this.patient = patient; this.why = why;
    this.phase = 'pickup'; this.care = 1; this.dwell = 0; this.limit = 720; this.warned = false;
    this.par = Math.round(dist(this.pickup, this.hospital) / 11) + 60;
  }
  open() { this.cues.push('ambulance-call'); this.lines.push([`${this.patient}, ${this.why}. Pick them up and bring them in gently`, 5]); }
  get progress() { return this.phase === 'deliver' ? 0.5 + 0.5 * clamp(this.t / this.par, 0, 1) : clamp(this.t / this.par, 0, 1) * 0.5; }
  goal() {
    return this.phase === 'pickup'
      ? { head: 'Ambulance', sub: `Pick up ${this.patient}. Stop beside them and let the crew lift`, target: { ...this.pickup } }
      : { head: 'Ambulance', sub: 'To the hospital, steady. Every hard knock is felt in the back', target: { ...this.hospital } };
  }
  /** input: { pos, speed, impact }. impact is this frame's crash severity 0..1; it only counts with a patient aboard. */
  update(dt, input = {}) {
    if (!this.on) return this.take();
    this.t += dt;
    if (this.t > this.limit) {
      this.lines.push(['Too long on the road. Another crew takes over from here', 5]);
      this.finish(false, 0, 'too-slow', { care: Math.round(this.care * 100) / 100 });
      return this.take();
    }
    if (this.phase === 'deliver') {
      const speed = Math.abs(input.speed ?? 0);
      if (input.impact) this.care -= clamp(input.impact, 0, 1) * 0.35;
      if (speed > 22) this.care -= (speed - 22) * 0.002 * dt; // fast is fine; flying is not
      if (this.care < 0.55 && !this.warned) { this.warned = true; this.cues.push('rough'); this.lines.push(['A voice from the back: “Slowly, please. Slowly.”', 4]); }
      if (this.care <= 0.05) {
        this.care = 0;
        this.lines.push(['The crew flags you down and takes the wheel themselves. The patient will be fine; your shift will not', 5]);
        this.finish(false, 0, 'too-rough', { care: 0 });
        return this.take();
      }
    }
    const target = this.phase === 'pickup' ? this.pickup : this.hospital;
    const near = input.pos && dist(input.pos, target) <= (this.phase === 'pickup' ? 12 : 16);
    const still = Math.abs(input.speed ?? 0) <= 2;
    this.dwell = near && still ? this.dwell + dt : Math.max(0, this.dwell - 2 * dt);
    if (this.dwell >= 2) {
      this.dwell = 0;
      if (this.phase === 'pickup') {
        this.phase = 'deliver'; this.cues.push('patient-aboard');
        this.lines.push([`${this.patient} is aboard. Hospital now, and mind the corners`, 4]);
      } else {
        const pay = ambulancePay({ care: this.care, t: this.t, par: this.par });
        this.lines.push([`Delivered, and thanked by name. Rs ${pay}`, 5]);
        this.finish(true, pay, 'delivered', { care: Math.round(this.care * 100) / 100 });
      }
    }
    return this.take();
  }
}

export function ambulanceRunFor(seed = 15, day = 0, site = 0) {
  const rng = rngFor('ambulance', seed, day, site), hospital = siteAt(SERVICE_SITES.hospital, site);
  const who = rng.pick(PATIENTS);
  return new AmbulanceRun({ pickup: onRoad(hospital, ring(rng, hospital, 300, 800), 220), hospital, patient: who.name, why: who.why });
}

// ------------------------------------------------------------------ police work, fines, bail
export function policePay(kind = 'tipoff', t = 0) {
  const p = PAY.police;
  return round10((p[kind] ?? p.tipoff) + p.swiftBonus * clamp(1 - t / (p.par * 1.5), 0, 1));
}
const POLICE_JOBS = {
  recover: { label: 'Recover the stolen scooter', go: 'Find the stolen scooter and secure it', dwell: 3, back: 'Bring it back to the thana yard' },
  escort: { label: 'Escort the witness home', go: 'Meet the witness where they are waiting', dwell: 2, back: 'See them back to the thana steps, at their pace' },
  tipoff: { label: 'Follow up a tip-off', go: 'Go and hear what the tipster has to say', dwell: 2, back: 'Report back at the thana desk' },
};

export class PoliceWork extends Job {
  /** kind: 'recover'|'escort'|'tipoff'. station: the thana whose board it came off; target: where the work is. */
  constructor({ kind = 'tipoff', station = SERVICE_SITES.police[0], target = { x: 0, z: 0 } } = {}) {
    super('police');
    this.jobKind = POLICE_JOBS[kind] ? kind : 'tipoff';
    this.station = { x: station.x, z: station.z }; this.target = { x: target.x, z: target.z };
    this.phase = 'go'; this.dwell = 0; this.lag = 0; this.limit = 900; this.warned = false;
  }
  get label() { return POLICE_JOBS[this.jobKind].label; }
  open() { this.cues.push('board-job'); this.lines.push([`Off the notice board: ${this.label.toLowerCase()}`, 5]); }
  get progress() { return this.phase === 'return' ? 0.6 : 0.2; }
  goal() {
    const j = POLICE_JOBS[this.jobKind];
    return this.phase === 'go'
      ? { head: this.label, sub: j.go, target: { ...this.target } }
      : { head: this.label, sub: j.back, target: { ...this.station } };
  }
  /** input: { pos, speed, interact }. Standing at the mark (or pressing interact there) does the first half;
   *  reporting at the thana does the second. An escort left behind at speed eventually goes home without you. */
  update(dt, input = {}) {
    if (!this.on) return this.take();
    this.t += dt;
    if (this.t > this.limit) {
      this.lines.push(['The desk sergeant has given it to somebody else. The board does not wait', 5]);
      this.finish(false, 0, 'stale', { jobKind: this.jobKind });
      return this.take();
    }
    if (this.phase === 'return' && this.jobKind === 'escort') {
      const speed = Math.abs(input.speed ?? 0);
      this.lag = speed > 15 ? this.lag + dt * (speed - 15) / 10 : Math.max(0, this.lag - 0.5 * dt);
      if (this.lag > 3 && !this.warned) { this.warned = true; this.cues.push('escort-behind'); this.lines.push(['You are leaving your witness behind. Ease off and let them catch up', 4]); }
      if (this.lag >= 12) {
        this.lines.push(['The witness has gone home by bus, safe and unimpressed. The desk hears about it', 5]);
        this.finish(false, 0, 'left-behind', { jobKind: this.jobKind });
        return this.take();
      }
    }
    const mark = this.phase === 'go' ? this.target : this.station;
    const near = input.pos && dist(input.pos, mark) <= 14;
    const settled = Math.abs(input.speed ?? 0) <= 3 || !!input.interact;
    this.dwell = near && settled ? this.dwell + (input.interact ? 99 : dt) : Math.max(0, this.dwell - 2 * dt);
    const need = this.phase === 'go' ? POLICE_JOBS[this.jobKind].dwell : 1;
    if (this.dwell >= need) {
      this.dwell = 0;
      if (this.phase === 'go') {
        this.phase = 'return'; this.cues.push(['police-step', this.jobKind]);
        this.lines.push([this.jobKind === 'recover' ? 'Scooter secured, keys in hand. Back to the thana' : this.jobKind === 'escort' ? 'Witness with you. Back to the thana, gently' : 'Heard, noted, names and all. Back to the desk', 4]);
      } else {
        const pay = policePay(this.jobKind, this.t);
        this.lines.push([`Signed off at the desk. Rs ${pay}, and a nod from the sergeant`, 5]);
        this.finish(true, pay, 'signed-off', { jobKind: this.jobKind });
      }
    }
    return this.take();
  }
}

export function policeJobFor(seed = 15, day = 0, site = 0) {
  const rng = rngFor('police', seed, day, site), station = siteAt(SERVICE_SITES.police, site);
  const kind = rng.pick(['recover', 'escort', 'tipoff']);
  return new PoliceWork({ kind, station, target: onRoad(station, ring(rng, station, 300, 900), 220) });
}

/** Bail is law.js BAIL to the rupee; a fine settled at the thana desk before arrest is that bail per star. */
const starsOf = (stars) => clamp(Math.floor(+stars || 0), 0, 5);
export const bailFor = (stars) => BAIL[starsOf(stars)] ?? 0;
export const fineFor = (stars) => bailFor(stars) * starsOf(stars);
export function payFine(stars, money = 0) {
  const cost = fineFor(stars), purse = Math.max(0, Math.floor(+money || 0)), ok = purse >= cost;
  return { ok, cost, paid: ok ? cost : 0, left: ok ? purse - cost : purse, cleared: ok ? starsOf(stars) : 0 };
}
export function payBail(stars, money = 0) {
  const cost = bailFor(stars), purse = Math.max(0, Math.floor(+money || 0)), ok = purse >= cost;
  return { ok, cost, paid: ok ? cost : 0, left: ok ? purse - cost : purse, freed: ok };
}

// ------------------------------------------------------------------ treatment
/** state: { health 0..100, maxHealth?, drunk?, injured? }. A clean bill costs nothing. */
export function treatmentCost(state = {}) {
  const max = state.maxHealth ?? 100, missing = clamp(max - clamp(+state.health || 0, 0, max), 0, max);
  if (missing <= 0 && !state.drunk && !state.injured) return { cost: 0, missing: 0, full: true };
  const raw = TREATMENT.base + missing * TREATMENT.perPoint + (state.drunk ? TREATMENT.drunk : 0) + (state.injured ? TREATMENT.injury : 0);
  return { cost: Math.min(TREATMENT.cap, round10(raw)), missing: Math.round(missing), full: false };
}
/** Settle at the counter. Full payment restores health and clears drunk/injury; part payment heals in
 *  proportion and clears nothing. Returns the new state; the input is not touched. */
export function treat(state = {}, money = state.money ?? 0) {
  const max = state.maxHealth ?? 100, health = clamp(+state.health || 0, 0, max);
  const { cost, missing } = treatmentCost(state), purse = Math.max(0, Math.floor(+money || 0));
  if (cost === 0) return { ok: true, full: true, cost: 0, paid: 0, left: purse, health: max, drunk: false, injured: false };
  if (purse <= 0) return { ok: false, full: false, cost, paid: 0, left: purse, health, drunk: !!state.drunk, injured: !!state.injured, reason: 'no-money' };
  if (purse >= cost) return { ok: true, full: true, cost, paid: cost, left: purse - cost, health: max, drunk: false, injured: false };
  const healed = Math.round((health + missing * (purse / cost)) * 10) / 10;
  return { ok: true, full: false, cost, paid: purse, left: 0, health: healed, drunk: !!state.drunk, injured: !!state.injured, reason: 'part-paid' };
}

// ------------------------------------------------------------------ the people of the services
const at = (list, i, dx, dz) => ({ x: Math.round((list[i].x + dx) * 10) / 10, z: Math.round((list[i].z + dz) * 10) / 10 });
/** Named staff for main.js/roles to place: { id, name, role, service, site, x, z, say }. */
export const SERVICE_NPCS = [
  { id: 'officer-shinde', name: 'Sergeant Shinde', role: 'service_police', service: 'police', site: 0, ...at(SERVICE_SITES.police, 0, 5, 3),
    say: ['The board by the door. Pick a job, do it clean, come back and sign. That is the whole religion here.',
      'A fine paid at my desk is cheaper than a night in my lock-up. Fifty a star, and we forget your face.',
      'Your father once fixed the thana jeep in the rain and refused the tea money. I have not forgotten. Do not make me.'] },
  { id: 'officer-ansari', name: 'Constable Ansari', role: 'service_police', service: 'police', site: 1, ...at(SERVICE_SITES.police, 1, -5, 4),
    say: ['Notice board work, if you want it. Stolen scooters, witnesses, tip-offs. Nothing glamorous, all of it needed.',
      'Escort means their pace, not yours. Leave a witness behind and the whole thana hears the story by evening.'] },
  { id: 'officer-pawar', name: 'Inspector Pawar', role: 'service_police', service: 'police', site: 2, ...at(SERVICE_SITES.police, 2, 4, -5),
    say: ['This end of the city runs on paper and patience. Bring me either and we will get along.',
      'Stars over your head? Settle the fine here like a citizen, or sit in the cell like a lesson. Your choice, both priced.'] },
  { id: 'fire-kadam', name: 'Captain Kadam', role: 'service_fire', service: 'fire', site: 0, ...at(SERVICE_SITES.fire, 0, 6, 2),
    say: ['When the bell goes, we go. If you are driving the tender, water on the flames early is worth everything after.',
      'A fire left alone feeds itself. Ten minutes of watching is a building gone.'] },
  { id: 'fire-joseph', name: 'Driver Joseph', role: 'service_fire', service: 'fire', site: 1, ...at(SERVICE_SITES.fire, 1, -6, 3),
    say: ['Hose reaches further than you think, but it bites hardest close in. Get near, hold it steady.',
      'Mind the tank. Dry hose, sad faces, Captain Kadam using your full name.'] },
  { id: 'fire-ravi', name: 'Fireman Ravi', role: 'service_fire', service: 'fire', site: 2, ...at(SERVICE_SITES.fire, 2, 5, -4),
    say: ['Most calls are small: a stall awning, a crate stack. Small is good. Keep them small.',
      'Afterwards we roll the hose and somebody makes tea. That part is also the job.'] },
  { id: 'garbage-mangal', name: 'Mangal', role: 'service_garbage', service: 'garbage', site: 0, ...at(SERVICE_SITES.garbage, 0, 6, 4),
    say: ['Six stops, then home. Stop properly by the bins and we load in no time. Rolling slowly past helps nobody.',
      'People notice clean streets the way they notice rain: only when it stops. We keep it raining.'] },
  { id: 'garbage-bhola', name: 'Bhola', role: 'service_garbage', service: 'garbage', site: 0, ...at(SERVICE_SITES.garbage, 0, -5, 6),
    say: ['Market corner is the heavy one. Festival weeks, double. Your back learns the calendar.',
      'Bring the truck home to the depot at the end or the bonus stays with the municipality. Their rule, not mine.'] },
  { id: 'garbage-savitri', name: 'Savitri', role: 'service_garbage', service: 'garbage', site: 0, ...at(SERVICE_SITES.garbage, 0, 2, -6),
    say: ['I have done this round eleven years. The bins move, the streets do not. I could drive it blindfold, but let us not.',
      'One round a day is the shift. After that, even the crows rest.'] },
  { id: 'doctor-rao', name: 'Dr. Rao', role: 'service_hospital', service: 'hospital', site: 0, ...at(SERVICE_SITES.hospital, 0, 5, 4),
    say: ['Sit. Whatever you did, the body keeps the receipt. We settle it here, by the point, like the meter outside.',
      'Ambulance work, if you have a steady foot: pick them up, bring them in gently. The back of that van feels every corner you take.'] },
  { id: 'nurse-grace', name: 'Nurse Grace', role: 'service_hospital', service: 'hospital', site: 1, ...at(SERVICE_SITES.hospital, 1, -5, 3),
    say: ['Treatment first, questions after, bill at the counter. If the purse is short we do what the purse allows.',
      'Drunk and injured together costs extra, because it takes extra. Drink water. It is free and it works.'] },
  { id: 'doctor-mehta', name: 'Dr. Mehta', role: 'service_hospital', service: 'hospital', site: 2, ...at(SERVICE_SITES.hospital, 2, 4, -5),
    say: ['This ward sees the whole city eventually. Try to be one of the ones who walks in, not carried.',
      'A careful ambulance driver is worth two fast ones. Remember that when the road tempts you.'] },
];

// ------------------------------------------------------------------ Lal Basti
/** The residents. Positions inside the basti polygon; say lines are for ordinary talk, beat lines are below. */
export const SLUM_PEOPLE = [
  { id: 'kamla', name: 'Kamla bai', role: 'slum_kamla', what: 'the chai stall', x: 3012, z: -1562,
    say: ['Sit, sit. Tea first. In Lal Basti nobody discusses anything standing up.',
      'Forty years this stall. I know every lane by who owes me for tea, and it is a short list.',
      'The basti is not poor in the ways people think. We are short of water and papers, not of each other.'] },
  { id: 'rafiq', name: 'Rafiq', role: 'slum_rafiq', what: 'plumber', x: 3058, z: -1610,
    say: ['Pipes are honest. Water goes where you tell it, if you tell it properly.',
      'One standpipe for three lanes, and the queue starts before the birds. We can do better with a tank and half a day.',
      'I fix the big buildings all week. Here, the work stays mine.'] },
  { id: 'imran', name: 'Imran', role: 'slum_imran', what: 'electrician', x: 2990, z: -1660,
    say: ['The lanes go dark at seven and the whole basti walks by memory. Memory is a poor lamp.',
      'Give me a cable drum and two ladders and I will string lights the length of the basti. Properly, with fuses.',
      'I learned wiring in my uncle’s shop. He said: current respects only careful people.'] },
  { id: 'dattaram', name: 'Dattaram', role: 'slum_dattaram', what: 'old mill worker', x: 3075, z: -1520,
    say: ['Thirty years at the mill. The whistle set our clocks, and the union set our spines straight.',
      'They call this place a slum on their maps. On ours it has names: this lane, that corner, Kamla’s stall.',
      'Paper is how the city talks to itself. We must learn to answer in paper.'] },
  { id: 'priya', name: 'Priya', role: 'slum_priya', what: 'schoolgirl, keeper of the library corner', x: 3035, z: -1585,
    say: ['I keep the books in a steel trunk so the rain cannot read them first. Forty-one books now.',
      'When the lights come, we can read after dinner. That is the whole plan and it is a good one.',
      'For the mela I am painting the wall by the open ground. Flowers first, then everybody’s names.'] },
  { id: 'sunita', name: 'Sunita', role: 'slum_sunita', what: 'health worker', x: 3062, z: -1572,
    say: ['I do the rounds with the register: babies weighed, mothers checked, old knees looked at.',
      'Clean water close by would do more than half my medicines. Rafiq knows it too.',
      'When the hall opens I want one corner for the clinic mornings. A curtain and a table is enough.'] },
];

/** What visibly changes in the basti, and which beat earns it. main.js builds these when they unlock. */
export const SLUM_UPGRADES = [
  { id: 'basti-sign', name: 'A painted signboard: Lal Basti', beat: 'meet-residents', x: 2932, z: -1580, what: 'A board at the lane mouth with the name in white paint, so the map and the place agree.' },
  { id: 'water-tank', name: 'The water tank and standpipe', beat: 'water-point', x: 3058, z: -1618, what: 'A black tank on a steel frame and a row of taps; the morning queue becomes a short one.' },
  { id: 'lane-lights', name: 'Lights down the lanes', beat: 'lights-and-lanes', x: 2990, z: -1660, what: 'Strung lamps with proper fuses, lane by lane, so the basti walks by light instead of memory.' },
  { id: 'notice-board', name: 'The basti notice board', beat: 'the-notice', x: 3075, z: -1528, what: 'Every paper that concerns the basti, pinned where everyone can read it, with the stay order at the top.' },
  { id: 'painted-walls', name: 'Painted walls and the library corner', beat: 'the-mela', x: 3035, z: -1592, what: 'Flowers and names on the open-ground wall, and Priya’s books out of the trunk onto shelves.' },
  { id: 'community-hall', name: 'The community hall', beat: 'the-hall', x: 3105, z: -1605, what: 'One room with a sign, a clinic corner for Sunita, and a roof that does not argue with the rain.' },
];

/** Six beats, in order. gate is what completing the beat asks of the player: money contributed (deducted
 *  by main.js on advance), an item carried, or a flag main.js sets during the objective. reward is granted
 *  the same way. lines are the giver talking before; doneLines after. */
export const SLUM_BEATS = [
  { id: 'meet-residents', title: 'Tea at Kamla bai’s', giver: 'Kamla bai', after: null, target: { x: 3012, z: -1562 },
    objective: 'Sit at Kamla bai’s chai stall and meet the people of Lal Basti',
    gate: {}, reward: { money: 0, item: null, note: 'Tea, and names to go with the lanes' },
    lines: ['You are Rahim’s boy, from the garage. Sit. The tea is on the house and the questions are mine.',
      'This is Lal Basti. Rafiq there keeps our water honest, Imran keeps the current polite, Dattaram keeps our history, and Priya keeps the books dry.',
      'We manage. But managing is not the same as living well, and you have the look of a man who fixes things. Walk the lanes with us first.'],
    doneLines: ['Good. Now you are not a visitor, you are a neighbour with a motorcycle.',
      'First, water. Talk to Rafiq; he has been drawing the same plan on napkins for a year.'] },
  { id: 'water-point', title: 'Water, close by', giver: 'Rafiq', after: 'meet-residents', target: { x: 3058, z: -1610 },
    objective: 'Help Rafiq put up the tank and standpipe (Rs 500 towards fittings)',
    gate: { money: 500 }, reward: { money: 300, item: null, note: 'The ward fund repays part of the fittings' },
    lines: ['Here is the napkin plan, made proper. Tank on a frame, taps below, queue gone by breakfast.',
      'The ward gives the tank. Fittings, valves, the good pipe: five hundred short. I have put in my labour and my Sunday.',
      'Sunita says clean water near home does half her work for her. She is right; she usually is.'],
    doneLines: ['Turn the tap. Go on. That sound is three lanes sleeping an extra hour.',
      'The ward fund sent three hundred back already. Paper moves fast when it wants to.'] },
  { id: 'lights-and-lanes', title: 'Lights down the lanes', giver: 'Imran', after: 'water-point', target: { x: 2990, z: -1660 },
    objective: 'Bring Imran a cable drum and help string the lane lights',
    gate: { item: 'cable drum' }, reward: { money: 200, item: null, note: 'The lane collection, pressed on you by Kamla bai' },
    lines: ['Water by day, now light by night. I have the lamps, the fuses, two ladders and strong opinions.',
      'What I do not have is cable. One drum, the good copper kind, and this basti glows like a wedding street.',
      'Priya wants to read after dinner. Dattaram wants to see the step he keeps tripping on. Both fair.'],
    doneLines: ['Switch it on. There. Now the lanes have evenings.',
      'Kamla bai collected two hundred from the lanes and will not hear no. Take it; refusing her is a full-time job.'] },
  { id: 'the-notice', title: 'The notice', giver: 'Dattaram', after: 'lights-and-lanes', target: { x: 3075, z: -1520 },
    objective: 'Take the basti’s papers to the thana and the legal-aid desk, and bring back the stay order',
    gate: { flag: 'stay-order' }, reward: { money: 0, item: 'stay order copy', note: 'A copy for your pocket; the original goes on the board' },
    lines: ['A notice came, pasted at the lane mouth. A builder says this land is his to clear. Perhaps his paper is real. Perhaps it is only loud.',
      'In the mill days we learned: answer paper with paper. Our ration cards, our light bills, forty years of names. Sunita has the register.',
      'Take the bundle to the thana and the legal-aid desk. Ask for a hearing and a stay until it is heard. That is all we want: to be heard properly.'],
    doneLines: ['A stay order. Read it aloud, slowly. ... “Until the hearing.” Good. Now we prepare like people with time.',
      'Pin it on the new board where the notice was. Let paper answer paper, in public.'] },
  { id: 'the-mela', title: 'The mela', giver: 'Priya', after: 'the-notice', target: { x: 3035, z: -1585 },
    objective: 'Help Priya paint the open-ground wall and set up the basti mela (Rs 800 towards paint and sweets)',
    gate: { money: 800 }, reward: { money: 500, item: null, note: 'Mela stall takings, shared out by Kamla bai' },
    lines: ['The hearing is coming, so first we celebrate. That is the order of things: a place that can hold a mela is a place, not a problem.',
      'I am painting flowers and everybody’s names on the wall. Paint and sweets cost money; eight hundred, and the stalls will earn some back.',
      'You are in charge of the ladder and the music. Both important. Neither to be dropped.'],
    doneLines: ['Look at the wall. Every name. If the hearing asks who lives here, we can point.',
      'Five hundred from the stalls is yours. Kamla bai counted twice and argued once, so it is correct.'] },
  { id: 'the-hall', title: 'One room of our own', giver: 'Kamla bai', after: 'the-mela', target: { x: 3105, z: -1605 },
    objective: 'Open the community hall: Sunita’s clinic corner, Priya’s shelves, and the sign over the door',
    gate: { flag: 'hall-ready' }, reward: { money: 1500, item: null, note: 'The ward grant for the hall, shared with the man who helped' },
    lines: ['The hearing went our way, the lights are on, the water runs. One thing remains: a room that is ours.',
      'Sunita gets her clinic corner, Priya her shelves, Dattaram his chair by the door where he can supervise the universe.',
      'The ward grant covers the roof and the sign. Help us open it properly, with tea. Everything here begins and ends with tea.'],
    doneLines: ['Lal Basti Community Hall. Read the sign, neighbour. You are part of the address now.',
      'Fifteen hundred from the grant is yours, and a standing invitation. The tea, as always, is on the house.'] },
];

const has = (bag, key) => !key || (bag instanceof Set ? bag.has(key) : Array.isArray(bag) ? bag.includes(key) : !!bag?.[key]);

export class SlumArc {
  constructor() { this.step = 0; this.paidIn = 0; this.earned = 0; this.cues = []; this.lines = []; }
  get done() { return this.step >= SLUM_BEATS.length; }
  get progress() { return this.step / SLUM_BEATS.length; }
  current() { return this.done ? null : SLUM_BEATS[this.step]; }
  /** Upgrades earned by beats already completed, in SLUM_UPGRADES order; rebuild the basti from this on load. */
  upgradesUnlocked() { const doneIds = new Set(SLUM_BEATS.slice(0, this.step).map((b) => b.id)); return SLUM_UPGRADES.filter((u) => doneIds.has(u.beat)); }
  hasUpgrade(id) { return this.upgradesUnlocked().some((u) => u.id === id); }
  /** ctx: { money, items, flags }. Says whether the current beat can complete, and what is missing if not. */
  canAdvance(ctx = {}) {
    const beat = this.current();
    if (!beat) return { ok: false, reason: 'done', beat: null, missing: {} };
    const missing = {};
    if (beat.gate.money && (ctx.money ?? 0) < beat.gate.money) missing.money = beat.gate.money - Math.max(0, ctx.money ?? 0);
    if (beat.gate.item && !has(ctx.items, beat.gate.item)) missing.item = beat.gate.item;
    if (beat.gate.flag && !has(ctx.flags, beat.gate.flag)) missing.flag = beat.gate.flag;
    return { ok: !Object.keys(missing).length, reason: Object.keys(missing).length ? 'gate' : 'ready', beat, missing };
  }
  /** Complete the current beat. On success main.js deducts cost, grants reward and builds unlocks. */
  advance(ctx = {}) {
    const check = this.canAdvance(ctx);
    if (!check.ok) return { ok: false, reason: check.reason, beat: check.beat, missing: check.missing, cost: 0, reward: null, unlocks: [], done: this.done };
    const beat = check.beat, cost = beat.gate.money ?? 0;
    this.step++; this.paidIn += cost; this.earned += beat.reward.money ?? 0;
    const unlocks = SLUM_UPGRADES.filter((u) => u.beat === beat.id);
    this.cues.push(['slum-beat', beat.id], ...unlocks.map((u) => ['slum-upgrade', u.id]));
    if (this.done) this.cues.push('slum-done');
    for (const line of beat.doneLines) this.lines.push([line, 5]);
    return { ok: true, reason: 'advanced', beat, cost, reward: beat.reward, unlocks, done: this.done };
  }
  serialize() { return { step: this.step, paidIn: this.paidIn, earned: this.earned, done: this.done }; }
  restore(data) {
    const n = (k) => clamp(Math.floor(+data?.[k] || 0), 0, 1e6);
    this.step = clamp(n('step'), 0, SLUM_BEATS.length);
    if (data?.done && this.step === 0 && data?.step === undefined) this.step = SLUM_BEATS.length;
    this.paidIn = n('paidIn'); this.earned = n('earned'); this.cues = []; this.lines = [];
    return this;
  }
  save() { return this.serialize(); }
  load(data) { return this.restore(data); }
}

// ------------------------------------------------------------------ the day's work, and what is kept
const MAKERS = { fire: fireCallFor, garbage: garbageRoundFor, ambulance: ambulanceRunFor, police: policeJobFor };

export class Services {
  constructor(seed = 15) {
    this.seed = seed | 0;
    this.counts = { fire: 0, garbage: 0, ambulance: 0, police: 0, treatments: 0 };
    this.earned = 0; this.spent = 0; this.finesPaid = 0;
    this.lastDoneDay = {}; this.attempts = {}; // kind -> { day, n }
    this.activeKind = null; this.activeDay = null;
    this.arc = new SlumArc();
    this.items = new Set(); this.flags = new Set(); // what he carries for the basti, and which papers are stamped
  }
  /** Why a kind of work is or is not on offer today: one completion and three starts per kind per day. */
  canOffer(kind, day = 0) {
    if (!JOB_KINDS.includes(kind)) return { ok: false, reason: 'unknown-kind' };
    if (this.activeKind) return { ok: false, reason: 'already-out', kind: this.activeKind };
    if (this.lastDoneDay[kind] === day) return { ok: false, reason: 'done-today' };
    const a = this.attempts[kind];
    if (a && a.day === day && a.n >= DAILY.attempts) return { ok: false, reason: 'crew-resting' };
    return { ok: true, reason: 'ready' };
  }
  /** Take the day's job of this kind at this station. Started and ready to update, or null (see canOffer). */
  offer(kind, day = 0, site = 0) {
    if (!this.canOffer(kind, day).ok) return null;
    const a = this.attempts[kind];
    this.attempts[kind] = a && a.day === day ? { day, n: a.n + 1 } : { day, n: 1 };
    this.activeKind = kind; this.activeDay = day;
    return MAKERS[kind](this.seed, day, site).start();
  }
  /** Record a finished job's result (from update or cancel): counts, earnings and the day's cooldown. */
  settle(result, day = this.activeDay) {
    if (!result || !JOB_KINDS.includes(result.kind)) return null;
    if (this.activeKind === result.kind) { this.activeKind = null; this.activeDay = null; }
    if (result.ok) { this.counts[result.kind]++; this.lastDoneDay[result.kind] = day; }
    this.earned += Math.max(0, result.pay || 0);
    return result;
  }
  recordTreatment(paid = 0) { this.counts.treatments++; this.spent += Math.max(0, paid || 0); }
  recordFine(paid = 0) { this.finesPaid += Math.max(0, paid || 0); this.spent += Math.max(0, paid || 0); }
  serialize() {
    return { v: 1, seed: this.seed, counts: { ...this.counts }, earned: this.earned, spent: this.spent,
      finesPaid: this.finesPaid, lastDoneDay: { ...this.lastDoneDay },
      attempts: Object.fromEntries(Object.entries(this.attempts).map(([k, a]) => [k, { ...a }])),
      items: [...this.items], flags: [...this.flags], arc: this.arc.serialize() };
  }
  /** Tolerant of undefined and pre-phase-15 saves: anything unrecognised loads as a fresh city. */
  restore(data) {
    const fresh = new Services(Number.isFinite(data?.seed) ? data.seed : this.seed);
    Object.assign(this, fresh);
    if (!data || typeof data !== 'object') return this;
    const n = (v) => clamp(Math.floor(+v || 0), 0, 1e6);
    for (const k of Object.keys(this.counts)) this.counts[k] = n(data.counts?.[k]);
    this.earned = n(data.earned); this.spent = n(data.spent); this.finesPaid = n(data.finesPaid);
    for (const k of JOB_KINDS) {
      if (Number.isFinite(data.lastDoneDay?.[k])) this.lastDoneDay[k] = Math.floor(data.lastDoneDay[k]);
      const a = data.attempts?.[k];
      if (a && Number.isFinite(a.day)) this.attempts[k] = { day: Math.floor(a.day), n: clamp(n(a.n), 0, DAILY.attempts) };
    }
    const words = (v) => new Set(Array.isArray(v) ? v.filter((q) => typeof q === 'string').slice(0, 20) : []);
    this.items = words(data.items); this.flags = words(data.flags);
    this.arc.restore(data.arc);
    return this;
  }
  save() { return this.serialize(); }
  load(data) { return this.restore(data); }
  static good(data) {
    return !!data && typeof data === 'object'
      && [data.earned, data.spent, data.finesPaid].every((v) => v === undefined || (typeof v === 'number' && Number.isFinite(v)))
      && (data.arc === undefined || (typeof data.arc === 'object' && data.arc !== null));
  }
}
