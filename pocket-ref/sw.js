// Pocket Ref: keeps a copy of the app so it opens without a connection. Newer files are fetched in the background
// and used on the next visit. The PDF textbooks are not kept: they are large, and open from the network.
const CACHE = 'pocket-ref-2', CORE = ['./', 'index.html', 'style.css', 'desk.css', 'app.js', 'desk.js', 'icon.png', 'fonts/overpass.woff2', 'fonts/overpass-mono.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pocket-ref-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.includes('/books/') || u.pathname.includes('/uploads/')) return;
  e.respondWith(caches.open(CACHE).then(async c => { const key = u.origin + u.pathname, hit = await c.match(key), net = fetch(e.request).then(r => { if (r.ok && r.status === 200) c.put(key, r.clone()); return r; }); if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; }));
});
