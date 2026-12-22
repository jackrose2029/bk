/* Interactive SVG fretboard component */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs, parent) => {
    const e = document.createElementNS(NS, name);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  class Fretboard {
    /**
     * @param {HTMLElement} host
     * @param {object} opts { frets, startFret, onPick(stringIdx, fret, midi), labels: 'none'|'notes'|'frets'|'intervals', root: pc, flats, interactive }
     */
    constructor(host, opts) {
      this.host = host;
      this.o = Object.assign(
        { frets: 15, startFret: 0, labels: 'none', root: 0, flats: false, interactive: true, onPick: null, compact: false },
        opts || {}
      );
      this.marks = new Map(); // "s:f" -> {cls, label}
      this.highlightPcs = null; // Set of pitch classes to highlight
      this.render();
    }

    set(opts) { Object.assign(this.o, opts); this.render(); }

    key(s, f) { return s + ':' + f; }

    /** marks: array of {s, f, cls, label} ; replaces existing marks */
    setMarks(list) {
      this.marks.clear();
      (list || []).forEach((m) => this.marks.set(this.key(m.s, m.f), m));
      this.render();
    }
    clearMarks() { this.marks.clear(); this.highlightPcs = null; this.render(); }
    setHighlightPcs(pcs) { this.highlightPcs = pcs ? new Set(pcs) : null; this.render(); }

    flash(s, f, cls) {
      const g = this.svg && this.svg.querySelector(`[data-cell="${s}:${f}"]`), str = this.svg && this.svg.querySelector(`[data-str="${s}"]`);
      if (str) { str.classList.remove('vib'); void str.getBoundingClientRect(); str.classList.add('vib'); clearTimeout(str._v); str._v = setTimeout(() => str.classList.remove('vib'), 700); }
      if (!g) return;
      g.classList.add(cls || 'flash');
      setTimeout(() => g.classList.remove(cls || 'flash'), 450);
    }

    xFor(f) {
      // realistic fret spacing, scaled to the visible range
      const { frets, startFret } = this.o;
      const p = (n) => 1 - Math.pow(2, -n / 12);
      const a = p(startFret), b = p(frets);
      return this.x0 + (this.W * (p(f) - a)) / (b - a);
    }

    render() {
      const o = this.o;
      const tuning = Theory.tuning;
      const nStr = tuning.length;
      const H = o.compact ? 170 : 230;
      const left = 74, right = 18, top = 24, bottom = 30;
      const total = 1000;
      this.x0 = left; this.W = total - left - right;
      const hadFocus = this.svg && document.activeElement === this.svg;
      this.host.innerHTML = '';
      const svg = el('svg', {
        viewBox: `0 0 ${total} ${H}`, class: 'fretboard', role: o.interactive ? 'application' : 'img',
        'aria-label': o.interactive ? 'Guitar fretboard. Use arrow keys to move between frets and strings, Enter or Space to play.' : 'Guitar fretboard',
      }, this.host);
      this.handlers = {};
      if (o.interactive) svg.setAttribute('tabindex', '0');
      this.svg = svg;
      const stringGap = (H - top - bottom) / (nStr - 1);
      const yFor = (row) => top + row * stringGap; // row 0 = highest string
      const rowOf = (s) => nStr - 1 - s;

      // rosewood with grain, nickel wire, pearl inlays
      const id = this.uid || (this.uid = 'fb' + ++Fretboard.n), defs = el('defs', null, svg);
      const grad = (n, stops, o2) => { const q = el(o2 ? 'radialGradient' : 'linearGradient', Object.assign({ id: id + n }, o2 || { x1: 0, y1: 0, x2: 0, y2: 1 }), defs); stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, q)); };
      grad('w', [[0, '#2A1710'], [0.1, '#4B2C1D'], [0.55, '#3E2418'], [1, '#22130C']]);
      grad('p', [[0, '#FFFAF0'], [1, '#C2B59B']], { cx: 0.35, cy: 0.3, r: 0.8 });
      const fg = el('linearGradient', { id: id + 'f', x1: 0, y1: 0, x2: 1, y2: 0 }, defs); [[0, '#77736A'], [0.45, '#F3EFE4'], [1, '#6B675F']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, fg));
      const wy = top - 10, wh = H - top - bottom + 20;
      el('rect', { x: left, y: wy, width: this.W, height: wh, rx: 4, fill: `url(#${id}w)`, class: 'fb-wood' }, svg);
      let grain = ''; for (let i = 0; i < 26; i++) { const y = wy + 3 + ((i * 41.3) % (wh - 6)), a = 1.5 + (i % 4), y2 = (k) => Math.max(wy + 1, Math.min(wy + wh - 1, y + Math.sin(i * 1.7 + k * 1.1) * a)).toFixed(1); grain += `M${left} ${y.toFixed(1)}`; for (let k = 1; k <= 6; k++) grain += `L${(left + (this.W * k) / 6).toFixed(0)} ${y2(k)}`; }
      el('path', { d: grain, class: 'fb-grain' }, svg);

      // position markers (inlays)
      const single = [3, 5, 7, 9, 15, 17, 19, 21];
      for (let f = Math.max(1, o.startFret + 1); f <= o.frets; f++) {
        const cx = (this.xFor(f - 1) + this.xFor(f)) / 2;
        const mid = (top + H - bottom) / 2;
        if (single.includes(f)) el('circle', { cx, cy: mid, r: 7, class: 'fb-inlay', fill: `url(#${id}p)` }, svg);
        if (f === 12 || f === 24) {
          el('circle', { cx, cy: mid - stringGap * 1.1, r: 7, class: 'fb-inlay', fill: `url(#${id}p)` }, svg);
          el('circle', { cx, cy: mid + stringGap * 1.1, r: 7, class: 'fb-inlay', fill: `url(#${id}p)` }, svg);
        }
      }

      // frets
      for (let f = o.startFret; f <= o.frets; f++) {
        const x = this.xFor(f);
        const isNut = f === 0;
        el('rect', isNut ? { x: x - 5, y: wy - 1, width: 8, height: wh + 2, rx: 1.5, class: 'fb-nut' } : { x: x - 1.9, y: wy, width: 3.8, height: wh, rx: 1.5, fill: `url(#${id}f)`, class: 'fb-fret' }, svg);
        if (f > o.startFret || o.startFret > 0) {
          if (f > 0 && (f % 1 === 0)) {
            const label = el('text', { x: (this.xFor(f - 1 < o.startFret ? f : f - 1) + x) / 2, y: H - 8, class: 'fb-fretnum', 'text-anchor': 'middle' }, svg);
            if (f > o.startFret) label.textContent = f;
          }
        }
      }

      // strings
      for (let s = 0; s < nStr; s++) {
        const y = yFor(rowOf(s));
        el('line', { x1: left - 6, x2: left + this.W, y1: y, y2: y, class: 'fb-string' + (rowOf(s) > 2 ? ' wound' : ''), 'data-str': s, 'stroke-width': (1.1 + rowOf(s) * 0.52).toFixed(2) }, svg);
        const tl = el('text', { x: 16, y: y + 4, class: 'fb-strlabel', 'text-anchor': 'middle' }, svg);
        tl.textContent = Theory.noteName(tuning[s], o.flats);
      }

      // cells: markers + hit areas
      const pcsSel = this.highlightPcs;
      for (let s = 0; s < nStr; s++) {
        for (let f = o.startFret; f <= o.frets; f++) {
          const midi = tuning[s] + f;
          const pc = Theory.pitchClass(midi);
          const cx = f === 0 && o.startFret === 0 ? left - 28 : (this.xFor(f - 1 < o.startFret ? f : f - 1) + this.xFor(f)) / 2;
          const cy = yFor(rowOf(s));
          const g = el('g', { class: 'cell', 'data-cell': this.key(s, f), tabindex: o.interactive ? -1 : null }, svg);
          const mark = this.marks.get(this.key(s, f));
          let text = '';
          let cls = '';
          if (mark) { cls = mark.cls || 'on'; text = mark.label != null ? mark.label : ''; }
          else if (pcsSel && pcsSel.has(pc)) { cls = pc === o.root ? 'root' : 'on'; }
          else if (!pcsSel && o.labels !== 'none' && !this.marks.size) { cls = 'soft'; }
          if (!text && cls) {
            if (o.labels === 'frets') text = f;
            else if (o.labels === 'intervals') text = Theory.intervalNames[(pc - o.root + 12) % 12];
            else text = Theory.noteName(midi, o.flats);
          }
          const hitW = Math.max(18, (this.xFor(Math.max(f, o.startFret + 1)) - this.xFor(Math.max(f - 1, o.startFret))) - 2);
          el('rect', { x: cx - hitW / 2, y: cy - stringGap / 2, width: hitW, height: stringGap, class: 'hit' }, g);
          if (cls) {
            el('circle', { cx, cy, r: o.compact ? 11 : 13, class: 'dot ' + cls }, g);
            const t = el('text', { x: cx, y: cy + 4, class: 'dot-label ' + cls, 'text-anchor': 'middle' }, g);
            t.textContent = text;
          }
          if (o.interactive) {
            const act = () => {
              Audio2.pluck(midi);
              this.flash(s, f);
              this.showTip(cx, cy, Theory.noteWithOctave(midi, o.flats), total, H);
              if (o.onPick) o.onPick(s, f, midi);
            };
            this.handlers[this.key(s, f)] = act;
            g.addEventListener('pointerdown', (ev) => { ev.preventDefault(); this.kf = { s, f }; act(); });
          }
        }
      }
      this.tip = el('g', { class: 'tip', opacity: 0 }, svg);
      if (o.interactive) {
        if (!this.kf || this.kf.f < o.startFret || this.kf.f > o.frets) this.kf = { s: 5, f: Math.max(o.startFret, 0) };
        this.kring = el('rect', { class: 'kfocus', rx: 6 }, svg);
        const place = () => {
          const hit = svg.querySelector(`[data-cell="${this.kf.s}:${this.kf.f}"] .hit`);
          if (!hit) return;
          ['x', 'y', 'width', 'height'].forEach((a) => this.kring.setAttribute(a, hit.getAttribute(a)));
          svg.setAttribute('aria-label', `Fretboard: string ${6 - this.kf.s}, ${this.kf.f === 0 ? 'open' : 'fret ' + this.kf.f}, ${Theory.noteWithOctave(Theory.midiAt(this.kf.s, this.kf.f), o.flats)}. Arrow keys move, Enter plays.`);
        };
        place();
        svg.addEventListener('keydown', (e) => {
          const lefty = document.body.classList.contains('lefty');
          const k = e.key;
          let { s, f } = this.kf;
          if (k === 'ArrowRight') f += lefty ? -1 : 1; else if (k === 'ArrowLeft') f += lefty ? 1 : -1;
          else if (k === 'ArrowUp') s += 1; else if (k === 'ArrowDown') s -= 1;
          else if (k === 'Enter' || k === ' ') { e.preventDefault(); const h = this.handlers[this.key(s, f)]; if (h) h(); return; }
          else return;
          e.preventDefault();
          this.kf = { s: Math.max(0, Math.min(Theory.tuning.length - 1, s)), f: Math.max(o.startFret, Math.min(o.frets, f)) };
          place();
        });
        if (hadFocus) svg.focus({ preventScroll: true });
      }
    }

    showTip(cx, cy, text, total, H) {
      const t = this.tip;
      t.innerHTML = '';
      const w = 14 + text.length * 8;
      const x = Math.min(Math.max(cx, w / 2 + 2), total - w / 2 - 2);
      const y = cy < H / 2 ? cy + 26 : cy - 26;
      el('rect', { x: x - w / 2, y: y - 12, width: w, height: 22, rx: 6, class: 'tip-bg' }, t);
      const tx = el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'tip-text' }, t);
      tx.textContent = text;
      t.setAttribute('opacity', 1);
      clearTimeout(this._tt);
      this._tt = setTimeout(() => t.setAttribute('opacity', 0), 1200);
    }
  }

  Fretboard.n = 0;
  window.Fretboard = Fretboard;
})();
