// Settings > Loading and offline: download every stage, the 3D engine and the game itself in one go, so stages load
// at once and the game works without a connection. sw.js keeps the copy and refreshes it in the background.
const CACHE = 'apex-rally-v1', $ = (id) => document.getElementById(id);
const mb = (n) => (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB';
export function setupOffline(store) {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  const box = $('offBox'); if (!box) return;
  if (!('caches' in window)) { $('offInfo').textContent = 'This browser cannot keep a copy of the game.'; $('offGet').hidden = true; return; }
  let busy = false;
  const status = async () => {
    const have = store.get('offline'); let man = null;
    try { man = await (await fetch('offline.json', { cache: 'no-store' })).json(); } catch (e) { man = null; }
    const size = man ? mb(man.bytes) : '';
    if (!have) $('offInfo').textContent = `Download everything now (${size || 'about 65 MB'}): every stage in every state loads at once, and the game runs offline. Otherwise the game keeps each file the first time it uses it.`;
    else if (man && have.v !== man.version) $('offInfo').textContent = `Downloaded ${new Date(have.t).toLocaleDateString()}. An update is ready (${size}): download again to get the new stages.`;
    else $('offInfo').textContent = `All game data is on this device (${mb(have.b)}). Stages load at once, even offline.`;
    $('offGet').textContent = !have ? 'Download all game data' : (man && have.v !== man.version ? 'Download the update' : 'Download again');
    $('offDel').hidden = !have;
    return man;
  };
  $('offGet').onclick = async () => {
    if (busy) return; busy = true; const man = await status(); if (!man) { $('offInfo').textContent = 'Could not reach the game files. Check the connection and try again.'; busy = false; return; }
    const c = await caches.open(CACHE), base = new URL('.', location.href), list = [...man.files.map(([f, n]) => [new URL(f, base).href, n]), ...man.cdn.map((u) => [u, 0])];
    let done = 0, bytes = 0, fail = 0; const bar = $('offBar'); bar.hidden = false; bar.max = list.length;
    const one = async ([u, n]) => { try { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw 0; await c.put(u, r); bytes += n; } catch (e) { fail++; } done++; bar.value = done; $('offInfo').textContent = `Downloading… ${done} of ${list.length} files (${mb(bytes)})`; };
    // six at a time
    for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(one));
    bar.hidden = true; busy = false;
    if (fail) { $('offInfo').textContent = `${fail} files did not download. Press the button again to finish.`; return; }
    store.set('offline', { v: man.version, b: man.bytes, t: Date.now() }); status();
  };
  $('offDel').onclick = async () => { await caches.delete(CACHE); store.set('offline', null); status(); };
  status();
}
