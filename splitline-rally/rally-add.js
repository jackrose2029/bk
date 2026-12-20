// Splitline Rally additions, matching Apex Rally and All-Turf Rally: an EA SPORTS WRC-style controller layout, manual
// gears, wipers, headlights, punctures and spare tyres, a right-stick camera and look back, 20 times of day with a season
// and weather, the shared rally parts (parts.js) on both vehicles, a cutaway on K and snow studs.
// Loaded after the game's own script, so it reads and wraps the game's globals. Produced by Jack Orville Rose Jr
(function () {
  'use strict';
  const X = window.RallyExtras, RP = window.RallyParts;
  const toast = (t, ms) => { try { X.toast(t, ms); } catch (e) { /* none */ } };

  // ================= controller: driving layout in a stage, the game's own layout everywhere else
  const MENU = Object.fromEntries(Object.entries(PADMAP).map(([k, v]) => [k, v.slice()]));
  const DRIVE = { 1: ['Space'], 0: ['GearUp'], 2: ['GearDown'], 3: ['KeyC'], 5: ['KeyL'], 4: ['KeyI'], 13: ['KeyR'], 12: ['KeyJ'], 9: ['KeyP'], 8: ['KeyH'] };
  let mode = 'menu';
  const pollPad0 = pollPad;
  pollPad = function () {
    const want = scene === 'play' ? 'drive' : 'menu';
    if (want !== mode) { // let go of anything the old layout was holding
      for (const v of Object.values(mode === 'drive' ? DRIVE : MENU)) down.delete(v[0]);
      for (const k of Object.keys(PADMAP)) delete PADMAP[k];
      Object.assign(PADMAP, want === 'drive' ? DRIVE : MENU); mode = want;
    }
    return pollPad0.apply(this, arguments);
  };
  CONTROLS.length = 0;
  CONTROLS.push('W or Up: throttle      S or Down: brake, reverse      A D: steer      Space: handbrake',
    'E Q: gear up, down      C V: views      R: reset (+5 s)      J: fit the spare      L: lights      I: wipers',
    'K: cutaway      B (hold): look back      T: time and weather (title)      P or Esc: pause      M: mute',
    'Controller: left stick steer   RT gas   LT brake / reverse   B handbrake   A / X gear up / down',
    'Y view   right stick camera, click it to look back   RB lights   LB wipers   D-pad down reset   D-pad up spare');

  // ================= the stage: gears, punctures, the spare, lights, wipers
  const GEAR = [0, 13, 21, 29, 36, 42, 120];
  const man = { on: false, g: 1 }, pz = { flat: null, fixT: 0, spares: 2, hits: 0 };
  let lightsOn = null, wipers = false, cut = false, lookB = false;
  const flatName = (f) => (f.f ? 'front ' : 'rear ') + (f.s > 0 ? 'left' : 'right');
  const play0 = scenes.play.update;
  scenes.play.update = function (dt) {
    // E and Q change gear here (the views stay on C, V and Z)
    const up = hit.has('KeyE') || hit.has('GearUp'), dn = hit.has('KeyQ') || hit.has('GearDown'); hit.delete('KeyE'); hit.delete('KeyQ');
    if (state && state.t < 0.05 && state.count > 0) { man.on = false; man.g = 1; pz.flat = null; pz.fixT = 0; pz.spares = 2; pz.hits = 0; }
    if ((up || dn) && state.car) { if (!man.on) { man.on = true; man.g = Math.max(1, state.car.gear || 1); toast('Manual gears'); } man.g = Math.max(1, Math.min(6, man.g + (up ? 1 : -1))); toast('Gear ' + man.g, 700); }
    if (hit.has('KeyL')) { lightsOn = !(lightsOn ?? night()); toast(lightsOn ? 'Headlights on' : 'Headlights off', 800); }
    if (hit.has('KeyI')) { wipers = !wipers; window.__wipers = wipers; toast(wipers ? 'Wipers on' : 'Wipers off', 800); if (X) X.setWipers(wipers); }
    if (hit.has('KeyJ')) changeTyre();
    if (pz.fixT > 0) hit.delete('KeyR');
    return play0.apply(this, arguments);
  };
  function changeTyre() {
    if (pz.fixT > 0) return; if (!pz.flat) return toast('No puncture'); if (pz.spares <= 0) return toast('No spare tyres left');
    if (Math.abs(state.car.vf) > 2) return toast('Stop to change the tyre'); pz.fixT = 8;
  }
  const carStep0 = carStep;
  carStep = function (dt, locked) {
    const c = state.car, pre = c.vf, hits0 = state.hits;
    const r = carStep0.apply(this, arguments);
    const sf = surf(track.st), av = Math.abs(c.vf);
    // the spare going on: the car stands still
    if (pz.fixT > 0) { c.vx = c.vz = c.vf = c.vr = c.yaw = 0; c.x = c.px; c.z = c.pz; pz.fixT -= dt; if (pz.fixT <= 0) { pz.fixT = 0; pz.flat = null; pz.spares--; toast(`Spare fitted, ${pz.spares} left`); } return r; }
    if (!locked) {
      // punctures: sharp stones at speed, more off the road; hard hits
      const off = Math.abs(c.d) > tune.roadHalf, base = sf.name === 'Gravel' ? 1 / 900 : sf.name === 'Snow' ? 1 / 2000 : 1 / 5000;
      if (!pz.flat && !c.air && av > 14 && Math.random() < dt * base * (off ? 3 : 1)) flat();
      if (!pz.flat && state.hits > hits0 && Math.abs(pre) > 12 && Math.random() < 0.35) flat();
      if (pz.flat && av > 0.3) { const k = Math.max(0, 1 - (1 + 0.0022 * av * av) * dt / av); c.vx *= k; c.vz *= k; c.vf *= k; if (!c.air) c.h += pz.flat.s * (pz.flat.f ? 0.07 : 0.04) * Math.min(1, av / 12) * dt; }
      // a chosen gear: the limiter at the top of it, a bog far below it
      if (man.on && c.vf > -0.5) {
        const g = man.g, lo = GEAR[g - 1], hi = g === 6 ? sf.vtop : GEAR[g];
        if (c.vf > hi) { const k = hi / c.vf; c.vx *= k; c.vz *= k; c.vf = hi; }
        else if (g > 2 && c.vf < GEAR[g - 2] && c.vf > pre) { const k = (pre + (c.vf - pre) * 0.45) / c.vf; c.vx *= k; c.vz *= k; c.vf *= k; }
        c.gear = g; const target = 0.28 + 0.72 * Math.max(0, Math.min(1, (Math.abs(c.vf) - lo) / Math.max(1, hi - lo))); c.rpm += (target - c.rpm) * Math.min(1, 14 * dt);
      }
    }
    return r;
  };
  function flat() { pz.flat = { f: Math.random() < 0.6, s: Math.random() < 0.5 ? -1 : 1 }; toast('Puncture! ' + flatName(pz.flat), 2200); try { say('puncture'); } catch (e) { /* none */ } }
  setInterval(() => { if (!X) return; if (scene !== 'play') { X.badge(''); X.setInside(false); return; }
    if (pz.fixT > 0) X.badge('Changing the tyre', Math.ceil(pz.fixT) + ' s'); else if (pz.flat) X.badge('Puncture · ' + flatName(pz.flat), pz.spares > 0 ? 'Stop, then D-pad up or J to fit the spare' : 'No spares left'); else X.badge('');
    const v = VIEWS[viewIdx] || {}; X.setInside((v.t === 'driver' || v.inside || /bonnet|dashboard|helmet/i.test(v.name || '')) && !/back/i.test(v.name || '') && !lookB && Math.abs(turn.yaw) < 0.3);
  }, 120);
  // headlights: two beams on the car, on by themselves at night
  const night = () => !!(track && track.st && track.st.sunEl < 0.02);
  function beams(rig) {
    if (rig.beams || typeof CHEAP !== 'undefined' && CHEAP) return rig.beams;
    rig.beams = [-1, 1].map((s) => { const l = new THREE.SpotLight(0xfff1dc, 0, 120, 0.42, 0.5, 1.2); const hw = rig.kind === 'rv' ? 0.9 : 0.6, y = rig.kind === 'rv' ? 1.12 : 0.72, z = rig.kind === 'rv' ? 3.7 : 2.15; l.position.set(s * hw, y, z); l.target.position.set(s * hw * 0.6, 0, z + 30); rig.car.add(l, l.target); return l; });
    return rig.beams;
  }

  // ================= the right stick turns the camera round the car, clicking it looks back
  const turn = { yaw: 0, pitch: 0 }; let lastT = performance.now();
  const _c = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3(), _p0 = new THREE.Vector3(), _q0 = new THREE.Quaternion();
  const render0 = renderer.render.bind(renderer);
  renderer.render = function (sc, cm) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (sc !== world || cm !== camera || scene !== 'play') return render0(sc, cm);
    const gp = pad.gp, dz = (v) => Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
    lookB = !!(gp && gp.buttons[11] && gp.buttons[11].pressed) || down.has('KeyB');
    const ty = lookB ? Math.PI : gp ? -dz(gp.axes[2] || 0) * Math.PI * 0.85 : 0, tp = lookB || !gp ? 0 : dz(gp.axes[3] || 0) * 0.5;
    turn.yaw = lookB ? ty : turn.yaw + (ty - turn.yaw) * Math.min(1, dt * 9); turn.pitch += (tp - turn.pitch) * Math.min(1, dt * 9);
    // lights, wipers, studs, weather that follow the car every frame
    const bm = beams(player); if (bm) { const on = lightsOn ?? night(); for (const l of bm) l.intensity = on ? 900 : 0; }
    weatherFrame(dt);
    if (Math.abs(turn.yaw) < 1e-3 && Math.abs(turn.pitch) < 1e-3) return render0(sc, cm);
    _p0.copy(cm.position); _q0.copy(cm.quaternion);
    _c.copy(player.car.position); _c.y += 0.7; _o.copy(cm.position).sub(_c);
    _q.setFromAxisAngle(_up, turn.yaw); _o.applyQuaternion(_q); cm.quaternion.premultiply(_q);
    _s.crossVectors(_up, _o); if (_s.lengthSq() > 1e-4) { _s.normalize(); _q.setFromAxisAngle(_s, turn.pitch); _o.applyQuaternion(_q); cm.quaternion.premultiply(_q); }
    cm.position.copy(_c).add(_o); cm.updateMatrixWorld(true);
    // inside views hide the car: show it while the camera is turned round to it
    const vis = player.car.visible; if (Math.abs(turn.yaw) > 0.5) player.car.visible = true;
    try { return render0(sc, cm); } finally { cm.position.copy(_p0); cm.quaternion.copy(_q0); cm.updateMatrixWorld(true); player.car.visible = vis; }
  };

  // ================= 20 times of day with a season and the weather (T on the title, Y on a controller)
  const SEASON = {
    spring: { grass: [0x6e9a3a, 0x5c8a30, 0x86ac48], ground: 0x4a6a26, verge: 0x6a7a3a },
    summer: { grass: [0x8a9a40, 0x7a8a36, 0xa0a850], ground: 0x5c6a2c, verge: 0x7a7a44 },
    autumn: { trees: { oakfall: 0.45, birchfall: 0.25, spruce: 0.3 }, grass: [0xb08a3a, 0x9a7a34, 0xc49a48], ground: 0x5a5226, verge: 0x7a6a34 },
    winter: { trees: { snowspruce: 0.6, snowpine: 0.4 }, grass: [0xe8edf2, 0xdfe5ea, 0xf2f5f8], ground: 0xdfe6ec, verge: 0xd6dde4, grassD: 0.15 },
  };
  const TIME = {
    dawn: { sunEl: 0.06, sun: 0xffb4a0, skyTop: 0x6a78b0, fog: 0xf0c0b0, sunI: 2.0, hemiI: 0.8, cloud: 0.4, cloudCol: 0xffc8c0 },
    morning: { sunEl: 0.25, sun: 0xffdcb0, skyTop: 0x5a86c8, fog: 0xd8e0e6, sunI: 2.8, hemiI: 0.95, cloud: 0.35, cloudCol: 0xffffff },
    noon: { sunEl: 0.95, sun: 0xfff6e8, skyTop: 0x3f78c8, fog: 0xc8d8e6, sunI: 3.3, hemiI: 1.0, cloud: 0.3, cloudCol: 0xffffff },
    afternoon: { sunEl: 0.55, sun: 0xffe8c8, skyTop: 0x4a80c4, fog: 0xd0dce4, sunI: 3.0, hemiI: 0.95, cloud: 0.4, cloudCol: 0xfff4e8 },
    golden: { sunEl: 0.12, sun: 0xffa860, skyTop: 0x4a5a94, fog: 0xe2b088, sunI: 2.6, hemiI: 0.7, cloud: 0.35, cloudCol: 0xffd0a0 },
    sunset: { sunEl: 0.04, sun: 0xff8a50, skyTop: 0x3a4a84, fog: 0xe8a07a, sunI: 2.0, hemiI: 0.6, cloud: 0.4, cloudCol: 0xffb088 },
    twilight: { sunEl: -0.03, sun: 0x8ea0d8, skyTop: 0x1e2a50, fog: 0x4f5872, sunI: 0.6, hemiI: 0.35, cloud: 0.5, cloudCol: 0x6a7290 },
    night: { sunEl: -0.2, sun: 0x9db4ff, skyTop: 0x05080f, fog: 0x0a0e17, sunI: 0.35, hemiI: 0.16, cloud: 0.2, cloudCol: 0x2a3040, fogNear: 30, fogFar: 300 },
  };
  const WX = {
    clear: {}, haze: { fog: null, fogNear: 40, fogFar: 380, cloud: 0.12 }, mist: { fogNear: 14, fogFar: 180, cloud: 0.6 },
    showers: { rain: 0.55, cloud: 0.85, cloudCol: 0xb4b8be, fogNear: 30, fogFar: 320, grip: 0.86 }, drizzle: { rain: 0.3, cloud: 0.9, cloudCol: 0xc0c4c8, fogNear: 30, fogFar: 300, grip: 0.9 },
    rain: { rain: 0.75, cloud: 0.95, cloudCol: 0x9aa0a8, fogNear: 24, fogFar: 260, grip: 0.82 }, storm: { rain: 1, cloud: 1, cloudCol: 0x60666e, fogNear: 18, fogFar: 200, grip: 0.78, dim: 0.5 },
    overcast: { cloud: 0.9, cloudCol: 0xc4c8ce, grip: 0.95, dim: 0.75 }, frost: { grip: 0.82, cloud: 0.1 },
    snow: { snow: 0.6, cloud: 0.95, cloudCol: 0xd6dade, fogNear: 22, fogFar: 240, grip: 0.7, dim: 0.75 }, blizzard: { snow: 1, cloud: 1, cloudCol: 0xe0e4e8, fogNear: 8, fogFar: 90, grip: 0.62, dim: 0.65 },
    flurries: { snow: 0.35, cloud: 0.8, cloudCol: 0xd0d4d8, grip: 0.75 }, after: { cloud: 0.6, cloudCol: 0x8890a8, grip: 0.88 },
  };
  const PRE = [['default', 'As set for the stage'],
    ['spring_dawn', 'Spring dawn', 'spring', 'dawn', 'clear'], ['spring_showers', 'Spring showers', 'spring', 'noon', 'showers'], ['spring_mist', 'Spring morning mist', 'spring', 'morning', 'mist'], ['spring_evening', 'Spring evening', 'spring', 'golden', 'clear'],
    ['summer_sunrise', 'Summer sunrise', 'summer', 'dawn', 'clear'], ['summer_heat', 'Summer heat haze', 'summer', 'noon', 'haze'], ['summer_storm', 'Summer thunderstorm', 'summer', 'afternoon', 'storm'], ['summer_night', 'Summer night', 'summer', 'night', 'clear'],
    ['autumn_mist', 'Autumn morning mist', 'autumn', 'morning', 'mist'], ['autumn_afternoon', 'Autumn afternoon', 'autumn', 'afternoon', 'clear'], ['autumn_drizzle', 'Autumn drizzle', 'autumn', 'noon', 'drizzle'], ['autumn_golden', 'Autumn golden hour', 'autumn', 'golden', 'clear'], ['autumn_night_rain', 'Autumn night rain', 'autumn', 'night', 'rain'],
    ['winter_frost', 'Winter frosty sunrise', 'winter', 'dawn', 'frost'], ['winter_overcast', 'Winter overcast', 'winter', 'noon', 'overcast'], ['winter_snow', 'Winter snowfall', 'winter', 'noon', 'snow'], ['winter_blizzard', 'Winter blizzard', 'winter', 'afternoon', 'blizzard'], ['winter_night_snow', 'Winter night snow', 'winter', 'night', 'flurries'], ['winter_sunset', 'Winter sunset', 'winter', 'sunset', 'frost'],
    ['blue_hour', 'Twilight after rain', 'summer', 'twilight', 'after']];
  let pi = 0; try { pi = Math.max(0, PRE.findIndex((p) => p[0] === localStorage.getItem('splitline.time'))); } catch (e) { pi = 0; }
  let cur = null; // the weather of the stage being driven
  const look = (p, st) => { const o = Object.assign({}, TIME[p[3]]), w = WX[p[4]] || {}, s = SEASON[p[2]];
    if (s && !(st.surface === 'snow' && p[2] !== 'winter')) Object.assign(o, s);
    for (const k of ['cloud', 'cloudCol', 'fogNear', 'fogFar']) if (w[k] != null) o[k] = w[k];
    if (w.dim) { o.sunI = o.sunI * w.dim; o.hemiI = o.hemiI * (0.6 + w.dim * 0.4); }
    if (p[3] === 'night') { o.fogNear = Math.min(o.fogNear || 30, w.fogNear || 99); o.fogFar = Math.min(o.fogFar || 300, w.fogFar || 999); }
    return { o, w }; };
  const build0 = buildStage;
  buildStage = function (T) {
    const p = PRE[pi]; if (!p[2]) { cur = null; return build0.apply(this, arguments); }
    const st = T.st, { o, w } = look(p, st), keep = {}; for (const k in o) keep[k] = st[k];
    Object.assign(st, o); cur = { w, season: p[2] };
    try { return build0.apply(this, arguments); } finally { for (const k in keep) { if (keep[k] === undefined) delete st[k]; else st[k] = keep[k]; } }
  };
  const surf0 = surf;
  surf = function (st) { const s = surf0.apply(this, arguments); if (cur && cur.w.grip && scene === 'play') { s.grip *= cur.w.grip; s.accel *= 0.6 + cur.w.grip * 0.4; } return s; };
  const t0 = scenes.title.update, d0 = scenes.title.draw;
  scenes.title.update = function () { if (hit.has('KeyT') || hit.has('KeyR')) { pi = (pi + (down.has('ShiftLeft') ? PRE.length - 1 : 1)) % PRE.length; try { localStorage.setItem('splitline.time', PRE[pi][0]); } catch (e) { /* private */ } } return t0.apply(this, arguments); };
  scenes.title.draw = function () { const r = d0.apply(this, arguments); text(`TIME AND WEATHER: ${PRE[pi][1].toUpperCase()}   (${pad.connected ? 'Y' : 'T'} to change)`, 56, 306, 16, YEL, 'left'); return r; };
  // rain and snow round the camera
  const N = 3000, P = new Float32Array(N * 3), wgeo = new THREE.BufferGeometry(); for (let i = 0; i < N * 3; i++) P[i] = (Math.random() - 0.5) * 50;
  wgeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const wmat = new THREE.PointsMaterial({ color: 0xcfd8e4, size: 0.08, transparent: true, opacity: 0.55, depthWrite: false, fog: true });
  const pts = new THREE.Points(wgeo, wmat); pts.frustumCulled = false; pts.visible = false; world.add(pts);
  function weatherFrame(dt) {
    const w = cur && cur.w, on = !!(w && (w.rain || w.snow)); pts.visible = on; if (!on) return;
    const rain = !!w.rain, amt = w.rain || w.snow, n = Math.floor(N * amt), vy = rain ? -18 : -2.4, cp = camera.position;
    wmat.size = rain ? 0.05 : 0.11; wmat.color.setHex(rain ? 0xb8c4d0 : 0xffffff); wgeo.setDrawRange(0, n);
    for (let i = 0; i < n; i++) { const k = i * 3; P[k + 1] += vy * dt; P[k] += (rain ? 1.4 : Math.sin(i + state.t) * 0.8) * dt;
      if (P[k + 1] < -12) P[k + 1] += 26; if (P[k] > 25) P[k] -= 50; }
    pts.position.copy(cp); wgeo.attributes.position.needsUpdate = true;
  }

  // ================= the shared rally parts on both vehicles, a cutaway on K, snow studs
  const SPLIT_HAS = new Set(['bumper', 'splitter', 'canards', 'grille', 'intake', 'pod', 'towF', 'plateF', 'bonnetVents', 'pins', 'wipers', 'washers', 'roofScoop', 'roofHatch', 'antenna', 'mirrors',
    'archesF', 'archesR', 'ventsF', 'skirts', 'windowVent', 'doorNum', 'names', 'mudflaps', 'wing', 'diffuser', 'bumperR', 'rainLight', 'plateR', 'towR', 'exhaust', 'fuelCap', 'stripes', 'decals',
    'discs', 'calipers', 'nuts', 'shocks', 'springs', 'arms', 'driveshafts', 'liners', 'skid', 'cage', 'seats', 'harness', 'wheel', 'gear', 'handbrake', 'dash', 'switches', 'trip', 'notes',
    'headsets', 'extinguisher', 'mirrorIn', 'spare', 'tankCover', 'radiator']);
  const MAT = (rig) => { const m = rig.mats || {}, S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.2 }, o || {}));
    const P = { paint: m.body || m.shell, trim: m.plastic || m.brown, chrome: m.chrome, black: m.black, rubber: m.rubber, glass: m.glass, head: m.head, tail: m.tail, dark: m.alu || S(0x33363a, { metalness: 0.5 }), white: S(0xf2f2ee, { roughness: 0.8 }), glow: S(0x2a6cff, { emissive: 0x1a4cff, emissiveIntensity: 0.5 }) };
    const B = P.black || S(0x111111); return (n) => P[n] || B; };
  const fitRig = (rig) => { if (!RP || !rig || !rig.body || rig.body.userData.rallyParts) return; try {
    const n = RP.fit(THREE, { body: rig.body, wheels: rig.wheels.map((w) => ({ group: w.pivot, spin: w.spin, x: w.x, z: w.z, r: w.base, w: rig.kind === 'rv' ? 0.26 : 0.22, side: Math.sign(w.x) })), mat: MAT(rig), skip: SPLIT_HAS, seed: rig.kind, num: 17, front: 1 });
    rig.parts = (rig.parts || 0) + n; } catch (e) { console.warn('rally parts', e); } };
  for (const r of [player, rigs.car, rigs.rv, showCar, showRV]) fitRig(r);
  const mc0 = makeCar, mr0 = makeRV; makeCar = function () { const r = mc0.apply(this, arguments); fitRig(r); return r; }; makeRV = function () { const r = mr0.apply(this, arguments); fitRig(r); return r; };
  addEventListener('keydown', (e) => { if (e.code === 'KeyK' && !e.repeat && scene === 'play' && RP) { cut = !cut; RP.cutaway(player.body, cut); toast(cut ? 'Cutaway on: K again to close' : 'Cutaway off'); } });
  setInterval(() => { if (!RP || !track || !player) return; RP.studs(player.car, track.st.surface === 'snow' || !!(cur && (cur.season === 'winter' || (cur.w && cur.w.snow)))); }, 1000);
})();
