// AllTurfRally: a realistic sun and moon in every engine. The sun sits where the engine's own sunlight comes from, so it
// lines up with the shadows: limb-darkened disc, soft glow, whiter overhead and redder near the horizon. The moon has
// its maria and craters, today's real phase and faint earthshine; at night it sits where the moonlight comes from, by
// day it hangs pale on the far side of the sky. Built from plain coloured meshes, which every engine can draw.
// Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const A = G.ATR; if (!A || A.__sky) return; A.__sky = true;
  const D2R = Math.PI / 180;
  // the moon's age today, in days since new moon (mean synodic month from a known new moon)
  const AGE = (((Date.now() / 86400000 - 10957.5 - 6.10) % 29.530589) + 29.530589) % 29.530589, PHASE = AGE / 29.530589 * Math.PI * 2;
  let built = null;
  // a disc in its own XY plane, facing +z: rings x segments, colour and alpha from a function of the point
  function disc(T, rings, segs, r0, r1, fn, blend) {
    const pos = [], col = [];
    const pt = (r, a) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; pos.push(x, y, 0); col.push(...fn(x, y, r)); };
    for (let i = 0; i < rings; i++) {
      const ra = r0 + (r1 - r0) * i / rings, rb = r0 + (r1 - r0) * (i + 1) / rings;
      for (let j = 0; j < segs; j++) {
        const a = j / segs * Math.PI * 2, b = (j + 1) / segs * Math.PI * 2;
        if (ra === 0) { pt(0, 0); pt(rb, a); pt(rb, b); continue; }
        pt(ra, a); pt(rb, a); pt(rb, b); pt(ra, a); pt(rb, b); pt(ra, b);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 4));
    const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false });
    if (blend) m.blending = 2; // additive
    m.side = T.DoubleSide != null ? T.DoubleSide : 2;
    const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -10; me.userData.atrSky = true; return me;
  }
  // a little value noise for the moon's face
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f(u) + (c - a) * f(v) + (a - b - c + d) * f(u) * f(v); };
  // the dark seas, roughly where they sit on the near side (x right, y up, radius 1)
  const MARIA = [[-0.32, 0.42, 0.3], [-0.05, 0.28, 0.2], [0.18, 0.25, 0.18], [0.36, 0.05, 0.17], [0.55, 0.32, 0.13], [-0.52, -0.02, 0.36], [-0.3, -0.35, 0.18], [0.2, -0.18, 0.14], [-0.02, -0.05, 0.12]];
  const CRATERS = Array.from({ length: 60 }, (_, k) => [hash(k, 1) * 1.8 - 0.9, hash(k, 2) * 1.8 - 0.9, 0.015 + hash(k, 3) ** 3 * 0.09]);
  function build(T) {
    // sun: white-gold disc darkening at the limb, and a glow that fades out over several sun widths
    const sun = disc(T, 10, 48, 0, 1, (x, y, r) => { const mu = Math.sqrt(Math.max(0, 1 - r * r)), I = 1 - 0.56 * (1 - mu) - 0.2 * (1 - mu) ** 2; return [I * 3, I * 2.9, I * 2.7, r > 0.97 ? (1 - r) / 0.03 : 1]; }); // brighter than white: blooms like the real thing
    const glow = disc(T, 28, 48, 0, 9, (x, y, r) => { const t = r / 9, a = Math.exp(-t * 5.5) * 0.55 + Math.exp(-t * 1.6) * 0.12; return [1, 0.92, 0.78, a * (1 - t)]; }, true);
    // moon: highlands, maria, craters with bright rims, the terminator for today's phase, earthshine on the dark part
    const L = [Math.sin(PHASE), 0, -Math.cos(PHASE)]; // sunlight on the moon, seen from here (waxing: lit from the right)
    const moon = disc(T, 40, 96, 0, 1, (x, y, r) => {
      const z = Math.sqrt(Math.max(0, 1 - r * r));
      let alb = 0.78 + (noise(x * 9 + 3, y * 9) - 0.5) * 0.12 + (noise(x * 24, y * 24 + 7) - 0.5) * 0.06;
      for (const [mx, my, mr] of MARIA) { const d = Math.hypot(x - mx, y - my) / mr; if (d < 1.3) alb -= 0.3 * Math.max(0, Math.min(1, 1.3 - d)) * (0.75 + noise(x * 14, y * 14) * 0.5); }
      for (const [cx, cy, cr] of CRATERS) { const d = Math.hypot(x - cx, y - cy) / cr; if (d < 1.15) alb += d < 0.8 ? -0.07 : 0.1 * (1.15 - d) / 0.35; }
      alb = Math.max(0.25, Math.min(1, alb));
      const lit = x * L[0] + z * L[2], lam = Math.max(0, lit); // the sunlit side
      const edge = Math.max(0, Math.min(1, lit * 9 + 0.5)); // a soft terminator
      const I = alb * (0.35 + 0.65 * Math.pow(lam, 0.5)) * edge + alb * 0.06 * (1 - edge); // earthshine
      return [I * 0.74, I * 0.74, I * 0.76, r > 0.985 ? (1 - r) / 0.015 : 1]; // kept under the bloom threshold so the face shows
    });
    const mglow = disc(T, 16, 48, 0.98, 5, (x, y, r) => { const t = (r - 0.98) / 4.02; return [0.75, 0.82, 1, Math.exp(-t * 6) * 0.12 * (1 - t)]; }, true);
    glow.renderOrder = -9; mglow.renderOrder = -9;
    return { sun, glow, moon, mglow };
  }
  const isNight = () => { const t = String((A.job && A.job.Q && A.job.Q.tod) || ''); return /night|moon|midnight/.test(t); };
  let V = null, hooked = null;
  function frame(cam) {
    let sc, T; try { sc = A.X.scene(); T = A.X.T(); } catch (e) { return; }
    if (!sc || !T || !T.BufferGeometry || !cam) return;
    if (!built || built.scene !== sc) {
      try { built = build(T); } catch (e) { built = null; return; }
      built.scene = sc; for (const k of ['glow', 'sun', 'mglow', 'moon']) sc.add(built[k]);
      V = { d: new cam.position.constructor(), m: new cam.position.constructor(), up: new cam.position.constructor(0, 1, 0) };
    }
    // the engine's main light: its direction is the sun's (by day) or the moon's (at night)
    let L = null, best = -1;
    sc.traverse((q) => { if (q.isDirectionalLight && q.visible && q.intensity > best) { best = q.intensity; L = q; } });
    if (L) { V.d.copy(L.position); if (L.target) V.d.sub(L.target.position); } else V.d.set(0.4, 0.5, -0.6);
    V.d.normalize();
    const night = isNight() || V.d.y < -0.02 || (L && L.color && L.color.b > L.color.r * 1.25 && L.intensity < 1.2);
    const far = Math.min(cam.far || 2000, 4000) * 0.8, el = Math.asin(Math.max(-1, Math.min(1, V.d.y)));
    const place = (me, dir, size) => { me.position.copy(cam.position).addScaledVector(dir, far); me.scale.setScalar(far * size); me.lookAt(cam.position); };
    // sun: about 1.4 degrees across (twice life size, the usual game compromise), reddening near the horizon
    const s = built.sun, g = built.glow, showSun = !night && el > -0.05 && A.engine !== 's'; // StreetIllegalRally's physical sky draws its own true-size sun
    s.visible = g.visible = showSun;
    if (showSun) {
      place(s, V.d, 0.7 * D2R); place(g, V.d, 0.7 * D2R);
      const k = Math.max(0, Math.min(1, el / (25 * D2R))); s.material.color.setRGB(1, 0.62 + 0.38 * k, 0.32 + 0.68 * k); g.material.color.setRGB(1, 0.55 + 0.45 * k, 0.3 + 0.7 * k);
      g.material.opacity = 0.7 + 0.3 * (1 - k);
    }
    // moon: at night where the light comes from; by day opposite the sun's bearing, 30 degrees up, faint
    const m = built.moon, mg = built.mglow;
    if (night) V.m.copy(V.d.y > 0.05 ? V.d : V.m.set(-0.3, 0.55, -0.75).normalize());
    else { V.m.set(-V.d.x, 0, -V.d.z); if (V.m.lengthSq() < 1e-6) V.m.set(0, 0, -1); V.m.normalize().multiplyScalar(Math.cos(30 * D2R)); V.m.y = Math.sin(30 * D2R); }
    place(m, V.m, 0.8 * D2R); place(mg, V.m, 0.8 * D2R);
    const day = night ? 0 : 1; m.material.opacity = day ? 0.38 : 1; mg.visible = !!night; m.visible = night || AGE > 3 && AGE < 26.5;
  }
  function hook() {
    let r; try { r = A.X.renderer(); } catch (e) { return; } if (!r || hooked === r) return; hooked = r;
    const r0 = r.render.bind(r);
    r.render = function (scene, cam) { try { if (cam && A.X.camera && cam === A.X.camera()) frame(cam); } catch (e) { /* the sky is a bonus */ } return r0(scene, cam); };
  }
  setInterval(hook, 500);
  A.sky = { get parts() { return built; }, age: AGE };
})(window);
