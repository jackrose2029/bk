/* Audio engine: five modelled guitars (plucked-string synthesis into a body, amp or cabinet), bass, keys, drums, a room, and the step transport */
(function () {
  let ctx = null, master = null, limiter = null, room = null, drumBus = null;
  let volume = 0.8, roomAmt = 0.22, voice = 'nylon';
  const cache = new Map(), chains = {};

  /* Each guitar: how the string is plucked and how it dies away, then what it sounds through.
     pick = pluck point along the string, soft = pick softness (0 hard, 1 flesh), damp = high-frequency loss, t60 = ring time in seconds at low E and high e */
  const VOICES = {
    nylon: { name: 'Nylon classical', pick: 0.24, soft: 0.72, damp: 0.5, t60: [6.5, 3.6], open: 5200, thump: 0.10, body: 0.62, gain: 1.0 },
    steel: { name: 'Steel acoustic', pick: 0.13, soft: 0.34, damp: 0.34, t60: [9, 4.6], open: 9500, thump: 0.05, body: 0.42, gain: 1.35 },
    clean: { name: 'Clean electric', pick: 0.17, soft: 0.42, damp: 0.30, t60: [8.5, 4.2], open: 6500, thump: 0.02, amp: 'clean', gain: 0.75 },
    jazz: { name: 'Jazz box', pick: 0.32, soft: 0.66, damp: 0.42, t60: [6.5, 3.2], open: 3000, thump: 0.05, amp: 'jazz', gain: 0.8 },
    crunch: { name: 'Overdrive', pick: 0.10, soft: 0.38, damp: 0.30, t60: [9, 5], open: 6000, thump: 0.0, amp: 'crunch', gain: 0.31 },
    bass: { name: 'Bass', pick: 0.20, soft: 0.70, damp: 0.5, t60: [4.5, 3], open: 1400, thump: 0.06, amp: 'bass', gain: 0.8 },
  };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      build(new AC({ latencyHint: 'interactive' }));
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {});
    return ctx;
  }
  function build(c) {
    ctx = c; cache.clear(); noiseBuf = null; Object.keys(chains).forEach((k) => delete chains[k]);
    master = ctx.createGain(); master.gain.value = volume;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 8; limiter.ratio.value = 8; limiter.attack.value = 0.003; limiter.release.value = 0.16;
    master.connect(limiter); const out = ctx.createGain(); out.gain.value = 0.84; limiter.connect(out); out.connect(ctx.destination);
    // the room: a short, warm stereo tail
    const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = roomIR(1.7);
    room = ctx.createGain(); room.gain.value = roomAmt;
    room.connect(conv); conv.connect(master);
    drumBus = ctx.createGain(); drumBus.gain.value = 1.8;
    const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -6; glue.knee.value = 6; glue.ratio.value = 2.5; glue.attack.value = 0.012; glue.release.value = 0.12;
    drumBus.connect(glue); glue.connect(master);
    const ds = ctx.createGain(); ds.gain.value = 0.22; glue.connect(ds); ds.connect(room);
  }

  // repeatable noise, so a note sounds the same each time the page is opened
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  function roomIR(sec) {
    const sr = ctx.sampleRate, n = Math.floor(sr * sec), b = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch), r = rng(91 + ch * 7); let lp = 0, e = 0;
      for (let i = Math.floor(sr * 0.011); i < n; i++) {
        const t = i / sr, k = 0.55 * Math.exp(-t * 2.6) + 0.04;      // the tail gets darker as it fades
        lp += k * ((r() * 2 - 1) - lp); d[i] = lp * Math.exp(-t * 4.3);
        e += d[i] * d[i];
      }
      [[0.013, 0.5], [0.021, 0.4], [0.034, 0.3], [0.047, 0.22]].forEach(([t, g], k) => { d[Math.floor(sr * (t + ch * 0.0017 * (k + 1)))] += g * Math.sqrt(e) * 0.5; });
      const g = 0.9 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) d[i] *= g;
    }
    return b;
  }
  // a guitar body: the air and top-plate resonances that make an acoustic sound like a box of wood
  function bodyIR(kind) {
    const sr = ctx.sampleRate, n = Math.floor(sr * 0.16), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const modes = kind === 'nylon'
      ? [[96, 1, 0.055], [186, 0.95, 0.045], [232, 0.6, 0.035], [310, 0.5, 0.03], [415, 0.42, 0.024], [560, 0.3, 0.02], [780, 0.24, 0.015], [1150, 0.16, 0.011], [1900, 0.10, 0.008]]
      : [[102, 0.9, 0.05], [198, 0.9, 0.04], [262, 0.45, 0.03], [388, 0.42, 0.024], [540, 0.34, 0.02], [830, 0.28, 0.014], [1320, 0.24, 0.011], [2300, 0.20, 0.008], [3600, 0.16, 0.005]];
    let e = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; modes.forEach(([f, a, dec], k) => { v += a * Math.sin(2 * Math.PI * f * t + k * 1.3) * Math.exp(-t / dec); }); d[i] = v * Math.min(1, i / 12); e += d[i] * d[i]; }
    const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= g;
    return b;
  }
  const filt = (type, f, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (g != null) b.gain.value = g; return b; };
  function drive(k, bias) {
    const w = ctx.createWaveShaper(), n = 2048, c = new Float32Array(n), z = Math.tanh(k * bias);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = (Math.tanh(k * (x + bias)) - z) / Math.tanh(k); }
    w.curve = c; w.oversample = '4x'; return w;
  }
  const line = (...a) => { for (let i = 0; i + 1 < a.length; i++) a[i].connect(a[i + 1]); return a[a.length - 1]; };

  function chain(id) {
    if (chains[id]) return chains[id];
    const V = VOICES[id], input = ctx.createGain(), out = ctx.createGain(); out.gain.value = V.gain;
    if (V.body) {
      const dry = ctx.createGain(), wet = ctx.createGain(), c = ctx.createConvolver(); c.normalize = false; c.buffer = bodyIR(id);
      dry.gain.value = 1 - V.body * 0.55; wet.gain.value = V.body;
      input.connect(dry); input.connect(c); c.connect(wet);
      const hp = filt('highpass', 62, 0.7), air = id === 'steel' ? filt('highshelf', 3800, null, 4) : filt('peaking', 2400, 0.8, 1.5);
      dry.connect(hp); wet.connect(hp); line(hp, air, out);
    } else if (V.amp === 'clean') line(input, filt('highpass', 85, 0.7), filt('peaking', 420, 0.7, -3), filt('peaking', 2600, 0.9, 5), drive(1.3, 0.05), filt('lowpass', 5600, 0.8), out);
    else if (V.amp === 'jazz') line(input, filt('highpass', 70, 0.7), filt('peaking', 320, 0.8, 3), filt('lowpass', 2300, 0.7), drive(1.1, 0.04), out);
    else if (V.amp === 'crunch') { const pre = ctx.createGain(); pre.gain.value = 3.4; line(input, filt('highpass', 120, 0.7), filt('peaking', 800, 0.7, 5), pre, drive(3.4, 0.12), filt('highpass', 90, 0.8), filt('peaking', 480, 1, -3), filt('peaking', 2500, 1.1, 5), filt('lowpass', 4300, 0.9), filt('lowpass', 6000, 0.6), out); }
    else line(input, filt('highpass', 32, 0.7), filt('peaking', 90, 0.9, 3), filt('peaking', 700, 0.9, 2), drive(1.5, 0.06), filt('lowpass', 2100, 0.7), out);
    out.connect(master);
    const send = ctx.createGain(); send.gain.value = id === 'bass' ? 0.12 : id === 'crunch' ? 0.6 : 1; out.connect(send); send.connect(room);
    return (chains[id] = { input });
  }

  // One plucked string at a whole-sample period; playbackRate fine-tunes the pitch.
  function buildPluck(id, midi) {
    const V = VOICES[id], sr = ctx.sampleRate, f = Theory.freq(midi), hi = Math.max(0, Math.min(1, (midi - 40) / 36)), S = V.damp * (1 - 0.62 * hi);
    const p = Math.max(2, Math.round(sr / f + S));
    const t60 = V.t60[0] + (V.t60[1] - V.t60[0]) * hi, dur = Math.min(5.5, t60 * 0.8), N = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, N, sr), d = buf.getChannelData(0), r = rng(midi * 131 + id.length * 977 + id.charCodeAt(0));
    // the pluck: noise shaped by the softness of the pick, notched by where along the string it lands
    const raw = new Float32Array(p), ring = new Float32Array(p); let a = 0, b = 0; const k = 1 - V.soft * 0.86;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < p; i++) { if (!pass) raw[i] = r() * 2 - 1; a += k * (raw[i] - a); b += Math.min(1, k * 1.6) * (a - b); ring[i] = b; }
    const off = Math.max(1, Math.round(p * V.pick)), sh = Float32Array.from(ring); let mean = 0;
    for (let i = 0; i < p; i++) { ring[i] = sh[i] - 0.92 * sh[(i - off + p) % p]; mean += ring[i]; }
    mean /= p; for (let i = 0; i < p; i++) ring[i] -= mean;
    const g = Math.pow(10, (-3 * (p - S)) / sr / t60); let ix = 0, peak = 0;
    for (let n = 0; n < N; n++) {
      const c = ring[ix], nx = ix + 1 === p ? 0 : ix + 1; ring[ix] = g * ((1 - S) * c + S * ring[nx]);
      d[n] = c; ix = nx;
    }
    // fingertip or pick touching the string
    if (V.thump) { let lp = 0; const n = Math.floor(sr * 0.03); let mx = 0; for (let i = 0; i < p * 2 && i < N; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < n; i++) { lp += 0.22 * ((r() * 2 - 1) - lp); d[i] += lp * mx * V.thump * 6 * Math.exp((-i / sr) * 170); } }
    for (let i = 0; i < 24; i++) d[i] *= i / 24;
    let e = 0; const w = Math.floor(sr * 0.12); for (let n = 0; n < w; n++) { peak = Math.max(peak, Math.abs(d[n])); e += d[n] * d[n]; }
    const q = Math.min((0.27 * (1 + 0.75 * hi)) / Math.sqrt(e / w || 1), 1.5 / (peak || 1)); for (let n = 0; n < N; n++) d[n] *= q;
    const tail = Math.floor(sr * 0.25); for (let i = 0; i < tail; i++) d[N - 1 - i] *= i / tail;
    return { buf, rate: (f * (p - S)) / sr };
  }
  function getPluck(id, midi) { const key = id + midi; let s = cache.get(key); if (!s) { s = buildPluck(id, midi); cache.set(key, s); } return s; }

  const Audio = {
    ensure, VOICES,
    get ctx() { return ctx; },
    /** render into another context (tests, offline rendering) */
    use(c) { build(c); return c; },
    setVolume(v) { volume = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); },
    get volume() { return volume; },
    setRoom(v) { roomAmt = v; if (room) room.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
    get room() { return roomAmt; },
    setVoice(id) { if (VOICES[id] && id !== 'bass') { voice = id; warm(); } },
    get voice() { return voice; },
    guitars: ['nylon', 'steel', 'clean', 'jazz', 'crunch'],

    /** Pluck one note. `when` is an AudioContext time (default now). fx: { from, to, glide, lp, voice, len }. Returns a function that damps the note. */
    pluck(midi, when, vel, fx) {
      const c = ensure();
      if (!c) return () => {};
      const t = Math.max(when == null ? c.currentTime : when, c.currentTime);
      const id = (fx && fx.voice) || voice, V = VOICES[id];
      const { buf, rate } = getPluck(id, midi);
      const src = c.createBufferSource(); src.buffer = buf;
      const rt = rate * (1 + (Math.random() - 0.5) * 0.0007);
      src.playbackRate.setValueAtTime(rt, t);
      if (fx && (fx.from || fx.to)) { // pitch glide: slides and bends
        src.playbackRate.setValueAtTime(rt * Math.pow(2, (fx.from || 0) / 12), t);
        src.playbackRate.linearRampToValueAtTime(rt * Math.pow(2, (fx.to || 0) / 12), t + (fx.glide || 0.12));
      }
      const v = vel == null ? 0.85 : vel, g = c.createGain();
      g.gain.setValueAtTime(v * 0.6, t);
      // a harder pluck is brighter, not just louder
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
      lp.frequency.value = Math.min(c.sampleRate * 0.45, (fx && fx.lp) || 500 + Theory.freq(midi) * 1.5 + V.open * Math.pow(Math.min(1.1, v), 1.35));
      const end = buf.duration / rt;
      src.connect(lp); lp.connect(g);
      if (c.createStereoPanner && id !== 'bass') { const pan = c.createStereoPanner(); pan.pan.value = Math.max(-0.35, Math.min(0.35, (midi - 56) / 55)); g.connect(pan); pan.connect(chain(id).input); } else g.connect(chain(id).input);
      src.start(t); src.stop(t + end);
      return function cut(at) {
        const a = Math.max(at == null ? c.currentTime : at, t);
        try { g.gain.cancelScheduledValues(a); g.gain.setTargetAtTime(0, a, 0.022); src.stop(a + 0.25); } catch (e) { /* already over */ }
      };
    },

    /** Pluck a fretted position on a string index (0 = low E). */
    pluckString(stringIdx, fret, when, vel) { return Audio.pluck(Theory.midiAt(stringIdx, fret), when, vel); },

    /** Play a list of midi notes as a strum. dir: 'down' | 'up' */
    strum(midis, opts) {
      const c = ensure();
      if (!c) return [];
      opts = opts || {};
      const spread = opts.spread == null ? 0.024 : opts.spread, start = opts.when == null ? c.currentTime + 0.01 : opts.when;
      const list = (opts.dir || 'down') === 'down' ? midis : midis.slice().reverse();
      return list.map((m, i) => Audio.pluck(m, start + i * spread * (1 - i * 0.04), (opts.vel || 0.8) * (0.86 + Math.random() * 0.18), opts.voice ? { voice: opts.voice } : null));
    },

    /** Play notes one after another (arpeggio / scale run). Returns total duration in s. */
    sequence(midis, step, onNote) {
      const c = ensure();
      if (!c) return 0;
      const base = c.currentTime + 0.03;
      midis.forEach((m, i) => {
        Audio.pluck(m, base + i * step, 0.85);
        if (onNote) setTimeout(() => onNote(i, m), (0.03 + i * step) * 1000);
      });
      return midis.length * step;
    },

    bass(midi, when, vel) { return Audio.pluck(midi, when, vel == null ? 0.9 : vel, { voice: 'bass' }); },

    /** Electric piano or organ chord under the band. */
    keys(midis, when, dur, vel, kind) {
      const c = ensure(); if (!c) return;
      const t = when == null ? c.currentTime : when, v = (vel == null ? 0.5 : vel) * 0.16;
      const bus = c.createGain(); bus.connect(master); const snd = c.createGain(); snd.gain.value = 0.8; bus.connect(snd); snd.connect(room);
      const trem = c.createOscillator(), td = c.createGain(); trem.frequency.value = kind === 'organ' ? 6.1 : 4.6; td.gain.value = 0.12; bus.gain.value = 1; trem.connect(td); td.connect(bus.gain); trem.start(t); trem.stop(t + dur + 0.8);
      midis.forEach((m) => {
        const f = Theory.freq(m), g = c.createGain();
        if (kind === 'organ') {
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.55, t + 0.02); g.gain.setValueAtTime(v * 0.55, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.08);
          [[1, 1], [2, 0.6], [3, 0.35], [4, 0.2]].forEach(([k, a]) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * k; og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.1); });
        } else {
          const o = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(); o.frequency.value = f; mod.frequency.value = f * 14.02; // tine
          mg.gain.setValueAtTime(f * 0.9 * (vel || 0.5), t); mg.gain.exponentialRampToValueAtTime(f * 0.01, t + 0.35); mod.connect(mg); mg.connect(o.frequency);
          const o2 = c.createOscillator(), g2 = c.createGain(); o2.frequency.value = f * 2; g2.gain.value = 0.16; o2.connect(g2); g2.connect(g);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(v * 0.35, t + Math.max(0.2, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
          o.connect(g); [o, mod, o2].forEach((x) => { x.start(t); x.stop(t + dur + 0.7); });
        }
        g.connect(bus);
      });
    },

    /** Short percussive click (metronome). */
    click(when, accent, soft) {
      const c = ensure();
      if (!c) return;
      const t = when == null ? c.currentTime : when;
      const o = c.createOscillator(), g = c.createGain(), bp = filt('bandpass', accent ? 2400 : 1700, 2.2);
      o.type = 'square'; o.frequency.setValueAtTime(accent ? 2100 : soft ? 1100 : 1450, t); o.frequency.exponentialRampToValueAtTime(accent ? 1500 : 950, t + 0.02);
      const pk = accent ? 0.75 : soft ? 0.2 : 0.48;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      line(o, bp, g, master);
      o.start(t); o.stop(t + 0.07);
    },

    /** Sustained reference tone (tuner). Returns a stop() function. */
    tone(freq) {
      const c = ensure();
      if (!c) return () => {};
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
      o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq * 2; g2.gain.value = 0.15;
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.35, c.currentTime + 0.05);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
      o.start(); o2.start();
      return function stop() {
        const t = c.currentTime;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        o.stop(t + 0.1); o2.stop(t + 0.1);
      };
    },
  };

  // build the open-position notes of the chosen guitar in idle time, so the first strum doesn't stutter
  let warming = 0;
  function warm() {
    if (!ctx || ctx.state === 'closed') return;
    const job = ++warming, id = voice; let m = 40;
    const step = () => { if (job !== warming || !ctx) return; const t0 = performance.now(); while (m <= 67 && performance.now() - t0 < 6) getPluck(id, m++); if (m <= 67) setTimeout(step, 24); };
    setTimeout(step, 60);
  }

  // ---- drum kit (synthesized) ----
  let noiseBuf = null;
  function noise() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0), r = rng(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s;
  }
  function env(t, peak, dur, pan) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.0018); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(drumBus); } else g.connect(drumBus);
    return g;
  }
  function hit(t, f0, f1, sweep, peak, dur, type, pan) { const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sweep); o.connect(env(t, peak, dur, pan)); o.start(t); o.stop(t + dur + 0.03); }
  function hiss(t, type, f, q, peak, dur, pan) { const n = noise(), b = filt(type, f, q); n.connect(b); b.connect(env(t, peak, dur, pan)); n.start(t, Math.random()); n.stop(t + dur + 0.03); }
  function metal(t, base, hp, peak, dur, pan) { const b = filt('highpass', hp, 0.8), e = env(t, peak, dur, pan); b.connect(e); [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((k) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = base * k; o.connect(b); o.start(t); o.stop(t + dur + 0.03); }); }
  /** type: kick | snare | hat | ohat | rim | ride | crash | tomh | tomm | toml | shaker | brush ; vel 0..1 */
  Audio.drum = function (type, when, vel) {
    const c = ensure(); if (!c) return;
    const t = when == null ? c.currentTime : when, v = (vel == null ? 1 : vel) * (0.94 + Math.random() * 0.1);
    if (type === 'kick') { hit(t, 165, 46, 0.075, 1.0 * v, 0.34); hiss(t, 'lowpass', 3200, 0.7, 0.22 * v, 0.014); }
    else if (type === 'snare') { hit(t, 245, 178, 0.05, 0.42 * v, 0.12, 'triangle', 0.06); hiss(t, 'bandpass', 2300, 0.5, 1.1 * v, 0.2, 0.06); hiss(t, 'highpass', 5200, 0.7, 0.28 * v, 0.11, 0.06); }
    else if (type === 'brush') hiss(t, 'bandpass', 3400, 0.6, 0.6 * v, 0.18, 0.08);
    else if (type === 'hat') { metal(t, 220, 7800, 0.12 * v, 0.06, 0.24); hiss(t, 'highpass', 7400, 0.7, 0.34 * v, 0.06, 0.24); }
    else if (type === 'ohat') { metal(t, 220, 7200, 0.09 * v, 0.3, 0.24); hiss(t, 'highpass', 7000, 0.7, 0.22 * v, 0.28, 0.24); }
    else if (type === 'ride') { metal(t, 290, 6200, 0.05 * v, 0.55, -0.26); hit(t, 5200, 5100, 0.02, 0.03 * v, 0.2, 'sine', -0.26); }
    else if (type === 'crash') { metal(t, 185, 4600, 0.05 * v, 1.2, -0.2); hiss(t, 'highpass', 5200, 0.6, 0.17 * v, 1.3, -0.2); }
    else if (type === 'shaker') hiss(t, 'bandpass', 6800, 0.9, 0.5 * v, 0.07, -0.22);
    else if (type === 'tomh') hit(t, 235, 165, 0.09, 0.6 * v, 0.26, 'sine', 0.18);
    else if (type === 'tomm') hit(t, 175, 120, 0.1, 0.65 * v, 0.3, 'sine', 0);
    else if (type === 'toml') hit(t, 128, 84, 0.12, 0.75 * v, 0.38, 'sine', -0.2);
    else if (type === 'rim') { hit(t, 1750, 1650, 0.01, 0.34 * v, 0.03, 'triangle', -0.05); hiss(t, 'bandpass', 2600, 2, 0.4 * v, 0.022, -0.05); }
  };

  /**
   * Transport: lookahead step scheduler shared by chord progressions and the metronome.
   * start({bpm, sub, onStep(stepIndex, audioTime)}) ; sub = steps per beat.
   */
  const T = { timer: null, playing: false, bpm: 90, sub: 2, step: 0, next: 0, cb: null };
  Audio.transport = {
    get playing() { return T.playing; },
    start(o) {
      const c = ensure();
      if (!c) return;
      Audio.transport.stop();
      T.bpm = o.bpm || 90; T.sub = o.sub || 2; T.cb = o.onStep; T.step = 0;
      T.next = c.currentTime + 0.08; T.playing = true;
      T.timer = setInterval(() => {
        while (T.next < c.currentTime + 0.12) {
          T.cb(T.step, T.next);
          T.next += 60 / T.bpm / T.sub;
          T.step++;
        }
      }, 25);
    },
    setBpm(b) { T.bpm = b; },
    stop() {
      if (T.timer) clearInterval(T.timer);
      T.timer = null; T.playing = false;
    },
    /** milliseconds from now until an audio-clock time, for syncing visuals */
    delayFor(t) { return Math.max(0, (t - ctx.currentTime) * 1000); },
  };

  // Unlock audio on first gesture (browsers require it)
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
    window.addEventListener(ev, () => { ensure(); warm(); }, { once: true, passive: true })
  );

  window.Audio2 = Audio; // avoid clobbering the built-in Audio constructor
})();
