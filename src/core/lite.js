// Is this a telephone? Then everything that is fetched is made lighter on its way in: bodies with a quarter of their triangles, machines that
// change to their simple selves sooner. Decided once, before anything is fetched. Pure settings: no rendering.
import { QUALITIES } from './settings.js';
const q = new URLSearchParams(globalThis.location?.search ?? ''); let kept = {}; try { kept = JSON.parse(globalThis.localStorage?.getItem('neeche') ?? '{}'); } catch { /* the usual */ }
export const PHONE = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
/** What the picture is set to when nobody has said anything, and once for everybody whose telephone still has the old setting. */
export const first = PHONE ? 'phone' : 'high', renew = PHONE && !kept.phoned;
const asked = q.get('quality'), now = QUALITIES.includes(asked) ? asked : renew ? 'phone' : QUALITIES.includes(kept.quality) ? kept.quality : first; /* a kept value from another build cannot lighten (or fail to lighten) the wrong game */
export const lite = { on: now === 'phone', people: 0.24, near: { bike: 5, car: 4.5 } };
