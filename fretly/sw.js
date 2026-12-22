/* Keeps a copy of Fretly for offline use. Online, the newest files always win. */
const CACHE = 'fretly-2';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(async (c) => {
  const html = await (await fetch('./', { cache: 'no-cache' })).text(), files = ['./', 'css/app.css', 'icon.svg', 'manifest.webmanifest', ...[...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1])];
  const css = await (await fetch('css/app.css')).text(); for (const m of css.matchAll(/url\('\.\.\/(fonts\/[^']+)'\)/g)) files.push(m[1]);
  await Promise.all(files.map((f) => c.add(f).catch(() => {})));
})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('fretly-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
