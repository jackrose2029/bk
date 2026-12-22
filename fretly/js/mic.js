/* Listening through the microphone: pitch (YIN), chord notes (Goertzel chroma) and note onsets.
 * Nothing is recorded or sent anywhere: the sound is measured in this page and thrown away. */
(function () {
  let stream = null, src = null, an = null, timer = null, users = new Set(), buf = null, noiseFloor = 0.004, last = { rms: 0, slow: 0 };
  const N = 8192, HALF = 4096, subs = new Set();

  /** YIN pitch detection. Returns { freq, clarity } or null. */
  function yin(x, sr, fMin, fMax) {
    const W = Math.min(2048, x.length >> 1), tMax = Math.min(W - 2, Math.floor(sr / (fMin || 62))), tMin = Math.max(2, Math.floor(sr / (fMax || 1400)));
    const d = yin.d && yin.d.length >= tMax + 2 ? yin.d : (yin.d = new Float32Array(tMax + 2)); let run = 0, tau = -1; d[0] = 1;
    for (let t = 1; t <= tMax + 1; t++) {
      let s = 0; for (let i = 0; i < W; i++) { const v = x[i] - x[i + t]; s += v * v; }
      run += s; d[t] = run ? (s * t) / run : 1;
    }
    for (let t = tMin; t <= tMax; t++) if (d[t] < 0.14) { while (t + 1 <= tMax && d[t + 1] < d[t]) t++; tau = t; break; }
    if (tau < 0) { let m = 1; for (let t = tMin; t <= tMax; t++) if (d[t] < m) { m = d[t]; tau = t; } if (m > 0.3) return null; }
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], sh = a + c - 2 * b ? (a - c) / (2 * (a + c - 2 * b)) : 0;
    return { freq: sr / (tau + Math.max(-1, Math.min(1, sh))), clarity: 1 - b };
  }

  /** Twelve pitch-class strengths (C..B), with overtones of lower notes taken out. Biggest = 1. */
  const LO = 40, HI = 79;
  function chroma(x, sr) {
    const n = x.length, mag = new Float32Array(HI + 1);
    for (let m = LO; m <= HI; m++) {
      const w = (2 * Math.PI * 440 * Math.pow(2, (m - 69) / 12)) / sr, k = 2 * Math.cos(w); let a = 0, b = 0;
      for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), s = x[i] * h + k * a - b; b = a; a = s; }
      mag[m] = Math.sqrt(Math.max(0, a * a + b * b - k * a * b));
    }
    // only true peaks count: a strong note spills into the semitones beside it
    const raw = Float32Array.from(mag); for (let m = LO; m <= HI; m++) if ((m > LO && raw[m] < raw[m - 1]) || (m < HI && raw[m] < raw[m + 1])) mag[m] = 0;
    for (let m = LO; m <= HI; m++) [[12, 0.45], [19, 0.5], [24, 0.3], [28, 0.35], [31, 0.25], [36, 0.2]].forEach(([o, g]) => { if (m + o <= HI) mag[m + o] = Math.max(0, mag[m + o] - g * mag[m]); });
    const c = new Float32Array(12); let mx = 1e-9;
    for (let m = LO; m <= HI; m++) c[m % 12] += mag[m] * (m < 72 ? 1 : 0.5);
    for (let i = 0; i < 12; i++) mx = Math.max(mx, c[i]);
    for (let i = 0; i < 12; i++) c[i] /= mx;
    return c;
  }
  /** 0..1: how well a chroma fits a set of pitch classes */
  function fit(c, pcs) {
    let inn = 0, all = 0, na = 0; const S = new Set(pcs);
    for (let i = 0; i < 12; i++) { all += c[i] * c[i]; if (S.has(i)) { inn += c[i]; na++; } }
    return all && na ? inn / Math.sqrt(all * na) : 0;
  }

  function tick() {
    if (!an) return;
    an.getFloatTimeDomainData(buf);
    // loudness, and brightness (the click of a pluck is bright even when other strings are still ringing)
    let e = 0, h = 0; for (let i = N - 1024; i < N; i++) { e += buf[i] * buf[i]; const d = buf[i] - 2 * buf[i - 1] + buf[i - 2]; h += d * d; }
    const rms = Math.sqrt(e / 1024), hf = Math.sqrt(h / 1024), prev = last.slow, ph = last.hf || 0;
    noiseFloor = rms < noiseFloor ? noiseFloor * 0.9 + rms * 0.1 : Math.min(0.02, noiseFloor * 1.0015);
    const loud = rms > Math.max(0.004, noiseFloor * 2.6);
    const onset = loud && (rms > prev * 1.45 || (hf > ph * 1.7 && hf > rms * 0.004)) && performance.now() - (last.on || 0) > 110;
    if (onset) last.on = performance.now();
    last.hf = hf > ph ? hf : ph * 0.8 + hf * 0.2; last.slow = rms > prev ? rms : prev * 0.86 + rms * 0.14; last.rms = rms;
    let p = null;
    if (loud) { const y = yin(buf.subarray(N - HALF), Audio2.ctx.sampleRate); if (y) { const m = 69 + 12 * Math.log2(y.freq / 440); p = { freq: y.freq, midi: Math.round(m), exact: m, cents: (m - Math.round(m)) * 100, clarity: y.clarity }; } }
    const ev = { rms, loud, onset, since: performance.now() - (last.on || 0), pitch: p, chroma: () => chroma(buf, Audio2.ctx.sampleRate) };
    subs.forEach((f) => { try { f(ev); } catch (err) { console.error(err); } });
  }

  const Mic = {
    yin, chroma, fit,
    get on() { return !!stream; },
    /** Start listening. who = a name, so one screen closing doesn't cut off another. Throws an Error with a message people can act on. */
    async start(who) {
      users.add(who);
      if (stream) return;
      const c = Audio2.ensure();
      if (!c || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { users.delete(who); throw new Error('This browser can’t listen here. Open Fretly in its own tab, over https.'); }
      let s;
      try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
      catch (e) {
        users.delete(who);
        throw new Error(e && e.name === 'NotFoundError' ? 'No microphone was found. Plug one in, then try again.' : e && e.name === 'NotReadableError' ? 'Another app is using the microphone. Close it, then try again.' : 'The microphone is blocked. Allow it for this site in your browser’s address bar, then try again.');
      }
      if (!users.has(who) && !users.size) { s.getTracks().forEach((t) => t.stop()); return; } // the screen was closed while the browser was asking
      if (stream) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s; src = c.createMediaStreamSource(stream); an = c.createAnalyser(); an.fftSize = N; an.smoothingTimeConstant = 0; buf = new Float32Array(N);
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 55; src.connect(hp); hp.connect(an); src._hp = hp;
      last = { rms: 0, slow: 0 }; noiseFloor = 0.004;
      stream.getAudioTracks()[0].addEventListener('ended', () => Mic.stopAll());
      timer = setInterval(tick, 24);
      document.body.classList.add('mic-on');
    },
    stop(who) { users.delete(who); if (!users.size) Mic.stopAll(); },
    stopAll() {
      clearInterval(timer); timer = null; users.clear();
      if (src) { src.disconnect(); src._hp.disconnect(); } if (stream) stream.getTracks().forEach((t) => t.stop());
      stream = src = an = null; document.body.classList.remove('mic-on');
    },
    listen(f) { subs.add(f); return () => subs.delete(f); },
    /** A ready-made switch: "Listen to my guitar". onEvent gets every measurement while it is on. */
    toggle(who, label, onEvent, onState) {
      const el = App.h(`<div class="mic"><button class="btn mic-btn" aria-pressed="false"><span class="mic-dot" aria-hidden="true"></span><span class="mic-t">${label}</span></button><span class="mic-meter" aria-hidden="true"><i></i></span><span class="mic-msg hint" role="status"></span></div>`);
      const b = el.querySelector('button'), msg = el.querySelector('.mic-msg'), bar = el.querySelector('.mic-meter i'); let off = null;
      const set = (on) => { b.setAttribute('aria-pressed', on); el.classList.toggle('on', on); el.querySelector('.mic-t').textContent = on ? 'Listening' : label; if (!on) bar.style.width = '0'; if (onState) onState(on); };
      const stop = () => { if (off) { off(); off = null; Mic.stop(who); set(false); } };
      b.addEventListener('click', async () => {
        if (off) return stop();
        msg.textContent = 'Your browser may ask to use the microphone.';
        try { await Mic.start(who); if (!Mic.on) return; if (!el.isConnected) { Mic.stop(who); return; } msg.textContent = ''; off = Mic.listen((ev) => { bar.style.width = Math.min(100, Math.sqrt(ev.rms) * 260) + '%'; onEvent(ev); }); set(true); }
        catch (e) { msg.textContent = e.message; }
      });
      el.stop = stop; el.press = () => b.click();
      return el;
    },
  };
  window.Mic = Mic;
})();
