// Synthesised engine, turbo, anti-lag pops, gravel/tarmac/skid/wind noise, impacts, co-driver voice.
export class AudioFX {
  constructor() { this.ctx = null; this.muted = false; this.voice = true; }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ctx;
    try { ctx = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.7;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    // engine
    const mk = (type, g) => { const o = ctx.createOscillator(); o.type = type; const gn = ctx.createGain(); gn.gain.value = g; o.connect(gn); o.start(); return { o, gn }; };
    this.e1 = mk('sawtooth', 0.5); this.e2 = mk('square', 0.32); this.e3 = mk('sawtooth', 0.16); this.e4 = mk('triangle', 0.4);
    const shaper = ctx.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3.2); }
    shaper.curve = curve;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 1.4;
    this.eng = ctx.createGain(); this.eng.gain.value = 0;
    for (const e of [this.e1, this.e2, this.e3, this.e4]) e.gn.connect(shaper);
    shaper.connect(this.lp); this.lp.connect(this.eng); this.eng.connect(this.master);
    // turbo whistle
    this.turbo = mk('sine', 0); this.turboG = ctx.createGain(); this.turboG.gain.value = 0; this.turbo.gn.gain.value = 1; this.turbo.gn.connect(this.turboG); this.turboG.connect(this.master);
    // noise beds
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = w * 0.6 + b0 * 3; }
    this.noise = buf;
    const bed = (type, f, q) => {
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.master); s.start(0, Math.random() * 1.5);
      return { g, fl };
    };
    this.gravel = bed('bandpass', 900, 0.6); this.road = bed('lowpass', 380, 0.7); this.skid = bed('bandpass', 2100, 3.5); this.wind = bed('lowpass', 650, 0.5);
    this.rpmSm = 900;
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05); }

  update(car, dt, active) {
    if (!this.ctx || !car) return;
    const t = this.ctx.currentTime, k = 0.04;
    const rpm = car.rpm, thr = car.thr, f = rpm / 60 * 2;
    this.e1.o.frequency.setTargetAtTime(f, t, 0.015); this.e2.o.frequency.setTargetAtTime(f * 0.5, t, 0.015);
    this.e3.o.frequency.setTargetAtTime(f * 2.01, t, 0.015); this.e4.o.frequency.setTargetAtTime(f * 0.25, t, 0.015);
    this.lp.frequency.setTargetAtTime(380 + thr * 2600 + rpm * 0.22, t, k);
    this.eng.gain.setTargetAtTime(active ? 0.13 + thr * 0.16 : 0.05, t, k);
    this.turbo.o.frequency.setTargetAtTime(1700 + rpm * 0.42, t, k);
    this.turboG.gain.setTargetAtTime(active ? thr * (rpm / 7800) ** 2 * 0.03 : 0, t, 0.08);
    const sp = Math.abs(car.speed);
    let loose = 0, tarmac = 0, slip = 0;
    for (const w of car.wheels) {
      if (!w.contact) continue;
      if (w.surf === 'tarmac') { tarmac += 0.25; slip += Math.min(1, Math.max(0, w.slip - 2.5) / 6) * 0.25; }
      else { loose += 0.25; slip += Math.min(1, w.slip / 8) * 0.12; }
    }
    this.gravel.g.gain.setTargetAtTime(active ? loose * Math.min(1, sp / 30) * 0.42 + slip * 0.25 : 0, t, k);
    this.gravel.fl.frequency.setTargetAtTime(600 + sp * 18, t, k);
    this.road.g.gain.setTargetAtTime(active ? tarmac * Math.min(1, sp / 45) * 0.22 : 0, t, k);
    this.skid.g.gain.setTargetAtTime(active ? (tarmac > 0 ? slip : 0) * 0.5 : 0, t, 0.03);
    this.wind.g.gain.setTargetAtTime(active ? Math.min(0.32, (sp / 55) ** 2 * 0.32) : 0, t, 0.1);
    if (car.liftT > 0) { car.liftT = 0; if (car.antilag) this.pops(3 + (Math.random() * 4) | 0); this.blowoff(); }
    if (car.justShifted) { car.justShifted = false; if (car.antilag) this.pops(1); }
  }

  burst(when, dur, freq, gain, type = 'lowpass') {
    const ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = this.noise;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, when); g.gain.exponentialRampToValueAtTime(0.0005, when + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(when, Math.random()); s.stop(when + dur + 0.05);
  }
  pops(n) { if (!this.ctx) return; let t = this.ctx.currentTime + 0.03; for (let i = 0; i < n; i++) { this.burst(t, 0.06, 700 + Math.random() * 500, 0.9); t += 0.05 + Math.random() * 0.12; } }
  blowoff() { if (!this.ctx) return; this.burst(this.ctx.currentTime, 0.35, 3200, 0.12, 'bandpass'); }
  impact(s) { if (!this.ctx) return; this.burst(this.ctx.currentTime, 0.4, 220, Math.min(1.4, s * 0.12)); }
  beep(freq = 880, dur = 0.18) {
    if (!this.ctx) return; const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'square'; o.frequency.value = freq; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  say(text) {
    if (!this.voice || this.muted) return;
    try {
      const ss = window.speechSynthesis; if (!ss) return;
      if (ss.pending || ss.speaking) { if (this._q > 1) ss.cancel(); }
      const u = new SpeechSynthesisUtterance(text); u.rate = 1.35; u.pitch = 0.95; u.volume = 1;
      this._q = (this._q || 0) + 1; u.onend = () => { this._q = Math.max(0, this._q - 1); };
      ss.speak(u);
    } catch (e) { /* speech not available */ }
  }
  stopVoice() { try { window.speechSynthesis?.cancel(); this._q = 0; } catch (e) {} }
}
