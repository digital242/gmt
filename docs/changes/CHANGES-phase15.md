# Phase 15 — the city's services and the slum (v0.7.0, 31 December 2026)

The insides and people of the police station, fire brigade, garbage department
and hospital, and a story in the slum — as written in the master prompt. The
airport, base, port, dirt track and now the basti all have things to do in
them; phase 16 (Easter eggs, ending film, last polish) is what remains.

## Where things are

- **Police stations** — Dheradhun (370, -36), Purana Kharghar (2900, -1335),
  Teen Batti (3342, -2231). Inside each: duty desk with ledger/bell/phone,
  lobby notice board and duty roster, wanted board and parade markings in the
  yard, CELLS signs in the lock-up passage. Duty officer behind the desk, a
  yard patrol, a gate policewoman, a seated visitor.
- **Fire brigades** — Dheradhun (-352, 1), Kharghar (3343, -1351), Sagar Nagar
  (2517, -2180). Forecourt dressing (the buildings are solid exteriors): hose
  rack and coils, duty board, bell post, alarm lamp, lockers, hydrant, bay
  markings, muster crew on day/night shifts.
- **Hospitals** — Dheradhun (292, 95), Kharghar general (4001, -2640), Bada
  Bazaar (3546, -1957). Reception desk and sign, pharmacy window with green
  cross, OPD timings board, stretchers and IV stand in the marked ambulance
  bay, waiting benches, wheelchair, oxygen cylinders; reception nurse, doctor
  on patrol, bay nurse, seated patients.
- **Garbage department** — the one depot, Purana Kharghar (2858, -1308). Truck
  bays with markings, weighbridge, office cabin, routes board, bin stacks,
  skip, sacks, handcart, standpipe; clerk, binmen, sweeper, driver.
- **Lal Basti** — the slum polygon x2917–3152, z-1730..-1454, centre
  (3030, -1580). Chai stall, water point and tanker spot, community corner
  with charpais, notice wall, festival string lights; vendor, water queue,
  elders, playing children, sweeper. New map legend kind and side missions.

391 props, 51 NPC posts, 34 interaction points across the 11 sites, all
placement-audited clear of roads and door paths (`auditServices()` in tests).

## What you do, and what it pays

One completed job of each kind per day (a day is 48 minutes), at most three
starts — a good shift, not a money printer. Job vehicles are brought out for
you (damkal, ambulance, depot wagon) and are yours for the job.

- **Duty desk** — pay stars/traffic dues off and clear the book (fine is bail
  per star, Rs 50 a star, plus traffic dues), or talk to Sergeant Shinde /
  Constable Ansari / Inspector Pawar.
- **Notice-board work** — recover a stolen vehicle (Rs 700), escort a witness
  (Rs 550, don't leave them behind), follow a tip-off (Rs 400), plus up to
  Rs 150 swift bonus; report back at the thana.
- **Fire call** — bell rings, alarm lamp flashes, drive the damkal to the
  marker, stop within reach and hold Space (or left click; hold Brake on
  touch) to hold the hose on the flames. The fire grows if left and shrinks
  under water; pay Rs 400 + 600×size + up to 300 for speed, less for damage
  done while you dawdled — typically Rs 700–1,100. Nobody is ever inside.
- **Garbage round** — six stops swept round the depot; stop by each set of
  bins and wait while the crew loads (Rs 80 a stop), then bring the truck
  home for the Rs 300 bonus. Walking away keeps the stop money.
- **Hospital counter** — treatment priced by wounds, drink and injury
  (Rs 60 base + Rs 3 a health point + extras, capped Rs 500), restores health
  and sobers you. Waking there after being beaten is unchanged.
- **Ambulance run** — pick the patient up, deliver them gently: care starts
  perfect and hard knocks/speed with the patient aboard wear it down. Rs 450
  + 350×care + up to 200 swift. If care runs out another crew takes over and
  the patient is fine.

Named staff to talk to at every service (Captain Kadam, Driver Joseph,
Fireman Ravi; Mangal, Bhola, Savitri; Dr Rao, Nurse Grace, Dr Mehta) — their
lines double as the tutorial.

## The Lal Basti story

Six beats, in the game's voice, empire-with-a-heart: **Tea at Kamla bai's**
(the LAL BASTI arch goes up), **Water, close by** with Rafiq (Rs 500 fittings,
Rs 300 back from the ward fund; water tank and standpipe), **Lights down the
lanes** with Imran (fetch a cable drum from the garbage depot, Rs 300; lane
lights), **The notice** with Dattaram (the builder's notice answered with
papers — get them stamped at a duty desk; non-violent, and it works), **The
mela** with Priya (Rs 800 paint and sweets, Rs 500 back; painted walls), and
**One room of our own** (community hall with Sunita's clinic corner, paved
lanes, Rs 1,500 ward grant). Net: Rs 1,300 in, Rs 2,500 out, and the basti
visibly changes beat by beat and stays changed in the save. Children are
never in danger; the threat is paperwork and it is beaten with paperwork.

## How it is built

- `src/story/services.js` — pure logic: job state machines, pay tables,
  treatment/fine maths, daily cooldowns, the arc, named NPC dialogue,
  save/restore tolerant of pre-phase-15 saves.
- `src/world/services-plan.js` — pure placement: props, posts (Citizens
  shape), interaction points, slum upgrades tagged by beat, placement audit.
- `src/world/services-view.js` — one distance-gated group per site, detail
  tiers like adventure-view, pooled hose-spray sprites, alarm lamp, night
  bulbs; no per-frame allocation. Worst case is Lal Basti at ~150 shared-
  geometry meshes; phones (detail 0) lose the small dressing.
- `src/main.js` — prompts in the offer chain, money through works.pay/earn,
  job vehicles as guests, fire rendered through the existing Inferno, goal
  marker through the existing chain, posts yielded to Citizens.
- Save: optional `services` chronicle field (counts, earnings, cooldowns,
  arc step); old saves load fresh, no version bump. Active jobs do not
  survive a reload — finish the shift first.

Scoped down, honestly: hospital/fire/depot interiors don't exist as walkable
rooms (solid exteriors), so reception, ward beds and crew life happen at the
entrance forecourt and ambulance bay; only the thanas are dressed inside.
There is no garbage-truck model, so the round drives the depot wagon. The
hose tank never runs dry in this pass.

## Verification

- `tests/phase15.test.mjs`: 16 tests — job state machines and pay, cooldowns,
  treatment/fines, arc gating/rewards, save round-trip and old-save
  tolerance, placement audit, roles/legend agreement.
- Full suite and production build: see the delivery note for exact counts
  (baseline was 341/342 with one pre-existing flaky timing test).
- No browser play-test was possible on the build machine (no
  Playwright/Chromium): prompt placement, NPC visibility at the Dheradhun
  sites near the origin, hose feel, and basti dressing density need
  the player's eyes.
