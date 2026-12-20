// Driving-model tables for Apex Rally: every number here feeds physics.js.
// Surfaces, body aerodynamics and per-class chassis / tyre / drivetrain / brake tuning.
// countParameters() reports how many tuned values the model is built from (shown in Settings).

export const GLOBAL = {
  rho0: 1.225,          // sea-level air density, kg/m3
  altScale: 9000,       // density falls off with altitude over this many metres
  altMin: 0.86,         // never thinner than this
  tyreRefSlip: 3.0,     // m/s of sliding that counts as "hard cornering" for tyre heat
  tyreWarm: 0.55,       // below this temperature a tyre is cold
  tyreStartTemp: 0.35,  // temperature when a stage starts
  brakeCoolIdle: 0.045, // 1/s
  brakeCoolAir: 0.0022, // extra 1/s per m/s of airspeed
  damageLand: 5.0,      // m/s of suspension speed above which a landing hurts
  damageLandK: 0.0035,
  damageBodyK: 0.012,
  damageMax: 0.5,
  crrSpeed: 0.00035,    // rolling resistance grows with speed squared
  rollOverK: 0.5,       // roll camber loss factor
  sideSlipYaw: 1.0,     // yaw damping from the body sliding sideways
  minSlipSpeed: 2.5,    // m/s, floor for tyre relaxation
  airYawDamp: 0.1,
  airPitchDamp: 0.1,
};

// Surfaces: rolling resistance, loose-surface plowing, loose edges, patchy grip, tyre heating, tyre temperature offset.
export const SURF = {
  gravel:  { crr: 0.034, plow: 0.045, edgeLoose: 0.10, patchAmp: 0.05, patchScale: 22, heatK: 0.75, tempOff: 0.00, brakeMu: 0.96, lineGain: 0.03 },
  tarmac:  { crr: 0.014, plow: 0.000, edgeLoose: 0.03, patchAmp: 0.02, patchScale: 40, heatK: 1.00, tempOff: 0.00, brakeMu: 1.00, lineGain: 0.00 },
  snow:    { crr: 0.045, plow: 0.200, edgeLoose: 0.12, patchAmp: 0.07, patchScale: 16, heatK: 0.40, tempOff: -0.18, brakeMu: 0.92, lineGain: 0.02 },
  verge:   { crr: 0.060, plow: 0.150, edgeLoose: 0.00, patchAmp: 0.05, patchScale: 10, heatK: 0.70, tempOff: 0.00, brakeMu: 0.92, lineGain: 0.00 },
  grass:   { crr: 0.090, plow: 0.900, edgeLoose: 0.00, patchAmp: 0.08, patchScale: 8,  heatK: 0.60, tempOff: 0.00, brakeMu: 0.85, lineGain: 0.00 },
  snowbank:{ crr: 0.120, plow: 1.600, edgeLoose: 0.00, patchAmp: 0.08, patchScale: 8,  heatK: 0.35, tempOff: -0.18, brakeMu: 0.80, lineGain: 0.00 },
};

// Body aerodynamics per body style: drag coefficient, frontal area (m2), lift coefficient, side area (m2),
// side drag coefficient, height of the drag centre above the centre of gravity (m), centre of pressure shift (m).
export const STYLE_AERO = {
  hatch:     { cd: 0.42, area: 2.20, lift: 0.04, side: 4.2, cy: 1.05, dragH: 0.14, cpZ: -0.10 },
  smallhatch:{ cd: 0.40, area: 2.10, lift: 0.03, side: 3.9, cy: 1.05, dragH: 0.14, cpZ: -0.08 },
  sedan:     { cd: 0.38, area: 2.15, lift: 0.03, side: 4.5, cy: 1.00, dragH: 0.14, cpZ: -0.05 },
  wedge:     { cd: 0.36, area: 1.90, lift: 0.02, side: 3.6, cy: 0.95, dragH: 0.10, cpZ: -0.15 },
  boxy:      { cd: 0.50, area: 2.15, lift: 0.04, side: 4.0, cy: 1.10, dragH: 0.16, cpZ: 0.00 },
  motorhome: { cd: 0.62, area: 6.40, lift: 0.00, side: 17.0, cy: 1.25, dragH: 0.55, cpZ: 0.10 },
  pickup:    { cd: 0.48, area: 3.10, lift: 0.04, side: 6.2, cy: 1.10, dragH: 0.25, cpZ: 0.20 },
  trophy:    { cd: 0.55, area: 3.50, lift: 0.03, side: 6.4, cy: 1.15, dragH: 0.25, cpZ: 0.10 },
  suv:       { cd: 0.44, area: 3.00, lift: 0.04, side: 5.8, cy: 1.10, dragH: 0.25, cpZ: 0.05 },
  wagon:     { cd: 0.36, area: 2.20, lift: 0.03, side: 5.0, cy: 1.00, dragH: 0.14, cpZ: 0.00 },
  coupe:     { cd: 0.34, area: 2.05, lift: 0.03, side: 3.9, cy: 0.95, dragH: 0.10, cpZ: -0.10 },
  super:     { cd: 0.33, area: 1.95, lift: -0.10, side: 3.7, cy: 0.95, dragH: 0.08, cpZ: -0.15 },
  kei:       { cd: 0.40, area: 2.10, lift: 0.03, side: 3.3, cy: 1.05, dragH: 0.18, cpZ: 0.00 },
  buggy:     { cd: 0.60, area: 2.40, lift: 0.02, side: 3.8, cy: 1.00, dragH: 0.20, cpZ: 0.00 },
  van:       { cd: 0.40, area: 3.80, lift: 0.04, side: 9.0, cy: 1.15, dragH: 0.35, cpZ: 0.10 },
};

// Class tuning. D holds the defaults, each class overrides what makes it different.
const D = {
  fwdBias: 0.5,        // share of the weight on the front axle
  loadSens: 0.07,      // grip lost as a tyre is loaded above its static load
  ellX: 1.04,          // longitudinal grip relative to lateral (friction ellipse)
  relax: 0.40,         // tyre relaxation length, m
  slideLoss: 0.08,     // grip lost once fully sliding
  heatGain: 0.55,      // tyre heating from sliding
  tempTau: 7.0,        // tyre temperature time constant, s
  coldLoss: 0.10,      // grip lost with cold tyres
  hotT: 0.90,          // temperature where tyres start to overheat
  hotLoss: 0.20,       // grip lost per unit of overheating
  wearRate: 0.0016,    // tyre wear per second of hard use
  wearMax: 0.08,       // grip lost with fully worn tyres
  springF: 1.0, springR: 1.0, prog: 0.6, // spring rate at each end and progressive stiffening
  bump: 0.75, reb: 1.35, // damper ratios (compression, rebound) relative to critical damping
  arbF: 0.55, arbR: 0.55, // anti-roll bar stiffness at each end
  travelX: 0.0, staticComp: 0.13, // extra suspension travel, static compression
  camber: -0.02, camberK: 0.6, camberRoll: 0.5, // static camber (rad), camber thrust, camber change with roll
  ackermann: 0.7, toeF: 0.003, toeR: 0.002, steerRate: 3.2,
  diffF: 0.25, diffR: 0.30, diffLoad: 1.0,      // limited-slip lock at each axle and how strongly load decides the split
  centreBase: 0.40, centreAdapt: 0.25, centreGain: 0.35, // active centre differential: base front share, max shift, response
  eff: 0.90, engBrake: 0.05, thrLag: 0.07, brkLag: 0.05, // driveline efficiency, engine braking, pedal response
  turbo: 1, boostGain: 0.18, boostUp: 0.45, boostDown: 0.25, boostFloor: 0.6, // turbo lag
  biasF: 0.62, brakeCap: 1.3e6, brakeCool: 1.0, fadeStart: 0.65, fade: 0.20,   // brakes: front bias, heat capacity, cooling, fade
  dragMul: 1.25,       // rally spec: roof pod, flared arches, raised ride height and mud flaps
  yawDrag: 120,        // body yaw damping, N m s2
  sideMul: 1.0,        // sideways body drag
  turboAlt: 0.7,       // how much of the altitude power loss a turbo recovers
  damageSens: 1.0,
  fuelBurn: 0.0,
};

const O = {
  r1: { fwdBias: 0.52, eff: 0.92, diffF: 0.38, diffR: 0.42, centreAdapt: 0.30, boostGain: 0.20, boostUp: 0.40, springF: 1.05, springR: 1.05, arbF: 0.6, arbR: 0.6 },
  r2: { fwdBias: 0.53, eff: 0.91, diffF: 0.30, diffR: 0.35, boostGain: 0.20, boostUp: 0.45 },
  gb: { fwdBias: 0.45, eff: 0.89, diffF: 0.20, diffR: 0.22, boostGain: 0.32, boostUp: 0.75, boostDown: 0.35, springF: 0.9, springR: 0.9, relax: 0.45, centreBase: 0.34, loadSens: 0.08 },
  ga: { fwdBias: 0.55, eff: 0.90, diffF: 0.26, diffR: 0.28, boostGain: 0.24, boostUp: 0.55 },
  cl: { fwdBias: 0.51, turbo: 0, boostGain: 0, eff: 0.88, engBrake: 0.06, diffR: 0.28, loadSens: 0.09, ellX: 1.0, relax: 0.46, springF: 0.85, springR: 0.85, arbF: 0.45, arbR: 0.35, camber: -0.012, dragMul: 1.15, brakeCap: 9e5, biasF: 0.6, toeF: 0.004 },
  r4: { fwdBias: 0.60, turbo: 0, boostGain: 0, eff: 0.90, diffF: 0.35, diffR: 0.0, arbF: 0.5, arbR: 0.7, relax: 0.42, brakeCap: 9e5, biasF: 0.68 },
  rv: { fwdBias: 0.50, turbo: 0, boostGain: 0, eff: 0.85, engBrake: 0.07, diffR: 0.08, springF: 0.8, springR: 0.8, arbF: 0.28, arbR: 0.25, bump: 0.6, reb: 1.1, travelX: 0.04, staticComp: 0.16, steerRate: 1.8, ackermann: 0.85, relax: 0.6, loadSens: 0.1, heatGain: 0.35, brakeCap: 2.6e6, biasF: 0.6, fade: 0.28, dragMul: 1.0, yawDrag: 900, thrLag: 0.14, camber: -0.01, camberRoll: 0.8, wearRate: 0.0010, tempTau: 11 },
  tt: { fwdBias: 0.46, turbo: 0, boostGain: 0, eff: 0.88, engBrake: 0.05, diffR: 0.40, springF: 0.7, springR: 0.72, prog: 1.2, bump: 0.6, reb: 1.1, travelX: 0.16, staticComp: 0.20, relax: 0.5, loadSens: 0.06, arbF: 0.35, arbR: 0.32, dragMul: 1.1, yawDrag: 300, brakeCap: 2.0e6, fade: 0.12, heatGain: 0.5, camberRoll: 0.35, steerRate: 2.6, ackermann: 0.8 },
  pk: { fwdBias: 0.56, boostGain: 0.12, boostUp: 0.7, eff: 0.88, engBrake: 0.07, diffF: 0.1, diffR: 0.25, springF: 0.85, springR: 0.8, arbF: 0.35, arbR: 0.25, bump: 0.65, reb: 1.2, travelX: 0.08, staticComp: 0.15, relax: 0.55, loadSens: 0.09, steerRate: 2.4, yawDrag: 350, brakeCap: 2.2e6, fade: 0.24, dragMul: 1.1, thrLag: 0.1, camberRoll: 0.7, ackermann: 0.8, wearRate: 0.0012 },
  sv: { fwdBias: 0.54, boostGain: 0.15, boostUp: 0.6, eff: 0.88, engBrake: 0.065, diffF: 0.2, diffR: 0.3, springF: 0.9, springR: 0.9, arbF: 0.35, arbR: 0.3, bump: 0.65, reb: 1.2, travelX: 0.07, staticComp: 0.15, relax: 0.5, loadSens: 0.09, steerRate: 2.6, yawDrag: 300, brakeCap: 2.0e6, fade: 0.22, dragMul: 1.1, camberRoll: 0.65, thrLag: 0.09, ackermann: 0.8 },
  wg: { fwdBias: 0.55, eff: 0.90, diffF: 0.26, diffR: 0.30, boostGain: 0.22, boostUp: 0.5, arbF: 0.55, arbR: 0.65, springF: 0.95, springR: 0.95, relax: 0.42, yawDrag: 160, brakeCap: 1.5e6, biasF: 0.64, dragMul: 1.2 },
  sc: { fwdBias: 0.42, eff: 0.94, boostGain: 0.12, boostUp: 0.25, boostDown: 0.15, boostFloor: 0.8, diffF: 0.30, diffR: 0.55, centreBase: 0.30, centreAdapt: 0.30, springF: 1.6, springR: 1.7, arbF: 0.9, arbR: 0.8, bump: 0.8, reb: 1.5, travelX: -0.05, staticComp: 0.1, relax: 0.28, loadSens: 0.05, ellX: 1.08, slideLoss: 0.12, heatGain: 0.7, tempTau: 5, coldLoss: 0.16, wearRate: 0.0022, wearMax: 0.1, camber: -0.035, camberK: 0.75, brakeCap: 2.2e6, fade: 0.08, biasF: 0.58, dragMul: 1.0, yawDrag: 150, thrLag: 0.04, steerRate: 3.6, ackermann: 0.6, toeF: 0.002 },
  mc: { fwdBias: 0.56, turbo: 0, boostGain: 0, eff: 0.86, engBrake: 0.06, diffR: 0.15, arbF: 0.7, arbR: 0.3, springF: 0.95, springR: 0.9, relax: 0.46, loadSens: 0.10, ellX: 1.02, slideLoss: 0.10, camber: -0.015, brakeCap: 1.5e6, biasF: 0.64, fade: 0.26, yawDrag: 160, thrLag: 0.08, dragMul: 1.2 },
  kc: { fwdBias: 0.60, turbo: 0, boostGain: 0, eff: 0.88, engBrake: 0.09, diffF: 0.0, springF: 0.8, springR: 0.8, arbF: 0.35, arbR: 0.4, relax: 0.34, loadSens: 0.11, ellX: 1.0, heatGain: 0.85, brakeCap: 4.5e5, fade: 0.3, biasF: 0.7, yawDrag: 60, dragMul: 1.1, steerRate: 3.8, thrLag: 0.09, wearRate: 0.0020 },
  bg: { fwdBias: 0.38, turbo: 0, boostGain: 0, eff: 0.92, engBrake: 0.04, diffR: 0.35, springF: 0.75, springR: 0.8, prog: 1.0, bump: 0.6, reb: 1.1, travelX: 0.13, staticComp: 0.17, relax: 0.46, loadSens: 0.07, arbF: 0.3, arbR: 0.3, yawDrag: 100, brakeCap: 7e5, biasF: 0.55, dragMul: 1.15, steerRate: 3.8, thrLag: 0.05 },
  vn: { fwdBias: 0.57, turbo: 1, boostGain: 0.12, boostUp: 0.7, eff: 0.87, engBrake: 0.075, diffF: 0.05, springF: 0.8, springR: 0.75, arbF: 0.3, arbR: 0.25, bump: 0.6, reb: 1.1, travelX: 0.04, staticComp: 0.16, relax: 0.55, loadSens: 0.1, steerRate: 2.0, yawDrag: 600, brakeCap: 2.0e6, fade: 0.26, thrLag: 0.12, camberRoll: 0.8, ackermann: 0.85, wearRate: 0.0011, dragMul: 1.0 },
  ev: { fwdBias: 0.48, turbo: 0, boostGain: 0, eff: 0.95, engBrake: 0.13, thrLag: 0.025, brkLag: 0.04, diffF: 0.55, diffR: 0.6, centreBase: 0.45, centreAdapt: 0.35, centreGain: 0.5, springF: 1.1, springR: 1.1, arbF: 0.7, arbR: 0.65, relax: 0.34, loadSens: 0.08, heatGain: 0.62, tempTau: 6, brakeCap: 2.0e6, fade: 0.1, biasF: 0.6, yawDrag: 160, dragMul: 1.05, camber: -0.03, steerRate: 3.4, wearRate: 0.0020 },
};

// classes for the cars built from ready-made models: each starts from the nearest tuned class
Object.assign(O, {
  ct: { ...O.r4, fwdBias: 0.60, eff: 0.88, engBrake: 0.07, springF: 0.85, springR: 0.85, arbF: 0.42, arbR: 0.45, relax: 0.46, dragMul: 1.05, yawDrag: 180, thrLag: 0.09, steerRate: 3.0 },
  sp: { ...O.sc, fwdBias: 0.48, diffR: 0.40, travelX: -0.02, springF: 1.3, springR: 1.35 },
  ow: { ...O.sc, fwdBias: 0.44, diffR: 0.45, travelX: -0.06, staticComp: 0.08, springF: 1.8, springR: 1.9, yawDrag: 90, steerRate: 4.2, ackermann: 0.5, dragMul: 0.95 },
  ka: { ...O.kc, fwdBias: 0.42, diffR: 0.6, eff: 0.94, engBrake: 0.05, yawDrag: 25, steerRate: 4.6, ackermann: 0.4, springF: 1.3, springR: 1.3, brakeCap: 2.5e5, dragMul: 1.0 },
  mb: { ...O.bg, fwdBias: 0.48, diffR: 0.0, yawDrag: 60, steerRate: 3.6, arbF: 0.7, arbR: 0.7, dragMul: 1.0 },
  wk: { ...O.vn, fwdBias: 0.48, turbo: 1, diffR: 0.15, yawDrag: 800, brakeCap: 3.0e6, steerRate: 1.9 },
  st: { ...O.tt, fwdBias: 0.48, diffR: 0.45, yawDrag: 220 },
  fm: { ...O.pk, fwdBias: 0.38, turbo: 0, boostGain: 0, diffF: 0.4, diffR: 0.6, eff: 0.84, engBrake: 0.12, steerRate: 1.8, yawDrag: 700, thrLag: 0.14, dragMul: 1.2 },
  sf: { ...O.ev, fwdBias: 0.50, travelX: 0.08, staticComp: 0.15, springF: 0.8, springR: 0.8, yawDrag: 400 },
});

const cache = new Map();
export function classModel(key) {
  let m = cache.get(key);
  if (!m) { m = { ...D, ...(O[key] || {}) }; cache.set(key, m); }
  return m;
}
export const styleAero = s => STYLE_AERO[s] || STYLE_AERO.hatch;

// Count every distinct tuned value that the driving model is built from.
export function countParameters(classKeys, styleKeys) {
  let n = Object.keys(GLOBAL).length;
  for (const s of Object.values(SURF)) n += Object.keys(s).length;
  for (const s of styleKeys) n += Object.keys(styleAero(s)).length;
  for (const k of classKeys) n += Object.keys(classModel(k)).length;
  return n;
}

// Drag-limited top speed on flat tarmac, m/s (same forces as the physics, so the stat on the car screen is honest).
export function estimateTop(def, cls, key) {
  const R = classModel(key), A = styleAero(def.style);
  const m = cls.mass * (def.mass || 1), kw = cls.kw * (def.kw || 1) * 1000 * R.eff;
  const cdA = A.cd * A.area * R.dragMul;
  const crr = SURF.tarmac.crr;
  const lin = 72 * Math.min(1.3, Math.max(0.75, Math.sqrt(m / 1250))); // the wheels' own speed-proportional losses (N per m/s, 4 wheels)
  const pcap = m * 9.81 * 1.15;
  let v = 10;
  for (let i = 0; i < 200; i++) {
    const drive = Math.min(pcap, kw * 0.95 / Math.max(v, 3.5));
    const drag = 0.5 * GLOBAL.rho0 * cdA * v * v + crr * m * 9.81 * (1 + GLOBAL.crrSpeed * v * v) + lin * v;
    if (drive < drag) break;
    v += 0.25;
    if (v >= cls.top) return cls.top;
  }
  return Math.min(v, cls.top);
}

// cheap smooth 2D value noise (0..1) for patchy grip: ice, mud, loose gravel
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function vnoise(x, z, scale) {
  const fx = x / scale, fz = z / scale, ix = Math.floor(fx), iz = Math.floor(fz);
  let u = fx - ix, v = fz - iz; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
