// TabForge X — Produced by Jack Orville Rose Jr.
// TabForge X offline support: keeps the app's own files on the device after the first visit.
const CACHE = 'tabforge-x-11';
const FILES = ['./', 'index.html', 'TimGM6mb.sf2.js', 'TabForgeNAM.js', 'TabForgeNAMWorklet.js', 'ScaleApp.html', 'library/index.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'fonts/barlow-semi-condensed-400-normal.woff2', 'fonts/barlow-semi-condensed-600-normal.woff2', 'fonts/barlow-semi-condensed-700-normal.woff2', 'fonts/dm-mono-latin-400-normal.woff2', 'fonts/dm-mono-latin-500-normal.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tabforge-x-') && k !== CACHE && k !== 'tabforge-x-songs').map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // network first so updates arrive; the saved copy is used when offline
  e.respondWith(fetch(e.request).then((r) => { if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
