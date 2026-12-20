// Apex Rally: keeps a copy of everything the game loads, so the next visit starts at once and works offline.
// Every request is answered from the copy when there is one, and refreshed from the network in the background, so
// updates arrive on the next visit. The Settings "Download all game data" button fills the copy in one go.
// Produced by Jack Orville Rose Jr
const CACHE = 'apex-rally-v1';
const ours = (u) => u.origin === self.location.origin || u.host === 'cdn.jsdelivr.net';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !ours(u) || u.pathname.endsWith('/offline.json')) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const key = u.origin === self.location.origin ? u.origin + u.pathname : r.url; // the same file whatever its ?v=
    const hit = await c.match(key);
    const net = fetch(r).then((res) => { if (res && res.ok) c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Offline, and this file has not been downloaded yet.', { status: 503 });
  }));
});
