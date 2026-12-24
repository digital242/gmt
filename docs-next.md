# Where the work stands (24 December 2026)
Phase 12 is not closed yet. The game is now called Varis. The page (artifact, version 1798134348-b35b) has this build; not uploaded: the 12 `rich_*` models (nothing uses them yet) and extras that changed only in shading (veer_guard*, wear_*, bare*, rane*, kesari, asha, meera ...).
Left to do, in order:
1. The circuit: `src/world/circuit-plan.js` has the island, the lap, pits, stands; NOT drawn yet (needs a CircuitView: tar, kerbs, walls, stands, gantry, collision) and no race against cars. Billu's bike race already follows the lap.
2. The twelve (`rich_*` in scripts/cast.mjs, faces from scripts/faces.py): put them in the world with their cars (clubs and hotel at night, paddock), and make them the rivals, five at a time.
3. Ranking, progress and lap on the driver's screen, only during races.
4. Six petrol pumps, and fuel.
5. Browser checks: 'the country' (riders:0, v 2.58), and those where Tara was the companion (now Yashwant); full browser suite and csp; speed at 400 km/h; README, dialogue documents.
