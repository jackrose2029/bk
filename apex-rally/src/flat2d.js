// 2D mode: the same stage, cars, light, dust and physics, seen by a flat (orthographic) camera.
// Nothing shrinks with distance and there is no horizon, so it plays like a classic 2D rally game.
// Sizes are in metres; `tall` is how much of the stage fits between the top and bottom of the screen.
import * as THREE from 'three/webgpu';
import { clamp, wrapAngle } from './util.js';

const UP90 = Math.PI / 2;
// turn: the picture turns so the road ahead always points up the screen. Otherwise it is fixed, like a map.
export const VIEWS2D = [
  { name: 'Overhead', tall: 50, grow: 0.85, el: UP90, turn: true, lead: 0.24 },
  { name: 'Overhead · close', tall: 32, grow: 0.6, el: UP90, turn: true, lead: 0.26 },
  { name: 'Overhead · far', tall: 85, grow: 1.1, el: UP90, turn: true, lead: 0.24 },
  { name: 'Map · north up', tall: 60, grow: 0.95, el: UP90, turn: false, lead: 0.2 },
  { name: 'Tilted', tall: 44, grow: 0.7, el: 0.96, turn: true, lead: 0.2 },
  { name: 'Tilted · fixed angle', tall: 50, grow: 0.8, el: 0.86, turn: false, yaw: Math.PI / 4, lead: 0.16 },
];

const DIST = 130; // the camera's distance only decides what is in front of it: it never changes the size of anything

export class Flat2D {
  constructor() {
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
    this.focus = new THREE.Vector3(); this.lead = new THREE.Vector3();
    this.yaw = 0; this.tall = 50; this.y = 0; this.init = false;
    this.fwd = new THREE.Vector3();
  }
  reset() { this.init = false; }

  // how far from the middle of the screen anything can be seen at speed: the shadow map has to cover it
  static reach(spec) { return clamp((spec.tall + spec.grow * 30) * 1.12, 60, 150); }

  // car: { pos, yaw, speed, vel }; o: { state: 'drive' | 'menu' | 'photo', roadYaw, shake, scale, spin, zoom }
  update(dt, spec, car, o, aspect, offset) {
    const sp = Math.abs(car.speed), k = r => this.init ? 1 - Math.exp(-dt * r) : 1;
    let yaw, tall, lead = spec.lead, el = spec.el;
    if (o.state === 'menu') { yaw = o.spin; tall = 15 * o.scale; lead = 0; }
    else if (o.state === 'photo') { yaw = o.spin; tall = o.zoom * 2.2; lead = 0; }
    else {
      yaw = spec.turn ? car.yaw : spec.yaw || 0;
      if (spec.turn) { // look where the road goes, unless the car is pointing somewhere else entirely
        const d = wrapAngle(o.roadYaw - car.yaw);
        yaw += d * 0.6 * (1 - clamp((Math.abs(d) - 0.9) / 0.7, 0, 1));
      }
      tall = (spec.tall + spec.grow * sp) * Math.pow(o.scale, 0.6);
    }
    this.yaw = this.init ? this.yaw + wrapAngle(yaw - this.yaw) * k(o.state === 'drive' ? 3.2 : 12) : yaw;
    this.tall += (tall - this.tall) * k(o.state === 'photo' ? 12 : 1.6);
    // phones held upright: keep enough road either side of the car
    const h = aspect < 0.8 ? this.tall * 0.8 / Math.max(aspect, 0.35) : this.tall, w = h * aspect;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    // leave more room ahead of the car than behind it
    const vl = Math.hypot(car.vel.x, car.vel.z), vk = spec.turn ? 0 : Math.min(1, vl / 18) / Math.max(vl, 0.1);
    const lx = spec.turn ? fx : car.vel.x * vk, lz = spec.turn ? fz : car.vel.z * vk;
    const reach = (spec.turn ? h : Math.min(h, w)) * lead / Math.sin(el);
    const a = spec.turn ? 1 : k(2);
    this.lead.x += (lx * reach - this.lead.x) * a; this.lead.z += (lz * reach - this.lead.z) * a;
    this.y += (car.pos.y - this.y) * k(6);
    this.focus.set(car.pos.x + this.lead.x, this.y, car.pos.z + this.lead.z);
    if (o.shake) { const t = performance.now() / 1000, s = o.shake * h * 0.0011; this.focus.x += (Math.sin(t * 37) + Math.sin(t * 53)) * s; this.focus.z += (Math.sin(t * 41) + Math.sin(t * 29)) * s; }
    const c = this.cam, ce = Math.cos(el), se = Math.sin(el);
    c.position.set(this.focus.x - fx * ce * DIST, this.focus.y + se * DIST, this.focus.z - fz * ce * DIST);
    c.up.set(fx, 0, fz); c.lookAt(this.focus);
    c.left = -w / 2; c.right = w / 2; c.top = h / 2; c.bottom = -h / 2;
    if (offset) c.setViewOffset(innerWidth, innerHeight, offset[0], offset[1], innerWidth, innerHeight);
    else { if (c.view) c.view.enabled = false; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    this.init = true;
  }
}
