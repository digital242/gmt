# Return to Redline — Phase 13 (31 December 2026, v0.6.0)

The mountain sports: a dashboard on the bikes, the rider group on Baagh Pahad, an
off-road tournament, ziplining, bungee jumping and paragliding. Fuel was already
done in Phase 12, so the dashboard reads the existing tank rather than adding a
second one. Everything is free-play accessible in the adult era and does not gate
or rewrite saga steps; the riders only talk about Viraj, Rahim and the mountain.

## What was built

### Bike dashboard
- A physical instrument cluster parented to each bike's steering fork, so it turns
  with the bars. It shows in the helmet, tank and low cameras and is hidden in the
  behind camera.
- Live speed, rev bar with nominal RPM, gear (including N and R), trip distance,
  fuel percentage/bar where the bike uses petrol, redline lamp and low-fuel lamp.
- One 256×128 canvas, repainted at 12 Hz and only when the displayed values change.
  Value mapping is pure and tested (`dashValues` in `src/story/adventure.js`); the
  view is `src/vehicles/bike-dash.js`.

### The Baagh Riders
- Camp in the flat hollow below the cairn at **(-165, -3020), y 163.1**: tents,
  fire, crates, signs, prayer-flag colours and four parked dirt bikes.
- Five named riders with talk roles and three lines each: **Jassi** (host and
  tournament), **Mehar** (paragliding), **Tinku** (zipline), **Sardar ji** (elder,
  dirt-bike and bungee advice) and **Pinky** (holds the final heat). First arrival
  at camp introduces the group; after that they are ordinary talkable posts.
- Operators at the zipline, bungee tower and dirt track also have talk lines.
- Map legend kind **The mountain sports** marks camp, paraglider launch, zipline
  and bungee; the side-mission list tracks riders, tournament, zipline, bungee and
  paragliding with counts and progress.

### Off-road tournament
- Dirt track west of Morgaon, start **(60, -1700)**. Stop on a two-wheeler at the
  line and press E. Three heats, one 1,648 m lap each, five AI riders plus Viraj
  in grid slot 3. First three go through; heat three stays repeatable after the cup.
- AI riders use the Grand Prix pattern adapted to dirt: arc-length/lateral-offset
  movement over a resampled lap, bend-based pace, mild rubber-banding, overtaking
  offsets, guest bikes and seated rider bodies. Player progress comes from
  `dirtAt()` with wrap handling; wrong-way, lost/off-track and dismount cases end
  or warn cleanly. Ranking HUD reuses `ui.race()`.
- Entry: **Rs 400 / 600 / 900**. Prizes by place:
  heat 1 **3500/2000/1200/600/300/0**, heat 2 **5500/3200/1800/900/400/0**,
  heat 3 **9000/5000/3000/1500/700/0**. First winning heat 3 also pays the
  **Rs 15,000** piston-cup crown, once.
- Headless pacing check, player held at a constant average speed: heat 1 is 4th at
  12 m/s and won at 13.5 m/s; heat 2 is 5th at 13.5 and won at 15; heat 3 is 6th at
  15 and won at 16.5. Real bike feel still needs a human lap.

### Zipline
- Upper tower **(-239.9, -2969.8)**, cable top y 186.4; lower tower
  **(-201.9, -2748.1)**, cable top y 149.1; 3 m sag, **228 m** cable, hairpin to
  hairpin over the pass road. Fee **Rs 350** at the cable man.
- Gravity along the sagging cable, drag, a held brake that slows but cannot strand
  the rider, and an end braking zone. Simulated unbraked: **25.8 s**, top speed
  about **55 km/h**, arrival about **3.1 m/s**. Brake held throughout: **76.0 s**,
  top speed about **11 km/h**, still arrives. Lowest hanging clearance over the
  slope is about **2.3 m** in tests.
- Controls: E to ride, hold Space / gamepad A / touch Jump-Brake to brake, mouse or
  stick to look. Deliberate simplification: no mid-line detach; the harness stays on.

### Bungee
- Scaffold tower on the port quay at **(3646, -600)**, arm and anchor at
  **(3632, 40, -600)** over the water. Fee **Rs 800**. E pays and puts him on the
  platform, E jumps, C before jumping climbs back down with the money returned.
- Cord rest length 18 m, spring and damping, bounce counting, settle detection and
  winch recovery. Simulated from the platform: lowest point **y 5.9** (about 7.5 m
  above the sea at y -1.6), peak about **3.6 g**, two counted bounces, whole jump
  including winch **22.4 s**, ending back at platform height.

### Paragliding
- Mehar at camp takes him to the high launch **(-200, -3140), y 213** for **Rs 600**;
  the offer also works if he climbs to the launch himself. He runs south, the wing
  inflates, and the ground falls away.
- Wing model: steering/bank, speed bar, brakes, stall below 7 m/s with extra sink,
  polar and turn sink, three thermals (camp hollow, south slope, further south),
  flare near the ground, hard/wet landing handling. It joins the existing
  above-world handling, so fog, chart and streaming treat it like other flight.
- Simulated straight flight: **195 s**, up to about **113 m** over the ground,
  landing gently around (-200, -1204). Speed bar: **171 s**, further south.
  Brakes held: stall descent and landing in **27 s**. Still-air glide ratio in tests
  is about **9.5:1** at 10 m/s.
- Controls: A/D or stick to steer, W speed bar, S brakes, hold Space / gamepad A /
  touch Jump-Brake near the ground to flare.

## Architecture and files

- `src/world/adventure-plan.js` — places, thermals and vegetation clearings as
  plain numbers.
- `src/story/adventure.js` — fees/prizes, rider data/dialogue, dashboard mapping,
  `ZipLine`, `Bungee`, `Glider`, dirt-lap resampling, `Tournament`, and the
  `Adventure` save record. Pure logic, no DOM.
- `src/world/adventure-view.js` — distance-gated camp, launch, zipline, bungee,
  track furniture and paraglider wing; collision boxes registered once.
- `src/vehicles/bike-dash.js` — canvas dashboard view.
- `src/main.js` — prompts, money, thrill modes, tournament day, HUD/goal wiring,
  camera and body-pose branches, quality fan-out, debug handle.
- Supporting edits: rider/operator posts and vegetation clearings in
  `src/world/land-build.js`; talk roles in `src/world/roles.js`; parked camp/track
  bikes appended in `src/vehicles/fleet.js`; legend spots in `src/ui/legend.js`;
  side missions in `src/story/missions.js`; optional save field in
  `src/core/chronicle.js`; `para`/`zip`/`bungee` stances in
  `src/player/stances.js`; controls text in `src/ui/ui.js`.

Save compatibility: the chronicle save version was **not** bumped. Phase 13 state
is an optional `adventure` field; old saves load with a fresh rider record, and
bent values are clamped on load. Mid-zipline/bungee/paraglide state is not saved;
being aloft blocks saving until he is back on the ground.

## Performance notes

- New structures are a dedicated distance-gated view rather than more chunk
  geometry: camp/launch/zipline/bungee/track groups only draw near their sites,
  and small dressing follows the existing `detail` picture setting, including the
  adaptive-quality spare step. Phone detail 0 keeps the main structures and drops
  the small dressing.
- Physics is scalar and small: three thermals, five tournament rivals, one cable,
  one cord, one wing. The dashboard repaints at 12 Hz only on change.
- No new models, sounds or pictures were added, so the service-worker shelf name
  was left alone; the changed code ships under new hashed asset names.

## Tests and build

- New `tests/phase13.test.mjs`: **9 tests** covering dashboard mapping, zipline
  time/speed/brake/clearance, bungee stretch/rebound/damping/winch and water
  placement, paraglider launch/glide/stall/thermal/flare/landing, dirt lap and
  grid, heat win/loss pacing, wrong-way/lost behaviour, progression/crown/save
  round trip and old-save defaults, rider/role/legend consistency, and placement
  clearance from roads.
- Full suite: **342 tests, 341 pass, 1 fail**. The one failure is the pre-existing
  flaky timing assertion in `tests/deep.test.mjs` (65.2 ms against its budget under
  full-suite load), the same failure present at the 332/333 baseline. All 9 Phase 13
  tests pass; no regressions.
- `npm run build`: **succeeds** at v0.6.0 (262 modules transformed; models packed
  380 MB to 226 MB; `dist/` 249 MB, 540 files, `index.html` present).

## Not verified

No browser play-test was possible here: Playwright/Chromium are not installed on
this machine. Headless physics, placement, save and build checks pass, but these
need the player's eyes and hands: exact dashboard placement/orientation on each bike,
camp NPC visibility and talk behaviour, tournament feel and difficulty on real bike
physics, zipline/bungee/paraglider cameras and body poses, structure proportions
and density, and touch-control ergonomics.
