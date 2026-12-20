// RallyLife: the world around a rally stage, shared by Apex Rally and the All Turf Rally games (each passes its own three.js).
// Flocks of birds that take off as the car comes, birds of prey, a media helicopter with rotor wash, paddocks of farm animals,
// a deer or fox crossing, marshals who wave a yellow flag after a crash, photographers with flashes on the outside of corners,
// hay bales, chevron boards, puddles that splash, sparks, glowing brake discs and lightning. Everything is placed along the
// road near the car and recycled, so it costs the same on a 2 km stage as on a 20 km one. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  if (G.RallyLife) return;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- shapes, made here so trimmed copies of three.js work too
  function kit(T, scene) {
    const proto = (o) => Object.getPrototypeOf(o.constructor.prototype).constructor;
    const Group = T.Group || T.Object3D || (scene && proto(scene));
    let Lit = T.MeshStandardMaterial || T.MeshLambertMaterial || T.MeshPhongMaterial;
    if (!Lit && scene) scene.traverse((o) => { if (!Lit && o.isMesh && o.material && (o.material.isMeshStandardMaterial || o.material.isMeshLambertMaterial || o.material.isMeshPhongMaterial)) Lit = o.material.constructor; });
    const std = !!(Lit && Lit.prototype && Lit.prototype.isMeshStandardMaterial), cache = new Map();
    const mat = (c, rough = 0.8) => { const k = 'l' + c + rough; if (!cache.has(k)) cache.set(k, Lit ? new Lit(Object.assign({ color: c }, std ? { roughness: rough, metalness: 0.05 } : {})) : new T.MeshBasicMaterial({ color: c })); return cache.get(k); };
    const basic = (c, o) => { const k = 'b' + c + JSON.stringify(o || {}); if (!cache.has(k)) cache.set(k, new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}))); return cache.get(k); };
    const geo = (pos, nor, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g; };
    const gc = new Map(), memo = (k, f) => { if (!gc.has(k)) gc.set(k, f()); return gc.get(k); };
    const box = (w, h, d) => memo(`b${w},${h},${d}`, () => { const P = [], N = [], I = [], S = [w / 2, h / 2, d / 2];
      for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { const o1 = (ax + 1) % 3, o2 = (ax + 2) % 3, b = P.length / 3, n = [0, 0, 0]; n[ax] = sg;
        for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [0, 0, 0]; c[ax] = sg * S[ax]; c[o1] = p * S[o1]; c[o2] = q * S[o2]; P.push(...c); N.push(...n); }
        if (sg > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); }
      return geo(P, N, I); });
    const cyl = (r1, r2, h, n = 10) => memo(`c${r1},${r2},${h},${n}`, () => { const P = [], N = [], I = [];
      for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); P.push(c * r1, h / 2, s * r1, c * r2, -h / 2, s * r2); N.push(c, 0, s, c, 0, s); }
      for (let i = 0; i < n; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      for (const [y, r, ny] of [[h / 2, r1, 1], [-h / 2, r2, -1]]) { const c0 = P.length / 3; P.push(0, y, 0); N.push(0, ny, 0); for (let i = 0; i <= n; i++) { const a = i / n * TAU; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(0, ny, 0); } for (let i = 0; i < n; i++) ny > 0 ? I.push(c0, c0 + i + 2, c0 + i + 1) : I.push(c0, c0 + i + 1, c0 + i + 2); }
      return geo(P, N, I); });
    const ball = (r, n = 7) => memo(`s${r},${n}`, () => { const P = [], N = [], I = [];
      for (let j = 0; j <= n; j++) { const t = j / n * Math.PI; for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a); P.push(x * r, y * r, z * r); N.push(x, y, z); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
      return geo(P, N, I); });
    // a flat triangle fan (puddles, wings, chevrons), facing up
    const flat = (pts) => memo('f' + pts.join(','), () => { const P = [], N = [], I = []; for (let i = 0; i < pts.length; i += 2) { P.push(pts[i], 0, pts[i + 1]); N.push(0, 1, 0); } for (let i = 1; i < pts.length / 2 - 1; i++) I.push(0, i + 1, i, 0, i, i + 1); return geo(P, N, I); });
    const M = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (parent) parent.add(o); return o; };
    return { Group, mat, basic, box, cyl, ball, flat, M, V3: T.Vector3 || (scene && scene.position.constructor) };
  }

  // ---------------------------------------------------------------- a road from a list of points, for engines that only have the points
  function polyRoad(xs, zs, ground) {
    const n = Math.min(xs.length, zs.length), S = new Float64Array(n);
    for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(xs[i] - xs[i - 1], zs[i] - zs[i - 1]);
    let idx = 0;
    const find = (s) => { s = cl(s, 0, S[n - 1]); let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } return lo; };
    const R = {
      len: S[n - 1], xs, zs,
      sync(x, z) { let best = 1e18, bi = idx; const a = Math.max(0, idx - 60), b = Math.min(n - 1, idx + 120);
        for (let i = a; i <= b; i++) { const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2; if (d < best) { best = d; bi = i; } }
        if (best > 2500) for (let i = 0; i < n; i += 4) { const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2; if (d < best) { best = d; bi = i; } }
        idx = bi; return S[bi]; },
      dir(s) { const i = Math.min(n - 2, find(s)); const dx = xs[i + 1] - xs[i], dz = zs[i + 1] - zs[i], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; },
      at(s, lat) { const i = Math.min(n - 2, find(s)), t = cl((s - S[i]) / ((S[i + 1] - S[i]) || 1), 0, 1), d = R.dir(s), x = lerp(xs[i], xs[i + 1], t) - d[1] * lat, z = lerp(zs[i], zs[i + 1], t) + d[0] * lat; return [x, ground(x, z), z]; },
    };
    return R;
  }

  // ---------------------------------------------------------------- the people, animals and machines
  function figures(K) {
    const skin = [0xd9a888, 0xb07850, 0x8a5a3a, 0xe8c4a0];
    const person = (top, legs = 0x2b3242, opt = {}) => { const g = new K.Group(), s = skin[(opt.seed || 0) % 4];
      K.M(K.box(0.34, 0.8, 0.2), K.mat(legs), 0, 0.4, 0, g); const body = K.M(K.box(0.44, 0.6, 0.26), K.mat(top), 0, 1.1, 0, g);
      K.M(K.ball(0.13), K.mat(s), 0, 1.55, 0, g); const armL = K.M(K.box(0.1, 0.55, 0.1), K.mat(top), 0.28, 1.12, 0, g), armR = K.M(K.box(0.1, 0.55, 0.1), K.mat(top), -0.28, 1.12, 0, g);
      g.userData = { body, armL, armR }; return g; };
    const animal = (kind) => { const g = new K.Group(), C = { sheep: [0xeeeae0, 0x2a2622, 0.9, 0.55, 0.4], cow: [0x3a2a22, 0xeeeae0, 1.6, 0.8, 0.6], goat: [0xb89a76, 0x5a4636, 0.8, 0.5, 0.32], reindeer: [0x7a6250, 0xe8e2d6, 1.3, 0.7, 0.45], deer: [0x9a6a42, 0xf0e6d6, 1.2, 0.75, 0.38], fox: [0xc8601c, 0xf4efe8, 0.7, 0.3, 0.22], horse: [0x5a3a24, 0x1e1612, 1.7, 0.9, 0.5] }[kind] || [0xeeeae0, 0x2a2622, 0.9, 0.55, 0.4];
      const [c1, c2, L, H, W] = C; const body = K.M(K.box(W, H * 0.6, L), K.mat(c1), 0, H, 0, g);
      for (const [x, z] of [[W / 2 - 0.06, L / 2 - 0.1], [-W / 2 + 0.06, L / 2 - 0.1], [W / 2 - 0.06, -L / 2 + 0.1], [-W / 2 + 0.06, -L / 2 + 0.1]]) K.M(K.box(0.09, H * 0.75, 0.09), K.mat(kind === 'sheep' ? c2 : c1), x, H * 0.37, z, g);
      const head = new K.Group(); head.position.set(0, H * 1.15, L / 2 + 0.05); g.add(head); K.M(K.box(W * 0.55, H * 0.35, L * 0.3), K.mat(kind === 'sheep' ? c2 : c1), 0, 0, 0.1, head);
      if (kind === 'cow') K.M(K.box(W * 1.02, H * 0.3, L * 0.4), K.mat(c2), 0, H * 1.05, -L * 0.1, g);
      if (kind === 'reindeer' || kind === 'deer') for (const sx of [1, -1]) { const a = K.M(K.box(0.04, 0.45, 0.04), K.mat(0xd8ccb0), sx * 0.1, 0.3, 0, head); a.rotation.z = -sx * 0.4; }
      if (kind === 'fox') { const t = K.M(K.box(0.12, 0.12, 0.5), K.mat(c1), 0, H * 0.95, -L / 2 - 0.2, g); t.rotation.x = 0.4; K.M(K.box(0.13, 0.13, 0.12), K.mat(c2), 0, H * 0.85, -L / 2 - 0.45, g); }
      g.userData = { head, body, L, kind }; return g; };
    const bird = (big) => { const g = new K.Group(), s = big ? 1 : 0.35, c = big ? 0x4a3a2a : 0x2a2a2e;
      K.M(K.box(0.18 * s, 0.14 * s, 0.6 * s), K.mat(c), 0, 0, 0, g);
      const wl = new K.Group(), wr = new K.Group(); g.add(wl); g.add(wr);
      K.M(K.flat([0, 0.15 * s, 1.1 * s, 0.05 * s, 0.9 * s, -0.25 * s, 0, -0.2 * s]), K.basic(c, { side: 2 }), 0, 0, 0, wl);
      K.M(K.flat([0, 0.15 * s, -1.1 * s, 0.05 * s, -0.9 * s, -0.25 * s, 0, -0.2 * s]), K.basic(c, { side: 2 }), 0, 0, 0, wr);
      if (big) K.M(K.box(0.12, 0.1, 0.18), K.mat(0xe8e0d0), 0, 0.02, 0.36, g);
      g.userData = { wl, wr }; return g; };
    const heli = () => { const g = new K.Group(), paint = K.mat(0x1d4fd8, 0.4), white = K.mat(0xf2f2f2, 0.4), dark = K.mat(0x15181c);
      K.M(K.ball(1.2, 10), paint, 0, 0, 0.6, g).scale.set(1, 0.95, 1.5);
      K.M(K.box(1.6, 0.25, 2.6), white, 0, -0.65, 0.4, g);
      const boom = K.M(K.cyl(0.32, 0.16, 5.2, 8), paint, 0, 0.25, -3.4, g); boom.rotation.x = Math.PI / 2;
      K.M(K.box(0.12, 1.2, 0.8), paint, 0, 0.8, -5.9, g);
      for (const sx of [1, -1]) { K.M(K.box(0.1, 0.08, 3.2), dark, sx * 0.9, -1.45, 0.5, g); for (const z of [-0.4, 1.4]) { const st = K.M(K.box(0.06, 0.5, 0.06), dark, sx * 0.8, -1.2, z, g); st.rotation.z = sx * 0.3; } }
      K.M(K.cyl(0.12, 0.12, 0.6, 8), dark, 0, 1.25, 0.6, g);
      const rotor = new K.Group(); rotor.position.set(0, 1.55, 0.6); g.add(rotor);
      for (let i = 0; i < 2; i++) { const b = K.M(K.box(10.5, 0.04, 0.28), dark, 0, 0, 0, rotor); b.rotation.y = i * Math.PI / 2; }
      K.M(K.cyl(5.3, 5.3, 0.02, 24), K.basic(0x111111, { transparent: true, opacity: 0.12, depthWrite: false }), 0, 0, 0, rotor);
      const tail = new K.Group(); tail.position.set(0.12, 0.9, -5.9); g.add(tail);
      for (let i = 0; i < 2; i++) { const b = K.M(K.box(0.04, 1.6, 0.14), dark, 0, 0, 0, tail); b.rotation.x = i * Math.PI / 2; }
      K.M(K.box(0.5, 0.35, 0.5), dark, 0, -0.95, 1.9, g); // the TV camera ball under the nose
      const light = K.M(K.ball(0.12, 6), K.basic(0xff3030), 0, 1.15, -5.9, g);
      g.userData = { rotor, tail, light }; return g; };
    return { person, animal, bird, heli };
  }

  // ---------------------------------------------------------------- the world around one stage
  function create(T, scene) {
    const K = kit(T, scene), F = figures(K), root = new K.Group(); root.name = 'rally-life'; scene.add(root);
    const S = { t: 0, s: 0, lastS: 0, road: null, car: null, v: 0, prevV: 0, air: false, crashAt: -1e9, crashS: 0, flashes: [], st: {}, opts: {} };
    const slots = new Map(); // feature -> Map(station -> object)
    const pools = new Map(); const take = (key, make) => { const p = pools.get(key) || []; pools.set(key, p); const o = p.pop() || make(); o.visible = true; root.add(o); return o; };
    const give = (key, o) => { o.visible = false; root.remove(o); (pools.get(key) || pools.set(key, []).get(key)).push(o); };
    // ---- particles: sparks, splashes, dust from the helicopter's rotor wash
    const parts = []; const pmats = { spark: K.basic(0xffb347), spark2: K.basic(0xffe9a0), water: K.basic(0xcfe0ea, { transparent: true, opacity: 0.8 }), mud: K.basic(0x6a5844), dust: K.basic(0xb8a888, { transparent: true, opacity: 0.45, depthWrite: false }) };
    const pg = { spark: K.box(0.04, 0.04, 0.22), spark2: K.box(0.03, 0.03, 0.14), water: K.box(0.09, 0.09, 0.09), mud: K.box(0.08, 0.08, 0.08), dust: K.box(0.9, 0.5, 0.9) };
    const emit = (kind, x, y, z, vx, vy, vz, life) => { if (parts.length > 260) return; const m = take('p' + kind, () => K.M(pg[kind], pmats[kind])); m.position.set(x, y, z); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); parts.push({ m, kind, vx, vy, vz, life, t: 0 }); };
    const stepParts = (dt) => { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; const g = p.kind === 'dust' ? -0.6 : 9.8; p.vy -= g * dt; if (p.kind === 'dust') { p.vx *= 1 - dt * 0.8; p.vz *= 1 - dt * 0.8; p.m.scale.setScalar(1 + p.t * 1.6); }
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; if (p.kind.startsWith('spark')) p.m.lookAt(p.m.position.x + p.vx, p.m.position.y + p.vy, p.m.position.z + p.vz);
        if (p.t > p.life) { give('p' + p.kind, p.m); parts.splice(i, 1); } } };

    // ---- stations: things that stand at fixed places along the road, kept only near the car
    const along = (key, spacing, back, ahead, wants, make, drop) => {
      let m = slots.get(key); if (!m) slots.set(key, m = new Map());
      const a = Math.floor((S.s - back) / spacing), b = Math.floor((S.s + ahead) / spacing);
      for (const [k, o] of m) if (k < a || k > b) { drop(o, k); m.delete(k); }
      for (let k = Math.max(0, a); k <= b; k++) { if (m.has(k)) continue; const p = wants(k); if (!p) { m.set(k, null); continue; } const o = make(p, k); o.name = key; m.set(k, o); }
      return m;
    };
    const turnAt = (s) => { const r = S.road, a = r.dir(s - 18), b = r.dir(s + 18); return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); }; // + turns one way, - the other
    const place = (o, s, lat, yOff = 0, face = 0) => { const p = S.road.at(s, lat), d = S.road.dir(s); o.position.set(p[0], (Number.isFinite(p[1]) ? p[1] : 0) + yOff, p[2]); o.rotation.set(0, Math.atan2(d[0], d[1]) + face, 0); return p; };
    const hw = () => S.opts.hw || 3.6;

    // ---- the global actors
    const raptors = [0, 1].map(() => { const b = F.bird(true); b.visible = false; root.add(b); return b; });
    const heli = F.heli(); heli.name = 'heli'; heli.visible = false; root.add(heli); heli.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    const H = { p: null, v: [0, 0, 0], low: 0, next: 35 };
    const crosser = { o: null, kind: '', t: 0, next: 60 + Math.random() * 60, s: 0, from: 1 };
    const glow = [0, 1, 2, 3].map(() => { const d = K.M(K.cyl(0.2, 0.2, 0.05, 14), K.basic(0xff5a10, { transparent: true, opacity: 0, depthWrite: false })); d.rotation.z = Math.PI / 2; root.add(d); return d; });
    let heat = 0;
    const bolt = new K.Group(); bolt.visible = false; root.add(bolt); for (let i = 0; i < 9; i++) K.M(K.box(0.6, 26, 0.6), K.basic(0xf4f2ff), 0, 0, 0, bolt);
    let flashEl = null, lightningNext = 6, audio = null;
    const flash = (str) => { try { if (!flashEl) { flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;background:#e8ecff;opacity:0;transition:opacity .08s'; document.body.appendChild(flashEl); }
      flashEl.style.opacity = String(str); setTimeout(() => { flashEl.style.opacity = '0'; }, 70); setTimeout(() => { flashEl.style.opacity = String(str * 0.6); setTimeout(() => { flashEl.style.opacity = '0'; }, 60); }, 170); } catch (e) { /* no page */ } };
    const thunder = (delay, loud) => { try { const A = G.AudioContext || G.webkitAudioContext; if (!A) return; audio = audio || new A(); if (audio.state !== 'running') return;
      const n = audio.sampleRate * 3.2, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = b * Math.pow(1 - i / n, 1.6) * (i < 4000 ? i / 4000 : 1); }
      const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = loud; src.buffer = buf; src.connect(f).connect(g).connect(audio.destination); src.start(audio.currentTime + delay); } catch (e) { /* no sound */ } };

    const L = {
      root,
      // the car crashed or landed hard: marshals nearby wave their yellow flags, and sparks fly
      impact(str, sparks = true) {
        if (!S.car) return; if (str > 6) { S.crashAt = S.t; S.crashS = S.s; }
        if (sparks) { const c = S.car, n = Math.min(40, 6 + str * 2); for (let i = 0; i < n; i++) emit(i % 3 ? 'spark' : 'spark2', c.x + (Math.random() - 0.5) * 1.6, c.y + 0.2, c.z + (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 9 + Math.sin(c.yaw) * c.v * 0.4, 1.5 + Math.random() * 4, (Math.random() - 0.5) * 9 + Math.cos(c.yaw) * c.v * 0.4, 0.3 + Math.random() * 0.4); }
      },
      setRoad(r) { if (r !== S.road) { L.clear(); S.road = r; } },
      clear() { for (const m of slots.values()) for (const o of m.values()) if (o) root.remove(o); slots.clear(); for (const p of parts) give('p' + p.kind, p.m); parts.length = 0; if (crosser.o) { root.remove(crosser.o); crosser.o = null; } H.p = null; },
      get road() { return S.road; },
      debug() { return { s: S.s, len: S.road && S.road.len, t: S.t, slots: [...slots].map(([k, m]) => [k, m.size, [...m.values()].filter(Boolean).length]) }; },
      set visible(v) { root.visible = v; }, get visible() { return root.visible; },
      dispose() { L.clear(); scene.remove(root); },
      // c: {x, y, z, yaw, v (m/s), air (bool), scrape (0-1)}; o: {hw, wet, storm, night, region, hidden: [things not to show]}
      update(dt, c, o = {}) {
        if (!(dt > 0) || !S.road || !Number.isFinite(c.x)) return;
        dt = Math.min(dt, 0.1); S.t += dt; S.opts = o; S.car = c;
        const prevS = S.s; S.s = S.road.sync(c.x, c.z); if (Math.abs(S.s - prevS) > 300) L.clear(), S.s = S.road.sync(c.x, c.z);
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), region = o.region || 'farm', len = S.road.len;
        // hard stops are crashes, hard landings throw sparks too
        const pv = S.prevV, acc = (pv - c.v) / dt; S.prevV = c.v; if (acc > 26 && pv > 6) L.impact(cl(acc / 6, 3, 14));
        if (S.air && !c.air && S.airT > 0.35) L.impact(5, true); S.airT = c.air ? (S.airT || 0) + dt : 0; S.air = !!c.air;
        if ((c.scrape || 0) > 0.2 && Math.random() < c.scrape) emit('spark', c.x, c.y + 0.1, c.z, -fx * c.v * 0.5 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2, -fz * c.v * 0.5 + (Math.random() - 0.5) * 3, 0.35);

        // ---- flocks on the ground near the road, which take off as the car comes
        along('flock', 230, 120, 260, (k) => hash(k, 11) < 0.5 && k * 230 > 80 && k * 230 < len - 30 ? { s: k * 230 + hash(k, 12) * 120, side: hash(k, 13) < 0.5 ? -1 : 1 } : null,
          (p, k) => { const g = new K.Group(), n = 7 + Math.floor(hash(k, 14) * 8), birds = []; for (let i = 0; i < n; i++) { const b = F.bird(false); const a = hash(k, 20 + i) * TAU, r = 1 + hash(k, 40 + i) * 4; b.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r); b.rotation.y = hash(k, 60 + i) * TAU; b.userData.v = null; g.add(b); birds.push(b); }
            place(g, p.s, p.side * (hw() + 6 + hash(k, 15) * 14)); g.userData.birds = birds; g.userData.s = p.s; g.userData.up = false; g.userData.drop = () => { root.remove(g); }; root.add(g); return g; },
          (o) => root.remove(o));
        for (const o of (slots.get('flock') || new Map()).values()) { if (!o) continue; const u = o.userData, near = u.s - S.s;
          if (!u.up && near < 45 && near > -20) { u.up = true; for (const b of u.birds) { const a = Math.atan2(b.position.x, b.position.z) + (Math.random() - 0.5); b.userData.v = [Math.sin(a) * (4 + Math.random() * 4), 3 + Math.random() * 3, Math.cos(a) * (4 + Math.random() * 4)]; } }
          for (const b of u.birds) { const w = b.userData;
            if (!w.v) { b.position.y = 0.08 + Math.max(0, Math.sin(S.t * 6 + b.id)) * 0.04; w.wl.rotation.z = 0.1; w.wr.rotation.z = -0.1; continue; }
            w.v[1] = Math.min(w.v[1] + dt * 0.6, 4); b.position.x += w.v[0] * dt; b.position.y += w.v[1] * dt; b.position.z += w.v[2] * dt;
            b.rotation.y = Math.atan2(w.v[0], w.v[2]); const f = Math.sin(S.t * 22 + b.id) * 0.9; w.wl.rotation.z = f; w.wr.rotation.z = -f; } }

        // ---- two birds of prey circling high over the valley
        raptors.forEach((b, i) => { b.visible = !o.night || o.night < 0.5; const a = S.t * (0.09 + i * 0.03) + i * 2.4, r = 55 + i * 30, cx = c.x + fx * 90, cz = c.z + fz * 90;
          const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, gy = S.road.at(S.s, 0)[1]; b.position.set(x, (Number.isFinite(gy) ? gy : c.y) + 70 + i * 25 + Math.sin(S.t * 0.3 + i) * 6, z);
          b.rotation.set(0, Math.atan2(-Math.sin(a), Math.cos(a)) * (1) + Math.PI, -0.25); const fl = (Math.sin(S.t * 0.7 + i * 3) > 0.92) ? Math.sin(S.t * 14) * 0.5 : 0.05; b.userData.wl.rotation.z = fl; b.userData.wr.rotation.z = -fl; });

        // ---- the media helicopter, trailing high, and now and then coming down low beside the road
        { const ah = (H.next -= dt) < 0, lowNow = H.low > 0; if (ah && !lowNow) { H.low = 9; H.next = 40 + Math.random() * 30; } if (H.low > 0) H.low -= dt;
          const sAhead = Math.min(len - 5, S.s + (H.low > 0 ? 40 : 70)), side = (H.low > 0 ? 22 : 45) * (Math.sin(S.t * 0.05) > 0 ? 1 : -1), base = S.road.at(sAhead, side), gy = Number.isFinite(base[1]) ? base[1] : c.y;
          const tx = H.low > 0 ? base[0] : c.x - fx * 55 + fz * 35, tz = H.low > 0 ? base[2] : c.z - fz * 55 - fx * 35, ty = (H.low > 0 ? gy + 13 : c.y + 48);
          if (!H.p) H.p = [tx, ty, tz]; const k = 1.2, d = 2.0; const cv = [fx * c.v, 0, fz * c.v];
          for (let i = 0; i < 3; i++) { const t = [tx, ty, tz][i]; H.v[i] += (k * (t - H.p[i]) + d * (cv[i] - H.v[i]) * (i === 1 ? 0 : 1) - (i === 1 ? H.v[1] * 1.6 : 0)) * dt; H.p[i] += H.v[i] * dt; }
          const hg = (() => { const q = S.road.at(S.s, 0)[1]; return Number.isFinite(q) ? q : c.y; })(); if (H.p[1] < hg + 9) { H.p[1] = hg + 9; H.v[1] = Math.max(0, H.v[1]); }
          heli.visible = !(o.hidden || []).includes('heli'); heli.position.set(H.p[0], H.p[1], H.p[2]);
          const look = Math.atan2(c.x - H.p[0], c.z - H.p[2]); heli.rotation.set(0, 0, 0); heli.rotation.order = 'YXZ'; heli.rotation.y = look; heli.rotation.x = cl(Math.hypot(H.v[0], H.v[2]) * 0.006, 0, 0.25);
          heli.userData.rotor.rotation.y += dt * 38; heli.userData.tail.rotation.x += dt * 60; heli.userData.light.visible = (S.t % 1) < 0.1;
          // rotor wash: dust thrown out in a ring under it when it's low
          const under = S.road.at(S.s, 0); const ground = Number.isFinite(under[1]) ? under[1] : c.y, alt = H.p[1] - ground;
          if (alt < 24 && Math.random() < dt * 30 * (1 - alt / 24)) { const a = Math.random() * TAU, sp = 6 + Math.random() * 5; emit('dust', H.p[0] + Math.cos(a) * 3, ground + 0.4, H.p[2] + Math.sin(a) * 3, Math.cos(a) * sp, 0.6, Math.sin(a) * sp, 1.6); }
          L.washAt = alt < 24 ? [H.p[0], H.p[2], 1 - alt / 24] : null; }

        // ---- paddocks of farm animals behind fences, suited to the region
        const herd = { snow: 'reindeer', desert: 'goat', mountain: 'goat', farm: 'cow', hills: 'sheep', forest: 'sheep', tropical: 'horse', coast: 'sheep' }[region] || 'sheep';
        along('paddock', 380, 150, 320, (k) => hash(k, 21) < 0.42 && k * 380 > 120 ? { s: k * 380 + hash(k, 22) * 150, side: hash(k, 23) < 0.5 ? -1 : 1 } : null,
          (p, k) => { const g = new K.Group(), W2 = 9 + hash(k, 24) * 5, D2 = 6 + hash(k, 25) * 4, post = K.mat(0x6a5038), rail = K.mat(0x8a6a48);
            for (let x = -W2; x <= W2 + 0.01; x += W2 / 3) for (const z of [-D2, D2]) K.M(K.box(0.14, 1.2, 0.14), post, x, 0.6, z, g);
            for (let z = -D2 + D2 * 2 / 3; z < D2 - 0.01; z += D2 * 2 / 3) for (const x of [-W2, W2]) K.M(K.box(0.14, 1.2, 0.14), post, x, 0.6, z, g);
            for (const y of [0.45, 0.95]) { for (const z of [-D2, D2]) K.M(K.box(W2 * 2, 0.08, 0.06), rail, 0, y, z, g); for (const x of [-W2, W2]) K.M(K.box(0.06, 0.08, D2 * 2), rail, x, y, 0, g); }
            const kind = herd === 'cow' && hash(k, 26) < 0.4 ? 'sheep' : herd, n = 3 + Math.floor(hash(k, 27) * 4), an = [];
            for (let i = 0; i < n; i++) { const a = F.animal(kind); a.position.set((hash(k, 30 + i) - 0.5) * W2 * 1.4, 0, (hash(k, 50 + i) - 0.5) * D2 * 1.4); a.rotation.y = hash(k, 70 + i) * TAU; a.userData.ph = hash(k, 90 + i) * 10; g.add(a); an.push(a); }
            place(g, p.s, p.side * (hw() + 10 + D2 + hash(k, 28) * 10)); g.userData.an = an; root.add(g); return g; }, (o) => root.remove(o));
        for (const o of (slots.get('paddock') || new Map()).values()) if (o) for (const a of o.userData.an) { const u = a.userData; u.head.rotation.x = 0.5 + Math.sin(S.t * 1.3 + u.ph) * 0.35; }

        // ---- now and then a deer or a fox crosses the road ahead
        if (!crosser.o && (crosser.next -= dt) < 0 && c.v > 8 && S.s + 120 < len) { const kind = region === 'snow' ? 'reindeer' : hash(Math.floor(S.t), 3) < 0.6 ? 'deer' : 'fox'; crosser.o = F.animal(kind); root.add(crosser.o); crosser.kind = kind; crosser.t = 0; crosser.s = S.s + 75 + c.v * 1.2; crosser.from = Math.random() < 0.5 ? -1 : 1; crosser.next = 70 + Math.random() * 80; }
        if (crosser.o) { const sp = crosser.kind === 'fox' ? 5 : 7.5, w = hw() + 14, lat = crosser.from * (w - crosser.t * sp); crosser.t += dt; place(crosser.o, crosser.s, lat, 0, -crosser.from * Math.PI / 2);
          crosser.o.userData.body.position.y = crosser.o.userData.body.position.y * 0 + (crosser.kind === 'fox' ? 0.3 : 0.75) + Math.abs(Math.sin(crosser.t * 9)) * 0.12;
          if (crosser.t * sp > w * 2 || crosser.s < S.s - 30) { root.remove(crosser.o); crosser.o = null; } }

        // ---- marshals with radios, and their yellow flags after a crash
        const crash = S.t - S.crashAt < 22;
        along('marshal', 340, 120, 300, (k) => hash(k, 31) < 0.65 && k > 0 ? { s: k * 340 + hash(k, 32) * 60, side: hash(k, 33) < 0.5 ? -1 : 1 } : null,
          (p, k) => { const m = F.person(0xff6a13, 0x1e2430, { seed: k }); K.M(K.box(0.08, 0.16, 0.05), K.mat(0x111111), 0.3, 1.5, 0.08, m); // radio
            const flag = new K.Group(); flag.position.set(-0.3, 1.0, 0.1); m.add(flag); K.M(K.box(0.03, 1.1, 0.03), K.mat(0x888888), 0, 0.55, 0, flag); K.M(K.box(0.02, 0.5, 0.7), K.basic(0xffd400, { side: 2 }), 0, 0.85, 0.36, flag);
            m.userData.flag = flag; m.userData.s = p.s; place(m, p.s, p.side * (hw() + 3.5), 0, p.side > 0 ? -Math.PI / 2 : Math.PI / 2); root.add(m); return m; }, (o) => root.remove(o));
        for (const m of (slots.get('marshal') || new Map()).values()) { if (!m) continue; const u = m.userData, wave = crash && Math.abs(u.s - S.crashS) < 400;
          u.flag.rotation.z = wave ? -2.2 + Math.sin(S.t * 9) * 0.6 : 0.1; u.armR.rotation.z = wave ? 2.6 + Math.sin(S.t * 9) * 0.4 : 0; u.flag.position.y = wave ? 1.45 : 1.0; }

        // ---- photographers crouched on the outside of corners, with flashes
        along('photo', 160, 80, 260, (k) => { const s = k * 160 + 40, t = turnAt(s); return Math.abs(t) > 0.35 && hash(k, 41) < 0.75 ? { s, side: t > 0 ? 1 : -1 } : null; },
          (p, k) => { const m = F.person([0x2a5a8a, 0x4a4a4a, 0x8a2a2a, 0x2a6a3a][k % 4], 0x2b3242, { seed: k + 1 }); m.userData.body.position.y = 0.85; m.scale.y = 0.7;
            K.M(K.box(0.18, 0.14, 0.2), K.mat(0x111111), 0, 1.18, 0.2, m); const fl = K.M(K.box(0.12, 0.06, 0.02), K.basic(0xffffff, { transparent: true, opacity: 0 }), 0, 1.3, 0.32, m);
            m.userData.fl = fl; m.userData.s = p.s; place(m, p.s, p.side * (hw() + 4.5 + hash(k, 42) * 3), 0, p.side > 0 ? -Math.PI / 2 : Math.PI / 2); root.add(m); return m; }, (o) => root.remove(o));
        for (const m of (slots.get('photo') || new Map()).values()) { if (!m) continue; const d = Math.abs(m.userData.s - S.s), on = d < 30 && ((S.t * 3.1 + m.id) % 1) < 0.12; m.userData.fl.material.opacity = on ? 1 : 0; m.userData.fl.scale.setScalar(on ? 4 : 1); m.lookAt(c.x, m.position.y, c.z); }

        // ---- hay bales: protection on the outside of tight corners, and in the fields
        along('bales', 140, 80, 260, (k) => { const s = k * 140 + 70, t = turnAt(s); return Math.abs(t) > 0.55 && region !== 'snow' && region !== 'desert' ? { s, side: t > 0 ? 1 : -1, n: 3 + (k % 3) } : (hash(k, 51) < 0.18 && region === 'farm' ? { s, side: hash(k, 52) < 0.5 ? -1 : 1, field: true, n: 4 + (k % 4) } : null); },
          (p, k) => { const g = new K.Group(), m = K.mat(0xd8b860, 0.95);
            for (let i = 0; i < p.n; i++) { if (p.field) { const b = K.M(K.cyl(0.75, 0.75, 1.2, 14), hash(k, 60 + i) < 0.5 ? m : K.mat(0xe8e8e4, 0.6), (hash(k, 61 + i) - 0.5) * 22, 0.75, (hash(k, 62 + i) - 0.5) * 14, g); b.rotation.z = Math.PI / 2; b.rotation.y = hash(k, 63 + i) * 3; }
              else { K.M(K.box(1.1, 0.5, 0.55), m, 0, 0.25 + Math.floor(i / 3) * 0.5, (i % 3 - 1) * 1.15 + (Math.floor(i / 3) ? 0.55 : 0), g); } }
            place(g, p.s, p.side * (p.field ? hw() + 25 : hw() + 1.8)); root.add(g); return g; }, (o) => root.remove(o));

        // ---- chevron boards before tight corners, pointing the way
        along('chevron', 70, 60, 240, (k) => { const s = k * 70 + 20, t = turnAt(s + 25); return Math.abs(t) > 0.6 && (k % 2 === 0 || Math.abs(t) > 0.9) ? { s, side: t > 0 ? 1 : -1 } : null; },
          (p, k) => { const g = new K.Group(), dirSign = p.side, n = 3, board = K.mat(0xffd21f, 0.6), black = K.basic(0x111111, { side: 2 });
            K.M(K.box(0.08, 1.0, 0.08), K.mat(0x555555), -0.7, 0.5, 0, g); K.M(K.box(0.08, 1.0, 0.08), K.mat(0x555555), 0.7, 0.5, 0, g); K.M(K.box(1.8, 0.62, 0.04), board, 0, 1.25, 0, g);
            for (let i = 0; i < n; i++) for (const zf of [0.035, -0.035]) { const x = (i - 1) * 0.55 * dirSign, ch = K.M(K.flat([0, 0, 0.2 * dirSign, 0.27, 0.36 * dirSign, 0.27, 0.16 * dirSign, 0, 0.36 * dirSign, -0.27, 0.2 * dirSign, -0.27]), black, x - 0.1 * dirSign, 1.25, zf, g); ch.rotation.x = Math.PI / 2; }
            place(g, p.s, p.side * (hw() + 2.2), 0, Math.PI); root.add(g); return g; }, (o) => root.remove(o));

        // ---- puddles on the road that splash as the car goes through
        const wetP = o.wet ? 0.5 : region === 'desert' || region === 'snow' ? 0 : 0.14;
        along('puddle', 60, 40, 200, (k) => hash(k, 71) < wetP && k > 1 ? { s: k * 60 + hash(k, 72) * 40, lat: (hash(k, 73) - 0.5) * hw() * 1.2, r: 0.8 + hash(k, 74) * 1.4 } : null,
          (p, k) => { const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = p.r * (0.75 + hash(k, 80 + i) * 0.4); pts.push(Math.cos(a) * r * 1.4, Math.sin(a) * r); }
            const m = K.M(K.flat(pts), K.basic(o.night > 0.5 ? 0x1a2028 : 0x7c8ea0, { transparent: true, opacity: 0.55, depthWrite: false })); place(m, p.s, p.lat, S.opts.roadLift ?? 0.14); m.userData = { s: p.s, lat: p.lat, r: p.r, wet: 0 }; root.add(m); return m; }, (o) => root.remove(o));
        for (const m of (slots.get('puddle') || new Map()).values()) { if (!m) continue; const d = Math.hypot(m.position.x - c.x, m.position.z - c.z); if (d < m.userData.r * 1.4 + 0.8 && c.v > 4 && !c.air) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU; emit(Math.random() < 0.3 ? 'mud' : 'water', c.x + Math.cos(a), c.y + 0.1, c.z + Math.sin(a), Math.cos(a) * (2 + c.v * 0.12) + fx * c.v * 0.3, 2 + Math.random() * c.v * 0.12, Math.sin(a) * (2 + c.v * 0.12) + fz * c.v * 0.3, 0.6 + Math.random() * 0.4); } }

        // ---- brake discs that glow after hard braking from speed
        if (acc > 5 && c.v > 10) heat = Math.min(1, heat + dt * acc * 0.012); else heat = Math.max(0, heat - dt * 0.12);
        const Lc = (c.L || 4) * 0.36, Wc = (c.W || 1.8) * 0.5 - 0.12, rx = -fz, rz = fx;
        glow.forEach((d, i) => { const fz2 = i < 2 ? Lc : -Lc * 0.95, sx = i % 2 ? 1 : -1; d.position.set(c.x + fx * fz2 + rx * Wc * sx, c.y + 0.12, c.z + fz * fz2 + rz * Wc * sx); d.rotation.set(0, c.yaw, Math.PI / 2); d.material.opacity = (o.hidden || []).includes('brakes') ? 0 : heat * (i < 2 ? 0.95 : 0.6); d.visible = heat > 0.03; });

        // ---- lightning in a storm
        bolt.visible = false;
        if (o.storm && (lightningNext -= dt) < 0) { lightningNext = 7 + Math.random() * 14; const a = c.yaw + (Math.random() - 0.5) * 2, r = 250 + Math.random() * 400, bx = c.x + Math.sin(a) * r, bz = c.z + Math.cos(a) * r, by = c.y;
          let x = 0, y = 26 * 4.5; bolt.children.forEach((seg, i) => { const nx = x + (Math.random() - 0.5) * 22; seg.position.set((x + nx) / 2, y - 13, 0); seg.rotation.z = Math.atan2(nx - x, 26); x = nx; y -= 24; });
          bolt.position.set(bx, by, bz); bolt.rotation.y = Math.random() * TAU; bolt.visible = true; bolt.userData.t = 0.25; flash(o.night > 0.5 ? 0.75 : 0.4); thunder(r / 340, cl(600 / r, 0.3, 1.6)); }
        if (bolt.userData.t > 0) { bolt.userData.t -= dt; bolt.visible = bolt.userData.t > 0; }

        stepParts(dt);
      },
    };
    return L;
  }
  G.RallyLife = { create, polyRoad, kit };
})(typeof globalThis !== 'undefined' ? globalThis : window);
