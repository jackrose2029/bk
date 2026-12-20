// Rigid-body rally car: raycast suspension, slip-angle tyres, friction ellipse, gearbox.
// Driving model (tables in realism.js): quadratic aero drag with air density by altitude, sideways body drag,
// aero pitch moments, rolling resistance and loose-surface plowing per surface, engine braking, driveline losses,
// turbo lag with anti-lag, pedal response, active centre differential and limited-slip axles, weight distribution,
// progressive springs, separate bump and rebound damping, front/rear anti-roll bars, Ackermann steering, toe,
// static and roll camber, steering rack speed, tyre load sensitivity, tyre relaxation length, tyre temperature
// and wear, sliding-friction loss, loose road edges, patchy grip (ice, mud, loose gravel), brake bias, brake heat
// and fade, landing and impact damage, and hill hold so a stopped car doesn't creep backwards.
import * as THREE from 'three/webgpu';
import { clamp, lerp } from './util.js';
import { GLOBAL as GL, SURF, classModel, styleAero, vnoise } from './realism.js';

const V = THREE.Vector3;
const _up = new V(), _fw = new V(), _rt = new V(), _F = new V(), _T = new V(), _r = new V(), _tmp = new V();
const _wf = new V(), _ws = new V(), _vp = new V(), _n = new V(), _mw = new V(), _f = new V(), _tl = new V(), _wl = new V();
const _qi = new THREE.Quaternion();
const G = 9.81;
const smooth01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export class Vehicle {
  constructor(def, cls, dims) {
    const m = cls.mass * (def.mass || 1);
    const R = this.R = classModel(cls.key || 'r2'), A = this.A = styleAero(def.style);
    this.mass = m;
    this.kw = cls.kw * (def.kw || 1);
    this.grip = cls.grip * (def.grip || 1);
    this.drive = def.drive || cls.drive;
    this.top = cls.top;
    this.aero = cls.aero;
    this.steerMul = cls.steer;
    this.antilag = cls.antilag;
    this.dims = dims;
    this.r = dims.r;
    this.rest = 0.36 + R.travelX; this.travel = 0.3 + R.travelX;
    const staticComp = R.staticComp;
    this.k = m * G / 4 / staticComp;
    this.kF = this.k * R.springF; this.kR = this.k * R.springR;
    this.c = 2 * 0.4 * Math.sqrt(this.k * m / 4);
    this.kARf = this.k * R.arbF; this.kARr = this.k * R.arbR;
    this.cdA = A.cd * A.area * R.dragMul;
    this.sideCdA = A.side * A.cy * R.sideMul;
    this.liftA = A.lift * A.area;
    this.brakeMax = m * G * 1.25;
    this.dragScale = clamp(Math.sqrt(m / 1250), 0.75, 1.3); // the wheels' own losses grow with the weight they carry
    this.hbMax = m * G * 0.6;
    const { L, W, H, track, wb, cogH } = dims;
    this.I = new V(m / 12 * (H * H + L * L) * 1.4, m / 12 * (W * W + L * L) * 1.05, m / 12 * (W * W + H * H) * 1.7);
    const mountY = this.r - cogH + (this.rest - staticComp);
    // weight distribution: the axles sit at different distances from the centre of gravity
    const zF = wb * (1 - R.fwdBias), zR = -wb * R.fwdBias;
    this.Fz0 = m * G / 4;
    this.wheels = [];
    for (const front of [true, false]) for (const left of [true, false]) {
      const fz0 = m * G * (front ? R.fwdBias : 1 - R.fwdBias) / 2;
      this.wheels.push({ front, left, share: 0, dshare: 0, mount: new V((left ? 1 : -1) * track / 2, mountY, front ? zF : zR), mw: new V(),
        comp: 0, compVel: 0, contact: false, ri: 0, len: this.rest, load: fz0, fz0, slip: 0, spinSlip: 0, vl: 0, spin: 0, mu: 0.8, B: 6, rough: 0, drag: 20,
        surf: 'gravel', arb: 0, lat: 0, alpha: 0, temp: GL.tyreStartTemp, wear: 0, crr: 0.02, plow: 0, heatK: 1, tempOff: 0, brakeMu: 1, lock: 0 });
    }
    this.setShares();
    this.corners = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.2 - cogH, H - cogH - 0.05]) this.corners.push(new V(x * W * 0.44, y, z * L * 0.46));
    this.pos = new V(); this.q = new THREE.Quaternion(); this.vel = new V(); this.ang = new V();
    this.fwdFlat = new V(0, 0, 1);
    this.steerAngle = 0; this.driveF = 0; this.brakeIn = 0; this.thr = 0; this.hb = false; this.hold = false;
    this.gear = 1; this.rpm = 900; this.shiftT = 0; this.revT = 0; this.manual = false; this.redline = cls.redline || 7800;
    const n = cls.gears;
    this.ratios = Array.from({ length: n }, (_, i) => Math.pow((i + 1) / n, 0.78));
    this.speed = 0; this.airborne = false; this.scrape = 0; this.liftT = 0; this.prevThr = 0;
    this.thrL = 0; this.brkL = 0; this.boost = 0; this.rho = 1; this.brakeT = [0, 0]; this.fade = 1; this.damage = 0; this.pull = 0; this.spares = 2;
    this.brakeP = [0, 0]; this.slipPower = 0;
  }

  // static torque split by drive layout; prepare() adapts it every frame (centre diff and limited-slip axles)
  setShares() {
    const R = this.R;
    for (const w of this.wheels) {
      if (this.drive === 'AWD') w.share = (w.front ? R.centreBase : 1 - R.centreBase) / 2;
      else if (this.drive === 'RWD') w.share = w.front ? 0 : 0.5;
      else w.share = w.front ? 0.5 : 0;
      w.dshare = w.share;
    }
  }

  // manual gearbox from the pad: A shifts up, X shifts down (first use switches the car to manual)
  shift(d) {
    this.manual = true;
    const n = this.ratios.length, sp = this.speed || 0;
    if (d > 0) { if (this.gear === -1) this.gear = 1; else if (this.gear < n) this.gear++; else return; this.shiftT = 0.13; this.justShifted = true; }
    else { if (this.gear > 1) { this.gear--; this.shiftT = 0.09; } else if (this.gear === 1 && Math.abs(sp) < 1.5) this.gear = -1; }
  }
  // keep = true for a reset back onto the road mid-stage: tyres, brakes and damage carry over
  place(x, y, z, heading, keep = false) {
    this.pos.set(x, y, z); this.q.setFromAxisAngle(new V(0, 1, 0), heading);
    this.vel.set(0, 0, 0); this.ang.set(0, 0, 0);
    for (const w of this.wheels) { w.comp = 0; w.compVel = 0; w.contact = false; w.alpha = 0; w.lock = 0; if (!keep) { w.temp = GL.tyreStartTemp; w.wear = 0; } }
    this.gear = 1; this.rpm = 900; this.shiftT = 0; this.boost = 0; this.thrL = 0; this.brkL = 0;
    if (!keep) { this.brakeT[0] = this.brakeT[1] = 0; this.fade = 1; this.damage = 0; this.pull = 0; this.pullSide = 0; this.spares = 2; for (const w of this.wheels) w.flat = false; }
  }

  // per-frame: inputs, engine, surfaces
  prepare(dt, inp, world, idx) {
    const R = this.R;
    _fw.set(0, 0, 1).applyQuaternion(this.q);
    const sp = this.vel.dot(_fw);
    this.speed = sp;
    this.fwdFlat.set(_fw.x, 0, _fw.z).normalize();
    // steering: speed-sensitive lock, a little extra when sliding to help counter-steer, limited by the rack speed
    const vlat = this.vel.dot(_rt.set(-1, 0, 0).applyQuaternion(this.q));
    const slideA = Math.atan2(Math.abs(vlat), Math.abs(sp) + 2);
    const fast = Math.abs(sp) > 38 ? 38 / Math.abs(sp) : 1; // highway speeds: smaller inputs, calmer car
    const lock = (lerp(0.6, 0.16, clamp(Math.abs(sp) / 42, 0, 1)) * fast + slideA * 0.55) * this.steerMul;
    const want = clamp(inp.steer * lock + this.pull, -0.62, 0.62);
    this.steerAngle += clamp(want - this.steerAngle, -R.steerRate * dt, R.steerRate * dt);
    this.hb = inp.hb; this.hold = !!inp.hold;
    // gearbox (held on the start line: gear stays in first, the driver can rev)
    if (inp.hold) { this.gear = 1; this.revT = 0; }
    else if (this.gear === -1) { if (inp.throttle > 0.1 && sp > -0.5) this.gear = 1; }
    else if (inp.brake > 0.2 && sp < 0.8 && inp.throttle < 0.05) { this.revT += dt; if (this.revT > 0.35) this.gear = -1; }
    else this.revT = 0;
    let thr, brk;
    if (this.gear === -1) { thr = inp.brake; brk = inp.throttle; } else { thr = inp.throttle; brk = inp.brake; }
    // pedal response: throttle-by-wire and brake servo
    this.thrL += (thr - this.thrL) * (1 - Math.exp(-dt / R.thrLag));
    this.brkL += (brk - this.brkL) * (1 - Math.exp(-dt / R.brkLag));
    if (inp.hold) this.thrL = thr;
    const thrA = this.thrL;
    const n = this.ratios.length, top = this.top * (world.loc.topMul || 1); // interstates lift the limiter
    let spinFlare = 0;
    for (const w of this.wheels) if (w.share > 0) spinFlare = Math.max(spinFlare, w.spinSlip);
    if (inp.hold) {
      this.rpm = lerp(this.rpm, Math.min(this.redline, 1100 + thr * 5800), 1 - Math.exp(-dt * 7));
    } else if (this.gear >= 1) {
      const g = this.gear - 1, vmax = top * this.ratios[g];
      let rpm = 900 + (this.redline - 900) * Math.abs(sp) / vmax;
      if (g === 0) rpm = Math.max(rpm, 900 + thr * 4200 * (1 - Math.min(1, Math.abs(sp) / vmax)));
      rpm += spinFlare * 2600 * thr;
      if (this.shiftT <= 0) {
        if (this.manual) {}
        else if (rpm > this.redline * 0.97 && this.gear < n && thr > 0.2) { this.gear++; this.shiftT = 0.13; this.justShifted = true; }
        else if (this.gear > 1 && Math.abs(sp) < top * this.ratios[g - 1] * 0.66) { this.gear--; this.shiftT = 0.09; }
      }
      this.rpm = lerp(this.rpm, Math.min(rpm, this.redline * 1.02), 1 - Math.exp(-dt * 14));
    } else this.rpm = lerp(this.rpm, 900 + thr * 3200, 1 - Math.exp(-dt * 8));
    this.shiftT -= dt;
    // turbo: boost builds with revs and throttle, anti-lag keeps it up off the throttle
    if (R.turbo) {
      const rpmF = clamp((this.rpm - 2200) / 3200, 0, 1);
      let tgt = Math.max(thrA, 0.1) * rpmF;
      if (this.antilag && this.rpm > 3500) tgt = Math.max(tgt, R.boostFloor);
      this.boost += (tgt - this.boost) * (1 - Math.exp(-dt / (tgt > this.boost ? R.boostUp : R.boostDown)));
    } else this.boost = 1;
    // air density with altitude: thinner air means less drag and less power (turbos win most of it back)
    this.rho = clamp(Math.exp(-Math.max(0, this.pos.y) / GL.altScale), GL.altMin, 1);
    const altP = lerp(this.rho, 1, R.turbo ? R.turboAlt : 0);
    const boostP = R.turbo ? (1 - R.boostGain) + R.boostGain * this.boost : 1;
    let F = 0;
    if (this.gear >= 1) {
      const x = this.rpm / this.redline;
      const shape = 0.6 + 0.4 * Math.sin(Math.PI * clamp(x, 0.15, 1) * 0.92);
      F = thrA * Math.min(this.mass * G * 1.15, this.kw * 1000 * shape * R.eff * boostP * altP * (1 - this.damage * 0.3) / Math.max(Math.abs(sp), 3.5));
      if (this.shiftT > 0) F *= 0.15;
      F *= clamp((top + 0.5 - sp) / 1.0, 0, 1); // rev limiter
      // engine braking off the throttle: stronger in low gears and high revs, through the driven wheels
      if (thrA < 0.05 && !inp.hold && sp > 1.5) {
        const gf = Math.min(2.2, Math.sqrt(1 / this.ratios[this.gear - 1]));
        F -= R.engBrake * this.mass * G * Math.pow(clamp(this.rpm / this.redline, 0, 1), 1.3) * gf * (1 - thrA * 20);
      }
    } else if (this.gear === -1) { F = -thrA * this.mass * 3.2; if (sp < -9) F = 0; }
    if (inp.hold) F = 0;
    // anti-lag / lift detection for the audio
    if (this.prevThr > 0.6 && thr < 0.2 && this.rpm > 4800) this.liftT = 1;
    this.prevThr = thr;
    this.driveF = F; this.brakeIn = this.brkL; this.thr = thrA; this.thrIn = thr; this.brkIn = brk;
    // hill hold: no pedals and nearly stopped, the brakes hold the car (it used to creep backwards down slopes)
    this.autoHold = !inp.hold && thr < 0.05 && brk < 0.05 && Math.abs(sp) < 1.2 && this.gear !== -1;
    // torque split: active centre differential and limited-slip axles (an open axle sends torque to the lighter wheel)
    const W4 = this.wheels;
    if (this.drive === 'AWD') {
      const sf = (W4[0].spinSlip + W4[1].spinSlip) / 2, sr = (W4[2].spinSlip + W4[3].spinSlip) / 2;
      const shift = clamp((sr - sf) * R.centreGain * 2, -R.centreAdapt, R.centreAdapt);
      this.frontSplit = clamp(R.centreBase + shift, 0.15, 0.85);
    } else this.frontSplit = this.drive === 'FWD' ? 1 : 0;
    for (let a = 0; a < 2; a++) {
      const Lw = W4[a * 2], Rw = W4[a * 2 + 1], axle = a === 0 ? this.frontSplit : 1 - this.frontSplit;
      const lock = a === 0 ? R.diffF : R.diffR;
      const lL = Math.pow(Math.max(1, Lw.contact ? Lw.load : 1), R.diffLoad), lR = Math.pow(Math.max(1, Rw.contact ? Rw.load : 1), R.diffLoad);
      const fl = lock * 0.5 + (1 - lock) * lL / (lL + lR);
      Lw.dshare = axle * fl; Rw.dshare = axle * (1 - fl);
    }
    // surfaces under each wheel
    const loc = world.loc, hw = world.hw;
    for (const w of this.wheels) {
      _mw.copy(w.mount).applyQuaternion(this.q).add(this.pos);
      w.ri = world.nearestIdx(_mw.x, _mw.z, idx, 8);
      const lat = world.lateral(_mw.x, _mw.z, w.ri);
      w.lat = lat;
      const a = Math.abs(lat);
      let S;
      if (a < hw) {
        S = SURF[loc.surface] || SURF.gravel;
        w.surf = loc.surface; w.mu = loc.mu; w.B = loc.B; w.rough = loc.rough; w.drag = 18 * this.dragScale;
        // loose stones collect at the road edges, the driven line is swept cleaner
        const edge = smooth01((a / hw - 0.55) / 0.45);
        w.mu *= 1 - S.edgeLoose * edge + S.lineGain * (1 - edge);
        // patchy grip: ice sheets on snow, mud in the wet, loose patches on gravel
        const nz = vnoise(_mw.x, _mw.z, S.patchScale);
        w.mu *= 1 + S.patchAmp * (nz - 0.5) * 2;
        if (loc.ice && nz > 0.74) w.mu *= lerp(1, 0.62, smooth01((nz - 0.74) / 0.08));
        if (loc.wet) w.mu *= 0.94 + 0.06 * vnoise(_mw.z + 91, _mw.x - 37, 9);
      } else if (a < hw + 1.8) { S = SURF.verge; w.surf = 'verge'; w.mu = loc.mu * 0.86; w.B = loc.B * 0.8; w.rough = loc.rough * 1.4 + 0.02; w.drag = 60 * this.dragScale; }
      else { S = loc.surface === 'snow' ? SURF.snowbank : SURF.grass; w.surf = loc.surface === 'snow' ? 'snowbank' : 'grass'; w.mu = loc.offMu; w.B = 4.5; w.rough = 0.05 + loc.rough; w.drag = (loc.surface === 'snow' ? 260 : 140) * this.dragScale; }
      w.crr = S.crr; w.plow = a < hw ? S.plow : 0; w.heatK = S.heatK; w.tempOff = S.tempOff; w.brakeMu = S.brakeMu;
    }
  }

  step(dt, world) {
    const m = this.mass, q = this.q, pos = this.pos, vel = this.vel, ang = this.ang, R = this.R;
    _up.set(0, 1, 0).applyQuaternion(q); _fw.set(0, 0, 1).applyQuaternion(q); _rt.set(-1, 0, 0).applyQuaternion(q);
    _F.set(0, -G * m, 0); _T.set(0, 0, 0);
    const upY = _up.y, W4 = this.wheels, r = this.r;
    for (const w of W4) {
      _mw.copy(w.mount).applyQuaternion(q).add(pos); w.mw.copy(_mw);
      // drive on the visible surface; gravel bumps only ever push the wheel up, never into the road
      const gh = world.surfaceY(_mw.x, _mw.z, w.ri) + (world.bump(_mw.x, _mw.z) * 0.5 + 0.5) * w.rough;
      const dist = upY > 0.15 ? (_mw.y - gh) / upY - r : 99;
      if (dist < this.rest) {
        const comp = Math.min(this.rest - dist, this.rest + 0.25);
        w.compVel = clamp((comp - w.comp) / dt, -8, 8); w.comp = comp; w.contact = true;
        w.len = Math.max(this.rest - this.travel, dist);
        // hard landings bend things
        if (w.compVel > GL.damageLand && comp > this.travel * 0.9) this.hurt((w.compVel - GL.damageLand) * GL.damageLandK * dt * 60);
      } else { w.contact = false; w.compVel = 0; w.comp = Math.max(0, w.comp - dt * 2); w.len = Math.min(this.rest, w.len + dt * 2); }
    }
    for (let a = 0; a < 2; a++) {
      const L = W4[a * 2], Rw = W4[a * 2 + 1];
      const d = (L.contact ? L.comp : 0) - (Rw.contact ? Rw.comp : 0), kAR = a === 0 ? this.kARf : this.kARr;
      L.arb = kAR * d; Rw.arb = -kAR * d;
    }
    // body roll (positive: leaning right) for camber, aero
    const roll = -_rt.y;
    const rho = GL.rho0 * this.rho;
    const tr = this.dims.track, wb = this.dims.wb, tanS = Math.tan(this.steerAngle);
    let grounded = 0, slipP = 0;
    this.brakeP[0] = this.brakeP[1] = 0;
    for (const w of W4) {
      if (!w.contact) { w.load = 0; w.slip = 0; w.spinSlip = 0; w.lock = 0; continue; }
      grounded++;
      const kS = w.front ? this.kF : this.kR, cr = w.comp / this.travel;
      const damp = this.c * (w.compVel >= 0 ? R.bump : R.reb);
      let fs = kS * w.comp * (1 + R.prog * cr * cr) + damp * w.compVel + w.arb;
      if (w.comp > this.travel) fs += this.k * 6 * (w.comp - this.travel);
      fs = Math.max(0, fs); w.load = fs;
      _r.copy(_up).multiplyScalar(-w.len).add(w.mw).sub(pos);
      _f.copy(_up).multiplyScalar(fs); _F.add(_f); _T.add(_tmp.crossVectors(_r, _f));
      world.normal(w.mw.x, w.mw.z, _n);
      // steer angle per wheel: Ackermann geometry on the fronts, static toe on both axles
      let st = 0;
      if (w.front && Math.abs(tanS) > 1e-5) {
        const inner = (this.steerAngle > 0) === w.left;
        st = Math.atan2(wb * tanS, wb + (inner ? -1 : 1) * (tr / 2) * Math.abs(tanS) * R.ackermann * 2);
      }
      st += (w.left ? -1 : 1) * (w.front ? R.toeF : R.toeR);
      const cs = Math.cos(st), sn = Math.sin(st);
      _wf.copy(_fw).multiplyScalar(cs).addScaledVector(_rt, -sn);
      _wf.addScaledVector(_n, -_wf.dot(_n)).normalize();
      _ws.crossVectors(_wf, _n).normalize();
      _vp.crossVectors(ang, _r).add(vel);
      const vl = _vp.dot(_wf), vs = _vp.dot(_ws);
      // tyre grip: load sensitivity, temperature, wear, damage
      const Fz = Math.min(fs, m * G * 1.3);
      const loadF = clamp(1 - R.loadSens * (Fz / w.fz0 - 1), 0.8, 1.1);
      const T = w.temp - w.tempOff;
      const tempF = 1 - R.coldLoss * smooth01((GL.tyreWarm - T) / GL.tyreWarm) - R.hotLoss * Math.max(0, T - R.hotT);
      const wearF = 1 - R.wearMax * Math.min(1, w.wear);
      const mu = w.mu * this.grip * loadF * tempF * wearF * (1 - this.damage * 0.06) * (w.flat ? 0.42 : 1);
      // punctures: sharp stones and big hits at speed; a flat tyre drags and pulls the car to its side
      if (!w.flat && w.contact && !this.hold && Math.abs(this.speed) > 14 && Math.random() < dt * (w.rough || 0) * 0.005) this.puncture(w);
      // slip angle with relaxation length: the tyre needs to roll a little before it builds cornering force
      const slipT = Math.atan2(vs, Math.abs(vl) + 1.5);
      w.alpha += (slipT - w.alpha) * (1 - Math.exp(-Math.max(Math.abs(vl), GL.minSlipSpeed) * dt / R.relax));
      const latMul = (!w.front && this.hb) ? 0.4 : 1;
      let fy = -mu * Fz * latMul * Math.sin(1.55 * Math.atan(w.B * w.alpha));
      // camber thrust: static camber pulls the pair inwards, body roll leans the tyres outwards
      fy += (w.left ? 1 : -1) * R.camberK * -R.camber * Fz * 0.5 + R.camberK * R.camberRoll * roll * Fz * GL.rollOverK;
      let fx = this.driveF * w.dshare;
      // brakes: bias, heat fade, and the surface's braking grip
      let bf = this.brakeIn * this.brakeMax * (w.front ? R.biasF : 1 - R.biasF) * this.fade * w.brakeMu;
      if (!w.front && this.hb) bf += this.hbMax * 0.5;
      if (this.autoHold) bf = Math.max(bf, Fz * 0.55);
      if (bf > 0) {
        const bAct = Math.min(bf, Math.abs(vl) * m * 0.25 / dt);
        fx -= Math.sign(vl) * bAct;
        this.brakeP[w.front ? 0 : 1] += bAct * Math.abs(vl);
      }
      // rolling resistance (holds a car still on gentle slopes), loose-surface plowing, the wheel's own losses
      const rr = w.crr * Fz * (1 + GL.crrSpeed * vl * vl);
      fx -= clamp(vl / 0.3, -1, 1) * rr;
      fx -= Math.sign(vl) * w.plow * vl * vl * (Fz / w.fz0);
      fx -= vl * w.drag * (w.flat ? 9 : 1);
      const maxF = mu * Fz;
      const tot = Math.hypot(fx / R.ellX, fy);
      let slide = 0;
      if (tot > maxF) { const s = maxF / tot; slide = 1 - s; const kin = 1 - R.slideLoss * clamp(slide * 2, 0, 1); fx *= s * kin; fy *= s * kin; }
      w.lock = (bf > 0 && slide > 0.2 && this.brakeIn > 0.3) ? slide : 0;
      w.slip = Math.abs(vs) + (this.hb && !w.front ? Math.abs(vl) * 0.7 : 0) + slide * 4;
      w.spinSlip = (w.dshare > 0 && slide > 0.05 && this.thr > 0.3) ? slide : 0;
      w.vl = vl;
      // tyre temperature and wear from the work done sliding
      const P = Math.abs(fy * vs) + Math.abs(fx) * slide * Math.abs(vl) * 0.5;
      slipP += P;
      const Pn = P / (w.fz0 * GL.tyreRefSlip);
      const Teq = 0.3 + R.heatGain * Pn * w.heatK + 0.0025 * Math.abs(vl) * w.heatK;
      w.temp += (Teq - w.temp) * (1 - Math.exp(-dt / R.tempTau));
      w.wear += R.wearRate * Pn * w.heatK * dt;
      _f.copy(_wf).multiplyScalar(fx).addScaledVector(_ws, fy);
      _F.add(_f); _T.add(_tmp.crossVectors(_r, _f));
    }
    this.slipPower = slipP;
    this.airborne = grounded === 0;
    const sp2 = vel.lengthSq(), sp = Math.sqrt(sp2);
    // aerodynamics: quadratic drag acting above the centre of gravity (pitches the nose up at speed),
    // sideways body drag when sliding, downforce at the centre of pressure, and yaw damping
    _f.copy(vel).multiplyScalar(-0.5 * rho * this.cdA * sp);
    _F.add(_f); _r.copy(_up).multiplyScalar(this.A.dragH); _T.add(_tmp.crossVectors(_r, _f));
    const vside = vel.dot(_rt);
    _f.copy(_rt).multiplyScalar(-0.5 * rho * this.sideCdA * vside * Math.abs(vside)); _F.add(_f);
    if (grounded) {
      const down = this.aero * sp2 * (rho / GL.rho0) - 0.5 * rho * this.liftA * sp2;
      _f.copy(_up).multiplyScalar(-down); _F.add(_f);
      _r.copy(_fw).multiplyScalar(this.A.cpZ); _T.add(_tmp.crossVectors(_r, _f));
    }
    const wy = ang.dot(_up);
    _T.addScaledVector(_up, -R.yawDrag * wy * Math.abs(wy) - Math.abs(vside) * GL.sideSlipYaw * wy * m * 0.05);
    // body against ground (rollovers, hard landings)
    this.scrape = 0;
    for (const c of this.corners) {
      _mw.copy(c).applyQuaternion(q).add(pos);
      const gh = world.height(_mw.x, _mw.z), pen = gh - _mw.y;
      if (pen > 0) {
        _r.copy(_mw).sub(pos); _vp.crossVectors(ang, _r).add(vel);
        const fn = pen * m * 90 - _vp.y * m * 6;
        if (fn > 0) {
          _f.set(-_vp.x * m * 1.5, fn, -_vp.z * m * 1.5);
          const fh = Math.hypot(_f.x, _f.z), lim = fn * 0.6;
          if (fh > lim) { _f.x *= lim / fh; _f.z *= lim / fh; }
          _F.add(_f); _T.add(_tmp.crossVectors(_r, _f));
          this.scrape = Math.max(this.scrape, pen);
          if (fn > m * G * 1.5) this.hurt((fn / (m * G) - 1.5) * GL.damageBodyK * dt);
        }
      }
    }
    // brake discs heat up and cool in the airflow; hot brakes fade
    for (let a = 0; a < 2; a++) {
      const t = this.brakeT[a];
      this.brakeT[a] = Math.max(0, t + (this.brakeP[a] / R.brakeCap - t * (GL.brakeCoolIdle + GL.brakeCoolAir * sp) * R.brakeCool) * dt);
    }
    const bt = Math.max(this.brakeT[0], this.brakeT[1]);
    this.fade = 1 - R.fade * smooth01((bt - R.fadeStart) / 0.8);
    vel.addScaledVector(_F, dt / m); pos.addScaledVector(vel, dt);
    _qi.copy(q).invert();
    _tl.copy(_T).applyQuaternion(_qi); _wl.copy(ang).applyQuaternion(_qi);
    _wl.x += _tl.x / this.I.x * dt; _wl.y += _tl.y / this.I.y * dt; _wl.z += _tl.z / this.I.z * dt;
    _wl.multiplyScalar(1 - dt * (grounded ? 0.5 : GL.airYawDamp));
    ang.copy(_wl).applyQuaternion(q);
    const ax = ang.x * dt * 0.5, ay = ang.y * dt * 0.5, az = ang.z * dt * 0.5;
    const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    q.x += ax * qw + ay * qz - az * qy;
    q.y += ay * qw + az * qx - ax * qz;
    q.z += az * qw + ax * qy - ay * qx;
    q.w += -ax * qx - ay * qy - az * qz;
    q.normalize();
  }

  // damage: costs power and grip and knocks the alignment so the car pulls a little
  hurt(d) {
    if (!(d > 0)) return;
    const before = this.damage;
    this.damage = Math.min(GL.damageMax, this.damage + d * this.R.damageSens);
    if (!this.pullSide) this.pullSide = Math.random() < 0.5 ? -1 : 1;
    this.aimPull();
    if (this.damage - before > 0.002) this.hitT = 1;
    if (this.damage - before > 0.012 && Math.random() < 0.35) this.puncture(this.wheels[Math.random() * 4 | 0]);
  }
  puncture(w) { if (!w || w.flat) return; w.flat = true; this.flatJust = w; this.aimPull(); }
  // the pull from a flat tyre and from bent suspension
  aimPull() { let f = 0; for (const w of this.wheels) if (w.flat) f += (w.left ? 1 : -1) * (w.front ? 0.045 : 0.025); this.pull = (this.pullSide || 0) * this.damage * 0.03 + f; }
  get flatTyre() { return this.wheels.find((w) => w.flat) || null; }
  changeTyre() { const w = this.flatTyre; if (!w || this.spares <= 0) return false; w.flat = false; this.spares--; this.aimPull(); return true; }

  // wheel spin for visuals
  animate(dt) {
    for (const w of this.wheels) {
      let rate = w.vl / this.r;
      if ((!w.front && this.hb) || w.lock > 0.5) rate = 0;
      else if (w.spinSlip > 0) rate += Math.sign(this.driveF || 1) * w.spinSlip * 40;
      if (!w.contact) rate = w.spinRate !== undefined ? w.spinRate * (1 - dt * 0.6) : rate;
      w.spinRate = rate; w.spin += rate * dt;
    }
  }
}
