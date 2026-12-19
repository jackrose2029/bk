// Rigid-body rally car: raycast suspension, slip-angle tyres, friction circle, gearbox.
import * as THREE from 'three/webgpu';
import { clamp, lerp } from './util.js';

const V = THREE.Vector3;
const _up = new V(), _fw = new V(), _rt = new V(), _F = new V(), _T = new V(), _r = new V(), _tmp = new V();
const _wf = new V(), _ws = new V(), _vp = new V(), _n = new V(), _mw = new V(), _f = new V(), _tl = new V(), _wl = new V();
const _qi = new THREE.Quaternion();
const G = 9.81;

export class Vehicle {
  constructor(def, cls, dims) {
    const m = cls.mass * (def.mass || 1);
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
    this.rest = 0.36; this.travel = 0.3;
    const staticComp = 0.13;
    this.k = m * G / 4 / staticComp;
    this.c = 2 * 0.4 * Math.sqrt(this.k * m / 4);
    this.kAR = this.k * 0.55;
    this.cd = 0.48;
    this.brakeMax = m * G * 1.25;
    this.hbMax = m * G * 0.6;
    const { L, W, H, track, wb, cogH } = dims;
    this.I = new V(m / 12 * (H * H + L * L) * 1.4, m / 12 * (W * W + L * L) * 1.05, m / 12 * (W * W + H * H) * 1.7);
    const mountY = this.r - cogH + (this.rest - staticComp);
    this.wheels = [];
    for (const front of [true, false]) for (const left of [true, false]) {
      let share = 0;
      if (this.drive === 'AWD') share = front ? 0.2 : 0.3;
      else if (this.drive === 'RWD') share = front ? 0 : 0.5;
      else share = front ? 0.5 : 0;
      this.wheels.push({ front, left, share, mount: new V((left ? 1 : -1) * track / 2, mountY, (front ? 1 : -1) * wb / 2), mw: new V(),
        comp: 0, compVel: 0, contact: false, ri: 0, len: this.rest, load: 0, slip: 0, spinSlip: 0, vl: 0, spin: 0, mu: 0.8, B: 6, rough: 0, drag: 20, surf: 'gravel', arb: 0, lat: 0 });
    }
    this.corners = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.2 - cogH, H - cogH - 0.05]) this.corners.push(new V(x * W * 0.44, y, z * L * 0.46));
    this.pos = new V(); this.q = new THREE.Quaternion(); this.vel = new V(); this.ang = new V();
    this.fwdFlat = new V(0, 0, 1);
    this.steerAngle = 0; this.driveF = 0; this.brakeIn = 0; this.thr = 0; this.hb = false;
    this.gear = 1; this.rpm = 900; this.shiftT = 0; this.revT = 0; this.redline = 7800;
    const n = cls.gears;
    this.ratios = Array.from({ length: n }, (_, i) => Math.pow((i + 1) / n, 0.78));
    this.speed = 0; this.airborne = false; this.scrape = 0; this.liftT = 0; this.prevThr = 0;
  }

  place(x, y, z, heading) {
    this.pos.set(x, y, z); this.q.setFromAxisAngle(new V(0, 1, 0), heading);
    this.vel.set(0, 0, 0); this.ang.set(0, 0, 0);
    for (const w of this.wheels) { w.comp = 0; w.compVel = 0; w.contact = false; }
    this.gear = 1; this.rpm = 900; this.shiftT = 0;
  }

  // per-frame: inputs, engine, surfaces
  prepare(dt, inp, world, idx) {
    _fw.set(0, 0, 1).applyQuaternion(this.q);
    const sp = this.vel.dot(_fw);
    this.speed = sp;
    this.fwdFlat.set(_fw.x, 0, _fw.z).normalize();
    // steering: speed-sensitive lock, a little extra when sliding to help counter-steer
    const vlat = this.vel.dot(_rt.set(-1, 0, 0).applyQuaternion(this.q));
    const slideA = Math.atan2(Math.abs(vlat), Math.abs(sp) + 2);
    const lock = (lerp(0.6, 0.16, clamp(Math.abs(sp) / 42, 0, 1)) + slideA * 0.55) * this.steerMul;
    this.steerAngle = clamp(inp.steer * lock, -0.62, 0.62);
    this.hb = inp.hb;
    // gearbox (held on the start line: gear stays in first, the driver can rev)
    if (inp.hold) { this.gear = 1; this.revT = 0; }
    else if (this.gear === -1) { if (inp.throttle > 0.1 && sp > -0.5) this.gear = 1; }
    else if (inp.brake > 0.2 && sp < 0.8 && inp.throttle < 0.05) { this.revT += dt; if (this.revT > 0.35) this.gear = -1; }
    else this.revT = 0;
    let thr, brk;
    if (this.gear === -1) { thr = inp.brake; brk = inp.throttle; } else { thr = inp.throttle; brk = inp.brake; }
    const n = this.ratios.length;
    let spinFlare = 0;
    for (const w of this.wheels) if (w.share > 0) spinFlare = Math.max(spinFlare, w.spinSlip);
    if (inp.hold) {
      this.rpm = lerp(this.rpm, Math.min(this.redline, 1100 + thr * 5800), 1 - Math.exp(-dt * 7));
    } else if (this.gear >= 1) {
      const g = this.gear - 1, vmax = this.top * this.ratios[g];
      let rpm = 900 + (this.redline - 900) * Math.abs(sp) / vmax;
      if (g === 0) rpm = Math.max(rpm, 900 + thr * 4200 * (1 - Math.min(1, Math.abs(sp) / vmax)));
      rpm += spinFlare * 2600 * thr;
      if (this.shiftT <= 0) {
        if (rpm > this.redline * 0.97 && this.gear < n && thr > 0.2) { this.gear++; this.shiftT = 0.13; this.justShifted = true; }
        else if (this.gear > 1 && Math.abs(sp) < this.top * this.ratios[g - 1] * 0.66) { this.gear--; this.shiftT = 0.09; }
      }
      this.rpm = lerp(this.rpm, Math.min(rpm, this.redline * 1.02), 1 - Math.exp(-dt * 14));
    } else this.rpm = lerp(this.rpm, 900 + thr * 3200, 1 - Math.exp(-dt * 8));
    this.shiftT -= dt;
    let F = 0;
    if (this.gear >= 1) {
      const x = this.rpm / this.redline;
      const shape = 0.6 + 0.4 * Math.sin(Math.PI * clamp(x, 0.15, 1) * 0.92);
      F = thr * Math.min(this.mass * G * 1.15, this.kw * 1000 * shape / Math.max(Math.abs(sp), 3.5));
      if (this.shiftT > 0) F *= 0.15;
      if (sp > this.top) F = 0;
    } else if (this.gear === -1) { F = -thr * this.mass * 3.2; if (sp < -9) F = 0; }
    if (inp.hold) F = 0;
    // anti-lag / lift detection for the audio
    if (this.prevThr > 0.6 && thr < 0.2 && this.rpm > 4800) this.liftT = 1;
    this.prevThr = thr;
    this.driveF = F; this.brakeIn = brk; this.thr = thr;
    // surfaces under each wheel
    const loc = world.loc, hw = world.hw;
    for (const w of this.wheels) {
      _mw.copy(w.mount).applyQuaternion(this.q).add(this.pos);
      w.ri = world.nearestIdx(_mw.x, _mw.z, idx, 8);
      const lat = world.lateral(_mw.x, _mw.z, w.ri);
      w.lat = lat;
      const a = Math.abs(lat);
      if (a < hw) { w.surf = loc.surface; w.mu = loc.mu; w.B = loc.B; w.rough = loc.rough; w.drag = 18; }
      else if (a < hw + 1.8) { w.surf = 'verge'; w.mu = loc.mu * 0.86; w.B = loc.B * 0.8; w.rough = loc.rough * 1.4 + 0.02; w.drag = 60; }
      else { w.surf = loc.surface === 'snow' ? 'snowbank' : 'grass'; w.mu = loc.offMu; w.B = 4.5; w.rough = 0.05 + loc.rough; w.drag = loc.surface === 'snow' ? 260 : 140; }
    }
  }

  step(dt, world) {
    const m = this.mass, q = this.q, pos = this.pos, vel = this.vel, ang = this.ang;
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
      } else { w.contact = false; w.compVel = 0; w.comp = Math.max(0, w.comp - dt * 2); w.len = Math.min(this.rest, w.len + dt * 2); }
    }
    for (let a = 0; a < 2; a++) {
      const L = W4[a * 2], R = W4[a * 2 + 1];
      const d = (L.contact ? L.comp : 0) - (R.contact ? R.comp : 0);
      L.arb = this.kAR * d; R.arb = -this.kAR * d;
    }
    let grounded = 0;
    for (const w of W4) {
      if (!w.contact) { w.load = 0; w.slip = 0; w.spinSlip = 0; continue; }
      grounded++;
      let fs = this.k * w.comp + this.c * w.compVel + w.arb;
      if (w.comp > this.travel) fs += this.k * 6 * (w.comp - this.travel);
      fs = Math.max(0, fs); w.load = fs;
      _r.copy(_up).multiplyScalar(-w.len).add(w.mw).sub(pos);
      _f.copy(_up).multiplyScalar(fs); _F.add(_f); _T.add(_tmp.crossVectors(_r, _f));
      world.normal(w.mw.x, w.mw.z, _n);
      const st = w.front ? this.steerAngle : 0, cs = Math.cos(st), sn = Math.sin(st);
      _wf.copy(_fw).multiplyScalar(cs).addScaledVector(_rt, -sn);
      _wf.addScaledVector(_n, -_wf.dot(_n)).normalize();
      _ws.crossVectors(_wf, _n).normalize();
      _vp.crossVectors(ang, _r).add(vel);
      const vl = _vp.dot(_wf), vs = _vp.dot(_ws);
      const mu = w.mu * this.grip, Fz = Math.min(fs, m * G * 1.3);
      const slipA = Math.atan2(vs, Math.abs(vl) + 1.5);
      const latMul = (!w.front && this.hb) ? 0.4 : 1;
      let fy = -mu * Fz * latMul * Math.sin(1.55 * Math.atan(w.B * slipA));
      let fx = this.driveF * w.share;
      let bf = this.brakeIn * this.brakeMax * (w.front ? 0.31 : 0.19);
      if (!w.front && this.hb) bf += this.hbMax * 0.5;
      if (bf > 0) fx -= Math.sign(vl) * Math.min(bf, Math.abs(vl) * m * 0.25 / dt);
      fx -= vl * w.drag;
      const maxF = mu * Fz, tot = Math.hypot(fx, fy);
      let slide = 0;
      if (tot > maxF) { const s = maxF / tot; slide = 1 - s; fx *= s; fy *= s; }
      w.slip = Math.abs(vs) + (this.hb && !w.front ? Math.abs(vl) * 0.7 : 0) + slide * 4;
      w.spinSlip = (w.share > 0 && slide > 0.05 && this.thr > 0.3) ? slide : 0;
      w.vl = vl;
      _f.copy(_wf).multiplyScalar(fx).addScaledVector(_ws, fy);
      _F.add(_f); _T.add(_tmp.crossVectors(_r, _f));
    }
    this.airborne = grounded === 0;
    const sp2 = vel.lengthSq(), sp = Math.sqrt(sp2);
    _F.addScaledVector(vel, -this.cd * sp);
    if (grounded) _F.addScaledVector(_up, -this.aero * sp2);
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
        }
      }
    }
    vel.addScaledVector(_F, dt / m); pos.addScaledVector(vel, dt);
    _qi.copy(q).invert();
    _tl.copy(_T).applyQuaternion(_qi); _wl.copy(ang).applyQuaternion(_qi);
    _wl.x += _tl.x / this.I.x * dt; _wl.y += _tl.y / this.I.y * dt; _wl.z += _tl.z / this.I.z * dt;
    _wl.multiplyScalar(1 - dt * (grounded ? 0.5 : 0.1));
    ang.copy(_wl).applyQuaternion(q);
    const ax = ang.x * dt * 0.5, ay = ang.y * dt * 0.5, az = ang.z * dt * 0.5;
    const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    q.x += ax * qw + ay * qz - az * qy;
    q.y += ay * qw + az * qx - ax * qz;
    q.z += az * qw + ax * qy - ay * qx;
    q.w += -ax * qx - ay * qy - az * qz;
    q.normalize();
  }

  // wheel spin for visuals
  animate(dt) {
    for (const w of this.wheels) {
      let rate = w.vl / this.r;
      if (!w.front && this.hb) rate = 0;
      else if (w.spinSlip > 0) rate += Math.sign(this.driveF || 1) * w.spinSlip * 40;
      if (!w.contact) rate = w.spinRate !== undefined ? w.spinRate * (1 - dt * 0.6) : rate;
      w.spinRate = rate; w.spin += rate * dt;
    }
  }
}
