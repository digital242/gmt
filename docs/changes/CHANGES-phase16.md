# Phase 16 — the ending, the keepsakes, the last polish (1.0.0)

## The ending film

Trigger: finishing the saga's last step, dinner at home (step 18). A few
seconds after Rahim's last line the film rolls by itself. It is 96 seconds:
nine slow beats, eight seconds each, the camera circling Viraj while the sky
runs evening → night → morning —

1. Rahim & Son garage — "It began with a door nailed shut."
2. The square and the tea stall — Kartik still owes for the first cup.
3. The lion square, Kharghar — the name on the roof, spelled right.
4. Kharghar Circuit gantry.
5. The port — ships, cranes, the bungee rope.
6. Club Raat Rani, the neon street — nobody collects protection money now.
7. Lal Basti — water, light, the hall, Kamla bai's tea.
8. The Baagh Riders' camp on Baagh Pahad.
9. Home again — "Wash your hands, Viraj. The food is getting cold."

Then six credit cards (title; Viraj/Rahim/Kartik; Laxmi, Sanjay, Bhairav,
Kesari, Ira, Neeche; the Riders, Lal Basti, the services; Dheradhun and
Kharghar, one road; thank-you, the city stays open), the theme swell, and
control returns in free play at home with a "the city stays open" card.

Skip/replay safety: Space (the usual hurry control) runs it at 8×. The
completion marker (`ending: {seen, plays}`) is saved *before* the film
rolls, the film itself is excluded from snapshots, and waking ignores a
saved ending — so skipping, finishing, or reloading mid-film all leave a
playable save, and the phone gains "Watch the ending again" once the saga
is over. Pure logic in `src/story/ending.js`.

## Keepsakes (Easter eggs)

Sixteen, hidden where the story happened. A small gold ring glints within
55 m; walk up and press E. The phone keeps count ("Keepsakes n/16"); half
found pays Rs 5,000 once, all sixteen Rs 25,000 once, each announced.
Registry/logic in `src/story/keepsakes.js`, rings in
`src/world/keepsakes-view.js`, progress in the chronicle save (optional
field, old saves load).

### Spoilers — where they are

| Keepsake | Place | Coordinates |
|---|---|---|
| Rahim's first spanner | the garage | (28, 47) |
| A cold cup of tea | the square | (2, 29) |
| A brass anklet | the stepwell | (3, 20) |
| A paper kite | below the haveli | (-60, 20) |
| A Thermodrain cover | lion square, Kharghar | (2635, 4) |
| A torn ledger page | Kesari's tower | (2644, 16) |
| A chequered flag | circuit gantry | (3590, -112) |
| A length of bungee rope | port quay | (3646, -594) |
| A spare neon tube | Club Raat Rani | (3095, -2862) |
| Kamla bai's chai glass | Lal Basti | (3030, -1572) |
| A prayer flag | Baagh Pahad summit cairn | (-188, -3074) |
| The Baagh Riders' mug | the camp | (-165, -3014) |
| A tunnel bolt | Baagh Pahad tunnel | (-100, -2876) |
| A red-topped marker | desert road | (4871, -990) |
| A notice-board pin | Dheradhun thana | (370, -30) |
| A weighbridge ticket | garbage depot | (2858, -1300) |

## Graphics upgrade

Asked for: HDRI sky, normal maps, soft shadows, ambient occlusion, path
tracing, volumetric light, environment map, water caustics, motion blur,
colour grade. Much of this stack already existed and was upgraded rather
than duplicated; tier gating now lives in pure logic (`src/core/graphics.js`)
so it is unit-tested, and adaptive quality sheds the new effects first.

| Asked | State | Tiers |
|---|---|---|
| HDRI sky | Already: procedural dome with Rayleigh/Mie scattering, volumetric cloud cube, sun disc/glow, horizon gradient. Kept; it feeds the environment map. | High full, Medium scattered light, Low/Phone painted |
| Environment map | Already PMREM from the sky scene. Now re-baked when the hour/rain moves materially (never per frame), dimmer at night, intensity by material class (chrome/paint/glass high, plaster/cloth low). | All, scaled by tier |
| Normal maps | Already procedural relief for plaster, stone, wood, cloth, flag, rock, tin, slab, grass, ground. Added: asphalt (tar) and city flats. | All |
| Soft shadows | Was plain PCF. Now Soft-edged PCF (radius 4, 12 blur samples, High map 2048→2560) on High/Medium, tight PCF on Low/Phone. This Three version removed PCFSoft and switching shadow type live breaks shadow samplers (found in the High boot check), so softness comes from radius/blur instead. | High/Medium soft |
| Ambient occlusion | Already: depth-based SSAO shade pass (12 taps High, 7 Medium) with warm bounce tint. Kept. | High/Medium |
| Volumetric light | Already: radial god-ray pass toward the sun + height mist + lit haze. Now ray samples are tiered (24 High / 12 Medium / 0 Low) and shed first by adaptive quality. | High/Medium |
| Water caustics | New: animated caustic web in the water shader, strongest looking down through shallows; fresnel/env reflection already there. JS mirror in graphics.js is unit-tested. | High full, Medium 0.6, Low 0.3, Phone off |
| Motion blur | Already: camera-velocity blur with speed widening and a clear centre; FOV kick at speed. Verified, kept. | High/Medium (setting toggle respected) |
| Colour grade | Already ACES + S-curve + split tone + saturation + vignette + grain in the lens pass. Now strength is tiered (1.0/0.7/0.4), night desaturates slightly; math mirrored and tested in graphics.js. | All, scaled |
| Path tracing | **Not done, honestly**: true real-time path tracing is not feasible in this WebGL game at playable frame rates. The look is approximated with PMREM image-based lighting + SSAO + soft shadows + hemisphere ground bounce + emissive lamp spill + screen-space wet reflections. | — |

Performance: no per-frame PMREM, no new render targets, caustics are a few
sin() in the existing water shader, grade/rays reuse the existing lens
passes. Adaptive quality's first spare step now kills god-rays and halves
the grade before touching the mirror, sky or detail.

## Last polish

- Service-worker cache `redline 2` → `redline 3`, so returning players
  actually receive 1.0.0.
- Staged-film end branch: unknown named parts used to fall into the old
  Tara/feud ending; the ending film has its own explicit branch.
- Snapshot/wake: a saved ending film can no longer be mis-restored as an
  old story scene.
- Chronicle validates the new optional `keepsakes`/`ending` fields; junk
  is refused, absence (every earlier save) loads fine.
- Map legend audited: all phases' markers present; keepsakes are
  deliberately not map-marked (they are secrets; the phone counts them).
- Phone audited: keepsakes row + ending replay added beside the empire row.
- Typo sweep of touched text: clean.
- Deliberately left: unique 3D props per keepsake (gold rings instead),
  acted ending scenes (captioned camera montage instead), new recordings,
  boxy building silhouettes, tunnel/neon screenshot framing. Visual feel
  of the ending camera and ring placement needs the player's eyes.

## Play-through verification

Headless Chromium (SwiftShader, software rendering) against the built
`dist/`, script `shots/playthrough16c.mjs`: boot at Low, adult era reached,
keepsake prompt + E collection, teleport beats (circuit, camp, Lal Basti,
port, thana, desert), saga dinner → ending film trigger, credits frame,
finish to free play, phone-path replay + Space hurry, and a separate
High-quality boot with shader-error checking for the new graphics stack.
Exact log is summarised in the delivery report; anything the software
renderer could not exercise at speed is listed there as unverified.

## Tests

`tests/phase16.test.mjs`: keepsake registry/proximity/rewards, ending
beats/credits/skip/replay, old-save compatibility, graphics tier gating,
grade math, caustics/normal determinism, environment re-bake gating.
