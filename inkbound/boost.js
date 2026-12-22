/* Speed help for Inkbound. Loaded before the game engine.
   1. The engine asks the graphics card "is the scissor test on?" during frames, and each question stalls the game. We already know, so we answer.
   2. The picture is drawn at no more than about 1920 x 1080, and at a lower resolution while the frame rate is under 50. Add ?res=full to the address to turn this off. */
(() => {
  const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, SCISSOR = 0x0C11;
  if (P) {
    const on = new WeakMap(), en = P.enable, dis = P.disable, get = P.getParameter;
    P.enable = function (c) { if (c === SCISSOR) on.set(this, true); return en.call(this, c); };
    P.disable = function (c) { if (c === SCISSOR) on.set(this, false); return dis.call(this, c); };
    P.getParameter = function (p) { return p === SCISSOR ? !!on.get(this) : get.call(this, p); };
  }
  if (/[?&]res=full/.test(location.search)) return;
  const d = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio') || { get: () => 1 }, real = () => d.get.call(window);
  let k = 1; const top = () => Math.min(real(), Math.sqrt(1920 * 1080 / Math.max(1, innerWidth * innerHeight)));
  try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => Math.max(.4, top() * k) }); } catch (e) { return; }
  let n = 0, t0 = 0, good = 0, hold = 0;
  const tick = t => {
    requestAnimationFrame(tick);
    if (document.hidden || document.getElementById('status')) { t0 = 0; return; }
    if (!t0) { t0 = t; n = 0; return; }
    n++;
    if (t - t0 < 3000) return;
    const fps = n * 1000 / (t - t0); t0 = t; n = 0;
    if (t < hold && fps >= 50) return;
    if (fps < 50 && k > .5) { k = Math.max(.5, k - (fps < 30 ? .25 : .12)); good = 0; hold = t + 20000; dispatchEvent(new Event('resize')); }
    else if (fps > 57 && k < 1 && ++good > 6) { k = Math.min(1, k + .1); good = 0; hold = t + 30000; dispatchEvent(new Event('resize')); }
  };
  requestAnimationFrame(tick);
})();
