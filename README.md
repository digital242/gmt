# NEECHE: The City Below

A third-person, story-driven open world, built in phases on one persistent city.

**This is phase 3.** Phase 1 built the streaming world, one open district (Suryapur), baby and adult movement, the camera and the Inter Bold interface. Phase 2 added climbing, crouching, swimming, one car (the Maharani) and one motorbike (the Bijlee). Phase 3 adds hand-to-hand and lathi combat, Rane's men at five street posts, and Tara, who hires you, follows, rides, climbs and fights beside you. Later phases have not been started.

## Engine

[Three.js](https://threejs.org) 0.188 (WebGL 2) with plain JavaScript modules, built with Vite. It runs in a desktop or phone browser with nothing to install for players.

## Run it

Needs Node 20.19 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints. `npm run build` writes the finished game to `dist`, and `npm run preview` serves that build. It must be served; opening `index.html` from the disk does not work.

## Controls

| Action | Keyboard and mouse | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD or arrows | Left stick | Left half of the screen |
| Look | Mouse | Right stick | Right half of the screen |
| Zoom | Wheel | | |
| Sprint; as a baby, stand and toddle | Shift | RT or L3 | Run |
| Jump, hold for higher; as a baby, haul over a kerb | Space | A | Jump |
| Climb | Face a wall and press Space, then keep W held | A, then left stick up | Jump, then push up |
| While hanging: shuffle, let go, leap away | A and D, C or S, S with Space | Left stick, B, back with A | Push sideways, Crouch, back with Jump |
| Crouch, on or off | C | B | Crouch |
| Dive while swimming | Hold C | Hold B | Hold Crouch |
| Use: car, motorbike, engine, ledger, dropped lathi | E | X | the gold button |
| Strike, three in a row | Left click or J | X | Hit |
| Heavy blow, goes through a guard | F or K | Y | Heavy |
| Guard; raised just in time it parries | Hold right click or L | LB | Guard |
| Dodge, while enemies are near | Space (hold Shift to jump instead) | A | Dodge |
| Take a man down from behind | Crouch behind him, then E | B, then X | Crouch, then the gold button |
| Lock on | R, Tab or middle click | RB | |
| Drive: go, then brake and reverse | W, S | RT, LT | Push up, pull down |
| Drive: steer | A, D | Left stick | Push sideways |
| Drive: handbrake | Space | A | Brake |
| Walk or run | Q | | |
| Change age, baby or grown (preview) | T | | |
| Switch between Veer and Tara, once she has hired you | V | D-pad up | |
| Show world streaming | F3 or ` | | |
| Pause, controls and settings | Esc, P, H or F1 | Start | II |

T is there for testing. The story change happens by itself at the stepwell gate.

## Play test, about fifteen minutes

1. **Start.** The title sits over the live city. Press W: the camera comes down to the baby without a cut.
2. **The change.** Crawl to the stepwell gate, following the lullaby, or press T to skip ahead. The same street ages 24 years around the player, and control returns at once.
3. **Climb.** Face a house, press Space, and keep W held. Veer goes from sill to ledge to roof. Try A and D while hanging, and C to let go. Shops with cloth awnings and the city wall cannot be climbed.
4. **Crouch.** The narrow lanes that cut through the blocks east and west of the square have low stone gates. Walking stops at them; press C to go under.
5. **Swim.** The bathing tank is just west of the stepwell, around the small domed pavilion. Walk down its steps, swim, and hold C to dive. Find the drowned arch in the north wall. Climb out over any edge.
6. **Tara.** Walk towards the car outside Iqbal Motor Garage, on the street south-east of the stepwell, coming down the street from the north. She drives at you and brakes short. Press E at the car to mend the engine. She hires you and comes along.
7. **Car.** Stand beside the Maharani and press E. Tara gets in too. Drive to a city gate and back. People step aside, and the car slows for anyone in front.
8. **Motorbike.** The Bijlee stands outside the garage. Tara rides behind you. It leans into corners and can ride down the stepwell stairs, which posts keep the car out of.
9. **First fight.** Follow the goal to the south bazaar, where two men in red waistcoats guard a red trunk. A gold diamond over a man means his blow can be blocked. A red triangle means it cannot: dodge.
10. **The ledger.** With the men down, press E at the trunk. The goal counts to five.
11. **Quietly.** At the north bazaar, press C and come up behind a man who has not seen you, then press E. The man with the stick drops his lathi; press E to take it. It lasts 14 blows.
12. **The big man.** The west cross has a strongman who shrugs off light blows. Parry him or use a heavy blow to open him up.
13. **Lose one.** Stand still and let them win. Tara pulls you up, or you get up alone in the same spot.
14. **Be Tara.** Press V. The camera travels to her and Veer becomes the companion.
15. **The rooftop.** Climb a house with Tara following, then stand still for a few seconds.
16. **Streaming.** Press F3 and drive across the city. Chunks build ahead and drop behind, and play never stops.
17. **Back to the baby.** Press T. The car, the motorbike, Tara and Rane's men do not exist in that year, and the baby cannot climb or fight.

## Automatic tests

```bash
npm test
```

51 checks on the city plan, movement, driving, combat and story: every blow, guard, parry and dodge, men who notice, search, take turns and go home, Tara following over roofs and through water, each street post won and lost by a simulated player, every street corner reachable at both ages, every rooftop staircase walkable, more than nine in ten sampled house fronts climbable, the low gates, swimming and diving, the baby kept to dry ground, both vehicles driven round the whole city and crashed at every angle, jump forgiveness, and the same results at 30, 60 and 144 frames a second.

```bash
npm run build && npm run test:browser
```

Plays the built game in Chromium: the whole story path, a run and two fast drives across the city while watching for missing ground, climbing, swimming, people stepping aside, Tara's whole meeting, a street fight, a takedown, a defeat, real key presses, no font except Inter Bold, and no levels or loading screens. It needs Playwright; if you do not have it, run `npm install --no-save playwright && npx playwright install chromium` first.

## How the world works

- One scene and one coordinate space. Ground, streets and houses come from one plan (`src/world/layout.js`), so a chunk is identical each time it is built.
- 40 m chunks are built in small time slices around the player and dropped behind (`src/world/streamer.js`).
- Growing up changes the era. Chunks are replaced in place, nearest first. No scene is swapped.
- The district ends at the city wall and its shut gates. Nothing invisible stops the player.
- Fights happen in the street you are standing in. Losing one never reloads or fades: you get up where you fell.

| Folder | Contents |
| --- | --- |
| `src/world` | plan, chunk builder, streaming, collision, sky, townsfolk |
| `src/player` | movement, procedural animation, fight poses, the companion, camera |
| `src/combat` | blows and guards, Rane's men and how they think, their bodies and sticks |
| `src/story` | Tara's meeting, the ledgers, what is said |
| `src/vehicles` | driving, the car and motorbike models, getting in and out |
| `src/core`, `src/ui` | input, sound, interface |
| `scripts` | the character builder ([how to use it](assets-src/README.md)) |
| `tests` | unit and browser tests |

Licences: [CREDITS.md](CREDITS.md). Everything shipped is free for everyone.
