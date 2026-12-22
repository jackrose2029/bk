/* Find anything: sections, lessons, songs, chords, scales, exercises and jam tracks from one box (Ctrl+K or /) */
(function () {
  let ov = null;
  function items() {
    const out = []; const add = (kind, name, sub, run, extra) => out.push({ kind, name, sub: sub || '', run, key: (name + ' ' + (extra || '') + ' ' + kind).toLowerCase() });
    App.views.forEach((v) => add('Section', App.label(v), v.blurb || '', () => App.go(v.id), v.title));
    (window.Songs ? Songs.all : []).forEach((s) => add('Song', s.title, s.by, () => { Store.set('songOpen', { id: s.id }); again('songs'); }));
    (window.LESSONS || []).forEach((l, i) => add('Lesson', l.title, `Lesson ${i + 1}, ${l.course}`, () => { Store.set('lessonCur', i); again('lessons'); }, 'lesson ' + (i + 1)));
    Chords.all.forEach((c) => add('Chord', c.name, c.type, () => { Store.set('lastChord', c.name); again('chords'); }, c.type));
    const st = Store.get('scaleState', {}); (window.SCALES || []).forEach((s) => ['C', 'D', 'E', 'G', 'A'].forEach((k) => add('Scale', `${k} ${s.name}`, s.use, () => { Store.set('scaleState', Object.assign({ labels: 'notes' }, st, { scale: s.id, root: Theory.pcFromName(k), pos: 0 })); again('scales'); })));
    (window.TAB_EX || []).forEach((t) => add('Exercise', t.title, t.level, () => { Store.set('tabEx', t.id); again('tabs'); }));
    (window.JAM_SONGS || []).forEach((j) => add('Jam', j.title, Band.STYLES[j.style].name, () => { Store.set('jamDraft', j); again('jam'); }));
    return out;
  }
  const again = (id) => { if (App.current && App.current.id === id) App.show(id); else App.go(id); };
  function open() {
    if (ov || document.body.classList.contains('staged')) return; const all = items(), back = document.activeElement; let list = [], at = 0;
    ov = App.h('<div class="finder-ov" role="dialog" aria-modal="true" aria-label="Find anything"><div class="finder"><input type="text" id="fq" placeholder="A song, chord, scale, lesson or tool" aria-label="Find" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="fl"><ul id="fl" role="listbox"></ul></div></div>');
    document.body.appendChild(ov); const q = ov.querySelector('input'), ul = ov.querySelector('ul');
    const close = () => { if (!ov) return; ov.remove(); ov = null; if (back && back.isConnected) back.focus({ preventScroll: true }); };
    const pick = (i) => { const it = list[i]; if (!it) return; close(); it.run(); };
    function draw() {
      const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      list = !w.length ? all.filter((x) => x.kind === 'Section') : all.filter((x) => w.every((k) => x.key.includes(k))).map((x) => [x, x.name.toLowerCase() === w.join(' ') ? 0 : x.name.toLowerCase().startsWith(w.join(' ')) ? 1 : x.key.startsWith(w[0]) ? 2 : 3]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
      list = list.slice(0, 40); at = 0; ul.innerHTML = list.length ? '' : `<li class="none">Nothing matches “${q.value.replace(/[<&]/g, '')}”. Try a chord like Am7 or a song title.</li>`;
      list.forEach((x, i) => { const li = App.h(`<li role="option" aria-selected="${!i}"><b>${x.name}</b><span>${x.sub}</span><i>${x.kind}</i></li>`); li.addEventListener('pointermove', () => mark(i, true)); li.addEventListener('click', () => pick(i)); ul.appendChild(li); });
    }
    function mark(i, soft) { at = Math.max(0, Math.min(list.length - 1, i)); [...ul.children].forEach((c, k) => c.setAttribute('aria-selected', k === at)); if (!soft && ul.children[at]) ul.children[at].scrollIntoView({ block: 'nearest' }); }
    q.addEventListener('input', draw); ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(); });
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowDown') { e.preventDefault(); mark(at + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark(at - 1); } else if (e.key === 'Enter') { e.preventDefault(); pick(at); } else if (e.key === 'Tab') e.preventDefault(); });
    draw(); q.focus();
  }
  window.addEventListener('keydown', (e) => { const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); open(); } });
  window.Finder = { open };
})();
