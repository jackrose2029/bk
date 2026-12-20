/* FreePlay - ArcadeSim: settings, on the start screen and any time after. Produced by Jack Orville Rose Jr */
'use strict';
const SETS = [ // id, tab, label, kind, options, default, what it does
  ['quality', 'Picture', 'Sharpness', 'pick', [['auto', 'Automatic'], ['.5', 'Low'], ['.75', 'Medium'], ['1', 'High'], ['1.4', 'Very high']], 'auto', 'Automatic lowers it if the picture is slow'],
  ['detail', 'Picture', 'Detail', 'pick', [['1', 'Standard'], ['2', 'Double']], '1', 'Double has sharper surfaces and rounder shapes. Standard is faster. Changes the next time you open it'],
  ['engine', 'Picture', 'Graphics engine', 'pick', [['auto', 'Automatic'], ['webgpu', 'WebGPU (new)'], ['webgl', 'WebGL']], 'auto', 'Automatic is WebGL for now. WebGPU needs a recent browser. Changes the next time you open it'],
  ['fx', 'Picture', 'Soft shading and glow', 'pick', [['off', 'Off'], ['on', 'On']], 'off', 'Shade where things meet and a glow round lights. Needs a fast graphics card'],
  ['bright', 'Picture', 'Brightness', 'slide', [.6, 1.8, .05, '×'], 1, ''],
  ['fov', 'Picture', 'Field of view', 'slide', [50, 100, 1, '°'], 66, 'Wider shows more of the room'],
  ['shadows', 'Picture', 'Shadows', 'on', 0, true, ''],
  ['crt', 'Picture', 'TV glass effect', 'on', 0, true, 'Curved glass, scanlines and glow on old sets'],
  ['tvs', 'Picture', 'TVs running at once', 'pick', [['2', 'Few'], ['5', 'Normal'], ['10', 'Many']], '5', 'Fewer is faster'],
  ['fps', 'Picture', 'Show frame rate', 'on', 0, false, ''],
  ['vol', 'Sound', 'Overall volume', 'slide', [0, 100, 5, '%'], 70, ''],
  ['steps', 'Sound', 'Footsteps', 'on', 0, true, ''],
  ['gsnd', 'Sound', 'Game sounds', 'on', 0, true, ''],
  ['petsnd', 'Sound', 'Cat and dog sounds', 'on', 0, true, ''],
  ['voice', 'Sound', 'Robots speak out loud', 'on', 0, false, 'Uses your device’s own voice'],
  ['scare', 'Haunted house', 'How scary', 'pick', [['0', 'Gentle'], ['1', 'Scary'], ['2', 'Very scary']], '2', 'Gentle is softer, brighter and slower'],
  ['lzmus', 'Laser tag', 'Music volume', 'slide', [0, 100, 5, '%'], 70, ''],
  ['show', 'Laser tag', 'Laser light show', 'on', 0, true, 'Beams move with the beat. They sweep and fade, and never strobe'],
  ['cvol', 'Movies', 'Movie volume', 'slide', [0, 100, 5, '%'], 80, ''],
  ['toons', 'Movies', 'House cartoons', 'on', null, true, 'A funny cartoon plays in every theater until you put on something else'],
  ['hall', 'Movies', 'Movie theater sound', 'on', 0, true, 'Deep bass, speakers down the sides and the echo of a big room. YouTube plays its own sound'],
  ['clook', 'Movies', 'Projector look', 'pick', [['clean', 'Digital'], ['film', 'Film'], ['old', 'Old film']], 'film', 'Film adds light grain. Old film is worn and brown'],
  ['cfit', 'Movies', 'Picture size', 'pick', [['fit', 'Whole picture'], ['fill', 'Fill the screen']], 'fit', ''],
  ['lead', 'Movies', 'Countdown before a film', 'on', 0, true, ''],
  ['sens', 'Controls', 'Mouse and touch speed', 'slide', [.3, 2.5, .1, '×'], 1, ''],
  ['psens', 'Controls', 'Controller look speed', 'slide', [.3, 2.5, .1, '×'], 1, ''],
  ['inv', 'Controls', 'Turn up and down the other way', 'on', 0, false, ''],
  ['dead', 'Controls', 'Controller stick dead zone', 'slide', [.05, .4, .01, ''], .17, 'Raise it if you drift'],
  ['swap', 'Controls', 'Swap the sticks', 'on', 0, false, ''],
  ['rumble', 'Controls', 'Controller rumble', 'on', 0, true, ''],
  ['walk', 'Walking', 'Walking speed', 'slide', [.5, 2, .1, '×'], 1, ''],
  ['run', 'Walking', 'Always run', 'on', 0, false, ''],
  ['bob', 'Walking', 'Head movement as you walk', 'on', 0, true, ''],
  ['jumpy', 'Walking', 'Jump height', 'slide', [.5, 2.5, .1, '×'], 1, ''],
  ['tall', 'Walking', 'Your height', 'slide', [1.1, 2, .02, ' m'], 1.62, ''],
  ['look', 'Walking', 'Your visitor’s jacket', 'pick', [['#c8322c', 'Red'], ['#2f5fc0', 'Blue'], ['#2f8a4a', 'Green'], ['#e8a82a', 'Yellow'], ['#6a3ab0', 'Purple']], '#2f5fc0', 'Seen in the outside camera views'],
  ['bots', 'Museum', 'Robots', 'pick', [['0', 'None'], ['.5', 'Some'], ['1', 'All']], '1', ''],
  ['talk', 'Museum', 'Robots come over to help', 'on', 0, true, ''],
  ['pets', 'Museum', 'Robot cats and dogs', 'on', 0, true, ''],
  ['vacs', 'Museum', 'Robot vacuums', 'on', 0, true, 'They keep the floors clean'],
  ['lzlvl', 'Museum', 'Laser tag robots', 'pick', [['0', 'Easy'], ['1', 'Normal'], ['2', 'Hard']], '1', ''],
  ['day', 'Outside', 'A day here', 'pick', [['hour', 'One hour, then haunted'], ['day', 'Never haunted'], ['haunt', 'Haunted now']], 'hour', 'At midnight the robots go home and the whole building is haunted'],
  ['wx', 'Outside', 'Weather', 'pick', [['auto', 'Changes'], ['clear', 'Clear'], ['cloud', 'Cloudy'], ['rain', 'Rain'], ['storm', 'Storm'], ['snow', 'Snow'], ['fog', 'Fog']], 'auto', ''],
  ['season', 'Outside', 'Time of year', 'pick', [['auto', 'Real date'], ['winter', 'Winter'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn']], 'auto', ''],
  ['xmas', 'Outside', 'Christmas decorations', 'pick', [['auto', 'Until December 26'], ['on', 'Always'], ['off', 'Never']], 'auto', 'Inside and outside'],
  ['big', 'Reading', 'Text size', 'pick', [['1', 'Normal'], ['1.15', 'Large'], ['1.3', 'Larger']], '1', ''],
  ['hud', 'Reading', 'Show buttons and labels', 'on', 0, true, 'H also hides and shows them'],
  ['calm', 'Reading', 'Less movement', 'on', 0, false, 'No camera glides or sway'],
];
const O = {}; for (const s of SETS) O[s[0]] = s[5]; try { Object.assign(O, JSON.parse(localStorage.getItem('console-museum-settings') || '{}')); } catch (e) {}
const saveO = () => { try { localStorage.setItem('console-museum-settings', JSON.stringify(O)); } catch (e) {} }; let setTab = 'Picture';
function applyO(k) {
  if (k === 'engine') try { localStorage.removeItem('console-museum-nogpu'); } catch (e) {} // picking WebGPU again gives it another try
  if (!R3) return; const all = !k; if (all || k === 'quality') { lock = O.quality === 'auto' ? 0 : 1; dprK = O.quality === 'auto' ? Math.min(1, dprK) : +O.quality; needSize = 1; } if (all || k === 'fov') needSize = 1; if (all || k === 'shadows') { sun.castShadow = O.shadows; shadowKey = ''; } if (all || k === 'crt') for (const c of Object.values(chan)) c.mat.uniforms.fx.value = O.crt ? 1 : 0; if (all || k === 'crt') { for (const o of ON.values()) o.mat.uniforms.fx.value = O.crt ? 1 : 0; for (const m of [OFFM, CARDM]) if (m) m.uniforms.fx.value = O.crt ? 1 : 0; }
  if (MG && (all || k === 'vol')) MG.gain.value = S.sound ? O.vol / 140 : 0; if (all || k === 'fps') $('#fps').hidden = !O.fps; if (all || k === 'big') document.documentElement.style.setProperty('--z', O.big); if (all || k === 'hud') document.body.classList.toggle('nohud', !O.hud); if (all || k === 'bots') BOTS.forEach((r, i) => { r.off = O.bots === '0' ? r !== indexBot || true : O.bots === '.5' && i % 2 === 1 && r !== indexBot; if (r.off) r.g.visible = false; }); if (k === 'look' || all) if (typeof paintMe === 'function') paintMe(); if (k === 'talk' && !O.talk && guide) free_();
}
function settingsPanel(t) {
  setTab = t || setTab; const tabs = [...new Set(SETS.map(s => s[1]))], tb = $('#settabs'); tb.replaceChildren(...tabs.map(n => { const b = el('button', n); b.type = 'button'; b.setAttribute('aria-pressed', n === setTab); b.onclick = () => settingsPanel(n); return b; }));
  $('#setlist').replaceChildren(...SETS.filter(s => s[1] === setTab).map(([id, , label, kind, opt, , hint]) => { const r = el('div', null, 'setrow'), L = el('div'), nm = el('label', label); nm.htmlFor = 'o-' + id; L.append(nm); if (hint) L.append(el('span', hint)); r.append(L);
    if (kind === 'on') { const b = el('button', O[id] ? 'On' : 'Off'); b.type = 'button'; b.id = 'o-' + id; b.className = 'sw'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!O[id]); b.onclick = () => { O[id] = !O[id]; b.textContent = O[id] ? 'On' : 'Off'; b.setAttribute('aria-checked', O[id]); saveO(); applyO(id); }; r.append(b); }
    else if (kind === 'pick') { const g = el('div', null, 'seg'); opt.forEach(([v, n], i) => { const b = el('button', n); b.type = 'button'; if (!i) b.id = 'o-' + id; b.setAttribute('aria-pressed', String(O[id]) === v); b.onclick = () => { O[id] = v; for (const q of g.children) q.setAttribute('aria-pressed', q === b); saveO(); applyO(id); }; g.append(b); }); r.append(g); r.classList.add('wide'); }
    else { const [a, z, st, u] = opt, w = el('div', null, 'slide'), i = el('input'), o = el('output'), show = () => { o.textContent = (st < 1 ? (+O[id]).toFixed(st < .05 ? 2 : st < .1 ? 2 : 1).replace(/0$/, st < .1 ? '0' : '0') : O[id]) + u; }; i.type = 'range'; i.id = 'o-' + id; i.min = a; i.max = z; i.step = st; i.value = O[id]; i.oninput = () => { O[id] = +i.value; show(); saveO(); applyO(id); }; show(); w.append(i, o); r.append(w); r.classList.add('wide'); } return r; }));
}
function openSettings() { settingsPanel(); open('#settings'); document.body.classList.remove('nohud'); }
function settingsControls() { $('#setreset').onclick = () => { for (const s of SETS) O[s[0]] = s[5]; saveO(); applyO(); settingsPanel(); }; $('#setred').onclick = () => setButton(S.focus && !S.focus.isGame ? S.focus : null); $('#tset').onclick = openSettings; $('#thelp').onclick = () => open('#keys'); applyO(); }
