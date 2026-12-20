// Rally parts for every vehicle, shared by All-Turf Rally and Apex Rally. A generic, made-up rally build: no real brands,
// series or rules. Every outside part is placed by casting a ray at the vehicle's own body, so it sits on the real surface
// whatever the shape; the cockpit, boot and engine bay are fitted inside the body's own box. Parts are merged into one mesh
// per material. K (or D-pad down in Apex's photo mode) shows a cutaway: the shell hides so the inside can be seen.
// Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  if (G.RallyParts) return;
  const NAMES = ['K. Varga', 'L. Moreau', 'T. Halden', 'S. Okoro', 'M. Lindqvist', 'R. Castell', 'A. Novak', 'J. Brannock', 'E. Sato', 'P. Ferro', 'D. Kowal', 'N. Ashby'];
  const TEAMS = ['RIDGELINE', 'KESTREL', 'VOLTA', 'NORTHWIND', 'GRAVELWORKS', 'SUMMIT OIL', 'BLUEHOLLOW', 'IRONPEAK', 'DUSTDEVIL', 'TRAILHEAD'];
  const pick = (l, n) => l[Math.abs(n) % l.length];
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

  // every part on the list, by key. skip: a Set of keys a builder already draws
  const ALL = ['bumper', 'splitter', 'canards', 'grille', 'intake', 'ducts', 'headCovers', 'pod', 'towF', 'plateF', 'bonnetVents', 'pins', 'wipers', 'washers',
    'roofScoop', 'roofHatch', 'antenna', 'mirrors', 'archesF', 'ventsF', 'skirts', 'windowVent', 'doorNum', 'names', 'killOut',
    'archesR', 'ventsR', 'mudflaps', 'wing', 'diffuser', 'bumperR', 'rainLight', 'plateR', 'towR', 'exhaust', 'fuelCap',
    'stripes', 'decals',
    'discs', 'calipers', 'nuts', 'studs', 'shocks', 'springs', 'arms', 'driveshafts', 'liners', 'skid',
    'cage', 'padding', 'seats', 'harness', 'wheel', 'wheelButtons', 'gear', 'handbrake', 'pedals', 'dash', 'switches', 'trip', 'notes', 'footrest', 'headsets',
    'camera', 'extinguisher', 'mirrorIn', 'killIn', 'mapLight', 'airDucts', 'drink', 'doorFoam', 'board', 'triangle',
    'spare', 'jack', 'toolbox', 'tankCover',
    'engine', 'turbo', 'airbox', 'intercooler', 'radiator', 'oilCooler', 'strutBrace', 'battery', 'fluids', 'wiring', 'manifold'];
  // what Apex Rally's own car builder already fits
  const APEX_HAS = new Set(['discs', 'calipers', 'splitter', 'canards', 'grille', 'ducts', 'pod', 'towF', 'plateF', 'pins', 'wipers', 'washers', 'antenna', 'mirrors', 'archesF', 'archesR',
    'mudflaps', 'wing', 'diffuser', 'plateR', 'towR', 'exhaust', 'fuelCap', 'shocks', 'springs', 'arms', 'driveshafts', 'skid', 'cage', 'seats', 'harness', 'wheel',
    'gear', 'handbrake', 'pedals', 'dash', 'extinguisher']);
  // what All-Turf Rally's tail pass (modern.js) already fits on the back of every vehicle
  const TAIL_HAS = new Set(['diffuser', 'towR']);

  function fit(T, o) {
    // o: { body, wheels: [{ group, spin, x, z, r, w, side }], mat(name), skip: Set, seed, num, front: +1 }
    const body = o.body; if (!body || body.userData.rallyParts) return 0;
    const skip = o.skip || new Set(), want = (k) => !skip.has(k);
    // ---- the body's triangles, in the body's own frame
    body.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(body.matrixWorld).invert(), m = new T.Matrix4(), v = new T.Vector3(), tris = [];
    body.traverse((q) => {
      if (!q.isMesh || !q.geometry || !q.geometry.attributes.position || q.userData.rallyPart) return;
      for (let p = q; p && p !== body; p = p.parent) if (!p.visible || (p.userData && (p.userData.wheel || p.userData.rallyPart))) return; // hidden, a wheel, or one of ours
      const mt = Array.isArray(q.material) ? q.material[0] : q.material; if (mt && (mt.visible === false || (mt.transparent && mt.opacity < 0.9))) return;
      m.multiplyMatrices(inv, q.matrixWorld); const g = q.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      if (n > 300000) return;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); tris.push([v.x, v.y, v.z]); }
    });
    if (tris.length < 12) return 0;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const q of tris) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
    const W = x1 - x0, H = y1 - y0, L = z1 - z0; if (W < 0.55 || H < 0.35 || L < 0.9) return 0;
    const cx = (x0 + x1) / 2, sc = Math.max(0.45, Math.min(1.6, W / 1.8)), fr = o.front || 1;
    // ---- rays along an axis: bins over the other two coordinates
    const AX = { x: [1, 2, 0], y: [0, 2, 1], z: [0, 1, 2] }, NB = 24, BIN = {};
    const lo = [x0, y0, z0], span = [W, H, L];
    const bins = (ax) => {
      if (BIN[ax]) return BIN[ax];
      const [a, b] = AX[ax], B = Array.from({ length: NB * NB }, () => []), ba = (u) => Math.max(0, Math.min(NB - 1, Math.floor((u - lo[a]) / span[a] * NB))), bb = (u) => Math.max(0, Math.min(NB - 1, Math.floor((u - lo[b]) / span[b] * NB)));
      for (let i = 0; i < tris.length; i += 3) { const p = tris[i], q = tris[i + 1], r = tris[i + 2];
        for (let ga = ba(Math.min(p[a], q[a], r[a])); ga <= ba(Math.max(p[a], q[a], r[a])); ga++) for (let gb = bb(Math.min(p[b], q[b], r[b])); gb <= bb(Math.max(p[b], q[b], r[b])); gb++) B[gb * NB + ga].push(i); }
      return (BIN[ax] = { B, ba, bb });
    };
    // first surface met by a ray along ax coming from the +side (s = 1) or the -side (s = -1); null if it misses
    const cast = (ax, s, ua, ub) => {
      const { B, ba, bb } = bins(ax), [a, b, c] = AX[ax]; let best = null;
      for (const i of B[bb(ub) * NB + ba(ua)]) { const p = tris[i], q = tris[i + 1], r = tris[i + 2];
        const d = (q[b] - r[b]) * (p[a] - r[a]) + (r[a] - q[a]) * (p[b] - r[b]); if (Math.abs(d) < 1e-12) continue;
        const l1 = ((q[b] - r[b]) * (ua - r[a]) + (r[a] - q[a]) * (ub - r[b])) / d, l2 = ((r[b] - p[b]) * (ua - r[a]) + (p[a] - r[a]) * (ub - r[b])) / d, l3 = 1 - l1 - l2;
        if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
        const w = l1 * p[c] + l2 * q[c] + l3 * r[c]; if (best === null || (s > 0 ? w > best : w < best)) best = w; }
      return best;
    };
    const top = (x, z) => cast('y', 1, x, z), bot = (x, z) => cast('y', -1, x, z);
    const front = (x, y) => cast('z', fr, x, y), rear = (x, y) => cast('z', -fr, x, y);
    const side = (sd, y, z) => cast('x', sd, y, z);
    const Zf = (f) => (z0 + z1) / 2 + fr * f * L / 2, Xf = (f) => cx + f * W / 2, Yf = (f) => y0 + f * H;
    // ---- the roof line down the middle: hood, windscreen base, roof, rear window
    const prof = []; for (let i = 0; i <= 40; i++) { const f = -0.95 + i * 0.0475, y = top(cx, Zf(f)); prof.push([f, y == null ? null : y]); }
    // the roof: the highest point over the cabin, not a rear wing, a light pod or anything else on the ends
    const mid = prof.filter((p) => p[1] != null && p[0] > -0.6 && p[0] < 0.4), ys = mid.map((p) => p[1]).sort((a, b) => a - b);
    const roofY = ys.length ? ys[Math.floor(ys.length * 0.8)] : y0 + H * 0.8;
    const hoodY = top(cx, Zf(0.7)) ?? Yf(0.6);
    let wsF = 0.35; for (const [f, y] of prof) if (f > -0.2 && y != null && y > hoodY + (roofY - hoodY) * 0.25) wsF = Math.max(wsF, Math.min(0.85, f));
    let roofF = 0; for (const [f, y] of prof) if (f > -0.6 && y != null && y > roofY - 0.06) { roofF = f; break; }
    const tall = roofY - hoodY > 0.18 * sc; // there is a cabin above the bonnet
    // ---- part makers
    const K = {}, R = (n) => o.mat(n); let count = 0;
    const put = (name, g) => { (K[name] = K[name] || []).push(g.index ? g.toNonIndexed() : g); count++; };
    const box = (n, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new T.BoxGeometry(Math.max(0.002, w), Math.max(0.002, h), Math.max(0.002, d)); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); put(n, g); };
    const cyl = (n, r, len, x, y, z, axis = 'y', seg = 10, r2 = r) => { const g = new T.CylinderGeometry(r2, r, len, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); put(n, g); };
    const _a = new T.Vector3(), _b = new T.Vector3(), _u = new T.Vector3(0, 1, 0), _q = new T.Quaternion();
    const tube = (n, a, b, r, seg = 6) => { _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), l = d.length(); if (l < 1e-4) return; const g = new T.CylinderGeometry(r, r, l, seg); _q.setFromUnitVectors(_u, d.normalize()); g.applyQuaternion(_q); g.translate((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2); put(n, g); };
    const _z = new T.Vector3(0, 0, 1);
    const strip = (n, a, b, w) => { _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), l = d.length(); if (l < 1e-4) return; const g = new T.BoxGeometry(w, 0.003, l * 1.02); _q.setFromUnitVectors(_z, d.normalize()); g.applyQuaternion(_q); g.translate((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2); put(n, g); };
    const tor = (n, r, t, x, y, z, axis = 'z', arc = Math.PI * 2) => { const g = new T.TorusGeometry(r, t, 5, 16, arc); if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') g.rotateX(Math.PI / 2); g.translate(x, y, z); put(n, g); };
    // a decal: a thin panel with its own canvas texture where the engine allows one
    const decals = [];
    const decal = (text, w, h, x, y, z, ry, bg = '#f4f4f0', fg = '#111') => {
      let mt = null;
      try { if (T.CanvasTexture && T.MeshStandardMaterial && G.document) { const c = G.document.createElement('canvas'); c.width = 256; c.height = Math.max(32, Math.round(256 * h / w)); const x2 = c.getContext('2d'); x2.fillStyle = bg; x2.fillRect(0, 0, c.width, c.height); x2.fillStyle = fg; x2.font = `bold ${Math.round(c.height * 0.62)}px system-ui,sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.92); const tx = new T.CanvasTexture(c); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; mt = new T.MeshStandardMaterial({ map: tx, roughness: 0.6 }); } } catch (e) { mt = null; }
      if (!mt) { box('white', w, h, 0.004, x, y, z, 0, ry); return; }
      const g = new T.PlaneGeometry(w, h); g.rotateY(ry); g.translate(x, y, z); const me = new T.Mesh(g, mt); me.userData.rallyPart = true; decals.push(me); count++;
    };
    const seed = hash(o.seed || 'car'), num = o.num || (seed % 89) + 2;

    // ================= front and bodywork
    const fz = (x, y, back = 0) => { const z = front(x, y); return z == null ? null : z - fr * back; };
    const onF = (n, w, h, d, X, Y, back = 0) => { const z = fz(X, Y); if (z == null) return false; box(n, w, h, d, X, Y, z + fr * (d / 2 - back)); return true; };
    if (want('bumper')) onF('black', W * 0.86, 0.07 * sc, 0.06 * sc, cx, Yf(0.16), 0.01);
    if (want('splitter')) onF('black', W * 0.92, 0.012 * sc, 0.14 * sc, cx, Yf(0.04), 0.02);
    if (want('canards')) for (const sd of [-1, 1]) for (const k of [0, 1]) { const X = Xf(sd * 0.86), Y = Yf(0.2 + k * 0.08), z = fz(X, Y); if (z != null) box('black', 0.12 * sc, 0.008 * sc, 0.08 * sc, X + sd * 0.04 * sc, Y, z - fr * 0.02, 0, 0, sd * 0.25); }
    if (want('grille')) { for (let k = 0; k < 5; k++) onF('dark', W * 0.36, 0.008 * sc, 0.012 * sc, cx, Yf(0.32 + k * 0.025), 0.004); onF('black', W * 0.38, 0.13 * sc, 0.008 * sc, cx, Yf(0.37), 0.012); }
    if (want('intake')) onF('black', W * 0.42, 0.06 * sc, 0.015 * sc, cx, Yf(0.22), 0.006);
    if (want('ducts')) for (const sd of [-1, 1]) { const X = Xf(sd * 0.62), Y = Yf(0.18); const z = fz(X, Y); if (z != null) { tor('black', 0.04 * sc, 0.008 * sc, X, Y, z); box('dark', 0.06 * sc, 0.06 * sc, 0.01, X, Y, z - fr * 0.006); } }
    if (want('headCovers')) for (const sd of [-1, 1]) onF('glass', W * 0.18, 0.06 * sc, 0.01, Xf(sd * 0.66), Yf(0.44), -0.004);
    if (want('pod')) { const Z = Zf(0.62), Y = top(cx, Z); if (Y != null) { box('black', W * 0.5, 0.05 * sc, 0.05 * sc, cx, Y + 0.05 * sc, Z); for (let k = 0; k < 4; k++) { const X = cx + (k - 1.5) * W * 0.12; cyl('black', 0.045 * sc, 0.05 * sc, X, Y + 0.08 * sc, Z + fr * 0.02, 'z', 12); cyl('head', 0.038 * sc, 0.01, X, Y + 0.08 * sc, Z + fr * 0.048, 'z', 12); } } }
    if (want('towF')) { const X = Xf(-0.3), Y = Yf(0.14), z = fz(X, Y); if (z != null) { tor('chrome', 0.025 * sc, 0.006 * sc, X, Y, z + fr * 0.02, 'x'); box('trim', 0.035 * sc, 0.12 * sc, 0.008, X, Y + 0.04 * sc, z + fr * 0.006); } }
    if (want('plateF')) { onF('white', 0.42 * sc, 0.1 * sc, 0.006, cx, Yf(0.25), 0.004); }
    if (want('bonnetVents')) for (let k = 0; k < 6; k++) { const Z = Zf(0.55 - k * 0.025), Y = top(cx, Z); if (Y != null) for (const sd of [-1, 1]) box('dark', W * 0.16, 0.006, 0.012 * sc, Xf(sd * 0.22), Y + 0.004, Z); }
    if (want('pins')) for (const sd of [-1, 1]) { const Z = Zf(0.8), X = Xf(sd * 0.55), Y = top(X, Z); if (Y != null) { cyl('chrome', 0.014 * sc, 0.01, X, Y + 0.004, Z, 'y', 10); box('trim', 0.012 * sc, 0.004, 0.05 * sc, X, Y + 0.004, Z - fr * 0.03 * sc); } }
    const wsZ = Zf(wsF), wsY = top(cx, wsZ) ?? hoodY;
    if (want('wipers') && tall) for (const sd of [-1, 1]) { const X = cx + sd * W * 0.16; box('black', W * 0.34, 0.01 * sc, 0.012 * sc, X - sd * W * 0.05, wsY + 0.03 * sc, wsZ - fr * 0.03, 0, 0, sd * 0.06); cyl('black', 0.012 * sc, 0.02, X + sd * W * 0.12, wsY + 0.01, wsZ + fr * 0.02, 'y', 8); }
    if (want('washers') && tall) for (const sd of [-1, 1]) { const Z = wsZ + fr * 0.08 * sc, Y = top(cx + sd * 0.15 * sc, Z); if (Y != null) cyl('black', 0.008 * sc, 0.012, cx + sd * 0.15 * sc, Y + 0.006, Z, 'y', 8); }
    const rZ = Zf(roofF - 0.05), rY = top(cx, rZ);
    if (want('roofScoop') && tall && rY != null) { box('paint', W * 0.18, 0.06 * sc, 0.22 * sc, cx, rY + 0.03 * sc, rZ); box('black', W * 0.15, 0.04 * sc, 0.01, cx, rY + 0.035 * sc, rZ + fr * 0.11 * sc); }
    const hZ = Zf(roofF - 0.25), hY = top(cx, hZ);
    if (want('roofHatch') && tall && hY != null) { box('trim', W * 0.32, 0.012, 0.3 * sc, cx, hY + 0.006, hZ); box('black', W * 0.28, 0.014, 0.012, cx, hY + 0.012, hZ + fr * 0.13 * sc); }
    const aZ = Zf(roofF - 0.4), aY = top(cx, aZ);
    if (want('antenna') && aY != null) { cyl('black', 0.025 * sc, 0.02, cx, aY + 0.01, aZ, 'y', 10); cyl('black', 0.004, 0.42 * sc, cx, aY + 0.22 * sc, aZ - fr * 0.04, 'y', 6); cyl('black', 0.015 * sc, 0.04 * sc, cx + W * 0.2, aY + 0.02 * sc, aZ, 'y', 8); }
    if (want('mirrors') && tall) for (const sd of [-1, 1]) { const Y = wsY + (roofY - wsY) * 0.2, Z = wsZ - fr * 0.05, X = side(sd, Y, Z); if (X != null) { box('trim', 0.12 * sc, 0.016, 0.02, X + sd * 0.05 * sc, Y, Z, 0, 0, 0); box('paint', 0.04 * sc, 0.08 * sc, 0.11 * sc, X + sd * 0.13 * sc, Y + 0.02 * sc, Z, 0, sd * 0.2, 0); box('glass', 0.004, 0.06 * sc, 0.08 * sc, X + sd * 0.11 * sc, Y + 0.02 * sc, Z - fr * 0.02, 0, sd * 0.2, 0); } }
    const wh = o.wheels || []; for (const w of wh) if (w.group) w.group.userData.wheel = true;
    const arch = (n, w, k) => { const X = side(w.side || (w.x > cx ? 1 : -1), w.r + 0.02, w.z); const sd = w.side || (w.x > cx ? 1 : -1); if (X == null) return; tor(n, w.r * 1.12, 0.035 * sc, X + sd * 0.02, w.r * 0.95, w.z, 'x', Math.PI); for (let b = 0; b < k; b++) { const a = Math.PI * (b + 0.5) / k; cyl('chrome', 0.008, 0.012, X + sd * 0.045, w.r * 0.95 + Math.sin(a) * w.r * 1.12, w.z + Math.cos(a) * w.r * 1.12, 'x', 6); } };
    for (const w of wh) { const isF = (w.z - (z0 + z1) / 2) * fr > 0; if (isF ? want('archesF') : want('archesR')) arch('paint', w, 8); }
    const vent = (sd, Z, Y, n) => { const X = side(sd, Y, Z); if (X == null) return; for (let k = 0; k < n; k++) box('dark', 0.008, 0.07 * sc, 0.012 * sc, X + sd * 0.004, Y, Z - fr * k * 0.03 * sc); box('black', 0.006, 0.1 * sc, n * 0.03 * sc + 0.02, X + sd * 0.002, Y, Z - fr * (n - 1) * 0.015 * sc); };
    const fW = wh.filter((w) => (w.z - (z0 + z1) / 2) * fr > 0), rW = wh.filter((w) => (w.z - (z0 + z1) / 2) * fr <= 0);
    for (const sd of [-1, 1]) {
      const wf = fW.find((w) => (w.side || Math.sign(w.x - cx)) === sd) || fW[0], wr = rW.find((w) => (w.side || Math.sign(w.x - cx)) === sd) || rW[0];
      if (want('ventsF') && wf) vent(sd, wf.z - fr * wf.r * 1.3, Yf(0.38), 5);
      if (want('ventsR') && wr) vent(sd, wr.z - fr * wr.r * 1.25, Yf(0.36), 4);
      if (want('skirts') && wf && wr) { const a = wf.z - fr * wf.r * 1.15, b = wr.z + fr * wr.r * 1.15, Zm = (a + b) / 2, X = side(sd, Yf(0.1), Zm); if (X != null && Math.abs(a - b) > 0.2) box('black', 0.05 * sc, 0.06 * sc, Math.abs(a - b), X + sd * 0.02, Yf(0.08), Zm); }
      if (want('mudflaps') && wr) box('rubber', 0.012, 0.24 * sc, w2(wr) * 1.1, (wr.x ?? cx + sd * W * 0.4), 0.15 * sc, wr.z - fr * wr.r * 1.25, 0, Math.PI / 2, 0);
      const dZ = Zf(0.05), dY = Yf(0.48), dX = side(sd, dY, dZ);
      if (dX != null) {
        if (want('doorNum')) decal(String(num), 0.34 * sc, 0.24 * sc, dX + sd * 0.004, dY, dZ, sd * Math.PI / 2);
        if (want('names')) decal(`${pick(NAMES, seed)}  ·  ${pick(NAMES, seed + 5)}`, 0.62 * sc, 0.05 * sc, dX + sd * 0.004, Yf(0.68), dZ - fr * 0.05, sd * Math.PI / 2, '#111', '#fff');
        if (want('decals')) { decal(pick(TEAMS, seed + 1), 0.5 * sc, 0.1 * sc, dX + sd * 0.004, Yf(0.3), dZ - fr * 0.6 * sc, sd * Math.PI / 2, '#ffffff', '#c81d25'); decal(pick(TEAMS, seed + 3), 0.4 * sc, 0.08 * sc, dX + sd * 0.004, Yf(0.3), dZ + fr * 0.5 * sc, sd * Math.PI / 2, '#101820', '#f2c14e'); }
      }
      if (want('windowVent') && tall) { const Y = wsY + (roofY - wsY) * 0.45, Z = wsZ - fr * 0.35 * sc, X = side(sd, Y, Z); if (X != null) box('black', 0.03 * sc, 0.06 * sc, 0.1 * sc, X + sd * 0.012, Y, Z); }
    }
    function w2(w) { return w.w || 0.22 * sc; }
    if (want('killOut') && tall) { const Z = wsZ - fr * 0.02, X = side(1, wsY + 0.02, Z); if (X != null) { box('white', 0.004, 0.06 * sc, 0.06 * sc, X + 0.004, wsY + 0.03, Z, 0, 0, 0); box('glow', 0.006, 0.03 * sc, 0.03 * sc, X + 0.006, wsY + 0.03, Z); box('tail', 0.006, 0.03 * sc, 0.03 * sc, X + 0.006, wsY + 0.03, Z - fr * 0.06 * sc); } }

    // ================= rear
    const rz = (x, y) => rear(x, y);
    const onR = (n, w, h, d, X, Y, out = 0) => { const z = rz(X, Y); if (z == null) return false; box(n, w, h, d, X, Y, z - fr * (d / 2 - out)); return true; };
    if (want('bumperR')) onR('black', W * 0.86, 0.06 * sc, 0.05 * sc, cx, Yf(0.17), 0.01);
    if (want('rainLight')) { onR('black', 0.1 * sc, 0.07 * sc, 0.02, cx, Yf(0.52), 0.004) && onR('tail', 0.08 * sc, 0.05 * sc, 0.02, cx, Yf(0.52), 0.008); }
    if (want('plateR')) onR('white', 0.42 * sc, 0.1 * sc, 0.006, cx, Yf(0.33), 0.002);
    if (want('exhaust')) { const X = Xf(-0.55), Y = Yf(0.09), z = rz(X, Y) ?? z0; cyl('chrome', 0.045 * sc, 0.16 * sc, X, Y, z - fr * 0.04 * sc, 'z', 14); cyl('black', 0.035 * sc, 0.17 * sc, X, Y, z - fr * 0.04 * sc, 'z', 12); }
    if (want('fuelCap')) { const Z = Zf(-0.55), Y = Yf(0.6), X = side(-1, Y, Z); if (X != null) { cyl('chrome', 0.05 * sc, 0.012, X - 0.004, Y, Z, 'x', 16); cyl('black', 0.035 * sc, 0.016, X - 0.006, Y, Z, 'x', 12); } }
    if (want('wing') && tall) {
      const Z = Zf(-0.86), Y = top(cx, Z) ?? Yf(0.7), wz = Z + fr * 0.05, yy = Math.max(Y, roofY - 0.06 * sc) + 0.05 * sc;
      for (const sd of [-1, 1]) { tube('black', [cx + sd * W * 0.3, Y, Z], [cx + sd * W * 0.3, yy, wz], 0.012 * sc); box('black', 0.008, 0.16 * sc, 0.32 * sc, cx + sd * W * 0.44, yy + 0.02 * sc, wz); }
      box('paint', W * 0.88, 0.02 * sc, 0.3 * sc, cx, yy + 0.01, wz, -fr * 0.12); box('black', W * 0.86, 0.03 * sc, 0.008, cx, yy + 0.04 * sc, wz - fr * 0.15 * sc);
    }
    // ================= paint: two stripes down the middle over bonnet, roof and boot
    if (want('stripes')) for (const sd of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) { const [fa, ya] = prof[i], [fb, yb] = prof[i + 1]; if (ya == null || yb == null) continue; const za = Zf(fa), zb = Zf(fb), X = cx + sd * 0.09 * sc; strip('white', [X, ya + 0.004, za], [X, yb + 0.004, zb], 0.07 * sc); }
    if (want('decals')) { const Z = Zf(0.5), Y = top(cx, Z); if (Y != null) { const g0 = decals.length; decal(pick(TEAMS, seed + 2), 0.5 * sc, 0.12 * sc, cx, Y + 0.006, Z, 0, '#111', '#ffffff'); const me = decals[g0]; if (me) { me.geometry.translate(-cx, -(Y + 0.006), -Z); me.geometry.rotateX(-Math.PI / 2); if (fr < 0) me.geometry.rotateY(Math.PI); me.geometry.translate(cx, Y + 0.006, Z); } } }

    // ================= wheels, brakes and suspension
    const studs = []; const floorY = Yf(0.12);
    for (const w of wh) {
      const sd = w.side || (w.x > cx ? 1 : -1), r = w.r || 0.3, tw = w2(w), ax = w.x ?? cx + sd * W * 0.42;
      const inner = -sd * tw * 0.32;
      const S = (n, g) => { if (!w.spin) return; const me = new T.Mesh(g, R(n)); me.userData.rallyPart = true; me.castShadow = false; w.spin.add(me); };
      const Gp = (n, g) => { if (!w.group) return; const me = new T.Mesh(g, R(n)); me.userData.rallyPart = true; me.castShadow = false; w.group.add(me); };
      if (want('discs')) { const g = new T.CylinderGeometry(r * 0.62, r * 0.62, 0.025, 20); g.rotateZ(Math.PI / 2); g.translate(inner, 0, 0); S('dark', g); count++; }
      if (want('nuts')) { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, g = new T.CylinderGeometry(0.012 * sc, 0.012 * sc, 0.025, 6); g.rotateZ(Math.PI / 2); g.translate(sd * tw * 0.45, Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16); S('chrome', g); count++; } }
      if (want('studs')) { const list = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; for (const dx of [-0.25, 0.25]) { const g = new T.BoxGeometry(0.008, 0.012, 0.008); g.translate(dx * tw, Math.cos(a) * r * 1.002, Math.sin(a) * r * 1.002); list.push(g); } } const me = mergeMesh(list, R('chrome')); if (me && w.spin) { me.name = 'rally-studs'; me.visible = false; w.spin.add(me); studs.push(me); count++; } }
      if (want('calipers')) { const g = new T.BoxGeometry(0.05 * sc, r * 0.32, r * 0.18); g.translate(inner - sd * 0.02, r * 0.45, -fr * r * 0.25); Gp('tail', g); count++; }
      const topY = Math.max(r * 1.7, floorY + H * 0.2), bx = ax - sd * tw * 0.7;
      if (want('shocks')) tube('dark', [bx, r * 0.9, w.z], [bx - sd * 0.06 * sc, topY, w.z], 0.022 * sc, 8);
      if (want('springs')) for (let k = 0; k < 6; k++) tor('tail', 0.045 * sc, 0.008 * sc, bx - sd * 0.03 * sc, r * 1.05 + k * (topY - r * 1.1) / 7, w.z, 'y');
      if (want('arms')) { tube('black', [ax - sd * tw * 0.5, r * 0.7, w.z], [cx + sd * W * 0.12, r * 0.65, w.z + 0.18 * sc], 0.016 * sc); tube('black', [ax - sd * tw * 0.5, r * 0.7, w.z], [cx + sd * W * 0.12, r * 0.65, w.z - 0.18 * sc], 0.016 * sc); }
      if (want('driveshafts')) { tube('dark', [ax - sd * tw * 0.5, r, w.z], [cx + sd * 0.12 * sc, r * 0.95, w.z], 0.02 * sc); cyl('rubber', 0.04 * sc, 0.08 * sc, ax - sd * tw * 0.62, r, w.z, 'x', 10, 0.03 * sc); }
      if (want('liners')) { const X = side(sd, r + 0.05, w.z); tor('black', r * 1.08, 0.02, (X ?? ax) - sd * tw * 0.3, r * 0.95, w.z, 'x', Math.PI); }
    }
    if (want('skid')) { const Y = (bot(cx, Zf(0.5)) ?? Yf(0.05)) - 0.012; box('chrome', W * 0.62, 0.012, L * 0.32, cx, Y, Zf(0.5)); }

    // ================= cockpit (seen through the glass, or in the cutaway)
    if (tall) {
      const fy = Yf(0.18), ry = roofY - 0.05 * sc, zF = wsZ - fr * 0.12 * sc, zR = Zf(roofF - 0.55), dX = cx + W * 0.2, cX = cx - W * 0.2;
      const zS = zR + fr * 0.08 * sc, zW = zF - fr * 0.28 * sc;
      // the cage follows the real roof wherever a tube meets it
      const inW = W * 0.36, rT = (x, z) => Math.min(ry, (top(x, z) ?? ry) - 0.07 * sc);
      if (want('cage')) {
        for (const Z of [zF, zR, (zF + zR) / 2]) { for (const sd of [-1, 1]) tube('trim', [cx + sd * inW, fy, Z], [cx + sd * inW * 0.92, rT(cx + sd * inW * 0.92, Z), Z], 0.02 * sc); tube('trim', [cx - inW * 0.92, rT(cx - inW * 0.92, Z), Z], [cx + inW * 0.92, rT(cx + inW * 0.92, Z), Z], 0.02 * sc); }
        for (const sd of [-1, 1]) { const X = cx + sd * inW * 0.92; tube('trim', [X, rT(X, zF), zF], [X, rT(X, zR), zR], 0.02 * sc); tube('trim', [cx + sd * inW, fy + 0.25 * sc, zF], [cx + sd * inW, fy + 0.25 * sc, zR], 0.018 * sc); }
        tube('trim', [cx - inW * 0.92, rT(cx - inW * 0.92, zR), zR], [cx + inW, fy, zR], 0.018 * sc);
      }
      if (want('padding')) for (const sd of [-1, 1]) { const X = cx + sd * inW * 0.92, za = zF - fr * 0.1, zb = zR + fr * 0.1; tube('black', [X, rT(X, za), za], [X, rT(X, zb), zb], 0.03 * sc, 8); }
      for (const X of [dX, cX]) {
        if (want('seats')) { box('black', 0.42 * sc, 0.08 * sc, 0.45 * sc, X, fy + 0.08 * sc, zS + fr * 0.2 * sc); box('black', 0.44 * sc, 0.62 * sc, 0.08 * sc, X, fy + 0.4 * sc, zS, -fr * 0.18); for (const sd of [-1, 1]) box('black', 0.06 * sc, 0.5 * sc, 0.16 * sc, X + sd * 0.21 * sc, fy + 0.38 * sc, zS + fr * 0.05); }
        if (want('harness')) { for (const sd of [-1, 1]) tube('tail', [X + sd * 0.08 * sc, fy + 0.68 * sc, zS - fr * 0.02], [X + sd * 0.06 * sc, fy + 0.2 * sc, zS + fr * 0.2 * sc], 0.012 * sc, 4); box('chrome', 0.06 * sc, 0.06 * sc, 0.012, X, fy + 0.25 * sc, zS + fr * 0.2 * sc); }
        if (want('headsets')) { tor('black', 0.1 * sc, 0.012 * sc, X, fy + 0.78 * sc, zS + fr * 0.08 * sc, 'z', Math.PI); for (const sd of [-1, 1]) cyl('black', 0.04 * sc, 0.03 * sc, X + sd * 0.1 * sc, fy + 0.72 * sc, zS + fr * 0.08 * sc, 'x', 10); }
        if (want('doorFoam')) { const sd = X > cx ? 1 : -1; box('white', 0.06 * sc, 0.3 * sc, 0.7 * sc, cx + sd * (inW + 0.02), fy + 0.2 * sc, (zF + zR) / 2); }
      }
      const dY = fy + 0.5 * sc;
      if (want('dash')) { box('black', inW * 1.9, 0.12 * sc, 0.2 * sc, cx, dY, zF - fr * 0.05); box('glow', 0.18 * sc, 0.08 * sc, 0.01, dX, dY + 0.07 * sc, zF - fr * 0.14 * sc, -fr * 0.4); }
      if (want('wheel')) { tor('black', 0.17 * sc, 0.018 * sc, dX, dY + 0.02, zW, 'z'); tube('dark', [dX, dY + 0.02, zW], [dX, dY - 0.05 * sc, zF - fr * 0.05], 0.02 * sc); box('chrome', 0.06 * sc, 0.06 * sc, 0.03 * sc, dX, dY + 0.02, zW + fr * 0.02); }
      if (want('wheelButtons')) for (let k = 0; k < 6; k++) cyl(k % 2 ? 'tail' : 'head', 0.012 * sc, 0.012, dX + (k % 3 - 1) * 0.05 * sc, dY + 0.02 + (k < 3 ? 0.04 : -0.04) * sc, zW - fr * 0.012, 'z', 8);
      if (want('gear')) { tube('chrome', [cx + W * 0.06, fy + 0.12 * sc, zS + fr * 0.42 * sc], [cx + W * 0.05, fy + 0.42 * sc, zS + fr * 0.36 * sc], 0.012 * sc); cyl('black', 0.03 * sc, 0.08 * sc, cx + W * 0.05, fy + 0.44 * sc, zS + fr * 0.35 * sc, 'y', 10); }
      if (want('handbrake')) { tube('tail', [cx + W * 0.06, fy + 0.12 * sc, zS + fr * 0.3 * sc], [cx + W * 0.06, fy + 0.52 * sc, zS + fr * 0.2 * sc], 0.014 * sc); cyl('black', 0.022 * sc, 0.1 * sc, cx + W * 0.06, fy + 0.56 * sc, zS + fr * 0.18 * sc, 'y', 10); }
      if (want('pedals')) for (let k = 0; k < 3; k++) box('chrome', 0.06 * sc, 0.1 * sc, 0.012, dX + (k - 1) * 0.08 * sc, fy + 0.08 * sc, zF - fr * 0.02, fr * 0.4);
      if (want('switches')) { box('black', 0.3 * sc, 0.16 * sc, 0.04 * sc, cx, dY - 0.12 * sc, zF - fr * 0.1); for (let k = 0; k < 12; k++) cyl(k % 4 ? 'chrome' : 'tail', 0.008 * sc, 0.03 * sc, cx + (k % 6 - 2.5) * 0.045 * sc, dY - 0.09 * sc - Math.floor(k / 6) * 0.06 * sc, zF - fr * 0.13, 'z', 6); }
      if (want('trip')) { box('black', 0.16 * sc, 0.08 * sc, 0.05 * sc, cX, dY + 0.06 * sc, zF - fr * 0.12); box('glow', 0.12 * sc, 0.04 * sc, 0.006, cX, dY + 0.07 * sc, zF - fr * 0.15 * sc); }
      if (want('notes')) { box('white', 0.15 * sc, 0.21 * sc, 0.02 * sc, cX, fy + 0.3 * sc, zS + fr * 0.4 * sc, -fr * 0.9); box('tail', 0.15 * sc, 0.01, 0.022 * sc, cX, fy + 0.4 * sc, zS + fr * 0.37 * sc, -fr * 0.9); }
      if (want('footrest')) box('chrome', 0.3 * sc, 0.18 * sc, 0.02, cX, fy + 0.08 * sc, zF - fr * 0.04, fr * 0.6);
      if (want('camera')) { const cy0 = rT(cx, zF - fr * 0.1); box('black', 0.06 * sc, 0.05 * sc, 0.08 * sc, cx, cy0 - 0.03 * sc, zF - fr * 0.1); cyl('glass', 0.018 * sc, 0.01, cx, cy0 - 0.03 * sc, zF - fr * 0.06, 'z', 10); }
      if (want('extinguisher')) { cyl('tail', 0.06 * sc, 0.32 * sc, cx, fy + 0.07 * sc, zS + fr * 0.25 * sc, 'z', 12); box('chrome', 0.04 * sc, 0.04 * sc, 0.04 * sc, cx, fy + 0.07 * sc, zS + fr * 0.43 * sc); }
      if (want('mirrorIn')) box('black', 0.26 * sc, 0.06 * sc, 0.02, cx, rT(cx, zF) - 0.05 * sc, zF - fr * 0.04);
      if (want('killIn')) { box('black', 0.06 * sc, 0.06 * sc, 0.03, cx + W * 0.03, dY - 0.24 * sc, zF - fr * 0.08); cyl('tail', 0.02 * sc, 0.04, cx + W * 0.03, dY - 0.24 * sc, zF - fr * 0.11, 'z', 10); }
      if (want('mapLight')) { const my = rT(cX, zF - fr * 0.1); tube('black', [cX, my, zF - fr * 0.05], [cX, my - 0.08 * sc, zF - fr * 0.2], 0.006, 4); cyl('glow', 0.016 * sc, 0.03 * sc, cX, my - 0.08 * sc, zF - fr * 0.2, 'y', 8); }
      if (want('airDucts')) for (const X of [dX, cX]) tube('dark', [X + (X > cx ? 0.1 : -0.1) * sc, dY, zF - fr * 0.08], [X, fy + 0.7 * sc, zS + fr * 0.1], 0.025 * sc, 8);
      if (want('drink')) { cyl('white', 0.035 * sc, 0.2 * sc, dX + 0.2 * sc, fy + 0.2 * sc, zS + fr * 0.1, 'y', 10); tube('glass', [dX + 0.2 * sc, fy + 0.3 * sc, zS + fr * 0.1], [dX + 0.04 * sc, fy + 0.72 * sc, zS + fr * 0.12 * sc], 0.005, 4); }
      if (want('board')) { box('white', 0.4 * sc, 0.28 * sc, 0.006, cX, fy + 0.22 * sc, zR + fr * 0.02); box('tail', 0.16 * sc, 0.16 * sc, 0.008, cX - 0.1 * sc, fy + 0.22 * sc, zR + fr * 0.026); box('glow', 0.16 * sc, 0.16 * sc, 0.008, cX + 0.1 * sc, fy + 0.22 * sc, zR + fr * 0.026); }
      if (want('triangle')) for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; box('tail', 0.02 * sc, 0.26 * sc, 0.01, dX + Math.cos(a) * 0.08 * sc, fy + 0.25 * sc + Math.sin(a) * 0.08 * sc, zR + fr * 0.03, 0, 0, a + Math.PI / 2); }
    }
    // ================= rear compartment
    const bz = Zf(-0.75), by = Yf(0.2);
    if (want('spare')) { tor('rubber', 0.24 * sc, 0.09 * sc, cx, by + 0.06 * sc, bz, 'y'); cyl('dark', 0.18 * sc, 0.12 * sc, cx, by + 0.06 * sc, bz, 'y', 16); }
    if (want('jack')) { box('tail', 0.32 * sc, 0.06 * sc, 0.1 * sc, cx + W * 0.3, by + 0.04 * sc, bz); tube('chrome', [cx + W * 0.24, by + 0.07 * sc, bz], [cx + W * 0.36, by + 0.16 * sc, bz], 0.012 * sc); }
    if (want('toolbox')) { box('dark', 0.3 * sc, 0.14 * sc, 0.16 * sc, cx - W * 0.3, by + 0.07 * sc, bz); box('chrome', 0.12 * sc, 0.02, 0.02, cx - W * 0.3, by + 0.15 * sc, bz); }
    if (want('tankCover')) { box('black', W * 0.55, 0.03 * sc, 0.34 * sc, cx, by - 0.02, Zf(-0.45)); for (let k = 0; k < 8; k++) cyl('chrome', 0.008, 0.01, cx + (k % 4 - 1.5) * W * 0.16, by, Zf(-0.45) + (k < 4 ? 0.15 : -0.15) * sc, 'y', 6); }
    // ================= engine bay (under the bonnet; shown in the cutaway)
    const ez = Zf((wsF + 0.95) / 2), ey = Yf(0.22), eTop = hoodY - 0.04;
    if (eTop - ey > 0.15 * sc) {
      const eh = Math.min(0.4 * sc, eTop - ey);
      if (want('engine')) { box('dark', 0.5 * sc, eh * 0.75, 0.42 * sc, cx, ey + eh * 0.38, ez); box('black', 0.46 * sc, 0.05 * sc, 0.38 * sc, cx, ey + eh * 0.8, ez); for (let k = 0; k < 4; k++) cyl('tail', 0.02 * sc, 0.03 * sc, cx - 0.15 * sc + k * 0.1 * sc, ey + eh * 0.86, ez, 'y', 8); }
      if (want('manifold')) { for (let k = 0; k < 4; k++) tube('chrome', [cx - 0.15 * sc + k * 0.1 * sc, ey + eh * 0.5, ez - fr * 0.21 * sc], [cx + 0.05 * sc, ey + eh * 0.3, ez - fr * 0.32 * sc], 0.018 * sc); box('white', 0.42 * sc, eh * 0.5, 0.01, cx, ey + eh * 0.4, ez - fr * 0.36 * sc); }
      if (want('turbo')) { cyl('chrome', 0.07 * sc, 0.08 * sc, cx + 0.12 * sc, ey + eh * 0.35, ez - fr * 0.34 * sc, 'x', 14); tor('chrome', 0.06 * sc, 0.02 * sc, cx + 0.18 * sc, ey + eh * 0.35, ez - fr * 0.34 * sc, 'x'); }
      if (want('airbox')) { box('black', 0.2 * sc, 0.12 * sc, 0.2 * sc, cx - W * 0.28, ey + eh * 0.7, ez + fr * 0.05); tube('black', [cx - W * 0.28, ey + eh * 0.7, ez], [cx - 0.1 * sc, ey + eh * 0.7, ez], 0.04 * sc, 10); }
      if (want('intercooler')) box('chrome', W * 0.5, 0.18 * sc, 0.05 * sc, cx, ey + eh * 0.35, Zf(0.9) - fr * 0.06);
      if (want('radiator')) { box('dark', W * 0.55, 0.26 * sc, 0.04 * sc, cx, ey + eh * 0.5, Zf(0.86) - fr * 0.06); for (let k = 0; k < 8; k++) box('black', W * 0.54, 0.006, 0.042 * sc, cx, ey + eh * 0.5 - 0.11 * sc + k * 0.03 * sc, Zf(0.86) - fr * 0.06); }
      if (want('oilCooler')) box('chrome', 0.16 * sc, 0.12 * sc, 0.04 * sc, Xf(0.62), ey + eh * 0.3, Zf(0.86) - fr * 0.04);
      if (want('strutBrace')) tube('tail', [Xf(-0.62), eTop - 0.02, ez - fr * 0.05], [Xf(0.62), eTop - 0.02, ez - fr * 0.05], 0.018 * sc);
      if (want('battery')) { box('black', 0.18 * sc, 0.14 * sc, 0.12 * sc, Xf(0.6), ey + 0.07 * sc, ez - fr * 0.18 * sc); cyl('tail', 0.012, 0.03, Xf(0.6) - 0.05 * sc, ey + 0.15 * sc, ez - fr * 0.18 * sc, 'y', 6); }
      if (want('fluids')) for (let k = 0; k < 3; k++) cyl(k === 1 ? 'glow' : 'white', 0.035 * sc, 0.1 * sc, Xf(-0.65), ey + eh * 0.5, ez - fr * (0.1 - k * 0.1) * sc, 'y', 10);
      if (want('wiring')) for (let k = 0; k < 5; k++) tube(k % 2 ? 'tail' : 'black', [cx - 0.2 * sc + k * 0.1 * sc, ey + eh * 0.9, ez], [Xf(0.6), ey + 0.14 * sc, ez - fr * 0.18 * sc], 0.006, 4);
    }

    // ---- merge per material and hang it on the body
    const grp = new T.Group(); grp.name = 'rally-parts'; grp.userData.rallyPart = true;
    function mergeMesh(list, mt) {
      let n = 0; const gs = list.map((g) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; }); if (!n) return null;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let k = 0;
      for (const q of gs) { if (!q.attributes.normal) q.computeVertexNormals(); P.set(q.attributes.position.array, k * 3); N.set(q.attributes.normal.array, k * 3); k += q.attributes.position.count; q.dispose(); }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(P, 3)); bg.setAttribute('normal', new T.BufferAttribute(N, 3));
      const me = new T.Mesh(bg, mt); me.userData.rallyPart = true; me.castShadow = false; me.receiveShadow = true; return me;
    }
    for (const k in K) { const me = mergeMesh(K[k], R(k)); if (me) grp.add(me); }
    for (const d of decals) grp.add(d);
    body.add(grp); body.userData.rallyParts = count; body.userData.rallyStuds = studs;
    return count;
  }

  // cutaway: hide the shell (every mesh that isn't a fitted part, a wheel or glass) to see the cockpit, boot and engine bay
  function cutaway(root, on) {
    if (!root) return;
    root.traverse((q) => {
      if (!q.isMesh || q.userData.rallyPart) return;
      let p = q; while (p && p !== root) { if (p.userData && p.userData.rallyPart) return; if (p.userData && p.userData.wheel) return; p = p.parent; }
      if (on) { if (q.userData.cutVis == null) q.userData.cutVis = q.visible; q.visible = false; }
      else if (q.userData.cutVis != null) { q.visible = q.userData.cutVis; delete q.userData.cutVis; }
    });
  }
  // snow studs show on snow and ice
  function studs(root, on) { if (!root) return; root.traverse((q) => { if (q.name === 'rally-studs') q.visible = !!on; }); }
  G.RallyParts = { fit, cutaway, studs, ALL, APEX_HAS, TAIL_HAS };
  // All-Turf Rally: every builder's vehicles get the parts (its modern cars come from the Apex builder, so they skip what it has)
  const Kit = G.RallyKit;
  if (Kit && Kit.buildClassic && !Kit.__parts) {
    Kit.__parts = true;
    const skipFor = (s) => s.proc ? new Set([...APEX_HAS, ...TAIL_HAS, 'mudflaps', 'archesF', 'archesR']) : TAIL_HAS;
    const go = (T, out, s, mat) => { try { if (out && out.body) fit(T, { body: out.body, wheels: out.wheels, mat, skip: skipFor(s), seed: s.id || s.name, num: out.num || s.num, front: 1 }); } catch (e) { /* details are a bonus */ } return out; };
    // guest shapes arrive after their build: fit once the body has its meshes
    const when = (T, out, s, mat) => { if (!out || !out.body) return out; const b = out.body, has = () => { let n = 0; b.traverse((q) => { if (q.isMesh && q.visible && !q.userData.rallyPart) n++; }); return n > 0; }; if (has()) return go(T, out, s, mat); let k = 0; const t = setInterval(() => { if (has()) { clearInterval(t); go(T, out, s, mat); } else if (++k > 80) clearInterval(t); }, 300); return out; };
    const c0 = Kit.buildClassic, h0 = Kit.buildHeavy, g0 = Kit.guestBuild;
    Kit.buildClassic = (T, s, mat) => when(T, c0(T, s, mat), s, mat);
    if (h0) Kit.buildHeavy = (T, s, mat) => when(T, h0(T, s, mat), s, mat);
    if (g0) Kit.guestBuild = (T, s, mat) => when(T, g0(T, s, mat), s, mat);
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
