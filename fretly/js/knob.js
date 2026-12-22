/* Chicken-head amp knobs that drive the app's existing range inputs, plus the pilot lamp.
 * The <input type=range> stays in the DOM as the source of truth (hidden), so every view keeps its own logic:
 * the knob writes input.value and fires 'input'/'change'; code that sets input.value moves the knob. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const SWEEP = 270, START = -135;

  function labelFor(input, opts) {
    if (opts.label) return opts.label;
    if (input.getAttribute('aria-label')) return input.getAttribute('aria-label');
    const l = input.closest('label');
    if (l) { const t = l.cloneNode(true); t.querySelectorAll('b,input,select,button,span.knob').forEach((x) => x.remove()); const s = t.textContent.trim(); if (s) return s; }
    return 'Value';
  }

  const Knob = {
    attach(input, opts) {
      if (!input || input.dataset.knob) return;
      opts = opts || {};
      input.dataset.knob = '1';
      const big = input.classList.contains('wide-range');
      const size = opts.size || (big ? 176 : 52);
      const min = +input.min || 0, max = +input.max || 100, step = +input.step || 1;
      const el = document.createElement('span');
      el.className = 'knob' + (big ? ' knob-big' : '');
      el.setAttribute('role', 'slider'); el.tabIndex = 0;
      el.setAttribute('aria-valuemin', min); el.setAttribute('aria-valuemax', max);
      el.setAttribute('aria-label', labelFor(input, opts));
      el.style.setProperty('--k', size + 'px');
      const svg = mk('svg', { viewBox: '-60 -60 120 120', 'aria-hidden': 'true' }, el);
      // scale: ticks (and numbers on the big knob) silkscreened on the faceplate
      const ticks = big ? 21 : 11;
      for (let i = 0; i < ticks; i++) {
        const a = ((START + (SWEEP * i) / (ticks - 1)) * Math.PI) / 180;
        const major = big ? i % 4 === 0 : i % 5 === 0;
        const r1 = major ? 47 : 49, r2 = 55;
        mk('line', { x1: r1 * Math.sin(a), y1: -r1 * Math.cos(a), x2: r2 * Math.sin(a), y2: -r2 * Math.cos(a), class: 'k-tick' + (major ? ' major' : '') }, svg);
      }
      if (big || opts.numbers) {
        const lab = opts.min != null ? [opts.min, opts.max] : [min, max];
        [[START, lab[0]], [START + SWEEP, lab[1]]].forEach(([deg, txt]) => {
          const a = (deg * Math.PI) / 180;
          const t = mk('text', { x: 58 * Math.sin(a) + (deg < 0 ? 4 : -4), y: -58 * Math.cos(a) + 13, class: 'k-num', 'text-anchor': deg < 0 ? 'start' : 'end' }, svg);
          t.textContent = txt;
        });
      }
      const rot = mk('g', { class: 'k-rot' }, svg);
      // chicken-head pointer: a tapered blade over a round skirt
      mk('circle', { r: 31, class: 'k-skirt' }, rot);
      mk('path', { d: 'M0,-44 C7,-44 13,-12 15,8 C17,26 9,34 0,34 C-9,34 -17,26 -15,8 C-13,-12 -7,-44 0,-44 Z', class: 'k-head' }, rot);
      mk('line', { x1: 0, y1: -40, x2: 0, y2: -18, class: 'k-line' }, rot);
      input.insertAdjacentElement('afterend', el);
      input.classList.add('knob-src');
      input.tabIndex = -1; input.setAttribute('aria-hidden', 'true');

      const val = () => +desc.get.call(input);
      function render() {
        const v = val();
        const f = (v - min) / (max - min || 1);
        rot.setAttribute('transform', `rotate(${START + f * SWEEP})`);
        el.setAttribute('aria-valuenow', v);
        const out = input.parentElement && input.parentElement.querySelector('b[id$="Val"], b[id$="val"]');
        el.setAttribute('aria-valuetext', out ? out.textContent + (/bpm/i.test(input.id) ? ' BPM' : '') : String(v));
        el.classList.toggle('disabled', input.disabled);
        el.setAttribute('aria-disabled', input.disabled);
      }
      function set(v, fire) {
        if (input.disabled) return;
        v = Math.max(min, Math.min(max, Math.round((v - min) / step) * step + min));
        v = +v.toFixed(4);
        if (v === val()) return;
        desc.set.call(input, v);
        render();
        if (fire !== false) input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      Object.defineProperty(input, 'value', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); render(); } });

      el.addEventListener('keydown', (e) => {
        const big10 = Math.max(step, (max - min) / 10);
        const k = e.key; let v = val();
        if (k === 'ArrowUp' || k === 'ArrowRight') v += step; else if (k === 'ArrowDown' || k === 'ArrowLeft') v -= step;
        else if (k === 'PageUp') v += big10; else if (k === 'PageDown') v -= big10; else if (k === 'Home') v = min; else if (k === 'End') v = max; else return;
        e.preventDefault(); set(v); input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      let drag = null;
      el.addEventListener('pointerdown', (e) => {
        if (input.disabled) return;
        e.preventDefault(); el.focus({ preventScroll: true });
        el.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, v: val() };
        el.classList.add('turning');
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const px = (drag.y - e.clientY) + (e.clientX - drag.x);
        const span = e.shiftKey ? 600 : 180;
        set(drag.v + (px / span) * (max - min));
      });
      const end = () => { if (drag) { drag = null; el.classList.remove('turning'); input.dispatchEvent(new Event('change', { bubbles: true })); } };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('wheel', (e) => {
        if (document.activeElement !== el) return;
        e.preventDefault(); set(val() + (e.deltaY < 0 ? step : -step) * (Math.abs(e.deltaY) > 40 ? 2 : 1));
      }, { passive: false });
      el.addEventListener('dblclick', () => { if (input.defaultValue !== '') { set(+input.defaultValue); } });
      render();
      return el;
    },
  };
  window.Knob = Knob;

  // ---- pilot lamp: lit while Fretly makes sound ----
  let litUntil = 0, tones = 0;
  function patch() {
    const A = window.Audio2; if (!A || A._lampPatched) return; A._lampPatched = true;
    const note = (when, dur) => {
      const c = A.ctx; const delay = c && when != null ? Math.max(0, when - c.currentTime) : 0;
      litUntil = Math.max(litUntil, performance.now() + (delay + (dur || 0.35)) * 1000);
    };
    ['pluck', 'drum', 'click', 'keys'].forEach((fn) => {
      const orig = A[fn]; if (!orig) return;
      A[fn] = function (a, b) { note(fn === 'click' ? a : b, fn === 'pluck' ? 0.6 : 0.2); return orig.apply(this, arguments); };
    });
    const origTone = A.tone;
    A.tone = function () { tones++; const stop = origTone.apply(this, arguments); let done = false; return function () { if (!done) { done = true; tones--; } return stop.apply(this, arguments); }; };
  }
  window.addEventListener('DOMContentLoaded', () => {
    patch();
    const lamp = document.getElementById('lamp');
    if (!lamp) return;
    setInterval(() => {
      const on = tones > 0 || (window.Audio2 && Audio2.transport && Audio2.transport.playing) || performance.now() < litUntil;
      lamp.classList.toggle('on', !!on);
    }, 90);
  });
})();
