# NEECHE: The City Below

A third-person, story-driven open world, built in phases on one persistent city.

**This is phase 1:** world streaming, one open district (Suryapur), baby and adult movement, the camera, and the Inter Bold interface. Later phases have not been started.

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
| Walk or run | Q | | |
| Change age, baby or grown (preview) | T | | |
| Switch Veer and Tara (preview) | V | Y | |
| Show world streaming | F3 or ` | | |
| Pause, controls and settings | Esc, P, H or F1 | Start | II |

T and V are there to test phase 1 freely. The story change happens by itself at the stepwell gate.

## Play test, about five minutes

1. **Start.** The title sits over the live city. Press W: the camera comes down to the baby without a cut.
2. **Baby.** Crawl, hold Shift to toddle until the baby sits down, and try a kerb with Space. Walls, stairs and stalls are too high, which is what bounds the prologue.
3. **The change.** Crawl to the stepwell gate, following the lullaby. The same street ages 24 years around the player, and control returns at once.
4. **Adult.** Sprint, jump late off an edge (it still counts), and jump just short of a ledge (it pulls you on). Take any outside staircase to the roofs.
5. **Stepwell.** Walk through the open gate to the sealed door at the bottom. It opens in phase 4.
6. **Streaming.** Press F3 and sprint to a city gate and back. Chunks build ahead and drop behind, and play never stops.

## Automatic tests

```bash
npm test
```

15 checks on the city plan and movement: every street corner reachable at both ages, all 160 rooftop stairs walkable, the baby kept to the ground, jump forgiveness, ledge pull, and the same results at 30, 60 and 144 frames a second.

```bash
npm run build && npm run test:browser
```

Plays the built game in Chromium: the whole story path, a run across the city while watching for missing ground, real key presses, no font except Inter Bold, and no levels or loading screens. It needs Playwright; if you do not have it, run `npm install --no-save playwright && npx playwright install chromium` first.

## How the world works

- One scene and one coordinate space. Ground, streets and houses come from one plan (`src/world/layout.js`), so a chunk is identical each time it is built.
- 40 m chunks are built in small time slices around the player and dropped behind (`src/world/streamer.js`).
- Growing up changes the era. Chunks are replaced in place, nearest first. No scene is swapped.
- The district ends at the city wall and its shut gates. Nothing invisible stops the player.

| Folder | Contents |
| --- | --- |
| `src/world` | plan, chunk builder, streaming, collision, sky, townsfolk |
| `src/player` | movement, procedural animation, camera |
| `src/core`, `src/ui` | input, sound, interface |
| `scripts` | the character builder ([how to use it](assets-src/README.md)) |
| `tests` | unit and browser tests |

Licences: [CREDITS.md](CREDITS.md). Everything shipped is free for everyone.
