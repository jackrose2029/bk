/* Controller support for every page on the site. Loaded first, before the app's own scripts.
   - Games that read the controller themselves are left alone ("built-in").
   - Apps with a control map (window.PAD_GAME, see pad-config.js in their folders) get a full play mode, and menus or a pointer when one is open.
     Tap View in those for the list of controls and every other command.
   - Other pages get three modes: Menus (move between buttons), Pointer (a cursor you steer) and Keys (the pad acts as keyboard and mouse look).
   Hold View (Back/Share) to change mode. Hold View + Menu (Start/Options) to return to the library. */

/* PIN gate, run before anything else on every app and game page. The PIN is 4 secret digits (kept here only as their SHA-256)
   followed by today's date as MMDDYY on the visitor's clock. Once it's entered, the whole site stays open until the browser tab is closed.
   The apps in FREE below skip it. The library page has its own Key button (hub.js) that uses window.HUB_PIN. Pages that don't want controller support load this file
   with data-gate-only, and get the gate alone. */
(() => {
  const me = document.currentScript; if (!me || window.HUB_PIN) return;
  const H = '61ab550f4c85a975cd46f8606ede483d8ee720a76f627773de1bc1dd8ce5fb35', OPEN = 'hub-key';
  const p2 = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return p2(d.getMonth() + 1) + p2(d.getDate()) + p2(d.getFullYear() % 100); };
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
  window.HUB_PIN = async s => { s = String(s).replace(/\D/g, ''); if (s.length !== 10 || s.slice(4) !== today()) return false; try { return await sha(s.slice(0, 4)) === H; } catch (e) { return false; } };
  const HOME = new URL('../', me.src).href; if (location.href.split(/[?#]/)[0].replace(/index\.html$/, '') === HOME) return; // the library asks with its Key button
  // Free apps (marked "free" in apps.js): every page in these folders opens without the PIN.
  const FREE = ['play-something', 'biosim-3d', 'hollowbrook-library', 'omni-race', 'all-turf-rally', 'street-illegal-rally', 'turf-war-rally', 'off-course-rally', 'wild-and-wonderful', 'splitline-rally', 'apex-rally', 'fretlab', 'music-toolkit', 'easymix', 'tabforge', 'localtube', 'bible-verses', 'pocket-ref', 'polyglot', 'gran-study'];
  const here = location.href.split(/[?#]/)[0]; if (here.startsWith(HOME) && FREE.some(f => here.slice(HOME.length).split('/')[0] === f)) return;
  try { if (window.top !== window.self && window.top.location.href) return; } catch (e) { } // inside one of the site's own pages: that page asked
  try { if (sessionStorage.getItem(OPEN) === '1') return; } catch (e) { }
  window.__pinLocked = 1; try { window.stop(); } catch (e) { }
  document.documentElement.innerHTML = '<head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Enter PIN: Jack’s Projects</title><style>'
    + 'body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;background:#1b2838;color:#c3d0dd;font:18px/1.5 "Segoe UI",system-ui,sans-serif}'
    + 'form{width:min(340px,92vw);padding:24px;border:1px solid #3a5068;border-radius:4px;background:#17222f}h1{margin:0;color:#fff;font-size:24px}'
    + 'input{display:block;box-sizing:border-box;width:100%;margin:14px 0 6px;padding:10px 12px;border:1px solid #0e1823;border-radius:3px;background:#0f1a26;color:#fff;font:24px system-ui,sans-serif;letter-spacing:.2em;text-align:center}'
    + 'p{min-height:1.5em;margin:0;color:#ff9b8a;font-size:16px}button{width:100%;margin-top:8px;padding:11px;border:0;border-radius:3px;background:linear-gradient(90deg,#1f7fdc,#2f5fd0);color:#fff;font:700 19px system-ui,sans-serif;cursor:pointer}'
    + 'a{display:block;margin-top:16px;color:#6cc1ff;text-align:center}:focus-visible{outline:3px solid #6cc1ff;outline-offset:3px}'
    + '</style></head><body><form><h1>Enter PIN</h1><input type="password" inputmode="numeric" autocomplete="off" maxlength="14" aria-label="PIN"><p role="alert"></p><button type="submit">Unlock</button><a>Back to the library</a></form></body>';
  const f = document.querySelector('form'), inp = f.querySelector('input'), bad = f.querySelector('p'); f.querySelector('a').href = HOME;
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (await window.HUB_PIN(inp.value)) { try { sessionStorage.setItem(OPEN, '1'); } catch (x) { } location.reload(); }
    else { bad.textContent = 'That PIN isn’t right.'; inp.value = ''; inp.focus(); }
  });
  inp.focus();
})();

(() => {
  if (window.__pinLocked || (document.currentScript && document.currentScript.hasAttribute('data-gate-only'))) return;
  const FP = /^freeplay:/.test(window.name), fpOff = () => { if (!FP) return false; if (window.__padOff != null) return window.__padOff; try { return !!window.frameElement.dataset.off; } catch (e) { return false; } }; if (FP) addEventListener('message', e => { if (e.source === parent && e.data && typeof e.data.padOff === 'boolean') window.__padOff = e.data.padOff; }); if ((window.top !== window.self && !FP) || !navigator.getGamepads || window.__pad) return; window.__pad = 1;
  const me = document.currentScript, HOME = new URL('../', me.src).href, isHome = location.href.split(/[?#]/)[0].replace(/index\.html$/, '') === HOME;
  const app = FP ? window.name.slice(9) : location.pathname.slice(new URL(HOME).pathname.length).replace(/\/[^/]*$/, ''), KEY = 'hub-pad:' + app;
  const read0 = navigator.getGamepads.bind(navigator); let builtIn = false;
  if (!isHome) try { navigator.getGamepads = () => { builtIn = true; return fpOff() ? [] : read0(); }; } catch (e) { }
  const KEYS_FIRST = /^(hollow-woods|hollow-woods-2|threadbare|weird-games\/games\/(neon-borough|liberty-95))$/;
  let chosen = null; try { chosen = localStorage.getItem(KEY); } catch (e) { }
  const mode = () => isHome ? 'menus' : chosen || (window.PAD_GAME ? 'game' : builtIn ? 'built-in' : KEYS_FIRST.test(app) ? 'keys' : 'menus');
  const NAMES = { game: 'Game: the full controls. Tap View to see them', 'built-in': 'Built-in: the app’s own controls', menus: 'Menus: D-pad to move, A to choose, B for Esc', pointer: 'Pointer: left stick to move, A to click', keys: 'Keys: sticks to move and look, A jump, X use, Y Enter, B Esc' };

  // ---------- pages inside frames count too ----------
  const vis = r => r.width > 3 && r.height > 3;
  const views = () => { const out = []; const add = (w, x, y) => { let d; try { d = w.document; if (!d.body) return; } catch (e) { return; } out.push({ w, d, x, y }); for (const f of d.querySelectorAll('iframe')) { const r = f.getBoundingClientRect(); if (r.width > 200 && r.height > 120 && f.contentWindow && d.defaultView.getComputedStyle(f).visibility !== 'hidden') add(f.contentWindow, x + r.left + f.clientLeft, y + r.top + f.clientTop); } }; add(window, 0, 0); return out; };
  const main = () => { const v = views(); return v[v.length - 1]; };
  const at = (x, y) => { let v = { w: window, d: document, x: 0, y: 0 }; for (; ;) { const e = v.d.elementFromPoint(x - v.x, y - v.y); if (e && e.tagName === 'IFRAME') { try { if (e.contentWindow.document.body) { const r = e.getBoundingClientRect(); v = { w: e.contentWindow, d: e.contentWindow.document, x: v.x + r.left + e.clientLeft, y: v.y + r.top + e.clientTop }; continue; } } catch (q) { } } return { e, v }; } };

  // ---------- vibration ----------
  // A game left in the middle of a rumble can leave the motors running, so every page switches them off when it opens and when it closes.
  const motors = f => { let L = []; try { L = read0(); } catch (e) { } for (const p of L) { const a = p && p.vibrationActuator; if (a) try { const q = f(a); if (q && q.catch) q.catch(() => { }); } catch (e) { } } };
  const buzz = (a, strong, weak, ms) => a.playEffect && a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak });
  const still = () => { motors(a => buzz(a, 0, 0, 1)); motors(a => a.reset && a.reset()); };
  addEventListener('gamepadconnected', still); addEventListener('pagehide', still); document.addEventListener('visibilitychange', () => { if (document.hidden) still(); });
  let used = -1e9; // last time the controller was touched: only shake it for someone who is holding it
  window.padRumble = (strong, weak, ms) => { if (performance.now() - used < 15000 && !document.hidden) motors(a => buzz(a, Math.min(1, strong), Math.min(1, weak), Math.min(1500, ms))); };

  // ---------- messages, ring, cursor ----------
  let ui, ring, cur, msg, msgT; const ready = () => {
    if (ui || !document.body) return !!ui; ui = document.createElement('div'); ui.id = 'hub-pad'; ui.setAttribute('aria-hidden', 'true');
    const s = ui.attachShadow({ mode: 'open' }); s.innerHTML = '<style>:host{all:initial}div{position:fixed;z-index:2147483640;pointer-events:none;box-sizing:border-box}#r{border:3px solid #6cc1ff;box-shadow:0 0 0 2px #06121e,0 0 16px rgba(108,193,255,.7);border-radius:4px;display:none}#c{width:26px;height:26px;margin:-13px;border:3px solid #fff;border-radius:50%;background:#1f7fdc;box-shadow:0 0 0 2px #06121e;display:none}#m{left:50%;bottom:26px;transform:translateX(-50%);max-width:92vw;background:#111a24;color:#fff;font:600 16px/1.4 system-ui,sans-serif;padding:10px 16px;border:1px solid #3a5068;border-radius:3px;display:none}</style><div id="r"></div><div id="c"></div><div id="m" role="status"></div>';
    document.documentElement.append(ui); ring = s.getElementById('r'); cur = s.getElementById('c'); msg = s.getElementById('m'); return true;
  };
  const say = (t, ms = 4200) => { if (!ready()) return; msg.textContent = t; msg.style.display = 'block'; clearTimeout(msgT); msgT = setTimeout(() => msg.style.display = 'none', ms); };

  // ---------- menus: move between the things you can click ----------
  const SEL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"]),[role=button],[role=tab],[role=menuitem],[role=option],[onclick]';
  let target = null, tv = null;
  const rectOf = (e, v) => { const r = e.getBoundingClientRect(); return { left: r.left + v.x, top: r.top + v.y, right: r.right + v.x, bottom: r.bottom + v.y, width: r.width, height: r.height, cx: r.left + r.width / 2 + v.x, cy: r.top + r.height / 2 + v.y }; };
  const inView = r => r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const list = () => {
    const out = [];
    for (const v of views()) {
      const set = new Set(v.d.querySelectorAll(SEL)), all = v.d.body.getElementsByTagName('*');
      if (all.length < 9000) for (const e of all) if (!set.has(e) && !(e instanceof v.w.SVGElement) && v.w.getComputedStyle(e).cursor === 'pointer' && !(e.parentElement && v.w.getComputedStyle(e.parentElement).cursor === 'pointer') && !e.closest('label,' + SEL) && !e.querySelector(SEL)) set.add(e);
      for (const e of set) { if (e.disabled || e.closest('[inert],[hidden]')) continue; const r = rectOf(e, v); if (!vis(r)) continue; const c = v.w.getComputedStyle(e); if (c.visibility === 'hidden' || (+c.opacity === 0 && e.tagName !== 'INPUT')) continue; out.push({ e, v, r }); }
    }
    // things covered by a dialog can't be chosen; things off screen can, by scrolling to them
    return out.filter(o => { if (!(o.r.cx > 0 && o.r.cy > 0 && o.r.cx < innerWidth && o.r.cy < innerHeight)) return true; const h = at(o.r.cx, o.r.cy).e; return !h || h === o.e || o.e.contains(h) || h.contains(o.e) || (h.closest && h.closest('label') && h.closest('label').control === o.e); });
  };
  const focus = o => {
    if (!o) return; target = o.e; tv = o.v; covered = 0; const r = rectOf(target, tv);
    if (r.top < 70 || r.bottom > innerHeight - 40 || r.left < 0 || r.right > innerWidth) target.scrollIntoView({ block: 'center', inline: 'nearest' });
    try { target.focus({ preventScroll: true }); } catch (e) { } target.dispatchEvent(new tv.w.MouseEvent('mouseover', { bubbles: true, view: tv.w }));
  };
  const move = (dx, dy) => {
    if (target && target.isConnected && dx && adjust(dx)) return;
    const L = list(); if (!L.length) { const v = main(); key(v, dx < 0 ? 'ArrowLeft' : dx > 0 ? 'ArrowRight' : dy < 0 ? 'ArrowUp' : 'ArrowDown', 2); return; }
    const here = target && target.isConnected && vis(rectOf(target, tv)) ? rectOf(target, tv) : null;
    if (!here) { const st = window.PAD_START && document.querySelector(window.PAD_START), so = st && L.find(o => o.e === st); if (so) return focus(so); const V = L.filter(o => inView(o.r)); return focus((V.length ? V : L).sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left)[0]); }
    let best = null, bs = 1e9;
    for (const o of L) {
      if (o.e === target || target.contains(o.e)) continue; const r = o.r;
      const along = dx ? (dx > 0 ? r.left - here.right : here.left - r.right) : (dy > 0 ? r.top - here.bottom : here.top - r.bottom);
      const c = dx ? (r.cx - here.cx) * dx : (r.cy - here.cy) * dy; if (c <= 2 || along < -Math.min(dx ? r.width : r.height, dx ? here.width : here.height) * .6) continue;
      const gap = dx ? Math.max(0, r.top - here.bottom, here.top - r.bottom) : Math.max(0, r.left - here.right, here.left - r.right), off = dx ? Math.abs(r.cy - here.cy) : Math.abs(r.cx - here.cx);
      const s = Math.max(0, along) + gap * 3 + off * .35; if (s < bs) { bs = s; best = o; }
    }
    if (best) focus(best); else if (dy) scroll(0, dy * 160);
  };
  // when the app opens a pop-up, follow it: take the button it focused, or drop a highlight that is now covered
  let syncT = 0, covered = 0; const sync = t => {
    if (t - syncT < 120 || (target && target.dataset && target.dataset.padOn)) return; syncT = t;
    const v = main(), A = v.d.activeElement;
    if (A && A !== target && A !== v.d.body && A.matches && A.matches(SEL) && !(A.tagName === 'CANVAS') && vis(rectOf(A, v))) { target = A; tv = v; return; }
    if (!target) return; if (!target.isConnected) { target = null; return; }
    const r = rectOf(target, tv); if (!inView(r) || !(r.cx > 0 && r.cy > 0 && r.cx < innerWidth && r.cy < innerHeight)) return;
    const h = at(r.cx, r.cy).e; if (h && h !== target && !target.contains(h) && !h.contains(target) && !(h.closest && h.closest('label') && h.closest('label').control === target)) { if (++covered > 4) { covered = 0; target = null; try { A.blur(); } catch (e) { } } } else covered = 0;
  };
  const fire = e => { for (const n of ['input', 'change']) e.dispatchEvent(new (e.ownerDocument.defaultView.Event)(n, { bubbles: true })); };
  const adjust = d => { const e = target; if (e.tagName === 'INPUT' && e.type === 'range' && e.dataset.padOn) { d > 0 ? e.stepUp() : e.stepDown(); fire(e); return true; } if (e.tagName === 'SELECT' && e.dataset.padOn) { const i = e.selectedIndex + d; if (i >= 0 && i < e.options.length) { e.selectedIndex = i; fire(e); } return true; } return false; };
  const choose = () => {
    if (!target || !target.isConnected || !vis(rectOf(target, tv))) return list().length ? move(0, 1) : press(main(), 'Enter', 2);
    const e = target, r = rectOf(e, tv);
    if (e.tagName === 'SELECT' || (e.tagName === 'INPUT' && e.type === 'range')) { if (e.dataset.padOn) { delete e.dataset.padOn; say('Set', 900); } else { e.dataset.padOn = 1; say('Left and right to change, A when done'); } return; }
    if (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|color)$/.test(e.type))) { e.focus(); return say('Type with a keyboard'); }
    click(e, tv, r.cx, r.cy);
  };
  const ev = (T, n, v, x, y, o) => new (v.w[T] || v.w.MouseEvent)(n, { bubbles: true, cancelable: true, composed: true, view: v.w, clientX: x - v.x, clientY: y - v.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, ...o });
  const down = (e, v, x, y, b = 0) => { e.dispatchEvent(ev('PointerEvent', 'pointerdown', v, x, y, { button: b, buttons: b ? 2 : 1 })); e.dispatchEvent(ev('MouseEvent', 'mousedown', v, x, y, { button: b, buttons: b ? 2 : 1 })); };
  const up = (e, v, x, y, b = 0) => { e.dispatchEvent(ev('PointerEvent', 'pointerup', v, x, y, { button: b })); e.dispatchEvent(ev('MouseEvent', 'mouseup', v, x, y, { button: b })); };
  const click = (e, v, x, y) => { down(e, v, x, y); up(e, v, x, y); if (e.click) e.click(); else e.dispatchEvent(ev('MouseEvent', 'click', v, x, y)); };
  const scroll = (x, y) => { const v = tv && target && target.isConnected ? tv : main(); let e = target && target.isConnected ? target : at(px, py).e; while (e && e !== v.d.body && e !== v.d.documentElement) { const c = e.ownerDocument.defaultView.getComputedStyle(e); if (/(auto|scroll)/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 4) { e.scrollBy(x, y); return; } e = e.parentElement; } (v.d.scrollingElement || v.d.documentElement).scrollBy(x, y); };

  // ---------- keys ----------
  const CODE = { w: ['w', 'KeyW', 87], a: ['a', 'KeyA', 65], s: ['s', 'KeyS', 83], d: ['d', 'KeyD', 68], e: ['e', 'KeyE', 69], q: ['q', 'KeyQ', 81], ' ': [' ', 'Space', 32], Shift: ['Shift', 'ShiftLeft', 16], Enter: ['Enter', 'Enter', 13], Escape: ['Escape', 'Escape', 27], Tab: ['Tab', 'Tab', 9], ArrowLeft: ['ArrowLeft', 'ArrowLeft', 37], ArrowUp: ['ArrowUp', 'ArrowUp', 38], ArrowRight: ['ArrowRight', 'ArrowRight', 39], ArrowDown: ['ArrowDown', 'ArrowDown', 40] };
  const key = (v, k, t) => { const [a, c, n] = CODE[k], e0 = v.d.activeElement || v.d.body; const one = type => { const e = new v.w.KeyboardEvent(type, { key: a, code: c, bubbles: true, cancelable: true, composed: true, shiftKey: k === 'Shift' && type === 'keydown' }); Object.defineProperty(e, 'keyCode', { get: () => n }); Object.defineProperty(e, 'which', { get: () => n }); e0.dispatchEvent(e); }; if (t !== 1) one('keydown'); if (t === 1) one('keyup'); if (t === 2) setTimeout(() => one('keyup'), 60); };
  const press = (v, k) => key(v, k, 2);
  const held = new Map(); const hold = (k, on) => { if (on && !held.has(k)) { const v = main(); held.set(k, v); key(v, k, 0); } else if (!on && held.has(k)) { key(held.get(k), k, 1); held.delete(k); } };
  const letGo = () => { for (const k of [...held.keys()]) hold(k, false); };
  // the same for apps with a control map, by key code (Shift+V is written 'ShiftLeft+KeyV')
  const CK = { Space: ' ', ShiftLeft: 'Shift', ControlLeft: 'Control', BracketLeft: '[', BracketRight: ']', Comma: ',', Period: '.', Equal: '=', Minus: '-', Backquote: '`' };
  const VK = { Space: 32, ShiftLeft: 16, ControlLeft: 17, Enter: 13, Escape: 27, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
  const codeEv = (code, type) => { const sh = code.startsWith('ShiftLeft+'); if (sh) code = code.slice(10); const k = CK[code] || (/^Key/.test(code) ? code[3].toLowerCase() : /^Digit/.test(code) ? code[5] : code), n = VK[code] || (/^(Key|Digit)/.test(code) ? code.charCodeAt(code.length - 1) : 0); const e = new KeyboardEvent(type, { key: k, code, shiftKey: sh, bubbles: true, cancelable: true }); Object.defineProperty(e, 'keyCode', { get: () => n }); document.body.dispatchEvent(e); };
  const tapCode = c => { codeEv(c, 'keydown'); setTimeout(() => codeEv(c, 'keyup'), 70); };
  const heldC = new Set(), holdC = (c, on) => { if (on && !heldC.has(c)) { heldC.add(c); codeEv(c, 'keydown'); } else if (!on && heldC.has(c)) { heldC.delete(c); codeEv(c, 'keyup'); } };
  const letGoC = () => { for (const c of [...heldC]) holdC(c, false); };
  // View: the controls, and a button for everything that has no button on the pad
  let acts = null; const closeActs = () => { if (acts) { acts.remove(); acts = null; target = null; } };
  const openActs = () => {
    const G = window.PAD_GAME; letGoC(); acts = document.createElement('div'); acts.id = 'hub-acts'; acts.setAttribute('role', 'dialog'); acts.setAttribute('aria-label', 'Controls');
    acts.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(6,12,18,.86);font:15px/1.4 system-ui,sans-serif;color:#eaf1f7;cursor:default';
    const box = document.createElement('div'); box.style.cssText = 'width:min(900px,94vw);max-height:92vh;overflow:auto;background:#141f2b;border:1px solid #3a5068;border-radius:4px;padding:18px 22px;box-sizing:border-box';
    const h = (t) => { const e = document.createElement('div'); e.textContent = t; e.style.cssText = 'font:700 18px system-ui,sans-serif;margin:0 0 8px'; box.append(e); };
    h('Controller'); const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:3px 22px;margin-bottom:16px'; for (const [b, t] of (typeof G.help === 'function' ? G.help() : G.help)) { const e = document.createElement('div'), s = document.createElement('b'); s.textContent = b; s.style.cssText = 'display:inline-block;min-width:104px;color:#8fd0ff'; e.append(s, t); g.append(e); } box.append(g);
    h('More commands'); const w = document.createElement('div'); w.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px'; const add = (t, f) => { const e = document.createElement('button'); e.textContent = t; e.style.cssText = 'all:unset;box-sizing:border-box;padding:10px 12px;background:#22364a;border-radius:3px;cursor:pointer;font:600 14px system-ui,sans-serif'; e.onclick = ev => { ev.stopPropagation(); closeActs(); setTimeout(f, 60); }; w.append(e); };
    for (const [t, c] of (typeof G.actions === 'function' ? G.actions() : G.actions)) add(t, typeof c === 'function' ? c : () => tapCode(c)); add('Close', () => { }); box.append(w); acts.append(box); document.body.append(acts); target = null; const b0 = w.firstChild; setTimeout(() => { if (acts) focus({ e: b0, v: { w: window, d: document, x: 0, y: 0 } }); }, 30);
  };
  const MAP = { 0: ' ', 2: 'e', 3: 'Enter', 1: 'Escape', 4: 'q', 5: 'Shift', 9: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 10: 'Shift', 11: 'Tab' };

  // ---------- the loop ----------
  let was = [], rep = 0, dir = '', viewT = 0, viewDone = false, px = innerWidth / 2, py = innerHeight / 2, hit = null, last = 0, hello = false, seen = false, prevState = '', asleep = new Set(), viewTap = false;
  const step = t => {
    requestAnimationFrame(step); const dt = Math.min(50, t - last); last = t; if (fpOff()) { letGo(); letGoC(); was = Array(20).fill(true); return; }
    let g = null; for (const p of read0()) if (p && p.connected && (!g || p.buttons.some(b => b.pressed))) g = p; if (!g || document.hidden) return; if (!ready()) return;
    if (!seen) { seen = true; still(); setTimeout(still, 600); }
    const b = g.buttons.map(x => x.pressed || x.value > .5), hitb = i => b[i] && !was[i], ax = i => Math.abs(g.axes[i] || 0) > .22 ? g.axes[i] : 0; const m = mode(); if (b.some(Boolean) || ax(0) || ax(1) || ax(2) || ax(3)) used = t;
    if (!hello && (b.some(Boolean) || ax(0) || ax(1))) { hello = true; if (!isHome) say('Controller on. ' + NAMES[m] + '. Hold View to change, View + Menu ' + (FP ? 'to get up.' : 'for the library.'), 6500); }
    // View: hold to change mode; View + Menu: back to the library
    if (b[8] && !isHome) { if (!viewT) { viewT = t; viewDone = false; } if (b[9] && !viewDone && t - viewT > 350) { viewDone = true; letGo(); if (FP) parent.postMessage({ pc: 'up' }, '*'); else location.href = HOME + '#' + app; } else if (!b[9] && !viewDone && t - viewT > 800) { viewDone = true; letGo(); const o = (window.PAD_GAME ? ['game'] : builtIn ? ['built-in'] : []).concat('menus', 'pointer', 'keys'), n = o[(o.indexOf(m) + 1) % o.length]; chosen = n; try { localStorage.setItem(KEY, n); } catch (e) { } say(NAMES[n]); } } else { if (viewT && !viewDone && m === 'game' && t - viewT < 500) acts ? closeActs() : openActs(); viewT = 0; }
    const x = b[15] || ax(0) > .5 ? 1 : b[14] || ax(0) < -.5 ? -1 : 0, y = b[13] || ax(1) > .5 ? 1 : b[12] || ax(1) < -.5 ? -1 : 0;
    // Start is the Esc key on a pad. A real Esc also lets go of the mouse in games that lock it, and those games pause when that happens, so do the same here.
    if (hitb(9) && !isHome && m !== 'built-in') for (const v of views()) { try { if (v.d.pointerLockElement) v.d.exitPointerLock(); } catch (e) { } }
    let now = mode(); ring.style.display = cur.style.display = 'none';
    if (now === 'game') {
      const G = window.PAD_GAME; let st = 'menus'; try { st = acts ? 'menus' : G.state(); } catch (e) { }
      if (st !== prevState) { letGoC(); asleep = new Set(b.map((v, i) => v ? i : -1)); if (st === 'play' || st === 'panel') { target = null; const A = document.activeElement; if (A && A !== document.body && A.blur && !/CANVAS/.test(A.tagName)) A.blur(); } if (prevState === 'play' && G.release) G.release(); prevState = st; }
      for (const i of [...asleep]) if (!b[i]) asleep.delete(i);
      if (st === 'play') {
        const on = {}, keys = G.keys(); for (const i in keys) { const c = keys[i]; if (typeof c === 'function') { if (hitb(+i) && !asleep.has(+i)) c(); } else on[c] = on[c] || (b[i] && !asleep.has(+i)); }
        if (!G.move) { on.KeyW = on.KeyW || ax(1) < -.35; on.KeyS = on.KeyS || ax(1) > .35; on.KeyA = on.KeyA || ax(0) < -.35; on.KeyD = on.KeyD || ax(0) > .35; }
        for (const c of [...heldC]) if (!on[c]) holdC(c, false); for (const c in on) holdC(c, !!on[c]);
        const soft = v => v ? Math.sign(v) * (Math.abs(v) - .22) / .78 : 0, lt = g.buttons[6] ? g.buttons[6].value : 0, rt = g.buttons[7] ? g.buttons[7].value : 0;
        if (G.move) G.move(soft(ax(0)), soft(ax(1)), rt, lt, dt / 1000); if (G.look) G.look(soft(ax(2)), soft(ax(3)), dt / 1000);
        was = b; return;
      }
      if (st === 'panel') { // the app's own keyboard-driven panel: arrows, choose, back
        const d = x ? (x > 0 ? 'ArrowRight' : 'ArrowLeft') : y ? (y > 0 ? 'ArrowDown' : 'ArrowUp') : ''; if (d && (d !== dir || t > rep)) { tapCode(d); rep = t + (d !== dir ? 380 : 130); } dir = d;
        const K = Object.assign({ 0: 'Enter', 1: 'Escape', 9: 'Escape' }, G.panel ? G.panel() : {}); for (const i in K) if (hitb(+i) && !asleep.has(+i)) typeof K[i] === 'function' ? K[i]() : tapCode(K[i]); was = b; return;
      }
      if (acts && (hitb(1) || hitb(9))) { closeActs(); was = b; return; }
      if (st === 'menus' && !acts && G.menu) { const K = G.menu(); for (const i in K) if (hitb(+i) && !asleep.has(+i) && K[i]() !== false) { was = b; return; } }
      now = st;
    }
    if (now === 'menus') {
      sync(t);
      const d = x ? 'x' + x : y ? 'y' + y : ''; if (d && (d !== dir || t > rep)) { x ? move(x, 0) : move(0, y); rep = t + (d !== dir ? 380 : 110); } dir = d;
      const H = window.PAD_HOOKS || {}; for (let i = 0; i < b.length; i++) if (hitb(i) && H[i] && H[i]() !== false) { was = b; return; }
      if (hitb(0)) choose(); if (hitb(1)) { if (target && target.dataset && target.dataset.padOn) delete target.dataset.padOn; else press(main(), 'Escape'); } if (hitb(2)) press(main(), ' '); if (hitb(3)) press(main(), 'Enter'); if (hitb(9)) press(main(), 'Escape');
      if (hitb(4)) scroll(0, -innerHeight * .8); if (hitb(5)) scroll(0, innerHeight * .8); if (ax(3) || ax(2)) scroll(ax(2) * dt, ax(3) * dt * 1.3);
      if (target && target.isConnected) { const r = rectOf(target, tv); if (vis(r) && inView(r)) Object.assign(ring.style, { display: 'block', left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px' }); }
    } else if (now === 'pointer') {
      const sp = dt * (b[7] ? 1.3 : .65), mx = ax(0) * Math.abs(ax(0)) * sp + (b[15] ? 1 : b[14] ? -1 : 0) * dt * .25, my = ax(1) * Math.abs(ax(1)) * sp + (b[13] ? 1 : b[12] ? -1 : 0) * dt * .25;
      px = Math.max(2, Math.min(innerWidth - 2, px + mx)); py = Math.max(2, Math.min(innerHeight - 2, py + my)); Object.assign(cur.style, { display: 'block', left: px + 'px', top: py + 'px' });
      if (mx || my) { const h = hit || at(px, py); if (h.e) { h.e.dispatchEvent(ev('PointerEvent', 'pointermove', h.v, px, py, { buttons: hit ? 1 : 0, movementX: mx, movementY: my })); h.e.dispatchEvent(ev('MouseEvent', 'mousemove', h.v, px, py, { buttons: hit ? 1 : 0, movementX: mx, movementY: my })); h.e.dispatchEvent(ev('MouseEvent', 'mouseover', h.v, px, py)); } }
      if (hitb(0)) { hit = at(px, py); if (hit.e) { down(hit.e, hit.v, px, py); const f = hit.e.closest && hit.e.closest('input,textarea,select,button,a'); if (f) f.focus({ preventScroll: true }); } else hit = null; }
      if (!b[0] && was[0] && hit) { up(hit.e, hit.v, px, py); const n = at(px, py).e; if (n === hit.e) hit.e.click ? hit.e.click() : hit.e.dispatchEvent(ev('MouseEvent', 'click', hit.v, px, py)); hit = null; }
      if (hitb(2)) { const h = at(px, py); if (h.e) { down(h.e, h.v, px, py, 2); up(h.e, h.v, px, py, 2); h.e.dispatchEvent(ev('MouseEvent', 'contextmenu', h.v, px, py, { button: 2 })); } }
      if (hitb(1) || hitb(9)) press(main(), 'Escape'); if (hitb(3)) press(main(), 'Enter'); if (ax(3)) { target = null; scroll(0, ax(3) * dt * 1.3); const h = at(px, py); if (h.e) h.e.dispatchEvent(new h.v.w.WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: ax(3) * dt * 1.3, clientX: px - h.v.x, clientY: py - h.v.y })); }
    } else if (now === 'keys') {
      hold('w', ax(1) < -.35); hold('s', ax(1) > .35); hold('a', ax(0) < -.35); hold('d', ax(0) > .35);
      const on = {}; for (const i in MAP) on[MAP[i]] = on[MAP[i]] || (b[i] && !b[8]); for (const k in on) hold(k, on[k]);
      const v = main(), e = v.d.pointerLockElement || v.d.querySelector('canvas') || v.d.body;
      if (ax(2) || ax(3)) { const mx = ax(2) * dt * .7, my = ax(3) * dt * .7; for (const [T, n] of [['PointerEvent', 'pointermove'], ['MouseEvent', 'mousemove']]) e.dispatchEvent(ev(T, n, v, innerWidth / 2, innerHeight / 2, { movementX: mx, movementY: my })); }
      for (const [i, n] of [[7, 0], [6, 2]]) { if (hitb(i)) down(e, v, innerWidth / 2, innerHeight / 2, n); if (!b[i] && was[i]) { up(e, v, innerWidth / 2, innerHeight / 2, n); if (!n) e.dispatchEvent(ev('MouseEvent', 'click', v, innerWidth / 2, innerHeight / 2)); } }
    }
    if (now !== 'keys') letGo(); if (mode() !== 'game' && heldC.size) letGoC(); was = b;
  };
  requestAnimationFrame(step); addEventListener('blur', () => { letGo(); letGoC(); });
})();
