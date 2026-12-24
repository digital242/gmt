// Everything there is to do, and where: what the map shows. It asks the rest of the game and changes nothing. Pure logic: no rendering, no DOM.
import { DOOR, GATE, LAKE, TOWER, ring } from '../world/below-plan.js';
import { BASKET, FUSES, MOTI, PALACEDOOR, PARI, RIVERGATE, ROPEHOUSE, SALIM, SLEEPERS } from '../world/deep-plan.js';
import { HERSPOT } from '../world/palace-plan.js';
import { KEEPERS, NEED, NURU } from './palace.js';
import { HAVELI, SHOP } from '../world/estate-plan.js';
import { GYM } from '../world/gym-plan.js';
import { isBelow } from '../world/layout.js';
import { GEAR, LOOKS } from '../world/wardrobe-plan.js';
import { FLEET, RACE, ROOMS, piece } from '../world/showroom-plan.js';
import { GATE as EAST, PLACES } from '../world/metro-plan.js';

import { DESK, WAGE } from './delivery.js';
const cap = (t) => t[0].toUpperCase() + t.slice(1);
/** g: { era, hero: position, main: { head, sub, at }, crew, works, estate, house, training, shapes, feud, khar, deep, descent, passage, fans, life, car, bike, boats, iqbal }
 *  Returns [{ id, kind: 'story' | 'side' | 'ride', title, sub, x, y, z, under, done }]. */
export function missions(g) {
  const out = [], add = (id, kind, title, sub, at, done = false, more = {}) => { if (at) out.push({ id, kind, title, sub, x: at.x, y: at.y ?? 0, z: at.z, under: isBelow(at.x, at.z, at.y ?? 0) || (at.y ?? 0) < -14, done, ...more }); }; if (!g.era) return out;
  // The three long stories. Each says what it wants next, wherever you happen to be.
  const torn = g.crew.posts.filter((p) => p.torn).length, F = g.feud.stage; if (F === 'done') add('rane', 'story', 'Rane', 'Beaten, and gone. For now', { x: 0.4, z: 27 }, true); else if (F === 'after') add('rane', 'story', 'Ask Iqbal what you cost', 'He has been waiting to be asked', g.iqbal); else add('rane', 'story', 'Rane', torn < 5 ? `${torn} of 5 ledgers torn up` : 'He is coming to the stepwell', torn < 5 ? near(g, g.crew.posts.filter((p) => !p.torn).map((p) => ({ x: p.book[0], z: p.book[1] }))) : { x: 0.4, z: 27 });
  const k = g.khar; if (k.end) add('father', 'story', 'Your father, in Kharghar', 'Kesari and Mayabhai', { x: PLACES.lobby.x, z: PLACES.lobby.z }, true); else if (k.stage === 'wait') add('father', 'story', 'The road to Kharghar', 'Settle with Rane first, then go out by the east gate', { x: EAST.x0, z: EAST.z }); else { const q = k.goal({ ...k.now }); add('father', 'story', 'Your father, in Kharghar', q ? [q.head, q.sub].filter(Boolean).join('. ') : '', q?.at ?? { x: PLACES.lobby.x, z: PLACES.lobby.z }); }
  const D = g.deep, W = D.works; if (!g.passage.doorOpen) add('neeche', 'story', 'The door at the foot of the stepwell', 'Iqbal’s anklet fits it', { x: DOOR.x, y: -11.8, z: DOOR.z + 1.4 }); else if (!W.open) add('neeche', 'story', 'The song under the ground', 'It comes down the river, through the bars', RIVERGATE.stand); else if (!D.heard) add('neeche', 'story', 'The palace door', `${W.turned.filter(Boolean).length} of 3 wheels turned`, { ...PALACEDOOR, z: PALACEDOOR.z + 2 }); else { const P = D.palace; if (P.free) add('neeche', 'story', 'Asha', 'Your mother. Neeche owes nobody', HERSPOT.window, true); else if (P.w.open) add('neeche', 'story', 'Whoever is singing', ['Somewhere above the hall of names', 'The room over the door'][P.watch === 2 ? 1 : 0], HERSPOT.window); else add('neeche', 'story', 'The last line of the song', P.whole ? 'You have all of it. Sing at the palace door' : `${P.pieces.size} of ${NEED} pieces. Any three of the four people will do`, { ...PALACEDOOR, z: PALACEDOOR.z + 2 });
    if (!P.w.open) for (const [who, q] of [['iqbal', g.iqbal], ['nargis', ['wait', 'road', 'bank', 'asked', 'thrown', 'lane'].includes(k.stage) ? null : { x: PLACES.den.x, z: PLACES.den.z }], ['nuru', D.ashore[2] ? NURU : null], ['moti', MOTI]]) if (q && (!P.whole || P.pieces.has(who))) add(`line ${who}`, 'side', `What ${KEEPERS[who]} remembers`, 'A piece of the last line', q, P.pieces.has(who), { small: true }); }
  // Everything else.
  g.crew.posts.forEach((p, i) => add(`ledger ${i}`, 'side', 'Tear up a ledger', cap(p.name), { x: p.book[0], z: p.book[1] }, p.torn));
  const w = g.works, E = g.estate; if (w.stage === 'free') add('garage', 'side', 'Iqbal’s garage', 'Take the boards down', SHOP.boards); else if (w.open) { add('garage', 'side', 'Engines to mend', w.job ? `${w.job.who} is here` : 'Somebody always comes', { x: SHOP.listen.x, z: SHOP.listen.z }); const n = [E.tools, E.bay, E.sign].filter(Boolean).length; add('shop', 'side', 'Fit out the garage', `${n} of 3 done`, { x: SHOP.desk.x, z: SHOP.desk.z }, n === 3); } else add('garage', 'side', 'Iqbal’s garage', 'Seized. Rane holds the page', { x: SHOP.boards.x, z: SHOP.boards.z });
  add('haveli', 'side', E.haveli ? 'Rebuild the haveli' : 'Buy the haveli', E.haveli ? `${E.haveli} of 4 finished` : 'The big ruin on the square', E.haveli ? HAVELI.plan : HAVELI.board, E.haveli >= 4); add('gym', 'side', 'Train at the gym', `Strength ${Math.round(g.training.strength)}, stamina ${Math.round(g.training.stamina)}`, { x: (GYM.room.x0 + GYM.room.x1) / 2, z: (GYM.room.z0 + GYM.room.z1) / 2 }, g.training.strength >= 99.5 && g.training.stamina >= 99.5);
  for (const f of g.fans.list) if (f.here && (f.met || f.loves)) add(`friend ${f.name}`, 'side', `Talk to ${f.name}`, f.loves ? 'She has been looking for you' : 'You have met', { x: f.pos.x, z: f.pos.z }); { const q = g.life?.goal(); if (q?.at) add('street', 'side', q.head, q.sub ?? 'In the street, right now', q.at); }
  if (W.open || g.passage.doorOpen) {
    add('colour', 'side', 'The seal of Colour', ['Moti, at the Exchange', `The dark quarter: ${D.fixed.filter(Boolean).length} of 3 boxes mended`, 'Tell Moti to look up', 'Won'][D.colour], MOTI, D.colour === 3); if (D.colour === 1) for (const f of FUSES) add(`box ${f.id}`, 'side', 'A box of dead wires', f.y > -50 ? 'On a roof' : 'In the lane', f, D.fixed[f.id], { small: true });
    add('height', 'side', 'The seal of Height', ['Pari, in Jhoola', 'The rope house, at the very top', 'Won'][D.height], D.height === 1 ? ROPEHOUSE : PARI, D.height === 2); if (W.basket.on) add('basket', 'ride', 'The basket', 'Bottom, middle and top of Jhoola', { x: BASKET.x + 3, y: -54, z: BASKET.z });
    add('water', 'side', 'The seal of Water', ['Salim, at the black docks', `${D.ashore.filter(Boolean).length} of 3 people brought across`, 'Won'][D.water], SALIM, D.water === 2); if (D.water === 1) SLEEPERS.forEach((s, i) => { if (!D.aboard[i]) add(`person ${i}`, 'side', s.name, 'Waiting for a boat', s, D.ashore[i], { small: true }); });
    const b = near(g, g.boats ?? []); if (b) add('boat', 'ride', 'Machhli', 'A boat with an engine', { ...b, y: -56 });
  }
  const J = g.delivery; if (J) add('thermo', 'side', 'Deliver for Thermodrain', J.n ? `${J.n} covers delivered, Rs ${WAGE} each` : `His first steady job. Ask at the desk, Rs ${WAGE} a cover`, J.goal(g.van)?.at ?? DESK);
  const C = g.closet; if (C) add('clothes', 'side', 'Raat Tailors', `Fifteen outfits, and gear to go over them. ${C.looks.size + C.gear.size} of ${LOOKS.length + GEAR.length} yours`, { x: ROOMS.wear.seller.x, z: 53 }, C.looks.size + C.gear.size === LOOKS.length + GEAR.length);
  const P = g.pocket; if (P) {
    add('helmets', 'side', 'A helmet', P.style ? 'He puts it on by himself' : 'Head Office, on the first avenue. The police fine bare heads', { x: ROOMS.helmets.seller.x, z: 26 }, !!P.style); add('motors', 'side', 'Shehzada Motors', `Sports cars, 400 km/h, sold by a friend. ${sold(P, 'motors')}`, { x: 2465.7, z: 53 }, FLEET.every((q) => q.from !== 'motors' || P.has(q.id))); add('cycles', 'side', 'Toofani Two-Wheelers', `Super bikes and scooters. ${sold(P, 'cycles')}`, { x: 2465.7, z: 27 }, FLEET.every((q) => q.from !== 'cycles' || P.has(q.id)));
    add('nawab', 'side', 'The car nobody can wake', P.has('nawab') ? 'The Nawab is yours' : `Begum Sahiba’s vintage car, ${P.nawab} of 3 mended`, piece('nawab'), P.has('nawab')); add('race', 'side', 'Once round the circuit', P.has('naagin') ? `Naagin is yours. Best time ${P.best.toFixed(1)} seconds` : 'Beat Billu’s clock on two wheels and win his super bike. He also buys anything you have picked up', RACE.start, P.has('naagin')); add('titli', 'side', 'Under the sheet', P.has('titli') ? 'Titli is yours' : `Mend three engines for Iqbal, ${Math.min(3, w.jobs ?? 0)} of 3`, { x: SHOP.listen.x, z: SHOP.listen.z + 3 }, P.has('titli'));
  }
  for (const q of g.fine ?? []) add(`own ${q.id}`, 'ride', q.name, q.what, q); if (g.car) add('car', 'ride', 'The Maharani', 'Tara’s car', g.car); if (g.bike) add('bike', 'ride', 'The Bijlee', 'A motorbike', g.bike); return out;
}
const sold = (P, from) => { const L = FLEET.filter((q) => q.from === from); return `${L.filter((q) => P.has(q.id)).length} of ${L.length} bought`; };
const near = (g, list) => list.reduce((a, b) => (!a || Math.hypot(b.x - g.hero.x, b.z - g.hero.z) < Math.hypot(a.x - g.hero.x, a.z - g.hero.z) ? b : a), null);
/** What to point at on the way to something: itself, or the way between the two cities. */
export function lead(m, p, passage) {
  const low = isBelow(p.x, p.z, p.y); if (low === m.under) return { head: m.title, sub: m.sub, at: { x: m.x, y: m.y, z: m.z } }; if (!low) return { head: m.title, sub: passage.doorOpen ? 'Down through the stepwell' : 'It lies under the stepwell', at: { x: 0, y: -11.8, z: DOOR.z + 1.6 } };
  return ring(p.x, p.z) < TOWER.out ? { head: m.title, sub: 'Up the long stair' } : { head: m.title, sub: passage.gateOpen ? 'Back up, by the water gate' : 'Back up, under the east wall of the tower', at: passage.gateOpen ? { x: GATE.x, y: GATE.y, z: GATE.z } : { x: 10.5, y: LAKE.level, z: GATE.z } };
}
