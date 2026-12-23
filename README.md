# NEECHE: The City Below

A third-person, story-driven open world, built in phases on one persistent city.

**This is phase 2.** Phase 1 built the streaming world, one open district (Suryapur), baby and adult movement, the camera and the Inter Bold interface. Phase 2 adds climbing, crouching, swimming, one car (the Maharani) and one motorbike (the Bijlee). Later phases have not been started.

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
| Get in or out of the car or motorbike | E or F | X | Get in, Get out |
| Drive: go, then brake and reverse | W, S | RT, LT | Push up, pull down |
| Drive: steer | A, D | Left stick | Push sideways |
| Drive: handbrake | Space | A | Brake |
| Walk or run | Q | | |
| Change age, baby or grown (preview) | T | | |
| Switch Veer and Tara (preview) | V | Y | |
| Show world streaming | F3 or ` | | |
| Pause, controls and settings | Esc, P, H or F1 | Start | II |

T and V are there for testing. The story change happens by itself at the stepwell gate.

## Play test, about eight minutes

1. **Start.** The title sits over the live city. Press W: the camera comes down to the baby without a cut.
2. **The change.** Crawl to the stepwell gate, following the lullaby, or press T to skip ahead. The same street ages 24 years around the player, and control returns at once.
3. **Climb.** Face a house, press Space, and keep W held. Veer goes from sill to ledge to roof. Try A and D while hanging, and C to let go. Shops with cloth awnings and the city wall cannot be climbed.
4. **Crouch.** The narrow lanes that cut through the blocks east and west of the square have low stone gates. Walking stops at them; press C to go under.
5. **Swim.** The bathing tank is just west of the stepwell, around the small domed pavilion. Walk down its steps, swim, and hold C to dive. Find the drowned arch in the north wall. Climb out over any edge.
6. **Car.** The Maharani is parked outside Iqbal Motor Garage, on the street south-east of the stepwell. Stand beside it and press E. Drive to a city gate and back. People step aside, and the car slows for anyone in front.
7. **Motorbike.** The Bijlee stands behind the car. It leans into corners and can ride down the stepwell stairs, which posts keep the car out of.
8. **Streaming.** Press F3 and drive across the city. Chunks build ahead and drop behind, and play never stops.
9. **Back to the baby.** Press T. The car and motorbike have not been built yet in that year, the water is out of reach behind its kerb, and the baby cannot climb.

## Automatic tests

```bash
npm test
```

30 checks on the city plan, movement and driving: every street corner reachable at both ages, every rooftop staircase walkable, more than nine in ten sampled house fronts climbable, the low gates, swimming and diving, the baby kept to dry ground, both vehicles driven round the whole city and crashed at every angle, jump forgiveness, and the same results at 30, 60 and 144 frames a second.

```bash
npm run build && npm run test:browser
```

Plays the built game in Chromium: the whole story path, a run and two fast drives across the city while watching for missing ground, climbing, swimming, people stepping aside, real key presses, no font except Inter Bold, and no levels or loading screens. It needs Playwright; if you do not have it, run `npm install --no-save playwright && npx playwright install chromium` first.

## How the world works

- One scene and one coordinate space. Ground, streets and houses come from one plan (`src/world/layout.js`), so a chunk is identical each time it is built.
- 40 m chunks are built in small time slices around the player and dropped behind (`src/world/streamer.js`).
- Growing up changes the era. Chunks are replaced in place, nearest first. No scene is swapped.
- The district ends at the city wall and its shut gates. Nothing invisible stops the player.

| Folder | Contents |
| --- | --- |
| `src/world` | plan, chunk builder, streaming, collision, sky, townsfolk |
| `src/player` | movement, procedural animation, camera |
| `src/vehicles` | driving, the car and motorbike models, getting in and out |
| `src/core`, `src/ui` | input, sound, interface |
| `scripts` | the character builder ([how to use it](assets-src/README.md)) |
| `tests` | unit and browser tests |

Licences: [CREDITS.md](CREDITS.md). Everything shipped is free for everyone.
