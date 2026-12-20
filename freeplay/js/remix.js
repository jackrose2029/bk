/* FreePlay - ArcadeSim: games 101 to 300 on the sixth floor (the midway) and the eighth floor (stop the light).
   Every first hundred game comes back twice more, each time with its own rules: the first new edition is faster and
   sharper, the second is bigger, with more balls, more rounds, more lights or a new layout. Built from the same
   engines, so each one is fully playable. Produced by Jack Orville Rose Jr */
'use strict';
{
  const PAL = ['#e8303a', '#2f74e8', '#2a9a4a', '#8a3ad8', '#e8781a', '#1a9aa8', '#d83a8a', '#5a6a1a', '#c8a020', '#3a3ab8', '#a8401a', '#1f6a4a'];
  const A_ = ['Turbo', 'Xtreme', 'Blitz', 'Pro', 'Fever', 'Lightning', 'Overdrive', 'Rush', 'Showdown', 'Rapid'],
    B_ = ['Deluxe', 'Grand', 'Jumbo', 'Midnight', 'Gold Rush', 'Jamboree', 'Supreme', 'Carnival', 'Royale', 'Bonanza'];
  const cp = o => JSON.parse(JSON.stringify(o || {})), num = (o, k, f, lo = -1e9, hi = 1e9, int = 0) => { if (typeof o[k] === 'number') { let v = o[k] * f; if (int) v = Math.round(v); o[k] = Math.max(lo, Math.min(hi, v)); } };
  const rot = (a, n) => a.slice(n).concat(a.slice(0, n));
  /* the first new edition: faster, and the layout turned round */
  const harder = (e, o) => {
    num(o, 'good', 1.12, 0, 1e9, 1);
    if (Array.isArray(o.holes)) o.holes = o.holes.map(h => [-h[0], h[1], h[2], h[3]]);
    if (Array.isArray(o.rows)) o.rows = o.rows.map(r => ({ ...r, sp: (r.sp || 0) * 1.35, n: r.n }));
    if (Array.isArray(o.v)) { o.v = rot(o.v, 1 + (o.v.length >> 2)); }
    if (e === 'ring') { num(o, 'v', 1.18); o.rev = o.rev ? 0 : 1; if (o.jit == null) o.jit = .3; }
    if (e === 'spin') { num(o, 'sp', 1.3); o.rev = o.rev ? 0 : 1; }
    if (e === 'bar') { o.seed = (o.seed || 1) + 11; o.hard = 1; }
    if (e === 'vid') { if (o.k === 'beat') num(o, 'bpm', 1.15, 60, 170, 1); if (o.k === 'stack') { num(o, 'rows', 1.2, 6, 20, 1); } if (o.k === 'brake') { num(o, 'v', 1.25); num(o, 'fr', .85); } }
    return o;
  };
  /* the second new edition: bigger, with more to do */
  const bigger = (e, o) => {
    num(o, 'balls', 1.34, 1, 40, 1); num(o, 'ammo', 1.34, 1, 60, 1); num(o, 'time', 1.3, 10, 120, 1); num(o, 'tries', 1.5, 1, 12, 1);
    if (Array.isArray(o.holes)) o.holes = o.holes.map(h => [h[0], h[1], h[2] * 1.08, h[3] > 9 ? h[3] * 2 : h[3]]);
    if (Array.isArray(o.rows)) o.rows = o.rows.map(r => ({ ...r, n: Math.min(8, (r.n || 3) + 1), p: r.p ? r.p * 2 : r.p }));
    if (Array.isArray(o.v)) { o.v = o.v.map(x => x * 2); if (o.top) o.top = Math.max(...o.v); }
    if (Array.isArray(o.zones)) o.zones = o.zones.map(z => [z[0], z[1], z[2] * 2]);
    if (e === 'ring') { if (!o.vert && !o.prop && !o.zones && !o.colors) o.rings = Math.min(3, (o.rings || 1) + 1); num(o, 'n', 1.1, 20, 60, 1); }
    if (e === 'bar') o.seed = (o.seed || 1) + 23;
    if (e === 'vid') { if (o.k === 'beat') num(o, 'bpm', .9, 60, 170, 1); if (o.k === 'stack') { if (o.cols) o.cols = Math.min(11, o.cols + 2); num(o, 'rows', 1.3, 6, 22, 1); } }
    num(o, 'good', 1.3, 0, 1e9, 1);
    return o;
  };
  const NOTE = [' Turbo edition: everything moves about 30 percent faster, and the layout is turned round.', ' Big edition: slower and longer, with more balls, more rounds and bigger prizes.'];
  function triple(L, key) {
    const base = L.slice(0, 100);
    [[harder, A_, 1.3], [bigger, B_, .85]].forEach(([fn, sfx, sp], ed) => base.forEach((d, j) => {
      let src = d; if (d.e === 'lasertag') src = base.find(x => x.e === 'gallery') || d;
      const o = fn(src.e, cp(src.o)), n = (d.e === 'lasertag' ? ['Robot Blaster Gallery', 'Space Raider Gallery'][ed] : `${d.n} ${sfx[(j + ed * 3) % sfx.length]}`), pale = x => /^#(f|e[89a-f])/i.test(x), c = ed ? PAL[(j * 5 + 3) % PAL.length] : pale(d.c2) ? PAL[(j * 7 + 1) % PAL.length] : d.c2, c2 = ed ? d.c2 : d.c;
      const i = L.length + 1, it = { n, e: src.e, o, how: src.how + NOTE[ed], c, c2, i, sp, b: d.i, ed: ed ? 'big edition' : 'turbo edition' };
      if (key) it.k = key + i; L.push(it);
    }));
  }
  triple(MWG); triple(LTG, 'L');
}
