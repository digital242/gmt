# Where the work stands: complete (31 December 2026, v1.0.0)

Phase 16 is done: the ending film, sixteen keepsakes, a graphics upgrade
(tiered god-rays/grade, soft-edged shadows, water caustics, environment
re-bakes; path tracing approximated, see docs/changes/CHANGES-phase16.md), a last
polish, and a headless play-through. Every phase in docs/MASTER-PROMPT.md
is finished. The game is completable and stays playable after the ending.

Honest wishlist, if work ever resumes: the player's visual pass on the
ending camera, keepsake placement and graphics tiers on a real GPU;
unique props per keepsake; acted ending scenes; recordings for new lines;
less boxy building silhouettes; tunnel/neon screenshot framing.

# Phase 15 (31 December 2026, v0.7.0)
Done: the city's services and Lal Basti. Pure logic in src/story/services.js
(fire/garbage/ambulance/police jobs, treatment, fines, the six-beat basti arc,
daily cooldowns), dressing and posts in src/world/services-plan.js (391 props,
51 posts, 34 interaction points across 11 sites), drawn by
src/world/services-view.js with distance/detail gating and beat-by-beat slum
upgrades; main.js owns prompts, money, job vehicles (damkal/ambulance/wagon
guests) and the hose. Save state rides in the chronicle as an optional
`services` field, so old saves still load. Tests: tests/phase15.test.mjs.
See docs/changes/CHANGES-phase15.md. Next: phase 16 (Easter eggs, the ending film, a last
polish and a full play-through).

# Phase 13 (31 December 2026, v0.6.0)
Done: bike dashboard (src/vehicles/bike-dash.js, values mapped in src/story/adventure.js),
the Baagh Riders' camp on Baagh Pahad (posts in land-build.js, talk roles in roles.js),
the three-heat dirt tournament on the Morgaon track, the hairpin zipline, the port
bungee tower and paragliding off the high shoulder. Pure logic and physics live in
src/story/adventure.js, places in src/world/adventure-plan.js, structures in
src/world/adventure-view.js; main.js owns prompts, money, bodies and cameras. Save
state rides in the chronicle as an optional `adventure` field, so old saves still load.
Tests: tests/phase13.test.mjs. See docs/changes/CHANGES-phase13.md. Next: phases 15 and 16.

# Surroundings pass (31 December 2026, v0.5.0)
Done: the six places from the brief below — neon street (Club Raat Rani highway), tunnel
(new: bored through the Baagh Pahad shoulder, pass road s 2240-2360, there was no surface
tunnel before), mountain pass, desert road (Far Shore road to the base gate), port, night
circuit. Static detail is chunk-streamed (src/world/surroundings-plan.js placements,
surroundings-build.js drawing, hooked into buildLand); the moving/reactive layer is
surroundings-view.js, pooled sprites, gated by the new `detail` picture setting
(high 1 / medium 0.6 / low 0.25 / phone 0). Tests: tests/surroundings.test.mjs.
See the surroundings section of docs/changes/CHANGES-improved.md. Next: phases 13, 15, 16.

# Improvement pass (31 December 2026)
Feet-slide/stiffness, movement feel, adaptive picture, settings/save robustness: see docs/changes/CHANGES-improved.md.

# Where the work stands (29 December 2026)
Phase 14, first half (airport and flying) is done: src/vehicles/craft.js (physics), craft-shapes.js (models), src/player/chute.js and chute-view.js, src/world/airspace.js (what lies below), airport-build.js (the hall), src/story/skies.js (what he has flown, the round flight), the part "the sky" in main.js. From above: `sky.u.above`, `LandView.paintChart`, `Streamer.near`.
Phase 14, second half (the army) is done too: src/world/base-plan.js (what stands where), base-view.js, src/combat/militia.js (the soldiers), arms-look.js + scripts/blender/arms.py (all weapons), base.py (the base, the tank, armour), src/vehicles/tank.js, src/ui/wheel.js (the rows of machines: FIELD in base-plan.js, drawn many at a time by BaseView until he is close, real in garage.js after that), and the part "the army" in main.js.
The opening scene is src/story/arrival.js (plain numbers) and cabRide in main.js. What breaks: src/world/brittle.js (rules and the falling stick), brittle-view.js (cuts the piece out of its block); anything drawn inside brittle(out, kind, {...}, draw) can be broken.
Faces: src/player/face.js, baked by scripts/blender/face_moves.py from GNM Head v4.0 into public/models/faces.bin; who speaks and in what mood is decided in main.js (faceOf, TONE, feelings). Walk and run: #foot and walk in src/player/rig.js.
Next, as the user asked: the surroundings, to their written brief (depth, street detail, wet ground, neon, sky, things that react to the car), in six places: neon street, tunnel, mountain pass, desert road, port, night circuit. Then phases 13, 15, 16.

# Where the work stands (28 December 2026)
The game is now called Return to Redline (logo from the user, public/pictures/logo.webp; music public/sounds/theme.mp3, also theirs). New story src/story/saga.js, businesses trade.js, garage tune.js + vehicles/custom.js + ui/workshop.js, first screen ui/front.js. Old chapters only behind ?old. Race: src/story/grand-prix.js, world/circuit-build.js, main.js raceDay; petrol: vehicles/fuel.js, world/petrol-*.js; telephone: core/lite.js, player/lighten.js, quality 'phone'. On the page, eight models of the old chapters are left out to stay under 512 files. Still to do here: building shapes less like boxes; recordings for the new lines; the 3D files are not served to visitors of a public link.

Before that: phase 12 was not closed yet. The page (artifact, version 1798134348-b35b) has this build; not uploaded: the 12 `rich_*` models (nothing uses them yet) and extras that changed only in shading (veer_guard*, wear_*, bare*, rane*, kesari, asha, meera ...).
Left to do, in order:
1. The circuit: island, lap (src/world/circuit-plan.js) and a plain tar road (RaceView.road) are there; still needs walls, pits, stands, gantry, collision, and a race against cars. Billu’s bike race follows the lap.
2. The twelve (`rich_*` in scripts/cast.mjs, faces from scripts/faces.py): put them in the world with their cars (clubs and hotel at night, paddock), and make them the rivals, five at a time.
3. Ranking, progress and lap on the driver's screen, only during races.
4. Six petrol pumps, and fuel.
5. README and dialogue documents. (All 38 browser checks, csp and 246 unit tests pass as of this commit.)

## Done on 27 December 2026
Car cabins with a camera behind the wheel (C), a badge for every car, people and drivers who watch the road, no police for hitting somebody with a vehicle, bail of Rs 50 or 30 seconds, a siren only when a police car is coming for him, and four machines after the second mission: Kalki, Jambavan, Sheshnag, Makara (scripts/blender/stealth.py, src/vehicles/yacht.js, src/world/jetty.js).
