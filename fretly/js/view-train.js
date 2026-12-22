/* Train: fretboard quizzes, chord quiz and ear training */
(function () {
  const MODES = [
    { id: 'find', label: 'Find the note', desc: 'A note and a string are shown. Tap where that note lives on the fretboard (frets 0–12).' },
    { id: 'name', label: 'Name the note', desc: 'A dot lights up on the neck. Pick its name.' },
    { id: 'chord', label: 'Name the chord', desc: 'Look at the diagram and pick the chord name.' },
    { id: 'quality', label: 'Major or minor?', desc: 'Listen to the chord. Is it happy (major) or sad (minor)?' },
    { id: 'interval', label: 'Intervals', desc: 'Two notes play one after the other. How far apart are they?' },
    { id: 'degree', label: 'Scale degrees', desc: 'A short chord sequence sets the key, then one note plays. Which step of the scale is it? (Do re mi…)' },
    { id: 'prog', label: 'Progressions', desc: 'Four chords play. Which progression is it? The key is shown and the first chord is always played on beat one.' },
    { id: 'echo', label: 'Melody echo', desc: 'Listen to a short melody, then play it back on the fretboard. The first note is given. Any position works, as long as the pitch is right.' },
    { id: 'daily', label: 'Daily challenge', desc: '10 mixed questions from every drill. Your best score for each day is saved.' },
  ];
  const SOLFEGE = ['1 · Do', '2 · Re', '3 · Mi', '4 · Fa', '5 · Sol', '6 · La', '7 · Ti'];
  const MAJ = [0, 2, 4, 5, 7, 9, 11];
  const PROGS = [
    { name: 'I – V – vi – IV', deg: [0, 4, 5, 3] }, { name: 'I – IV – V – I', deg: [0, 3, 4, 0] }, { name: 'vi – IV – I – V', deg: [5, 3, 0, 4] },
    { name: 'I – vi – IV – V', deg: [0, 5, 3, 4] }, { name: 'ii – V – I – I', deg: [1, 4, 0, 0] }, { name: 'I – IV – vi – V', deg: [0, 3, 5, 4] },
    { name: 'I – iii – IV – V', deg: [0, 2, 3, 4] }, { name: 'I – V – IV – I', deg: [0, 4, 3, 0] },
  ];
  const TRIQ = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
  const DAILY_SUBS = ['find', 'name', 'chord', 'quality', 'interval', 'degree', 'prog', 'echo', 'name', 'quality'];
  const dayKey = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const IV = [
    { n: 1, name: 'Minor 2nd', hint: 'Jaws theme' }, { n: 2, name: 'Major 2nd', hint: 'Happy Birthday (first two notes)' },
    { n: 3, name: 'Minor 3rd', hint: 'Smoke on the Water riff' }, { n: 4, name: 'Major 3rd', hint: 'When the Saints Go Marching In' },
    { n: 5, name: 'Perfect 4th', hint: 'Here Comes the Bride' }, { n: 6, name: 'Tritone', hint: 'The Simpsons theme' },
    { n: 7, name: 'Perfect 5th', hint: 'Star Wars main theme' }, { n: 8, name: 'Minor 6th', hint: 'The Entertainer' },
    { n: 9, name: 'Major 6th', hint: 'My Bonnie Lies Over the Ocean' }, { n: 10, name: 'Minor 7th', hint: 'Star Trek original theme' },
    { n: 11, name: 'Major 7th', hint: 'Take On Me (chorus leap)' }, { n: 12, name: 'Octave', hint: 'Somewhere Over the Rainbow' },
  ];
  const LEVELS = { easy: [4, 7, 12], medium: [2, 3, 4, 5, 7, 12], hard: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  App.register({
    id: 'train', title: 'Train', icon: '', order: 7,
    blurb: 'Quizzes and ear training that build fretboard and listening skills.',
    mount(host) {
      Theory.setTuning('standard');
      const progress = Store.get('progress', {}); progress.train = true; Store.set('progress', progress);
      const stats = Store.get('quiz', {});
      let mode = Store.get('trainMode', 'find');
      let opts = Object.assign({ naturals: true, level: 'easy', degLevel: 'easy', echoLen: 3, echoScale: 'pent' }, Store.get('trainOpts', {}));
      let daily = { n: 0, right: 0 };
      let streak = 0; let q = null; let locked = false; let timer = null;

      host.appendChild(App.h(`<div>
        <div class="card">
          <h2>Train</h2>
          <p>Short, focused drills. A few minutes a day builds real fretboard and listening skills. Your scores are saved.</p>
          <div class="mode-tabs" id="modes"></div>
        </div>
        <div class="card quiz" id="quiz"></div>
      </div>`));
      // the two drills you answer on the neck can also be answered on a real guitar
      let heardM = null, heardN = 0, fired = 0;
      const mic = this._mic = Mic.toggle('train', 'Answer on my guitar', (x) => {
        if (!x.pitch || x.pitch.clarity < 0.82) { heardN = 0; return; }
        const m = x.pitch.midi; if (m === heardM) heardN++; else { heardM = m; heardN = 1; }
        if (heardN < 4 || locked || !fb || !fb.o.onPick || performance.now() - fired < 420 || x.since > 900) return;
        fired = performance.now(); heardN = -40;
        const want = q && q.s != null ? q.s : -1; let at = null;
        if (want >= 0) { const f = m - Theory.tuning[want]; if (f >= 0 && f <= 12) at = { s: want, f }; }
        if (!at) for (let s = 5; s >= 0 && !at; s--) { const f = m - Theory.tuning[s]; if (f >= 0 && f <= 12) at = { s, f }; }
        if (at) { fb.flash(at.s, at.f); fb.o.onPick(at.s, at.f, m); }
      });
      const modesEl = host.querySelector('#modes');
      MODES.forEach((m) => {
        const b = App.h(`<button class="mode-tab">${m.label}</button>`);
        b.dataset.m = m.id;
        b.addEventListener('click', () => { mode = m.id; Store.set('trainMode', mode); streak = 0; render(); });
        modesEl.appendChild(b);
      });

      const quiz = host.querySelector('#quiz');
      let fb = null;

      function st() { return stats[mode] || (stats[mode] = { right: 0, total: 0, best: 0 }); }
      function record(ok) {
        if (window.Achieve) Achieve.bump('q');
        if (mode === 'daily') { daily.n++; if (ok) daily.right++; drawStats(); return; }
        const s = st(); s.total++; if (ok) { s.right++; streak++; s.best = Math.max(s.best, streak); } else streak = 0;
        Store.set('quiz', stats); drawStats();
      }
      function drawStats() {
        const el0 = quiz.querySelector('#qstats');
        if (mode === 'daily') { if (el0) el0.innerHTML = `<span>Question <b>${Math.min(daily.n + 1, 10)}</b> of 10</span><span>Correct <b>${daily.right}</b></span><span>Today's best <b>${(Store.get('daily', {})[dayKey()] ?? '–')}</b></span>`; return; }
        const s = st();
        const el = quiz.querySelector('#qstats');
        if (el) el.innerHTML = `<span>Streak <b>${streak}</b></span><span>Best streak <b>${s.best}</b></span><span>Accuracy <b>${s.total ? Math.round((s.right / s.total) * 100) + '%' : '–'}</b></span><span>Answered <b>${s.total}</b></span>`;
      }
      function feedback(ok, text) {
        const f = quiz.querySelector('#fbk');
        f.className = 'fbk ' + (ok ? 'ok' : 'bad'); f.innerHTML = text;
      }
      function options(list, onPick, cls) {
        const box = quiz.querySelector('#opts'); box.innerHTML = ''; box.className = 'opts ' + (cls || '');
        list.forEach((o) => {
          const b = App.h(`<button class="opt">${o.label}</button>`);
          b.dataset.v = o.value;
          b.addEventListener('click', () => {
            if (locked) return;
            const ok = onPick(o.value);
            box.querySelectorAll('.opt').forEach((x) => { if (x.dataset.v === String(q.answer)) x.classList.add('right'); });
            if (!ok) b.classList.add('wrong');
          });
          box.appendChild(b);
        });
      }
      function next(delay) { locked = true; clearTimeout(timer); timer = setTimeout(() => { locked = false; if (mode === 'daily' && daily.n >= 10) dailySummary(); else ask(); }, delay); }
      this._clear = () => clearTimeout(timer);

      function render() {
        clearTimeout(timer); locked = false;
        modesEl.querySelectorAll('.mode-tab').forEach((b) => b.classList.toggle('active', b.dataset.m === mode));
        const M = MODES.find((m) => m.id === mode);
        quiz.innerHTML = `
          <div class="q-head"><h3 style="margin:0">${M.label}</h3><div class="qstats" id="qstats"></div></div>
          <p>${M.desc}</p>
          <div class="controls" id="qopts"></div>
          <div class="sub-tag" id="subTag"></div>
          <div class="prompt" id="prompt"></div>
          <div id="stage"></div>
          <div class="opts" id="opts"></div>
          <div class="fbk" id="fbk" role="status" aria-live="polite">&nbsp;</div>`;
        const qo = quiz.querySelector('#qopts');
        if (mode === 'find' || mode === 'name') {
          qo.appendChild(App.h('<label><input type="checkbox" id="nat"> Natural notes only (no sharps/flats)</label>'));
          const nat = qo.querySelector('#nat'); nat.checked = opts.naturals;
          nat.addEventListener('change', () => { opts.naturals = nat.checked; Store.set('trainOpts', opts); ask(); });
        }
        if (mode === 'find' || mode === 'echo' || mode === 'daily') qo.appendChild(mic); else mic.stop();
        if (mode === 'daily') daily = { n: 0, right: 0 };
        if (mode === 'degree') {
          const span = document.createElement('span'); qo.appendChild(App.h('<label>Notes</label>')); qo.appendChild(span);
          App.seg(span, [{ label: '1, 3, 5 only', value: 'easy' }, { label: 'All seven', value: 'all' }], opts.degLevel, (v) => { opts.degLevel = v; Store.set('trainOpts', opts); ask(); });
        }
        if (mode === 'echo') {
          const a = document.createElement('span'), b2 = document.createElement('span');
          qo.appendChild(App.h('<label>Length</label>')); qo.appendChild(a); qo.appendChild(App.h('<label>Notes from</label>')); qo.appendChild(b2);
          App.seg(a, [{ label: '3', value: 3 }, { label: '4', value: 4 }, { label: '5', value: 5 }], opts.echoLen, (v) => { opts.echoLen = +v; Store.set('trainOpts', opts); ask(); });
          App.seg(b2, [{ label: 'C pentatonic', value: 'pent' }, { label: 'C major', value: 'major' }], opts.echoScale, (v) => { opts.echoScale = v; Store.set('trainOpts', opts); ask(); });
        }
        if (mode === 'interval') {
          const span = document.createElement('span'); qo.appendChild(App.h('<label>Level</label>')); qo.appendChild(span);
          App.seg(span, [{ label: 'Easy', value: 'easy' }, { label: 'Medium', value: 'medium' }, { label: 'Hard', value: 'hard' }], opts.level, (v) => { opts.level = v; Store.set('trainOpts', opts); ask(); });
        }
        drawStats();
        ask();
      }

      function ask() {
        const stage = quiz.querySelector('#stage');
        const prompt = quiz.querySelector('#prompt');
        quiz.querySelector('#fbk').innerHTML = '&nbsp;'; quiz.querySelector('#fbk').className = 'fbk';
        quiz.querySelector('#opts').innerHTML = '';
        stage.innerHTML = ''; fb = null;
        const pcs = opts.naturals ? NATURAL : [...Array(12).keys()];
        const m = mode === 'daily' ? DAILY_SUBS[(daily.n + rnd(3)) % DAILY_SUBS.length] : mode;
        quiz.querySelector('#subTag').innerHTML = mode === 'daily' ? `<span class="tag">${MODES.find((x) => x.id === m).label}</span>` : '';

        if (m === 'find') {
          const s = rnd(6); const pc = pick(pcs);
          q = { s, pc, answer: pc };
          prompt.innerHTML = `Find <b class="big">${Theory.NOTE_NAMES[pc]}</b> on the <b>${['6th (low E)', '5th (A)', '4th (D)', '3rd (G)', '2nd (B)', '1st (high E)'][s]}</b> string`;
          const box = App.h('<div class="fb-wrap"></div>'); stage.appendChild(box);
          fb = new Fretboard(box, {
            frets: 12, compact: true,
            onPick(ps, pf, midi) {
              if (locked) return;
              const ok = ps === q.s && Theory.pitchClass(midi) === q.pc;
              const right = []; for (let f = 0; f <= 12; f++) if (Theory.pitchClass(Theory.midiAt(q.s, f)) === q.pc) right.push({ s: q.s, f, cls: 'ok', label: Theory.NOTE_NAMES[q.pc] });
              const marks = right.slice(); if (!ok) marks.push({ s: ps, f: pf, cls: 'bad', label: Theory.noteName(midi) });
              fb.setMarks(marks);
              record(ok);
              feedback(ok, ok ? `✓ Yes! ${Theory.NOTE_NAMES[q.pc]} is at fret ${right.map((r) => r.f).join(' and ')}.` : `That was ${Theory.noteName(midi)}${ps !== q.s ? ' on a different string' : ''}. ${Theory.NOTE_NAMES[q.pc]} is at fret ${right.map((r) => r.f).join(' and ')} on that string.`);
              next(ok ? 1100 : 2200);
            },
          });
          fb.setMarks([]);
          // highlight target string
          const strings = box.querySelectorAll('.fb-string'); if (strings[s]) strings[s].classList.add('target');
        }

        if (m === 'name') {
          let s, f, midi;
          do { s = rnd(6); f = rnd(13); midi = Theory.midiAt(s, f); } while (!pcs.includes(Theory.pitchClass(midi)));
          q = { answer: Theory.pitchClass(midi) };
          prompt.innerHTML = 'What note is this?';
          const box = App.h('<div class="fb-wrap"></div>'); stage.appendChild(box);
          fb = new Fretboard(box, { frets: 12, compact: true, interactive: false });
          fb.setMarks([{ s, f, cls: 'on', label: '?' }]);
          Audio2.pluck(midi);
          options(pcs.map((p) => ({ label: Theory.NOTE_NAMES[p] + (opts.naturals ? '' : (Theory.FLAT_NAMES[p] !== Theory.NOTE_NAMES[p] ? '/' + Theory.FLAT_NAMES[p] : '')), value: p })), (v) => {
            const ok = +v === q.answer; record(ok);
            fb.setMarks([{ s, f, cls: ok ? 'ok' : 'bad', label: Theory.NOTE_NAMES[q.answer] }]);
            feedback(ok, ok ? '✓ Correct!' : `It's ${Theory.NOTE_NAMES[q.answer]}. Count up from the open string ${Theory.noteName(Theory.tuning[s])}: fret ${f}.`);
            next(ok ? 1000 : 2200); return ok;
          }, 'notes');
        }

        if (m === 'chord') {
          const learned = Store.get('learnedChords', []);
          const pool = Chords.all.filter((c) => ['Open', '7ths', 'Power', 'Sus & add'].includes(c.cat) || learned.includes(c.name));
          const ch = pick(pool);
          const wrong = shuffle(pool.filter((c) => c !== ch)).slice(0, 3);
          q = { answer: ch.name };
          prompt.innerHTML = 'Which chord is this?';
          const d = App.h('<div class="quiz-diagram"></div>'); d.appendChild(Chords.diagram(ch)); stage.appendChild(d);
          const hear = App.h('<button class="btn sm">Hear it</button>'); hear.addEventListener('click', () => Audio2.strum(Chords.midi(ch))); stage.appendChild(hear);
          options(shuffle([ch, ...wrong]).map((c) => ({ label: c.name, value: c.name })), (v) => {
            const ok = v === ch.name; record(ok); Audio2.strum(Chords.midi(ch));
            feedback(ok, ok ? `✓ Right, that's ${ch.name}.` : `That's ${ch.name}. ${ch.tip}`);
            next(ok ? 1200 : 2600); return ok;
          });
        }

        if (m === 'quality') {
          const pool = Chords.all.filter((c) => c.type === 'Major' || c.type === 'Minor');
          const ch = pick(pool);
          q = { answer: ch.type };
          prompt.innerHTML = 'Listen. Major or minor?';
          const play = () => Audio2.strum(Chords.midi(ch), { spread: 0.05 });
          const b = App.h('<button class="btn primary big-play">▶ Play again</button>'); b.addEventListener('click', play); stage.appendChild(b);
          setTimeout(play, 250);
          options([{ label: 'Major', value: 'Major' }, { label: 'Minor', value: 'Minor' }], (v) => {
            const ok = v === ch.type; record(ok);
            feedback(ok, `${ok ? 'Yes' : 'No'}, that was <b>${ch.name}</b>, a ${ch.type.toLowerCase()} chord.`);
            next(ok ? 1300 : 2400); return ok;
          }, 'two');
        }

        if (m === 'interval') {
          const set = LEVELS[opts.level];
          const n = pick(set);
          const root = 45 + rnd(14);
          const info = IV.find((i) => i.n === n);
          q = { answer: n };
          prompt.innerHTML = 'Listen to the two notes. What is the interval?';
          const play = () => Audio2.sequence([root, root + n], 0.6);
          const together = () => { Audio2.pluck(root); Audio2.pluck(root + n); };
          const row = App.h('<div class="btn-row" style="justify-content:center"></div>');
          const b1 = App.h('<button class="btn primary">▶ Play again</button>'); b1.addEventListener('click', play);
          const b2 = App.h('<button class="btn">Play together</button>'); b2.addEventListener('click', together);
          row.append(b1, b2); stage.appendChild(row);
          setTimeout(play, 250);
          options(IV.filter((i) => set.includes(i.n)).map((i) => ({ label: i.name, value: i.n })), (v) => {
            const ok = +v === n; record(ok);
            feedback(ok, `${ok ? '✓ Correct' : 'It was a ' + info.name}. Memory trick: ${info.hint}. That's ${n} fret${n > 1 ? 's' : ''} apart on one string.`);
            next(ok ? 1800 : 3200); return ok;
          });
        }

        if (m === 'degree') {
          const keyPc = pick([0, 2, 4, 5, 7, 9]); const root = 48 + keyPc;
          const degs = opts.degLevel === 'easy' && mode !== 'daily' ? [0, 2, 4] : [0, 1, 2, 3, 4, 5, 6];
          const d = pick(degs); const note = root + 12 + MAJ[d];
          q = { answer: d };
          prompt.innerHTML = `Key of <b>${Theory.NOTE_NAMES[keyPc]}</b> major. Which scale step is the note?`;
          const cadence = () => {
            const c = Audio2.ensure(); if (!c) return 0;
            [0, 3, 4, 0].forEach((dg, i) => Audio2.strum([root + MAJ[dg] - 12, root + MAJ[dg], root + MAJ[(dg + 2) % 7] + (dg + 2 > 6 ? 12 : 0), root + MAJ[(dg + 4) % 7] + (dg + 4 > 6 ? 12 : 0)], { when: c.currentTime + 0.05 + i * 0.55, vel: 0.6 }));
            return 2.4;
          };
          const playNote = (delay) => { const c = Audio2.ctx; Audio2.pluck(note, c.currentTime + (delay || 0.05), 0.9); };
          const row = App.h('<div class="btn-row" style="justify-content:center"></div>');
          const b1 = App.h('<button class="btn primary">▶ Note again</button>'); b1.addEventListener('click', () => playNote());
          const b2 = App.h('<button class="btn">Key again</button>'); b2.addEventListener('click', () => { const t = cadence(); setTimeout(() => playNote(), t * 1000); });
          const b3 = App.h('<button class="btn">Hear "Do" (1)</button>'); b3.addEventListener('click', () => Audio2.pluck(root + 12));
          row.append(b1, b2, b3); stage.appendChild(row);
          setTimeout(() => { const t = cadence(); setTimeout(() => playNote(), t * 1000); }, 200);
          options(degs.map((x) => ({ label: SOLFEGE[x], value: x })), (v) => {
            const ok = +v === d; record(ok);
            feedback(ok, `${ok ? 'Yes' : 'No'}: it was <b>${SOLFEGE[d]}</b> (${Theory.NOTE_NAMES[(keyPc + MAJ[d]) % 12]}). ${d === 0 ? 'Do feels like home.' : d === 4 ? 'Sol feels strong and open.' : d === 2 ? 'Mi is the sweet, major-sounding note.' : d === 6 ? 'Ti pulls hard back up to Do.' : ''}`);
            Audio2.sequence([root + 12, note], 0.5);
            next(ok ? 1700 : 3000); return ok;
          }, degs.length > 3 ? '' : 'two three');
        }

        if (m === 'prog') {
          const keyPc = pick([0, 7, 2, 9]);
          const P = pick(PROGS);
          const wrong = shuffle(PROGS.filter((x) => x !== P)).slice(0, 3);
          q = { answer: P.name };
          prompt.innerHTML = `Key of <b>${Theory.NOTE_NAMES[keyPc]}</b> major. Which progression is this?`;
          const voic = P.deg.map((dg) => ChordGen.best((keyPc + MAJ[dg]) % 12, TRIQ[dg]));
          const play = () => { const c = Audio2.ensure(); if (!c) return; voic.forEach((v, i) => { Audio2.strum(Chords.midi(v), { when: c.currentTime + 0.05 + i * 1.0 }); Audio2.pluck(36 + ((keyPc + MAJ[P.deg[i]]) % 12), c.currentTime + 0.05 + i * 1.0, 0.7, { lp: 600 }); }); };
          const b = App.h('<button class="btn primary big-play">▶ Play again</button>'); b.addEventListener('click', play); stage.appendChild(b);
          stage.appendChild(App.h('<p class="hint" style="margin-top:8px">Tip: listen for the bass. I is "home", V wants to go home, vi is the sad cousin of I, IV feels like lifting off.</p>'));
          setTimeout(play, 250);
          options(shuffle([P, ...wrong]).map((x) => ({ label: x.name, value: x.name })), (v) => {
            const ok = v === P.name; record(ok);
            const names = P.deg.map((dg) => ChordGen.name((keyPc + MAJ[dg]) % 12, TRIQ[dg])).join(' – ');
            feedback(ok, `${ok ? '✓ Correct' : 'It was ' + P.name}: <b>${names}</b> in ${Theory.NOTE_NAMES[keyPc]}.`);
            next(ok ? 1800 : 3600); return ok;
          });
        }

        if (m === 'echo') {
          const len = mode === 'daily' ? 3 : opts.echoLen;
          const scale = (mode === 'daily' ? 'pent' : opts.echoScale) === 'pent' ? [0, 2, 4, 7, 9] : MAJ;
          const pool = []; for (let x = 55; x <= 72; x++) if (scale.includes(x % 12)) pool.push(x);
          const mel = [60]; let idx = pool.indexOf(60);
          while (mel.length < len) { let ni; do { ni = idx + pick([-2, -1, 1, 1, 2, -1, 1]); } while (ni < 0 || ni >= pool.length); idx = ni; mel.push(pool[idx]); }
          q = { answer: null, mel, pos: 1 };
          prompt.innerHTML = `Play back the <b>${len}</b>-note melody. It starts on <b>C</b> (shown).`;
          const posFor = (mid) => { for (let s = 5; s >= 0; s--) { const f = mid - Theory.tuning[s]; if (f >= 0 && f <= 5) return { s, f }; } for (let s = 5; s >= 0; s--) { const f = mid - Theory.tuning[s]; if (f >= 0 && f <= 12) return { s, f }; } return null; };
          const start = posFor(60);
          const marks = [{ s: start.s, f: start.f, cls: 'root', label: '1' }];
          const play = () => Audio2.sequence(mel, 0.5);
          const row = App.h('<div class="btn-row" style="justify-content:center"></div>');
          const b1 = App.h('<button class="btn primary">▶ Play melody</button>'); b1.addEventListener('click', play);
          const dots = App.h(`<div class="echo-dots">${mel.map((_, i) => `<span class="${i === 0 ? 'ok' : ''}">${i + 1}</span>`).join('')}</div>`);
          row.append(b1); stage.appendChild(row); stage.appendChild(dots);
          const box = App.h('<div class="fb-wrap" style="margin-top:8px"></div>'); stage.appendChild(box);
          fb = new Fretboard(box, {
            frets: 12, compact: true,
            onPick(ps, pf, midi) {
              if (locked) return;
              const want = q.mel[q.pos];
              if (midi === want) {
                marks.push({ s: ps, f: pf, cls: 'ok', label: String(q.pos + 1) });
                dots.children[q.pos].className = 'ok';
                q.pos++;
                fb.setMarks(marks);
                if (q.pos >= q.mel.length) { record(true); feedback(true, '✓ Perfect echo!'); setTimeout(play, 350); next(2600); }
              } else {
                marks.push({ s: ps, f: pf, cls: 'bad', label: '×' });
                dots.children[q.pos].className = 'bad';
                record(false);
                const ans = q.mel.map((mm, i) => { const p = posFor(mm); return p && { s: p.s, f: p.f, cls: i === 0 ? 'root' : 'on', label: String(i + 1) }; }).filter(Boolean);
                fb.setMarks(ans.concat([{ s: ps, f: pf, cls: 'bad', label: '×' }]));
                feedback(false, `Note ${q.pos + 1} was <b>${Theory.noteName(want)}</b>, ${midi < want ? 'higher' : 'lower'} than what you played. Here's the whole melody:`);
                setTimeout(play, 500); next(3600);
              }
            },
          });
          fb.setMarks(marks);
          setTimeout(play, 300);
        }
      }

      function dailySummary() {
        const k = dayKey(); const all = Store.get('daily', {});
        const isBest = all[k] == null || daily.right > all[k];
        if (isBest) { all[k] = daily.right; Store.set('daily', all); }
        const days = [];
        for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const kk = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); days.push([kk, all[kk], 'SMTWTFS'[d.getDay()]]); }
        const msg = daily.right >= 9 ? 'Outstanding! ' : daily.right >= 7 ? 'Great work! ' : daily.right >= 5 ? 'Solid. Keep going! ' : 'Every day counts. Try again tomorrow! ';
        quiz.querySelector('#prompt').innerHTML = ''; quiz.querySelector('#subTag').innerHTML = '';
        quiz.querySelector('#opts').innerHTML = '';
        quiz.querySelector('#fbk').innerHTML = '&nbsp;';
        quiz.querySelector('#stage').innerHTML = `<div class="daily-done"><div class="dd-score">${daily.right}<span>/10</span></div><h3>${msg}</h3>${isBest ? '<p class="hint">New best for today, saved.</p>' : `<p class="hint">Today's best is still ${all[k]}/10.</p>`}
          <div class="bars week" style="height:90px;max-width:360px;margin:12px auto">${days.map(([kk, v, dl]) => `<div class="bar${kk === k ? ' today' : ''}" title="${kk}: ${v ?? '–'}/10"><span style="height:${((v || 0) / 10) * 100}%"></span><i>${dl}</i></div>`).join('')}</div>
          <button class="btn primary" id="again">Try again</button></div>`;
        quiz.querySelector('#again').addEventListener('click', () => render());
        drawStats();
      }

      render();
    },
    unmount() { if (this._clear) this._clear(); if (this._mic) this._mic.stop(); },
  });
})();
