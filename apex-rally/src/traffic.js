// Highway traffic models: sedan, SUV, pickup and semi truck. Each is one merged geometry with vertex colours
// (paint is white so the instance colour tints it; glass, tyres and trim stay dark) and an aGlow attribute
// for head- and tail-lights that light up at night. Forward is +z, ground is y = 0.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chaikin } from './car.js';

const PAINT = '#ffffff', GLASS = '#1a222b', TRIM = '#141518', TYRE = '#121212', RIM = '#a9aeb4', CHROME = '#d6d9dd';
const HL = [3, 2.8, 2.4], TL = [2.6, 0.12, 0.06];

function finish(g, color, glow) {
  if (g.index) g = g.toNonIndexed();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count, c = new THREE.Color(color), cc = new Float32Array(n * 3), gl = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { cc[k * 3] = c.r; cc[k * 3 + 1] = c.g; cc[k * 3 + 2] = c.b; if (glow) gl.set(glow, k * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(gl, 3));
  return g;
}
function side(pts, L, H, W, bevel, color, { z = 0, y = 0, rounds = 2 } = {}) {
  const shape = new THREE.Shape();
  chaikin(pts, rounds).forEach(([u, v], k) => { const x = (u - 0.5) * L, yy = v * H; k ? shape.lineTo(x, yy) : shape.moveTo(x, yy); });
  const depth = Math.max(0.05, W - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); g.translate(0, y, z); g.computeVertexNormals();
  return finish(g, color);
}
function box(w, h, d, x, y, z, color, glow) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return finish(g, color, glow); }
function wheels(xs, zs, r, w) {
  const out = [];
  for (const x of xs) for (const z of zs) {
    const t = new THREE.CylinderGeometry(r, r, w, 20); t.rotateZ(Math.PI / 2); t.translate(x, r, z); out.push(finish(t, TYRE));
    const h = new THREE.CylinderGeometry(r * 0.6, r * 0.6, w + 0.02, 14); h.rotateZ(Math.PI / 2); h.translate(x, r, z); out.push(finish(h, RIM));
  }
  return out;
}
function lights(W, yF, zF, yR, zR, wF = 0.36, wR = 0.32) {
  return [-1, 1].flatMap(s => [box(wF, 0.13, 0.05, s * W * 0.33, yF, zF, '#ffffff', HL), box(wR, 0.12, 0.05, s * W * 0.34, yR, zR, '#7a0a0a', TL)]);
}
function mirrors(W, y, z) { return [-1, 1].map(s => box(0.16, 0.1, 0.09, s * (W / 2 + 0.07), y, z, TRIM)); }

// 500 small parts per model, kept very low-poly: lug nuts, handles, wipers, plates, markers, flaps, grille bars, badges, rivets
const AMBER = [2.4, 1.3, 0.15];
function details(parts, { L, W, H, wheels: ws, front, rear, rows, plateY, sideY }) {
  const start = parts.length, put = g => parts.push(g);
  const tiny = (w, h, d, x, y, z, c, glow) => put(box(w, h, d, x, y, z, c, glow));
  const rivet = (x, y, z, c = CHROME) => { const g = new THREE.OctahedronGeometry(0.012, 0); g.translate(x, y, z); put(finish(g, c)); };
  for (const [x, z, r, w] of ws) for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; tiny(0.03, 0.022, 0.022, x + Math.sign(x) * (w / 2 + 0.01), r + Math.sin(a) * r * 0.32, z + Math.cos(a) * r * 0.32, CHROME); }
  for (const s of [-1, 1]) {
    for (const z of [L * 0.12, -L * 0.12]) tiny(0.03, 0.03, 0.14, s * (W / 2 + 0.012), sideY, z, CHROME);
    tiny(0.02, 0.04, 0.09, s * (W / 2 + 0.01), sideY - 0.1, front - 0.6, '#c06a10', AMBER);
    tiny(0.02, 0.04, 0.09, s * (W / 2 + 0.01), sideY - 0.1, rear + 0.4, '#7a0a0a', TL);
    tiny(0.5, 0.015, 0.02, s * 0.3, H * 0.62, front - 1.35, TRIM);
    tiny(0.26, 0.32, 0.015, s * (W / 2 - 0.15), 0.25, rear + 0.9, TRIM);
  }
  for (const z of [front + 0.01, rear - 0.01]) { tiny(0.52, 0.12, 0.012, 0, plateY, z, '#eeeeee'); for (let k = 0; k < 4; k++) tiny(0.014, 0.014, 0.016, (k % 2 ? 1 : -1) * 0.22, plateY + (k > 1 ? 0.04 : -0.04), z, CHROME); }
  for (let k = 0; k < 6; k++) tiny(W * 0.42, 0.012, 0.012, 0, plateY + 0.18 + k * 0.03, front + 0.012, CHROME);
  tiny(0.14, 0.05, 0.012, 0, plateY + 0.38, front + 0.014, CHROME); tiny(0.14, 0.05, 0.012, 0, plateY + 0.15, rear - 0.014, CHROME);
  tiny(0.006, 0.4, 0.006, -W * 0.3, H + 0.18, rear * 0.4, TRIM);
  tiny(0.012, 0.15, 0.15, -(W / 2 + 0.008), sideY + 0.12, rear * 0.55, TRIM);
  for (let i = 0; parts.length - start < 500; i++) { const [y, z0, z1] = rows[i % rows.length], s = (i >> 1) % 2 ? 1 : -1, t = ((i * 0.618) % 1); rivet(s * (W / 2 + 0.006), y, z0 + (z1 - z0) * t); }
}

function sedan() {
  const L = 4.7, W = 1.82, H = 1.45, r = 0.33;
  const parts = [
    side([[0, 0.25], [0, 0.5], [0.03, 0.57], [0.25, 0.59], [0.72, 0.59], [0.88, 0.53], [0.99, 0.47], [1, 0.3], [0.98, 0.2], [0.03, 0.2]], L, H, W, 0.09, PAINT),
    side([[0.22, 0.57], [0.33, 0.93], [0.38, 0.97], [0.6, 0.97], [0.73, 0.58]], L, H, W * 0.86, 0.07, GLASS, { rounds: 1 }),
    side([[0.35, 0.95], [0.36, 0.985], [0.58, 0.985], [0.59, 0.95]], L, H, W * 0.84, 0.05, PAINT, { rounds: 0 }),
    box(W * 0.98, 0.14, 0.16, 0, 0.36, L / 2 - 0.05, TRIM), box(W * 0.98, 0.14, 0.16, 0, 0.38, -L / 2 + 0.05, TRIM),
    box(W * 0.4, 0.1, 0.02, 0, 0.55, L / 2 + 0.005, TRIM),
    ...mirrors(W, 0.92, 0.65), ...wheels([-0.79, 0.79], [-1.38, 1.38], r, 0.22), ...lights(W, 0.68, L / 2 - 0.02, 0.78, -L / 2 + 0.02),
  ];
  details(parts, { L, W, H, front: L / 2, rear: -L / 2, plateY: 0.36, sideY: 0.75, wheels: [[-0.79, -1.38, r, 0.22], [0.79, -1.38, r, 0.22], [-0.79, 1.38, r, 0.22], [0.79, 1.38, r, 0.22]], rows: [[0.42, -1.9, 1.9], [0.8, -1.2, 1.4]] });
  return mergeGeometries(parts);
}
function suv() {
  const L = 4.85, W = 1.95, H = 1.78, r = 0.38;
  const parts = [
    side([[0, 0.22], [0, 0.57], [0.02, 0.62], [0.78, 0.62], [0.9, 0.56], [0.99, 0.5], [1, 0.3], [0.98, 0.17], [0.02, 0.17]], L, H, W, 0.1, PAINT),
    side([[0.03, 0.6], [0.06, 0.95], [0.1, 0.985], [0.62, 0.985], [0.77, 0.61]], L, H, W * 0.9, 0.07, GLASS, { rounds: 1 }),
    side([[0.08, 0.965], [0.09, 1.0], [0.63, 1.0], [0.65, 0.965]], L, H, W * 0.88, 0.05, PAINT, { rounds: 0 }),
    ...[-1, 1].map(s => box(0.04, 0.04, L * 0.5, s * W * 0.36, H * 1.02, -0.2, CHROME)),
    box(W * 1.0, 0.18, 0.18, 0, 0.4, L / 2 - 0.05, TRIM), box(W * 1.0, 0.18, 0.18, 0, 0.42, -L / 2 + 0.05, TRIM),
    box(W * 0.5, 0.16, 0.02, 0, 0.72, L / 2 + 0.005, CHROME),
    ...mirrors(W, 1.12, 0.75), ...wheels([-0.85, 0.85], [-1.45, 1.45], r, 0.26), ...lights(W, 0.82, L / 2 - 0.02, 0.95, -L / 2 + 0.02),
  ];
  details(parts, { L, W, H, front: L / 2, rear: -L / 2, plateY: 0.42, sideY: 0.95, wheels: [[-0.85, -1.45, r, 0.26], [0.85, -1.45, r, 0.26], [-0.85, 1.45, r, 0.26], [0.85, 1.45, r, 0.26]], rows: [[0.45, -2, 2], [1.0, -1.4, 1.6]] });
  return mergeGeometries(parts);
}
function pickup() {
  const L = 5.6, W = 2.0, H = 1.88, r = 0.4;
  const parts = [
    side([[0, 0.22], [0, 0.55], [0.01, 0.58], [0.42, 0.58], [0.43, 0.6], [0.73, 0.6], [0.88, 0.56], [0.99, 0.5], [1, 0.3], [0.98, 0.17], [0.02, 0.17]], L, H, W, 0.08, PAINT),
    side([[0.44, 0.58], [0.46, 0.95], [0.49, 0.99], [0.64, 0.99], [0.75, 0.6]], L, H, W * 0.9, 0.06, GLASS, { rounds: 1 }),
    side([[0.47, 0.97], [0.48, 1.005], [0.63, 1.005], [0.645, 0.97]], L, H, W * 0.88, 0.04, PAINT, { rounds: 0 }),
    box(W * 0.84, 0.05, L * 0.38, 0, H * 0.56, -L * 0.29, TRIM),
    box(W * 1.0, 0.2, 0.2, 0, 0.42, L / 2 - 0.05, CHROME), box(W * 1.0, 0.18, 0.18, 0, 0.42, -L / 2 + 0.05, CHROME),
    box(W * 0.55, 0.26, 0.02, 0, 0.78, L / 2 + 0.005, CHROME),
    ...mirrors(W, 1.18, 0.55), ...wheels([-0.86, 0.86], [-1.75, 1.6], r, 0.27), ...lights(W, 0.86, L / 2 - 0.02, 0.95, -L / 2 + 0.02, 0.36, 0.14),
  ];
  details(parts, { L, W, H, front: L / 2, rear: -L / 2, plateY: 0.42, sideY: 1.0, wheels: [[-0.86, -1.75, r, 0.27], [0.86, -1.75, r, 0.27], [-0.86, 1.6, r, 0.27], [0.86, 1.6, r, 0.27]], rows: [[0.5, -2.4, 2.4], [1.05, -2.6, -0.3]] });
  return mergeGeometries(parts);
}
function semi() {
  // long-nose tractor in front (z 3.6 .. 10.5) and a 14.5 m van trailer behind
  const parts = [
    side([[0, 0.12], [0, 0.97], [0.03, 1], [0.4, 1], [0.44, 0.63], [0.62, 0.58], [0.97, 0.52], [1, 0.42], [1, 0.16], [0.97, 0.1], [0.03, 0.1]], 6.9, 3.45, 2.5, 0.1, PAINT, { z: 7.05 }),
    side([[0.41, 0.64], [0.425, 0.93], [0.442, 0.93], [0.442, 0.64]], 6.9, 3.45, 2.3, 0.03, GLASS, { z: 7.05, rounds: 0 }),
    ...[-1, 1].map(s => box(0.05, 0.75, 0.9, s * 1.27, 2.55, 5.9, GLASS)),
    box(1.0, 0.85, 0.06, 0, 1.6, 10.52, CHROME),
    ...[-1, 1].map(s => { const c = new THREE.CylinderGeometry(0.09, 0.09, 1.9, 10); c.translate(s * 1.12, 3.3, 4.25); return finish(c, CHROME); }),
    ...[-1, 1].map(s => box(0.12, 0.6, 0.12, s * 1.4, 2.6, 7.3, TRIM)),
    box(2.6, 3.0, 14.5, 0, 2.6, -3.7, PAINT), box(2.55, 0.25, 14.4, 0, 1.0, -3.7, TRIM),
    ...[-1, 1].map(s => box(0.03, 0.55, 8.5, s * 1.27, 0.7, -2.5, '#cfd2d6')),
    ...wheels([-1.0, 1.0], [9.4], 0.52, 0.32), ...wheels([-1.05, 1.05], [5.3, 4.0, -8.6, -9.9], 0.5, 0.55),
    ...[-1, 1].flatMap(s => [box(0.3, 0.2, 0.05, s * 0.95, 1.25, 10.55, '#ffffff', HL), box(0.28, 0.26, 0.05, s * 1.12, 1.0, -10.98, '#7a0a0a', TL)]),
    ...[0, 1, 2, 3, 4].map(k => box(0.08, 0.06, 0.04, (k - 2) * 0.35, 3.48, 6.0, '#f2a321', [2.2, 1.3, 0.2])),
  ];
  details(parts, { L: 21.5, W: 2.6, H: 4.1, front: 10.55, rear: -10.98, plateY: 0.9, sideY: 1.6,
    wheels: [[-1, 9.4, 0.52, 0.32], [1, 9.4, 0.52, 0.32], ...[5.3, 4.0, -8.6, -9.9].flatMap(z => [[-1.05, z, 0.5, 0.55], [1.05, z, 0.5, 0.55]])],
    rows: [[1.2, -10.8, 3.4], [4.0, -10.8, 3.4], [2.6, -10.8, 3.4]] });
  return mergeGeometries(parts);
}

// geometry, collision circles (along the vehicle) and circle radius
export function trafficModels() {
  return {
    sedan: { geo: sedan(), r: [1.35, -1.35], rad: 1.1 },
    suv: { geo: suv(), r: [1.4, -1.4], rad: 1.2 },
    pickup: { geo: pickup(), r: [1.8, 0, -1.8], rad: 1.2 },
    semi: { geo: semi(), r: [8.8, 4.5, 0, -4.5, -9], rad: 1.45, truck: true },
  };
}
