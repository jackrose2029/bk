/* Jam station: chord charts + drum/bass/guitar backing tracks.
 * Chart format: one line per phrase. "Name: G D Em C x2" ; each chord = 1 bar ; "G_D" splits a bar ; "|" ignored ; "#" comment. */
(function () {
  const STYLES = Band.STYLES;
  const SONGS = [
    { id: 'b1', title: 'Two-Chord Starter', style: 'pop', bpm: 70, level: 'Beginner', chart: '# Just Em and D, two bars each\nVerse: Em Em D D x2' },
    { id: 'b2', title: 'First Light', style: 'pop', bpm: 88, level: 'Beginner', chart: 'Verse: G D Em C x2\nChorus: C G D Em\nChorus: C G D D' },
    { id: 'b3', title: 'Back Porch Blues', style: 'blues', bpm: 92, level: 'Beginner', chart: '# A 12-bar blues in A\nBlues: A7 A7 A7 A7\nBlues: D7 D7 A7 A7\nBlues: E7 D7 A7 E7' },
    { id: 'b4', title: 'Highway Lines', style: 'rock', bpm: 116, level: 'Beginner', chart: 'Verse: E5 E5 G5 A5 x2\nChorus: A5 A5 C5 D5\nChorus: E5 E5 G5_A5 E5' },
    { id: 'b5', title: 'Island Time', style: 'reggae', bpm: 78, level: 'Beginner', chart: 'Verse: C F G F x2\nChorus: Am F C G x2' },
    { id: 'b6', title: 'Slow Rain', style: 'ballad', bpm: 66, level: 'Intermediate', chart: 'Verse: Am F C G\nVerse: Am F C E\nChorus: F G Em Am\nChorus: F G Am Am' },
    { id: 'b7', title: 'Sunday Groove', style: 'funk', bpm: 96, level: 'Intermediate', chart: 'Groove: Em7 Em7 A7 A7 x2\nBridge: Gmaj7 F#m7 Em7 A7' },
    { id: 'b8', title: 'Barre Workout', style: 'rock', bpm: 100, level: 'Intermediate', chart: '# Every chord is a barre shape\nVerse: F Bm F Bm\nChorus: C#m B F#m F#m x2' },
    { id: 'b9', title: 'Gravel Road', style: 'country', bpm: 108, level: 'Beginner', chart: 'Verse: G G C G\nVerse: G G D D\nChorus: C G D G x2' },
    { id: 'b10', title: 'Window Seat', style: 'lofi', bpm: 76, level: 'Intermediate', chart: 'Loop: Cmaj7 Am7 Dm7 G7 x2' },
    { id: 'b11', title: 'Sugar and Salt', style: 'soul', bpm: 98, level: 'Intermediate', chart: 'Verse: A F#m D E x2\nChorus: D E A F#m\nChorus: D E A A' },
    { id: 'b12', title: 'Low Tide', style: 'bossa', bpm: 118, level: 'Intermediate', chart: 'A: Am7 Am7 D9 D9\nA: Dm7 G7 Cmaj7 Cmaj7\nB: Bm7b5 E7 Am7 Am7' },
    { id: 'b13', title: 'Two-Five Diner', style: 'swing', bpm: 126, level: 'Advanced', chart: '# ii-V-I in three keys\nA: Dm7 G7 Cmaj7 Cmaj7\nA: Gm7 C7 Fmaj7 Fmaj7\nB: Am7 D7 Gmaj7 Gmaj7\nB: Dm7 G7 Cmaj7 A7' },
    { id: 'b14', title: 'Rust Belt', style: 'metal', bpm: 138, level: 'Intermediate', chart: 'Riff: E5 E5 G5 F5 x2\nChorus: A5 C5 G5 D5\nChorus: A5 C5 E5 E5' },
    { id: 'b15', title: 'Slow Burn Blues', style: 'blues', bpm: 66, level: 'Intermediate', chart: '# A slow 12-bar in E\nBlues: E7 A7 E7 E7\nBlues: A7 A7 E7 E7\nBlues: B7 A7 E7 B7' },
    { id: 'b16', title: 'Night Shift', style: 'funk', bpm: 104, level: 'Intermediate', chart: 'Groove: Am7 Am7 D9 D9 x2\nBridge: Fmaj7 E7 Am7 Am7' },
  ];
  window.JAM_SONGS = SONGS;
  const SHARP = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

  function transposeName(tok, n) {
    if (!n) return tok;
    const p = ChordGen.parse(tok); if (!p) return tok;
    return SHARP[(p.root + n + 120) % 12] + p.suffix + (p.bass != null ? '/' + SHARP[(p.bass + n + 120) % 12] : '');
  }
  function parseChart(text) {
    const sections = []; const errors = [];
    text.split('\n').forEach((line, li) => {
      line = line.trim(); if (!line || line.startsWith('#')) return;
      let name = null;
      const m = line.match(/^([^:]+):(.*)$/);
      if (m) { name = m[1].trim(); line = m[2].trim(); }
      let toks = line.split(/[\s|]+/).filter(Boolean);
      let rep = 1;
      if (toks.length && /^x\d+$/i.test(toks[toks.length - 1])) { rep = Math.min(8, +toks.pop().slice(1)); }
      const bars = [];
      toks.forEach((t) => {
        const parts = t.split('_');
        const ok = parts.every((c) => { const p = ChordGen.parse(c); return p && p.qid; });
        if (!ok) errors.push(`Line ${li + 1}: can't read "${t}"`);
        else bars.push(parts);
      });
      if (!bars.length) return;
      const sec = name || (sections.length ? sections[sections.length - 1].name : 'Song');
      let target = sections[sections.length - 1];
      if (!target || target.name !== sec) { target = { name: sec, bars: [] }; sections.push(target); }
      for (let r = 0; r < rep; r++) target.bars.push(...bars);
    });
    return { sections, errors };
  }

  App.register({
    id: 'jam', title: 'Jam', icon: '', order: 4.5,
    blurb: 'Play along with drum, bass and guitar backing tracks in twelve styles.',
    mount(host) {
      Theory.setTuning('standard');
      const progress = Store.get('progress', {}); progress.jam = true; Store.set('progress', progress);
      let mine = Store.get('jamSongs', []);
      const opts = Object.assign({ drums: true, bass: true, gtr: true, keys: true, countIn: true, loop: 'all', solo: true }, Store.get('jamOpts', {}));
      const saveOpts = () => Store.set('jamOpts', opts);
      let cur = Object.assign({}, Store.get('jamDraft', null) || SONGS[1]);
      let transpose = 0, playing = false, bars = [], startBar = 0;

      host.appendChild(App.h(`<div>
        <div class="card">
          <h2>Jam Station</h2>
          <p>Pick a song or write your own chord chart, then play along with a backing band. Mute the guitar track to play the chords yourself, or mute everything but the drums to practice your strumming.</p>
          <div class="controls">
            <label>Song <select id="songSel"></select></label>
            <button class="btn sm" id="newSong">+ New song</button>
          </div>
          <div class="jam-top">
            <button class="btn primary jam-play" id="play">▶ Play</button>
            <div class="jam-now"><div class="hint" id="nowSec">Ready</div><div class="jam-chord" id="nowChord">–</div><div class="hint" id="nextChord"></div></div>
            <div class="jam-beats" id="beats"></div>
          </div>
          <div class="controls" style="margin-top:12px">
            <label>Style <select id="style"></select></label>
            <label>Tempo <input type="range" id="bpm" min="50" max="170"> <b id="bpmVal"></b></label>
            <label>Transpose <button class="btn sm" id="tDown" aria-label="Transpose down">−</button><b id="tVal" style="min-width:28px;text-align:center">0</b><button class="btn sm" id="tUp" aria-label="Transpose up">+</button></label>
            <label>Loop <select id="loop"></select></label>
          </div>
          <div class="controls mixer">
            <label class="mix"><input type="checkbox" id="mDrums"> Drums</label>
            <label class="mix"><input type="checkbox" id="mBass"> Bass</label>
            <label class="mix"><input type="checkbox" id="mGtr"> Guitar</label>
            <label class="mix"><input type="checkbox" id="mKeys"> Keys</label>
            <label><input type="checkbox" id="countIn"> Count-in</label>
          </div>
          <div class="chart" id="chart"></div>
          <p class="hint" style="margin:8px 0 0">Click any bar to start from there. Space starts and stops the band.</p>
        </div>
        <div class="card" id="soloCard">
          <div class="set-row"><div><h3>Solo map</h3><p id="soloTxt"></p></div><label class="switch"><input type="checkbox" id="soloOn" aria-label="Show the solo map"><span></span></label></div>
          <div class="fb-wrap" id="soloFb" style="margin-top:14px"></div>
        </div>
        <div class="card">
          <h3>Chords in this song</h3>
          <div class="chord-grid" id="shapes"></div>
        </div>
        <div class="card">
          <h3>Chord chart</h3>
          <p>One line per phrase. Start a line with a section name and a colon (<b>Verse:</b>), then one chord per bar. <b>G_D</b> splits a bar in half, <b>x2</b> at the end repeats the line, and lines starting with <b>#</b> are notes (sharps like F#m are fine).</p>
          <div class="controls"><label style="flex:1 1 260px">Title <input type="text" id="title" class="txt"></label></div>
          <textarea id="chartTxt" class="code chart-txt" rows="7" spellcheck="false" aria-label="Chord chart"></textarea>
          <div class="fbk bad" id="errs" style="text-align:left" role="status"></div>
          <div class="btn-row"><button class="btn primary" id="save">Save to my songs</button><button class="btn" id="del">Delete</button><span class="hint" id="saveMsg" role="status"></span></div>
        </div>
      </div>`));
      const $ = (s) => host.querySelector(s);

      // ---------- song list ----------
      function drawSongSel() {
        const sel = $('#songSel'); sel.innerHTML = '';
        const g1 = document.createElement('optgroup'); g1.label = 'Practice songs (original)';
        SONGS.forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = `${s.title} · ${STYLES[s.style].name} · ${s.level}`; g1.appendChild(o); });
        sel.appendChild(g1);
        if (mine.length) {
          const g2 = document.createElement('optgroup'); g2.label = 'My songs';
          mine.forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = s.title; g2.appendChild(o); });
          sel.appendChild(g2);
        }
        const draftOpt = document.createElement('option'); draftOpt.value = '__draft'; draftOpt.textContent = '' + (cur.title || 'Untitled') + ' (unsaved)';
        if (!SONGS.concat(mine).some((s) => s.id === cur.id)) { sel.appendChild(draftOpt); sel.value = '__draft'; } else sel.value = cur.id;
        $('#del').disabled = !mine.some((s) => s.id === cur.id);
      }
      $('#songSel').addEventListener('change', (e) => {
        const s = SONGS.concat(mine).find((x) => x.id === e.target.value); if (!s) return;
        stop(); cur = Object.assign({}, s); transpose = 0; startBar = 0; opts.loop = 'all'; loadSong();
      });
      $('#newSong').addEventListener('click', () => {
        stop(); cur = { id: 'u' + Date.now(), title: 'My new song', style: 'pop', bpm: 90, chart: 'Verse: G C G D\nChorus: C D G G' }; transpose = 0; startBar = 0; loadSong();
        $('#title').focus(); $('#title').select();
      });

      // ---------- editor ----------
      const styleSel = $('#style');
      Object.keys(STYLES).filter((k) => !STYLES[k].hidden).forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = STYLES[k].name; styleSel.appendChild(o); });
      styleSel.addEventListener('change', () => { cur.style = styleSel.value; draft(); if (playing) { stop(); play(); } });
      const bpm = $('#bpm');
      bpm.addEventListener('input', () => { cur.bpm = +bpm.value; $('#bpmVal').textContent = bpm.value; Audio2.transport.setBpm(cur.bpm); draft(); });
      $('#tDown').addEventListener('click', () => { transpose = Math.max(-11, transpose - 1); drawAll(); });
      $('#tUp').addEventListener('click', () => { transpose = Math.min(11, transpose + 1); drawAll(); });
      $('#loop').addEventListener('change', (e) => { opts.loop = e.target.value; saveOpts(); startBar = 0; drawChart(); });
      [['mDrums', 'drums'], ['mBass', 'bass'], ['mGtr', 'gtr'], ['mKeys', 'keys'], ['countIn', 'countIn']].forEach(([id, k]) => {
        const el = $('#' + id); el.checked = opts[k]; el.addEventListener('change', () => { opts[k] = el.checked; saveOpts(); });
      });
      $('#title').addEventListener('input', (e) => { cur.title = e.target.value; draft(); });
      $('#chartTxt').addEventListener('input', (e) => { cur.chart = e.target.value; draft(); stop(); drawAll(); });
      function draft() {
        const isBuiltIn = SONGS.some((s) => s.id === cur.id);
        const orig = SONGS.concat(mine).find((s) => s.id === cur.id);
        const changed = !orig || orig.chart !== cur.chart || orig.title !== cur.title || orig.style !== cur.style || orig.bpm !== cur.bpm;
        if (isBuiltIn && changed && (orig.chart !== cur.chart || orig.title !== cur.title)) { cur.id = 'u' + Date.now(); if (cur.title === orig.title) cur.title = orig.title + ' (my version)'; $('#title').value = cur.title; drawSongSel(); }
        Store.set('jamDraft', cur);
      }
      $('#save').addEventListener('click', () => {
        if (SONGS.some((s) => s.id === cur.id)) cur.id = 'u' + Date.now();
        const i = mine.findIndex((s) => s.id === cur.id);
        const copy = { id: cur.id, title: cur.title || 'Untitled', style: cur.style, bpm: cur.bpm, chart: cur.chart };
        if (i >= 0) mine[i] = copy; else mine.push(copy);
        Store.set('jamSongs', mine); Store.set('jamDraft', cur);
        $('#saveMsg').textContent = '✓ Saved'; setTimeout(() => { const m = $('#saveMsg'); if (m) m.textContent = ''; }, 1500);
        drawSongSel();
      });
      let delArmed = false;
      $('#del').addEventListener('click', () => {
        if (!delArmed) { delArmed = true; $('#del').textContent = 'Click again to delete'; setTimeout(() => { delArmed = false; const d = $('#del'); if (d) d.textContent = 'Delete'; }, 3000); return; }
        mine = mine.filter((s) => s.id !== cur.id); Store.set('jamSongs', mine);
        cur = Object.assign({}, SONGS[1]); loadSong();
      });

      function loadSong() {
        styleSel.value = cur.style; bpm.value = cur.bpm; $('#bpmVal').textContent = cur.bpm;
        $('#title').value = cur.title; $('#chartTxt').value = cur.chart;
        Store.set('jamDraft', cur);
        drawSongSel(); drawAll();
      }

      // ---------- chart rendering ----------
      let parsed = { sections: [], errors: [] };
      function drawAll() {
        parsed = parseChart(cur.chart || '');
        $('#tVal').textContent = (transpose > 0 ? '+' : '') + transpose;
        $('#errs').textContent = parsed.errors.join(' · ');
        // loop select
        const loop = $('#loop'); loop.innerHTML = '<option value="all">Whole song</option><option value="none">Off (play once)</option>';
        const names = [...new Set(parsed.sections.map((s) => s.name))];
        names.forEach((n) => { const o = document.createElement('option'); o.value = 's:' + n; o.textContent = n + ' only'; loop.appendChild(o); });
        if (![...loop.options].some((o) => o.value === opts.loop)) opts.loop = 'all';
        loop.value = opts.loop;
        drawChart(); drawShapes(); drawSolo(true);
      }
      function drawChart() {
        bars = [];
        parsed.sections.forEach((s, si) => s.bars.forEach((b) => bars.push({ sec: s.name, si, chords: b.map((c) => transposeName(c, transpose)) })));
        const box = $('#chart'); box.innerHTML = '';
        if (!bars.length) { box.appendChild(App.h('<p class="hint">Write some chords in the chart below.</p>')); return; }
        let idx = 0;
        parsed.sections.forEach((s) => {
          const inLoop = !opts.loop.startsWith('s:') || opts.loop.slice(2) === s.name;
          const sec = App.h(`<div class="chart-sec${inLoop ? '' : ' dim'}"><div class="chart-name">${s.name}</div><div class="chart-bars"></div></div>`);
          s.bars.forEach(() => {
            const i = idx++;
            const b = App.h(`<button class="cbar${i === startBar ? ' start' : ''}">${bars[i].chords.map((c) => `<span>${c}</span>`).join('')}</button>`);
            b.dataset.i = i;
            b.addEventListener('click', () => { startBar = i; host.querySelectorAll('.cbar').forEach((x) => x.classList.toggle('start', +x.dataset.i === i)); if (playing) { stop(); play(); } else strumName(bars[i].chords[0]); });
            sec.querySelector('.chart-bars').appendChild(b);
          });
          box.appendChild(sec);
        });
      }
      const voicing = Band.voicing;
      const strumName = (name) => { const v = voicing(name); if (v) Audio2.strum(Chords.midi(v)); };
      function drawShapes() {
        const box = $('#shapes'); box.innerHTML = '';
        const uniq = [...new Set(bars.flatMap((b) => b.chords))];
        uniq.forEach((n) => {
          const v = voicing(n); if (!v) return;
          const t = App.h(`<button class="chord-tile"><div class="ct-name">${n}</div></button>`);
          t.insertBefore(Chords.diagram(v, { mini: true }), t.firstChild);
          t.addEventListener('click', () => Audio2.strum(Chords.midi(v)));
          box.appendChild(t);
        });
        if (!uniq.length) box.appendChild(App.h('<p class="hint">No chords yet.</p>'));
      }

      // ---------- playback ----------
      const voices = Band.voices();

      // ---------- solo map: a safe scale for the whole song, with the notes of the chord you're on lit up ----------
      const PENT = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], blues: [0, 3, 5, 6, 7, 10] };
      let solo = null, soloFb = null, soloChord = '';
      function findKey() {
        const cs = bars.flatMap((b) => b.chords).map((n) => ChordGen.parse(n)).filter((p) => p && p.qid); if (!cs.length) return null;
        const doms = cs.filter((p) => /^(7|9)$/.test(p.qid)).length;
        if (doms > cs.length * 0.7) return { root: cs[0].root, kind: 'blues' };
        const MAJ = [0, 2, 4, 5, 7, 9, 11]; let best = null;
        for (let k = 0; k < 12; k++) {
          let sc = 0; cs.forEach((p, i) => { ChordGen.q(p.qid).iv.forEach((v) => { sc += MAJ.includes((p.root + v - k + 24) % 12) ? 1 : -1.5; }); if (i === 0 || i === cs.length - 1) sc += p.root === k ? 1.5 : p.root === (k + 9) % 12 ? 1.2 : 0; });
          if (!best || sc > best.sc) best = { k, sc };
        }
        const rel = (best.k + 9) % 12, first = cs[0];
        const minor = first.root === rel || (first.root !== best.k && cs.filter((p) => p.root === rel).length > cs.filter((p) => p.root === best.k).length);
        return minor ? { root: rel, kind: 'minor' } : { root: best.k, kind: 'major' };
      }
      function drawSolo(fresh) {
        const box = $('#soloFb'), on = opts.solo; box.hidden = !on;
        if (fresh) { solo = findKey(); soloChord = ''; }
        $('#soloTxt').textContent = solo ? `Improvise with the ${ChordGen.SPELL[solo.root]} ${solo.kind === 'blues' ? 'blues scale' : solo.kind + ' pentatonic'}. Red dots belong to the chord playing now, so land on those.` : 'Add some chords to see which notes to solo with.';
        if (!on || !solo) { box.innerHTML = ''; soloFb = null; return; }
        if (!soloFb || !box.firstChild) { box.innerHTML = ''; soloFb = new Fretboard(box, { frets: 15, compact: true, root: solo.root }); }
        const scale = PENT[solo.kind].map((i) => (i + solo.root) % 12), p = soloChord && ChordGen.parse(soloChord), tones = p && p.qid ? ChordGen.q(p.qid).iv.map((i) => (i + p.root) % 12) : [];
        const flats = [5, 10, 3, 8, 1].includes(solo.root), marks = [];
        for (let s = 0; s < 6; s++) for (let f = 0; f <= 15; f++) { const pc = Theory.midiAt(s, f) % 12; if (tones.includes(pc)) marks.push({ s, f, cls: 'root', label: Theory.noteName(pc, flats) }); else if (scale.includes(pc)) marks.push({ s, f, cls: 'on', label: Theory.noteName(pc, flats) }); }
        soloFb.o.root = solo.root; soloFb.setMarks(marks);
      }
      $('#soloOn').checked = opts.solo; $('#soloOn').addEventListener('change', (e) => { opts.solo = e.target.checked; saveOpts(); drawSolo(); });
      function loopRange() {
        if (opts.loop.startsWith('s:')) {
          const nm = opts.loop.slice(2);
          const idx = bars.map((b, i) => (b.sec === nm ? i : -1)).filter((i) => i >= 0);
          return [idx[0], idx[idx.length - 1]];
        }
        return [0, bars.length - 1];
      }
      function play() {
        if (!bars.length) return;
        Audio2.ensure();
        const S = STYLES[cur.style];
        const spb = S.sub * 4;
        const [lo, hi] = loopRange();
        let bar = startBar >= lo && startBar <= hi ? startBar : lo;
        const ci = opts.countIn ? spb : 0;
        let ending = false;
        playing = true; $('#play').textContent = '■ Stop';
        drawBeatDots(S);
        Audio2.transport.start({
          bpm: cur.bpm, sub: S.sub,
          onStep(step, t) {
            if (ending) return;
            const stepDur = 60 / cur.bpm / S.sub;
            if (step < ci) {
              if (step % S.sub === 0) { Audio2.drum('rim', t, step === 0 ? 1 : 0.7); showBeat(step / S.sub, t, 'Count-in'); }
              return;
            }
            const k = (step - ci) % spb;
            if (k === 0 && step > ci) { bar++; if (bar > hi) { if (opts.loop === 'none') { ending = true; setTimeout(stop, Audio2.transport.delayFor(t)); return; } bar = lo; } }
            const B = bars[bar];
            const half = B.chords.length > 1 && k >= spb / 2;
            const chord = B.chords[half ? 1 : 0], len = hi - lo + 1, at = bar - lo;
            Band.step(S, k, t, chord, opts, stepDur, voices, {
              change: B.chords.length > 1 && k === spb / 2,
              fill: len >= 4 && (at === len - 1 || (at + 1) % 8 === 0),
              first: k === 0 && step > ci && (at === 0 || bars[bar - 1].sec !== B.sec),
            });
            if (k % S.sub === 0) {
              const beat = k / S.sub;
              setTimeout(() => {
                if (!playing) return;
                if (beat === 0 || (half && k === spb / 2)) showBar(bar, chord);
                showBeat(beat, null, B.sec);
              }, Audio2.transport.delayFor(t));
            }
          },
        });
      }
      function drawBeatDots() { const b = $('#beats'); b.innerHTML = ''; for (let i = 0; i < 4; i++) b.appendChild(App.h(`<span class="mb${i === 0 ? ' acc' : ''}">${i + 1}</span>`)); }
      function showBeat(beat, _t, label) {
        host.querySelectorAll('#beats .mb').forEach((e, i) => e.classList.toggle('now', i === beat));
        if (label === 'Count-in') { $('#nowSec').textContent = 'Count-in…'; }
      }
      function showBar(i, chord) {
        host.querySelectorAll('.cbar').forEach((x) => x.classList.toggle('now', +x.dataset.i === i));
        $('#nowSec').textContent = bars[i].sec + ` · bar ${i + 1} of ${bars.length}`;
        $('#nowChord').textContent = chord;
        if (chord !== soloChord) { soloChord = chord; if (opts.solo) drawSolo(); }
        const [lo, hi] = loopRange();
        const nb = bars[i + 1 > hi ? lo : i + 1];
        $('#nextChord').textContent = 'Next: ' + (bars[i].chords.length > 1 && chord === bars[i].chords[0] ? bars[i].chords[1] : nb.chords[0]);
      }
      function stop() {
        Audio2.transport.stop(); playing = false;
        const c = Audio2.ctx; if (c) Band.hush(voices, c.currentTime);
        const pb = $('#play'); if (!pb) return;
        pb.textContent = '▶ Play';
        host.querySelectorAll('.cbar.now, #beats .now').forEach((e) => e.classList.remove('now'));
        $('#nowSec').textContent = 'Ready'; $('#nowChord').textContent = '–'; $('#nextChord').textContent = '';
        if (soloChord) { soloChord = ''; if (opts.solo) drawSolo(); }
      }
      $('#play').addEventListener('click', () => (playing ? stop() : play()));
      this._stop = stop;
      this._key = (e) => {
        if (e.code !== 'Space' || /INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) return;
        e.preventDefault(); playing ? stop() : play();
      };
      window.addEventListener('keydown', this._key);

      drawBeatDots(); loadSong();
    },
    unmount() { if (this._stop) this._stop(); window.removeEventListener('keydown', this._key); },
  });
})();
