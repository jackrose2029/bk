// A camera drone that flies after the car during a run: a cinema quadcopter with spinning rotors, navigation lights and a
// camera on a gimbal, so it can be seen from the other views, and a view from its own camera. Shared by Apex Rally and
// All Turf Rally (each passes its own copy of three.js). Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  if (G.RallyDrone) return;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function build(T) {
    const g = new T.Group(); g.name = 'camera-drone';
    const M = (c, o = {}) => new (T.MeshStandardMaterial || T.MeshLambertMaterial)(Object.assign({ color: c, roughness: 0.55, metalness: 0.25 }, o));
    const glow = (c) => new T.MeshBasicMaterial({ color: c });
    const body = M(0x23272d), trim = M(0xff6a13), dark = M(0x111316, { roughness: 0.8 }), metal = M(0x9aa1a8, { metalness: 0.7, roughness: 0.35 });
    const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    const cyl = (r1, r2, h, m, n = 14) => new T.Mesh(new T.CylinderGeometry(r1, r2, h, n), m);
    box(0.46, 0.14, 0.62, body);                       // main body
    box(0.34, 0.08, 0.4, trim, 0, 0.1, -0.02);         // orange top shell
    box(0.2, 0.06, 0.12, dark, 0, 0.12, 0.2);          // GPS puck
    box(0.3, 0.1, 0.18, dark, 0, -0.02, -0.36);        // battery
    const rotors = [];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const ax = sx * 0.62, az = sz * 0.58, len = Math.hypot(ax, az);
      const arm = cyl(0.03, 0.035, len, body, 8); arm.rotation.z = Math.PI / 2; arm.rotation.y = -Math.atan2(az, ax);
      arm.position.set(ax / 2, 0, az / 2); g.add(arm);
      const motor = cyl(0.06, 0.07, 0.1, metal); motor.position.set(ax, 0.05, az); g.add(motor);
      const hub = new T.Group(); hub.position.set(ax, 0.11, az); g.add(hub);
      for (const r of [0, Math.PI / 2]) { const b = new T.Mesh(new T.BoxGeometry(0.62, 0.008, 0.05), dark); b.rotation.y = r; hub.add(b); }
      const disc = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.004, 28), new T.MeshBasicMaterial({ color: 0x1a1d21, transparent: true, opacity: 0.22, depthWrite: false }));
      hub.add(disc); rotors.push({ hub, dir: sx * sz });
      const leg = cyl(0.015, 0.015, 0.26, dark, 6); leg.position.set(ax * 0.45, -0.18, az * 0.45); g.add(leg);
    }
    box(0.04, 0.03, 0.9, dark, 0.2, -0.31, 0); box(0.04, 0.03, 0.9, dark, -0.2, -0.31, 0); // landing skids
    // gimbal and camera under the nose
    const gim = new T.Group(); gim.position.set(0, -0.16, 0.18); g.add(gim);
    const yoke = cyl(0.05, 0.05, 0.08, metal, 10); yoke.position.y = 0.02; gim.add(yoke);
    const cam = new T.Group(); cam.position.y = -0.07; gim.add(cam);
    const camBody = new T.Mesh(new T.BoxGeometry(0.14, 0.12, 0.16), dark); cam.add(camBody);
    const lens = cyl(0.045, 0.05, 0.08, metal, 16); lens.rotation.x = Math.PI / 2; lens.position.z = 0.11; cam.add(lens);
    const glass = cyl(0.035, 0.035, 0.01, new T.MeshBasicMaterial({ color: 0x3a6bd6 }), 16); glass.rotation.x = Math.PI / 2; glass.position.z = 0.155; cam.add(glass);
    // navigation lights: red on the left, green on the right, a white strobe at the back
    const red = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), glow(0xff2a2a)); red.position.set(0.62, -0.02, 0.58); g.add(red);
    const green = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), glow(0x2aff5a)); green.position.set(-0.62, -0.02, 0.58); g.add(green);
    const strobe = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), glow(0xffffff)); strobe.position.set(0, 0.02, -0.46); g.add(strobe);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    g.scale.setScalar(1.6); // a big cinema drone, so it reads from the chase cameras
    return { g, rotors, gim, cam, strobe };
  }

  // one drone per scene. s: {x, y, z, yaw} of the car (yaw: 0 = facing +z), ground(x, z) -> height
  function create(T) {
    const parts = build(T), g = parts.g;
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
        const lens = new T.Vector3(); parts.cam.getWorldPosition(lens);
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
