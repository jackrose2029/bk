/* Tuner: a needle that listens through the microphone, plus reference tones and tuning by ear */
App.register({
  id: 'tuner', title: 'Tuner', icon: '', order: 5,
  blurb: 'A needle tuner that hears your guitar, and reference tones for every tuning.',
  mount(host) {
    const progress = Store.get('progress', {}); progress.tuner = true; Store.set('progress', progress);
    let tuningKey = Store.get('tuning', 'standard'); if (!Theory.TUNINGS[tuningKey]) tuningKey = 'standard';
    let stopTone = null, active = -1, mode = 'pluck', loopTimer = null;
    // meter face
    const NS = 'http://www.w3.org/2000/svg', P = (c, r) => { const a = (c / 50) * 52 * Math.PI / 180; return [200 + r * Math.sin(a), 236 - r * Math.cos(a)]; };
    let face = ''; for (let c = -50; c <= 50; c += 5) { const big = c % 10 === 0, [x1, y1] = P(c, 178), [x2, y2] = P(c, big ? 194 : 187); face += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="vu-t${Math.abs(c) <= 5 ? ' ok' : ''}"/>`; if (c % 20 === 0 || Math.abs(c) === 50) { const [x, y] = P(c, 208); face += `<text x="${x}" y="${y}" class="vu-n" text-anchor="middle">${c > 0 ? '+' + c : c}</text>`; } }
    const arc = (a, b, r) => { const [x1, y1] = P(a, r), [x2, y2] = P(b, r); return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`; };
    host.appendChild(App.h(`<div>
      <div class="card">
        <h2>Tuner</h2>
        <p>Turn on the microphone and play one string at a time. Turn the peg until the needle stands straight up.</p>
        <div class="controls"><label>Tuning <select id="tsel"></select></label></div>
        <div class="tuner-live">
          <div class="vu" id="vu"><svg viewBox="0 0 400 236" role="img" aria-label="Tuning meter">
            <path d="${arc(-50, 50, 178)}" class="vu-arc"/><path d="${arc(-5, 5, 178)}" class="vu-arc ok"/>${face}
            <text x="28" y="150" class="vu-w">LOW</text><text x="372" y="150" class="vu-w" text-anchor="end">HIGH</text>
            <text x="28" y="220" class="vu-note" id="vuNote"></text><text x="372" y="214" class="vu-hz" text-anchor="end" id="vuHz">Play a string</text>
            <g id="needle" class="vu-needle"><line x1="200" y1="236" x2="200" y2="52"/></g><circle cx="200" cy="240" r="17" class="vu-hub"/></svg></div>
          <div class="tuner-side"><p class="t-say" id="say" role="status">Ready when you are.</p><div id="micHere"></div>
            <div class="pegs" id="pegs"></div><p class="hint" style="margin:0">A string is ticked off once it holds steady in tune.</p></div>
        </div>
      </div>
      <div class="card">
        <h3>Tune by ear</h3>
        <p>Choose a string to hear its note, and keep it playing while you turn the peg. When the two sounds stop wobbling against each other, you're in tune.</p>
        <div class="controls"><label>Sound <span id="modeSeg"></span></label></div>
        <div class="tuner-strings" id="strs"></div>
      </div>
      <div class="grid cols2" style="margin-top:16px">
        <div class="card">
          <h3>The 5th-fret method</h3>
          <ol class="steps">
            <li>Tune the low E (6th) string to the reference note.</li>
            <li>Press the 6th string at <b>fret 5</b>. That's an A: tune the open 5th string to match it.</li>
            <li>Press the 5th string at fret 5 (D) and tune the open 4th string to it.</li>
            <li>Press the 4th string at fret 5 (G) and tune the open 3rd string.</li>
            <li>Press the 3rd string at <b>fret 4</b> (B, the exception!) and tune the open 2nd string.</li>
            <li>Press the 2nd string at fret 5 (E) and tune the open 1st string.</li>
          </ol>
          <div class="btn-row" id="pairs"></div>
        </div>
        <div class="card">
          <h3>Tuning tips</h3>
          <ul class="steps">
            <li><b>Tune up to the note.</b> If you're too high, go below the note, then come back up. This keeps the string from slipping.</li>
            <li><b>Listen for beats.</b> Two almost-matching notes make a slow "wah-wah" pulse. The slower it gets, the closer you are.</li>
            <li><b>Check with a chord.</b> Strum an open E or G when you're done. If something sounds sour, retune that string.</li>
            <li><b>New strings stretch.</b> Expect to retune often for the first few days.</li>
          </ul>
        </div>
      </div>
    </div>`));
    const $ = (s) => host.querySelector(s), flats = () => /halfdown/.test(tuningKey), midiOf = (s) => Theory.TUNINGS[tuningKey].midi[s];

    // ---------- listening ----------
    let shown = 0, target = 0, hold = 0, quiet = 0, raf = 0; const done = new Set(), recent = [];
    const mic = Mic.toggle('tuner', 'Turn on the microphone', (x) => {
      if (active >= 0 && x.loud) return; // that's our own reference note
      if (!x.pitch || x.pitch.clarity < 0.85) { if (++quiet > 28) { recent.length = 0; hold = 0; $('#vu').classList.remove('live', 'ok'); target = 0; } return; }
      quiet = 0; recent.push(x.pitch.exact); if (recent.length > 7) recent.shift(); const sorted = recent.slice().sort((a, b) => a - b), m = sorted[sorted.length >> 1];
      let s = 0; for (let i = 1; i < 6; i++) if (Math.abs(m - midiOf(i)) < Math.abs(m - midiOf(s))) s = i;
      const near = Math.abs(m - midiOf(s)) < 3.2, aim = near ? midiOf(s) : Math.round(m), cents = (m - aim) * 100, ok = Math.abs(cents) <= 5;
      target = Math.max(-56, Math.min(56, cents)); $('#vu').classList.add('live'); $('#vu').classList.toggle('ok', ok && near);
      $('#vuNote').textContent = Theory.noteName(aim, flats()); $('#vuHz').textContent = `${Theory.freq(m).toFixed(1)} Hz`;
      $('#say').textContent = !near ? `That's ${Theory.noteName(aim, flats())}. Play one of the six open strings.` : ok ? (done.has(s) ? `String ${6 - s} is in tune.` : 'Hold it there') : cents < 0 ? (cents < -60 ? 'Much too low. Tighten the peg.' : 'A little low. Tighten slowly.') : cents > 60 ? 'Much too high. Loosen the peg.' : 'A little high. Loosen, then come back up.';
      host.querySelectorAll('.peg').forEach((p) => p.classList.toggle('on', near && +p.dataset.s === s));
      if (near && ok) { if (++hold > 16 && !done.has(s)) { done.add(s); pegs(); if (done.size === 6) { $('#say').textContent = 'All six strings are in tune.'; Audio2.strum(Theory.TUNINGS[tuningKey].midi, { vel: 0.5 }); Store.set('tunedByMic', true); if (window.Achieve) Achieve.check(); } } } else hold = 0;
    }, (on) => { if (!on) { $('#vu').classList.remove('live', 'ok'); $('#vuNote').textContent = ''; $('#vuHz').textContent = 'Play a string'; $('#say').textContent = 'Ready when you are.'; target = 0; } else { $('#say').textContent = 'Play the thickest string.'; loop(); } });
    $('#micHere').appendChild(mic); this._mic = mic;
    const loop = () => { cancelAnimationFrame(raf); const f = () => { if (!host.isConnected || !$('#needle')) return; shown += (target - shown) * 0.16; $('#needle').setAttribute('transform', `rotate(${((shown / 50) * 52).toFixed(2)} 200 236)`); if (Mic.on || Math.abs(shown) > 0.1) raf = requestAnimationFrame(f); }; f(); };
    function pegs() { $('#pegs').innerHTML = [0, 1, 2, 3, 4, 5].map((s) => `<span class="peg${done.has(s) ? ' done' : ''}" data-s="${s}"><b>${Theory.noteName(midiOf(s), flats())}</b><i>${done.has(s) ? '✓' : 6 - s}</i></span>`).join(''); }

    // ---------- reference notes ----------
    const sel = $('#tsel');
    Object.keys(Theory.TUNINGS).forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = Theory.TUNINGS[k].name; sel.appendChild(o); });
    sel.value = tuningKey;
    sel.addEventListener('change', () => { tuningKey = sel.value; Store.set('tuning', tuningKey); stop(); done.clear(); draw(); pegs(); });
    App.seg($('#modeSeg'), [{ label: 'Plucked (repeats)', value: 'pluck' }, { label: 'Steady tone', value: 'tone' }], mode, (v) => { mode = v; const a = active; stop(); if (a >= 0) start(a); });
    function stop() { if (stopTone) stopTone(); stopTone = null; clearInterval(loopTimer); loopTimer = null; active = -1; host.querySelectorAll('.tstr').forEach((b) => b.classList.remove('on')); }
    function start(s) {
      stop(); active = s; const m = midiOf(s);
      if (mode === 'tone') stopTone = Audio2.tone(Theory.freq(m)); else { Audio2.pluck(m); loopTimer = setInterval(() => Audio2.pluck(m), 1800); }
      host.querySelectorAll('.tstr')[5 - s].classList.add('on');
    }
    function draw() {
      const box = $('#strs'); box.innerHTML = '';
      for (let s = 5; s >= 0; s--) {
        const m = midiOf(s), b = App.h(`<button class="tstr"><span class="tnum">${6 - s}</span><span class="tnote">${Theory.noteWithOctave(m, flats())}</span><span class="thz">${Theory.freq(m).toFixed(1)} Hz</span><span class="tline" style="height:${1 + (5 - s) * 0.6}px"></span></button>`);
        b.addEventListener('click', () => (active === s ? stop() : start(s))); box.appendChild(b);
      }
    }
    [[0, 5, 1], [1, 5, 2], [2, 5, 3], [3, 4, 4], [4, 5, 5]].forEach(([s, f, t]) => {
      const std = Theory.TUNINGS.standard.midi, b = App.h(`<button class="btn sm">String ${6 - s} fret ${f}, then ${6 - t} open</button>`);
      b.addEventListener('click', () => { Audio2.pluck(std[s] + f); setTimeout(() => Audio2.pluck(std[t]), 700); }); $('#pairs').appendChild(b);
    });
    this._stop = () => { stop(); cancelAnimationFrame(raf); mic.stop(); };
    draw(); pegs();
  },
  unmount() { if (this._stop) this._stop(); },
});
