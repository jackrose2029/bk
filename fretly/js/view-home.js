/* Today: the next lesson first, today's goals beside it, the rest as a plain index */
App.register({
  id: 'home', title: 'Today', icon: '', order: 0,
  mount(host) {
    const L = window.LESSONS || [];
    const done = Store.get('lessonsDone', []);
    const nextIdx = L.findIndex((l) => !done.includes(l.id));
    const lesson = nextIdx >= 0 ? L[nextIdx] : null;
    const firstLine = (l) => {
      const t = document.createElement('div'); t.innerHTML = (l.body.find((b) => b.t === 'text') || { h: '' }).h;
      const txt = t.textContent.trim(); const m = txt.match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : txt;
    };
    const checks = lesson ? (Store.get('lessonChecks', {})[lesson.id] || []).filter(Boolean).length : 0;

    const page = App.h(`<div class="today">
      <section class="today-next">
        <p class="today-kicker">${!done.length ? 'Start here' : lesson ? `Up next in your course, ${done.length} of ${L.length} lessons done` : 'Course finished'}</p>
        <h1 class="today-title">${lesson ? `<span class="tn">${nextIdx + 1}</span>${lesson.title}` : `You finished all ${L.length} lessons.`}</h1>
        <p class="today-lede">${lesson ? firstLine(lesson) : 'Keep your hands in shape with a song on stage, the daily ear challenge or a jam with the band.'}</p>
        ${lesson ? `<p class="today-meta">About ${lesson.mins} minutes · ${checks ? `${checks} of ${lesson.check.length} checklist items ticked` : `${lesson.check.length} things to tick off`}</p>` : ''}
        <div class="btn-row">
          <button class="btn primary big" id="go">${lesson ? (checks || done.length ? `Continue lesson ${nextIdx + 1}` : `Start lesson ${nextIdx + 1}`) : 'Do the daily challenge'}</button>
          <button class="btn" id="course">${lesson ? 'See the whole course' : 'Open a jam'}</button>
        </div>
      </section>
      <aside class="today-side" id="side"></aside>
      <div class="today-pad" id="pad"></div>
      <section class="today-warm">
        <h3>Before you play</h3>
        <ol class="warm">
          <li><button class="linkish" data-go="tuner">Tune up</button><span>A needle that hears your guitar</span></li>
          <li><button class="linkish" data-go="tabs" data-ex="chromatic">Warm up your fingers</button><span>Chromatic 1-2-3-4, slow and clean</span></li>
          <li><button class="linkish" data-go="songs">Play a song</button><span id="hSong"></span></li>
          <li><button class="linkish" data-go="jam">Jam with the band</button><span>Backing tracks in twelve styles</span></li>
        </ol>
      </section>
      <section class="today-index" id="index"><h3>Everything in Fretly</h3></section>
    </div>`);
    host.appendChild(page);
    this._pad = StrumPad(page.querySelector('#pad'));
    page.querySelector('#hSong').textContent = `${Songs.all.length} of them, with a band behind you`;
    page.querySelector('#go').addEventListener('click', () => {
      Audio2.ensure();
      if (lesson) { Store.set('lessonCur', nextIdx); App.go('lessons'); } else { Store.set('trainMode', 'daily'); App.go('train'); }
    });
    page.querySelector('#course').addEventListener('click', () => App.go(lesson ? 'lessons' : 'jam'));
    page.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.ex) Store.set('tabEx', b.dataset.ex); App.go(b.dataset.go); }));

    // goals + level
    const side = page.querySelector('#side');
    if (window.Achieve) {
      const xp = Achieve.xp(); const lv = Achieve.level(xp); const G = Achieve.goals();
      side.innerHTML = `<h3>Today's goals</h3><div class="goals"></div>
        <button class="level-line" id="lvl"><span class="lv-badge sm">${lv.n}</span><span><b>${lv.name}</b><span class="hint">${xp} XP${lv.hi ? `, ${lv.hi - xp} to level ${lv.n + 1}` : ''}</span></span></button>`;
      G.forEach((gl) => {
        const ok = gl.value >= gl.target;
        const row = App.h(`<button class="goal${ok ? ' done' : ''}"><span class="g-ico" aria-hidden="true"></span><span class="g-txt">${gl.text}<span class="lbar"><span style="width:${(gl.value / gl.target) * 100}%"></span></span></span><b>${gl.value}/${gl.target}</b></button>`);
        row.setAttribute('aria-label', `${gl.text}: ${gl.value} of ${gl.target}${ok ? ', done' : ''}`);
        row.addEventListener('click', () => { if (gl.setup) gl.setup(); App.go(gl.go); });
        side.querySelector('.goals').appendChild(row);
      });
      side.querySelector('#lvl').addEventListener('click', () => App.go('progress'));
    }

    // plain index, grouped like the rail
    const idx = page.querySelector('#index');
    (App.GROUPS || []).forEach(([name, ids]) => {
      const views = ids.map((id) => App.views.find((v) => v.id === id)).filter((v) => v && v.id !== 'home');
      if (!views.length) return;
      const g = App.h(`<div class="idx-group"><div class="idx-h">${name}</div><dl></dl></div>`);
      views.forEach((v) => {
        const dt = App.h(`<dt><a href="#${v.id}">${App.label(v)}</a></dt>`);
        g.querySelector('dl').append(dt, App.h(`<dd>${v.blurb || ''}</dd>`));
      });
      idx.appendChild(g);
    });

    // first-visit tour
    if (!Store.get('toured', false)) {
      const steps = [
        { h: 'Turn your sound on', p: 'Fretly has five guitars built in. Play a test chord, then set the volume with the knob at the top right: drag it, or click it and use the arrow keys.', btn: 'Play a test chord', act: () => Audio2.strum([43, 47, 50, 55, 59, 67]) },
        { h: 'Start with the course', p: 'Thirty short lessons, from your first note to your first set. Each one sends you to the right tool, already set up.' },
        { h: 'Let it hear your guitar', p: 'The tuner, the Songbook and some drills can listen through your microphone. Nothing is recorded or sent anywhere. You can always tap or click instead.' },
        { h: 'Your progress stays here', p: 'Lessons, scores and songs are saved in this browser. Settings has a backup code if you switch devices, plus left-handed mode.' },
      ];
      let i = 0;
      const ov = App.h('<div class="tour" role="dialog" aria-modal="true" aria-labelledby="tourH"><div class="tour-card"></div></div>');
      const card = ov.firstChild;
      const close = () => { Store.set('toured', true); ov.remove(); };
      const draw = () => {
        const s = steps[i];
        card.innerHTML = `<div class="tour-step">${i + 1} of ${steps.length}</div><h2 id="tourH">${s.h}</h2><p>${s.p}</p>
          ${s.btn ? `<button class="btn" id="tAct">${s.btn}</button>` : ''}
          <div class="tour-dots">${steps.map((_, j) => `<span class="${j === i ? 'on' : ''}"></span>`).join('')}</div>
          <div class="tour-nav"><button class="btn" id="tSkip">Skip the tour</button><button class="btn primary" id="tNext">${i === steps.length - 1 ? 'Close and start playing' : 'Next'}</button></div>`;
        if (s.btn) card.querySelector('#tAct').addEventListener('click', s.act);
        card.querySelector('#tSkip').addEventListener('click', close);
        card.querySelector('#tNext').addEventListener('click', () => { if (i < steps.length - 1) { i++; draw(); } else close(); });
        card.querySelector('#tNext').focus();
      };
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      document.body.appendChild(ov);
      draw();
      this._tour = ov;
    }
  },
  unmount() { if (this._pad) { this._pad.stop(); this._pad = null; } if (this._tour) { this._tour.remove(); this._tour = null; } },
});
