// Keeps AllTurfRally playable offline: what you have opened once is kept, and checked for a newer copy in the background.
const V = 'all-turf-rally-2612201110', CORE = ['./', 'app.css?v=2612201110', 'app.js?v=2612201110', 'catalog.js?v=2612201110', 'kit/kit.js?v=2612201110', 'kit/views.js?v=2612201110', 'icon.svg', 'engines/turfwar/fonts/archivo.woff2'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {}))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('all-turf-rally-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || u.origin !== location.origin) return;
  const page = e.request.mode === 'navigate', put = (r) => { if (r && r.ok) { const k = r.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return r; };
  if (page) { e.respondWith(fetch(e.request).then(put).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./')))); return; }
  e.respondWith(caches.open(V).then((c) => c.match(e.request)).then((hit) => hit || fetch(e.request).then(put))); });
