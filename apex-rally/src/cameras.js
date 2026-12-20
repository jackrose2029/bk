// 325 camera views: the 4 classics plus chase variants, onboard mounts, fixed-angle "TV" orbits,
// helicopters, top-down and trackside directors. Positions for onboard mounts are in car space
// (x left, y up, z forward, origin at the centre of gravity) and are worked out from each car's size.
const LIFT = 0.07; // ride-height lift in car.js
const v = (x, y, z) => [x, y, z];

export const CAMS = [];
const add = (group, name, spec) => CAMS.push({ group, name, ...spec });

// the original four
add('Classic', 'Chase', { t: 'chase', d: 6.0, h: 1.85, k: 12, follow: 0.38 });
add('Classic', 'Far chase', { t: 'chase', d: 9.2, h: 2.9, k: 12, follow: 0.38 });
add('Classic', 'Bonnet', { t: 'mount', p: d => v(0, d.H - d.cogH + LIFT - (d.H > 2 ? 0.9 : 0.16), d.H > 2 ? d.frontZ - 1.4 : 0.65), look: v(0, -0.07, 1), fov: 66 });
add('Classic', 'Bumper', { t: 'mount', p: d => v(0, 0.05, d.frontZ + 0.15), look: v(0, -0.02, 1), fov: 66 });

// chase: 7 distances x 5 heights x tight/loose = 70
const DIST = [[3.5, 'close'], [4.5, 'short'], [5.5, 'mid'], [6.5, 'standard'], [8, 'long'], [10, 'far'], [13, 'very far']];
const HGT = [[0.9, 'low'], [1.4, 'hip'], [1.9, 'eye'], [2.6, 'high'], [3.5, 'lofty']];
for (const [d, dn] of DIST) for (const [h, hn] of HGT) for (const [k, follow, fn] of [[13, 0.3, 'tight'], [5, 0.6, 'swinging']]) {
  add('Chase', `Chase ${dn} · ${hn} · ${fn}`, { t: 'chase', d, h, k, follow });
}

// onboard mounts: 9 centre points x 4 directions + 8 side points x 3 directions = 60
const FWD = v(0, -0.03, 1), BACK = v(0, -0.05, -1), LEFT = v(1, -0.05, 0), RIGHT = v(-1, -0.05, 0);
const centre = [
  ['Bonnet', d => v(0, d.H * 0.62 - d.cogH + LIFT, d.frontZ - 0.9)],
  ['Front bumper', d => v(0, 0.35 - d.cogH + LIFT, d.frontZ + 0.12)],
  ['Roof front', d => v(0, d.H - d.cogH + LIFT + 0.16, 0.35)],
  ['Roof rear', d => v(0, d.H - d.cogH + LIFT + 0.22, -0.6)],
  ['Rear bumper', d => v(0, 0.45 - d.cogH + LIFT, -d.L / 2 - 0.14)],
  ['Rear wing', d => v(0, d.H - d.cogH + LIFT + 0.4, -d.L / 2 + 0.45)],
  ['Underbody', d => v(0, 0.16 - d.cogH + LIFT, 0.2)],
  ['Driver', d => v(0.36, d.H * 0.74 - d.cogH + LIFT, -0.15)],
  ['Co-driver', d => v(-0.36, d.H * 0.74 - d.cogH + LIFT, -0.15)],
];
for (const [n, p] of centre) for (const [look, ln] of [[FWD, 'forward'], [BACK, 'back'], [LEFT, 'left'], [RIGHT, 'right']]) {
  add('Onboard', `${n} · looking ${ln}`, { t: 'mount', p, look, fov: ln === 'forward' ? 68 : 62 });
}
const side = [
  ['Front-left wheel', 1, d => v(d.track / 2 + 0.22, d.r - d.cogH + 0.08, d.wb / 2 - 0.75)],
  ['Front-right wheel', -1, d => v(-d.track / 2 - 0.22, d.r - d.cogH + 0.08, d.wb / 2 - 0.75)],
  ['Rear-left wheel', 1, d => v(d.track / 2 + 0.22, d.r - d.cogH + 0.08, -d.wb / 2 + 0.75)],
  ['Rear-right wheel', -1, d => v(-d.track / 2 - 0.22, d.r - d.cogH + 0.08, -d.wb / 2 + 0.75)],
  ['Left door', 1, d => v(d.W / 2 + 0.12, 0.55 - d.cogH + LIFT, 0)],
  ['Right door', -1, d => v(-d.W / 2 - 0.12, 0.55 - d.cogH + LIFT, 0)],
  ['Left mirror', 1, d => v(d.W / 2 + 0.14, d.H * 0.66 - d.cogH + LIFT, 0.55)],
  ['Right mirror', -1, d => v(-d.W / 2 - 0.14, d.H * 0.66 - d.cogH + LIFT, 0.55)],
];
for (const [n, s, p] of side) for (const [look, ln] of [[v(0, -0.1, 1), 'forward'], [v(0, -0.08, -1), 'back'], [v(s, -0.1, 0), 'outward']]) {
  add('Onboard', `${n} · looking ${ln}`, { t: 'mount', p, look, fov: 70 });
}

// fixed-angle orbits ("TV"): 12 angles x 3 heights x 2 distances = 72
const ANG = ['behind', 'behind-right', 'right rear', 'right side', 'right front', 'front-right', 'in front', 'front-left', 'left front', 'left side', 'left rear', 'behind-left'];
for (let a = 0; a < 12; a++) for (const [h, hn] of [[0.6, 'low'], [1.8, 'level'], [4.2, 'high']]) for (const [d, dn] of [[5.5, 'near'], [9.5, 'wide']]) {
  // yaw is measured from straight behind the car, turning toward its right
  add('Orbit', `Orbit ${ANG[a]} · ${hn} · ${dn}`, { t: 'orbit', yaw: -a * Math.PI / 6, h, d });
}

// helicopters: 3 heights x 4 positions = 12
for (const [h, hn] of [[15, 'low'], [32, 'mid'], [60, 'high']]) for (const [back, sideOff, pn] of [[20, 0, 'trailing'], [12, 18, 'off the right'], [12, -18, 'off the left'], [-24, 6, 'leading']]) {
  add('Helicopter', `Helicopter ${hn} · ${pn}`, { t: 'heli', h, back, side: sideOff });
}

// top-down: 3
for (const [h, n] of [[12, 'close'], [25, 'mid'], [50, 'high']]) add('Top-down', `Top-down ${n}`, { t: 'top', h });

// trackside directors: 3
for (const [spacing, zoom, n] of [[130, 5.5, 'TV'], [90, 9, 'spectator'], [180, 3.2, 'telephoto']]) add('Trackside', `Trackside ${n}`, { t: 'track', spacing, zoom });

// ---------- 100 more views ----------
// drones: 12 angles x 3 heights = 36
for (let a = 0; a < 12; a++) for (const [h, d, fov, hn] of [[7, 14, 50, 'low'], [11, 20, 46, 'mid'], [16, 28, 42, 'high']]) {
  add('Drone', `Drone ${ANG[a]} · ${hn}`, { t: 'orbit', yaw: -a * Math.PI / 6, h, d, fov, lookH: 0.2 });
}
// ground level, just above the road: 12 angles x 2 distances = 24
for (let a = 0; a < 12; a++) for (const [d, dn] of [[4, 'close'], [7, 'far']]) {
  add('Ground', `Ground ${ANG[a]} · ${dn}`, { t: 'orbit', yaw: -a * Math.PI / 6, h: 0.28, d, fov: 60, lookH: 0.5 });
}
// cockpit: 15
const eye = (x, f = 0.74) => d => v(x, d.H * f - d.cogH + LIFT, -0.15);
for (const fov of [55, 75, 90]) add('Cockpit', `Driver's eyes · ${fov}°`, { t: 'mount', p: eye(0.36), look: FWD, fov });
for (const fov of [75, 90]) add('Cockpit', `Co-driver's eyes · ${fov}°`, { t: 'mount', p: eye(-0.36), look: FWD, fov });
add('Cockpit', 'Driver helmet cam', { t: 'mount', p: d => v(0.36, d.H * 0.8 - d.cogH + LIFT, -0.05), look: v(0, -0.08, 1), fov: 82 });
add('Cockpit', 'Co-driver helmet cam', { t: 'mount', p: d => v(-0.36, d.H * 0.8 - d.cogH + LIFT, -0.05), look: v(0.25, -0.25, 1), fov: 82 });
add('Cockpit', 'Behind the seats', { t: 'mount', p: d => v(0, d.H * 0.8 - d.cogH + LIFT, -0.8), look: v(0, -0.06, 1), fov: 86 });
add('Cockpit', 'Dash cam on the crew', { t: 'mount', p: d => v(0, d.H * 0.66 - d.cogH + LIFT, 0.55), look: v(0, -0.12, -1), fov: 82 });
add('Cockpit', 'Steering column', { t: 'mount', p: d => v(0.36, d.H * 0.6 - d.cogH + LIFT, 0.3), look: v(0, 0.35, -1), fov: 78 });
add('Cockpit', 'Left pillar, across the cabin', { t: 'mount', p: d => v(d.W * 0.38, d.H * 0.85 - d.cogH + LIFT, 0.45), look: v(-0.8, -0.3, -0.6), fov: 84 });
add('Cockpit', 'Right pillar, across the cabin', { t: 'mount', p: d => v(-d.W * 0.38, d.H * 0.85 - d.cogH + LIFT, 0.45), look: v(0.8, -0.3, -0.6), fov: 84 });
add('Cockpit', 'Roof 360 cam · forward', { t: 'mount', p: d => v(0, d.H - d.cogH + LIFT + 1.0, 0), look: v(0, -0.18, 1), fov: 92 });
add('Cockpit', 'Roof 360 cam · back', { t: 'mount', p: d => v(0, d.H - d.cogH + LIFT + 1.0, 0), look: v(0, -0.3, -1), fov: 92 });
add('Cockpit', 'Footwell', { t: 'mount', p: d => v(0.36, 0.42 - d.cogH + LIFT, 0.1), look: v(0, -0.2, 1), fov: 88 });
// cinematic chase with a sideways offset, wide and telephoto: 10
for (const [side, d, h, k, follow, n] of [[2.5, 6, 1.6, 13, 0.3, 'right shoulder'], [-2.5, 6, 1.6, 13, 0.3, 'left shoulder'], [2.5, 6, 1.6, 5, 0.6, 'right shoulder · swinging'], [-2.5, 6, 1.6, 5, 0.6, 'left shoulder · swinging'],
  [4, 8, 2.2, 8, 0.4, 'wide right'], [-4, 8, 2.2, 8, 0.4, 'wide left'], [1.8, 4, 0.6, 12, 0.35, 'low right'], [-1.8, 4, 0.6, 12, 0.35, 'low left']]) {
  add('Cinematic', `Cinematic ${n}`, { t: 'chase', d, h, k, follow, side });
}
add('Cinematic', 'Cinematic wide-angle', { t: 'chase', d: 4, h: 1.4, k: 13, follow: 0.35, fov: 85 });
add('Cinematic', 'Cinematic telephoto', { t: 'chase', d: 16, h: 2.5, k: 9, follow: 0.4, fov: 30 });
// higher helicopters: 2 heights x 4 positions = 8
for (const [h, hn] of [[90, 'very high'], [130, 'news chopper']]) for (const [back, sideOff, pn] of [[30, 0, 'trailing'], [18, 30, 'off the right'], [18, -30, 'off the left'], [-36, 10, 'leading']]) {
  add('Helicopter', `Helicopter ${hn} · ${pn}`, { t: 'heli', h, back, side: sideOff, fov: 32 });
}
// satellite: 2
for (const [h, n] of [[100, 'satellite'], [200, 'high satellite']]) add('Top-down', `Top-down ${n}`, { t: 'top', h });
// more trackside directors: 5
for (const [spacing, zoom, n] of [[110, 4.2, 'corner marshal'], [150, 7, 'photographer'], [70, 12, 'fans'], [220, 2.6, 'long lens'], [60, 6, 'hedge']]) add('Trackside', `Trackside ${n}`, { t: 'track', spacing, zoom });

// the TV drone you can see from the other views; this one looks through its camera
add('Drone', 'TV drone · its own camera', { t: 'drone' });

export const CAM_GROUPS = ['Classic', 'Chase', 'Cinematic', 'Onboard', 'Cockpit', 'Orbit', 'Drone', 'Ground', 'Helicopter', 'Top-down', 'Trackside'];
