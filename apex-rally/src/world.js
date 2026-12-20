// Procedural special stage: route, elevation, terrain, road, forest, props, grass.
import * as THREE from 'three/webgpu';
import { texture, textureLoad, uv, vec2, vec3, vec4, cameraViewMatrix, normalize, normalMap, positionView, positionWorld, cameraPosition, dot, float, ivec2, uniform, attribute, positionLocal, positionGeometry, instancedBufferAttribute, instanceIndex, hash, sin, cos, mod, floor, clamp as tclamp, mix, smoothstep, step, fract, length, max } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, wrapAngle, mulberry32, makeNoise, fbm, ridge, makeCanvas, hexRgb } from './util.js';
import { gpuHeightfield } from './gpu.js';
import { trafficModels } from './traffic.js';
import { SpriteSet, flatTerrainMaterial, flatRoadMaterial, LAYER_HIDDEN } from './sprites.js';

const col = s => new THREE.Color(s);
const pause = () => new Promise(r => setTimeout(r, 0));
const DS = 2; // metres between route samples

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.group = null;
    this.timeN = uniform(0);
    this.nightU = uniform(0);
    this.grassLight = uniform(new THREE.Vector3(0, 1, 0)); // direction of the sun or moon
    this.grassSun = uniform(new THREE.Color(1, 1, 1)); this.grassAmbC = uniform(new THREE.Color(0.3, 0.3, 0.3));
    this.aniso = 8;
  }

  dispose() {
    if (!this.group) return;
    this.usePictures(false); // hand the 3D materials back first, so everything is freed below
    if (this.pictures) { for (const s of this.pictures.sets) s.dispose(); this.pictures.terrain.dispose(); this.pictures.road.dispose(); this.pictures = null; }
    this.group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap']) if (m[k]) m[k].dispose();
        if (m.userData.extra) for (const t of m.userData.extra) t.dispose();
        m.dispose();
      }
    });
    this.scene.remove(this.group); this.group = null;
  }

  async build({ loc, seed, quality, route = null }, progress = () => {}) {
    this.dispose(); this.traffic = null; this.treeMeshes = []; this.flatOnly = []; this.ground = []; this.roads = []; this.standing = []; this.crowdMeshes = []; this.crowdData = null; this.pictures = null; this.art = '3d';
    this.group = new THREE.Group(); this.scene.add(this.group);
    this.loc = loc; this.seed = seed; this.Q = quality;
    const rng = mulberry32(seed);
    const nA = makeNoise(seed ^ 0x9e3779b9), nB = makeNoise(seed * 31 + 7), nC = makeNoise(seed * 17 + 3);
    this.nD = makeNoise(seed * 5 + 11); this.nR = makeNoise(seed + 99);
    const amp = loc.amp, sc = loc.scale, ra = loc.ridgeAmp || 0;
    this.low = (x, z) => amp * fbm(nA, x / sc, z / sc, 2) + ra * ridge(nB, x / (sc * 1.6), z / (sc * 1.6), 2);
    this.nat0 = (x, z) => amp * fbm(nA, x / sc, z / sc, 5) + ra * ridge(nB, x / (sc * 1.6), z / (sc * 1.6), 4);
    this.nat = (x, z) => this.nat0(x, z) + loc.detail * fbm(nC, x / 55, z / 55, 3);
    this.ridgeN = nB;
    this.noisePerms = [nA.perm, nB.perm, nC.perm];
    this.hw = loc.roadW / 2;

    progress(0.04, 'Surveying the route');
    if (route) this.routePath(route); else this.genPath(rng);
    await pause();
    this.genElevation(rng);
    this.genNotes();
    progress(0.12, 'Shaping terrain');
    await this.genTerrain(progress);
    progress(0.62, 'Laying the road');
    this.buildRoad();
    if (loc.dual) this.buildRoad(-(2 * this.hw + loc.dual), true); // the opposite carriageway across the median
    await pause();
    this.buildFar();
    progress(0.72, 'Growing the forest');
    this.buildTrees(rng); await pause();
    progress(0.86, 'Placing marshals and fans');
    this.buildProps(rng);
    this.buildGrass();
    progress(1, 'Ready');
  }

  // ---------- route ----------
  genPath(rng) {
    const loc = this.loc, cv = loc.curves;
    let best = null;
    for (let attempt = 0; attempt < 14; attempt++) {
      const L = loc.len[0] + rng() * (loc.len[1] - loc.len[0]);
      const Rlim = Math.sqrt(L) * 14;
      const xs = [0], zs = [0], hs = [];
      let x = 0, z = 0, h = rng() * Math.PI * 2, k = 0, kt = 0, left = 70, lastS = rng() < 0.5 ? 1 : -1, total = 0;
      hs.push(h);
      const cell = 40, hash = new Map();
      const key = (a, b) => (a + 4096) * 8192 + (b + 4096);
      const put = i => { const kk = key(Math.floor(xs[i] / cell), Math.floor(zs[i] / cell)); let a = hash.get(kk); if (!a) hash.set(kk, a = []); a.push(i); };
      const near = (px, pz, maxI) => {
        let b = 1e12; const cx = Math.floor(px / cell), cz = Math.floor(pz / cell);
        for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
          const arr = hash.get(key(cx + a, cz + c)); if (!arr) continue;
          for (const i of arr) { if (i > maxI) continue; const d = (xs[i] - px) ** 2 + (zs[i] - pz) ** 2; if (d < b) b = d; }
        }
        return Math.sqrt(b);
      };
      put(0);
      let n = 1;
      while (total < L) {
        if (left <= 0) {
          const r = rng();
          if (r < cv.straight) { kt = (rng() - 0.5) * 0.003; left = 40 + rng() * 200 * (cv.slen || 1); }
          else if (r < cv.straight + (cv.hairpin || 0)) { const R = 11 + rng() * 6; lastS = -lastS; kt = lastS / R; left = R * Math.PI * (0.82 + rng() * 0.15); }
          else { const R = cv.rmin + (cv.rmax - cv.rmin) * Math.pow(rng(), 1.5); if (rng() < 0.68) lastS = -lastS; kt = lastS / R; left = Math.max(16, R * (0.3 + rng() * 1.25)); }
        }
        const rad = Math.hypot(x, z);
        if (rad > Rlim) { const dh = wrapAngle(Math.atan2(-x, -z) - h); if (Math.abs(dh) > 0.35) { kt = Math.sign(dh) / 70; left = Math.max(left, 20); } }
        if (n > 80 && n % 3 === 0) {
          const la = 55;
          if (near(x + Math.sin(h) * la, z + Math.cos(h) * la, n - 70) < 50) {
            const dl = near(x + Math.sin(h + 0.9) * la, z + Math.cos(h + 0.9) * la, n - 70);
            const dr = near(x + Math.sin(h - 0.9) * la, z + Math.cos(h - 0.9) * la, n - 70);
            kt = (dl > dr ? 1 : -1) / 45; left = 36;
          }
        }
        const dk = Math.max(0.0012, Math.abs(kt) / 10);
        k += clamp(kt - k, -dk, dk);
        h += k * DS; x += Math.sin(h) * DS; z += Math.cos(h) * DS; total += DS; left -= DS;
        xs.push(x); zs.push(z); hs.push(h); put(n); n++;
      }
      // run-out straight after the finish
      for (let j = 0; j < 45; j++) { k *= 0.85; h += k * DS; x += Math.sin(h) * DS; z += Math.cos(h) * DS; xs.push(x); zs.push(z); hs.push(h); put(n); n++; }
      let minGap = 1e9;
      for (let i = 50; i < n; i += 2) minGap = Math.min(minGap, near(xs[i], zs[i], i - 45));
      const cand = { xs, zs, hs, n, gap: minGap };
      if (!best || cand.gap > best.gap) best = cand;
      if (minGap > 26) break;
    }
    const { xs, zs, hs, n } = best;
    this.n = n;
    this.X = Float32Array.from(xs); this.Z = Float32Array.from(zs); this.HD = Float32Array.from(hs);
    this.S = new Float32Array(n); for (let i = 0; i < n; i++) this.S[i] = i * DS;
    this.K = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 5), b = Math.min(n - 1, i + 5); this.K[i] = b > a ? wrapAngle(this.HD[b] - this.HD[a]) / ((b - a) * DS) : 0; }
    this.length = (n - 1) * DS;
  }

  // a real road: resample the surveyed polyline (metres, x west / z north) to the 2 m route spacing
  routePath(pts) {
    const xs = [pts[0][0]], zs = [pts[0][1]];
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      let ax = pts[k][0], az = pts[k][1]; const bx = pts[k + 1][0], bz = pts[k + 1][1];
      let d = Math.hypot(bx - ax, bz - az);
      while (acc + d >= DS) { const t = (DS - acc) / d; ax += (bx - ax) * t; az += (bz - az) * t; xs.push(ax); zs.push(az); d = Math.hypot(bx - ax, bz - az); acc = 0; }
      acc += d;
    }
    const n = xs.length; this.n = n;
    this.X = Float32Array.from(xs); this.Z = Float32Array.from(zs);
    this.HD = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let h = Math.atan2(xs[b] - xs[a], zs[b] - zs[a]);
      if (i) h = prev + wrapAngle(h - prev);
      this.HD[i] = prev = h;
    }
    this.S = new Float32Array(n); for (let i = 0; i < n; i++) this.S[i] = i * DS;
    this.K = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 5), b = Math.min(n - 1, i + 5); this.K[i] = b > a ? wrapAngle(this.HD[b] - this.HD[a]) / ((b - a) * DS) : 0; }
    this.length = (n - 1) * DS;
  }

  genElevation(rng) {
    const loc = this.loc, n = this.n, X = this.X, Z = this.Z;
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (let i = 0; i < n; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); }
    this.wl = -1e9;
    if (loc.water) {
      const r = mulberry32(this.seed + 5), s = [];
      for (let i = 0; i < 3000; i++) s.push(this.nat(lerp(minX - 300, maxX + 300, r()), lerp(minZ - 300, maxZ + 300, r())));
      s.sort((a, b) => a - b); this.wl = s[Math.floor(s.length * loc.water)];
    }
    let Y = new Float32Array(n);
    for (let i = 0; i < n; i++) Y[i] = Math.max(this.nat0(X[i], Z[i]), this.wl + 1.8);
    const blur = (A, w) => { const B = new Float32Array(n); let acc = 0; const c = []; for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { s += A[j]; m++; } B[i] = s / m; } return B; };
    const w = Math.max(2, Math.round(loc.smoothM / DS));
    for (let p = 0; p < 3; p++) Y = blur(Y, w);
    const g = loc.maxGrade * DS;
    for (let i = 1; i < n; i++) Y[i] = clamp(Y[i], Y[i - 1] - g, Y[i - 1] + g);
    for (let i = n - 2; i >= 0; i--) Y[i] = clamp(Y[i], Y[i + 1] - g, Y[i + 1] + g);
    for (let p = 0; p < 2; p++) Y = blur(Y, 3);
    // crests and jumps on straight bits
    this.crests = [];
    const count = Math.round((loc.crests || 0) * this.length / 1000);
    for (let c = 0; c < count; c++) {
      for (let tries = 0; tries < 25; tries++) {
        const i = 60 + Math.floor(rng() * (n - 140));
        let ok = true; for (let j = i - 14; j <= i + 14; j++) if (Math.abs(this.K[j]) > 1 / 150) { ok = false; break; }
        if (!ok || this.crests.some(cc => Math.abs(cc.i - i) < 40)) continue;
        const hgt = (0.6 + rng() * 1.2) * loc.crestH, half = 11 + rng() * 9;
        for (let j = Math.max(0, i - 15); j <= Math.min(n - 1, i + 15); j++) { const d = Math.abs(j - i) * DS; if (d < half) Y[j] += hgt * 0.5 * (1 + Math.cos(Math.PI * d / half)); }
        this.crests.push({ i, h: hgt }); break;
      }
    }
    for (let i = 0; i < n; i++) Y[i] = Math.max(Y[i], this.wl + 1.3);
    this.Y = Y;
    const B = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) { s += this.K[j]; m++; } B[i] = clamp((s / m) * (loc.bankK || 0), -0.07, 0.07); }
    this.B = B;
    this.startIdx = 35; this.finishIdx = n - 46;
    this.startS = this.S[this.startIdx]; this.finishS = this.S[this.finishIdx];
    const span = this.finishS - this.startS;
    this.splits = [this.startS + span / 3, this.startS + span * 2 / 3];
  }

  // pace notes from curvature and crests
  genNotes() {
    const n = this.n, K = this.K, th = 1 / 210, notes = [];
    let i = this.startIdx;
    while (i < this.finishIdx) {
      if (Math.abs(K[i]) > th) {
        const sg = Math.sign(K[i]); let j = i, minR = 1e9, minAt = i, ang = 0;
        while (j < n && K[j] * sg > th * 0.7) { const R = 1 / Math.abs(K[j]); if (R < minR) { minR = R; minAt = j; } ang += Math.abs(K[j]) * DS; j++; }
        if (ang > 0.2) {
          const sev = minR < 18 ? 0 : minR < 30 ? 1 : minR < 45 ? 2 : minR < 65 ? 3 : minR < 92 ? 4 : minR < 135 ? 5 : 6;
          const mods = [];
          if (ang > 1.9 && sev > 0) mods.push('long');
          const pos = (minAt - i) / Math.max(1, j - i);
          if (sev > 0 && j - i > 12) { if (pos > 0.72) mods.push('tightens'); else if (pos < 0.22 && ang > 0.8) mods.push('opens'); }
          notes.push({ i, s: this.S[i], end: this.S[j - 1], dir: sg > 0 ? 'L' : 'R', sev, mods });
        }
        i = j;
      } else i++;
    }
    for (const c of this.crests) notes.push({ i: c.i - 8, s: this.S[Math.max(0, c.i - 8)], end: this.S[c.i + 4], dir: 'C', sev: c.h > 1.3 ? 'jump' : 'crest', mods: [] });
    notes.sort((a, b) => a.s - b.s);
    for (let k = 0; k < notes.length; k++) {
      const a = notes[k], b = notes[k + 1];
      const gap = b ? b.s - a.end : 0;
      let txt = a.dir === 'C' ? (a.sev === 'jump' ? 'jump' : 'over crest') : a.sev === 0 ? `hairpin ${a.dir === 'L' ? 'left' : 'right'}` : `${a.dir === 'L' ? 'left' : 'right'} ${a.sev}`;
      if (a.mods.length) txt += ' ' + a.mods.join(' ');
      if (b && gap < 25) txt += ' into';
      else if (b && gap >= 85) txt += ', ' + Math.min(400, Math.round(gap / 50) * 50);
      a.text = txt; a.gap = gap;
    }
    this.notes = notes;
  }

  // ---------- road queries ----------
  buildRoadHash() {
    this.RC = 36; this.rhash = new Map();
    for (let i = 0; i < this.n; i++) {
      const k = this.rkey(Math.floor(this.X[i] / this.RC), Math.floor(this.Z[i] / this.RC));
      let a = this.rhash.get(k); if (!a) this.rhash.set(k, a = []); a.push(i);
    }
    this._q = { d: 0, lat: 0, i: 0, t: 0, y: 0 };
  }
  rkey(a, b) { return (a + 4096) * 8192 + (b + 4096); }

  roadNearest(x, z) {
    const X = this.X, Z = this.Z, cx = Math.floor(x / this.RC), cz = Math.floor(z / this.RC);
    let best = 1e18, bi = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const arr = this.rhash.get(this.rkey(cx + a, cz + b)); if (!arr) continue;
      for (let k = 0; k < arr.length; k++) { const i = arr[k], dx = x - X[i], dz = z - Z[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    }
    if (bi < 0) return null;
    let bd = 1e18, bs = bi, bt = 0;
    for (let s = bi - 1; s <= bi; s++) {
      if (s < 0 || s >= this.n - 1) continue;
      const ax = X[s], az = Z[s], ex = X[s + 1] - ax, ez = Z[s + 1] - az;
      const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
      const px = ax + ex * t, pz = az + ez * t, d = (x - px) ** 2 + (z - pz) ** 2;
      if (d < bd) { bd = d; bs = s; bt = t; }
    }
    const q = this._q, h = this.HD[bs];
    const px = lerp(X[bs], X[bs + 1] ?? X[bs], bt), pz = lerp(Z[bs], Z[bs + 1] ?? Z[bs], bt);
    q.lat = (x - px) * -Math.cos(h) + (z - pz) * Math.sin(h);
    q.d = Math.sqrt(bd); q.i = bs; q.t = bt;
    q.y = lerp(this.Y[bs], this.Y[bs + 1] ?? this.Y[bs], bt) + q.lat * lerp(this.B[bs], this.B[bs + 1] ?? this.B[bs], bt);
    return q;
  }

  nearestIdx(x, z, hint, win = 40) {
    let best = 1e18, bi = hint;
    const a = Math.max(0, hint - win), b = Math.min(this.n - 1, hint + win);
    for (let i = a; i <= b; i++) { const dx = x - this.X[i], dz = z - this.Z[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    return bi;
  }
  globalNearest(x, z) { return this.nearestIdx(x, z, this.n >> 1, this.n); }
  lateral(x, z, i) { const h = this.HD[i]; return (x - this.X[i]) * -Math.cos(h) + (z - this.Z[i]) * Math.sin(h); }
  along(x, z, i) { const h = this.HD[i]; return this.S[i] + (x - this.X[i]) * Math.sin(h) + (z - this.Z[i]) * Math.cos(h); }

  // ---------- terrain ----------
  async genTerrain(progress) {
    const loc = this.loc, X = this.X, Z = this.Z, n = this.n, hw = this.hw;
    this.buildRoadHash();
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (let i = 0; i < n; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); }
    const M = 380; minX -= M; maxX += M; minZ -= M; maxZ += M;
    let cs = 3;
    while (((maxX - minX) / cs) * ((maxZ - minZ) / cs) > this.Q.terrainVerts) cs *= 1.08;
    const nx = Math.ceil((maxX - minX) / cs) + 1, nz = Math.ceil((maxZ - minZ) / cs) + 1;
    maxX = minX + (nx - 1) * cs; maxZ = minZ + (nz - 1) * cs;
    const H = new Float32Array(nx * nz), D = new Float32Array(nx * nz);
    this.T = { x0: minX, z0: minZ, x1: maxX, z1: maxZ, cs, nx, nz, H, D };
    const snowB = loc.snowBank || 0;
    const dual = loc.dual || 0;
    const wFlat = dual ? 3 * hw + dual + 3 : hw + (snowB ? 4.2 : 3.2), blendW = dual ? 40 : 24, EB = 160;
    const t0 = performance.now();
    let res = null;
    if (this.gpu && this.gpu.ok) {
      progress(0.2, 'Shaping terrain on the GPU');
      res = await gpuHeightfield(this.gpu, this, this.T, { amp: loc.amp, sc: loc.scale, ra: loc.ridgeAmp || 0, detail: loc.detail, hw, wFlat, blendW, snowB, EB, dual });
    }
    this.usedGPU = !!res;
    if (res) { H.set(res.H); D.set(res.D); }
    else for (let j = 0; j < nz; j++) {
      const z = minZ + j * cs;
      for (let i = 0; i < nx; i++) {
        const x = minX + i * cs, idx = j * nx + i;
        let h = this.nat(x, z);
        const e = Math.min(x - minX, maxX - x, z - minZ, maxZ - z);
        if (e < EB) h = lerp(this.low(x, z), h, smooth(0, EB, e));
        let d = 1e9;
        const q = this.roadNearest(x, z);
        if (q) {
          d = q.d;
          if (d < wFlat) {
            let hh = q.y;
            if (snowB) hh += snowB * Math.sin(Math.PI * clamp((d - (hw + 0.6)) / 3.6, 0, 1));
            else if (d > hw + 0.4 && !dual) hh -= 0.18 * smooth(hw + 0.4, wFlat, d);
            h = hh;
          } else if (d < wFlat + blendW) {
            h = lerp(q.y - (snowB ? 0 : 0.18), h, smooth(0, 1, (d - wFlat) / blendW));
          }
        }
        H[idx] = h; D[idx] = d;
      }
      if (j % 40 === 0) { progress(0.12 + 0.4 * j / nz, 'Shaping terrain'); await pause(); }
    }
    this.terrainMs = performance.now() - t0;
    // chamfer distance so every cell knows its distance to the road
    const s1 = cs, s2 = cs * Math.SQRT2;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; let v = D[k];
      if (i > 0) v = Math.min(v, D[k - 1] + s1);
      if (j > 0) { v = Math.min(v, D[k - nx] + s1); if (i > 0) v = Math.min(v, D[k - nx - 1] + s2); if (i < nx - 1) v = Math.min(v, D[k - nx + 1] + s2); }
      D[k] = v;
    }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const k = j * nx + i; let v = D[k];
      if (i < nx - 1) v = Math.min(v, D[k + 1] + s1);
      if (j < nz - 1) { v = Math.min(v, D[k + nx] + s1); if (i < nx - 1) v = Math.min(v, D[k + nx + 1] + s2); if (i > 0) v = Math.min(v, D[k + nx - 1] + s2); }
      D[k] = v;
    }
    progress(0.54, 'Painting the landscape');
    await pause();
    this.buildTerrainMeshes();
  }

  height(x, z) {
    const T = this.T;
    let gx = (x - T.x0) / T.cs, gz = (z - T.z0) / T.cs;
    gx = clamp(gx, 0, T.nx - 1.001); gz = clamp(gz, 0, T.nz - 1.001);
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, H = T.H, k = j * T.nx + i;
    const ha = H[k], hb = H[k + 1], hc = H[k + T.nx], hd = H[k + T.nx + 1];
    return fx + fz < 1 ? ha + (hb - ha) * fx + (hc - ha) * fz : hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);
  }
  normal(x, z, out) {
    const e = 0.9, hl = this.height(x - e, z), hr = this.height(x + e, z), hd = this.height(x, z - e), hu = this.height(x, z + e);
    return out.set(hl - hr, 2 * e, hd - hu).normalize();
  }
  // height of what you actually see: the road ribbon where there is road, the terrain elsewhere
  surfaceY(x, z, hint) {
    let i = this.nearestIdx(x, z, hint, 6);
    const th = this.height(x, z), lat = this.lateral(x, z, i);
    if (Math.abs(lat) > this.hw + 0.3) return th;
    const h = this.HD[i];
    let d = (x - this.X[i]) * Math.sin(h) + (z - this.Z[i]) * Math.cos(h);
    if (d < 0 && i > 0) { i--; d += DS; }
    const j = Math.min(i + 1, this.n - 1), t = clamp(d / DS, 0, 1);
    const ry = lerp(this.Y[i], this.Y[j], t) + lat * lerp(this.B[i], this.B[j], t) + 0.025;
    return Math.max(ry, th);
  }
  bump(x, z) { return this.nR(x * 0.31, z * 0.31) * 0.6 + this.nR(x * 1.4 + 40, z * 1.4) * 0.4; }
  roadDist(x, z) {
    const T = this.T; const i = clamp(Math.round((x - T.x0) / T.cs), 0, T.nx - 1), j = clamp(Math.round((z - T.z0) / T.cs), 0, T.nz - 1);
    return T.D[j * T.nx + i];
  }

  palette() {
    const c = this.loc.col;
    return { g1: col(c.g1), g2: col(c.g2), rock: col(c.rock), verge: col(c.verge), bed: col(c.bed || c.rock), snow: c.snow ? col(c.snow) : null, road: col(this.loc.road.base) };
  }

  shadeVertex(out, x, z, h, ny, d, P) {
    const loc = this.loc, hw = this.hw, nD = this.nD;
    const v = fbm(nD, x / 90, z / 90, 3) * 0.5 + 0.5, v2 = nD(x / 13, z / 13) * 0.5 + 0.5;
    out.copy(P.g1).lerp(P.g2, clamp(v * 1.3 - 0.15, 0, 1)).multiplyScalar(0.84 + 0.3 * v2);
    const slope = 1 - ny;
    out.lerp(P.rock, smooth(0.2, 0.42, slope + (v2 - 0.5) * 0.12));
    if (P.snow && loc.snowLine != null) out.lerp(P.snow, smooth(loc.snowLine - 10, loc.snowLine + 25, h + v * 25) * (1 - smooth(0.45, 0.7, slope)));
    if (this.wl > -1e8 && h < this.wl + 1) out.lerp(P.bed, smooth(this.wl + 1, this.wl - 1.2, h));
    if (d < hw + 9) out.lerp(P.verge, (1 - smooth(hw + 0.4, hw + 5 + v2 * 4, d)) * 0.92);
    if (d < hw) out.copy(P.road);
    return out;
  }

  terrainMaterial() {
    const { map, normal } = makeDetailTextures(this.seed, this.loc);
    map.anisotropy = normal.anisotropy = Math.min(8, this.aniso);
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: this.loc.surface === 'snow' ? 0.7 : 0.95, metalness: 0, envMapIntensity: 0.55 });
    // two scales of the same detail texture multiplied together hide the tiling
    const tA = texture(map, uv()), tB = texture(map, uv().mul(0.131).add(vec2(0.37, 0.71)));
    // a third, much broader sample breaks the ground into patches (drier, mossier) a few tens of metres across, so open
    // hillsides read as land and not as one repeated texture; on the light settings with no grass this carries the look
    const tC = texture(map, uv().mul(0.0173).add(vec2(0.11, 0.53))).r;
    const patch = smoothstep(0.62, 0.9, tC);
    const dryTint = this.loc.surface === 'snow' ? vec3(1.02, 1.02, 1.04) : vec3(1.13, 1.06, 0.9), mossTint = this.loc.surface === 'snow' ? vec3(0.95, 0.97, 1) : vec3(0.84, 0.92, 0.8);
    m.colorNode = vec4(mix(vec3(1), tA.rgb.mul(tB.rgb).mul(1.55), 0.72).mul(mix(mossTint, dryTint, patch)), 1);
    // the bump detail fades out with distance: up close it shows stones and ruts, further off it only sparkled and,
    // with the sun low, turned whole hillsides into a scaly pattern
    const dist = positionView.z.negate();
    const nS = float(0.46).mul(float(1).sub(smoothstep(14, 70, dist))).add(0.06);
    m.normalNode = normalMap(texture(normal, uv()), vec2(nS, nS));
    m.userData.extra = [map];
    return m;
  }

  buildTerrainMeshes() {
    const T = this.T, { nx, nz, cs, x0, z0, H, D } = T;
    const N = new Float32Array(nx * nz * 3), Cc = new Float32Array(nx * nz * 3);
    const P = this.palette(), c = new THREE.Color();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const hl = H[j * nx + Math.max(0, i - 1)], hr = H[j * nx + Math.min(nx - 1, i + 1)];
      const hd = H[Math.max(0, j - 1) * nx + i], hu = H[Math.min(nz - 1, j + 1) * nx + i];
      let a = hl - hr, b = 2 * cs, e = hd - hu; const l = Math.hypot(a, b, e); a /= l; b /= l; e /= l;
      N[k * 3] = a; N[k * 3 + 1] = b; N[k * 3 + 2] = e;
      this.shadeVertex(c, x0 + i * cs, z0 + j * cs, H[k], b, D[k], P);
      Cc[k * 3] = c.r; Cc[k * 3 + 1] = c.g; Cc[k * 3 + 2] = c.b;
    }
    this.terrainN = N;
    const mat = this.terrainMat = this.terrainMaterial();
    const CH = 128; // big chunks: far fewer draw calls
    for (let cj = 0; cj < nz - 1; cj += CH) for (let ci = 0; ci < nx - 1; ci += CH) {
      const i1 = Math.min(ci + CH, nx - 1), j1 = Math.min(cj + CH, nz - 1);
      const w = i1 - ci + 1, hgt = j1 - cj + 1;
      const pos = new Float32Array(w * hgt * 3), nor = new Float32Array(w * hgt * 3), cl = new Float32Array(w * hgt * 3), uv = new Float32Array(w * hgt * 2);
      let p = 0;
      for (let j = cj; j <= j1; j++) for (let i = ci; i <= i1; i++) {
        const k = j * nx + i, x = x0 + i * cs, z = z0 + j * cs;
        pos[p * 3] = x; pos[p * 3 + 1] = H[k]; pos[p * 3 + 2] = z;
        nor[p * 3] = N[k * 3]; nor[p * 3 + 1] = N[k * 3 + 1]; nor[p * 3 + 2] = N[k * 3 + 2];
        cl[p * 3] = Cc[k * 3]; cl[p * 3 + 1] = Cc[k * 3 + 1]; cl[p * 3 + 2] = Cc[k * 3 + 2];
        uv[p * 2] = x / 7; uv[p * 2 + 1] = z / 7; p++;
      }
      const idx = new Uint32Array((w - 1) * (hgt - 1) * 6); let q = 0;
      for (let j = 0; j < hgt - 1; j++) for (let i = 0; i < w - 1; i++) {
        const a = j * w + i, b = a + 1, cc = a + w, d = cc + 1;
        idx[q++] = a; idx[q++] = cc; idx[q++] = b; idx[q++] = b; idx[q++] = cc; idx[q++] = d;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false;
      this.group.add(m); this.ground.push(m);
    }
  }

  // distant mountains around the playable square
  buildFar() {
    const T = this.T, loc = this.loc;
    const cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2;
    const S = Math.max(T.x1 - T.x0, T.z1 - T.z0) / 2 + 7500, G = 150;
    const dev = loc.amp * 0.4 + loc.detail * 1.3 + (loc.ridgeAmp || 0) * 0.35 + 1;
    const pos = new Float32Array(G * G * 3), cl = new Float32Array(G * G * 3), uv = new Float32Array(G * G * 2);
    const P = this.palette(), c = new THREE.Color(), H = new Float32Array(G * G);
    const cell = 2 * S / (G - 1);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const x = cx - S + i * cell, z = cz - S + j * cell, k = j * G + i;
      const inside = x >= T.x0 && x <= T.x1 && z >= T.z0 && z <= T.z1;
      let h;
      if (inside) {
        const e = Math.min(x - T.x0, T.x1 - x, z - T.z0, T.z1 - z);
        h = e < 160 ? this.low(x, z) - (0.8 + (e / 160) * dev) : this.low(x, z) - 400;
      } else {
        const dx = Math.max(T.x0 - x, 0, x - T.x1), dz = Math.max(T.z0 - z, 0, z - T.z1), o = Math.hypot(dx, dz);
        h = this.low(x, z) + loc.mountains * smooth(0, 3800, o) * (0.25 + 0.75 * ridge(this.ridgeN, x / 2600, z / 2600, 5));
      }
      H[k] = h; pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; uv[k * 2] = x / 7; uv[k * 2 + 1] = z / 7;
    }
    const baseRef = this.low(cx, cz);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const k = j * G + i;
      const hl = H[j * G + Math.max(0, i - 1)], hr = H[j * G + Math.min(G - 1, i + 1)], hd = H[Math.max(0, j - 1) * G + i], hu = H[Math.min(G - 1, j + 1) * G + i];
      const ny = 2 * cell / Math.hypot(hl - hr, 2 * cell, hd - hu);
      this.shadeVertex(c, pos[k * 3], pos[k * 3 + 2], H[k], ny, 1e9, P);
      if (P.snow) c.lerp(P.snow, smooth(baseRef + loc.mountains * 0.45, baseRef + loc.mountains * 0.7, H[k]) * (1 - smooth(0.55, 0.8, 1 - ny)));
      else c.lerp(P.rock, smooth(baseRef + loc.mountains * 0.5, baseRef + loc.mountains, H[k]) * 0.6);
      cl[k * 3] = c.r; cl[k * 3 + 1] = c.g; cl[k * 3 + 2] = c.b;
    }
    const idx = new Uint32Array((G - 1) * (G - 1) * 6); let q = 0;
    for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) { const a = j * G + i, b = a + 1, cc = a + G, d = cc + 1; idx[q++] = a; idx[q++] = cc; idx[q++] = b; idx[q++] = b; idx[q++] = cc; idx[q++] = d; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.terrainMat); m.matrixAutoUpdate = false; m.receiveShadow = true;
    this.group.add(m); this.ground.push(m);
    if (this.wl > -1e8) {
      const wn = makeWaterNormal(this.seed);
      const wm = new THREE.MeshStandardMaterial({ color: loc.ice ? '#c6d9e3' : '#173843', roughness: loc.ice ? 0.22 : 0.05, metalness: 0, normalMap: wn, normalScale: new THREE.Vector2(loc.ice ? 0.08 : 0.35, loc.ice ? 0.08 : 0.35), envMapIntensity: 1.25 });
      wn.repeat.set(S / 9, S / 9);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), wm);
      water.rotation.x = -Math.PI / 2; water.position.set(cx, this.wl, cz); water.receiveShadow = true;
      this.water = water; this.group.add(water);
    } else this.water = null;
  }

  // ---------- road ribbon ----------
  buildRoad(offset = 0, flip = false) {
    const hw = this.hw, n = this.n, cols = [-hw - 1.2, -hw, -hw * 0.35, hw * 0.35, hw, hw + 1.2].map(c => c + offset), al = [0, 1, 1, 1, 1, 0];
    if (this.roadMat && offset) return this.roadRibbon(cols, al, offset, flip);
    const tex = makeRoadTextures(this.loc, this.seed);
    tex.map.anisotropy = tex.normal.anisotropy = tex.rough.anisotropy = this.aniso;
    const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughnessMap: tex.rough, roughness: 1, metalness: 0, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3, envMapIntensity: this.loc.wet ? 1.1 : 0.7, normalScale: new THREE.Vector2(1, 1) });
    this.roadMat = mat;
    return this.roadRibbon(cols, al, offset, flip);
  }

  roadRibbon(cols, al, offset, flip) {
    const hw = this.hw, n = this.n, mat = this.roadMat;
    const CH = 90, vlen = 2 * hw * 4;
    for (let s0 = 0; s0 < n - 1; s0 += CH) {
      const s1 = Math.min(n - 1, s0 + CH), rows = s1 - s0 + 1, nc = cols.length;
      const pos = new Float32Array(rows * nc * 3), uv = new Float32Array(rows * nc * 2), cl = new Float32Array(rows * nc * 4);
      let p = 0;
      for (let r = 0; r < rows; r++) {
        const i = s0 + r, h = this.HD[i], rx = -Math.cos(h), rz = Math.sin(h);
        for (let c = 0; c < nc; c++) {
          const lat = cols[c], x = this.X[i] + rx * lat, z = this.Z[i] + rz * lat;
          pos[p * 3] = x; pos[p * 3 + 1] = this.Y[i] + lat * this.B[i] + 0.025; pos[p * 3 + 2] = z;
          const u = (lat - offset + hw) / (2 * hw); uv[p * 2] = flip ? 1 - u : u; uv[p * 2 + 1] = this.S[i] / vlen;
          cl[p * 4] = cl[p * 4 + 1] = cl[p * 4 + 2] = 1; cl[p * 4 + 3] = al[c]; p++;
        }
      }
      const idx = []; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < nc - 1; c++) { const a = r * nc + c, b = a + 1, cc = a + nc, d = cc + 1; idx.push(a, b, cc, b, d, cc); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(cl, 4));
      g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; m.matrixAutoUpdate = false;
      this.group.add(m); this.roads.push(m);
    }
  }

  // ---------- forest & rocks ----------
  buildTrees(rng) {
    const loc = this.loc, T = this.T, hw = this.hw;
    this.treeHash = new Map(); this.TC = 10;
    const types = loc.trees.types;
    const tileSize = 480, tiles = new Map();
    const addInst = (kind, x, y, z, s, rot, tint, colR) => {
      const key = Math.floor(x / tileSize) + ':' + Math.floor(z / tileSize) + ':' + kind;
      let t = tiles.get(key); if (!t) tiles.set(key, t = { kind, items: [] });
      t.items.push([x, y, z, s, rot, tint]);
      if (colR > 0) { const hk = this.rkey(Math.floor(x / this.TC), Math.floor(z / this.TC)); let a = this.treeHash.get(hk); if (!a) this.treeHash.set(hk, a = []); a.push(x, z, colR); }
    };
    const nT = makeNoise(this.seed * 3 + 1);
    const okSpot = (x, z, minD) => {
      const d = this.roadDist(x, z); if (d < minD) return -1;
      const h = this.height(x, z); if (h < this.wl + 0.6) return -1;
      return d;
    };
    const geos = {};
    if (types.length && loc.trees.density > 0) {
      const target = Math.round(this.Q.trees * loc.trees.density);
      let placed = 0;
      // with a small tree budget (Lowest and Low), most candidates are drawn within 160 m of the road, where you see them,
      // so the forest you drive through looks as full as on Medium; the far hills keep a lighter scatter
      const nearShare = this.Q.trees < 10000 ? 0.7 : 0;
      for (let a = 0; a < target * 5 && placed < target; a++) {
        let x, z;
        if (rng() < nearShare) { const i = (rng() * this.n) | 0, side = rng() < 0.5 ? -1 : 1, lat = side * (hw + 4 + Math.pow(rng(), 1.5) * 156), h = this.HD[i]; x = this.X[i] - Math.cos(h) * lat; z = this.Z[i] + Math.sin(h) * lat; if (x < T.x0 + 30 || x > T.x1 - 30 || z < T.z0 + 30 || z > T.z1 - 30) continue; }
        else { x = lerp(T.x0 + 30, T.x1 - 30, rng()); z = lerp(T.z0 + 30, T.z1 - 30, rng()); }
        const d = okSpot(x, z, (loc.dual ? hw + 9 : hw + 4.5) + rng() * 5); if (d < 0) continue;
        if (loc.dual) { const q = this.roadNearest(x, z); if (q && q.lat < hw + 9 && q.lat > -(3 * hw + loc.dual + 9)) continue; }
        const dens = clamp(fbm(nT, x / 260, z / 260, 3) * 0.9 + 0.55, 0, 1);
        const pr = dens * dens * (d < 90 ? 1 : loc.trees.far);
        if (rng() > pr) continue;
        const k = this.T.nx * clamp(Math.round((z - T.z0) / T.cs), 0, T.nz - 1) + clamp(Math.round((x - T.x0) / T.cs), 0, T.nx - 1);
        if (this.terrainN[k * 3 + 1] < 0.72) continue;
        const kind = types[(rng() * types.length) | 0];
        if (!geos[kind]) geos[kind] = treeGeo(kind, !!loc.trees.snowy);
        const s = 0.7 + rng() * 0.65;
        addInst(kind, x, this.height(x, z) - 0.15, z, s, rng() * 6.283, 0.8 + rng() * 0.4, geos[kind].r * s);
        placed++;
      }
    }
    // interstates: a wooded verge on both sides, about ten metres past each shoulder
    if (loc.dual && types.length) {
      const nF = makeNoise(this.seed * 7 + 5), far = 3 * hw + loc.dual;
      for (let i = 0; i < this.n; i += 3) {
        const h = this.HD[i];
        for (const sd of [1, -1]) for (let k = 0; k < 2; k++) {
          const lat = sd > 0 ? hw + 10 + Math.pow(rng(), 1.6) * 70 : -(far + 10 + Math.pow(rng(), 1.6) * 70);
          const x = this.X[i] - Math.cos(h) * lat, z = this.Z[i] + Math.sin(h) * lat;
          if (fbm(nF, x / 180, z / 180, 2) < -0.35) continue; // occasional clearings and fields
          const q = this.roadNearest(x, z); if (q && q.lat < hw + 9 && q.lat > -(far + 9)) continue;
          const kind = types[(rng() * types.length) | 0];
          if (!geos[kind]) geos[kind] = treeGeo(kind, !!loc.trees.snowy);
          const sc = 0.75 + rng() * 0.6;
          addInst(kind, x, this.height(x, z) - 0.15, z, sc, rng() * 6.283, 0.8 + rng() * 0.4, geos[kind].r * sc);
        }
      }
    }
    // rocks
    geos.rock = rockGeo(this.loc);
    const rc = Math.round(this.Q.rocks * loc.rocks);
    for (let a = 0, placed = 0; a < rc * 4 && placed < rc; a++) {
      const nearRoad = rng() < 0.55;
      let x, z;
      if (nearRoad) { const i = (rng() * this.n) | 0, side = rng() < 0.5 ? -1 : 1, lat = side * ((loc.dual ? 3 * hw + loc.dual + 6 : hw + 2) + rng() * 14), h = this.HD[i]; x = this.X[i] - Math.cos(h) * lat; z = this.Z[i] + Math.sin(h) * lat; }
      else { x = lerp(T.x0 + 30, T.x1 - 30, rng()); z = lerp(T.z0 + 30, T.z1 - 30, rng()); }
      const d = okSpot(x, z, loc.dual ? 3 * hw + loc.dual + 5 : hw + 2); if (d < 0) continue;
      const s = Math.pow(rng(), 2.2) * 2.4 + 0.25;
      addInst('rock', x, this.height(x, z) - s * 0.25, z, s, rng() * 6.283, 0.75 + rng() * 0.45, s > 1.1 ? s * 0.8 : 0);
      placed++;
    }
    const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.5 });
    // wind: each vertex carries how much it sways; the phase comes from its world position
    const sway = attribute('aSway', 'float');
    const ph = this.timeN.mul(1.3).add(positionLocal.x.mul(0.07)).add(positionLocal.z.mul(0.05));
    mat.positionNode = positionLocal.add(vec3(sin(ph).mul(sway), 0, cos(ph.mul(0.8)).mul(sway).mul(0.67)));
    const rockMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.6 });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), cc = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
    for (const t of tiles.values()) {
      const g = geos[t.kind].geo;
      const im = new THREE.InstancedMesh(g, t.kind === 'rock' ? rockMat : mat, t.items.length);
      t.items.forEach((it, k) => {
        q.setFromAxisAngle(Y, it[4]);
        if (t.kind === 'rock') sc.set(it[3], it[3] * (0.55 + (k % 5) * 0.08), it[3] * (0.8 + (k % 3) * 0.15)); else sc.setScalar(it[3]);
        m4.compose(v.set(it[0], it[1], it[2]), q, sc); im.setMatrixAt(k, m4);
        im.setColorAt(k, cc.setScalar(it[5]));
      });
      im.castShadow = this.Q.treeShadow; im.receiveShadow = true;
      im.computeBoundingSphere(); im.matrixAutoUpdate = false;
      this.group.add(im); this.treeMeshes.push(im);
      this.standing.push({ kind: t.kind, geo: g, items: t.items, sphere: im.boundingSphere, mesh: im });
    }
  }

  // 2D mode: a gantry is only a thin line from above, so its name is painted on the road just past it
  roadSign(i, text, color) {
    const hw = this.hw, rows = 4, cols = 5, pos = [], uvs = [], idx = [], nor = [];
    const cv = makeCanvas(1024, 512), ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#141414'; for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) if ((x + y) % 2) ctx.fillRect(x * 64, 384 + y * 64, 64, 64);
    ctx.fillStyle = color; ctx.fillRect(0, 0, 1024, 384);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let px = 300; do { ctx.font = `italic 800 ${px}px "Barlow Condensed", Arial Narrow, sans-serif`; px -= 10; } while (ctx.measureText(text).width > 940);
    ctx.fillText(text, 512, 205);
    for (let r = 0; r < rows; r++) { const k = Math.min(this.n - 1, i + r), h = this.HD[k]; for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1), lat = (u * 2 - 1) * hw * 0.94;
      pos.push(this.X[k] - Math.cos(h) * lat, this.Y[k] + lat * this.B[k] + 0.06, this.Z[k] + Math.sin(h) * lat); uvs.push(u, r / (rows - 1)); nor.push(0, 1, 0);
      if (r < rows - 1 && c < cols - 1) { const a = r * cols + c, b = a + 1, d = a + cols; idx.push(a, b, d, b, d + 1, d); }
    } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.06 }));
    m.renderOrder = 1.5; m.receiveShadow = true; m.visible = false;
    this.group.add(m); this.flatOnly.push(m);
  }

  // '3d': models. '2d': flat pictures of the same models, for the views shared with 3D. 'flat': seen straight from above
  setArt(art) {
    this.art = art;
    this.setFlat(art === 'flat');
    this.usePictures(art === '2d');
  }

  usePictures(on) {
    if (on && !this.pictures) this.makePictures();
    const P = this.pictures; if (!P) return;
    for (const m of P.meshes) m.visible = on;
    for (const m of P.models) m.layers.set(on ? LAYER_HIDDEN : 0); // hidden models still cast their shadows
    for (const m of this.ground) m.material = on ? P.terrain : this.terrainMat;
    for (const m of this.roads) m.material = on ? P.road : this.roadMat;
  }

  makePictures() {
    const P = this.pictures = { sets: [], meshes: [], models: [...this.treeMeshes, ...this.crowdMeshes], terrain: flatTerrainMaterial(), road: flatRoadMaterial(this.roadMat, 2 * this.hw * 4) };
    const add = m => { m.visible = false; this.group.add(m); P.meshes.push(m); };
    const set = (variants, opt) => { const s = new SpriteSet(this.renderer, variants, opt); P.sets.push(s); return s; };
    // trees and rocks: four different sides of each kind
    const kinds = new Map();
    for (const t of this.standing) {
      let s = kinds.get(t.kind);
      if (!s) kinds.set(t.kind, s = set([0, 1, 2, 3].map(k => ({ geo: t.geo, yaw: k * 1.7 })), { cell: t.kind === 'rock' ? 128 : 256 }));
      const m = s.mesh(t.items.length), { A, B } = m.userData;
      t.items.forEach((it, k) => { const rock = t.kind === 'rock'; A.setXYZW(k, it[0], it[1] - (rock ? it[3] * 0.25 : 0), it[2], it[3] * (rock ? 0.88 : 1)); B.setXYZW(k, Math.floor(it[4] / 6.284 * 4), it[5], it[5], it[5]); });
      m.geometry.boundingSphere = t.sphere.clone(); m.geometry.boundingSphere.radius += s.R;
      add(m);
    }
    if (this.crowdData) {
      const s = set(this.crowdData.figures(), { cell: 128, rows: 4 }), pp = this.crowdData.people, tN = this.timeN;
      const m = s.mesh(pp.length), { A, B } = m.userData;
      pp.forEach((p, k) => { A.setXYZW(k, p[0], p[1], p[2], p[4]); B.setXYZW(k, k % s.cols, 1, 1, 1); });
      m.frustumCulled = false; add(m);
    }
    // cars on the interstates, from 16 sides. The long trucks stay as models: one flat picture can't stand in for 21 metres
    const T = this.traffic;
    if (T) {
      T.pics = {};
      for (const kind of ['sedan', 'suv', 'pickup']) if (T.meshes[kind]) {
        const s = set(Array.from({ length: 16 }, (_, k) => ({ geo: T.models[kind].geo, yaw: k * Math.PI / 8 })), { cell: 192, rows: 4, yaws: 16, glow: true });
        const m = s.mesh(T.meshes[kind].im.instanceMatrix.count, { night: this.nightU, dynamic: true });
        m.frustumCulled = false; T.pics[kind] = m; add(m); P.models.push(T.meshes[kind].im);
      }
    }
    // stripes: each point of the land near the road knows how far along the stage it is
    for (const m of this.ground) {
      const pos = m.geometry.attributes.position, b = new Float32Array(pos.count * 2);
      if (pos.count < 22500 || m !== this.ground[this.ground.length - 1]) for (let k = 0; k < pos.count; k++) {
        const x = pos.getX(k), z = pos.getZ(k); if (this.roadDist(x, z) > 60) continue;
        const q = this.roadNearest(x, z); if (q) { b[k * 2] = (q.i + q.t) * DS; b[k * 2 + 1] = 1 - smooth(22, 48, q.d); }
      }
      m.geometry.setAttribute('aBand', new THREE.BufferAttribute(b, 2));
    }
  }

  // seen from above: paint the gantry names on the road, always cast tree shadows, and leave out the grass blades around the 3D camera
  setFlat(on) {
    for (const m of this.flatOnly) m.visible = on;
    for (const m of this.treeMeshes) m.castShadow = on || this.Q.treeShadow;
    if (this.grass) this.grass.visible = !on;
  }

  // tree / rock collision against the car; returns impact speed
  collide(car) {
    if (!this.treeHash) return 0;
    let impact = 0;
    const fw = car.fwdFlat, CL = car.dims.L, offs = CL > 5 ? [CL * 0.34, 0, -CL * 0.34] : [1.25, -1.25], crad = CL > 5 ? car.dims.W * 0.48 : 0.95;
    for (const off of offs) {
      const cx = car.pos.x + fw.x * off, cz = car.pos.z + fw.z * off, rad = crad;
      const gx = Math.floor(cx / this.TC), gz = Math.floor(cz / this.TC);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const arr = this.treeHash.get(this.rkey(gx + a, gz + b)); if (!arr) continue;
        for (let k = 0; k < arr.length; k += 3) {
          const dx = cx - arr[k], dz = cz - arr[k + 1], rr = rad + arr[k + 2], d2 = dx * dx + dz * dz;
          if (d2 < rr * rr && d2 > 1e-6) {
            const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, pen = rr - d;
            car.pos.x += nx * pen; car.pos.z += nz * pen;
            const vn = car.vel.x * nx + car.vel.z * nz;
            if (vn < 0) {
              const j = -vn * 1.35;
              car.vel.x += nx * j; car.vel.z += nz * j;
              car.vel.x *= 0.82; car.vel.z *= 0.82;
              const rx = fw.x * off, rz = fw.z * off;
              car.ang.y += (rz * nx * j - rx * nz * j) * 0.28;
              impact = Math.max(impact, -vn);
            }
          }
        }
      }
    }
    return impact;
  }

  // ---------- props: gantries, poles, crowds ----------
  buildProps(rng) {
    const hw = this.hw, loc = this.loc;
    const at = (i, lat) => { const h = this.HD[i]; return [this.X[i] - Math.cos(h) * lat, this.Z[i] + Math.sin(h) * lat]; };
    const gantry = (i, text, color) => {
      const g = new THREE.Group(), h = this.HD[i];
      const postM = new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.6, metalness: 0.4 });
      const W = 2 * hw + 3;
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 0.35), postM); p.position.set(s * W / 2, 2.7, 0); p.castShadow = true; g.add(p); }
      const cv = makeCanvas(1024, 128), ctx = cv.getContext('2d');
      ctx.fillStyle = color; ctx.fillRect(0, 0, 1024, 128);
      ctx.fillStyle = '#fff'; ctx.font = 'italic 800 86px "Barlow Condensed", Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 512, 68);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < 1024; x += 64) { ctx.fillRect(x, 0, 32, 10); ctx.fillRect(x + 32, 118, 32, 10); }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const bm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 });
      const banner = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 1.2, 0.12), bm); banner.position.y = 5.0; banner.castShadow = true; g.add(banner);
      g.position.set(this.X[i], this.Y[i], this.Z[i]); g.rotation.y = h + Math.PI;
      this.group.add(g);
      this.roadSign(i, text, color);
    };
    gantry(this.startIdx, 'START', '#d8341e');
    gantry(Math.round(this.splits[0] / DS), 'SPLIT 1', '#1f4fd6');
    gantry(Math.round(this.splits[1] / DS), 'SPLIT 2', '#1f4fd6');
    gantry(this.finishIdx, 'FLYING FINISH', '#141414');

    if (loc.dual) { this.buildTraffic(rng); return; } // interstates: no marker poles or crowds, but oncoming traffic
    // marker poles
    const poles = [];
    if (loc.surface === 'snow') {
      for (let i = this.startIdx; i < this.n; i += 12) for (const s of [-1, 1]) poles.push([...at(i, s * (hw + 3.8 + rng())), 2.0]);
    } else {
      for (const nt of this.notes) if (nt.dir !== 'C' && nt.sev <= 3) {
        const s = nt.dir === 'L' ? 1 : -1;
        for (let i = nt.i; i < Math.round(nt.end / DS); i += 6) poles.push([...at(i, s * (hw + 1.8)), 1.2]);
      }
    }
    if (poles.length) {
      const pg = new THREE.CylinderGeometry(0.045, 0.05, 1, 6); pg.translate(0, 0.5, 0);
      const cc = new Float32Array(pg.attributes.position.count * 3), pp = pg.attributes.position;
      const top = col(loc.surface === 'snow' ? '#ff6a00' : '#e0261b'), bot = col(loc.surface === 'snow' ? '#1a1a1a' : '#f4f4f4');
      for (let k = 0; k < pp.count; k++) { const c = pp.getY(k) > 0.7 ? top : bot; cc[k * 3] = c.r; cc[k * 3 + 1] = c.g; cc[k * 3 + 2] = c.b; }
      pg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
      const im = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), poles.length);
      const m4 = new THREE.Matrix4();
      poles.forEach((p, k) => { m4.makeScale(1, p[2], 1); m4.setPosition(p[0], this.height(p[0], p[1]) - 0.05, p[1]); im.setMatrixAt(k, m4); });
      im.castShadow = true; im.computeBoundingSphere(); this.group.add(im);
    }

    // spectators: outside of tight corners, at crests and around the start
    const people = [];
    const crowd = (i, side, count, dmin, dmax, spread) => {
      for (let c = 0; c < count; c++) {
        const ii = clamp(i + Math.round((rng() - 0.5) * spread), 0, this.n - 1);
        const lat = side * (hw + dmin + rng() * (dmax - dmin));
        const [x, z] = at(ii, lat);
        if (this.roadDist(x, z) < hw + 4) continue;
        const face = Math.atan2(this.X[ii] - x, this.Z[ii] - z) + (rng() - 0.5) * 0.6;
        people.push([x, this.height(x, z), z, face, 0.9 + rng() * 0.2]);
      }
    };
    crowd(this.startIdx, 1, 26, 6, 13, 14); crowd(this.startIdx, -1, 22, 6, 12, 14);
    crowd(this.finishIdx, 1, 18, 7, 13, 10);
    for (const nt of this.notes) {
      if (nt.dir === 'C') { if (rng() < 0.6) crowd(nt.i + 8, rng() < 0.5 ? 1 : -1, 8 + (rng() * 14) | 0, 7, 14, 10); }
      else if (nt.sev <= 2 && rng() < 0.55) crowd(Math.round((nt.s + nt.end) / 2 / DS), nt.dir === 'L' ? 1 : -1, 6 + (rng() * 16) | 0, 9, 18, 12);
    }
    if (people.length) {
      const body = new THREE.CylinderGeometry(0.24, 0.2, 0.75, 7); body.translate(0, 1.18, 0);
      const legs = new THREE.CylinderGeometry(0.17, 0.13, 0.82, 6); legs.translate(0, 0.41, 0);
      const head = new THREE.SphereGeometry(0.13, 8, 6); head.translate(0, 1.7, 0);
      const paint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); const cc = col(c); for (let k = 0; k < a.length; k += 3) { a[k] = cc.r; a[k + 1] = cc.g; a[k + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
      const rest = mergeGeometries([paint(legs, '#2b3242'), paint(head, '#d9a888')]);
      const jackets = ['#e8452c', '#f2c230', '#2a64d8', '#f4f4f4', '#1b1b1b', '#3aa857', '#ff7a1a', '#c62a6a', '#7a5ad8'];
      const timeN = this.timeN;
      const mk = (g, colored) => {
        const m = new THREE.MeshStandardNodeMaterial({ vertexColors: !colored, roughness: 0.8 });
        const j = hash(instanceIndex);
        const bob = max(sin(timeN.mul(j.mul(4).add(5)).add(j.mul(40))), 0).mul(0.12).mul(step(0.55, j));
        m.positionNode = positionLocal.add(vec3(0, bob, 0));
        const im = new THREE.InstancedMesh(g, m, people.length);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
        people.forEach((p, k) => { q.setFromAxisAngle(Y, p[3]); m4.compose(v.set(p[0], p[1], p[2]), q, s.setScalar(p[4])); im.setMatrixAt(k, m4); if (colored) im.setColorAt(k, c.set(jackets[k % jackets.length])); });
        im.castShadow = true; im.computeBoundingSphere(); this.group.add(im); this.crowdMeshes.push(im);
      };
      mk(body, true); mk(rest, false);
      this.crowdData = { people, figures: () => jackets.map(j => ({ geo: mergeGeometries([paint(body.clone(), j), rest]) })) };
    }
  }

  // ---------- interstate traffic: oncoming lanes and the player's own lanes ----------
  buildTraffic(rng) {
    const hw = this.hw, L = this.S[this.n - 1], models = trafficModels();
    const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.25 });
    mat.emissiveNode = attribute('aGlow', 'vec3').mul(this.nightU);
    const PAL = ['#b11a1a', '#1d3f8a', '#f2f2f2', '#1b1b1b', '#8b8f95', '#c9c9c9', '#2c6b3a', '#d8b23a', '#6b1d3a', '#3a5f8a', '#efefef', '#5a5f66'];
    const TRUCK = ['#ffffff', '#ffffff', '#e8e8e8', '#b8bcc2', '#1d3f8a', '#b11a1a'];
    // who drives where: oncoming traffic spreads over the whole run; same-direction traffic starts ahead of the start line
    const opp = -(2 * hw + this.loc.dual);
    const plan = [];
    const add = (kind, count, dir) => { for (let k = 0; k < count; k++) plan.push({ kind, dir }); };
    const km = L / 1000;
    add('sedan', Math.round(km * 2.2), -1); add('suv', Math.round(km * 1.2), -1); add('pickup', Math.round(km * 0.7), -1); add('semi', Math.round(km * 1.1), -1);
    add('sedan', Math.round(km * 1.6), 1); add('suv', Math.round(km * 0.9), 1); add('pickup', Math.round(km * 0.5), 1); add('semi', Math.round(km * 0.9), 1);
    const meshes = {}, counts = {};
    for (const p of plan) counts[p.kind] = (counts[p.kind] || 0) + 1;
    for (const [kind, n] of Object.entries(counts)) {
      const im = new THREE.InstancedMesh(models[kind].geo, mat, n); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true;
      meshes[kind] = { im, next: 0 }; this.group.add(im);
    }
    const fleet = [], c = new THREE.Color();
    for (const p of plan) {
      const M = models[p.kind], slot = meshes[p.kind], k = slot.next++;
      slot.im.setColorAt(k, c.set(M.truck ? TRUCK[(rng() * TRUCK.length) | 0] : PAL[(rng() * PAL.length) | 0]));
      const slowLane = M.truck || rng() < 0.55;
      // lanes: each carriageway has a slow (outer) and a fast (median-side) lane
      const lat = p.dir > 0 ? (slowLane ? 1.85 : -1.85) : opp + (slowLane ? -1.85 : 1.85);
      const v = M.truck ? 23 + rng() * 4 : slowLane ? 26 + rng() * 4 : 30 + rng() * 5;
      const s = p.dir > 0 ? this.startS + 300 + rng() * (L - this.startS - 400) : rng() * L;
      fleet.push({ im: slot.im, k, kind: p.kind, dir: p.dir, lat, v, cur: v, s, r: M.r, rad: M.rad, truck: !!M.truck, x: 0, z: 0, h: 0, color: c.clone() });
    }
    this.traffic = { fleet, L, meshes, models, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1), Y: new THREE.Vector3(0, 1, 0) };
    this.updateTraffic(0, this.startS, 0, 0, this.X[this.startIdx], this.Z[this.startIdx]);
  }

  // ps, plat, pv: the player's distance along the run, lateral offset and speed
  updateTraffic(dt, ps = 0, plat = 0, pv = 0, px = 0, pz = 0) {
    const T = this.traffic; if (!T) return;
    // keep a safe gap to whatever is ahead in the same lane, including the player
    const lanes = new Map();
    for (const v of T.fleet) { const key = v.dir + ':' + v.lat; let a = lanes.get(key); if (!a) lanes.set(key, a = []); a.push(v); }
    for (const a of lanes.values()) {
      a.sort((p, q) => (q.s - p.s) * p.dir); // leader first in its own direction of travel
      for (let i = 0; i < a.length; i++) {
        const v = a[i]; let cap = v.v;
        if (i > 0) { const gap = (a[i - 1].s - v.s) * v.dir - (v.truck || a[i - 1].truck ? 17 : 7); if (gap < 30) cap = Math.min(cap, a[i - 1].cur + (gap - 12) * 0.4); }
        if (v.dir > 0 && Math.abs(plat - v.lat) < 2.4) { const gap = ps - v.s - (v.truck ? 11 : 4); if (gap > -2 && gap < 45) cap = Math.min(cap, Math.max(0, pv) + (gap - 10) * 0.5); }
        v.cur += (Math.max(0, cap) - v.cur) * Math.min(1, dt * 2.5);
      }
    }
    const slots = new Map();
    for (const v of T.fleet) {
      v.s += v.dir * v.cur * dt;
      if (v.dir < 0 && v.s < 2) v.s += T.L - 4;
      if (v.dir > 0 && v.s > T.L - 25) { // leave at the end, come back somewhere ahead of the player (or well behind)
        const ahead = ps + 500 + Math.random() * 2500;
        v.s = ahead < T.L - 60 ? ahead : Math.max(this.startS + 50, ps - 400 - Math.random() * 1500); v.cur = v.v;
      }
      const f = v.s / DS, i = Math.min(this.n - 2, Math.max(0, f | 0)), t = f - i;
      const h = this.HD[i] + (this.HD[i + 1] - this.HD[i]) * t;
      v.x = lerp(this.X[i], this.X[i + 1], t) - Math.cos(h) * v.lat; v.z = lerp(this.Z[i], this.Z[i + 1], t) + Math.sin(h) * v.lat;
      v.h = v.dir > 0 ? h : h + Math.PI;
      if ((v.x - px) ** 2 + (v.z - pz) ** 2 > 1100 * 1100) continue; // far away: not drawn this frame
      T.q.setFromAxisAngle(T.Y, v.h);
      T.m4.compose(T.p.set(v.x, lerp(this.Y[i], this.Y[i + 1], t) + 0.03, v.z), T.q, T.one);
      const n = slots.get(v.im) || 0; slots.set(v.im, n + 1);
      v.im.setMatrixAt(n, T.m4); v.im.setColorAt(n, v.color);
      const pic = T.pics && T.pics[v.kind];
      if (pic) { const { A, B } = pic.userData; A.setXYZW(n, T.p.x, T.p.y, T.p.z, 1); B.setXYZW(n, v.h, v.color.r, v.color.g, v.color.b); }
    }
    for (const im of new Set(T.fleet.map(v => v.im))) {
      im.count = slots.get(im) || 0;
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    if (T.pics) for (const [kind, pic] of Object.entries(T.pics)) { pic.geometry.instanceCount = slots.get(T.meshes[kind].im) || 0; pic.visible = pic.geometry.instanceCount > 0 && this.art === '2d'; pic.userData.A.needsUpdate = pic.userData.B.needsUpdate = true; }
  }

  // the player bounces off traffic; returns impact speed
  trafficHit(car) {
    const T = this.traffic; if (!T) return 0;
    let impact = 0;
    for (const v of T.fleet) {
      const dx0 = car.pos.x - v.x, dz0 = car.pos.z - v.z;
      if (dx0 * dx0 + dz0 * dz0 > 225) continue;
      for (const off of v.r) {
        const cx = v.x + Math.sin(v.h) * off, cz = v.z + Math.cos(v.h) * off, rr = v.rad + Math.min(1.3, car.dims.W * 0.6);
        const dx = car.pos.x - cx, dz = car.pos.z - cz, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-6) {
          const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
          car.pos.x += nx * (rr - d); car.pos.z += nz * (rr - d);
          const ovx = Math.sin(v.h) * v.cur, ovz = Math.cos(v.h) * v.cur;
          const rel = (car.vel.x - ovx) * nx + (car.vel.z - ovz) * nz;
          if (rel < 0) { car.vel.x -= nx * rel * 1.4; car.vel.z -= nz * rel * 1.4; car.ang.y += (Math.random() - 0.5) * rel * 0.12; impact = Math.max(impact, -rel); }
        }
      }
    }
    return impact;
  }

  // ---------- GPU grass field that wraps around the camera ----------
  buildGrass() {
    this.grass = null;
    const gq = this.Q.grass, gd = this.loc.grass.density || 0;
    if (!gq || gd <= 0) return;
    const T = this.T, { nx, nz, H, D } = T, hw = this.hw;
    const data = new Float32Array(nx * nz * 4), nG = makeNoise(this.seed * 13 + 2);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = T.x0 + i * T.cs, z = T.z0 + j * T.cs;
      const ny = this.terrainN[k * 3 + 1];
      let dens = gd * clamp(fbm(nG, x / 70, z / 70, 3) * 0.8 + 0.7, 0, 1) * smooth(0.78, 0.92, ny);
      const g0 = this.loc.dual ? 3 * hw + this.loc.dual + 2 : hw + 1.6;
      if (D[k] < g0) dens = 0; else dens *= smooth(g0, g0 + 1.9, D[k]);
      if (H[k] < this.wl + 0.4) dens = 0;
      if (this.loc.snowLine != null && H[k] > this.loc.snowLine) dens = 0;
      data[k * 4] = H[k]; data[k * 4 + 1] = D[k]; data[k * 4 + 2] = dens;
    }
    const tex = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
    // tuft: 3 tapered blades
    const pos = [], idx = [];
    for (let b = 0; b < 3; b++) {
      const a = b * Math.PI / 3 + 0.3, ca = Math.cos(a), sa = Math.sin(a), w = 0.05, base = pos.length / 3;
      const ox = (b - 1) * 0.06;
      const pts = [[-w, 0], [w, 0], [-w * 0.6, 0.5], [w * 0.6, 0.5], [0, 1]];
      for (const [px, py] of pts) pos.push(px * ca + ox, py, px * sa);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const N = gq, side = Math.ceil(Math.sqrt(N)), F = this.Q.field, off = new Float32Array(side * side * 3), r = mulberry32(this.seed + 77);
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const k = j * side + i; off[k * 3] = (i + r()) / side * F; off[k * 3 + 1] = (j + r()) / side * F; off[k * 3 + 2] = r(); }
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3));
    g.instanceCount = side * side;
    const offAttr = new THREE.InstancedBufferAttribute(off, 3);
    g.setAttribute('aOff', offAttr);
    const nrm = new Float32Array(pos.length); for (let k = 1; k < nrm.length; k += 3) nrm[k] = 1;
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    this.grassCam = uniform(new THREE.Vector3());
    // the car pushes the grass aside as it drives through, and a low helicopter's rotor wash flattens it: (x, z, strength)
    this.grassCar = uniform(new THREE.Vector3(0, 0, 0)); this.grassWash = uniform(new THREE.Vector3(0, 0, 0));
    const o = instancedBufferAttribute(offAttr), Fd = float(F), t = this.timeN;
    const camXZ = vec2(this.grassCam.x, this.grassCam.z);
    // each tuft has a fixed spot in a tile that wraps around the camera
    const w = camXZ.add(mod(o.xy.sub(camXZ).add(Fd.mul(0.5)), Fd).sub(Fd.mul(0.5)));
    const gg = w.sub(vec2(T.x0, T.z0)).div(T.cs), gi = floor(gg), f = gg.sub(gi);
    const a0 = ivec2(tclamp(gi, vec2(0, 0), vec2(nx - 2, nz - 2)));
    const L = (x, y) => textureLoad(tex, a0.add(ivec2(x, y)));
    const m = mix(mix(L(0, 0), L(1, 0), f.x), mix(L(0, 1), L(1, 1), f.x), f.y);
    const dist = length(w.sub(camXZ));
    const fade = float(1).sub(smoothstep(Fd.mul(0.3), Fd.mul(0.5), dist));
    const rnd = o.z;
    const keep = step(rnd, m.z).mul(step(0.02, fade));
    const hgt = fract(rnd.mul(7.13)).mul(0.62).add(0.32).mul(fade).mul(keep);
    const ang = rnd.mul(81.7), c = cos(ang), sn = sin(ang), p = positionGeometry;
    const wid = fract(rnd.mul(3.7)).mul(0.8).add(0.7);
    const wv = sin(t.mul(1.9).add(w.x.mul(0.23)).add(w.y.mul(0.11))).mul(0.6).add(sin(t.mul(0.7).add(w.x.mul(0.05)).sub(w.y.mul(0.04))).mul(0.4));
    const bend = p.y.mul(p.y).mul(hgt);
    const dc = w.sub(vec2(this.grassCar.x, this.grassCar.y)), kc = max(float(0), float(1).sub(length(dc).div(2.4))).mul(this.grassCar.z), pc = normalize(dc.add(vec2(0.001, 0))).mul(kc).mul(0.7);
    const dw = w.sub(vec2(this.grassWash.x, this.grassWash.y)), kw = max(float(0), float(1).sub(length(dw).div(16))).mul(this.grassWash.z), pw = normalize(dw.add(vec2(0.001, 0))).mul(kw).mul(0.9);
    const flat = float(1).sub(max(kc, kw).mul(0.55));
    const lp = vec3(
      c.mul(p.x).sub(sn.mul(p.z)).mul(wid).add(wv.mul(0.22).add(pc.x).add(pw.x).mul(bend)),
      p.y.mul(hgt).mul(flat),
      sn.mul(p.x).add(c.mul(p.z)).mul(wid).add(wv.mul(0.1).add(pc.y).add(pw.y).mul(bend)));
    // unlit material with its own cheap lighting: no per-blade shadow lookups
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    mat.positionNode = vec3(w.x, m.x.sub(0.04), w.y).add(lp);
    const gcol = mix(vec3(col(this.loc.grass.base)), vec3(col(this.loc.grass.tip)), p.y).mul(fract(rnd.mul(11.7)).mul(0.44).add(0.78));
    const toBlade = normalize(vec3(w.x, m.x, w.y).sub(cameraPosition)), back = max(float(0), dot(toBlade, this.grassLight)).pow(3);
    mat.colorNode = gcol.mul(this.grassAmbC.add(this.grassSun.mul(p.y.mul(0.55).add(0.45).add(back.mul(p.y).mul(1.6)))));
    mat.userData.extra = [tex];
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false;
    this.grass = mesh; this.group.add(mesh);
  }

  update(t, cam) {
    this.timeN.value = t;
    if (this.grass) this.grassCam.value.copy(cam.position);
    if (this.water && this.water.material.normalMap) { const o = this.water.material.normalMap.offset; o.x = t * 0.004; o.y = t * 0.0025; }
  }
}

// ---------- procedural textures ----------
function tileNoise(n, x, y, W, H, sc, oct) {
  const fx = x / W, fy = y / H;
  const a = fbm(n, x * sc, y * sc, oct), b = fbm(n, (x - W) * sc, y * sc, oct), c = fbm(n, x * sc, (y - H) * sc, oct), d = fbm(n, (x - W) * sc, (y - H) * sc, oct);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

function normalFromHeight(hgt, W, H, strength, wrapX) {
  const cv = makeCanvas(W, H), ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xl = wrapX ? (x - 1 + W) % W : Math.max(0, x - 1), xr = wrapX ? (x + 1) % W : Math.min(W - 1, x + 1);
    const yu = (y - 1 + H) % H, yd = (y + 1) % H;
    const dx = (hgt[y * W + xr] - hgt[y * W + xl]) * strength, dy = (hgt[yd * W + x] - hgt[yu * W + x]) * strength;
    const l = Math.hypot(dx, dy, 1), k = (y * W + x) * 4;
    img.data[k] = (-dx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = wrapX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeDetailTextures(seed, loc) {
  const W = 256, n = makeNoise(seed + 1234), hgt = new Float32Array(W * W);
  const cv = makeCanvas(W, W), ctx = cv.getContext('2d'), img = ctx.createImageData(W, W);
  const snow = loc.surface === 'snow';
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const a = tileNoise(n, x, y, W, W, 0.035, 3), b = tileNoise(n, x + 91, y + 37, W, W, 0.16, 2);
    const h = a * 0.6 + b * 0.4; hgt[y * W + x] = h;
    const v = snow ? 0.9 + h * 0.06 : 0.72 + h * 0.2 + b * 0.06;
    const k = (y * W + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = clamp(v, 0, 1) * 255; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const normal = normalFromHeight(hgt, W, W, snow ? 2 : 5, true);
  return { map, normal };
}

function makeWaterNormal(seed) {
  const W = 256, n = makeNoise(seed + 777), hgt = new Float32Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) hgt[y * W + x] = tileNoise(n, x, y, W, W, 0.05, 3);
  return normalFromHeight(hgt, W, W, 6, true);
}

function makeRoadTextures(loc, seed) {
  const W = 256, H = 1024, n = makeNoise(seed + 4321), r = mulberry32(seed + 99);
  const base = hexRgb(loc.road.base), dark = hexRgb(loc.road.dark), light = hexRgb(loc.road.light);
  const surf = loc.surface, hgt = new Float32Array(W * H), rough = new Float32Array(W * H);
  const cv = makeCanvas(W, H), ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W;
    const big = tileNoise(n, x * 1.0, y, W * 1.0, H, 0.012, 3);
    const fine = n(x * 0.9, y * 0.9) * 0.5 + n(x * 2.3 + 11, y * 2.3) * 0.5;
    const rut = Math.exp(-(((u - 0.27) / 0.07) ** 2)) + Math.exp(-(((u - 0.73) / 0.07) ** 2));
    const edge = smooth(0.1, 0.0, u) + smooth(0.9, 1.0, u);
    let c, h = 0, ro = 0.9;
    if (surf === 'tarmac') {
      c = mix3(base, dark, clamp(0.35 + big * 0.5 + rut * 0.25, 0, 1));
      c = mix3(c, light, clamp(fine * 0.6 - 0.05, 0, 0.5));
      h = fine * 0.5 + big * 0.2; ro = 0.82 - rut * 0.12;
      if (loc.road.lines === 'interstate') {
        const yel = u > 0.03 && u < 0.045, wht = u > 0.955 && u < 0.97, dash = u > 0.492 && u < 0.508 && ((y / H * 4) % 1) < 0.27;
        if (yel) { c = mix3(c, [226, 178, 40], 0.92); ro = 0.6; h += 0.2; }
        else if (wht || dash) { c = mix3(c, [236, 236, 230], 0.92); ro = 0.6; h += 0.2; }
      } else if (loc.road.lines) {
        const line = (u > 0.035 && u < 0.06) || (u > 0.94 && u < 0.965);
        const center = loc.road.lines === 'center' && u > 0.49 && u < 0.51 && ((y / H * 6) % 1) < 0.5;
        if ((line && n(x * 0.3, y * 0.05) > -0.7) || center) { c = mix3(c, [232, 232, 226], 0.92); ro = 0.6; h += 0.2; }
      }
    } else if (surf === 'snow') {
      const ice = clamp(rut * 1.1 + big * 0.3, 0, 1);
      c = mix3(base, dark, ice * 0.55);
      c = mix3(c, light, clamp(fine * 0.4 + (1 - rut) * 0.3, 0, 0.6));
      h = fine * 0.3 * (1 - ice) + (1 - rut) * 0.4; ro = 0.62 - ice * 0.38;
    } else {
      const loose = clamp(1 - rut * 0.9 + big * 0.4 + edge * 0.6, 0, 1);
      c = mix3(dark, base, clamp(0.45 + loose * 0.45 + big * 0.3, 0, 1));
      c = mix3(c, light, clamp(fine * 0.5 * loose, 0, 0.6));
      h = fine * 0.6 * loose + loose * 0.3; ro = 0.95 - rut * 0.12;
      if (loc.wet) { ro -= rut * 0.35; c = mix3(c, dark, rut * 0.3); }
    }
    c = mix3(c, dark, edge * 0.3);
    const k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    hgt[y * W + x] = h; rough[y * W + x] = ro;
  }
  // stones
  if (surf !== 'tarmac') {
    const count = surf === 'snow' ? 600 : 2600;
    for (let s = 0; s < count; s++) {
      const cx = r() * W, cy = r() * H, rad = 0.8 + r() * (surf === 'snow' ? 1.2 : 2.4), u = cx / W;
      const rutW = Math.exp(-(((u - 0.27) / 0.08) ** 2)) + Math.exp(-(((u - 0.73) / 0.08) ** 2));
      if (r() < rutW * 0.7) continue;
      const tone = r() < 0.5 ? light : dark, a = 0.5 + r() * 0.5;
      for (let yy = Math.floor(cy - rad); yy <= cy + rad; yy++) for (let xx = Math.floor(cx - rad); xx <= cx + rad; xx++) {
        if (xx < 0 || xx >= W) continue;
        const dd = Math.hypot(xx - cx, yy - cy) / rad; if (dd > 1) continue;
        const y2 = (yy + H) % H, k = (y2 * W + xx) * 4, f = a * (1 - dd * dd);
        d[k] = lerp(d[k], tone[0], f); d[k + 1] = lerp(d[k + 1], tone[1], f); d[k + 2] = lerp(d[k + 2], tone[2], f);
        hgt[y2 * W + xx] += f * 1.4;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.ClampToEdgeWrapping; map.wrapT = THREE.RepeatWrapping;
  const normal = normalFromHeight(hgt, W, H, surf === 'tarmac' ? 3 : 6, false);
  const rc = makeCanvas(W, H), rctx = rc.getContext('2d'), rimg = rctx.createImageData(W, H);
  for (let k = 0; k < W * H; k++) { const v = clamp(rough[k], 0.05, 1) * 255; rimg.data[k * 4] = rimg.data[k * 4 + 1] = rimg.data[k * 4 + 2] = v; rimg.data[k * 4 + 3] = 255; }
  rctx.putImageData(rimg, 0, 0);
  const roughT = new THREE.CanvasTexture(rc); roughT.wrapS = THREE.ClampToEdgeWrapping; roughT.wrapT = THREE.RepeatWrapping;
  // loose surfaces mirror past the road's edge, so the soft verge shows gravel or snow instead of one stretched pixel
  if (surf !== 'tarmac') map.wrapS = normal.wrapS = roughT.wrapS = THREE.MirroredRepeatWrapping;
  return { map, normal, rough: roughT };
}

// ---------- vegetation geometry ----------
function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }

function colorize(g, c, opt = {}) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, a = new Float32Array(p.count * 3), base = col(c), w = col('#f4f7fa'), t = new THREE.Color();
  if (opt.jitter) for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    p.setXYZ(k, x + (hash3(x, y, z) - 0.5) * opt.jitter, y + (hash3(y, z, x) - 0.5) * opt.jitter, z + (hash3(z, x, y) - 0.5) * opt.jitter);
  }
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let k = 0; k < p.count; k++) {
    t.copy(base).multiplyScalar(0.85 + hash3(p.getX(k), p.getY(k), p.getZ(k)) * 0.3);
    if (opt.dark) t.multiplyScalar(lerp(0.65, 1.1, clamp(p.getY(k) / opt.dark, 0, 1)));
    if (opt.snow && nrm.getY(k) > 0.25) t.lerp(w, 0.85);
    a[k * 3] = t.r; a[k * 3 + 1] = t.g; a[k * 3 + 2] = t.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const sw = new Float32Array(p.count);
  for (let k = 0; k < p.count; k++) { const h = Math.max(p.getY(k) - 1.2, 0); sw[k] = h * h * 0.012; }
  g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function treeGeo(kind, snowy) {
  const parts = [];
  const trunk = (h, r0, r1, c) => { const g = new THREE.CylinderGeometry(r1, r0, h, 6); g.translate(0, h / 2, 0); parts.push(colorize(g, c)); };
  const cone = (r, h, y, c, seg = 8) => { const g = new THREE.ConeGeometry(r, h, seg, 1); g.translate(0, y + h / 2, 0); parts.push(colorize(g, c, { jitter: r * 0.25, dark: y + h, snow: snowy })); };
  const blob = (r, x, y, z, c, sy = 1) => { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, sy, 1); g.translate(x, y, z); parts.push(colorize(g, c, { jitter: r * 0.35, dark: y + r, snow: snowy })); };
  let r = 0.3;
  switch (kind) {
    case 'pine': trunk(5, 0.2, 0.1, '#4a3726'); for (let k = 0; k < 4; k++) cone(2.1 - k * 0.42, 3.0 - k * 0.3, 2.0 + k * 1.75, '#24421f'); r = 0.3; break;
    case 'spruce': trunk(3, 0.22, 0.12, '#3d2d20'); for (let k = 0; k < 6; k++) cone(1.9 - k * 0.27, 2.6 - k * 0.15, 0.9 + k * 1.45, '#1b3420', 9); r = 0.32; break;
    case 'cedar': trunk(7, 0.28, 0.14, '#4d3424'); for (let k = 0; k < 5; k++) cone(1.6 - k * 0.22, 3.2 - k * 0.3, 3.6 + k * 1.9, '#27482a', 9); r = 0.35; break;
    case 'birch': trunk(7.5, 0.14, 0.07, '#ded9cf'); blob(1.5, 0.2, 6.2, 0, '#6f9038'); blob(1.2, -0.6, 7.3, 0.3, '#7d9a40'); blob(1.1, 0.5, 5.3, -0.5, '#678a34'); r = 0.22; break;
    case 'oak': trunk(3.6, 0.32, 0.2, '#4a3a2a'); blob(2.3, 0, 5.2, 0, '#3f6a2a'); blob(1.8, 1.4, 4.6, 0.6, '#47722e'); blob(1.7, -1.3, 4.8, -0.5, '#3a6227'); blob(1.5, 0.2, 6.4, -0.9, '#4b7630'); r = 0.4; break;
    case 'acacia': { trunk(3.2, 0.22, 0.12, '#4b3826'); const b = new THREE.CylinderGeometry(0.06, 0.1, 1.8, 5); b.rotateZ(0.7); b.translate(0.6, 3.4, 0); parts.push(colorize(b, '#4b3826')); blob(3.6, 0.3, 4.4, 0, '#5d6b2c', 0.28); blob(2.4, -1.6, 4.0, 1.0, '#66752f', 0.3); r = 0.3; break; }
    case 'olive': trunk(1.7, 0.3, 0.18, '#5b4b3a'); blob(1.4, 0, 2.6, 0, '#6d7a4a'); blob(1.1, 0.9, 2.2, 0.4, '#77845a'); blob(1.0, -0.8, 2.4, -0.3, '#66734a'); r = 0.35; break;
    case 'eucalyptus': trunk(9, 0.26, 0.12, '#c4b49a'); blob(1.8, 0.4, 8.6, 0, '#5f7a4a', 1.5); blob(1.4, -0.9, 7.2, 0.5, '#6a8352', 1.4); blob(1.3, 0.8, 10.2, -0.4, '#58714a', 1.3); r = 0.3; break;
    case 'bush': blob(1.0, 0, 0.6, 0, '#4a5a2a', 0.8); blob(0.8, 0.8, 0.5, 0.3, '#55652f', 0.8); blob(0.7, -0.6, 0.45, -0.4, '#43532a', 0.8); r = 0; break;
  }
  return { geo: mergeGeometries(parts), r };
}

function rockGeo(loc) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  return { geo: colorize(g, loc.col.rock, { jitter: 0.45, snow: loc.surface === 'snow' }), r: 0 };
}
