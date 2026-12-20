// Manufacturing Point service worker: keeps the game's files on this device (Cache Storage) so later visits
// load from disk and work offline. One cache per build; older builds' caches are deleted when a new build arrives.
// The page itself and version.json always try the network first, so a new build is still picked up at once.
const BUILD='2026-12-20-r44',CACHE='mp-'+BUILD;
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('mp-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})());});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 const fresh=r.mode==='navigate'||/\/(index\.html|version\.json|sw\.js|precache\.json)$/.test(u.pathname)||u.pathname.endsWith('/');
 if(fresh){e.respondWith(fetch(r).then(res=>{if(res.ok&&u.search===''){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c));}return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./'))));return;}
 e.respondWith(caches.open(CACHE).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok&&res.type==='basic')c.put(r,res.clone());return res;}))));});
