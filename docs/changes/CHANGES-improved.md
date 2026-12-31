# Return to Redline — improvement pass (31 December 2026)

A contained pass over the game as shared, in answer to "code my game more better", then
"fix character movements", then the named symptom: **"Feet slide / walking looks stiff."**
No rewrite, no new phase: the same game, moving and behaving better. Everything below is
covered by tests where the logic is pure; `tests/improved.test.mjs` is new.

## Movement (the headline)

### Feet no longer slide — measured, not asserted
The gait was already clever (planted-foot paths, IK legs), but three things made feet slide:

1. **At a sprint the stride was capped.** A planted foot must travel `2A` backwards in
   `s0·T` seconds. At 6.9 m/s that asks for `A ≈ 0.59 m`, but the legs were capped at
   `A = 0.53 m`, so the foot necessarily slid. Now the stride quickens (cadence rises)
   until the stride fits the legs. (`src/player/rig.js`, `walk`)
2. **The stride length jumped while accelerating.** `A` and `T` were computed from the
   instantaneous speed, so every frame of acceleration moved the planted foot's target.
   The gait now follows a smoothed speed for stride shape, while the phase advances by
   the ground actually covered — so the planted foot moves backwards at exactly ground
   speed even mid-acceleration.
3. **The stride always pointed where he faces.** Turning, strafing and backing up dragged
   feet sideways. The stride now points along the actual velocity (`vx`/`vz` passed from
   `src/player/animate.js`), and the feet answer to ground actually covered rather than
   requested speed — pressed against a wall he no longer runs on the spot.

Measured contact-point slide (ball of the foot, ground-relative, mean over stance):

| Situation | Before | After |
| --- | --- | --- |
| Steady walk, 1.6 m/s | 0.03 m/s | 0.03 m/s |
| Steady run, 3.9 m/s | 0.01 m/s | 0.01 m/s |
| Steady sprint, 6.9 m/s | **0.80 m/s** | **0.02 m/s** |
| Accelerating 0 → sprint | **1.15 m/s mean, 6.0 worst** | **0.16 m/s mean, 1.2 worst** |

A regression test asserts stance contact slide stays under 4% of speed at walk/run/sprint
and under 0.35 m/s through an acceleration ramp.

### Less stiff
- A little more hip bob and sway and arm swing at walking pace (the run was already lively).
- Feet now sample the ground where they land, and pitch to its slope, instead of using the
  height under the body's centre — less floating/digging on hills and stairs.
- Setting off blends into the walk pose in 0.12 s instead of 0.24 s, matching how fast he
  accelerates, so the feet don't lag the ground on the first step.

### Turning, air, input
- **Reversals brake harder** (`src/player/controller.js`): pushing opposite to travel plants
  a foot (1.65× deceleration) instead of skating through the turn.
- **Air momentum is kept**: letting go mid-jump no longer brakes against nothing; steering
  in the air still works.
- **Turn caps are rates, not per-frame allowances** (20 rad/s on foot, 12 swimming), so a
  half-turn takes the same time at 30 and 120 fps. Tested.
- **Analogue sticks are shaped** (`shapeStick` in `src/core/input.js`): radial dead zone
  (resting thumbs and drifting pads don't creep; diagonals aren't squared off) plus a gentle
  curve so the first half of travel is for walking. Touch stick had no dead zone at all before.
- **A press is an edge**: pressed buttons were replayed on every physics slice of a frame,
  so at lower frame rates crouch could toggle twice and cancel itself. Presses are now
  consumed by the first slice (`src/main.js`).
- **Losing the window lets go of everything**: blur/hide now clears stick, touch buttons,
  driving pads and pending presses, not just keys — no more coming back to a held sprint.
- The sprint wide view (FOV) now waits until he is actually going fast, not just holding Shift.

Already present and left alone, because they were already right: coyote time, jump buffering,
variable jump height, diagonal normalisation, slope/stair following, climb/swim transitions,
camera wall-sliding and reduced-motion camera calm.

## Performance
- **The picture can come back up.** Adaptive quality stepped down when frames ran over
  19.5 ms but only restored under 13 ms — impossible on an ordinary 60 Hz screen (16.7 ms),
  so one slow patch degraded the game until reload. The logic is now a small tested state
  machine (`src/core/adapt.js`): down after ~0.5 s of slowness, up after ~10 s of headroom
  under 17.4 ms, and single huge frames (hitches, tab returns) are capped so they can't
  poison the average.
- **Window resizing is coalesced** to once per animation frame instead of remaking the
  drawing buffer for every resize event while dragging.
- Gamepad polling no longer allocates an array or scans the buttons twice every frame.

## Robustness / bugs
- **Settings can't break the start.** Kept settings (and `?quality=`/`?outfit=`) were merged
  unchecked: an unknown quality value would crash resizing, a nonsense volume/sensitivity
  would stick. They are now sanitised field by field with fallbacks (`src/core/settings.js`,
  also used by `src/core/lite.js` before anything is fetched).
- **Saves are kept twice.** The whole shelf (auto-save + three slots) lived in one storage
  value; if it was ever unreadable, everything was gone. It is now also written to a spare
  key and read back from there if the main copy is ruined. A readable main copy is always
  trusted, so forgetting a game is never undone by the spare. (`src/core/chronicle.js`)
- **A dropped model fetch no longer loses a person for the visit.** People loads are retried
  once and failures are forgotten so the next request can try again — the bikes already
  worked this way, people didn't. (`src/player/people.js`)
- **If the game script itself fails to load**, both entry paths now say so and offer a
  "Try again" button, instead of one path failing silently. (`src/ui/front.js`)
- **Service worker cache bumped** (`redline 1` → `redline 2`): big files are served
  cache-first, so without a bump, updated models would never reach returning players.
  Bump it again whenever models/sounds/pictures change. (`public/sw.js`)

## Tests
- Baseline as shared: **318 tests, 317 pass, 1 fail** — `tests/deep.test.mjs` "it is all
  there…", a chunk-building time assertion (62.5 ms against a 60 ms budget). Re-run on its
  own it passes (9/9): it is a timing threshold that flakes on a busy machine, not a bug
  found in the game. It was left as written rather than weakened.
- New: `tests/improved.test.mjs` (9 tests: reversal braking, air momentum, turn-rate frame
  independence, diagonal speed, stick shaping, gait slide at three speeds plus acceleration,
  settings sanitising, save spare-copy recovery, adaptive picture recovery on 60 Hz).
- Final full-suite and build results are recorded at the end of this file once run.

## Known remaining issues (found, not safely fixable in this pass)
- **Slope speed**: uphill and downhill cost the same as flat. Fixing it properly needs a
  ground-normal in the controller, which every NPC shares; worth doing, but not blind.
- **Foot locking is still procedural**, not world-locked IK: during hard collisions and
  shoves the feet can still skate briefly. The measured steady/acceleration cases are fixed.
- **Camera is rigidly attached** horizontally (only height is smoothed). A little positional
  smoothing would soften collision jitter, but risks motion sickness and wall clipping;
  it wants play-testing on a real screen, which this pass could not do.
- **The deep-test timing threshold** (above) will keep flaking on slow machines.
- Nothing here was play-tested by a human: movement numbers are measured in tests, but
  whether the new turn/reversal feel is *right* is the player's call on his own machine.

## Running it
As before: `npm install`, then `npm run dev` (Node 20.19+). `npm test` runs the unit
suite; `npm run build` writes `dist/` (models are meshopt-packed by `scripts/pack.mjs`).

## Final results (this pass)
- Full unit suite: **327 tests, 326 pass, 1 fail** — the same pre-existing deep-chunk
  timing assertion (66.2 ms against 60 ms under full-suite load; passes alone, 9/9).
  All 9 new tests pass; no regressions against the 317/318 baseline.
- `npm run build`: **succeeds** (~15 s; models packed 380 MB → 226 MB; `dist/` 249 MB).
- Browser play-test (`npm run test:browser`) could **not** be run here: Playwright and a
  Chromium binary are not installed on this machine. The built page's referenced files
  were checked to exist, but in-browser behaviour is unverified in this pass.

## Surroundings pass (v0.5.0, same day)

The six places from the written brief in docs-next.md — depth, street detail, wet ground,
neon, sky, things that react to the car. 657 props in all, placed deterministically by
`src/world/surroundings-plan.js` (pure numbers; the lane test walks every one), drawn by
`src/world/surroundings-build.js` into the chunk batches (so they stream, cull at the
detail distance and dispose with the street), and animated by
`src/world/surroundings-view.js` (a fixed pool of 176 sprites + 9 instanced gulls,
nothing allocated per frame).

- **Neon street** — the highway outside Club Raat Rani (3103, -2869), 77 props: neon sign
  blades both pavements (one in seven faulty and buzzing, in the view), light spill pooled
  on the pavement, steam vents, bulb wires strung across the street, puddles in the slow
  lane, bollards a car can shear off. Wet spray off the car when it rains.
- **Tunnel** — there was no surface tunnel in the game, so one is bored through the
  shoulder of Baagh Pahad over the pass road (s 2240-2360, centre -168, -2924): 21 arch
  ribs, crown light strip, guide lights that ripple and haze that thickens as the car
  comes through, drip-line puddles, stone portals signed BAAGH PAHAD. Crown 7.5 m,
  5.4 m over the edge of the tar, walls 2.5 m clear of it.
- **Mountain pass** — Baagh Pahad hairpins (peak -190, -3080), 157 props: reflector posts
  on the drop side only, rockfall on the hill side, chevron boards where the road folds,
  mist banks in the folds, windswept pines, summit cairn with prayer flags. Dust wake
  off the car on dry days.
- **Desert road** — the Far Shore road south to the base gate (4871, -500..-1014, gate
  stub to 4945, -1003), 65 props: scrub, cracked-earth plates, mirage sheen on the tar,
  red-topped markers, and a dust devil that wanders beside the road. Dust wake.
- **Port** — the quay round the cranes (3700, -640), 90 props: bollards, rope coils,
  sodium lamps with pooled light, crates and barrels a car can scatter, quay puddles,
  foam at the water's edge, nine gulls circling the cranes.
- **Night circuit** — Kharghar Circuit, 189 props round the whole 3.7 km lap: 80
  floodlight masts outside the wall with night glow, red-white apex kerbs where the lap
  bends hardest, tyre stacks, wet sheen on the racing line, gantry glow over the start.

Performance: static detail merges into the existing per-chunk material batches (a handful
of extra draw calls in chunks that contain a place, none elsewhere) and inherits the
streamer's detail culling (95 m on High, ~59 m on phone). The moving layer is gated by a
new `detail` picture setting — high 1, medium 0.6, low 0.25, phone 0 — thinned evenly by
seed, and is also an adaptive-quality spare. Measured headlessly at each place on High:
at most 29 sprites visible at once (neon street), 21 in the tunnel, 22 at the port,
9 floodlight glows at the circuit start, 7 for the dust devil, 3 mist banks at the summit.

Tests: `tests/surroundings.test.mjs` (6 tests: counts per place, nothing solid in a lane
checked against the road graph and the lap, deterministic chunking, tunnel clearance,
tier gating, clean chunk geometry with breakables). Full suite 332/333 — the one failure
is the same pre-existing deep.test.mjs timing assertion (80.8 ms under full-suite load;
9/9 when run alone). `npm run build` succeeds; dist is 249 MB.

Not verified: no browser play-test (no Playwright/Chromium on this machine), so how the
six places actually look and feel — tunnel proportions, neon density, mist weight — is
for the player's eyes on his PC. Deliberately scoped out: real light sources for the new
glow (faked with additive sprites and the existing lamp pools, like the rest of the
game), and a second neon street at Club Neelam.
