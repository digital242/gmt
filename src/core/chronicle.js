// Saving anywhere. What is remembered is plain numbers: where everybody is and what has happened, never the city itself, which
// is made from its plan. Pure logic: no rendering, no DOM. The browser's own storage is handed in, so this can be tested.
import { ESTATE, HAVELI, inHaveli, inShop } from '../world/estate-plan.js';
import { Palace } from '../story/palace.js';
import { Wardrobe } from '../story/wardrobe.js';
import { Arsenal } from '../combat/arsenal.js';
import { Law } from '../story/law.js';
import { Collection } from '../story/collection.js';
import { regionName } from '../world/atlas.js';
import { inMetro } from '../world/metro-plan.js';
import { indoors } from '../world/gym-plan.js';
import { deepName, isDeep } from '../world/deep-plan.js';
import { WELL, groundHeight, inTank, inWell, isBelow, isChowk } from '../world/layout.js';
import { Adventure } from '../story/adventure.js';
import { Services } from '../story/services.js';
import { Keepsakes } from '../story/keepsakes.js';
import { Ending } from '../story/ending.js';

export const MAP = 3, VERSION = 1, SLOTS = 3, KEY = 'mayabhai saves';
const num = (v) => typeof v === 'number' && Number.isFinite(v), pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

// ------------------------------------------------------------------ people and places
const BODY = ['mode', 'crouching', 'grounded', 'yaw', 'since', 'span', 'face', 'depth', 'under', 'airTime', 'toddle'];
/** A body exactly as it is, hanging off a ledge or half way through a jump included. */
export const body = (c) => ({ pos: { ...c.pos }, vel: { ...c.vel }, hold: c.hold && { ...c.hold }, from: c.from && { ...c.from }, ...pick(c, BODY) });
export function setBody(c, q) { Object.assign(c.pos, q.pos); Object.assign(c.vel, q.vel); Object.assign(c.lastSafe, q.pos); c.hold = q.hold ? { ...q.hold } : null; c.from = q.from ? { ...q.from } : { ...q.pos }; Object.assign(c, pick(q, BODY)); c.coyote = c.buffer = c.lock = c.landed = 0; }
const FIGHTER = ['hp', 'wind', 'spent', 'armed', 'weapon'];

/** w: { crew, story, descent, passage, training, fans, mate, works, house, youth, feud } */
export function capture(w) {
  const { crew, story, descent, passage, training, fans, mate, works, house, youth, feud, khar, deep, pocket, closet, law, arsenal, delivery, saga, trade, tuning, prix, fuel, skies, adventure, services, keepsakes, ending } = w;
  return {
    ...(adventure && { adventure: adventure.save() }),
    ...(services && { services: services.save() }),
    ...(keepsakes && { keepsakes: keepsakes.save() }),
    ...(ending && { ending: ending.save() }),
    ...(skies && { skies: skies.save() }),
    ...(prix && { prix: prix.save(), fuel: fuel.save() }),
    ...(saga && { saga: saga.save(), trade: trade.save(), tuning: tuning.save() }),
    ...(delivery && { delivery: delivery.save() }),
    ...(arsenal && { arsenal: arsenal.save() }),
    ...(law && { law: law.save() }),
    ...(closet && { closet: closet.save() }),
    ...(pocket && { pocket: pocket.save() }),
    ...(deep && { deep: deep.save() }), ...(youth && { youth: youth.save() }), ...(feud && { feud: feud.save() }), ...(khar && { khar: khar.save() }), estate: { ...ESTATE }, works: works.save(), house: house.save(), training: pick(training, ['strength', 'stamina', 'sets', 'last']),
    story: { ...pick(story, ['stage', 'sung', 'big']), told: [...story.told] }, descent: { ...pick(descent, ['stage', 'next']), said: [...descent.said] }, passage: pick(passage, ['doorOpen', 'gateOpen']),
    posts: crew.posts.map((p) => ({ torn: p.torn, cleared: p.cleared, away: p.away, men: p === crew.here || p.men.some((m) => m.out) ? p.men.map((m) => ({ body: body(m.ctrl), hp: m.f.hp, armed: m.f.armed, mind: m.mind, out: m.out, away: m.away })) : null })), here: crew.here ? crew.posts.indexOf(crew.here) : -1, truce: crew.truce, drops: crew.drops.map((d) => ({ ...d })),
    mate: mate.here ? { body: body(mate.ctrl), riding: mate.mode === 'ride', ...pick(mate.f, FIGHTER) } : null,
    fans: { with: fans.with?.name ?? null, list: fans.list.map((q) => ({ ...pick(q, ['talked', 'met', 'loves', 'gone', 'here', 'wait']), pos: { ...q.pos }, yaw: q.ctrl.yaw })) },
  };
}
/** Put it all back. The caller has already made it the right year, and hands in the hero's fighter. */
export function apply(w, s) {
  const { crew, story, descent, passage, training, fans, mate, works, house, arena, trail, youth, feud, khar, deep, pocket, closet, law, arsenal, delivery, saga, trade, tuning, prix, fuel, skies, adventure, services, keepsakes, ending } = w; adventure?.load(s.adventure); services?.load(s.services); keepsakes?.load(s.keepsakes); ending?.load(s.ending); skies?.load(s.skies); prix?.load(s.prix); fuel?.load(s.fuel); saga?.load(s.saga); trade?.load(s.trade); tuning?.load(s.tuning); delivery?.load(s.delivery); law?.load(s.law); arsenal?.load(s.arsenal); crew.dismiss(); closet?.load(s.closet); pocket?.load(s.pocket); deep?.load(s.deep); youth?.load(s.youth); feud?.load(s.feud); khar?.load(s.khar); Object.assign(ESTATE, s.estate); works.load(s.works); house.load(s.house); Object.assign(training, s.training); training.set = null;
  Object.assign(story, s.story, { told: new Set(s.story.told), queue: [], words: [], cues: [], calm: 0, page: null, t: 0 }); if (story.stage === 'dash') story.stage = 'wait'; Object.assign(descent, s.descent, { said: new Set(s.descent.said), lines: [], words: [], cues: [], hush: 6, arrive: -9, t: 0 });
  Object.assign(passage, s.passage, { door: s.passage.doorOpen ? 1 : 0, gate: s.passage.gateOpen ? 1 : 0 }); passage.set(s.era);
  if (crew.here) for (const m of crew.men) arena.remove(m.f); crew.turns.clear(); crew.here = s.era && s.here >= 0 ? crew.posts[s.here] : null; crew.truce = s.truce; crew.words = []; crew.drops = s.drops.map((d) => ({ ...d })); crew.won = null;
  s.posts.forEach((q, i) => { const p = crew.posts[i]; Object.assign(p, pick(q, ['torn', 'cleared', 'away'])); p.men.forEach((m, k) => { m.settle(); const o = q.men?.[k]; if (!o) return; setBody(m.ctrl, o.body); m.f.hp = o.hp; m.out = o.out; m.away = o.away; m.f.armed = o.armed; if (o.out) { m.f.gone = true; if (!o.away) { m.f.hp = 0; m.f.revive(1); } } else if (o.mind === 'fight' || o.mind === 'search') { m.mind = 'search'; m.last = { ...s.hero.pos }; m.alarm = 0.6; } }); if (p === crew.here) for (const m of p.men) if (!m.away) arena.add(m.f); });
  trail.clear(); if (s.era && s.mate) { mate.join({ ...s.mate.body.pos, yaw: s.mate.body.yaw }, trail); setBody(mate.ctrl, { ...s.mate.body, mode: s.mate.body.mode === 'swim' ? 'swim' : 'ground', hold: null }); if (s.mate.riding) mate.mode = 'ride'; Object.assign(mate.f, pick(s.mate, FIGHTER)); mate.i = trail.end; } else mate.leave();
  fans.clear(); s.fans.list.forEach((q, i) => { const f = fans.list[i]; Object.assign(f, pick(q, ['talked', 'met', 'loves', 'gone', 'here', 'wait'])); if (q.here) f.ctrl.teleport(q.pos.x, q.pos.z, q.yaw, q.pos.y + 0.5); f.gone = !!q.gone; f.way = null; f.fresh = true; f.heart = 0; f.stuck = 0; }); fans.with = fans.list.find((f) => f.name === s.fans.with && f.here) ?? null;
}

/** What to call the place somebody is standing in. */
export function placeName(p, era = 1) {
  const up = p.y - groundHeight(p.x, p.z, p.y); if (p.y < -14 && isDeep(p.x, p.z)) return deepName(p); if (isBelow(p.x, p.z, p.y)) return p.y > -47 && Math.max(Math.abs(p.x), Math.abs(p.z + 44)) < 10 ? 'The long stair' : 'Diya Ghat, in Neeche'; if (inTank(p.x, p.z, p.y)) return 'In the bathing tank'; if (inWell(p.x, p.z)) return p.y < -WELL.depth + 2 ? 'The foot of the stepwell' : 'The stepwell stairs';
  if (era && inHaveli(p)) return p.y > HAVELI.Y2 - 1 ? 'The haveli roof' : p.y > HAVELI.Y1 - 1 ? 'Upstairs in the haveli' : 'The haveli'; if (era && ESTATE.garage && inShop(p)) return 'The garage'; if (era && indoors(p)) return 'Surya Gym'; if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 188 && !inMetro(p.x, p.z, 4)) return `${up > 2.6 ? 'Above ' : ''}${regionName(p.x, p.z, p.y)}`; if (up > 2.2 && p.x < 200) return 'On the rooftops'; if (p.x > 2396) return p.y > 40 ? 'The roof of Kesari Tower' : up > 2.2 ? 'Above Kharghar' : Math.hypot(p.x - 2640, p.z - 8) < 40 ? 'The lion square, Kharghar' : 'The avenues of Kharghar'; if (isChowk(p.x, p.z)) return 'The square'; if (Math.abs(p.x) < 8) return p.z > 0 ? 'The south bazaar' : 'The north bazaar'; return `The ${Math.abs(p.x) > Math.abs(p.z) ? (p.x > 0 ? 'eastern' : 'western') : p.z > 0 ? 'southern' : 'northern'} lanes`;
}

// ------------------------------------------------------------------ keeping it
/** The map was drawn again and the city moved east. Whatever a saved game from before that says about places is moved with it; whoever stood on the old road wakes up at the east gate. */
function redrawn(s) { const go = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { for (const q of o) go(q); return; } if (num(o.x) && num(o.z) && Math.abs(o.z) < 420) { if (o.x > 600 && o.x < 1200) o.x += 1760; else if (o.x > 186 && o.x <= 600) Object.assign(o, { x: 174, z: 36, ...(num(o.y) && { y: 0.6 }) }); } for (const k of Object.keys(o)) go(o[k]); }; go(s); for (const q of s.wheels?.street ?? []) { if (q[1] > 600 && q[1] < 1200) q[1] += 1760; else if (q[1] > 186 && q[1] <= 600) { q[1] = 170; q[2] = 30; } } s.map = MAP; }
/** A saved game that can be trusted, or null. Anything odd in it is refused as a whole. */
export function check(s) {
  try {
    if (!s || s.v !== VERSION || (s.era !== 0 && s.era !== 1) || !num(s.t) || !num(s.played)) return null; if ((s.map ?? 1) < 2) redrawn(s); if (s.map !== MAP) { s.map = MAP; s.moved = true; } const p = s.hero.pos; if (![p.x, p.y, p.z, s.hero.yaw].every(num) || p.z < -5400 || p.z > 1100 || p.x < -1500 || p.x > 5600 || p.y < -105 || p.y > 420) return null;
    if (s.posts.length !== 5 || s.fans.list.length !== 3 || !num(s.works.money) || !Array.isArray(s.works.book) || s.estate.haveli < 0 || s.estate.haveli > 4 || !Array.isArray(s.story.told) || !Array.isArray(s.descent.said) || !s.training || !s.passage || !s.house) return null;
    if (s.services && !Services.good(s.services)) return null; if (s.keepsakes && !Keepsakes.good(s.keepsakes)) return null; if (s.ending && !Ending.good(s.ending)) return null; if (s.youth && (![null, 'boy', 'teen'].includes(s.youth.age) || !Array.isArray(s.youth.said) || ![2, 3].includes(s.youth.pals.length) || !num(s.youth.kite.s))) return null; if (s.feud && (typeof s.feud.stage !== 'string' || ![1, 2, 3].includes(s.feud.part) || !num(s.feud.hp))) return null; if (s.khar && (typeof s.khar.stage !== 'string' || !Array.isArray(s.khar.said) || ![null, 'empire'].includes(s.khar.end))) return null; if (s.deep && (![s.deep.colour, s.deep.height, s.deep.water].every((v) => [0, 1, 2, 3].includes(v)) || !Array.isArray(s.deep.said) || !Array.isArray(s.deep.fixed) || !s.deep.works || (s.deep.palace && !Palace.good(s.deep.palace)))) return null; if (s.law && !Law.good(s.law)) return null; if (s.arsenal && !Arsenal.good(s.arsenal)) return null; if (s.pocket && !Collection.good(s.pocket)) return null; if (s.closet && !Wardrobe.good(s.closet)) return null; if (s.adventure && !Adventure.good(s.adventure)) return null; /* all of these came later: a game saved before them is still a game */
    return s;
  } catch { return null; }
}
const tidy = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v), sum = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
/** The whole game as one line of letters, to carry to another machine. */
export function toCode(s) { const t = JSON.stringify(s, tidy), b = btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `MB${VERSION}.${sum(b)}.${b}`; }
export function fromCode(code) { try { const [a, h, b] = String(code).replace(/\s+/g, '').split('.'); if (a !== `MB${VERSION}` || sum(b) !== h) return null; return check(JSON.parse(decodeURIComponent(escape(atob(b.replace(/-/g, '+').replace(/_/g, '/')))))); } catch { return null; } }

export const BACKUP = `${KEY} (spare)`;
export class Shelf {
  /** store: something with getItem and setItem, or nothing at all, in which case it only lasts until the page is closed.
   *  Everything is kept twice, under two names: if the main copy is ever unreadable (a half-written
   *  value, a browser tidying up), the spare is read instead. A readable main copy is always
   *  trusted as it stands, so forgetting a game is never undone by the spare. */
  constructor(store) {
    this.store = store; const read = (key) => { try { const all = JSON.parse(store?.getItem(key) ?? 'null'); return all && typeof all === 'object' && ('auto' in all || 'slots' in all) ? all : null; } catch { return null; } };
    const all = read(KEY) ?? read(BACKUP);
    this.auto = check(all?.auto); this.slots = Array.from({ length: SLOTS }, (_, i) => check(all?.slots?.[i])); this.kept = true;
  }
  #put() {
    const text = JSON.stringify({ auto: this.auto, slots: this.slots }, tidy); let kept = false;
    try { this.store.setItem(BACKUP, text); kept = true; } catch { /* no room for the spare: the main copy still matters more */ }
    try { this.store.setItem(KEY, text); kept = true; } catch { /* the spare, if it landed, is what will be read back */ }
    this.kept = kept; return this.kept;
  }
  remember(s) { this.auto = JSON.parse(JSON.stringify(s, tidy)); return this.#put(); }
  keep(i, s) { this.slots[i] = JSON.parse(JSON.stringify(s, tidy)); return this.#put(); }
  forget() { this.auto = null; return this.#put(); }
}
