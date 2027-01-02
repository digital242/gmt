# Before the Rain

A delivery game for Thermodrain. Load manhole covers at the factory, tie them down, drive the real roads of Mumbai and Navi Mumbai, park in the distributor's bay, unload, get paid. It shares no code, story, place or character with "Return to Redline". The story and the plan are in [docs/STORYLINE.md](docs/STORYLINE.md).

## Run it

Needs Node 20.19 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. `npm run build` writes the finished game to `dist`. `npm test` checks the map and the rules.

## Keys

W S go, brake and reverse. A D steer. Space handbrake. C camera. M map. H horn. E load, unload, hand over. R back on the road. Esc pause. A gamepad and a touch screen work too; `?touch` shows the touch buttons on a computer.

## The map

`scripts/build-map.mjs` turns `map-source/raw.json` (OpenStreetMap, asked for with `map-source/query.txt`) and real ground heights into `public/map/mumbai.json`. Everything is a third of its real size. At that size the halves of a dual carriageway and ramps beside slip roads would overlap, so they are moved a few metres apart. Distances in the game are shown as real kilometres.

## Made in Blender

Vehicles, people, trees, yard machines, landmarks, walls, shops, ground and skies come from Blender 5.3, by script:

| What | Made by | Becomes |
| --- | --- | --- |
| All models, with path-traced shade | `blender -b --factory-startup -P blender/models.py` | `blender/models.blend` |
| Packed for the game | `blender -b blender/models.blend -P blender/export.py` | `public/models.bin` |
| Wall, shop and ground textures, normal maps | `blender -b --factory-startup -P blender/textures.py` | `public/tex` |
| HDR skies at four heights of the sun | `blender -b --factory-startup -P blender/skies.py` | `public/sky` |

To change a model by hand, open `blender/models.blend`, edit, save, and run only the export. Running `models.py` again overwrites hand-made changes. Roads, land, water and the boxes of the houses are built by the game itself from the map.

## The picture

HDR sky that also lights and reflects, soft shadows, ambient occlusion, light shafts, glare, motion blur, colour grade, water with caustics, wet roads that mirror. Pause has High, Medium and Low. Path tracing is used in Blender for the shade that is baked in; the game itself does not path trace.

## Crashes

`src/crash.js`: weight and speed decide who is thrown how far. The truck dents, smokes, pulls to one side and loses power; pallets fall off loose ropes; a dead engine means a tow and a bill. People on foot always jump clear.

## Stand-ins, until the owner sends the real ones

- The Mumbai depot and the eighteen distributors: `STOPS` in `src/map.js`. The factory is real: beside State Highway 82 at 18.913061 N, 73.154131 E, as given by the owner.
- The two trucks and the forklift: `src/trucks.js`, `src/main.js`.
- Weights and prices of covers: `src/jobs.js`.

## Credits

- Map data © OpenStreetMap contributors, Open Database License, https://www.openstreetmap.org/copyright. The map file made from it is under the same licence.
- Ground heights: Mapzen terrain tiles on AWS, https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- three.js, MIT.
- Thermodrain's logo and cover photographs belong to Thermodrain.

## Laying a drain channel

A job of its own on the list of orders: bring the pieces, then lay them. The steps, the order and the numbers (326 mm channel, trench 200 mm wider, fall 1 mm per metre) are those of "Method of Installation" on frpmanholecover.com. They live in `src/install.js`, apart from the picture, so a correction is one line there; `src/sitework.js` shows them. Sites (`SITES` in `src/map.js`) carry only the real name of their area; exactly where they stand there is a stand-in. How firm the soil must be and how long the filling cures is not given in numbers, because the method does not give any.
