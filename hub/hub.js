// The library: a list of everything, shelves of covers, and a page for each app.
(() => {
  const $ = (s, r = document) => r.querySelector(s), APPS = window.APPS, CATS = window.CATEGORIES, byId = Object.fromEntries(APPS.map(a => [a.id, a]));
  const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) if (k === 'class') e.className = o[k]; else if (k in e) e[k] = o[k]; else e.setAttribute(k, o[k]); e.append(...kids.filter(Boolean)); return e; };
  const img = (n, lazy = true) => { const i = new Image(800, 450); i.alt = ''; if (lazy) i.loading = 'lazy'; i.src = `hub/shots/${n}.webp`; return i; };
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  const RK = 'hub-recent', OK = 'hub-open';
  const recent = () => (store.get(RK) || []).map(i => byId[i]).filter(a => a && seen(a)).slice(0, 4);
  const verb = a => a.cat.startsWith('g-') || ['pets', 'sims'].includes(a.cat) ? 'Play' : 'Open';
  const view = $('#view'), side = $('#side'), q = $('#q'), cmp = $('#compare'), main = $('#main');
  const opened = new Set(store.get(OK) || []); // categories start collapsed; only ones you open are remembered

  // Key: without it the library shows only the apps marked free in apps.js (they open without the PIN too).
  // The Key button (top right) shows everything; it stays shown until this tab is closed.
  const KK = 'hub-key', PAD_LIB = '#view .play, #view .tile';
  const keyOn = () => { try { return sessionStorage.getItem(KK) === '1'; } catch (e) { return false; } };
  const seen = a => !!a.free || keyOn(), shown = () => APPS.filter(seen);
  let ready = false;
  const key = el('button', { type: 'button', class: 'key', title: 'Show or hide the library' }, 'Key');
  const lock = on => {
    document.documentElement.classList.toggle('locked', !on); key.setAttribute('aria-pressed', on);
    try { on ? sessionStorage.setItem(KK, '1') : sessionStorage.removeItem(KK); } catch (e) { }
    window.PAD_START = PAD_LIB;
    if (ready) { sideList(); filter(); if (!q.value) show(); }
  };
  // Showing the library asks for the PIN (checked by window.HUB_PIN in pad.js); hiding it again doesn't.
  const pin = el('input', { type: 'password', inputMode: 'numeric', autocomplete: 'off', maxLength: 14, 'aria-label': 'PIN' }), bad = el('p', { class: 'bad', role: 'alert' });
  const ok = el('button', { type: 'submit', class: 'play' }, 'Unlock'), no = el('button', { type: 'button', value: 'cancel' }, 'Cancel');
  const form = el('form', { method: 'dialog' }, el('h2', {}, 'Enter PIN'), pin, bad, el('div', {}, ok, no)), dlg = el('dialog', { class: 'pin' }, form);
  no.addEventListener('click', () => dlg.close());
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (window.HUB_PIN && await window.HUB_PIN(pin.value)) { dlg.close(); lock(true); key.focus(); }
    else { bad.textContent = 'That PIN isn’t right.'; pin.value = ''; pin.focus(); }
  });
  dlg.addEventListener('close', () => { pin.value = ''; bad.textContent = ''; });
  key.addEventListener('click', () => {
    if (keyOn()) { if (q.value) { q.value = ''; filter(); } lock(false); key.focus(); return; }
    dlg.showModal(); pin.focus();
  });
  $('header').append(key); document.body.append(dlg); lock(keyOn());

  const sideList = () => { side.replaceChildren(); for (const [id, name] of CATS) {
    const list = shown().filter(a => a.cat === id); if (!list.length) continue; const ul = el('ul', {}, ...list.map(a => el('li', {}, el('a', { href: '#' + a.id, 'data-id': a.id }, img(a.shots[0]), a.title))));
    const b = el('button', { type: 'button' }, name, el('span', {}, String(list.length))), s = el('section', { 'data-cat': id }, b, ul);
    const set = () => { ul.hidden = !opened.has(id); b.setAttribute('aria-expanded', !ul.hidden); }; set();
    b.addEventListener('click', () => { opened.has(id) ? opened.delete(id) : opened.add(id); store.set(OK, [...opened]); set(); }); side.append(s);
  } };
  sideList();

  const tile = (a, big) => el('a', { class: 'tile' + (big ? ' big' : ''), href: '#' + a.id }, img(a.shots[0], !big), el('span', {}, a.title));
  const shelf = (id, name, list, big) => el('section', { class: 'shelf' + (big ? ' first' : ''), id: 'shelf-' + id }, el('h2', {}, name), el('div', { class: 'tiles' }, ...list.map(a => tile(a, big))));
  const home = () => { const r = recent(), L = shown(); view.replaceChildren(...[r.length && shelf('recent', 'Recent', r, true), ...CATS.map(([id, n]) => { const c = L.filter(a => a.cat === id); return c.length && shelf(id, n, c); })].filter(Boolean)); };
  const links = a => (a.links || []).map(([t, h]) => el('a', { href: h }, t));

  const page = a => {
    const hero = el('div', { class: 'hero' }, img(a.shots[0], false)), big = hero.firstChild;
    const act = el('div', { class: 'act' });
    if (a.href) { const p = el('a', { class: 'play', href: a.href }, verb(a)); p.addEventListener('click', () => store.set(RK, [a.id, ...(store.get(RK) || []).filter(x => x !== a.id)].slice(0, 8))); act.append(p); }
    for (const [label, k] of a.dl || []) { const mb = window.PACKAGES[k].reduce((s, p) => s + p.b, 0) / 1e6; act.append(el('button', { class: 'play dl', type: 'button', 'data-app': k }, `${label}, ${mb >= 1 ? Math.round(mb) + ' MB' : Math.round(mb * 1000) + ' KB'}`)); }
    const info = a.href ? el('dl', {}, el('dt', {}, 'Controller'), el('dd', {}, a.pad ? 'Built in' : 'Works through menus, pointer or keys')) : null; if (info) act.append(info);
    const shots = a.shots.length > 1 ? el('div', { class: 'shots' }, ...a.shots.map(s => { const b = el('button', { type: 'button', 'aria-label': 'Show this picture' }, img(s)); const on = () => { big.src = `hub/shots/${s}.webp`; }; b.addEventListener('click', on); b.addEventListener('focus', on); return b; })) : null;
    const more = links(a).length ? el('p', { class: 'more' }, ...links(a)) : null;
    const same = shown().filter(x => x.cat === a.cat && x !== a), i = APPS.indexOf(a), near = same.filter(x => APPS.indexOf(x) > i).concat(same).slice(0, 4);
    view.replaceChildren(el('article', {}, hero, el('div', { class: 'body' }, el('h2', { class: 'name' }, a.title), act, el('p', { class: 'desc' }, a.desc), el('p', { class: 'tags' }, ...a.tags.map(t => el('span', {}, t))), a.note && el('p', { class: 'note' }, a.note), more, shots)), near.length && shelf('near', 'More in ' + CATS.find(c => c[0] === a.cat)[1], near));
    wireDownloads(view);
  };

  let first = true, from = null;
  const show = () => {
    const h = decodeURIComponent(location.hash.slice(1)), old = { apps: 'guitar', sims: 'sims', games: 'g-racing' }, cat = old[h] || h, a0 = byId[h] || APPS.find(x => x.href && x.href.replace(/\/$/, '') === h), a = a0 && seen(a0) ? a0 : null; document.querySelectorAll('#side a').forEach(x => x.toggleAttribute('aria-current', !!a && x.dataset.id === a.id));
    if (q.value) { q.value = ''; filter(); }
    cmp.hidden = h !== 'compare';
    if (h === 'compare') { view.replaceChildren(); main.scrollTop = 0; scrollTo(0, 0); return; }
    if (a) { page(a); from = a.id; scrollTo(0, 0); main.scrollTop = 0; const c = $(`#side a[data-id="${a.id}"]`); if (c && c.offsetParent) { const s = $('aside'), r = c.getBoundingClientRect(), t = s.getBoundingClientRect(); if (r.top < t.top + 120 || r.bottom > t.bottom) side.scrollTop += r.top - t.top - t.height / 2; } if (!first) $('.play').focus({ preventScroll: true }); }
    else { home(); const s = $('#shelf-' + cat); if (s) s.scrollIntoView(); else { scrollTo(0, 0); main.scrollTop = 0; if (from) { const t = $(`.tile[href="#${from}"]`); if (t) { t.scrollIntoView({ block: 'center' }); t.focus({ preventScroll: true }); } } } }
    first = false;
  };
  const filter = () => {
    const w = q.value.toLowerCase().split(/\s+/).filter(Boolean), hits = new Set(shown().filter(a => { const t = [a.title, a.desc, ...a.tags, CATS.find(c => c[0] === a.cat)[1]].join(' ').toLowerCase(); return w.every(x => t.includes(x)); }).map(a => a.id));
    side.querySelectorAll('section').forEach(s => { let n = 0; s.querySelectorAll('li').forEach(li => { li.hidden = !hits.has(li.firstChild.dataset.id); n += !li.hidden; }); s.hidden = !n; $('ul', s).hidden = !w.length && !opened.has(s.dataset.cat); $('button span', s).textContent = n; });
    if (w.length) { cmp.hidden = true; const L = shown().filter(a => hits.has(a.id)); view.replaceChildren(L.length ? shelf('found', `${L.length} found`, L) : el('p', { class: 'none' }, 'Nothing matches that search. Try a word like racing, drums or kids.')); }
  };
  q.addEventListener('input', () => { filter(); if (!q.value) { cmp.hidden = true; show(); } });
  addEventListener('hashchange', show); show(); ready = true;

  // controller: shoulder buttons jump between shelves, B goes back, Y searches, Menu is full screen
  const jump = d => { const V = shown(), cur = byId[location.hash.slice(1)]; if (cur && V.includes(cur)) { const i = (V.indexOf(cur) + d + V.length) % V.length; location.hash = V[i].id; return; } const S = [...view.querySelectorAll('.shelf')], f = document.activeElement.closest && document.activeElement.closest('.shelf'), n = S[Math.max(0, Math.min(S.length - 1, (f ? S.indexOf(f) : -1) + d))]; if (n) { n.scrollIntoView(); $('.tile', n).focus({ preventScroll: true }); } };
  window.PAD_START = PAD_LIB;
  const L = f => f;
  window.PAD_HOOKS = { 1: () => { if (location.hash && location.hash !== '#home') location.hash = 'home'; else if (q.value) { q.value = ''; show(); } }, 3: L(() => { q.focus(); q.select(); }), 4: L(() => jump(-1)), 5: L(() => jump(1)), 9: () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); } };
  const legend = () => { document.documentElement.classList.toggle('pad', [...navigator.getGamepads()].some(Boolean)); }; addEventListener('gamepadconnected', legend); addEventListener('gamepaddisconnected', legend); legend();
})();

// 3. Downloads: fetch the parts, check each one, join them and save the zip.
function wireDownloads(root) {
  const BASE = 'https://raw.githubusercontent.com/jackrose2029/bk/windows-downloads/';
  const msg = document.getElementById('dlmsg');
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

  async function part(app, p, signal, progress) {
    for (let attempt = 1; ; attempt++) {
      try {
        const r = await fetch(BASE + app + '/' + p.n, { signal });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const rd = r.body.getReader(), buf = new Uint8Array(p.b); let at = 0;
        for (;;) { const { done, value } = await rd.read(); if (done) break; if (at + value.length > p.b) throw new Error('size'); buf.set(value, at); at += value.length; progress(at); }
        if (at !== p.b || hex(await crypto.subtle.digest('SHA-256', buf)) !== p.h) throw new Error('check');
        return new Blob([buf]);
      } catch (e) { if (signal.aborted || attempt === 3) throw e; await new Promise(f => setTimeout(f, 1500 * attempt)); }
    }
  }

  root.querySelectorAll('button[data-app]').forEach(b => {
    const app = b.dataset.app, parts = window.PACKAGES[app], label = b.textContent, total = parts.reduce((s, p) => s + p.b, 0), name = b.closest('article').querySelector('.name').textContent + (/Android/.test(app) ? ' for Android' : /iPhone/.test(app) ? ' for iPhone' : '');
    let ctl = null;
    b.addEventListener('click', async () => {
      if (ctl) { ctl.abort(); return; }
      ctl = new AbortController(); b.classList.add('busy'); msg.textContent = '';
      const show = n => { const pc = Math.floor(n / total * 100); b.style.setProperty('--p', pc + '%'); b.textContent = `${pc}%, cancel`; };
      show(0);
      try {
        const blobs = []; let done = 0;
        for (const p of parts) { blobs.push(await part(app, p, ctl.signal, n => show(done + n))); done += p.b; }
        const a = document.createElement('a'), url = URL.createObjectURL(new Blob(blobs, { type: 'application/zip' }));
        a.href = url; a.download = app + '.zip'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        msg.textContent = `${name} downloaded. Look for ${app}.zip in your Downloads folder.`;
      } catch (e) {
        msg.textContent = ctl.signal.aborted ? `${name} download canceled.` : `${name} didn’t finish downloading. Check your connection and click Download again.`;
      }
      ctl = null; b.classList.remove('busy'); b.textContent = label;
    });
  });
}
