/* The strum pad on the Today page: six strings you can drag across, and chords to hold down. */
(function () {
  const SETS = [['G', 'C', 'D', 'Em', 'Am', 'E', 'A', 'Dm'], ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Em7', 'E7', 'A7', 'D7']];
  function pad(host) {
    const el = App.h(`<section class="spad" aria-label="Strum pad">
      <div class="sp-head"><h3>Strum something</h3><p class="hint">Hold a chord and drag across the strings. On a keyboard: 1 to 8 for chords, arrow keys to strum.</p><span id="spVoice"></span></div>
      <div class="sp-body"><div class="sp-ch" role="group" aria-label="Chords"></div><canvas class="sp-cv" tabindex="0" role="application" aria-label="Six guitar strings. Down arrow strums down, up arrow strums up."></canvas></div></section>`);
    host.appendChild(el);
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), row = el.querySelector('.sp-ch'); let set = 0, cur = 'G', W = 0, H = 0, bg = null, raf = 0, prev = null, dead = false;
    const amp = [0, 0, 0, 0, 0, 0], cuts = {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const V = () => Songs.voicing(cur), Y = (s) => H * (0.14 + (0.72 * s) / 5); // low E on top, the way you look down at a guitar
    function chords() { row.innerHTML = ''; SETS[set].forEach((n) => { const b = App.h(`<button class="sp-k${n === cur ? ' on' : ''}" aria-pressed="${n === cur}">${n}</button>`); b.addEventListener('pointerdown', () => choose(n)); b.addEventListener('click', (e) => { if (!e.detail) choose(n, true); }); row.appendChild(b); }); const m = App.h(`<button class="sp-k more">${set ? 'Basics' : 'Sevenths'}</button>`); m.addEventListener('click', () => { set = 1 - set; cur = SETS[set][0]; chords(); draw(); }); row.appendChild(m); }
    function choose(n, strum) { cur = n; row.querySelectorAll('.sp-k').forEach((b) => { const on = b.textContent === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); if (strum) sweep('down'); draw(); }
    function hit(s, vel) { const f = V().frets[s]; if (f < 0) { Audio2.ensure(); return; } if (cuts[s]) cuts[s](); cuts[s] = Audio2.pluck(Songs.STD[s] + f, null, vel); amp[s] = vel; run(); }
    function sweep(dir) { const c = Audio2.ensure(); if (!c) return; const l = [0, 1, 2, 3, 4, 5]; if (dir === 'up') l.reverse(); l.forEach((s, i) => setTimeout(() => !dead && hit(s, 0.8), i * 24)); }
    const at = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } prev = at(e); let n = 0; for (let s = 1; s < 6; s++) if (Math.abs(Y(s) - prev.y) < Math.abs(Y(n) - prev.y)) n = s; if (Math.abs(Y(n) - prev.y) < H * 0.06) hit(n, 0.75); });
    cv.addEventListener('pointermove', (e) => { if (!prev || !(e.buttons || e.pointerType === 'touch')) { prev = e.buttons ? at(e) : null; return; } const p = at(e), v = Math.min(1, 0.45 + Math.abs(p.y - prev.y) / Math.max(4, p.t - prev.t) / 3.2), l = []; for (let s = 0; s < 6; s++) { const y = Y(s); if ((prev.y < y && p.y >= y) || (prev.y > y && p.y <= y)) l.push(s); } if (p.y < prev.y) l.reverse(); l.forEach((s) => hit(s, v)); prev = p; });
    const up = () => { prev = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); sweep('down'); } else if (e.key === 'ArrowUp') { e.preventDefault(); sweep('up'); } });
    const key = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('.tour,.finder-ov')) return; const n = +e.key; if (n >= 1 && n <= 8) choose(SETS[set][n - 1], true); };
    window.addEventListener('keydown', key);
    App.voiceSeg(el.querySelector('#spVoice'), () => sweep('down'));
    function size() {
      const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const x = bg.getContext('2d'); x.scale(d, d);
      // spruce top, soundhole and rosette
      const top = x.createLinearGradient(0, 0, 0, H); top.addColorStop(0, '#B9783C'); top.addColorStop(0.5, '#C98A4B'); top.addColorStop(1, '#A66730'); x.fillStyle = top; x.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2.6) { x.globalAlpha = 0.05 + 0.09 * Math.abs(Math.sin(y * 0.9 + Math.sin(y * 0.23) * 3)); x.strokeStyle = '#5a2f10'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y + 1.5, W * 0.7, y - 1.5, W, y + 0.5); x.stroke(); } x.globalAlpha = 1;
      const cx = W * 0.6, cy = H / 2, R = H * 0.62; x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
      [[1.17, '#2b1609', 2], [1.13, '#e9d3a4', 2], [1.09, '#5a2d14', 5], [1.045, '#e9d3a4', 2], [1.02, '#2b1609', 2]].forEach(([k, c, w]) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, R * k, 0, 7); x.stroke(); });
      const hole = x.createRadialGradient(cx - R * 0.2, cy - R * 0.25, R * 0.1, cx, cy, R); hole.addColorStop(0, '#0d0704'); hole.addColorStop(0.8, '#1a0e07'); hole.addColorStop(1, '#3a1e0e'); x.fillStyle = hole; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.restore();
      const sh = x.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(20,8,0,.35)'); sh.addColorStop(0.12, 'rgba(20,8,0,0)'); sh.addColorStop(0.88, 'rgba(20,8,0,0)'); sh.addColorStop(1, 'rgba(20,8,0,.4)'); x.fillStyle = sh; x.fillRect(0, 0, W, H); draw();
    }
    function draw() {
      if (!bg) return; g.drawImage(bg, 0, 0, W, H); const v = V(), now = performance.now();
      for (let s = 0; s < 6; s++) {
        const y = Y(s), th = 3.4 - s * 0.42, a = calm ? 0 : amp[s] * (7.5 - s * 0.6), mute = v.frets[s] < 0;
        g.globalAlpha = 0.35; g.strokeStyle = '#000'; g.lineWidth = th; g.beginPath(); g.moveTo(0, y + 5); g.lineTo(W, y + 5); g.stroke();
        const k = Math.sin(now * (0.06 + s * 0.011)) * a;
        if (a > 0.3) { g.globalAlpha = 0.28; g.fillStyle = '#ffe9c4'; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y - a * 2, W, y); g.quadraticCurveTo(W / 2, y + a * 2, 0, y); g.fill(); }
        g.globalAlpha = mute ? 0.35 : 1; g.strokeStyle = s < 3 ? '#d9b77e' : '#f2f0ea'; g.lineWidth = th; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y + k * 2, W, y); g.stroke();
        if (s < 3 && a < 0.3) { g.strokeStyle = 'rgba(80,44,12,.5)'; g.setLineDash([1, 2]); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); }
        if (mute) { g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = "700 17px 'Barlow Condensed', sans-serif"; g.textAlign = 'center'; g.fillText('×', 16, y + 6); }
      } g.globalAlpha = 1;
    }
    function run() { if (raf) return; const f = () => { raf = 0; if (dead) return; let live = false; for (let s = 0; s < 6; s++) { amp[s] *= 0.962; if (amp[s] > 0.02) live = true; else amp[s] = 0; } draw(); if (live) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
    chords(); const ro = new ResizeObserver(size); ro.observe(cv);
    return { el, stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', key); }, sweep, choose };
  }
  window.StrumPad = pad;
})();
