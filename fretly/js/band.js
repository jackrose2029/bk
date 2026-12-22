/* The backing band, shared by the Jam station and the Songbook stage.
 * Patterns are one bar long, one character per step. sub = steps per beat (4 = sixteenths, 3 = triplets), beats = beats per bar (4 unless given).
 * kick x | snare x hit, r rim, b brush, g ghost | hat x closed, o soft, O open, r ride, s shaker | bass: chord tones | gtr D U strums, d u chops, A arpeggio, B bass note | keys x = chord until the next x */
(function () {
  const B = (s) => s.split(' ').map((x) => (x === '.' ? '' : x));
  const STYLES = {
    pop: { name: 'Pop', sub: 4, kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: B('R . . . . . R . 5 . . . R . . .'), gtr: 'D...D.U...U.D.U.', keys: 'x...............' },
    rock: { name: 'Rock', sub: 4, kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: B('R . R . R . R . R . R . R . R .'), gtr: 'D.D.D.D.D.D.D.D.', power: true, voice: 'crunch', keys: 'x...............', organ: true },
    blues: { name: 'Blues shuffle', sub: 3, kick: 'x.....x.....', snare: '...x.....x..', hat: 'x.xx.xx.xx.x', bass: B('R . 3 5 . 6 b7 . 6 5 . 3'), gtr: 'd.dd.dd.dd.d', power: true, voice: 'clean', keys: '..x.....x...', organ: true },
    ballad: { name: 'Ballad', sub: 4, kick: 'x.......x.......', snare: '....r.......r...', hat: 'x...x...x...x...', bass: B('R . . . . . . . 5 . . . . . . .'), gtr: 'A.A.A.A.A.A.A.A.', keys: 'x.......x.......' },
    reggae: { name: 'Reggae', sub: 4, kick: '........x.......', snare: '........r.......', hat: '..x...x...x...x.', bass: B('R . . . . . 5 . . . R . 3 . . .'), gtr: '....u.......u...', voice: 'clean', keys: '....x.......x...', organ: true, chop: 0.12 },
    funk: { name: 'Funk', sub: 4, kick: 'x..x..x...x..x..', snare: '....x..g.g..x...', hat: 'xoxoxoxoxoxOxoxo', bass: B('R . . R . . 5 . R . b7 . . R 8 .'), gtr: '..u.u..u..u.u..u', voice: 'clean', keys: 'x.....x.........', chop: 0.14 },
    country: { name: 'Country', sub: 4, kick: 'x.......x.......', snare: '....r.......r.g.', hat: 'x.o.x.o.x.o.x.o.', bass: B('R . . . . . . . 5 . . . . . . .'), gtr: 'B...D.U.B...D.U.', voice: 'steel', keys: '................' },
    swing: { name: 'Jazz swing', sub: 3, kick: 'o.....o.....', snare: '............', hat: 'r..r.rr..r.r', bass: B('R . . 3 . . 5 . . 6 . .'), gtr: 'd..d..d..d..', voice: 'jazz', keys: 'x....x......', chop: 0.3 },
    bossa: { name: 'Bossa nova', sub: 4, kick: 'x..xx..xx..xx..x', snare: 'r..r..r...r..r..', hat: 'ssssssssssssssss', bass: B('R . . 5 5 . . R R . . 5 5 . . R'), gtr: 'd..d..d...d..d..', voice: 'nylon', keys: 'x.........x.....', soft: true },
    soul: { name: 'Soul', sub: 4, kick: 'x......xx.x.....', snare: '....x.......x..g', hat: 'x.x.x.x.x.x.x.O.', bass: B('R . . R . . 3 . 5 . . 5 . . 6 .'), gtr: '....u..u....u...', voice: 'clean', keys: 'x.......x.......', chop: 1 },
    lofi: { name: 'Lo-fi', sub: 4, kick: 'x......x..x.....', snare: '....b.......b...', hat: 'x.o.x.oox.o.x.o.', bass: B('R . . . . . . . . . 5 . . . . .'), gtr: 'A..A..A...A..A..', voice: 'nylon', keys: 'x...............', soft: true },
    metal: { name: 'Heavy', sub: 4, kick: 'x.xxx.xxx.xxx.xx', snare: '....x.......x...', hat: 'r...r...r...r...', bass: B('R . R R R . R R R . R R R . R R'), gtr: 'd.ddd.ddd.ddD...', power: true, voice: 'crunch', keys: '................' },
    // feels used by the Songbook
    folk: { hidden: true, sub: 2, kick: 'x...x...', snare: '..b...b.', hat: 'ssssssss', bass: B('R . . . 5 . . .'), gtr: 'D.DU.UDU', keys: '........' },
    march: { hidden: true, sub: 2, kick: 'x...x...', snare: '..x...xg', hat: '........', bass: B('R . 5 . R . 5 .'), gtr: 'D...D...', keys: 'x...x...', soft: true },
    stomp: { hidden: true, sub: 2, kick: 'x.x.x.x.', snare: '..x...x.', hat: 'ssssssss', bass: B('R . R . R . 5 .'), gtr: 'D.D.D.DU', keys: '........' },
    waltz: { hidden: true, beats: 3, sub: 2, kick: 'x.....', snare: '..b.b.', hat: 's.s.s.', bass: B('R . . . . .'), gtr: 'B.D.D.', keys: '......', soft: true },
    six8: { hidden: true, beats: 6, sub: 1, kick: 'x.....', snare: '...b..', hat: 'ssssss', bass: B('R . . 5 . .'), gtr: 'D..D..', keys: '......' },
    classical: { hidden: true, sub: 1, kick: '....', snare: '....', hat: '....', bass: B('R . . .'), gtr: '....', keys: 'x.......', soft: true },
    shuffle: { hidden: true, sub: 3, kick: 'x.....x.....', snare: '...x.....x..', hat: 'r.rr.rr.rr.r', bass: B('R . R 5 . 5 6 . 6 5 . 5'), gtr: '............', keys: '..x.....x...', organ: true },
    solo: { hidden: true, sub: 1, kick: '....', snare: '....', hat: '....', bass: B('. . . .'), gtr: '....', keys: '....' },
  };
  const at = (p, k) => (p ? p[k % p.length] : '.');

  const Band = {
    STYLES,
    voicing(name) { const p = ChordGen.parse(name); return p && p.qid ? ChordGen.best(p.root, p.qid) : null; },
    bassMidi(name, tok) {
      const p = ChordGen.parse(name); if (!p) return null;
      const root = 28 + (((p.bass != null && tok === 'R' ? p.bass : p.root) - 4 + 12) % 12), minor = /^(min|m7|m6|m7b5|dim)$/.test(p.qid);
      return root + { R: 0, 3: minor ? 3 : p.qid === 'sus4' ? 5 : p.qid === '5' ? 7 : 4, 5: p.qid === 'dim' || p.qid === 'm7b5' ? 6 : 7, 6: minor ? 10 : 9, b7: 10, 8: 12 }[tok];
    },
    /** keyboard voicing around middle C */
    keysMidi(name) { const p = ChordGen.parse(name); if (!p || !p.qid) return []; return ChordGen.q(p.qid).iv.map((i) => { let m = 48 + ((p.root + i) % 12); while (m < 55) m += 12; return m; }).sort((a, b) => a - b); },
    voices() { return { bass: null, gtr: [] }; },
    hush(V, t) { V.gtr.forEach((c) => c(t)); V.gtr = []; if (V.bass) V.bass(t); V.bass = null; },
    guitar(V, S, kind, name, t, k, stepDur, vel) {
      const v = Band.voicing(name); if (!v) return; let m = Chords.midi(v); const fx = { voice: S.voice || Audio2.voice }, g = vel == null ? 1 : vel;
      if (S.power) { const r = Band.bassMidi(name, 'R') + 12; m = [r, r + 7, r + 12]; }
      if (kind === 'A') { const o = [0, 2, 1, 3, 2, 4, 3, 5]; V.gtr.push(Audio2.pluck(m[Math.min(o[(k / 2) % 8 | 0], m.length - 1)], t, 0.5 * g, fx)); if (V.gtr.length > 6) V.gtr.shift()(t); return; }
      if (kind === 'B') { V.gtr.forEach((c) => c(t)); V.gtr = [Audio2.pluck(m[0], t, 0.62 * g, fx)]; return; }
      V.gtr.forEach((c) => c(t)); V.gtr = [];
      const up = kind === 'U' || kind === 'u', short = kind === 'd' || kind === 'u', list = up ? m.slice(-4).reverse() : m;
      list.forEach((n, i) => { const c = Audio2.pluck(n, t + i * (short ? 0.007 : 0.014), (up ? 0.4 : 0.52) * g, fx); V.gtr.push(c); if (short) c(t + (S.chop ? S.chop * 1.2 : stepDur * 0.9)); });
    },
    /** Play one step. o: { drums, bass, gtr, keys } switches, fill: last bar of a phrase, first: first step of a section, next: the chord after this one */
    step(S, k, t, chord, o, stepDur, V, info) {
      info = info || {}; const spb = S.sub * (S.beats || 4), soft = S.soft ? 0.7 : 1, beat = k % S.sub === 0;
      const fill = info.fill && !S.soft && !S.hidden && k >= spb - S.sub;
      if (o.drums) {
        const kc = at(S.kick, k), sn = at(S.snare, k), h = at(S.hat, k);
        if (info.first && !S.soft && k === 0 && !S.hidden) Audio2.drum('crash', t, 0.6);
        if (fill) { const i = k - (spb - S.sub); Audio2.drum(['snare', 'tomh', 'tomm', 'toml'][Math.min(3, Math.floor((i * 4) / S.sub))], t, 0.75 + i * 0.05); }
        else {
          if (kc !== '.') Audio2.drum('kick', t, (kc === 'o' ? 0.4 : 0.9) * soft);
          if (sn === 'x') Audio2.drum('snare', t, 0.8 * soft); else if (sn === 'r') Audio2.drum('rim', t, 0.8); else if (sn === 'b') Audio2.drum('brush', t, 0.8); else if (sn === 'g') Audio2.drum('snare', t, 0.22);
        }
        if (h === 'x') Audio2.drum('hat', t, (beat ? 0.9 : 0.6) * soft); else if (h === 'o') Audio2.drum('hat', t, 0.35); else if (h === 'O') Audio2.drum('ohat', t, 0.7); else if (h === 'r') Audio2.drum('ride', t, beat ? 0.8 : 0.5); else if (h === 's') Audio2.drum('shaker', t, beat ? 0.7 : 0.4);
      }
      if (o.bass) {
        let tok = S.bass[k % S.bass.length]; if (info.change && !tok) tok = 'R';
        if (tok) { const m = Band.bassMidi(chord, tok); if (V.bass) V.bass(t); V.bass = Audio2.bass(m, t, (S.soft ? 0.7 : 0.88) * (beat ? 1 : 0.88)); }
      }
      if (o.gtr) { let g = at(S.gtr, k); if (info.change && g === '.') g = S.gtr[0] === '.' ? '.' : S.gtr[0]; if (g !== '.') Band.guitar(V, S, g, chord, t, k, stepDur, o.gtrVel); }
      if (o.keys && (at(S.keys, k) === 'x' || info.change)) { let n = 1; while (k + n < spb && at(S.keys, k + n) !== 'x') n++; Audio2.keys(Band.keysMidi(chord), t, S.chop && S.organ ? S.chop : Math.max(0.12, n * stepDur * 0.92), S.soft ? 0.4 : 0.5, S.organ ? 'organ' : 'ep'); }
    },
  };
  window.Band = Band;
})();
