/* FreePlay - ArcadeSim: the lower basement. A small room under the sub-basement with a cot, a lamp, a rug and a Super NES
   hooked up to an old TV. This is where the museum starts. Produced by Jack Orville Rose Jr */
'use strict';
const BK = { z: -6400, X: 5.6, W: 5.2, H: 2.7, q: null, snes: null };
function bunkFloor() {
  const { X, W, H } = BK, q = BK.q = zone({ i: 40, key: 'bunk', n: 'Lower basement', c: '#c89a5a', s: 'The cot room', x0: -X, x1: X, z: BK.z, W, roof: H, light: ['#ffd8a8', 1.05, '#ffe2b8', .85, 1.02] }), g = new THREE.Group(), b = new Builder(), p = [], Z = q.z, r = rnd(91);
  zoneShell(b, g, q, null, '#8a7a68', '#5a4c40', '#6a625a', H, { s: 2 * X, wp: ['brick', 'brick'], wt: ['#b09a84'], fl: ['concrete'], ft: ['#a8a29a'], bar: '#6a625a' });
  // pipes along the ceiling and a bare bulb on a cord
  for (const z of [-1.9, -1.6]) b.stick('metal', z < -1.7 ? '#8a6a4a' : '#9aa0a8', [-X, H - .25, Z + z], [X, H - .25, Z + z], .05, 10);
  b.stick('metal', '#9aa0a8', [3.6, H - .25, Z - 1.6], [3.6, 0, Z - 1.6], .04, 8);
  b.stick('matte', '#1a1a1c', [.2, H, Z], [.2, H - .55, Z], .006, 4); b.ball('glow', '#fff2c8', .06, .2, H - .62, Z); p.push(pool(b, .2, .014, Z, 4.2, 4.2, '#ffd890', .42, 'f'), pool(b, .2, H - .02, Z, 2.4, 2.4, '#ffe8b0', .18, 'f'));
  // a round braided rug
  b.disc('matte', '#7a3a2a', 1.15, .012, .2, 0, Z + .1, { n: 36 }); b.disc('matte', '#c8a050', .95, .016, .2, 0, Z + .1, { n: 36 }); b.disc('matte', '#3a5a7a', .7, .02, .2, 0, Z + .1, { n: 36 }); b.disc('matte', '#c8a050', .4, .024, .2, 0, Z + .1, { n: 30 });
  // the cot: a folding canvas bed against the back wall, with a pillow, a blanket and a pair of sneakers
  { const cx = .3, cz = Z - W / 2 + .62, L = 1.95, D = .74, y = .42; for (const s of [-1, 1]) { b.stick('metal', '#5a6048', [cx - L / 2, y, cz + s * D / 2], [cx + L / 2, y, cz + s * D / 2], .016, 8); for (const e of [-1, 1]) { b.stick('metal', '#5a6048', [cx + e * L / 2, y, cz + s * D / 2], [cx + e * (L / 2 - .25), 0, cz - s * D / 2 * .9], .013, 6); } }
    for (const e of [-1, 1]) b.stick('metal', '#5a6048', [cx + e * L / 2, y, cz - D / 2], [cx + e * L / 2, y, cz + D / 2], .016, 8);
    b.box('matte', '#6a7048', L - .04, .025, D - .02, cx, y - .02, cz, { c: .01 }); b.box('matte', '#4a5a8a', L * .7, .07, D + .04, cx + .22, y + .005, cz + .01, { c: .03 }); b.box('matte', '#8a2a2a', L * .7, .012, D + .06, cx + .22, y + .07, cz + .01, { c: .005 });
    b.ball('matte', '#ece6d8', .2, cx - L / 2 + .26, y + .09, cz, .4, 1.3);
    for (const s of [-1, 1]) { b.box('satin', '#e8e8e8', .11, .06, .27, cx - .2 + s * .09, 0, cz + D / 2 + .3, { c: .03, ry: s * .2 }); b.box('satin', '#c8242c', .11, .02, .27, cx - .2 + s * .09, .06, cz + D / 2 + .3, { c: .008, ry: s * .2 }); }
    q.box.push([cx - L / 2 - .05, cz - D / 2 - .05, cx + L / 2 + .05, cz + D / 2 + .05]); }
  // an upturned milk crate by the head of the cot, with a lamp, a cup and a stack of game boxes
  { const x = -1.35, z = Z - W / 2 + .45; b.box('satin', '#1f5aa8', .36, .3, .36, x, 0, z, { c: .02 }); for (let i = 0; i < 3; i++) b.box('satin', '#173f78', .34, .02, .37, x, .07 + i * .08, z, { c: .002 }); b.disc('metal', '#2a2a2e', .07, .02, x - .08, .3, z - .05, { n: 16 }); b.stick('metal', '#2a2a2e', [x - .08, .3, z - .05], [x - .08, .62, z - .05], .01, 6); b.disc('satin', '#e0c890', .1, .14, x - .08, .58, z - .05, { n: 18 }); b.ball('glow', '#ffe6a8', .03, x - .08, .6, z - .05); p.push(pool(b, x, .31, z, 1.2, 1.2, '#ffd890', .35, 'f'), pool(b, x, .9, z - .2, 1.6, 1.4, '#ffd890', .2));
    b.disc('gloss', '#e8e2d6', .04, .09, x + .1, .3, z + .06, { n: 14 }); for (let i = 0; i < 4; i++) b.box('satin', ['#5a3aa8', '#c8242c', '#2a8a3a', '#e8a020'][i], .19, .035, .14, x + .06, .3 + .002 + i * .036, z - .04, { c: .004, ry: (r() - .5) * .3 }); q.box.push([x - .2, z - .2, x + .2, z + .2]); }
  // a poster and a calendar on the brick
  { const t = tex(400, 560, (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#2a1a5a'); G.addColorStop(1, '#c8402a'); c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe04a'; c.beginPath(); c.arc(w / 2, h * .45, 110, 0, TAU); c.fill(); c.fillStyle = '#141018'; for (let i = 0; i < 9; i++) c.fillRect(w / 2 - 150 + i * 34, h * .45 - 10 + (i % 3) * 22, 18, 120); c.fillStyle = '#fff'; c.font = FONT(900, 58); c.textAlign = 'center'; c.fillText('PLAY ON', w / 2, 90); c.font = FONT(700, 26); c.fillText('Sixteen bits, all night', w / 2, h - 50); }); g.add(quad(null, .62, .86, -2.3, 1.3, Z - W / 2 + .02, 0, t)); }
  { const t = tex(300, 360, (c, w, h) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8242c'; c.fillRect(0, 0, w, 70); c.fillStyle = '#fff'; c.font = FONT(900, 40); c.textAlign = 'center'; c.fillText('DECEMBER', w / 2, 48); c.fillStyle = '#333'; c.font = FONT(600, 22); for (let d = 0; d < 31; d++) c.fillText(d + 1, 30 + (d % 7) * 40, 110 + Math.floor(d / 7) * 50); c.strokeStyle = '#c8242c'; c.lineWidth = 4; c.beginPath(); c.arc(30 + 6 * 40, 110 + 3 * 50 - 8, 18, 0, TAU); c.stroke(); }); g.add(quad(null, .4, .48, 2.2, 1.45, Z - W / 2 + .02, 0, t)); }
  // the Super NES on a TV stand against the front wall, facing the cot
  const src = (typeof DATA !== 'undefined' && DATA.find(d => d.name === 'Super NES (North America)')) || null;
  if (src) { const d = BK.snes = { ...src, name: 'Super NES', h: q, hall: src.hall }, x = .3, z = Z + W / 2 - .45; b.push(x, 0, z, Math.PI); const n0 = b.screens.length; exhibit(b, d); d.screens = b.screens.slice(n0); b.pop(); d.big = d.screens[0]; if (d.big) d.pos = new THREE.Vector3().setFromMatrixPosition(d.big.m); d.x = x; d.z = z; d.ry = Math.PI; d.n = [0, -1]; d.bb = [x - .75, z - .4, x + .75, z + .4]; d.ch = channel(d); q.box.push(d.bb); q.items.push(d); if (d.screens.length) g.add(new THREE.Mesh(screenGeo(d.screens), offMat())); }
  // a little sign over the lift
  g.add(quad(null, 1.6, .34, -X + .03, H - .32, Z + 1.9, Math.PI / 2, sign([['Lower basement', 256, 70, 56, 900]], 512, 110, '#ffe0a0', 'center')));
  liftDoors(b, q.x0, Z, Math.PI / 2, g, q.box, p, { stop: 'bunk' }); stairDoor(b, q.x1, Z + .6, -Math.PI / 2, g, q.box, p, 'bunk');
  zoneDone(b, g, q, p, null);
}
/* where you wake up: on the rug, looking at the TV */
function bunkStart() { if (!BK.q) return atDoors(); Object.assign(S, { x: .3, z: BK.z - .55, yaw: Math.PI, pitch: -.12, snapL: 1, vx: 0, vz: 0 }); }
