// A Walk in the Woods: the 3D view. Produced by Jack Orville Rose Jr
// three.js r187 with its WebGPU renderer (it falls back to WebGL 2 in browsers without WebGPU).
// Every map already builds its world as shapes for the 2D painter. This module takes the same shapes each frame and rebuilds them
// as real 3D geometry: walls, floors, roofs, paths and furniture come through the engine's 3D helpers with the depth of every corner,
// so they become true 3D faces with lighting and shadows. Trees and bushes are rebuilt as real 3D models (trunks, cones, leafy crowns)
// from the same objects the 2D view draws them from. Other plants and animals stay cut-out cards standing at their distance.
// The camera uses the engine's own projection, so the 3D picture lines up exactly with the sky the 2D engine still paints behind it.
import * as THREE from '../hub/vendor/three-0.187/three.webgpu.js';
import { fog, uniform, positionView, exp, float } from '../hub/vendor/three-0.187/three.tsl.js';

const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }   // sRGB → linear
const lin = v => LIN[Math.max(0, Math.min(255, v | 0))];
const GLASS = new Set(['win', 'winL', 'skyB', 'water']);   // sunlight passes through these
const CONIFER = new Set(['pine', 'spruce', 'snowpine']), BROAD = new Set(['oak', 'maple', 'blossom', 'pear', 'citrus', 'liveoak', 'willow']), TREE3 = new Set([...CONIFER, ...BROAD, 'birch', 'dead', 'bush']);

function rnd(seed) { let s = (seed | 0) || 0x2545F491; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

// a tree's parts, worked out once from its object: [shape, x, y, z (local, metres), sx, sy, sz, tilt, turn, role, colour index, tone]
function treeParts(o) {
  if (o._t3) return o._t3; const R = rnd(o.sd || o.id || 7), h = o.h || 8, r = Math.max(0.08, o.r || 0.25), L = [], lv = o.lv || 0, t = o.t;
  const trunk = (H, role = 'trunk', rr = r) => L.push(['trunk', 0, 0, 0, rr, H, rr, 0, 0, role, 0, 0]);
  if (t === 'bush') { const s = o.s || 0.8, n = 3; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = i ? 0.35 * s : 0, rr = (i ? 0.45 : 0.6) * s; L.push(['blob', Math.cos(a) * d, rr * 0.75, Math.sin(a) * d, rr, rr * 0.85, rr, 0, R() * 6.28, 'bush', lv + i, i ? -0.06 : 0]); } }
  else if (CONIFER.has(t)) { const sp = t === 'spruce', n = sp ? 4 : 3, w = sp ? 0.8 : 1; trunk(h * 0.4);
    for (let k = 0; k < n; k++) { const y = h * (0.2 + k * (sp ? 0.18 : 0.22)), ch = h * (0.42 - k * 0.05), cr = h * (0.24 - k * (sp ? 0.045 : 0.055)) * w; L.push(['cone', 0, y, 0, cr, ch, cr, 0, R() * 6.28, k % 2 ? 'pineD' : 'pine', lv, 0]); if (t === 'snowpine') L.push(['cone', 0, y + ch * 0.55, 0, cr * 0.5, ch * 0.45, cr * 0.5, 0, R() * 6.28, 'light', 0, 0.05]); } }
  else if (t === 'birch') { trunk(h * 0.78, 'birch', r * 0.8); for (let k = 0; k < 4; k++) { const a = R() * 6.28, d = h * 0.07, cr = h * (0.13 + R() * 0.05); L.push(['blob', Math.cos(a) * d, h * (0.6 + k * 0.08), Math.sin(a) * d, cr, cr * 1.15, cr, 0, R() * 6.28, 'leaf', lv + k, k % 2 ? -0.05 : 0.03]); } }
  else if (t === 'dead') { trunk(h * 0.9, 'trunk', r * 0.9); for (let k = 0; k < 4; k++) L.push(['trunk', 0, h * (0.4 + k * 0.12), 0, r * 0.35, h * 0.32, r * 0.35, 0.75, R() * 6.28, 'trunk', 0, -0.05]); }
  else { const role = t === 'maple' ? 'maple' : t === 'blossom' ? 'blossom' : t === 'willow' ? 'leafL' : 'leaf', wide = t === 'liveoak' ? 1.35 : t === 'blossom' ? 1.25 : 1, cy = h * (t === 'blossom' ? 0.62 : 0.66), cr = h * 0.27 * wide;
    trunk(h * 0.6, 'trunk', r);
    L.push(['blob', 0, cy, 0, cr, cr * (t === 'willow' ? 1.2 : 0.85), cr, 0, R() * 6.28, role, lv, 0]);
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + R() * 0.8, d = cr * 0.55, s2 = cr * (0.55 + R() * 0.15); L.push(['blob', Math.cos(a) * d, cy + (R() - 0.4) * cr * 0.5 - (t === 'willow' ? cr * 0.35 : 0), Math.sin(a) * d, s2, s2 * (t === 'willow' ? 1.4 : 0.9), s2, 0, R() * 6.28, role, lv + k + 1, k % 2 ? -0.07 : 0.04]); } }
  return (o._t3 = L);
}

export async function create() {
  // the 3D picture is its own canvas, laid exactly over the game's 2D canvas (browsers can't reliably copy a WebGPU canvas into a 2D one)
  const canvas = document.createElement('canvas'); canvas.id = 'c3';
  canvas.style.cssText = 'position:absolute;inset:0;margin:auto;width:100vw;height:100vh;object-fit:contain;display:none;pointer-events:none';
  const base = document.getElementById('c'); base.after(canvas);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: true });
  await renderer.init();
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const backend = renderer.backend && renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';

  const scene = new THREE.Scene();
  // fog that matches the 2D engine: the colour moves toward the fog colour by amount × (1 − e^(−distance / reach))
  const uFogCol = uniform(new THREE.Color(1, 1, 1)), uFogAmt = uniform(0), uFogReach = uniform(45);
  scene.fogNode = fog(uFogCol, uFogAmt.mul(float(1).sub(exp(positionView.z.div(uFogReach)))));

  const hemi = new THREE.HemisphereLight(0xf6f7fb, 0xe4dbcb, 2.7); scene.add(hemi);   // soft light from every side, so a room out of the sun keeps the colours it has in 2D
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 240 });
  sun.shadow.bias = -0.0009; sun.shadow.normalBias = 0.07;   // enough that walls the sun grazes don't streak sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const SUN = new THREE.Vector3(0.45, 0.6, -0.66).normalize();   // a mid-morning sun, low enough to fall in through the windows

  // a see-through ground that only shows shadows, for maps whose ground is painted by the 2D backdrop
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShadowNodeMaterial({ opacity: 0.32 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; catcher.renderOrder = -1; catcher.frustumCulled = false; catcher.material.depthWrite = false;
  scene.add(catcher);

  // the world is one mesh, rebuilt every frame in the engine's drawing order (back to front), so it hides things exactly as the 2D view does.
  // It writes depth as it goes, so the 3D trees drawn after it are hidden by whatever stands in front of them.
  const mat = new THREE.MeshLambertNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: true, depthWrite: true }); mat.depthFunc = THREE.AlwaysDepth;   // always drawn, in order, but leaving its depth behind (WebGL writes no depth with the test off)
  const castMat = new THREE.MeshBasicNodeMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  let cap = 0, ccap = 0, pos, nor, col, cpos, geo = null, cgeo = null;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; scene.add(mesh);
  const caster = new THREE.Mesh(new THREE.BufferGeometry(), castMat); caster.frustumCulled = false; caster.castShadow = true; caster.receiveShadow = false; scene.add(caster);   // the same shapes minus glass: what blocks the sun
  const attr = a => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); return b; };
  const grow = (n, nc) => {
    if (n > cap) { cap = Math.max(n, cap * 1.5 | 0, 30000); pos = new Float32Array(cap * 3); nor = new Float32Array(cap * 3); col = new Float32Array(cap * 3); if (geo) geo.dispose(); geo = new THREE.BufferGeometry(); geo.setAttribute('position', attr(pos)); geo.setAttribute('normal', attr(nor)); geo.setAttribute('color', attr(col)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); mesh.geometry = geo; }
    if (nc > ccap) { ccap = Math.max(nc, ccap * 1.5 | 0, 30000); cpos = new Float32Array(ccap * 3); if (cgeo) cgeo.dispose(); cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', attr(cpos)); cgeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); caster.geometry = cgeo; }
  };

  // 3D trees: one instanced mesh per shape (trunk, cone, leafy blob), drawn after the world with a depth test
  const G3 = { trunk: new THREE.CylinderGeometry(0.62, 1, 1, 7, 1).translate(0, 0.5, 0), cone: new THREE.ConeGeometry(1, 1, 9, 1).translate(0, 0.5, 0), blob: new THREE.IcosahedronGeometry(1, 1) };
  const inst = {}; const tMat = new THREE.MeshLambertNodeMaterial({ flatShading: true });
  const instFor = (k, n) => { let m = inst[k]; if (m && m.userData.cap >= n) return m; const capN = Math.max(n, m ? m.userData.cap * 2 : 2048); if (m) { scene.remove(m); m.dispose(); }
    m = new THREE.InstancedMesh(G3[k], tMat, capN); m.userData.cap = capN; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 1; m.setColorAt(0, new THREE.Color()); scene.add(m); inst[k] = m; return m; };
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), V3 = new THREE.Vector3(), SC = new THREE.Vector3(), CL = new THREE.Color(), fakeP = { role: '', lv: 0, fc: undefined, id: 0, z: 0, tone: 0 };

  const camera = new THREE.PerspectiveCamera(); camera.matrixAutoUpdate = false; camera.matrixWorldAutoUpdate = false;
  let PROJ = null; camera.updateProjectionMatrix = function () { if (PROJ) { this.projectionMatrix.makePerspective(...PROJ, this.coordinateSystem); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); } };
  camera.coordinateSystem = renderer.coordinateSystem;

  const v2 = [];
  // draw one frame. g: { C, prims, W, H, F, HZ, scale, colorOf, fogCol, fogAmt, fogReach, ground }
  function draw(g) {
    const { C, prims, W, H, F, HZ } = g, c = C.c, s = C.s, near = 0.04, far = 3000;
    // the engine's projection: x = W/2 + F·xr/zr, y = HZ − F·(Y − cy)/zr, with the horizon at HZ (looking up or down slides it)
    PROJ = [-(W / 2) * near / F, (W / 2) * near / F, HZ * near / F, -(H - HZ) * near / F, near, far]; camera.updateProjectionMatrix();
    camera.matrixWorld.set(c, 0, -s, C.cx, 0, 1, 0, C.cy, s, 0, c, -C.cz, 0, 0, 0, 1); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    // screen point + depth → world (three.js z is the engine's −z, so the world keeps its handedness)
    const un = (x, y, d, o, i) => { const xr = (x - W / 2) * d / F; o[i] = C.cx + xr * c + d * s; o[i + 1] = C.cy - (y - HZ) * d / F; o[i + 2] = -(C.cz - xr * s + d * c); };
    let n = 0; for (const p of prims) n += p.k === 'l' ? (p.pts.length - 1) * 6 : (p.pts.length - 2) * 3; grow(n + 6, n + 6);
    let v = 0, cv = 0; const q = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], trees = new Set();
    const put = (P3, k, nx, ny, nz, r, gg, b) => { const j = v * 3; pos[j] = P3[k]; pos[j + 1] = P3[k + 1]; pos[j + 2] = P3[k + 2]; nor[j] = nx; nor[j + 1] = ny; nor[j + 2] = nz; col[j] = r; col[j + 1] = gg; col[j + 2] = b; v++; };
    for (const p of prims) {
      if (p.src && TREE3.has(p.src.t)) { trees.add(p.src); continue; }   // drawn below as a real 3D tree
      if (p.sunp) continue;   // a painted patch of sunlight: here the real sun does it
      const pts = p.pts; if (!pts || pts.length < 2 || !(p.z > 0)) continue;
      let cc; try { cc = g.colorOf(p); } catch (e) { continue; } const r = lin(cc[0]), gg = lin(cc[1]), b = lin(cc[2]), v0 = v;
      if (p.k === 'l') {   // a line: a ribbon as wide on screen as the 2D stroke
        const hw = Math.max(0.6, (p.w || 1) / 2);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], e = pts[i + 1], da = a.d || p.z, de = e.d || p.z; if (!Number.isFinite(a[0] + a[1] + e[0] + e[1] + da + de)) continue; let dx = e[0] - a[0], dy = e[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx = -dy / L * hw; dy = (e[0] - a[0]) / L * hw;
          un(a[0] + dx, a[1] + dy, da, q, 0); un(a[0] - dx, a[1] - dy, da, q, 3); un(e[0] - dx, e[1] - dy, de, q, 6); un(e[0] + dx, e[1] + dy, de, q, 9);
          put(q, 0, 0, 1, 0, r, gg, b); put(q, 3, 0, 1, 0, r, gg, b); put(q, 6, 0, 1, 0, r, gg, b); put(q, 0, 0, 1, 0, r, gg, b); put(q, 6, 0, 1, 0, r, gg, b); put(q, 9, 0, 1, 0, r, gg, b);
        }
      } else if (pts.length >= 3) {
        const m = pts.length; if (v2.length < m * 3) v2.length = m * 3;
        let real = 0, bad = false; for (let i = 0; i < m; i++) { const pt = pts[i]; if (pt.d) real++; un(pt[0], pt[1], pt.d || p.z, v2, i * 3); if (!Number.isFinite(v2[i * 3] + v2[i * 3 + 1] + v2[i * 3 + 2])) bad = true; }
        if (bad) continue;   // a shape with a broken point is skipped rather than spoiling the frame
        // a face built in 3D: its true normal (Newell). A cut-out: it faces up, so it takes the light like the ground it stands on.
        let nx = 0, ny = 1, nz = 0;
        if (real * 2 >= m) { nx = ny = nz = 0; for (let i = 0; i < m; i++) { const a = i * 3, e = ((i + 1) % m) * 3; nx += (v2[a + 1] - v2[e + 1]) * (v2[a + 2] + v2[e + 2]); ny += (v2[a + 2] - v2[e + 2]) * (v2[a] + v2[e]); nz += (v2[a] - v2[e]) * (v2[a + 1] + v2[e + 1]); } const L = Math.hypot(nx, ny, nz); if (L > 1e-9) { nx /= L; ny /= L; nz /= L; } else { nx = 0; ny = 1; nz = 0; } }
        // triangles: a fan when the outline is convex on screen (nearly always), otherwise ear clipping
        let sg = 0, convex = true; for (let i = 0; i < m && convex; i++) { const a = pts[i], e = pts[(i + 1) % m], f = pts[(i + 2) % m], cr = (e[0] - a[0]) * (f[1] - e[1]) - (e[1] - a[1]) * (f[0] - e[0]); if (Math.abs(cr) < 1e-6) continue; const sn = cr > 0 ? 1 : -1; if (!sg) sg = sn; else if (sn !== sg) convex = false; }
        if (convex) { for (let i = 1; i < m - 1; i++) { put(v2, 0, nx, ny, nz, r, gg, b); put(v2, i * 3, nx, ny, nz, r, gg, b); put(v2, (i + 1) * 3, nx, ny, nz, r, gg, b); } }
        else { const shp = pts.map(pt => new THREE.Vector2(pt[0], pt[1])); let fs; try { fs = THREE.ShapeUtils.triangulateShape(shp, []); } catch (e) { fs = []; } for (const [i0, i1, i2] of fs) { put(v2, i0 * 3, nx, ny, nz, r, gg, b); put(v2, i1 * 3, nx, ny, nz, r, gg, b); put(v2, i2 * 3, nx, ny, nz, r, gg, b); } }
      }
      if (!GLASS.has(p.role) && !p.gnd && v > v0) { cpos.set(pos.subarray(v0 * 3, v * 3), cv * 3); cv += v - v0; }   // everything but glass and the ground blocks the sun
    }
    geo.setDrawRange(0, v); for (const k of ['position', 'normal', 'color']) geo.attributes[k].needsUpdate = true;
    cgeo.setDrawRange(0, cv); cgeo.attributes.position.needsUpdate = true;

    // the trees
    const cnt = { trunk: 0, cone: 0, blob: 0 }, parts = []; for (const o of trees) for (const pt of treeParts(o)) { cnt[pt[0]]++; parts.push([o, pt]); }
    for (const k in cnt) instFor(k, cnt[k] + 1).count = 0;
    for (const [o, pt] of parts) { const [k, lx, ly, lz, sx, sy, sz, tilt, turn, role, ci, tone] = pt, m = inst[k], i = m.count++;
      V3.set(o.x + lx, ly, -(o.z + lz)); EU.set(tilt ? tilt * Math.cos(turn) : 0, turn, tilt ? tilt * Math.sin(turn) : 0); QT.setFromEuler(EU); SC.set(sx, sy, sz); M4.compose(V3, QT, SC); m.setMatrixAt(i, M4);
      fakeP.role = role; fakeP.lv = ci; fakeP.id = o.id || 0; fakeP.z = Math.hypot(o.x - C.cx, o.z - C.cz); fakeP.tone = tone; let cc; try { cc = g.colorOf(fakeP); } catch (e) { cc = [90, 120, 70]; } CL.setRGB(lin(cc[0]), lin(cc[1]), lin(cc[2])); m.setColorAt(i, CL); }
    for (const k in inst) { const m = inst[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    // light and fog follow the player
    const px = C.cx, pz = -C.cz; sun.position.set(px + SUN.x * 100, SUN.y * 100, pz + SUN.z * 100); sun.target.position.set(px, 0, pz); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    catcher.position.set(px, 0.01, pz); catcher.visible = !!g.ground;
    uFogCol.value.setRGB(lin(g.fogCol[0]), lin(g.fogCol[1]), lin(g.fogCol[2])); uFogAmt.value = g.fogAmt; uFogReach.value = Math.max(1, g.fogReach);
    const w = Math.round(W * g.scale), h = Math.round(H * g.scale); if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    renderer.render(scene, camera); api.verts = v; api.trees = trees.size;
    return canvas;
  }
  const show = on => { canvas.style.display = on ? 'block' : 'none'; };
  const api = { draw, show, backend, canvas, renderer, camera, scene, verts: 0, trees: 0 };
  return api;
}
