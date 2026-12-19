(function(){
// ---- 00_util.js
'use strict';
// ============================================================================
//  TurfWarRally (first released as World Rough Championship)
//  Produced by Jack Orville Rose Jr
//  util: math, RNG, noise, spatial hashing
// ============================================================================
const TAU = Math.PI * 2;
const G = 9.81;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapAngle = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const sgn = (x) => (x < 0 ? -1 : 1);
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
class RNG {
  constructor(seed) { this.f = mulberry32(seed >>> 0); }
  next() { return this.f(); }
  range(a, b) { if (Array.isArray(a)) { b = a[1]; a = a[0]; } return a + (b - a) * this.f(); }
  int(a, b) { return Math.floor(a + (b - a + 1) * this.f()); }
  pick(arr) { return arr[Math.floor(this.f() * arr.length)]; }
  chance(p) { return this.f() < p; }
  sign() { return this.f() < 0.5 ? -1 : 1; }
  weighted(w) {
    let s = 0; for (let i = 0; i < w.length; i++) s += w[i];
    let r = this.f() * s;
    for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
    return w.length - 1;
  }
  gauss() { const u = Math.max(1e-9, this.f()), v = this.f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }
}

// ---- 2D gradient noise -----------------------------------------------------
function grad2(h, x, y) {
  switch (h & 7) {
    case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y;
    case 4: return x; case 5: return -x; case 6: return y; default: return -y;
  }
}
class Noise2 {
  constructor(seed) {
    const r = mulberry32(seed >>> 0);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    this.perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }
  noise(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    const xf = x - X, yf = y - Y;
    const xi = X & 255, yi = Y & 255, P = this.perm;
    const aa = P[P[xi] + yi], ab = P[P[xi] + yi + 1], ba = P[P[xi + 1] + yi], bb = P[P[xi + 1] + yi + 1];
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const x1 = grad2(aa, xf, yf) + (grad2(ba, xf - 1, yf) - grad2(aa, xf, yf)) * u;
    const x2 = grad2(ab, xf, yf - 1) + (grad2(bb, xf - 1, yf - 1) - grad2(ab, xf, yf - 1)) * u;
    return (x1 + (x2 - x1) * v) * 0.85;
  }
  fbm(x, y, oct, lac = 2.03, gain = 0.5) {
    let a = 1, f = 1, s = 0, n = 0;
    for (let i = 0; i < oct; i++) { s += a * this.noise(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= gain; f *= lac; }
    return s / n;
  }
  ridged(x, y, oct) {
    let a = 1, f = 1, s = 0, n = 0;
    for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(this.noise(x * f + i * 5.7, y * f + i * 3.3)); s += a * v * v; n += a; a *= 0.5; f *= 2.1; }
    return s / n;
  }
}

// ---- spatial hash (2D) ----------------------------------------------------
class SpatialHash {
  constructor(cell) { this.cell = cell; this.map = new Map(); }
  _k(ix, iz) { return (ix + 8192) * 16384 + (iz + 8192); }
  insert(x, z, item) {
    const k = this._k(Math.floor(x / this.cell), Math.floor(z / this.cell));
    let a = this.map.get(k); if (!a) { a = []; this.map.set(k, a); } a.push(item);
  }
  insertBox(x0, z0, x1, z1, item) {
    const c = this.cell;
    const ix0 = Math.floor(Math.min(x0, x1) / c), ix1 = Math.floor(Math.max(x0, x1) / c);
    const iz0 = Math.floor(Math.min(z0, z1) / c), iz1 = Math.floor(Math.max(z0, z1) / c);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const k = this._k(ix, iz); let a = this.map.get(k); if (!a) { a = []; this.map.set(k, a); } a.push(item);
    }
  }
  query(x, z, r, cb) {
    const c = this.cell;
    const ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
    const iz0 = Math.floor((z - r) / c), iz1 = Math.floor((z + r) / c);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const a = this.map.get(this._k(ix, iz));
      if (a) for (let i = 0; i < a.length; i++) cb(a[i]);
    }
  }
}

// ---- formatting -------------------------------------------------------------
function fmtTime(t, withSign) {
  if (t == null || !isFinite(t)) return '--:--.--';
  const neg = t < 0; t = Math.abs(t);
  const m = Math.floor(t / 60), s = t - m * 60;
  const str = (m > 0 ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(2);
  return (withSign ? (neg ? '-' : '+') : (neg ? '-' : '')) + str;
}
function fmtGap(t) { return t == null ? '' : (t <= 0.0005 ? '' : '+' + fmtTime(t)); }
function fmtNum(n) { return Math.round(n).toLocaleString('en-US'); }
function escHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const r = Math.round(lerp(A[0], B[0], t)), g = Math.round(lerp(A[1], B[1], t)), bl = Math.round(lerp(A[2], B[2], t));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

// ---- 01_data_worlds.js
// ============================================================================
//  Surfaces, time-of-day, weather and the 10 worlds × 10 courses
// ============================================================================
const SURF = { TARMAC: 0, GRAVEL: 1, SNOW: 2, ICE: 3, MUD: 4, SAND: 5, GRASS: 6, DIRT: 7, ROCKY: 8, WATER: 9 };
const SURF_KEYS = ['tarmac', 'gravel', 'snow', 'ice', 'mud', 'sand', 'grass', 'dirt', 'rocky', 'water'];
// grip = base friction, B/C = tyre curve shape, crr = rolling resistance, rough = bumpiness
const SURFACES = [
  { name: 'Tarmac', grip: 1.00, B: 10.0, C: 1.45, crr: 0.015, rough: 0.00, fx: 'smoke', dust: '#d8d8d8', mark: '#1a1a1a', markA: 0.55 },
  { name: 'Gravel', grip: 0.74, B: 7.0, C: 1.30, crr: 0.030, rough: 0.25, fx: 'gravel', dust: '#c8b48c', mark: '#5a4a35', markA: 0.35 },
  { name: 'Snow', grip: 0.50, B: 6.0, C: 1.26, crr: 0.040, rough: 0.10, fx: 'snow', dust: '#ffffff', mark: '#9fb0c4', markA: 0.45 },
  { name: 'Ice', grip: 0.30, B: 8.0, C: 1.35, crr: 0.012, rough: 0.00, fx: 'ice', dust: '#e8f6ff', mark: '#b8d4ea', markA: 0.35 },
  { name: 'Mud', grip: 0.56, B: 5.5, C: 1.20, crr: 0.070, rough: 0.30, fx: 'mud', dust: '#5b4530', mark: '#2e2216', markA: 0.55 },
  { name: 'Sand', grip: 0.60, B: 5.0, C: 1.20, crr: 0.085, rough: 0.20, fx: 'sand', dust: '#e3cf9a', mark: '#a88d55', markA: 0.4 },
  { name: 'Fairway', grip: 0.64, B: 6.5, C: 1.28, crr: 0.045, rough: 0.12, fx: 'grass', dust: '#7fcf4a', mark: '#4f8a2a', markA: 0.35 },
  { name: 'Red dirt', grip: 0.71, B: 7.0, C: 1.30, crr: 0.032, rough: 0.25, fx: 'dirt', dust: '#c0643a', mark: '#7a3a1e', markA: 0.4 },
  { name: 'Rocky', grip: 0.69, B: 7.0, C: 1.30, crr: 0.040, rough: 0.60, fx: 'rocky', dust: '#bdb6a8', mark: '#6a645a', markA: 0.3 },
  { name: 'Water', grip: 0.45, B: 5.0, C: 1.2, crr: 0.06, rough: 0.2, fx: 'water', dust: '#cfe8ff', mark: '#000000', markA: 0 },
];

const TOD = {
  day:     { label: 'Midday', skyTop: '#3f86d8', horizon: '#c4dcf0', sun: '#fff2dc', sunInt: 2.7, hemiSky: '#d4e8ff', hemiGround: '#6b5a40', hemiInt: 1.15, elev: 52, fog: 1.0, night: false },
  morning: { label: 'Morning', skyTop: '#5f9be0', horizon: '#f2dcc0', sun: '#ffe0b0', sunInt: 2.2, hemiSky: '#e8e4ff', hemiGround: '#6b5a40', hemiInt: 1.0, elev: 20, fog: 0.9, night: false },
  dusk:    { label: 'Golden hour', skyTop: '#41558f', horizon: '#f6a465', sun: '#ffb26e', sunInt: 1.9, hemiSky: '#ffd4b0', hemiGround: '#5a4030', hemiInt: 0.85, elev: 8, fog: 0.85, night: false },
  night:   { label: 'Night', skyTop: '#03060f', horizon: '#131c33', sun: '#a9bcff', sunInt: 0.75, hemiSky: '#4a5c90', hemiGround: '#1c1a24', hemiInt: 0.8, elev: 35, fog: 0.7, night: true },
};
const WEATHER = {
  clear:    { label: 'Clear', grip: 1.0, tarmacGrip: 1.0, sunMul: 1.0, fogFar: 1.0, tint: null, precip: null },
  overcast: { label: 'Overcast', grip: 1.0, tarmacGrip: 1.0, sunMul: 0.45, fogFar: 0.8, tint: '#9aa4ae', precip: null },
  rain:     { label: 'Rain', grip: 0.9, tarmacGrip: 0.76, sunMul: 0.3, fogFar: 0.6, tint: '#7d8892', precip: 'rain' },
  snow:     { label: 'Snowfall', grip: 0.95, tarmacGrip: 0.85, sunMul: 0.4, fogFar: 0.55, tint: '#c9d2dc', precip: 'snow' },
  fog:      { label: 'Fog', grip: 0.97, tarmacGrip: 0.92, sunMul: 0.35, fogFar: 0.28, tint: '#c3c9cf', precip: null },
  dust:     { label: 'Dusty haze', grip: 0.98, tarmacGrip: 1.0, sunMul: 0.8, fogFar: 0.6, tint: '#d9b98a', precip: null },
};

// grade index: 0 hairpin, 1..6 pace-note grades, 7 flat kink
const GRADE_R = [[7.5, 11.5], [12, 18], [18, 27], [27, 40], [40, 58], [58, 85], [85, 140], [140, 260]];
const GRADE_SWEEP = [[150, 185], [60, 120], [40, 110], [30, 100], [25, 90], [20, 70], [15, 50], [10, 25]];
const CHAR_ADJUST = {
  mixed: [1, 1, 1, 1, 1, 1, 1, 1],
  twisty: [1.4, 1.5, 1.5, 1.2, 0.9, 0.7, 0.6, 0.5],
  fast: [0.3, 0.4, 0.6, 0.8, 1.2, 1.5, 1.6, 1.5],
  technical: [1.6, 1.6, 1.3, 1.1, 0.9, 0.6, 0.5, 0.5],
  jumps: [0.5, 0.6, 0.8, 1.0, 1.2, 1.3, 1.3, 1.2],
  hairpins: [3.0, 1.6, 1.2, 1.0, 0.8, 0.6, 0.5, 0.5],
};

// course row: [name, km, character, time of day, weather]
function C(name, km, char, tod, weather) { return { name, km, char, tod, weather }; }

const WORLDS = [
  {
    id: 'monaco', name: 'Rallye Monte Cart-lo', country: 'Monaco', flag: '🇲🇨', code: 'MON',
    blurb: 'Icy Alpine tarmac above the Riviera. Hairpins, guardrails, sheer drops and patches of black ice after dark.',
    surface: SURF.TARMAC, offroad: SURF.GRASS,
    mix: [{ s: SURF.ICE, perKm: 1.2, len: [20, 70] }, { s: SURF.SNOW, perKm: 0.5, len: [40, 120] }],
    road: { hw: [2.5, 2.9], pStraight: 0.5, straight: [15, 90], grades: [0.16, 0.12, 0.18, 0.18, 0.14, 0.1, 0.07, 0.05], pInto: 0.45, maxGrade: 0.13, minSep: 30, boundR: 650 },
    terrain: { amp: 120, freq: 1 / 700, oct: 5, ridge: 0.45, tilt: [0.05, 0.02], water: null, snowCover: 0.45, rockSlope: 0.55 },
    colors: { ground: '#6e7a48', ground2: '#8b7d55', rock: '#8a857d', snow: '#eef3f6', verge: '#77705c', far: '#7d8aa6' },
    jumps: { perKm: 0.4, h: [0.8, 1.6], w: [10, 16] }, fords: 0,
    flora: [{ t: 'pine', d: 1.4, near: 3, far: 120, sc: [0.8, 1.4] }, { t: 'larch', d: 0.6, near: 4, far: 120, sc: [0.8, 1.3] }, { t: 'rock', d: 0.7, near: 2, far: 60, sc: [0.5, 1.6] }, { t: 'tuft', d: 2.0, near: 1, far: 25, sc: [0.6, 1.2] }],
    props: { guardrail: 1, stonewall: 0.6, hay: 1, chevron: 1, building: 'chalet', buildings: 0.25, crowd: ['#e02020', '#ffffff'], animals: null, special: 'monte' },
    farMountains: { h: 520, snow: true, color: '#8a98b8' },
  },
  {
    id: 'sweden', name: 'Arctic Lawn Rally', country: 'Sweden', flag: '🇸🇪', code: 'SWE',
    blurb: 'Fast, flowing snow roads lined with snowbanks you can lean on. Frozen lakes, spruce forest and the aurora at night.',
    surface: SURF.SNOW, offroad: SURF.SNOW,
    mix: [{ s: SURF.ICE, perKm: 1.0, len: [40, 140] }],
    road: { hw: [2.8, 3.2], pStraight: 0.65, straight: [40, 200], grades: [0.02, 0.04, 0.08, 0.16, 0.22, 0.22, 0.16, 0.1], pInto: 0.3, maxGrade: 0.09, minSep: 40, boundR: 900 },
    terrain: { amp: 22, freq: 1 / 420, oct: 5, ridge: 0.1, tilt: [0, 0], water: -9, waterType: 'ice', snowCover: 1, rockSlope: 0.9 },
    colors: { ground: '#eef2f6', ground2: '#dfe6ee', rock: '#6f747a', snow: '#f6f9fc', verge: '#dde5ee', far: '#9aa8bc' },
    jumps: { perKm: 0.6, h: [0.8, 1.8], w: [12, 18] }, fords: 0,
    flora: [{ t: 'snowpine', d: 2.4, near: 4, far: 140, sc: [0.8, 1.5] }, { t: 'birch', d: 0.4, near: 5, far: 100, sc: [0.8, 1.2] }],
    props: { snowbank: 1, hay: 0.6, chevron: 0.8, building: 'redcottage', buildings: 0.35, crowd: ['#006aa7', '#fecc00'], animals: 'reindeer', special: 'aurora' },
    farMountains: { h: 160, snow: true, color: '#a9b6c8' },
  },
  {
    id: 'mexico', name: 'Rally Mow-xico', country: 'Mexico', flag: '🇲🇽', code: 'MEX',
    blurb: 'High-altitude gravel through cactus country. Dusty, hot and rough on tyres, with fast valleys and twisty mountain climbs.',
    surface: SURF.GRAVEL, offroad: SURF.DIRT,
    mix: [{ s: SURF.TARMAC, perKm: 0.25, len: [80, 200] }, { s: SURF.SAND, perKm: 0.3, len: [30, 80] }],
    road: { hw: [2.7, 3.1], pStraight: 0.55, straight: [25, 150], grades: [0.05, 0.08, 0.15, 0.2, 0.2, 0.16, 0.1, 0.06], pInto: 0.35, maxGrade: 0.11, minSep: 36, boundR: 800 },
    terrain: { amp: 70, freq: 1 / 520, oct: 5, ridge: 0.3, tilt: [0.01, 0.015], water: null, mesa: 9, snowCover: 0, rockSlope: 0.45 },
    colors: { ground: '#b08a56', ground2: '#9a7a48', rock: '#a0583a', snow: '#ffffff', verge: '#c49a62', far: '#b8907a' },
    jumps: { perKm: 0.8, h: [0.8, 1.8], w: [10, 16] }, fords: 0,
    flora: [{ t: 'saguaro', d: 0.9, near: 4, far: 140, sc: [0.7, 1.3] }, { t: 'pricklypear', d: 0.8, near: 3, far: 60, sc: [0.7, 1.3] }, { t: 'agave', d: 0.9, near: 2.5, far: 50, sc: [0.6, 1.2] }, { t: 'drybush', d: 1.2, near: 2.5, far: 120, sc: [0.6, 1.3] }, { t: 'rock', d: 0.6, near: 2, far: 80, sc: [0.5, 1.8] }],
    props: { hay: 0.9, chevron: 0.9, stonewall: 0.2, building: 'adobe', buildings: 0.3, crowd: ['#006847', '#ce1126', '#ffffff'], animals: null, special: null },
    farMountains: { h: 420, snow: false, color: '#b9988a' },
  },
  {
    id: 'portugal', name: 'Rally de Putt-ugal', country: 'Portugal', flag: '🇵🇹', code: 'POR',
    blurb: 'Classic gravel through eucalyptus hills, with golf-resort fairways and sand bunkers on the coast. Huge, loud crowds.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [{ s: SURF.GRASS, perKm: 0.7, len: [60, 180] }, { s: SURF.SAND, perKm: 0.3, len: [20, 50] }],
    road: { hw: [2.6, 3.0], pStraight: 0.5, straight: [20, 120], grades: [0.06, 0.1, 0.18, 0.22, 0.2, 0.14, 0.07, 0.03], pInto: 0.45, maxGrade: 0.12, minSep: 34, boundR: 750 },
    terrain: { amp: 48, freq: 1 / 460, oct: 5, ridge: 0.15, tilt: [0, 0], water: null, snowCover: 0, rockSlope: 0.6 },
    colors: { ground: '#6d8a3e', ground2: '#8a8a48', rock: '#8c8070', snow: '#ffffff', verge: '#a08a62', far: '#7f9a88' },
    jumps: { perKm: 0.7, h: [1.0, 2.2], w: [10, 16] }, fords: 0,
    flora: [{ t: 'eucalyptus', d: 1.6, near: 3.5, far: 140, sc: [0.8, 1.4] }, { t: 'pine', d: 0.7, near: 4, far: 140, sc: [0.8, 1.3] }, { t: 'bush', d: 1.0, near: 2.5, far: 60, sc: [0.6, 1.3] }, { t: 'tuft', d: 1.6, near: 1, far: 25, sc: [0.6, 1.2] }],
    props: { hay: 1, chevron: 0.8, stonewall: 0.4, golf: 1, building: 'villa', buildings: 0.25, crowd: ['#006600', '#ff0000', '#ffcc00'], animals: null, special: 'golf' },
    farMountains: { h: 260, snow: false, color: '#8fa0a0' },
  },
  {
    id: 'kenya', name: 'Safari Sand Trap', country: 'Kenya', flag: '🇰🇪', code: 'KEN',
    blurb: 'Wide-open savanna on red murram and deep fesh-fesh sand. Water splashes, acacia trees and giraffes watching you go by.',
    surface: SURF.DIRT, offroad: SURF.GRASS,
    mix: [{ s: SURF.SAND, perKm: 1.0, len: [40, 120] }, { s: SURF.ROCKY, perKm: 0.4, len: [40, 120] }],
    road: { hw: [2.9, 3.3], pStraight: 0.6, straight: [40, 220], grades: [0.02, 0.04, 0.08, 0.14, 0.2, 0.24, 0.18, 0.1], pInto: 0.3, maxGrade: 0.08, minSep: 40, boundR: 950 },
    terrain: { amp: 14, freq: 1 / 600, oct: 4, ridge: 0.05, tilt: [0, 0], water: null, snowCover: 0, rockSlope: 0.5, kopjes: true },
    colors: { ground: '#b5a25a', ground2: '#c7ae62', rock: '#8a7a6a', snow: '#ffffff', verge: '#b8734a', far: '#9a8a7a' },
    jumps: { perKm: 0.5, h: [0.8, 1.6], w: [12, 18] }, fords: 1.2,
    flora: [{ t: 'acacia', d: 0.9, near: 5, far: 200, sc: [0.8, 1.4] }, { t: 'drybush', d: 1.4, near: 3, far: 140, sc: [0.6, 1.4] }, { t: 'tallgrass', d: 2.6, near: 1.5, far: 40, sc: [0.7, 1.3] }, { t: 'rock', d: 0.3, near: 3, far: 80, sc: [0.6, 1.8] }],
    props: { hay: 0.4, chevron: 0.6, building: 'hut', buildings: 0.25, crowd: ['#000000', '#bb0000', '#006600', '#ffffff'], animals: 'giraffe', special: 'safari' },
    farMountains: { h: 300, snow: false, color: '#a0947e' },
  },
  {
    id: 'finland', name: 'Rally Fin-Lawn', country: 'Finland', flag: '🇫🇮', code: 'FIN',
    blurb: 'The fastest gravel on the calendar. Blind crests, huge jumps, birch forests and glittering lakes. Flat out or go home.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [],
    road: { hw: [2.9, 3.3], pStraight: 0.55, straight: [30, 160], grades: [0.01, 0.03, 0.07, 0.14, 0.22, 0.25, 0.18, 0.1], pInto: 0.35, maxGrade: 0.11, minSep: 40, boundR: 900 },
    terrain: { amp: 30, freq: 1 / 260, oct: 5, ridge: 0.2, tilt: [0, 0], water: -10, waterType: 'lake', snowCover: 0, rockSlope: 0.6 },
    colors: { ground: '#557a35', ground2: '#6d8a3e', rock: '#7d7f7a', snow: '#ffffff', verge: '#a8916a', far: '#6f8a7a' },
    jumps: { perKm: 2.6, h: [1.4, 3.0], w: [12, 20] }, fords: 0,
    flora: [{ t: 'pine', d: 1.8, near: 3.5, far: 150, sc: [0.8, 1.5] }, { t: 'birch', d: 1.2, near: 3.5, far: 120, sc: [0.8, 1.3] }, { t: 'spruce', d: 0.8, near: 4, far: 150, sc: [0.8, 1.4] }, { t: 'tuft', d: 1.8, near: 1, far: 25, sc: [0.6, 1.2] }, { t: 'rock', d: 0.4, near: 3, far: 60, sc: [0.5, 1.4] }],
    props: { hay: 0.8, chevron: 0.6, building: 'redcottage', buildings: 0.35, crowd: ['#ffffff', '#003580'], animals: 'moose', special: null },
    farMountains: { h: 120, snow: false, color: '#6e8a8a' },
  },
  {
    id: 'greece', name: 'Acropolis Rough', country: 'Greece', flag: '🇬🇷', code: 'GRE',
    blurb: 'Brutal, rocky mountain roads under a scorching sun. Slow, rough and hard on suspension. Look after the car and the tyres.',
    surface: SURF.ROCKY, offroad: SURF.ROCKY,
    mix: [{ s: SURF.GRAVEL, perKm: 0.5, len: [60, 160] }],
    road: { hw: [2.6, 3.0], pStraight: 0.45, straight: [15, 100], grades: [0.1, 0.14, 0.2, 0.2, 0.16, 0.1, 0.06, 0.04], pInto: 0.45, maxGrade: 0.13, minSep: 32, boundR: 700 },
    terrain: { amp: 95, freq: 1 / 460, oct: 5, ridge: 0.55, tilt: [0.02, 0.03], water: null, snowCover: 0, rockSlope: 0.35 },
    colors: { ground: '#a29a72', ground2: '#8f8a5a', rock: '#b4ab9a', snow: '#ffffff', verge: '#c9bfa8', far: '#9aa0a8' },
    jumps: { perKm: 0.5, h: [0.8, 1.6], w: [10, 14] }, fords: 0,
    flora: [{ t: 'olive', d: 1.2, near: 3.5, far: 120, sc: [0.7, 1.3] }, { t: 'cypress', d: 0.7, near: 4, far: 140, sc: [0.8, 1.4] }, { t: 'drybush', d: 1.4, near: 2.5, far: 100, sc: [0.6, 1.2] }, { t: 'rock', d: 2.0, near: 1.8, far: 90, sc: [0.5, 2.0] }],
    props: { hay: 0.8, chevron: 0.9, stonewall: 0.6, ruins: 1, building: 'chapel', buildings: 0.25, crowd: ['#0d5eaf', '#ffffff'], animals: 'goat', special: 'ruins' },
    farMountains: { h: 480, snow: false, color: '#a2a6ae' },
  },
  {
    id: 'wales', name: 'Rally Grass Britain', country: 'Wales', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', code: 'GBR',
    blurb: 'Dark forests, deep mud, stone walls and sheep. It usually rains. Visibility is poor and the grip changes every corner.',
    surface: SURF.GRAVEL, offroad: SURF.MUD,
    mix: [{ s: SURF.MUD, perKm: 1.2, len: [40, 140] }],
    road: { hw: [2.6, 3.0], pStraight: 0.5, straight: [20, 130], grades: [0.05, 0.08, 0.15, 0.2, 0.2, 0.16, 0.1, 0.06], pInto: 0.4, maxGrade: 0.12, minSep: 34, boundR: 750 },
    terrain: { amp: 58, freq: 1 / 420, oct: 5, ridge: 0.25, tilt: [0, 0.01], water: null, snowCover: 0, rockSlope: 0.6 },
    colors: { ground: '#4f6b32', ground2: '#6b6a3a', rock: '#6f6d66', snow: '#ffffff', verge: '#6a5a40', far: '#5f6f6a' },
    jumps: { perKm: 0.7, h: [0.8, 1.8], w: [10, 16] }, fords: 0.8,
    flora: [{ t: 'spruce', d: 2.2, near: 3.5, far: 150, sc: [0.9, 1.6] }, { t: 'pine', d: 0.8, near: 3.5, far: 150, sc: [0.8, 1.4] }, { t: 'fern', d: 2.0, near: 1.5, far: 40, sc: [0.6, 1.3] }, { t: 'rock', d: 0.4, near: 3, far: 60, sc: [0.5, 1.4] }],
    props: { hay: 0.9, chevron: 0.7, stonewall: 1, building: 'farmhouse', buildings: 0.3, crowd: ['#ffffff', '#00ab39', '#d30731'], animals: 'sheep', special: null },
    farMountains: { h: 220, snow: false, color: '#6a7a80' },
  },
  {
    id: 'japan', name: 'Rally Sakura Greens', country: 'Japan', flag: '🇯🇵', code: 'JPN',
    blurb: 'Narrow, twisting mountain tarmac through cedar forest and cherry blossoms. Torii gates, lanterns and slippery wet leaves.',
    surface: SURF.TARMAC, offroad: SURF.GRASS,
    mix: [{ s: SURF.GRAVEL, perKm: 0.25, len: [60, 160] }],
    road: { hw: [2.4, 2.8], pStraight: 0.45, straight: [15, 90], grades: [0.08, 0.12, 0.2, 0.2, 0.18, 0.12, 0.06, 0.04], pInto: 0.45, maxGrade: 0.13, minSep: 30, boundR: 650 },
    terrain: { amp: 85, freq: 1 / 380, oct: 5, ridge: 0.35, tilt: [0.02, 0.01], water: null, snowCover: 0, rockSlope: 0.6 },
    colors: { ground: '#4d7a3a', ground2: '#5f7d3e', rock: '#7a7872', snow: '#ffffff', verge: '#6b6a5a', far: '#7a8aa0' },
    jumps: { perKm: 0.3, h: [0.6, 1.2], w: [10, 14] }, fords: 0,
    flora: [{ t: 'cedar', d: 1.6, near: 3.5, far: 150, sc: [0.9, 1.6] }, { t: 'cherry', d: 1.1, near: 3.5, far: 100, sc: [0.8, 1.3] }, { t: 'bamboo', d: 1.0, near: 3, far: 80, sc: [0.8, 1.3] }, { t: 'maple', d: 0.5, near: 3.5, far: 100, sc: [0.8, 1.2] }, { t: 'tuft', d: 1.2, near: 1, far: 20, sc: [0.6, 1.1] }],
    props: { guardrail: 1, hay: 0.6, chevron: 1, torii: 1, lantern: 1, building: 'pagoda', buildings: 0.2, crowd: ['#ffffff', '#bc002d'], animals: null, special: 'japan' },
    farMountains: { h: 460, snow: true, color: '#8a9ab4' },
  },
  {
    id: 'australia', name: 'Down Under Par', country: 'Australia', flag: '🇦🇺', code: 'AUS',
    blurb: 'Red outback dirt covered in loose "marbles", gum trees, termite mounds and kangaroos. Long, fast and golden at sunset.',
    surface: SURF.DIRT, offroad: SURF.DIRT,
    mix: [{ s: SURF.SAND, perKm: 0.5, len: [30, 90] }, { s: SURF.GRAVEL, perKm: 0.3, len: [80, 200] }],
    road: { hw: [2.8, 3.2], pStraight: 0.55, straight: [30, 180], grades: [0.03, 0.05, 0.1, 0.18, 0.22, 0.2, 0.14, 0.08], pInto: 0.35, maxGrade: 0.09, minSep: 38, boundR: 900 },
    terrain: { amp: 24, freq: 1 / 560, oct: 5, ridge: 0.2, tilt: [0, 0], water: null, snowCover: 0, rockSlope: 0.45, kopjes: true },
    colors: { ground: '#b4683a', ground2: '#a88a4a', rock: '#9a4a2a', snow: '#ffffff', verge: '#c4703e', far: '#b07a6a' },
    jumps: { perKm: 0.9, h: [1.0, 2.2], w: [12, 18] }, fords: 0.5,
    flora: [{ t: 'gum', d: 1.2, near: 4, far: 160, sc: [0.8, 1.4] }, { t: 'spinifex', d: 2.4, near: 1.5, far: 60, sc: [0.6, 1.3] }, { t: 'termite', d: 0.5, near: 4, far: 90, sc: [0.6, 1.4] }, { t: 'rock', d: 0.4, near: 3, far: 80, sc: [0.6, 1.8] }],
    props: { hay: 0.6, chevron: 0.7, building: 'shed', buildings: 0.3, windmill: 1, crowd: ['#00008b', '#ffffff', '#ff0000', '#ffcd00', '#00843d'], animals: 'kangaroo', special: null },
    farMountains: { h: 200, snow: false, color: '#b38a7a' },
  },
];

const COURSE_ROWS = {
  monaco: [
    C('Col de Tee-rini', 2.2, 'hairpins', 'day', 'clear'), C('Gap Wedge Pass', 2.4, 'mixed', 'morning', 'clear'),
    C('Riviera Rough', 2.6, 'twisty', 'day', 'overcast'), C('Casino Corners', 2.7, 'technical', 'dusk', 'clear'),
    C('Alpine Albatross', 2.9, 'mixed', 'day', 'snow'), C('Sisteron Slice', 3.1, 'fast', 'morning', 'fog'),
    C('Moonlit Mulligan', 3.2, 'hairpins', 'night', 'clear'), C('Ice Pick Hairpins', 3.4, 'hairpins', 'night', 'snow'),
    C('Col de Braus Birdie', 3.7, 'twisty', 'dusk', 'clear'), C('Midnight Monte Marathon', 4.2, 'mixed', 'night', 'clear'),
  ],
  sweden: [
    C('Frozen Fairway', 2.3, 'fast', 'day', 'clear'), C('Snowbank Shank', 2.5, 'mixed', 'morning', 'clear'),
    C('Reindeer Rough', 2.6, 'twisty', 'day', 'snow'), C('Torsby Tee-Off', 2.8, 'fast', 'dusk', 'clear'),
    C('Ice Lake Links', 3.0, 'mixed', 'day', 'overcast'), C('Northern Lights Nine', 3.1, 'fast', 'night', 'clear'),
    C('Spruce Slice', 3.3, 'technical', 'morning', 'snow'), C('Värmland Wedge', 3.5, 'jumps', 'day', 'clear'),
    C('Polar Putt', 3.8, 'mixed', 'dusk', 'fog'), C('Arctic Eagle', 4.3, 'fast', 'night', 'snow'),
  ],
  mexico: [
    C('Guanajuato Drive', 2.2, 'mixed', 'day', 'clear'), C('Cactus Chip Shot', 2.4, 'twisty', 'morning', 'clear'),
    C('El Bunker Grande', 2.6, 'fast', 'day', 'dust'), C('Mesa Mulligan', 2.8, 'technical', 'dusk', 'clear'),
    C('Desert Double Bogey', 3.0, 'jumps', 'day', 'clear'), C('Sierra Sand Wedge', 3.2, 'twisty', 'day', 'dust'),
    C('Agave Approach', 3.3, 'mixed', 'morning', 'overcast'), C('Ibarrilla Iron', 3.5, 'hairpins', 'day', 'clear'),
    C('Dust Devil Dogleg', 3.8, 'fast', 'dusk', 'dust'), C('Sunset Sierra Eagle', 4.2, 'mixed', 'dusk', 'clear'),
  ],
  portugal: [
    C('Fafe Fairway', 2.2, 'jumps', 'day', 'clear'), C('Algarve Approach', 2.4, 'mixed', 'morning', 'clear'),
    C('Eucalyptus Eagle', 2.6, 'twisty', 'day', 'overcast'), C('Ponte de Lima Lob', 2.8, 'fast', 'day', 'clear'),
    C('Arganil Albatross', 3.0, 'technical', 'dusk', 'clear'), C('Bunker Bay', 3.1, 'mixed', 'day', 'rain'),
    C('Douro Dogleg', 3.3, 'twisty', 'morning', 'fog'), C('Coastal Chip-In', 3.5, 'fast', 'dusk', 'clear'),
    C('Vieira Village Drive', 3.8, 'hairpins', 'day', 'overcast'), C('Fafe Flying Finish', 4.2, 'jumps', 'dusk', 'clear'),
  ],
  kenya: [
    C('Naivasha Nine', 2.4, 'fast', 'day', 'clear'), C('Savanna Slice', 2.6, 'mixed', 'morning', 'dust'),
    C('Acacia Approach', 2.8, 'fast', 'day', 'clear'), C('Fesh-Fesh Fairway', 3.0, 'twisty', 'day', 'dust'),
    C("Hell's Gate Hazard", 3.1, 'technical', 'dusk', 'clear'), C('Giraffe Gulch', 3.3, 'mixed', 'day', 'rain'),
    C('Soysambu Sand Wedge', 3.5, 'fast', 'morning', 'clear'), C('Zebra Crossing Dogleg', 3.7, 'jumps', 'day', 'dust'),
    C('Kedong Kick', 3.9, 'mixed', 'dusk', 'overcast'), C('Great Rift Eagle', 4.4, 'fast', 'dusk', 'clear'),
  ],
  finland: [
    C('Jyväskylä Jump Shot', 2.3, 'jumps', 'day', 'clear'), C('Ouninpohja Overdrive', 2.5, 'fast', 'morning', 'clear'),
    C('Lakeside Links', 2.7, 'mixed', 'day', 'overcast'), C('Birch Bogey', 2.9, 'jumps', 'dusk', 'clear'),
    C('Sauna Slice', 3.0, 'twisty', 'day', 'rain'), C('Päijälä Par Five', 3.2, 'fast', 'day', 'clear'),
    C('Flying Finn Fairway', 3.4, 'jumps', 'morning', 'fog'), C('Kakaristo Carry', 3.6, 'fast', 'day', 'clear'),
    C('Moose Crossing Mulligan', 3.9, 'mixed', 'dusk', 'overcast'), C('Midnight Sun Marathon', 4.4, 'jumps', 'dusk', 'clear'),
  ],
  greece: [
    C('Loutraki Lob', 2.2, 'twisty', 'day', 'clear'), C('Olive Grove Approach', 2.4, 'mixed', 'morning', 'clear'),
    C('Pillar of Par', 2.5, 'technical', 'day', 'dust'), C('Delphi Dogleg', 2.7, 'hairpins', 'day', 'clear'),
    C('Goat Track Gimme', 2.9, 'twisty', 'dusk', 'clear'), C('Parnassus Pitch', 3.1, 'hairpins', 'morning', 'overcast'),
    C('Stone Wall Shank', 3.3, 'mixed', 'day', 'dust'), C('Elatia Eagle', 3.5, 'fast', 'day', 'clear'),
    C('Bauxites Bunker', 3.7, 'technical', 'dusk', 'dust'), C('Acropolis Albatross', 4.1, 'mixed', 'day', 'clear'),
  ],
  wales: [
    C('Sweet Lamb Slice', 2.2, 'mixed', 'day', 'overcast'), C('Brenig Bogey', 2.4, 'fast', 'morning', 'rain'),
    C('Hafren Hazard', 2.6, 'twisty', 'day', 'fog'), C('Dyfi Dogleg', 2.8, 'mixed', 'dusk', 'rain'),
    C('Sheep Dip Shank', 3.0, 'jumps', 'day', 'overcast'), C('Muddy Mulligan', 3.2, 'technical', 'day', 'rain'),
    C('Myherin Mire', 3.4, 'twisty', 'night', 'rain'), C('Valley Wedge', 3.6, 'fast', 'morning', 'fog'),
    C('Gwydyr Gimme', 3.9, 'mixed', 'night', 'overcast'), C("Dragon's Back Nine", 4.3, 'jumps', 'dusk', 'rain'),
  ],
  japan: [
    C('Okazaki Opener', 2.2, 'twisty', 'day', 'clear'), C('Cherry Blossom Chip', 2.4, 'mixed', 'morning', 'clear'),
    C('Bamboo Bogey', 2.5, 'technical', 'day', 'overcast'), C('Torii Gate Approach', 2.7, 'hairpins', 'day', 'clear'),
    C('Lake Mikawa Links', 2.9, 'fast', 'dusk', 'clear'), C('Lantern Light Nine', 3.1, 'twisty', 'night', 'clear'),
    C('Shrine Road Shank', 3.3, 'hairpins', 'morning', 'rain'), C('Isegami Iron', 3.5, 'technical', 'night', 'rain'),
    C('Maple Leaf Dogleg', 3.7, 'mixed', 'dusk', 'fog'), C('Sakura Eagle', 4.1, 'twisty', 'day', 'clear'),
  ],
  australia: [
    C('Bunbury Birdie', 2.4, 'fast', 'day', 'clear'), C('Outback Opener', 2.6, 'mixed', 'morning', 'clear'),
    C('Kangaroo Carry', 2.8, 'jumps', 'day', 'dust'), C('Red Dust Dogleg', 3.0, 'fast', 'dusk', 'dust'),
    C('Termite Mound Mulligan', 3.1, 'twisty', 'day', 'clear'), C('Gum Tree Gimme', 3.3, 'mixed', 'morning', 'overcast'),
    C('Billabong Hazard', 3.5, 'technical', 'day', 'rain'), C('Nambucca Nine', 3.7, 'jumps', 'dusk', 'clear'),
    C('Spinifex Slice', 3.9, 'fast', 'day', 'dust'), C('Golden Hour Albatross', 4.4, 'mixed', 'dusk', 'clear'),
  ],
};

// ---- expansion: 10 more worlds × 5 courses
WORLDS.push(
  {
    id: 'scotland', name: 'Highland Links Rally', country: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', code: 'SCO',
    blurb: 'The birthplace of golf. Wet gravel over heather moors, dry-stone walls, lochs, sheep and links greens by the sea.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [{ s: SURF.GRASS, perKm: 0.6, len: [60, 160] }, { s: SURF.MUD, perKm: 0.6, len: [40, 100] }],
    road: { hw: [2.6, 3.0], pStraight: 0.5, straight: [20, 140], grades: [0.04, 0.08, 0.15, 0.2, 0.2, 0.17, 0.1, 0.06], pInto: 0.4, maxGrade: 0.11, minSep: 36, boundR: 800 },
    terrain: { amp: 55, freq: 1 / 430, oct: 5, ridge: 0.3, tilt: [0, 0.01], water: -14, waterType: 'lake', snowCover: 0, rockSlope: 0.55 },
    colors: { ground: '#6f8040', ground2: '#8c6c7c', rock: '#7a7a74', snow: '#ffffff', verge: '#7a6a50', far: '#6a7488' },
    jumps: { perKm: 0.7, h: [0.8, 1.8], w: [10, 16] }, fords: 0.6,
    flora: [{ t: 'pine', d: 0.6, near: 4, far: 140, sc: [0.8, 1.4] }, { t: 'fern', d: 1.6, near: 1.5, far: 40, sc: [0.6, 1.2] }, { t: 'bush', d: 0.8, near: 2.5, far: 60, sc: [0.5, 1.0] }, { t: 'rock', d: 0.6, near: 2.5, far: 80, sc: [0.5, 1.6] }],
    props: { hay: 0.8, chevron: 0.7, stonewall: 1, golf: 1, building: 'farmhouse', buildings: 0.3, crowd: ['#005eb8', '#ffffff'], animals: 'sheep', special: 'golf' },
    farMountains: { h: 320, snow: true, color: '#6a7488' },
  },
  {
    id: 'montana', name: 'Rally Mow-tana', country: 'USA', flag: '🇺🇸', code: 'USA',
    blurb: 'Big-sky ranch country. Fast dusty gravel through ponderosa pines, cattle fences, barns and snowy peaks on the horizon.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [{ s: SURF.DIRT, perKm: 0.5, len: [60, 160] }],
    road: { hw: [2.8, 3.2], pStraight: 0.6, straight: [40, 220], grades: [0.02, 0.05, 0.1, 0.16, 0.22, 0.22, 0.14, 0.09], pInto: 0.3, maxGrade: 0.1, minSep: 40, boundR: 950 },
    terrain: { amp: 45, freq: 1 / 600, oct: 5, ridge: 0.25, tilt: [0.01, 0], water: null, snowCover: 0, rockSlope: 0.5 },
    colors: { ground: '#8a8a4e', ground2: '#a8965a', rock: '#8a8278', snow: '#ffffff', verge: '#b09a70', far: '#8a9ab8' },
    jumps: { perKm: 1.0, h: [1.0, 2.2], w: [12, 18] }, fords: 0.3,
    flora: [{ t: 'pine', d: 1.1, near: 4, far: 160, sc: [0.9, 1.6] }, { t: 'drybush', d: 1.2, near: 2.5, far: 100, sc: [0.5, 1.1] }, { t: 'tallgrass', d: 1.6, near: 1.5, far: 40, sc: [0.6, 1.1] }, { t: 'rock', d: 0.4, near: 3, far: 80, sc: [0.6, 1.8] }],
    props: { hay: 1, chevron: 0.7, building: 'shed', buildings: 0.35, windmill: 1, crowd: ['#b22234', '#ffffff', '#3c3b6e'], animals: 'moose', special: null },
    farMountains: { h: 520, snow: true, color: '#8a9ab8' },
  },
  {
    id: 'iceland', name: 'Rally Ice-Land Iron', country: 'Iceland', flag: '🇮🇸', code: 'ISL',
    blurb: 'Black lava rock, mossy fields, glacier rivers to splash through and not a tree in sight. Wild, windy and unforgiving.',
    surface: SURF.ROCKY, offroad: SURF.ROCKY,
    mix: [{ s: SURF.SNOW, perKm: 0.6, len: [40, 120] }, { s: SURF.GRAVEL, perKm: 0.5, len: [60, 160] }],
    road: { hw: [2.6, 3.0], pStraight: 0.55, straight: [25, 160], grades: [0.04, 0.07, 0.14, 0.2, 0.2, 0.18, 0.11, 0.06], pInto: 0.35, maxGrade: 0.11, minSep: 36, boundR: 850 },
    terrain: { amp: 50, freq: 1 / 380, oct: 5, ridge: 0.5, tilt: [0, 0], water: -12, waterType: 'lake', snowCover: 0.25, rockSlope: 0.3 },
    colors: { ground: '#5d6e45', ground2: '#3d3a38', rock: '#2f2d2c', snow: '#eef3f6', verge: '#4a4644', far: '#7a8a9a' },
    jumps: { perKm: 0.9, h: [1.0, 2.0], w: [10, 16] }, fords: 1.6,
    flora: [{ t: 'rock', d: 2.2, near: 2, far: 120, sc: [0.6, 2.2] }, { t: 'tuft', d: 1.4, near: 1, far: 40, sc: [0.5, 1.0] }],
    props: { hay: 0.4, chevron: 0.8, building: 'redcottage', buildings: 0.2, crowd: ['#02529c', '#dc1e35', '#ffffff'], animals: 'sheep', special: null },
    farMountains: { h: 480, snow: true, color: '#8a98a8' },
  },
  {
    id: 'chile', name: 'Atacama Albatross', country: 'Chile', flag: '🇨🇱', code: 'CHL',
    blurb: 'The driest desert on Earth: pale sand, salt flats and red rock under volcanoes. Fast, open and blinding at midday.',
    surface: SURF.GRAVEL, offroad: SURF.SAND,
    mix: [{ s: SURF.SAND, perKm: 1.0, len: [40, 140] }, { s: SURF.ROCKY, perKm: 0.4, len: [40, 100] }],
    road: { hw: [2.9, 3.3], pStraight: 0.6, straight: [40, 240], grades: [0.03, 0.05, 0.09, 0.15, 0.2, 0.22, 0.16, 0.1], pInto: 0.3, maxGrade: 0.1, minSep: 40, boundR: 1000 },
    terrain: { amp: 40, freq: 1 / 520, oct: 4, ridge: 0.35, tilt: [0.01, 0.01], water: null, mesa: 7, snowCover: 0, rockSlope: 0.4 },
    colors: { ground: '#d4b98a', ground2: '#c49a72', rock: '#8a4a32', snow: '#ffffff', verge: '#c9a070', far: '#b89a90' },
    jumps: { perKm: 0.9, h: [1.0, 2.0], w: [12, 18] }, fords: 0,
    flora: [{ t: 'drybush', d: 0.6, near: 3, far: 120, sc: [0.4, 0.9] }, { t: 'rock', d: 1.0, near: 3, far: 120, sc: [0.6, 2.0] }, { t: 'saguaro', d: 0.2, near: 5, far: 120, sc: [0.6, 1.0] }],
    props: { hay: 0.5, chevron: 0.7, building: 'adobe', buildings: 0.2, crowd: ['#d52b1e', '#ffffff', '#0039a6'], animals: null, special: null },
    farMountains: { h: 900, snow: true, color: '#a8949a' },
  },
  {
    id: 'norway', name: 'Fjord Fairway Rally', country: 'Norway', flag: '🇳🇴', code: 'NOR',
    blurb: 'Snow-packed roads above the fjords, spruce forests, red boathouses and icy lakes. Studs on, eyes up.',
    surface: SURF.SNOW, offroad: SURF.SNOW,
    mix: [{ s: SURF.ICE, perKm: 1.2, len: [30, 100] }, { s: SURF.GRAVEL, perKm: 0.3, len: [60, 140] }],
    road: { hw: [2.7, 3.1], pStraight: 0.55, straight: [30, 170], grades: [0.03, 0.06, 0.12, 0.18, 0.2, 0.2, 0.13, 0.08], pInto: 0.35, maxGrade: 0.11, minSep: 36, boundR: 850 },
    terrain: { amp: 60, freq: 1 / 400, oct: 5, ridge: 0.35, tilt: [0.02, 0], water: -16, waterType: 'ice', snowCover: 1, rockSlope: 0.8 },
    colors: { ground: '#edf2f6', ground2: '#dfe6ee', rock: '#5f656c', snow: '#f6f9fc', verge: '#dbe4ec', far: '#9aa8bc' },
    jumps: { perKm: 0.6, h: [0.8, 1.6], w: [12, 18] }, fords: 0,
    flora: [{ t: 'snowpine', d: 2.2, near: 4, far: 150, sc: [0.9, 1.6] }, { t: 'birch', d: 0.3, near: 5, far: 100, sc: [0.8, 1.2] }],
    props: { snowbank: 1, hay: 0.5, chevron: 0.8, building: 'redcottage', buildings: 0.35, crowd: ['#ba0c2f', '#ffffff', '#00205b'], animals: 'reindeer', special: 'aurora' },
    farMountains: { h: 600, snow: true, color: '#a9b6c8' },
  },
  {
    id: 'croatia', name: 'Croatia Coast Chip', country: 'Croatia', flag: '🇭🇷', code: 'CRO',
    blurb: 'Narrow, bumpy coastal tarmac between stone walls, cypress trees and olive groves, with the Adriatic sparkling below.',
    surface: SURF.TARMAC, offroad: SURF.ROCKY,
    mix: [{ s: SURF.GRAVEL, perKm: 0.4, len: [40, 120] }],
    road: { hw: [2.4, 2.8], pStraight: 0.45, straight: [15, 100], grades: [0.08, 0.12, 0.2, 0.2, 0.17, 0.12, 0.07, 0.04], pInto: 0.45, maxGrade: 0.13, minSep: 30, boundR: 650 },
    terrain: { amp: 75, freq: 1 / 450, oct: 5, ridge: 0.4, tilt: [0.03, 0.02], water: -20, waterType: 'lake', snowCover: 0, rockSlope: 0.4 },
    colors: { ground: '#8f9468', ground2: '#a39a72', rock: '#c4bba8', snow: '#ffffff', verge: '#b8ae98', far: '#8aa0b8' },
    jumps: { perKm: 0.3, h: [0.6, 1.2], w: [10, 14] }, fords: 0,
    flora: [{ t: 'cypress', d: 1.0, near: 4, far: 140, sc: [0.8, 1.4] }, { t: 'olive', d: 1.0, near: 3.5, far: 120, sc: [0.7, 1.2] }, { t: 'drybush', d: 1.2, near: 2.5, far: 80, sc: [0.6, 1.1] }, { t: 'rock', d: 1.0, near: 2, far: 80, sc: [0.5, 1.6] }],
    props: { guardrail: 1, hay: 0.6, chevron: 1, stonewall: 1, building: 'villa', buildings: 0.3, crowd: ['#ff0000', '#ffffff', '#171796'], animals: 'goat', special: null },
    farMountains: { h: 380, snow: false, color: '#9aa8b8' },
  },
  {
    id: 'argentina', name: 'Rally Argen-Tee-Na', country: 'Argentina', flag: '🇦🇷', code: 'ARG',
    blurb: 'Pampas grass, river crossings and wild mountain gravel above Córdoba, cheered on by some of the loudest crowds in rallying.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [{ s: SURF.ROCKY, perKm: 0.6, len: [60, 160] }, { s: SURF.SAND, perKm: 0.3, len: [30, 80] }],
    road: { hw: [2.6, 3.0], pStraight: 0.5, straight: [20, 140], grades: [0.06, 0.1, 0.16, 0.2, 0.18, 0.15, 0.09, 0.06], pInto: 0.4, maxGrade: 0.12, minSep: 34, boundR: 800 },
    terrain: { amp: 70, freq: 1 / 480, oct: 5, ridge: 0.35, tilt: [0.01, 0.02], water: null, snowCover: 0, rockSlope: 0.45 },
    colors: { ground: '#9a9a58', ground2: '#b0a060', rock: '#9a8a78', snow: '#ffffff', verge: '#a89070', far: '#94a0b4' },
    jumps: { perKm: 1.1, h: [1.0, 2.2], w: [10, 16] }, fords: 1.4,
    flora: [{ t: 'tallgrass', d: 2.6, near: 1.5, far: 50, sc: [0.8, 1.4] }, { t: 'drybush', d: 1.0, near: 2.5, far: 100, sc: [0.6, 1.2] }, { t: 'acacia', d: 0.3, near: 5, far: 140, sc: [0.6, 1.0] }, { t: 'rock', d: 0.8, near: 2.5, far: 90, sc: [0.5, 1.8] }],
    props: { hay: 1, chevron: 0.8, building: 'adobe', buildings: 0.25, crowd: ['#74acdf', '#ffffff', '#f6b40e'], animals: 'goat', special: null },
    farMountains: { h: 420, snow: false, color: '#94a0b4' },
  },
  {
    id: 'newzealand', name: 'Rally New Zea-Lawn', country: 'New Zealand', flag: '🇳🇿', code: 'NZL',
    blurb: 'Flowing, cambered gravel over emerald hills, tree ferns, sheep in every paddock and the ocean on the horizon.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [{ s: SURF.MUD, perKm: 0.3, len: [40, 100] }],
    road: { hw: [2.8, 3.2], pStraight: 0.45, straight: [20, 140], grades: [0.02, 0.05, 0.1, 0.18, 0.24, 0.22, 0.12, 0.07], pInto: 0.45, maxGrade: 0.11, minSep: 38, boundR: 900 },
    terrain: { amp: 60, freq: 1 / 380, oct: 5, ridge: 0.15, tilt: [0, 0], water: -18, waterType: 'lake', snowCover: 0, rockSlope: 0.7 },
    colors: { ground: '#4f8a35', ground2: '#6a9a40', rock: '#7a7a72', snow: '#ffffff', verge: '#9a8a68', far: '#7a9aae' },
    jumps: { perKm: 0.8, h: [1.0, 2.0], w: [12, 18] }, fords: 0.5,
    flora: [{ t: 'fern', d: 1.8, near: 2, far: 60, sc: [0.9, 1.8] }, { t: 'spruce', d: 0.7, near: 4, far: 150, sc: [0.8, 1.4] }, { t: 'tuft', d: 1.6, near: 1, far: 30, sc: [0.6, 1.2] }, { t: 'bush', d: 0.6, near: 3, far: 80, sc: [0.6, 1.2] }],
    props: { hay: 1, chevron: 0.6, stonewall: 0.3, building: 'farmhouse', buildings: 0.3, crowd: ['#000000', '#ffffff', '#00247d'], animals: 'sheep', special: null },
    farMountains: { h: 360, snow: true, color: '#7a9aae' },
  },
  {
    id: 'morocco', name: 'Sahara Sand Wedge', country: 'Morocco', flag: '🇲🇦', code: 'MAR',
    blurb: 'Golden dunes, kasbahs and rocky oued crossings at the edge of the Sahara. The biggest bunker in the world.',
    surface: SURF.SAND, offroad: SURF.SAND,
    mix: [{ s: SURF.DIRT, perKm: 0.8, len: [60, 180] }, { s: SURF.ROCKY, perKm: 0.4, len: [40, 120] }],
    road: { hw: [3.0, 3.4], pStraight: 0.6, straight: [40, 220], grades: [0.03, 0.05, 0.1, 0.16, 0.2, 0.2, 0.15, 0.11], pInto: 0.3, maxGrade: 0.1, minSep: 40, boundR: 1000 },
    terrain: { amp: 26, freq: 1 / 300, oct: 4, ridge: 0.6, tilt: [0, 0], water: null, snowCover: 0, rockSlope: 0.6 },
    colors: { ground: '#e0b46e', ground2: '#d49a58', rock: '#a0623a', snow: '#ffffff', verge: '#d8a868', far: '#c89a80' },
    jumps: { perKm: 1.4, h: [1.2, 2.6], w: [12, 20] }, fords: 0.4,
    flora: [{ t: 'drybush', d: 0.4, near: 3, far: 100, sc: [0.4, 0.9] }, { t: 'rock', d: 0.5, near: 3, far: 100, sc: [0.6, 1.8] }, { t: 'acacia', d: 0.15, near: 6, far: 140, sc: [0.6, 1.0] }],
    props: { hay: 0.5, chevron: 0.6, building: 'adobe', buildings: 0.3, crowd: ['#c1272d', '#006233', '#ffffff'], animals: null, special: null },
    farMountains: { h: 360, snow: false, color: '#c89a80' },
  },
  {
    id: 'canada', name: 'Rally Cana-Divot', country: 'Canada', flag: '🇨🇦', code: 'CAN',
    blurb: 'Autumn in the backwoods: red maples, lakes, log cabins and the first snow of the season on the logging roads.',
    surface: SURF.GRAVEL, offroad: SURF.GRASS,
    mix: [{ s: SURF.SNOW, perKm: 0.6, len: [60, 160] }, { s: SURF.MUD, perKm: 0.5, len: [40, 100] }],
    road: { hw: [2.7, 3.1], pStraight: 0.55, straight: [30, 170], grades: [0.03, 0.06, 0.12, 0.18, 0.21, 0.2, 0.12, 0.08], pInto: 0.35, maxGrade: 0.11, minSep: 38, boundR: 900 },
    terrain: { amp: 35, freq: 1 / 330, oct: 5, ridge: 0.2, tilt: [0, 0], water: -9, waterType: 'lake', snowCover: 0.2, rockSlope: 0.6 },
    colors: { ground: '#6b7a3a', ground2: '#8a7240', rock: '#77756e', snow: '#eef3f6', verge: '#8f7d5e', far: '#7a8aa6' },
    jumps: { perKm: 1.0, h: [1.0, 2.2], w: [12, 18] }, fords: 0.4,
    flora: [{ t: 'maple', d: 1.4, near: 4, far: 140, sc: [0.8, 1.4] }, { t: 'spruce', d: 1.2, near: 4, far: 150, sc: [0.9, 1.5] }, { t: 'birch', d: 0.6, near: 4, far: 120, sc: [0.8, 1.2] }, { t: 'tuft', d: 1.4, near: 1, far: 25, sc: [0.6, 1.1] }],
    props: { hay: 0.8, chevron: 0.7, building: 'redcottage', buildings: 0.3, crowd: ['#ff0000', '#ffffff'], animals: 'moose', special: null },
    farMountains: { h: 220, snow: true, color: '#7a8aa6' },
  },
);
Object.assign(COURSE_ROWS, {
  scotland: [C('St Andrews Approach', 2.4, 'mixed', 'morning', 'overcast'), C('Heather Hazard', 2.9, 'twisty', 'day', 'rain'), C('Loch Lomond Lob', 3.3, 'fast', 'dusk', 'clear'), C('Glen Gimme', 3.7, 'jumps', 'day', 'fog'), C('Old Course Odyssey', 4.2, 'mixed', 'dusk', 'rain')],
  montana: [C('Big Sky Birdie', 2.5, 'fast', 'day', 'clear'), C('Ponderosa Par', 2.9, 'mixed', 'morning', 'clear'), C('Ranch Road Rough', 3.3, 'jumps', 'day', 'dust'), C('Glacier Gap Wedge', 3.8, 'twisty', 'dusk', 'clear'), C('Yellowstone Long Drive', 4.4, 'fast', 'dusk', 'overcast')],
  iceland: [C('Lava Field Lob', 2.3, 'mixed', 'day', 'overcast'), C('Geyser Gimme', 2.8, 'technical', 'morning', 'fog'), C('Glacier River Splash', 3.2, 'fast', 'day', 'clear'), C('Black Sand Bunker', 3.6, 'jumps', 'night', 'clear'), C('Midnight Volcano Eagle', 4.1, 'mixed', 'dusk', 'snow')],
  chile: [C('Atacama Approach', 2.5, 'fast', 'day', 'clear'), C('Salt Flat Slice', 3.0, 'fast', 'morning', 'dust'), C('Valley of the Moon', 3.4, 'technical', 'dusk', 'clear'), C('Volcano Dogleg', 3.8, 'jumps', 'day', 'dust'), C('Desert Star Albatross', 4.4, 'mixed', 'night', 'clear')],
  norway: [C('Fjord Opener', 2.4, 'mixed', 'day', 'clear'), C('Troll Road Shank', 2.8, 'hairpins', 'morning', 'snow'), C('Frozen Fjord Links', 3.3, 'fast', 'dusk', 'clear'), C('Boathouse Bogey', 3.7, 'twisty', 'night', 'clear'), C('Aurora Eagle', 4.2, 'fast', 'night', 'snow')],
  croatia: [C('Dalmatian Drive', 2.2, 'twisty', 'day', 'clear'), C('Cypress Chip-In', 2.7, 'technical', 'morning', 'clear'), C('Adriatic Approach', 3.1, 'mixed', 'dusk', 'clear'), C('Stone Wall Slice', 3.5, 'hairpins', 'day', 'overcast'), C('Coastal Albatross', 4.0, 'twisty', 'dusk', 'rain')],
  argentina: [C('Córdoba Chip Shot', 2.4, 'mixed', 'day', 'clear'), C('Pampas Pitch', 2.9, 'fast', 'morning', 'dust'), C('River Ford Fairway', 3.3, 'technical', 'day', 'overcast'), C('El Cóndor Carry', 3.8, 'jumps', 'dusk', 'clear'), C('Mina Clavero Mulligan', 4.3, 'mixed', 'day', 'rain')],
  newzealand: [C('Waitomo Wedge', 2.5, 'mixed', 'day', 'clear'), C('Fern Gully Fairway', 2.9, 'twisty', 'morning', 'fog'), C('Paddock Par Five', 3.3, 'fast', 'day', 'overcast'), C('Coastal Kiwi Carry', 3.8, 'jumps', 'dusk', 'clear'), C('Whanga Long Drive', 4.4, 'fast', 'dusk', 'rain')],
  morocco: [C('Kasbah Chip', 2.6, 'fast', 'day', 'clear'), C('Dune Bunker Blast', 3.0, 'jumps', 'morning', 'dust'), C('Oued Splash', 3.4, 'mixed', 'day', 'clear'), C('Erg Chebbi Eagle', 3.9, 'jumps', 'dusk', 'dust'), C('Sahara Night Albatross', 4.5, 'fast', 'night', 'clear')],
  canada: [C('Maple Leaf Lob', 2.4, 'mixed', 'day', 'clear'), C('Logging Road Lie', 2.9, 'twisty', 'morning', 'overcast'), C('Lakeside Loonie', 3.3, 'fast', 'dusk', 'clear'), C('First Snow Shank', 3.7, 'jumps', 'day', 'snow'), C('Northern Woods Eagle', 4.3, 'mixed', 'night', 'snow')],
});
WORLDS.forEach((w, wi) => {
  w.index = wi;
  w.courses = COURSE_ROWS[w.id].map((c, ci) => Object.assign(c, { index: ci, world: wi, id: w.id + '-' + (ci + 1) }));
});
const ALL_COURSES = WORLDS.flatMap((w) => w.courses);
function courseById(id) { return ALL_COURSES.find((c) => c.id === id); }

// ---- 02_data_vehicles.js
// ============================================================================
//  Vehicle classes and models
// ============================================================================
// surface order: tarmac, gravel, snow, ice, mud, sand, grass, dirt, rocky, water
const CLASSES = [
  { id: 'cart', name: 'Golf Carts', one: 'Golf Cart', desc: 'Electric two- and four-seaters, rally-tuned and overvolted.',
    surf: [1.0, 0.92, 0.78, 0.78, 0.82, 0.82, 0.98, 0.92, 0.86, 0.5], crr: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  { id: 'mower', name: 'Riding Mowers', one: 'Riding Mower', desc: 'Lawn tractors and zero-turns with the deck raised and the governor removed.',
    surf: [0.92, 0.94, 0.86, 0.8, 0.92, 0.86, 1.12, 0.94, 0.86, 0.5], crr: [1, 1, 1, 1, 1, 1, 0.9, 1, 1, 1] },
  { id: 'kart', name: 'Go-Karts', one: 'Go-Kart', desc: 'Low, light and savage on tarmac. Sprint karts suffer on loose ground; fun karts cope.',
    surf: [1.2, 0.8, 0.66, 0.62, 0.66, 0.66, 0.84, 0.82, 0.74, 0.4], crr: [1, 1.4, 1.3, 1, 1.5, 1.6, 1.3, 1.4, 1.6, 1.5] },
  { id: 'atv', name: 'Four-Wheelers', one: 'Four-Wheeler', desc: 'Quad bikes: light, punchy, built for jumps and the rough stuff.',
    surf: [0.92, 1.05, 0.96, 0.86, 1.1, 1.0, 1.02, 1.05, 1.05, 0.6], crr: [1, 0.9, 1, 1, 0.85, 0.9, 0.9, 0.9, 0.9, 1] },
  { id: 'utv', name: 'Side-by-Sides', one: 'Side-by-Side', desc: 'Long-travel UTVs with four-wheel drive. Fast, heavy and stable.',
    surf: [0.95, 1.05, 0.96, 0.86, 1.06, 1.05, 1.0, 1.05, 1.06, 0.6], crr: [1, 0.9, 1, 1, 0.85, 0.85, 0.9, 0.9, 0.85, 1] },
  { id: 'buggy', name: 'Dune Buggies', one: 'Dune Buggy', desc: 'Rear-engined buggies and sand rails. Kings of the sand, nervous on ice.',
    surf: [0.96, 1.0, 0.82, 0.76, 0.92, 1.22, 0.96, 1.0, 0.96, 0.5], crr: [1, 1, 1, 1, 1, 0.6, 1, 1, 1, 1] },
  { id: 'kei', name: 'Mini Trucks', one: 'Mini Truck', desc: 'Tiny Japanese-style trucks. Narrow, tall and surprisingly quick.',
    surf: [1.0, 0.96, 0.86, 0.8, 0.9, 0.86, 0.92, 0.96, 0.92, 0.5], crr: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  { id: 'tuktuk', name: 'Tuk-Tuks', one: 'Tuk-Tuk', desc: 'Three wheels and a lot of confidence. Tippy in fast corners.',
    surf: [1.0, 0.9, 0.76, 0.72, 0.8, 0.8, 0.9, 0.9, 0.85, 0.4], crr: [1, 1.05, 1.1, 1, 1.1, 1.2, 1.05, 1.05, 1.1, 1] },
  { id: 'sled', name: 'Snowmobiles', one: 'Snowmobile', desc: 'Ski and track. Untouchable on snow and ice, painful anywhere else.',
    surf: [0.62, 0.7, 1.32, 1.22, 0.82, 0.86, 0.84, 0.7, 0.6, 0.8], crr: [7, 4, 1, 0.9, 2, 2.6, 2, 4, 5.5, 2] },
  { id: 'tractor', name: 'Compact Tractors', one: 'Compact Tractor', desc: 'Slow, heavy and nearly indestructible. Mud is their natural habitat.',
    surf: [0.86, 1.0, 1.0, 0.9, 1.32, 1.06, 1.06, 1.0, 1.06, 0.7], crr: [1, 0.85, 0.9, 1, 0.55, 0.75, 0.8, 0.85, 0.8, 0.6] },
];
const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c]));

// mass kg, kw, top km/h, wb wheelbase m, tr track m, cg height m, fw front weight share,
// lock deg, drive RWD/AWD(front share), dur durability, rough (0-1 suspension quality)
// susp [sag, compression travel, droop travel, damping ratio]
// dims [length, width, height], wr wheel radius [front, rear], ww wheel width [front, rear]
const VEHICLES = [
  // ---- Golf carts
  { id: 'fairway_flyer', cls: 'cart', name: 'Fairway Flyer', model: 'cart', desc: 'The classic two-seater with a canopy roof. Balanced, forgiving and quicker than it looks.',
    mass: 430, kw: 21, top: 104, wb: 1.66, tr: 1.02, cg: 0.55, fw: 0.45, lock: 32, drive: 'RWD', dur: 1.0, rough: 0.5, susp: [0.07, 0.11, 0.1, 0.45],
    dims: [2.45, 1.22, 1.85], wr: [0.27, 0.27], ww: [0.18, 0.19], paint: ['#f4f4ee', '#1f7a3a'], engine: 'electric' },
  { id: 'bogey_blaster', cls: 'cart', name: 'Bogey Blaster', model: 'cart_lifted', desc: 'Lifted four-seater on knobbly tyres. Slower on tarmac, a brute on loose ground.',
    mass: 520, kw: 24, top: 96, wb: 1.9, tr: 1.12, cg: 0.72, fw: 0.45, lock: 33, drive: 'RWD', dur: 1.25, rough: 0.85, susp: [0.09, 0.17, 0.15, 0.45],
    dims: [2.9, 1.3, 2.05], wr: [0.34, 0.34], ww: [0.22, 0.22], paint: ['#2b4a2f', '#e8c33a'], engine: 'electric', surfAdj: { 0: 0.95, 1: 1.08, 4: 1.1, 7: 1.06, 8: 1.06 } },
  { id: 'back_nine_bullet', cls: 'cart', name: 'Back Nine Bullet', model: 'cart_sport', desc: 'Slammed, stripped and overvolted. Blistering on tarmac, twitchy on gravel.',
    mass: 380, kw: 25, top: 118, wb: 1.6, tr: 1.06, cg: 0.45, fw: 0.45, lock: 30, drive: 'RWD', dur: 0.85, rough: 0.3, susp: [0.05, 0.07, 0.07, 0.5],
    dims: [2.4, 1.22, 1.3], wr: [0.25, 0.25], ww: [0.2, 0.22], paint: ['#d11f2b', '#111111'], engine: 'electric', surfAdj: { 0: 1.08, 1: 0.93, 7: 0.94 } },
  // ---- Riding mowers
  { id: 'turf_tornado', cls: 'mower', name: 'Turf Tornado', model: 'mower_tractor', desc: 'A classic lawn tractor with a hot-rodded single-cylinder. Torquey and steady.',
    mass: 360, kw: 17, top: 92, wb: 1.25, tr: 0.95, cg: 0.55, fw: 0.4, lock: 36, drive: 'RWD', dur: 1.05, rough: 0.55, susp: [0.05, 0.08, 0.08, 0.4],
    dims: [1.85, 1.15, 1.25], wr: [0.22, 0.32], ww: [0.15, 0.22], paint: ['#3a8f2a', '#f2c230'], engine: 'single' },
  { id: 'zero_turn_zephyr', cls: 'mower', name: 'Zero-Turn Zephyr', model: 'mower_zt', desc: 'Lap-bar zero-turn. Spins on a dime through hairpins, nervous at full speed.',
    mass: 330, kw: 18, top: 88, wb: 1.05, tr: 1.05, cg: 0.5, fw: 0.36, lock: 52, drive: 'RWD', dur: 0.95, rough: 0.5, susp: [0.05, 0.08, 0.08, 0.4],
    dims: [1.75, 1.25, 1.2], wr: [0.18, 0.33], ww: [0.12, 0.24], paint: ['#ef7d1a', '#1b1b1b'], engine: 'vtwin', izK: 0.13, gripF: 0.94, pivot: true },
  { id: 'mulch_monster', cls: 'mower', name: 'Mulch Monster', model: 'mower_garden', desc: 'Heavy-duty garden tractor. Tough as nails, hard to stop, happy in the rough.',
    mass: 520, kw: 23, top: 95, wb: 1.45, tr: 1.05, cg: 0.62, fw: 0.42, lock: 34, drive: 'RWD', dur: 1.45, rough: 0.65, susp: [0.06, 0.1, 0.09, 0.42],
    dims: [2.15, 1.25, 1.4], wr: [0.26, 0.38], ww: [0.17, 0.26], paint: ['#c9b21a', '#2a5d1f'], engine: 'vtwin' },
  // ---- Go-karts
  { id: 'apex_imp', cls: 'kart', name: 'Apex Imp', model: 'kart_sprint', desc: 'A sprint kart with a screaming two-stroke. Ferocious on tarmac, miserable off it.',
    mass: 175, kw: 16, top: 128, wb: 1.05, tr: 1.1, cg: 0.28, fw: 0.42, lock: 26, drive: 'RWD', dur: 0.7, rough: 0.1, susp: [0.02, 0.035, 0.03, 0.6],
    dims: [1.85, 1.35, 0.75], wr: [0.14, 0.15], ww: [0.14, 0.2], paint: ['#1e88e5', '#ffeb3b'], engine: 'kart2', izK: 0.17 },
  { id: 'dirt_dart', cls: 'kart', name: 'Dirt Dart', model: 'kart_fun', desc: 'Off-road fun kart with a roll cage and long-travel shocks. Loves a jump.',
    mass: 260, kw: 19, top: 112, wb: 1.4, tr: 1.25, cg: 0.42, fw: 0.42, lock: 30, drive: 'RWD', dur: 1.0, rough: 0.8, susp: [0.08, 0.18, 0.15, 0.45],
    dims: [2.2, 1.45, 1.35], wr: [0.26, 0.3], ww: [0.18, 0.24], paint: ['#7cb342', '#212121'], engine: 'single', surfAdj: { 1: 1.15, 4: 1.15, 5: 1.15, 6: 1.1, 7: 1.15, 8: 1.15 }, crrAdj: 0.7 },
  // ---- ATVs
  { id: 'quad_squad', cls: 'atv', name: 'Quad Squad', model: 'atv_sport', desc: 'A sport quad: light, punchy and happiest in the air.',
    mass: 280, kw: 26, top: 112, wb: 1.25, tr: 1.15, cg: 0.6, fw: 0.45, lock: 34, drive: 'RWD', dur: 0.95, rough: 0.85, susp: [0.08, 0.2, 0.15, 0.45],
    dims: [1.85, 1.2, 1.15], wr: [0.27, 0.28], ww: [0.18, 0.24], paint: ['#e53935', '#fafafa'], engine: 'single', izK: 0.16, gearbox: { type: 'manual', n: 5, shift: 0.12 } },
  { id: 'mud_mule', cls: 'atv', name: 'Mud Mule', model: 'atv_util', desc: 'A 4x4 utility quad with racks and a winch. Unstoppable in mud.',
    mass: 380, kw: 25, top: 100, wb: 1.3, tr: 1.0, cg: 0.68, fw: 0.47, lock: 34, drive: 'AWD', front: 0.45, dur: 1.2, rough: 0.9, susp: [0.09, 0.2, 0.15, 0.45],
    dims: [2.1, 1.2, 1.25], wr: [0.3, 0.3], ww: [0.22, 0.24], paint: ['#4e5b31', '#c0a060'], engine: 'single' },
  // ---- Side-by-sides
  { id: 'side_hustle', cls: 'utv', name: 'Side Hustle', model: 'utv_sport', desc: 'A long-travel sport side-by-side. Soaks up jumps and ruts at full throttle.',
    mass: 700, kw: 55, top: 120, wb: 2.3, tr: 1.6, cg: 0.62, fw: 0.42, lock: 32, drive: 'AWD', front: 0.4, dur: 1.15, rough: 1.0, susp: [0.1, 0.28, 0.2, 0.45],
    dims: [3.1, 1.65, 1.75], wr: [0.38, 0.38], ww: [0.25, 0.27], paint: ['#ff6f00', '#263238'], engine: 'twin' },
  { id: 'ranch_hand', cls: 'utv', name: 'Ranch Hand', model: 'utv_util', desc: 'A utility side-by-side with a cargo bed. Tough, sure-footed and comfortable.',
    mass: 760, kw: 45, top: 105, wb: 2.1, tr: 1.5, cg: 0.7, fw: 0.45, lock: 34, drive: 'AWD', front: 0.45, dur: 1.4, rough: 0.9, susp: [0.1, 0.22, 0.17, 0.45],
    dims: [3.0, 1.55, 1.95], wr: [0.34, 0.34], ww: [0.23, 0.24], paint: ['#8d1c1c', '#d7ccc8'], engine: 'twin' },
  // ---- Dune buggies
  { id: 'sand_flea', cls: 'buggy', name: 'Sand Flea', model: 'buggy_beach', desc: 'A fibreglass beach buggy with an air-cooled flat-four. Loves sand, hates ice.',
    mass: 620, kw: 48, top: 118, wb: 2.0, tr: 1.4, cg: 0.5, fw: 0.4, lock: 32, drive: 'RWD', dur: 0.95, rough: 0.75, susp: [0.08, 0.2, 0.15, 0.45],
    dims: [3.2, 1.6, 1.3], wr: [0.3, 0.36], ww: [0.18, 0.3], paint: ['#26c6da', '#fff176'], engine: 'flat4' },
  { id: 'rail_rattler', cls: 'buggy', name: 'Rail Rattler', model: 'buggy_rail', desc: 'A tube-frame sand rail with a big engine hanging off the back.',
    mass: 560, kw: 60, top: 124, wb: 2.4, tr: 1.55, cg: 0.55, fw: 0.38, lock: 31, drive: 'RWD', dur: 0.9, rough: 0.92, susp: [0.1, 0.26, 0.2, 0.45],
    dims: [3.4, 1.7, 1.55], wr: [0.32, 0.4], ww: [0.18, 0.32], paint: ['#c62828', '#ffca28'], engine: 'flat4' },
  // ---- Mini trucks
  { id: 'tiny_hauler', cls: 'kei', name: 'Tiny Hauler', model: 'kei', desc: 'A kei mini truck. Narrow, tall and surprisingly quick between the trees.',
    mass: 750, kw: 40, top: 108, wb: 1.9, tr: 1.25, cg: 0.75, fw: 0.5, lock: 34, drive: 'RWD', dur: 1.2, rough: 0.55, susp: [0.07, 0.12, 0.1, 0.45],
    dims: [3.3, 1.45, 1.85], wr: [0.28, 0.28], ww: [0.17, 0.17], paint: ['#eceff1', '#455a64'], engine: 'kei3' },
  { id: 'kei_kaiju', cls: 'kei', name: 'Kei Kaiju', model: 'kei_lifted', desc: 'A lifted 4x4 mini truck on mud tyres, with a light bar on the roof.',
    mass: 820, kw: 44, top: 104, wb: 1.9, tr: 1.35, cg: 0.9, fw: 0.5, lock: 34, drive: 'AWD', front: 0.45, dur: 1.35, rough: 0.85, susp: [0.1, 0.2, 0.15, 0.45],
    dims: [3.4, 1.5, 2.15], wr: [0.36, 0.36], ww: [0.22, 0.22], paint: ['#2e7d32', '#ffb300'], engine: 'kei3' },
  // ---- Tuk-tuks
  { id: 'tuktuk_turbo', cls: 'tuktuk', name: 'Tuk-Tuk Turbo', model: 'tuk', desc: 'Three wheels, one dream. Lift a wheel in fast corners and hope.',
    mass: 380, kw: 20, top: 96, wb: 1.95, tr: 1.15, cg: 0.7, fw: 0.35, lock: 34, drive: 'RWD', dur: 0.9, rough: 0.5, susp: [0.06, 0.1, 0.08, 0.45],
    dims: [2.7, 1.3, 1.75], wr: [0.22, 0.22], ww: [0.13, 0.14], paint: ['#ffd600', '#1b5e20'], engine: 'tuk2', three: true, tip: 0.78 },
  { id: 'rickshaw_rocket', cls: 'tuktuk', name: 'Rickshaw Rocket', model: 'tuk_sport', desc: 'Lowered, widened and turbocharged. Still only three wheels.',
    mass: 360, kw: 26, top: 108, wb: 2.0, tr: 1.3, cg: 0.58, fw: 0.35, lock: 33, drive: 'RWD', dur: 0.85, rough: 0.5, susp: [0.05, 0.09, 0.07, 0.5],
    dims: [2.8, 1.45, 1.55], wr: [0.23, 0.24], ww: [0.15, 0.17], paint: ['#00897b', '#ff4081'], engine: 'tuk2', three: true, tip: 0.92, turbo: 0.24 },
  // ---- Snowmobiles
  { id: 'frost_bite', cls: 'sled', name: 'Frost Bite', model: 'sled_trail', desc: 'A trail sled. Rules the snow and ice, scrapes and groans everywhere else.',
    mass: 260, kw: 45, top: 120, wb: 1.7, tr: 1.05, cg: 0.5, fw: 0.42, lock: 30, drive: 'RWD', dur: 0.9, rough: 0.7, susp: [0.08, 0.22, 0.15, 0.45],
    dims: [3.0, 1.2, 1.25], wr: [0.2, 0.2], ww: [0.18, 0.4], paint: ['#5e35b1', '#e0e0e0'], engine: 'sled2', ski: true, gripR: 1.12 },
  { id: 'powder_hound', cls: 'sled', name: 'Powder Hound', model: 'sled_mtn', desc: 'A mountain sled with a long, paddled track for maximum bite.',
    mass: 280, kw: 50, top: 116, wb: 1.9, tr: 1.0, cg: 0.55, fw: 0.4, lock: 30, drive: 'RWD', dur: 0.95, rough: 0.75, susp: [0.09, 0.24, 0.16, 0.45],
    dims: [3.4, 1.15, 1.3], wr: [0.2, 0.2], ww: [0.18, 0.4], paint: ['#00acc1', '#212121'], engine: 'sled2', ski: true, gripR: 1.2 },
  // ---- Compact tractors
  { id: 'hay_maker', cls: 'tractor', name: 'Hay Maker', model: 'tractor', desc: 'A compact utility tractor. Slow, but almost nothing can stop it.',
    mass: 900, kw: 30, top: 70, wb: 1.6, tr: 1.2, cg: 0.8, fw: 0.4, lock: 38, drive: 'AWD', front: 0.4, dur: 1.8, rough: 0.85, susp: [0.05, 0.1, 0.1, 0.4],
    dims: [2.7, 1.4, 2.2], wr: [0.34, 0.55], ww: [0.2, 0.32], paint: ['#c62828', '#eeeeee'], engine: 'diesel' },
  { id: 'plow_king', cls: 'tractor', name: 'Plow King', model: 'tractor_loader', desc: 'Turbo-diesel with a cab and a front loader. Ploughs on through anything.',
    mass: 1050, kw: 38, top: 76, wb: 1.7, tr: 1.3, cg: 0.85, fw: 0.48, lock: 36, drive: 'AWD', front: 0.45, dur: 2.0, rough: 0.85, susp: [0.05, 0.1, 0.1, 0.4],
    dims: [3.4, 1.5, 2.4], wr: [0.38, 0.6], ww: [0.22, 0.34], paint: ['#1565c0', '#fdd835'], engine: 'diesel', turbo: 0.2 },
];
// transmissions by class: single-speed (electric / direct drive), CVT (belt or hydrostatic), manual n-speed
const GEARBOX = {
  cart: { type: 'single', name: 'Single-speed electric' }, mower: { type: 'cvt', name: 'Hydrostatic' }, kart: { type: 'single', name: 'Direct drive' },
  atv: { type: 'cvt', name: 'CVT' }, utv: { type: 'cvt', name: 'CVT' }, buggy: { type: 'manual', n: 4, shift: 0.22, name: '4-speed' },
  kei: { type: 'manual', n: 5, shift: 0.2, name: '5-speed' }, tuktuk: { type: 'manual', n: 4, shift: 0.24, name: '4-speed' },
  sled: { type: 'cvt', name: 'CVT' }, tractor: { type: 'manual', n: 6, shift: 0.3, name: '6-speed shuttle' },
};
function gearboxOf(veh) { const g = Object.assign({}, GEARBOX[veh.cls] || GEARBOX.atv, veh.gearbox || {}); if (veh.gearbox && veh.gearbox.n) g.name = veh.gearbox.n + '-speed'; return g; }
const VEHICLE_BY_ID = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));
function vehiclesOfClass(cls) { return VEHICLES.filter((v) => v.cls === cls); }

// rating helpers for the garage (0..1)
function vehicleRatings(v) {
  const pw = v.kw * 1000 / v.mass;
  return {
    speed: clamp((v.top - 60) / 75, 0.05, 1),
    accel: clamp((pw - 30) / 70, 0.05, 1),
    grip: clamp(((CLASS_BY_ID[v.cls].surf.slice(0, 9).reduce((a, b) => a + b, 0) / 9) - 0.75) / 0.4, 0.05, 1),
    handling: clamp(0.35 + (v.lock - 26) / 40 + (0.7 - v.cg) * 0.6 + (1.4 - v.wb) * 0.25, 0.05, 1),
    tough: clamp((v.dur - 0.6) / 1.5, 0.05, 1),
    rough: clamp(v.rough, 0.05, 1),
  };
}

// ---- 03_data_game.js
// ============================================================================
//  Crews, rivals, difficulty, points, credits
// ============================================================================
// grip perks are keyed by surface index (see SURF)
const CREWS = [
  { id: 'fairway', team: 'Team Fairway', driver: 'Chip Shotwell', codriver: 'Penny Putter', flag: '🇺🇸', skill: 0.985,
    colors: { suit: '#0f5a2f', helmet: '#ffffff', stripe: '#ffd400', helmet2: '#ffd400', primary: '#f4f4ee', secondary: '#1f7a3a' },
    perk: 'All-rounders: +5% credits and repairs take 10% less time', credits: 1.05, repair: 0.9, voice: { lang: 'en-US', rate: 1.2, pitch: 1.1 }, fav: ['cart', 'mower', 'utv'] },
  { id: 'clippings', team: 'Clippings Racing', driver: 'Mo Lawnson', codriver: 'Edgar Edgington', flag: '🇬🇧', skill: 1.0,
    colors: { suit: '#2e7d32', helmet: '#c5e1a5', stripe: '#ffffff', helmet2: '#ffffff', primary: '#3a8f2a', secondary: '#f2c230' },
    perk: 'Groundskeepers: +6% grip on fairway grass and mud', grip: { 4: 1.06, 6: 1.06 }, voice: { lang: 'en-GB', rate: 1.18, pitch: 0.95 }, fav: ['mower', 'tractor'] },
  { id: 'bunker', team: 'Bunker Busters', driver: 'Sandy Trapp', codriver: 'Dune Wilder', flag: '🇦🇺', skill: 0.995,
    colors: { suit: '#e65100', helmet: '#ffe0b2', stripe: '#3e2723', helmet2: '#ffcc80', primary: '#f6c453', secondary: '#7a3a1e' },
    perk: 'Sand specialists: +8% grip on sand and red dirt', grip: { 5: 1.08, 7: 1.08 }, voice: { lang: 'en-AU', rate: 1.22, pitch: 1.0 }, fav: ['buggy', 'cart'] },
  { id: 'snowplough', team: 'Snowplough Pros', driver: 'Juha Grasskinen', codriver: 'Lars Lawnberg', flag: '🇫🇮', skill: 0.975,
    colors: { suit: '#0d47a1', helmet: '#e3f2fd', stripe: '#ffffff', helmet2: '#bbdefb', primary: '#e3f2fd', secondary: '#0d47a1' },
    perk: 'Ice dancers: +8% grip on snow and ice', grip: { 2: 1.08, 3: 1.08 }, voice: { lang: 'en-GB', rate: 1.15, pitch: 0.9 }, fav: ['sled', 'atv', 'mower'] },
  { id: 'tarmac', team: 'Tarmac Tee Party', driver: 'Pierre Pelouse', codriver: 'Chloé Chipshot', flag: '🇫🇷', skill: 0.99,
    colors: { suit: '#1a237e', helmet: '#ffffff', stripe: '#e53935', helmet2: '#e53935', primary: '#1a237e', secondary: '#ffffff' },
    perk: 'Asphalt artists: +5% grip on tarmac', grip: { 0: 1.05 }, voice: { lang: 'en-GB', rate: 1.25, pitch: 1.15 }, fav: ['kart', 'cart'] },
  { id: 'hedge', team: 'Hedge Fund Motorsport', driver: 'Holly Hedges', codriver: 'Rusty Blades', flag: '🇨🇦', skill: 1.01,
    colors: { suit: '#b71c1c', helmet: '#ffffff', stripe: '#212121', helmet2: '#ffcdd2', primary: '#b71c1c', secondary: '#212121' },
    perk: 'Bulletproof: 20% less damage from every hit', tough: 1.25, voice: { lang: 'en-US', rate: 1.18, pitch: 1.05 }, fav: ['tractor', 'kei', 'utv'] },
  { id: 'divot', team: 'Divot Dynamics', driver: 'Ingrid Iron', codriver: 'Petra Putt', flag: '🇳🇴', skill: 1.0,
    colors: { suit: '#4a148c', helmet: '#e1bee7', stripe: '#ffd400', helmet2: '#ffd400', primary: '#6a1b9a', secondary: '#ffd400' },
    perk: 'Big sponsor: +20% credits', credits: 1.2, voice: { lang: 'en-GB', rate: 1.2, pitch: 1.2 }, fav: ['utv', 'atv'] },
  { id: 'backnine', team: 'Back Nine Brothers', driver: 'Bogey McDrift', codriver: 'Birdie McDrift', flag: '🇮🇪', skill: 0.97,
    colors: { suit: '#1b5e20', helmet: '#ff9800', stripe: '#ffffff', helmet2: '#ffffff', primary: '#1b5e20', secondary: '#ff9800' },
    perk: 'Early calls: pace notes arrive sooner, and +5 minutes of service time', lead: 1.3, service: 5, voice: { lang: 'en-IE', rate: 1.2, pitch: 1.0 }, fav: ['cart', 'buggy'] },
  { id: 'rough', team: 'Rough Riders', driver: 'Axel Mulch', codriver: 'Fern Hollis', flag: '🇲🇽', skill: 0.98,
    colors: { suit: '#5d4037', helmet: '#d7ccc8', stripe: '#ff7043', helmet2: '#ff7043', primary: '#8d6e63', secondary: '#263238' },
    perk: 'Rough-road pros: 40% fewer punctures, +4% grip on gravel and rocks', puncture: 0.6, grip: { 1: 1.04, 8: 1.04 }, voice: { lang: 'en-US', rate: 1.15, pitch: 0.92 }, fav: ['atv', 'utv', 'mower'] },
  { id: 'albatross', team: 'Albatross Autosport', driver: 'Kenji Kaddie', codriver: 'Mei Mashie', flag: '🇯🇵', skill: 0.965,
    colors: { suit: '#ffffff', helmet: '#d32f2f', stripe: '#111111', helmet2: '#111111', primary: '#ffffff', secondary: '#d32f2f' },
    perk: 'Night owls: brighter rally lights and +3% grip after dark', night: 1.03, lights: 1.6, voice: { lang: 'en-GB', rate: 1.25, pitch: 1.1 }, fav: ['kei', 'tuktuk', 'cart'] },
  { id: 'hedgerow', team: 'Hedgerow Privateers', driver: 'Hank Hedgerow', codriver: 'Greta Greenskeeper', flag: '🇿🇦', skill: 1.03,
    colors: { suit: '#827717', helmet: '#f0f4c3', stripe: '#33691e', helmet2: '#c0ca33', primary: '#c0ca33', secondary: '#33691e' },
    perk: 'Underdogs: +10% credits and free tyre changes', credits: 1.1, voice: { lang: 'en-ZA', rate: 1.2, pitch: 1.0 }, fav: ['tractor', 'mower'] },
  { id: 'fullsend', team: 'Full Send Garage', driver: 'Clint Clippings', codriver: 'Divot Dan', flag: '🇧🇷', skill: 0.99,
    colors: { suit: '#00695c', helmet: '#ffeb3b', stripe: '#1de9b6', helmet2: '#1de9b6', primary: '#00bfa5', secondary: '#ffeb3b' },
    perk: 'Daredevils: +4% engine power, but 10% more damage', power: 1.04, tough: 0.9, voice: { lang: 'en-US', rate: 1.3, pitch: 1.2 }, fav: ['buggy', 'kart', 'atv'] },
];
const CREW_BY_ID = Object.fromEntries(CREWS.map((c) => [c.id, c]));

// rival pace = reference time × level × crew skill × noise
const DIFFICULTY = [
  { id: 'rookie', name: 'Rookie', pace: 1.34 },
  { id: 'amateur', name: 'Amateur', pace: 1.25 },
  { id: 'pro', name: 'Pro', pace: 1.17 },
  { id: 'champion', name: 'Champion', pace: 1.1 },
  { id: 'legend', name: 'Legend', pace: 1.045 },
];
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const PS_POINTS = [5, 4, 3, 2, 1];
const SEASON_LEN = [{ id: 3, name: 'Short', desc: '3 stages per rally' }, { id: 5, name: 'Standard', desc: '5 stages per rally' }, { id: 10, name: 'Full', desc: 'every stage of each rally' }];

function stagePicks(n, total) {
  total = total || 10;
  if (n >= total) return Array.from({ length: total }, (_, i) => i);
  const out = [];
  for (let k = 0; k < n; k++) out.push(Math.round((k * (total - 1)) / (n - 1)));
  return out;
}
// vehicle a rival drives in a given class (or open) championship
function rivalVehicle(crew, cls, worldIdx, avail) {
  const pool = (cls === 'open' ? avail : avail.filter((v) => v.cls === cls));
  if (!pool.length) return avail[0];
  let favs = pool.filter((v) => crew.fav.includes(v.cls));
  if (!favs.length) favs = pool;
  const k = (hashStr(crew.id + ':' + worldIdx) >>> 0) % favs.length;
  return favs[k];
}

// Simulated rival results for one stage. Returns [{crew, veh, time, splits:[], note}]
function simulateRivals(st, field, diffIdx, seedKey, cache) {
  const rng = new RNG(hashStr(seedKey));
  const D = DIFFICULTY[diffIdx] || DIFFICULTY[2];
  cache = cache || {};
  const out = [];
  for (const r of field) {
    const key = r.veh.id;
    if (!cache[key]) {
      const P = makeCarParams(r.veh, { weather: st.course.weather, crew: r.crew });
      cache[key] = stageRefTime(st, P);
    }
    const ref = cache[key];
    let pace = D.pace * r.crew.skill * (1 + rng.gauss() * 0.014);
    let t = ref.total * pace, note = '';
    const roll = rng.next();
    if (roll < 0.006) { t += 300; note = 'Retired (Super Rally +5:00)'; }
    else if (roll < 0.03) { t += rng.range(18, 55); note = 'Went off'; }
    else if (roll < 0.1) { t += rng.range(2.5, 11); note = 'Spin'; }
    const splits = ref.splits.map((sp) => sp * pace * (1 + rng.gauss() * 0.006));
    out.push({ crew: r.crew, veh: r.veh, time: t, splits, note });
  }
  return out;
}

const CREDIT_BONUS = { mul: 1 };
function creditsForStage(pos, fieldSize, mode, crew, clean) {
  const base = [700, 500, 400, 320, 260, 220, 190, 160, 140, 120, 110, 100][pos] || 90;
  let c = base + (clean ? 120 : 0);
  if (mode === 'quick') c *= 0.6;
  if (mode === 'tt') c = 150;
  return Math.round(c * ((crew && crew.credits) || 1) * CREDIT_BONUS.mul);
}

// ---- garage ------------------------------------------------------------------
const MODS = [
  { id: 'engine', name: 'Engine / motor', desc: 'More power and a higher top speed', cost: [1500, 3500, 7000], eff: ['+7% power, +3% top speed', '+14% power, +6% top speed', '+22% power, +10% top speed'] },
  { id: 'drivetrain', name: 'Drivetrain', desc: 'Stronger pull out of slow corners', cost: [1200, 3000, 6000], eff: ['+5% pull', '+10% pull', '+15% pull'] },
  { id: 'tires', name: 'Tyre compound', desc: 'Stickier rubber on every surface', cost: [1000, 2500, 5000], eff: ['+3% grip', '+6% grip', '+9% grip'] },
  { id: 'suspension', name: 'Suspension', desc: 'Longer travel, calmer over bumps and landings', cost: [1200, 3000, 6000], eff: ['+15% travel', '+30% travel', '+45% travel'] },
  { id: 'brakes', name: 'Brakes', desc: 'Shorter stopping distances', cost: [800, 2000, 4000], eff: ['+12% braking', '+24% braking', '+36% braking'] },
  { id: 'weight', name: 'Weight reduction', desc: 'Strip it out: quicker everywhere', cost: [1000, 2500, 5500], eff: ['−4% weight', '−8% weight', '−12% weight'] },
  { id: 'turbo', name: 'Turbo / overvolt kit', desc: 'Forced induction (or a hotter battery pack on electrics). Big power once it spools up', cost: [1800, 4000, 8000], eff: ['+8% power, a little turbo lag', '+16% power, more lag', '+25% power, most lag'] },
  { id: 'cooling', name: 'Cooling', desc: 'Bigger radiator and oil cooler: the engine runs cooler and resists overheating', cost: [700, 1600, 3200], eff: ['−12% heat', '−24% heat', '−36% heat'] },
  { id: 'armor', name: 'Skid plates & armour', desc: 'Shrug off rocks and trees (adds a little weight)', cost: [900, 2200, 4500], eff: ['+25% toughness', '+45% toughness', '+70% toughness'] },
];
const PALETTE = ['#f4f4ee', '#111111', '#7a7f86', '#c62828', '#e53935', '#ff6f00', '#ffb300', '#ffd600', '#c0ca33', '#43a047', '#1b5e20', '#00897b', '#00bcd4', '#1e88e5', '#0d47a1', '#3949ab', '#6a1b9a', '#d81b60', '#f48fb1', '#8d6e63', '#5d4037', '#c8a96a', '#b0bec5', '#263238'];
const PATTERNS = [
  { id: 'solid', name: 'Solid' }, { id: 'stripes', name: 'Racing stripes' }, { id: 'side', name: 'Side stripe' }, { id: 'twotone', name: 'Two-tone' },
  { id: 'checker', name: 'Checkered' }, { id: 'flames', name: 'Flames' }, { id: 'camo', name: 'Camo' }, { id: 'argyle', name: 'Argyle socks' },
  { id: 'plaid', name: 'Golf-pants plaid' }, { id: 'lightning', name: 'Lightning' }, { id: 'dots', name: 'Golf-ball dimples' }, { id: 'sponsor', name: 'Rally sponsor' },
  { id: 'tartan', name: 'Highland tartan' }, { id: 'hex', name: 'Hex carbon' }, { id: 'chevrons', name: 'Arrows' }, { id: 'sunburst', name: 'Retro sunset' },
];
const FINISHES = [{ id: 'gloss', name: 'Gloss' }, { id: 'matte', name: 'Matte' }, { id: 'metallic', name: 'Metallic' }, { id: 'chrome', name: 'Chrome' }, { id: 'pearl', name: 'Pearl' }];
const RIMS = ['#c9ccd1', '#1a1a1a', '#ffd400', '#e53935', '#1e88e5', '#43a047', '#ffffff', '#b8860b'];
const ACCESSORIES = [
  { id: 'lights', name: 'Rally light pod', cost: 400, desc: 'Four spotlights up front. Brighter night stages.' },
  { id: 'rack', name: 'Roof rack + spare', cost: 600, desc: 'Spare wheel and jerry can on top.' },
  { id: 'bullbar', name: 'Bull bar', cost: 500, desc: 'Tubular front guard (+5% toughness).' },
  { id: 'snorkel', name: 'Snorkel', cost: 700, desc: 'Halves the slowdown in water splashes.' },
  { id: 'flag', name: 'Golf flag antenna', cost: 150, desc: 'A pin flag on a whip. Essential.' },
  { id: 'wing', name: 'Rear wing', cost: 900, desc: 'Looks fast. Is it? Yes, slightly more rear grip.' },
  { id: 'mudflaps', name: 'Mud flaps', cost: 200, desc: 'Classic rally mud flaps.' },
  { id: 'underglow', name: 'Underglow', cost: 800, desc: 'Neon under the chassis in your secondary colour.' },
  { id: 'lightbar', name: 'LED light bar', cost: 650, desc: 'A full-width roof bar. Lights up night stages much further ahead.' },
  { id: 'beacon', name: 'Amber beacon', cost: 250, desc: 'A spinning amber beacon, like a proper farm vehicle.' },
  { id: 'golfbag', name: 'Golf bag', cost: 180, desc: 'A full set of clubs strapped on the back. Just in case.' },
  { id: 'cooler', name: 'Cooler box', cost: 150, desc: 'Drinks for the service park.' },
  { id: 'fenders', name: 'Fender flares', cost: 450, desc: 'Black wheel-arch flares for a wider stance.' },
  { id: 'towhook', name: 'Tow hooks', cost: 120, desc: 'Red rally tow hooks front and rear.' },
];
const HORNS = [{ id: 'beep', name: 'Cart beep' }, { id: 'honk', name: 'Tractor honk' }, { id: 'air', name: 'Air horn' }, { id: 'clown', name: 'Clown horn' }, { id: 'tune', name: 'Fanfare' }];
function garageOf(save, vid) {
  const g = save.garage || (save.garage = {});
  const r = g[vid] || (g[vid] = { mods: {}, paint: {}, acc: {}, owned: {}, setup: { gear: 0 }, tires: 'all' });
  if (!r.setup) r.setup = { gear: 0 };
  if (!r.log) r.log = { km: 0, stages: 0, top: 0, air: 0, wins: 0 };
  return r;
}
// vehicle mastery from the logbook: a level every 15 km, max 5; each level adds 3% credits
function masteryOf(log) { const km = (log && log.km) || 0; const lv = Math.min(5, Math.floor(km / 15)); return { lv, next: lv >= 5 ? null : (lv + 1) * 15, km, bonus: lv * 0.03 }; }
// setup presets by surface
const SETUP_PRESETS = {
  tarmac: { name: 'Tarmac', gear: 0.5, diff: 'lsd', bias: 0.6, steer: 1, ride: -1, springs: 1 },
  gravel: { name: 'Gravel', gear: 0, diff: 'lsd', bias: 0.62, steer: 0, ride: 0, springs: 0 },
  snow: { name: 'Snow & ice', gear: -0.5, diff: 'open', bias: 0.56, steer: 0, ride: 0, springs: -1 },
  rough: { name: 'Rough & jumps', gear: -0.5, diff: 'locked', bias: 0.64, steer: -1, ride: 1, springs: -1 },
};


// ---- 10_track.js
// ============================================================================
//  Stage generation (pure): centreline, elevation, surfaces, features
// ============================================================================
const DS = 2;            // sample spacing along the road (m)
const PRE_START = 50;    // road before the start line (m)
const RUN_OUT = 150;     // road after the flying finish (m)

class Stage {
  idxAtS(s) { return clamp(Math.round(s / DS), 0, this.N - 1); }
  // nearest point on the centreline, searching a window of samples around a hint
  locate(px, pz, hint, win, out) {
    const N = this.N, X = this.x, Z = this.z;
    let best = 1e18, bi = 0, bt = 0;
    const i0 = Math.max(0, hint - win), i1 = Math.min(N - 2, hint + win);
    for (let i = i0; i <= i1; i++) {
      const ax = X[i], az = Z[i], dx = X[i + 1] - ax, dz = Z[i + 1] - az;
      let t = ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t - px, qz = az + dz * t - pz, d2 = qx * qx + qz * qz;
      if (d2 < best) { best = d2; bi = i; bt = t; }
    }
    return this._fill(out, px, pz, bi, bt, Math.sqrt(best));
  }
  // global nearest using the spatial hash (returns null when nothing within maxR)
  nearest(px, pz, maxR, out) {
    const X = this.x, Z = this.z, N = this.N;
    let best = maxR * maxR, bi = -1, bt = 0;
    this.hash.query(px, pz, maxR, (i) => {
      if (i >= N - 1) return;
      const ax = X[i], az = Z[i], dx = X[i + 1] - ax, dz = Z[i + 1] - az;
      let t = ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t - px, qz = az + dz * t - pz, d2 = qx * qx + qz * qz;
      if (d2 < best) { best = d2; bi = i; bt = t; }
    });
    if (bi < 0) return null;
    return this._fill(out || {}, px, pz, bi, bt, Math.sqrt(best));
  }
  _fill(out, px, pz, i, t, dist) {
    const ax = this.x[i], az = this.z[i], dx = this.x[i + 1] - ax, dz = this.z[i + 1] - az;
    const L = Math.sqrt(dx * dx + dz * dz) || 1;
    out.i = i; out.t = t; out.dist = dist;
    out.lat = (-(px - ax) * dz + (pz - az) * dx) / L;   // + = right of travel
    out.s = (i + t) * DS;
    out.y = this.y[i] + (this.y[i + 1] - this.y[i]) * t;
    return out;
  }
  // ground height + surface for physics
  query(x, z, hint, out) {
    this.locate(x, z, hint, 14, out);
    const edge = this.hw + 0.6;
    if (out.dist <= edge) {
      out.h = out.y;
      out.surf = this.surf[out.i];
      out.onRoad = out.dist <= this.hw ? 1 : 0.6;
    } else {
      let h = this.terrain ? this.terrain.heightAt(x, z) : out.y - 0.3;
      let s = this.world.offroad;
      const wl = this.world.terrain.water;
      if (wl != null && h < wl) {
        if (this.world.terrain.waterType === 'ice') { h = wl; s = SURF.ICE; }
        else s = SURF.WATER;
      }
      out.h = h; out.surf = s; out.onRoad = 0;
    }
    return out;
  }
  posAt(s, lat) {
    const f = clamp(s / DS, 0, this.N - 1.001), i = Math.floor(f), t = f - i;
    const x = lerp(this.x[i], this.x[i + 1], t), z = lerp(this.z[i], this.z[i + 1], t);
    const h = this.hd[i] + wrapAngle(this.hd[i + 1] - this.hd[i]) * t;
    return { x: x - Math.cos(h) * lat, z: z + Math.sin(h) * lat, y: lerp(this.y[i], this.y[i + 1], t), h };
  }
}

// first successful generation attempt per course (pre-computed so stages load fast)
const COURSE_ATT = {"monaco-6":1,"mexico-5":1,"kenya-6":1,"finland-6":1,"finland-7":1,"finland-8":1,"greece-3":1,"greece-10":1,"wales-6":2,"wales-10":2,"japan-8":1,"croatia-4":1,"croatia-5":1,"argentina-5":1,"newzealand-5":1,"canada-4":1,"canada-5":1,"offroad-15":1};
function generateStage(world, course) {
  const base = hashStr(world.id + '/' + course.index + '/' + course.name);
  for (let attempt = COURSE_ATT[course.id] || 0; attempt < 16; attempt++) {
    const st = tryBuildStage(world, course, (base + attempt * 104729) >>> 0);
    if (st) { st.attempt = attempt; return st; }
  }
  throw new Error('Stage generation failed: ' + course.name);
}

function buildCenterline(W, C, rng, totalLen) {
  const R = W.road;
  const adj = CHAR_ADJUST[C.char] || CHAR_ADJUST.mixed;
  const gw = R.grades.map((w, i) => w * adj[i]);
  const minSep = R.minSep, EXC = 170;
  const boundR = R.boundR * (0.7 + C.km / 9);
  const X = [], Z = [], H = [], K = [];
  const hash = new SpatialHash(20);
  let x = 0, z = 0, h = rng.range(0, TAU), k = 0;

  function integrate(kT, ramp, hold) {
    const n = Math.max(1, Math.round(ramp + hold));
    const nx = new Float64Array(n), nz = new Float64Array(n), nh = new Float64Array(n), nk = new Float64Array(n);
    let cx = x, cz = z, ch = h; const k0 = k;
    for (let j = 0; j < n; j++) {
      const ck = j < ramp ? k0 + (kT - k0) * ((j + 1) / ramp) : kT;
      ch += ck; cx += Math.sin(ch); cz += Math.cos(ch);
      nx[j] = cx; nz[j] = cz; nh[j] = ch; nk[j] = ck;
    }
    return { nx, nz, nh, nk, n };
  }
  function valid(seg) {
    const base = X.length, r2 = minSep * minSep, b2 = boundR * boundR;
    for (let j = 0; j < seg.n; j += 2) {
      const px = seg.nx[j], pz = seg.nz[j];
      if (px * px + pz * pz > b2) return false;
      const lim = base + j - EXC;
      let bad = false;
      hash.query(px, pz, minSep, (i) => {
        if (bad || i >= base) return;
        const dx = X[i] - px, dz = Z[i] - pz, d2 = dx * dx + dz * dz;
        if (i <= lim) { if (d2 < r2) bad = true; return; }
        // the last 170 m too: a road must never curl back over itself, only run beside itself round a hairpin
        const arc = base + j - i; if (arc < 34) return;
        const need = 13 + Math.max(0, arc - 50) * 0.08; if (d2 < need * need) bad = true;
      });
      if (bad) return false;
    }
    return true;
  }
  function commit(seg) {
    for (let j = 0; j < seg.n; j++) {
      const i = X.length;
      X.push(seg.nx[j]); Z.push(seg.nz[j]); H.push(seg.nh[j]); K.push(seg.nk[j]);
      if ((i & 1) === 0) hash.insert(seg.nx[j], seg.nz[j], i);
    }
    x = seg.nx[seg.n - 1]; z = seg.nz[seg.n - 1]; h = seg.nh[seg.n - 1]; k = seg.nk[seg.n - 1];
  }

  commit(integrate(0, 0, PRE_START + 40));
  const stack = [];
  let lastType = 'straight', lastRamp = 0, prevDir = rng.sign(), guard = 0;
  while (X.length < totalLen) {
    if (++guard > 2500) return null;
    let done = false;
    for (let attempt = 0; attempt < 10 && !done; attempt++) {
      let el;
      const straight = lastType === 'corner' ? !rng.chance(R.pInto) : rng.chance(0.15);
      if (straight && attempt < 5) {
        const len = rng.range(R.straight) * (attempt > 1 ? 0.5 : 1);
        el = { type: 'straight', kT: 0, ramp: lastRamp, hold: len, dir: 0 };
      } else {
        let g = rng.weighted(gw);
        if (attempt >= 4 && g < 3) g = 3 + rng.int(0, 3);
        const rad = rng.range(GRADE_R[g]);
        let sweep = rng.range(GRADE_SWEEP[g]) * DEG;
        if (attempt >= 6) sweep *= 0.5;
        let dir = rng.chance(0.62) ? -prevDir : prevDir;
        const dist = Math.hypot(x, z);
        if (dist > boundR * 0.5) {
          const toC = Math.atan2(-x, -z);
          const want = wrapAngle(toC - h) > 0 ? 1 : -1;
          if (rng.chance(clamp((dist / boundR - 0.5) * 2.4, 0, 0.95))) dir = want;
        }
        if (attempt === 1 || attempt === 3 || attempt === 5 || attempt === 8) dir = -dir;
        const ramp = Math.max(3, Math.round(Math.min(clamp(rad * 0.6, 4, 22), sweep * rad * 0.45)));
        const hold = Math.max(2, sweep * rad - ramp);
        el = { type: 'corner', kT: dir / rad, ramp, hold, dir, g };
      }
      if (el.type === 'straight' && el.ramp === 0 && k !== 0) el.ramp = 6;
      const seg = integrate(el.kT, el.ramp, el.hold);
      if (valid(seg)) {
        stack.push({ n: X.length, x, z, h, k, lastType, lastRamp, prevDir });
        commit(seg);
        lastType = el.type;
        lastRamp = el.type === 'corner' ? el.ramp : 0;
        if (el.type === 'corner') prevDir = el.dir;
        done = true;
      }
    }
    if (!done) {
      const pops = Math.min(stack.length, 1 + rng.int(0, 2));
      if (pops === 0) return null;
      let sn;
      for (let p = 0; p < pops; p++) sn = stack.pop();
      X.length = sn.n; Z.length = sn.n; H.length = sn.n; K.length = sn.n;
      x = sn.x; z = sn.z; h = sn.h; k = sn.k; lastType = sn.lastType; lastRamp = sn.lastRamp; prevDir = sn.prevDir;
    }
  }
  // straighten out a little at the end
  const tail = integrate(0, Math.max(3, Math.round(Math.abs(k) > 0 ? 10 : 0)), 30); if (!valid(tail)) return null;
  commit(tail);
  return { X, Z, H, K };
}

function smoothArr(a, r, passes) {
  const n = a.length, out = new Float64Array(n), pre = new Float64Array(n + 1);
  let src = Float64Array.from(a);
  for (let p = 0; p < (passes || 1); p++) {
    pre[0] = 0;
    for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + src[i];
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - r), i1 = Math.min(n - 1, i + r);
      out[i] = (pre[i1 + 1] - pre[i0]) / (i1 - i0 + 1);
    }
    src = Float64Array.from(out);
  }
  return src;
}

// where the road runs beside itself, keep both legs at heights a bank can join without turning into a wall
function easeLegs(st, y, hw, gmax) {
  const N = st.N, pairs = [];
  for (let i = 0; i < N; i++) for (let j = i + 14; j < Math.min(N, i + 110); j++) {
    const d = Math.hypot(st.x[i] - st.x[j], st.z[i] - st.z[j]); if (d > 34) { j += Math.max(0, Math.floor((d - 34) / DS / 2) - 1); continue; }
    pairs.push(i, j, 0.5 + Math.max(0.5, d - 2 * hw - 2) * 0.62);
  }
  for (let pass = 0; pass < 60; pass++) {
    let worst = 0;
    for (let q = 0; q < pairs.length; q += 3) { const i = pairs[q], j = pairs[q + 1], dy = y[i] - y[j], ex = Math.abs(dy) - pairs[q + 2]; if (ex <= 0) continue; worst = Math.max(worst, ex); const m = Math.sign(dy) * ex * 0.25; y[i] -= m; y[j] += m; }
    if (worst < 0.12) break;
    y = smoothArr(y, 3, 1);
    for (let i = 1; i < N; i++) y[i] = clamp(y[i], y[i - 1] - gmax, y[i - 1] + gmax);
    for (let i = N - 2; i >= 0; i--) y[i] = clamp(y[i], y[i + 1] - gmax, y[i + 1] + gmax);
  }
  return y;
}

function tryBuildStage(W, C, seed) {
  const rng = new RNG(seed);
  const totalLen = Math.round(C.km * 1000 + PRE_START + RUN_OUT + 10);
  const cl = buildCenterline(W, C, rng, totalLen);
  if (!cl) return null;
  const st = new Stage();
  st.world = W; st.course = C; st.seed = seed; st.bump = W.bump || 0;
  const N = Math.floor((cl.X.length - 1) / DS) + 1;
  st.N = N;
  st.x = new Float32Array(N); st.z = new Float32Array(N); st.hd = new Float32Array(N); st.k = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const j = i * DS;
    st.x[i] = cl.X[j]; st.z[i] = cl.Z[j]; st.hd[i] = cl.H[j]; st.k[i] = cl.K[j];
  }
  st.length = (N - 1) * DS;
  st.startS = PRE_START; st.finishS = PRE_START + C.km * 1000; st.stopS = Math.min(st.length - 25, st.finishS + 90);
  st.startIdx = st.idxAtS(st.startS); st.finishIdx = st.idxAtS(st.finishS);
  const dist = st.finishS - st.startS;
  st.splits = [0.25, 0.5, 0.75].map((f) => st.startS + dist * f);
  let hw = rng.range(W.road.hw);
  if (C.char === 'fast') hw += 0.2; if (C.char === 'technical' || C.char === 'hairpins') hw -= 0.12;
  st.hw = hw;

  // ---- elevation from the natural terrain, smoothed and grade-limited
  st.field = new TerrainField(W, seed);
  let y = new Float64Array(N);
  for (let i = 0; i < N; i++) y[i] = st.field.natural(st.x[i], st.z[i]);
  const wl = W.terrain.water;
  if (wl != null) for (let i = 0; i < N; i++) y[i] = Math.max(y[i], wl + 1.6);
  y = smoothArr(y, 20, 3);
  const gmax = W.road.maxGrade * DS;
  for (let i = 1; i < N; i++) y[i] = clamp(y[i], y[i - 1] - gmax, y[i - 1] + gmax);
  for (let i = N - 2; i >= 0; i--) y[i] = clamp(y[i], y[i + 1] - gmax, y[i + 1] + gmax);
  y = smoothArr(y, 4, 2);
  y = easeLegs(st, y, hw, gmax);
  if (W.bump) { const bn = new Noise2(seed + 991); for (let i = 0; i < N; i++) y[i] += (bn.noise(i * DS / 7.5, 3.1) + 0.6 * bn.noise(i * DS / 3.4, 9.7)) * W.bump; }
  // keep the start and finish areas level-ish
  st.features = [];
  // crests / jumps
  const J = W.jumps;
  let nJ = Math.round(J.perKm * C.km * (C.char === 'jumps' ? 1.7 : 1) * rng.range(0.7, 1.3));
  const used = [];
  const free = (i, gap) => used.every((u) => Math.abs(u - i) > gap);
  for (let tries = 0; nJ > 0 && tries < 400; tries++) {
    const i = rng.int(st.startIdx + 45, st.finishIdx - 35);
    let ok = free(i, 40);
    for (let j = -12; ok && j <= 12; j++) if (Math.abs(st.k[clamp(i + j, 0, N - 1)]) > 1 / 120) ok = false;
    if (!ok) continue;
    const hgt = rng.range(J.h) * (C.char === 'jumps' ? 1.15 : 1), w = rng.range(J.w);
    const r = Math.ceil(w / DS);
    for (let j = -r; j <= r; j++) { const ii = i + j; if (ii > 0 && ii < N) y[ii] += hgt * 0.5 * (1 + Math.cos(Math.PI * j * DS / w)); }
    st.features.push({ type: 'crest', i, s: i * DS, h: hgt, w });
    used.push(i); nJ--;
  }
  // water splashes (fords)
  let nF = Math.round((W.fords || 0) * C.km * rng.range(0.5, 1.3));
  st.fords = [];
  for (let tries = 0; nF > 0 && tries < 300; tries++) {
    const i = rng.int(st.startIdx + 60, st.finishIdx - 40);
    let ok = free(i, 35);
    for (let j = -8; ok && j <= 8; j++) if (Math.abs(st.k[clamp(i + j, 0, N - 1)]) > 1 / 90) ok = false;
    const w = 13, r = Math.ceil(w / DS);
    // water lies level, so it only goes where the road is close to level too; on a slope it would stand up like a wall
    if (!ok || i - r < 1 || i + r > N - 2 || Math.abs(y[i + r] - y[i - r]) > (tries < 220 ? 0.5 : 1)) continue;
    const wy = Math.min(y[i - r], y[i + r]) - 0.06;
    for (let j = -r; j <= r; j++) y[i + j] += (wy - 0.34 - y[i + j]) * Math.min(1, 0.65 * (1 + Math.cos(Math.PI * j * DS / w)));
    st.fords.push({ i, s: i * DS, wy, w });
    st.features.push({ type: 'ford', i, s: i * DS });
    used.push(i); nF--;
  }
  st.y = Float32Array.from(y);
  st.kv = new Float32Array(N);
  for (let i = 1; i < N - 1; i++) st.kv[i] = (y[i + 1] - 2 * y[i] + y[i - 1]) / (DS * DS);

  // ---- surfaces
  st.surf = new Uint8Array(N).fill(W.surface);
  const icy = (C.weather === 'snow' || C.tod === 'night') ? 1.7 : 1;
  for (const m of W.mix) {
    let n = Math.round(m.perKm * C.km * rng.range(0.5, 1.4) * (m.s === SURF.ICE ? icy : 1));
    if (m.s === SURF.SNOW && W.id === 'monaco' && C.weather !== 'snow' && C.tod !== 'night') n = Math.round(n * 0.4);
    for (let q = 0; q < n; q++) {
      const s0 = rng.range(st.startS + 60, st.finishS - 60), L = rng.range(m.len);
      const a = st.idxAtS(s0), b = st.idxAtS(s0 + L);
      // no ice on a real climb: leaving a hairpin from a standstill, a cart cannot pull itself up it
      for (let i = a; i <= b; i++) if (m.s !== SURF.ICE || Math.abs(y[Math.min(N - 1, i + 4)] - y[Math.max(0, i - 4)]) < 0.06 * 8 * DS) st.surf[i] = m.s;
    }
  }
  for (const f of st.fords) for (let j = -8; j <= 8; j++) { const ii = f.i + j; if (ii > 0 && ii < N && st.y[ii] < f.wy) st.surf[ii] = SURF.WATER; }
  // clean start/finish areas
  for (let i = 0; i < st.startIdx + 8; i++) st.surf[i] = W.surface;

  // ---- spatial hash of centreline segments
  st.hash = new SpatialHash(16);
  for (let i = 0; i < N - 1; i++) st.hash.insertBox(st.x[i], st.z[i], st.x[i + 1], st.z[i + 1], i);
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, st.x[i]); maxX = Math.max(maxX, st.x[i]); minZ = Math.min(minZ, st.z[i]); maxZ = Math.max(maxZ, st.z[i]); }
  st.bounds = { minX, maxX, minZ, maxZ };
  st.rng = rng;
  return st;
}

// ---- 11_terrain.js
// ============================================================================
//  Terrain: natural height field + grid conformed to the road
// ============================================================================
const BLEND = 26; // metres over which terrain blends from road level back to nature

class TerrainField {
  constructor(W, seed) {
    this.W = W; this.T = W.terrain;
    this.n = new Noise2((seed ^ 0x9e3779b9) >>> 0);
    this.n2 = new Noise2((seed + 7777) >>> 0);
    this.n3 = new Noise2((seed + 31337) >>> 0);
  }
  natural(x, z) {
    const T = this.T;
    let h = this.n.fbm(x * T.freq, z * T.freq, T.oct) * T.amp;
    if (T.ridge) h += (this.n2.ridged(x * T.freq * 0.7, z * T.freq * 0.7, 4) - 0.45) * T.amp * T.ridge * 1.4;
    if (T.tilt) h += x * T.tilt[0] + z * T.tilt[1];
    if (T.mesa) {
      const q = h / T.mesa, f = Math.floor(q), fr = q - f;
      h = h * 0.45 + (f + smoothstep(0.25, 0.75, fr)) * T.mesa * 0.55;
    }
    if (T.kopjes) {
      const v = this.n3.noise(x / 85, z / 85);
      if (v > 0.42) h += (v - 0.42) * (v - 0.42) * 260;
    }
    return h;
  }
  detail(x, z) { return this.n3.noise(x * 0.11, z * 0.11) * 0.45 + this.n2.noise(x * 0.37, z * 0.37) * 0.12; }
}

class Terrain {
  constructor(st, maxVerts) {
    const b = st.bounds, margin = 240;
    this.x0 = b.minX - margin; this.z0 = b.minZ - margin;
    const w = b.maxX - b.minX + margin * 2, d = b.maxZ - b.minZ + margin * 2;
    const sp = Math.max(2.6, Math.sqrt((w * d) / maxVerts));
    this.sp = sp;
    this.nx = Math.ceil(w / sp) + 1; this.nz = Math.ceil(d / sp) + 1;
    const nx = this.nx, nz = this.nz, n = nx * nz;
    const H = new Float32Array(n), dist = new Float32Array(n).fill(1e9), ry = new Float32Array(n);
    const hw = st.hw, R = hw + BLEND + sp * 1.5;
    const X = st.x, Z = st.z, Y = st.y;
    // rasterise the road's influence: nearest-segment distance + road height
    for (let i = 0; i < st.N - 1; i++) {
      if (st.br && st.br[i]) continue; // a bridge has open ground under it
      const ax = X[i], az = Z[i], dx = X[i + 1] - ax, dz = Z[i + 1] - az, L2 = dx * dx + dz * dz;
      const gx0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - R - this.x0) / sp));
      const gx1 = Math.min(nx - 1, Math.ceil((Math.max(ax, ax + dx) + R - this.x0) / sp));
      const gz0 = Math.max(0, Math.floor((Math.min(az, az + dz) - R - this.z0) / sp));
      const gz1 = Math.min(nz - 1, Math.ceil((Math.max(az, az + dz) + R - this.z0) / sp));
      for (let gz = gz0; gz <= gz1; gz++) {
        const pz = this.z0 + gz * sp;
        for (let gx = gx0; gx <= gx1; gx++) {
          const px = this.x0 + gx * sp;
          let t = ((px - ax) * dx + (pz - az) * dz) / L2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = ax + dx * t - px, qz = az + dz * t - pz;
          const dd = Math.sqrt(qx * qx + qz * qz);
          const v = gz * nx + gx;
          if (dd < dist[v]) { dist[v] = dd; ry[v] = Y[i] + (Y[i + 1] - Y[i]) * t; }
        }
      }
    }
    const f = st.field, inner = hw + 0.6 + sp * 0.4;
    for (let gz = 0; gz < nz; gz++) {
      const pz = this.z0 + gz * sp;
      for (let gx = 0; gx < nx; gx++) {
        const px = this.x0 + gx * sp, v = gz * nx + gx;
        const dd = dist[v];
        if (dd <= inner) { H[v] = ry[v] - 0.34; continue; }
        const hn = f.natural(px, pz) + f.detail(px, pz);
        if (dd > hw + 1 + BLEND) { H[v] = hn; continue; }
        const t = smoothstep(hw + 1.0, hw + 1.0 + BLEND, dd);
        H[v] = lerp(ry[v] - 0.14, hn, t);
      }
    }
    this.h = H; this.dist = dist; this.ry = ry;
  }
  heightAt(x, z) {
    const sp = this.sp, nx = this.nx, nz = this.nz;
    let fx = (x - this.x0) / sp, fz = (z - this.z0) / sp;
    fx = clamp(fx, 0, nx - 1.001); fz = clamp(fz, 0, nz - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const i00 = iz * nx + ix, H = this.h;
    const h00 = H[i00], h10 = H[i00 + 1], h01 = H[i00 + nx], h11 = H[i00 + nx + 1];
    if (tx + tz <= 1) return h00 + (h10 - h00) * tx + (h01 - h00) * tz;
    return h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
  }
  distAt(x, z) {
    const ix = clamp(Math.round((x - this.x0) / this.sp), 0, this.nx - 1), iz = clamp(Math.round((z - this.z0) / this.sp), 0, this.nz - 1);
    return this.dist[iz * this.nx + ix];
  }
  slopeAt(x, z) {
    const e = this.sp;
    const dx = (this.heightAt(x + e, z) - this.heightAt(x - e, z)) / (2 * e);
    const dz = (this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e);
    return Math.sqrt(dx * dx + dz * dz);
  }
}

// ---- 12_scatter.js
// ============================================================================
//  Scenery placement + colliders (deterministic per course)
// ============================================================================
const TREE_TRUNK = {
  pine: 0.36, larch: 0.34, spruce: 0.42, snowpine: 0.42, birch: 0.24, eucalyptus: 0.34, cypress: 0.3, olive: 0.32,
  acacia: 0.32, saguaro: 0.34, gum: 0.36, cedar: 0.45, cherry: 0.3, maple: 0.3, bamboo: 0.5, termite: 0.7, rock: 0.75,
};

function addCircle(sc, x, z, r, kind, soft) {
  const o = { c: 1, x, z, r, kind, soft: !!soft };
  sc.colliders.insertBox(x - r, z - r, x + r, z + r, o); sc.colList.push(o);
}
function addSegment(sc, x1, z1, x2, z2, kind, soft) {
  const o = { c: 2, x1, z1, x2, z2, kind, soft: !!soft };
  sc.colliders.insertBox(x1, z1, x2, z2, o); sc.colList.push(o);
}

function scatterStage(st) {
  const W = st.world, T = st.terrain, rng = new RNG((st.seed * 31 + 17) >>> 0);
  const wl = W.terrain.water;
  const sc = { inst: {}, colliders: new SpatialHash(8), colList: [], props: [], rails: [], walls: [], banks: [], crowds: [], dontCut: new Set() };
  st.scatter = sc;
  const tmp = {};
  const roadDist = (x, z) => { const r = st.nearest(x, z, 40, tmp); return r ? r.dist : 99; };
  const push = (t, o) => (sc.inst[t] || (sc.inst[t] = [])).push(o);
  const side = (i, off, along) => {
    const h = st.hd[i];
    return { x: st.x[i] - Math.cos(h) * off + Math.sin(h) * (along || 0), z: st.z[i] + Math.sin(h) * off + Math.cos(h) * (along || 0), h };
  };

  // ---- start / splits / finish furniture
  sc.props.push({ kind: 'arch', s: st.startS, label: 'START' });
  st.splits.forEach((s, k) => sc.props.push({ kind: 'splitboard', s, label: 'SPLIT ' + (k + 1) }));
  sc.props.push({ kind: 'arch', s: st.finishS, label: 'FLYING FINISH', finish: true });
  sc.props.push({ kind: 'stopboard', s: st.stopS, label: 'STOP' });
  for (const p of sc.props) {
    const i = st.idxAtS(p.s);
    if (p.kind === 'arch') for (const sd of [-1, 1]) { const q = side(i, sd * (st.hw + 1.4)); addCircle(sc, q.x, q.z, 0.55, 'pillar'); }
    else { const q = side(i, st.hw + 2.2); if (roadDist(q.x, q.z) > st.hw + 1.2) addCircle(sc, q.x, q.z, 0.25, 'sign', true); }
  }
  // km boards every 1 km
  for (let km = 1; st.startS + km * 1000 < st.finishS - 100; km++) sc.props.push({ kind: 'kmboard', s: st.startS + km * 1000, label: km + ' KM' });

  // ---- corner furniture: hay bales on the outside, chevrons, don't-cut rocks on the inside
  const rocky = { greece: 0.55, monaco: 0.3, mexico: 0.3, japan: 0.2 }[W.id] || 0.15;
  for (let i = st.startIdx + 10; i < st.finishIdx; i++) {
    const k = st.k[i];
    if (Math.abs(k) < 1 / 24) continue;
    // find apex (local max of |k|)
    if (Math.abs(st.k[i - 1]) > Math.abs(k) || Math.abs(st.k[i + 1]) > Math.abs(k)) continue;
    // find the middle of a constant-curvature plateau, then skip past this corner
    let j = i; while (j < st.finishIdx && Math.abs(st.k[j + 1]) >= Math.abs(k) * 0.98 && Math.sign(st.k[j + 1]) === Math.sign(k)) j++;
    const apex = (i + j) >> 1;
    i = j + 10;
    const outside = k > 0 ? 1 : -1;  // left turn (k>0): outside is to the right (+lat)
    if (rng.chance((W.props.hay || 0) * 0.85)) {
      for (let jj = -2; jj <= 5; jj++) {
        const ii = clamp(apex + jj * 2 - 2, 0, st.N - 1), q = side(ii, outside * (st.hw + 1.25));
        if (roadDist(q.x, q.z) < st.hw + 0.9) continue;
        push('hay', { x: q.x, y: T.heightAt(q.x, q.z), z: q.z, ry: q.h + Math.PI / 2, s: 1, v: rng.next() });
        addCircle(sc, q.x, q.z, 0.62, 'hay', true);
      }
    }
    if (Math.abs(k) > 1 / 20 && rng.chance(W.props.chevron || 0)) {
      for (const j of [-3, 3]) {
        const ii = clamp(apex + j, 0, st.N - 1), q = side(ii, outside * (st.hw + 2.6));
        if (roadDist(q.x, q.z) < st.hw + 1.5) continue;
        push('chevron', { x: q.x, y: T.heightAt(q.x, q.z), z: q.z, ry: q.h + Math.PI, s: 1, v: outside });
        addCircle(sc, q.x, q.z, 0.18, 'sign', true);
      }
    }
    if (Math.abs(k) > 1 / 32 && rng.chance(rocky)) {
      const q = side(apex, -outside * (st.hw + 1.0 + rng.range(0, 0.5)));
      if (roadDist(q.x, q.z) > st.hw + 0.5) {
        const s = rng.range(0.7, 1.1);
        push('rock', { x: q.x, y: T.heightAt(q.x, q.z), z: q.z, ry: rng.range(0, TAU), s, v: rng.next() });
        addCircle(sc, q.x, q.z, 0.75 * s, 'rock');
        for (let jj = -6; jj <= 6; jj++) sc.dontCut.add(apex + jj);
      }
    }
  }

  // ---- guardrails where the outside drops away (Monaco, Japan)
  if (W.props.guardrail) {
    for (const sd of [-1, 1]) {
      let run = null;
      for (let i = st.startIdx - 10; i < st.N - 2; i += 3) {
        const q = side(i, sd * (st.hw + 3.5));
        const drop = st.y[i] - T.heightAt(q.x, q.z);
        const near = roadDist(q.x, q.z) < st.hw + 2.0;
        const p = side(i, sd * (st.hw + 0.9));
        if (drop > 2.2 && !near && roadDist(p.x, p.z) > st.hw + 0.6) {
          if (!run) { run = [p]; sc.rails.push(run); } else run.push(p);
          p.y = st.y[i];
        } else run = null;
      }
    }
    for (const run of sc.rails) for (let j = 0; j < run.length - 1; j++) addSegment(sc, run[j].x, run[j].z, run[j + 1].x, run[j + 1].z, 'rail');
  }
  // ---- snowbanks (Sweden): continuous, soft, lean-able
  if (W.props.snowbank) {
    for (const sd of [-1, 1]) {
      let run = null;
      for (let i = 2; i < st.N - 2; i += 3) {
        const p = side(i, sd * (st.hw + 0.95));
        const near = roadDist(p.x, p.z) < st.hw + 0.6;
        if (!near && !(i > st.startIdx - 6 && i < st.startIdx + 6)) {
          p.y = st.y[i];
          if (!run) { run = [p]; sc.banks.push(run); } else run.push(p);
        } else run = null;
      }
    }
    for (const run of sc.banks) for (let j = 0; j < run.length - 1; j++) addSegment(sc, run[j].x, run[j].z, run[j + 1].x, run[j + 1].z, 'snowbank', true);
  }
  // ---- stone walls along some stretches
  if (W.props.stonewall) {
    let i = st.startIdx + 20;
    while (i < st.N - 30) {
      i += Math.round(rng.range(80, 260) / DS / Math.max(0.2, W.props.stonewall));
      const len = Math.round(rng.range(30, 110) / DS), sd = rng.sign(), off = st.hw + rng.range(2.6, 4.5);
      const run = [];
      for (let j = 0; j < len && i + j < st.N - 2; j += 2) {
        const p = side(i + j, sd * off);
        if (roadDist(p.x, p.z) < off - 0.5) break;
        p.y = T.heightAt(p.x, p.z); run.push(p);
      }
      if (run.length > 3) { sc.walls.push(run); for (let j = 0; j < run.length - 1; j++) addSegment(sc, run[j].x, run[j].z, run[j + 1].x, run[j + 1].z, 'wall'); }
      i += len;
    }
  }

  // ---- flora: forests and clearings from a density field, never on any part of the road
  const L = st.length;
  const forest = new Noise2((st.seed ^ 0x51f15e) >>> 0);
  const density = (x, z) => {
    if (st.cover) return st.cover(x, z);
    const n = forest.fbm(x / 140, z / 140, 3) * 0.5 + 0.5;
    const m = forest.noise(x / 37 + 9.1, z / 37 - 3.3) * 0.5 + 0.5;
    return clamp((n - 0.32) * 2.1, 0, 1) * (0.65 + 0.35 * m);
  };
  const occ = new SpatialHash(6);
  for (const fl of W.flora) {
    const isTree = TREE_TRUNK[fl.t] != null && fl.t !== 'rock' && fl.t !== 'termite';
    const total = Math.round(fl.d * L / 3.2 * (isTree ? 1.6 : 1));
    for (let n = 0; n < total; n++) {
      const i = rng.int(0, st.N - 1), sd = rng.sign(), r = rng.next();
      const off = st.hw + fl.near + (fl.far - fl.near) * r * r;
      const q = side(i, sd * off, rng.range(-DS, DS));
      if (isTree && rng.next() > density(q.x, q.z)) continue;
      const dr = roadDist(q.x, q.z);
      if (dr < st.hw + fl.near) continue;
      if (st.blocked && st.blocked(q.x, q.z)) continue;
      const y = T.heightAt(q.x, q.z);
      if (wl != null && y < wl + 0.25) continue;
      const slope = T.slopeAt(q.x, q.z);
      if (isTree && slope > 1.0) continue;
      if (isTree) {
        let crowded = false;
        occ.query(q.x, q.z, 2.2, (o) => { if (!crowded && Math.hypot(o.x - q.x, o.z - q.z) < 2.2) crowded = true; });
        if (crowded) continue;
        occ.insert(q.x, q.z, { x: q.x, z: q.z });
      }
      const s = rng.range(fl.sc) * (isTree ? 0.85 + 0.3 * density(q.x, q.z) : 1);
      push(fl.t, { x: q.x, y, z: q.z, ry: rng.range(0, TAU), s, v: rng.next(), d: dr });
      if (TREE_TRUNK[fl.t] != null && dr < 70) addCircle(sc, q.x, q.z, TREE_TRUNK[fl.t] * (fl.t === 'rock' || fl.t === 'termite' ? s : 0.6 + 0.4 * s), fl.t === 'rock' || fl.t === 'termite' ? 'rock' : 'tree');
    }
  }
  // rocky outcrops on steep ground
  const nOut = Math.round(L / 25);
  for (let n = 0; n < nOut; n++) {
    const i = rng.int(0, st.N - 1), sd = rng.sign(), off = st.hw + rng.range(6, 90);
    const q = side(i, sd * off);
    const slope = T.slopeAt(q.x, q.z);
    if (slope < (W.terrain.rockSlope || 0.6) * 0.8) continue;
    const dr = roadDist(q.x, q.z); if (dr < st.hw + 3) continue;
    const y = T.heightAt(q.x, q.z); if (wl != null && y < wl + 0.2) continue;
    const k = rng.int(1, 4);
    for (let j = 0; j < k; j++) {
      const x = q.x + rng.range(-3, 3), z = q.z + rng.range(-3, 3), s = rng.range(0.9, 2.6);
      if (roadDist(x, z) < st.hw + 2 + s) continue;
      push('rock', { x, y: T.heightAt(x, z) - s * 0.25, z, ry: rng.range(0, TAU), s, v: rng.next(), d: dr });
      if (dr < 70) addCircle(sc, x, z, 0.75 * s, 'rock');
    }
  }

  // ---- buildings, animals and landmarks
  const PR = W.props, C = st.course;
  const freeSpot = (x, z, r) => { let ok = true; sc.colliders.query(x, z, r, (o) => { if (ok && o.c === 1 && Math.hypot(o.x - x, o.z - z) < r + o.r) ok = false; }); return ok; };
  if (PR.building) {
    const n = Math.round((PR.buildings || 0.25) * C.km * 5 * rng.range(0.7, 1.3));
    for (let tries = 0, placed = 0; placed < n && tries < n * 15; tries++) {
      const i = rng.int(st.startIdx, st.finishIdx), sd = rng.sign(), off = st.hw + rng.range(13, 55);
      const q = side(i, sd * off);
      if (roadDist(q.x, q.z) < st.hw + 10) continue;
      if (T.slopeAt(q.x, q.z) > 0.42) continue;
      const y = T.heightAt(q.x, q.z); if (wl != null && y < wl + 0.6) continue;
      if (!freeSpot(q.x, q.z, 6)) continue;
      push(PR.building, { x: q.x, y, z: q.z, ry: q.h + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + rng.range(-0.25, 0.25), s: rng.range(0.85, 1.15), v: rng.next(), d: off });
      addCircle(sc, q.x, q.z, 4.3, 'building');
      placed++;
    }
  }
  if (PR.animals) {
    const groups = Math.round(C.km * 1.7 * rng.range(0.6, 1.4));
    for (let gq = 0; gq < groups; gq++) {
      const i = rng.int(st.startIdx, st.finishIdx), sd = rng.sign(), off = st.hw + rng.range(16, 85);
      const c = side(i, sd * off);
      const type = PR.animals === 'giraffe' && rng.chance(0.45) ? 'zebra' : PR.animals;
      const n = type === 'sheep' ? rng.int(4, 11) : rng.int(2, 5);
      for (let k = 0; k < n; k++) {
        const x = c.x + rng.range(-7, 7), z = c.z + rng.range(-7, 7);
        if (roadDist(x, z) < st.hw + 9) continue;
        const y = T.heightAt(x, z); if (wl != null && y < wl + 0.3) continue;
        if (T.slopeAt(x, z) > 0.7) continue;
        push(type, { x, y, z, ry: rng.range(0, TAU), s: rng.range(0.85, 1.12), v: rng.next(), d: off });
      }
    }
  }
  // golf: flags, greens, bunkers, tee boxes (lots in Portugal, an easter egg elsewhere)
  const golfN = PR.golf ? Math.round(C.km * 3) : 1 + (rng.chance(0.5) ? 1 : 0);
  for (let k = 0, tries = 0; k < golfN && tries < golfN * 12; tries++) {
    const i = rng.int(st.startIdx + 20, st.finishIdx - 20), sd = rng.sign(), off = st.hw + rng.range(9, 34);
    const q = side(i, sd * off);
    if (roadDist(q.x, q.z) < st.hw + 7) continue;
    const y = T.heightAt(q.x, q.z);
    if (T.slopeAt(q.x, q.z) > 0.22 || (wl != null && y < wl + 0.5)) continue;
    if (!freeSpot(q.x, q.z, 4)) continue;
    push('golfflag', { x: q.x, y: y + 0.02, z: q.z, ry: rng.range(0, TAU), s: 1, v: 0.5, d: off });
    addCircle(sc, q.x, q.z, 0.08, 'sign', true);
    if (PR.golf && rng.chance(0.8)) {
      const a = rng.range(0, TAU), bx = q.x + Math.cos(a) * 6.5, bz = q.z + Math.sin(a) * 6.5;
      if (roadDist(bx, bz) > st.hw + 6) push('bunker', { x: bx, y: T.heightAt(bx, bz) + 0.02, z: bz, ry: rng.range(0, TAU), s: rng.range(0.7, 1.1), v: 0.5, d: off });
    }
    if (PR.golf && rng.chance(0.35)) {
      const tq = side(clamp(i + rng.int(-30, 30), 0, st.N - 1), sd * (off + rng.range(6, 15)));
      if (roadDist(tq.x, tq.z) > st.hw + 6) push('teebox', { x: tq.x, y: T.heightAt(tq.x, tq.z) + 0.02, z: tq.z, ry: tq.h, s: 1, v: 0.5, d: off });
    }
    k++;
  }
  if (PR.golf) for (let i = st.startIdx; i < st.finishIdx; i++) if (st.surf[i] === SURF.GRASS && rng.chance(0.05)) {
    const q = side(i, rng.range(-st.hw * 0.8, st.hw * 0.8));
    push('golfball', { x: q.x, y: st.y[i] + 0.03, z: q.z, ry: 0, s: 1, v: 0.9, d: 0 });
  }
  // ancient ruins (Greece)
  if (PR.ruins) {
    const n = Math.round(C.km * 1.3);
    for (let k = 0; k < n; k++) {
      const i = rng.int(st.startIdx, st.finishIdx), sd = rng.sign(), off = st.hw + rng.range(12, 45);
      const c = side(i, sd * off);
      if (roadDist(c.x, c.z) < st.hw + 9 || T.slopeAt(c.x, c.z) > 0.45) continue;
      const cols = rng.int(3, 7), ang = rng.range(0, TAU);
      for (let j = 0; j < cols; j++) {
        const x = c.x + Math.cos(ang) * j * 3.2, z = c.z + Math.sin(ang) * j * 3.2;
        if (roadDist(x, z) < st.hw + 6) continue;
        push(rng.chance(0.55) ? 'column' : 'brokencol', { x, y: T.heightAt(x, z), z, ry: rng.range(0, TAU), s: rng.range(0.9, 1.1), v: rng.next(), d: off });
        addCircle(sc, x, z, 0.6, 'rock');
      }
    }
  }
  // torii gates over the road and stone lanterns (Japan)
  if (PR.torii) {
    let last = -1e9;
    for (let tries = 0, placed = 0; placed < 3 && tries < 200; tries++) {
      const i = rng.int(st.startIdx + 30, st.finishIdx - 20);
      if (Math.abs(i * DS - last) < 300) continue;
      let ok = true; for (let j = -8; j <= 8; j++) if (Math.abs(st.k[clamp(i + j, 0, st.N - 1)]) > 1 / 80) ok = false;
      if (!ok) continue;
      const h = st.hd[i];
      push('torii', { x: st.x[i], y: st.y[i] - 0.1, z: st.z[i], ry: h, s: 1, v: 0.5, d: 0 });
      for (const sdd of [-1, 1]) { const q = side(i, sdd * 4.3); addCircle(sc, q.x, q.z, 0.36, 'pillar'); }
      last = i * DS; placed++;
    }
  }
  if (PR.lantern) {
    for (let i = st.startIdx + 20; i < st.finishIdx; i += Math.round(rng.range(90, 180) / DS)) {
      for (const sdd of [-1, 1]) {
        const q = side(i, sdd * (st.hw + 1.8));
        if (roadDist(q.x, q.z) < st.hw + 1.2) continue;
        push('lantern', { x: q.x, y: T.heightAt(q.x, q.z), z: q.z, ry: q.h, s: 1, v: 0.5, d: st.hw + 1.8 });
        addCircle(sc, q.x, q.z, 0.38, 'rock');
      }
    }
  }
  if (PR.windmill) {
    sc.windmills = [];
    for (let tries = 0; sc.windmills.length < 3 && tries < 60; tries++) {
      const i = rng.int(st.startIdx, st.finishIdx), sd = rng.sign(), off = st.hw + rng.range(18, 60);
      const q = side(i, sd * off);
      if (roadDist(q.x, q.z) < st.hw + 12 || T.slopeAt(q.x, q.z) > 0.3 || !freeSpot(q.x, q.z, 5)) continue;
      sc.windmills.push({ x: q.x, y: T.heightAt(q.x, q.z), z: q.z, ry: rng.range(0, TAU) });
      addCircle(sc, q.x, q.z, 1.3, 'pillar');
    }
  }

  // ---- spectators: start, finish, hairpins, jumps
  const crowdAt = (s, sd, n, off) => {
    const i = st.idxAtS(s), people = [];
    const baseOff = st.hw + (off || 6.5);
    for (let p = 0; p < n; p++) {
      const q = side(clamp(i + rng.int(-5, 5), 0, st.N - 1), sd * (baseOff + rng.range(0, 4)), rng.range(-2, 2));
      if (roadDist(q.x, q.z) < baseOff - 1) continue;
      people.push({ x: q.x, y: T.heightAt(q.x, q.z), z: q.z, v: rng.next(), c: rng.int(0, 99) });
    }
    if (people.length) {
      const a = side(clamp(i - 6, 0, st.N - 1), sd * (baseOff - 1.2)), b = side(clamp(i + 6, 0, st.N - 1), sd * (baseOff - 1.2));
      // on a hairpin the straight tape line can cut across the road: leave it out then
      let clear = true;
      for (let k = 0; k <= 8 && clear; k++) { const t = k / 8; if (roadDist(lerp(a.x, b.x, t), lerp(a.z, b.z, t)) < st.hw + 1.5) clear = false; }
      sc.crowds.push({ s, side: sd, people, tape: clear ? [a, b] : null });
      if (clear) addSegment(sc, a.x, a.z, b.x, b.z, 'tape', true);
    }
  };
  crowdAt(st.startS + 8, -1, 14); crowdAt(st.startS + 8, 1, 14);
  crowdAt(st.finishS + 30, 1, 12); crowdAt(st.finishS + 30, -1, 10);
  let lastCrowd = -1e9;
  for (let i = st.startIdx + 30; i < st.finishIdx - 20; i++) {
    const k = st.k[i];
    if (Math.abs(k) > 1 / 14 && i * DS - lastCrowd > 350 && rng.chance(0.6)) {
      crowdAt(i * DS, k > 0 ? -1 : 1, rng.int(10, 22), 7.5);  // inside of hairpins
      lastCrowd = i * DS;
    }
  }
  for (const f of st.features) if (f.type === 'crest' && rng.chance(0.55)) crowdAt(f.s + 12, rng.sign(), rng.int(8, 16), 7);
  return sc;
}

// ---- 13_pacenotes.js
// ============================================================================
//  Pace notes: generated from the stage geometry, called by the co-driver
// ============================================================================
const NOTE_DISTS = [30, 40, 50, 60, 70, 80, 100, 120, 150, 200, 250, 300, 400, 500];
function gradeFromR(R) {
  if (R < 11.8) return 0;
  for (let g = 1; g <= 7; g++) if (R < GRADE_R[g][1]) return g;
  return 8; // too gentle to call
}

function buildPaceNotes(st, vref) {
  const N = st.N, notes = [];
  const ks = smoothArr(st.k, 3, 2);
  const thr = 1 / 270;
  let i = Math.max(1, st.startIdx - 5);
  const end = Math.min(N - 2, st.finishIdx + 4);
  // ---- corners
  while (i < end) {
    if (Math.abs(ks[i]) <= thr) { i++; continue; }
    const sg = Math.sign(ks[i]);
    let j = i, peak = 0, sweep = 0, pk = i;
    while (j < N - 1 && Math.sign(ks[j]) === sg && Math.abs(ks[j]) > thr * 0.8) {
      if (Math.abs(ks[j]) > peak) { peak = Math.abs(ks[j]); pk = j; }
      sweep += Math.abs(ks[j]) * DS; j++;
    }
    const sweepDeg = sweep / DEG;
    const g = gradeFromR(1 / peak);
    if (g <= 7 && sweepDeg >= (g === 7 ? 14 : 9)) {
      const n = { kind: 'corner', s: i * DS, endS: (j - 1) * DS, apexS: pk * DS, dir: sg > 0 ? 'L' : 'R', grade: g, mods: [], i0: i, i1: j - 1 };
      const len = (j - i) * DS;
      // tightens / opens: compare first and last 40%
      const a = i + Math.floor((j - i) * 0.4), b = i + Math.floor((j - i) * 0.6);
      let k1 = 0, k2 = 0;
      for (let q = i; q < a; q++) k1 += Math.abs(ks[q]); k1 /= Math.max(1, a - i);
      for (let q = b; q < j; q++) k2 += Math.abs(ks[q]); k2 /= Math.max(1, j - b);
      if (g <= 1 && sweepDeg > 70 && sweepDeg < 112 && len < 45) n.square = true;
      if (g >= 1 && g <= 6 && (sweepDeg > 115 || len > 85)) n.mods.push('long');
      if (g >= 1 && g <= 6 && j - i > 10) { if (k2 > k1 * 1.5) n.mods.push('tightens'); else if (k1 > k2 * 1.5) n.mods.push('opens'); }
      for (let q = i; q < j; q++) if (st.scatter && st.scatter.dontCut.has(q)) { n.mods.push("don't cut"); break; }
      // crest inside the corner
      for (let q = i; q <= j; q++) if (st.kv[q] < -1 / 110) { n.mods.push('over crest'); break; }
      notes.push(n);
    }
    i = j + 1;
  }
  // ---- crests, jumps and dips
  for (let q = st.startIdx + 3; q < end; q++) {
    const kv = st.kv[q];
    if (kv < -1 / 140 && kv <= st.kv[q - 1] && kv <= st.kv[q + 1]) {
      const vlift = Math.sqrt(G / -kv), v = vref ? vref[q] : 25;
      const inCorner = notes.some((n) => n.kind === 'corner' && q >= n.i0 - 2 && q <= n.i1 + 2);
      if (v > vlift * 1.35) notes.push({ kind: 'jump', big: true, s: (q - 6) * DS, endS: q * DS + 8, mods: [] });
      else if (v > vlift * 0.95) notes.push({ kind: 'jump', s: (q - 6) * DS, endS: q * DS + 6, mods: [] });
      else if (!inCorner) notes.push({ kind: 'crest', s: (q - 5) * DS, endS: q * DS + 4, mods: [] });
      q += 6;
    } else if (kv > 1 / 45 && kv >= st.kv[q - 1] && kv >= st.kv[q + 1]) {
      notes.push({ kind: 'dip', s: (q - 3) * DS, endS: q * DS + 4, mods: [] });
      q += 6;
    }
  }
  // ---- surface changes
  const base = st.world.surface;
  for (let q = st.startIdx + 1; q < end; q++) {
    const a = st.surf[q - 1], b = st.surf[q];
    if (a === b) continue;
    if (b === SURF.WATER) { notes.push({ kind: 'surface', surf: b, s: (q - 2) * DS, endS: q * DS + 20, mods: [] }); while (q < end && st.surf[q] === SURF.WATER) q++; continue; }
    if (b !== base) notes.push({ kind: 'surface', surf: b, s: q * DS - 4, endS: q * DS, mods: [] });
  }
  notes.push({ kind: 'finish', s: st.finishS - 25, endS: st.finishS, mods: [] });
  notes.sort((a, b) => a.s - b.s);
  // caution on tight corners after fast sections
  for (let k = 0; k < notes.length; k++) {
    const n = notes[k];
    if (n.kind !== 'corner' || n.grade > 2) continue;
    const vIn = vref ? vref[Math.max(0, Math.round(n.s / DS) - 20)] : 0;
    const prevEnd = k > 0 ? notes[k - 1].endS : st.startS;
    if ((vIn > 24 && n.grade <= 1) || n.s - prevEnd > 220) n.caution = true;
  }
  // distances and links
  for (let k = 0; k < notes.length - 1; k++) {
    const gap = notes[k + 1].s - notes[k].endS;
    if (gap < 18) notes[k].link = 'into';
    else if (gap < 34) notes[k].link = 'and';
    else { let d = NOTE_DISTS[0]; for (const x of NOTE_DISTS) if (Math.abs(x - gap) < Math.abs(d - gap)) d = x; notes[k].dist = gap > 40 ? d : null; }
  }
  for (const n of notes) { n.text = noteText(n); n.short = noteShort(n); }
  return notes;
}

const GRADE_WORD = ['hairpin', 'one', 'two', 'three', 'four', 'five', 'six', 'flat'];
function noteText(n) {
  let t = '';
  if (n.caution) t += 'caution ';
  if (n.kind === 'corner') {
    const d = n.dir === 'L' ? 'left' : 'right';
    if (n.grade === 0) t += 'hairpin ' + d;
    else if (n.square) t += 'square ' + d;
    else if (n.grade === 7) t += 'flat ' + d;
    else t += d + ' ' + GRADE_WORD[n.grade];
    if (n.mods.length) t += ' ' + n.mods.join(' ');
  } else if (n.kind === 'jump') t += n.big ? 'big jump' : 'jump';
  else if (n.kind === 'crest') t += 'crest';
  else if (n.kind === 'dip') t += 'dip';
  else if (n.kind === 'surface') t += ({ [SURF.ICE]: 'ice', [SURF.SNOW]: 'onto snow', [SURF.MUD]: 'into mud', [SURF.SAND]: 'deep sand', [SURF.GRASS]: 'onto the fairway', [SURF.WATER]: 'water splash', [SURF.GRAVEL]: 'onto gravel', [SURF.TARMAC]: 'onto tarmac', [SURF.DIRT]: 'onto dirt', [SURF.ROCKY]: 'rocky' })[n.surf] || 'surface change';
  else if (n.kind === 'finish') t += 'flying finish';
  if (n.link === 'into') t += ' into';
  else if (n.link === 'and') t += ' and';
  else if (n.dist) t += ', ' + n.dist;
  return t;
}
function noteShort(n) {
  if (n.kind === 'corner') return n.grade === 0 ? 'HP' : n.square ? 'SQ' : n.grade === 7 ? 'F' : String(n.grade);
  if (n.kind === 'jump') return n.big ? 'BIG JUMP' : 'JUMP';
  if (n.kind === 'crest') return 'CREST';
  if (n.kind === 'dip') return 'DIP';
  if (n.kind === 'finish') return 'FINISH';
  if (n.kind === 'surface') return SURFACES[n.surf].name.toUpperCase();
  return '';
}

// ---- runtime caller ---------------------------------------------------------
class PaceCaller {
  constructor(notes, opts) {
    this.notes = notes; this.ptr = 0; this.opts = opts || {};
    this.voice = null; this.enabled = !!this.opts.voice;
    this.lead = (this.opts.lead || 3.2) * 1.45;
    this.lastSpoken = '';
    this.pickVoice();
  }
  pickVoice() {
    try {
      if (!('speechSynthesis' in window)) { this.enabled = false; return; }
      const vs = speechSynthesis.getVoices();
      const want = this.opts.lang || 'en-GB';
      this.voice = vs.find((v) => v.lang === want && /female|serena|kate|libby|sonia|hazel|susan|martha/i.test(v.name)) ||
        vs.find((v) => v.lang === want) || vs.find((v) => v.lang && v.lang.startsWith('en')) || null;
    } catch (e) { this.enabled = false; }
  }
  reset(s) { this.ptr = 0; while (this.ptr < this.notes.length && this.notes[this.ptr].s < s + 5) this.ptr++; try { speechSynthesis.cancel(); } catch (e) {} }
  say(text, urgent) {
    if (!this.enabled) return;
    try {
      if (urgent || speechSynthesis.pending) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (this.voice) u.voice = this.voice;
      u.rate = this.opts.rate || 1.22; u.pitch = this.opts.pitch || 1; u.volume = this.opts.volume == null ? 1 : this.opts.volume;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  // returns notes newly called this frame (for HUD)
  update(s, speed) {
    const ahead = Math.max(75, speed * this.lead);
    let called = null;
    while (this.ptr < this.notes.length && this.notes[this.ptr].s - s < ahead) {
      // gather a chunk of linked notes
      const chunk = [this.notes[this.ptr]]; this.ptr++;
      while (chunk[chunk.length - 1].link && this.ptr < this.notes.length && chunk.length < 3) { chunk.push(this.notes[this.ptr]); this.ptr++; }
      const text = chunk.map((n) => n.text).join(' ');
      this.say(text);
      called = (called || []).concat(chunk);
    }
    return called;
  }
  upcoming(s, count) {
    const out = [];
    for (let k = Math.max(0, this.ptr - 4); k < this.notes.length && out.length < count; k++) if (this.notes[k].endS > s) out.push(this.notes[k]);
    return out;
  }
}

// ---- 14_physics.js
// ============================================================================
//  Vehicle physics: bicycle-model tyres, suspension DOF, collisions, damage
// ============================================================================
const TIRES = {
  all:    { name: 'All-terrain', mul: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  tarmac: { name: 'Tarmac slicks', mul: [1.12, 0.9, 0.78, 0.72, 0.78, 0.84, 0.9, 0.9, 0.86, 1] },
  gravel: { name: 'Gravel', mul: [0.95, 1.08, 0.95, 0.9, 1.02, 1.03, 1.0, 1.08, 1.06, 1] },
  snow:   { name: 'Snow studs', mul: [0.86, 0.95, 1.22, 1.55, 0.95, 0.92, 0.95, 0.95, 0.92, 1] },
  mud:    { name: 'Mud paddles', mul: [0.84, 1.0, 1.0, 0.82, 1.2, 1.15, 1.1, 1.0, 0.96, 1.1] },
};

function makeCarParams(veh, opt) {
  opt = opt || {};
  const cls = CLASS_BY_ID[veh.cls];
  const mods = opt.mods || {};
  const lv = (k) => mods[k] || 0;
  const P = { veh, cls };
  const su = opt.setup || {};
  P.mass = veh.mass * (1 - 0.04 * lv('weight')) * (1 + 0.02 * lv('armor'));
  P.power = veh.kw * 1000 * (1 + [0, 0.07, 0.14, 0.22][lv('engine')]) * (1 + [0, 0.08, 0.16, 0.25][lv('turbo')]) * ((opt.crew && opt.crew.power) || 1);
  // engine character
  P.electric = veh.engine === 'electric' || veh.engine === 'hover'; P.diesel = veh.engine === 'diesel';
  P.twoStroke = ['kart2', 'tuk2', 'sled2'].includes(veh.engine);
  P.gb = gearboxOf(veh);
  if (P.gb.type === 'manual') P.power *= 1.04;            // compensates for the time spent off the power band
  P.turbo = P.electric ? 0 : Math.max(veh.turbo || 0, [0, 0.14, 0.18, 0.22][lv('turbo')]);
  P.heat = 1 + (P.electric ? 0.15 * lv('turbo') : 0) + (P.turbo ? 0.1 : 0);
  P.cooling = lv('cooling');
  P.ebrake = P.electric ? 0.04 : P.diesel ? 0.055 : P.gb.type === 'manual' ? 0.04 : 0.025;
  P.pivot = !!veh.pivot;
  P.vTop = (veh.top / 3.6) * (1 + [0, 0.03, 0.06, 0.1][lv('engine')]) * (1 + (opt.setup ? (opt.setup.gear || 0) * 0.06 : 0));
  P.L = veh.wb; P.b = veh.wb * veh.fw; P.a = veh.wb - P.b;
  P.track = veh.tr;
  P.ride = su.ride || 0; P.h = veh.cg * (1 + 0.1 * P.ride);
  P.Iz = P.mass * (veh.wb * veh.wb + veh.tr * veh.tr) * (veh.izK || 0.2);
  P.steerLock = veh.lock * DEG * (1 + 0.12 * (su.steer || 0));
  P.steerRate = 1 + 0.2 * (su.steer || 0);
  P.diff = su.diff || 'lsd';
  P.brakeBias = su.bias != null ? su.bias : 0.62;
  P.springs = su.springs || 0;
  P.driveF = veh.drive === 'AWD' ? (veh.front || 0.4) : veh.drive === 'FWD' ? 1 : 0;
  P.vKnee = 5.5 * (1 - 0.05 * lv('drivetrain')) * (1 - (opt.setup ? (opt.setup.gear || 0) * -0.08 : 0));
  P.fMax = P.power / P.vKnee * (1 + 0.05 * lv('drivetrain'));
  P.brakeF = P.mass * G * 0.95 * (1 + 0.12 * lv('brakes'));
  P.crr0 = 0.015;
  P.cd = Math.max(0.04, (P.power / P.vTop - P.crr0 * P.mass * G) / (P.vTop * P.vTop));
  const tire = TIRES[opt.tires || 'all'] || TIRES.all;
  const wx = WEATHER[opt.weather || 'clear'] || WEATHER.clear;
  const crew = opt.crew || null;
  P.mu = new Float32Array(10); P.crr = new Float32Array(10); P.B = new Float32Array(10); P.C = new Float32Array(10);
  for (let s = 0; s < 10; s++) {
    const S = SURFACES[s];
    let m = S.grip * cls.surf[s] * ((veh.surfAdj && veh.surfAdj[s]) || 1) * (veh.ski ? 1 : tire.mul[s]);
    m *= s === SURF.TARMAC ? wx.tarmacGrip : wx.grip;
    if (crew && crew.grip && crew.grip[s]) m *= crew.grip[s];
    if (crew && crew.night && opt.night) m *= crew.night;
    m *= 1 + 0.03 * lv('tires');
    P.mu[s] = m;
    P.crr[s] = S.crr * cls.crr[s] * (veh.crrAdj || 1);
    P.B[s] = S.B; P.C[s] = S.C;
  }
  P.gripF = veh.gripF || 1; P.gripR = veh.gripR || 1;
  const sp = veh.susp;
  P.sag = sp[0] * (1 - 0.2 * P.springs); P.comp = sp[1] * (1 + 0.15 * lv('suspension')) * (1 + 0.25 * P.ride); P.droop = sp[2];
  P.k = P.mass * G / P.sag; P.c = 2 * sp[3] * (1 + 0.15 * P.springs) * Math.sqrt(P.k * P.mass);
  P.rideFree = P.h + P.sag;
  P.rollK = 1 - 0.35 * P.springs;
  P.airYaw = clamp(650 / P.mass, 0.6, 2.6);
  P.dur = veh.dur * (1 + [0, 0.25, 0.45, 0.7][lv('armor')]) * (crew && crew.tough ? crew.tough : 1);
  P.rough = clamp(veh.rough + 0.12 * lv('suspension') + 0.06 * P.ride - 0.08 * P.springs, 0, 1);
  P.three = !!veh.three; P.tip = veh.tip || 0; P.ski = !!veh.ski;
  P.len = veh.dims[0]; P.wid = veh.dims[1];
  P.wr = veh.wr;
  P.punctureRes = (crew && crew.puncture) || 1;
  const acc = opt.acc || {};
  P.snorkel = !!acc.snorkel;
  if (acc.bullbar) P.dur *= 1.05;
  if (acc.wing) P.gripR *= 1.02;
  // manual gearbox: geometric ratios, first gear tops out at ~32% of top speed
  if (P.gb.type === 'manual') {
    const n = P.gb.n, q = Math.pow(0.32, 1 / (n - 1));
    P.gTop = []; for (let i = 0; i < n; i++) P.gTop.push(P.vTop * 1.03 * Math.pow(q, n - 1 - i));
  }
  return P;
}
// tyre abrasion by surface (wear rate multiplier)
const WEAR_ABR = [1.0, 1.3, 0.4, 0.3, 0.55, 0.8, 0.4, 1.1, 1.8, 0.2];
// 0-60 km/h on dry tarmac (garage spec sheet)
function accelTime(P, target) {
  target = target || 60 / 3.6;
  let v = 0, t = 0; const dt = 0.01, grip = P.mu[0] * P.mass * G * (P.driveF > 0 ? 0.95 : 0.62);
  while (v < target && t < 30) {
    const F = Math.min(grip, P.fMax, P.power / Math.max(v, P.vKnee)) - P.cd * v * v - P.crr0 * P.mass * G;
    if (F <= 0) return null;
    v += F / P.mass * dt; t += dt;
  }
  return t < 30 ? t : null;
}

class Car {
  constructor(P, st) {
    this.P = P; this.st = st;
    this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = 0; this.yawRate = 0;
    this.steer = 0; this.thr = 0; this.brk = 0; this.hb = 0;
    this.roadIdx = 0; this.q = {}; this.wq = [{}, {}, {}, {}]; this.tmp = {};
    this.wheelH = new Float32Array(4); this.wheelSurf = new Uint8Array(4); this.wheelRoad = new Float32Array(4);
    this.N = 0; this.air = 0; this.airTime = 0; this.maxAir = 0;
    this.gF = 0; this.gR = 0; this.ground = 0;
    this.aLong = 0; this.aLat = 0; this.u = 0; this.vl = 0;
    this.wheelRot = new Float32Array(4); this.wheelComp = new Float32Array(4);
    this.slip = 0; this.spin = 0; this.skid = 0;
    this.damage = { engine: 0, steer: 0, susp: 0, body: 0, tires: [0, 0, 0, 0] };
    this.pull = 1;
    this.reverse = false; this.gear = 1; this.rpm = 0;
    this.events = [];
    this.bump = 0; this.bumpV = 0;
    this.tilt = 0; this.tipTimer = 0;
    this.inWater = 0;
    this.gear = 1; this.shiftT = 0; this.manual = false; this.gx = 0; this.limT = 0;
    this.boost = 0; this.bov = false; this.temp = 0.3; this.hot = false;
    this.launchT = 0; this.bogT = 0; this.misT = 0; this.prevThr = 0;
    this.airPitch = 0; this.visPitch = 0; this.brakeLight = 0;
    this.assist = 0.6;   // 0 = raw, 1 = max stability help
    this.circ = [];
    const r = P.wid * 0.46, half = Math.max(0, P.len * 0.5 - r);
    this.circ = [{ o: half, r }, { o: 0, r }, { o: -half, r }];
  }
  place(s, lat) {
    const st = this.st, p = st.posAt(s, lat || 0);
    this.x = p.x; this.z = p.z; this.yaw = p.h;
    this.roadIdx = st.idxAtS(s);
    this.y = p.y + this.P.h;
    this.vx = this.vy = this.vz = 0; this.yawRate = 0; this.steer = 0;
    this.gear = 1; this.shiftT = 0; this.boost = 0; this.airPitch = 0; this.launchT = 0; this.bogT = 0;
    this.aLong = this.aLat = 0; this.air = 0; this.airTime = 0; this.inWater = 0; this.tilt = 0; this.tipTimer = 0;
    st.locate(this.x, this.z, this.roadIdx, 30, this.q);
  }
  get speed() { return Math.hypot(this.vx, this.vz); }

  step(dt, inp) {
    const P = this.P, st = this.st, D = this.damage;
    if (!D.wear) D.wear = [0, 0, 0, 0];
    const speed = Math.hypot(this.vx, this.vz);
    // ---- inputs
    const lockScale = inp.analog ? lerp(1, 0.48, clamp(speed / (P.vTop * 0.85), 0, 1)) : lerp(1, 0.32, clamp(speed / (P.vTop * 0.8), 0, 1));
    const target = clamp(inp.steer, -1, 1) * P.steerLock * lockScale * (1 - 0.3 * D.steer);
    const rate = P.steerRate * (inp.analog ? 5.5 : 2.6) * (Math.abs(target) < Math.abs(this.steer) || Math.sign(target) !== Math.sign(this.steer) ? 1.8 : 1);
    this.steer += clamp(target - this.steer, -rate * dt, rate * dt);
    let flatPull = 0;
    for (let w = 0; w < 4; w++) if (D.tires[w] > 0.9) flatPull += (w & 1 ? 1 : -1) * (w < 2 ? 0.022 : 0.012);
    const delta = this.steer + this.pull * D.steer * 0.05 + flatPull;
    this.thr += clamp(inp.throttle - this.thr, -8 * dt, 8 * dt);
    this.brk += clamp(inp.brake - this.brk, -8 * dt, 8 * dt);
    this.hb = inp.handbrake;

    // ---- ground under the four contact points
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fx = sy, fz = cy, rx = -cy, rz = sy;
    const hl = P.track * 0.5;
    for (let w = 0; w < 4; w++) {
      const ox = w < 2 ? P.a : -P.b;
      const oy = P.three && w < 2 ? 0 : (w & 1 ? hl : -hl);
      const q = st.query(this.x + fx * ox + rx * oy, this.z + fz * ox + rz * oy, this.roadIdx, this.wq[w]);
      this.wheelH[w] = q.h; this.wheelSurf[w] = q.surf; this.wheelRoad[w] = q.onRoad;
    }
    const wh = this.wheelH;
    const hF = (wh[0] + wh[1]) * 0.5, hR = (wh[2] + wh[3]) * 0.5, hL = (wh[0] + wh[2]) * 0.5, hRt = (wh[1] + wh[3]) * 0.5;
    const gF = (hF - hR) / P.L, gR = P.three ? 0 : (hRt - hL) / P.track;
    this.gF = gF; this.gR = gR;
    const ground = hR + (hF - hR) * (P.b / P.L);
    this.ground = ground;
    const gx = fx * gF + rx * gR, gz = fz * gF + rz * gR;
    const vyG = gx * this.vx + gz * this.vz;

    // ---- surface roughness (bumps load and shakes the car)
    let rough = 0, crr = 0, offRoad = 0, water = 0;
    for (let w = 0; w < 4; w++) {
      const s = this.wheelSurf[w];
      rough += SURFACES[s].rough * (this.wheelRoad[w] > 0 ? 1 : 1.8);
      crr += P.crr[s] * (this.wheelRoad[w] > 0 ? 1 : 2.4);
      if (this.wheelRoad[w] <= 0) offRoad++;
      if (s === SURF.WATER) water++;
    }
    rough *= 0.25 * (1 - 0.75 * P.rough) * (1 + D.susp); crr *= 0.25; offRoad *= 0.25;
    this.offRoad = offRoad; this.inWater = water * 0.25;
    this.bumpV += (-this.bump * 90 - this.bumpV * 6) * dt + (Math.random() - 0.5) * rough * speed * 4.5 * dt * 10;
    this.bump += this.bumpV * dt;

    // ---- suspension (single vertical DOF)
    const comp = ground + P.rideFree - this.y;
    let N = 0;
    if (comp > 0) { N = P.k * comp - P.c * (this.vy - vyG); if (N < 0) N = 0; }
    N *= 1 + clamp(this.bump * 3, -0.35, 0.35);
    const wasAir = this.air;
    if (N <= 0) { this.air += dt; } else {
      if (this.air > 0.25) {
        const mis = Math.abs(this.visPitch + Math.atan(gF));
        const impact = Math.max(0, -(this.vy - vyG)) * clamp(0.8 + mis * 1.6, 0.8, 1.6);
        this.events.push({ type: 'land', v: impact, air: this.air, mis });
        if (this.air > 0.55 && mis < 0.12) this.events.push({ type: 'cleanland' });
        const thr = 4.5 + P.comp * 22;
        if (impact > thr) this.hurt('susp', ((impact - thr) / 6) ** 2 * 0.6);
      }
      this.air = 0;
    }
    this.N = N;
    if (this.air > 0) this.airTime += dt;

    // ---- tyres
    const muW = (w) => P.mu[this.wheelSurf[w]] * (this.wheelRoad[w] > 0 ? 1 : 0.9) * (1 - 0.6 * D.tires[w]) * (1 - 0.1 * D.wear[w]) * (1 - 0.15 * D.susp);
    const muF = (muW(0) + muW(1)) * 0.5 * P.gripF, muR = (muW(2) + muW(3)) * 0.5 * P.gripR;
    const sF = this.wheelSurf[0], sR = this.wheelSurf[2];
    let NF = N * (P.b / P.L) - P.mass * this.aLong * P.h / P.L;
    NF = clamp(NF, N * 0.12, N * 0.88); const NR = N - NF;
    const u = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
    this.u = u; this.vl = vl;
    const rr = -this.yawRate;
    const cd = Math.cos(delta), sd = Math.sin(delta);
    const vfl = vl + P.a * rr;
    const lonF = u * cd + vfl * sd, latF = -u * sd + vfl * cd;
    const vmin = 1.4;
    const aF = Math.atan2(latF, Math.max(Math.abs(lonF), vmin));
    const vrl = vl - P.b * rr;
    const aR = Math.atan2(vrl, Math.max(Math.abs(u), vmin));
    let FyF = -muF * NF * Math.sin(P.C[sF] * Math.atan(P.B[sF] * aF));
    let FyR = -muR * NR * Math.sin(P.C[sR] * Math.atan(P.B[sR] * aR));

    // ---- drive / brake / reverse
    const thr = this.thr, brk = this.brk;
    if (this.reverse) { if (thr > 0.1 || u > 1.5) this.reverse = false; }
    else if (brk > 0.3 && u < 0.6 && thr < 0.05) this.reverse = true;
    let Fdrive = 0, Fbrake = 0;
    const pm = this.powertrain(dt, u, speed, thr, brk, inp);
    const pw = P.power * (1 - 0.55 * D.engine) * pm;
    if (this.reverse) {
      if (brk > 0.05 && u > -5.5) Fdrive = -brk * Math.min(P.fMax * 0.55, pw * 0.5 / Math.max(-u, 1));
    } else {
      if (u < -0.6) Fbrake += thr * P.brakeF;
      else {
        const lim = clamp((P.vTop * 1.02 - u) / (P.vTop * 0.04), 0, 1);
        const fm = P.fMax * (this.launchT > 0 ? 1.22 : 1) * (1 - 0.35 * D.engine) * Math.min(1, pm * 1.15);
        Fdrive = thr * Math.min(fm, pw / Math.max(Math.abs(u), P.vKnee)) * lim;
        // engine braking / regen when you lift off
        if (thr < 0.05 && u > 1 && N > 0) {
          const g = P.gb.type === 'manual' ? 0.5 + 0.8 * clamp(this.gx, 0, 1.3) : 1;
          Fdrive = -P.mass * G * P.ebrake * g * clamp(u / 4, 0, 1);
        }
      }
      Fbrake += brk * P.brakeF;
    }
    if (this.inWater > 0) Fdrive *= 0.85;
    const hbOn = this.hb > 0.5;
    let FxF = Fdrive * P.driveF, FxR = hbOn ? 0 : Fdrive * (1 - P.driveF);
    const bdir = -clamp(u / 0.6, -1, 1);
    FxF += Fbrake * P.brakeBias * bdir; FxR += Fbrake * (1 - P.brakeBias) * bdir;
    // friction circle per axle
    const capF = Math.max(1, muF * NF), capR = Math.max(1, muR * NR);
    let spinR = 0;
    if (Math.abs(FxF) > capF) FxF = sgn(FxF) * capF * 0.94;
    // traction control (assist): keep some lateral grip for the rear under power
    const A = this.assist;
    if (A > 0 && Fdrive > 0 && !hbOn) {
      const dem = Math.min(1, Math.abs(FyR) / capR);
      const allow = capR * Math.max(0.35, Math.sqrt(Math.max(0, 1 - dem * dem))) * lerp(1.25, 0.92, A);
      if (Math.abs(FxR) > allow) FxR = sgn(FxR) * allow;
    }
    // differential: an open diff spins the inside wheel when cornering, a locked one finds more drive
    let capD = capR;
    if (Fdrive > 0) {
      if (P.diff === 'open') capD *= 1 - 0.16 * clamp(Math.abs(this.aLat) / 7, 0, 1);
      else if (P.diff === 'locked') capD *= 1.06;
    }
    if (Math.abs(FxR) > capD) { spinR = Math.abs(FxR) / capD - 1; FxR = sgn(FxR) * capD * 0.9; }
    if (this.bogT > 0) spinR += 0.5;
    const latCapF = capF * Math.sqrt(Math.max(0.14, 1 - (FxF / capF) ** 2));
    const latCapR = capR * Math.sqrt(Math.max(lerp(0.1, 0.4, A), 1 - (FxR / capR) ** 2));
    FyF = clamp(FyF, -latCapF, latCapF); FyR = clamp(FyR, -latCapR, latCapR);
    if (hbOn && N > 0) {
      const vm = Math.hypot(u, vrl), kmu = capR * 0.78;
      if (vm > 0.4) { FxR = -kmu * u / vm; FyR = -kmu * vrl / vm; }
    }
    // rolling resistance (flat tyres drag)
    let flats = 0; for (let w = 0; w < 4; w++) if (D.tires[w] > 0.9) flats++;
    const Frr = (crr + flats * 0.03) * N * clamp(u / 0.6, -1, 1);
    const Fx = FxR + FxF * cd - FyF * sd - Frr;
    const Fy = FyR + FyF * cd + FxF * sd;
    let Mz = P.a * (FyF * cd + FxF * sd) - P.b * FyR;
    Mz += this.bumpV * rough * P.Iz * 0.6;     // rough surfaces kick the tail around
    if (P.diff === 'locked' && N > 0) Mz -= rr * P.Iz * 0.9 * clamp(Math.abs(u) / 12, 0, 1);   // locked diff resists rotation
    // stability assist: resist big slides unless the handbrake is pulled
    if (A > 0 && N > 0 && speed > 4 && !hbOn) {
      const beta = Math.atan2(vl, Math.abs(u) + 0.5), lim = lerp(0.5, 0.16, A);
      const ex = beta - clamp(beta, -lim, lim);
      Mz += ex * P.Iz * 14 * A;
    }
    // ---- integrate horizontal
    let ax = (Fx * fx + Fy * rx) / P.mass, az = (Fx * fz + Fy * rz) / P.mass;
    if (N > 0) { const gl = 1 / Math.sqrt(1 + gx * gx + gz * gz); ax -= (N * gx * gl) / P.mass; az -= (N * gz * gl) / P.mass; }
    const sp = Math.hypot(this.vx, this.vz);
    ax -= (P.cd * sp * this.vx) / P.mass; az -= (P.cd * sp * this.vz) / P.mass;
    if (this.inWater > 0) { const wd = 0.014 * this.inWater * (P.snorkel ? 0.5 : 1); ax -= wd * sp * this.vx; az -= wd * sp * this.vz; }
    this.vx += ax * dt; this.vz += az * dt;
    let rrN = rr + (Mz / P.Iz) * dt;
    if (N <= 0) {
      rrN *= 1 - 0.5 * dt;
      rrN += clamp(inp.steer, -1, 1) * P.airYaw * dt;            // steer in the air to line up the landing
      this.airPitch = clamp(this.airPitch + ((inp.throttle || 0) - (inp.brake || 0)) * 1.3 * dt, -0.6, 0.6);
    } else this.airPitch *= Math.exp(-6 * dt);
    this.visPitch = N <= 0 ? -Math.atan2(this.vy, Math.max(4, Math.hypot(this.vx, this.vz))) * 0.7 + this.airPitch : -Math.atan(gF);
    // low-speed kinematic blend (stops twitching at parking speeds)
    const u2 = this.vx * fx + this.vz * fz, vl2 = this.vx * rx + this.vz * rz;
    const blend = clamp((Math.abs(u2) - 0.5) / 2.5, 0, 1);
    if (N > 0 && blend < 1) {
      let rrK = (u2 * Math.tan(delta)) / P.L;
      if (P.pivot) rrK += (this.steer / P.steerLock) * 2.3 * (1 - clamp(Math.abs(u2) / 3.5, 0, 1));   // zero-turn: spin on the spot
      rrN = lerp(rrK, rrN, blend);
      const vlK = vl2 * blend;
      let uu = u2;
      if (Math.abs(uu) < 0.35 && thr < 0.05 && !(this.reverse && brk > 0.05)) uu *= 0.85;
      this.vx = uu * fx + vlK * rx; this.vz = uu * fz + vlK * rz;
    }
    this.yawRate = -rrN;
    this.yaw += this.yawRate * dt;
    this.x += this.vx * dt; this.z += this.vz * dt;
    // ---- vertical
    this.vy += (N / P.mass - G) * dt;
    this.y += this.vy * dt;
    const minY = ground + P.rideFree - P.sag - P.comp;
    if (this.y < minY) {
      const rel = this.vy - vyG;
      if (rel < -2.5) this.events.push({ type: 'bottom', v: -rel });
      if (rel < -8 - P.comp * 20) this.hurt('susp', ((-rel - 8) / 8) ** 2 * 0.5);
      this.y = minY; if (rel < 0) this.vy = vyG;
    }
    // ---- bookkeeping
    this.aLong = damp(this.aLong, Fx / P.mass, 10, dt);
    this.aLat = damp(this.aLat, Fy / P.mass, 10, dt);
    this.slip = Math.abs(vrl) + Math.abs(latF) * 0.5;
    this.skid = N > 0 ? clamp((Math.abs(aR) - 0.1) * 3 + spinR * 0.6 + (hbOn && speed > 2 ? 0.6 : 0) + (brk > 0.8 && speed > 8 ? 0.3 : 0), 0, 1) : 0;
    this.spin = spinR;
    this.brakeLight = brk > 0.1 && !this.reverse ? 1 : 0;
    // tyre wear: distance, sliding and wheelspin on abrasive surfaces
    if (N > 0 && speed > 1) {
      for (let w = 0; w < 4; w++) {
        const sl = w >= 2 ? this.skid + spinR : this.skid * 0.6 + Math.abs(aF) * 0.8;
        if (!P.noWear) D.wear[w] = Math.min(1, D.wear[w] + dt * WEAR_ABR[this.wheelSurf[w]] * (speed * 0.00005 + sl * 0.0022));
      }
    }
    for (let w = 0; w < 4; w++) {
      const r = w < 2 ? P.wr[0] : P.wr[1];
      const lock = w >= 2 && hbOn;
      this.wheelRot[w] += lock ? 0 : ((u * (1 + (w >= 2 ? spinR * 0.6 : 0))) / r) * dt;
    }
    // tuk-tuk tipping
    if (P.three) {
      const lat = Math.abs(this.aLat) / G;
      const t = clamp((lat - P.tip * 0.8) / (P.tip * 0.5), 0, 1);
      this.tilt = damp(this.tilt, t * -sgn(this.aLat), 6, dt);
      if (lat > P.tip * 1.28 && N > 0) { this.tipTimer += dt; if (this.tipTimer > 0.35) { this.events.push({ type: 'tip' }); this.tipTimer = 0; } }
      else this.tipTimer = Math.max(0, this.tipTimer - dt);
    }
    this.prevThr = thr;
    // ---- collisions and road tracking
    this.collide();
    st.locate(this.x, this.z, this.roadIdx, 20, this.q);
    if (this.q.dist > 30) { const g = st.nearest(this.x, this.z, 300, this.tmp); if (g && g.dist + 2 < this.q.dist) Object.assign(this.q, g); }
    this.roadIdx = this.q.i;
  }

  // gearbox, revs, turbo, misfires, launch and temperature. Returns a power multiplier.
  powertrain(dt, u, speed, thr, brk, inp) {
    const P = this.P, D = this.damage, gb = P.gb, au = Math.abs(u);
    let pm = 1, rpmT;
    const spdR = au / P.vTop;
    if (gb.type === 'manual') {
      const n = gb.n;
      if (this.shiftT > 0) { this.shiftT -= dt; pm *= 0.12; }
      if (!this.manual && !this.reverse && this.shiftT <= 0) {
        const x = au / P.gTop[this.gear - 1];
        if (x > 0.96 && this.gear < n && thr > 0.05) { this.gear++; this.shiftT = gb.shift; this.events.push({ type: 'shift', up: true }); }
        else if (this.gear > 1 && au < P.gTop[this.gear - 2] * 0.74) { this.gear--; this.shiftT = gb.shift * 0.5; this.events.push({ type: 'shift', up: false }); }
      }
      if (this.reverse) this.gear = 1;
      const x = au / P.gTop[this.gear - 1];
      this.gx = x;
      pm *= 0.55 + 0.45 * Math.sin(Math.min(1, x) * Math.PI / 2);
      if (x > 1.0) {                                          // rev limiter
        this.limT += dt * 30;
        pm *= Math.sin(this.limT) > 0 ? 0 : 0.6;
      }
      const clutch = this.gear === 1 && au < 3 ? thr * (1 - au / 3) * 0.6 : 0;
      rpmT = clamp(0.16 + 0.86 * x + clutch, 0.14, 1.06 + (x > 1 ? Math.sin(this.limT) * 0.03 : 0));
    } else if (gb.type === 'cvt') {
      rpmT = clamp(0.22 + thr * 0.5 + spdR * 0.38, 0.18, 1.02);
      this.gx = spdR;
    } else {
      rpmT = clamp(0.12 + spdR * 0.92 + (P.electric ? 0 : thr * 0.08), 0.12, 1.06);
      this.gx = spdR;
    }
    if (inp.rev != null) rpmT = Math.max(rpmT, 0.2 + inp.rev * 0.85);   // revving on the start line
    rpmT += this.spin * 0.35 + (this.air > 0.1 ? thr * 0.25 : 0);
    this.rpm = damp(this.rpm, clamp(rpmT, 0.1, 1.15), this.shiftT > 0 ? 25 : 9, dt);
    // turbo spool / blow-off
    if (P.turbo > 0) {
      const tgt = (thr > 0.3 || (inp.rev || 0) > 0.3) ? clamp((this.rpm - 0.3) / 0.6, 0, 1) : 0;
      this.boost += (tgt - this.boost) * (tgt > this.boost ? 1.3 : 5) * dt;
      if (this.boost > 0.55 && thr < 0.15 && !this.bov && !(inp.rev > 0.3)) { this.bov = true; this.events.push({ type: 'bov', v: this.boost }); }
      if (thr > 0.5) this.bov = false;
      pm *= 1 - P.turbo * (1 - this.boost);
    }
    // backfire on a sharp lift from high revs
    if (!P.electric && this.prevThr > 0.7 && thr < 0.1 && this.rpm > 0.72 && Math.random() < 0.6) this.events.push({ type: 'backfire' });
    // misfires with a badly damaged engine
    if (this.misT > 0) { this.misT -= dt; pm *= 0.1; }
    else if (D.engine > 0.45 && thr > 0.3 && Math.random() < dt * (D.engine - 0.45) * 6) { this.misT = 0.1 + Math.random() * 0.12; this.events.push({ type: 'misfire' }); }
    // launch
    if (this.launchT > 0) this.launchT -= dt;
    if (this.bogT > 0) { this.bogT -= dt; pm *= 0.55; }
    // temperature: heads for a target set by load, damage, airflow and (for sleds) snow under the slides
    const s0 = this.wheelSurf[2], snowy = s0 === SURF.SNOW || s0 === SURF.ICE;
    let tgt = 0.3 + 0.5 * thr * clamp(this.rpm, 0, 1) * P.heat + 0.4 * D.engine - 0.15 * clamp(speed / 20, 0, 1);
    if (P.ski && !snowy && speed > 2) tgt += 0.5;
    if (P.ski && snowy) tgt -= 0.1;
    if (this.inWater > 0) tgt -= 0.5;
    tgt *= 1 - 0.12 * P.cooling;
    this.temp += (tgt - this.temp) * (tgt > this.temp ? 0.06 : 0.1) * dt;
    if (this.temp > 1) pm *= Math.max(0.8, 1 - (this.temp - 1) * 1.2);
    if (this.temp > 1.02 && !this.hot) { this.hot = true; this.events.push({ type: 'overheat' }); }
    if (this.temp < 0.9) this.hot = false;
    return pm;
  }
  shiftUp() { const gb = this.P.gb; if (gb.type !== 'manual' || this.gear >= gb.n || this.reverse) return; this.gear++; this.shiftT = gb.shift; this.events.push({ type: 'shift', up: true }); }
  shiftDown() { const gb = this.P.gb; if (gb.type !== 'manual' || this.gear <= 1) return; this.gear--; this.shiftT = gb.shift * 0.6; this.events.push({ type: 'shift', up: false }); }
  launch(kind) { if (kind === 'perfect') this.launchT = 1.3; else if (kind === 'early') this.bogT = 0.9; }
  gearLabel() {
    if (this.reverse) return 'R';
    const gb = this.P.gb;
    if (gb.type === 'manual') return String(this.gear);
    return Math.abs(this.u) < 0.3 && this.thr < 0.05 ? 'N' : 'D';
  }

  hurt(part, amt) {
    amt = amt / this.P.dur * (this.soften || 1);
    if (amt <= 0) return;
    const D = this.damage;
    if (part === 'tires') { const w = (Math.random() * 4) | 0; D.tires[w] = Math.min(1, D.tires[w] + amt); return; }
    D[part] = Math.min(1, D[part] + amt);
    D.body = Math.min(1, D.body + amt * 0.5);
  }

  collide() {
    const st = this.st, sc = st.scatter;
    if (!sc) return;
    const P = this.P, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (const c of this.circ) {
      const cx = this.x + fx * c.o, cz = this.z + fz * c.o, cr = c.r;
      sc.colliders.query(cx, cz, cr + 1, (o) => {
        let nx, nz, pen, px, pz;
        if (o.c === 1) {
          const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz);
          pen = cr + o.r - d; if (pen <= 0 || o.dead) return;
          nx = d > 1e-4 ? dx / d : 1; nz = d > 1e-4 ? dz / d : 0;
          px = o.x + nx * o.r; pz = o.z + nz * o.r;
        } else {
          const sx = o.x2 - o.x1, sz = o.z2 - o.z1, L2 = sx * sx + sz * sz;
          let t = ((cx - o.x1) * sx + (cz - o.z1) * sz) / L2; t = clamp(t, 0, 1);
          px = o.x1 + sx * t; pz = o.z1 + sz * t;
          const dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz);
          pen = cr - d; if (pen <= 0) return;
          nx = d > 1e-4 ? dx / d : 0; nz = d > 1e-4 ? dz / d : 1;
        }
        this.x += nx * pen; this.z += nz * pen;
        const ox = px - this.x, oz = pz - this.z;
        const vcx = this.vx + this.yawRate * oz, vcz = this.vz - this.yawRate * ox;
        const vn = vcx * nx + vcz * nz;
        if (vn >= 0 || o.dead) return;
        const v0 = Math.hypot(this.vx, this.vz), vx0 = this.vx, vz0 = this.vz;
        const rn = oz * nx - ox * nz;
        const e = o.soft ? 0.08 : 0.3;
        const J = (-(1 + e) * vn) / (1 / P.mass + (rn * rn) / P.Iz);
        this.vx += (J * nx) / P.mass; this.vz += (J * nz) / P.mass; this.yawRate += (J * rn) / P.Iz;
        const tx = -nz, tz = nx, vt = vcx * tx + vcz * tz, rt = oz * tx - ox * tz;
        let Jt = -vt / (1 / P.mass + (rt * rt) / P.Iz);
        const mu = o.kind === 'snowbank' ? 0.25 : o.kind === 'rail' ? 0.15 : 0.45;
        Jt = clamp(Jt, -mu * J, mu * J);
        this.vx += (Jt * tx) / P.mass; this.vz += (Jt * tz) / P.mass; this.yawRate += (Jt * rt) / P.Iz;
        if (o.kind === 'snowbank') { this.vx *= 0.995; this.vz *= 0.995; }
        const imp = -vn;
        // glance off trees and posts: one hit costs about half the speed, not all of it
        if (o.c === 1 && !o.soft && o.kind !== 'pillar') { const v1 = Math.hypot(this.vx, this.vz), keep = v0 * (o.r > 1.2 ? 0.3 : 0.5); if (v1 < keep) { const sg = (vx0 * tx + vz0 * tz) >= 0 ? 1 : -1; this.vx = tx * sg * keep + nx * 1.4; this.vz = tz * sg * keep + nz * 1.4; } this.yawRate *= 0.5; }
        this.soften = this.grace > 0 ? 0 : 0.5; if (!o.soft && imp > 3.5) this.grace = 1.3;
        if (imp > 1.2) this.events.push({ type: 'hit', v: imp, kind: o.kind, x: px, z: pz, front: c.o > 0.1, rear: c.o < -0.1, soft: o.soft });
        if (imp > 3.5) {
          const k = o.soft ? 0.12 : o.kind === 'rail' ? 0.55 : 1;
          const dmg = ((imp - 3.5) / 11) ** 2 * 0.55 * k;
          if (c.o > 0.1) { this.hurt('steer', dmg * 0.7); this.hurt('engine', dmg * 0.5); }
          else if (c.o < -0.1) { this.hurt('susp', dmg * 0.6); this.hurt('engine', dmg * 0.25); }
          else { this.hurt('susp', dmg * 0.8); this.hurt('steer', dmg * 0.3); }
          if (!o.soft && Math.random() < dmg * 0.8 * this.P.punctureRes) this.hurt('tires', 1);
          this.pull = Math.random() < 0.5 ? -1 : 1;
        }
        this.soften = 1;
      });
    }
  }
}

// ---- 15_ai.js
// ============================================================================
//  Racing line, speed profile, reference times and the autopilot driver
// ============================================================================
function computeRacingLine(st, margin) {
  const N = st.N, lim = Math.max(0, st.hw - margin);
  const o = new Float32Array(N), rx = new Float32Array(N), rz = new Float32Array(N);
  for (let i = 0; i < N; i++) { rx[i] = -Math.cos(st.hd[i]); rz[i] = Math.sin(st.hd[i]); }
  const px = Float32Array.from(st.x), pz = Float32Array.from(st.z);
  const passes = [[6, 50], [3, 50], [1, 40]];
  for (const [w, iters] of passes) {
    for (let it = 0; it < iters; it++) {
      for (let i = w; i < N - w; i++) {
        const mx = (px[i - w] + px[i + w]) * 0.5, mz = (pz[i - w] + pz[i + w]) * 0.5;
        const d = (mx - px[i]) * rx[i] + (mz - pz[i]) * rz[i];
        o[i] = clamp(o[i] + d * 0.5, -lim, lim);
        px[i] = st.x[i] + o[i] * rx[i]; pz[i] = st.z[i] + o[i] * rz[i];
      }
    }
  }
  // curvature of the line
  const k = new Float32Array(N), ds = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.max(0, i - 3), b = Math.min(N - 1, i + 3);
    const ax = px[a], az = pz[a], bx = px[i], bz = pz[i], cx = px[b], cz = pz[b];
    const cr = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    const l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - bx, cz - bz), l3 = Math.hypot(cx - ax, cz - az);
    k[i] = l1 * l2 * l3 > 1e-6 ? (2 * cr) / (l1 * l2 * l3) : 0;
    ds[i] = i < N - 1 ? Math.hypot(px[i + 1] - px[i], pz[i + 1] - pz[i]) : DS;
  }
  return { o, px, pz, k, ds };
}

// physics-limited speed along the racing line for a given car
function speedProfile(st, line, P, safety) {
  const N = st.N, v = new Float32Array(N);
  safety = safety || 0.9;
  for (let i = 0; i < N; i++) {
    const mu = P.mu[st.surf[i]];
    const k = Math.abs(line.k[i]);
    let vm = k > 1e-5 ? Math.sqrt((mu * G * safety) / k) : 1e9;
    if (st.kv[i] < -1e-3) vm = Math.min(vm, Math.sqrt(G / -st.kv[i]) * 1.45);
    v[i] = Math.min(P.vTop, vm);
  }
  const i0 = st.startIdx;
  v[i0] = 0;
  for (let i = i0 + 1; i < N; i++) {
    const vv = v[i - 1], mu = P.mu[st.surf[i]];
    const grade = (st.y[i] - st.y[i - 1]) / DS;
    const trac = mu * G * (P.driveF > 0 ? 0.95 : 0.62);
    let a = Math.min(trac, Math.min(P.fMax, P.power / Math.max(vv, 1)) / P.mass) - (P.cd * vv * vv) / P.mass - P.crr[st.surf[i]] * G - G * grade;
    a = Math.max(a, 0.05);
    v[i] = Math.min(v[i], Math.sqrt(vv * vv + 2 * a * line.ds[i - 1]));
  }
  for (let i = N - 2; i >= i0; i--) {
    const mu = P.mu[st.surf[i]];
    const dec = mu * G * 0.85 + (P.cd * v[i + 1] * v[i + 1]) / P.mass;
    v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * dec * line.ds[i]));
  }
  return v;
}

function refTimes(st, line, v) {
  const out = { total: 0, splits: [] };
  let t = 0, si = 0;
  const splitIdx = st.splits.map((s) => st.idxAtS(s));
  for (let i = st.startIdx; i < st.finishIdx; i++) {
    t += line.ds[i] / Math.max(0.5, (v[i] + v[i + 1]) * 0.5);
    if (si < splitIdx.length && i + 1 === splitIdx[si]) { out.splits.push(t); si++; }
  }
  out.total = t;
  return out;
}

// ---- autopilot (demo mode, attract screen and testing) ----------------------
class Autopilot {
  constructor(st, line, prof, P, skill) {
    this.st = st; this.line = line; this.prof = prof; this.P = P; this.skill = skill || 0.92;
    this.stuck = 0; this.revT = 0;
  }
  control(car, dt) {
    const st = this.st, line = this.line, P = this.P;
    const speed = car.speed;
    const i = car.roadIdx;
    const look = 5 + speed * 0.42;
    const j = Math.min(st.N - 1, i + Math.max(2, Math.round(look / DS)));
    const tx = line.px[j] - car.x, tz = line.pz[j] - car.z;
    // steer along the velocity direction when moving, so slides are handled naturally
    let fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    if (speed > 3 && car.u > 0) { fx = car.vx / speed; fz = car.vz / speed; }
    const rx = -fz, rz = fx;
    const lf = tx * fx + tz * fz, lr = tx * rx + tz * rz;
    const kap = (2 * lr) / Math.max(1, lf * lf + lr * lr);
    let delta = Math.atan(P.L * kap);
    // yaw-rate feedback: add lock when under-rotating, counter-steer when over-rotating
    const rrAct = -car.yawRate, rrDes = kap * Math.max(0, car.u);
    delta += clamp((rrDes - rrAct) * 0.35, -0.35, 0.35);
    const lock = P.steerLock * lerp(1, 0.48, clamp(speed / (P.vTop * 0.85), 0, 1));
    let steer = clamp(delta / Math.max(0.05, lock), -1, 1);
    const ahead = Math.min(st.N - 1, i + Math.round((speed * 0.35) / DS) + 1);
    let vt = Math.min(this.prof[ahead], this.prof[Math.min(st.N - 1, ahead + 3)]) * this.skill;
    if (i < st.startIdx + 6) vt = Math.max(vt, 12);
    let throttle = clamp((vt - speed) * 0.45 + 0.2, 0, 1), brake = clamp((speed - vt) * 0.25 - 0.05, 0, 1);
    if (Math.abs(car.q.lat) > st.hw + 1) throttle *= 0.6;
    // stuck recovery
    if (speed < 1.2 && throttle > 0.5) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * 2);
    if (this.stuck > 1.6) { this.revT = 1.4; this.stuck = 0; }
    if (this.revT > 0) { this.revT -= dt; return { steer: -steer, throttle: 0, brake: 1, handbrake: 0, analog: true }; }
    return { steer, throttle, brake, handbrake: 0, analog: true };
  }
}

// ---- 16_pipeline.js
// ============================================================================
//  Stage pipeline: geometry → terrain → scenery → racing line → notes
// ============================================================================
const QUALITY_VERTS = { potato: 30000, low: 50000, medium: 85000, high: 130000, ultra: 190000 };

let buildStageFull = function (wi, ci, quality) {
  const W = WORLDS[wi], C = W.courses[ci];
  const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
  const st = generateStage(W, C);
  st.terrain = new Terrain(st, QUALITY_VERTS[quality] || QUALITY_VERTS.medium);
  scatterStage(st);
  st.line = computeRacingLine(st, 0.9);
  // generic reference car for note timing (jumps) — a mid-pack golf cart
  const refP = makeCarParams(VEHICLE_BY_ID.fairway_flyer, { weather: C.weather });
  st.refProfile = speedProfile(st, st.line, refP, 0.92);
  st.notes = buildPaceNotes(st, st.refProfile);
  st.buildMs = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
  return st;
};

// reference time for a given car params on this stage (ideal line, ideal braking)
function stageRefTime(st, P) {
  const prof = speedProfile(st, st.line, P, 0.92);
  const r = refTimes(st, st.line, prof);
  // real drivers lose a little to tyre wear, gear changes and engine braking that the ideal profile ignores
  const k = 1.02 + (P.gb && P.gb.type === 'manual' ? 0.01 : 0);
  r.total *= k; if (r.splits) r.splits = r.splits.map((x) => x * k);
  return r;
}

// ---- 20_gfx_textures.js
// ============================================================================
//  Procedural canvas textures
// ============================================================================
const TEX = {};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c, opts) {
  const t = new THREE.CanvasTexture(c);
  opts = opts || {};
  t.wrapS = t.wrapT = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = opts.aniso || 8;
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function speckle(ctx, w, h, n, cols, rmin, rmax, rng) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = cols[(rng.next() * cols.length) | 0];
    const r = rmin + (rmax - rmin) * rng.next(), x = rng.next() * w, y = rng.next() * h;
    if (r < 2.5) ctx.fillRect(x, y, r, r * (0.6 + rng.next() * 0.8));
    else { ctx.beginPath(); ctx.ellipse(x, y, r * 0.5, r * (0.3 + rng.next() * 0.3), rng.next() * TAU, 0, TAU); ctx.fill(); }
  }
}
function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  const c = (v) => clamp(Math.round(v * f), 0, 255);
  return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
}

// Road surface texture. u = across the road, v = along it.
function roadTexture(surf, W) {
  const key = 'road' + surf + W.id;
  if (TEX[key]) return TEX[key];
  const w = 256, h = 512, c = mkCanvas(w, h), x = c.getContext('2d');
  const rng = new RNG(1234 + surf * 97);
  const verge = W.colors.verge;
  const base = {
    [SURF.TARMAC]: W.line ? '#66676a' : W.id === 'japan' ? '#3a3b3e' : '#404246', [SURF.GRAVEL]: W.id === 'greece' ? '#c7bda6' : W.id === 'mexico' ? '#b28f62' : W.id === 'portugal' ? '#a8865a' : W.id === 'wales' ? '#7d7360' : '#a39070',
    [SURF.SNOW]: '#e9eef3', [SURF.ICE]: '#cfe0ec', [SURF.MUD]: '#5d4733', [SURF.SAND]: '#dcc48e', [SURF.GRASS]: '#5f9e3a',
    [SURF.DIRT]: W.id === 'kenya' ? '#a8603a' : '#b45f34', [SURF.ROCKY]: '#b9b09e', [SURF.WATER]: '#6a5a45',
  }[surf];
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  const vs = (u0, u1, col, a) => { x.globalAlpha = a; x.fillStyle = col; x.fillRect(u0 * w, 0, (u1 - u0) * w, h); x.globalAlpha = 1; };
  if (surf === SURF.TARMAC) {
    speckle(x, w, h, 9000, W.line ? ['#56585c', '#74767a', '#808287', '#4e5054'] : ['#2e3033', '#4b4d52', '#55575c', '#36383b'], 1, 2.2, rng);
    vs(0.24, 0.36, '#2a2b2e', 0.35); vs(0.64, 0.76, '#2a2b2e', 0.35);
    if (W.line !== 'bare' && !/^inter/.test(W.line || '')) { vs(0.075, 0.09, '#e8e8e8', 0.85); vs(0.91, 0.925, '#e8e8e8', 0.85); } if (W.line && W.line.startsWith('inter')) { /* lanes solid at the edges, dashed between */ const n = +W.line.slice(5), wd = n === 3 ? 16 : 12.6, l0 = 1.55 / wd, lw = 3.65 / wd; vs(0.2, 0.8, base, 0.6); vs(0, 0.12, base, 1); vs(0.9, 1, base, 1); vs(l0, l0 + 0.011, '#e2b52c', 0.95); vs(l0 + lw * n, l0 + lw * n + 0.011, '#f0f0ee', 0.95); for (let k = 1; k < n; k++) { x.fillStyle = '#f0f0ee'; x.fillRect((l0 + lw * k) * w, 0, w * 0.011, h * 0.36); } } if (W.line === 'yellow') { vs(0.48, 0.492, '#e2b52c', 0.9); vs(0.508, 0.52, '#e2b52c', 0.9); }
    if (W.id === 'japan' || W.id === 'monaco') { x.fillStyle = W.id === 'japan' ? '#e8c030' : '#e8e8e8'; for (let v = 0; v < h; v += 128) x.fillRect(w * 0.494, v, w * 0.012, 70); }
    vs(0, 0.07, verge, 0.9); vs(0.93, 1, verge, 0.9);
  } else if (surf === SURF.GRAVEL || surf === SURF.DIRT || surf === SURF.ROCKY) {
    const dark = shade(base, 0.72), light = shade(base, 1.18);
    speckle(x, w, h, 7000, [dark, light, shade(base, 0.85), shade(base, 1.08)], 1, surf === SURF.ROCKY ? 5 : 3, rng);
    vs(0.22, 0.38, shade(base, 0.8), 0.45); vs(0.62, 0.78, shade(base, 0.8), 0.45);
    vs(0.45, 0.55, light, 0.25);
    if (surf === SURF.ROCKY) { speckle(x, w, h, 260, [shade(base, 0.62), shade(base, 1.25), '#8a8478'], 5, 11, rng); speckle(x, w, h, 900, [shade(base, 0.75), shade(base, 1.15)], 2, 4, rng); }
    vs(0, 0.08, verge, 0.7); vs(0.92, 1, verge, 0.7);
    speckle(x, w * 0.1, h, 600, [shade(verge, 0.7), shade(base, 1.1)], 1, 3, rng);
  } else if (surf === SURF.SNOW || surf === SURF.ICE) {
    speckle(x, w, h, 4000, ['#ffffff', '#dbe4ec', '#c9d6e2'], 1, 3, rng);
    vs(0.22, 0.38, surf === SURF.ICE ? '#9fc0d8' : '#aebdcc', 0.55); vs(0.62, 0.78, surf === SURF.ICE ? '#9fc0d8' : '#aebdcc', 0.55);
    if (surf === SURF.ICE) { x.strokeStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(rng.next() * w, rng.next() * h); x.lineTo(rng.next() * w, rng.next() * h); x.stroke(); } }
    vs(0, 0.06, '#ffffff', 0.9); vs(0.94, 1, '#ffffff', 0.9);
  } else if (surf === SURF.MUD || surf === SURF.WATER) {
    speckle(x, w, h, 5000, ['#4a3828', '#6b5640', '#3e2f22', '#7a644a'], 1, 4, rng);
    vs(0.22, 0.38, '#3a2b1e', 0.55); vs(0.62, 0.78, '#3a2b1e', 0.55);
    for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(70,80,85,0.45)'; x.beginPath(); x.ellipse(rng.next() * w, rng.next() * h, 10 + rng.next() * 30, 20 + rng.next() * 50, 0, 0, TAU); x.fill(); }
    vs(0, 0.07, verge, 0.7); vs(0.93, 1, verge, 0.7);
  } else if (surf === SURF.SAND) {
    for (let v = 0; v < h; v += 6) { x.fillStyle = v % 12 ? shade(base, 0.94) : shade(base, 1.05); x.fillRect(0, v, w, 3); }
    speckle(x, w, h, 3000, [shade(base, 0.85), shade(base, 1.1)], 1, 2, rng);
    vs(0.22, 0.38, shade(base, 0.86), 0.4); vs(0.62, 0.78, shade(base, 0.86), 0.4);
  } else if (surf === SURF.GRASS) {
    for (let k = 0; k < 4; k++) vs(k / 4, (k + 1) / 4, k % 2 ? '#78b84a' : '#5c9a38', 1);
    speckle(x, w, h, 6000, ['#4f8a2e', '#86c456', '#6aa845'], 1, 2, rng);
    vs(0.24, 0.36, '#4a7a30', 0.35); vs(0.64, 0.76, '#4a7a30', 0.35);
  }
  const t = canvasTex(c);
  TEX[key] = t;
  return t;
}

function detailTexture() {
  if (TEX.detail) return TEX.detail;
  const s = 256, c = mkCanvas(s, s), x = c.getContext('2d');
  const img = x.createImageData(s, s), n = new Noise2(99), rng = new RNG(5);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const v = 0.5 + 0.5 * n.fbm(i / 24, j / 24, 4);
    const g = clamp(Math.round(200 + v * 50 + (rng.next() - 0.5) * 34), 0, 255);
    const k = (j * s + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  TEX.detail = canvasTex(c, { srgb: false });
  return TEX.detail;
}

function softSprite() {
  if (TEX.sprite) return TEX.sprite;
  const s = 64, c = mkCanvas(s, s), x = c.getContext('2d');
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  TEX.sprite = canvasTex(c, { clamp: true, srgb: false });
  return TEX.sprite;
}

function textTexture(lines, opts) {
  opts = opts || {};
  const w = opts.w || 512, h = opts.h || 128, c = mkCanvas(w, h), x = c.getContext('2d');
  if (opts.checker) {
    const sq = h / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < w / sq; i++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * sq, j * sq, sq, sq); }
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, h * 0.2, w, h * 0.6);
  } else { x.fillStyle = opts.bg || '#0f5a2f'; x.fillRect(0, 0, w, h); }
  if (opts.stripe) { x.fillStyle = opts.stripe; x.fillRect(0, h - h * 0.12, w, h * 0.12); x.fillRect(0, 0, w, h * 0.06); }
  x.fillStyle = opts.fg || '#ffffff';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const L = Array.isArray(lines) ? lines : [lines];
  L.forEach((s, i) => {
    const fs = opts.size || Math.round(h * (L.length > 1 ? 0.36 : 0.6));
    x.font = 'italic 900 ' + fs + 'px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    x.fillText(s, w / 2, h / 2 + (i - (L.length - 1) / 2) * fs * 1.05);
  });
  return canvasTex(c, { aniso: 4 });
}

function chevronTexture() {
  if (TEX.chev) return TEX.chev;
  const w = 128, h = 64, c = mkCanvas(w, h), x = c.getContext('2d');
  x.fillStyle = '#111'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#ffd400';
  for (let i = 0; i < 3; i++) { const o = 14 + i * 38; x.beginPath(); x.moveTo(o, 6); x.lineTo(o + 22, 32); x.lineTo(o, 58); x.lineTo(o + 14, 58); x.lineTo(o + 36, 32); x.lineTo(o + 14, 6); x.closePath(); x.fill(); }
  TEX.chev = canvasTex(c, { clamp: true });
  return TEX.chev;
}

function numberTexture(num, bg, fg) {
  const key = 'num' + num + bg + fg;
  if (TEX[key]) return TEX[key];
  const c = mkCanvas(128, 128), x = c.getContext('2d');
  x.fillStyle = bg || '#ffffff'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = fg || '#111'; x.lineWidth = 6; x.strokeRect(5, 5, 118, 118);
  x.fillStyle = fg || '#111'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'italic 900 84px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
  x.fillText(String(num), 64, 70);
  TEX[key] = canvasTex(c, { clamp: true });
  return TEX[key];
}

// tileable water ripple normal map
function rippleTexture() {
  if (TEX.ripple) return TEX.ripple;
  const S = 256, c = mkCanvas(S, S), x = c.getContext('2d'), img = x.createImageData(S, S);
  const waves = [[3, 1, 0.5, 0.2], [-2, 4, 0.35, 1.3], [5, -3, 0.2, 2.1], [1, 7, 0.14, 0.7], [-7, -2, 0.1, 2.9], [9, 5, 0.06, 1.1]];
  const hgt = (u, v) => { let h = 0; for (const [a, b, amp, ph] of waves) h += amp * Math.sin(TAU * (a * u + b * v) + ph); return h; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S, v = j / S, e = 1 / S;
    const dx = (hgt(u + e, v) - hgt(u - e, v)) / (2 * e), dy = (hgt(u, v + e) - hgt(u, v - e)) / (2 * e);
    const nx = -dx * 0.02, ny = -dy * 0.02, nz = 1, l = Math.hypot(nx, ny, nz);
    const k = (j * S + i) * 4;
    img.data[k] = Math.round((nx / l * 0.5 + 0.5) * 255); img.data[k + 1] = Math.round((ny / l * 0.5 + 0.5) * 255); img.data[k + 2] = Math.round((nz / l * 0.5 + 0.5) * 255); img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  TEX.ripple = canvasTex(c, { srgb: false });
  return TEX.ripple;
}
const GFX = { quality: 'medium' };

// ---- 21_gfx_world.js
// ============================================================================
//  World rendering: terrain, road, water, sky, scenery instancing, props
// ============================================================================
class GeoBuilder {
  constructor() { this.parts = []; }
  add(geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x || 0, y || 0, z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
    this.parts.push({ geo, color: new THREE.Color(color), m });
    return this;
  }
  build(ao) {
    let n = 0;
    const gs = this.parts.map((p) => { const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone(); g.applyMatrix4(p.m); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    gs.forEach((g, k) => {
      const c = this.parts[k].color, cnt = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      for (let i = 0; i < cnt; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
      o += cnt; g.dispose();
    });
    if (ao) {
      let y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < n; i++) { y0 = Math.min(y0, pos[i * 3 + 1]); y1 = Math.max(y1, pos[i * 3 + 1]); }
      for (let i = 0; i < n; i++) {
        const f = ao[0] + (1 - ao[0]) * Math.pow(clamp((pos[i * 3 + 1] - y0) / Math.max(0.01, y1 - y0), 0, 1), ao[1] || 0.6);
        col[i * 3] *= f; col[i * 3 + 1] *= f; col[i * 3 + 2] *= f;
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }
}
const G_ = {
  cyl: (rt, rb, h, s) => new THREE.CylinderGeometry(rt, rb, h, s || 7),
  cone: (r, h, s) => new THREE.ConeGeometry(r, h, s || 7),
  ico: (r, d) => new THREE.IcosahedronGeometry(r, d || 0),
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  sph: (r, w, h) => new THREE.SphereGeometry(r, w || 8, h || 6),
  // soft foliage blob: slightly lumpy icosphere with smooth, radial normals
  blob: (r, d) => {
    const g = new THREE.IcosahedronGeometry(r, d == null ? 1 : d), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1;
      const f = 1 + 0.12 * Math.sin(x * 5.1 / r + z * 3.7 / r) * Math.cos(y * 4.3 / r);
      p.setXYZ(i, x * f, y * f, z * f);
      n.setXYZ(i, x / l, y / l * 0.8 + 0.2, z / l);
    }
    return g;
  },
};
function jitterGeo(g, amt, seed) {
  const n = new Noise2(seed), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + amt * n.noise(x * 2.1 + z * 1.3, y * 2.7 - z * 0.7);
    p.setXYZ(i, x * f, y * f * 0.8, z * f);
  }
  g.computeVertexNormals();
  return g;
}

const PROP_GEO = {};
function propGeo(t) {
  if (PROP_GEO[t]) return PROP_GEO[t];
  const B = new GeoBuilder();
  const trunk = '#5a4330';
  switch (t) {
    case 'pine': case 'larch': {
      const c = t === 'pine' ? ['#2b5228', '#30592a', '#376330'] : ['#5f7f33', '#6b8a3a', '#78953f'];
      B.add(G_.cyl(0.12, 0.22, 2.6, 6), trunk, 0, 1.3, 0);
      B.add(G_.cone(1.7, 3.2), c[0], 0, 3.3, 0).add(G_.cone(1.3, 2.8), c[1], 0, 4.9, 0).add(G_.cone(0.85, 2.4), c[2], 0, 6.3, 0);
      break;
    }
    case 'spruce': case 'snowpine': case 'cedar': {
      const g = t === 'cedar' ? '#2f4a26' : '#22422a';
      B.add(G_.cyl(0.13, 0.24, 2.2, 6), trunk, 0, 1.1, 0);
      const rs = [1.6, 1.32, 1.05, 0.8, 0.52];
      rs.forEach((r, k) => {
        const y = 2.4 + k * 1.45;
        B.add(G_.cone(r, 2.3), g, 0, y, 0);
        if (t === 'snowpine') B.add(G_.cone(r * 0.82, 0.9), '#f4f8fb', 0, y + 0.7, 0);
      });
      break;
    }
    case 'birch':
      B.add(G_.cyl(0.09, 0.14, 5.2, 6), '#e9e5dc', 0, 2.6, 0);
      B.add(G_.blob(1.25, 1), '#86ab4e', 0.2, 4.6, 0).add(G_.blob(1.0, 1), '#7aa246', -0.4, 5.6, 0.2).add(G_.blob(0.8, 1), '#91b458', 0.1, 6.3, -0.2);
      break;
    case 'eucalyptus': case 'gum':
      B.add(G_.cyl(0.12, 0.24, t === 'gum' ? 5 : 7.5, 6), '#d6ccbc', 0, t === 'gum' ? 2.5 : 3.75, 0);
      for (let k = 0; k < 4; k++) B.add(G_.blob(t === 'gum' ? 1.4 : 1.1, 1), t === 'gum' ? '#7c8f4e' : '#7f9a70', Math.cos(k * 1.7) * 1.0, (t === 'gum' ? 4.8 : 6.6) + (k % 2) * 0.9, Math.sin(k * 1.7) * 1.0);
      break;
    case 'cypress':
      B.add(G_.cyl(0.12, 0.18, 1.2, 6), trunk, 0, 0.6, 0);
      B.add(G_.blob(1, 1), '#2c4a2c', 0, 4, 0, 0, 0, 0, 0.9, 3.4, 0.9);
      break;
    case 'olive':
      B.add(G_.cyl(0.16, 0.3, 1.8, 6), '#6b5a48', 0, 0.9, 0, 0.15, 0, 0.1);
      B.add(G_.blob(1.9, 1), '#8c9b6c', 0, 2.5, 0, 0, 0, 0, 1, 0.6, 1).add(G_.blob(1.2, 1), '#9aa878', 0.8, 2.9, 0.3);
      break;
    case 'acacia':
      B.add(G_.cyl(0.1, 0.2, 3.4, 6), '#5a4535', 0, 1.7, 0);
      B.add(G_.cyl(0.06, 0.1, 1.8, 5), '#5a4535', 0.5, 3.1, 0, 0, 0, -0.6);
      B.add(G_.cyl(3.4, 2.4, 0.7, 10), '#6f7f3a', 0, 3.8, 0).add(G_.cyl(2.2, 3.0, 0.4, 10), '#7a8a42', 0, 4.3, 0);
      break;
    case 'saguaro':
      B.add(G_.cyl(0.3, 0.36, 5, 8), '#4f7a3a', 0, 2.5, 0).add(G_.sph(0.3, 8, 5), '#4f7a3a', 0, 5, 0);
      B.add(G_.cyl(0.2, 0.2, 0.9, 7), '#4f7a3a', 0.6, 2.2, 0, 0, 0, Math.PI / 2).add(G_.cyl(0.2, 0.22, 1.6, 7), '#4f7a3a', 1.0, 3.0, 0);
      B.add(G_.cyl(0.18, 0.18, 0.7, 7), '#4f7a3a', -0.5, 2.9, 0, 0, 0, Math.PI / 2).add(G_.cyl(0.18, 0.2, 1.2, 7), '#4f7a3a', -0.82, 3.45, 0);
      break;
    case 'pricklypear':
      for (let k = 0; k < 6; k++) B.add(G_.sph(0.5, 7, 5), '#5f8a3a', Math.cos(k * 2.1) * 0.4, 0.5 + (k % 3) * 0.45, Math.sin(k * 2.1) * 0.3, 0, k, 0.3 * (k % 2 ? 1 : -1), 0.9, 1.1, 0.25);
      break;
    case 'agave':
      for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; B.add(G_.cone(0.12, 1.4, 4), '#6f9a8a', Math.cos(a) * 0.35, 0.55, Math.sin(a) * 0.35, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
      break;
    case 'drybush': case 'bush':
      for (let k = 0; k < 3; k++) B.add(G_.blob(0.7 - k * 0.1, 1), t === 'bush' ? '#4f7a33' : '#8a8a4c', Math.cos(k * 2) * 0.45, 0.5 + k * 0.15, Math.sin(k * 2) * 0.45);
      break;
    case 'cherry': case 'maple':
      B.add(G_.cyl(0.14, 0.22, 2.6, 6), '#4f3a2c', 0, 1.3, 0);
      B.add(G_.blob(1.6, 1), t === 'cherry' ? '#f2adc4' : '#c4502c', 0, 3.4, 0).add(G_.blob(1.1, 1), t === 'cherry' ? '#f7c6d6' : '#d8642f', 0.9, 3.9, 0.3).add(G_.blob(1.0, 1), t === 'cherry' ? '#eea0bb' : '#b8442a', -0.8, 3.7, -0.4);
      break;
    case 'bamboo':
      for (let k = 0; k < 5; k++) { const h = 6 + (k % 3); B.add(new THREE.CylinderGeometry(0.05, 0.06, h, 4, 1, true), '#7f9e3c', Math.cos(k * 2.4) * 0.5, h / 2, Math.sin(k * 2.4) * 0.5, Math.cos(k) * 0.05, 0, Math.sin(k) * 0.05); B.add(G_.blob(0.55, 1), '#6f9a35', Math.cos(k * 2.4) * 0.6, h, Math.sin(k * 2.4) * 0.6); }
      break;
    case 'termite':
      B.add(G_.cone(0.9, 3.2, 7), '#a0522d', 0, 1.6, 0).add(G_.cone(0.4, 1.6, 6), '#9a4a28', 0.5, 0.8, 0.2).add(G_.cone(0.35, 1.2, 6), '#a85a30', -0.4, 0.6, -0.3);
      break;
    case 'rock': {
      const g = jitterGeo(new THREE.IcosahedronGeometry(0.85, 1), 0.28, 11);
      B.add(g, '#ffffff', 0, 0.35, 0, 0, 0, 0, 1, 0.75, 1);
      break;
    }
    case 'hay':
      B.add(G_.cyl(0.6, 0.6, 1.25, 12), '#d8b850', 0, 0.6, 0, 0, 0, Math.PI / 2);
      break;
    case 'person_body':
      B.add(G_.box(0.44, 0.62, 0.26), '#ffffff', 0, 1.13, 0).add(G_.box(0.13, 0.55, 0.13), '#ffffff', 0.29, 1.1, 0, 0, 0, 0.2).add(G_.box(0.13, 0.55, 0.13), '#ffffff', -0.29, 1.1, 0, 0, 0, -0.2);
      break;
    case 'person_rest':
      B.add(G_.box(0.4, 0.82, 0.24), '#2d3440', 0, 0.41, 0).add(G_.sph(0.14, 8, 6), '#d9a77f', 0, 1.6, 0);
      break;
    case 'grass': case 'tallgrass': case 'tuft': case 'spinifex': case 'fern': {
      // clumps of blades, dark at the root and light at the tip, lit like the ground
      const spec = { grass: ['#ffffff', 0.45, 6, 0.12], tallgrass: ['#d6bf6c', 1.1, 9, 0.2], tuft: ['#7a9a45', 0.55, 7, 0.15], spinifex: ['#c4ad5c', 0.75, 12, 0.25], fern: ['#5a8a30', 0.75, 8, 0.28] }[t];
      const pos = [];
      for (let k = 0; k < spec[2]; k++) {
        const a = k * 2.4 + (k % 2) * 0.5, r = spec[3] * (0.4 + (k % 3) * 0.35), h = spec[1] * (0.7 + (k % 4) * 0.12);
        const bx = Math.cos(a) * r, bz = Math.sin(a) * r, w = t === 'fern' ? 0.09 : 0.045;
        const tx = bx * (t === 'fern' ? 3.2 : 1.9), tz = bz * (t === 'fern' ? 3.2 : 1.9);
        const p1 = [bx - w * Math.sin(a), 0, bz + w * Math.cos(a)], p2 = [bx + w * Math.sin(a), 0, bz - w * Math.cos(a)], p3 = [tx, h, tz];
        pos.push(...p1, ...p2, ...p3, ...p2, ...p1, ...p3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      B.add(g, spec[0], 0, 0, 0);
      PROP_GEO[t] = B.build([0.42, 0.8]);
      PROP_GEO[t].userData = { veg: true, blades: true };
      return PROP_GEO[t];
    }
    default:
      if (!buildPropExtra(t, B)) B.add(G_.box(0.5, 0.5, 0.5), '#ff00ff', 0, 0.25, 0);
  }
  const veg = TREE_TRUNK[t] != null || ['drybush', 'bush', 'tallgrass', 'tuft', 'spinifex', 'fern', 'pricklypear', 'agave'].includes(t);
  PROP_GEO[t] = B.build(veg && t !== 'rock' && t !== 'termite' ? [0.62, 0.7] : null);
  PROP_GEO[t].userData = { veg };
  return PROP_GEO[t];
}

// ---- the stage view ---------------------------------------------------------
class StageView {
  constructor(game, st, settings) {
    this.game = game; this.st = st; this.settings = settings;
    this.root = new THREE.Group();
    this.disposables = [];
    this.anim = [];
    const W = st.world, C = st.course;
    this.tod = TOD[settings.todOverride || C.tod] || TOD.day;
    this.wx = WEATHER[settings.weatherOverride || C.weather] || WEATHER.clear;
    this.buildTerrain();
    this.buildRoad();
    this.buildWater();
    this.buildScatter();
    this.buildProps();
    this.buildSky();
  }
  track(o) { this.disposables.push(o); return o; }

  buildTerrain() {
    const st = this.st, T = st.terrain, W = st.world, Cc = W.colors;
    const nx = T.nx, nz = T.nz, sp = T.sp, H = T.h;
    const cg = new THREE.Color(Cc.ground), cg2 = new THREE.Color(Cc.ground2), cr = new THREE.Color(Cc.rock), cs = new THREE.Color(Cc.snow), cv = new THREE.Color(Cc.verge), shore = new THREE.Color(W.id === 'sweden' ? '#e8eef3' : '#8a7a5a');
    const n = new Noise2(st.seed + 5), tmp = new THREE.Color();
    const col = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3);
    const wl = W.terrain.water, snowCover = W.terrain.snowCover || 0, rockSlope = W.terrain.rockSlope || 0.6;
    const shadowGrid = new Float32Array(nx * nz);
    // darken ground under trees (baked soft shadow)
    for (const t in st.scatter.inst) {
      if (!TREE_TRUNK[t] || t === 'rock' || t === 'termite') continue;
      for (const it of st.scatter.inst[t]) {
        const gx = Math.round((it.x - T.x0) / sp), gz = Math.round((it.z - T.z0) / sp);
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const ix = gx + dx, iz = gz + dz; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
          shadowGrid[iz * nx + ix] += dx === 0 && dz === 0 ? 0.22 : 0.08;
        }
      }
    }
    for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
      const v = gz * nx + gx, x = T.x0 + gx * sp, z = T.z0 + gz * sp, h = H[v];
      const hl = H[gz * nx + Math.max(0, gx - 1)], hr = H[gz * nx + Math.min(nx - 1, gx + 1)];
      const hd = H[Math.max(0, gz - 1) * nx + gx], hu = H[Math.min(nz - 1, gz + 1) * nx + gx];
      const dx = (hr - hl) / (2 * sp), dz = (hu - hd) / (2 * sp);
      const il = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      nor[v * 3] = -dx * il; nor[v * 3 + 1] = il; nor[v * 3 + 2] = -dz * il;
      const slope = Math.sqrt(dx * dx + dz * dz);
      const nv = n.fbm(x / 70, z / 70, 3) * 0.5 + 0.5;
      tmp.copy(cg).lerp(cg2, clamp(nv * 1.3 - 0.15, 0, 1));
      if (st.tint) st.tint(tmp, x, z);
      tmp.lerp(cr, smoothstep(rockSlope * 0.7, rockSlope * 1.4, slope));
      if (snowCover > 0) {
        const sn = n.noise(x / 40, z / 40) * 0.5 + 0.5 + (h / (W.terrain.amp || 50)) * 0.6;
        tmp.lerp(cs, smoothstep(1 - snowCover, 1.15 - snowCover * 0.8, sn) * (1 - smoothstep(0.8, 1.3, slope) * 0.6));
      }
      const d = T.dist[v];
      if (d < 1e8) tmp.lerp(cv, (1 - smoothstep(st.hw + 0.4, st.hw + 3.2, d)) * 0.85);
      if (wl != null && h < wl + 1.2) tmp.lerp(shore, 0.6);
      const sh = 1 - Math.min(0.45, shadowGrid[v]);
      const f = (0.92 + (n.noise(x * 0.31, z * 0.31)) * 0.08) * sh * 1.12;
      col[v * 3] = tmp.r * f; col[v * 3 + 1] = tmp.g * f; col[v * 3 + 2] = tmp.b * f;
    }
    const mat = this.track(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture(), bumpMap: this.settings.quality === 'potato' ? null : detailTexture(), bumpScale: 2.2 }));
    if (richQ(this.settings)) RICH.ground(mat, { q: richQ(this.settings), soil: Cc.verge, rock: Cc.rock, soilAmt: snowCover > 0.5 ? 0 : 0.5 });
    const tile = 48;
    for (let tz = 0; tz < nz - 1; tz += tile) for (let tx = 0; tx < nx - 1; tx += tile) {
      const w = Math.min(tile, nx - 1 - tx), d = Math.min(tile, nz - 1 - tz);
      const vc = (w + 1) * (d + 1);
      const pos = new Float32Array(vc * 3), nr = new Float32Array(vc * 3), cl = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      let k = 0;
      for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) {
        const v = (tz + j) * nx + (tx + i);
        const x = T.x0 + (tx + i) * sp, z = T.z0 + (tz + j) * sp;
        pos[k * 3] = x; pos[k * 3 + 1] = H[v]; pos[k * 3 + 2] = z;
        nr[k * 3] = nor[v * 3]; nr[k * 3 + 1] = nor[v * 3 + 1]; nr[k * 3 + 2] = nor[v * 3 + 2];
        cl[k * 3] = col[v * 3]; cl[k * 3 + 1] = col[v * 3 + 1]; cl[k * 3 + 2] = col[v * 3 + 2];
        uv[k * 2] = x / 7; uv[k * 2 + 1] = z / 7;
        k++;
      }
      const idx = new (vc > 65535 ? Uint32Array : Uint16Array)(w * d * 6);
      let q = 0;
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
        const a = j * (w + 1) + i, b = a + 1, c = a + (w + 1), e = c + 1;
        idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = e;
      }
      const g = this.track(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true; m.userData.part = 'terrain';
      this.root.add(m);
    }
    // skirt: extrude the terrain's outer edge outwards so the world has no edge
    const cx = (T.x0 + T.x0 + (nx - 1) * sp) / 2, cz = (T.z0 + T.z0 + (nz - 1) * sp) / 2;
    const per = [];
    for (let i = 0; i < nx; i++) per.push([i, 0, 0, -1]);
    for (let j = 1; j < nz; j++) per.push([nx - 1, j, 1, 0]);
    for (let i = nx - 2; i >= 0; i--) per.push([i, nz - 1, 0, 1]);
    for (let j = nz - 2; j >= 1; j--) per.push([0, j, -1, 0]);
    const sp2 = [], sc2 = [], si = [];
    const outerCol = new THREE.Color(Cc.ground).multiplyScalar(0.85);
    let avg = 0;
    per.forEach(([i, j, ox, oz], k) => {
      const v = j * nx + i, x = T.x0 + i * sp, z = T.z0 + j * sp, h = H[v];
      avg += h;
      // corners push out diagonally
      let dx = ox, dz = oz;
      if ((i === 0 || i === nx - 1) && (j === 0 || j === nz - 1)) { dx = i === 0 ? -1 : 1; dz = j === 0 ? -1 : 1; }
      sp2.push(x, h, z, x + dx * 3500, h - 60, z + dz * 3500);
      sc2.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2], outerCol.r, outerCol.g, outerCol.b);
    });
    avg /= per.length;
    const np = per.length;
    for (let k = 0; k < np; k++) {
      const a = k * 2, b = a + 1, c = ((k + 1) % np) * 2, d = c + 1;
      si.push(a, b, c, c, b, d);
    }
    const sg = this.track(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp2, 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute(sc2, 3));
    sg.setIndex(si); sg.computeVertexNormals(); sg.computeBoundingSphere();
    const skirt = new THREE.Mesh(sg, this.track(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    if (!st.real) this.root.add(skirt);
    this.center = new THREE.Vector3(cx, avg, cz);
  }

  buildRoad() {
    const st = this.st, N = st.N, W = st.world, half = st.hw + 0.6;
    // contiguous runs per surface
    let i = 0;
    while (i < N - 1) {
      const s = st.surf[i] === SURF.WATER ? SURF.MUD : st.surf[i];
      let j = i;
      while (j < N - 1 && (st.surf[j] === SURF.WATER ? SURF.MUD : st.surf[j]) === s && j - i < 160) j++;
      this.roadRun(i, Math.min(N - 1, j), s, half, W);
      i = j;
    }
  }
  roadRun(i0, i1, surf, half, W) {
    const st = this.st, n = i1 - i0 + 1;
    const pos = new Float32Array(n * 2 * 3), nor = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2);
    for (let k = 0; k < n; k++) {
      const i = i0 + k, h = st.hd[i], rx = -Math.cos(h), rz = Math.sin(h);
      const y = st.y[i] + 0.03;
      pos.set([st.x[i] - rx * half, y, st.z[i] - rz * half, st.x[i] + rx * half, y, st.z[i] + rz * half], k * 6);
      const ip = Math.max(0, i - 1), inx = Math.min(st.N - 1, i + 1);
      const grade = (st.y[inx] - st.y[ip]) / ((inx - ip) * DS);
      const tx = Math.sin(h), tz = Math.cos(h);
      // normal = up tilted against the grade along the tangent
      const nl = 1 / Math.sqrt(1 + grade * grade);
      const nxv = -tx * grade * nl, nyv = nl, nzv = -tz * grade * nl;
      nor.set([nxv, nyv, nzv, nxv, nyv, nzv], k * 6);
      const v = (i * DS) / 9;
      uv.set([0, v, 1, v], k * 4);
    }
    const idx = [];
    for (let k = 0; k < n - 1; k++) { const a = k * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
    const g = this.track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const key = 'roadmat' + surf;
    if (!this[key]) this[key] = this.track(new THREE.MeshLambertMaterial({ map: roadTexture(surf, W), bumpMap: this.settings.quality === 'potato' ? null : roadTexture(surf, W), bumpScale: surf === SURF.TARMAC || surf === SURF.ICE ? 0.6 : 2.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    if (richQ(this.settings)) RICH.road(this[key], surf === SURF.TARMAC ? 'tarmac' : surf === SURF.SNOW || surf === SURF.ICE ? 'snow' : surf === SURF.SAND ? 'sand' : 'gravel', { q: richQ(this.settings) });
    const m = new THREE.Mesh(g, this[key]);
    m.receiveShadow = true; m.userData.part = 'road';
    this.root.add(m);
  }

  buildWater() {
    const st = this.st, W = st.world, wl = W.terrain.water;
    if (wl != null) {
      const T = st.terrain;
      const ice = W.terrain.waterType === 'ice';
      const mat = this.track(new THREE.MeshStandardMaterial({ color: ice ? '#d8e6ef' : '#2f5f73', roughness: ice ? 0.22 : 0.06, metalness: ice ? 0.0 : 0.15, transparent: !ice, opacity: ice ? 1 : 0.88, normalMap: rippleTexture(), normalScale: new THREE.Vector2(ice ? 0.15 : 0.6, ice ? 0.15 : 0.6) }));
      mat.normalMap.repeat.set(T.nx * T.sp / 18, T.nz * T.sp / 18);
      this.waterMat = mat;
      const g = this.track(new THREE.PlaneGeometry(T.nx * T.sp, T.nz * T.sp));
      const m = new THREE.Mesh(g, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(T.x0 + (T.nx * T.sp) / 2, wl, T.z0 + (T.nz * T.sp) / 2);
      m.receiveShadow = ice; m.userData.part = 'lake';
      this.root.add(m);
      this.lake = m;
    }
    if (st.fords.length) {
      const mat = this.track(new THREE.MeshStandardMaterial({ color: '#5b6a62', roughness: 0.08, metalness: 0.1, transparent: true, vertexColors: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.82, normalMap: rippleTexture(), normalScale: new THREE.Vector2(0.8, 0.8) }));
      this.fordMat = mat;
      for (const f of st.fords) {
        // the sheet follows the ground where the banks fall away, and thins out at its edges
        const X = st.hw * 2 + 9, Z = f.w * 2, nx = 16, nz = 26, g = this.track(new THREE.PlaneGeometry(X, Z, nx, nz)), P = g.attributes.position, col = new Float32Array(P.count * 4), sn = Math.sin(st.hd[f.i]), cs = Math.cos(st.hd[f.i]);
        for (let k = 0; k < P.count; k++) { const a = P.getX(k), b = -P.getY(k), x = st.x[f.i] + a * cs + b * sn, z = st.z[f.i] - a * sn + b * cs, h = Math.max(st.terrain.heightAt(x, z), Math.abs(a) < st.hw + 1.5 ? st.y[clamp(Math.round(f.i + b / DS), 0, st.N - 1)] : -1e9), edge = Math.min(X / 2 - Math.abs(a), Z / 2 - Math.abs(b)); P.setXYZ(k, x, Math.min(f.wy, h + 0.36), z); col.set([1, 1, 1, clamp(edge / 1.6, 0, 1)], k * 4); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, mat); m.userData.part = 'ford'; m.renderOrder = 4;
        this.root.add(m);
      }
    }
  }

  buildScatter() {
    const st = this.st, W = st.world, sc = st.scatter, q = this.settings.quality;
    const density = { potato: 0.3, low: 0.5, medium: 0.75, high: 1, ultra: 1 }[q] || 0.75;
    const shadows = q === 'high' || q === 'ultra';
    const cell = 320;
    const mat = this.track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const vegMat = q === 'potato' ? mat : this.track(addWind(new THREE.MeshLambertMaterial({ vertexColors: true }), 1.0));
    const bladeMat = q === 'potato' ? mat : this.track(addWind(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.8, true));
    const rockTint = new THREE.Color(W.colors.rock);
    const dummy = new THREE.Object3D(), col = new THREE.Color();
    for (const t in sc.inst) {
      if (t === 'chevron') continue;
      let list = sc.inst[t];
      const small = t === 'tuft' || t === 'tallgrass' || t === 'spinifex' || t === 'fern';
      // keep everything near the road (colliders), thin out the far background
      list = list.filter((it, k) => (it.d != null && it.d < 40) || (k % 100) / 100 < density * (small ? 0.7 : 1));
      if (!list.length) continue;
      const geo = propGeo(t);
      const cells = new Map();
      for (const it of list) { const key = Math.floor(it.x / cell) * 1000 + Math.floor(it.z / cell); let a = cells.get(key); if (!a) cells.set(key, (a = [])); a.push(it); }
      for (const arr of cells.values()) {
        const im = new THREE.InstancedMesh(geo, geo.userData && geo.userData.blades ? bladeMat : geo.userData && geo.userData.veg ? vegMat : mat, arr.length);
        arr.forEach((it, k) => {
          dummy.position.set(it.x, it.y - 0.08, it.z); dummy.rotation.set(0, it.ry, 0);
          const s = it.s; dummy.scale.set(s, s, s);
          dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix);
          if (t === 'rock') col.copy(rockTint).multiplyScalar(0.85 + it.v * 0.35);
          else if (geo.userData && geo.userData.veg) col.setRGB(0.8 + it.v * 0.3, 0.82 + ((it.v * 7.3) % 1) * 0.28, 0.78 + ((it.v * 3.1) % 1) * 0.3);
          else col.setScalar(0.88 + it.v * 0.2);
          im.setColorAt(k, col); it._im = im; it._i = k;
        });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
        im.castShadow = shadows && !small; im.receiveShadow = false;
        this.root.add(im);
      }
    }
    // dense roadside grass (render only)
    this.buildGrass(q);
    // windmills (animated)
    this.windmills = [];
    for (const wm of sc.windmills || []) {
      const g = buildWindmill(); g.position.set(wm.x, wm.y, wm.z); g.rotation.y = wm.ry;
      g.traverse((o) => { if (o.isMesh) this.track(o.geometry); });
      this.root.add(g); this.windmills.push(g);
    }
    // chevron boards
    const chev = sc.inst.chevron;
    if (chev && chev.length) {
      const g = this.track(new THREE.PlaneGeometry(1.4, 0.7));
      const m = this.track(new THREE.MeshLambertMaterial({ map: chevronTexture(), side: THREE.DoubleSide }));
      const im = new THREE.InstancedMesh(g, m, chev.length);
      const pg = this.track(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5));
      const pm = this.track(new THREE.MeshLambertMaterial({ color: '#cfcfcf' }));
      const posts = new THREE.InstancedMesh(pg, pm, chev.length);
      chev.forEach((c, k) => {
        dummy.position.set(c.x, c.y + 1.45, c.z); dummy.rotation.set(0, c.ry, 0); dummy.scale.set(c.v < 0 ? -1 : 1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix);
        dummy.position.set(c.x, c.y + 0.65, c.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); posts.setMatrixAt(k, dummy.matrix);
      });
      im.computeBoundingSphere(); posts.computeBoundingSphere();
      this.root.add(im, posts);
    }
    // crowds
    const people = [];
    for (const c of sc.crowds) for (const p of c.people) people.push(p);
    if (people.length) {
      const body = new THREE.InstancedMesh(propGeo('person_body'), mat, people.length);
      const rest = new THREE.InstancedMesh(propGeo('person_rest'), mat, people.length);
      const pal = W.props.crowd || ['#ffffff'];
      const extra = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#fb8c00', '#ffffff', '#8e24aa', '#212121'];
      people.forEach((p, k) => {
        const c = p.c < 55 ? pal[p.c % pal.length] : extra[p.c % extra.length];
        body.setColorAt(k, col.set(c));
        rest.setColorAt(k, col.setScalar(0.7 + p.v * 0.4));
      });
      this.people = people; this.bodyIM = body; this.restIM = rest;
      this.updateCrowd(0, null, true);
      body.computeBoundingSphere(); rest.computeBoundingSphere();
      this.root.add(body, rest);
    }
    // tapes
    const tapeGeo = [];
    for (const c of sc.crowds) {
      if (!c.tape) continue;
      const [a, b] = c.tape, ya = st.terrain.heightAt(a.x, a.z) + 0.9, yb = st.terrain.heightAt(b.x, b.z) + 0.9;
      tapeGeo.push(a.x, ya, a.z, b.x, yb, b.z);
    }
    if (tapeGeo.length) {
      const g = this.track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(tapeGeo, 3));
      this.root.add(new THREE.LineSegments(g, this.track(new THREE.LineBasicMaterial({ color: '#ff3030' }))));
    }
  }
  buildGrass(q) {
    const st = this.st, W = st.world;
    const col = { monaco: '#7d9147', mexico: '#b2a15e', portugal: '#77a443', kenya: '#cdb468', finland: '#6a9440', greece: '#b0a862', wales: '#5f8a34', japan: '#6aa244', australia: '#c2aa58', scotland: '#7a8a45', montana: '#a89a58', iceland: '#7a8a50', chile: '#c8b07a', croatia: '#9a9a60', argentina: '#b0a45c', newzealand: '#5f9a3a', canada: '#7a8a42' }[W.id];
    if (!col || q === 'potato') return;
    const count = { low: 2500, medium: 7000, high: 13000, ultra: 22000 }[q] || 6000;
    const rng = new RNG(st.seed + 4242), T = st.terrain, wl = W.terrain.water;
    const geo = propGeo('grass');
    const mat = this.track(addWind(new THREE.MeshLambertMaterial({ vertexColors: true }), 1.0, true));
    const im = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D(), c = new THREE.Color(col), cc = new THREE.Color(), tmp = {};
    let n = 0;
    for (let k = 0; k < count * 2 && n < count; k++) {
      const i = rng.int(st.startIdx - 20, Math.min(st.N - 1, st.finishIdx + 40)), sd = rng.sign(), r = rng.next();
      const off = st.hw + 0.9 + r * r * 16;
      const h = st.hd[i], x = st.x[i] - Math.cos(h) * off * sd + rng.range(-1, 1), z = st.z[i] + Math.sin(h) * off * sd + rng.range(-1, 1);
      const nr = st.nearest(x, z, 6, tmp); if (nr && nr.dist < st.hw + 0.7) continue;
      const y = T.heightAt(x, z); if (wl != null && y < wl + 0.2) continue;
      dummy.position.set(x, y - 0.03, z); dummy.rotation.set(0, rng.range(0, TAU), 0); const s = rng.range(0.7, 1.5); dummy.scale.set(s, s * rng.range(0.8, 1.3), s);
      dummy.updateMatrix(); im.setMatrixAt(n, dummy.matrix);
      cc.copy(c).multiplyScalar(rng.range(0.75, 1.15)); im.setColorAt(n, cc);
      n++;
    }
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    this.root.add(im);
  }
  updateCrowd(t, car, force) {
    if (!this.people) return;
    const dummy = this._d || (this._d = new THREE.Object3D());
    let dirty = false;
    for (let k = 0; k < this.people.length; k++) {
      const p = this.people[k];
      let near = 0;
      if (car) { const dx = car.x - p.x, dz = car.z - p.z; near = clamp(1 - Math.sqrt(dx * dx + dz * dz) / 45, 0, 1); }
      if (!force && near <= 0 && !p.moved) continue;
      const jump = near > 0 ? Math.abs(Math.sin(t * 9 + p.v * 20)) * 0.35 * near : 0;
      p.moved = near > 0;
      dummy.position.set(p.x, p.y + jump - 0.05, p.z);
      dummy.rotation.set(0, car ? Math.atan2(car.x - p.x, car.z - p.z) : p.v * TAU, 0);
      dummy.scale.setScalar(0.92 + p.v * 0.16);
      dummy.updateMatrix();
      this.bodyIM.setMatrixAt(k, dummy.matrix); this.restIM.setMatrixAt(k, dummy.matrix);
      dirty = true;
    }
    if (dirty) { this.bodyIM.instanceMatrix.needsUpdate = true; this.restIM.instanceMatrix.needsUpdate = true; }
  }

  buildProps() {
    const st = this.st, sc = st.scatter, W = st.world;
    const lam = (c) => this.track(new THREE.MeshLambertMaterial({ color: c }));
    const pillarMat = lam('#f2f2f2'), postMat = lam('#bdbdbd');
    for (const p of sc.props) {
      const i = st.idxAtS(p.s), h = st.hd[i], y = st.y[i];
      const rx = -Math.cos(h), rz = Math.sin(h);
      if (p.kind === 'arch') {
        const span = (st.hw + 1.4) * 2;
        for (const sd of [-1, 1]) {
          const m = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.7, 5.2, 0.7)), p.finish ? lam('#111111') : pillarMat);
          m.position.set(st.x[i] + rx * sd * (st.hw + 1.4), y + 2.5, st.z[i] + rz * sd * (st.hw + 1.4)); m.castShadow = true; this.root.add(m);
        }
        const tex = this.track(p.finish ? textTexture(p.label, { checker: true, w: 1024, h: 128 }) : textTexture([W.name.toUpperCase(), st.course.name.toUpperCase() + '  ·  START'], { bg: '#0d3d24', stripe: '#ffd400', w: 1024, h: 192 }));
        const bg = this.track(new THREE.PlaneGeometry(span + 0.7, p.finish ? 1.1 : 1.6)), bm = this.track(new THREE.MeshLambertMaterial({ map: tex }));
        for (const flip of [0, 1]) { const ban = new THREE.Mesh(bg, bm); ban.position.set(st.x[i] + Math.sin(h) * (flip ? 0.05 : -0.05), y + 4.6, st.z[i] + Math.cos(h) * (flip ? 0.05 : -0.05)); ban.rotation.y = h + (flip ? 0 : Math.PI); this.root.add(ban); }
        const beam = new THREE.Mesh(this.track(new THREE.BoxGeometry(span + 0.9, 0.25, 0.25)), pillarMat); beam.position.set(st.x[i], y + 5.3, st.z[i]); beam.rotation.y = h + Math.PI / 2; this.root.add(beam);
      } else {
        const off = st.hw + 2.2;
        const bx = st.x[i] + rx * off, bz = st.z[i] + rz * off, by = st.terrain.heightAt(bx, bz);
        const post = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6)), postMat);
        post.position.set(bx, by + 1.1, bz); this.root.add(post);
        const opts = p.kind === 'stopboard' ? { bg: '#c62828', w: 256, h: 128 } : p.kind === 'kmboard' ? { bg: '#ffd400', fg: '#111', w: 256, h: 128 } : { bg: '#0d3d24', stripe: '#ffd400', w: 512, h: 128 };
        const bw = p.kind === 'splitboard' ? 2.2 : 1.2;
        const board = new THREE.Mesh(this.track(new THREE.PlaneGeometry(bw, bw / (opts.w / opts.h))), this.track(new THREE.MeshLambertMaterial({ map: this.track(textTexture(p.label, opts)), side: THREE.DoubleSide })));
        board.position.set(bx, by + 2.2, bz); board.rotation.y = h + Math.PI; this.root.add(board);
      }
    }
    // guardrails
    if (sc.rails.length) {
      const B = new GeoBuilder();
      for (const run of sc.rails) for (let j = 0; j < run.length - 1; j++) {
        const a = run[j], b = run[j + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
        B.add(G_.box(0.06, 0.32, L + 0.05), '#c9cdd2', (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.62, (a.z + b.z) / 2, 0, ang, 0);
        B.add(G_.box(0.1, 0.75, 0.1), '#8d9399', a.x, a.y + 0.37, a.z);
      }
      const m = new THREE.Mesh(this.track(B.build()), this.track(new THREE.MeshLambertMaterial({ vertexColors: true })));
      m.castShadow = true; this.root.add(m);
    }
    // stone walls
    if (sc.walls.length) {
      const B = new GeoBuilder();
      const cw = W.id === 'wales' ? '#7d7a70' : W.id === 'greece' ? '#c8bea8' : '#9a9184';
      for (const run of sc.walls) for (let j = 0; j < run.length - 1; j++) {
        const a = run[j], b = run[j + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
        B.add(G_.box(0.55, 0.95, L + 0.3), cw, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.35, (a.z + b.z) / 2, 0, ang, 0);
      }
      const m = new THREE.Mesh(this.track(B.build()), this.track(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture() })));
      m.castShadow = true; this.root.add(m);
    }
    // snowbanks: rounded mounds along polylines
    if (sc.banks.length) {
      const prof = [[-1.0, -0.2], [-0.75, 0.35], [-0.3, 0.7], [0.25, 0.75], [0.7, 0.4], [1.05, -0.2]];
      const pos = [], idx = [];
      for (const run of sc.banks) {
        const base = pos.length / 3;
        for (let j = 0; j < run.length; j++) {
          const a = run[Math.max(0, j - 1)], b = run[Math.min(run.length - 1, j + 1)];
          const ang = Math.atan2(b.x - a.x, b.z - a.z), rx = -Math.cos(ang), rz = Math.sin(ang);
          const hgt = 0.9 + 0.35 * Math.sin(j * 0.7) ;
          for (const [o, hh] of prof) pos.push(run[j].x + rx * o, run[j].y + hh * hgt, run[j].z + rz * o);
        }
        for (let j = 0; j < run.length - 1; j++) for (let k = 0; k < prof.length - 1; k++) {
          const a = base + j * prof.length + k, b = a + 1, c = a + prof.length, d = c + 1;
          idx.push(a, b, c, b, d, c);
        }
      }
      const g = this.track(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.track(new THREE.MeshLambertMaterial({ color: '#f2f6fa', map: detailTexture(), side: THREE.DoubleSide })));
      m.receiveShadow = true; this.root.add(m);
    }
  }

  buildSky() {
    const st = this.st, W = st.world, tod = this.tod, wx = this.wx;
    let top = new THREE.Color(tod.skyTop), hor = new THREE.Color(tod.horizon);
    if (wx.tint && !tod.night) { const t = new THREE.Color(wx.tint); top.lerp(t, 0.75); hor.lerp(t, 0.7); }
    if (wx.tint && tod.night) { top.lerp(new THREE.Color('#0b0f18'), 0.5); hor.lerp(new THREE.Color('#1a1f28'), 0.5); }
    this.horizon = hor.clone();
    const rng = new RNG(st.seed + 99);
    const az = rng.range(0, TAU), el = tod.elev * DEG;
    this.sunDir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
    const skyMat = this.track(new THREE.ShaderMaterial({
      uniforms: {
        top: { value: top }, horizon: { value: hor }, bottom: { value: hor.clone().multiplyScalar(0.75) },
        sunDir: { value: this.sunDir }, sunColor: { value: new THREE.Color(tod.sun).multiplyScalar(tod.night ? 0.6 : wx.sunMul) },
        night: { value: tod.night ? 1 : 0 }, aurora: { value: tod.night && W.props.special === 'aurora' ? 1 : 0 }, time: { value: 0 },
        clouds: { value: { clear: 0.32, overcast: 0.86, rain: 0.95, snow: 0.9, fog: 0.6, dust: 0.2, intervals: 0.6, drizzle: 0.9, storm: 1, sleet: 0.95, gale: 0.7, gusts: 0.45, flurries: 0.8, blizzard: 1, mist: 0.55, thickfog: 0.7, heat: 0.12, sandstorm: 0.3 }[this.settings.weatherOverride || st.course.weather] || 0.3 },
        cloudCol: { value: new THREE.Color(tod.night ? '#151a26' : tod.elev < 12 ? '#ffd9bf' : wx.tint ? '#b9c1c9' : '#ffffff') },
      },
      vertexShader: `varying vec3 vDir; void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vDir = wp.xyz - cameraPosition; gl_Position = projectionMatrix*viewMatrix*wp; gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform float night; uniform float aurora; uniform float time; uniform float clouds; uniform vec3 cloudCol; varying vec3 vDir;
        float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1.0,0.0)), u.x), mix(h2(i+vec2(0.0,1.0)), h2(i+vec2(1.0,1.0)), u.x), u.y); }
        float cfbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
        void main(){ vec3 d = normalize(vDir); float h = d.y;
          vec3 col = mix(horizon, top, smoothstep(0.0, 0.5, h)); col = mix(col, bottom, smoothstep(0.0, -0.2, h));
          float sd = max(dot(d, normalize(sunDir)), 0.0);
          col += sunColor * (pow(sd, 900.0) * 6.0 + pow(sd, 18.0) * 0.18 * (1.0 - night) + pow(sd, 3.0) * 0.06 * (1.0 - night));
          if (night > 0.5) { vec3 q = floor(d * 280.0); float s = hash(q); if (s > 0.9965 && h > 0.02) col += vec3(0.9) * (s - 0.9965) * 220.0; col += sunColor * pow(sd, 400.0) * 3.0; }
          if (h > 0.0 && clouds > 0.0) {
            vec2 p = d.xz / (h + 0.12) * 1.25 + vec2(time * 0.006, time * 0.002);
            float n = cfbm(p);
            float cov = smoothstep(1.0 - clouds, 1.0 - clouds + 0.3, n) * smoothstep(0.0, 0.14, h);
            vec3 cc = cloudCol * (0.72 + 0.3 * n + 0.35 * pow(sd, 6.0) * (1.0 - night));
            col = mix(col, cc, cov * 0.93);
          }
          if (aurora > 0.5 && h > 0.05) { float a = sin(d.x * 6.0 + time * 0.15 + sin(d.z * 4.0 + time * 0.1) * 2.0) * 0.5 + 0.5; float band = smoothstep(0.08, 0.3, h) * (1.0 - smoothstep(0.35, 0.7, h)); float rib = pow(abs(sin(d.x * 14.0 + d.z * 9.0 + time * 0.2)), 6.0); col += vec3(0.1, 0.85, 0.45) * a * a * band * (0.12 + rib * 0.2) + vec3(0.35, 0.1, 0.55) * a * band * smoothstep(0.25, 0.5, h) * 0.08; }
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    }));
    this.skyMat = skyMat;
    this.sky = new THREE.Mesh(this.track(new THREE.SphereGeometry(3000, 32, 16)), skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    this.root.add(this.sky);
    // far mountain ring
    const fm = W.farMountains;
    if (fm) {
      // two ridges with slopes, gullies, a snow line and haze at the foot
      const n = new Noise2(st.seed + 3), dim = tod.night ? 0.1 : 1, SEG = 300, ROWS = 7, lx = Math.sin(0.9), tmpC = new THREE.Color();
      for (const [R, hs, hz, off] of [[2450, 1, 0.5, 5], [2150, 0.5, 0.3, 17]]) {
        const pos = [], cols = [], idx = [], base = new THREE.Color(fm.color).multiplyScalar(0.8 * dim), snow = new THREE.Color('#f4f7fa').multiplyScalar(0.92 * dim), H = [];
        for (let k = 0; k <= SEG; k++) { const a = (k / SEG) * TAU, c = Math.cos(a), q = Math.sin(a); const rg = 1 - Math.abs(n.fbm(c * 5 + off, q * 5 - off, 4)) * 2.2; H.push(fm.h * hs * Math.max(0.16, 0.22 + 0.42 * n.fbm(c * 2 + off, q * 2 + off, 3) + 0.72 * Math.pow(Math.max(0, rg), 2.2))); }
        for (let k = 0; k <= SEG; k++) for (let j = 0; j <= ROWS; j++) {
          const a = (k / SEG) * TAU, f = j / ROWS, g = n.fbm(Math.cos(a) * 22 + f * 2.2, Math.sin(a) * 22 + off, 2), rr = R + f * 260 + g * 60 * f, y = H[k] * Math.pow(f, 1.15) * (1 + g * 0.1 * (1 - f));
          pos.push(this.center.x + Math.sin(a) * rr, this.center.y - 60 + y * 1.1, this.center.z + Math.cos(a) * rr);
          const sl = (H[Math.min(SEG, k + 1)] - H[Math.max(0, k - 1)]) / (R * TAU / SEG * 2), sh = clamp(0.86 - sl * lx * 0.7 + g * 0.35, 0.55, 1.2), white = fm.snow ? smoothstep(fm.h * 0.4, fm.h * 0.58, y + g * fm.h * 0.14) : 0;
          tmpC.copy(base).lerp(snow, white).multiplyScalar(sh).lerp(hor, clamp(hz + (1 - f) * 0.45, 0, 0.94)); cols.push(tmpC.r, tmpC.g, tmpC.b);
          if (k < SEG && j < ROWS) { const i0 = k * (ROWS + 1) + j, i1 = i0 + ROWS + 1; idx.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1); }
        }
        const g = this.track(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
        const m = new THREE.Mesh(g, this.track(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })));
        m.renderOrder = R > 2300 ? -6 : -5; m.frustumCulled = false; this.root.add(m);
      }
    }
    // lights + fog
    const hemiSky = new THREE.Color(tod.hemiSky), hemiGround = new THREE.Color(tod.hemiGround);
    this.hemi = new THREE.HemisphereLight(hemiSky, hemiGround, tod.hemiInt * 1.15 * (wx.tint && !tod.night ? 1.15 : 1));
    this.lightLevel = tod.night ? 0.22 : clamp((tod.sunInt * wx.sunMul + tod.hemiInt) / 3.6, 0.35, 1.05);
    this.sun = new THREE.DirectionalLight(new THREE.Color(tod.sun), tod.sunInt * wx.sunMul);
    const q = this.settings.quality;
    if (q !== 'potato') {
      this.sun.castShadow = true;
      const sz = q === 'ultra' || q === 'high' ? 2048 : 1024;
      this.sun.shadow.mapSize.set(sz, sz);
      const r = q === 'low' ? 26 : 40;
      const c = this.sun.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 300;
      this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    }
    this.root.add(this.hemi, this.sun, this.sun.target);
    const baseFar = { potato: 320, low: 430, medium: 560, high: 720, ultra: 900 }[q] || 560;
    this.fogFar = baseFar * tod.fog * wx.fogFar;
    this.fog = new THREE.FogExp2(hor.clone(), 1.9 / this.fogFar);
    // colour grade per time of day / weather
    const w = st.course.weather;
    this.grade = { exposure: tod.night ? 1.4 : tod.elev < 12 ? 1.12 : 1.08, sat: tod.night ? 0.9 : w === 'rain' ? 0.88 : w === 'overcast' || w === 'fog' ? 0.95 : 1.1, contrast: tod.night ? 1.06 : 1.03, warm: tod.elev < 12 && !tod.night ? 0.05 : w === 'dust' ? 0.05 : tod.night ? -0.03 : 0.01, vig: tod.night ? 0.42 : 0.3, bloom: tod.night ? 0.55 : 0.3 };
  }

  update(dt, t, car, camPos) {
    WIND.uTime.value = t;
    if (this.sky) { this.sky.position.copy(camPos); this.skyMat.uniforms.time.value = t; }
    if (this.waterMat) { this.waterMat.normalMap.offset.x = t * 0.012; this.waterMat.normalMap.offset.y = t * 0.007; }
    if (this.windmills) for (const w of this.windmills) w.userData.wheel.rotation.x += dt * 1.6;
    if (car) {
      const p = new THREE.Vector3(car.x, car.y, car.z);
      this.sun.position.copy(p).addScaledVector(this.sunDir, 120);
      this.sun.target.position.copy(p);
    }
    this.crowdT = (this.crowdT || 0) + dt;
    if (this.crowdT > 1 / 30) { this.updateCrowd(t, car, false); this.crowdT = 0; }
  }

  dispose() {
    for (const d of this.disposables) { try { d.dispose(); } catch (e) {} }
    this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    if (this.root.parent) this.root.parent.remove(this.root);
  }
}

// ---- 22_gfx_vehicles.js
// ============================================================================
//  Vehicle models (built from primitives). Local frame: +z forward, +x LEFT.
// ============================================================================
const MATS = {};
function stdMat(color, rough, metal, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough == null ? 0.55 : rough, metalness: metal || 0 }, extra || {}));
}
function vbox(p, w, h, d, x, y, z, m, rx, ry, rz) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z);
  if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
  o.castShadow = true; p.add(o); return o;
}
function vcyl(p, rt, rb, h, x, y, z, m, rx, ry, rz, seg) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), m); o.position.set(x, y, z);
  if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
  o.castShadow = true; p.add(o); return o;
}
function vsph(p, r, x, y, z, m, sx, sy, sz) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z);
  if (sx) o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o;
}
const _up = new THREE.Vector3(0, 1, 0);
function vrod(p, a, b, r, m, seg) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg || 6), m);
  o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(_up, d.normalize());
  o.castShadow = true; p.add(o); return o;
}
function vplane(p, w, h, x, y, z, m, ry, rx) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, 0); p.add(o); return o;
}

function makeWheel(r, w, opts) {
  opts = opts || {};
  const g = new THREE.Group();
  const tire = opts.tireMat || MATS.tire || (MATS.tire = stdMat('#1b1b1b', 0.9));
  const rimM = opts.rimMat || MATS.rim || (MATS.rim = stdMat('#c9ccd1', 0.35, 0.7));
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), tire); t.rotation.z = Math.PI / 2; t.castShadow = true; g.add(t);
  const k = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, r * 0.09, 5, 18), tire); k.rotation.y = Math.PI / 2; k.scale.set(1, 1, w / (r * 0.18) * 0.9); g.add(k);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, w * 1.02, 10), rimM); rim.rotation.z = Math.PI / 2; g.add(rim);
  const hub = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, r * 0.18, r * 0.9), MATS.hub || (MATS.hub = stdMat('#555b61', 0.5, 0.5))); g.add(hub);
  const hub2 = hub.clone(); hub2.rotation.x = Math.PI / 2; g.add(hub2);
  return g;
}

// nobody rides in any vehicle: they drive themselves. The seats stay empty.
function makePerson() { const g = new THREE.Group(), h = new THREE.Group(); g.add(h); g.userData.head = h; return g; }
function makePersonOld(colors, opts) {
  opts = opts || {};
  const g = new THREE.Group();
  const suit = stdMat(colors.suit, 0.8), helmet = stdMat(colors.helmet, 0.3, 0.2), visor = stdMat('#111418', 0.1, 0.6), skin = stdMat('#d6a27c', 0.8);
  if (opts.standing) {
    vbox(g, 0.13, 0.8, 0.14, 0.1, 0.4, 0, suit); vbox(g, 0.13, 0.8, 0.14, -0.1, 0.4, 0, suit);
    vbox(g, 0.38, 0.55, 0.24, 0, 1.05, 0, suit);
  } else {
    vbox(g, 0.36, 0.16, 0.42, 0, 0.02, 0.12, suit);
    vbox(g, 0.13, 0.14, 0.5, 0.1, 0.0, 0.42, suit, 0.6); vbox(g, 0.13, 0.14, 0.5, -0.1, 0.0, 0.42, suit, 0.6);
    vbox(g, 0.36, 0.5, 0.24, 0, 0.32, -0.02, suit, -0.12);
  }
  const head = new THREE.Group(); head.position.set(0, opts.standing ? 1.48 : 0.72, opts.standing ? 0 : -0.04); g.add(head);
  vsph(head, 0.155, 0, 0, 0, helmet);
  const v = vsph(head, 0.12, 0, 0.0, 0.07, visor, 1.05, 0.55, 0.8);
  vbox(head, 0.32, 0.04, 0.05, 0, 0.06, 0.02, stdMat(colors.stripe || '#ffffff', 0.4));
  g.userData.head = head;
  return g;
}

// ---- shared assembly --------------------------------------------------------
function vehicleBase(veh, livery) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const body = new THREE.Group(); body.position.y = veh.cg; root.add(body);
  const B = new THREE.Group(); B.position.y = -veh.cg; body.add(B);
  const hiQ = GFX.quality === 'high' || GFX.quality === 'ultra';
  const paint = makePaint(livery, hiQ);
  const sec = stdMat(livery.secondary, 0.45, 0.15);
  const dark = MATS.dark || (MATS.dark = stdMat('#22252a', 0.7, 0.2));
  const black = MATS.black || (MATS.black = stdMat('#0e0f10', 0.8));
  const chrome = MATS.chrome || (MATS.chrome = stdMat('#d7dade', 0.2, 0.9));
  const seat = MATS.seat || (MATS.seat = stdMat('#2b2b2b', 0.85));
  const glass = MATS.glass || (MATS.glass = stdMat('#a9c8dc', 0.05, 0.1, { transparent: true, opacity: 0.28 }));
  const head = MATS.headl || (MATS.headl = stdMat('#fffbe8', 0.2, 0, { emissive: new THREE.Color('#fff6d0'), emissiveIntensity: 0.0 }));
  const tail = stdMat('#b01010', 0.3, 0, { emissive: new THREE.Color('#ff2020'), emissiveIntensity: 0.4 });   // per vehicle: brake lights
  const numTex = numberTexture(livery.number || 7, '#ffffff', '#111111');
  const num = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.5 });
  const tireMat = stdMat('#1b1b1b', 0.9);
  const M = { root, body, B, paint, sec, dark, black, chrome, seat, glass, head, tail, num, veh, livery, wheels: [], mounts: {}, lights: [], extras: {}, tireMat };
  // looks state: dirt, wet, base colours for tinting
  M.dirt = 0; M.wet = 0; M.dirtCol = new THREE.Color('#8a7a60');
  M.base = { paint: paint.color.clone(), sec: sec.color.clone(), rough: paint.roughness, secRough: sec.roughness, cc: paint.clearcoat || 0, tire: tireMat.color.clone() };
  M.blurMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(livery.rim || '#c9ccd1').multiplyScalar(0.55), transparent: true, opacity: 0, depthWrite: false });
  return M;
}
// paint finishes: gloss, matte, metallic, chrome, pearl
function makePaint(livery, hiQ) {
  const f = livery.finish || 'gloss';
  const F = { gloss: [0.3, 0.25, 1, 0.07], matte: [0.78, 0.0, 0, 0.5], metallic: [0.32, 0.75, 1, 0.12], chrome: [0.07, 1.0, 1, 0.03], pearl: [0.28, 0.35, 1, 0.08] }[f] || [0.3, 0.25, 1, 0.07];
  let paint;
  if (hiQ) {
    paint = new THREE.MeshPhysicalMaterial({ color: livery.primary, roughness: F[0], metalness: F[1], clearcoat: F[2], clearcoatRoughness: F[3] });
    if (f === 'pearl') { paint.iridescence = 0.9; paint.iridescenceIOR = 1.6; paint.sheen = 0.6; paint.sheenColor = new THREE.Color(livery.secondary || '#ffffff'); }
  } else paint = stdMat(livery.primary, Math.max(0.12, F[0] + 0.04), F[1]);
  if (f === 'chrome') paint.color.lerp(new THREE.Color('#e6e9ee'), 0.35);
  if (livery.pattern && livery.pattern !== 'solid') { paint.map = liveryTexture(livery.pattern, livery.primary, livery.secondary); paint.color.set(f === 'chrome' ? '#e8eaee' : '#ffffff'); }
  return paint;
}
function addWheels(M, opts) {
  opts = opts || {};
  const v = M.veh, a = v.wb * (1 - v.fw), b = v.wb * v.fw;
  const rimMat = stdMat(M.livery.rim || '#c9ccd1', 0.35, 0.7);
  const defs = [[0, a, 1], [1, a, -1], [2, -b, 1], [3, -b, -1]];
  for (const [i, z, side] of defs) {
    const front = i < 2, r = front ? v.wr[0] : v.wr[1], w = front ? v.ww[0] : v.ww[1];
    const pivot = new THREE.Group();
    const x = (opts.three && front) ? 0 : side * v.tr / 2;
    pivot.position.set(x, r, z);
    const spin = new THREE.Group(); pivot.add(spin);
    if (!(opts.noWheels || (opts.three && i === 1))) {
      spin.add(makeWheel(r, w, { rimMat, tireMat: M.tireMat }));
      // motion-blur disc over the spokes at speed
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.62, 20), M.blurMat);
      disc.position.x = side * (w * 0.52 + 0.004); disc.rotation.y = side * Math.PI / 2; pivot.add(disc);
    }
    if (opts.mudflaps && !front) vbox(pivot, w * 1.1, r * 0.9, 0.02, 0, -r * 0.35, -r - 0.05, M.black);
    M.root.add(pivot);
    M.wheels.push({ pivot, spin, front, side, r, x, z, restY: r });
  }
}
function addCrew(M, seats, crewColors) {
  const cc = crewColors || { suit: '#1e3a8a', helmet: '#ffffff', stripe: '#ffd400' };
  const cc2 = Object.assign({}, cc, { helmet: cc.helmet2 || cc.helmet });
  if (seats.driver) {
    const d = makePerson(cc); d.position.set(...seats.driver); M.B.add(d); M.driverHead = d.userData.head; M.driverBody = d;
  }
  if (seats.codriver) {
    const c = makePerson(cc2, { standing: seats.codriverStanding }); c.position.set(...seats.codriver);
    if (seats.codriverRot) c.rotation.y = seats.codriverRot;
    M.B.add(c); M.codriverHead = c.userData.head;
    if (c) return; // no people, so no pace-note book
    const book = vbox(c, 0.22, 0.02, 0.16, 0, seats.codriverStanding ? 1.12 : 0.42, seats.codriverStanding ? 0.22 : 0.26, MATS.page || (MATS.page = stdMat('#f5f5f0', 0.9)), -0.5);
  }
}
function addSteeringWheel(M, x, y, z, tilt, r) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt || -0.9; M.B.add(g);
  const w = new THREE.Mesh(new THREE.TorusGeometry(r || 0.16, 0.022, 6, 18), M.black); g.add(w);
  vbox(g, (r || 0.16) * 1.9, 0.03, 0.03, 0, 0, 0, M.black);
  M.steerWheel = w; return g;
}
function addNumbers(M, x, y, z, s) {
  vplane(M.B, s, s, x + 0.005, y, z, M.num, Math.PI / 2);
  vplane(M.B, s, s, -x - 0.005, y, z, M.num, -Math.PI / 2);
}
function setMounts(M, m) { Object.assign(M.mounts, m); }

// ---- golf carts --------------------------------------------------------------
function buildCart(M, variant) {
  const v = M.veh, a = v.wb * (1 - v.fw), b = v.wb * v.fw, B = M.B;
  const lift = variant === 'lifted' ? 0.18 : variant === 'sport' ? -0.06 : 0;
  const L = v.dims[0], zf = a + (variant === 'lifted' ? 0.48 : 0.38), zr = -b - (variant === 'lifted' ? 0.62 : 0.42), zm = (zf + zr) / 2;
  const fy = 0.34 + lift;
  vbox(B, v.dims[1] * 0.9, 0.12, zf - zr, 0, fy, zm, M.dark);                         // floor pan
  vbox(B, v.dims[1] * 0.96, 0.4, 0.55, 0, fy + 0.25, zf - 0.3, M.paint);              // front cowl
  vbox(B, v.dims[1] * 0.9, 0.12, 0.5, 0, fy + 0.42, zf - 0.38, M.paint, -0.35);         // dash slope
  vbox(B, v.dims[1] * 1.0, 0.12, 0.14, 0, fy + 0.02, zf + 0.02, M.black);             // bumper
  vbox(B, v.dims[1] * 0.96, 0.45, 0.62, 0, fy + 0.3, zr + 0.36, M.paint);             // rear body
  vbox(B, v.dims[1] * 1.0, 0.12, 0.14, 0, fy + 0.02, zr - 0.02, M.black);
  vbox(B, v.dims[1] * 0.94, 0.34, 0.6, 0, fy + 0.22, -0.1, M.sec);                     // seat base
  vbox(B, v.dims[1] * 0.86, 0.1, 0.52, 0, fy + 0.44, -0.12, M.seat);                   // cushion
  vbox(B, v.dims[1] * 0.86, 0.48, 0.1, 0, fy + 0.72, -0.4, M.seat, -0.12);             // seat back
  // headlights / taillights
  for (const sd of [-1, 1]) {
    vcyl(B, 0.07, 0.07, 0.05, sd * 0.36, fy + 0.32, zf + 0.0, M.head, Math.PI / 2);
    vbox(B, 0.16, 0.08, 0.03, sd * 0.42, fy + 0.38, zr - 0.01, M.tail);
  }
  M.lights.push(new THREE.Vector3(0.36, fy + 0.32, zf + 0.05), new THREE.Vector3(-0.36, fy + 0.32, zf + 0.05));
  if (variant !== 'sport') {
    const ry = 1.86 + lift;
    vbox(B, v.dims[1] * 1.04, 0.06, (zf - zr) * 0.66, 0, ry, -0.12, M.sec);            // roof
    for (const sd of [-1, 1]) {
      vrod(B, [sd * 0.52, fy + 0.4, zf - 0.45], [sd * 0.52, ry, 0.42], 0.025, M.dark);
      vrod(B, [sd * 0.5, fy + 0.5, -0.5], [sd * 0.52, ry, -0.62], 0.025, M.dark);
    }
    const ws = vplane(B, v.dims[1] * 1.0, 1.0, 0, (fy + 0.4 + ry) / 2 + 0.05, (zf - 0.45 + 0.42) / 2, M.glass, 0, -0.42); ws.material.side = THREE.DoubleSide;
    // rally light pod on the roof
    vbox(B, 0.8, 0.06, 0.12, 0, ry + 0.06, 0.32, M.black);
    for (let k = 0; k < 4; k++) vcyl(B, 0.065, 0.065, 0.06, -0.3 + k * 0.2, ry + 0.12, 0.38, M.head, Math.PI / 2);
    setMounts(M, { roof: [0, ry + 0.35, 0.1] });
  } else {
    vplane(B, v.dims[1] * 0.85, 0.32, 0, fy + 0.66, zf - 0.62, M.glass, 0, -0.5).material.side = THREE.DoubleSide;
    vbox(B, v.dims[1] * 1.02, 0.04, 0.32, 0, fy + 0.95, zr + 0.12, M.sec);             // wing
    for (const sd of [-1, 1]) vbox(B, 0.04, 0.42, 0.22, sd * 0.42, fy + 0.72, zr + 0.14, M.dark);
    setMounts(M, { roof: [0, 1.6, 0] });
  }
  if (variant === 'lifted') {
    vbox(B, 0.9, 0.34, 0.5, 0, fy + 0.55, -0.68, M.seat, 0.15);                           // rear-facing seat back
    for (const sd of [-1, 1]) vrod(B, [sd * 0.55, fy - 0.1, zf + 0.12], [sd * 0.55, fy + 0.5, zf + 0.12], 0.03, M.chrome);
    vrod(B, [-0.55, fy + 0.45, zf + 0.12], [0.55, fy + 0.45, zf + 0.12], 0.03, M.chrome);
  } else {
    // golf bag with clubs
    const bag = new THREE.Group(); bag.position.set(0, fy + 0.55, zr + 0.25); bag.rotation.x = -0.35; B.add(bag);
    vcyl(bag, 0.13, 0.13, 0.85, 0, 0.42, 0, M.sec);
    for (let k = 0; k < 4; k++) { vrod(bag, [-0.06 + k * 0.04, 0.85, 0], [-0.06 + k * 0.04, 1.08, 0.0], 0.012, M.chrome); vbox(bag, 0.05, 0.04, 0.1, -0.06 + k * 0.04, 1.1, 0.03, M.chrome); }
  }
  addSteeringWheel(M, 0.27, fy + 0.66, 0.32, -0.95, 0.16);
  vrod(B, [0.27, fy + 0.3, 0.55], [0.27, fy + 0.62, 0.34], 0.025, M.black);
  addNumbers(M, v.dims[1] * 0.48, fy + 0.26, zf - 0.3, 0.32);
  addCrew(M, { driver: [0.25, fy + 0.5, -0.12], codriver: [-0.25, fy + 0.5, -0.12] }, M.crewColors);
  setMounts(M, {
    hood: [0, fy + 0.72, zf - 0.1], bumper: [0, fy + 0.15, zf + 0.12], cockpit: [0.25, fy + 1.24, -0.1], codriver: [-0.25, fy + 1.24, -0.1],
    door: [v.dims[1] * 0.62, fy + 0.6, -0.3], rearlook: [0, fy + 1.4, -0.6], wheelFL: [v.tr / 2 + 0.35, 0.45, a - 0.5], wheelRR: [-v.tr / 2 - 0.35, 0.5, -b + 0.6],
  });
  addWheels(M, { mudflaps: true });
}

// ---- riding mowers ------------------------------------------------------------
function buildMower(M, variant) {
  const v = M.veh, a = v.wb * (1 - v.fw), b = v.wb * v.fw, B = M.B;
  const big = variant === 'garden';
  if (variant === 'zt') {
    // zero-turn: rails, front deck, seat, rear engine, lap bars
    for (const sd of [-1, 1]) vbox(B, 0.1, 0.14, 1.4, sd * 0.38, 0.38, -0.05, M.dark);
    vbox(B, v.dims[1] * 1.0, 0.14, 0.78, 0, 0.22, a - 0.45, M.sec);                       // deck
    vbox(B, 0.1, 0.12, 0.3, -v.dims[1] * 0.5 - 0.05, 0.22, a - 0.45, M.sec, 0, 0, -0.4);  // chute
    vbox(B, 0.86, 0.1, 0.45, 0, 0.52, -0.05, M.dark);                                     // platform
    for (const sd of [-1, 1]) vbox(B, 0.26, 0.3, 0.55, sd * 0.42, 0.68, -0.15, M.paint);  // fuel pods
    vbox(B, 0.5, 0.12, 0.46, 0, 0.72, -0.12, M.seat);
    vbox(B, 0.5, 0.62, 0.12, 0, 1.02, -0.36, M.seat, -0.1);
    vbox(B, 0.62, 0.42, 0.42, 0, 0.82, -0.66, M.paint);                                   // engine
    vcyl(B, 0.06, 0.06, 0.4, 0.22, 1.1, -0.7, M.chrome);
    vbox(B, 0.6, 0.06, 0.3, 0, 0.42, -0.98, M.dark);                                      // rear step
    const bars = [];
    for (const sd of [-1, 1]) {
      const bar = new THREE.Group(); bar.position.set(sd * 0.32, 0.78, -0.02); B.add(bar);
      vrod(bar, [0, 0, 0], [0, 0.32, 0.18], 0.022, M.black); vrod(bar, [0, 0.32, 0.18], [-sd * 0.2, 0.34, 0.2], 0.022, M.black);
      bars.push(bar);
    }
    M.extras.lapbars = bars;
    for (const sd of [-1, 1]) { vbox(B, 0.06, 0.32, 0.06, sd * 0.5, 0.36, a, M.dark); }
    addNumbers(M, 0.55, 0.68, -0.15, 0.24);
    addCrew(M, { driver: [0, 0.78, -0.1], codriver: [0, 0.45, -0.98], codriverStanding: true }, M.crewColors);
    setMounts(M, { hood: [0, 1.05, 0.25], bumper: [0, 0.35, a + 0.1], cockpit: [0, 1.5, -0.05], codriver: [0, 1.95, -1.0], roof: [0, 2.0, -0.4], door: [0.75, 0.8, -0.2], rearlook: [0, 1.55, -0.3], wheelFL: [0.8, 0.45, a - 0.6], wheelRR: [-0.8, 0.5, -b + 0.6] });
    M.extras.blades = vcyl(B, 0.32, 0.32, 0.02, 0, 0.14, a - 0.45, MATS.blade || (MATS.blade = stdMat('#9aa0a6', 0.3, 0.8)));
    addWheels(M, {});
    return;
  }
  const hoodL = big ? 0.85 : 0.72, hoodH = big ? 0.46 : 0.4;
  vbox(B, 0.56, 0.12, a + b + 0.3, 0, 0.3, (a - b) / 2, M.dark);                         // frame
  vbox(B, 0.64, hoodH, hoodL, 0, 0.42 + hoodH / 2, a - 0.1, M.paint);                    // hood
  vbox(B, 0.6, 0.12, hoodL * 0.9, 0, 0.42 + hoodH + 0.02, a - 0.12, M.paint, -0.08);     // hood top
  vbox(B, 0.5, hoodH * 0.75, 0.04, 0, 0.42 + hoodH * 0.5, a - 0.1 + hoodL / 2 + 0.01, M.black); // grille
  for (const sd of [-1, 1]) vcyl(B, 0.055, 0.055, 0.04, sd * 0.17, 0.42 + hoodH * 0.72, a - 0.08 + hoodL / 2 + 0.02, M.head, Math.PI / 2);
  M.lights.push(new THREE.Vector3(0.17, 0.42 + hoodH * 0.72, a + hoodL / 2), new THREE.Vector3(-0.17, 0.42 + hoodH * 0.72, a + hoodL / 2));
  vbox(B, 0.5, 0.34, 0.25, 0, 0.72, a - 0.1 - hoodL / 2 - 0.1, M.dark);                // dash
  vrod(B, [0, 0.8, a - hoodL / 2 - 0.15], [0, 1.0, a - hoodL / 2 - 0.3], 0.025, M.black);
  addSteeringWheel(M, 0, 1.02, a - hoodL / 2 - 0.32, -0.75, 0.15);
  for (const sd of [-1, 1]) {
    vbox(B, 0.3, 0.06, 0.75, sd * (v.tr / 2), 0.38 + v.wr[1] * 1.25, -b + 0.05, M.paint);   // fender tops
    vbox(B, 0.06, 0.3, 0.7, sd * (v.tr / 2 - 0.15), 0.38 + v.wr[1] * 1.05, -b + 0.05, M.paint);
  }
  vbox(B, 0.7, 0.14, 0.6, 0, 0.62, -b + 0.08, M.paint);                                  // rear deck
  vbox(B, 0.48, 0.12, 0.44, 0, 0.78, -b + 0.05, M.seat);                                 // seat
  vbox(B, 0.48, 0.42, 0.1, 0, 1.0, -b - 0.18, M.seat, -0.15);
  const deck = vbox(B, v.dims[1] * 0.92, 0.12, 0.62, 0, 0.17, 0.05, M.sec);              // mower deck
  vbox(B, 0.12, 0.1, 0.34, -v.dims[1] * 0.5, 0.18, 0.05, M.sec, 0, 0, -0.35);            // chute (right)
  M.extras.blades = vcyl(B, 0.28, 0.28, 0.02, 0, 0.1, 0.05, MATS.blade || (MATS.blade = stdMat('#9aa0a6', 0.3, 0.8)));
  vcyl(B, 0.04, 0.04, 0.4, 0.25, 0.85, a - 0.25, M.chrome);                              // exhaust
  addNumbers(M, 0.325, 0.62, a - 0.1, 0.26);
  if (big) {
    // grass catcher bags behind the seat (co-driver sits on them)
    for (const sd of [-1, 1]) vbox(B, 0.36, 0.5, 0.42, sd * 0.2, 0.75, -b - 0.45, stdMat('#3a3a3a', 0.9));
    vbox(B, 0.8, 0.06, 0.46, 0, 1.03, -b - 0.45, M.paint);
    addCrew(M, { driver: [0, 0.84, -b + 0.05], codriver: [0, 1.06, -b - 0.45], codriverRot: Math.PI }, M.crewColors);
  } else {
    vbox(B, 0.5, 0.05, 0.3, 0, 0.32, -b - 0.42, M.dark);                                   // hitch step
    addCrew(M, { driver: [0, 0.84, -b + 0.05], codriver: [0, 0.35, -b - 0.42], codriverStanding: true }, M.crewColors);
  }
  setMounts(M, { hood: [0, 1.0, a + 0.1], bumper: [0, 0.4, a + hoodL / 2 + 0.05], cockpit: [0, 1.56, -b + 0.05], codriver: [0, 1.95, -b - 0.42], roof: [0, 2.0, -b], door: [0.7, 0.85, -0.2], rearlook: [0, 1.6, -b - 0.2], wheelFL: [0.75, 0.42, a - 0.45], wheelRR: [-0.8, 0.55, -b + 0.55] });
  addWheels(M, {});
}

// ---- generic placeholder (other classes until their models are finished) ----
function buildGeneric(M) {
  const v = M.veh, B = M.B, a = v.wb * (1 - v.fw), b = v.wb * v.fw;
  const L = v.dims[0], W = v.dims[1];
  vbox(B, W * 0.9, 0.3, L * 0.9, 0, 0.45, (a - b) / 2, M.paint);
  vbox(B, W * 0.7, 0.4, L * 0.35, 0, 0.8, -0.1, M.sec);
  for (const sd of [-1, 1]) vrod(B, [sd * W * 0.4, 0.6, -0.4], [sd * W * 0.4, 1.5, -0.3], 0.03, M.dark);
  vrod(B, [-W * 0.4, 1.5, -0.3], [W * 0.4, 1.5, -0.3], 0.03, M.dark);
  addSteeringWheel(M, 0.2, 1.0, 0.35, -0.9, 0.15);
  addNumbers(M, W * 0.45, 0.5, 0.1, 0.3);
  addCrew(M, { driver: [0.2, 0.7, -0.1] }, M.crewColors);
  setMounts(M, { hood: [0, 1.1, a], bumper: [0, 0.4, L / 2], cockpit: [0.2, 1.45, -0.05], codriver: [-0.2, 1.4, -0.1], roof: [0, 1.9, 0], door: [W * 0.7, 0.8, -0.2], rearlook: [0, 1.5, -0.5], wheelFL: [v.tr / 2 + 0.35, 0.45, a - 0.5], wheelRR: [-v.tr / 2 - 0.35, 0.5, -b + 0.6] });
  addWheels(M, { three: v.three, noWheels: v.ski });
}

function buildVehicleModel(veh, livery, crewColors) {
  livery = livery || { primary: veh.paint[0], secondary: veh.paint[1], number: 7 };
  const M = vehicleBase(veh, livery);
  M.crewColors = crewColors;
  switch (veh.model) {
    case 'cart': buildCart(M, 'classic'); break;
    case 'cart_lifted': buildCart(M, 'lifted'); break;
    case 'cart_sport': buildCart(M, 'sport'); break;
    case 'mower_tractor': buildMower(M, 'tractor'); break;
    case 'mower_zt': buildMower(M, 'zt'); break;
    case 'mower_garden': buildMower(M, 'garden'); break;
    default: if (typeof buildExtraModel === 'function' && buildExtraModel(M)) break; buildGeneric(M);
  }
  addAccessories(M, livery.acc, livery);
  // default mounts if a builder didn't supply them
  const d = veh.dims;
  const def = { hood: [0, d[2] * 0.55, d[0] * 0.3], bumper: [0, 0.45, d[0] * 0.5], cockpit: [0.2, d[2] * 0.75, 0], codriver: [-0.2, d[2] * 0.75, 0], roof: [0, d[2] + 0.3, 0], door: [d[1] * 0.6, 0.8, 0], rearlook: [0, d[2] * 0.8, -0.3], wheelFL: [d[1] * 0.7, 0.45, d[0] * 0.25], wheelRR: [-d[1] * 0.7, 0.5, -d[0] * 0.25] };
  for (const k in def) if (!M.mounts[k]) M.mounts[k] = def[k];
  return M;
}

// per-frame pose update from the physics car
const _wv = new THREE.Vector3();
let poseVehicle = function (M, car, dt) {
  const P = car.P, v = P.veh;
  M.root.position.set(car.x, car.y - v.cg, car.z);
  // terrain pitch/roll when grounded, follow velocity in the air
  let pitch, roll;
  if (car.air > 0.05) {
    pitch = car.visPitch != null ? car.visPitch : -Math.atan2(car.vy, Math.max(4, Math.hypot(car.vx, car.vz))) * 0.7;
    roll = M.root.rotation.z * 0.98;
    pitch = lerp(M.root.rotation.x, pitch, 1 - Math.exp(-4 * dt));
  } else {
    pitch = -Math.atan(car.gF); roll = -Math.atan(car.gR);
    pitch = lerp(M.root.rotation.x, pitch, 1 - Math.exp(-18 * dt));
    roll = lerp(M.root.rotation.z, roll, 1 - Math.exp(-18 * dt));
  }
  M.root.rotation.set(pitch, car.yaw, roll + (car.tilt || 0) * 0.35);
  // body squat / dive / lean + bumps
  const D = car.damage, rk = P.rollK || 1;
  // squat/dive and roll (spring setting), plus a crooked stance once the suspension is bent
  const bp = clamp(-car.aLong * 0.012 * rk, -0.08, 0.08) + D.susp * 0.03, br = clamp(-car.aLat * 0.014 * rk, -0.12, 0.12) + D.susp * 0.06 * (car.pull || 1);
  M.body.rotation.x = lerp(M.body.rotation.x, bp, 1 - Math.exp(-8 * dt));
  M.body.rotation.z = lerp(M.body.rotation.z, br, 1 - Math.exp(-8 * dt));
  M.body.position.y = v.cg + clamp(car.bump * 0.12, -0.05, 0.05);
  // wheels follow the ground
  M.root.updateMatrixWorld();
  const inv = M._inv || (M._inv = new THREE.Matrix4());
  inv.copy(M.root.matrixWorld).invert();
  for (let w = 0; w < 4; w++) {
    const W = M.wheels[w]; if (!W) continue;
    const ph = car.wheelH[w];
    // horizontal position of this wheel in world
    _wv.set(W.x, W.restY, W.z).applyMatrix4(M.root.matrixWorld);
    _wv.y = ph + W.r;
    _wv.applyMatrix4(inv);
    const y = clamp(_wv.y, W.restY - P.droop - 0.05, W.restY + P.comp + P.sag);
    W.pivot.position.y = lerp(W.pivot.position.y, y, 1 - Math.exp(-30 * dt));
    if (W.front) { W.pivot.rotation.y = -car.steer; W.pivot.rotation.z = Math.sin(car.wheelRot[w]) * D.steer * 0.1; }   // bent steering wobbles
    W.spin.rotation.x = car.wheelRot[w];
    const flat = car.damage.tires[w] > 0.9;
    W.spin.scale.y = flat ? 0.82 : 1;
  }
  if (M.steerWheel) M.steerWheel.rotation.z = car.steer * 4;
  if (M.handlebar) M.handlebar.rotation.y = -car.steer * 1.4;
  if (M.extras.lapbars) M.extras.lapbars.forEach((bar, k) => { bar.rotation.x = -car.thr * 0.35 + car.brk * 0.3 + (k ? -1 : 1) * car.steer * 0.8; });
  if (M.extras.blades) M.extras.blades.rotation.y += dt * (car.blades ? 60 : 0);
  if (M.driverHead) { M.driverHead.rotation.z = clamp(car.aLat * 0.02, -0.25, 0.25); M.driverHead.rotation.y = -car.steer * 0.4; }
  // drivers and riders lean into corners and tuck/brace in the air
  const dbody = M.driverBody || (M.driverHead && M.driverHead.parent);
  if (dbody && dbody !== M.B) {
    const ud = dbody.userData; if (ud.rx0 == null) { ud.rx0 = dbody.rotation.x; ud.rz0 = dbody.rotation.z; }
    const rider = !!M.rider, lean = clamp(car.aLat * (rider ? 0.035 : 0.018), rider ? -0.4 : -0.18, rider ? 0.4 : 0.18);
    const brace = car.air > 0.15 ? (rider ? 0.3 : 0.12) : clamp(-car.aLong * 0.01, -0.08, 0.1);
    dbody.rotation.z = lerp(dbody.rotation.z, ud.rz0 + lean, 1 - Math.exp(-6 * dt));
    dbody.rotation.x = lerp(dbody.rotation.x, ud.rx0 + brace, 1 - Math.exp(-6 * dt));
  }
  // wheel blur
  if (M.blurMat) M.blurMat.opacity = clamp((Math.abs(car.u || 0) / Math.max(0.15, P.wr[1]) - 14) / 40, 0, 0.6);
  if (M.codriverHead) M.codriverHead.rotation.x = 0.35 + Math.sin(performance.now() * 0.004) * 0.05;
};

function setVehicleLights(M, on) {
  M.lightsOn = !!on;
  M.head.emissiveIntensity = on ? 3 : 0;
  M.tail.emissiveIntensity = on ? 1.5 : 0.4;
}
function disposeVehicle(M) {
  M.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } });
  for (const k of ['paint', 'sec', 'num', 'tail', 'tireMat', 'blurMat']) if (M[k]) M[k].dispose();
  if (M.beams) M.beams.material.dispose();
}

// ---- 23_gfx_fx.js
// ============================================================================
//  Effects: particles (dust, gravel, snow, mud, water, grass, smoke, sparks),
//  tyre marks and weather
// ============================================================================
class Particles {
  constructor(max) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.grow = new Float32Array(max); this.a0 = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    this.aAlpha = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol); g.setAttribute('size', this.aSize); g.setAttribute('alpha', this.aAlpha);
    g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: softSprite() }, uScale: { value: 400 }, uLight: { value: 1 } },
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = min(512.0, size * uScale / max(0.5, -mv.z)); gl_Position = projectionMatrix * mv; }`.replace('void main', 'uniform float uScale; void main'),
      fragmentShader: `uniform sampler2D map; uniform float uLight; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * uLight, t.a * vA); if (gl_FragColor.a < 0.01) discard;
        #include <colorspace_fragment>
      }`,
      transparent: true, depthWrite: false,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.geo = g;
    this._c = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, hex, size, life, grav, drag, grow, alpha) {
    let i;
    if (this.n < this.max) i = this.n++;
    else { i = (Math.random() * this.max) | 0; }
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this._c.set(hex); this.col[i * 3] = this._c.r; this.col[i * 3 + 1] = this._c.g; this.col[i * 3 + 2] = this._c.b;
    this.size[i] = size; this.life[i] = life; this.maxLife[i] = life; this.grav[i] = grav; this.drag[i] = drag; this.grow[i] = grow;
    this.a0[i] = alpha == null ? 1 : alpha; this.alpha[i] = this.a0[i];
  }
  update(dt) {
    let n = this.n;
    for (let i = 0; i < n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        n--;
        if (i !== n) {
          for (let k = 0; k < 3; k++) { this.pos[i * 3 + k] = this.pos[n * 3 + k]; this.vel[i * 3 + k] = this.vel[n * 3 + k]; this.col[i * 3 + k] = this.col[n * 3 + k]; }
          this.size[i] = this.size[n]; this.life[i] = this.life[n]; this.maxLife[i] = this.maxLife[n]; this.grav[i] = this.grav[n]; this.drag[i] = this.drag[n]; this.grow[i] = this.grow[n]; this.a0[i] = this.a0[n]; this.alpha[i] = this.alpha[n];
          i--;
        }
        continue;
      }
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 2] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] += this.grow[i] * dt;
      const t = this.life[i] / this.maxLife[i];
      this.alpha[i] = this.a0[i] * Math.min(1, t * 2.2) * Math.min(1, (1 - t) * 8 + 0.2);
    }
    this.n = n;
    this.geo.setDrawRange(0, n);
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = this.aAlpha.needsUpdate = true;
  }
  clear() { this.n = 0; this.geo.setDrawRange(0, 0); }
}

class TyreMarks {
  constructor(max) {
    this.max = max; this.k = 0;
    this.pos = new Float32Array(max * 6 * 3); this.col = new Float32Array(max * 6 * 4);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol);
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    this.geo = g; this.last = [null, null, null, null]; this._c = new THREE.Color(); this.count = 0;
  }
  reset() { this.last = [null, null, null, null]; this.pos.fill(0); this.col.fill(0); this.count = 0; this.k = 0; this.aPos.needsUpdate = this.aCol.needsUpdate = true; this.geo.setDrawRange(0, 0); }
  add(w, x, y, z, hx, hz, width, hex, alpha) {
    const L = this.last[w];
    this.last[w] = { x, y, z, hx, hz };
    if (!L) return;
    const dx = x - L.x, dz = z - L.z, d2 = dx * dx + dz * dz;
    if (d2 < 0.16 || d2 > 9) { if (d2 > 9) this.last[w] = { x, y, z, hx, hz }; return; }
    const i = this.k; this.k = (this.k + 1) % this.max; this.count = Math.min(this.max, this.count + 1);
    const rx0 = -L.hz * width, rz0 = L.hx * width, rx1 = -hz * width, rz1 = hx * width;
    const v = [L.x - rx0, L.y, L.z - rz0, L.x + rx0, L.y, L.z + rz0, x - rx1, y, z - rz1, x + rx1, y, z + rz1];
    const o = i * 18;
    const set = (k, a) => { this.pos[o + k * 3] = v[a * 3]; this.pos[o + k * 3 + 1] = v[a * 3 + 1]; this.pos[o + k * 3 + 2] = v[a * 3 + 2]; };
    set(0, 0); set(1, 2); set(2, 1); set(3, 1); set(4, 2); set(5, 3);
    this._c.set(hex);
    for (let k = 0; k < 6; k++) { const c = i * 24 + k * 4; this.col[c] = this._c.r; this.col[c + 1] = this._c.g; this.col[c + 2] = this._c.b; this.col[c + 3] = alpha; }
    this.geo.setDrawRange(0, this.count * 6);
    this.aPos.needsUpdate = true; this.aCol.needsUpdate = true;
  }
  break(w) { this.last[w] = null; }
}

class Weather {
  constructor(type, quality) {
    this.type = type; this.group = new THREE.Group();
    const n = { potato: 300, low: 600, medium: 1000, high: 1600, ultra: 2200 }[quality] || 1000;
    this.box = 36; this.hgt = 24;
    this.n = n;
    if (type === 'rain') {
      this.pos = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * this.box * 2, y = Math.random() * this.hgt, z = (Math.random() - 0.5) * this.box * 2; this.pos.set([x, y, z, x, y - 0.55, z], i * 6); }
      const g = new THREE.BufferGeometry(); this.attr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.attr);
      this.obj = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b9c6d2', transparent: true, opacity: 0.45, fog: false }));
    } else if (type === 'snow') {
      this.pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) this.pos.set([(Math.random() - 0.5) * this.box * 2, Math.random() * this.hgt, (Math.random() - 0.5) * this.box * 2], i * 3);
      const g = new THREE.BufferGeometry(); this.attr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.attr);
      this.obj = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.12, map: softSprite(), transparent: true, depthWrite: false, opacity: 0.9 }));
    }
    if (this.obj) { this.obj.frustumCulled = false; this.group.add(this.obj); }
  }
  update(dt, cam, carV) {
    if (!this.obj) return;
    this.group.position.set(Math.floor(cam.x), Math.floor(cam.y) - 8, Math.floor(cam.z));
    const p = this.pos, b = this.box, H = this.hgt;
    if (this.type === 'rain') {
      const fall = 22 * dt, wx = -carV.x * dt * 0.6, wz = -carV.z * dt * 0.6;
      for (let i = 0; i < this.n; i++) {
        const o = i * 6;
        let x = p[o] + wx, y = p[o + 1] - fall, z = p[o + 2] + wz;
        if (y < 0) y += H; if (x < -b) x += 2 * b; if (x > b) x -= 2 * b; if (z < -b) z += 2 * b; if (z > b) z -= 2 * b;
        p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x - carV.x * 0.02; p[o + 4] = y - 0.55; p[o + 5] = z - carV.z * 0.02;
      }
    } else {
      const t = performance.now() * 0.001;
      for (let i = 0; i < this.n; i++) {
        const o = i * 3;
        let x = p[o] + Math.sin(t + i) * 0.4 * dt - carV.x * dt * 0.3, y = p[o + 1] - 1.6 * dt, z = p[o + 2] + Math.cos(t * 0.7 + i) * 0.4 * dt - carV.z * dt * 0.3;
        if (y < 0) y += H; if (x < -b) x += 2 * b; if (x > b) x -= 2 * b; if (z < -b) z += 2 * b; if (z > b) z -= 2 * b;
        p[o] = x; p[o + 1] = y; p[o + 2] = z;
      }
    }
    this.attr.needsUpdate = true;
  }
  dispose() { if (this.obj) { this.obj.geometry.dispose(); this.obj.material.dispose(); } }
}

// spawn surface effects for a car this frame
function carEffects(fx, marks, car, dt, mul, isMower) {
  const P = car.P, speed = car.speed;
  const fxv = Math.sin(car.yaw), fzv = Math.cos(car.yaw), rx = -fzv, rz = fxv;
  for (let w = 0; w < 4; w++) {
    const front = w < 2;
    if (P.three && w === 1) continue;
    const ox = front ? P.a : -P.b, oy = (P.three && front) ? 0 : (w & 1 ? 1 : -1) * P.track * 0.5;
    const x = car.x + fxv * ox + rx * oy, z = car.z + fzv * ox + rz * oy, y = car.wheelH[w];
    const surf = car.wheelSurf[w], S = SURFACES[surf];
    const onGround = car.air <= 0.02 && car.N > 0;
    // tyre marks
    const soft = surf === SURF.SNOW || surf === SURF.MUD || surf === SURF.SAND || surf === SURF.GRASS || surf === SURF.GRAVEL || surf === SURF.DIRT;
    const markAlpha = onGround ? (soft ? S.markA * (0.35 + car.skid * 0.65) : (car.skid > 0.35 ? S.markA * car.skid : 0)) : 0;
    if (marks && markAlpha > 0.04 && car.wheelRoad[w] > 0) marks.add(w, x, y + 0.055, z, fxv, fzv, (front ? P.veh.ww[0] : P.veh.ww[1]) * 0.5, isMower && car.blades && surf === SURF.GRASS ? '#a9d77a' : S.mark, markAlpha);
    else if (marks) marks.break(w);
    if (!onGround || speed < 1.5 || !fx) continue;
    if (front && !(surf === SURF.WATER || surf === SURF.SNOW || surf === SURF.MUD)) continue;
    const slip = car.skid + car.spin * 0.6;
    const rate = (S.fx === 'smoke' || S.fx === 'ice' ? slip * 40 * (speed > 3 ? 1 : 0) : speed * 1.1 + slip * 25) * mul * (front ? 0.4 : 1);
    let n = rate * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    const bvx = -fxv * speed * 0.25 + car.vx * 0.35, bvz = -fzv * speed * 0.25 + car.vz * 0.35;
    for (let k = 0; k < n; k++) {
      const jx = (Math.random() - 0.5) * 2, jz = (Math.random() - 0.5) * 2, up = Math.random();
      switch (S.fx) {
        case 'gravel': case 'dirt': case 'rocky': case 'sand':
          fx.emit(x, y + 0.25, z, bvx + jx * 1.5, 0.6 + up * 1.2, bvz + jz * 1.5, S.dust, 1.4 + Math.random() * 1.2, 1.6 + Math.random() * 1.6, -0.15, 1.2, 1.6, 0.42);
          if (Math.random() < 0.5) fx.emit(x, y + 0.1, z, bvx * 1.6 + jx * 2, 1.5 + up * 3, bvz * 1.6 + jz * 2, S.mark, 0.09, 0.6, 9.8, 0.2, 0, 1);
          break;
        case 'snow':
          fx.emit(x, y + 0.2, z, bvx + jx * 2, 1 + up * 2.5, bvz + jz * 2, '#f4f8ff', 0.45 + Math.random() * 0.5, 0.7 + Math.random() * 0.6, 1.2, 1.0, 0.9, 0.5);
          break;
        case 'ice': case 'smoke':
          fx.emit(x, y + 0.2, z, bvx * 0.3 + jx, 0.4 + up * 0.6, bvz * 0.3 + jz, S.fx === 'ice' ? '#e8f4ff' : '#d0d0d0', 0.8 + Math.random(), 1.5 + Math.random(), -0.2, 1.0, 1.8, 0.4);
          break;
        case 'mud':
          fx.emit(x, y + 0.15, z, bvx * 1.4 + jx * 2, 1 + up * 3, bvz * 1.4 + jz * 2, Math.random() < 0.5 ? '#4a3626' : '#6b5038', 0.16 + Math.random() * 0.12, 0.7, 9.8, 0.3, 0, 1);
          break;
        case 'water':
          fx.emit(x, y + 0.3, z, bvx * 0.5 + jx * 3 + car.vx * 0.3, 2 + up * 4, bvz * 0.5 + jz * 3 + car.vz * 0.3, '#e6f2ff', 0.25 + Math.random() * 0.5, 0.9, 9.8, 0.5, 0.6, 0.85);
          break;
        case 'grass':
          fx.emit(x, y + 0.15, z, bvx + jx * 1.5, 0.8 + up * 2, bvz + jz * 1.5, Math.random() < 0.5 ? '#6fb043' : '#9fd060', 0.1 + Math.random() * 0.08, 0.9, 6, 0.8, 0, 1);
          break;
      }
    }
  }
  // mower clippings out of the side chute
  if (isMower && car.blades && fx && speed > 2 && car.wheelSurf[2] === SURF.GRASS || (isMower && car.blades && fx && car.offRoad > 0.5 && speed > 2)) {
    const n = Math.random() < speed * dt * 3 ? 2 : 0;
    for (let k = 0; k < n; k++) fx.emit(car.x - rx * 0.7, car.y - 0.3, car.z - rz * 0.7, -rx * 5 + car.vx * 0.5, 1.5, -rz * 5 + car.vz * 0.5, '#7cc04a', 0.12, 0.8, 6, 0.6, 0, 1);
  }
  // engine smoke when badly damaged
  if (fx && car.damage.engine > 0.5 && Math.random() < dt * 20 * car.damage.engine) {
    fx.emit(car.x + fxv * P.a * 0.6, car.y + 0.5, car.z + fzv * P.a * 0.6, car.vx * 0.5, 1.2, car.vz * 0.5, car.damage.engine > 0.8 ? '#2a2a2a' : '#8a8a8a', 0.9, 1.4, -0.4, 0.8, 1.6, 0.55);
  }
}

// ---- 24_camera.js
// ============================================================================
//  Camera rig: 20 views
// ============================================================================
const CAMERAS = [
  { id: 'chase', name: 'Chase', type: 'chase', dist: 6.2, h: 2.2, look: 0.9, fov: 62 },
  { id: 'chase_far', name: 'Chase far', type: 'chase', dist: 9.5, h: 3.4, look: 1.1, fov: 60 },
  { id: 'chase_close', name: 'Chase close', type: 'chase', dist: 4.2, h: 1.6, look: 0.85, fov: 66 },
  { id: 'chase_high', name: 'High chase', type: 'chase', dist: 7.5, h: 6.0, look: 0.4, fov: 58 },
  { id: 'chase_low', name: 'Low chase', type: 'chase', dist: 4.8, h: 0.75, look: 0.75, fov: 64 },
  { id: 'hood', name: 'Hood', type: 'mount', at: 'hood', fov: 72 },
  { id: 'bumper', name: 'Bumper', type: 'mount', at: 'bumper', fov: 74 },
  { id: 'cockpit', name: 'Cockpit', type: 'mount', at: 'cockpit', fov: 72 },
  { id: 'helmet', name: 'Helmet cam', type: 'mount', at: 'cockpit', head: true, fov: 76 },
  { id: 'codriver', name: 'Passenger seat', type: 'mount', at: 'codriver', fov: 72 },
  { id: 'roof', name: 'Roof cam', type: 'mount', at: 'roof', fov: 68 },
  { id: 'wheel_fl', name: 'Front wheel cam', type: 'mount', at: 'wheelFL', fov: 76, aim: [0.05, 0.05] },
  { id: 'wheel_rr', name: 'Rear wheel cam', type: 'mount', at: 'wheelRR', fov: 76, aim: [-0.05, 0.05] },
  { id: 'door', name: 'Door cam', type: 'mount', at: 'door', fov: 70, aim: [0.05, 0.1] },
  { id: 'rear', name: 'Rear-facing', type: 'mount', at: 'rearlook', back: true, fov: 70 },
  { id: 'top', name: 'Top-down', type: 'top', h: 26, fov: 52 },
  { id: 'heli', name: 'Helicopter', type: 'heli', dist: 26, h: 20, fov: 46 },
  { id: 'drone', name: 'Drone orbit', type: 'orbit', dist: 9, h: 3.5, fov: 58 },
  { id: 'tv', name: 'TV trackside', type: 'tv', fov: 40 },
  { id: 'cinematic', name: 'Cinematic', type: 'cine', fov: 50 },
];

class CameraRig {
  constructor(camera) {
    this.cam = camera; this.idx = 0;
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yawS = 0; this.shake = 0; this.first = true; this.t = 0;
    this.tvNode = null; this.cineT = 0; this.cineMode = 0;
    this._v = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._m = new THREE.Matrix4();
  }
  get view() { return CAMERAS[this.idx]; }
  set(i) { this.idx = (i + CAMERAS.length) % CAMERAS.length; this.first = true; this.tvNode = null; }
  next(d) { if (window.ATR && ATR.nextView && ATR.nextView(d || 1)) return; this.set(this.idx + (d || 1)); }
  snap() { this.first = true; }
  addShake(a) { this.shake = Math.min(1.2, this.shake + a); }

  update(dt, car, M, st, view) {
    view = view || this.view;
    this.t += dt;
    const cam = this.cam;
    const speed = car.speed;
    const cx = car.x, cy = car.y, cz = car.z;
    // smoothed heading that leans toward the direction of travel when sliding
    let hd = car.yaw;
    if (speed > 4 && car.u > 0) { const vd = Math.atan2(car.vx, car.vz); hd = car.yaw + wrapAngle(vd - car.yaw) * 0.55; }
    if (this.first) this.yawS = hd;
    this.yawS += wrapAngle(hd - this.yawS) * (1 - Math.exp(-5.5 * dt));
    const fx = Math.sin(this.yawS), fz = Math.cos(this.yawS);
    let fov = view.fov;
    const ground = (x, z) => st ? st.terrain.heightAt(x, z) : 0;
    const sh = this.shake; this.shake = Math.max(0, this.shake - dt * 2.5);
    const rough = car.air > 0 ? 0 : clamp(Math.abs(car.bumpV) * 0.004 * speed, 0, 0.06);
    const jit = () => (Math.random() - 0.5) * (sh * 0.25 + rough);

    switch (view.type) {
      case 'chase': {
        const big = Math.max(0, M.veh.dims[0] - 2.8); let d = view.dist + speed * 0.02 + big * 0.95, h = view.h + big * 0.28;
        // keep the car in view: pull in and lift when a bank blocks the line of sight
        if (st) {
          for (let k = 1; k <= 8; k++) {
            const f = k / 8, px = cx - fx * d * f, pz = cz - fz * d * f, py = cy + (h - 0.5) * f;
            const gy = ground(px, pz) + 0.5;
            if (gy > py) { h += (gy - py) / f * 0.8; d *= 0.92; }
          }
          this.occl = lerp(this.occl || 0, h - view.h - big * 0.28, 1 - Math.exp(-4 * dt));
          h = view.h + big * 0.28 + Math.max(this.occl, h - view.h - big * 0.28);
        }
        const tx = cx - fx * d, tz = cz - fz * d;
        let ty = cy + h - 0.5;
        ty = Math.max(ty, ground(tx, tz) + 0.6);
        this._v.set(tx, ty, tz);
        if (this.first) this.pos.copy(this._v);
        const k = view.dist < 5 ? 14 : 9;
        this.pos.x += (this._v.x - this.pos.x) * (1 - Math.exp(-k * dt));
        this.pos.z += (this._v.z - this.pos.z) * (1 - Math.exp(-k * dt));
        this.pos.y += (this._v.y - this.pos.y) * (1 - Math.exp(-6 * dt));
        this.pos.y = Math.max(this.pos.y, ground(this.pos.x, this.pos.z) + 0.45);
        this.look.set(cx + fx * 2.2, cy + view.look - 0.3, cz + fz * 2.2);
        cam.position.set(this.pos.x + jit(), this.pos.y + jit(), this.pos.z + jit());
        cam.up.set(0, 1, 0); cam.lookAt(this.look);
        fov += clamp(speed * 0.18, 0, 13);
        break;
      }
      case 'mount': {
        const mp = M.mounts[view.at] || [0, 1.4, 0];
        M.body.updateMatrixWorld();
        // mount positions are in the body's inner frame (offset by -cg)
        this._v.set(mp[0], mp[1] - car.P.veh.cg, mp[2]);
        M.body.localToWorld(this._v);
        if (view.head) { this._v.x += -car.aLat * 0.0035 * Math.cos(car.yaw); this._v.z += car.aLat * 0.0035 * Math.sin(car.yaw); this._v.y += clamp(car.bump * 0.05, -0.02, 0.02); }
        cam.position.set(this._v.x + jit() * 0.5, this._v.y + jit() * 0.5, this._v.z + jit() * 0.5);
        M.body.getWorldQuaternion(this._q);
        const eul = new THREE.Euler(0, view.back ? Math.PI : 0, 0);
        if (view.aim) { eul.y += view.aim[0]; eul.x = view.aim[1]; }
        const qq = new THREE.Quaternion().setFromEuler(eul);
        // camera looks down -z; our forward is +z → rotate by PI
        const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
        cam.quaternion.copy(this._q).multiply(qq).multiply(flip);
        if (view.head) { const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), clamp(car.aLat * 0.012, -0.12, 0.12)); cam.quaternion.multiply(roll); }
        fov += clamp(speed * 0.1, 0, 8);
        this.pos.copy(cam.position);
        break;
      }
      case 'top': {
        this._v.set(cx, cy + view.h + speed * 0.4, cz);
        if (this.first) this.pos.copy(this._v);
        this.pos.lerp(this._v, 1 - Math.exp(-6 * dt));
        cam.position.copy(this.pos);
        cam.up.set(fx, 0, fz); cam.lookAt(cx, cy, cz);
        break;
      }
      case 'heli': {
        const tx = cx - fx * view.dist + fz * 8, tz = cz - fz * view.dist - fx * 8;
        this._v.set(tx, Math.max(cy + view.h, ground(tx, tz) + 10), tz);
        if (this.first) this.pos.copy(this._v);
        this.pos.lerp(this._v, 1 - Math.exp(-1.8 * dt));
        cam.position.set(this.pos.x + Math.sin(this.t * 0.7) * 0.4, this.pos.y + Math.sin(this.t * 0.9) * 0.3, this.pos.z);
        cam.up.set(0, 1, 0); cam.lookAt(cx, cy, cz);
        break;
      }
      case 'orbit': {
        const a = this.t * 0.35;
        const tx = cx + Math.sin(a) * view.dist, tz = cz + Math.cos(a) * view.dist;
        this._v.set(tx, Math.max(cy + view.h, ground(tx, tz) + 1), tz);
        if (this.first) this.pos.copy(this._v);
        this.pos.lerp(this._v, 1 - Math.exp(-8 * dt));
        cam.position.copy(this.pos); cam.up.set(0, 1, 0); cam.lookAt(cx, cy + 0.5, cz);
        break;
      }
      case 'tv': {
        if (!st) break;
        const s = car.q.s;
        if (!this.tvNode || s > this.tvNode.s + 22 || s < this.tvNode.s - 160) {
          // next trackside spot ahead of the car
          const ns = s + 45 + Math.random() * 35;
          const p = st.posAt(clamp(ns, 0, st.length), 0);
          const i = st.idxAtS(ns), side = st.k[i] > 0 ? 1 : -1; // outside of the corner
          const off = st.hw + 7 + Math.random() * 6;
          const x = p.x - Math.cos(p.h) * off * side, z = p.z + Math.sin(p.h) * off * side;
          this.tvNode = { s: ns, x, z, y: ground(x, z) + 1.7 + Math.random() * 3 };
        }
        cam.position.set(this.tvNode.x, this.tvNode.y, this.tvNode.z);
        cam.up.set(0, 1, 0); cam.lookAt(cx, cy + 0.4, cz);
        const dist = Math.hypot(cx - this.tvNode.x, cz - this.tvNode.z);
        fov = clamp(2 * Math.atan(5.5 / Math.max(1, dist)) / DEG, 12, 70);
        this.pos.copy(cam.position);
        break;
      }
      case 'cine': {
        this.cineT -= dt;
        if (this.cineT <= 0 || this.first) { this.cineT = 4 + Math.random() * 3; this.cineMode = (this.cineMode + 1) % 3; this.cineSide = Math.random() < 0.5 ? -1 : 1; }
        const rx = -fz, rz = fx;
        let tx, tz, ty;
        if (this.cineMode === 0) { tx = cx + rx * 4.5 * this.cineSide + fx * 1.5; tz = cz + rz * 4.5 * this.cineSide + fz * 1.5; ty = cy - 0.1; }
        else if (this.cineMode === 1) { tx = cx + fx * 8; tz = cz + fz * 8; ty = cy + 0.9; }
        else { tx = cx - fx * 3 + rx * 2.2 * this.cineSide; tz = cz - fz * 3 + rz * 2.2 * this.cineSide; ty = cy + 0.2; }
        ty = Math.max(ty, ground(tx, tz) + 0.35);
        this._v.set(tx, ty, tz);
        if (this.first || this.cineT > 3.9 + 3 - 0.02) this.pos.copy(this._v);
        this.pos.lerp(this._v, 1 - Math.exp(-10 * dt));
        cam.position.copy(this.pos); cam.up.set(0, 1, 0); cam.lookAt(cx, cy + 0.3, cz);
        break;
      }
    }
    if (view.type === 'chase' || view.type === 'mount') fov += this.fovAdd || 0;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = lerp(cam.fov, fov, this.first ? 1 : 1 - Math.exp(-6 * dt)); cam.updateProjectionMatrix(); }
    this.first = false;
  }
}

// ---- 25_gfx_post.js
// ============================================================================
//  Post-processing: HDR scene → bloom → ACES tone map → grade → vignette
// ============================================================================
const WIND = { uTime: { value: 0 } };
// add wind sway to a material (trees, grass). k = strength
function addWind(mat, k, grass) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = WIND.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec2 ip = vec2(0.0);
        #ifdef USE_INSTANCING
          ip = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
        #endif
        float ph = ip.x * 0.21 + ip.y * 0.17;
        float h = max(transformed.y, 0.0);
        float sw = sin(uTime * ${grass ? '2.3' : '1.25'} + ph) * 0.6 + sin(uTime * ${grass ? '3.7' : '2.05'} + ph * 1.9) * 0.3;
        float amt = ${k.toFixed(3)} * ${grass ? 'h * h * 1.6' : 'pow(h, 1.35) * 0.012'};
        transformed.x += sw * amt;
        transformed.z += cos(uTime * 1.6 + ph * 1.3) * amt * 0.5;
      }`);
  };
  mat.customProgramCacheKey = () => 'wind' + k + (grass ? 'g' : 't');
  return mat;
}

class PostFX {
  constructor(renderer) {
    this.r = renderer;
    this.on = false; this.bloomOn = false;
    this.grade = { exposure: 1.05, sat: 1.08, contrast: 1.06, warm: 0.0, vig: 0.28, bloom: 0.32 };
    const quad = new THREE.PlaneGeometry(2, 2);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mesh = new THREE.Mesh(quad, null); this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.mBright = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, thr: { value: 1.0 } }, vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: 'uniform sampler2D t; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr * 1.8, l), 1.0); }' });
    this.mBlur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227;
          c += texture2D(t, vUv + dir * 1.385).rgb * 0.316; c += texture2D(t, vUv - dir * 1.385).rgb * 0.316;
          c += texture2D(t, vUv + dir * 3.231).rgb * 0.07; c += texture2D(t, vUv - dir * 3.231).rgb * 0.07;
          gl_FragColor = vec4(c, 1.0); }` });
    this.mFinal = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, tBloom: { value: null }, exposure: { value: 1 }, bloom: { value: 0 }, sat: { value: 1 }, contrast: { value: 1 }, warm: { value: 0 }, vig: { value: 0.3 }, aspect: { value: 1 } },
      vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D tScene; uniform sampler2D tBloom; uniform float exposure, bloom, sat, contrast, warm, vig, aspect; varying vec2 vUv;
        vec3 rrtFitW(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
        vec3 aces(vec3 c){ const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
          const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
          c *= exposure / 0.6; c = I * c; c = rrtFitW(c); c = O * c; return clamp(c, 0.0, 1.0); }
        vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        void main(){
          vec3 c = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * bloom;
          c = aces(c);
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(vec3(l), c, sat);
          c = (c - 0.5) * contrast + 0.5;
          c *= vec3(1.0 + warm, 1.0 + warm * 0.3, 1.0 - warm);
          vec2 q = (vUv - 0.5) * vec2(aspect, 1.0);
          c *= 1.0 - vig * smoothstep(0.35, 1.05, length(q));
          gl_FragColor = vec4(srgb(clamp(c, 0.0, 1.0)), 1.0);
        }` });
    this.rt = null;
  }
  configure(quality, glow) {
    this.on = (quality !== 'potato' && quality !== 'low') || glow === true;
    this.bloomOn = glow === true || (glow !== false && (quality === 'high' || quality === 'ultra'));
    this.baseSamples = quality === 'ultra' ? 4 : quality === 'high' ? 4 : 2; this.samples = this.baseSamples;
    this.dispose();
    if (this.on) this.resize();
  }
  resize() {
    if (!this.on) return;
    const v = this.r.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(1, v.x), h = Math.max(1, v.y);
    // multisampling on a big picture costs the most memory bandwidth, and the picture is already drawn above screen size there
    const px = w * h, ms = px > 5e6 ? 0 : px > 2.6e6 ? Math.min(this.baseSamples, 2) : this.baseSamples;
    if (this.rt && this.samples !== ms) this.dispose();
    this.samples = ms;
    const type = THREE.HalfFloatType;
    if (!this.rt) {
      this.rt = new THREE.WebGLRenderTarget(w, h, { type, samples: this.samples, depthBuffer: true });
      this.rtA = new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), { type, depthBuffer: false });
      this.rtB = new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), { type, depthBuffer: false });
    } else {
      this.rt.setSize(w, h); this.rtA.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); this.rtB.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    }
    this.mFinal.uniforms.aspect.value = w / h;
    this.qw = Math.ceil(w / 4); this.qh = Math.ceil(h / 4);
  }
  dispose() { for (const k of ['rt', 'rtA', 'rtB']) if (this[k]) { this[k].dispose(); this[k] = null; } }
  pass(mat, target) { this.mesh.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r;
    if (!this.on || !this.rt) { r.setRenderTarget(null); r.render(scene, camera); return; }
    r.setRenderTarget(this.rt); r.render(scene, camera);
    const g = this.grade, F = this.mFinal.uniforms;
    if (this.bloomOn) {
      this.mBright.uniforms.t.value = this.rt.texture; this.pass(this.mBright, this.rtA);
      for (let k = 0; k < 2; k++) {
        this.mBlur.uniforms.t.value = this.rtA.texture; this.mBlur.uniforms.dir.value.set(1 / this.qw, 0); this.pass(this.mBlur, this.rtB);
        this.mBlur.uniforms.t.value = this.rtB.texture; this.mBlur.uniforms.dir.value.set(0, 1 / this.qh); this.pass(this.mBlur, this.rtA);
      }
      F.tBloom.value = this.rtA.texture; F.bloom.value = g.bloom;
    } else { F.tBloom.value = this.rt.texture; F.bloom.value = 0; }
    F.tScene.value = this.rt.texture; F.exposure.value = g.exposure * (this.bright || 1); F.sat.value = g.sat; F.contrast.value = g.contrast; F.warm.value = g.warm; F.vig.value = g.vig;
    this.pass(this.mFinal, null);
  }
}

// ---- 26_gfx_props.js
// ============================================================================
//  World props: buildings, animals, landmarks (vertex-coloured, instanced)
// ============================================================================
function gable(B, w, d, y, pitch, col, over) {
  // ridge along x; roof halves tilted about x
  over = over || 0.35;
  const half = d / 2 + over, len = half / Math.cos(pitch);
  B.add(G_.box(w + over * 2, 0.22, len), col, 0, y + Math.sin(pitch) * len / 2, -half / 2, pitch, 0, 0);
  B.add(G_.box(w + over * 2, 0.22, len), col, 0, y + Math.sin(pitch) * len / 2, half / 2, -pitch, 0, 0);
  // gable ends
  const tri = new THREE.ConeGeometry(half, Math.tan(pitch) * half, 3, 1);
  B.add(tri, col, w / 2 - 0.05, y + Math.tan(pitch) * half / 2, 0, 0, 0, Math.PI / 2, 0.12, 1, 1);
}
function windowsOn(B, w, d, y, col, n) {
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + (k + 0.5) * (w / n);
    B.add(G_.box(0.8, 0.9, 0.08), col, x, y, d / 2 + 0.03);
    B.add(G_.box(0.8, 0.9, 0.08), col, x, y, -d / 2 - 0.03);
  }
}
function legs(B, col, xs, zs, h, y0, r) { for (const x of xs) for (const z of zs) B.add(G_.box(r, h, r), col, x, (y0 || 0) + h / 2, z); }

function buildPropExtra(t, B) {
  switch (t) {
    // ---------------- buildings
    case 'chalet':
      B.add(G_.box(7, 4, 6), '#8f8a84', 0, 0, 0);
      B.add(G_.box(7.1, 2.6, 6.1), '#8a5a35', 0, 3.3, 0);
      windowsOn(B, 7, 6.1, 3.3, '#2a2420', 3);
      B.add(G_.box(7.6, 0.15, 1.2), '#6b4428', 0, 2.3, 3.6);
      gable(B, 7.2, 6.2, 4.6, 0.6, '#e9eef2', 0.6);
      B.add(G_.box(0.5, 1.6, 0.5), '#7a746c', 2, 6.6, 0.6);
      return true;
    case 'redcottage':
      B.add(G_.box(6, 5, 4.6), '#9b2a1f', 0, 0.5, 0);
      for (const x of [-3, 3]) for (const z of [-2.3, 2.3]) B.add(G_.box(0.22, 3, 0.22), '#f2f2ee', x, 1.6, z);
      windowsOn(B, 6, 4.6, 1.7, '#f2f2ee', 2);
      B.add(G_.box(0.9, 1.9, 0.08), '#f2f2ee', 0, 0.95, 2.34);
      gable(B, 6, 4.6, 3.0, 0.68, '#2f3438', 0.45);
      B.add(G_.box(0.5, 1.4, 0.5), '#5a4a40', -1.5, 4.4, -0.5);
      return true;
    case 'adobe':
      B.add(G_.box(6, 5, 5), '#c49a6a', 0, 0.5, 0);
      B.add(G_.box(6.3, 0.35, 5.3), '#b08860', 0, 3.15, 0);
      for (let k = 0; k < 5; k++) B.add(G_.cyl(0.1, 0.1, 0.9, 5), '#6b4a2a', -2.4 + k * 1.2, 2.7, 2.7, Math.PI / 2, 0, 0);
      B.add(G_.box(1.0, 2.0, 0.1), '#5a3a22', 0.8, 1.0, 2.52);
      B.add(G_.box(0.8, 0.8, 0.1), '#2a2a2a', -1.6, 1.8, 2.52);
      return true;
    case 'villa':
      B.add(G_.box(8, 5.2, 6), '#f1ede4', 0, 0.6, 0);
      windowsOn(B, 8, 6, 2.0, '#3d6a8a', 3);
      B.add(new THREE.ConeGeometry(6.3, 2.4, 4), '#c0582c', 0, 4.4, 0, 0, Math.PI / 4, 0, 1, 1, 0.78);
      B.add(G_.box(1.1, 2.1, 0.1), '#7a4a2a', 0, 1.05, 3.02);
      return true;
    case 'hut':
      B.add(G_.cyl(2.4, 2.5, 4.4, 10), '#a87a50', 0, 0.2, 0);
      B.add(G_.cone(3.1, 2.6, 10), '#c8a860', 0, 3.7, 0);
      B.add(G_.box(0.9, 1.7, 0.2), '#3a2a1a', 0, 0.85, 2.35);
      return true;
    case 'chapel':
      B.add(G_.box(4.5, 6, 6.5), '#f4f2ec', 0, 1, 0);
      B.add(G_.cyl(1.7, 1.7, 1.2, 12), '#f4f2ec', 0, 4.6, 0);
      B.add(new THREE.SphereGeometry(1.7, 12, 8, 0, TAU, 0, Math.PI / 2), '#2a5aa8', 0, 5.2, 0);
      B.add(G_.box(0.15, 1.2, 0.15), '#d8c070', 0, 7.4, 0).add(G_.box(0.7, 0.15, 0.15), '#d8c070', 0, 7.6, 0);
      B.add(G_.box(1.2, 2.2, 0.1), '#2a5aa8', 0, 1.1, 3.27);
      return true;
    case 'farmhouse':
      B.add(G_.box(8, 6, 5), '#8a8a80', 0, 1, 0);
      windowsOn(B, 8, 5, 2.3, '#f2efe6', 3);
      gable(B, 8, 5, 4.0, 0.7, '#3a3e44', 0.35);
      B.add(G_.box(0.7, 2.4, 0.7), '#7a7a70', 3.2, 5.8, 0);
      B.add(G_.box(1.0, 2.0, 0.1), '#2f4a3a', -1.5, 1.0, 2.53);
      return true;
    case 'pagoda':
      for (let k = 0; k < 3; k++) {
        const s = 1 - k * 0.22, y = k * 2.6;
        B.add(G_.box(5 * s, 2.2, 5 * s), '#a83228', 0, y + 1.1, 0);
        B.add(new THREE.ConeGeometry(4.6 * s, 1.2, 4), '#2f3a30', 0, y + 2.6, 0, 0, Math.PI / 4, 0, 1, 1, 1);
      }
      B.add(G_.cyl(0.08, 0.12, 2.4, 6), '#c8a840', 0, 9.4, 0);
      return true;
    case 'shed':
      B.add(G_.box(6, 5, 5), '#9aa0a5', 0, 0.5, 0);
      B.add(G_.box(6.6, 0.15, 5.8), '#b4babd', 0, 3.2, 0, 0.12, 0, 0);
      B.add(G_.box(2.2, 2.4, 0.1), '#5a6066', 0, 1.2, 2.52);
      B.add(G_.cyl(1.2, 1.2, 2.4, 12), '#a8aeb2', 4.4, 3.6, 0).add(G_.box(2.2, 2.4, 2.2), '#7a5a3a', 4.4, 1.2, 0);
      return true;
    // ---------------- animals
    case 'reindeer': case 'moose': {
      const big = t === 'moose', c = big ? '#4a3324' : '#7a5a40', s = big ? 1.4 : 1;
      B.add(G_.box(1.5 * s, 0.7 * s, 0.55 * s), c, 0, 1.15 * s, 0);
      legs(B, c, [-0.55 * s, 0.55 * s], [-0.18 * s, 0.18 * s], 0.85 * s, 0, 0.14 * s);
      B.add(G_.box(0.25 * s, 0.7 * s, 0.25 * s), c, 0.75 * s, 1.55 * s, 0, 0, 0, -0.5);
      B.add(G_.box(0.55 * s, 0.25 * s, 0.25 * s), c, 1.05 * s, 1.85 * s, 0);
      if (big) { B.add(G_.box(0.12, 0.45, 0.8), '#c8b898', 0.9 * s, 2.2 * s, 0, 0.3, 0, 0); }
      else { B.add(G_.cyl(0.03, 0.04, 0.7, 4), '#c8b898', 0.95, 2.2, 0.15, 0.3, 0, -0.3).add(G_.cyl(0.03, 0.04, 0.7, 4), '#c8b898', 0.95, 2.2, -0.15, -0.3, 0, -0.3); }
      B.add(G_.box(0.4 * s, 0.25 * s, 0.45 * s), big ? '#3a281c' : '#e8e0d0', -0.6 * s, 1.0 * s, 0);
      return true;
    }
    case 'giraffe':
      B.add(G_.box(1.8, 0.9, 0.75), '#d8a85a', 0, 2.5, 0);
      legs(B, '#c8984a', [-0.65, 0.65], [-0.25, 0.25], 2.1, 0, 0.16);
      B.add(G_.box(0.3, 2.4, 0.3), '#d8a85a', 1.0, 3.8, 0, 0, 0, -0.35);
      B.add(G_.box(0.6, 0.3, 0.3), '#c8984a', 1.55, 5.0, 0);
      for (let k = 0; k < 6; k++) B.add(G_.box(0.32, 0.32, 0.77), '#8a5a2a', -0.6 + k * 0.25, 2.6 + (k % 2) * 0.2, 0);
      return true;
    case 'zebra':
      B.add(G_.box(1.5, 0.7, 0.55), '#f0f0f0', 0, 1.1, 0);
      for (let k = 0; k < 6; k++) B.add(G_.box(0.1, 0.72, 0.57), '#1a1a1a', -0.6 + k * 0.24, 1.1, 0);
      legs(B, '#e0e0e0', [-0.55, 0.55], [-0.17, 0.17], 0.8, 0, 0.13);
      B.add(G_.box(0.25, 0.7, 0.25), '#f0f0f0', 0.75, 1.5, 0, 0, 0, -0.45).add(G_.box(0.55, 0.25, 0.25), '#1a1a1a', 1.05, 1.8, 0);
      return true;
    case 'sheep':
      B.add(G_.ico(0.55, 1), '#f2f0e8', 0, 0.75, 0, 0, 0, 0, 1.35, 0.9, 0.95);
      legs(B, '#222', [-0.35, 0.35], [-0.18, 0.18], 0.45, 0, 0.1);
      B.add(G_.box(0.32, 0.3, 0.26), '#1e1e1e', 0.75, 0.95, 0);
      return true;
    case 'goat':
      B.add(G_.box(1.0, 0.5, 0.4), '#c8b89a', 0, 0.85, 0);
      legs(B, '#a89878', [-0.38, 0.38], [-0.13, 0.13], 0.6, 0, 0.1);
      B.add(G_.box(0.35, 0.3, 0.25), '#c8b89a', 0.6, 1.15, 0).add(G_.cone(0.05, 0.3, 4), '#5a5048', 0.6, 1.4, 0.07, 0, 0, 0.4).add(G_.cone(0.05, 0.3, 4), '#5a5048', 0.6, 1.4, -0.07, 0, 0, 0.4);
      return true;
    case 'kangaroo':
      B.add(G_.ico(0.45, 1), '#a8744a', 0, 1.1, 0, 0, 0, -0.5, 0.8, 1.4, 0.75);
      B.add(G_.box(0.5, 0.5, 0.18), '#9a6a40', -0.1, 0.35, 0.18).add(G_.box(0.5, 0.5, 0.18), '#9a6a40', -0.1, 0.35, -0.18);
      B.add(G_.box(0.12, 0.9, 0.12), '#9a6a40', -0.55, 0.45, 0, 0, 0, 0.9);
      B.add(G_.box(0.32, 0.25, 0.22), '#a8744a', 0.3, 1.75, 0).add(G_.box(0.06, 0.25, 0.08), '#8a5a3a', 0.25, 1.98, 0.07).add(G_.box(0.06, 0.25, 0.08), '#8a5a3a', 0.25, 1.98, -0.07);
      return true;
    // ---------------- landmarks
    case 'torii':
      for (const x of [-4.3, 4.3]) B.add(G_.cyl(0.26, 0.3, 5.4, 10), '#c8322a', x, 2.7, 0);
      B.add(G_.box(10.6, 0.42, 0.7), '#1d1d1d', 0, 5.55, 0).add(G_.box(10.2, 0.3, 0.5), '#c8322a', 0, 5.2, 0);
      B.add(G_.box(9.4, 0.3, 0.35), '#c8322a', 0, 4.35, 0).add(G_.box(0.3, 0.9, 0.3), '#c8322a', 0, 4.8, 0);
      return true;
    case 'lantern':
      B.add(G_.box(0.7, 0.3, 0.7), '#8d8a84', 0, 0.15, 0).add(G_.cyl(0.16, 0.2, 1.0, 8), '#8d8a84', 0, 0.8, 0);
      B.add(G_.box(0.6, 0.5, 0.6), '#e8dcb0', 0, 1.55, 0).add(G_.cone(0.62, 0.45, 4), '#7d7a74', 0, 2.05, 0, 0, Math.PI / 4, 0).add(G_.sph(0.1, 6, 4), '#7d7a74', 0, 2.35, 0);
      return true;
    case 'column':
      B.add(G_.box(1.2, 0.35, 1.2), '#ddd6c6', 0, 0.17, 0).add(G_.cyl(0.42, 0.46, 4.2, 12), '#e8e2d4', 0, 2.45, 0).add(G_.box(1.1, 0.4, 1.1), '#ddd6c6', 0, 4.7, 0);
      return true;
    case 'brokencol':
      B.add(G_.box(1.2, 0.35, 1.2), '#ddd6c6', 0, 0.17, 0).add(G_.cyl(0.42, 0.46, 1.6, 12), '#e8e2d4', 0, 1.15, 0);
      B.add(G_.cyl(0.42, 0.42, 1.8, 12), '#e0dacb', 1.6, 0.42, 0.4, 0, 0.4, Math.PI / 2);
      return true;
    case 'golfflag':
      B.add(G_.cyl(3.2, 3.2, 0.06, 20), '#5fbf45', 0, 0.03, 0);
      B.add(G_.cyl(0.11, 0.11, 0.07, 10), '#111111', 0, 0.05, 0);
      B.add(G_.cyl(0.025, 0.025, 2.3, 5), '#f4f4f4', 0, 1.15, 0);
      B.add(G_.box(0.7, 0.42, 0.03), '#e8202a', 0.36, 2.05, 0);
      return true;
    case 'bunker':
      B.add(G_.cyl(3.0, 3.0, 0.08, 18), '#e6d39a', 0, 0.04, 0, 0, 0, 0, 1.7, 1, 1);
      return true;
    case 'teebox':
      B.add(G_.box(4, 0.12, 6), '#6fcf52', 0, 0.06, 0).add(G_.sph(0.12, 6, 4), '#2050e0', -1, 0.2, 0).add(G_.sph(0.12, 6, 4), '#2050e0', 1, 0.2, 0);
      return true;
    case 'golfball':
      B.add(G_.sph(0.06, 8, 6), '#ffffff', 0, 0.06, 0);
      return true;
  }
  return false;
}

// windmills are animated, so they are individual meshes
function buildWindmill() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const T = new GeoBuilder();
  for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) T.add(G_.box(0.12, 9.4, 0.12), '#8a8f94', x * 0.6, 4.7, z * 0.6, z * 0.06, 0, -x * 0.06);
  for (let k = 1; k < 5; k++) T.add(G_.box(1.8 - k * 0.25, 0.06, 0.06), '#8a8f94', 0, k * 1.9, 0.9 - k * 0.12).add(G_.box(1.8 - k * 0.25, 0.06, 0.06), '#8a8f94', 0, k * 1.9, -0.9 + k * 0.12);
  T.add(G_.box(0.4, 0.4, 0.8), '#6a7074', 0, 9.6, 0).add(G_.box(0.05, 1.2, 1.6), '#c8cdd2', 0, 9.6, -1.4);
  const tower = new THREE.Mesh(T.build(), mat); tower.castShadow = true; g.add(tower);
  const W = new GeoBuilder();
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; W.add(G_.box(0.04, 1.5, 0.28), '#d8dde2', 0, Math.cos(a) * 1.0, Math.sin(a) * 1.0, a, 0, 0); }
  const wheel = new THREE.Mesh(W.build(), mat); wheel.position.set(0, 9.6, 0.6); wheel.rotation.order = 'YXZ'; wheel.rotation.y = Math.PI / 2;
  g.add(wheel);
  g.userData.wheel = wheel;
  return g;
}

// ---- 27_gfx_livery.js
// ============================================================================
//  Liveries (pattern textures) and bolt-on accessories
// ============================================================================
function liveryTexture(pattern, primary, secondary) {
  const key = 'liv' + pattern + primary + secondary;
  if (TEX[key]) return TEX[key];
  const S = 256, c = mkCanvas(S, S), x = c.getContext('2d'), rng = new RNG(hashStr(key));
  x.fillStyle = primary; x.fillRect(0, 0, S, S);
  x.fillStyle = secondary; x.strokeStyle = secondary;
  switch (pattern) {
    case 'stripes': x.fillRect(0, S * 0.36, S, S * 0.09); x.fillRect(0, S * 0.5, S, S * 0.09); break;
    case 'side': x.fillRect(0, S * 0.56, S, S * 0.2); x.fillStyle = shade(secondary, 0.7); x.fillRect(0, S * 0.76, S, S * 0.03); break;
    case 'twotone': x.fillRect(0, S * 0.5, S, S * 0.5); x.fillStyle = '#ffffff'; x.fillRect(0, S * 0.485, S, S * 0.03); break;
    case 'checker': { const q = S / 8; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) x.fillRect(i * q, j * q, q, q); break; }
    case 'flames': {
      const g = x.createLinearGradient(0, S, 0, S * 0.25); g.addColorStop(0, secondary); g.addColorStop(0.6, '#ff9800'); g.addColorStop(1, '#ffeb3b');
      x.fillStyle = g;
      for (let k = 0; k < 7; k++) {
        const bx = k * S / 6 - 10, w = S / 5, h = S * (0.45 + rng.next() * 0.3);
        x.beginPath(); x.moveTo(bx, S); x.bezierCurveTo(bx + w * 0.2, S - h * 0.5, bx - w * 0.3, S - h * 0.7, bx + w * 0.4, S - h);
        x.bezierCurveTo(bx + w * 0.5, S - h * 0.6, bx + w * 1.1, S - h * 0.5, bx + w, S); x.fill();
      }
      break;
    }
    case 'camo': {
      const cols = [secondary, shade(primary, 0.6), shade(secondary, 1.35)];
      for (let k = 0; k < 70; k++) { x.fillStyle = cols[k % 3]; x.beginPath(); x.ellipse(rng.next() * S, rng.next() * S, 10 + rng.next() * 26, 6 + rng.next() * 16, rng.next() * TAU, 0, TAU); x.fill(); }
      break;
    }
    case 'argyle': {
      const q = S / 4;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2 === 0) { x.beginPath(); x.moveTo(i * q + q / 2, j * q); x.lineTo(i * q + q, j * q + q / 2); x.lineTo(i * q + q / 2, j * q + q); x.lineTo(i * q, j * q + q / 2); x.closePath(); x.fill(); }
      x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.setLineDash([6, 5]);
      for (let k = -4; k < 8; k++) { x.beginPath(); x.moveTo(k * q, 0); x.lineTo(k * q + S, S); x.stroke(); x.beginPath(); x.moveTo(k * q + S, 0); x.lineTo(k * q, S); x.stroke(); }
      x.setLineDash([]);
      break;
    }
    case 'plaid': {
      x.globalAlpha = 0.55;
      for (let k = 0; k < 8; k++) { x.fillRect(k * 32 + 4, 0, 12, S); x.fillRect(0, k * 32 + 4, S, 12); }
      x.fillStyle = '#111'; x.globalAlpha = 0.35;
      for (let k = 0; k < 8; k++) { x.fillRect(k * 32 + 22, 0, 3, S); x.fillRect(0, k * 32 + 22, S, 3); }
      x.globalAlpha = 1;
      break;
    }
    case 'lightning': {
      x.beginPath(); x.moveTo(0, S * 0.55); x.lineTo(S * 0.35, S * 0.45); x.lineTo(S * 0.3, S * 0.58); x.lineTo(S * 0.7, S * 0.44); x.lineTo(S * 0.64, S * 0.57); x.lineTo(S, S * 0.47);
      x.lineTo(S, S * 0.6); x.lineTo(S * 0.68, S * 0.7); x.lineTo(S * 0.72, S * 0.6); x.lineTo(S * 0.33, S * 0.72); x.lineTo(S * 0.38, S * 0.62); x.lineTo(0, S * 0.7); x.closePath(); x.fill();
      break;
    }
    case 'dots': {
      x.fillStyle = shade(primary, 0.86);
      for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(i * 22 + (j % 2) * 11 + 6, j * 22 + 6, 6.5, 0, TAU); x.fill(); }
      x.fillStyle = secondary; x.fillRect(0, S * 0.8, S, S * 0.08);
      break;
    }
    case 'tartan': {
      x.globalAlpha = 0.6;
      for (let k = 0; k < 6; k++) { x.fillRect(k * 44, 0, 18, S); x.fillRect(0, k * 44, S, 18); }
      x.globalAlpha = 0.5; x.fillStyle = '#1b5e20';
      for (let k = 0; k < 6; k++) { x.fillRect(k * 44 + 26, 0, 8, S); x.fillRect(0, k * 44 + 26, S, 8); }
      x.globalAlpha = 0.7; x.fillStyle = '#ffffff';
      for (let k = 0; k < 6; k++) { x.fillRect(k * 44 + 38, 0, 2, S); x.fillRect(0, k * 44 + 38, S, 2); }
      x.globalAlpha = 1;
      break;
    }
    case 'hex': {
      x.fillStyle = shade(primary, 0.55); x.fillRect(0, 0, S, S);
      x.strokeStyle = shade(primary, 1.15); x.lineWidth = 1.5;
      const r = 9, h = r * Math.sqrt(3);
      for (let j = -1; j < S / h + 1; j++) for (let i = -1; i < S / (r * 3) + 1; i++) for (const o of [0, 1]) {
        const cx = i * r * 3 + o * r * 1.5, cy = j * h + o * h / 2;
        x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; k ? x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : x.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.stroke();
      }
      x.fillStyle = secondary; x.fillRect(0, S * 0.6, S, S * 0.06);
      break;
    }
    case 'chevrons': {
      for (let k = 0; k < 5; k++) {
        const bx = k * S / 4 - 20;
        x.beginPath(); x.moveTo(bx, S * 0.35); x.lineTo(bx + 34, S * 0.5); x.lineTo(bx, S * 0.65); x.lineTo(bx + 20, S * 0.65); x.lineTo(bx + 54, S * 0.5); x.lineTo(bx + 20, S * 0.35); x.closePath(); x.fill();
      }
      break;
    }
    case 'sunburst': {
      const cols = [secondary, '#ff9800', '#ffd54f'];
      for (let k = 0; k < 3; k++) { x.fillStyle = cols[k]; x.fillRect(0, S * (0.52 + k * 0.09), S, S * 0.06); }
      x.fillStyle = secondary; x.globalAlpha = 0.85; x.beginPath(); x.arc(S * 0.75, S * 0.5, S * 0.16, Math.PI, 0); x.fill(); x.globalAlpha = 1;
      break;
    }
    case 'sponsor': {
      x.fillRect(0, S * 0.18, S, S * 0.06); x.fillRect(0, S * 0.76, S, S * 0.06);
      x.font = 'italic 900 64px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('ROUGH', S / 2, S * 0.42); x.font = 'italic 800 34px "Barlow Condensed", Arial, sans-serif'; x.fillText('DIVOT ENERGY', S / 2, S * 0.62);
      break;
    }
  }
  TEX[key] = canvasTex(c, { aniso: 4 });
  return TEX[key];
}

let addAccessories = function (M, acc, livery) {
  if (!acc) return;
  const v = M.veh, B = M.B, a = v.wb * (1 - v.fw), b = v.wb * v.fw;
  const zf = a + 0.38, zr = -b - 0.45, W = v.dims[1];
  const roof = M.mounts.roof ? M.mounts.roof[1] - 0.32 : v.dims[2];
  const hasRoof = ['cart', 'cart_lifted', 'kei', 'kei_lifted', 'utv_util', 'tractor_loader'].includes(v.model);
  const topY = hasRoof ? roof : Math.max(0.9, v.dims[2] * 0.6);
  if (acc.lights) {
    const y = hasRoof ? roof + 0.1 : 0.85;
    vbox(B, W * 0.7, 0.05, 0.1, 0, y, hasRoof ? 0.4 : zf - 0.15, M.black);
    for (let k = 0; k < 4; k++) vcyl(B, 0.07, 0.07, 0.07, -W * 0.27 + k * W * 0.18, y + 0.09, hasRoof ? 0.46 : zf - 0.08, M.head, Math.PI / 2);
  }
  if (acc.rack) {
    const y = topY + 0.08, z = hasRoof ? -0.2 : zr + 0.25;
    for (const sd of [-1, 1]) vbox(B, 0.04, 0.04, 0.9, sd * W * 0.38, y, z, M.dark);
    vbox(B, W * 0.8, 0.04, 0.04, 0, y, z - 0.4, M.dark); vbox(B, W * 0.8, 0.04, 0.04, 0, y, z + 0.4, M.dark);
    const sp = makeWheel(v.wr[1] * 0.95, v.ww[1]); sp.rotation.z = Math.PI / 2; sp.position.set(-W * 0.1, y + v.ww[1] / 2 + 0.03, z); B.add(sp);
    vbox(B, 0.18, 0.28, 0.12, W * 0.28, y + 0.16, z, stdMat('#2e7d32', 0.6));
  }
  if (acc.bullbar) {
    for (const sd of [-1, 1]) vrod(B, [sd * W * 0.36, 0.25, zf + 0.12], [sd * W * 0.36, 0.95, zf + 0.02], 0.03, M.chrome);
    vrod(B, [-W * 0.36, 0.95, zf + 0.02], [W * 0.36, 0.95, zf + 0.02], 0.03, M.chrome);
    vrod(B, [-W * 0.42, 0.5, zf + 0.12], [W * 0.42, 0.5, zf + 0.12], 0.03, M.chrome);
  }
  if (acc.snorkel) {
    vrod(B, [-W * 0.46, 0.55, zf - 0.35], [-W * 0.48, topY + 0.25, zf - 0.45], 0.045, M.black);
    vbox(B, 0.12, 0.1, 0.16, -W * 0.48, topY + 0.3, zf - 0.4, M.black);
  }
  if (acc.flag) {
    vrod(B, [W * 0.4, 0.7, zr + 0.1], [W * 0.4, 2.6, zr + 0.05], 0.012, MATS.page || stdMat('#f5f5f0'));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshStandardMaterial({ color: '#e8202a', side: THREE.DoubleSide, roughness: 0.8 }));
    f.position.set(W * 0.4, 2.46, zr - 0.15); f.rotation.y = Math.PI / 2; B.add(f); M.extras.flag = f;
  }
  if (acc.wing) {
    const y = Math.max(0.9, v.dims[2] * 0.55);
    for (const sd of [-1, 1]) vbox(B, 0.04, 0.35, 0.18, sd * W * 0.35, y, zr + 0.12, M.dark);
    vbox(B, W * 1.02, 0.04, 0.34, 0, y + 0.2, zr + 0.1, M.sec, 0.12);
    for (const sd of [-1, 1]) vbox(B, 0.03, 0.22, 0.38, sd * W * 0.51, y + 0.2, zr + 0.1, M.sec);
  }
  if (acc.mudflaps && !['cart', 'cart_lifted', 'cart_sport'].includes(v.model)) {
    for (const sd of [-1, 1]) vbox(B, v.ww[1] * 1.1, v.wr[1] * 0.9, 0.02, sd * v.tr / 2, v.wr[1] * 0.6, -b - v.wr[1] - 0.06, M.black);
  }
  if (acc.lightbar) {
    const y = topY + (acc.lights && hasRoof ? 0.22 : 0.1), z = hasRoof ? 0.25 : zf - 0.3;
    const lm = stdMat('#fffbe8', 0.2, 0, { emissive: new THREE.Color('#e8f2ff'), emissiveIntensity: 0.0 });
    vbox(B, W * 0.92, 0.09, 0.1, 0, y, z, M.black);
    vbox(B, W * 0.86, 0.05, 0.02, 0, y, z + 0.055, lm);
    for (const sd of [-1, 1]) vbox(B, 0.04, 0.16, 0.04, sd * W * 0.4, y - 0.1, z, M.black);
    M.extras.lightbar = lm;
  }
  if (acc.beacon) {
    const y = topY + 0.06, z = hasRoof ? -0.25 : zr + 0.3, x = hasRoof ? 0 : -W * 0.3;
    vcyl(B, 0.09, 0.1, 0.05, x, y, z, M.black);
    const bm = new THREE.MeshStandardMaterial({ color: '#ff9800', emissive: new THREE.Color('#ff8a00'), emissiveIntensity: 1.5, transparent: true, opacity: 0.9, roughness: 0.2 });
    const g = new THREE.Group(); g.position.set(x, y + 0.1, z); B.add(g);
    vcyl(g, 0.075, 0.085, 0.14, 0, 0, 0, bm);
    vbox(g, 0.03, 0.1, 0.14, 0, 0, 0.0, stdMat('#ffffff', 0.2, 0.6, { emissive: new THREE.Color('#ffd180'), emissiveIntensity: 2 }));
    M.extras.beacon = g; M.extras.beaconMat = bm;
  }
  if (acc.golfbag) {
    const g = new THREE.Group(); g.position.set(W * 0.28, Math.max(0.55, v.wr[1] * 1.7), zr + 0.3); g.rotation.x = -0.35; B.add(g);
    vcyl(g, 0.14, 0.12, 0.85, 0, 0.42, 0, M.sec);
    vcyl(g, 0.145, 0.145, 0.06, 0, 0.82, 0, M.black);
    for (let k = 0; k < 4; k++) { const ox = (k % 2 - 0.5) * 0.1, oz = (k < 2 ? -0.04 : 0.05); vrod(g, [ox, 0.8, oz], [ox, 1.08 + k * 0.03, oz], 0.012, M.chrome); vbox(g, 0.08, 0.035, 0.04, ox + 0.03, 1.09 + k * 0.03, oz, k ? M.chrome : M.black); }
  }
  if (acc.cooler) {
    const y = Math.max(0.5, v.wr[1] * 1.6), z = zr + 0.32, x = acc.golfbag ? -W * 0.18 : 0;
    vbox(B, 0.5, 0.32, 0.34, x, y, z, stdMat('#1565c0', 0.5));
    vbox(B, 0.52, 0.07, 0.36, x, y + 0.19, z, stdMat('#f5f5f5', 0.4));
    vbox(B, 0.2, 0.04, 0.04, x, y + 0.25, z, M.black);
  }
  if (acc.fenders) {
    for (let w = 0; w < 4; w++) {
      if (v.three && w === 1) continue;
      const front = w < 2, r = front ? v.wr[0] : v.wr[1], ww = front ? v.ww[0] : v.ww[1];
      const sd = w & 1 ? -1 : 1, x = (v.three && front) ? 0 : sd * (v.tr / 2 + ww * 0.12), z = front ? a : -b;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(r * 1.12, 0.035, 4, 12, Math.PI), M.black);
      arc.position.set(x, r, z); arc.rotation.y = Math.PI / 2; arc.scale.set(1, 1, ww * 1.1 / 0.07); B.add(arc);
    }
  }
  if (acc.towhook) {
    const hm = stdMat('#e53935', 0.4, 0.3);
    for (const [z, rz] of [[zf - 0.05, 0], [zr + 0.08, 0]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 5, 12), hm); t.position.set(-W * 0.25, 0.32, z); t.rotation.y = Math.PI / 2 + rz; B.add(t); }
  }
  if (acc.underglow) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(livery.secondary).multiplyScalar(2.2), transparent: true, opacity: 0.85 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.95, v.dims[0] * 0.8), m); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.06, (a - b) / 2); B.add(p);
  }
};

// ---- 28_gfx_vehicles2.js
// ============================================================================
//  Extra vehicle classes: karts, ATVs, side-by-sides, buggies, kei trucks,
//  tuk-tuks, snowmobiles, compact tractors.  Local frame: +z fwd, +x LEFT.
// ============================================================================
function addRider(M, x, y, z, colors, opts) {
  { const g = new THREE.Group(), h = new THREE.Group(); g.position.set(x, y, z); g.add(h); M.B.add(g); if (!M.driverBody) M.driverBody = g; return h; } // no riders
  // astride rider (quads, sleds, tuk-tuk): legs splayed to footpegs
  opts = opts || {};
  const g = new THREE.Group(); g.position.set(x, y, z); M.B.add(g);
  if (!M.driverBody) { M.driverBody = g; M.rider = ['atv', 'sled', 'kart'].includes(M.veh.cls); }
  const suit = stdMat(colors.suit, 0.8), helmet = stdMat(opts.helmet || colors.helmet, 0.3, 0.2), visor = stdMat('#111418', 0.1, 0.6);
  vbox(g, 0.34, 0.14, 0.36, 0, 0, 0, suit);
  for (const sd of [-1, 1]) { vbox(g, 0.13, 0.13, 0.42, sd * 0.2, -0.08, 0.2, suit, 0.5, 0, sd * 0.25); vbox(g, 0.12, 0.38, 0.13, sd * 0.27, -0.3, 0.36, suit, -0.2); }
  vbox(g, 0.36, 0.52, 0.24, 0, 0.32, opts.lean ? 0.06 : 0, suit, opts.lean || -0.05);
  if (opts.arms !== false) for (const sd of [-1, 1]) vbox(g, 0.1, 0.1, 0.48, sd * 0.24, 0.42, 0.28, suit, 0.4);
  const head = new THREE.Group(); head.position.set(0, 0.74, opts.lean ? 0.12 : 0.02); g.add(head);
  vsph(head, 0.155, 0, 0, 0, helmet); vsph(head, 0.12, 0, 0, 0.07, visor, 1.05, 0.55, 0.8);
  vbox(head, 0.32, 0.04, 0.05, 0, 0.06, 0.02, stdMat(colors.stripe || '#ffffff', 0.4));
  return head;
}
function handlebar(M, y, z, w) {
  const h = new THREE.Group(); h.position.set(0, y, z); M.B.add(h);
  vrod(h, [-w / 2, 0.05, -0.05], [w / 2, 0.05, -0.05], 0.022, M.black);
  vrod(h, [0, -0.2, 0.05], [0, 0.05, -0.05], 0.03, M.dark);
  for (const sd of [-1, 1]) vcyl(h, 0.03, 0.03, 0.12, sd * w / 2, 0.05, -0.05, M.black, 0, 0, Math.PI / 2);
  M.handlebar = h;
  return h;
}
function cage(M, pts, r, mat) { for (let i = 0; i < pts.length - 1; i++) vrod(M.B, pts[i], pts[i + 1], r || 0.03, mat || M.dark); }
function stdMounts(M, o) {
  const v = M.veh, a = v.wb * (1 - v.fw), b = v.wb * v.fw;
  setMounts(M, Object.assign({ wheelFL: [v.tr / 2 + 0.35, 0.42, a - 0.5], wheelRR: [-v.tr / 2 - 0.35, 0.48, -b + 0.55], door: [v.dims[1] * 0.62, 0.75, -0.2] }, o));
}

let buildExtraModel = function (M) {
  const v = M.veh, B = M.B, a = v.wb * (1 - v.fw), b = v.wb * v.fw, W = v.dims[1], cc = M.crewColors || { suit: '#123f2a', helmet: '#fff', stripe: '#ffd400' };
  const cc2 = Object.assign({}, cc, { helmet: cc.helmet2 || cc.helmet });
  switch (v.model) {
    // ---------------- go-karts
    case 'kart_sprint': {
      vbox(B, 0.9, 0.04, 1.6, 0, 0.12, (a - b) / 2, M.chrome);
      for (const sd of [-1, 1]) vbox(B, 0.2, 0.14, 0.62, sd * 0.5, 0.18, -0.02, M.paint);
      vbox(B, 0.95, 0.13, 0.3, 0, 0.17, a + 0.28, M.paint, -0.15);
      vbox(B, 0.36, 0.26, 0.06, 0, 0.32, a - 0.05, M.paint, -0.5);
      vbox(B, 0.38, 0.1, 0.42, 0, 0.2, -0.18, M.black); vbox(B, 0.38, 0.4, 0.08, 0, 0.4, -0.4, M.black, -0.35);
      vbox(B, 0.26, 0.3, 0.3, -0.38, 0.3, -0.35, M.dark); vrod(B, [-0.38, 0.3, -0.5], [-0.38, 0.32, -0.95], 0.04, M.chrome);
      vrod(B, [-0.6, 0.14, -b - 0.25], [0.6, 0.14, -b - 0.25], 0.025, M.chrome);
      vrod(B, [0, 0.16, a - 0.2], [0, 0.42, 0.1], 0.02, M.dark);
      addSteeringWheel(M, 0, 0.45, 0.08, -1.0, 0.13);
      { const d = makePerson(cc); d.position.set(0, 0.24, -0.18); d.scale.setScalar(0.95); B.add(d); M.driverHead = d.userData.head; }
      addNumbers(M, 0.6, 0.18, -0.02, 0.18);
      stdMounts(M, { hood: [0, 0.6, a], bumper: [0, 0.2, a + 0.45], cockpit: [0, 0.95, -0.15], codriver: [0.3, 0.95, -0.2], roof: [0, 1.4, -0.3], rearlook: [0, 0.95, -0.3] });
      addWheels(M, {}); return true;
    }
    case 'kart_fun': {
      vbox(B, 1.0, 0.08, 1.9, 0, 0.3, (a - b) / 2, M.dark);
      vbox(B, 1.1, 0.16, 0.45, 0, 0.35, a + 0.2, M.paint, -0.2);
      for (const sd of [-1, 1]) { vbox(B, 0.08, 0.3, 1.1, sd * 0.62, 0.42, -0.05, M.paint); }
      for (const sd of [-1, 1]) vbox(B, 0.4, 0.1, 0.44, sd * 0.24, 0.42, -0.15, M.seat), vbox(B, 0.4, 0.5, 0.08, sd * 0.24, 0.68, -0.38, M.seat, -0.2);
      const cg = [[0.55, 0.36, 0.45], [0.48, 1.3, 0.15], [0.48, 1.3, -0.45], [0.55, 0.36, -0.6]];
      cage(M, cg, 0.03); cage(M, cg.map((p) => [-p[0], p[1], p[2]]), 0.03);
      cage(M, [[0.48, 1.3, 0.15], [-0.48, 1.3, 0.15]], 0.03); cage(M, [[0.48, 1.3, -0.45], [-0.48, 1.3, -0.45]], 0.03);
      vbox(B, 0.5, 0.35, 0.38, 0, 0.55, -b - 0.12, M.dark); vrod(B, [0.2, 0.6, -b - 0.3], [0.25, 0.85, -b - 0.55], 0.04, M.chrome);
      addSteeringWheel(M, 0.24, 0.78, 0.22, -0.9, 0.14);
      addCrew(M, { driver: [0.24, 0.48, -0.15], codriver: [-0.24, 0.48, -0.15] }, cc);
      addNumbers(M, 0.67, 0.45, -0.05, 0.24);
      stdMounts(M, { hood: [0, 0.95, a + 0.1], bumper: [0, 0.35, a + 0.45], cockpit: [0.24, 1.2, -0.12], codriver: [-0.24, 1.2, -0.12], roof: [0, 1.75, -0.2], rearlook: [0, 1.2, -0.5] });
      addWheels(M, {}); return true;
    }
    // ---------------- ATVs
    case 'atv_sport': case 'atv_util': {
      const util = v.model === 'atv_util';
      vbox(B, 0.5, 0.16, 1.3, 0, 0.42, (a - b) / 2, M.dark);
      for (const [z, len] of [[a - 0.02, 0.62], [-b + 0.02, 0.62]]) {
        vbox(B, W * 0.98, 0.06, len, 0, 0.62 + (util ? 0.04 : 0), z, M.paint);
        for (const sd of [-1, 1]) vbox(B, 0.06, 0.2, len, sd * W * 0.47, 0.53, z, M.paint);
      }
      vbox(B, 0.44, 0.24, 0.42, 0, 0.72, 0.28, M.paint, -0.15);                          // tank / hood
      vbox(B, 0.34, 0.14, 0.78, 0, 0.78, -0.25, M.seat);                                 // seat
      for (const sd of [-1, 1]) vcyl(B, 0.055, 0.055, 0.05, sd * 0.2, 0.6, a + 0.3, M.head, Math.PI / 2);
      M.lights.push(new THREE.Vector3(0.2, 0.6, a + 0.32), new THREE.Vector3(-0.2, 0.6, a + 0.32));
      for (const sd of [-1, 1]) vbox(B, 0.22, 0.05, 0.3, sd * 0.32, 0.36, -0.05, M.black);  // footpegs
      handlebar(M, 0.98, 0.35, 0.72);
      if (util) {
        for (const z of [a + 0.05, -b - 0.02]) { const ry = 0.72; for (let k = -2; k <= 2; k++) vrod(B, [k * 0.2, ry, z - 0.3], [k * 0.2, ry, z + 0.3], 0.015, M.dark); vrod(B, [-0.45, ry, z - 0.3], [0.45, ry, z - 0.3], 0.02, M.dark); vrod(B, [-0.45, ry, z + 0.3], [0.45, ry, z + 0.3], 0.02, M.dark); }
        vbox(B, 0.3, 0.14, 0.14, 0, 0.42, a + 0.42, M.dark);                                 // winch
      } else {
        vrod(B, [-0.25, 0.86, -b - 0.25], [0.25, 0.86, -b - 0.25], 0.025, M.chrome);
        vbox(B, 0.5, 0.08, 0.25, 0, 0.5, a + 0.45, M.black);
      }
      M.driverHead = addRider(M, 0, 0.92, -0.12, cc, { lean: 0.15 });
      M.codriverHead = addRider(M, 0, 0.96, -0.55, cc2, { arms: false });
      addNumbers(M, W * 0.5, 0.56, a - 0.02, 0.2);
      stdMounts(M, { hood: [0, 1.2, a], bumper: [0, 0.45, a + 0.5], cockpit: [0, 1.75, -0.05], codriver: [0, 1.8, -0.55], roof: [0, 2.1, -0.4], rearlook: [0, 1.75, -0.2] });
      addWheels(M, {}); return true;
    }
    // ---------------- side-by-sides
    case 'utv_sport': case 'utv_util': {
      const util = v.model === 'utv_util', fy = 0.48;
      vbox(B, W * 0.88, 0.14, 2.6, 0, fy, (a - b) / 2, M.dark);
      vbox(B, W * 0.92, 0.36, 0.85, 0, fy + 0.26, a + 0.1, M.paint, util ? 0 : -0.12);   // hood
      vbox(B, W * 0.9, 0.1, 0.5, 0, fy + 0.52, a - 0.45, M.paint, -0.4);
      for (const sd of [-1, 1]) {
        vbox(B, 0.5, 0.12, 0.5, sd * 0.36, fy + 0.22, -0.2, M.seat); vbox(B, 0.5, 0.62, 0.1, sd * 0.36, fy + 0.52, -0.47, M.seat, -0.15);
        vbox(B, 0.05, 0.3, 1.0, sd * W * 0.47, fy + 0.25, -0.1, M.paint);                 // doors / nets
      }
      const top = fy + 1.25;
      const cg = [[W * 0.45, fy + 0.1, 0.45], [W * 0.42, top, 0.05], [W * 0.42, top, -0.75], [W * 0.45, fy + 0.1, -0.9]];
      cage(M, cg, 0.035); cage(M, cg.map((p) => [-p[0], p[1], p[2]]), 0.035);
      cage(M, [[W * 0.42, top, 0.05], [-W * 0.42, top, 0.05]], 0.035); cage(M, [[W * 0.42, top, -0.75], [-W * 0.42, top, -0.75]], 0.035);
      if (util) {
        vbox(B, W * 0.9, 0.06, 0.9, 0, top + 0.04, -0.35, M.sec);
        vbox(B, W * 0.9, 0.06, 0.95, 0, fy + 0.3, -b - 0.35, M.dark);
        for (const sd of [-1, 1]) vbox(B, 0.05, 0.32, 0.95, sd * W * 0.45, fy + 0.46, -b - 0.35, M.sec);
        vbox(B, W * 0.9, 0.32, 0.05, 0, fy + 0.46, -b - 0.82, M.sec);
        for (const sd of [-1, 1]) vrod(B, [sd * W * 0.4, fy - 0.1, a + 0.55], [sd * W * 0.4, fy + 0.5, a + 0.5], 0.035, M.black);
        vrod(B, [-W * 0.4, fy + 0.5, a + 0.5], [W * 0.4, fy + 0.5, a + 0.5], 0.035, M.black);
      } else {
        vbox(B, W * 0.8, 0.3, 0.7, 0, fy + 0.3, -b - 0.2, M.paint);
        const sp = makeWheel(v.wr[1] * 0.9, v.ww[1]); sp.position.set(0, fy + 0.7, -b - 0.25); sp.rotation.set(0.6, 0, 0); B.add(sp);
        vbox(B, W * 0.7, 0.06, 0.1, 0, top + 0.05, 0.05, M.black);
        for (let k = 0; k < 6; k++) vbox(B, 0.1, 0.07, 0.04, -W * 0.3 + k * W * 0.12, top + 0.06, 0.1, M.head);
        // long-travel shocks
        for (const sd of [-1, 1]) for (const z of [a, -b]) vrod(B, [sd * 0.4, fy + 0.6, z * 0.7], [sd * v.tr / 2 * 0.85, v.wr[0] + 0.05, z], 0.04, MATS.shock || (MATS.shock = stdMat('#ffb300', 0.4, 0.5)));
      }
      for (const sd of [-1, 1]) vcyl(B, 0.07, 0.07, 0.05, sd * 0.45, fy + 0.32, a + 0.53, M.head, Math.PI / 2);
      M.lights.push(new THREE.Vector3(0.45, fy + 0.32, a + 0.55), new THREE.Vector3(-0.45, fy + 0.32, a + 0.55));
      addSteeringWheel(M, 0.36, fy + 0.75, 0.3, -0.95, 0.17);
      addCrew(M, { driver: [0.36, fy + 0.3, -0.22], codriver: [-0.36, fy + 0.3, -0.22] }, cc);
      addNumbers(M, W * 0.49, fy + 0.3, -0.1, 0.32);
      stdMounts(M, { hood: [0, fy + 0.85, a + 0.2], bumper: [0, fy + 0.05, a + 0.6], cockpit: [0.36, fy + 1.02, -0.2], codriver: [-0.36, fy + 1.02, -0.2], roof: [0, top + 0.45, -0.3], rearlook: [0, fy + 1.0, -0.6] });
      addWheels(M, {}); return true;
    }
    // ---------------- dune buggies
    case 'buggy_beach': {
      const fy = 0.42;
      vbox(B, W * 0.86, 0.35, 2.3, 0, fy + 0.12, -0.05, M.paint);                         // tub
      const nose = vcyl(B, W * 0.43, W * 0.43, 0.9, 0, fy + 0.18, a + 0.25, M.paint, Math.PI / 2, 0, 0, 16); nose.scale.set(1, 1, 0.45);
      vbox(B, W * 0.86, 0.08, 0.7, 0, fy + 0.38, a + 0.1, M.paint, -0.18);
      for (const sd of [-1, 1]) { vbox(B, 0.5, 0.1, 0.5, sd * 0.32, fy + 0.32, -0.3, M.seat); vbox(B, 0.48, 0.5, 0.1, sd * 0.32, fy + 0.62, -0.55, M.seat, -0.2); }
      vbox(B, 0.8, 0.45, 0.55, 0, fy + 0.25, -b - 0.25, M.dark);                         // flat-four
      for (const sd of [-1, 1]) vcyl(B, 0.12, 0.12, 0.3, sd * 0.42, fy + 0.25, -b - 0.25, M.chrome, 0, 0, Math.PI / 2);
      vrod(B, [0.15, fy + 0.2, -b - 0.5], [0.2, fy + 0.25, -b - 0.8], 0.04, M.chrome); vrod(B, [-0.15, fy + 0.2, -b - 0.5], [-0.2, fy + 0.25, -b - 0.8], 0.04, M.chrome);
      cage(M, [[W * 0.42, fy + 0.25, -0.65], [W * 0.38, fy + 1.15, -0.62], [-W * 0.38, fy + 1.15, -0.62], [-W * 0.42, fy + 0.25, -0.65]], 0.04, M.chrome);
      const sp = makeWheel(v.wr[0] * 0.95, v.ww[0]); sp.position.set(0, fy + 0.5, a + 0.42); sp.rotation.set(-1.1, 0, Math.PI / 2); B.add(sp);
      for (const sd of [-1, 1]) vcyl(B, 0.08, 0.08, 0.06, sd * 0.4, fy + 0.4, a + 0.5, M.head, Math.PI / 2);
      M.lights.push(new THREE.Vector3(0.4, fy + 0.4, a + 0.55), new THREE.Vector3(-0.4, fy + 0.4, a + 0.55));
      addSteeringWheel(M, 0.32, fy + 0.72, 0.15, -0.95, 0.16);
      addCrew(M, { driver: [0.32, fy + 0.4, -0.32], codriver: [-0.32, fy + 0.4, -0.32] }, cc);
      addNumbers(M, W * 0.44, fy + 0.12, -0.05, 0.3);
      stdMounts(M, { hood: [0, fy + 0.85, a + 0.2], bumper: [0, fy, a + 0.7], cockpit: [0.32, fy + 1.12, -0.3], codriver: [-0.32, fy + 1.12, -0.3], roof: [0, fy + 1.7, -0.6], rearlook: [0, fy + 1.1, -0.7] });
      addWheels(M, {}); return true;
    }
    case 'buggy_rail': {
      const fy = 0.45;
      const L = [[0.35, fy, a + 0.55], [0.55, fy, 0.3], [0.55, fy, -0.9], [0.5, fy + 0.1, -b - 0.6]];
      cage(M, L, 0.04); cage(M, L.map((p) => [-p[0], p[1], p[2]]), 0.04);
      const T = [[0.35, fy + 0.35, a + 0.5], [0.5, fy + 1.25, -0.1], [0.5, fy + 1.25, -0.8], [0.45, fy + 0.5, -b - 0.55]];
      cage(M, T, 0.04); cage(M, T.map((p) => [-p[0], p[1], p[2]]), 0.04);
      for (const z of [a + 0.5, -0.1, -0.8]) vrod(B, [-0.5, z > 0.4 ? fy + 0.35 : fy + 1.25, z], [0.5, z > 0.4 ? fy + 0.35 : fy + 1.25, z], 0.04, M.dark);
      for (let k = 0; k < 4; k++) vrod(B, [L[k][0], L[k][1], L[k][2]], [T[k][0], T[k][1], T[k][2]], 0.035, M.dark);
      vbox(B, W * 0.75, 0.05, 2.4, 0, fy - 0.02, -0.15, M.dark);
      vbox(B, 0.9, 0.25, 0.4, 0, fy + 0.15, a + 0.5, M.paint, -0.3);
      for (const sd of [-1, 1]) { vbox(B, 0.46, 0.1, 0.5, sd * 0.28, fy + 0.15, -0.35, M.seat); vbox(B, 0.44, 0.6, 0.1, sd * 0.28, fy + 0.48, -0.6, M.seat, -0.2); }
      vbox(B, 0.75, 0.5, 0.65, 0, fy + 0.4, -b - 0.15, M.paint);
      for (const sd of [-1, 1]) vrod(B, [sd * 0.22, fy + 0.6, -b - 0.45], [sd * 0.28, fy + 0.95, -b - 0.75], 0.045, M.chrome);
      vbox(B, 0.8, 0.04, 0.3, 0, fy + 1.3, -0.45, M.sec);
      addSteeringWheel(M, 0.28, fy + 0.62, 0.15, -0.95, 0.16);
      addCrew(M, { driver: [0.28, fy + 0.25, -0.38], codriver: [-0.28, fy + 0.25, -0.38] }, cc);
      addNumbers(M, 0.56, fy + 0.4, -0.3, 0.3);
      stdMounts(M, { hood: [0, fy + 0.8, a + 0.3], bumper: [0, fy, a + 0.75], cockpit: [0.28, fy + 0.98, -0.35], codriver: [-0.28, fy + 0.98, -0.35], roof: [0, fy + 1.8, -0.45], rearlook: [0, fy + 1.0, -0.7] });
      addWheels(M, {}); return true;
    }
    // ---------------- kei mini trucks (right-hand drive)
    case 'kei': case 'kei_lifted': {
      const lift = v.model === 'kei_lifted' ? 0.26 : 0, fy = 0.42 + lift;
      vbox(B, W * 0.9, 0.16, 3.0, 0, fy, (a - b) / 2 - 0.05, M.dark);
      const cz = a - 0.15;
      vbox(B, W, 1.05, 1.15, 0, fy + 0.6, cz + 0.1, M.paint);                               // cab
      vbox(B, W * 0.98, 0.05, 1.2, 0, fy + 1.14, cz + 0.08, M.paint);
      const win = MATS.win || (MATS.win = stdMat('#1c2a33', 0.08, 0.6));
      vplane(B, W * 0.86, 0.5, 0, fy + 0.86, cz + 0.69, win, 0, -0.05);
      for (const sd of [-1, 1]) vplane(B, 0.8, 0.42, sd * (W / 2 + 0.006), fy + 0.86, cz + 0.12, win, sd * Math.PI / 2);
      vbox(B, W * 0.9, 0.2, 0.06, 0, fy + 0.28, cz + 0.68, M.black);                         // grille
      for (const sd of [-1, 1]) vbox(B, 0.24, 0.14, 0.04, sd * W * 0.36, fy + 0.42, cz + 0.68, M.head);
      M.lights.push(new THREE.Vector3(W * 0.36, fy + 0.42, cz + 0.7), new THREE.Vector3(-W * 0.36, fy + 0.42, cz + 0.7));
      vbox(B, W * 0.98, 0.08, 1.6, 0, fy + 0.2, -b + 0.05, M.dark);                          // bed floor
      for (const sd of [-1, 1]) vbox(B, 0.05, 0.32, 1.6, sd * W * 0.48, fy + 0.4, -b + 0.05, M.sec);
      vbox(B, W * 0.98, 0.32, 0.05, 0, fy + 0.4, -b - 0.75, M.sec);
      vbox(B, W * 0.98, 0.5, 0.06, 0, fy + 0.5, cz - 0.5, M.dark);                           // headboard
      for (const sd of [-1, 1]) vbox(B, 0.16, 0.1, 0.04, sd * W * 0.4, fy + 0.3, -b - 0.78, M.tail);
      addSteeringWheel(M, -0.3, fy + 0.68, cz + 0.36, -1.05, 0.15);
      addCrew(M, { driver: [-0.3, fy + 0.3, cz - 0.05], codriver: [0.3, fy + 0.3, cz - 0.05] }, cc);
      addNumbers(M, W * 0.505, fy + 0.6, cz + 0.1, 0.34);
      if (lift) {
        vbox(B, W * 0.8, 0.08, 0.12, 0, fy + 1.24, cz + 0.4, M.black);
        for (let k = 0; k < 5; k++) vbox(B, 0.12, 0.08, 0.04, -W * 0.3 + k * W * 0.15, fy + 1.26, cz + 0.47, M.head);
        for (const sd of [-1, 1]) vrod(B, [sd * W * 0.42, fy - 0.05, cz + 0.85], [sd * W * 0.42, fy + 0.45, cz + 0.8], 0.035, M.black);
        vrod(B, [-W * 0.42, fy + 0.45, cz + 0.8], [W * 0.42, fy + 0.45, cz + 0.8], 0.035, M.black);
      }
      stdMounts(M, { hood: [0, fy + 1.0, cz + 0.62], bumper: [0, fy + 0.1, cz + 0.8], cockpit: [-0.3, fy + 0.98, cz], codriver: [0.3, fy + 0.98, cz], roof: [0, fy + 1.6, cz], rearlook: [0, fy + 1.0, cz - 0.3] });
      addWheels(M, { mudflaps: true }); return true;
    }
    // ---------------- tuk-tuks (three wheels)
    case 'tuk': case 'tuk_sport': {
      const sport = v.model === 'tuk_sport', fy = 0.36;
      vbox(B, W * 0.86, 0.12, 2.3, 0, fy, -0.15, M.dark);
      vbox(B, 0.5, 0.75, 0.4, 0, fy + 0.4, a - 0.15, M.paint, -0.15);                       // front cowl
      vbox(B, 0.45, 0.06, 0.5, 0, fy + 0.07, a - 0.25, M.dark);
      vbox(B, W * 0.86, 0.5, 1.2, 0, fy + 0.3, -0.75, M.paint);                              // rear body
      vbox(B, W * 0.8, 0.12, 0.5, 0, fy + 0.6, -0.8, M.seat); vbox(B, W * 0.8, 0.5, 0.1, 0, fy + 0.9, -1.1, M.seat, -0.1);
      vbox(B, 0.36, 0.1, 0.38, 0, fy + 0.62, 0.1, M.seat);
      if (!sport) {
        vbox(B, W * 0.92, 0.06, 2.1, 0, fy + 1.55, -0.45, M.sec);                              // canopy
        for (const [x, z] of [[1, 0.5], [-1, 0.5], [1, -1.4], [-1, -1.4]]) vrod(B, [x * W * 0.44, fy + 0.5, z], [x * W * 0.44, fy + 1.53, z], 0.025, M.dark);
        vplane(B, W * 0.7, 0.5, 0, fy + 1.15, 0.48, M.glass, 0, -0.1).material.side = THREE.DoubleSide;
      } else {
        cage(M, [[W * 0.42, fy + 0.5, -0.45], [W * 0.38, fy + 1.3, -0.45], [-W * 0.38, fy + 1.3, -0.45], [-W * 0.42, fy + 0.5, -0.45]], 0.035, M.chrome);
        vbox(B, W * 0.95, 0.05, 0.3, 0, fy + 0.95, -1.42, M.sec, 0.1);
      }
      vcyl(B, 0.08, 0.08, 0.06, 0, fy + 0.72, a + 0.06, M.head, Math.PI / 2);
      M.lights.push(new THREE.Vector3(0, fy + 0.72, a + 0.1));
      handlebar(M, fy + 0.86, a - 0.38, 0.62);
      M.driverHead = addRider(M, 0, fy + 0.72, 0.08, cc, { lean: 0.05 });
      { const c = makePerson(cc2); c.position.set(0.25, fy + 0.66, -0.85); B.add(c); M.codriverHead = c.userData.head; vbox(c, 0.22, 0.02, 0.16, 0, 0.42, 0.26, MATS.page || (MATS.page = stdMat('#f5f5f0', 0.9)), -0.5); }
      addNumbers(M, W * 0.44, fy + 0.3, -0.75, 0.3);
      stdMounts(M, { hood: [0, fy + 1.2, a - 0.1], bumper: [0, fy + 0.15, a + 0.3], cockpit: [0, fy + 1.45, 0.05], codriver: [0.25, fy + 1.4, -0.85], roof: [0, fy + 2.1, -0.4], rearlook: [0, fy + 1.4, -0.4] });
      addWheels(M, { three: true });
      // front fork steers with the wheel
      const fw = M.wheels[0]; vrod(fw.pivot, [0.12, 0, 0], [0.08, 0.55, -0.2], 0.025, M.dark); vrod(fw.pivot, [-0.12, 0, 0], [-0.08, 0.55, -0.2], 0.025, M.dark);
      vbox(fw.pivot, 0.2, 0.05, 0.45, 0, fw.r + 0.04, 0, M.paint);
      return true;
    }
    // ---------------- snowmobiles: skis + track
    case 'sled_trail': case 'sled_mtn': {
      const mtn = v.model === 'sled_mtn', fy = 0.28;
      vbox(B, 0.7, 0.18, 2.3, 0, fy, -0.35, M.dark);                                         // tunnel
      vbox(B, 0.9, 0.42, 1.0, 0, fy + 0.3, a - 0.15, M.paint, -0.12);                         // hood
      vbox(B, 0.7, 0.18, 0.4, 0, fy + 0.05, a + 0.35, M.paint, 0.5);
      const ws = vplane(B, 0.7, 0.45, 0, fy + 0.72, a - 0.55, M.glass, 0, -0.6); ws.material.side = THREE.DoubleSide;
      vbox(B, 0.4, 0.16, 1.3, 0, fy + 0.48, -0.7, M.seat);
      const trackL = mtn ? 2.6 : 2.1;
      const tr = vbox(B, 0.45, 0.32, trackL, 0, 0.2, -0.45 - (mtn ? 0.25 : 0), M.black);
      for (let k = 0; k < 14; k++) vbox(B, 0.47, 0.05, 0.06, 0, 0.04, -0.45 - trackL / 2 + (k + 0.5) * trackL / 14, M.black);
      vbox(B, 0.5, 0.06, 0.4, 0, fy + 0.25, -b - 0.9 - (mtn ? 0.3 : 0), M.paint);            // flap
      for (const sd of [-1, 1]) vcyl(B, 0.06, 0.06, 0.04, sd * 0.18, fy + 0.3, a + 0.36, M.head, Math.PI / 2 - 0.5);
      M.lights.push(new THREE.Vector3(0.18, fy + 0.3, a + 0.4), new THREE.Vector3(-0.18, fy + 0.3, a + 0.4));
      handlebar(M, fy + 0.82, a - 0.78, 0.7);
      M.driverHead = addRider(M, 0, fy + 0.62, -0.45, cc, { lean: 0.2 });
      M.codriverHead = addRider(M, 0, fy + 0.66, -1.0, cc2, { arms: false });
      addNumbers(M, 0.455, fy + 0.3, a - 0.2, 0.26);
      stdMounts(M, { hood: [0, fy + 1.15, a - 0.4], bumper: [0, fy + 0.2, a + 0.5], cockpit: [0, fy + 1.45, -0.4], codriver: [0, fy + 1.5, -1.0], roof: [0, fy + 2.0, -0.8], rearlook: [0, fy + 1.45, -0.6], wheelFL: [0.75, 0.42, a - 0.4], wheelRR: [-0.7, 0.45, -b] });
      addWheels(M, { noWheels: true });
      for (let k = 0; k < 2; k++) {
        const pv = M.wheels[k].pivot;
        vbox(pv, 0.16, 0.04, 1.1, 0, -M.wheels[k].r + 0.03, 0.1, M.black);
        vbox(pv, 0.16, 0.04, 0.3, 0, -M.wheels[k].r + 0.12, 0.7, M.black, -0.6);
        vrod(pv, [0, -M.wheels[k].r + 0.05, 0.1], [0, 0.18, 0], 0.03, MATS.shock || (MATS.shock = stdMat('#ffb300', 0.4, 0.5)));
      }
      return true;
    }
    // ---------------- compact tractors
    case 'tractor': case 'tractor_loader': {
      const loader = v.model === 'tractor_loader', fy = 0.55;
      vbox(B, 0.55, 0.3, 2.0, 0, fy, (a - b) / 2, M.dark);
      vbox(B, 0.62, 0.62, 1.15, 0, fy + 0.38, a - 0.05, M.paint);                             // hood
      vbox(B, 0.55, 0.5, 0.05, 0, fy + 0.4, a + 0.53, M.black);
      for (const sd of [-1, 1]) vcyl(B, 0.06, 0.06, 0.04, sd * 0.2, fy + 0.62, a + 0.55, M.head, Math.PI / 2);
      M.lights.push(new THREE.Vector3(0.2, fy + 0.62, a + 0.58), new THREE.Vector3(-0.2, fy + 0.62, a + 0.58));
      vcyl(B, 0.05, 0.05, 0.9, -0.2, fy + 1.05, a - 0.35, M.black);                            // exhaust stack
      for (const sd of [-1, 1]) {
        vbox(B, 0.45, 0.06, 1.05, sd * v.tr / 2, v.wr[1] * 2 + 0.06, -b + 0.05, M.paint);        // rear fenders
        vbox(B, 0.06, 0.5, 0.9, sd * (v.tr / 2 - 0.22), v.wr[1] * 1.6, -b + 0.05, M.paint);
      }
      vbox(B, 0.9, 0.1, 0.8, 0, fy + 0.42, -b + 0.15, M.dark);                                 // platform
      vbox(B, 0.5, 0.12, 0.45, 0, fy + 0.65, -b + 0.05, M.seat); vbox(B, 0.5, 0.45, 0.1, 0, fy + 0.92, -b - 0.2, M.seat, -0.15);
      vrod(B, [0, fy + 0.55, a - 0.65], [0, fy + 0.95, -0.05], 0.03, M.black);
      addSteeringWheel(M, 0, fy + 0.98, -0.1, -0.7, 0.17);
      if (loader) {
        const cab = [[0.5, fy + 0.45, 0.15], [0.5, fy + 1.85, 0.05], [0.5, fy + 1.85, -b - 0.45], [0.5, fy + 0.45, -b - 0.45]];
        cage(M, cab, 0.04, M.black); cage(M, cab.map((p) => [-p[0], p[1], p[2]]), 0.04, M.black);
        vbox(B, 1.1, 0.08, b + 0.65, 0, fy + 1.88, -b / 2 - 0.2, M.paint);
        for (const [x, z, ry] of [[0, 0.1, 0], [0.5, -b / 2 - 0.2, Math.PI / 2], [-0.5, -b / 2 - 0.2, -Math.PI / 2]]) { const p = vplane(B, x ? b + 0.5 : 0.95, 1.3, x, fy + 1.15, z, M.glass, ry); p.material.side = THREE.DoubleSide; }
        for (const sd of [-1, 1]) vrod(B, [sd * 0.42, fy + 1.1, -0.1], [sd * 0.42, fy + 0.35, a + 0.95], 0.06, M.sec);
        vbox(B, 1.45, 0.45, 0.35, 0, fy + 0.25, a + 1.08, M.sec, -0.25);                         // bucket
        vbox(B, 1.45, 0.05, 0.45, 0, fy + 0.03, a + 1.12, M.chrome);
      } else {
        const rops = [[0.45, fy + 0.45, -b - 0.35], [0.45, fy + 1.75, -b - 0.35], [-0.45, fy + 1.75, -b - 0.35], [-0.45, fy + 0.45, -b - 0.35]];
        cage(M, rops, 0.05, M.black);
        vbox(B, 0.06, 0.06, 0.06, 0, fy + 1.8, -b - 0.35, M.tail);
        for (const sd of [-1, 1]) vrod(B, [sd * 0.25, fy, -b - 0.4], [sd * 0.3, fy - 0.15, -b - 0.85], 0.04, M.dark);
      }
      vbox(B, 0.55, 0.05, 0.3, 0, fy + 0.05, -b - 0.65, M.dark);                                // drawbar step
      addCrew(M, { driver: [0, fy + 0.72, -b + 0.05], codriver: [0, fy + 0.08, -b - 0.65], codriverStanding: true }, cc);
      addNumbers(M, 0.315, fy + 0.38, a - 0.05, 0.3);
      stdMounts(M, { hood: [0, fy + 1.0, a + 0.3], bumper: [0, fy, a + (loader ? 1.35 : 0.6)], cockpit: [0, fy + 1.45, -b + 0.08], codriver: [0, fy + 1.6, -b - 0.65], roof: [0, fy + 2.4, -b], rearlook: [0, fy + 1.45, -b - 0.1], wheelFL: [0.95, 0.5, a - 0.6], wheelRR: [-1.05, 0.7, -b + 0.8] });
      addWheels(M, {}); return true;
    }
  }
  return false;
};

// ---- 29_gfx_look.js
// ============================================================================
//  Living vehicle looks: dirt and wet build-up, scuffs, brake lights, beams,
//  beacons and light bars. Called once per frame after poseVehicle.
// ============================================================================
const DIRT_RATE = [0.05, 1.0, 0.6, 0.1, 2.2, 0.9, 0.5, 1.2, 0.7, 0];   // by surface
const _dc = new THREE.Color(), _tc = new THREE.Color();
function ensureBeams(M) {
  if (M.beams) return M.beams;
  const v = M.veh, hood = M.mounts.hood || [0, v.dims[2] * 0.5, v.dims[0] * 0.3];
  const geo = new THREE.CylinderGeometry(4, 0.3, 18, 20, 1, true);
  geo.translate(0, 9, 0);                       // narrow end at the lamp
  // soft volumetric fake: fades along the beam and towards the silhouette edges
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color('#fff2d2') } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ float along = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6); float facing = abs(dot(normalize(vN), normalize(-vP))); float k = along * facing * facing * uOpacity; gl_FragColor = vec4(uColor * k, 1.0); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(0, Math.min(hood[1], 1.2), (v.dims[0] * 0.5) - 0.1);
  m.rotation.x = Math.PI / 2 + 0.06;             // +y (cone axis) → forward, tipped slightly down
  m.renderOrder = 5; m.frustumCulled = false;
  M.body.add(m); M.beams = m;
  return m;
}
function updateVehicleLook(M, car, dt, env) {
  if (!M || !car) return;
  env = env || {};
  const D = car.damage, speed = car.speed;
  if (!env.paused) {
    // dirt from the surface under the rear wheels; water washes it off
    const s = car.wheelSurf[2], S = SURFACES[s];
    if (car.N > 0 && speed > 2) {
      const r = DIRT_RATE[s] * (car.offRoad > 0.3 ? 1.5 : 1);
      if (r > 0) {
        M.dirt = Math.min(1, M.dirt + dt * r * speed * 0.0005);
        _dc.set(S.dust); M.dirtCol.lerp(_dc, Math.min(1, dt * 0.25 * r));
      }
    }
    if (car.inWater > 0 && speed > 1.5) { M.dirt = Math.max(0, M.dirt - dt * 0.35); M.wet = 1; }
    if (env.weather === 'rain') { M.wet = Math.max(M.wet, 0.75); M.dirt = Math.max(0, M.dirt - dt * 0.002); }
    M.wet = Math.max(0, M.wet - dt * 0.04);
  }
  // paint: dirt tint, scuffs from body damage, wet shine
  const b = M.base, d = M.dirt * 0.62, scuff = D.body;
  M.paint.color.copy(b.paint).lerp(M.dirtCol, d).multiplyScalar(1 - scuff * 0.28);
  M.paint.roughness = clamp(lerp(b.rough, 0.95, Math.max(M.dirt * 0.85, scuff * 0.7)) * (1 - 0.45 * M.wet), 0.04, 1);
  if (M.paint.clearcoat != null && b.cc) M.paint.clearcoat = b.cc * (1 - M.dirt * 0.75) * (1 - scuff * 0.5) + M.wet * 0.2;
  M.sec.color.copy(b.sec).lerp(M.dirtCol, d * 0.8).multiplyScalar(1 - scuff * 0.2);
  M.sec.roughness = clamp(lerp(b.secRough, 0.95, M.dirt * 0.8) * (1 - 0.4 * M.wet), 0.05, 1);
  // tyres caked in whatever you've driven through
  M.tireMat.color.copy(b.tire).lerp(M.dirtCol, Math.min(0.7, M.dirt * 1.1 + 0.08));
  // brake lights
  const lit = M.lightsOn ? 1.5 : 0.35;
  M.tail.emissiveIntensity = lit + (car.brakeLight || 0) * 4;
  // headlight beams: visible at night, stronger in fog and rain
  if (M.lightsOn) {
    const bm = ensureBeams(M);
    bm.visible = true;
    bm.material.uniforms.uOpacity.value = (env.fog ? 0.5 : 0.22) * (M.extras.lightbar ? 1.4 : 1);
  } else if (M.beams) M.beams.visible = false;
  if (M.extras.lightbar) M.extras.lightbar.emissiveIntensity = M.lightsOn ? 4 : 0.15;
  if (M.extras.beacon) {
    M.extras.beacon.rotation.y += dt * 9;
    M.extras.beaconMat.emissiveIntensity = 1 + Math.max(0, Math.sin(M.extras.beacon.rotation.y)) * 2.5;
  }
}

// ---- 30_audio.js
// ============================================================================
//  Audio: synthesised engines, tyres, surface rumble, wind, impacts, horns, UI
// ============================================================================
// lp = low-pass range in Hz. Kept low so no engine turns into a whine at full throttle.
const ENGINE_SOUND = {
  electric: { f0: 55, f1: 205, wave: 'electric', dist: 0, lp: [260, 620], putt: 0, gears: 1, vol: 0.34 },
  single:   { f0: 26, f1: 95, wave: 'combust', dist: 0.3, lp: [280, 900], putt: 0.55, gears: 0, vol: 0.4 },
  vtwin:    { f0: 30, f1: 108, wave: 'combust', dist: 0.26, lp: [300, 950], putt: 0.4, gears: 0, vol: 0.38 },
  kart2:    { f0: 48, f1: 158, wave: 'combust', dist: 0.3, lp: [380, 1250], putt: 0.15, gears: 1, vol: 0.32 },
  twin:     { f0: 34, f1: 118, wave: 'combust', dist: 0.28, lp: [300, 1000], putt: 0.3, gears: 0, vol: 0.38 },
  flat4:    { f0: 30, f1: 104, wave: 'combust', dist: 0.24, lp: [280, 900], putt: 0.35, gears: 4, vol: 0.4 },
  kei3:     { f0: 36, f1: 120, wave: 'combust', dist: 0.22, lp: [300, 1000], putt: 0.25, gears: 5, vol: 0.36 },
  tuk2:     { f0: 30, f1: 100, wave: 'combust', dist: 0.32, lp: [300, 950], putt: 0.6, gears: 4, vol: 0.4 },
  sled2:    { f0: 44, f1: 145, wave: 'combust', dist: 0.3, lp: [360, 1150], putt: 0.2, gears: 0, vol: 0.34 },
  diesel:   { f0: 18, f1: 60, wave: 'combust', dist: 0.3, lp: [200, 700], putt: 0.7, gears: 0, vol: 0.44 },
};
// each kind of sound has its own volume in Settings
const SOUND_BUSES = ['engine', 'road', 'ambient', 'effects', 'menu'];

class AudioFX {
  constructor(game) { this.g = game; this.ctx = null; this.eng = null; this.vol = 0.8; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.master = c.createGain(); this.master.gain.value = this.vol;
    this.master.connect(this.comp); this.comp.connect(c.destination);
    this.bus = {}; for (const k of SOUND_BUSES) { const g = this.bus[k] = c.createGain(); g.gain.value = this.busLevel(k); g.connect(this.master); }
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.shaper = (amt) => { const ws = c.createWaveShaper(), n = 1024, cur = new Float32Array(n); const k = amt * 60 + 1; for (let i = 0; i < n; i++) { const x = (i / n) * 2 - 1; cur[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); } ws.curve = cur; return ws; };
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  busLevel(k) { const v = this.g.settings['vol_' + k]; return this.hushed && k !== 'menu' && k !== this.loud ? 0 : v == null ? 0.8 : v; }
  applyMix() { if (!this.ctx) return; const t = this.ctx.currentTime; for (const k of SOUND_BUSES) this.bus[k].gain.setTargetAtTime(this.busLevel(k), t, 0.03); }
  // paused: the stage goes silent but the menus can still click, and Settings can play samples
  suspend(on) { this.stopPreview(); this.hushed = !!on; this.applyMix(); }
  // let the player hear a volume as they change it: the engine and tires get a short rev
  preview(kind, type) {
    this.init(); if (!this.ctx || kind === 'menu') return;
    this.stopPreview();
    if (kind === 'effects') { this.loud = kind; this.applyMix(); this.hit(9); this._pv = setTimeout(() => this.stopPreview(), 700); return; }
    const was = this.hushed; if (!this.eng) { this.startEngine(type); this._pvOwn = true; } this._pvWas = was; this._pvOn = true; this.hushed = true; this.loud = kind; this.applyMix();
    const car = { u: 0, P: { vTop: 24 }, rpm: 0, thr: 0, misT: 0, shiftT: 0, damage: { engine: 0, body: 0, susp: 0, tires: [] }, wheelSurf: [SURF.GRAVEL, SURF.GRAVEL, SURF.GRAVEL, SURF.GRAVEL], skid: 0, spin: 0, N: 1, offRoad: 0, inWater: 0, boost: 0 };
    let n = 0; this._pv = setInterval(() => { n += 0.05; const k = n < 1.6 ? n / 1.6 : Math.max(0, 1 - (n - 1.6) / 0.7); car.u = k * 22; car.rpm = 0.15 + k * 0.85; car.thr = n < 1.6 ? 1 : 0; this.updateEngine(car, kind === 'ambient' ? 1 : 0, 0.05); if (n > 2.3) this.stopPreview(); }, 50);
  }
  stopPreview() {
    if (!this._pv) return; clearInterval(this._pv); clearTimeout(this._pv); this._pv = 0; this.loud = null;
    if (this._pvOn) { this._pvOn = false; this.hushed = this._pvWas; } if (this._pvOwn) { this._pvOwn = false; this.stopEngine(); }
    this.applyMix();
  }
  noiseSrc() { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopStart = Math.random(); return s; }

  // ---- engine + continuous layers ------------------------------------------------
  startEngine(type) {
    this.stopPreview(); this.stopEngine(); this.hushed = false; this.applyMix();
    if (!this.ctx) return;
    const c = this.ctx, T = ENGINE_SOUND[type] || ENGINE_SOUND.single, e = { T };
    e.out = c.createGain(); e.out.gain.value = 0; e.out.connect(this.bus.engine);
    e.lp = c.createBiquadFilter(); e.lp.type = 'lowpass'; e.lp.frequency.value = T.lp[0]; e.lp.Q.value = 0.5;
    e.amp = c.createGain(); e.amp.gain.value = 0.6;
    if (T.wave === 'electric') {
      e.o1 = c.createOscillator(); e.o1.type = 'sawtooth';
      e.o2 = c.createOscillator(); e.o2.type = 'sine';
      const g1 = c.createGain(); g1.gain.value = 0.3; const g2 = c.createGain(); g2.gain.value = 0.7;
      e.o1.connect(g1); e.o2.connect(g2); g1.connect(e.lp); g2.connect(e.lp);
      e.o3 = c.createOscillator(); e.o3.type = 'triangle'; const g3 = c.createGain(); g3.gain.value = 0.5; e.o3.detune.value = 9; e.o3.connect(g3); g3.connect(e.lp);
    } else {
      e.o1 = c.createOscillator(); e.o1.type = 'sawtooth';
      e.o2 = c.createOscillator(); e.o2.type = 'triangle';
      const g1 = c.createGain(); g1.gain.value = 0.5; const g2 = c.createGain(); g2.gain.value = 0.3;
      const ws = this.shaper(T.dist);
      e.o1.connect(g1); e.o2.connect(g2); g1.connect(ws); g2.connect(ws); ws.connect(e.lp);
      // putt-putt: tremolo at firing rate
      e.lfo = c.createOscillator(); e.lfo.type = 'square';
      e.lfoG = c.createGain(); e.lfoG.gain.value = T.putt * 0.45;
      e.lfo.connect(e.lfoG); e.lfoG.connect(e.amp.gain);
      e.lfo.start();
    }
    e.lp.connect(e.amp); e.amp.connect(e.out);
    e.o1.start(); e.o2.start(); if (e.o3) e.o3.start();
    // skid / rumble / wind / crowd from noise
    const mk = (type, f, q, bus) => { const s = this.noiseSrc(), fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.bus[bus || 'road']); s.start(); return { s, fl, g }; };
    e.skid = mk('bandpass', 900, 1); e.rum = mk('lowpass', 260, 0.7); e.wind = mk('bandpass', 700, 0.5); e.crowd = mk('bandpass', 1000, 0.8, 'ambient'); e.water = mk('highpass', 1600, 0.5);
    e.rattle = mk('bandpass', 1200, 1.5);
    // turbo: a breathy rush of air
    e.tw = c.createOscillator(); e.tw.type = 'sine'; e.twG = c.createGain(); e.twG.gain.value = 0; e.tw.connect(e.twG); e.twG.connect(this.bus.engine); e.tw.start();
    e.gearT = 0; e.lastG = 0;
    this.eng = e;
  }
  stopEngine() {
    const e = this.eng; this.eng = null;
    if (this.hushed) { this.hushed = false; this.applyMix(); } // leaving a paused stage
    if (!e || !this.ctx) return;
    const t = this.ctx.currentTime;
    try { e.out.gain.setTargetAtTime(0, t, 0.05); } catch (er) {}
    setTimeout(() => { for (const k of ['o1', 'o2', 'o3', 'lfo']) if (e[k]) try { e[k].stop(); } catch (er) {} for (const k of ['skid', 'rum', 'wind', 'crowd', 'water', 'rattle']) try { e[k].s.stop(); } catch (er) {} try { e.tw.stop(); } catch (er) {} try { e.out.disconnect(); } catch (er) {} }, 250);
  }
  updateEngine(car, crowdNear, dt) {
    const e = this.eng; if (!e || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, T = e.T, P = car.P;
    const spd = Math.abs(car.u), spdR = clamp(spd / P.vTop, 0, 1.1);
    // revs come straight from the physics gearbox (shifts, limiter, launch revs)
    let r = clamp(car.rpm, 0.1, 1.2);
    if (car.misT > 0) r *= 0.85;
    const f = T.f0 + (T.f1 - T.f0) * r;
    const k = 0.03;
    e.o1.frequency.setTargetAtTime(f, t, k);
    e.o2.frequency.setTargetAtTime(f * 0.5, t, k);
    if (e.o3) e.o3.frequency.setTargetAtTime(f, t, k);
    if (e.lfo) e.lfo.frequency.setTargetAtTime(f * 0.5, t, k);
    e.lp.frequency.setTargetAtTime(T.lp[0] + (T.lp[1] - T.lp[0]) * (0.25 + car.thr * 0.75) * clamp(r, 0, 1), t, 0.05);
    const load = 0.45 + car.thr * 0.55 * (car.shiftT > 0 ? 0.4 : 1) * (car.misT > 0 ? 0.2 : 1);
    const ev = T.vol * (T.wave === 'electric' ? 0.15 + spdR * 0.85 : load) * (1 - 0.5 * car.damage.engine);
    e.out.gain.setTargetAtTime(ev, t, 0.06);
    // tyres
    const surf = car.wheelSurf[2], S = SURFACES[surf];
    const loose = S.fx !== 'smoke' && S.fx !== 'ice';
    const sk = car.N > 0 ? clamp(car.skid * (loose ? 0.6 : 1) + car.spin * 0.3, 0, 1) : 0;
    e.skid.fl.frequency.setTargetAtTime(loose ? 500 : 900, t, 0.05);
    e.skid.g.gain.setTargetAtTime(sk * (loose ? 0.22 : 0.3) * clamp(spd / 6, 0, 1), t, 0.04);
    const rough = (S.rough + car.offRoad * 0.6 + (loose ? 0.25 : 0.05));
    e.rum.g.gain.setTargetAtTime(car.N > 0 ? clamp(rough * spd / 28, 0, 0.42) : 0, t, 0.05);
    e.rum.fl.frequency.setTargetAtTime(160 + spd * 9, t, 0.1);
    e.wind.g.gain.setTargetAtTime(clamp((spd * spd) / 1400, 0, 0.18), t, 0.1);
    e.crowd.g.gain.setTargetAtTime(clamp(crowdNear, 0, 1) * 0.16, t, 0.2);
    e.water.g.gain.setTargetAtTime(car.inWater > 0 ? clamp(spd / 10, 0, 1) * 0.35 : 0, t, 0.05);
    // turbo rises with boost (it used to whistle up to 6,000 Hz)
    const bst = P.turbo ? car.boost : 0;
    e.tw.frequency.setTargetAtTime(320 + bst * 380, t, 0.05);
    e.twG.gain.setTargetAtTime(bst * car.thr * 0.03, t, 0.05);
    // loose-panel rattles and flat-tyre flapping grow with damage
    const D = car.damage, flats = D.tires.filter((x) => x > 0.9).length;
    e.rattle.g.gain.setTargetAtTime(car.N > 0 ? clamp((D.body * 0.5 + D.susp * 0.4) * rough * spd / 20 + flats * clamp(spd / 15, 0, 1) * 0.12, 0, 0.3) : 0, t, 0.05);
    e.rattle.fl.frequency.setTargetAtTime(flats ? 380 : 1200, t, 0.1);
  }

  // ---- one-shots ------------------------------------------------------------------
  burst(dur, f, type, vol, q, bus) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = this.noiseSrc(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = type || 'lowpass'; fl.frequency.value = f; fl.Q.value = q || 0.7;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.bus[bus || 'effects']); s.start(t); s.stop(t + dur + 0.05);
  }
  tone(f, dur, type, vol, f2, delay, bus) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.bus[bus || 'effects']); o.start(t); o.stop(t + dur + 0.05);
  }
  hit(v, soft) {
    const a = clamp(v / 14, 0.08, 1);
    if (soft) { this.burst(0.25, 400, 'lowpass', a * 0.5); return; }
    this.burst(0.18 + a * 0.3, 900 + a * 900, 'lowpass', a * 0.9);
    this.tone(90, 0.25, 'sine', a * 0.6, 40);
    if (a > 0.5) this.burst(0.5, 1800, 'bandpass', a * 0.25, 1.2);   // rattle
  }
  shift(up) { if (!this.ctx) return; this.burst(0.06, up ? 900 : 600, 'bandpass', 0.12, 1, 'engine'); this.tone(up ? 140 : 110, 0.08, 'triangle', 0.08, 70, 0, 'engine'); }
  blowOff(v) { if (!this.ctx) return; this.burst(0.4, 1100, 'bandpass', 0.2 * clamp(v, 0.4, 1), 0.7, 'engine'); }
  pop(mis) { if (!this.ctx) return; this.burst(0.09, mis ? 500 : 900, 'lowpass', mis ? 0.35 : 0.55, 0, 'engine'); this.tone(mis ? 80 : 120, 0.1, 'triangle', 0.16, 40, 0, 'engine'); }
  warn() { if (!this.ctx) return; [0, 0.22].forEach((d) => this.tone(740, 0.14, 'triangle', 0.1, null, d)); }
  land(v) { const a = clamp(v / 9, 0.1, 1); this.tone(70, 0.3, 'sine', a * 0.7, 30); this.burst(0.2, 500, 'lowpass', a * 0.4); }
  splash() { this.burst(0.9, 2000, 'highpass', 0.5); }
  ui() { this.init(); this.tone(600, 0.05, 'triangle', 0.1, null, 0, 'menu'); }
  beep(go) { this.tone(go ? 880 : 440, go ? 0.5 : 0.22, 'triangle', 0.2); }
  horn(type) {
    this.init();
    switch (type) {
      case 'honk': this.tone(220, 0.45, 'sawtooth', 0.2); this.tone(277, 0.45, 'sawtooth', 0.12); break;
      case 'air': for (const f of [311, 370, 466]) this.tone(f, 0.8, 'sawtooth', 0.12); break;
      case 'clown': this.tone(900, 0.18, 'square', 0.12, 500); this.tone(500, 0.18, 'square', 0.12, 1000, 0.2); break;
      case 'tune': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'square', 0.1, null, i * 0.14)); break;
      default: this.tone(880, 0.12, 'square', 0.12); this.tone(880, 0.12, 'square', 0.12, null, 0.17);
    }
  }
}

// ---- 31_input.js
// ============================================================================
//  Input: keyboard, gamepad, touch (slide / buttons / tilt)
// ============================================================================
class Input {
  constructor() {
    this.keys = new Set(); this.edges = [];
    this.t = { steer: 0, gas: 0, brake: 0, hb: 0, l: 0, r: 0 };
    this.touchMode = 'slide'; this.tiltVal = 0; this.tiltReady = false;
    this.padPrev = {};
    this.usingTouch = false; this.usingPad = false;
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) this.edgeKey(k);
      this.keys.add(k);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
  }
  edgeKey(k) {
    const map = { e: 'shiftUp', q: 'shiftDown', c: 'camera', v: 'cameraPrev', r: 'reset', escape: 'pause', p: 'pause', h: 'horn', l: 'lights', b: 'blades', m: 'mute', n: 'voice', enter: 'confirm' };
    if (map[k]) this.edges.push(map[k]);
  }
  takeEdges() { const e = this.edges; this.edges = []; return e; }

  bindTouch(root) {
    this.troot = root;
    const zone = root.querySelector('#tc-steer'), knob = root.querySelector('#tc-knob');
    let pid = null, x0 = 0;
    const set = (el, key, v) => { if (!el) return; el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.t[key] = v; el.classList.add('on'); this.usingTouch = true; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
      const up = () => { this.t[key] = 0; el.classList.remove('on'); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); };
    set(root.querySelector('#tc-gas'), 'gas', 1);
    set(root.querySelector('#tc-brake'), 'brake', 1);
    set(root.querySelector('#tc-hb'), 'hb', 1);
    set(root.querySelector('#tc-left'), 'l', 1);
    set(root.querySelector('#tc-right'), 'r', 1);
    for (const [id, act] of [['#tc-cam', 'camera'], ['#tc-reset', 'reset'], ['#tc-pause', 'pause'], ['#tc-horn', 'horn']]) {
      const el = root.querySelector(id); if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.edges.push(act); this.usingTouch = true; });
    }
    if (zone) {
      zone.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; x0 = e.clientX; this.t.steer = 0; this.usingTouch = true; try { zone.setPointerCapture(pid); } catch (er) {} if (knob) { knob.style.left = (e.clientX - zone.getBoundingClientRect().left) + 'px'; knob.style.opacity = '1'; } });
      zone.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const d = e.clientX - x0; this.t.steer = clamp(d / 70, -1, 1); if (knob) knob.style.transform = 'translateX(' + clamp(d, -70, 70) + 'px)'; });
      const end = (e) => { if (e.pointerId !== pid) return; pid = null; this.t.steer = 0; if (knob) { knob.style.transform = ''; knob.style.opacity = '0.35'; } };
      zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    }
  }
  async enableTilt() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return false;
      }
      window.addEventListener('deviceorientation', (e) => {
        const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
        let v = ang === 90 ? e.beta : ang === -90 || ang === 270 ? -e.beta : e.gamma;
        this.tiltVal = v || 0; this.tiltReady = true;
      });
      return true;
    } catch (e) { return false; }
  }

  poll() {
    const k = this.keys;
    let steer = 0, thr = 0, brk = 0, hb = 0, analog = false;
    if (k.has('arrowleft') || k.has('a')) steer -= 1;
    if (k.has('arrowright') || k.has('d')) steer += 1;
    if (k.has('arrowup') || k.has('w')) thr = 1;
    if (k.has('arrowdown') || k.has('s')) brk = 1;
    if (k.has(' ')) hb = 1;
    // gamepad
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) {
        if (!p || !p.connected) continue;
        const ax = p.axes[0] || 0;
        const dz = Math.abs(ax) < 0.12 ? 0 : (ax - Math.sign(ax) * 0.12) / 0.88;
        const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
        if (Math.abs(dz) > 0.01 || rt > 0.05 || lt > 0.05) { this.usingPad = true; }
        if (Math.abs(dz) > Math.abs(steer)) { steer = Math.sign(dz) * Math.pow(Math.abs(dz), this.stickExp || 1.4); analog = true; }
        thr = Math.max(thr, rt); brk = Math.max(brk, lt);
        if (p.buttons[0] && p.buttons[0].pressed) hb = 1;
        const btn = (i, act) => { const pr = !!(p.buttons[i] && p.buttons[i].pressed); if (pr && !this.padPrev[p.index + ':' + i]) this.edges.push(act); this.padPrev[p.index + ':' + i] = pr; };
        btn(3, 'camera'); btn(2, 'reset'); btn(9, 'pause'); btn(1, this.armed ? 'none' : 'horn'); btn(10, 'horn'); btn(12, 'lights'); if (!(p.buttons[9] && p.buttons[9].pressed)) btn(8, 'camera');
        if (this.manualPad) { btn(5, 'shiftUp'); btn(4, 'shiftDown'); } else { btn(5, 'camera'); btn(4, 'cameraPrev'); }
        if (p.buttons[14] && p.buttons[14].pressed) { steer = -1; analog = false; } else if (p.buttons[15] && p.buttons[15].pressed) { steer = 1; analog = false; }
      }
    } catch (e) {}
    // touch
    const t = this.t;
    if (this.usingTouch) {
      if (this.touchMode === 'tilt' && this.tiltReady) { const s = clamp(this.tiltVal / 24, -1, 1); if (Math.abs(s) > Math.abs(steer)) { steer = s; analog = true; } }
      else if (this.touchMode === 'buttons') { const s = t.r - t.l; if (s !== 0) steer = s; }
      else if (Math.abs(t.steer) > Math.abs(steer)) { steer = t.steer; analog = true; }
      thr = Math.max(thr, t.gas); brk = Math.max(brk, t.brake); hb = Math.max(hb, t.hb);
    }
    return { steer, throttle: thr, brake: brk, handbrake: hb, analog };
  }
}

// ---- 40_hud.js
// ============================================================================
//  HUD (DOM overlay while driving)
// ============================================================================
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

class HUD {
  constructor(game) {
    this.g = game;
    this.el = $('#hud');
    this.el.innerHTML = `
      <div class="h-top">
        <div class="h-stage"><b class="h-sname"></b><small class="h-wname"></small></div>
        <div class="h-timer"><div class="h-time">0.00</div><div class="h-pen"></div></div>
        <div class="h-right"><div class="h-dist"></div><div class="h-cam"></div></div>
      </div>
      <div class="h-prog"><div class="h-prog-fill"></div></div>
      <div class="h-split"></div>
      <div class="h-msg"></div>
      <div class="h-speed"><div class="h-gear">N</div><div class="h-kmh">0</div><small class="h-unit">km/h</small><div class="h-rpm"><i></i><b class="h-red"></b></div>
        <div class="h-gauges"><div class="h-g h-temp"><span>Heat</span><i><b></b></i></div><div class="h-g h-boost"><span>Boost</span><i><b></b></i></div></div></div>
      <div class="h-dmg">
        <div data-d="engine"><span>Engine</span></div><div data-d="steer"><span>Steering</span></div><div data-d="susp"><span>Springs</span></div><div data-d="tires"><span>Tyres</span><em class="h-wear"><i></i><i></i><i></i><i></i></em></div><div data-d="body"><span>Body</span></div>
      </div>
      <canvas class="h-map" width="150" height="150"></canvas>`;
    this.q = {
      time: $('.h-time', this.el), pen: $('.h-pen', this.el), msg: $('.h-msg', this.el),
      kmh: $('.h-kmh', this.el), unit: $('.h-unit', this.el), rpm: $('.h-rpm i', this.el), dist: $('.h-dist', this.el),
      prog: $('.h-prog', this.el), fill: $('.h-prog-fill', this.el), split: $('.h-split', this.el), cam: $('.h-cam', this.el),
      gear: $('.h-gear', this.el), spd: $('.h-speed', this.el), temp: $('.h-temp', this.el), tempB: $('.h-temp b', this.el), boost: $('.h-boost', this.el), boostB: $('.h-boost b', this.el),
      wear: $$('.h-wear i', this.el),
      sname: $('.h-sname', this.el), wname: $('.h-wname', this.el), map: $('.h-map', this.el),
    };
    this.dmgEls = {}; $$('.h-dmg > div', this.el).forEach((d) => (this.dmgEls[d.dataset.d] = d));
    this.msgT = 0; this.splitT = 0;
  }
  show(on) { this.el.classList.toggle('show', !!on); }
  setup(sess) {
    const st = sess.st, W = st.world;
    this.q.sname.textContent = st.course.name;
    this.q.wname.textContent = W.name + ', ' + dist(this.g, st.course.km);
    this.q.prog.querySelectorAll('.h-mark').forEach((m) => m.remove());
    const D = st.finishS - st.startS;
    st.splits.forEach((s) => { const m = document.createElement('i'); m.className = 'h-mark'; m.style.left = ((s - st.startS) / D * 100) + '%'; this.q.prog.appendChild(m); });
    this.q.msg.textContent = ''; this.q.split.textContent = ''; this.q.split.className = 'h-split';
    this.q.unit.textContent = this.g.settings.units === 'mph' ? 'mph' : 'km/h';
    this.drawMapBase(st);
    this.q.map.style.display = this.g.settings.minimap ? '' : 'none';
  }
  message(text, cls, dur) {
    this.q.msg.innerHTML = text; this.q.msg.className = 'h-msg on ' + (cls || '');
    this.msgT = dur || 1.6;
  }
  splitInfo(html, good) {
    this.q.split.innerHTML = html; this.q.split.className = 'h-split on ' + (good == null ? '' : good ? 'good' : 'bad');
    this.splitT = 4;
  }
  drawMapBase(st) {
    const c = document.createElement('canvas'); c.width = 150; c.height = 150;
    const x = c.getContext('2d'), b = st.bounds;
    const sc = 130 / Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
    this.mapT = { sc, ox: 75 - ((b.minX + b.maxX) / 2) * sc, oz: 75 - ((b.minZ + b.maxZ) / 2) * sc };
    // shaded-relief background from the terrain
    try {
      const T = st.terrain, W = st.world, img = x.createImageData(150, 150);
      const g1 = hexToRgb(W.colors.ground), g2 = hexToRgb(W.colors.ground2), wl = W.terrain.water;
      for (let py = 0; py < 150; py++) for (let px = 0; px < 150; px++) {
        const wx = (150 - px - this.mapT.ox) / sc, wz = (150 - py - this.mapT.oz) / sc;
        const h = T.heightAt(wx, wz), hx = T.heightAt(wx + 4, wz), hz = T.heightAt(wx, wz + 4);
        const shadeV = clamp(0.78 + ((h - hx) * 0.9 + (hz - h) * 0.6) * 0.09, 0.45, 1.25);
        const t = clamp(0.5 + (h - st.y[st.startIdx]) / 120, 0, 1);
        let r = lerp(g1[0], g2[0], t) * shadeV, gg = lerp(g1[1], g2[1], t) * shadeV, bb = lerp(g1[2], g2[2], t) * shadeV;
        if (wl != null && h < wl) { if (W.terrain.waterType === 'ice') { r = 220; gg = 232; bb = 240; } else { r = 50; gg = 95; bb = 125; } }
        const k = (py * 150 + px) * 4; img.data[k] = r * 0.8; img.data[k + 1] = gg * 0.8; img.data[k + 2] = bb * 0.8; img.data[k + 3] = 215;
      }
      x.putImageData(img, 0, 0);
    } catch (e) {}
    x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineCap = 'round'; x.lineJoin = 'round';
    const path = () => { x.beginPath(); for (let i = st.startIdx; i <= st.finishIdx; i += 3) { const px = 150 - (st.x[i] * sc + this.mapT.ox), pz = st.z[i] * sc + this.mapT.oz; i === st.startIdx ? x.moveTo(px, 150 - pz) : x.lineTo(px, 150 - pz); } x.stroke(); };
    path(); x.lineWidth = 2.2; x.strokeStyle = '#ffffff'; path();
    this.mapBase = c;
  }
  drawMap(car, ghost) {
    if (!this.g.settings.minimap || !this.mapBase) return;
    const x = this.q.map.getContext('2d'), T = this.mapT;
    x.clearRect(0, 0, 150, 150); x.drawImage(this.mapBase, 0, 0);
    const dot = (px, pz, col, r) => { x.fillStyle = col; x.beginPath(); x.arc(150 - (px * T.sc + T.ox), 150 - (pz * T.sc + T.oz), r, 0, TAU); x.fill(); };
    if (ghost) dot(ghost.x, ghost.z, 'rgba(160,220,255,0.9)', 3.2);
    dot(car.x, car.z, '#ffd400', 4.5);
  }
  update(dt, sess) {
    const car = sess.car, st = sess.st, g = this.g;
    const t = sess.phase === 'countdown' ? 0 : sess.t;
    this.q.time.textContent = fmtTime(t);
    this.q.pen.textContent = sess.penalty > 0 ? '+' + sess.penalty.toFixed(0) + 's penalty' : '';
    const mph = g.settings.units === 'mph';
    const spd = car.speed * (mph ? 2.237 : 3.6);
    this.q.kmh.textContent = Math.round(spd);
    this.q.rpm.style.width = clamp(car.rpm * 100, 0, 100) + '%';
    // gear, shift light, temperature and boost
    const gl = car.gearLabel ? car.gearLabel() : '';
    if (gl !== this.lastGear) { this.lastGear = gl; this.q.gear.textContent = gl; }
    const manualBox = car.P.gb && car.P.gb.type === 'manual';
    const shiftNow = manualBox && car.rpm > 0.93 && car.gear < car.P.gb.n && !car.reverse;
    this.q.spd.classList.toggle('shift', !!shiftNow);
    this.q.spd.classList.toggle('limiter', car.rpm > 1.02);
    const tp = clamp((car.temp - 0.2) / 0.9, 0, 1);
    this.q.temp.classList.toggle('on', car.temp > 0.6);
    this.q.temp.classList.toggle('hot', car.temp > 0.95);
    this.q.tempB.style.width = (tp * 100) + '%';
    this.q.boost.classList.toggle('on', !!car.P.turbo);
    if (car.P.turbo) this.q.boostB.style.width = (clamp(car.boost, 0, 1) * 100) + '%';
    const D = st.finishS - st.startS, done = clamp((sess.maxS - st.startS) / D, 0, 1);
    this.q.fill.style.width = (done * 100) + '%';
    const left = Math.max(0, st.finishS - sess.maxS);
    this.q.dist.textContent = mph ? (left / 1609).toFixed(2) + ' mi to go' : (left / 1000).toFixed(2) + ' km to go';
    this.q.cam.textContent = g.rig.view.name;
    // damage
    const D2 = car.damage;
    const lvl = (v) => (v < 0.15 ? 0 : v < 0.45 ? 1 : v < 0.8 ? 2 : 3);
    const wear = D2.wear || [0, 0, 0, 0];
    const tyre = Math.max(...D2.tires.map((t, i) => Math.max(t, wear[i] * 0.85)));
    this.wearT = (this.wearT || 0) + dt;
    if (this.wearT > 0.5) { this.wearT = 0; this.q.wear.forEach((el, i) => { const w = D2.tires[i] > 0.9 ? 1 : wear[i]; el.style.height = Math.round((1 - w) * 100) + '%'; el.className = D2.tires[i] > 0.9 ? 'flat' : w > 0.6 ? 'worn' : ''; }); }
    const vals = { engine: D2.engine, steer: D2.steer, susp: D2.susp, tires: tyre, body: D2.body };
    for (const k in vals) this.dmgEls[k].className = 'd' + lvl(vals[k]);
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this.q.msg.className = 'h-msg'; }
    if (this.splitT > 0) { this.splitT -= dt; if (this.splitT <= 0) this.q.split.className = 'h-split'; }
    this.mapT2 = (this.mapT2 || 0) + dt;
    if (this.mapT2 > 0.1) { this.mapT2 = 0; this.drawMap(car, sess.ghostPos); }
  }
}

// ---- 41_ui.js
// ============================================================================
//  Menus and screens. The look lives in ui.css; every screen here is drawn as
//  a golf scorecard kept by a rally co-driver.
// ============================================================================
const SURF_ICON = ['Tarmac', 'Gravel', 'Snow', 'Ice', 'Mud', 'Sand', 'Fairway', 'Red dirt', 'Rocky'];
const CHAR_LABEL = { mixed: 'Mixed', twisty: 'Twisty', fast: 'Fast', technical: 'Technical', jumps: 'Jumps', hairpins: 'Hairpins' };
const READY_CLASSES = CLASSES.map((c) => c.id);
const CLASS_CHAMP_NAME = { cart: 'Golf Cart Cup', mower: 'Mower Masters', kart: 'Kart Classic', atv: 'Quad Cup', utv: 'Side-by-Side Series', buggy: 'Buggy Bash', kei: 'Kei Truck Trophy', tuktuk: 'Tuk-Tuk Trophy', sled: 'Snowmobile Series', tractor: 'Tractor Pull Tour', open: 'Open Championship' };

// ---- golf notation: a ring is a birdie, two rings an eagle, a filled ring an albatross, a square is over par
const SCORE_SAY = { albatross: 'Albatross', eagle: 'Eagle', birdie: 'Birdie', par: 'Par', over: 'Over par' };
const scoreKey = (medal) => (medal || 'over').toLowerCase();
function scoreHTML(t, medal) { const k = scoreKey(medal); return `<span class="sc ${k}" title="${SCORE_SAY[k]}">${fmtTime(t)}</span>`; }
function recordHTML(r) { return r ? scoreHTML(r.t, r.medal) : '<span class="sc none">–</span>'; }
const SCORE_KEY = `<div class="key"><span><span class="sc albatross">0:58</span>albatross</span><span><span class="sc eagle">1:02</span>eagle</span><span><span class="sc birdie">1:06</span>birdie</span><span><span class="sc par">1:11</span>par</span><span><span class="sc over">1:19</span>over par</span></div>`;
// the line of words under a result
function scoreWords(total, par, medal) {
  const list = [['Albatross', par.albatross], ['Eagle', par.eagle], ['Birdie', par.birdie], ['Par', par.par]], i = medal ? list.findIndex((m) => m[0] === medal) : 4;
  if (i === 0) return 'Albatross. There is nothing better on the card.';
  const up = list[i - 1], gap = Math.max(0.01, total - up[1]).toFixed(2);
  return (medal ? medal + '. ' : 'Over par. ') + `${gap} s quicker makes ${up[0] === 'Par' ? 'par' : /^[AE]/.test(up[0]) ? 'an ' + up[0].toLowerCase() : 'a ' + up[0].toLowerCase()}.`;
}
const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

// ---- route outlines, measured from the real road (routes.js). Drawn the way they are printed on a course card.
function routeSVG(id, o) {
  o = o || {}; const r = (window.RALLY_ROUTES || {})[id]; if (!r || !r.p || r.p.length < 4) return '';
  const n = r.p.length / 2, W = o.big ? 440 : 100, H = o.big ? (o.h || 250) : 100, pad = o.big ? 22 : 9; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  const X = (i) => -r.p[i * 2], Z = (i) => -r.p[i * 2 + 1]; for (let i = 0; i < n; i++) { x0 = Math.min(x0, X(i)); x1 = Math.max(x1, X(i)); z0 = Math.min(z0, Z(i)); z1 = Math.max(z1, Z(i)); }
  const turn = !!o.big && z1 - z0 > x1 - x0, w = turn ? z1 - z0 : x1 - x0, h = turn ? x1 - x0 : z1 - z0, sc = Math.min((W - pad * 2) / Math.max(w, 1), (H - pad * 2) / Math.max(h, 1)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const P = (i) => { const a = turn ? Z(i) - cz : X(i) - cx, b = turn ? cx - X(i) : Z(i) - cz; return [+(W / 2 + a * sc).toFixed(1), +(H / 2 + b * sc).toFixed(1)]; };
  let d = ''; for (let i = 0; i < n; i++) { const q = P(i); d += (i ? 'L' : 'M') + q[0] + ' ' + q[1]; } const A = P(0), B = P(n - 1), end = (q, t) => `<g class="${(t === 'A') !== !!o.rev ? 'go' : 'end'}"><circle cx="${q[0]}" cy="${q[1]}" r="13"/><text x="${q[0]}" y="${q[1]}">${t}</text></g>`;
  return `<svg class="route${o.big ? ' big' : ''}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}"/>${o.big ? end(A, 'A') + end(B, 'B') : `<circle cx="${A[0]}" cy="${A[1]}" r="7"/>`}</svg>`;
}
// the side view of the road, from the end you start on
function profileSVG(id, rev) {
  const r = (window.RALLY_ROUTES || {})[id]; if (!r || !r.h || r.h.length < 3) return ''; const h = rev ? r.h.slice().reverse() : r.h, lo = Math.min(...h), hi = Math.max(...h), k = 38 / Math.max(14, hi - lo);
  return `<svg class="yard" viewBox="0 0 440 56" preserveAspectRatio="none" aria-hidden="true"><path d="M-4 60L${h.map((v, i) => (i / (h.length - 1) * 440).toFixed(1) + ' ' + (48 - (v - lo) * k).toFixed(1)).join('L')}L444 60Z"/></svg>`;
}
// road-book tulip for one corner, traced from the road itself: enter at the dot, leave at the arrow
function tulipSVG(st, n) {
  if (n.kind !== 'corner') return ''; const a = st.idxAtS(Math.max(0, n.s - 12)), b = st.idxAtS(Math.min(st.length - 4, n.endS + 12)); if (b - a < 4) return '';
  const h = st.hd[a], pts = []; for (let i = a; i <= b; i++) { const dx = st.x[i] - st.x[a], dz = st.z[i] - st.z[a]; pts.push([-dx * Math.cos(h) + dz * Math.sin(h), -(dx * Math.sin(h) + dz * Math.cos(h))]); }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const sc = 40 / Math.max(x1 - x0, y1 - y0, 1), q = pts.map((p) => [32 + (p[0] - (x0 + x1) / 2) * sc, 32 + (p[1] - (y0 + y1) / 2) * sc]);
  const e = q[q.length - 1]; let k = q.length - 2; while (k > 0 && Math.hypot(e[0] - q[k][0], e[1] - q[k][1]) < 5) k--; const g = Math.atan2(e[1] - q[k][1], e[0] - q[k][0]), t = (r, w) => (e[0] + Math.cos(g + w) * r).toFixed(1) + ' ' + (e[1] + Math.sin(g + w) * r).toFixed(1);
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M${q.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}"/><circle cx="${q[0][0].toFixed(1)}" cy="${q[0][1].toFixed(1)}" r="6.5"/><path class="tip" d="M${t(10, 0)}L${t(10, 2.1)}L${t(10, -2.1)}Z"/></svg>`;
}

const stageFacts = (g, C) => `${dist(g, C.km)}, ${CHAR_LABEL[C.char].toLowerCase()}, ${TOD[C.tod].label.toLowerCase()}, ${WEATHER[C.weather].label.toLowerCase()}`;
const pageHead = (title, back, extra) => `<header class="s-head">${back === false ? '' : `<button class="btn back" data-act="${back || 'back'}">‹ Back</button>`}<h2>${title}</h2>${extra || ''}</header>`;

class UI {
  constructor(game) {
    this.g = game;
    this.root = $('#screen');
    this.menu = $('#menu');
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.menu.addEventListener('click', (e) => this.onClick(e));
  }
  click() { this.g.audio && this.g.audio.ui(); }
  onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    e.preventDefault();
    this.click();
    const d = el.dataset, h = this['act_' + d.act];
    if (h) h.call(this, d, el);
  }
  hideAll() { this.root.classList.remove('show'); this.menu.classList.remove('show'); this.root.innerHTML = ''; }
  screen(html, cls) {
    this.menu.classList.remove('show');
    this.root.className = 'screen show ' + (cls || '');
    this.root.innerHTML = html;
    this.root.scrollTop = 0;
    showVehiclePics(this.g, this.root);
  }
  act_back() { this.g.toMenu(); }

  // ---- title: the card for the next race, with the live stage beside it
  showMenu() {
    if (window.ATR && ATR.home()) { this.hideAll(); return; }
    this.root.classList.remove('show'); this.root.innerHTML = '';
    const g = this.g, S = g.pick, ch = g.save.champ, crew = g.playerCrew(), v = VEHICLE_BY_ID[g.save.vehicle] || VEHICLES[0], R = vehicleRatings(v), C = courseById(S.map), W = C.land || WORLDS[C.world];
    S.veh = v.id; const start = S.practice ? 'Start practice' : S.mode === 'tt' ? 'Start time trial' : 'Start race';
    this.menu.innerHTML = `<div class="sheet home">
      <div class="mark"><div class="logo-twr">Turf<i>War</i>Rally</div></div>
      <button class="pick" data-rk="veh"><canvas data-veh="${v.id}"></canvas><span><b>${escHtml(v.name)}</b><small>${escHtml([v.year, v.kind || CLASS_BY_ID[v.cls].one].filter(Boolean).join(', '))}. ${kph(g, v.top)}, ${v.drive === 'AWD' ? 'all-wheel drive' : 'rear-wheel drive'}</small></span><u>Change<i> vehicle</i></u></button>${ratingHTML(R)}
      <button class="pick" data-rk="map">${stageImg(C)}<span><b>${escHtml(C.name)}</b><small>${escHtml(WORLDS[C.world].country)}. ${dist(g, C.km)}, ${SURF_ICON[W.surface].toLowerCase()}, ${CHAR_LABEL[C.char].toLowerCase()}</small></span><u>Change<i> map</i></u></button>
      <div class="ends"><span>Start from</span><div class="seg"><button class="${S.rev ? '' : 'on'}" data-act="kend" data-val="0">End A</button><button class="${S.rev ? 'on' : ''}" data-act="kend" data-val="1">End B</button></div></div>
      <div class="go2"><button class="btn big go" data-first data-act="kstart">${start}</button><button class="btn" data-act="krace">Race options</button></div>
      <nav class="links"><button data-act="krnd">Pick a race for me</button><button data-act="kteach">Learn to drive</button><button data-act="kchamp">${ch && !ch.done ? 'Carry on the championship' : 'Championship'}</button><button data-act="garage">Garage</button><button data-act="records">Records</button><button data-act="crew">Team</button><button data-act="settings">Settings</button><button data-act="help">Controls and help</button></nav>
      <p class="foot">${escHtml(crew.team)}, ${fmtNum(g.save.credits || 0)} credits. Version 2.1, produced by Jack Orville Rose Jr.</p></div>`;
    this.menu.classList.add('show'); g.kmenu.paint(this.menu);
    for (const b of this.menu.querySelectorAll('[data-rk]')) b.addEventListener('click', () => { this.click(); g.kmenu.home(b.dataset.rk, () => this.showMenu()); });
  }
  act_kend(d) { this.g.pick.rev = d.val === '1'; this.g.kmenu.h.save(); const top = this.menu.scrollTop; this.showMenu(); this.menu.scrollTop = top; }
  act_kstart() { this.g.kmenu.start(); }
  act_krace() { this.g.kmenu.home('race', () => this.showMenu()); }
  act_krnd() { this.g.kmenu.surprise(); }
  act_kteach() { this.g.tutorial(); }
  act_pick(d) { if (d && d.mode) this.g.pick.mode = d.mode; this.act_krace(); }
  act_kchamp() {
    if (this.g.save.taught || (this.g.save.champ && !this.g.save.champ.done)) return this.act_champ();
    this.screen(`<div class="pause"><h2>First championship?</h2><p>A championship runs over many stages, and damage carries on from one to the next. The lesson takes about two minutes and covers the controls, the corner calls and getting back on the road.</p><button class="btn big go" data-act="kteach">Take the lesson first</button><button class="btn" data-act="kskip">Go to the championship</button><button class="btn" data-act="back">Back to the menu</button></div>`, 'clear');
  }
  act_kskip() { this.g.save.taught = true; this.g.persist(); this.act_champ(); }

  // ---- records: the whole card, one box a stage
  act_records() {
    const rec = this.g.save.records, old = this.g.save.recordsOld || {}, done = ALL_COURSES.filter((c) => rec[c.id] || rec[c.id + '-r']).length;
    const order = [...WORLDS.filter((w) => !w.off), ...WORLDS.filter((w) => w.off && !w.fantasy), ...WORLDS.filter((w) => w.fantasy)];
    const body = order.map((w) => { const n = w.courses.filter((c) => rec[c.id] || rec[c.id + '-r']).length;
      return `<section class="round"><header><h3>${escHtml(w.name)}</h3><small>${escHtml(w.country)}</small><span>${n} of ${w.courses.length} driven</span></header><div class="nine${w.courses.length <= 5 ? ' five' : ''}">${w.courses.map((c) => { const a = rec[c.id], b = rec[c.id + '-r'], o = old[c.id], v = a || b; return `<button data-act="recgo" data-id="${c.id}"><b><i>${c.index + 1}</i>${escHtml(c.name)}</b>${recordHTML(a)}${b ? `<small>From B ${fmtTime(b.t)}</small>` : ''}<small>${v ? escHtml((VEHICLE_BY_ID[v.v] || {}).name || '') : o ? 'Old road ' + fmtTime(o.t) : ''}</small></button>`; }).join('')}</div></section>`; }).join('');
    this.screen(`${pageHead('Records', 'back', `<span class="right">${done} of ${ALL_COURSES.length} driven</span>`)}
      <p class="blurb">${done ? 'Your best time on every map, from end A. Choose a box to race that map.' : 'No times yet. Finish any race and its time is written in here. Choose a box to race that map.'}</p>${SCORE_KEY}<div class="card">${body}</div>`);
  }
  act_recgo(d) { this.g.pick.map = d.id; this.g.kmenu.h.save(); this.g.kmenu.home('race', () => this.act_records()); }

  // ---- settings
  act_settings(d) { this.showSettings(d && d.from); }
  act_stab(d) { this.stab = d.tab; this.showSettings(d.from || null, `[data-act=stab][data-tab=${d.tab}]`); }
  act_fullscreen() { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => this.g.toast('Full screen needs a click or a key press. Try F11.')); } catch (e) { this.g.toast('This browser has no full screen. On an iPhone, add the page to your Home Screen instead.'); } }
  showSettings(from, refocus) {
    const s = this.g.settings, tab = this.stab || 'sound', live = from === 'pause';
    const opt = (key, vals, labels) => `<div class="seg" data-key="${key}">${vals.map((v, i) => `<button class="${String(s[key]) === String(v) ? 'on' : ''}" data-act="set" data-key="${key}" data-val="${v}">${labels ? labels[i] : v}</button>`).join('')}</div>`;
    const vol = (key) => opt(key, [0, 0.2, 0.4, 0.6, 0.8, 1], ['Off', '20%', '40%', '60%', '80%', '100%']), onoff = (key) => opt(key, [true, false], ['On', 'Off']);
    const body = tab === 'sound' ? `
        <label>Everything</label>${vol('volume')}
        <label>Vehicle engine</label>${vol('vol_engine')}
        <label>Tires, road and wind</label>${vol('vol_road')}
        <label>Crowd</label>${vol('vol_ambient')}
        <label>Crashes, horn, lights</label>${vol('vol_effects')}
        <label>Menu sounds</label>${vol('vol_menu')}
        <label>Spoken corner calls</label>${onoff('voice')}
        <label>Corner call volume</label>${opt('voiceVol', [0.2, 0.4, 0.6, 0.8, 1], ['20%', '40%', '60%', '80%', '100%'])}`
      : tab === 'picture' ? `
        <label>Graphics</label>${opt('quality', ['potato', 'low', 'medium', 'high', 'ultra'], ['Potato', 'Low', 'Medium', 'High', 'Ultra'])}
        ${live ? '<label></label><p class="dim s-hint">Scenery, grass and shadow detail change on the next stage. The rest changes right away.</p>' : ''}
        <label>Resolution</label>${opt('scale', [0.5, 0.75, 1, 1.25], ['50%, fastest', '75%', '100%', '125%, sharpest'])}
        <label>Shadows</label>${onoff('shadows')}
        <label>Glow and color</label>${opt('glow', ['auto', true, false], ['Match graphics', 'On', 'Off'])}
        <label>Brightness</label>${opt('brightness', [0.7, 0.85, 1, 1.2, 1.4], ['70%', '85%', '100%', '120%', '140%'])}
        <label>Field of view</label>${opt('fovAdd', [-8, 0, 8, 16], ['Narrow', 'Normal', 'Wide', 'Extra wide'])}
        <label>Camera shake</label>${onoff('shake')}
        <label>Frame rate limit</label>${opt('fpsCap', [0, 60, 30], ['None', '60', '30, saves battery'])}
        <label>Show frame rate</label>${onoff('showFps')}
        <label>Stage map</label>${opt('minimap', [true, false], ['Show', 'Hide'])}
        <label>Full screen</label><div><button class="btn small" data-act="fullscreen">${document.fullscreenElement ? 'Leave full screen' : 'Go full screen'}</button></div>`
      : `
        <label>Speed units</label>${opt('units', ['kmh', 'mph'], ['km/h', 'mph'])}
        <label>Driving help</label>${opt('assist', [0, 0.35, 0.6, 0.9], ['Off', 'Low', 'Medium', 'High'])}
        <label>Gears</label>${opt('trans', ['auto', 'manual'], ['Automatic', 'Manual (E and Q, or RB and LB)'])}
        <label>View at the start</label><div class="seg wrap">${CAMERAS.map((c, i) => `<button class="${s.camera === i ? 'on' : ''}" data-act="set" data-key="camera" data-val="${i}">${escHtml(c.name)}</button>`).join('')}</div>
        <label>Touch steering</label>${opt('touch', ['slide', 'buttons', 'tilt'], ['Slide', 'Buttons', 'Tilt'])}
        <label>Touch controls</label>${opt('touchShow', ['auto', 'on', 'off'], ['On touch screens', 'Always', 'Hidden'])}
        <label>Steer for me at the start</label>${onoff('startHelp')}
        <label>Controller rumble</label>${onoff('rumble')}
        <label>Stick response</label>${opt('stick', [1, 1.4, 2], ['Even', 'Standard', 'Gentle in the middle'])}`;
    const top = this.root.scrollTop;
    this.screen(`${pageHead('Settings', live ? 'pauseback' : 'back')}
      <div class="tabs">${[['sound', 'Sound'], ['picture', 'Picture'], ['driving', 'Driving']].map(([id, n]) => `<button class="tab ${id === tab ? 'on' : ''}" data-act="stab" data-tab="${id}" data-from="${live ? 'pause' : ''}">${n}</button>`).join('')}</div>
      <div class="settings">${body}
      </div>`);
    if (refocus) { const el = this.root.querySelector(refocus); if (el) { el.focus({ preventScroll: true }); } if (!refocus.includes('stab')) this.root.scrollTop = top; }
    else { const el = this.root.querySelector('.tabs .tab.on'); if (el && this.g.input.usingPad) el.focus({ preventScroll: true }); }
  }
  act_set(d) {
    const s = this.g.settings;
    let v = d.val; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v) && d.key !== 'quality') v = +v;
    s[d.key] = v;
    if (d.key === 'touch' && v === 'tilt') this.g.input.enableTilt().then((ok) => { if (!ok) this.g.toast('This browser did not allow tilt steering, so slide steering is on. Allow motion access for this site to use tilt.'); });
    this.g.applySettings();
    this.g.persist();
    const A = this.g.audio, car = this.g.session && this.g.session.mode !== 'attract' ? this.g.session.veh : VEHICLE_BY_ID[this.g.save.vehicle];
    if (d.key === 'volume') A.preview('engine', car && car.engine); else if (d.key.startsWith('vol_')) A.preview(d.key.slice(4), car && car.engine);
    else if (d.key === 'voiceVol' && s.voice) { try { speechSynthesis.cancel(); speechSynthesis.resume(); const u = new SpeechSynthesisUtterance('Left four over crest'); u.volume = s.voiceVol * s.volume; u.rate = 1.2; speechSynthesis.speak(u); } catch (e) {} }
    this.showSettings(this.root.querySelector('[data-act=pauseback]') ? 'pause' : null, `[data-key="${d.key}"][data-val="${d.val}"]`);
  }
  act_pauseback() { this.g.audio.stopPreview(); this.showPause(); }

  // ---- help
  act_help() {
    const rows = [['Go', 'W or ↑', 'RT'], ['Brake, then reverse', 'S or ↓', 'LT'], ['Steer', 'A D or ← →', 'Left stick or D-pad'], ['Handbrake', 'Space', 'A'], ['Next view, last view', 'C, V', 'Select, Y or RB. Back: LB'], ['Recover to road', 'R', 'X'], ['Restart the stage', 'T', 'Hold D-pad down'], ['Fire, if armed', 'F', 'B'], ['Horn', 'H', 'B, if unarmed'], ['Lights', 'L', 'D-pad up'], ['Gear up, gear down', 'E, Q', 'RB, LB on manual'], ['Mower blades', 'B', ''], ['Corner calls on or off', 'M', ''], ['Pause', 'Esc or P', 'Start']];
    const demo = (g, d, w) => { const sweep = [2.95, 2.2, 1.25, 0.55][g] * (d === 'L' ? -1 : 1), L = [40, 46, 60, 80][g], st = { x: [], z: [], hd: [], length: 999, idxAtS: (s) => clamp(Math.round(s), 0, L) }; let x = 0, z = 0, h = 0; for (let i = 0; i <= L; i++) { if (i > L * 0.3 && i < L * 0.72) h -= sweep / (L * 0.42); st.x.push(x); st.z.push(z); st.hd.push(h); x += Math.sin(h); z += Math.cos(h); } return `<figure>${tulipSVG(st, { kind: 'corner', s: 12, endS: L - 12 })}<figcaption>${w}</figcaption></figure>`; };
    this.screen(`${pageHead('Controls and help')}
      <div class="help">
        <section><h3>Controls</h3><table class="keys"><tr><th>To</th><th>Keyboard</th><th>Controller</th></tr>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
          <p>In the menus, move with the arrows, D-pad or stick. Enter or A chooses, Esc or B goes back, and LB and RB change tab. Rumble is in Settings.</p>
          <h4>On a phone or tablet</h4><p>Slide your left thumb sideways to steer. Gas, brake and handbrake are on the right, and horn, view, reset and pause are at the top. Settings has steering buttons and tilt as well.</p></section>
        <section><h3>Corner calls</h3><p>Each stage runs one way, from the start arch to the finish. The strip at the top draws the next corner from above, with the two after it. Come in at the dot and leave by the arrow.</p>
          <div class="tulips">${demo(3, 'R', '6: nearly flat out')}${demo(2, 'L', '3: brake for it')}${demo(1, 'R', '1: very slow')}${demo(0, 'L', 'Hairpin: handbrake')}</div>
          <p>The number is how fast you can take it. Tightens and opens tell you what the corner does halfway round. Don't cut means a rock or a tree on the inside. The distance and the seconds say how long you have.</p>
          <h4>Scoring</h4><p>Every stage has a par, worked out for your vehicle. Times are marked the way golfers mark a card.</p>${SCORE_KEY}
          <p>Going too far off the road, landing in water or rolling over puts you back on the road and adds 5 seconds.</p></section>
        <section class="wide"><h3>Going faster</h3><p>Press the throttle in the last second of the countdown for a clean launch. Any earlier and the wheels spin. In the air, steer to turn, throttle to lift the nose and brake to drop it, and land level with the slope.</p>
          <p>Tyres wear, faster when you slide, and the small bars beside Tyres show how much is left. The engine runs hot under load or with damage, and snowmobiles overheat away from snow. Cars, bikes, buggies, trucks, tractors and tanks have real gearboxes: choose Manual in Settings to change gear yourself. C and V go round all ${CAMERAS.length} views.</p></section>
      </div>`);
  }

  // ---- start of a championship stage
  showIntro(sess) {
    const o = sess.opts || {};
    if (o.quickStart && sess.mode !== 'champ') { this.hideAll(); this.g.beginCountdown(); return; }
    const g = this.g, st = sess.st, W = st.world, C = st.course, ref = sess.par, champ = sess.mode === 'champ', ch = g.save.champ, picks = champ ? g.champStages() : [], crests = st.features.filter((f) => f.type === 'crest').length;
    const D = sess.car.damage, dm = champ ? Math.max(D.engine, D.steer, D.susp, ...D.tires) : 0;
    this.screen(`<div class="intro">
      <div class="i-world">${champ ? `${escHtml(CLASS_CHAMP_NAME[ch.cls])}, rally ${ch.ri + 1} of ${ch.worlds.length}, stage ${ch.si + 1} of ${picks.length}` : `${escHtml(W.name)}, stage ${C.index + 1}`}</div>
      <h1>${escHtml(C.name)}</h1>
      ${champ && ch.si === picks.length - 1 ? '<p class="i-champ"><b>Power Stage:</b> the five fastest earn bonus points.</p>' : ''}${dm > 0.1 ? `<p class="i-warn">Damage carried over from the last stage: ${Math.round(dm * 100)}%</p>` : ''}
      <div class="i-btns"><button class="btn big go" data-act="go">Drive the stage</button><button class="btn" data-act="${champ ? 'champhub' : 'back'}">${champ ? 'Back to the season' : 'Back to the menu'}</button></div>
      ${routeSVG(st.course.src ? st.course.src.id : C.id, { big: true, h: 190, rev: !!o.rev })}
      <div class="i-par">${[['Par', ref.par, 'par'], ['Birdie', ref.birdie, 'birdie'], ['Eagle', ref.eagle, 'eagle'], ['Albatross', ref.albatross, 'albatross']].map(([n, t, k]) => `<div><small>${n}</small><span class="sc ${k}">${fmtTime(t)}</span></div>`).join('')}</div>
      <dl class="facts"><dt>Road</dt><dd>${dist(g, C.km)}, ${SURF_ICON[W.surface].toLowerCase()}, ${CHAR_LABEL[C.char].toLowerCase()}</dd><dt>Conditions</dt><dd>${WEATHER[C.weather].label}, ${TOD[C.tod].label.toLowerCase()}</dd><dt>Calls</dt><dd>${sess.notes}, with ${crests} crest${crests === 1 ? '' : 's'}</dd><dt>Vehicle</dt><dd>${escHtml(sess.veh.name)}</dd>${sess.rivals ? `<dt>Rivals</dt><dd>${sess.rivals.length} crews, ${DIFFICULTY[sess.diff].name.toLowerCase()} pace</dd>` : ''}</dl>
      <p class="dim">${escHtml(this.tip())}</p></div>`, 'clear');
  }
  tip() {
    const tips = ['Tap the handbrake (Space or A) to swing the tail round a hairpin.', 'Brake in a straight line before the corner, then roll back on the power.', 'Snowbanks in Sweden are soft. You can lean on them through fast corners.', 'Water slows you down. Hit it straight.', 'The faster you go, the earlier your co-driver calls the corner.', `Press C or Select to go round all ${CAMERAS.length} views.`, 'Cut a "don\'t cut" corner and you hit a rock.', 'In a mower, B drops the blades and leaves stripes on the fairway.'];
    return tips[(Math.random() * tips.length) | 0];
  }
  act_go() { this.hideAll(); this.g.beginCountdown(); }

  // ---- pause
  showPause() {
    const s = this.g.session, champ = s && s.mode === 'champ';
    this.screen(`<div class="pause"><h2>Paused</h2>${s ? `<p>${escHtml(s.st.course.name)}, ${fmtTime(s.t)} so far</p>` : ''}
      <button class="btn big" data-act="resume">Keep driving</button>
      <button class="btn" data-act="krec">Recover to road (R)</button>
      ${champ ? '<button class="btn" data-act="retire">Retire from this stage, adds 5:00</button>' : '<button class="btn" data-act="restart">Restart the stage (T)</button>'}
      <button class="btn" data-act="settings" data-from="pause">Settings</button>
      <button class="btn" data-act="${champ ? 'champquitstage' : 'back'}">${champ ? 'Save and leave' : 'Leave the race'}</button></div>`, 'clear');
  }
  act_resume() { this.hideAll(); this.g.resume(); }
  act_krec() { const s = this.g.session; this.act_resume(); if (s && s.phase === 'run') this.g.resetCar(s, 'Back on the road'); }
  act_restart() { const s = this.g.session; if (s) this.g.startStage(s.opts || { wi: s.wi, ci: s.ci, mode: s.mode, vehicle: s.veh.id }); }
  act_next() { const s = this.g.session; this.g.startStage(Object.assign({}, s.opts, { ci: s.ci + 1 })); }
  act_retire() {
    const s = this.g.session; if (!s) return;
    this.hideAll(); this.g.paused = false;
    s.total = Math.max(s.t + s.penalty, s.par.par) + 300; s.phase = 'finish'; s.finT = 3.2;
    this.g.finishStage(s);
  }
  act_champquitstage() { this.g.toMenu(); }

  // ---- results
  resultTop(s, res, buttons) {
    const u = this.g.settings.units === 'mph', extra = [res.record && 'New record for this map.', res.credits && `+${fmtNum(res.credits)} credits`].filter(Boolean).join(' ');
    return `<div class="r-time">${scoreHTML(res.total, res.medal)}${res.penalty ? `<em>includes ${res.penalty.toFixed(0)} s of penalties</em>` : ''}</div>
      <p class="r-say">${scoreWords(res.total, s.par, res.medal)}</p><p class="r-cred">${extra}</p>
      ${buttons}
      <div class="r-stats"><span>Top speed <b>${Math.round(res.vmax * (u ? 2.237 : 3.6))} ${u ? 'mph' : 'km/h'}</b></span><span>In the air <b>${res.air.toFixed(1)} s</b></span><span>Recoveries <b>${res.resets}</b></span>${res.damage != null ? `<span>Damage <b>${Math.round(res.damage * 100)}%</b></span>` : ''}</div>`;
  }
  resultButtons(s) { const C = s.st.course, W = WORLDS[s.wi]; return `<div class="i-btns"><button class="btn big go" data-act="restart">Drive it again</button>${C.index < W.courses.length - 1 && !(s.opts && s.opts.tutorial) ? '<button class="btn" data-act="next">Next stage</button>' : ''}<button class="btn" data-act="replay">Replay</button><button class="btn" data-act="back">Menu</button></div>`; }
  showResults(s, res) {
    const st = s.st, par = s.par, rows = [['Albatross', par.albatross], ['Eagle', par.eagle], ['Birdie', par.birdie], ['Par', par.par]].map(([n, t]) => `<div><b>${n}</b><span class="sc ${n.toLowerCase()}">${fmtTime(t)}</span><span>${res.total <= t ? 'beaten' : fmtGap(res.total - t)}</span></div>`).join('');
    this.screen(`<div class="results"><div class="r-head"><span>${escHtml(st.world.name)}, time trial</span><h2>${escHtml(st.course.name)}</h2></div>
      ${this.resultTop(s, res, this.resultButtons(s))}<div class="rows">${rows}</div></div>`, 'clear');
  }
  showQuickResults(s, res) {
    const st = s.st, n = res.board.length;
    this.screen(`<div class="results wide"><div class="r-head"><span>${escHtml(st.world.name)}, quick race</span><h2>${escHtml(st.course.name)}</h2></div>
      <div class="r-split"><div>${this.resultTop(s, res, this.resultButtons(s))}</div>
      <div><h3>${res.pos === 0 ? `You won, against ${n - 1} crews` : `${ordinal(res.pos + 1)} of ${n}`}</h3>${this.boardHTML(res.board)}</div></div></div>`, 'clear');
  }
  // names and times; the leader's time, then gaps
  boardHTML(rows) {
    const lead = rows[0] ? rows[0].time : 0;
    return `<div class="board">${rows.map((r, k) => `<div class="b-row ${r.you ? 'you' : ''}"><span class="b-pos">${k + 1}</span><span><b>${escHtml(r.name)}</b><small>${escHtml([r.veh || r.team, r.note].filter(Boolean).join(', '))}</small></span><span class="b-time">${k === 0 ? fmtTime(r.time) : fmtGap(r.time - lead)}</span><span class="b-pts">${r.pts ? '+' + r.pts : ''}</span></div>`).join('')}</div>`;
  }
}
const ratingHTML = (R) => `<table class="rate"><tr><th>Speed</th><th>Pickup</th><th>Handling</th><th>Strength</th><th>Off-road</th></tr><tr>${['speed', 'accel', 'handling', 'tough', 'rough'].map((k) => `<td>${clamp(Math.round(R[k] * 10), 1, 10)}</td>`).join('')}</tr></table>`;

// ---- 42_ui_modes.js
// ============================================================================
//  Screens for teams and the championship
// ============================================================================
UI.prototype.act_crew = function () { this.showCrew(); };
UI.prototype.showCrew = function () {
  const cur = this.g.save.crew, top = this.root.scrollTop, again = !!this.root.querySelector('.teams');
  this.screen(`${pageHead('Team', 'back', '<button class="btn small" data-act="hearcrew">Hear their corner calls</button>')}
    <p class="blurb">Your team sets the voice that calls the corners and gives you one advantage. The other eleven are your rivals. The vehicles drive themselves, so nobody sits in them.</p>
    <div class="teams">${CREWS.map((c) => `<button class="team ${c.id === cur ? 'on' : ''}" data-act="pickcrew" data-id="${c.id}"><span class="kit" style="background:linear-gradient(90deg,${c.colors.primary} 50%,${c.colors.secondary} 50%)"></span><span><b>${escHtml(c.team)}</b><small>${escHtml(c.driver)} and ${escHtml(c.codriver)}</small><p>${escHtml(c.perk)}</p></span><span>${c.id === cur ? '<b>Your team</b>' : ''}</span></button>`).join('')}</div>`);
  if (again) this.root.scrollTop = top;
};
UI.prototype.act_pickcrew = function (d) { this.g.save.crew = d.id; this.g.persist(); this.showCrew(); };
UI.prototype.act_hearcrew = function () {
  const c = this.g.playerCrew();
  const pc = new PaceCaller([], { voice: true, lang: c.voice.lang, rate: c.voice.rate, pitch: c.voice.pitch });
  pc.say(`Hi, I'm ${c.codriver}. Left four into right two tightens, fifty, over crest, hairpin left, don't cut.`, true);
};

// ---- championship
UI.prototype.act_champ = function () {
  const ch = this.g.save.champ;
  if (ch && !ch.done) this.showChampHub(); else this.showChampNew();
};
UI.prototype.showChampNew = function () {
  const o = this.champOpts || (this.champOpts = { cls: 'cart', diff: this.g.save.diff == null ? 1 : this.g.save.diff, len: 3, rallies: 10 }), top = this.root.scrollTop, again = !!this.root.querySelector('[data-act=copt]');
  const seg = (key, vals) => `<div class="seg">${vals.map(([v, l]) => `<button class="${String(o[key]) === String(v) ? 'on' : ''}" data-act="copt" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div>`;
  const prev = this.g.save.champ;
  this.screen(`${pageHead('New championship')}
    ${prev && prev.done ? `<p class="blurb">Last season: <b>${prev.champion ? 'you won it' : 'you finished ' + ordinal(prev.final.indexOf(this.g.save.crew) + 1)}</b>.</p>` : ''}
    <div class="settings">
      <label>Season</label>${seg('rallies', WILD ? WORLDS.length > 5 ? [[5, '5 regions'], [10, WORLDS.length === 10 ? 'Whole state' : 'Every region so far']] : [[10, 'Every region so far']] : [[5, '5 rallies'], [10, 'Classic 10'], ['new', 'New World 10'], [20, 'All 20']])}
      <label>Stages in a rally</label>${seg('len', SEASON_LEN.map((x) => [x.id, x.name + ' (' + x.desc + ')']))}
      <label>Rivals</label>${seg('diff', DIFFICULTY.map((d, i) => [i, d.name]))}
      <label>Series</label>${seg('cls', CLASSES.map((c) => [c.id, CLASS_CHAMP_NAME[c.id]]).concat([['open', 'Open, any vehicle']]))}
      <label>You can drive</label><div class="v-strip">${(o.cls === 'open' ? CLASSES.map((c) => vehiclesOfClass(c.id)[0]) : vehiclesOfClass(o.cls)).map((v) => `<figure>${vehPic(v)}<figcaption>${escHtml(v.name)}</figcaption></figure>`).join('')}</div>
    </div>
    <p class="blurb" style="margin:24px 0 110px">Damage carries over between the stages of a rally. You get a service stop to repair it, and every minute over time costs 10 seconds. Points go 25, 18, 15, 12, 10, 8, 6, 4, 2, 1. The last stage of each rally is the Power Stage, with 5, 4, 3, 2, 1 extra for the five fastest.</p>
    <footer class="s-foot"><div><b>${escHtml(CLASS_CHAMP_NAME[o.cls])}</b>, ${WILD ? (o.rallies === 5 && WORLDS.length > 5 ? '5 rallies' : WORLDS.length === 1 ? 'one rally' : WORLDS.length + ' rallies') : (o.rallies === 'new' ? 10 : o.rallies) + ' rallies'} of ${o.len >= 10 ? 'every stage' : o.len + ' stages'}, ${DIFFICULTY[o.diff].name.toLowerCase()} rivals</div><button class="btn big go" data-act="champstart">Start the season</button></footer>`);
  if (again) this.root.scrollTop = top;
};
UI.prototype.act_copt = function (d) { const o = this.champOpts; o[d.key] = d.key === 'cls' || d.val === 'new' ? d.val : +d.val; this.showChampNew(); };
UI.prototype.act_champstart = function () {
  const o = this.champOpts, g = this.g;
  let v = VEHICLE_BY_ID[g.save.vehicle];
  if (o.cls !== 'open' && (!v || v.cls !== o.cls)) v = vehiclesOfClass(o.cls)[0];
  g.champNew({ cls: o.cls, diff: o.diff, len: o.len, rallies: o.rallies, vehicle: v.id });
  this.showChampHub();
};
UI.prototype.act_champhub = function () { this.g.toMenuQuiet(); this.showChampHub(); };
UI.prototype.standingsHTML = function (limit) {
  const ch = this.g.save.champ, me = this.g.save.crew;
  const ids = Object.keys(ch.points).sort((a, b) => ch.points[b] - ch.points[a] || (ch.wins[b] || 0) - (ch.wins[a] || 0));
  return `<div class="board">${ids.slice(0, limit || 12).map((id, k) => { const c = CREW_BY_ID[id], w = ch.wins[id]; return `<div class="b-row ${id === me ? 'you' : ''}"><span class="b-pos">${k + 1}</span><span><b>${escHtml(c.driver)}</b><small>${escHtml(c.team)}${w ? `, ${w} win${w > 1 ? 's' : ''}` : ''}</small></span><span class="b-time">${ch.points[id]}</span><span class="b-pts"></span></div>`; }).join('')}</div>`;
};
UI.prototype.showChampHub = function () {
  const g = this.g, ch = g.save.champ;
  if (!ch) return this.showChampNew();
  const cal = ch.worlds.map((wi, k) => {
    const W = WORLDS[wi], h = ch.history[k], now = k === ch.ri && !ch.done;
    const st = k < ch.ri ? `<span class="cal-res">${ordinal(h.pos)}, +${h.pts}</span>` : now ? `<span class="cal-next">${ch.si > 0 ? 'Stage ' + (ch.si + 1) + ' next' : 'Next'}</span>` : '<span></span>';
    return `<div class="cal ${now ? 'now' : ''} ${k < ch.ri ? 'done' : ''}"><span class="cal-n">${k + 1}</span>${stageImg(worldPic(W))}<span><b>${escHtml(W.name)}</b><small>${escHtml(W.country)}</small></span>${st}</div>`;
  }).join('');
  this.screen(`${pageHead(escHtml(CLASS_CHAMP_NAME[ch.cls]), 'back', `<span class="right">${fmtNum(g.save.credits || 0)} credits</span>`)}
    ${ch.done ? `<p class="blurb"><b>${ch.champion ? 'You are the champion.' : 'The season is over.'}</b></p>` : ''}
    <div class="hub"><div><h3>${ch.worlds.length === 1 ? 'One rally' : ch.worlds.length + ' rallies'}, ${ch.len >= 10 ? 'every stage' : ch.len + ' stages each'}</h3><div class="calendar">${cal}</div></div><div><h3>Points</h3>${this.standingsHTML()}</div></div>
    <footer class="s-foot"><button class="btn small" data-act="champquit">Give up this season</button>${ch.done ? '<button class="btn big go" data-act="champnewafter">Set up a new season</button>' : `<button class="btn big go" data-act="rallyintro">${ch.si > 0 ? 'Carry on the rally' : 'Go to rally ' + (ch.ri + 1)}</button>`}</footer>`);
};
UI.prototype.act_champquit = function (d, el) {
  if (!el.dataset.sure) { el.dataset.sure = '1'; el.textContent = 'Press again to delete this season'; return; }
  this.g.save.champ = null; this.g.persist(); this.showChampNew();
};
UI.prototype.act_champnewafter = function () { this.showChampNew(); };
UI.prototype.act_rallyintro = function () { this.showRallyIntro(); };
UI.prototype.showRallyIntro = function () {
  const g = this.g, ch = g.save.champ, wi = ch.worlds[ch.ri], W = WORLDS[wi], picks = g.champStages(), top = this.root.scrollTop, again = !!this.root.querySelector('.vtabs');
  g.champBeginRally();
  const stages = picks.map((ci, k) => { const C = W.courses[ci]; return `<div class="stage ${k < ch.si ? 'done' : k === ch.si ? 'now' : ''}">${stagePic(C)}<b><span class="c-n">${k + 1}</span>${escHtml(C.name)}</b><small>${stageFacts(g, C)}</small>${k === picks.length - 1 ? '<br><span class="ps">Power Stage</span>' : ''}<br><span class="c-rec">${k < ch.si ? 'Done' : k === ch.si ? 'Next' : ''}</span></div>`; }).join('');
  const vehs = (ch.cls === 'open' ? g.availVehicles() : vehiclesOfClass(ch.cls)).map((v) => `<button class="tab ${ch.vehicle === v.id ? 'on' : ''}" data-act="champveh" data-id="${v.id}" ${ch.si > 0 ? 'disabled' : ''}>${vehPic(v)}${escHtml(v.name)}</button>`).join('');
  const tyres = Object.keys(TIRES).map((k) => `<button class="${ch.tires === k ? 'on' : ''}" data-act="champtyre" data-k="${k}" ${ch.si > 0 ? 'disabled' : ''}>${TIRES[k].name}</button>`).join('');
  this.screen(`${pageHead(escHtml(W.name), 'champhub')}
    <p class="blurb">${escHtml(W.blurb)}</p>
    <div class="grid stages">${stages}</div>
    <h3 class="sub">Tyres</h3><p class="dim">Mostly ${SURF_ICON[W.surface].toLowerCase()}${W.mix.length ? ', with some ' + W.mix.map((m) => SURF_ICON[m.s].toLowerCase()).join(' and ') : ''}.${ch.si > 0 ? ' You can change them at the service stop.' : ''}</p><div class="seg">${tyres}</div>
    <h3 class="sub">Vehicle${ch.si > 0 ? ', fixed until this rally ends' : ''}</h3><div class="vtabs" style="margin-bottom:110px">${vehs}</div>
    <footer class="s-foot"><div><b>Stage ${ch.si + 1} of ${picks.length}</b>, ${escHtml(W.courses[picks[ch.si]].name)}</div><button class="btn big go" data-act="champgo">Go to the start</button></footer>`);
  if (again) this.root.scrollTop = top;
};
UI.prototype.act_champveh = function (d) { this.g.save.champ.vehicle = d.id; this.g.persist(); this.showRallyIntro(); };
UI.prototype.act_champtyre = function (d) { this.g.save.champ.tires = d.k; this.g.persist(); this.showRallyIntro(); };
UI.prototype.act_champgo = function () { this.g.champNextStage(); };
UI.prototype.showChampStageResults = function (s, res) {
  const g = this.g, ch = g.save.champ, R = ch.rally, picks = g.champStages();
  const overall = Object.keys(R.times).map((id) => { const c = CREW_BY_ID[id]; return { id, name: c.driver, team: c.team, time: R.times[id] + (id === g.save.crew ? (R.pen || 0) : 0), you: id === g.save.crew }; }).sort((a, b) => a.time - b.time);
  const my = overall.findIndex((r) => r.you) + 1, last = ch.si >= picks.length;
  this.screen(`<div class="results wide">
    <div class="r-head"><span>${escHtml(s.st.world.name)}, stage ${ch.si} of ${picks.length}</span><h2>${escHtml(s.st.course.name)}</h2></div>
    ${this.resultTop(s, res, `<div class="i-btns">${last ? '<button class="btn big go" data-act="rallyend">See the rally result</button>' : '<button class="btn big go" data-act="service">Go to the service stop</button>'}<button class="btn" data-act="replay">Replay</button></div>`)}
    <div class="r-split">
      <div><h3>This stage: ${res.pos === 0 ? 'you won it' : ordinal(res.pos + 1)}</h3>${this.boardHTML(res.board)}</div>
      <div><h3>The rally so far: ${my === 1 ? 'you lead' : ordinal(my)}</h3>${this.boardHTML(overall)}</div>
    </div></div>`, 'clear');
};
UI.prototype.act_service = function () { this.g.toMenuQuiet(); this.showService(); };
UI.prototype.showService = function () {
  const g = this.g, ch = g.save.champ, costs = g.serviceCosts(), top = this.root.scrollTop, again = !!this.root.querySelector('.svc-list');
  const sel = this.svcSel || (this.svcSel = {}), budget = 30 + (g.playerCrew().service || 0), free = g.playerCrew().id === 'hedgerow';
  let used = 0; for (const c of costs) if (sel[c.id]) used += c.min;
  used += this.svcTyres && this.svcTyres !== ch.tires && !free ? 4 : 0;
  const late = Math.max(0, used - budget), broken = costs.some((c) => c.dmg >= 0.02), tsel = this.svcTyres || ch.tires;
  const rows = costs.map((c) => { const ok = c.dmg < 0.02; return `<button class="svc ${sel[c.id] ? 'on' : ''}" data-act="svc" data-id="${c.id}" ${ok ? 'disabled' : ''} aria-pressed="${!!sel[c.id]}"><span class="tick">${sel[c.id] ? '✓' : ''}</span><b>${escHtml(c.name)}</b><span class="dmgbar"><i style="width:${Math.round(c.dmg * 100)}%"></i></span><span class="st">${ok ? 'Fine' : Math.round(c.dmg * 100) + '% damaged' + (c.count ? `, ${c.count} tyre${c.count > 1 ? 's' : ''}` : '')}</span><span class="min">${ok ? '' : c.min + ' min'}</span></button>`; }).join('');
  const picks = g.champStages(), W = WORLDS[ch.worlds[ch.ri]], C = W.courses[picks[ch.si]];
  this.screen(`${pageHead('Service stop', false)}
    <p class="blurb">${broken ? `You have <b>${budget} minutes</b> before the next stage. Tick what to repair. Every minute over adds 10 seconds to your rally time.` : `Nothing needs repairing. You have ${budget} minutes if you want other tyres.`}</p>
    <div class="svc-list">${rows}</div>
    <h3 class="sub">Tyres for the next stage</h3><p class="dim">${escHtml(C.name)}: ${WEATHER[C.weather].label.toLowerCase()}, ${TOD[C.tod].label.toLowerCase()}. ${free ? 'Your team changes tyres for free.' : 'A change takes 4 minutes.'}</p><div class="seg" style="margin-bottom:110px">${Object.keys(TIRES).map((k) => `<button class="${tsel === k ? 'on' : ''}" data-act="svctyre" data-k="${k}">${TIRES[k].name}</button>`).join('')}</div>
    <footer class="s-foot"><div class="svc-time ${late ? 'late' : ''}"><b>${used} of ${budget} minutes</b>${late ? `<br>${late} over, adds ${late * 10} s` : ''}</div><button class="btn big go" data-act="svcdone">Go to the next stage</button></footer>`);
  if (again) this.root.scrollTop = top;
};
UI.prototype.act_svc = function (d) { const s = this.svcSel || (this.svcSel = {}); s[d.id] = !s[d.id]; this.showService(); };
UI.prototype.act_svctyre = function (d) { this.svcTyres = d.k; this.showService(); };
UI.prototype.act_svcdone = function () {
  const r = this.g.applyService(this.svcSel || {}, this.svcTyres);
  this.svcSel = {}; this.svcTyres = null;
  if (r.late) this.g.toast('Late out of service: ' + r.late * 10 + ' s added');
  this.g.champNextStage();
};
UI.prototype.act_rallyend = function () {
  const sum = this.g.champFinishRally();
  this.g.toMenuQuiet();
  this.showRallyResults(sum);
};
UI.prototype.showRallyResults = function (sum) {
  const g = this.g, ch = g.save.champ, W = WORLDS[sum.wi], me = sum.myPos + 1;
  const rows = sum.order.map((r) => { const c = CREW_BY_ID[r.id]; return { name: c.driver, team: c.team, time: r.time, you: r.id === g.save.crew, pts: r.pts + r.ps, note: r.ps ? r.ps + ' from the Power Stage' : '' }; });
  this.screen(`<div class="results wide">
    <div class="r-head"><span>${escHtml(W.name)}, rally finished</span><h2>${me === 1 ? 'You won the rally' : 'You finished ' + ordinal(me)}</h2></div>
    ${ch.done ? `<p class="r-say">${ch.champion ? `You are the ${escHtml(CLASS_CHAMP_NAME[ch.cls])} champion.` : `The season is over. You finished ${ordinal(ch.final.indexOf(g.save.crew) + 1)}.`}</p>` : ''}
    <p class="r-cred">+${fmtNum(sum.bonus)} credits${ch.done && ch.champion ? ', and 10,000 for the title' : ''}</p>
    <div class="i-btns"><button class="btn big go" data-act="champhub2">Back to the season</button></div>
    <div class="r-split"><div><h3>Rally</h3>${this.boardHTML(rows)}</div><div><h3>Championship points</h3>${this.standingsHTML()}</div></div></div>`, 'clear');
};
UI.prototype.act_champhub2 = function () { this.showChampHub(); };

// ---- 43_pics.js
// ============================================================================
//  Menu pictures: stage photos + route maps, and the real vehicle models on
//  small turntables (drawn in the player's own paint)
// ============================================================================
// the stage whose photo stands for the whole country
const WORLD_PIC = { monaco: 2, sweden: 7, mexico: 5, finland: 8, greece: 8, kenya: 3, japan: 1, portugal: 4, wales: 5, australia: 1, newzealand: 1, norway: 4, canada: 1, iceland: 3 };
function worldPic(w) { return w.courses[(WORLD_PIC[w.id] || 1) - 1] || w.courses[0]; }
function stageImg(c) { return `<img class="p-img" src="stages/${c.id}.webp" alt="" width="480" height="270" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`; } // a missing photo leaves plain card, and the outline still shows
function stagePic(c) { return `<span class="p-stage">${stageImg(c)}${routeSVG(c.id)}</span>`; }
function vehPic(v) { return `<canvas class="v-pic" data-vid="${v.id}" width="520" height="260" role="img" aria-label="${escHtml(v.name)}"></canvas>`; }

class VehiclePics {
  constructor(game) {
    this.g = game; this.models = {}; this.list = []; this.yaw = 0.65; this.last = 0; this.running = false;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(1); r.setSize(520, 260, false); r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    const sc = this.scene = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#e6eeff', '#4a554c', 1.8));
    const key = new THREE.DirectionalLight('#fff4e2', 3.2); key.position.set(4, 7, 6); sc.add(key);
    const rim = new THREE.DirectionalLight('#9fd0ff', 1.8); rim.position.set(-5, 3, -4); sc.add(rim);
    const env = new THREE.Scene(); env.background = new THREE.Color('#39443d');
    for (const [x, y, z, w, h] of [[0, 6, 0, 8, 4], [6, 3, 0, 3, 5], [-6, 3, 2, 3, 5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p); }
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
    // soft shadow under the vehicle
    const c = mkCanvas(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(0.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.01;
    this.pivot = new THREE.Group(); this.pivot.add(this.shadow); sc.add(this.pivot);
    this.cam = new THREE.PerspectiveCamera(24, 2, 0.1, 100);
  }
  model(vid) {
    const gar = garageOf(this.g.save, vid), crew = this.g.playerCrew(), p = gar.paint || {};
    const key = crew.id + JSON.stringify([p, gar.acc]);
    let m = this.models[vid];
    if (m && m.key === key) return m;
    if (m) disposeVehicle(m.M);
    const veh = VEHICLE_BY_ID[vid];
    const M = buildVehicleModel(veh, { primary: p.primary || veh.paint[0], secondary: p.secondary || veh.paint[1], number: p.number || 7, rim: p.rim || '#c9ccd1', pattern: p.pattern || 'solid', finish: p.finish, acc: gar.acc }, crew.colors);
    updateVehicleLook(M, { damage: { engine: 0, steer: 0, susp: 0, body: 0, tires: [0, 0, 0, 0] }, wheelSurf: [0, 0, 0, 0], N: 0, speed: 0, inWater: 0, brakeLight: 0 }, 0, { paused: true });
    // size from the solid parts only, so a light beam or antenna glow doesn't shrink the picture
    M.root.updateMatrixWorld(true);
    const box = new THREE.Box3(), b = new THREE.Box3();
    M.root.traverseVisible((o) => { if (o.isMesh && !(o.material && o.material.transparent && o.material.blending === THREE.AdditiveBlending)) { b.setFromObject(o); box.union(b); } });
    return this.models[vid] = { M, key, box, rad: Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) };
  }
  draw(cv) {
    const m = this.model(cv.dataset.vid), b = m.box, h = b.max.y - b.min.y, midY = (b.max.y + b.min.y) / 2;
    this.pivot.add(m.M.root); this.pivot.rotation.y = this.yaw;
    this.shadow.scale.set((b.max.x - b.min.x) * 1.5, (b.max.z - b.min.z) * 1.25, 1); this.shadow.position.set((b.max.x + b.min.x) / 2, b.min.y + 0.01, (b.max.z + b.min.z) / 2);
    const t = Math.tan(this.cam.fov * DEG / 2), d = Math.max((h * 0.5 + m.rad * 0.14) / t, m.rad / (t * 2)) * 1.04 + m.rad * 0.3;
    this.cam.position.set(0, midY + d * 0.26, d); this.cam.lookAt(0, midY, 0);
    this.r.render(this.scene, this.cam);
    this.pivot.remove(m.M.root);
    const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(this.r.domElement, 0, 0, cv.width, cv.height);
  }
  show(list) {
    this.list = list; this.next = 0;
    const keep = new Set(list.map((c) => c.dataset.vid));
    for (const id in this.models) if (!keep.has(id)) { disposeVehicle(this.models[id].M); delete this.models[id]; }
    // a few vehicles turn slowly; a long list is drawn once, one picture per frame
    this.spin = list.length <= 4 && this.g.settings.quality !== 'potato' && !matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!this.spin) this.yaw = 0.65;
    if (this.spin) for (const c of list) this.draw(c);
    if (list.length && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame((t) => this.tick(t)); }
  }
  tick(t) {
    if (!this.list.length || !this.list[0].isConnected || (!this.spin && this.next >= this.list.length)) { this.running = false; return; }
    if (!this.spin) this.draw(this.list[this.next++]);
    else if (t - this.last >= 30) { this.yaw += Math.min(0.1, (t - this.last) / 1000) * 0.6; this.last = t; for (const c of this.list) this.draw(c); }
    requestAnimationFrame((n) => this.tick(n));
  }
}
function showVehiclePics(game, root) {
  const list = $$('canvas[data-vid]', root);
  if (!list.length || game.noPics) return;
  try { (game.vehPics || (game.vehPics = new VehiclePics(game))).show(list); }
  catch (e) { console.warn('Vehicle pictures are off:', e); game.noPics = true; for (const c of list) c.remove(); }
}

// ---- 44_nav.js
// ============================================================================
//  Controller / keyboard menu navigation + rumble
// ============================================================================
class MenuNav {
  constructor(game) {
    this.g = game; this.prev = {}; this.rep = 0; this.dirHeld = null;
    window.addEventListener('gamepadconnected', (e) => { this.g.toast('Controller connected: ' + (e.gamepad.id || 'gamepad').split('(')[0].trim().slice(0, 40)); this.g.input.usingPad = true; });
    window.addEventListener('keydown', (e) => {
      if (this.g.knav || !this.active()) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const k = e.key;
      const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[k];
      if (dir) { e.preventDefault(); this.move(dir); }
      else if (k === 'Enter' || k === ' ') { const f = this.current(); if (f) { e.preventDefault(); f.click(); } }
      else if (k === 'Backspace') { e.preventDefault(); this.back(); }
    });
  }
  root() {
    const scr = $('#screen'), menu = $('#menu');
    if (scr.classList.contains('show')) return scr;
    if (menu.classList.contains('show')) return menu;
    return null;
  }
  active() { return !!this.root() && !$('#loading').classList.contains('show'); } // the shared rally kit does the moving and pressing
  focusables() {
    const r = this.root(); if (!r) return [];
    return $$('button:not([disabled]), [data-act]:not([disabled])', r).filter((el) => el.offsetParent !== null);
  }
  current() { const a = document.activeElement; return a && this.root() && this.root().contains(a) ? a : null; }
  move(dir) {
    const els = this.focusables(); if (!els.length) return;
    const cur = this.current();
    if (!cur) { const pref = els.find((e) => e.classList.contains('go') || e.classList.contains('big')) || els[0]; this.focus(pref); return; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = 1e9;
    for (const el of els) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const dx = bx - ax, dy = by - ay;
      let main, side;
      if (dir === 'up') { main = -dy; side = Math.abs(dx); } else if (dir === 'down') { main = dy; side = Math.abs(dx); }
      else if (dir === 'left') { main = -dx; side = Math.abs(dy); } else { main = dx; side = Math.abs(dy); }
      if (main <= 4) continue;
      const sc = main + side * 2.2;
      if (sc < bs) { bs = sc; best = el; }
    }
    if (best) this.focus(best);
  }
  focus(el) { try { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }
  back() {
    const r = this.root(); if (!r) return;
    const b = r.querySelector('.btn.back') || r.querySelector('[data-act=resume]') || r.querySelector('[data-act=back]');
    if (b) b.click();
  }
  tab(d) {
    const r = this.root(); if (!r) return;
    const tabs = $$('.tabs .tab:not([disabled])', r); if (!tabs.length) return;
    let i = tabs.findIndex((t) => t.classList.contains('on'));
    i = clamp(i + d, 0, tabs.length - 1); tabs[i].click();
    setTimeout(() => { const t = $$('.tabs .tab', this.root())[i]; if (t) this.focus(t); }, 0);
  }
  update(dt) {
    let pads = [];
    try { pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter((p) => p && p.connected) : []; } catch (e) { return; }
    if (!pads.length) return;
    const p = pads[0];
    const btn = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    const edge = (i) => { const now = btn(i), was = this.prev[i]; this.prev[i] = now; return now && !was; };
    const a = edge(0), b = edge(1), lb = edge(4), rb = edge(5);
    let dir = null;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (btn(12) || ay < -0.6) dir = 'up'; else if (btn(13) || ay > 0.6) dir = 'down'; else if (btn(14) || ax < -0.6) dir = 'left'; else if (btn(15) || ax > 0.6) dir = 'right';
    if (!this.active()) { this.dirHeld = null; return; }
    if (dir) {
      if (dir !== this.dirHeld) { this.move(dir); this.rep = 0.38; }
      else { this.rep -= dt; if (this.rep <= 0) { this.move(dir); this.rep = 0.12; } }
    }
    this.dirHeld = dir;
    if (a) { const f = this.current(); if (f) f.click(); else this.move('down'); }
    if (b) this.back();
    if (lb) this.tab(-1); if (rb) this.tab(1);
  }
}


// ---- 50_game.js
// ============================================================================
//  Game: renderer, save data, stage sessions, main loop
// ============================================================================
const SAVE_KEY = window.ATR_WILD ? 'atr.wild' : 'atr.turfwar';
const DEFAULT_SETTINGS = { trans: 'auto', quality: 'medium', units: 'kmh', voice: true, assist: 0.6, camera: 0, touch: 'slide', touchShow: 'auto', minimap: true, shake: true, rumble: true, startHelp: true, stick: 1.4, volume: 0.8,
  vol_engine: 0.6, vol_road: 0.8, vol_ambient: 0.8, vol_effects: 0.8, vol_menu: 0.6, voiceVol: 1, scale: 1, shadows: true, glow: 'auto', brightness: 1, fovAdd: 0, fpsCap: 0, showFps: false };
const PEN_RESET = 5;

// Version 2.1 re-laid some roads so that no stage crosses itself. A time set on the old road is kept beside the record
// (recordsOld, shown on the records page) instead of standing as a time for a road it was not driven on.
const ROADS = 2, RELAID = 'monaco-1 monaco-2 monaco-3 monaco-4 monaco-5 monaco-6 monaco-7 monaco-8 monaco-9 monaco-10 sweden-2 sweden-7 sweden-10 mexico-2 mexico-5 mexico-6 mexico-7 mexico-8 mexico-10 portugal-3 portugal-5 portugal-9 finland-9 greece-1 greece-2 greece-3 greece-4 greece-5 greece-6 greece-7 greece-9 greece-10 wales-1 wales-2 wales-3 wales-4 wales-6 wales-9 wales-10 japan-1 japan-2 japan-3 japan-4 japan-5 japan-6 japan-7 japan-8 japan-9 japan-10 australia-1 australia-8 australia-10 scotland-2 scotland-4 scotland-5 montana-2 montana-4 iceland-2 norway-2 norway-3 norway-4 croatia-1 croatia-2 croatia-3 croatia-4 croatia-5 argentina-1 argentina-2 argentina-3 argentina-4 argentina-5 newzealand-2 newzealand-4 morocco-4 canada-1 canada-3 canada-5 offroad-1 offroad-2 offroad-3 offroad-5 offroad-6 offroad-7 offroad-8 offroad-10 offroad-11 offroad-15 offroad-17 offroad-19'.split(' ');
function oldRoads(s) {
  if (s.roads >= ROADS) return s; s.recordsOld = s.recordsOld || {};
  for (const k of Object.keys(s.records || {})) { const id = /^[a-z]+-\d+/.exec(k); if (id && RELAID.includes(id[0])) { s.recordsOld[k] = s.records[k]; delete s.records[k]; } }
  s.roads = ROADS; return s;
}
class Game {
  constructor() {
    this.save = this.load();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, this.save.settings || {});
    this.settings.volume = Math.round((this.settings.volume == null ? 0.8 : this.settings.volume) * 5) / 5; // older saves used other steps
    this.save.settings = this.settings;
    this.profile = this.save;
    const isTouch = matchMedia('(pointer: coarse)').matches;
    if (!this.save.settings._init) { this.settings.quality = isTouch ? 'low' : 'medium'; this.settings._init = 1; }
    this.isTouch = isTouch;
    this.canvas = $('#gl');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 5000);
    this.rig = new CameraRig(this.camera);
    this.input = new Input();
    this.input.touchMode = this.settings.touch;
    this.hud = new HUD(this);
    this.ui = new UI(this);
    this.nav = new MenuNav(this);
    this.audio = new AudioFX(this);
    const wake = () => { this.audio.init(); this.audio.setVolume(this.settings.volume == null ? 0.7 : this.settings.volume); };
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, wake, { passive: true });
    window.addEventListener('gamepadconnected', wake);
    $('#rp-play').addEventListener('click', () => { const s = this.session; if (s && s.replay) { s.replay.playing = !s.replay.playing; this.updateReplayBar(); } });
    $('#rp-speed').addEventListener('click', () => { const s = this.session; if (s && s.replay) { const v = [0.25, 0.5, 1, 2]; s.replay.speed = v[(v.indexOf(s.replay.speed) + 1) % v.length]; this.updateReplayBar(); } });
    $('#rp-cam').addEventListener('click', () => { const s = this.session; if (s && s.replay) { if (s.replay.auto) s.replay.auto = false; else this.rig.next(1); this.updateReplayBar(); } });
    $('#rp-exit').addEventListener('click', () => this.stopReplay());
    this.clock = 0; this.acc = 0; this.last = performance.now();
    this.session = null; this.paused = false;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.post = new PostFX(this.renderer);
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.input.bindTouch($('#touch'));
    this.applySettings(); this.kitInit();
  }
  load() {
    const def = { records: {}, vehicle: 'fairway_flyer', settings: {}, crew: 'fairway', credits: 3000, diff: 1, champ: null, garage: {}, roads: ROADS };
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && typeof s === 'object') return oldRoads(Object.assign(def, s, { roads: s.roads || 1 })); } catch (e) {}
    return def;
  }
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) {} }
  applySettings() {
    if (this.input) this.input.manualPad = this.settings.trans === 'manual';
    const q = this.settings.quality;
    GFX.quality = q;
    const pr = { potato: 0.6, low: 0.85, medium: 1.25, high: 1.6, ultra: 2 }[q] || 1;
    // a pixel budget per quality: on a big or 4K screen the picture is drawn at fewer pixels and enlarged, instead of drawing every one
    const budget = { potato: 1.2e6, low: 2.2e6, medium: 3.7e6, high: 5.5e6, ultra: 8.3e6 }[q] || 3.7e6, area = Math.max(1, window.innerWidth * window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr, Math.sqrt(budget / area)) * (this.settings.scale || 1));
    const sh = q !== 'potato' && this.settings.shadows !== false;
    if (this.renderer.shadowMap.enabled !== sh) { this.renderer.shadowMap.enabled = sh; this.scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
    this.renderer.toneMappingExposure = 1.05 * this.settings.brightness; this.post.bright = this.settings.brightness;
    this.rig.fovAdd = this.settings.fovAdd || 0;
    if (!this.fpsEl) { this.fpsEl = document.createElement('div'); this.fpsEl.className = 'fps'; document.body.appendChild(this.fpsEl); } this.fpsEl.style.display = this.settings.showFps ? '' : 'none';
    if (this.session && this.session.caller) { const c = this.session.caller; c.enabled = !!this.settings.voice; c.opts.volume = this.settings.voiceVol * this.settings.volume; }
    this.input.touchMode = this.settings.touch;
    this.input.stickExp = this.settings.stick || 1.4;
    const show = this.settings.touchShow === 'on' || (this.settings.touchShow === 'auto' && this.isTouch);
    document.body.classList.toggle('touch', !!show);
    document.body.classList.toggle('tm-buttons', this.settings.touch === 'buttons');
    document.body.classList.toggle('tm-tilt', this.settings.touch === 'tilt');
    if (this.session && this.session.car) this.session.car.assist = this.settings.assist;
    const pq = q + this.settings.glow; if (this._postQ !== pq) { this._postQ = pq; this.post.configure(q, this.settings.glow); }
    if (this.audio) { this.audio.setVolume(this.settings.volume); this.audio.applyMix(); }
    this.resize();
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.pxScale = h * this.renderer.getPixelRatio() / (2 * Math.tan((this.camera.fov * DEG) / 2));
    if (this.post) this.post.resize();
  }
  toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('on'), 2600);
  }
  loading(on, C, rev) {
    $('#loading').classList.toggle('show', !!on); if (!C) return;
    $('#loading .l-road').innerHTML = routeSVG(C.id, { big: true, rev }); $('#loading .l-head').textContent = C.name; $('#loading .l-text').textContent = 'Laying the road. Long maps take a few seconds.';
  }

  // ---- sessions -------------------------------------------------------------
  buildSession(wi, ci, vehicleId, mode, extra) {
    extra = extra || {};
    const st = buildStageFull(wi, ci, this.settings.quality, this._stageOpts);
    const veh = VEHICLE_BY_ID[vehicleId] || VEHICLES[0];
    const W = st.world, C = st.course;
    const crew = mode === 'attract' ? CREWS[(Math.random() * CREWS.length) | 0] : this.playerCrew();
    const gar = (this.save.garage && this.save.garage[veh.id]) || {};
    const P = makeCarParams(veh, { weather: C.weather, crew, tires: extra.tires || gar.tires || 'all', mods: gar.mods, setup: gar.setup, night: TOD[C.tod].night, acc: gar.acc });
    const car = new Car(P, st);
    car.assist = mode === 'attract' ? 0.8 : this.settings.assist;
    car.manual = mode !== 'attract' && this.settings.trans === 'manual' && P.gb.type === 'manual';
    car.place(st.startS - 3, 0);
    if (extra.damage) car.damage = JSON.parse(JSON.stringify(extra.damage));
    const view = new StageView(this, st, this.settings);
    const paint = gar.paint || {};
    const livery = { primary: paint.primary || (mode === 'attract' ? crew.colors.primary : veh.paint[0]), secondary: paint.secondary || (mode === 'attract' ? crew.colors.secondary : veh.paint[1]), number: paint.number || (CREWS.indexOf(crew) + 1) * 7 % 99 || 7, rim: paint.rim || '#c9ccd1', pattern: paint.pattern, finish: paint.finish, acc: mode === 'attract' ? null : gar.acc };
    const M = buildVehicleModel(veh, livery, crew.colors);
    if (mode !== 'attract' && gar.dirt) { M.dirt = gar.dirt.v || 0; M.dirtCol.set(gar.dirt.c || '#8a7a60'); }
    const ref = stageRefTime(st, P);
    const par = { albatross: ref.total * 1.04, eagle: ref.total * 1.1, birdie: ref.total * 1.18, par: ref.total * 1.3, ref: ref.total };
    const s = {
      st, view, car, M, P, veh, wi, ci, mode, par, notes: st.notes.length,
      phase: 'intro', t: 0, penalty: 0, maxS: st.startS - 3, splitIdx: 0, splits: [], resets: 0, crew, extra,
      offT: 0, stuckT: 0, vmax: 0, air: 0, cd: 0, finT: 0, lights: TOD[C.tod].night, ghostPos: null,
    };
    s.prof = speedProfile(st, st.line, P, 0.9);
    // assemble the scene
    const scene = this.scene;
    scene.clear();
    scene.add(view.root);
    scene.add(M.root);
    scene.fog = view.fog;
    scene.background = view.horizon;
    // reflections from the actual sky (clouds, sun) for paint, glass and water
    try {
      const envScene = new THREE.Scene();
      const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), view.skyMat);
      envScene.add(sky);
      const gr = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(W.colors.ground).multiplyScalar(0.5) }));
      gr.rotation.x = -Math.PI / 2; gr.position.y = -3; envScene.add(gr);
      const env = this.pmrem.fromScene(envScene, 0.03, 0.1, 200);
      scene.environment = env.texture; s.env = env;
      sky.geometry.dispose(); gr.geometry.dispose(); gr.material.dispose();
    } catch (e) { console.warn(e); }
    Object.assign(this.post.grade, view.grade);
    const q = this.settings.quality;
    s.fx = new Particles({ potato: 250, low: 600, medium: 1200, high: 2000, ultra: 3000 }[q] || 1200);
    s.marks = new TyreMarks({ potato: 300, low: 800, medium: 1600, high: 2600, ultra: 3600 }[q] || 1600);
    scene.add(s.fx.points, s.marks.mesh);
    const wx = WEATHER[C.weather];
    if (wx.precip) { s.weather = new Weather(wx.precip, q); scene.add(s.weather.group); }
    // headlights
    const acc = (mode === 'attract' ? null : gar.acc) || {};
    s.headPow = 60 * (crew.lights || 1) * (acc.lights ? 1.25 : 1) * (acc.lightbar ? 1.35 : 1);
    s.odo = 0;
    s.head = new THREE.SpotLight('#fff3d6', s.lights ? s.headPow : 0, s.lights ? 90 : 1, 0.55, 0.5, 1.2);
    s.head.position.set(0, 1.1, 0.8); s.head.target.position.set(0, 0, 25);
    M.body.add(s.head); M.body.add(s.head.target);
    setVehicleLights(M, s.lights);
    car.blades = veh.cls === 'mower';
    // sun shadows follow the car
    view.sun.castShadow = view.sun.castShadow && q !== 'potato';
    M.root.traverse((o) => { if (o.isMesh) o.castShadow = q !== 'potato'; });
    if (mode !== 'attract') {
      const v = crew.voice || {};
      s.caller = new PaceCaller(st.notes, { voice: this.settings.voice, volume: this.settings.voiceVol * this.settings.volume, lang: v.lang || 'en-GB', rate: v.rate || 1.2, pitch: v.pitch || 1.05, lead: 3.2 * (crew.lead || 1) });
      s.caller.reset(st.startS - 3);
      this.prepareRivals(s);
    }
    if (mode === 'attract') { s.ap = new Autopilot(st, st.line, s.prof, P, 0.85); s.phase = 'run'; }
    // ghost of personal best (time trial)
    const rec = this.save.records[C.id];
    if (mode === 'tt' && this.ghosts && this.ghosts[C.id]) {
      s.ghost = this.ghosts[C.id];
      const gv = VEHICLE_BY_ID[s.ghost.v] || veh;
      s.ghostM = buildVehicleModel(gv, { primary: '#9fd8ff', secondary: '#ffffff', number: 0 });
      s.ghostM.root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; o.castShadow = false; } });
      scene.add(s.ghostM.root);
    }
    s.rec = [];
    return s;
  }
  disposeSession(s) {
    if (!s) return;
    this.commitLog(s);
    try { s.view.dispose(); disposeVehicle(s.M); if (s.ghostM) disposeVehicle(s.ghostM); s.fx.points.geometry.dispose(); s.marks.mesh.geometry.dispose(); if (s.weather) s.weather.dispose(); if (s.env) s.env.dispose(); } catch (e) {}
    try { speechSynthesis.cancel(); } catch (e) {}
    if (this.audio && s.mode !== 'attract') this.audio.stopEngine();
  }
  startStage(opts) {
    this.closeShowroom();
    this.ui.hideAll();
    this.loading(true, opts.tutorial ? TUTOR : WORLDS[opts.wi].courses[opts.ci], opts.rev);
    this.hud.show(false);
    setTimeout(() => {
      const old = this.session; this.session = null; this.disposeSession(old);
      try {
        const s = this.buildSession(opts.wi, opts.ci, opts.vehicle, opts.mode, opts);
        s.opts = opts;
        this.session = s;
        this.rig.set(this.settings.camera || 0);
        this.rig.update(0.016, s.car, s.M, s.st);
        poseVehicle(s.M, s.car, 1);
        this.hud.setup(s);
        this.ui.showIntro(s);
        this.paused = false;
        this.audio.init(); this.audio.startEngine(s.veh.engine);
      } catch (e) { console.error(e); this.toMenu(); this.toast('That map did not load. Try it again, or set Graphics lower in Settings.'); }
      this.loading(false);
    }, 30);
  }
  beginCountdown() {
    const s = this.session; if (!s) return;
    s.phase = 'countdown'; s.cd = 3.0; s.cdShown = 4;
    this.hud.show(true);
    if (s.caller) { s.caller.pickVoice(); s.caller.say('Stage start. ' + (s.st.notes[0] ? s.st.notes[0].text : ''), true); s.caller.reset(s.st.startS + 2); if (s.st.notes[0] && s.st.notes[0].s < s.st.startS + 60) s.caller.ptr = Math.max(s.caller.ptr, 1); }
  }
  resume() { this.paused = false; this.hud.show(true); this.audio.suspend(false); }
  pause() {
    const s = this.session; if (!s || s.mode === 'attract' || s.phase === 'intro' || s.phase === 'done') return;
    this.paused = true; this.ui.showPause();
    this.audio.suspend(true);
    try { speechSynthesis.cancel(); } catch (e) {}
  }
  toMenuQuiet() {
    this.closeShowroom();
    const old = this.session; this.session = null; this.disposeSession(old);
    this.hud.show(false); this.paused = false;
    this.startAttract();
  }
  toMenu() {
    this.closeShowroom();
    const old = this.session; this.session = null; this.disposeSession(old);
    this.hud.show(false); this.paused = false;
    this.startAttract();
    this.ui.showMenu();
  }
  startAttract() {
    if (window.ATR && ATR.embedded) return;
    try {
      const wi = (Math.random() * WORLDS.length) | 0, ci = (Math.random() * WORLDS[wi].courses.length) | 0;
      const vs = VEHICLES.filter((v) => READY_CLASSES.includes(v.cls));
      const v = vs[(Math.random() * vs.length) | 0];
      const s = this.buildSession(wi, ci, v.id, 'attract');
      s.car.place(s.st.startS + 20, 0);
      this.session = s;
      this.rig.set(CAMERAS.findIndex((c) => c.id === 'cinematic'));
      this.attractCamT = 0;
    } catch (e) { console.error(e); }
  }

  // ---- per-step stage logic ---------------------------------------------------
  resetCar(s, why) {
    const st = s.st, car = s.car;
    const sBack = clamp(Math.min(s.maxS, car.q.s) - 4, st.startS - 2, st.finishS - 5);
    car.place(sBack, 0);
    car.events.length = 0;
    s.marks.break(0); s.marks.break(1); s.marks.break(2); s.marks.break(3);
    if (s.mode !== 'attract' && s.phase === 'run') { s.penalty += PEN_RESET; s.resets++; this.hud.message((why || 'Reset') + ' <em>+' + PEN_RESET + 's</em>', 'warn', 1.8); }
    this.rig.snap();
    if (s.caller) s.caller.reset(sBack);
  }
  stepSession(s, dt, inp) {
    const st = s.st, car = s.car;
    if (s.phase === 'countdown') {
      car.step(dt, { steer: 0, throttle: 0, brake: 1, handbrake: 1, analog: true, rev: inp.throttle });
      // launch control: how long the throttle has been held going into GO
      if (inp.throttle > 0.5) s.revHeld = (s.revHeld || 0) + dt; else s.revHeld = 0;
      car.events.length = 0;
      return;
    }
    if (s.phase === 'finish') inp = { steer: inp.steer * 0.5, throttle: 0, brake: car.speed > 1 ? 0.7 : 1, handbrake: 0, analog: true };
    if (s.mode === 'attract') inp = s.ap.control(car, dt);
    car.step(dt, inp);
    if (s.phase === 'run') { s.t += dt; s.odo += car.speed * dt; }
    // progress with anti-cut window
    const q = car.q;
    if (q.dist < st.hw + 25 && q.s <= s.maxS + 40 && q.s > s.maxS) s.maxS = q.s;
    s.vmax = Math.max(s.vmax, car.speed);
    if (car.air > 0) s.air += dt;
    // off course / hazards
    if (q.dist > st.hw + 18) s.offT += dt; else s.offT = Math.max(0, s.offT - dt * 2);
    const wl = st.world.terrain.water;
    if (wl != null && st.world.terrain.waterType !== 'ice' && car.y < wl - 0.1) { this.resetCar(s, 'Water hazard!'); return; }
    if (q.dist > st.hw + 55 || s.offT > 4) { this.resetCar(s, 'Off course'); s.offT = 0; return; }
    if (s.phase === 'run' && car.speed < 0.6 && (inp.throttle > 0.5 || inp.brake > 0.5)) s.stuckT += dt; else s.stuckT = 0;
    if (s.stuckT > 5) { if (s.mode === 'attract') this.resetCar(s); else if (!s.stuckHint) { this.hud.message('Stuck? Press <b>R</b> or <b>X</b>', 'info', 3); s.stuckHint = true; } }
    if (s.mode === 'attract') { if (s.maxS > st.finishS) { car.place(st.startS + 10, 0); s.maxS = st.startS; this.rig.snap(); } return; }
    // events
    for (const e of car.events) {
      if (e.type === 'hit' && e.v > 1.5) this.audio.hit(e.v, e.soft);
      if (e.type === 'land' && e.v > 1.5) this.audio.land(e.v);
      if (e.type === 'hit' && e.v > 2) this.rumble(clamp(e.v / 14, 0.15, 1), clamp(e.v / 10, 0.2, 1), 90 + e.v * 12);
      if (e.type === 'land' && e.v > 2) this.rumble(clamp(e.v / 10, 0.1, 1), 0.3, 120);
      if (e.type === 'hit' && e.v > 4) {
        if (this.settings.shake) this.rig.addShake(clamp(e.v / 18, 0, 1));
        if (!e.soft && e.v > 17 && !s.crashCooldown) { s.crashCooldown = 2; this.hud.message('Big crash!', 'warn', 1.5); car.hurt('susp', 0.12); car.hurt('engine', 0.08); }
      }
      if (e.type === 'land' && e.v > 3 && this.settings.shake) this.rig.addShake(clamp(e.v / 12, 0, 0.8));
      if (e.type === 'tip') { this.resetCar(s, 'Rolled it!'); return; }
      this.vehicleEvent(s, e);
    }
    car.events.length = 0;
    if (s.crashCooldown) s.crashCooldown = Math.max(0, s.crashCooldown - dt);
    if (car.inWater > 0 && !s.wasWet && car.speed > 4) { this.audio.splash(); this.rumble(0.3, 0.6, 250); }
    s.wasWet = car.inWater > 0;
    const punct = car.damage.tires.some((t) => t > 0.9);
    if (punct && !s.punctured) { s.punctured = true; this.hud.message('Puncture!', 'warn', 2); if (s.caller) s.caller.say('Puncture!', true); }
    // splits
    if (s.phase === 'run' && s.splitIdx < st.splits.length && s.maxS >= st.splits[s.splitIdx]) {
      const k = s.splitIdx, t = s.t + s.penalty;
      s.splits.push(t);
      const best = this.save.records[st.course.id];
      let html = `Split ${k + 1} <b>${fmtTime(t)}</b>`;
      const cmp = this.splitCompare(s, k, t);
      if (cmp) { const d = cmp.delta; html += ` <em>${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</em> P${cmp.pos}`; this.hud.splitInfo(html, d <= 0); }
      else if (best && best.splits && best.splits[k] != null) { const d = t - best.splits[k]; html += ` <em>${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</em> vs best`; this.hud.splitInfo(html, d <= 0); }
      else this.hud.splitInfo(html, null);
      s.splitIdx++;
    }
    // finish
    if (s.phase === 'run' && s.maxS >= st.finishS) {
      s.phase = 'finish'; s.finT = 0;
      s.total = s.t + s.penalty;
      this.hud.message('Finish<br><b>' + fmtTime(s.total) + '</b>', 'finish', 3);
      if (s.caller) s.caller.say('Stop, stop. Great run!', true);
    }
    if (s.phase === 'finish') { s.finT += dt; if (s.finT > 3.2) this.finishStage(s); }
    // record for ghost (10 Hz)
    if (s.phase === 'run') { s.recT = (s.recT || 0) + dt; if (s.recT >= 0.1) { s.recT = 0; s.rec.push([Math.round(s.t * 100) / 100, Math.round(car.x * 100) / 100, Math.round(car.y * 100) / 100, Math.round(car.z * 100) / 100, Math.round(car.yaw * 1000) / 1000]); } }
  }
  finishStage(s) {
    if (s.phase === 'done') return;
    s.phase = 'done';
    const C = s.st.course, total = s.total;
    const P = s.par;
    const medal = total <= P.albatross ? 'Albatross' : total <= P.eagle ? 'Eagle' : total <= P.birdie ? 'Birdie' : total <= P.par ? 'Par' : null;
    const prev = this.save.records[C.id];
    const record = !prev || total < prev.t;
    if (record) {
      const order = ['Par', 'Birdie', 'Eagle', 'Albatross'];
      const bestMedal = prev && prev.medal && (!medal || order.indexOf(prev.medal) > order.indexOf(medal)) ? prev.medal : medal;
      this.save.records[C.id] = { t: total, v: s.veh.id, splits: s.splits.slice(), medal: bestMedal, date: Date.now() };
      this.ghosts = this.ghosts || {}; this.ghosts[C.id] = { frames: s.rec, v: s.veh.id };
      this.persist();
    }
    const dmg = s.car.damage;
    const res = { total, penalty: s.penalty, medal, record, vmax: s.vmax, air: s.air, resets: s.resets, damage: (dmg.engine + dmg.steer + dmg.susp + dmg.body) / 4 };
    this.hud.show(false);
    this.onStageDone(s, res);
  }

  // ---- frame ----------------------------------------------------------------
  frame(now) {
    const cap = this.settings.fpsCap; if (cap && now - this.last < 1000 / cap - 2) { requestAnimationFrame((t) => this.frame(t)); return; }
    if (this.settings.showFps && this.fpsEl) { this.fc = (this.fc || 0) + 1; if (now - (this.fcT || 0) > 500) { this.fpsEl.textContent = Math.round(this.fc * 1000 / (now - (this.fcT || now - 500))) + ' frames a second'; this.fcT = now; this.fc = 0; } }
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (!this.paused) this.clock += dt;
    const s = this.session;
    if (!this.knav) this.nav.update(dt); this.input.armed = !!(s && s.guns);
    // surface rumble while driving
    if (s && s.mode !== 'attract' && s.phase === 'run' && !this.paused) {
      this.rumT = (this.rumT || 0) - dt;
      if (this.rumT <= 0) { this.rumT = 0.3; const c = s.car, r = SURFACES[c.wheelSurf[2]].rough + c.offRoad * 0.6; if (c.speed > 4 && r > 0.05) this.rumble(0, clamp(r * c.speed / 40, 0, 0.5), 300); }
    }
    const edges = this.input.takeEdges();
    if (s && s.replay) {
      for (const e of edges) {
        if (e === 'camera') { s.replay.auto = false; this.rig.next(1); this.updateReplayBar(); }
        else if (e === 'cameraPrev') { s.replay.auto = false; this.rig.next(-1); this.updateReplayBar(); }
        else if (e === 'pause') { s.replay.playing = !s.replay.playing; this.updateReplayBar(); }
        else if (e === 'horn') this.stopReplay();
      }
      if (s.replay) { this.replayFrame(s, dt); this.post.render(this.scene, this.camera); requestAnimationFrame((t) => this.frame(t)); return; }
    }
    for (const e of edges) {
      if (e === 'horn' && s && s.mode !== 'attract') { this.audio.horn((garageOf(this.save, s.veh.id).horn) || 'beep'); }
      if (e === 'camera' && s) this.rig.next(1);
      else if (e === 'cameraPrev' && s) this.rig.next(-1);
      else if (e === 'pause') { if (this.paused) { this.ui.hideAll(); this.resume(); } else this.pause(); }
      else if (e === 'reset' && s && s.phase === 'run' && !this.paused && s.mode !== 'attract') this.resetCar(s, 'Back on the road');
      else if (e === 'lights' && s) { s.lights = !s.lights; setVehicleLights(s.M, s.lights); s.head.intensity = s.lights ? s.headPow : 0; s.head.distance = s.lights ? 90 : 1; }
      else if (e === 'blades' && s) { s.car.blades = !s.car.blades; }
      else if (e === 'shiftUp' && s && s.car.manual && !this.paused) s.car.shiftUp();
      else if (e === 'shiftDown' && s && s.car.manual && !this.paused) s.car.shiftDown();
      else if ((e === 'shiftUp' || e === 'shiftDown') && s && s.mode !== 'attract' && !s.car.manual && s.car.P.gb.type === 'manual' && !this.shiftHint) { this.shiftHint = true; this.toast('Switch Transmission to Manual in Settings to change gear yourself'); }
      else if (e === 'mute') { this.settings.voice = !this.settings.voice; if (s && s.caller) s.caller.enabled = this.settings.voice; this.toast('Corner calls ' + (this.settings.voice ? 'on' : 'off')); this.persist(); }
    }
    if (s) {
      const inp = this.input.poll();
      if (this.kitFrame(s, dt, inp)) { if (this.session === s && s.fly) { s.view.update(dt, this.clock, null, this.camera.position); if (s.weather) s.weather.update(dt, this.camera.position, { x: 0, z: 0 }); } this.post.render(this.scene, this.camera); requestAnimationFrame((t) => this.frame(t)); return; }
      if (!this.paused && s.phase !== 'intro' && s.phase !== 'done') {
        if (s.phase === 'countdown') {
          s.cd -= dt;
          const n = Math.ceil(s.cd);
          if (n !== s.cdShown && n > 0) { s.cdShown = n; this.hud.message(String(n), 'count', 0.9); this.audio.beep(false); }
          if (s.cd <= 0) {
            s.phase = 'run'; this.hud.message('Go', 'go', 0.8); this.audio.beep(true);
            if (s.mode !== 'attract' && s.revHeld > 0) {
              if (s.revHeld < 1.0) { s.car.launch('perfect'); this.hud.splitInfo('Perfect launch!', true); }
              else { s.car.launch('early'); this.hud.splitInfo('Too many revs: wheelspin!', false); }
            }
          }
        }
        this.acc += dt;
        const h = 1 / 120;
        let steps = 0;
        while (this.acc >= h && steps < 8) { this.stepSession(s, h, inp); this.acc -= h; steps++; if (this.session !== s) break; }
        if (steps >= 8) this.acc = 0;
        if (this.session !== s) { this.post.render(this.scene, this.camera); requestAnimationFrame((t) => this.frame(t)); return; }
        // pace notes
        if (s.caller && (s.phase === 'run' || s.phase === 'countdown')) s.caller.update(s.maxS, s.car.speed);
        this.recordFrame(s, dt);
        if (s.mode !== 'attract') {
          let near = 0;
          for (const cr of s.st.scatter.crowds) { const p = cr.people[0]; if (!p) continue; const d = Math.hypot(p.x - s.car.x, p.z - s.car.z); near = Math.max(near, 1 - d / 60); }
          this.audio.updateEngine(s.car, near, dt);
        }
        // effects
        carEffects(s.fx, s.marks, s.car, dt, { potato: 0.3, low: 0.55, medium: 1, high: 1.3, ultra: 1.6 }[this.settings.quality] || 1, s.veh.cls === 'mower');
        this.vehicleSmoke(s, dt, { potato: 0.3, low: 0.55, medium: 1, high: 1.3, ultra: 1.6 }[this.settings.quality] || 1);
        s.fx.update(dt);
        s.fx.mat.uniforms.uScale.value = this.pxScale * 0.5;
        s.fx.mat.uniforms.uLight.value = s.view.lightLevel || 1;
        // ghost playback
        if (s.ghost && s.ghostM && s.phase === 'run') {
          const fr = s.ghost.frames; let k = s.gk || 0;
          while (k < fr.length - 1 && fr[k + 1][0] < s.t) k++;
          s.gk = k;
          const a = fr[k], b = fr[Math.min(fr.length - 1, k + 1)];
          if (a) {
            const tt = b[0] > a[0] ? clamp((s.t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
            const yaw = a[4] + wrapAngle(b[4] - a[4]) * tt;
            s.ghostM.root.position.set(lerp(a[1], b[1], tt), lerp(a[2], b[2], tt) - s.ghostM.veh.cg, lerp(a[3], b[3], tt));
            s.ghostM.root.rotation.set(0, yaw, 0);
            s.ghostPos = { x: s.ghostM.root.position.x, z: s.ghostM.root.position.z };
          }
        }
      }
      poseVehicle(s.M, s.car, dt);
      updateVehicleLook(s.M, s.car, dt, { weather: s.st.course.weather, night: s.lights, fog: s.st.course.weather === 'fog' || s.st.course.weather === 'rain' || s.st.course.weather === 'snow', paused: this.paused || s.phase === 'intro' });
      if (s.mode === 'attract') {
        this.attractCamT += dt;
        if (this.attractCamT > 9) { this.attractCamT = 0; const pool = ['cinematic', 'tv', 'heli', 'chase', 'drone', 'chase_low']; this.rig.set(CAMERAS.findIndex((c) => c.id === pool[(Math.random() * pool.length) | 0])); }
      }
      this.rig.update(dt, s.car, s.M, s.st);
      s.view.update(dt, this.clock, s.car, this.camera.position);
      if (s.weather) s.weather.update(dt, this.camera.position, { x: s.car.vx, z: s.car.vz });
      if (s.mode !== 'attract' && s.phase !== 'intro' && !this.paused) this.hud.update(dt, s);
    }
    if (this.showroom) this.updateShowroom(dt);
    this.post.render(this.scene, this.camera);
    requestAnimationFrame((t) => this.frame(t));
  }
  start() {
    this.toMenu();
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }
}

// ---- 51_modes.js
// ============================================================================
//  Game modes: Quick Race, Time Trial, Championship (+ service park)
// ============================================================================
Game.prototype.playerCrew = function () { return CREW_BY_ID[this.save.crew] || CREWS[0]; };
Game.prototype.availVehicles = function () { return VEHICLES.filter((v) => READY_CLASSES.includes(v.cls)); };
Game.prototype.fieldFor = function (cls, wi) {
  const me = this.save.crew;
  return CREWS.filter((c) => c.id !== me).map((c) => ({ crew: c, veh: rivalVehicle(c, cls, wi, this.availVehicles()) }));
};
// pre-compute rival times for the session so splits can be compared live
Game.prototype.prepareRivals = function (s) {
  if (s.mode !== 'quick' && s.mode !== 'champ') return;
  const ch = this.save.champ;
  const cls = s.mode === 'champ' ? ch.cls : s.veh.cls;
  const diff = s.mode === 'champ' ? ch.diff : (this.save.diff == null ? 1 : this.save.diff);
  const seed = (s.mode === 'champ' ? ch.seed : 'q' + (this.quickSeed = (this.quickSeed || 0) + 1) + Math.random()) + ':' + s.st.course.id;
  s.rivals = simulateRivals(s.st, this.fieldFor(cls, s.wi), diff, seed, {});
  s.diff = diff;
};
Game.prototype.splitCompare = function (s, k, t) {
  if (!s.rivals) return null;
  const arr = s.rivals.map((r) => ({ t: r.splits[k], crew: r.crew })).filter((r) => r.t != null).sort((a, b) => a.t - b.t);
  if (!arr.length) return null;
  const pos = arr.filter((r) => r.t < t).length + 1;
  return { lead: arr[0], delta: t - arr[0].t, pos };
};
Game.prototype.leaderboard = function (s, total) {
  const me = this.playerCrew();
  const rows = (s.rivals || []).map((r) => ({ id: r.crew.id, name: r.crew.driver, team: r.crew.team, flag: r.crew.flag, veh: r.veh.name, time: r.time, note: r.note }));
  rows.push({ id: me.id, name: me.driver, team: me.team, flag: me.flag, veh: s.veh.name, time: total, you: true });
  rows.sort((a, b) => a.time - b.time);
  return rows;
};

// ---- stage finished (all modes) ----------------------------------------------
Game.prototype.onStageDone = function (s, res) {
  const crew = this.playerCrew();
  const clean = res.resets === 0 && s.penalty === 0 && res.damage < 0.1;
  if (s.mode === 'tt') {
    const earned = creditsForStage(0, 1, 'tt', crew, clean) + (res.record ? 200 : 0);
    this.save.credits = (this.save.credits || 0) + earned; this.persist();
    res.credits = earned;
    this.ui.showResults(s, res);
    return;
  }
  const board = this.leaderboard(s, res.total);
  const pos = board.findIndex((r) => r.you);
  res.board = board; res.pos = pos;
  if (s.mode === 'quick') {
    res.credits = creditsForStage(pos, board.length, 'quick', crew, clean);
    this.save.credits = (this.save.credits || 0) + res.credits; this.persist();
    this.ui.showQuickResults(s, res);
    return;
  }
  // championship
  const ch = this.save.champ, R = ch.rally;
  for (const row of board) R.times[row.id] = (R.times[row.id] || 0) + row.time;
  R.stages.push({ ci: s.ci, board: board.map((r) => ({ id: r.id, t: r.time })) });
  ch.damage = JSON.parse(JSON.stringify(s.car.damage));
  res.credits = creditsForStage(pos, board.length, 'champ', crew, clean);
  this.save.credits = (this.save.credits || 0) + res.credits;
  ch.si++;
  this.persist();
  this.ui.showChampStageResults(s, res);
};

// ---- championship -------------------------------------------------------------
Game.prototype.champNew = function (o) {
  const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const worlds = o.rallies === 5 ? [0, 2, 3, 5, 9] : o.rallies === 20 ? WORLDS.map((w, i) => i).slice(0, 20) : o.rallies === 'new' ? WORLDS.map((w, i) => i).slice(10, 20) : order;
  this.save.champ = {
    cls: o.cls, diff: o.diff, len: o.len, worlds, ri: 0, si: 0, seed: 's' + Date.now(),
    points: {}, wins: {}, history: [], rally: null, damage: null, tires: 'all', vehicle: o.vehicle, done: false,
  };
  for (const c of CREWS) { this.save.champ.points[c.id] = 0; this.save.champ.wins[c.id] = 0; }
  this.persist();
};
Game.prototype.champStages = function () { const ch = this.save.champ; const W = WORLDS[ch.worlds[Math.min(ch.ri, ch.worlds.length - 1)]]; return stagePicks(ch.len, W.courses.length); };
Game.prototype.champBeginRally = function () {
  const ch = this.save.champ;
  if (!ch.rally || ch.si === 0) { ch.rally = { times: {}, stages: [], pen: 0 }; ch.damage = null; }
  this.persist();
};
Game.prototype.champNextStage = function () {
  const ch = this.save.champ, wi = ch.worlds[ch.ri], picks = this.champStages();
  this.startStage({ wi, ci: picks[ch.si], mode: 'champ', vehicle: ch.vehicle, tires: ch.tires, damage: ch.damage, power: ch.si === picks.length - 1 });
};
Game.prototype.champFinishRally = function () {
  const ch = this.save.champ, R = ch.rally;
  const me = this.save.crew;
  if (R.pen) R.times[me] = (R.times[me] || 0) + R.pen;
  const order = Object.keys(R.times).sort((a, b) => R.times[a] - R.times[b]);
  const pts = {};
  order.forEach((id, k) => { pts[id] = POINTS[k] || 0; });
  // power stage bonus = fastest five on the final stage
  const last = R.stages[R.stages.length - 1];
  const ps = {};
  if (last) [...last.board].sort((a, b) => a.t - b.t).slice(0, 5).forEach((r, k) => { ps[r.id] = PS_POINTS[k]; });
  for (const id of order) ch.points[id] = (ch.points[id] || 0) + (pts[id] || 0) + (ps[id] || 0);
  ch.wins[order[0]] = (ch.wins[order[0]] || 0) + 1;
  const myPos = order.indexOf(me);
  const crew = this.playerCrew();
  const bonus = Math.round((500 + (POINTS[myPos] || 0) * 60) * (crew.credits || 1));
  this.save.credits = (this.save.credits || 0) + bonus;
  ch.history.push({ wi: ch.worlds[ch.ri], pos: myPos + 1, pts: (pts[me] || 0) + (ps[me] || 0), ps: ps[me] || 0, winner: order[0] });
  const summary = { order: order.map((id) => ({ id, time: R.times[id], pts: pts[id] || 0, ps: ps[id] || 0 })), myPos, bonus, wi: ch.worlds[ch.ri] };
  ch.ri++; ch.si = 0; ch.rally = null; ch.damage = null;
  if (ch.ri >= ch.worlds.length) {
    ch.done = true;
    const champOrder = Object.keys(ch.points).sort((a, b) => ch.points[b] - ch.points[a] || (ch.wins[b] || 0) - (ch.wins[a] || 0));
    ch.final = champOrder;
    if (champOrder[0] === me) { this.save.credits += 10000; ch.champion = true; }
    this.save.titles = (this.save.titles || 0) + (champOrder[0] === me ? 1 : 0);
  }
  this.persist();
  return summary;
};
// service park: repair costs in minutes
Game.prototype.serviceCosts = function () {
  const ch = this.save.champ, D = ch.damage || { engine: 0, steer: 0, susp: 0, body: 0, tires: [0, 0, 0, 0] };
  const crew = this.playerCrew(), k = crew.repair || 1;
  const m = (v, f) => Math.ceil(v * f * k);
  const W = D.wear || [0, 0, 0, 0];
  const tyres = D.tires.filter((t, i) => t > 0.3 || W[i] > 0.35).length;
  return [
    { id: 'engine', name: 'Engine / motor', dmg: D.engine, min: m(D.engine, 36) },
    { id: 'steer', name: 'Steering', dmg: D.steer, min: m(D.steer, 28) },
    { id: 'susp', name: 'Suspension', dmg: D.susp, min: m(D.susp, 32) },
    { id: 'body', name: 'Bodywork', dmg: D.body, min: m(D.body, 14) },
    { id: 'tires', name: 'Tyres & wheels', dmg: tyres / 4, min: crew.id === 'hedgerow' ? 0 : tyres * 3, count: tyres },
  ];
};
Game.prototype.applyService = function (sel, tires) {
  const ch = this.save.champ; const D = ch.damage || { engine: 0, steer: 0, susp: 0, body: 0, tires: [0, 0, 0, 0] };
  const budget = 30 + (this.playerCrew().service || 0);
  let used = 0;
  for (const c of this.serviceCosts()) if (sel[c.id]) {
    used += c.min;
    if (c.id === 'tires') { D.tires = [0, 0, 0, 0]; D.wear = [0, 0, 0, 0]; } else D[c.id] = 0;
  }
  if (tires && tires !== ch.tires && this.playerCrew().id !== 'hedgerow') used += 4;
  if (tires && tires !== ch.tires) D.wear = [0, 0, 0, 0];      // a new compound means fresh tyres
  ch.tires = tires || ch.tires;
  const late = Math.max(0, used - budget);
  if (late > 0) ch.rally.pen = (ch.rally.pen || 0) + late * 10;
  ch.damage = D;
  this.persist();
  return { used, late, budget };
};

// ---- 52_garage.js
// ============================================================================
//  Garage: showroom + performance mods + paint + accessories + setup
// ============================================================================
Game.prototype.openShowroom = function (vid) {
  const old = this.session; this.session = null; this.disposeSession(old);
  this.hud.show(false);
  const scene = this.scene; scene.clear(); scene.fog = new THREE.Fog('#b9c6a4', 14, 34);
  scene.background = new THREE.Color('#b9c6a4');
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: '#8f9a80', roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight('#f2f6ff', '#6d7862', 1.5));
  const key = new THREE.DirectionalLight('#fff4e2', 3.2); key.position.set(4, 7, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  const kc = key.shadow.camera; kc.left = -4; kc.right = 4; kc.top = 4; kc.bottom = -4; kc.near = 1; kc.far = 20; key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9fd0ff', 1.6); rim.position.set(-5, 3, -4); scene.add(rim);
  // studio reflections
  try {
    const env = new THREE.Scene(); env.background = new THREE.Color('#202a24');
    for (const [x, y, z, w, h] of [[0, 6, 0, 8, 4], [6, 3, 0, 3, 5], [-6, 3, 2, 3, 5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p); }
    if (this.showEnv) this.showEnv.dispose();
    this.showEnv = this.pmrem.fromScene(env, 0.04); scene.environment = this.showEnv.texture;
  } catch (e) {}
  Object.assign(this.post.grade, { exposure: 1.1, sat: 1.05, contrast: 1.04, warm: 0.0, vig: 0, bloom: 0 });
  this.showroom = { t: 0, M: null, vid: null };
  this.setShowroomVehicle(vid);
};
Game.prototype.setShowroomVehicle = function (vid) {
  const sr = this.showroom; if (!sr) return;
  if (sr.M) { this.scene.remove(sr.M.root); disposeVehicle(sr.M); }
  const veh = VEHICLE_BY_ID[vid]; const gar = garageOf(this.save, vid); const crew = this.playerCrew();
  const p = gar.paint || {};
  const livery = { primary: p.primary || veh.paint[0], secondary: p.secondary || veh.paint[1], number: p.number || 7, rim: p.rim || '#c9ccd1', pattern: p.pattern || 'solid', finish: p.finish, acc: gar.acc };
  const M = buildVehicleModel(veh, livery, crew.colors);
  if (gar.dirt) { M.dirt = gar.dirt.v || 0; M.dirtCol.set(gar.dirt.c || '#8a7a60'); }
  const fake = { damage: { engine: 0, steer: 0, susp: 0, body: 0, tires: [0, 0, 0, 0] }, wheelSurf: [0, 0, 0, 0], N: 0, speed: 0, inWater: 0, brakeLight: 0 };
  updateVehicleLook(M, fake, 0, { paused: true });
  M.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  M.root.position.set(0, 0, 0);
  const rot = sr.M ? sr.M.root.rotation.y : 0.6;
  M.root.rotation.y = rot;
  this.scene.add(M.root);
  for (const w of M.wheels) w.pivot.position.y = w.restY;
  sr.M = M; sr.vid = vid;
};
Game.prototype.closeShowroom = function () {
  if (!this.showroom) return;
  if (this.showroom.M) disposeVehicle(this.showroom.M);
  this.showroom = null;
  this.camera.clearViewOffset();
};
Game.prototype.updateShowroom = function (dt) {
  const sr = this.showroom; if (!sr || !sr.M) return;
  sr.t += dt;
  if (!sr.drag) sr.M.root.rotation.y += dt * 0.35;
  const veh = sr.M.veh, side = window.innerWidth > window.innerHeight * 1.1, pw = side ? Math.min(560, window.innerWidth * (window.innerHeight <= 480 ? 0.62 : 1)) : 0, d = Math.max(5, veh.dims[0] * 2.2 + 1.6) * clamp(window.innerHeight / Math.max(1, window.innerWidth - pw), 1, 2.3);
  const cam = this.camera;
  cam.position.set(d * 0.92, 1.5 + veh.dims[2] * 0.35, d * 0.55);
  cam.up.set(0, 1, 0); cam.lookAt(0, veh.dims[2] * 0.42, 0);
  if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); }
  // push the car out from under the side panel
  const w = window.innerWidth, h = window.innerHeight;
  if (side) cam.setViewOffset(w, h, pw / 2, 0, w, h);
  else cam.setViewOffset(w, h, 0, h * 0.33, w, h);
  if (sr.M.extras.flag) sr.M.extras.flag.rotation.y = Math.PI / 2 + Math.sin(sr.t * 3) * 0.2;
  if (sr.M.extras.beacon) sr.M.extras.beacon.rotation.y += dt * 9;
};

// ---- UI -----------------------------------------------------------------------
UI.prototype.act_garage = function () {
  const g = this.g;
  this.gsel = this.gsel || { vid: VEHICLE_BY_ID[g.save.vehicle] && READY_CLASSES.includes(VEHICLE_BY_ID[g.save.vehicle].cls) ? g.save.vehicle : 'fairway_flyer', tab: 'perf' };
  g.openShowroom(this.gsel.vid);
  this.showGarage();
};
UI.prototype.showGarage = function () {
  const g = this.g, sel = this.gsel, veh = VEHICLE_BY_ID[sel.vid], gar = garageOf(g.save, sel.vid), cr = g.save.credits || 0, top = this.root.scrollTop, again = this.gshown === sel.vid + sel.tab && !!this.root.querySelector('.garage'); this.gshown = sel.vid + sel.tab;
  const tabs = [['perf', 'Parts'], ['paint', 'Paint'], ['acc', 'Extras'], ['setup', 'Setup']].map(([id, n]) => `<button class="gt ${sel.tab === id ? 'on' : ''}" data-act="gtab" data-t="${id}">${n}</button>`).join('');
  const price = (c) => `${fmtNum(c)} credits`;
  let body = '';
  if (sel.tab === 'perf') {
    const P = makeCarParams(veh, { mods: gar.mods, setup: gar.setup, acc: gar.acc }), P0 = makeCarParams(veh, {});
    const row = (n, a, b, unit, dec) => `<div class="pstat"><span>${n}</span><b>${a.toFixed(dec || 0)}${unit}</b>${Math.abs(a - b) > 0.01 ? `<em>${a > b ? '+' : ''}${(a - b).toFixed(dec || 0)}</em>` : ''}</div>`;
    const a60 = accelTime(P), a60b = accelTime(P0), mast = masteryOf(gar.log), L = gar.log;
    body = `<div class="pstats">${row('Top speed', P.vTop * 3.6, P0.vTop * 3.6, ' km/h')}${row('Power', P.power / 1000, P0.power / 1000, ' kW', 1)}${row('Weight', P.mass, P0.mass, ' kg')}${row('Toughness', P.dur * 100, P0.dur * 100, '%')}${a60 ? row('0 to 60 km/h', a60, a60b, ' s', 1) : ''}${row('Power to weight', P.power / P.mass, P0.power / P0.mass, ' W/kg')}</div>
      <p class="dim spec">${escHtml([P.gb.name, veh.drive === 'AWD' ? 'four-wheel drive' : 'rear-wheel drive', P.turbo && 'turbo', P.electric && 'regenerative braking', P.pivot && 'turns on the spot'].filter(Boolean).join(', '))}</p>
      ${MODS.map((m) => { const lv = gar.mods[m.id] || 0, next = m.cost[lv]; return `<div class="mod"><span><b>${escHtml(m.name)}</b><small>${escHtml(lv ? m.eff[lv - 1] : m.desc)}</small></span><span class="pips" title="${lv} of 3">${[0, 1, 2].map((k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span>${lv < 3 ? `<button class="buy ${cr >= next ? '' : 'poor'}" data-act="buymod" data-id="${m.id}">${price(next)}</button>` : '<span class="maxed">Fully built</span>'}</div>`; }).join('')}
      <h4>This vehicle so far</h4><div class="logbook">${L.stages ? `<span>${L.km.toFixed(1)} km</span><span>${L.stages} stage${L.stages === 1 ? '' : 's'}</span><span>${L.wins || 0} won</span><span>${Math.round(L.top || 0)} km/h at best</span><span>${(L.air || 0).toFixed(0)} s in the air</span>` : '<span>Not driven yet.</span>'}<em>Mastery ${mast.lv} of 5${mast.lv ? ', pays ' + Math.round(mast.bonus * 100) + '% more credits' : ''}${mast.next ? '. Next level at ' + mast.next + ' km' : ''}.</em></div>`;
  } else if (sel.tab === 'paint') {
    const p = gar.paint, dirt = gar.dirt ? gar.dirt.v : 0;
    const sw = (key, cur, list) => `<div class="swatches">${list.map((c) => `<button class="sw ${cur === c ? 'on' : ''}" style="background:${c}" data-act="gpaint" data-key="${key}" data-val="${c}" aria-label="${c}"></button>`).join('')}</div>`, seg = (key, cur, list) => `<div class="seg wrap">${list.map((x) => `<button class="${cur === x.id ? 'on' : ''}" data-act="gpaint" data-key="${key}" data-val="${x.id}">${x.name}</button>`).join('')}</div>`;
    body = `<h4>Main color</h4>${sw('primary', p.primary || veh.paint[0], PALETTE)}<h4>Second color</h4>${sw('secondary', p.secondary || veh.paint[1], PALETTE)}<h4>Rims</h4>${sw('rim', p.rim || '#c9ccd1', RIMS)}
      <h4>Pattern</h4>${seg('pattern', p.pattern || 'solid', PATTERNS)}<h4>Finish</h4>${seg('finish', p.finish || 'gloss', FINISHES)}
      <h4>Race number</h4><div class="numrow"><button class="btn small" data-act="gnum" data-d="-1" aria-label="One lower">−</button><b>${p.number || 7}</b><button class="btn small" data-act="gnum" data-d="1" aria-label="One higher">+</button><button class="btn small" data-act="gnum" data-d="10">+10</button></div>
      <h4>Mud</h4><div class="numrow"><span>${dirt > 0.05 ? Math.round(dirt * 100) + '% dirty' : 'Clean'}</span>${dirt > 0.05 ? '<button class="btn small" data-act="gwash">Wash it, 50 credits</button>' : ''}</div>
      <h4>Horn</h4><div class="seg wrap">${HORNS.map((x) => `<button class="${(gar.horn || 'beep') === x.id ? 'on' : ''}" data-act="ghorn" data-val="${x.id}">${x.name}</button>`).join('')}</div>`;
  } else if (sel.tab === 'acc') {
    body = ACCESSORIES.map((a) => { const own = gar.owned[a.id], on = gar.acc[a.id]; return `<div class="mod"><span><b>${escHtml(a.name)}</b><small>${escHtml(a.desc)}</small></span><span></span>${own ? `<button class="buy ${on ? 'on' : ''}" data-act="gacc" data-id="${a.id}">${on ? 'Take off' : 'Fit it'}</button>` : `<button class="buy ${cr >= a.cost ? '' : 'poor'}" data-act="buyacc" data-id="${a.id}">${price(a.cost)}</button>`}</div>`; }).join('');
  } else {
    const su = gar.setup, segS = (key, vals, cur, act) => `<div class="seg">${vals.map(([v, n]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-act="${act || 'gset'}" data-key="${key}" data-val="${v}">${n}</button>`).join('')}</div>`;
    body = `<h4>Set everything for</h4><div class="seg wrap">${Object.keys(SETUP_PRESETS).map((k) => `<button data-act="gpreset" data-val="${k}">${SETUP_PRESETS[k].name}</button>`).join('')}<button data-act="gpreset" data-val="reset">Back to standard</button></div>
      <h4>Gearing</h4><p class="dim">Short pulls harder. Long goes faster flat out.</p>${segS('gear', [[-1, 'Short'], [-0.5, 'Shorter'], [0, 'Standard'], [0.5, 'Longer'], [1, 'Long']], su.gear || 0, 'ggear')}
      <h4>Differential</h4><p class="dim">Open turns in sharply but spins the inside wheel. Locked finds grip anywhere but pushes wide.</p>${segS('diff', [['open', 'Open'], ['lsd', 'Limited slip'], ['locked', 'Locked']], su.diff || 'lsd')}
      <h4>Brake balance</h4><p class="dim">To the rear turns the car as you brake. To the front keeps it straight.</p>${segS('bias', [[0.54, 'Rear'], [0.58, '58% front'], [0.62, '62% front'], [0.66, '66% front'], [0.7, 'Front']], su.bias != null ? su.bias : 0.62)}
      <h4>Steering</h4>${segS('steer', [[-1, 'Slow'], [0, 'Standard'], [1, 'Quick']], su.steer || 0)}
      <h4>Ride height</h4><p class="dim">Low sits down on tarmac. High clears rocks and takes big landings.</p>${segS('ride', [[-1, 'Low'], [0, 'Standard'], [1, 'High']], su.ride || 0)}
      <h4>Springs</h4><p class="dim">Soft rides bumps and jumps. Hard leans less on smooth roads.</p>${segS('springs', [[-1, 'Soft'], [0, 'Medium'], [1, 'Hard']], su.springs || 0)}
      <h4>Tyres</h4><p class="dim">For quick races and time trials. In a championship you choose them rally by rally.</p><div class="seg wrap">${Object.keys(TIRES).map((k) => `<button class="${(gar.tires || 'all') === k ? 'on' : ''}" data-act="gtyre" data-val="${k}">${TIRES[k].name}</button>`).join('')}</div>`;
  }
  this.screen(`<div class="garage"><div class="g-panel">
    ${pageHead('Garage', 'gback', `<span class="right">${fmtNum(cr)} credits</span>`)}
    <div class="g-veh"><span><b>${escHtml(veh.name)}</b><small>${escHtml(veh.desc)}</small></span><button class="btn small" data-act="gpick">Change vehicle</button></div>
    <div class="gtabs">${tabs}</div>
    <div class="g-body">${body}</div>
    <button class="btn big go" data-act="guse">Drive this one</button>
  </div></div>`, 'garage-screen');
  if (again) this.root.scrollTop = top;
};
UI.prototype.act_gback = function () {
  const g = this.g, b = g.garageBack; g.thumbs.forget(this.gsel.vid); g.closeShowroom();
  if (b) { g.garageBack = null; g.toMenuQuiet(); this.hideAll(); b(); return; }
  g.toMenu();
};
UI.prototype.act_gpick = function () { const g = this.g, back = () => { g.openShowroom(this.gsel.vid); this.showGarage(); }; g.closeShowroom(); g.kmenu.vehicles(back, (id) => { g.kmenu.close(); this.gsel.vid = id; back(); }); };
UI.prototype.act_gtab = function (d) { this.gsel.tab = d.t; this.showGarage(); };
UI.prototype.short = function (cost) { this.g.toast(`That costs ${fmtNum(cost)} credits and you have ${fmtNum(this.g.save.credits || 0)}. Every finished race pays some.`); };
UI.prototype.act_buymod = function (d) {
  const g = this.g, gar = garageOf(g.save, this.gsel.vid), m = MODS.find((x) => x.id === d.id), lv = gar.mods[m.id] || 0, cost = m.cost[lv];
  if (lv >= 3) return;
  if ((g.save.credits || 0) < cost) return this.short(cost);
  g.save.credits -= cost; gar.mods[m.id] = lv + 1; g.persist();
  g.toast(`${m.name}: level ${lv + 1} of 3 fitted`);
  this.showGarage();
};
UI.prototype.act_buyacc = function (d) {
  const g = this.g, gar = garageOf(g.save, this.gsel.vid), a = ACCESSORIES.find((x) => x.id === d.id);
  if ((g.save.credits || 0) < a.cost) return this.short(a.cost);
  g.save.credits -= a.cost; gar.owned[a.id] = true; gar.acc[a.id] = true; g.persist();
  g.setShowroomVehicle(this.gsel.vid); this.showGarage();
};
UI.prototype.act_gacc = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); gar.acc[d.id] = !gar.acc[d.id]; this.g.persist(); this.g.setShowroomVehicle(this.gsel.vid); this.showGarage(); };
UI.prototype.act_gpaint = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); gar.paint[d.key] = d.val; this.g.persist(); this.g.setShowroomVehicle(this.gsel.vid); this.showGarage(); };
UI.prototype.act_gnum = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); let n = (gar.paint.number || 7) + +d.d; if (n > 99) n = 1; if (n < 1) n = 99; gar.paint.number = n; this.g.persist(); this.g.setShowroomVehicle(this.gsel.vid); this.showGarage(); };
UI.prototype.act_ghorn = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); gar.horn = d.val; this.g.persist(); if (this.g.audio) this.g.audio.horn(d.val); this.showGarage(); };
UI.prototype.act_ggear = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); gar.setup.gear = +d.val; this.g.persist(); this.showGarage(); };
UI.prototype.act_gset = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); gar.setup[d.key] = d.key === 'diff' ? d.val : +d.val; this.g.persist(); this.showGarage(); };
UI.prototype.act_gpreset = function (d) {
  const gar = garageOf(this.g.save, this.gsel.vid);
  if (d.val === 'reset') gar.setup = { gear: 0 };
  else { const p = SETUP_PRESETS[d.val]; gar.setup = { gear: p.gear, diff: p.diff, bias: p.bias, steer: p.steer, ride: p.ride, springs: p.springs }; this.g.toast(p.name + ' setup applied'); }
  this.g.persist(); this.showGarage();
};
UI.prototype.act_gwash = function () {
  const g = this.g, gar = garageOf(g.save, this.gsel.vid);
  if ((g.save.credits || 0) < 50) return this.short(50);
  g.save.credits -= 50; gar.dirt = { v: 0, c: '#8a7a60' }; g.persist(); g.toast('Washed');
  g.setShowroomVehicle(this.gsel.vid); this.showGarage();
};
UI.prototype.act_gtyre = function (d) { const gar = garageOf(this.g.save, this.gsel.vid); gar.tires = d.val; this.g.persist(); this.showGarage(); };
UI.prototype.act_guse = function () {
  const g = this.g, id = this.gsel.vid; g.pick.veh = id; g.save.vehicle = id; g.persist();
  if (!g.garageBack) g.toast(VEHICLE_BY_ID[id].name + ' is ready for your next race'); this.act_gback();
};


Game.prototype.rumble = function (strong, weak, ms) {
  if (!this.settings.rumble) return;
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected || !p.vibrationActuator) continue;
      p.vibrationActuator.playEffect('dual-rumble', { duration: ms || 120, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }).catch(() => {});
    }
  } catch (e) {}
};

// ---- 53_replay.js
// ============================================================================
//  Replays: record the run at 20 Hz, play it back with TV-style cameras
// ============================================================================
Game.prototype.recordFrame = function (s, dt) {
  if (s.phase !== 'run' && s.phase !== 'finish') return;
  s.repT = (s.repT || 0) + dt;
  if (s.repT < 0.05) return;
  s.repT = 0;
  const c = s.car;
  (s.rep || (s.rep = [])).push([s.t + s.finT, c.x, c.y, c.z, c.yaw, c.gF, c.gR, c.steer, c.u, c.air > 0.05 ? 1 : 0, c.vx, c.vz, c.thr, c.aLat, c.aLong, c.skid, c.vy]);
};
Game.prototype.startReplay = function () {
  const s = this.session; if (!s || !s.rep || s.rep.length < 4) { this.toast('There is no replay for this run. Drive a little further and one is kept.'); return; }
  this.resultsHTML = this.ui.root.innerHTML; this.resultsCls = this.ui.root.className;
  this.ui.hideAll();
  const c = s.car;
  s.replay = { t: s.rep[0][0], k: 0, speed: 1, playing: true, auto: true, camT: 0, proxy: {
    P: c.P, st: s.st, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, u: 0, vl: 0, gF: 0, gR: 0, steer: 0, thr: 0, brk: 0, air: 0, N: 1, skid: 0, spin: 0,
    aLat: 0, aLong: 0, bump: 0, bumpV: 0, tilt: 0, blades: c.blades, damage: c.damage, offRoad: 0, inWater: 0, rpm: 0.4,
    wheelH: new Float32Array(4), wheelSurf: new Uint8Array(4), wheelRoad: new Float32Array(4), wheelRot: new Float32Array(4), q: {}, wq: [{}, {}, {}, {}], roadIdx: 0,
    get speed() { return Math.hypot(this.vx, this.vz); } } };
  s.marks.reset(); s.fx.clear();
  if (s.caller) try { speechSynthesis.cancel(); } catch (e) {}
  this.rig.set(CAMERAS.findIndex((v) => v.id === 'tv'));
  $('#replay').classList.add('show');
  this.updateReplayBar();
};
Game.prototype.stopReplay = function () {
  const s = this.session; if (!s || !s.replay) return;
  s.replay = null; this.repEnd = performance.now();
  $('#replay').classList.remove('show');
  if (this.audio) this.audio.stopEngine();
  this.ui.root.className = this.resultsCls || 'screen show clear';
  this.ui.root.innerHTML = this.resultsHTML || '';
};
Game.prototype.updateReplayBar = function () {
  const s = this.session; if (!s || !s.replay) return;
  const R = s.replay;
  $('#rp-play').textContent = R.playing ? 'Pause' : 'Play';
  $('#rp-speed').textContent = 'Speed ' + R.speed + '×';
  $('#rp-cam').textContent = R.auto ? 'View: TV' : 'View: ' + this.rig.view.name;
};
Game.prototype.replayFrame = function (s, dt) {
  const R = s.replay, F = s.rep, p = R.proxy, st = s.st;
  if (R.playing) R.t += dt * R.speed;
  const t1 = F[F.length - 1][0];
  if (R.t >= t1) { R.t = F[0][0]; R.k = 0; s.marks.reset(); }
  while (R.k < F.length - 2 && F[R.k + 1][0] <= R.t) R.k++;
  while (R.k > 0 && F[R.k][0] > R.t) R.k--;
  const a = F[R.k], b = F[R.k + 1], f = clamp((R.t - a[0]) / Math.max(1e-3, b[0] - a[0]), 0, 1);
  const L = (i) => a[i] + (b[i] - a[i]) * f;
  p.x = L(1); p.y = L(2); p.z = L(3); p.yaw = a[4] + wrapAngle(b[4] - a[4]) * f;
  p.gF = L(5); p.gR = L(6); p.steer = L(7); p.u = L(8); p.air = a[9] && b[9] ? 0.3 : 0; p.N = p.air ? 0 : 1;
  p.vx = L(10); p.vz = L(11); p.thr = L(12); p.aLat = L(13); p.aLong = L(14); p.skid = L(15); p.vy = L(16);
  // wheels: ground heights + surfaces under each contact
  const P = p.P, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -fz, rz = fx;
  st.locate(p.x, p.z, p.roadIdx, 40, p.q); p.roadIdx = p.q.i;
  for (let w = 0; w < 4; w++) {
    const ox = w < 2 ? P.a : -P.b, oy = P.three && w < 2 ? 0 : (w & 1 ? 1 : -1) * P.track * 0.5;
    const q = st.query(p.x + fx * ox + rx * oy, p.z + fz * ox + rz * oy, p.roadIdx, p.wq[w]);
    p.wheelH[w] = q.h; p.wheelSurf[w] = q.surf; p.wheelRoad[w] = q.onRoad;
    p.wheelRot[w] += (p.u / (w < 2 ? P.wr[0] : P.wr[1])) * dt * R.speed * (R.playing ? 1 : 0);
  }
  p.offRoad = p.wheelRoad[2] > 0 ? 0 : 1;
  p.inWater = p.wheelSurf[2] === SURF.WATER ? 1 : 0;
  if (R.playing) carEffects(s.fx, s.marks, p, dt * R.speed, 0.8, s.veh.cls === 'mower');
  s.fx.update(dt * (R.playing ? R.speed : 0));
  poseVehicle(s.M, p, dt);
  if (R.auto) {
    R.camT -= dt;
    if (R.camT <= 0) { R.camT = 5 + Math.random() * 4; const pool = ['tv', 'tv', 'cinematic', 'heli', 'chase', 'drone', 'chase_low', 'wheel_fl', 'hood']; this.rig.set(CAMERAS.findIndex((v) => v.id === pool[(Math.random() * pool.length) | 0])); this.updateReplayBar(); }
  }
  this.rig.update(dt, p, s.M, st);
  s.view.update(dt, this.clock, p, this.camera.position);
  if (s.weather) s.weather.update(dt, this.camera.position, { x: p.vx, z: p.vz });
  if (this.audio && this.audio.eng) this.audio.updateEngine(p, 0, dt);
  $('#rp-time').textContent = fmtTime(Math.max(0, R.t)) + ' / ' + fmtTime(t1);
};

UI.prototype.act_replay = function () { this.g.audio && this.g.audio.startEngine(this.g.session ? this.g.session.veh.engine : 'single'); this.g.startReplay(); };

// ---- 54_vehicle_life.js
// ============================================================================
//  Vehicle events (shifts, turbo, backfires, sparks), logbook and mastery
// ============================================================================
Game.prototype.vehicleEvent = function (s, e) {
  const car = s.car, P = car.P, M = s.M, a = this.audio;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  const ex = M.mounts.exhaust || [-(P.wid || 1) * 0.25, Math.max(0.35, P.wr[1] * 0.9), -(P.len || 2) * 0.5];
  // exhaust in world space (local +x is left, so world = forward*z - right*x)
  const rx = -fz, rz = fx;
  const wx = car.x + fx * ex[2] - rx * ex[0], wz = car.z + fz * ex[2] - rz * ex[0], wy = car.y - P.veh.cg + ex[1];
  switch (e.type) {
    case 'shift':
      a.shift(e.up);
      if (e.up && !P.electric) for (let k = 0; k < 3; k++) s.fx.emit(wx, wy, wz, car.vx * 0.5 - fx * 1.5, 0.6, car.vz * 0.5 - fz * 1.5, P.diesel ? '#2c2c2c' : '#b8b8b8', 0.35, 0.8, -0.3, 1.2, 1.5, P.diesel ? 0.6 : 0.3);
      break;
    case 'bov': a.blowOff(e.v); break;
    case 'backfire': case 'misfire':
      a.pop(e.type === 'misfire');
      for (let k = 0; k < (e.type === 'backfire' ? 6 : 3); k++) s.fx.emit(wx, wy, wz, car.vx * 0.6 - fx * (2 + Math.random() * 3), Math.random(), car.vz * 0.6 - fz * (2 + Math.random() * 3), k < 2 ? '#fff1a8' : '#ff7a1a', 0.18 + Math.random() * 0.12, 0.12 + Math.random() * 0.1, 0, 2, 0.5, 1);
      if (e.type === 'misfire') s.fx.emit(wx, wy, wz, car.vx * 0.5, 0.8, car.vz * 0.5, '#3a3a3a', 0.5, 1.2, -0.3, 1, 1.6, 0.6);
      break;
    case 'overheat':
      this.hud.message('Engine overheating!', 'warn', 2.2); a.warn();
      if (s.caller) s.caller.say(P.ski ? 'Temperature! Find some snow' : 'Watch the temperature', true);
      break;
    case 'cleanland': if (car.speed > 8) this.hud.splitInfo('Clean landing', true); break;
    case 'hit':
      if (!e.soft && e.v > 5) {
        const n = Math.min(24, Math.round(e.v * 1.3));
        for (let k = 0; k < n; k++) s.fx.emit(e.x, car.y - P.veh.cg + 0.3 + Math.random() * 0.4, e.z, car.vx * 0.3 + (Math.random() - 0.5) * 7, 1 + Math.random() * 4, car.vz * 0.3 + (Math.random() - 0.5) * 7, Math.random() < 0.5 ? '#ffd27a' : '#fff4c2', 0.07, 0.25 + Math.random() * 0.3, 9.8, 0.3, 0, 1);
      }
      break;
  }
};
// per-frame exhaust smoke (diesel black under load, two-stroke blue haze), rim sparks on flats
Game.prototype.vehicleSmoke = function (s, dt, mul) {
  const car = s.car, P = car.P, M = s.M;
  if (!s.fx || P.electric) return;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), rx = -fz, rz = fx;
  const ex = M.mounts.exhaust || [-(P.wid || 1) * 0.25, Math.max(0.35, P.wr[1] * 0.9), -(P.len || 2) * 0.5];
  const wx = car.x + fx * ex[2] - rx * ex[0], wz = car.z + fz * ex[2] - rz * ex[0], wy = car.y - P.veh.cg + ex[1];
  let rate = 0, col = '#cfcfcf', size = 0.4, alpha = 0.18;
  if (P.diesel) { rate = 2 + car.thr * car.rpm * 22; col = '#262626'; size = 0.45; alpha = 0.35 + car.thr * 0.2; }
  else if (P.twoStroke) { rate = 1.5 + car.thr * 8; col = '#b9c8dd'; size = 0.5; alpha = 0.18; }
  else rate = car.speed < 2 ? 1.5 : 0;
  if (car.launchT > 0 || car.bogT > 0) rate += 15;
  let n = rate * dt * mul; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  for (let k = 0; k < n; k++) s.fx.emit(wx, wy, wz, car.vx * 0.4 - fx * 1.2 + (Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 0.4, car.vz * 0.4 - fz * 1.2 + (Math.random() - 0.5) * 0.4, col, size, 1.2 + Math.random(), -0.3, 1.0, 1.4, alpha);
  // rim sparks on a flat over hard ground
  if (car.speed > 3 && car.N > 0) for (let w = 0; w < 4; w++) {
    if (car.damage.tires[w] <= 0.9) continue;
    const sf = car.wheelSurf[w]; if (!(sf === SURF.TARMAC || sf === SURF.ROCKY || sf === SURF.ICE)) continue;
    if (Math.random() > dt * 30) continue;
    const ox = w < 2 ? P.a : -P.b, oy = (w & 1 ? 1 : -1) * P.track * 0.5;
    const px = car.x + fx * ox + rx * oy, pz = car.z + fz * ox + rz * oy;
    for (let k = 0; k < 3; k++) s.fx.emit(px, car.wheelH[w] + 0.05, pz, car.vx * 0.2 - fx * 4 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2, car.vz * 0.2 - fz * 4 + (Math.random() - 0.5) * 3, '#ffcf6b', 0.06, 0.25, 9.8, 0.3, 0, 1);
  }
};
// logbook: distance, stages, top speed, airtime; dirt carries over between sessions
Game.prototype.commitLog = function (s) {
  if (!s || s.mode === 'attract' || s.logged || !s.veh) return;
  s.logged = true;
  const gar = garageOf(this.save, s.veh.id), L = gar.log;
  const before = masteryOf(L).lv;
  L.km += (s.odo || 0) / 1000;
  L.top = Math.max(L.top || 0, (s.vmax || 0) * 3.6);
  L.air = (L.air || 0) + (s.air || 0);
  if (s.total != null) L.stages++;
  if (s.M) gar.dirt = { v: Math.round(s.M.dirt * 1000) / 1000, c: '#' + s.M.dirtCol.getHexString() };
  const after = masteryOf(L).lv;
  if (after > before) this.toast(s.veh.name + ' mastery level ' + after + ': +' + Math.round(after * 3) + '% credits with it');
  this.persist();
};
// stage finished: mastery credit bonus, logbook and wins
(function () {
  const orig = Game.prototype.onStageDone;
  Game.prototype.onStageDone = function (s, res) {
    const gar = garageOf(this.save, s.veh.id);
    CREDIT_BONUS.mul = 1 + masteryOf(gar.log).bonus;
    try { orig.call(this, s, res); } finally { CREDIT_BONUS.mul = 1; }
    if (res.pos === 0) gar.log.wins = (gar.log.wins || 0) + 1;
    this.commitLog(s);
  };
})();

// ---- 99_main.js
// ============================================================================
//  Boot + test hooks
// ============================================================================
Game.prototype.testStage = function (wi, ci, vid, cam) {
  const old = this.session; this.session = null; this.disposeSession(old);
  const s = this.buildSession(wi, ci, vid || 'fairway_flyer', 'quick');
  s.ap = new Autopilot(s.st, s.st.line, s.prof, s.P, 0.9);
  s.phase = 'run'; s.testAuto = true;
  this.session = s; this.ui.hideAll(); this.hud.setup(s); this.hud.show(true);
  this.rig.set(cam || 0);
  return { notes: s.st.notes.length, len: s.st.length, build: s.st.buildMs };
};
Game.prototype.testRun = function (sec, frameDt) {
  const s = this.session; if (!s) return null;
  const fdt = frameDt || 1 / 30, h = 1 / 120;
  for (let t = 0; t < sec; t += fdt) {
    for (let k = 0; k < Math.round(fdt / h); k++) {
      const inp = s.ap.control(s.car, h);
      const wasMode = s.mode; s.mode = 'quick';
      this.stepSession(s, h, inp);
      s.mode = wasMode;
      if (this.session !== s) return null;
    }
    if (s.caller) s.caller.enabled = false;
    this.recordFrame(s, fdt);
    carEffects(s.fx, s.marks, s.car, fdt, 1, s.veh.cls === 'mower'); this.vehicleSmoke(s, fdt, 1); s.fx.update(fdt);
    s.fx.mat.uniforms.uScale.value = this.pxScale * 0.5; s.fx.mat.uniforms.uLight.value = s.view.lightLevel || 1;
    poseVehicle(s.M, s.car, fdt);
    updateVehicleLook(s.M, s.car, fdt, { weather: s.st.course.weather, night: s.lights, fog: ['fog', 'rain', 'snow'].includes(s.st.course.weather) });
    this.rig.update(fdt, s.car, s.M, s.st);
    s.view.update(fdt, this.clock += fdt, s.car, this.camera.position);
    if (s.weather) s.weather.update(fdt, this.camera.position, { x: s.car.vx, z: s.car.vz });
    this.hud.update(fdt, s);
  }
  return { s: s.maxS, t: s.t, speed: s.car.speed, phase: s.phase, pen: s.penalty };
};
Game.prototype.testReplay = function (sec) { const s = this.session; for (let t = 0; t < sec; t += 1 / 30) this.replayFrame(s, 1 / 30); return s.replay ? s.replay.t : null; };
// test helper: dress the current vehicle up (accessories / finish / damage / dirt) and rebuild its model
Game.prototype.testDress = function (o) {
  const s = this.session; if (!s) return;
  const lv = Object.assign({}, s.M.livery, o.livery || {});
  this.scene.remove(s.M.root); disposeVehicle(s.M);
  s.M = buildVehicleModel(s.veh, lv, s.crew.colors); this.scene.add(s.M.root);
  s.M.root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  if (o.dirt != null) { s.M.dirt = o.dirt; s.M.dirtCol.set(o.dirtCol || '#7a5a3a'); }
  if (o.damage) Object.assign(s.car.damage, o.damage);
  if (o.lights != null) { s.lights = o.lights; setVehicleLights(s.M, s.lights); s.head.intensity = s.lights ? s.headPow : 0; s.head.distance = s.lights ? 90 : 1; }
  return true;
};
Game.prototype.testRender = function () { this.post.render(this.scene, this.camera); return this.renderer.info.render; };

// ---- 60_rally_kit.js
// ============================================================================
//  Links to the shared rally kit (../rally-kit): more vehicles, off-road maps, detailed
//  scenery, selection screens, weapons, tutorial, engine sounds and film views
// ============================================================================
const Kit = window.RallyKit, RICH = Kit.makeRich(THREE);

// ---- weather and light, sorted for the race set-up screen
Object.assign(WEATHER, {
  intervals: { label: 'Sunny intervals', grip: 1, tarmacGrip: 1, sunMul: 0.8, fogFar: 0.95, tint: null, precip: null }, drizzle: { label: 'Drizzle', grip: 0.95, tarmacGrip: 0.86, sunMul: 0.42, fogFar: 0.75, tint: '#8f9aa4', precip: 'rain' },
  storm: { label: 'Storm', grip: 0.85, tarmacGrip: 0.7, sunMul: 0.2, fogFar: 0.45, tint: '#5f6872', precip: 'rain', wind: 2.2 }, gale: { label: 'Gale', grip: 0.99, tarmacGrip: 0.98, sunMul: 0.8, fogFar: 0.9, tint: '#a9b4be', precip: null, wind: 3 }, gusts: { label: 'Gusty', grip: 1, tarmacGrip: 1, sunMul: 0.95, fogFar: 1, tint: null, precip: null, wind: 1.6 },
  flurries: { label: 'Snow flurries', grip: 0.98, tarmacGrip: 0.92, sunMul: 0.6, fogFar: 0.8, tint: '#cdd6df', precip: 'snow' }, blizzard: { label: 'Blizzard', grip: 0.9, tarmacGrip: 0.78, sunMul: 0.3, fogFar: 0.26, tint: '#d4dce4', precip: 'snow', wind: 2 }, sleet: { label: 'Sleet', grip: 0.88, tarmacGrip: 0.72, sunMul: 0.3, fogFar: 0.5, tint: '#8c98a4', precip: 'rain' },
  mist: { label: 'Mist', grip: 0.98, tarmacGrip: 0.95, sunMul: 0.6, fogFar: 0.5, tint: '#ccd4da', precip: null }, thickfog: { label: 'Thick fog', grip: 0.96, tarmacGrip: 0.9, sunMul: 0.3, fogFar: 0.16, tint: '#bfc6cc', precip: null },
  heat: { label: 'Heat haze', grip: 0.97, tarmacGrip: 1.02, sunMul: 1.1, fogFar: 0.75, tint: null, precip: null }, sandstorm: { label: 'Sandstorm', grip: 0.94, tarmacGrip: 0.92, sunMul: 0.5, fogFar: 0.24, tint: '#c8985c', precip: null, wind: 2 },
});
const WX_GROUPS = [['Dry', ['clear', 'intervals', 'overcast']], ['Wet', ['drizzle', 'rain', 'storm', 'sleet']], ['Snow', ['flurries', 'snow', 'blizzard']], ['Wind', ['gusts', 'gale']], ['Heat and dust', ['heat', 'dust', 'sandstorm']], ['Fog', ['mist', 'fog', 'thickfog']]];
const lightOf = (b, o) => Object.assign({}, TOD[b], o); Object.assign(TOD, { dawn: lightOf('morning', { label: 'Dawn', elev: 9, sunInt: 1.7, sun: '#ffc896', horizon: '#f0c0a0', skyTop: '#5a78b8' }), afternoon: lightOf('day', { label: 'Afternoon', elev: 34, sunInt: 2.6, sun: '#fff0d4' }), sunset: lightOf('dusk', { label: 'Sunset', elev: 6, sunInt: 1.5, sun: '#ff9a5a' }) });
const TODS = ['dawn', 'morning', 'day', 'afternoon', 'dusk', 'sunset', 'night'].map((k) => [k, TOD[k].label]);

// ---- off-road maps: each borrows a country's land and roughens the road
// name | country | km | character | time | weather | surface | hills | bumps (cm) | jumps per km | fords per km | description
const OFFROAD_ROWS = `Bunker Quarry|montana|2.4|technical|day|clear|ROCKY|1.3|11|1.2|0|Benches of broken stone and no two of them level.
Bog Road Nine|scotland|2.2|twisty|morning|overcast|MUD|0.9|8|0.6|1.2|Peat, puddles and a road that was never really finished.
Moose Wallow|canada|2.6|mixed|day|clear|MUD|1.1|9|1|1.4|The wallow is in the road. So, sometimes, is the moose.
Great Sand Trap|morocco|3.0|jumps|dusk|clear|SAND|1.8|7|2.6|0|The biggest bunker in golf.
Cinder Cone Climb|iceland|2.3|technical|day|overcast|ROCKY|1.5|12|1|0.5|Black gravel, sharp edges, long views.
Red Dust Ridge|australia|2.8|jumps|dusk|dust|DIRT|1.7|9|2.4|0|Over the ridge, into the dust, over the ridge again.
Wadi Hook|morocco|2.5|twisty|morning|clear|SAND|1.1|9|1.2|1|A dry river with a memory of being wet.
Cloud Forest Slice|wales|2.2|twisty|morning|fog|MUD|1.4|9|0.8|1.2|You hear the trees before you see them.
Frozen Marsh|sweden|2.4|fast|night|snow|SNOW|0.7|6|0.8|0|Flat, white and full of tussocks.
Goat Track Gimme|greece|2.3|hairpins|day|clear|ROCKY|1.6|11|0.6|0|The goats use a different road.
Cactus Needle|mexico|2.6|mixed|day|clear|DIRT|1.3|9|1.6|0.6|Spines on both sides and ruts down the middle.
Elephant Walk|kenya|3.1|fast|morning|dust|DIRT|0.9|10|2|1|Follow the big footprints.
Logger's Lie|finland|2.5|jumps|day|overcast|GRAVEL|1.2|10|2.6|0.6|Ruts, stumps and brows.
Salt Crust|chile|3.0|fast|day|clear|ROCKY|0.7|7|1|0|Crunchy on top, uncertain below.
Andes Scree|argentina|2.7|technical|dusk|clear|ROCKY|1.9|11|1|0.8|Loose stones all the way up and all the way down.
Paddock to Peak|newzealand|2.6|mixed|morning|clear|GRASS|1.6|7|1.6|0.6|Starts in a field and ends in the sky.
Billabong Splash|australia|2.4|twisty|day|clear|MUD|0.8|8|1|2|More water than road for the middle mile.
Fjellvidde Trail|norway|2.5|mixed|day|snow|SNOW|1.5|9|1.2|0|High ground, deep snow, no barriers.
Karst Maze|croatia|2.2|technical|day|clear|ROCKY|1.2|12|0.6|0|White rock with a path scratched across it.
Last Rough|portugal|3.4|jumps|dusk|clear|DIRT|1.5|10|2.4|1.2|The long one. Everything the others have, twice.`;
(() => {
  const courses = OFFROAD_ROWS.split('\n').map((l, i) => { const a = l.split('|'); return { name: a[0], base: a[1], km: +a[2], char: a[3], tod: a[4], weather: a[5], surf: SURF[a[6]], hills: +a[7], bump: +a[8] / 100, jumps: +a[9], fords: +a[10], blurb: a[11], index: i, world: WORLDS.length, id: 'offroad-' + (i + 1), off: true }; });
  const W0 = WORLDS.find((w) => w.id === 'kenya'), off = Object.assign({}, W0, { id: 'offroad', name: 'Off-road', country: 'Off-road', flag: '⛰️', code: 'OFF', blurb: 'Quarries, bogs, dunes and goat tracks. Rougher, narrower and steeper than the rally stages.', index: WORLDS.length, courses, off: true });
  for (const c of courses) { const b = WORLDS.find((w) => w.id === c.base) || W0, R = b.road; c.land = Object.assign({}, b, { name: 'Off-road', country: b.country, flag: b.flag, courses, surface: c.surf, surfaceWas: b.surface, offroad: b.offroad, mix: [{ s: c.surf === SURF.MUD ? SURF.DIRT : SURF.MUD, perKm: 1.6, len: [25, 70] }, { s: c.surf === SURF.ROCKY ? SURF.GRAVEL : SURF.ROCKY, perKm: 1.2, len: [25, 80] }], road: Object.assign({}, R, { hw: [2.3, 2.7], maxGrade: 0.19, minSep: Math.max(28, R.minSep * 0.85), boundR: R.boundR }), terrain: Object.assign({}, b.terrain, { amp: b.terrain.amp * (0.8 + c.hills * 0.25) }), jumps: { perKm: c.jumps, h: [0.7, 1.7], w: [8, 14] }, fords: c.fords, bump: c.bump, props: Object.assign({}, b.props, { guardrail: 0, hay: 0.25, chevron: 0.3, stonewall: 0 }) }); }
  WORLDS.push(off); ALL_COURSES.push(...courses);
})();

// ---- fantasy maps: five made-up realms, each built on a real country's land with its own colours, sky and scenery
// name | realm | km | character | time | weather | surface | hills | bumps (cm) | jumps per km | fords per km | description
Object.assign(TOD, { faerie: lightOf('dusk', { label: 'Faerie light', elev: 9, sunInt: 1.6, sun: '#ffa8e0', horizon: '#d89ae0', skyTop: '#3a2a6a', hemiSky: '#d8b0ff', hemiGround: '#3a3050' }), ember: lightOf('dusk', { label: 'Ember sky', elev: 6, sunInt: 1.9, sun: '#ff7a30', horizon: '#e0582a', skyTop: '#3a0e0a', hemiSky: '#ff9a6a', hemiGround: '#3a1a10' }), moonlit: lightOf('night', { label: 'Moonlit', skyTop: '#08102a', horizon: '#2a3a6a', sunInt: 1.0, hemiSky: '#5a6aa8', hemiInt: 0.95 }) });
TODS.push(['faerie', 'Faerie light'], ['ember', 'Ember sky'], ['moonlit', 'Moonlit']);
const FANTASY_ROWS = `Toadstool Twist|fx-mush|2.3|twisty|faerie|fog|DIRT|1.0|7|0.6|0.6|Round the stems, under the caps, and never touch the red ones.
Spore Lantern Lane|fx-mush|2.5|mixed|moonlit|clear|DIRT|1.0|7|0.8|0.4|The mushrooms light the way. Mostly.
Gnome Ford|fx-mush|2.2|technical|morning|overcast|MUD|0.9|8|0.5|2|Three streams, two bridges and one very small toll keeper.
Puffball Hop|fx-mush|2.4|jumps|faerie|clear|GRASS|1.3|7|2|0.4|Crest after crest of soft green humps. Some of them sneeze.
Prism Run|fx-crystal|2.8|fast|moonlit|clear|SAND|1.2|7|1.2|0|Long lilac flats between spires that ring as you pass.
Shardfall Flats|fx-crystal|3.0|fast|day|clear|GRAVEL|0.9|7|1|0|Fast and open, with sharp things lying about.
Moonglass Canyon|fx-crystal|2.5|technical|moonlit|clear|ROCKY|1.5|8|0.8|0|The canyon floor is glass in places. You will find out which places.
Singing Spires|fx-crystal|2.7|mixed|dusk|dust|SAND|1.3|8|1.4|0|Wind through the crystals plays a tune nobody can name.
Dragon's Spine|fx-ember|3.0|jumps|ember|clear|ROCKY|1.9|9|2|0|Up and down the ridges of something that may only be asleep.
Cinder Gate|fx-ember|2.3|technical|sunset|dust|GRAVEL|1.4|9|0.8|0|Black gravel, red sky, and a gate nobody remembers building.
Ashfall Switchbacks|fx-ember|2.5|hairpins|ember|clear|GRAVEL|1.8|8|0.5|0|Hairpin after hairpin up a mountain that is still warm.
Wyrm Hollow|fx-ember|2.4|mixed|moonlit|clear|DIRT|1.5|9|1.2|0|A valley shaped like a sleeping tail. Keep the engine quiet.
Winterwisp Trail|fx-frost|2.4|twisty|night|snow|SNOW|1.0|6|0.6|0|Little lights follow the car. They are not headlights.
Frozen Harp|fx-frost|2.6|fast|dawn|clear|ICE|1.0|5|0.8|0|Across a lake of ice that hums under the tyres.
Rime Crown|fx-frost|2.8|technical|day|snow|SNOW|1.6|7|1|0|A climb to the frost queen's hill and a very cold way down.
Aurora Sledway|fx-frost|3.2|fast|night|clear|SNOW|1.3|6|1.4|0|The long one, under the lights in the sky.
Elder Oak Road|fx-gold|2.5|fast|dusk|clear|GRAVEL|1.0|6|0.6|0.4|Old paving under gold leaves, past trees older than the road.
Fairy Ring Sprint|fx-gold|2.1|twisty|faerie|fog|GRASS|0.9|6|0.5|0.4|Round and round the rings. Try not to wake anyone.
Lost Kingdom Stair|fx-gold|2.7|hairpins|afternoon|clear|TARMAC|1.8|8|0.8|0|Broken steps of an old road up to a castle nobody lives in.
Sunken Causeway|fx-gold|2.8|mixed|morning|fog|GRAVEL|0.8|8|0.8|2.4|A stone road across a drowned valley. The water is rising, slowly.`;
const FX_REALM = {
  'fx-mush': { base: 'japan', name: 'Mushroom Hollow', blurb: 'Toadstools taller than houses, violet trees and soft teal moss.', colors: { ground: '#2f6a4a', ground2: '#3d7a52', rock: '#6a6080', snow: '#ffffff', verge: '#5a3c5a', far: '#4a5a6a' }, far: '#5a4a7a',
    flora: [{ t: 'acacia', d: 1.2, near: 5, far: 170, sc: [0.8, 1.4] }, { t: 'cherry', d: 0.6, near: 5, far: 150, sc: [0.8, 1.3] }, { t: 'fern', d: 1.6, near: 2, far: 60, sc: [0.7, 1.3] }, { t: 'rock', d: 0.25, near: 3, far: 70, sc: [0.6, 1.4] }], ktree: { acacia: 'toadstool', cherry: 'glowleaf' }, building: 'hut' },
  'fx-crystal': { base: 'morocco', name: 'Crystal Wastes', blurb: 'Lilac sand and glass, with crystal spires that ring in the wind.', colors: { ground: '#b8a6c8', ground2: '#a898bc', rock: '#8878a0', snow: '#ffffff', verge: '#c8b4d0', far: '#9a8ab0' }, far: '#8a7aa8',
    flora: [{ t: 'saguaro', d: 1.4, near: 5, far: 180, sc: [0.8, 1.5] }, { t: 'rock', d: 0.9, near: 3, far: 120, sc: [0.6, 1.8] }], ktree: { saguaro: 'crystal' }, building: 'adobe' },
  'fx-ember': { base: 'iceland', name: 'Ember Peaks', blurb: 'Black ash slopes, red-leaved trees and a mountain that is still warm.', colors: { ground: '#3a2a26', ground2: '#4a3026', rock: '#2a2426', snow: '#ffffff', verge: '#5a2a1a', far: '#3a2420' }, far: '#4a2a22',
    flora: [{ t: 'maple', d: 0.9, near: 5, far: 160, sc: [0.8, 1.3] }, { t: 'pine', d: 0.5, near: 5, far: 150, sc: [0.8, 1.2] }, { t: 'rock', d: 1.0, near: 3, far: 120, sc: [0.6, 1.8] }], ktree: { maple: 'emberleaf', pine: 'deadtree' }, building: 'hut' },
  'fx-frost': { base: 'sweden', name: 'Frostfae Wood', blurb: 'White-barked trees with ice-blue leaves, deep snow and lights in the sky.', colors: { ground: '#dfe8f2', ground2: '#cfdceb', rock: '#7a8aa0', snow: '#ffffff', verge: '#a8b8cc', far: '#b0bfd4' }, far: '#a8b8d0',
    flora: [{ t: 'birch', d: 1.6, near: 4, far: 170, sc: [0.8, 1.4] }, { t: 'snowpine', d: 0.6, near: 5, far: 170, sc: [0.8, 1.3] }, { t: 'saguaro', d: 0.3, near: 5, far: 120, sc: [0.7, 1.2] }], ktree: { birch: 'frostleaf', saguaro: 'crystal' }, building: 'cabin', special: 'aurora' },
  'fx-gold': { base: 'wales', name: 'Goldleaf Vale', blurb: 'Emerald grass, golden trees and the broken roads of an old kingdom.', colors: { ground: '#3f7a2a', ground2: '#4f8a30', rock: '#a89a80', snow: '#ffffff', verge: '#9a7a4a', far: '#5a7a4a' }, far: '#6a8a5a',
    flora: [{ t: 'maple', d: 1.4, near: 5, far: 170, sc: [0.8, 1.4] }, { t: 'cherry', d: 0.15, near: 5, far: 140, sc: [0.8, 1.2] }, { t: 'bush', d: 1.0, near: 3, far: 80, sc: [0.6, 1.3] }, { t: 'rock', d: 0.3, near: 3, far: 80, sc: [0.6, 1.4] }], ktree: { maple: 'goldleaf', cherry: 'glowleaf' }, building: 'chalet' },
};
(() => {
  const courses = FANTASY_ROWS.split('\n').map((l, i) => { const a = l.split('|'); return { name: a[0], realm: a[1], km: +a[2], char: a[3], tod: a[4], weather: a[5], surf: SURF[a[6]], hills: +a[7], bump: +a[8] / 100, jumps: +a[9], fords: +a[10], blurb: a[11], index: i, world: WORLDS.length, id: 'fantasy-' + (i + 1), off: true, fan: true }; });
  const W0 = WORLDS.find((w) => w.id === 'japan'), fan = Object.assign({}, W0, { id: 'fantasy', name: 'Fantasy', country: 'Fantasy', flag: '✨', code: 'FAN', blurb: 'Toadstool forests, crystal wastes, ember peaks, frost woods and golden ruins.', index: WORLDS.length, courses, off: true, fantasy: true });
  for (const c of courses) { const X = FX_REALM[c.realm], b = WORLDS.find((w) => w.id === X.base) || W0, R = b.road; c.land = Object.assign({}, b, { name: X.name, country: X.name, flag: '✨', courses, fantasy: true, ktree: X.ktree, colors: X.colors, flora: X.flora, surface: c.surf, surfaceWas: b.surface, mix: [{ s: c.surf === SURF.MUD ? SURF.DIRT : SURF.MUD, perKm: 0.8, len: [25, 70] }], road: Object.assign({}, R, { hw: [2.6, 3.0], maxGrade: 0.16, minSep: Math.max(28, R.minSep * 0.9), boundR: R.boundR }), terrain: Object.assign({}, b.terrain, { amp: b.terrain.amp * (0.8 + c.hills * 0.25), waterType: b.terrain.waterType }), jumps: { perKm: c.jumps, h: [0.7, 1.6], w: [8, 14] }, fords: c.fords, bump: c.bump, farMountains: Object.assign({}, b.farMountains, { color: X.far }), props: Object.assign({}, b.props, { guardrail: 0, hay: 0.2, chevron: 0.4, stonewall: c.realm === 'fx-gold' ? 0.6 : 0, building: X.building, animals: null, special: X.special || null }) }); }
  WORLDS.push(fan); ALL_COURSES.push(...courses);
})();

// ---- vehicles from the shared garage
const KIT_CLASSES = [['early', 'Cars 1900 to 1929', 'Early car', 'Tall, thin-tyred and full of character.'], ['midcar', 'Cars 1930 to 1954', 'Classic car', 'Long wings, big lamps, proper springs at last.'], ['latecar', 'Cars 1955 to 1970', 'Sixties car', 'Chrome, fins and then a great deal of power.'], ['moto', 'Motorbikes', 'Motorbike', 'Two wheels, no rider, plenty of lean.'], ['pedal', 'Pedal bikes', 'Pedal bike', 'Light, quiet and better on the rough than you would think.'], ['balance', 'Balancers', 'Balancer', 'Two wheels side by side. Turns on the spot.'], ['hoverb', 'Hoverboards', 'Hoverboard', 'Some have wheels. The best ones do not.'], ['tank', 'Tanks', 'Tank', 'Tracks, turret, no hurry about anything.'], ['armour', 'Carriers and scouts', 'Carrier', 'Wheels or tracks, and usually something on the roof.'], ['bigrig', 'Artillery and support', 'Heavy', 'Long guns, rockets, cranes and lorries.'], ['scooter', 'Mobility Scooters', 'Mobility Scooter', 'Tiny, nimble and surprisingly determined.'], ['monster', 'Mini Monster Trucks', 'Mini Monster Truck', 'Small trucks on enormous tyres.'], ['tug', 'Airport and Works', 'Works vehicle', 'Baggage tugs, sweepers, forklifts and other people who should be at work.']];
for (const [id, name, one, desc] of KIT_CLASSES) { const c = { id, name, one, desc, kit: true, surf: [1, 0.96, 0.86, 0.8, 0.9, 0.88, 0.94, 0.96, 0.92, 0.5], crr: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }; CLASSES.push(c); CLASS_BY_ID[id] = c; READY_CLASSES.push(id); CLASS_CHAMP_NAME[id] = name + ' Cup'; }
const KSND = { flat4: 'flat6', kei3: 'four', tuk2: 'moto2', sled2: 'moto2', kart2: 'moto2' };
(() => {
  const ex = (v, k) => 1 - Math.exp(-v / k), r2 = (v) => +v.toFixed(2);
  const add = (s, cls, o) => { cls = s.ecls || cls; const v = Object.assign({ id: s.id, cls, name: s.name, model: 'kit', kit: s, year: s.year, desc: s.desc, group: s.group, kind: s.kind.replace(/^\d+ /, ''), fw: 0.46, paint: [s.c1, s.c2], engine: s.sound, dims: [s.L, s.W, s.H], ww: [0.18, 0.2] }, o, s.efit); VEHICLES.push(v); VEHICLE_BY_ID[v.id] = v; };
  for (const s of Kit.CLASSIC_LIST.all) { const bike = s.body === 'moto' || s.body === 'bike', bal = s.body === 'segway', hov = s.body === 'hover', flt = s.f.includes('float'), pw = s.hp / (s.small ? s.kg + 40 : s.kg) * 1000, mass = Math.round(Math.max(90, s.kg + (s.small ? 40 : 0))), g = s.grip / 0.98, adj = {}; for (let k = 0; k < 10; k++) adj[k] = r2(flt ? 0.82 / SURFACES[k].grip / [1, 0.96, 0.86, 0.8, 0.9, 0.88, 0.94, 0.96, 0.92, 0.5][k] : g * (k === 0 ? 1.02 : 0.92 + s.offroad * 0.2));
    add(s, s.body === 'moto' ? 'moto' : s.body === 'bike' ? 'pedal' : bal ? 'balance' : hov ? 'hoverb' : s.year < 1930 ? 'early' : s.year < 1955 ? 'midcar' : 'latecar', { mass, kw: r2(mass * (24 + 62 * ex(pw, 95)) / 1000), top: Math.round(66 + 70 * ex(s.kmh, 115)), wb: r2(Math.max(0.95, s.WB || 1)), tr: r2(Math.max(0.62, s.W * 0.84)), cg: s.small ? 0.42 : r2(Math.min(0.68, s.H * 0.36)), lock: bal || hov ? 46 : bike ? 34 : r2(30 + Math.max(0, 2.6 - s.WB) * 3), drive: s.drive === '4wd' ? 'AWD' : 'RWD', front: 0.45, dur: r2(0.5 + s.tough * 0.55), rough: r2(0.15 + s.offroad * 0.75), susp: [0.07, 0.15, 0.13, 0.45], wr: [s.wheelR || 0.15, s.wheelR || 0.15], surfAdj: adj, pivot: bal || hov, crrAdj: flt ? 0.35 : 1, gearbox: s.gears > 1 ? { type: 'manual', n: Math.max(2, s.gears), shift: s.year < 1940 ? 0.3 : 0.2 } : { type: 'single', name: flt ? 'No gears' : 'Single speed' } }); }
  for (const s of Kit.HEAVY_LIST) { const mass = Math.round(Math.min(3800, 600 + s.kg * 0.055 + (s.tons < 10 ? s.kg * 0.2 : 0))); add(s, /tanks/.test(s.group) ? 'tank' : /carriers|vehicles|Scouts/.test(s.group) ? 'armour' : 'bigrig', { mass, kw: r2(mass * (30 + Math.min(34, s.hp / s.tons * 0.6)) / 1000), top: Math.round(60 + 62 * ex(s.kmh, 90)), wb: r2(Math.max(1.4, s.WB)), tr: r2(s.W * 0.84), cg: r2(Math.min(0.85, s.H * 0.36)), lock: s.tracked ? 44 : 33, drive: 'AWD', front: 0.48, dur: r2(0.8 + s.tough * 0.62), rough: r2(0.3 + s.offroad * 0.68), susp: [0.08, 0.18, 0.15, 0.48], wr: [Math.max(0.2, s.wheelR), Math.max(0.2, s.wheelR)], pivot: s.tracked, surfAdj: { 1: 1.04, 2: 1.06, 4: 1.14, 5: 1.1, 7: 1.04, 8: 1.06 }, crrAdj: 0.75, weapon: s.weapon, gearbox: { type: 'manual', n: s.gears, shift: 0.26 }, gripR: 1 }); }
})();
let TREAD = null; const treadTex = () => { if (!TREAD) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#2b2d30'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#15171a'; g.fillRect(0, 0, 64, 14); g.fillStyle = '#4a4d52'; g.fillRect(4, 20, 24, 26); g.fillRect(36, 20, 24, 26); TREAD = new THREE.CanvasTexture(c); TREAD.wrapS = TREAD.wrapT = THREE.RepeatWrapping; TREAD.colorSpace = THREE.SRGBColorSpace; } const t = TREAD.clone(); t.needsUpdate = true; return t; };
function buildKitModel(M) {
  const v = M.veh, s = v.kit, mats = { paint: M.paint, trim: M.sec, chrome: M.chrome, black: M.black, rubber: M.tireMat, glass: MATS.kglass || (MATS.kglass = stdMat('#22323c', 0.06, 0.2, { transparent: true, opacity: 0.66, side: THREE.DoubleSide })), head: M.head, tail: M.tail, dark: MATS.kdark || (MATS.kdark = stdMat('#33363a', 0.5, 0.5)), brass: MATS.brass || (MATS.brass = stdMat('#d2a544', 0.25, 1)), seat: MATS.kseat || (MATS.kseat = stdMat('#6b3a22', 0.65)), wood: MATS.kwood || (MATS.kwood = stdMat('#9a6a3a', 0.7)), white: MATS.kwhite || (MATS.kwhite = stdMat('#f2f2ee', 0.8)), glow: MATS.kglow || (MATS.kglow = new THREE.MeshBasicMaterial({ color: '#35e0ff' })) };
  M.paint.side = M.sec.side = THREE.DoubleSide; if (s.tracked) { M.trackTex = treadTex(); mats.track = new THREE.MeshStandardMaterial({ map: M.trackTex, roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide }); } if (s.heavy && M.paint.clearcoat) { M.paint.clearcoat = 0; M.paint.roughness = 0.8; M.base.rough = 0.8; M.base.cc = 0; }
  const b = (s.heavy ? Kit.buildHeavy : Kit.buildClassic)(THREE, s, (n) => mats[n] || M.black), a = v.wb * (1 - v.fw), zc = a - v.wb / 2, K = new THREE.Group(); K.position.z = zc; M.B.add(K); K.add(b.body); M.kit = b; M.kitGroup = K; M.lean = b.lean || 0; M.balance = !!b.balance || s.body === 'segway'; const four = !s.small && !s.heavy && b.wheels.length >= 4;
  if (four) { const ord = (w) => (w.front ? 0 : 2) + (w.side > 0 ? 0 : 1); for (const w of b.wheels) { const k = ord(w); if (M.wheels[k]) { K.add(w.group); continue; } w.group.position.z += zc; M.root.add(w.group); M.wheels[k] = { pivot: w.group, spin: w.spin, front: w.front, side: w.side, r: w.r, x: w.x, z: w.z + zc, restY: w.group.position.y }; } }
  else { M.freeWheels = b.wheels; for (const w of b.wheels) if (!w.group.parent) K.add(w.group); if (b.fork && !b.fork.parent) K.add(b.fork); }
  for (const l of b.lights) M.lights.push(new THREE.Vector3(l[0], l[1], l[2] + zc)); const sy = b.seatY || s.H, hL = s.L / 2, W = s.W, rf = Math.max(0.6, s.small ? sy + 0.2 : s.H);
  Object.assign(M.mounts, { hood: [0, Math.max(0.5, s.small ? sy : s.H * 0.86), zc + hL * (s.small ? 0.1 : 0.42)], bumper: [0, Math.min(0.5, s.H * 0.4), zc + hL + 0.1], cockpit: [W * 0.18, Math.max(0.7, s.small ? sy + 0.1 : s.H * 0.8), zc + (s.heavy ? hL * 0.5 : hL * 0.12)], codriver: [-W * 0.18, Math.max(0.7, s.small ? sy + 0.1 : s.H * 0.8), zc + (s.heavy ? hL * 0.5 : hL * 0.12)], roof: [0, rf + 0.35, zc - hL * 0.2], rearlook: [0, rf * 0.8, zc - hL - 0.1], door: [W * 0.5 + 0.25, rf * 0.6, zc], wheelFL: [W * 0.5 + 0.4, 0.42, zc + hL * 0.6 - 0.7], wheelRR: [-W * 0.5 - 0.4, 0.46, zc - hL * 0.6 - 0.9] }); M.mounts.gun = [0, b.hoodY || s.H * 0.8, zc + hL * 0.45]; return true;
}
const k0_buildExtra = buildExtraModel; buildExtraModel = function (M) { return M.veh.kit ? buildKitModel(M) : k0_buildExtra(M); };
const k0_addAcc = addAccessories; addAccessories = function (M, acc, livery) { if (!M.veh.kit) k0_addAcc(M, acc, livery); };
const k0_pose = poseVehicle; poseVehicle = function (M, car, dt) {
  k0_pose(M, car, dt); if (!M.kit) return; const u = car.u || 0, k = 1 - Math.exp(-7 * dt), K = M.kitGroup, s = M.veh.kit; M.travel = (M.travel || 0) + u * dt;
  if (M.lean) { const t = clamp(Math.atan(car.aLat / 9.81) * M.lean, -0.85, 0.85); K.rotation.z += (t - K.rotation.z) * k; M.body.rotation.z *= 1 - k; } if (M.balance) K.rotation.x += (clamp(car.aLong * 0.035, -0.28, 0.28) - K.rotation.x) * k; if (M.kit.hover) K.position.y = 0.03 + Math.sin(performance.now() * 0.004) * 0.02;
  if (M.freeWheels) for (const w of M.freeWheels) { w.spin.rotation.x = M.travel / w.r; if (w.front && !M.kit.fork && !s.tracked) w.group.rotation.y = -car.steer; } if (M.kit.fork) M.kit.fork.rotation.y = -car.steer * 1.1; if (M.kit.crank && car.thr > 0.1) M.kit.crank.rotation.x += Math.min(Math.abs(u) / 3.2, 11) * dt; if (M.kit.steering) M.kit.steering.rotation.z = car.steer * 4; if (M.trackTex) M.trackTex.offset.y = (M.trackTex.offset.y + u * dt * 5) % 1; if (M.kit.radar) M.kit.radar.rotation.y += dt * 1.6;
};

// ---- build a stage in either direction, with its own weather and light
function flipStage(st) {
  const N = st.N, len = st.length, km = st.finishS - st.startS; for (const k of ['x', 'z', 'y', 'surf', 'hd', 'k', 'kv']) st[k].reverse(); for (let i = 0; i < N; i++) { st.hd[i] += Math.PI; st.k[i] = -st.k[i]; }
  for (const f of [...st.features, ...st.fords]) { f.i = N - 1 - f.i; f.s = f.i * DS; } st.startS = Math.max(50, len - st.finishS - 100); st.finishS = st.startS + km; st.stopS = Math.min(st.length - 25, st.finishS + 90); st.startIdx = st.idxAtS(st.startS); st.finishIdx = st.idxAtS(st.finishS); st.splits = [0.25, 0.5, 0.75].map((f) => st.startS + km * f);
  for (let i = 0; i < st.startIdx + 8; i++) if (st.surf[i] !== SURF.WATER) st.surf[i] = st.world.surface; st.hash = new SpatialHash(16); for (let i = 0; i < N - 1; i++) st.hash.insertBox(st.x[i], st.z[i], st.x[i + 1], st.z[i + 1], i); return st;
}
const TUTOR = { name: 'Tutorial Lane', km: 1.1, char: 'fast', tod: 'morning', weather: 'clear', index: 0, id: 'tutorial', off: false };
const variantOf = (C, o) => { const V = Object.assign({}, C, { src: C }); if (o.wx && o.wx !== 'default') { V.weather = o.wx; V.id += '~' + o.wx; } if (o.tod && o.tod !== 'default') { V.tod = o.tod; V.id += '~' + o.tod; } if (o.rev) V.id = V.id.replace(C.id, C.id + '-r'); return V; };
buildStageFull = function (wi, ci, quality, o) {
  o = o || {}; const W0 = o.tutorial ? Object.assign({}, WORLDS[0], WORLDS.find((w) => w.id === 'portugal'), { road: Object.assign({}, WORLDS[0].road, { hw: [3.4, 3.4], pStraight: 0.8, straight: [60, 160], grades: [0, 0, 0.02, 0.14, 0.26, 0.28, 0.2, 0.1], minSep: 40, boundR: 1400 }), jumps: { perKm: 0, h: [0.5, 0.6], w: [12, 14] }, fords: 0, mix: [] }) : WORLDS[wi], C0 = o.tutorial ? TUTOR : W0.courses[ci], W = C0.land || W0, t0 = performance.now();
  const st = generateStage(W, C0); if (o.rev) flipStage(st); st.course = variantOf(C0, o); st.world = W; st.terrain = new Terrain(st, (QUALITY_VERTS[quality] || QUALITY_VERTS.medium) * (st.real ? st.real.inter ? 2.8 : 1.7 : 1)); scatterStage(st); st.line = computeRacingLine(st, 0.9); st.refProfile = speedProfile(st, st.line, makeCarParams(VEHICLE_BY_ID.fairway_flyer, { weather: st.course.weather }), 0.92); st.notes = buildPaceNotes(st, st.refProfile); st.buildMs = performance.now() - t0; return st;
};

// ---- detailed scenery
const KTREE = { pine: 'pine', larch: 'larch', spruce: 'spruce', snowpine: 'snowpine', cedar: 'cedar', birch: 'birch', eucalyptus: 'eucalyptus', gum: 'gum', cypress: 'cypress', olive: 'olive', acacia: 'acacia', saguaro: 'saguaro', cherry: 'cherry', maple: 'maple', bamboo: 'bamboo' };
const KBUILD = { adobe: 'adobe', chalet: 'chalet', farmhouse: 'farmhouse', hut: 'hut', redcottage: 'redcottage', shed: 'shed', villa: 'villa', pagoda: 'jhouse', cabin: 'cabin' };
const KBIO = { monaco: 'alpine', sweden: 'snow', mexico: 'desert', portugal: 'med', kenya: 'savanna', finland: 'forest', greece: 'med', wales: 'forest', japan: 'forest', australia: 'desert', scotland: 'links', montana: 'meadow', iceland: 'volcanic', chile: 'desert', norway: 'snow', croatia: 'med', argentina: 'savanna', newzealand: 'meadow', morocco: 'desert', canada: 'forest' };
const richQ = (s) => ({ potato: 0, low: 0, medium: 1, high: 2, ultra: 3 }[s.quality] || 0);
StageView.prototype.dressStage = function () {
  const q = richQ(this.settings); if (!q) return; const st = this.st, W = st.world, T = st.terrain, sc = st.scatter, Cc = W.colors, tmp = {}, bio = KBIO[W.id] || 'meadow', snow = bio === 'snow' || (W.terrain.snowCover || 0) > 0.8, wl = W.terrain.water, big = [];
  for (const t in sc.inst) if (KBUILD[t] || t === 'windmill' || t === 'chapel') for (const it of sc.inst[t]) big.push([it.x, it.z, 5 * (it.s || 1)]); for (const c of sc.crowds) for (const p of c.people) big.push([p.x, p.z, 0.8]);
  const SN = ['tarmac', 'gravel', 'snow', 'ice', 'mud', 'sand', 'grass', 'dirt', 'rocky', 'mud'], G1 = new THREE.Color(Cc.ground);
  this.rich = RICH.dress({ n: st.N, ds: DS, x: (i) => st.x[i], y: (i) => st.y[i], z: (i) => st.z[i], tx: (i) => Math.sin(st.hd[i]), tz: (i) => Math.cos(st.hd[i]), hw: () => st.hw, height: (x, z) => T.heightAt(x, z), dist: (x, z) => { const r = st.nearest(x, z, 14, tmp), d = r ? r.dist : Math.min(90, Math.max(14, T.distAt(x, z))); return st.offDist ? Math.min(d, Math.max(0, st.offDist(x, z)) + st.hw, st.home(x, z, 0.4) ? 0 : 99) : d; }, water: wl != null ? wl : null, biome: bio, surf: (i) => SN[st.surf[i]] || 'gravel', start: st.startIdx, finish: st.finishIdx, seed: st.seed + 77, q, night: this.tod.night, snow, grassCol: G1.clone().multiplyScalar(1.15).getHex(), dryCol: '#b0a050', rockCol: Cc.rock, soilCol: Cc.verge, edgeCol: Cc.verge, trees: [], collide: (x, z, r, soft) => addCircle(sc, x, z, r, soft ? 'hay' : 'rock', soft), free: (x, z, r) => !big.some((b) => Math.hypot(b[0] - x, b[1] - z) < b[2] + r) && !this.hitsCollider(x, z, r), shadows: q > 1, roadY: (i) => st.y[i] + 0.03, petals: W.id === 'japan', dryBush: bio === 'desert' || bio === 'savanna' });
  this.root.add(this.rich.group);
};
StageView.prototype.hitsCollider = function (x, z, r) { let h = false; this.st.scatter.colliders.query(x, z, r + 1, (o) => { if (o.c === 1 && Math.hypot(o.x - x, o.z - z) < o.r + r) h = true; }); return h; };
const k0_buildScatter = StageView.prototype.buildScatter; StageView.prototype.buildScatter = function () {
  const q = richQ(this.settings), sc = this.st.scatter, keep = {}; if (!q) return k0_buildScatter.call(this); const near = this.st.world.fantasy ? 1e9 : [0, 26, 48, 85][q], dummy = new THREE.Object3D(), col = new THREE.Color(), rock = new THREE.Color(this.st.world.colors.rock), mat = this.track(new THREE.MeshLambertMaterial({ vertexColors: true })), veg = this.track(addWind(new THREE.MeshLambertMaterial({ vertexColors: true }), 1.0)), snow = (this.st.world.terrain.snowCover || 0) > 0.8;
  for (const t in sc.inst) { const tr = (this.st.world.ktree && this.st.world.ktree[t]) || KTREE[t], bd = KBUILD[t]; if (!tr && !bd && t !== 'rock') continue; const list = sc.inst[t]; keep[t] = list; const a = bd ? list : list.filter((it) => it.d == null || it.d < near); sc.inst[t] = bd ? [] : list.filter((it) => !(it.d == null || it.d < near)); const cells = new Map(); for (const it of a) { const va = Math.floor((it.v || 0) * 97) % (bd ? 1 : tr ? 3 : 4), k = va + '|' + Math.floor(it.x / 170) + '|' + Math.floor(it.z / 170); let c = cells.get(k); if (!c) cells.set(k, (c = [])); c.push(it); }
    for (const [k, arr] of cells) { const va = +k.split('|')[0], geo = bd ? RICH.building(bd) : tr ? RICH.tree(tr, va, snow && tr !== 'snowpine') : RICH.rock(va, snow ? 'snow' : ''); if (!geo) continue; const im = new THREE.InstancedMesh(geo, tr ? veg : mat, arr.length); arr.forEach((it, i) => { dummy.position.set(it.x, it.y - 0.08, it.z); dummy.rotation.set(0, it.ry, 0); dummy.scale.setScalar(it.s || 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (t === 'rock') col.copy(rock).multiplyScalar(0.95 + it.v * 0.4); else col.setRGB(0.84 + it.v * 0.28, 0.85 + ((it.v * 7.3) % 1) * 0.26, 0.82 + ((it.v * 3.1) % 1) * 0.28); im.setColorAt(i, col); it._im = im; it._i = i; }); im.computeBoundingSphere(); im.castShadow = q > 1; this.root.add(im); } }
  k0_buildScatter.call(this); for (const t in keep) sc.inst[t] = keep[t]; this.dressStage();
};
const k0_buildGrass = StageView.prototype.buildGrass; StageView.prototype.buildGrass = function (q) { if (!richQ(this.settings)) k0_buildGrass.call(this, q); };
const k0_viewUpdate = StageView.prototype.update; StageView.prototype.update = function (dt, t, car, cam) { k0_viewUpdate.call(this, dt, t, car, cam); if (this.rich) this.rich.update(t, cam); };
const k0_viewDispose = StageView.prototype.dispose; StageView.prototype.dispose = function () { if (this.rich) { this.root.remove(this.rich.group); this.rich.dispose(); this.rich = null; } k0_viewDispose.call(this); };

// ---- engine sounds
const k0_startEngine = AudioFX.prototype.startEngine; AudioFX.prototype.startEngine = function (type) { k0_startEngine.call(this, type); const e = this.eng; if (!e) return; try { e.lp.disconnect(); } catch (x) { /* silent */ } if (e.kit) e.kit.stop(); e.kit = Kit.engine(this.ctx, this.bus.engine, KSND[type] || (Kit.SOUNDS.includes(type) ? type : 'single')); };
const k0_stopEngine = AudioFX.prototype.stopEngine; AudioFX.prototype.stopEngine = function () { if (this.eng && this.eng.kit) this.eng.kit.stop(); k0_stopEngine.call(this); };
const k0_updEngine = AudioFX.prototype.updateEngine; AudioFX.prototype.updateEngine = function (car, near, dt) { k0_updEngine.call(this, car, near, dt); const e = this.eng; if (e && e.kit) e.kit.set({ dt, rev: clamp(car.rpm, 0, 1.05) * (car.misT > 0 ? 0.8 : 1), load: car.shiftT > 0 ? 0.1 : car.thr, speed: car.u, boost: car.P.turbo && car.boost > 0.6, vol: 0.6 * (1 - 0.35 * car.damage.engine) }); };

// ---- film views
for (const n of Kit.CAMS) CAMERAS.push({ id: 'kit_' + n.toLowerCase().replace(/[^a-z]+/g, '_'), name: n, type: 'kit', fov: 60 });
const k0_rigUpdate = CameraRig.prototype.update; CameraRig.prototype.update = function (dt, car, M, st, view) {
  const v = view || this.view; if (v.type !== 'kit' || !st) return k0_rigUpdate.call(this, dt, car, M, st, view); const d = M.veh.dims, f = Kit.camera(v.name, this.cam, { x: car.x, y: car.y - M.veh.cg, z: car.z, yaw: car.yaw, v: car.speed, L: d[0], W: d[1] }, this.first ? 1 : dt, (x, z) => st.terrain.heightAt(x, z), (m, lat) => { const p = st.posAt(clamp(car.q.s + m, 0, st.length - 2), lat); return [p.x, Math.max(st.terrain.heightAt(p.x, p.z), Math.abs(lat) < st.hw ? p.y : -1e9), p.z]; }); this.shake = Math.max(0, this.shake - dt * 2.5); this.cam.fov = lerp(this.cam.fov, f, this.first ? 1 : 1 - Math.exp(-5 * dt)); this.cam.updateProjectionMatrix(); this.first = false; this.pos.copy(this.cam.position);
};

// ---- selection screens
const TRACKS = window.RALLY_ROUTES || {}, kph = (g, v) => g.settings.units === 'mph' ? Math.round(v / 1.609) + ' mph' : Math.round(v) + ' km/h', dist = (g, km) => g.settings.units === 'mph' ? (km / 1.609).toFixed(1) + ' mi' : km.toFixed(1) + ' km';
Game.prototype.kitInit = function () {
  this.kit = { ALL_COURSES, WORLDS, VEHICLES, VEHICLE_BY_ID, SURFACES, CAMERAS, TOD, WEATHER, Autopilot, Car, makeCarParams, speedProfile, gearboxOf, vehicleRatings, DS, build: (...a) => buildStageFull(...a) };
  const g = this, s0 = g.save.pick || {}; const S = this.pick = Object.assign({ veh: g.save.vehicle, map: ALL_COURSES[0].id, rev: false, wx: 'default', tod: 'default', mode: 'quick', diff: g.save.diff == null ? 1 : g.save.diff, practice: false, weapon: 'fitted' }, s0); S.veh = VEHICLE_BY_ID[g.save.vehicle] ? g.save.vehicle : 'fairway_flyer'; Kit.theme('#ffd400', '#14261b', getComputedStyle(document.body).fontFamily); { const k = $$('style', document.head).find((e) => e.textContent.includes('#rk{')); if (k) document.head.prepend(k); } // ui.css has the last word over the kit's look
  const vlist = () => VEHICLES.map((v) => { const R = vehicleRatings(v); return { id: v.id, rate: R, name: v.name, year: v.year || '', kind: v.kind || CLASS_BY_ID[v.cls].one, cls: v.group || CLASS_BY_ID[v.cls].name, desc: v.desc, stats: { 'Top speed': R.speed, Accel: R.accel, Handling: R.handling, Toughness: R.tough, 'Rough ground': R.rough }, facts: [['Top speed', kph(g, v.top)], ['Power', (v.kw < 10 ? v.kw.toFixed(1) : Math.round(v.kw)) + ' kW'], ['Weight', v.mass + ' kg in the game'], ['Drive', v.kit && v.kit.f.includes('float') ? 'floats, no wheels' : v.kit && v.kit.tracked ? 'tracks' : v.drive === 'AWD' ? 'all wheels' : 'rear'], ['Gears', gearboxOf(v).name || (gearboxOf(v).n || 1) + '-speed'], ['Weapon', v.weapon && v.weapon !== 'none' ? v.weapon : 'none fitted, add one before the race']] }; });
  const order = [...WORLDS.filter((w) => w.off && !w.fantasy), ...WORLDS.filter((w) => w.fantasy), ...WORLDS.filter((w) => !w.off)], maps = order.flatMap((w) => w.courses.map((c) => { const W = c.land || w, t = () => (TRACKS[c.id] || {}).d || {}; return { id: c.id, name: c.name, place: w.country, photo: 'stages/' + c.id + '.webp', get info() { return dist(g, c.km) + ', ' + SURF_ICON[W.surface].toLowerCase() + ', ' + CHAR_LABEL[c.char].toLowerCase(); }, blurb: c.off ? W.country + '. ' + c.blurb : w.name + '. ' + w.blurb, wxName: WEATHER[c.weather].label, get tag() { const r = g.save.records[c.id]; return r ? fmtTime(r.t) : ''; }, get a() { return g.save.records[c.id]; }, get b() { return g.save.records[c.id + '-r']; }, get par() { return t().par; }, get facts() { const r = g.save.records[c.id], r2 = g.save.records[c.id + '-r'], d = t(); return [['Length', dist(g, c.km)], ['Surface', d.sf || SURF_ICON[W.surface]], ['Corners', d.c ? `${d.c}, ${d.tight} of them tight` : CHAR_LABEL[c.char]], ['Climb and drop', d.up != null ? `${d.up} m up, ${d.dn} m down` : ''], ['Jumps', String(d.j || 0)], ['Width', d.w ? d.w + ' m' : ''], ['Weather', WEATHER[c.weather].label + ', ' + TOD[c.tod].label.toLowerCase()], ['Best from A', r ? fmtTime(r.t) : 'not set'], ['Best from B', r2 ? fmtTime(r2.t) : 'not set']].filter((q) => q[1]); } }; }));
  const model = (id) => { const v = VEHICLE_BY_ID[id], gar = garageOf(g.save, id), p = gar.paint || {}, M = buildVehicleModel(v, { primary: p.primary || v.paint[0], secondary: p.secondary || v.paint[1], number: p.number || 7, rim: p.rim || '#c9ccd1', pattern: p.pattern || 'solid', finish: p.finish, acc: gar.acc }, g.playerCrew().colors); M.tireMat.color.set('#1b1b1b'); return M.root; };
  this.thumbs = new Kit.Thumbs(THREE, model, { exp: 1.0, bg: 0xcfdabd, floor: false, env: (sc, r) => { const pm = new THREE.PMREMGenerator(r), t = new THREE.Scene(); t.background = new THREE.Color('#9fb4c4'); const m = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.position.y = 6; t.add(m); sc.environment = pm.fromScene(t, 0.03).texture; } });
  this.kmenu = new CardMenu({ game: g, state: S, thumbs: this.thumbs, click: () => g.audio.ui(), save: () => { g.save.vehicle = S.veh; g.save.diff = +S.diff; g.save.pick = Object.assign({}, S); g.persist(); }, opened: () => g.ui.hideAll(), vehicles: vlist, maps: () => maps,
    route: (id) => { const r = TRACKS[id]; return r && { p: r.p, h: r.h, ends: [0, 1].map((e) => { const a = r.h[0], b = r.h[r.h.length - 1], d = e ? a - b : b - a; return `sets off on ${r.e[e].toLowerCase()}, ${Math.abs(d) < 3 ? 'much the same height at both ends' : d > 0 ? 'finishes ' + Math.round(d) + ' m higher' : 'finishes ' + Math.round(-d) + ' m lower'}`; }) }; },
    weather: () => WX_GROUPS.map(([n, l]) => [n, l.map((k) => [k, WEATHER[k].label])]), wxFor: (m) => { const c = courseById(m.id), W = c.land || WORLDS[c.world], cold = (W.terrain.snowCover || 0) > 0.3, dry = ['desert', 'savanna'].includes(KBIO[W.id]); return cold ? ['clear', 'overcast', 'flurries', 'snow', 'blizzard', 'mist', 'gusts'] : dry ? ['clear', 'clear', 'intervals', 'dust', 'heat', 'sandstorm', 'gusts', 'storm'] : ['clear', 'clear', 'intervals', 'overcast', 'drizzle', 'rain', 'storm', 'mist', 'fog', 'gale', 'gusts']; },
    tods: TODS, modes: [['quick', 'Quick race, eleven rivals'], ['tt', 'Time trial, your own ghost']], diffs: DIFFICULTY.map((d, i) => [i, d.name]),
    extraActs: (Q, again) => ({ tyre: (k) => { garageOf(g.save, Q.veh).tires = k; again(); } }),
    tune: (id, back) => { g.kmenu.close(); g.save.vehicle = S.veh = id; g.garageBack = back; g.ui.gsel = { vid: id, tab: 'setup' }; g.openShowroom(id); g.ui.showGarage(); }, race: (Q) => g.kitRace(Q), fly: (Q, back) => g.kitFly(Q, back) });
  const key = { go: ['W or ↑', 'RT'], brake: ['S or ↓', 'LT'], steer: ['A and D or ← →', 'the left stick'], hand: ['Space', 'A'], view: ['C', 'Select'], rec: ['R', 'X'] }; this.coachKeys = key;
  this.coach = new Kit.Coach({ go: key.go, rec: key.rec, lessons: key, top: '76px', units: () => g.settings.units, rumble: (a, b, ms) => g.rumble(a, b, ms), recover: () => { const s = g.session; if (s && s.phase === 'run' && !g.paused) g.resetCar(s, 'Back on the road'); }, restart: () => { const s = g.session; if (s && s.opts) g.startStage(s.opts); }, rows: [['Go', 'W', 'RT'], ['Brake / reverse', 'S', 'LT'], ['Steer', 'A D', 'L-stick'], ['Slide', 'Space', 'A'], ['Recover', 'R', 'X'], ['Next view', 'C', 'Select'], ['Pause', 'Esc', 'Menu']] });
  this.knav = new Kit.Nav({ root: () => !g.kmenu.on && g.nav.active() && !(g.session && g.session.replay) ? g.nav.root() : g.session && g.session.replay && $('#replay') ? $('#replay') : null, keys: true, cls: 'rk-focus', tabs: '.tabs,.gtabs', sel: 'button:not([disabled]),[data-act]:not([disabled])', back: () => { if (g.session && g.session.replay) g.stopReplay(); else if (performance.now() - (g.repEnd || 0) > 500) g.nav.back(); }, start: () => { const r = g.nav.root(), b = r && (r.querySelector('.btn.go') || r.querySelector('[data-act=resume]')); if (b) b.click(); }, sound: () => g.audio.ui() });
  document.addEventListener('mouseover', (e) => { const r = g.nav.root(), b = r && e.target.closest && e.target.closest('button,[data-act]'); if (b && r.contains(b)) g.knav.set(b, true); });
};
Game.prototype.kitRace = function (Q) { const c = courseById(Q.map); this.startStage({ wi: c.world, ci: c.index, mode: Q.mode, vehicle: Q.veh, rev: !!Q.rev, wx: Q.wx, tod: Q.tod, practice: !!Q.practice, weapon: Q.weapon, quickStart: true }); };
Game.prototype.kitFly = function (Q, back) {
  const g = this, c = courseById(Q.map); this.closeShowroom(); this.loading(true, c, !!Q.rev); setTimeout(() => { const old = g.session; g.session = null; g.disposeSession(old); try { const s = g.buildSession(c.world, c.index, Q.veh, 'attract', { rev: !!Q.rev, wx: Q.wx === 'random' ? 'default' : Q.wx, tod: Q.tod === 'random' ? 'default' : Q.tod }); s.fly = { t: 0, back }; s.M.root.visible = false; g.session = s; g.input.takeEdges(); } catch (e) { console.error(e); g.toMenuQuiet(); back(); g.toast('That map did not load, so there is no fly-over. Try another map.'); } g.loading(false); }, 40);
};
Game.prototype.tutorial = function () { this.startStage({ wi: 0, ci: 0, mode: 'tt', vehicle: this.pick.veh, practice: true, tutorial: true, quickStart: true, weapon: 'none' }); };

// the shared menu's three screens, laid out as the card. Same choices, same buttons, same keys as the kit's own.
const cssId = (s) => window.CSS && CSS.escape ? CSS.escape(s) : s;
class CardMenu extends Kit.Menu {
  // keep the place in a long list when the page redraws itself, and start a new list at its top
  open(html, acts) {
    const q = '[data-keep]', a = this.el.querySelector(q), same = a && this.scr === this.want && !this.fresh, top = same ? a.scrollTop : 0, t = this.el.querySelector('.rk-tabs'), tt = t ? t.scrollTop : 0;
    super.open(html, acts); this.fresh = false; const b = this.el.querySelector(q), u = this.el.querySelector('.rk-tabs'); if (b && same) b.scrollTop = top; if (u) { u.scrollTop = tt; const o = u.querySelector('.on'); if (o) { const r = o.getBoundingClientRect(), p = u.getBoundingClientRect(); if (r.bottom > p.bottom || r.top < p.top) u.scrollTop += r.top - p.top - p.height / 2; } }
  }
  top(title, note) { return `<div class="rk-top"><button class="rk-back" data-a="back">‹ Back</button><h2>${escHtml(title)}</h2>${note ? `<span>${escHtml(note)}</span>` : ''}</div>`; }
  index(list, cur, act, count) { return `<nav class="rk-tabs">${list.map((c) => `<button class="${c === cur ? 'on' : ''}" data-a="${act}" data-v="${escHtml(c)}">${escHtml(c)}<small>${count(c)}</small></button>`).join('')}</nav>`; }
  facts(l) { return `<dl class="facts">${(l || []).map(([k, v]) => `<dt>${escHtml(k)}</dt><dd>${escHtml(v)}</dd>`).join('')}</dl>`; }

  // ---- vehicles
  vehicles(ret, pick) {
    const h = this.h, S = this.S, all = h.vehicles(), cls = [...new Set(all.map((v) => v.cls))], cur = this.vSel || S.veh; if (!this.vc || !cls.includes(this.vc)) this.vc = this.veh(cur).cls; this.vSel = cur; this.want = 'veh'; const list = all.filter((v) => v.cls === this.vc);
    const done = (id) => { const v = this.veh(id); this.vSel = null; S.veh = v.id; if (h.save) h.save(); if (pick) pick(v.id); else ret(); };
    this.open(`${this.top('Vehicles', `${all.length} to drive, all free`)}<div class="body veh">${this.index(cls, this.vc, 'cls', (c) => all.filter((v) => v.cls === c).length)}
      <div class="list" data-keep><div class="shed">${list.map((v) => `<button class="${v.id === cur ? 'sel' : ''}" ${v.id === cur || !list.some((q) => q.id === cur) && v === list[0] ? 'data-first' : ''} data-a="v" data-v="${escHtml(v.id)}"><canvas data-veh="${escHtml(v.id)}"></canvas><b>${escHtml(v.name)}</b><small>${escHtml([v.year, v.kind].filter(Boolean).join(', '))}</small></button>`).join('')}</div></div>
      <div class="side"><canvas class="tt"></canvas><div class="vx"></div></div></div>
      <div class="rk-foot"><button class="btn big" data-a="go">Drive this one</button><button class="btn" data-a="x">Tune and paint</button><button class="btn" data-a="y">Pick one for me</button><span class="hint">Enter or A twice drives it. LB and RB change group. X tunes.</span></div>`,
    { back: () => { this.vSel = null; ret(); }, cls: (c) => { this.vc = c; this.fresh = true; this.vehicles(ret, pick); }, v: (id) => { if (this.vPick === id) { this.vPick = null; return done(id); } this.vPick = id; this.vSel = id; this.el.querySelectorAll('.shed .sel').forEach((e) => e.classList.remove('sel')); const c = this.el.querySelector(`[data-a="v"][data-v="${cssId(id)}"]`); if (c) c.classList.add('sel'); this.peekV(id); }, go: () => done(this.vSel || cur),
      x: () => { const id = this.vSel || cur; h.tune(id, () => { if (h.thumbs) h.thumbs.forget(id); this.want = null; this.vehicles(ret, pick); }); }, y: () => { const v = all[Math.floor(Math.random() * all.length)]; this.vc = v.cls; this.vSel = v.id; this.vPick = v.id; this.want = null; this.scr = null; this.vehicles(ret, pick); } });
    this.vPick = null; this.peekV(list.some((v) => v.id === cur) ? cur : list[0].id);
  }
  peekV(id) { const x = this.el.querySelector('.vx'); if (!x) return; const v = this.veh(id), c = this.el.querySelector('.tt'); if (c) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) { c.dataset.veh = v.id; this.h.thumbs.draw(c); } else { c.dataset.spin = v.id; this.h.thumbs.spin(c); } } x.innerHTML = `<h3>${escHtml(v.name)}</h3>${ratingHTML(v.rate)}<p>${escHtml(v.desc || '')}</p>${this.facts(v.facts)}`; }

  // ---- maps: one line a stage, like the holes on a card
  maps(ret, pick) {
    const h = this.h, S = this.S, all = h.maps(), pl = [...new Set(all.map((m) => m.place))], cur = this.map(S.map).id; if (!this.mp || !pl.includes(this.mp)) this.mp = this.map(cur).place; this.want = 'map'; const list = all.filter((m) => m.place === this.mp);
    this.open(`${this.top('Maps', `${all.length} maps in ${pl.length} places`)}<div class="body map">${this.index(pl, this.mp, 'pl', (c) => { const l = all.filter((m) => m.place === c); return `${l.filter((m) => m.a || m.b).length}/${l.length}`; })}
      <div class="list" data-keep><div class="holes"><div class="hole head"><span></span><span class="w2">Stage</span><span class="rt"></span><span class="t">Par, golf cart</span><span class="t">You, from A</span><span class="t t2">You, from B</span></div>
      ${list.map((m, i) => `<button class="hole ${m.id === cur ? 'sel' : ''}" ${m.id === cur || !list.some((q) => q.id === cur) && m === list[0] ? 'data-first' : ''} data-a="m" data-v="${escHtml(m.id)}"><span class="n">${i + 1}</span><img loading="lazy" alt="" src="${escHtml(m.photo)}" onerror="this.style.visibility='hidden'"><span class="nm"><b>${escHtml(m.name)}</b><small>${escHtml(m.info || '')}</small></span><span class="rt">${routeSVG(m.id)}</span><span class="t">${m.par ? fmtTime(m.par).replace(/\.\d+$/, '') : '–'}</span><span class="t">${recordHTML(m.a)}</span><span class="t t2">${recordHTML(m.b)}</span></button>`).join('')}</div></div>
      <div class="side"><img class="big-pic" alt=""><div class="mx"></div></div></div>
      <div class="rk-foot"><button class="btn" data-a="y">Pick one for me</button><span class="hint">Enter or A takes you to the race options for that map. LB and RB change country.</span></div>`,
    { back: ret, pl: (c) => { this.mp = c; this.fresh = true; this.maps(ret, pick); }, m: (id) => { S.map = id; if (h.save) h.save(); if (pick) pick(id); else this.setup(ret); }, y: () => { const m = all[Math.floor(Math.random() * all.length)]; this.mp = m.place; S.map = m.id; this.scr = null; this.maps(ret, pick); } });
    this.peekM(list.some((m) => m.id === cur) ? cur : list[0].id);
  }
  peekM(id) { const x = this.el.querySelector('.mx'); if (!x) return; const m = this.map(id), i = this.el.querySelector('.big-pic'); if (i) { i.style.visibility = ''; i.onerror = () => { i.style.visibility = 'hidden'; }; i.src = m.photo; } x.innerHTML = `<h3>${escHtml(m.name)}</h3>${routeSVG(id, { big: true, rev: !!this.S.rev })}${profileSVG(id, !!this.S.rev)}${this.facts(m.facts.slice(0, 7))}<p>${escHtml(m.blurb || m.place)}</p>`; }

  // ---- everything about one race: the road on the left, the choices on the right, one circled in each line
  setup(ret) {
    const h = this.h, S = this.S, m = this.map(S.map), v = this.veh(S.veh), r = h.route(m.id), ends = r && r.ends ? r.ends : ['The usual way round', 'The same road, the other way']; this.want = 'set'; const again = () => { if (h.save) h.save(); this.setup(ret); };
    const opt = (key, opts) => opts.map(([k, n]) => `<button class="${String(S[key]) === String(k) ? 'on' : ''}" data-a="set" data-v="${key}:${escHtml(k)}">${escHtml(n)}</button>`).join(''), line = (name, body, note) => `<div><b>${name}</b><div>${body}${note ? `<p class="note">${note}</p>` : ''}</div></div>`, cap = (s) => s[0].toUpperCase() + s.slice(1);
    const gar = garageOf(h.game.save, S.veh), start = S.practice ? 'Start practice' : S.mode === 'tt' ? 'Start time trial' : 'Start race';
    this.open(`${this.top(m.name, m.place)}<div class="rk-set" data-keep>
      <div class="road"><img class="big-pic" alt="" src="${escHtml(m.photo)}" onerror="this.style.display='none'">${routeSVG(m.id, { big: true, rev: !!S.rev }) || '<p class="dim">No outline for this map yet. It still drives.</p>'}${profileSVG(m.id, !!S.rev)}
        <div class="row"><button class="btn" data-a="maps">Change map</button><button class="btn" data-a="fly">Fly over the road</button></div>${this.facts((m.facts || []).slice(0, 9))}</div>
      <div class="form">
        ${line('Start from', `<div class="ends"><button class="${S.rev ? '' : 'on'}" data-a="set" data-v="rev:false"><span class="ab">A</span><span>${escHtml(cap(ends[0]))}</span></button><button class="${S.rev ? 'on' : ''}" data-a="set" data-v="rev:true"><span class="ab b">B</span><span>${escHtml(cap(ends[1]))}</span></button></div>`)}
        ${line('Vehicle', `<div class="veh"><canvas data-veh="${escHtml(v.id)}"></canvas><span><b>${escHtml(v.name)}</b><br><small>${escHtml([v.year, v.kind].filter(Boolean).join(', '))}</small></span><button class="btn small" data-a="veh">Change</button></div>`)}
        ${line('Race', `<div class="seg">${opt('mode', [['quick', 'Eleven rivals'], ['tt', 'Alone, against your best']])}</div>`)}
        ${S.mode === 'tt' ? '' : line('Rivals', `<div class="seg">${opt('diff', h.diffs)}</div>`)}
        ${line('Damage', `<div class="seg">${opt('practice', [[false, 'On, and times count'], [true, 'Off, just practice']])}</div>`)}
        ${line('Weapon', `<div class="seg">${opt('weapon', [['fitted', 'As fitted'], ['none', 'None'], ...Kit.WEAPONS.map((w) => [w, cap(w)])])}</div>`, S.weapon === 'none' ? '' : 'F or B fires. Clear things off the road, or hit the target boards.')}
        ${line('Tyres', `<div class="seg">${Object.keys(TIRES).map((k) => `<button class="${(gar.tires || 'all') === k ? 'on' : ''}" data-a="tyre" data-v="${k}">${TIRES[k].name}</button>`).join('')}</div>`)}
        ${line('Time of day', `<div class="seg">${opt('tod', [['default', 'Usual for this map'], ['random', 'Any'], ...h.tods])}</div>`)}
        ${line('Weather', `<div class="seg">${opt('wx', [['default', 'Usual' + (m.wxName ? ': ' + m.wxName.toLowerCase() : '')], ['random', 'Any']])}</div>${h.weather(m).map(([g, l]) => `<div class="seg"><b class="q">${escHtml(g)}</b><span class="seg">${opt('wx', l)}</span></div>`).join('')}`)}
      </div></div>
      <div class="rk-foot"><button class="btn big" data-first data-a="go">${start}</button><button class="btn" data-a="y">Pick a race for me</button><span class="hint">Start on a controller begins the race. Y picks one for you.</span></div>`,
    Object.assign({ back: ret, maps: () => this.maps(() => this.setup(ret), () => this.setup(ret)), veh: () => this.vehicles(() => this.setup(ret), () => this.setup(ret)), set: (s) => { const i = s.indexOf(':'), k = s.slice(0, i), x = s.slice(i + 1); S[k] = x === 'true' ? true : x === 'false' ? false : x; again(); }, go: () => this.start(), y: () => this.surprise(), fly: () => { this.close(); h.fly(S, () => this.setup(ret)); } }, h.extraActs(S, again)));
  }
}

// ---- a race: options, helper, weapons, practice
const k0_buildSession = Game.prototype.buildSession; Game.prototype.buildSession = function (wi, ci, vid, mode, extra) {
  this._stageOpts = extra || {}; const s = k0_buildSession.call(this, wi, ci, vid, mode, extra); this._stageOpts = null; const o = extra || {}, st = s.st, car = s.car, M = s.M; if (o.practice) car.hurt = function () {}; if (mode === 'attract') return s;
  const own = s.veh.weapon && s.veh.weapon !== 'none' ? s.veh.weapon : null, type = mode === 'champ' || o.weapon === 'none' ? null : !o.weapon || o.weapon === 'fitted' ? own : o.weapon;
  if (type) { let gn = own && M.kit && M.kit.turret && M.kit.muzzles.length ? M.kit : null; if (!gn) { const k = Kit.gunMount(THREE, type, (n) => n === 'dark' ? M.dark : M.chrome), p = M.mounts.gun || (['cart', 'cart_lifted', 'kei', 'kei_lifted', 'utv_util', 'tractor_loader'].includes(s.veh.model) ? [0, M.mounts.roof[1] - 0.28, 0] : [0, M.mounts.hood[1] * 0.8, M.mounts.hood[2]]); k.group.position.set(p[0], p[1], p[2]); (M.kitGroup && !M.mounts.gun ? M.kitGroup : M.B).add(k.group); gn = k; }
    const sc = st.scatter, f = s.fx, E = (x, y, z, vx, vy, vz, hex, size, life, a) => f.emit(x, y, z, vx, vy, vz, hex, size, life, 2, 1.2, 1.4, a), R = Math.random, KEEP = { pillar: 1, building: 1, house: 1, wall: 1 };
    s.guns = new Kit.Weapons(THREE, this.scene, { type, turret: gn.turret, gun: gn.gun, muzzles: gn.muzzles, len: st.finishS - st.startS, hw: st.hw, ground: (x, z) => st.terrain.heightAt(x, z), near: (x, z, cb) => sc.colliders.query(x, z, 3, (c) => { if (c.dead || c.c !== 1 || c.kind === 'person' || c.kind === 'crowd') return; c.keep = KEEP[c.kind] || c.r > 1.6; cb(c); }), road: (m, lat) => { const p = st.posAt(clamp(st.startS + m, 0, st.length - 3), lat); return [p.x, st.terrain.heightAt(p.x, p.z), p.z]; },
      boom: (x, y, z, a) => { const n = Math.round(5 + a * 6); for (let i = 0; i < n; i++) { E(x, y + 0.2, z, (R() - 0.5) * 5 * a, 1 + R() * 3 * a, (R() - 0.5) * 5 * a, i % 3 ? '#6a5a48' : '#3a3a3a', 0.4 + a * 0.3, 1.1, 0.5); E(x, y + 0.3, z, (R() - 0.5) * 7 * a, R() * 5 * a, (R() - 0.5) * 7 * a, i % 2 ? '#ffb040' : '#ff6a20', 0.25 + a * 0.15, 0.35, 0.95); } if (a > 2 && this.settings.shake) this.rig.addShake(clamp(14 / Math.max(4, Math.hypot(x - car.x, z - car.z)), 0, 0.5)); },
      smash: (c) => { c.dead = true; c.r = -99; s.view.knockAt(c.x, c.z); for (let i = 0; i < 8; i++) E(c.x, st.terrain.heightAt(c.x, c.z) + 0.7, c.z, (R() - 0.5) * 7, 1 + R() * 5, (R() - 0.5) * 7, '#7a6248', 0.28, 0.9, 0.9); }, flash: (x, y, z, a) => { for (let i = 0; i < 3; i++) E(x, y, z, (R() - 0.5) * 3, R() * 2, (R() - 0.5) * 3, '#ffd080', 0.2 + a * 0.5, 0.1, 0.9); }, trail: (x, y, z) => E(x, y, z, 0, 0.3, 0, '#cfcfcf', 0.3, 0.7, 0.35),
      sound: (fr, d, v) => { this.audio.burst(d, fr * 6, 'lowpass', v * 0.8); this.audio.tone(fr, d * 0.8, 'triangle', v * 0.3, Math.max(30, fr * 0.4)); }, rumble: (a, b, ms) => this.rumble(a, b, ms), scored: (n, all) => this.hud.message(n === all ? 'Every target down!' : 'Target ' + n + ' of ' + all, 'info', 1.1) }); }
  return s;
};
// trees and props that get shot lie down
StageView.prototype.knockAt = function (x, z) { const d = new THREE.Object3D(); for (const t in this.st.scatter.inst) for (const it of this.st.scatter.inst[t]) { if (Math.abs(it.x - x) > 0.3 || Math.abs(it.z - z) > 0.3 || !it._im) continue; d.position.set(it.x, it.y, it.z); d.rotation.set(1.45, it.ry, 0, 'YXZ'); d.scale.setScalar(it.s || 1); d.updateMatrix(); it._im.setMatrixAt(it._i, d.matrix); it._im.instanceMatrix.needsUpdate = true; } };
const k0_dispSession = Game.prototype.disposeSession; Game.prototype.disposeSession = function (s) { if (s && s.guns) { s.guns.stop(); s.guns = null; } if (s && s.mode !== 'attract' && this.coach) this.coach.stop(); if (s && s.fly) Kit.fly(null); k0_dispSession.call(this, s); };
const k0_startStage = Game.prototype.startStage; Game.prototype.startStage = function (o) { if (this.coach) this.coach.stop(); if (this.kmenu && this.kmenu.on) this.kmenu.close(); k0_startStage.call(this, o); };

const k0_countdown = Game.prototype.beginCountdown; Game.prototype.beginCountdown = function () { k0_countdown.call(this); const s = this.session; if (!s) return; { const t = document.body.classList.contains('touch'), o = this.coach.o, K = t ? { go: ['Gas', 'RT'], brake: ['Brake', 'LT'], steer: ['your left thumb', 'the left stick'], hand: ['Hand', 'A'], view: ['View', 'Select'], rec: ['Reset', 'X'] } : this.coachKeys; o.go = K.go; o.rec = K.rec; o.lessons = K; } s.cd = s.mode === 'champ' ? 3.0 : 4.0; s.cdShown = 4; const st = s.st; this.coach.begin({ notes: st.notes.map((n) => ({ s: n.s, e: n.endS, text: n.text.replace(/( into| and|, \d+)$/, ''), svg: tulipSVG(st, n), no: n.short, kind: n.kind === 'corner' ? 'turn' : n.kind, dir: n.kind === 'corner' ? (n.dir === 'L' ? 1 : -1) : 0, sev: n.kind === 'corner' ? Math.min(6, Math.max(1, n.grade)) : 7 })), tutorial: !!(s.opts && s.opts.tutorial), noRestart: s.mode === 'champ', rows: s.guns ? [['Fire', 'F', 'B']] : [] }); const sc = st.scatter.colliders; s.solid = (x, z, cb) => sc.query(x, z, 3, (c) => { if (c.soft || c.dead) return; if (c.c === 1) cb(c); else { const dx = c.x2 - c.x1, dz = c.z2 - c.z1, t = clamp(((s.car.x - c.x1) * dx + (s.car.z - c.z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); cb({ x: c.x1 + dx * t, z: c.z1 + dz * t, r: 0.2 }); } }); };
const k0_pause = Game.prototype.pause; Game.prototype.pause = function () { k0_pause.call(this); if (this.paused) { this.coach.show(false); if (this.session.guns) this.session.guns.show(false); } };
const k0_resume = Game.prototype.resume; Game.prototype.resume = function () { k0_resume.call(this); this.coach.show(true); if (this.session && this.session.guns) this.session.guns.show(true); };
const k0_stepSession = Game.prototype.stepSession; Game.prototype.stepSession = function (s, dt, inp) {
  if (s.phase === 'run' && s.mode !== 'attract') { if (s.t < 4.5 && this.settings.startHelp !== false) { if (!s.ap0) s.ap0 = new Autopilot(s.st, s.st.line, s.prof, s.P, 0.8); const a = s.ap0.control(s.car, dt); inp = Object.assign({}, inp, { steer: Kit.firstAssist(s.t, inp.steer, a.steer) }); } const w = WEATHER[s.st.course.weather]; if (w && w.wind && s.car.N > 0) { const t = this.clock, k = w.wind * (0.4 + 0.35 * Math.sin(t * 0.7) + 0.5 * Math.max(0, Math.sin(t * 0.43) * Math.sin(t * 1.9))) * clamp(500 / s.P.mass, 0.25, 1.6); s.car.vx += Math.cos(t * 0.05) * k * dt; s.car.vz += Math.sin(t * 0.05) * k * dt; } }
  k0_stepSession.call(this, s, dt, inp);
};
const k0_finishStage = Game.prototype.finishStage; Game.prototype.finishStage = function (s) {
  const o = s.opts || {}; this.coach.stop(); if (s.guns) s.guns.show(false); if (!o.practice) return k0_finishStage.call(this, s); if (s.phase === 'done') return; s.phase = 'done'; this.hud.show(false); if (o.tutorial) { this.save.taught = true; this.persist(); }
  this.ui.screen(`<div class="pause"><h2>${o.tutorial ? 'Lesson finished' : 'Practice finished'}</h2><p>${escHtml(s.st.course.name)}: <b>${fmtTime(s.t)}</b>, top speed ${kph(this, s.vmax * 3.6)}, ${s.resets} ${s.resets === 1 ? 'recovery' : 'recoveries'}. Practice does no damage and saves no time.</p><button class="btn big go" data-act="${o.tutorial ? 'krace' : 'kreal'}">${o.tutorial ? 'Choose a race' : 'Race it for real'}</button><button class="btn" data-act="restart">Drive it again</button><button class="btn" data-act="back">Back to the menu</button></div>`, 'clear');
};
UI.prototype.act_kreal = function () { const s = this.g.session; this.g.startStage(Object.assign({}, s.opts, { practice: false })); };
const k0_resetCar = Game.prototype.resetCar; Game.prototype.resetCar = function (s, why) { const p = s.penalty; k0_resetCar.call(this, s, why); if (s.opts && s.opts.practice) s.penalty = p; };
// called once a frame from the main loop
Game.prototype.kitFrame = function (s, dt, inp) {
  if (s.fly) { const st = s.st, F = s.fly, e = this.input.edges.length, g = Kit.pad(), any = e || (g && g.buttons.some((b, i) => i < 10 && b.pressed)); F.t += dt; this.camera.fov = 60; this.camera.updateProjectionMatrix(); const len = st.finishS - st.startS, done = Kit.fly(this.camera, F.t, (u) => { const p = st.posAt(st.startS + u * len, 0); return [p.x, p.y, p.z]; }, len, st.course.name); if ((any && F.t > 0.5) || done || F.stop) { Kit.fly(null); const b = F.back; this.toMenuQuiet(); b(); } return true; }
  if (s.mode === 'attract' || this.paused || s.phase === 'intro' || s.phase === 'done') return false; const c = s.car;
  if (s.guns) s.guns.tick(dt, { x: c.x, y: c.y, z: c.z, yaw: c.yaw, vx: c.vx, vz: c.vz, live: s.phase === 'run' });
  return this.coach.tick(dt, { phase: s.phase === 'countdown' ? 'count' : s.phase === 'run' ? 'race' : 'end', s: s.maxS, v: c.speed, onRoad: c.q.dist < s.st.hw + 1.2 || c.air > 0, x: c.x, z: c.z, vx: c.vx, vz: c.vz, r: s.P.wid * 0.5, near: c.air > 0.1 ? null : s.solid, throttle: inp.throttle, steer: -inp.steer, brake: inp.brake, hand: inp.handbrake, view: this.rig.idx, resets: s.resets }) === 'restart';
};

// ---- Wild & Wonderful!: real West Virginia roads in this engine. Road lines, surfaces, woods, water and buildings come from
// OpenStreetMap (c) OpenStreetMap contributors, ODbL. This part sits inside the engine so it can use its stage builder,
// pace notes, rivals and physics unchanged. Produced by Jack Orville Rose Jr
const WILD = window.ATR_WILD ? { data: new Map(), real: new Map() } : null;
if (WILD) {
  const IX = window.ATR_WILD, kpath = (id) => `data/${id}.wv?v=${IX.dv}`;
  // ------------------------------------------------------------------ seasons: what grows, and what colour the hills are
  const LEAF = { // name: [detailed tree, simple leaf colours, trunk radius]
    wvoak: ['oak', ['#4f7a2e', '#5c8836', '#466d2a']], wvtulip: ['wvtulip', ['#5f8f38', '#6d9c42', '#548233']], wvmaple: ['broadleaf', ['#4d8230', '#5b9038', '#43742a']],
    wvrust: ['wvrust', ['#8f4f22', '#a35c28', '#7c431d']], wvgold: ['wvgold', ['#d9a527', '#e6b73a', '#c48f1f']], wvorange: ['wvorange', ['#d06a20', '#de7c2c', '#b9581a']], wvred: ['wvred', ['#a82c1c', '#bd3a24', '#932416']],
    wvspring: ['wvspring', ['#93b84a', '#a3c65a', '#84a840']], wvredbud: ['wvredbud', ['#c65a9a', '#d470aa', '#b04c88']], wvdogwood: ['wvdogwood', ['#f2efe6', '#fbf9f2', '#e4dfd2']], wvbare: ['deadtree', ['#7a6c5c', '#877a68', '#6c5f50']], wvhemlock: ['spruce', ['#254a2a', '#2c5530', '#1f4024']] };
  for (const t in LEAF) { TREE_TRUNK[t] = t === 'wvhemlock' ? 0.42 : 0.33; KTREE[t] = LEAF[t][0]; }
  Object.assign(KBUILD, { wvhouse: 'house', cabin: 'cabin' });
  const simple = propGeo; propGeo = function (t) { if (PROP_GEO[t]) return PROP_GEO[t]; const L = LEAF[t]; if (!L) return simple(t === 'wvhouse' ? 'redcottage' : t);
    const B = new GeoBuilder(), c = L[1]; if (t === 'wvhemlock') { B.add(G_.cyl(0.14, 0.24, 2, 6), '#43342a', 0, 1, 0).add(G_.cone(1.9, 3.4), c[2], 0, 2.9, 0).add(G_.cone(1.5, 3), c[0], 0, 4.8, 0).add(G_.cone(0.95, 2.6), c[1], 0, 6.6, 0); }
    else { B.add(G_.cyl(0.13, 0.24, 3.6, 6), '#544434', 0, 1.8, 0); if (t !== 'wvbare') B.add(G_.blob(1.8, 1), c[0], 0, 4.6, 0).add(G_.blob(1.25, 1), c[1], 1.0, 4.2, 0.4).add(G_.blob(1.2, 1), c[2], -0.9, 4.3, -0.5).add(G_.blob(1.1, 1), c[1], 0.1, 5.7, 0.1); else for (let k = 0; k < 6; k++) B.add(G_.cyl(0.02, 0.07, 1.9, 4), '#6c5f50', Math.cos(k) * 0.5, 3 + k * 0.2, Math.sin(k) * 0.5, Math.sin(k) * 0.7, 0, -Math.cos(k) * 0.7); }
    const g = B.build([0.55, 0.7]); g.userData.veg = true; return PROP_GEO[t] = g; };
  const T = (t, d, a = 0.85, b = 1.6) => ({ t, d: d * 1.75, near: 3.2, far: 165, sc: [a, b] }), low = [{ t: 'bush', d: 1.0, near: 2.4, far: 55, sc: [0.6, 1.3] }, { t: 'rock', d: 0.35, near: 2.6, far: 70, sc: [0.5, 1.7] }], fern = { t: 'fern', d: 1.5, near: 1.5, far: 34, sc: [0.6, 1.2] };
  const SEASON = {
    summer: { flora: [T('wvoak', 1.2), T('wvmaple', 1.0), T('wvtulip', 0.8, 0.9, 1.5), T('birch', 0.2), T('wvhemlock', 0.3), fern, ...low], far: ['#3f6a2a', '#4c7a30', '#35602a', '#2c5228'], col: { ground: '#55783a', ground2: '#6d8442', rock: '#7c776b', snow: '#ffffff', verge: '#776c50', litter: '#4d5a30', far: '#6f8a86' }, hill: '#5f7f86' },
    fall: { flora: [T('wvgold', 0.9), T('wvorange', 0.85), T('wvrust', 0.7), T('wvred', 0.5), T('wvtulip', 0.2, 0.9, 1.5), T('wvhemlock', 0.35), T('wvoak', 0.15), ...low], far: ['#b8741f', '#c8932a', '#94491e', '#8a2f1c', '#3f5c2a', '#a35c22'], col: { ground: '#66763a', ground2: '#857a42', rock: '#7c7468', snow: '#ffffff', verge: '#7a6440', litter: '#7d5630', far: '#8a7f86' }, hill: '#7f7788' },
    spring: { flora: [T('wvspring', 1.5), T('wvoak', 0.35), T('wvredbud', 0.4, 0.6, 0.95), T('wvdogwood', 0.22, 0.6, 0.9), T('birch', 0.25), T('wvhemlock', 0.3), fern, ...low], far: ['#86a84a', '#93b556', '#6f9440', '#7a8a52', '#b070a0', '#33592e'], col: { ground: '#6c9440', ground2: '#83a04a', rock: '#7c776b', snow: '#ffffff', verge: '#85754e', litter: '#6d6a3c', far: '#7f9a92' }, hill: '#6f8c8e' },
    winter: { flora: [T('wvbare', 1.5), T('snowpine', 0.75), low[1]], far: ['#8d8880', '#a5a29c', '#7a7670', '#3c5040', '#c9cdd0'], col: { ground: '#dfe4e8', ground2: '#b9b7aa', rock: '#75716a', snow: '#f4f7fa', verge: '#a89f8c', litter: '#c9c6be', far: '#9aa6b4' }, hill: '#8b98a8' },
  };
  // ------------------------------------------------------------------ ten regions, each a rally; every road carries its own season and surface
  const regions = IX.regions.map((r, i) => ({ id: r.id, name: r.name, country: r.name, flag: '⛰️', code: 'WV', blurb: r.blurb, index: i, real: true, surface: SURF.TARMAC, offroad: SURF.GRASS, mix: [],
    road: { hw: [2.8, 3.1], pStraight: 0.5, straight: [20, 120], grades: [0.06, 0.1, 0.18, 0.22, 0.2, 0.14, 0.07, 0.03], pInto: 0.45, maxGrade: 0.14, minSep: 34, boundR: 750 },
    terrain: { amp: 70, freq: 1 / 460, oct: 5, ridge: 0.3, tilt: [0, 0], water: null, snowCover: 0, rockSlope: 0.85 }, colors: SEASON.summer.col, jumps: { perKm: 0, h: [0.6, 1], w: [10, 14] }, fords: 0, flora: SEASON.summer.flora,
    props: { hay: 0.35, chevron: 0.8, building: null, crowd: ['#002855', '#eaaa00', '#ffffff'], animals: null, special: null }, farMountains: { h: 250, snow: false, color: SEASON.summer.hill } }));
  const courses = [];
  IX.stages.forEach((s) => { const wi = regions.findIndex((r) => r.id === s.r), R = regions[wi], S = SEASON[s.se]; R.courses = R.courses || [];
    const c = { name: s.n, km: s.km, char: s.ch, tod: s.tod, weather: s.wx, index: R.courses.length, world: wi, id: s.id, real: true, co: s.co, place: s.pl, kind: s.k, season: s.se, blurb: s.b, off: false };
    const win = s.se === 'winter', lid = R.id + '-' + s.se + '-' + s.k + (s.lanes || ''); if (s.k === 'inter') Object.assign(c, { inter: true, lanes: s.lanes, ref: s.ref, card: s.card }); KBIO[lid] = win ? 'snow' : 'forest';
    c.land = Object.assign({}, R, { id: lid, surface: s.sf, line: s.k === 'inter' ? 'inter' + s.lanes : s.k === 'main' ? 'yellow' : 'bare', offroad: win ? SURF.SNOW : SURF.GRASS, flora: S.flora, colors: S.col, farFlora: S.far, terrain: Object.assign({}, R.terrain, { snowCover: win ? 0.9 : 0, amp: 1e6 }), road: Object.assign({}, R.road, { hw: s.k === 'inter' ? (s.lanes === 3 ? [7.4, 7.4] : [5.7, 5.7]) : s.k === 'main' ? [3.35, 3.35] : s.k === 'back' ? [2.95, 2.95] : [2.7, 2.7], maxGrade: s.k === 'inter' ? 0.055 : win ? 0.085 : s.k === 'main' ? 0.12 : s.k === 'back' && s.sf === 0 ? 0.15 : 0.112 }), props: Object.assign({}, R.props, { guardrail: s.k === 'main' ? 1 : 0, hay: s.k === 'inter' ? 0 : s.k === 'main' ? 0.3 : 0.35, chevron: s.k === 'inter' ? 0 : 0.8 }), farMountains: { h: s.rel > 300 ? 300 : 200, snow: win, color: S.hill } });
    R.courses.push(c); courses.push(c); });
  WORLDS.length = 0; WORLDS.push(...regions.filter((r) => r.courses && r.courses.length)); WORLDS.forEach((w, i) => { w.index = i; for (const c of w.courses) c.world = i; }); ALL_COURSES.length = 0; ALL_COURSES.push(...WORLDS.flatMap((w) => w.courses));
  for (const w of WORLDS) WORLD_PIC[w.id] = 1;
  { const n = WORLDS.length, five = [0, 2, 3, 4, 7].filter((i) => i < n), all = WORLDS.map((w, i) => i).filter((i) => WORLDS[i].id !== 'inter'); Game.prototype.champNew = ((f) => function (o) { f.call(this, o); this.save.champ.worlds = o.rallies === 5 && n > 5 ? five : all; this.persist(); })(Game.prototype.champNew); }

  // ------------------------------------------------------------------ one road's file, and the real hills under it
  const undelta = (l, from, n) => { const o = new Float32Array(n * 2); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += l[from + i * 2]; z += l[from + i * 2 + 1]; o[i * 2] = x; o[i * 2 + 1] = z; } return o; };
  const line = (l, from) => undelta(l, from, (l.length - from) / 2).map((v) => v / 10);
  const unrun = (l, n, A = Uint8Array) => { const o = new A(n); let k = 0; for (let i = 0; i < l.length; i += 2) { o.fill(l[i], k, k + l[i + 1]); k += l[i + 1]; } return o; };
  async function fetchStage(id) {
    const r = await fetch(kpath(id)); if (!r.ok) throw new Error('road ' + r.status); let j;
    const b = new Uint8Array(await r.arrayBuffer()); j = b[0] === 0x1f ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json() : JSON.parse(new TextDecoder().decode(b));
    const n = j.n, p = new Float64Array(n * 2); { let x = 0, z = 0; for (let i = 0; i < n; i++) { x += j.p[i * 2]; z += j.p[i * 2 + 1]; p[i * 2] = x / 1000; p[i * 2 + 1] = z / 1000; } }
    const H = j.hill, h = new Float32Array(H.w * H.h); { let c0 = 0; for (let y = 0; y < H.h; y++) { c0 += H.d[y * H.w]; let v = c0; h[y * H.w] = v / 10; for (let x = 1; x < H.w; x++) { v += H.d[y * H.w + x]; h[y * H.w + x] = v / 10; } } }
    const D = { id, n, p, geo: j.geo, surf: unrun(j.surf, n), br: unrun(j.br, n), cov: Object.assign({}, j.cov, { d: unrun(j.cov.r, j.cov.w * j.cov.h) }), hill: { x: H.x, z: H.z, s: H.s, w: H.w, h: H.h, d: h, real: !!H.real },
      creeks: j.cr.map((l) => ({ big: l[0], p: line(l, 1) })), rail: j.rail.map((l) => ({ old: l[0], p: line(l, 1) })), power: j.pow.map((l) => ({ p: line(l, 0) })), side: j.side.map((l) => ({ surf: l[0], half: l[1] / 10, p: line(l, 2) })), bld: j.bld, poi: j.poi, town: j.town, inter: !!j.inter, opp: j.opp && j.opp.length ? line(j.opp, 0) : null, over: (j.over || []).map((o) => [o[0] / 10, o[1] / 10, o[2] * Math.PI / 180, o[3] / 10]) };
    if (!D.hill.real) { const g = await realHills(D).catch(() => null); if (g) D.hill = g; }
    return D;
  }
  // Public elevation tiles (Terrain Tiles on AWS: USGS 3DEP and others). Kept after the first visit, so a road driven once has its hills offline.
  const ZT = 13, TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/', bank = new Map(), late = (p, ms) => Promise.race([p, new Promise((ok, no) => setTimeout(() => no(new Error('slow')), ms))]);
  let offNet = 0;
  async function tile(x, y) { const key = x + '/' + y; if (bank.has(key)) return bank.get(key); const p = (async () => { const u = `${TILES}${ZT}/${x}/${y}.png`; let c = null, r = null; try { c = await caches.open('atr-hills-1'); r = await c.match(u); } catch (e) { /* private window */ }
    if (!r) { r = await late(fetch(u, { mode: 'cors' }), 6000); if (!r.ok) throw new Error('tile'); if (c) c.put(u, r.clone()).catch(() => {}); } const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), k = document.createElement('canvas'); k.width = k.height = 256; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; return h; })(); bank.set(key, p); p.catch(() => bank.delete(key)); if (bank.size > 24) bank.delete(bank.keys().next().value); return p; }
  async function realHills(D) {
    if (performance.now() < offNet || (window.ATR && ATR.opt && ATR.opt.hills === false)) return null; const H = D.hill, [lo, la, kx, ky, a, cx, cz] = D.geo, ca = Math.cos(a), sa = Math.sin(a), N = 256 * 2 ** ZT;
    const px = (x, z) => { const u = -(x + cx), v = z + cz, e = u * ca - v * sa, n = u * sa + v * ca, lon = lo + e / kx, f = (la + n / ky) * Math.PI / 180; return [(lon + 180) / 360 * N, (1 - Math.log(Math.tan(f) + 1 / Math.cos(f)) / Math.PI) / 2 * N]; };
    const s = 16, w = Math.ceil((H.w - 1) * H.s / s) + 1, h = Math.ceil((H.h - 1) * H.s / s) + 1, need = new Set(), P = new Float64Array(w * h * 2); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = px(H.x + i * s, H.z + j * s); P[(j * w + i) * 2] = q[0] - 0.5; P[(j * w + i) * 2 + 1] = q[1] - 0.5; for (const ox of [0, 1]) for (const oy of [0, 1]) need.add(((q[0] - 0.5 + ox) >> 8) + '/' + ((q[1] - 0.5 + oy) >> 8)); }
    if (need.size > 24) return null; const got = {}; try { await Promise.all([...need].map(async (k) => { const [x, y] = k.split('/'); got[k] = await tile(+x, +y); })); } catch (e) { offNet = performance.now() + 60000; return null; }
    const at = (x, y) => got[(x >> 8) + '/' + (y >> 8)][(y & 255) * 256 + (x & 255)], d = new Float32Array(w * h); let lo0 = 1e9, hi0 = -1e9; for (let i = 0; i < w * h; i++) { const x = P[i * 2], y = P[i * 2 + 1], ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const v = lerp(lerp(at(ix, iy), at(ix + 1, iy), fx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy); d[i] = v; lo0 = Math.min(lo0, v); hi0 = Math.max(hi0, v); }
    if (!(lo0 > 20 && hi0 < 1600)) return null; return { x: H.x, z: H.z, s, w, h, d, real: true };
  }
  WILD.load = (id) => { let p = WILD.data.get(id); if (p) return p.p; p = {}; p.p = fetchStage(id).then((D) => (p.D = D)); WILD.data.set(id, p); p.p.catch(() => WILD.data.delete(id)); if (WILD.data.size > 5) WILD.data.delete(WILD.data.keys().next().value); return p.p; };
  const ready = (id) => { const p = WILD.data.get(id); return p && p.D; };
  // a stage is built in one go, so its file has to be here first
  const start0 = Game.prototype.startStage; Game.prototype.startStage = function (o) { const c = !o.tutorial && WORLDS[o.wi].courses[o.ci]; if (!c || ready(c.id)) return start0.call(this, o); this.closeShowroom(); this.ui.hideAll(); this.loading(true, c, o.rev); this.hud.show(false); WILD.load(c.id).then(() => start0.call(this, o), () => { this.loading(false); this.toMenu(); this.toast('That road did not load. Check your connection and try again.'); }); };
  const fly0 = Game.prototype.kitFly; Game.prototype.kitFly = function (Q, back) { const c = courseById(Q.map); if (ready(c.id)) return fly0.call(this, Q, back); this.loading(true, c, !!Q.rev); WILD.load(c.id).then(() => fly0.call(this, Q, back), () => { this.loading(false); back(); this.toast('That road did not load. Check your connection and try again.'); }); };

  // ------------------------------------------------------------------ the land: smooth heights, with rivers lying level in their beds
  class RealField {
    constructor(D, seed) { this.D = D; this.H = D.hill; this.C = D.cov; this.n2 = new Noise2((seed + 7777) >>> 0); this.n3 = new Noise2((seed + 31337) >>> 0); this.corr = null; this.water(); }
    raw(x, z) { // smooth through the grid points (Catmull-Rom)
      const H = this.H, d = H.d, w = H.w, h = H.h, fx = clamp((x - H.x) / H.s, 0, w - 1.001), fz = clamp((z - H.z) / H.s, 0, h - 1.001), ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz; let s = 0;
      const k = (t) => { const a = t * t, b = a * t; return [(-b + 2 * a - t) / 2, (3 * b - 5 * a + 2) / 2, (-3 * b + 4 * a + t) / 2, (b - a) / 2]; }, kx = k(tx), kz = k(tz); for (let j = 0; j < 4; j++) { const r = Math.min(h - 1, Math.max(0, iz + j - 1)) * w; for (let i = 0; i < 4; i++) s += kz[j] * kx[i] * d[r + Math.min(w - 1, Math.max(0, ix + i - 1))]; } return s; }
    water() { const C = this.C, w = C.w, h = C.h, n = w * h, lv = new Float32Array(n), m = new Uint8Array(n); let any = false; for (let i = 0; i < n; i++) if (C.d[i] === 2) { m[i] = 1; any = true; lv[i] = this.raw(C.x + (i % w) * C.s, C.z + Math.floor(i / w) * C.s); } this.wet = any; if (!any) return; const tmp = new Float32Array(n);
      for (let p = 0; p < 30; p++) { for (let i = 0; i < n; i++) { if (!m[i]) continue; let s = lv[i], c = 1, lo = lv[i]; for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < n && m[j]) { s += lv[j]; c++; lo = Math.min(lo, lv[j]); } tmp[i] = s / c * 0.75 + lo * 0.25; } for (let i = 0; i < n; i++) if (m[i]) lv[i] = tmp[i]; }
      const ring = new Uint8Array(m); for (let p = 1; p <= 4; p++) { const add = []; for (let i = 0; i < n; i++) { if (ring[i]) continue; let s = 0, c = 0; for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < n && ring[j]) { s += lv[j]; c++; } if (c) add.push(i, s / c); } for (let q = 0; q < add.length; q += 2) { ring[add[q]] = p + 1; lv[add[q]] = add[q + 1]; } } this.lv = lv; this.ring = ring; }
    wl(x, z) { // [share of water here, its level] or null away from water
      if (!this.wet) return null; const C = this.C, w = C.w, fx = (x - C.x) / C.s, fz = (z - C.z) / C.s, ix = Math.floor(fx), iz = Math.floor(fz); if (ix < 0 || iz < 0 || ix >= w - 1 || iz >= C.h - 1) return null; const tx = fx - ix, tz = fz - iz, i = iz * w + ix, K = [[i, (1 - tx) * (1 - tz)], [i + 1, tx * (1 - tz)], [i + w, (1 - tx) * tz], [i + w + 1, tx * tz]]; let f = 0, l = 0, c = 0; for (const [j, q] of K) { if (C.d[j] === 2) f += q; if (this.ring[j]) { l += this.lv[j] * q; c += q; } } return c > 0.02 ? [f, l / c] : null; }
    natural(x, z) { let h = this.raw(x, z); if (this.corr) { const q = this.corr(x, z); h += q; } const w = this.wl(x, z); if (w) { const t = smoothstep(0.3, 0.75, w[0]); h = Math.max(h, w[1] + 0.9); h = lerp(h, w[1] - 1.7, t); } return h; }
    detail(x, z) { const w = this.wl(x, z); return w && w[0] > 0.1 ? 0 : this.n3.noise(x * 0.11, z * 0.11) * 0.4 + this.n2.noise(x * 0.37, z * 0.37) * 0.1; }
    cover(x, z) { const C = this.C, ix = Math.round((x - C.x) / C.s), iz = Math.round((z - C.z) / C.s); return ix < 0 || iz < 0 || ix >= C.w || iz >= C.h ? 1 : C.d[iz * C.w + ix]; }
  }
  const near2 = (p, x, z) => { let b = 1e18; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az; let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const u = ax + dx * t - x, v = az + dz * t - z; b = Math.min(b, u * u + v * v); } return Math.sqrt(b); };

  // ------------------------------------------------------------------ a stage from a real centre line
  const gen0 = generateStage; generateStage = function (W, C) {
    if (!C.real) return gen0(W, C); const D = ready(C.id); if (!D) throw new Error('road not loaded: ' + C.id); const st = new Stage(), seed = hashStr('wv/' + C.id), N = D.n; st.world = W; st.course = C; st.seed = seed; st.real = D; st.bump = 0; st.N = N; st.rng = new RNG(seed);
    for (const k of ['x', 'z', 'hd', 'k', 'kv']) st[k] = new Float32Array(N); for (let i = 0; i < N; i++) { st.x[i] = D.p[i * 2]; st.z[i] = D.p[i * 2 + 1]; }
    let h = 0; const hd = new Float64Array(N); for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), t = Math.atan2(D.p[b * 2] - D.p[a * 2], D.p[b * 2 + 1] - D.p[a * 2 + 1]); h = i ? h + wrapAngle(t - h) : t; hd[i] = h; } const hs = smoothArr(hd, 1, 1), k = new Float64Array(N); for (let i = 1; i < N - 1; i++) k[i] = (hs[i + 1] - hs[i - 1]) / (2 * DS); const ks = smoothArr(k, 1, 1); for (let i = 0; i < N; i++) { st.hd[i] = hs[i]; st.k[i] = ks[i]; }
    st.length = (N - 1) * DS; st.startS = PRE_START; st.finishS = Math.min(PRE_START + C.km * 1000, st.length - 110); st.stopS = Math.min(st.length - 25, st.finishS + 90); st.startIdx = st.idxAtS(st.startS); st.finishIdx = st.idxAtS(st.finishS); const dist = st.finishS - st.startS; st.splits = [0.25, 0.5, 0.75].map((f) => st.startS + dist * f); st.hw = W.road.hw[0];
    const F = st.field = new RealField(D, seed); let y = new Float64Array(N); const wlv = new Float64Array(N).fill(-1e9); for (let i = 0; i < N; i++) { y[i] = F.raw(st.x[i], st.z[i]); const w = F.wl(st.x[i], st.z[i]); if (w) wlv[i] = w[1] + (w[0] > 0.2 ? 3.4 : 1.7); }
    st.br = new Uint8Array(N); for (let i = 0; i < N; i++) if (D.br[i]) { let a = i; while (i < N && D.br[i]) i++; const over = []; for (let j = a; j < i; j++) { const w = F.wl(st.x[j], st.z[j]); over.push(w && w[0] > 0.3); } if ((i - a) * DS > 9) { for (let j = Math.max(0, a); j < i; j++) st.br[j] = 1; const y0 = y[Math.max(0, a - 3)], y1 = y[Math.min(N - 1, i + 2)]; if (D.inter && (i - a) * DS > 260) { const lo = []; for (let j = a; j < i; j++) { const w = F.wl(st.x[j], st.z[j]); lo.push(Math.max(F.raw(st.x[j], st.z[j]), w ? w[1] + 4 : -1e9) + 8); } const l = smoothArr(lo, 70, 2); for (let j = a; j < i; j++) y[j] = l[j - a]; } else for (let j = a; j < i; j++) y[j] = Math.max(y[j], lerp(y0, y1, (j - a) / Math.max(1, i - a))); } }
    for (let i = 0; i < N; i++) y[i] = Math.max(y[i], wlv[i]); if (D.inter) y = smoothArr(y, D.hill.real ? 45 : 170, 3); else if (D.hill.real) y = smoothArr(y, 9, 3); else { const lo = smoothArr(y, 110, 3), mid = smoothArr(y, 26, 3); y = lo.map((v, i) => v * 0.55 + mid[i] * 0.45); } /* worked-out hills: grade the road through them as a road crew would */ for (let i = 0; i < N; i++) y[i] = Math.max(y[i], wlv[i]); y = smoothArr(y, 8, 2); const gmax = W.road.maxGrade * DS, flat = (i) => { const d = Math.min(Math.abs(i - st.startIdx), i < st.startIdx ? 0 : 1e9, Math.abs(i - st.finishIdx), i > st.finishIdx && i < st.finishIdx + 25 ? 0 : 1e9); return d < 12 ? 0.02 * DS : d < 34 ? lerp(0.02 * DS, gmax, (d - 12) / 22) : gmax; }, gm = Float64Array.from({ length: N }, (_, i) => flat(i)); /* level ground at both lines, so nothing rolls away before the start */
    const grade = () => { for (let i = 1; i < N; i++) y[i] = clamp(y[i], y[i - 1] - gm[i], y[i - 1] + gm[i]); for (let i = N - 2; i >= 0; i--) y[i] = clamp(y[i], y[i + 1] - gm[i + 1], y[i + 1] + gm[i + 1]); }; for (let p = 0; p < 2; p++) { grade(); y = smoothArr(y, 5, 2); } y = easeLegs(st, y, st.hw, gmax); grade(); y = smoothArr(y, 3, 2);
    st.features = []; st.fords = []; st.y = Float32Array.from(y); for (let i = 1; i < N - 1; i++) st.kv[i] = (y[i + 1] - 2 * y[i] + y[i - 1]) / (DS * DS);
    // what is under the wheels: the map's own surface, road by road
    st.surf = new Uint8Array(N); const win = C.season === 'winter'; for (let i = 0; i < N; i++) st.surf[i] = D.surf[i]; { const r = new RNG(seed + 11), add = (s, per, len, ok) => { const n = Math.round(per * C.km * r.range(0.6, 1.3)); for (let q = 0; q < n; q++) { const a = r.int(st.startIdx + 30, st.finishIdx - 30), L = Math.round(r.range(len[0], len[1]) / DS); for (let i = a; i < Math.min(N, a + L); i++) if (ok(i)) st.surf[i] = s; } }; const loose = (i) => D.surf[i] !== SURF.TARMAC && !st.br[i]; if (win) { add(SURF.SNOW, D.inter ? 0.5 : 3.2, [60, 200], () => true); if (!D.inter) add(SURF.ICE, 0.8, [15, 45], (i) => Math.abs(y[Math.min(N - 1, i + 4)] - y[Math.max(0, i - 4)]) < 0.8); } else if (!D.inter) add(SURF.MUD, /rain|drizzle|storm/.test(C.weather) ? 1.2 : 0.35, [18, 60], (i) => loose(i) && Math.abs(y[Math.min(N - 1, i + 5)] - y[Math.max(0, i - 5)]) < 1.1); /* never mud on a climb */ }
    for (let i = 0; i < st.startIdx + 8; i++) st.surf[i] = st.surf[Math.min(N - 1, st.startIdx + 9)];
    st.hash = new SpatialHash(16); for (let i = 0; i < N - 1; i++) st.hash.insertBox(st.x[i], st.z[i], st.x[i + 1], st.z[i + 1], i); let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9; for (let i = 0; i < N; i++) { minX = Math.min(minX, st.x[i]); maxX = Math.max(maxX, st.x[i]); minZ = Math.min(minZ, st.z[i]); maxZ = Math.max(maxZ, st.z[i]); } st.bounds = { minX, maxX, minZ, maxZ };
    // the road was smoothed, so ease the hillside to it over 200 m: no walls beside the tarmac
    { const s = 24, m = 215, x0 = minX - m, z0 = minZ - m, w = Math.ceil((maxX - minX + 2 * m) / s) + 1, hh = Math.ceil((maxZ - minZ + 2 * m) / s) + 1, G = new Float32Array(w * hh), o = {}, dif = new Float64Array(N); for (let i = 0; i < N; i++) dif[i] = st.br[i] ? 0 : y[i] - F.raw(st.x[i], st.z[i]); const ds = smoothArr(dif, 6, 1); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const r = st.nearest(x0 + i * s, z0 + j * s, 195, o); if (r) G[j * w + i] = ds[r.i] * (1 - smoothstep(22, 195, r.dist)); }
      F.corr = (x, z) => { const fx = (x - x0) / s, fz = (z - z0) / s, ix = Math.floor(fx), iz = Math.floor(fz); if (ix < 0 || iz < 0 || ix >= w - 1 || iz >= hh - 1) return 0; const tx = fx - ix, tz = fz - iz, a = iz * w + ix; return lerp(lerp(G[a], G[a + 1], tx), lerp(G[a + w], G[a + w + 1], tx), tz); }; }
    // where things stand beside the road, for planting around them
    const occ = st.offHash = new SpatialHash(20); D.side.forEach((l, q) => { for (let i = 0; i + 3 < l.p.length; i += 2) occ.insertBox(l.p[i], l.p[i + 1], l.p[i + 2], l.p[i + 3], [l, i, l.half]); }); D.rail.forEach((l) => { for (let i = 0; i + 3 < l.p.length; i += 2) occ.insertBox(l.p[i], l.p[i + 1], l.p[i + 2], l.p[i + 3], [l, i, 2.2]); }); if (D.opp) for (let i = 0; i + 3 < D.opp.length; i += 2) occ.insertBox(D.opp[i], D.opp[i + 1], D.opp[i + 2], D.opp[i + 3], [{ p: D.opp, surf: SURF.TARMAC }, i, st.hw + 0.8]); D.creeks.forEach((l) => { for (let i = 0; i + 3 < l.p.length; i += 2) occ.insertBox(l.p[i], l.p[i + 1], l.p[i + 2], l.p[i + 3], [l, i, 2.4]); });
    st.offDist = (x, z) => { let b = 99; occ.query(x, z, 14, ([l, i, half]) => { const p = l.p, ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az; let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; b = Math.min(b, Math.hypot(ax + dx * t - x, az + dz * t - z) - half); }); return b; };
    const homes = st.homes = new SpatialHash(20); for (const b of D.bld) { const x = b[0] / 10, z = b[1] / 10, r = Math.hypot(b[2], b[3]) / 20; homes.insertBox(x - r, z - r, x + r, z + r, [x, z, r]); } const home = (x, z, m) => { let hit = false; homes.query(x, z, m + 2, (b) => { if (!hit && Math.hypot(b[0] - x, b[1] - z) < b[2] + m) hit = true; }); return hit; };
    const bare = D.bld.length < 25; st.cover = (x, z) => { const c = F.cover(x, z); return c === 1 ? 0.95 : c === 2 ? 0 : c === 3 ? 0.06 : c === 4 ? 0.16 : c === 5 ? 0.04 : c === 6 ? 0.4 : bare ? (F.n3.noise(x / 90, z / 90) > -0.15 ? 0.75 : 0.22) : 0.3; };
    st.blocked = (x, z) => { const w = F.wl(x, z); return (w && w[0] > 0.12) || st.offDist(x, z) < 1.6 || home(x, z, 2.6); }; st.home = home; const lit = new THREE.Color(W.colors.litter), rk = new THREE.Color('#8a8378'), bed = new THREE.Color('#6a6250'); st.tint = (c, x, z) => { const k = F.cover(x, z), w = F.wl(x, z); if (w && w[0] > 0.05) c.lerp(bed, 0.8); else if (k === 5) c.lerp(rk, 0.7); else { const q = st.cover(x, z); if (q > 0.5) c.lerp(lit, 0.62); } }; return st;
  };
  // a climb never strands anyone: below walking pace with the throttle down, the car gets just enough of a push to keep crawling
  const step0 = Car.prototype.step; Car.prototype.step = function (dt, inp) { step0.call(this, dt, inp); const st = this.st; if (!st || !st.real || !(this.thr > 0.12) || this.u < -1 || this.u > 5.5 || !this.q || this.q.dist > st.hw + 1.5) { this.crawl = 0; return; } const i = this.q.i, up = (st.y[Math.min(st.N - 1, i + 2)] - st.y[Math.max(0, i - 2)]) / (4 * DS) * Math.cos(this.yaw - st.hd[i]); if (up < 0.02) { this.crawl = 0; return; } this.crawl = Math.min(1, (this.crawl || 0) + dt * 0.8); const a = this.crawl * G * (up + 0.06) * clamp(1 - this.u / 5.5, 0, 1) * dt; this.vx += Math.sin(this.yaw) * a; this.vz += Math.cos(this.yaw) * a; };
  const query0 = Stage.prototype.query; Stage.prototype.query = function (x, z, hint, out) { query0.call(this, x, z, hint, out); if (this.real && out.dist > this.hw + 0.6) { const w = this.field.wl(x, z); if (w && w[0] > 0.3 && out.h < w[1] - 0.15) out.surf = SURF.WATER; else { const d = this.offDist(x, z); if (d < 0) { let s = out.surf; this.offHash.query(x, z, 8, ([l]) => { if (l.surf != null) s = l.surf; }); out.surf = s; } } } return out; };
  const flip0 = flipStage; flipStage = function (st) { if (st.br) { st.br.reverse(); st.flipped = true; } return flip0(st); };

  // creeks, side roads and the railway are cut into or laid on the ground once the road itself is in place
  const lay = (st, p, hw, deep, kind) => { const T = st.terrain, pts = [], o = {}; let acc = 0; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 4)); for (let j = 0; j < n; j++) pts.push([p[i] + dx * j / n, p[i + 1] + dz * j / n, 0]); } if (p.length >= 4) pts.push([p[p.length - 2], p[p.length - 1], 0]); for (const q of pts) q[2] = T.heightAt(q[0], q[1]);
    const sm = (r) => { const y = smoothArr(pts.map((q) => q[2]), r, 2); pts.forEach((q, i) => { q[2] = y[i]; }); }; if (kind === 'creek') { for (let i = 0; i < pts.length; i++) { const q = pts[i]; q[2] = Math.min(q[2], T.heightAt(q[0] + 3, q[1]), T.heightAt(q[0] - 3, q[1]), T.heightAt(q[0], q[1] + 3), T.heightAt(q[0], q[1] - 3)); } sm(4); for (const q of pts) q[2] -= 0.45; } else { sm(kind === 'opp' ? 45 : kind === 'rail' ? 10 : 5); if (kind === 'opp') { let hint = -1; for (const q of pts) { const n = st.nearest(q[0], q[1], 250, o); if (n) { q[2] = n.y + clamp(q[2] - n.y, -5, 5) * smoothstep(22, 60, n.dist); q.br = !!st.br[n.i]; hint = n.i; if (q.br) q[2] = n.y; } } sm(8); } }
    const R = hw + Math.max(2.5, T.sp * 1.1), done = new Map(); for (let i = 0; i + 1 < pts.length; i++) { if (pts[i].br) continue; const [ax, az, ay] = pts[i], [bx, bz, by] = pts[i + 1], x0 = Math.max(0, Math.ceil((Math.min(ax, bx) - R - T.x0) / T.sp)), x1 = Math.min(T.nx - 1, Math.floor((Math.max(ax, bx) + R - T.x0) / T.sp)), z0 = Math.max(0, Math.ceil((Math.min(az, bz) - R - T.z0) / T.sp)), z1 = Math.min(T.nz - 1, Math.floor((Math.max(az, bz) + R - T.z0) / T.sp)), dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) { const x = T.x0 + gx * T.sp, z = T.z0 + gz * T.sp, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d > R) continue; const v = gz * T.nx + gx, e = done.get(v); if (!e || d < e[0]) done.set(v, [d, lerp(ay, by, t)]); } }
    for (const [v, [d, y]] of done) { if (T.dist[v] < st.hw + 1 + T.sp * 1.45) continue; const f = 1 - smoothstep(hw + (deep ? 0.2 : T.sp * 0.5), R, d); T.h[v] = deep ? Math.min(T.h[v], lerp(T.h[v], y - deep, f)) : lerp(T.h[v], y - 0.1, f); } return pts; };
  WILD.ground = (st) => { if (!st.real) return; const D = st.real, o = {}; st.ways = { creek: D.creeks.map((l) => lay(st, l.p, l.big ? 2.6 : 1.5, 0.7, 'creek')), side: D.side.map((l) => Object.assign(lay(st, l.p, l.half, 0, 'side'), { half: l.half, surf: l.surf })), opp: D.opp ? lay(st, D.opp, st.hw + 0.6, 0, 'opp') : null, rail: D.rail.map((l) => Object.assign(lay(st, l.p, 2.1, 0, 'rail'), { old: l.old })) }; const T = st.terrain, lim = st.hw + 0.9 + T.sp * 1.42; for (let v = 0; v < T.h.length; v++) if (T.dist[v] < lim) T.h[v] = Math.min(T.h[v], T.ry[v] - 0.13); /* no bank ever leans over the edge of the road */
    for (let i = 0; i < st.N; i++) if (st.br[i]) { const R = st.hw + 26, g0 = Math.max(0, Math.ceil((st.x[i] - R - T.x0) / T.sp)), g1 = Math.min(T.nx - 1, Math.floor((st.x[i] + R - T.x0) / T.sp)), h0 = Math.max(0, Math.ceil((st.z[i] - R - T.z0) / T.sp)), h1 = Math.min(T.nz - 1, Math.floor((st.z[i] + R - T.z0) / T.sp)); for (let gz = h0; gz <= h1; gz++) for (let gx = g0; gx <= g1; gx++) { const d = Math.hypot(T.x0 + gx * T.sp - st.x[i], T.z0 + gz * T.sp - st.z[i]); if (d > R) continue; const v = gz * T.nx + gx, top = st.y[i] - 1.3 + Math.max(0, d - st.hw - T.sp * 1.45) * 0.7; if (T.h[v] > top && T.dist[v] > lim) T.h[v] = top; } } /* and no hillside comes up through a bridge */ };

  // ------------------------------------------------------------------ what stands beside the road
  const scat0 = scatterStage; scatterStage = function (st) {
    WILD.ground(st); const sc = scat0(st); if (!st.real) return sc; const D = st.real, T = st.terrain, rng = new RNG(st.seed + 404), o = {}, dist = (x, z) => { const r = st.nearest(x, z, 60, o); return r ? r.dist : 99; }, push = (t, q) => (sc.inst[t] || (sc.inst[t] = [])).push(q), wall = (x, z, L, W, a) => { const s = Math.sin(a), c = Math.cos(a), P = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [x + s * L / 2 * i + c * W / 2 * j, z + c * L / 2 * i - s * W / 2 * j]); for (let k = 0; k < 4; k++) { const p = P[k], q = P[(k + 1) % 4]; addSegment(sc, p[0], p[1], q[0], q[1], 'building'); } };
    sc.blocks = []; let rich = 0; for (const b of D.bld) { const x = b[0] / 10, z = b[1] / 10, L = b[2] / 10, W = b[3] / 10, a = b[4] * DEG, k = b[5], d = dist(x, z); if (d < Math.min(L, W) / 2 + st.hw + 0.8) continue; { const sa = Math.sin(a), ca = Math.cos(a); let clash = false; for (let i = -1; i <= 1 && !clash; i += 0.25) for (const j of [-1, 0, 1]) if (dist(x + sa * L / 2 * i + ca * W / 2 * j, z + ca * L / 2 * i - sa * W / 2 * j) < st.hw + 1.2) clash = true; if (clash) continue; } /* never let a long building reach the road */ const y = Math.min(T.heightAt(x, z), T.heightAt(x + Math.sin(a) * L / 2, z + Math.cos(a) * L / 2), T.heightAt(x - Math.sin(a) * L / 2, z - Math.cos(a) * L / 2)), v = rng.next();
      if (d < 45) wall(x, z, L, W, a); // the long side runs along a; fronts face the road
      const r = st.nearest(x, z, 99, o), face = r ? Math.atan2(st.x[r.i] - x, st.z[r.i] - z) : 0; let ry = a + Math.PI / 2; if (Math.cos(face - ry) < 0) ry += Math.PI; const fit = (w, dd) => clamp(Math.sqrt(L * W / (w * dd)), 0.72, 1.7);
      if (k === 1) push('chapel', { x, y, z, ry, s: clamp(Math.sqrt(L * W / 60), 0.9, 1.6), v, d }); else if (k === 0 && d < 75 && rich < 150) { rich++; const t = v < 0.62 ? 'wvhouse' : v < 0.84 ? 'farmhouse' : 'cabin', S = { wvhouse: [8, 6], farmhouse: [8.2, 5.4], cabin: [6.2, 4.8] }[t]; push(t, { x, y, z, ry, s: fit(S[0], S[1]), v, d }); } else if (k === 3 && L * W < 160) push('shed', { x, y, z, ry, s: fit(7, 5.4), v, d }); else sc.blocks.push({ x, y, z, a, L, W, k, v, lv: b[6] }); }
    // few houses are drawn on the map out in the country, so a handful of farm buildings stand in there
    if (D.bld.length < 4) { const n = Math.round(st.course.km * 1.5); for (let t = 0, p = 0; p < n && t < n * 25; t++) { const i = rng.int(st.startIdx + 20, st.finishIdx), sd = rng.sign(), off = st.hw + rng.range(12, 50), h = st.hd[i], x = st.x[i] - Math.cos(h) * off * sd, z = st.z[i] + Math.sin(h) * off * sd, d = dist(x, z); if (d < st.hw + 9 || T.slopeAt(x, z) > 0.3 || st.blocked(x, z) || st.cover(x, z) > 0.8 && rng.next() > 0.15) continue; const ty = ['wvhouse', 'farmhouse', 'cabin', 'shed'][rng.int(0, 3)]; push(ty, { x, y: T.heightAt(x, z), z, ry: h + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + rng.range(-0.3, 0.3), s: rng.range(0.9, 1.15), v: rng.next(), d }); addCircle(sc, x, z, 4.3, 'building'); p++; } }
    // trees that ended up in a stand-in yard go
    for (const t in sc.inst) if (TREE_TRUNK[t] && t !== 'rock') sc.inst[t] = sc.inst[t].filter((q) => !['wvhouse', 'farmhouse', 'cabin', 'shed', 'chapel'].some((b) => (sc.inst[b] || []).some((h) => Math.abs(h.x - q.x) < 6 && Math.abs(h.z - q.z) < 6)));
    // bridges always have rails
    sc.decks = []; for (let i = 0; i < st.N; i++) if (st.br[i]) { const a = Math.max(0, i - 1); while (i < st.N && st.br[i]) i++; const b = Math.min(st.N - 1, i + 1); sc.decks.push([a, b]); for (const sd of [-1, 1]) { const run = []; for (let j = a; j <= b; j += 2) run.push({ x: st.x[j] - Math.cos(st.hd[j]) * sd * (st.hw + 0.75), z: st.z[j] + Math.sin(st.hd[j]) * sd * (st.hw + 0.75), y: st.y[j] }); sc.rails.push(run); for (let j = 0; j + 1 < run.length; j++) addSegment(sc, run[j].x, run[j].z, run[j + 1].x, run[j + 1].z, 'rail'); } }
    // the interstate: a barrier down the median and along the edge, open only where a ramp joins
    if (D.inter) { const o2 = {}; let ms = 1; if (D.opp) { let c = 0; for (let i = 0; i < st.N; i += 60) { let b = 1e9, bx = 0, bz = 0; for (let k = 0; k < D.opp.length; k += 4) { const d = Math.hypot(D.opp[k] - st.x[i], D.opp[k + 1] - st.z[i]); if (d < b) { b = d; bx = D.opp[k]; bz = D.opp[k + 1]; } } c += Math.sign((bx - st.x[i]) * -Math.cos(st.hd[i]) + (bz - st.z[i]) * Math.sin(st.hd[i])); } ms = c >= 0 ? 1 : -1; } st.medianSide = ms;
      for (const sd of [-1, 1]) { let run = []; const end = () => { if (run.length > 1) { sc.rails.push(run); for (let j = 0; j + 1 < run.length; j++) addSegment(sc, run[j].x, run[j].z, run[j + 1].x, run[j + 1].z, 'rail'); } run = []; }; for (let i = 1; i < st.N - 1; i += 3) { const x = st.x[i] - Math.cos(st.hd[i]) * sd * (st.hw + 1), z = st.z[i] + Math.sin(st.hd[i]) * sd * (st.hw + 1); if (sd !== ms && st.offDist(x, z) < 2.2 || st.br[i]) { end(); continue; } run.push({ x, z, y: st.y[i] }); if (run.length > 60) { const l = run[run.length - 1]; end(); run = [l]; } } end(); } }
    // place-name signs, and poles with wires along the paved roads
    const used = [st.startS, ...st.splits, st.finishS]; for (const [n, , i] of D.town.slice(0, 5)) { let s = clamp(i, st.startIdx + 25, st.finishIdx - 25) * DS; if (st.flipped) s = st.length - s; if (used.some((u) => Math.abs(u - s) < 35)) continue; used.push(s); sc.props.push({ kind: 'splitboard', s, label: n.toUpperCase(), town: true }); }
    if (D.inter) for (const f of [0.012, 0.36, 0.7]) { const s = st.startS + (st.finishS - st.startS) * f + 60; if (!used.some((u) => Math.abs(u - s) < 35)) { used.push(s); const back = { north: 'SOUTH', south: 'NORTH', east: 'WEST', west: 'EAST' }[st.course.card]; sc.props.push({ kind: 'splitboard', s, label: st.course.ref.replace(' ', '-') + ' ' + (st.flipped ? back : st.course.card.toUpperCase()), town: true }); } }
    sc.poles = []; if (st.course.kind !== 'dirt' && !D.inter) { const sd = rng.sign(); let run = []; for (let i = st.startIdx - 12; i < st.N - 4; i += 21) { const h = st.hd[Math.max(0, i)], x = st.x[Math.max(0, i)] - Math.cos(h) * sd * (st.hw + 4.2), z = st.z[Math.max(0, i)] + Math.sin(h) * sd * (st.hw + 4.2), w = st.field.wl(x, z); if (dist(x, z) < st.hw + 3 || st.offDist(x, z) < 0.6 || st.home(x, z, 0.6) || (w && w[0] > 0.1)) { if (run.length > 1) sc.poles.push(run); run = []; continue; } run.push({ x, z, y: T.heightAt(x, z), h }); addCircle(sc, x, z, 0.17, 'tree'); } if (run.length > 1) sc.poles.push(run); }
    return sc;
  };

  // ------------------------------------------------------------------ drawing it
  const V = StageView.prototype, ribbon = (view, pts, half, up, mat, part, uvk = 6) => { const n = pts.length; if (n < 2) return; const pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), nor = new Float32Array(n * 6), ix = [], T = view.st.terrain; let s = 0; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = -(b[1] - a[1]) / l, rz = (b[0] - a[0]) / l, q = pts[i]; if (i) s += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); const L = [q[0] - rx * half, q[1] - rz * half], R = [q[0] + rx * half, q[1] + rz * half], y = q[2] + up; pos.set([L[0], part === 'side' ? Math.max(y, T.heightAt(L[0], L[1]) + 0.05) : y, L[1], R[0], part === 'side' ? Math.max(y, T.heightAt(R[0], R[1]) + 0.05) : y, R[1]], i * 6); nor.set([0, 1, 0, 0, 1, 0], i * 6); uv.set([0, s / uvk, 1, s / uvk], i * 4); if (i < n - 1) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = view.track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.part = part; view.root.add(m); return m; };
  const water0 = V.buildWater; V.buildWater = function () {
    water0.call(this); const st = this.st; if (!st.real) return; const W = st.world, F = st.field, C = F.C, sc = st.scatter, win = st.course.season === 'winter', big = this.settings.quality !== 'potato';
    const wet = this.track(new THREE.MeshStandardMaterial({ color: win ? '#5c7480' : '#4a6658', roughness: 0.1, metalness: 0.12, transparent: true, opacity: 0.9, normalMap: rippleTexture(), normalScale: new THREE.Vector2(0.5, 0.5), side: THREE.DoubleSide })); if (big) this.waterMat = this.waterMat || wet;
    for (const p of st.ways.creek) ribbon(this, p, 2.4, 0.12, wet, 'creek', 5);
    if (F.wet) { const pos = [], uv = [], ix = [], id = new Map(), w = C.w, vert = (i) => { let k = id.get(i); if (k == null) { k = pos.length / 3; id.set(i, k); const x = C.x + (i % w) * C.s, z = C.z + Math.floor(i / w) * C.s; pos.push(x, F.lv[i], z); uv.push(x / 14, z / 14); } return k; }; for (let z = 0; z < C.h - 1; z++) for (let x = 0; x < w - 1; x++) { const i = z * w + x, q = [i, i + 1, i + w, i + w + 1]; if (!q.some((j) => C.d[j] === 2) || !q.every((j) => F.ring[j])) continue; const [a, b, c, d] = q.map(vert); ix.push(a, c, b, b, c, d); } if (ix.length) { const g = this.track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, wet); m.userData.part = 'lake'; this.root.add(m); } }
    // side roads and the railway
    const mats = {}, sm = (s) => mats[s] || (mats[s] = this.track(new THREE.MeshLambertMaterial({ map: roadTexture(s, Object.assign({}, W, { line: 'bare', id: W.id + 'x' })), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))); for (const p of st.ways.side) ribbon(this, p, p.half, 0.06, sm(win ? SURF.SNOW : p.surf), 'side', 9);
    if (st.ways.rail.length) { const bal = this.track(new THREE.MeshLambertMaterial({ color: '#8a857c', map: detailTexture() })), steel = this.track(new THREE.MeshStandardMaterial({ color: '#8f8a86', roughness: 0.35, metalness: 0.7 })), tie = []; for (const p of st.ways.rail) { ribbon(this, p, 2.0, 0.12, bal, 'rail', 3); if (p.old) continue; for (const s of [-1, 1]) ribbon(this, p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * 0.72 * s, q[1] + (b[0] - a[0]) / l * 0.72 * s, q[2]]; }), 0.05, 0.36, steel, 'rail'); for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 0.8) tie.push([lerp(a[0], b[0], s / L), lerp(a[2], b[2], s / L) + 0.2, lerp(a[1], b[1], s / L), an]); } } if (tie.length && big) { const im = new THREE.InstancedMesh(this.track(new THREE.BoxGeometry(2.5, 0.16, 0.24)), this.track(new THREE.MeshLambertMaterial({ color: '#4c3f34' })), tie.length), o = new THREE.Object3D(); tie.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.rotation.y = t[3]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.computeBoundingSphere(); this.root.add(im); } }
    // bridge decks and piers
    if (sc.decks.length) { const B = new GeoBuilder(); for (const [a, b] of sc.decks) for (let i = a; i < b; i++) { const dx = st.x[i + 1] - st.x[i], dz = st.z[i + 1] - st.z[i], L = Math.hypot(dx, dz), an = Math.atan2(dx, dz), x = (st.x[i] + st.x[i + 1]) / 2, z = (st.z[i] + st.z[i + 1]) / 2, y = (st.y[i] + st.y[i + 1]) / 2; B.add(G_.box(st.hw * 2 + 1.9, 0.7, L + 0.1), '#a9a59b', x, y - 0.4, z, 0, an, 0); for (const s of [-1, 1]) B.add(G_.box(0.28, 0.5, L + 0.1), '#bcb8ae', x - Math.cos(an) * s * (st.hw + 0.8), y + 0.2, z + Math.sin(an) * s * (st.hw + 0.8), 0, an, 0); if ((i - a) % (st.real.inter ? 18 : 9) === 4) { const g = st.terrain.heightAt(x, z); if (y - g > 1.6) B.add(G_.box(st.hw * 1.5, y - g + 1.2, 0.9), '#98948a', x, (y + g) / 2 - 0.9, z, 0, an, 0); } } const m = new THREE.Mesh(this.track(B.build()), this.track(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture() }))); m.castShadow = true; m.receiveShadow = true; m.userData.part = 'bridge'; this.root.add(m); }
    if (st.ways.opp) { ribbon(this, st.ways.opp, st.hw + 0.6, 0.06, this.track(new THREE.MeshLambertMaterial({ map: roadTexture(SURF.TARMAC, W), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), 'side', 9); this.wildTraffic(); }
    if (st.ways.opp && st.ways.opp.some((q) => q.br)) { const P = st.ways.opp, B = new GeoBuilder(); for (let i = 0; i + 1 < P.length; i++) { if (!P[i].br) continue; const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], L = Math.hypot(dx, dz), an = Math.atan2(dx, dz), x = (P[i][0] + P[i + 1][0]) / 2, z = (P[i][1] + P[i + 1][1]) / 2, y = (P[i][2] + P[i + 1][2]) / 2; B.add(G_.box(st.hw * 2 + 1.9, 0.7, L + 0.2), '#a9a59b', x, y - 0.42, z, 0, an, 0); for (const s of [-1, 1]) B.add(G_.box(0.28, 0.9, L + 0.2), '#bcb8ae', x - Math.cos(an) * s * (st.hw + 0.8), y + 0.4, z + Math.sin(an) * s * (st.hw + 0.8), 0, an, 0); if (i % 9 === 4) { const g = st.terrain.heightAt(x, z); if (y - g > 1.6) B.add(G_.box(st.hw * 1.5, y - g + 1.2, 1.1), '#98948a', x, (y + g) / 2 - 0.9, z, 0, an, 0); } } const m = new THREE.Mesh(this.track(B.build()), this.track(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture() }))); m.castShadow = true; m.receiveShadow = true; m.userData.part = 'bridge'; this.root.add(m); }
    if (st.real.over.length) { const B = new GeoBuilder(); for (const [x0, z0, a, w] of st.real.over) { const n = st.nearest(x0, z0, 60, {}); if (!n) continue; const top = n.y + 6.6, sn = Math.sin(a), cs = Math.cos(a), P = st.ways.opp; let lo = -(st.hw + 9), hi = st.hw + 9; if (P) { let b = 1e9, at = 0; for (const q of P) { const u = (q[0] - x0) * sn + (q[1] - z0) * cs, v = Math.abs((q[0] - x0) * cs - (q[1] - z0) * sn); if (v < 5 && Math.abs(u) < 90 && Math.abs(u) > 8 && v < b) { b = v; at = u; } } if (at > 0) hi = at + st.hw + 9; else if (at < 0) lo = at - st.hw - 9; } const L = hi - lo, m = (hi + lo) / 2, put = (g, c, u, y) => B.add(g, c, x0 + sn * u, y, z0 + cs * u, 0, a, 0); put(G_.box(w + 2.4, 1.2, L), '#a39f95', m, top); for (const s of [-1, 1]) B.add(G_.box(0.3, 1, L), '#b8b4aa', x0 + sn * m + cs * s * (w / 2 + 1.05), top + 1, z0 + cs * m - sn * s * (w / 2 + 1.05), 0, a, 0); const peg = hi - lo > 2 * st.hw + 26 ? [st.hw + 3.2, -(st.hw + 3.2)] : []; for (const u of [lo + 1, hi - 1, ...peg]) { const g = st.terrain.heightAt(x0 + sn * u, z0 + cs * u), e = u === lo + 1 || u === hi - 1; put(G_.box(w + (e ? 2.4 : 0.6), Math.max(1, top - g + 1), e ? 2.4 : 1), '#98948a', u, (top + g) / 2 - 0.8); } } if (B.parts.length) { const m = new THREE.Mesh(this.track(B.build()), this.track(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture() }))); m.castShadow = true; m.receiveShadow = true; m.userData.part = 'overpass'; this.root.add(m); } }
    this.wildBlocks(); this.wildFar(); this.wildPoles();
  };
  const SIDING = ['#e8e4d8', '#d8d4c8', '#c9d3d6', '#b8c2b4', '#d9c8a6', '#e9e9ea', '#a8b4bc', '#b79a7c', '#9c5a48'], ROOFS = ['#4a4c50', '#5c5048', '#3c4248', '#6a5a50', '#7a3c30', '#8a9096'];
  V.wildBlocks = function () { // true-size buildings: houses further off, garages, trailers, shops and blocks
    const st = this.st, L = st.scatter.blocks; if (!L.length) return; const bins = new Map(), far = this.settings.quality === 'potato' ? 110 : 320, o = {}, c = new THREE.Color();
    const quad = (B, a, b, d, e, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, d, a, d, e]) { B.p.push(...p); B.n.push(n[0] / l, n[1] / l, n[2] / l); B.c.push(col.r, col.g, col.b); } };
    for (const b of L) { const key = Math.floor(b.x / 200) + '|' + Math.floor(b.z / 200); let B = bins.get(key); if (!B) bins.set(key, (B = { p: [], n: [], c: [] })); const flat = b.k === 5, h = flat ? Math.max(4, (b.lv || clamp(Math.round(Math.sqrt(b.L * b.W) / 14), 1, 4)) * 3.4) : b.k === 4 ? 2.7 : b.k === 2 ? 2.5 : b.L * b.W > 130 ? 5.2 : 3.4, s = Math.sin(b.a), k = Math.cos(b.a), W2 = b.W / 2, L2 = b.L / 2, P = (i, j, y) => [b.x + s * i + k * j, b.y + y, b.z + k * i - s * j], rise = flat ? 0 : b.k === 4 ? 0.35 : W2 * 0.55, wall = c.set(flat ? ['#a5584a', '#b9b2a4', '#8f9499', '#c8c0ae', '#7d6a5c'][Math.floor(b.v * 5)] : SIDING[Math.floor(b.v * SIDING.length)]).clone(), dark = wall.clone().multiplyScalar(0.86), roof = new THREE.Color(flat ? '#5d5f62' : ROOFS[Math.floor(b.v * 97) % ROOFS.length]), glass = new THREE.Color(this.tod.night ? (b.v > 0.45 ? '#ffd98a' : '#1c2430') : '#3d4c58');
      quad(B, P(-L2, W2, -1), P(L2, W2, -1), P(L2, W2, h), P(-L2, W2, h), wall); quad(B, P(L2, -W2, -1), P(-L2, -W2, -1), P(-L2, -W2, h), P(L2, -W2, h), wall); quad(B, P(L2, W2, -1), P(L2, -W2, -1), P(L2, -W2, h), P(L2, W2, h), dark); quad(B, P(-L2, -W2, -1), P(-L2, W2, -1), P(-L2, W2, h), P(-L2, -W2, h), dark);
      if (flat) quad(B, P(-L2, W2, h), P(L2, W2, h), P(L2, -W2, h), P(-L2, -W2, h), roof); else { const e = 0.35, y0 = h - e * rise / W2; quad(B, P(-L2 - e, W2 + e, y0), P(L2 + e, W2 + e, y0), P(L2 + e, 0, h + rise), P(-L2 - e, 0, h + rise), roof); quad(B, P(L2 + e, -W2 - e, y0), P(-L2 - e, -W2 - e, y0), P(-L2 - e, 0, h + rise), P(L2 + e, 0, h + rise), roof.clone().multiplyScalar(0.9)); quad(B, P(L2, W2, h), P(L2, -W2, h), P(L2, 0, h + rise), P(L2, 0, h + rise), dark); quad(B, P(-L2, -W2, h), P(-L2, W2, h), P(-L2, 0, h + rise), P(-L2, 0, h + rise), dark); }
      if (b.k !== 2) { const fl = Math.max(1, Math.floor(h / 3.2)), nw = Math.min(14, Math.max(2, Math.floor(b.L / 3.4))); for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const x = -L2 + (i + 0.5) * b.L / nw, y = 1 + f * 3.3; if (y + 1.3 > h) continue; quad(B, P(x - 0.5, W2 + 0.04, y), P(x + 0.5, W2 + 0.04, y), P(x + 0.5, W2 + 0.04, y + 1.2), P(x - 0.5, W2 + 0.04, y + 1.2), glass); quad(B, P(x + 0.5, -W2 - 0.04, y), P(x - 0.5, -W2 - 0.04, y), P(x - 0.5, -W2 - 0.04, y + 1.2), P(x + 0.5, -W2 - 0.04, y + 1.2), glass); } } }
    const mat = this.track(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); for (const B of bins.values()) { const g = this.track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = this.settings.quality === 'high' || this.settings.quality === 'ultra'; m.userData.part = 'homes'; this.root.add(m); } };
  // ---- traffic on the far side of the median: it keeps its own lanes and speed, and slow lorries hold the outside lane
  const RIGS = { car: [4.5, (B, b) => { B.add(G_.box(1.78, 0.62, 4.4), b, 0, 0.62, 0).add(G_.box(1.52, 0.55, 2.2), '#26323c', 0, 1.18, -0.15).add(G_.box(1.4, 0.06, 1.7), b, 0, 1.47, -0.2); }], suv: [4.8, (B, b) => { B.add(G_.box(1.9, 0.85, 4.7), b, 0, 0.82, 0).add(G_.box(1.7, 0.62, 3.2), '#26323c', 0, 1.52, -0.5).add(G_.box(1.6, 0.08, 3), b, 0, 1.86, -0.5); }],
    pickup: [5.6, (B, b) => { B.add(G_.box(1.95, 0.72, 5.5), b, 0, 0.82, 0).add(G_.box(1.7, 0.66, 1.9), '#26323c', 0, 1.48, 0.35).add(G_.box(1.6, 0.07, 1.6), b, 0, 1.84, 0.3).add(G_.box(1.6, 0.2, 2), '#1c1e20', 0, 1.14, -1.7); }], van: [5.9, (B, b) => { B.add(G_.box(2, 1.9, 5.4), b, 0, 1.4, -0.2).add(G_.box(1.85, 0.62, 0.5), '#26323c', 0, 1.75, 2.35).add(G_.box(1.9, 0.8, 0.8), b, 0, 0.85, 2.6); }],
    semi: [20, (B, b) => { B.add(G_.box(2.5, 2.75, 13.4), '#e8e8e4', 0, 2.65, -3.2).add(G_.box(2.45, 0.28, 13.2), '#3a3c40', 0, 1.12, -3.2).add(G_.box(2.35, 2.2, 2.2), b, 0, 2.15, 5.2).add(G_.box(2.2, 0.85, 0.1), '#26323c', 0, 2.75, 6.34).add(G_.box(1.9, 1.25, 1.9), b, 0, 1.45, 7.2).add(G_.box(2.3, 0.4, 0.3), '#c8ccd0', 0, 0.7, 8.2); for (const x of [-1.05, 1.05]) B.add(G_.cyl(0.09, 0.09, 2.2, 6), '#c8ccd0', x, 3, 4.05); }], tanker: [18, (B, b) => { B.add(G_.cyl(1.15, 1.15, 12, 14), '#c9ced3', 0, 2.2, -3, Math.PI / 2, 0, 0).add(G_.box(2.2, 0.3, 11.6), '#3a3c40', 0, 1, -3).add(G_.box(2.35, 2.2, 2.2), b, 0, 2.15, 5.2).add(G_.box(2.2, 0.85, 0.1), '#26323c', 0, 2.75, 6.34).add(G_.box(1.9, 1.25, 1.9), b, 0, 1.45, 7.2); }] };
  const WH = { car: [[0.8, 1.35], [0.8, -1.35]], suv: [[0.86, 1.45], [0.86, -1.45]], pickup: [[0.88, 1.75], [0.88, -1.65]], van: [[0.9, 1.9], [0.9, -1.7]], semi: [[1.05, 6.9], [1.05, 3.6], [1.05, 2.4], [1.05, -7.4], [1.05, -8.7]], tanker: [[1.05, 6.9], [1.05, 3.6], [1.05, 2.4], [1.05, -6.6], [1.05, -7.9]] };
  V.wildTraffic = function () { const st = this.st, P = st.ways.opp, n = P.length, S = new Float64Array(n); for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const len = S[n - 1], rng = new RNG(st.seed + 777), night = this.tod.night, kinds = ['car', 'car', 'car', 'suv', 'suv', 'pickup', 'pickup', 'van', 'semi', 'semi', 'tanker'], count = { potato: 34, low: 56, medium: 84, high: 110, ultra: 130 }[this.settings.quality] || 70, by = {}, T = [], paint = ['#f2f2f0', '#d9dbdd', '#8d9297', '#2b2e33', '#1d3557', '#7a1f1f', '#b23a2c', '#2f5d46', '#c9b98f', '#3f6f9f', '#e0a526'], lanes = st.course.lanes === 3 ? 3 : 2, wide = 3.65;
    for (let i = 0; i < count; i++) { const k = kinds[rng.int(0, kinds.length - 1)], big = k === 'semi' || k === 'tanker', lane = big ? lanes - 1 : rng.int(0, lanes - 1), t = { k, s: (i + rng.range(0.1, 0.9)) * len / count, v: (big ? 27 : 31) + (lanes - 1 - lane) * 2.4, lane, c: paint[rng.int(0, paint.length - 1)] }; (by[k] = by[k] || []).push(t); T.push(t); }
    const mat = this.track(new THREE.MeshLambertMaterial({ vertexColors: true })), col = new THREE.Color(), lampN = T.length, lampG = this.track((() => { const B = new GeoBuilder(); for (const x of [-0.68, 0.68]) B.add(G_.box(0.34, 0.2, 0.1), '#ffffff', x, 0.78, 0); return B.build(); })()), lamps = new THREE.InstancedMesh(lampG, this.track(new THREE.MeshBasicMaterial({ color: night ? '#fff3cf' : '#f4f2e6' })), lampN); lamps.frustumCulled = false; this.root.add(lamps); const set = []; for (const k in by) { const B = new GeoBuilder(); RIGS[k][1](B, '#ffffff'); for (const [x, z] of WH[k]) for (const s of [-1, 1]) B.add(G_.cyl(0.37, 0.37, 0.26, 12), '#17181a', x * s, 0.37, z, 0, 0, Math.PI / 2); const im = new THREE.InstancedMesh(this.track(B.build()), mat, by[k].length); by[k].forEach((t, i) => im.setColorAt(i, col.set(t.c))); im.castShadow = this.settings.quality === 'high' || this.settings.quality === 'ultra'; im.frustumCulled = false; im.userData.part = 'traffic'; this.root.add(im); set.push([im, by[k], RIGS[k][0]]); }
    const o = new THREE.Object3D(), half = (lanes - 1) / 2; let clock = null; this.traffic = { n: T.length, list: T, step: (dt) => { let li = 0; for (const t of T) { t.s += t.v * dt; if (t.s >= len - 12) t.s -= len - 14; } for (const [im, l, L] of set) { l.forEach((t, i) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] > t.s) b = m; else a = m; } const f = (t.s - S[a]) / (S[b] - S[a] || 1), dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], q = Math.hypot(dx, dz) || 1, off = (t.lane - half) * wide - 0.6, x = P[a][0] + dx * f - dz / q * off, z = P[a][1] + dz * f + dx / q * off, y = lerp(P[a][2], P[b][2], f) + 0.08; t.x = x; t.z = z; o.position.set(x, y, z); o.rotation.set(-Math.atan2(P[b][2] - P[a][2], q), Math.atan2(dx, dz), 0, 'YXZ'); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.translateZ(t.k === 'semi' || t.k === 'tanker' ? 8.4 : L / 2); o.updateMatrix(); lamps.setMatrixAt(li++, o.matrix); }); im.instanceMatrix.needsUpdate = true; } lamps.instanceMatrix.needsUpdate = true; } }; this.traffic.step(0); };
  const upd0 = V.update; V.update = function (dt, t, car, cam) { upd0.call(this, dt, t, car, cam); if (this.traffic) { const g = this.game; this.traffic.step(g && g.paused ? 0 : Math.min(dt || 0, 0.1)); } };
  // no speed limit: on the interstate every vehicle gets long gears, the power to pull them and tyres that hold on
  const mcp = makeCarParams; makeCarParams = function (veh, opt) { if (!WILD.fast) return mcp(veh, opt); const P = mcp(Object.assign({}, veh, { top: veh.top * 2.5, kw: veh.kw * 4.2 }), opt); for (let i = 0; i < P.mu.length; i++) P.mu[i] *= 1.22; P.veh = veh; return P; };
  const bs0 = Game.prototype.buildSession; Game.prototype.buildSession = function (wi, ci, ...a) { const c = WORLDS[wi] && WORLDS[wi].courses[ci]; WILD.fast = !!(c && c.inter) && !(a[2] && a[2].tutorial); return bs0.call(this, wi, ci, ...a); };
  V.wildPoles = function () { const st = this.st, R = st.scatter.poles; if (!R.length || this.settings.quality === 'potato') return; const n = R.reduce((a, r) => a + r.length, 0), B = new GeoBuilder(); B.add(G_.cyl(0.12, 0.16, 9.6, 7), '#6b5844', 0, 4.4, 0).add(G_.box(2.2, 0.12, 0.12), '#5d4c3a', 0, 8.6, 0); for (const x of [-0.95, 0, 0.95]) B.add(G_.cyl(0.05, 0.05, 0.2, 5), '#c8d0d4', x, 8.76, 0); const im = new THREE.InstancedMesh(this.track(B.build()), this.track(new THREE.MeshLambertMaterial({ vertexColors: true })), n), o = new THREE.Object3D(), w = []; let k = 0;
    for (const r of R) r.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.y = p.h; o.updateMatrix(); im.setMatrixAt(k++, o.matrix); const q = r[i + 1]; if (q) for (const s of [-0.95, 0, 0.95]) { const a = [p.x - Math.cos(p.h) * s, p.y + 8.86, p.z + Math.sin(p.h) * s], b = [q.x - Math.cos(q.h) * s, q.y + 8.86, q.z + Math.sin(q.h) * s]; let l = a; for (let t = 1; t <= 6; t++) { const f = t / 6, c = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - 4 * f * (1 - f) * 0.9, lerp(a[2], b[2], f)]; w.push(...l, ...c); l = c; } } }); im.computeBoundingSphere(); im.castShadow = this.settings.quality !== 'low'; this.root.add(im); const g = this.track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); this.root.add(new THREE.LineSegments(g, this.track(new THREE.LineBasicMaterial({ color: '#2a2a2c', transparent: true, opacity: 0.7 })))); };
  V.wildFar = function () { // the ridges beyond: the real land carries on for another kilometre, wooded
    const st = this.st, F = st.field, T = st.terrain, H = F.H, W = st.world, Cc = W.colors, s = H.s < 30 ? H.s * 2 : H.s, nx = Math.floor((H.w - 1) * H.s / s) + 1, nz = Math.floor((H.h - 1) * H.s / s) + 1, X0 = T.x0 + T.sp, Z0 = T.z0 + T.sp, X1 = T.x0 + (T.nx - 2) * T.sp, Z1 = T.z0 + (T.nz - 2) * T.sp, pal = W.farFlora.map((c) => new THREE.Color(c)), g1 = new THREE.Color(Cc.ground), g2 = new THREE.Color(Cc.ground2), n = new Noise2(st.seed + 61), c = new THREE.Color();
    const id = new Int32Array(nx * nz).fill(-1), pos = [], col = [], ix = [], inside = (x, z, m) => x > X0 + m && x < X1 - m && z > Z0 + m && z < Z1 - m, vert = (i, j) => { const k = j * nx + i; if (id[k] >= 0) return id[k]; const x = H.x + i * s, z = H.z + j * s, e = Math.max(X0 - x, x - X1, Z0 - z, z - Z1), wood = F.cover(x, z), w = F.wl(x, z), tree = st.cover(x, z) > 0.5; let y = F.natural(x, z) - (e < 0 ? Math.min(6, -e * 0.2) : 0); if (tree) y += smoothstep(0, 60, e) * (4 + 3 * n.noise(x / 23, z / 23)); const f = 0.86 + 0.2 * n.noise(x / 31, z / 31); if (tree) c.copy(pal[Math.floor((n.noise(x / 47 + 7, z / 47) * 0.5 + 0.5) * pal.length * 0.999)]).lerp(pal[0], 0.35); else c.copy(g1).lerp(g2, n.noise(x / 80, z / 80) * 0.5 + 0.5); c.multiplyScalar(f); id[k] = pos.length / 3; pos.push(x, y, z); col.push(c.r, c.g, c.b); return id[k]; };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const x = H.x + i * s, z = H.z + j * s; if (inside(x, z, 0) && inside(x + s, z + s, 0) && inside(x + s, z, 0) && inside(x, z + s, 0)) continue; const a = vert(i, j), b = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1); ix.push(a, d, b, b, d, e); }
    // and a last slope out to the haze
    const edge = []; for (let i = 0; i < nx; i++) edge.push([i, 0, 0, -1]); for (let j = 1; j < nz; j++) edge.push([nx - 1, j, 1, 0]); for (let i = nx - 2; i >= 0; i--) edge.push([i, nz - 1, 0, 1]); for (let j = nz - 2; j > 0; j--) edge.push([0, j, -1, 0]); const base = pos.length / 3; for (const [i, j, dx, dz] of edge) { const k = vert(i, j), x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2]; pos.push(x + dx * 2600, y - 120, z + dz * 2600); col.push(pal[0].r, pal[0].g, pal[0].b); }
    const E = edge.length, eb = pos.length / 3 - E; edge.forEach(([i, j], q) => { const a = vert(i, j), b = vert(edge[(q + 1) % E][0], edge[(q + 1) % E][1]), p = eb + q, r = eb + (q + 1) % E; ix.push(a, b, p, b, r, p); });
    const g = this.track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.track(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.userData.part = 'ridges'; this.root.add(m);
    // rounded crowns on the slopes past the detailed trees
    const cap = { potato: 0, low: 2500, medium: 7000, high: 12000, ultra: 18000 }[this.settings.quality] || 0; if (!cap) return; const rng = new RNG(st.seed + 88), tmp = {}, cells = new Map(); let k = 0; for (let t = 0; t < cap * 4 && k < cap; t++) { const i = rng.int(0, st.N - 1), a = rng.range(0, TAU), r = 130 + 520 * Math.pow(rng.next(), 1.4), x = st.x[i] + Math.cos(a) * r, z = st.z[i] + Math.sin(a) * r; if (rng.next() > st.cover(x, z)) continue; const q = st.nearest(x, z, 118, tmp); if (q) continue; const inT = inside(x, z, 4); if (inT ? st.blocked(x, z) : F.cover(x, z) === 2) continue; const y = inT ? T.heightAt(x, z) : F.natural(x, z), key = Math.floor(x / 340) + '|' + Math.floor(z / 340); let l = cells.get(key); if (!l) cells.set(key, (l = [])); l.push([x, y, z, rng.range(0.8, 1.5), rng.next()]); k++; }
    const geo = this.track(new THREE.IcosahedronGeometry(3.4, 1)), P = geo.attributes.position, vc = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const f = 1 + 0.22 * n.noise(P.getX(i) * 0.9 + P.getZ(i), P.getY(i) * 1.1); const sh = clamp(0.62 + P.getY(i) / 3.4 * 0.42, 0.3, 1.1); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f * 1.25, P.getZ(i) * f); vc.set([sh, sh, sh], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(vc, 3)); geo.computeVertexNormals(); const mat = this.track(new THREE.MeshLambertMaterial({ vertexColors: true })), o = new THREE.Object3D(); for (const l of cells.values()) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((t, i) => { o.position.set(t[0], t[1] + 4.6 * t[3], t[2]); o.rotation.y = t[4] * 6; o.scale.setScalar(t[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(pal[Math.floor(t[4] * pal.length)]).multiplyScalar(0.9 + ((t[4] * 13) % 1) * 0.35)); }); im.computeBoundingSphere(); im.userData.part = 'crowns'; this.root.add(im); } };
  window.ATR_WILD.load = WILD.load; window.ATR_WILD.ready = ready; window.ATR_WILD.hills = (id) => { const d = ready(id); return d ? (d.hill.real ? 'real' : 'modelled') : null; };
}

window.ATR_VEH = VEHICLES;
(function boot() {
  const test = /[?&]test/.test(location.search);
  let started = false;
  function go() {
    if (started) return; started = true;
    let game;
    try { game = new Game(); }
    catch (e) {
      console.error(e);
      $('#boot .b-text').textContent = 'This game needs WebGL to draw in 3D and this browser has it turned off. Update the browser, or turn on hardware acceleration in its settings, then reload.';
      return;
    }
    window.WRC = game;
    $('#boot').classList.remove('show');
    if (test) { game.test = true; game.ui.hideAll(); return; }
    game.start();
  }
  try { if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 1500); } else go(); } catch (e) { go(); }
})();

})();
