/* The Stage: play a song full screen. Tab slides toward the light, the neck underneath shows where to put your fingers, and the band plays along.
 * It hears you three ways: a real guitar through the microphone, taps on the neck, or Space for timing only. */
(function () {
  const HUE = ['#E4572E', '#F2A541', '#E8D44D', '#5FB878', '#4EA5D9', '#B58BE0']; // low E to high e
  const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif";
  const WIN = 0.24, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function open(song, opt) {
    opt = Object.assign({ part: Songs.parts(song)[0][0], mode: 'play', speed: 100 }, Store.get('stageOpts', {}), opt || {});
    if (!Songs.parts(song).some(([p]) => p === opt.part)) opt.part = Songs.parts(song)[0][0];
    const mix = Object.assign({ band: true, guide: true, click: false }, Store.get('stageMix', {}));
    const saveOpt = () => { Store.set('stageOpts', { part: opt.part, mode: opt.mode }); Store.set('stageMix', mix); };
    const back = document.activeElement, lefty = !!Store.get('lefty', false);
    const nBars = Songs.bars(song), LEN = Songs.length(song), CH = Songs.chordsOf(song);
    const S = Object.assign({}, Band.STYLES[song.style] || Band.STYLES.folk, { beats: song.beats }), V = Band.voices();
    const guitarVoice = song.voice || Audio2.voice;

    const el = App.h(`<div class="stage" role="dialog" aria-modal="true" aria-label="${song.title}, on stage">
      <div class="st-top"><button class="st-b" id="stLeave">Leave</button><b class="st-title">${song.title}</b>
        <span class="st-num"><i id="stHit">0%</i>hit</span><span class="st-num"><i id="stStreak">0</i>in a row</span><button class="st-b st-full" id="stFull">Full screen</button></div>
      <div class="st-main"><canvas></canvas><div class="st-say" aria-live="polite"></div><div class="st-panel"></div></div>
      <div class="st-bot"><button class="st-b st-play" id="stPlay">Play</button><button class="st-b" id="stRe" aria-label="Back to the start">Restart</button>
        <div class="st-prog" id="stProg" role="slider" tabindex="0" aria-label="Position in the song" aria-valuemin="1" aria-valuemax="${nBars}"></div>
        <button class="st-b" id="stLoop" aria-pressed="false">Loop</button><button class="st-b" id="stSet">Set up</button></div>
    </div>`);
    document.body.appendChild(el); document.body.classList.add('staged');
    const $ = (s) => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), panel = $('.st-panel'), say = $('.st-say');

    // ---------- state ----------
    let ev = [], state = [], when = [], maxF = 5, bpm = song.bpm * opt.speed / 100;
    let playing = false, pos = 0, t0 = 0, base = 0, from = 0, sched = 0, stepK = 0, timer = null, raf = 0, lastFrame = 0;
    let loop = null, armed = false, streak = 0, bestStreak = 0, devs = [], wrong = null, held = -1, dead = false, runFrom = 0;
    const vib = [0, 0, 0, 0, 0, 0], sparks = []; let guides = {};
    const rate = () => bpm / 60, barT = (i) => song.pick + i * song.beats, barOf = (t) => clamp(Math.floor((t - song.pick + 1e-6) / song.beats), 0, nBars - 1);
    const chordAt = (t) => { let c = CH[0]; for (const x of CH) if (x.t <= t + 0.01) c = x; return c; };
    const reset = (a, b) => { ev.forEach((e, i) => { if (e.t >= a - 0.01 && e.t < b - 0.01) { state[i] = 0; when[i] = 0; } }); };
    function load() { ev = Songs.part(song, opt.part); state = ev.map(() => 0); when = ev.map(() => 0); maxF = Math.max(5, Songs.maxFret(ev) + 1); layout(); }
    const nowPos = () => (opt.mode === 'wait' ? pos : base + (Audio2.ctx.currentTime - t0) * rate());

    // ---------- playing ----------
    function sound(e, t, vel) {
      const fx = { voice: guitarVoice }, dur = e.d / rate();
      const list = e.dir === 'U' ? e.notes.slice().reverse() : e.notes, chordy = !!e.name;
      list.forEach((n, i) => { const at = t + (chordy ? i * 0.014 : i * 0.004); if (guides[n.s]) guides[n.s](at); guides[n.s] = Audio2.pluck(n.m, at, (e.vel || 0.8) * vel * (chordy ? 0.72 : n.bass ? 0.7 : 1), fx); });
      if (opt.part === 'melody') { const n = e.notes[0]; if (guides[n.s] && dur < 3) guides[n.s](t + dur * 1.02); }
      const d = Math.max(0, (t - Audio2.ctx.currentTime) * 1000); setTimeout(() => { if (!dead) e.notes.forEach((n) => { vib[n.s] = 1; }); }, d);
    }
    function play(at) {
      Audio2.ensure(); closePanel(); stopSound();
      from = at == null ? pos : at; if (loop && (from < barT(loop[0]) - song.pick - 0.01 || from >= barT(loop[1] + 1) - 0.01)) from = loopA();
      if (from >= LEN - 0.02) from = 0;
      const end = loop ? barT(loop[1] + 1) : LEN + 1; reset(from, end); runFrom = from; if (!loop || from <= loopA() + 0.01) { streak = 0; devs = []; }
      playing = true; held = -1; $('#stPlay').textContent = 'Pause'; el.classList.add('is-playing');
      const phase = ((from - song.pick) % song.beats + song.beats) % song.beats, lead = song.beats + phase;
      if (opt.mode === 'wait') { pos = from - 0.4; lastFrame = 0; }
      else { t0 = Audio2.ctx.currentTime + 0.12; base = from - lead; sched = base; stepK = Math.round(from * S.sub); clicked = Math.ceil(base - 1e-6); timer = setInterval(pump, 25); pump(); }
      cv.focus && el.focus(); say.textContent = '';
    }
    let clicked = 0;
    const loopA = () => (loop[0] === 0 ? 0 : barT(loop[0]));
    /** schedule everything due in the next moment */
    function pump() {
      if (!playing || opt.mode === 'wait') return;
      const c = Audio2.ctx, hz = base + (c.currentTime + 0.14 - t0) * rate(), at = (b) => t0 + (b - base) / rate(), end = loop ? barT(loop[1] + 1) : LEN;
      while (clicked < hz && clicked < end) { if (clicked < from - 0.01 || mix.click) { const acc = Math.abs((((clicked - song.pick) % song.beats) + song.beats) % song.beats) < 0.01; if (song.beats !== 6 || ((clicked - song.pick) % 3 + 3) % 3 === 0 || mix.click) Audio2.click(at(clicked), acc, clicked >= from - 0.01); } clicked++; }
      const loud = opt.mode === 'listen' ? 1 : 0.62;
      if (mix.guide || opt.mode === 'listen') ev.forEach((e) => { if (e.t >= Math.max(sched, from - 0.001) && e.t < hz && e.t < end - 0.01) sound(e, at(e.t), loud); });
      if (mix.band) {
        const spb = S.sub * (S.beats || 4);
        for (; stepK / S.sub < hz && stepK / S.sub < end - 0.001; stepK++) {
          const b = stepK / S.sub, inBar = b - song.pick; if (inBar < -0.001) continue;
          const ch = chordAt(b), k = Math.round(inBar * S.sub) % spb, change = Math.abs(ch.t - b) < 0.01 && k !== 0, last = barOf(b) === nBars - 1;
          Band.step(S, k, at(b), ch.name, { drums: !last || k === 0, bass: !last || k === 0, gtr: (opt.part === 'melody' && !song.tab) && !last, keys: opt.part !== 'chords' || S.organ, gtrVel: 0.5 }, 1 / S.sub / rate(), V, { change });
        }
      }
      sched = hz;
    }
    function stopSound() { clearInterval(timer); timer = null; const c = Audio2.ctx; if (c) { Band.hush(V, c.currentTime); Object.values(guides).forEach((f) => f(c.currentTime)); } guides = {}; }
    function pause() { if (!playing) return; pos = Math.max(runFrom, nowPos()); playing = false; stopSound(); $('#stPlay').textContent = 'Play'; el.classList.remove('is-playing'); draw(); }
    function seek(t) { const was = playing; if (was) pause(); pos = clamp(t, 0, LEN - 0.01); reset(pos, LEN + 1); if (was) play(pos); else draw(); }

    // ---------- hearing the player ----------
    function counts() { let h = 0, n = 0; state.forEach((s) => { if (s) { n++; if (s === 1) h++; } }); return { h, n }; }
    function mark(i, good, dt) {
      state[i] = good ? 1 : 2; when[i] = performance.now();
      if (good) { streak++; bestStreak = Math.max(bestStreak, streak); if (dt != null) devs.push(dt); const e = ev[i]; e.notes.forEach((n) => { vib[n.s] = 1; }); if (!calm()) burst(e); if (streak && streak % 25 === 0) shout(streak + ' in a row'); }
      else streak = 0;
      const c = counts(); $('#stHit').textContent = c.n ? Math.round((c.h / c.n) * 100) + '%' : '0%'; $('#stStreak').textContent = streak;
    }
    const nextWait = () => { const end = loop ? barT(loop[1] + 1) : LEN; const i = state.findIndex((s, k) => !s && ev[k].t >= from - 0.01); return i >= 0 && ev[i].t < end - 0.01 ? i : -1; };
    /** ask: does this sound match event e? */
    function tryHit(t, match) {
      if (!playing || opt.mode === 'listen') return false; armed = true;
      if (opt.mode === 'wait') { const i = nextWait(); if (i < 0 || !match(ev[i])) return false; pos = Math.max(pos, ev[i].t); mark(i, true, null); held = -1; return true; } // early is fine: the music jumps to you
      const p = base + (t - t0) * rate(), w = WIN * rate(); let best = -1;
      for (let i = 0; i < ev.length; i++) { if (ev[i].t < p - w) continue; if (ev[i].t > p + w) break; if (state[i] === 1) continue; if (match(ev[i]) && (best < 0 || Math.abs(ev[i].t - p) < Math.abs(ev[best].t - p))) best = i; }
      if (best < 0) return false; mark(best, true, (p - ev[best].t) / rate()); return true;
    }
    const same = (m) => (e) => !e.name && e.notes.some((n) => n.m === m || (n.m - m) % 12 === 0);
    function tapSpace() { // timing only: the app supplies the notes
      const t = Audio2.ctx.currentTime; let hit = null; const ok = tryHit(t, (e) => { hit = hit || e; return true; });
      if (opt.mode === 'listen' || !playing) return; if (ok && !mix.guide) { const i = state.lastIndexOf(1); const e = opt.mode === 'wait' ? hit : ev[recent(i)]; if (e) sound(e, Audio2.ctx.currentTime, 0.9); } else if (ok && opt.mode === 'wait') sound(hit, Audio2.ctx.currentTime, 0.9); else if (!ok) Audio2.drum('rim', null, 0.3);
    }
    const recent = (i) => { let b = i; when.forEach((w, k) => { if (state[k] === 1 && w > (when[b] || 0)) b = k; }); return b; };
    function tapNeck(s, f) {
      const e = ev[0]; if (e && e.name) { const c = chordAt(nowPos() + 0.2 * rate()), v = Songs.voicing(c.name); if (v) { Audio2.strum(Chords.midi(v), { vel: 0.75, voice: guitarVoice }); v.frets.forEach((x, i) => { if (x >= 0) vib[i] = 1; }); } tryHit(Audio2.ctx.currentTime, () => true); return; }
      const m = Songs.STD[s] + f; if (guides[s]) guides[s](); guides[s] = Audio2.pluck(m, null, 0.85, { voice: guitarVoice }); vib[s] = 1;
      if (!tryHit(Audio2.ctx.currentTime, (x) => x.notes.some((n) => n.m === m))) wrong = { s, f, at: performance.now() };
    }
    // microphone: a new pluck or a new pitch starts a listen; it ends when it matches something or has clearly been something else
    let pend = null, lastM = null, stable = 0;
    function heard(x) {
      const c = Audio2.ctx; if (!playing || !c) return; const now = c.currentTime;
      if (x.onset) pend = { t: now - 0.03, n: 0 };
      if (ev[0] && ev[0].name) {
        if (!pend || now - pend.t < 0.2) return; const ch = x.chroma();
        const all = []; for (let r = 0; r < 12; r++) [[0, 4, 7], [0, 3, 7]].forEach((q) => all.push(Mic.fit(ch, q.map((i) => (i + r) % 12)))); const top = Math.max(...all);
        const ok = tryHit(pend.t, (e) => { const p = ChordGen.parse(e.name); if (!p) return false; const pcs = ChordGen.q(p.qid).iv.map((i) => (i + p.root) % 12); return Mic.fit(ch, e.dir === 'B' ? pcs.concat(pcs[0]) : pcs) >= top * 0.86; });
        if (ok || now - pend.t > 0.42) pend = null; return;
      }
      if (!x.pitch || x.pitch.clarity < 0.8) return;
      if (x.pitch.midi === lastM) stable++; else { lastM = x.pitch.midi; stable = 1; }
      if (stable === 3 && !pend && x.since > 160) pend = { t: now - 0.09, n: 0, soft: true };
      if (!pend || stable < 2) return; const m = x.pitch.midi;
      if (tryHit(pend.t, same(m))) { pend = null; return; }
      if (now - pend.t > 0.2) { if (!pend.soft) { const p = Songs.place(m); if (p) wrong = { s: p.s, f: p.f, at: performance.now() }; } pend = null; }
    }
    const mic = Mic.toggle('stage', 'Listen to my guitar', heard, (on) => { if (on) { mix.wasGuide = mix.guide; mix.guide = false; } else if (mix.wasGuide != null) { mix.guide = mix.wasGuide; delete mix.wasGuide; } const b = panel.querySelector('#pGuide'); if (b) b.checked = mix.guide; });

    // ---------- drawing ----------
    let W = 0, H = 0, L = {}, neckImg = null, bgImg = null;
    function layout() {
      const r = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(280, r.width); H = Math.max(220, r.height);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wide = W > 700, neckH = clamp(H * (wide ? 0.31 : 0.29), 92, 270), top = clamp(H * 0.11, 38, 84), lyr = song.lyr && opt.part !== 'chords' ? clamp(H * 0.085, 26, 58) : 12;
      const tapeH = H - neckH - top - lyr - 26, row = Math.min(tapeH / 6, 58);
      L = { wide, top: top + (tapeH - row * 6) / 2, row, lyr, hit: W * (wide ? 0.2 : 0.18), ppb: clamp((W * 0.8) / (4.4 * (song.bpm / 60)), 44, 190), neckY: H - neckH - 6, neckH, nx0: (lefty ? [26, 10] : [64, 34])[wide ? 0 : 1], nx1: W - (lefty ? [64, 34] : [26, 10])[wide ? 0 : 1] };
      // smallest gap between notes must still fit a fret number
      let gap = 9; for (let i = 1; i < ev.length; i++) if (ev[i].t - ev[i - 1].t > 0.05) gap = Math.min(gap, ev[i].t - ev[i - 1].t); L.ppb = Math.max(L.ppb, Math.min(120, (row * 0.72) / gap));
      const mk = (fn) => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); fn(x); return c; };
      bgImg = mk((x) => {
        x.fillStyle = '#141210'; x.fillRect(0, 0, W, H);
        const q = x.createRadialGradient(L.hit, L.top + row * 3, 10, L.hit, L.top + row * 3, Math.max(W, H) * 0.7); q.addColorStop(0, 'rgba(214,158,92,.30)'); q.addColorStop(0.35, 'rgba(120,72,40,.16)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) { const y = L.top + (i + 0.5) * row; x.strokeStyle = HUE[5 - i]; x.globalAlpha = 0.42; x.lineWidth = 1 + i * 0.35; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); } x.globalAlpha = 1;
      });
      neckImg = mk((x) => {
        const y0 = L.neckY, h = L.neckH - 22, X = (f) => nx(f); // rosewood, wires, pearl
        const q = x.createLinearGradient(0, y0, 0, y0 + h); q.addColorStop(0, '#2b1710'); q.addColorStop(0.12, '#4a2b1c'); q.addColorStop(0.55, '#3d2317'); q.addColorStop(1, '#22120b'); x.fillStyle = q; x.beginPath(); x.roundRect(L.nx0 - 2, y0, L.nx1 - L.nx0 + 4, h, 5); x.fill();
        x.save(); x.clip(); x.globalAlpha = 0.16; for (let i = 0; i < 46; i++) { const y = y0 + ((i * 37.7) % h), a = 2 + (i % 5); x.strokeStyle = i % 3 ? '#170b06' : '#8a5a3c'; x.lineWidth = 0.6 + (i % 4) * 0.35; x.beginPath(); x.moveTo(L.nx0, y); for (let k = 0; k <= 8; k++) x.lineTo(L.nx0 + ((L.nx1 - L.nx0) * k) / 8, y + Math.sin(i * 1.7 + k * 0.9) * a); x.stroke(); } x.restore();
        [3, 5, 7, 9, 12, 15].forEach((f) => { if (f > maxF) return; const cx = (X(f - 1) + X(f)) / 2, r = clamp(h * 0.045, 4, 9); (f === 12 ? [0.3, 0.7] : [0.5]).forEach((k) => { const p = x.createRadialGradient(cx - r / 3, y0 + h * k - r / 3, 0, cx, y0 + h * k, r); p.addColorStop(0, '#fffaf0'); p.addColorStop(1, '#c3b69c'); x.fillStyle = p; x.globalAlpha = 0.75; x.beginPath(); x.arc(cx, y0 + h * k, r, 0, 7); x.fill(); x.globalAlpha = 1; }); });
        for (let f = 0; f <= maxF; f++) { const a = X(f); if (!f) { x.fillStyle = '#ece2c9'; x.fillRect(a - 4, y0 - 1, 7, h + 2); } else { const m = x.createLinearGradient(a - 2, 0, a + 2, 0); m.addColorStop(0, '#77736a'); m.addColorStop(0.45, '#f3efe4'); m.addColorStop(1, '#6b675f'); x.fillStyle = m; x.fillRect(a - 1.6, y0, 3.4, h); } if (f) { x.fillStyle = '#9b9488'; x.font = `600 12px ${FONT}`; x.textAlign = 'center'; txt(x, String(f), (X(f - 1) + X(f)) / 2, y0 + h + 15); } }
      });
      if (lefty) neckImg.flip = true; prog();
    }
    // left-handed players see the neck the other way round, with the words still readable
    const mir = (a) => (lefty ? L.nx0 + L.nx1 - a : a);
    function txt(x, s, a, b) { x.fillText(s, a, b); }
    const nx = (f) => { const p = (n) => 1 - Math.pow(2, -n / 12), open = L.wide ? 0 : 0; return mir(L.nx0 + open + ((L.nx1 - L.nx0 - open) * p(f)) / p(maxF)); };
    const cx = (f) => (f ? (nx(f - 1) + nx(f)) / 2 : mir(L.nx0 - (L.wide ? 26 : 16))), ny = (s) => L.neckY + ((L.neckH - 22) * (5 - s + 0.5)) / 6;
    const yOf = (s) => L.top + (5 - s + 0.5) * L.row;
    function burst(e) { e.notes.slice(0, 3).forEach((n) => { for (let i = 0; i < 7; i++) sparks.push({ x: L.hit, y: yOf(n.s), a: Math.random() * 6.3, v: 60 + Math.random() * 150, t: performance.now(), c: HUE[n.s] }); }); if (sparks.length > 120) sparks.splice(0, sparks.length - 120); }
    let shoutT = 0; function shout(t) { say.textContent = t; clearTimeout(shoutT); shoutT = setTimeout(() => { say.textContent = ''; }, 1300); }

    function draw() {
      if (!bgImg) return; const p = playing ? nowPos() : pos, now = performance.now(), row = L.row, x = (t) => L.hit + (t - p) * L.ppb;
      g.drawImage(bgImg, 0, 0, W, H);
      // bar lines
      g.textBaseline = 'alphabetic';
      for (let i = 0; i <= nBars; i++) { const a = x(barT(i)) - L.row * 0.42; if (a < -20 || a > W + 20) continue; g.fillStyle = loop && (i === loop[0] || i === loop[1] + 1) ? '#E5473A' : 'rgba(236,226,206,.34)'; g.fillRect(a, L.top, loop && (i === loop[0] || i === loop[1] + 1) ? 3 : 1.5, row * 6); if (i < nBars) { g.fillStyle = 'rgba(236,226,206,.55)'; g.font = `600 13px ${FONT}`; g.textAlign = 'left'; g.fillText(i + 1, a + 6, L.top + row * 6 + 14); } }
      // chord names
      let shown = ''; const fs = clamp(L.top * 0.42, 20, 40);
      CH.forEach((c) => { const a = x(c.t); if (c.name === shown && !c.bar) return; const on = p >= c.t - 0.02 && p < c.t + c.d - 0.02; if (a > W + 40 || a + c.d * L.ppb < 0) return; g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'left'; g.fillStyle = on ? '#fff' : 'rgba(236,226,206,.62)'; const nxt = CH[CH.indexOf(c) + 1], stick = on ? Math.max(a - row * 0.3, L.hit - row * 0.36) : a - row * 0.3; g.fillText(c.name, nxt && on ? Math.min(stick, x(nxt.t) - row * 0.3 - g.measureText(c.name).width - 8) : stick, L.top - 14); });
      // the light you play in
      const lit = playing ? 0.75 + 0.25 * Math.cos((p - Math.floor(p)) * 6.283) : 0.8; g.save(); g.globalAlpha = lit; g.shadowColor = '#ffcf8a'; g.shadowBlur = 18; g.fillStyle = '#ffe2b0'; g.fillRect(L.hit - 1.5, L.top - 4, 3, row * 6 + 8); g.restore();
      // notes, far ones first
      for (let i = ev.length - 1; i >= 0; i--) {
        const e = ev[i], a = x(e.t); if (a > W + 60 || a + e.d * L.ppb < -40) continue; const st = state[i], past = st === 2, hit = st === 1, r = row * 0.4, age = (now - when[i]) / 1000;
        const live = playing && !st && Math.abs(e.t - p) < 0.12 * rate();
        g.globalAlpha = past ? 0.3 : hit ? Math.max(0.28, 1 - age * 1.6) : 1;
        if (e.name && e.notes.length > 1) { const y1 = yOf(e.notes[e.notes.length - 1].s), y2 = yOf(e.notes[0].s); g.fillStyle = 'rgba(255,240,214,.13)'; g.beginPath(); g.roundRect(a - r, y1 - r, r * 2, y2 - y1 + r * 2, r); g.fill(); g.strokeStyle = 'rgba(255,240,214,.5)'; g.lineWidth = 1.5; g.stroke(); }
        e.notes.forEach((n) => {
          const y = yOf(n.s), col = past ? '#8c867b' : HUE[n.s], len = Math.max(0, e.d * L.ppb - r * 1.2);
          if (!e.name && len > r) { g.fillStyle = col; const al = g.globalAlpha; g.globalAlpha = al * 0.38; g.beginPath(); g.roundRect(a, y - r * 0.42, len, r * 0.84, r * 0.42); g.fill(); g.globalAlpha = al; }
          g.fillStyle = col; g.beginPath(); g.arc(a, y, live ? r * 1.12 : r, 0, 7); g.fill(); if (live) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
          g.fillStyle = '#161310'; g.font = `700 ${r * 1.32}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.f, a, y + 1);
        });
        if (e.name && e.dir !== 'B') { g.fillStyle = 'rgba(255,240,214,.9)'; const y = L.top + row * 6 + 24, q = 6, d = e.dir === 'U' ? -1 : 1; g.beginPath(); g.moveTo(a - q, y - q * d * 0.6); g.lineTo(a + q, y - q * d * 0.6); g.lineTo(a, y + q * d * 0.9); g.fill(); }
        if (hit && age < 0.4) { g.globalAlpha = 1 - age / 0.4; g.strokeStyle = '#fff'; g.lineWidth = 3; e.notes.forEach((n) => { g.beginPath(); g.arc(a, yOf(n.s), r * (1 + age * 3), 0, 7); g.stroke(); }); }
        g.globalAlpha = 1; g.textBaseline = 'alphabetic';
      }
      // words
      if (song.lyr && L.lyr > 20 && (opt.part === 'melody' || opt.part === 'finger')) {
        const y = L.top + row * 6 + 14 + L.lyr * 0.72, sz = clamp(L.lyr * 0.56, 17, 31); g.font = `600 ${sz}px ${FONT}`; g.textAlign = 'center'; let right = -99; let cur = -1; ev.forEach((e, i) => { if (e.lyr && e.lyr !== '_' && e.t <= p + 0.04) cur = i; });
        ev.forEach((e, i) => { if (!e.lyr || e.lyr === '_') return; const s = e.lyr, w = g.measureText(s).width; let a = x(e.t); if (a < -60 || a > W + 60) return; if (a - w / 2 < right + 5) a = right + 5 + w / 2; right = a + w / 2; g.fillStyle = i === cur && playing ? '#fff' : e.t < p ? 'rgba(236,226,206,.4)' : 'rgba(236,226,206,.86)'; g.fillText(s, a, y); });
      }
      // sparks
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i], t = (now - s.t) / 1000; if (t > 0.5) { sparks.splice(i, 1); continue; } g.globalAlpha = 1 - t * 2; g.fillStyle = s.c; g.beginPath(); g.arc(s.x + Math.cos(s.a) * s.v * t, s.y + Math.sin(s.a) * s.v * t + 160 * t * t, 3.2 * (1 - t), 0, 7); g.fill(); } g.globalAlpha = 1;
      drawNeck(p, now);
    }
    function drawNeck(p, now) {
      g.drawImage(neckImg, 0, 0, W, H);
      const a = nx(0), b = nx(maxF), still = calm();
      for (let s = 0; s < 6; s++) {
        const y = ny(s), th = 1.1 + (5 - s) * 0.5; vib[s] *= 0.93; const am = still || vib[s] < 0.02 ? 0 : vib[s] * 4.2 * Math.sin(now * (0.05 + s * 0.012));
        g.strokeStyle = s < 3 ? '#cdb58a' : '#e9e6de'; g.lineWidth = th; g.beginPath(); g.moveTo(mir(L.nx0 - (L.wide ? 8 : 4)), y); g.quadraticCurveTo((a + b) / 2, y + am * 2, b, y); g.stroke();
        if (am && vib[s] > 0.15) { g.globalAlpha = 0.35; g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo((a + b) / 2, y - am * 2, b, y); g.stroke(); g.globalAlpha = 1; }
      }
      // what to press now, and what comes next
      const r = Math.min((L.neckH - 22) / 6 * 0.46, 19), chordy = ev[0] && ev[0].name; let i = ev.findIndex((e, k) => !state[k] && e.t > p - 0.18 * rate()); if (!playing) i = ev.findIndex((e) => e.t >= p - 0.01); if (i < 0) return;
      const dot = (n, col, al, num, ring) => { const X = cx(n.f), Y = ny(n.s); g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); if (num != null) { g.fillStyle = '#161310'; g.font = `700 ${r * 1.15}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, X, Y + 1); } if (ring != null) { g.globalAlpha = Math.min(1, al + 0.1); g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.arc(X, Y, r + 3 + ring * 26, 0, 7); g.stroke(); } g.globalAlpha = 1; g.textBaseline = 'alphabetic'; };
      const e = ev[i], wait = clamp((e.t - p) / rate(), 0, 1);
      if (chordy) { const c = chordAt(p + 0.12), v = Songs.voicing(c.name), nc = CH[CH.indexOf(c) + 1]; if (nc && nc.name !== c.name && (nc.t - p) / rate() < 1.4) { const q = Songs.voicing(nc.name); q && q.frets.forEach((f, s) => { if (f > 0) { g.setLineDash([4, 4]); g.strokeStyle = '#fff6e4'; g.lineWidth = 2; g.beginPath(); g.arc(cx(f), ny(s), r, 0, 7); g.stroke(); g.setLineDash([]); } }); }
        if (v) v.frets.forEach((f, s) => { if (f > 0) dot({ s, f }, HUE[s], 1, v.fingers[s] || ''); else if (f === 0) { g.strokeStyle = HUE[s]; g.lineWidth = 2.5; g.beginPath(); g.arc(cx(0), ny(s), r * 0.6, 0, 7); g.stroke(); } else { g.fillStyle = '#b3aa9a'; g.font = `700 ${r * 1.7}px ${FONT}`; g.textAlign = 'center'; g.fillText('×', cx(0), ny(s) + r * 0.55); } }); }
      else { const e2 = ev[i + 1]; if (e2) e2.notes.forEach((n) => { if (!e.notes.some((m) => m.s === n.s && m.f === n.f)) dot(n, HUE[n.s], 0.32, n.f); }); e.notes.forEach((n) => dot(n, HUE[n.s], 1, n.f, playing ? wait : null)); }
      if (wrong && now - wrong.at < 420) { const X = cx(wrong.f), Y = ny(wrong.s); g.globalAlpha = 1 - (now - wrong.at) / 420; g.strokeStyle = '#ff6a55'; g.lineWidth = 4; g.beginPath(); g.moveTo(X - 9, Y - 9); g.lineTo(X + 9, Y + 9); g.moveTo(X + 9, Y - 9); g.lineTo(X - 9, Y + 9); g.stroke(); g.globalAlpha = 1; }
    }

    let progEls = [];
    function prog() {
      const box = $('#stProg'); if (progEls.length !== nBars) { box.innerHTML = ''; progEls = []; for (let i = 0; i < nBars; i++) { const d = document.createElement('i'); box.appendChild(d); progEls.push(d); } }
      progEls.forEach((d, i) => { d.classList.toggle('lp', !!loop && i >= loop[0] && i <= loop[1]); });
    }
    let lastBar = -1; function tintBars() {
      const b = barOf(playing ? nowPos() : pos); const per = progEls.map(() => [0, 0]); state.forEach((s, i) => { if (s) { const q = per[barOf(ev[i].t)]; q[1]++; if (s === 1) q[0]++; } });
      progEls.forEach((d, i) => { d.classList.toggle('now', i === b); const q = per[i]; d.style.setProperty('--p', q[1] ? q[0] / q[1] : 0); d.classList.toggle('seen', q[1] > 0 && armed); });
      if (b !== lastBar) { lastBar = b; const s = $('#stProg'); s.setAttribute('aria-valuenow', b + 1); s.setAttribute('aria-valuetext', 'Bar ' + (b + 1) + ' of ' + nBars); }
    }

    let tintAt = 0;
    function frame(ts) {
      if (dead) return; raf = requestAnimationFrame(frame);
      if (playing) {
        const end = loop ? barT(loop[1] + 1) : LEN;
        if (opt.mode === 'wait') {
          const dt = lastFrame ? Math.min(0.05, (ts - lastFrame) / 1000) : 0; lastFrame = ts; const i = nextWait();
          let nxt = pos + dt * rate(); if (i >= 0 && nxt >= ev[i].t) { nxt = ev[i].t; if (held !== i) { held = i; } } else held = -1; pos = nxt;
        } else { const p = nowPos(), w = WIN * rate(); ev.forEach((e, i) => { if (!state[i] && e.t >= from - 0.01 && e.t < end - 0.01 && e.t < p - w) { if (armed && opt.mode === 'play') mark(i, false); else state[i] = 0; } }); }
        const p = nowPos(); if (loop && p >= end) { again(); } else if (!loop && p >= LEN + (opt.mode === 'wait' ? 0.6 : 0.8)) finish();
      }
      if (ts - tintAt > 120) { tintAt = ts; tintBars(); }
      if (playing || sparks.length || vib.some((v) => v > 0.02)) draw();
    }
    let rounds = 0;
    function again() { // end of a loop: say how it went, speed up if it was clean, go round
      const a = loopA(), b = barT(loop[1] + 1); let h = 0, n = 0; ev.forEach((e, i) => { if (e.t >= a - 0.01 && e.t < b - 0.01) { n++; if (state[i] === 1) h++; } }); rounds++;
      const pct = n ? Math.round((h / n) * 100) : 0; if (armed && opt.mode === 'play') { if (pct >= 85 && opt.speed < 120) { setSpeed(Math.min(120, opt.speed + 5)); shout(`${pct}%. Up to ${opt.speed}% speed`); } else shout(pct + '%'); }
      playing = false; stopSound(); reset(a, b); play(a);
    }

    // ---------- results ----------
    function finish() {
      const waited = opt.mode === 'wait'; pause(); pos = 0; const tot = ev.length; let h = 0; state.forEach((s) => { if (s === 1) h++; }); const pct = Math.round((h / tot) * 100), whole = runFrom < 0.02;
      if (opt.mode === 'listen') { setup('That’s how it goes. Your turn.'); return; }
      if (!armed || !h) { setup('No notes were heard. Turn on the microphone, tap the neck, or press Space in time.'); return; }
      const stars = pct >= 93 ? 3 : pct >= 80 ? 2 : pct >= 60 ? 1 : 0, all = Store.get('songBest', {}), rec = (all[song.id] = all[song.id] || {}), old = rec[opt.part] || { pct: 0, speed: 0 };
      let best = false; if (whole && !waited) { best = pct > old.pct; rec[opt.part] = { pct: Math.max(old.pct, pct), speed: pct >= 80 ? Math.max(old.speed, opt.speed) : old.speed }; Store.set('songBest', all); if (window.Achieve) { Achieve.bump('song'); setTimeout(Achieve.check, 400); } }
      const avg = devs.length ? devs.reduce((a, b) => a + b, 0) / devs.length : 0, bar = progEls.map(() => 0); state.forEach((s, i) => { if (s === 2) bar[barOf(ev[i].t)]++; }); const worst = bar.indexOf(Math.max(...bar)), hard = Math.max(...bar) > 0 && pct < 97;
      const feel = waited ? 'You took your time, which is how it’s learned. Now try Play along.' : Math.abs(avg) < 0.035 ? 'Your timing was right on the beat.' : avg > 0 ? `You tended to play a little late, by about ${Math.round(avg * 1000)} ms.` : `You tended to rush, by about ${Math.round(-avg * 1000)} ms.`;
      openPanel(`<div class="st-res"><div class="st-stars" aria-label="${stars} of 3 stars">${[1, 2, 3].map((k) => `<span class="${k <= stars && !waited ? 'on' : ''}">★</span>`).join('')}</div>
        <div class="st-pct">${waited ? 'Done' : pct + '%'}</div><p>${waited ? '' : `${h} of ${tot} notes. Longest run: ${bestStreak}. `}${feel}${best && old.pct ? ' That’s a new best.' : ''}</p>
        ${hard && !waited ? `<p>Bar ${worst + 1} was the hardest.</p>` : ''}
        <div class="st-row"><button class="btn primary big" id="rAgain">Play it again</button>${hard && !waited ? `<button class="btn" id="rLoop">Loop bars ${Math.max(1, worst)}–${Math.min(nBars, worst + 2)}, slower</button>` : ''}<button class="btn" id="rSet">Change set-up</button><button class="btn" id="rOut">Back to songs</button></div></div>`);
      panel.querySelector('#rAgain').onclick = () => { fresh(); play(0); }; panel.querySelector('#rSet').onclick = () => setup(); panel.querySelector('#rOut').onclick = close;
      const rl = panel.querySelector('#rLoop'); if (rl) rl.onclick = () => { fresh(); setLoop([Math.max(0, worst - 1), Math.min(nBars - 1, worst + 1)]); setSpeed(Math.min(opt.speed, 70)); play(loopA()); };
      panel.querySelector('#rAgain').focus();
    }
    function fresh() { state = ev.map(() => 0); when = ev.map(() => 0); armed = false; streak = bestStreak = 0; devs = []; pos = 0; $('#stHit').textContent = '0%'; $('#stStreak').textContent = '0'; }

    // ---------- set-up card ----------
    const HOW = { play: 'The band keeps going, and your notes are scored.', wait: 'The music stops at each note until you play it. Best for learning.', listen: 'Sit back and hear how it should sound.' };
    const PART = { melody: 'One note at a time: the tune itself.', easy: 'One strum per chord. Start here for chords.', chords: 'The full strumming pattern.', finger: 'The tune with a bass note underneath, for thumb and fingers.', tab: 'The full solo piece, tune and accompaniment together.' };
    function openPanel(html) { panel.innerHTML = `<div class="st-card">${html}</div>`; panel.classList.add('on'); }
    function closePanel() { panel.classList.remove('on'); mic.remove(); panel.innerHTML = ''; }
    function setup(note) {
      if (playing) pause();
      const b = (Store.get('songBest', {})[song.id] || {});
      openPanel(`<h2>${song.title}</h2><p class="st-by">${song.by}. Key of ${song.key.replace('m', ' minor')}${/m/.test(song.key) ? '' : ' major'}, ${nBars} bars.</p>${note ? `<p class="st-note">${note}</p>` : `<p>${song.tip}</p>`}
        <div class="st-f"><span class="lbl">Part</span><span id="pPart"></span><p class="hint" id="pPartT"></p></div>
        <div class="st-f"><span class="lbl">How</span><span id="pMode"></span><p class="hint" id="pModeT"></p></div>
        <div class="st-f"><span class="lbl">Speed</span><span class="st-speed"><button class="btn sm" id="pS-" aria-label="Slower">−</button><b id="pS"></b><button class="btn sm" id="pS+" aria-label="Faster">+</button></span></div>
        <div class="st-f"><span class="lbl">Sound</span><span class="st-chk"><label><input type="checkbox" id="pBand"> Band</label><label><input type="checkbox" id="pGuide"> Play my part too</label><label><input type="checkbox" id="pClick"> Click</label></span></div>
        <div class="st-f"><span class="lbl">Hear me</span><span id="pMic"></span><p class="hint">${matchMedia('(pointer: coarse)').matches ? 'No guitar handy? Tap the lit dots on the neck.' : 'Headphones stop the band reaching the microphone. No guitar handy? Click the lit dots on the neck, or press Space in time.'}</p></div>
        <div class="st-row st-go"><button class="btn primary big" id="pGo">${pos > 0.02 ? 'Carry on' : 'Start'}</button><button class="btn" id="pOut">Back to songs</button></div>`);
      const q = (s) => panel.querySelector(s), texts = () => { const x = b[opt.part]; q('#pPartT').textContent = PART[opt.part] + (x ? ` Your best: ${x.pct}%.` : ''); q('#pModeT').textContent = HOW[opt.mode]; q('#pS').textContent = `${opt.speed}%, ${Math.round(bpm)} BPM`; };
      App.seg(q('#pPart'), Songs.parts(song).map(([value, label]) => ({ value, label })), opt.part, (v) => { opt.part = v; saveOpt(); fresh(); load(); texts(); draw(); q('#pGo').textContent = 'Start'; });
      App.seg(q('#pMode'), [{ value: 'play', label: 'Play along' }, { value: 'wait', label: 'Wait for me' }, { value: 'listen', label: 'Listen' }], opt.mode, (v) => { opt.mode = v; saveOpt(); texts(); });
      q('#pS-').onclick = () => { setSpeed(opt.speed - 10); texts(); }; q('#pS\\+').onclick = () => { setSpeed(opt.speed + 10); texts(); };
      [['#pBand', 'band'], ['#pGuide', 'guide'], ['#pClick', 'click']].forEach(([id, k]) => { q(id).checked = mix[k]; q(id).onchange = (e) => { mix[k] = e.target.checked; if (!Mic.on) saveOpt(); }; });
      q('#pMic').appendChild(mic); q('#pGo').onclick = () => { if (pos < 0.02) fresh(); play(pos); }; q('#pOut').onclick = close; texts(); q('#pGo').focus({ preventScroll: true });
    }
    function setSpeed(v) { v = clamp(Math.round(v / 5) * 5, 40, 130); opt.speed = v; const b = (song.bpm * v) / 100; if (playing && opt.mode !== 'wait') { const c = Audio2.ctx.currentTime, p = nowPos(); base = p; t0 = c; } bpm = b; }
    function setLoop(l) { loop = l; $('#stLoop').setAttribute('aria-pressed', !!l); $('#stLoop').textContent = l ? `Loop ${l[0] + 1}–${l[1] + 1}` : 'Loop'; prog(); draw(); }

    // ---------- controls ----------
    $('#stLeave').onclick = close; $('#stPlay').onclick = () => { if (playing) { pause(); } else { if (panel.classList.contains('on') && pos < 0.02) fresh(); play(pos); } }; $('#stRe').onclick = () => { const w = playing; if (w) pause(); fresh(); pos = loop ? loopA() : 0; if (w) play(pos); else draw(); };
    $('#stSet').onclick = () => (panel.classList.contains('on') ? closePanel() : setup());
    $('#stLoop').onclick = () => { if (loop) return setLoop(null); const b = barOf(playing ? nowPos() : pos), a = Math.floor(b / 4) * 4; setLoop([a, Math.min(nBars - 1, a + 3)]); shout('Drag across the bars below to choose what to loop'); };
    $('#stFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }; if (!el.requestFullscreen) $('#stFull').hidden = true;
    { const box = $('#stProg'); let d0 = null; const at = (e) => { const r = box.getBoundingClientRect(); return clamp(Math.floor(((e.clientX - r.left) / r.width) * nBars), 0, nBars - 1); };
      box.addEventListener('pointerdown', (e) => { e.preventDefault(); d0 = at(e); try { box.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (!loop) seek(d0 ? barT(d0) : 0); });
      box.addEventListener('pointermove', (e) => { if (d0 == null || !loop) return; const b = at(e); setLoop([Math.min(d0, b), Math.max(d0, b)]); });
      box.addEventListener('pointerup', (e) => { if (d0 == null) return; const b = at(e); if (loop) { setLoop([Math.min(d0, b), Math.max(d0, b)]); if (playing) { pause(); play(loopA()); } else { pos = loopA(); draw(); } } d0 = null; });
      box.addEventListener('keydown', (e) => { const b = barOf(playing ? nowPos() : pos); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); const n = clamp(b + (e.key === 'ArrowRight' ? 1 : -1), 0, nBars - 1); seek(n ? barT(n) : 0); } }); }
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (panel.classList.contains('on')) return; Audio2.ensure(); const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
      if (Y < L.neckY - 8) { if (playing) tapSpace(); else play(pos); return; }
      const s = clamp(5 - Math.floor((Y - L.neckY) / ((L.neckH - 22) / 6)), 0, 5); let f = 0; const m = mir(X); if (m > L.nx0 + 2) { f = 1; while (f < maxF && m > mir(nx(f))) f++; } tapNeck(s, f); if (!playing) draw();
    });
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); if (document.fullscreenElement) return; if (panel.classList.contains('on') && pos > 0.02) closePanel(); else if (playing) setup(); else close(); return; }
      const tag = document.activeElement && document.activeElement.tagName, inPanel = panel.contains(document.activeElement);
      if (e.key === 'Tab') { const f = [...el.querySelectorAll('button, input, [tabindex="0"]')].filter((x) => x.offsetParent && !x.disabled); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
      if (inPanel || e.ctrlKey || e.metaKey || e.altKey) return;
      if (playing && !e.repeat && (e.key === ' ' || /^[fj]$/i.test(e.key))) { e.preventDefault(); if (tag === 'BUTTON') document.activeElement.blur(); tapSpace(); }
      else if (/^p$/i.test(e.key)) { e.preventDefault(); $('#stPlay').click(); } else if (/^r$/i.test(e.key)) $('#stRe').click(); else if (/^l$/i.test(e.key)) $('#stLoop').click(); else if (e.key === '-' || e.key === '=' || e.key === '+') { setSpeed(opt.speed + (e.key === '-' ? -5 : 5)); shout(opt.speed + '% speed'); }
    };
    window.addEventListener('keydown', key, true);
    const onSize = () => { layout(); draw(); }; window.addEventListener('resize', onSize); const onHide = () => { if (document.hidden && playing) { pause(); setup(); } }; document.addEventListener('visibilitychange', onHide);
    function close() {
      if (dead) return; pause(); dead = true; cancelAnimationFrame(raf); mic.stop(); saveOpt(); window.removeEventListener('keydown', key, true); window.removeEventListener('resize', onSize); document.removeEventListener('visibilitychange', onHide);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); el.remove(); document.body.classList.remove('staged'); if (back && back.isConnected) back.focus({ preventScroll: true }); if (opt.onClose) opt.onClose(); Stage.live = null;
    }
    load(); setup(opt.note); raf = requestAnimationFrame(frame); draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) draw(); });
    Stage.live = { close, play, pause, seek, setLoop, setSpeed, opt, song, mix, get pos() { return playing ? nowPos() : pos; }, get playing() { return playing; }, get state() { return state; }, get ev() { return ev; }, L: () => L, draw, tapNeck, finish, heard };
    return Stage.live;
  }
  const Stage = { open, live: null };
  window.Stage = Stage;
})();
