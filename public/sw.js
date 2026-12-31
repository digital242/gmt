// Keeps on the telephone whatever the game has already fetched, so that the next visit starts at once and needs hardly any data.
/* Bump this name whenever models, sounds or pictures change: big files are served from the shelf
   first, so an old name would keep serving the old game. */
const SHELF = 'redline 3';
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((L) => Promise.all(L.filter((k) => k !== SHELF).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return; const big = /\/(assets|models|sounds|voice|pictures)\//.test(u.pathname);
  e.respondWith(caches.open(SHELF).then(async (c) => { const had = await c.match(e.request); if (big && had) return had; try { const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; } catch (x) { if (had) return had; throw x; } }));
});
