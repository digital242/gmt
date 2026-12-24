// Gear from the shop, worn over whatever else he has on: the same skin and bones, one layer further out.
import { attach, person } from './people.js';

export class Extras {
  constructor() { this.made = new Map(); this.coming = new Set(); }
  /** ids: what this body should have on just now. shape: '', '_fit' or '_buff'. */
  wear(who, shape, ids) {
    let q = this.made.get(who); if (!q) { if (!ids.length) return; this.made.set(who, (q = { on: new Map(), hair: null })); }
    for (const id of ids) { if (q.on.has(id)) { for (const o of q.on.get(id)) o.visible = true; continue; } const key = `${who.name} ${id}`; if (this.coming.has(key)) continue; this.coming.add(key); person(`gear_${id}${shape}`).then((g) => { q.on.set(id, attach(who.root.children[0], g.root.children[0])); }).catch((e) => console.error(`gear_${id} could not be fetched.`, e)).finally(() => this.coming.delete(key)); }
    for (const [id, list] of q.on) if (!ids.includes(id)) for (const o of list) o.visible = false; who.covered = ids.includes('hood') && q.on.has('hood');
    if (!q.hair) { q.hair = []; who.root.traverse((o) => { if (o.isMesh && /hair|curl/i.test(o.material.name)) q.hair.push(o); }); } if (who.covered) for (const o of q.hair) o.visible = false; else if (q.was) for (const o of q.hair) o.visible = !who.helmet && !who.hooded; q.was = who.covered;
  }
}
