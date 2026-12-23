// Plays the built game in a real browser and checks the promises of phase 1.
// npm run build && npm run test:browser          (software rendering: the picture is slow, the results are not affected)
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname, shots = new URL('./shots/', import.meta.url).pathname; mkdirSync(shots, { recursive: true });
const require = createRequire(import.meta.url); const { chromium } = await import('playwright').catch(() => ({ chromium: require('/opt/node22/lib/node_modules/playwright').chromium }));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const policy = "default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'"; // a strict host; eval is allowed only because Playwright's own waits use it
const server = createServer((q, r) => { try { r.setHeader('content-security-policy', policy); const f = join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); } catch { r.statusCode = 404; r.end(); } }).listen(0); const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

async function open(query, size = { width: 640, height: 360 }) {
  const page = await browser.newPage({ viewport: size }), log = { errors: [], navigations: 0, fonts: [], outside: [] };
  page.on('pageerror', (e) => log.errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text())); page.on('framenavigated', () => log.navigations++);
  page.on('request', (q) => { if (/\.(woff2?|ttf|otf)/.test(q.url())) log.fonts.push(q.url()); if (!q.url().startsWith(url) && !/^(data|blob):/.test(q.url())) log.outside.push(q.url()); });
  await page.goto(url + '?quality=low&fixed' + query); await page.waitForFunction('window.__neeche', null, { timeout: 25000 }); return { page, log };
}
const helpers = () => { window.T = { N: __neeche, inp: (o = {}) => ({ x: 0, y: 0, sprint: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, pressed: new Set(), ...o }) }; T.go = (s, o = {}, each) => { for (let i = 0; i < s * 60; i++) { T.N.cam.yaw = o.yaw ?? T.N.cam.yaw; T.N.simulate(1 / 60, T.inp(o)); each?.(i); } }; };
const park = async (page) => { await page.evaluate('__neeche.stop()'); await page.waitForFunction('__neeche.cast.baby && __neeche.cast.veer', null, { timeout: 25000 }); await page.evaluate(helpers); };
const only = process.argv[2], results = []; const check = (name, fn) => { if (!only || name.includes(only)) results.push((async () => { const t = Date.now(); try { await fn(); console.log(`ok    ${name}  (${((Date.now() - t) / 1000).toFixed(1)} s)`); return true; } catch (e) { console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 12).join('\n      ')}`); return false; } })()); };

check('story: one unbroken world from crawling baby to the stepwell floor', async () => {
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
check('streaming: sprint across the whole city, the ground is always there and memory stays level', async () => {
  const { page, log } = await open('&skip'); await park(page);
  const r = await page.evaluate(() => {
    const { N, go } = T, H = N.hero; N.grow(1, 0.3); go(0.5); let g = 0; while (!N.city.ready(H.pos.x, H.pos.z, 90) && g++ < 3000) N.city.update(H.pos.x, H.pos.z, 40);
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
check('real keys: the title is over live play, movement, jump, pause and settings all answer', async () => {
  const { page, log } = await open(''); assert.ok(await page.evaluate('__neeche.city.chunks.size > 3 && !__neeche.started')); await page.screenshot({ path: shots + 'title.png' });
  await page.waitForFunction('__neeche.cast.baby', null, { timeout: 25000 }); const z0 = await page.evaluate('__neeche.hero.pos.z'); await page.keyboard.down('w'); await page.waitForFunction((z) => __neeche.hero.pos.z < z - 0.4, z0, { timeout: 25000 }); await page.keyboard.up('w'); assert.ok(await page.evaluate('__neeche.started'));
  await page.keyboard.press('Escape'); await page.waitForFunction("!document.querySelector('#menu').hidden", null, { timeout: 15000 }); const c = await page.evaluate('__neeche.clock'); await page.waitForTimeout(500); assert.equal(await page.evaluate('__neeche.clock'), c); await page.selectOption('select[name=quality]', 'medium'); assert.equal(await page.evaluate('__neeche.options.quality'), 'medium'); await page.selectOption('select[name=quality]', 'low'); await page.screenshot({ path: shots + 'pause.png' }); await page.click('#resume'); await page.waitForFunction((v) => __neeche.clock > v, c, { timeout: 15000 });
  await page.waitForFunction('__neeche.cast.veer', null, { timeout: 25000 }); await page.keyboard.press('t'); await page.waitForFunction('__neeche.who === "veer" && !__neeche.changing', null, { timeout: 40000 }); await page.keyboard.down('Space'); await page.waitForFunction('!__neeche.hero.grounded', null, { timeout: 15000 }); await page.keyboard.up('Space'); assert.deepEqual(log.errors, []);
});
check('type: Inter Bold and nothing else, on the page, in the signs and in the files', async () => {
  const { page, log } = await open('&skip'); await page.evaluate('__neeche.stop()');
  const r = await page.evaluate(() => { __neeche.ui.menu(true); __neeche.ui.debug('x'); const bad = []; for (const e of document.querySelectorAll('body, body *')) for (const p of [null, '::before', '::after']) { const s = getComputedStyle(e, p); if (s.fontFamily !== 'Inter' || s.fontWeight !== '700' || s.fontStyle !== 'normal') bad.push(`${e.tagName}${p ?? ''} ${s.fontFamily} ${s.fontWeight}`); } return { bad: [...new Set(bad)].slice(0, 9), faces: [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`), signs: __neeche.city.signs.size }; });
  assert.deepEqual(r.bad, []); assert.deepEqual(r.faces, ['Inter 700 loaded']); assert.equal(new Set(log.fonts).size, 1); assert.match(log.fonts[0], /inter-latin-700-normal/);
  const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)])), all = files(root), fonts = all.filter((f) => /\.(woff2?|ttf|otf|eot)$/.test(f)); assert.equal(fonts.length, 1);
  const src = files(new URL('../src/', import.meta.url).pathname).map((f) => readFileSync(f, 'utf8')).join('\n'); for (const m of src.matchAll(/\.font = `([^`]+)`/g)) assert.match(m[1], /^700 .*px Inter$/);
});
check('no levels and no loading screens anywhere in the code', async () => {
  const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)])), src = files(new URL('../src/', import.meta.url).pathname).filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')), html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.equal(src.join('\n').match(/new THREE\.Scene\(\)/g).length, 2, 'one world, plus the off-screen sky used for reflections'); assert.doesNotMatch(src.join('\n'), /loadLevel|loadScene|nextLevel|changeScene|location\.(href|assign|reload)/); assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ''), /loading|progress|spinner|level/i);
  const { page } = await open('&skip'); assert.doesNotMatch(await page.evaluate('document.body.innerText'), /loading|level \d/i);
});
const ok = await Promise.all(results); await browser.close(); server.close(); console.log(`${ok.filter(Boolean).length} of ${ok.length} passed`); process.exit(ok.every(Boolean) ? 0 : 1);
