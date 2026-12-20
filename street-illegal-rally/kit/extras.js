// Rally extras shared by All-Turf Rally and Apex Rally: windscreen wipers (drawn over the cockpit and bonnet views),
// a puncture badge and short notices. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  if (G.RallyExtras) return;
  const D = G.document;
  const css = `
#rxWip{position:fixed;inset:0;pointer-events:none;z-index:14;overflow:hidden;display:none}
#rxWip.on{display:block}
#rxWip i{position:absolute;bottom:-4vh;width:46vw;height:1.1vh;min-height:5px;border-radius:6px;transform-origin:0 50%;
  background:linear-gradient(#2a2d30,#0b0c0d 60%,#000);box-shadow:0 0 0 1px rgba(255,255,255,.05),0 3px 8px rgba(0,0,0,.45)}
#rxWip i::after{content:"";position:absolute;left:18%;right:2%;top:-.45vh;height:.45vh;background:#151617;border-radius:3px}
#rxWip i:nth-child(1){left:12vw}#rxWip i:nth-child(2){left:52vw}
#rxWip s{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 120%,rgba(180,200,220,.05),transparent 60%)}
#rxBadge{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;padding:6px 14px;border-radius:8px;display:none;
  background:rgba(120,14,10,.86);color:#fff;font:700 14px system-ui,sans-serif;letter-spacing:.04em;text-align:center;pointer-events:none}
#rxBadge small{display:block;font-weight:500;font-size:12px;opacity:.85;letter-spacing:0}
#rxToast{position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:31;padding:7px 16px;border-radius:8px;
  background:rgba(8,12,15,.82);color:#fff;font:600 14px system-ui,sans-serif;opacity:0;transition:opacity .25s;pointer-events:none}
#rxToast.on{opacity:1}`;
  let wip, blades, badge, toastEl, tT = 0, on = false, inside = false, ph = 0, last = 0;
  const mount = () => {
    if (wip || !D.body) return !!wip;
    const st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
    wip = D.createElement('div'); wip.id = 'rxWip'; wip.innerHTML = '<s></s><i></i><i></i>'; D.body.appendChild(wip); blades = wip.querySelectorAll('i');
    badge = D.createElement('div'); badge.id = 'rxBadge'; D.body.appendChild(badge);
    toastEl = D.createElement('div'); toastEl.id = 'rxToast'; D.body.appendChild(toastEl);
    return true;
  };
  // one sweep every 1.3 s: up fast, a short rest at the top, back down, a rest at the bottom
  // a timer, not requestAnimationFrame: the race engines time their own frames through it
  const loop = () => {
    const t = performance.now(), dt = Math.min(0.1, (t - (last || t)) / 1000); last = t;
    if (wip) {
      const show = on && inside; wip.classList.toggle('on', show);
      if (on) ph = (ph + dt / 1.3) % 1; else if (ph > 0) ph = Math.min(1, ph + dt / 1.3) % 1;
      if (show) {
        const u = ph < 0.42 ? ph / 0.42 : ph < 0.5 ? 1 : ph < 0.92 ? 1 - (ph - 0.5) / 0.42 : 0, e = u * u * (3 - 2 * u), a = -6 - e * 112;
        blades.forEach((b) => { b.style.transform = `rotate(${a}deg)`; });
      }
    }
  };
  setInterval(loop, 16);
  const X = G.RallyExtras = {
    get wipers() { return on; },
    setWipers(v) { mount(); on = !!v; return on; },
    toggleWipers() { const v = X.setWipers(!on); X.toast(v ? 'Wipers on' : 'Wipers off'); return v; },
    // true while the camera sits in or on the car (cockpit, bonnet, bumper)
    setInside(v) { inside = !!v; },
    badge(title, sub) { if (!mount()) return; if (!title) { badge.style.display = 'none'; return; } badge.innerHTML = title + (sub ? `<small>${sub}</small>` : ''); badge.style.display = 'block'; },
    toast(text, ms = 1400) { if (!mount()) return; toastEl.textContent = text; toastEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => toastEl.classList.remove('on'), ms); },
  };
})(window);
