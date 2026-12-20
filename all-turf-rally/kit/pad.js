// AllTurfRally: one controller layout for every engine, laid out like EA SPORTS WRC.
// While driving, each engine is shown a rearranged pad so its own actions land on these buttons:
//   left stick steer · RT accelerate · LT brake / reverse · B handbrake · A / X shift up / down · Y change view
//   right stick move camera · click right stick look back · RB headlights · LB wipers · D-pad down reset vehicle
//   D-pad up repair puncture · click left stick weapon or boost (there is no voice chat) · Menu pause
// Menus, pause screens and results keep the real pad: A / B select and back, D-pad or left stick move, LB / RB tabs, right stick scroll.
// Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const A = G.ATR; if (!A || A.__pad) return; A.__pad = true;
  const N = G.navigator, real0 = N.getGamepads ? N.getGamepads.bind(N) : () => [];
  const E = A.engine;
  // engine button index <- physical button index
  const MAP = {
    s: { 0: 1, 1: 10, 3: 13, 6: 6, 7: 7, 8: 3, 9: 9, 12: 5 },
    w: { 0: 1, 1: 10, 2: 13, 3: 3, 6: 6, 7: 7, 9: 9, 12: 5 },
    o: { 0: 1, 1: 10, 2: 13, 3: 3, 4: 10, 6: 6, 7: 7, 9: 9 },
  }[E] || {};
  const OFF = Object.freeze({ pressed: false, touched: false, value: 0 });
  const realPad = () => { let l = []; try { l = [...real0()]; } catch (e) { /* none */ } return l.find((p) => p && p.connected !== false && p.mapping === 'standard') || l.find((p) => p && p.connected !== false) || null; };
  const driving = () => { try { const s = A.X.state(); return !!A.X.driving() && (s.live || s.counting) && !s.paused; } catch (e) { return false; } };
  const virt = (p) => {
    const b = []; for (let i = 0; i < 17; i++) { const j = MAP[i]; b.push(j == null ? OFF : (p.buttons[j] || OFF)); }
    return { id: p.id, index: p.index, connected: true, mapping: 'standard', timestamp: p.timestamp, axes: [p.axes[0] || 0, p.axes[1] || 0, 0, 0], buttons: b, vibrationActuator: p.vibrationActuator, hapticActuators: p.hapticActuators };
  };
  try {
    Object.defineProperty(N, 'getGamepads', { configurable: true, value: () => {
      const l = (() => { try { return [...real0()]; } catch (e) { return []; } })();
      if (!driving()) return l;
      const p = realPad(); if (!p) return l;
      const out = l.map(() => null); out[p.index] = virt(p); return out;
    } });
  } catch (e) { /* this browser won't let it be replaced */ }

  const X = () => G.RallyExtras;
  const toast = (t) => { try { X().toast(t); } catch (e) { /* none */ } };
  // ---- manual gears
  const shift = (d) => {
    if (E === 'w') {
      const s = G.WRC && G.WRC.session, c = s && s.car;
      if (!c || !c.P || !c.P.gb || c.P.gb.type !== 'manual') { toast('This vehicle has a single-speed drive'); return; }
      if (!c.manual) { c.manual = true; toast('Manual gears'); }
      if (d > 0) c.shiftUp(); else c.shiftDown();
      toast((c.reverse ? 'Reverse' : 'Gear ' + c.gear));
      return;
    }
    const max = G.__atrMax || 6;
    if (!G.__atrGear) { G.__atrGear = Math.max(1, Math.min(max, G.__atrAuto || 1)); toast('Manual gears'); }
    G.__atrGear = Math.max(1, Math.min(max, G.__atrGear + d));
    toast('Gear ' + G.__atrGear);
  };
  // ---- wipers show over the cockpit and bonnet views
  const inside = () => { try { const id = A.views.now(); if (!id) return false; if (id[0] === 'x') { const v = Kit().viewById[id.slice(2)] || {}; return v.t === 'mount' && /^(Cockpit|On board)$/.test(v.g) && !/back/i.test(v.n || ''); } return /cockpit|bonnet|hood|inside|driver|dash|interior|helmet|bumper/i.test(id.slice(2)) && !/back/i.test(id); } catch (e) { return false; } };
  const Kit = () => G.RallyKit;
  // ---- right stick turns the camera round the vehicle, clicking it looks straight back
  const cam = { yaw: 0, pitch: 0, tx: 0, ty: 0, back: false };
  let hooked = null;
  const hook = () => {
    let r; try { r = A.X.renderer(); } catch (e) { return; }
    if (!r || hooked === r) return; hooked = r;
    // some engines hand over a cut-down THREE: borrow the classes from the camera itself
    const r0 = r.render.bind(r); let q, up, side, off, c, p0, q0;
    r.render = function (scene, camera) {
      if (!q && camera && camera.quaternion) { const Q = camera.quaternion.constructor, V = camera.position.constructor; q = new Q(); q0 = new Q(); up = new V(0, 1, 0); side = new V(); off = new V(); c = new V(); p0 = new V(); }
      let on = false;
      try { on = !!q && (Math.abs(cam.yaw) > 1e-3 || Math.abs(cam.pitch) > 1e-3) && camera === A.X.camera() && driving(); } catch (e) { on = false; }
      if (!on) return r0(scene, camera);
      const s = A.X.state(); if (s.x == null) return r0(scene, camera);
      p0.copy(camera.position); q0.copy(camera.quaternion);
      c.set(s.x, (s.y || 0) + 0.7, s.z); off.copy(camera.position).sub(c);
      q.setFromAxisAngle(up, cam.yaw); off.applyQuaternion(q); camera.quaternion.premultiply(q);
      side.crossVectors(up, off); if (side.lengthSq() > 1e-4) { side.normalize(); q.setFromAxisAngle(side, cam.pitch); off.applyQuaternion(q); camera.quaternion.premultiply(q); }
      camera.position.copy(c).add(off);
      try { const g = A.X.ground(camera.position.x, camera.position.z); if (Number.isFinite(g) && camera.position.y < g + 0.35) camera.position.y = g + 0.35; } catch (e) { /* no ground lookup */ }
      camera.updateMatrixWorld(true);
      try { return r0(scene, camera); } finally { camera.position.copy(p0); camera.quaternion.copy(q0); camera.updateMatrixWorld(true); }
    };
  };

  // the season of a "Seasons and weather" time grades the whole picture
  const GRADE = { spring: 'saturate(1.15) hue-rotate(-4deg)', summer: 'saturate(1.08) sepia(.12) brightness(1.03)', autumn: 'sepia(.28) saturate(1.35) hue-rotate(-14deg)', winter: 'saturate(.7) brightness(1.06) contrast(.96) hue-rotate(8deg)' };
  setInterval(() => { try { const c = A.X.canvas(), g = GRADE[A.job && A.job.Q && A.job.Q.season] || ''; if (c && c.style.filter !== g) c.style.filter = g; } catch (e) { /* not ready */ } }, 500);
  // K: cutaway of every vehicle (shell hidden: cockpit, boot and engine bay show). Snow studs show on snow and ice.
  let cut = false;
  const bodies = () => { const l = []; try { const sc = A.X.scene(); if (sc) sc.traverse((q) => { if (q.userData && q.userData.rallyParts) l.push(q); }); } catch (e) { /* none */ } return l; };
  G.addEventListener('keydown', (e) => { if (e.code !== 'KeyK' || e.repeat || e.ctrlKey || e.metaKey) return; cut = !cut; for (const b of bodies()) G.RallyParts.cutaway(b, cut); toast(cut ? 'Cutaway on: K again to close' : 'Cutaway off'); });
  setInterval(() => { if (!G.RallyParts) return; let s = ''; try { s = String(A.X.surf() || '').toLowerCase(); } catch (e) { return; } const on = /snow|ice/.test(s); for (const b of bodies()) for (const m of b.userData.rallyStuds || []) m.visible = on; }, 2000);
  const prev = [];
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    hook();
    const p = realPad(), on = !!p && driving();
    try { X() && X().setInside(on && inside() && !cam.back && Math.abs(cam.yaw) < 0.3); } catch (e) { /* none */ }
    if (!p) return;
    const b = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5)), hit = (i) => b(i) && !prev[i];
    if (on) {
      if (hit(0)) shift(1); if (hit(2)) shift(-1);
      if (hit(4) && X()) X().toggleWipers();
      if (hit(12) && A.realism && A.realism.changeTyre) A.realism.changeTyre();
      if (hit(5) && E === 'o') toast('Lights come on by themselves on these maps');
      const dz = (v) => Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
      cam.back = b(11);
      cam.tx = cam.back ? Math.PI : -dz(p.axes[2] || 0) * Math.PI * 0.85; cam.ty = cam.back ? 0 : dz(p.axes[3] || 0) * 0.5;
    } else { cam.back = false; cam.tx = 0; cam.ty = 0; }
    cam.yaw = cam.back ? cam.tx : cam.yaw + (cam.tx - cam.yaw) * Math.min(1, dt * 9);
    cam.pitch += (cam.ty - cam.pitch) * Math.min(1, dt * 9);
    for (let i = 0; i < p.buttons.length; i++) prev[i] = b(i);
  }, 16);
  A.pad = { cam, shift };
})(window);
