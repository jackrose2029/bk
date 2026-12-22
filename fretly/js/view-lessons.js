/* Lessons: a step-by-step beginner course that links into the other tools */
(function () {
  const L = [
    {
      id: 'l1', title: 'Meet your guitar', mins: 5,
      body: [
        { t: 'text', h: '<p>Your guitar has <b>six strings</b>. They\'re numbered from the thinnest (1) to the thickest (6), and named after the note each one plays when you don\'t press anything (an "open" string).</p><p>From thick to thin they are <b>E A D G B E</b>. A classic way to remember: <i>Eddie Ate Dynamite, Good Bye Eddie</i>.</p>' },
        { t: 'open' },
        { t: 'text', h: '<p>The metal strips across the neck are <b>frets</b>. Pressing a string just behind a fret makes the note higher. Each fret is one <b>half step</b>, the smallest step in Western music.</p>' },
      ],
      check: ['I can name all six open strings', 'I know which string is number 1'],
      links: [{ label: 'Explore the fretboard', go: 'fretboard' }, { label: 'Try a warm-up exercise', go: 'tabs', setup: () => Store.set('tabEx', 'openpick') }],
    },
    {
      id: 'l2', title: 'Get in tune', mins: 5,
      body: [
        { t: 'text', h: '<p>Even perfect playing sounds wrong on an out-of-tune guitar, so tune <b>every time</b> you pick it up.</p><p>Use the Tuner: play a reference tone, pluck the same string on your guitar, and turn the peg slowly. Tighten to go higher, loosen to go lower. Always finish by tuning <i>up</i> to the note.</p>' },
      ],
      check: ['I tuned all six strings', 'I can hear when two notes "wobble"'],
      links: [{ label: 'Open the tuner', go: 'tuner' }],
    },
    {
      id: 'l3', title: 'Your first two chords: Em and E', mins: 10,
      body: [
        { t: 'text', h: '<p>A <b>chord</b> is several notes played together. <b>E minor</b> needs only two fingers and lets all six strings ring. <b>E major</b> adds one more finger.</p><p>Press with your fingertips, just behind the fret, with your thumb behind the neck. Strum slowly and check that every string rings clearly.</p>' },
        { t: 'chords', names: ['Em', 'E'] },
        { t: 'text', h: '<p>Hear the difference? Minor sounds sad, major sounds happy. Just one note (G vs G#) changes the mood.</p>' },
      ],
      check: ['Every string rings on Em', 'I can switch between Em and E'],
      links: [{ label: 'See all open chords', go: 'chords', setup: () => Store.set('lastChord', 'Em') }],
    },
    {
      id: 'l4', title: 'The big three: G, C, D', mins: 15,
      body: [
        { t: 'text', h: '<p>With <b>G, C and D</b> you can play hundreds of songs. Learn each shape slowly, then practice switching.</p>' },
        { t: 'chords', names: ['G', 'C', 'D'] },
        { t: 'text', h: '<p><b>One-minute changes:</b> pick two chords and switch between them as many times as you can in one minute, counting each clean change. Write your number down and try to beat it tomorrow. It\'s the fastest way to smooth changes.</p>' },
      ],
      check: ['I can play G cleanly', 'I can play C cleanly', 'I can play D cleanly', 'I did one-minute changes G↔C'],
      links: [{ label: 'Practice in the chord library', go: 'chords', setup: () => Store.set('lastChord', 'G') }, { label: 'One-minute changes timer', go: 'practice', setup: () => Store.set('changesPair', { a: 'G', b: 'C' }) }],
    },
    {
      id: 'l5', title: 'Strumming and rhythm', mins: 10,
      body: [
        { t: 'text', h: '<p>Good rhythm matters more than fancy chords. Keep your strumming hand moving down and up like a pendulum, <b>even when you don\'t hit the strings</b>. Down strums land on the beat (1 2 3 4), up strums land on the "and" (+).</p><p>Start with four down strums per bar, then try the folk pattern <b>D · D U · U D U</b>.</p>' },
      ],
      check: ['I played 4 down strums with the metronome at 70 BPM', 'I scored 80%+ on the folk pattern in the trainer'],
      links: [{ label: 'Open the rhythm trainer', go: 'rhythm' }, { label: 'Learn to read rhythms', go: 'reading' }],
    },
    {
      id: 'l6', title: 'Your first song progression', mins: 15,
      body: [
        { t: 'text', h: '<p>The progression <b>G – D – Em – C</b> (I – V – vi – IV in the key of G) is behind a huge number of pop songs. Play each chord for one bar with the folk strum.</p>' },
        { t: 'chords', names: ['G', 'D', 'Em', 'C'] },
        { t: 'text', h: '<p>Use the Progression Player at the bottom of the Chords page to play along. Start at 60 BPM and move up as it gets comfortable.</p>' },
      ],
      check: ['I played the progression 4 times without stopping'],
      links: [{ label: 'Jam along with a band', go: 'jam', setup: () => Store.set('jamDraft', (window.JAM_SONGS || [])[1] || null) }, { label: 'Open the progression player', go: 'chords' }, { label: 'See all the chords in G', go: 'finder', setup: () => Store.set('finder', Object.assign(Store.get('finder', {}), { key: 7, mode: 'major' })) }],
    },
    {
      id: 'l7', title: 'Learn the notes on the neck', mins: 10,
      body: [
        { t: 'text', h: '<p>Knowing note names unlocks barre chords and soloing. Start with the <b>low E and A strings</b>. The natural notes are A B C D E F G, with <b>no sharp between B–C and E–F</b>, so those notes are just one fret apart.</p><p><b>Octave trick:</b> from any note on the 6th or 5th string, go two strings over and two frets up to find the same note an octave higher.</p>' },
      ],
      check: ['I can find any natural note on the 6th string', 'I can find any natural note on the 5th string', '10-answer streak in "Find the note"'],
      links: [{ label: 'Play "Find the note"', go: 'train', setup: () => Store.set('trainMode', 'find') }, { label: 'Explore the fretboard', go: 'fretboard' }],
    },
    {
      id: 'l8', title: 'Your first solo: A minor pentatonic', mins: 15,
      body: [
        { t: 'text', h: '<p>The <b>minor pentatonic</b> is the scale behind countless rock and blues solos. In A, Position 1 sits at the 5th fret: use your index finger for fret 5 and your ring or pinky for frets 7–8.</p><p>Play it slowly up and down, then start the backing drone and improvise: play short phrases and end on the root note (A).</p>' },
      ],
      check: ['I can play the box up and down', 'I improvised over the drone for 2 minutes'],
      links: [{ label: 'Play the pentatonic lick', go: 'tabs', setup: () => Store.set('tabEx', 'pentlick') }, { label: 'Open A minor pentatonic', go: 'scales', setup: () => Store.set('scaleState', { scale: 'minpent', root: 9, labels: 'notes', pos: 1 }) }],
    },
    {
      id: 'l9', title: 'Barre chords: F and Bm', mins: 20,
      body: [
        { t: 'text', h: '<p>Barre chords use your index finger as a movable nut. They\'re hard at first, which is normal! Tips: roll the index finger slightly onto its bony side, keep it close to the fret, and pull back gently with your arm rather than squeezing with your thumb.</p>' },
        { t: 'chords', names: ['F', 'Bm'] },
        { t: 'text', h: '<p>Once you know these shapes, you can slide them anywhere. The root note on the 6th string (F shape) or 5th string (Bm shape) tells you the chord name.</p>' },
      ],
      check: ['F rings with no buzzing strings', 'Bm rings with no buzzing strings'],
      links: [{ label: 'See all barre chords', go: 'chords', setup: () => Store.set('lastChord', 'F') }],
    },
    {
      id: 'l10', title: 'Train your ears', mins: 10,
      body: [
        { t: 'text', h: '<p>Great players hear music before they play it. Start by telling <b>major from minor</b> chords, then learn to recognize <b>intervals</b>, the distance between two notes. Linking each interval to a song you know makes them stick.</p>' },
      ],
      check: ['80% accuracy on Major or minor', '10 intervals correct on Easy'],
      links: [{ label: 'Major or minor?', go: 'train', setup: () => Store.set('trainMode', 'quality') }, { label: 'Interval training', go: 'train', setup: () => Store.set('trainMode', 'interval') }, { label: 'Melody echo', go: 'train', setup: () => Store.set('trainMode', 'echo') }],
    },
  ];

  const fset = (o) => Store.set('finder', Object.assign(Store.get('finder', {}), o, { vi: 0 }));
  const jam = (id) => Store.set('jamDraft', (window.JAM_SONGS || []).find((x) => x.id === id) || null);
  const INTER = [
    {
      id: 'l11', title: 'Barre chords up the neck', mins: 20,
      body: [
        { t: 'text', h: '<p>Two barre shapes unlock every major chord. The <b>E-shape</b> has its root on the 6th string; the <b>A-shape</b> has its root on the 5th string. Learn the note names on those two strings (Lesson 7!) and you can play any chord anywhere.</p><p>Example: G is at fret 3 on the 6th string, so an E-shape barre at fret 3 is a G chord. C is at fret 3 on the 5th string, so an A-shape barre at fret 3 is C.</p>' },
        { t: 'gen', items: [{ pc: 7, q: 'maj', src: 'E-shape', pos: 3 }, { pc: 9, q: 'maj', src: 'E-shape', pos: 5 }, { pc: 0, q: 'maj', src: 'A-shape', pos: 3 }, { pc: 2, q: 'maj', src: 'A-shape', pos: 5 }] },
        { t: 'text', h: '<p><b>A-shape tip:</b> many players barre the three middle strings with the ring finger instead of using three fingers. Let the high e string mute if it buzzes.</p>' },
      ],
      check: ['I can play the E-shape at frets 1, 3 and 5', 'I can play the A-shape at frets 3 and 5', 'I can name the chord from the root string and fret'],
      links: [{ label: 'Chord finder: C major shapes', go: 'finder', setup: () => fset({ root: 0, q: 'maj' }) }, { label: 'Jam: Barre Workout', go: 'jam', setup: () => jam('b8') }],
    },
    {
      id: 'l12', title: 'Minor and 7th barre shapes', mins: 20,
      body: [
        { t: 'text', h: '<p>Change one finger and the same two barre shapes give you minor and dominant 7th chords. Lift the finger that plays the <b>3rd</b> to get minor; move the octave note down two frets to get a <b>7th</b>.</p>' },
        { t: 'gen', items: [{ pc: 9, q: 'min', src: 'E-shape', pos: 5 }, { pc: 0, q: 'min', src: 'A-shape', pos: 3 }, { pc: 9, q: '7', src: 'E-shape', pos: 5 }, { pc: 0, q: '7', src: 'A-shape', pos: 3 }] },
        { t: 'text', h: '<p>That\'s now <b>six movable shapes</b>: major, minor and 7 on each root string, which is enough to play almost any pop or rock song in any key.</p>' },
      ],
      check: ['I can switch between major and minor E-shapes', 'I can play the A-shape minor and 7th', 'I played a song using only barre chords'],
      links: [{ label: 'Chord finder: A minor shapes', go: 'finder', setup: () => fset({ root: 9, q: 'min' }) }, { label: 'Theory: CAGED system', go: 'theory', setup: () => Store.set('theory', Object.assign(Store.get('theory', {}), { tab: 'caged' })) }],
    },
    {
      id: 'l13', title: 'Power chords and palm muting', mins: 15,
      body: [
        { t: 'text', h: '<p>A <b>power chord</b> is just a root and fifth: no 3rd, so it\'s neither major nor minor. It sounds huge with distortion and is the backbone of rock and punk. The two-finger shape slides anywhere.</p><p><b>Palm muting:</b> rest the edge of your picking hand on the strings right at the bridge. You\'ll get a tight, chugging sound. Too far forward and the notes disappear; too far back and they ring open.</p>' },
        { t: 'chords', names: ['E5', 'A5', 'G5'] },
      ],
      check: ['I can move a power chord to any fret', 'I can palm-mute a steady chug', 'I played along with Highway Lines'],
      links: [{ label: 'Tab: power-chord chug', go: 'tabs', setup: () => Store.set('tabEx', 'power') }, { label: 'Tab: low E rock riff', go: 'tabs', setup: () => Store.set('tabEx', 'eriff') }, { label: 'Jam: Highway Lines', go: 'jam', setup: () => jam('b4') }],
    },
    {
      id: 'l14', title: 'Fingerpicking patterns', mins: 20,
      body: [
        { t: 'text', h: '<p>Fingerstyle players name the fingers <b>p</b> (thumb), <b>i</b> (index), <b>m</b> (middle) and <b>a</b> (ring). The thumb handles the bass strings (6, 5, 4); i, m and a take strings 3, 2 and 1.</p><p>Start with a simple arpeggio, then try <b>alternating bass</b>: the thumb rocks between two bass notes on every beat while the fingers fill the gaps.</p>' },
        { t: 'chords', names: ['C', 'Am', 'G'] },
      ],
      check: ['I can play p-i-m-a on any chord', 'The thumb keeps steady time in the alternating bass', 'I fingerpicked along with Slow Rain (guitar track muted)'],
      links: [{ label: 'Tab: fingerstyle C–Am–F–G', go: 'tabs', setup: () => Store.set('tabEx', 'fingerstyle') }, { label: 'Tab: alternating bass', go: 'tabs', setup: () => Store.set('tabEx', 'travis') }, { label: 'Jam: Slow Rain', go: 'jam', setup: () => jam('b6') }],
    },
    {
      id: 'l15', title: 'Linking pentatonic positions', mins: 20,
      body: [
        { t: 'text', h: '<p>The minor pentatonic has <b>five positions</b> that tile the whole neck. Position 1 (the "box") is where most players start; Position 2 sits just above it and shares notes with it.</p><p>Practice sliding from one box into the next on a single string, then improvise across both. The root notes (orange-red) are your landmarks.</p>' },
      ],
      check: ['I can play Position 1 and 2 of A minor pentatonic', 'I can slide between the two positions mid-phrase', 'I played "Pentatonic in threes" at 80 BPM'],
      links: [{ label: 'A minor pentatonic, position 2', go: 'scales', setup: () => Store.set('scaleState', { scale: 'minpent', root: 9, labels: 'intervals', pos: 2 }) }, { label: 'Tab: pentatonic in threes', go: 'tabs', setup: () => Store.set('tabEx', 'threes') }],
    },
    {
      id: 'l16', title: 'Blues soloing', mins: 20,
      body: [
        { t: 'text', h: '<p>A <b>12-bar blues</b> uses three chords, I, IV and V, in a fixed pattern: four bars of I, two of IV, two of I, then V–IV–I–V. Once you can hear where you are, soloing gets much easier.</p><p>Use the <b>blues scale</b> (minor pentatonic plus the "blue note" ♭5). Play short phrases, leave space, and answer yourself: <b>call and response</b>. Bend the 4th up toward the 5th for an instantly bluesy sound.</p>' },
      ],
      check: ['I can count through the 12 bars without getting lost', 'I improvised a full chorus over Back Porch Blues', 'I used at least one bend and one slide'],
      links: [{ label: 'A blues scale', go: 'scales', setup: () => Store.set('scaleState', { scale: 'blues', root: 9, labels: 'notes', pos: 1 }) }, { label: 'Tab: pentatonic lick', go: 'tabs', setup: () => Store.set('tabEx', 'pentlick') }, { label: 'Jam: Back Porch Blues', go: 'jam', setup: () => jam('b3') }],
    },
    {
      id: 'l17', title: '7th chords and jazz basics', mins: 20,
      body: [
        { t: 'text', h: '<p>Add the 7th note of the scale to each chord and the sound gets richer: <b>maj7</b> is dreamy, <b>m7</b> is smooth, and dominant <b>7</b> is restless, wanting to resolve.</p><p>The most important jazz progression is <b>ii – V – I</b>. In C that\'s Dm7 – G7 – Cmaj7. Notice how little your fingers move between these shapes.</p>' },
        { t: 'chords', names: ['Dm7', 'G7', 'Cmaj7'] },
      ],
      check: ['I can play ii–V–I in C smoothly', 'I can hear the difference between maj7, m7 and 7', 'I jammed along with Sunday Groove'],
      links: [{ label: 'Chords in C with 7ths', go: 'finder', setup: () => fset({ key: 0, mode: 'major', sevenths: true }) }, { label: 'Theory: chords from scales', go: 'theory', setup: () => Store.set('theory', Object.assign(Store.get('theory', {}), { tab: 'harmony', h7: true })) }, { label: 'Jam: Sunday Groove', go: 'jam', setup: () => jam('b7') }],
    },
    {
      id: 'l18', title: 'Modes in practice', mins: 20,
      body: [
        { t: 'text', h: '<p>Modes are just the major scale started from a different note, but over the right chords each has its own mood. Two are especially useful on guitar:</p><p><b>Dorian</b> (minor with a raised 6th) sounds funky and hopeful. Try it over a vamp of Am7 to D. <b>Mixolydian</b> (major with a flat 7th) sounds like classic rock. Try it over A to G.</p><p>The trick is to target the note that makes the mode special: the 6th in Dorian, the ♭7 in Mixolydian.</p>' },
      ],
      check: ['I improvised in A Dorian over the Am7–D vamp', 'I improvised in A Mixolydian over A–G', 'I can hear the special note of each mode'],
      links: [
        { label: 'A Dorian on the neck', go: 'scales', setup: () => Store.set('scaleState', { scale: 'dorian', root: 9, labels: 'intervals', pos: 0 }) },
        { label: 'Jam: Dorian vamp', go: 'jam', setup: () => Store.set('jamDraft', { id: 'udorian', title: 'Dorian vamp (Am7 – D)', style: 'funk', bpm: 92, chart: 'Vamp: Am7 D x4' }) },
        { label: 'Jam: Mixolydian vamp', go: 'jam', setup: () => Store.set('jamDraft', { id: 'umixo', title: 'Mixolydian vamp (A – G)', style: 'rock', bpm: 104, chart: 'Vamp: A A G G x2' }) },
      ],
    },
    {
      id: 'l19', title: 'Write your first song', mins: 30,
      body: [
        { t: 'text', h: '<p>Most songs have a <b>verse</b> (tells the story) and a <b>chorus</b> (the catchy, repeated part). Give them different chords so the chorus feels like a lift.</p><p><b>Recipe:</b> pick a key, then use its chords from the Chord Finder. Start the verse on the vi chord for a moodier feel and the chorus on I or IV for a brighter one. Keep each section 4 or 8 bars. Then hum a melody over it, mostly using notes from the chords.</p>' },
      ],
      check: ['I chose a key and its chords', 'I wrote a verse and a chorus in the Jam station and saved them', 'I hummed or played a melody over my song'],
      links: [{ label: 'Chords in a key', go: 'finder', setup: () => fset({ key: 7, mode: 'major', sevenths: false }) }, { label: 'Circle of fifths', go: 'theory', setup: () => Store.set('theory', Object.assign(Store.get('theory', {}), { tab: 'circle' })) }, { label: 'Write it in the Jam station', go: 'jam', setup: () => Store.set('jamDraft', { id: 'u' + Date.now(), title: 'My first song', style: 'pop', bpm: 90, chart: '# Replace these chords with your own\nVerse: Em C G D\nChorus: C G D Em' }) }],
    },
    {
      id: 'l20', title: 'Final review: your playing check-up', mins: 30,
      body: [
        { t: 'text', h: '<p>Time to see how far you\'ve come. Work through this check-up over a few days. Each item uses a tool you already know. Don\'t rush: the goal is clean, relaxed playing.</p><p>When you\'re done, keep going with a daily practice routine, the daily ear challenge, and songs of your own. Congratulations, you\'re a guitarist! </p>' },
      ],
      check: ['Played a full Jam song without stopping at its set tempo', 'Scored 8/10 or better on the daily challenge', 'Passed rhythm reading level 5 (sixteenths)', 'Reached the goal tempo on any Technique tab exercise', 'Completed a 30-minute practice session'],
      links: [{ label: 'Daily challenge', go: 'train', setup: () => Store.set('trainMode', 'daily') }, { label: 'Rhythm reading', go: 'reading' }, { label: 'Practice routines', go: 'practice' }, { label: 'Jam station', go: 'jam' }],
    },
  ];
  INTER.forEach((l) => { l.course = 'Intermediate'; L.push(l); });
  L.forEach((l) => { l.course = l.course || 'Beginner'; });
  window.LESSONS = L;

  App.register({
    id: 'lessons', title: 'Lessons', icon: '', order: 0.5,
    blurb: 'Thirty short lessons, from your first note to your first set.',
    mount(host) {
      Theory.setTuning('standard');
      const progress = Store.get('progress', {}); progress.lessons = true; Store.set('progress', progress);
      const done = new Set(Store.get('lessonsDone', []));
      const checks = Store.get('lessonChecks', {});
      let cur = Store.get('lessonCur', 0);

      host.appendChild(App.h(`<div class="lessons">
        <aside class="card lesson-list">
          <h3>Guitar course</h3>
          <div class="lbar"><span id="lbar"></span></div>
          <p class="hint" id="lcount"></p>
          <ol id="llist"></ol>
        </aside>
        <article class="card lesson" id="lesson"></article>
      </div>`));

      function drawList() {
        const ol = host.querySelector('#llist'); ol.innerHTML = '';
        L.forEach((l, i) => {
          if (i === 0 || L[i - 1].course !== l.course) {
            const n = L.filter((x) => x.course === l.course).length, d = L.filter((x) => x.course === l.course && done.has(x.id)).length;
            ol.appendChild(App.h(`<li class="course-h">${l.course} <span>${d}/${n}</span></li>`));
          }
          const li = App.h(`<li><button class="${i === cur ? 'active' : ''}${done.has(l.id) ? ' done' : ''}"><span class="ln">${done.has(l.id) ? '✓' : i + 1}</span><span>${l.title}</span></button></li>`);
          li.querySelector('button').addEventListener('click', () => { cur = i; Store.set('lessonCur', cur); drawList(); drawLesson(); });
          ol.appendChild(li);
        });
        const act = ol.querySelector('button.active'), box = host.querySelector('.lesson-list');
        if (act && box.scrollHeight > box.clientHeight) box.scrollTop = act.offsetTop - box.clientHeight / 2;
        host.querySelector('#lbar').style.width = (done.size / L.length) * 100 + '%';
        host.querySelector('#lcount').textContent = `${done.size} of ${L.length} lessons complete`;
      }

      function drawLesson() {
        const l = L[cur];
        const el = host.querySelector('#lesson');
        el.innerHTML = `<div class="tag">${l.course} · Lesson ${cur + 1} · about ${l.mins} min</div><h2 style="margin-top:.4em">${l.title}</h2>`;
        l.body.forEach((b) => {
          if (b.t === 'text') el.appendChild(App.h(`<div class="lt">${b.h}</div>`));
          if (b.t === 'open') {
            const row = App.h('<div class="strings-play" style="margin:0 0 14px"></div>');
            for (let s = 0; s < 6; s++) {
              const btn = App.h(`<button class="btn">${6 - s} · ${Theory.noteName(Theory.TUNINGS.standard.midi[s])}</button>`);
              btn.addEventListener('click', () => Audio2.pluck(Theory.TUNINGS.standard.midi[s]));
              row.appendChild(btn);
            }
            el.appendChild(row);
          }
          if (b.t === 'gen') {
            const row = App.h('<div class="lesson-chords"></div>');
            b.items.forEach((it) => {
              const vs = ChordGen.voicings(it.pc, it.q);
              const rs = it.src === 'E-shape' ? 0 : it.src === 'A-shape' ? 1 : 2;
              const v = vs.find((x) => x.pos === it.pos && x.frets[rs] === it.pos && x.frets.slice(0, rs).every((f) => f < 0)) || vs.find((x) => x.src === it.src) || vs[0];
              if (!v) return;
              const c = App.h(`<button class="chord-tile"><div class="ct-name">${ChordGen.name(it.pc, it.q)}</div><div class="hint">${it.src}, fret ${it.pos}</div></button>`);
              c.insertBefore(Chords.diagram(v), c.firstChild);
              c.addEventListener('click', () => Audio2.strum(Chords.midi(v)));
              row.appendChild(c);
            });
            el.appendChild(row);
            el.appendChild(App.h('<p class="hint">Click a diagram to hear the chord.</p>'));
          }
          if (b.t === 'chords') {
            const row = App.h('<div class="lesson-chords"></div>');
            b.names.forEach((n) => {
              const ch = Chords.byName(n);
              const c = App.h(`<button class="chord-tile"><div class="ct-name">${n}</div></button>`);
              c.insertBefore(Chords.diagram(ch), c.firstChild);
              c.title = 'Click to strum';
              c.addEventListener('click', () => Audio2.strum(Chords.midi(ch)));
              row.appendChild(c);
            });
            el.appendChild(row);
            el.appendChild(App.h('<p class="hint">Click a diagram to hear the chord.</p>'));
          }
        });
        // practice links
        const links = App.h('<div class="btn-row"></div>');
        l.links.forEach((k) => {
          const b = App.h(`<button class="btn">${k.label} →</button>`);
          b.addEventListener('click', () => { if (k.setup) k.setup(); App.go(k.go); });
          links.appendChild(b);
        });
        el.appendChild(links);
        // checklist
        const ck = App.h('<div class="checklist"><h3>Checklist</h3></div>');
        const mine = checks[l.id] || [];
        l.check.forEach((txt, i) => {
          const row = App.h(`<label><input type="checkbox"> <span>${txt}</span></label>`);
          const cb = row.querySelector('input'); cb.checked = !!mine[i];
          cb.addEventListener('change', () => {
            const arr = checks[l.id] || []; arr[i] = cb.checked; checks[l.id] = arr; Store.set('lessonChecks', checks);
            if (l.check.every((_, j) => arr[j]) && !done.has(l.id)) { done.add(l.id); Store.set('lessonsDone', [...done]); drawList(); drawNav(); }
          });
          ck.appendChild(row);
        });
        el.appendChild(ck);
        const nav = App.h('<div class="lesson-nav" id="lnav"></div>');
        el.appendChild(nav);
        drawNav();
      }
      function drawNav() {
        const l = L[cur]; const nav = host.querySelector('#lnav'); if (!nav) return;
        nav.innerHTML = '';
        const prev = App.h('<button class="btn">← Previous</button>'); prev.disabled = cur === 0;
        prev.addEventListener('click', () => { cur--; Store.set('lessonCur', cur); drawList(); drawLesson(); window.scrollTo(0, 0); });
        const mark = App.h(`<button class="btn ${done.has(l.id) ? '' : 'primary'}">${done.has(l.id) ? '✓ Completed' : 'Mark complete'}</button>`);
        mark.addEventListener('click', () => {
          if (done.has(l.id)) done.delete(l.id); else done.add(l.id);
          Store.set('lessonsDone', [...done]); drawList(); drawNav();
        });
        const nxt = App.h('<button class="btn primary">Next →</button>'); nxt.disabled = cur === L.length - 1;
        nxt.addEventListener('click', () => { cur++; Store.set('lessonCur', cur); drawList(); drawLesson(); window.scrollTo(0, 0); });
        nav.append(prev, mark, nxt);
      }
      drawList(); drawLesson();
    },
  });
})();
