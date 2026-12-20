// Apex Rally sound.
// Engine: synthesised cylinder by cylinder in an AudioWorklet. Each firing is an exhaust pressure pulse with its
// own small variation, the pulses run through an exhaust-pipe resonance, a muffler that opens with the throttle and
// some saturation; intake roar, valve-train ticks and diesel clatter ride on top. Every category has its own layout:
// inline 3/4/5/6, flat-4 boxer with unequal headers, V6, cross-plane V8 burble, V10, diesels and an electric motor.
// The recorded loops from the game's sound pack are mixed underneath.
// Road: tarmac roar, gravel crunch built from thousands of stone impacts, stones pinging the underbody, snow squeak,
// tyre squeal, sliding hiss, brake rub and squeal, locked-wheel scrub, suspension knocks, gear-change clunks, wind.
// Plus turbo whistle, blow-off, anti-lag pops, impacts, beeps and the co-driver voice.

const WORKLET = `
const SR = sampleRate;
function rnd(s) { s.v = (s.v * 1664525 + 1013904223) >>> 0; return s.v / 4294967296; }
class Pulse { constructor() { this.t = 1e9; this.a = 0; this.f = 0; } }
class EngineProc extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [
    { name: 'rpm', defaultValue: 900, minValue: 0, maxValue: 20000, automationRate: 'k-rate' },
    { name: 'thr', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    { name: 'gain', defaultValue: 0, minValue: 0, maxValue: 4, automationRate: 'k-rate' },
    { name: 'load', defaultValue: 0, minValue: -1, maxValue: 1, automationRate: 'k-rate' } ]; }
  constructor(o) {
    super(); this.cfg = o.processorOptions; this.ph = 0; this.last = 0; this.seed = { v: 12345 };
    this.pulses = Array.from({ length: 24 }, () => new Pulse()); this.pi = 0;
    this.pipe = new Float32Array(4096); this.pw = 0; this.lp = 0; this.lp2 = 0; this.hp = 0; this.hpx = 0; this.in1 = 0; this.in2 = 0; this.ev = 0;
    this.port.onmessage = e => { this.cfg = e.data; };
  }
  process(_, outs, P) {
    const out = outs[0][0], c = this.cfg, n = out.length;
    const rpm = P.rpm[0], thr = P.thr[0], g = P.gain[0], load = P.load[0];
    if (c.ev) { // electric: motor orders, inverter whine, gear mesh
      const f = rpm / 60 * c.poles;
      for (let i = 0; i < n; i++) {
        this.ev += f / SR; if (this.ev > 1) this.ev -= 1;
        const p = this.ev * 6.2832, w = 0.6 + 0.4 * thr;
        let y = Math.sin(p) * 0.35 * w + Math.sin(p * 3) * 0.12 * w + Math.sin(p * 2.5) * 0.08 + Math.sin(p * 11) * 0.05 * thr;
        y += Math.sin(this.ph += (2000 + rpm * 0.4) * 6.2832 / SR) * 0.03 * (0.3 + thr);
        if (this.ph > 6.2832) this.ph -= 6.2832;
        y += (rnd(this.seed) - 0.5) * 0.04 * (rpm / 12000);
        out[i] = y * g;
      }
      return true;
    }
    const fire = c.fire, cyl = fire.length, dCyc = rpm / 60 / 2 / SR; // four-stroke: one cycle every two revolutions
    const ff = rpm / 60 * cyl / 2;
    const tau1 = Math.min(c.tau, 650 / Math.max(ff, 1)) * SR / 1000, tau2 = tau1 * 0.22;
    const D = Math.max(8, Math.min(4000, Math.round(c.pipe * SR / 1000)));
    const fb = c.fb * (0.85 + 0.15 * (1 - thr));
    const cut = Math.min(0.95, (c.muff + thr * c.open + rpm * 0.25) * 6.2832 / SR);
    const amp = 0.25 + 0.75 * thr + Math.max(0, -load) * 0.15;
    for (let i = 0; i < n; i++) {
      const prev = this.ph; this.ph += dCyc; if (this.ph >= 1) this.ph -= 1;
      for (let k = 0; k < cyl; k++) {
        const o = fire[k];
        if ((prev < o && this.ph >= o) || (prev > this.ph && (o > prev || o <= this.ph))) {
          const pl = this.pulses[this.pi++ % this.pulses.length];
          pl.t = 0; pl.a = amp * (c.amp ? c.amp[k] : 1) * (1 + (rnd(this.seed) - 0.5) * c.rough); pl.f = rnd(this.seed);
        }
      }
      let x = 0;
      for (const pl of this.pulses) {
        if (pl.t > tau1 * 7) continue;
        const e = Math.exp(-pl.t / tau1) - Math.exp(-pl.t / tau2);
        x += pl.a * e * (1 + (rnd(this.seed) - 0.5) * c.noise * (0.4 + thr));
        if (c.clatter && pl.t < tau2 * 3) x += (rnd(this.seed) - 0.5) * c.clatter * pl.a; // diesel knock
        pl.t++;
      }
      // exhaust pipe: a reflected wave a pipe-length later
      const y = x + this.pipe[(this.pw - D + 4096) & 4095] * fb;
      this.pipe[this.pw] = y; this.pw = (this.pw + 1) & 4095;
      // muffler: two one-pole lowpasses that open with the throttle
      this.lp += (y - this.lp) * cut; this.lp2 += (this.lp - this.lp2) * cut;
      // intake roar: noise through a resonance near the firing frequency, only under load
      const nz = rnd(this.seed) * 2 - 1, fr = Math.min(0.9, (ff * 2.2 + 300) * 6.2832 / SR);
      this.in1 += fr * (nz - this.in1 - 0.35 * this.in2); this.in2 += fr * this.in1;
      let s = this.lp2 * c.body + this.lp * c.bright + this.in2 * c.intake * thr;
      // blocking DC
      const h = s - this.hpx + 0.995 * this.hp; this.hpx = s; this.hp = h;
      out[i] = Math.tanh(h * c.drive) * g;
    }
    return true;
  }
}
registerProcessor('apex-engine', EngineProc);

class RoadProc extends AudioWorkletProcessor {
  static get parameterDescriptors() { return ['speed', 'loose', 'tarmac', 'snow', 'slipT', 'slipL', 'brake', 'lock', 'grass', 'gain'].map(name => ({ name, defaultValue: 0, automationRate: 'k-rate' })); }
  constructor() {
    super(); this.seed = { v: 777 }; this.cl = []; this.b1 = 0; this.b2 = 0; this.r1 = 0; this.r2 = 0; this.q1 = 0; this.q2 = 0; this.sq = 0; this.ss = 0; this.bs = 0; this.h1 = 0; this.h2 = 0; this.pn = 0;
  }
  process(_, outs, P) {
    const out = outs[0][0], n = out.length;
    const sp = P.speed[0], loose = P.loose[0], tar = P.tarmac[0], snow = P.snow[0], sT = P.slipT[0], sL = P.slipL[0], br = P.brake[0], lk = P.lock[0], grass = P.grass[0], g = P.gain[0];
    const v = Math.min(1, sp / 40);
    // stone impacts per second on loose surfaces, underbody pings much rarer
    const rate = (loose + grass * 0.5) * (sp * 60 + sL * 900) / SR, ping = loose * sp * 0.25 / SR;
    const rf = Math.min(0.9, (180 + sp * 12) * 6.2832 / SR), hf = Math.min(0.95, (1800 + sp * 30) * 6.2832 / SR);
    for (let i = 0; i < n; i++) {
      const w = rnd(this.seed) * 2 - 1;
      // tyre roar on tarmac: low rumble noise growing with speed
      this.r1 += rf * (w - this.r1 - 0.6 * this.r2); this.r2 += rf * this.r1;
      let y = this.r2 * tar * v * 0.55;
      // gravel crunch: many tiny resonant clicks
      if (rnd(this.seed) < rate) { const sn = snow > 0.5; this.cl.push({ t: 0, f: (sn ? 900 : 1500) + rnd(this.seed) * (sn ? 1500 : 4200), a: (0.08 + rnd(this.seed) * 0.25) * (sn ? 0.6 : 1), d: sn ? 0.004 : 0.0025 + rnd(this.seed) * 0.003 }); }
      if (rnd(this.seed) < ping) this.cl.push({ t: 0, f: 2200 + rnd(this.seed) * 1600, a: 0.35, d: 0.05 });
      for (let k = this.cl.length - 1; k >= 0; k--) {
        const c = this.cl[k], t = c.t / SR;
        y += Math.sin(6.2832 * c.f * t) * Math.exp(-t / c.d) * c.a;
        if (++c.t > c.d * SR * 6) this.cl.splice(k, 1);
      }
      if (this.cl.length > 160) this.cl.splice(0, this.cl.length - 160);
      // loose-surface rumble and sliding hiss
      this.b1 += 0.06 * (w - this.b1); y += this.b1 * (loose * v * 0.5 + grass * v * 0.4);
      this.h1 += hf * (w - this.h1 - 0.5 * this.h2); this.h2 += hf * this.h1;
      y += this.h1 * (sL * 0.35 + lk * loose * 0.3);
      // tyre squeal on tarmac: a wavering tone with rasp
      const sf = 950 + Math.sin(this.pn += 0.00031) * 120 + sT * 160 + lk * 220;
      this.sq += sf * 6.2832 / SR; if (this.sq > 6.2832) this.sq -= 6.2832;
      const sqA = Math.min(1, sT * 1.2 + lk * tar);
      y += (Math.sin(this.sq) + Math.sin(this.sq * 2.01) * 0.3) * sqA * 0.22 * (0.8 + 0.2 * w);
      // brakes: pad rub growing with speed, a faint high squeal as the car slows to a stop
      this.q1 += 0.25 * (w - this.q1); y += (w - this.q1) * br * v * 0.12;
      const squeal = br * Math.max(0, 1 - sp / 9) * (sp > 0.6 ? 1 : 0);
      this.bs += 4100 * 6.2832 / SR; if (this.bs > 6.2832) this.bs -= 6.2832;
      y += Math.sin(this.bs) * squeal * 0.045;
      // snow: a squeaky, compressed crunch
      this.ss += 0.18 * (w - this.ss); y += this.ss * snow * v * 0.35;
      out[i] = Math.tanh(y * 1.4) * g;
    }
    return true;
  }
}
registerProcessor('apex-road', RoadProc);
`;

// cylinder layouts: firing points in the 720° cycle, pipe resonance (ms), pulse length (ms), tone
const ENGINES = {
  i3: { fire: [0, 1 / 3, 2 / 3], pipe: 2.3, tau: 1.9, rough: 0.3, noise: 0.3, fb: 0.5, muff: 700, open: 3200, body: 1.2, bright: 0.5, intake: 0.08, drive: 0.88 },
  i4: { fire: [0, 0.25, 0.5, 0.75], pipe: 2.0, tau: 1.5, rough: 0.2, noise: 0.25, fb: 0.55, muff: 900, open: 4200, body: 1.0, bright: 0.7, intake: 0.1, drive: 0.99 },
  i4t: { fire: [0, 0.25, 0.5, 0.75], pipe: 2.1, tau: 1.6, rough: 0.18, noise: 0.35, fb: 0.5, muff: 650, open: 3000, body: 1.2, bright: 0.45, intake: 0.07, drive: 1.10 },
  i5t: { fire: [0, 0.2, 0.4, 0.6, 0.8], pipe: 2.4, tau: 1.6, rough: 0.22, noise: 0.3, fb: 0.55, muff: 750, open: 3400, body: 1.15, bright: 0.55, intake: 0.08, drive: 1.10, amp: [1, 0.9, 1, 0.85, 0.95] },
  f4: { fire: [0, 0.21, 0.5, 0.71], pipe: 2.6, tau: 1.8, rough: 0.25, noise: 0.3, fb: 0.6, muff: 700, open: 3000, body: 1.3, bright: 0.45, intake: 0.08, drive: 1.16, amp: [1, 0.8, 1, 0.8] },
  v6t: { fire: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], pipe: 2.2, tau: 1.4, rough: 0.18, noise: 0.3, fb: 0.5, muff: 650, open: 2800, body: 1.15, bright: 0.5, intake: 0.07, drive: 1.04 },
  v8: { fire: [0, 0.118, 0.25, 0.382, 0.5, 0.618, 0.75, 0.868], pipe: 3.0, tau: 1.6, rough: 0.28, noise: 0.25, fb: 0.6, muff: 550, open: 2600, body: 1.5, bright: 0.4, intake: 0.1, drive: 1.26, amp: [1, 0.62, 1, 1, 0.62, 1, 0.62, 0.62] },
  v10: { fire: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], pipe: 1.7, tau: 1.0, rough: 0.12, noise: 0.2, fb: 0.45, muff: 1200, open: 5200, body: 0.9, bright: 0.85, intake: 0.12, drive: 1.10, amp: [1, 0.9, 1, 0.9, 1, 0.9, 1, 0.9, 1, 0.9] },
  i6d: { fire: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], pipe: 3.2, tau: 2.6, rough: 0.3, noise: 0.5, fb: 0.5, muff: 380, open: 1500, body: 1.5, bright: 0.35, intake: 0.05, drive: 0.88, clatter: 0.5 },
  i4d: { fire: [0, 0.25, 0.5, 0.75], pipe: 2.8, tau: 2.3, rough: 0.3, noise: 0.5, fb: 0.5, muff: 420, open: 1800, body: 1.4, bright: 0.35, intake: 0.05, drive: 0.88, clatter: 0.45 },
  ev: { ev: true, poles: 8 },
};

export class AudioFX {
  constructor() { this.ctx = null; this.muted = false; this.voice = true; this.engineCls = null; }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ctx;
    try { ctx = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.7;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    // fallback engine (until the worklet loads, or where worklets aren't available)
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
    // noise beds (fallback road sound and one-shots)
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
    this.rpmSm = 900; this.lastGear = 1; this.bumpT = 0;
    // the real engine and road: AudioWorklets
    if (ctx.audioWorklet && window.Blob && URL.createObjectURL) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      ctx.audioWorklet.addModule(url).then(() => {
        const cfg = ENGINES[this.engineCls?.engine] || ENGINES.i4;
        this.synth = new AudioWorkletNode(ctx, 'apex-engine', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: cfg });
        this.synthLP = ctx.createBiquadFilter(); this.synthLP.type = 'lowshelf'; this.synthLP.frequency.value = 160; this.synthLP.gain.value = 4;
        this.synth.connect(this.synthLP); this.synthLP.connect(this.master);
        this.roadN = new AudioWorkletNode(ctx, 'apex-road', { numberOfInputs: 0, outputChannelCount: [1] });
        this.roadN.connect(this.master);
        this.worklet = true;
        this.road.g.gain.value = 0; this.gravel.g.gain.value = 0; this.skid.g.gain.value = 0;
      }).catch(e => console.warn('engine worklet unavailable, using the simple engine', e));
    }
  }

  // engine: recorded loop from the game's sound pack plus the per-category synthesised engine
  async setEngine(name, cls) {
    if (cls) { this.engineCls = cls; if (this.synth) this.synth.port.postMessage(ENGINES[cls.engine] || ENGINES.i4); }
    if (!this.ctx || this.engineName === name) return;
    this.engineName = name;
    this.samples = this.samples || new Map();
    let buf = this.samples.get(name);
    if (!buf) {
      try { buf = await this.ctx.decodeAudioData(await (await fetch('sounds/' + name + '.wav')).arrayBuffer()); this.samples.set(name, buf); }
      catch (e) { console.warn('engine sound failed to load', e); return; }
    }
    if (this.engineName !== name) return;
    if (this.sample) { try { this.sample.src.stop(); } catch (e) {} }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    const g = this.ctx.createGain(); g.gain.value = 0;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start(0, Math.random() * buf.duration);
    this.sample = { src, lp, g };
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05); }

  update(car, dt, active) {
    if (!this.ctx || !car) return;
    const t = this.ctx.currentTime, k = 0.04;
    const rpm = car.rpm, thr = car.thr, f = rpm / 60 * 2, ev = this.engineCls?.engine === 'ev';
    const smp = this.sample, syn = this.worklet && this.synth;
    // fallback oscillators only while the worklet isn't running
    this.e1.o.frequency.setTargetAtTime(f, t, 0.015); this.e2.o.frequency.setTargetAtTime(f * 0.5, t, 0.015);
    this.e3.o.frequency.setTargetAtTime(f * 2.01, t, 0.015); this.e4.o.frequency.setTargetAtTime(f * 0.25, t, 0.015);
    this.lp.frequency.setTargetAtTime(380 + thr * 2600 + rpm * 0.22, t, k);
    this.eng.gain.setTargetAtTime(syn ? 0 : (active ? 0.13 + thr * 0.16 : 0.05) * (smp ? 0.35 : 1), t, k);
    if (syn) {
      const P = this.synth.parameters;
      P.get('rpm').setTargetAtTime(Math.max(600, rpm), t, 0.012);
      P.get('thr').setTargetAtTime(thr, t, 0.02);
      P.get('load').setTargetAtTime(thr < 0.05 ? -1 : thr, t, 0.05);
      P.get('gain').setTargetAtTime(active ? (ev ? 0.55 : 0.6) * (0.55 + thr * 0.45) : 0.16, t, k);
    }
    if (smp) {
      const frac = Math.min(1.05, Math.max(0, (rpm - 900) / ((car.redline || 7800) - 900)));
      smp.src.playbackRate.setTargetAtTime((car.pitchMul || 1) * (0.55 + 0.95 * frac), t, 0.02);
      smp.lp.frequency.setTargetAtTime(900 + thr * 5200 + frac * 2500, t, k);
      smp.g.gain.setTargetAtTime((active ? 0.2 + thr * 0.42 : 0.08) * (syn ? (ev ? 0.15 : 0.45) : 1), t, k);
    }
    const turbo = !!car.R?.turbo;
    this.turbo.o.frequency.setTargetAtTime(1700 + rpm * 0.42, t, k);
    this.turboG.gain.setTargetAtTime(active && turbo ? (car.boost ?? thr) * (rpm / (car.redline || 7800)) ** 2 * 0.035 : 0, t, 0.08);
    const sp = Math.abs(car.speed);
    let loose = 0, tarmac = 0, snow = 0, grass = 0, slip = 0, slipT = 0, slipL = 0, lock = 0, bump = 0;
    for (const w of car.wheels) {
      if (!w.contact) continue;
      if (w.surf === 'tarmac') { tarmac += 0.25; const s = Math.min(1, Math.max(0, w.slip - 2.5) / 6) * 0.25; slip += s; slipT += s; }
      else { if (w.surf === 'snow' || w.surf === 'snowbank') snow += 0.25; else if (w.surf === 'grass') grass += 0.25; else loose += 0.25; const s = Math.min(1, w.slip / 8) * 0.25; slip += s * 0.5; slipL += s; }
      lock += (w.lock || 0) * 0.25;
      bump = Math.max(bump, w.compVel || 0);
    }
    if (this.worklet && this.roadN) {
      const P = this.roadN.parameters, on = active ? 1 : 0;
      const set = (n, v, tc = 0.04) => P.get(n).setTargetAtTime(v, t, tc);
      set('speed', sp); set('loose', loose * on); set('tarmac', tarmac * on); set('snow', snow * on); set('grass', grass * on);
      set('slipT', slipT * on, 0.03); set('slipL', slipL * on, 0.03); set('brake', (car.brakeIn || 0) * on, 0.03); set('lock', lock * on, 0.03);
      set('gain', active ? 0.9 : 0);
    } else {
      this.gravel.g.gain.setTargetAtTime(active ? loose * Math.min(1, sp / 30) * 0.42 + slip * 0.25 : 0, t, k);
      this.gravel.fl.frequency.setTargetAtTime(600 + sp * 18, t, k);
      this.road.g.gain.setTargetAtTime(active ? tarmac * Math.min(1, sp / 45) * 0.22 : 0, t, k);
      this.skid.g.gain.setTargetAtTime(active ? (tarmac > 0 ? slip : 0) * 0.5 : 0, t, 0.03);
    }
    this.wind.g.gain.setTargetAtTime(active ? Math.min(0.32, (sp / 55) ** 2 * 0.32) : 0, t, 0.1);
    // suspension knocks over big bumps and on landings
    this.bumpT -= dt;
    if (active && bump > 2.2 && this.bumpT <= 0) { this.bumpT = 0.12; this.burst(t, 0.12, 140 + Math.random() * 60, Math.min(0.9, (bump - 2) * 0.22)); }
    if (car.liftT > 0) { car.liftT = 0; if (car.antilag) this.pops(3 + (Math.random() * 4) | 0); if (turbo) this.blowoff(); }
    if (car.justShifted) { car.justShifted = false; if (car.antilag) this.pops(1); }
    if (active && car.gear !== this.lastGear && car.gear > 0 && this.lastGear > 0 && !ev) this.clunk();
    this.lastGear = car.gear;
    if (car.hitT) { car.hitT = 0; if (active) this.impact(4); }
  }

  burst(when, dur, freq, gain, type = 'lowpass') {
    const ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = this.noise;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, when); g.gain.exponentialRampToValueAtTime(0.0005, when + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(when, Math.random()); s.stop(when + dur + 0.05);
  }
  clunk() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t, 0.05, 900, 0.18, 'bandpass'); this.burst(t + 0.01, 0.08, 220, 0.22); }
  pops(n) { if (!this.ctx) return; let t = this.ctx.currentTime + 0.03; for (let i = 0; i < n; i++) { this.burst(t, 0.06, 700 + Math.random() * 500, 0.9); t += 0.05 + Math.random() * 0.12; } }
  blowoff() { if (!this.ctx) return; this.burst(this.ctx.currentTime, 0.35, 3200, 0.12, 'bandpass'); }
  impact(s) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t, 0.4, 220, Math.min(1.4, s * 0.12)); this.burst(t, 0.18, 1800, Math.min(0.5, s * 0.04), 'bandpass'); }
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
