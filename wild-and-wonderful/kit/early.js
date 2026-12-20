// AllTurfRally bridge, part 1: runs before anything else in an engine page. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const embedded = G.parent !== G && /^atr:/.test(G.name || '');
  // standalone: the PIN is asked on this page
  if (!embedded && !/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { let ok = false; try { ok = sessionStorage.getItem('atr.pin') === 'ok'; } catch (x) { /* ask */ } if (!ok) {
    const sum = (t) => { let a = 2166136261, b = 40389; for (let n = 0; n < 4000; n++) for (const c of 'atr/' + t + '/' + n % 7) { a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; b = Math.imul(b + a, 2246822519) >>> 0; } return a.toString(36) + b.toString(36); };
    const show = () => { const d = document, box = d.createElement('div'); let got = '';
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;background:#0d1b2e;color:#fff;font:600 18px system-ui,sans-serif;text-align:center';
      const pad = [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((n) => n === '' ? '<span></span>' : `<button data-k="${n}" style="width:72px;height:60px;margin:4px;font:700 22px system-ui;background:#f3f5ee;color:#0d1b2e;border:0;border-radius:4px;cursor:pointer">${n}</button>`).join('');
      box.innerHTML = `<div><h1 style="margin:0 0 6px;font:800 30px system-ui">${d.title.split(':')[0]}</h1><p id="atrPinMsg" style="margin:0 0 10px;opacity:.8">Enter the PIN to play.</p><div id="atrPinDots" style="font-size:26px;letter-spacing:10px;margin-bottom:10px">○○○○</div><div style="display:grid;grid-template-columns:repeat(3,auto);justify-content:center">${pad}</div></div>`;
      d.body.appendChild(box);
      const dots = () => { box.querySelector('#atrPinDots').textContent = '●'.repeat(got.length) + '○'.repeat(4 - got.length); };
      const key = (k) => { if (k === '⌫') got = got.slice(0, -1); else if (got.length < 4) got += k; dots(); if (got.length < 4) return;
        if (sum(got) === 'logxc1yojwtx') { try { sessionStorage.setItem('atr.pin', 'ok'); } catch (x) { /* asked again after a reload */ } G.removeEventListener('keydown', typed, true); box.remove(); }
        else { got = ''; dots(); box.querySelector('#atrPinMsg').textContent = 'That PIN is not right. Try again.'; } };
      const typed = (e) => { e.stopImmediatePropagation(); e.preventDefault(); if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('⌫'); };
      G.addEventListener('keydown', typed, true);
      box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) key(b.dataset.k); });
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  } }
  const A = G.ATR = { embedded, idle: embedded, engine: G.ATR_ENGINE, booted: false, frame: null, frameEnd: null };
  // While the game's own menus are on screen a waiting engine draws nothing at all, so it costs no graphics time.
  const raf0 = G.requestAnimationFrame.bind(G), caf0 = G.cancelAnimationFrame.bind(G), live = new Map(); let n = 1e6;
  G.requestAnimationFrame = (cb) => { const id = ++n, tick = (t) => { if (!live.has(id)) return; if (A.idle) { live.set(id, raf0(tick)); return; } live.delete(id); if (A.before) A.before(t); try { cb(t); } finally { if (A.after) A.after(t); } }; live.set(id, raf0(tick)); return id; };
  G.cancelAnimationFrame = (id) => { if (live.has(id)) { caf0(live.get(id)); live.delete(id); } else caf0(id); };
  A.raf0 = raf0;
  // where controllers are not allowed, the browser throws instead of saying there are none
  if (navigator.getGamepads) { const g0 = navigator.getGamepads.bind(navigator); try { Object.defineProperty(navigator, 'getGamepads', { value: () => { try { return g0(); } catch (e) { return []; } }, configurable: true }); } catch (e) { /* leave it */ } }
  const post = (m) => { if (embedded) G.parent.postMessage(Object.assign({ atr: 1, engine: A.engine }, m), '*'); }; A.post = post;
  G.addEventListener('error', (e) => post({ t: 'error', msg: String(e.message || e) }));
  // the engine calls this where it would have opened its own title screen; true means the combined menu has taken over
  A.home = (where) => { if (!embedded) return false; if (!A.booted) { A.booted = true; setTimeout(() => A.start && A.start(), 0); return true; } if (A.leaving) return true; A.leaving = true; A.sendHome(where || 'title'); return true; };
})(window);
