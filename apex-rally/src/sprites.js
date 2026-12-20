// 2D mode's pictures. Every tree, rock, spectator and small vehicle is drawn once from the game's own models,
// from a few heights and sides, onto a sheet. The stage then shows those flat pictures, always facing the camera,
// the way classic 2D rally games did. The player's car is redrawn as one flat picture for every frame.
import * as THREE from 'three/webgpu';
import { texture, attribute, uv, vec2, vec3, vec4, float, uniform, varying, cameraPosition, cameraViewMatrix, positionGeometry, normalize, cross, dot, length, asin, atan, floor, mod, clamp, mix, smoothstep, sqrt, min, sin, max, step, normalView, fwidth, abs } from 'three/tsl';

export const LAYER_CAR = 1, LAYER_HIDDEN = 2, LAYER_GHOST = 3; // hidden: models that only cast shadows while their picture is shown
export const skyLight = uniform(new THREE.Color(0.3, 0.3, 0.3)); // light from the whole sky, which 3D gets from its environment map
// WebGL makes the small copies of a picture before its edges are smoothed, so ask for them again afterwards
const finish = (renderer, rt) => { if (!renderer.backend.isWebGPUBackend) renderer.backend.generateMipmaps(rt.texture); };
const PAD = 1.08; // empty edge around each picture

// ---------- drawing the sheets ----------
// variants: [{ geo, yaw }] across the sheet, elevs (radians) up it. cy and R: centre height and radius that the picture covers.
function drawSheet(renderer, variants, elevs, cy, R, cell, colorNode) {
  const cols = variants.length, rows = elevs.length, scene = new THREE.Scene(), mats = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  mats.colorNode = vec4(sqrt(colorNode), 1); // stored as square roots: smoother dark tones in 8 bits
  const cam = new THREE.OrthographicCamera(0, cols * 2, rows * 2, 0, 0.1, 20); cam.position.z = 10;
  const m = new THREE.Matrix4(), t = new THREE.Matrix4();
  variants.forEach((v, c) => elevs.forEach((e, r) => {
    const o = new THREE.Mesh(v.geo, mats); o.matrixAutoUpdate = false; o.frustumCulled = false;
    o.matrix.makeTranslation(c * 2 + 1, r * 2 + 1, 0).multiply(m.makeScale(1 / (R * PAD), 1 / (R * PAD), 1 / (R * PAD))).multiply(m.makeRotationX(e)).multiply(m.makeRotationY(v.yaw || 0)).multiply(t.makeTranslation(0, -cy, 0));
    scene.add(o);
  }));
  const rt = new THREE.RenderTarget(cols * cell, rows * cell, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  rt.texture.anisotropy = 4;
  const old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); finish(renderer, rt); renderer.setClearColor(cc, ca);
  mats.dispose();
  return rt;
}

// the shading painted into a picture: lit from the upper left, in three flat tones
function paintedShade() {
  const n = normalize(attribute('normal', 'vec3')), l = dot(n, normalize(vec3(-0.45, 0.75, 0.5))).mul(0.5).add(0.5);
  return float(0.66).add(step(0.42, l).mul(0.2)).add(step(0.72, l).mul(0.22));
}

function bounds(geos) {
  let y0 = 1e9, y1 = -1e9, r = 0;
  for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } }
  const cy = (y0 + y1) / 2;
  for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getY(i) - cy, p.getZ(i))); }
  return { cy, R: r };
}

const quad = () => [new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), [0, 1, 2, 0, 2, 3]];

// where a picture stands: it faces the camera, upright in the world, nudged forward so the ground never cuts its feet
function billboard(center, scale, R) {
  const V = cameraPosition.sub(center), d = max(length(V), 0.01), dir = V.div(d);
  const camRight = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x);
  const right = normalize(mix(cross(vec3(0, 1, 0), dir), camRight, smoothstep(0.95, 0.995, abs(dir.y))));
  const up = cross(dir, right), half = scale.mul(R * PAD);
  const off = min(half.mul(max(dir.y, 0)).add(0.15), d.mul(0.6));
  const k = half.mul(float(1).sub(off.div(d)));
  return { dir, pos: center.add(dir.mul(off)).add(right.mul(positionGeometry.x.mul(k))).add(up.mul(positionGeometry.y.mul(k))) };
}

// colour from a sheet, with an ink line just inside the edge of the picture
function ink(map, at, w, dark = 0.4) {
  const t = texture(map, at), a = t.a;
  let m = a;
  for (const o of [[w[0], 0], [-w[0], 0], [0, w[1]], [0, -w[1]]]) m = min(m, texture(map, at.add(vec2(o[0], o[1]))).a);
  const c = t.rgb.div(max(a, 0.02)), line = smoothstep(0.55, 0.15, m);
  return { a, rgb: c.mul(c).mul(mix(float(1), float(dark), line)) };
}

function spriteMaterial() {
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.38 });
  // a picture has no relief: the whole of it takes one light, half from above and half from the viewer's side
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz.mul(0.8).add(vec3(0, 0, 0.6)));
  return m;
}

// ---------- pictures standing on the stage ----------
export class SpriteSet {
  constructor(renderer, variants, { cell = 256, rows = 5, yaws = 0, glow = false } = {}) {
    Object.assign(this, bounds([...new Set(variants.map(v => v.geo))]));
    this.elevs = Array.from({ length: rows }, (_, r) => r / (rows - 1) * Math.PI / 2); this.cols = variants.length; this.yaws = yaws;
    this.sheet = drawSheet(renderer, variants, this.elevs, this.cy, this.R, cell, attribute('color', 'vec3').mul(paintedShade()));
    this.glow = glow ? drawSheet(renderer, variants, this.elevs, this.cy, this.R, cell, attribute('aGlow', 'vec3').div(4)) : null;
    this.mats = [];
  }
  // a: x, y, z, scale   b: variant or heading, tint r, g, b
  mesh(count, { bob = null, night = null, dynamic = false, bright = 1 } = {}) {
    const g = new THREE.InstancedBufferGeometry(), [p, idx] = quad();
    g.setAttribute('position', p); g.setIndex(idx); g.instanceCount = count;
    const A = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    if (dynamic) { A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); }
    g.setAttribute('iA', A); g.setAttribute('iB', B);
    const a = attribute('iA', 'vec4'), b = attribute('iB', 'vec4'), rows = this.elevs.length;
    let c = vec3(a.x, a.y.add(a.w.mul(this.cy)), a.z); if (bob) c = c.add(vec3(0, bob(b.x), 0));
    const bb = billboard(c, a.w, this.R);
    const row = clamp(floor(asin(clamp(bb.dir.y, 0, 1)).div(Math.PI / 2).mul(rows - 1).add(0.5)), 0, rows - 1);
    const col = this.yaws ? mod(floor(b.x.sub(atan(bb.dir.x, bb.dir.z)).div(2 * Math.PI / this.yaws).add(0.5)), this.yaws) : b.x;
    const q = positionGeometry.xy.mul(0.5).add(0.5);
    const at = varying(vec2(col.add(q.x).div(this.cols), float(1).sub(row.add(q.y).div(rows))));
    const m = spriteMaterial(); m.positionNode = bb.pos;
    const s = ink(this.sheet.texture, at, [0.008 / this.cols, 0.008 / rows]);
    const c3 = s.rgb.mul(varying(b.yzw)).mul(bright); let em = c3.add(0.015).mul(skyLight);
    if (this.glow && night) { const gl = texture(this.glow.texture, at); em = em.add(gl.rgb.mul(gl.rgb).mul(4).mul(night)); }
    m.colorNode = vec4(c3, s.a); m.emissiveNode = em;
    const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; mesh.userData = { A, B };
    return mesh;
  }
  dispose() { this.sheet.dispose(); if (this.glow) this.glow.dispose(); }
}

// ---------- flat ground ----------
// stripes across the land and the road give the sense of speed that 2D rally games are known for
const stripe = (s, len, amt) => { const v = sin(s.mul(Math.PI / len)), w = clamp(fwidth(s).mul(Math.PI / len), 0.02, 1.5); return mix(float(1).sub(amt), float(1).add(amt), smoothstep(w.negate(), w, v)).sub(1).mul(float(1).sub(smoothstep(0.6, 1.5, w))).add(1); };
const flatNormal = k => normalize(mix(normalView, cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz, k));
export function flatTerrainMaterial() {
  const m = new THREE.MeshLambertNodeMaterial({ vertexColors: true }), b = attribute('aBand', 'vec2');
  const k = vec3(mix(float(1), stripe(b.x, 14, 0.15), b.y)).mul(0.85);
  m.colorNode = vec4(k, 1); m.emissiveNode = k.mul(attribute('color', 'vec3')).add(0.025).mul(skyLight);
  m.normalNode = flatNormal(0.7);
  return m;
}
export function flatRoadMaterial(src, vlen) {
  const m = new THREE.MeshLambertNodeMaterial({ vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: src.polygonOffsetFactor, polygonOffsetUnits: src.polygonOffsetUnits, depthWrite: src.depthWrite });
  const k = texture(src.map, uv()).rgb.mul(stripe(uv().y.mul(vlen), 14, 0.1));
  m.colorNode = vec4(k, 1); m.emissiveNode = k.add(0.02).mul(skyLight);
  m.normalNode = flatNormal(0.85);
  return m;
}

export function flatSkidMaterial() {
  const m = new THREE.MeshLambertNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  m.emissiveNode = attribute('color', 'vec4').rgb.mul(skyLight); m.normalNode = flatNormal(1);
  return m;
}

// ---------- the player's car as one flat picture ----------
const _c = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _p = new THREE.Vector3();
export class CarPicture {
  constructor(scene, layer, size = 640, ghost = false) {
    this.layer = layer; this.scene = scene; this.on = false; this.root = null;
    this.rt = new THREE.RenderTarget(size, size, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 60); this.cam.layers.set(layer);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: !ghost, fog: false, alphaTest: 0.02 });
    const at = vec2(uv().x, float(1).sub(uv().y)), t = texture(this.rt.texture, at), w = 0.005;
    let a = t.a; for (const o of [[w, 0], [-w, 0], [0, w], [0, -w]]) a = ghost ? a : min(a, texture(this.rt.texture, at.add(vec2(o[0], o[1]))).a);
    m.colorNode = vec4(t.rgb.div(max(t.a, 0.02)).mul(ghost ? float(1) : mix(float(1), float(0.25), smoothstep(0.7, 0.2, a))), t.a);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
    scene.add(this.mesh);
  }
  // show the picture instead of the model, or the model itself (3D mode and on-board views)
  use(root, on) {
    if (this.root === root && this.on === on) return;
    this.root = root; this.on = on;
    if (root) root.traverse(o => { if (!o.isLight) o.layers.set(on ? this.layer : 0); });
    this.mesh.visible = on && !!root;
  }
  draw(renderer, camera, dims, shadows) {
    if (!this.on || !this.root) return;
    this.mesh.visible = this.root.visible; if (!this.root.visible) return;
    const R = Math.hypot(dims.L, dims.W, dims.H) * 0.56;
    _c.set(0, dims.H * 0.5 - dims.cogH, 0).applyQuaternion(this.root.quaternion).add(this.root.position);
    camera.updateMatrixWorld();
    _d.copy(camera.position).sub(_c); const d = Math.max(0.5, _d.length()); _d.divideScalar(d);
    const c = this.cam; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix();
    c.up.copy(_u.setFromMatrixColumn(camera.matrixWorld, 1)); c.position.copy(_c).addScaledVector(_d, 25); c.lookAt(_c); c.updateMatrixWorld();
    const keep = shadows.map(s => s.autoUpdate); shadows.forEach(s => { s.autoUpdate = false; }); // the stage's own pass keeps the shadows fresh
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(this.rt); renderer.render(this.scene, c); renderer.setRenderTarget(null); finish(renderer, this.rt); renderer.setClearColor(cc, ca);
    shadows.forEach((s, i) => { s.autoUpdate = keep[i]; });
    const off = Math.min(R * 0.95, d * 0.55), k = R * (1 - off / d);
    // a flat picture can't loom toward the camera: lower it so the nearest tyres still touch the road
    _f.set(0, 0, 1).applyQuaternion(this.root.quaternion); const hl = Math.hypot(_d.x, _d.z) || 1, along = Math.abs(_f.x * _d.x + _f.z * _d.z) / hl, ext = along * dims.L * 0.36 + Math.sqrt(Math.max(0, 1 - along * along)) * dims.W * 0.46;
    _p.set(_d.x / hl * ext, -dims.H / 2, _d.z / hl * ext); _u.setFromMatrixColumn(c.matrixWorld, 1);
    const y = _p.dot(_u), near = Math.max(d * 0.4, d - _p.dot(_d)), drop = Math.max(-0.45, Math.min(0, y * d / near - y)) * (1 - off / d);
    this.mesh.position.copy(_c).addScaledVector(_d, off).addScaledVector(_u, drop); this.mesh.quaternion.copy(c.quaternion); this.mesh.scale.setScalar(k);
  }
}
