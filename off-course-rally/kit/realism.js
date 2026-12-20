// AllTurfRally: shared driving realism, added on top of each engine's own physics after every step.
// Quadratic air drag from each vehicle's size and body (thinner air up high), sideways body drag when sliding,
// extra rolling drag and plowing on loose ground, and hill hold: with no pedal pressed and almost stopped, the brakes hold
// the vehicle, so it no longer creeps backwards down slopes. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const A = G.ATR, Kit = G.RallyKit; if (!A) return;
  // surface: [extra rolling drag (fraction of weight), plowing per (m/s)^2 per tonne]
  const SURF = { tarmac: [0.004, 0], asphalt: [0.004, 0], road: [0.004, 0], concrete: [0.004, 0], gravel: [0.018, 0.0009], dirt: [0.016, 0.0007], grass: [0.04, 0.002], turf: [0.035, 0.0018], fairway: [0.03, 0.0015], sand: [0.07, 0.004], snow: [0.03, 0.0025], ice: [0.002, 0], mud: [0.06, 0.0035], water: [0.08, 0.006] };
  const surfOf = () => { let s = ''; try { s = String(A.X.surf() || '').toLowerCase(); } catch (e) { /* none */ } for (const k in SURF) if (s.includes(k)) return SURF[k]; return SURF.gravel; };
  const dims = () => { try { return A.dims(A.X.vid()); } catch (e) { return [1.6, 3.5, 1.4]; } };
  // body drag coefficient by height-to-width: low cars slip through the air, tall boxes and open machines do not
  const cdA = (d) => { const [W, L, H] = d, cd = H < 1.25 ? 0.34 : H < 1.6 ? 0.42 : H < 2.2 ? 0.55 : 0.7; return [cd * W * H * 0.82, 1.1 * L * H * 0.8]; };
  let cache = null; const coef = () => { const id = (() => { try { return A.X.vid(); } catch (e) { return ''; } })(); if (!cache || cache.id !== id) { const d = dims(), [f, s] = cdA(d); cache = { id, f, s }; } return cache; };
  // dv: forward and sideways speeds -> scale factors
  function forces(dt, m, sp, lat, y, ground, thr, brk) {
    const c = coef(), rho = 1.225 * Math.exp(-Math.max(0, y || 0) / 8500), S = surfOf(), M = Math.max(60, m);
    const decel = 0.5 * rho * c.f * sp * sp / M + (ground ? S[0] * 9.81 + S[1] * sp * sp * 1000 / M : 0);
    let k = sp > 0.05 ? Math.max(0, 1 - decel * dt / sp) : 1, kl = 1 - Math.min(0.5, 0.5 * rho * c.s * 1.1 * Math.abs(lat) / M * dt);
    if (ground && thr < 0.05 && brk < 0.05 && sp < 1.2) { const h = Math.exp(-12 * dt); k *= h; kl *= h; } // hill hold
    return [k, kl];
  }
  // punctures: sharp stones at speed and hard hits; a flat drags and pulls. Stop, then D-pad up (or G) fits the spare in 8 seconds.
  const PZ = { flat: null, fixT: 0, spares: 2, prev: 0, live: false };
  const RISK = { tarmac: 1 / 5000, asphalt: 1 / 5000, road: 1 / 5000, concrete: 1 / 5000, gravel: 1 / 900, dirt: 1 / 1000, grass: 1 / 1400, turf: 1 / 1600, fairway: 1 / 2500, sand: 1 / 1400, snow: 1 / 2000, ice: 1 / 4000, mud: 1 / 1200, water: 1 / 2000 };
  const risk = () => { let s = ''; try { s = String(A.X.surf() || '').toLowerCase(); } catch (e) { /* none */ } for (const k in RISK) if (s.includes(k)) return RISK[k]; return 1 / 1100; };
  const EX = () => G.RallyExtras;
  const flatNow = (w) => { PZ.flat = w; const t = (w.f ? 'front ' : 'rear ') + 'tyre'; try { EX().toast('Puncture! ' + t[0].toUpperCase() + t.slice(1), 2200); } catch (e) { /* none */ } };
  // dt, speed (m/s), on the ground -> { k: speed scale, pull: yaw rate (rad/s), hold }
  function tyres(dt, sp, ground) {
    const out = { k: 1, pull: 0, hold: false };
    let st = null; try { st = A.X.state(); } catch (e) { return out; }
    if (st.counting) { PZ.flat = null; PZ.fixT = 0; PZ.spares = 2; PZ.prev = 0; }
    PZ.live = !!st.live; if (!st.live) return out;
    if (PZ.fixT > 0) { PZ.fixT -= dt; out.hold = true; out.k = 0; if (PZ.fixT <= 0) { PZ.fixT = 0; PZ.flat = null; PZ.spares--; try { EX().toast(`Spare fitted, ${PZ.spares} left`); } catch (e) { /* none */ } } return out; }
    if (!PZ.flat && ground) {
      const hit = PZ.prev > 10 && (PZ.prev - sp) / Math.max(dt, 1e-3) > 35;
      if ((hit && Math.random() < 0.35) || (sp > 14 && Math.random() < dt * risk())) flatNow({ f: Math.random() < 0.6, s: Math.random() < 0.5 ? -1 : 1 });
    }
    PZ.prev = sp;
    if (PZ.flat && sp > 0.3) { const dec = 1 + 0.0022 * sp * sp; out.k = Math.max(0, 1 - dec * dt / sp); out.pull = PZ.flat.s * (PZ.flat.f ? 0.22 : 0.12) * Math.min(1, sp / 12); }
    return out;
  }
  function changeTyre() {
    const t = (m) => { try { EX().toast(m); } catch (e) { /* none */ } };
    if (PZ.fixT > 0) return; if (!PZ.flat) return t('No puncture'); if (PZ.spares <= 0) return t('No spare tyres left');
    let v = 0; try { v = Math.abs(A.X.state().v || 0); } catch (e) { /* none */ } if (v > 2) return t('Stop to change the tyre');
    PZ.fixT = 8;
  }
  setInterval(() => { const x = EX(); if (!x) return; if (!PZ.live) { x.badge(''); return; } if (PZ.fixT > 0) x.badge('Changing the tyre', Math.ceil(PZ.fixT) + ' s'); else if (PZ.flat) x.badge('Puncture · ' + (PZ.flat.f ? 'front' : 'rear') + ' tyre', PZ.spares > 0 ? 'Stop, then D-pad up or J to fit the spare' : 'No spares left'); else x.badge(''); }, 200);
  G.addEventListener('keydown', (e) => { if (e.code === 'KeyJ' && !e.repeat) changeTyre(); if (e.code === 'KeyI' && !e.repeat && EX()) { try { if (A.X.driving()) EX().toggleWipers(); } catch (er) { /* none */ } } });
  A.realism = { SURF, forces, tyres, changeTyre, PZ };
  const hook = () => {
    try {
      if (A.engine === 'w' && G.WRC && G.WRC.session && G.WRC.session.car) { const P = Object.getPrototypeOf(G.WRC.session.car); if (!P.__real) { const st0 = P.step; P.step = function (dt, inp) { const r = st0.call(this, dt, inp); try { const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), u = this.vx * sy + this.vz * cy, l = this.vx * -cy + this.vz * sy, [k, kl] = forces(dt, this.P.mass, Math.abs(u), l, this.y, this.N > 0, inp.throttle || 0, inp.brake || 0); const tz = tyres(dt, Math.abs(u), this.N > 0), u2 = u * k * tz.k, l2 = l * kl * (tz.hold ? 0 : 1); this.vx = u2 * sy - l2 * cy; this.vz = u2 * cy + l2 * sy; if (k < 0.9) this.yawRate *= k; if (tz.hold) this.yawRate = 0; else this.yawRate += tz.pull * dt * 6; } catch (e) { /* skip */ } return r; }; P.__real = 1; } }
      if (A.engine === 'o' && G.__turfburner && G.__turfburner.race) { const ph = G.__turfburner.race.vehicle.phys, P = Object.getPrototypeOf(ph); if (!P.__real) { const st0 = P.step; P.step = function (dt, t, i, a) { const r = st0.call(this, dt, t, i, a); try { const [k, kl] = forces(dt, (this.p && this.p.mass) || 1200, Math.abs(this.u), this.v, this.y, !this.air, (t && t.throttle) || 0, (t && t.brake) || 0); const tz = tyres(dt, Math.abs(this.u), !this.air); this.u *= k * tz.k; this.v *= tz.hold ? 0 : kl; if (k < 0.9) this.r *= k; if (tz.hold) this.r = 0; else this.r += tz.pull * dt * 6; } catch (e) { /* skip */ } return r; }; P.__real = 1; } }
      if (A.engine === 's' && G.__game && !G.__game.__real) { const g = G.__game, t0 = g.tick; g.tick = function (dt) { const r = t0.apply(this, arguments); try { const s = this.st, i = this.inp || {}; if (s && this.state === 'racing') { const sp = Math.hypot(s.vx, s.vz), [k, kl] = forces(dt || 1 / 60, (this.P && (this.P.mass || this.P.m)) || 1100, sp, s.vl || 0, s.y, !(s.airT > 0), i.throttle || 0, i.brake || 0), tz = tyres(dt || 1 / 60, sp, !(s.airT > 0)), q = k * tz.k * (Math.abs(s.vl || 0) > 0.5 ? (kl + 1) / 2 : 1); if (!tz.hold && tz.pull && s.yaw != null) s.yaw += tz.pull * (dt || 1 / 60) * 0.5; s.vx *= q; s.vz *= q; if (s.vf != null) s.vf *= q; if (s.vl != null) s.vl *= q; } } catch (e) { /* skip */ } return r; }; g.__real = 1; }
    } catch (e) { /* the engine isn't ready yet */ }
  };
  setInterval(hook, 500);
})(window);
