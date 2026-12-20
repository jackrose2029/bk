// Apex Rally sound, rebuilt from scratch for realism.
// Engine: an AudioWorklet fires every cylinder in its real firing order as a smooth exhaust pressure pulse (no noise
// bed), lets each pulse ring through the exhaust pipe's own resonances, then through a muffler that opens with the
// throttle. Inline 3/4/5/6, flat-4, V6, cross-plane V8, V10, diesels and electric motors each have their own timing,
// pipe and muffler. On and off the throttle sound different, the way real engines do: load hardens the note, overrun
// softens it.
// Road: dark, low tyre roar on tarmac; gravel built from individual stones, each a small damped knock; soft snow
// compression; grass swish; tyre squeal only in a real slide; wind that grows with speed. Everything is low-passed:
// nothing hisses. Thuds, gear changes and impacts are short pitched knocks, not bursts of noise.
// Six channels (engine, road and tyres, wind, effects, beeps, co-driver) each with its own level, set in Settings > Sound.
// Produced by Jack Orville Rose Jr

const WORKLET = `
const SR = sampleRate;
let seed = 22222;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// a two-pole filter, set per block (bandpass, lowpass)
class Biquad {
  constructor() { this.b0 = 1; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0; }
  bp(f, q) { const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w), n = 1 + a; this.b0 = a / n; this.b1 = 0; this.b2 = -a / n; this.a1 = -2 * c / n; this.a2 = (1 - a) / n; return this; }
  lp(f, q = 0.707) { const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w), n = 1 + a; this.b0 = (1 - c) / 2 / n; this.b1 = (1 - c) / n; this.b2 = (1 - c) / 2 / n; this.a1 = -2 * c / n; this.a2 = (1 - a) / n; return this; }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
const onePole = (f) => 1 - Math.exp(-2 * Math.PI * f / SR);

class EngineProc extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'rpm', defaultValue: 900, minValue: 0, maxValue: 20000, automationRate: 'k-rate' },
      { name: 'thr', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'load', defaultValue: 0, minValue: -1, maxValue: 1, automationRate: 'k-rate' },
      { name: 'inside', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'gain', defaultValue: 0, minValue: 0, maxValue: 4, automationRate: 'k-rate' }];
  }
  constructor(o) {
    super(); this.set(o.processorOptions);
    this.port.onmessage = (e) => this.set(e.data);
    this.ph = 0; this.dc = 0; this.lpY = 0; this.lp2 = 0; this.ev = 0;
    this.res = [new Biquad(), new Biquad(), new Biquad()]; this.intake = new Biquad(); this.cab = new Biquad(); this.rasp = new Biquad(); this.hp = 0;
  }
  set(c) {
    this.c = c; const n = (c.fire || []).length;
    // each cylinder a little different, and each firing a little different from the last: the engine's character
    this.cyl = Array.from({ length: n }, (_, i) => 1 + Math.sin(i * 2.3 + 0.7) * (c.spread || 0.06));
    this.amp = new Float32Array(n).fill(1); this.prevD = new Float32Array(n).fill(1);
  }
  process(_, outputs, P) {
    const out = outputs[0][0], c = this.c, g = P.gain[0];
    if (g < 1e-4) { out.fill(0); return true; }
    const rpm = Math.max(300, P.rpm[0]), thr = P.thr[0], load = P.load[0], inside = P.inside[0];
    if (c.ev) { // electric: the motor's electrical frequency and the reduction gear, soft and smooth
      const fe = rpm / 60 * (c.poles || 8) / 2, fg = rpm / 60 * 11.3;
      for (let i = 0; i < out.length; i++) {
        this.ph += fe / SR; this.ev += fg / SR; if (this.ph > 1) this.ph -= 1; if (this.ev > 1) this.ev -= 1;
        const a = Math.PI * 2 * this.ph, b = Math.PI * 2 * this.ev;
        out[i] = g * (0.05 * Math.sin(a) + 0.025 * Math.sin(2 * a) + 0.012 * Math.sin(3 * a) * (0.3 + thr) + 0.02 * Math.sin(b) * (0.2 + thr * 0.8));
      }
      return true;
    }
    const fire = c.fire, n = fire.length, w = c.width || 0.07, red = c.red || 7500;
    const cyc = rpm / 120 / SR; // engine cycles (two revolutions) per sample
    const rf = Math.min(1, Math.max(0, (rpm - 800) / (red - 800)));
    // load hardens the pulses; overrun leaves soft, uneven ones
    const hard = load < 0 ? 0.28 : 0.42 + 0.58 * thr, hollow = load < 0 ? 0.35 : 0;
    const p0 = c.pipe || 110; this.res[0].bp(p0, 3.5); this.res[1].bp(p0 * 2.1, 4.5); this.res[2].bp(p0 * 3.3, 5);
    this.intake.bp(380 + rpm * 0.06, 1.8); this.rasp.bp(1700 + rf * 1800, 0.8);
    const muff = (c.muff || 700) * 1.4 + thr * (c.open || 2500) * 1.5 * (0.35 + 0.65 * rf) + rf * 900, k1 = onePole(muff * 1.3), k2 = onePole(muff * 3);
    this.cab.lp(inside ? 900 + thr * 700 : 9000, 0.6);
    const dck = onePole(22);
    for (let i = 0; i < out.length; i++) {
      this.ph += cyc; if (this.ph >= 1) this.ph -= 1;
      let x = 0, env = 0;
      for (let j = 0; j < n; j++) {
        let d = this.ph - fire[j]; if (d < 0) d += 1;
        if (d < this.prevD[j]) this.amp[j] = this.cyl[j] * (1 + (rnd() - 0.5) * (c.rough || 0.08) * (1 + hollow * 3)); // a new firing
        this.prevD[j] = d;
        // exhaust blowdown: the valve snaps open (a fast rise), then the pressure dies away
        if (d < w * 3) { const a = w * (c.diesel ? 0.06 : 0.12), e = d < a ? Math.sin(Math.PI / 2 * d / a) : Math.exp(-(d - a) / (w * 0.45)); x += e * this.amp[j]; env += e; }
      }
      x *= hard;
      this.dc += (x - this.dc) * dck; x -= this.dc; // pulses only push: take away the average
      // the exhaust pipe rings at its own notes; the muffler smooths the top
      const r = this.res[0].run(x) * 1.0 + this.res[1].run(x) * 0.55 + this.res[2].run(x) * 0.3;
      let y = x * (c.dry || 0.5) * 1.9 + r * (c.ring || 1.4) * 0.55;
      this.lpY += (y - this.lpY) * k1; this.lp2 += (this.lpY - this.lp2) * k2; y = this.lp2;
      y += this.intake.run(x) * thr * (c.intake || 0.25) * (load < 0 ? 0 : 1); // induction roar under load
      // rasp: the turbulent edge of each pulse, only while a cylinder is blowing down, so it never becomes a steady hiss
      y += this.rasp.run(rnd() * 2 - 1) * Math.min(1, env) * (c.rasp || 0.3) * 2.2 * (0.25 + thr * 0.75) * (0.4 + rf);
      y = Math.tanh(y * (c.drive || 1.2) * (0.8 + 0.4 * thr));
      out[i] = this.cab.run(y) * g;
    }
    return true;
  }
}
registerProcessor('apex-engine', EngineProc);

class RoadProc extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return ['speed', 'loose', 'tarmac', 'snow', 'grass', 'slipT', 'slipL', 'lock', 'wind', 'gain', 'wgain'].map((name) => ({ name, defaultValue: 0, minValue: 0, maxValue: 400, automationRate: 'k-rate' }));
  }
  constructor() {
    super();
    this.br = 0; this.br2 = 0; this.tl = 0; this.wl = 0; this.wl2 = 0; this.gl = 0;
    this.grains = []; // little damped knocks: stones and snow
    this.sq = 0; this.sqF = 0; this.sqB = new Biquad(); this.scrub = 0; this.outLP = 0; this.hp = 0;
  }
  process(_, outputs, P) {
    const o = outputs[0], L = o[0], R = o[1] || o[0], g = P.gain[0], wg = P.wgain[0];
    const sp = P.speed[0], loose = P.loose[0], tar = P.tarmac[0], snow = P.snow[0], grass = P.grass[0], sT = P.slipT[0], sL = P.slipL[0], lk = P.lock[0];
    // tyre roar: brown noise, kept low and dark
    const kT = onePole(90 + Math.min(sp, 60) * 4), kW = onePole(160 + Math.min(sp, 70) * 6), kG = onePole(500);
    const roar = tar * Math.min(1, sp / 25) * (0.55 + Math.min(sp, 60) / 120), wind = Math.min(1, (sp / 60) ** 2) * 0.9;
    // stones per second: more with speed and wheelspin
    const stones = loose * (sp * 5 + sL * 260) + grass * sp * 0.6, flakes = snow * (sp * 2.5 + sL * 120);
    if (sT > 0.35) this.sqB.bp(760 + (sT - 0.35) * 260 + Math.sin(currentTime * 7) * 30, 9);
    for (let i = 0; i < L.length; i++) {
      const wn = rnd() * 2 - 1;
      this.br = this.br * 0.985 + wn * 0.12; // brown noise
      this.tl += (this.br - this.tl) * kT;
      this.wl += (this.br - this.wl) * kW; this.wl2 += (this.wl - this.wl2) * kW;
      this.gl += (this.br - this.gl) * kG;
      let road = this.tl * roar * 1.6 + this.gl * grass * Math.min(1, sp / 20) * 0.5;
      // spawn stones and snow
      if (rnd() < stones / SR && this.grains.length < 48) { const f = 240 + rnd() * 900, d = 0.004 + rnd() * 0.01; this.grains.push({ a: (0.25 + rnd() * 0.75) * 0.5, r: Math.exp(-1 / (d * SR)), c: 2 * Math.cos(2 * Math.PI * f / SR), y1: 0, y2: 0, kick: 1 }); }
      if (rnd() < flakes / SR && this.grains.length < 48) { const f = 140 + rnd() * 320, d = 0.012 + rnd() * 0.02; this.grains.push({ a: (0.2 + rnd() * 0.5) * 0.35, r: Math.exp(-1 / (d * SR)), c: 2 * Math.cos(2 * Math.PI * f / SR), y1: 0, y2: 0, kick: 1 }); }
      let gs = 0;
      for (let k = this.grains.length - 1; k >= 0; k--) {
        const q = this.grains[k], x = q.kick ? q.a : 0; q.kick = 0;
        const y = x + q.r * q.c * q.y1 - q.r * q.r * q.y2; q.y2 = q.y1; q.y1 = y; gs += y * 0.08;
        if (Math.abs(y) < 1e-4 && Math.abs(q.y2) < 1e-4) this.grains.splice(k, 1);
      }
      road += gs + this.gl * (loose * 0.6 + snow * 0.4) * Math.min(1, sp / 25) * 0.7; // and the bed of it, low down
      // a real tyre squeal: a narrow band of tyre noise, only when the tyres let go on tarmac
      if (sT > 0.35) road += this.sqB.run(wn) * (sT - 0.35) * tar * 0.9;
      // locked wheels scrubbing
      this.scrub += (this.br - this.scrub) * 0.08; road += this.scrub * lk * (tar + loose) * 0.25;
      this.outLP += (road - this.outLP) * 0.55; // one more gentle top cut: no fizz
      this.hp += (this.outLP - this.hp) * 0.006; const rd = this.outLP - this.hp; // and no rumble below hearing
      this.whp = (this.whp || 0) + (this.wl2 - (this.whp || 0)) * 0.006; const wv = (this.wl2 - this.whp) * wind * 1.4;
      L[i] = rd * g + wv * wg; if (R !== L) R[i] = rd * g + wv * wg * 0.92;
    }
    return true;
  }
}
registerProcessor('apex-road', RoadProc);
`;

// every engine: firing points (fraction of the two-revolution cycle), pulse width, exhaust pipe note (Hz), muffler,
// how much the pipe rings, intake roar, roughness, and the rev limit
const ENGINES = {
  i3: { fire: [0, 1 / 3, 2 / 3], width: 0.1, pipe: 95, muff: 520, open: 2200, ring: 1.6, dry: 0.5, intake: 0.22, rough: 0.1, red: 6800, drive: 1.3 },
  i4: { fire: [0, 0.25, 0.5, 0.75], width: 0.08, pipe: 120, muff: 650, open: 2900, ring: 1.4, dry: 0.5, intake: 0.25, rough: 0.07, red: 7800, drive: 1.2 },
  i4t: { fire: [0, 0.25, 0.5, 0.75], width: 0.085, pipe: 105, muff: 520, open: 2400, ring: 1.5, dry: 0.45, intake: 0.18, rough: 0.07, red: 7500, drive: 1.25 },
  i5t: { fire: [0, 0.2, 0.4, 0.6, 0.8], width: 0.075, pipe: 100, muff: 560, open: 2600, ring: 1.6, dry: 0.45, intake: 0.22, rough: 0.08, red: 7600, drive: 1.3 },
  // boxer with unequal-length headers: the firing gaps are uneven, so it burbles
  f4: { fire: [0, 0.21, 0.5, 0.71], width: 0.085, pipe: 92, muff: 500, open: 2300, ring: 1.7, dry: 0.45, intake: 0.2, rough: 0.1, red: 7500, drive: 1.35 },
  v6t: { fire: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], width: 0.065, pipe: 110, muff: 600, open: 2800, ring: 1.4, dry: 0.5, intake: 0.2, rough: 0.06, red: 7400, drive: 1.2 },
  // cross-plane V8: two banks firing unevenly, the classic burble
  v8: { fire: [0, 0.118, 0.25, 0.382, 0.5, 0.618, 0.75, 0.882], width: 0.055, pipe: 85, muff: 420, open: 2100, ring: 1.8, dry: 0.5, intake: 0.25, rough: 0.09, red: 7000, drive: 1.4 },
  v10: { fire: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], width: 0.05, pipe: 130, muff: 800, open: 3600, ring: 1.3, dry: 0.55, intake: 0.3, rough: 0.05, red: 8800, drive: 1.15 },
  i6d: { fire: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], width: 0.06, pipe: 80, muff: 380, open: 1500, ring: 1.3, dry: 0.6, intake: 0.12, rough: 0.12, red: 4500, drive: 1.5, diesel: true },
  i4d: { fire: [0, 0.25, 0.5, 0.75], width: 0.07, pipe: 90, muff: 400, open: 1600, ring: 1.3, dry: 0.6, intake: 0.12, rough: 0.12, red: 4800, drive: 1.5, diesel: true },
  ev: { ev: true, poles: 8 },
};

export const SOUND_DEFAULTS = { master: 0.8, engine: 1, road: 0.85, wind: 0.6, fx: 0.8, ui: 0.6, voice: 1, comp: true, hidden: true, cabin: 'auto', voiceRate: 'normal', voiceName: '', notes: 'normal' };

export class AudioFX {
  constructor() { this.ctx = null; this.muted = false; this.voice = true; this.engineCls = null; this.mix = { ...SOUND_DEFAULTS }; this.inside = false; }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ctx;
    try { ctx = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    this.master = ctx.createGain();
    this.comp = ctx.createDynamicsCompressor(); this.comp.knee.value = 12; this.comp.attack.value = 0.008; this.comp.release.value = 0.25;
    this.master.connect(this.comp); this.comp.connect(ctx.destination);
    const bus = () => { const g = ctx.createGain(); g.connect(this.master); return g; };
    this.bus = { engine: bus(), road: bus(), wind: bus(), fx: bus(), ui: bus() };
    this.setMix(this.mix);
    this.lastGear = 1; this.bumpT = 0;
    if (ctx.audioWorklet && window.Blob && URL.createObjectURL) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      ctx.audioWorklet.addModule(url).then(() => {
        this.synth = new AudioWorkletNode(ctx, 'apex-engine', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: ENGINES[this.engineCls?.engine] || ENGINES.i4 });
        // a little body below 150 Hz, the way an engine is felt as much as heard
        const body = ctx.createBiquadFilter(); body.type = 'lowshelf'; body.frequency.value = 150; body.gain.value = 3;
        this.synth.connect(body); body.connect(this.bus.engine);
        // the road and the wind share a worklet; the wind is mixed separately at the end
        this.roadN = new AudioWorkletNode(ctx, 'apex-road', { numberOfInputs: 0, outputChannelCount: [2] });
        this.roadN.connect(this.bus.road);
        this.worklet = true;
      }).catch((e) => console.warn('sound worklet unavailable', e));
    }
    // quiet in the background: suspend while the tab is hidden
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden && this.mix.hidden) this.ctx.suspend?.(); else this.ctx.resume?.(); });
  }

  // levels 0..1 per channel; the road worklet carries the wind too, so wind rides on its own parameter
  setMix(m) {
    Object.assign(this.mix, m || {});
    const M = this.mix; if (!this.ctx) return;
    const t = this.ctx.currentTime, s = (g, v) => g.gain.setTargetAtTime(v, t, 0.05);
    s(this.master, this.muted ? 0 : M.master * 0.9);
    s(this.bus.engine, M.engine); s(this.bus.road, 1); s(this.bus.fx, M.fx); s(this.bus.ui, M.ui); s(this.bus.wind, M.wind);
    if (this.comp) { this.comp.threshold.setTargetAtTime(M.comp ? -18 : 0, t, 0.05); this.comp.ratio.setTargetAtTime(M.comp ? 4 : 1, t, 0.05); }
  }
  setMuted(m) { this.muted = m; this.setMix(); }
  setInside(v) { this.inside = !!v; }

  async setEngine(name, cls) {
    if (cls) { this.engineCls = cls; if (this.synth) this.synth.port.postMessage(ENGINES[cls.engine] || ENGINES.i4); }
  }

  update(car, dt, active) {
    if (!this.ctx || !car) return;
    const t = this.ctx.currentTime, k = 0.035, M = this.mix;
    const rpm = car.rpm, thr = car.thr, ev = this.engineCls?.engine === 'ev';
    const inside = M.cabin === 'inside' ? 1 : M.cabin === 'outside' ? 0 : this.inside ? 1 : 0;
    if (this.synth) {
      const P = this.synth.parameters;
      P.get('rpm').setTargetAtTime(Math.max(600, rpm), t, 0.012);
      P.get('thr').setTargetAtTime(thr, t, 0.025);
      P.get('load').setTargetAtTime(thr < 0.05 && rpm > 1500 ? -1 : thr, t, 0.06);
      P.get('inside').setTargetAtTime(inside, t, 0.1);
      P.get('gain').setTargetAtTime(active ? (ev ? 0.9 : 0.32) * (0.6 + thr * 0.4) : 0.1, t, k);
    }
    const sp = Math.abs(car.speed);
    let loose = 0, tarmac = 0, snow = 0, grass = 0, slipT = 0, slipL = 0, lock = 0, bump = 0;
    for (const w of car.wheels) {
      if (!w.contact) continue;
      if (w.surf === 'tarmac') { tarmac += 0.25; slipT += Math.min(1, Math.max(0, w.slip - 3) / 6) * 0.25; }
      else { if (w.surf === 'snow' || w.surf === 'snowbank') snow += 0.25; else if (w.surf === 'grass') grass += 0.25; else loose += 0.25; slipL += Math.min(1, w.slip / 8) * 0.25; }
      lock += (w.lock || 0) * 0.25;
      bump = Math.max(bump, w.compVel || 0);
    }
    if (this.roadN) {
      const P = this.roadN.parameters, on = active ? 1 : 0, set = (n, v, tc = 0.04) => P.get(n).setTargetAtTime(v, t, tc);
      set('speed', sp); set('loose', loose * on); set('tarmac', tarmac * on); set('snow', snow * on); set('grass', grass * on);
      set('slipT', slipT * on, 0.03); set('slipL', slipL * on, 0.03); set('lock', lock * on, 0.03);
      set('gain', active ? M.road * (inside ? 0.7 : 1) : 0, 0.05); set('wgain', active ? M.wind * (inside ? 0.6 : 1) : 0, 0.1);
    }
    // suspension: a low knock on big bumps and landings
    this.bumpT -= dt;
    if (active && bump > 2.2 && this.bumpT <= 0) { this.bumpT = 0.14; this.thud(90 + Math.random() * 40, Math.min(0.8, (bump - 2) * 0.2), 0.12); }
    if (car.liftT > 0) { car.liftT = 0; if (car.antilag) this.pops(2 + (Math.random() * 3) | 0); }
    if (car.justShifted) car.justShifted = false;
    if (active && car.gear !== this.lastGear && car.gear > 0 && this.lastGear > 0 && !ev) this.clunk();
    this.lastGear = car.gear;
    if (car.hitT) { car.hitT = 0; if (active) this.impact(4); }
  }

  // a pitched knock: a sine that drops in pitch as it dies away (thumps, clunks, the body of an impact)
  thud(freq, gain, dur, bus = this.bus.fx) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.6, t); o.frequency.exponentialRampToValueAtTime(freq, t + dur * 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  // a short, dark crunch (impacts only): filtered and very brief, so it never reads as hiss
  crunch(gain, dur, freq = 700) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, n = Math.ceil(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let br = 0; for (let i = 0; i < n; i++) { br = br * 0.96 + (Math.random() * 2 - 1) * 0.3; d[i] = br * Math.exp(-i / (n * 0.25)); }
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; const g = c.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(this.bus.fx); s.start(t);
  }
  clunk() { this.thud(140, 0.22, 0.07); this.thud(420, 0.06, 0.03); }
  pops(n) { if (!this.ctx) return; for (let i = 0; i < n; i++) setTimeout(() => { this.thud(70 + Math.random() * 40, 0.5, 0.09); this.crunch(0.25, 0.05, 900); }, 30 + i * (60 + Math.random() * 90)); }
  blowoff() { /* removed: no whistles or hisses */ }
  impact(s) { this.thud(70, Math.min(1, s * 0.12), 0.35); this.thud(180, Math.min(0.5, s * 0.06), 0.15); this.crunch(Math.min(0.6, s * 0.08), 0.18, 1200); }
  beep(freq = 880, dur = 0.18) {
    if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.bus.ui); o.start(t); o.stop(t + dur + 0.02);
  }
  // a short demonstration for the settings: a rev, a gear change, a beep and a line from the co-driver
  test() {
    if (!this.ctx) this.init(); if (!this.ctx) return; this.ctx.resume?.();
    const P = this.synth && this.synth.parameters, t = this.ctx.currentTime;
    if (P) { P.get('gain').setValueAtTime(0.32, t); P.get('thr').setValueAtTime(1, t); P.get('load').setValueAtTime(1, t); P.get('rpm').setValueAtTime(1200, t); P.get('rpm').linearRampToValueAtTime(6500, t + 1.1); P.get('thr').setValueAtTime(0, t + 1.15); P.get('load').setValueAtTime(-1, t + 1.15); P.get('rpm').linearRampToValueAtTime(1100, t + 2.2); P.get('gain').setValueAtTime(0.1, t + 2.3); }
    setTimeout(() => this.clunk(), 1150); setTimeout(() => this.beep(880, 0.16), 2400); setTimeout(() => this.say("Left four, over crest, don't cut.", true), 2700);
  }
  voices() { try { return (window.speechSynthesis?.getVoices() || []).filter((v) => /^en/i.test(v.lang)); } catch (e) { return []; } }
  say(text, force) {
    if ((!this.voice && !force) || this.muted || this.mix.voice <= 0) return;
    try {
      const ss = window.speechSynthesis; if (!ss) return;
      if (ss.pending || ss.speaking) { if (this._q > 1) ss.cancel(); }
      const u = new SpeechSynthesisUtterance(text), M = this.mix;
      u.rate = M.voiceRate === 'slow' ? 1.05 : M.voiceRate === 'fast' ? 1.7 : 1.35; u.pitch = 0.95; u.volume = Math.min(1, M.voice * M.master * 1.2);
      const v = M.voiceName && this.voices().find((x) => x.name === M.voiceName); if (v) u.voice = v;
      this._q = (this._q || 0) + 1; u.onend = () => { this._q = Math.max(0, this._q - 1); };
      ss.speak(u);
    } catch (e) { /* speech not available */ }
  }
  stopVoice() { try { window.speechSynthesis?.cancel(); this._q = 0; } catch (e) { /* none */ } }
}
