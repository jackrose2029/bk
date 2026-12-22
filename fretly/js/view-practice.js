/* Practice: routine builder + session timer (keeps running across sections) + one-minute chord changes */
(function () {
  const TYPES = {
    warmup: { label: 'Warm-up', icon: '', go: 'tabs', setup: () => Store.set('tabEx', 'chromatic'), tip: 'Chromatic or spider exercise. Slow and clean.' },
    chords: { label: 'Chord changes', icon: '', go: 'practice', anchor: 'changes', tip: 'One-minute changes on your weakest pair.' },
    rhythm: { label: 'Strumming', icon: '', go: 'rhythm', tip: 'Strum trainer or metronome at a comfortable tempo.' },
    scales: { label: 'Scales', icon: '', go: 'scales', tip: 'One position up and down, then improvise over the drone.' },
    technique: { label: 'Technique', icon: '', go: 'tabs', setup: () => Store.set('tabEx', 'hammer'), tip: 'Hammer-ons, pull-offs, slides or bends.' },
    fretboard: { label: 'Note memory', icon: '', go: 'train', setup: () => Store.set('trainMode', 'find'), tip: 'Find-the-note drill on one or two strings.' },
    ear: { label: 'Ear training', icon: '', go: 'train', setup: () => Store.set('trainMode', 'interval'), tip: 'Intervals or major-vs-minor.' },
    song: { label: 'Play songs', icon: '', go: 'songs', tip: 'One song from the Songbook, or one you love.' },
    reading: { label: 'Rhythm reading', icon: '', go: 'reading', tip: 'Read, count and tap one level of rhythms.' },
    free: { label: 'Free play', icon: '', go: null, tip: 'Play anything you enjoy. This matters too!' },
  };
  const PRESETS = {
    quick: { label: 'Quick 10', blocks: [['warmup', 2], ['chords', 3], ['song', 5]] },
    beginner: { label: 'Beginner 20', blocks: [['warmup', 3], ['chords', 5], ['rhythm', 5], ['song', 5], ['ear', 2]] },
    balanced: { label: 'Balanced 30', blocks: [['warmup', 5], ['chords', 5], ['technique', 5], ['scales', 5], ['rhythm', 5], ['ear', 5]] },
    lead: { label: 'Lead 30', blocks: [['warmup', 5], ['technique', 8], ['scales', 8], ['fretboard', 4], ['free', 5]] },
  };
  const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const todayKey = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  // ---------- global session (survives navigation) ----------
  const S = { blocks: null, idx: 0, remaining: 0, endAt: 0, running: false, timer: null, listeners: new Set(), unsaved: 0, lastTick: 0 };
  window.Session = S;
  function chime() { try { Audio2.sequence([72, 76, 79, 84], 0.11); } catch (e) { /* ignore */ } }
  function logSecs(sec) {
    S.unsaved += sec;
    if (S.unsaved >= 5) {
      const log = Store.get('practiceSecs', {}); const k = todayKey();
      log[k] = (log[k] || 0) + S.unsaved; Store.set('practiceSecs', log); S.unsaved = 0;
    }
  }
  function flush() { if (S.unsaved > 0) { const log = Store.get('practiceSecs', {}); const k = todayKey(); log[k] = (log[k] || 0) + S.unsaved; Store.set('practiceSecs', log); S.unsaved = 0; } }
  function emit() { S.listeners.forEach((f) => f()); drawPill(); }
  function tick() {
    const now = Date.now();
    if (S.running) {
      logSecs((now - S.lastTick) / 1000);
      S.remaining = (S.endAt - now) / 1000;
      if (S.remaining <= 0) advance(true);
    }
    S.lastTick = now;
    emit();
  }
  function advance(auto) {
    if (auto) chime();
    S.idx++;
    if (S.idx >= S.blocks.length) return finish(true);
    S.remaining = S.blocks[S.idx].mins * 60;
    S.endAt = Date.now() + S.remaining * 1000;
  }
  function finish(done) {
    flush();
    if (done) { Store.set('sessionsDone', Store.get('sessionsDone', 0) + 1); S.justFinished = true; }
    clearInterval(S.timer); S.timer = null; S.blocks = null; S.running = false;
    emit();
  }
  S.start = function (blocks) {
    Audio2.ensure();
    S.blocks = blocks.map((b) => Object.assign({}, b)); S.idx = 0; S.justFinished = false;
    S.remaining = S.blocks[0].mins * 60; S.endAt = Date.now() + S.remaining * 1000;
    S.running = true; S.lastTick = Date.now();
    clearInterval(S.timer); S.timer = setInterval(tick, 250); emit();
  };
  S.toggle = function () {
    if (!S.blocks) return;
    S.running = !S.running; S.lastTick = Date.now();
    if (S.running) S.endAt = Date.now() + S.remaining * 1000;
    emit();
  };
  S.skip = function () { if (S.blocks) { advance(false); if (S.blocks) S.lastTick = Date.now(); emit(); } };
  S.end = function () { finish(false); };

  function drawPill() {
    let pill = document.getElementById('sessPill');
    if (!pill) {
      const bar = document.querySelector('.topbar-in');
      if (!bar) return;
      pill = document.createElement('button');
      pill.id = 'sessPill'; pill.className = 'sess-pill';
      pill.addEventListener('click', () => App.go('practice'));
      bar.insertBefore(pill, bar.querySelector('.vol'));
    }
    if (!S.blocks) { pill.hidden = true; return; }
    const b = S.blocks[S.idx];
    pill.hidden = false;
    pill.classList.toggle('paused', !S.running);
    pill.textContent = `${S.running ? '' : 'Paused · '}${TYPES[b.type].label} ${fmt(S.remaining)}`;
    pill.setAttribute('aria-label', `Practice timer: ${TYPES[b.type].label}, ${fmt(S.remaining)} left${S.running ? '' : ', paused'}. Open the practice timer.`);
  }

  // ---------- view ----------
  App.register({
    id: 'practice', title: 'Practice', icon: '', order: 6.5,
    blurb: 'Timed daily routines and the one-minute chord-change challenge.',
    mount(host) {
      const progress = Store.get('progress', {}); progress.practice = true; Store.set('progress', progress);
      let routine = Store.get('routine', null) || PRESETS.beginner.blocks.map(([type, mins]) => ({ type, mins }));
      const saveR = () => Store.set('routine', routine);

      host.appendChild(App.h(`<div>
        <div class="card" id="runner"></div>
        <div class="card" id="builder">
          <h2>Practice routine</h2>
          <p>Short, focused blocks beat long, aimless sessions. Pick a preset or build your own. The timer keeps running while you jump to each tool, and the button at the top brings you back.</p>
          <div class="controls"><label>Presets</label><span id="presetSeg"></span></div>
          <div class="blocks" id="blocks"></div>
          <div class="controls" style="margin-top:12px">
            <label>Add <select id="addType"></select></label>
            <button class="btn sm" id="addBtn">+ Add block</button>
            <span class="spacer"></span>
            <b id="total"></b>
          </div>
          <button class="btn primary" id="startBtn" style="margin-top:6px">▶ Start session</button>
        </div>
        <div class="card" id="changes">
          <h2>One-minute changes</h2>
          <p>The fastest way to smooth chord changes. Pick two chords, press Start, and switch back and forth for 60 seconds. Tap <b>+1</b> (or press <span class="kbd">Space</span>) each time you land a clean chord. Try to beat your score tomorrow.</p>
          <div class="controls">
            <label>Chord A <select id="chA"></select></label>
            <label>Chord B <select id="chB"></select></label>
          </div>
          <div class="notes-row" id="pairs" style="margin-bottom:14px"></div>
          <div id="cMic" style="margin-bottom:14px"></div>
          <div class="changes">
            <div class="ch-diag" id="dA"></div>
            <div class="ch-mid">
              <div class="ch-time" id="cTime">1:00</div>
              <div class="ch-count" id="cCount">0</div>
              <div class="hint">clean changes</div>
              <button class="btn primary" id="cGo" style="margin-top:10px">▶ Start</button>
              <button class="pad ch-pad" id="cTap" disabled>+1</button>
            </div>
            <div class="ch-diag" id="dB"></div>
          </div>
          <div class="ch-hist" id="cHist"></div>
        </div>
        <div class="card">
          <h3>Practice time, last 14 days</h3>
          <div class="week" id="week"></div>
          <p class="hint" id="weekTxt" style="margin:8px 0 0"></p>
        </div>
      </div>`));
      const $ = (s) => host.querySelector(s);

      // ---- builder ----
      App.seg($('#presetSeg'), Object.keys(PRESETS).map((k) => ({ label: PRESETS[k].label, value: k })), null, (k) => {
        routine = PRESETS[k].blocks.map(([type, mins]) => ({ type, mins })); saveR(); drawBlocks();
      });
      const add = $('#addType');
      Object.keys(TYPES).forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = TYPES[k].label; add.appendChild(o); });
      $('#addBtn').addEventListener('click', () => { if (routine.length < 12) { routine.push({ type: add.value, mins: 5 }); saveR(); drawBlocks(); } });
      function drawBlocks() {
        const box = $('#blocks'); box.innerHTML = '';
        routine.forEach((b, i) => {
          const T = TYPES[b.type];
          const row = App.h(`<div class="block-row">
            <span class="b-ico">${i + 1}</span>
            <div class="b-txt"><b>${T.label}</b><span>${T.tip}</span></div>
            <div class="b-min"><button class="btn sm" data-a="-" aria-label="Fewer minutes">−</button><b>${b.mins}</b><span>min</span><button class="btn sm" data-a="+" aria-label="More minutes">+</button></div>
            <div class="b-move"><button class="btn sm" data-a="up" aria-label="Move up">↑</button><button class="btn sm" data-a="down" aria-label="Move down">↓</button><button class="btn sm" data-a="x" aria-label="Remove">✕</button></div>
          </div>`);
          row.querySelectorAll('[data-a]').forEach((btn) => btn.addEventListener('click', () => {
            const a = btn.dataset.a;
            if (a === '-') b.mins = Math.max(1, b.mins - 1);
            if (a === '+') b.mins = Math.min(60, b.mins + 1);
            if (a === 'up' && i > 0) [routine[i - 1], routine[i]] = [routine[i], routine[i - 1]];
            if (a === 'down' && i < routine.length - 1) [routine[i + 1], routine[i]] = [routine[i], routine[i + 1]];
            if (a === 'x') routine.splice(i, 1);
            saveR(); drawBlocks();
          }));
          box.appendChild(row);
        });
        if (!routine.length) box.appendChild(App.h('<p>No blocks yet. Add one below or pick a preset.</p>'));
        $('#total').textContent = `Total: ${routine.reduce((a, b) => a + b.mins, 0)} min`;
        $('#startBtn').disabled = !routine.length;
      }
      $('#startBtn').addEventListener('click', () => { S.start(routine); window.scrollTo({ top: 0, behavior: 'smooth' }); });

      // ---- runner ----
      function drawRunner() {
        const r = $('#runner');
        if (!S.blocks) {
          r.hidden = !S.justFinished;
          if (S.justFinished) r.innerHTML = `<div class="runner-done"><div style="font-size:2.4rem"></div><h2>Session complete!</h2><p>Nice work. You've finished ${Store.get('sessionsDone', 0)} session${Store.get('sessionsDone', 0) === 1 ? '' : 's'} so far.</p><button class="btn" id="dismiss">Close</button></div>`;
          const d = r.querySelector('#dismiss'); if (d) d.addEventListener('click', () => { S.justFinished = false; drawRunner(); });
          return;
        }
        r.hidden = false;
        const b = S.blocks[S.idx], T = TYPES[b.type];
        const total = S.blocks.reduce((a, x) => a + x.mins * 60, 0);
        const doneS = S.blocks.slice(0, S.idx).reduce((a, x) => a + x.mins * 60, 0) + (b.mins * 60 - S.remaining);
        const next = S.blocks[S.idx + 1];
        if (!r.querySelector('.runner')) {
          r.innerHTML = `<div class="runner">
            <div class="tag" id="rStep"></div>
            <div class="r-head"><h2 id="rName" style="margin:0"></h2></div>
            <p id="rTip" style="margin:.3em 0 0"></p>
            <div class="r-time" id="rTime"></div>
            <div class="lbar"><span id="rBar"></span></div>
            <p class="hint" id="rNext"></p>
            <div class="btn-row" style="justify-content:center">
              <button class="btn primary" id="rPause"></button>
              <button class="btn" id="rSkip">Skip to next block</button>
              <button class="btn" id="rOpen"></button>
              <button class="btn" id="rEnd">End session</button>
            </div></div>`;
          r.querySelector('#rPause').addEventListener('click', S.toggle);
          r.querySelector('#rSkip').addEventListener('click', S.skip);
          r.querySelector('#rEnd').addEventListener('click', S.end);
          r.querySelector('#rOpen').addEventListener('click', () => {
            const T2 = TYPES[S.blocks[S.idx].type];
            if (T2.setup) T2.setup();
            if (T2.anchor) host.querySelector('#' + T2.anchor).scrollIntoView({ behavior: 'smooth' });
            else if (T2.go) App.go(T2.go);
          });
        }
        r.querySelector('#rStep').textContent = `Block ${S.idx + 1} of ${S.blocks.length}`;
        r.querySelector('#rName').textContent = T.label;
        r.querySelector('#rTip').textContent = T.tip;
        r.querySelector('#rTime').textContent = fmt(S.remaining);
        r.querySelector('#rTime').classList.toggle('paused', !S.running);
        r.querySelector('#rBar').style.width = (doneS / total) * 100 + '%';
        r.querySelector('#rNext').textContent = next ? `Up next: ${TYPES[next.type].label} (${next.mins} min)` : 'Last block. Finish strong!';
        r.querySelector('#rPause').textContent = S.running ? 'Pause' : '▶ Resume';
        const open = r.querySelector('#rOpen');
        open.hidden = !T.go; open.textContent = T.anchor ? 'Go to the trainer ↓' : `Open ${T.label} →`;
      }
      S.listeners.add(drawRunner);
      this._off = () => S.listeners.delete(drawRunner);

      // ---- one-minute changes ----
      const pool = Chords.all.filter((c) => c.cat !== 'Power');
      const cfg = Object.assign({ a: 'G', b: 'C' }, Store.get('changesPair', {}));
      ['chA', 'chB'].forEach((id) => {
        const sel = $('#' + id);
        Chords.cats.filter((c) => c !== 'Power').forEach((cat) => {
          const og = document.createElement('optgroup'); og.label = cat;
          pool.filter((c) => c.cat === cat).forEach((c) => { const o = document.createElement('option'); o.value = c.name; o.textContent = c.name; og.appendChild(o); });
          sel.appendChild(og);
        });
        sel.value = id === 'chA' ? cfg.a : cfg.b;
        sel.addEventListener('change', () => { cfg.a = $('#chA').value; cfg.b = $('#chB').value; Store.set('changesPair', cfg); drawPair(); });
      });
      [['G', 'C'], ['C', 'D'], ['G', 'D'], ['Em', 'C'], ['Am', 'E'], ['D', 'A'], ['Am', 'Dm'], ['C', 'F (mini)'], ['F', 'C'], ['Bm', 'G']].forEach(([a, b]) => {
        const chip = App.h(`<button class="chip">${a} ↔ ${b}</button>`);
        chip.addEventListener('click', () => { if (cs.state !== 'idle') return; cfg.a = a; cfg.b = b; $('#chA').value = a; $('#chB').value = b; Store.set('changesPair', cfg); drawPair(); });
        $('#pairs').appendChild(chip);
      });
      const pairKey = () => cfg.a + ' ↔ ' + cfg.b;
      function drawPair() {
        ['A', 'B'].forEach((k) => {
          const ch = Chords.byName(k === 'A' ? cfg.a : cfg.b);
          const box = $('#d' + k); box.innerHTML = '';
          const d = Chords.diagram(ch, { onString: (s) => Audio2.pluckString(s, ch.frets[s]) });
          box.appendChild(d);
          const name = App.h(`<button class="btn sm">${ch.name} </button>`); name.addEventListener('click', () => Audio2.strum(Chords.midi(ch)));
          box.appendChild(name);
        });
        drawHist();
      }
      function drawHist() {
        const hist = Store.get('changes', []).filter((h) => h.p === pairKey());
        const bestN = hist.reduce((m, h) => Math.max(m, h.n), 0);
        const last = hist.slice(-10);
        const max = Math.max(bestN, 1);
        $('#cHist').innerHTML = hist.length
          ? `<div class="kv"><span>Best</span><b>${bestN} changes</b><span style="min-width:0;margin-left:12px">Attempts</span><b>${hist.length}</b></div>
             <div class="bars">${last.map((h) => `<div class="bar" title="${h.d}: ${h.n}"><span style="height:${(h.n / max) * 100}%"></span><i>${h.n}</i></div>`).join('')}</div>`
          : '<p class="hint" style="margin:0">No attempts at this pair yet. Your results will show here.</p>';
      }
      const cs = { state: 'idle', end: 0, n: 0, t: null };
      function setCs(state) {
        cs.state = state;
        $('#cGo').textContent = state === 'idle' ? '▶ Start' : '■ Stop';
        $('#cTap').disabled = state !== 'run';
        ['chA', 'chB'].forEach((id) => { $('#' + id).disabled = state !== 'idle'; });
      }
      function csTick() {
        const left = (cs.end - Date.now()) / 1000;
        if (cs.state === 'count') {
          $('#cTime').textContent = Math.ceil(left) > 0 ? 'Get ready… ' + Math.ceil(left) : 'Go!';
          if (left <= 0) { cs.state = 'run'; setCs('run'); cs.end = Date.now() + 60000; Audio2.click(null, true); }
        } else if (cs.state === 'run') {
          $('#cTime').textContent = fmt(left);
          if (left <= 0) {
            clearInterval(cs.t); chime();
            const hist = Store.get('changes', []);
            const prevBest = hist.filter((h) => h.p === pairKey()).reduce((m, h) => Math.max(m, h.n), 0);
            hist.push({ p: pairKey(), n: cs.n, d: todayKey() }); Store.set('changes', hist.slice(-300));
            $('#cTime').textContent = cs.n > prevBest && prevBest > 0 ? 'New best!' : 'Done!';
            setCs('idle'); drawHist();
          }
        }
      }
      $('#cGo').addEventListener('click', () => {
        Audio2.ensure();
        if (cs.state !== 'idle') { clearInterval(cs.t); setCs('idle'); $('#cTime').textContent = 'Stopped'; return; }
        cs.n = 0; $('#cCount').textContent = 0; cs.end = Date.now() + 3000; setCs('count');
        clearInterval(cs.t); cs.t = setInterval(csTick, 100); csTick();
      });
      const tap = () => {
        if (cs.state !== 'run') return;
        cs.n++; $('#cCount').textContent = cs.n;
        const ch = Chords.byName(cs.n % 2 ? cfg.b : cfg.a);
        Audio2.strum(Chords.midi(ch), { vel: 0.5, spread: 0.015 });
        const p = $('#cTap'); p.classList.add('down'); setTimeout(() => p.classList.remove('down'), 90);
      };
      $('#cTap').addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
      // the microphone counts a change each time the other chord of the pair is strummed
      let on = 0, was = '';
      const pcsOf = (n) => [...new Set(Chords.midi(Chords.byName(n)).map((m) => m % 12))];
      this._mic = Mic.toggle('changes', 'Count for me', (x) => {
        if (cs.state !== 'run') { was = ''; return; }
        if (x.onset) on = performance.now();
        if (!on || performance.now() - on < 210) return; on = 0;
        const ch = x.chroma(), a = Mic.fit(ch, pcsOf(cfg.a)), b = Mic.fit(ch, pcsOf(cfg.b)); if (Math.max(a, b) < 0.42 || Math.abs(a - b) < 0.05) return;
        const k = a > b ? 'A' : 'B'; if (k === was) return; const first = !was; was = k; if (first) return;
        cs.n++; $('#cCount').textContent = cs.n; $('#d' + k).classList.add('heard'); setTimeout(() => { const d = $('#d' + k); if (d) d.classList.remove('heard'); }, 260);
      });
      $('#cMic').appendChild(this._mic); $('#cMic').appendChild(App.h('<p class="hint" style="margin:6px 0 0">Turn this on and Fretly listens for each new chord, so both hands stay on the guitar.</p>'));
      this._key = (e) => {
        if (e.code !== 'Space' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || cs.state !== 'run') return;
        e.preventDefault(); if (!e.repeat) tap();
      };
      window.addEventListener('keydown', this._key);
      this._cs = cs;

      // ---- history ----
      const log = Store.get('practiceSecs', {});
      const week = $('#week');
      let sum = 0; const vals = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const k = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const m = Math.round((log[k] || 0) / 60); sum += m; vals.push([k, m, d]);
      }
      const mx = Math.max(10, ...vals.map((v) => v[1]));
      vals.forEach(([k, m, d]) => week.appendChild(App.h(`<div class="bar${k === todayKey() ? ' today' : ''}" title="${k}: ${m} min"><span style="height:${(m / mx) * 100}%"></span><i>${'SMTWTFS'[d.getDay()]}</i></div>`)));
      $('#weekTxt').textContent = `${sum} minutes in the last two weeks · ${Store.get('sessionsDone', 0)} sessions completed. Only time spent in a timed session is counted.`;

      drawBlocks(); drawRunner(); drawPair();
    },
    unmount() {
      if (this._off) this._off();
      window.removeEventListener('keydown', this._key);
      if (this._cs) clearInterval(this._cs.t);
      if (this._mic) this._mic.stop();
    },
  });

  window.addEventListener('DOMContentLoaded', drawPill);
  window.addEventListener('pagehide', flush);
})();
