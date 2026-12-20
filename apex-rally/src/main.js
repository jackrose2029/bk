// Apex Rally: renderer, atmosphere, menus, race flow, pace notes, ghosts, replays, adaptive quality.
import * as THREE from 'three/webgpu';
import { pass, mrt, output, normalView, screenUV, vec2, vec3, vec4, float, uniform, luminance, mix, dot, min, max, select, renderOutput, rtt, sqrt, clamp as tclamp } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { LOCATIONS, TIMES, CLASSES, CARS, QUALITY, WV_TARMAC } from './data.js';
import { World } from './world.js';
import { buildCar, STYLES } from './car.js';
import { buildModelCar, loadModel, modelReady, isModelCar } from './models.js';
import { SunMoon } from './sky.js';
import { classModel, estimateTop, countParameters } from './realism.js';
import { Vehicle } from './physics.js';
import { Particles, Skids, Snowfall, Rain, makeStars } from './fx.js';
import { AudioFX, SOUND_DEFAULTS } from './audio.js';
import { setupOffline } from './offline.js';
import { initGPU } from './gpu.js';
import { CAMS, CAM_GROUPS } from './cameras.js';
import { Flat2D, VIEWS2D } from './flat2d.js';
import { CarPicture, LAYER_CAR, LAYER_HIDDEN, LAYER_GHOST, skyLight, flatSkidMaterial } from './sprites.js';
import { clamp, lerp, hashStr, wrapAngle } from './util.js';

const $ = id => document.getElementById(id);

// ---------------- PIN lock (asked once per browser session; only a hash of the PIN is kept here) ----------------
const PIN_HASH = '0503382b1aa2633c44748b18bed4e102e6b9e38f13fd9ef3b979c16891c17a15';
const pinReady = new Promise(resolve => {
  const done = () => { $('pin').remove(); resolve(); };
  done(); return; // Apex Rally is one of the library's free games now: no PIN
  try { if (sessionStorage.getItem('apexrally.unlocked') === PIN_HASH) { done(); return; } } catch (e) {}
  let entry = '';
  const dots = [...$('pinDots').children];
  const show = () => dots.forEach((d, i) => d.classList.toggle('on', i < entry.length));
  const check = async () => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('apexrally:' + entry));
    const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (hex === PIN_HASH) { try { sessionStorage.setItem('apexrally.unlocked', PIN_HASH); } catch (e) {} removeEventListener('keydown', onKey, true); done(); return; }
    entry = ''; show(); $('pinMsg').textContent = 'Wrong PIN. Try again.';
    const c = $('pinCard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
  };
  const press = k => {
    if (k === 'clear') entry = ''; else if (k === 'back') entry = entry.slice(0, -1);
    else if (/^\d$/.test(k) && entry.length < 4) { entry += k; $('pinMsg').textContent = ''; }
    show(); if (entry.length === 4) check();
  };
  $('pinPad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.k || b.textContent); });
  const onKey = e => {
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === 'Escape') press('clear'); else return;
    e.preventDefault(); e.stopPropagation();
  };
  addEventListener('keydown', onKey, true);
  $('pinPad').querySelector('button').focus();
});
const bootProg = (p, t) => { $('bootBar').style.width = (p * 100) + '%'; if (t) $('bootTxt').textContent = t; };

const store = {
  get(k, d) { try { const v = localStorage.getItem('apexrally.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('apexrally.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};
const S = Object.assign({ renderer: 'webgpu', loc: 0, stage: 0, county: 19, seed: null, time: 'auto', car: 0, quality: 'low', voice: false, sound: true, units: 'kmh', cam: 0, look: 'off', mode: '3d', v2: 0 }, store.get('settings', {}));
{ const q = new URLSearchParams(location.search); if (q.has('2d')) S.mode = '2d'; else if (q.has('3d')) S.mode = '3d'; } // links can open either mode: ?2d or ?3d
const is2D = () => S.mode === '2d';
// 2D mode has every 3D view, in the same order, followed by the flat ones seen from above
const ALL2D = [...CAMS, ...VIEWS2D.map(v => ({ ...v, group: 'Flat map' }))];
const isFlat = () => is2D() && S.v2 >= CAMS.length;      // a flat view from above (flat2d.js)
const isDrawn = () => is2D() && !isFlat();                // one of the 3D views, drawn with flat pictures (sprites.js)
const flatView = () => VIEWS2D[S.v2 - CAMS.length] || VIEWS2D[0];
const camNow = () => isDrawn() ? S.v2 : S.cam;            // which of the shared views is on
// new defaults (v2): a rally car rather than the motorhome, co-driver voice off, Low graphics. Applied once to saved settings too.
if ((S.defv || 0) < 2) { S.defv = 2; S.voice = false; S.quality = 'low'; if (CARS[S.car]?.cls === 'rv' || !CARS[S.car]) S.car = 0; store.set('settings', S); }
// v3: the default stage is the road from the Kanawha River up Hillcrest Drive East in Charleston, WV. Applied once to saved settings too.
if ((S.defv || 0) < 3) { const i = LOCATIONS.findIndex(l => l.id === 'chs'); if (i >= 0) { S.defv = 3; S.loc = i; S.county = 0; S.stage = 0; S.seed = null; S.countyBy = { ...(S.countyBy || {}), chs: 0 }; store.set('settings', S); } }
const saveSettings = () => store.set('settings', S);
// film looks (Lemo-Opuscar): off by default, chosen in Settings
const Looks = window.OpuscarLooks || null;
function renderLooks() { const sel = $('lookSel'); if (!sel || !Looks) return; if (!sel.options.length) sel.innerHTML = '<option value="off">Off</option>' + Looks.list.map((l) => `<option value="${l.id}">${String(l.num).padStart(2, '0')} · ${l.name}</option>`).join(''); sel.value = Looks.id || 'off'; }
function useLook(id) { if (!Looks) return; S.look = Looks.set(id) || 'off'; saveSettings(); renderLooks(); }
if (Looks) { Looks.set(S.look); $('lookSel').addEventListener('change', (e) => useLook(e.target.value)); $('lookPrev').onclick = () => { Looks.step(-1); useLook(Looks.id); }; $('lookNext').onclick = () => { Looks.step(1); useLook(Looks.id); }; }
const isTouch = matchMedia('(pointer:coarse)').matches;
const timeId = () => S.time !== 'auto' && TIMES[S.time] ? S.time : LOCATIONS[S.loc].time;
const timeKey = () => TIMES[timeId()].base || timeId(); // morning, noon, sunset or night: what the lighting code builds on
const wxNow = () => TIMES[timeId()].wx || {};
// season: tints the ground, grass and verges when the stage is built (snow rallies keep their snow); weather changes grip
const SEASONS = {
  spring: { g1: '#4f7d2c', g2: '#7a953e', verge: '#857a52', grass: ['#2f5a1a', '#b4d060'], k: 0.5 },
  summer: { g1: '#6b7334', g2: '#9d9748', verge: '#9a8660', grass: ['#4a5520', '#d2c272'], k: 0.45 },
  autumn: { g1: '#6e5a28', g2: '#a06c2c', verge: '#8a6a40', grass: ['#4b3a1a', '#cc8a36'], k: 0.6 },
  winter: { g1: '#e6ebf0', g2: '#d2dae2', verge: '#dde3e8', grass: null, k: 0.85, snowy: true },
};
const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function seasonLoc(loc) {
  const T = TIMES[S.time !== 'auto' && TIMES[S.time] ? S.time : loc.time] || {}, se = SEASONS[T.season], wx = T.wx || {};
  if (!se && !wx.grip) return loc;
  const out = { ...loc, col: { ...loc.col }, grass: { ...loc.grass }, trees: { ...loc.trees } };
  if (se && loc.surface !== 'snow') {
    for (const c of ['g1', 'g2', 'verge']) out.col[c] = mixHex(loc.col[c], se[c], se.k);
    if (se.grass && out.grass.base) { out.grass.base = mixHex(out.grass.base, se.grass[0], se.k); out.grass.tip = mixHex(out.grass.tip, se.grass[1], se.k); }
    if (se.snowy) { out.trees.snowy = true; out.grass.density = (out.grass.density || 0) * 0.2; out.col.bed = mixHex(loc.col.bed, '#d8e2ea', 0.6); out.road = { ...loc.road, light: mixHex(loc.road.light, '#eef2f6', 0.4) }; }
  }
  if (wx.grip) { out.mu = loc.mu * wx.grip; out.offMu = loc.offMu * (0.5 + wx.grip / 2); }
  return out;
}
const groundKey = () => { const T = TIMES[timeId()]; return (T.season || '') + ':' + ((T.wx || {}).grip || 1); };

// ---------------- renderer (WebGPU, with three.js's automatic WebGL 2 fallback) ----------------
const renderer = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance', forceWebGL: S.renderer === 'webgl' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const drone = window.RallyDrone ? window.RallyDrone.create(THREE) : null; // the TV drone that follows the car
let life = null, lifeRoad = null, lifeX = null; // birds, animals, marshals, the media helicopter and more, from rallylife.js
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.15, 16000);
scene.fog = new THREE.FogExp2(0xbcd0e2, 0.0005);
const flat = new Flat2D(); // the camera for 2D mode
const viewCam = () => isFlat() ? flat.cam : camera;

// integrated Intel graphics (HD, UHD and older Iris) can't hold a steady frame rate on Low: start those on Lowest, once
const gpuName = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
const weakGPU = /Intel/i.test(gpuName) && !/Arc|Iris\(R\) Xe|Iris Xe/i.test(gpuName) || /Mali|Adreno [1-5]|PowerVR/i.test(gpuName);
if (weakGPU && S.liteCars === undefined) { S.liteCars = true; store.set('settings', S); } // light versions of the vehicles, on those chips
if (weakGPU && !S.weakSet) { S.weakSet = 1; if (S.quality === 'low' || S.quality === 'auto' || S.quality === 'medium') S.quality = 'lowest'; store.set('settings', S); }
const autoQ = () => weakGPU ? 'lowest' : isTouch ? 'low' : 'medium';
let qKey = S.quality === 'auto' ? autoQ() : (QUALITY[S.quality] ? S.quality : 'low');
let Q = { ...QUALITY[qKey] };
let prMax = Math.min(devicePixelRatio || 1, Q.pr), pr = prMax;

// post-processing graph in TSL: scene (+normals) -> ambient occlusion -> bloom fed by a firefly filter -> grade -> tone map -> FXAA
const texelU = uniform(new THREE.Vector2(1 / 1280, 1 / 720)), satU = uniform(1.08), vigU = uniform(0.32), tintU = uniform(new THREE.Color(1, 1, 1));
let pipeline = null, bloomNode = null;
function clean(tex) {
  // isolated super-bright pixels (sun glints, specular sparkles) would bloom into squares: pull them down to their neighbours
  const f = o => min(tex.sample(screenUV.add(texelU.mul(vec2(o[0], o[1])))).rgb, vec3(64));
  const c = f([0, 0]), mx = max(max(f([1, 0]), f([-1, 0])), max(f([0, 1]), f([0, -1])));
  const lc = luminance(c);
  return select(lc.greaterThan(2).and(lc.greaterThan(luminance(mx).mul(3).add(0.5))), mx, c);
}
// the sky is much brighter at midday: keep image-based light and the bloom threshold in proportion
const TOD_ENV = { morning: 0.45, noon: 0.22, sunset: 0.6, night: 1.0 }, TOD_BLOOM = { morning: 4.5, noon: 7, sunset: 3.5, night: 1.8 };
function bloomThreshold() { const tk = timeKey(); return (TOD_BLOOM[tk] ?? 2) * (LOCATIONS[S.loc].overcast ? 1.4 : 1); }
// below the screen's own resolution the picture is drawn small and scaled up. The browser's own stretch is a plain blur, so
// instead the scene is drawn at the lower resolution, smoothed with FXAA there, and scaled up in the last pass with
// contrast-adaptive sharpening (AMD's CAS, in its scaling form): edges and gravel stay crisp at 70 to 80% for the cost of five taps.
const outPR = () => Math.min(devicePixelRatio || 1, 1);
const upscaling = () => pr < outPR() - 0.01;
let lowRTs = [], scenePassNode = null, pipeUp = false;
const casSharp = uniform(0.55); // 0 soft, 1 sharpest
function casUpscale(tex) {
  // tex: the anti-aliased picture at the lower resolution; texelU is one of its pixels
  const t = o => tex.sample(screenUV.add(texelU.mul(vec2(o[0], o[1])))).rgb;
  const c = t([0, 0]), n = t([0, -1]), s = t([0, 1]), e = t([1, 0]), w = t([-1, 0]);
  const mn = min(min(min(n, s), min(e, w)), c), mx = max(max(max(n, s), max(e, w)), c);
  const amp = sqrt(tclamp(min(mn, vec3(1).sub(mx)).div(max(mx, vec3(1e-4))), 0, 1));
  const wgt = amp.mul(float(-1).div(mix(float(8), float(5), casSharp)));
  const r = c.add(n.add(s).add(e).add(w).mul(wgt)).div(wgt.mul(4).add(1));
  return vec4(tclamp(r, 0, 1), 1);
}
function makePipeline() {
  if (pipeline) pipeline.dispose();
  for (const r of lowRTs) r.dispose(); lowRTs = [];
  pipeUp = upscaling();
  const scale = pipeUp ? pr / outPR() : 1;
  renderer.setPixelRatio(pipeUp ? outPR() : pr); renderer.setSize(innerWidth, innerHeight);
  texelU.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr));
  const useAO = Q.ao && !is2D(); // ambient occlusion is for the 3D picture
  const scenePass = scenePassNode = pass(scene, viewCam(), { samples: useAO ? 0 : Q.ao ? 4 : Q.msaa });
  if (pipeUp) scenePass.setResolutionScale(scale);
  if (useAO) scenePass.setMRT(mrt({ output, normal: normalView }));
  const col = scenePass.getTextureNode('output');
  let c = col.rgb;
  if (useAO) {
    const aoPass = ao(scenePass.getTextureNode('depth'), scenePass.getTextureNode('normal'), camera);
    aoPass.resolutionScale = Q.aoScale; aoPass.radius.value = 1.1; aoPass.thickness.value = 1.5; aoPass.samples.value = 12;
    c = c.mul(mix(float(1), aoPass.getTextureNode().sample(screenUV).r, 0.85));
  }
  if (Q.bloom) { bloomNode = bloom(clean(col), 0.16, 0.5, bloomThreshold()); c = c.add(bloomNode.rgb); } else bloomNode = null;
  c = mix(vec3(luminance(c)), c, satU).mul(tintU);
  const d = screenUV.sub(0.5);
  c = c.mul(float(1).sub(dot(d, d).mul(2.2).mul(vigU)));
  let out = renderOutput(vec4(c, 1));
  if (pipeUp) {
    // grade and FXAA at the low resolution, then one full-size pass that scales up and sharpens
    const graded = rtt(out, null, null, { resolutionScale: scale }); lowRTs.push(graded);
    let aa = graded;
    if (Q.fxaa || Q.msaa === 0) { aa = rtt(fxaa(graded), null, null, { resolutionScale: scale }); lowRTs.push(aa); }
    out = casUpscale(aa);
  } else if (Q.fxaa) out = fxaa(out);
  pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputColorTransform = false;
  pipeline.outputNode = out;
}
makePipeline();
function applyPR() {
  // a change of resolution between stages: inside the scaled-up picture only the low-resolution targets change size
  if (upscaling() !== pipeUp) { makePipeline(); return; }
  const scale = pipeUp ? pr / outPR() : 1;
  if (pipeUp) { scenePassNode.setResolutionScale(scale); for (const r of lowRTs) r.setResolutionScale(scale); } else renderer.setPixelRatio(pr);
  texelU.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr));
}

// ---------------- sky, lights, environment ----------------
const sky = new SkyMesh(); sky.scale.setScalar(12000); scene.add(sky);
const envScene = new THREE.Scene(); const envSky = new SkyMesh(); envSky.scale.setScalar(1000); envScene.add(envSky);
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
const stars = makeStars(); stars.visible = false; scene.add(stars);
sky.showSunDisc.value = 0; // the sky shader's sun is twice the real size: sky.js draws a true-size, limb-darkened one
const sunMoon = new SunMoon(scene);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd3ee, 0x4a4030, 0.5); scene.add(hemi);
const lightDir = new THREE.Vector3(0, 1, 0);
const lightInfo = { sun: new THREE.Color(), amb: new THREE.Color(), fogC: new THREE.Color(), fogD: 0.0005 };
function setupShadow() {
  // seen from above, shadows have to reach the edges of the screen
  const size = isFlat() ? Math.max(2048, Q.shadow) : Q.shadow;
  sun.shadow.mapSize.set(size, size);
  const sc = sun.shadow.camera, R = isFlat() ? Flat2D.reach(flatView()) : Q.shadowR;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 900; sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = isFlat() ? 0.12 : 0.05; sun.shadow.radius = 2;
}
setupShadow();
let nightLevel = 0;

const _gAmb = new THREE.Color();
function applyAtmosphere() {
  const wx = wxNow(), loc0 = LOCATIONS[S.loc], tk = timeKey(), T = TIMES[timeId()], D = Math.PI / 180;
  const loc = { ...loc0, overcast: loc0.overcast || !!wx.overcast, fog: loc0.fog * (wx.fog || 1), clouds: wx.clouds ?? loc0.clouds };
  snowfall.points.visible = !!(loc0.snowfall || wx.snow); rain.points.visible = !!wx.rain && !isFlat(); rain.amount.value = wx.rain || 0;
  snowfall.size.value = isFlat() ? 0.2 : wx.snow > 0.8 ? 0.1 : 0.07;
  const az = (T.az + ((loc.id.charCodeAt(1) * 13) % 50) - 25) * D, el = T.el * D;
  const sdir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  for (const s of [sky, envSky]) {
    s.turbidity.value = loc.overcast ? 14 : loc.sky.t;
    s.rayleigh.value = loc.overcast ? 3.2 : tk === 'sunset' ? loc.sky.r * 1.7 : loc.sky.r;
    s.mieCoefficient.value = loc.overcast ? 0.03 : 0.005;
    s.mieDirectionalG.value = T.mie;
    s.sunPosition.value.copy(sdir);
    s.cloudCoverage.value = loc.overcast ? 0.85 : tk === 'night' ? 0.15 : loc.clouds ?? 0.38;
    s.cloudDensity.value = loc.overcast ? 0.75 : 0.45;
  }
  const mspec = T.moon || T.moonSky, mdir = mspec ? new THREE.Vector3(Math.cos(mspec.el * D) * Math.sin((mspec.az + ((loc.id.charCodeAt(2) * 7) % 20) - 10) * D), Math.sin(mspec.el * D), Math.cos(mspec.el * D) * Math.cos((mspec.az + ((loc.id.charCodeAt(2) * 7) % 20) - 10) * D)) : null;
  if (T.moon) lightDir.copy(mdir);
  else lightDir.copy(sdir);
  // straight down, a sun on the horizon leaves the ground black: 2D keeps its colour and direction but lifts it
  const flatLight = isFlat() ? { morning: [38, 1.15, 1.8], noon: [58, 0.95, 1.1], sunset: [36, 1.9, 3.6], night: [48, 3, 9] }[tk] : null;
  if (flatLight) { const y = Math.max(lightDir.y, Math.sin(flatLight[0] * D)), m = Math.sqrt(1 - y * y) / Math.max(1e-3, Math.hypot(lightDir.x, lightDir.z)); lightDir.set(lightDir.x * m, y, lightDir.z * m); }
  sunMoon.set(sdir, mdir, tk === 'night', !!loc.overcast, tk === 'sunset' || tk === 'morning');
  world.grassLight.value.copy(lightDir);
  sun.color.set(T.sun); sun.intensity = T.sunI * (loc.overcast ? 0.4 : 1);
  hemi.color.set(T.hemi); hemi.groundColor.set(loc.col.g1).multiplyScalar(0.45); hemi.intensity = T.hemiI * (loc.overcast ? 2.2 : 1);
  if (flatLight) { const soft = loc.overcast && tk !== 'night'; sun.intensity *= soft ? 1 : flatLight[1]; hemi.intensity *= soft ? 0.6 + flatLight[2] * 0.1 : flatLight[2]; }
  const fogc = new THREE.Color(T.fog);
  if (loc.overcast && tk !== 'night') fogc.set('#9aa2a6');
  if (loc.surface === 'snow' && tk !== 'night') fogc.lerp(new THREE.Color('#dfe8f0'), 0.4);
  scene.fog.color.copy(fogc);
  scene.fog.density = 0.00042 * loc.fog * (tk === 'night' ? 1.5 : 1);
  renderer.toneMappingExposure = T.exp * (loc.surface === 'snow' ? 0.82 : 1);
  stars.visible = tk === 'night' && !isFlat();
  world.nightU.value = tk === 'night' ? 1 : tk === 'sunset' ? 0.35 : 0;
  nightLevel = tk === 'night' ? 1 : T.el < 0 ? 0.7 : tk === 'sunset' ? 0.25 : wx.snow > 0.8 || wx.rain > 0.8 ? 0.6 : 0;
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0.04, 1, 3000);
  scene.environment = envRT.texture;
  scene.environmentIntensity = (TOD_ENV[tk] ?? 0.5) * (loc.overcast ? 1.5 : 1) * (loc.surface === 'snow' && tk !== 'night' ? 0.8 : 1);
  // grass is unlit (cheap): give it the same share of sky light the ground gets from the environment, or at dusk and in
  // the shade it went almost black against the ground it grows from
  world.grassSun.value.copy(sun.color).multiplyScalar(sun.intensity * 0.3 * Math.max(0.15, lightDir.y + 0.35)); world.grassAmbC.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.05).add(_gAmb.copy(fogc).multiplyScalar(scene.environmentIntensity * 0.4)).addScalar(tk === 'night' ? 0 : 0.03);
  if (bloomNode) bloomNode.threshold.value = bloomThreshold();
  scene.background = null;
  const tint = { morning: [1.02, 1, 0.97], noon: [1, 1, 1], sunset: [1.05, 0.99, 0.92], night: [0.9, 0.97, 1.1] }[tk];
  tintU.value.setRGB(...tint);
  satU.value = loc.overcast ? 0.95 : 1.1;
  lightInfo.sun.copy(sun.color).multiplyScalar(sun.intensity * 0.32 * Math.max(0, lightDir.y + 0.15));
  lightInfo.amb.copy(hemi.color).multiplyScalar(hemi.intensity * 0.6);
  particles.light.value.copy(lightInfo.sun).multiplyScalar(1.6).add(lightInfo.amb).addScalar(nightLevel * 0.05);
  snowfall.light.value.copy(lightInfo.amb).multiplyScalar(2).add(lightInfo.sun).addScalar(0.15);
  rain.light.value.copy(lightInfo.amb).multiplyScalar(1.4).add(lightInfo.sun).addScalar(0.08);
  { const k = { morning: [0.4, 0.43, 0.5], noon: [0.36, 0.46, 0.62], sunset: [0.46, 0.28, 0.2], night: [0.02, 0.026, 0.045] }[tk]; skyLight.value.setRGB(k[0], k[1], k[2]).multiplyScalar(loc.overcast && tk !== 'night' ? 2.6 : 1); }
  updateHeadlights();
}

// ---------------- world, car, effects ----------------
const world = new World(scene, renderer);
const particles = new Particles(QUALITY.ultra.particles); scene.add(particles.points);
const skids = new Skids(6000); scene.add(skids.mesh); skids.gloss = skids.mesh.material; const flatSkids = flatSkidMaterial();
const snowfall = new Snowfall(isTouch ? 2000 : 4000); snowfall.points.visible = false; scene.add(snowfall.points);
const rain = new Rain(isTouch ? 3000 : 6000); rain.points.visible = false; scene.add(rain.points);
let stageGround = '';
const audio = new AudioFX();
function updatePointScale() { /* sprites are sized in world units now */ }

let carDef, carCls, carMesh, veh, carIdx = 0, ghostMesh = null, ghostDefIdx = -1;
const headL = [new THREE.SpotLight(0xfff1dc, 0, 180, 0.42, 0.55, 1.5), new THREE.SpotLight(0xfff1dc, 0, 180, 0.42, 0.55, 1.5), new THREE.SpotLight(0xfff6ea, 0, 140, 0.95, 0.7, 1.5)];
headL[0].castShadow = true; headL[0].shadow.mapSize.set(512, 512); headL[0].shadow.bias = -0.0008;
function disposeObj(o) {
  o.traverse(c => { if (c.userData.keep) return; if (c.geometry) c.geometry.dispose(); if (c.material) { const ms = Array.isArray(c.material) ? c.material : [c.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
}
let lightsSet = null; // null: automatic
let cutOn = false;
// snow studs on the tyres for snow, ice and winter weather
function setStuds() { if (!carMesh || !window.RallyParts) return; const l = LOCATIONS[S.loc], T = TIMES[timeId()] || {}; RallyParts.studs(carMesh.model, l.surface === 'snow' || !!l.ice || !!(T.wx && T.wx.snow) || T.season === 'winter'); }
function updateHeadlights() {
  if (!carMesh) return;
  const on = lightsSet ?? nightLevel > 0.5;
  headL[0].intensity = headL[1].intensity = on ? (LOCATIONS[S.loc].surface === 'snow' ? 520 : 1000) : 0;
  headL[2].intensity = on ? (LOCATIONS[S.loc].surface === 'snow' ? 320 : 650) : 0;
  // the lights stay in the scene with their shadow switched on and only their brightness changes: adding or removing
  // a light, or a shadow, recompiles every shader in view, which was a visible stutter on L or at dusk
  headL[0].visible = headL[1].visible = headL[2].visible = true; headL[0].castShadow = true;
  headL[0].shadow.autoUpdate = on; if (on) headL[0].shadow.needsUpdate = true; // no shadow map work while they're off
  carMesh.pod.visible = on;
  carMesh.headMat.emissiveIntensity = on ? 3 : 0.25;
}
// cars built from a 3D model load their file first; anything chosen meanwhile wins
let spawnTok = 0;
async function spawnCar() {
  const tok = ++spawnTok, def = CARS[S.car];
  let fromModel = false;
  if (isModelCar(def)) {
    if (!modelReady(def)) { if (carMesh) showMsg(`<small>LOADING ${esc(def.name).toUpperCase()}</small>`, 1500); try { await loadModel(def); } catch (e) { console.warn('model', e); } }
    if (tok !== spawnTok) return;
    fromModel = modelReady(def);
  }
  if (carMesh) { scene.remove(carMesh.root); disposeObj(carMesh.root); }
  carDef = def; carCls = CLASSES[carDef.cls];
  const fwdBias = classModel(carCls.key).fwdBias;
  carMesh = fromModel ? buildModelCar(carDef, { fwdBias }) : buildCar(carDef, { fwdBias });
  // light versions: the whole body becomes one mesh per material, tiny parts left out; the wheels still turn and steer
  if (S.liteCars && window.RallyLife) {
    const vis = () => { let n = 0; carMesh.root.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; n++; }); return n; }, before = vis(), L = window.RallyLife.liteVehicle;
    const keep = new Set([carMesh.pod, ...carMesh.wheels.map(w => w.pivot)].filter(Boolean)); L(THREE, carMesh.model, (o) => keep.has(o));
    for (const w of carMesh.wheels) { if (w.spin) L(THREE, w.spin, () => false, 0.03); if (w.pivot) L(THREE, w.pivot, (o) => o === w.spin, 0.03); }
    carMesh.lite = { before, after: vis() };
  }
  scene.add(carMesh.root);
  veh = new Vehicle(carDef, carCls, carMesh.dims);
  veh.pitchMul = carCls.pitch || 1;
  if (audio.ctx) audio.setEngine(carCls.sound, carCls);
  const d = carMesh.dims;
  headL.forEach((l, k) => {
    const x = k === 2 ? 0 : (k ? -1 : 1) * d.W * 0.32;
    l.position.set(x, k === 2 ? d.frontY + 0.3 : d.frontY, d.frontZ + 0.1);
    l.target.position.set(x * 0.6, k === 2 ? -1.6 : -1.2, d.frontZ + 30);
    carMesh.root.add(l, l.target);
  });
  updateHeadlights(); cutOn = false; setStuds(); mudSetup(); try { liteLabel(); } catch (e) { /* the menu isn't built yet */ }
  if (world.T) placeAtStart();
}
// mud (or slush) that builds up on the bodywork over a stage: the paint fades towards the colour of the road
let mud = { level: 0, mats: [] };
function mudSetup() {
  mud = { level: 0, mats: [] }; const seen = new Set();
  carMesh.root.traverse((o) => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || seen.has(m) || !m.color) return; seen.add(m);
    if (m.transparent || m === carMesh.headMat || m === carMesh.tailMat || (m.emissiveIntensity > 0.3) || (m.metalness > 0.8 && m.roughness < 0.25)) return; // not the glass, lights or chrome
    o.material = m.clone(); seen.add(o.material); mud.mats.push({ m: o.material, base: o.material.color.clone() }); });
}
const _mudC = new THREE.Color();
function mudTick(dt) {
  if (!mud.mats.length || !veh) return;
  const loc = world.loc || LOCATIONS[S.loc], sp = Math.abs(veh.speed), dirt = loc.surface !== 'tarmac' || loc.wet || (wxNow().rain || 0) > 0.2;
  if (state === 'race' && sp > 4) mud.level = Math.min(0.62, mud.level + dt * sp * (dirt ? 0.00045 : 0.00006));
  _mudC.set(loc.surface === 'snow' ? '#c9d0d6' : (loc.road && loc.road.dark) || '#5a4a38');
  if (Math.abs((mud.shown || 0) - mud.level) < 0.004) return; mud.shown = mud.level;
  for (const e of mud.mats) e.m.color.copy(e.base).lerp(_mudC, mud.level);
}
function placeAtStart(idx = world.startIdx - 5) {
  const i = idx, h = world.HD[i], x = world.X[i], z = world.Z[i];
  ip.on = false;
  veh.place(x, world.height(x, z) + veh.dims.cogH + 0.2, z, h);
  carIdx = i;
  const hold = { steer: 0, throttle: 0, brake: 1, hb: true, hold: true };
  for (let k = 0; k < 180; k++) { veh.prepare(1 / 240, hold, world, carIdx); veh.step(1 / 240, world); }
  veh.vel.set(0, 0, 0); veh.ang.set(0, 0, 0);
  ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); acc = 0;
  syncCar(0);
}
function syncCar(dt, steerVis) {
  carMesh.root.position.copy(veh.pos); carMesh.root.quaternion.copy(veh.q);
  veh.animate(dt);
  upV.set(0, 1, 0).applyQuaternion(veh.q);
  const upY = Math.max(upV.y, 0.3);
  for (let k = 0; k < 4; k++) {
    const w = veh.wheels[k], m = carMesh.wheels[k];
    let y = m.baseY + (veh.rest - 0.13 - w.len);
    // tyres in contact sit exactly on the ground you can see (no sinking, no floating over physics-only bumps)
    tmpV.copy(w.mount).applyQuaternion(veh.q).add(veh.pos).addScaledVector(upV, -w.len);
    const gap = (tmpV.y - veh.r) - world.surfaceY(tmpV.x, tmpV.z, w.ri || carIdx);
    if (w.contact || gap < 0) y -= clamp(gap / upY, -0.2, 0.2);
    m.pivot.position.y = y;
    m.pivot.rotation.y = w.front ? (steerVis ?? veh.steerAngle) : 0;
    m.spin.rotation.x = w.spin;
  }
  carMesh.tailMat.emissiveIntensity = veh.brakeIn > 0.1 ? 4 : nightLevel > 0.5 ? 1.4 : 0.5;
}

// ---------------- stage loading ----------------
// ---- West Virginia: 220 real roads, four per county, loaded one county at a time
let WV = null; const wvCache = new Map(), REAL = {}; // REAL: each state's county index, by its data folder; WV: the one in use
const isWV = () => LOCATIONS[S.loc].real === true;
const realKey = () => LOCATIONS[S.loc].id; // 'wva' for West Virginia, so its saved best times still match
const realDir = () => LOCATIONS[S.loc].dir || 'wv';
// the county index of the chosen state; each state remembers its own county
function useReal(prev) {
  S.countyBy = S.countyBy || {};
  if (prev && LOCATIONS[prev] && LOCATIONS[prev].real === true) S.countyBy[LOCATIONS[prev].id] = S.county;
  if (!isWV()) return;
  WV = REAL[realDir()] || null;
  const c = S.countyBy[realKey()]; if (prev != null) S.county = c != null ? c : realKey() === 'wva' ? 19 : 0;
  if (WV && !WV[S.county]) S.county = 0;
}
const isWVI = () => LOCATIONS[S.loc].real === 'interstate';
let WVI = null; const wviCache = new Map();
async function loadWVIndex() {
  for (const d of [...new Set(LOCATIONS.filter(l => l.real === true).map(l => l.dir || 'wv'))]) { try { const r = await fetch(`data/${d}/index.json`); if (r.ok) REAL[d] = await r.json(); } catch (e) { /* that state is missing */ } }
  useReal();
  try { const r = await fetch('data/wvi/index.json'); if (r.ok) WVI = await r.json(); } catch (e) { WVI = null; }
}
const decodeRoute = r => { if (!r.pts) { const d = r.d, pts = []; let x = d[0], z = d[1]; pts.push([x / 10, z / 10]); for (let k = 2; k < d.length; k += 2) { x += d[k]; z += d[k + 1]; pts.push([x / 10, z / 10]); } r.pts = pts; } return r; };
async function wviStage() {
  const f = WVI[S.stage].file;
  let r = wviCache.get(f);
  if (!r) { r = await (await fetch('data/wvi/' + f)).json(); wviCache.set(f, r); }
  return decodeRoute(r);
}
async function wvStage() {
  const c = WV[S.county], key = realDir() + '/' + c.file;
  let recs = wvCache.get(key);
  if (!recs) { recs = await (await fetch('data/' + key)).json(); wvCache.set(key, recs); }
  const r = recs[S.stage] || recs[0];
  if (!r.pts) { const d = r.d, pts = []; let x = d[0], z = d[1]; pts.push([x / 10, z / 10]); for (let k = 2; k < d.length; k += 2) { x += d[k]; z += d[k + 1]; pts.push([x / 10, z / 10]); } r.pts = pts; }
  return r;
}
const stageSeed = () => isWVI() ? (hashStr('wvi:' + S.stage) % 90000) + 10000 : isWV() ? (hashStr(realKey() + ':' + S.county + ':' + S.stage) % 90000) + 10000 : S.seed != null ? S.seed : (hashStr(LOCATIONS[S.loc].id + ':' + S.stage) % 90000) + 10000;
const stageName = () => isWVI() ? (WVI ? WVI[S.stage]?.name ?? '' : 'Interstate') : isWV() ? (WV ? `${WV[S.county].county}: ${WV[S.county].stages[S.stage]?.name ?? ''}` : LOCATIONS[S.loc].name) : S.seed != null ? `Stage ${S.seed}` : LOCATIONS[S.loc].stages[S.stage];
const stageKey = () => isWVI() ? `wvi-${S.stage}` : isWV() ? `${realKey()}-${S.county}-${S.stage}` : LOCATIONS[S.loc].id + '-' + stageSeed();
let building = false, pending = false;
async function loadStage() {
  if (building) { pending = true; return; }
  const mid = race && ['race', 'countdown', 'finished'].includes(state) ? { i: carIdx, t: rec.length } : null; // a graphics change in the middle of a stage
  building = true; $('goBtn').disabled = true; $('gen').hidden = false; if (carMesh) carMesh.root.visible = false;
  let loc = LOCATIONS[S.loc], route = null;
  if (loc.real === 'interstate') {
    try { route = (await wviStage()).pts; }
    catch (e) { console.warn('Interstate run failed to load', e); S.loc = 0; loc = LOCATIONS[0]; renderMenu(); }
  } else if (loc.real) {
    try { const r = await wvStage(); route = r.pts; if (r.surface === 'tarmac') loc = { ...loc, ...WV_TARMAC }; }
    catch (e) { console.warn(LOCATIONS[S.loc].name + ' stage failed to load', e); S.loc = 0; loc = LOCATIONS[0]; renderMenu(); }
  }
  loc = seasonLoc(loc);
  await world.build({ loc, seed: stageSeed(), quality: Q, route }, (p, t) => { $('genBar').style.width = (p * 100) + '%'; $('genTxt').textContent = t; if (!booted) bootProg(0.25 + p * 0.7, t); });
  if (pending) { pending = false; building = false; return loadStage(); }
  $('gpuInfo').textContent = world.gpu && world.gpu.ok
    ? `WebGPU compute is on (${world.gpu.name}). Last terrain build: ${Math.round(world.terrainMs)} ms on the GPU.`
    : `WebGPU isn't available in this browser, so stages are built in JavaScript (last terrain build: ${Math.round(world.terrainMs)} ms).`;
  // put the car on the new start line before anything simulates again; physics stays frozen until then
  skids.clear(); particles.clear();
  world.setArt(artNow()); stageGround = groundKey();
  applyAtmosphere();
  buildMinimap();
  if (mid) { carIdx = clamp(mid.i, 2, world.n - 3); resetCar(0); syncCar(0); } else placeAtStart();
  rig.init = false; flat.reset(); carMesh.root.visible = true;
  // settings changes held back during the last stage happen now, behind the loading screen
  if (pendingStep) { pendingStep = false; stepDown(); }
  if (slowStage && pr > 0.7) { pr = Math.max(0.7, +(pr - 0.1).toFixed(2)); applyPR(); } else if (!slowStage && goodSecs >= 20 && pr < prMax) { pr = Math.min(prMax, +(pr + 0.1).toFixed(2)); applyPR(); } goodSecs = 0; sinceRes = 99; slowStage = false;
  // the drone and the people, animals and props along the road are compiled now too, so nothing stalls when they first appear
  if (window.RallyLife && !life) { life = window.RallyLife.create(THREE, scene); window.__apexLife = life; }
  if (life) { const p = camera.position, d = _v1.set(0, 0, -6).applyQuaternion(camera.quaternion); life.warm(p.x + d.x, p.y + d.y, p.z + d.z); }
  if (drone) { drone.attach(scene); drone.group.visible = true; drone.group.position.copy(veh.pos).y += 3; }
  try { await renderer.compileAsync(scene, viewCam()); } catch (e) {}
  if (life) life.unwarm(); if (drone) drone.group.visible = false;
  building = false;
  if (pending) { pending = false; return loadStage(); }
  $('gen').hidden = true; $('goBtn').disabled = false;
  renderSelInfo();
}

// ---------------- input ----------------
const input = {
  keys: new Set(), steer: 0, throttle: 0, brake: 0, hb: false, touch: {}, analog: false, gpPrev: [], camX: 0, camY: 0, lookBack: false,
  update(dt) {
    const k = this.keys, t = this.touch;
    let left = k.has('ArrowLeft') || k.has('KeyA') || t.left, right = k.has('ArrowRight') || k.has('KeyD') || t.right;
    let up = k.has('ArrowUp') || k.has('KeyW') || t.gas, down = k.has('ArrowDown') || k.has('KeyS') || t.brake;
    let hb = k.has('Space') || t.hb;
    let gs = 0, gt = 0, gb = 0, ga = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const pressed = i => p.buttons[i]?.pressed && !this.gpPrev[i], released = i => !p.buttons[i]?.pressed && this.gpPrev[i];
      if (!padSeen) { padSeen = true; $('padHint').hidden = false; }
      const btn = i => !!p.buttons[i]?.pressed, dz = (v, d = 0.15) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
      const ui = padUI();
      this.camX = 0; this.camY = 0; this.lookBack = false;
      if (state === 'replay' && !paused) padReplay(p, pressed, dt);
      else if (photo) padPhoto(p, pressed, dt, dz);
      else if (ui) padMenu(p, ui, pressed, dt);
      else {
        // driving, laid out like EA SPORTS WRC
        const ax = p.axes[0] || 0; gs = Math.abs(ax) > 0.1 ? -Math.sign(ax) * (Math.abs(ax) - 0.1) / 0.9 : 0;
        gt = p.buttons[7]?.value || 0; gb = p.buttons[6]?.value || 0;
        if (gt < 0.04) gt = 0; if (gb < 0.04) gb = 0; // resting triggers on some pads report a little pressure
        if (btn(1)) hb = true;                                   // B: handbrake
        if (pressed(0)) shiftGear(1); if (pressed(2)) shiftGear(-1); // A / X: shift up / down
        if (pressed(3)) onKey('KeyC');                           // Y: change view; hold it to go back to the first view
        if (btn(3)) { this.yT = (this.yT || 0) + dt; if (this.yT > 0.7 && !this.yDone) { this.yDone = true; firstView(); } } else { this.yT = 0; this.yDone = false; }
        this.camX = dz(p.axes[2] || 0); this.camY = dz(p.axes[3] || 0); // right stick: move the camera
        this.lookBack = btn(11);                                 // click right stick: look back
        if (pressed(5)) onKey('KeyL');                           // RB: headlights
        if (pressed(4)) onKey('KeyI');                           // LB: wipers
        if (pressed(13)) onKey('KeyR');                          // D-pad down: reset vehicle
        if (pressed(12)) onKey('KeyG');                          // D-pad up: repair puncture
        if (pressed(10)) showMsg('<small>NO ONE ELSE ON THE RADIO IN A SOLO STAGE</small>', 1200); // click left stick: push to talk
        if (pressed(9)) onKey('Escape');                         // Menu: pause
        if (pressed(8)) onKey('KeyH');                           // View: show or hide the HUD
        if (pressed(14)) stepLook(1); if (pressed(15)) onKey('KeyT'); // D-pad left: film style, right: 2D / 3D
        if (Math.abs(gs) > 0.01 || gt > 0.02 || gb > 0.02) this.analog = true;
      }
      this.gpPrev = p.buttons.map(b => b.pressed);
      break;
    }
    const digital = (left ? 1 : 0) - (right ? 1 : 0);
    if (digital !== 0) this.analog = false;
    if (this.analog) this.steer += (gs - this.steer) * Math.min(1, dt * 20);
    else {
      const target = digital, rate = target === 0 ? 7 : (Math.sign(target) !== Math.sign(this.steer) ? 9 : 4.2);
      this.steer += clamp(target - this.steer, -rate * dt, rate * dt);
    }
    const thrT = Math.max(up ? 1 : 0, gt), brkT = Math.max(down ? 1 : 0, gb);
    this.throttle += clamp(thrT - this.throttle, -dt * 8, dt * 6);
    this.brake += clamp(brkT - this.brake, -dt * 10, dt * 8);
    this.hb = hb;
  },
};
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || (e.target.tagName === 'SELECT' && e.code !== 'Escape' && (paused || state === 'menu'))) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!e.repeat) onKey(e.code);
  input.keys.add(e.code);
});
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => input.keys.clear());
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); input.touch[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
  const off = e => { input.touch[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
}

// ---------------- controller in the menus: D-pad or stick to move, A select, B back, LB/RB tabs, Start go ----------------
let padSeen = false, padFocus = null;
const padNav = { dir: null, t: 0 };
function padUI() {
  if (!$('results').hidden) return $('results');
  if (!$('pause').hidden) return $('pause');
  if (state === 'menu' && !$('menu').hidden) return $('menu');
  return null;
}
function padItems(root) {
  return [...root.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null && b.getClientRects().length);
}
function padSetFocus(el) {
  if (padFocus && padFocus !== el) padFocus.classList.remove('padf');
  padFocus = el; if (!el) return;
  el.classList.add('padf'); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
// a controller always starts at the top of whatever is open, with its list scrolled back up,
// and moves down from there
function padTop(box) {
  const pane = box.querySelector('.pane:not([hidden])') || box;
  pane.scrollTop = 0;
  const items = padItems(pane).filter(b => !b.closest('#tabs'));
  items.sort((a, b) => { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (r.top - q.top) || (r.left - q.left); });
  return items[0] || null;
}
function padStart(root) {
  if (root.id === 'menu') return padTop($('menu')) || $('goBtn');
  if (pauseSet) return padTop($('pSet')) || $('pSetBack');
  const items = padItems(root);
  items.sort((a, b) => { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (r.top - q.top) || (r.left - q.left); });
  return items[0];
}
function padMove(root, dx, dy) {
  const items = padItems(root);
  if (!padFocus || !root.contains(padFocus) || padFocus.offsetParent === null) { padSetFocus(padStart(root)); return; }
  const a = padFocus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bs = Infinity;
  for (const b of items) {
    if (b === padFocus) continue;
    const r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
    const along = (bx - ax) * dx + (by - ay) * dy, across = Math.abs((bx - ax) * dy - (by - ay) * dx);
    if (along < 6) continue;
    const sc = along + across * 2.4;
    if (sc < bs) { bs = sc; best = b; }
  }
  if (best) padSetFocus(best);
}
function padTab(step) {
  const tabs = [...$('tabs').children], i = tabs.findIndex(t => t.classList.contains('on'));
  const t = tabs[(i + step + tabs.length) % tabs.length]; t.click();
  padSetFocus(padTop($('tab-' + t.dataset.tab)) || t);
}
function padPress(el) {
  const parent = el.parentElement, data = { ...el.dataset }, keys = Object.keys(data);
  el.click();
  if (!document.contains(el) && parent && keys.length) { // the list was redrawn: find the same choice again
    const again = [...parent.querySelectorAll('button')].find(b => keys.every(k => b.dataset[k] === data[k]));
    if (again) padSetFocus(again);
  }
}
function padMenu(p, root, pressed, dt) {
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
  let dir = null;
  if (p.buttons[12]?.pressed || ay < -0.55) dir = 'u'; else if (p.buttons[13]?.pressed || ay > 0.55) dir = 'd';
  else if (p.buttons[14]?.pressed || ax < -0.55) dir = 'l'; else if (p.buttons[15]?.pressed || ax > 0.55) dir = 'r';
  if (dir !== padNav.dir) { padNav.dir = dir; padNav.t = 0.38; if (dir) step(dir); }
  else if (dir) { padNav.t -= dt; if (padNav.t <= 0) { padNav.t = 0.11; step(dir); } }
  function step(d) { padMove(root, d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? -1 : d === 'd' ? 1 : 0); }
  // right stick scrolls long lists
  const ry = p.axes[3] || 0;
  if (Math.abs(ry) > 0.2) { const pane = root.querySelector('.pane:not([hidden])') || root.querySelector('.card'); if (pane) pane.scrollTop += ry * dt * 900; }
  const fresh = !padFocus || !root.contains(padFocus) || padFocus.offsetParent === null;
  if (fresh && (pressed(0) || pressed(1))) { padSetFocus(padStart(root)); return; } // the first press only shows where you are
  if (pressed(0) && !fresh) padPress(padFocus);
  if (root.id === 'menu') {
    if (pressed(4)) padTab(-1); if (pressed(5)) padTab(1);
    if (pressed(9) && !building) { padSetFocus(null); startRace(); }
    if (pressed(1)) padSetFocus([...$('tabs').children].find(t => t.classList.contains('on')));
    if (pressed(3)) $('randBtn').click();
  } else if (root.id === 'pause') {
    if (pressed(1) && pauseSet) pauseSettings(false);
    else if (pressed(1) || pressed(9)) { padSetFocus(null); setPaused(false); }
  } else if (root.id === 'results') {
    if (pressed(9)) { padSetFocus(null); $('rRetry').click(); }
    if (pressed(1)) { padSetFocus(null); $('rMenu').click(); }
  }
}

// ---------------- camera rig ----------------
// ---------------- camera rig: 324 views from cameras.js ----------------
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _o = new THREE.Vector3(), _upY = new THREE.Vector3(0, 1, 0);
const rig = {
  pos: new THREE.Vector3(), yaw: 0, shake: 0, init: false, orbit: 0, mountQ: new Map(), trk: null,
  update(dt, idx) {
    const spec = CAMS[idx] || CAMS[0];
    const p = veh.pos, q = veh.q, vv = veh.vel;
    const fw = _v1.set(0, 0, 1).applyQuaternion(q);
    const yawCar = Math.atan2(fw.x, fw.z), sp = Math.hypot(vv.x, vv.z);
    const yawVel = sp > 3 ? Math.atan2(vv.x, vv.z) : yawCar;
    const target = yawCar + wrapAngle(yawVel - yawCar) * (spec.follow ?? 0.38) * clamp(sp / 12, 0, 1);
    if (!this.init) this.yaw = target;
    this.yaw += wrapAngle(target - this.yaw) * Math.min(1, dt * 5);
    const sh = this.shake; this.shake *= Math.exp(-dt * 6);
    const n = performance.now() / 1000;
    const jx = (Math.sin(n * 37) + Math.sin(n * 53)) * 0.5 * sh, jy = (Math.sin(n * 41) + Math.sin(n * 29)) * 0.5 * sh;
    let fov = 60 + clamp(sp / 55, 0, 1) * 14;
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    const sk = Math.max(1, veh.dims.L / 4.2); // big vehicles: pull the outside cameras back and up
    const follow = (want, k, ky = k * 0.5) => {
      if (!this.init) this.pos.copy(want);
      const a = 1 - Math.exp(-dt * k), b = 1 - Math.exp(-dt * ky);
      this.pos.x += (want.x - this.pos.x) * a; this.pos.z += (want.z - this.pos.z) * a; this.pos.y += (want.y - this.pos.y) * b;
      const g = world.height(this.pos.x, this.pos.z) + 0.45; if (this.pos.y < g) this.pos.y = g;
      camera.position.copy(this.pos);
    };
    switch (spec.t) {
      case 'chase':
        follow(_v2.set(p.x - dx * spec.d * sk - dz * (spec.side || 0) * sk, p.y + spec.h * sk, p.z - dz * spec.d * sk + dx * (spec.side || 0) * sk), spec.k);
        camera.position.x += jx * 0.05; camera.position.y += jy * 0.05;
        camera.lookAt(p.x + dx * 3 * sk, p.y + 0.85 * sk * Math.min(1, spec.h / 1.5), p.z + dz * 3 * sk);
        if (spec.fov) fov = spec.fov + clamp(sp / 55, 0, 1) * 6;
        break;
      case 'orbit': {
        const yw = this.yaw + spec.yaw;
        follow(_v2.set(p.x - Math.sin(yw) * spec.d * sk, p.y + spec.h * sk, p.z - Math.cos(yw) * spec.d * sk), 9);
        camera.lookAt(p.x, p.y + (spec.lookH ?? 0.35), p.z); fov = spec.fov || 52;
        break;
      }
      case 'heli': {
        const rx = -dz, rz = dx; // right of travel
        follow(_v2.set(p.x - dx * spec.back + rx * spec.side, p.y + spec.h, p.z - dz * spec.back + rz * spec.side), 2.5, 1.5);
        camera.lookAt(p.x, p.y, p.z); fov = spec.fov || 45;
        break;
      }
      case 'drone':
        if (drone) { fov = drone.view(camera, { x: p.x, y: p.y, z: p.z, yaw: yawCar }); break; }
        follow(_v2.set(p.x - dx * 10, p.y + 6, p.z - dz * 10), 3); camera.lookAt(p.x, p.y, p.z); fov = 50;
        break;
      case 'top':
        follow(_v2.set(p.x, p.y + spec.h, p.z), 6, 6);
        camera.up.set(dx, 0, dz); camera.lookAt(p.x + dx * 0.01, p.y, p.z + dz * 0.01); camera.up.set(0, 1, 0);
        fov = 50;
        break;
      case 'track': {
        const s = world.along(p.x, p.z, carIdx), k = Math.floor((s + spec.spacing * 0.3) / spec.spacing);
        if (!this.trk || this.trk.k !== k || this.trk.spacing !== spec.spacing) {
          const cs = clamp(k * spec.spacing + spec.spacing * 0.4, 0, world.S[world.n - 1]), i = clamp(Math.round(cs / 2), 0, world.n - 1);
          const sideS = k % 2 ? 1 : -1, h = world.HD[i], lat = sideS * (world.hw + 2.6 + (k % 3) * 1.2); // inside the tree line
          const x = world.X[i] - Math.cos(h) * lat, z = world.Z[i] + Math.sin(h) * lat;
          this.trk = { k, spacing: spec.spacing, pos: new THREE.Vector3(x, world.height(x, z) + 1.5 + (k % 4) * 0.9, z) };
        }
        camera.position.copy(this.trk.pos); camera.lookAt(p.x, p.y + 0.3, p.z);
        fov = clamp(2 * Math.atan(spec.zoom / camera.position.distanceTo(p)) * 180 / Math.PI, 6, 60);
        break;
      }
      default: { // onboard mounts, rigid to the body
        let mq = this.mountQ.get(spec);
        if (!mq) {
          _m1.lookAt(_o.set(0, 0, 0), _v2.set(spec.look[0], spec.look[1], spec.look[2]), _upY); // camera looks along +look
          mq = new THREE.Quaternion().setFromRotationMatrix(_m1); this.mountQ.set(spec, mq);
        }
        const off = spec.p(veh.dims);
        camera.position.set(off[0], off[1], off[2]).applyQuaternion(q).add(p);
        camera.quaternion.copy(q).multiply(mq);
        camera.rotateX(jy * 0.004); camera.rotateZ(jx * 0.004);
        fov = (spec.fov || 64) + clamp(sp / 55, 0, 1) * 8;
      }
    }
    this.init = true;
    this.setFov(lerp(camera.fov, fov, Math.min(1, dt * 3)));
  },
  setFov(f) { if (Math.abs(f - camera.fov) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); updatePointScale(); } },
};

// ---------------- game state ----------------
let testLook = null; // test hook: point the camera along a direction
let state = 'boot', booted = false, paused = false, photo = false, hudOff = false;
let oobT = 0, flyT = 0, lastFly = '', race = null, rec = [], recT = 0, ghost = null, replay = null, cdT = 0, noteIdx = 0, finT = 0, flipT = 0, lastBeep = 0;
const DT = 1 / 240;
let acc = 0, clockT = 0;
// render interpolation: physics runs at a fixed 240 Hz, the screen at whatever the display does (60, 120, 144...).
// Each frame shows the car where it is between the last two physics steps, so it moves the same distance every
// frame instead of 3 steps one frame and 5 the next. The physics state is put back before the next steps.
const ip = { prevP: new THREE.Vector3(), prevQ: new THREE.Quaternion(), physP: new THREE.Vector3(), physQ: new THREE.Quaternion(), shownP: new THREE.Vector3(), shownQ: new THREE.Quaternion(), on: false };
function restorePhysics() {
  if (!ip.on || !veh) return; ip.on = false;
  if (veh.pos.equals(ip.shownP) && veh.q.equals(ip.shownQ)) { veh.pos.copy(ip.physP); veh.q.copy(ip.physQ); } // unless something placed the car meanwhile
}
function showInterpolated() {
  const a = acc / DT;
  if (ip.disabled || ip.prevP.distanceToSquared(veh.pos) > 25) return; // a reset or teleport: show where it is now
  ip.physP.copy(veh.pos); ip.physQ.copy(veh.q);
  veh.pos.lerpVectors(ip.prevP, ip.physP, a); veh.q.slerpQuaternions(ip.prevQ, ip.physQ, a);
  ip.shownP.copy(veh.pos); ip.shownQ.copy(veh.q); ip.on = true;
}
const fmt = t => { if (t == null || !isFinite(t)) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
const fmtD = d => (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2);

function showMsg(html, ms = 1200) { const el = $('hMsg'); el.innerHTML = html; clearTimeout(showMsg.t); if (ms) showMsg.t = setTimeout(() => { el.innerHTML = ''; }, ms); }

function bestFor(key) { return store.get('best.' + key, null); }
function saveBest(key, data) {
  const list = store.get('ghostKeys', []).filter(k => k !== key); list.push(key);
  while (list.length > 14) { const old = list.shift(); try { localStorage.removeItem('apexrally.best.' + old); } catch (e) {} }
  if (!store.set('best.' + key, data)) { data.g = null; store.set('best.' + key, data); }
  store.set('ghostKeys', list);
}

function startRace() {
  mud.level = 0; mud.shown = -1; mudTick(0);
  audio.init(); audio.setMuted(!S.sound); audio.voice = S.voice; audio.setEngine(carCls.sound, carCls);
  $('menu').hidden = true; $('results').hidden = true; $('pause').hidden = true; $('replayBar').hidden = true;
  $('hud').hidden = false; $('touch').hidden = !isTouch;
  camera.clearViewOffset();
  skids.clear(); particles.clear();
  placeAtStart();
  race = { t: 0, pen: 0, splits: [], top: 0, s: world.startS - 10, resets: 0 };
  rec = []; recT = 0; noteIdx = 0; finT = 0; flipT = 0;
  const b = bestFor(stageKey());
  ghost = b && b.g ? b : null;
  if (ghost) {
    if (ghostDefIdx !== ghost.car || !ghostMesh) {
      if (ghostMesh) { scene.remove(ghostMesh.root); disposeObj(ghostMesh.root); }
      { const gd = CARS[ghost.car] || CARS[0], gopt = { ghost: true, fwdBias: classModel(gd.cls).fwdBias }, ok = isModelCar(gd) && modelReady(gd);
        ghostMesh = ok ? buildModelCar(gd, gopt) : buildCar(gd, gopt); ghostDefIdx = isModelCar(gd) && !ok ? -1 : ghost.car; if (isModelCar(gd) && !ok) loadModel(gd).catch(() => {}); }
      scene.add(ghostMesh.root);
    }
    ghostMesh.root.visible = true;
  } else if (ghostMesh) ghostMesh.root.visible = false;
  $('hGhost').style.display = ghost ? 'block' : 'none';
  $('hStage').textContent = `${LOCATIONS[S.loc].name} · ${stageName()}`;
  $('hDelta').textContent = ''; $('hNotes').innerHTML = ''; lastNotesKey = '';
  for (const u of $('hProg').querySelectorAll('u')) u.remove();
  for (const s of world.splits) { const u = document.createElement('u'); u.style.left = ((s - world.startS) / (world.finishS - world.startS) * 100) + '%'; $('hProg').appendChild(u); }
  $('hHint').textContent = isTouch ? '' : 'Space handbrake · V camera · 0 first view · [ ] style · T 2D / 3D · R reset · Esc pause';
  rig.init = false; flat.reset(); state = 'countdown'; cdT = 3.6; lastBeep = 4;
  // the first time a stage is driven, a camera flies down the opening stretch towards the start before the countdown
  flyT = 0; if (!isFlat() && lastFly !== stageKey()) { lastFly = stageKey(); flyT = 4.2; cdT += flyT; } paused = false;
  if (world.notes[0]) setTimeout(() => state === 'countdown' && audio.say('Stage ' + stageName() + '. ' + world.notes[0].text), 300);
}

function finishRace() {
  state = 'finished'; finT = 0;
  const total = race.t + race.pen;
  audio.beep(1320, 0.4);
  showMsg(`${fmt(total)}<small>FLYING FINISH</small>`, 2400);
  const key = stageKey(), best = bestFor(key);
  const isBest = !best || total < best.t;
  race.total = total; race.best = best; race.isBest = isBest;
  if (isBest) {
    const g = [];
    for (let k = 0; k < rec.length; k += 11 * 2) for (let j = 0; j < 11; j++) g.push(Math.round(rec[k + j] * 100) / 100);
    saveBest(key, { t: total, splits: race.splits, car: S.car, g, rate: 10 });
  }
  setTimeout(showResults, 2600);
}
function showResults() {
  if (state !== 'finished') return;
  state = 'results';
  const r = race, b = r.best;
  $('resStage').textContent = `${LOCATIONS[S.loc].name} · ${stageName()} · ${CARS[S.car].name}`;
  $('resTime').textContent = fmt(r.total);
  $('resDelta').innerHTML = !b ? '<span class="good">First time on this stage</span>' : r.isBest ? `<span class="good">New stage record ${fmtD(r.total - b.t)}</span>` : `<span class="bad">${fmtD(r.total - b.t)} off your best ${fmt(b.t)}</span>`;
  const rows = [];
  r.splits.forEach((t, k) => rows.push([`Split ${k + 1}`, fmt(t) + (b && b.splits && b.splits[k] ? ` <span class="${t <= b.splits[k] ? 'good' : 'bad'}">${fmtD(t - b.splits[k])}</span>` : '')]));
  rows.push(['Top speed', spdText(r.top)]); rows.push(['Penalties', r.pen ? `+${r.pen} s (${r.resets} reset${r.resets > 1 ? 's' : ''})` : 'None']);
  rows.push(['Damage', veh.damage > 0.005 ? Math.round(veh.damage * 100) + '%' : 'None']);
  rows.push(['Stage length', (world.finishS - world.startS > 0 ? ((world.finishS - world.startS) / 1000).toFixed(2) : '0') + ' km']);
  $('resRows').innerHTML = rows.map(([a, c]) => `<div><span>${a}</span><span>${c}</span></div>`).join('');
  $('results').hidden = false; $('touch').hidden = true;
  renderStageList();
}
const spdText = v => S.units === 'mph' ? Math.round(v * 2.237) + ' mph' : Math.round(v * 3.6) + ' km/h';

function resetCar(pen = 5) {
  const i = clamp(world.nearestIdx(veh.pos.x, veh.pos.z, carIdx, 60), 2, world.n - 3);
  const h = world.HD[i];
  restorePhysics(); ip.on = false;
  veh.place(world.X[i], world.Y[i] + veh.dims.cogH + 0.35, world.Z[i], h, true);
  ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); acc = 0;
  carIdx = i; flipT = 0;
  for (let w = 0; w < 4; w++) skids.lift(w);
  if (race && state === 'race' && pen) { race.pen += pen; race.resets++; showMsg(`+${pen}s<small>RESET</small>`, 1200); }
}

function toMenu() {
  tyreT = 0;
  if (pauseSet) pauseSettings(false);
  state = 'menu'; paused = false; photo = false;
  $('hud').hidden = true; $('touch').hidden = true; $('pause').hidden = true; $('results').hidden = true; $('replayBar').hidden = true; $('photoHint').hidden = true;
  $('menu').hidden = false; audio.stopVoice();
  if (ghostMesh) ghostMesh.root.visible = false;
  placeAtStart(); rig.init = false; flat.reset();
  renderMenu();
}

let pauseSet = false;
function pauseSettings(on) {
  const pane = $('tab-opts'); pauseSet = on;
  if (on) { $('pSetBody').appendChild(pane); pane.hidden = false; pane.scrollTop = 0; renderTod(); renderQ(); renderCams(); syncChips(); }
  else { $('tab-car').after(pane); pane.hidden = !$('tabs').querySelector('[data-tab="opts"]').classList.contains('on'); }
  $('pMain').hidden = on; $('pSet').hidden = !on; $('pause').classList.toggle('set', on);
  padSetFocus(padSeen ? (on ? padStart($('pause')) : $('pSettings')) : null); // a controller keeps its place
}
function setPaused(p) {
  if (!['race', 'countdown', 'finished'].includes(state)) return;
  if (!p && building) return; // the stage is being rebuilt after a graphics change
  if (pauseSet) pauseSettings(false);
  paused = p; $('pause').hidden = !p;
  if (p) { $('pauseSub').textContent = `${stageName()} · ${fmt(race.t + race.pen)}`; syncChips(); audio.stopVoice(); }
  photo = false; $('photoHint').hidden = true;
}

function setCam(i) {
  if (is2D()) {
    const was = isFlat(), n = ALL2D.length;
    S.v2 = (i + n) % n; saveSettings();
    if (was !== isFlat()) applyMode(); else if (was) { setupShadow(); flat.reset(); } else { rig.init = false; rig.trk = null; }
    if (state !== 'menu') showMsg(`<small>2D · ${esc(ALL2D[S.v2].name.toUpperCase())} · ${S.v2 + 1}/${n}</small>`, 1100);
    renderCams(); return;
  }
  S.cam = (i + CAMS.length) % CAMS.length; saveSettings(); rig.init = false; rig.trk = null;
  if (state !== 'menu') showMsg(`<small>${esc(CAMS[S.cam].name.toUpperCase())} · ${S.cam + 1}/${CAMS.length}</small>`, 1100);
  renderCams();
}
function stepCam(d) { if (!paused) setCam((is2D() ? S.v2 : S.cam) + d); }
// back to the first view (Chase) in one go: 0 or Home on the keyboard, hold Y on a controller, hold the CAM button
function firstView() { setCam(0); camTurn.yaw = 0; camTurn.pitch = 0; }
// the drone flies during a run and in replays, and is hidden in its own view and on the flat map
function lifeRegion(loc) {
  if (loc.surface === 'snow' || loc.ice) return 'snow';
  const tr = loc.trees || {}, ty = tr.types || [];
  if (ty.includes('eucalyptus') && (loc.grass || {}).density > 1) return 'tropical';
  if ((tr.density || 0) < 0.25 && (loc.rocks || 0) > 0.5) return 'desert';
  if ((loc.amp || 0) >= 100) return 'mountain';
  if ((tr.density || 0) < 0.7) return 'farm';
  return loc.water > 0.18 ? 'coast' : 'forest';
}
function flyLife(dt) {
  mudTick(dt);
  if (!window.RallyLife || !world.X) return;
  const on = !isFlat() && !!veh && ['race', 'countdown', 'finished', 'replay'].includes(state);
  if (!life) { life = window.RallyLife.create(THREE, scene); window.__apexLife = life; }
  if (!on) { life.visible = false; return; }
  if (lifeX !== world.X) { lifeX = world.X; lifeRoad = window.RallyLife.polyRoad(world.X, world.Z, (x, z, s) => s != null && world.surfaceY ? world.surfaceY(x, z, clamp(Math.round(s / 2), 0, world.n - 1)) : world.height(x, z)); life.setRoad(lifeRoad); }
  life.visible = true;
  const fw = _v1.set(0, 0, 1).applyQuaternion(veh.q), loc = world.loc || LOCATIONS[S.loc], wx = wxNow();
  life.update(dt, { x: veh.pos.x, y: veh.pos.y - 0.35, z: veh.pos.z, yaw: Math.atan2(fw.x, fw.z), v: state === 'replay' ? Math.abs(pose.speed) : Math.abs(veh.speed), air: !!veh.airborne, scrape: veh.scrape || 0, L: veh.dims.L, W: veh.dims.W },
    { hw: world.hw, wet: !!loc.wet || (wx.rain || 0) > 0.2, storm: (wx.rain || 0) >= 0.7, night: nightLevel, region: lifeRegion(loc), roadLift: 0.12, surface: loc.surface === 'tarmac' ? 'tarmac' : 'gravel', gravelCol: parseInt(String((loc.road || {}).base || '#a08a6c').slice(1), 16), wind: (wx.rain || 0) > 0.5 ? 1 : 0.5, camera: isFlat() || photo ? null : camera, sunDir: [lightDir.x, lightDir.y, lightDir.z], forest: lifeRegion(loc) === 'forest', fog: (wx.fog || 1) > 1.5, lite: Q.extras === 'light' });
  if (life.rumble && state === 'race') rig.shake = Math.min(3, rig.shake + life.rumble * dt * 4);
  if (world.grassCar) { world.grassCar.value.set(veh.pos.x, veh.pos.z, 1); const w = life.washAt; world.grassWash.value.set(w ? w[0] : 0, w ? w[1] : 0, w ? w[2] : 0); }
}
function flyDrone(dt) {
  flyLife(dt);
  if (!drone) return;
  const on = !isFlat() && !!veh && ['race', 'countdown', 'finished', 'replay'].includes(state);
  if (!on) { drone.group.visible = false; drone.reset(); return; }
  if (drone.group.parent !== scene) drone.attach(scene);
  const fw = _v1.set(0, 0, 1).applyQuaternion(veh.q);
  drone.update(dt, { x: veh.pos.x, y: veh.pos.y, z: veh.pos.z, yaw: Math.atan2(fw.x, fw.z) }, (x, z) => world.height(x, z));
  drone.group.visible = !(state !== 'replay' && CAMS[camNow()] && CAMS[camNow()].t === 'drone');
}
function stepLook(d) {
  if (!Looks || paused) return;
  const n = Looks.list.length + 1, i = (Looks.list.findIndex(l => l.id === Looks.id) + 1 + d + n) % n - 1, l = Looks.list[i]; // wraps round, with Off between the last and the first
  useLook(l ? l.id : 'off');
  if (state !== 'menu') showMsg(`<small>STYLE · ${l ? `${esc(l.name.toUpperCase())} · ${i + 1}/${Looks.list.length}` : 'OFF'}</small>`, 1100);
}
// switch between 3D and 2D at any time, even in the middle of a stage
const artNow = () => isFlat() ? 'flat' : is2D() ? '2d' : '3d';
function applyMode() {
  const on = isFlat();
  sky.visible = !on; stars.visible = !on && timeKey() === 'night';
  skids.mesh.material = isDrawn() ? flatSkids : skids.gloss;
  snowfall.spread.value = on ? 2.6 : 1; snowfall.size.value = on ? 0.2 : 0.07;
  if (world.T) { world.setArt(artNow()); applyAtmosphere(); }
  rig.init = false; rig.trk = null; flat.reset();
  makePipeline(); setupShadow();
}
function setMode(m) {
  if (m === S.mode) return;
  if (m === '2d') S.v2 = S.cam; else if (S.v2 < CAMS.length) S.cam = S.v2; // the same view carries over
  S.mode = m; saveSettings(); applyMode(); renderModes(); renderCams();
  if (state !== 'menu') showMsg(`<small>${is2D() ? '2D' : '3D'} MODE</small>`, 1100);
}
function renderModes() {
  for (const id of ['modeRow', 'modeRow2', 'pMode']) $(id).innerHTML = [['3d', '3D'], ['2d', '2D']].map(([k, l]) => `<button class="chip${S.mode === k ? ' on' : ''}" data-m="${k}" aria-pressed="${S.mode === k}">${l}</button>`).join('');
  $('photoHint').textContent = isFlat() ? 'Photo mode · drag to turn · scroll or pinch to zoom · Esc to return' : 'Photo mode · drag to orbit · scroll or pinch to zoom · Esc to return';
}
// manual gears: the first shift switches the car from automatic
function shiftGear(d) {
  if (!veh || paused || !['race', 'countdown'].includes(state)) return;
  const was = veh.manual; veh.shift(d);
  showMsg(`<small>${was ? '' : 'MANUAL GEARS · '}GEAR ${veh.gear === -1 ? 'R' : veh.gear}</small>`, 800);
}
// punctures: stop, then D-pad up (or J) to fit the spare; it takes 8 seconds and the clock keeps running
let tyreT = 0;
function changeTyre() {
  if (tyreT) return;
  const w = veh.flatTyre;
  if (!w) { showMsg('<small>NO PUNCTURE</small>', 900); return; }
  if (veh.spares <= 0) { showMsg('<small>NO SPARE TYRES LEFT</small>', 1400); return; }
  if (Math.abs(veh.speed) > 2) { showMsg('<small>STOP TO CHANGE THE TYRE</small>', 1200); return; }
  tyreT = 8;
}
const tyreName = w => `${w.front ? 'front' : 'rear'} ${w.left ? 'left' : 'right'}`;
function tyreTick(dt) {
  const X = window.RallyExtras; if (!X || !veh) return;
  if (veh.flatJust) { const w = veh.flatJust; veh.flatJust = null; showMsg(`PUNCTURE<small>${tyreName(w).toUpperCase()}</small>`, 1800); }
  if (tyreT > 0) {
    tyreT -= dt; X.badge('Changing the tyre', `${Math.ceil(Math.max(0, tyreT))} s`);
    if (tyreT <= 0) { tyreT = 0; veh.changeTyre(); showMsg(`<small>SPARE FITTED · ${veh.spares} LEFT</small>`, 1400); }
    return;
  }
  const w = state === 'race' ? veh.flatTyre : null;
  X.badge(w ? `Puncture · ${tyreName(w)}` : '', w ? (veh.spares > 0 ? 'Stop, then D-pad up or J to fit the spare' : 'No spares left') : '');
}
// replays: A pauses, LT / RT rewind and fast-forward, D-pad left / right slower / faster, B or Menu leaves
const RATES = [0.25, 0.5, 1, 2, 4];
function padReplay(p, pressed, dt) {
  if (pressed(0)) replay.hold = !replay.hold;
  if (pressed(14) || pressed(15)) { replay.ri = clamp((replay.ri ?? 2) + (pressed(15) ? 1 : -1), 0, RATES.length - 1); }
  replay.scrub = ((p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0)) * 6;
  if (pressed(1) || pressed(9)) endReplay();
  replayLabel();
}
function replayLabel() { if (!replay) return; $('replayCam').textContent = `${replay.kind || ''} · ${replay.hold ? 'paused' : RATES[replay.ri ?? 2] + '×'}`; }
// photo mode: left stick moves, right stick looks, LT / RT down / up, LB / RB roll, X camera mode, Y reset, View hides the help, B or Menu leaves
function padPhoto(p, pressed, dt, dz) {
  const o = photoCam, lx = dz(p.axes[0] || 0), ly = dz(p.axes[1] || 0), rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
  const up = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0);
  o.yaw -= rx * dt * 1.8; o.pitch = clamp(o.pitch - ry * dt * 1.2, -0.6, 1.45);
  const fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), sp = dt * (o.free ? 6 : 4); // the way the camera faces, and its right
  if (o.free) { o.off.x += (fx * -ly - fz * lx) * sp; o.off.z += (fz * -ly + fx * lx) * sp; }
  else { o.dist = clamp(o.dist + ly * dt * 8, 2.5, 40); o.off.x += -fz * lx * sp; o.off.z += fx * lx * sp; }
  o.off.y = clamp(o.off.y + up * dt * 3, -1, 25);
  if (p.buttons[4]?.pressed) o.roll -= dt * 0.8; if (p.buttons[5]?.pressed) o.roll += dt * 0.8;
  if (pressed(2)) { o.free = !o.free; showMsg(`<small>${o.free ? 'FREE CAMERA' : 'ORBIT CAMERA'}</small>`, 900); }
  if (pressed(3)) photoReset();
  if (pressed(13)) onKey('KeyK'); // D-pad down: cutaway
  if (pressed(8)) $('photoHint').hidden = !$('photoHint').hidden;
  if (pressed(1) || pressed(9)) onKey('Escape');
}
function photoReset() { const o = photoCam, fw = veh.fwdFlat; o.yaw = Math.atan2(fw.x, fw.z) + 2.4; o.pitch = 0.2; o.dist = 7.5; o.roll = 0; o.free = false; o.off.set(0, 0, 0); }
// right stick turns the driving camera round the car; clicking it looks straight back
const camTurn = { yaw: 0, pitch: 0 }, _cq = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cy = new THREE.Vector3(0, 1, 0), _cr = new THREE.Vector3();
function turnCamera(dt) {
  const back = input.lookBack || input.keys.has('KeyB'), ty = back ? Math.PI : -(input.camX || 0) * Math.PI * 0.85, tp = back ? 0 : (input.camY || 0) * 0.5;
  if (!Number.isFinite(camTurn.yaw)) camTurn.yaw = 0; if (!Number.isFinite(camTurn.pitch)) camTurn.pitch = 0;
  camTurn.yaw = back ? ty : camTurn.yaw + (ty - camTurn.yaw) * Math.min(1, dt * 9);
  camTurn.pitch += (tp - camTurn.pitch) * Math.min(1, dt * 9);
  if (Math.abs(camTurn.yaw) < 1e-3 && Math.abs(camTurn.pitch) < 1e-3) return;
  const c = _cv.copy(veh.pos); c.y += 0.6;
  const off = camera.position.clone().sub(c);
  _cq.setFromAxisAngle(_cy, camTurn.yaw); off.applyQuaternion(_cq); camera.quaternion.premultiply(_cq);
  _cr.crossVectors(_cy, off).normalize();
  if (_cr.lengthSq() > 0.5) { _cq.setFromAxisAngle(_cr, camTurn.pitch); off.applyQuaternion(_cq); camera.quaternion.premultiply(_cq); }
  camera.position.copy(c).add(off);
  const g = world.height(camera.position.x, camera.position.z) + 0.35; if (camera.position.y < g) camera.position.y = g;
}
function onKey(code) {
  if (code === 'Escape' || code === 'KeyP') {
    if (photo) { photo = false; $('photoHint').hidden = true; $('pause').hidden = false; $('hud').classList.toggle('off', hudOff); return; }
    if (state === 'replay') { endReplay(); return; }
    if (pauseSet) { pauseSettings(false); return; }
    if (['race', 'countdown', 'finished'].includes(state)) setPaused(!paused);
    return;
  }
  if (code === 'KeyC' || code === 'KeyV') stepCam(input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') ? -1 : 1);
  if ((code === 'Digit0' || code === 'Numpad0' || code === 'Home') && !paused) firstView();
  if (code === 'BracketRight') stepLook(1); if (code === 'BracketLeft') stepLook(-1);
  if (code === 'KeyR' && state === 'race' && !paused && !tyreT) resetCar(5);
  if (code === 'KeyK' && carMesh && carMesh.fromModel) showMsg('<small>NO CUTAWAY FOR THIS CAR</small>', 900);
  else if (code === 'KeyK' && carMesh && window.RallyParts) { cutOn = !cutOn; RallyParts.cutaway(carMesh.model, cutOn); showMsg(`<small>CUTAWAY ${cutOn ? 'ON' : 'OFF'}</small>`, 900); }
  if (code === 'KeyE') shiftGear(1); if (code === 'KeyQ') shiftGear(-1);
  if (code === 'KeyL' && veh && !paused && state !== 'menu') { lightsSet = !(lightsSet ?? nightLevel > 0.5); updateHeadlights(); showMsg(`<small>HEADLIGHTS ${lightsSet ? 'ON' : 'OFF'}</small>`, 900); }
  if (code === 'KeyI' && !paused && state !== 'menu' && window.RallyExtras) RallyExtras.toggleWipers();
  if (code === 'KeyJ' && state === 'race' && !paused) changeTyre();
  if (code === 'KeyH') { hudOff = !hudOff; $('hud').classList.toggle('off', hudOff); }
  if (code === 'KeyT' && !building && !paused) setMode(is2D() ? '3d' : '2d');
  if (code === 'KeyF') { const f = $('hFps'); f.hidden = !f.hidden; }
  if (code === 'Enter' && state === 'menu' && !building) startRace();
}

// ---------------- ghost & replay ----------------
// replays and ghosts are kept at 20 and 10 samples a second. Straight lines between samples showed as small kinks at
// every sample, most of all through corners and on the 10 Hz ghost; a Catmull-Rom curve through the four nearest
// samples gives the car a smooth path and smooth turning, and passes exactly through every recorded point.
const cr = (p0, p1, p2, p3, u) => { const u2 = u * u, u3 = u2 * u; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3); };
const _q4 = [0, 0, 0, 0];
function samplePose(data, rate, t, out) {
  const stride = 11, n = Math.floor(data.length / stride);
  if (!n) return false;
  const f = t * rate, i = Math.floor(f);
  if (i >= n - 1) return false;
  const a = i * stride, b = a + stride, u = f - i;
  const a0 = Math.max(0, i - 1) * stride, b1 = Math.min(n - 1, i + 2) * stride;
  // a sample far from its neighbours is a reset or a recovery: no curve across it
  const jump = (x, y) => Math.abs(data[x + 1] - data[y + 1]) + Math.abs(data[x + 3] - data[y + 3]) > 40;
  if (jump(a, b) || jump(a0, a) || jump(b, b1)) {
    out.p.set(lerp(data[a + 1], data[b + 1], u), lerp(data[a + 2], data[b + 2], u), lerp(data[a + 3], data[b + 3], u));
    out.q.set(data[a + 4], data[a + 5], data[a + 6], data[a + 7]); out.q2.set(data[b + 4], data[b + 5], data[b + 6], data[b + 7]);
    out.q.slerp(out.q2, u).normalize();
  } else {
    out.p.set(cr(data[a0 + 1], data[a + 1], data[b + 1], data[b1 + 1], u), cr(data[a0 + 2], data[a + 2], data[b + 2], data[b1 + 2], u), cr(data[a0 + 3], data[a + 3], data[b + 3], data[b1 + 3], u));
    // the four rotations on the same side as the current one (q and -q are the same turn), then the same curve
    const sg = (k) => (data[k + 4] * data[a + 4] + data[k + 5] * data[a + 5] + data[k + 6] * data[a + 6] + data[k + 7] * data[a + 7]) < 0 ? -1 : 1;
    const s0 = sg(a0), s2 = sg(b), s3 = sg(b1);
    for (let j = 0; j < 4; j++) _q4[j] = cr(s0 * data[a0 + 4 + j], data[a + 4 + j], s2 * data[b + 4 + j], s3 * data[b1 + 4 + j], u);
    out.q.set(_q4[0], _q4[1], _q4[2], _q4[3]).normalize();
  }
  out.steer = lerp(data[a + 8], data[b + 8], u); out.speed = lerp(data[a + 9], data[b + 9], u); out.s = lerp(data[a + 10], data[b + 10], u);
  return true;
}
const pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), steer: 0, speed: 0, s: 0 };

function startReplay() {
  if (!rec.length) return;
  state = 'replay'; replay = { t: 0, data: rec, cam: -1, spin: 0 };
  $('results').hidden = true; $('hud').hidden = true; $('replayBar').hidden = false;
  if (ghostMesh) ghostMesh.root.visible = false;
  particles.clear();
}
function endReplay() { replay = null; $('replayBar').hidden = true; state = 'finished'; showResults(); }

function replayCamera(dt) {
  const s = pose.s, idx = Math.floor((s + 40) / 130);
  const kind = idx % 6 === 4 ? 'heli' : idx % 6 === 2 ? 'onboard' : 'trackside';
  if (idx !== replay.cam) {
    replay.cam = idx;
    const cs = clamp(idx * 130 + 50, 0, world.S[world.n - 1]), i = clamp(Math.round(cs / 2), 0, world.n - 1);
    const side = (idx % 2 ? 1 : -1), h = world.HD[i], lat = side * (world.hw + 2.6 + (idx % 3) * 1.2);
    const x = world.X[i] - Math.cos(h) * lat, z = world.Z[i] + Math.sin(h) * lat;
    replay.camPos = new THREE.Vector3(x, world.height(x, z) + 1.4 + (idx % 4) * 1.2, z);
    replay.kind = kind === 'heli' ? 'Helicopter' : kind === 'onboard' ? 'Onboard' : 'Trackside'; replayLabel();
  }
  if (kind === 'onboard') { rig.update(dt, 2); return; }
  if (kind === 'heli') {
    replay.spin += dt * 0.15;
    camera.position.set(pose.p.x + Math.sin(replay.spin) * 26, pose.p.y + 16, pose.p.z + Math.cos(replay.spin) * 26);
    camera.lookAt(pose.p); rig.setFov(42); return;
  }
  camera.position.copy(replay.camPos);
  camera.lookAt(pose.p.x, pose.p.y + 0.4, pose.p.z);
  const d = camera.position.distanceTo(pose.p);
  rig.setFov(clamp(2 * Math.atan(5.5 / d) * 180 / Math.PI, 8, 55));
}

// ---------------- pace notes HUD ----------------
let lastNotesKey = '';
function noteSVG(nt) {
  if (nt.dir === 'C') {
    const jump = nt.sev === 'jump';
    return `<svg viewBox="0 0 100 100"><path d="M8 74 Q50 ${jump ? 12 : 34} 92 74" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>${jump ? '<path d="M50 50 V18 M37 31 L50 17 L63 31" stroke="#ff5a1f" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
  }
  const ang = [178, 128, 104, 84, 64, 46, 30][nt.sev] * Math.PI / 180, L = nt.dir === 'L', R = 22;
  const sx = L ? 66 : 34, cy = 60, cx = L ? sx - R : sx + R;
  const ex = L ? cx + R * Math.cos(ang) : cx - R * Math.cos(ang), ey = cy - R * Math.sin(ang);
  const tx = L ? -Math.sin(ang) : Math.sin(ang), ty = -Math.cos(ang), nx = -ty, ny = tx;
  const tip = [ex + tx * 13, ey + ty * 13], b1 = [ex + nx * 9, ey + ny * 9], b2 = [ex - nx * 9, ey - ny * 9];
  const col = nt.sev <= 2 ? '#ff5a1f' : '#fff';
  return `<svg viewBox="0 0 100 100"><path d="M${sx} 92 L${sx} ${cy} A${R} ${R} 0 0 ${L ? 0 : 1} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${col}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L${b1[0].toFixed(1)} ${b1[1].toFixed(1)} L${b2[0].toFixed(1)} ${b2[1].toFixed(1)} Z" fill="${col}"/></svg>`;
}
function updateNotes(s, speed) {
  const notes = world.notes, lead = Math.max(75, speed * 3 + 35) * (S.snd.notes === 'early' ? 1.35 : S.snd.notes === 'late' ? 0.7 : 1);
  while (noteIdx < notes.length && notes[noteIdx].s - s < lead) { const nt = notes[noteIdx++]; if (nt.s > s - 10) audio.say(nt.text); }
  const show = [];
  for (let k = 0; k < noteIdx && show.length < 2; k++) if (notes[k].end > s) show.push(notes[k]);
  const key = show.map(n => n.i).join(',');
  if (key === lastNotesKey) return;
  lastNotesKey = key;
  $('hNotes').innerHTML = show.map((nt, k) => {
    const num = nt.dir === 'C' ? '' : nt.sev === 0 ? 'HP' : nt.sev;
    const mods = nt.dir === 'C' ? (nt.sev === 'jump' ? 'Jump' : 'Crest') : nt.mods.join(' ');
    return `<div class="note hbox${k ? ' next' : ''}">${noteSVG(nt)}<b>${num}</b><span>${mods}</span></div>`;
  }).join('');
}

// ---------------- minimap ----------------
let mini = null;
function buildMinimap() {
  const X = world.X, Z = world.Z;
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < world.n; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); }
  const sc = 86 / Math.max(maxX - minX, maxZ - minZ), cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  mini = { f: (x, z) => [50 - (x - cx) * sc, 50 - (z - cz) * sc] };
  let d = '';
  for (let i = world.startIdx; i <= world.finishIdx; i += 6) { const [a, b] = mini.f(X[i], Z[i]); d += (d ? 'L' : 'M') + a.toFixed(1) + ' ' + b.toFixed(1); }
  $('hMiniPath').setAttribute('d', d);
}

// ---------------- effects per frame ----------------
const tmpV = new THREE.Vector3(), upV = new THREE.Vector3(), rtV = new THREE.Vector3(), dustC = new THREE.Color(), debrisC = new THREE.Color(), skidC = new THREE.Color(), smokeC = new THREE.Color('#d8d8d8'), snowC = new THREE.Color('#f4f8ff');
const emit = [0, 0, 0, 0], debrisEmit = [0, 0, 0, 0];
function wheelFx(dt, replaying) {
  const loc = world.loc;
  dustC.set(loc.dust); debrisC.set(loc.road.dark).multiplyScalar(0.6);
  upV.set(0, 1, 0).applyQuaternion(veh.q); rtV.set(-1, 0, 0).applyQuaternion(veh.q);
  const sp = Math.abs(replaying ? pose.speed : veh.speed), budget = Q.particles;
  for (let k = 0; k < 4; k++) {
    const w = veh.wheels[k];
    if (!replaying && !w.contact) { skids.lift(k); continue; }
    tmpV.copy(w.mount).applyQuaternion(veh.q).add(veh.pos).addScaledVector(upV, -(w.len + veh.r * 0.9));
    const surf = replaying ? (Math.abs(world.lateral(tmpV.x, tmpV.z, world.nearestIdx(tmpV.x, tmpV.z, carIdx, 10))) < world.hw ? loc.surface : 'grass') : w.surf;
    const slip = replaying ? Math.abs(pose.steer) * sp * 0.25 : w.slip;
    const loose = surf !== 'tarmac';
    let inten = loose ? clamp(sp / 28, 0, 1) * 0.55 + clamp(slip / 7, 0, 1) * 0.8 : clamp((slip - 3) / 5, 0, 1);
    if (surf === 'grass') inten *= 0.4;
    inten *= w.front ? 0.45 : 1;
    if (particles.count < budget) {
      emit[k] += inten * (loose ? 20 : 26) * dt;
      while (emit[k] >= 1) {
        emit[k] -= 1;
        const snow = surf === 'snow' || surf === 'snowbank' || (loc.surface === 'snow' && surf === 'verge');
        const c = !loose ? smokeC : snow ? snowC : dustC;
        const back = -0.12;
        particles.spawn(tmpV.x + (Math.random() - 0.5) * 0.6, tmpV.y + 0.25, tmpV.z + (Math.random() - 0.5) * 0.6,
          veh.vel.x * back + (Math.random() - 0.5) * 2.5, 0.6 + Math.random() * 1.8, veh.vel.z * back + (Math.random() - 0.5) * 2.5,
          snow ? 1.1 + Math.random() * 0.8 : loose ? 2.2 + Math.random() * 2.2 : 1.6 + Math.random(),
          0.7, snow ? 3.5 : loose ? 5 + Math.random() * 4 : 3.5, snow ? 0.55 : loose ? 0.38 : 0.3, c, 0);
      }
      if (loose && !w.front && surf !== 'grass' && surf !== 'snowbank') {
        debrisEmit[k] += clamp((slip + sp * 0.15) / 8, 0, 1.5) * 14 * dt;
        while (debrisEmit[k] >= 1) {
          debrisEmit[k] -= 1;
          particles.spawn(tmpV.x, tmpV.y + 0.15, tmpV.z, veh.vel.x * 0.3 + (Math.random() - 0.5) * 3, 2 + Math.random() * 3.5, veh.vel.z * 0.3 + (Math.random() - 0.5) * 3, 1.4, 0.06, 0.06, 1, debrisC, 1);
        }
      }
    }
    if (replaying) continue;
    // tyre marks
    let a = 0;
    if (loose && sp > 2 && surf !== 'grass') { a = 0.16 + clamp(slip / 8, 0, 0.4); skidC.set(loc.surface === 'snow' ? '#7f766c' : loc.road.dark).multiplyScalar(0.75); }
    else if (!loose && slip > 3.5) { a = clamp((slip - 3.5) / 6, 0, 0.75); skidC.set('#0c0c0c'); }
    else if (surf === 'grass' && sp > 2) { a = 0.3; skidC.set(loc.col.g1).multiplyScalar(0.45); }
    if (a > 0) skids.add(k, tmpV.x, world.surfaceY(tmpV.x, tmpV.z, carIdx) + 0.035, tmpV.z, rtV.x, rtV.z, veh.dims.tw * 0.9, skidC, a);
    else skids.lift(k);
  }
  skids.flush();
}

// ---------------- main loop ----------------
let last = performance.now(), ftAcc = 0, ftN = 0, adaptT = 0, goodSecs = 0, hudT = 0;
const steerIn = { steer: 0, throttle: 0, brake: 0, hb: false, hold: false };

// 2D mode: the cars are flat pictures, except on board, where you sit inside the model
const carPic = new CarPicture(scene, LAYER_CAR), ghostPic = new CarPicture(scene, LAYER_GHOST, 384, true);
for (const l of [sun, hemi]) { l.layers.enable(LAYER_CAR); l.layers.enable(LAYER_GHOST); }
function drawCars() {
  const on = isDrawn(), shadows = [sun.shadow, headL[0].shadow];
  const aboard = photo || state === 'menu' || state === 'results' ? false : state === 'replay' ? replay && Math.floor((pose.s + 40) / 130) % 6 === 2 : CAMS[camNow()].t === 'mount';
  for (const l of headL) { l.layers.enable(LAYER_CAR); l.layers.enable(LAYER_GHOST); }
  for (const s of shadows) s.camera.layers.mask = on ? 1 | 1 << LAYER_CAR | 1 << LAYER_HIDDEN : 1;
  carPic.use(carMesh.root, on && !aboard); ghostPic.use(ghostMesh ? ghostMesh.root : null, on && !!ghostMesh);
  if (!on) return;
  carPic.draw(renderer, camera, veh.dims, shadows);
  if (ghostMesh && ghostMesh.root.visible) ghostPic.draw(renderer, camera, ghostMesh.dims || veh.dims, shadows); else ghostPic.mesh.visible = false;
}

let manual = false;
const hudCache = {}, hudEl = {};
const hudGet = id => hudEl[id] || (hudEl[id] = $(id));
function hudSet(id, v) { v = String(v); if (hudCache[id] !== v) { hudCache[id] = v; hudGet(id).textContent = v; } }
function hudStyle(id, k, v) { const c = id + '.' + k; if (hudCache[c] !== v) { hudCache[c] = v; hudGet(id).style[k] = v; } }
// frame pacing: the browser's frame times wobble by a millisecond or two around the display's real refresh. Feeding the
// wobble straight into the game makes the car and camera move a slightly different distance each frame (a fine judder,
// most visible on long straights). Each frame's time is snapped to a whole number of refresh periods, and whatever is
// left over is paid back a little at a time, so the game clock never drifts from real time.
const pace = { hist: new Float32Array(48), n: 0, k: 0, period: 1 / 60, debt: 0 };
function paced(raw) {
  if (raw > 0.0035 && raw < 0.05) { pace.hist[pace.k] = raw; pace.k = (pace.k + 1) % pace.hist.length; if (pace.n < pace.hist.length) pace.n++; }
  if (pace.k === 0 && pace.n >= 24) { const a = Array.from(pace.hist.subarray(0, pace.n)).sort((x, y) => x - y); pace.period = a[Math.floor(a.length * 0.3)]; }
  const P = pace.period, m = Math.round(raw / P);
  let dt = raw;
  if (m >= 1 && m <= 4 && Math.abs(raw - m * P) < P * 0.22) dt = m * P;
  pace.debt += raw - dt;
  if (Math.abs(pace.debt) > Math.max(P * 2, 0.03)) { dt += pace.debt; pace.debt = 0; } // a real hitch: catch up at once
  else { const pay = pace.debt * 0.03; dt += pay; pace.debt -= pay; } // a few hundredths of the difference per frame: invisible
  return dt;
}
function frame(now) {
  const raw = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const dt = Math.min(0.1, paced(raw));
  // one frame at a time on the graphics card: while the last one is still being drawn, this one only moves the game on.
  // Without this a slow graphics chip queues frames up until the browser stops for about a second to catch up.
  if (gpuBusy && now - gpuBusy > 400) gpuBusy = 0;
  if (!manual) tick(dt, !gpuBusy);
}
let gpuBusy = 0;
function tick(dt, draw) {
  clockT += dt;
  input.update(dt); tyreTick(dt); audio.setInside(!isFlat() && !photo && state !== 'menu' && (CAMS[camNow()] || {}).t === 'mount');
  if (window.RallyExtras) RallyExtras.setInside(!isFlat() && state !== 'menu' && !photo && (CAMS[camNow()] || {}).t === 'mount' && !/back|rear/i.test((CAMS[camNow()] || {}).name || '') && !camTurn.yaw);
  const loc = world.loc;
  if (!world.T || !veh || building) { if (draw) pipeline.render(); return; }

  if (state === 'replay' && !paused) {
    replay.t = Math.max(0, replay.t + dt * (replay.hold ? 0 : RATES[replay.ri ?? 2]) + dt * (replay.scrub || 0));
    if (!samplePose(replay.data, 20, replay.t, pose)) { endReplay(); }
    else {
      veh.pos.copy(pose.p); veh.q.copy(pose.q); veh.vel.set(0, 0, 0);
      carIdx = world.nearestIdx(pose.p.x, pose.p.z, carIdx, 30);
      for (const w of veh.wheels) { w.vl = pose.speed; w.len = veh.rest - 0.13; w.contact = true; }
      veh.vel.copy(tmpV.set(0, 0, pose.speed).applyQuaternion(pose.q));
      syncCar(dt, pose.steer); wheelFx(dt, true);
      flyDrone(dt); replayCamera(dt);
    }
  } else if (!paused && state !== 'boot') {
    // inputs for this frame
    steerIn.hold = state !== 'race';
    if (state === 'race' && tyreT) { steerIn.steer = 0; steerIn.throttle = 0; steerIn.brake = 1; steerIn.hb = true; }
    else if (state === 'race') { steerIn.steer = input.steer; steerIn.throttle = input.throttle; steerIn.brake = input.brake; steerIn.hb = input.hb; }
    else if (state === 'countdown') { steerIn.steer = input.steer; steerIn.throttle = input.throttle; steerIn.brake = 1; steerIn.hb = true; }
    else if (state === 'finished' || state === 'results') { steerIn.steer = 0; steerIn.throttle = 0; steerIn.brake = 0.35; steerIn.hb = false; }
    else { steerIn.steer = 0; steerIn.throttle = 0; steerIn.brake = 1; steerIn.hb = true; }
    restorePhysics();
    carIdx = world.nearestIdx(veh.pos.x, veh.pos.z, carIdx, 40);
    const gy = world.height(veh.pos.x, veh.pos.z);
    if (!Number.isFinite(veh.pos.y + veh.vel.y + veh.ang.y) || veh.pos.y < gy - 3 || veh.pos.y > gy + 80) {
      if (state === 'menu') placeAtStart(); else resetCar(state === 'race' ? 5 : 0);
    }
    acc += dt;
    let steps = 0;
    if (!ip.started) { ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); ip.started = true; }
    // engine, gearbox, steering rack, pedals and the surface under each tyre are worked out before every 240 Hz step,
    // not once per frame: the car then drives the same at 30, 60 or 144 frames a second
    while (acc >= DT && steps < 40) { ip.prevP.copy(veh.pos); ip.prevQ.copy(veh.q); veh.prepare(DT, steerIn, world, carIdx); veh.step(DT, world); acc -= DT; steps++; }
    if (steps === 0) veh.prepare(0, steerIn, world, carIdx); // keeps speed and the dials current on a very fast display
    if (steps >= 40) acc = 0;
    const hit = Math.max(world.collide(veh), world.trafficHit(veh));
    showInterpolated();
    if (hit > 3) { audio.impact(hit); if (life) life.impact(hit); rig.shake = Math.min(3, rig.shake + hit * 0.15); }
    // suspension jolts feed the camera shake
    let jolt = 0; for (const w of veh.wheels) jolt = Math.max(jolt, Math.abs(w.compVel));
    rig.shake = Math.min(3, rig.shake + Math.max(0, jolt - 0.6) * 0.04 + veh.scrape * 2);
    syncCar(dt);
    if (state !== 'menu') wheelFx(dt, false);

    if (state === 'countdown') {
      cdT -= dt;
      const n = Math.ceil(cdT - 0.6);
      if (n < lastBeep && n >= 1 && n <= 3) { lastBeep = n; audio.beep(660, 0.16); showMsg(String(n), 0); }
      if (cdT <= 0.6) { state = 'race'; audio.beep(1320, 0.35); showMsg('GO', 700); }
    } else if (state === 'race') {
      race.t += dt;
      const sp = Math.abs(veh.speed); race.top = Math.max(race.top, sp);
      const s = world.along(veh.pos.x, veh.pos.z, carIdx), s0 = race.s;
      if (Math.abs(s - race.s) < 30) race.s = Math.max(race.s, s);
      // the moment a line was crossed, to the millisecond: back from the end of this frame by the share of it past the line
      const crossT = (line) => race.s > s0 && line > s0 ? race.t - dt * clamp((race.s - line) / (race.s - s0), 0, 1) : race.t;
      recT += dt;
      while (recT >= 0.05) { recT -= 0.05; rec.push(race.t, veh.pos.x, veh.pos.y, veh.pos.z, veh.q.x, veh.q.y, veh.q.z, veh.q.w, veh.steerAngle, veh.speed, race.s); }
      for (let k = race.splits.length; k < world.splits.length; k++) {
        if (race.s >= world.splits[k]) {
          const t = crossT(world.splits[k]) + race.pen; race.splits.push(t);
          const b = race.best || bestFor(stageKey());
          if (b && b.splits && b.splits[k] != null) { const d = t - b.splits[k]; $('hDelta').innerHTML = `<span class="${d <= 0 ? 'good' : 'bad'}">${fmtD(d)}</span>`; showMsg(`<span class="${d <= 0 ? 'good' : 'bad'}">${fmtD(d)}</span><small>SPLIT ${k + 1}</small>`, 1600); }
          else showMsg(`${fmt(t)}<small>SPLIT ${k + 1}</small>`, 1600);
        } else break;
      }
      updateNotes(race.s, sp);
      if (race.s >= world.finishS) { race.t = crossT(world.finishS); finishRace(); }
      // stuck, flipped or drowned
      const up = tmpV.set(0, 1, 0).applyQuaternion(veh.q).y;
      if ((up < 0.35 && sp < 2) || (world.wl > -1e8 && veh.pos.y < world.wl - 0.3)) { flipT += dt; if (flipT > 2.2) resetCar(5); } else flipT = 0;
      // out of bounds: well off the stage for a moment (or far off at once) puts the car back on the road, with the usual penalty
      { const off = Math.abs(world.lateral(veh.pos.x, veh.pos.z, carIdx)) - world.hw; if (off > 30 || (off > 14 && (oobT += dt) > 1.5)) { oobT = 0; resetCar(5); showMsg('<small>OFF THE STAGE · BACK ON THE ROAD +5 s</small>', 1600); } else if (off <= 14) oobT = 0; }
      if (ghost) {
        if (samplePose(ghost.g, ghost.rate || 10, race.t, pose)) {
          ghostMesh.root.visible = true; ghostMesh.root.position.copy(pose.p); ghostMesh.root.quaternion.copy(pose.q);
          for (const w of ghostMesh.wheels) w.spin.rotation.x += pose.speed / 0.33 * dt;
          $('hGhost').style.left = clamp((pose.s - world.startS) / (world.finishS - world.startS) * 100, 0, 100) + '%';
        } else ghostMesh.root.visible = false;
      }
    } else if (state === 'finished') finT += dt;

    flyDrone(dt);
    // camera
    if (state === 'menu') {
      rig.orbit += dt * 0.12;
      const p = veh.pos, r = 7.6, a = rig.orbit;
      camera.position.set(p.x + Math.sin(a) * r, p.y + 1.1 + Math.sin(a * 0.7) * 0.4, p.z + Math.cos(a) * r);
      const g = world.height(camera.position.x, camera.position.z) + 0.6; if (camera.position.y < g) camera.position.y = g;
      camera.lookAt(p.x, p.y + 0.15, p.z); rig.setFov(40);
    } else if (state === 'results') {
      rig.orbit += dt * 0.1;
      const p = veh.pos; camera.position.set(p.x + Math.sin(rig.orbit) * 9, p.y + 2.5, p.z + Math.cos(rig.orbit) * 9); camera.lookAt(p); rig.setFov(45);
    } else if (state === 'countdown' && cdT > 3.6 && flyT > 0 && world.X) {
      const u = (cdT - 3.6) / flyT, i0 = clamp(Math.round(world.startS / 2), 0, world.n - 1), i = clamp(i0 + Math.round((20 + 260 * u) / 2), 0, world.n - 1), j = clamp(i - 30, 0, world.n - 1);
      const x = world.X[i], z = world.Z[i], y = world.height(x, z) + 9 + 22 * u;
      camera.position.set(x, y, z); camera.lookAt(world.X[j], world.height(world.X[j], world.Z[j]) + 1, world.Z[j]); rig.setFov(50); rig.init = false;
      if (input.keys.has('Space') || input.throttle > 0.5) cdT = Math.min(cdT, 3.6); // throttle or Space skips it
    } else { rig.update(dt, camNow()); if (!isFlat() && ['race', 'countdown', 'finished'].includes(state)) turnCamera(dt); }
    if (testLook) { camera.lookAt(camera.position.x + testLook[0], camera.position.y + testLook[1], camera.position.z + testLook[2]); rig.setFov(testLook[3] || camera.fov); }
  } else if (paused && !rig.init && state !== 'replay') rig.update(1, camNow()); // show a camera picked in the pause menu
  else if (photo) {
    const o = photoCam, p = _cv.copy(veh.pos).add(o.off);
    if (o.free) { camera.position.copy(p); camera.position.y += 1.2; camera.lookAt(p.x - Math.sin(o.yaw) * Math.cos(o.pitch), p.y + 1.2 - Math.sin(o.pitch), p.z - Math.cos(o.yaw) * Math.cos(o.pitch)); }
    else {
      camera.position.set(p.x + Math.sin(o.yaw) * Math.cos(o.pitch) * o.dist, p.y + Math.sin(o.pitch) * o.dist + 0.4, p.z + Math.cos(o.yaw) * Math.cos(o.pitch) * o.dist);
      const g = world.height(camera.position.x, camera.position.z) + 0.3; if (camera.position.y < g) camera.position.y = g;
      camera.lookAt(p.x, p.y + 0.3, p.z);
    }
    if (o.roll) camera.rotateZ(o.roll);
    rig.setFov(o.fov);
  }

  if (window.__apexCam) { camera.position.fromArray(window.__apexCam.pos); camera.lookAt(...window.__apexCam.look); rig.setFov(35); }
  // menu framing: push the car into the space right of the panel
  if (state === 'menu' && innerWidth > 700) camera.setViewOffset(innerWidth, innerHeight, -Math.min(440, innerWidth) * 0.45, 0, innerWidth, innerHeight);
  else if (state === 'menu') camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.2, innerWidth, innerHeight);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();

  if (isFlat()) {
    const fw = _v1.set(0, 0, 1).applyQuaternion(veh.q), q = { pos: veh.pos, yaw: Math.atan2(fw.x, fw.z), speed: veh.speed, vel: veh.vel };
    if (state === 'replay') q.speed = pose.speed;
    const still = state === 'menu' || state === 'results', i = Math.min(world.n - 1, carIdx + 6 + Math.round(Math.abs(q.speed) * 0.35));
    const off = state !== 'menu' ? null : innerWidth > 700 ? [-Math.min(440, innerWidth) * 0.45, 0] : [0, innerHeight * 0.2];
    if (!paused || photo || !flat.init) flat.update(dt, flatView(), q, { state: photo ? 'photo' : still ? 'menu' : 'drive', roadYaw: world.HD[i], shake: still || photo ? 0 : rig.shake,
      scale: Math.max(1, veh.dims.L / 4.2), spin: photo ? photoCam.yaw : world.HD[carIdx] + Math.sin(rig.orbit * 0.5) * 0.5, zoom: photoCam.dist }, innerWidth / innerHeight, off);
    if (state === 'replay') $('replayCam').textContent = '2D · ' + flatView().name;
  }

  // sun & shadow follow the car, snapped to texels to stop shimmering
  const mid = isFlat() ? flat.focus : veh.pos, texel = 2 * sun.shadow.camera.right / sun.shadow.mapSize.x;
  const tx = Math.round(mid.x / texel) * texel, tz = Math.round(mid.z / texel) * texel;
  sun.target.position.set(tx, veh.pos.y, tz);
  sun.position.copy(sun.target.position).addScaledVector(lightDir, 400);
  sun.target.updateMatrixWorld();

  if (!paused || photo) particles.update(dt, world);
  if (isFlat()) snowfall.cam.value.copy(flat.focus).setY(flat.focus.y + 20); else snowfall.cam.value.copy(camera.position); snowfall.time.value = clockT; rain.cam.value.copy(camera.position); rain.time.value = clockT;
  world.update(clockT, camera);
  if (!paused || photo) {
    const ps = race && state !== 'menu' ? race.s : world.startS ?? 0;
    world.updateTraffic(state === 'replay' ? 0 : dt, ps, world.T ? world.lateral(veh.pos.x, veh.pos.z, carIdx) : 0, veh ? veh.speed : 0, veh.pos.x, veh.pos.z);
  }
  sky.position.copy(camera.position);
  stars.position.copy(camera.position); sunMoon.update(camera);
  audio.update(veh, dt, state === 'race' || state === 'countdown' || state === 'finished' || state === 'replay');

  // HUD
  if (!$('hud').hidden) {
    const sp = Math.abs(veh.speed), t = race ? race.t + race.pen : 0;
    // only what changed is written to the page: every write makes the browser restyle the dashboard, and doing that
    // for every dial on every frame cost a millisecond or more on slow machines
    hudSet('hTime', fmt(t));
    hudSet('hSpd', S.units === 'mph' ? Math.round(sp * 2.237) : Math.round(sp * 3.6));
    hudSet('hGear', veh.gear === -1 ? 'R' : veh.gear);
    const rp = clamp((veh.rpm - 900) / (veh.redline - 900), 0, 1);
    hudStyle('hRpmArc', 'strokeDashoffset', (100 - rp * 100).toFixed(1));
    // shift lights: green, then amber, then red; all red at the limiter
    const lit = Math.round(rp * 10), key = rp > 0.96 ? 11 : lit;
    if (hudCache.shift !== key) { hudCache.shift = key; const cells = $('hShift').children; for (let k = 0; k < 10; k++) cells[k].className = rp > 0.96 ? 'r' : k < lit ? (k < 5 ? 'g' : k < 8 ? 'a' : 'r') : ''; }
    if (race) hudStyle('hBar', 'width', clamp((race.s - world.startS) / (world.finishS - world.startS) * 100, 0, 100).toFixed(2) + '%');
    hudT += dt;
    if (hudT > 0.1) {
      const col = t => t < 0.45 ? '#5aa9ff' : t < 0.55 ? '#8fd0ff' : t <= 0.9 ? '#3fd07a' : t < 1.05 ? '#ffb000' : '#ff4b4b';
      for (let k = 0; k < 4; k++) $('hT' + k).setAttribute('fill', col(veh.wheels[k].temp - veh.wheels[k].tempOff));
      const bt = Math.max(veh.brakeT[0], veh.brakeT[1]);
      $('hBrk').textContent = veh.fade < 0.97 ? 'Brakes fading' : bt > 0.45 ? 'Brakes hot' : 'Brakes OK';
      $('hBrk').style.color = veh.fade < 0.97 ? 'var(--bad)' : bt > 0.45 ? '#ffb000' : '';
      $('hDmg').textContent = veh.damage > 0.005 ? `Damage ${Math.round(veh.damage * 100)}%` : 'No damage';
      $('hDmg').style.color = veh.damage > 0.1 ? 'var(--bad)' : '';
    }
    if (hudT > 0.1 && mini) { hudT = 0; const [a, b] = mini.f(veh.pos.x, veh.pos.z); const c = $('hMiniC'); c.setAttribute('cx', a); c.setAttribute('cy', b); if (ghost && ghostMesh.root.visible) { const [ga, gb] = mini.f(ghostMesh.root.position.x, ghostMesh.root.position.z); $('hMiniG').setAttribute('cx', ga); $('hMiniG').setAttribute('cy', gb); } else $('hMiniG').setAttribute('cx', -20); }
  }

  if (!draw) return;
  drawCars();
  pipeline.render();
  if (renderer.backend.isWebGPUBackend && !manual) { const t = gpuBusy = performance.now(); renderer.backend.device.queue.onSubmittedWorkDone().then(() => { if (gpuBusy === t) gpuBusy = 0; }, () => { gpuBusy = 0; }); }
  Looks && Looks.frame(renderer.domElement); // Lemo-Opuscar film look, drawn over the frame just rendered

  // adaptive resolution: hold frame rate by trading pixels
  ftAcc += dt; ftN++; adaptT += dt;
  if (adaptT > 1) {
    const avg = ftAcc / ftN; ftAcc = 0; ftN = 0; adaptT = 0;
    fpsNow = Math.round(1 / avg);
    if ($('hFps')) $('hFps').textContent = `${fpsNow} fps · ${renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'} · ${Math.round(pr * 100)}% res · ${Q.label}${autoSteps ? ' (auto-lowered)' : ''}`;
    if (avg > 1 / 40 && pr <= 0.701 && S.quality === 'auto' && state !== 'menu') { if (++slowSecs >= 2) { slowSecs = 0; if (['race', 'countdown', 'finished'].includes(state)) pendingStep = true; else stepDown(); } } else slowSecs = 0; // a lighter tier rebuilds the shaders: wait for the next stage
    // resolution: every change reallocates the render targets (a hitch) and visibly pumps sharpness, so change
    // only after two slow seconds in a row, climb back only after eight good ones, and never straight after a drop
    sinceRes++;
    // during a stage it only ever steps down, in bigger steps and at most every six seconds, so it settles at once instead of
    // pumping up and down (each change is a hitch); it climbs back between stages, while the next one loads
    // the resolution is never changed in the middle of a stage: on a slow machine that was a black frame and up to a second's freeze.
    // a slow stage is remembered, and the next one loads a step lower (and a fast one a step higher)
    if (avg > 1 / 50 && state !== 'menu' && document.visibilityState === 'visible' && !manual) { if (++slowRes >= 3) { slowStage = true; slowRes = 0; goodSecs = 0; } }
    else if (avg < 1 / 58) { slowRes = 0; goodSecs++; }
    else { slowRes = 0; goodSecs = Math.max(0, goodSecs - 2); }
  }
}

let fpsNow = 0, slowSecs = 0, autoSteps = 0, slowRes = 0, sinceRes = 99, pendingStep = false, slowStage = false;
function stepDown() {
  if (Q.ao) { Q.ao = false; Q.fxaa = true; Q.msaa = 0; makePipeline(); }
  else if (Q.bloom) { Q.bloom = false; makePipeline(); }
  else if (world.grass && world.grass.visible) world.grass.visible = false;
  else if (Q.shadow > 1024) { Q.shadow = 1024; Q.shadowR = 32; setupShadow(); }
  else return;
  Q.label = Q.label.replace(/ \(lighter\)$/, '') + ' (lighter)';
  autoSteps++;
}

// ---------------- photo mode input ----------------
const photoCam = { yaw: 0.8, pitch: 0.25, dist: 8, fov: 40, roll: 0, free: false, off: new THREE.Vector3() };
const ptrs = new Map(); let pinch0 = 0;
renderer.domElement.addEventListener('pointerdown', e => { if (!photo) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => {
  if (!photo || !ptrs.has(e.pointerId)) return;
  const p = ptrs.get(e.pointerId);
  if (ptrs.size === 1) { photoCam.yaw -= (e.clientX - p.x) * 0.006; photoCam.pitch = clamp(photoCam.pitch + (e.clientY - p.y) * 0.004, -0.05, 1.4); }
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) photoCam.dist = clamp(photoCam.dist * pinch0 / d, 3, 40); pinch0 = d; }
});
const ptrUp = e => { ptrs.delete(e.pointerId); pinch0 = 0; };
renderer.domElement.addEventListener('pointerup', ptrUp); renderer.domElement.addEventListener('pointercancel', ptrUp);
renderer.domElement.addEventListener('wheel', e => { if (!photo) return; e.preventDefault(); photoCam.dist = clamp(photoCam.dist * (1 + Math.sign(e.deltaY) * 0.08), 3, 40); }, { passive: false });

// ---------------- menu ----------------
function renderMenu() { renderModes(); renderLooks(); renderCams(); renderLocs(); renderStageList(); renderTod(); renderCls(); renderCars(); renderStats(); renderQ(); syncChips(); renderSelInfo(); }
function renderLocs() {
  $('locList').innerHTML = LOCATIONS.map((l, i) => (l.real === true && !REAL[l.dir || 'wv']) || (l.real === 'interstate' && !WVI) ? '' : `<button class="loc${i === S.loc ? ' on' : ''}" data-i="${i}"><i style="background:${l.road.base}"></i><b>${l.name}</b><small>${l.title}</small></button>`).join('');
}
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function renderCounties() {
  if (!WV) return;
  const q = $('countyFind').value.trim().toLowerCase();
  $('countyList').innerHTML = WV.map((c, i) => !q || c.county.toLowerCase().includes(q) ? `<button class="chip${i === S.county ? ' on' : ''}" data-c="${i}">${esc(c.county)}</button>` : '').join('');
}
function renderStageList() {
  const loc = LOCATIONS[S.loc], wv = isWV() && WV, wvi = isWVI() && WVI;
  $('wvBox').hidden = !wv; if (wv) { const u = loc.unit || 'County'; $('wvBox').querySelector('.lbl').textContent = u; $('countyFind').placeholder = 'Find a ' + u.toLowerCase(); } $('wvCredit').hidden = !(wv || wvi); $('seedRow').hidden = !!(wv || wvi);
  if (wvi) {
    $('stageList').innerHTML = WVI.map((st, i) => {
      const b = bestFor(`wvi-${i}`);
      return `<button class="stg${i === S.stage ? ' on' : ''}" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${esc(st.name)}<br><small style="color:var(--dim);font-weight:400">${esc(st.county)} County · oncoming traffic · no speed limit</small></span><span class="m">${b ? 'Best ' + fmt(b.t) : st.km.toFixed(1) + ' km'}</span></button>`;
    }).join('');
    return;
  }
  if (wv) {
    renderCounties();
    $('stageList').innerHTML = WV[S.county].stages.map((st, i) => {
      const b = bestFor(`${realKey()}-${S.county}-${i}`);
      return `<button class="stg${i === S.stage ? ' on' : ''}" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${esc(st.name)}<br><small style="color:var(--dim);font-weight:400">${st.near ? 'near ' + esc(st.near) + ' · ' : ''}${st.surface}</small></span><span class="m">${b ? 'Best ' + fmt(b.t) : st.km.toFixed(1) + ' km'}</span></button>`;
    }).join('');
    return;
  }
  $('stageList').innerHTML = loc.stages.map((n, i) => {
    const seed = (hashStr(loc.id + ':' + i) % 90000) + 10000, b = bestFor(loc.id + '-' + seed);
    return `<button class="stg${S.seed == null && i === S.stage ? ' on' : ''}" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${n}</span><span class="m">${b ? 'Best ' + fmt(b.t) : 'Code ' + seed}</span></button>`;
  }).join('');
  $('seed').value = S.seed != null ? S.seed : '';
  setStuds();
}
function renderTod() {
  const opts = [['auto', 'Rally default'], ...Object.entries(TIMES).map(([k, v]) => [k, v.label])];
  $('todRow').innerHTML = $('todRow2').innerHTML = opts.map(([k, l]) => `<button class="chip${S.time === k ? ' on' : ''}" data-t="${k}">${l}</button>`).join('');
}
let clsSel = CARS[S.car].cls;
function renderCls() { $('clsRow').innerHTML = Object.entries(CLASSES).map(([k, c]) => `<button class="chip${clsSel === k ? ' on' : ''}" data-c="${k}">${c.name}</button>`).join(''); }
function renderCars() {
  $('carList').innerHTML = CARS.map((c, i) => c.cls !== clsSel ? '' : `<button class="car${i === S.car ? ' on' : ''}" data-i="${i}"><span class="sw" style="background:linear-gradient(135deg,${c.colors[0]} 50%,${c.colors[1]} 50%)"></span><span><b>${c.name}</b><small>${CLASSES[c.cls].era} · ${c.drive || CLASSES[c.cls].drive}</small></span></button>`).join('');
}
function renderStats() {
  const c = CARS[S.car], k = CLASSES[c.cls], kw = k.kw * (c.kw || 1), mass = k.mass * (c.mass || 1), grip = k.grip * (c.grip || 1);
  const rows = [['Power', kw / 400, Math.round(kw * 1.341) + ' hp'], ['Weight', mass / 1300, Math.round(mass) + ' kg'], ['Power/weight', (kw / mass) / 0.36, (kw / mass * 1000 / 1000).toFixed(2)], ['Grip', (grip - 0.8) / 0.3, Math.round(grip * 100)], ['Top speed', estimateTop(c, k, c.cls) / 60, '≈' + Math.round(estimateTop(c, k, c.cls) * 3.6) + ' km/h']];
  $('carStats').innerHTML = rows.map(([a, v, t]) => `<div class="stat"><span>${a}</span><i><s style="width:${clamp(v, 0.05, 1) * 100}%"></s></i><em>${t}</em></div>`).join('') + `<div class="stat"><span>Drive</span><span style="grid-column:span 2">${c.drive || k.drive} · ${k.gears === 1 ? 'single-speed electric' : k.gears + '-speed sequential'} · ${Math.round(classModel(c.cls).fwdBias * 100)}% front weight</span></div>`;
}
let camGroup = null;
function renderCams() {
  if (!$('camGroups')) return;
  const all = is2D() ? ALL2D : CAMS, at = is2D() ? S.v2 : S.cam, groups = is2D() ? [...CAM_GROUPS, 'Flat map'] : CAM_GROUPS;
  const g = groups.includes(camGroup) ? camGroup : all[at]?.group || 'Classic';
  $('camGroups').innerHTML = groups.map(n => `<button class="chip${n === g ? ' on' : ''}" data-g="${n}">${n} <small>${all.filter(c => c.group === n).length}</small></button>`).join('');
  $('camList').innerHTML = all.map((c, i) => c.group !== g ? '' : `<button class="chip${i === at ? ' on' : ''}" data-i="${i}">${esc(c.name)}</button>`).join('');
  $('camNow').textContent = `${all[at].name} (${is2D() ? '2D view ' : ''}${at + 1} of ${all.length})`;
}
function renderQ() {
  const opts = [['auto', 'Auto'], ...Object.entries(QUALITY).map(([k, v]) => [k, v.label])];
  $('qRow').innerHTML = opts.map(([k, l]) => `<button class="chip${S.quality === k ? ' on' : ''}" data-q="${k}">${l}</button>`).join('');
}
function syncChips() {
  for (const id of ['optVoice', 'pVoice']) $(id).classList.toggle('on', S.voice);
  for (const id of ['optSound', 'pSound']) $(id).classList.toggle('on', S.sound);
  $('optUnits').textContent = S.units === 'mph' ? 'mph' : 'km/h'; $('hUnit').textContent = S.units === 'mph' ? 'MPH' : 'KM/H';
}
function renderSelInfo() {
  const loc = LOCATIONS[S.loc];
  const here = world.T && world.loc.id === loc.id;
  const len = here ? ((world.finishS - world.startS) / 1000).toFixed(1) + ' km' : '';
  // the trip meter: stage name, then distance and best time in seven-segment digits
  const best = bestFor(stageKey()), km = here ? ((world.finishS - world.startS) / 1000).toFixed(2) : null;
  $('selInfo').innerHTML = `<b>${esc(loc.name)} · ${esc(stageName())}</b><div class="trip">${km ? `<em>${km}</em><span>km</span>` : ''}<em>${best ? fmt(best.t) : '-:--.--'}</em><span>best</span></div><div>${esc(CARS[S.car].name)} · ${esc(here ? world.loc.surface : loc.surface)}</div>`;
}
let loadTimer = 0;
const scheduleLoad = () => { clearTimeout(loadTimer); loadTimer = setTimeout(loadStage, 220); };
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  for (const x of $('tabs').children) x.classList.toggle('on', x === b);
  for (const t of ['stage', 'car', 'opts']) $('tab-' + t).hidden = t !== b.dataset.tab;
});
$('locList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const prev = S.loc; S.loc = +b.dataset.i; useReal(prev); S.stage = 0; S.seed = null; saveSettings(); renderMenu(); scheduleLoad(); });
$('countyList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.county = +b.dataset.c; S.stage = 0; saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); });
$('countyFind').addEventListener('input', () => renderCounties());
$('stageList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.stage = +b.dataset.i; S.seed = null; saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); });
$('seed').addEventListener('change', () => { const v = parseInt($('seed').value, 10); if (isFinite(v) && v >= 0) { S.seed = v % 1e9; saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); } });
$('seed').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('randBtn').addEventListener('click', () => { S.seed = 10000 + Math.floor(Math.random() * 89999); saveSettings(); renderStageList(); renderSelInfo(); scheduleLoad(); });
for (const id of ['todRow', 'todRow2']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.time = b.dataset.t; saveSettings(); renderTod(); if (!world.T) return; applyAtmosphere(); if (groundKey() !== stageGround) { if (state === 'menu') loadStage(); else showMsg('<small>GROUND AND GRIP CHANGE ON THE NEXT STAGE</small>', 1800); } });
$('clsRow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; clsSel = b.dataset.c; renderCls(); renderCars(); });
$('carList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.car = +b.dataset.i; saveSettings(); renderCars(); renderStats(); renderSelInfo(); spawnCar(); });
for (const id of ['modeRow', 'modeRow2', 'pMode']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !building) setMode(b.dataset.m); });
$('camGroups').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; camGroup = b.dataset.g; renderCams(); });
$('camList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setCam(+b.dataset.i); });
$('qRow').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  S.quality = b.dataset.q; saveSettings(); renderQ();
  qKey = S.quality === 'auto' ? autoQ() : S.quality; Q = { ...QUALITY[qKey] }; autoSteps = 0;
  prMax = Math.min(devicePixelRatio || 1, Q.pr); pr = prMax;
  makePipeline(); setupShadow(); scheduleLoad();
});
const toggle = (k) => { S[k] = !S[k]; saveSettings(); syncChips(); audio.voice = S.voice; audio.setMuted(!S.sound); if (!S.voice) audio.stopVoice(); };
// ---- Settings > Sound: a level for every channel, the co-driver's voice, speed and timing
S.snd = { ...SOUND_DEFAULTS, ...(S.snd || {}) }; audio.setMix(S.snd);
const MIX = [['master', 'Master'], ['engine', 'Engine'], ['road', 'Tyres, gravel and road'], ['wind', 'Wind'], ['fx', 'Thumps, gear changes, impacts'], ['ui', 'Countdown and menu beeps'], ['voice', 'Co-driver']];
function renderSound() {
  const N = S.snd;
  $('sndMix').innerHTML = MIX.map(([k, n]) => `<label for="snd_${k}">${n}</label><input type="range" id="snd_${k}" data-k="${k}" min="0" max="100" step="1" value="${Math.round(N[k] * 100)}"><output>${Math.round(N[k] * 100)}</output>`).join('');
  const seg = (id, key, opts) => { $(id).innerHTML = opts.map(([v, l]) => `<button class="chip${N[key] === v ? ' on' : ''}" data-v="${v}">${l}</button>`).join(''); };
  seg('sndCabin', 'cabin', [['auto', 'Follows the camera'], ['outside', 'Outside'], ['inside', 'Inside the car']]);
  seg('sndRate', 'voiceRate', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']]);
  seg('sndNotes', 'notes', [['early', 'Calls early'], ['normal', 'Calls on time'], ['late', 'Calls late']]);
  $('sndComp').classList.toggle('on', !!N.comp); $('sndHidden').classList.toggle('on', !!N.hidden);
  const vs = audio.voices(); $('sndVoiceSel').innerHTML = '<option value="">Default voice</option>' + vs.map((v) => `<option${v.name === N.voiceName ? ' selected' : ''}>${v.name}</option>`).join('');
}
const sndSave = () => { saveSettings(); audio.setMix(S.snd); };
$('sndMix').addEventListener('input', (e) => { const r = e.target; if (!r.dataset.k) return; S.snd[r.dataset.k] = r.value / 100; r.nextElementSibling.textContent = r.value; sndSave(); });
for (const [id, key] of [['sndCabin', 'cabin'], ['sndRate', 'voiceRate'], ['sndNotes', 'notes']]) $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.snd[key] = b.dataset.v; sndSave(); renderSound(); });
$('sndComp').onclick = () => { S.snd.comp = !S.snd.comp; sndSave(); renderSound(); };
$('sndHidden').onclick = () => { S.snd.hidden = !S.snd.hidden; sndSave(); renderSound(); };
$('sndVoiceSel').onchange = () => { S.snd.voiceName = $('sndVoiceSel').value; sndSave(); audio.say('Voice check. Left three, long.', true); };
$('sndTest').onclick = () => { audio.init(); audio.setMix(S.snd); audio.test(); };
$('sndReset').onclick = () => { S.snd = { ...SOUND_DEFAULTS }; sndSave(); renderSound(); };
try { window.speechSynthesis?.addEventListener?.('voiceschanged', renderSound); } catch (e) { /* no speech */ }
renderSound();
setupOffline(store);
$('optVoice').onclick = $('pVoice').onclick = () => toggle('voice');
$('optSound').onclick = $('pSound').onclick = () => toggle('sound');
$('optUnits').onclick = () => { S.units = S.units === 'mph' ? 'kmh' : 'mph'; saveSettings(); syncChips(); };
$('goBtn').onclick = () => { if (!building) startRace(); };
$('pResume').onclick = () => setPaused(false);
$('pSettings').onclick = () => pauseSettings(true); $('pSetBack').onclick = () => pauseSettings(false);
$('pRestart').onclick = () => { if (building) return; setPaused(false); startRace(); };
$('pMenu').onclick = () => { if (!building) toMenu(); };
$('pPhoto').onclick = () => { photo = true; $('pause').hidden = true; $('photoHint').hidden = false; $('hud').classList.add('off'); photoReset(); };
$('rRetry').onclick = () => startRace();
$('rNext').onclick = () => { if (isWVI()) S.stage = (S.stage + 1) % WVI.length; else if (isWV()) { if (++S.stage >= WV[S.county].stages.length) { S.stage = 0; S.county = (S.county + 1) % WV.length; } } else if (S.seed != null) S.seed = 10000 + Math.floor(Math.random() * 89999); else S.stage = (S.stage + 1) % LOCATIONS[S.loc].stages.length; saveSettings(); $('results').hidden = true; toMenu(); loadStage().then(() => startRace()); };
$('rReplay').onclick = () => startReplay();
$('rMenu').onclick = () => toMenu();
$('replayExit').onclick = () => endReplay();
$('hPause').onclick = () => setPaused(true);
{ let camHold = 0, camLong = false; const hc = $('hCam');
  hc.addEventListener('pointerdown', () => { camLong = false; clearTimeout(camHold); camHold = setTimeout(() => { camLong = true; firstView(); }, 650); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) hc.addEventListener(ev, () => clearTimeout(camHold));
  hc.onclick = () => { if (camLong) { camLong = false; return; } onKey('KeyC'); }; }
// Settings > Reset: everything back as it was the first time the game opened (best times, ghosts and downloaded data stay)
$('resetAll').onclick = () => {
  if (!confirm('Reset every setting to its default? Your best times, ghosts and downloaded stages are kept.')) return;
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('apexrally.') && !/^apexrally\.(best\.|ghostKeys|offline)/.test(k)) localStorage.removeItem(k); } catch (e) {}
  location.reload();
};
$('firstView').onclick = () => { firstView(); renderCams(); };
const liteLabel = () => { $('liteCars').textContent = S.liteCars ? 'Light versions: On' : 'Light versions: Off'; $('liteCars').classList.toggle('on', !!S.liteCars); $('liteInfo').textContent = carMesh && carMesh.lite && S.liteCars ? `This car: ${carMesh.lite.before} parts drawn as ${carMesh.lite.after}.` : ''; };
$('liteCars').onclick = async () => { S.liteCars = !S.liteCars; saveSettings(); await spawnCar(); liteLabel(); };
liteLabel();
document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'race' || state === 'countdown')) setPaused(true); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); texelU.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); });

// keep the player's choices across a republish
window.claude?.hot?.snapshot?.(() => ({ ...S }));

async function start(data) {
  if (data && typeof data === 'object') for (const k of Object.keys(S)) if (k in data) S[k] = data[k];
  if (!CARS[S.car]) S.car = 0; if (!LOCATIONS[S.loc]) S.loc = 0; if (!CAMS[S.cam]) S.cam = 0; if (!ALL2D[S.v2]) S.v2 = 0; delete S.cam2; if (S.mode !== '2d') S.mode = '3d';
  applyMode();
  $('modelInfo').textContent = `${countParameters(Object.keys(CLASSES), Object.keys(STYLES))} tuned values drive the physics: air density by altitude, quadratic and sideways aero drag, rolling resistance and loose-surface plowing, engine braking, turbo lag, active centre and limited-slip differentials, weight distribution, progressive springs, bump and rebound damping, anti-roll bars, Ackermann steering, toe and camber, tyre load sensitivity, relaxation, temperature and wear, loose road edges and ice or mud patches, brake bias, heat and fade, damage, and hill hold.`;
  bootProg(0.03, 'Loading real county roads');
  await loadWVIndex();
  if (isWV() && !WV) S.loc = 0;
  if (!Object.keys(REAL).length && LOCATIONS[S.loc].real) S.loc = 0;
  if (WV && !WV[S.county]) S.county = 0;
  if (isWV() && !WV[S.county].stages[S.stage]) S.stage = 0;
  if (!WVI && isWVI()) S.loc = 0;
  if (isWVI() && !WVI[S.stage]) S.stage = 0;
  clsSel = CARS[S.car].cls;
  bootProg(0.04, 'Starting the WebGPU renderer');
  await renderer.init();
  const webgpu = !!renderer.backend.isWebGPUBackend;
  $('rendInfo').textContent = webgpu ? 'Rendering with WebGPU.' : S.renderer === 'webgl' ? 'Rendering with WebGL 2, as chosen.' : "Rendering with WebGL 2, because this browser doesn't offer WebGPU.";
  $('rendRow').innerHTML = [['webgpu', 'WebGPU'], ['webgl', 'WebGL 2']].map(([k, l]) => `<button class="chip${S.renderer === k ? ' on' : ''}" data-r="${k}">${l}</button>`).join('');
  $('rendRow').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.r === S.renderer) return; S.renderer = b.dataset.r; saveSettings(); location.reload(); };
  bootProg(0.06, 'Checking for WebGPU compute');
  world.gpu = await Promise.race([initGPU(), new Promise(r => setTimeout(() => r(null), 4000))]);
  bootProg(0.1, 'Building car');
  await spawnCar();
  renderer.setAnimationLoop(frame);
  bootProg(0.2, 'Generating stage');
  try { await document.fonts?.load('800 italic 40px "Barlow Condensed"'); } catch (e) {}
  await loadStage();
  booted = true;
  bootProg(1, 'Waiting for the PIN');
  await pinReady;
  renderMenu();
  state = 'menu';
  $('menu').hidden = false;
  $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 500);
  window.__apex = { world, get veh() { return veh; }, get lights() { return lightsSet; }, get tyreT() { return tyreT; }, input, startRace, get state() { return state; }, renderer, camera, scene, get pipeline() { return pipeline; }, webgpu, setQ: k => { S.quality = k; },
    advance(sec, draw = true, h = 1 / 60) { manual = true; const n = Math.round(sec / h); for (let i = 0; i < n; i++) tick(h, false); if (draw) tick(h, true); },
    resume() { manual = false; }, setCamForTest: i => setCam(i), pickCar: i => { S.car = i; return spawnCar(); }, set interp(v) { ip.disabled = !v; }, look: v => { testLook = v; }, get carMesh() { return carMesh; }, camName: i => CAMS[i].name, setMode, flat, sun, get race() { return race; }, initGPU };
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
