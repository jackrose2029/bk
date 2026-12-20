// Realistic sun and moon discs drawn in front of the sky dome.
// Sun: true 0.53° disc with limb darkening, coloured by the atmosphere it shines through (air mass by elevation),
// with a soft glare halo. Moon: 0.52° disc with maria, bright craters and ray systems, lit from the real
// sun direction so it shows the right phase, faint earthshine on the dark side, a scattering halo at night,
// and a pale, see-through look in daylight.
import * as THREE from 'three/webgpu';
import { makeCanvas } from './util.js';

const D = 14500;                      // distance of the discs from the camera, m (beyond the distant mountains, inside the far plane)
const SUN_R = D * Math.tan(0.2665 * Math.PI / 180);
const MOON_R = D * Math.tan(0.259 * Math.PI / 180);

function discTexture(N, fn) {
  const cv = makeCanvas(N, N), ctx = cv.getContext('2d'), img = ctx.createImageData(N, N), d = img.data;
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = (px + 0.5) / N * 2 - 1, y = 1 - (py + 0.5) / N * 2, o = (py * N + px) * 4;
    const [r, g, b, a] = fn(x, y);
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return { t, cv, ctx, img };
}

// sun: limb darkening I(mu) = 1 - u (1 - mu) with u ~ 0.6, slightly redder toward the edge
function sunTexture() {
  return discTexture(128, (x, y) => {
    const rr = x * x + y * y; if (rr > 1) return [0, 0, 0, 0];
    const mu = Math.sqrt(1 - rr), I = 1 - 0.6 * (1 - mu), edge = Math.min(1, (1 - Math.sqrt(rr)) * 40);
    return [255 * I, 255 * (0.92 + 0.08 * mu) * I, 255 * (0.8 + 0.2 * mu) * I, 255 * edge];
  }).t;
}
function glowTexture() {
  return discTexture(128, (x, y) => {
    const r = Math.sqrt(x * x + y * y); if (r > 1) return [0, 0, 0, 0];
    const a = Math.pow(1 - r, 3) * 0.9 + Math.exp(-r * 14) * 0.6;
    return [255, 255, 255, 255 * Math.min(1, a)];
  }).t;
}

// moon albedo: a fixed near-side map (maria, highlands, craters with rays), built once
let ALB = null;
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function moonAlbedo(N) {
  if (ALB) return ALB;
  // maria as soft ellipses in disc coordinates (x right = lunar east from the northern hemisphere, y up = north)
  const maria = [[-0.32, 0.42, 0.3, 0.22, 0.55], [0.1, 0.38, 0.16, 0.14, 0.5], [0.32, 0.14, 0.22, 0.16, 0.52], [0.66, 0.28, 0.12, 0.1, 0.55],
    [-0.62, 0.0, 0.26, 0.46, 0.42], [0.28, -0.2, 0.16, 0.14, 0.45], [0.46, -0.12, 0.12, 0.12, 0.42], [-0.3, -0.36, 0.18, 0.12, 0.38], [0.02, 0.62, 0.28, 0.08, 0.4]];
  const craters = []; for (let i = 0; i < 70; i++) { const a = hash(i) * 6.283, r = Math.sqrt(hash(i + 500)); craters.push([Math.cos(a) * r, Math.sin(a) * r, 0.008 + Math.pow(hash(i + 900), 4) * 0.05]); }
  const tycho = [-0.1, -0.72], copern = [-0.3, 0.1], kepler = [-0.55, 0.12];
  ALB = new Float32Array(N * N);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = (px + 0.5) / N * 2 - 1, y = 1 - (py + 0.5) / N * 2;
    if (x * x + y * y > 1.02) continue;
    let a = 0.62 + 0.06 * (hash(px * 7 + py * 131) - 0.5);
    for (const [mx, my, sx, sy, k] of maria) { const q = ((x - mx) / sx) ** 2 + ((y - my) / sy) ** 2; a -= k * 0.62 * Math.exp(-q * 1.3); }
    for (const [cx, cy, cr] of craters) { const q = Math.hypot(x - cx, y - cy) / cr; if (q < 1.2) a += q < 0.8 ? -0.025 : 0.06 * (1.2 - q) / 0.4; }
    for (const [cx, cy, k] of [[...tycho, 1], [...copern, 0.7], [...kepler, 0.5]]) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      a += k * (0.35 * Math.exp(-r * r * 900) + 0.12 * Math.exp(-r * 3.2) * Math.pow(Math.max(0, Math.sin(ang * 9 + k * 3)), 18));
    }
    ALB[py * N + px] = Math.max(0.12, Math.min(1, a));
  }
  return ALB;
}

export class SunMoon {
  constructor(scene) {
    const mk = (tex, add) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const plane = new THREE.PlaneGeometry(2, 2);
    this.sun = new THREE.Mesh(plane, mk(sunTexture(), false)); this.sun.scale.setScalar(SUN_R);
    const glowT = glowTexture();
    this.glare = new THREE.Mesh(plane, mk(glowT, true)); this.glare.scale.setScalar(SUN_R * 10);
    this.moonN = 192;
    this.moonTex = discTexture(this.moonN, () => [0, 0, 0, 0]);
    this.moon = new THREE.Mesh(plane, mk(this.moonTex.t, false)); this.moon.scale.setScalar(MOON_R);
    this.halo = new THREE.Mesh(plane, mk(glowT, true)); this.halo.scale.setScalar(MOON_R * 5);
    for (const m of [this.glare, this.sun, this.halo, this.moon]) { m.frustumCulled = false; m.renderOrder = -5; m.castShadow = m.receiveShadow = false; scene.add(m); }
    this.sunDir = new THREE.Vector3(0, 1, 0); this.moonDir = new THREE.Vector3(0, 1, 0);
    this.moonOn = false; this.sunOn = true;
  }

  // sunDir/moonDir: unit vectors toward each body; night: true at night; overcast: thick cloud
  set(sunDir, moonDir, night, overcast, twilight) {
    this.sunDir.copy(sunDir);
    // sun colour through the atmosphere: Kasten-Young air mass, wavelength-dependent extinction
    const el = Math.asin(Math.max(-1, Math.min(1, sunDir.y))) * 180 / Math.PI;
    this.sunOn = el > -0.6;
    const am = 1 / (Math.sin(Math.max(el, 0) * Math.PI / 180) + 0.50572 * Math.pow(Math.max(el, 0) + 6.07995, -1.6364));
    const tr = [Math.exp(-0.09 * am), Math.exp(-0.17 * am), Math.exp(-0.36 * am)];
    const peak = Math.max(...tr), k = overcast ? 2.5 : 38;
    const c = tr.map(v => v / peak);
    this.sun.material.color.setRGB(c[0] * k, c[1] * k, c[2] * k);
    this.sun.material.opacity = overcast ? 0.25 : 1;
    this.glare.material.color.setRGB(c[0] * 0.9, c[1] * 0.8, c[2] * 0.7).multiplyScalar(overcast ? 0.12 : 0.18 + (1 - Math.min(1, el / 30)) * 0.22);
    this.sun.visible = this.glare.visible = this.sunOn;
    // moon
    this.moonOn = !!moonDir && !overcast;
    this.moon.visible = this.halo.visible = this.moonOn;
    if (!this.moonOn) return;
    this.moonDir.copy(moonDir);
    // basis for the disc as seen from the ground: z toward the viewer, x to the right, y up
    const z = moonDir.clone().negate(), x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    this.moonQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    // the sun lights the moon from its own direction: phase follows the sun-moon angle
    const s = new THREE.Vector3(sunDir.dot(x), sunDir.dot(y), sunDir.dot(z)).normalize();
    const N = this.moonN, alb = moonAlbedo(N), d = this.moonTex.img.data;
    const shine = night ? 0.035 : 0; // earthshine
    const dayA = night ? 1 : 0.55;
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const nx = (px + 0.5) / N * 2 - 1, ny = 1 - (py + 0.5) / N * 2, rr = nx * nx + ny * ny, o = (py * N + px) * 4;
      if (rr > 1) { d[o + 3] = 0; continue; }
      const nz = Math.sqrt(1 - rr), lit = nx * s.x + ny * s.y + nz * s.z;
      // Lommel-Seeliger reflectance: the full moon looks evenly bright edge to edge, the terminator is sharp
      const L = (lit > 0 ? Math.min(1.25, 2 * lit / (lit + nz + 1e-3)) * 0.8 * Math.min(1, lit * 25) : 0) + shine;
      const a = alb[py * N + px], v = Math.min(1, a * L * 1.15);
      const edge = Math.min(1, (1 - Math.sqrt(rr)) * 60);
      d[o] = 255 * v; d[o + 1] = 255 * v * 0.985; d[o + 2] = 255 * v * 0.95;
      d[o + 3] = 255 * edge * (night ? 1 : Math.min(1, v * 1.8) * dayA);
    }
    this.moonTex.ctx.putImageData(this.moonTex.img, 0, 0); this.moonTex.t.needsUpdate = true;
    const lf = (1 + s.z) / 2; // fraction lit
    const mk = night ? 2.6 : twilight ? 1.6 : 1.1;
    this.moon.material.color.setScalar(mk);
    this.halo.material.color.setRGB(0.55, 0.6, 0.7).multiplyScalar(night ? 0.05 + lf * 0.12 : 0);
    this.halo.visible = night;
    this.litFraction = lf;
  }

  // keep the discs on the sky around the camera, facing it
  update(camera) {
    const p = camera.position;
    for (const [m, dir] of [[this.sun, this.sunDir], [this.glare, this.sunDir], [this.moon, this.moonDir], [this.halo, this.moonDir]]) {
      if (!m.visible) continue;
      m.position.copy(p).addScaledVector(dir, D * (m === this.glare || m === this.halo ? 0.995 : 1));
      m.quaternion.copy(m === this.moon ? this.moonQ : camera.quaternion);
    }
  }
}
