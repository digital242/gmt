# Mayabhai: The Redemption of Childhood

A third-person, story-driven open world, built in phases on one persistent city. The city under the city is called Neeche.

**This is phase 4.**

| Phase | What it added |
| --- | --- |
| 1 | The streaming world, the district of Suryapur, a child and a grown man to play, the camera, the Inter Bold interface |
| 2 | Climbing, crouching, swimming, the Maharani car and the Bijlee motorbike |
| 3 | Fighting, Rane's men at five street posts, and Tara, who hires you and fights beside you |
| 4 | The door at the bottom of the stepwell, the stair behind it, and Diya Ghat, the first district of Neeche, joined to the streets above without a break |

Phase 4 also brings: the opening scene and the 24 years with Iqbal; Hedzi as the hero, at two, as a boy and as a grown man; three sets of clothes with cloaks that move; the gym, where his body changes; Meera, Zoya and Anaya; a new fighting style; five weapons with health and stamina bars; every vehicle in town to drive; and new lighting.

Still to come, each only after approval: one business, the mansion and saving anywhere; the childhood story and the first fight with Rane; the remaining districts, stories and endings; and a proposed chapter in a crowded big city among its gangsters. None of these has been started.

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
| Sprint; as a small child, run a few steps | Shift | RT or L3 | Run |
| Jump, hold for higher; as a small child, haul over a kerb | Space | A | Jump |
| Hurry a story scene along | Space | A | Jump |
| Climb | Face a wall and press Space, then keep W held | A, then left stick up | Jump, then push up |
| While hanging: shuffle, let go, leap away | A and D, C or S, S with Space | Left stick, B, back with A | Push sideways, Crouch, back with Jump |
| Crouch, on or off | C | B | Crouch |
| Dive while swimming | Hold C | Hold B | Hold Crouch |
| Use: vehicle, engine, ledger, dropped weapon, door, wheel, gym machine; talk | E | X | the gold button |
| Strike, three in a row; at a sprint, a running strike | Left click or J | X | Hit |
| Heavy blow, goes through a guard | F or K | Y | Heavy |
| Guard; raised just in time it parries | Hold right click or L | LB | Guard |
| Dodge, while enemies are near | Space (hold Shift to jump instead) | A | Dodge |
| Take a man down from behind | Crouch behind him, then E | B, then X | Crouch, then the gold button |
| Lock on | R, Tab or middle click | RB | |
| Drive: go, then brake and reverse | W, S | RT, LT | Push up, pull down |
| Drive: steer | A, D | Left stick | Push sideways |
| Drive: handbrake | Space | A | Brake |
| Walk or run | Q | R3 | |
| Change clothes | O, or in settings | in settings | in settings |
| Switch between Hedzi and Tara, once she has hired you | V | D-pad up | |
| Change age, child or grown (preview) | T | | |
| Show world streaming | F3 or ` | | |
| Pause, controls and settings | Esc, P, H or F1 | Start | II |

T is there for testing. The story change happens by itself at the stepwell gate.

## Play test, about thirty minutes

1. **Start.** The title sits over the live city. Press W. A woman whose face you never see leaves a small child in a dustbin and walks away, and then he is yours. Space hurries the scene.
2. **At two.** Walk with W and hold Shift to run: after a few steps he sits down with a bump. Follow the lullaby to the stepwell gate.
3. **Twenty-four years.** Iqbal finds him, carries him home and raises him, in the same street. You get control back as a grown man.
4. **Clothes.** Press O for the crimson cloak, the hooded stepwell guard and the black shirt. Run and turn to see the cloaks move.
5. **Climb, crouch, swim.** Face a house, press Space and keep W held. The low stone gates in the narrow lanes need C. The bathing tank west of the stepwell has a drowned arch in its north wall.
6. **Tara.** Walk towards the car outside Iqbal's garage, south-east of the stepwell, coming from the north. She brakes short. Press E to mend the engine, and she hires you.
7. **Drive everything.** The Maharani, the Bijlee, the rickshaws, the dairy van and the open wagon all start with E.
8. **A street fight.** Follow the goal to the south bazaar. The bars over each man are his health and his stamina, with the weapon in his hands named above them. A gold diamond means block. A red triangle means dodge. Beat him and press E to take his weapon.
9. **The ledger.** With the men down, press E at the red trunk. There are five.
10. **The gym.** Surya Gym is on the east side of the square. Press E at a machine, then Space (or left click) each time the weight is at its hardest, eight times. E stops. Swap machines: the same one twice running gives less. After a few good sets his body and face change, and after more they change again.
11. **Admirers.** Once he is fit, walk the streets. Meera, Zoya and Anaya come after him. Press E to talk; it takes several conversations before one of them falls for him.
12. **Down.** With the ages past, go down the stepwell stairs to the door at the bottom and press E to fit the anklet. Follow the stair as it winds down. Nothing cuts and nothing loads.
13. **The dive.** At the foot of the shaft, swim, hold C and go under the east wall where the water glows. You come up in Neeche.
14. **Diya Ghat.** Walk the ghats, the market and the roofs. Find the wheel that opens the water gate: it gives you a dry way back up to Suryapur.
15. **Lose a fight.** Stand still and let them win. You get up in the same spot.
16. **Streaming.** Press F3 and drive across the city. Chunks build ahead and drop behind, and play never stops.

## Automatic tests

```bash
npm test
```

75 checks on the city above and below, movement, driving, fighting, training and story.

```bash
npm run build && npm run test:browser
```

Plays the built game in Chromium, 15 checks: the story from the small child to the stepwell floor, the descent to Neeche and back in one visit, the scene with Iqbal, the clothes, the gym, every kind of vehicle, a street fight, a defeat, real key presses, no font except Inter Bold, and no levels or loading screens. It needs Playwright; if you do not have it, run `npm install --no-save playwright && npx playwright install chromium` first.

## How the world works

- One scene and one coordinate space. Neeche lies straight under Suryapur, about 55 metres down. Ground, streets and houses come from two plans (`src/world/layout.js` and `src/world/below-plan.js`), so a place is identical each time it is built.
- 40 m chunks are built in small time slices around the player and dropped behind (`src/world/streamer.js`). The stair is long enough for the city below to be built before you see it.
- Growing up changes the year. Chunks are replaced in place, nearest first. No scene is swapped.
- The district above ends at the city wall and its shut gates. Below, it ends at rock, water and a barred river gate. Nothing invisible stops the player.
- Fights happen in the street you are standing in. Losing one never reloads or fades.
- Progress is not saved yet. Saving anywhere is part of phase 5.

| Folder | Contents |
| --- | --- |
| `src/world` | the two plans, chunk builder, streaming, collision, sky, lamps, lens, the gym room, townsfolk |
| `src/player` | movement, procedural animation, fight poses, cloth, the companion, camera |
| `src/combat` | blows and guards, weapons, Rane's men and how they think |
| `src/story` | the opening, Iqbal, Tara, the ledgers, training, admirers, the way down |
| `src/vehicles` | driving, the vehicle models, getting in and out |
| `src/core`, `src/ui` | input, sound, interface |
| `scripts` | the character builder ([how to use it](assets-src/README.md)) |
| `tests` | unit and browser tests |

Licences: [CREDITS.md](CREDITS.md).
