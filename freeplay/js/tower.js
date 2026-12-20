/* FreePlay - ArcadeSim: floors sixteen to twenty-five. Ten huge halls above the Christmas village: a bounce park, an indoor
   beach, a mini-golf kingdom, a roller rink with bowling, an aquarium, a dinosaur jungle, a space station, an ice palace,
   candy land and a sky garden. This file holds the shared builders and the first five floors; tower2.js has the rest.
   Produced by Jack Orville Rose Jr */
'use strict';
const TWR = { base: -3300, gap: 300, q: [], names: ['Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first', 'Twenty-second', 'Twenty-third', 'Twenty-fourth', 'Twenty-fifth'] };
/* key, title, what it is (the lift shows this), colour */
const TWF = [
  ['bounce', 'Bounce Park', 'Trampolines, foam pit, ball pit and a climbing wall', '#ff5a3c'],
  ['beach', 'The Indoor Beach', 'Sand, a wave lagoon, water slides and a tiki bar', '#2ab0e8'],
  ['golf', 'Mini-Golf Kingdom', 'Eighteen holes with windmills, loops and a castle', '#3fb84a'],
  ['rink', 'Roller Rink and Bowling', 'A disco roller rink and twenty-four bowling lanes', '#c04ae8'],
  ['aqua', 'The Aquarium', 'Sharks overhead, a glass tunnel, jellyfish and penguins', '#1f78c8'],
  ['dino', 'Dino Jungle', 'Giant dinosaurs, a volcano and a rope bridge', '#4a9a2a'],
  ['space', 'Space Station', 'Rockets, planets, a moon base and low gravity', '#5a5ae8'],
  ['ice', 'Ice Palace', 'A skating rink, igloos, snowmen and the northern lights', '#7ad0f0'],
  ['candy', 'Candy Land', 'Lollipop forests, a chocolate river and a giant cake', '#f060a8'],
  ['sky', 'The Sky Garden', 'Hedge maze, ponds, a greenhouse and an observatory', '#2fa86a']
];
const tw_ = { ico: new THREE.IcosahedronGeometry(1, 0), ico2: new THREE.IcosahedronGeometry(1, 2), box: new THREE.BoxGeometry(1, 1, 1), cone: {}, cyl: {}, tor: {} };
const twCone = n => tw_.cone[n] || (tw_.cone[n] = new THREE.ConeGeometry(1, 1, n)), twCyl = n => tw_.cyl[n] || (tw_.cyl[n] = new THREE.CylinderGeometry(1, 1, 1, n)),
  twTor = t => tw_.tor[t] || (tw_.tor[t] = new THREE.TorusGeometry(1, t, 7, 22));
const twMat = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const TWC = ['#ff4a5a', '#ffb12a', '#3ad07a', '#2ab0f0', '#8a5af0', '#ff6ab8', '#f6e23a'];
/* start a floor: T gives box, ball, cone, cyl, beam and friends in coordinates measured from the middle of the hall */
function twNew(n, o) {
  const F = TWF[n], Z = TWR.base - n * TWR.gap, { X, W, H } = o, q = zone({ i: 30 + n, key: F[0], n: TWR.names[n] + ' floor', c: F[3], s: F[1], x0: -X, x1: X, z: Z, W, roof: H, light: o.light }), b = new Builder(), g = new THREE.Group(), r = rnd(4100 + n * 71);
  q.tw = { tick: [], bounce: [], low: [], gl: [] }; TWR.q.push(q);
  const T = { n, F, Z, X, W, H, q, b, g, r, p: [], tick: q.tw.tick };
  T.sol = (x0, z0, x1, z1) => q.box.push([Math.min(x0, x1), Z + Math.min(z0, z1), Math.max(x0, x1), Z + Math.max(z0, z1)]);
  T.box = (m, c, w, h, d, x, y, z, s, f) => { b.box(m, c, w, h, d, x, y, Z + z, f || { c: Math.min(.02, w / 2.1, h / 2.1, d / 2.1) }); if (s) T.sol(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
  T.ball = (m, c, rr, x, y, z, sy = 1, sz = 1, s) => { b.ball(m, c, rr, x, y, Z + z, sy, sz); if (s) T.sol(x - rr, z - rr * sz, x + rr, z + rr * sz); };
  T.ico = (c, rr, x, y, z, sy = 1, m = 'satin') => b.geo(m, c, tw_.ico, twMat(x, y, Z + z, rr, rr * sy, rr, r() * 6));
  T.cone = (m, c, rr, h, x, y, z, nn = 10, s) => { b.geo(m, c, twCone(nn), twMat(x, y + h / 2, Z + z, rr, h, rr)); if (s) T.sol(x - rr, z - rr, x + rr, z + rr); };
  T.cyl = (m, c, rr, h, x, y, z, nn = 14, s) => { b.geo(m, c, twCyl(nn), twMat(x, y + h / 2, Z + z, rr, h, rr)); if (s) T.sol(x - rr, z - rr, x + rr, z + rr); };
  T.ring = (m, c, rr, t, x, y, z, rx = Math.PI / 2, ry = 0) => b.geo(m, c, twTor(t), twMat(x, y, Z + z, rr, rr, rr, ry, rx));
  T.beam = (m, c, a, e, w, h) => { const A = new THREE.Vector3(a[0], a[1], Z + a[2]), E = new THREE.Vector3(e[0], e[1], Z + e[2]), d = E.clone().sub(A), l = d.length(); b.geo(m, c, tw_.box, new THREE.Matrix4().compose(A.clone().add(E).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()), new THREE.Vector3(l, h, w))); };
  T.stick = (m, c, a, e, rr, nn = 8) => b.stick(m, c, [a[0], a[1], Z + a[2]], [e[0], e[1], Z + e[2]], rr, nn);
  T.pool = (x, y, z, w, h, col, k, ry) => T.p.push(pool(b, x, y, Z + z, w, h, col, k, ry));
  T.sign = (lines, pw, ph, x, y, z, ry, w, h, col = '#fff') => g.add(quad(null, w, h, x, y, Z + z, ry, sign(lines, pw, ph, col, 'center')));
  T.flat = (lines, pw, ph, x, y, z, w, h, col = '#fff', ry = 0) => g.add(quad(null, w, h, x, y, Z + z, ry, sign(lines, pw, ph, col, 'center'), { flat: 1 }));
  T.spot = (name, label, sub, act, x, z) => (q.spots = q.spots || []).push({ isGame: 1, isLift: 1, name, label, sub, act, x, z: Z + z, h: { c: F[3] } });
  /* a part that moves: build(b2) draws it around its own origin, fn(group, t, dt) is called every frame while the floor is on */
  T.part = (build, x, y, z, fn) => { const pg = part(g, build, x, y, Z + z); if (fn) q.tw.tick.push((dt, t) => fn(pg, t, dt)); return pg; };
  T.band = (y0, y1, col) => { for (const e of [-1, 1]) { b.box('sky', col, 2 * X, y1 - y0, .02, 0, y0, Z + e * (W / 2 - .03)); b.box('sky', col, .02, y1 - y0, W, e * (X - .03), y0, Z); } };
  T.shell = s => {
    flAt(b, s.fl, s.fc, 2 * X, W, 0, Z); for (const e of [-1, 1]) { b.box(s.wm, s.wc, 2 * X + .8, H, .4, 0, 0, Z + e * (W / 2 + .2), { c: .01 }); b.box(s.wm, s.wc, .4, H, W + .4, e * (X + .2), 0, Z, { c: .01 }); q.box.push([-X - 1, e < 0 ? Z - W / 2 - 1 : Z + W / 2, X + 1, e < 0 ? Z - W / 2 : Z + W / 2 + 1], [e < 0 ? -X - 1 : X, Z - W / 2 - 1, e < 0 ? -X : X + 1, Z + W / 2 + 1]); }
    b.box(s.cm || 'wall', s.cc, 2 * X + .8, .4, W + .8, 0, H, Z, { c: .02 });
  };
  /* two lifts (one each end), a stair door, and the sign over the lifts */
  T.doors = skin => { const p = T.p, k = F[0]; liftDoors(b, q.x0, Z, Math.PI / 2, g, q.box, p, { stop: k, top: 3.4, skin }); liftDoors(b, q.x1, Z, -Math.PI / 2, g, q.box, p, { stop: k, top: 3.4, skin }); stairDoor(b, q.x0, Z - 8, Math.PI / 2, g, q.box, p, k); for (const e of [-1, 1]) T.sign([[F[1], 512, 150, 110, 900], [TWR.names[n] + ' floor', 512, 230, 58, 700]], 1024, 270, e * (X - .35), 5.8, 0, -e * Math.PI / 2, 12, 3.2, '#fff'); };
  T.done = () => { zoneDone(b, g, q, p_(T), null); for (const m of g.children) if (m.material === mats.clear) m.castShadow = false; };
  return T;
}
const p_ = T => T.p;
const twScatter = (T, n, x0, x1, z0, z1, f, ok) => { for (let i = 0, k = 0; i < n && k < n * 6; k++) { const x = x0 + T.r() * (x1 - x0), z = z0 + T.r() * (z1 - z0); if (ok && !ok(x, z)) continue; f(x, z, i++); } };
const twPalm = (T, x, z, h = 6 + T.r() * 2) => { const l = T.r() * 6; T.stick('wood', '#8a6a44', [x, 0, z], [x + Math.cos(l) * .6, h, z + Math.sin(l) * .6], .17, 7); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + l; T.b.box('matte', '#2f9a4a', 2.6, .05, .5, x + Math.cos(l) * .6 + Math.cos(a) * 1.2, h - .1 + Math.sin(k) * .1, T.Z + z + Math.sin(l) * .6 + Math.sin(a) * 1.2, { ry: -a, rz: -.45, c: .02 }); } T.ico('#7a5a2a', .22, x + Math.cos(l) * .6 + .2, h - .3, z + Math.sin(l) * .6, 1, 'matte'); };
const twTree = (T, x, z, s = 1, col = '#2f8a3a') => { T.stick('wood', '#6a4a2a', [x, 0, z], [x, 3 * s, z], .22 * s, 7); for (let k = 0; k < 3; k++) T.cone('matte', col, (2.1 - k * .55) * s, 2.5 * s, x, (2 + k * 1.5) * s, z, 9); };
const twLabel = (T, txt, x, y, z, ry, w = 6, c = '#fff') => T.sign([[txt, 256, 70, 54, 900]], 512, 100, x, y, z, ry, w, w * 100 / 512, c);

/* ---------- 16: Bounce Park ---------- */
function twBounce() {
  const T = twNew(0, { X: 80, W: 120, H: 16, light: ['#fff4e6', 1.55, '#fff0d8', 1.1, 1.05] }), { r } = T, C = TWC;
  T.shell({ fl: 'confetti', fc: '#ffffff', wm: 'wp_memphis', wc: '#ffe9f4', cc: '#262c4a' });
  for (let i = 0; i < 6; i++) for (const [j, zz] of [[0, -44], [1, -30], [2, 30], [3, 44]]) { const x = -50 + i * 20, c = C[(i + j) % 6]; T.box('satin', '#23283a', 9.8, .05, 9.8, x, 0, zz); T.box('satin', c, 8.6, .08, 8.6, x, 0, zz); for (const s of [-1, 1]) { T.box('metal', '#c8ccd2', .12, .12, 9.8, x + s * 4.9, 0, zz); T.box('metal', '#c8ccd2', 9.8, .12, .12, x, 0, zz + s * 4.9); } T.q.tw.bounce.push([x - 4.3, zz - 4.3, x + 4.3, zz + 4.3, 9.2]); }
  T.box('satin', '#1a1f3a', 30, .05, 20, 0, 0, 0); T.box('satin', '#ff3a3a', 28, .09, 18, 0, 0, 0); T.q.tw.bounce.push([-14, -9, 14, 9, 13.5]); T.flat([['MEGA BOUNCE', 512, 170, 150, 900]], 1024, 256, 0, .11, 0, 24, 6);
  // foam pit and ball pit
  for (const [cx, kind] of [[66, 0], [-66, 1]]) { for (const [w, d, x, z] of [[20.6, .6, 0, -7.3], [20.6, .6, 0, 7.3], [.6, 14, -10.3, 0], [.6, 14, 10.3, 0]]) T.box('satin', '#2a6af0', w, 1.2, d, cx + x, 0, -46 + z, 1);
    if (!kind) for (let i = 0; i < 560; i++) T.b.box('matte', C[i % 7], .55, .55, .55, cx + (r() - .5) * 19.4, r() * .5, T.Z - 46 + (r() - .5) * 13.4, { ry: r() * 3, c: .06 }); else for (let i = 0; i < 700; i++) T.ico(C[i % 7], .14, cx + (r() - .5) * 19.4, .14 + r() * .6, -46 + (r() - .5) * 13.4); T.spot(kind ? 'The ball pit' : 'The foam pit', 'Dive in', kind ? 'Seven hundred balls' : 'Five hundred soft blocks', () => { S.jv = 7; S.jy = .02; S.glide = null; tone(300, 0, .3, 'sine', .05, 600); toast(kind ? 'Splash. You are covered in balls' : 'Foam everywhere. Worth it'); }, cx, -38); }
  // climbing wall
  T.box('matte', '#5a3ab0', 150, 15, .3, 0, 0, 59.7); T.box('satin', '#2a6af0', 150, .4, 4, 0, 0, 57.5); for (let i = 0; i < 420; i++) T.box('satin', C[i % 7], .3 + r() * .3, .22, .3, -72 + r() * 144, 1 + r() * 13.5, 59.4, 0, { c: .06 });
  T.sign([['The Big Wall', 512, 150, 120, 900]], 1024, 220, 0, 14.4, 59.4, Math.PI, 20, 4.3, '#ffd24a');
  // hoops
  for (const [x, z, f] of [[-34, -14, 1], [34, -14, 1], [-34, 14, -1], [34, 14, -1]]) { T.stick('metal', '#8a9098', [x, 0, z], [x, 3.4, z], .08, 8); T.box('satin', '#f6f6f2', 1.8, 1.1, .08, x, 2.7, z + f * .5); T.ring('metal', '#ff6a2a', .23, .02, x, 3.05, z + f * .85); T.sol(x - .2, z - .2, x + .2, z + .2); }
  // cannons
  for (const s of [-1, 1]) { const x = s * 56; T.stick('metal', '#3a4252', [x, .6, 12], [x + s * -1.4, 2.4, 12], .6, 12); T.cyl('metal', '#2a303c', .9, .5, x, 0, 12, 14, 1); T.ball('metal', '#5a6270', .8, x + s * 1.1, .8, 12); T.sol(x - 1.6, 10.4, x + 1.6, 13.6);
    T.spot('Cannon', 'Fire', 'You go a very long way up', () => { S.jv = 16.5; S.jy = .05; S.glide = null; S.vx = S.vz = 0; tone(90, 0, .4, 'sawtooth', .12, 40); tone(500, .1, .5, 'sine', .05, 1400); toast('FIRE. Mind the ceiling'); }, x - s * 3, 12); }
  // castle and slide
  { const x = 66, z = 42; T.box('satin', '#ff9ac8', 14, 6, 14, x, 0, z, 1); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { T.cyl('satin', '#ffd24a', 2, 10, x + a * 7, 0, z + c * 7, 14, 1); T.cone('satin', '#ff3a4a', 2.4, 3.4, x + a * 7, 10, z + c * 7, 14); T.stick('metal', '#c8ccd2', [x + a * 7, 13.4, z + c * 7], [x + a * 7, 15, z + c * 7], .04, 6); T.box('glow', '#ffffff', .9, .5, .02, x + a * 7 + .45, 14.4, z + c * 7); } T.box('satin', '#2a1a3a', 3.2, 3.6, .3, x, 0, z - 7.1); for (let k = 0; k < 6; k++) T.box('satin', k % 2 ? '#ffd24a' : '#ff6ab8', 2, 1.6, 14.4, x - 5 + k * 2, 6, z, 0, { c: .05 }); }
  { const x = -66, z = 42; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.stick('metal', '#c8ccd2', [x + a * 2.6, 0, z + c * 2.6], [x + a * 2.6, 5, z + c * 2.6], .12, 8); T.box('satin', '#ff5a3c', 6, .3, 6, x, 5, z); T.sol(x - 3, z - 3, x + 3, z + 3); T.beam('gloss', '#2ab0f0', [x + 3, 4.9, z], [x + 13, .3, z], 3, .15); for (const s of [-1, 1]) T.beam('gloss', '#ffffff', [x + 3, 5.4, z + s * 1.5], [x + 13, .75, z + s * 1.5], .12, .8); for (let k = 0; k < 9; k++) T.box('metal', '#c8ccd2', 1.4, .1, .3, x - 3.6, k * .55, z - 1.8, 0, { c: .02 });
    T.spot('The big slide', 'Slide down', 'Climb the tower, whoosh down', () => { S.glide = { x: x + 11.5, z: T.Z + z + 4, yaw: -Math.PI / 2, pitch: 0, k: 0, f: { x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch } }; tone(700, 0, .8, 'sine', .05, 200); toast('Wheeee'); }, x - 4.5, z - 1.8); }
  for (let x = -70; x <= 70; x += 14) for (let z = -50; z <= 50; z += 20) T.box('glow', C[Math.abs(x / 14 + z / 20) % 7 | 0], 1.8, .1, 1.8, x, twH(T) - .2, z);
  T.sign([['BOUNCE PARK', 512, 170, 160, 900], ['Please bounce responsibly', 512, 240, 50, 600]], 1024, 280, 0, 11, -59.4, 0, 30, 8.2, '#ffd24a');
  T.doors('#7a2a14'); T.done();
}
const twH = T => T.H;

/* ---------- 17: The Indoor Beach ---------- */
function twBeach() {
  const T = twNew(1, { X: 90, W: 130, H: 22, light: ['#e8f4ff', 1.7, '#fff0cc', 1.5, 1.08] }), { r } = T, G = (x, z) => x > -56 && x < 56 && z > -6 && z < 51;
  T.shell({ fl: 'concrete', fc: '#ecdcaa', wm: 'wall', wc: '#8fd0ff', cc: '#a8dcfa', cm: 'sky' });
  T.band(10, 22, '#8fd0ff'); T.band(5, 10, '#bfe6ff'); T.band(3.2, 5, '#2a90d0'); T.band(0, 3.2, '#e9d8a8');
  T.box('glow', '#fff3b0', 20, .1, 20, 30, 21.4, -20);
  T.box('gloss', '#2a9ad8', 112, .1, 57, 0, 0, 22.5); T.box('gloss', '#7ad0f0', 100, .11, 45, 0, 0, 22.5); T.box('satin', '#f6f6f2', 114, .08, .6, 0, 0, -6.3);
  for (let k = 0; k < 5; k++) T.part(b => { b.box('glow', '#ffffff', 100, .04, .5, 0, .12, 0, { c: .01 }); }, 0, 0, 2 + k * 9, (g, t) => { g.position.z = T.Z + 2 + k * 9 + Math.sin(t * .8 + k * 1.3) * 1.4; });
  twScatter(T, 56, -86, 86, -62, 62, (x, z) => twPalm(T, x, z), (x, z) => !G(x, z) && !(Math.abs(x) > 74 && Math.abs(z) < 8) && !(x > -64 && x < -46 && z > -36 && z < -22));
  twScatter(T, 34, -80, 80, -58, -10, (x, z, i) => { const c = TWC[i % 7]; T.stick('wood', '#8a6a44', [x, 0, z], [x, 2.6, z], .04, 6); T.cone('satin', c, 1.7, .8, x, 2.3, z, 12); T.box('satin', TWC[(i + 3) % 7], 1.1, .03, 2, x + 1.5, 0, z + .6, 0, { c: .01 }); }, (x, z) => !(x > -64 && x < -46 && z > -36 && z < -22));
  { const x = -55, z = -30; T.box('wood', '#8a5a34', 14, 1.1, 5, x, 0, z, 1); T.box('wood', '#6a4226', 14.4, .12, 5.4, x, 3.1, z); T.cone('matte', '#a8842f', 8.6, 3, x, 3.1, z, 8); for (let k = 0; k < 6; k++) T.cyl('wood', '#4a3018', .2, 1.8, x - 5.5 + k * 2.2, 1.1, z + 3.3, 8, 0); T.sign([['TIKI BAR', 256, 80, 70, 900]], 512, 110, x, 1.9, z + 2.55, 0, 6, 1.3, '#ffd24a'); T.spot('The tiki bar', 'Order a smoothie', 'Mango, with a tiny umbrella', () => { tone(660, 0, .1, 'sine', .06); tone(990, .1, .2, 'sine', .06); toast('One mango smoothie, with the tiny umbrella'); }, x, z + 5); }
  for (const [x, z, f] of [[-64, 20, 1], [64, 8, 1], [0, 56, -1]]) { T.stick('wood', '#e8e4dc', [x - 1, 0, z - 1], [x - 1, 3, z - 1], .1, 6); T.stick('wood', '#e8e4dc', [x + 1, 0, z - 1], [x + 1, 3, z - 1], .1, 6); T.stick('wood', '#e8e4dc', [x - 1, 0, z + 1], [x - 1, 3, z + 1], .1, 6); T.stick('wood', '#e8e4dc', [x + 1, 0, z + 1], [x + 1, 3, z + 1], .1, 6); T.box('satin', '#e03a3a', 3, .2, 3, x, 3, z, 0); T.cone('satin', '#ffffff', 2.4, 1.4, x, 3.2, z, 4); T.sol(x - 1.6, z - 1.6, x + 1.6, z + 1.6); }
  for (const x of [58, -28]) { for (const [dx, dz, w, d] of [[0, -6, 16, .1], [0, 6, 16, .1], [-8, 0, .1, 12], [8, 0, .1, 12]]) T.box('matte', '#ffffff', w, .02, d, x + dx, .01, -38 + dz, 0, { c: .004 }); T.stick('metal', '#c8ccd2', [x - 8, 0, -38], [x - 8, 2.4, -38], .06); T.stick('metal', '#c8ccd2', [x + 8, 0, -38], [x + 8, 2.4, -38], .06); T.box('matte', '#f6f6f2', 16, .9, .03, x, 1.5, -38, 0, { c: .004 }); }
  // sandcastle
  { const x = -28, z = -45; T.box('matte', '#d8c07a', 12, 3, 12, x, 0, z, 1); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { T.cyl('matte', '#d8c07a', 2, 6, x + a * 6, 0, z + c * 6, 10, 1); T.cone('matte', '#c8aa60', 2.3, 2.5, x + a * 6, 6, z + c * 6, 10); } T.cyl('matte', '#d8c07a', 3, 8, x, 3, z, 12); T.cone('matte', '#c8aa60', 3.4, 3, x, 11, z, 12); }
  // slide tower and the lagoon
  { const x = 62, z = 20; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.stick('metal', '#c8ccd2', [x + a * 2, 0, z + c * 2], [x + a * 2, 10, z + c * 2], .14, 8); T.box('satin', '#ff5a3c', 5, .3, 5, x, 10, z); T.sol(x - 2.6, z - 2.6, x + 2.6, z + 2.6); for (const [s, c] of [[-1, '#ffb12a'], [1, '#2ab0f0']]) { T.beam('gloss', c, [x - 2, 10, z + s * 1.2], [x - 10, 5.6, z + s * 3.4], 1.6, .12); T.beam('gloss', c, [x - 10, 5.6, z + s * 3.4], [x - 17, .5, z + s * 7], 1.6, .12); }
    for (let k = 0; k < 14; k++) T.box('metal', '#c8ccd2', 1.3, .1, .3, x + 2.9, k * .72, z - 1, 0, { c: .02 });
    T.spot('The water slides', 'Ride the slide', 'Straight into the lagoon', () => { S.glide = { x: x - 18, z: T.Z + z + 7, yaw: Math.PI / 2, pitch: -.1, k: 0, f: { x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch } }; tone(800, 0, .9, 'sine', .05, 160); toast('Splash'); }, x + 3.5, z - 3); }
  // lighthouse
  for (let k = 0; k < 6; k++) T.cyl('satin', k % 2 ? '#f6f6f2' : '#d8202a', 3.4 - k * .22, 3, 0, k * 3, -55, 16, k < 1); T.cyl('clear', '#ffe9a0', 1.6, 2, 0, 18, -55, 12); T.cone('satin', '#d8202a', 2.2, 2, 0, 20, -55, 14);
  T.part(b => { for (const s of [-1, 1]) b.box('glow', '#fff3b0', 14, .5, .5, s * 7.5, 0, 0, { c: .1 }); b.box('glow', '#ffd870', 1.6, 1.6, 1.6, 0, -.5, 0); }, 0, 19, -55, (g, t) => { g.rotation.y = t * 1.1; });
  // boats
  for (let k = 0; k < 3; k++) T.part(b => { b.box('wood', '#8a5a34', 4.6, .6, 1.5, 0, 0, 0, { c: .2 }); b.stick('wood', '#6a4a2a', [0, .6, 0], [0, 5, 0], .07, 6); b.box('satin', ['#f6f6f2', '#ffb12a', '#ff5a8a'][k], .08, 3.4, 2.4, .1, 1.5, 0, { c: .01 }); }, 0, .15, 0, (g, t) => { const a = t * .07 + k * 2.1; g.position.set(Math.cos(a) * (28 - k * 6), .12 + Math.sin(t * 1.3 + k) * .12, T.Z + 22 + Math.sin(a) * (14 - k * 2)); g.rotation.y = -a; g.rotation.z = Math.sin(t * 1.1 + k) * .05; });
  // deck chairs and beach balls
  twScatter(T, 26, -50, 50, -56, -10, (x, z, i) => { T.box('satin', TWC[i % 7], .8, .06, 1.9, x, .3, z, 0, { c: .02, rx: -.4 }); T.beam('satin', TWC[(i + 2) % 7], [x, .3, z + .8], [x, .9, z + 1.2], .8, .05); }, (x, z) => !(x > -64 && x < -46 && z > -36 && z < -22) && !(x > -36 && x < -20 && z > -52 && z < -38));
  for (let i = 0; i < 5; i++) T.part(b => { for (let k = 0; k < 6; k++) b.ball('satin', ['#ff4a5a', '#ffffff', '#2ab0f0'][k % 3], .55 + .001 * k, 0, 0, 0, 1, 1); b.ball('satin', ['#ff4a5a', '#f6e23a', '#3ad07a', '#2ab0f0'][i % 4], .55, 0, 0, 0); }, -40 + i * 20, .5, 30, (g, t) => { g.position.y = .55 + Math.abs(Math.sin(t * 2 + i * 1.7)) * 2.2; g.rotation.x = t; });
  T.doors('#12506a'); T.done();
}

/* ---------- 18: Mini-Golf Kingdom ---------- */
function twGolf() {
  const T = twNew(2, { X: 90, W: 130, H: 24, light: ['#f6ffe8', 1.6, '#fff6d8', 1.25, 1.05] }), { r } = T;
  T.shell({ fl: 'shag', fc: '#4aa858', wm: 'wp_palms', wc: '#d8f0ff', cc: '#8fd0ff', cm: 'sky' }); T.band(8, 24, '#8fd0ff'); T.band(4, 8, '#b8e4ff');
  for (let i = 0; i < 22; i++) T.part(b => { for (let k = 0; k < 5; k++) b.ball('matte', '#ffffff', 3 + r() * 1.5, k * 3.2 - 6, r(), r() * 2, .5, .8); }, -86 + r() * 172, 21.4, -60 + r() * 120);
  const wind = [], drawHole = (n, x, z) => {
    T.box('satin', '#2a7a38', 24, .1, 8, x, 0, z); T.box('satin', '#3aa04a', 23, .12, 7, x, 0, z); for (const s of [-1, 1]) { T.box('wood', '#6a4226', 24.4, .45, .4, x, 0, z + s * 4.1); } for (const s of [-1, 1]) T.box('wood', '#6a4226', .4, .45, 8.6, x + s * 12.1, 0, z); T.box('satin', '#2a2f3a', 2, .14, 2, x - 9.5, 0, z);
    T.cyl('matte', '#0c0c10', .2, .14, x + 9, 0, z + (n % 3 - 1) * 1.2, 12); T.stick('metal', '#c8ccd2', [x + 9, 0, z + (n % 3 - 1) * 1.2], [x + 9, 2.6, z + (n % 3 - 1) * 1.2], .03, 6); T.box('satin', TWC[n % 7], .9, .5, .02, x + 9.45, 2.3, z + (n % 3 - 1) * 1.2); T.sign([[String(n + 1), 128, 100, 100, 900]], 256, 128, x - 9.5, 1.2, z - 1.1, 0, 1.4, .7, '#ffd24a');
    const k = n % 9;
    if (k === 0) { T.box('wood', '#e8e0d0', 2.4, 3.6, 2.4, x, 0, z - 1.5, 1); T.cone('matte', '#a8302a', 2.2, 1.4, x, 3.6, z - 1.5, 4); T.part(b => { for (let a = 0; a < 4; a++) b.box('satin', '#f6f6f2', 3.2, .5, .05, 0, 0, 0, { rz: a * Math.PI / 2, c: .01, ry: 0 }); b.box('metal', '#3a3e44', .3, .3, .3, 0, -.15, 0); }, x, 3, z - .2, (g, t) => { g.rotation.z = t * (n % 2 ? 1.4 : -1.4); }); }
    else if (k === 1) { for (const s of [-1, 1]) { T.cyl('matte', '#b8b4a8', 1.1, 3.4, x + 2, 0, z + s * 2.5, 10, 1); T.cone('matte', '#a8302a', 1.4, 1.6, x + 2, 3.4, z + s * 2.5, 10); } T.box('matte', '#b8b4a8', 2, 1, 4, x + 2, 2.4, z, 0); }
    else if (k === 2) { T.beam('satin', '#8a6a44', [x - 3, 0, z], [x - 1, 1.5, z], 5, .3); T.beam('satin', '#8a6a44', [x - 1, 1.5, z], [x + 3, 1.5, z], 5, .3); T.beam('satin', '#8a6a44', [x + 3, 1.5, z], [x + 5, 0, z], 5, .3); }
    else if (k === 3) { T.ring('metal', '#ff3a3a', 2.6, .3, x, 2.7, z, 0, Math.PI / 2); T.ring('metal', '#f6e23a', 2.6, .3, x, 2.7, z, 0, Math.PI / 2 + .02); }
    else if (k === 4) { T.b.geo('metal', '#3a7ac8', twCyl(16), twMat(x + 2, 1.1, T.Z + z, 1.1, 5, 1.1, 0, 0, Math.PI / 2)); }
    else if (k === 5) { T.box('gloss', '#2a9ad8', 8, .16, 6.4, x + 1, 0, z, 0, { c: .02 }); for (let i = 0; i < 6; i++) T.box('wood', '#8a6a44', .8, .22, 6, x - 2.5 + i * 1.4, .0, z, 0, { c: .02 }); T.box('wood', '#8a6a44', 1, .2, 6.4, x - 4.2, 0, z); }
    else if (k === 6) { T.cone('matte', '#6a4a3a', 2.8, 4.2, x + 1, 0, z, 12, 1); T.cone('glow', '#ff6a1a', .9, .9, x + 1, 4.1, z, 10); }
    else if (k === 7) { T.cyl('satin', '#f2c030', 2.6, .5, x + 1, 0, z, 18, 1); T.ico('#222', .35, x + .2, .9, z - .8); T.ico('#222', .35, x + 1.8, .9, z - .8); T.box('satin', '#d8202a', 1.6, .3, .2, x + 1, .3, z + .9); }
    else { for (let i = 0; i < 5; i++) T.part(b => { b.box('satin', TWC[i % 7], 1.1, 1.8, 1.1, 0, 0, 0, { c: .1 }); }, x - 1 + i * 1.1, 0, z, (g, t) => { g.position.z = T.Z + z + Math.sin(t * 1.3 + i * 1.2) * 2.6; }); }
  };
  for (let i = 0; i < 18; i++) { const row = Math.floor(i / 6), col = i % 6; drawHole(i, -70 + col * 28, [-42, 0, 42][row] + (col % 2 ? 6 : -6) * (row === 1 ? 0 : 1)); }
  // the kingdom
  { const x = 0, z = -60; T.box('matte', '#b8b4a8', 46, 11, 6, x, 0, z, 1); for (const a of [-1, 1]) { T.cyl('matte', '#c8c4b8', 4.2, 20, x + a * 25, 0, z, 14, 1); T.cone('satin', '#2f6ab8', 5.2, 6, x + a * 25, 20, z, 14); T.cyl('matte', '#c8c4b8', 3.2, 15, x + a * 12, 0, z, 12, 1); T.cone('satin', '#d8202a', 4, 4.5, x + a * 12, 15, z, 12); } T.box('matte', '#2a1a10', 6, 7, .4, x, 0, z + 3.2); for (let k = 0; k < 9; k++) T.box('matte', '#b8b4a8', 2.6, 2, 6.2, x - 20 + k * 5, 11, z); T.sign([['MINI-GOLF KINGDOM', 512, 120, 80, 900]], 1024, 170, x, 13, z + 3.2, 0, 24, 4, '#ffd24a'); }
  for (const [x, z] of [[-78, 56], [78, 56]]) { T.cyl('matte', '#e8e0d0', 3.4, 14, x, 0, z, 12, 1); T.cone('matte', '#a8302a', 4, 4, x, 14, z, 12); T.part(b => { for (let a = 0; a < 4; a++) b.box('satin', '#f6f6f2', 18, 1.6, .2, 0, 0, 0, { rz: a * Math.PI / 2, c: .02 }); }, x, 12, z + 3.6, (g, t) => { g.rotation.z = t * .5; }); }
  twScatter(T, 40, -86, 86, -62, 62, (x, z) => twTree(T, x, z, .9 + r() * .5), (x, z) => (Math.abs(z) > 54 || Math.abs(x) > 84) && Math.abs(z) > 10 && !(z < -52 && Math.abs(x) < 30));
  T.spot('The scorecard', 'Check the scorecard', 'Eighteen holes', () => toast('Par is 54. The best score here is 18, which is eighteen holes in one'), -80, 8);
  T.spot('The windmill', 'Putt', 'Time it between the blades', () => { tone(220, 0, .12, 'triangle', .06); tone(440, .15, .3, 'sine', .06); toast(['Hole in one', 'Just past the cup', 'The windmill won', 'Nice shot'][Math.floor(Math.random() * 4)]); }, -61, 6);
  T.doors('#1f6a2a'); T.done();
}

/* ---------- 19: Roller Rink and Bowling ---------- */
function twRink() {
  const T = twNew(3, { X: 80, W: 120, H: 16, light: ['#d8c8ff', 1.1, '#ffd0f0', .9, 1.1] }), { r } = T;
  T.shell({ fl: 'neonF', fc: '#3a3a5a', wm: 'wp_neonlines', wc: '#9a8ad8', cc: '#14102a' });
  T.box('gloss', '#2a2f6a', 70, .06, 44, 0, 0, -16); T.box('glow', '#ff4ad8', 71, .08, .4, 0, 0, -38.2); T.box('glow', '#4ad8ff', 71, .08, .4, 0, 0, 6.2); T.box('glow', '#f6e23a', .4, .08, 44.8, -35.2, 0, -16); T.box('glow', '#3aff8a', .4, .08, 44.8, 35.2, 0, -16);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, x = Math.cos(a) * 24, z = -16 + Math.sin(a) * 15; T.box('glow', TWC[i % 7], 3, .02, 3, x, .07, z, 0, { c: .004 }); }
  T.flat([['ROLL', 512, 190, 200, 900]], 1024, 256, 0, .1, -16, 26, 6.5, '#ffd24a');
  T.part(b => { b.geo('metal', '#d8e0f0', tw_.ico2, twMat(0, 0, 0, 1.9)); for (let i = 0; i < 70; i++) { const a = r() * TAU, e = (r() - .5) * 2.6; b.box('glow', TWC[i % 7], .28, .28, .06, Math.cos(a) * Math.cos(e) * 1.95, Math.sin(e) * 1.95, Math.sin(a) * Math.cos(e) * 1.95, { c: .01, ry: -a }); } }, 0, 12, -16, (g, t) => { g.rotation.y = t * .6; });
  T.stick('metal', '#8a9098', [0, 13.8, -16], [0, 16, -16], .06, 6);
  T.part(b => { for (let i = 0; i < 9; i++) b.box('glow', TWC[i % 7], 40, .12, .12, 20, 0, 0, { ry: (i - 4) * .22, c: .02 }); }, 0, 10, -44, (g, t) => { g.rotation.y = Math.sin(t * .7) * .5; g.rotation.z = Math.sin(t * .4) * .1; });
  T.box('satin', '#1a1a2a', 16, 1.4, 6, 0, 0, -50, 1); for (const s of [-1, 1]) { T.box('satin', '#2a2a3a', 3, 5, 2.4, s * 11, 0, -50, 1); T.cyl('metal', '#c8ccd2', 1, .1, s * 11, 1.8, -48.7, 16); T.cyl('metal', '#c8ccd2', .5, .1, s * 11, 3.8, -48.7, 16); } T.box('glow', '#ff4ad8', 5, 1, .1, 0, 2.2, -47.1); T.sign([['DJ ROSE', 256, 80, 70, 900]], 512, 110, 0, 4.6, -52.8, 0, 8, 1.7, '#4ad8ff');
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) T.box('satin', '#4a2a6a', 6, .5, 1, s * (45 + i * 7.4) - (s > 0 ? 0 : 0), 0, -16 + (i - 1.5) * 9, 1);
  // bowling alley
  for (let i = 0; i < 24; i++) { const z = 22 + i * 1.6; T.box('wood', '#d8a860', 62, .06, 1.1, 0, 0, z, 0, { c: .004 }); T.box('matte', '#2a2a30', 62, .04, .3, 0, 0, z + .7, 0, { c: .004 }); T.box('glow', ['#ff4a5a', '#4ad8ff'][i % 2], .1, .02, 1, -26, .06, z, 0, { c: .003 });
    for (let k = 0; k < 10; k++) { const row = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3][k], col = [0, -.5, .5, -1, 0, 1, -1.5, -.5, .5, 1.5][k]; T.b.geo('satin', '#fafafa', twCyl(7), twMat(29 + row * .55, .17, T.Z + z + col * .2, .06, .34, .06)); }
    T.box('metal', '#8a9098', 2.2, .6, .9, -31, 0, z, 0, { c: .04 }); if (i % 2 === 0) T.box('glow', ['#3aff8a', '#4ad8ff', '#ff4ad8'][i / 2 % 3], 1.8, .9, .05, 33, 3.2, z + .8, 0, { c: .01 }); }
  T.sign([['STRIKE ZONE', 512, 120, 100, 900]], 1024, 170, 0, 6.4, 59.6, Math.PI, 20, 3.3, '#ff4ad8');
  for (let i = 0; i < 6; i++) { const x = -66 + i * 13; T.box('satin', '#4a2a6a', 8, .5, 1, x, 0, 15, 1); T.box('satin', '#2a1a4a', 8, 1.2, .2, x, .5, 15.5); }
  T.spot('Lane one', 'Bowl', 'Take your shot', () => { const s = [10, 9, 8, 7, 3][Math.floor(Math.random() * 5)] ; tone(120, 0, .6, 'triangle', .08, 60); tone(900 + s * 50, .6, .2, 'square', .04); toast(s === 10 ? 'STRIKE' : s + ' pins down'); }, -27, 22.8);
  T.spot('The DJ booth', 'Next song', 'Take requests', () => { [0, 3, 7, 12].forEach((n, i) => tone(330 * 2 ** (n / 12), i * .12, .2, 'square', .04)); toast('Playing: Disco Elevator'); }, 0, -46);
  T.spot('Skate counter', 'Rent skates', 'Every size, all rolling', () => toast('Skates on. Please skate counter-clockwise'), -60, -16);
  T.doors('#3a1a5a'); T.done();
}

/* ---------- 20: The Aquarium ---------- */
function twAqua() {
  const T = twNew(4, { X: 85, W: 130, H: 18, light: ['#9fd0ff', 1.15, '#8fc8ff', .85, 1.05] }), { r } = T, fish = (b, c, s) => { b.ball('satin', c, .5 * s, 0, 0, 0, .55, .42); b.box('satin', c, .05, .7 * s, .06, -.5 * s, -.34 * s, 0, { c: .01 }); b.box('glow', '#fff', .08 * s, .08 * s, .08 * s, .3 * s, .1 * s, .17 * s); };
  T.shell({ fl: 'marbleF', fc: '#3a5a7a', wm: 'wall', wc: '#0e2a4a', cc: '#06121e' });
  const tank = (x0, z0, x1, z1, y1, col) => { T.box('clear', col, x1 - x0, y1, z1 - z0, (x0 + x1) / 2, .3, (z0 + z1) / 2, 0, { c: .02 }); };
  // the great tank, with a tunnel through the middle
  for (const s of [-1, 1]) { T.box('satin', '#d8c8a0', 15, .6, 28, s * 12, 0, 0, 1); T.box('satin', '#1a2a3a', 16, 1, 29, s * 12, 0, 0); T.box('clear', '#2a8ad8', 16, 12, 28, s * 12, 1, 0, 0, { c: .02 }); for (let i = 0; i < 9; i++) { const x = s * (6 + r() * 12), z = (r() - .5) * 24; T.cone('matte', ['#ff6a5a', '#f2a040', '#e060a0'][i % 3], .6 + r() * .8, 1.2 + r() * 2.4, x, .6, z, 7); } }
  T.box('clear', '#2a8ad8', 40, 9, 28, 0, 4, 0, 0, { c: .02 }); T.box('satin', '#1a2a3a', 40.6, .5, 28.6, 0, 13.2, 0); T.box('satin', '#1a2a3a', 8.8, .5, 28.6, 0, 3.4, 0);
  for (let s = 0; s < 6; s++) T.part(b => { for (let k = 0; k < 14; k++) { b.push((r() - .5) * 5, (r() - .5) * 2.5, (r() - .5) * 5, 0); fish(b, ['#ffb12a', '#2ab0f0', '#ff6ab8', '#f6e23a', '#3ad07a', '#ff5a3c'][s], .8 + r() * .5); b.pop(); } }, 0, 7 + s * .7, 0, (g, t) => { const a = t * (.25 + s * .03) * (s % 2 ? -1 : 1) + s; g.position.set(Math.cos(a) * (9 + s * 1.5), 6.5 + Math.sin(t * .5 + s) * 1.4, T.Z + Math.sin(a) * (7 + s)); g.rotation.y = -a + (s % 2 ? Math.PI : 0); });
  T.part(b => { b.ball('satin', '#8a96a6', 2.4, 0, 0, 0, .45, .55); b.box('satin', '#8a96a6', .2, 1.9, 1.4, 0, .6, 0, { c: .05 }); b.box('satin', '#8a96a6', .2, 1.4, 2.4, -2.4, -.2, 0, { c: .05, rz: .5 }); b.box('satin', '#e8ecf2', 2, .2, 1.1, 0, -1, 0, { c: .05 }); b.ball('satin', '#e8ecf2', 2.1, .2, -.35, 0, .3, .5); }, 0, 8, 0, (g, t) => { const a = -t * .22; g.position.set(Math.cos(a) * 14, 8 + Math.sin(t * .4) * 1.2, T.Z + Math.sin(a) * 9); g.rotation.y = -a + Math.PI; });
  T.part(b => { b.box('satin', '#2a3a5a', 5, .1, 5, 0, 0, 0, { c: .05 }); b.box('satin', '#2a3a5a', .3, .1, 5, 0, 0, 0, { c: .05, ry: .8 }); b.box('satin', '#2a3a5a', .1, .06, 4, 0, 0, -3.2, { c: .02 }); }, 0, 10, 0, (g, t) => { const a = t * .15 + 2; g.position.set(Math.cos(a) * 13, 10.5 + Math.sin(t * .6) * .6, T.Z + Math.sin(a) * 8); g.rotation.y = -a; g.rotation.z = Math.sin(t * 1.2) * .2; });
  T.sign([['THE GREAT TANK', 512, 120, 90, 900], ['Walk through the glass tunnel', 512, 190, 44, 600]], 1024, 230, 0, 15.2, -14.6, 0, 22, 4.9, '#9fe0ff'); T.sign([['THE GREAT TANK', 512, 120, 90, 900]], 1024, 170, 0, 15.2, 14.6, Math.PI, 22, 3.6, '#9fe0ff');
  T.sol(-20, -14.5, -4, 14.5); T.sol(4, -14.5, 20, 14.5);
  // jellyfish columns
  for (let i = 0; i < 8; i++) { const x = -66 + (i % 4) * 44 + (i < 4 ? 0 : 0), z = i < 4 ? -40 : 40; T.cyl('clear', '#c070f0', 2.4, 9, x, .4, z, 16, 1); T.cyl('satin', '#1a1a2a', 2.7, .5, x, 0, z, 16); T.cyl('satin', '#1a1a2a', 2.7, .5, x, 9.4, z, 16);
    T.part(b => { b.ball('glow', ['#ff6ab8', '#c070f0', '#7ad0ff', '#ffb0e0'][i % 4], .7, 0, 0, 0, .7, 1); for (let k = 0; k < 6; k++) b.stick('glow', '#ffd0f0', [Math.cos(k) * .3, 0, Math.sin(k) * .3], [Math.cos(k) * .4, -1.8, Math.sin(k) * .4], .025, 5); }, x, 6, z, (g, t) => { g.position.y = 5.4 + Math.sin(t * .7 + i) * 2.2; g.scale.set(1, .9 + Math.sin(t * 2 + i) * .15, 1); }); }
  // wall tanks
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const x = -62 + i * 17.6, z = s * 62; T.box('satin', '#1a2a3a', 14, 5.4, 3, x, 0, z - s * .5, 1); T.box('clear', '#2a9ad8', 13, 4, 2.6, x, 1, z - s * 1.9, 0, { c: .02 }); for (let k = 0; k < 4; k++) T.cone('matte', ['#ff6a5a', '#f2a040', '#e060a0', '#7ad040'][(i + k) % 4], .5, 1 + r() * 1.4, x - 5 + k * 3.2, 1, z - s * 2.2, 6); T.box('glow', '#9fe0ff', 12.6, .06, .5, x, 5.1, z - s * 1.7); T.part(b => fish(b, TWC[(i + (s > 0 ? 2 : 0)) % 7], 1), x, 2.6, z - s * 2, (g, t) => { g.position.x = T.Z * 0 + x + Math.sin(t * .6 + i) * 5; g.rotation.y = Math.cos(t * .6 + i) > 0 ? 0 : Math.PI; }); }
  // penguins
  { const x = 62, z = 0; T.box('satin', '#e8f4ff', 20, 1.4, 22, x, 0, z, 1); T.box('gloss', '#7ad0f0', 10, .1, 10, x + 3, 1.4, z, 0, { c: .01 }); for (let i = 0; i < 16; i++) T.part(b => { b.ball('satin', '#14161c', .4, 0, .55, 0, 1.4, .8); b.ball('satin', '#fafafa', .3, 0, .5, .16, 1.3, .6); b.box('satin', '#ffb12a', .2, .05, .18, 0, .85, .32, { c: .01 }); }, x - 7 + (i % 4) * 2.2 - 2, 1.4, z - 8 + Math.floor(i / 4) * 5, (g, t) => { g.rotation.z = Math.sin(t * 3 + i) * .08; g.position.y = 1.4 + Math.abs(Math.sin(t * 3 + i)) * .05; });
    T.sign([['PENGUINS', 256, 80, 70, 900]], 512, 110, x - 9.9, 3.6, z, Math.PI / 2, 7, 1.5, '#fff'); T.spot('The penguins', 'Say hello', 'Sixteen of them, all waddling', () => { tone(700, 0, .08, 'square', .04); tone(600, .1, .08, 'square', .04); toast('They all turned to look at you at once'); }, x - 11.2, z); }
  // submarine and whale
  T.ball('satin', '#f2c030', 3, -52, 2.4, 0, .6, .6, 1); T.ball('satin', '#f2c030', 3.4, -52, 2.4, 0, .5, .6); T.box('satin', '#f2c030', 1.6, 1.4, 1.4, -52, 4, 0); for (let k = 0; k < 3; k++) T.box('glow', '#9fe0ff', .6, .6, .1, -53 + k * 1.2, 2.5, 1.8, 0, { c: .1 });
  for (let k = 0; k < 18; k++) { const x = -34 + k * 3.8; T.b.geo('satin', '#e8e0d0', tw_.ico, twMat(x, 14.5 - Math.abs(k - 8) * .06, T.Z - 30, .6, .5, .6)); if (k > 1 && k < 15) for (const s of [-1, 1]) T.beam('satin', '#e8e0d0', [x, 14.5, -30], [x, 11.6 - Math.abs(k - 8) * .1, -30 + s * 3.2], .12, .18); }
  T.spot('Feed the sharks', 'Drop in dinner', 'They come over right away', () => { tone(200, 0, .5, 'sine', .05, 120); toast('The shark circled once and ate everything'); }, 0, 17);
  T.doors('#0e3a6a'); T.done();
}
