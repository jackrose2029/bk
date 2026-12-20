// AllTurfRally bridge, part 2: lets the combined menu drive this engine, and adds the parts all three engines share:
// steady frame rate, sharper picture while paused, tyre tracks that stay from run to run, and recovery after a graphics crash.
// Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const A = G.ATR, Kit = G.RallyKit, E = A.engine, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  // ------------------------------------------------------------------ catch the engine's menu host
  const M0 = Kit.Menu;
  Kit.Menu = class extends M0 { constructor(h) { super(h); A.host = h; A.menu = this; } home(a, title) { if (A.embedded && a === 'race' && A.home('setup')) return; return super.home(a, title); } };
  // pictures of vehicles whose shape is still loading are drawn again once it has arrived
  Kit.onGuest = (id) => { const t = A.host && A.host.thumbs; if (t) { t.forget(id); const r = document.querySelectorAll(`canvas[data-veh="${id}"]`); r.forEach((c) => t.draw(c)); } const vp = E === 'w' && G.WRC && G.WRC.vehPics; if (vp) { delete vp.models[id]; document.querySelectorAll(`canvas[data-vid="${id}"]`).forEach((c) => vp.draw(c)); } };

  // ------------------------------------------------------------------ the same handful of questions, asked of three engines
  const S = () => G.__game, U = () => G.__ui, W = () => G.WRC, O = () => G.__turfburner;
  const X = {
    s: {
      up: () => U() && S(), race: (Q) => A.host.race(Q), fly: (Q, b) => A.host.fly(Q, b), credits: (v) => { const s = U().save(); if (v != null) { s.credits = v; U().persist(); } return s.credits; },
      go: { garage: (id) => U().garage('perf', U().title, id), champ: () => U().champHome(), options: () => U().options(U().title), crew: () => U().crewSelect(U().title), daily: () => U().daily(), unch: () => U().uncharted(), teach: () => U().tutorial(), help: () => U().help() },
      set: (c) => { const g = S().settings; for (const k of ['units', 'volume', 'voice', 'rumble', 'brightness', 'fpsCap', 'showFps']) if (c[k] != null) g[k] = c[k]; g.shake = c.shake ? g.shake || 1 : 0; if (c.q != null) g.quality = ['low', 'medium', 'high', 'ultra'][c.q] || 'auto'; S().input.rumbleOn = g.rumble !== false; S().applyVideo(); U().persist(); },
      get: () => { const g = S().settings; return { units: g.units, volume: g.volume, voice: !!g.voice, rumble: g.rumble !== false, brightness: g.brightness, fpsCap: g.fpsCap, showFps: !!g.showFps, shake: !!g.shake }; },
      canvas: () => S().canvas, renderer: () => S().renderer, camera: () => S().camera, T: () => G.ATR_T, scene: () => S().S && S().S.scene, draw: () => S().draw(),
      state: () => { const g = S(), v = g.st; return { live: g.state === 'racing' && !g.cfg.demo, paused: g.state === 'paused', counting: g.state === 'countdown', x: v && v.x, y: v && v.y, z: v && v.z, yaw: v && v.yaw, air: v && v.air, v: v && Math.abs(v.vf), W: g.cfg && g.cfg.veh ? g.cfg.veh.W : 1, L: 1.6 }; }, ground: (x, z) => S().tr.gridH(x, z), driving: () => S().S && ['racing', 'countdown', 'paused', 'finished', 'photo'].includes(S().state) && !S().cfg.demo, surf: () => S().st.surf, vid: () => S().cfg.veh.id, map: () => S().cfg && S().cfg.stage && S().cfg.stage.id !== 'rnd' && S().cfg.stage.id.replace(/R$/, ''),
    },
    w: {
      up: () => W(), race: (Q) => A.host.race(Q), fly: (Q, b) => A.host.fly(Q, b), credits: (v) => { const s = W().save; if (v != null) { s.credits = v; W().persist(); } return s.credits; },
      go: { garage: (id) => { const g = W(); if (id) g.save.vehicle = g.pick.veh = id; g.ui.act_garage(); }, champ: () => W().ui.act_champ(), options: () => W().ui.act_settings(), crew: () => W().ui.act_crew(), records: () => W().ui.act_records(), teach: () => W().tutorial(), help: () => W().ui.act_help() },
      set: (c) => { const g = W().settings; for (const k of ['units', 'voice', 'rumble', 'brightness', 'fpsCap', 'showFps', 'shake']) if (c[k] != null) g[k] = c[k]; if (c.volume != null) g.volume = Math.round(c.volume * 5) / 5; if (c.q != null) g.quality = ['low', 'medium', 'high', 'ultra'][c.q]; W().applySettings(); W().persist(); },
      get: () => { const g = W().settings; return { units: g.units, volume: g.volume, voice: !!g.voice, rumble: g.rumble !== false, brightness: g.brightness, fpsCap: g.fpsCap, showFps: !!g.showFps, shake: !!g.shake }; },
      canvas: () => W().canvas, renderer: () => W().renderer, camera: () => W().camera, T: () => G.THREE, scene: () => W().scene, draw: () => W().post.render(W().scene, W().camera), resize: () => W().resize(),
      state: () => { const g = W(), s = g.session, c = s && s.car; return { live: !!s && s.mode !== 'attract' && s.phase === 'run' && !g.paused, paused: !!s && !!g.paused, counting: !!s && s.phase === 'countdown', x: c && c.x, y: c && c.y, z: c && c.z, yaw: c && c.yaw, air: c && c.air > 0, v: c && c.speed, W: s ? s.veh.tr : 1, L: s ? s.veh.wb : 1.6 }; }, ground: (x, z) => W().session.st.terrain.heightAt(x, z), driving: () => { const g = W(), s = g.session; return s && s.mode !== 'attract' && !s.replay && !s.fly && !g.showroom && s.phase !== 'intro'; }, surf: () => { const g = W(); return g.kit.SURFACES[g.session.car.wheelSurf[2]].name; }, vid: () => W().session.veh.id, map: () => { const s = W().session; return s && s.st.course.src ? s.st.course.src.id : s && s.st.course.id; },
    },
    o: {
      up: () => O(), race: (Q) => A.host.race(Q), fly: (Q, b) => A.host.fly(Q, b), credits: (v) => { const p = O().profile; if (v != null) { p.credits = v; O().save(); } return p.credits; },
      go: { garage: (id) => { if (id) A.host.tune(id, null); else O().menu.go('garage'); }, champ: () => O().menu.go('champ'), options: () => O().menu.go('settings'), crew: () => O().menu.go('crew'), teach: () => O().tutorial(), help: () => O().menu.go('about') },
      set: (c) => { const g = O().settings; for (const k of ['units', 'volume', 'voice', 'brightness', 'fpsCap', 'showFps']) if (c[k] != null) g[k] = c[k]; g.shake = c.shake ? g.shake || 1 : 0; if (c.q != null) { g.quality = [0, 1, 2, 2][c.q]; g.glow = c.q >= 2; } O().applyVideo(); O().audio.applySettings(g); O().save(); },
      get: () => { const g = O().settings; return { units: g.units, volume: g.volume, voice: !!g.voice, brightness: g.brightness, fpsCap: g.fpsCap, showFps: !!g.showFps, shake: !!g.shake }; },
      canvas: () => O().canvas, renderer: () => O().renderer, camera: () => O().camera, T: () => G.ATR_T, scene: () => O().scene, draw: () => O().race.render(), resize: () => O().resize(),
      state: () => { const r = O().race, p = r && r.vehicle.phys; return { live: !!r && r.state === 'racing' && !r.paused, paused: !!r && !!r.paused, counting: !!r && r.state === 'countdown', x: p && p.x, y: p && p.y, z: p && p.z, yaw: p && p.yaw, air: p && p.air, v: p && p.speed(), W: r ? r.vehicle.spec.width * 0.85 : 1, L: r ? r.vehicle.spec.wheelbase : 1.6 }; }, ground: (x, z) => O().race.stage.terrain.heightAt(x, z), driving: () => O().race && !O().flying, surf: () => { const q = O().race.vehicle.phys.gq; return q && q.surface && q.surface.name || O().race.stage.surface.name; }, vid: () => O().race.vehicle.spec.id, map: () => { const r = O().race, d = r && r.cfg.stageDef; return d && d.id.replace(/-r$/, ''); },
    },
  }[E]; A.X = X;

  // ------------------------------------------------------------------ talking to the combined menu
  const pick = () => { const q = A.host && A.host.state; return q ? { veh: q.veh, map: q.map, rev: !!q.rev } : null; };
  A.sendHome = (where) => { tracks.keep(); let common = null, credits = null; try { common = X.get(); credits = X.credits(); } catch (e) { /* keep what the menu has */ } A.post({ t: 'home', where, common, credits, pick: pick() }); };
  A.start = () => { if (A.embedded) hookCanvas(); A.post({ t: 'ready' }); };
  const apply = (m) => { if (m.credits != null) X.credits(m.credits); if (m.common) X.set(m.common); A.opt = m.opt || {}; };
  let nonce = null;
  G.addEventListener('message', async (e) => { const m = e.data; if (e.source !== G.parent || !m || !m.atr || !A.embedded) return; if (m.t === 'ping') { if (A.booted && X.up()) A.post({ t: 'ready' }); return; }
    if (m.t === 'do') { if (m.nonce === nonce) return; nonce = m.nonce; A.leaving = false; A.job = m;
      try { apply(m); if (m.Q && m.Q.veh) await Kit.guestLoad(m.Q.veh); if (m.id) await Kit.guestLoad(m.id); A.idle = false; try { if (E === 's') S().audio.init(); else if (E === 'w') W().audio.init(); else O().audio.ensure(); } catch (x) { /* sound starts with the first key instead */ } G.dispatchEvent(new Event('resize')); G.focus();
        if (m.what === 'race' || m.what === 'fly') { const Q = Object.assign({}, m.Q); if (Q.tyre != null && A.host.extraActs) { try { const x = A.host.extraActs(Q, () => {}); if (x.tyre) x.tyre(Q.tyre); } catch (x) { /* the engine's own choice stands */ } } Object.assign(A.host.state, Q); if (A.host.save) A.host.save(); if (m.what === 'race') X.race(Q); else X.fly(Q, () => A.home('setup')); }
        else { const f = X.go[m.what]; if (f) f(m.id); else A.home(); }
        A.post({ t: 'began', what: m.what }); tracks.begin(); gpu.ask(); } catch (x) { console.error(x); A.post({ t: 'fail', msg: String(x && x.message || x) }); } } });
  if (!A.embedded) G.addEventListener('load', () => setTimeout(hookCanvas, 500));

  // ------------------------------------------------------------------ graphics: crash recovery, frame-time control, paused refinement
  let gl = null, ext = null, hooked = false, rs = 1, baseRatio = 1, setR = null;
  function hookCanvas() {
    if (hooked || !X.up()) return; hooked = true; const c = X.canvas(); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); A.idle = true; A.post({ t: 'lost', gpu: !!gpu.asked }); });
    gl = c.getContext('webgl2'); ext = gl && gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (E === 's') return; // StreetIllegalRally already trades resolution for frame rate itself
    const r = X.renderer(); baseRatio = r.getPixelRatio(); setR = r.setPixelRatio.bind(r); r.setPixelRatio = (v) => { baseRatio = v; setR(v * rs); };
  }
  // Holds the target frame rate by its slow frames, not its average: the graphics card's own clock steers the resolution.
  const gov = { q: [], busy: null, gpu: [], gap: [], cpu: [], last: 0, hold: 0, n: 0 };
  A.before = (t) => { gov.c0 = performance.now(); if (t !== gov.last) { if (gov.last) gov.gap.push(t - gov.last); gov.last = t; gov.n++; } if (ext && !gov.busy && gov.n % 6 === 0) { gov.busy = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, gov.busy); } };
  A.after = (t) => { gov.cpu.push(performance.now() - gov.c0); if (gov.busy) { gl.endQuery(ext.TIME_ELAPSED_EXT); gov.q.push(gov.busy); gov.busy = null; } };
  const p95 = (l) => l.slice().sort((a, b) => a - b)[Math.floor(l.length * 0.95)] || 0;
  setInterval(() => { // once a second
    while (gov.q.length) { const q = gov.q[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (ms > 0.3) gov.gpu.push(ms); } gl.deleteQuery(q); gov.q.shift(); }
    const gap = p95(gov.gap), gpu = p95(gov.gpu), cpu = p95(gov.cpu), n = gov.gap.length; gov.gap = []; gov.cpu = []; if (gov.gpu.length > 12) gov.gpu = gov.gpu.slice(-6); A.stats = { gap, gpu, cpu, rs };
    if (!setR || !A.opt || A.opt.steady === false || n < 12 || !X.state().live || (gov.hold -= 1) > 0) return; const cap = X.get().fpsCap, goal = cap ? 1000 / cap : 16.7; let want = rs;
    if (gpu) { if (gpu > goal * 0.92 || gap > goal * 1.6 && gpu > goal * 0.7) want = rs * Math.sqrt(goal * 0.8 / gpu); else if (gpu < goal * 0.55 && gap < goal * 1.35) want = rs * 1.12; }
    else if (gap > goal * 1.5 && cpu < gap * 0.6) want = rs * 0.88; else if (gap < goal * 1.2) want = rs + 0.06;
    want = Math.round(cl(want, 0.5, 1) * 20) / 20; if (Math.abs(want - rs) >= 0.05) { gov.hold = want > rs ? 6 : 2; rs = want; setR(baseRatio * rs); X.resize(); }
  }, 1000);
  // While paused the picture is drawn again and again with tiny camera offsets and averaged, which removes jagged edges.
  let over = null, refN = 0, refKey = ''; const REF = 16;
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const refine = () => { A.raf0(refine); if (A.idle || !hooked) return; let st; try { st = X.state(); } catch (e) { return; } const on = st.paused && (!A.opt || A.opt.refine !== false), cam = X.camera(), c = X.canvas();
    if (!on) { if (over && (over.style.display !== 'none' || over.dataset.use)) { over.style.display = 'none'; delete over.dataset.use; cam.clearViewOffset(); } refN = 0; return; }
    const key = c.width + 'x' + c.height + ':' + cam.fov.toFixed(2) + cam.matrixWorld.elements.map((v) => v.toFixed(3)).join(); if (key !== refKey) { refKey = key; refN = 0; if (over) delete over.dataset.use; } if (refN >= REF) return;
    if (!over) { over = document.createElement('canvas'); over.id = 'atr-sharp'; over.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0'; c.insertAdjacentElement('afterend', over); }
    if (!refN) { over.width = c.width; over.height = c.height; } try { cam.setViewOffset(c.width, c.height, halton(refN + 1, 2) - 0.5, halton(refN + 1, 3) - 0.5, c.width, c.height); X.draw(); const g = over.getContext('2d'); g.globalAlpha = 1 / (refN + 1); g.drawImage(c, 0, 0); cam.clearViewOffset(); refN++; if (refN > 2) { if (gpu.on && gpu.L && !gpu.L.dead && gpu.picture) { over.dataset.use = '1'; gpu.put(over, 0); } else over.style.display = 'block'; } } catch (e) { refN = REF; cam.clearViewOffset(); } };
  A.raf0(refine);

  // ------------------------------------------------------------------ the WebGPU layer (gpu.js): fed once for every picture the engine draws
  const DIMS = {}; const dims = (id) => { if (DIMS[id]) return DIMS[id]; const q = Kit.guestById[E + '_' + id] || Kit.guestById[id] || Kit.CLASSIC_LIST.all.find((s) => s.id === id) || Kit.HEAVY_LIST.find((s) => s.id === id); return DIMS[id] = q ? [q.W, q.L, Math.max(0.5, q.small ? q.H * 0.8 : q.H)] : [1.3, 2.4, 1.5]; }; A.dims = dims;
  const COL = { stone: [0.55, 0.47, 0.36], mud: [0.3, 0.22, 0.15], sand: [0.8, 0.7, 0.5], snow: [0.92, 0.94, 0.97], ice: [0.85, 0.92, 0.97], grass: [0.35, 0.5, 0.2], water: [0.85, 0.9, 0.95], hard: [0.4, 0.4, 0.4] };
  const gpu = { L: null, asked: false, drew: 0, t: 0, slow: 0, picture: true, on: false,
    ask() { if (this.asked || !A.Gpu || !A.opt || A.opt.gpu === false) return; this.asked = true; A.Gpu.make(X.canvas(), { force: A.opt.gpu === 'force' }).then((L) => { this.L = L; }); },
    put(source, dt) { let st; const L = this.L; if (!L || L.dead) return; let on = false; try { on = !!X.driving(); if (on) st = X.state(); } catch (e) { on = false; } if (!on || !Number.isFinite(st.x)) { if (this.on) { L.clear(); this.on = false; } return; } const sc = X.scene(); if (sc !== this.sc) { this.sc = sc; L.clear(); } this.on = true; const surf = X.surf();
      L.frame({ st, cam: X.camera(), ground: X.ground, surf, col: COL[A.gpuKind(surf)], dim: dims(X.vid()), dt, paused: !!st.paused || dt === 0, source, picture: this.picture }); if (A.opt.gpu !== 'force') { this.slow += ((L.ms > 7 ? 1 : 0) - this.slow) * 0.02; if (this.slow > 0.6 && this.picture) { this.picture = false; this.slow = 0; } } } };
  // ------------------------------------------------------------------ film looks (Lemo-Opuscar, kit/looks.js): off unless chosen in Settings
  const looked = () => { const L = G.OpuscarLooks; if (!L || !hooked || A.idle) return; const id = A.opt && A.opt.look || null; if (id !== L.id) L.set(id); if (!L.id) return; let on = false; try { on = !!X.driving(); } catch (e) { on = false; } if (!on) { L.hide(); return; } const g = document.getElementById('atr-gpu'); L.frame(X.canvas(), { after: g || X.canvas() }); };
  A.gpu = gpu; const b0 = A.before, a0 = A.after; A.before = (t) => { b0(t); if (gpu.L && hooked) gpu.f0 = X.renderer().info.render.frame; }; A.after = (t) => { a0(t); looked(); if (gpu.L && hooked && !A.idle && X.renderer().info.render.frame !== gpu.f0 && !(over && over.dataset.use)) { const dt = gpu.t ? (t - gpu.t) / 1000 : 0; gpu.t = t; gpu.put(null, dt); } };

  // ------------------------------------------------------------------ tyre tracks that stay: each road remembers your last eight runs and the line darkens where you always drive
  const db = () => new Promise((ok, no) => { const q = indexedDB.open('all-turf-rally', 1); q.onupgradeneeded = () => { for (const s of ['tracks', 'saves']) if (!q.result.objectStoreNames.contains(s)) q.result.createObjectStore(s); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); A.db = db;
  const idb = async (store, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => { ok(r && r.result); d.close(); }; t.onerror = () => { no(t.error); d.close(); }; }); };
  const tracks = { path: [], mesh: null, key: null, scene: null,
    begin() { this.path = []; this.key = null; this.scene = null; this.mesh = null; },
    async show(scene, key) { if (A.opt && A.opt.tracks === false) return; let runs; try { runs = await idb('tracks', 'readonly', (s) => s.get(key)); } catch (e) { return; } if (!runs || !runs.length || this.scene !== scene) return; const T = X.T(), P = [], I = [], C = [], H = (x, z) => X.ground(x, z) + 0.06;
      for (const run of runs) { const d = run.p, w = run.w || 0.17; let px = null; for (let i = 0; i < d.length; i += 3) { const x = d[i], z = d[i + 1], yaw = d[i + 2]; if (x !== x) { px = null; continue; } const rx = Math.cos(yaw), rz = -Math.sin(yaw), half = run.W / 2, row = []; for (const s of [-1, 1]) for (const e of [-1, 1]) { const o = s * half + e * w / 2, X1 = x + rx * o, Z1 = z + rz * o; row.push(P.length / 3); P.push(X1, H(X1, Z1), Z1); C.push(0.05, 0.04, 0.03, 0.22); } if (px) { I.push(px[0], row[0], px[1], px[1], row[0], row[1], px[2], row[2], px[3], px[3], row[2], row[3]); } px = row; } }
      if (!I.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(P), 3)); g.setAttribute('color', new T.BufferAttribute(Float32Array.from(C), 4)); g.setIndex(new T.BufferAttribute(P.length / 3 > 65535 ? Uint32Array.from(I) : Uint16Array.from(I), 1)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.frustumCulled = false; m.renderOrder = 1; m.name = 'atr-tracks'; scene.add(m); this.mesh = m; this.runs = runs.length; },
    tick() { if (A.idle) return; let st, sc; try { st = X.state(); sc = X.scene(); } catch (e) { return; } if (!sc) return; if (sc !== this.scene && (st.live || st.counting)) { this.keep(); this.scene = sc; this.mesh = null; this.path = []; this.W = st.W; let k = null; try { k = X.map(); } catch (e) { /* none */ } this.key = k && E + ':' + k; if (this.key) this.show(sc, this.key); }
      if (!st.live || !this.key) return; const p = this.path, n = p.length; if (st.air) { if (n && p[n - 3] === p[n - 3]) p.push(NaN, NaN, NaN); return; } if (n && p[n - 3] === p[n - 3]) { const d = Math.hypot(p[n - 3] - st.x, p[n - 2] - st.z); if (d < 1.6) return; if (d > 9) p.push(NaN, NaN, NaN); } p.push(st.x, st.z, st.yaw); if (p.length > 24000) p.length = 24000; },
    keep() { const key = this.key, p = this.path; this.path = []; if (!key || p.length < 150) return; const run = { p: Float32Array.from(p), W: +(this.W || 1).toFixed(2), w: 0.17 }; if (A.embedded) { A.post({ t: 'run', key, run }); return; } /* this page is about to close: the menu saves it */ idb('tracks', 'readwrite', (s) => { const r = s.get(key); r.onsuccess = () => s.put([...(r.result || []), run].slice(-8), key); return r; }).catch(() => {}); } };
  A.tracks = tracks; setInterval(() => tracks.tick(), 50); G.addEventListener('pagehide', () => tracks.keep());
})(window);
