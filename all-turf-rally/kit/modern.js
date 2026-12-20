// AllTurfRally: modern vehicles. The real cars of today's World Rally Championship in its four classes (Rally1 to Rally4),
// plus ten more categories of modern machines, built from side profiles with liveries, roll cages, 500+ small parts and
// a detailed tail. Also gives every other vehicle in the garage a hundred more parts on its back. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const Kit = G.RallyKit = G.RallyKit || {}, ENGINE = G.ATR_ENGINE || '';
  const FACT = new WeakMap();
  function factory(T) {
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // join many non-indexed geometries into one (position, normal, uv)
  function merge(list) {
    let n = 0; const gs = list.map((g) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
    const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of gs) { const c = g.attributes.position.count; p.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nn.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(nn, 3)); r.setAttribute('uv', new T.BufferAttribute(uv, 2)); r.computeBoundingSphere(); return r;
  }
  // ear clipping for a simple polygon; returns index triples
  function earcut2(P) {
    const n = P.length; let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const idx = [...Array(n).keys()]; if (area < 0) idx.reverse();
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), ins = (p, a, b, c) => cr(a, b, p) >= -1e-12 && cr(b, c, p) >= -1e-12 && cr(c, a, p) >= -1e-12;
    const tris = []; let guard = 0;
    while (idx.length > 3 && guard++ < 4000) { let ok = false;
      for (let i = 0; i < idx.length; i++) { const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = P[ia], b = P[ib], c = P[ic]; if (cr(a, b, c) <= 1e-12) continue; let ear = true; for (const j of idx) { if (j === ia || j === ib || j === ic) continue; if (ins(P[j], a, b, c)) { ear = false; break; } } if (ear) { tris.push([ia, ib, ic]); idx.splice(i, 1); ok = true; break; } }
      if (!ok) { // degenerate leftovers: fan them
        for (let i = 1; i < idx.length - 1; i++) tris.push([idx[0], idx[i], idx[i + 1]]); return tris; } }
    if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
    return tris;
  }
  // a side profile pushed out sideways: caps carry the livery, the edges are plain colour. Front is +z, ground y = 0.
  function extrude(pts, L, H, width, bevel, livery, taper = null) {
    const Q = pts.map(([u, v]) => [(u - 0.5) * L, v * H]); let zmin = 1e9, zmax = -1e9, ymin = 1e9, ymax = -1e9;
    for (const [z, y] of Q) { zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
    const Ls = zmax - zmin || 1, Hs = ymax - ymin || 1, w = width / 2, P = [], N = [], U = [];
    const tri = (a, b, c, n, ua, ub, uc) => { // a,b,c: [x,y,z]; flips to face n
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
      P.push(...a, ...b, ...c); N.push(...n, ...n, ...n); U.push(...ua, ...ub, ...uc); };
    const tris = earcut2(Q), uvCap = (z, y, s) => { const u = (z - zmin) / Ls, ys = (y - ymin) / Hs; return s < 0 ? [u, 0.625 + 0.375 * ys] : [1 - u, 0.25 + 0.375 * ys]; };
    for (const s of [-1, 1]) for (const [i, j, k] of tris) { const A = Q[i], B = Q[j], C = Q[k]; tri([s * w, A[1], A[0]], [s * w, B[1], B[0]], [s * w, C[1], C[0]], [s, 0, 0], uvCap(A[0], A[1], s), uvCap(B[0], B[1], s), uvCap(C[0], C[1], s)); }
    let area = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; area += a[0] * b[1] - b[0] * a[1]; } const dir = area >= 0 ? 1 : -1;
    for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, nz = dy / l * dir, ny = -dz / l * dir, n = [0, ny, nz];
      const plain = Math.abs(ny) < 0.45, ua = (z, xx) => plain ? [(z - zmin) / Ls, 0.248] : [(z - zmin) / Ls, 0.25 * (xx + w) / (2 * w)];
      const p0 = [-w, a[1], a[0]], p1 = [w, a[1], a[0]], p2 = [w, b[1], b[0]], p3 = [-w, b[1], b[0]];
      tri(p0, p1, p2, n, ua(a[0], -w), ua(a[0], w), ua(b[0], w)); tri(p0, p2, p3, n, ua(a[0], -w), ua(b[0], w), ua(b[0], -w)); }
    if (taper) for (let k = 0; k < P.length; k += 3) { const y = P[k + 1], t = Math.min(1, Math.max(0, (y - taper.y0) / (taper.y1 - taper.y0))); P[k] *= 1 - taper.k * t * t * (3 - 2 * t); }
    // flat normals after the taper
    for (let k = 0; k < P.length; k += 9) { const ax = P[k + 3] - P[k], ay = P[k + 4] - P[k + 1], az = P[k + 5] - P[k + 2], bx = P[k + 6] - P[k], by = P[k + 7] - P[k + 1], bz = P[k + 8] - P[k + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; for (let m = 0; m < 3; m++) { N[k + m * 3] = nx; N[k + m * 3 + 1] = ny; N[k + m * 3 + 2] = nz; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.computeBoundingSphere(); return g;
  }
  function wheel(st, def, side, mats) {
    const r = st.r, tw = st.tw, spin = new T.Group();
    const tt = Math.min(tw / 2, r * 0.3), tg = new T.TorusGeometry(r - tt, tt, 10, 30); tg.scale(1, 1, tw / (2 * tt)); tg.rotateY(Math.PI / 2);
    const tire = new T.Mesh(tg, mats.tire); tire.castShadow = true; spin.add(tire);
    const rim = new T.Mesh(new T.CylinderGeometry(r * 0.68, r * 0.68, tw * 0.78, 20, 1, true), mats.rim); rim.rotation.z = Math.PI / 2; spin.add(rim);
    const face = new T.Mesh(new T.CylinderGeometry(r * 0.66, r * 0.66, 0.02, 20), mats.rimDark); face.rotation.z = Math.PI / 2; face.position.x = side * tw * 0.12; spin.add(face);
    for (let k = 0; k < 6; k++) { const sp = new T.Mesh(new T.BoxGeometry(0.035, r * 1.26, 0.055), mats.rim); sp.rotation.x = k * Math.PI / 3; sp.position.x = side * tw * 0.3; spin.add(sp); }
    const hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.06, 10), mats.rim); hub.rotation.z = Math.PI / 2; hub.position.x = side * tw * 0.34; spin.add(hub);
    const hw = [];
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, g = new T.CylinderGeometry(0.014, 0.014, 0.03, 6); g.rotateZ(Math.PI / 2); g.translate(side * tw * 0.37, Math.sin(a) * r * 0.22, Math.cos(a) * r * 0.22); hw.push(g.toNonIndexed()); }
    { const g = new T.CylinderGeometry(0.035, 0.035, 0.02, 12); g.rotateZ(Math.PI / 2); g.translate(side * tw * 0.385, 0, 0); hw.push(g.toNonIndexed()); }
    spin.add(new T.Mesh(merge(hw), mats.disc));
    const pivot = new T.Group();
    const disc = new T.Mesh(new T.CylinderGeometry(r * 0.5, r * 0.5, 0.025, 20), mats.disc); disc.rotation.z = Math.PI / 2; disc.position.x = -side * 0.02;
    const cal = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 0.2), mats.caliper); cal.position.set(side * 0.02, r * 0.38, -r * 0.18);
    pivot.add(disc, cal, spin);
    return { pivot, spin };
  }

  const STYLES = {
    hatch: { L: 4.15, W: 1.9, H: 1.38, r: 0.345, tw: 0.25, fu: 0.815, ru: 0.19, wing: 'big', scoop: true, doors: [0.38, 0.65],
      body: [[0, 0.2], [0, 0.52], [0.04, 0.6], [0.3, 0.62], [0.64, 0.62], [0.82, 0.55], [0.97, 0.47], [1, 0.36], [1, 0.2], [0.96, 0.11], [0.04, 0.11]],
      cabin: [[0.06, 0.58], [0.13, 0.93], [0.2, 0.975], [0.5, 0.975], [0.68, 0.6]], roof: [0.17, 0.53] },
    smallhatch: { L: 3.95, W: 1.82, H: 1.42, r: 0.33, tw: 0.23, fu: 0.83, ru: 0.17, wing: 'small', scoop: true, doors: [0.36, 0.63],
      body: [[0, 0.22], [0, 0.55], [0.03, 0.62], [0.62, 0.63], [0.8, 0.57], [0.96, 0.5], [1, 0.38], [1, 0.2], [0.96, 0.11], [0.04, 0.11]],
      cabin: [[0.04, 0.6], [0.08, 0.94], [0.14, 0.98], [0.5, 0.98], [0.66, 0.61]], roof: [0.11, 0.52] },
    sedan: { L: 4.45, W: 1.84, H: 1.4, r: 0.335, tw: 0.24, fu: 0.8, ru: 0.2, wing: 'boot', scoop: true, doors: [0.27, 0.47, 0.7],
      body: [[0, 0.24], [0, 0.56], [0.02, 0.63], [0.24, 0.65], [0.7, 0.64], [0.86, 0.6], [0.98, 0.54], [1, 0.4], [1, 0.22], [0.96, 0.12], [0.04, 0.12]],
      cabin: [[0.22, 0.62], [0.32, 0.95], [0.38, 0.98], [0.58, 0.98], [0.72, 0.63]], roof: [0.35, 0.6] },
    wedge: { L: 3.8, W: 1.84, H: 1.14, r: 0.335, tw: 0.25, fu: 0.79, ru: 0.2, wing: 'lip', scoop: false, doors: [0.38, 0.66],
      body: [[0, 0.22], [0, 0.62], [0.03, 0.7], [0.36, 0.72], [0.55, 0.66], [0.8, 0.5], [0.98, 0.38], [1, 0.3], [0.98, 0.16], [0.04, 0.13]],
      cabin: [[0.3, 0.68], [0.4, 0.98], [0.5, 1.0], [0.58, 0.98], [0.74, 0.56], [0.56, 0.62]], roof: [0.42, 0.56] },
    motorhome: { L: 7.4, W: 2.36, H: 3.05, r: 0.42, tw: 0.28, fu: 0.8, ru: 0.3, wing: 'none', scoop: false, rv: true, cogH: 1.0, bevel: 0.05,
      body: [[0, 0.13], [0, 0.95], [0.015, 0.99], [0.79, 0.99], [0.86, 0.9], [0.95, 0.62], [1, 0.5], [1, 0.17], [0.975, 0.11], [0.03, 0.11]],
      cabin: [[0.862, 0.87], [0.872, 0.885], [0.952, 0.645], [0.94, 0.635]], roof: [0.05, 0.75] },
    pickup: { L: 5.3, W: 2.0, H: 1.9, r: 0.4, tw: 0.27, fu: 0.82, ru: 0.2, wing: 'none', scoop: false, bevel: 0.05, doors: [0.48, 0.7], bed: [0.03, 0.45],
      body: [[0, 0.2], [0, 0.55], [0.02, 0.57], [0.45, 0.57], [0.47, 0.6], [0.76, 0.6], [0.82, 0.57], [0.97, 0.5], [1, 0.4], [1, 0.19], [0.96, 0.1], [0.04, 0.1]],
      cabin: [[0.47, 0.58], [0.5, 0.95], [0.54, 0.975], [0.68, 0.975], [0.77, 0.6]], roof: [0.52, 0.7] },
    trophy: { L: 5.0, W: 2.35, H: 1.85, r: 0.5, tw: 0.34, fu: 0.83, ru: 0.19, wing: 'none', scoop: true, bevel: 0.05, doors: [0.48, 0.7], bed: [0.03, 0.44], cogH: 0.62,
      body: [[0, 0.3], [0, 0.56], [0.03, 0.6], [0.44, 0.6], [0.46, 0.62], [0.76, 0.62], [0.84, 0.58], [0.97, 0.5], [1, 0.42], [1, 0.3], [0.95, 0.24], [0.05, 0.24]],
      cabin: [[0.46, 0.6], [0.5, 0.95], [0.54, 0.98], [0.67, 0.98], [0.77, 0.62]], roof: [0.52, 0.69] },
    suv: { L: 4.6, W: 1.95, H: 1.78, r: 0.38, tw: 0.26, fu: 0.8, ru: 0.2, wing: 'small', scoop: false, bevel: 0.05, doors: [0.3, 0.5, 0.72], cogH: 0.58,
      body: [[0, 0.2], [0, 0.6], [0.02, 0.64], [0.7, 0.64], [0.86, 0.58], [0.98, 0.5], [1, 0.4], [1, 0.2], [0.96, 0.1], [0.04, 0.1]],
      cabin: [[0.03, 0.62], [0.07, 0.95], [0.12, 0.98], [0.6, 0.98], [0.74, 0.63]], roof: [0.1, 0.58] },
    wagon: { L: 4.75, W: 1.82, H: 1.43, r: 0.335, tw: 0.24, fu: 0.81, ru: 0.19, wing: 'small', scoop: true, doors: [0.28, 0.48, 0.7],
      body: [[0, 0.24], [0, 0.56], [0.02, 0.62], [0.7, 0.63], [0.86, 0.59], [0.98, 0.52], [1, 0.4], [1, 0.22], [0.96, 0.12], [0.04, 0.12]],
      cabin: [[0.03, 0.6], [0.06, 0.94], [0.12, 0.98], [0.58, 0.98], [0.72, 0.62]], roof: [0.1, 0.55] },
    coupe: { L: 4.55, W: 1.9, H: 1.3, r: 0.345, tw: 0.26, fu: 0.79, ru: 0.19, wing: 'lip', scoop: true, doors: [0.42, 0.66],
      body: [[0, 0.22], [0, 0.58], [0.03, 0.64], [0.3, 0.66], [0.64, 0.64], [0.84, 0.58], [0.97, 0.48], [1, 0.36], [1, 0.2], [0.96, 0.11], [0.04, 0.11]],
      cabin: [[0.2, 0.63], [0.38, 0.95], [0.46, 0.98], [0.58, 0.97], [0.7, 0.63]], roof: [0.41, 0.56] },
    super: { L: 4.5, W: 2.0, H: 1.14, r: 0.35, tw: 0.3, fu: 0.79, ru: 0.2, wing: 'big', scoop: true, doors: [0.38, 0.62], cogH: 0.42,
      body: [[0, 0.2], [0, 0.64], [0.04, 0.72], [0.32, 0.74], [0.5, 0.7], [0.74, 0.54], [0.96, 0.36], [1, 0.28], [1, 0.18], [0.96, 0.1], [0.04, 0.1]],
      cabin: [[0.32, 0.7], [0.42, 0.98], [0.5, 1.0], [0.58, 0.98], [0.74, 0.56], [0.58, 0.64]], roof: [0.43, 0.56] },
    kei: { L: 3.35, W: 1.5, H: 1.6, r: 0.28, tw: 0.18, fu: 0.84, ru: 0.15, wing: 'none', scoop: false, bevel: 0.035, doors: [0.34, 0.62], cogH: 0.5,
      body: [[0, 0.18], [0, 0.56], [0.02, 0.6], [0.72, 0.6], [0.82, 0.56], [0.97, 0.48], [1, 0.36], [1, 0.18], [0.96, 0.09], [0.04, 0.09]],
      cabin: [[0.02, 0.58], [0.05, 0.95], [0.09, 0.99], [0.62, 0.99], [0.76, 0.6]], roof: [0.07, 0.62] },
    buggy: { L: 3.9, W: 2.0, H: 1.4, r: 0.42, tw: 0.3, fu: 0.84, ru: 0.17, wing: 'big', scoop: true, doors: [0.4, 0.62], cogH: 0.55,
      body: [[0, 0.3], [0, 0.52], [0.05, 0.57], [0.42, 0.57], [0.7, 0.52], [0.92, 0.44], [1, 0.36], [1, 0.28], [0.95, 0.22], [0.05, 0.22]],
      cabin: [[0.3, 0.55], [0.36, 0.95], [0.44, 0.98], [0.58, 0.95], [0.68, 0.54]], roof: [0.38, 0.6] },
    van: { L: 5.1, W: 2.0, H: 2.15, r: 0.36, tw: 0.24, fu: 0.83, ru: 0.18, wing: 'none', scoop: false, bevel: 0.05, doors: [0.62, 0.84], van: true, cogH: 0.7,
      body: [[0, 0.15], [0, 0.93], [0.02, 0.96], [0.7, 0.96], [0.8, 0.9], [0.94, 0.62], [1, 0.48], [1, 0.17], [0.96, 0.09], [0.04, 0.09]],
      cabin: [[0.62, 0.62], [0.63, 0.88], [0.79, 0.89], [0.92, 0.63]], roof: [0.02, 0.74] },
    boxy: { L: 4.1, W: 1.8, H: 1.36, r: 0.32, tw: 0.23, fu: 0.8, ru: 0.19, wing: 'none', scoop: false, bevel: 0.035, doors: [0.38, 0.66],
      body: [[0, 0.22], [0, 0.58], [0.02, 0.62], [0.25, 0.63], [0.66, 0.63], [0.7, 0.62], [0.98, 0.58], [1, 0.5], [1, 0.2], [0.97, 0.12], [0.03, 0.12]],
      cabin: [[0.12, 0.6], [0.22, 0.96], [0.26, 0.98], [0.56, 0.98], [0.68, 0.62]], roof: [0.24, 0.58] },
  };
  function drawLivery(def) {
    const S = 1024, cv = mkCanvas(S, S), ctx = cv.getContext('2d');
    const [c1, c2, c3] = def.colors;
    ctx.fillStyle = c1; ctx.fillRect(0, 0, S, S);
    const side = (y0, h, mir) => {
      const X = u => (mir ? 1 - u : u) * S, Y = v => y0 + (1 - v) * h;
      const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([u, v], i) => i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
      switch (def.pattern) {
        case 'swoosh': poly([[0, 0.12], [0, 0.46], [0.45, 0.36], [1, 0.62], [1, 0.4], [0.5, 0.16]], c2); poly([[0, 0.46], [0, 0.5], [0.45, 0.4], [1, 0.66], [1, 0.62], [0.45, 0.36]], c3); break;
        case 'stripes': poly([[0, 0.4], [1, 0.4], [1, 0.5], [0, 0.5]], c2); poly([[0, 0.52], [1, 0.52], [1, 0.56], [0, 0.56]], c3); poly([[0, 0.11], [1, 0.11], [1, 0.2], [0, 0.2]], c2); break;
        case 'split': poly([[0, 0], [0, 0.42], [0.35, 0.42], [0.55, 0.3], [1, 0.3], [1, 0]], c2); poly([[0.35, 0.42], [0.39, 0.45], [0.58, 0.33], [1, 0.33], [1, 0.3], [0.55, 0.3]], c3); break;
        case 'rv':
          poly([[0, 0], [1, 0], [1, 0.12], [0, 0.12]], c2);
          poly([[0, 0.36], [0.62, 0.36], [0.7, 0.46], [1, 0.46], [1, 0.5], [0.68, 0.5], [0.6, 0.4], [0, 0.4]], c2);
          poly([[0, 0.42], [0.58, 0.42], [0.66, 0.52], [1, 0.52], [1, 0.545], [0.645, 0.545], [0.565, 0.445], [0, 0.445]], c3);
          poly([[0, 0.93], [1, 0.93], [1, 1], [0, 1]], '#d9dadd');
          break;
        case 'chevron': for (let k = 0; k < 3; k++) { const o = 0.18 + k * 0.17; poly([[o, 0.12], [o + 0.12, 0.38], [o, 0.64], [o + 0.07, 0.64], [o + 0.19, 0.38], [o + 0.07, 0.12]], k === 1 ? c3 : c2); } poly([[0.7, 0.1], [1, 0.1], [1, 0.3], [0.7, 0.3]], c2); break;
        default: poly([[0, 0.47], [1, 0.47], [1, 0.6], [0, 0.6]], c2); poly([[0, 0.6], [1, 0.6], [1, 0.63], [0, 0.63]], c3);
      }
      if (def.pattern === 'rv') {
        ctx.fillStyle = c2; ctx.font = `italic 800 ${h * 0.085}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ROAMHAUS', X(0.3), Y(0.27));
        return;
      }
      // panel detail: door shut lines, handles, darker sill
      const g = ctx.createLinearGradient(0, Y(0), 0, Y(0.16)); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, Y(0.16), S, Y(0) - Y(0.16));
      ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3;
      const doors = def._doors || [];
      for (const u of doors) { ctx.beginPath(); ctx.moveTo(X(u), Y(0.12)); ctx.lineTo(X(u), Y(0.98)); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(X(doors[0] ?? 0.4), Y(0.12)); ctx.lineTo(X(doors[doors.length - 1] ?? 0.6), Y(0.12)); ctx.stroke();
      for (let k = 0; k < doors.length - 1; k++) {
        const hx = X(doors[k] + 0.035), hy = Y(0.78);
        ctx.fillStyle = 'rgba(20,20,22,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(Math.min(hx, X(doors[k] + 0.085)), hy - 5, Math.abs(X(doors[k] + 0.085) - hx), 10, 5) : ctx.rect(hx, hy - 5, 50, 10); ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(X(0.12), Y(0.7), h * 0.035, 0, Math.PI * 2); ctx.fill();
      // number roundel on the door
      const nx = X(0.5), ny = Y(0.34), rr = h * 0.13;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(nx, ny, rr, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = c3; ctx.stroke();
      ctx.fillStyle = '#111'; ctx.font = `italic 800 ${rr * 1.25}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(def.num), nx, ny + rr * 0.06);
      ctx.font = `italic 800 ${h * 0.09}px "Barlow Condensed", Arial Narrow, sans-serif`;
      ctx.fillStyle = def.pattern === 'split' ? c1 : c3; ctx.fillText('APEX', X(0.22), Y(0.25));
      ctx.fillStyle = c3; ctx.fillText(def.name.split(' ')[0].toUpperCase(), X(0.8), Y(0.5));
    };
    side(0, 384, false); side(384, 384, true);
    // top view: bonnet & roof stripes
    if (def.pattern === 'rv') { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
    ctx.fillStyle = c2; ctx.fillRect(0, 768 + 256 * 0.36, S, 256 * 0.1); ctx.fillRect(0, 768 + 256 * 0.54, S, 256 * 0.1);
    ctx.fillStyle = c3; ctx.fillRect(0, 768 + 256 * 0.47, S, 256 * 0.06);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(S * 0.79, 768 + 256 * 0.12, 3, 256 * 0.76);
    for (let k = 0; k < 5; k++) ctx.fillRect(S * (0.84 + k * 0.022), 768 + 256 * 0.3, 8, 256 * 0.4);
    ctx.fillStyle = '#fff'; ctx.fillRect(S * 0.27, 768 + 256 * 0.25, S * 0.14, 256 * 0.5);
    ctx.save(); ctx.translate(S * 0.34, 768 + 128); ctx.rotate(Math.PI / 2); ctx.fillStyle = '#111';
    ctx.font = 'italic 800 100px "Barlow Condensed", Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(def.num), 0, 6); ctx.restore();
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  function chaikin(pts, n) {
    let p = pts;
    for (let k = 0; k < n; k++) {
      const q = [];
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * 0.78 + b[0] * 0.22, a[1] * 0.78 + b[1] * 0.22], [a[0] * 0.22 + b[0] * 0.78, a[1] * 0.22 + b[1] * 0.78]); }
      p = q;
    }
    return p;
  }
  let TIRE_TEX = null, GRILLE_TEX = null;
  function tireTexture() {
    if (TIRE_TEX) return TIRE_TEX;
    const cv = mkCanvas(1024, 128), c = cv.getContext('2d');
    c.fillStyle = '#1c1c1d'; c.fillRect(0, 0, 1024, 128);
    c.fillStyle = '#111112';
    for (let x = 0; x < 1024; x += 16) { c.fillRect(x, 44, 7, 18); c.fillRect(x + 8, 66, 7, 18); }
    c.fillStyle = '#3a3a3c'; c.font = 'bold 15px Arial Narrow, sans-serif'; c.textBaseline = 'middle';
    for (let x = 20; x < 1024; x += 256) { c.fillText('APEX  GRAVEL  205/65 R15', x, 12); c.fillText('APEX  GRAVEL  205/65 R15', x + 120, 116); }
    TIRE_TEX = new T.CanvasTexture(cv); TIRE_TEX.colorSpace = T.SRGBColorSpace; TIRE_TEX.anisotropy = 4;
    return TIRE_TEX;
  }
  function grilleTexture() {
    if (GRILLE_TEX) return GRILLE_TEX;
    const cv = mkCanvas(256, 64), c = cv.getContext('2d');
    c.fillStyle = '#1d1e21'; c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#060607';
    for (let y = 4, row = 0; y < 64; y += 9, row++) for (let x = (row % 2) * 6; x < 256; x += 12) { c.beginPath(); c.ellipse(x, y, 4.2, 3.4, 0, 0, Math.PI * 2); c.fill(); }
    GRILLE_TEX = new T.CanvasTexture(cv); GRILLE_TEX.colorSpace = T.SRGBColorSpace; GRILLE_TEX.wrapS = GRILLE_TEX.wrapT = T.RepeatWrapping;
    return GRILLE_TEX;
  }
  function plateTexture(text) {
    const cv = mkCanvas(256, 56), c = cv.getContext('2d');
    c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, 256, 56); c.strokeStyle = '#1b1b1b'; c.lineWidth = 4; c.strokeRect(3, 3, 250, 50);
    c.fillStyle = '#1b1b1b'; c.font = 'bold 36px Arial Narrow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 30);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
  }
  const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
  const _up = new T.Vector3(0, 1, 0), _dir = new T.Vector3(), _q = new T.Quaternion();
  class DKit {
    constructor() { this.parts = {}; this.count = 0; }
    put(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      (this.parts[mat] = this.parts[mat] || []).push(g.index ? g.toNonIndexed() : g); this.count++;
    }
    box(mat, w, h, d, x, y, z, rx, ry, rz) { this.put(mat, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
    cyl(mat, r, h, x, y, z, rx, ry, rz, seg = 8) { this.put(mat, new T.CylinderGeometry(r, r, h, seg), x, y, z, rx, ry, rz); }
    bolt(mat, x, y, z, axis = 'x', r = 0.012) { this.cyl(mat, r, 0.012, x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0, 6); }
    tube(mat, a, b, r = 0.018) { // a straight tube between two points
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (len < 1e-4) return;
      const g = new T.CylinderGeometry(r, r, len, 6);
      _q.setFromUnitVectors(_up, _dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); g.applyQuaternion(_q);
      this.put(mat, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    }
    build(model, mats) {
      for (const [k, list] of Object.entries(this.parts)) {
        const m = new T.Mesh(merge(list), mats[k]); m.castShadow = k !== 'glow' && k !== 'tail'; model.add(m);
      }
    }
  }
  function addDetails(model, st, bw, belt, mats, def) {
    const { L, W, H, r, tw } = st, K = new DKit();
    const zOf = u => (u - 0.5) * L, fz = zOf(st.fu), rz = zOf(st.ru), track = W - tw * 0.95, sx = bw / 2 + 0.008;
    // bolted arch flares: 14 bolts around each arch
    for (const z of [fz, rz]) for (const s of [-1, 1]) for (let k = 0; k <= 13; k++) {
      const a = Math.PI * (0.05 + 0.9 * k / 13);
      K.bolt('chrome', s * (track / 2 + tw / 2 + 0.05), r + 0.02 + Math.sin(a) * r * 1.2, z + Math.cos(a) * r * 1.2);
    }
    // sill rivets and roof-edge rivets, both sides
    for (const s of [-1, 1]) for (let k = 0; k < 36; k++) K.bolt('chrome', s * sx, st.rv ? 0.42 : 0.2, rz + r * 1.3 + (fz - rz - r * 2.6) * k / 35);
    if (!st.rv) for (const s of [-1, 1]) for (let k = 0; k < 24; k++) K.bolt('chrome', s * bw * 0.36, H * 1.004, zOf(st.roof[0]) + (zOf(st.roof[1]) - zOf(st.roof[0])) * k / 23, 'y', 0.009);
    // front: fog lights, skid plate, canards, tow strap, washer jets, wipers, brake ducts, bumper bolts
    const fZ = L / 2;
    for (const s of [-1, 1]) {
      K.cyl('trim', 0.075, 0.07, s * W * 0.27, H * 0.2, fZ + 0.02, Math.PI / 2, 0, 0, 14); K.cyl('glow', 0.06, 0.02, s * W * 0.27, H * 0.2, fZ + 0.06, Math.PI / 2, 0, 0, 14);
      if (!st.rv) { K.box('trim', 0.18, 0.012, 0.16, s * W * 0.44, H * 0.22, fZ - 0.05, 0, 0, s * 0.2); K.box('trim', 0.14, 0.012, 0.12, s * W * 0.45, H * 0.28, fZ - 0.08, 0, 0, s * 0.15); }
      K.box('trim', 0.12, 0.1, 0.03, s * W * 0.42, H * 0.17, fZ + 0.01);
      for (let k = 0; k < 4; k++) K.bolt('chrome', s * W * (0.12 + k * 0.08), H * 0.15, fZ + 0.03, 'z');
    }
    K.box('trim', W * 0.62, 0.012, 0.55, 0, 0.14, fZ - 0.35);
    for (let k = 0; k < 8; k++) K.bolt('chrome', (k % 4 - 1.5) * W * 0.18, 0.135, fZ - 0.12 - (k > 3 ? 0.4 : 0), 'y');
    K.box('accent', 0.04, 0.12, 0.025, -W * 0.18, H * 0.19, fZ + 0.03); K.box('chrome', 0.06, 0.03, 0.03, -W * 0.18, H * 0.13, fZ + 0.03);
    const wsU = st.rv ? 0.9 : st.cabin[st.cabin.length - 1][0], wsZ = zOf(wsU), wsY = st.rv ? H * 0.64 : belt + 0.02;
    for (const s of [-1, 1]) {
      K.cyl('chrome', 0.008, 0.02, s * 0.15, wsY + 0.01, wsZ + 0.05, 0, 0, 0, 5);
      K.tube('trim', [s * 0.42, wsY, wsZ + 0.02], [s * 0.42 - 0.38, wsY + 0.09, wsZ - 0.08], 0.008);
      K.box('rubber', 0.5, 0.015, 0.015, s * 0.42 - 0.2, wsY + 0.06, wsZ - 0.05, 0, 0, 0.22 * s);
    }
    // bonnet pins and straps, quarter-turn fasteners
    if (!st.rv) {
      const bz = zOf((wsU + 1) / 2);
      for (const s of [-1, 1]) { K.cyl('chrome', 0.02, 0.02, s * W * 0.3, H * 0.55, fZ - 0.25, 0, 0, 0, 10); K.box('accent', 0.03, 0.005, 0.12, s * W * 0.3, H * 0.555, fZ - 0.32); }
      for (let k = 0; k < 12; k++) K.cyl('chrome', 0.012, 0.006, (k % 2 ? 1 : -1) * W * 0.4, H * 0.58 - (k >> 1) * 0.012, bz + ((k >> 1) - 2.5) * 0.12, 0, 0, 0, 8);
      // roof vent with louvres, GPS dome, camera pod, third brake light
      const ru = zOf((st.roof[0] + st.roof[1]) / 2);
      K.box('trim', 0.34, 0.03, 0.26, 0, H * 1.012, ru - 0.15);
      for (let k = 0; k < 6; k++) K.box('trim', 0.3, 0.025, 0.012, 0, H * 1.03, ru - 0.25 + k * 0.04, 0.5);
      K.put('trim', new T.SphereGeometry(0.05, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), -bw * 0.2, H * 1.008, zOf(st.roof[0]) + 0.2);
      K.box('trim', 0.06, 0.06, 0.09, bw * 0.15, H * 1.03, zOf(st.roof[1]) - 0.1);
      K.box('tail', 0.24, 0.035, 0.02, 0, H * 0.985, zOf(st.cabin[0][0]) - 0.02);
    }
    // side indicators, hinges, fuel filler with bolt ring, window frames
    const dz = st.doors ? st.doors.map(zOf) : [zOf(0.4), zOf(0.62)];
    for (const s of [-1, 1]) {
      K.box('glow', 0.012, 0.03, 0.07, s * sx, H * 0.42, fZ - 0.55);
      for (const hz of [H * 0.3, H * 0.5]) K.box('trim', 0.015, 0.05, 0.03, s * (sx + 0.004), hz, dz[dz.length - 1] - 0.02);
      if (!st.rv) {
        const ub = Math.min(...st.cabin.map(p => p[0])), ue = Math.max(...st.cabin.map(p => p[0]));
        K.box('trim', 0.015, 0.02, (ue - ub) * L * 0.8, s * bw * 0.4, H * 0.965, zOf((ub + ue) / 2));
      }
    }
    K.cyl('trim', 0.05, 0.012, -sx, H * 0.48, zOf(0.12), 0, 0, Math.PI / 2, 14);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; K.bolt('chrome', -sx - 0.004, H * 0.48 + Math.sin(a) * 0.065, zOf(0.12) + Math.cos(a) * 0.065); }
    // rear: diffuser fins, tow eye, plate bolts, exhaust hangers, tail LEDs
    const bZ = -L / 2;
    for (let k = 0; k < 8; k++) K.box('trim', 0.012, 0.1, 0.3, (k - 3.5) * W * 0.1, 0.17, bZ + 0.12);
    K.cyl('chrome', 0.03, 0.08, W * 0.2, H * 0.15, bZ - 0.02, Math.PI / 2, 0, 0, 10); K.box('accent', 0.04, 0.12, 0.025, W * 0.2, H * 0.2, bZ - 0.04);
    for (let k = 0; k < 4; k++) K.bolt('chrome', (k % 2 ? 1 : -1) * 0.23, H * (st.rv ? 0.3 : 0.4) + (k > 1 ? 0.04 : -0.04), bZ - 0.03, 'z', 0.008);
    for (let k = 0; k < 4; k++) K.bolt('chrome', (k % 2 ? 1 : -1) * 0.23, H * (st.rv ? 0.36 : 0.245) + (k > 1 ? 0.04 : -0.04), fZ + (st.rv ? 0.19 : 0.02), 'z', 0.008);
    for (let k = 0; k < 3; k++) K.box('rubber', 0.03, 0.08, 0.03, -W * 0.28, 0.24, bZ + 0.3 + k * 0.6);
    K.tube('chrome', [-W * 0.28, 0.2, bZ + 0.1], [-W * 0.1, 0.18, fZ - 0.9], 0.035);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) K.box('tail', 0.035, 0.035, 0.01, s * W * 0.34 + (k - 2.5) * 0.045, H * 0.52, bZ - 0.038);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) K.box('glow', 0.04, 0.012, 0.01, s * W * 0.31 + (k - 2.5) * 0.055, H * 0.42 - 0.085, fZ + 0.012);
    // suspension: lower and upper arms, coil spring rings, dampers, driveshafts
    for (const z of [fz, rz]) for (const s of [-1, 1]) {
      const hx = s * track / 2 * 0.82;
      K.tube('trim', [hx, r * 0.75, z], [s * 0.3, 0.2, z + 0.28], 0.022); K.tube('trim', [hx, r * 0.75, z], [s * 0.3, 0.2, z - 0.28], 0.022);
      K.tube('trim', [hx, r * 1.3, z], [s * 0.36, r * 1.25, z + 0.2], 0.018);
      for (let k = 0; k < 7; k++) K.put('accent', new T.TorusGeometry(0.065, 0.011, 4, 12), s * track / 2 * 0.62, r * 0.9 + k * 0.05, z, Math.PI / 2);
      K.cyl('chrome', 0.022, 0.42, s * track / 2 * 0.62, r * 1.05, z, 0, 0, 0, 8);
      K.tube('chrome', [s * 0.12, r * 0.95, z], [hx, r, z], 0.025);
    }
    // cockpit seen through the glass: roll cage, seats with harnesses, wheel, dash, gear and handbrake levers, pedals, extinguisher
    if (!st.rv) {
      const ub = zOf(Math.min(...st.cabin.map(p => p[0]))), ue = zOf(Math.max(...st.cabin.map(p => p[0]))), cx = bw * 0.39, top = H * 0.95, floor = 0.24;
      const mainZ = ub + (ue - ub) * 0.32, frontZ = ue - 0.12;
      for (const s of [-1, 1]) {
        K.tube('cage', [s * cx, floor, mainZ], [s * cx * 0.9, top, mainZ], 0.02);
        K.tube('cage', [s * cx, belt - 0.05, frontZ + 0.05], [s * cx * 0.88, top, frontZ - 0.35], 0.02);
        K.tube('cage', [s * cx * 0.9, top, mainZ], [s * cx * 0.88, top, frontZ - 0.35], 0.02);
        K.tube('cage', [s * cx, floor + 0.1, mainZ], [s * cx, belt - 0.05, frontZ + 0.05], 0.018);
        K.tube('cage', [s * cx, floor + 0.15, mainZ], [s * cx, belt - 0.1, frontZ], 0.016);
        K.tube('cage', [s * cx, belt - 0.1, mainZ], [s * cx, floor + 0.15, frontZ], 0.016);
        K.tube('cage', [s * cx * 0.9, top - 0.02, mainZ], [s * cx * 0.8, floor + 0.1, mainZ - 0.55], 0.018);
        for (const jz of [mainZ, frontZ - 0.35]) K.put('cage', new T.SphereGeometry(0.03, 6, 4), s * cx * 0.9, top, jz);
        // seat: base, back, two bolsters, headrest, four harness straps
        const sxp = s * 0.36, sz = mainZ + 0.35;
        K.box('seat', 0.42, 0.1, 0.45, sxp, 0.36, sz + 0.1); K.box('seat', 0.42, 0.62, 0.1, sxp, 0.72, sz - 0.12, -0.12);
        for (const b of [-1, 1]) K.box('seat', 0.06, 0.5, 0.14, sxp + b * 0.2, 0.7, sz - 0.08, -0.12);
        K.box('seat', 0.22, 0.14, 0.1, sxp, 1.08, sz - 0.17);
        for (const b of [-1, 1]) { K.box('harness', 0.05, 0.5, 0.01, sxp + b * 0.09, 0.78, sz - 0.04, 0.25); K.box('harness', 0.05, 0.3, 0.01, sxp + b * 0.08, 0.5, sz + 0.12, 1.2); }
      }
      K.tube('cage', [-cx * 0.9, top, mainZ], [cx * 0.9, top, mainZ], 0.02); K.tube('cage', [-cx * 0.88, top, frontZ - 0.35], [cx * 0.88, top, frontZ - 0.35], 0.02);
      K.tube('cage', [-cx * 0.9, top, mainZ], [cx * 0.88, top, frontZ - 0.35], 0.018); K.tube('cage', [-cx, belt - 0.05, frontZ + 0.05], [cx, belt - 0.05, frontZ + 0.05], 0.018);
      // driver on the left (+x): wheel, column, dash, tripmeter, intercom, levers, pedals, extinguisher
      const wz = frontZ - 0.32;
      K.put('trim', new T.TorusGeometry(0.17, 0.018, 6, 20), 0.36, belt + 0.02, wz, -0.35);
      K.tube('trim', [0.36, belt + 0.02, wz], [0.36, belt - 0.12, frontZ], 0.025);
      K.box('trim', bw * 0.82, 0.16, 0.22, 0, belt - 0.06, frontZ - 0.02);
      K.box('glow', 0.16, 0.06, 0.01, -0.3, belt + 0.05, frontZ - 0.12, -0.5); K.box('trim', 0.18, 0.08, 0.04, -0.3, belt + 0.05, frontZ - 0.1, -0.5);
      K.box('trim', 0.1, 0.05, 0.08, 0, belt - 0.05, frontZ - 0.16); K.box('accent', 0.04, 0.04, 0.01, -0.05, belt - 0.04, frontZ - 0.205);
      K.tube('trim', [0.1, 0.32, mainZ + 0.55], [0.12, 0.62, mainZ + 0.48], 0.012); K.put('trim', new T.SphereGeometry(0.03, 6, 4), 0.12, 0.62, mainZ + 0.48);
      K.tube('trim', [0.05, 0.3, mainZ + 0.4], [0.07, 0.6, mainZ + 0.32], 0.014);
      for (let k = 0; k < 3; k++) K.box('chrome', 0.05, 0.08, 0.015, 0.25 + k * 0.08, 0.3, frontZ - 0.05, -0.4);
      K.cyl('accent', 0.05, 0.34, -0.05, 0.4, mainZ + 0.62, Math.PI / 2, 0, 0, 10);
      // spare wheel and tool bag behind the seats
      K.cyl('rubber', r * 0.9, tw * 0.8, 0, 0.32, mainZ - 0.42, 0, 0, 0, 16); K.box('seat', 0.36, 0.16, 0.22, 0.3, 0.3, mainZ - 0.42);
    } else {
      // motorhome: horizontal trim beads along the siding, marker lights, storage hatches with latches, step, hitch
      for (const s of [-1, 1]) {
        for (let k = 0; k < 8; k++) K.box('trim', 0.01, 0.012, L * 0.92, s * (bw / 2 + 0.006), H * (0.2 + k * 0.08), 0);
        for (let k = 0; k < 5; k++) K.box('glow', 0.012, 0.04, 0.08, s * (bw / 2 + 0.01), H * 0.96, zOf(0.1 + k * 0.18));
        for (let k = 0; k < 3; k++) { K.box('trim', 0.01, 0.32, 0.55, s * (bw / 2 + 0.008), H * 0.2, zOf(0.12 + k * 0.24)); K.box('chrome', 0.02, 0.03, 0.06, s * (bw / 2 + 0.014), H * 0.25, zOf(0.12 + k * 0.24) + 0.2); }
      }
      K.box('trim', 0.6, 0.06, 0.3, -(bw / 2 - 0.1), 0.38, zOf(0.53)); K.box('chrome', 0.12, 0.12, 0.3, 0, 0.32, -L / 2 - 0.2);
    }
    const rear = rearDetails(K, st, bw, belt);
    // fill the rest with panel rivets along the belt and the lower door line until there are at least 500 parts
    for (let k = 0; K.count < 500; k++) {
      const s = k % 2 ? 1 : -1, row = (k >> 1) % 2, i = k >> 2;
      K.bolt('chrome', s * (sx + 0.002), st.rv ? H * (0.6 + row * 0.25) : (row ? belt - 0.04 : 0.3), rz + ((i * 0.37) % 1) * (fz - rz), 'x', 0.007);
    }
    K.build(model, mats);
    return { count: K.count, rear };
  }
  function rearDetails(K, st, bw, belt) {
    const { L, W, H, r } = st, bZ = -L / 2, n0 = K.count, rv = !!st.rv, tall = H > 1.7;
    const ty = H * 0.52, z0 = bZ - 0.046; // tail-lamp centre height and the lamp face
    for (const s of [-1, 1]) {
      const cx = s * W * 0.34;
      // lamp internals: 3 reflector cups, 4 lens ribs, an LED light-guide ring, an indicator segment
      for (let k = 0; k < 3; k++) K.cyl('tail', 0.028, 0.012, cx + (k - 1) * 0.09, ty + 0.012, z0 - 0.002, Math.PI / 2, 0, 0, 10);
      for (let k = 0; k < 4; k++) K.box('trim', 0.004, 0.09, 0.006, cx + (k - 1.5) * 0.065, ty, z0 - 0.004);
      for (let k = 0; k < 3; k++) K.put('trim', new T.TorusGeometry(0.034, 0.005, 4, 14), cx + (k - 1) * 0.09, ty + 0.012, z0 - 0.006);
      K.box('accent', 0.08, 0.022, 0.006, cx + s * 0.1, ty - 0.04, z0 - 0.004);
      // reverse lamp, rear fog lamp, bumper reflector
      K.box('glow', 0.07, 0.035, 0.012, cx - s * 0.1, ty - 0.04, z0 - 0.004);
      K.cyl('tail', 0.032, 0.02, s * W * 0.22, H * 0.16, bZ - 0.03, Math.PI / 2, 0, 0, 12);
      K.box('tail', 0.12, 0.025, 0.01, s * W * 0.4, H * 0.24, bZ - 0.035);
      // bumper: 5 fixing bolts each side, a vent with 4 slats, a corner rubbing strip
      for (let k = 0; k < 5; k++) K.bolt('chrome', s * W * (0.08 + k * 0.075), H * 0.12, bZ - 0.03, 'z', 0.007);
      K.box('trim', 0.14, 0.06, 0.012, s * W * 0.32, H * 0.2, bZ - 0.03);
      for (let k = 0; k < 4; k++) K.box('trim', 0.13, 0.006, 0.02, s * W * 0.32, H * 0.18 + k * 0.013, bZ - 0.036);
      K.box('rubber', 0.05, 0.12, 0.04, s * W * 0.46, H * 0.2, bZ + 0.02);
      // mud-flap bracket with 3 bolts, a jacking point, a lashing loop
      K.box('trim', 0.2, 0.025, 0.06, s * (W / 2 - 0.2), r * 1.1, bZ + 0.35 + r * 0.2);
      for (let k = 0; k < 3; k++) K.bolt('chrome', s * (W / 2 - 0.28 + k * 0.08), r * 1.1 - 0.015, bZ + 0.35 + r * 0.2, 'y', 0.007);
      K.box('trim', 0.08, 0.04, 0.08, s * W * 0.36, 0.17, bZ + 0.45);
      K.put('chrome', new T.TorusGeometry(0.025, 0.006, 4, 10), s * W * 0.18, 0.2, bZ - 0.02, 0, Math.PI / 2, 0);
      // hatch / tailgate hinges and gas strut ends
      K.box('trim', 0.05, 0.02, 0.05, s * bw * 0.3, H * (rv ? 0.9 : tall ? 0.94 : 0.9), bZ + 0.04);
      K.tube('chrome', [s * bw * 0.36, H * 0.6, bZ + 0.08], [s * bw * 0.34, H * 0.85, bZ + 0.2], 0.008);
      // sticker panel (scrutineering, tyre-pressure, fire-extinguisher arrow)
      K.box('accent', 0.07, 0.07, 0.004, s * W * 0.14, H * 0.66, bZ - 0.012);
    }
    // number-plate frame (4 edges), 4 screws, plate lamp pair
    const py = H * (rv ? 0.3 : 0.4), pz = bZ - 0.03;
    K.box('trim', 0.56, 0.012, 0.012, 0, py + 0.064, pz); K.box('trim', 0.56, 0.012, 0.012, 0, py - 0.064, pz);
    K.box('trim', 0.012, 0.14, 0.012, -0.28, py, pz); K.box('trim', 0.012, 0.14, 0.012, 0.28, py, pz);
    for (const x of [-0.2, 0.2]) for (const y of [-0.04, 0.04]) K.bolt('chrome', x, py + y, pz - 0.006, 'z', 0.006);
    for (const x of [-0.12, 0.12]) K.box('glow', 0.05, 0.012, 0.02, x, py + 0.078, pz + 0.006);
    // exhaust: twin tips, heat shield with 6 louvres, 2 rubber hangers, a clamp
    for (const o of [-0.06, 0.06]) { K.cyl('chrome', 0.036, 0.12, -W * 0.28 + o, 0.2, bZ - 0.05, Math.PI / 2, 0, 0, 12); K.cyl('trim', 0.028, 0.125, -W * 0.28 + o, 0.2, bZ - 0.052, Math.PI / 2, 0, 0, 10); }
    K.box('chrome', 0.26, 0.008, 0.3, -W * 0.28, 0.27, bZ + 0.2);
    for (let k = 0; k < 6; k++) K.box('trim', 0.24, 0.004, 0.012, -W * 0.28, 0.276, bZ + 0.08 + k * 0.045);
    for (const z of [0.25, 0.5]) K.box('rubber', 0.025, 0.06, 0.025, -W * 0.28, 0.25, bZ + z);
    K.put('chrome', new T.TorusGeometry(0.042, 0.008, 4, 12), -W * 0.28, 0.2, bZ + 0.02);
    // diffuser: 6 more strakes and their 12 rivets
    for (let k = 0; k < 6; k++) { const x = (k - 2.5) * W * 0.07; K.box('trim', 0.008, 0.08, 0.22, x, 0.14, bZ + 0.1); K.bolt('chrome', x, 0.18, bZ + 0.04, 'x', 0.005); K.bolt('chrome', x, 0.18, bZ + 0.16, 'x', 0.005); }
    // tow strap and recovery hook
    K.box('accent', 0.04, 0.16, 0.012, W * 0.1, H * 0.16, bZ - 0.036); K.cyl('chrome', 0.012, 0.08, W * 0.1, H * 0.1, bZ - 0.06, Math.PI / 2, 0, 0, 8);
    // rear window: wiper arm and blade, washer jet, 8 demister lines, a rear-view camera, a shark-fin aerial
    const gy = rv ? H * 0.75 : Math.min(H * 0.92, belt + (H - belt) * 0.45), gz = rv ? bZ - 0.01 : (Math.min(...st.cabin.map(p => p[0])) - 0.5) * L + 0.03;
    K.tube('trim', [0, gy - 0.1, gz - 0.02], [0.32, gy + 0.05, gz - 0.02], 0.008); K.box('rubber', 0.36, 0.014, 0.014, 0.2, gy, gz - 0.03, 0, 0, 0.45);
    K.cyl('chrome', 0.008, 0.02, 0, gy - 0.12, gz - 0.02, Math.PI / 2, 0, 0, 6);
    for (let k = 0; k < 8; k++) K.box('trim', bw * 0.5, 0.003, 0.003, 0, gy - 0.06 + k * 0.022, gz - 0.012);
    K.box('trim', 0.05, 0.03, 0.03, 0, py + 0.11, pz + 0.01); K.cyl('glow', 0.008, 0.01, 0, py + 0.11, pz - 0.006, Math.PI / 2, 0, 0, 8);
    K.box('trim', 0.05, 0.05, 0.16, 0, H * 1.02, bZ + 0.6 + (rv ? 0.3 : 0));
    // third brake light bar segments and a tailgate seam
    for (let k = 0; k < 8; k++) K.box('tail', 0.024, 0.016, 0.008, (k - 3.5) * 0.032, gy + 0.18, gz - 0.016);
    K.box('trim', bw * 0.8, 0.005, 0.005, 0, H * 0.3, bZ - 0.012);
    // pickup / trophy truck bed: tie-down hooks and spare-wheel cradle
    if (st.bed) { const [b0, b1] = st.bed; for (let k = 0; k < 4; k++) K.put('chrome', new T.TorusGeometry(0.03, 0.007, 4, 10), (k % 2 ? 1 : -1) * bw * 0.4, H * 0.58, (b0 + (b1 - b0) * (k > 1 ? 0.85 : 0.15) - 0.5) * L, 0, Math.PI / 2, 0); K.cyl('rubber', r * 0.95, st.tw * 0.9, 0, H * 0.58 + st.tw * 0.45, ((b0 + b1) / 2 - 0.5) * L, 0, 0, 0, 18); }
    return K.count - n0;
  }
  function buildCar(def, opts = {}) {
    const st = { ...STYLES[def.style] };
    if (def.wing) st.wing = def.wing;
    def._doors = st.doors;
    const { L, W, H, r, tw } = st;
    const root = new T.Group();
    const model = new T.Group(); root.add(model);
    const livery = opts.ghost ? null : drawLivery(def);
    const paint = new T.MeshStandardMaterial({ map: livery, color: '#e6e6e6', roughness: 0.4, metalness: 0.08 });
    const plainPaint = new T.MeshStandardMaterial({ color: new T.Color(def.colors[0]).multiplyScalar(0.9), roughness: 0.42, metalness: 0.05, side: T.DoubleSide });
    const accent = new T.MeshStandardMaterial({ color: def.colors[1], roughness: 0.42, metalness: 0.05 });
    const glass = new T.MeshStandardMaterial({ color: '#16202a', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.62 });
    const trim = new T.MeshStandardMaterial({ color: '#16171a', roughness: 0.55, metalness: 0.2 });
    const wellMat = new T.MeshStandardMaterial({ color: '#070708', roughness: 1 });
    const chromeMat = new T.MeshStandardMaterial({ color: '#d4d7db', roughness: 0.18, metalness: 1 });
    const mats = {
      tire: new T.MeshStandardMaterial({ map: tireTexture(), roughness: 0.9 }),
      rim: new T.MeshStandardMaterial({ color: def.rim, roughness: 0.32, metalness: 0.75 }),
      rimDark: new T.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.5, metalness: 0.5 }),
      disc: new T.MeshStandardMaterial({ color: '#5a5a5e', roughness: 0.35, metalness: 0.9 }),
      caliper: new T.MeshStandardMaterial({ color: '#d61d1d', roughness: 0.4, metalness: 0.3 }),
    };
    const bevel = st.bevel || 0.1, bw = W * 0.88;
    const belt = Math.min(...st.cabin.map(p => p[1])) * H;
    const body = new T.Mesh(extrude(chaikin(st.body, st.rv ? 1 : 2), L, H, bw, bevel, true, st.rv ? null : { y0: belt - 0.25, y1: belt + 0.05, k: 0.05 }), paint); body.castShadow = true; model.add(body);
    if (st.rv) {}
    else {
    const cabTaper = { y0: belt, y1: H, k: 0.2 };
    const cab = new T.Mesh(extrude(chaikin(st.cabin, 1), L, H, bw * 0.88, 0.07, false, cabTaper), glass); cab.castShadow = true; model.add(cab);
    const [r0, r1] = st.roof;
    const roofPts = [[r0, 0.955], [r0 + 0.012, 1.008], [r1 - 0.012, 1.008], [r1, 0.955]];
    const roof = new T.Mesh(extrude(roofPts, L, H, bw * 0.86, 0.06, true, cabTaper), paint); roof.castShadow = true; model.add(roof);
    // pillars in body colour so the glasshouse reads as a car, leaning in with the tumblehome
    const lean = Math.atan2(bw * 0.44 * 0.2, H - belt);
    const pill = (u, w) => { const pz = (u - 0.5) * L; for (const s of [-1, 1]) { const b = box(0.035, (H - belt) * 0.9, w, plainPaint, s * bw * 0.44 * 0.9, belt + (H - belt) * 0.47, pz); b.rotation.z = s * lean; model.add(b); } };
    pill((r1 + st.cabin[st.cabin.length - 1][0]) / 2, 0.09); pill((r0 + r1) / 2 + 0.02, 0.07);
    }
    if (!st.rv) model.add(box(bw * 0.95, 0.16, L * 0.86, trim, 0, 0.16, 0));
    // splitter & diffuser
    model.add(box(W * 0.92, 0.04, 0.3, trim, 0, 0.13, L / 2 - 0.12));
    model.add(box(W * 0.8, 0.12, 0.18, trim, 0, 0.2, -L / 2 + 0.06));
    // wheel positions
    const fz = (st.fu - 0.5) * L, rz = (st.ru - 0.5) * L, track = W - tw * 0.95;
    const wheels = [];
    for (const [z, front] of [[fz, true], [rz, false]]) for (const side of [1, -1]) {
      const wv = wheel(st, def, side, mats);
      wv.pivot.position.set(side * track / 2, r, z); model.add(wv.pivot);
      wheels.push({ ...wv, front, left: side > 0, baseY: r });
      // flare
      const fg = new T.CylinderGeometry(r * 1.2, r * 1.2, tw + 0.08, 18, 1, true, 0, Math.PI); fg.rotateZ(Math.PI / 2);
      const fl = new T.Mesh(fg, plainPaint); fl.position.set(side * (track / 2 - 0.01), r + 0.02, z); fl.castShadow = true; model.add(fl);
      // dark wheel well behind the tyre, so the arch reads as an opening
      const wg = new T.CylinderGeometry(r * 1.14, r * 1.14, 0.03, 22, 1, false, 0, Math.PI); wg.rotateZ(Math.PI / 2);
      const well = new T.Mesh(wg, wellMat); well.position.set(side * (bw / 2 + 0.006), r + 0.03, z); model.add(well);
      // mudflap
      model.add(box(tw * 0.9, 0.3, 0.02, accent, side * track / 2, 0.2, z - r - 0.08));
    }
    // wing
    const wingY = H;
    if (st.wing === 'big') {
      const wz = (st.roof[0] - 0.5) * L - 0.12;
      model.add(box(W * 0.98, 0.04, 0.42, trim, 0, wingY + 0.06, wz - 0.12));
      model.add(box(W * 0.98, 0.03, 0.2, accent, 0, wingY + 0.16, wz - 0.22));
      for (const s of [-1, 1]) model.add(box(0.025, 0.2, 0.44, trim, s * W * 0.49, wingY + 0.08, wz - 0.16));
      for (const s of [-1, 1]) model.add(box(0.05, 0.14, 0.12, trim, s * W * 0.22, wingY - 0.02, wz - 0.02));
    } else if (st.wing === 'small') {
      const wz = (st.roof[0] - 0.5) * L - 0.08;
      model.add(box(W * 0.82, 0.04, 0.3, trim, 0, H * 0.99, wz - 0.1));
    } else if (st.wing === 'boot') {
      model.add(box(W * 0.9, 0.04, 0.3, plainPaint, 0, H * 0.82, -L / 2 + 0.22));
      for (const s of [-1, 1]) model.add(box(0.04, 0.16, 0.08, trim, s * W * 0.32, H * 0.73, -L / 2 + 0.22));
    } else if (st.wing === 'lip') {
      model.add(box(W * 0.86, 0.05, 0.16, trim, 0, H * 0.74, -L / 2 + 0.08));
    }
    if (st.scoop) model.add(box(0.36, 0.08, 0.5, trim, 0, H * 1.0, (st.roof[0] + st.roof[1]) / 2 * L - L / 2 + 0.1));
    // lights
    const headMat = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 0.8, roughness: 0.1 });
    const tailMat = new T.MeshStandardMaterial({ color: '#3a0505', emissive: '#ff1a10', emissiveIntensity: 0.6, roughness: 0.2 });
    const frontY = H * 0.42, frontZ = L / 2 - 0.02;
    for (const s of [-1, 1]) {
      // headlight unit: dark housing, two lit reflectors, a daytime-running strip
      model.add(box(0.4, 0.16, 0.1, trim, s * W * 0.31, frontY, frontZ - 0.05));
      for (const o of [-0.09, 0.09]) { const rf = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.03, 18), headMat); rf.rotation.x = Math.PI / 2; rf.position.set(s * W * 0.31 + o, frontY + 0.01, frontZ + 0.005); model.add(rf); }
      const drl = new T.Mesh(new T.BoxGeometry(0.34, 0.022, 0.02), headMat); drl.position.set(s * W * 0.31, frontY - 0.062, frontZ + 0.005); model.add(drl);
      // tail light: housing and lens
      model.add(box(0.34, 0.13, 0.05, trim, s * W * 0.34, H * 0.52, -L / 2 + 0.01));
      const tl = new T.Mesh(new T.BoxGeometry(0.3, 0.1, 0.03), tailMat); tl.position.set(s * W * 0.34, H * 0.52, -L / 2 - 0.02); model.add(tl);
      // door mirror on its stalk
      if (!st.rv) {
        const mu = st.cabin[st.cabin.length - 1][0] - 0.03, mz = (mu - 0.5) * L, mx = s * (bw / 2 * 0.95 + 0.1);
        model.add(box(0.1, 0.025, 0.04, trim, s * (bw / 2 * 0.95 + 0.03), belt + 0.06, mz));
        model.add(box(0.16, 0.1, 0.085, plainPaint, mx, belt + 0.09, mz));
        model.add(box(0.13, 0.075, 0.01, glass, mx, belt + 0.09, mz - 0.045));
      }
    }
    if (st.rv) for (const s of [-1, 1]) { // big camper mirrors on arms
      model.add(box(0.35, 0.03, 0.03, chromeMat, s * (bw / 2 + 0.17), H * 0.72, L / 2 - 0.35));
      model.add(box(0.06, 0.28, 0.16, trim, s * (bw / 2 + 0.34), H * 0.72, L / 2 - 0.35));
    }
    // grille, number plates, exhaust, tow hooks, aerial, trim strip under the windows
    if (!st.rv) {
      const gm = new T.MeshStandardMaterial({ map: grilleTexture(), roughness: 0.7 });
      const gr = new T.Mesh(new T.PlaneGeometry(W * 0.4, H * 0.08), gm); gr.position.set(0, H * 0.315, L / 2 + 0.008); model.add(gr);
      model.add(box(0.06, 0.05, 0.06, accent, W * 0.3, H * 0.17, L / 2 + 0.02));
      const ub = Math.min(...st.cabin.map(p => p[0])), ue = Math.max(...st.cabin.map(p => p[0]));
      for (const s of [-1, 1]) model.add(box(0.02, 0.03, (ue - ub) * L * 0.92, chromeMat, s * (bw / 2 * 0.955 + 0.004), belt + 0.005, ((ub + ue) / 2 - 0.5) * L));
      const ant = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.45, 5), trim); ant.position.set(bw * 0.2, H + 0.2, (st.roof[0] - 0.5) * L + 0.25); model.add(ant);
    }
    const pm = new T.MeshStandardMaterial({ map: plateTexture(st.rv ? 'RMH 84' : 'APEX ' + def.num), roughness: 0.5 });
    const fp = new T.Mesh(new T.PlaneGeometry(0.52, 0.115), pm); fp.position.set(0, H * (st.rv ? 0.36 : 0.245), L / 2 + (st.rv ? 0.18 : 0.014)); model.add(fp);
    const rp = new T.Mesh(new T.PlaneGeometry(0.52, 0.115), pm); rp.rotation.y = Math.PI; rp.position.set(0, H * (st.rv ? 0.3 : 0.4), -L / 2 - 0.026); model.add(rp);
    const ex = new T.Mesh(new T.CylinderGeometry(0.048, 0.048, 0.22, 14, 1, true), chromeMat); ex.rotation.x = Math.PI / 2; ex.position.set(-W * 0.28, 0.2, -L / 2 - 0.04); model.add(ex);
    model.add(box(0.06, 0.05, 0.06, accent, -W * 0.3, H * 0.17, -L / 2 - 0.02));
    const detailMats = { chrome: chromeMat, trim, rubber: mats.tire, accent, glow: headMat, tail: tailMat,
      cage: new T.MeshStandardMaterial({ color: '#c8cbd0', roughness: 0.35, metalness: 0.7 }),
      seat: new T.MeshStandardMaterial({ color: '#1d1e22', roughness: 0.9 }),
      harness: new T.MeshStandardMaterial({ color: def.colors[1], roughness: 0.8 }) };
    const dres = addDetails(model, st, bw, belt, detailMats, def), details = dres.count + 28; // + wheel hardware
    // roof light pod (night stages)
    const pod = new T.Group();
    const podBar = box(W * 0.7, 0.08, 0.1, trim, 0, 0, 0); pod.add(podBar);
    for (let k = 0; k < 4; k++) { const l = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.06, 14), headMat); l.rotation.x = Math.PI / 2; l.position.set((k - 1.5) * W * 0.17, 0.02, 0.06); pod.add(l); }
    pod.position.set(0, H * 0.6, L / 2 - 0.15); pod.visible = false; model.add(pod);

    // shift model so the centre of gravity sits between the axles at the origin
    const cogH = st.cogH || 0.47;
    // gravel-spec ride height: the body sits higher on its wheels; wheel centres stay where the physics puts them
    const lift = 0.07;
    // weight distribution: the centre of gravity sits nearer the heavier axle, so the body moves back or forward over it
    const shift = ((opts.fwdBias ?? 0.5) - 0.5) * (fz - rz);
    model.position.set(0, -cogH + lift, -(fz + rz) / 2 - shift);
    for (const w of wheels) { w.pivot.position.y -= lift; w.baseY -= lift; }

    if (opts.ghost) {
      const gm = new T.MeshBasicMaterial({ color: '#8fdcff', transparent: true, opacity: 0.26, depthWrite: false });
      root.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; } });
    }
    return {
      root, model, wheels, pod, headMat, tailMat, details, rearDetails: dres.rear,
      dims: { L, W, H, r, tw, track, wb: fz - rz, cogH, shift, frontZ: frontZ - (fz + rz) / 2 - shift, frontY: frontY - cogH },
    };
  }
  return { STYLES, buildCar }; }
  const fac = (T) => { let f = FACT.get(T); if (!f) { f = factory(T); FACT.set(T, f); } return f; };

  // ------------------------------------------------------------------ the vehicles
  // name | category | body style | colours | livery | number | kg | hp | km/h | drive | cylinders | sound | year | words
  const SEC = { R1: 'Rally1', R2: 'Rally2', R3: 'Rally3', R4: 'Rally4' };
  const ROWS = `Toyota GR Yaris Rally1|Rally1|hatch|f2f2f2,d1192a,121212|swoosh|33|1260|500|205|4wd|4|four|2026|Hybrid Rally1: a 1.6-litre turbo four plus a 100 kW electric boost out of every corner. The car to beat.
Hyundai i20 N Rally1|Rally1|hatch|0b1f3f,ff6a13,ffffff|chevron|8|1260|500|205|4wd|4|four|2026|Wide arches, a huge rear wing and the same hybrid punch as the Yaris. Loves fast gravel.
Ford Puma Rally1|Rally1|hatch|f2f2f2,1d4fd8,121212|split|22|1260|500|205|4wd|4|four|2026|M-Sport's crossover-shaped Rally1. Built in Cumbria, flat out in Finland.
Skoda Fabia RS Rally2|Rally2|hatch|1a6f3c,f2f2f2,a8d45a|swoosh|23|1230|290|195|4wd|4|four|2026|The most raced car in WRC2. Turbo four, sequential box, four-wheel drive and no fuss.
Toyota GR Yaris Rally2|Rally2|hatch|f2f2f2,d1192a,121212|chevron|27|1230|290|195|4wd|3|four|2026|A three-cylinder turbo Rally2 car that went straight to the title in its second year.
Hyundai i20 N Rally2|Rally2|hatch|0b1f3f,f2f2f2,ff6a13|stripes|35|1230|290|195|4wd|4|four|2026|Rally2 spec i20: short, stiff and very quick on tarmac.
Citroen C3 Rally2|Rally2|hatch|c8102e,f2f2f2,111111|classic|32|1230|290|195|4wd|4|four|2026|Soft-riding and forgiving. Good on rough roads where others break.
Ford Fiesta Rally2|Rally2|smallhatch|f2f2f2,163f8f,e2231a|split|39|1230|290|195|4wd|3|four|2026|M-Sport's Rally2 Fiesta: a 1.5-litre three with a lot of mid-range.
Lancia Ypsilon Rally2 HF Integrale|Rally2|smallhatch|0f2a5c,f2f2f2,d6b24c|stripes|24|1230|290|195|4wd|4|four|2026|Lancia's return to the World Rally Championship, in WRC2, wearing the HF Integrale badge again.
Ford Fiesta Rally3|Rally3|smallhatch|f2f2f2,1d4fd8,f5c400|swoosh|60|1210|260|185|4wd|3|four|2021|The first Rally3 car and the Junior WRC car. Four-wheel drive on a budget.
Renault Clio Rally3|Rally3|smallhatch|f5c400,111111,f2f2f2|chevron|64|1210|260|185|4wd|3|four|2023|Renault's first four-wheel-drive Clio, built by Alpine in Dieppe.
Peugeot 208 Rally4|Rally4|smallhatch|1d1d1d,0f8ad1,f2f2f2|split|71|1080|212|180|fwd|3|four|2020|Front-wheel drive and a turbo three. Brake late and let the diff pull you round.
Renault Clio Rally4|Rally4|smallhatch|f2f2f2,f5c400,111111|stripes|72|1080|212|180|fwd|3|four|2021|A favourite in national championships: light, nimble and happy sideways.
Opel Corsa Rally4|Rally4|smallhatch|f5d300,111111,f2f2f2|swoosh|73|1080|212|180|fwd|3|four|2021|Opel's Rally4 car, the base of a whole one-make cup.
Lancia Ypsilon Rally4 HF|Rally4|smallhatch|0f2a5c,f2f2f2,d6b24c|classic|74|1080|212|180|fwd|3|four|2024|The car that brought Lancia back to rallying, with front-wheel drive.
Ford Fiesta Rally4|Rally4|smallhatch|f2f2f2,e2231a,163f8f|chevron|75|1080|212|180|fwd|3|four|2019|M-Sport's front-drive Fiesta for young drivers on their way up.
Typhoon S1|Group B|boxy|f2f2f2,c8102e,f5c400|stripes|1|1100|520|215|4wd|5|four|1985|An eighties monster: five cylinders, a turbo the size of a melon and a wing to match.
Pulse 205|Group B|smallhatch|f4f4f4,2d6cdf,e2231a|stripes|2|1020|450|205|4wd|4|four|1985|Mid-engined, tiny and terrifying. Wins everything when it stays on the road.
Fury 037|Group B|wedge|d3121b,f2f2f2,111111|classic|3|1000|330|210|rwd|4|four|1983|The last rear-drive winner. Supercharged and sharp as a knife on tarmac.
Mirage S4|Group B|boxy|e8e8e8,00418f,e2231a|chevron|5|1200|560|215|4wd|4|four|1986|Turbo and supercharger together, so there is no lag anywhere.
Comet 6R|Group B|smallhatch|f3f3f3,11366b,d71920|split|6|1100|420|205|4wd|6|six|1986|A V6 in the middle of a city car. Loud, squat and brilliant.
Kaze Evo|Group A|sedan|f2f2f2,d0102a,111111|swoosh|7|1230|300|205|4wd|4|four|1998|A nineties saloon legend with a clever centre differential.
Pleiad STI|Group A|sedan|123c8c,f5c400,ffffff|classic|55|1230|300|205|4wd|4|flat6|1997|Flat-four burble, gold wheels, blue paint. You can hear it coming.
Corona GT4|Group A|boxy|f2f2f2,d7261e,111111|split|9|1210|295|200|4wd|4|four|1993|The coupe that won the drivers' title and nearly the makes as well.
Integra HF|Group A|boxy|f2f2f2,d81e2a,173f8a|stripes|10|1200|290|200|4wd|4|four|1992|Six titles in a row and boxed arches you could shelter under.
Sirocco RS|Group A|sedan|151515,f2f2f2,e2231a|chevron|12|1230|300|205|4wd|4|four|1999|A wide-track saloon that loved the Acropolis.
Blitz RX|Rallycross|hatch|111111,ffd800,ffffff|swoosh|91|1300|600|200|4wd|4|four|2024|Rallycross supercar: nought to sixty in under two seconds and a joker lap to burn.
Kinetic RX1|Rallycross|hatch|f2f2f2,8be04e,111111|chevron|92|1300|600|200|4wd|4|four|2024|Short-shift, launch hard, lean on the next car.
Volta RX|Rallycross|smallhatch|2dd4bf,111111,ffffff|split|93|1250|580|195|4wd|4|four|2024|Small, light and quick off the line.
Hornet RX|Rallycross|hatch|ff6a13,1d1d1d,ffffff|stripes|94|1300|620|200|4wd|4|four|2024|All wing and flares. Flies over the gravel jump.
Shard RX|Rallycross|smallhatch|6a2fc9,f5c400,ffffff|classic|95|1280|600|200|4wd|4|four|2024|A cup-winning hatch with a bark like a cannon.
Erg Runner|Rally raid|trophy|e8d9b5,8a3b12,1e1e1e|swoosh|201|2000|400|180|4wd|8|v8|2025|A desert prototype for two-week marathons. Big tyres, big tank, big heart.
Sahara Hunter|Rally raid|trophy|f2f2f2,c8102e,111111|split|202|2000|400|180|4wd|6|six|2025|Twin-turbo V6, three spare wheels and a navigator who never sleeps.
Atacama T1|Rally raid|suv|f5c400,111111,ffffff|chevron|203|2000|390|180|4wd|6|six|2025|Built for the highest dunes in the world.
Rub al Khali|Rally raid|trophy|d64b1f,f2f2f2,26323f|stripes|204|2050|410|180|4wd|8|v8|2025|Floats over soft sand where others dig in.
Gobi Raider|Rally raid|suv|5b6b2f,f2f2f2,f5c400|classic|205|1950|380|175|4wd|6|six|2025|Steppe, rock and river crossings, every day for two weeks.
Baja Brute|Trophy trucks|trophy|f2f2f2,e2231a,111111|swoosh|101|2050|850|210|rwd|8|v8|2024|Nine hundred horsepower, a metre of suspension travel and no fear of anything.
Mesa Hammer|Trophy trucks|trophy|1b1b1b,ffb000,ffffff|stripes|102|2100|880|210|rwd|8|v8|2024|The loudest thing in the desert.
Dune Ranger|Trophy trucks|trophy|e8d9b5,8a3b12,1e1e1e|split|103|2050|820|205|rwd|8|v8|2024|Long-travel king of the whoops.
Sidewinder TT|Trophy trucks|trophy|0f5a9c,f2f2f2,f5c400|chevron|104|2000|800|205|rwd|8|v8|2024|Lighter and quicker to turn than the rest.
Coyote Six|Trophy trucks|trophy|5b6b2f,f2f2f2,d64b1f|classic|105|2050|760|200|rwd|6|six|2024|A six-cylinder truck that keeps up on the twisty bits.
Ridgeback T1|Pickups|pickup|c0392b,f2f2f2,1b1b1b|stripes|111|2150|300|175|4wd|6|six|2025|A work truck with the bed full of spare tyres.
Haulmark 250|Pickups|pickup|f2f2f2,1d4fd8,111111|swoosh|112|2250|400|180|4wd|8|v8|2025|Full-size, full power, full of mud.
Prairie Dog|Pickups|pickup|d9b13b,3b2a14,ffffff|classic|113|1950|250|170|rwd|6|six|2025|Rear-drive and tail-happy when the bed is empty.
Granite HD|Pickups|pickup|4a4f55,ff6a13,ffffff|split|114|2500|450|170|4wd|8|diesel|2025|Heavy-duty diesel. Pulls anything, stops slowly.
Tundra Fox|Pickups|pickup|2c5e3f,f2f2f2,e8c547|chevron|115|2100|330|175|4wd|6|six|2025|Light pickup with off-road tyres and a winch.
Atlas Trek|SUVs|suv|2b2f36,e0263f,ffffff|swoosh|121|1950|320|190|4wd|6|six|2025|A family SUV turned into a rally weapon.
Summit XR|SUVs|suv|f2f2f2,16784a,111111|split|122|2000|380|200|4wd|6|six|2025|Long-travel springs and a big turbo six.
Nomad 4x4|SUVs|suv|c8b48a,5a4632,ffffff|stripes|123|2050|280|175|4wd|4|diesel|2025|Locking differentials and a snorkel. Goes anywhere slowly.
Glacier Sport|SUVs|suv|cfe3f2,1b3a6b,ff5a1f|chevron|124|1850|340|200|4wd|6|six|2025|Studded tyres and heated everything. Made for snow.
Canyon RS|SUVs|suv|a0281e,1b1b1b,f5c400|classic|125|1950|360|195|4wd|8|v8|2025|A V8 SUV that likes to dance.
Longroof 850|Estates|wagon|f2f2f2,1d4fd8,f5c400|stripes|131|1450|300|220|4wd|5|four|2025|The fast family wagon. Room for the dog and a set of spare tyres.
Avant Quattro|Estates|wagon|1b1b1b,e2231a,ffffff|swoosh|132|1600|450|240|4wd|5|four|2025|Five cylinders and a long roof. Fast on any road.
Touring RS|Estates|wagon|0d1f3c,ffd22e,ffffff|chevron|133|1550|400|235|4wd|6|six|2025|A straight-six estate that will drift if you ask.
Kombi GT|Estates|wagon|8be04e,141414,ffffff|split|134|1400|280|215|4wd|4|four|2025|Light and agile for a wagon.
Shootbrake 5|Estates|wagon|7a1d2b,f2f2f2,c9a24a|classic|135|1650|500|250|rwd|8|v8|2025|A V8 shooting brake for the long way home.
Vortice V10|Supercars|super|f5c400,111111,ffffff|stripes|141|1550|640|325|4wd|10|v12|2025|A screaming V10 behind your head and four-wheel drive under you.
Scorpio GT|Supercars|super|d3121b,f2f2f2,111111|swoosh|142|1500|720|330|rwd|8|v8|2025|Rear-drive twin-turbo V8. Needs respect on gravel.
Aurelia Zero|Supercars|super|f2f2f2,00418f,ff5a1f|chevron|143|1600|780|340|4wd|12|v12|2025|Twelve cylinders and a top speed nobody has reached on a stage.
Nightjar R|Supercars|super|121212,2dd4bf,ffffff|split|144|1450|600|315|4wd|6|flat6|2025|A rear-engined flat-six that turns on a coin.
Tempesta S|Supercars|coupe|ff6a13,141414,ffffff|classic|145|1500|620|310|rwd|8|v8|2025|Front-engined, long-nosed and very fast in a straight line.
Volta E1|Electric|hatch|f2f2f2,2dd4bf,111111|swoosh|191|1600|430|220|4wd|0|electric|2026|An electric rally hatch with instant torque and a silent charge.
Ampere GT|Electric|coupe|0d1f3c,2dd4bf,ffffff|chevron|192|1900|700|260|4wd|0|electric|2026|Four motors, one on each wheel, and a whine like a jet.
Ion Storm|Electric|super|e8e8e8,6a2fc9,ffd22e|split|193|1800|1000|300|4wd|0|electric|2026|A thousand horsepower and no gearbox at all.
Watt Wagon|Electric|wagon|2b2f36,8be04e,ffffff|stripes|194|2000|500|230|4wd|0|electric|2026|The quiet estate that embarrasses sports cars.
Spark Coil|Electric|smallhatch|ff2a6d,141414,ffffff|classic|195|1300|250|180|fwd|0|electric|2026|A tiny electric hatch, nippy and cheap to run.`;
  const OFF = { Rally1: 0.6, Rally2: 0.6, Rally3: 0.6, Rally4: 0.55, 'Group B': 0.55, 'Group A': 0.55, Rallycross: 0.5, 'Rally raid': 0.92, 'Trophy trucks': 0.95, Pickups: 0.72, SUVs: 0.7, Estates: 0.4, Supercars: 0.1, Electric: 0.3 };
  const PICKUP = { trophy: 1, pickup: 1, suv: 1 };
  const slug = (n) => 'c_' + n.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const SPECS = ROWS.split('\n').map((l) => {
    const [name, cat, style, col, pattern, num, kg, hp, kmh, drive, cyl, sound, year, desc] = l.split('|'), colors = col.split(',').map((c) => '#' + c), y = +year;
    return { name, cat, style, colors, pattern, num: +num, kg: +kg, hp: +hp, kmh: +kmh, drive, cyl: +cyl, sound, year: y, desc };
  });
  const STY = { // sizes, mirrored from the builder's body styles, so specs exist before any three.js is loaded
    hatch: [4.15, 1.9, 1.38, 0.345, 0.815, 0.19], smallhatch: [3.95, 1.82, 1.42, 0.33, 0.83, 0.17], sedan: [4.45, 1.84, 1.4, 0.335, 0.8, 0.2], wedge: [3.8, 1.84, 1.14, 0.335, 0.79, 0.2], boxy: [4.1, 1.8, 1.36, 0.32, 0.8, 0.19],
    pickup: [5.3, 2.0, 1.9, 0.4, 0.82, 0.2], trophy: [5.0, 2.35, 1.85, 0.5, 0.83, 0.19], suv: [4.6, 1.95, 1.78, 0.38, 0.8, 0.2], wagon: [4.75, 1.82, 1.43, 0.335, 0.81, 0.19], coupe: [4.55, 1.9, 1.3, 0.345, 0.79, 0.19], super: [4.5, 2.0, 1.14, 0.35, 0.79, 0.2] };
  for (const d of SPECS) {
    const [L, W, H, r, fu, ru] = STY[d.style], elec = d.sound === 'electric', group = d.cat, off = OFF[group] ?? 0.4;
    Object.assign(d, { id: slug(d.name), proc: d.style, body: PICKUP[d.style] ? 'pickup' : 'sports', L, W, H, WB: +((fu - ru) * L).toFixed(3), c1: d.colors[0], c2: d.colors[1], f: [], small: false, group,
      kind: d.year + ' ' + (/^Rally\d/.test(group) ? group + ' car' : { 'Group B': 'Group B car', 'Group A': 'Group A car', Rallycross: 'rallycross car', 'Rally raid': 'rally-raid prototype', 'Trophy trucks': 'trophy truck', Pickups: 'pickup', SUVs: 'SUV', Estates: 'estate', Supercars: 'supercar', Electric: 'electric car' }[group]),
      power: elec ? 'electric' : 'petrol', offroad: off, grip: +(1.12 + (group === 'Supercars' ? 0.06 : 0) - (PICKUP[d.style] ? 0.04 : 0)).toFixed(3), brakeG: group === 'Supercars' ? 1.05 : 0.98, tough: +(0.9 + Math.min(1, d.kg / 2200) * 0.5 + (off > 0.8 ? 0.2 : 0)).toFixed(2),
      layout: d.style === 'super' || d.style === 'wedge' ? 'mid engine' : 'front engine', wheels: 4, gears: elec ? 1 : /^Rally1$/.test(group) ? 5 : 6, wheelR: r, modern: 1,
      wing: /^Rally[12]$|Rallycross|Group B/.test(group) ? 'big' : undefined,
      fit: { s: {}, w: Object.assign({ cls: 'modern' }, d.drive === 'fwd' ? { drive: 'FWD' } : {}), o: d.drive === 'fwd' ? { drive: 'FWD' } : {} } });
    if (d.drive === 'fwd') d.drive = 'fwd';
  }
  Kit.MODERN_SPECS = SPECS; Kit.MODERN_GROUPS = [...new Set(SPECS.map((s) => s.group))];

  // ------------------------------------------------------------------ building one, in the same shape of answer as Kit.buildClassic
  function procBuild(T, s) {
    const F = fac(T), st = F.STYLES[s.proc], def = { name: s.name, style: s.proc, colors: s.colors, pattern: s.pattern, num: s.num, rim: s.colors[2] === '#ffffff' ? '#1c1c1e' : s.colors[2], wing: s.wing };
    const car = F.buildCar(def, { fwdBias: 0.5 }), { L, W, H, r, tw } = st, fz = (st.fu - 0.5) * L, rz = (st.ru - 0.5) * L, zm = (fz + rz) / 2, lift = 0.07, track = W - tw * 0.95;
    const model = car.model; model.position.set(0, lift, -zm); const body = new T.Group(); body.add(model);
    const wheels = car.wheels.map((w) => { model.remove(w.pivot); const side = w.left ? 1 : -1, z = (w.front ? fz : rz) - zm; w.pivot.position.set(side * track / 2, r, z); return { group: w.pivot, spin: w.spin, x: side * track / 2, z, r, w: tw, front: w.front, side }; });
    return { body, wheels, lights: [[W * 0.31, H * 0.42, L / 2 - zm], [-W * 0.31, H * 0.42, L / 2 - zm]], exhaust: [-W * 0.28, 0.2, -L / 2 - zm - 0.05], seatY: H * 0.55, hoodY: H * 0.6, num: null, spec: s, details: car.details };
  }

  // ------------------------------------------------------------------ a hundred more parts on the back of every other vehicle
  // Each part is placed by casting a ray at the vehicle's own tail, so it sits on the real surface, whatever the shape.
  function rearPass(T, out, s, mat) {
    try {
      const body = out && out.body; if (!body || s.small || s.proc || out.rear) return out;
      const tris = [], m = new T.Matrix4(), v = new T.Vector3(); body.updateMatrixWorld(true); const inv = new T.Matrix4().copy(body.matrixWorld).invert();
      body.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const mt = Array.isArray(o.material) ? o.material[0] : o.material; if (mt && (mt.visible === false || mt.transparent && mt.opacity < 0.9)) return; m.multiplyMatrices(inv, o.matrixWorld); const g = o.geometry, p = g.attributes.position, ix = g.index; const n = ix ? ix.count : p.count, at = (i) => { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); return [v.x, v.y, v.z]; }; for (let i = 0; i + 2 < n; i += 3) tris.push(at(i), at(i + 1), at(i + 2)); });
      if (tris.length < 12) return out;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of tris) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
      const W = x1 - x0, H = y1 - y0, Lz = z1 - z0; if (W < 0.85 || H < 0.4) return out;
      // bin the triangles of the back third by x, y so each ray only meets a few
      const NB = 16, bins = Array.from({ length: NB * NB }, () => []), bx = (x) => Math.max(0, Math.min(NB - 1, Math.floor((x - x0) / W * NB))), by = (y) => Math.max(0, Math.min(NB - 1, Math.floor((y - y0) / H * NB)));
      for (let i = 0; i < tris.length; i += 3) { const a = tris[i], b = tris[i + 1], c = tris[i + 2]; if (Math.min(a[2], b[2], c[2]) > z0 + Lz * 0.4) continue; for (let gx = bx(Math.min(a[0], b[0], c[0])); gx <= bx(Math.max(a[0], b[0], c[0])); gx++) for (let gy = by(Math.min(a[1], b[1], c[1])); gy <= by(Math.max(a[1], b[1], c[1])); gy++) bins[gy * NB + gx].push(i); }
      const hit = (x, y) => { let best = null; for (const i of bins[by(y) * NB + bx(x)]) { const a = tris[i], b = tris[i + 1], c = tris[i + 2]; // ray from behind along +z: barycentric test in x, y
          const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, l3 = 1 - l1 - l2; if (l1 < 0 || l2 < 0 || l3 < 0) continue; const z = l1 * a[2] + l2 * b[2] + l3 * c[2]; if (best === null || z < best) best = z; } return best; };
      const K = {}, sc = Math.max(0.5, Math.min(1.5, W / 1.8)), cx = (x0 + x1) / 2; let count = 0;
      const put = (name, g, x, y, dz = 0) => { const z = hit(x, y); if (z === null || z > z0 + Lz * 0.4) return; g.translate(x, y, z - 0.004 - dz); (K[name] = K[name] || []).push(g.index ? g.toNonIndexed() : g); count++; };
      const bx2 = (n, w, h, d, X, Y, rz = 0) => { const g = new T.BoxGeometry(w * sc, h * sc, d * sc); if (rz) g.rotateZ(rz); put(n, g, X, Y, d * sc / 2); };
      const cy2 = (n, r, d, X, Y, seg = 10) => { const g = new T.CylinderGeometry(r * sc, r * sc, d * sc, seg); g.rotateX(Math.PI / 2); put(n, g, X, Y, d * sc / 2); };
      const tor = (n, r, t, X, Y) => put(n, new T.TorusGeometry(r * sc, t * sc, 4, 12), X, Y, t * sc);
      const X = (f) => cx + f * W / 2, Y = (f) => y0 + f * H;
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 6; k++) cy2('chrome', 0.008, 0.012, X(sd * (0.12 + k * 0.12)), Y(0.2), 6);            // bumper bolts
        cy2('tail', 0.035, 0.012, X(sd * 0.78), Y(0.3), 14); bx2('glow', 0.06, 0.02, 0.01, X(sd * 0.9), Y(0.38));     // reflectors
        bx2('black', 0.14, 0.06, 0.012, X(sd * 0.55), Y(0.22)); for (let k = 0; k < 4; k++) bx2('dark', 0.12, 0.006, 0.02, X(sd * 0.55), Y(0.205) + k * 0.012 * sc); // vents
        bx2('rubber', 0.05, 0.1, 0.03, X(sd * 0.95), Y(0.18));                                                       // corner rubbing strip
        bx2('black', 0.07, 0.04, 0.07, X(sd * 0.62), Y(0.06)); bx2('black', 0.05, 0.03, 0.05, X(sd * 0.35), Y(0.05)); // lifting and jacking points
        for (let k = 0; k < 3; k++) cy2('chrome', 0.007, 0.01, X(sd * (0.8 + k * 0.05)), Y(0.12), 6);               // mud-flap bolts
        for (let k = 0; k < 8; k++) cy2('chrome', 0.006, 0.008, X(sd * (0.1 + k * 0.11)), Y(0.55), 6);             // panel rivets
        bx2('black', 0.05, 0.02, 0.04, X(sd * 0.6), Y(0.86));                                                        // hinge
        bx2('trim', 0.07, 0.07, 0.004, X(sd * 0.32), Y(0.62));                                                      // sticker panel
      }
      // number plate frame, screws, plate lamps
      bx2('black', 0.56, 0.012, 0.012, X(0), Y(0.33) + 0.064 * sc); bx2('black', 0.56, 0.012, 0.012, X(0), Y(0.33) - 0.064 * sc); bx2('black', 0.012, 0.14, 0.012, X(0) - 0.28 * sc, Y(0.33)); bx2('black', 0.012, 0.14, 0.012, X(0) + 0.28 * sc, Y(0.33));
      for (const a of [-0.2, 0.2]) for (const b of [-0.04, 0.04]) cy2('chrome', 0.006, 0.01, X(0) + a * sc, Y(0.33) + b * sc, 6);
      for (const a of [-0.12, 0.12]) bx2('glow', 0.05, 0.012, 0.02, X(0) + a * sc, Y(0.33) + 0.08 * sc);
      tor('chrome', 0.025, 0.006, X(0.22), Y(0.14)); bx2('accent', 0.04, 0.14, 0.012, X(0.22), Y(0.2));              // tow eye and strap
      for (let k = 0; k < 8; k++) { bx2('dark', 0.008, 0.08, 0.16, X((k - 3.5) * 0.12), Y(0.07)); cy2('chrome', 0.005, 0.008, X((k - 3.5) * 0.12), Y(0.11), 6); cy2('chrome', 0.005, 0.008, X((k - 3.5) * 0.12), Y(0.03), 6); } // diffuser strakes and rivets
      for (let k = 0; k < 8; k++) bx2('tail', 0.024, 0.016, 0.008, X((k - 3.5) * 0.035 / (W / 2) * 1.8), Y(0.8));   // light bar
      bx2('trim', 0.8, 0.005, 0.005, X(0), Y(0.42)); bx2('black', 0.05, 0.03, 0.03, X(0), Y(0.45)); cy2('glow', 0.008, 0.01, X(0), Y(0.45), 8); // seam, reversing camera
      // top up to at least 100 with rivets and bolts along the tail wherever the rays meet it
      for (let row = 0, tries = 0; count < 104 && tries < 400; row++) for (let k = 0; k < 14 && count < 104; k++, tries++) cy2(row % 2 ? 'chrome' : 'black', 0.0065, 0.009, X(-0.86 + k * 0.132 + (row % 2) * 0.066), Y(0.12 + (row * 0.073) % 0.8), 6);
      if (!count) return out;
      const g = new T.Group(); g.name = 'atr-rear'; for (const k in K) { let n = 0; const list = K[k]; for (const q of list) n += q.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const q of list) { P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); } const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(P, 3)); bg.setAttribute('normal', new T.BufferAttribute(N, 3)); const me = new T.Mesh(bg, mat(k)); me.castShadow = false; me.receiveShadow = true; g.add(me); }
      body.add(g); out.rear = count; out.details = (out.details || 0) + count;
    } catch (e) { /* details are a bonus */ }
    return out;
  }
  // guest shapes arrive later than their build: put the tail parts on once they have
  const later = (T, out, s, mat) => { if (!out || !out.body) return out; const body = out.body, has = () => body.children.some((c) => c.isMesh && c.material && c.material.visible !== false); if (has()) return rearPass(T, out, s, mat); let n = 0; const t = setInterval(() => { if (has()) { clearInterval(t); rearPass(T, out, s, mat); } else if (++n > 80) clearInterval(t); }, 250); return out; };
  Kit.rearPass = rearPass;

  // ------------------------------------------------------------------ register with the builders and every engine's garage
  const c0 = Kit.buildClassic, h0 = Kit.buildHeavy, g0 = Kit.guestBuild;
  if (c0) Kit.buildClassic = (T, s, mat) => s.proc ? procBuild(T, s, mat) : s.guest ? later(T, c0(T, s, mat), s, mat) : rearPass(T, c0(T, s, mat), s, mat);
  if (h0) Kit.buildHeavy = (T, s, mat) => rearPass(T, h0(T, s, mat), s, mat);
  if (g0) Kit.guestBuild = (T, s, mat) => s.proc ? procBuild(T, s, mat) : later(T, g0(T, s, mat), s, mat);
  if (Kit.CLASSIC_LIST) for (const s of SPECS) { s.efit = s.fit[ENGINE] || {}; Kit.CLASSIC_LIST.all.push(s); }
})(typeof globalThis !== 'undefined' ? globalThis : window);
