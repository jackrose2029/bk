// WebGPU compute: builds the stage heightfield and road-distance field on the GPU.
// The same maths as World.genTerrain's JavaScript loop, run as one thread per terrain vertex.
// Returns null whenever WebGPU is missing or fails, so the caller falls back to JavaScript.

export async function initGPU() {
  try {
    if (!navigator.gpu) return null;
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return null;
    const device = await adapter.requestDevice();
    const gpu = { device, ok: true, name: adapter.info?.description || [adapter.info?.vendor, adapter.info?.architecture].filter(Boolean).join(' ') || 'GPU' };
    device.lost.then(() => { gpu.ok = false; });
    device.addEventListener?.('uncapturederror', e => { console.warn('WebGPU error', e.error?.message); });
    gpu.pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code: WGSL }), entryPoint: 'main' } });
    return gpu;
  } catch (e) { return null; }
}

const WGSL = /* wgsl */`
struct P {
  x0: f32, z0: f32, cs: f32, nx: f32,
  nz: f32, amp: f32, sc: f32, ra: f32,
  detail: f32, hw: f32, wFlat: f32, blendW: f32,
  snowB: f32, EB: f32, x1: f32, z1: f32,
  gx0: f32, gz0: f32, gnx: f32, gnz: f32,
  rc: f32, nRoad: f32, pad0: f32, pad1: f32,
};
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> perm: array<u32>;      // 3 tables x 512
@group(0) @binding(2) var<storage, read> road: array<f32>;      // x, z, y, bank, heading per sample
@group(0) @binding(3) var<storage, read> cellStart: array<u32>; // CSR grid of road samples
@group(0) @binding(4) var<storage, read> cellIdx: array<u32>;
@group(0) @binding(5) var<storage, read_write> outHD: array<f32>; // height, distance per vertex

var<private> GX: array<f32, 8> = array<f32, 8>(1.0, -1.0, 1.0, -1.0, 1.0, -1.0, 0.0, 0.0);
var<private> GY: array<f32, 8> = array<f32, 8>(1.0, 1.0, -1.0, -1.0, 0.0, 0.0, 1.0, -1.0);

fn pm(t: u32, i: i32) -> i32 { return i32(perm[t * 512u + u32(i & 511)]); }

fn snoise(t: u32, x: f32, y: f32) -> f32 {
  let F2 = 0.3660254037844386; let G2 = 0.21132486540518713;
  let s = (x + y) * F2;
  let i = floor(x + s); let j = floor(y + s);
  let tt = (i + j) * G2;
  let x0 = x - (i - tt); let y0 = y - (j - tt);
  var i1 = 0; var j1 = 1;
  if (x0 > y0) { i1 = 1; j1 = 0; }
  let x1 = x0 - f32(i1) + G2; let y1 = y0 - f32(j1) + G2;
  let x2 = x0 - 1.0 + 2.0 * G2; let y2 = y0 - 1.0 + 2.0 * G2;
  let ii = i32(i) & 255; let jj = i32(j) & 255;
  var n = 0.0;
  var t0 = 0.5 - x0 * x0 - y0 * y0;
  if (t0 > 0.0) { let g = pm(t, ii + pm(t, jj)) & 7; t0 = t0 * t0; n += t0 * t0 * (GX[g] * x0 + GY[g] * y0); }
  var t1 = 0.5 - x1 * x1 - y1 * y1;
  if (t1 > 0.0) { let g = pm(t, ii + i1 + pm(t, jj + j1)) & 7; t1 = t1 * t1; n += t1 * t1 * (GX[g] * x1 + GY[g] * y1); }
  var t2 = 0.5 - x2 * x2 - y2 * y2;
  if (t2 > 0.0) { let g = pm(t, ii + 1 + pm(t, jj + 1)) & 7; t2 = t2 * t2; n += t2 * t2 * (GX[g] * x2 + GY[g] * y2); }
  return 70.0 * n;
}

fn fbm(t: u32, x: f32, y: f32, oct: i32) -> f32 {
  var a = 1.0; var f = 1.0; var s = 0.0; var norm = 0.0;
  for (var o = 0; o < oct; o++) {
    let fo = f32(o);
    s += a * snoise(t, x * f + fo * 17.3, y * f - fo * 11.1); norm += a; a *= 0.5; f *= 2.0;
  }
  return s / norm;
}

fn ridge(t: u32, x: f32, y: f32, oct: i32) -> f32 {
  var a = 1.0; var f = 1.0; var s = 0.0; var norm = 0.0;
  for (var o = 0; o < oct; o++) {
    let fo = f32(o);
    var v = 1.0 - abs(snoise(t, x * f + fo * 7.7, y * f + fo * 3.1)); v = v * v;
    s += a * v; norm += a; a *= 0.5; f *= 2.1;
  }
  return s / norm;
}

fn sstep(e0: f32, e1: f32, x: f32) -> f32 { let t = clamp((x - e0) / (e1 - e0), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

fn rd(i: i32, k: i32) -> f32 { return road[u32(i * 5 + k)]; }

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = u32(p.nx); let nz = u32(p.nz);
  let id = gid.x;
  if (id >= nx * nz) { return; }
  let ix = id % nx; let jz = id / nx;
  let x = p.x0 + f32(ix) * p.cs; let z = p.z0 + f32(jz) * p.cs;
  // natural terrain
  let sc = p.sc;
  var h = p.amp * fbm(0u, x / sc, z / sc, 5) + p.ra * ridge(1u, x / (sc * 1.6), z / (sc * 1.6), 4) + p.detail * fbm(2u, x / 55.0, z / 55.0, 3);
  let e = min(min(x - p.x0, p.x1 - x), min(z - p.z0, p.z1 - z));
  if (e < p.EB) {
    let lo = p.amp * fbm(0u, x / sc, z / sc, 2) + p.ra * ridge(1u, x / (sc * 1.6), z / (sc * 1.6), 2);
    h = mix(lo, h, sstep(0.0, p.EB, e));
  }
  // nearest road sample from the 3x3 neighbouring cells
  let cx = i32(floor((x - p.gx0) / p.rc)); let cz = i32(floor((z - p.gz0) / p.rc));
  let gnx = i32(p.gnx); let gnz = i32(p.gnz); let nRoad = i32(p.nRoad);
  var best = 1e18; var bi = -1;
  for (var a = -1; a <= 1; a++) {
    for (var b = -1; b <= 1; b++) {
      let gx = cx + a; let gz = cz + b;
      if (gx < 0 || gz < 0 || gx >= gnx || gz >= gnz) { continue; }
      let c = u32(gz * gnx + gx);
      for (var k = cellStart[c]; k < cellStart[c + 1u]; k++) {
        let i = i32(cellIdx[k]);
        let dx = x - rd(i, 0); let dz = z - rd(i, 1);
        let d = dx * dx + dz * dz;
        if (d < best) { best = d; bi = i; }
      }
    }
  }
  var dist = 1e9;
  if (bi >= 0) {
    var bd = 1e18; var bs = bi; var bt = 0.0;
    for (var s = bi - 1; s <= bi; s++) {
      if (s < 0 || s >= nRoad - 1) { continue; }
      let ax = rd(s, 0); let az = rd(s, 1);
      let ex = rd(s + 1, 0) - ax; let ez = rd(s + 1, 1) - az;
      let t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0.0, 1.0);
      let px = ax + ex * t; let pz = az + ez * t;
      let d = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d < bd) { bd = d; bs = s; bt = t; }
    }
    let s1 = min(bs + 1, nRoad - 1);
    let hd = rd(bs, 4);
    let px = mix(rd(bs, 0), rd(s1, 0), bt); let pz = mix(rd(bs, 1), rd(s1, 1), bt);
    let lat = (x - px) * -cos(hd) + (z - pz) * sin(hd);
    let qy = mix(rd(bs, 2), rd(s1, 2), bt) + lat * mix(rd(bs, 3), rd(s1, 3), bt);
    dist = sqrt(bd);
    let hw = p.hw;
    if (dist < p.wFlat) {
      var hh = qy;
      if (p.snowB > 0.0) { hh += p.snowB * sin(3.14159265 * clamp((dist - (hw + 0.6)) / 3.6, 0.0, 1.0)); }
      else if (dist > hw + 0.4) { hh -= 0.18 * sstep(hw + 0.4, p.wFlat, dist); }
      h = hh;
    } else if (dist < p.wFlat + p.blendW) {
      var base = qy;
      if (p.snowB <= 0.0) { base = qy - 0.18; }
      h = mix(base, h, sstep(0.0, 1.0, (dist - p.wFlat) / p.blendW));
    }
  }
  outHD[id * 2u] = h;
  outHD[id * 2u + 1u] = dist;
}
`;

// Runs the compute pass. W is the World (route arrays, noises, location); T is the grid description.
export async function gpuHeightfield(gpu, W, T, params) {
  if (!gpu || !gpu.ok) return null;
  const { device, pipeline } = gpu;
  const N = T.nx * T.nz;
  // road samples
  const n = W.n, road = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { road[i * 5] = W.X[i]; road[i * 5 + 1] = W.Z[i]; road[i * 5 + 2] = W.Y[i]; road[i * 5 + 3] = W.B[i]; road[i * 5 + 4] = W.HD[i]; }
  // CSR grid of road samples over the terrain bounds
  const rc = 36, gnx = Math.ceil((T.x1 - T.x0) / rc) + 1, gnz = Math.ceil((T.z1 - T.z0) / rc) + 1;
  const counts = new Uint32Array(gnx * gnz + 1);
  const cellOf = i => Math.floor((W.Z[i] - T.z0) / rc) * gnx + Math.floor((W.X[i] - T.x0) / rc);
  for (let i = 0; i < n; i++) counts[cellOf(i) + 1]++;
  for (let c = 1; c <= gnx * gnz; c++) counts[c] += counts[c - 1];
  const fill = counts.slice(), idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) idx[fill[cellOf(i)]++] = i;
  const perm = new Uint32Array(512 * 3);
  W.noisePerms.forEach((pp, t) => perm.set(pp, t * 512));
  const u = new Float32Array(24);
  u.set([T.x0, T.z0, T.cs, T.nx, T.nz, params.amp, params.sc, params.ra, params.detail, params.hw, params.wFlat, params.blendW,
    params.snowB, params.EB, T.x1, T.z1, T.x0, T.z0, gnx, gnz, rc, n, 0, 0]);
  const mk = (data, usage) => { const b = device.createBuffer({ size: Math.max(16, Math.ceil(data.byteLength / 4) * 4), usage: usage | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(b, 0, data); return b; };
  const S = GPUBufferUsage.STORAGE;
  const bufs = [mk(u, GPUBufferUsage.UNIFORM), mk(perm, S), mk(road, S), mk(counts, S), mk(idx, S)];
  const out = device.createBuffer({ size: N * 8, usage: S | GPUBufferUsage.COPY_SRC });
  const read = device.createBuffer({ size: N * 8, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  try {
    const bg = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [...bufs, out].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    const enc = device.createCommandEncoder();
    const pass = enc.beginComputePass(); pass.setPipeline(pipeline); pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(Math.ceil(N / 64)); pass.end();
    enc.copyBufferToBuffer(out, 0, read, 0, N * 8);
    device.queue.submit([enc.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    const hd = new Float32Array(read.getMappedRange().slice(0));
    read.unmap();
    const H = new Float32Array(N), D = new Float32Array(N);
    for (let k = 0; k < N; k++) { H[k] = hd[k * 2]; D[k] = hd[k * 2 + 1]; }
    return { H, D };
  } catch (e) { console.warn('WebGPU terrain failed, using JavaScript', e); return null; }
  finally { for (const b of [...bufs, out, read]) b.destroy(); }
}
