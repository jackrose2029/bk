// Cars made from ready-made 3D models (models/*.glb, credits in models/CREDITS.txt).
// Each file was baked to face +Z with its left at +X, in metres, ground at y=0 and the origin midway between the
// axles; the node holding it carries userData.apex = { wheels:[{slot,x,y,z,r}], L, W, H, front, rear }.
// buildModelCar returns the same shape as buildCar in car.js, so physics, cameras, replays and ghosts all work.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const cache = new Map(); // url -> { p: Promise, info, node }
let loader = null;

export const isModelCar = (def) => !!(def && def.model);
export const modelReady = (def) => !def || !def.model || !!(cache.get(def.model) || {}).node;

export function loadModel(def) {
  if (!isModelCar(def)) return Promise.resolve(null);
  let e = cache.get(def.model);
  if (!e) {
    loader = loader || new GLTFLoader();
    e = {};
    e.p = loader.loadAsync(def.model).then((g) => {
      g.scene.traverse((o) => { if (!e.node && o.userData && o.userData.apex) e.node = o; });
      if (!e.node) throw new Error('not an Apex Rally model: ' + def.model);
      e.info = e.node.userData.apex;
      e.node.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.keep = true; } });
      return e;
    });
    e.p.catch(() => cache.delete(def.model));
    cache.set(def.model, e);
  }
  return e.p;
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function buildModelCar(def, opts = {}) {
  const e = cache.get(def.model);
  const info = e.info;
  const root = new THREE.Group();
  const model = new THREE.Group(); root.add(model);
  const body = e.node.clone(true);
  body.position.set(0, 0, 0); body.quaternion.identity(); body.scale.set(1, 1, 1);
  model.add(body);

  // physics wheel radius: the average, each visual wheel then sits on the ground at its own size
  const ws = info.wheels;
  const r = ws.reduce((s, w) => s + w.r, 0) / ws.length;
  const pivots = {};
  for (const w of ws) {
    const node = body.getObjectByName('wheel_' + w.slot);
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.userData.wheel = true;
    pivot.position.set(w.x, r, w.z);
    spin.position.y = w.y - r; // a bigger or smaller wheel than the average keeps touching the road
    pivot.add(spin);
    if (node) {
      for (const c of [...node.children]) {
        if (c.name === 'pads') { c.position.y = w.y - r; pivot.add(c); } else spin.add(c);
      }
      node.removeFromParent();
    }
    model.add(pivot);
    pivots[w.slot] = { pivot, spin, w };
  }
  const pick = (front, left) => {
    const a = front ? 'F' : 'R';
    return pivots[a + (left ? 'L' : 'R')] || pivots[a];
  };
  const wheels = [];
  for (const front of [true, false]) for (const left of [true, false]) {
    const p = pick(front, left);
    wheels.push({ pivot: p.pivot, spin: p.spin, front, left, baseY: r });
  }

  // dimensions the physics and cameras use
  const axle = (a) => ws.filter((w) => w.slot[0] === a);
  const zF = Math.max(...axle('F').map((w) => w.z)), zR = Math.min(...axle('R').map((w) => w.z));
  const span = (a) => { const l = axle(a); return l.length > 1 ? Math.max(...l.map((w) => w.x)) - Math.min(...l.map((w) => w.x)) : 0; };
  const track = Math.max((span('F') + span('R')) / 2, def.minTrack || 0.8);
  const wb = zF - zR;
  const L = info.L, W = info.W, H = info.H;
  const cogH = def.cogH || clamp(0.18 + H * 0.2, 0.3, 1.0);
  const tw = def.tyreW || clamp(r * 0.62, 0.12, 0.42);
  const shift = ((opts.fwdBias ?? 0.5) - 0.5) * wb;
  model.position.set(0, -cogH, -shift);

  // lamps: the models have their lights painted on, so these only drive the brake-light and night-light logic
  const headMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 0.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#3a0505', emissive: '#ff1a10', emissiveIntensity: 0.6 });
  const pod = new THREE.Group(); pod.visible = false; model.add(pod);
  const frontY = H * 0.42;

  if (opts.ghost) {
    const gm = new THREE.MeshBasicMaterial({ color: '#8fdcff', transparent: true, opacity: 0.26, depthWrite: false });
    root.traverse((o) => { if (o.isMesh) { o.material = gm; o.castShadow = false; o.receiveShadow = false; } });
  }
  return {
    root, model, wheels, pod, headMat, tailMat, details: 0, rearDetails: 0, fromModel: true,
    dims: { L, W, H, r, tw, track, wb, cogH, shift, frontZ: info.front - shift, frontY: frontY - cogH },
  };
}
