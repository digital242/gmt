// Plays the built game in a real browser and checks the promises of phases 1 to 3.
// npm run build && npm run test:browser          (software rendering: the picture is slow, the results are not affected)
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { cpus } from 'node:os';
import { extname, join } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname, shots = new URL('./shots/', import.meta.url).pathname; mkdirSync(shots, { recursive: true });
const require = createRequire(import.meta.url); const { chromium } = await import('playwright').catch(() => ({ chromium: require('/opt/node22/lib/node_modules/playwright').chromium }));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const policy = "default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'"; // a strict host; eval is allowed only because Playwright's own waits use it
const server = createServer((q, r) => { try { r.setHeader('content-security-policy', policy); const f = join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); } catch { r.statusCode = 404; r.end(); } }).listen(0); const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

async function visit(pages, query, size = { width: 640, height: 360 }) {
  const page = await browser.newPage({ viewport: size }); pages.push(page); const log = { errors: [], navigations: 0, fonts: [], outside: [] };
  page.on('pageerror', (e) => log.errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text())); page.on('framenavigated', () => log.navigations++);
  page.on('request', (q) => { if (/\.(woff2?|ttf|otf)/.test(q.url())) log.fonts.push(q.url()); if (!q.url().startsWith(url) && !/^(data|blob):/.test(q.url())) log.outside.push(q.url()); });
  await page.goto(url + '?quality=low&fixed' + query); await page.waitForFunction('window.__neeche', null, { timeout: 25000 }); return { page, log };
}
const helpers = () => { window.T = { N: __neeche, inp: (o = {}) => ({ x: 0, y: 0, sprint: false, jump: false, duck: false, guard: false, look: { x: 0, y: 0 }, zoom: 0, ...o, pressed: new Set(o.press ?? []) }) }; T.go = (s, o = {}, each) => { for (let i = 0; i < s * 60; i++) { T.N.cam.yaw = o.yaw ?? T.N.cam.yaw; const q = T.inp(i ? { ...o, press: [] } : o); T.N.simulate(1 / 60, q); T.N.pressed(q); each?.(i); } }; };
const park = async (page) => { await page.evaluate('__neeche.stop()'); await page.waitForFunction('__neeche.cast.baby && __neeche.cast.veer', null, { timeout: 25000 }); await page.evaluate(helpers); };
const only = process.argv[2], jobs = []; const check = (name, fn) => { if (!only || name.includes(only)) jobs.push(async () => { const t = Date.now(), pages = []; try { await fn((...a) => visit(pages, ...a)); console.log(`ok    ${name}  (${((Date.now() - t) / 1000).toFixed(1)} s)`); return true; } catch (e) { console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 12).join('\n      ')}`); return false; } finally { for (const p of pages) await p.close().catch(() => {}); } }); };

check('story: one unbroken world from crawling baby to the stepwell floor', async (open) => {
  const { page, log } = await open('&skip'); await park(page);
  const r = await page.evaluate(() => {
    const { N, go } = T, scene = N.scene, H = N.hero, out = { jumps: 0, holes: 0 }; let px = H.pos.x, pz = H.pos.z, py = H.pos.y;
    const watch = () => { const d = Math.hypot(H.pos.x - px, H.pos.z - pz, H.pos.y - py); if (d > 0.6) out.jumps++; px = H.pos.x; pz = H.pos.z; py = H.pos.y; N.city.update(px, pz, 2); if (![...N.city.chunks.values()].some((c) => px >= c.x0 && px < c.x0 + 40 && pz >= c.z0 && pz < c.z0 + 40)) out.holes++; };
    const start = { era: N.era, who: N.who }; let t = 0; while (N.era === 0 && t < 90) { const a = Math.atan2(H.pos.x - 0, H.pos.z - 15.5); go(0.25, { y: N.changing ? 0 : 1, yaw: a }, watch); t += 0.25; }
    out.crawl = t; out.grown = { era: N.era, who: N.who, z: H.pos.z }; go(0.2, {}, watch); const v0 = H.pos.z; go(0.7, { y: 1, yaw: Math.PI }, watch); out.controlDuringChange = H.pos.z - v0; go(4, {}, watch); out.done = !N.changing;
    let g = 0; while (!N.city.ready(H.pos.x, H.pos.z, 60) && g++ < 3000) N.city.update(H.pos.x, H.pos.z, 40); go(14, { yaw: 0 }); for (let i = 0; i < 60; i++) go(0.25, { y: 1, yaw: Math.atan2(H.pos.x, H.pos.z + 19) }, watch);
    return { ...out, start, bottom: H.pos.y, sameScene: scene === N.scene, scenes: performance.getEntriesByType('navigation').length, goal: document.querySelector('#goal b').textContent };
  });
  assert.deepEqual(r.start, { era: 0, who: 'baby' }); assert.equal(r.grown.who, 'veer'); assert.ok(r.grown.z < 18.5); assert.ok(r.controlDuringChange > 0.8, `control came back late: ${r.controlDuringChange}`); assert.ok(r.done && r.sameScene); assert.equal(r.jumps, 0); assert.equal(r.holes, 0); assert.ok(r.bottom < -11.9, `ended at ${r.bottom}`); assert.equal(r.goal, 'The door knows you'); assert.equal(log.navigations, 1); assert.deepEqual(log.errors, []); assert.deepEqual(log.outside, []);
});
check('streaming: sprint across the whole city, the ground is always there and memory stays level', async (open) => {
  const { page, log } = await open('&skip'); await park(page);
  const r = await page.evaluate(() => {
    const { N, go } = T, H = N.hero; N.grow(1, 0.3); go(0.5); N.crew.era(false); let g = 0; while (!N.city.ready(H.pos.x, H.pos.z, 90) && g++ < 3000) N.city.update(H.pos.x, H.pos.z, 40);
    const out = { near: 1e9, max: 0, geo: 0, path: 0, slices: [] }, legs = [[1.5, 112], [110, 112], [110, -112], [0, -112], [-110, -112], [-110, 112], [1.5, 112]]; H.teleport(1.5, 60);
    for (const [x, z] of legs) for (let k = 0; k < 260 && Math.hypot(x - H.pos.x, z - H.pos.z) > 2.5; k++) {
      const p = { ...H.pos }; go(1 / 6, { y: 1, sprint: true, jump: k % 9 === 0, yaw: Math.atan2(H.pos.x - x, H.pos.z - z) }); out.path += Math.hypot(H.pos.x - p.x, H.pos.z - p.z);
      for (let i = 0; i < 10; i++) { const t = performance.now(); N.city.update(H.pos.x, H.pos.z, 3.5); out.slices.push(performance.now() - t); }         // ten frames' worth of building time
      let near = 1e9; for (let a = 0; a < 6.28; a += 0.4) for (let d = 0; d < 170; d += 20) { const qx = Math.floor((H.pos.x + Math.cos(a) * d) / 40), qz = Math.floor((H.pos.z + Math.sin(a) * d) / 40); if (!N.city.chunks.has(`${qx},${qz}`)) near = Math.min(near, d); }
      out.near = Math.min(out.near, near); out.max = Math.max(out.max, N.city.chunks.size); }
    out.slices.sort((a, b) => a - b); return { near: out.near, max: out.max, path: out.path, p95: out.slices[Math.floor(out.slices.length * 0.95)], dropped: N.city.stats.dropped, end: H.pos };
  });
  console.log(`      ran ${r.path.toFixed(0)} m, nearest unbuilt ground ${r.near > 1e8 ? 'beyond 170' : r.near} m, at most ${r.max} chunks, 95% of building slices under ${r.p95.toFixed(1)} ms`);
  assert.ok(r.path > 750, `path ${r.path}`); assert.ok(r.near >= 80, `unbuilt ground at ${r.near} m`); assert.ok(r.max < 130); assert.ok(r.dropped > 40); assert.deepEqual(log.errors, []);
});
check('real keys: the title is over live play, movement, jump, pause and settings all answer', async (open) => {
  const { page, log } = await open('', { width: 384, height: 216 }); assert.ok(await page.evaluate('__neeche.city.chunks.size > 3 && !__neeche.started')); await page.screenshot({ path: shots + 'title.png' });
  await page.waitForFunction('__neeche.cast.baby', null, { timeout: 25000 }); const z0 = await page.evaluate('__neeche.hero.pos.z'); await page.keyboard.down('w'); await page.waitForFunction((z) => __neeche.hero.pos.z < z - 0.4, z0, { timeout: 25000 }); await page.keyboard.up('w'); assert.ok(await page.evaluate('__neeche.started'));
  await page.keyboard.press('Escape'); await page.waitForFunction("!document.querySelector('#menu').hidden", null, { timeout: 15000 }); const c = await page.evaluate('__neeche.clock'); await page.waitForTimeout(500); assert.equal(await page.evaluate('__neeche.clock'), c); await page.selectOption('select[name=quality]', 'medium'); assert.equal(await page.evaluate('__neeche.options.quality'), 'medium'); await page.selectOption('select[name=quality]', 'low'); await page.screenshot({ path: shots + 'pause.png' }); await page.click('#resume'); await page.waitForFunction((v) => __neeche.clock > v, c, { timeout: 15000 });
  await page.waitForFunction('__neeche.cast.veer', null, { timeout: 25000 }); await page.evaluate('__neeche.hero.teleport(0, 30)'); await page.keyboard.press('t'); await page.waitForFunction('__neeche.who === "veer" && !__neeche.changing', null, { timeout: 40000 }); await page.keyboard.down('Space'); await page.waitForFunction('!__neeche.hero.grounded', null, { timeout: 15000 }); await page.keyboard.up('Space'); assert.deepEqual(log.errors, []);
});
check('new moves: climb a house, crouch a low gate, swim and dive, in one unbroken visit', async (open) => {
  const { page, log } = await open('&skip'); await park(page);
  const r = await page.evaluate(() => {
    const { N, go } = T, H = N.hero, out = { modes: new Set(), poses: new Set() }; N.grow(1, 0.3); go(0.5); const fill = () => { let g = 0; while (!N.city.ready(H.pos.x, H.pos.z, 60) && g++ < 3000) N.city.update(H.pos.x, H.pos.z, 40); }, watch = () => { out.modes.add(H.mode); };
    const finite = () => { let ok = true; N.scene.traverse((o) => { if (o.isBone && !o.matrixWorld.elements.every(Number.isFinite)) ok = false; }); return ok; };
    H.teleport(33, 43, Math.PI / 2); fill(); go(1, { y: 1, yaw: -Math.PI / 2 }, watch); go(0.1, { y: 1, jump: true, press: ['jump'], yaw: -Math.PI / 2 }, watch); go(9, { y: 1, jump: true, yaw: -Math.PI / 2 }, watch); out.roof = H.pos.y; out.finite = finite();
    H.teleport(-16, 0.5, Math.PI); fill(); go(3, { y: 1, yaw: 0 }, watch); out.swim = H.mode; go(2.5, { duck: true }, watch); out.under = H.under; out.floor = H.pos.y; N.water(0.1); go(4, {}, watch); out.up = !H.under; go(6, { y: 1, yaw: Math.PI / 2 * -1 }, watch); out.dry = H.mode === 'ground' && H.pos.y > -0.05; out.finite &&= finite();
    go(0.05, { press: ['duck'] }); out.crouched = H.crouching && H.height < 1.3; go(0.05, { press: ['duck'] }); out.stood = !H.crouching; return { ...out, modes: [...out.modes].sort() };
  });
  assert.deepEqual(r.modes, ['ground', 'hang', 'haul', 'leap', 'swim']); assert.ok(r.roof > 5, `roof ${r.roof}`); assert.equal(r.swim, 'swim'); assert.ok(r.under && r.floor < -3.3 && r.up && r.dry && r.crouched && r.stood && r.finite, JSON.stringify(r)); assert.equal(log.navigations, 1); assert.deepEqual(log.errors, []);
});
check('vehicles: absent for the baby, then board, drive at speed with the city always built ahead, get out', async (open) => {
  const { page, log } = await open('&skip'); await park(page); await page.waitForFunction('__neeche.folk.list.length >= 4', null, { timeout: 30000 });
  const r = await page.evaluate(() => {
    const { N, go } = T, H = N.hero, out = {}, G = N.garage, fill = () => { let g = 0; while (!N.city.ready(H.pos.x, H.pos.z, 90) && g++ < 3000) N.city.update(H.pos.x, H.pos.z, 40); }; out.hidden = G.list.every((v) => !v.model.root.visible); N.grow(1, 0.3); go(0.5); out.hers = N.garage.nearest(G.list[0].exit())?.kind === 'car'; H.teleport(G.list[0].exit().x, G.list[0].exit().z); go(0.1); out.hers &&= N.near === null; N.story.hire(N.story.now, true); N.mate.leave(); N.crew.era(false); out.shown = G.list.every((v) => v.model.root.visible);
    out.trips = G.list.map((v) => {
      { const q = v.exit(); H.teleport(q.x, q.z); } fill(); go(0.1); const near = N.near === v; go(0.05, { press: ['use'] }); const seated = G.ride === v, t = { kind: v.kind, near, seated, top: 0, unbuilt: 1e9, jump: 0 }; v.pos.x = 1.5; v.pos.z = 40; v.yaw = 0; v.vel.x = v.vel.z = 0; go(0.05); fill(); let px = H.pos.x, pz = H.pos.z;
      for (let i = 0; i < 80 && v.pos.z < 150; i++) { go(1 / 12, { y: 1, ay: 1, ax: 0 }); for (let k = 0; k < 5; k++) N.city.update(H.pos.x, H.pos.z, 5); t.top = Math.max(t.top, v.v); t.jump = Math.max(t.jump, Math.hypot(H.pos.x - px, H.pos.z - pz)); px = H.pos.x; pz = H.pos.z; for (let a = 0; a < 6.28; a += 0.4) for (let d = 0; d < 130; d += 20) if (!N.city.chunks.has(`${Math.floor((px + Math.cos(a) * d) / 40)},${Math.floor((pz + Math.sin(a) * d) / 40)}`)) t.unbuilt = Math.min(t.unbuilt, d); }
      go(0.05, { press: ['use'] }); t.braking = G.leaving || !G.ride; go(6); t.out = !G.ride && H.grounded && Math.hypot(H.pos.x - v.pos.x, H.pos.z - v.pos.z) < 4; t.stays = [v.pos.x, v.pos.z]; go(0.5); t.stays = t.stays[0] === v.pos.x && t.stays[1] === v.pos.z; return t; });
    H.teleport(33, 0); fill(); const c = G.list[0]; N.board(c); out.closest = 9; out.met = 0; for (const p of N.folk.list.slice(0, 4)) { Object.assign(c.pos, { x: 33, z: 0 }); c.yaw = c.v = c.vel.x = c.vel.z = 0; Object.assign(p.pos, { x: 33, y: 0.05, z: 14 }); go(4, { y: 1, ay: 1, ax: 0 }, () => { const dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); out.closest = Math.min(out.closest, Math.max(Math.abs(dx * s + dz * k) - 2.5, Math.abs(dx * k - dz * s) - 0.96)); }); out.met++; }
    N.grow(0, 0.3); go(0.4); out.babyWalks = !G.ride && G.list.every((v) => !v.model.root.visible) && N.who === 'baby'; return out;
  });
  assert.ok(r.hidden && r.shown && r.hers); for (const t of r.trips) { console.log(`      ${t.kind}: ${t.top.toFixed(1)} m/s, nearest unbuilt ground ${t.unbuilt > 1e8 ? 'beyond 130' : t.unbuilt} m`); assert.ok(t.near && t.seated && t.braking && t.out && t.stays, JSON.stringify(t)); assert.ok(t.top > 14 && t.unbuilt >= 60 && t.jump < 2.2, JSON.stringify(t)); } console.log(`      closest anyone in the road came to the car's side: ${r.closest.toFixed(2)} m`); assert.ok(r.met === 4 && r.closest > 0, `${r.closest}`); assert.ok(r.babyWalks); assert.equal(log.navigations, 1); assert.deepEqual(log.errors, []);
});
check('driving keys: E gets in, W drives, E gets out', async (open) => {
  const { page, log } = await open('&skip', { width: 384, height: 216 }); await page.waitForFunction('__neeche.cast.tara && __neeche.garage', null, { timeout: 25000 }); await page.evaluate('__neeche.grow(1, 0.3)'); await page.waitForFunction('!__neeche.changing', null, { timeout: 30000 }); await page.evaluate('{ __neeche.story.hire(__neeche.story.now, true); const q = __neeche.garage.list[0].exit(__neeche.mate.pos); __neeche.hero.teleport(q.x, q.z); }'); await page.waitForFunction("document.querySelector('#prompt').textContent.includes('Drive the Maharani')", null, { timeout: 20000 });
  await page.keyboard.press('e'); await page.waitForFunction("__neeche.garage.ride?.kind === 'car'", null, { timeout: 15000 }); await page.keyboard.down('w'); await page.waitForFunction('__neeche.garage.ride.v > 3', null, { timeout: 25000 }); await page.screenshot({ path: shots + 'car.png' }); await page.keyboard.up('w'); await page.keyboard.press('e'); await page.waitForFunction('!__neeche.garage.ride', null, { timeout: 25000 }); assert.deepEqual(log.errors, []);
});
const FIGHT = () => { const { N, go } = T, V = N.veer, H = N.hero; T.fill = (r = 60) => { let g = 0; while (!N.city.ready(H.pos.x, H.pos.z, r) && g++ < 3000) N.city.update(H.pos.x, H.pos.z, 40); }; T.to = (x, z) => Math.atan2(H.pos.x - x, H.pos.z - z); T.walk = (x, z, until, sec = 12) => { for (let i = 0; i < sec * 10 && !until(); i++) go(0.1, { y: 1, yaw: T.to(x, z) }); return until(); };
  T.brawl = (sec) => { for (let i = 0; i < sec * 6; i++) { const m = N.crew.men.filter((q) => !q.out).sort((a, b) => a.f.far(V) - b.f.far(V))[0]; if (!m) break; const d = m.f.far(V), yaw = T.to(m.pos.x, m.pos.z), q = N.crew.men.find((e) => e.f.state === 'attack' && !e.f.landed && e.f.target === V && e.f.t > e.f.move.hit - 0.4)?.f; if (q) go(1 / 6, { yaw, guard: !q.move.crush, x: q.move.crush ? 1 : 0, press: q.move.crush ? ['jump'] : [] }); else go(1 / 6, { yaw, y: d > 1.7 ? 1 : 0, press: d < 2.2 && i % 2 ? ['light'] : [] }); } }; };
check('Tara: she brakes short, you mend the engine, she hires you, rides with you, and you can be her', async (open) => {
  const { page, log } = await open('&skip'); await park(page); await page.waitForFunction('__neeche.cast.tara && __neeche.gang.pool.length >= 4', null, { timeout: 30000 }); await page.evaluate(FIGHT);
  const r = await page.evaluate(() => {
    const { N, go } = T, H = N.hero, V = N.veer, c = N.garage.list[0], out = { baby: N.mate.here || N.crew.men.length || N.gang.books.some((b) => b.visible) }; N.grow(1, 0.3); go(0.5); H.teleport(33, 20, 0); T.fill(); out.closest = 9; out.fast = 0;
    go(7, {}, () => { out.fast = Math.max(out.fast, c.v); const dx = H.pos.x - c.pos.x, dz = H.pos.z - c.pos.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); out.closest = Math.min(out.closest, Math.max(Math.abs(dx * s + dz * k) - 2.55, Math.abs(dx * k - dz * s) - 0.96)); }); out.stage = N.story.stage; out.hurt = V.max - V.hp;
    T.walk(c.pos.x, c.pos.z, () => N.act?.text === 'Fix the engine'); go(0.05, { press: ['use'] }); out.mending = V.state; go(4); out.hired = N.story.hired && N.mate.here && N.mate.f.far(V) < 4; go(1);
    { const q = c.exit(N.mate.pos); H.teleport(q.x, q.z, c.yaw); } go(0.3); go(0.05, { press: ['use'] }); go(3); out.riding = [N.garage.ride?.kind, N.mate.mode]; go(2, { y: -1, ay: -1, ax: 0 }); go(0.05, { press: ['use'] }); go(4); out.outside = [N.garage.ride, N.mate.mode, N.mate.f.far(V) < 6];
    H.teleport(33, 0, 0); T.fill(); go(3); const z = H.pos.z; go(6, { y: 1, yaw: Math.PI }); out.followed = [Math.abs(H.pos.z - z) > 20, N.mate.d < 9]; go(1.5); const a = { ...H.pos }, b = { ...N.mate.pos }; go(0.05, { press: ['swap'] }); out.swap = [N.who, Math.hypot(H.pos.x - b.x, H.pos.z - b.z) < 0.3, Math.hypot(N.mate.pos.x - a.x, N.mate.pos.z - a.z) < 0.3, N.mate.f.name, N.cast.veer.root.visible && N.cast.tara.root.visible]; go(1, { y: 1 }); go(0.05, { press: ['swap'] }); out.back = N.who; return out;
  });
  console.log(`      she reached ${r.fast.toFixed(1)} m/s and stopped ${r.closest.toFixed(2)} m from him`);
  assert.ok(!r.baby); assert.ok(r.fast > 5 && r.closest > 0.2 && r.closest < 2.5, JSON.stringify(r)); assert.equal(r.stage, 'stall'); assert.equal(r.hurt, 0); assert.equal(r.mending, 'busy'); assert.ok(r.hired); assert.deepEqual(r.riding, ['car', 'ride']); assert.deepEqual(r.outside, [null, 'follow', true]); assert.deepEqual(r.followed, [true, true]); assert.deepEqual(r.swap, ['tara', true, true, 'Veer', true]); assert.equal(r.back, 'veer'); assert.equal(log.navigations, 1); assert.deepEqual(log.errors, []);
});
check('combat: win a street, tear the ledger, take a man from behind, lift a lathi, fall and get up where you fell', async (open) => {
  const { page, log } = await open('&skip'); await park(page); await page.waitForFunction('__neeche.cast.tara && __neeche.gang.pool.length >= 4', null, { timeout: 30000 }); await page.evaluate(FIGHT);
  const r = await page.evaluate(() => {
    const { N, go } = T, H = N.hero, V = N.veer, C = N.crew, out = {}, scene = N.scene; N.grow(1, 0.3); go(0.5); H.teleport(0, 58, 0); T.fill(); N.story.hire(N.story.now, true); go(2, { y: 1, yaw: Math.PI });
    out.drawn = [...N.gang.worn.values()].filter((p) => p.root.visible).length; T.brawl(40); out.cleared = C.here.cleared; out.hp = V.hp; const [x, z] = C.here.book; T.walk(x, z, () => N.act?.text === 'Tear up the ledger'); go(0.05, { press: ['use'] }); go(2); out.torn = N.story.torn; out.goal = document.querySelector('#goal b').textContent;
    N.mate.leave(); H.teleport(0, -58, 0); T.fill(); go(0.2); const men = C.men, m = men.find((q) => q.kind === 'lathi'); for (const q of men) { q.wait = 99; q.gaze = q.ctrl.yaw; } m.ctrl.teleport(0, -60, Math.PI); m.gaze = Math.PI; H.teleport(0, -56.5, Math.PI); go(0.05, { press: ['duck'] }); T.walk(0, -60, () => N.act?.short === 'Grab', 6); out.behind = [N.act?.text, m.mind]; go(0.05, { press: ['use'] }); go(1.8); out.quiet = [m.out, m.f.state, V.hp === V.max];
    T.walk(C.drops[0]?.x, C.drops[0]?.z, () => N.act?.short === 'Take', 5); go(0.05, { press: ['use'] }); out.armed = V.armed; go(0.05, { press: ['light'] }); const near = (o) => N.gang.sticks.some((k) => k.visible && Math.hypot(k.position.x - o.x, k.position.z - o.z) < 0.9 && k.position.y - o.y > 0.6); out.held = near(H.pos) && men.filter((q) => q.kind === 'lathi' && !q.out).every((q) => near(q.pos)); out.move = V.moveName; go(1);
    const p = { ...H.pos }; C.truce = 0; V.hp = 1; V.hurt({ pos: { x: p.x, y: p.y, z: p.z + 1 }, power: 1 }, { dmg: 30 }); out.fell = V.state; let t = 0, far = 0; while (V.state === 'out' && t < 20) { go(0.25); t += 0.25; far = Math.max(far, Math.hypot(H.pos.x - p.x, H.pos.z - p.z)); } go(1.5); out.up = [V.free, V.hp > 20, far < 3, t]; out.same = scene === N.scene;
    N.grow(0, 0.3); go(0.5); out.baby = [C.men.length, N.arena.fighters.length, N.gang.books.some((b) => b.visible), N.who]; go(0.05, { press: ['light'] }); out.pacifist = V.state; let ok = true; N.scene.traverse((o) => { if (o.isBone && !o.matrixWorld.elements.every(Number.isFinite)) ok = false; }); out.finite = ok; return out;
  });
  console.log(`      street cleared with ${r.hp.toFixed(0)} health left; got up after ${r.up[3]} s`);
  assert.equal(r.drawn, 2); assert.ok(r.cleared && r.torn === 1, JSON.stringify(r)); assert.match(r.goal, /1 of 5/); assert.deepEqual(r.behind, ['Take him down', 'post']); assert.deepEqual(r.quiet, [true, 'out', true]); assert.ok(r.armed > 5 && r.held, 'the lathi is in his hands, where it can be seen'); assert.equal(r.move, 'sweep'); assert.equal(r.fell, 'out'); assert.deepEqual(r.up.slice(0, 3), [true, true, true]); assert.ok(r.same && r.finite); assert.deepEqual(r.baby, [0, 0, false, 'baby']); assert.equal(r.pacifist, 'free'); assert.equal(log.navigations, 1); assert.deepEqual(log.errors, []);
});
check('fighting keys: J strikes, F is heavy, L guards, Space dodges in a fight and jumps outside one', async (open) => {
  const { page, log } = await open('&skip', { width: 384, height: 216 }); await page.waitForFunction('__neeche.cast.tara && __neeche.garage', null, { timeout: 30000 }); await page.evaluate('__neeche.hero.teleport(0, 30); __neeche.grow(1, 0.3)'); await page.waitForFunction('!__neeche.changing', null, { timeout: 30000 }); const until = (q) => page.waitForFunction(q, null, { timeout: 20000, polling: 20 });
  await page.evaluate(() => { const V = __neeche.veer; window.moves = []; const f = V.start; V.start = function (n, ...a) { moves.push(n); return f.call(this, n, ...a); }; const d = V.dodge; V.dodge = function (...a) { moves.push('dodge'); return d.apply(this, a); }; });
  await page.keyboard.press('j'); await until("moves.includes('jab')"); await until('__neeche.veer.free'); await page.keyboard.press('f'); await until("moves.includes('haymaker')"); await until('__neeche.veer.free'); await page.keyboard.down('l'); await until('__neeche.veer.guarding'); await page.keyboard.up('l'); await until('!__neeche.veer.guarding'); await page.keyboard.down('Space'); await until('!__neeche.hero.grounded'); await page.keyboard.up('Space'); assert.ok(!(await page.evaluate("moves.includes('dodge')")));
  await page.evaluate('__neeche.hero.teleport(0, 66, 0)'); await until('__neeche.fight > 0'); await until('__neeche.veer.free && __neeche.hero.grounded'); await page.keyboard.press('Space'); await until("moves.includes('dodge')"); assert.deepEqual(log.errors, []);
});
check('type: Inter Bold and nothing else, on the page, in the signs and in the files', async (open) => {
  const { page, log } = await open('&skip'); await page.evaluate('__neeche.stop()');
  const r = await page.evaluate(() => { __neeche.ui.menu(true); __neeche.ui.debug('x'); const bad = []; for (const e of document.querySelectorAll('body, body *')) for (const p of [null, '::before', '::after']) { const s = getComputedStyle(e, p); if (s.fontFamily !== 'Inter' || s.fontWeight !== '700' || s.fontStyle !== 'normal') bad.push(`${e.tagName}${p ?? ''} ${s.fontFamily} ${s.fontWeight}`); } return { bad: [...new Set(bad)].slice(0, 9), faces: [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`), signs: __neeche.city.signs.size }; });
  assert.deepEqual(r.bad, []); assert.deepEqual(r.faces, ['Inter 700 loaded']); assert.equal(new Set(log.fonts).size, 1); assert.match(log.fonts[0], /inter-latin-700-normal/);
  const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)])), all = files(root), fonts = all.filter((f) => /\.(woff2?|ttf|otf|eot)$/.test(f)); assert.equal(fonts.length, 1);
  const src = files(new URL('../src/', import.meta.url).pathname).map((f) => readFileSync(f, 'utf8')).join('\n'); for (const m of src.matchAll(/\.font = `([^`]+)`/g)) assert.match(m[1], /^700 .*px Inter$/);
});
check('no levels and no loading screens anywhere in the code', async (open) => {
  const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)])), src = files(new URL('../src/', import.meta.url).pathname).filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')), html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.equal(src.join('\n').match(/new THREE\.Scene\(\)/g).length, 2, 'one world, plus the off-screen sky used for reflections'); assert.doesNotMatch(src.join('\n'), /loadLevel|loadScene|nextLevel|changeScene|location\.(href|assign|reload)/); assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ''), /loading|progress|spinner|level/i);
  const { page } = await open('&skip'); assert.doesNotMatch(await page.evaluate('document.body.innerText'), /loading|level \d/i);
});
// A few at a time: every page draws in software, and too many at once would starve each other of processor time.
const ok = []; await Promise.all(Array.from({ length: Math.max(1, Math.min(3, cpus().length - 1)) }, async () => { while (jobs.length) ok.push(await jobs.shift()()); })); await browser.close(); server.close(); console.log(`${ok.filter(Boolean).length} of ${ok.length} passed`); process.exit(ok.every(Boolean) ? 0 : 1);
