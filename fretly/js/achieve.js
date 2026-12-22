/* Achievements: XP & levels, badges, daily goals, weekly summary, skills radar.
 * Everything is derived from data the app already saves, so restored backups keep their badges. */
(function () {
  const g = (k, d) => Store.get(k, d);
  const dk = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = () => dk(new Date());

  function data() {
    const quiz = g('quiz', {});
    const q = (m) => quiz[m] || { right: 0, total: 0, best: 0 };
    const days = g('days', []);
    const set = new Set(days); let streak = 0; const d = new Date();
    if (!set.has(dk(d))) d.setDate(d.getDate() - 1);
    while (set.has(dk(d))) { streak++; d.setDate(d.getDate() - 1); }
    const secs = g('practiceSecs', {});
    const tabBest = g('tabBest', {});
    const reading = g('readingBest', {});
    const rbest = g('rhythmBest', {});
    const daily = g('daily', {});
    const changes = g('changes', []);
    const visited = g('progress', {});
    const lessons = g('lessonsDone', []);
    return {
      q, quiz, days, streak, secs, tabBest, reading, rbest, daily, changes, visited, lessons,
      songs: Object.values(g('songBest', {})).map((p) => Object.values(p).reduce((m, x) => Math.max(m, x.pct || 0), 0)), tunedByMic: g('tunedByMic', false),
      learned: g('learnedChords', []),
      minutes: Math.round(Object.values(secs).reduce((a, b) => a + b, 0) / 60),
      sessions: g('sessionsDone', 0),
      jamSongs: g('jamSongs', []).length,
      patterns: g('customPatterns', []).length,
      quizRight: Object.values(quiz).reduce((a, s) => a + (s.right || 0), 0),
      strumBest: Object.values(rbest).length ? Math.max(...Object.values(rbest)) : 0,
      readPassed: Object.keys(reading).filter((k) => reading[k] >= 80).map(Number),
      changesBest: changes.reduce((m, h) => Math.max(m, h.n), 0),
      dailyDays: Object.keys(daily).length,
      dailyPerfect: Object.values(daily).some((v) => v >= 10),
      tabsNailed: Object.keys(tabBest).length,
      speedDemon: (window.TAB_EX || []).some((e) => tabBest[e.id] >= Math.round(e.bpm * 1.5)),
      sectionsTotal: (window.App ? App.views.filter((v) => !['home', 'progress', 'settings'].includes(v.id)).length : 15),
    };
  }
  const acc = (s) => (s.total ? s.right / s.total : 0);

  // [id, icon, name, description, value(D), target]
  const BADGES = [
    ['explore3', '', 'First steps', 'Visit 3 different sections', (D) => Object.keys(D.visited).length, 3],
    ['tuned', '', 'Tuned up', 'Open the tuner', (D) => (D.visited.tuner ? 1 : 0), 1],
    ['tunedmic', '', 'Spot on', 'Tune all six strings with the microphone', (D) => (D.tunedByMic ? 1 : 0), 1],
    ['song1', '', 'Opening night', 'Finish a song on stage with a star', (D) => D.songs.filter((p) => p >= 60).length, 1],
    ['song5', '', 'A full set', 'Earn a star on 5 songs', (D) => D.songs.filter((p) => p >= 60).length, 5],
    ['song3star', '', 'Encore', 'Earn three stars on a song', (D) => D.songs.filter((p) => p >= 93).length, 1],
    ['songall', '', 'Headliner', 'Earn a star on 20 songs', (D) => D.songs.filter((p) => p >= 60).length, 20],
    ['chord1', '', 'First chord', 'Mark a chord as learned', (D) => D.learned.length, 1],
    ['chord10', '🃏', 'Chord collector', 'Learn 10 chords', (D) => D.learned.length, 10],
    ['chord25', '', 'Chord master', 'Learn 25 chords', (D) => D.learned.length, 25],
    ['lesson1', '', 'Day one', 'Complete your first lesson', (D) => D.lessons.length, 1],
    ['beginner', '', 'Beginner graduate', 'Complete lessons 1–10', (D) => D.lessons.filter((id) => +id.slice(1) <= 10).length, 10],
    ['inter', '', 'Intermediate graduate', 'Complete lessons 11–20', (D) => D.lessons.filter((id) => +id.slice(1) > 10 && +id.slice(1) <= 20).length, 10],
    ['adv', '', 'Advanced graduate', 'Complete lessons 21–30', (D) => D.lessons.filter((id) => +id.slice(1) > 20).length, 10],
    ['quiz50', '', 'Quiz whiz', 'Answer 50 training questions correctly', (D) => D.quizRight, 50],
    ['sharp', '', 'Sharp eye', 'Reach a 10-answer streak in Find the note', (D) => D.q('find').best, 10],
    ['ears', '', 'Golden ears', '80% on intervals (20+ answers)', (D) => (D.q('interval').total >= 20 ? Math.round(acc(D.q('interval')) * 100) : 0), 80],
    ['echo', '', 'Melody memory', 'Echo 5 melodies correctly', (D) => D.q('echo').right, 5],
    ['prog', '', 'Progression pro', 'Identify 10 progressions', (D) => D.q('prog').right, 10],
    ['daily3', '', 'Daily devotee', 'Do the daily challenge on 3 days', (D) => D.dailyDays, 3],
    ['perfect', '', 'Perfect day', 'Score 10/10 on a daily challenge', (D) => (D.dailyPerfect ? 1 : 0), 1],
    ['steady', '', 'Steady hands', '80%+ in the strum timing trainer', (D) => D.strumBest, 80],
    ['read3', '', 'Rhythm reader', 'Pass rhythm reading level 3', (D) => (D.readPassed.includes(3) ? 1 : 0), 1],
    ['read5', '', 'Sixteenth hero', 'Pass rhythm reading level 5', (D) => (D.readPassed.includes(5) ? 1 : 0), 1],
    ['read7', '', 'Triplet feel', 'Pass rhythm reading level 7', (D) => (D.readPassed.includes(7) ? 1 : 0), 1],
    ['tab1', '', 'Tab starter', 'Nail your first tab exercise', (D) => D.tabsNailed, 1],
    ['tab5', '', 'Technique trained', 'Nail 5 tab exercises', (D) => D.tabsNailed, 5],
    ['speed', '', 'Speed demon', 'Play any tab exercise cleanly at its goal tempo', (D) => (D.speedDemon ? 1 : 0), 1],
    ['changes', '', 'Changes champ', '30 clean one-minute changes', (D) => D.changesBest, 30],
    ['session1', '', 'On the clock', 'Finish a timed practice session', (D) => D.sessions, 1],
    ['session5', '', 'Dedicated', 'Finish 5 practice sessions', (D) => D.sessions, 5],
    ['hour', '', 'Hour of power', 'Spend 60 minutes in timed sessions', (D) => D.minutes, 60],
    ['streak3', '', 'On fire', 'Practice 3 days in a row', (D) => D.streak, 3],
    ['streak7', '', 'Unstoppable', 'Practice 7 days in a row', (D) => D.streak, 7],
    ['songwriter', '', 'Songwriter', 'Save a song in the Jam station', (D) => D.jamSongs, 1],
    ['pattern', '', 'Pattern maker', 'Save a custom strum pattern', (D) => D.patterns, 1],
    ['explorer', '', 'Explorer', 'Visit every section', (D) => Object.keys(D.visited).length, (D) => D.sectionsTotal],
  ];
  const LEVELS = [[0, 'Beginner'], [100, 'Strummer'], [250, 'Picker'], [500, 'Player'], [850, 'Riff Maker'], [1300, 'Groover'], [1900, 'Soloist'], [2700, 'Performer'], [3700, 'Virtuoso'], [5000, 'Guitar Hero']];

  const A = {
    data,
    badges(D) {
      D = D || data();
      return BADGES.map(([id, icon, name, desc, val, target]) => {
        const t = typeof target === 'function' ? target(D) : target;
        const v = Math.min(val(D), t);
        return { id, icon, name, desc, value: v, target: t, done: v >= t };
      });
    },
    xp(D) {
      D = D || data();
      const unlocked = A.badges(D).filter((b) => b.done).length;
      return D.lessons.length * 50 + D.learned.length * 20 + D.quizRight * 2 + D.tabsNailed * 30 + D.readPassed.length * 40 +
        D.minutes * 3 + D.sessions * 25 + Math.min(D.changes.length, 100) * 5 + D.jamSongs * 20 + D.dailyDays * 15 + D.songs.reduce((a, p) => a + (p >= 93 ? 60 : p >= 80 ? 40 : p >= 60 ? 25 : 0), 0) + D.days.length * 10 + unlocked * 25;
    },
    level(xp) {
      let i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
      const [lo, name] = LEVELS[i]; const hi = LEVELS[i + 1] ? LEVELS[i + 1][0] : null;
      return { n: i + 1, name, lo, hi, pct: hi ? (xp - lo) / (hi - lo) : 1 };
    },
    radar(D) {
      D = D || data();
      const c = (x) => Math.max(0, Math.min(100, Math.round(x)));
      const earMs = ['quality', 'interval', 'degree', 'prog', 'echo'];
      let ew = 0, es = 0; earMs.forEach((m) => { const s = D.q(m); const w = Math.min(s.total, 20) / 20; ew += w; es += acc(s) * w; });
      const fb = ['find', 'name'].map((m) => acc(D.q(m)) * (Math.min(D.q(m).total, 30) / 30));
      const inter = Math.min(10, D.lessons.filter((id) => +id.slice(1) > 10).length / 2);
      return [
        ['Chords', c((D.learned.length / 40) * 60 + Math.min(D.changesBest, 40))],
        ['Rhythm', c(D.strumBest * 0.5 + (D.readPassed.length / 7) * 50)],
        ['Ear', c((es / 5) * 100)],
        ['Fretboard', c(((fb[0] + fb[1]) / 2) * 85 + (D.lessons.includes('l7') ? 15 : 0))],
        ['Theory', c((D.visited.theory ? 20 : 0) + (D.visited.finder ? 15 : 0) + (D.visited.scales ? 10 : 0) + (inter / 10) * 55)],
        ['Technique', c((D.tabsNailed / 22) * 70 + (D.speedDemon ? 30 : 0))],
      ];
    },
    bump(kind) {
      const act = g('act', {}); const k = today();
      act[k] = act[k] || {}; act[k][kind] = (act[k][kind] || 0) + 1;
      const keys = Object.keys(act).sort(); while (keys.length > 120) delete act[keys.shift()];
      Store.set('act', act);
    },
    goals() {
      const goalMin = g('dailyGoal', 15);
      const k = today();
      const mins = Math.floor((g('practiceSecs', {})[k] || 0) / 60);
      const qs = (g('act', {})[k] || {}).q || 0;
      return [
        { id: 'min', icon: '', text: `Practice ${goalMin} min in a timed session`, value: Math.min(mins, goalMin), target: goalMin, go: 'practice' },
        { id: 'daily', icon: '', text: 'Complete the daily ear challenge', value: g('daily', {})[k] != null ? 1 : 0, target: 1, go: 'train', setup: () => Store.set('trainMode', 'daily') },
        { id: 'song', icon: '', text: 'Play a song on stage', value: Math.min((g('act', {})[k] || {}).song || 0, 1), target: 1, go: 'songs' },
        { id: 'q', icon: '', text: 'Answer 20 training questions', value: Math.min(qs, 20), target: 20, go: 'train' },
      ];
    },
    week() {
      const secs = g('practiceSecs', {}), act = g('act', {}), days = new Set(g('days', [])), seen = g('badgesSeen', {});
      let min = 0, q = 0, played = 0; const since = new Date(); since.setDate(since.getDate() - 6); const sk = dk(since);
      for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = dk(d); min += (secs[k] || 0) / 60; q += (act[k] || {}).q || 0; if (days.has(k)) played++; }
      const newBadges = Object.values(seen).filter((d) => d && d >= sk).length;
      return { min: Math.round(min), q, played, newBadges };
    },
    // ---- unlock notifications ----
    check() {
      const D = data();
      const done = A.badges(D).filter((b) => b.done);
      let seen = g('badgesSeen', null);
      const xp = A.xp(D), lvl = A.level(xp);
      if (!seen) { seen = {}; done.forEach((b) => { seen[b.id] = null; }); Store.set('badgesSeen', seen); Store.set('lastLevel', lvl.n); return; }
      const fresh = done.filter((b) => !(b.id in seen));
      fresh.forEach((b) => { seen[b.id] = today(); });
      if (fresh.length > 2) A.toast(`<b>${fresh.length} badges earned:</b> ${fresh.map((b) => b.name).join(', ')}`);
      else fresh.forEach((b) => A.toast(`Badge earned: <b>${b.name}</b>. ${b.desc}.`));
      if (fresh.length) Store.set('badgesSeen', seen);
      const last = g('lastLevel', 1);
      if (lvl.n > last) { Store.set('lastLevel', lvl.n); A.toast(`Level ${lvl.n} reached: <b>${lvl.name}</b>`); }
    },
    toast(html) {
      let box = document.getElementById('toasts');
      if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
      const t = document.createElement('button'); t.className = 'toast'; t.innerHTML = html;
      t.addEventListener('click', () => { t.remove(); App.go('progress'); });
      box.appendChild(t);
      setTimeout(() => t.classList.add('out'), 4200); setTimeout(() => t.remove(), 4700);
    },
  };
  window.Achieve = A;
  window.addEventListener('DOMContentLoaded', () => { setTimeout(A.check, 600); setInterval(A.check, 4000); });
  window.addEventListener('hashchange', () => setTimeout(A.check, 300));
})();
