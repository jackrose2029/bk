/* Live Neck for ManicRulesGuitar 4.0. Produced by Jack Orville Rose Jr. GPL-3.0-or-later.
   A neck you can play, a band behind it, and rings that close on the notes to land on when the chord changes.
   Everything is made here on the device: the strings, the band and the note finder. Nothing is recorded or sent. */
(() => {
'use strict';
if (/[?&]library/.test(location.search)) try { if (localStorage.getItem('fretlab.nointro') === '1') { location.replace('../beta/index.html?nointro'); return; } } catch (e) { /* storage is off */ }
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (a, n) => ((a % n) + n) % n;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CALM = matchMedia('(prefers-reduced-motion: reduce)');

/* ================= music ================= */
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
const WORD = ['root', 'flat 9th', '9th', 'minor 3rd', '3rd', '4th', 'flat 5th', '5th', 'sharp 5th', '6th', 'flat 7th', 'major 7th'];
const Q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus4: [0, 5, 7], sus2: [0, 2, 7], m9: [0, 3, 7, 10, 2], 9: [0, 4, 7, 10, 2], add9: [0, 4, 7, 2], madd9: [0, 3, 7, 2],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], maj9: [0, 4, 7, 11, 2], 'maj7#11': [0, 4, 7, 11, 6], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], '7sus4': [0, 5, 7, 10], '9sus4': [0, 5, 7, 10, 2], 5: [0, 7],
  13: [0, 4, 7, 10, 9], m11: [0, 3, 7, 10, 5], '7#9': [0, 4, 7, 10, 3], '7b9': [0, 4, 7, 10, 1], mmaj7: [0, 3, 7, 11], '7#11': [0, 4, 7, 10, 6] };
const SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10],
  'harmonic minor': [0, 2, 3, 5, 7, 8, 11], 'phrygian dominant': [0, 1, 4, 5, 7, 8, 10], blues: [0, 3, 5, 6, 7, 10], majblues: [0, 2, 3, 4, 7, 9], hirajoshi: [0, 2, 3, 7, 8], iwato: [0, 1, 5, 6, 10], insen: [0, 1, 5, 7, 10],
  hirajoshi3: [0, 4, 5, 9, 11], hirajoshi5: [0, 1, 5, 6, 10], diminished: [0, 2, 3, 5, 6, 8, 9, 11], wholetone: [0, 2, 4, 6, 8, 10] };
const SCN = { major: 'major', minor: 'minor', majblues: 'major blues', insen: 'in-sen', wholetone: 'whole tone', hirajoshi3: 'hirajoshi mode 3', hirajoshi5: 'hirajoshi mode 5' };
const PARENT = { major: 0, minor: 3, dorian: -2, mixolydian: -7, lydian: -5, phrygian: -4, 'harmonic minor': 3, blues: 3, hirajoshi: 3, iwato: -4, insen: -4, 'phrygian dominant': 8 };
const parsePc = s => { const m = /^([A-G])([#b♯♭]?)/.exec(s || 'C'); return m ? mod({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (/[#♯]/.test(m[2]) ? 1 : /[b♭]/.test(m[2]) ? -1 : 0), 12) : 0; };

// [name, about, scale, usual key, band, tempo, chords as [semitones above the key, quality, bars]]
const PROGS = [
  ['Falling leaves', 'i  ♭VI  ♭III  ♭VII', 'minor', 9, 'soul', 78, [[0, 'm'], [8, ''], [3, ''], [10, '']]],
  ['Twelve-bar blues', 'I7  IV7  V7', 'blues', 9, 'shuffle', 104, [[0, '7', 4], [5, '7', 2], [0, '7', 2], [7, '7'], [5, '7'], [0, '7'], [7, '7']]],
  ['Minor blues', 'i7  iv7  ♭VI7  V7', 'blues', 0, 'shuffle', 84, [[0, 'm7', 4], [5, 'm7', 2], [0, 'm7', 2], [8, '7'], [7, '7'], [0, 'm7'], [7, '7']]],
  ['Four chords of pop', 'I  V  vi  IV', 'major', 7, 'rock', 100, [[0, ''], [7, ''], [9, 'm'], [5, '']]],
  ['Two five one', 'ii7  V7  Imaj7', 'major', 0, 'swing', 132, [[2, 'm7'], [7, '7'], [0, 'maj7', 2]]],
  ['Evening bossa', 'Imaj7  vi7  ii7  V7', 'major', 5, 'bossa', 126, [[0, 'maj7', 2], [9, 'm7', 2], [2, 'm7', 2], [7, '7', 2]]],
  ['Dorian groove', 'i7  IV7', 'dorian', 2, 'funk', 98, [[0, 'm7', 2], [5, '7', 2]]],
  ['Road song', 'I  ♭VII  IV  I', 'mixolydian', 2, 'rock', 112, [[0, ''], [10, ''], [5, ''], [0, '']]],
  ['Andalusian steps', 'i  ♭VII  ♭VI  V', 'harmonic minor', 9, 'latin', 108, [[0, 'm'], [10, ''], [8, ''], [7, '']]],
  ['Doo-wop', 'I  vi  IV  V', 'major', 0, 'soul', 92, [[0, ''], [9, 'm'], [5, ''], [7, '']]],
  ['Canon', 'I  V  vi  iii  IV  I  IV  V', 'major', 2, 'pop', 76, [[0, ''], [7, ''], [9, 'm'], [4, 'm'], [5, ''], [0, ''], [5, ''], [7, '']]],
  ['Royal road', 'IVmaj7  V7  iii7  vi7', 'major', 0, 'pop', 116, [[5, 'maj7'], [7, '7'], [4, 'm7'], [9, 'm7']]],
  ['Island time', 'I  IV  V  IV', 'major', 9, 'reggae', 76, [[0, ''], [5, ''], [7, ''], [5, '']]],
  ['Late-night loop', 'ii9  V13  Imaj9  vi9', 'major', 3, 'lofi', 78, [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']]],
  ['Front porch', 'I  IV  I  V', 'major', 7, 'train', 116, [[0, '', 2], [5, '', 2], [0, '', 2], [7, '', 2]]],
  ['Around the circle', 'i7  iv7  ♭VII7  ♭IIImaj7  ♭VImaj7  iiø  V7  i7', 'minor', 9, 'swing', 120, [[0, 'm7'], [5, 'm7'], [10, '7'], [3, 'maj7'], [8, 'maj7'], [2, 'm7b5'], [7, '7'], [0, 'm7']]],
  ['One-chord funk', 'I7', 'mixolydian', 4, 'funk', 104, [[0, '9', 4]]],
  ['Lydian sky', 'Imaj7  II', 'lydian', 5, 'pop', 88, [[0, 'maj7', 2], [2, '', 2]]]
];

// strings are listed from the highest-sounding edge of the neck to the lowest
const INST = { guitar: ['Guitar', [64, 59, 55, 50, 45, 40]], dropd: ['Guitar, drop D', [64, 59, 55, 50, 45, 38]], dadgad: ['Guitar, DADGAD', [62, 57, 55, 50, 45, 38]], openg: ['Guitar, open G', [62, 59, 55, 50, 43, 38]], half: ['Guitar, half step down', [63, 58, 54, 49, 44, 39]],
  seven: ['7-string guitar', [64, 59, 55, 50, 45, 40, 35]], bari: ['Baritone guitar', [59, 54, 50, 45, 40, 35]], bass: ['Bass', [43, 38, 33, 28]], bass5: ['5-string bass', [43, 38, 33, 28, 23]], uke: ['Ukulele', [69, 64, 60, 67]], mando: ['Mandolin', [76, 69, 62, 55]] };
const TONES = { nylon: 'Nylon strings', steel: 'Steel strings', clean: 'Clean electric', lead: 'Lead electric' };

/* ================= settings ================= */
const KEEP = 'mrg.live', P = { inst: 'guitar', tone: 'nylon', labels: 'note', lefty: false, prog: 0, song: null, key: 9, feel: 'soul', bpm: 78, show: 'scale', lo: null, hset: 'nat', band: .7, count: true, best: 0, hunt: {}, hbest: {}, seen: 0 };
try { Object.assign(P, JSON.parse(localStorage.getItem(KEEP) || '{}')); } catch (e) { /* first visit, or storage is off */ }
if (!INST[P.inst]) P.inst = 'guitar'; if (!TONES[P.tone]) P.tone = 'nylon'; if (!PROGS[P.prog]) P.prog = 0;
let keepT = 0; const keep = () => { clearTimeout(keepT); keepT = setTimeout(() => { try { localStorage.setItem(KEEP, JSON.stringify(P)); } catch (e) { /* not kept */ } }, 200); };

let mode = 'jam', TUN = INST[P.inst][1], NF = 15;
let chart = null, chord = null, scale = SC.minor, scaleName = 'minor', NAMES = SHARP;
const nm = pc => NAMES[mod(pc, 12)], tones = c => (Q[c.q] || Q['']).map(x => mod(c.pc + x, 12));
// chord tones are spelled from the chord's own letters: the 7th of D flat 7 is C flat, not B
const LET = 'CDEFGAB', LPC = [0, 2, 4, 5, 7, 9, 11];
function spell(c, pc) { const iv = mod(pc - c.pc, 12), root = nm(c.pc), aug = c.q === 'aug', st = [0, 1, 1, c.q === '7#9' ? (Q[c.q].includes(4) ? 1 : 2) : 2, 2, 3, /#11/.test(c.q) ? 3 : 4, 4, aug ? 4 : 5, c.q === 'dim7' ? 6 : 5, 6, 6][iv], L = (LET.indexOf(root[0]) + st) % 7, d = mod(pc - LPC[L] + 6, 12) - 6; return Math.abs(d) > 1 ? nm(pc) : LET[L] + (d > 0 ? '♯' : d < 0 ? '♭' : ''); }
const sym = q => q.replace(/b/g, '♭').replace(/#/g, '♯'), cname = c => nm(c.pc) + sym(c.q);

/* a chart is a flat list of chords with a start and a length in beats */
function build() {
  const s = P.song, L = []; let beats = 4, sub = 0;
  if (s) {
    const [a, b] = s.m.split('/').map(Number); beats = a || 4; if (b === 8 && a % 3 === 0 && a > 3) { beats = a / 3; sub = 3; } else if (b === 8 && a === 3) beats = 3; else if (a === 12) { beats = 4; } else if (b === 1) beats = 4; if (beats < 2) beats = 2;
    scaleName = String(s.mode).toLowerCase(); if (!SC[scaleName]) scaleName = 'major'; const shift = P.key - parsePc(s.k); let at = 0;
    for (const [name, bars] of s.secs) bars.forEach((bar, i) => { const tk = bar.split(/\s+/).map(t => /^([A-G][#b]?)([^/]*)/.exec(t)).filter(Boolean); if (!tk.length && L.length) { L[L.length - 1].len += beats; at += beats; return; } let left = beats; tk.forEach((m, j) => { const len = j === tk.length - 1 ? left : Math.max(1, Math.round(beats / tk.length)); if (left <= 0) return; L.push({ pc: mod(parsePc(m[1]) + shift, 12), q: Q[m[2]] ? m[2] : /^m(?!aj)/.test(m[2]) ? 'm' : '', at, len: Math.min(len, left), sec: i || j ? '' : name }); at += Math.min(len, left); left -= len; }); });
  } else { const p = PROGS[P.prog]; scaleName = p[2]; let at = 0; for (const [d, q, n = 1] of p[6]) for (let i = 0; i < n; i++) { L.push({ pc: mod(P.key + d, 12), q: String(q), at, len: 4, sec: '' }); at += 4; } }
  scale = SC[scaleName]; const par = mod(P.key + (PARENT[scaleName] ?? 0), 12); NAMES = [5, 10, 3, 8, 1].includes(par) ? FLAT : SHARP;
  chart = { L, beats, sub, total: L.reduce((n, c) => n + c.len, 0) || 4 }; chord = L[0]; cursorBar = 0; shapeCache.clear(); autoPos(); lane(true); dirty = true;
}
const inScale = pc => scale.includes(mod(pc - P.key, 12));
const pentSet = () => { if (scale.length <= 6) return scale; const minor = scale.includes(3); return minor ? (scale.includes(1) ? [0, 1, 5, 7, 10] : scale.includes(10) ? [0, 3, 5, 7, 10] : [0, 3, 5, 7, 11]) : [0, 2, 4, 7, 9].filter(x => scale.includes(x)); };

/* where on the neck: null is all of it, otherwise a box of five frets */
let lo = null; const BOX = 5;
function autoPos() { if (P.lo === 'all') { lo = null; return posText(); } if (typeof P.lo === 'number') { lo = clamp(P.lo, 0, NF - BOX + 1); return posText(); } const r = mod(P.key - TUN[TUN.length - 1], 12), minor = scale.includes(3) && !scale.includes(4); lo = clamp(minor ? r : r - 1, 0, NF - BOX + 1); if (lo === 0 && r > 0 && minor) lo = r; posText(); }
const posText = () => { $('pos').textContent = lo == null ? 'Whole neck' : lo === 0 ? 'Frets 0 to 4' : `Frets ${lo} to ${lo + BOX - 1}`; };
const inBox = f => lo == null || (f >= lo && f < lo + BOX);

/* a playable shape for a chord near the box: four frets or fewer, root in the bass when it can be */
const shapeCache = new Map();
function shape(c) {
  const key = c.pc + '|' + c.q + '|' + lo; if (shapeCache.has(key)) return shapeCache.get(key);
  const T = tones(c), n = TUN.length, want = lo == null ? 0 : lo; let best = null, bs = -1e9; const need = T.filter((_, i) => i === 1 || i === 3 || (T.length < 4 && i < 3)), re = P.inst === 'uke';
  for (let b = 1; b <= NF - 3; b++) {
    const opts = TUN.map(o => { const r = []; for (let f = b; f < b + 4; f++) if (T.includes(mod(o + f, 12))) r.push(f); if (b <= 3 && T.includes(mod(o, 12))) r.push(0); return r; });
    const pick = new Array(n);
    const go = (s, low) => {
      if (s < 0) {
        const got = pick.map((f, i) => f < 0 ? -1 : mod(TUN[i] + f, 12)), on = pick.filter(f => f >= 0).length; if (on < Math.min(3, n)) return; if (!need.every(x => got.includes(x))) return;
        const fr = pick.filter(f => f > 0), mn = fr.length ? Math.min(...fr) : 0, fingers = fr.length ? fr.filter(f => f > mn).length + 1 : 0, barre = pick.some(f => f === 0) && fr.filter(f => f === mn).length > 2; if (fingers > 4) return;
        const spread = fr.length ? Math.max(...fr) - mn : 0, bass = got[low];
        const sc = on * 3 + new Set(got.filter(x => x >= 0)).size * 5 + (re || bass === c.pc ? 14 : bass === T[2] ? 2 : -4) - spread * 1.5 - fingers - (barre ? 6 : 0) - Math.abs(mn - Math.max(1, want)) * (lo == null ? .5 : 1.6) + (pick.includes(0) && want <= 3 ? 2 : 0) - (pick.includes(0) && want > 4 ? 8 : 0);
        if (sc > bs) { bs = sc; best = pick.slice(); } return;
      }
      for (const f of opts[s]) { pick[s] = f; go(s - 1, low < 0 ? s : low); }
      if (low < 0 && s > 1) { pick[s] = -1; go(s - 1, -1); }
    };
    go(n - 1, -1);
  }
  best = best || TUN.map(o => { for (let f = 0; f < 12; f++) if (T.includes(mod(o + f, 12))) return f; return 0; }); shapeCache.set(key, best); return best;
}

/* ================= sound ================= */
let AC = null, OUT, BAND, REV, TB = {}, KIT = {}; const cache = new Map(), voices = [];
function audio() {
  if (AC) { if (AC.state !== 'running') AC.resume(); return AC; }
  AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18; comp.connect(AC.destination);
  OUT = AC.createGain(); OUT.gain.value = .9; OUT.connect(comp); BAND = AC.createGain(); BAND.gain.value = P.band; BAND.connect(OUT);
  REV = AC.createConvolver(); const n = AC.sampleRate * 1.7 | 0, ir = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.65 - .5 * t); d[i] = y * Math.pow(1 - t, 3) * (i < 500 ? i / 500 : 1); } }
  REV.buffer = ir; const rg = AC.createGain(); rg.gain.value = .5; REV.connect(rg); rg.connect(OUT);
  const eq = (type, f, g, q = 1) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; b.Q.value = q; return b; };
  const bus = (k, wet, ...ch) => { const inp = AC.createGain(); let x = inp; for (const c of ch) { x.connect(c); x = c; } x.connect(OUT); const s = AC.createGain(); s.gain.value = wet; x.connect(s); s.connect(REV); TB[k] = inp; };
  bus('nylon', .3, eq('peaking', 105, 5, 1.6), eq('peaking', 230, 3, 1.2), eq('highshelf', 3200, -5));
  bus('steel', .26, eq('peaking', 190, 3, 1.4), eq('peaking', 2800, 2, .8), eq('highshelf', 7000, 2));
  const trim = AC.createGain(); trim.gain.value = 1; bus('clean', .34, eq('highpass', 90, 0, .7), eq('peaking', 900, 2, .8), eq('lowpass', 5200, 0, .7), trim);
  const pre = AC.createGain(); pre.gain.value = 5; const ws = AC.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cv[i] = Math.tanh(x * 2.6 + .12) - Math.tanh(.12); } ws.curve = cv; ws.oversample = '4x'; const post = AC.createGain(); post.gain.value = .3;
  bus('lead', .3, eq('highpass', 140, 0, .7), pre, ws, eq('peaking', 750, 4, .7), eq('lowpass', 3900, 0, .9), post);
  bus('bass', .03, eq('lowpass', 1400, 0, .7), eq('peaking', 80, 3, 1));
  kit(); return AC;
}
// Plucked string: a burst of noise going round a delay line that is as long as one cycle (Karplus and Strong's method, tuned).
const KP = { nylon: { bright: .42, damp: .42, t60: 3.4, pick: .28, g: .9 }, steel: { bright: .85, damp: .2, t60: 4.6, pick: .16, g: .62 }, clean: { bright: .7, damp: .22, t60: 5, pick: .22, g: .7 }, lead: { bright: .75, damp: .2, t60: 7, pick: .2, g: .7 }, bass: { bright: .3, damp: .36, t60: 2.6, pick: .3, g: 1.1 } };
function string(midi, tone) {
  const key = tone + midi, hit = cache.get(key); if (hit) return hit;
  const K = KP[tone], sr = AC.sampleRate, f = 440 * 2 ** ((midi - 69) / 12), len = Math.min(3.6, K.t60 * .8) * sr | 0, buf = AC.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const damp = clamp(K.damp * (1 - (midi - 40) / 110), .06, .6), per = sr / f, M = Math.floor(per - damp / (1 - damp) - .3), eta = per - damp / (1 - damp) - M, ap = (1 - eta) / (1 + eta), loss = Math.pow(10, -3 / (f * K.t60 * clamp(1.25 - (midi - 40) / 90, .4, 1.2)));
  const ring = new Float32Array(M), ex = new Float32Array(M); let y = 0, mean = 0; for (let i = 0; i < M; i++) { y += ((Math.random() * 2 - 1) - y) * K.bright; ex[i] = y; mean += y; } mean /= M; const pk = Math.max(1, Math.round(M * K.pick)); for (let i = 0; i < M; i++) ring[i] = (ex[i] - mean) - (ex[mod(i - pk, M)] - mean) * .85;
  let p = 0, lp = 0, ax = 0, ay = 0, peak = 0; for (let i = 0; i < len; i++) { const x = ring[p]; d[i] = x; const a = Math.abs(x); if (a > peak) peak = a; lp = x * (1 - damp) + lp * damp; const z = lp * loss, o = ap * z + ax - ap * ay; ax = z; ay = o; ring[p] = o; if (++p === M) p = 0; }
  const g = K.g / (peak || 1), fade = len * .25 | 0; for (let i = 0; i < len; i++) { let v = d[i] * g; if (i < 24) v *= i / 24; if (i > len - fade) v *= (len - i) / fade; d[i] = v; }
  cache.set(key, buf); return buf;
}
function pluck(s, midi, vel = .8, when = 0, tone = P.tone) {
  audio(); const t = Math.max(AC.currentTime, when), src = AC.createBufferSource(), g = AC.createGain(); src.buffer = string(midi, tone); g.gain.value = vel; src.connect(g); g.connect(TB[tone]); src.start(t);
  const old = voices[s]; if (old && s < 90) old.g.gain.setTargetAtTime(0, t, .018); if (s < 90) voices[s] = { src, g, midi, base: midi }; return src;
}
function glide(s, midi) { const v = voices[s]; if (!v) return pluck(s, midi); v.midi = midi; v.src.playbackRate.setTargetAtTime(2 ** ((midi - v.base) / 12), AC.currentTime, .012); }

/* the kit is drawn once into buffers */
function kit() {
  const sr = AC.sampleRate, mk = (k, dur, fn) => { const n = dur * sr | 0, b = AC.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, n, sr); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) d[i] = d[i] / m * (i > n - 200 ? (n - i) / 200 : 1); KIT[k] = b; }, N = () => Math.random() * 2 - 1;
  mk('k', .38, (d, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += (46 + 110 * Math.exp(-t * 34)) / sr * 6.2832; d[i] = Math.sin(ph) * Math.exp(-t * 9) + (t < .006 ? N() * .35 * (1 - t / .006) : 0); } });
  mk('s', .3, (d, n) => { let h = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); h += (w - h) * .35; d[i] = (w - h) * .8 * Math.exp(-t * 17) + Math.sin(6.2832 * (188 * t + 1.1 * (1 - Math.exp(-t * 40)))) * .75 * Math.exp(-t * 26); } });
  mk('b', .26, (d, n) => { let h = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); h += (w - h) * .5; d[i] = (w - h * .6) * Math.min(1, t * 60) * Math.exp(-t * 15); } });
  const metal = (dur, dec, noise) => (d, n) => { const fs = [2123, 3187, 4219, 5411, 6637, 8093]; let h1 = 0, h2 = 0; for (let i = 0; i < n; i++) { const t = i / sr; let x = N() * noise; for (const f of fs) x += (((f * t) % 1) < .5 ? .16 : -.16); h1 += (x - h1) * .55; const y = x - h1; h2 += (y - h2) * .4; d[i] = (y - h2 * .6) * Math.exp(-t * dec); } };
  mk('h', .07, metal(.07, 70, .8)); mk('o', .34, metal(.34, 11, .9)); mk('r', .9, metal(.9, 5.5, .35)); mk('c', 1.5, metal(1.5, 3, 1.1));
  mk('i', .06, (d, n) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (Math.sin(6.2832 * 1650 * t) + .6 * Math.sin(6.2832 * 820 * t)) * Math.exp(-t * 90); } });
  mk('a', .09, (d, n) => { let h = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); h += (w - h) * .7; d[i] = (w - h) * Math.sin(Math.PI * t / .09) ** 2; } });
}
function drum(k, t, v, pan = 0) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = KIT[k]; g.gain.value = v * (.9 + Math.random() * .2); s.playbackRate.value = .985 + Math.random() * .03; s.connect(g); if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(BAND); } else g.connect(BAND); s.start(t); hush.add(s); s.onended = () => hush.delete(s); }
const hush = new Set();
function bass(m, t, dur, v) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = string(m, 'bass'); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + dur * .92, .03); s.connect(g); g.connect(BAND); s.start(t); s.stop(t + dur + .3); hush.add(s); s.onended = () => hush.delete(s); }
function comp(c, kind, t, dur, v) {
  const T = tones(c), notes = [...new Set(T.length > 3 ? T.slice(1) : T)].map(p => 55 + mod(p - 55 + 0, 12)).sort((a, b) => a - b), g = AC.createGain(); g.connect(BAND); const s = AC.createGain(); s.gain.value = .35; g.connect(s); s.connect(REV);
  if (kind === 'strum' || kind === 'chop') { const L = T.map(p => 48 + mod(p - 48, 12)).concat(T.slice(0, 2).map(p => 60 + mod(p, 12))).sort((a, b) => a - b); L.forEach((m, i) => { const q = AC.createBufferSource(), e = AC.createGain(); q.buffer = string(m, 'steel'); const at = t + i * .011; e.gain.setValueAtTime(v * .5, at); e.gain.setTargetAtTime(0, at + (kind === 'chop' ? .05 : dur * .95), kind === 'chop' ? .02 : .08); q.connect(e); e.connect(g); q.start(at); q.stop(at + (kind === 'chop' ? .3 : dur + .5)); hush.add(q); q.onended = () => hush.delete(q); }); return; }
  for (const m of notes) { const f = 440 * 2 ** ((m - 69) / 12), o = AC.createOscillator(), e = AC.createGain(); o.frequency.value = f;
    if (kind === 'ep') { const mo = AC.createOscillator(), mg = AC.createGain(); mo.frequency.value = f; mg.gain.setValueAtTime(f * 1.5 * v, t); mg.gain.setTargetAtTime(f * .12, t, .22); mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(t + dur + .5); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * .2, t + .004); e.gain.setTargetAtTime(v * .07, t + .01, .5); }
    else { o.type = kind === 'organ' ? 'sine' : 'triangle'; const o2 = AC.createOscillator(), g2 = AC.createGain(); o2.frequency.value = f * (kind === 'organ' ? 2 : 1.003); g2.gain.value = kind === 'organ' ? .5 : .8; o2.connect(g2); g2.connect(e); o2.start(t); o2.stop(t + dur + .6); hush.add(o2); o2.onended = () => hush.delete(o2); const at = kind === 'pad' ? .25 : .008; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * .1, t + at); }
    e.gain.setTargetAtTime(0, t + dur * .95, kind === 'pad' ? .16 : .05); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur + .6); hush.add(o); o.onended = () => hush.delete(o); }
}

/* ================= the band ================= */
// Four beats. sub is steps to a beat. X loud, x normal, - soft. Bass: 1 root, 5 fifth, 8 octave, 3 third, 7 seventh, a step into the next chord. Comp: x short, L long.
const FEEL = {
  soul: { n: 'Soul ballad', sub: 3, k: 'x.....x..x..', s: '...X.....X..', h: 'x-xx-xx-xx-x', b: '1.....1.5..a', c: 'L.....L.....', ci: 'ep' },
  pop: { n: 'Easy pop', sub: 4, k: 'x.....x.x.......', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.', b: '1.....1.1.....5.', c: 'L.......L.....x.', ci: 'strum' },
  rock: { n: 'Rock', sub: 4, k: 'X.....x.X.x.....', s: '....X.......X...', h: 'X.x.X.x.X.x.X.x.', b: '1.1.1.1.1.1.5.a.', c: 'L.....x.L...x.x.', ci: 'strum' },
  shuffle: { n: 'Blues shuffle', sub: 3, k: 'X.....x..x..', s: '...X.....X.-', h: 'X.xX.xX.xX.x', b: '1.13.35.57.a', c: '..x..x..x..x', ci: 'organ' },
  funk: { n: 'Funk', sub: 4, k: 'X..x......x..x..', s: '....X..-.-..X..-', h: 'x-x-x-x-x-x-x-o.', b: '1..8..1...7.8..a', c: '..x..x....x..x..', ci: 'chop' },
  swing: { n: 'Jazz swing', sub: 3, k: '-..-..-..-..', s: '........-...', r: 'X..x.xX..x.x', p: '...x.....x..', b: '1..3..5..a..', c: 'x....x...x..', ci: 'ep' },
  bossa: { n: 'Bossa nova', sub: 4, k: 'x..xx..xx..xx..x', i: 'x..x..x...x..x..', a: 'x-x-x-x-x-x-x-x-', b: '1..15...5..51..a', c: 'x..x..x...x..x..', ci: 'strum' },
  reggae: { n: 'Reggae', sub: 4, k: '........X.......', i: '........x.......', h: '..x-..x-..x-..x-', b: '1..1..5...3.5...', c: '....x.......x...', ci: 'chop', d: 'organ', dc: '..x.x.x...x.x.x.' },
  latin: { n: 'Latin', sub: 4, k: 'x..x..x.x..x..x.', i: 'x..x..x...x.x...', a: 'xx-xxx-xxx-xxx-x', b: '1.....5.8.....5.', c: 'x.xx.x.xx.xx.x.x', ci: 'strum' },
  lofi: { n: 'Lo-fi', sub: 4, sw: .16, k: 'X......x..x.....', s: '....x.......x..-', h: 'x-x.x-x.x-x.x-xo', b: '1......1..5.....', c: 'L.........x.....', ci: 'ep' },
  train: { n: 'Country train', sub: 4, k: 'x...x...x...x...', b2: '--X---X---X---X-', b: '1.......5.......', c: '....x.x.....x.x.', ci: 'strum' },
  quiet: { n: 'Quiet, no drums', sub: 4, b: '1.......5.......', c: 'L...............', ci: 'pad' },
  click: { n: 'Click only', sub: 1, i: 'Xxxx' }
};
// Other meters are worked out from the feel: weight on beat one, the answer after it.
function groove(id, beats, sub) {
  const F = FEEL[id] || FEEL.pop; if (beats === 4 && !(sub === 3 && F.sub === 4)) return F; if (id === 'click') return { ...F, i: 'X' + 'x'.repeat(beats - 1) };
  const s = sub || F.sub || 4, n = beats * s, L = () => new Array(n).fill('.'), k = L(), sn = L(), h = L(), b = L(), c = L(); k[0] = 'X'; b[0] = '1'; c[0] = 'L';
  for (let i = 0; i < n; i++) if (s === 3 || i % 2 === 0) h[i] = i % s ? '-' : 'x';
  if (beats === 3) { sn[s] = '-'; sn[2 * s] = 'x'; b[2 * s] = '5'; c[s] = 'x'; c[2 * s] = 'x'; } else { for (let q = 1; q < beats; q += 2) sn[q * s] = 'X'; for (let q = 2; q < beats; q += 2) { k[q * s] = 'x'; b[q * s] = '5'; } }
  b[n - 1] = 'a'; const j = a => a.join(''), soft = !F.k; return { sub: s, k: soft ? '' : j(k), s: soft ? '' : j(sn), h: soft ? '' : j(h), b: j(b), c: j(c), ci: F.ci, sw: F.sw };
}
let playing = false, t0 = 0, spb = .5, step = 0, timer = 0, startBeat = 0, G = null;
const nowBeat = () => { if (!playing) return cursorBar * chart.beats; const lat = AC.outputLatency || AC.baseLatency || 0; return (AC.currentTime - lat - t0) / spb; };
const chordAt = b => { b = mod(b, chart.total); const L = chart.L; let a = 0, z = L.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (L[m].at <= b + 1e-6) a = m; else z = m - 1; } return a; };
function start() {
  audio(); if (playing) return; spb = 60 / P.bpm; G = groove(P.feel, chart.beats, chart.sub); playing = true; startBeat = cursorBar * chart.beats; const lead = P.count ? chart.beats : 0; t0 = AC.currentTime + .12 + lead * spb - startBeat * spb; step = startBeat * G.sub;
  for (let i = 0; i < lead; i++) drum('i', AC.currentTime + .12 + i * spb, i ? .35 : .55); land = { at: -1, done: true }; rollStart(); timer = setInterval(sched, 40); sched(); $('go').textContent = 'Stop'; $('go').classList.add('on'); lastIdx = -1; idleOff(); try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { wake = w; if (!playing) w.release(); }).catch(() => {}); } catch (e) { /* fine without */ }
}
let wake = null;
function stop() { if (!playing) return; rollStop(); const b = nowBeat(); playing = false; clearInterval(timer); for (const s of hush) try { s.stop(); } catch (e) { /* not started */ } hush.clear(); cursorBar = clamp(Math.floor(mod(Math.max(b, 0), chart.total) / chart.beats), 0, nBars() - 1); $('go').textContent = 'Start the band'; $('go').classList.remove('on'); if (wake) { wake.release().catch(() => {}); wake = null; } lane(true); dirty = true; }
const nBars = () => Math.ceil(chart.total / chart.beats);
const retime = bpm => { if (playing) { const b = (AC.currentTime - t0) / spb; spb = 60 / bpm; t0 = AC.currentTime - b * spb; } };
const V = { X: 1, x: .72, '-': .3 };
function sched() {
  const ahead = AC.currentTime + (document.hidden ? 1.4 : .16);
  for (; ;) {
    const sub = G.sub, bt = step / sub; let t = t0 + bt * spb; if (G.sw && step % 2) t += G.sw * spb / sub; if (t > ahead) break; if (t < AC.currentTime - .05) { step++; continue; }
    const n = chart.beats * sub, p = step % n, bar = Math.floor(step / n), at = k => G[k] ? G[k][p % G[k].length] : '.', v = k => V[at(k)] || 0, i = chordAt(bt), c = chart.L[i], cs = Math.abs(mod(bt, chart.total) - c.at) < 1e-6, nx = chart.L[(i + 1) % chart.L.length], left = c.at + c.len - mod(bt, chart.total), stepDur = spb / sub;
    const fill = bar % 8 === 7 && p >= n - sub && P.feel !== 'click' && G.k && G.s;
    if (v('k')) drum('k', t, v('k') * .95); if (!fill && v('s')) drum('s', t, v('s') * .6); if (fill && (sub > 1)) drum('s', t, .25 + .4 * (p - n + sub) / sub);
    if (at('h') === 'o') drum('o', t, .2, .25); else if (v('h')) drum('h', t, v('h') * .27, .25); if (v('r')) drum('r', t, v('r') * .2, .3); if (v('p')) drum('h', t, .2, .2); if (v('i')) drum('i', t, v('i') * .32, -.2); if (v('a')) drum('a', t, v('a') * .24, -.3); if (v('b2')) drum('b', t, v('b2') * .38, .1);
    if (bar % 8 === 0 && !p && bar && G.k && P.feel !== 'swing' && P.feel !== 'bossa') drum('c', t, .22, -.2);
    if (G.b) { let k = at('b'); if (cs) k = '1'; if (k !== '.') { const T = Q[c.q] || Q[''], root = 28 + mod(c.pc - 28, 12), th = T[1], fi = T.includes(7) ? 7 : T.includes(6) ? 6 : T.includes(8) ? 8 : 7, to = 28 + mod(nx.pc - 28, 12); let m = k === '5' ? root + fi : k === '8' ? root + 12 : k === '3' ? root + th : k === '7' ? root + (T.includes(11) ? 11 : T.includes(9) && !T.includes(10) ? 9 : 10) : k === 'a' ? (left <= 1.01 ? to + (to > root ? -1 : 1) : root + fi) : root; if (m > 50) m -= 12; let len = 1; while (len < n && (G.b[(p + len) % G.b.length] === '.')) len++; bass(m, t, Math.min(len * stepDur, left * spb), k === '1' ? .62 : .5); } }
    if (G.c) { const k = at('c'); if (k !== '.' || cs) { let len = 1; while (len < n && G.c[(p + len) % G.c.length] === '.') len++; const long = k === 'L' || (cs && k === '.'); comp(c, G.ci, t, long ? Math.min(len * stepDur, left * spb) : Math.min(.16, stepDur * .9), .55 + (k === 'L' ? .1 : 0)); } }
    if (G.d && G.dc[p % G.dc.length] !== '.') comp(c, G.d, t, .1, .35);
    step++;
  }
}

/* ================= what you play ================= */
const vib = new Map(), marks = []; let dirty = true, awake = 0; const idleOff = () => { awake = performance.now() + 4000; };
function hit(s, f, opt = {}) {
  const midi = TUN[s] + f; if (!opt.quiet) { if (opt.slide) glide(s, midi); else pluck(s, midi, opt.v || .8); }
  vib.set(s, { f, t: performance.now(), a: opt.v || .8, midi }); marks.push({ s, f, t: performance.now(), kind: opt.kind || 'hit' }); if (marks.length > 40) marks.shift(); idleOff();
  if (mode === 'jam') { log(s, f); judge(midi); } else if (!opt.show) guess(s, f, opt.mic);
}
let strumT = -1e9; function strum(up) { audio(); const sh = shape(chord), L = sh.map((f, s) => [s, f]).filter(x => x[1] >= 0); if (!up) L.reverse(); L.forEach(([s, f], i) => { setTimeout(() => hit(s, f, { v: .62 }), i * 16); }); strumT = performance.now(); }

/* landing: the first note you play around a chord change either belongs to the new chord or it does not */
let land = { at: -1, done: true }, streak = 0, flash = 0;
function judge(midi) {
  if (!playing) return; const b = nowBeat(); if (b < startBeat - .3) return; let i = chordAt(b), c = chart.L[i], since = mod(b, chart.total) - c.at; const left = c.len - since; if (left < .3) { i = (i + 1) % chart.L.length; c = chart.L[i]; since = -left; }
  if (since > 1.1 || chart.L.length < 2) return; const id = Math.round(b - since); if (land.at === id) return; land = { at: id, done: true }; const prev = chart.L[mod(i - 1, chart.L.length)]; if (prev.pc === c.pc && prev.q === c.q) return;
  const iv = mod(midi - c.pc, 12), ok = tones(c).includes(mod(midi, 12)); if (ok) { streak++; flash = performance.now(); $('now').classList.add('hit'); if (streak > P.best) { P.best = streak; keep(); } landText = 'Landed on the ' + WORD[iv]; } else { streak = 0; landText = nm(midi) + ' is outside ' + cname(c); } $('score').innerHTML = `<b>${streak}</b>landed in a row${P.best > 2 ? '<br>best ' + P.best : ''}`; landAt = performance.now(); say2(landText);
}
let landText = '', landAt = 0; const say2 = t => { const e = $('now').querySelector('span'); e.textContent = t; };

/* ---------- the roll: everything you play, as tab ---------- */
let roll = [], base = 0, tail = 0, rolling = false, lastNoteT = 0;
let runAt = 0, runTail = 0; function rollStart() { runAt = roll.length; runTail = tail; base = tail + (roll.length ? 1 : 0) - startBeat; rolling = true; lastBarAt = -1; } function rollStop() { rolling = false; if (!roll.slice(runAt).some(n => !n.bar)) { roll.length = Math.min(roll.length, runAt); tail = runTail; return; } tail = Math.max(tail, Math.ceil(base + Math.max(nowBeat(), startBeat))); roll.push({ bar: true, x: tail, end: true }); tail += .5; }
let lastBarAt = -1;
function log(s, f) {
  const t = performance.now(); let x; if (rolling) { x = base + Math.round(Math.max(nowBeat(), startBeat) * 4) / 4; } else { x = t - lastNoteT < 45 && roll.length ? tail : tail + (t - lastNoteT < 45 ? 0 : .5); } lastNoteT = t; tail = Math.max(tail, x);
  const i = roll.findIndex((n, k) => k > roll.length - 12 && !n.bar && n.x === x && n.s === s); if (i >= 0) roll[i].f = f; else roll.push({ x, s, f, m: TUN[s] + f }); if (roll.length > 3000) { roll.splice(0, 500); runAt = Math.max(0, runAt - 500); } rollBtns(); dirty = true;
}
const notes = () => roll.filter(n => !n.bar), rollBtns = () => { const e = !notes().length; for (const k of ['again', 'copy', 'midi', 'clear']) $(k).disabled = e, $(k).style.opacity = e ? .45 : 1; };
function tabText() {
  const N = notes(); if (!N.length) return ''; const n = TUN.length, cols = new Map(); for (const e of roll) { const k = Math.round(e.x * 4); if (!cols.has(k)) cols.set(k, {}); const c = cols.get(k); if (e.bar) c.bar = e.name || '|'; else (c.n = c.n || {})[e.s] = e.f; }
  const keys = [...cols.keys()].sort((a, b) => a - b), first = Math.round(N[0].x * 4), lab = TUN.map(m => nm(m).padEnd(2)), out = []; let L = lab.map(x => x + '|'), H = '   ';
  const flush = () => { if (L[0].length > 3) out.push([H.trimEnd(), ...L.map(x => x.endsWith('|') ? x : x + '|')].join('\n')); L = lab.map(x => x + '|'); H = '   '; };
  let prev = null; for (const k of keys) { if (k < first - 4) continue; const c = cols.get(k); if (prev != null) { const g = clamp(k - prev, 1, 16) - 1; L = L.map(x => x + '-'.repeat(g)); H += ' '.repeat(g); } if (c.bar) { if (L[0].length > 66) flush(); else if (L[0].length > 3) { L = L.map(x => x.endsWith('|') ? x : x + '|'); H = H.padEnd(L[0].length); } if (c.bar !== '|') H += c.bar + ' '; } if (c.n) { const w = Math.max(...Object.values(c.n).map(f => String(f).length)); L = L.map((x, s) => x + '-' + (c.n[s] != null ? String(c.n[s]) : '').padEnd(w, '-')); } H = H.padEnd(L[0].length); prev = k; if (L[0].length > 92) flush(); } flush();
  return `${title()}\nKey of ${nm(P.key)}, ${P.bpm} BPM. ${INST[P.inst][0]}.\n\n` + out.map(x => x.replace(/^\n/, '')).join('\n\n') + '\n';
}
const title = () => P.song ? P.song.t : PROGS[P.prog][0];
function timed() { const N = notes(); if (!N.length) return []; const o = N[0].x; return N.map((n, i) => { let e = N.slice(i + 1).find(m => m.s === n.s && m.x > n.x); return { ...n, b: n.x - o, d: clamp(e ? e.x - n.x : 1.5, .2, 3) }; }); }
function midiFile() {
  const T = 480, ev = [], vl = n => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; }; for (const n of timed()) { ev.push([Math.round(n.b * T), 0x90, n.m, 92], [Math.round((n.b + n.d * .95) * T), 0x80, n.m, 0]); } ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const us = Math.round(6e7 / P.bpm), prog = { nylon: 24, steel: 25, clean: 27, lead: 30 }[P.tone], tr = [0, 0xff, 0x51, 3, us >> 16 & 255, us >> 8 & 255, us & 255, 0, 0xc0, /bass/.test(P.inst) ? 33 : prog]; let t = 0; for (const [at, ...b] of ev) { tr.push(...vl(at - t), ...b); t = at; } tr.push(0, 0xff, 0x2f, 0); const l = tr.length;
  return new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, T >> 8, T & 255, 0x4d, 0x54, 0x72, 0x6b, l >>> 24, l >> 16 & 255, l >> 8 & 255, l & 255, ...tr]);
}
let replay = []; function hear() { if (replay.length) { replay.forEach(clearTimeout); replay = []; $('again').textContent = 'Hear it'; return; } stop(); audio(); const L = timed(), s = 60 / P.bpm; let end = 0; for (const n of L) { const at = n.b * s * 1000; end = Math.max(end, at + n.d * s * 1000); replay.push(setTimeout(() => { pluck(n.s, n.m, .8); vib.set(n.s, { f: n.f, t: performance.now(), a: .8, midi: n.m }); marks.push({ s: n.s, f: n.f, t: performance.now(), kind: 'hit' }); idleOff(); }, at)); } replay.push(setTimeout(() => { replay = []; $('again').textContent = 'Hear it'; }, end)); $('again').textContent = 'Stop'; }

/* ================= Note Hunt ================= */
let hunt = null; const HF = 12, HS = 60, hk = () => P.inst, NAT = [0, 2, 4, 5, 7, 9, 11];
const stat = (s, f) => (P.hunt[hk()] || {})[s + ':' + f]; const known = (s, f) => { const x = stat(s, f); return !!x && x[3] === 1; };
const spots = () => { const L = []; TUN.forEach((o, s) => { for (let f = 0; f <= HF; f++) { if (!inBox(f)) continue; if (P.hset === 'nat' && !NAT.includes(mod(o + f, 12))) continue; L.push([s, f]); } }); return L; };
function ask() {
  const L = spots().filter(([s, f]) => !hunt.q || s !== hunt.q.s || f !== hunt.q.f), w = L.map(([s, f]) => { const x = stat(s, f); return !x ? 3 : x[3] ? 1 : 5; }); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0) i++; const [s, f] = L[i] || L[0];
  hunt.q = { s, f, pc: mod(TUN[s] + f, 12), t: performance.now(), miss: 0 }; $('ask').querySelector('h2').innerHTML = `Find <em>${noteWord(hunt.q.pc)}</em> on the ${strName(s)} string`; $('say').textContent = `Find ${noteWord(hunt.q.pc)} on the ${strName(s)} string`; dirty = true;
}
const noteWord = pc => NAT.includes(pc) ? SHARP[pc] : SHARP[pc] + ' / ' + FLAT[pc]; const strName = s => { const a = nm(TUN[s]), dup = TUN.filter(m => mod(m - TUN[s], 12) === 0).length > 1; return dup ? (TUN[s] === Math.max(...TUN.filter(m => mod(m - TUN[s], 12) === 0)) ? 'high ' : 'low ') + a : a; };
function huntIntro(done) {
  const L = spots(), k = L.filter(([s, f]) => known(s, f)).length, h = $('ask').querySelector('h2'); $('hTime').hidden = $('hGot').hidden = !done; let slow = '';
  if (done) { const w = L.filter(([s, f]) => stat(s, f) && !known(s, f)).slice(0, 1)[0]; if (w) slow = ` Work on ${noteWord(mod(TUN[w[0]] + w[1], 12))} on the ${strName(w[0])} string.`; }
  h.innerHTML = done ? `You found <em>${done.n}</em>${done.best ? ', your best yet' : ''}<p>You know ${k} of these ${L.length} notes, shown in green.${slow} Go again and the ones you miss come up more often.</p>` : `Learn where every note lives<p>You get a note and a string. Tap the fret, or turn on Listen and play it on your own guitar. You know ${k} of these ${L.length} notes so far.</p>`; $('go').textContent = done ? 'Go again' : 'Start the hunt'; $('go').classList.remove('on'); dirty = true;
}
function huntGo() { audio(); hunt = { n: 0, end: performance.now() + HS * 1000, q: null }; $('hTime').hidden = $('hGot').hidden = false; $('hGot').innerHTML = '<b>0</b>found'; $('go').textContent = 'Stop'; $('go').classList.add('on'); ask(); }
function huntEnd() { const n = hunt.n, k = hk() + P.hset; const best = n > (P.hbest[k] || 0) && n > 0; if (best) P.hbest[k] = n; keep(); hunt = null; huntIntro({ n, best }); }
function guess(s, f, mic) {
  if (!hunt || !hunt.q || hunt.wait) return; const q = hunt.q, midi = TUN[s] + f, right = mic ? midi === TUN[q.s] + q.f : s === q.s && mod(f - q.f, 12) === 0, all = P.hunt[hk()] = P.hunt[hk()] || {}, key = q.s + ':' + q.f, x = all[key] = all[key] || [0, 0, 0, 0], ms = performance.now() - q.t; const mk = marks[marks.length - 1];
  if (right) { if (!q.miss) { x[0]++; x[1]++; } x[2] = Math.round(ms); x[3] = !q.miss && ms < 4000 ? 1 : 0; hunt.n++; $('hGot').innerHTML = `<b>${hunt.n}</b>found`; mk.kind = 'right'; mk.s = q.s; mk.f = q.f; hunt.wait = true; keep(); setTimeout(() => { if (hunt) { hunt.wait = false; ask(); } }, 380); }
  else if (!mic) { if (!q.miss) x[0]++; q.miss++; x[3] = 0; mk.kind = 'wrong'; const d = mod(q.f - f + 6, 12) - 6; $('ask').querySelector('h2').innerHTML = `Find <em>${noteWord(q.pc)}</em> on the ${strName(q.s)} string<p>${s !== q.s ? 'That was the ' + strName(s) + ' string.' : `That was ${noteWord(mod(midi, 12))}. Go ${Math.abs(d)} fret${Math.abs(d) > 1 ? 's' : ''} ${d > 0 ? 'higher' : 'lower'}.`}</p>`; keep(); }
}

/* ================= listening ================= */
let ear = null;
async function listen() {
  const b = $('mic'); if (ear) { ear.stream.getTracks().forEach(t => t.stop()); clearInterval(ear.t); ear = null; b.setAttribute('aria-pressed', false); b.textContent = 'Listen'; return; }
  try {
    audio(); const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), src = AC.createMediaStreamSource(stream), an = AC.createAnalyser(); an.fftSize = 4096; src.connect(an);
    ear = { stream, buf: new Float32Array(4096), last: 0, n: 0, cur: 0, fresh: false, lev: 0 }; ear.t = setInterval(() => { an.getFloatTimeDomainData(ear.buf); hear2(); }, 32); b.setAttribute('aria-pressed', true); b.textContent = 'Listening'; toast(playing || mode === 'jam' ? 'Play your guitar. Headphones keep the band out of the microphone.' : 'Play each note on your own guitar.');
  } catch (e) { toast(e && e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this page in your browser, then press Listen again.' : 'No microphone was found.'); }
}
// Pitch by the YIN method, on half the samples to keep phones cool
function pitch(buf, sr) {
  const N = buf.length >> 1, x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = (buf[2 * i] + buf[2 * i + 1]) / 2; sr /= 2; const W = N >> 1, d = new Float32Array(W); let sum = 0, best = -1, tmin = Math.max(2, Math.floor(sr / 1400));
  for (let t = 1; t < W; t++) { let s = 0; for (let i = 0; i < W; i++) { const q = x[i] - x[i + t]; s += q * q; } sum += s; d[t] = sum ? s * t / sum : 1; } for (let t = tmin; t < W - 1; t++) if (d[t] < .14) { while (t + 1 < W - 1 && d[t + 1] < d[t]) t++; best = t; break; } if (best < 0) return 0;
  const a = d[best - 1], b = d[best], c = d[best + 1], den = a - 2 * b + c; return sr / (best + (den ? (a - c) / (2 * den) : 0));
}
function hear2() {
  const B = ear.buf; let r = 0; for (let i = 2048; i < 4096; i++) r += B[i] * B[i]; r = Math.sqrt(r / 2048); const rise = r > ear.lev * 1.7 && r > .012; ear.lev = ear.lev * .8 + r * .2; if (r < .007) { ear.last = 0; ear.n = 0; ear.cur = 0; return; } if (rise) { ear.fresh = true; ear.n = 0; }
  const f = pitch(B, AC.sampleRate); if (!f) return; const m = Math.round(69 + 12 * Math.log2(f / 440)); if (m !== ear.last) { ear.last = m; ear.n = 1; return; } ear.n++;
  // a new pitch counts at once; the same one again needs a new attack, and a moment for the old sound to leave the window
  if (m === ear.cur && !ear.fresh || ear.n < (m === ear.cur ? 5 : 2)) return; ear.cur = m; ear.fresh = false; heard(m);
}
function heard(m) {
  let best = null, bd = 99; const last = [...vib.values()].sort((a, b) => b.t - a.t)[0], mid = mode === 'hunt' && hunt && hunt.q ? hunt.q.f : lo != null ? lo + 2 : last ? last.f : 5; TUN.forEach((o, s) => { const f = m - o; if (f < 0 || f > NF) return; const d = Math.abs(f - mid) + (mode === 'hunt' && hunt && hunt.q && s === hunt.q.s ? -20 : 0); if (d < bd) { bd = d; best = [s, f]; } }); if (!best) return;
  TUN.forEach((o, s) => { const f = m - o; if (f >= 0 && f <= NF && s !== best[0]) marks.push({ s, f, t: performance.now(), kind: 'echo' }); }); hit(best[0], best[1], { quiet: true, mic: true });
}

/* ================= the neck ================= */
const cv = $('neck'), cx = cv.getContext('2d'), tcv = $('tab'), tx = tcv.getContext('2d'); let W = 0, H = 0, D = 1, vert = false, wood = null, geo = null; const cur = { s: 0, f: 5, on: false };
function size() {
  D = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * D; cv.height = H * D; const q = tcv.getBoundingClientRect(); tcv.width = q.width * D; tcv.height = q.height * D; vert = W < 700 && H > W * .8; const nf = vert || W < 900 ? 12 : W > 1700 ? 19 : 15; if (nf !== NF) { NF = nf; shapeCache.clear(); if (lo != null) lo = Math.min(lo, NF - BOX + 1); posText(); }
  const L = vert ? H : W, X = vert ? W : H, n = TUN.length, th = Math.min(X - (vert ? 34 : 40), n * (vert ? 62 : 74)), gap = th / n, open = vert ? 40 : 62, zone = L * (vert ? .16 : .15), nut = vert ? 7 : 9, a = open + nut, len = L - a - zone, k = 1 - 2 ** (-NF / 12); const fx = [a]; for (let i = 1; i <= NF; i++) { const t = (1 - 2 ** (-i / 12)) / k; fx.push(a + len * (.5 * t + .5 * i / NF)); }
  const top = vert ? (X - th) / 2 + 12 : (X - th) / 2 - 8; geo = { L, X, n, gap, th, top, open, nut, a, fx, end: a + len, zone, sv: s => top + gap * (s + .5), fu: f => f ? (fx[f - 1] + fx[f]) / 2 : open * .5 + 4 }; wood = null; dirty = true;
}
// u runs along the neck from the nut, v runs across it from the highest string
const pt = (u, v) => vert ? [P.lefty ? v : W - v, u] : [P.lefty ? W - u : u, v];
const inv = (x, y) => vert ? [y, P.lefty ? x : W - x] : [P.lefty ? W - x : x, y];
const box = (c, u, v, w, h) => { const [x1, y1] = pt(u, v), [x2, y2] = pt(u + w, v + h); c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); };
const grad = (c, u1, v1, u2, v2, st) => { const [a, b] = pt(u1, v1), [d, e] = pt(u2, v2), g = c.createLinearGradient(a, b, d, e); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const line = (c, u1, v1, u2, v2, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...pt(u1, v1)); c.lineTo(...pt(u2, v2)); c.stroke(); };
const dot = (c, u, v, r) => { c.beginPath(); c.arc(...pt(u, v), r, 0, 7); };
function carve() {
  const g = geo, o = wood = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d'); c.scale(D, D); let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, t = g.top, b = g.top + g.th, el = P.tone === 'clean' || P.tone === 'lead';
  // body, past the last fret
  c.fillStyle = el ? grad(c, g.end, 0, g.L, 0, [[0, '#8e2a22'], [1, '#a8362b']]) : grad(c, g.end, 0, g.L, 0, [[0, '#c9954f'], [1, '#d9aa66']]); box(c, g.end, -2, g.zone + 4, g.X + 4);
  if (!el) { c.save(); c.beginPath(); const [x1, y1] = pt(g.end, 0), [x2, y2] = pt(g.L + 4, g.X); c.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); c.clip(); for (let i = 0; i < 64; i++) { const v = R() * g.X; line(c, g.end, v, g.L + 4, v + (R() - .5) * 5, .7 + R(), `rgba(120,70,20,${.1 + R() * .16})`); }
    const cu = g.L + g.zone * .1, cvv = (t + b) / 2, r = Math.max(g.th * .47, g.zone * .8); for (const [q, w, k] of [[r + 12, 9, '#5a2d16'], [r + 12, 3, '#e8cf9a'], [r + 4, 2, '#2b170c']]) { c.strokeStyle = k; c.lineWidth = w; dot(c, cu, cvv, q); c.stroke(); } c.fillStyle = '#1c0f08'; dot(c, cu, cvv, r); c.fill(); c.restore(); }
  else for (const q of [.3, .74]) { c.fillStyle = '#17151a'; box(c, g.end + g.zone * q - 11, t - 4, 24, g.th + 8); for (let s = 0; s < g.n; s++) { c.fillStyle = '#c9ccd2'; dot(c, g.end + g.zone * q + 1, g.sv(s), 4.5); c.fill(); } }
  // fingerboard
  c.fillStyle = grad(c, 0, t, 0, b, [[0, '#4a2a1b'], [.5, '#3b2015'], [1, '#2e180f']]); box(c, g.a - g.nut, t, g.end - g.a + g.nut + 2, g.th);
  for (let i = 0; i < 150; i++) { const u = g.a + R() * (g.end - g.a), v = t + R() * g.th, l = 40 + R() * 220; line(c, u, v, Math.min(g.end, u + l), v + (R() - .5) * 3, .5 + R() * 1.1, R() < .55 ? `rgba(18,8,4,${.18 + R() * .25})` : `rgba(150,92,58,${.08 + R() * .14})`); }
  c.fillStyle = '#e9dfc6'; box(c, g.a, t - 3, g.end - g.a + 2, 3); box(c, g.a, b, g.end - g.a + 2, 3);
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19]) { if (f > NF) continue; const u = g.fu(f), vs = f === 12 ? [t + g.th * .5 - g.gap, t + g.th * .5 + g.gap] : [t + g.th * .5]; for (const v of vs) { const r = Math.min(g.gap * .17, 9), [x, y] = pt(u, v), q = c.createRadialGradient(x - r * .4, y - r * .4, 0, x, y, r * 1.2); q.addColorStop(0, '#fffdf4'); q.addColorStop(.55, '#d9dfd8'); q.addColorStop(1, '#a9b6b8'); c.fillStyle = q; c.globalAlpha = .82; dot(c, u, v, r); c.fill(); c.globalAlpha = 1; } }
  for (let f = 1; f <= NF; f++) { const u = g.fx[f]; line(c, u + 1.6, t, u + 1.6, b, 3, 'rgba(0,0,0,.4)'); line(c, u, t, u, b, 3.4, '#a7a398'); line(c, u - .8, t, u - .8, b, 1.2, '#f4f0e4'); }
  c.fillStyle = grad(c, g.a - g.nut, 0, g.a, 0, [[0, '#d8ccad'], [.4, '#fbf5e3'], [1, '#cfc3a4']]); box(c, g.a - g.nut, t - 3, g.nut, g.th + 6);
  // fret numbers
  c.font = '600 14px "MRG Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let f = 1; f <= NF; f++) { const mk = [3, 5, 7, 9, 12, 15, 17, 19].includes(f); c.fillStyle = mk ? '#f6efe2' : '#7f95bd'; const [x, y] = pt(g.fu(f), vert ? t - 13 : b + 20); c.fillText(f, vert ? (P.lefty ? x : Math.min(W - 9, x)) : x, y); }
}
const wound = s => TUN[s] < (P.inst === 'mando' ? 62 : P.inst === 'uke' ? 0 : /bass/.test(P.inst) ? 99 : 53);
function disc(u, v, r, fill, text, ink, edge) { cx.fillStyle = 'rgba(0,0,0,.35)'; const [x, y] = pt(u, v); cx.beginPath(); cx.arc(x + 1, y + 2, r, 0, 7); cx.fill(); cx.fillStyle = fill; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); if (edge) { cx.strokeStyle = edge; cx.lineWidth = 2.5; cx.stroke(); } if (text) { cx.fillStyle = ink; cx.font = `700 ${Math.max(11, r * (text.length > 2 ? .72 : text.length > 1 ? .9 : 1.08)) | 0}px "MRG Sans",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, x, y + 1); } }
function drawNeck(now) {
  if (!geo || geo.gap < 6 || W < 60) return; const g = geo; if (!wood) carve(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(wood, 0, 0); cx.scale(D, D); const R = Math.min(g.gap * .4, vert ? 21 : 25, (g.fx[NF] - g.fx[NF - 1]) * .46);
  // the part of the neck you are working in
  if (lo != null && !(mode === 'jam' && P.show === 'none')) { cx.fillStyle = 'rgba(8,18,44,.5)'; const a = lo === 0 ? 0 : g.fx[lo - 1], b = g.fx[Math.min(NF, lo + BOX - 1)]; if (a > g.a) box(cx, g.a, g.top, a - g.a, g.th); if (b < g.end) box(cx, b, g.top, g.end - b, g.th); }
  // strings
  for (let s = 0; s < g.n; s++) {
    const v = g.sv(s), w = clamp(1 + (66 - TUN[s]) * .09, 1.1, 5.2), wd = wound(s), col = wd ? '#c9a468' : P.tone === 'nylon' ? '#e9e4d6' : '#dfe3e8', q = vib.get(s), age = q ? (now - q.t) / 1000 : 9, amp = q && age < 2.6 ? q.a * Math.min(g.gap * .24, 11) * Math.exp(-age * 2.1) : 0, from = q && q.f ? g.fx[q.f] : g.a; const dim = hunt && hunt.q && hunt.q.s !== s ? .35 : 1; cx.globalAlpha = dim;
    line(cx, g.open * .1, v + 2.5, g.L, v + 2.5, w, 'rgba(0,0,0,.35)');
    if (amp > .3 && !CALM.matches) { line(cx, g.open * .1, v, from, v, w, col); const A = pt(from, v), Z = pt(g.L + 30, v), mid = (from + g.L) / 2; for (const k of [1, -1]) { cx.globalAlpha = .28 * dim; cx.fillStyle = col; cx.beginPath(); cx.moveTo(...A); cx.quadraticCurveTo(...pt(mid, v + k * amp * 2), ...Z); cx.lineTo(...A); cx.fill(); } cx.globalAlpha = dim; cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath(); cx.moveTo(...A); cx.quadraticCurveTo(...pt(mid, v + Math.sin(now * .11 + s) * amp * 1.7), ...Z); cx.stroke(); }
    else line(cx, g.open * .1, v, g.L, v, w, col); if (wd) line(cx, g.open * .1, v - w * .22, g.L, v - w * .22, Math.max(.8, w * .22), 'rgba(255,240,205,.65)'); cx.globalAlpha = 1;
  }
  if (mode === 'jam') drawJam(now, R); else drawHunt(now, R);
  // what was just played
  for (const m of marks) { const a = (now - m.t) / 1000; if (a > .9) continue; const u = g.fu(m.f), v = g.sv(m.s), k = 1 - a / .9; if (m.kind === 'echo') { cx.globalAlpha = k * .7; cx.strokeStyle = '#f6efe2'; cx.lineWidth = 2; dot(cx, u, v, R * .8); cx.stroke(); } else { cx.globalAlpha = k * .55; cx.fillStyle = '#fff'; dot(cx, u, v, R * (1 + (CALM.matches ? .1 : a * .9))); cx.fill(); cx.globalAlpha = Math.min(1, k * 1.8); const pc = mod(TUN[m.s] + m.f, 12), bad = m.kind === 'wrong'; disc(u, v, R * 1.08, bad ? '#0a1b3d' : m.kind === 'right' ? '#a4e2cf' : '#fff', mode === 'jam' && tones(chord).includes(pc) ? spell(chord, pc) : nm(pc), bad ? '#f6efe2' : '#14213d', bad ? '#d23b2e' : null); } cx.globalAlpha = 1; }
  if (cur.on && document.activeElement === cv) { cx.strokeStyle = '#a4e2cf'; cx.lineWidth = 3; dot(cx, g.fu(cur.f), g.sv(cur.s), R * 1.35); cx.stroke(); }
}
const label = pc => P.labels === 'deg' ? DEG[mod(pc - chord.pc, 12)] : P.labels === 'off' ? '' : tones(chord).includes(mod(pc, 12)) ? spell(chord, mod(pc, 12)) : nm(pc);
function drawJam(now, R) {
  const g = geo, T = tones(chord), b = playing ? nowBeat() : 0; let nx = null, close = 0;
  if (playing && chart.L.length > 1) { const i = chordAt(b), c = chart.L[i], n = chart.L[(i + 1) % chart.L.length], left = b < startBeat ? 9 : c.len - (mod(b, chart.total) - c.at), win = Math.min(2, c.len); if (left < win && !(n.pc === c.pc && n.q === c.q)) { nx = tones(n); close = 1 - left / win; } }
  if (P.show !== 'none') { const set = P.show === 'pent' ? pentSet() : P.show === 'scale' ? scale : [];
    for (let s = 0; s < g.n; s++) for (let f = 0; f <= NF; f++) { const pc = mod(TUN[s] + f, 12), here = inBox(f), ct = T.includes(pc), u = g.fu(f), v = g.sv(s);
      if (ct) { cx.globalAlpha = here ? 1 : .3; disc(u, v, here ? R : R * .62, pc === chord.pc ? '#d23b2e' : '#f6efe2', here ? label(pc) : '', pc === chord.pc ? '#fff' : '#14213d'); }
      else if (set.includes(mod(pc - P.key, 12))) { cx.globalAlpha = here ? 1 : .22; disc(u, v, here ? R * .66 : R * .34, '#2f6f73', here && R > 15 ? label(pc) : '', '#e6fbf4'); }
      cx.globalAlpha = 1; if (nx && here && nx.includes(pc) && !ct) { const e = CALM.matches ? 0 : 1 - close; cx.strokeStyle = '#a4e2cf'; cx.lineWidth = 2 + close * 2.5; cx.globalAlpha = .35 + close * .65; dot(cx, u, v, R * (1.02 + e * 1.1)); cx.stroke(); cx.globalAlpha = 1; } } }
  // where to strum
  const [x, y] = pt(g.end + g.zone * (vert ? .5 : .46), (g.top * 2 + g.th) / 2), fresh = now - strumT > 6000; if (fresh) { cx.font = '700 17px "MRG Sans",sans-serif'; const t = 'Strum ' + cname(chord), w = cx.measureText(t).width + 24; cx.fillStyle = '#f6efe2'; cx.fillRect(x - w / 2, y - 18, w, 36); cx.fillStyle = '#14213d'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t, x, y + 1); }
  else { const sh = shape(chord); cx.strokeStyle = '#fff'; cx.lineWidth = 3; sh.forEach((f, s) => { if (f >= 0) { dot(cx, g.fu(f), g.sv(s), R + 3); cx.stroke(); } }); }
}
function drawHunt(now, R) {
  const g = geo; if (!hunt) { for (const [s, f] of spots()) { const x = stat(s, f), pc = mod(TUN[s] + f, 12), k = known(s, f); disc(g.fu(f), g.sv(s), k ? R : R * .72, k ? '#a4e2cf' : x ? '#d23b2e' : '#34568f', nm(pc), k ? '#14213d' : '#fff'); } return; }
  const q = hunt.q; if (q && q.miss > 1 && !hunt.wait) { cx.strokeStyle = '#a4e2cf'; cx.lineWidth = 4; dot(cx, g.fu(q.f), g.sv(q.s), R * (1.1 + .12 * Math.sin(now / 160))); cx.stroke(); }
}
function drawTab(now) {
  const w = tcv.width / D, h = tcv.height / D, n = TUN.length, pad = h < 80 ? 9 : 14, gp = (h - pad * 2) / (n - 1), px = w < 500 ? 30 : 54, y = s => pad + gp * s; tx.setTransform(D, 0, 0, D, 0, 0); tx.clearRect(0, 0, w, h); tx.strokeStyle = '#3d5b92'; tx.lineWidth = 1; for (let s = 0; s < n; s++) { tx.beginPath(); tx.moveTo(0, Math.round(y(s)) + .5); tx.lineTo(w, Math.round(y(s)) + .5); tx.stroke(); }
  const head = w * (rolling ? .82 : .94), at = rolling ? base + Math.max(startBeat, nowBeat()) : tail, X = b => head + (b - at) * px; const fs = clamp(gp * 1.1, 11, 17); tx.textAlign = 'center'; tx.textBaseline = 'middle';
  if (rolling) { const B = Math.floor(Math.max(nowBeat(), startBeat) / chart.beats); if (B !== lastBarAt) { lastBarAt = B; const c = chart.L[chordAt(B * chart.beats)]; roll.push({ bar: true, x: base + B * chart.beats, name: cname(c) }); } tx.fillStyle = '#a4e2cf'; tx.fillRect(head - 1, 0, 2, h); }
  for (let i = roll.length - 1; i >= 0; i--) { const e = roll[i], x = X(e.x); if (x < -30) { if (!e.bar) break; continue; } if (e.bar) { tx.fillStyle = '#5f7db4'; tx.fillRect(x - 12, y(0), 1.5, gp * (n - 1)); continue; } tx.font = `700 ${fs}px "MRG Sans",sans-serif`; const t = String(e.f), tw = tx.measureText(t).width + 6; tx.fillStyle = '#0a1b3d'; tx.fillRect(x - tw / 2, y(e.s) - fs / 2, tw, fs); tx.fillStyle = '#f6efe2'; tx.fillText(t, x, y(e.s) + 1); }
  if (!notes().length && !rolling) { const t = w < 500 ? 'Drag across the strings. It’s written here as tab.' : 'Drag across the strings to play. Whatever you play is written here as tab.'; tx.font = '400 16px "MRG Sans",sans-serif'; const tw = tx.measureText(t).width; tx.fillStyle = '#0a1b3d'; tx.fillRect(16, h / 2 - 14, tw + 20, 28); tx.fillStyle = '#b4c3dd'; tx.textAlign = 'left'; tx.fillText(t, 26, h / 2 + 1); }
}

/* ================= the chord lane ================= */
let cursorBar = 0, lastIdx = -1, lastPage = -1, cells = [];
function lane(force) {
  if (!chart) return; const b = playing ? Math.max(startBeat, nowBeat()) : cursorBar * chart.beats, i = chordAt(b), per = innerWidth > 1080 ? 8 : 4, bar = Math.floor(mod(b, chart.total) / chart.beats), page = Math.floor(bar / per);
  if (i !== lastIdx || force) { lastIdx = i; chord = chart.L[i]; $('now').querySelector('b').textContent = cname(chord); say2(tones(chord).map(p => spell(chord, p)).join('  ')); dirty = true; }
  if (page !== lastPage || force) { lastPage = page; const el = $('bars'); el.innerHTML = ''; cells = []; el.style.setProperty('--n', nBars() <= 4 ? Math.min(per, 4) : per); for (let k = 0; k < per; k++) { const n = page * per + k; if (n >= nBars()) break; const s = n * chart.beats, cs = chart.L.filter(c => c.at < s + chart.beats - .01 && c.at + c.len > s + .01), e = document.createElement('button'); e.className = 'bar'; e.dataset.bar = n; const sec = cs.map(c => c.at >= s ? c.sec : '').find(Boolean); e.innerHTML = `<i>${esc(sec || n + 1)}</i>` + cs.map(c => `<span>${esc(cname(c))}</span>`).join('') + '<u></u>'; if (cs.length > 2) e.style.fontSize = '15px'; el.append(e); cells.push(e); } }
  const f = mod(b, chart.total) / chart.beats - bar; cells.forEach((e, k) => { const on = page * per + k === bar; e.classList.toggle('on', on); e.lastChild.style.transform = `scaleX(${on && playing ? f : 0})`; });
}

/* ================= the clock ================= */
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; if (playing) lane(false); if (flash && now - flash > 700) { flash = 0; $('now').classList.remove('hit'); } if (landAt && now - landAt > 1500) { landAt = 0; say2(tones(chord).map(p => spell(chord, p)).join('  ')); }
  if (hunt) { const l = Math.max(0, Math.ceil((hunt.end - now) / 1000)); if (hunt.shown !== l) { hunt.shown = l; $('hTime').innerHTML = `<b>${l}</b>second${l === 1 ? '' : 's'}`; } if (now >= hunt.end) huntEnd(); }
  if (playing || dirty || now < awake || hunt) { dirty = false; drawNeck(now); drawTab(now); }
}

/* ================= hands ================= */
const ptrs = new Map();
function where(e) { const r = cv.getBoundingClientRect(), [u, v] = inv(e.clientX - r.left, e.clientY - r.top), g = geo, s = clamp(Math.floor((v - g.top) / g.gap), 0, g.n - 1); if (u > g.end) return { s, z: true, v }; let f = 0; if (u > g.a - g.nut) { f = 1; while (f < NF && u > g.fx[f]) f++; } return { s, f, v }; }
const zone = (s, v) => { const f = shape(chord)[s]; strumT = performance.now(); if (f >= 0) hit(s, f, { v }); };
cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); cv.focus({ preventScroll: true }); cur.on = false; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } const w = where(e); if (w.v < geo.top - 24 || w.v > geo.top + geo.th + 24) return; audio(); ptrs.set(e.pointerId, w); if (w.z) { if (mode === 'jam') zone(w.s, .7); } else hit(w.s, w.f); });
cv.addEventListener('pointermove', e => { const p = ptrs.get(e.pointerId); if (!p || mode === 'hunt') return; const w = where(e); if (p.z) { if (w.s !== p.s) { const d = Math.sign(w.s - p.s); for (let s = p.s + d; ; s += d) { zone(s, .62); if (s === w.s) break; } p.s = w.s; } return; } if (w.z) return; if (w.s !== p.s) { hit(w.s, w.f, { v: .72 }); p.s = w.s; p.f = w.f; } else if (w.f !== p.f) { hit(w.s, w.f, { slide: true, v: .6 }); p.f = w.f; } });
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => ptrs.delete(e.pointerId));

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('dlg').open || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), btn = e.target.closest && e.target.closest('button,a');
  if (e.key === ' ') { if (btn) return; e.preventDefault(); $('go').click(); return; } if (k === '[' || k === ']') { $(k === '[' ? 'pm' : 'pp').click(); return; } if (k === '=' || k === '`') { e.preventDefault(); if (!e.repeat && mode === 'jam') strum(false); return; }
  if (e.target === cv && /^Arrow/.test(e.key)) { e.preventDefault(); cur.on = true; const a = vert ? { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [P.lefty ? -1 : 1, 0], ArrowRight: [P.lefty ? 1 : -1, 0] } : { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, P.lefty ? 1 : -1], ArrowRight: [0, P.lefty ? -1 : 1] }, [s, f] = a[e.key]; cur.s = clamp(cur.s + s, 0, TUN.length - 1); cur.f = clamp(cur.f + f, 0, NF); $('say').textContent = `${strName(cur.s)} string, fret ${cur.f}` + (mode === 'jam' ? ', ' + nm(TUN[cur.s] + cur.f) : ''); dirty = true; return; }
  if (e.target === cv && e.key === 'Enter') { hit(cur.s, cur.f); return; }
  if (e.repeat) return; for (let r = 0; r < 4 && r < TUN.length; r++) { const i = ROWS[r].indexOf(k); if (i >= 0) { const f = (lo || 0) + i; if (f <= NF) hit(r, f); e.preventDefault(); return; } }
});

/* ================= controls ================= */
let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 4200); }
const opts = (id, L, v) => { $(id).innerHTML = L.map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join(''); $(id).value = v; };
function controls() { opts('key', SHARP.map((n, i) => [i, NAT.includes(i) ? n : n + ' / ' + FLAT[i]]), P.key); opts('feel', Object.entries(FEEL).map(([k, f]) => [k, f.n]), P.feel); $('bpm').value = P.bpm; $('show').value = P.show; $('hset').value = P.hset; $('pick').textContent = title(); $('pick').title = title(); }
function bpm(v) { v = clamp(Math.round(v) || P.bpm, 40, 240); P.bpm = v; $('bpm').value = v; retime(v); keep(); }
function reband(fn) { const was = playing; stop(); fn(); build(); controls(); keep(); if (was) start(); }
$('go').onclick = () => { if (mode === 'hunt') { hunt ? huntEnd() : huntGo(); } else playing ? stop() : start(); };
$('bm').onclick = () => bpm(P.bpm - 4); $('bp').onclick = () => bpm(P.bpm + 4); $('bpm').onchange = e => bpm(+e.target.value);
$('key').onchange = e => reband(() => { P.key = +e.target.value; if (typeof P.lo === 'number') P.lo = null; });
$('feel').onchange = e => { P.feel = e.target.value; keep(); if (playing) { const b = nowBeat(), sub = G.sub; G = groove(P.feel, chart.beats, chart.sub); step = Math.ceil(b + .3) * G.sub; void sub; } };
$('show').onchange = e => { P.show = e.target.value; keep(); dirty = true; };
const setLo = v => { P.lo = v == null ? 'all' : v; lo = v; shapeCache.clear(); posText(); keep(); dirty = true; if (mode === 'hunt' && !hunt) huntIntro(); };
$('pm').onclick = () => setLo(lo == null ? NF - BOX + 1 : lo <= 0 ? null : lo - 1); $('pp').onclick = () => setLo(lo == null ? 0 : lo >= NF - BOX + 1 ? null : lo + 1);
$('hset').onchange = e => { P.hset = e.target.value; keep(); if (hunt) ask(); else huntIntro(); };
$('mic').onclick = listen; $('again').onclick = hear; $('clear').onclick = () => { if (replay.length) hear(); roll = []; tail = 0; runAt = runTail = 0; if (rolling) base = -nowBeat(); rollBtns(); dirty = true; };
$('more').onclick = () => { if (!notes().length) return toast('Play something first.'); open('Keep what you played', '<div class="dl" style="display:grid;gap:10px"><button class="alt" data-k="copy">Copy it as tab</button><button class="alt" data-k="midi">Save it as MIDI</button><button class="alt" data-k="clear">Clear it and start over</button></div>', true); dlg.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { dlg.close(); $(b.dataset.k).click(); }; }); };
$('copy').onclick = async () => { const t = tabText(); try { await navigator.clipboard.writeText(t); toast('Tab copied.'); } catch (e) { open('Your tab', `<div class="txt"><textarea readonly style="width:100%;height:320px;font:14px/1.3 monospace;user-select:text">${esc(t)}</textarea></div>`); } };
$('midi').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([midiFile()], { type: 'audio/midi' })); a.download = title().replace(/[^\w -]+/g, '').trim() + '.mid'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
$('bars').onclick = e => { const b = e.target.closest('[data-bar]'); if (!b) return; const n = +b.dataset.bar; if (playing) { const B = n * chart.beats, nb = nowBeat(); t0 += (Math.ceil(nb) - B) * spb; if (rolling) base += Math.ceil(nb) - B; startBeat = Math.min(startBeat, B); step = B * G.sub; lastIdx = -1; } else { cursorBar = n; lane(true); strum(false); } };
function setMode(m) { if (mode === m) return; stop(); if (hunt) hunt = null; marks.length = 0; vib.clear(); mode = m; $('tJam').setAttribute('aria-selected', m === 'jam'); $('tHunt').setAttribute('aria-selected', m === 'hunt'); for (const e of document.querySelectorAll('.jam')) e.hidden = m !== 'jam'; for (const e of document.querySelectorAll('.hunt')) e.hidden = m !== 'hunt'; $('ask').hidden = m !== 'hunt'; for (const k of ['now', 'bars', 'score']) $(k).hidden = m === 'hunt'; $('roll').hidden = m === 'hunt'; if (m === 'hunt') { lo = null; posText(); huntIntro(); } else { $('go').textContent = 'Start the band'; autoPos(); lane(true); } size(); }
$('tJam').onclick = () => setMode('jam'); $('tHunt').onclick = () => setMode('hunt');

/* ---------- dialogs ---------- */
const dlg = $('dlg'); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); });
function open(h, body, small) { dlg.className = small ? 'small' : ''; dlg.innerHTML = `<div class="dh"><h2>${h}</h2><button data-x>Close</button></div>${body}`; if (!dlg.open) dlg.showModal(); }
let tabSel = 'p', q = '', LIB = null;
const loadLib = () => LIB ? Promise.resolve(LIB) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../beta/songlib.js'; s.onload = () => { const d = window.__SONGLIB; if (!d) return no(); LIB = d.s.filter(r => /[A-G]/.test(r[12])).map(r => ({ t: r[2], a: r[3], v: d.v[r[0]], g: d.g[r[4]], k: r[5], mode: r[6], bpm: r[7], m: r[8], x: r[9], sec: r[12], arr: r[11], hay: (r[2] + ' ' + r[3] + ' ' + d.v[r[0]] + ' ' + d.g[r[4]] + ' ' + r[5] + ' ' + r[6] + ' ' + r[9] + ' ' + r[12].replace(/[|:~]/g, ' ')).toLowerCase() })); ok(LIB); }; s.onerror = no; document.head.append(s); });
function picker() {
  open('What should the band play?', `<div class="dt" role="tablist"><button role="tab" data-t="p" aria-selected="${tabSel === 'p'}">Progressions</button><button role="tab" data-t="s" aria-selected="${tabSel === 's'}">Songs</button></div><div class="dl" id="pl"></div>`);
  dlg.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { tabSel = b.dataset.t; picker(); }; }); const el = $('pl');
  if (tabSel === 'p') { el.innerHTML = PROGS.map((p, i) => `<button class="it" data-p="${i}" aria-current="${!P.song && P.prog === i}"><b>${esc(p[0])}</b><span>${esc(p[1])}</span><i>${FEEL[p[4]].n}<br>${p[5]} BPM</i></button>`).join(''); el.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; dlg.close(); const i = +b.dataset.p, p = PROGS[i]; reband(() => { P.song = null; P.prog = i; P.key = p[3]; P.feel = p[4]; P.bpm = p[5]; if (typeof P.lo === 'number') P.lo = null; }); }; return; }
  el.innerHTML = '<p>Loading the song library</p>'; loadLib().then(L => {
    el.innerHTML = `<input type="search" id="sq" placeholder="Title, band, style or chords" aria-label="Search songs" value="${esc(q)}"><div class="sr2"><span id="sn"></span><button class="b" id="sr" style="border-color:#8f9bb0">Surprise me</button></div><div id="sl"></div>`; let hits = L;
    const list = () => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); hits = w.length ? L.filter(s => w.every(x => s.hay.includes(x))) : L; $('sn').textContent = hits.length.toLocaleString() + (hits.length === 1 ? ' song' : ' songs'); $('sl').innerHTML = hits.slice(0, 80).map((s, i) => `<button class="it" data-s="${i}"><b>${esc(s.t)}</b><span>${esc([s.a, s.g || s.v].filter(Boolean).join(', '))}</span><i>${esc(s.k)} ${esc(SCN[s.mode] || s.mode)}<br>${s.bpm} BPM, ${esc(s.m)}</i></button>`).join('') || '<p>No songs match. Try fewer words.</p>'; };
    $('sq').oninput = e => { q = e.target.value; list(); }; $('sr').onclick = () => { if (hits.length) take(hits[Math.random() * hits.length | 0]); }; $('sl').onclick = e => { const b = e.target.closest('[data-s]'); if (b) take(hits[+b.dataset.s]); }; list(); if (matchMedia('(pointer:fine)').matches) $('sq').focus();
  }, () => { el.innerHTML = '<p>The song library did not load. It needs beta/songlib.js next to this page, or a connection the first time.</p>'; });
}
function take(s) {
  dlg.close(); const by = {}, S = s.sec.split('|').map(p => { const i = p.indexOf(':'), r = [p.slice(0, i), p.slice(i + 1).split('~')]; by[r[0].toLowerCase()] = r[1]; return r; }), F = []; String(s.arr || '').split('>').map(x => x.trim()).filter(Boolean).forEach(n => { let k = n.toLowerCase(), b = by[k] || by[k.replace(/\s*\d+$/, '')] || by[k.split(' ')[0]]; if (b) F.push([n, b]); }); const secs = (F.length ? F : S.filter(x => !/^end$/i.test(x[0]))).slice(0, 24);
  const x = (s.x + ' ' + s.g + ' ' + s.t + ' ' + s.v).toLowerCase(), comp8 = /^(6|9|12)\/8/.test(s.m), feel = /meditat|relax|ambient|classical|chopin|fibonacci piano/.test(x) ? 'quiet' : /bossa|samba/.test(x) ? 'bossa' : /reggae|ska/.test(x) ? 'reggae' : /funk|disco/.test(x) ? 'funk' : /shuffle|blues/.test(x) ? 'shuffle' : /jazz|swing/.test(x) ? 'swing' : /bluegrass|country|train/.test(x) ? 'train' : /andalus|latin|flamenco/.test(x) ? 'latin' : /lo-?fi|chill|hip|rain/.test(x) ? 'lofi' : /soul|gospel|ballad/.test(x) || comp8 ? 'soul' : /rock|metal|punk|grunge|altern/.test(x) ? 'rock' : 'pop'; let v = +s.bpm || 100; if (comp8 && v > 150) v /= 3;
  reband(() => { P.song = { t: s.t, k: s.k, mode: s.mode, m: s.m, secs }; P.key = parsePc(s.k); P.feel = feel; P.bpm = clamp(Math.round(v), 40, 240); if (typeof P.lo === 'number') P.lo = null; }); toast(s.t + (s.a ? ', ' + s.a : ''));
}
$('pick').onclick = picker;
$('set').onclick = () => {
  const sel = (id, l, L, v) => `<label class="f" style="margin-bottom:12px"><span style="color:#4a5873">${l}</span><select id="${id}" style="background:#fff;border-color:#8f9bb0;max-width:none">${L.map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
  open('Setup', `<div class="dl">${sel('oi', 'Instrument', Object.entries(INST).map(([k, x]) => [k, x[0]]), P.inst)}${sel('ot', 'Sound', Object.entries(TONES), P.tone)}${sel('ol', 'On each note, show', [['note', 'Its name'], ['deg', 'Its place in the chord (1, 3, 5)'], ['off', 'Nothing']], P.labels)}
  <label class="f"><span style="color:#4a5873">Band volume</span><input type="range" id="ob" min="0" max="1" step=".02" value="${P.band}" style="width:100%;accent-color:#163c7c;min-height:36px"></label><label class="lab"><input type="checkbox" id="oh" ${P.lefty ? 'checked' : ''}>Left-handed</label><label class="lab"><input type="checkbox" id="oc" ${P.count ? 'checked' : ''}>Count me in</label><label class="lab"><input type="checkbox" id="os" ${skip() ? 'checked' : ''}>Open the workshop first next time</label>
  <p style="margin-bottom:0"><button class="b" id="hp" style="border-color:#8f9bb0">How it works</button></p></div>`, true);
  $('oi').onchange = e => reband(() => { P.inst = e.target.value; TUN = INST[P.inst][1]; voices.length = 0; vib.clear(); marks.length = 0; roll = []; tail = 0; if (typeof P.lo === 'number') P.lo = null; cur.s = 0; hunt = null; size(); if (mode === 'hunt') setTimeout(huntIntro); rollBtns(); });
  $('ot').onchange = e => { P.tone = e.target.value; wood = null; dirty = true; keep(); pluck(0, TUN[0] + 5); }; $('ol').onchange = e => { P.labels = e.target.value; keep(); dirty = true; }; $('ob').oninput = e => { P.band = +e.target.value; if (BAND) BAND.gain.setTargetAtTime(P.band, AC.currentTime, .02); keep(); };
  $('oh').onchange = e => { P.lefty = e.target.checked; wood = null; dirty = true; keep(); }; $('oc').onchange = e => { P.count = e.target.checked; keep(); }; $('os').onchange = e => { try { e.target.checked ? localStorage.setItem('fretlab.nointro', '1') : localStorage.removeItem('fretlab.nointro'); } catch (x) { /* not kept */ } }; $('hp').onclick = help;
};
const skip = () => { try { return localStorage.getItem('fretlab.nointro') === '1'; } catch (e) { return false; } };
function help() {
  open('How it works', `<div class="dl txt"><p>The lit notes always fit. Red is the root of the chord, white notes are the rest of the chord, and the small green ones are the scale around it.</p><p><b>Before each chord change, rings close on the notes that are about to belong.</b> Play one of those as the chord arrives and you have landed the change. Landing changes is what makes a solo sound like it follows the song.</p>
  <h3>Playing</h3><table><tr><td>Tap or drag</td><td>Tap a fret to play it. Drag across strings to run over them, or along a string to slide.</td></tr><tr><td>Strum</td><td>Drag over the end of the neck, past the last fret, to strum the current chord.</td></tr><tr><td>Listen</td><td>Turns on the microphone. Play your own guitar and each note shows on the neck and in the tab. The sound stays on this device.</td></tr><tr><td>A bar</td><td>Choose any bar at the top to hear its chord or start from there.</td></tr></table>
  <h3>Keyboard</h3><table><tr><td>Space</td><td>Start or stop</td></tr><tr><td>1 to 0, Q to P, A to ;, Z to /</td><td>The four highest strings, from the first lit fret up</td></tr><tr><td>=</td><td>Strum the chord</td></tr><tr><td>[ and ]</td><td>Move down or up the neck</td></tr><tr><td>Arrows and Enter</td><td>Pick a fret and play it, with the neck selected</td></tr></table>
  <h3>Workshop</h3><p>Everything else lives there: scales, chords, lessons, the Jam Band and Jam DAW, tab and notation, the song library, and books to print.</p></div>`);
}
$('help').onclick = help;

/* ---------- going places ---------- */
const framed = window.top !== window.self, inLib = /\/games\/[^/]+\/live\//.test(location.pathname); if (inLib) { $('lib').href = '../../../'; $('lib').textContent = 'Library'; $('lib').classList.remove('hide1'); }
$('lib').addEventListener('click', e => { if (framed && inLib) { e.preventDefault(); parent.postMessage({ type: 'library:exit' }, location.origin); } });
$('shop').addEventListener('click', () => { try { sessionStorage.setItem('mrg.entered', '1'); localStorage.setItem('mrg.live.go', JSON.stringify({ pc: P.key, scale: scaleName, t: Date.now() })); } catch (e) { /* opens as it was */ } });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !document.hasFocus()) stop(); dirty = true; });
addEventListener('pagehide', () => { stop(); if (ear) listen(); }); addEventListener('resize', () => { size(); lane(true); }); if (window.ResizeObserver) new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.height - H) > .5 || Math.abs(r.width - W) > .5) { size(); drawNeck(performance.now()); drawTab(performance.now()); } }).observe($('stage')); CALM.addEventListener && CALM.addEventListener('change', () => { dirty = true; });

// the workshop can send a key and a tuning here: ?key=9&tun=40,45,50,55,59,64
const U = new URLSearchParams(location.search); if (U.has('key')) { const k = +U.get('key'); if (k >= 0 && k < 12 && !P.song) P.key = k; } if (U.has('tun')) { const t = U.get('tun').split(',').map(Number).reverse().join(); const m = Object.entries(INST).find(([, v]) => v[1].join() === t); if (m) { P.inst = m[0]; TUN = m[1][1]; } }
size(); build(); controls(); rollBtns(); if (location.hash === '#hunt') setMode('hunt'); requestAnimationFrame(frame);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { wood = null; dirty = true; });
window.__live = { string, audio, P, PROGS, INST, start, stop, strum, hit, heard, pitch, shape, tabText, midiFile, take, loadLib, huntGo, get hunt() { return hunt; }, get chart() { return chart; }, get geo() { return geo; }, get streak() { return streak; }, get AC() { return AC; }, get OUT() { return OUT; }, nowBeat: () => nowBeat(), get TUN() { return TUN; }, pt, get lo() { return lo; } };
})();
