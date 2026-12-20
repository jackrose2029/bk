// AllTurfRally games on their own: the TV drone (seen from every view, and a view through its camera), a quick way back to
// the first view, and Reset all to default. Loaded after viewpanel.js. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  // integrated Intel graphics (HD, UHD, older Iris): the first time, start on the lightest settings, with fewer roadside extras
  const gpuName = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
  const weak = /Intel/i.test(gpuName) && !/Arc|Iris\(R\) Xe|Iris Xe/i.test(gpuName) || /Mali|Adreno [1-5]|PowerVR/i.test(gpuName);
  G.ATR_WEAK = weak;
  try { const key = { s: 'atr.street', o: 'atr.offcourse', w: G.ATR_WILD ? 'atr.wild' : 'atr.turfwar' }[G.ATR_ENGINE];
    if (weak && key && !localStorage.getItem(key + '.weakSet')) { localStorage.setItem(key + '.weakSet', '1'); const sv = JSON.parse(localStorage.getItem(key) || '{}') || {}; sv.settings = sv.settings || {}; if (G.ATR_ENGINE === 's' && !sv.v) sv.v = 1;
      Object.assign(sv.settings, { s: { quality: 'low', autoTier: 'low', perfV3: true, shadows: false, glow: false }, o: { quality: 0, shadows: 0, glow: false, scale: 0.85 }, w: { quality: 'low', shadows: false } }[G.ATR_ENGINE]); localStorage.setItem(key, JSON.stringify(sv)); } } catch (e) { /* storage blocked */ }
  const go = () => {
    const A = G.ATR, Kit = G.RallyKit, X = A && A.X, D = document; if (!X) return;
    const KEY = { s: 'atr.street', o: 'atr.offcourse', w: G.ATR_WILD ? 'atr.wild' : 'atr.turfwar' }[A.engine];
    const live = () => { try { const st = X.state(); return !!X.driving() && (st.live || st.counting || st.paused); } catch (e) { return false; } };

    // ---------------- the TV drone
    const DRONE = { n: 'TV drone, its own camera', g: 'Drone', t: 'drone', id: 'tv-drone-its-own-camera' };
    if (Kit.VIEWS && !Kit.viewById[DRONE.id]) { Kit.VIEWS.push(DRONE); Kit.viewById[DRONE.id] = DRONE; }
    let drone = null, droneT = 0, last = 0;
    const isDroneView = () => { try { return !!Kit.view && Kit.view.t === 'drone' && A.views && A.views.now() === 'x:' + DRONE.id; } catch (e) { return false; } };
    const cam0 = Kit.camera;
    Kit.camera = (name, cam, s, dt, ground, road) => {
      if (Kit.view && Kit.view.t === 'drone' && (name === 'From the views list' || name === Kit.view.n) && drone) return drone.view(cam, { x: s.x, y: s.y, z: s.z, yaw: s.yaw });
      return cam0(name, cam, s, dt, ground, road);
    };
    const fly = (t) => {
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      let on = false, st = null, sc = null;
      try { on = live(); if (on) { st = X.state(); sc = X.scene(); } } catch (e) { on = false; }
      if (!on || !sc || !G.RallyDrone || !Number.isFinite(st.x)) { if (drone) drone.group.visible = false; return; }
      try {
        if (!drone) drone = G.RallyDrone.create(X.T(), sc);
        drone.attach(sc);
        if (!st.paused) drone.update(dt, { x: st.x, y: Number.isFinite(st.y) ? st.y : X.ground(st.x, st.z), z: st.z, yaw: st.yaw }, (x, z) => { try { return X.ground(x, z); } catch (e) { return NaN; } });
        drone.group.visible = !isDroneView();
      } catch (e) { if (++droneT > 3) drone = null; }
    };
    const b0 = A.before; A.before = (t) => { if (b0) b0(t); fly(t); };

    // ---------------- the world around the stage (rallylife.js): birds, animals, marshals, the media helicopter and more
    let warmN = 0, life = null, lifeScene = null, roadSrc = null, road = null, lifeLast = 0, hud = { t: 0, wet: false, storm: false, night: 0 };
    const findPath = (root, depth = 3, seen = new Set()) => { if (!root || typeof root !== 'object' || seen.has(root) || depth < 0) return null; seen.add(root);
      if (root.px && root.pz && root.px.length > 10 && root.px.length === root.pz.length) return root;
      for (const k of Object.keys(root)) { let v; try { v = root[k]; } catch (e) { continue; } if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !Array.isArray(v) && !(v.isObject3D || v.isMaterial || v.isBufferGeometry)) { const r = findPath(v, depth - 1, seen); if (r) return r; } }
      return null; };
    const roadNow = () => { try {
        if (A.engine === 'w') { const st = G.WRC.session && G.WRC.session.st; if (!st) return null; if (st === roadSrc) return road; roadSrc = st;
          const p0 = findPath(st, 2); if (p0) road = G.RallyLife.polyRoad(p0.px, p0.pz, X.ground);
          else { const xs = [], zs = []; for (let s = 0; s < st.length - 1; s += 4) { const p = st.posAt(s, 0); xs.push(p.x); zs.push(p.z); } road = G.RallyLife.polyRoad(xs, zs, X.ground); }
          road.hw = st.hw || 3.6; return road; }
        const root = A.engine === 's' ? G.__game.tr : G.__turfburner.race; if (!root) return null; if (root === roadSrc) return road; roadSrc = root;
        const p = findPath(root, 3); if (!p) { road = null; return null; } road = G.RallyLife.polyRoad(p.px, p.pz, X.ground); road.hw = p.hw || p.halfW || 3.6; return road;
      } catch (e) { return null; } };
    let sunL = null, sunSc = null; const sunDir = (sc) => { if (sunSc !== sc) { sunSc = sc; sunL = null; sc.traverse((o) => { if (!sunL && o.isDirectionalLight) sunL = o; }); } if (!sunL) return null; const p = sunL.position, q = sunL.target ? sunL.target.position : { x: 0, y: 0, z: 0 }; return [p.x - q.x, p.y - q.y, p.z - q.z]; };
    const life2 = (t) => {
      const dt = lifeLast ? Math.min(0.1, (t - lifeLast) / 1000) : 0; lifeLast = t; if (!(dt > 0) || !G.RallyLife) return;
      let st = null, sc = null; try { if (live()) { st = X.state(); sc = X.scene(); } } catch (e) { st = null; }
      if (!st || !sc || !Number.isFinite(st.x)) { if (life) life.visible = false; return; }
      try {
        if (!life || lifeScene !== sc) { if (life) life.dispose(); life = G.RallyLife.create(X.T(), sc); lifeScene = sc; roadSrc = null; G.__rallyLife = life;
          try { const cam = X.camera(), e = cam.matrixWorld.elements; life.warm(cam.position.x - e[8] * 6, cam.position.y - e[9] * 6, cam.position.z - e[10] * 6); warmN = 4;
            const rr = X.renderer(); if (rr && rr.compile) rr.compile(sc, cam); /* every shader in the stage is built now, at the start, not the first time each thing comes into view */ } catch (e) { /* no camera yet */ } }
        if (warmN > 0 && --warmN === 0) life.unwarm(); // drawn for a few frames at the start, so its shaders are ready before they are needed
        const r = roadNow(); if (!r) { life.visible = false; return; } life.setRoad(r); life.visible = true;
        if ((hud.t -= dt) < 0) { hud.t = 5; const txt = (D.body.textContent || '').slice(0, 4000); /* textContent: no layout, so no hitch */ hud.wet = /rain|wet|storm|shower|drizzle/i.test(txt); hud.storm = /storm|thunder/i.test(txt); hud.night = /night/i.test(txt) ? 1 : 0; let sf = ''; try { sf = String(X.surf ? X.surf() : ''); } catch (e) { /* no surface */ }hud.surface = /tarmac|asphalt|paved|concrete|street/i.test(sf) ? "tarmac" : "gravel"; hud.region = /snow|ice/i.test(sf + txt.slice(0, 200)) ? 'snow' : /sand|desert|dune/i.test(sf) ? 'desert' : 'farm'; }
        if (!st.paused) life.update(dt, { x: st.x, y: Number.isFinite(st.y) ? st.y : X.ground(st.x, st.z), z: st.z, yaw: st.yaw, v: st.v || 0, air: !!st.air, L: st.L > 2.2 ? st.L : 4, W: st.W > 1.3 ? st.W : 1.8 },
          { hw: r.hw, wet: hud.wet, storm: hud.storm, night: hud.night, region: hud.region, surface: hud.surface, roadLift: 0.1, camera: X.camera(), sunDir: sunDir(sc), rearLights: A.engine !== 'w', forest: hud.region === 'farm', lite: weak });
        // out of bounds: well off the stage for a moment, or far off at once, and the game's own Recover puts the car back
        if (st.live && !st.paused && !st.air) { const ss = r.sync(st.x, st.z), p = r.at(ss, 0), off = Math.hypot(st.x - p[0], st.z - p[2]) - (r.hw || 3.6);
          if (off > 32 || (off > 15 && (oob += dt) > 1.6)) { oob = -2; for (const t of ['keydown', 'keyup']) D.dispatchEvent(new KeyboardEvent(t, { code: 'KeyR', key: 'r', bubbles: true })); say2('Off the stage: back on the road'); }
          else if (off <= 15 && oob > 0) oob = 0; else if (oob < 0) oob += dt; }
      } catch (e) { if (life) life.visible = false; }
    };
    let oob = 0, sayEl = null; const say2 = (t) => { if (!sayEl) { sayEl = D.createElement('div'); sayEl.style.cssText = 'position:fixed;left:50%;top:30%;transform:translateX(-50%);background:#0d1b2ee6;color:#fff;font:700 18px Archivo,system-ui,sans-serif;padding:9px 16px;z-index:61;pointer-events:none;transition:opacity .3s;opacity:0'; D.body.appendChild(sayEl); } sayEl.textContent = t; sayEl.style.opacity = 1; clearTimeout(sayEl._t); sayEl._t = setTimeout(() => { sayEl.style.opacity = 0; }, 1600); };
    const b2 = A.before; A.before = (t) => { if (b2) b2(t); life2(t); };

    // ---------------- back to the first view: 0 or Home, or hold Y on a controller
    const firstView = () => { try { if (!A.views || !live()) return; A.views.use(A.views.all()[0]); } catch (e) { /* not in a race */ } };
    G.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; if ((e.code === 'Digit0' || e.code === 'Numpad0' || e.code === 'Home') && live()) { firstView(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    let yT = 0, yDone = false, yLast = 0;
    const padPoll = (t) => { const dt = yLast ? (t - yLast) / 1000 : 0; yLast = t; let held = false; try { for (const p of navigator.getGamepads() || []) if (p && p.connected && p.buttons[3] && p.buttons[3].pressed) held = true; } catch (e) { /* no pads */ }
      if (held) { yT += dt; if (yT > 0.7 && !yDone) { yDone = true; firstView(); } } else { yT = 0; yDone = false; } };
    const b1 = A.before; A.before = (t) => { if (b1) b1(t); padPoll(t); };

    // ---------------- Reset all to default, on the menus
    const css = D.createElement('style');
    css.textContent = '#atr-reset{position:fixed;left:12px;bottom:12px;z-index:65;background:#0d1b2ecc;color:#fff;border:1px solid #fff6;font:600 13px Archivo,system-ui,sans-serif;padding:7px 12px;cursor:pointer;border-radius:3px}#atr-reset:hover,#atr-reset:focus-visible{background:#0d1b2e}';
    D.head.appendChild(css);
    const rb = D.createElement('button'); rb.id = 'atr-reset'; rb.textContent = 'Reset all to default'; rb.title = 'Put every setting back to how it was the first time the game opened';
    rb.onclick = () => {
      if (!confirm('Reset every setting to its default? Your vehicles, credits, records and championship are kept.')) return;
      try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') { s.settings = {}; delete s.camera; localStorage.setItem(KEY, JSON.stringify(s)); } } catch (e) { /* nothing saved yet */ }
      try { for (const k of Object.keys(localStorage)) if (/^(rally(kit)?\.|atr\.(look|views?|opt)|rk\.)/i.test(k)) localStorage.removeItem(k); } catch (e) { /* storage blocked */ }
      location.reload();
    };
    D.body.appendChild(rb);
    // ---------------- Light vehicles: every vehicle drawn as a stripped-down version (one piece per paint, tiny parts left out)
    const LITE_KEY = 'atr.liteCars'; let liteOn = false; try { liteOn = localStorage.getItem(LITE_KEY) === '1' || (G.ATR_WEAK && localStorage.getItem(LITE_KEY) === null); } catch (e) { /* off */ }
    const lb = D.createElement('button'); lb.id = 'atr-lite'; lb.title = 'Draw every vehicle as a stripped-down version that loads and draws much faster';
    const lbText = () => { lb.textContent = 'Light vehicles: ' + (liteOn ? 'On' : 'Off'); };
    lbText(); lb.style.cssText = 'position:fixed;left:170px;bottom:12px;z-index:65;background:#0d1b2ecc;color:#fff;border:1px solid #fff6;font:600 13px Archivo,system-ui,sans-serif;padding:7px 12px;cursor:pointer;border-radius:3px';
    lb.onclick = () => { liteOn = !liteOn; try { localStorage.setItem(LITE_KEY, liteOn ? '1' : '0'); } catch (e) { /* not kept */ } lbText(); };
    D.body.appendChild(lb); setInterval(() => { lb.style.display = live() || A.embedded ? 'none' : 'block'; }, 400);
    const lite = { sc: null, root: null, snap: null, t: 0, done: false };
    const findCar = (sc, st) => { let best = null, bn = 0; const near = (o) => { const e = o.matrixWorld.elements; return Math.hypot(e[12] - st.x, e[14] - st.z) < 3; };
      sc.traverse((o) => { if (o === sc || o.isMesh || o.name === 'camera-drone' || o.name === 'rally-life' || !near(o)) return; let n = 0; o.traverse((m) => { if (m.isMesh) n++; }); if (n >= 6 && n < 3000 && n > bn) { bn = n; best = o; } });
      return best; };
    const liteTick = (dt) => {
      if (!liteOn || !G.RallyLife || !G.RallyLife.liteVehicle) return; let st, sc; try { st = X.state(); sc = X.scene(); } catch (e) { return; }
      if (!sc || !(st.live || st.counting)) return;
      if (lite.sc !== sc) { Object.assign(lite, { sc, root: null, snap: null, t: 0, done: false }); }
      if (lite.done) return;
      if (!lite.root) { lite.root = findCar(sc, st); return; }
      if (!lite.snap) { if (!st.live || (st.v || 0) < 1) return; lite.snap = new Map(); lite.root.traverse((o) => { if (o !== lite.root) lite.snap.set(o, o.matrix.elements.join()); }); lite.t = 0; return; }
      if ((lite.t += dt) < 1.2) return;
      // whatever moved by itself in that second (wheels, steering, suspension) stays separate; everything else is merged
      const moving = new Set(); lite.root.traverse((o) => { if (o !== lite.root && lite.snap.has(o) && lite.snap.get(o) !== o.matrix.elements.join()) moving.add(o); });
      try { const T = X.T(); for (const n of [lite.root, ...moving]) if (n.parent) G.RallyLife.liteVehicle(T, n, (o) => o !== n && moving.has(o)); } catch (e) { /* drawn as it was */ }
      lite.done = true; };
    let liteLast = 0; const b3 = A.before; A.before = (t) => { if (b3) b3(t); const dt = liteLast ? Math.min(0.1, (t - liteLast) / 1000) : 0; liteLast = t; if (dt > 0) liteTick(dt); };
    // ---------------- menus that run off the screen get a scroll bar: the pause menu, its settings, and the rest
    const fitMenus = () => { let st = null; try { st = X.state(); } catch (e) { /* no race */ } if (st && st.live && !st.paused) return; const H = G.innerHeight;
      for (const b of D.querySelectorAll('button')) { if (!b.offsetParent) continue; let e = b.parentElement, n = 0;
        while (e && e !== D.body && e !== D.documentElement && n++ < 8) { const cs = G.getComputedStyle(e), r = e.getBoundingClientRect();
          if ((cs.position === 'fixed' || cs.position === 'absolute') && r.height >= H - 2 && e.scrollHeight <= e.clientHeight + 2) break; // the full-screen layer: its children are what scroll
          if ((r.bottom > H + 2 || e.scrollHeight > e.clientHeight + 2) && (cs.overflowY === 'visible' || cs.overflowY === 'hidden') && r.height > 120) { e.style.overflowY = 'auto'; e.style.maxHeight = Math.max(160, H - Math.max(0, r.top) - 8) + 'px'; e.style.overscrollBehavior = 'contain'; break; }
          if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') break; e = e.parentElement; } } };
    setInterval(fitMenus, 700); G.addEventListener('resize', fitMenus);
    setInterval(() => { rb.style.display = live() || A.embedded ? 'none' : 'block'; }, 400);
  };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})(window);
