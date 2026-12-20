// AllTurfRally games on their own: the TV drone (seen from every view, and a view through its camera), a quick way back to
// the first view, and Reset all to default. Loaded after viewpanel.js. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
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
    setInterval(() => { rb.style.display = live() || A.embedded ? 'none' : 'block'; }, 400);
  };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})(window);
