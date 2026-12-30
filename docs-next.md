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
