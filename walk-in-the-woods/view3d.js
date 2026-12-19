// A Walk in the Woods: the 3D view. Produced by Jack Orville Rose Jr
// three.js r187 with its WebGPU renderer (it falls back to WebGL 2 in browsers without WebGPU).
// Every map already builds its world as shapes for the 2D painter. This module takes the same shapes each frame and rebuilds them
// as real 3D geometry: walls, floors, roofs, paths and furniture come through the engine's 3D helpers with the depth of every corner,
// so they become true 3D faces with lighting and shadows. Plants and animals are drawn by the engine as flat cut-outs, so they become
// cut-out cards standing at their distance, the way many 3D games draw foliage. The camera uses the engine's own projection, so the
// 3D picture lines up exactly with the sky, signs and labels the 2D engine still draws around it.
import * as THREE from '../hub/vendor/three-0.187/three.webgpu.js';
import { fog, uniform, positionView, exp, float } from '../hub/vendor/three-0.187/three.tsl.js';

const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }   // sRGB → linear
const lin = v => LIN[Math.max(0, Math.min(255, v | 0))];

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

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8170, 2.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.25); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const SUN = new THREE.Vector3(0.42, 0.82, 0.39).normalize();

  // a see-through ground that only shows shadows, for maps whose ground is painted by the 2D backdrop
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShadowNodeMaterial({ opacity: 0.28 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; catcher.renderOrder = -1; catcher.frustumCulled = false; catcher.material.depthWrite = false;
  scene.add(catcher);

  // everything else is one mesh, rebuilt every frame in the engine's drawing order (back to front), so it hides things exactly as the 2D view does
  const mat = new THREE.MeshLambertNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  let cap = 0, pos, nor, col, geo = null;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const grow = n => {
    if (n <= cap) return; cap = Math.max(n, cap * 1.5 | 0, 30000); pos = new Float32Array(cap * 3); nor = new Float32Array(cap * 3); col = new Float32Array(cap * 3);
    if (geo) geo.dispose(); geo = new THREE.BufferGeometry();
    for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, b); }
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); mesh.geometry = geo;   // drawn whole every frame, so it never needs measuring
  };

  const camera = new THREE.PerspectiveCamera(); camera.matrixAutoUpdate = false; camera.matrixWorldAutoUpdate = false;
  let PROJ = null; camera.updateProjectionMatrix = function () { if (PROJ) { this.projectionMatrix.makePerspective(...PROJ, this.coordinateSystem); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); } };
  camera.coordinateSystem = renderer.coordinateSystem;

  const tri = [], v2 = [];
  // draw one frame. g: { C, prims, W, H, F, HZ, scale, colorOf, fogCol, fogAmt, fogReach, ground }
  function draw(g) {
    const { C, prims, W, H, F, HZ } = g, c = C.c, s = C.s, near = 0.08, far = 3000;
    // the engine's projection: x = W/2 + F·xr/zr, y = HZ − F·(Y − cy)/zr, with the horizon at HZ (looking up or down slides it)
    PROJ = [-(W / 2) * near / F, (W / 2) * near / F, HZ * near / F, -(H - HZ) * near / F, near, far]; camera.updateProjectionMatrix();
    camera.matrixWorld.set(c, 0, -s, C.cx, 0, 1, 0, C.cy, s, 0, c, -C.cz, 0, 0, 0, 1); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    // screen point + depth → world (three.js z is the engine's −z, so the world keeps its handedness)
    const un = (x, y, d, o, i) => { const xr = (x - W / 2) * d / F; o[i] = C.cx + xr * c + d * s; o[i + 1] = C.cy - (y - HZ) * d / F; o[i + 2] = -(C.cz - xr * s + d * c); };
    let n = 0; for (const p of prims) n += p.k === 'l' ? (p.pts.length - 1) * 6 : (p.pts.length - 2) * 3; grow(n + 6);
    let v = 0; const q = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const put = (P3, k, nx, ny, nz, r, gg, b) => { const j = v * 3; pos[j] = P3[k]; pos[j + 1] = P3[k + 1]; pos[j + 2] = P3[k + 2]; nor[j] = nx; nor[j + 1] = ny; nor[j + 2] = nz; col[j] = r; col[j + 1] = gg; col[j + 2] = b; v++; };
    for (const p of prims) {
      const pts = p.pts; if (!pts || pts.length < 2 || !(p.z > 0)) continue;
      let cc; try { cc = g.colorOf(p); } catch (e) { continue; } const r = lin(cc[0]), gg = lin(cc[1]), b = lin(cc[2]);
      if (p.k === 'l') {   // a line: a ribbon as wide on screen as the 2D stroke
        const hw = Math.max(0.6, (p.w || 1) / 2);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], e = pts[i + 1], da = a.d || p.z, de = e.d || p.z; if (!Number.isFinite(a[0] + a[1] + e[0] + e[1] + da + de)) continue; let dx = e[0] - a[0], dy = e[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx = -dy / L * hw; dy = (e[0] - a[0]) / L * hw;
          un(a[0] + dx, a[1] + dy, da, q, 0); un(a[0] - dx, a[1] - dy, da, q, 3); un(e[0] - dx, e[1] - dy, de, q, 6); un(e[0] + dx, e[1] + dy, de, q, 9);
          put(q, 0, 0, 1, 0, r, gg, b); put(q, 3, 0, 1, 0, r, gg, b); put(q, 6, 0, 1, 0, r, gg, b); put(q, 0, 0, 1, 0, r, gg, b); put(q, 6, 0, 1, 0, r, gg, b); put(q, 9, 0, 1, 0, r, gg, b);
        }
        continue;
      }
      if (pts.length < 3) continue;
      const m = pts.length; if (v2.length < m * 3) v2.length = m * 3;
      let real = 0, bad = false; for (let i = 0; i < m; i++) { const pt = pts[i]; if (pt.d) real++; un(pt[0], pt[1], pt.d || p.z, v2, i * 3); if (!Number.isFinite(v2[i * 3] + v2[i * 3 + 1] + v2[i * 3 + 2])) bad = true; }
      if (bad) continue;   // a shape with a broken point is skipped rather than spoiling the frame
      // a face built in 3D: its true normal (Newell). A cut-out: it faces up, so it takes the light like the ground it stands on.
      let nx = 0, ny = 1, nz = 0;
      if (real * 2 >= m) { nx = ny = nz = 0; for (let i = 0; i < m; i++) { const a = i * 3, e = ((i + 1) % m) * 3; nx += (v2[a + 1] - v2[e + 1]) * (v2[a + 2] + v2[e + 2]); ny += (v2[a + 2] - v2[e + 2]) * (v2[a] + v2[e]); nz += (v2[a] - v2[e]) * (v2[a + 1] + v2[e + 1]); } const L = Math.hypot(nx, ny, nz); if (L > 1e-9) { nx /= L; ny /= L; nz /= L; } else { nx = 0; ny = 1; nz = 0; } }
      // triangles: a fan when the outline is convex on screen (nearly always), otherwise ear clipping
      let sg = 0, convex = true; for (let i = 0; i < m && convex; i++) { const a = pts[i], e = pts[(i + 1) % m], f = pts[(i + 2) % m], cr = (e[0] - a[0]) * (f[1] - e[1]) - (e[1] - a[1]) * (f[0] - e[0]); if (Math.abs(cr) < 1e-6) continue; const sn = cr > 0 ? 1 : -1; if (!sg) sg = sn; else if (sn !== sg) convex = false; }
      if (convex) { for (let i = 1; i < m - 1; i++) { put(v2, 0, nx, ny, nz, r, gg, b); put(v2, i * 3, nx, ny, nz, r, gg, b); put(v2, (i + 1) * 3, nx, ny, nz, r, gg, b); } }
      else { tri.length = 0; const shp = pts.map(pt => new THREE.Vector2(pt[0], pt[1])); let fs; try { fs = THREE.ShapeUtils.triangulateShape(shp, []); } catch (e) { fs = []; } for (const [i0, i1, i2] of fs) { put(v2, i0 * 3, nx, ny, nz, r, gg, b); put(v2, i1 * 3, nx, ny, nz, r, gg, b); put(v2, i2 * 3, nx, ny, nz, r, gg, b); } }
    }
    geo.setDrawRange(0, v); for (const k of ['position', 'normal', 'color']) geo.attributes[k].needsUpdate = true;
    // light and fog follow the player
    const px = C.cx, pz = -C.cz; sun.position.set(px + SUN.x * 90, SUN.y * 90, pz + SUN.z * 90); sun.target.position.set(px, 0, pz); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    catcher.position.set(px, 0.01, pz); catcher.visible = !!g.ground;
    uFogCol.value.setRGB(lin(g.fogCol[0]), lin(g.fogCol[1]), lin(g.fogCol[2])); uFogAmt.value = g.fogAmt; uFogReach.value = Math.max(1, g.fogReach);
    const w = Math.round(W * g.scale), h = Math.round(H * g.scale); if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    renderer.render(scene, camera); api.verts = v;
    return canvas;
  }
  const show = on => { canvas.style.display = on ? 'block' : 'none'; };
  const api = { draw, show, backend, canvas, renderer, camera, scene, verts: 0 };
  return api;
}
