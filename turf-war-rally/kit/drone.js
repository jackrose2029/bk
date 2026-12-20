// A camera drone that flies after the car during a run: a cinema quadcopter with spinning rotors, navigation lights and a
// camera on a gimbal, so it can be seen from the other views, and a view from its own camera. Shared by Apex Rally and
// All Turf Rally (each passes its own copy of three.js). Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  if (G.RallyDrone) return;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // what the drone is built from. Engines that bundle a trimmed three.js only hand over a few classes, so the rest is
  // found through the scene itself, and the shapes are made here
  function kit(T, scene) {
    const proto = (o) => Object.getPrototypeOf(o.constructor.prototype).constructor;
    const Group = T.Group || T.Object3D || (scene && proto(scene));
    const V3 = T.Vector3 || (scene && scene.position.constructor);
    let Lit = T.MeshStandardMaterial || T.MeshLambertMaterial || T.MeshPhongMaterial;
    if (!Lit && scene) scene.traverse((o) => { if (!Lit && o.isMesh && o.material && (o.material.isMeshStandardMaterial || o.material.isMeshLambertMaterial || o.material.isMeshPhongMaterial)) Lit = o.material.constructor; });
    const std = !!(Lit && Lit.prototype && Lit.prototype.isMeshStandardMaterial);
    const mat = (c, o = {}) => Lit ? new Lit(Object.assign({ color: c }, std ? { roughness: o.roughness ?? 0.55, metalness: o.metalness ?? 0.25 } : {})) : new T.MeshBasicMaterial({ color: c });
    const geo = (pos, nor, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g; };
    const box = (w, h, d) => { const P = [], N = [], I = []; const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], S = [w / 2, h / 2, d / 2];
      for (const n of F) { const a = n[0] ? 1 : 0, u = [n[1] || n[2] ? 1 : 0, 0, 0], v = [0, 0, 0]; const ax = n.findIndex((x) => x), o1 = (ax + 1) % 3, o2 = (ax + 2) % 3; const b = P.length / 3;
        for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [0, 0, 0]; c[ax] = n[ax] * S[ax]; c[o1] = p * S[o1]; c[o2] = q * S[o2]; P.push(...c); N.push(...n); }
        if (n[ax] > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); void a; void u; void v; }
      return geo(P, N, I); };
    const cyl = (r1, r2, h, n = 14) => { const P = [], N = [], I = [];
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(c * r1, h / 2, s * r1, c * r2, -h / 2, s * r2); N.push(c, 0, s, c, 0, s); }
      for (let i = 0; i < n; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      for (const [y, r, ny] of [[h / 2, r1, 1], [-h / 2, r2, -1]]) { const c0 = P.length / 3; P.push(0, y, 0); N.push(0, ny, 0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(0, ny, 0); } for (let i = 0; i < n; i++) ny > 0 ? I.push(c0, c0 + i + 2, c0 + i + 1) : I.push(c0, c0 + i + 1, c0 + i + 2); }
      return geo(P, N, I); };
    const ball = (r, n = 8) => { const P = [], N = [], I = [];
      for (let j = 0; j <= n; j++) { const t = j / n * Math.PI; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a); P.push(x * r, y * r, z * r); N.push(x, y, z); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
      return geo(P, N, I); };
    return { Group, V3, mat, basic: (c, o = {}) => new T.MeshBasicMaterial(Object.assign({ color: c }, o)), box, cyl, ball, Mesh: T.Mesh };
  }

  function build(T, scene) {
    const K = kit(T, scene), g = new K.Group(); g.name = 'camera-drone';
    const body = K.mat(0x23272d), trim = K.mat(0xff6a13), dark = K.mat(0x111316, { roughness: 0.8 }), metal = K.mat(0x9aa1a8, { metalness: 0.7, roughness: 0.35 });
    const mesh = (geo, m, x = 0, y = 0, z = 0, parent = g) => { const o = new K.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
    mesh(K.box(0.46, 0.14, 0.62), body);                     // main body
    mesh(K.box(0.34, 0.08, 0.4), trim, 0, 0.1, -0.02);       // orange top shell
    mesh(K.box(0.2, 0.06, 0.12), dark, 0, 0.12, 0.2);        // GPS puck
    mesh(K.box(0.3, 0.1, 0.18), dark, 0, -0.02, -0.36);      // battery
    const rotors = [];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const ax = sx * 0.62, az = sz * 0.58, len = Math.hypot(ax, az);
      const arm = mesh(K.cyl(0.03, 0.035, len, 8), body, ax / 2, 0, az / 2); arm.rotation.order = 'YXZ'; arm.rotation.y = -Math.atan2(az, ax); arm.rotation.z = Math.PI / 2;
      mesh(K.cyl(0.06, 0.07, 0.1), metal, ax, 0.05, az);      // motor
      const hub = new K.Group(); hub.position.set(ax, 0.11, az); g.add(hub);
      for (const r of [0, Math.PI / 2]) { const b = mesh(K.box(0.62, 0.008, 0.05), dark, 0, 0, 0, hub); b.rotation.y = r; }
      mesh(K.cyl(0.33, 0.33, 0.004, 28), K.basic(0x1a1d21, { transparent: true, opacity: 0.22, depthWrite: false }), 0, 0, 0, hub);
      rotors.push({ hub, dir: sx * sz });
      mesh(K.cyl(0.015, 0.015, 0.26, 6), dark, ax * 0.45, -0.18, az * 0.45); // leg
    }
    mesh(K.box(0.04, 0.03, 0.9), dark, 0.2, -0.31, 0); mesh(K.box(0.04, 0.03, 0.9), dark, -0.2, -0.31, 0); // landing skids
    // gimbal and camera under the nose
    const gim = new K.Group(); gim.position.set(0, -0.16, 0.18); g.add(gim);
    mesh(K.cyl(0.05, 0.05, 0.08, 10), metal, 0, 0.02, 0, gim);
    const cam = new K.Group(); cam.position.y = -0.07; gim.add(cam);
    mesh(K.box(0.14, 0.12, 0.16), dark, 0, 0, 0, cam);
    const lens = mesh(K.cyl(0.045, 0.05, 0.08, 16), metal, 0, 0, 0.11, cam); lens.rotation.x = Math.PI / 2;
    const glass = mesh(K.cyl(0.035, 0.035, 0.01, 16), K.basic(0x3a6bd6), 0, 0, 0.155, cam); glass.rotation.x = Math.PI / 2;
    // navigation lights: red on the left, green on the right, a white strobe at the back
    mesh(K.ball(0.035), K.basic(0xff2a2a), 0.62, -0.02, 0.58); mesh(K.ball(0.035), K.basic(0x2aff5a), -0.62, -0.02, 0.58);
    const strobe = mesh(K.ball(0.04), K.basic(0xffffff), 0, 0.02, -0.46);
    g.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); g.children[0].castShadow = true; // only the body throws a shadow: fewer draw calls
    // fewer draw calls: the still parts become one mesh per material (rotors, gimbal and strobe keep moving)
    try { if (G.RallyLife) G.RallyLife.kit(T, scene).bake(g, (o) => rotors.some((r) => r.hub === o) || o === gim || o === strobe); } catch (e) { /* drawn as separate parts */ }
    g.scale.setScalar(1.6); // a big cinema drone, so it reads from the chase cameras
    return { g, rotors, gim, cam, strobe, V3: K.V3 };
  }

  // one drone per scene. s: {x, y, z, yaw} of the car (yaw: 0 = facing +z), ground(x, z) -> height
  function create(T, scene) {
    const parts = build(T, scene), g = parts.g;
    const st = { p: null, v: [0, 0, 0], car: null, cv: [0, 0, 0], t: 0, yaw: 0, tilt: [0, 0], scene: null };
    const self = {
      group: g,
      attach(scene) { if (st.scene === scene) return; if (st.scene) st.scene.remove(g); st.scene = scene; if (scene) scene.add(g); st.p = null; },
      detach() { if (st.scene) st.scene.remove(g); st.scene = null; st.p = null; },
      reset() { st.p = null; },
      set visible(v) { g.visible = v; }, get visible() { return g.visible; },
      // where it wants to be: behind, above and a little to the right of the car, drifting slowly from side to side
      update(dt, s, ground) {
        if (!(dt > 0) || !Number.isFinite(s.x)) return;
        dt = Math.min(dt, 0.1); st.t += dt;
        const y0 = Number.isFinite(s.y) ? s.y : ground(s.x, s.z);
        if (st.car) { const k = Math.min(1, dt * 6); for (let i = 0; i < 3; i++) { const d = ([s.x, y0, s.z][i] - st.car[i]) / dt; if (Number.isFinite(d) && Math.abs(d) < 150) st.cv[i] += (d - st.cv[i]) * k; } }
        const jump = st.car && Math.hypot(s.x - st.car[0], s.z - st.car[2]) > 40; st.car = [s.x, y0, s.z];
        const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), sp = Math.hypot(st.cv[0], st.cv[2]);
        const side = 3.2 * Math.sin(st.t * 0.23) + 1.2, back = 9 + Math.min(sp, 50) * 0.08, up = 5.2 + Math.sin(st.t * 0.37) * 0.8;
        const tx = s.x - fx * back - fz * side, tz = s.z - fz * back + fx * side;
        let ty = y0 + up; const gt = ground(tx, tz); if (Number.isFinite(gt)) ty = Math.max(ty, gt + 3);
        if (!st.p || jump) { st.p = [tx, ty, tz]; st.v = st.cv.slice(); }
        // a spring that matches the car's speed, so it keeps up at full pace but swings wide when the car changes direction
        const K = 3.2, C = 3.0, a = [K * (tx - st.p[0]) + C * (st.cv[0] - st.v[0]), K * (ty - st.p[1]) + C * (st.cv[1] - st.v[1]) * 0.6 - st.v[1] * 0.8, K * (tz - st.p[2]) + C * (st.cv[2] - st.v[2])];
        for (let i = 0; i < 3; i++) { st.v[i] += a[i] * dt; st.p[i] += st.v[i] * dt; }
        const gh = ground(st.p[0], st.p[2]); if (Number.isFinite(gh) && st.p[1] < gh + 2.2) { st.p[1] = gh + 2.2; st.v[1] = Math.max(0, st.v[1]); }
        const hover = Math.sin(st.t * 2.1) * 0.06;
        g.position.set(st.p[0], st.p[1] + hover, st.p[2]);
        // faces the car, and tips into its acceleration like a real quadcopter
        const want = Math.atan2(s.x - st.p[0], s.z - st.p[2]); st.yaw += wrap(want - st.yaw) * Math.min(1, dt * 3);
        const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), af = a[0] * sy + a[2] * cy, ar = a[0] * cy - a[2] * sy;
        st.tilt[0] += (cl(af * 0.035, -0.45, 0.45) - st.tilt[0]) * Math.min(1, dt * 5); st.tilt[1] += (cl(-ar * 0.035, -0.45, 0.45) - st.tilt[1]) * Math.min(1, dt * 5);
        g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = st.yaw; g.rotation.x = st.tilt[0]; g.rotation.z = st.tilt[1];
        for (const r of parts.rotors) r.hub.rotation.y += r.dir * dt * 90;
        parts.strobe.visible = (st.t % 1.2) < 0.08;
        // the gimbal keeps the camera on the car whatever the body does
        g.updateMatrixWorld(true);
        parts.cam.lookAt(s.x, y0 + 0.6, s.z);
      },
      // puts a camera at the drone's lens, looking at the car; gives back a lens angle
      view(camera, s) {
        if (!st.p) return 55;
        const lens = new parts.V3(); parts.cam.getWorldPosition(lens);
        camera.position.copy(lens); camera.up.set(0, 1, 0);
        const y0 = Number.isFinite(s.y) ? s.y : st.car ? st.car[1] : 0;
        camera.lookAt(s.x + Math.sin(s.yaw) * 2, y0 + 0.5, s.z + Math.cos(s.yaw) * 2);
        const d = Math.hypot(s.x - lens.x, s.z - lens.z, y0 - lens.y);
        return cl(2 * Math.atan(5.5 / Math.max(d, 1)) * 180 / Math.PI, 28, 70);
      },
    };
    return self;
  }
  G.RallyDrone = { create };
})(typeof globalThis !== 'undefined' ? globalThis : window);
