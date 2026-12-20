// Dust/spray/smoke particles, persistent tyre marks, snowfall, stars.
import * as THREE from 'three/webgpu';
import { texture, uv, vec3, vec4, float, uniform, instancedDynamicBufferAttribute, instancedBufferAttribute, mod, sin, smoothstep, length, vec2, fract } from 'three/tsl';
import { makeCanvas } from './util.js';

function puffTexture() {
  const S = 128, cv = makeCanvas(S, S), ctx = cv.getContext('2d');
  for (let k = 0; k < 14; k++) {
    const x = S / 2 + (Math.random() - 0.5) * S * 0.38, y = S / 2 + (Math.random() - 0.5) * S * 0.38, r = S * (0.18 + Math.random() * 0.2);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(cv); return t;
}

export class Particles {
  constructor(max) {
    this.max = max; this.count = 0;
    this.pos = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.col = new Float32Array(max * 3);
    const mkA = (arr, n) => new THREE.InstancedBufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    this.attrs = [mkA(this.pos, 3), mkA(this.size, 1), mkA(this.alpha, 1), mkA(this.col, 3)];
    this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.a0 = new Float32Array(max); this.type = new Uint8Array(max);
    this.light = uniform(new THREE.Color(1, 1, 1));
    const [P, Sz, Al, Co] = this.attrs.map(a => instancedDynamicBufferAttribute(a));
    const puff = puffTexture(); this.puff = puff;
    const t = texture(puff, uv());
    const mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false });
    mat.positionNode = P;                        // instanced world positions
    mat.scaleNode = Sz;                          // world-space size, grows as dust expands
    mat.colorNode = vec4(vec3(Co).mul(this.light).mul(t.r.mul(0.3).add(0.8)), 1);
    mat.opacityNode = t.a.mul(Al);
    this.mat = mat;
    this.points = new THREE.Sprite(mat); this.points.count = 0; this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  spawn(x, y, z, vx, vy, vz, life, s0, s1, a0, color, type = 0) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.life[i] = 0; this.maxLife[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a0; this.type[i] = type;
    this.col[i * 3] = color.r; this.col[i * 3 + 1] = color.g; this.col[i * 3 + 2] = color.b;
  }
  update(dt, world) {
    let i = 0;
    while (i < this.count) {
      this.life[i] += dt;
      const t = this.life[i] / this.maxLife[i];
      if (t >= 1) { this.kill(i); continue; }
      const k = i * 3;
      if (this.type[i] === 1) { // debris
        this.v[k + 1] -= 14 * dt;
        this.pos[k] += this.v[k] * dt; this.pos[k + 1] += this.v[k + 1] * dt; this.pos[k + 2] += this.v[k + 2] * dt;
        if (world && this.pos[k + 1] < world.height(this.pos[k], this.pos[k + 2])) { this.kill(i); continue; }
        this.size[i] = this.s0[i]; this.alpha[i] = this.a0[i];
      } else {
        const drag = Math.exp(-dt * 1.6);
        this.v[k] *= drag; this.v[k + 2] *= drag; this.v[k + 1] = this.v[k + 1] * drag + 0.25 * dt;
        this.pos[k] += this.v[k] * dt; this.pos[k + 1] += this.v[k + 1] * dt; this.pos[k + 2] += this.v[k + 2] * dt;
        this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(t);
        this.alpha[i] = this.a0[i] * Math.min(1, t * 8) * (1 - t) * (1 - t);
      }
      i++;
    }
    this.points.count = this.count;
    for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, this.count * a.itemSize); a.needsUpdate = true; }
  }
  kill(i) {
    const j = --this.count;
    if (i === j) return;
    for (let c = 0; c < 3; c++) { this.pos[i * 3 + c] = this.pos[j * 3 + c]; this.v[i * 3 + c] = this.v[j * 3 + c]; this.col[i * 3 + c] = this.col[j * 3 + c]; }
    this.life[i] = this.life[j]; this.maxLife[i] = this.maxLife[j]; this.s0[i] = this.s0[j]; this.s1[i] = this.s1[j]; this.a0[i] = this.a0[j]; this.type[i] = this.type[j];
    this.size[i] = this.size[j]; this.alpha[i] = this.alpha[j];
  }
  clear() { this.count = 0; this.points.count = 0; }
}

export class Skids {
  constructor(max = 5000) {
    this.max = max; this.head = 0;
    const g = new THREE.BufferGeometry();
    this.p = new Float32Array(max * 4 * 3); this.c = new Float32Array(max * 4 * 4);
    const idx = new Uint32Array(max * 6);
    for (let k = 0; k < max; k++) { const a = k * 4; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], k * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    const nrm = new Float32Array(max * 4 * 3); for (let k = 0; k < max * 4; k++) nrm[k * 3 + 1] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    this.geo = g; this.last = [null, null, null, null]; this.dirty = false;
  }
  add(w, x, y, z, rx, rz, width, color, alpha) {
    const L = this.last[w];
    if (!L) { this.last[w] = { x, y, z, rx, rz, a: alpha }; return; }
    const dx = x - L.x, dz = z - L.z;
    if (dx * dx + dz * dz < 0.36) return;
    if (dx * dx + dz * dz > 25) { this.last[w] = { x, y, z, rx, rz, a: alpha }; return; }
    const k = this.head; this.head = (this.head + 1) % this.max;
    const hw = width / 2, P = this.p, C = this.c, b = k * 12;
    P[b] = L.x - L.rx * hw; P[b + 1] = L.y; P[b + 2] = L.z - L.rz * hw;
    P[b + 3] = L.x + L.rx * hw; P[b + 4] = L.y; P[b + 5] = L.z + L.rz * hw;
    P[b + 6] = x - rx * hw; P[b + 7] = y; P[b + 8] = z - rz * hw;
    P[b + 9] = x + rx * hw; P[b + 10] = y; P[b + 11] = z + rz * hw;
    for (let v = 0; v < 4; v++) { const cb = k * 16 + v * 4; C[cb] = color.r; C[cb + 1] = color.g; C[cb + 2] = color.b; C[cb + 3] = v < 2 ? L.a : alpha; }
    this.last[w] = { x, y, z, rx, rz, a: alpha }; this.dirty = true;
  }
  lift(w) { this.last[w] = null; }
  flush() { if (!this.dirty) return; this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true; this.dirty = false; }
  clear() { this.p.fill(0); this.c.fill(0); this.head = 0; this.last = [null, null, null, null]; this.dirty = true; this.flush(); }
}

export class Snowfall {
  constructor(count = 4000) {
    const base = new Float32Array(count * 3);
    for (let k = 0; k < count; k++) { base[k * 3] = Math.random() * 60; base[k * 3 + 1] = Math.random() * 30; base[k * 3 + 2] = Math.random() * 60; }
    this.cam = uniform(new THREE.Vector3()); this.time = uniform(0); this.light = uniform(new THREE.Color(1, 1, 1));
    this.spread = uniform(1); this.size = uniform(0.07); // 2D mode spreads larger flakes over the whole screen
    const b = instancedBufferAttribute(new THREE.InstancedBufferAttribute(base, 3)), t = this.time;
    const box = vec3(60, 30, 60);
    const drift = vec3(sin(t.mul(0.7).add(b.z)).mul(1.5).add(t.mul(0.6)), t.mul(-2.2), 0);
    const w = this.cam.add(mod(b.add(drift).sub(this.cam.div(this.spread)).add(box.mul(0.5)), box).sub(box.mul(0.5)).mul(this.spread));
    const mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false });
    mat.positionNode = w; mat.scaleNode = this.size;
    mat.colorNode = vec4(this.light, 1);
    mat.opacityNode = smoothstep(0.5, 0.1, length(uv().sub(0.5))).mul(float(1).sub(smoothstep(6, 30, length(w.sub(this.cam)).div(this.spread)))).mul(0.85);
    this.mat = mat;
    this.points = new THREE.Sprite(mat); this.points.count = count; this.points.frustumCulled = false;
  }
}

// rain: thin streaks falling fast round the camera, slanted a little by the wind
export class Rain {
  constructor(count = 6000) {
    const base = new Float32Array(count * 3);
    for (let k = 0; k < count; k++) { base[k * 3] = Math.random() * 50; base[k * 3 + 1] = Math.random() * 24; base[k * 3 + 2] = Math.random() * 50; }
    this.cam = uniform(new THREE.Vector3()); this.time = uniform(0); this.light = uniform(new THREE.Color(1, 1, 1)); this.amount = uniform(1);
    const b = instancedBufferAttribute(new THREE.InstancedBufferAttribute(base, 3)), t = this.time;
    const box = vec3(50, 24, 50);
    const w = this.cam.add(mod(b.add(vec3(t.mul(1.6), t.mul(-17), t.mul(0.5))).sub(this.cam).add(box.mul(0.5)), box).sub(box.mul(0.5)));
    const mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false });
    mat.positionNode = w; mat.scaleNode = vec2(0.012, 0.55);
    mat.colorNode = vec4(this.light.mul(0.9).add(0.12), 1);
    // fewer drops in light rain: each drop has its own threshold
    const keep = float(1).sub(smoothstep(this.amount.sub(0.02), this.amount, fract(b.x.mul(12.9898).add(b.z.mul(78.233)))));
    mat.opacityNode = float(1).sub(smoothstep(5, 24, length(w.sub(this.cam)))).mul(0.32).mul(keep);
    this.points = new THREE.Sprite(mat); this.points.count = count; this.points.frustumCulled = false;
  }
}

export function makeStars() {
  const n = 2500, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const u = Math.random(), v = Math.random() * 0.9 + 0.08, th = u * Math.PI * 2, ph = Math.acos(1 - v);
    p[k * 3] = Math.sin(ph) * Math.cos(th) * 9000; p[k * 3 + 1] = Math.cos(ph) * 9000; p[k * 3 + 2] = Math.sin(ph) * Math.sin(th) * 9000;
    const b = 0.4 + Math.random() * 1.6; c[k * 3] = b; c[k * 3 + 1] = b; c[k * 3 + 2] = b * (0.9 + Math.random() * 0.3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const s = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  s.frustumCulled = false; s.renderOrder = -1;
  return s;
}
