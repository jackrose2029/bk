
/* ================= THE SURVEYED SPACES =================
   Every door that has no hand-built scene above is built here from its own entry in
   "500 liminal spaces and backrooms": CAT holds the entry's words (layout, feel, dimensions, inhabitants)
   and SPEC the numbers and choices read from it, one level at a time: what kind of space it is, footprint,
   ceiling, widths, fixture spacing, light level (lux) and color temperature (K), climate, noise, materials,
   props and who lives there. The builder below turns that into a walkable space. */
const CAT = /*CAT*/{};
const SPEC = /*SPEC*/{};

const SV = {
  fit(v, lo, hi, d) { return clamp(v == null || !isFinite(v) ? d : v, lo, hi); },
  kelvin(K = 4000) {
    const t = clamp(K, 1000, 12000) / 100; let r, g, b;
    if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
    else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
    return new THREE.Color().setRGB(clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255, THREE.SRGBColorSpace);
  },
  shade(hex, dl) { const c = new THREE.Color(hex); c.offsetHSL(0, 0, dl); return '#' + c.getHexString(); },
  rgba(hex, a) { const c = new THREE.Color(hex); return `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`; },
  bright(lux) { return clamp(Math.log10((lux ?? 200) + 1) / 3, 0.04, 1.4); }, // 1000 lux = 1
  DEF: { carpet: '#8a7a5a', tile: '#e6e3da', wood: '#8a6238', lino: '#cfc9b8', concrete: '#8a8884', paper: '#c8b886', paint: '#d8d2c0', brick: '#8a4a38', block: '#a8a49a', metal: '#8a8c90', glass: '#a8c8d0', grass: '#4f6a38', asphalt: '#303032', sand: '#d8c898', snow: '#eef0f4', checker: '#2a2a2a', plywood: '#b89a68', box: '#b08a58', water: '#3a8a90', dirt: '#6a5a40', gravel: '#8a867c', marble: '#e8e4dc', rubber: '#3a3a3c', terrazzo: '#cfc8b8' },
};
/* a material for one surface of one level, keyed so its texture is made once */
function svMat(n, role, kind, color, o = {}) { const m = svMat0(n, role, kind, color, o); m.userData.base = color || SV.DEF[kind || 'paint'] || '#999'; m.userData.role = role; return m; }
function svMat0(n, role, kind, color, o = {}) {
  kind = kind || 'paint'; const c = color || SV.DEF[kind] || '#999', dk = SV.shade(c, -0.12), key = `sv${n}${role}${kind}${c}`;
  switch (kind) {
    case 'carpet': return mat({ map: carpetTexture(key, c, SV.rgba(dk, 0.5)), roughness: 1 });
    case 'tile': return mat({ map: tileTexture(key, { tiles: o.tiles || 6, base: c, grout: SV.shade(c, -0.08), seed: n }), roughness: 0.22, envMap: ENV, envMapIntensity: 0.35 });
    case 'marble': case 'terrazzo': return mat({ map: solidNoiseTexture(key, c, 0.12, 512, (x, w, h) => blotches(x, w, h, 40, SV.rgba(dk, 0.25), 2, 10, n)), roughness: 0.2, envMap: ENV, envMapIntensity: 0.4 });
    case 'lino': return mat({ map: tileTexture(key, { tiles: 4, base: c, grout: SV.shade(c, -0.04), groutW: 0.02, jitter: 26, seed: n }), roughness: 0.45, envMap: ENV, envMapIntensity: 0.2 });
    case 'wood': return mat({ map: woodTexture(key, c), roughness: 0.6 });
    case 'plywood': return mat({ map: solidNoiseTexture(key, c, 0.12, 512, (x, w, h) => { x.strokeStyle = SV.rgba(dk, 0.5); x.lineWidth = 3; x.strokeRect(0, 0, w, h); }), roughness: 0.85 });
    case 'paper': return mat({ map: wallpaperTexture(key, { base: c, ink: dk, style: ['chevron', 'damask', 'stripe'][n % 3], decay: o.decay || 0, seed: n }), roughness: 0.95 });
    case 'brick': return mat({ map: canvasTex(key, 512, 512, (x, w, h) => { x.fillStyle = SV.shade(c, 0.15); x.fillRect(0, 0, w, h); const bh = h / 8, bw = w / 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const cc = new THREE.Color(c); cc.offsetHSL(0, 0, (Math.random() - 0.5) * 0.06); x.fillStyle = '#' + cc.getHexString(); x.fillRect(i * bw + (j % 2) * bw / 2 + 3, j * bh + 3, bw - 6, bh - 6); } noiseFill(x, w, h, 0.15); }), roughness: 0.9 });
    case 'block': return mat({ map: canvasTex(key, 512, 512, (x, w, h) => { x.fillStyle = dk; x.fillRect(0, 0, w, h); const bh = h / 4, bw = w / 2; for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { x.fillStyle = c; x.fillRect(i * bw + (j % 2) * bw / 2 + 4, j * bh + 4, bw - 8, bh - 8); } noiseFill(x, w, h, 0.18); }), roughness: 0.9 });
    case 'metal': return mat({ map: solidNoiseTexture(key, c, 0.1), roughness: 0.42, metalness: 0.55, envMap: ENV, envMapIntensity: 0.6 });
    case 'glass': return new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, envMap: ENV, envMapIntensity: 1, depthWrite: false });
    case 'grass': return mat({ map: solidNoiseTexture(key, c, 0.35, 512, (x, w, h) => { x.fillStyle = SV.rgba(SV.shade(c, 0.12), 0.6); for (let i = 0; i < 2500; i++) x.fillRect(Math.random() * w, Math.random() * h, 1, 4); }), roughness: 1 });
    case 'asphalt': return mat({ map: solidNoiseTexture(key, c, 0.4), roughness: 0.55, envMap: ENV, envMapIntensity: 0.25 });
    case 'sand': case 'dirt': case 'gravel': return mat({ map: solidNoiseTexture(key, c, kind === 'gravel' ? 0.45 : 0.22), roughness: 1 });
    case 'snow': return mat({ map: solidNoiseTexture(key, c, 0.05), roughness: 0.9 });
    case 'rubber': return mat({ map: solidNoiseTexture(key, c, 0.3), roughness: 0.95 });
    case 'checker': return mat({ map: canvasTex(key, 512, 512, (x, w, h) => { const a = c, b = o.b || '#e8e4dc'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } noiseFill(x, w, h, 0.04); }), roughness: 0.3, envMap: ENV, envMapIntensity: 0.4 });
    case 'water': { const nm = waterNormalTexture(); nm.wrapS = nm.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ color: c, roughness: 0.04, metalness: 0.15, normalMap: nm, normalScale: new THREE.Vector2(0.4, 0.4), transparent: true, opacity: 0.82, envMap: ENV, envMapIntensity: 1.1, depthWrite: false }); }
    case 'dark': return mat({ color: c, roughness: 1 });
    case 'box': return mat({ map: canvasTex(key, 512, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.strokeStyle = SV.rgba(dk, 0.6); x.lineWidth = 4; x.strokeRect(i * w / 4 + 2, j * h / 4 + 2, w / 4 - 4, h / 4 - 4); x.fillStyle = 'rgba(160,140,90,0.5)'; x.fillRect(i * w / 4 + w / 8 - 6, j * h / 4, 12, h / 4); } noiseFill(x, w, h, 0.15); }), roughness: 0.95 });
    case 'concrete': return mat({ map: solidNoiseTexture(key, c, 0.25, 512, (x, w, h) => blotches(x, w, h, 8, SV.rgba(dk, 0.3), 20, 90, n)), roughness: 0.7 });
    default: return mat({ map: solidNoiseTexture(key, c, 0.07), roughness: 0.92 });
  }
}
/* push any geometry into the builder's per-material merge */
function svGeo(B, geo, m) { if (!B.merge.has(m)) B.merge.set(m, []); B.merge.get(m).push(geo); }
function svFree(B, x, z, r) {
  for (const b of B.col) if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return false;
  for (const c of B.circ) if (Math.hypot(x - c[0], z - c[1]) < r + c[2]) return false;
  return true;
}

/* ---------- props: simple pieces of furniture and fixtures, merged per material ---------- */
function svProps(B, n, r, pal) {
  const M = pal, box = (x, y, z, w, h, d, m, col = false) => B.box(x, y, z, w, h, d, m, { collide: col, tile: 4 });
  const cyl = (x, y, z, rt, rb, h, m, seg = 12) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y + h / 2, z); svGeo(B, g, m); };
  const sph = (x, y, z, rad, m, sy = 1) => { const g = new THREE.SphereGeometry(rad, 12, 8); g.scale(1, sy, 1); g.translate(x, y, z); svGeo(B, g, m); };
  const rot = (fn) => fn; // props are placed on axis; rotation by swapping w/d
  const P = {
    chair(x, z, a) { const s = a ? [1.6, 0.15, 1.6] : [1.6, 0.15, 1.6]; box(x, 1.4, z, ...s, M.acc); box(x, 1.55, z + (a ? -0.75 : 0.75) * (a === 2 ? -1 : 1), 1.6, 1.6, 0.15, M.acc); box(x, 0, z, 0.15, 1.4, 0.15, M.metal); B.circ.push([x, z, 0.8]); },
    desk(x, z) { box(x, 2.35, z, 5, 0.15, 2.5, M.wood, true); box(x - 2.3, 0, z, 0.3, 2.35, 2.4, M.wood); box(x + 2.3, 0, z, 0.3, 2.35, 2.4, M.wood); if (r() < 0.6) box(x - 0.8, 2.5, z - 0.3, 1.6, 1.2, 1.2, M.dark); P.chair(x, z + 2.2, 1); },
    table(x, z) { box(x, 2.3, z, 4, 0.12, 4, M.wood, true); box(x, 0, z, 0.4, 2.3, 0.4, M.metal); for (const [dx, dz] of [[-2.8, 0], [2.8, 0]]) P.chair(x + dx, z + dz, 0); },
    bed(x, z) { box(x, 0, z, 4.6, 1.8, 6.6, M.fabric, true); box(x, 1.8, z - 2.6, 3.8, 0.5, 1.2, M.white); box(x, 0, z - 3.4, 4.8, 3.6, 0.3, M.wood); },
    sofa(x, z) { box(x, 0, z, 6.4, 1.5, 2.8, M.fabric, true); box(x, 1.5, z + 1.15, 6.4, 1.5, 0.5, M.fabric); box(x - 3, 1.5, z, 0.5, 0.8, 2.8, M.fabric); box(x + 3, 1.5, z, 0.5, 0.8, 2.8, M.fabric); },
    shelf(x, z, h = 7) { box(x, 0, z, 4, h, 1.6, M.metal, true); for (let k = 1; k < h / 1.6; k++) for (let i = 0; i < 3; i++) if (r() < 0.75) box(x - 1.3 + i * 1.3, k * 1.6 - 1.4, z, 1.1, 1.1, 1.3, pick([M.acc, M.box, M.white, M.box])); },
    locker(x, z) { for (let i = 0; i < 4; i++) box(x - 1.8 + i * 1.2, 0, z, 1.15, 6, 1.5, M.acc, i === 0); B.col.push([x - 2.4, x + 2.4, z - 0.75, z + 0.75]); },
    vending(x, z) { box(x, 0, z, 3, 6, 2.6, M.acc, true); box(x, 1.8, z - 1.31, 2.2, 3.6, 0.05, M.screen); },
    plant(x, z) { cyl(x, 0, z, 0.8, 0.6, 1.4, M.dark); sph(x, 3, z, 1.4, M.leaf, 1.3); B.circ.push([x, z, 0.9]); },
    tree(x, z) { cyl(x, 0, z, 0.5, 0.7, 7, M.bark, 8); sph(x, 10, z, 5, M.leaf, 1.2); B.circ.push([x, z, 0.8]); },
    tv(x, z) { box(x, 0, z, 2.6, 2.4, 1.6, M.wood, true); box(x, 2.4, z, 2.6, 2, 1.8, M.dark); box(x, 2.6, z - 0.91, 2.1, 1.6, 0.04, M.screen); },
    counter(x, z) { box(x, 0, z, 9, 3.5, 2.6, M.acc, true); box(x, 3.5, z, 9.4, 0.15, 3, M.white); },
    bench(x, z) { box(x, 1.3, z, 6, 0.25, 1.6, M.wood, true); box(x - 2.6, 0, z, 0.3, 1.3, 1.4, M.metal); box(x + 2.6, 0, z, 0.3, 1.3, 1.4, M.metal); },
    booth(x, z) { box(x, 0, z, 4, 2.6, 2.6, M.wood, true); box(x, 0, z - 3, 5, 1.6, 1.8, M.fabric, true); box(x, 1.6, z - 3.8, 5, 2.4, 0.4, M.fabric); box(x, 0, z + 3, 5, 1.6, 1.8, M.fabric, true); box(x, 1.6, z + 3.8, 5, 2.4, 0.4, M.fabric); },
    car(x, z) { const m = pick(M.cars); box(x, 1, z, 6, 2.2, 13.5, m, true); box(x, 3.2, z + 0.5, 5.2, 1.6, 6.5, M.glassD); for (const [dx, dz] of [[-2.9, -4.3], [2.9, -4.3], [-2.9, 4.3], [2.9, 4.3]]) { const g = new THREE.CylinderGeometry(1.1, 1.1, 0.8, 12).rotateZ(Math.PI / 2); g.translate(x + dx, 1.1, z + dz); svGeo(B, g, M.dark); } },
    cart(x, z) { box(x, 0.6, z, 2.2, 2.4, 3.6, M.metal, true); },
    box(x, z) { const k = 1 + (r() * 3 | 0); for (let i = 0; i < k; i++) box(x + (r() - 0.5) * 0.6, i * 2, z + (r() - 0.5) * 0.6, 2.4, 2, 2.4, M.box, i === 0); },
    barrel(x, z) { cyl(x, 0, z, 1, 1, 3, M.acc); B.circ.push([x, z, 1.1]); },
    washer(x, z) { box(x, 0, z, 2.4, 3, 2.4, M.white, true); const g = new THREE.CircleGeometry(0.75, 20); g.translate(x, 1.7, z - 1.22); g.rotateY(0); svGeo(B, new THREE.BoxGeometry(1.5, 1.5, 0.05).translate(x, 1.7, z - 1.22), M.dark); },
    tub(x, z) { box(x, 0, z, 2.6, 2, 5.4, M.white, true); },
    sink(x, z) { box(x, 2.4, z, 2, 0.6, 1.6, M.white, true); box(x, 0, z, 0.4, 2.4, 0.4, M.white); },
    door(x, z) { box(x, 0, z, 3, 7, 0.3, M.door, true); },
    arcade(x, z) { box(x, 0, z, 2.4, 6.2, 2.6, M.acc, true); box(x, 3.6, z - 1.31, 2, 1.6, 0.04, M.screen); },
    play(x, z) { box(x, 0, z, 6, 4, 6, M.acc, true); cyl(x + 3, 4, z, 1.2, 1.2, 4, M.acc2); box(x - 4, 0, z, 2, 0.4, 8, M.acc2); },
    lamp(x, z) { cyl(x, 0, z, 0.2, 0.25, 16, M.metal, 6); box(x + 1, 15.8, z, 2.4, 0.4, 1, M.metal); B.circ.push([x, z, 0.4]); },
    pillar(x, z, h = 9) { box(x, 0, z, 2, h, 2, M.wall, true); },
    pipe(x, z, h = 9) { const g = new THREE.CylinderGeometry(0.35, 0.35, 30, 8).rotateZ(Math.PI / 2); g.translate(x, h - 0.8, z); svGeo(B, g, M.metal); },
    clock(x, z) { cyl(x, 6.5, z, 0.8, 0.8, 0.12, M.white, 16); },
    phone(x, z) { box(x, 0, z, 0.4, 4, 0.4, M.metal); box(x, 4, z, 1.4, 2, 0.8, M.metal, true); },
    pump(x, z) { box(x, 0, z, 2.4, 5.5, 1.4, M.acc, true); box(x, 4, z - 0.71, 1.4, 0.8, 0.04, M.screen); },
    bin(x, z) { cyl(x, 0, z, 0.9, 0.8, 3, M.dark); B.circ.push([x, z, 1]); },
    crib(x, z) { box(x, 0, z, 2.6, 3.4, 4.4, M.white, true); },
    machine(x, z) { box(x, 0, z, 5, 5, 4, M.metal, true); box(x, 5, z, 2, 1.5, 2, M.dark); },
    stage(x, z) { box(x, 0, z, 30, 3, 10, M.wood, true); },
    lockerz(x, z) { for (let i = 0; i < 6; i++) box(x, 0, z - 3 + i * 1.2, 1.5, 6, 1.15, M.acc); B.col.push([x - 0.75, x + 0.75, z - 3.6, z + 3.6]); },
    frame(x, z) { box(x, 3.2, z, 0.12, 3, 2.2, M.dark); box(x + Math.sign(-x || 1) * 0.04, 3.4, z, 0.06, 2.6, 1.8, M.acc2); },
    casez(x, z) { box(x, 0, z, 1.6, 3, 8, M.wood, true); box(x, 3, z, 1.6, 4, 8, M.glassD); for (let k = 0; k < 3; k++) box(x, 3.5 + k * 1.2, z - 2 + k * 2, 0.6, 0.8, 0.6, M.acc); },
  };
  return P;
}
const SV_PROP_SIZE = { lockerz: 4, frame: 1, casez: 4, chair: 2, desk: 4, table: 6, bed: 5, sofa: 5, shelf: 3, locker: 4, vending: 3, plant: 2, tree: 6, tv: 3, counter: 6, bench: 4, booth: 6, car: 9, cart: 3, box: 3, barrel: 2, washer: 3, tub: 4, sink: 2, door: 3, arcade: 3, play: 9, lamp: 2, pillar: 2, pipe: 1, clock: 1, phone: 2, pump: 3, bin: 2, crib: 3, machine: 5, stage: 18 };

/* ---------- inhabitants ---------- */
function svCreature(desc, col) {
  const g = new THREE.Group(), m = mat({ color: col, roughness: 0.8 }), dk = mat({ color: new THREE.Color(col).multiplyScalar(0.4), roughness: 0.8 });
  const d = desc.toLowerCase();
  let s = /palm-sized|tiny|small|little|mouse|mice|insect|bug|moth|spider|beetle|roach|fly|flies/.test(d) ? 0.45 : /sofa-sized|large|big|car-sized|cow|deer|horse/.test(d) ? 2.4 : /huge|giant|enormous|whale/.test(d) ? 5 : 1;
  if (/spider|crab|tick/.test(d)) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), m); b.scale.set(1, 0.6, 1.2); b.position.y = 0.8; g.add(b); for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.06), dk); const a = (i < 4 ? -1 : 1); l.position.set(a * 0.8, 0.6, -0.6 + (i % 4) * 0.4); l.rotation.z = a * 0.5; g.add(l); } g.userData.walk = 1; }
  else if (/moth|bird|bat|gull|pigeon|crow|wing/.test(d)) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.7, 4, 8).rotateX(Math.PI / 2), m); g.add(b); for (const a of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.9 })); w.position.x = a * 0.75; g.add(w); (g.userData.wings = g.userData.wings || []).push([w, a]); } g.userData.fly = 1; s *= 1.2; }
  else if (/eel|worm|snake|serpent|centipede/.test(d)) { for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.35 - i * 0.02, 8, 6), i ? m : dk); b.position.set(0, 0.3, i * 0.55); g.add(b); } g.userData.slither = 1; }
  else if (/rat|mice|mouse|dog|cat\b|cats|deer|hound|fox|raccoon|possum|horse|cow|goat|wolf|coyote|quadruped|four legs/.test(d)) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.6, 4, 10).rotateX(Math.PI / 2), m); b.position.y = 1.4; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), m); h.position.set(0, 1.8, -1.3); g.add(h); for (const [x, z] of [[-0.35, -0.7], [0.35, -0.7], [-0.35, 0.7], [0.35, 0.7]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 0.2), dk); l.position.set(x, 0.55, z); g.add(l); } g.userData.walk = 1; }
  else { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); b.scale.set(1.2, 0.55, 1.5); b.position.y = 0.55; g.add(b); for (const x of [-0.35, 0.35]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow(0xfff0c0, 0.6)); e.position.set(x, 0.85, -1.35); g.add(e); } g.userData.blob = 1; }
  g.scale.setScalar(s); g.userData.s = s; return g;
}
function svInhabitants(B, G, n, sp, spots, st) {
  const I = sp.inh || {}, text = (CAT[n] || [])[3] || '', clean = text.replace(/\*\*/g, '');
  const sents = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const name = I.name || '';
  const col = I.col ? new THREE.Color(I.col) : new THREE.Color(0x6b6256);
  const out = { ticks: [], danger: () => 0, collide: null, lines: sents };
  const far = (a, b) => spots.filter(p => { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); return d > a && d < b; });
  const harmless = /harmless|never (?:hurt|touch|harm)|do(?:es)?n['’]t hurt|friendly|polite|waves|gentle|shy|timid/i.test(clean);
  const kind = I.kind || 'watch';
  const human = () => { const f = makeFigure({ body: col.getHex(), skin: I.skin ? new THREE.Color(I.skin).getHex() : col.clone().lerp(new THREE.Color(0xd8b9a0), 0.5).getHex(), hair: col.clone().multiplyScalar(0.5).getHex(), height: I.h || 6, thin: I.h > 7.5 ? 0.6 : 1, faceless: !!I.faceless, eyes: !I.faceless }); f.traverse(o => { if (o.isMesh) o.castShadow = true; }); return f; };
  if (kind === 'herd' || kind === 'swarm') {
    const count = clamp(I.n || 12, 3, kind === 'swarm' ? 40 : 24), herd = [], c0 = pick(far(30, 120).length ? far(30, 120) : spots).clone();
    for (let i = 0; i < count; i++) { const m = svCreature(clean, col); const p = pick(spots); m.position.set(c0.x + rand(-15, 15), 0, c0.z + rand(-15, 15)); if (!svFree(B, m.position.x, m.position.z, 1)) m.position.copy(p); if (m.userData.fly) m.position.y = rand(3, Math.max(4, (sp.h || 9) - 1.5)); m.userData.home = m.position.clone(); m.userData.ph = rand(0, 10); G.add(m); herd.push(m); }
    let spoke = false;
    out.ticks.push((dt, t) => {
      for (const m of herd) {
        const u = m.userData, dx = m.position.x - player.pos.x, dz = m.position.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
        let tx = u.home.x + Math.sin(t * 0.15 + u.ph) * 8, tz = u.home.z + Math.cos(t * 0.12 + u.ph * 1.3) * 8;
        if (d < 14) { tx = m.position.x + dx / d * 10; tz = m.position.z + dz / d * 10; if (!spoke && d < 10) { spoke = true; if (sents[0]) say('', sents[0], 5); } }
        const vx = (tx - m.position.x), vz = (tz - m.position.z), vl = Math.hypot(vx, vz) || 1, spd = (d < 14 ? 6 : 1.2) * dt;
        const nx = m.position.x + vx / vl * Math.min(spd, vl), nz = m.position.z + vz / vl * Math.min(spd, vl);
        if (svFree(B, nx, nz, 0.6)) { m.position.x = nx; m.position.z = nz; } else u.home.copy(pick(spots));
        m.rotation.y = Math.atan2(-vx, -vz);
        if (u.wings) { for (const [w, a] of u.wings) w.rotation.y = a * Math.sin(t * 18 + u.ph) * 0.8; m.position.y = u.home.y + Math.sin(t * 2 + u.ph) * 0.6; }
        else if (u.walk) m.position.y = Math.abs(Math.sin(t * 9 + u.ph)) * 0.08 * u.s;
        else if (u.blob) m.scale.y = u.s * (1 + Math.sin(t * 3 + u.ph) * 0.08);
        else if (u.slither) m.children.forEach((b, i) => b.position.x = Math.sin(t * 5 + i * 0.7 + u.ph) * 0.35);
      }
    });
    out.collide = (p, r) => { for (const m of herd) if (!m.userData.fly) pushCircle(p, r, m.position.x, m.position.z, 0.8 * m.userData.s); };
    if (kind === 'swarm') { const tick = dust(G, [-60, 60, 1, Math.max(3, (sp.h || 9) - 1), -60, 60], 220, col.getHex(), 0.12, 0.6); out.ticks.push(tick); }
    return out;
  }
  if (kind === 'voice') {
    let said = 0; st.voiceAmb = (h) => {
      AMB.random(() => { const a = rand(0, Math.PI * 2), p = new THREE.Vector3(player.pos.x + Math.sin(a) * rand(12, 30), rand(2, 6), player.pos.z + Math.cos(a) * rand(12, 30)); const k = Math.random(); if (/foot|step/i.test(clean) && k < 0.4) { for (let i = 0; i < 5; i++) setTimeout(() => SFX.step(sp.surf || 'carpet', p, 1), i * 480); } else if (/knock|tap/i.test(clean) && k < 0.6) SFX.tap(p, 3, 0.3); else if (/laugh|giggl/i.test(clean) && k < 0.7) SFX.laugh(0.12, p); else SFX.voice(rand(0.8, 2.2), { pos: p, vol: 0.22, muffled: true, reversed: Math.random() < 0.3, rate: rand(0.85, 1.1) }); if (said < sents.length && Math.random() < 0.35) say('', sents[said++], 4.5); }, 9, 22);
    };
    return out;
  }
  if (kind === 'shadow') {
    const sw = []; for (let i = 0; i < 3; i++) { const a = pick(spots), b = pick(spots); sw.push(shadowWalker(G, a.clone().setY(0), b.clone().setY(0), rand(0, 6), I.h || 6.2)); }
    let tt = 8; out.ticks.push((dt) => { sw.forEach(s => s.tick(dt)); tt -= dt; if (tt < 0) { tt = rand(12, 25); const s = pick(sw); const p = pick(far(15, 50)) || pick(spots); s.mesh.position.copy(p); s.play(rand(3, 6)); if (sents[0] && Math.random() < 0.4) say('', sents[0], 4); } });
    return out;
  }
  const f = human(); f.visible = false; G.add(f);
  if (kind === 'npc') {
    const home = pick(far(25, 70).length ? far(25, 70) : spots).clone(); f.position.copy(home); f.visible = true;
    const walks = /walk|wander|patrol|pace|round|push|mop|sweep|stroll|drift/i.test(clean); let route = walks ? [home, pick(spots), pick(spots), pick(spots)] : [home], ri = 0, idle = 0, li = 0;
    B.interact(f, () => 'Watch ' + (name || 'them'), () => { say(name || '', sents[li % Math.max(1, sents.length)] || '…', 5); li++; }, 9);
    out.ticks.push((dt, t) => {
      const d = Math.hypot(f.position.x - player.pos.x, f.position.z - player.pos.z);
      if (d < 10) { faceTo(f, player.pos.x, player.pos.z); if (!st.npcMet) { st.npcMet = 1; if (sents[0]) say('', sents[0], 5); } return; }
      if (!walks) { f.rotation.y += Math.sin(t * 0.3) * dt * 0.1; return; }
      const tg = route[ri], vx = tg.x - f.position.x, vz = tg.z - f.position.z, vl = Math.hypot(vx, vz);
      if (vl < 1) { idle -= dt; if (idle < 0) { ri = (ri + 1) % route.length; idle = rand(2, 6); } return; }
      const nx = f.position.x + vx / vl * dt * 2.4, nz = f.position.z + vz / vl * dt * 2.4;
      if (svFree(B, nx, nz, 0.8)) { f.position.x = nx; f.position.z = nz; } else { route[ri] = pick(spots); }
      faceTo(f, tg.x, tg.z); f.position.y = Math.abs(Math.sin(t * 5)) * 0.05;
    });
    out.collide = (p, r) => pushCircle(p, r, f.position.x, f.position.z, 0.9);
    return out;
  }
  // watchers and stalkers
  const s = { t: rand(6, 12), seen: 0, said: 0, caught: false, hunt: kind === 'stalk' && !harmless };
  out.danger = () => f.visible && s.hunt ? clamp(1 - Math.hypot(f.position.x - player.pos.x, f.position.z - player.pos.z) / 30, 0, 1) * 0.8 : 0;
  out.ticks.push((dt, t) => {
    if (s.caught) return;
    if (!f.visible) {
      s.t -= dt; if (s.t > 0) return;
      const c = (s.hunt ? far(28, 60).filter(p => !inView(TMP2.set(p.x, 4, p.z), 0.3)) : far(25, 80).filter(p => inView(TMP2.set(p.x, 4, p.z), 0.6) && !inView(TMP2.set(p.x, 4, p.z), 0.95)));
      if (!c.length) { s.t = 2; return; }
      const p = pick(c); f.position.set(p.x, 0, p.z); faceTo(f, player.pos.x, player.pos.z); f.visible = true; s.seen = 0; s.life = rand(10, 22); return;
    }
    s.life -= dt; const d = Math.hypot(f.position.x - player.pos.x, f.position.z - player.pos.z), looked = inView(TMP2.copy(f.position).setY((I.h || 6) * 0.8), 0.97);
    faceTo(f, player.pos.x, player.pos.z);
    if (looked) { s.seen += dt; if (s.said < 1 && sents[0]) { s.said = 1; say('', sents[0], 5); } }
    if (!s.hunt) { if ((looked && s.seen > 0.5) || s.life < 0 || d < 8) { f.visible = false; SFX.creak(0.1, f.position); s.t = rand(8, 18); if (s.said === 1 && sents[1]) { s.said = 2; setTimeout(() => { if (cur && cur.no === n) say('', sents[1], 5); }, 1500); } } return; }
    // it moves while you aren't looking at it
    if (!looked) { const vx = player.pos.x - f.position.x, vz = player.pos.z - f.position.z, l = Math.hypot(vx, vz) || 1, nx = f.position.x + vx / l * dt * 5.5, nz = f.position.z + vz / l * dt * 5.5; if (svFree(B, nx, nz, 0.8)) { f.position.x = nx; f.position.z = nz; } else if (Math.random() < dt * 0.5) { const c = far(12, 30); if (c.length) { const p = pick(c); f.position.set(p.x, 0, p.z); } } }
    else if (s.seen > 4 || s.life < 0) { f.visible = false; s.t = rand(10, 20); SFX.breath(0.2, f.position); }
    if (d < 4.5) { s.caught = true; D.fade = 1; SFX.stinger(0.7, 2.5); SFX.tinnitus(4); setTimeout(() => { D.sanity = 0.6; loadScene('hall', { fromDoor: n, fadeOut: 0.01 }).then(() => say('', `${name || 'Something'} caught you. You wake up on the hall carpet.`, 4)); }, 1400); }
  });
  return out;
}

/* ---------- layouts ---------- */
/* a grid of cells with walls on the edges: rooms with doorways, or corridors one cell wide */
function svEdgeGrid(B, r, nx, nz, cell, H, wallM, { corridor = false, loops = 0.15, wallP = 0.55, door = 3.2, thick = 0.4, openAll = false } = {}) {
  const ox = -nx * cell / 2, oz = -nz * cell / 2, id = (i, j) => j * nx + i;
  const tree = new Set(), seen = new Uint8Array(nx * nz), stack = [[(nx / 2) | 0, nz - 1]]; seen[id(...stack[0])] = 1;
  const ek = (a, b) => a < b ? a + ',' + b : b + ',' + a;
  while (stack.length) { const [i, j] = stack[stack.length - 1]; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < nx && b < nz && !seen[id(a, b)]); if (!nb.length) { stack.pop(); continue; } const [a, b] = nb[(r() * nb.length) | 0]; seen[id(a, b)] = 1; tree.add(ek(id(i, j), id(a, b))); stack.push([a, b]); }
  const gaps = [];
  // walls along x (between rows j-1 and j)
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) {
    const x1 = ox + i * cell, z = oz + j * cell, edge = j === 0 || j === nz, inT = !edge && tree.has(ek(id(i, j - 1), id(i, j)));
    if (!edge && openAll) continue;
    if (!edge && corridor) { if (inT || r() < loops) continue; B.box(x1 + cell / 2, 0, z, cell + thick, H, thick, wallM); continue; }
    if (!edge && !inT && r() > wallP) continue;
    const g = []; if (!edge && (inT || r() < 0.5)) { const dw = Math.min(door, cell - 2), a = x1 + 1 + r() * (cell - 2 - dw); g.push([a, a + dw]); gaps.push({ x: a + dw / 2, z }); }
    B.wallX(z, x1, x1 + cell, H, wallM, thick, g, 4);
  }
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) {
    const z1 = oz + j * cell, x = ox + i * cell, edge = i === 0 || i === nx, inT = !edge && tree.has(ek(id(i - 1, j), id(i, j)));
    if (!edge && openAll) continue;
    if (!edge && corridor) { if (inT || r() < loops) continue; B.box(x, 0, z1 + cell / 2, thick, H, cell + thick, wallM); continue; }
    if (!edge && !inT && r() > wallP) continue;
    const g = []; if (!edge && (inT || r() < 0.5)) { const dw = Math.min(door, cell - 2), a = z1 + 1 + r() * (cell - 2 - dw); g.push([a, a + dw]); gaps.push({ x, z: a + dw / 2 }); }
    B.wallZ(x, z1, z1 + cell, H, wallM, thick, g, 4);
  }
  const spots = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) spots.push(new THREE.Vector3(ox + (i + 0.5) * cell, 0, oz + (j + 0.5) * cell));
  return { x1: ox, x2: -ox, z1: oz, z2: -oz, spots, gaps, cell, nx, nz, ox, oz };
}
function svLights(G, B, sp, x1, x2, z1, z2, y, { spacing = 10, kind = 'troffer', r = Math.random, avoid = null, color, dead = 0.04, flick = 0.06 } = {}) {
  let s = Math.max(spacing, 4); while (((x2 - x1) / s) * ((z2 - z1) / s) > 900) s *= 1.25;
  const fx = [], geos = [], fl = [];
  const gm = glow(color, kind === 'bulb' ? 3 : kind === 'sodium' ? 2.5 : 2);
  for (let x = x1 + s / 2; x < x2; x += s) for (let z = z1 + s / 2; z < z2; z += s) {
    if (avoid && avoid(x, z)) continue; if (r() < dead) continue;
    let g; if (kind === 'bulb') g = new THREE.SphereGeometry(0.22, 8, 6); else if (kind === 'can') g = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12); else if (kind === 'strip') g = new THREE.BoxGeometry(0.4, 0.08, s * 0.8); else if (kind === 'panel') g = new THREE.BoxGeometry(4, 0.08, 4); else g = new THREE.BoxGeometry(2, 0.08, 4);
    g.translate(x, y - 0.06 - (kind === 'bulb' ? 0.5 : 0), z);
    const f = { x, y: y - 0.8, z, on: 1, flick: r() < flick, ph: r() * 50 };
    if (f.flick) { f.mesh = new THREE.Mesh(g, glow(color, gm.emissiveIntensity)); G.add(f.mesh); fl.push(f); } else geos.push(g);
    fx.push(f);
  }
  if (geos.length) G.add(new THREE.Mesh(mergeGeometries(geos), gm));
  return { fx, fl, gm };
}

SV.build = function (n, B, G) {
  const sp = SPEC[n], T = CAT[n] || ['', '', '', ''], r = mulberry(n * 7919 + 13);
  const txt = (T.join(' ') + ' ' + NAMES[n - 1]).toLowerCase();
  const out = !!sp.out, a = sp.a || 'rooms';
  let H = sp.h > 0 ? sp.h : 0; const Hc = H || 14;
  const bright = SV.bright(sp.lux), lightCol = SV.kelvin(sp.K || 4000);
  const wallKind = sp.wm || (a === 'pool' ? 'tile' : 'paint'), floorKind = sp.fm || (a === 'pool' ? 'tile' : out ? 'concrete' : 'carpet');
  const wallM = svMat(n, 'w', wallKind, sp.wc), floorM = svMat(n, 'f', floorKind === 'water' ? 'tile' : floorKind, sp.fc, { tiles: 8 });
  const ceilKind = sp.cm || (/drop|acoustic|tile grid|ceiling tiles|2 × 4 ft tiles|2 × 2 ft/.test(T[2].toLowerCase()) ? 'tiles' : 'plain');
  const ceilM = ceilKind === 'tiles' ? mat({ map: ceilingTileTexture(), roughness: 1 }) : svMat(n, 'c', ceilKind === 'dark' ? 'dark' : sp.ccm || 'paint', sp.cc || (ceilKind === 'dark' ? '#202022' : '#d8d4c8'));
  const acc = sp.acc || sp.wc || '#8a5a3a';
  const pal = { acc: mat({ color: acc, roughness: 0.7 }), acc2: mat({ color: SV.shade(acc, 0.2), roughness: 0.6 }), metal: mat({ color: 0x8a8c90, roughness: 0.4, metalness: 0.6, envMap: ENV, envMapIntensity: 0.5 }), wood: mat({ map: woodTexture('svwood', '#7a5532'), roughness: 0.6 }), fabric: mat({ color: sp.fab || SV.shade(acc, -0.1), roughness: 1 }), white: mat({ color: 0xe8e6e0, roughness: 0.3, envMap: ENV, envMapIntensity: 0.3 }), dark: mat({ color: 0x1c1c1e, roughness: 0.6 }), box: mat({ map: solidNoiseTexture('svcard', '#b08a58', 0.2), roughness: 0.95 }), screen: glow(sp.scr || 0x9ad0ff, 1.2), leaf: mat({ color: 0x3f6a34, roughness: 0.9 }), bark: mat({ color: 0x4a3626, roughness: 1 }), glassD: mat({ color: 0x101418, roughness: 0.1, metalness: 0.5, envMap: ENV }), door: mat({ map: doorTexture('door'), color: 0xe8e0d0, roughness: 0.6 }), wall: wallM, cars: [0x8a2a24, 0x2a3a5a, 0xb8b8b0, 0x2a2a2c, 0x5a6a4a, 0xc8a848].map(c => mat({ color: c, roughness: 0.3, metalness: 0.5, envMap: ENV, envMapIntensity: 0.7 })) };
  const P = svProps(B, n, r, pal);
  const st = {}; let spots = [], spawn, exit, bounds = null, collideFn = null, ticks = [], fixtures = [], flicker = [], eyeFn = null, slowFn = null, surfFn = null, fogFar = 160, blocked = null;
  const surf = floorKind === 'water' || sp.wet ? 'water' : { carpet: 'carpet', tile: 'tile', marble: 'tile', terrazzo: 'tile', lino: 'tile', wood: 'wood', plywood: 'wood', grass: 'grass', sand: 'grass', snow: 'grass', metal: 'metal', checker: 'tile' }[floorKind] || 'concrete';
  sp.surf = surf;
  const lightKind = sp.lk || (/fluorescent|troffer|tube/.test(T[2].toLowerCase()) ? 'troffer' : /bulb|incandescent|caged|edison|pendant/.test(T[2].toLowerCase()) ? 'bulb' : /recessed|cans?\b|downlight|pot light/.test(T[2].toLowerCase()) ? 'can' : /strip|led/.test(T[2].toLowerCase()) ? 'strip' : 'troffer');
  const lightOpts = { r, color: lightCol, kind: lightKind, spacing: sp.ls || sp.every || (lightKind === 'can' ? 8 : 10), dead: sp.dead ?? (bright < 0.4 ? 0.15 : 0.04), flick: sp.flick ?? 0.06 };
  const placeExit = (x, z, dirx, dirz) => { exitDoor(B, x, z, Math.atan2(dirx, dirz), n); spawn = { x: x + dirx * 5.5, z: z + dirz * 5.5, yaw: Math.atan2(-dirx, -dirz) }; exit = new THREE.Vector3(x, 0, z); };
  const scatter = (list, count, avoidNear = 7) => { // props on free spots away from the door
    let k = 0, tries = 0; while (k < count && tries++ < count * 8) {
      const p = pick(spots), kind = pick(list); if (!P[kind]) continue; const s = SV_PROP_SIZE[kind] || 3;
      const x = p.x + (r() - 0.5) * Math.max(0, (st.cell || 10) - s - 2), z = p.z + (r() - 0.5) * Math.max(0, (st.cell || 10) - s - 2);
      if (exit && Math.hypot(x - exit.x, z - exit.z) < avoidNear + s) continue; if (!svFree(B, x, z, s * 0.75 + 1)) continue;
      if (kind === 'pillar' || kind === 'pipe') P[kind](x, z, Hc); else if (kind === 'shelf') P.shelf(x, z, Math.min(7, Hc - 1)); else P[kind](x, z); k++;
    }
  };
  const props = (sp.props || []).filter(p => P[p]);
  const lowCeil = H > 0 && H < 6.6;
  if (lowCeil) { eyeFn = () => Math.max(1.1, H * 0.62); slowFn = () => H < 4 ? 0.45 : 0.7; }

  if (a === 'rooms' || a === 'corridor' || a === 'pool') {
    const corridor = a === 'corridor';
    const cell = corridor ? SV.fit(sp.w, 3.5, 14, 5) + 0.5 : SV.fit(sp.room || sp.c, 8, 44, 16);
    const span = SV.fit(Math.max(sp.fw || 0, sp.fd || 0) || null, corridor ? 80 : 90, corridor ? 220 : 320, corridor ? 150 : 200);
    const nx = clamp(Math.round(span / cell), 4, corridor ? 34 : 14), nz = nx;
    const g = svEdgeGrid(B, r, nx, nz, cell, sp.wh || Hc, wallM, { corridor, loops: sp.loops ?? 0.12, wallP: sp.wallP ?? 0.6, door: sp.door || (a === 'pool' ? 6 : 3.2), thick: corridor ? SV.fit(sp.thick, 0.4, 2, 0.6) : 0.4, openAll: !!sp.open });
    st.cell = cell; spots = g.spots; bounds = [g.x1 + 1, g.x2 - 1, g.z1 + 1, g.z2 - 1];
    B.floor(g.x1, g.x2, g.z1, g.z2, floorM, 0, floorKind === 'tile' ? 4 : 6);
    if (H) B.ceiling(g.x1, g.x2, g.z1, g.z2, ceilM, H, ceilKind === 'tiles' ? 2 : 6);
    const L = svLights(G, B, sp, g.x1, g.x2, g.z1, g.z2, Hc, Object.assign({}, lightOpts, corridor ? { spacing: Math.max(cell * 2, lightOpts.spacing) } : {})); fixtures = L.fx; flicker = L.fl;
    placeExit(g.ox + ((nx / 2) | 0) * cell + cell / 2, g.z2 - 0.35, 0, -1);
    if (a === 'pool' || sp.wet) {
      const wm = svMat(n, 'water', 'water', sp.wcol || '#4aa0a8');
      if (sp.wet || floorKind === 'water') { const wg = new THREE.PlaneGeometry(g.x2 - g.x1, g.z2 - g.z1).rotateX(-Math.PI / 2); setUV(wg, (g.x2 - g.x1) / 12, (g.z2 - g.z1) / 12); wg.translate(0, sp.depth || 0.35, 0); st.water = B.mesh(wg, wm); slowFn = () => 0.72; }
      if (a === 'pool') { const coping = mat({ color: 0xe8e6de, roughness: 0.3 }); for (const p of spots) { if (r() > (sp.poolP ?? 0.45) || Math.hypot(p.x - exit.x, p.z - exit.z) < cell * 1.2) continue; const pw = cell * rand(0.35, 0.6), pd = cell * rand(0.35, 0.6); const w2 = new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2); w2.translate(p.x, 0.04, p.z); B.mesh(w2, svMat(n, 'deep', 'water', sp.dcol || '#2a7a88')); B.box(p.x, 0, p.z - pd / 2, pw + 0.8, 0.25, 0.4, coping, { collide: false }); B.box(p.x, 0, p.z + pd / 2, pw + 0.8, 0.25, 0.4, coping, { collide: false }); B.box(p.x - pw / 2, 0, p.z, 0.4, 0.25, pd, coping, { collide: false }); B.box(p.x + pw / 2, 0, p.z, 0.4, 0.25, pd, coping, { collide: false }); B.col.push([p.x - pw / 2, p.x + pw / 2, p.z - pd / 2, p.z + pd / 2]); } }
    }
    if (sp.per) for (const p of spots) { if (Math.hypot(p.x - exit.x, p.z - exit.z) < cell * 0.6) continue; sp.per.forEach((k, i) => { if (!P[k]) return; const a2 = i / sp.per.length * Math.PI * 2 + 0.6, d = i ? cell * 0.28 : 0, x = p.x + Math.cos(a2) * d, z = p.z + Math.sin(a2) * d; if (svFree(B, x, z, (SV_PROP_SIZE[k] || 3) * 0.6)) (k === 'shelf' ? P.shelf(x, z, Math.min(7, Hc - 1)) : k === 'pillar' ? P.pillar(x, z, Hc) : P[k](x, z)); }); }
    scatter(props.length ? props : (corridor ? ['pipe', 'box'] : ['chair', 'plant']), sp.nprops ?? (corridor ? 25 : 40));
    fogFar = Math.max(60, cell * 6);
  } else if (a === 'hall') {
    const W = SV.fit(sp.w, 4, 48, 7), Lh = SV.fit(sp.len || sp.fd, 220, 900, 420), dsp = SV.fit(sp.dsp, 8, 60, 12);
    st.cell = W; B.floor(-W / 2, W / 2, -Lh, 6, floorM, 0, 4); if (H) B.ceiling(-W / 2, W / 2, -Lh, 6, ceilM, Hc, 2);
    const doors = [], tw = sp.tracks ? 14 : 0;
    if (tw) { const bed = mat({ map: solidNoiseTexture('svbed', '#2a2622', 0.45), roughness: 1 }), rail = mat({ color: 0x8a8070, metalness: 0.8, roughness: 0.4 }), edge = mat({ color: 0xd8c040, roughness: 0.6 });
      for (const s of [-1, 1]) { const x1 = s < 0 ? -W / 2 - tw : W / 2, x2 = s < 0 ? -W / 2 : W / 2 + tw; B.floor(x1, x2, -Lh, 6, bed, -0.02, 6); if (H) B.ceiling(x1, x2, -Lh, 6, ceilM, Hc, 2); for (const rx of [-2.4, 2.4]) B.box(s * (W / 2 + tw / 2) + rx, 0, (6 - Lh) / 2, 0.25, 0.4, Lh + 6, rail, { collide: false }); B.box(s * (W / 2 - 1), 0, (6 - Lh) / 2, 2, 0.04, Lh + 6, edge, { collide: false }); B.col.push([x1, x2, -Lh, 6]); B.box(s * (W / 2 + tw + 0.2), 0, (6 - Lh) / 2, 0.4, Hc, Lh + 6, wallM); }
      for (const s of [-1, 1]) for (let z = -6; z > -Lh; z -= 15) B.box(s * (W / 2 + 0.5), 0, z, 0.6, Hc, 0.6, pal.metal); }
    for (const s of (tw ? [] : [-1, 1])) {
      const gz = []; for (let z = -dsp; z > -Lh + dsp; z -= dsp) { const open = r() < (sp.sideP ?? 0.22); doors.push({ s, z, open }); if (open) gz.push(z); }
      const gh = (sp.gap || 3.2) / 2, ly = Math.min(Hc - 0.5, sp.gapH || 7.2); let cur = 6; for (const z of gz) { const top = z + gh, bot = z - gh; if (cur > top) B.box(s * (W / 2 + 0.2), 0, (cur + top) / 2, 0.4, Hc, cur - top, wallM); B.box(s * (W / 2 + 0.2), ly, z, 0.4, Hc - ly, gh * 2, wallM, { collide: false }); cur = bot; }
      if (cur > -Lh) B.box(s * (W / 2 + 0.2), 0, (cur - Lh) / 2, 0.4, Hc, cur + Lh, wallM);
    }
    B.box(0, 0, 6.2, W + 0.8 + tw * 2, Hc, 0.4, wallM); B.box(0, 0, -Lh - 0.2, W + 0.8 + tw * 2, Hc, 0.4, wallM);
    const room = SV.fit(sp.room, 8, 40, 11);
    for (const d of doors) {
      if (!d.open) { const gw = sp.closed === 'grille' ? (sp.gap || 3.2) : 3, gy = sp.closed === 'grille' ? Math.min(Hc - 0.5, sp.gapH || 7.2) : 7; const dm = new THREE.Mesh(new THREE.BoxGeometry(0.12, gy, gw), sp.closed === 'grille' ? pal.metal : pal.door); dm.position.set(d.s * (W / 2 - 0.05), gy / 2, d.z); G.add(dm); B.interact(dm, 'Try the door', () => { SFX.locked(); say('', pick(['Locked.', 'It doesn’t open.', 'Locked. Something on the other side goes quiet.']), 2.2); }, 6); continue; }
      const cx = d.s * (W / 2 + room / 2 + 0.4), x1 = cx - room / 2, x2 = cx + room / 2, z1 = d.z - room / 2, z2 = d.z + room / 2;
      B.floor(x1, x2, z1, z2, floorM, 0, 4); B.ceiling(x1, x2, z1, z2, ceilM, Hc, 2);
      B.box(cx, 0, z1 - 0.2, room + 0.4, Hc, 0.4, wallM); B.box(cx, 0, z2 + 0.2, room + 0.4, Hc, 0.4, wallM); B.box(cx + d.s * (room / 2 + 0.2), 0, d.z, 0.4, Hc, room, wallM);
      spots.push(new THREE.Vector3(cx, 0, d.z)); fixtures.push({ x: cx, y: Hc - 0.8, z: d.z, on: 1 }); B.mesh(new THREE.BoxGeometry(2, 0.08, 2), glow(lightCol, 1.6), cx, Hc - 0.06, d.z);
    }
    for (let z = -6; z > -Lh; z -= 14) spots.push(new THREE.Vector3(0, 0, z));
    if (sp.line) { const ls2 = sp.lsp || 13, off = sp.loff ?? 1.6; let i = 0; for (let z = -8; z > -Lh + 6; z -= ls2) { const k = sp.line[i++ % sp.line.length]; if (!P[k]) continue; for (const sd of (sp.lside === 2 ? [-1, 1] : [sp.lside ? 1 : -1])) if (svFree(B, sd * (W / 2 - off), z, 0.5)) P[k](sd * (W / 2 - off), z); } }
    const L = svLights(G, B, sp, -0.1, 0.1, -Lh, 6, Hc, Object.assign({}, lightOpts, { spacing: Math.max(10, lightOpts.spacing) })); fixtures = fixtures.concat(L.fx); flicker = L.fl;
    placeExit(0, 5.8, 0, -1); bounds = [-W / 2 - room - 1, W / 2 + room + 1, -Lh + 1, 6];
    // the far end folds back to the start (a little different each time)
    st.loops = 0; ticks.push(() => { if (player.pos.z < -Lh + 12) { player.pos.z += Lh - 30; st.loops++; D.spike = 0.12; SFX.glitch(0.15, 0.2); if (st.loops === 1) say('', 'The corridor is the same corridor. You have walked it before.', 4); } });
    const roomProps = props.length ? props : ['bed', 'chair', 'table'];
    for (const p of spots) if (Math.abs(p.x) > W) { const k = pick(roomProps); if (P[k] && svFree(B, p.x, p.z, 2)) (k === 'shelf' ? P.shelf(p.x, p.z, 6) : P[k](p.x, p.z)); }
    fogFar = 160;
  } else if (a === 'plain' || a === 'out' || a === 'void') {
    const R = SV.fit(Math.max(sp.fw || 0, sp.fd || 0) / 2 || null, 90, a === 'void' ? 500 : 700, out ? 400 : 300);
    const fl = new THREE.PlaneGeometry(2 * R, 2 * R).rotateX(-Math.PI / 2); setUV(fl, R / (floorKind === 'tile' || floorKind === 'checker' ? 4 : 6), R / (floorKind === 'tile' || floorKind === 'checker' ? 4 : 6)); B.mesh(fl, floorM);
    if (sp.wet) { const wg = new THREE.PlaneGeometry(2 * R, 2 * R).rotateX(-Math.PI / 2); setUV(wg, R / 6, R / 6); wg.translate(0, sp.depth || 0.35, 0); st.water = B.mesh(wg, svMat(n, 'water', 'water', sp.wcol || '#4a7a80')); slowFn = () => 0.72; }
    if (H) { const cl = new THREE.PlaneGeometry(2 * R, 2 * R).rotateX(Math.PI / 2); setUV(cl, R / 2, R / 2); cl.translate(0, H, 0); B.mesh(cl, ceilM); }
    st.cell = 30; for (let x = -R + 25; x < R; x += 50) for (let z = -R + 25; z < R; z += 50) spots.push(new THREE.Vector3(x + (r() - 0.5) * 20, 0, z + (r() - 0.5) * 20));
    bounds = [-R + 5, R - 5, -R + 5, R - 5];
    const pg = sp.grid || (props.includes('pillar') ? 40 : 0);
    if (pg && a !== 'out') { const pm = svMat(n, 'p', sp.pm || wallKind, sp.pc || sp.wc); const ph = H || 30, pw = sp.pw || 2.5, pos = []; const g = Math.max(pg, 8); for (let x = -R + g; x < R; x += g) for (let z = -R + g; z < R; z += g) if (Math.abs(x) > 4 || Math.abs(z - 2) > 8) pos.push(new THREE.Vector3(x, ph / 2, z)); if (pos.length < 4000) { instanced(G, worldBoxGeo(pw, ph, pw, 4), pm, pos); collideFn = (p, rr) => { const gx = Math.round((p.x + R) / g) * g - R, gz = Math.round((p.z + R) / g) * g - R; if (Math.abs(gx) < R && Math.abs(gz) < R && (Math.abs(gx) > 4 || Math.abs(gz - 2) > 8)) pushBox(p, rr, [gx - pw / 2, gx + pw / 2, gz - pw / 2, gz + pw / 2]); }; } }
    if (sp.pools) { const coping = mat({ color: 0xe8e6de, roughness: 0.3 }); for (let i = 0; i < sp.pools; i++) { const pw = sp.pw || 40, pd = sp.pd || 60, x = i === 0 ? 0 : rand(-R * 0.5, R * 0.5), z = i === 0 ? -pd / 2 - 20 : rand(-R * 0.6, -20); if (!svFree(B, x, z, Math.max(pw, pd) / 2)) continue; const w2 = new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2); w2.translate(x, sp.drained ? -0.01 : 0.04, z); B.mesh(w2, sp.drained ? svMat(n, 'dry', 'tile', '#8ab0c0') : sp.ice ? mat({ color: 0xdfeef4, roughness: 0.15, envMap: ENV, envMapIntensity: 0.6 }) : svMat(n, 'deep', 'water', sp.dcol || '#2a8aa0')); for (const [bx, bz, bw, bd] of [[x, z - pd / 2, pw + 1.6, 0.8], [x, z + pd / 2, pw + 1.6, 0.8], [x - pw / 2, z, 0.8, pd], [x + pw / 2, z, 0.8, pd]]) B.box(bx, 0, bz, bw, 0.25, bd, coping, { collide: false }); if (!sp.ice) B.col.push([x - pw / 2, x + pw / 2, z - pd / 2, z + pd / 2]); } }
    if (out) {
      const L = props.includes('lamp') || /lamp|street ?light|pole|sodium|floodlight|light tower/.test(txt) ? 1 : 0;
      if (L) { const s = SV.fit(sp.ls || sp.every, 30, 120, 60); for (let x = -R + s; x < R; x += s) for (let z = -R + s; z < R; z += s) { if (Math.hypot(x, z) < 8) continue; P.lamp(x, z); fixtures.push({ x: x + 1, y: 14, z, on: 1, flick: r() < 0.05, ph: r() * 9 }); } G.add(new THREE.Mesh(mergeGeometries(fixtures.map(f => new THREE.BoxGeometry(2, 0.2, 0.8).translate(f.x, 15.6, f.z))), glow(lightCol, 3))); }
      if (/building|store|school|mall|house|motel|warehouse|factory|stadium|church|office|hotel|station|hospital/.test(txt)) { const bm = svMat(n, 'bld', sp.bm || 'concrete', sp.bc || '#7a776f'); const win = glow(lightCol, sp.night ? 0.8 : 0.15); for (let i = 0; i < 10; i++) { const a2 = i / 10 * Math.PI * 2 + r() * 0.3, d = R * rand(0.55, 0.85), x = Math.sin(a2) * d, z = Math.cos(a2) * d, w = rand(40, 120), hh = rand(20, 60); B.box(x, 0, z, w, hh, w * 0.6, bm); for (let k = 0; k < 6; k++) { const wy = rand(5, hh - 5); B.mesh(new THREE.PlaneGeometry(4, 3), win, x + rand(-w / 2 + 3, w / 2 - 3), wy, z + (z > 0 ? -w * 0.3 - 0.05 : w * 0.3 + 0.05)).rotation.y = z > 0 ? Math.PI : 0; } } }
      if (/parking|lot\b|cars?\b/.test(txt) && /parking|lot|car|vehicle/.test(T[0].toLowerCase() + NAMES[n - 1].toLowerCase())) { const pm = mat({ color: 0xd8d4c0 }); for (let x = -R * 0.5; x < R * 0.5; x += 10) for (const z of [-60, -40, 40, 60, -120, -100, 100, 120]) { B.box(x, 0.01, z, 0.4, 0.02, 18, pm, { collide: false }); if (r() < (sp.carP ?? 0.25)) P.car(x + 5, z); } }
      if (/road|highway|interstate|street|lane/.test(NAMES[n - 1].toLowerCase() + T[0].toLowerCase())) { const rm = mat({ map: canvasTex('svroad' + n, 512, 128, (x, w, h) => { x.fillStyle = '#262628'; x.fillRect(0, 0, w, h); noiseFill(x, w, h, 0.3); x.fillStyle = '#c8a832'; x.fillRect(0, h / 2 - 3, w * 0.55, 6); x.fillStyle = '#ddd'; x.fillRect(0, 6, w, 4); x.fillRect(0, h - 10, w, 4); }), roughness: 0.5, envMap: ENV, envMapIntensity: 0.3 }); const rg = new THREE.PlaneGeometry(2 * R, 30).rotateX(-Math.PI / 2).rotateY(Math.PI / 2); setUV(rg, R / 20, 1); rg.translate(0, 0.03, 0); B.mesh(rg, rm); }
      if (/tree|forest|woods|orchard|park|pine/.test(txt)) for (let i = 0; i < 60; i++) { const p = pick(spots); const x = p.x + rand(-20, 20), z = p.z + rand(-20, 20); if (Math.hypot(x, z) > 20 && svFree(B, x, z, 3)) P.tree(x, z); }
      if (sp.rain) { st.rain = rainField(G, 1800, 70, 40); ticks.push(dt => st.rain(dt)); }
      if (sp.snow) { const tick = dust(G, [-80, 80, 0, 40, -80, 80], 900, 0xffffff, 0.18, 0.8); ticks.push((dt, t) => { tick(dt * 6, t); }); }
      if (H) { /* canopy or roof over part of it */ }
    }
    if (a === 'void') {
      const fm2 = [pal.door, pal.white, pal.acc, pal.acc2, wallM];
      for (let i = 0; i < 40; i++) { const p = pick(spots); const x = p.x + rand(-15, 15), z = p.z + rand(-15, 15); if (Math.hypot(x, z) < 12 || !svFree(B, x, z, 3)) continue; const k = r(); const fy = k < 0.3 ? rand(4, 40) : 0; if (k < 0.25) { P.door(x, z); } else if (k < 0.45) { for (let s2 = 0; s2 < 8; s2++) B.box(x, s2 * 0.7, z + s2 * 1, 4, 0.7, 1, pal.white, { collide: s2 === 0 }); } else if (k < 0.7) B.box(x, fy, z, rand(2, 8), rand(2, 10), rand(2, 8), pick(fm2), { collide: fy === 0 }); else { const g = new THREE.TorusGeometry(rand(3, 6), 0.5, 8, 24, Math.PI); g.translate(x, 0, z); svGeo(B, g, pick(fm2)); } }
    }
    if (!out) { const L = svLights(G, B, sp, -R, R, -R, R, Hc, Object.assign({}, lightOpts, { spacing: Math.max(16, lightOpts.spacing) })); fixtures = fixtures.concat(L.fx); flicker = L.fl; }
    placeExit(0, 6, 0, -1); B.box(0, 0, 6.6, 6, 8, 0.6, wallM);
    if (out && !H) { B.box(0, 7.6, 6.6, 6, 0.6, 0.6, wallM, { collide: false }); }
    if (sp.per) for (const p of spots) sp.per.forEach((k, i) => { if (!P[k]) return; const x = p.x + i * 7 - sp.per.length * 3.5, z = p.z; if (Math.hypot(x, z - 6) > 14 && svFree(B, x, z, (SV_PROP_SIZE[k] || 3) * 0.6)) (k === 'pillar' ? P.pillar(x, z, Hc) : P[k](x, z)); });
    scatter(props.length ? props : (out ? ['bench', 'bin'] : ['chair']), sp.nprops ?? (a === 'void' ? 0 : 50), 10);
    fogFar = sp.fog ? SV.fit(sp.fog, 60, 900, 300) : out ? 380 : 260;
  } else if (a === 'aisle' || a === 'seats') {
    const Wd = SV.fit(sp.fw, 60, 300, 140), Dp = SV.fit(sp.fd, 70, 360, 180), x1 = -Wd / 2, x2 = Wd / 2, z1 = -Dp, z2 = 6;
    B.floor(x1, x2, z1, z2, floorM, 0, 6); if (H) B.ceiling(x1, x2, z1, z2, ceilM, Hc, ceilKind === 'tiles' ? 2 : 6);
    for (const [x, z, w, d] of [[0, z1 - 0.2, Wd + 0.8, 0.4], [0, z2 + 0.2, Wd + 0.8, 0.4], [x1 - 0.2, (z1 + z2) / 2, 0.4, z2 - z1], [x2 + 0.2, (z1 + z2) / 2, 0.4, z2 - z1]]) B.box(x, 0, z, w, Hc, d, wallM);
    st.cell = 12; bounds = [x1 + 1, x2 - 1, z1 + 1, z2 - 1];
    if (a === 'aisle') {
      const aw = SV.fit(sp.w, 4, 16, 7), sd = SV.fit(sp.sd, 2, 6, 3.5), sh = SV.fit(sp.sh, 4, Math.max(4.5, Hc - 1), Math.min(8, Hc - 1.5)), pitch = aw + sd, cross = SV.fit(sp.cross, 30, 120, 60);
      const what = sp.shelf || (/server|rack|data/.test(txt) ? 'server' : /book|library|archive|file|record|stacks/.test(txt) ? 'book' : /washer|dryer|laundr/.test(txt) ? 'washer' : /locker|storage unit/.test(txt) ? 'locker' : /pallet|warehouse|crate/.test(txt) ? 'pallet' : 'goods');
      const fillM = what === 'server' ? pal.dark : what === 'book' ? mat({ map: canvasTex('svbooks', 256, 256, (x, w, h) => { for (let i = 0; i < 32; i++) { x.fillStyle = `hsl(${rand(0, 360)},${rand(15, 45)}%,${rand(20, 45)}%)`; x.fillRect(i * 8, 0, 8, h); } noiseFill(x, w, h, 0.2); }), roughness: 0.9 }) : pal.box;
      const leds = [];
      for (let x = x1 + 8; x < x2 - 8; x += pitch) for (let z = z1 + 8; z < z2 - 14; z += cross) {
        const len = Math.min(cross - aw, z2 - 14 - z); if (len < 6) continue; const cz = z + len / 2;
        if (what === 'washer') { for (let k = 0; k < len / 3 - 1; k++) P.washer(x, z + 1.5 + k * 3); continue; }
        B.box(x, 0, cz, sd, sh, len, what === 'server' ? pal.dark : pal.metal); if (what !== 'empty') B.box(x, 0.4, cz, sd + 0.1, sh - 0.8, len - 0.4, fillM, { collide: false }); else for (let k = 1; k < sh / 2.5; k++) B.box(x, k * 2.5, cz, sd + 0.1, 0.12, len - 0.4, pal.metal, { collide: false });
        if (what === 'server') for (let k = 0; k < len / 2; k++) leds.push(new THREE.Vector3(x + (r() < 0.5 ? -1 : 1) * (sd / 2 + 0.06), rand(1, sh - 1), z + k * 2 + 1));
        spots.push(new THREE.Vector3(x + pitch / 2, 0, cz));
      }
      if (leds.length) instanced(G, new THREE.BoxGeometry(0.06, 0.08, 0.08), glow(0x40ff80, 3), leds.slice(0, 3000));
      for (let x = x1 + 8 + pitch / 2; x < x2; x += pitch) spots.push(new THREE.Vector3(x, 0, z2 - 10));
      const L = svLights(G, B, sp, x1, x2, z1, z2, Hc, Object.assign({}, lightOpts, { spacing: Math.max(pitch, lightOpts.spacing) })); fixtures = L.fx; flicker = L.fl;
    } else {
      const style = sp.seat || (/pew|chapel|church/.test(txt) ? 'pew' : /bleacher|grandstand|stadium/.test(txt) ? 'bleacher' : /theater|theatre|cinema|auditorium|lecture/.test(txt) ? 'theater' : 'chair');
      const front = sp.front || (/screen|cinema|movie|projector/.test(txt) ? 'screen' : /stage|auditorium|theater|theatre/.test(txt) ? 'stage' : /altar|chapel|church|pulpit/.test(txt) ? 'altar' : /window|gate|runway|tarmac/.test(txt) ? 'window' : /desk|counter|reception|bench\b|judge/.test(txt) ? 'desk' : 'tv');
      const fz = z1 + 6;
      if (front === 'screen') { B.mesh(new THREE.PlaneGeometry(Wd * 0.7, Math.min(Hc - 4, Wd * 0.3)), glow(0xdfe8ff, 0.9 * bright + 0.2), 0, Math.min(Hc - 4, Wd * 0.3) / 2 + 3, z1 + 0.3); }
      else if (front === 'stage') { P.stage(0, fz + 4); B.box(0, 3, z1 + 0.5, Wd * 0.6, Hc - 3, 0.5, mat({ color: sp.curtain || 0x6a1a1a, roughness: 1 }), { collide: false }); }
      else if (front === 'altar') { B.box(0, 0, fz + 2, 12, 3.5, 4, pal.white); B.box(0, 0, fz - 3, 30, 1, 10, pal.wood); }
      else if (front === 'window') { B.mesh(new THREE.PlaneGeometry(Wd * 0.9, Hc - 3), glow(sp.night ? 0x1a2030 : 0xb8c8d8, sp.night ? 0.4 : 1), 0, (Hc - 3) / 2 + 1.5, z1 + 0.3); }
      else if (front === 'desk') P.counter(0, fz + 2);
      else { P.tv(0, fz); }
      const rowP = style === 'pew' ? 6 : style === 'bleacher' ? 3.2 : 4, seatW = style === 'theater' ? 2 : 2.2, aisleW = SV.fit(sp.w, 4, 12, 5);
      const seatM = mat({ color: sp.seatc || acc, roughness: 0.8 });
      const seats = [];
      for (let z = fz + 16; z < z2 - 12; z += rowP) {
        const lift = style === 'bleacher' ? (z - fz - 16) / rowP * 1.3 : 0;
        if (style === 'pew') { for (const sx of [-1, 1]) { const w = Wd / 2 - aisleW / 2 - 4; B.box(sx * (aisleW / 2 + w / 2), 1.5, z, w, 0.3, 1.8, pal.wood, { collide: true }); B.box(sx * (aisleW / 2 + w / 2), 1.8, z + 0.9, w, 2, 0.25, pal.wood, { collide: false }); } continue; }
        for (let x = x1 + 4; x < x2 - 4; x += seatW) { if (Math.abs(x) < aisleW / 2 || (Wd > 120 && Math.abs(Math.abs(x) - Wd / 4) < aisleW / 2)) continue; seats.push(new THREE.Vector3(x, lift, z)); }
        if (style === 'bleacher') B.box(0, 0, z + 1, Wd - 8, lift + 1.4, 1.6, pal.metal, { collide: false });
        B.col.push([x1 + 4, -aisleW / 2, z - 0.9, z + 0.9]); B.col.push([aisleW / 2, x2 - 4, z - 0.9, z + 0.9]);
      }
      const seatGeo = mergeGeometries([new THREE.BoxGeometry(1.8, 0.35, 1.7).translate(0, 1.5, 0), new THREE.BoxGeometry(1.8, 2, 0.25).translate(0, 2.5, 0.85), new THREE.BoxGeometry(0.2, 1.4, 0.2).translate(0, 0.7, 0)]);
      if (seats.length) instanced(G, seatGeo, seatM, seats.slice(0, 4000));
      for (let z = fz + 16; z < z2 - 12; z += rowP * 4) spots.push(new THREE.Vector3(0, 0, z));
      for (let z = fz + 16; z < z2 - 12; z += 24) { spots.push(new THREE.Vector3(x1 + 2.5, 0, z)); spots.push(new THREE.Vector3(x2 - 2.5, 0, z)); }
      spots.push(new THREE.Vector3(0, 0, fz + 10));
      const L = svLights(G, B, sp, x1, x2, z1, z2, Hc, Object.assign({}, lightOpts, { spacing: Math.max(14, lightOpts.spacing) })); fixtures = L.fx; flicker = L.fl;
    }
    placeExit(0, z2 - 0.35, 0, -1);
    scatter(props.filter(p => !['shelf', 'chair'].includes(p)), 10, 9);
    fogFar = 220;
  } else if (a === 'car') {
    const W = SV.fit(sp.w, 7, 14, 9.5), Lc = SV.fit(sp.len, 40, 90, 70), cars = 6, Lt = Lc * cars, ch = SV.fit(H, 6.5, 10, 7.5);
    B.floor(-W / 2, W / 2, -Lt, 6, floorM, 0, 4); B.ceiling(-W / 2, W / 2, -Lt, 6, ceilM, ch, 2);
    const winTex = canvasTex('svwin' + n, 256, 128, (x, w, h) => { x.fillStyle = sp.night ? '#05070a' : '#6a7a88'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = sp.night ? 'rgba(255,200,120,0.8)' : 'rgba(255,255,255,0.3)'; x.fillRect(rand(0, w), rand(0, h), rand(2, 20), 3); } });
    winTex.wrapS = THREE.RepeatWrapping; const winM = new THREE.MeshBasicMaterial({ map: winTex }); st.winTex = winTex;
    for (const s of [-1, 1]) { B.box(s * (W / 2 + 0.2), 0, (6 - Lt) / 2, 0.4, 3, Lt + 6, wallM); B.box(s * (W / 2 + 0.2), 6, (6 - Lt) / 2, 0.4, ch - 6, Lt + 6, wallM, { collide: false }); const wg = new THREE.PlaneGeometry(Lt + 6, 3).rotateY(s * -Math.PI / 2); wg.translate(s * (W / 2 - 0.02), 4.5, (6 - Lt) / 2); setUV(wg, (Lt + 6) / 40, 1); G.add(new THREE.Mesh(wg, winM)); }
    B.box(0, 0, 6.2, W + 0.8, ch, 0.4, wallM); B.box(0, 0, -Lt - 0.2, W + 0.8, ch, 0.4, wallM);
    const seatM = mat({ color: sp.seatc || acc, roughness: 0.85 }), seats = [];
    const rows = /airplane|aircraft|cabin|coach|bus/.test(txt);
    for (let c = 0; c < cars; c++) { const zc = -c * Lc; B.box(-W / 2 + 0.6, 0, zc - Lc + 0.2, W / 2 - 2, ch, 0.4, wallM); B.box(W / 2 - 0.6, 0, zc - Lc + 0.2, W / 2 - 2, ch, 0.4, wallM); B.box(0, 7, zc - Lc + 0.2, 4, ch - 7, 0.4, wallM, { collide: false });
      for (let z = zc - 6; z > zc - Lc + 5; z -= rows ? 3 : 2.4) for (const s of [-1, 1]) if (rows) { for (let k = 0; k < 2; k++) seats.push(new THREE.Vector3(s * (2.2 + k * 1.9), 0, z)); } else seats.push(new THREE.Vector3(s * (W / 2 - 1.1), 0, z));
      spots.push(new THREE.Vector3(0, 0, zc - Lc / 2)); fixtures.push({ x: 0, y: ch - 0.6, z: zc - Lc / 2, on: 1, flick: r() < 0.2, ph: r() * 9 });
    }
    if (rows) for (const s of [-1, 1]) B.col.push([s < 0 ? -W / 2 : 1.3, s < 0 ? -1.3 : W / 2, -Lt, -2]); else for (const s of [-1, 1]) B.col.push([s < 0 ? -W / 2 : W / 2 - 2, s < 0 ? -W / 2 + 2 : W / 2, -Lt, -2]);
    instanced(G, mergeGeometries([new THREE.BoxGeometry(1.8, 0.4, 1.8).translate(0, 1.4, 0), new THREE.BoxGeometry(1.8, 2.4, 0.3).translate(0, 2.6, 0.9)]), seatM, seats);
    G.add(new THREE.Mesh(mergeGeometries(fixtures.map(f => new THREE.BoxGeometry(1, 0.06, Lc * 0.8).translate(0, ch - 0.04, f.z))), glow(lightCol, 1.6)));
    placeExit(0, 5.8, 0, -1); bounds = [-W / 2 + 0.8, W / 2 - 0.8, -Lt + 1, 6];
    ticks.push((dt, t) => { st.winTex.offset.x += dt * (sp.speed ?? 0.6); D.roll = Math.sin(t * 0.7) * 0.004; if (player.pos.z < -Lt + 8) { player.pos.z += Lc * 4; D.spike = 0.08; } });
    fogFar = 140;
  } else if (a === 'stair') {
    // a stairwell that goes on: a spiral of flights around an open well; every lap is one floor, and the floors repeat
    const ri = SV.fit(sp.well, 2, 12, 4), ro = ri + SV.fit(sp.w, 3.5, 10, 4.5), Hf = SV.fit(sp.fh || H, 8, 16, 11), steps = 48, down = sp.up ? -1 : 1;
    st.cell = 4; const stepM = svMat(n, 's', sp.fm || 'concrete', sp.fc), railM = pal.metal;
    const stepG = [], railG = [];
    for (let k = -5; k <= 5; k++) for (let i = 0; i < steps; i++) {
      const a0 = i / steps * Math.PI * 2, y = k * Hf - down * i / steps * Hf, rm = (ri + ro) / 2, len = rm * Math.PI * 2 / steps + 0.05;
      const g = new THREE.BoxGeometry(ro - ri, 0.4, len); g.translate(rm, y - 0.2, 0); g.rotateY(-a0); stepG.push(g);
      if (i % 3 === 0) { const p = new THREE.BoxGeometry(0.12, 3.2, 0.12); p.translate(ri + 0.1, y + 1.6, 0); p.rotateY(-a0); railG.push(p); }
    }
    G.add(new THREE.Mesh(mergeGeometries(stepG), stepM)); G.add(new THREE.Mesh(mergeGeometries(railG), railM));
    const wallG = new THREE.CylinderGeometry(ro + 0.2, ro + 0.2, Hf * 11, 40, 1, true); wallG.translate(0, 0, 0); const wm2 = wallM.clone(); wm2.side = THREE.BackSide; G.add(new THREE.Mesh(wallG, wm2));
    const bulbs = []; for (let k = -5; k <= 5; k++) for (let i = 0; i < 4; i++) { const a0 = i / 4 * Math.PI * 2 + 0.4; bulbs.push(new THREE.Vector3(Math.cos(a0) * (ro - 0.3), k * Hf - down * (a0 / (Math.PI * 2)) * Hf + 8, Math.sin(a0) * (ro - 0.3))); }
    instanced(G, new THREE.SphereGeometry(0.25, 8, 6), glow(lightCol, 3), bulbs);
    const lights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(lightCol, 0, 34, 1.5); G.add(l); return l; });
    const signs = []; const signTex = (f) => textTexture([`FLOOR ${f}`], { w: 256, h: 96, bg: sp.signbg || '#d8c040', fg: '#1a1a1a', font: '"Archivo Narrow", sans-serif', sizes: [60], border: false });
    st.floor = sp.floor0 ?? (sp.up ? 1 : 12); st.ang = 0; st.y = 0;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshStandardMaterial({ map: signTex(st.floor), roughness: 0.6 })); sign.position.set(ro - 0.1, 6, -2.6); sign.rotation.y = -Math.PI / 2; G.add(sign);
    exitDoor(B, ro - 0.2, 0, -Math.PI / 2, n); B.col.length = Math.max(0, B.col.length - 1); // the door sits in the curved wall
    spawn = { x: (ri + ro) / 2, z: 3.5, yaw: down > 0 ? Math.PI : 0 }; exit = new THREE.Vector3(ro, 0, 0);
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * Math.PI * 2; spots.push(new THREE.Vector3(Math.cos(a0) * (ri + ro) / 2, 0, -Math.sin(a0) * (ri + ro) / 2)); }
    collideFn = (p, rr) => { const d = Math.hypot(p.x, p.z) || 1e-6; if (d < ri + rr) { p.x *= (ri + rr) / d; p.z *= (ri + rr) / d; } if (d > ro - rr) { p.x *= (ro - rr) / d; p.z *= (ro - rr) / d; } };
    let lastA = Math.atan2(spawn.z, spawn.x); st.ang = lastA;
    ticks.push(() => {
      const ang = Math.atan2(player.pos.z, player.pos.x); let da = ang - lastA; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; lastA = ang; st.ang += da;
      st.y = -down * st.ang / (Math.PI * 2) * Hf;
      if (st.y < -Hf) { st.ang -= Math.PI * 2 * down; st.y += Hf; st.floor += sp.up ? 1 : -1; sign.material.map = signTex(st.floor); D.spike = 0.05; if (++st.laps === 3) say('', 'You have gone down three floors. The sign says the same number it said before.', 4); }
      else if (st.y > Hf * 0.02 && st.ang * down < 0) { st.ang += Math.PI * 2 * down; st.y -= Hf; st.floor += sp.up ? -1 : 1; sign.material.map = signTex(st.floor); }
      const near = bulbs.slice().sort((p, q) => (Math.abs(p.y - st.y - 6) + p.distanceTo(TMP.set(player.pos.x, p.y, player.pos.z)) * 0.3) - (Math.abs(q.y - st.y - 6) + q.distanceTo(TMP.set(player.pos.x, q.y, player.pos.z)) * 0.3));
      lights.forEach((l, i) => { l.position.copy(near[i]); l.intensity = 28 * bright + 6; });
    });
    st.laps = 0; eyeFn = () => 5.4 + st.y; fogFar = 90;
  }
  // inhabitants
  if (!spots.length) spots.push(new THREE.Vector3(0, 0, -20));
  const IN = svInhabitants(B, G, n, sp, spots, st);
  // the survey card by the door, a battery somewhere far
  const note = spots.slice().sort((p, q) => Math.hypot(p.x - spawn.x, p.z - spawn.z) - Math.hypot(q.x - spawn.x, q.z - spawn.z))[a === 'stair' ? 0 : Math.min(1, spots.length - 1)];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const nx = a === 'stair' ? spawn.x : (note.x + spawn.x) / 2, nz = a === 'stair' ? spawn.z - 2 : (note.z + spawn.z) / 2;
  addNote(B, nx, (eyeFn ? eyeFn() - 5.4 : 0) + 0.03, nz, r() * 3, `<p><b>No. ${n} · ${esc(NAMES[n - 1])}</b></p><p><b>Layout.</b> ${esc(T[0])}</p><p><b>Feel.</b> ${esc(T[1])}</p><p><b>Dimensions.</b> ${esc(T[2])}</p><p><b>Inhabitants.</b> ${esc(T[3])}</p>`, 'the survey card');
  if (a !== 'stair') { const fs = spots.slice().sort((p, q) => Math.hypot(q.x - spawn.x, q.z - spawn.z) - Math.hypot(p.x - spawn.x, p.z - spawn.z)); const bp = fs[(r() * Math.min(5, fs.length)) | 0]; if (svFree(B, bp.x, bp.z, 1)) addBattery(B, bp.x, 0.2, bp.z); }
  // light
  const hemiI = out ? (sp.night ? 0.12 + bright * 0.3 : 0.6 + bright * 1.6) : 0.12 + bright * 0.55;
  G.add(new THREE.HemisphereLight(lightCol.clone().lerp(new THREE.Color(sp.sky || 0xffffff), out ? 0.5 : 0.2), new THREE.Color(sp.fc || SV.DEF[floorKind] || '#555').multiplyScalar(0.5), hemiI));
  if (out && !sp.night) { const sun = new THREE.DirectionalLight(SV.kelvin(sp.K || 5600), 1.2 * bright); sun.position.set(80, 140, 40); G.add(sun); }
  const pool = fixtures.length ? new LightPool(G, 8, { color: lightCol, intensity: (out ? 60 : 16) * (0.35 + bright * 0.9), distance: out ? 70 : Math.max(26, Hc * 2.6), decay: 1.5 }) : null;
  const skyCol = new THREE.Color(sp.sky || (out ? (sp.night ? 0x070910 : 0xa8b4c0) : 0x000000));
  const open = out || (!H && sp.sky != null);
  const fogCol = open ? skyCol.clone() : lightCol.clone().multiplyScalar(0.12 + bright * 0.25);
  const warm = (sp.K || 4000) < 3600, cool = (sp.K || 4000) > 5200;
  const S = {
    no: n, numberCard: NUM(n), spawn, bg: open ? skyCol.getHex() : fogCol.getHex(), fog: { color: fogCol.getHex(), near: fogFar * 0.2, far: fogFar },
    exposure: (sp.exp ?? 1) * (out && !sp.night ? 1 : 1.05 + (1 - Math.min(1, bright)) * 0.25),
    fx: Object.assign({ desat: 0.25, tint: warm ? [1.06, 1, 0.84] : cool ? [0.93, 1, 1.07] : [1.02, 1, 0.95], vig: 0.65, grain: 0.08, vhs: 0.24, ca: 0.5, dark: clamp(0.45 - bright * 0.4, 0.05, 0.5) }, sp.fx || {}),
    bloom: { strength: 0.4, threshold: 0.84 }, reverb: sp.echo ? [clamp(sp.echo, 0.3, 6), 0.4] : a === 'pool' ? [3, 0.5] : out ? [0.4, 0.08] : a === 'plain' || a === 'aisle' ? [1.8, 0.3] : [1.1, 0.25],
    surface: surf, exitPos: exit, bounds, darkness: () => clamp(0.5 - Math.log10((sp.lux ?? 200) + 1) / 4, 0, 0.55), danger: () => IN.danger(), calm: sp.calm ?? 0.015,
    collide(p, rr) { if (collideFn) collideFn(p, rr); if (IN.collide) IN.collide(p, rr); },
    ambience() {
      const db = sp.db ?? 35, v = clamp((db - 20) / 60, 0.01, 0.5) * 0.12;
      if (/fluorescent|troffer|hum|buzz|ballast/.test(txt) || sp.hz) AMB.hum(sp.hz && sp.hz < 400 ? sp.hz : 120, v * 0.8);
      AMB.noise('brown', 'lowpass', out ? 260 : 160, v * 0.7);
      if (out) AMB.wind(sp.night ? 0.05 : 0.04);
      if (sp.rain) AMB.rain(0.1);
      if (a === 'pool' || sp.wet || /drip|leak|damp|wet|water/.test(txt)) AMB.random(() => SFX.drip(new THREE.Vector3(player.pos.x + rand(-15, 15), Math.min(Hc, 12), player.pos.z + rand(-15, 15)), 0.25), 2, 6);
      if (/machine|machinery|generator|compressor|engine|rumble|hvac|vent|fan|air handler/.test(txt)) AMB.drone(sp.hz && sp.hz < 80 ? sp.hz : 40, 0.07);
      if (/music|muzak|song|jingle|melody|organ|piano|chime/.test(txt)) { const mb = AMB.musicBox(undefined, rand(0.4, 0.6), new THREE.Vector3(spots[0].x, 6, spots[0].z), 0.05); }
      if (/radio|static|broadcast|tv\b|television|crt/.test(txt)) AMB.radio(0.03, new THREE.Vector3(spots[spots.length - 1].x, 4, spots[spots.length - 1].z));
      if (/clock|tick/.test(txt)) AMB.clock(0.05, spots[0].clone().setY(6));
      if (/phone|ring/.test(txt)) AMB.random(() => { for (let i = 0; i < 4; i++) setTimeout(() => SFX.musicNote(i % 2 ? 1300 : 1050, 0.04, spots[1 % spots.length].clone().setY(3)), i * 120); }, 25, 60);
      if (/announce|intercom|pa system|loudspeaker|page\b|paging/.test(txt)) AMB.random(() => SFX.voice(rand(1.5, 3), { vol: 0.18, muffled: true }), 18, 40);
      if (/footstep/.test(txt)) AMB.random(() => { const p = new THREE.Vector3(player.pos.x + rand(-30, 30), 0.5, player.pos.z + rand(-30, 30)); for (let i = 0; i < 4; i++) setTimeout(() => SFX.step(surf, p, 1), i * 500); }, 25, 60);
      if (/child|kids|laugh/.test(txt)) AMB.random(() => SFX.laugh(0.08, new THREE.Vector3(player.pos.x + rand(-40, 40), 3, player.pos.z + rand(-40, 40))), 30, 70);
      if (/wind|draft|breeze|gust/.test(txt) && !out) AMB.wind(0.04);
      if (/thunder|storm/.test(txt)) AMB.random(() => SFX.thunder(0.5), 30, 70);
      if (a === 'car') AMB.drone(30, 0.1);
      st.voiceAmb?.();
    },
    onEnter() { feel(n, T[1] || T[0]); },
    update(dt, t) {
      for (const f of flicker) { f.on = (Math.sin(t * 19 + f.ph) * Math.sin(t * 5.3 + f.ph * 2) > 0.78 || Math.random() < 0.01) ? 0.06 : 1; f.mesh.material.emissiveIntensity = 2 * f.on; }
      if (pool) pool.update(fixtures, player.pos);
      if (st.water) { const m = st.water.material; if (m.normalMap) { m.normalMap.offset.x = t * 0.01; m.normalMap.offset.y = t * 0.013; } }
      for (const k of ticks) k(dt, t); for (const k of IN.ticks) k(dt, t);
    }
  };
  if (eyeFn) Object.defineProperty(S, 'eye', { get: eyeFn });
  if (slowFn) S.slow = slowFn;
  if (out) S.noShade = false;
  return S;
};
for (const k of Object.keys(SPEC)) { const n = +k; if (!SCENES['s' + n]) SCENES['s' + n] = (B, G) => SV.build(n, B, G); }
