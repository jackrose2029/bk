/* App shell: view registry, hash router, storage, header controls */
(function () {
  // ---- Storage (localStorage with in-memory fallback) ----
  const mem = {};
  const Store = {
    get(key, dflt) {
      try {
        const v = localStorage.getItem('fretly.' + key);
        if (v != null) return JSON.parse(v);
      } catch (e) { /* ignore */ }
      return key in mem ? mem[key] : dflt;
    },
    set(key, val) {
      mem[key] = val;
      try { localStorage.setItem('fretly.' + key, JSON.stringify(val)); } catch (e) { /* ignore */ }
    },
    clear() { Object.keys(mem).forEach((k) => delete mem[k]); },
    dump() {
      const out = Object.assign({}, mem);
      try { Object.keys(localStorage).filter((k) => k.startsWith('fretly.')).forEach((k) => { out[k.slice(7)] = JSON.parse(localStorage.getItem(k)); }); } catch (e) { /* ignore */ }
      return out;
    },
    load(obj) { Object.keys(obj).forEach((k) => Store.set(k, obj[k])); },
  };
  window.Store = Store;

  // ---- Views ----
  const views = [];
  const App = {
    register(v) { views.push(v); views.sort((a, b) => (a.order ?? 99) - (b.order ?? 99)); },
    views,
    current: null,
    go(id) { location.hash = '#' + id; },
  };
  window.App = App;

  const nav = () => document.getElementById('nav');
  const main = () => document.getElementById('view');

  // amp-style section groups
  const GROUPS = [['Learn', ['home', 'lessons', 'theory']], ['Play', ['songs', 'fretboard', 'chords', 'finder', 'scales', 'tabs', 'jam']],
    ['Practice', ['rhythm', 'reading', 'practice', 'tuner']], ['Track', ['train', 'progress', 'settings']]];
  const LABEL = { home: 'Today', lessons: 'Course', finder: 'Chord finder', reading: 'Read rhythm', train: 'Drills', practice: 'Practice timer' };
  App.label = (v) => LABEL[v.id] || v.title;
  App.GROUPS = GROUPS;
  function buildNav() {
    nav().innerHTML = '';
    const placed = new Set();
    const groups = GROUPS.map(([name, ids]) => [name, ids.map((id) => views.find((v) => v.id === id)).filter(Boolean)]);
    const rest = views.filter((v) => !GROUPS.some(([, ids]) => ids.includes(v.id)));
    if (rest.length) groups[groups.length - 1][1].push(...rest);
    groups.forEach(([name, list]) => {
      const sec = document.createElement('div'); sec.className = 'nav-group';
      const h = document.createElement('div'); h.className = 'nav-h'; h.textContent = name; sec.appendChild(h);
      list.forEach((v) => {
        if (placed.has(v.id)) return; placed.add(v.id);
        const a = document.createElement('a');
        a.href = '#' + v.id; a.textContent = App.label(v); a.dataset.id = v.id;
        a.addEventListener('click', () => setMenu(false));
        sec.appendChild(a);
      });
      nav().appendChild(sec);
    });
  }
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    const b = document.getElementById('menuBtn'); if (b) { b.setAttribute('aria-expanded', open); b.textContent = open ? 'Close' : 'Sections'; }
  }

  function show(id) {
    const v = views.find((x) => x.id === id) || views[0];
    if (!v) return;
    if (App.current && App.current.unmount) { try { App.current.unmount(); } catch (e) { console.error(e); } }
    App.current = v;
    // log today's practice day (local date)
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const days = Store.get('days', []);
    if (!days.includes(today)) { days.push(today); Store.set('days', days.slice(-400)); }
    nav().querySelectorAll('a').forEach((a) => { a.classList.toggle('active', a.dataset.id === v.id); if (a.dataset.id === v.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const sn = document.getElementById('screenName'); if (sn) sn.textContent = App.label(v);
    const host = main();
    host.innerHTML = '';
    try { v.mount(host); } catch (e) { host.innerHTML = '<div class="card"><h2>This section didn\'t load</h2><p>Something broke while opening it. Reload the page; your progress is saved and won\'t be lost.</p></div>'; console.error(e); }
    if (window.Knob) host.querySelectorAll('input[type=range]').forEach((r) => Knob.attach(r));
    document.title = App.label(v) + ' · Fretly';
    window.scrollTo(0, 0);
  }

  App.show = show;
  function route() { show((location.hash || '').replace('#', '') || 'home'); }

  App.start = function () {
    document.body.classList.toggle('lefty', !!Store.get('lefty', false));
    App.look(Store.get('look', 'auto'));
    Audio2.setVoice(Store.get('voice', 'nylon')); Audio2.setRoom(Store.get('room', 0.22));
    const fb = document.getElementById('findBtn'); if (fb) fb.addEventListener('click', () => Finder.open());
    // inside the game library, "All apps" closes Fretly and returns to the library page
    const bl = document.getElementById('backLink');
    if (bl && /[?&]library/.test(location.search)) { bl.textContent = 'Library'; bl.title = 'Back to the library'; if (window.parent !== window) bl.addEventListener('click', (e) => { e.preventDefault(); parent.postMessage({ type: 'library:exit' }, location.origin); }); }
    const skip = document.getElementById('skipLink');
    if (skip) skip.addEventListener('click', () => main().focus());
    buildNav();
    const mb = document.getElementById('menuBtn');
    if (mb) mb.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); mb.focus(); } });
    window.addEventListener('hashchange', route);
    // volume
    const vol = document.getElementById('vol');
    vol.value = Store.get('volume', 0.8);
    Audio2.setVolume = ((orig) => (v) => orig(v))(Audio2.setVolume);
    vol.addEventListener('input', () => { Audio2.setVolume(+vol.value); Store.set('volume', +vol.value); });
    Audio2.setVolume(+vol.value);
    if (window.Knob) Knob.attach(vol, { size: 40, label: 'Volume', min: 0, max: 10 });
    route();
  };

  // ---- how the amp looks: the page's own setting wins over the device's light or dark mode ----
  App.LOOKS = [['auto', 'Match my device'], ['silver', 'Silver panel'], ['black', 'Black panel'], ['tweed', 'Tweed'], ['surf', 'Surf green']];
  App.look = (id) => { if (id && id !== 'auto') document.documentElement.dataset.look = id; else delete document.documentElement.dataset.look; };
  // ---- which guitar you hear, used on Today and in Settings ----
  App.voiceSeg = (host, after) => App.seg(host, Audio2.guitars.map((v) => ({ value: v, label: { nylon: 'Nylon', steel: 'Steel', clean: 'Clean', jazz: 'Jazz', crunch: 'Overdrive' }[v] })), Audio2.voice, (v) => { Audio2.ensure(); Audio2.setVoice(v); Store.set('voice', v); if (after) after(v); });

  // tiny helpers shared by views
  App.h = function (html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  App.seg = function (host, options, value, onChange) {
    host.classList.add('seg');
    host.innerHTML = '';
    options.forEach((o) => {
      const b = document.createElement('button');
      b.textContent = o.label; b.dataset.v = o.value;
      if (o.value === value) b.classList.add('active');
      b.addEventListener('click', () => {
        host.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
        onChange(o.value);
      });
      host.appendChild(b);
    });
  };

  window.addEventListener('DOMContentLoaded', () => {
    // views register themselves from their own scripts, loaded before this one
    App.start();
  });
})();
