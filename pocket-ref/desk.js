// Pocket Ref 2: the desk. Home page, instant answers, the slide rule, calculator pages and the instruments.
// The reference itself (chapters, tables, calculators, textbooks) lives in app.js.
// Produced by Jack Orville Rose Jr
import { APP, HOOK, st, save, store, $, $$, esc, fmt, route, buildSide, mountCalc, bmBtn, toast, copyText, quickConvert, findUnits, convertUnit, search, tokens, UNC, UNF, MET, NUMDRILL, LETDRILL, atIn, atMm, EL, elDiaMm, elRkm, ELRHO_CU20, X_COL, tbTxt } from './app.js';

// ---- every subject gets its own thumb-index colour; the emoji give way to it
APP.cats.forEach((c, i) => { document.documentElement.style.setProperty('--c-' + c.id, `oklch(var(--l) var(--ch) ${Math.round((i * 137.5 + 150) % 360)})`); c.emoji = c.icon; c.icon = ''; });
APP.chapters.forEach(c => { c.emoji = c.icon; c.icon = ''; });
const catOf = (chId) => APP.byId[chId] && APP.cats.find(c => c.id === APP.byId[chId].cat);
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

// =================================================================== instant answers
const g4 = (n) => fmt(+n.toPrecision(6));
// arithmetic, read by hand rather than run as code: + - * / ^ ( ) %, roots, trig in degrees, logs, pi
function math(src) {
  let s = src.toLowerCase().replace(/[×x](?=\s*[\d(.])/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,(?=\d{3}\b)/g, '').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/(\d)\s+(\d+)\/(\d+)/g, '($1+$2/$3)');
  let i = 0; const ws = () => { while (s[i] === ' ') i++; }, eat = (c) => { ws(); if (s.startsWith(c, i)) { i += c.length; return true; } return false; };
  const FN = { sqrt: Math.sqrt, cbrt: Math.cbrt, sin: v => Math.sin(v * Math.PI / 180), cos: v => Math.cos(v * Math.PI / 180), tan: v => Math.tan(v * Math.PI / 180), asin: v => Math.asin(v) * 180 / Math.PI, acos: v => Math.acos(v) * 180 / Math.PI, atan: v => Math.atan(v) * 180 / Math.PI, ln: Math.log, log: Math.log10, abs: Math.abs };
  let ops = 0;
  const sum = () => { let v = prod(); for (;;) { if (eat('+')) { ops++; v += pct(prod, v); } else if (eat('-')) { ops++; v -= pct(prod, v); } else return v; } };
  const pct = (f, of) => { const a = i, v = f(); return s.slice(a, i).includes('%') ? of * v : v; };
  const prod = () => { let v = pow(); for (;;) { if (eat('*')) { ops++; v *= pow(); } else if (eat('/')) { ops++; v /= pow(); } else return v; } };
  const pow = () => { const v = un(); if (eat('^')) { ops++; return Math.pow(v, pow()); } return v; };
  const un = () => { if (eat('-')) return -pow(); let v; if (eat('(')) { v = sum(); if (!eat(')')) throw 0; } else { ws(); const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/); if (m) { i += m[0].length; v = +m[0]; } else if (eat('pi')) { v = Math.PI; ops++; } else { const f = Object.keys(FN).sort((a, b) => b.length - a.length).find(k => s.startsWith(k, i)); if (!f) throw 0; i += f.length; ops++; v = FN[f](un()); } } if (eat('%')) { v /= 100; ops++; } if (eat('°')) { /* degrees already */ } return v; };
  try { const v = sum(); ws(); return i === s.length && ops && isFinite(v) ? v : null; } catch (e) { return null; }
}
// feet and inches: 5' 7 3/8" + 2' 9"
const num = (t) => { const m = String(t).trim().match(/^(?:(\d*\.?\d+)\s+)?(\d+)\/(\d+)$/); return m ? (+(m[1] || 0)) + m[2] / m[3] : /^\d*\.?\d+$/.test(String(t).trim()) ? +t : NaN; };
function feetInches(q) {
  let s = q.toLowerCase().replace(/[′’]/g, "'").replace(/[″”“]|''/g, '"').replace(/\b(feet|foot|ft)\b\.?/g, "'").replace(/\b(inches|inch|in)\b\.?/g, '"'); if (!/'/.test(s) && !/"\s*[+\-*]/.test(s)) return null;
  const N = '(?:\\d*\\.?\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d*\\.?\\d+)', re = new RegExp(`^\\s*(?:(${N})\\s*')?\\s*-?\\s*(?:(${N})\\s*"?)?\\s*$`); let tot = 0; const parts = s.split(/\s*([+\-*])\s*(?=[\d.])/); if (parts.length > 40) return null;
  for (let i = 0, op = '+'; i < parts.length; i += 2) { const p = parts[i]; if (op === '*') { if (!/^\s*\d*\.?\d+\s*$/.test(p)) return null; tot *= +p; } else { const m = p.match(re); if (!m || (!m[1] && !m[2]) || (!m[1] && !/"/.test(p))) return null; const v = (m[1] ? num(m[1]) * 12 : 0) + (m[2] ? num(m[2]) : 0); if (!isFinite(v)) return null; tot += op === '-' ? -v : v; } op = parts[i + 1]; }
  return tot; // inches
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const frac = (x, d = 16) => { const n0 = Math.round(Math.abs(x) * d), w = Math.floor(n0 / d); let n = n0 % d; const g = n ? gcd(n, d) : 1; return (x < 0 ? '−' : '') + (w || !n ? w : '') + (n ? (w ? ' ' : '') + n / g + '/' + d / g : ''); };
const ftin = (x) => { const s = x < 0 ? '−' : ''; let a = Math.round(Math.abs(x) * 16) / 16; const f = Math.floor(a / 12); a -= f * 12; return `${s}${f}′ ${frac(a)}″`; };
const drills = [...Object.entries(NUMDRILL).map(([k, v]) => ['#' + k, v]), ...Object.entries(LETDRILL).map(([k, v]) => [k, v]), ...Array.from({ length: 64 }, (_, i) => [frac((i + 1) / 64, 64), (i + 1) / 64])].sort((a, b) => a[1] - b[1]);
const drillSize = (n) => { const d = drills.find(x => x[0] === String(n).toUpperCase() || x[0] === String(n)); return d ? d[1] : num(String(n).replace('-', ' ')); };
const COMMON = { length: ['in', 'ft', 'mm', 'cm', 'm', 'mi', 'km'], pressure: ['psi', 'kPa', 'bar', 'atm', 'inHg', 'ftH₂O'], temperature: ['°F', '°C', 'K'], mass: ['lb', 'oz', 'kg', 'g', 'ton', 't'], volume: ['gal', 'qt', 'cup', 'L', 'mL', 'ft³', 'in³'], area: ['ft²', 'in²', 'm²', 'ac', 'ha'], torque: ['lbf·ft', 'lbf·in', 'N·m', 'kgf·m'], speed: ['mph', 'km/h', 'ft/s', 'm/s', 'kn'], power: ['hp', 'kW', 'W', 'BTU/h'], energy: ['J', 'kWh', 'BTU', 'kcal', 'ft·lbf'], flow: ['gpm', 'L/min', 'cfm', 'm³/h'] };
const dl = (rows) => rows.length ? `<dl>${rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${b}</dd></div>`).join('')}</dl>` : '';
const box = (big, small, rows = [], link = '') => `<div class="ans"><b>${big}</b>${small ? `<small>${small}</small>` : ''}${dl(rows)}${link ? `<p style="margin:.7rem 0 0"><a href="${link[0]}">${esc(link[1])}</a></p>` : ''}</div>`;

export function answer(q0) {
  const q = q0.trim(); if (!q || q.length > 200) return ''; let m;
  // conversion, with feet and inches allowed on the left
  m = q.match(/^(.+)\s+(?:to|as|->|=)\s+(\S.*)$/i) || q.match(/^(.+?)\s+in\s+(\S.*)$/i);
  if (m) { const a = feetInches(m[1]), B = findUnits(m[2]).find(u => u.cat === 'length'); if (a !== null && B) return box(`${g4(convertUnit('length', a, 'in', B.u.s))} ${esc(B.u.s)}`, `${ftin(a)}, or ${g4(a)} inches`); }
  const qc = quickConvert(q); if (qc) return box(`${g4(qc.out)} ${esc(qc.to.s)}`, `${fmt(qc.v)} ${esc(qc.from.n)} in ${esc(qc.to.n)}`, others(qc.cat, qc.v, qc.from.s, [qc.from.s, qc.to.s]), ['#conversions--conv-' + qc.cat, 'All ' + qc.label.toLowerCase() + ' units']);
  // threads
  m = q.match(/^(?:tap(?: drill)?(?: for)?|thread|bolt)?\s*(m\d+)(?:\s*[x×]\s*([\d.]+))?(?:\s+(?:tap(?: drill)?|thread|bolt))?$/i);
  if (m) { const r = MET.find(t => t[0].toLowerCase() === m[1].toLowerCase()); if (r) { const p = m[2] ? +m[2] : r[2], tap = m[2] && p !== r[2] ? r[1] - p : r[3]; return box(`${g4(tap)} mm tap drill`, `${r[0]} × ${p}${p === r[2] ? ', coarse' : ', drill taken as diameter less pitch'}`, [['Diameter', `${r[1]} mm`], ['Tap drill in inches', (tap / 25.4).toFixed(4)], ['Stress area', atMm(r[1], p).toFixed(1) + ' mm²'], ['Threads per inch', (25.4 / p).toFixed(1)]], ['#fasteners', 'Fasteners chapter']); } }
  m = q.match(/^(?:tap(?: drill)?(?: for)?|thread|bolt)?\s*(#?\d+(?:[ -]\d+\/\d+)?(?:\/\d+)?)\s*-\s*(\d{1,2})(?:\s*(?:unc|unf))?(?:\s+(?:tap(?: drill)?|thread|bolt))?$/i);
  if (m) { const nm = m[1].replace(' ', '-'), r = [...UNC.map(t => [...t, 'coarse (UNC)']), ...UNF.map(t => [...t, 'fine (UNF)'])].find(t => (t[0] === nm || t[0] === '#' + nm) && t[2] === +m[2]); if (r) { const d = drillSize(r[3]); return box(`${esc(r[3])} tap drill`, `${esc(r[0])}-${r[2]}, ${r[4]}`, [['Drill in inches', isFinite(d) ? d.toFixed(4) : '—'], ['Drill in mm', isFinite(d) ? (d * 25.4).toFixed(2) : '—'], ['Major diameter', r[1] + ' in'], ['Stress area', atIn(r[1], r[2]).toFixed(4) + ' in²']], ['#fasteners', 'Fasteners chapter']); } }
  // drills
  m = q.match(/^(?:#|no\.?\s*|number\s*)(\d{1,2})(?:\s*drill)?$/i) || q.match(/^(?:letter|drill)\s+#?([a-z]|\d{1,2})(?:\s*drill)?$/i) || q.match(/^#?([a-z]|\d{1,2})\s+drill$/i);
  if (m) { const k = m[1].toUpperCase(), v = NUMDRILL[k] || LETDRILL[k]; if (v) return box(`${v.toFixed(4)} in`, `${/\d/.test(k) ? 'Number' : 'Letter'} ${k} drill`, [['Millimetres', (v * 25.4).toFixed(2)], ...near(v, k)], ['#tools', 'Tools chapter']); }
  m = q.match(/^(\d+\s+)?(\d+)\/(2|4|8|16|32|64)(?:\s*(?:"|in|inch|drill))?$/i);
  if (m) { const v = (+(m[1] || 0)) + m[2] / m[3]; return box(`${+v.toFixed(6)} in`, `${esc(q)} as a decimal`, [['Millimetres', (v * 25.4).toFixed(3)], ...near(v)]); }
  // wire
  m = q.match(/^(?:awg|gauge|ga)\s*#?(\d{1,2}|[1-4]\/0)(?:\s*wire)?$/i) || q.match(/^#?(\d{1,2}|[1-4]\/0)\s*(?:awg|gauge|ga)(?:\s*wire)?$/i);
  if (m) { const n = /\/0/.test(m[1]) ? 1 - +m[1][0] : +m[1]; if (n <= 40) { const d = elDiaMm(n), A = Math.PI / 4 * d * d, R = elRkm(A, ELRHO_CU20); return box(`${d.toFixed(3)} mm bare diameter`, `AWG ${m[1]} copper wire`, [['Diameter in inches', (d / 25.4).toFixed(4)], ['Area', A.toFixed(A < 1 ? 4 : 2) + ' mm²'], ['Ohms per 1,000 ft at 68 °F', (R * .3048).toPrecision(4)], ['Ohms per km', R.toPrecision(4)]], ['#electrical', 'Wire sizes and code ampacity']); } }
  // elements
  const e = EL.find(x => x.s === q || (q.length > 2 && x.n.toLowerCase() === q.toLowerCase())); if (e) return box(`${esc(e.s)}, element ${e.z}`, esc(e.n), [['Atomic mass', esc(String(e.m))]], ['#chem-phys--periodic', 'Periodic table']);
  // number bases, resistor bands, days between dates
  m = q.match(/^(0x[0-9a-f]+|0b[01]+)$/i); if (m) { const v = Number(q.toLowerCase()); if (Number.isSafeInteger(v)) return box(fmt(v), 'in decimal', [['Hexadecimal', v.toString(16).toUpperCase()], ['Binary', v.toString(2)], ['Octal', v.toString(8)]]); }
  { const w = q.toLowerCase().replace(/grey/g, 'gray').split(/[\s,\-]+/); if (w.length >= 3 && w.length <= 5) { const c = w.map(x => X_COL.find(y => y[0].replace('grey', 'gray') === x)); if (c.every(Boolean)) { const dg = w.length === 5 ? 3 : 2, ds = c.slice(0, dg), mul = c[dg], tol = c[dg + 1]; if (ds.every(x => x[2] != null) && mul[3] != null) { const r = ds.reduce((a, x) => a * 10 + x[2], 0) * mul[3]; return box((r >= 1e6 ? fmt(r / 1e6) + ' MΩ' : r >= 1e3 ? fmt(r / 1e3) + ' kΩ' : fmt(r) + ' Ω') + (tol && tol[4] != null ? ` ±${tol[4]}%` : ''), 'Resistor with those bands', [], ['#electronics', 'Electronics chapter']); } } } }
  m = q.match(/^days?\s+(?:until|to|till|since|from)\s+(.+)$/i); if (m) { const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()); let iso = m[1].match(/^(\d{4})-(\d\d?)-(\d\d?)$/), d = iso ? new Date(+iso[1], iso[2] - 1, +iso[3]) : new Date(m[1] + (/\d{4}/.test(m[1]) ? '' : ' ' + now.getFullYear())); if (!isNaN(d)) { if (!/\d{4}/.test(m[1]) && d < t0 && !/since|from/i.test(q)) d.setFullYear(d.getFullYear() + 1); const n = Math.round((d - t0) / 864e5); return box(`${Math.abs(n).toLocaleString()} days`, (n < 0 ? 'since ' : 'until ') + d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })); } }
  // a length in feet and inches, arithmetic, then a bare quantity
  const fi = feetInches(q); if (fi !== null) return box(esc(ftin(fi)), 'to the nearest 1/16 inch', [['Inches', g4(fi)], ['Feet', g4(fi / 12)], ['Metres', g4(fi * .0254)], ['Millimetres', g4(fi * 25.4)]]);
  const v = math(q); if (v !== null) return box(fmt(+v.toPrecision(12), 10), /sin|cos|tan/i.test(q) ? 'angles in degrees' : '');
  m = q.match(/^(-?\d*\.?\d+(?:\s+\d+\/\d+)?|\d+\/\d+)\s*([^\d\s].*)$/); if (m) { const U = findUnits(m[2]).filter(u => COMMON[u.cat]); if (U.length) { const a = U[0], n = m[1].includes('/') ? num(m[1]) : +m[1], r = others(a.cat, n, a.u.s, [a.u.s]); if (r.length) return box(r[0][1] + ' ' , `${fmt(n)} ${esc(a.u.n)} is also`, r.slice(1), ['#conversions--conv-' + a.cat, 'All units']); } }
  return '';
}
const others = (cat, v, from, skip) => (COMMON[cat] || []).filter(u => !skip.includes(u)).slice(0, 6).map(u => { const x = APP.units[cat].list.find(y => y.s === u); return x ? [x.n, `${g4(convertUnit(cat, v, from, u))} ${esc(u)}`] : null; }).filter(Boolean);
const near = (v, not) => { const i = drills.findIndex(d => d[1] > v + 1e-6), lo = [...drills].reverse().find(d => d[1] < v - 1e-6); return [lo && ['Next drill down', `${lo[0]} (${lo[1].toFixed(4)})`], i >= 0 && ['Next drill up', `${drills[i][0]} (${drills[i][1].toFixed(4)})`]].filter(Boolean); };
HOOK.answer = answer;

// =================================================================== the slide rule
const PAIRS = [['length', 'in', 'mm', 6, 88, 'Inches, mm'], ['temperature', '°F', '°C', 68, 9, '°F, °C'], ['pressure', 'psi', 'kPa', 32, 8, 'psi, kPa'], ['mass', 'lb', 'kg', 10, 40, 'Pounds, kg'], ['speed', 'mph', 'km/h', 60, 10, 'mph, km/h'], ['volume', 'gal', 'L', 5, 90, 'Gallons, litres'], ['torque', 'lbf·ft', 'N·m', 75, 9, 'lb-ft, N·m'], ['length', 'ft', 'm', 12, 48, 'Feet, metres'], ['mul', '', '', 0, 0, 'Multiply']];
function mountRule(el) {
  let k = clampN(store.get('rule', 0), 0, PAIRS.length - 1), val = PAIRS[k][3], ppu = PAIRS[k][4], a = 2, b = 3.5; // multiply: slide set to a, hairline at b on the slide
  el.innerHTML = `<div class="srule"><div class="modes" role="group" aria-label="What the rule converts">${PAIRS.map((p, i) => `<button data-i="${i}" aria-pressed="${i === k}">${p[5]}</button>`).join('')}</div><div class="stick" tabindex="0" role="slider" aria-label="Slide rule. Drag, or use the arrow keys."><canvas></canvas></div><div class="read"></div></div>`;
  const stick = $('.stick', el), cv = $('canvas', el), c = cv.getContext('2d'), read = $('.read', el); let W = 0, H = 0, raf = 0, vel = 0;
  const conv = (v) => convertUnit(PAIRS[k][0], v, PAIRS[k][1], PAIRS[k][2]), back = (v) => convertUnit(PAIRS[k][0], v, PAIRS[k][2], PAIRS[k][1]);
  const nice = (min) => { const p = Math.pow(10, Math.floor(Math.log10(min))); return [1, 2, 5, 10].map(x => x * p).find(x => x >= min - 1e-12); };
  const mark = (x, y0, len, w) => { c.fillRect(Math.round(x) - w / 2, len > 0 ? y0 : y0 + len, w, Math.abs(len)); };
  const scale = (toX, lo, hi, px, y, dir, inch) => { // px: pixels per unit
    const maj = inch ? Math.max(1, nice(56 / px)) : nice(62 / px), min = inch && maj === 1 ? (px > 60 ? 1 / 16 : 1 / 8) : maj / (String(maj)[0] === '2' ? 4 : 10), n0 = Math.ceil(lo / min), n1 = Math.floor(hi / min); if (n1 - n0 > 3000) return;
    for (let n = n0; n <= n1; n++) { const v = n * min, x = toX(v), r = n / Math.round(maj / min), big = Number.isInteger(r), half = Number.isInteger(r * 2), q = inch && Number.isInteger(r * 4), e = inch && Number.isInteger(r * 8); mark(x, y, dir * (big ? 30 : half ? 22 : q ? 17 : e ? 12 : 9), big ? 2 : 1); if (big) c.fillText(+v.toFixed(6) + '', x, y + dir * 45); } };
  const logScale = (off, y, dir) => { const L = W * .86; for (let d = 1; d < 10; d++) { const st2 = d < 2 ? .02 : d < 4 ? .05 : .1; for (let v = d; v < d + 1 - 1e-6; v += st2) { const x = off + Math.log10(v) * L, i = Math.abs(v - d) < 1e-6, h = Math.abs(v - d - .5) < 1e-6, t = d === 1 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-6; mark(x, y, dir * (i ? 28 : h || t ? 19 : 10), i ? 2 : 1); if (i) c.fillText(d, x, y + dir * 42); } } mark(off + L, y, dir * 28, 2); c.fillText('1', off + L, y + dir * 42); };
  function draw() {
    raf = 0; const dpr = Math.min(2, devicePixelRatio || 1); W = stick.clientWidth; H = stick.clientHeight; if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; } c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement), yel = css.getPropertyValue('--rule'), ink = css.getPropertyValue('--rule-ink'), red = css.getPropertyValue('--rule-red'); c.fillStyle = yel; c.fillRect(0, 0, W, H); const mid = Math.round(H / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 17px Overpass, sans-serif';
    if (PAIRS[k][0] === 'mul') {
      const L = W * .86, x0 = W * .07, sx = x0 + Math.log10(a) * L; c.fillStyle = '#0001'; c.fillRect(0, 0, W, mid); c.fillStyle = '#fff6'; c.fillRect(sx, 14, L, mid - 14); c.fillStyle = ink; logScale(sx, mid - 1, -1); logScale(x0, mid + 2, 1); c.fillRect(0, mid, W, 1.5);
      const hx = sx + Math.log10(b) * L; hair(hx, red); return;
    }
    const cx = W / 2, lo = val - cx / ppu, hi = val + cx / ppu, A = conv(val), rate = conv(val + 1) - A; c.fillStyle = ink; scale(v => cx + (v - val) * ppu, lo, hi, ppu, 2, 1, PAIRS[k][1] === 'in'); c.fillStyle = red; scale(v => cx + (v - A) / rate * ppu, A - cx / ppu * rate, A + cx / ppu * rate, ppu / rate, H - 2, -1, false);
    c.textAlign = 'left'; c.font = '800 16px Overpass, sans-serif'; const u = APP.units[PAIRS[k][0]].list, nm = (s) => u.find(x => x.s === s).n; c.fillStyle = yel; const tag = (t, y, col) => { const w = c.measureText(t).width; c.fillStyle = yel; c.fillRect(0, y - 11, w + 20, 22); c.fillStyle = col; c.fillText(t, 10, y); }; tag(PAIRS[k][1], mid - 13, ink); tag(PAIRS[k][2], mid + 13, red); hair(cx, red);
  }
  const hair = (x, red) => { c.fillStyle = '#ffffff40'; c.fillRect(x - 26, 0, 52, H); c.fillStyle = '#0002'; c.fillRect(x - 27, 0, 1, H); c.fillRect(x + 26, 0, 1, H); c.fillStyle = red; c.fillRect(Math.round(x) - .75, 0, 1.5, H); };
  const show = (typing) => { const P2 = PAIRS[k]; if (P2[0] === 'mul') { read.innerHTML = `${a.toFixed(2)} <span>×</span> ${b.toFixed(2)} <span>=</span> <output>${(a * b).toFixed(2)}</output><span style="flex-basis:100%;font:400 1rem var(--sans)">Drag the upper half to set the first number, the lower half to move the hairline. Read the answer on the lower scale.</span>`; } else if (!typing) { const o = conv(val); if (!$('input', read)) read.innerHTML = `<input inputmode="decimal" aria-label="${esc(P2[1])}"> ${esc(P2[1])} <span>=</span> <output></output>`; const ip = $('input', read); if (document.activeElement !== ip) ip.value = +val.toFixed(ppu > 30 ? 3 : 1); $('output', read).textContent = fmt(+o.toPrecision(5)) + ' ' + P2[2]; } else $('output', read).textContent = fmt(+conv(val).toPrecision(5)) + ' ' + P2[2]; stick.setAttribute('aria-valuetext', read.innerText.slice(0, 80)); if (!raf) raf = requestAnimationFrame(draw); };
  const lim = () => { if (PAIRS[k][0] !== 'temperature') val = Math.max(0, val); };
  let drag = null; stick.addEventListener('pointerdown', e => { drag = { x: e.clientX, up: e.offsetY < stick.clientHeight / 2, t: performance.now() }; vel = 0; stick.setPointerCapture(e.pointerId); });
  stick.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x, now = performance.now(); drag.x = e.clientX; if (PAIRS[k][0] === 'mul') { const L = stick.clientWidth * .86, f = Math.pow(10, d / L); if (drag.up) a = clampN(a * f, 1, 10); else b = clampN(b * f, 1, 10); if (a * b > 10) { if (drag.up) b = 10 / a; else b = 10 / a; } } else { vel = vel * .6 + (d / Math.max(4, now - drag.t)) * .4; val -= d / ppu; lim(); } drag.t = now; show(); });
  const up = () => { if (!drag) return; const idle = performance.now() - drag.t; drag = null; if (PAIRS[k][0] === 'mul' || idle > 60 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; let v = vel; const glide = () => { if (drag || Math.abs(v) < .02 || !stick.isConnected) return; val -= v * 16 / ppu; lim(); v *= .94; show(); requestAnimationFrame(glide); }; glide(); };
  stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
  stick.addEventListener('keydown', e => { const s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!s) return; e.preventDefault(); if (PAIRS[k][0] === 'mul') b = clampN(b + s * .05, 1, 10 / a); else { val = +(val + s * (e.shiftKey ? 10 : 1) * (ppu > 60 ? 1 / 16 : ppu > 30 ? .1 : 1)).toFixed(6); lim(); } show(); });
  stick.addEventListener('wheel', e => { if (PAIRS[k][0] === 'mul' || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); val += e.deltaX / ppu; lim(); show(); }, { passive: false });
  read.addEventListener('input', e => { const v = num(e.target.value.replace('-', '')) * (e.target.value.trim()[0] === '-' ? -1 : 1); if (isFinite(v)) { val = v; lim(); show(true); } });
  $('.modes', el).addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; k = +t.dataset.i; store.set('rule', k); $$('.modes button', el).forEach(x => x.setAttribute('aria-pressed', x === t)); val = PAIRS[k][3]; ppu = PAIRS[k][4]; read.innerHTML = ''; show(); });
  new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(draw); }).observe(stick); show(); if (document.fonts) document.fonts.ready.then(() => { if (!raf) raf = requestAnimationFrame(draw); });
}

// =================================================================== home
const START = ['tl-tapdrill', 'board-feet', 'ac-power', 'loan', 'cn-roof-area', 'sm-weight', 'g1-percent', 'ae-pace'].filter(id => APP.calcs[id] && APP.calcHome[id]);
const TRY = ['5\' 7 3/8" + 2\' 9"', '45 psi to kPa', '1/4-20', '12 awg', 'yellow violet red gold', 'sqrt(3^2 + 4^2)'];
const calcLink = (id) => `<a href="#use--${id}">${esc(APP.calcs[id].title)}</a>`;
function viewHome(m) {
  document.body.classList.add('home'); const pins = st.bm.filter(k => k.startsWith('calc:') && APP.calcs[k.slice(5)]).map(k => k.slice(5)), rec = st.rec.filter(k => APP.byId[k.split('--')[0]]).slice(0, 6);
  m.innerHTML = `<div class="desk"><section class="ask"><h1>Look it up, work it out, get on with it.</h1><input id="askq" type="search" autocomplete="off" spellcheck="false" aria-label="Ask or search" placeholder="A topic, a conversion or a sum"><div class="try">Try ${TRY.map(t => `<button data-try="${esc(t).replace(/"/g, '&quot;')}">${esc(t)}</button>`).join('')}</div><div id="askout" aria-live="polite"></div></section>
  <section id="ruleslot" aria-label="Slide rule"></section>
  <section><h2>${pins.length ? 'Your bench' : 'Start with a calculator'}</h2>${pins.length ? `<div class="bench">${pins.slice(0, 6).map(id => `<div class="calc-slot" data-calc="${id}"></div>`).join('')}</div>${pins.length > 6 ? `<p><a href="#bookmarks">${pins.length - 6} more in Saved</a></p>` : ''}` : `<p class="lead">Tap the star on any calculator and it stays here, ready to use.</p><div class="links">${START.map(calcLink).join('')}</div>`}<p style="margin-top:1rem"><a href="#calculators">See all ${Object.keys(APP.calcs).length} calculators</a></p></section>
  <section><h2>Instruments</h2><div class="links">${INST.map(([k, n]) => `<a href="#instruments--${k}">${n}</a>`).join('')}</div></section>
  ${rec.length ? `<section><h2>Pick up where you left off</h2><div class="links">${rec.map(k => { const [c, s] = k.split('--'), x = s && APP.secById[k]; return `<a href="#${k}">${esc(APP.byId[c].title)}${x ? ': ' + esc(x.title) : ''}</a>`; }).join('')}</div></section>` : ''}
  <section><h2>Contents</h2><div class="tix">${APP.cats.map(c => `<div style="--tab:var(--c-${c.id})"><h3>${esc(c.title)}</h3>${c.chapters.map(h => `<a href="#${h.id}">${esc(h.title)}<span>${h.sections.length}</span></a>`).join('')}</div>`).join('')}</div></section>
  <div class="co warn"><b>Check before you rely on it</b>These are general values for quick lookup. Codes, manufacturer data, local rules and qualified people come first, above all for electrical, structural, pressure, gas, welding and medical work.</div>
  <footer>Pocket Ref opens without a connection after your first visit; pictures are kept once you have seen them. Your notes, pins and inputs stay in this browser. Produced by Jack Orville Rose Jr.</footer></div>`;
  mountRule($('#ruleslot', m));
  const q = $('#askq', m), out = $('#askout', m), go = () => { const v = q.value; if (!v.trim()) { out.innerHTML = ''; return; } const a = answer(v), res = search(v, a ? 4 : 8), tk = tokens(v); out.innerHTML = a + `<div class="rl found" style="margin-top:.6rem">${res.map(d => `<a class="r" href="${d.type === 'calc' ? '#use--' + d.calc : '#' + d.ch + '--' + d.sec}"><b>${esc(d.title)}</b><small>${d.type === 'calc' ? 'Calculator, ' : ''}${esc(d.chTitle)}</small></a>`).join('')}</div>` + (!a && !res.length ? '<p class="lead">Nothing found. Try fewer words, or a unit such as psi.</p>' : ''); };
  let t = 0; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 60); }); q.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = $('.found a', out); if (!$('.ans', out) && r) r.click(); } });
  m.querySelector('.try').addEventListener('click', e => { const b = e.target.closest('[data-try]'); if (b) { q.value = b.dataset.try; go(); q.focus(); } });
}

// =================================================================== calculators
function viewCalcs(m) {
  const all = Object.values(APP.calcs).filter(c => APP.calcHome[c.id]).map(c => { const h = APP.calcHome[c.id], ct = catOf(h.ch); return { c, h, ct, t: (c.title + ' ' + (c.desc || '') + ' ' + (c.kw || []).join(' ') + ' ' + APP.byId[h.ch].title).toLowerCase() }; });
  m.innerHTML = `<h1>Calculators</h1><p class="lead">${all.length} of them. Boxes take decimals, fractions such as 3 1/2, and sums such as 12*8.5. Star one to keep it on your home page.</p><div class="cpick"><input id="cf2" type="search" placeholder="Find a calculator" aria-label="Find a calculator"><select id="cc2" aria-label="Subject"><option value="">All subjects</option>${APP.cats.filter(c => all.some(x => x.ct === c)).map(c => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select></div><p id="cn2" class="crumb"></p><div class="clist"></div>`;
  const L = $('.clist', m), go = () => { const w = $('#cf2', m).value.toLowerCase().split(/\s+/).filter(Boolean), c = $('#cc2', m).value, r = all.filter(x => (!c || x.ct.id === c) && w.every(k => x.t.includes(k))); $('#cn2', m).textContent = r.length === all.length ? '' : `${r.length} found`; L.innerHTML = r.map(x => `<div style="--tab:var(--c-${x.ct.id})"><a href="#use--${x.c.id}"><b>${esc(x.c.title)}</b><small>${esc(x.c.desc || APP.byId[x.h.ch].title)}</small></a>${bmBtn('calc:' + x.c.id)}</div>`).join(''); };
  $('#cf2', m).addEventListener('input', go); $('#cc2', m).addEventListener('change', go); go();
}
function viewUse(m, id, qs) {
  const c = APP.calcs[id], h = APP.calcHome[id]; if (!c || !h) return false; const sec = APP.secById[h.ch + '--' + h.sec], ct = catOf(h.ch);
  if (qs) { const o = {}; for (const [k, v] of new URLSearchParams(qs)) if (c.fields.some(f => f.k === k)) o[k] = v.slice(0, 400); if (Object.keys(o).length) { st.cv[id] = o; save('cv'); } }
  const sib = Object.keys(APP.calcHome).filter(k => k !== id && APP.calcHome[k].ch === h.ch).sort((a, b) => (APP.calcHome[b].sec === h.sec) - (APP.calcHome[a].sec === h.sec)).slice(0, 8);
  m.innerHTML = `<div class="use"><p class="crumb"><a href="#calculators">Calculators</a> / <a href="#${h.ch}--${h.sec}">${esc(APP.byId[h.ch].title)}</a></p><div class="calc-slot" data-calc="${id}"></div><div class="usebar"><button class="btn pri" id="pin"></button><button class="btn" id="share">Copy link with these numbers</button><a class="btn" style="display:inline-flex;align-items:center" href="#${h.ch}--${h.sec}">Read about it: ${esc(sec.title)}</a></div>${sib.length ? `<h2 style="margin:2.2rem 0 .8rem">Used alongside</h2><div class="links">${sib.map(calcLink).join('')}</div>` : ''}</div>`;
  const pin = $('#pin', m), k = 'calc:' + id, lab = () => { pin.textContent = st.bm.includes(k) ? 'Remove from home' : 'Keep on home'; }; lab(); pin.onclick = () => { $(`.calc [data-bm]`, m).click(); setTimeout(lab, 0); }; m.addEventListener('click', e => { if (e.target.closest('[data-bm]')) setTimeout(() => pin.isConnected && lab(), 0); });
  $('#share', m).onclick = () => { const p = new URLSearchParams(st.cv[id] || {}); copyText(location.href.split('#')[0] + '#use--' + id + '?' + p); };
  return { key: 'calculators', title: c.title };
}

// =================================================================== instruments
const INST = [['ruler', 'Ruler'], ['level', 'Level'], ['protractor', 'Protractor'], ['compass', 'Compass'], ['stopwatch', 'Stopwatch'], ['metronome', 'Metronome'], ['light', 'Light']];
let stopInst = null;
const askMotion = async () => { const D = window.DeviceOrientationEvent; if (!D) return false; if (D.requestPermission) { try { return await D.requestPermission() === 'granted'; } catch (e) { return false; } } return true; };
const TOOLS = {
  ruler(f, bar) {
    let ppi = store.get('ppi', 96); f.style.minHeight = '0'; f.innerHTML = '<canvas></canvas>'; bar.innerHTML = `<label for="cal">Match a bank card</label><input id="cal" type="range" min="60" max="260" step="0.5" value="${ppi}"><button class="btn" id="calr">Reset</button><p style="flex-basis:100%;margin:0" class="lead">Hold a bank or ID card against the screen and move the slider until the outline is the same width. Set it once and it is remembered here.</p>`;
    const cv = $('canvas', f), draw = () => { const w = f.clientWidth, h = 330, d = devicePixelRatio || 1; cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const c = cv.getContext('2d'), s = getComputedStyle(document.documentElement); c.scale(d, d); c.fillStyle = s.getPropertyValue('--rule'); c.fillRect(0, 0, w, 82); c.fillRect(0, h - 82, w, 82); c.fillStyle = '#17170f'; c.font = '700 17px Overpass'; for (let i = 0; i * ppi / 32 < w; i++) { const x = i * ppi / 32; c.fillRect(x, 0, i % 32 ? 1 : 2, i % 32 === 0 ? 46 : i % 16 === 0 ? 34 : i % 8 === 0 ? 26 : i % 4 === 0 ? 18 : i % 2 === 0 ? 12 : 7); if (i % 32 === 0) c.fillText(i / 32 + (i ? '' : ' in'), x + 5, 66); } const mm = ppi / 25.4; for (let i = 0; i * mm < w; i++) { const x = i * mm, l = i % 10 === 0 ? 46 : i % 5 === 0 ? 30 : 16; c.fillRect(x, h - l, i % 10 ? 1 : 2, l); if (i % 10 === 0) c.fillText(i / 10 + (i ? '' : ' cm'), x + 5, h - 58); } c.strokeStyle = s.getPropertyValue('--ink'); c.lineWidth = 2; c.setLineDash([8, 6]); const cw = 85.6 * mm; c.beginPath(); c.roundRect(1, 100, cw, h - 200, 10); c.stroke(); c.fillStyle = s.getPropertyValue('--mut'); c.fillText('Card, 85.6 mm wide', 16, h / 2); };
    $('#cal', bar).oninput = e => { ppi = +e.target.value; store.set('ppi', ppi); draw(); }; $('#calr', bar).onclick = () => { ppi = 96; $('#cal', bar).value = 96; store.set('ppi', 96); draw(); }; const ro = new ResizeObserver(draw); ro.observe(f); return () => ro.disconnect();
  },
  level(f, bar) {
    let zero = store.get('lvl0', [0, 0]), now = [0, 0], got = false; f.innerHTML = `<svg viewBox="-160 -130 320 260" width="560"><circle r="110" fill="var(--rule)" stroke="var(--ink)" stroke-width="3"/><circle r="26" fill="none" stroke="#17170f" stroke-width="2"/><path d="M-110 0H110M0 -110V110" stroke="#17170f" stroke-width="1"/><circle id="bub" r="22" fill="#fff" fill-opacity=".75" stroke="#17170f" stroke-width="2"/></svg>`;
    bar.innerHTML = '<span class="big" id="lv">0.0°</span><button class="btn pri" id="lgo">Start level</button><button class="btn" id="lz">Set this as level</button><p class="lead" style="flex-basis:100%;margin:0" id="lmsg">Lay the phone flat, or stand it on edge against the surface.</p>';
    const on = (e) => {
      if (e.beta == null) return; got = true; const R = Math.PI / 180, b = e.beta * R, g = e.gamma * R, gx = Math.cos(b) * Math.sin(g), gy = -Math.sin(b), gz = -Math.cos(b) * Math.cos(g); let x, y; // gravity, in the phone's own axes
      if (Math.abs(gz) > .7) { now = [Math.asin(clampN(gx, -1, 1)) / R, Math.asin(clampN(-gy, -1, 1)) / R]; x = now[0] - zero[0]; y = now[1] - zero[1]; } else { const r = Math.atan2(gx, gy) / R; x = r - Math.round(r / 90) * 90; y = 0; now = [0, 0]; }
      const t = Math.hypot(x, y), L = $('#lv', bar); $('#bub', f).setAttribute('transform', `translate(${clampN(-x * 9, -86, 86)} ${clampN(-y * 9, -86, 86)})`); L.textContent = t.toFixed(1) + '°'; L.style.color = t < .3 ? 'var(--acc)' : ''; };
    $('#lgo', bar).onclick = async () => { if (!await askMotion()) { $('#lmsg', bar).textContent = 'This device did not allow its tilt sensor to be used. Check the motion setting for this site.'; return; } addEventListener('deviceorientation', on); $('#lgo', bar).hidden = true; setTimeout(() => { if (!got) $('#lmsg', bar).textContent = 'No tilt sensor found. The level needs a phone or tablet.'; }, 1200); };
    $('#lz', bar).onclick = () => { zero = now.slice(); store.set('lvl0', zero); toast('Set as level'); }; return () => removeEventListener('deviceorientation', on);
  },
  protractor(f, bar) {
    let A = [150, 0], th = [0, 52]; const P2 = (t, r) => [Math.cos(t * Math.PI / 180) * r, -Math.sin(t * Math.PI / 180) * r]; let t = ''; for (let d = 0; d <= 180; d++) { const a = P2(d, 170), b = P2(d, d % 10 ? (d % 5 ? 161 : 155) : 148); t += `<path d="M${a}L${b}" stroke="#17170f" stroke-width="${d % 10 ? .8 : 1.6}"/>`; if (d % 20 === 0) { const c = P2(d, 134); t += `<text x="${c[0]}" y="${c[1] + 4}" font-size="12" font-weight="700" text-anchor="middle" fill="#17170f">${d}</text>`; } }
    f.innerHTML = `<svg viewBox="-190 -186 380 214" width="760" style="touch-action:none"><path d="M-174 0A174 174 0 0 1 174 0V14H-174Z" fill="var(--rule)"/>${t}<path id="wedge" fill="#b3261a22"/><g id="arms"></g></svg>`; const svg = $('svg', f);
    bar.innerHTML = '<span class="big" id="pa"></span><span id="pb" class="lead" style="margin:0"></span>';
    const draw = () => { $('#arms', f).innerHTML = th.map((a, i) => { const p = P2(a, 168); return `<path d="M0 0L${p}" stroke="#b3261a" stroke-width="2.5"/><circle cx="${p[0]}" cy="${p[1]}" r="11" fill="#b3261a"/>`; }).join('') + '<circle r="4" fill="#17170f"/>'; const lo = Math.min(...th), hi = Math.max(...th), a = P2(lo, 90), b = P2(hi, 90), d = hi - lo; $('#wedge', f).setAttribute('d', `M0 0L${a}A90 90 0 0 0 ${b}Z`); $('#pa', bar).textContent = d.toFixed(1) + '°'; $('#pb', bar).innerHTML = `Other side ${(180 - d).toFixed(1)}°. Slope ${d === 90 ? 'vertical' : (Math.tan(d * Math.PI / 180) * 12).toFixed(2) + ' in 12'}. Miter saw set to ${(d / 2).toFixed(1)}° from the edge, or ${(90 - d / 2).toFixed(1)}° on the scale.`; };
    let g = -1; const ang = e => { const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return clampN(Math.atan2(-p.y, p.x) * 180 / Math.PI < -90 ? 180 : Math.atan2(-p.y, p.x) * 180 / Math.PI, 0, 180); };
    svg.onpointerdown = e => { const a = ang(e); g = Math.abs(a - th[0]) < Math.abs(a - th[1]) ? 0 : 1; svg.setPointerCapture(e.pointerId); th[g] = a; draw(); }; svg.onpointermove = e => { if (g >= 0) { th[g] = Math.round(ang(e) * 2) / 2; draw(); } }; svg.onpointerup = svg.onpointercancel = () => { g = -1; }; draw(); return () => {};
  },
  compass(f, bar) {
    let got = false, t = ''; for (let d = 0; d < 360; d += 5) t += `<path d="M0 -112V${d % 30 ? (d % 10 ? -106 : -102) : -96}" transform="rotate(${d})" stroke="#17170f" stroke-width="${d % 30 ? 1 : 2}"/>`; ['N', 'E', 'S', 'W'].forEach((n, i) => { t += `<text transform="rotate(${i * 90}) translate(0 -74)" text-anchor="middle" font-size="24" font-weight="800" fill="${i ? '#17170f' : '#b3261a'}">${n}</text>`; });
    f.innerHTML = `<svg viewBox="-150 -140 300 270" width="520"><circle r="116" fill="var(--rule)" stroke="var(--ink)" stroke-width="3"/><g id="rose">${t}</g><path d="M0 -138L9 -120H-9Z" fill="var(--ink)"/><path d="M0 -58L10 0 0 58 -10 0Z" fill="none" stroke="#17170f" stroke-width="2"/></svg>`; bar.innerHTML = '<span class="big" id="hd">—</span><button class="btn pri" id="cgo">Start compass</button><p class="lead" style="flex-basis:100%;margin:0" id="cmsg">Hold the phone flat, away from steel, magnets and vehicles. It reads magnetic north unless your phone corrects it.</p>';
    const on = e => { let h = e.webkitCompassHeading; if (h == null && e.alpha != null && (e.absolute || e.type === 'deviceorientationabsolute')) h = (360 - e.alpha) % 360; if (h == null) return; h = (h + (screen.orientation ? screen.orientation.angle : 0)) % 360; got = true; $('#rose', f).setAttribute('transform', `rotate(${-h})`); $('#hd', bar).textContent = Math.round(h) % 360 + '° ' + ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(h / 45) % 8]; };
    $('#cgo', bar).onclick = async () => { if (!await askMotion()) { $('#cmsg', bar).textContent = 'This device did not allow its compass to be used. Check the motion setting for this site.'; return; } addEventListener('deviceorientationabsolute', on); addEventListener('deviceorientation', on); $('#cgo', bar).hidden = true; setTimeout(() => { if (!got) $('#cmsg', bar).textContent = 'No compass found. This needs a phone or tablet with one built in.'; }, 1500); }; return () => { removeEventListener('deviceorientationabsolute', on); removeEventListener('deviceorientation', on); };
  },
  stopwatch(f, bar) {
    let t0 = 0, acc = 0, run = false, laps = [], raf = 0; f.innerHTML = '<div style="text-align:center;padding:1.5rem"><div class="big" id="sw">0:00.00</div></div>'; bar.innerHTML = '<button class="btn pri" id="sg">Start</button><button class="btn" id="sl">Lap</button><button class="btn" id="sr">Reset</button><ol class="laps" style="flex-basis:100%"></ol>'; const T = () => acc + (run ? performance.now() - t0 : 0), F = ms => { const s = ms / 1000, h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + (s % 60).toFixed(2).padStart(5, '0'); }, loop = () => { $('#sw', f).textContent = F(T()); if (run) raf = requestAnimationFrame(loop); };
    $('#sg', bar).onclick = () => { if (run) acc = T(); else t0 = performance.now(); run = !run; $('#sg', bar).textContent = run ? 'Stop' : 'Start'; loop(); }; $('#sl', bar).onclick = () => { if (!T()) return; const l = laps.length ? laps[laps.length - 1] : 0; laps.push(T()); $('.laps', bar).insertAdjacentHTML('beforeend', `<li>${F(T() - l)}</li>`); }; $('#sr', bar).onclick = () => { acc = 0; run = false; laps = []; $('.laps', bar).innerHTML = ''; $('#sg', bar).textContent = 'Start'; loop(); }; return () => { run = false; cancelAnimationFrame(raf); };
  },
  metronome(f, bar) {
    let bpm = store.get('bpm', 100), beats = store.get('beats', 4), on = false, ac = null, next = 0, n = 0, timer = 0, taps = []; f.innerHTML = '<div style="text-align:center;padding:1.5rem"><div class="big" id="mb"></div><div id="dots" style="display:flex;gap:.7rem;justify-content:center;margin-top:1.6rem"></div></div>';
    bar.innerHTML = `<button class="btn pri" id="mg">Start</button><button class="btn" id="mt">Tap tempo</button><input id="mr" type="range" min="30" max="260" value="${bpm}" aria-label="Beats per minute"><label>Beats in a bar <select id="mn" class="btn">${[1, 2, 3, 4, 5, 6, 7, 8].map(x => `<option ${x === beats ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
    const show = () => { $('#mb', f).textContent = bpm; $('#mr', bar).value = bpm; $('#dots', f).innerHTML = Array.from({ length: beats }, () => '<i style="width:26px;height:26px;border-radius:50%;border:2px solid var(--ink)"></i>').join(''); store.set('bpm', bpm); store.set('beats', beats); };
    const tick = () => { while (next < ac.currentTime + .12) { const o = ac.createOscillator(), g = ac.createGain(), k = n % beats; o.frequency.value = k ? 950 : 1500; g.gain.setValueAtTime(.4, next); g.gain.exponentialRampToValueAtTime(.001, next + .05); o.connect(g).connect(ac.destination); o.start(next); o.stop(next + .06); setTimeout(() => { $$('#dots i', f).forEach((d, i) => { d.style.background = i === k ? 'var(--acc)' : ''; }); }, Math.max(0, (next - ac.currentTime) * 1000)); next += 60 / bpm; n++; } };
    $('#mg', bar).onclick = () => { on = !on; $('#mg', bar).textContent = on ? 'Stop' : 'Start'; if (on) { ac = ac || new AudioContext(); ac.resume(); next = ac.currentTime + .06; n = 0; timer = setInterval(tick, 25); } else clearInterval(timer); }; $('#mr', bar).oninput = e => { bpm = +e.target.value; show(); }; $('#mn', bar).onchange = e => { beats = +e.target.value; show(); };
    $('#mt', bar).onclick = () => { const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2000) taps = []; taps.push(t); if (taps.length > 6) taps.shift(); if (taps.length > 1) { bpm = clampN(Math.round(60000 * (taps.length - 1) / (t - taps[0])), 30, 260); show(); } }; show(); return () => { clearInterval(timer); if (ac) ac.close(); };
  },
  light(f, bar) {
    f.id = 'lightface'; f.innerHTML = '<p class="lead" style="padding:2rem;text-align:center">Fills the screen with white. Turn your brightness all the way up.</p>'; bar.innerHTML = '<button class="btn pri" id="lon">Turn on</button>'; let wl = null; const off = () => { f.classList.remove('lit'); if (wl) wl.release().catch(() => {}); wl = null; }; $('#lon', bar).onclick = async () => { f.classList.add('lit'); f.firstChild.hidden = true; try { wl = await navigator.wakeLock.request('screen'); } catch (e) { /* the screen may dim by itself */ } setTimeout(() => f.addEventListener('click', () => { off(); f.firstChild.hidden = false; }, { once: true }), 50); }; return off;
  },
};
function viewInst(m, k) {
  if (!TOOLS[k]) k = 'ruler'; m.innerHTML = `<div class="inst"><h1>Instruments</h1><nav class="itabs" aria-label="Instruments">${INST.map(([i, n]) => `<a href="#instruments--${i}" class="${i === k ? 'on' : ''}">${n}</a>`).join('')}</nav><div class="face"></div><div class="ibar"></div></div>`; stopInst = TOOLS[k]($('.face', m), $('.ibar', m)); return { key: 'instruments', title: INST.find(x => x[0] === k)[1] };
}

// =================================================================== joining it to the app
HOOK.view = (m, h) => {
  if (stopInst) { try { stopInst(); } catch (e) { /* already gone */ } stopInst = null; } document.body.classList.remove('home');
  if (!h || h === 'home') { viewHome(m); return { key: 'home' }; }
  if (h === 'calculators') { viewCalcs(m); return { key: 'calculators', title: 'Calculators' }; }
  if (h.startsWith('use--')) { const raw = location.hash.slice(6), i = raw.indexOf('?'), r = viewUse(m, decodeURIComponent(i < 0 ? raw : raw.slice(0, i)), i < 0 ? '' : raw.slice(i + 1)); if (r) return r; viewCalcs(m); return { key: 'calculators' }; }
  if (h.startsWith('instruments')) return viewInst(m, h.split('--')[1]);
  return null;
};
// chapter pages: a coloured heading, and the sections listed beside the text with the current one marked
const aside = document.createElement('aside'); aside.id = 'onpage'; aside.setAttribute('aria-label', 'On this page'); $('#layout').append(aside); let spy = null;
HOOK.after = (m, ch) => {
  if (spy) spy.disconnect(); spy = null; aside.className = ''; document.body.classList.toggle('has-onpage', !!ch); if (!ch) return;
  const h1 = $('h1', m), wrap = document.createElement('div'); if (h1 && !h1.closest('.chead')) { wrap.className = 'chead'; wrap.style.setProperty('--tab', `var(--c-${ch.cat})`); h1.before(wrap); const cr = m.querySelector('.crumb'), ld = m.querySelector('.lead'); if (cr) wrap.append(cr); wrap.append(h1); if (ld) wrap.append(ld); }
  if (ch.sections.length < 3) { document.body.classList.remove('has-onpage'); return; }
  aside.className = 'show'; aside.innerHTML = ch.sections.map(s => `<a href="#${ch.id}--${s.id}">${esc(s.title)}</a>`).join(''); aside.scrollTop = 0; const L = $$('a', aside), S = $$('section.sec', m);
  spy = new IntersectionObserver(() => { let i = 0; S.forEach((s, k) => { if (s.getBoundingClientRect().top < 140) i = k; }); L.forEach((a, k) => a.classList.toggle('on', k === i)); const a = L[i]; if (a && (a.offsetTop < aside.scrollTop || a.offsetTop > aside.scrollTop + aside.clientHeight - 60)) aside.scrollTop = a.offsetTop - 120; }, { rootMargin: '-80px 0px -60% 0px', threshold: [0, .01, .5, 1] }); S.forEach(s => spy.observe(s));
};
// tap a table row to keep your place in it
document.addEventListener('click', e => { const r = e.target.closest('#main .tw tbody tr'); if (r && !e.target.closest('a,button,input') && !String(getSelection())) r.classList.toggle('pick'); });
// the Search tab on a phone, when the home page is showing its own search box
document.addEventListener('click', e => { if (e.target.closest('#tabbar [data-t=search]') && document.body.classList.contains('home')) { e.stopPropagation(); e.preventDefault(); window.scrollTo({ top: 0 }); $('#askq').focus(); } }, true);
// "/" goes to the big search box on the home page
document.addEventListener('keydown', e => { if (e.key === '/' && document.body.classList.contains('home') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); $('#askq').focus(); } }, true);
buildSide(); route();
if (window.__hubBack) $('#side').insertAdjacentHTML('beforeend', '<a class="top" style="margin-top:1.2rem" href="../">All apps</a>'); // in place of the floating button, which covered the name
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
window.PocketRef = { answer };
